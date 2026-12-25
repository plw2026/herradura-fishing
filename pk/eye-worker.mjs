/* Kike World — the one that watches: follows every card in the camera or the video, keeps the best views of each one and hands only those to the reader.
   A card is read a few times at most, and a video is watched once, plus one short second look at what went by too fast. Nothing leaves the phone. */
import * as ort from './ort.wasm.min.mjs';
import { here, big, only, openEye, tight, spot, seen, alike, flat, canvas, middle, over } from './see.mjs?v=2';
const post = (m, t) => self.postMessage(m, t || []);
let session = 0, port = null, G = [], nextId = 1, lag = 0, free = () => {}, halt = 0, watching = true, awake = () => {}, filmAt = 0, missed = null, pass = 0, prevT = 0;
const VIEWS = { live: 9, film: 4 }; // how many times one card may be read before it is left alone

async function load() { const [wasm, eye] = await Promise.all([big('ort.wasm'), big('cards2.onnx', v => post({ type: 'progress', ratio: v }))]); ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = { mjs: here('./ort-wasm-simd-threaded.mjs') }; ort.env.wasm.wasmBinary = wasm; await openEye(ort, eye); void only(['cards.onnx']); post({ type: 'ready' }); }

/* how crisp the print of the card is, at its real size */
const cz = canvas(160, 160), gz = new Float32Array(160 * 160);
function crisp(im, f) { const s = Math.min(160, f.w * .8, im.width, im.height), x = Math.max(0, Math.min(im.width - s, f.m[0] - s / 2)), y = Math.max(0, Math.min(im.height - s, f.m[1] - s / 2)); cz.drawImage(im, x, y, s, s, 0, 0, 160, 160); const d = cz.getImageData(0, 0, 160, 160).data; let a = 0, z = 0, e = 0; for (let i = 0, j = 0; i < 25600; i++, j += 4) { const v = gz[i] = (d[j] + 2 * d[j + 1] + d[j + 2]) / 4; a += v; z += v * v; } for (let y = 1; y < 159; y += 2) for (let x = 1; x < 159; x++) { const i = y * 160 + x, h = gz[i + 1] - gz[i - 1], v = gz[i + 160] - gz[i - 160]; e += h * h + v * v; } a /= 25600; return Math.sqrt(e / 12482 / (z / 25600 - a * a + 60)); }

