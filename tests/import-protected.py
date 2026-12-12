"""#60 內部紀錄 XLSX 匯出→匯入名單／歷史；#63 舊 confirmed:true 備份還原後可修改且保存。只用合成資料。先跑 scripts/build-site.sh。"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading, tempfile, json
ROOT = Path(__file__).resolve().parents[1] / 'site'
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**k): super().__init__(*a,directory=str(ROOT),**k)
    def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
COMMENT='能主動協助班級事務，待人誠懇且維持良好生活習慣，期許持續培養自主規劃能力，讓整體表現更加穩定。'
STORED='JSON.parse(localStorage.getItem("comment-helper-v1")).projects[0].students[0]'
try:
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
        tmp=Path(tmp);b=p.chromium.launch(headless=True);page=b.new_context(accept_downloads=True,viewport={'width':1366,'height':800}).new_page();page.set_default_timeout(12000)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
        page.goto(base)
        old={'version':1,'history':[],'instant':True,'projects':[{'id':'p','name':'合成測試班','open':'a','students':[{'id':'a','seat':'01','name':'合成甲','studentId':'TEST001','scores':[5,4,3,4,5,4],'note':'常主動幫忙','comment':COMMENT,'rated':True,'confirmed':True,'legacy':{}}]}]}
        backup=tmp/'old.json';backup.write_text(json.dumps(old,ensure_ascii=False),encoding='utf-8')
        page.locator('[data-tab="settings"]').click();page.locator('[data-sec="backup"]').click();page.locator('#restore').set_input_files(backup);page.locator('#confirmYes').click()
        page.locator('[data-tab="work"]').click();page.locator('.row').first.click()
        expect(page.locator('#panel')).not_to_contain_text('保護')
        assert page.evaluate(STORED+'.confirmed') is False
        edited=COMMENT.replace('主動','熱心')
        page.locator('[data-comment]').fill(edited);page.locator('[data-comment]').blur()
        page.locator('[data-score="1:2"]').click()
        if not page.locator('.comment-pane').count():page.locator('.dh .sp [data-obs-toggle]').click()
        expect(page.locator('[data-note]')).to_be_editable()
        page.locator('[data-note]').fill('常熱心幫忙');page.wait_for_timeout(1200)
        page.reload();page.locator('.row').first.click()
        expect(page.locator('[data-comment]')).to_have_value(edited);expect(page.locator('[data-note]')).to_have_value('常熱心幫忙')
        expect(page.locator('[data-score="1:2"]')).to_have_attribute('aria-pressed','true')
        # 尚未重開就直接存在 localStorage 的舊旗標，載入時也要解除
        page.evaluate('(x)=>localStorage.setItem("comment-helper-v1",x)',json.dumps(old,ensure_ascii=False));page.reload();page.locator('.row').first.click()
        page.locator('[data-score="1:4"]').click();assert page.evaluate(STORED+'.scores[1]')==4;assert page.evaluate(STORED+'.scores[0]') is None;assert page.evaluate(STORED+'.legacyDailyScore')==5
        expect(page.locator('[data-comment]')).to_have_value(COMMENT)
        page.locator('[data-keep-draft]').click()
        # #60
        with page.expect_download() as d:page.locator('#menuDl summary').click();page.locator('#fullExcel').click()
        full=tmp/'internal.xlsx';d.value.save_as(full)
        page.locator('#project').select_option('__new');page.locator('#projectName').fill('空白班');page.locator('#saveProject').click()
        page.locator('#menuTools summary').click();page.locator('#importBtn').click();page.locator('#rosterFile').set_input_files(full);page.locator('#previewImport').click()
        expect(page.locator('#importPreview')).to_contain_text('辨識 1 人');page.locator('#applyImport').click()
        page.locator('.row').first.click();expect(page.locator('[data-comment]')).to_have_value(COMMENT);expect(page.locator('[data-score="1:4"]')).to_have_attribute('aria-pressed','true')
        expect(page.locator('[data-note]')).to_have_value('補充觀察：常主動幫忙')
        assert page.evaluate('JSON.parse(localStorage.getItem("comment-helper-v1")).projects[1].students[0].studentId')=='TEST001'
        page.locator('[data-tab="history"]').click();page.locator('#historyFile').set_input_files(full);page.locator('#addHistory').click()
        expect(page.locator('.historyItem')).to_have_count(1);expect(page.locator('.historyItem')).to_contain_text(COMMENT)
        assert not errors,errors
        b.close();print('PASS: internal XLSX round trip and legacy protected backup')
finally: server.shutdown()
