"""Whole class mashing a tapping game over a slow (C2k-like) Firebase link.
Measures each phone's queue of unsent messages and how long phones take to leave the event after the big screen moves on.
Usage: python3 load_tapping.py <dist dir> <pupils> <bytes per second per device>"""
import sys, time, subprocess, statistics
from playwright.sync_api import sync_playwright
DIST, N, BW = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
PORT = 8180 + (abs(hash(DIST)) % 40); BASE = f'http://localhost:{PORT}/index.html'
MOCK = open('/home/claude/xmas/test/mocks.js').read()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.6)
MASH = "(() => { window.__mash = setInterval(() => { const b = document.querySelector('#tapbtn, .tapbtn'); if (b) { b.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true})); } }, 60); })()"
try:
  with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--disable-gpu']); ctx = b.new_context()
    ctx.add_init_script(MOCK + f"\nwindow.ERGS_FIREBASE_CONFIG = {{databaseURL: 'https://mock.firebaseio.com'}}; window.__FB_BW = {BW};")
    h = ctx.new_page(); h.goto(BASE + '?host'); g2 = h.query_selector('button[data-v="2d"]'); g2 and g2.click()
    h.click('#openRoom'); h.wait_for_selector('.bigcode', timeout=20000); code = h.inner_text('.bigcode')
    ps = []
    for i in range(N):
        p = ctx.new_page(); p.goto(BASE + f'?code={code}&as=tap{i}'); p.fill('#name', f'Pupil{i}'); p.click('button[type=submit]'); ps.append(p)
    for p in ps: p.wait_for_selector('#lobby-name', timeout=120000)
    h.click('#startBtn'); h.wait_for_function('window.__ERGS.H.game.phase==="play"', timeout=20000); time.sleep(2)
    h.evaluate("(()=>{const g=window.__ERGS.H.game; g.gameBag=['grinch']; g.event=null; g.startMinigame(); g.event.phaseEnds=g.now()+300;})()")
    for p in ps: p.wait_for_function('(window.__ERGS.PL.mode||"").indexOf("event:grinch")===0', timeout=60000)
    for p in ps: p.evaluate(MASH)
    h.wait_for_function('window.__ERGS.H.game.event && window.__ERGS.H.game.event.phase!=="live"', timeout=120000)
    for p in ps: p.evaluate('clearInterval(window.__mash)')
    qs = [p.evaluate('window.__fbQueued || 0') for p in ps]
    taps = [p.evaluate('window.__ERGS.PL.taps || 0') for p in ps]; sent = [p.evaluate('window.__fbBytes || 0') for p in ps]
    print(f'  taps per phone: average {statistics.mean(taps):.0f}; data each phone sent: average {statistics.mean(sent)/1024:.1f} KB')
    print(f'  when the chase ended: unsent messages per phone: average {statistics.mean(qs):.0f}, worst {max(qs)}')
    h.wait_for_function('!window.__ERGS.H.game.event', timeout=120000); moved = time.time()
    left = {}
    while len(left) < N and time.time() - moved < 90:
        for i, p in enumerate(ps):
            if i not in left and not (p.evaluate('window.__ERGS.PL.mode') or '').startswith('event:grinch'): left[i] = time.time() - moved
        time.sleep(0.25)
    stuck = N - len(left)
    print(f'RESULT {DIST}: phones left the Mr Butler screen after the big screen moved on: average {statistics.mean(left.values()) if left else 0:.1f}s, slowest {max(left.values()) if left else 0:.1f}s, still stuck after 90s: {stuck}')
finally:
    srv.kill()
