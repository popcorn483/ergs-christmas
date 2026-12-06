#!/usr/bin/env python3
"""Turn the Three.js ES module build into a plain script that sets window.THREE (loaded only by the teacher's screen)."""
import re, pathlib
src = pathlib.Path('/home/claude/mrdoob/three.js/build/three.module.min.js').read_text()
m = re.search(r'export\s*\{([^}]*)\}\s*;?\s*$', src)
assert m, 'export clause not found'
pairs = []
for part in m.group(1).split(','):
    part = part.strip()
    if not part: continue
    if ' as ' in part:
        local, name = [x.strip() for x in part.split(' as ')]
    else:
        local = name = part
    pairs.append(f'{name}:{local}')
body = src[:m.start()]
out = ("/* three.js r170 — Copyright 2010-2024 Three.js Authors — MIT licence (https://github.com/mrdoob/three.js) */\n"
       "(function(){'use strict';\n" + body + "\nwindow.THREE={" + ','.join(pairs) + "};})();\n")
dst = pathlib.Path(__file__).parent / 'dist' / 'vendor'
dst.mkdir(parents=True, exist_ok=True)
(dst / 'three.min.js').write_text(out)
print('wrote', dst / 'three.min.js', len(out) // 1024, 'KB,', len(pairs), 'exports')
