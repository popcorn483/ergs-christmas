/* ===== NET: pluggable transport. Host is authoritative; it sends full snapshots, players send actions. =====
   local    – BroadcastChannel (same browser; used for testing and single-PC demos)  ?net=local
   firebase – Firebase Realtime Database (most reliable on school networks; set ERGS_FIREBASE_CONFIG)
   peer     – PeerJS / WebRTC (zero set-up default)                                                        */
(function (root) {
  'use strict';
  const PEER_SRC = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
  const FB_APP = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js';
  const FB_DB = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js';
  const PREFIX = 'ergsxmas-';

  function loadScript(src) {
    return new Promise(function (res, rej) {
      const s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = function () { res(); };
      s.onerror = function () { rej(new Error('Could not load ' + src + ' — is the internet blocked?')); };
      document.head.appendChild(s);
    });
  }

  function mode() {
    const q = new URLSearchParams(location.search).get('net');
    if (q === 'local' || q === 'peer' || q === 'firebase') return q;
    if (root.ERGS_FIREBASE_CONFIG && root.ERGS_FIREBASE_CONFIG.databaseURL) return 'firebase';
    return 'peer';
  }

  // ---------------- LOCAL ----------------
  const Local = {
    host: function (code, h) {
      const ch = new BroadcastChannel(PREFIX + code);
      ch.onmessage = function (e) { const d = e.data; if (d && d.to === 'host' && d.pid) h.onMsg(d.pid, d.m); };
      return Promise.resolve({
        send: function (pid, m) { ch.postMessage({ to: pid, m: m }); },
        close: function () { ch.close(); },
      });
    },
    join: function (code, pid, h) {
      const ch = new BroadcastChannel(PREFIX + code);
      ch.onmessage = function (e) { const d = e.data; if (d && d.to === pid) h.onMsg(d.m); };
      h.onStatus('connected');
      return Promise.resolve({
        send: function (m) { ch.postMessage({ to: 'host', pid: pid, m: m }); },
        close: function () { ch.close(); },
        kick: function () {},
      });
    },
  };

  // ---------------- PEERJS ----------------
  const PeerNet = {
    ensure: function () { return (typeof root.Peer === 'function') ? Promise.resolve() : loadScript(PEER_SRC); },
    host: function (code, h) {
      return PeerNet.ensure().then(function () {
        return new Promise(function (resolve, reject) {
          const conns = {};
          let closed = false, opened = false;
          const peer = new root.Peer(PREFIX + code, { debug: 0 });
          peer.on('open', function () {
            if (!opened) {
              opened = true;
              resolve({
                send: function (pid, m) { const c = conns[pid]; if (c && c.open) { try { c.send(m); } catch (e) { /* dropped */ } } },
                close: function () { closed = true; try { peer.destroy(); } catch (e) { /* ignore */ } },
              });
            }
          });
          peer.on('connection', function (conn) {
            conn.on('data', function (d) {
              if (d && typeof d === 'object' && typeof d.pid === 'string') { conns[d.pid] = conn; h.onMsg(d.pid, d.m); }
            });
            conn.on('close', function () { Object.keys(conns).forEach(function (k) { if (conns[k] === conn) delete conns[k]; }); });
            conn.on('error', function () { /* handled by close */ });
          });
          peer.on('disconnected', function () { if (!closed) setTimeout(function () { if (!closed && peer.disconnected && !peer.destroyed) peer.reconnect(); }, 1500); });
          peer.on('error', function (err) {
            if (!opened) { reject(err && err.type === 'unavailable-id' ? new Error('CODE_TAKEN') : new Error('Could not start the game room (' + ((err && err.type) || 'network') + ').')); }
            else if (h.onStatus) h.onStatus('warn:' + (err && err.type));
          });
        });
      });
    },
    join: function (code, pid, h) {
      return PeerNet.ensure().then(function () {
        let peer, conn = null, closed = false, retry = null, everConnected = false, notFoundCount = 0;
        const queue = [];
        function schedule(ms) { if (closed) return; clearTimeout(retry); retry = setTimeout(connect, ms); }
        function connect() {
          if (closed) return;
          if (!peer || peer.destroyed) { makePeer(); return; }
          if (peer.disconnected) { try { peer.reconnect(); } catch (e) { /* ignore */ } schedule(2000); return; }
          if (conn && conn.open) return;
          try { if (conn) conn.close(); } catch (e) { /* ignore */ }
          conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
          const my = conn;
          my.on('open', function () {
            if (my !== conn) return;
            everConnected = true; notFoundCount = 0;
            h.onStatus('connected');
            while (queue.length) my.send(queue.shift());
          });
          my.on('data', function (d) { if (my === conn) h.onMsg(d); });
          my.on('close', function () { if (my === conn && !closed) { h.onStatus('reconnecting'); schedule(1500); } });
          my.on('error', function () { if (my === conn && !closed) schedule(2000); });
          setTimeout(function () { if (my === conn && !my.open && !closed) schedule(0); }, 6000);
        }
        function makePeer() {
          peer = new root.Peer({ debug: 0 });
          peer.on('open', function () { connect(); });
          peer.on('disconnected', function () { if (!closed) schedule(1500); });
          peer.on('error', function (err) {
            if (closed) return;
            if (err && err.type === 'peer-unavailable') {
              notFoundCount++;
              if (!everConnected && notFoundCount >= 2) { h.onStatus('notfound'); return; }
              h.onStatus('reconnecting'); schedule(2500);
            } else if (err && (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error' || err.type === 'socket-closed')) {
              h.onStatus('reconnecting'); schedule(3000);
            } else if (err && err.type === 'browser-incompatible') {
              h.onStatus('error:This browser cannot join live games. Try Chrome, Edge or Safari.');
            } else { schedule(3000); }
          });
        }
        makePeer();
        function onVisible() { if (document.visibilityState === 'visible' && !(conn && conn.open)) schedule(0); }
        document.addEventListener('visibilitychange', onVisible);
        return {
          send: function (m) {
            const pkt = { pid: pid, m: m };
            if (conn && conn.open) { try { conn.send(pkt); } catch (e) { queue.push(pkt); } }
            else if (m && m.t !== 'ping' && m.t !== 'tap') { queue.push(pkt); if (queue.length > 20) queue.shift(); }
          },
          close: function () { closed = true; clearTimeout(retry); document.removeEventListener('visibilitychange', onVisible); try { peer.destroy(); } catch (e) { /* ignore */ } },
        };
      });
    },
  };

  // ---------------- FIREBASE ----------------
  const FireNet = {
    ensure: function () {
      if (root.firebase && root.firebase.database) return Promise.resolve();
      return loadScript(FB_APP).then(function () { return loadScript(FB_DB); });
    },
    db: function () {
      const fb = root.firebase;
      if (!fb.apps.length) fb.initializeApp(root.ERGS_FIREBASE_CONFIG);
      return fb.database();
    },
    host: function (code, h) {
      return FireNet.ensure().then(function () {
        const db = FireNet.db();
        const ref = db.ref('ergsxmas/' + code);
        return ref.child('meta').once('value').then(function (s) {
          const v = s.val();
          if (v && v.hostId && v.hostId !== h.hostId && Date.now() - (v.at || 0) < 3 * 3600 * 1000) throw new Error('CODE_TAKEN');
          return ref.child('meta').set({ at: Date.now(), hostId: h.hostId || 'host' });
        }).then(function () {
          ref.child('in').on('child_added', function (s) {
            const v = s.val(); s.ref.remove();
            try { const d = JSON.parse(v.j); if (d && typeof d.pid === 'string') h.onMsg(d.pid, d.m); } catch (e) { /* ignore bad packet */ }
          });
          return {
            send: function (pid, m) { if (/^[A-Za-z0-9_-]{4,40}$/.test(pid)) ref.child('out/' + pid).set({ j: JSON.stringify(m) }); },
            close: function () { ref.child('in').off(); ref.remove(); },
          };
        });
      });
    },
    join: function (code, pid, h) {
      return FireNet.ensure().then(function () {
        const db = FireNet.db();
        const ref = db.ref('ergsxmas/' + code);
        return ref.child('meta').once('value').then(function (s) {
          if (!s.exists()) { h.onStatus('notfound'); return { send: function () {}, close: function () {} }; }
          db.ref('.info/connected').on('value', function (c) { h.onStatus(c.val() ? 'connected' : 'reconnecting'); });
          ref.child('out/' + pid).on('value', function (o) { const v = o.val(); if (v && v.j) { try { h.onMsg(JSON.parse(v.j)); } catch (e) { /* ignore */ } } });
          return {
            send: function (m) { ref.child('in').push({ j: JSON.stringify({ pid: pid, m: m }) }); },
            close: function () { ref.child('out/' + pid).off(); },
          };
        });
      });
    },
  };

  const impl = { local: Local, peer: PeerNet, firebase: FireNet };
  const Net = {
    mode: mode,
    host: function (code, h) { return impl[mode()].host(code, h); },
    join: function (code, pid, h) { return impl[mode()].join(code, pid, h); },
  };
  root.Net = Net;
})(window);
