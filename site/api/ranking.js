const proxy = require('./_proxy.cjs');
module.exports = (req,res) => proxy(req,res,'/api/ranking?cat='+encodeURIComponent(req.query.cat||'xp'));
