/* Kike World — what the two scanner helpers share: downloads that stay on the phone, and seeing where the cards are.
   Parts come from CollectorVision (HanClinto, AGPL-3.0, see NOTICE.txt); this file is shared under the same licence. */
export const here = f => new URL(f, import.meta.url).href, BOX = 'kw-pk-1';
export const SIZE = { 'ort.wasm': 12361745, 'cornelius.onnx': 4407545, 'milo.onnx': 5191100, 'numbers.onnx': 5445294, 'cards2.onnx': 1590143, list: 7000000 };
const busy = new Map();
export function big(name, part = () => {}) { if (!busy.has(name)) busy.set(name, take(name, part).finally(() => busy.delete(name))); return busy.get(name); }
async function take(name, part) {
  const box = await caches.open(BOX), key = here('./big/' + name), hit = await box.match(key); if (hit) { part(1); return hit.arrayBuffer(); }
  const r = await fetch(key); if (!r.ok) throw Error('download ' + name); const total = SIZE[name], rd = r.body.getReader(), bits = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; bits.push(value); n += value.length; part(Math.min(1, n / total)); }
  const blob = new Blob(bits); await box.put(key, new Response(blob, { headers: { 'content-type': 'application/octet-stream' } })).catch(() => {}); return blob.arrayBuffer();
}
export const only = async names => { const box = await caches.open(BOX); for (const n of names) await box.delete(here('./big/' + n)); };

