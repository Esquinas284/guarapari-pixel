import { randomUUID, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import { promises as fs } from "node:fs";
import path from "node:path";
import http2 from "node:http2";
import { Duplex } from "node:stream";

const bridgeMode = process.env.PAPERCLIP_API_BRIDGE_MODE || "queue_v1";
const queueDir = process.env.PAPERCLIP_BRIDGE_QUEUE_DIR;
const bridgeToken = process.env.PAPERCLIP_BRIDGE_TOKEN;
const host = process.env.PAPERCLIP_BRIDGE_HOST || "127.0.0.1";
const port = Number(process.env.PAPERCLIP_BRIDGE_PORT || "0");
// The host assigns the loopback port and passes it through the launch
// environment. The gateway binds exactly this port; it never selects a
// different one. The host also passes one random per-open nonce here. The
// gateway echoes it in the READY frame so the host correlates READY with this
// channel open. The nonce is a liveness signal, not authentication.
const bridgeNonce = process.env.PAPERCLIP_BRIDGE_NONCE || "";
const pollIntervalMs = Number(process.env.PAPERCLIP_BRIDGE_POLL_INTERVAL_MS || "100");
const responseTimeoutMs = Number(
  process.env.PAPERCLIP_BRIDGE_RESPONSE_TIMEOUT_MS || "30000",
);
const maxQueueDepth = Number(process.env.PAPERCLIP_BRIDGE_MAX_QUEUE_DEPTH || "64");
const maxBodyBytes = Number(process.env.PAPERCLIP_BRIDGE_MAX_BODY_BYTES || "10551296");
// The header allowlist. Both the file gateway and the http2 gateway strip an
// inbound request to these headers before they forward it. One copy serves both
// modes. The route allowlist stays on the host: both modes forward a request to
// the host, and the host enforces the same route allowlist for each.
const allowedHeaders = new Set(["accept","content-type","if-match","if-none-match","x-paperclip-github-capability"]);

if (!bridgeToken) {
  throw new Error("PAPERCLIP_BRIDGE_TOKEN is required.");
}
// Closed allowlist for the bridge mode. The generated gateway supports exactly
// two transports: http2 and the file-mode queue. Every other value, including
// the retired duplex transport, fails startup at once instead of falling
// through to a mode that never ran. This check runs before the queue-directory
// check below, so an unsupported mode never reaches a state where a missing
// queue directory masks the real problem.
if (
  bridgeMode !== "http2_v1" &&
  bridgeMode !== "queue_v1"
) {
  throw new Error("Unsupported PAPERCLIP_API_BRIDGE_MODE: " + bridgeMode);
}
if (bridgeMode !== "http2_v1" && !queueDir) {
  throw new Error("PAPERCLIP_BRIDGE_QUEUE_DIR and PAPERCLIP_BRIDGE_TOKEN are required.");
}

// A crashed gateway is a dead loopback port for the rest of the run: nothing
// inside the sandbox respawns this process, and every later agent API call
// then fails at the connection level. Once the gateway is ready, log an
// uncaught fault to stderr (the host redirects it into logs/bridge.log) and
// keep serving — the relay holds no state a fault can corrupt beyond the one
// request it interrupted. Before readiness the same fault means the gateway
// can never become usable (a failed bind, a failed readiness write), so exit
// instead: surviving there only leaves an un-ready zombie behind while the
// host waits out its readiness poll.
let gatewayReady = false;
process.on("uncaughtException", (error) => {
  process.stderr.write(
    "[paperclip-bridge] uncaught exception: " + (error && error.stack ? error.stack : String(error)) + "\n",
  );
  if (!gatewayReady) {
    process.exit(1);
  }
});
process.on("unhandledRejection", (reason) => {
  const detail = reason && typeof reason === "object" && "stack" in reason ? reason.stack : String(reason);
  process.stderr.write("[paperclip-bridge] unhandled rejection: " + detail + "\n");
  if (!gatewayReady) {
    process.exit(1);
  }
});

// The embedded zero-dependency frame codec. The duplex gateway uses it; the file
// gateway ignores it.
const DUPLEX_FRAME_VERSION = 2;

function encodeDuplexFrame(frame) {
  return JSON.stringify(frame) + "\n";
}

// The embedded zero-dependency process body-byte ledger. Both gateway modes
// use it: readBodyBytes reserves against it, and each mode's request
// handler releases what it reserved once the body is no longer needed.
function createBridgeProcessBodyLedger(maxBytes) {
  let reservedBytes = 0;
  return {
    reserve(byteCount) {
      if (reservedBytes + byteCount > maxBytes) {
        return false;
      }
      reservedBytes += byteCount;
      return true;
    },
    release(byteCount) {
      reservedBytes -= byteCount;
    },
    get reservedBytes() {
      return reservedBytes;
    },
  };
}
const sandboxBridgeEnvelopeLimit = function sandboxBridgeEnvelopeLimit(maxBodyBytes) {
  return 6 * maxBodyBytes + 64 * 1024;
};
const encodeSandboxBridgeBody = function encodeSandboxBridgeBody(body, maxBodyBytes) {
  if (Buffer.byteLength(body) > maxBodyBytes) throw new Error("Bridge body exceeded the configured size limit.");
  return Buffer.isBuffer(body) ? { body: body.toString("base64"), bodyEncoding: "base64" } : { body };
};
const decodeSandboxBridgeBody = function decodeSandboxBridgeBody(envelope, maxBodyBytes) {
  if (!envelope || typeof envelope.body !== "string") throw new Error("Invalid bridge body.");
  if (envelope.bodyEncoding === void 0 || envelope.bodyEncoding === "utf8") {
    if (Buffer.byteLength(envelope.body, "utf8") > maxBodyBytes) throw new Error("Bridge body exceeded the configured size limit.");
    return Buffer.from(envelope.body, "utf8");
  }
  if (envelope.bodyEncoding !== "base64") throw new Error("Unsupported bridge body encoding.");
  const value = envelope.body;
  if (value.length > 4 * Math.ceil(maxBodyBytes / 3)) throw new Error("Bridge body exceeded the configured size limit.");
  if (value.length % 4 !== 0 || /[^A-Za-z0-9+/=]/.test(value) || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) {
    throw new Error("Invalid bridge base64 body.");
  }
  const bytes = Buffer.from(value, "base64");
  if (bytes.length > maxBodyBytes) throw new Error("Bridge body exceeded the configured size limit.");
  if (bytes.toString("base64") !== value) throw new Error("Invalid bridge base64 body.");
  return bytes;
};

// HTTP/2's multiplier matches HTTP2_BRIDGE_MAX_CONCURRENT_STREAMS (4) in
// http2-bridge-server.ts, doubled because readBodyBytes reserves a body's
// bytes twice: once for the retained chunk array, once for the concatenated
// copy, since both are live buffers at once. This gives the gateway process
// its own aggregate ceiling on live request-body bytes, so a burst of
// concurrent requests cannot grow this process's memory without limit, even
// though every individual body already passes the maxBodyBytes check below.
// This ceiling is independent of, and separate from, the ceiling the host
// enforces on its own side of the bridge connection. Queue mode also counts
// JSON/base64 envelopes; its aggregate ceiling never exceeds 1 GiB.
const maxProcessBodyBytes = bridgeMode === "queue_v1"
  ? Math.min(1024 * 1024 * 1024, 4 * (4 * sandboxBridgeEnvelopeLimit(maxBodyBytes) + 4 * maxBodyBytes))
  : maxBodyBytes * 8;
const processBodyLedger = createBridgeProcessBodyLedger(maxProcessBodyBytes);

// A denied process-ledger reservation answers 503: the sandbox client should
// retry once other in-flight bodies finish and release their bytes, the same
// retry contract the host side gives for its own capacity denial.
class BridgeProcessCapacityError extends Error {
  constructor() {
    super("The bridge gateway process reached its reserved body byte ceiling. Retry later.");
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeHeaders(headers) {
  const out = {};
  for (const [key, value] of Object.entries(headers)) {
    if (value == null) continue;
    const normalizedKey = key.toLowerCase();
    if (!allowedHeaders.has(normalizedKey)) {
      continue;
    }
    out[normalizedKey] = Array.isArray(value) ? value.join(", ") : String(value);
  }
  return out;
}

// Reserves each chunk's bytes against the process ledger before the chunk
// joins the retained array, and reserves the concatenated buffer's own byte
// count before Buffer.concat allocates it, mirroring the order
// readHttp2StreamBody enforces on the host side. Returns the body buffer
// together with a release function: the caller must call release exactly
// once, after the body is no longer needed, so its reserved bytes return to
// the ledger on completion, on an error the caller raises later, on a client
// abort, and on a timeout — every path funnels through the caller's own
// finally block. A read that fails here (the size limit, or a denied
// process reservation) releases its own partial reservation immediately, so
// no caller-side release call is needed for that path.
async function readBodyBytes(req) {
  const chunks = [];
  let totalBytes = 0;
  let reservedBytes = 0;
  try {
    for await (const chunk of req) {
      const nextChunk = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += nextChunk.byteLength;
      if (totalBytes > maxBodyBytes) {
        throw new Error("Bridge request body exceeded the configured size limit.");
      }
      if (!processBodyLedger.reserve(nextChunk.byteLength)) {
        throw new BridgeProcessCapacityError();
      }
      reservedBytes += nextChunk.byteLength;
      chunks.push(nextChunk);
    }
    if (!processBodyLedger.reserve(totalBytes)) {
      throw new BridgeProcessCapacityError();
    }
    reservedBytes += totalBytes;
    const body = Buffer.concat(chunks);
    return { body, release: () => processBodyLedger.release(reservedBytes) };
  } catch (error) {
    processBodyLedger.release(reservedBytes);
    throw error;
  }
}

function tokensMatch(received) {
  const expected = Buffer.from(bridgeToken, "utf8");
  const actual = Buffer.from(typeof received === "string" ? received : "", "utf8");
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

// Read the bridge token a local caller presented. The gateway accepts two
// header conventions for the same token. "Authorization: Bearer <token>" is the
// bridge convention. "X-API-Key: <token>" is the convention the public Paperclip
// API documents, so an agent that follows those docs sends it first. Both
// headers carry the same per-run token and both reach the same constant-time
// comparison in tokensMatch, so the second header removes a needless 401 without
// widening what the gateway trusts. The header allowlist strips both
// headers before the gateway forwards a request, so neither one leaves the
// sandbox. Authorization wins when a caller presents a bearer token in it.
function readBridgeToken(req) {
  const auth = req.headers.authorization || "";
  if (auth.startsWith("Bearer ")) {
    return auth.slice("Bearer ".length);
  }
  const apiKey = req.headers["x-api-key"];
  return typeof apiKey === "string" ? apiKey : "";
}

function writeJsonResponse(res, status, body) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(body));
}

async function runFileGateway() {
  const requestsDir = path.posix.join(queueDir, "requests");
  const responsesDir = path.posix.join(queueDir, "responses");
  const logsDir = path.posix.join(queueDir, "logs");
  const readyFile = path.posix.join(queueDir, "ready.json");

  async function queueDepth() {
    const entries = await fs.readdir(requestsDir, { withFileTypes: true }).catch(() => []);
    return entries.filter((entry) => entry.isFile() && entry.name.endsWith(".json")).length;
  }

  // Delete request files older than the response deadline. Every live caller
  // cleans its own request file when it times out, so a file this old is an
  // orphan: its writer was killed mid-wait, or a previous gateway process died
  // and left its queue behind. Orphans otherwise count toward the queue-depth
  // cap forever and wedge the gateway at a permanent 503.
  async function sweepStaleRequests() {
    const staleBefore = Date.now() - responseTimeoutMs - 2000;
    const entries = await fs.readdir(requestsDir, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
      const filePath = path.posix.join(requestsDir, entry.name);
      const stats = await fs.stat(filePath).catch(() => null);
      if (stats && stats.mtimeMs < staleBefore) {
        await fs.rm(filePath, { force: true }).catch(() => undefined);
      }
    }
  }

  async function waitForResponse(requestId, reserveResponse) {
    const responsePath = path.posix.join(responsesDir, `${requestId}.json`);
    const deadline = Date.now() + responseTimeoutMs;
    while (Date.now() < deadline) {
      const handle = await fs.open(responsePath, "r").catch(error => {
        if (error.code === "ENOENT") return null;
        throw error;
      });
      if (handle) {
        try {
          const stat = await handle.stat();
          if (stat.size > sandboxBridgeEnvelopeLimit(maxBodyBytes)) throw new Error("Bridge response envelope exceeded the configured size limit.");
          reserveResponse(6 * stat.size + 1);
          const bytes = Buffer.alloc(stat.size + 1);
          let length = 0;
          while (length < bytes.length) {
            const read = await handle.read(bytes, length, bytes.length - length, length);
            if (!read.bytesRead) break;
            length += read.bytesRead;
          }
          if (length !== stat.size) throw new Error("Bridge response envelope changed while reading.");
          return JSON.parse(bytes.subarray(0, length).toString("utf8"));
        } finally {
          await handle.close();
          await fs.rm(responsePath, { force: true }).catch(() => undefined);
        }
      }
      await sleep(pollIntervalMs);
    }
    throw new Error("Timed out waiting for host bridge response.");
  }

  const server = createServer(async (req, res) => {
    // readBodyBytes reserves the body's bytes against the process ledger and
    // hands back a release function; this holds it so the finally below
    // releases those bytes exactly once no matter how this handler ends —
    // its normal completion, a thrown error, a client abort, or a deadline
    // timeout all reach the same finally.
    let releaseBodyReservation = null;
    let envelopeReservation = 0;
    let dispatched = false;
    try {
      const receivedToken = readBridgeToken(req);
      if (!tokensMatch(receivedToken)) {
        writeJsonResponse(res, 401, { error: "Invalid bridge token." });
        return;
      }

      if (await queueDepth() >= maxQueueDepth) {
        // Reclaim orphaned request files before rejecting; only a queue that
        // is genuinely full of live requests gets the 503.
        await sweepStaleRequests();
        if (await queueDepth() >= maxQueueDepth) {
          writeJsonResponse(res, 503, { error: "Bridge request queue is full." });
          return;
        }
      }

      const url = new URL(req.url || "/", "http://127.0.0.1");
      const contentType = typeof req.headers["content-type"] === "string" ? req.headers["content-type"] : "";
      const multipartAttachment = req.method === "POST"
        && /^\/api\/companies\/[^/]+\/issues\/[^/]+\/attachments$/.test(url.pathname)
        && /^multipart\/form-data(?:;|$)/i.test(contentType);
      if (req.method && req.method !== "GET" && req.method !== "HEAD" && !/json/i.test(contentType) && !multipartAttachment) {
        writeJsonResponse(res, 415, { error: "Bridge only accepts JSON request bodies." });
        return;
      }
      const requestId = randomUUID();
      // Reserve encoded envelopes and response decoding separately from the
      // incoming byte buffers. Capacity rejection precedes dispatch, hence 503.
      const { body: requestBody, release } = await readBodyBytes(req);
      releaseBodyReservation = release;
      const reserveBytes = 4 * sandboxBridgeEnvelopeLimit(requestBody.length);
      if (!processBodyLedger.reserve(reserveBytes)) throw new BridgeProcessCapacityError();
      envelopeReservation = reserveBytes;
      const payload = {
        id: requestId,
        method: req.method || "GET",
        path: url.pathname,
        query: url.search,
        headers: normalizeHeaders(req.headers),
        ...encodeSandboxBridgeBody(multipartAttachment ? requestBody : requestBody.toString("utf8"), maxBodyBytes),
        createdAt: new Date().toISOString(),
      };
      const requestPath = path.posix.join(requestsDir, `${requestId}.json`);
      const tempPath = `${requestPath}.tmp`;
      await fs.writeFile(tempPath, `${JSON.stringify(payload)}\n`, "utf8");
      dispatched = true;
      await fs.rename(tempPath, requestPath);

      let response;
      try {
        response = await waitForResponse(requestId, bytes => {
          if (!processBodyLedger.reserve(bytes)) throw new BridgeProcessCapacityError();
          envelopeReservation += bytes;
        });
      } catch (error) {
        // The host never delivered a response inside the deadline. Remove this
        // request's file so it cannot pile up toward the queue-depth cap. The
        // host's normal response write is guarded on the request file, so the
        // removal also tells the host that no caller waits anymore. Without
        // this cleanup a stalled host wedges the gateway at the cap and every
        // later request gets an immediate 503 until run end.
        await fs.rm(requestPath, { force: true }).catch(() => undefined);
        throw error;
      }
      const responseHeaders = response.headers || {};
      // The host marks a possibly-committed mutation with an indeterminate outcome.
      // The host cannot cancel a host operation that is in flight, so the mutation
      // may have committed before the worker aborted the handler. A 5xx status is
      // retryable by convention, so a caller that retries 5xx would apply the
      // mutation twice. Map the indeterminate outcome to a non-retryable 409, so a
      // standard retry policy does not repeat the request. The outcome header and
      // body stay, so a caller that reads them still sees the indeterminate result.
      const bridgeOutcome = responseHeaders["x-paperclip-bridge-outcome"];
      if (bridgeOutcome === "indeterminate") {
        res.statusCode = 409;
      } else {
        res.statusCode = typeof response.status === "number" ? response.status : 200;
      }
      for (const [key, value] of Object.entries(responseHeaders)) {
        if (typeof value !== "string" || key.toLowerCase() === "content-length") continue;
        res.setHeader(key, value);
      }
      res.end(decodeSandboxBridgeBody(response, maxBodyBytes));
    } catch (error) {
      // Capacity rejection before dispatch is retryable. After a mutation was
      // dispatched, a missing or corrupt receipt cannot prove that it failed.
      const uncertainWrite = dispatched && !["GET", "HEAD", "OPTIONS", "TRACE"].includes(req.method || "GET");
      const status = uncertainWrite ? 409 : error instanceof BridgeProcessCapacityError ? 503 : 502;
      if (uncertainWrite) res.setHeader("x-paperclip-bridge-outcome", "indeterminate");
      writeJsonResponse(res, status, {
        error: error instanceof Error ? error.message : String(error),
        ...(uncertainWrite ? { outcome: "indeterminate", retryable: false } : {}),
      });
    } finally {
      releaseBodyReservation?.();
      processBodyLedger.release(envelopeReservation);
    }
  });

  async function shutdown() {
    server.close(() => {
      process.exit(0);
    });
  }

  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());

  await fs.mkdir(requestsDir, { recursive: true });
  await fs.mkdir(responsesDir, { recursive: true });
  await fs.mkdir(logsDir, { recursive: true });

  // Newer Node runtimes do not reliably surface a failed bind through
  // uncaughtException here: with nothing else keeping the event loop alive,
  // the process can drain and exit 0 before the error event is delivered
  // (observed on Node 24/25; Node 22 delivered it). Attach an explicit error
  // listener and pin the loop with a keepalive until the bind settles, so a
  // startup failure exits 1 with the fault on stderr on every runtime.
  const bindKeepalive = setInterval(() => {}, 1000);
  server.once("error", (error) => {
    clearInterval(bindKeepalive);
    process.stderr.write(
      "[paperclip-bridge] server error: " + (error && error.stack ? error.stack : String(error)) + "\n",
    );
    if (!gatewayReady) {
      process.exit(1);
    }
  });
  server.listen(port, host, async () => {
    clearInterval(bindKeepalive);
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Bridge server did not expose a TCP address.");
    }
    const ready = {
      pid: process.pid,
      host,
      port: address.port,
      baseUrl: `http://${host}:${address.port}`,
      startedAt: new Date().toISOString(),
    };
    const tempReadyFile = `${readyFile}.tmp`;
    await fs.writeFile(tempReadyFile, JSON.stringify(ready), "utf8");
    await fs.rename(tempReadyFile, readyFile);
    // The readiness file is on disk, so the host will adopt this process.
    // From here on an uncaught fault must not kill the listener.
    gatewayReady = true;
  });
}

