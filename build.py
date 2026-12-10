#!/usr/bin/env python3
"""Bundle src/ into a single self-contained index.html."""
import pathlib, re

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / 'src'
QR_DIR = pathlib.Path('/opt/node22/lib/node_modules/npm/node_modules/qrcode-terminal/vendor/QRCode')

def qr_bundle():
    mods = ['QRMode', 'QRMath', 'QRMaskPattern', 'QRErrorCorrectLevel', 'QRPolynomial', 'QRRSBlock', 'QRBitBuffer', 'QR8bitByte', 'QRUtil', 'index']
    parts = []
    for m in mods:
        code = (QR_DIR / f'{m}.js').read_text()
        parts.append(f"defs[{m!r}] = function (module, exports, require) {{\n{code}\n}};")
    return (
        "/* QR Code generator — Copyright (c) 2009 Kazuhiko Arase, MIT licence (via qrcode-terminal, Apache-2.0) */\n"
        "(function () {\n  var defs = {}, cache = {};\n"
        "  function req(name) { name = name.replace('./', ''); if (cache[name]) return cache[name].exports;"
        " var module = { exports: {} }; cache[name] = module; defs[name](module, module.exports, req); return module.exports; }\n"
        + "\n".join(parts) +
        "\n  window.QRCodeLib = { QRCode: req('index'), QRErrorCorrectLevel: req('QRErrorCorrectLevel') };\n})();"
    )

TEMPLATE = """<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0a1530">
<meta name="description" content="ERGS Showdown — the Enniskillen Royal Grammar School team party game for every season">
<title>ERGS Showdown</title>
<link rel="icon" type="image/png" sizes="32x32" href="icons/icon-32.png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/icon-180.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Showdown">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<script>
/* ==================== SETTINGS YOU CAN EDIT ====================
   1. School network mode (recommended on C2k): paste your Firebase web config below,
      e.g. window.ERGS_FIREBASE_CONFIG = { apiKey: "...", authDomain: "...", databaseURL: "https://....firebasedatabase.app", projectId: "..." };
      Set to null to use direct peer-to-peer connections instead (C2k blocks those).
   2. School name shown on screens.                                                     */
window.ERGS_FIREBASE_CONFIG = window.ERGS_FIREBASE_CONFIG || {
  /* ergs-showdown Firebase project (Realtime Database in Belgium). The game only needs these two; no sign-in is used. */
  databaseURL: 'https://ergs-showdown-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'ergs-showdown',
};
window.ERGS_SCHOOL_NAME = window.ERGS_SCHOOL_NAME || 'Enniskillen Royal Grammar School';
</script>
<style>
/*CSS*/
</style>
</head>
<body>
<canvas id="snow" aria-hidden="true"></canvas>
<div id="app"><noscript><p style="padding:20px">ERGS Showdown needs JavaScript turned on.</p></noscript></div>
<div id="live" class="sr" aria-live="polite" aria-atomic="true"></div>
<div id="liveA" class="sr" aria-live="assertive" aria-atomic="true"></div>
<script>
/*QR*/
</script>
<script>
/*CONTENT*/
</script>
<script>
/*ENGINE*/
</script>
<script>
/*NET*/
</script>
<script>
/*BOARD3D*/
</script>
<script>
/*APP*/
</script>
</body>
</html>
"""

def main():
    html = TEMPLATE
    repl = {
        '/*CSS*/': (SRC / 'fonts.css').read_text() + (SRC / 'style.css').read_text(),
        '/*QR*/': qr_bundle(),
        '/*CONTENT*/': (SRC / 'content.js').read_text(),
        '/*ENGINE*/': (SRC / 'engine.js').read_text(),
        '/*NET*/': (SRC / 'net.js').read_text().replace('__PEER_V__', __import__('hashlib').md5((ROOT / 'dist' / 'vendor' / 'peerjs.js').read_bytes()).hexdigest()[:10]),
        '/*BOARD3D*/': (SRC / 'board3d.js').read_text(),
        '/*APP*/': (SRC / 'app.js').read_text().replace('__THREE_V__', __import__('hashlib').md5((ROOT / 'dist' / 'vendor' / 'three.min.js').read_bytes()).hexdigest()[:10]),
    }
    for k, v in repl.items():
        assert '</script' not in v.lower() or k == '/*CSS*/', f'{k} contains a closing script tag'
        html = html.replace(k, v)
    out = ROOT / 'dist'
    out.mkdir(exist_ok=True)
    (out / 'index.html').write_text(html)
    print('built', out / 'index.html', len(html) // 1024, 'KB')
    write_pwa(out, html)

def write_pwa(out, html):
    """Installable app: manifest, icons and an offline cache (service worker)."""
    import hashlib, json, shutil
    (out / 'icons').mkdir(exist_ok=True)
    for f in (ROOT / 'icons').glob('*.png'): shutil.copy(f, out / 'icons' / f.name)
    three_v = hashlib.md5((out / 'vendor' / 'three.min.js').read_bytes()).hexdigest()[:10]
    version = hashlib.md5(html.encode() + three_v.encode()).hexdigest()[:10]
    manifest = {
        'id': './', 'name': 'ERGS Showdown', 'short_name': 'ERGS Showdown',
        'description': 'The Enniskillen Royal Grammar School team party game for every season: join with a code, play minigames and race round the 3D board.',
        'start_url': './', 'scope': './', 'display': 'standalone', 'display_override': ['window-controls-overlay', 'standalone'],
        'orientation': 'any', 'background_color': '#0b1838', 'theme_color': '#0a1530', 'lang': 'en-GB', 'dir': 'ltr',
        'categories': ['education', 'games', 'kids'],
        'icons': [
            {'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
            {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
            {'src': 'icons/icon-maskable-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'maskable'},
            {'src': 'icons/icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
        ],
        'shortcuts': [
            {'name': 'Host a game', 'short_name': 'Host', 'url': './?host', 'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192'}]},
            {'name': 'Join a game', 'short_name': 'Join', 'url': './', 'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192'}]},
        ],
    }
    (out / 'manifest.webmanifest').write_text(json.dumps(manifest, indent=2, ensure_ascii=False))
    sw = (ROOT / 'sw.template.js').read_text().replace('__VERSION__', version).replace('__THREE_V__', three_v).replace('__PEER_V__', hashlib.md5((out / 'vendor' / 'peerjs.js').read_bytes()).hexdigest()[:10])
    (out / 'sw.js').write_text(sw)
    print('pwa: manifest, icons and sw.js (cache', version + ')')

if __name__ == '__main__':
    main()
