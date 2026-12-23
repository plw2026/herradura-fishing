/* Phone-to-phone link for the arena. One tap on each phone and they find each other.
   Rules that keep both phones in agreement:
   - Nobody shows "connected" until each phone has heard the other AND knows it was heard.
   - Every beat says "I hear you" or "I don't": if one direction fails, both phones notice.
   - A phone that leaves, locks or closes the game stops being offered to others.
   Starts over public message relays (works on 4G, hotspots and any Wi-Fi) and moves to a direct
   connection by itself when both networks allow it. Only game data travels: no names, video or location. */
const PROTO = 3;
const BROKERS = window.KW_BROKERS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const enc = s => new TextEncoder().encode(s), dec = b => new TextDecoder().decode(b);
const uid = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, v => 'abcdefghijkmnpqrstuvwxyz23456789'[v & 31]).join(''); };
const hash = s => { let a = 2166136261, b = 5381; for (const c of s) { a = Math.imul(a ^ c.charCodeAt(0), 16777619); b = Math.imul(b, 33) ^ c.charCodeAt(0); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };

/* ---- tiny MQTT 3.1.1 client: connect, subscribe, publish, notice a dead line, come back ---- */
class Broker {
  constructor(url, topics, onMessage, onState) { Object.assign(this, { url, topics, onMessage, onState, up: false, dead: false, wait: 500, n: 0, buf: new Uint8Array(0), ws: null, rt: 0, inAt: 0, pingAt: 0, subAt: 0, openAt: 0, echo: 0 }); this.open(); }
  str(s) { const e = enc(s); return [e.length >> 8, e.length & 255, ...e]; }
  packet(h, body) { let n = body.length; const l = []; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; l.push(d); } while (n); const o = new Uint8Array(1 + l.length + body.length); o[0] = h; o.set(l, 1); o.set(body, 1 + l.length); try { if (this.ws?.readyState === 1) this.ws.send(o); } catch (_) {} }
  open() {
    if (this.dead) return; clearTimeout(this.rt); let ws; this.openAt = Date.now(); try { ws = this.ws = new WebSocket(this.url, 'mqtt'); } catch (_) { this.again(); return; } ws.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0);
    ws.onopen = () => { if (this.ws === ws) this.packet(0x10, [...this.str('MQTT'), 4, 2, 0, 30, ...this.str('kw' + uid(14))]); };
    ws.onmessage = e => { if (this.ws !== ws) return; this.inAt = Date.now(); this.feed(new Uint8Array(e.data)); };
    ws.onclose = ws.onerror = () => this.lost(ws);
  }
  feed(a) {
    const b = new Uint8Array(this.buf.length + a.length); b.set(this.buf); b.set(a, this.buf.length); this.buf = b;
    for (;;) {
      const q = this.buf; if (q.length < 2) return; let m = 1, len = 0, i = 1, d; do { if (i >= q.length) return; d = q[i++]; len += (d & 127) * m; m *= 128; } while (d & 128); if (q.length < i + len) return;
      const type = q[0] >> 4, body = q.subarray(i, i + len); this.buf = q.slice(i + len);
      if (type === 2) { if (body[1] !== 0) { this.reset(); return; } this.up = true; this.wait = 500; this.pingAt = Date.now(); this.sub(); this.onState(this); }
      else if (type === 9) this.subAt = 0;
      else if (type === 3) { const n = body[0] << 8 | body[1]; try { this.onMessage(dec(body.subarray(2, 2 + n)), dec(body.subarray(2 + n)), this); } catch (_) {} }
    }
  }
  lost(ws) { if (this.ws !== ws) return; this.ws = null; this.up = false; if (this.dead) return; this.onState(this); this.again(); }
  again() { if (this.dead) return; clearTimeout(this.rt); this.rt = setTimeout(() => this.open(), this.wait); this.wait = Math.min(6000, this.wait * 1.7); }
  /** drop the socket, whatever it claims, and open a new one now */
  reset() { if (this.dead) return; const ws = this.ws; this.ws = null; this.up = false; clearTimeout(this.rt); if (ws) { ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch (_) {} } this.wait = 500; this.open(); }
  sub() { this.n = this.n % 60000 + 1; this.subAt = Date.now(); this.packet(0x82, [this.n >> 8, this.n & 255, ...this.topics.flatMap(x => [...this.str(x), 0])]); }
  pub(t, s) { this.packet(0x30, [...this.str(t), ...enc(s)]); }
  tick(now) {
    if (this.dead || !this.ws) return; if (!this.up) { if (now - this.openAt > 7000) this.reset(); return; }
    if (this.subAt && now - this.subAt > 3000) this.sub(); if (now - this.pingAt > 5000) { this.pingAt = now; this.packet(0xC0, []); } if (now - this.inAt > 13000) this.reset();
  }
  end() { this.dead = true; clearTimeout(this.rt); const ws = this.ws; this.ws = null; this.up = false; try { ws?.close(); } catch (_) {} }
}

