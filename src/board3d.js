/* ===== BOARD3D: the big-screen 3D party board (three.js). Falls back to the 2D board if WebGL is unavailable. ===== */
(function (root) {
  'use strict';

  const THEMES = {
    island: { sky: 0x0b1838, top: 0x030817, mid: 0x0d1d4a, hor: 0x3d4f8f, fog: 0x1a2a5c, ground: 0xf2f6ff, edge: 0x9fb2d6, water: 0x0e2f5e, accent: 0x7fb3ff, aur1: 0x2bffb0, aur2: 0x7a5cff, decor: 'trees' },
    pole: { sky: 0x120d33, top: 0x06031a, mid: 0x1c1250, hor: 0x5a3f9a, fog: 0x2a1d5e, ground: 0xf6f2ff, edge: 0xb3a3dc, water: 0x241a5a, accent: 0xb48cf5, aur1: 0xff6ad5, aur2: 0x5ce1ff, decor: 'rail' },
    lough: { sky: 0x08223a, top: 0x020b16, mid: 0x0a2a48, hor: 0x2f6f8f, fog: 0x123a55, ground: 0xeef8f5, edge: 0x95c2b6, water: 0x0b4a63, accent: 0x5fe3d4, aur1: 0x3dffcf, aur2: 0x3d8bff, decor: 'boats' },
    lair: { sky: 0x0d120b, top: 0x030502, mid: 0x111d0c, hor: 0x3a5a22, fog: 0x1c2a14, ground: 0xe2ebd5, edge: 0x8a9c74, water: 0x1c3510, accent: 0x9bff5a, aur1: 0x9bff5a, aur2: 0xff3d6e, decor: 'grinch' },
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
    const theme = Object.assign({}, THEMES[opts.boardId] || THEMES.island);
    // ---- seasons: the same map dressed for each part of the school year ----
    const LOOKS = {
      christmas: { snow: true, night: true, lights: true, tree: 'pine', centre: 'xmas', props: 'gifts', figure: 'snowman', posts: 'canes', lake: 'ice', fall: 'snow', glitter: 'snow', snowLine: 0.6, wreath: true },
      winter: { snow: true, night: true, lights: false, tree: 'pine', centre: 'pine', props: 'ice', figure: 'snowman', posts: 'ice', lake: 'ice', fall: 'snow', glitter: 'snow', snowLine: 0.55, sky: [0x020a18, 0x0c2248, 0x3d6a9a], aur: [0x6affd8, 0x6a9cff], workshop: ['#5a7fa8', 0xe6f2ff], ground: 0xdfe8f8 },
      spring: { snow: false, day: 'dawn', lights: false, tree: 'blossom', centre: 'blossom', props: 'eggs', figure: 'bunny', posts: 'flowers', lake: 'water', fall: 'petals', glitter: 'none', snowLine: 0.82, sky: [0x5f8fd6, 0xa9c8f0, 0xffd6c2], grass: ['#79c257', '#9ad46d', '#5ea844'], dots: ['#ffffff', '#ffe066', '#ff9ec7', '#c9a2ff'], water: 0x3f8fbf, edge: 0x7a6a4f, bush: 0x5aa846, workshop: ['#f2cf62', 0x9c4a2a] },
      summer: { snow: false, day: 'noon', lights: false, tree: 'round', centre: 'round', props: 'beach', figure: 'umbrella', posts: 'flags', lake: 'water', fall: 'pollen', glitter: 'none', snowLine: 1.3, sky: [0x2f74d0, 0x6fb0ee, 0xcfeaff], grass: ['#6dbf4b', '#86cf5e', '#58a83c'], dots: ['#ffe066', '#ffffff', '#ff7a7a'], water: 0x1f8fc9, edge: 0xc8b07a, bush: 0x4f9e3a, workshop: ['#f4a6c6', 0x3a8fd6] },
      autumn: { snow: false, day: 'golden', lights: false, tree: 'autumn', centre: 'autumn', props: 'pumpkins', figure: 'scarecrow', posts: 'pumpkins', lake: 'water', fall: 'leaves', glitter: 'none', snowLine: 0.86, sky: [0x3b5b9a, 0xc99a7a, 0xffc078], grass: ['#9aa84a', '#b3b85a', '#7f9a3e'], dots: ['#e8792b', '#c9471f', '#f2b134'], water: 0x3a6f8a, edge: 0x6b5235, bush: 0xb8692a, workshop: ['#8b3a1e', 0x3a2a1a] },
      halloween: { snow: false, night: true, lights: true, lightCols: [0xff8a1f, 0x9b51e0, 0x6aff4a], tree: 'dead', centre: 'dead', props: 'pumpkins', figure: 'jack', posts: 'graves', lake: 'water', fall: 'spooky', glitter: 'fireflies', snowLine: 0.92, sky: [0x07020f, 0x1d0b33, 0x5a2a5a], aur: [0x6aff4a, 0xb44dff], grass: ['#3d4a2b', '#4a5634', '#2f3a22'], dots: ['#e8792b', '#6b3a1a', '#4a2a5a'], water: 0x1d2a3a, edge: 0x3a3226, bush: 0x2e3a22, moon: 0xffb347, workshop: ['#3a2a4a', 0x1a1424], ground: null },
    };
    const SEASON_ID = LOOKS[opts.season] ? opts.season : 'christmas';
    const LK = LOOKS[SEASON_ID];
    const DAY = !!LK.day;
    if (LK.sky) { theme.top = LK.sky[0]; theme.mid = LK.sky[1]; theme.hor = LK.sky[2]; theme.fog = LK.day ? LK.sky[2] : LK.sky[1]; }
    if (LK.aur) { theme.aur1 = LK.aur[0]; theme.aur2 = LK.aur[1]; }
    if (LK.water) theme.water = LK.water;
    if (LK.edge) theme.edge = LK.edge;
    const canvas = document.createElement('canvas');
    canvas.className = 'b3d-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    let renderer;
    try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); }
    catch (e) { return null; }
    let cheap = false;
    let quality = 2; // 2 = full post-processing + soft shadows, 1 = glow + vignette (no shadow map), 0 = plain and light
    // start lower on software / weak integrated graphics so the first seconds aren't choppy
    try {
      const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) quality = 0;
      else if (/intel.*(hd|uhd) graphics [0-9]{3}\b|intel.*hd graphics$|mali|adreno \(tm\) [3-5]|powervr/i.test(gpu)) quality = 1;
    } catch (e) { /* keep default */ }
    if (opts.quality !== undefined) quality = opts.quality;
    function dprFor(q) { const d = root.devicePixelRatio || 1; return q >= 2 ? Math.min(d, 1.25) : q === 1 ? Math.min(d, 1) : 0.75; }
    const AD = root.THREE_ADDONS || null;
    renderer.setPixelRatio(dprFor(quality));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = quality >= 2;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false; // re-rendered only when something that casts a shadow moves

    const scene = new T.Scene();
    scene.background = new T.Color(theme.top);
    scene.fog = new T.Fog(theme.fog, 75, 230);
    const camera = new T.PerspectiveCamera(40, 16 / 9, 0.5, 700);
    camera.position.set(0, 30, 34);

    // ---------- night sky: gradient, twinkling stars and a slow aurora ----------
    const SKY_VERT = 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; }';
    const SKY_FRAG = [
      'uniform vec3 cTop; uniform vec3 cMid; uniform vec3 cHor; uniform vec3 cA1; uniform vec3 cA2; uniform float uTime; uniform float uStars; uniform float uAur; varying vec3 vDir;',
      'float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
      'void main(){',
      '  vec3 d = normalize(vDir); float h = d.y;',
      '  vec3 col = mix(cHor, cMid, smoothstep(-0.02, 0.28, h)); col = mix(col, cTop, smoothstep(0.25, 0.85, h));',
      '  col += cHor * 0.35 * pow(max(0.0, 1.0 - abs(h) * 4.0), 3.0);',
      '  vec3 g = floor(d * 260.0); float r = hash(g); float tw = 0.55 + 0.45 * sin(uTime * (1.5 + r * 3.0) + r * 40.0);',
      '  float star = step(0.9965, r) * smoothstep(0.02, 0.2, h) * tw * uStars; col += vec3(star * 1.6);',
      '  float ang = atan(d.z, d.x);',
      '  float band = smoothstep(0.06, 0.2, h) * smoothstep(0.62, 0.3, h);',
      '  float wave = sin(ang * 3.0 + uTime * 0.08 + sin(ang * 7.0 - uTime * 0.13) * 0.9) * 0.5 + 0.5;',
      '  float curtain = 0.55 + 0.45 * sin(ang * 70.0 + sin(ang * 9.0 + uTime * 0.4) * 3.0);',
      '  float a = band * pow(wave, 2.2) * curtain;',
      '  col += mix(cA1, cA2, smoothstep(0.12, 0.5, h)) * a * 0.55 * uAur;',
      '  gl_FragColor = vec4(col, 1.0);',
      '  #include <tonemapping_fragment>',
      '  #include <colorspace_fragment>',
      '}'].join('\n');
    const skyUniforms = { cTop: { value: new T.Color(theme.top) }, cMid: { value: new T.Color(theme.mid) }, cHor: { value: new T.Color(theme.hor) }, cA1: { value: new T.Color(theme.aur1) }, cA2: { value: new T.Color(theme.aur2) }, uTime: { value: 0 }, uStars: { value: DAY ? 0 : 1 }, uAur: { value: DAY ? 0 : (SEASON_ID === 'christmas' || SEASON_ID === 'winter' || SEASON_ID === 'halloween' ? 1 : 0) } };
    const skyMat = new T.ShaderMaterial({ uniforms: skyUniforms, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: T.BackSide, depthWrite: false, fog: false });
    const sky = new T.Mesh(new T.SphereGeometry(500, 48, 24), skyMat); sky.userData.keep = true; scene.add(sky);
    // the moon
    const MOON_DIR = new T.Vector3(-0.42, 0.55, -0.72).normalize();
    (function () {
      const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
      const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(0.16, 'rgba(255,248,228,1)'); g.addColorStop(0.2, 'rgba(255,236,200,.55)'); g.addColorStop(0.45, 'rgba(180,200,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, 256, 256);
      x.fillStyle = 'rgba(200,190,170,.25)'; [[110, 118, 9], [140, 136, 6], [124, 146, 5], [138, 110, 4]].forEach(function (k) { x.beginPath(); x.arc(k[0], k[1], k[2], 0, 7); x.fill(); });
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
      const m = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, color: 0xffffff }));
      if (DAY) m.material.color.set(LK.day === 'golden' ? 0xffc27a : 0xfff2c8); else if (LK.moon) m.material.color.set(LK.moon);
      m.scale.set(DAY ? 170 : 130, DAY ? 170 : 130, 1); m.position.copy(MOON_DIR).multiplyScalar(420); m.userData.keep = true; scene.add(m);
    })();

    // ---------- lights: cool moonlight key, warm village fill, soft sky bounce ----------
    scene.add(DAY ? new T.HemisphereLight(0xd6ebff, 0x5a6a3a, 1.25) : new T.HemisphereLight(SEASON_ID === 'halloween' ? 0x9a7ac8 : 0x7e98e0, 0x161b30, SEASON_ID === 'halloween' ? 0.95 : 0.62));
    const moon = new T.DirectionalLight(DAY ? (LK.day === 'golden' ? 0xffcf96 : LK.day === 'dawn' ? 0xffe6d0 : 0xfff6e6) : (SEASON_ID === 'halloween' ? 0xffc48a : 0xc4d8ff), DAY ? 2.8 : 2.1);
    moon.position.set(-26, 50, 24);
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    const sc = moon.shadow.camera; sc.left = -46; sc.right = 46; sc.top = 36; sc.bottom = -36; sc.near = 1; sc.far = 140;
    moon.shadow.bias = -0.0008;
    scene.add(moon);
    const fill = new T.DirectionalLight(DAY ? 0xbfd8ff : 0xffb36b, DAY ? 0.45 : 0.55); fill.position.set(30, 12, 26); scene.add(fill);
    const rim = new T.DirectionalLight(theme.accent, 0.6); rim.position.set(20, 14, -34); scene.add(rim);

    // reflections: a small night environment (sky + moon + warm village glow) baked into an env map
    let envRT = null;
    try {
      const envScene = new T.Scene();
      envScene.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), new T.ShaderMaterial({ uniforms: skyUniforms, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG.replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', ''), side: T.BackSide })));
      const moonDisc = new T.Mesh(new T.SphereGeometry(4, 16, 8), new T.MeshBasicMaterial({ color: new T.Color(6, 6, 5.4) })); moonDisc.position.copy(MOON_DIR).multiplyScalar(40); envScene.add(moonDisc);
      [[0, 1.2, 1], [0.9, 0.6, 0.6], [-0.8, 0.8, 0.7], [2.2, 1, 0.5], [-2.4, 0.7, 0.5]].forEach(function (k) {
        const panel = new T.Mesh(new T.PlaneGeometry(18 * k[2], 5), new T.MeshBasicMaterial({ color: DAY ? new T.Color(1.4, 1.5, 1.6) : new T.Color(3.2, 1.9, 0.8), side: T.DoubleSide }));
        panel.position.set(Math.sin(k[0]) * 42, k[1] + 1, Math.cos(k[0]) * 42); panel.lookAt(0, 2, 0); envScene.add(panel);
      });
      const pm = new T.PMREMGenerator(renderer);
      envRT = pm.fromScene(envScene, 0.035); pm.dispose();
      scene.environment = envRT.texture; scene.environmentIntensity = DAY ? 0.8 : 0.5;
    } catch (e) { envRT = null; }

    // ---------- post-processing: glow (bloom), miniature-style focus blur, vignette and grade ----------
    const GRADE = {
      uniforms: { tDiffuse: { value: null }, uRes: { value: new T.Vector2(1, 1) }, uTilt: { value: 1 }, uFocus: { value: 0.52 }, uVig: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uTilt; uniform float uFocus; uniform float uVig; varying vec2 vUv;',
        'void main(){',
        '  vec4 c = texture2D(tDiffuse, vUv);',
        '  float amt = smoothstep(0.2, 0.62, abs(vUv.y - uFocus)) * uTilt;',
        '  if (amt > 0.01) {',
        '    vec2 px = amt * 2.6 / uRes; vec4 acc = c; float n = 1.0;',
        '    for (int i = 0; i < 12; i++) { float fi = float(i); float a = fi * 2.39996; float r = sqrt(fi + 0.5) / 3.5; acc += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r * px * 4.0); n += 1.0; }',
        '    c = acc / n;',
        '  }',
        '  float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));',
        '  c.rgb = mix(vec3(l), c.rgb, 1.1);',
        '  c.rgb = (c.rgb - 0.5) * 1.05 + 0.5;',
        '  c.rgb += vec3(-0.005, 0.004, 0.022) * (1.0 - l);',
        '  vec2 q = (vUv - 0.5) * vec2(1.0, 0.82); float v = smoothstep(0.92, 0.28, length(q));',
        '  c.rgb *= mix(1.0, mix(0.58, 1.0, v), uVig);',
        '  gl_FragColor = vec4(clamp(c.rgb, 0.0, 1.0), 1.0);',
        '}'].join('\n'),
    };
    let composer = null, bloomPass = null, gradePass = null, fxErr = '';
    function buildComposer() {
      if (!AD || composer) return;
      try {
        const rt = new T.WebGLRenderTarget(16, 16, { type: T.HalfFloatType, samples: renderer.capabilities.isWebGL2 ? 4 : 0 });
        composer = new AD.EffectComposer(renderer, rt);
        composer.addPass(new AD.RenderPass(scene, camera));
        bloomPass = new AD.UnrealBloomPass(new T.Vector2(256, 256), 0.62, 0.55, 0.86);
        composer.addPass(bloomPass);
        composer.addPass(new AD.OutputPass());
        gradePass = new AD.ShaderPass(GRADE);
        composer.addPass(gradePass);
      } catch (e) { composer = null; fxErr = String(e && e.message || e); }
    }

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
      const font = '800 76px "ERGS Display","Arial Black",sans-serif'; x.font = font;
      const w = Math.ceil(x.measureText(text).width) + 90, H2 = 132; c.width = w; c.height = H2;
      x.font = font;
      x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 14; x.shadowOffsetY = 6;
      const gr = x.createLinearGradient(0, 8, 0, H2 - 14); gr.addColorStop(0, shade(bg, 0.22)); gr.addColorStop(1, shade(bg, -0.18));
      x.fillStyle = gr; x.beginPath(); if (x.roundRect) x.roundRect(8, 8, w - 16, H2 - 22, 55); else x.rect(8, 8, w - 16, H2 - 22); x.fill();
      x.shadowColor = 'transparent';
      x.lineWidth = 6; x.strokeStyle = 'rgba(255,255,255,.9)'; x.stroke();
      x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); if (x.roundRect) x.roundRect(20, 14, w - 40, (H2 - 22) * 0.42, 40); else x.rect(20, 14, w - 40, 40); x.fill();
      x.fillStyle = fg || '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, H2 / 2 - 4);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return { tex: t, aspect: w / H2 };
    }
    function shade(css, k) { const c = new T.Color(); try { c.setStyle(css); } catch (e) { return css; } const t = k > 0 ? new T.Color(1, 1, 1) : new T.Color(0, 0, 0); c.lerp(t, Math.abs(k)); return '#' + c.getHexString(); }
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
    // rounded boxes everywhere for a softer, finished look
    function BoxG(w, h, d) { if (AD && AD.RoundedBoxGeometry && Math.min(w, h, d) > 0.3) return new AD.RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.12); return new T.BoxGeometry(w, h, d); }
    function phys(color, extra) { if (cheap) return std(color, extra); return new T.MeshPhysicalMaterial(Object.assign({ color: color, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 }, extra || {})); }
    const GOLD = function () { return std(0xf2c14e, { metalness: 1, roughness: 0.22 }); };
    function noiseCanvas(size, fn) { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); fn(x, size); return c; }
    function blobTex() {
      if (texCache.blob) return texCache.blob;
      const c = noiseCanvas(128, function (x) { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.45, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
      return (texCache.blob = new T.CanvasTexture(c));
    }
    function sparkTex() {
      if (texCache.spark) return texCache.spark;
      const c = noiseCanvas(128, function (x) {
        const g = x.createRadialGradient(64, 64, 0, 64, 64, 40); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
        x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,255,255,.9)';
        [[0, 1], [1, 0]].forEach(function (d) { const lg = x.createLinearGradient(64 - d[0] * 64, 64 - d[1] * 64, 64 + d[0] * 64, 64 + d[1] * 64); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,1)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = lg; if (d[0]) x.fillRect(0, 61, 128, 6); else x.fillRect(61, 0, 6, 128); });
      });
      return (texCache.spark = new T.CanvasTexture(c));
    }
    // soft contact shadow under a prop so it sits on the snow
    const blobMats = {};
    function blob(x, z, rx, rz, y, op) {
      const o = Math.round((op || 0.55) * 20) / 20;
      const m = blobMats[o] || (blobMats[o] = new T.MeshBasicMaterial({ map: blobTex(), color: 0x0a1030, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      const b = new T.Mesh(new T.PlaneGeometry(1, 1), m); b.rotation.x = -Math.PI / 2; b.scale.set(rx * 2, (rz || rx) * 2, 1); b.position.set(x, (y || 0) + 0.025, z); b.renderOrder = 1; world.add(b); return b;
    }
    // warm pool of light on the ground (lamps, windows, doors)
    const poolMats = {};
    function pool(x, z, r, color, y, op) {
      if (DAY) op = (op || 0.5) * (/255,1[0-9]{2},[0-9]+,1/.test(color) ? 0.25 : 0.7);
      const key = color + '|' + (op || 0.5);
      const m = poolMats[key] || (poolMats[key] = new T.MeshBasicMaterial({ map: glowTex(color), transparent: true, opacity: op || 0.5, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
      const b = new T.Mesh(new T.PlaneGeometry(1, 1), m); b.rotation.x = -Math.PI / 2; b.scale.set(r * 2, r * 2, 1); b.position.set(x, (y || 0) + 0.04, z); b.renderOrder = 2; world.add(b); return b;
    }
    // value noise for organic shapes
    function vnoise(rng) { const P = []; for (let i = 0; i < 256; i++) P.push(rng()); return function (x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; function h(a, b) { return P[((a * 57 + b * 131) % 256 + 256) % 256]; } const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v; }; }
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
    const ZONE_SIGN = { village: ['🏫 ERGS Village', '#0e1f4d', '#f5c542'], lake: ['⛸️ Lough Erne Ice', '#1d5a8a', '#fff'], peak: ['🏔️ Cuilcagh Peak', '#4a5068', '#fff'], workshop: ['🎅 Mr Glass\'s Workshop', '#b3122a', '#fff'], station: ['🚂 North Pole Station', '#5a2a8a', '#fff'], cave: ['😈 Mr Butler\'s Office', '#2d5a12', '#c8ff9a'] };
    const WORKSHOP_SIGN = { christmas: "🎅 Mr Glass's Workshop", winter: '🏔️ Snow Lodge', spring: '🐣 Easter Barn', summer: '🍦 Ice Cream Parlour', autumn: '🍎 Harvest Barn', halloween: '🏚️ Haunted House' }[SEASON_ID];
    ZONE_SIGN.workshop[0] = WORKSHOP_SIGN;
    if (!LK.snow) ZONE_SIGN.lake[0] = '⛵ Lough Erne';
    if (SEASON_ID !== 'christmas') ZONE_SIGN.station[0] = '🚂 Enniskillen Station';
    if (SEASON_ID !== 'christmas') ZONE_SIGN.cave[0] = { winter: "🧌 Troll's Cave", spring: "🦊 Fox's Den", summer: '⛈️ Storm Cave', autumn: '🌪️ Whirlwind Cave', halloween: "🧙 Witch's Cave" }[SEASON_ID];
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
    // rippling water with moonlight glints
    const waterNormal = (function () {
      const n = vnoise(seeded(99)), S2 = 256, hgt = new Float32Array(S2 * S2);
      for (let y = 0; y < S2; y++) for (let x = 0; x < S2; x++) { const u = x / S2 * 8, v = y / S2 * 8; hgt[y * S2 + x] = n(u, v) * 0.6 + n(u * 2.3 + 5, v * 2.3) * 0.3 + n(u * 5 + 9, v * 5) * 0.1; }
      const c = document.createElement('canvas'); c.width = c.height = S2; const x2 = c.getContext('2d'), img = x2.createImageData(S2, S2);
      for (let y = 0; y < S2; y++) for (let x = 0; x < S2; x++) { const hx = hgt[y * S2 + (x + 1) % S2] - hgt[y * S2 + (x - 1 + S2) % S2], hy = hgt[((y + 1) % S2) * S2 + x] - hgt[((y - 1 + S2) % S2) * S2 + x]; const i = (y * S2 + x) * 4; img.data[i] = 128 - hx * 300; img.data[i + 1] = 128 - hy * 300; img.data[i + 2] = 255; img.data[i + 3] = 255; }
      x2.putImageData(img, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(40, 40); return t;
    })();
    const waterMat = new T.MeshStandardMaterial({ color: theme.water, roughness: 0.08, metalness: 0.15, normalMap: waterNormal, normalScale: new T.Vector2(0.55, 0.55), envMapIntensity: 1.6 });
    const water = new T.Mesh(new T.CircleGeometry(320, 64), waterMat);
    water.rotation.x = -Math.PI / 2; water.position.y = -1.6; water.userData.keep = true; world.add(water);
    anims.push(function (dt, t) { waterNormal.offset.set(t * 0.006, t * 0.0045); });
    // snowy land with soft drifts and icy cliffs
    const snowTex = (function () {
      const c = noiseCanvas(512, function (x, S2) {
        const r = seeded(5);
        if (LK.snow) {
          x.fillStyle = '#ffffff'; x.fillRect(0, 0, S2, S2);
          for (let i = 0; i < 260; i++) { const px = r() * S2, py = r() * S2, rad = 20 + r() * 90; const g = x.createRadialGradient(px, py, 0, px, py, rad); const blue = r() < 0.6; g.addColorStop(0, blue ? 'rgba(196,214,245,.35)' : 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); }
        } else {
          // grass with lighter and darker patches, then flowers / fallen leaves
          x.fillStyle = LK.grass[0]; x.fillRect(0, 0, S2, S2);
          for (let i = 0; i < 300; i++) { const px = r() * S2, py = r() * S2, rad = 18 + r() * 80, g = x.createRadialGradient(px, py, 0, px, py, rad), cc = LK.grass[1 + (i % 2)]; g.addColorStop(0, cc); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = 0.45; x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); }
          x.globalAlpha = 1;
          for (let i = 0; i < 2600; i++) { x.strokeStyle = 'rgba(255,255,255,' + (0.04 + r() * 0.06) + ')'; const px = r() * S2, py = r() * S2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 3, py - 4 - r() * 4); x.stroke(); }
          for (let i = 0; i < 520; i++) { x.fillStyle = LK.dots[i % LK.dots.length]; const px = r() * S2, py = r() * S2, rr = 1.2 + r() * 2.2; x.beginPath(); if (LK.fall === 'leaves' || LK.fall === 'spooky') x.ellipse(px, py, rr * 1.6, rr * 0.9, r() * 3, 0, 6.28); else x.arc(px, py, rr, 0, 6.28); x.fill(); }
        }
      });
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(LK.snow ? 5 : 7, LK.snow ? 5 : 7); return t;
    })();
    const cliffGeo = new T.CylinderGeometry(1, 1.07, 2.2, 128, 6);
    (function () {
      const n = vnoise(seeded(13)), pos = cliffGeo.attributes.position, col = new Float32Array(pos.count * 3), cTop = new T.Color(LK.snow ? 0xffffff : LK.grass[2]), cRock = new T.Color(theme.edge), cDeep = new T.Color(0x2a3456);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), r = Math.hypot(x, z); if (r < 0.01) { col.set([1, 1, 1], i * 3); continue; }
        const a = Math.atan2(z, x), depth = (1.1 - y) / 2.2, k = 1 + (n(a * 6 + 10, y * 2) - 0.5) * 0.06 * (0.3 + depth) + (n(a * 20, y * 5) - 0.5) * 0.015;
        pos.setX(i, x * k); pos.setZ(i, z * k);
        const c = cTop.clone().lerp(cRock, Math.min(1, depth * 2.2)).lerp(cDeep, Math.max(0, depth - 0.45));
        col.set([c.r, c.g, c.b], i * 3);
      }
      cliffGeo.setAttribute('color', new T.BufferAttribute(col, 3)); cliffGeo.computeVertexNormals();
    })();
    const land = new T.Mesh(cliffGeo, [std(0xffffff, { roughness: 0.95, vertexColors: true }), std(LK.snow ? (LK.ground || 0xd9e3f6) : 0xffffff, { roughness: LK.snow ? 0.92 : 1, map: snowTex }), std(theme.edge)]);
    land.scale.set(41, 1, 31); land.position.y = -1.1; land.receiveShadow = true; world.add(land);
    // glittering snow (tiny twinkling sparkles across the land)
    (function () {
      if (LK.glitter === 'none') return;
      const fire = LK.glitter === 'fireflies';
      const n = fire ? 260 : 1400, pos = new Float32Array(n * 3), ph = new Float32Array(n), r = seeded(21);
      for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); pos[i * 3] = Math.cos(a) * d * 40; pos[i * 3 + 1] = fire ? 0.6 + r() * 3.2 : 0.06; pos[i * 3 + 2] = Math.sin(a) * d * 30; ph[i] = r() * 50; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('phase', new T.BufferAttribute(ph, 1));
      const m = new T.ShaderMaterial({ uniforms: { uTime: { value: 0 }, map: { value: sparkTex() } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
        vertexShader: 'attribute float phase; uniform float uTime; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float tw = pow(max(0.0, sin(uTime * 1.7 + phase)), 18.0); vA = tw; gl_PointSize = (2.0 + tw * 26.0) * (30.0 / -mv.z); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform sampler2D map; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(' + (fire ? 'vec3(0.75, 1.0, 0.35) * 2.2' : 'vec3(1.0, 0.98, 0.94) * 1.6') + ', t.a * (' + (fire ? '0.05 + vA * 1.2' : '0.15 + vA') + ')); }' });
      const pts = new T.Points(g, m); pts.userData.keep = true; pts.frustumCulled = false; world.add(pts);
      anims.push(function (dt, t) { m.uniforms.uTime.value = t; });
    })();
    for (let i = 0; i < 34; i++) {
      const a = rnd() * Math.PI * 2, d2 = new T.Mesh(new T.SphereGeometry(1.5 + rnd() * 2.4, 10, 6), std(LK.snow ? 0xffffff : LK.bush, { roughness: 1 }));
      d2.scale.y = 0.35; d2.position.set(Math.cos(a) * (38 + rnd() * 2), -0.1, Math.sin(a) * (28 + rnd() * 2)); d2.receiveShadow = true; world.add(d2);
    }

    // ---------- shared props ----------
    const twinkles = [];
    // the spaces' icons follow the season (currency, prize box, villain)
    const SE = Object.assign({}, SPACE_EMOJI);
    if (opts.icons) { if (opts.icons.coin) SE.blue = opts.icons.coin; if (opts.icons.box) SE.gift = opts.icons.box; if (opts.icons.villain) SE.red = opts.icons.villain; }
    const LCOLS = LK.lightCols || [0xff4d5e, 0xf5c542, 0x4c8ff0, 0x2fbf71, 0xffffff];
    function leafyTree(scale, cols, lights) {
      const g = new T.Group();
      const trunk = new T.Mesh(new T.CylinderGeometry(0.3 * scale, 0.5 * scale, 2.6 * scale, 10), std(0x6b3e1f, { roughness: 0.9 }));
      trunk.position.y = 1.3 * scale; trunk.castShadow = true; g.add(trunk);
      const blobs = [[0, 3.4, 0, 1.6], [1.0, 3.0, 0.4, 1.15], [-0.9, 3.1, -0.3, 1.2], [0.2, 4.2, -0.6, 1.1], [-0.3, 3.0, 0.95, 1.0], [0.6, 4.0, 0.8, 0.9]];
      blobs.forEach(function (b, i) { const m = new T.Mesh(new T.SphereGeometry(b[3] * scale, 16, 12), std(cols[i % cols.length], { roughness: 0.85 })); m.position.set(b[0] * scale, b[1] * scale, b[2] * scale); m.castShadow = true; g.add(m); });
      for (let i = 0; i < (lights || 0); i++) { const a = rnd() * 6.28, h = 2.6 + rnd() * 2.2; const b = new T.Object3D(); b.userData.bulb = { col: LCOLS[i % LCOLS.length] }; b.position.set(Math.cos(a) * 1.6 * scale, h * scale, Math.sin(a) * 1.6 * scale); g.add(b); }
      return g;
    }
    function deadTree(scale, lights) {
      const g = new T.Group(), bark = std(0x2b2230, { roughness: 1 });
      const trunk = new T.Mesh(new T.CylinderGeometry(0.22 * scale, 0.55 * scale, 4.4 * scale, 8), bark); trunk.position.y = 2.2 * scale; trunk.castShadow = true; g.add(trunk);
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * 6.28 + rnd(), len = (1.4 + rnd() * 1.2) * scale, br = new T.Mesh(new T.CylinderGeometry(0.05 * scale, 0.16 * scale, len, 6), bark);
        br.position.set(Math.cos(a) * len * 0.35, (2.4 + k * 0.35) * scale, Math.sin(a) * len * 0.35); br.rotation.z = Math.cos(a) * 0.9; br.rotation.x = -Math.sin(a) * 0.9; br.castShadow = true; g.add(br);
      }
      for (let i = 0; i < (lights || 0); i++) { const a = rnd() * 6.28, h = 2.4 + rnd() * 2.2; const b = new T.Object3D(); b.userData.bulb = { col: LCOLS[i % LCOLS.length] }; b.position.set(Math.cos(a) * 1.1 * scale, h * scale, Math.sin(a) * 1.1 * scale); g.add(b); }
      return g;
    }
    function seasonTree(scale, lights) {
      if (LK.tree === 'blossom') return leafyTree(scale, [0xffb7d5, 0xffd0e4, 0xfff0f6, 0xff9cc4], lights);
      if (LK.tree === 'round') return leafyTree(scale, [0x3f9a3a, 0x58b04a, 0x2f8a35], lights);
      if (LK.tree === 'autumn') return leafyTree(scale, [0xe8792b, 0xc9471f, 0xf2b134, 0xb8692a], lights);
      if (LK.tree === 'dead') return deadTree(scale, lights);
      return makeTree(scale, lights);
    }
    function makeTree(scale, lights, col) {
      const g = new T.Group();
      const trunk = new T.Mesh(new T.CylinderGeometry(0.35 * scale, 0.45 * scale, 1.2 * scale, 8), std(0x6b3e1f, { roughness: 0.9 }));
      trunk.position.y = 0.6 * scale; trunk.castShadow = true; g.add(trunk);
      const green = std(col || 0x17613a, { roughness: 0.75 });
      [[2.6, 2.6, 1.6], [2.1, 2.2, 3.0], [1.5, 1.9, 4.2], [0.9, 1.5, 5.2]].forEach(function (l) {
        const c = new T.Mesh(new T.ConeGeometry(l[0] * scale, l[1] * scale, 18), green); c.position.y = l[2] * scale * 0.85; c.castShadow = true; g.add(c);
        if (!LK.snow) return;
        const snowcap = new T.Mesh(new T.ConeGeometry(l[0] * scale * 0.62, l[1] * scale * 0.38, 18), std(0xffffff, { roughness: 0.9 }));
        snowcap.position.y = l[2] * scale * 0.85 + l[1] * scale * 0.33; g.add(snowcap);
      });
      if (lights) {
        const cols = LCOLS;
        for (let i = 0; i < lights; i++) {
          const h = rnd(), y = (0.9 + h * 3.6) * scale, rad = (2.4 - h * 1.9) * scale * 0.92, a = rnd() * Math.PI * 2;
          const b = new T.Object3D(); b.userData.bulb = { col: cols[i % cols.length] }; b.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); g.add(b);
        }
        const topStar = new T.Mesh(starGeo(0.55 * scale, 0.24 * scale, 0.18 * scale), new T.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xffb800, emissiveIntensity: 3, metalness: 0.6, roughness: 0.3 }));
        topStar.position.y = 5.75 * scale; if (LK.centre === 'xmas') g.add(topStar);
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
      const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
      const e = document.createElement('canvas'); e.width = 512; e.height = 256; const xe = e.getContext('2d'); xe.fillStyle = '#000'; xe.fillRect(0, 0, 512, 256);
      x.fillStyle = wall || '#c9b79a'; x.fillRect(0, 0, 512, 256);
      x.strokeStyle = 'rgba(80,60,40,.18)'; x.lineWidth = 2; for (let yy = 0; yy < 256; yy += 14) { x.beginPath(); x.moveTo(0, yy); x.lineTo(512, yy); x.stroke(); }
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
        const lit = rnd() < 0.75, wx = 20 + k * (472 / cols), wy = 28 + r * (220 / rows), ww = 472 / cols - 28, wh = 220 / rows - 36;
        x.fillStyle = '#f4efe6'; x.fillRect(wx - 5, wy - 5, ww + 10, wh + 10);
        const gw = x.createLinearGradient(0, wy, 0, wy + wh); gw.addColorStop(0, lit ? '#ffe9a8' : '#2b3550'); gw.addColorStop(1, lit ? '#ffb347' : '#1a2238');
        x.fillStyle = gw; x.fillRect(wx, wy, ww, wh); x.fillStyle = '#f4efe6'; x.fillRect(wx + ww / 2 - 2, wy, 4, wh); x.fillRect(wx, wy + wh / 2 - 2, ww, 4);
        if (lit) { xe.fillStyle = '#ffb64a'; xe.fillRect(wx, wy, ww, wh); }
      }
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
      const te = new T.CanvasTexture(e); te.colorSpace = T.SRGBColorSpace;
      t.userData = { emi: te }; return t;
    }
    function wallMat(tex, extra) { return new T.MeshStandardMaterial(Object.assign({ map: tex, roughness: 0.8, emissive: SEASON_ID === 'halloween' ? 0xd8ffb0 : 0xffffff, emissiveMap: tex.userData.emi, emissiveIntensity: DAY ? 0.35 : 1.6 }, extra || {})); }
    function stripeTex(a, b) {
      const key = 's' + a + b; if (texCache[key]) return texCache[key];
      const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
      x.fillStyle = a; x.fillRect(0, 0, 64, 64); x.fillStyle = b; for (let k = -64; k < 64; k += 16) { x.beginPath(); x.moveTo(k, 64); x.lineTo(k + 8, 64); x.lineTo(k + 72, 0); x.lineTo(k + 64, 0); x.fill(); }
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; texCache[key] = t; return t;
    }
    function face(g, x, z, tx, tz) { g.position.set(x, 0, z); g.rotation.y = Math.atan2(tx - x, tz - z); }
    // merge a moving prop's parts so it costs one draw call per material
    function bakeLocal(g) { g.updateMatrixWorld(true); const list = []; g.traverse(function (o) { if (o !== g && o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.userData.keep) list.push(o); }); bakeMeshes(list).forEach(function (m) { g.add(m); }); list.forEach(function (o) { if (o.parent) o.parent.remove(o); }); g.userData.keep = true; return g; }
    // a proper gable roof (ridge along x) with snow lying on both slopes and icicles on the eaves
    function gable(g, w, d, h, y, mat) {
      const sh = new T.Shape(); sh.moveTo(-d / 2 - 0.25, 0); sh.lineTo(d / 2 + 0.25, 0); sh.lineTo(0, h); sh.closePath();
      const geo = new T.ExtrudeGeometry(sh, { depth: w + 0.4, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2 });
      geo.translate(0, 0, -(w + 0.4) / 2); geo.rotateY(Math.PI / 2);
      const roof = new T.Mesh(geo, mat); roof.position.y = y; roof.castShadow = true; g.add(roof);
      const hyp = Math.hypot(d / 2 + 0.25, h), ang = Math.atan2(h, d / 2 + 0.25), snowM = std(0xf7faff, { roughness: 0.85 });
      if (LK.snow) [-1, 1].forEach(function (sd) {
        const slab = new T.Mesh(BoxG(w + 0.55, 0.22, hyp * 0.92), snowM); slab.position.set(0, y + h / 2 + 0.12, sd * (d / 4 + 0.12)); slab.rotation.x = sd * ang; g.add(slab);
        for (let k = 0; k < Math.floor(w * 1.5); k++) { const ic = new T.Mesh(new T.ConeGeometry(0.06, 0.28 + (k % 3) * 0.12, 6), std(0xdff1ff, { roughness: 0.1, metalness: 0.1 })); ic.rotation.x = Math.PI; ic.position.set(-w / 2 + 0.2 + k * (w - 0.4) / Math.max(1, Math.floor(w * 1.5) - 1), y - 0.12, sd * (d / 2 + 0.25)); g.add(ic); }
      });
      return roof;
    }
    function snowman(x, z, s) {
      const g = new T.Group(), white = std(0xffffff, { roughness: 0.9 });
      [[0.9, 0.9], [0.65, 2.15], [0.45, 3.05]].forEach(function (b) { const m = new T.Mesh(new T.SphereGeometry(b[0] * s, 12, 8), white); m.position.y = b[1] * s; m.castShadow = true; g.add(m); });
      const nose = new T.Mesh(new T.ConeGeometry(0.09 * s, 0.45 * s, 8), std(0xff7a1a)); nose.rotation.x = Math.PI / 2; nose.position.set(0, 3.05 * s, 0.5 * s); g.add(nose);
      const hat = new T.Mesh(new T.CylinderGeometry(0.32 * s, 0.32 * s, 0.45 * s, 12), std(0x1b2340)); hat.position.y = 3.55 * s; g.add(hat);
      const scarf = new T.Mesh(new T.TorusGeometry(0.5 * s, 0.12 * s, 6, 14), std(0xd7263d)); scarf.rotation.x = Math.PI / 2; scarf.position.y = 2.65 * s; g.add(scarf);
      face(g, x, z, 0, 0); world.add(g); blob(x, z, 1.1 * s * 1.3, 1.1 * s * 1.3, 0, 0.5); return g;
    }
    function seasonFigure(x, z, s) {
      if (LK.figure === 'snowman') return snowman(x, z, s);
      if (LK.figure === 'jack') return pumpkin(x, z, 1.4 * s + 0.4, 0, true);
      const g = new T.Group();
      if (LK.figure === 'bunny') {
        const w = std(0xfafafa, { roughness: 0.9 }), pink = std(0xffb7cf);
        const body = new T.Mesh(new T.SphereGeometry(0.8 * s, 16, 12), w); body.scale.y = 1.1; body.position.y = 0.85 * s; g.add(body);
        const head = new T.Mesh(new T.SphereGeometry(0.55 * s, 16, 12), w); head.position.y = 2.0 * s; g.add(head);
        [-0.2, 0.2].forEach(function (dx) { const ear = new T.Mesh(new T.CapsuleGeometry(0.13 * s, 0.75 * s, 4, 8), w); ear.position.set(dx * s, 2.75 * s, 0); ear.rotation.z = -dx * 0.6; g.add(ear); const inner = new T.Mesh(new T.CapsuleGeometry(0.06 * s, 0.6 * s, 4, 8), pink); inner.position.set(dx * s, 2.75 * s, 0.08 * s); inner.rotation.z = -dx * 0.6; g.add(inner); });
        const nose = new T.Mesh(new T.SphereGeometry(0.08 * s, 8, 6), pink); nose.position.set(0, 2.0 * s, 0.53 * s); g.add(nose);
      } else if (LK.figure === 'umbrella') {
        const pole = new T.Mesh(new T.CylinderGeometry(0.05 * s, 0.05 * s, 3.6 * s, 6), std(0xffffff)); pole.position.y = 1.8 * s; g.add(pole);
        const top = new T.Mesh(new T.ConeGeometry(1.8 * s, 0.7 * s, 12, 1, true), new T.MeshStandardMaterial({ map: stripeTex('#ff4d5e', '#ffffff'), side: T.DoubleSide, roughness: 0.6 })); top.position.y = 3.55 * s; g.add(top);
        const towel = new T.Mesh(new T.PlaneGeometry(1.2 * s, 2.2 * s), new T.MeshStandardMaterial({ map: stripeTex('#2f80ed', '#ffe066'), roughness: 0.9 })); towel.rotation.x = -Math.PI / 2; towel.position.set(0.9 * s, 0.03, 0.3 * s); g.add(towel);
      } else if (LK.figure === 'scarecrow') {
        const wood = std(0x7a5230), straw = std(0xe8c35a, { roughness: 1 });
        const pole = new T.Mesh(new T.CylinderGeometry(0.08 * s, 0.08 * s, 3.4 * s, 6), wood); pole.position.y = 1.7 * s; g.add(pole);
        const arm = new T.Mesh(new T.CylinderGeometry(0.06 * s, 0.06 * s, 2.4 * s, 6), wood); arm.rotation.z = Math.PI / 2; arm.position.y = 2.4 * s; g.add(arm);
        const shirt = new T.Mesh(BoxG(1.0 * s, 1.1 * s, 0.5 * s), std(0x2f6fb5)); shirt.position.y = 2.1 * s; g.add(shirt);
        const head = new T.Mesh(new T.SphereGeometry(0.4 * s, 12, 10), straw); head.position.y = 3.05 * s; g.add(head);
        const hat = new T.Mesh(new T.ConeGeometry(0.55 * s, 0.6 * s, 12), std(0x6b4a2a)); hat.position.y = 3.5 * s; g.add(hat);
        const bale = new T.Mesh(new T.CylinderGeometry(0.6 * s, 0.6 * s, 0.9 * s, 14), straw); bale.rotation.z = Math.PI / 2; bale.position.set(1.1 * s, 0.6 * s, 0.3 * s); g.add(bale);
      }
      g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
      face(g, x, z, 0, 0); world.add(g); blob(x, z, 1.3 * s, 1.3 * s, 0, 0.5); return g;
    }
    function house(x, z, w, col) {
      const g = new T.Group(), wall = wallMat(windowsTex(3, 2, col));
      const roofM = std([0x7a2f2a, 0x2f4a7a, 0x3b4252, 0x2d5a3a][Math.floor(rnd() * 4)], { roughness: 0.7 });
      const body = new T.Mesh(BoxG(w, 2.6, 2.6), wall); body.position.y = 1.3; body.castShadow = true; body.receiveShadow = true; g.add(body);
      gable(g, w, 2.6, 1.5, 2.6, roofM);
      const chim = new T.Mesh(BoxG(0.5, 1.1, 0.5), std(0x8a4a3a)); chim.position.set(w * 0.25, 3.7, -0.4); g.add(chim);
      const door = new T.Mesh(BoxG(0.7, 1.3, 0.08), std(0x5a2e12)); door.position.set(0, 0.65, 1.32); g.add(door);
      if (LK.wreath) { const wreath = new T.Mesh(new T.TorusGeometry(0.2, 0.07, 6, 12), std(0x1f7a3a)); wreath.position.set(0, 1.0, 1.38); g.add(wreath); }
      face(g, x, z, 0, 0); world.add(g); claim(x, z, w * 0.75);
      blob(x, z, w * 0.75, w * 0.75, 0, 0.5); const dx = -x / Math.hypot(x, z), dz = -z / Math.hypot(x, z); pool(x + dx * 2.2, z + dz * 2.2, 2.4, 'rgba(255,170,80,1)', 0, 0.45);
      return g;
    }

    // ---------- the spaces ----------
    const tiles = [];
    const tileGeo = new T.LatheGeometry([[0, -0.28], [1.86, -0.28], [1.95, -0.2], [1.95, 0.1], [1.86, 0.22], [1.6, 0.29], [0, 0.31]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 48);
    const rimGeo = new T.TorusGeometry(1.84, 0.11, 10, 56);
    const rimMat = GOLD(), tileMats = {};
    const rockM = std(0x8a90a3, { roughness: 1 }), woodM = std(0x8b5a2b, { roughness: 0.9 }), cobbleM = std(0xb7bccb, { roughness: 1 });
    spaces.forEach(function (type, i) {
      const p = pathAt(i), g = new T.Group(), zone = ZONES[zoneIdx(i)];
      const col = SPACE_COL[type] || 0x888888;
      const tm = tileMats[type] || (tileMats[type] = phys(col, { roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, emissive: col, emissiveIntensity: 0.18 }));
      const base = new T.Mesh(tileGeo, tm);
      base.receiveShadow = true; base.castShadow = true; base.position.set(p.x, p.y, p.z); world.add(base);
      const rim = new T.Mesh(rimGeo, rimMat); rim.rotation.x = Math.PI / 2; rim.position.set(p.x, p.y + 0.16, p.z); world.add(rim);
      pool(p.x, p.z, 3.4, '#' + new T.Color(col).getHexString(), p.y > 0.6 ? p.y - 0.3 : (zone === 'lake' ? 0.24 : 0), type === 'start' || type === 'shop' || type === 'party' ? 0.6 : 0.42);
      blob(p.x, p.z, 2.3, 2.3, p.y > 0.6 ? p.y - 0.31 : (zone === 'lake' ? 0.23 : 0), 0.45);
      // what the space stands on depends on the area
      if (p.y > 0.6) { const h = p.y; const pil = new T.Mesh(new T.CylinderGeometry(2.05, 2.6, h, 14), rockM); pil.position.set(p.x, h / 2 - 0.3, p.z); pil.castShadow = true; pil.receiveShadow = true; world.add(pil); const cap = new T.Mesh(new T.CylinderGeometry(2.15, 2.15, 0.22, 18), std(0xffffff, { roughness: 1 })); cap.position.set(p.x, h - 0.32, p.z); world.add(cap); }
      else if (zone === 'lake') { const pl = new T.Mesh(new T.CylinderGeometry(2.1, 2.1, 0.35, 12), woodM); pl.position.set(p.x, 0.05, p.z); world.add(pl); [0, 1, 2, 3].forEach(function (k) { const a = k * Math.PI / 2 + 0.4; const post = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.9, 6), woodM); post.position.set(p.x + Math.cos(a) * 1.9, -0.2, p.z + Math.sin(a) * 1.9); world.add(post); }); }
      else if (zone === 'village') { const cb = new T.Mesh(new T.CylinderGeometry(2.6, 2.6, 0.06, 20), cobbleM); cb.position.set(p.x, 0.02, p.z); cb.receiveShadow = true; world.add(cb); }
      const icon = new T.Mesh(new T.PlaneGeometry(2.0, 2.0), new T.MeshBasicMaterial({ map: emojiTex(SE[type] || '❄️', 256), transparent: true, depthWrite: false, color: new T.Color(1.15, 1.15, 1.15) }));
      icon.rotation.x = -Math.PI / 2; icon.position.y = 0.34; g.add(icon);
      g.position.set(p.x, p.y, p.z); g.userData.keep = true; world.add(g);
      tiles.push({ group: g, type: type, x: p.x, y: p.y, z: p.z, bump: 0 });
    });
    // connections: stepping stones, boardwalks over the ice, and stone steps up the mountain
    for (let i = 0; i < N; i++) {
      const lake = onLake(i) && onLake(i + 1), A = pathAt(i), B = pathAt(i + 1);
      if (lake) {
        const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, len = Math.hypot(B.x - A.x, B.z - A.z) - 3.4, ang = Math.atan2(B.x - A.x, B.z - A.z);
        if (len > 0.2) {
          const deck = new T.Mesh(BoxG(1.5, 0.16, len + 0.6), woodM); deck.position.set(mx, 0.2, mz); deck.rotation.y = ang; deck.receiveShadow = true; world.add(deck);
          [-0.8, 0.8].forEach(function (s) { const rail = new T.Mesh(BoxG(0.1, 0.1, len + 0.6), woodM); rail.position.set(mx + Math.cos(ang) * s, 0.75, mz - Math.sin(ang) * s); rail.rotation.y = ang; world.add(rail);
            [-0.5, 0, 0.5].forEach(function (f) { const post = new T.Mesh(BoxG(0.12, 0.6, 0.12), woodM); post.position.set(mx + Math.cos(ang) * s + Math.sin(ang) * f * len, 0.45, mz - Math.sin(ang) * s + Math.cos(ang) * f * len); world.add(post); }); });
        }
      } else {
        for (let k = 1; k <= 2; k++) {
          const q = pathAt(i + k / 3), up = q.y > 0.3;
          const st = new T.Mesh(new T.CylinderGeometry(up ? 0.6 : 0.3, up ? 0.7 : 0.34, up ? q.y + 0.12 : 0.12, up ? 8 : 12), up ? rockM : std(LK.snow ? 0xffffff : 0xc9c2b4, { roughness: 0.6 }));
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

    // ---------- seasonal props: presents / ice blocks / eggs / beach things / pumpkins ----------
    function pumpkin(x, z, s, y, glow) {
      const g = new T.Group(), om = glow ? std(0xff8a1f, { roughness: 0.6, emissive: 0xff6a00, emissiveIntensity: 0.55 }) : std(0xe8792b, { roughness: 0.6 });
      for (let k = 0; k < 6; k++) { const lobe = new T.Mesh(new T.SphereGeometry(0.5 * s, 14, 10), om); lobe.scale.set(0.62, 0.82, 1); lobe.rotation.y = k * Math.PI / 6; lobe.position.y = 0.4 * s; lobe.castShadow = true; g.add(lobe); }
      const stem = new T.Mesh(new T.CylinderGeometry(0.05 * s, 0.08 * s, 0.25 * s, 6), std(0x3f6a22)); stem.position.y = 0.85 * s; g.add(stem);
      if (glow) { const face = new T.Mesh(new T.CircleGeometry(0.22 * s, 3), new T.MeshBasicMaterial({ color: new T.Color(3, 1.8, 0.4) })); face.position.set(0, 0.45 * s, 0.5 * s); g.add(face); }
      g.position.set(x, y || 0, z); g.rotation.y = rnd() * 6; world.add(g);
      if (glow) pool(x, z, 1.8 * s + 0.6, 'rgba(255,140,40,1)', y || 0, 0.5);
      return g;
    }
    function seasonProp(x, z, s, y, i) {
      y = y || 0; blob(x, z, s, s, y, 0.45);
      if (LK.props === 'ice') { const b = new T.Mesh(BoxG(s, s * 0.8, s), phys(0xcfeaff, { roughness: 0.05, transmission: 0, clearcoat: 1, transparent: true, opacity: 0.78, envMapIntensity: 1.6 })); b.position.set(x, y + s * 0.4, z); b.rotation.y = rnd() * 3; world.add(b); return; }
      if (LK.props === 'eggs') { const e = new T.Mesh(new T.SphereGeometry(s * 0.42, 20, 16), phys([0xff9ec7, 0x9ad8ff, 0xffe066, 0xb8f28f, 0xc9a2ff][i % 5], { roughness: 0.3 })); e.scale.y = 1.32; e.position.set(x, y + s * 0.55, z); e.castShadow = true; world.add(e); const band = new T.Mesh(new T.TorusGeometry(s * 0.41, s * 0.05, 6, 24), std(0xffffff)); band.rotation.x = Math.PI / 2; band.position.set(x, y + s * 0.55, z); world.add(band); return; }
      if (LK.props === 'beach') { const ball = new T.Mesh(new T.SphereGeometry(s * 0.42, 20, 14), new T.MeshStandardMaterial({ map: stripeTex(['#ff4d5e', '#2f80ed', '#ffd23f'][i % 3], '#ffffff'), roughness: 0.35 })); ball.position.set(x, y + s * 0.42, z); ball.rotation.set(rnd(), rnd(), rnd()); ball.castShadow = true; world.add(ball); return; }
      if (LK.props === 'pumpkins') { pumpkin(x, z, s * 0.9, y, SEASON_ID === 'halloween'); return; }
      const box = new T.Mesh(BoxG(s, s * 0.8, s), phys(giftCols[i % 5], { roughness: 0.3 })); box.position.set(x, y + s * 0.4, z); box.rotation.y = rnd() * 3; box.castShadow = true; world.add(box);
      const rib = new T.Mesh(BoxG(s * 1.02, s * 0.82, s * 0.18), std(0xf5c542, { metalness: 0.5, roughness: 0.3 })); rib.position.copy(box.position); rib.rotation.y = box.rotation.y; world.add(rib);
    }
    function seasonPost(x, z, k) {
      if (LK.posts === 'canes') { const cane = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 2.4, 8), new T.MeshStandardMaterial({ map: stripeTex('#ffffff', '#d7263d'), roughness: 0.4 })); cane.position.set(x, 1.2, z); world.add(cane); const hook = new T.Mesh(new T.TorusGeometry(0.32, 0.14, 6, 12, Math.PI), std(0xd7263d)); hook.position.set(x + 0.32, 2.4, z); world.add(hook); return; }
      if (LK.posts === 'ice') { const c = new T.Mesh(new T.ConeGeometry(0.35, 2.2, 6), phys(0xcfeaff, { roughness: 0.05, transparent: true, opacity: 0.8 })); c.position.set(x, 1.1, z); world.add(c); return; }
      if (LK.posts === 'flowers') { for (let j = 0; j < 3; j++) { const dx = (j - 1) * 0.45; const st = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.9, 5), std(0x3f8a2a)); st.position.set(x + dx, 0.45, z); world.add(st); const fl = new T.Mesh(new T.SphereGeometry(0.2, 10, 8), std([0xff9ec7, 0xffe066, 0xffffff, 0xc9a2ff][(k + j) % 4], { emissive: 0x221111, emissiveIntensity: 0.2 })); fl.scale.y = 0.6; fl.position.set(x + dx, 0.95, z); world.add(fl); } return; }
      if (LK.posts === 'flags') { const pole = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.6, 6), std(0xffffff)); pole.position.set(x, 1.3, z); world.add(pole); const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(0.9, -0.3); sh.lineTo(0, -0.6); sh.closePath(); const f = new T.Mesh(new T.ShapeGeometry(sh), std([0xff4d5e, 0x2f80ed, 0xffd23f, 0x2fbf71][k % 4], { side: T.DoubleSide })); f.position.set(x, 2.55, z); world.add(f); return; }
      if (LK.posts === 'pumpkins') { pumpkin(x, z, 0.8, 0, SEASON_ID === 'halloween'); return; }
      if (LK.posts === 'graves') { const st = new T.Mesh(BoxG(0.9, 1.2, 0.3), std(0x7a7f8a, { roughness: 1 })); st.position.set(x, 0.5, z); st.rotation.y = rnd() - 0.5; st.rotation.z = (rnd() - 0.5) * 0.2; st.castShadow = true; world.add(st); blob(x, z, 0.8, 0.8, 0, 0.5); return; }
    }

    // ---------- centre: hill with the giant tree ----------
    const mound = new T.Mesh(new T.CylinderGeometry(4.5, 8, 1.4, 32), LK.snow ? std(0xf4f8ff, { roughness: 1 }) : std(0xffffff, { roughness: 1, map: snowTex })); mound.position.y = 0.5; mound.receiveShadow = true; world.add(mound); claim(0, 0, 8.5);
    const bigTree = LK.centre === 'xmas' ? makeTree(1.25, 70) : seasonTree(1.35, LK.lights ? 40 : 0); bigTree.position.y = 1.2; world.add(bigTree);
    blob(0, 0, 4.5, 4.5, 1.2, 0.6); pool(0, 0, 9, 'rgba(255,200,120,1)', 1.2, 0.35);
    const giftCols = [0xd7263d, 0x2463c9, 0x1f9d55, 0x9b51e0, 0xf2862e];
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2 + 0.3, r = 3.4 + rnd() * 0.8, s = 0.7 + rnd() * 0.6;
      seasonProp(Math.cos(a) * r, Math.sin(a) * r, s, 1.2, i);
    }

    // ---------- area builders ----------
    function buildVillage(c) {
      // the school, right beside START
      const s1 = pathAt(1.5), sp = outward({ x: s1.x, z: s1.z }, 1.42), s0 = pathAt(1);
      (function school() {
        const g = new T.Group(), wallM = wallMat(windowsTex(6, 2));
        const roofM = std(0x3b4252, { roughness: 0.7 });
        const main = new T.Mesh(BoxG(9, 4, 3.4), [wallM, wallM, roofM, roofM, wallM, wallM]); main.position.y = 2; main.castShadow = true; main.receiveShadow = true; g.add(main);
        gable(g, 9, 3.4, 1.9, 4.0, roofM);
        const tower = new T.Mesh(BoxG(2, 7.5, 2), [wallM, wallM, roofM, roofM, wallM, wallM]); tower.position.set(0, 3.75, 0.6); tower.castShadow = true; g.add(tower);
        const spire = new T.Mesh(new T.ConeGeometry(1.55, 2.6, 4), roofM); spire.position.set(0, 8.8, 0.6); spire.rotation.y = Math.PI / 4; g.add(spire);
        const clock = new T.Mesh(new T.CircleGeometry(0.62, 28), new T.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xffe8a0, emissiveIntensity: 0.6 })); clock.position.set(0, 6.3, 1.62); g.add(clock);
        const hand = new T.Mesh(BoxG(0.06, 0.45, 0.02), std(0x142046)); hand.position.set(0, 6.45, 1.64); g.add(hand);
        const door = new T.Mesh(BoxG(1.1, 1.8, 0.1), std(0x4a2a12)); door.position.set(0, 0.9, 1.75); g.add(door);
        face(g, sp.x, sp.z, s0.x, s0.z); world.add(g); claim(sp.x, sp.z, 6);
        blob(sp.x, sp.z, 6, 3.4, 0, 0.55); pool(sp.x + (s0.x - sp.x) * 0.35, sp.z + (s0.z - sp.z) * 0.35, 5, 'rgba(255,180,90,1)', 0, 0.5);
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
        const lamp = new T.Mesh(new T.SphereGeometry(0.26, 14, 10), new T.MeshStandardMaterial({ color: 0xfff2c4, emissive: 0xffc35a, emissiveIntensity: 4 })); lamp.position.set(o.x, 2.7, o.z); world.add(lamp);
        const hood = new T.Mesh(new T.ConeGeometry(0.36, 0.3, 12), std(0x1b2340, { metalness: 0.6, roughness: 0.4 })); hood.position.set(o.x, 2.98, o.z); world.add(hood);
        pool(o.x, o.z, 3.2, 'rgba(255,175,90,1)', 0, 0.55);
      }
      // Christmas market stalls
      const mk = outward(c, 0.58);
      for (let k = 0; k < 3; k++) {
        const a = k * 0.9 - 0.9, x = mk.x + Math.cos(a) * 3.2, z = mk.z + Math.sin(a) * 3.2;
        if (!free(x, z, 1.4)) continue;
        const g = new T.Group();
        const counter = new T.Mesh(BoxG(2.2, 1, 1.2), woodM); counter.position.y = 0.5; g.add(counter);
        [-1, 1].forEach(function (sx) { const pole = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 2.2, 6), woodM); pole.position.set(sx * 1.0, 1.1, 0.5); g.add(pole); });
        const awning = new T.Mesh(BoxG(2.6, 0.12, 1.7), new T.MeshStandardMaterial({ map: stripeTex(['#d7263d', '#1f9d55', '#2463c9'][k], '#ffffff'), roughness: 0.7 })); awning.position.set(0, 2.25, 0.2); awning.rotation.x = 0.2; g.add(awning);
        const goods = new T.Mesh(BoxG(1.8, 0.3, 0.8), std(giftCols[k + 1])); goods.position.y = 1.15; g.add(goods);
        face(g, x, z, c.x, c.z); world.add(g); claim(x, z, 1.5); blob(x, z, 1.6, 1.6, 0, 0.45); pool(x, z, 2.4, 'rgba(255,190,110,1)', 0, 0.4);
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
        for (let k = 0; k < 8; k++) { const sp2 = new T.Mesh(BoxG(0.08, 6.8, 0.08), rimM); sp2.rotation.z = k * Math.PI / 8; wheel.add(sp2); }
        bakeLocal(wheel);
        const hub = new T.Group(); hub.add(wheel); face(hub, fw.x, fw.z, 0, 0); hub.position.y = 6.2; world.add(hub); hub.userData.keep = true;
        const cab = new T.InstancedMesh(BoxG(0.8, 0.7, 0.9), std(0xffffff, { roughness: 0.5 }), 8);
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
      const iceTex = (function () { const c = noiseCanvas(512, function (x, S2) { x.fillStyle = '#ffffff'; x.fillRect(0, 0, S2, S2); const r = seeded(31); x.strokeStyle = 'rgba(160,200,240,.55)'; x.lineWidth = 1.5; for (let i = 0; i < 60; i++) { let px = r() * S2, py = r() * S2; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (r() - 0.5) * 70; py += (r() - 0.5) * 70; x.lineTo(px, py); } x.stroke(); } for (let i = 0; i < 40; i++) { const px = r() * S2, py = r() * S2, rad = 30 + r() * 80, g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, 'rgba(120,180,240,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); } }); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
      const ice = new T.Mesh(new T.CircleGeometry(1, 72), LK.lake !== 'ice' ? new T.MeshStandardMaterial({ color: theme.water, roughness: 0.06, metalness: 0.1, normalMap: waterNormal, normalScale: new T.Vector2(0.4, 0.4), envMapIntensity: 1.5 }) : phys(0xbfe0ff, { map: iceTex, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.8, emissive: 0x0a2a4a, emissiveIntensity: 0.2 }));
      ice.rotation.x = -Math.PI / 2; ice.scale.set(rad, rad * 0.8, 1); ice.position.set(c.x, 0.035, c.z); ice.receiveShadow = true; world.add(ice);
      const bank = new T.Mesh(new T.TorusGeometry(1, LK.snow ? 0.06 : 0.035, 6, 56), std(LK.snow ? 0xffffff : new T.Color(LK.grass[2]).multiplyScalar(0.8).getHex(), { roughness: 1 })); bank.rotation.x = Math.PI / 2; bank.scale.set(rad, rad * 0.8, 3); bank.position.set(c.x, 0.05, c.z); world.add(bank);
      claim(c.x, c.z, rad * 0.85);
      // skating penguins
      for (let k = 0; k < 3; k++) {
        const g = new T.Group();
        const body = new T.Mesh(new T.SphereGeometry(0.45, 12, 8), std(LK.lake === 'ice' ? 0x1b2340 : SEASON_ID === 'halloween' ? 0x222226 : 0xfafafa)); body.scale.y = 1.35; body.position.y = 0.6; g.add(body);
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
          for (let w = 0; w < 2; w++) { const win = new T.Mesh(BoxG(0.28, 0.55, 0.1), new T.MeshStandardMaterial({ color: 0xffd877, emissive: 0xffb84a, emissiveIntensity: 0.9 })); win.position.set(dx, 2.6 + w * 1.8, 1.08); g.add(win); }
        });
        const wall = new T.Mesh(BoxG(3.2, 4.2, 1.6), stone); wall.position.y = 2.1; wall.castShadow = true; g.add(wall);
        const arch = new T.Mesh(BoxG(1.1, 1.6, 0.2), std(0x2b2b33)); arch.position.set(0, 0.8, 0.82); g.add(arch);
        if (free(wg.x, wg.z, 2.5) || true) { face(g, wg.x, wg.z, c.x, c.z); world.add(g); claim(wg.x, wg.z, 3); blob(wg.x, wg.z, 3.6, 2.4, 0, 0.55); pool(wg.x, wg.z, 4.5, 'rgba(255,180,90,1)', 0, 0.4); signSprite('🏰 Enniskillen Castle', '#47506a', '#fff', 0.6, wg.x, 9.6, wg.z); }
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
        const geo = new T.ConeGeometry(m[3], m[2], 48, 20), pos = geo.attributes.position, nz = vnoise(seeded(Math.floor(x * 100 + z))), colA = new Float32Array(pos.count * 3);
        const cRock = new T.Color(0x3a4258), cRock2 = new T.Color(0x5b6380), cSnow = new T.Color(0xeef3ff);
        for (let i = 0; i < pos.count; i++) {
          const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i), hn = (py + m[2] / 2) / m[2], a = Math.atan2(pz, px);
          const k = 1 + (nz(a * 3 + 4, hn * 4) - 0.5) * 0.55 * (1 - hn * 0.6) + (nz(a * 9, hn * 9) - 0.5) * 0.18;
          pos.setX(i, px * k); pos.setZ(i, pz * k); pos.setY(i, py + (nz(a * 5, hn * 3) - 0.5) * m[2] * 0.06 * (1 - hn));
          const snowLine = LK.snowLine + (nz(a * 7 + 3, 2) - 0.5) * 0.28, c = cRock.clone().lerp(cRock2, nz(a * 11, hn * 6));
          if (hn > snowLine) c.lerp(cSnow, Math.min(1, (hn - snowLine) * 6));
          colA.set([c.r, c.g, c.b], i * 3);
        }
        geo.setAttribute('color', new T.BufferAttribute(colA, 3)); geo.computeVertexNormals();
        const rock = new T.Mesh(geo, std(0xffffff, { roughness: 0.92, vertexColors: true })); rock.position.set(x, m[2] / 2 - 0.3, z); rock.rotation.y = rnd() * 3; rock.castShadow = true; rock.receiveShadow = true; world.add(rock);
        blob(x, z, m[3] * 1.25, m[3] * 1.25, 0, 0.55);
        claim(x, z, m[3]);
      });
      // a log cabin and pines on the slopes
      const cb = outward(c, 0.7);
      if (free(cb.x, cb.z, 1.8)) {
        const g = new T.Group(); const body = new T.Mesh(BoxG(2.6, 1.8, 2.2), std(0x8b5a2b, { roughness: 1 })); body.position.y = 0.9; body.castShadow = true; g.add(body);
        gable(g, 2.6, 2.2, 1.2, 1.8, std(0x5a3418, { roughness: 0.9 }));
        const win = new T.Mesh(BoxG(0.5, 0.5, 0.08), new T.MeshStandardMaterial({ color: 0xffd877, emissive: 0xffb84a, emissiveIntensity: 1 })); win.position.set(0.6, 1.0, 1.12); g.add(win);
        face(g, cb.x, cb.z, 0, 0); world.add(g); claim(cb.x, cb.z, 2); blob(cb.x, cb.z, 2.2, 2.2, 0, 0.5); pool(cb.x, cb.z, 3, 'rgba(255,170,80,1)', 0, 0.45);
      }
      // Cole's Monument on the hill top
      const cm = outward(c, 0.48);
      if (free(cm.x, cm.z, 1.4)) {
        const col = new T.Group(), stone2 = std(0xd6d0c0, { roughness: 0.9 });
        const base2 = new T.Mesh(BoxG(2.2, 1.2, 2.2), stone2); base2.position.y = 0.6; col.add(base2);
        const shaft = new T.Mesh(new T.CylinderGeometry(0.5, 0.65, 8, 14), stone2); shaft.position.y = 5.1; shaft.castShadow = true; col.add(shaft);
        const top = new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 0.45, 14), stone2); top.position.y = 9.3; col.add(top);
        const statue = new T.Mesh(new T.CapsuleGeometry(0.3, 0.85, 4, 8), std(0x6f7d6a, { metalness: 0.4 })); statue.position.y = 10.1; col.add(statue);
        col.position.set(cm.x, 0, cm.z); world.add(col); claim(cm.x, cm.z, 1.6); blob(cm.x, cm.z, 1.8, 1.8, 0, 0.5);
        signSprite("Cole's Monument", '#4a5068', '#fff', 0.55, cm.x, 11.6, cm.z);
      }
    }
    function buildWorkshop(c, kind) {
      const wp = outward(c, 1.34);
      const g = new T.Group();
      if (kind === 'cave') {
        const dome = new T.Mesh(new T.SphereGeometry(5, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(0x3a3f2c, { roughness: 1 })); dome.scale.y = 0.95; dome.castShadow = true; g.add(dome);
        const mouth = new T.Mesh(new T.CircleGeometry(1.9, 20, 0, Math.PI), new T.MeshStandardMaterial({ color: 0x0b1a05, emissive: 0x5aff2a, emissiveIntensity: 0.7 })); mouth.position.set(0, 0.05, 4.85); g.add(mouth);
        const eyes = new T.Mesh(BoxG(1.6, 0.25, 0.1), new T.MeshStandardMaterial({ color: 0xff3030, emissive: 0xff2020, emissiveIntensity: 1.5 })); eyes.position.set(0, 1.2, 4.86); g.add(eyes);
      } else {
        const wallM = wallMat(windowsTex(5, 2, LK.workshop ? LK.workshop[0] : '#b3122a')), roofM = std(0xffffff, { roughness: 1 });
        const body = new T.Mesh(BoxG(8, 3.6, 4), [wallM, wallM, roofM, roofM, wallM, wallM]); body.position.y = 1.8; body.castShadow = true; body.receiveShadow = true; g.add(body);
        gable(g, 8, 4, 2.2, 3.6, std(LK.workshop ? LK.workshop[1] : 0x1f6a3a, { roughness: 0.6 }));
        const chim = new T.Mesh(BoxG(0.8, 2, 0.8), std(0x8a4a3a)); chim.position.set(2.5, 5, -0.6); g.add(chim);
        const door = new T.Mesh(BoxG(1.6, 2.2, 0.1), std(0xf5c542, { metalness: 0.4 })); door.position.set(0, 1.1, 2.03); g.add(door);
      }
      face(g, wp.x, wp.z, c.x, c.z); world.add(g); claim(wp.x, wp.z, 5.5);
      blob(wp.x, wp.z, 5.8, 4, 0, 0.55); pool(wp.x + (c.x - wp.x) * 0.3, wp.z + (c.z - wp.z) * 0.3, 5, kind === 'cave' ? 'rgba(90,255,60,1)' : 'rgba(255,170,80,1)', 0, 0.55);
      // candy canes or slime pools along the path
      for (let i = 3 * N / 4; i < N; i++) {
        const p = pathAt(i + 0.5), o = outward(p, 1.12);
        if (!free(o.x, o.z, 0.3)) continue;
        if (kind === 'cave') { const pool = new T.Mesh(new T.CircleGeometry(0.9, 16), new T.MeshStandardMaterial({ color: 0x2a8a10, emissive: 0x5aff2a, emissiveIntensity: 0.6 })); pool.rotation.x = -Math.PI / 2; pool.position.set(o.x, 0.04, o.z); world.add(pool); }
        else seasonPost(o.x, o.z, i);
      }
      // giant presents
      for (let k = 0; k < 4; k++) {
        const q = outward(c, 0.62 + rnd() * 0.25), x = q.x + (rnd() - 0.5) * 6, z = q.z + (rnd() - 0.5) * 6, s = 1 + rnd() * 0.9;
        if (!free(x, z, s)) continue;
        if (kind === 'cave') { blob(x, z, s, s, 0, 0.5); const box = new T.Mesh(BoxG(s, s, s), phys(0x3a5a1a, { roughness: 0.35 })); box.position.set(x, s / 2, z); box.rotation.y = rnd() * 3; box.castShadow = true; world.add(box); }
        else seasonProp(x, z, s * 1.2, 0, k);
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
            const body = new T.Mesh(BoxG(0.9, 0.7, 1.4), std(col, { roughness: 0.4 })); body.position.y = 0.55; body.castShadow = true; car.add(body);
            if (k === 0) { const boiler = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 1.1, 10), std(0x1b2340)); boiler.rotation.x = Math.PI / 2; boiler.position.set(0, 0.75, 0.5); car.add(boiler); const stack = new T.Mesh(new T.CylinderGeometry(0.15, 0.22, 0.6, 8), std(0x1b2340)); stack.position.set(0, 1.3, 0.8); car.add(stack); }
            else { const load = new T.Mesh(BoxG(0.6, 0.5, 0.6), std(giftCols[k % 5])); load.position.y = 1.1; car.add(load); }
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
      if (theme.decor === 'grinch' && made % 3 === 0) { const t = makeTree(0.55, 0, 0x3a5a1a); t.position.set(x, 0, z); world.add(t); blob(x, z, 1.7, 1.7, 0, 0.5); }
      else if (made % 5 === 1) seasonFigure(x, z, 0.6);
      else { const sc2 = 0.4 + rnd() * 0.3; const t = seasonTree(sc2, LK.lights && made % 4 === 0 ? 8 : 0); t.position.set(x, 0, z); t.rotation.y = rnd() * 3; world.add(t); blob(x, z, 3 * sc2 + 0.4, 3 * sc2 + 0.4, 0, 0.55); }
    }

    // ---------- bake all the static scenery into a handful of draw calls ----------
    const bulbs = { pos: [], base: [], phase: [], speed: [] };
    function matKey(m) {
      return [m.type, m.color ? m.color.getHex() : '', m.emissive ? m.emissive.getHex() : '', m.emissiveIntensity, m.roughness, m.metalness, m.map ? m.map.uuid : '', m.emissiveMap ? m.emissiveMap.uuid : '', m.normalMap ? m.normalMap.uuid : '', m.vertexColors, m.clearcoat, m.envMapIntensity, m.transparent, m.opacity, m.side, m.depthWrite, m.blending, m.polygonOffset].join('|');
    }
    // merge many meshes (by material) into a few; matrices are the meshes' world matrices
    function bakeMeshes(list) {
      const buckets = {}, out = [];
      list.forEach(function (o) { const key = matKey(o.material) + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0); (buckets[key] = buckets[key] || { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, list: [] }).list.push(o); });
      Object.keys(buckets).forEach(function (k) {
        const b = buckets[k], useUv = !!(b.mat.map || b.mat.emissiveMap || b.mat.normalMap), useCol = !!b.mat.vertexColors, parts = [];
        let count = 0;
        b.list.forEach(function (o) {
          if (!o.geometry.attributes.normal) return;
          const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
          g.applyMatrix4(o.matrixWorld);
          if (o.matrixWorld.determinant() < 0) {
            ['position', 'normal', 'uv', 'color'].forEach(function (n) { const at = g.attributes[n]; if (!at) return; const s2 = at.itemSize, arr = at.array; for (let i = 0; i < arr.length; i += s2 * 3) for (let j = 0; j < s2; j++) { const t = arr[i + s2 + j]; arr[i + s2 + j] = arr[i + 2 * s2 + j]; arr[i + 2 * s2 + j] = t; } });
          }
          parts.push(g); count += g.attributes.position.count;
        });
        if (!count) return;
        const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), uv = useUv ? new Float32Array(count * 2) : null, colr = useCol ? new Float32Array(count * 3).fill(1) : null;
        let off = 0;
        parts.forEach(function (g) { pos.set(g.attributes.position.array, off * 3); nor.set(g.attributes.normal.array, off * 3); if (uv && g.attributes.uv) uv.set(g.attributes.uv.array, off * 2); if (colr && g.attributes.color) colr.set(g.attributes.color.array, off * 3); off += g.attributes.position.count; g.dispose(); });
        const mg = new T.BufferGeometry();
        mg.setAttribute('position', new T.BufferAttribute(pos, 3)); mg.setAttribute('normal', new T.BufferAttribute(nor, 3)); if (uv) mg.setAttribute('uv', new T.BufferAttribute(uv, 2)); if (colr) mg.setAttribute('color', new T.BufferAttribute(colr, 3));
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
    const bulbPts = new T.Points(bulbGeo, new T.PointsMaterial({ size: 1.15, map: sparkTex(), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    scene.add(bulbPts);

    // ---------- snow ----------
    const SNOW = 1100;
    const snowPos = new Float32Array(SNOW * 3), snowVel = new Float32Array(SNOW);
    for (let i = 0; i < SNOW; i++) { snowPos[i * 3] = (rnd() - 0.5) * 110; snowPos[i * 3 + 1] = rnd() * 44; snowPos[i * 3 + 2] = (rnd() - 0.5) * 84; snowVel[i] = 1.2 + rnd() * 2.2; }
    const snowGeo = new T.BufferGeometry(); snowGeo.setAttribute('position', new T.BufferAttribute(snowPos, 3));
    const FALL = { snow: [0xffffff, 0.28, 1], petals: [0xffbcd8, 0.42, 0.45], leaves: [0xe8792b, 0.5, 0.5], spooky: [0xff8a1f, 0.5, 0.5], pollen: [0xfff2a8, 0.16, 0.12] }[LK.fall] || [0xffffff, 0.28, 1];
    const snowMat = new T.PointsMaterial({ color: FALL[0], size: FALL[1], map: LK.fall === 'snow' || LK.fall === 'pollen' ? glowTex('rgba(255,255,255,1)') : sparkTex(), transparent: true, depthWrite: false, opacity: 0.9 });
    for (let i = 0; i < SNOW; i++) snowVel[i] *= FALL[2];
    const snow = new T.Points(snowGeo, snowMat); scene.add(snow);
    if (LK.fall === 'pollen') snowGeo.setDrawRange(0, 260);

    // ---------- the Star ----------
    const star = new T.Group();
    const starMesh = new T.Mesh(starGeo(1.1, 0.48, 0.35), new T.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xffb000, emissiveIntensity: 2.2, metalness: 0.8, roughness: 0.2 }));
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
      const body = new T.Mesh(pawnGeo, phys(col, { roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, emissive: col, emissiveIntensity: 0.12 })); body.castShadow = true; g.add(body);
      const base = new T.Mesh(new T.CylinderGeometry(0.86, 0.92, 0.16, 40), GOLD()); base.position.y = 0.02; g.add(base);
      const head = new T.Mesh(new T.SphereGeometry(0.42, 28, 18), phys(0xfff1e2, { roughness: 0.45, clearcoat: 0.4 })); head.position.y = 1.65; head.castShadow = true; g.add(head);
      [-0.2, 0.2].forEach(function (dx) { const ch = new T.Mesh(new T.SphereGeometry(0.08, 10, 8), std(0xff8a9a, { roughness: 0.8 })); ch.position.set(dx * 1.2, 1.58, 0.34); ch.scale.z = 0.4; g.add(ch); });
      const hat = new T.Mesh(new T.ConeGeometry(0.4, 0.85, 28), phys(col, { roughness: 0.5, clearcoat: 0.3 })); hat.position.set(0.05, 2.2, 0); hat.rotation.z = -0.25; g.add(hat);
      const bob = new T.Mesh(new T.SphereGeometry(0.13, 10, 8), std(0xffffff)); bob.position.set(0.26, 2.6, 0); g.add(bob);
      const brim = new T.Mesh(new T.TorusGeometry(0.4, 0.1, 6, 16), std(0xffffff, { roughness: 1 })); brim.rotation.x = Math.PI / 2; brim.position.y = 1.86; g.add(brim);
      const scarf = new T.Mesh(new T.TorusGeometry(0.33, 0.1, 6, 16), std(0xf5c542, { roughness: 0.4, metalness: 0.3 })); scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.26; g.add(scarf);
      [-0.15, 0.15].forEach(function (dx) { const e = new T.Mesh(new T.SphereGeometry(0.05, 8, 6), std(0x111111)); e.position.set(dx, 1.72, 0.38); g.add(e); });
      const lt = labelTex(team.emblem + ' ' + team.name, team.color, '#fff');
      const tag = sprite(lt.tex, 1); tag.scale.set(lt.aspect * 0.7, 0.7, 1); tag.position.y = 3.5; g.add(tag);
      g.scale.setScalar(1.22);
      const sh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: blobTex(), color: 0x0a1030, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      sh.rotation.x = -Math.PI / 2; sh.scale.set(2.6, 2.6, 1); sh.renderOrder = 3; scene.add(sh);
      const ring = new T.Mesh(new T.RingGeometry(0.85, 1.1, 32), new T.MeshBasicMaterial({ color: 0xf5c542, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
      g.userData = { ring: ring, tag: tag, shadow: sh };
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
    const diceGeo = BoxG(1.5, 1.5, 1.5, 1, 1, 1);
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
    const pPts = new T.Points(pGeo, new T.PointsMaterial({ size: 0.95, map: sparkTex(), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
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
      if (fpsAcc >= 1) { const fps = fpsFrames / fpsAcc; fpsAcc = 0; fpsFrames = 0; slowSecs = fps < 40 && !opts.lockQuality ? slowSecs + 1 : 0; if (slowSecs >= 2 && quality > 0) { quality--; slowSecs = 0; applyQuality(); } api.fps = Math.round(fps); }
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
        let x = tgt.x, z = tgt.z, y = tgt.y || 0, sq = 1, gy = tgt.y || 0;
        if (turn && turn.team === t.id && turn.sub === 'move' && turn.path && turn.path.length) {
          const el = clock - turn.moveStart, stepMs = st.stepMs || 380;
          const step = Math.floor(el / stepMs), frac = Math.max(0, Math.min(1, (el % stepMs) / stepMs));
          if (step < turn.path.length) {
            const fromTile = step === 0 ? turn.from : turn.path[step - 1], toTile = turn.path[step];
            const A = tiles[fromTile], B = tiles[toTile];
            x = A.x + (B.x - A.x) * frac; z = A.z + (B.z - A.z) * frac; gy = A.y + (B.y - A.y) * frac; y = gy + Math.sin(frac * Math.PI) * (1.6 + Math.abs(B.y - A.y) * 0.5);
            sq = frac > 0.85 ? 1 - (frac - 0.85) * 1.6 : 1;
            const key = t.id + ':' + step; if (posCache.lastStep !== key && frac > 0.9) { posCache.lastStep = key; B.bump = 1; if (api.onStep) api.onStep(); }
          } else { const B = tiles[turn.path[turn.path.length - 1]]; x = B.x; z = B.z; y = B.y; gy = B.y; }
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
        { const shd = g.userData.shadow, lift = Math.max(0, y - gy); shd.position.set(x, gy + 0.33, z); const k = 1 / (1 + lift * 0.45); shd.scale.set(2.6 * k, 2.6 * k, 1); shd.material.opacity = 0.6 * k; }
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
          if (turn.space === 'red') floatText('😈 Mr Butler!', tile.x, tile.z, '#d0263c');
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
        void toCentre;
        wantPos.set(focus.x - 1.5, 15.5 + focus.y * 0.7, focus.z + 15);
        wantLook.set(focus.x, 1.2 + focus.y * 0.8, focus.z - 1.2);
      } else {
        const a = Math.sin(orbit) * 0.35;
        wantPos.set(Math.sin(a) * 40, 44, Math.cos(a) * 46);
        wantLook.set(0, -3, 2);
      }
      const k = 1 - Math.pow(0.0025, dt);
      camPos.lerp(wantPos, k * 0.9); camLook.lerp(wantLook, k);
      camera.position.copy(camPos); camera.lookAt(camLook);
      if (renderer.shadowMap.enabled) { shadowT += dt; if (moving || shadowT > 0.5) { renderer.shadowMap.needsUpdate = true; shadowT = 0; } }
      skyUniforms.uTime.value = tsec;
      if (composer && quality >= 1) composer.render(dt); else renderer.render(scene, camera);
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
        if (m.emissiveMap) n.emissiveMap = m.emissiveMap;
        if (m.vertexColors) n.vertexColors = true;
        if (m.normalMap) { n.normalMap = m.normalMap; n.normalScale = m.normalScale; }
        swapped.set(m, n); return n;
      }
      scene.traverse(function (o) { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material); });
      diceMats.forEach(function (m, i) { diceMats[i] = conv(m); });
      Object.keys(pawns).forEach(function () { /* already in scene */ });
      renderer.toneMappingExposure = 0.92;
    }
    function applyQuality() {
      if (quality < 1) cheapen();
      if (quality >= 1) buildComposer();
      if (gradePass) gradePass.uniforms.uTilt.value = quality >= 2 ? 1 : 0;
      if (bloomPass) { bloomPass.strength = quality >= 2 ? 0.62 : 0.5; }
      renderer.shadowMap.enabled = quality >= 2; renderer.shadowMap.needsUpdate = true;
      snowGeo.setDrawRange(0, quality >= 1 ? SNOW : Math.round(SNOW * 0.45));
      scene.traverse(function (o) { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(function (m) { m.needsUpdate = true; }); } });
      renderer.setPixelRatio(dprFor(quality));
      resize();
    }
    function resize() {
      const p = canvas.parentElement; if (!p) return;
      const w = Math.max(10, p.clientWidth), h = Math.max(10, p.clientHeight);
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1.4 ? 50 : 40; camera.updateProjectionMatrix();
      if (composer) { const pr = renderer.getPixelRatio(); composer.setPixelRatio(pr); composer.setSize(w, h); if (bloomPass) bloomPass.resolution.set(w * pr * (quality >= 2 ? 0.5 : 0.35), h * pr * (quality >= 2 ? 0.5 : 0.35)); if (gradePass) gradePass.uniforms.uRes.value.set(w * pr, h * pr); }
    }
    const ro = root.ResizeObserver ? new root.ResizeObserver(resize) : null;

    const api = {
      canvas: canvas, fps: 0, onStep: null, _renderer: renderer, _scene: scene, _fx: function () { return { composer: !!composer, quality: quality, env: !!envRT, err: fxErr }; },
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