// ---------------------------------------------------------------------------
// http2_v1: run one Node HTTP/2 client session directly on stdin/stdout.
//
// This gateway writes exactly one frame-codec line before it hands stdin and
// stdout to the HTTP/2 client: the READY line, so the host readiness gate
// accepts the same handshake it already accepts for every mode. After that
// one write, only the HTTP/2 client touches stdout: this function calls
// writeFrame no more, and it starts no heartbeat timer, so no non-HTTP/2
// writer can put a byte on stdout between the READY line and the client
// connection preface.
// ---------------------------------------------------------------------------

function createStdioDuplex() {
  const duplex = new Duplex({
    read() {
      // process.stdin pushes bytes through the "data" listener below; there
      // is nothing to pull on demand here.
    },
    write(chunk, _encoding, callback) {
      const flushed = process.stdout.write(chunk);
      if (flushed) {
        callback();
      } else {
        process.stdout.once("drain", () => callback());
      }
    },
  });
  process.stdin.on("data", (chunk) => {
    duplex.push(chunk);
  });
  process.stdin.on("end", () => {
    duplex.push(null);
  });
  process.stdin.on("error", (error) => {
    duplex.destroy(error instanceof Error ? error : new Error(String(error)));
  });
  return duplex;
}

function runHttp2Gateway() {
  function diag(message) {
    // Diagnostics go to stderr only, the same as every other mode.
    process.stderr.write("[paperclip-bridge] " + message + "\n");
  }
  function writeFrame(frame) {
    process.stdout.write(encodeDuplexFrame(frame));
  }

  const authority = "bridge.internal";
  let session = null;
  let unavailable = false;

  function openSession() {
    if (session) return session;
    const stdio = createStdioDuplex();
    session = http2.connect("http://" + authority, {
      createConnection: () => stdio,
    });
    session.on("error", () => {
      unavailable = true;
    });
    session.on("close", () => {
      unavailable = true;
    });
    session.on("goaway", (errorCode, lastStreamId) => {
      diag("host sent GOAWAY (errorCode=" + errorCode + ", lastStreamId=" + lastStreamId + ")");
    });
    return session;
  }

  function forwardOverHttp2(request) {
    return new Promise((resolve, reject) => {
      const activeSession = openSession();
      const query = request.query || "";
      const pathWithQuery =
        query.length === 0 ? request.path : request.path + (query.charAt(0) === "?" ? query : "?" + query);
      const outboundHeaders = Object.assign(
        {
          ":method": request.method,
          ":path": pathWithQuery,
          authorization: "Bearer " + bridgeToken,
        },
        request.headers,
      );
      let stream;
      try {
        stream = activeSession.request(outboundHeaders, { endStream: request.body.length === 0 });
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
        return;
      }
      const chunks = [];
      let status = 502;
      let responseHeaders = {};
      let settled = false;
      const settle = (run) => {
        if (settled) return;
        settled = true;
        run();
      };
      stream.on("response", (headers) => {
        const raw = headers[":status"];
        status = typeof raw === "number" ? raw : Number(raw) || 502;
        responseHeaders = {};
        for (const [key, value] of Object.entries(headers)) {
          if (key.charAt(0) === ":" || value == null) continue;
          responseHeaders[key] = Array.isArray(value) ? value.join(", ") : String(value);
        }
      });
      stream.on("data", (chunk) => chunks.push(chunk));
      stream.once("end", () =>
        settle(() => resolve({ status: status, headers: responseHeaders, body: Buffer.concat(chunks) })),
      );
      stream.once("error", (error) =>
        settle(() => reject(error instanceof Error ? error : new Error(String(error)))),
      );
      stream.once("aborted", () => settle(() => reject(new Error("Bridge HTTP/2 stream aborted."))));
      if (request.body.length > 0) {
        stream.end(request.body);
      } else if (!stream.writableEnded) {
        stream.end();
      }
    });
  }

  const server = createServer(async (req, res) => {
    // readBodyBytes reserves the body's bytes against the process ledger
    // and hands back a release function; this holds it so the finally
    // below releases those bytes exactly once no matter how this handler
    // ends — its normal completion, a thrown error, a client abort, or a
    // deadline timeout all reach the same finally.
    let releaseBodyReservation = null;
    try {
      const receivedToken = readBridgeToken(req);
      if (!tokensMatch(receivedToken)) {
        writeJsonResponse(res, 401, { error: "Invalid bridge token." });
        return;
      }
      if (unavailable) {
        writeJsonResponse(res, 503, { error: "bridge_unavailable" });
        return;
      }
      const url = new URL(req.url || "/", "http://127.0.0.1");
      const { body: requestBodyBuffer, release } = await readBodyBytes(req);
      releaseBodyReservation = release;
      let response;
      try {
        response = await forwardOverHttp2({
          method: req.method || "GET",
          path: url.pathname,
          query: url.search,
          headers: normalizeHeaders(req.headers),
          body: requestBodyBuffer,
        });
      } catch (error) {
        writeJsonResponse(res, 502, { error: error instanceof Error ? error.message : String(error) });
        return;
      }
      // The host marks a possibly-committed mutation with an indeterminate outcome.
      // The host cannot cancel a host operation that is in flight, so the mutation
      // may have committed before the worker aborted the handler. A 5xx status is
      // retryable by convention, so a caller that retries 5xx would apply the
      // mutation twice. Map the indeterminate outcome to a non-retryable 409, so a
      // standard retry policy does not repeat the request. The outcome header and
      // body stay, so a caller that reads them still sees the indeterminate result.
      const bridgeOutcome = (response.headers || {})["x-paperclip-bridge-outcome"];
      if (bridgeOutcome === "indeterminate") {
        res.statusCode = 409;
      } else {
        res.statusCode = typeof response.status === "number" ? response.status : 200;
      }
      for (const [key, value] of Object.entries(response.headers || {})) {
        if (typeof value !== "string" || key.toLowerCase() === "content-length") continue;
        res.setHeader(key, value);
      }
      res.end(response.body);
    } catch (error) {
      // A denied process-ledger reservation is retryable: the caller should
      // try again once other in-flight bodies release their bytes. Every
      // other body-read or handling fault stays a generic 502.
      const status = error instanceof BridgeProcessCapacityError ? 503 : 502;
      writeJsonResponse(res, status, { error: error instanceof Error ? error.message : String(error) });
    } finally {
      releaseBodyReservation?.();
    }
  });

  process.on("SIGINT", () => {
    try {
      server.close();
    } catch (error) {
      diag("server close error: " + (error && error.message ? error.message : String(error)));
    }
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    try {
      server.close();
    } catch (error) {
      diag("server close error: " + (error && error.message ? error.message : String(error)));
    }
    process.exit(0);
  });

  // Bind-or-exit, the same rule every mode applies: the host assigns a
  // positive loopback port, and the gateway binds exactly that port or exits
  // nonzero. It never selects a different port.
  if (!Number.isInteger(port) || port <= 0) {
    diag("http2 gateway requires a positive assigned PAPERCLIP_BRIDGE_PORT; got " + String(port));
    process.exit(1);
  }
  server.on("error", (error) => {
    diag(
      "http2 gateway could not bind port " +
        String(port) +
        ": " +
        (error && error.message ? error.message : String(error)),
    );
    process.exit(1);
  });
  server.listen(port, host, () => {
    const address = server.address();
    if (!address || typeof address === "string") {
      diag("http2 gateway did not expose a TCP address");
      process.exit(1);
      return;
    }
    // Send the one frame-codec line on this path: the READY line the host
    // readiness gate expects. Open the HTTP/2 client session on the very next
    // statement, so the client connection preface is the next byte the host
    // sees after READY, with no other writer in between.
    writeFrame({ version: DUPLEX_FRAME_VERSION, type: "ready", nonce: bridgeNonce });
    gatewayReady = true;
    openSession();
  });
}

// The startup check above already rejected every value except http2 and
// queue, so this dispatch names both modes explicitly and never falls
// through to the queue gateway for an unsupported mode.
if (bridgeMode === "http2_v1") {
  runHttp2Gateway();
} else if (bridgeMode === "queue_v1") {
  await runFileGateway();
} else {
  throw new Error("Unsupported PAPERCLIP_API_BRIDGE_MODE: " + bridgeMode);
}