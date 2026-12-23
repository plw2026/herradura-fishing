/* Phone-to-phone link for the arena. One tap finds the other player.
   Starts over a public message relay (works on 4G, hotspots and any Wi-Fi) and moves to a direct
   connection by itself when both networks allow it. Only game data travels: no names, video or location. */
const BROKERS = window.KW_BROKERS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const enc = s => new TextEncoder().encode(s), dec = b => new TextDecoder().decode(b);
const uid = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, v => 'abcdefghijkmnpqrstuvwxyz23456789'[v & 31]).join(''); };
const hash = s => { let a = 2166136261, b = 5381; for (const c of s) { a = Math.imul(a ^ c.charCodeAt(0), 16777619); b = Math.imul(b, 33) ^ c.charCodeAt(0); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };

/* ---- tiny MQTT 3.1.1 client: connect, subscribe, publish, keep alive, come back ---- */
class Broker {
  constructor(url, topics, onMessage, onState) { Object.assign(this, { url, topics: new Set(topics), onMessage, onState, up: false, dead: false, wait: 700, n: 1, buf: new Uint8Array(0) }); this.open(); }
  str(s) { const e = enc(s); return [e.length >> 8, e.length & 255, ...e]; }
  packet(h, body) { let n = body.length; const l = []; do { let d = n % 128; n = n >> 7; if (n) d |= 128; l.push(d); } while (n); const o = new Uint8Array(1 + l.length + body.length); o[0] = h; o.set(l, 1); o.set(body, 1 + l.length); try { if (this.ws?.readyState === 1) this.ws.send(o); } catch (_) {} }
  open() {
    if (this.dead) return; clearTimeout(this.rt); clearInterval(this.ka); let ws; try { ws = this.ws = new WebSocket(this.url, 'mqtt'); } catch (_) { this.again(); return; } ws.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0);
    const guard = setTimeout(() => { if (!this.up && this.ws === ws) { try { ws.close(); } catch (_) {} this.lost(ws); } }, 9000);
    ws.onopen = () => this.packet(0x10, [...this.str('MQTT'), 4, 2, 0, 30, ...this.str('kw' + uid(14))]);
    ws.onmessage = e => { const a = new Uint8Array(e.data), b = new Uint8Array(this.buf.length + a.length); b.set(this.buf); b.set(a, this.buf.length); this.buf = b; for (;;) { const q = this.buf; if (q.length < 2) return; let m = 1, len = 0, i = 1, d; do { if (i >= q.length) return; d = q[i++]; len += (d & 127) * m; m *= 128; } while (d & 128); if (q.length < i + len) return; const type = q[0] >> 4, body = q.subarray(i, i + len); this.buf = q.slice(i + len);
      if (type === 2) { if (body[1] !== 0) { ws.close(); return; } clearTimeout(guard); this.up = true; this.wait = 700; this.sub([...this.topics]); this.ka = setInterval(() => this.packet(0xC0, []), 20000); this.onState(); }
      else if (type === 3) { const n = body[0] << 8 | body[1]; try { this.onMessage(dec(body.subarray(2, 2 + n)), dec(body.subarray(2 + n)), this); } catch (_) {} } } };
    ws.onclose = ws.onerror = () => { clearTimeout(guard); this.lost(ws); };
  }
  lost(ws) { if (this.ws !== ws) return; this.ws = null; this.up = false; clearInterval(this.ka); this.onState(); this.again(); }
  again() { if (this.dead) return; clearTimeout(this.rt); this.rt = setTimeout(() => this.open(), this.wait); this.wait = Math.min(8000, this.wait * 1.7); }
  sub(t) { if (!t.length || !this.up) return; this.n = this.n % 60000 + 1; this.packet(0x82, [this.n >> 8, this.n & 255, ...t.flatMap(x => [...this.str(x), 0])]); }
  add(t) { if (!this.topics.has(t)) { this.topics.add(t); this.sub([t]); } }
  drop(t) { if (this.topics.delete(t) && this.up) { this.n = this.n % 60000 + 1; this.packet(0xA2, [this.n >> 8, this.n & 255, ...this.str(t)]); } }
  pub(t, s) { this.packet(0x30, [...this.str(t), ...enc(s)]); }
  end() { this.dead = true; clearTimeout(this.rt); clearInterval(this.ka); try { this.ws?.close(); } catch (_) {} this.ws = null; }
}

