"""優化批 A＋B（v1.22.0）瀏覽器測試：站內確認框、匯出附備份 JSON、persist()；只用合成資料。"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading, json
ROOT = Path(__file__).resolve().parents[1] / 'site'
class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kw): super().__init__(*args, directory=str(ROOT), **kw)
    def log_message(self, *args): pass
server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'
NAMES = ['範例甲01', '範例乙02', '範例丙03']

def setup(page):
    page.add_init_script("window.__persist=0;if(navigator.storage){navigator.storage.persisted=()=>Promise.resolve(false);navigator.storage.persist=()=>{window.__persist++;return Promise.resolve(false);};}")
    page.goto(base)
    page.locator('#menuTools summary').click(); page.locator('#importBtn').click()
    page.locator('#rosterText').fill('\n'.join(f'{i+1:02d} {n}' for i, n in enumerate(NAMES)))
    page.locator('#applyImport').click(); expect(page.locator('.row')).to_have_count(3)
    for r in range(3):
        page.locator('.row').nth(r).click()
        for i in range(1, 6): page.locator(f'[data-score="{i}:4"]').click()
    expect(page.locator('[data-comment]')).not_to_have_value('')

def export(page, btn):
    page.locator('#menuDl summary').click(); page.locator(btn).click()
    try:
        expect(page.locator('#confirmDialog')).to_be_visible(timeout=1500); page.locator('#confirmYes').click()
    except AssertionError: pass
    page.wait_for_timeout(3000)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    ctx = browser.new_context(viewport={'width': 1280, 'height': 900}, accept_downloads=True)
    page = ctx.new_page(); errors = []; native = []; downloads = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: (native.append(d.message), d.accept()))
    page.on('download', lambda d: downloads.append(d))
    setup(page)

    # persist()：啟動時呼叫一次，沒有跳出任何對話框
    assert page.evaluate('window.__persist') == 1, '啟動時應呼叫一次 persist()'
    # 匯出附備份：核取方塊預設勾選
    page.locator('#menuDl summary').click(); expect(page.locator('#backupWithExport')).to_be_checked(); page.locator('#menuDl summary').click()
    downloads.clear(); export(page, '#word')
    names = sorted(d.suggested_filename for d in downloads)
    assert len(names) == 2 and any(n.endswith('.docx') for n in names) and any(n.endswith('.json') for n in names), names
    assert downloads[0].suggested_filename.endswith('.docx'), '主檔必須先下載，備份排第二'
    bk = next(d for d in downloads if d.suggested_filename.endswith('.json')); path = bk.path()
    data = json.loads(Path(path).read_text(encoding='utf-8'))
    assert data['appVersion'] and len(data['projects'][0]['students']) == 3 and data.get('exportedAt')
    downloads.clear(); export(page, '#excel')
    assert sorted(d.suggested_filename.rsplit('.', 1)[1] for d in downloads) == ['json', 'xlsx'], [d.suggested_filename for d in downloads]
    # 取消勾選後只下載匯出檔
    page.locator('#menuDl summary').click(); page.locator('#backupWithExport').uncheck(); page.locator('#menuDl summary').click()
    downloads.clear(); export(page, '#word')
    assert [d.suggested_filename.rsplit('.', 1)[1] for d in downloads] == ['docx'], [d.suggested_filename for d in downloads]

    # 完整 Excel：站內確認框，取消不下載、確認才下載
    downloads.clear()
    page.locator('#menuDl summary').click(); page.locator('#fullExcel').click()
    expect(page.locator('#confirmDialog')).to_be_visible(); expect(page.locator('#confirmBody')).to_contain_text('學生個資')
    page.locator('#confirmNo').click(); page.wait_for_timeout(500); assert not downloads
    page.locator('#menuDl summary').click(); page.locator('#fullExcel').click(); page.locator('#confirmYes').click(); page.wait_for_timeout(1500)
    assert len(downloads) == 1 and downloads[0].suggested_filename.endswith('.xlsx')

    # 移出本班：站內確認框，取消保留、確認移入回收區
    page.locator('[data-tab="settings"]').first.click()
    n0 = page.locator('[data-admin-id]').count(); assert n0 == 3
    page.locator('[data-admin-remove]').first.click()
    expect(page.locator('#confirmDialog')).to_be_visible(); expect(page.locator('#confirmTitle')).to_contain_text('移出本班名單')
    page.locator('#confirmNo').click(); assert page.locator('[data-admin-id]').count() == 3
    page.locator('[data-admin-remove]').first.click(); page.locator('#confirmYes').click()
    expect(page.locator('[data-admin-id]')).to_have_count(2)

    assert not native, f'不應再出現原生對話框：{native}'
    assert not errors, errors
    browser.close()
print('optimize-ab OK')
