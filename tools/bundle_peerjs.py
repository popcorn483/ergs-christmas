import re, os, json, pathlib
OUT = pathlib.Path('/tmp/pjbuild/out')
BARE = {'eventemitter3': 'deps/ee3/index.js', 'peerjs-js-binarypack': 'deps/binarypack/binarypack.js', 'webrtc-adapter': 'deps/adapter/adapter_core.js', 'sdp': 'deps/sdp/sdp.js'}
mods, order = {}, []
def resolve(frm, spec):
    if spec in BARE: return BARE[spec]
    if spec.endswith('package.json'): return '__pkg__'
    base = os.path.normpath(os.path.join(os.path.dirname(frm), spec))
    for c in (base, base + '.js', base + '/index.js'):
        if c.endswith('.js') and (OUT / c).is_file(): return c
    raise SystemExit('cannot resolve %s from %s' % (spec, frm))
def add(path):
    if path in mods: return
    if path == '__pkg__': mods[path] = 'module.exports = {"name":"peerjs","version":"1.5.4"};'; order.append(path); return
    src = (OUT / path).read_text()
    deps = {}
    def rep(m):
        r = resolve(path, m.group(2)); deps[m.group(2)] = r
        return 'require(' + json.dumps(r) + ')'
    src = re.sub(r'require\((["\'])([^"\']+)\1\)', rep, src)
    mods[path] = src; order.append(path)
    for r in deps.values(): add(r)
add('lib/global.js')
parts = ['/*! PeerJS 1.5.4 (MIT, github.com/peers/peerjs) with eventemitter3 4.0.7 (MIT), peerjs-js-binarypack 2.1.0 (MIT), webrtc-adapter 9.0.1 (BSD-3-Clause), sdp 3.2.0 (MIT). Built from source for ERGS Showdown so school networks need no CDN. */',
         '(function(){"use strict";var __m={},__c={};function require(n){if(__c[n])return __c[n].exports;var module={exports:{}};__c[n]=module;__m[n].call(module.exports,module,module.exports,require);return module.exports;}']
for p in order:
    parts.append('__m[%s]=function(module,exports,require){\n%s\n};' % (json.dumps(p), mods[p]))
parts.append('require("lib/global.js");})();')
pathlib.Path('/tmp/pjbuild/peerjs.js').write_text('\n'.join(parts))
print(len(order), 'modules', os.path.getsize('/tmp/pjbuild/peerjs.js'), 'bytes')