/* ---------- pictures ---------- */
export const canvas = (w, h) => { const c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; return x; };
let cw = null;
export function area(im, x, y, w, h, ow, oh) { ow = Math.max(8, Math.round(ow)); oh = Math.max(8, Math.round(oh)); if (!cw || cw.canvas.width < ow || cw.canvas.height < oh) cw = canvas(Math.max(ow, cw?.canvas.width || 0), Math.max(oh, cw?.canvas.height || 0)); cw.drawImage(im, x, y, w, h, 0, 0, ow, oh); return cw.getImageData(0, 0, ow, oh); }
/* q: the four corners, clockwise from the card's own top left. A card may lie sideways or upside down and be seen from the side. */
export function shape(q) { const L = i => Math.hypot(q[i][0] - q[(i + 1) % 4][0], q[i][1] - q[(i + 1) % 4][1]), w = (L(0) + L(2)) / 2, h = (L(1) + L(3)) / 2; let pos = 0; for (let i = 0; i < 4; i++) { const a = q[(i + 3) % 4], b = q[i], c = q[(i + 1) % 4]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0) pos++; } return { w, h, r: w / h, ok: pos === 4 && w > 20 && w / h > .36 && w / h < 1.75 && Math.min(L(0), L(2)) / Math.max(L(0), L(2)) > .45 && Math.min(L(1), L(3)) / Math.max(L(1), L(3)) > .45 }; }
export const over = (a, b) => { const B = q => [Math.min(...q.map(p => p[0])), Math.min(...q.map(p => p[1])), Math.max(...q.map(p => p[0])), Math.max(...q.map(p => p[1]))], x = B(a), y = B(b), w = Math.min(x[2], y[2]) - Math.max(x[0], y[0]), h = Math.min(x[3], y[3]) - Math.max(x[1], y[1]); return w > 0 && h > 0 ? w * h / Math.min((x[2] - x[0]) * (x[3] - x[1]), (y[2] - y[0]) * (y[3] - y[1])) : 0; };
export const around = (q, k) => { const [x, y] = middle(q); return q.map(p => [x + (p[0] - x) * k, y + (p[1] - y) * k]); };
export const middle = q => [(q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4];
export const inside = (q, W, H) => { let n = 0; for (let a = 0; a < 6; a++) for (let b = 0; b < 8; b++) { const u = (a + .5) / 6, v = (b + .5) / 8, x = (q[0][0] * (1 - u) + q[1][0] * u) * (1 - v) + (q[3][0] * (1 - u) + q[2][0] * u) * v, y = (q[0][1] * (1 - u) + q[1][1] * u) * (1 - v) + (q[3][1] * (1 - u) + q[2][1] * u) * v; if (x > 0 && y > 0 && x < W && y < H) n++; } return n / 48; };
export function homo(q, W, H) { // from the straight card (W x H) to the picture
  const s = [[0, 0], [W, 0], [W, H], [0, H]], a = []; for (let i = 0; i < 4; i++) { const [x, y] = s[i], [u, v] = q[i]; a.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); }
  for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r; [a[c], a[p]] = [a[p], a[c]]; const k = a[c][c]; if (Math.abs(k) < 1e-12) return null; for (let j = c; j < 9; j++) a[c][j] /= k; for (let r = 0; r < 8; r++) if (r !== c && a[r][c]) { const f = a[r][c]; for (let j = c; j < 9; j++) a[r][j] -= f * a[c][j]; } } return a.map(r => r[8]);
}
export function warp(src, q, W, H, put) { // put(i, r, g, b)
  const m = homo(q, W, H); if (!m) return false; const { data: d, width: w, height: h } = src; let i = 0;
  for (let y = 0; y < H; y++) { let X = m[1] * (y + .5) + m[2], Y = m[4] * (y + .5) + m[5], Z = m[7] * (y + .5) + 1; for (let x = 0; x < W; x++, i++) { const u = x + .5, z = 1 / (m[6] * u + Z); let fx = (m[0] * u + X) * z - .5, fy = (m[3] * u + Y) * z - .5; if (fx < -5 || fy < -5 || fx > w + 4 || fy > h + 4) { put(i, 124, 116, 104); continue; } fx = fx < 0 ? 0 : fx > w - 1.001 ? w - 1.001 : fx; fy = fy < 0 ? 0 : fy > h - 1.001 ? h - 1.001 : fy; const ix = fx | 0, iy = fy | 0, ax = fx - ix, ay = fy - iy, p = (iy * w + ix) * 4, r = p + w * 4, A = (1 - ax) * (1 - ay), B = ax * (1 - ay), C = (1 - ax) * ay, E = ax * ay; put(i, d[p] * A + d[p + 4] * B + d[r] * C + d[r + 4] * E, d[p + 1] * A + d[p + 5] * B + d[r + 1] * C + d[r + 5] * E, d[p + 2] * A + d[p + 6] * B + d[r + 2] * C + d[r + 6] * E); } } return true;
}
export function cut(im, q, wide) { // the piece of the picture that holds the card, at most `wide` points across the card
  const xs = q.map(p => p[0]), ys = q.map(p => p[1]), x0 = Math.max(0, Math.min(...xs) - 4), y0 = Math.max(0, Math.min(...ys) - 4), x1 = Math.min(im.width, Math.max(...xs) + 4), y1 = Math.min(im.height, Math.max(...ys) + 4), k = Math.min(1, wide / shape(q).w), src = area(im, x0, y0, x1 - x0, y1 - y0, (x1 - x0) * k, (y1 - y0) * k), kx = src.width / (x1 - x0), ky = src.height / (y1 - y0); return { src, q: q.map(p => [(p[0] - x0) * kx, (p[1] - y0) * ky]) };
}
export const at = (q, u, v) => { const m = homo(q, 1, 1), z = m[6] * u + m[7] * v + 1; return [(m[0] * u + m[1] * v + m[2]) / z, (m[3] * u + m[4] * v + m[5]) / z]; };

