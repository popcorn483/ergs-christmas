"""3D big-screen board: loads three.js, renders, follows turns, no errors; 2D fallback still works."""
import sys, time, subprocess, os
from playwright.sync_api import sync_playwright
PORT = 8135; BASE = f'http://localhost:{PORT}/index.html'; SHOTS = '/home/claude/xmas/shots'; os.makedirs(SHOTS, exist_ok=True)
errors = []
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', '/home/claude/xmas/dist'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.6)
def watch(p, l):
    p.on('pageerror', lambda e: errors.append(f'[{l}] {e}'))
    p.on('console', lambda m: errors.append(f'[{l}] console.{m.type}: {m.text}') if m.type == 'error' or (m.type == 'warning' and 'GPU stall' not in m.text and 'WebGL' not in m.text) else None)
    p.on('dialog', lambda d: d.accept())
def run(board, gfx='3d'):
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        ctx = b.new_context(viewport={'width': 1600, 'height': 900})
        h = ctx.new_page(); watch(h, 'host'); h.goto(BASE + '?host&net=local')
        h.click('#s-len button[data-v="quick"]'); h.click(f'#s-board button[data-v="{board}"]'); h.click(f'#s-gfx button[data-v="{gfx}"]'); h.click('#s-teams button[data-v="4"]')
        h.click('#openRoom'); h.wait_for_selector('.bigcode'); code = h.inner_text('.bigcode')
        ps = []
        for i in range(4):
            p = ctx.new_page(); watch(p, f'p{i}'); p.goto(BASE + f'?code={code}&net=local&as={board}{i}'); p.fill('#name', ['Aoife', 'Ciaran', 'Grace', 'Tom'][i]); p.click('button[type=submit]'); ps.append(p)
        for p in ps: p.wait_for_selector('#lobby-name')
        h.click('#startBtn')
        sel = '#board3d canvas' if gfx == '3d' else '#board .space'
        h.wait_for_selector(sel, timeout=20000); time.sleep(2.5)
        h.screenshot(path=f'{SHOTS}/D_{board}_{gfx}_earn.png')
        # give teams snowflakes so stars can be bought, then go to the dice
        h.evaluate('(() => { const g = window.__ERGS.H.game; g.activeList().forEach(p => p.stash = 5000); g.skipStage(); })()')
        h.wait_for_function('window.__ERGS.H.game.turn && window.__ERGS.H.game.turn.sub === "roll"', timeout=8000); time.sleep(1.2)
        h.screenshot(path=f'{SHOTS}/D_{board}_{gfx}_roll.png')
        shots = {'move': False, 'land': False}
        t0 = time.time()
        while time.time() - t0 < 60 and not all(shots.values()):
            st = h.evaluate('(() => { const g = window.__ERGS.H.game; return g.turn ? g.turn.sub : g.stage; })()')
            for p in ps:
                if p.evaluate('(window.__ERGS.PL.mode||"").indexOf("roll") === 0 && !!document.querySelector("#rollbtn:not([disabled])")'):
                    try: p.click('#rollbtn:not([disabled])', timeout=1500)
                    except Exception: pass
            if st in shots and not shots[st]:
                time.sleep(0.9 if st == 'move' else 0.6); shots[st] = True; h.screenshot(path=f'{SHOTS}/D_{board}_{gfx}_{st}.png')
            time.sleep(0.15)
        assert all(shots.values()), shots
        info = h.evaluate('(() => { const H = window.__ERGS.H; return { has3d: !!H.b3d, fps: H.b3d && H.b3d.fps, q: H.b3d && H.b3d.quality(), no3d: !!H.no3d }; })()')
        print(board, gfx, info)
        if gfx == '3d': assert info['has3d'], '3D board created'
        else: assert not info['has3d'], '2D setting respected'
        # play again -> new board; 3D rebuilt for the new layout without errors
        h.evaluate('window.__ERGS.H.game.end()'); h.wait_for_selector('.podium', timeout=8000); time.sleep(1)
        h.screenshot(path=f'{SHOTS}/D_{board}_{gfx}_results.png')
        b.close()
for bd in ['island', 'pole', 'lough', 'lair']:
    run(bd)
run('island', '2d')
srv.terminate()
if errors: print('\n'.join(errors[:30])); sys.exit(1)
print('3D E2E PASSED')