export function createLink({ onStatus = () => {}, onPeer = () => {}, onLost = () => {}, onBack = () => {}, onMessage = () => {} } = {}) {
  let id; try { id = sessionStorage.kwLinkId ||= uid(12); } catch (_) { id = uid(12); }
  // A copied tab must not reuse the same identity.
  try { const bc = new BroadcastChannel('kw-link'); bc.onmessage = e => { if (e.data === id && !api.peer) { id = uid(12); try { sessionStorage.kwLinkId = id; } catch (_) {} } }; bc.postMessage(id); } catch (_) {}
  let brokers = [], root = '', state = 'off', timer = 0, seen = new Map(), avoid = new Map(), offerTo = null, offerAt = 0, pc = null, fast = null, sure = null, best = null, heard = 0, seq = 0, pending = new Map(), got = new Set(), rtcTry = 0, sinceRelay = 0; const sess = uid(5);
  const api = { get id() { return id; }, peer: null, host: false, get state() { return state; }, get direct() { return !!sure && sure.readyState === 'open'; }, get online() { return brokers.some(b => b.up); }, rtt: 0, play, send, stop, poke };
  const set = (s, extra) => { state = s; onStatus(s, extra); };
  const inbox = p => root + 'p/' + p;
  const raw = (to, m) => { m.f = id; if (m.k === 'sig') m.n = sess + (++seq); const s = JSON.stringify(m), up = brokers.filter(b => b.up); if (!up.length) return; if (best?.up && api.peer && !['pair', 'ok', 'hb', 'sig'].includes(m.k)) best.pub(inbox(to), s); else up.forEach(b => b.pub(inbox(to), s)); };

  function play(key) {
    stop(true); root = 'kikeworld/a1/' + hash('kw:' + String(key || 'family').toUpperCase()) + '/'; set('searching');
    brokers = BROKERS.map(u => new Broker(u, [root + 'l', inbox(id)], receive, () => { if (state === 'searching') onStatus('searching', { online: api.online }); hello(); }));
    timer = setInterval(beat, 500); hello();
  }
  function hello() { if (state === 'searching') { const s = JSON.stringify({ k: 'hi', f: id }); brokers.forEach(b => b.up && b.pub(root + 'l', s)); } }
  let ticks = 0;
  function beat() {
    ticks++; const now = Date.now();
    if (state === 'searching') {
      if (ticks % 2 === 0) hello();
      if (offerTo && now - offerAt > 6000) { avoid.set(offerTo, now + 8000); offerTo = null; }
      if (!offerTo) for (const [p, t] of seen) if (now - t < 4000 && id < p && !(avoid.get(p) > now)) { offerTo = p; offerAt = now; break; }
      if (offerTo) raw(offerTo, { k: 'pair' });
    } else if (api.peer) {
      if (ticks % 3 === 0) raw(api.peer, { k: 'hb', t: now });
      for (const [n, m] of pending) if (now - m.at > (api.direct ? 500 : 1100)) { if (++m.tries > 14) { pending.delete(n); continue; } m.at = now; ship(m.msg, true); }
      if (state === 'linked' && now - heard > 6500) { set('lost'); brokers.forEach(b => b.add(root + 'l')); onLost(); }
      if (state === 'linked' && api.host && !api.direct && now - sinceRelay > 9000 && rtcTry < 3) direct();
    }
  }
  function receive(topic, text, broker) {
    const m = JSON.parse(text); if (!m || typeof m !== 'object' || !m.f || m.f === id) return;
    if (topic === root + 'l') { if (m.k !== 'hi') return; seen.set(m.f, Date.now()); if (api.peer === m.f && state === 'lost') raw(m.f, { k: api.host ? 'pair' : 'ok' }); return; }
    handle(m, broker);
  }
  function link(p, host) { offerTo = null; const again = api.peer === p; api.peer = p; api.host = host; heard = sinceRelay = Date.now(); brokers.forEach(b => b.drop(root + 'l')); set('linked', { host, direct: false }); if (again) { rtcTry = 0; onBack(); } else { pending.clear(); got.clear(); rtcTry = 0; onPeer({ host, id: p }); } if (host) setTimeout(direct, 250); }
  function handle(m, broker) {
    const mine = m.f === api.peer;
    if (mine) { heard = Date.now(); if (broker) best = broker; if (state === 'lost') { brokers.forEach(b => b.drop(root + 'l')); set('linked', { host: api.host, direct: api.direct }); rtcTry = 0; sinceRelay = Date.now(); onBack(); } }
    switch (m.k) {
      case 'pair': if (api.peer && !mine) { raw(m.f, { k: 'no' }); return; } raw(m.f, { k: 'ok' }); if (!mine) link(m.f, false); return;
      case 'ok': if (!api.peer && state === 'searching' && (offerTo === m.f || id < m.f)) link(m.f, true); return;
      case 'no': avoid.set(m.f, Date.now() + 9000); if (offerTo === m.f) offerTo = null; return;
      case 'bye': if (mine) { api.peer = null; shut(); set('left'); onLost(true); } return;
    }
    if (!mine) return;
    if (m.k === 'hb') { raw(api.peer, { k: 'he', t: m.t }); return; }
    if (m.k === 'he') { api.rtt = Math.round(lerp(api.rtt || Date.now() - m.t, Date.now() - m.t, .3)); return; }
    if (m.k === 'sig') { if (got.has(m.n)) return; got.add(m.n); signal(m).catch(() => {}); return; }
    if (m.k === 'ack') { pending.delete(m.n); return; }
    if (m.k === 'm') { if (m.r) ship({ k: 'ack', n: m.n }, true); if (got.has(m.n)) return; got.add(m.n); if (got.size > 900) got = new Set([...got].slice(-450)); onMessage(m.c, m.d); }
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const ship = (m, reliable) => { m.f = id; const ch = reliable ? sure : fast; if (ch && ch.readyState === 'open') { try { if (ch.bufferedAmount < 65536) ch.send(JSON.stringify(m)); return; } catch (_) {} } raw(api.peer, m); };
  /** reliable = keep sending until the other phone confirms */
  function send(c, d, reliable = false) { if (!api.peer) return false; const m = { k: 'm', c, d, n: sess + (++seq) }; if (reliable) { m.r = 1; pending.set(m.n, { msg: m, at: Date.now(), tries: 0 }); } ship(m, reliable); return true; }

  /* ---- direct connection, used as soon as it opens ---- */
  function shut() { try { fast?.close(); sure?.close(); pc?.close(); } catch (_) {} pc = fast = sure = null; }
  function wire(ch) { if (ch.label === 'fast') fast = ch; else sure = ch; ch.onmessage = e => { try { const m = JSON.parse(e.data); if (m?.f === api.peer) handle(m, null); } catch (_) {} }; ch.onopen = () => { if (ch.label === 'sure') { rtcTry = 0; onStatus('linked', { host: api.host, direct: true }); } }; ch.onclose = () => { if (ch === sure || ch === fast) { sinceRelay = Date.now(); if (ch === sure) { sure = null; if (state === 'linked') onStatus('linked', { host: api.host, direct: false }); } else fast = null; } }; }
  function peerConnection() { shut(); if (typeof RTCPeerConnection === 'undefined') return null; const p = pc = new RTCPeerConnection({ iceServers: ICE }); p.onicecandidate = e => { if (e.candidate && pc === p) raw(api.peer, { k: 'sig', c: e.candidate.toJSON() }); }; p.ondatachannel = e => wire(e.channel); p.onconnectionstatechange = () => { if (pc === p && ['failed', 'closed'].includes(p.connectionState)) { sinceRelay = Date.now(); shut(); if (state === 'linked') onStatus('linked', { host: api.host, direct: false }); } }; p.queue = []; return p; }
  async function direct() { if (!api.peer || !api.host || api.direct) return; rtcTry++; sinceRelay = Date.now(); const p = peerConnection(); if (!p) return; wire(p.createDataChannel('fast', { ordered: false, maxRetransmits: 0 })); wire(p.createDataChannel('sure')); try { await p.setLocalDescription(await p.createOffer()); raw(api.peer, { k: 'sig', s: { type: 'offer', sdp: p.localDescription.sdp } }); } catch (_) {} }
  async function signal(m) {
    if (m.s?.type === 'offer') { if (api.host) return; const p = peerConnection(); if (!p) return; await p.setRemoteDescription(m.s); await p.setLocalDescription(await p.createAnswer()); raw(api.peer, { k: 'sig', s: { type: 'answer', sdp: p.localDescription.sdp } }); for (const c of early.splice(0)) p.addIceCandidate(c).catch(() => {}); }
    else if (m.s?.type === 'answer') { if (pc && pc.signalingState === 'have-local-offer') { await pc.setRemoteDescription(m.s); for (const c of early.splice(0)) pc.addIceCandidate(c).catch(() => {}); } }
    else if (m.c) { if (pc?.remoteDescription) pc.addIceCandidate(m.c).catch(() => {}); else early.push(m.c); }
  }
  const early = [];
  function poke() { brokers.forEach(b => { if (!b.up) { b.wait = 400; clearTimeout(b.rt); b.open(); } }); }
  const wake = () => { if (!document.hidden && state !== 'off') poke(); }; document.addEventListener('visibilitychange', wake); addEventListener('online', wake);
  addEventListener('pagehide', () => { if (api.peer && state === 'linked') raw(api.peer, { k: 'hb', t: Date.now() }); });
  function stop(quiet) { if (api.peer) { raw(api.peer, { k: 'bye' }); if (sure?.readyState === 'open') try { sure.send(JSON.stringify({ k: 'bye', f: id })); } catch (_) {} } clearInterval(timer); const old = brokers, p = pc, c = [fast, sure]; brokers = []; pc = fast = sure = null; setTimeout(() => { old.forEach(b => b.end()); try { c.forEach(x => x?.close()); p?.close(); } catch (_) {} }, 250); seen.clear(); avoid.clear(); pending.clear(); got.clear(); early.length = 0; offerTo = best = null; api.peer = null; api.host = false; api.rtt = 0; if (quiet) state = 'off'; else set('off'); }
  return api;
}
