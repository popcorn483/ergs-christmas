"""Party board twists in a real browser: Cheer & Jinx, Snowball Duel, round cards, Star Thief — no console errors."""
import sys, time, subprocess, os
from playwright.sync_api import sync_playwright
PORT = 8137; BASE = f'http://localhost:{PORT}/index.html'; SHOTS = '/home/claude/xmas/shots'; os.makedirs(SHOTS, exist_ok=True)
errors = []
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', '/home/claude/xmas/dist'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.6)
def watch(p, l):
    p.on('pageerror', lambda e: errors.append(f'[{l}] {e}'))
    p.on('console', lambda m: errors.append(f'[{l}] console.{m.type}: {m.text}') if m.type == 'error' or (m.type == 'warning' and 'GL Driver' not in m.text and 'WebGL' not in m.text) else None)
G = 'window.__ERGS.H.game'
def run(gfx):
    seen = set()
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        ctx = b.new_context(viewport={'width': 1500, 'height': 860})
        h = ctx.new_page(); watch(h, 'host'); h.goto(BASE + '?host&net=local')
        h.click('#s-len button[data-v="quick"]'); h.click('#s-teams button[data-v="2"]'); h.click(f'#s-gfx button[data-v="{gfx}"]'); h.click('#s-board button[data-v="island"]')
        for cb in ['#s-hype', '#s-duels', '#s-cards']: assert h.is_checked(cb), cb
        h.click('#openRoom'); h.wait_for_selector('.bigcode'); code = h.inner_text('.bigcode')
        ps = []
        for i in range(4):
            p = ctx.new_page(); watch(p, f'p{i}')
            if i % 2: p.set_viewport_size({'width': 390, 'height': 780})
            p.goto(BASE + f'?code={code}&net=local&as=bd{gfx}{i}'); p.fill('#name', ['Aoife', 'Ciaran', 'Grace', 'Tom'][i]); p.click('button[type=submit]'); ps.append(p)
        for p in ps: p.wait_for_selector('#lobby-name')
        h.bring_to_front(); h.click('#startBtn')
        h.wait_for_function(f'{G}.stage === "earn"', timeout=15000)
        def skip_to_board():
            h.evaluate(f'(() => {{ const g = {G}; g.activeList().forEach(p => p.stash = 6000); if (g.stage === "earn") g.skipStage(); }})()')
            h.wait_for_function(f'{G}.turn && {G}.turn.sub === "roll"', timeout=10000)
        skip_to_board()
        h.evaluate(f'(() => {{ const g = {G}, orig = g.resolveDuel; g.resolveDuel = function () {{ orig.apply(this, arguments); window.__duelRes = JSON.stringify(this.turn.duelRes); }}; }})()')
        pid_of = {i: ps[i].evaluate('window.__ERGS.PL.pid') for i in range(4)}
        def page_of(pid): return next(ps[i] for i in range(4) if pid_of[i] == pid)
        turns = 0; t0 = time.time()
        while time.time() - t0 < 150 and turns < 6:
            st = h.evaluate(f'(() => {{ const g = {G}; return g.turn ? {{ sub: g.turn.sub, team: g.turn.team, cap: g.turn.captain, to: g.turn.to, duel: !!g.turn.duel }} : {{ stage: g.stage, ev: g.event && g.event.type }} }})()')
            sub = st.get('sub')
            if sub in ('roll', 'hype'):
                for p in ps:
                    if p.query_selector('#hypebtn'):
                        seen.add('hype-ui')
                        for _ in range(6):
                            try: p.click('#hypebtn', timeout=800, force=True)
                            except Exception: pass
                if sub == 'roll':
                    cp = page_of(st['cap'])
                    if cp.query_selector('#rollbtn:not([disabled])'):
                        time.sleep(0.6)
                        try: cp.click('#rollbtn:not([disabled])', timeout=1000)
                        except Exception: pass
                if sub == 'hype' and 'hype-shot' not in seen:
                    seen.add('hype-shot'); time.sleep(0.4); h.screenshot(path=f'{SHOTS}/B_{gfx}_hype.png')
                    for p in ps:
                        if p.query_selector('#hypebtn'): p.screenshot(path=f'{SHOTS}/B_{gfx}_hype_phone.png'); break
            elif sub == 'move':
                # force a duel on the first move by parking the other team where this one lands
                if 'forced' not in seen:
                    seen.add('forced'); h.evaluate(f'(() => {{ const g = {G}, t = g.turn; g.teams.forEach(x => {{ if (x.id !== t.team) g.board.pos[x.id] = t.to; }}); }})()')
            elif sub == 'land':
                seen.add('land')
                if 'land-shot' not in seen: seen.add('land-shot'); time.sleep(0.5); h.screenshot(path=f'{SHOTS}/B_{gfx}_land.png')
            elif sub == 'duel':
                seen.add('duel')
                for p in ps:
                    btn = p.query_selector('#duelbtn:not([disabled])')
                    if btn:
                        seen.add('duel-ui')
                        for _ in range(8):
                            try: p.click('#duelbtn', timeout=800, force=True)
                            except Exception: pass
                if 'duel-shot' not in seen and h.evaluate(f'{G}.clock() > {G}.turn.duel.live + 1500'):
                    seen.add('duel-shot'); h.screenshot(path=f'{SHOTS}/B_{gfx}_duel.png')
                    for p in ps:
                        if p.query_selector('#duelbtn'): p.screenshot(path=f'{SHOTS}/B_{gfx}_duel_phone.png'); break
            elif sub == 'duelres':
                seen.add('duelres')
                if 'duelres-shot' not in seen: seen.add('duelres-shot'); time.sleep(0.4); h.screenshot(path=f'{SHOTS}/B_{gfx}_duelres.png')
            elif st.get('stage') == 'minigame' or st.get('ev'):
                # count turns per board stage; jump to next round with a forced card
                turns += 1
                h.evaluate(f'(() => {{ const g = {G}; if (g.event) {{ g.event = null; }} g.round = Math.min(g.round, g.settings.rounds - 1); g.nextRound(); g.card = "reverse"; g.touchAll(); }})()')
                time.sleep(1.2)
                if 'card-shot' not in seen: seen.add('card-shot'); h.screenshot(path=f'{SHOTS}/B_{gfx}_card.png'); ps[1].screenshot(path=f'{SHOTS}/B_{gfx}_card_phone.png')
                skip_to_board()
            time.sleep(0.12)
        if h.evaluate('!!window.__duelRes'): seen.add('duelres')
        # star thief: put a team on the space before a thief, give the rival a star
        res = h.evaluate(f'''(() => {{ const g = {G}; const sp = g.board.spaces; const ti = sp.indexOf('thief');
            if (!g.turn) return 'no turn'; const t = g.turn; const other = g.teams.find(x => x.id !== t.team).id;
            g.stats(other).stars = 2; g.card = null; t.from = (ti - 1 + sp.length) % sp.length; g.board.pos[t.team] = t.from; g.board.star = (ti + 5) % sp.length;
            g.activeList().forEach(p => p.stash = 6000);
            g.rand = (n) => 0; g.settings.hype = false; g.startHype(false, null); g.rand = (n) => Math.floor(Math.random() * n);
            return {{ to: t.to, space: sp[t.to] }}; }})()''')
        h.wait_for_function(f'{G}.turn && {G}.turn.sub === "land"', timeout=10000); time.sleep(0.6)
        thief = h.evaluate(f'(() => {{ const g = {G}; return {{ space: g.turn.space, star: g.turn.star, lines: g.turn.lines }} }})()')
        h.screenshot(path=f'{SHOTS}/B_{gfx}_thief.png')
        print(gfx, 'thief', res, thief)
        assert thief['space'] == 'thief' and thief['star'] == 'stolen', thief
        b.close()
    return seen
try:
    for gfx in ['3d', '2d']:
        seen = run(gfx)
        print(gfx, sorted(seen))
        for need in ['hype-ui', 'duel', 'duel-ui', 'duelres', 'land', 'card-shot']: assert need in seen, (gfx, need)
finally:
    srv.terminate()
real = [e for e in errors if 'GPU stall' not in e]
for e in real[:20]: print(e)
print('BOARD E2E PASSED, no console errors' if not real else f'{len(real)} PROBLEMS'); sys.exit(1 if real else 0)
