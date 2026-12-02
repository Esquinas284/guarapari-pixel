const { configurado, redis, responde, cabecalhos } = require('./_lib');
module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') { cabecalhos(req, res); return res.status(204).end(); }
  if (!configurado()) return responde(req, res, 503, { ok: false, erro: 'banco não configurado (Vercel > Storage > Upstash)' });
  try { const [n] = await redis(['ZCARD', 'rk:xp']); responde(req, res, 200, { ok: true, jogadores: n || 0 }); }
  catch (e) { responde(req, res, 502, { ok: false, erro: 'banco fora do ar' }); }
};
