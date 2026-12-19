"""備份安全網（BACKUP-RESTORE〈8〉、IO-BACKUP-PLAN §3.1～3.3）與 G11 匯出前告知，瀏覽器測試；只用合成資料。
環境變數 SHOTS=資料夾 時另存桌機與手機截圖。先跑 scripts/build-site.sh。"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import json, os, re, tempfile, threading
ROOT = Path(__file__).resolve().parents[1] / 'site'
class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kw): super().__init__(*args, directory=str(ROOT), **kw)
    def log_message(self, *args): pass
server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'
KEY, META = 'comment-helper-v1', 'comment-helper-meta'
SHOTS = os.environ.get('SHOTS')
NAMES = ['範例甲', '範例乙', '範例丙']

# CSP 不允許 eval，Playwright 的 wait_for_function 輪詢會被擋；改用 evaluate 自己輪詢（#141）。
def wait_until(pg, js, timeout=12000):
    for _ in range(timeout // 100):
        if pg.evaluate(js): return
        pg.wait_for_timeout(100)
    raise AssertionError('等待逾時：' + js)
def stored(pg): return pg.evaluate(f'localStorage.getItem("{KEY}")')
def meta(pg): return json.loads(pg.evaluate(f'localStorage.getItem("{META}")') or '{}')
def shot(pg, name):
    if SHOTS: pg.screenshot(path=str(Path(SHOTS) / f'{name}.png'))
def set_meta(pg, days_ago, key='lastBackupAt'):
    pg.evaluate("""([k,f,d])=>{const m=JSON.parse(localStorage.getItem(k)||'{}');m[f]=new Date(Date.now()-d*864e5-60000).toISOString();localStorage.setItem(k,JSON.stringify(m));}""", [META, key, days_ago])
    pg.reload()

def open_page(ctx, errors):
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('dialog', lambda d: d.accept()); return pg

def setup(pg):
    pg.goto(base)
    pg.locator('#menuTools summary').click(); pg.locator('#importBtn').click()
    pg.locator('#rosterText').fill('\n'.join(f'{i+1:02d} {n}' for i, n in enumerate(NAMES)))
    pg.locator('#applyImport').click(); expect(pg.locator('.row')).to_have_count(3)
    # 匯入完已停在第一位；手機此時在詳情頁，名單是隱藏的
    if pg.locator('.row').first.is_visible(): pg.locator('.row').first.click()

def score(pg, vals=(4, 4, 4, 4, 4)):
    for i, v in enumerate(vals, start=1): pg.locator(f'[data-score="{i}:{v}"]').click()

def backup_tab(pg):
    pg.locator('[data-tab="settings"]').first.click(); pg.locator('[data-sec="backup"]').click()

tmp = Path(tempfile.mkdtemp())
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        errors = []
        ctx = browser.new_context(viewport={'width': 1280, 'height': 800}); ctx.set_default_timeout(12000)
        a = open_page(ctx, errors); setup(a)
        badge = a.locator('#backupDue')
        # 剛建立的資料不提醒；滿 1 天且有學生才出現「尚未備份」
        expect(badge).to_be_hidden()
        wait_until(a, f"(localStorage.getItem('{META}')||'').includes('firstDataAt')")
        set_meta(a, 2, 'firstDataAt')
        expect(badge).to_be_visible(); expect(badge).to_contain_text('尚未備份')
        shot(a, 'desktop-never')
        badge.click()
        expect(a.locator('#sec-backup')).to_be_visible(); expect(a.locator('#lastBackup')).to_contain_text('此瀏覽器尚未備份過')
        # 下載備份：檔名含時分、頂層有 exportedAt／appVersion，下載後提醒消失
        with a.expect_download() as d: a.locator('#backup').click()
        assert re.fullmatch(r'comment-helper-backup-\d{8}-\d{4}\.json', d.value.suggested_filename), d.value.suggested_filename
        data = json.loads(Path(d.value.path()).read_text(encoding='utf-8'))
        assert data['version'] == 1 and data['exportedAt'] and data['appVersion']
        expect(badge).to_be_hidden()
        expect(a.locator('#lastBackup')).to_contain_text('今天'); expect(a.locator('#lastBackup .chip')).to_have_text('之後沒有變動')
        shot(a, 'desktop-backup-page')
        # 8 天沒備份但資料沒變：不提醒（切換學生、重新整理不算變動）
        set_meta(a, 8)
        a.locator('.row').nth(1).click(); a.wait_for_timeout(500); expect(badge).to_be_hidden()
        # 資料變動後提醒；30 天以上改紅色
        score(a)
        expect(badge).to_be_visible(); expect(badge).to_contain_text('8 天未備份')
        assert 'overdue' not in badge.get_attribute('class')
        set_meta(a, 6); expect(a.locator('.row')).to_have_count(3); a.wait_for_timeout(500); expect(badge).to_be_hidden()
        set_meta(a, 31); expect(badge).to_contain_text('31 天未備份'); expect(badge).to_have_class(re.compile('overdue'))
        shot(a, 'desktop-overdue')

        # ---- 還原：先下載現況、列摘要；取消不改資料 ----
        old = tmp / 'old.json'
        old.write_text(json.dumps({'version': 1, 'projects': [{'id': 'r1', 'name': '舊版備份班', 'students': []}], 'history': []}, ensure_ascii=False), encoding='utf-8')
        backup_tab(a)
        before = stored(a)
        dlg = a.locator('#confirmDialog')
        with a.expect_download() as d: a.locator('#restore').set_input_files(old)
        assert re.fullmatch(r'comment-helper-還原前備份-\d{8}-\d{4}\.json', d.value.suggested_filename), d.value.suggested_filename
        assert len(json.loads(Path(d.value.path()).read_text(encoding='utf-8'))['projects'][0]['students']) == 3
        expect(dlg).to_be_visible(); expect(dlg.locator('#confirmTitle')).to_have_text('還原會取代目前的所有資料')
        expect(dlg.locator('.restore-cmp')).to_contain_text('1 班、3 位學生')
        expect(dlg.locator('.restore-cmp')).to_contain_text('匯出時間未記錄（舊版備份） · 1 班、0 位學生')
        expect(dlg.locator('.issue')).to_contain_text(d.value.suggested_filename)
        shot(a, 'desktop-restore')
        dlg.locator('#confirmNo').click(); expect(dlg).to_be_hidden()
        assert stored(a) == before, 'cancel must not change data'
        new = tmp / 'new.json'
        new.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
        a.locator('#restore').set_input_files(new)
        expect(dlg.locator('.restore-cmp')).to_contain_text('匯出於 ')
        dlg.locator('#confirmYes').click(); expect(a.locator('#toast')).to_contain_text('已還原備份')
        restored = json.loads(stored(a))
        assert 'exportedAt' not in restored and 'appVersion' not in restored and restored['version'] == 1

        # ---- G11：匯出前告知會生成評語；取消完全不變 ----
        a.locator('[data-tab="work"]').first.click()
        a.locator('#menuTools summary').click(); a.locator('#instant').click()
        a.locator('.row').nth(1).click(); score(a); a.locator('.row').nth(2).click(); score(a)
        a.wait_for_timeout(600)
        before = stored(a)
        downloads = []; a.on('download', lambda x: downloads.append(x))
        a.locator('#menuDl summary').click(); a.locator('#excel').click()
        expect(dlg.locator('#confirmTitle')).to_have_text('會先為 2 位生成評語')
        expect(dlg.locator('#confirmBody')).to_contain_text('範例乙')
        shot(a, 'desktop-generate-confirm')
        dlg.locator('#confirmNo').click(); a.wait_for_timeout(500)
        assert stored(a) == before and not downloads, 'cancel must leave data untouched and download nothing'
        a.locator('#menuDl summary').click(); a.locator('#excel').click()
        dlg.locator('#confirmYes').click()
        expect(dlg.locator('#confirmTitle')).to_contain_text('的評語不會寫進檔案')  # 範例甲尚未評完
        with a.expect_download(): dlg.locator('#confirmAlt').click()
        students = json.loads(stored(a))['projects'][0]['students']
        assert all(x['comment'] for x in students[1:]) and not students[0]['comment']
        # 已經都有評語：不再詢問生成
        a.locator('#menuDl summary').click(); a.locator('#excel').click()
        expect(dlg.locator('#confirmTitle')).to_contain_text('的評語不會寫進檔案'); dlg.locator('#confirmNo').click()

        # ---- 多分頁衝突 ----
        b = open_page(ctx, errors); b.goto(base); b.locator('.row').first.click()
        a.reload(); a.locator('.row').first.click()
        b.reload(); b.locator('.row').first.click()
        score(b, (5, 5, 5, 5, 5))
        bar = a.locator('#conflictBar'); reload_btn = a.locator('#conflictReload')
        expect(bar).to_be_visible(); expect(a.locator('#saved')).to_have_text('⚠ 已暫停儲存')
        expect(a.locator('#backupDue')).to_be_hidden()
        expect(reload_btn).to_be_enabled()  # 本分頁沒有未存的修改
        # 存檔失敗後被復原的操作不算修改
        a.locator('[data-tab="settings"]').first.click(); a.locator('[data-sec="roster"]').click()
        a.locator('[data-admin-remove]').first.click(); a.locator('#confirmYes').click(); expect(a.locator('[data-admin-id]')).to_have_count(3)
        expect(reload_btn).to_be_enabled()
        a.locator('[data-tab="work"]').first.click(); a.locator('.row').first.click()
        assert a.evaluate('document.documentElement.scrollHeight<=innerHeight+1'), 'conflict bar must not make the workbench page scroll'
        shot(a, 'desktop-conflict')
        a.locator('[data-score="1:2"]').click()
        expect(reload_btn).to_be_disabled(); expect(a.locator('#conflictHint')).to_contain_text('請先下載本分頁備份')
        shot(a, 'desktop-conflict-blocked')
        meta_before = meta(a)
        with a.expect_download() as d: a.locator('#conflictDownload').click()
        assert json.loads(Path(d.value.path()).read_text(encoding='utf-8'))['projects'][0]['students'][0]['scores'][1] == 2
        expect(reload_btn).to_be_enabled(); expect(a.locator('#conflictHint')).to_contain_text(d.value.suggested_filename)
        assert meta(a) == meta_before, 'conflict-tab download must not count as the latest backup'
        a.locator('[data-score="2:1"]').click(); expect(reload_btn).to_be_disabled()
        with a.expect_download(): a.locator('#conflictDownload').click()
        latest = stored(b)
        with a.expect_navigation(): reload_btn.click()
        expect(a.locator('#conflictBar')).to_be_hidden(); expect(a.locator('#saved')).to_contain_text('已儲存')
        assert json.loads(stored(a))['projects'][0]['students'][0]['scores'][1] == json.loads(latest)['projects'][0]['students'][0]['scores'][1] == 5
        ctx.close()

        # ---- 手機 375 ----
        ctx = browser.new_context(viewport={'width': 375, 'height': 740}, is_mobile=True, has_touch=True); ctx.set_default_timeout(12000)
        m = open_page(ctx, errors); setup(m); score(m)
        set_meta(m, 45, 'firstDataAt')
        badge = m.locator('#backupDue')
        expect(badge).to_be_visible()
        assert badge.inner_text().strip() == '未備份', badge.inner_text()
        assert m.locator('#saved').inner_text().strip() == '✓ 已儲存', m.locator('#saved').inner_text()
        box = badge.bounding_box()
        assert box['x'] + box['width'] <= 375 and box['height'] >= 44, box
        assert m.evaluate('document.documentElement.scrollWidth<=375'), 'horizontal scroll at 375px'
        shot(m, 'mobile-badge')
        badge.click(); expect(m.locator('#sec-backup')).to_be_visible(); shot(m, 'mobile-backup-page')
        assert m.evaluate('document.documentElement.scrollWidth<=375')
        with m.expect_download(): m.locator('#restore').set_input_files(old)
        expect(m.locator('#confirmDialog')).to_be_visible(); shot(m, 'mobile-restore')
        assert m.evaluate('document.documentElement.scrollWidth<=375')
        m.locator('#confirmNo').click()
        b = open_page(ctx, errors); b.goto(base); b.locator('.row').first.click()
        score(b, (5, 5, 5, 5, 5))
        expect(m.locator('#conflictBar')).to_be_visible()
        assert m.evaluate('document.documentElement.scrollWidth<=375')
        shot(m, 'mobile-conflict')
        ctx.close()
        assert not errors, errors
        browser.close()
    print('PASS: backup reminder, backup/restore safety, conflict bar and export-generation confirmation')
finally:
    server.shutdown()
