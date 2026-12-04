/*
 * Vercel 排程 → 觸發 GitHub Actions（共用邏輯）
 *
 * 【為什麼需要】GitHub 自己的排程在 2026/12 把 12/02、12/04 整天的三個時段都跳過，
 * 儀表板停在前一天。GitHub 文件明寫排程在高負載時可能延遲或被丟棄，加備援時段也救不了。
 * 改由 Vercel Cron 準時呼叫這裡，再用 GitHub API 觸發 workflow_dispatch。
 * GitHub 自己的排程仍保留當備援（已更新過的會自動略過，不會重複抓）。
 *
 * 【安全】這兩支 API 是公開網址，任何人都能呼叫，所以：
 *   1. 必須帶 Vercel Cron 自動附上的 Authorization: Bearer <CRON_SECRET>，否則 401。
 *      沒驗證的話，別人可以一直打這個網址，耗光 Actions 額度。
 *   2. 只能觸發程式裡寫死的那兩支 workflow，不接受外部指定。
 *   3. GitHub 權杖只存在 Vercel 的加密環境變數 GH_DISPATCH_TOKEN，
 *      權限只給「這個 repo 的 Actions 讀寫」，不在程式碼或網頁裡出現。
 *
 * 檔名以底線開頭，Vercel 不會把它當成一個網址公開。
 */
'use strict';

const REPO = 'abcdefgpeter123-ctrl/stock';

async function dispatch(req, res, workflow, inputs) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    res.status(401).json({ ok: false, error: 'unauthorized' });
    return;
  }
  const token = process.env.GH_DISPATCH_TOKEN;
  if (!token) {
    res.status(500).json({ ok: false, error: 'GH_DISPATCH_TOKEN 未設定' });
    return;
  }

  const r = await fetch(
    `https://api.github.com/repos/${REPO}/actions/workflows/${workflow}/dispatches`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'stock-dashboard-vercel-cron',
      },
      body: JSON.stringify({ ref: 'main', ...(inputs ? { inputs } : {}) }),
    });

  // 成功時 GitHub 回 204、沒有內容。失敗把原因帶回來，Vercel 的日誌看得到。
  if (r.status === 204) {
    res.status(200).json({ ok: true, workflow });
  } else {
    const detail = (await r.text()).slice(0, 300);
    console.error(`dispatch ${workflow} failed: ${r.status} ${detail}`);
    res.status(502).json({ ok: false, workflow, status: r.status, detail });
  }
}

module.exports = { dispatch };
