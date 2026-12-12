"""#69: real UI selection regression with synthetic local handoff batches."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import threading,argparse
parser=argparse.ArgumentParser();parser.add_argument('--baseline',action='store_true');args=parser.parse_args()
ROOT=Path(__file__).resolve().parents[1]/'site'
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
    def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True);page=browser.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}')
        fixture=page.evaluate('''async()=>{const {portraitGenerate}=await import('./portrait-nlg.mjs');const {snapshot}=await import('./roundtrip.mjs');const history=[],students=[],rows=[];for(let i=0;i<3;i++){let n=i*67+19;const scores=[null,...Array.from({length:5},()=>{let v=n%5+1;n=Math.floor(n/5);return v})];const r={id:'s'+i,seat:String(i+1),name:'合成'+i,studentId:'fixture-'+i,scores,comment:'',note:''};students.push(r);const c=portraitGenerate(scores,'',history).comment;history.push(c);rows.push(['B-S'+i,r.seat,'',i===2?'短句':c]);}const d={version:1,projects:[{id:'p',name:'合成班',students,open:'s0'}],history:[],instant:false,handoffBatches:[{id:'B',projectId:'p',ratingSchema:2,task:'generate',at:new Date().toISOString(),mapping:students.map((r,i)=>({code:'B-S'+i,id:r.id,seat:r.seat,name:r.name,snapshot:snapshot(r)}))}]};localStorage.setItem('comment-helper-v1',JSON.stringify(d));return [['資料代碼','座號','姓名','評語'],...rows].map(r=>r.join('\\t')).join('\\n')}''')
        page.reload();page.locator('#menuTools summary').click();page.locator('#returnBtn').click()
        if args.baseline:
            assert page.locator('#selectAllReturn').count()==0
            assert page.locator('#clearReturnSelection').count()==0
            print('REPRODUCED #69: review has no select-all or clear-selection controls');browser.close();raise SystemExit(0)
        expect(page.locator('#selectAllReturn')).to_be_disabled();expect(page.locator('#clearReturnSelection')).to_be_disabled()
        page.locator('#returnText').fill(fixture);page.locator('#previewReturn').click()
        boxes=page.locator('[data-return-index]');expect(boxes).to_have_count(3);expect(boxes.nth(2)).to_be_disabled();expect(page.locator('#applyReturn')).to_be_disabled()
        page.locator('#selectAllReturn').click();expect(page.locator('[data-return-index]:checked')).to_have_count(2);expect(boxes.nth(2)).not_to_be_checked();expect(page.locator('#selectAllReturn')).to_be_disabled();expect(page.locator('#applyReturn')).to_be_enabled()
        page.locator('#clearReturnSelection').click();expect(page.locator('[data-return-index]:checked')).to_have_count(0);expect(page.locator('#applyReturn')).to_be_disabled();expect(page.locator('#clearReturnSelection')).to_be_disabled()
        boxes.first.check();expect(page.locator('#clearReturnSelection')).to_be_enabled();boxes.first.uncheck();expect(page.locator('#applyReturn')).to_be_disabled()
        page.set_viewport_size({'width':375,'height':812});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.locator('#selectAllReturn').click();page.locator('#clearReturnSelection').click()
        # Edited input invalidates the preview, including all selection controls.
        page.locator('#returnText').fill('資料代碼\\t座號\\t評語');expect(boxes).to_have_count(0);expect(page.locator('#selectAllReturn')).to_be_disabled()
        page.locator('#returnText').fill(fixture);page.locator('#previewReturn').click();page.locator('#selectAllReturn').click();page.locator('#applyReturn').click();expect(page.locator('#returnDialog')).not_to_be_visible()
        saved=page.evaluate('JSON.parse(localStorage.getItem("comment-helper-v1")).projects[0].students');assert all(saved[i]['comment'] for i in [0,1]);assert saved[2]['comment']==''
        assert not errors,errors;browser.close();print('PASS #69: select all / clear, manual selection, blocked rows, input invalidation, adoption, desktop and 375px')
finally:server.shutdown()
