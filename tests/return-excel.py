"""AI 回傳 Excel（比照完整 Excel＋資料代碼欄）在真實瀏覽器經 SheetJS 讀入：可採用、成績不符不預勾且不改本機成績。只用合成資料。"""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import threading
ROOT=Path(__file__).resolve().parents[1]/'site'
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
    def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True);page=browser.new_page(viewport={'width':1280,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}')
        page.evaluate('''async()=>{const {portraitGenerate}=await import('./portrait-nlg.mjs');const {snapshot}=await import('./roundtrip.mjs');const history=[],students=[];for(let i=0;i<3;i++){let n=i*67+19;const scores=[null,...Array.from({length:5},()=>{let v=n%5+1;n=Math.floor(n/5);return v})];students.push({id:'s'+i,seat:String(i+1),name:'合成'+i,studentId:'',scores,comment:'',note:''});history.push(portraitGenerate(scores,'',history).comment);}
         const d={version:1,projects:[{id:'p',name:'合成班',students,open:'s0'}],history:[],instant:false,handoffBatches:[{id:'B',projectId:'p',ratingSchema:2,task:'generate',at:new Date().toISOString(),mapping:students.map((r,i)=>({code:'B-S'+i,id:r.id,seat:r.seat,name:r.name,snapshot:snapshot(r)}))}]};localStorage.setItem('comment-helper-v1',JSON.stringify(d));localStorage.setItem('fixture-comments',JSON.stringify(history));}''')
        page.reload();page.locator('#menuTools summary').click();page.locator('#returnBtn').click()
        # 用本程式的完整 Excel 版面（評分總表）＋資料代碼欄做成真的 .xlsx，第 1 位的「禮節」改成和本機不同。
        page.evaluate('''async()=>{const {exportSummary,internalSheet,xlsxFiles}=await import('./export-docs.mjs');const db=JSON.parse(localStorage.getItem('comment-helper-v1')),c=JSON.parse(localStorage.getItem('fixture-comments'));const rows=db.projects[0].students.map((r,i)=>({...r,comment:c[i],ok:true,complete:true}));const avg=s=>s.slice(-5).reduce((a,b)=>a+b,0)/5;const sheet=internalSheet(exportSummary('合成班',rows,'x'),rows,avg);
         sheet.rows=sheet.rows.map((row,k)=>({...row,cells:[{v:k<3?'':k===3?'資料代碼':'B-S'+(k-4),s:0},...row.cells]}));sheet.cols=[10,...sheet.cols];sheet.merges=[];const li=sheet.rows[3].cells.findIndex(x=>x.v==='禮節');const cur=sheet.rows[4].cells[li].v;sheet.rows[4].cells[li]={v:cur===5?4:5,s:0};sheet.name='評分總表';
         const z=new JSZip();for(const [k,v] of Object.entries(xlsxFiles([sheet])))z.file(k,v);const blob=await z.generateAsync({type:'blob'});const dt=new DataTransfer();dt.items.add(new File([blob],'AI回傳.xlsx'));const f=document.getElementById('returnFile');f.files=dt.files;f.dispatchEvent(new Event('input',{bubbles:true}));}''')
        page.locator('#previewReturn').click()
        boxes=page.locator('[data-return-index]');expect(boxes).to_have_count(3)
        expect(page.locator('#returnRows')).to_contain_text('成績與本機不符，待核對')
        expect(boxes.nth(0)).to_be_enabled();expect(boxes.nth(0)).not_to_be_checked()
        before=page.evaluate('JSON.stringify(JSON.parse(localStorage.getItem("comment-helper-v1")).projects[0].students.map(r=>r.scores))')
        page.locator('#selectAllReturn').click();page.locator('#applyReturn').click();expect(page.locator('#returnDialog')).not_to_be_visible()
        saved=page.evaluate('JSON.parse(localStorage.getItem("comment-helper-v1")).projects[0].students');comments=page.evaluate('JSON.parse(localStorage.getItem("fixture-comments"))')
        assert [s['comment'] for s in saved]==comments,'adopted comments must equal the Excel comment column'
        assert page.evaluate('JSON.stringify(JSON.parse(localStorage.getItem("comment-helper-v1")).projects[0].students.map(r=>r.scores))')==before,'AI scores must never overwrite local scores'
        assert not errors,errors;browser.close();print('return-excel OK')
finally:server.shutdown()
