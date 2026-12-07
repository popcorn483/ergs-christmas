"""Installable app: manifest + icons valid, Chrome reports it installable, service worker caches it, and it opens offline."""
import sys, time, subprocess, json
from playwright.sync_api import sync_playwright
PORT = 8140; BASE = f'http://localhost:{PORT}/'
errors = []
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', '/home/claude/xmas/dist'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.6)
def ok(c, m):
    if not c: errors.append(m); print('FAIL', m)
try:
    with sync_playwright() as pw:
        import tempfile
        ctx = pw.chromium.launch_persistent_context(tempfile.mkdtemp(), executable_path='/usr/bin/google-chrome', viewport={'width': 1200, 'height': 800})
        p = ctx.pages[0] if ctx.pages else ctx.new_page(); p.on('pageerror', lambda e: errors.append(str(e)))
        p.goto(BASE); p.wait_for_selector('#joinForm')
        p.wait_for_function('navigator.serviceWorker && navigator.serviceWorker.controller', timeout=15000)
        cdp = ctx.new_cdp_session(p)
        man = cdp.send('Page.getAppManifest')
        ok(not man.get('errors'), 'manifest errors: %s' % man.get('errors'))
        parsed = json.loads(man['data'])
        ok(parsed['display'] == 'standalone' and len(parsed['icons']) >= 4, 'manifest fields')
        inst = cdp.send('Page.getInstallabilityErrors')
        ok(not inst['installabilityErrors'], 'installability errors: %s' % inst['installabilityErrors'])
        for ic in parsed['icons']:
            r = p.request.get(BASE + ic['src']); ok(r.ok and r.headers['content-type'] == 'image/png', 'icon ' + ic['src'])
        ok(p.evaluate("!!document.querySelector('link[rel=manifest]') && !!document.querySelector('link[rel=apple-touch-icon]')"), 'head tags')
        # install button appears when the browser offers installation
        p.evaluate("(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__prompted = true; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); })()")
        time.sleep(0.3)
        ok(p.is_visible('[data-install]'), 'install button shown')
        p.click('[data-install]'); time.sleep(0.3)
        ok(p.evaluate('!!window.__prompted'), 'install prompt opened')
        ok(not p.is_visible('[data-install]'), 'install button hides after use')
        # offline: the app still opens, including the teacher set-up and the 3D library
        caches = p.evaluate("caches.keys().then(k => Promise.all(k.map(n => caches.open(n).then(c => c.keys()).then(r => r.map(x => x.url)))))")
        ok(any('three.min.js' in u for lst in caches for u in lst), 'three.js cached')
        ctx.set_offline(True)
        p.reload(); p.wait_for_selector('#joinForm', timeout=10000)
        ok(p.is_visible('#hostBtn'), 'opens offline')
        p.goto(BASE + '?host'); p.wait_for_selector('#openRoom', timeout=10000)
        ok(p.evaluate("fetch('vendor/three.min.js?v=' + (document.documentElement.innerHTML.match(/three\\.min\\.js\\?v=([0-9a-f]+)/) || [0, ''])[1]).then(r => r.ok)"), '3D library available offline')
        ctx.set_offline(False)
        ctx.close()
finally:
    srv.terminate()
print('PWA E2E PASSED' if not errors else f'{len(errors)} PROBLEMS: {errors}'); sys.exit(1 if errors else 0)
