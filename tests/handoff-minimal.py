"""#83 交接最小資料的預覽、敏感提示、手動遮罩、舊批次訊息；#84 1.4-9 矩陣鍵盤導航。只用合成資料。"""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import threading,json,tempfile
ROOT=Path(__file__).resolve().parents[1]/'site'
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
    def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
NOTE='住中山路12巷3號，父母離婚，分機 1234'
GOOD='熱心班級事務，待人誠懇且應對合宜；希望能掌握每日到校時間，事先做好準備，逐步養成守時的習慣。'
def stored(page):return page.evaluate('JSON.parse(localStorage.getItem("comment-helper-v1"))')
def payload(path):return json.loads(path.read_text(encoding='utf-8').split('```json\n')[1].split('\n```')[0])
try:
    with sync_playwright() as p,tempfile.TemporaryDirectory() as tmp:
        browser=p.chromium.launch(headless=True);page=browser.new_page(viewport={'width':1280,'height':900},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}')
        # v1 六格資料：開站時遷移成五向度。
        page.evaluate('''(note)=>{const s=(id,seat,scores,extra={})=>({id,seat,name:'合成'+seat,studentId:'',scores,comment:'',note:'',...extra});
          localStorage.setItem('comment-helper-v1',JSON.stringify({version:1,instant:false,history:[{comment:'合成歷史評語'}],projects:[{id:'p',name:'合成班',open:'a',students:[s('a','1',[2,3,3,3,3,3],{note}),s('b','2',[2,null,null,null,null,null])]}]}));}''',NOTE)
        page.reload()
        # 1.4-9：矩陣鍵盤輸入 1～5 依序落在五個向度。
        page.locator('#menuTools summary').click();page.locator('#matrixBtn').click();page.locator('[data-matrix="1:1"]').focus()
        for k in '54321':page.keyboard.press(k)
        assert stored(page)['projects'][0]['students'][1]['scores']==[None,5,4,3,2,1]
        page.locator('#closeClassDialog').click()
        page.locator('#menuTools summary').click();page.locator('#handoffBtn').click()
        for box in ('#handoffNames','#handoffHistory','#handoffOverall','#handoffExcluded'):expect(page.locator(box)).not_to_be_checked()
        expect(page.locator('#fieldBase')).to_have_text('2 人');expect(page.locator('#fieldObservation')).to_have_text('1 人有內容')
        expect(page.locator('#handoffObs')).to_have_attribute('open','')
        row=page.locator('[data-obs-id="a"]');expect(row).to_have_class('class-comment-row hit')
        for category in ('地址','家庭關係','電話或短號碼'):expect(row.locator('small')).to_contain_text(category)
        preview=lambda:json.loads(page.locator('#handoffPreview').text_content())
        assert 'overall' not in preview()['targets'][0] and 'historySamples' not in preview() and 'prior' not in preview()['targets'][0]
        page.locator('#handoffHistory').check();expect(page.locator('#fieldHistory')).to_contain_text('每人最多 2 則');assert 'styleExamples' in preview()['targets'][0];page.locator('#handoffHistory').uncheck()
        box=row.locator('textarea');box.fill('最近上課較專心，父母很關心');expect(box).to_be_focused();expect(page.locator('#handoffPreview')).to_contain_text('最近上課較專心，父母很關心');assert preview()['targets'][0]['observation']=='最近上課較專心，父母很關心'
        row.locator('[data-obs-mask]').click();expect(box).to_have_value('最近上課較專心，〔已遮罩〕很關心');expect(row).to_have_class('class-comment-row')
        row.locator('[data-obs-reset]').click();expect(box).to_have_value(NOTE);row.locator('[data-obs-mask]').click()
        page.set_viewport_size({'width':375,'height':740})
        assert page.evaluate('(()=>{const d=document.getElementById("handoffDialog");return d.scrollWidth<=d.clientWidth+1&&document.documentElement.scrollWidth<=375})()'),'375px 橫向溢出'
        page.set_viewport_size({'width':1280,'height':900})
        with page.expect_download() as d:page.locator('#downloadHandoff').click()
        out=Path(tmp)/'h.md';d.value.save_as(out);sent=payload(out)
        assert '中山路' not in out.read_text(encoding='utf-8') and '〔已遮罩〕' in sent['targets'][0]['observation']
        db=stored(page);assert db['projects'][0]['students'][0]['note']==NOTE,'遮罩不可改到本機觀察'
        assert db['handoffBatches'][0]['ratingSchema']==2
        page.locator('#closeHandoff').click()
        # 舊版批次（沒有 ratingSchema）匯回：整批擋下，顯示重新產生的訊息。
        page.evaluate('''()=>{const db=JSON.parse(localStorage.getItem('comment-helper-v1'));delete db.handoffBatches[0].ratingSchema;localStorage.setItem('comment-helper-v1',JSON.stringify(db));}''');page.reload()
        page.locator('#menuTools summary').click();page.locator('#returnBtn').click()
        page.locator('#returnText').fill('資料代碼\t座號\t評語\n'+sent['targets'][0]['code']+'\t1\t'+GOOD);page.locator('#previewReturn').click()
        expect(page.locator('#returnSummary')).to_contain_text('整批無法採用');expect(page.locator('#returnRows')).to_contain_text('請重新產生交接檔')
        expect(page.locator('#returnRows')).not_to_contain_text('交接後學生資料已變更');expect(page.locator('[data-return-index]')).to_be_disabled()
        assert not errors,errors;browser.close();print('handoff-minimal OK')
finally:server.shutdown()
