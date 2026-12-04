// Servidor estático do Guarapari Pixel.
//   Desenvolvimento: node server.js                 -> http://localhost:5178 (inclui rota /__save para gerar imagens/quadros)
//   Produção:        NODE_ENV=production node server.js  -> só 127.0.0.1, sem /__save, cabeçalhos de segurança
const http = require('http'), fs = require('fs'), path = require('path');
const { createHash } = require('node:crypto');
const root = __dirname;
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const importMap = html.match(/<script type="importmap">([\s\S]*?)<\/script>/)?.[1];
const importMapHash = importMap == null ? '' : " 'sha256-" + createHash('sha256').update(importMap).digest('base64') + "'";
const PROD = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT || 5178);
const host = process.env.HOST || (PROD ? '127.0.0.1' : '0.0.0.0');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };
const SEC = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'" + importMapHash + "; style-src 'self' https://fonts.googleapis.com 'unsafe-inline'; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https://guaraparipixel.vercel.app https://esquinas284.github.io https://207-244-243-1.sslip.io wss://207-244-243-1.sslip.io" + (PROD ? '' : ' http://127.0.0.1:5190 http://127.0.0.1:15191 ws://127.0.0.1:15191') + "; frame-ancestors 'self'; base-uri 'self'",
};
// nunca servir: código do servidor, pastas internas, arquivos ocultos
const BLOCK = [/^\/server\.js$/, /^\/_render(\/|$)/, /\/\./, /\/package\.json$/];

http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); return res.end(); }
  if (!PROD && req.method === 'POST' && url.startsWith('/__save/')) return devSave(req, res, url);
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, SEC); return res.end(); }
  if (BLOCK.some(r => r.test(url))) { res.writeHead(404, SEC); return res.end('404'); }
  if (url === '/healthz') { res.writeHead(200, { ...SEC, 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' }); return res.end('ok'); }
  const file = path.normalize(path.join(root, url.endsWith('/') ? url + 'index.html' : url));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403, SEC); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { ...SEC, 'Content-Type': 'text/plain' }); return res.end('404'); }
    const ext = path.extname(file);
    // os dados da cidade mudam o tempo todo; o resto pode ficar em cache curto
    const cache = url.startsWith('/data/') || ext === '.html' || !PROD ? 'no-store' : 'public, max-age=300';
    res.writeHead(200, { ...SEC, 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': cache, 'Content-Length': st.size });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}).listen(port, host, () => console.log(`Guarapari Pixel em http://${host}:${port} (${PROD ? 'produção' : 'desenvolvimento'})`));

// DEV: salva imagens geradas no navegador (og.png, quadros de vídeo). Desligado em produção.
function devSave(req, res, url) {
  const rel = url.slice('/__save/'.length);
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
  let dest = null;
  if (/^[a-z0-9-]+\.png$/.test(rel)) dest = path.join(root, rel);
  const m = rel.match(/^frames\/(ep\d+)\/(\d{5}\.png|done\.txt)$/);
  if (m) { const dir = path.join(root, '_render', m[1]); fs.mkdirSync(dir, { recursive: true }); dest = path.join(dir, m[2]); }
  if (!local || !dest) { res.writeHead(403); return res.end(); }
  const chunks = [];
  req.on('data', c => chunks.push(c));
  req.on('end', () => { fs.writeFileSync(dest, Buffer.concat(chunks)); res.writeHead(200); res.end('ok'); });
}
