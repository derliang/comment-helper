"""介面第 1 批（UX-AUDIT-20261209 F1 F2 F6 F8 F11 F12 F13，2026-12-11 定案）瀏覽器測試；只用合成資料。"""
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
    # ---- 筆電 1280×650 ----
    page = browser.new_page(viewport={'width': 1280, 'height': 650})
    page.on('pageerror', lambda e: errors.append(str(e))); page.on('dialog', lambda d: d.accept())
    setup(page)
    page.locator('.row').first.click()
    # F13：沒有觀察內容時收起，標題列有「＋ 補充觀察」
    expect(page.locator('.comment-pane')).to_have_count(0)
    expect(page.locator('.dh .sp [data-obs-toggle]')).to_have_text('＋ 補充觀察')
    score(page, [4, 4, 2, 4, 3])
    page.wait_for_function("document.querySelector('[data-comment]').value.length>=42")
    # F2：評語卡按鈕列在可見範圍內（無觀察）
    assert visible_in(page, '.cmt-card .comment-actions [data-copy]', '.cmt-card'), 'copy button clipped (no note)'
    assert page.evaluate("document.documentElement.scrollHeight<=innerHeight+1"), 'page scrolls at 650px'
    # F8：標題列說出需留意原因；旗標有文字說明
    expect(page.locator('.dh [data-attn]')).to_have_text('需留意：班級服務 2 分')
    expect(page.locator('.row').first.locator('.attention')).to_have_attribute('aria-label', '需留意：有 2 分以下的向度')
    expect(page.locator('#filter option[value=attention]')).to_have_text('需留意')
    # F12：步驟列計數說清楚在數什麼
    expect(page.locator('#rail')).to_contain_text('已評 1 / 6'); expect(page.locator('#rail')).to_contain_text('合格 1 / 6')
    # F13：打開觀察、輸入內容，換人再回來仍展開；按鈕列仍可見
    page.locator('.dh .sp [data-obs-toggle]').click(); expect(page.locator('.comment-pane')).to_be_visible()
    page.locator('[data-note]').fill('本週主動協助搬運書櫃。'); page.wait_for_timeout(300)
    assert visible_in(page, '.cmt-card .comment-actions [data-copy]', '.cmt-card'), 'copy button clipped (with note)'
    page.locator('[data-browse-next]').click(); expect(page.locator('.comment-pane')).to_have_count(0)
    page.locator('[data-prev]').click(); expect(page.locator('.comment-pane')).to_be_visible()
    page.locator('.dh .sp [data-obs-toggle]').click(); expect(page.locator('.comment-pane')).to_have_count(0)
    expect(page.locator('.dh .sp [data-obs-toggle]')).to_have_text('補充觀察（已填）')
    # F6：部分完成時，下載前用應用內對話框列出名單
    page.locator('#menuDl summary').click(); page.locator('#excel').click()
    dlg = page.locator('#confirmDialog')
    expect(dlg).to_be_visible(); expect(dlg.locator('#confirmTitle')).to_have_text('還有 5 位的評語不會寫進檔案')
    expect(dlg.locator('.export-list')).to_contain_text('尚未評完（5 位）')
    expect(dlg.locator('.xl-row')).to_have_count(4); expect(dlg.locator('.xl-more')).to_contain_text('06')
    expect(dlg.locator('#confirmAlt')).to_have_text('照樣下載 1 位'); expect(dlg.locator('#confirmYes')).to_have_text('先處理這 5 位')
    dlg.locator('#confirmYes').click(); expect(dlg).to_be_hidden()
    expect(page.locator('.student.open .name')).to_have_text(NAMES[1])
    page.locator('#menuDl summary').click(); page.locator('#excel').click()
    with page.expect_download() as d: dlg.locator('#confirmAlt').click()
    assert d.value.suggested_filename.endswith('.xlsx')
    # 一般確認對話框不帶下載的名單與第三個按鈕
    page.locator('#menuDl summary').click(); page.locator('#excel').click(); dlg.locator('#confirmNo').click(); expect(dlg).to_be_hidden()
    assert page.locator('#confirmList').is_hidden() and page.locator('#confirmAlt').is_hidden()
    page.close()
    # ---- 手機 375×740 ----
    page = browser.new_page(viewport={'width': 375, 'height': 740}, is_mobile=True, has_touch=True)
    page.on('pageerror', lambda e: errors.append(str(e))); page.on('dialog', lambda d: d.accept())
    setup(page)
    page.locator('[data-back]').click()
    page.locator('.row').nth(2).click()
    # F11：標題列第一行不折行，修改基本資料收進 ⋯
    expect(page.locator('.dh .sp')).to_be_hidden(); expect(page.locator('.dh-more > summary')).to_be_visible()
    tops = page.evaluate("[...document.querySelectorAll('.dh>[data-back],.dh>h2,.dh>[data-status],.dh-more')].map(e=>Math.round(e.getBoundingClientRect().top))")
    assert max(tops) - min(tops) <= 12, tops
    # F1：評語卡緊接在評分之後（中間沒有準則與觀察）
    order = page.evaluate("(()=>{const r=document.querySelector('.score-pane>.rating').getBoundingClientRect(),c=document.querySelector('.cmt-card').getBoundingClientRect(),q=document.querySelector('.score-pane>.quick').getBoundingClientRect();return [r.bottom,c.top,q.top]})()")
    assert order[0] <= order[1] <= order[2], order
    assert order[1] - order[0] < 40, order
    # F1：打完第 5 向度自動捲到評語卡
    score(page, [5, 4, 4, 5, 4])
    page.wait_for_function("document.querySelector('[data-comment]').value.length>=42")
    page.wait_for_timeout(700)
    vis = page.evaluate("(()=>{const r=document.querySelector('.cmt-card [data-comment]').getBoundingClientRect();return [r.top,r.bottom,innerHeight]})()")
    assert vis[0] >= 0 and vis[1] <= vis[2] - 56, vis
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), 'horizontal overflow'
    # ⋯ 選單打開觀察
    page.locator('.dh-more > summary').click(); page.locator('.dh-more [data-more-obs]').click()
    expect(page.locator('.comment-pane')).to_be_visible()
    page.locator('.dh-more > summary').click(); page.locator('.dh-more [data-more-edit]').click(); expect(page.locator('#studentDialog')).to_be_visible()
    page.close()
    browser.close()
server.shutdown()
assert not errors, errors
print('ux-batch1 ok')
