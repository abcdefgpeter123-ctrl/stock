// 美股資料更新：Vercel Cron 每個交易日早上 7 點多呼叫一次（排程寫在 vercel.json）
const { dispatch } = require('./_dispatch');

module.exports = (req, res) => dispatch(req, res, 'update-us-data.yml');
