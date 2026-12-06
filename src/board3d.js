/* ===== BOARD3D: the big-screen 3D party board (three.js). Falls back to the 2D board if WebGL is unavailable. ===== */
(function (root) {
  'use strict';

  const THEMES = {
    island: { sky: 0x0b1838, fog: 0x13244f, ground: 0xeef4ff, edge: 0xc9d6ee, water: 0x123a6b, accent: 0x7fb3ff, decor: 'trees' },
    pole: { sky: 0x120d33, fog: 0x231a55, ground: 0xf4f0ff, edge: 0xd6cdf2, water: 0x2b1d63, accent: 0xb48cf5, decor: 'rail' },
    lough: { sky: 0x08223a, fog: 0x0f3552, ground: 0xe9f6f2, edge: 0xc2dcd4, water: 0x0d5a74, accent: 0x5fe3d4, decor: 'boats' },
    lair: { sky: 0x0d120b, fog: 0x1c2614, ground: 0xd9e4cc, edge: 0xaab894, water: 0x203a12, accent: 0x9bff5a, decor: 'grinch' },
  };
  const SPACE_COL = { start: 0xf5c542, blue: 0x2f6fd6, red: 0xd0263c, gift: 0x1f9d55, lucky: 0x7a46d1, sleigh: 0xe07a24, shop: 0x14a89a, swap: 0xe0479e, party: 0xff9f1c, thief: 0x4a4c7a };
  const SPACE_EMOJI = { start: '🏫', blue: '❄️', red: '😈', gift: '🎁', lucky: '❓', sleigh: '🛷', shop: '🏪', swap: '🔀', party: '🎉', thief: '🦹' };
  const S = 4.2; // tile spacing

  function supported() {
    if (!root.THREE) return false;
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
  }
  function spaceRC(i) {
    if (i < 8) return [1, i + 1];
    if (i < 12) return [i - 6, 8];
    if (i < 20) return [6, 8 - (i - 12)];
    return [6 - (i - 19), 1];
  }
  function tileXZ(i) { const rc = spaceRC(i); return { x: (rc[1] - 4.5) * S, z: (rc[0] - 3.5) * S }; }
  function seeded(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function create(opts) {
    const T = root.THREE;
    const theme = THEMES[opts.boardId] || THEMES.island;
    const canvas = document.createElement('canvas');
    canvas.className = 'b3d-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    let renderer;
    try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); }
    catch (e) { return null; }
    let cheap = false;
    let quality = 2; // 2 = shadows + hi-dpi, 1 = no shadows, 0 = low dpi too
    // start lower on software / weak integrated graphics so the first seconds aren't choppy
    try {
      const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) quality = 0;
      else if (/intel.*(hd|uhd) graphics [0-9]{3}\b|intel.*hd graphics$|mali|adreno \(tm\) [3-5]|powervr/i.test(gpu)) quality = 1;
    } catch (e) { /* keep default */ }
    if (opts.quality !== undefined) quality = opts.quality;
    function dprFor(q) { const d = root.devicePixelRatio || 1; return q >= 2 ? Math.min(d, 1.25) : q === 1 ? Math.min(d, 1) : 0.75; }
    renderer.setPixelRatio(dprFor(quality));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = quality >= 2;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false; // re-rendered only when something that casts a shadow moves

    const scene = new T.Scene();
    scene.background = new T.Color(theme.sky);
    scene.fog = new T.Fog(theme.fog, 70, 175);
    const camera = new T.PerspectiveCamera(42, 16 / 9, 0.5, 400);
    camera.position.set(0, 30, 34);

    // ---------- lights ----------
    scene.add(new T.HemisphereLight(0xdfe9ff, 0x2a3350, 1.15));
    const moon = new T.DirectionalLight(0xfff3dd, 2.1);
    moon.position.set(-26, 50, 24);
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    const sc = moon.shadow.camera; sc.left = -46; sc.right = 46; sc.top = 36; sc.bottom = -36; sc.near = 1; sc.far = 140;
    moon.shadow.bias = -0.0008;
    scene.add(moon);
    const fill = new T.DirectionalLight(theme.accent, 0.5); fill.position.set(20, 10, -20); scene.add(fill);

    // ---------- texture helpers ----------
    const texCache = {};
    function emojiTex(ch, size) {
      const key = 'e' + ch + size; if (texCache[key]) return texCache[key];
      const c = document.createElement('canvas'); c.width = c.height = size || 128; const x = c.getContext('2d');
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = Math.round(c.width * 0.72) + 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
      x.fillText(ch, c.width / 2, c.height / 2 + c.width * 0.04);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; texCache[key] = t; return t;
    }
    function labelTex(text, bg, fg) {
      const c = document.createElement('canvas'); const x = c.getContext('2d');
      const font = '800 52px "ERGS Display","Arial Black",sans-serif'; x.font = font;
      const w = Math.ceil(x.measureText(text).width) + 56; c.width = w; c.height = 84;
      x.font = font; x.fillStyle = bg; x.beginPath(); if (x.roundRect) x.roundRect(2, 2, w - 4, 80, 40); else x.rect(2, 2, w - 4, 80); x.fill();
      x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,.85)'; x.stroke();
      x.fillStyle = fg || '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, 45);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return { tex: t, aspect: w / 84 };
    }
    function glowTex(color) {
      const key = 'g' + color; if (texCache[key]) return texCache[key];
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, color); g.addColorStop(0.35, color); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      const t = new T.CanvasTexture(c); texCache[key] = t; return t;
    }
    function sprite(tex, scale, opts2) {
      const m = new T.SpriteMaterial(Object.assign({ map: tex, transparent: true, depthWrite: false }, opts2 || {}));
      const s = new T.Sprite(m); s.scale.set(scale, scale, 1); return s;
    }
    function std(color, extra) { if (cheap) { const o = { color: color }; if (extra) ['emissive', 'emissiveIntensity', 'map'].forEach(function (k) { if (extra[k] !== undefined) o[k] = extra[k]; }); return new T.MeshLambertMaterial(o); } return new T.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.55, metalness: 0.05 }, extra || {})); }

    // ---------- world: a Mario Party-style map with four themed areas ----------
    const world = new T.Group(); scene.add(world);
    const rnd = seeded(opts.seed || 7);
    const spaces = opts.spaces.slice();
    const N = spaces.length;
    const anims = [];
    const occupied = []; // [x, z, r] — big props, so decor doesn't land on them
    const ZONES = {
      island: ['village', 'lake', 'peak', 'workshop'],
      pole: ['village', 'lake', 'peak', 'station'],
      lough: ['village', 'lake', 'peak', 'workshop'],
      lair: ['village', 'lake', 'peak', 'cave'],
    }[opts.boardId] || ['village', 'lake', 'peak', 'workshop'];
    const ZONE_SIGN = { village: ['🏫 ERGS Village', '#0e1f4d', '#f5c542'], lake: ['⛸️ Lough Erne Ice', '#1d5a8a', '#fff'], peak: ['🏔️ Cuilcagh Peak', '#4a5068', '#fff'], workshop: ['🎅 Santa\'s Workshop', '#b3122a', '#fff'], station: ['🚂 North Pole Station', '#5a2a8a', '#fff'], cave: ['😈 Grinch\'s Cave', '#2d5a12', '#c8ff9a'] };
    function zoneIdx(i) { return Math.min(3, Math.floor(i / (N / 4))); }

    // the winding path: a closed curve, resampled so spaces are evenly spread
    const PATH = (function () {
      const P = { island: [0.16, 0.9, 0.09, 2.1], pole: [0.2, 0.2, 0.11, 1.3], lough: [0.12, 2.3, 0.15, 0.5], lair: [0.21, 1.5, 0.12, 2.9] }[opts.boardId] || [0.16, 0.9, 0.09, 2.1];
      const M = 720, d = [];
      for (let k = 0; k < M; k++) { const th = Math.PI * 1.25 - k / M * Math.PI * 2; const r = 18.5 * (1 + P[0] * Math.sin(2 * th + P[1]) + P[2] * Math.sin(3 * th + P[3])); d.push({ x: Math.cos(th) * r * 1.32, z: Math.sin(th) * r * 0.95 }); }
      const cum = [0]; for (let k = 1; k < M; k++) cum.push(cum[k - 1] + Math.hypot(d[k].x - d[k - 1].x, d[k].z - d[k - 1].z));
      const total = cum[M - 1] + Math.hypot(d[0].x - d[M - 1].x, d[0].z - d[M - 1].z);
      function at(s) {
        s = ((s % total) + total) % total;
        let lo = 0, hi = M - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid - 1; }
        const a = d[lo], b = d[(lo + 1) % M], seg = (lo + 1 < M ? cum[lo + 1] : total) - cum[lo], f = seg ? (s - cum[lo]) / seg : 0;
        return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f };
      }
      return { at: at, total: total, dense: d };
    })();
    function hill(u) { const a = N * 11 / 24, b = N * 18 / 24; return u > a && u < b ? 3.8 * Math.pow(Math.sin(Math.PI * (u - a) / (b - a)), 1.1) : 0; }
    function onLake(u) { const z = zoneIdx(Math.floor(((u % N) + N) % N)); return ZONES[z] === 'lake'; }
    function pathAt(u) { const p = PATH.at(u / N * PATH.total); return { x: p.x, y: hill(u) + (onLake(u) ? 0.22 : 0), z: p.z }; }
    function nearPath(x, z, r) { const d = PATH.dense; for (let k = 0; k < d.length; k += 4) if ((d[k].x - x) * (d[k].x - x) + (d[k].z - z) * (d[k].z - z) < r * r) return true; return false; }
    function free(x, z, r) { if (nearPath(x, z, r + 2.4)) return false; for (let k = 0; k < occupied.length; k++) { const o = occupied[k]; if (Math.hypot(o[0] - x, o[1] - z) < o[2] + r) return false; } return (x * x) / (40 * 40) + (z * z) / (30 * 30) < 1; }
    function claim(x, z, r) { occupied.push([x, z, r]); }
    function centroid(zi) { let x = 0, z = 0; const a = zi * N / 4, n = N / 4; for (let i = 0; i < n; i++) { const p = pathAt(a + i); x += p.x; z += p.z; } return { x: x / n, z: z / n }; }
    const C = [0, 1, 2, 3].map(centroid);
    function outward(c, k) { return { x: c.x * k, z: c.z * k }; }

    // sea, land, sky
    const water = new T.Mesh(new T.CircleGeometry(260, 64), std(theme.water, { roughness: 0.25, metalness: 0.3 }));
    water.rotation.x = -Math.PI / 2; water.position.y = -1.6; world.add(water);
    const land = new T.Mesh(new T.CylinderGeometry(1, 1.07, 1.6, 96, 1), [std(theme.edge, { roughness: 1 }), std(theme.ground, { roughness: 0.95 }), std(theme.edge)]);
    land.scale.set(41, 1, 31); land.position.y = -0.8; land.receiveShadow = true; world.add(land);
    for (let i = 0; i < 34; i++) {
      const a = rnd() * Math.PI * 2, d2 = new T.Mesh(new T.SphereGeometry(1.5 + rnd() * 2.4, 10, 6), std(0xffffff, { roughness: 1 }));
      d2.scale.y = 0.35; d2.position.set(Math.cos(a) * (38 + rnd() * 2), -0.1, Math.sin(a) * (28 + rnd() * 2)); d2.receiveShadow = true; world.add(d2);
    }
    {
      const n = 600, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const th = rnd() * Math.PI * 2, ph = rnd() * 0.45 * Math.PI; const R = 200; pos[i * 3] = Math.cos(th) * Math.sin(ph) * R; pos[i * 3 + 1] = Math.cos(ph) * R * 0.6 + 20; pos[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * R; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
      world.add(new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: 0.8, fog: false })));
    }

    // ---------- shared props ----------
    const twinkles = [];
    function makeTree(scale, lights, col) {
      const g = new T.Group();
      const trunk = new T.Mesh(new T.CylinderGeometry(0.35 * scale, 0.45 * scale, 1.2 * scale, 8), std(0x6b3e1f, { roughness: 0.9 }));
      trunk.position.y = 0.6 * scale; trunk.castShadow = true; g.add(trunk);
      const green = std(col || 0x1d7a3e, { roughness: 0.8 });
      [[2.6, 2.6, 1.6], [2.1, 2.2, 3.0], [1.5, 1.9, 4.2], [0.9, 1.5, 5.2]].forEach(function (l) {
        const c = new T.Mesh(new T.ConeGeometry(l[0] * scale, l[1] * scale, 12), green); c.position.y = l[2] * scale * 0.85; c.castShadow = true; g.add(c);
        const snowcap = new T.Mesh(new T.ConeGeometry(l[0] * scale * 0.55, l[1] * scale * 0.35, 12), std(0xffffff, { roughness: 1 }));
        snowcap.position.y = l[2] * scale * 0.85 + l[1] * scale * 0.33; g.add(snowcap);
      });
      if (lights) {
        const cols = [0xff4d5e, 0xf5c542, 0x4c8ff0, 0x2fbf71, 0xffffff];
        for (let i = 0; i < lights; i++) {
          const h = rnd(), y = (0.9 + h * 3.6) * scale, rad = (2.4 - h * 1.9) * scale * 0.92, a = rnd() * Math.PI * 2;
          const b = new T.Object3D(); b.userData.bulb = { col: cols[i % cols.length] }; b.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); g.add(b);
        }
        const topStar = new T.Mesh(starGeo(0.55 * scale, 0.24 * scale, 0.18 * scale), new T.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xffb800, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.3 }));
        topStar.position.y = 5.75 * scale; g.add(topStar);
        if (lights > 20) { topStar.userData.keep = true; twinkles.push({ m: topStar, spin: true }); }
      }
      return g;
    }
    function starGeo(R, r, depth) {
      const sh = new T.Shape();
      for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
      sh.closePath();
      const g = new T.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: depth * 0.4, bevelSegments: 2 });
      g.center(); return g;
    }
    function signSprite(text, bg, fg, h, x, y, z) { const lt = labelTex(text, bg, fg); const sp = sprite(lt.tex, 1); sp.scale.set(lt.aspect * h, h, 1); sp.position.set(x, y, z); world.add(sp); return sp; }
    function windowsTex(cols, rows, wall) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
      x.fillStyle = wall || '#c9b79a'; x.fillRect(0, 0, 256, 128);
      x.strokeStyle = 'rgba(80,60,40,.2)'; for (let yy = 0; yy < 128; yy += 8) { x.beginPath(); x.moveTo(0, yy); x.lineTo(256, yy); x.stroke(); }
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const lit = rnd() < 0.7; x.fillStyle = lit ? '#ffd877' : '#2b3550'; x.fillRect(10 + k * (236 / cols), 14 + r * (110 / rows), 236 / cols - 14, 110 / rows - 18); }
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    }
    function stripeTex(a, b) {
      const key = 's' + a + b; if (texCache[key]) return texCache[key];
      const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
      x.fillStyle = a; x.fillRect(0, 0, 64, 64); x.fillStyle = b; for (let k = -64; k < 64; k += 16) { x.beginPath(); x.moveTo(k, 64); x.lineTo(k + 8, 64); x.lineTo(k + 72, 0); x.lineTo(k + 64, 0); x.fill(); }
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; texCache[key] = t; return t;
    }
    function face(g, x, z, tx, tz) { g.position.set(x, 0, z); g.rotation.y = Math.atan2(tx - x, tz - z); }
    // merge a moving prop's parts so it costs one draw call per material
    function bakeLocal(g) { g.updateMatrixWorld(true); const list = []; g.traverse(function (o) { if (o !== g && o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.userData.keep) list.push(o); }); bakeMeshes(list).forEach(function (m) { g.add(m); }); list.forEach(function (o) { if (o.parent) o.parent.remove(o); }); g.userData.keep = true; return g; }
    function snowman(x, z, s) {
      const g = new T.Group(), white = std(0xffffff, { roughness: 0.9 });
      [[0.9, 0.9], [0.65, 2.15], [0.45, 3.05]].forEach(function (b) { const m = new T.Mesh(new T.SphereGeometry(b[0] * s, 12, 8), white); m.position.y = b[1] * s; m.castShadow = true; g.add(m); });
      const nose = new T.Mesh(new T.ConeGeometry(0.09 * s, 0.45 * s, 8), std(0xff7a1a)); nose.rotation.x = Math.PI / 2; nose.position.set(0, 3.05 * s, 0.5 * s); g.add(nose);
      const hat = new T.Mesh(new T.CylinderGeometry(0.32 * s, 0.32 * s, 0.45 * s, 12), std(0x1b2340)); hat.position.y = 3.55 * s; g.add(hat);
      const scarf = new T.Mesh(new T.TorusGeometry(0.5 * s, 0.12 * s, 6, 14), std(0xd7263d)); scarf.rotation.x = Math.PI / 2; scarf.position.y = 2.65 * s; g.add(scarf);
      face(g, x, z, 0, 0); world.add(g); return g;
    }
    function house(x, z, w, col) {
      const g = new T.Group(), wall = new T.MeshStandardMaterial({ map: windowsTex(3, 2, col), roughness: 0.85, emissive: 0x3a2a10, emissiveIntensity: 0.2 });
      const roofM = std([0x7a2f2a, 0x2f4a7a, 0x3b4252, 0x2d5a3a][Math.floor(rnd() * 4)], { roughness: 0.7 });
      const body = new T.Mesh(new T.BoxGeometry(w, 2.6, 2.6), wall); body.position.y = 1.3; body.castShadow = true; body.receiveShadow = true; g.add(body);
      const roof = new T.Mesh(new T.CylinderGeometry(0.01, 1.9, w + 0.4, 3, 1), roofM); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 6; roof.scale.set(1, 1, 0.9); roof.position.y = 3.1; g.add(roof);
      const snowR = new T.Mesh(new T.BoxGeometry(w + 0.5, 0.18, 2.9), std(0xffffff, { roughness: 1 })); snowR.position.y = 2.7; g.add(snowR);
      const chim = new T.Mesh(new T.BoxGeometry(0.5, 1.1, 0.5), std(0x8a4a3a)); chim.position.set(w * 0.25, 3.7, -0.4); g.add(chim);
      const door = new T.Mesh(new T.BoxGeometry(0.7, 1.3, 0.08), std(0x5a2e12)); door.position.set(0, 0.65, 1.32); g.add(door);
      const wreath = new T.Mesh(new T.TorusGeometry(0.2, 0.07, 6, 12), std(0x1f7a3a)); wreath.position.set(0, 1.0, 1.38); g.add(wreath);
      face(g, x, z, 0, 0); world.add(g); claim(x, z, w * 0.75); return g;
    }

    // ---------- the spaces ----------
    const tiles = [];
    const tileGeo = new T.CylinderGeometry(1.75, 1.9, 0.55, 28);
    const rimGeo = new T.TorusGeometry(1.75, 0.09, 4, 28);
    const rockM = std(0x8a90a3, { roughness: 1 }), woodM = std(0x8b5a2b, { roughness: 0.9 }), cobbleM = std(0xb7bccb, { roughness: 1 });
    spaces.forEach(function (type, i) {
      const p = pathAt(i), g = new T.Group(), zone = ZONES[zoneIdx(i)];
      const col = SPACE_COL[type] || 0x888888;
      const base = new T.Mesh(tileGeo, std(col, { roughness: 0.35, metalness: 0.15, emissive: col, emissiveIntensity: 0.12 }));
      base.receiveShadow = true; base.position.set(p.x, p.y, p.z); world.add(base);
      const rim = new T.Mesh(rimGeo, std(0xffffff, { roughness: 0.3, metalness: 0.4 })); rim.rotation.x = Math.PI / 2; rim.position.set(p.x, p.y + 0.28, p.z); world.add(rim);
      // what the space stands on depends on the area
      if (p.y > 0.6) { const h = p.y; const pil = new T.Mesh(new T.CylinderGeometry(2.05, 2.6, h, 9), rockM); pil.position.set(p.x, h / 2 - 0.3, p.z); pil.castShadow = true; pil.receiveShadow = true; world.add(pil); const cap = new T.Mesh(new T.CylinderGeometry(2.15, 2.15, 0.22, 18), std(0xffffff, { roughness: 1 })); cap.position.set(p.x, h - 0.32, p.z); world.add(cap); }
      else if (zone === 'lake') { const pl = new T.Mesh(new T.CylinderGeometry(2.1, 2.1, 0.35, 12), woodM); pl.position.set(p.x, 0.05, p.z); world.add(pl); [0, 1, 2, 3].forEach(function (k) { const a = k * Math.PI / 2 + 0.4; const post = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.9, 6), woodM); post.position.set(p.x + Math.cos(a) * 1.9, -0.2, p.z + Math.sin(a) * 1.9); world.add(post); }); }
      else if (zone === 'village') { const cb = new T.Mesh(new T.CylinderGeometry(2.6, 2.6, 0.06, 20), cobbleM); cb.position.set(p.x, 0.02, p.z); cb.receiveShadow = true; world.add(cb); }
      const icon = new T.Mesh(new T.PlaneGeometry(1.9, 1.9), new T.MeshBasicMaterial({ map: emojiTex(SPACE_EMOJI[type] || '❄️', 128), transparent: true, depthWrite: false }));
      icon.rotation.x = -Math.PI / 2; icon.position.y = 0.3; g.add(icon);
      g.position.set(p.x, p.y, p.z); g.userData.keep = true; world.add(g);
      tiles.push({ group: g, type: type, x: p.x, y: p.y, z: p.z, bump: 0 });
    });
    // connections: stepping stones, boardwalks over the ice, and stone steps up the mountain
    for (let i = 0; i < N; i++) {
      const lake = onLake(i) && onLake(i + 1), A = pathAt(i), B = pathAt(i + 1);
      if (lake) {
        const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, len = Math.hypot(B.x - A.x, B.z - A.z) - 3.4, ang = Math.atan2(B.x - A.x, B.z - A.z);
        if (len > 0.2) {
          const deck = new T.Mesh(new T.BoxGeometry(1.5, 0.16, len + 0.6), woodM); deck.position.set(mx, 0.2, mz); deck.rotation.y = ang; deck.receiveShadow = true; world.add(deck);
          [-0.8, 0.8].forEach(function (s) { const rail = new T.Mesh(new T.BoxGeometry(0.1, 0.1, len + 0.6), woodM); rail.position.set(mx + Math.cos(ang) * s, 0.75, mz - Math.sin(ang) * s); rail.rotation.y = ang; world.add(rail);
            [-0.5, 0, 0.5].forEach(function (f) { const post = new T.Mesh(new T.BoxGeometry(0.12, 0.6, 0.12), woodM); post.position.set(mx + Math.cos(ang) * s + Math.sin(ang) * f * len, 0.45, mz - Math.sin(ang) * s + Math.cos(ang) * f * len); world.add(post); }); });
        }
      } else {
        for (let k = 1; k <= 2; k++) {
          const q = pathAt(i + k / 3), up = q.y > 0.3;
          const st = new T.Mesh(new T.CylinderGeometry(up ? 0.6 : 0.3, up ? 0.7 : 0.34, up ? q.y + 0.12 : 0.12, up ? 8 : 12), up ? rockM : std(0xffffff, { roughness: 0.6 }));
          st.position.set(q.x, up ? q.y / 2 - 0.05 : 0.04, q.z); st.receiveShadow = true; world.add(st);
        }
      }
    }
    // START banner over space 1
    { const s0 = pathAt(0), lt = labelTex('🏫 ERGS — START', '#c99a12', '#2a1c00'); const sp = sprite(lt.tex, 1); sp.scale.set(lt.aspect * 0.9, 0.9, 1); sp.position.set(s0.x, 3.3, s0.z); world.add(sp); }
    // area signposts
    ZONES.forEach(function (z, zi) {
      const p = pathAt(zi * N / 4 + 0.5), o = outward({ x: p.x, z: p.z }, 1.12), info = ZONE_SIGN[z];
      const post = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 3, 6), woodM); post.position.set(o.x, p.y + 1.5, o.z); world.add(post);
      signSprite(info[0], info[1], info[2], 0.8, o.x, p.y + 3.4, o.z);
    });

    // ---------- centre: hill with the giant tree ----------
    const mound = new T.Mesh(new T.CylinderGeometry(4.5, 8, 1.4, 32), std(0xf4f8ff, { roughness: 1 })); mound.position.y = 0.5; mound.receiveShadow = true; world.add(mound); claim(0, 0, 8.5);
    const bigTree = makeTree(1.25, 46); bigTree.position.y = 1.2; world.add(bigTree);
    const giftCols = [0xd7263d, 0x2463c9, 0x1f9d55, 0x9b51e0, 0xf2862e];
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2 + 0.3, r = 3.4 + rnd() * 0.8, s = 0.7 + rnd() * 0.6;
      const box = new T.Mesh(new T.BoxGeometry(s, s * 0.8, s), std(giftCols[i % 5], { roughness: 0.4 })); box.position.set(Math.cos(a) * r, 1.2 + s * 0.4, Math.sin(a) * r); box.rotation.y = rnd() * 3; box.castShadow = true; world.add(box);
      const rib = new T.Mesh(new T.BoxGeometry(s * 1.02, s * 0.82, s * 0.18), std(0xf5c542, { metalness: 0.5, roughness: 0.3 })); rib.position.copy(box.position); rib.rotation.y = box.rotation.y; world.add(rib);
    }

    // ---------- area builders ----------
    function buildVillage(c) {
      // the school, right beside START
      const s1 = pathAt(1.5), sp = outward({ x: s1.x, z: s1.z }, 1.42), s0 = pathAt(1);
      (function school() {
        const g = new T.Group(), wallM = new T.MeshStandardMaterial({ map: windowsTex(6, 2), roughness: 0.85, emissive: 0x3a2a10, emissiveIntensity: 0.25 });
        const roofM = std(0x3b4252, { roughness: 0.7 });
        const main = new T.Mesh(new T.BoxGeometry(9, 4, 3.4), [wallM, wallM, roofM, roofM, wallM, wallM]); main.position.y = 2; main.castShadow = true; main.receiveShadow = true; g.add(main);
        const roof = new T.Mesh(new T.CylinderGeometry(0.01, 2.4, 9.2, 4, 1), roofM); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 4; roof.scale.set(1, 1, 0.75); roof.position.y = 4.9; g.add(roof);
        const snowRoof = new T.Mesh(new T.BoxGeometry(9.3, 0.25, 3.7), std(0xffffff, { roughness: 1 })); snowRoof.position.y = 4.1; g.add(snowRoof);
        const tower = new T.Mesh(new T.BoxGeometry(2, 7.5, 2), [wallM, wallM, roofM, roofM, wallM, wallM]); tower.position.set(0, 3.75, 0.6); tower.castShadow = true; g.add(tower);
        const spire = new T.Mesh(new T.ConeGeometry(1.55, 2.6, 4), roofM); spire.position.set(0, 8.8, 0.6); spire.rotation.y = Math.PI / 4; g.add(spire);
        const clock = new T.Mesh(new T.CircleGeometry(0.62, 28), new T.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xffe8a0, emissiveIntensity: 0.6 })); clock.position.set(0, 6.3, 1.62); g.add(clock);
        const hand = new T.Mesh(new T.BoxGeometry(0.06, 0.45, 0.02), std(0x142046)); hand.position.set(0, 6.45, 1.64); g.add(hand);
        const door = new T.Mesh(new T.BoxGeometry(1.1, 1.8, 0.1), std(0x4a2a12)); door.position.set(0, 0.9, 1.75); g.add(door);
        face(g, sp.x, sp.z, s0.x, s0.z); world.add(g); claim(sp.x, sp.z, 6);
        signSprite('🏫 ENNISKILLEN ROYAL GRAMMAR SCHOOL', '#0e1f4d', '#f5c542', 0.75, sp.x, 11.2, sp.z);
      })();
      // houses along the outside of the village path
      for (let i = 1; i < N / 4; i++) {
        const p = pathAt(i + 0.5), o = outward(p, 1.3 + rnd() * 0.08);
        if (free(o.x, o.z, 2)) house(o.x, o.z, 2.6 + rnd() * 1.2, ['#e8d9c0', '#d9c7e8', '#c7dde8', '#e8c7c7', '#d4e8c7'][i % 5]);
      }
      // lamp posts on the inside of the path
      for (let i = 0; i < N / 4; i++) {
        const p = pathAt(i + 0.5), o = outward(p, 0.86);
        if (!free(o.x, o.z, 0.2) && nearPath(o.x, o.z, 1.2)) continue;
        const post = new T.Mesh(new T.CylinderGeometry(0.08, 0.1, 2.6, 6), std(0x1b2340)); post.position.set(o.x, 1.3, o.z); world.add(post);
        const lamp = new T.Mesh(new T.SphereGeometry(0.24, 10, 8), new T.MeshStandardMaterial({ color: 0xfff2c4, emissive: 0xffd36b, emissiveIntensity: 1.4 })); lamp.position.set(o.x, 2.7, o.z); world.add(lamp);
      }
      // Christmas market stalls
      const mk = outward(c, 0.58);
      for (let k = 0; k < 3; k++) {
        const a = k * 0.9 - 0.9, x = mk.x + Math.cos(a) * 3.2, z = mk.z + Math.sin(a) * 3.2;
        if (!free(x, z, 1.4)) continue;
        const g = new T.Group();
        const counter = new T.Mesh(new T.BoxGeometry(2.2, 1, 1.2), woodM); counter.position.y = 0.5; g.add(counter);
        [-1, 1].forEach(function (sx) { const pole = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 2.2, 6), woodM); pole.position.set(sx * 1.0, 1.1, 0.5); g.add(pole); });
        const awning = new T.Mesh(new T.BoxGeometry(2.6, 0.12, 1.7), new T.MeshStandardMaterial({ map: stripeTex(['#d7263d', '#1f9d55', '#2463c9'][k], '#ffffff'), roughness: 0.7 })); awning.position.set(0, 2.25, 0.2); awning.rotation.x = 0.2; g.add(awning);
        const goods = new T.Mesh(new T.BoxGeometry(1.8, 0.3, 0.8), std(giftCols[k + 1])); goods.position.y = 1.15; g.add(goods);
        face(g, x, z, c.x, c.z); world.add(g); claim(x, z, 1.5);
      }
      // a turning Ferris wheel
      let fw = null;
      [0.42, 0.5, 0.35, 0.6].some(function (k) { return [0, 0.35, -0.35, 0.7, -0.7].some(function (da) { const a = Math.atan2(c.z, c.x) + da, r = Math.hypot(c.x, c.z) * k, x = Math.cos(a) * r, z = Math.sin(a) * r; if (free(x, z, 3)) { fw = { x: x, z: z }; return true; } return false; }); });
      if (fw) {
        claim(fw.x, fw.z, 3.5);
        const stand = new T.Group();
        [-0.9, 0.9].forEach(function (sz) { [-1, 1].forEach(function (sx) { const leg = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, 6.4, 6), std(0xdfe6f5, { metalness: 0.5 })); leg.position.set(sx * 1.4, 3.0, sz); leg.rotation.z = -sx * 0.22; stand.add(leg); }); });
        face(stand, fw.x, fw.z, 0, 0); world.add(stand);
        const wheel = new T.Group(), rimM = std(0xf5c542, { metalness: 0.5, roughness: 0.3 });
        [-0.6, 0.6].forEach(function (sz) { const r2 = new T.Mesh(new T.TorusGeometry(3.4, 0.1, 6, 40), rimM); r2.position.z = sz; wheel.add(r2); });
        for (let k = 0; k < 8; k++) { const sp2 = new T.Mesh(new T.BoxGeometry(0.08, 6.8, 0.08), rimM); sp2.rotation.z = k * Math.PI / 8; wheel.add(sp2); }
        bakeLocal(wheel);
        const hub = new T.Group(); hub.add(wheel); face(hub, fw.x, fw.z, 0, 0); hub.position.y = 6.2; world.add(hub); hub.userData.keep = true;
        const cab = new T.InstancedMesh(new T.BoxGeometry(0.8, 0.7, 0.9), std(0xffffff, { roughness: 0.5 }), 8);
        cab.userData.keep = true; hub.add(cab);
        const cc = new T.Color(); for (let k = 0; k < 8; k++) { cc.setHex(giftCols[k % 5]); cab.setColorAt(k, cc); }
        const mtx = new T.Matrix4();
        anims.push(function (dt, t) {
          wheel.rotation.z = t * 0.25;
          for (let k = 0; k < 8; k++) { const a = t * 0.25 + k * Math.PI / 4; mtx.makeTranslation(Math.cos(a) * 3.4, Math.sin(a) * 3.4 - 0.5, 0); cab.setMatrixAt(k, mtx); }
          cab.instanceMatrix.needsUpdate = true;
        });
      }
      // rugby pitch
      const rp = { x: (C[0].x + C[1].x) * 0.32, z: (C[0].z + C[1].z) * 0.32 };
      if (free(rp.x, rp.z, 3)) {
        claim(rp.x, rp.z, 3.2);
        const pitch = new T.Mesh(new T.PlaneGeometry(5, 3.6), std(0xe6f0e6, { roughness: 1 })); pitch.rotation.x = -Math.PI / 2; pitch.position.set(rp.x, 0.03, rp.z); world.add(pitch);
        const g = new T.Group(), white = std(0xffffff, { roughness: 0.5 }), pad = std(0xd7263d);
        [-0.9, 0.9].forEach(function (dx) { const p2 = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 4.4, 8), white); p2.position.set(dx, 2.2, 0); p2.castShadow = true; g.add(p2); const pd = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.9, 10), pad); pd.position.set(dx, 0.45, 0); g.add(pd); });
        const bar = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 1.8, 8), white); bar.rotation.z = Math.PI / 2; bar.position.y = 1.7; g.add(bar);
        g.position.set(rp.x + 2.3, 0, rp.z); g.rotation.y = Math.PI / 2; world.add(g);
      }
    }
    function buildLake(c) {
      // frozen lough under the boardwalk
      let rad = 0; for (let i = N / 4; i < N / 2; i++) { const p = pathAt(i); rad = Math.max(rad, Math.hypot(p.x - c.x, p.z - c.z)); }
      rad += 3.2;
      const ice = new T.Mesh(new T.CircleGeometry(1, 56), new T.MeshStandardMaterial({ color: 0xbfe3ff, roughness: 0.12, metalness: 0.25, emissive: 0x0a2a4a, emissiveIntensity: 0.25 }));
      ice.rotation.x = -Math.PI / 2; ice.scale.set(rad, rad * 0.8, 1); ice.position.set(c.x, 0.035, c.z); ice.receiveShadow = true; world.add(ice);
      const bank = new T.Mesh(new T.TorusGeometry(1, 0.06, 6, 56), std(0xffffff, { roughness: 1 })); bank.rotation.x = Math.PI / 2; bank.scale.set(rad, rad * 0.8, 3); bank.position.set(c.x, 0.05, c.z); world.add(bank);
      claim(c.x, c.z, rad * 0.85);
      // skating penguins
      for (let k = 0; k < 3; k++) {
        const g = new T.Group();
        const body = new T.Mesh(new T.SphereGeometry(0.45, 12, 8), std(0x1b2340)); body.scale.y = 1.35; body.position.y = 0.6; g.add(body);
        const belly = new T.Mesh(new T.SphereGeometry(0.36, 12, 8), std(0xffffff)); belly.scale.y = 1.3; belly.position.set(0, 0.55, 0.15); g.add(belly);
        const beak = new T.Mesh(new T.ConeGeometry(0.08, 0.25, 6), std(0xff9a1a)); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.95, 0.45); g.add(beak);
        const sc = new T.Mesh(new T.TorusGeometry(0.33, 0.07, 6, 12), std(giftCols[k])); sc.rotation.x = Math.PI / 2; sc.position.y = 0.95; g.add(sc);
        bakeLocal(g); world.add(g);
        const r0 = rad * (0.35 + k * 0.18), sp = (k % 2 ? -1 : 1) * (0.35 + k * 0.12), ph = k * 2.1;
        anims.push(function (dt, t) { const a = t * sp + ph; g.position.set(c.x + Math.cos(a) * r0, 0.05 + Math.abs(Math.sin(t * 6 + k)) * 0.08, c.z + Math.sin(a) * r0 * 0.75); g.rotation.y = -a + (sp > 0 ? 0 : Math.PI); g.rotation.z = Math.sin(t * 3 + k) * 0.15; });
      }
      // Enniskillen Castle's Watergate on the shore
      const wga = Math.atan2(c.z, c.x) - 0.75, wgr = Math.hypot(c.x, c.z) * 0.6, wg = { x: Math.cos(wga) * wgr, z: Math.sin(wga) * wgr };
      (function watergate() {
        const g = new T.Group(), stone = std(0xd8d2c4, { roughness: 0.95 }), roofM = std(0x47506a, { roughness: 0.7 });
        [-1.6, 1.6].forEach(function (dx) {
          const t = new T.Mesh(new T.CylinderGeometry(1.05, 1.15, 6, 16), stone); t.position.set(dx, 3, 0); t.castShadow = true; g.add(t);
          const cone = new T.Mesh(new T.ConeGeometry(1.25, 2.2, 16), roofM); cone.position.set(dx, 7.1, 0); g.add(cone);
          const cap = new T.Mesh(new T.ConeGeometry(0.75, 0.7, 16), std(0xffffff, { roughness: 1 })); cap.position.set(dx, 7.6, 0); g.add(cap);
          for (let w = 0; w < 2; w++) { const win = new T.Mesh(new T.BoxGeometry(0.28, 0.55, 0.1), new T.MeshStandardMaterial({ color: 0xffd877, emissive: 0xffb84a, emissiveIntensity: 0.9 })); win.position.set(dx, 2.6 + w * 1.8, 1.08); g.add(win); }
        });
        const wall = new T.Mesh(new T.BoxGeometry(3.2, 4.2, 1.6), stone); wall.position.y = 2.1; wall.castShadow = true; g.add(wall);
        const arch = new T.Mesh(new T.BoxGeometry(1.1, 1.6, 0.2), std(0x2b2b33)); arch.position.set(0, 0.8, 0.82); g.add(arch);
        if (free(wg.x, wg.z, 2.5) || true) { face(g, wg.x, wg.z, c.x, c.z); world.add(g); claim(wg.x, wg.z, 3); signSprite('🏰 Enniskillen Castle', '#47506a', '#fff', 0.6, wg.x, 9.6, wg.z); }
      })();
      // Devenish round tower on its island out in the lough
      const dv = { x: c.x / Math.hypot(c.x, c.z) * 47, z: c.z / Math.hypot(c.x, c.z) * 37 };
      (function devenish() {
        const g = new T.Group();
        const isl = new T.Mesh(new T.CylinderGeometry(5, 6, 1.4, 24), [std(0xc9d6ee), std(0xf2f6ff, { roughness: 1 }), std(0xc9d6ee)]); isl.position.y = -1.2; g.add(isl);
        const tw = new T.Mesh(new T.CylinderGeometry(0.75, 0.95, 9, 14), std(0xbdb6a6, { roughness: 0.95 })); tw.position.y = 4; tw.castShadow = true; g.add(tw);
        const cone = new T.Mesh(new T.ConeGeometry(0.95, 1.8, 14), std(0x8f897c)); cone.position.y = 9.4; g.add(cone);
        g.position.set(dv.x, 0, dv.z); world.add(g);
        signSprite('Devenish Round Tower', '#2d4a6b', '#fff', 0.7, dv.x, 12, dv.z);
      })();
      // boats bobbing on the open water
      const nb = opts.boardId === 'lough' ? 6 : 3;
      for (let k = 0; k < nb; k++) {
        const g = new T.Group(); const hull = new T.Mesh(new T.CapsuleGeometry(0.7, 2.6, 4, 8), std([0x8b5a2b, 0xd7263d, 0x2463c9][k % 3])); hull.rotation.z = Math.PI / 2; hull.scale.set(1, 1, 0.6); g.add(hull);
        const mast = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 2.6, 6), woodM); mast.position.y = 1.3; g.add(mast);
        const sail = new T.Mesh(new T.PlaneGeometry(1.4, 1.8), std(0xffffff, { roughness: 0.8, side: T.DoubleSide })); sail.position.set(0.5, 1.6, 0); sail.rotation.y = Math.PI / 2; g.add(sail);
        bakeLocal(g); world.add(g);
        const a0 = Math.atan2(c.z, c.x) + (k - nb / 2) * 0.35, R0 = 50 + k * 3;
        anims.push(function (dt, t) { const a = a0 + Math.sin(t * 0.05 + k) * 0.15; g.position.set(Math.cos(a) * R0, -1.3 + Math.sin(t * 1.4 + k) * 0.15, Math.sin(a) * R0 * 0.78); g.rotation.z = Math.sin(t * 1.1 + k) * 0.08; g.rotation.y = a; });
      }
    }
    function buildPeak(c) {
      // snowy mountains behind the climb
      const base = outward(c, 1.3);
      [[0, 0, 12, 5], [-5, 1.5, 9, 4], [5, 1.5, 10, 4.2], [-1.5, 4.5, 7.5, 3.6]].forEach(function (m) {
        const dir = Math.atan2(c.z, c.x), x = base.x + Math.cos(dir + Math.PI / 2) * m[0] + Math.cos(dir) * m[1], z = base.z + Math.sin(dir + Math.PI / 2) * m[0] + Math.sin(dir) * m[1];
        const rock = new T.Mesh(new T.ConeGeometry(m[3], m[2], 7), std(0x7d8496, { roughness: 1 })); rock.position.set(x, m[2] / 2 - 0.3, z); rock.rotation.y = rnd() * 3; rock.castShadow = true; world.add(rock);
        const cap = new T.Mesh(new T.ConeGeometry(m[3] * 0.48, m[2] * 0.42, 7), std(0xffffff, { roughness: 1 })); cap.position.set(x, m[2] - m[2] * 0.21 - 0.3 + 0.05, z); cap.rotation.y = rock.rotation.y; world.add(cap);
        claim(x, z, m[3]);
      });
      // a log cabin and pines on the slopes
      const cb = outward(c, 0.7);
      if (free(cb.x, cb.z, 1.8)) {
        const g = new T.Group(); const body = new T.Mesh(new T.BoxGeometry(2.6, 1.8, 2.2), std(0x8b5a2b, { roughness: 1 })); body.position.y = 0.9; body.castShadow = true; g.add(body);
        const roof = new T.Mesh(new T.CylinderGeometry(0.01, 1.7, 3, 3, 1), std(0xffffff, { roughness: 1 })); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 6; roof.position.y = 2.25; g.add(roof);
        const win = new T.Mesh(new T.BoxGeometry(0.5, 0.5, 0.08), new T.MeshStandardMaterial({ color: 0xffd877, emissive: 0xffb84a, emissiveIntensity: 1 })); win.position.set(0.6, 1.0, 1.12); g.add(win);
        face(g, cb.x, cb.z, 0, 0); world.add(g); claim(cb.x, cb.z, 2);
      }
      // Cole's Monument on the hill top
      const cm = outward(c, 0.48);
      if (free(cm.x, cm.z, 1.4)) {
        const col = new T.Group(), stone2 = std(0xd6d0c0, { roughness: 0.9 });
        const base2 = new T.Mesh(new T.BoxGeometry(2.2, 1.2, 2.2), stone2); base2.position.y = 0.6; col.add(base2);
        const shaft = new T.Mesh(new T.CylinderGeometry(0.5, 0.65, 8, 14), stone2); shaft.position.y = 5.1; shaft.castShadow = true; col.add(shaft);
        const top = new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 0.45, 14), stone2); top.position.y = 9.3; col.add(top);
        const statue = new T.Mesh(new T.CapsuleGeometry(0.3, 0.85, 4, 8), std(0x6f7d6a, { metalness: 0.4 })); statue.position.y = 10.1; col.add(statue);
        col.position.set(cm.x, 0, cm.z); world.add(col); claim(cm.x, cm.z, 1.6);
        signSprite("Cole's Monument", '#4a5068', '#fff', 0.55, cm.x, 11.6, cm.z);
      }
    }
    function buildWorkshop(c, kind) {
      const wp = outward(c, 1.34);
      const g = new T.Group();
      if (kind === 'cave') {
        const dome = new T.Mesh(new T.SphereGeometry(5, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(0x3a3f2c, { roughness: 1 })); dome.scale.y = 0.95; dome.castShadow = true; g.add(dome);
        const mouth = new T.Mesh(new T.CircleGeometry(1.9, 20, 0, Math.PI), new T.MeshStandardMaterial({ color: 0x0b1a05, emissive: 0x5aff2a, emissiveIntensity: 0.7 })); mouth.position.set(0, 0.05, 4.85); g.add(mouth);
        const eyes = new T.Mesh(new T.BoxGeometry(1.6, 0.25, 0.1), new T.MeshStandardMaterial({ color: 0xff3030, emissive: 0xff2020, emissiveIntensity: 1.5 })); eyes.position.set(0, 1.2, 4.86); g.add(eyes);
      } else {
        const wallM = new T.MeshStandardMaterial({ map: windowsTex(5, 2, '#b3122a'), roughness: 0.8, emissive: 0x3a0a0a, emissiveIntensity: 0.25 }), roofM = std(0xffffff, { roughness: 1 });
        const body = new T.Mesh(new T.BoxGeometry(8, 3.6, 4), [wallM, wallM, roofM, roofM, wallM, wallM]); body.position.y = 1.8; body.castShadow = true; body.receiveShadow = true; g.add(body);
        const roof = new T.Mesh(new T.CylinderGeometry(0.01, 2.8, 8.4, 3, 1), std(0x1f7a3a, { roughness: 0.7 })); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 6; roof.position.y = 4.3; g.add(roof);
        const chim = new T.Mesh(new T.BoxGeometry(0.8, 2, 0.8), std(0x8a4a3a)); chim.position.set(2.5, 5, -0.6); g.add(chim);
        const door = new T.Mesh(new T.BoxGeometry(1.6, 2.2, 0.1), std(0xf5c542, { metalness: 0.4 })); door.position.set(0, 1.1, 2.03); g.add(door);
      }
      face(g, wp.x, wp.z, c.x, c.z); world.add(g); claim(wp.x, wp.z, 5.5);
      // candy canes or slime pools along the path
      for (let i = 3 * N / 4; i < N; i++) {
        const p = pathAt(i + 0.5), o = outward(p, 1.12);
        if (!free(o.x, o.z, 0.3)) continue;
        if (kind === 'cave') { const pool = new T.Mesh(new T.CircleGeometry(0.9, 16), new T.MeshStandardMaterial({ color: 0x2a8a10, emissive: 0x5aff2a, emissiveIntensity: 0.6 })); pool.rotation.x = -Math.PI / 2; pool.position.set(o.x, 0.04, o.z); world.add(pool); }
        else { const cane = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 2.4, 8), new T.MeshStandardMaterial({ map: stripeTex('#ffffff', '#d7263d'), roughness: 0.4 })); cane.position.set(o.x, 1.2, o.z); world.add(cane); const hook = new T.Mesh(new T.TorusGeometry(0.32, 0.14, 6, 12, Math.PI), std(0xd7263d)); hook.position.set(o.x + 0.32, 2.4, o.z); world.add(hook); }
      }
      // giant presents
      for (let k = 0; k < 4; k++) {
        const q = outward(c, 0.62 + rnd() * 0.25), x = q.x + (rnd() - 0.5) * 6, z = q.z + (rnd() - 0.5) * 6, s = 1 + rnd() * 0.9;
        if (!free(x, z, s)) continue;
        const box = new T.Mesh(new T.BoxGeometry(s, s, s), std(kind === 'cave' ? 0x3a5a1a : giftCols[k % 5], { roughness: 0.45 })); box.position.set(x, s / 2, z); box.rotation.y = rnd() * 3; box.castShadow = true; world.add(box);
        const rib = new T.Mesh(new T.BoxGeometry(s * 1.03, s * 1.03, s * 0.2), std(0xf5c542, { metalness: 0.5, roughness: 0.3 })); rib.position.copy(box.position); rib.rotation.y = box.rotation.y; world.add(rib);
        claim(x, z, s);
      }
      // the toy train on its own loop of track (not in the Grinch's cave)
      if (kind !== 'cave') {
        const tc = outward(c, 0.55), TR = 4.2;
        if (free(tc.x, tc.z, TR - 1)) {
          claim(tc.x, tc.z, TR + 0.8);
          const track = new T.Mesh(new T.TorusGeometry(TR, 0.12, 4, 48), std(0x6b7088, { metalness: 0.6 })); track.rotation.x = Math.PI / 2; track.position.set(tc.x, 0.08, tc.z); world.add(track);
          const cars = [];
          for (let k = 0; k < 4; k++) {
            const car = new T.Group(), col = k === 0 ? 0xd7263d : giftCols[(k + 1) % 5];
            const body = new T.Mesh(new T.BoxGeometry(0.9, 0.7, 1.4), std(col, { roughness: 0.4 })); body.position.y = 0.55; body.castShadow = true; car.add(body);
            if (k === 0) { const boiler = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 1.1, 10), std(0x1b2340)); boiler.rotation.x = Math.PI / 2; boiler.position.set(0, 0.75, 0.5); car.add(boiler); const stack = new T.Mesh(new T.CylinderGeometry(0.15, 0.22, 0.6, 8), std(0x1b2340)); stack.position.set(0, 1.3, 0.8); car.add(stack); }
            else { const load = new T.Mesh(new T.BoxGeometry(0.6, 0.5, 0.6), std(giftCols[k % 5])); load.position.y = 1.1; car.add(load); }
            [-0.45, 0.45].forEach(function (sx) { [-0.45, 0.45].forEach(function (sz) { const wh = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.1, 10), std(0x111111)); wh.rotation.z = Math.PI / 2; wh.position.set(sx, 0.2, sz); car.add(wh); }); });
            bakeLocal(car); world.add(car); cars.push(car);
          }
          const puff = [];
          anims.push(function (dt, t) {
            cars.forEach(function (car, k) { const a = t * 0.55 - k * 0.38; car.position.set(tc.x + Math.cos(a) * TR, Math.abs(Math.sin(t * 9 + k)) * 0.04, tc.z + Math.sin(a) * TR); car.rotation.y = -a; });
            if (Math.random() < dt * 3) { const e = cars[0].position; burst(e.x, e.z, 'rgba(230,236,255,1)', 2, 0.15, 1.9); }
            void puff;
          });
        }
      }
    }
    ZONES.forEach(function (z, zi) {
      const c = C[zi];
      if (z === 'village') buildVillage(c); else if (z === 'lake') buildLake(c); else if (z === 'peak') buildPeak(c); else buildWorkshop(c, z === 'cave' ? 'cave' : z);
    });
    // rails round the edge for the North Pole Express
    if (theme.decor === 'rail') {
      const railMat = std(0x8a8fa8, { metalness: 0.7, roughness: 0.3 });
      for (let side = -1; side <= 1; side += 2) { const pts = []; for (let k = 0; k < 120; k++) { const a = k / 120 * Math.PI * 2; pts.push(new T.Vector3(Math.cos(a) * (37.5 + side * 0.6), 0.08, Math.sin(a) * (28 + side * 0.6))); } world.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 240, 0.1, 4, true), railMat)); }
    }
    // fill the gaps with trees and snowmen
    for (let k = 0, made = 0; k < 400 && made < 34; k++) {
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()), x = Math.cos(a) * rr * 37, z = Math.sin(a) * rr * 27.5;
      if (!free(x, z, 1.4)) continue;
      made++; claim(x, z, 1.4);
      if (theme.decor === 'grinch' && made % 3 === 0) { const t = makeTree(0.55, 0, 0x3a5a1a); t.position.set(x, 0, z); world.add(t); }
      else if (made % 5 === 1) snowman(x, z, 0.6);
      else { const t = makeTree(0.4 + rnd() * 0.3, made % 4 === 0 ? 6 : 0); t.position.set(x, 0, z); t.rotation.y = rnd() * 3; world.add(t); }
    }

    // ---------- bake all the static scenery into a handful of draw calls ----------
    const bulbs = { pos: [], base: [], phase: [], speed: [] };
    function matKey(m) {
      return [m.type, m.color ? m.color.getHex() : '', m.emissive ? m.emissive.getHex() : '', m.emissiveIntensity, m.roughness, m.metalness, m.map ? m.map.uuid : '', m.transparent, m.opacity, m.side, m.depthWrite].join('|');
    }
    // merge many meshes (by material) into a few; matrices are the meshes' world matrices
    function bakeMeshes(list) {
      const buckets = {}, out = [];
      list.forEach(function (o) { const key = matKey(o.material) + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0); (buckets[key] = buckets[key] || { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, list: [] }).list.push(o); });
      Object.keys(buckets).forEach(function (k) {
        const b = buckets[k], useUv = !!b.mat.map, parts = [];
        let count = 0;
        b.list.forEach(function (o) {
          if (!o.geometry.attributes.normal) return;
          const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
          g.applyMatrix4(o.matrixWorld);
          if (o.matrixWorld.determinant() < 0) {
            ['position', 'normal', 'uv'].forEach(function (n) { const at = g.attributes[n]; if (!at) return; const s2 = at.itemSize, arr = at.array; for (let i = 0; i < arr.length; i += s2 * 3) for (let j = 0; j < s2; j++) { const t = arr[i + s2 + j]; arr[i + s2 + j] = arr[i + 2 * s2 + j]; arr[i + 2 * s2 + j] = t; } });
          }
          parts.push(g); count += g.attributes.position.count;
        });
        if (!count) return;
        const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), uv = useUv ? new Float32Array(count * 2) : null;
        let off = 0;
        parts.forEach(function (g) { pos.set(g.attributes.position.array, off * 3); nor.set(g.attributes.normal.array, off * 3); if (uv && g.attributes.uv) uv.set(g.attributes.uv.array, off * 2); off += g.attributes.position.count; g.dispose(); });
        const mg = new T.BufferGeometry();
        mg.setAttribute('position', new T.BufferAttribute(pos, 3)); mg.setAttribute('normal', new T.BufferAttribute(nor, 3)); if (uv) mg.setAttribute('uv', new T.BufferAttribute(uv, 2));
        mg.computeBoundingSphere();
        const mesh = new T.Mesh(mg, b.mat); mesh.castShadow = b.cast; mesh.receiveShadow = b.recv; mesh.matrixAutoUpdate = false;
        out.push(mesh);
      });
      return out;
    }
    (function mergeStatic() {
      scene.updateMatrixWorld(true);
      const list = [], dead = [];
      (function walk(o) {
        if (o.userData.keep) return;
        if (o.userData.bulb) {
          const v = new T.Vector3(); o.getWorldPosition(v); const c = new T.Color(o.userData.bulb.col);
          bulbs.pos.push(v.x, v.y, v.z); bulbs.base.push(c.r, c.g, c.b); bulbs.phase.push(rnd() * 6.28); bulbs.speed.push(1.5 + rnd() * 3);
          dead.push(o); return;
        }
        if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && o.geometry.attributes.position && o.geometry.attributes.normal) { list.push(o); dead.push(o); }
        o.children.slice().forEach(walk);
      })(world);
      bakeMeshes(list).forEach(function (m) { world.add(m); });
      dead.forEach(function (o) { if (o.parent) o.parent.remove(o); });
      (function prune(o) { o.children.slice().forEach(function (c) { prune(c); if (c.isGroup && !c.children.length && c.parent) c.parent.remove(c); }); })(world);
    })();
    const bulbGeo = new T.BufferGeometry();
    bulbGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(bulbs.pos), 3));
    const bulbCol = new T.BufferAttribute(new Float32Array(bulbs.base), 3); bulbGeo.setAttribute('color', bulbCol);
    const bulbPts = new T.Points(bulbGeo, new T.PointsMaterial({ size: 0.9, map: glowTex('rgba(255,255,255,1)'), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    scene.add(bulbPts);

    // ---------- snow ----------
    const SNOW = 1100;
    const snowPos = new Float32Array(SNOW * 3), snowVel = new Float32Array(SNOW);
    for (let i = 0; i < SNOW; i++) { snowPos[i * 3] = (rnd() - 0.5) * 110; snowPos[i * 3 + 1] = rnd() * 44; snowPos[i * 3 + 2] = (rnd() - 0.5) * 84; snowVel[i] = 1.2 + rnd() * 2.2; }
    const snowGeo = new T.BufferGeometry(); snowGeo.setAttribute('position', new T.BufferAttribute(snowPos, 3));
    const snowMat = new T.PointsMaterial({ color: 0xffffff, size: 0.35, map: glowTex('rgba(255,255,255,1)'), transparent: true, depthWrite: false, opacity: 0.9 });
    const snow = new T.Points(snowGeo, snowMat); scene.add(snow);

    // ---------- the Star ----------
    const star = new T.Group();
    const starMesh = new T.Mesh(starGeo(1.1, 0.48, 0.35), new T.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xffb800, emissiveIntensity: 0.9, metalness: 0.65, roughness: 0.25 }));
    star.add(starMesh);
    const starGlow = sprite(glowTex('rgba(255,200,60,0.9)'), 5.5, { blending: T.AdditiveBlending }); star.add(starGlow);
    scene.add(star);
    let starIdx = opts.star || 0, starFrom = null, starFlyStart = 0;

    // ---------- team pawns ----------
    const pawnProfile = [[0, 0], [0.72, 0], [0.74, 0.12], [0.6, 0.22], [0.42, 0.34], [0.36, 0.7], [0.38, 1.05], [0.5, 1.18], [0.28, 1.3], [0, 1.32]].map(function (p) { return new T.Vector2(p[0], p[1]); });
    const pawnGeo = new T.LatheGeometry(pawnProfile, 18);
    const pawns = {};
    function makePawn(team) {
      const g = new T.Group(), col = new T.Color(team.color);
      const body = new T.Mesh(pawnGeo, std(col, { roughness: 0.28, metalness: 0.12, emissive: col, emissiveIntensity: 0.08 })); body.castShadow = true; g.add(body);
      const head = new T.Mesh(new T.SphereGeometry(0.42, 14, 10), std(0xfff4e6, { roughness: 0.5 })); head.position.y = 1.65; head.castShadow = true; g.add(head);
      const hat = new T.Mesh(new T.ConeGeometry(0.4, 0.85, 18), std(col, { roughness: 0.4 })); hat.position.set(0.05, 2.2, 0); hat.rotation.z = -0.25; g.add(hat);
      const bob = new T.Mesh(new T.SphereGeometry(0.13, 10, 8), std(0xffffff)); bob.position.set(0.26, 2.6, 0); g.add(bob);
      const brim = new T.Mesh(new T.TorusGeometry(0.4, 0.1, 6, 16), std(0xffffff, { roughness: 1 })); brim.rotation.x = Math.PI / 2; brim.position.y = 1.86; g.add(brim);
      const scarf = new T.Mesh(new T.TorusGeometry(0.33, 0.1, 6, 16), std(0xf5c542, { roughness: 0.4, metalness: 0.3 })); scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.26; g.add(scarf);
      [-0.15, 0.15].forEach(function (dx) { const e = new T.Mesh(new T.SphereGeometry(0.05, 8, 6), std(0x111111)); e.position.set(dx, 1.72, 0.38); g.add(e); });
      const lt = labelTex(team.emblem + ' ' + team.name, team.color, '#fff');
      const tag = sprite(lt.tex, 1); tag.scale.set(lt.aspect * 0.62, 0.62, 1); tag.position.y = 3.35; g.add(tag);
      const ring = new T.Mesh(new T.RingGeometry(0.85, 1.1, 32), new T.MeshBasicMaterial({ color: 0xf5c542, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
      g.userData = { ring: ring, tag: tag };
      scene.add(g);
      return g;
    }

    // ---------- dice ----------
    function diceFace(n) {
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
      x.fillStyle = '#fbfcff'; x.fillRect(0, 0, 128, 128);
      x.strokeStyle = '#dfe6f5'; x.lineWidth = 10; x.strokeRect(5, 5, 118, 118);
      const P = { 1: [[64, 64]], 2: [[36, 36], [92, 92]], 3: [[34, 34], [64, 64], [94, 94]], 4: [[36, 36], [92, 36], [36, 92], [92, 92]], 5: [[34, 34], [94, 34], [64, 64], [34, 94], [94, 94]], 6: [[36, 32], [92, 32], [36, 64], [92, 64], [36, 96], [92, 96]] };
      x.fillStyle = n === 1 ? '#d7263d' : '#142046';
      P[n].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], n === 1 ? 17 : 12, 0, 7); x.fill(); });
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    }
    const FACE_VALUES = [3, 4, 1, 6, 2, 5]; // +x,-x,+y,-y,+z,-z
    const diceMats = FACE_VALUES.map(function (v) { return new T.MeshStandardMaterial({ map: diceFace(v), roughness: 0.35, metalness: 0.05 }); });
    const diceGeo = new T.BoxGeometry(1.5, 1.5, 1.5, 1, 1, 1);
    const dice = [new T.Mesh(diceGeo, diceMats), new T.Mesh(diceGeo, diceMats)];
    dice.forEach(function (d) { d.castShadow = true; d.visible = false; scene.add(d); });
    function faceUpQuat(v, yaw) {
      const e = { 1: [0, 0, 0], 6: [Math.PI, 0, 0], 2: [-Math.PI / 2, 0, 0], 5: [Math.PI / 2, 0, 0], 3: [0, 0, Math.PI / 2], 4: [0, 0, -Math.PI / 2] }[v] || [0, 0, 0];
      const qf = new T.Quaternion().setFromEuler(new T.Euler(e[0], e[1], e[2]));
      const qy = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw);
      return qy.multiply(qf);
    }
    const bigNum = sprite(labelTex('0', '#f5c542', '#2a1c00').tex, 1); bigNum.visible = false; scene.add(bigNum);
    function setBigNum(text) { const lt = labelTex(text, '#f5c542', '#2a1c00'); if (bigNum.material.map) bigNum.material.map.dispose(); bigNum.material.map = lt.tex; bigNum.material.needsUpdate = true; bigNum.scale.set(lt.aspect * 1.4, 1.4, 1); }

    // ---------- bursts ----------
    const PMAX = 260, pPos = new Float32Array(PMAX * 3), pCol = new Float32Array(PMAX * 3), pVel = new Float32Array(PMAX * 3), pLife = new Float32Array(PMAX), pAge = new Float32Array(PMAX), pBase = new Float32Array(PMAX * 3);
    for (let i = 0; i < PMAX; i++) { pPos[i * 3 + 1] = -999; pAge[i] = 1; pLife[i] = 1; }
    const pGeo = new T.BufferGeometry(); pGeo.setAttribute('position', new T.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new T.BufferAttribute(pCol, 3));
    const pPts = new T.Points(pGeo, new T.PointsMaterial({ size: 1.1, map: glowTex('rgba(255,255,255,1)'), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    pPts.frustumCulled = false; scene.add(pPts);
    let pNext = 0, pLive = 0;
    function burst(x, z, color, count, power, y) {
      const n = count || 36, c = new T.Color(); c.setStyle(String(color).replace(/rgba\(([^,]+),([^,]+),([^,]+),[^)]+\)/, 'rgb($1,$2,$3)'));
      for (let k = 0; k < n; k++) {
        const i = pNext; pNext = (pNext + 1) % PMAX;
        const a = Math.random() * Math.PI * 2, up = 4 + Math.random() * 6 * (power || 1), out = 2 + Math.random() * 5 * (power || 1);
        pPos[i * 3] = x; pPos[i * 3 + 1] = y || 1.2; pPos[i * 3 + 2] = z;
        pVel[i * 3] = Math.cos(a) * out; pVel[i * 3 + 1] = up; pVel[i * 3 + 2] = Math.sin(a) * out;
        pBase[i * 3] = c.r; pBase[i * 3 + 1] = c.g; pBase[i * 3 + 2] = c.b; pAge[i] = 0; pLife[i] = 1.4 + Math.random() * 0.6;
      }
      pLive = 2.2;
    }
    function burst2(tile, color, count, power) { burst(tile.x, tile.z, color, count, power, (tile.y || 0) + 1.2); }
    const floatTexts = [];
    function floatText(text, x, z, bg) {
      let fy = 3.5; for (let i = 0; i < tiles.length; i++) if (Math.abs(tiles[i].x - x) < 0.01 && Math.abs(tiles[i].z - z) < 0.01) { fy += tiles[i].y; break; }
      const lt = labelTex(text, bg || '#142046', '#fff'); const s = sprite(lt.tex, 1); s.scale.set(lt.aspect * 1.1, 1.1, 1); s.position.set(x, fy, z); scene.add(s);
      floatTexts.push({ s: s, age: 0, life: 2.6 });
    }

    // ---------- camera rig ----------
    const camPos = new T.Vector3(0, 42, 44), camLook = new T.Vector3(0, 0, 0);
    const wantPos = new T.Vector3(), wantLook = new T.Vector3();
    let orbit = 0;

    // ---------- state ----------
    let state = null, active = true, raf = null, last = performance.now(), lastTurnKey = '', fpsAcc = 0, fpsFrames = 0, slowSecs = 0;
    const posCache = {};
    function pawnTarget(tid, tile, order, count) {
      const t = tiles[tile] || tiles[0];
      if (count <= 1) return { x: t.x, y: t.y, z: t.z };
      const a = order / count * Math.PI * 2 + Math.PI / 4, r = 0.95;
      return { x: t.x + Math.cos(a) * r, y: t.y, z: t.z + Math.sin(a) * r };
    }

    let stateAt = 0;
    function update(s) { state = s; stateAt = performance.now(); }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!active || !state) return;
      // adaptive quality
      fpsAcc += dt; fpsFrames++;
      if (fpsAcc >= 1) { const fps = fpsFrames / fpsAcc; fpsAcc = 0; fpsFrames = 0; slowSecs = fps < 40 ? slowSecs + 1 : 0; if (slowSecs >= 2 && quality > 0) { quality--; slowSecs = 0; applyQuality(); } api.fps = Math.round(fps); }
      const st = state, clock = st.clock + (st.paused ? 0 : Math.min(400, Math.max(0, performance.now() - stateAt))), tsec = now / 1000;
      // twinkle
      twinkles.forEach(function (tw) { tw.m.rotation.y += dt * 1.2; });
      for (let i = 0; i < anims.length; i++) anims[i](dt, tsec);
      { const a = bulbCol.array, nb = bulbs.phase.length; for (let i = 0; i < nb; i++) { const f = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(tsec * bulbs.speed[i] + bulbs.phase[i])); a[i * 3] = bulbs.base[i * 3] * f; a[i * 3 + 1] = bulbs.base[i * 3 + 1] * f; a[i * 3 + 2] = bulbs.base[i * 3 + 2] * f; } bulbCol.needsUpdate = true; }
      // snow
      const p = snowGeo.attributes.position.array, blizz = st.blizzard ? 2.6 : 1;
      for (let i = 0; i < SNOW; i++) { p[i * 3 + 1] -= snowVel[i] * dt * blizz; p[i * 3] += Math.sin(tsec + i) * dt * 0.4 + (blizz > 1 ? dt * 6 : 0); if (p[i * 3 + 1] < -1) { p[i * 3 + 1] = 42; p[i * 3] = (Math.random() - 0.5) * 110; } if (p[i * 3] > 55) p[i * 3] = -55; }
      snowGeo.attributes.position.needsUpdate = true;
      snowMat.size = blizz > 1 ? 0.5 : 0.35;
      // tiles bounce
      tiles.forEach(function (t) { if (t.bump > 0) { t.bump = Math.max(0, t.bump - dt * 2.5); t.group.position.y = Math.sin(t.bump * Math.PI) * 0.6; t.group.scale.setScalar(1 + Math.sin(t.bump * Math.PI) * 0.25); } });
      // star
      if (st.star !== starIdx) { starFrom = tiles[starIdx] ? { x: tiles[starIdx].x, y: tiles[starIdx].y, z: tiles[starIdx].z } : null; starIdx = st.star; starFlyStart = now; }
      const sT = tiles[starIdx] || tiles[0];
      let sx = sT.x, sz = sT.z, sy = sT.y + 2.6 + Math.sin(tsec * 2) * 0.25;
      if (starFrom && now - starFlyStart < 1600) { const k = ease((now - starFlyStart) / 1600); sx = starFrom.x + (sT.x - starFrom.x) * k; sz = starFrom.z + (sT.z - starFrom.z) * k; sy += Math.sin(k * Math.PI) * 9; }
      star.position.set(sx, sy, sz); starMesh.rotation.y += dt * 1.6; starGlow.material.opacity = 0.65 + Math.sin(tsec * 3) * 0.2;
      // pawns
      const turn = st.turn;
      const teams = st.teams.filter(function (t) { return t.active; });
      const byTile = {};
      teams.forEach(function (t) { let tile = st.pos[t.id] || 0; if (turn && turn.team === t.id && (turn.sub === 'roll' || turn.sub === 'hype' || turn.sub === 'move')) tile = turn.from; (byTile[tile] = byTile[tile] || []).push(t.id); });
      let focus = null; moving = false;
      teams.forEach(function (t) {
        let fresh = false;
        if (!pawns[t.id]) { pawns[t.id] = makePawn(t); fresh = true; }
        const g = pawns[t.id];
        let tile = st.pos[t.id] || 0; if (turn && turn.team === t.id && (turn.sub === 'roll' || turn.sub === 'hype' || turn.sub === 'move')) tile = turn.from;
        const list = byTile[tile] || [t.id], tgt = pawnTarget(t.id, tile, list.indexOf(t.id), list.length);
        let x = tgt.x, z = tgt.z, y = tgt.y || 0, sq = 1;
        if (turn && turn.team === t.id && turn.sub === 'move' && turn.path && turn.path.length) {
          const el = clock - turn.moveStart, stepMs = st.stepMs || 380;
          const step = Math.floor(el / stepMs), frac = Math.max(0, Math.min(1, (el % stepMs) / stepMs));
          if (step < turn.path.length) {
            const fromTile = step === 0 ? turn.from : turn.path[step - 1], toTile = turn.path[step];
            const A = tiles[fromTile], B = tiles[toTile];
            x = A.x + (B.x - A.x) * frac; z = A.z + (B.z - A.z) * frac; y = A.y + (B.y - A.y) * frac + Math.sin(frac * Math.PI) * (1.6 + Math.abs(B.y - A.y) * 0.5);
            sq = frac > 0.85 ? 1 - (frac - 0.85) * 1.6 : 1;
            const key = t.id + ':' + step; if (posCache.lastStep !== key && frac > 0.9) { posCache.lastStep = key; B.bump = 1; if (api.onStep) api.onStep(); }
          } else { const B = tiles[turn.path[turn.path.length - 1]]; x = B.x; z = B.z; y = B.y; }
        }
        const isActive = turn && turn.team === t.id;
        if (!(turn && turn.team === t.id && turn.sub === 'move')) {
          // ease toward resting spot (handles warps and swaps smoothly)
          const cur = g.position; if (!fresh) { x = cur.x + (x - cur.x) * Math.min(1, dt * 6); z = cur.z + (z - cur.z) * Math.min(1, dt * 6); }
          const cur2 = g.position; if (!fresh) y = (cur2.y - 0.28) + (y - (cur2.y - 0.28)) * Math.min(1, dt * 6);
          if (isActive) y += Math.abs(Math.sin(tsec * 4)) * 0.45;
          const inDuel = turn && (turn.sub === 'duel' || turn.sub === 'duelres') && turn.duel && (turn.duel.a === t.id || turn.duel.b === t.id);
          if (inDuel) { y = (tgt.y || 0) + Math.abs(Math.sin(tsec * 9 + t.id)) * 0.7; x += Math.sin(tsec * 21 + t.id) * 0.06; }
          if (turn && turn.sub === 'duelres' && turn.duelRes && turn.duelRes.win === t.id) y = (tgt.y || 0) + Math.abs(Math.sin(tsec * 6)) * 1.4;
          if (isActive && turn.sub === 'land' && turn.space === 'red') x += Math.sin(tsec * 40) * 0.08;
        }
        if (Math.abs(g.position.x - x) + Math.abs(g.position.y - y - 0.28) + Math.abs(g.position.z - z) > 0.002) moving = true;
        g.position.set(x, y + 0.28, z);
        g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
        g.rotation.y = Math.atan2(camPos.x - x, camPos.z - z) * 0.6 + (isActive && turn.sub === 'land' && (turn.star === 'bought' || turn.star === 'stolen') ? tsec * 7 : 0) + (turn && turn.sub === 'duelres' && turn.duelRes && turn.duelRes.win === t.id ? tsec * 5 : 0);
        g.userData.ring.material.opacity = isActive ? 0.85 : 0;
        g.userData.ring.scale.setScalar(1 + Math.sin(tsec * 5) * 0.08);
        if (isActive) focus = g.position;
      });
      Object.keys(pawns).forEach(function (id) { pawns[id].visible = teams.some(function (t) { return String(t.id) === id; }); });

      // dice + landing effects
      const tKey = turn ? turn.team + ':' + turn.sub + ':' + turn.startAt : '';
      if (tKey !== lastTurnKey) {
        if (turn && turn.sub === 'land') {
          const tile = tiles[st.pos[turn.team]] || tiles[0];
          const colHex = '#' + (SPACE_COL[tiles[turn.to] ? tiles[turn.to].type : 'blue'] || 0x2f6fd6).toString(16).padStart(6, '0');
          burst2(tile, colHex, 36, 1);
          if (turn.star === 'bought') { burst2(tile, 'rgba(255,210,70,1)', 80, 1.8); floatText('⭐ STAR!', tile.x, tile.z + 0,  '#c99a12'); }
          if (turn.star === 'stolen') { burst2(tile, 'rgba(180,140,255,1)', 80, 1.8); floatText('🦹 STAR STOLEN!', tile.x, tile.z, '#4a4c7a'); }
          if (turn.space === 'red') floatText('😈 Grinch!', tile.x, tile.z, '#d0263c');
        }
        if (turn && turn.sub === 'hype') { const tile = tiles[turn.from] || tiles[0]; floatText('📣 CHEER vs JINX 🧊', tile.x, tile.z, '#142046'); }
        if (turn && turn.sub === 'duel' && turn.duel) { const tile = tiles[st.pos[turn.team]] || tiles[0]; floatText('⚔️ SNOWBALL DUEL!', tile.x, tile.z, '#d0263c'); burst2(tile, 'rgba(255,255,255,1)', 50, 1.2); }
        if (turn && turn.sub === 'duelres' && turn.duelRes) { const wt = tiles[st.pos[turn.duelRes.win]] || tiles[0]; burst2(wt, 'rgba(255,210,70,1)', 70, 1.6); floatText('⚔️ ' + (st.teams.find(function (x) { return x.id === turn.duelRes.win; }) || {}).name + ' WINS!', wt.x, wt.z, '#c99a12'); }
        if (turn && turn.sub === 'move') diceLand = now;
        lastTurnKey = tKey;
      }
      dice.forEach(function (d) { d.visible = false; }); bigNum.visible = false;
      if (turn && focus && (turn.sub === 'roll' || turn.sub === 'hype' || turn.sub === 'move')) {
        const twoDice = turn.sub === 'move' && turn.dice2;
        const n = twoDice ? 2 : 1, showDice = !(turn.sub === 'move' && (turn.item === 'golden' || turn.item === 'warp'));
        for (let k = 0; k < n && showDice; k++) {
          const d = dice[k]; d.visible = true; moving = true;
          const off = n === 2 ? (k ? 1.1 : -1.1) : 0;
          d.position.set(focus.x + off, focus.y + 5.2 + Math.sin(tsec * 3 + k) * 0.15, focus.z);
          if (turn.sub === 'roll' || turn.sub === 'hype') { const sp = turn.sub === 'hype' ? 2.4 : 1; d.rotation.x += dt * 9 * sp; d.rotation.y += dt * 7 * sp; d.rotation.z += dt * 5 * sp; if (turn.sub === 'hype') d.position.y += Math.abs(Math.sin(tsec * 12)) * 0.5; }
          else {
            const v = twoDice ? turn.dice2[k] : turn.dice;
            const k2 = Math.min(1, (now - diceLand) / 550);
            const target = faceUpQuat(v, 0.6 + k * 0.4);
            if (k2 < 1) d.quaternion.slerp(target, Math.min(1, dt * 12)); else d.quaternion.copy(target);
            d.position.y -= (1 - ease(k2)) * -1.2;
          }
        }
        if (turn.sub === 'move' && now - diceLand > 500) { bigNum.visible = true; if (bigNum.userData.v !== turn.dice) { setBigNum(String(turn.dice)); bigNum.userData.v = turn.dice; } bigNum.position.set(focus.x, focus.y + 7.2, focus.z); }
      }

      // bursts
      if (pLive > 0) {
        pLive -= dt;
        for (let i = 0; i < PMAX; i++) {
          if (pAge[i] >= pLife[i]) { pPos[i * 3 + 1] = -999; continue; }
          pAge[i] += dt; pVel[i * 3 + 1] -= 12 * dt;
          pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
          const f = Math.max(0, 1 - pAge[i] / pLife[i]); pCol[i * 3] = pBase[i * 3] * f; pCol[i * 3 + 1] = pBase[i * 3 + 1] * f; pCol[i * 3 + 2] = pBase[i * 3 + 2] * f;
        }
        pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
      }
      for (let i = floatTexts.length - 1; i >= 0; i--) { const f = floatTexts[i]; f.age += dt; f.s.position.y += dt * 1.6; f.s.material.opacity = Math.max(0, 1 - f.age / f.life); if (f.age > f.life) { scene.remove(f.s); f.s.material.map.dispose(); f.s.material.dispose(); floatTexts.splice(i, 1); } }

      if (turn && turn.sub === 'duel' && turn.duel && pawns[turn.duel.a] && pawns[turn.duel.b] && Math.random() < dt * 6) {
        const A = pawns[Math.random() < 0.5 ? turn.duel.a : turn.duel.b].position; burst(A.x, A.z, 'rgba(255,255,255,1)', 6, 0.6, A.y + 1.6);
      }
      // camera: follow the active pawn during a turn; otherwise a slow orbit over the whole island
      orbit += dt * 0.06;
      if (focus && turn) {
        const toCentre = Math.atan2(-focus.x, -focus.z);
        const back = toCentre + Math.PI;
        // stand behind the pawn, looking past it toward the tree, high enough to see where it's heading
        wantPos.set(focus.x + Math.sin(back) * 11, 12.5 + focus.y * 0.8, focus.z + Math.cos(back) * 11);
        wantLook.set(focus.x * 0.8, 1.4 + focus.y * 0.6, focus.z * 0.8);
      } else {
        const a = Math.sin(orbit) * 0.35;
        wantPos.set(Math.sin(a) * 44, 42, Math.cos(a) * 44);
        wantLook.set(0, -2, 3);
      }
      const k = 1 - Math.pow(0.0025, dt);
      camPos.lerp(wantPos, k * 0.9); camLook.lerp(wantLook, k);
      camera.position.copy(camPos); camera.lookAt(camLook);
      if (renderer.shadowMap.enabled) { shadowT += dt; if (moving || shadowT > 0.5) { renderer.shadowMap.needsUpdate = true; shadowT = 0; } }
      renderer.render(scene, camera);
    }
    let diceLand = 0, shadowT = 1, moving = true;

    // weaker graphics: swap the physically-based materials for much cheaper Lambert ones (same colours)
    function cheapen() {
      if (cheap) return; cheap = true;
      const swapped = new Map();
      function conv(m) {
        if (!m || !m.isMeshStandardMaterial) return m;
        if (swapped.has(m)) return swapped.get(m);
        const n = new T.MeshLambertMaterial({ color: m.color, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, transparent: m.transparent, opacity: m.opacity, side: m.side, depthWrite: m.depthWrite });
        if (m.map) n.map = m.map;
        swapped.set(m, n); return n;
      }
      scene.traverse(function (o) { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material); });
      diceMats.forEach(function (m, i) { diceMats[i] = conv(m); });
      Object.keys(pawns).forEach(function () { /* already in scene */ });
      renderer.toneMapping = T.NoToneMapping;
    }
    function applyQuality() {
      if (quality < 2) cheapen();
      renderer.shadowMap.enabled = quality >= 2; renderer.shadowMap.needsUpdate = true;
      snowGeo.setDrawRange(0, quality >= 1 ? SNOW : Math.round(SNOW * 0.45));
      scene.traverse(function (o) { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(function (m) { m.needsUpdate = true; }); } });
      renderer.setPixelRatio(dprFor(quality));
      resize();
    }
    function resize() {
      const p = canvas.parentElement; if (!p) return;
      const w = Math.max(10, p.clientWidth), h = Math.max(10, p.clientHeight);
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1.4 ? 52 : 42; camera.updateProjectionMatrix();
    }
    const ro = root.ResizeObserver ? new root.ResizeObserver(resize) : null;

    const api = {
      canvas: canvas, fps: 0, onStep: null, _renderer: renderer, _scene: scene,
      attach: function (el) { el.appendChild(canvas); if (ro) { ro.disconnect(); ro.observe(el); } resize(); },
      setActive: function (on) { active = !!on; },
      update: update,
      resize: resize,
      quality: function () { return quality; },
      dispose: function () {
        cancelAnimationFrame(raf); if (ro) ro.disconnect();
        scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); }); } });
        renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) { /* ignore */ }
        canvas.remove();
      },
    };
    applyQuality();
    try { renderer.compile(scene, camera); } catch (e) { /* compiled lazily instead */ }
    raf = requestAnimationFrame(frame);
    return api;
  }

  root.Board3D = { supported: supported, create: create };
})(window);
