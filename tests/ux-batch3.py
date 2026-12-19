"""介面第 3 批（UX-AUDIT-20261209 F4 F9，2026-12-19）瀏覽器測試；只用合成資料。"""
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


SHOT = Path(__file__).resolve().parents[1] / 'docs' / 'design' / 'ux-batch3'
SHOT.mkdir(exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    errors = []
    # ---- F4：未選鍵白底細框，選取鍵才填實色 ----
    page = browser.new_page(viewport={'width': 1280, 'height': 800})
    page.on('pageerror', lambda e: errors.append(str(e))); page.on('dialog', lambda d: d.accept())
    setup(page)
    bg = lambda sel: page.eval_on_selector(sel, 'e=>getComputedStyle(e).backgroundColor')
    assert bg('[data-score="1:4"]') == 'rgb(255, 255, 255)', '未評的鍵應為白底'
    assert bg('[data-score="1:1"]') == 'rgb(255, 255, 255)'
    page.locator('[data-score="1:4"]').click()
    assert bg('[data-score="1:4"]') == 'rgb(132, 204, 22)', '選取 4 為實色'
    assert bg('[data-score="1:5"]') == 'rgb(255, 255, 255)', '同列未選鍵仍為白底'
    assert page.eval_on_selector('[data-score="1:5"]', 'e=>getComputedStyle(e).borderTopWidth') == '1px'
    page.screenshot(path=str(SHOT / 'f4-desktop-1280.png'))
    page.close()
    # ---- F9：手機全班快速評分 ----
    m = browser.new_page(viewport={'width': 375, 'height': 740}, has_touch=True)
    m.on('pageerror', lambda e: errors.append(str(e))); m.on('dialog', lambda d: d.accept())
    setup(m)
    m.locator('#menuTools summary').click(); m.locator('#matrixBtn').click()
    expect(m.locator('.matrix-scroll')).to_be_hidden()
    expect(m.locator('.qs-row')).to_have_count(6)
    expect(m.locator('.qs-tabs button')).to_have_count(5)
    expect(m.locator('.qs-hint-m')).to_be_visible(); expect(m.locator('.qs-hint-d')).to_be_hidden()
    assert m.locator('.qs-row .lv button').first.bounding_box()['height'] >= 44
    visible = m.evaluate("()=>[...document.querySelectorAll('.qs-row')].filter(r=>{const b=r.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight}).length")
    assert visible >= 6, f'一屏應看到全部 6 列，實際 {visible}'
    m.screenshot(path=str(SHOT / 'f9-mobile-375.png'))
    # 一次點擊就評分，且資料寫入第 1 個向度
    m.locator('.qs-row').nth(0).locator('[data-v="5"]').click()
    expect(m.locator('.qs-row').nth(0).locator('[data-v="5"]')).to_have_attribute('aria-pressed', 'true')
    expect(m.locator('.qs-tabs button').first).to_contain_text('1/6')
    # 切向度：該向度尚未評
    m.locator('.qs-tabs button').nth(2).click()
    expect(m.locator('.qs-row').nth(0).locator('[aria-pressed=true]')).to_have_count(0)
    m.locator('.qs-row').nth(1).locator('[data-v="2"]').click()
    expect(m.locator('.qs-tabs button').nth(2)).to_contain_text('1/6')
    m.screenshot(path=str(SHOT / 'f9-mobile-375-dim3.png'))

    m.locator('#closeClassDialog').click()
    expect(m.locator('[data-score="1:5"]')).to_have_attribute('aria-pressed', 'true')
    m.close()
    # ---- 桌機仍是矩陣＋select ----
    d = browser.new_page(viewport={'width': 1280, 'height': 800})
    d.on('pageerror', lambda e: errors.append(str(e))); d.on('dialog', lambda ev: ev.accept())
    setup(d)
    d.locator('#menuTools summary').click(); d.locator('#matrixBtn').click()
    expect(d.locator('.matrix tbody tr')).to_have_count(6); expect(d.locator('.qs')).to_be_hidden()
    d.screenshot(path=str(SHOT / 'f9-desktop-1280.png'))
    # 平板與桌機寬度截圖
    for w in (768, 1440):
        d.set_viewport_size({'width': w, 'height': 800}); d.screenshot(path=str(SHOT / f'f9-{w}.png'))
    assert not errors, errors
    browser.close()
print('ux-batch3 OK')
