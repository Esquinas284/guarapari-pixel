const proxy = require('./_proxy.cjs');
module.exports = (req,res) => proxy(req,res,'/api/placar');
