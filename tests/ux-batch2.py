"""介面第 2 批（UX-AUDIT-20261209 F3 F5 F7 F10，2026-12-12 定案）瀏覽器測試；只用合成資料。"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading
ROOT = Path(__file__).resolve().parents[1] / 'site'
class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kw): super().__init__(*args, directory=str(ROOT), **kw)
    def log_message(self, *args): pass
server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'
NAMES = [f'範例{c}{i:02d}' for i, c in enumerate('甲乙丙丁戊己', start=1)]

def visible_in(pg, sel, box_sel):
    """sel 的元素整個落在 box_sel 容器的可視範圍與視窗內。"""
    return pg.evaluate("""([s,b])=>{const e=document.querySelector(s),c=document.querySelector(b);if(!e||!c)return false;
      const r=e.getBoundingClientRect(),k=c.getBoundingClientRect();
      return r.top>=k.top-1&&r.bottom<=k.bottom+1&&r.bottom<=innerHeight+1&&r.height>0}""", [sel, box_sel])

def setup(page):
    page.goto(base)
    page.locator('#menuTools summary').click(); page.locator('#importBtn').click()
    page.locator('#rosterText').fill('\n'.join(f'{i+1:02d} {n}' for i, n in enumerate(NAMES)))
    page.locator('#applyImport').click(); expect(page.locator('.row')).to_have_count(6)

def score(page, vals):
    for i, v in enumerate(vals, start=1): page.locator(f'[data-score="{i}:{v}"]').click()

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    errors = []
    page = browser.new_page(viewport={'width': 1280, 'height': 800})
    page.on('pageerror', lambda e: errors.append(str(e))); page.on('dialog', lambda d: d.accept())
    setup(page)
    # F3：主按鈕寫出要去誰；目前這位評完後指向下一位未完成；底部「下一位」不再是第二個主色鍵
    page.locator('.row').first.click()
    expect(page.locator('#primaryAct .pa-long')).to_have_text('繼續評分')
    expect(page.locator('#primaryAct')).to_contain_text('範例甲01')
    score(page, [4, 4, 4, 4, 4])
    expect(page.locator('#primaryAct .pa-long')).to_have_text('前往下一位未完成')
    expect(page.locator('#primaryAct')).to_contain_text('範例乙02')
    expect(page.locator('[data-browse-next]')).not_to_have_class('btn pri')
    page.locator('#primaryAct').click()
    expect(page.locator('.student.open .name')).to_have_text('範例乙02')
    for size in ((375, 812), (320, 700)):
        page.set_viewport_size({'width': size[0], 'height': size[1]})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), size

    # F5：檢查評語分三組，已通過預設收合，可直接點名字前往
    page.set_viewport_size({'width': 1280, 'height': 800})
    page.locator('#rail [data-goto="2"]').click(); expect(page.locator('#auditDialog')).to_be_visible()
    expect(page.locator('#auditSummary')).to_contain_text('必須處理 5 位')
    expect(page.locator('[data-group=must] > summary')).to_have_text('必須處理（5 位）')
    expect(page.locator('[data-group=must]')).to_have_attribute('open', '')
    ok = page.locator('[data-group=advise], [data-group=passed]')
    expect(ok.locator('.audit-row')).to_have_count(1)
    if page.locator('[data-group=passed]').count(): assert page.locator('[data-group=passed]').get_attribute('open') is None
    page.locator('[data-group=must] [data-audit-id]').first.click()
    expect(page.locator('#auditDialog')).to_be_hidden(); expect(page.locator('.student.open .name')).to_have_text('範例乙02')

    # F7：手機由詳情回名單時，停在目前這位且有高亮
    m = browser.new_page(viewport={'width': 375, 'height': 667})
    m.on('pageerror', lambda e: errors.append(str(e))); m.on('dialog', lambda d: d.accept())
    m.goto(base)
    m.locator('#menuTools summary').click(); m.locator('#importBtn').click()
    m.locator('#rosterText').fill('\n'.join(f'{i:02d} 合成學生{i:02d}' for i in range(1, 41)))
    m.locator('#applyImport').click(); expect(m.locator('.row')).to_have_count(40)
    m.locator('.row').nth(30).click(); expect(m.locator('.student.open .name')).to_have_text('合成學生31')
    m.locator('[data-back]').click()
    cur = m.locator('.row[aria-current=true]'); expect(cur).to_contain_text('合成學生31')
    box = cur.bounding_box()
    assert box['y'] >= 52 and box['y'] + box['height'] <= 667 - 56, box
    m.close()

    assert not errors, errors
    browser.close()
server.shutdown()
print('PASS ux-batch2')
