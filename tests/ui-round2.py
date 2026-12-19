"""第 2 輪改版（2026-11-28）瀏覽器測試：含學號匯入、新增班級、評分頁、批次操作、匯出檔。只用合成資料。先跑 scripts/build-site.sh。"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from openpyxl import load_workbook
import threading, tempfile, zipfile, xml.etree.ElementTree as ET
ROOT = Path(__file__).resolve().parents[1] / 'site'
def dl_anyway(pg):
    if pg.locator('#confirmDialog[open]').count():pg.locator('#confirmAlt').click()
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kw): super().__init__(*args,directory=str(ROOT),**kw)
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
NAMES=['測試甲','測試乙','測試丙','測試丁','測試戊','測試己']
try:
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
        tmp=Path(tmp)
        browser=p.chromium.launch(headless=True);ctx=browser.new_context(accept_downloads=True,viewport={'width':1366,'height':768});page=ctx.new_page();page.set_default_timeout(12000)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
        page.goto(base)
        # #1 貼上「學號 座號 姓名」（空白分隔）可以辨識並匯入
        page.locator('#menuTools summary').click();page.locator('#importBtn').click()
        page.locator('#rosterText').fill('\n'.join(f'9000{i+1:02d}  {i+1:02d}  {n}' for i,n in enumerate(NAMES)))
        expect(page.locator('#importPreview')).to_contain_text('辨識 6 人');expect(page.locator('#importPreview')).to_contain_text('900001')
        page.locator('#applyImport').click();expect(page.locator('.row')).to_have_count(6)
        # #10 名單每列兩行；#4 篩選標籤不需水平捲動
        h=page.locator('.row').nth(1).bounding_box()['height'];assert h<=62,h
        assert page.evaluate("(()=>{const s=document.getElementById('seg');return s.scrollWidth<=s.clientWidth+1})()")
        # #2 班級下拉最後一項「新增班級」，名稱不可重複
        page.locator('#project').select_option('__new');expect(page.locator('#projectDialog')).to_be_visible()
        page.locator('#projectName').fill(page.locator('#project option').first.inner_text());page.locator('#saveProject').click();expect(page.locator('#projectError')).to_contain_text('已經有')
        page.locator('#projectName').fill('示範二班');page.locator('#saveProject').click()
        expect(page.locator('#project option:checked')).to_have_text('示範二班');expect(page.locator('.row')).to_have_count(0)
        page.locator('#project').select_option(index=0);expect(page.locator('.row')).to_have_count(6)
        # #3 #5 #6 #7 #11 評分頁
        page.locator('.row').first.click()
        assert page.locator('[data-next]').count()==0 and page.locator('[data-prev]').count()==1 and page.locator('[data-browse-next]').count()==1
        expect(page.locator('.comment-pane')).to_have_count(0);page.locator('.dh .sp [data-obs-toggle]').click();expect(page.locator('.comment-pane')).to_be_visible();assert page.locator('[data-note]').bounding_box()['height']>=60
        for i,v in enumerate([5,4,3,2],start=1):page.locator(f'[data-score="{i}:{v}"]').click()
        expect(page.locator('.row').first.locator('.chip')).to_have_text('評分中')
        page.locator('[data-score="5:1"]').click()
        expect(page.locator('.row').first.locator('.chip')).to_have_text('已評')
        page.wait_for_function("document.querySelector('[data-comment]').value.length>=42")
        ta=page.evaluate("(()=>{const t=document.querySelector('[data-comment]');return [t.scrollHeight,t.clientHeight]})()");assert ta[0]<=ta[1]+1,ta
        assert page.evaluate("[...document.querySelectorAll('.rate .lvt')].every(e=>e.scrollHeight<=e.clientHeight+1&&getComputedStyle(e).textOverflow!=='ellipsis')")
        assert page.evaluate("(()=>{const a=document.querySelector('.detail article');return a.scrollHeight<=a.clientHeight+1})()")
        assert page.locator('.lv button').first.bounding_box()['height']>=44
        # #8 頁尾置中（窄於 1000px 時顯示）
        page.set_viewport_size({'width':800,'height':900});assert page.evaluate("getComputedStyle(document.querySelector('.foot')).textAlign")=='center'
        page.set_viewport_size({'width':1366,'height':768})
        # #9 批次操作：全選、批次清除評分、批次移除（可還原）
        page.locator('[data-tab="settings"]').click();page.locator('#adminProject').select_option(index=0)
        page.locator('[data-admin-pick]').nth(0).check();page.locator('[data-admin-pick]').nth(1).check()
        expect(page.locator('.batch-bar')).to_contain_text('已選 2 位')
        assert page.evaluate("document.querySelector('[data-admin-all]').indeterminate")
        page.locator('[data-admin-all]').check();expect(page.locator('.batch-bar')).to_contain_text('已選 6 位')
        page.locator('[data-admin-all]').uncheck();expect(page.locator('.batch-bar')).to_have_count(0)
        page.locator('[data-admin-pick]').nth(0).check();page.locator('[data-batch-clear]').click();expect(page.locator('#confirmDialog')).to_be_visible();page.locator('#confirmNo').click()
        expect(page.locator('.admin-table tbody tr').first).to_contain_text('已評')
        page.locator('[data-batch-clear]').click();page.locator('#confirmYes').click();expect(page.locator('.admin-table tbody tr').first).to_contain_text('尚未評')
        page.locator('[data-admin-pick]').nth(1).check();page.locator('[data-admin-pick]').nth(2).check();page.locator('[data-batch-remove]').click();page.locator('#confirmYes').click()
        expect(page.locator('.admin-table tbody tr')).to_have_count(3);expect(page.locator('#trashTitle')).to_contain_text('3')
        # #12 匯出檔：標題區、人數、全班都列出、評語單獨一格
        page.locator('[data-tab="work"]').click();page.locator('.row').first.click()
        for i,v in enumerate([5,4,3,3,3],start=1):page.locator(f'[data-score="{i}:{v}"]').click()
        page.wait_for_function("document.querySelector('#commentProgressText').textContent.startsWith('1')")
        with page.expect_download(predicate=lambda x:x.suggested_filename.endswith('.xlsx')) as d:page.locator('#menuDl summary').click();page.locator('#excel').click();dl_anyway(page)
        x=tmp/'a.xlsx';d.value.save_as(x);ws=load_workbook(x).active;vals=list(ws.values)
        assert ws.freeze_panes=='A5' and '期末評語' in vals[0][0] and '匯出時間' in vals[1][0] and '全班 3 位' in vals[1][0] and '台北' in vals[1][0]
        head=vals[3];assert head[-3:]==('評語','字數','狀態');ci=head.index('評語');body=vals[4:];assert len(body)==3 and body[0][-1]=='已評' and all(r[-1]=='尚未評' for r in body[1:])
        with page.expect_download(predicate=lambda x:x.suggested_filename.endswith('.docx')) as d:page.locator('#menuDl summary').click();page.locator('#word').click();dl_anyway(page)
        w=tmp/'a.docx';d.value.save_as(w)
        with zipfile.ZipFile(w) as z:
            for n in z.namelist():
                if n.endswith(('.xml','.rels')):ET.fromstring(z.read(n))
            t=''.join(ET.fromstring(z.read('word/document.xml')).itertext());assert '匯出時間' in t and '全班 3 位' in t and '（尚未評）' in t
        assert not errors,errors
        browser.close();print('PASS: round 2 UI (import with 學號, new class, rating page, batch actions, export layout)')
finally:server.shutdown()