/* Sees every card in the picture at once: turned any way, tilted, in an album pocket, or partly out of the picture. Trained for this app with drawn practice scenes. */
let eye = null, ce = null, ort = null; export let light = 128; export const seen = { light: 128 };
export async function openEye(o, bytes) { ort = o; eye = await o.InferenceSession.create(bytes, { executionProviders: ['wasm'] }); }
export async function spot(im, x0 = 0, y0 = 0, W = im.width, H = im.height, least = .3) {
  const k = 448 / Math.max(W, H), w = Math.max(32, Math.round(W * k / 32) * 32), h = Math.max(32, Math.round(H * k / 32) * 32), n = w * h; if (!ce || ce.canvas.width !== w || ce.canvas.height !== h) ce = canvas(w, h);
  ce.drawImage(im, x0, y0, W, H, 0, 0, w, h); const d = ce.getImageData(0, 0, w, h).data, x = new Float32Array(3 * n); let l = 0; for (let i = 0, j = 0; i < n; i++, j += 4) { x[i] = (d[j] / 255 - .45) * 4; x[n + i] = (d[j + 1] / 255 - .45) * 4; x[2 * n + i] = (d[j + 2] / 255 - .45) * 4; if (!(i & 31)) l += d[j + 1]; } seen.light = light = l / (n / 32);
  const o = await eye.run({ x: new ort.Tensor('float32', x, [1, 3, h, w]) }), y = o.y.data, [, , gh, gw] = o.y.dims, g = gh * gw, p = new Float32Array(g); for (let i = 0; i < g; i++) p[i] = 1 / (1 + Math.exp(-y[i])); const all = [];
  for (let a = 0; a < gh; a++) for (let b = 0; b < gw; b++) { const s = p[a * gw + b]; if (s < least) continue; let top = true, sum = 0; const q = new Float64Array(8), c0 = new Float64Array(8), at = (c, i, j, e) => e & 1 ? y[(1 + e) * g + c] * 64 + (j + .5) * 8 : y[(1 + e) * g + c] * 64 + (i + .5) * 8; for (let e = 0; e < 8; e++) c0[e] = at(a * gw + b, b, a, e);
    for (let j = Math.max(0, a - 1); j <= Math.min(gh - 1, a + 1); j++) for (let i = Math.max(0, b - 1); i <= Math.min(gw - 1, b + 1); i++) { const c = j * gw + i; if (p[c] > s) top = false; const z = p[c] * Math.exp(-2 * Math.max(-5, Math.min(3, y[9 * g + c]))); let m = 0, r = 0; for (let e = 0; e < 8; e++) { m += Math.abs(at(c, i, j, e) - c0[e]); r += Math.abs(at(c, i, j, (e + 4) % 8) - c0[e]); } sum += z; for (let e = 0; e < 8; e++) q[e] += z * at(c, i, j, r < m ? (e + 4) % 8 : e); } // neighbours may see the card the other way up: turn them the same way first
    if (top) all.push({ s, q: [0, 1, 2, 3].map(e => [q[e * 2] / sum * W / w + x0, q[e * 2 + 1] / sum * H / h + y0]), z: [0, 1, 2, 3].map(e => [q[e * 2] / sum, q[e * 2 + 1] / sum]) }); }
  const out = []; for (const c of all.sort((a, b) => b.s - a.s)) { const z = shape(c.q), m = middle(c.q); if (!z.ok || out.some(o => Math.hypot(m[0] - o.m[0], m[1] - o.m[1]) < Math.min(z.w, o.w) * .5 || over(c.q, o.q) > .62)) continue; out.push({ q: c.q, s: c.s, m, w: z.w, h: z.h, seen: inside(c.q, im.width, im.height), sig: mark(d, w, h, c.z) }); } return out;
}
/* a tiny summary of the colours of a card, to know it again in the next picture */
function mark(d, w, h, q) { const m = homo(q, 1, 1), N = 12, M = 16, s = new Float32Array(N * M * 3); if (!m) return s; for (let j = 0, i = 0; j < M; j++) for (let k = 0; k < N; k++, i++) for (let e = 0; e < 4; e++) { const u = .06 + .88 * (k + .25 + (e & 1) * .5) / N, v = .05 + .9 * (j + .25 + (e >> 1) * .5) / M, z = 1 / (m[6] * u + m[7] * v + 1), x = Math.round((m[0] * u + m[1] * v + m[2]) * z), y = Math.round((m[3] * u + m[4] * v + m[5]) * z), o = x < 0 || y < 0 || x >= w || y >= h ? -1 : (y * w + x) * 4; for (let c = 0; c < 3; c++) s[i * 3 + c] += o < 0 ? 115 : d[o + c]; }
  for (let c = 0; c < 3; c++) { let a = 0; for (let i = c; i < s.length; i += 3) a += s[i]; a /= N * M; for (let i = c; i < s.length; i += 3) s[i] -= a; } let z = 0; for (const a of s) z += a * a; z = 1 / Math.sqrt(z || 1); for (let i = 0; i < s.length; i++) s[i] *= z; return s; }
