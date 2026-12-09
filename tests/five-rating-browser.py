"""Issue #68 migration, keyboard and viewport regression; synthetic data only."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright, expect
import argparse, threading, json

parser=argparse.ArgumentParser()
parser.add_argument('--screenshots',type=Path)
args=parser.parse_args()
ROOT=Path(__file__).resolve().parents[1]/'site'
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(ROOT),**kw)
    def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        page=browser.new_page(viewport={'width':1440,'height':900})
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}')
        comment='待人有禮且能盡責參與班級事務，期許能持續培養自我管理的習慣，在團體生活中逐步累積穩定的表現。'
        row={'id':'s1','seat':'01','name':'合成甲','studentId':'fixture-001','scores':[1,5,4,3,2,1],'comment':comment,'note':''}
        blank={**row,'id':'s2','seat':'02','name':'合成乙','studentId':'fixture-002','scores':[None]*6,'comment':''}
        db={'version':1,'active':'p','projects':[{'id':'p','name':'五向度合成驗證班','students':[row,blank],'open':'s1'}],
            'history':[{'comment':'合成舊評語','scores':[2,5,4,3,'2',1]}], 'instant':False,
            'semanticRules':[{'topic':'用品收納','keywords':['擺放水壺'],'kind':'goal','dim':0,'grades':[1],'phrase':'養成收納用品的習慣','enabled':True}]}
        page.evaluate('(d)=>localStorage.setItem("comment-helper-v1",JSON.stringify(d))',db)
        page.reload()
        expect(page.locator('[data-score]')).to_have_count(25)
        expect(page.locator('[data-score="0:5"]')).to_have_count(0)
        expect(page.locator('.row').first.locator('.dots i')).to_have_count(5)
        expect(page.locator('.row').first.locator('.rstar')).to_have_text('3.0')
        expect(page.locator('[data-comment]')).to_have_value(comment)
        assert '日常生活表現' not in page.locator('.score-pane').inner_text()
        for i,name in enumerate(['整潔習慣','禮節','班級服務','待人誠信','自律自重'],1):
            expect(page.locator(f'[data-score="{i}:{6-i}"]')).to_have_attribute('aria-pressed','true')
        if args.screenshots:
            args.screenshots.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=str(args.screenshots/'issue68-desktop.png'),full_page=True)
        page.locator('#menuTools summary').click();page.locator('#matrixBtn').click()
        expect(page.locator('.matrix thead th')).to_have_count(6) # identity + five ratings
        cell=page.locator('[data-matrix="0:5"]');cell.focus();cell.press('3')
        expect(page.locator('[data-matrix="1:1"]')).to_be_focused()
        page.locator('#closeClassDialog').click()
        saved=page.evaluate('JSON.parse(localStorage.getItem("comment-helper-v1"))')
        first=saved['projects'][0]['students'][0]
        assert first['scores']==[None,5,4,3,2,3] and first['legacyDailyScore']==1
        assert first['comment']==comment and first['manualDraft'] and first['stale']
        assert saved['history'][0]['scores']==[2,5,4,3,'2',1]
        assert saved['semanticRules'][0]['enabled'] is False
        page.reload();expect(page.locator('[data-comment]')).to_have_value(comment)
        page.set_viewport_size({'width':375,'height':812})
        if page.locator('[data-score="1:5"]').is_hidden(): page.locator('.row').first.click()
        expect(page.locator('[data-score]')).to_have_count(25)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        if args.screenshots: page.screenshot(path=str(args.screenshots/'issue68-mobile.png'),full_page=True)
        assert not errors,errors
        browser.close()
        print('PASS: #68 legacy migration, malformed history, restricted rules, five-axis average, keyboard wrap, persistence, desktop and 375px Chromium')
finally: server.shutdown()
