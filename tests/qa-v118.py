"""代驗 #109–#112 版面與「觀察沒寫進評語」提示；只用合成資料。先跑 scripts/build-site.sh。"""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright, expect
import threading, tempfile
from openpyxl import Workbook
ROOT = Path(__file__).resolve().parents[1] / 'site'
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**k): super().__init__(*a,directory=str(ROOT),**k)
    def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
        roster=Path(tmp)/'r.xlsx'; w=Workbook(); s=w.active; s.append(['學號','座號','姓名'])
        s.append(['000001','01','虛擬甲']); s.append(['000002','02','虛擬生乙']); w.save(roster)
        browser=p.chromium.launch()
        for width,height in [(1280,650),(375,700),(320,700)]:
            page=browser.new_page(viewport={'width':width,'height':height}); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{server.server_port}')
            page.locator('#menuTools summary').click(); page.locator('#importBtn').click(); page.locator('#rosterFile').set_input_files(roster)
            expect(page.locator('#importPreview')).to_contain_text('辨識 2 人'); page.locator('#applyImport').click()
            if page.locator('.row').first.is_visible(): page.locator('.row').first.click()
            page.locator('[data-all="3"]').click()
            page.wait_for_function("document.querySelector('[data-comment]').value.length>0")
            assert page.evaluate('document.documentElement.scrollWidth')<=width, 'horizontal scroll'
            assert page.evaluate("getComputedStyle(document.querySelector('#primaryAct')).display")!='inline-flex'  # #112
            if width==320: assert page.locator('#primaryAct').bounding_box()['width']>=110, 'name squeezed out'
            if width==1280:
                pane=page.evaluate("(()=>{const e=document.querySelector('.score-pane');return [e.scrollHeight,e.clientHeight]})()")
                assert pane[0]<=pane[1], 'quick set needs scrolling %s'%pane  # #109
                assert page.locator('[data-opener=p]').evaluate("e=>{const c=document.createElement('canvas').getContext('2d'),s=getComputedStyle(e);c.font=s.fontSize+' '+s.fontFamily;return c.measureText(e.options[e.selectedIndex].text).width+22<=e.clientWidth}"), 'opener clipped'  # #111
                page.locator('[data-obs-toggle]').click(); page.locator('[data-note]').fill('上課常常睡覺')
                expect(page.locator('[data-issues]')).to_contain_text('沒寫進評語：「上課常常睡覺」')
                expect(page.locator('[data-attn]')).to_contain_text('觀察未寫入')
            assert not errors, errors
            page.close()
        browser.close()
finally:
    server.shutdown()
print('QA v1.18 layout and observation prompt: PASS')
