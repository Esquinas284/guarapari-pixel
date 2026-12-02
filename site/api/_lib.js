// Ranking de Guarapari Pixel nas funções do Vercel, guardado num Redis da Upstash (plano grátis).
// As variáveis aparecem sozinhas quando o banco Upstash é ligado ao projeto em Vercel > Storage.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

const ORIGENS = new Set(['https://guaraparipixel.vercel.app', 'https://esquinas284.github.io', 'http://localhost:5178', 'http://127.0.0.1:5178']);
const CATS = { xp: 'xp', peixes: 'peixes', fresco: 'fresco', album: 'album' };
// limites contra trapaça: quanto cada número pode crescer por minuto desde o último envio
const MAX_POR_MIN = { xp: 900, peixes: 6, fresco: 60, album: 20, conchas: 6 };
const MAX_ABS = { xp: 5e6, peixes: 1e5, fresco: 500, album: 5000, conchas: 24 };
const PALAVRAO = /(porra|caralho|merda|puta|fdp|buceta|viado|corno|arrombad)/i;

const configurado = () => !!(URL_ && TOKEN);
async function redis(...cmds) { // pipeline: várias ordens numa ida só
  const r = await fetch(URL_ + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: JSON.stringify(cmds) });
  if (!r.ok) throw new Error('redis ' + r.status);
  return (await r.json()).map(x => x.result);
}

function cabecalhos(req, res) {
  const o = req.headers.origin;
  if (o && ORIGENS.has(o)) { res.setHeader('access-control-allow-origin', o); res.setHeader('vary', 'Origin'); res.setHeader('access-control-allow-methods', 'GET,POST,OPTIONS'); res.setHeader('access-control-allow-headers', 'content-type'); }
  res.setHeader('cache-control', 'no-store'); res.setHeader('x-content-type-options', 'nosniff');
}
function responde(req, res, code, obj) { cabecalhos(req, res); res.status(code).json(obj); }

const limpaNome = s => String(s || '').normalize('NFC').replace(/[^\p{L}\p{N} @._'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24) || 'Visitante';
const nivelDe = xp => Math.floor((1 + Math.sqrt(1 + xp / 7.5)) / 2);

async function placar(body, ip) {
  const id = String(body.id || '');
  if (!/^p[a-z0-9]{8,24}$/.test(id)) return { code: 400, obj: { erro: 'id' } };
  // 1 envio a cada 4 s por aparelho, e no máximo 120 por minuto por rede (no 4G muita gente divide o mesmo IP)
  const minuto = Math.floor(Date.now() / 60000);
  const [livre, porRede] = await redis(['SET', 'rl:' + id, '1', 'EX', '4', 'NX'], ['INCR', `rli:${ip}:${minuto}`], ['EXPIRE', `rli:${ip}:${minuto}`, '90']);
  if (livre !== 'OK' || porRede > 120) return { code: 429, obj: { erro: 'devagar' } };
  const u = body.u && /^[\w.]{1,30}$/.test(body.u) ? String(body.u).toLowerCase() : null;
  const [antRaw, dono] = await redis(['GET', 'j:' + id], u ? ['HGET', 'donos', u] : ['PING']);
  const ant = antRaw ? JSON.parse(antRaw) : null, agora = Date.now();
  const novo = { id, nome: limpaNome(body.nome), em: agora };
  if (PALAVRAO.test(novo.nome)) novo.nome = 'Visitante';
  const cmds = [];
  // @ de morador: só o primeiro aparelho que usar fica com ele (os outros aparecem sem o @)
  if (u) { const d = u && dono && dono !== 'PONG' ? dono : null; if (!d) cmds.push(['HSETNX', 'donos', u, id]); if (!d || d === id) { novo.u = u; novo.nome = '@' + u; } else novo.nome = novo.nome.replace(/^@/, ''); }
  const min = ant ? Math.max(1, (agora - ant.em) / 60000) : 30;
  for (const k of Object.keys(MAX_ABS)) {
    let v = Math.max(0, Math.floor(Number(body[k]) || 0));
    const base = ant?.[k] || 0;
    v = Math.min(v, MAX_ABS[k], base + MAX_POR_MIN[k] * min); // não cresce mais rápido que o possível
    novo[k] = Math.max(base, v);
  }
  novo.nivel = nivelDe(novo.xp);
  cmds.push(['SET', 'j:' + id, JSON.stringify(novo)]);
  for (const k of Object.values(CATS)) if (novo[k] > 0) cmds.push(['ZADD', 'rk:' + k, String(novo[k]), id]);
  await redis(...cmds);
  return { code: 200, obj: { ok: true } };
}

async function ranking(cat, id) {
  const k = CATS[cat] || 'xp';
  const [ids, total, pos] = await redis(['ZREVRANGE', 'rk:' + k, '0', '49'], ['ZCARD', 'rk:' + k], id ? ['ZREVRANK', 'rk:' + k, id] : ['PING']);
  const busca = [...(ids || [])]; if (typeof pos === 'number' && pos >= 50) busca.push(id);
  const js = busca.length ? (await redis(['MGET', ...busca.map(x => 'j:' + x)]))[0].map(x => (x ? JSON.parse(x) : null)) : [];
  const pub = j => ({ nome: j.nome, nivel: j.nivel, xp: j.xp, peixes: j.peixes, fresco: j.fresco, album: j.album, eu: j.id === id });
  const top = js.slice(0, (ids || []).length).filter(Boolean).map(pub);
  const eu = typeof pos === 'number' ? js[busca.indexOf(id)] : null;
  return { cat: k, total: total || 0, top, voce: eu ? { ...pub(eu), pos: pos + 1 } : null };
}

module.exports = { configurado, redis, responde, cabecalhos, placar, ranking };
