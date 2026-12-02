// API do jogo Guarapari Pixel: ranking (e, no futuro, contas e benefícios).
// Só escuta em 127.0.0.1; o acesso público é pelo túnel da Cloudflare (nenhuma porta aberta no servidor).
// Uso: PORT=5190 node api/server.mjs     Dados: api/data/placar.json (fora do git)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 5190), HOST = process.env.HOST || '127.0.0.1';
const ARQ = path.join(here, 'data/placar.json');
const ORIGENS = new Set(['https://esquinas284.github.io', 'http://localhost:5178', 'http://127.0.0.1:5178', ...(process.env.ORIGENS || '').split(',').filter(Boolean)]);
const CATS = { xp: 'xp', peixes: 'peixes', fresco: 'fresco', album: 'album' };
// limites contra trapaça: quanto cada número pode crescer por minuto desde o último envio
const MAX_POR_MIN = { xp: 900, peixes: 6, fresco: 60, album: 20, conchas: 6 };
const MAX_ABS = { xp: 5e6, peixes: 1e5, fresco: 500, album: 5000, conchas: 24 };

fs.mkdirSync(path.dirname(ARQ), { recursive: true });
let db = { jogadores: {}, donosDoArroba: {} };
try { db = JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch {}
let sujo = false;
setInterval(() => { if (!sujo) return; sujo = false; const tmp = ARQ + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(db)); fs.renameSync(tmp, ARQ); }, 5000);

const limpaNome = s => String(s || '').normalize('NFC').replace(/[^\p{L}\p{N} @._'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24) || 'Visitante';
const PALAVRAO = /(porra|caralho|merda|puta|fdp|buceta|viado|corno|arrombad)/i;
const ultimoIp = new Map();

function responde(res, code, obj, origem) {
  const h = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
  if (origem && ORIGENS.has(origem)) { h['access-control-allow-origin'] = origem; h['vary'] = 'Origin'; h['access-control-allow-methods'] = 'GET,POST,OPTIONS'; h['access-control-allow-headers'] = 'content-type'; }
  res.writeHead(code, h); res.end(JSON.stringify(obj));
}

function placar(body, ip) {
  const id = String(body.id || '');
  if (!/^p[a-z0-9]{8,24}$/.test(id)) return { erro: 'id' };
  const agora = Date.now(), ant = db.jogadores[id];
  const novo = { id, nome: limpaNome(body.nome), em: agora };
  if (PALAVRAO.test(novo.nome)) novo.nome = 'Visitante';
  // @ de morador: só o primeiro aparelho que usar fica com ele (os outros aparecem sem o @)
  const u = body.u && /^[\w.]{1,30}$/.test(body.u) ? body.u.toLowerCase() : null;
  if (u) { const dono = db.donosDoArroba[u]; if (!dono) db.donosDoArroba[u] = id; if ((db.donosDoArroba[u] || id) === id) { novo.u = u; novo.nome = '@' + u; } else novo.nome = novo.nome.replace(/^@/, ''); }
  const min = ant ? Math.max(1, (agora - ant.em) / 60000) : 30;
  for (const k of Object.keys(MAX_ABS)) {
    let v = Math.max(0, Math.floor(Number(body[k]) || 0));
    const base = ant?.[k] || 0;
    v = Math.min(v, MAX_ABS[k], base + MAX_POR_MIN[k] * min); // não cresce mais rápido que o possível
    novo[k] = Math.max(base, v);
  }
  novo.nivel = Math.floor((1 + Math.sqrt(1 + novo.xp / 7.5)) / 2);
  db.jogadores[id] = novo; sujo = true;
  return { ok: true };
}

function ranking(cat, id) {
  const k = CATS[cat] || 'xp';
  const lista = Object.values(db.jogadores).filter(j => (j[k] || 0) > 0).sort((a, b) => (b[k] || 0) - (a[k] || 0) || a.em - b.em);
  const pub = (j) => ({ nome: j.nome, nivel: j.nivel, xp: j.xp, peixes: j.peixes, fresco: j.fresco, album: j.album, eu: j.id === id });
  const pos = lista.findIndex(j => j.id === id);
  return { cat: k, total: lista.length, top: lista.slice(0, 50).map(pub), voce: pos >= 0 ? { ...pub(lista[pos]), pos: pos + 1 } : null };
}

http.createServer((req, res) => {
  const origem = req.headers.origin, ip = req.headers['cf-connecting-ip'] || req.socket.remoteAddress;
  const url = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') return responde(res, 204, {}, origem);
  if (req.method === 'GET' && url.pathname === '/api/saude') return responde(res, 200, { ok: true, jogadores: Object.keys(db.jogadores).length }, origem);
  if (req.method === 'GET' && url.pathname === '/api/ranking') return responde(res, 200, ranking(url.searchParams.get('cat'), url.searchParams.get('id')), origem);
  if (req.method === 'POST' && url.pathname === '/api/placar') {
    const t = ultimoIp.get(ip) || 0; if (Date.now() - t < 4000) return responde(res, 429, { erro: 'devagar' }, origem);
    ultimoIp.set(ip, Date.now()); if (ultimoIp.size > 50000) ultimoIp.clear();
    let raw = '';
    req.on('data', c => { raw += c; if (raw.length > 4000) req.destroy(); });
    req.on('end', () => { try { responde(res, 200, placar(JSON.parse(raw), ip), origem); } catch { responde(res, 400, { erro: 'json' }, origem); } });
    return;
  }
  responde(res, 404, { erro: 'nada aqui' }, origem);
}).listen(PORT, HOST, () => console.log(`API Guarapari Pixel em http://${HOST}:${PORT}`));
