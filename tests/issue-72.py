"""Issue #72 regression: last / only student rated -> rail, comment progress and status all update. Run after scripts/build-site.sh."""
import sys,json,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
ROOT=Path(__file__).resolve().parents[1]/'site'
class H(SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=str(ROOT),**k)
    def log_message(s,*a): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{srv.server_port}'

def launch(p):
    try:return p.chromium.launch()
    except Exception:return p.chromium.launch(channel='chrome')
def run(N):
  with sync_playwright() as p:
    b=launch(p);pg=b.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(base);pg.wait_for_timeout(500)
    pg.evaluate("""(N)=>{const db=JSON.parse(localStorage.getItem('comment-helper-v1'));const pr=db.projects[0];pr.students=[];for(let i=1;i<=N;i++)pr.students.push({id:'s'+i,seat:String(i).padStart(2,'0'),name:'測試'+i,studentId:'',scores:[null,null,null,null,null,null],note:'',comment:'',legacy:{}});pr.open='s'+N;db.instant=true;localStorage.setItem('comment-helper-v1',JSON.stringify(db));}""",N)
    pg.reload();pg.wait_for_timeout(500)
    for i in range(N):
        pg.locator('.row').nth(i).click()
        for d in range(1,6):pg.locator('[data-score="%d:%d"]'%(d,5-((i+d)%4))).click()
    pg.wait_for_function("document.querySelector('#commentProgressText').textContent.startsWith('%d /')"%N,timeout=8000)
    assert pg.locator('#rail').inner_text().count('%d / %d'%(N,N))>=2,pg.locator('#rail').inner_text()
    assert pg.locator('.student.open [data-status]').inner_text()=='已評'
    assert pg.evaluate("[...document.querySelectorAll('.row .chip')].filter(e=>e.textContent!=='已評').length")==0
    pg.locator('#menuTools summary').click();pg.locator('#auditBtn').click()
    assert '%d / %d'%(N,N) in pg.locator('#auditSummary').inner_text()
    assert not errs,errs;b.close()
try:
  for n in (46,1):run(n)
  print('PASS: issue 72 last/only student progress')
finally: srv.shutdown()
