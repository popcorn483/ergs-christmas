// Throw junk at the engine: malformed, out-of-order, oversized and hostile messages from "pupils", plus random teacher
// actions, in every mode. The engine must never throw, and its state must stay sane.
const Engine = require('../src/engine.js'), Content = require('../src/content.js'); const { HostGame } = Engine;
function seeded(s){return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
const R = seeded(+process.argv[2] || 99);
const pick = a => a[Math.floor(R() * a.length)];
const TYPES = ['hello','ping','solved','pick','raid','tap','hype','duel','score','react','vote','minds','reroll','char','answer','grab','bogus','__proto__','constructor','toString',''];
const JUNK = [null, undefined, 0, -1, 1e308, NaN, Infinity, -Infinity, '', 'x'.repeat(100000), [], {}, [1,2,3], {a:1}, true, false, '<img src=x onerror=alert(1)>', '__proto__', {__proto__: {polluted: 1}}, () => 1, Symbol ? 'sym' : 'x'];
function junkMsg() {
  const r = R();
  if (r < 0.08) return pick(JUNK);
  const m = { t: pick(TYPES) };
  const keys = ['n','v','id','idx','target','name','char','correct','emoji','opt','ms','red','pid','m','b','j'];
  const k = Math.floor(R() * 5);
  for (let i = 0; i < k; i++) m[pick(keys)] = R() < 0.5 ? pick(JUNK) : (R() < 0.5 ? Math.floor(R() * 2e6) - 1e6 : 'v' + Math.floor(R() * 99));
  return m;
}
let crashes = 0, checks = 0, unfinished = 0; const crashKinds = {}, stuckAt = {};
for (const mode of ['party','race','marathon','survival','boss']) {
  for (let game = 0; game < 8; game++) {
    let t = 1e6; const g = new HostGame({ mode, teams: 2 + (game % 5), rounds: 3, durationMin: 4, gameCount: 5 }, { rng: R, now: () => t });
    const pids = [];
    for (let i = 0; i < 12; i++) pids.push('p' + i + 'abcdefgh');
    const hostile = ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'x'.repeat(300), '', '../../etc'];
    function act(pid, m) { try { g.handle(pid, m); } catch (e) { if (!global.__st) { global.__st = 1; console.log('STACK', JSON.stringify(m).slice(0,160), (e.stack||'').split('\n').slice(0,4).join(' | ')); } crashes++; const k = (e && e.message || String(e)).slice(0, 90); crashKinds[k] = (crashKinds[k] || 0) + 1; } }
    for (const pid of pids) act(pid, { t: 'hello', name: pick(['Aoife','Tom','<b>x</b>','x'.repeat(500), '', null, 12]), char: pick([...Content.CHARACTERS.map(c=>c.id), 'nope', null]) });
    for (const pid of hostile) act(pid, { t: 'hello', name: 'Hacker' });
    try { g.start(); } catch (e) { crashes++; crashKinds['start: ' + e.message] = 1; }
    let steps = 0;
    while (g.phase !== 'ended' && steps < 20000) {
      steps++; t += 37 + Math.floor(R() * 300);
      try { g.tick(); } catch (e) { crashes++; const k = 'tick: ' + (e.message || e).toString().slice(0, 80); crashKinds[k] = (crashKinds[k] || 0) + 1; }
      for (let k = 0; k < 4; k++) act(R() < 0.9 ? pick(pids) : pick(hostile.concat(['newkid' + Math.floor(R()*50)])), junkMsg());
      // sensible messages too, so the game actually progresses
      const pid = pick(pids), p = g.players[pid];
      if (p && p.pending) act(pid, { t: p.pending.kind === 'present' ? 'pick' : 'raid', id: p.pending.id, idx: Math.floor(R() * 3), target: pick(pids) });
      else act(pid, { t: 'solved', correct: R() < 0.7 });
      if (R() < 0.01) { try { pick([() => g.togglePause && g.togglePause(), () => g.addTime && g.addTime(30000), () => g.kick && g.kick(pick(pids)), () => g.lock && g.lock(), () => g.skipToDice && g.skipToDice(), () => g.launchEvent && g.launchEvent(pick(Object.keys(Engine.EVENT_INFO)))])(); } catch (e) { crashes++; const k = 'teacher: ' + (e.message || e).toString().slice(0, 80); crashKinds[k] = (crashKinds[k] || 0) + 1; } }
      if (steps % 5 === 0) { try { const out = g.flush(); for (const id in out) { JSON.stringify(out[id]); checks++; } JSON.stringify(g.hostView ? g.hostView() : g.common()); g.common(); } catch (e) { crashes++; const k = 'view: ' + (e.message || e).toString().slice(0, 80); crashKinds[k] = (crashKinds[k] || 0) + 1; } }
      if (({}).polluted) { crashes++; crashKinds['PROTOTYPE POLLUTED'] = 1; }
    }
    if (g.phase !== 'ended') { unfinished++; const k = mode + ' ' + g.phase + '/' + (g.stage || '') + '/' + (g.event ? g.event.type + ':' + g.event.phase : '-') + '/' + (g.turn ? g.turn.sub : '-'); stuckAt[k] = (stuckAt[k] || 0) + 1; }
    // save/restore round trip must work at any point
    try { const odd = (g.order||[]).filter(id => !Object.prototype.hasOwnProperty.call(g.players, id)); if (odd.length && !global.__shownOdd) { global.__shownOdd = 1; console.log('ORDER ids with no player:', JSON.stringify(odd.slice(0,5)), 'mode', mode); }
      const s = JSON.parse(JSON.stringify(g.serialize ? g.serialize() : g.toJSON())); HostGame.restore(s); checks++; } catch (e) { crashes++; crashKinds['save/restore: ' + e.message] = 1; }
    if (!Number.isFinite(Object.values(g.teams || {}).reduce ? 0 : 0)) {}
    for (const tm of (g.teams || [])) { if (!Number.isFinite(tm.score) && tm.score !== undefined) { crashes++; crashKinds['team score not a number'] = (crashKinds['team score not a number'] || 0) + 1; } }
  }
}
console.log('fuzz: crashes', crashes, '| views checked', checks, '| games that never finished', unfinished, JSON.stringify(stuckAt));
for (const k in crashKinds) console.log('  ', crashKinds[k], '×', k);