const LOST = 7000, YOUNG = 4500, AWAY = 60000, IDLE = 240000;

export function createLink({ onStatus = () => {}, onPeer = () => {}, onLost = () => {}, onBack = () => {}, onMessage = () => {}, holding = () => false } = {}) {
  let dev; try { dev = localStorage.kwDevice ||= uid(10); } catch (_) { dev = uid(10); }
  const ua = navigator.userAgent, touch = (navigator.maxTouchPoints || 0) > 1, name = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && touch) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : 'PC', desk = name === 'Mac' || name === 'PC' ? 1 : 0;
  let run = 0, id = '', root = '', oldRoot = '', brokers = [], state = 'off', timer = 0, t0 = 0, lastTick = 0, hiAt = 0, beatAt = 0, seen = new Map(), avoid = new Map(), target = null, peer = null, linkedAt = 0, heard = 0, heardMe = 0, graceUntil = 0, away = false, best = null, seq = 0, sess = '', pending = new Map(), got = new Set(), stalledUntil = 0, hiddenAt = 0;
  let pc = null, fast = null, sure = null, dAt = 0, rtcTry = 0, rtcAt = 0, epoch = 0, early = [], wasDirect = false;
  const directOk = () => !!sure && sure.readyState === 'open' && Date.now() - dAt < 3000;
  const api = { get id() { return id; }, get peer() { return peer && (state === 'linked' || state === 'lost') ? peer.id : null; }, get info() { return peer; }, get host() { return !!peer && id < peer.id; }, get state() { return state; }, get direct() { return directOk(); }, get online() { return brokers.some(b => b.up); }, get busy() { const now = Date.now(); return [...seen.values()].some(p => now - p.at < 5000 && p.b && p.b !== id); }, rtt: 0, play, send, stop, skip, hold, ready, poke, name };
  const status = (s, x = {}) => onStatus(s, { online: api.online, ...x });
  const inbox = p => root + 'p/' + p, up = () => brokers.filter(b => b.up);
  const pub = (topic, m, one) => { m.f = id; const s = JSON.stringify(m); if (one?.up) one.pub(topic, s); else up().forEach(b => b.pub(topic, s)); };
  const card = () => ({ d: dev, v: PROTO, a: Date.now() - t0, c: desk, n: name });
  const hi = () => pub(root + 'l', { k: 'hi', b: state === 'searching' ? '' : peer?.id || '', ...card() });
  /** h = I hear you, so the other phone knows its words arrive */
  const beat = to => { const now = Date.now(), p = seen.get(to), h = peer?.id === to && state !== 'searching' ? now - heard < 3000 : !!p && now - (p.beat || 0) < 3000, m = { k: 'b', h: h ? 1 : 0, t: now, z: Math.max(0, stalledUntil - now), w: document.hidden ? 1 : 0, ...card() }; if (p?.t || peer?.t) m.r = (peer?.id === to ? peer.t : p?.t) || 0; pub(inbox(to), m); if (peer?.id === to && sure?.readyState === 'open') try { sure.send(JSON.stringify(m)); } catch (_) {} };

  function play(key) {
    stop(true); const my = ++run; id = uid(12); sess = uid(5); root = 'kikeworld/a3/' + hash('kw:' + String(key || 'family').toUpperCase()) + '/'; oldRoot = root.replace('/a3/', '/a1/'); t0 = lastTick = Date.now(); hiAt = beatAt = 0; state = 'searching'; status('searching');
    const mine = f => (...a) => { if (my === run) f(...a); };
    brokers = BROKERS.map(u => new Broker(u, [root + 'l', oldRoot + 'l', inbox(id)], mine(receive), mine(() => { hiAt = beatAt = 0; status(state); })));
    timer = setInterval(mine(tick), 200);
  }

  /* ---- who to play with: the two phones that pressed the button most recently; a computer only when no phone shows up ---- */
  const weight = p => [desk + p.c, Math.max(Date.now() - t0, p.a + Date.now() - p.at)];
  function choose(now) {
    let w = null, pick = null;
    for (const [q, p] of seen) {
      if (now - p.at > 3500) { if (now - p.at > 15000) seen.delete(q); continue; } if (p.v !== PROTO || (p.b && p.b !== id) || avoid.get(p.d) > now || avoid.get(q) > now) continue;
      if (desk + p.c === 1 && Math.min(now - t0, p.a + now - p.at) < 1200) continue; const x = weight(p); if (!w || x[0] < w[0] || (x[0] === w[0] && (Math.abs(x[1] - w[1]) > 400 ? x[1] < w[1] : [id, q].sort().join() < [id, pick].sort().join()))) { w = x; pick = q; }
    }
    if (pick !== target) { if (target && state === 'searching') pub(inbox(target), { k: 'no' }); target = pick; beatAt = 0; } return pick;
  }

  function tick() {
    const now = Date.now(), gap = now - lastTick; lastTick = now;
    // This phone froze for a moment (building the 3D world, a locked screen): that silence was ours, not the other phone's.
    if (gap > 1200) { heard = Math.max(heard, Math.min(now, heard + gap)); heardMe = Math.max(heardMe, Math.min(now, heardMe + gap)); dAt = Math.min(now, dAt + gap); for (const p of seen.values()) { p.at += gap; p.beat = (p.beat || 0) + gap; } for (const b of brokers) b.inAt += Math.min(gap, 6000); }
    for (const b of brokers) b.tick(now);
    if (state === 'searching') {
      if (document.hidden) return; if (now - t0 > IDLE) { stop(true); status('idle'); return; }
      if (now - hiAt > (now - t0 < 15000 ? 450 : 1000)) { hiAt = now; hi(); } choose(now); if (target && now - beatAt > 300) { beatAt = now; beat(target); } return;
    }
    if (!peer) return; if (now - hiAt > 1500) { hiAt = now; hi(); } if (now - beatAt > 500) { beatAt = now; beat(peer.id); }
    if (state === 'linked') {
      for (const [n, m] of pending) if (now - m.at > (directOk() ? 400 : 900)) { if (++m.tries > 60) { pending.delete(n); continue; } m.at = now; ship(m.msg, true, m.tries > 1); }
      const limit = away ? holding() ? AWAY : 12000 : now - linkedAt < 4000 ? YOUNG : LOST, quiet = now - Math.min(heard, heardMe); if (quiet > limit && now > graceUntil) { gone(); return; }
      const d = directOk(); if (d !== wasDirect) { wasDirect = d; if (!d) rtcAt = now; status('linked', { host: api.host, direct: d }); } if (api.host && !d && now - linkedAt > 300 && now - rtcAt > 9000 && rtcTry < 4 && !away) direct();
    }
  }
  /** The other phone went silent. In a match we wait for it; in the lobby we simply look again. */
  function gone() { if (holding()) { state = 'lost'; best = null; hiAt = beatAt = 0; onLost('lost'); status('lost'); } else release('lost'); }
  function release(why) { const p = peer; peer = target = null; best = null; pending.clear(); shut(); away = false; state = 'searching'; t0 = Math.max(t0, Date.now() - 60000); hiAt = 0; if (p) onLost(why); if (state === 'searching') status('searching'); }

  function receive(topic, text, broker) {
    const m = JSON.parse(text); if (!m || typeof m !== 'object' || typeof m.f !== 'string') return; if (topic === oldRoot + 'l') { if (m.k === 'hi' && state === 'searching') status('searching', { old: true }); return; }
    if (m.f === id) { broker.echo = Date.now(); return; } handle(m, broker);
  }
  function note(m) { const now = Date.now(), p = seen.get(m.f) || {}; Object.assign(p, { at: now, a: +m.a || 0, d: String(m.d || ''), v: +m.v || 0, c: m.c ? 1 : 0, n: String(m.n || '').slice(0, 12) }); if (m.k === 'hi') p.b = String(m.b || ''); if (m.k === 'b') { p.beat = now; p.t = m.t; if (m.b === undefined) p.b = p.b && p.b !== id ? '' : p.b || ''; } seen.set(m.f, p); return p; }
  function handle(m, broker) {
    const now = Date.now(), mine = !!peer && m.f === peer.id && state !== 'searching';
    if (mine) { heard = now; away = !!m.w && m.k === 'b'; if (broker) best = broker; else dAt = now; }
    switch (m.k) {
      case 'hi': { const p = note(m); if (p.v > PROTO && state === 'searching') status('searching', { update: true }); // the other phone is free again or playing with someone else: it no longer has us
        if (mine && p.b !== id && (p.b || now - linkedAt > 2500)) { release('lost'); return; }
        // the same phone came back with the app reopened: forget its old self at once
        if (peer && !mine && m.d === peer.dev && m.d !== dev && state !== 'searching' && now - heard > 1500) { release('back'); return; }
        // a phone wants to play and we are only paired with a computer: phones first
        if (state === 'linked' && !holding() && !desk && peer.desk && !p.c && !p.b && p.v === PROTO && now - linkedAt > 1500) { pub(inbox(peer.id), { k: 'bye' }); avoid.set(peer.id, now + 60000); release('switch'); } return; }
      case 'gone': seen.delete(m.f); if (target === m.f) target = null; if (mine) release('left'); return;
      case 'no': if (mine) release('lost'); return;
      case 'bye': if (mine) { if (m.x) avoid.set(peer.dev, now + 20000); seen.delete(m.f); release('left'); } return;
      case 'b': {
        if (mine) { peer.t = m.t; if (m.h) heardMe = now; if (m.z) graceUntil = Math.max(graceUntil, now + Math.min(20000, +m.z)); if (m.r) { const r = now - m.r; if (r >= 0 && r < 20000) api.rtt = Math.round(api.rtt ? api.rtt * .7 + r * .3 : r); } if (state === 'lost' && m.h) { state = 'linked'; linkedAt = now; rtcTry = 0; rtcAt = now - 8000; onBack(); status('linked', { host: api.host, direct: directOk() }); } return; }
        const p = note(m); if (state !== 'searching' || document.hidden) { if (state !== 'off' && peer) pub(inbox(m.f), { k: 'hi', b: peer.id, ...card() }); return; }
        const had = target; if (choose(now) !== m.f) return; if (m.h) { linkTo(m.f, p); return; } if (had !== m.f || now - beatAt > 120) { beatAt = now; beat(m.f); } return; }
    }
    if (!mine) return;
    if (m.k === 'ack') { pending.delete(m.n); heardMe = now; return; }
    if (m.k === 'm') { if (m.r) ship({ k: 'ack', n: m.n }, true); if (got.has(m.n)) return; got.add(m.n); if (got.size > 900) got = new Set([...got].slice(-450)); if (m.c === '$sig') signal(m.d).catch(() => {}); else onMessage(m.c, m.d); }
  }
  function linkTo(q, p) {
    const now = Date.now(); peer = { id: q, dev: p.d, name: p.n, desk: p.c, t: p.t }; target = q; state = 'linked'; linkedAt = heard = heardMe = now; graceUntil = 0; away = false; best = null; pending.clear(); got.clear(); api.rtt = 0; shut(); early = []; epoch = 0; rtcTry = 0; rtcAt = now - 8400; wasDirect = false; beatAt = now; hiAt = now; beat(q); hi();
    onPeer({ host: api.host, id: q, name: p.n, desk: !!p.c }); if (state === 'linked') status('linked', { host: api.host, direct: false });
  }

  function ship(m, reliable, everywhere) {
    m.f = id; if (!peer) return; let sent = false; const ch = reliable ? sure : fast?.readyState === 'open' ? fast : sure; if (ch && ch.readyState === 'open' && (directOk() || everywhere)) { try { if (ch.bufferedAmount < 65536) { ch.send(JSON.stringify(m)); sent = directOk(); } } catch (_) {} }
    if (!sent || everywhere) pub(inbox(peer.id), m, everywhere ? null : best);
  }
  /** reliable = keep sending until the other phone confirms */
  function send(c, d, reliable = false) { if (!peer || state === 'searching' || state === 'off') return false; const m = { k: 'm', c, d, n: sess + (++seq) }; if (reliable) { m.r = 1; pending.set(m.n, { msg: m, at: Date.now(), tries: 0 }); } if (state === 'linked') ship(m, reliable); return true; }
  /** This phone is about to freeze for a moment (loading the match): ask the other one to be patient. */
  function hold(ms) { stalledUntil = Date.now() + ms; if (peer && state !== 'searching') beat(peer.id); }
  function ready() { stalledUntil = 0; if (peer && state !== 'searching') beat(peer.id); }
  /** Not the player I wanted: look for another one. */
  function skip() { if (!peer) return; pub(inbox(peer.id), { k: 'bye', x: 1 }); avoid.set(peer.dev, Date.now() + 60000); avoid.set(peer.id, Date.now() + 60000); release('skip'); }

  /* ---- direct connection, used only while it really delivers ---- */
  function shut() { const a = [fast, sure], p = pc; pc = fast = sure = null; dAt = 0; for (const c of a) if (c) { c.onclose = c.onmessage = c.onopen = null; try { c.close(); } catch (_) {} } if (p) { p.onicecandidate = p.ondatachannel = p.onconnectionstatechange = null; try { p.close(); } catch (_) {} } }
  function wire(ch, p) { if (ch.label === 'fast') fast = ch; else sure = ch; const from = peer?.id; ch.onmessage = e => { if (pc !== p) return; try { const m = JSON.parse(e.data); if (m?.f === from) handle(m, null); } catch (_) {} }; ch.onopen = () => { if (pc === p && ch === sure) { rtcTry = 0; beatAt = 0; } }; ch.onclose = () => { if (ch === sure) sure = null; else if (ch === fast) fast = null; }; }
  const sig = d => send('$sig', { ...d, e: epoch }, true);
  function connection() { shut(); if (typeof RTCPeerConnection === 'undefined') return null; const p = pc = new RTCPeerConnection({ iceServers: ICE }); p.onicecandidate = e => { if (e.candidate && pc === p) sig({ c: e.candidate.toJSON() }); }; p.ondatachannel = e => wire(e.channel, p); p.onconnectionstatechange = () => { if (pc === p && p.connectionState === 'failed') shut(); }; return p; }
  async function direct() { rtcTry++; rtcAt = Date.now(); epoch = Date.now(); early = []; const p = connection(); if (!p) return; wire(p.createDataChannel('fast', { ordered: false, maxRetransmits: 0 }), p); wire(p.createDataChannel('sure'), p); try { await p.setLocalDescription(await p.createOffer()); if (pc === p) sig({ s: { type: 'offer', sdp: p.localDescription.sdp } }); } catch (_) {} }
  async function signal(m) {
    const flush = p => { for (const c of early.splice(0)) if (c.e === epoch) p.addIceCandidate(c.c).catch(() => {}); };
    if (m.s?.type === 'offer') { if (api.host || m.e < epoch) return; epoch = m.e; const p = connection(); if (!p) return; await p.setRemoteDescription(m.s); await p.setLocalDescription(await p.createAnswer()); if (pc !== p) return; sig({ s: { type: 'answer', sdp: p.localDescription.sdp } }); flush(p); }
    else if (m.s?.type === 'answer') { const p = pc; if (p && m.e === epoch && p.signalingState === 'have-local-offer') { await p.setRemoteDescription(m.s); flush(p); } }
    else if (m.c) { if (m.e === epoch && pc?.remoteDescription) pc.addIceCandidate(m.c).catch(() => {}); else if (m.e >= epoch) early.push({ c: m.c, e: m.e }); }
  }

  /* ---- the phone locks, changes network or comes back ---- */
  function poke(hard) { for (const b of brokers) if (hard || !b.up) b.reset(); hiAt = beatAt = 0; rtcTry = 0; }
  document.addEventListener('visibilitychange', () => {
    if (state === 'off') return; if (document.hidden) { hiddenAt = Date.now(); if (state === 'searching') { pub(root + 'l', { k: 'gone' }); target = null; } else if (peer) beat(peer.id); return; }
    const slept = Date.now() - hiddenAt; if (state === 'searching') { t0 = Date.now(); seen.clear(); } poke(slept > 2500);
  });
  addEventListener('online', () => { if (state !== 'off') poke(true); });
  addEventListener('pageshow', e => { if (e.persisted && state !== 'off') poke(true); });
  addEventListener('pagehide', () => { if (state === 'searching') pub(root + 'l', { k: 'gone' }); });

  function stop(quiet) {
    run++; clearInterval(timer); if (state !== 'off' && id) { if (peer && state !== 'searching') { pub(inbox(peer.id), { k: 'bye' }); if (sure?.readyState === 'open') try { sure.send(JSON.stringify({ k: 'bye', f: id })); } catch (_) {} } pub(root + 'l', { k: 'gone' }); }
    const old = brokers, a = [fast, sure], p = pc; for (const c of a) if (c) c.onmessage = c.onclose = null; brokers = []; pc = fast = sure = null; setTimeout(() => { old.forEach(b => b.end()); try { a.forEach(c => c?.close()); p?.close(); } catch (_) {} }, 300);
    seen.clear(); avoid.clear(); pending.clear(); got.clear(); early = []; peer = target = best = null; away = false; stalledUntil = graceUntil = 0; api.rtt = 0; state = 'off'; if (!quiet) status('off');
  }
  return api;
}
