// 台股資料更新：Vercel Cron 每個交易日 18 點多呼叫一次（排程寫在 vercel.json）
const { dispatch } = require('./_dispatch');

module.exports = (req, res) =>
  // source 讓 workflow 分辨「排程自動觸發」和「手動觸發」——只有手動與週五才產生週報
  dispatch(req, res, 'update-data.yml', { as_of: '', source: 'vercel-cron' });
