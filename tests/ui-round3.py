"""班級改名／刪除（30 天回收區）與四步驟隨時可前往。只用合成資料。先跑 scripts/build-site.sh。"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading
ROOT = Path(__file__).resolve().parents[1] / 'site'
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**k): super().__init__(*a,directory=str(ROOT),**k)
    def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True);page=b.new_context(viewport={'width':1366,'height':800}).new_page();page.set_default_timeout(12000)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
        page.goto(base)
        # 步驟列：尚未匯入時四步都可點，不鎖
        assert page.locator('#rail [data-goto]').count()==4
        page.locator('#rail [data-goto="0"]').click();expect(page.locator('#importDialog')).to_be_visible();page.keyboard.press('Escape')
        page.locator('#rail [data-goto="2"]').click();expect(page.locator('#toast, .toast').first).to_contain_text('尚未匯入')
        page.locator('#menuTools summary').click();page.locator('#importBtn').click()
        page.locator('#rosterText').fill('\n'.join(f'{i+1:02d} 測試{n}' for i,n in enumerate('甲乙丙')));page.locator('#previewImport').click();page.locator('#applyImport').click()
        expect(page.locator('.row')).to_have_count(3)
        # 只評 1 位也能前往檢查與下載
        page.locator('.row').first.click()
        for i,v in enumerate([5,4,3,3,3],start=1):page.locator(f'[data-score="{i}:{v}"]').click()
        page.locator('#rail [data-goto="2"]').click();expect(page.locator('#auditDialog')).to_be_visible();expect(page.locator('#auditSummary')).to_contain_text('尚未評分完整 2');page.locator('#closeAudit').click()
        page.locator('#rail [data-goto="3"]').click();expect(page.locator('#menuDl')).to_have_attribute('open','')
        expect(page.locator('#rail')).to_contain_text('已評 1 位可下載')
        # 設定頁：改名
        page.locator('[data-tab="settings"]').click()
        page.locator('#adminRename').click();expect(page.locator('#projectTitle')).to_have_text('重新命名班級');assert page.locator('#projectName').input_value()
        page.locator('#projectName').fill('三年一班');page.locator('#saveProject').click()
        expect(page.locator('#project option:checked')).to_have_text('三年一班')
        # 重名不可；新增第二班後可改名成別名但不能同名
        page.locator('#adminProject').select_option('__new');page.locator('#projectName').fill('三年二班');page.locator('#saveProject').click()
        page.locator('#adminRename').click();page.locator('#projectName').fill('三年一班');page.locator('#saveProject').click();expect(page.locator('#projectError')).to_contain_text('已經有')
        page.locator('#cancelProject').click()
        # 刪除：先取消、再確認；進回收區；還原
        page.locator('#adminDelete').click();expect(page.locator('#confirmDialog')).to_be_visible();page.locator('#confirmNo').click();assert page.locator('#project option').count()==3
        page.locator('#adminDelete').click();page.locator('#confirmYes').click()
        expect(page.locator('#deletedTitle')).to_contain_text('1');assert page.locator('#project option').count()==2
        # 最後一個班級不能刪
        page.locator('#adminDelete').click();assert page.locator('#project option').count()==2;assert not page.locator('#confirmDialog').is_visible()
        page.evaluate("document.querySelector('#deletedTitle').parentElement.open=true");page.locator('[data-dp="restore"]').click();expect(page.locator('#deletedTitle')).to_contain_text('0');assert page.locator('#project option').count()==3
        # 刪掉有學生的班級再還原：資料完整
        page.locator('#adminProject').select_option(label='三年一班');page.locator('#adminDelete').click();page.locator('#confirmYes').click()
        page.evaluate("document.querySelector('#deletedTitle').parentElement.open=true");expect(page.locator('#deletedProjects')).to_contain_text('3 位');page.locator('[data-dp="restore"]').click()
        page.locator('#adminProject').select_option(label='三年一班');expect(page.locator('.admin-table tbody tr')).to_have_count(3);expect(page.locator('.admin-table tbody tr').first).to_contain_text('已評')
        # 永久刪除
        page.locator('#adminDelete').click();page.locator('#confirmYes').click();page.evaluate("document.querySelector('#deletedTitle').parentElement.open=true");page.locator('[data-dp="purge"]').click();page.locator('#confirmYes').click();expect(page.locator('#deletedTitle')).to_contain_text('0')
        assert not errors,errors
        b.close();print('PASS: round 3 UI (steps always reachable, rename/delete/restore class)')
finally:server.shutdown()
