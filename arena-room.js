/* Rooms for the arena: up to six phones find each other with one tap.
   - Everybody says "I'm here, and I hear these phones" about once a second. A phone only counts when both hear each other.
   - The phone that has been in the room the longest leads (those already playing go before newcomers). If it leaves, the next
     one takes over by itself; the same happens while it is locked or in another app.
   - A phone that leaves, locks or closes the game stops being counted.
   Starts over public message relays (4G, hotspots, any Wi-Fi) and opens direct connections between phones when both networks
   allow it. Only game data travels: nicknames, colours and moves. Never video, voice or location. */
const PROTO = 5, MAX = 6;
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

const IDLE = 240000, AWAY = 60000;

export function createRoom({ onStatus = () => {}, onRoom = () => {}, onMessage = () => {}, holding = () => false } = {}) {
  let dev; try { dev = localStorage.kwDevice ||= uid(10); } catch (_) { dev = uid(10); } let tab; try { tab = sessionStorage.kwTab ||= uid(4); } catch (_) { tab = uid(4); } const full = dev + '.' + tab, base = d => String(d).split('.')[0];
  const ua = navigator.userAgent, touch = (navigator.maxTouchPoints || 0) > 1, name = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && touch) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : 'PC';
  let run = 0, id = '', root = '', brokers = [], state = 'off', timer = 0, t0 = 0, lastTick = 0, hiAt = 0, beatAt = 0, j = 0, settled = false, card = {}, info = { phase: 'lobby', match: '', played: 0 }, stalledUntil = 0, hiddenAt = 0, seq = 0, sess = '', changedAt = 0, sig = '', leader = '', aloneAt = 0;
  const peers = new Map(), pending = new Map(); let got = new Set();
  const up = () => brokers.filter(b => b.up), inbox = p => root + 'p/' + p, now = () => Date.now();
  const directOk = p => !!p?.sure && p.sure.readyState === 'open' && now() - p.dAt < 3000;
  const api = { get id() { return id; }, get dev() { return full; }, get state() { return state; }, get leader() { return leader; }, get isLeader() { return !!id && leader === id; }, get online() { return brokers.some(b => b.up); }, name, MAX, members, join, leave, send, setCard, setInfo, hold, ready, poke, base, stats: () => ({ direct: list().filter(directOk).length, total: list().length }) };
  const status = (s, x = {}) => onStatus(s, { online: api.online, ...x });
  const pub = (topic, m, one) => { m.f = id; const s = JSON.stringify(m); if (one?.up) one.pub(topic, s); else up().forEach(b => b.pub(topic, s)); };

  /** who is really here: heard by me, and hearing me */
  const alive = (p, t) => { const limit = p.away ? (holding() ? AWAY : 4000) : holding() ? 8500 : 5000; return (t - p.at < limit || t < p.grace) && (t - p.hears < limit || t < p.grace || p.away); };
  const list = () => [...peers.values()].filter(p => p.linked);
  const rank = (a, b) => (b.play - a.play) || (a.j - b.j) || (a.id < b.id ? -1 : 1);
  function members() { return [{ id, me: true, j, play: info.played, card, name, dev: full, direct: true, away: false, phase: info.phase, match: info.match, rtt: 0 }, ...list().map(p => ({ id: p.id, me: false, j: p.j, play: p.play, card: p.card, name: p.name, dev: p.dev, direct: directOk(p), away: p.away, phase: p.phase, match: p.match, rtt: p.rtt || 0 }))].sort(rank); }
  function hi() { const t = now(); hiAt = t; pub(root + 'l', { k: 'hi', d: full, v: PROTO, j, s: settled ? 1 : 0, n: name, c: card, hr: [...peers.values()].filter(p => t - p.at < 3000).map(p => p.id), w: document.hidden ? 1 : 0, z: Math.max(0, stalledUntil - t), g: info.phase, m: info.match, q: info.played }); }
  function setCard(c) { card = c; if (state === 'on') { hi(); check(true); } }
  function setInfo(phase, match = '') { if (info.phase === phase && info.match === match) return; info = { phase, match, played: info.played || (phase === 'game' ? 1 : 0) }; if (state === 'on') { changedAt = now(); hi(); check(); } }

  function join(key) {
    leave(true); const my = ++run; id = uid(10); sess = uid(4); t0 = lastTick = aloneAt = now(); j = t0; settled = false; root = 'kikeworld/a5/' + hash('kw:' + String(key || 'family').trim().toUpperCase()) + '/'; const old = ['a4', 'a3', 'a1'].map(q => root.replace('/a5/', '/' + q + '/') + 'l'); state = 'on'; leader = id; sig = ''; hiAt = beatAt = 0; changedAt = t0; info = { phase: 'lobby', match: '', played: 0 }; status('on');
    const mine = f => (...a) => { if (my === run) f(...a); };
    brokers = BROKERS.map(u => new Broker(u, [root + 'l', root + 'r', inbox(id), ...old], mine((topic, text, b) => { const m = JSON.parse(text); if (!m || typeof m !== 'object' || typeof m.f !== 'string') return; if (old.includes(topic)) { if (m.k === 'hi') status('on', { old: true }); return; } if (m.f === id) return; if (m.x && !m.x.includes(id)) return; handle(m, b); }), mine(() => { hiAt = 0; status('on'); })));
    timer = setInterval(mine(tick), 200); check(true);
  }

  function tick() {
    const t = now(), gap = t - lastTick; lastTick = t;
    // This phone froze for a moment (building the 3D world, a locked screen): that silence was ours.
    if (gap > 1200) { for (const p of peers.values()) { p.at = Math.min(t, p.at + gap); p.hears = Math.min(t, p.hears + gap); p.dAt = Math.min(t, p.dAt + gap); } for (const b of brokers) b.inAt += Math.min(gap, 6000); }
    for (const b of brokers) b.tick(t); if (!settled && t - t0 > 1300) { settled = true; hiAt = 0; } if (document.hidden && !holding()) return;
    if (t - hiAt > (t - changedAt < 5000 || !settled ? 420 : 950)) hi(); if (t - beatAt > 500) { beatAt = t; for (const p of list()) if (p.sure?.readyState === 'open') try { p.sure.send(JSON.stringify({ k: 'b', f: id, t, r: p.t || 0, h: t - p.at < 3000 ? 1 : 0, w: document.hidden ? 1 : 0 })); } catch (_) {} }
    for (const [n, q] of pending) { for (const x of q.need) if (!peers.get(x)?.linked && t - q.born > 12000) q.need.delete(x); if (!q.need.size) { pending.delete(n); continue; } if (t - q.at > (q.tries ? 900 : 550)) { if (++q.tries > 45) { pending.delete(n); continue; } q.at = t; ship(q.msg, [...q.need], true); } }
    check(); for (const p of list()) { const d = directOk(p); if (d !== p.was) { p.was = d; if (!d) p.tryAt = t; status('on', { direct: true }); } if (id < p.id && !d && t - p.since > 400 && t - p.tryAt > 9000 && p.tries < 4 && !p.away) direct(p); }
    if (peers.size) aloneAt = t; else if (t - aloneAt > IDLE) { leave(true); status('idle'); }
  }
  /** Works out who is in the room and who leads, and tells the game only when something changed. */
  function check(force) {
    const t = now(); for (const p of [...peers.values()]) { const ok = alive(p, t); if (ok && !p.linked) { p.linked = true; p.since = t; p.tryAt = t - 8700; p.tries = 0; changedAt = t; hiAt = 0; } else if (!ok && p.linked) { p.linked = false; shut(p); changedAt = t; } if (t - p.at > 20000 && !p.away) { shut(p); peers.delete(p.id); } }
    const m = members(), gone = x => { const p = peers.get(x.id); return p?.away && t - (p.awayAt || t) > 2500; }; leader = (m.find(x => !gone(x)) || m[0]).id; const inside = m.slice(0, MAX).some(x => x.me), s = JSON.stringify([leader, inside, m.map(x => [x.id, x.phase, x.match, x.away, x.card])]); if (s === sig && !force) return; sig = s; onRoom({ members: m.slice(0, MAX), leader, isLeader: leader === id, full: !inside });
  }

  function handle(m, broker) {
    const t = now(); let p = peers.get(m.f);
    if (m.k === 'gone') { if (p) { shut(p); peers.delete(m.f); check(); } return; }
    if (m.k === 'hi') {
      if (+m.v !== PROTO) { status('on', { [+m.v > PROTO ? 'update' : 'old']: true }); return; }
      if (!p) { // the same phone opened the app again: its old self is gone
        for (const q of [...peers.values()]) if (base(q.dev) === base(m.d) && (q.dev === m.d || t - q.at > 1300)) { shut(q); peers.delete(q.id); }
        if (peers.size > 24) return; p = { id: m.f, at: 0, hears: 0, dAt: 0, grace: 0, linked: false, since: 0, tries: 0, tryAt: 0, epoch: 0, early: [], rtt: 0, was: false }; peers.set(m.f, p); changedAt = t; if (t - hiAt > 60) hi(); }
      p.dev = String(m.d || ''); p.j = +m.j || 0; p.name = String(m.n || '').slice(0, 12); p.card = m.c && typeof m.c === 'object' ? m.c : {}; p.phase = String(m.g || 'lobby'); p.match = String(m.m || ''); p.play = m.q ? 1 : 0; if (!settled && m.s && p.j >= j) j = p.j + 1; if (m.z) p.grace = Math.max(p.grace, t + Math.min(20000, +m.z)); if (Array.isArray(m.hr) && m.hr.includes(id)) p.hears = t;
    }
    if (!p) return; p.at = t; if (broker) p.best = broker; else p.dAt = t; if ('w' in m) { if (m.w && !p.away) p.awayAt = t; p.away = !!m.w; }
    switch (m.k) {
      case 'hi': check(); return;
      case 'b': p.t = m.t; if (m.h) p.hears = t; if (m.r) { const r = t - m.r; if (r >= 0 && r < 20000) p.rtt = Math.round(p.rtt ? p.rtt * .7 + r * .3 : r); } return;
      case 'ack': { p.hears = t; const q = pending.get(m.n); if (q) { q.need.delete(m.f); if (!q.need.size) pending.delete(m.n); } return; }
      case 'm': if (m.r) ship({ k: 'ack', n: m.n }, [m.f], true); if (got.has(m.n)) return; got.add(m.n); if (got.size > 1600) got = new Set([...got].slice(-800)); if (m.c === '$sig') signal(p, m.d).catch(() => {}); else if (p.linked) onMessage(m.c, m.d, m.f); return;
    }
  }

  function ship(m, ids, sure, everywhere = sure) {
    m.f = id; const s = JSON.stringify(m), far = []; for (const x of ids) { const p = peers.get(x), ch = p && (sure ? p.sure : p.fast?.readyState === 'open' ? p.fast : p.sure); if (directOk(p) && ch?.readyState === 'open') try { if (ch.bufferedAmount < 65536) ch.send(s); continue; } catch (_) {} far.push(x); }
    if (!far.length) return; if (far.length === 1) { pub(inbox(far[0]), m, everywhere ? null : peers.get(far[0])?.best); return; } const b = peers.get(far[0])?.best, same = !everywhere && far.every(x => peers.get(x)?.best === b); pub(root + 'r', { ...m, x: far }, same ? b : null);
  }
  /** to: one id, several, or everybody. reliable: repeat until each phone confirms. */
  function send(c, d, { to = null, reliable = false } = {}) { if (state !== 'on') return; const ids = (to ? [].concat(to) : list().map(p => p.id)).filter(x => x !== id && peers.has(x)); if (!ids.length) return; const m = { k: 'm', c, d, n: sess + (++seq) }; if (reliable) { m.r = 1; pending.set(m.n, { msg: m, need: new Set(ids), at: now(), born: now(), tries: 0 }); } ship(m, ids, reliable, false); }
  /** This phone is about to freeze for a moment (loading the match): ask the others to be patient. */
  function hold(ms) { stalledUntil = now() + ms; if (state === 'on') hi(); }
  function ready() { stalledUntil = 0; if (state === 'on') hi(); }

  /* ---- direct connections, one per phone, used only while they really deliver ---- */
  function shut(p) { const a = [p.fast, p.sure], c = p.pc; p.pc = p.fast = p.sure = null; p.dAt = 0; for (const x of a) if (x) { x.onclose = x.onmessage = x.onopen = null; try { x.close(); } catch (_) {} } if (c) { c.onicecandidate = c.ondatachannel = c.onconnectionstatechange = null; try { c.close(); } catch (_) {} } }
  function wire(ch, p, c) { if (ch.label === 'fast') p.fast = ch; else p.sure = ch; ch.onmessage = e => { if (p.pc !== c) return; try { const m = JSON.parse(e.data); if (m?.f === p.id) handle(m, null); } catch (_) {} }; ch.onopen = () => { if (p.pc === c && ch === p.sure) { p.tries = 0; beatAt = 0; } }; ch.onclose = () => { if (ch === p.sure) p.sure = null; else if (ch === p.fast) p.fast = null; }; }
  const tell = (p, d) => send('$sig', { ...d, e: p.epoch }, { to: p.id, reliable: true });
  function connection(p) { shut(p); if (typeof RTCPeerConnection === 'undefined') return null; const c = p.pc = new RTCPeerConnection({ iceServers: ICE }); c.onicecandidate = e => { if (e.candidate && p.pc === c) tell(p, { c: e.candidate.toJSON() }); }; c.ondatachannel = e => wire(e.channel, p, c); c.onconnectionstatechange = () => { if (p.pc === c && c.connectionState === 'failed') shut(p); }; return c; }
  async function direct(p) { p.tries++; p.tryAt = p.epoch = now(); p.early = []; const c = connection(p); if (!c) return; wire(c.createDataChannel('fast', { ordered: false, maxRetransmits: 0 }), p, c); wire(c.createDataChannel('sure'), p, c); try { await c.setLocalDescription(await c.createOffer()); if (p.pc === c) tell(p, { s: { type: 'offer', sdp: c.localDescription.sdp } }); } catch (_) {} }
  async function signal(p, m) {
    const flush = c => { for (const x of p.early.splice(0)) if (x.e === p.epoch) c.addIceCandidate(x.c).catch(() => {}); };
    if (m.s?.type === 'offer') { if (id < p.id || m.e < p.epoch) return; p.epoch = m.e; const c = connection(p); if (!c) return; await c.setRemoteDescription(m.s); await c.setLocalDescription(await c.createAnswer()); if (p.pc !== c) return; tell(p, { s: { type: 'answer', sdp: c.localDescription.sdp } }); flush(c); }
    else if (m.s?.type === 'answer') { const c = p.pc; if (c && m.e === p.epoch && c.signalingState === 'have-local-offer') { await c.setRemoteDescription(m.s); flush(c); } }
    else if (m.c) { if (m.e === p.epoch && p.pc?.remoteDescription) p.pc.addIceCandidate(m.c).catch(() => {}); else if (m.e >= p.epoch) p.early.push({ c: m.c, e: m.e }); }
  }

  /* ---- the phone locks, changes network or comes back ---- */
  function poke(hard) { for (const b of brokers) if (hard || !b.up) b.reset(); hiAt = beatAt = 0; changedAt = now(); for (const p of peers.values()) p.tries = 0; }
  document.addEventListener('visibilitychange', () => {
    if (state !== 'on') return; if (document.hidden) { hiddenAt = now(); if (holding()) hi(); else pub(root + 'l', { k: 'gone' }); return; }
    const slept = now() - hiddenAt; aloneAt = now(); if (!holding()) { for (const p of peers.values()) shut(p); peers.clear(); check(); } else if (slept > 2500 && list().length) { j = now(); check(true); } poke(slept > 2500);
  });
  addEventListener('online', () => { if (state === 'on') poke(true); });
  addEventListener('pageshow', e => { if (e.persisted && state === 'on') poke(true); });
  addEventListener('pagehide', () => { if (state === 'on') pub(root + 'l', { k: 'gone' }); });

  function leave(quiet) {
    run++; clearInterval(timer); if (state === 'on') { pub(root + 'l', { k: 'gone' }); for (const p of list()) if (p.sure?.readyState === 'open') try { p.sure.send(JSON.stringify({ k: 'gone', f: id })); } catch (_) {} }
    const old = brokers, ps = [...peers.values()].map(p => [p.fast, p.sure, p.pc]); for (const a of ps) for (const c of a) if (c) c.onmessage = c.onclose = c.onconnectionstatechange = null; brokers = []; setTimeout(() => { old.forEach(b => b.end()); for (const a of ps) for (const c of a) try { c?.close(); } catch (_) {} }, 300);
    peers.clear(); pending.clear(); got.clear(); stalledUntil = 0; state = 'off'; leader = ''; sig = ''; if (!quiet) status('off');
  }
  return api;
}
