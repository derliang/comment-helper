"""#73 import/restore gaps (IO-BACKUP-PLAN G5, G6, G8, G12) in a real browser. Synthetic data only. Run after scripts/build-site.sh."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading, tempfile, json
ROOT = Path(__file__).resolve().parents[1] / 'site'
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kw): super().__init__(*args,directory=str(ROOT),**kw)
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
def student(seat,name,sid): return {'id':sid,'name':name,'seat':seat,'comment':'','note':'','scores':[None,5,4,3,4,5]}
try:
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
        tmp=Path(tmp)
        old=tmp/'old.csv';old.write_bytes('座號,姓名\r\n1,舊檔甲\r\n'.encode('utf-8'))
        qm=tmp/'qm.csv';qm.write_bytes('座號,姓名\r\n1,王?明\r\n2,測試乙\r\n'.encode('big5'))
        browser=p.chromium.launch(headless=True);ctx=browser.new_context();ctx.set_default_timeout(15000)
        ctx.on('page',lambda pg:pg.on('dialog',lambda d:d.accept()))
        page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(base)
        # G5: a file chosen earlier must not override text pasted after reopening the dialog.
        page.locator('#menuTools summary').click();page.locator('#importBtn').click()
        page.locator('#rosterFile').set_input_files(old);page.locator('#cancelImport').click()
        page.locator('#menuTools summary').click();page.locator('#importBtn').click()
        assert page.evaluate("document.getElementById('rosterFile').files.length")==0,'reopening the import dialog must clear the old file'
        page.locator('#rosterText').fill('1 貼上甲\n2 貼上乙');page.locator('#previewImport').click()
        expect(page.locator('#importPreview')).to_contain_text('貼上甲');assert '舊檔甲' not in page.locator('#importPreview').inner_text()
        # G6: ? in names (Big5 CSV lost a rare character) warns in the preview.
        page.locator('#rosterFile').set_input_files(qm);page.locator('#previewImport').click()
        expect(page.locator('#importPreview')).to_contain_text('姓名含「?」');expect(page.locator('#importPreview')).to_contain_text('CSV UTF-8')
        page.locator('#cancelImport').click()
        # G8: duplicate seats in one class are refused with the seat and names; current data stays.
        before=page.evaluate('localStorage.getItem("comment-helper-v1")')
        dup=tmp/'dup.json';dup.write_text(json.dumps({'version':1,'projects':[{'id':'p1','name':'合成班','students':[student('01','測試甲','a'),student('1','測試乙','b')]}],'history':[]},ensure_ascii=False),encoding='utf-8')
        page.locator('[data-tab="settings"]').click();page.locator('[data-sec="backup"]').click()
        assert '.txt' in page.get_attribute('#restore','accept'),'damaged-data .txt download must be selectable for restore'
        page.locator('#restore').set_input_files(dup)
        expect(page.locator('#toast')).to_contain_text('重複座號');expect(page.locator('#toast')).to_contain_text('測試甲、測試乙')
        assert page.evaluate('localStorage.getItem("comment-helper-v1")')==before
        bad=tmp/'bad.json';bad.write_text('{"version":1,"projects":[',encoding='utf-8');page.locator('#restore').set_input_files(bad)
        expect(page.locator('#toast')).to_contain_text('不是有效的 JSON')
        # G8: a .txt holding a valid backup restores.
        txt=tmp/'comment-helper-corrupt.txt';txt.write_text(json.dumps({'version':1,'projects':[{'id':'p2','name':'文字檔還原班','students':[student('1','測試丙','c')]}],'history':[]},ensure_ascii=False),encoding='utf-8')
        page.locator('#restore').set_input_files(txt);page.locator('#confirmYes').click();expect(page.locator('#toast')).to_contain_text('已還原備份')
        assert '文字檔還原班' in page.evaluate('localStorage.getItem("comment-helper-v1")')
        # G12: clipboard refusal shows Traditional Chinese, never the browser's English text.
        page.evaluate("()=>{navigator.clipboard.writeText=()=>Promise.reject(new DOMException(\"Failed to execute 'writeText' on 'Clipboard': Write permission denied.\",'NotAllowedError'))}")
        page.evaluate("document.getElementById('copyAll').click()")
        expect(page.locator('#confirmTitle')).to_have_text('會先為 1 位生成評語');page.locator('#confirmYes').click()
        expect(page.locator('#toast')).to_contain_text('剪貼簿');assert 'writeText' not in page.locator('#toast').inner_text()
        assert not errors,errors
        browser.close()
    print('io-gaps OK')
finally:
    server.shutdown()
