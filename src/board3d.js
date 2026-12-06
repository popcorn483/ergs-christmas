/* ===== BOARD3D: the big-screen 3D party board (three.js). Falls back to the 2D board if WebGL is unavailable. ===== */
(function (root) {
  'use strict';

  const THEMES = {
    island: { sky: 0x0b1838, fog: 0x13244f, ground: 0xeef4ff, edge: 0xc9d6ee, water: 0x123a6b, accent: 0x7fb3ff, decor: 'trees' },
    pole: { sky: 0x120d33, fog: 0x231a55, ground: 0xf4f0ff, edge: 0xd6cdf2, water: 0x2b1d63, accent: 0xb48cf5, decor: 'rail' },
    lough: { sky: 0x08223a, fog: 0x0f3552, ground: 0xe9f6f2, edge: 0xc2dcd4, water: 0x0d5a74, accent: 0x5fe3d4, decor: 'boats' },
    lair: { sky: 0x0d120b, fog: 0x1c2614, ground: 0xd9e4cc, edge: 0xaab894, water: 0x203a12, accent: 0x9bff5a, decor: 'grinch' },
  };
  const SPACE_COL = { start: 0xf5c542, blue: 0x2f6fd6, red: 0xd0263c, gift: 0x1f9d55, lucky: 0x7a46d1, sleigh: 0xe07a24, shop: 0x14a89a, swap: 0xe0479e, party: 0xff9f1c };
  const SPACE_EMOJI = { start: '🏫', blue: '❄️', red: '😈', gift: '🎁', lucky: '❓', sleigh: '🛷', shop: '🏪', swap: '🔀', party: '🎉' };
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
    let quality = 2; // 2 = shadows + hi-dpi, 1 = no shadows, 0 = low dpi too
    renderer.setPixelRatio(Math.min(root.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    const scene = new T.Scene();
    scene.background = new T.Color(theme.sky);
    scene.fog = new T.Fog(theme.fog, 45, 120);
    const camera = new T.PerspectiveCamera(42, 16 / 9, 0.5, 400);
    camera.position.set(0, 30, 34);

    // ---------- lights ----------
    scene.add(new T.HemisphereLight(0xdfe9ff, 0x2a3350, 1.15));
    const moon = new T.DirectionalLight(0xfff3dd, 2.1);
    moon.position.set(-18, 34, 16);
    moon.castShadow = true;
    moon.shadow.mapSize.set(1024, 1024);
    const sc = moon.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 90;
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
    function std(color, extra) { return new T.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.55, metalness: 0.05 }, extra || {})); }

    // ---------- world ----------
    const world = new T.Group(); scene.add(world);
    const water = new T.Mesh(new T.CircleGeometry(220, 64), std(theme.water, { roughness: 0.25, metalness: 0.3 }));
    water.rotation.x = -Math.PI / 2; water.position.y = -1.6; world.add(water);
    const island = new T.Mesh(new T.CylinderGeometry(30, 33, 1.6, 72, 1), [std(theme.edge, { roughness: 1 }), std(theme.ground, { roughness: 0.95 }), std(theme.edge)]);
    island.position.y = -0.8; island.receiveShadow = true; world.add(island);
    // gentle snow drifts
    const rnd = seeded(opts.seed || 7);
    for (let i = 0; i < 26; i++) {
      const a = rnd() * Math.PI * 2, r = 22 + rnd() * 7;
      const d = new T.Mesh(new T.SphereGeometry(1.5 + rnd() * 2.2, 16, 10), std(0xffffff, { roughness: 1 }));
      d.scale.y = 0.35; d.position.set(Math.cos(a) * r, -0.1, Math.sin(a) * r * 0.8); d.receiveShadow = true; world.add(d);
    }
    // night sky stars
    {
      const n = 600, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const th = rnd() * Math.PI * 2, ph = rnd() * 0.45 * Math.PI; const R = 180; pos[i * 3] = Math.cos(th) * Math.sin(ph) * R; pos[i * 3 + 1] = Math.cos(ph) * R * 0.6 + 20; pos[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * R; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
      world.add(new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: 0.8, fog: false })));
    }

    // ---------- tiles ----------
    const spaces = opts.spaces.slice();
    const tiles = [];
    const tileGeo = new T.CylinderGeometry(1.75, 1.9, 0.55, 40);
    const rimGeo = new T.TorusGeometry(1.75, 0.09, 8, 40);
    spaces.forEach(function (type, i) {
      const p = tileXZ(i), g = new T.Group();
      const col = SPACE_COL[type] || 0x888888;
      const base = new T.Mesh(tileGeo, std(col, { roughness: 0.35, metalness: 0.15, emissive: col, emissiveIntensity: 0.12 }));
      base.castShadow = true; base.receiveShadow = true; g.add(base);
      const rim = new T.Mesh(rimGeo, std(0xffffff, { roughness: 0.3, metalness: 0.4 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.28; g.add(rim);
      const icon = new T.Mesh(new T.PlaneGeometry(1.9, 1.9), new T.MeshBasicMaterial({ map: emojiTex(SPACE_EMOJI[type] || '❄️', 128), transparent: true, depthWrite: false }));
      icon.rotation.x = -Math.PI / 2; icon.position.y = 0.3; g.add(icon);
      g.position.set(p.x, 0, p.z);
      world.add(g);
      tiles.push({ group: g, base: base, type: type, x: p.x, z: p.z, bump: 0 });
    });
    // path stepping-stones between tiles
    for (let i = 0; i < spaces.length; i++) {
      const a = tileXZ(i), b = tileXZ((i + 1) % spaces.length);
      for (let k = 1; k <= 2; k++) {
        const t = k / 3, st = new T.Mesh(new T.CylinderGeometry(0.28, 0.32, 0.12, 12), std(0xffffff, { roughness: 0.6 }));
        st.position.set(a.x + (b.x - a.x) * t, 0.04, a.z + (b.z - a.z) * t); st.receiveShadow = true; world.add(st);
      }
    }
    // start banner
    {
      const s0 = tileXZ(0), lt = labelTex('🏫 ERGS — START', '#c99a12', '#2a1c00');
      const sp = sprite(lt.tex, 1); sp.scale.set(lt.aspect * 0.9, 0.9, 1); sp.position.set(s0.x, 3.3, s0.z - 1.2); world.add(sp);
    }

    // ---------- centrepiece: giant Christmas tree with twinkling lights + presents ----------
    const twinkles = [];
    function makeTree(scale, lights) {
      const g = new T.Group();
      const trunk = new T.Mesh(new T.CylinderGeometry(0.35 * scale, 0.45 * scale, 1.2 * scale, 10), std(0x6b3e1f, { roughness: 0.9 }));
      trunk.position.y = 0.6 * scale; trunk.castShadow = true; g.add(trunk);
      const green = std(0x1d7a3e, { roughness: 0.8 });
      [[2.6, 2.6, 1.6], [2.1, 2.2, 3.0], [1.5, 1.9, 4.2], [0.9, 1.5, 5.2]].forEach(function (l) {
        const c = new T.Mesh(new T.ConeGeometry(l[0] * scale, l[1] * scale, 14), green); c.position.y = l[2] * scale * 0.85; c.castShadow = true; g.add(c);
        const snowcap = new T.Mesh(new T.ConeGeometry(l[0] * scale * 0.55, l[1] * scale * 0.35, 14), std(0xffffff, { roughness: 1 }));
        snowcap.position.y = l[2] * scale * 0.85 + l[1] * scale * 0.33; g.add(snowcap);
      });
      if (lights) {
        const cols = [0xff4d5e, 0xf5c542, 0x4c8ff0, 0x2fbf71, 0xffffff];
        for (let i = 0; i < lights; i++) {
          const h = rnd(), y = (0.9 + h * 3.6) * scale, rad = (2.4 - h * 1.9) * scale * 0.92, a = rnd() * Math.PI * 2;
          const col = cols[i % cols.length];
          const b = new T.Mesh(new T.SphereGeometry(0.13 * scale, 8, 6), new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.6 }));
          b.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); g.add(b);
          twinkles.push({ m: b, p: rnd() * 6.28, s: 1.5 + rnd() * 3 });
        }
        const topStar = new T.Mesh(starGeo(0.55 * scale, 0.24 * scale, 0.18 * scale), new T.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xffb800, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.3 }));
        topStar.position.y = 5.75 * scale; g.add(topStar); twinkles.push({ m: topStar, p: 0, s: 1, spin: true });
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
    const bigTree = makeTree(1.25, 46); world.add(bigTree);
    const giftCols = [0xd7263d, 0x2463c9, 0x1f9d55, 0x9b51e0, 0xf2862e];
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2 + 0.3, r = 3.4 + rnd() * 0.8, s = 0.7 + rnd() * 0.6;
      const box = new T.Mesh(new T.BoxGeometry(s, s * 0.8, s), std(giftCols[i % 5], { roughness: 0.4 })); box.position.set(Math.cos(a) * r, s * 0.4, Math.sin(a) * r); box.rotation.y = rnd() * 3; box.castShadow = true; world.add(box);
      const rib = new T.Mesh(new T.BoxGeometry(s * 1.02, s * 0.82, s * 0.18), std(0xf5c542, { metalness: 0.5, roughness: 0.3 })); rib.position.copy(box.position); rib.rotation.y = box.rotation.y; world.add(rib);
    }
    // decor around the island (theme-flavoured)
    function snowman(x, z, s) {
      const g = new T.Group(), white = std(0xffffff, { roughness: 0.9 });
      [[0.9, 0.9], [0.65, 2.15], [0.45, 3.05]].forEach(function (b) { const m = new T.Mesh(new T.SphereGeometry(b[0] * s, 18, 14), white); m.position.y = b[1] * s; m.castShadow = true; g.add(m); });
      const nose = new T.Mesh(new T.ConeGeometry(0.09 * s, 0.45 * s, 8), std(0xff7a1a)); nose.rotation.x = Math.PI / 2; nose.position.set(0, 3.05 * s, 0.5 * s); g.add(nose);
      const hat = new T.Mesh(new T.CylinderGeometry(0.32 * s, 0.32 * s, 0.45 * s, 14), std(0x1b2340)); hat.position.y = 3.55 * s; g.add(hat);
      const scarf = new T.Mesh(new T.TorusGeometry(0.5 * s, 0.12 * s, 8, 18), std(0xd7263d)); scarf.rotation.x = Math.PI / 2; scarf.position.y = 2.65 * s; g.add(scarf);
      g.position.set(x, 0, z); g.lookAt(0, 0, 0); world.add(g); return g;
    }
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2 + rnd() * 0.2, r = 23 + rnd() * 4;
      const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.82;
      if ([[-17, -17], [21.5, -15], [22.5, 13.5], [-23, 11]].some(function (L) { return Math.hypot(L[0] - x, L[1] - z) < 6; })) continue;
      if (theme.decor === 'grinch' && i % 3 === 0) { const t = makeTree(0.55, 0); t.traverse(function (o) { if (o.material && o.material.color && o.material.color.getHex() === 0x1d7a3e) o.material = std(0x3a5a1a, { roughness: 0.9 }); }); t.position.set(x, 0, z); world.add(t); }
      else if (i % 4 === 1) snowman(x, z, 0.7);
      else { const t = makeTree(0.45 + rnd() * 0.25, 6); t.position.set(x, 0, z); world.add(t); }
    }
    if (theme.decor === 'rail') {
      const railMat = std(0x8a8fa8, { metalness: 0.7, roughness: 0.3 });
      for (let side = -1; side <= 1; side += 2) { const r = new T.Mesh(new T.TorusGeometry(26 + side * 0.6, 0.12, 6, 90), railMat); r.rotation.x = Math.PI / 2; r.scale.y = 0.82; r.position.y = 0.05; world.add(r); }
    }
    if (theme.decor === 'boats') {
      for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4, r = 40 + i * 4; const b = new T.Mesh(new T.CapsuleGeometry(0.8, 3, 4, 10), std(0x8b5a2b)); b.rotation.z = Math.PI / 2; b.scale.set(1, 1, 0.6); b.position.set(Math.cos(a) * r, -1.2, Math.sin(a) * r); world.add(b); }
    }

    // ---------- ERGS & Enniskillen landmarks ----------
    function signSprite(text, bg, fg, h, x, y, z) { const lt = labelTex(text, bg, fg); const sp = sprite(lt.tex, 1); sp.scale.set(lt.aspect * h, h, 1); sp.position.set(x, y, z); world.add(sp); return sp; }
    function windowsTex(cols, rows) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
      x.fillStyle = '#c9b79a'; x.fillRect(0, 0, 256, 128);
      x.strokeStyle = 'rgba(120,90,60,.25)'; for (let yy = 0; yy < 128; yy += 8) { x.beginPath(); x.moveTo(0, yy); x.lineTo(256, yy); x.stroke(); }
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const lit = Math.random() < 0.6; x.fillStyle = lit ? '#ffd877' : '#2b3550'; x.fillRect(10 + k * (236 / cols), 14 + r * (110 / rows), 236 / cols - 14, 110 / rows - 18); }
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    }
    // the school, beside START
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
      const s0 = tileXZ(0); g.position.set(s0.x - 6.5, 0, s0.z - 7.5); g.rotation.y = 0.35; world.add(g);
      signSprite('🏫 ENNISKILLEN ROYAL GRAMMAR SCHOOL', '#0e1f4d', '#f5c542', 0.75, g.position.x, 11.2, g.position.z);
    })();
    // Enniskillen Castle — the Watergate's twin turrets
    (function watergate() {
      const g = new T.Group(), stone = std(0xd8d2c4, { roughness: 0.95 }), roofM = std(0x47506a, { roughness: 0.7 });
      [-1.6, 1.6].forEach(function (dx) {
        const t = new T.Mesh(new T.CylinderGeometry(1.05, 1.15, 6, 18), stone); t.position.set(dx, 3, 0); t.castShadow = true; g.add(t);
        const cone = new T.Mesh(new T.ConeGeometry(1.25, 2.2, 18), roofM); cone.position.set(dx, 7.1, 0); g.add(cone);
        const cap = new T.Mesh(new T.ConeGeometry(0.75, 0.7, 18), std(0xffffff, { roughness: 1 })); cap.position.set(dx, 7.6, 0); g.add(cap);
        for (let w = 0; w < 2; w++) { const win = new T.Mesh(new T.BoxGeometry(0.28, 0.55, 0.1), new T.MeshStandardMaterial({ color: 0xffd877, emissive: 0xffb84a, emissiveIntensity: 0.9 })); win.position.set(dx, 2.6 + w * 1.8, 1.08); g.add(win); }
      });
      const wall = new T.Mesh(new T.BoxGeometry(3.2, 4.2, 1.6), stone); wall.position.y = 2.1; wall.castShadow = true; g.add(wall);
      const arch = new T.Mesh(new T.BoxGeometry(1.1, 1.6, 0.2), std(0x2b2b33)); arch.position.set(0, 0.8, 0.82); g.add(arch);
      g.position.set(21.5, 0, -15); g.rotation.y = -0.7; world.add(g);
      signSprite('🏰 Enniskillen Castle', '#47506a', '#fff', 0.6, 21.5, 9.6, -15);
    })();
    // Devenish round tower on its island in Lough Erne
    (function devenish() {
      const g = new T.Group();
      const isl = new T.Mesh(new T.CylinderGeometry(5, 6, 1.4, 28), [std(0xc9d6ee), std(0xf2f6ff, { roughness: 1 }), std(0xc9d6ee)]); isl.position.y = -1.2; g.add(isl);
      const tw = new T.Mesh(new T.CylinderGeometry(0.75, 0.95, 9, 16), std(0xbdb6a6, { roughness: 0.95 })); tw.position.y = 4; tw.castShadow = true; g.add(tw);
      const cone = new T.Mesh(new T.ConeGeometry(0.95, 1.8, 16), std(0x8f897c)); cone.position.y = 9.4; g.add(cone);
      g.position.set(-46, 0, 18); world.add(g);
      signSprite('Devenish Round Tower', '#2d4a6b', '#fff', 0.7, -46, 12, 18);
    })();
    // rugby posts and Cole's Monument
    (function posts() {
      const white = std(0xffffff, { roughness: 0.5 }), pad = std(0xd7263d);
      const g = new T.Group();
      [-1.6, 1.6].forEach(function (dx) { const p = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 7, 10), white); p.position.set(dx, 3.5, 0); p.castShadow = true; g.add(p); const pd = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 1.4, 12), pad); pd.position.set(dx, 0.7, 0); g.add(pd); });
      const bar = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 3.2, 10), white); bar.rotation.z = Math.PI / 2; bar.position.y = 2.8; g.add(bar);
      g.position.set(22.5, 0, 13.5); g.rotation.y = 0.9; world.add(g);
      const col = new T.Group(), stone2 = std(0xd6d0c0, { roughness: 0.9 });
      const base2 = new T.Mesh(new T.BoxGeometry(2.4, 1.4, 2.4), stone2); base2.position.y = 0.7; col.add(base2);
      const shaft = new T.Mesh(new T.CylinderGeometry(0.55, 0.7, 9, 16), stone2); shaft.position.y = 5.8; shaft.castShadow = true; col.add(shaft);
      const top = new T.Mesh(new T.CylinderGeometry(0.95, 0.95, 0.5, 16), stone2); top.position.y = 10.5; col.add(top);
      const statue = new T.Mesh(new T.CapsuleGeometry(0.32, 0.9, 4, 10), std(0x6f7d6a, { metalness: 0.4 })); statue.position.y = 11.4; col.add(statue);
      col.position.set(-23, 0, 11); world.add(col);
    })();

    // ---------- snow ----------
    const SNOW = 900;
    const snowPos = new Float32Array(SNOW * 3), snowVel = new Float32Array(SNOW);
    for (let i = 0; i < SNOW; i++) { snowPos[i * 3] = (rnd() - 0.5) * 90; snowPos[i * 3 + 1] = rnd() * 40; snowPos[i * 3 + 2] = (rnd() - 0.5) * 70; snowVel[i] = 1.2 + rnd() * 2.2; }
    const snowGeo = new T.BufferGeometry(); snowGeo.setAttribute('position', new T.BufferAttribute(snowPos, 3));
    const snowMat = new T.PointsMaterial({ color: 0xffffff, size: 0.35, map: glowTex('rgba(255,255,255,1)'), transparent: true, depthWrite: false, opacity: 0.9 });
    const snow = new T.Points(snowGeo, snowMat); scene.add(snow);

    // ---------- the Star ----------
    const star = new T.Group();
    const starMesh = new T.Mesh(starGeo(1.1, 0.48, 0.35), new T.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xffb800, emissiveIntensity: 0.9, metalness: 0.65, roughness: 0.25 }));
    starMesh.castShadow = true; star.add(starMesh);
    const starGlow = sprite(glowTex('rgba(255,200,60,0.9)'), 5.5, { blending: T.AdditiveBlending }); star.add(starGlow);
    const starLight = new T.PointLight(0xffc840, 25, 12, 2); starLight.position.y = 0.5; star.add(starLight);
    scene.add(star);
    let starIdx = opts.star || 0, starFrom = null, starFlyStart = 0;

    // ---------- team pawns ----------
    const pawnProfile = [[0, 0], [0.72, 0], [0.74, 0.12], [0.6, 0.22], [0.42, 0.34], [0.36, 0.7], [0.38, 1.05], [0.5, 1.18], [0.28, 1.3], [0, 1.32]].map(function (p) { return new T.Vector2(p[0], p[1]); });
    const pawnGeo = new T.LatheGeometry(pawnProfile, 28);
    const pawns = {};
    function makePawn(team) {
      const g = new T.Group(), col = new T.Color(team.color);
      const body = new T.Mesh(pawnGeo, std(col, { roughness: 0.28, metalness: 0.12, emissive: col, emissiveIntensity: 0.08 })); body.castShadow = true; g.add(body);
      const head = new T.Mesh(new T.SphereGeometry(0.42, 22, 16), std(0xfff4e6, { roughness: 0.5 })); head.position.y = 1.65; head.castShadow = true; g.add(head);
      const hat = new T.Mesh(new T.ConeGeometry(0.4, 0.85, 18), std(col, { roughness: 0.4 })); hat.position.set(0.05, 2.2, 0); hat.rotation.z = -0.25; g.add(hat);
      const bob = new T.Mesh(new T.SphereGeometry(0.13, 10, 8), std(0xffffff)); bob.position.set(0.26, 2.6, 0); g.add(bob);
      const brim = new T.Mesh(new T.TorusGeometry(0.4, 0.1, 8, 20), std(0xffffff, { roughness: 1 })); brim.rotation.x = Math.PI / 2; brim.position.y = 1.86; g.add(brim);
      const scarf = new T.Mesh(new T.TorusGeometry(0.33, 0.1, 8, 20), std(0xf5c542, { roughness: 0.4, metalness: 0.3 })); scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.26; g.add(scarf);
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
    function setBigNum(text) { const lt = labelTex(text, '#f5c542', '#2a1c00'); bigNum.material.map = lt.tex; bigNum.material.needsUpdate = true; bigNum.scale.set(lt.aspect * 1.4, 1.4, 1); }

    // ---------- bursts ----------
    const bursts = [];
    function burst(x, z, color, count, power) {
      const n = count || 36, tex = glowTex(color);
      for (let i = 0; i < n; i++) {
        const s = sprite(tex, 0.7 + Math.random() * 0.6, { blending: T.AdditiveBlending });
        s.position.set(x, 1.2, z); scene.add(s);
        const a = Math.random() * Math.PI * 2, up = 4 + Math.random() * 6 * (power || 1), out = 2 + Math.random() * 5 * (power || 1);
        bursts.push({ s: s, vx: Math.cos(a) * out, vy: up, vz: Math.sin(a) * out, life: 1.4 + Math.random() * 0.6, age: 0 });
      }
    }
    const floatTexts = [];
    function floatText(text, x, z, bg) {
      const lt = labelTex(text, bg || '#142046', '#fff'); const s = sprite(lt.tex, 1); s.scale.set(lt.aspect * 1.1, 1.1, 1); s.position.set(x, 3.5, z); scene.add(s);
      floatTexts.push({ s: s, age: 0, life: 2.6 });
    }

    // ---------- camera rig ----------
    const camPos = new T.Vector3(0, 30, 34), camLook = new T.Vector3(0, 0, 0);
    const wantPos = new T.Vector3(), wantLook = new T.Vector3();
    let orbit = 0;

    // ---------- state ----------
    let state = null, active = true, raf = null, last = performance.now(), lastTurnKey = '', fpsAcc = 0, fpsFrames = 0, slowSecs = 0;
    const posCache = {};
    function pawnTarget(tid, tile, order, count) {
      const t = tiles[tile] || tiles[0];
      if (count <= 1) return { x: t.x, z: t.z };
      const a = order / count * Math.PI * 2 + Math.PI / 4, r = 0.95;
      return { x: t.x + Math.cos(a) * r, z: t.z + Math.sin(a) * r };
    }

    function update(s) { state = s; }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!active || !state) return;
      // adaptive quality
      fpsAcc += dt; fpsFrames++;
      if (fpsAcc >= 1) { const fps = fpsFrames / fpsAcc; fpsAcc = 0; fpsFrames = 0; slowSecs = fps < 26 ? slowSecs + 1 : 0; if (slowSecs >= 3 && quality > 0) { quality--; slowSecs = 0; applyQuality(); } api.fps = Math.round(fps); }
      const st = state, clock = st.clock, tsec = now / 1000;
      // twinkle
      twinkles.forEach(function (tw) { if (tw.spin) tw.m.rotation.y += dt * 1.2; else tw.m.material.emissiveIntensity = 0.7 + Math.sin(tsec * tw.s + tw.p) * 0.9; });
      // snow
      const p = snowGeo.attributes.position.array, blizz = st.blizzard ? 2.6 : 1;
      for (let i = 0; i < SNOW; i++) { p[i * 3 + 1] -= snowVel[i] * dt * blizz; p[i * 3] += Math.sin(tsec + i) * dt * 0.4 + (blizz > 1 ? dt * 6 : 0); if (p[i * 3 + 1] < -1) { p[i * 3 + 1] = 38; p[i * 3] = (Math.random() - 0.5) * 90; } if (p[i * 3] > 45) p[i * 3] = -45; }
      snowGeo.attributes.position.needsUpdate = true;
      snowMat.size = blizz > 1 ? 0.5 : 0.35;
      // tiles bounce
      tiles.forEach(function (t) { if (t.bump > 0) { t.bump = Math.max(0, t.bump - dt * 2.5); t.group.position.y = Math.sin(t.bump * Math.PI) * 0.35; } });
      // star
      if (st.star !== starIdx) { starFrom = tiles[starIdx] ? { x: tiles[starIdx].x, z: tiles[starIdx].z } : null; starIdx = st.star; starFlyStart = now; }
      const sT = tiles[starIdx] || tiles[0];
      let sx = sT.x, sz = sT.z, sy = 2.6 + Math.sin(tsec * 2) * 0.25;
      if (starFrom && now - starFlyStart < 1600) { const k = ease((now - starFlyStart) / 1600); sx = starFrom.x + (sT.x - starFrom.x) * k; sz = starFrom.z + (sT.z - starFrom.z) * k; sy += Math.sin(k * Math.PI) * 9; }
      star.position.set(sx, sy, sz); starMesh.rotation.y += dt * 1.6; starGlow.material.opacity = 0.65 + Math.sin(tsec * 3) * 0.2;
      // pawns
      const turn = st.turn;
      const teams = st.teams.filter(function (t) { return t.active; });
      const byTile = {};
      teams.forEach(function (t) { let tile = st.pos[t.id] || 0; if (turn && turn.team === t.id && (turn.sub === 'roll' || turn.sub === 'move')) tile = turn.from; (byTile[tile] = byTile[tile] || []).push(t.id); });
      let focus = null;
      teams.forEach(function (t) {
        let fresh = false;
        if (!pawns[t.id]) { pawns[t.id] = makePawn(t); fresh = true; }
        const g = pawns[t.id];
        let tile = st.pos[t.id] || 0; if (turn && turn.team === t.id && (turn.sub === 'roll' || turn.sub === 'move')) tile = turn.from;
        const list = byTile[tile] || [t.id], tgt = pawnTarget(t.id, tile, list.indexOf(t.id), list.length);
        let x = tgt.x, z = tgt.z, y = 0, sq = 1;
        if (turn && turn.team === t.id && turn.sub === 'move' && turn.path && turn.path.length) {
          const el = clock - turn.moveStart, stepMs = st.stepMs || 380;
          const step = Math.floor(el / stepMs), frac = Math.max(0, Math.min(1, (el % stepMs) / stepMs));
          if (step < turn.path.length) {
            const fromTile = step === 0 ? turn.from : turn.path[step - 1], toTile = turn.path[step];
            const A = tiles[fromTile], B = tiles[toTile];
            x = A.x + (B.x - A.x) * frac; z = A.z + (B.z - A.z) * frac; y = Math.sin(frac * Math.PI) * 1.6;
            sq = frac > 0.85 ? 1 - (frac - 0.85) * 1.6 : 1;
            const key = t.id + ':' + step; if (posCache.lastStep !== key && frac > 0.9) { posCache.lastStep = key; B.bump = 1; if (api.onStep) api.onStep(); }
          } else { const B = tiles[turn.path[turn.path.length - 1]]; x = B.x; z = B.z; }
        }
        const isActive = turn && turn.team === t.id;
        if (!(turn && turn.team === t.id && turn.sub === 'move')) {
          // ease toward resting spot (handles warps and swaps smoothly)
          const cur = g.position; if (!fresh) { x = cur.x + (x - cur.x) * Math.min(1, dt * 6); z = cur.z + (z - cur.z) * Math.min(1, dt * 6); }
          if (isActive) y = Math.abs(Math.sin(tsec * 4)) * 0.45;
        }
        g.position.set(x, y + 0.28, z);
        g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
        g.rotation.y = Math.atan2(camPos.x - x, camPos.z - z) * 0.6;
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
          burst(tile.x, tile.z, colHex, 36, 1);
          if (turn.star === 'bought') { burst(tile.x, tile.z, 'rgba(255,210,70,1)', 80, 1.8); floatText('⭐ STAR!', tile.x, tile.z, '#c99a12'); }
        }
        if (turn && turn.sub === 'move') diceLand = now;
        lastTurnKey = tKey;
      }
      dice.forEach(function (d) { d.visible = false; }); bigNum.visible = false;
      if (turn && focus && (turn.sub === 'roll' || turn.sub === 'move')) {
        const twoDice = turn.sub === 'move' && turn.dice2;
        const n = twoDice ? 2 : 1, showDice = !(turn.sub === 'move' && (turn.item === 'golden' || turn.item === 'warp'));
        for (let k = 0; k < n && showDice; k++) {
          const d = dice[k]; d.visible = true;
          const off = n === 2 ? (k ? 1.1 : -1.1) : 0;
          d.position.set(focus.x + off, focus.y + 5.2 + Math.sin(tsec * 3 + k) * 0.15, focus.z);
          if (turn.sub === 'roll') { d.rotation.x += dt * 9; d.rotation.y += dt * 7; d.rotation.z += dt * 5; }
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
      for (let i = bursts.length - 1; i >= 0; i--) { const b = bursts[i]; b.age += dt; b.vy -= 12 * dt; b.s.position.x += b.vx * dt; b.s.position.y += b.vy * dt; b.s.position.z += b.vz * dt; b.s.material.opacity = Math.max(0, 1 - b.age / b.life); if (b.age > b.life) { scene.remove(b.s); b.s.material.dispose(); bursts.splice(i, 1); } }
      for (let i = floatTexts.length - 1; i >= 0; i--) { const f = floatTexts[i]; f.age += dt; f.s.position.y += dt * 1.6; f.s.material.opacity = Math.max(0, 1 - f.age / f.life); if (f.age > f.life) { scene.remove(f.s); floatTexts.splice(i, 1); } }

      // camera: follow the active pawn during a turn; otherwise a slow orbit over the whole island
      orbit += dt * 0.06;
      if (focus && turn) {
        const toCentre = Math.atan2(-focus.x, -focus.z);
        const back = toCentre + Math.PI;
        // stand behind the pawn, looking past it toward the tree, high enough to see where it's heading
        wantPos.set(focus.x + Math.sin(back) * 10.5, 12.5, focus.z + Math.cos(back) * 10.5);
        wantLook.set(focus.x * 0.82, 1.4, focus.z * 0.82);
      } else {
        const a = Math.sin(orbit) * 0.35;
        wantPos.set(Math.sin(a) * 34, 31, Math.cos(a) * 34);
        wantLook.set(0, -1, 2);
      }
      const k = 1 - Math.pow(0.0025, dt);
      camPos.lerp(wantPos, k * 0.9); camLook.lerp(wantLook, k);
      camera.position.copy(camPos); camera.lookAt(camLook);
      renderer.render(scene, camera);
    }
    let diceLand = 0;

    function applyQuality() {
      renderer.shadowMap.enabled = quality >= 2;
      scene.traverse(function (o) { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(function (m) { m.needsUpdate = true; }); } });
      renderer.setPixelRatio(quality >= 1 ? Math.min(root.devicePixelRatio || 1, 1.5) : 0.85);
      resize();
    }
    function resize() {
      const p = canvas.parentElement; if (!p) return;
      const w = Math.max(10, p.clientWidth), h = Math.max(10, p.clientHeight);
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1.4 ? 52 : 42; camera.updateProjectionMatrix();
    }
    const ro = root.ResizeObserver ? new root.ResizeObserver(resize) : null;

    const api = {
      canvas: canvas, fps: 0, onStep: null,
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
    raf = requestAnimationFrame(frame);
    return api;
  }

  root.Board3D = { supported: supported, create: create };
})(window);
