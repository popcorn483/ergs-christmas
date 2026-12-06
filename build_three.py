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

# ---- add-ons (post-processing, environment, rounded boxes) bundled into the same file ----
J = pathlib.Path('/home/claude/mrdoob/three.js/examples/jsm')
files = ['shaders/CopyShader.js', 'shaders/LuminosityHighPassShader.js', 'shaders/OutputShader.js', 'postprocessing/Pass.js', 'postprocessing/MaskPass.js',
         'postprocessing/ShaderPass.js', 'postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js', 'postprocessing/UnrealBloomPass.js',
         'postprocessing/OutputPass.js', 'geometries/RoundedBoxGeometry.js']
three_names, chunks, exports = set(), [], []
imp = re.compile(r'import\s*\{([^}]*)\}\s*from\s*[\'"]([^\'"]+)[\'"]\s*;?', re.S)
exp = re.compile(r'export\s*\{([^}]*)\}\s*;?')
for f in files:
    t = (J / f).read_text()
    for m2 in imp.finditer(t):
        if m2.group(2) == 'three': three_names.update(x.strip() for x in m2.group(1).split(',') if x.strip())
    t = imp.sub('', t)
    for m2 in exp.finditer(t): exports.extend(x.strip() for x in m2.group(1).split(',') if x.strip())
    t = exp.sub('', t)
    chunks.append(f'/* {f} */\n' + t)
addon = ("/* three.js add-ons r170 (EffectComposer, UnrealBloomPass, OutputPass, RoundedBoxGeometry) — MIT licence */\n"
         "(function(){'use strict';const {" + ','.join(sorted(three_names)) + "}=window.THREE;\n" + '\n'.join(chunks) +
         "\nwindow.THREE_ADDONS={" + ','.join(sorted(set(exports))) + "};})();\n")
with open(dst / 'three.min.js', 'a') as fh: fh.write(addon)
print('appended add-ons', len(addon) // 1024, 'KB:', ', '.join(sorted(set(exports))))
