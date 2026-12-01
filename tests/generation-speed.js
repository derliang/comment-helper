// P4 瀏覽器生成速度量測（只量測、不斷言）。合成資料，不含真實學生。
// 注意：deep-nlg.mjs 有候選池快取（最近 6 組），同一組合連續重複會命中快取；要量「第一次出現的組合」請每組只跑 1 次。
// 用法：在已建置的 site/ 頁面依序執行
//   1. GS.seed(cases, reps)   → 寫入合成班級到 localStorage，之後重新整理頁面
//   2. await GS.run()         → 逐位點下第 6 向度分數，量「點擊 → 評語存檔」的時間與主執行緒最長任務
// tests/generation-speed.py 用 Playwright 自動化同樣步驟；也可貼到瀏覽器主控台手動跑。
(() => {
  const KEY = 'comment-helper-v1';
  const id = () => 'gs-' + Math.random().toString(36).slice(2, 10);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const GS = {
    // cases: [{label, scores:[6 個 1～5], note}]；每個組合建 reps 位學生，第 6 向度留空等點擊
    seed(cases, reps) {
      const students = [];
      let seat = 1;
      for (const c of cases) for (let k = 0; k < reps; k++) {
        students.push({ id: id(), seat: String(seat).padStart(2, '0'), name: '測試' + seat++, studentId: '',
          scores: [...c.scores.slice(0, 5), null], note: c.note || '', comment: '', gsLabel: c.label, gsLast: c.scores[5] });
      }
      const db = { version: 1, projects: [{ id: id(), name: '速度量測（合成）', students, open: null }], history: [], instant: true, endpoint: '' };
      localStorage.setItem(KEY, JSON.stringify(db));
      return students.length;
    },
    async run() {
      const longTasks = [];
      const obs = new PerformanceObserver(l => { for (const e of l.getEntries()) longTasks.push({ start: e.startTime, dur: e.duration }); });
      obs.observe({ type: 'longtask', buffered: true });
      await sleep(100); // 讓觀察器先就位，否則第一筆長任務可能漏抓
      const plan = JSON.parse(localStorage.getItem(KEY)).projects[0].students.map(s => ({ id: s.id, label: s.gsLabel, last: s.gsLast }));
      const results = [];
      for (const s of plan) {
        document.querySelector(`[data-pick="${s.id}"]`).click();
        await sleep(50);
        const btn = document.querySelector(`article[data-id="${s.id}"] [data-score="5:${s.last}"]`);
        if (!btn) throw Error('找不到評分按鈕 ' + s.id);
        const t0 = performance.now();
        btn.click();
        let rec;
        for (;;) {
          await sleep(10);
          rec = JSON.parse(localStorage.getItem(KEY)).projects[0].students.find(x => x.id === s.id);
          if (rec.comment && !rec.pending && !rec.stale) break;
          if (rec.generationError) break;
          if (performance.now() - t0 > 60000) throw Error('逾時 ' + s.label);
        }
        const t1 = performance.now();
        const lt = longTasks.filter(x => x.start >= t0 - 5 && x.start <= t1).map(x => x.dur);
        results.push({ label: s.label, ms: Math.round(t1 - t0), longestTask: Math.round(Math.max(0, ...lt)), ok: Boolean(rec.comment), comment: rec.comment, error: rec.generationError || '' });
      }
      obs.disconnect();
      const summary = {};
      for (const r of results) (summary[r.label] ||= []).push(r);
      const stat = a => { const v = [...a].sort((x, y) => x - y); return { median: v[Math.floor((v.length - 1) / 2)], max: v[v.length - 1], first: a[0] }; };
      return { results, summary: Object.fromEntries(Object.entries(summary).map(([k, v]) => [k, { n: v.length, total: stat(v.map(x => x.ms)), longestTask: stat(v.map(x => x.longestTask)), ok: v.every(x => x.ok) }])) };
    }
  };
  window.GS = GS;
})();
