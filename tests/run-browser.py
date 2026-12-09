"""瀏覽器測試統一入口（本機與 CI 共用 tests/browser-suites.json）。先跑 scripts/build-site.sh。
用法：python tests/run-browser.py [--list] [--keep-going] [fast|release|slow|manual|all|<測試名>...]
預設 fast。all = fast+release+slow（不含 manual）。
環境變數 CHROME_PATH：指定系統 Chrome 執行檔（沒有 Playwright 的 Chromium 時用）；未設定時在 Windows 自動找系統 Chrome，僅在 Playwright 自帶瀏覽器無法啟動時才需要。"""
import json, os, subprocess, sys, time
from pathlib import Path
HERE = Path(__file__).resolve().parent
cfg = json.loads((HERE / 'browser-suites.json').read_text(encoding='utf-8'))['groups']
PATCH = ("import os,sys,runpy\n"
 "from playwright.sync_api import sync_playwright\n"
 "from playwright.sync_api._generated import BrowserType\n"
 "p=os.environ.get('CHROME_PATH')\n"
 "if p:\n"
 "    _l=BrowserType.launch\n"
 "    def launch(self,*a,**k):\n"
 "        if self.name=='chromium' and not k.get('executable_path'): k['executable_path']=p\n"
 "        return _l(self,*a,**k)\n"
 "    BrowserType.launch=launch\n"
 "sys.argv=[sys.argv[1]]\nrunpy.run_path(sys.argv[0],run_name='__main__')\n")
def chrome_default():
    for c in (r'C:\Program Files\Google\Chrome\Application\chrome.exe', r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe'):
        if os.path.exists(c): return c
args = sys.argv[1:]
if '--list' in args:
    for g, v in cfg.items(): print(f"{g}: {v['desc']}\n  " + ', '.join(v['tests']))
    sys.exit(0)
keep = '--keep-going' in args
names = [a for a in args if not a.startswith('--')] or ['fast']
tests = []
for n in names:
    if n == 'all': tests += [t for g in ('fast', 'release', 'slow') for t in cfg[g]['tests']]
    elif n in cfg: tests += cfg[n]['tests']
    else: tests.append(n)
env = dict(os.environ)
if not env.get('CHROME_PATH') and not env.get('PW_USE_BUNDLED'):
    # 先試 Playwright 自帶的瀏覽器；啟動不了才退回系統 Chrome
    probe = subprocess.run([sys.executable, '-c', 'from playwright.sync_api import sync_playwright\nwith sync_playwright() as p: p.chromium.launch().close()'], capture_output=True)
    if probe.returncode != 0 and chrome_default(): env['CHROME_PATH'] = chrome_default(); print('[run-browser] 使用系統 Chrome：' + env['CHROME_PATH'])
fail = []
for t in tests:
    path = HERE / (t + '.py'); t0 = time.time(); print(f'=== {t}', flush=True)
    r = subprocess.run([sys.executable, '-c', PATCH, str(path)], env=env, cwd=HERE.parent)
    print(f"--- {t}: {'PASS' if r.returncode == 0 else 'FAIL'} ({time.time()-t0:.0f}s)", flush=True)
    if r.returncode != 0:
        fail.append(t)
        if not keep: break
print('\nFAILED: ' + ', '.join(fail) if fail else '\nALL PASS: ' + ', '.join(tests))
sys.exit(1 if fail else 0)
