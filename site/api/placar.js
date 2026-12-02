const { configurado, responde, cabecalhos, placar } = require('./_lib');
module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') { cabecalhos(req, res); return res.status(204).end(); }
  if (req.method !== 'POST') return responde(req, res, 405, { erro: 'use POST' });
  if (!configurado()) return responde(req, res, 503, { erro: 'banco não configurado' });
  let body = req.body;
  try { if (typeof body === 'string') body = JSON.parse(body); } catch { return responde(req, res, 400, { erro: 'json' }); }
  if (!body || typeof body !== 'object' || JSON.stringify(body).length > 4000) return responde(req, res, 400, { erro: 'json' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
  try { const r = await placar(body, ip); responde(req, res, r.code, r.obj); }
  catch (e) { responde(req, res, 502, { erro: 'banco fora do ar' }); }
};
