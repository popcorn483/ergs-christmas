// Mock PeerJS + Firebase RTDB that run across tabs (BroadcastChannel / localStorage),
// implementing only the API surface src/net.js relies on.
(function () {
  const bc = new BroadcastChannel('mockpeer');
  const live = [];
  class Em { constructor() { this.h = {}; } on(e, f) { (this.h[e] = this.h[e] || []).push(f); return this; } emit(e, ...a) { (this.h[e] || []).slice().forEach(f => f(...a)); } }
  class Conn extends Em {
    constructor(peer, remote, cid) { super(); this.peer = peer; this.remote = remote; this.cid = cid; this.open = false; }
    send(d) { if (!this.open) throw new Error('not open'); bc.postMessage({ k: 'data', to: this.remote, cid: this.cid, d: JSON.parse(JSON.stringify(d)) }); }
    close() { if (!this.open) return; this.open = false; delete this.peer.conns[this.cid]; bc.postMessage({ k: 'close', to: this.remote, cid: this.cid }); this.emit('close'); }
  }
  class Peer extends Em {
    constructor(id) {
      super();
      if (typeof id !== 'string') id = 'anon' + Math.random().toString(36).slice(2, 10);
      this.id = id; this.conns = {}; this.destroyed = false; this.disconnected = false; this.pendingConnect = {};
      live.push(this);
      bc.postMessage({ k: 'who', id });
      this.taken = false;
      setTimeout(() => { if (this.taken) this.emit('error', { type: 'unavailable-id' }); else { this.ready = true; this.emit('open', id); } }, 150);
    }
    connect(remote) {
      const cid = Math.random().toString(36).slice(2);
      const c = new Conn(this, remote, cid); this.conns[cid] = c;
      bc.postMessage({ k: 'connect', to: remote, from: this.id, cid });
      setTimeout(() => { if (!c.open && !this.destroyed && this.conns[cid]) { delete this.conns[cid]; this.emit('error', { type: 'peer-unavailable' }); } }, 400);
      return c;
    }
    reconnect() { this.disconnected = false; }
    destroy() { Object.values(this.conns).forEach(c => c.close()); this.destroyed = true; const i = live.indexOf(this); if (i >= 0) live.splice(i, 1); }
  }
  bc.onmessage = (e) => {
    const m = e.data;
    live.forEach(p => {
      if (p.destroyed) return;
      if (m.k === 'who' && m.id === p.id && p.ready) bc.postMessage({ k: 'iam', id: p.id });
      if (m.k === 'iam' && m.id === p.id && !p.ready) p.taken = true;
      if (m.to !== p.id) return;
      if (m.k === 'connect') { const c = new Conn(p, m.from, m.cid); c.open = true; p.conns[m.cid] = c; p.emit('connection', c); bc.postMessage({ k: 'accept', to: m.from, cid: m.cid }); }
      if (m.k === 'accept') { const c = p.conns[m.cid]; if (c) { c.open = true; c.emit('open'); } }
      if (m.k === 'data') { const c = p.conns[m.cid]; if (c && c.open) c.emit('data', m.d); }
      if (m.k === 'close') { const c = p.conns[m.cid]; if (c && c.open) { c.open = false; delete p.conns[m.cid]; c.emit('close'); } }
    });
  };
  window.__mockDrop = () => live.forEach(p => Object.values(p.conns).forEach(c => c.close()));
  window.Peer = Peer;

  // ---------- Firebase RTDB (paths stored as localStorage keys "fb:<path>") ----------
  const K = p => 'fb:' + p;
  const listeners = [];
  function snap(path, val) { return { key: path.split('/').pop(), val: () => val, exists: () => val !== null && val !== undefined, ref: makeRef(path) }; }
  function read(path) { const v = localStorage.getItem(K(path)); if (v !== null) return JSON.parse(v); const kids = {}; let any = false; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(K(path) + '/')) { any = true; } } return any ? kids : null; }
  function fire(path) { listeners.forEach(l => l.check(path)); }
  let pushN = 0;
  function makeRef(path) {
    return {
      child: c => makeRef(path + '/' + c),
      set: v => { localStorage.setItem(K(path), JSON.stringify(JSON.parse(JSON.stringify(v)))); fire(path); return Promise.resolve(); },
      push: v => { const id = Date.now().toString(36) + (pushN++).toString(36) + Math.random().toString(36).slice(2, 6); return makeRef(path + '/' + id).set(v); },
      remove: () => { const ks = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k === K(path) || k.startsWith(K(path) + '/')) ks.push(k); } ks.forEach(k => localStorage.removeItem(k)); return Promise.resolve(); },
      update: obj => { Object.keys(obj).forEach(k => { if (obj[k] === null) makeRef(path + '/' + k).remove(); else makeRef(path + '/' + k).set(obj[k]); }); return Promise.resolve(); },
      once: (ev) => Promise.resolve(snap(path, read(path))),
      on: (ev, cb) => {
        if (path === '.info/connected') { cb(snap(path, true)); return; }
        if (ev === 'child_added') {
          const seen = new Set();
          const scan = () => { const ks = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(K(path) + '/') && k.slice(K(path).length + 1).indexOf('/') === -1) ks.push(k); } ks.sort().forEach(k => { if (!seen.has(k)) { seen.add(k); const v = localStorage.getItem(k); if (v !== null) cb(snap(k.slice(3), JSON.parse(v))); } }); };
          const l = { path, ev, check: () => scan() }; listeners.push(l); scan();
        } else {
          let last;
          const l = { path, ev, check: () => { const v = localStorage.getItem(K(path)); if (v !== last) { last = v; cb(snap(path, v === null ? null : JSON.parse(v))); } } }; listeners.push(l); l.check();
        }
      },
      off: () => { for (let i = listeners.length - 1; i >= 0; i--) if (listeners[i].path === path) listeners.splice(i, 1); },
    };
  }
  addEventListener('storage', e => { if (e.key && e.key.startsWith('fb:')) listeners.forEach(l => l.check()); });
  setInterval(() => listeners.forEach(l => l.check()), 300); // safety net
  window.firebase = { apps: [], initializeApp(cfg) { this.apps.push(cfg); return {}; }, database() { return { ref: p => makeRef(p) }; } };
  window.firebase.database.ServerValue = { TIMESTAMP: 0 };
})();