export function alike(a, b) { let d = 0, r = 0; const n = a.length / 3; for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { d += a[i * 3 + c] * b[i * 3 + c]; r += a[i * 3 + c] * b[(n - 1 - i) * 3 + c]; } return Math.max(d, r); }
/* The exact corners of one card that was roughly found: lay it flat with a wide margin, look at it up close, and carry the corners back to the picture. */
const EU = .3, EV = .22;
export async function tight(im, q0) {
  const v = flat(im, q0, 1, 220, EU, EV); if (!v) return { q: q0, sure: 0 };
  const c = [v.im.width / 2, v.im.height / 2], l = (await spot(v.im, 0, 0, v.im.width, v.im.height, .2)).map(f => ({ f, d: Math.hypot(f.m[0] - c[0], f.m[1] - c[1]) / v.w - f.s * .2 })).filter(x => x.d < .35 && x.f.w / v.w > .6 && x.f.w / v.w < 1.55).sort((a, b) => a.d - b.d)[0]; if (!l) return { q: q0, sure: 0 };
  const m = homo([at(q0, -EU, -EV), at(q0, 1 + EU, -EV), at(q0, 1 + EU, 1 + EV), at(q0, -EU, 1 + EV)], v.im.width, v.im.height), up = l.f.q[3][1] > l.f.q[0][1] ? l.f.q : [l.f.q[2], l.f.q[3], l.f.q[0], l.f.q[1]];
  const q = up.map(([x, y]) => { const d = m[6] * x + m[7] * y + 1; return [(m[0] * x + m[1] * y + m[2]) / d, (m[3] * x + m[4] * y + m[5]) / d]; }); return { q: shape(q).ok ? q : q0, sure: l.f.s };
}
/* Lays the card flat and straight, with a margin around it: from here on it does not matter how it was lying. */
export const MX = .16, MY = .13;
export function flat(im, q, from, fix, mx = MX, my = MY) { const s = shape(q), wide = Math.max(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), Math.hypot(q[2][0] - q[3][0], q[2][1] - q[3][1])), tall = Math.max(Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]), Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1])) * 63 / 88, real = Math.max(wide, tall) * (from || 1), w = fix || Math.round(Math.max(280, Math.min(800, real))), h = Math.round(w * 88 / 63), W = Math.round(w * (1 + 2 * mx)), H = Math.round(h * (1 + 2 * my)), big = [at(q, -mx, -my), at(q, 1 + mx, -my), at(q, 1 + mx, 1 + my), at(q, -mx, 1 + my)];
  if (!big.flat().every(Number.isFinite)) return null; const xs = big.map(p => p[0]), ys = big.map(p => p[1]), x0 = Math.max(0, Math.min(...xs) - 3), y0 = Math.max(0, Math.min(...ys) - 3), x1 = Math.min(im.width, Math.max(...xs) + 3), y1 = Math.min(im.height, Math.max(...ys) + 3); if (x1 - x0 < 8 || y1 - y0 < 8) return null; const k = Math.min(1, w * 1.15 / Math.max(wide, tall)), src = area(im, x0, y0, x1 - x0, y1 - y0, (x1 - x0) * k, (y1 - y0) * k), kx = src.width / (x1 - x0), ky = src.height / (y1 - y0), o = canvas(W, H), id = o.createImageData(W, H), d = id.data;
  if (!warp(src, big.map(p => [(p[0] - x0) * kx, (p[1] - y0) * ky]), W, H, (i, r, g, b) => { const j = i * 4; d[j] = r; d[j + 1] = g; d[j + 2] = b; d[j + 3] = 255; })) return null; o.putImageData(id, 0, 0); const a = W * mx / (1 + 2 * mx), b = H * my / (1 + 2 * my); return { im: o.canvas, q: [[a, b], [W - a, b], [W - a, H - b], [a, H - b]], w: W - 2 * a, h: H - 2 * b, src: real }; }
