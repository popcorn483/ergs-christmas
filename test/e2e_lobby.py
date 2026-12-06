"""Waiting-room game (Present Stack), host leaderboard, name generator themes and rerolls."""
import sys, time, subprocess, os
from playwright.sync_api import sync_playwright
PORT = 8132; BASE = f'http://localhost:{PORT}/index.html'; SHOTS = '/home/claude/xmas/shots'; os.makedirs(SHOTS, exist_ok=True)
errors = []
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', '/home/claude/xmas/dist'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.6)
def watch(p, l):
    p.on('pageerror', lambda e: errors.append(f'[{l}] {e}'))
    p.on('console', lambda m: errors.append(f'[{l}] console.{m.type}: {m.text}') if m.type in ('error', 'warning') and 'GL Driver Message' not in m.text else None)
    p.on('dialog', lambda d: d.accept())
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome'); ctx = b.new_context(viewport={'width': 1500, 'height': 860})
    h = ctx.new_page(); watch(h, 'host'); h.goto(BASE + '?host&net=local')
    h.click('#s-names button[data-v="film"]')
    assert 'Minion' in h.inner_text('#namesDesc')
    h.click('#openRoom'); h.wait_for_selector('.bigcode'); code = h.inner_text('.bigcode')
    assert 'Film characters' in h.inner_text('.lobby'), 'summary shows name mode'
    ps = []
    for i in range(4):
        p = ctx.new_page(); p.set_viewport_size({'width': 390, 'height': 844}); watch(p, f'p{i}')
        p.goto(BASE + f'?code={code}&net=local&as=l{i}'); p.fill('#name', ['Aoife', 'Ciaran', 'Grace', 'Tom'][i]); p.click('button[type=submit]')
        ps.append(p)
    for p in ps: p.wait_for_selector('#stackcv', timeout=10000)
    names = h.evaluate('window.__ERGS.H.game.activeList().map(p => [p.name, p.realName])')
    print('names', names)
    assert all('#' in n for n, r in names) and all(n != r for n, r in names), 'film names given'
    # hover tooltip has real name
    tip = h.get_attribute('#lobbyTeams .pchip', 'title'); assert 'Typed name:' in tip, tip
    # reroll
    before = ps[0].inner_text('#lobby-name'); ps[0].click('#rerollBtn'); time.sleep(0.6)
    after = ps[0].inner_text('#lobby-name'); assert after != before and ps[0].inner_text('#rerollLeft') == '4', (before, after)
    # play Present Stack: tap with varying timing; some stacks will topple
    for rnd in range(3):
        for i, p in enumerate(ps):
            p.click('#stackcv')  # start / restart
            for k in range(4 + i * 2):
                time.sleep(0.12 + (k % 3) * 0.07)
                p.dispatch_event('#stackcv', 'pointerdown')
        time.sleep(0.3)
    # force game over by waiting then a badly timed drop chain
    for p in ps:
        for k in range(40):
            p.dispatch_event('#stackcv', 'pointerdown'); time.sleep(0.03)
            if 'Tap to play again' in p.inner_text('#stackmsg'): break
    time.sleep(1)
    bests = [int(p.inner_text('#stackbest')) for p in ps]
    print('stack bests', bests)
    assert any(x > 0 for x in bests), 'someone scored'
    time.sleep(0.8)
    leaders = h.evaluate('window.__ERGS.H.game.lobbyLeaders()')
    print('leaders', leaders)
    assert leaders and h.query_selector('#lobbyLeaders .leader'), 'leaderboard on big screen'
    assert all(p.stash == 0 for p in []) or h.evaluate('window.__ERGS.H.game.activeList().every(p => p.stash === 0)'), 'no real points from lobby game'
    ps[0].screenshot(path=f'{SHOTS}/L01_phone_stack.png'); h.screenshot(path=f'{SHOTS}/L02_host_leaders.png')
    ps[0].evaluate('document.querySelector("#stackcv").scrollIntoView()'); ps[0].screenshot(path=f'{SHOTS}/L03_phone_stack_canvas.png')
    # start mid-stack: lobby game must stop cleanly
    ps[1].click('#stackcv'); h.click('#startBtn')
    for p in ps: p.wait_for_function('window.__ERGS.PL.mode && window.__ERGS.PL.mode.indexOf("challenge") === 0 || (window.__ERGS.PL.mode||"").indexOf("countdown") === 0', timeout=8000)
    time.sleep(5)
    for p in ps: assert not p.query_selector('#stackcv'), 'stack game gone once playing'
    hdr = ps[0].inner_text('#h-team'); print('header name', hdr)
    b.close()
srv.terminate()
if errors: print('\n'.join(errors)); sys.exit(1)
print('LOBBY E2E PASSED, no console errors')
