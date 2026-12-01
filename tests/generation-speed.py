"""P4：瀏覽器內單次評語生成時間量測（只量測、不斷言，不納入 pre-push）。
合成資料，不含真實學生。先跑 scripts/build-site.sh，再執行：python tests/generation-speed.py
量測邏輯在 tests/generation-speed.js（也可貼到瀏覽器主控台手動跑）。
每個組合只量 1 次：deep-nlg.mjs 有候選池快取，同組合連續重複會命中快取，量不到第一次出現的成本。
輸出：每組合「點擊第 6 向度分數 → 評語存檔」的毫秒數，以及期間主執行緒最長任務（長任務＝畫面卡住的時間）。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading, json, sys

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
SCRIPT = (ROOT / 'tests' / 'generation-speed.js').read_text(encoding='utf-8')
ROUNDS = int(sys.argv[1]) if len(sys.argv) > 1 else 3  # 整輪重跑次數（每輪重新載入頁面、快取清空）

def C(label, s, note=''):
    return {'label': label, 'scores': [int(c) for c in s], 'note': note}

CASES = [C('暖機445454', '445454'), C('混合534243', '534243'), C('555555', '555555'), C('混合241532', '241532'),
         C('333333', '333333'), C('111111', '111111'), C('混合435354', '435354'), C('444444', '444444'),
         C('混合323432', '323432'), C('222222', '222222'), C('混合515151', '515151'),
         C('444444+常遲到', '444444', '常遲到，忘記帶課本'), C('混合354435', '354435'), C('混合212132', '212132')]

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw): super().__init__(*a, directory=str(SITE), **kw)
    def log_message(self, *a): pass

server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}'
by = {}
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        for n in range(ROUNDS):
            ctx = browser.new_context(); page = ctx.new_page(); page.set_default_timeout(120000)
            page.goto(base); page.evaluate(SCRIPT)
            page.evaluate('([c])=>GS.seed(c,1)', [CASES])
            page.reload(); page.evaluate(SCRIPT)
            out = page.evaluate('GS.run()')
            for r in out['results']:
                by.setdefault(r['label'], []).append((r['ms'], r['longestTask'], r['ok']))
            ctx.close()
        browser.close()
finally:
    server.shutdown()

def med(v): v = sorted(v); return v[(len(v) - 1) // 2]
print(f'{"組合":<16}{"中位數 ms":>10}{"最大 ms":>10}{"最長任務中位 ms":>16}{"最長任務最大 ms":>16}  成功')
for label, rows in by.items():
    ms = [r[0] for r in rows]; lt = [r[1] for r in rows]
    print(f'{label:<16}{med(ms):>10}{max(ms):>10}{med(lt):>16}{max(lt):>16}  {all(r[2] for r in rows)}')
