"""Issue #70 regression: pressing 重新生成 repeatedly must not just alternate between two comments.
Synthetic data only. Run after scripts/build-site.sh."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading
ROOT = Path(__file__).resolve().parents[1] / 'site'
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kw): super().__init__(*args,directory=str(ROOT),**kw)
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True);ctx=browser.new_context();ctx.set_default_timeout(30000)
        page=ctx.new_page();page.on('dialog',lambda d:d.accept());errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(base);page.locator('#menuTools summary').click();page.locator('#importBtn').click()
        page.locator('#rosterText').fill('座號,姓名\n1,測試甲');page.locator('#previewImport').click();page.locator('#applyImport').click()
        expect(page.locator('.row')).to_have_count(1);page.locator('.row').nth(0).click()
        for i in range(1,6):page.locator(f'[data-score="{i}:4"]').click()
        ta=page.locator('[data-comment]');expect(ta).not_to_have_value('')
        seen=[ta.input_value()]
        for _ in range(5):
            before=ta.input_value();page.locator('[data-generate]').click()
            page.wait_for_function('(b)=>{const t=document.querySelector("[data-comment]");return t&&t.value&&t.value!==b}',arg=before)
            seen.append(ta.input_value())
        assert len(set(seen))==len(seen),('regeneration repeated a comment',len(set(seen)),len(seen))
        assert not errors,errors
        browser.close()
    print('regenerate-variety OK')
finally:
    server.shutdown()