/* one picture: where is every card, and is it one that was already being followed? */
async function glance(im, t, mode) {
  const W = im.width, H = im.height, dt = Math.min(400, t - prevT), F = (await spot(im)).filter(f => f.w > Math.min(W, H) * .07 && f.h > Math.min(W, H) * .07), alive = G.filter(g => t - g.t < 1000 && !g.lost), pairs = []; prevT = t;
  const cost = (g, f, sx = 0, sy = 0) => { const k = Math.min(400, t - g.t), d = Math.hypot(g.m[0] + g.vx * k + sx - f.m[0], g.m[1] + g.vy * k + sy - f.m[1]) / Math.max(1, Math.min(g.w, f.w) + Math.min(g.h, f.h)) * 2, z = Math.sqrt(f.w * f.h / (g.w * g.h)), c = alike(g.sig, f.sig); if (z < .6 || z > 1.65) return 99; if (c < .6 && g.seen > .95 && f.seen > .95 && g.crisp > .1) return 99; return d < .35 && c > .3 || d < .7 && c > .6 || d < 2.2 && c > .85 ? d + (1 - c) * .8 : 99; };
  const link = (sx, sy) => { pairs.length = 0; for (const g of alive) if (!g.f) for (const f of F) if (!f.g) { const c = cost(g, f, sx, sy); if (c < 9) pairs.push([c, g, f]); } pairs.sort((a, b) => a[0] - b[0]); for (const [, g, f] of pairs) if (!g.f && !f.g) { g.f = f; f.g = g; } };
  for (const g of alive) g.f = null; link(0, 0); const go = alive.filter(g => g.f); if (go.length && go.length < alive.length && F.some(f => !f.g)) { const mid = l => l.sort((a, b) => a - b)[l.length >> 1]; link(mid(go.map(g => g.f.m[0] - g.m[0] - g.vx * Math.min(400, t - g.t))), mid(go.map(g => g.f.m[1] - g.m[1] - g.vy * Math.min(400, t - g.t)))); } // the whole picture moved: the ones not found yet moved the same way
  for (const f of F) if (!f.g && f.s > .4) { const g = f.g = { id: nextId++, n: 0, t0: t, t, m: f.m, vx: 0, vy: 0, sig: f.sig, state: 'see', sent: 0, sentQ: 0, sentT: -1e9, top: 0, best: 0, wait: 0, seen: 0, crisp: 0, name: '', key: '', pass }; G.push(g); g.f = f; }
  const out = []; for (const f of F) { const g = f.g; if (!g) continue; const k = t - g.t; if (g.n && k > 0) { const a = .5; g.vx += ((f.m[0] - g.m[0]) / k - g.vx) * a; g.vy += ((f.m[1] - g.m[1]) / k - g.vy) * a; } g.t = t; g.n++; g.m = f.m; g.w = f.w; g.h = f.h; g.q = f.q; g.sig = f.sig; g.seen = f.seen; g.top = Math.max(g.top, f.seen);
    if (g.state === 'sure' && g.anchor && f.seen > .95 && alike(g.anchor, f.sig) < .5) { g.odd = (g.odd || 0) + 1; if (g.odd > 1) { g.lost = true; G.push(f.g = { ...g, id: nextId++, n: 1, t0: t, state: 'see', sent: 0, sentQ: 0, sentT: -1e9, best: 0, wait: 0, pend: null, name: '', key: '', lost: false, odd: 0, anchor: null, f: null, had: false }); } } else g.odd = 0; // another card was put in the same place
    keepView(f.g, f, im, t); out.push({ track: f.g.id, q: f.q.map(p => [p[0] / W, p[1] / H]), state: f.g.state === 'sure' ? 'sure' : f.g.state === 'off' ? 'off' : 'see', name: f.g.name, key: f.g.key, near: Math.min(1, f.w / Math.min(W, H)) }); }
  for (const g of G) g.f = null; await feed(t, mode); return out;
}
/* the best view so far of this card: whole, big, crisp and not moving */
function keepView(g, f, im, t) {
  if (g.state === 'off' || g.state === 'sure' && g.pics > 1) return; if (f.seen < .5) return; const c = crisp(im, f); g.rise = c > (g.crisp || 0) * 1.03; g.crisp = c; const v = Math.hypot(g.vx, g.vy) * 33 / f.w, Q = f.seen ** 3 * Math.min(1, Math.min(f.w, f.h) / 560) ** .8 * Math.min(1, c / .95) ** .9 * (1 / (1 + 4 * v)) * (.5 + .5 * Math.min(1, f.s / .8)); // the print gets sharper for about a second after the hand stops: the sharpest moment is the one to read
  if (g.state === 'sure' && Q < g.sentQ * 1.6) return; if (g.pend && Q < g.pend.Q * 1.04 || g.sent && (Q < g.sentQ * .6 || t - g.sentT < 150 && Q < g.sentQ * 1.15)) return;
  const M = .72, xs = f.q.map(p => p[0]), ys = f.q.map(p => p[1]), mw = (Math.max(...xs) - Math.min(...xs)) * M / 2, mh = (Math.max(...ys) - Math.min(...ys)) * M / 2, x0 = Math.floor(Math.max(0, Math.min(...xs) - mw)), y0 = Math.floor(Math.max(0, Math.min(...ys) - mh)), x1 = Math.ceil(Math.min(im.width, Math.max(...xs) + mw)), y1 = Math.ceil(Math.min(im.height, Math.max(...ys) + mh)), k = Math.min(1, 800 / Math.min(f.w, f.h)), w = Math.max(8, Math.round((x1 - x0) * k)), h = Math.max(8, Math.round((y1 - y0) * k)), x = canvas(w, h); x.drawImage(im, x0, y0, x1 - x0, y1 - y0, 0, 0, w, h);
  g.pend = { Q, t, im: x.canvas, q: f.q.map(p => [(p[0] - x0) * w / (x1 - x0), (p[1] - y0) * h / (y1 - y0)]), k, seen: f.seen, s: f.s, sig: f.sig, edge: x0 === 0 || y0 === 0 || x1 === im.width || y1 === im.height }; g.pendT = t; if (Q > g.best) { g.best = Q; g.bestT = t; }
}
async function send(g) { const p = g.pend; g.pend = null; const e = await tight(p.im, p.q), v = flat(p.im, e.q, 1 / p.k); if (!v) return; const b = v.im.transferToImageBitmap(); g.sent++; g.sentQ = Math.max(g.sentQ, p.Q); g.sentT = p.t; g.sentSig = p.sig; if (g.state === 'sure') { g.pics = (g.pics || 0) + 1; port.postMessage({ type: 'photo', gid: g.id, s: session, im: b, q: v.q }, [b]); return; } g.wait++; lag++; port.postMessage({ type: 'view', gid: g.id, s: session, im: b, q: v.q, w: v.w, h: v.h, src: v.src, seen: p.seen, score: p.s, sure: e.sure, t: p.t, t0: g.t0 }, [b]); }
/* who gets read now */
async function feed(t, mode, all) {
  const most = VIEWS[mode] || 4, room = mode === 'live' ? 2 : 3;
  for (const g of G) if (!g.lost && (all || t - g.t > (mode === 'live' ? 500 : 350))) g.lost = true;
  const l = G.filter(g => g.pend && !g.wait && (g.state === 'sure' ? g.lost || t - g.sentT > 1200 : g.state === 'see' && g.sent < most && (g.lost ? !g.sent || g.pend.seen > .6 : mode === 'film' ? t - Math.max(g.t0, g.sentT) > 600 && t - g.pendT > 260 && g.pend.seen > .8 && (!g.sent || g.pend.Q > g.sentQ * 1.1) || t - Math.max(g.t0, g.sentT) > 1500 : g.sent ? g.pend.Q > g.sentQ * 1.12 && t - g.sentT > 180 || t - g.sentT > (g.sent < 4 ? 420 : 1300) && g.pend.seen > .7 : g.n > 1 && (g.pend.seen > .93 && t - g.t0 > 90 && !g.rise || t - g.t0 > 600))));
  l.sort((a, b) => (a.state === 'sure') - (b.state === 'sure') || a.sent - b.sent || b.lost - a.lost || b.pend.Q - a.pend.Q); for (const g of l) { if (lag >= room && !all) break; await send(g); }
  G = G.filter(g => { if (!g.lost) { if (g.state === 'see' && g.sent >= most && !g.wait) g.state = 'off'; return true; } if (g.wait || g.pend && g.state === 'see' && g.sent < most && (!g.sent || g.pend.seen > .6)) return true; if (g.state !== 'sure' && g.sent) port.postMessage({ type: 'gone', gid: g.id, s: session, later: !!missed }); if (missed && g.state !== 'sure' && !g.had && g.top > .5 && g.n > 1) missed.push(g); return false; });
}
function heard(m) { if (m.type !== 'read') return; lag = Math.max(0, lag - 1); const g = G.find(g => g.id === m.gid); if (g) { g.wait = Math.max(0, g.wait - 1); g.had = m.had; if (m.state === 'sure') { g.state = 'sure'; g.name = m.name; g.key = m.key; g.anchor = g.sentSig; g.pend = null; } } free(); }
const calmDown = n => lag <= n ? null : new Promise(r => { free = () => { if (lag <= n) { free = () => {}; r(); } }; });
async function drain(mode) { for (let i = 0; i < 12 && G.length; i++) { await feed(1e15, mode, true); await calmDown(0); if (halt === session) return; } G = []; }

