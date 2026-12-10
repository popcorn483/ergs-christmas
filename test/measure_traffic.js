const Engine = require('../src/engine.js'), Content = require('../src/content.js'); const { HostGame } = Engine;
function seeded(s){return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
const mode = process.argv[2] || 'party', N = +(process.argv[3] || 30);
const rng = seeded(7); let t = 1e6; const g = new HostGame({ mode, teams: 4, rounds: 4, durationMin: 10 }, { rng, now: () => t });
const pids = []; for (let i = 0; i < N; i++) { const pid = 'pupil' + i + 'xxxxxxxx'; pids.push(pid); g.handle(pid, { t: 'hello', name: 'Pupil ' + i, char: Content.CHARACTERS[i % 9].id }); }
g.flush(); g.start();
const last = {}; let bytes = 0, msgs = 0, shared = 0, flushes = 0, maxView = 0, simMs = 0, lastFlush = t, lastFull = t;
const sizeOf = o => JSON.stringify(o).length;
const kinds = {};
while (g.phase !== 'ended' && simMs < 15 * 60000) {
  t += 50; simMs += 50; g.tick();
  for (let k = 0; k < 6; k++) { const pid = pids[Math.floor(rng() * N)], p = g.players[pid], e = g.event;
    if (g.turn && (g.turn.sub === 'roll' || g.turn.sub === 'hype')) g.handle(pid, { t: 'hype', n: 3 });
    if (e && e.phase === 'live') { if (Engine.EVENT_INFO[e.type].scored) g.handle(pid, { t: 'score', v: Math.floor(rng()*30) }); else g.handle(pid, { t: 'tap', n: 3 }); continue; }
    if (!p.pending) g.handle(pid, { t: 'solved', correct: rng() < 0.7 }); else if (p.pending.kind === 'present') g.handle(pid, { t: 'pick', id: p.pending.id, idx: 1 }); }
  if (t - lastFull > 4000) { g.allDirty = true; lastFull = t; }
  if (t - lastFlush >= 150) { lastFlush = t; flushes++;
    const out = g.flush(); const c = JSON.stringify(g.common()); shared += c.length;
    for (const pid in out) { const j = JSON.stringify(out[pid]); if (last[pid] === j) continue; last[pid] = j; bytes += j.length; msgs++; maxView = Math.max(maxView, j.length); } }
}
const v = g.viewFor(pids[0]); for (const k in v) kinds[k] = JSON.stringify(v[k] === undefined ? null : v[k]).length;
console.log(mode, N, 'pupils, sim', (simMs/60000).toFixed(1), 'min | sent', (bytes/simMs).toFixed(1), 'KB/s from host,', (msgs/(simMs/1000)).toFixed(1), 'writes/s | avg view', (bytes/msgs|0), 'B, max', maxView, '| common()', (shared/flushes|0), 'B');
console.log('view parts (bytes):', JSON.stringify(Object.entries(kinds).sort((a,b)=>b[1]-a[1]).slice(0,14)));

// ---- simulate the split: shared 'pub' (diffed per key) + per-pupil personal keys (diffed per key) ----
{
  const rng2 = seeded(7); let t2 = 1e6; const g2 = new HostGame({ mode, teams: 4, rounds: 4, durationMin: 10 }, { rng: rng2, now: () => t2 });
  const ids = []; for (let i = 0; i < N; i++) { const pid = 'pupil' + i + 'xxxxxxxx'; ids.push(pid); g2.handle(pid, { t: 'hello', name: 'Pupil ' + i, char: Content.CHARACTERS[i % 9].id }); }
  g2.flush(); g2.start();
  const pubLast = {}, perLast = {}; let pb = 0, pw = 0, ob = 0, ow = 0, ms = 0, lf = t2, lfull = t2; const hot = {};
  while (g2.phase !== 'ended' && ms < 15 * 60000) {
    t2 += 50; ms += 50; g2.tick();
    for (let k = 0; k < 6; k++) { const pid = ids[Math.floor(rng2() * N)], p = g2.players[pid], e = g2.event;
      if (g2.turn && (g2.turn.sub === 'roll' || g2.turn.sub === 'hype')) g2.handle(pid, { t: 'hype', n: 3 });
      if (e && e.phase === 'live') { if (Engine.EVENT_INFO[e.type].scored) g2.handle(pid, { t: 'score', v: Math.floor(rng2()*30) }); else g2.handle(pid, { t: 'tap', n: 3 }); continue; }
      if (!p.pending) g2.handle(pid, { t: 'solved', correct: rng2() < 0.7 }); else if (p.pending.kind === 'present') g2.handle(pid, { t: 'pick', id: p.pending.id, idx: 1 }); }
    if (t2 - lfull > 15000) { g2.allDirty = true; lfull = t2; }
    if (t2 - lf >= (+process.argv[4] || 300)) { lf = t2;
      const out = g2.flush(); const c = g2.common(); const cj = {}; let ch = 0;
      for (const k in c) { const j = JSON.stringify(c[k]); cj[k] = j; if (pubLast[k] !== j) { pubLast[k] = j; pb += j.length + k.length; ch++; } }
      if (ch) pw++;
      for (const pid in out) { const v = out[pid], L = perLast[pid] || (perLast[pid] = {}); let n = 0;
        for (const k in v) { const j = JSON.stringify(v[k]); if (j === undefined || j === cj[k]) { if (L[k] !== undefined) { delete L[k]; n++; ob += k.length + 6; } continue; } if (L[k] !== j) { L[k] = j; ob += j.length + k.length; n++; hot[k] = (hot[k] || 0) + j.length; } }
        if (n) ow++; } }
  }
  console.log('SPLIT', mode, N, 'pupils | shared', (pb/ms).toFixed(2), 'KB/s in', (pw/(ms/1000)).toFixed(1), 'writes/s | personal', (ob/ms).toFixed(2), 'KB/s in', (ow/(ms/1000)).toFixed(1), 'writes/s');
  console.log(' personal bytes by key:', JSON.stringify(Object.entries(hot).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>[k,(v/ms).toFixed(2)+'KB/s'])));
}
