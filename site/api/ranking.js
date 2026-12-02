const { configurado, responde, cabecalhos, ranking } = require('./_lib');
module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') { cabecalhos(req, res); return res.status(204).end(); }
  if (!configurado()) return responde(req, res, 503, { erro: 'banco não configurado' });
  try { responde(req, res, 200, await ranking(String(req.query.cat || 'xp'), req.query.id ? String(req.query.id) : null)); }
  catch (e) { responde(req, res, 502, { erro: 'banco fora do ar' }); }
};