const look = (im, max) => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = new OffscreenCanvas(Math.round(im.width * k), Math.round(im.height * k)), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); return c.transferToImageBitmap(); };
async function frame(m) { const t0 = performance.now(), im = m.image, cards = await glance(im, m.t, m.mode), view = m.show ? look(im, 1700) : null; im.close(); post({ type: 'frame', id: m.id, s: session, t: m.t, cards, light: seen.light, ms: Math.round(performance.now() - t0), ...(view && { view }), ...m.tell }, view ? [view] : []); if (m.mode === 'film') for (let i = 0; i < 40 && halt !== session && G.filter(g => g.lost && g.pend && g.state === 'see').length > 5; i++) { await calmDown(1); await feed(m.t, 'film'); } return cards; } // the reader is behind: the video waits for it

/* ---------- a whole video, without needing the page in front ---------- */
async function film(m) {
  const { openFilm, play } = await import('./film.mjs'); let v; try { v = await openFilm(m.file); } catch (e) { post({ type: 'film-no', s: m.s, why: String(e?.message || e) }); return false; }
  post({ type: 'film', s: m.s, len: v.len, W: v.W, H: v.H, codec: v.cfg.codec }); const over = () => halt === m.s, D = v.len; let at = Math.max(0, Math.min(D - .5, m.from || 0)), tries = 0, prev = null, looked = 0; missed = []; pass = 0;
  const k = Math.min(1, 2880 / Math.max(v.W, v.H)), w = Math.round(v.W * k), h = Math.round(v.H * k), upright = f => { const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.translate(w / 2, h / 2); x.rotate(v.turn * Math.PI / 2); const a = v.turn & 1 ? h : w, b = v.turn & 1 ? w : h; x.drawImage(f, -a / 2, -b / 2, a, b); return c.transferToImageBitmap(); };
  const moved = g => { if (!prev) return 99; let d = 0; for (let i = 0; i < 9216; i += 5) d += Math.abs(g[i] - prev[i]); return d / 1844; };
  const use = async (f, t, g) => { const still = moved(g) < 1.3 && G.every(c => c.lost || c.state !== 'see'); if (!pass) at = t; if (still) { for (const c of G) if (!c.lost) c.t = Math.max(c.t, t * 1000); prevT = t * 1000; if (++looked % 8 === 0) post({ type: 'film-at', s: m.s, at: t, len: D, pass }); return; } prev = g.slice(); await frame({ id: 1, t: t * 1000, mode: 'film', image: upright(f), show: watching, tell: { at: t, len: D, pass } }); };
  const go = async (a, b, win) => { for (let from = a, stuck = 0, was = -1; ;) { try { return await play(v, from, b, win, use, over); } catch (e) { if (over()) return false; stuck = at > was + .05 ? 0 : stuck + 1; was = at; if (pass && stuck >= 2) return true; if (stuck >= (watching ? 2 : 5) || ++tries > 60) { filmAt = at; throw e; } post({ type: 'film-wait', s: m.s, why: String(e?.message || e) }); if (!watching) await new Promise(r => { awake = r; setTimeout(r, 20000); }); else await new Promise(r => setTimeout(r, 500)); from = pass ? a : at; } } };
  try {
    if (!await go(at, D, () => .11)) return true; await drain('film'); if (over()) return true;
    // one short second look, only where a card went by and could not be read, and never longer than a quarter of the video
    const list = missed.filter(g => !g.had).sort((a, b) => b.best - a.best), room = Math.min(20, Math.max(4, D * .25)), part = []; missed = null; pass = 1; let sum = 0; for (const g of list) { const c = (g.bestT ?? (g.t0 + g.t) / 2) / 1000, a = Math.max(0, g.t0 / 1000 - .05, c - .5), b = Math.min(D, g.t / 1000 + .05, c + .5); if (b - a < .03 || sum + b - a > room) continue; sum += b - a; part.push([a, b]); }
    const l = part.sort((a, b) => a[0] - b[0]).reduce((l, x) => { const p = l[l.length - 1]; if (p && x[0] <= p[1] + .15) p[1] = Math.max(p[1], x[1]); else l.push([...x]); return l; }, []); let i = 0;
    for (const [a, b] of l) { prev = null; post({ type: 'film-at', s: m.s, at: D, len: D, pass: 1, i: ++i, n: l.length }); if (!await go(a, b, () => .034)) return true; await drain('film'); }
    return true;
  } finally { missed = null; pass = 0; }
}
let line = Promise.resolve(); self.onmessage = ({ data: m }) => { if (m.type === 'halt') { halt = m.s; awake(); free(); return; } if (m.type === 'see') { watching = m.on; if (m.on) awake(); return; } line = line.then(async () => {
  if (m.type === 'init') { port = m.port; port.onmessage = e => heard(e.data); await load(); }
  else if (m.type === 'start') { session = m.s; G = []; lag = 0; missed = null; pass = 0; prevT = 0; port.postMessage({ type: 'start', s: m.s }); }
  else if (m.type === 'frame') await frame(m);
  else if (m.type === 'film') { try { if (!await film(m)) return; } catch (e) { post({ type: 'film-no', s: m.s, why: String(e.message || e), at: filmAt }); return; } post({ type: 'film-end', s: m.s, halted: halt === m.s }); }
  else if (m.type === 'end') { if (halt !== session) await drain('live'); port.postMessage({ type: 'end', s: session }); }
}).catch(e => { if (m.image) try { m.image.close(); } catch (_) {} post({ type: 'error', on: m.type, id: m.id, s: m.s, message: String(e?.message || e) }); }); };
