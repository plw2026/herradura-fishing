/* Kike World — reads trading cards on the phone itself; no picture leaves the device.
   Finding the card and comparing its picture: models and ideas from CollectorVision (HanClinto, AGPL-3.0, see NOTICE.txt); this file is shared under the same licence.
   Reading the little number: PP-OCRv4 (PaddlePaddle, Apache-2.0). */
import * as ort from './ort.wasm.min.mjs';
const here = f => new URL(f, import.meta.url).href, BOX = 'kw-pk-1', D = 128, DET = 384, EMB = 448, MEAN = [.485, .456, .406], STD = [.229, .224, .225];
const post = (m, t) => self.postMessage(m, t || []);
let det, emb, num, eye, cat = null, facts = null, busyLoad = null, tracks = [], nextId = 1, session = 0;

/* ---------- downloads: kept on the phone after the first time ---------- */
async function big(name, part) {
  const box = await caches.open(BOX), key = here('./big/' + name), hit = await box.match(key); if (hit) { part(1); return hit.arrayBuffer(); }
  const r = await fetch(key); if (!r.ok) throw Error('download ' + name); const total = SIZE[name], rd = r.body.getReader(), bits = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; bits.push(value); n += value.length; part(Math.min(1, n / total)); }
  const blob = new Blob(bits); await box.put(key, new Response(blob, { headers: { 'content-type': 'application/octet-stream' } })).catch(() => {}); return blob.arrayBuffer();
}
const SIZE = { 'ort.wasm': 12361745, 'cornelius.onnx': 4407545, 'milo.onnx': 5191100, 'numbers.onnx': 5445294, 'cards.onnx': 1590143, list: 7000000 };
async function load(opt) {
  const got = {}, sum = Object.values(SIZE).reduce((a, b) => a + b, 0) + (opt.jp ? SIZE.list : 0), tell = (k, v, s) => { got[k] = v * (s || SIZE[k]); post({ type: 'progress', ratio: Object.values(got).reduce((a, b) => a + b, 0) / sum }); };
  const [wasm, a, b, c, e] = await Promise.all(['ort.wasm', 'cornelius.onnx', 'milo.onnx', 'numbers.onnx', 'cards.onnx'].map(n => n === 'cards.onnx' ? big(n, v => tell(n, v)).catch(() => null) : big(n, v => tell(n, v)))); // without internet right after an update, the reader still works the way it did before
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = { mjs: here('./ort-wasm-simd-threaded.mjs') }; ort.env.wasm.wasmBinary = wasm;
  const o = { executionProviders: ['wasm'] }; det = await ort.InferenceSession.create(a, o); emb = await ort.InferenceSession.create(b, o); num = await ort.InferenceSession.create(c, o); eye = e && await ort.InferenceSession.create(e, o);
  facts = facts || makeFacts(await (await fetch(here('./cards.json'))).json());
  const lists = opt.list ? [opt.list] : [await list('pokemon', v => tell('list', v))]; if (opt.jp) lists.push(await list('pokemon-japan', v => tell('jp', v, SIZE.list)));
  cat = join(lists); post({ type: 'ready', rows: cat.n, matched: cat.known, miss: opt.debug ? cat.rows.filter((r, i) => !cat.info[i].f).map(r => r.slice(1, 4).join(' | ')) : null });
}
/* The list of every card and the fingerprint of its picture. Refreshed every two weeks when there is internet. */
async function list(game, part) {
  const box = await caches.open(BOX), k1 = here('./big/' + game + '.json'), k2 = here('./big/' + game + '.bin'), h = await box.match(k1), saved = h && { head: await h.json(), bin: await (await box.match(k2))?.arrayBuffer() };
  const old = saved?.bin && saved.bin.byteLength === saved.head.rows.length * D * 2; if (old && (!navigator.onLine || Date.now() - saved.head.at < 12096e5)) { part(1); return { rows: saved.head.rows, vec: new Uint16Array(saved.bin) }; }
  try {
    const { BrowserCatalogV2 } = await import('./catalog-v2.mjs'); part(.1); const c = await BrowserCatalogV2.forGame(game, { cache: null }); part(.95);
    const rows = [], keep = []; c.records.forEach((r, i) => { const m = r.metadata || {}, n = m.collector_number || ''; if (r.faceIndex || (!n && !/energy/i.test(r.name)) || /code card|booster|\bbox\b|\btin\b|theme deck|elite trainer/i.test(r.name)) return; rows.push([r.id, r.name, n, m.set || '', m.rarity || '']); keep.push(i); });
    const vec = new Uint16Array(rows.length * D); keep.forEach((i, j) => vec.set(c.embeddings.subarray(i * D, i * D + D), j * D));
    await box.put(k2, new Response(vec.buffer.slice(0))).then(() => box.put(k1, new Response(JSON.stringify({ at: Date.now(), rows })))).catch(() => {}); part(1); return { rows, vec };
  } catch (e) { if (old) { part(1); return { rows: saved.head.rows, vec: new Uint16Array(saved.bin) }; } throw e; }
}
const half = (() => { const t = new Float32Array(65536); for (let v = 0; v < 65536; v++) { const s = v & 32768 ? -1 : 1, e = v >> 10 & 31, f = v & 1023; t[v] = e === 0 ? s * 2 ** -14 * f / 1024 : e === 31 ? 0 : s * 2 ** (e - 15) * (1 + f / 1024); } return t; })();

/* ---------- which card is which: the picture list and the facts file name things differently ---------- */
const plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
const nums = s => { const m = String(s || '').toUpperCase().replace(/\s/g, '').match(/^([A-Z]*)0*(\d+)([A-Z]*)(?:\/([A-Z]*)0*(\d+))?/); return m ? [m[1] + m[2] + m[3], m[5] ? +m[5] : 0] : [String(s || '').toUpperCase(), 0]; };
const short = n => String(n).replace(/\s*[-–]\s*[A-Z]*\d+[a-z]?(\/[A-Z]*\d+)?.*$/i, '').replace(/\s*[([].*$/, '').trim();
function makeFacts(j) {
  const by = new Map(), sets = new Map(), code = new Map(); j.sets.forEach((s, si) => { if (/^[A-Z0-9]{3}$/.test(s[6]) && s[5] > 2022) code.set(s[0], s[6]); const mine = []; sets.set(plain(s[1]), mine); for (const c of j.cards[si]) { const [n] = nums(c[0]), o = { id: s[0] + '-' + c[0], name: c[1], num: c[0], total: s[3], set: s[1], sid: s[0], year: s[5], rar: j.rarity[c[2] || 0], kind: j.type[c[3] || 0], hp: c[4] || 0, stage: j.stage[c[5] || 0], dex: c[6] || 0, from: c[7] || '', p: plain(c[1]), sp: plain(s[1]) }; mine.push(o); for (const k of [n + '/' + s[3], n]) { if (!by.has(k)) by.set(k, []); by.get(k).push(o); } } });
  return { by, sets, code };
}
function fact(row) {
  const [n, tot] = nums(row[2]), nm = plain(short(row[1])), set = plain(row[3].replace(/^[A-Z0-9]+\s*:\s*/, '')), w = nm.split(' ')[0], same = c => c.p === nm ? 3 : c.p.startsWith(nm) || nm.startsWith(c.p) ? 2 : c.p.split(' ').includes(w) || nm.split(' ').includes(c.p.split(' ')[0]) ? 1 : 0;
  const digits = n.replace(/\D/g, ''), mine = (facts.sets.get(set) || []).filter(c => same(c) > 1), home = mine.find(c => nums(c.num)[0] === n) || digits && mine.find(c => nums(c.num)[0].replace(/_.*$/, '').replace(/\D/g, '') === digits); if (home) return home;
  const year = +(row[3].match(/\b(?:19|20)\d\d\b/) || [0])[0]; let best = null, top = 0; for (const c of (tot && facts.by.get(n + '/' + tot)) || facts.by.get(n) || []) { const a = same(c); if (!a) continue; const b = c.sp === set ? 3 : set && (set.includes(c.sp) || c.sp.includes(set)) || (/promo/.test(set) && /promo/.test(c.sp)) || year && year === c.year ? 2 : 0; if (!tot && !b && !/[A-Z]/.test(n)) continue; const s = a * 2 + b; if (s > top) { top = s; best = c; } } return best;
}
function join(lists) {
  const rows = lists.flatMap((l, i) => l.rows.map(r => [...r, i])), vec = new Float32Array(rows.length * D); let at = 0; for (const l of lists) { for (let i = 0; i < l.vec.length; i++) vec[at++] = half[l.vec[i]]; }
  const by = new Map(); let known = 0; const info = rows.map((r, i) => { const f = r[5] ? null : fact(r), [n, t] = nums(r[2]); if (f) known++; const k = n + '/' + t; if (!by.has(k)) by.set(k, []); by.get(k).push(i); return { f, n, t, odd: /deck exclusive|prerelease|staff|stamp|league|battle academy|jumbo|championship|play pokemon|miscellaneous|burger|trick or trade|mcdonald/i.test(r[3] + ' ' + r[1]) }; });
  const tps = new Map(); info.forEach((o, i) => { if (!o.f || o.odd || /shadowless|\(cosmos|trainer kit/i.test(rows[i][1] + rows[i][3])) return; if (!tps.has(o.f.id)) tps.set(o.f.id, []); tps.get(o.f.id).push(+rows[i][0]); }); // TCGplayer's product numbers of each card, to make sure that a price is this card's
  return { rows, vec, info, by, tps, n: rows.length, known };
}
function describe(i) {
  const r = cat.rows[i], f = cat.info[i].f, jp = r[5] === 1; if (f) return { key: f.id, tps: cat.tps.get(f.id) || [], name: f.name, num: f.num, total: f.total, set: f.set, sid: f.sid, year: f.year, rar: f.rar || r[4], kind: f.kind, hp: f.hp, stage: f.stage, dex: f.dex, from: f.from };
  const [a, b] = String(r[2]).split('/'); return { key: 't-' + r[0], tps: [+r[0]], name: short(r[1]) || r[1], num: a || '', total: +(b || '').replace(/\D/g, '') || 0, set: r[3].replace(/^[A-Z0-9]+\s*:\s*/, ''), sid: (jp ? 'jp-' : 't-') + plain(r[3]).replace(/ /g, '-'), year: 0, rar: r[4], kind: '', hp: 0, stage: '', dex: 0, from: '', jp };
}
const same = (i, j) => { const a = cat.info[i], b = cat.info[j]; return i === j || (a.f && a.f === b.f) || (a.n === b.n && a.t === b.t && plain(short(cat.rows[i][1])) === plain(short(cat.rows[j][1])) && cat.rows[i][5] === cat.rows[j][5]); };
function search(q, k) { const s = new Float32Array(k).fill(-9), at = new Int32Array(k).fill(-1), v = cat.vec; for (let r = 0, o = 0; r < cat.n; r++, o += D) { let d = 0; for (let c = 0; c < D; c += 4) d += v[o + c] * q[c] + v[o + c + 1] * q[c + 1] + v[o + c + 2] * q[c + 2] + v[o + c + 3] * q[c + 3]; if (d <= s[k - 1]) continue; let p = k - 1; while (p && d > s[p - 1]) { s[p] = s[p - 1]; at[p] = at[p - 1]; p--; } s[p] = d; at[p] = r; } return Array.from(at, (i, j) => [i, s[j]]).filter(x => x[0] >= 0); }
const score = (q, i) => { let d = 0; for (let c = 0, o = i * D; c < D; c++) d += cat.vec[o + c] * q[c]; return d; };

/* ---------- pictures ---------- */
const canvas = (w, h) => { const c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; return x; };
const cd = canvas(DET, DET); let cw = null;
function area(im, x, y, w, h, ow, oh) { ow = Math.max(8, Math.round(ow)); oh = Math.max(8, Math.round(oh)); if (!cw || cw.canvas.width < ow || cw.canvas.height < oh) cw = canvas(Math.max(ow, cw?.canvas.width || 0), Math.max(oh, cw?.canvas.height || 0)); cw.drawImage(im, x, y, w, h, 0, 0, ow, oh); return cw.getImageData(0, 0, ow, oh); }
const inD = new Float32Array(3 * DET * DET), inE = new Float32Array(3 * EMB * EMB), LUT = [0, 1, 2].map(c => Float32Array.from({ length: 256 }, (_, v) => (v / 255 - MEAN[c]) / STD[c]));
function order(p, W, H) { // corners clockwise with a short side on top
  const cx = (p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, cy = (p[0][1] + p[1][1] + p[2][1] + p[3][1]) / 4, q = p.map(a => [a[0] * W, a[1] * H]).sort((a, b) => Math.atan2(a[1] - cy * H, a[0] - cx * W) - Math.atan2(b[1] - cy * H, b[0] - cx * W));
  let s = 0; for (let i = 1; i < 4; i++) if (q[i][0] + q[i][1] < q[s][0] + q[s][1]) s = i; const o = [0, 1, 2, 3].map(i => q[(s + i) % 4]), L = i => Math.hypot(o[i][0] - o[(i + 1) % 4][0], o[i][1] - o[(i + 1) % 4][1]); return L(0) + L(2) > L(1) + L(3) ? [o[3], o[0], o[1], o[2]] : o;
}
function shape(q) { const L = i => Math.hypot(q[i][0] - q[(i + 1) % 4][0], q[i][1] - q[(i + 1) % 4][1]), w = (L(0) + L(2)) / 2, h = (L(1) + L(3)) / 2; let pos = 0; for (let i = 0; i < 4; i++) { const a = q[(i + 3) % 4], b = q[i], c = q[(i + 1) % 4]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0) pos++; } return { w, h, r: w / h, ok: pos === 4 && w > 20 && w / h > .5 && w / h < .95 && Math.min(L(0), L(2)) / Math.max(L(0), L(2)) > .6 && Math.min(L(1), L(3)) / Math.max(L(1), L(3)) > .6 }; }
let light = 128, dbg = false, misses = 0;
async function find(im, x, y, w, h, whole) {
  cd.drawImage(im, x, y, w, h, 0, 0, DET, DET); const d = cd.getImageData(0, 0, DET, DET).data, n = DET * DET; let l = 0; for (let i = 0, j = 0; i < n; i++, j += 4) { inD[i] = LUT[0][d[j]]; inD[n + i] = LUT[1][d[j + 1]]; inD[2 * n + i] = LUT[2][d[j + 2]]; if (!(i & 31)) l += d[j + 1]; } if (whole) light = l / (n / 32);
  const o = await det.run({ image: new ort.Tensor('float32', inD, [1, 3, DET, DET]) }), c = o.corners.data, sharp = o.sharpness.data[0], q = order([0, 2, 4, 6].map(i => [Math.min(1, Math.max(0, c[i])), Math.min(1, Math.max(0, c[i + 1]))]), w, h).map(p => [p[0] + x, p[1] + y]), s = shape(q);
  return { q, sharp, w: s.w, h: s.h, ok: s.ok && sharp > .02 };
}
/* Sees every card in the picture at once, also in the pockets of an album page and when a corner is out of the picture. Trained for this app with drawn practice scenes. */
let ce = null;
async function spot(im, x0 = 0, y0 = 0, W = im.width, H = im.height) {
  if (!eye) return [];
  const k = 448 / Math.max(W, H), w = Math.max(32, Math.round(W * k / 32) * 32), h = Math.max(32, Math.round(H * k / 32) * 32), n = w * h; if (!ce || ce.canvas.width !== w || ce.canvas.height !== h) ce = canvas(w, h);
  ce.drawImage(im, x0, y0, W, H, 0, 0, w, h); const d = ce.getImageData(0, 0, w, h).data, x = new Float32Array(3 * n); let l = 0; for (let i = 0, j = 0; i < n; i++, j += 4) { x[i] = (d[j] / 255 - .45) * 4; x[n + i] = (d[j + 1] / 255 - .45) * 4; x[2 * n + i] = (d[j + 2] / 255 - .45) * 4; if (!(i & 31)) l += d[j + 1]; } light = l / (n / 32);
  const o = await eye.run({ x: new ort.Tensor('float32', x, [1, 3, h, w]) }), y = o.y.data, [, , gh, gw] = o.y.dims, g = gh * gw, p = new Float32Array(g); for (let i = 0; i < g; i++) p[i] = 1 / (1 + Math.exp(-y[i])); const all = [];
  for (let a = 0; a < gh; a++) for (let b = 0; b < gw; b++) { const s = p[a * gw + b]; if (s < .3) continue; let top = true, sum = 0; const q = new Float64Array(8); for (let j = Math.max(0, a - 1); j <= Math.min(gh - 1, a + 1); j++) for (let i = Math.max(0, b - 1); i <= Math.min(gw - 1, b + 1); i++) { const c = j * gw + i; if (p[c] > s) top = false; const z = p[c] * Math.exp(-2 * Math.max(-5, Math.min(3, y[9 * g + c]))); sum += z; for (let e = 0; e < 4; e++) { q[e * 2] += z * (y[(1 + e * 2) * g + c] * 64 + (i + .5) * 8); q[e * 2 + 1] += z * (y[(2 + e * 2) * g + c] * 64 + (j + .5) * 8); } } if (top) all.push({ s, q: [0, 1, 2, 3].map(e => [q[e * 2] / sum * W / w + x0, q[e * 2 + 1] / sum * H / h + y0]) }); }
  const out = []; for (const c of all.sort((a, b) => b.s - a.s)) { const z = shape(c.q), m = middle(c.q); if (!z.ok || out.some(o => Math.hypot(m[0] - o.m[0], m[1] - o.m[1]) < Math.min(z.w, o.w) * .5 || over(c.q, o.q) > .5)) continue; out.push({ q: c.q, s: c.s, m, w: z.w, h: z.h, ok: true, sharp: .02 + c.s * .04, seen: inside(c.q, im.width, im.height), cut: Math.min(c.q[0][0], c.q[3][0], c.q[0][1], c.q[1][1]) < 2 || Math.max(c.q[1][0], c.q[2][0]) > im.width - 2 || Math.max(c.q[2][1], c.q[3][1]) > im.height - 2 }); } return out;
}
const over = (a, b) => { const B = q => [Math.min(...q.map(p => p[0])), Math.min(...q.map(p => p[1])), Math.max(...q.map(p => p[0])), Math.max(...q.map(p => p[1]))], x = B(a), y = B(b), w = Math.min(x[2], y[2]) - Math.max(x[0], y[0]), h = Math.min(x[3], y[3]) - Math.max(x[1], y[1]); return w > 0 && h > 0 ? w * h / Math.min((x[2] - x[0]) * (x[3] - x[1]), (y[2] - y[0]) * (y[3] - y[1])) : 0; };
const around = (q, k) => { const [x, y] = middle(q); return q.map(p => [x + (p[0] - x) * k, y + (p[1] - y) * k]); };
const middle = q => [(q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4];
const inside = (q, W, H) => { let n = 0; for (let a = 0; a < 6; a++) for (let b = 0; b < 8; b++) { const u = (a + .5) / 6, v = (b + .5) / 8, x = (q[0][0] * (1 - u) + q[1][0] * u) * (1 - v) + (q[3][0] * (1 - u) + q[2][0] * u) * v, y = (q[0][1] * (1 - u) + q[1][1] * u) * (1 - v) + (q[3][1] * (1 - u) + q[2][1] * u) * v; if (x > 0 && y > 0 && x < W && y < H) n++; } return n / 48; };
function homo(q, W, H) { // from the straight card (W x H) to the picture
  const s = [[0, 0], [W, 0], [W, H], [0, H]], a = []; for (let i = 0; i < 4; i++) { const [x, y] = s[i], [u, v] = q[i]; a.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); }
  for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r; [a[c], a[p]] = [a[p], a[c]]; const k = a[c][c]; if (Math.abs(k) < 1e-12) return null; for (let j = c; j < 9; j++) a[c][j] /= k; for (let r = 0; r < 8; r++) if (r !== c && a[r][c]) { const f = a[r][c]; for (let j = c; j < 9; j++) a[r][j] -= f * a[c][j]; } } return a.map(r => r[8]);
}
function warp(src, q, W, H, put) { // put(i, r, g, b)
  const m = homo(q, W, H); if (!m) return false; const { data: d, width: w, height: h } = src; let i = 0;
  for (let y = 0; y < H; y++) { let X = m[1] * (y + .5) + m[2], Y = m[4] * (y + .5) + m[5], Z = m[7] * (y + .5) + 1; for (let x = 0; x < W; x++, i++) { const u = x + .5, z = 1 / (m[6] * u + Z); let fx = (m[0] * u + X) * z - .5, fy = (m[3] * u + Y) * z - .5; if (fx < -5 || fy < -5 || fx > w + 4 || fy > h + 4) { put(i, 124, 116, 104); continue; } fx = fx < 0 ? 0 : fx > w - 1.001 ? w - 1.001 : fx; fy = fy < 0 ? 0 : fy > h - 1.001 ? h - 1.001 : fy; const ix = fx | 0, iy = fy | 0, ax = fx - ix, ay = fy - iy, p = (iy * w + ix) * 4, r = p + w * 4, A = (1 - ax) * (1 - ay), B = ax * (1 - ay), C = (1 - ax) * ay, E = ax * ay; put(i, d[p] * A + d[p + 4] * B + d[r] * C + d[r + 4] * E, d[p + 1] * A + d[p + 5] * B + d[r + 1] * C + d[r + 5] * E, d[p + 2] * A + d[p + 6] * B + d[r + 2] * C + d[r + 6] * E); } } return true;
}
function cut(im, q, wide) { // the piece of the picture that holds the card, at most `wide` points across the card
  const xs = q.map(p => p[0]), ys = q.map(p => p[1]), x0 = Math.max(0, Math.min(...xs) - 4), y0 = Math.max(0, Math.min(...ys) - 4), x1 = Math.min(im.width, Math.max(...xs) + 4), y1 = Math.min(im.height, Math.max(...ys) + 4), k = Math.min(1, wide / shape(q).w), src = area(im, x0, y0, x1 - x0, y1 - y0, (x1 - x0) * k, (y1 - y0) * k), kx = src.width / (x1 - x0), ky = src.height / (y1 - y0); return { src, q: q.map(p => [(p[0] - x0) * kx, (p[1] - y0) * ky]) };
}
/* the finder is off by about two hundredths of a card: move each side to the edge that is really there, so the photo comes out clean */
function snap(im, q) {
  const mx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, my = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, c = cut(im, q.map(p => [mx + (p[0] - mx) * 1.14, my + (p[1] - my) * 1.14]), 640), d = c.src.data, w = c.src.width, h = c.src.height, cc = [(c.q[0][0] + c.q[1][0] + c.q[2][0] + c.q[3][0]) / 4, (c.q[0][1] + c.q[1][1] + c.q[2][1] + c.q[3][1]) / 4], S = c.q.map(p => [cc[0] + (p[0] - cc[0]) / 1.14, cc[1] + (p[1] - cc[1]) / 1.14]);
  const m = homo(S, 1, 1); if (!m) return q; const N = 37, K = 26, R = .054, A = 63 / 88, px = (u, v, o) => { const k = 1 / (m[6] * u + m[7] * v + 1), x = Math.max(0, Math.min(w - 1.01, (m[0] * u + m[1] * v + m[2]) * k)), y = Math.max(0, Math.min(h - 1.01, (m[3] * u + m[4] * v + m[5]) * k)), a = x | 0, b = y | 0, e = x - a, f = y - b, i = (b * w + a) * 4, j = i + w * 4; for (let n = 0; n < 3; n++) o[n] += (d[i + n] * (1 - e) + d[i + 4 + n] * e) * (1 - f) + (d[j + n] * (1 - e) + d[j + 4 + n] * e) * f; };
  const line = side => { const pts = []; for (let k = 0; k < K; k++) { const t = .13 + .74 * k / (K - 1), P = []; for (let i = 0; i < N; i++) { const s = -R + 2 * R * i / (N - 1), o = [0, 0, 0]; for (const j of [-.012, 0, .012]) side === 0 ? px(t + j, s * A, o) : side === 1 ? px(1 - s, t + j, o) : side === 2 ? px(t + j, 1 - s * A, o) : px(s, t + j, o); P.push(o); } const G = P.map((o, i) => i < 1 || i > N - 2 ? 0 : Math.abs(P[i + 1][0] - P[i - 1][0]) + Math.abs(P[i + 1][1] - P[i - 1][1]) + Math.abs(P[i + 1][2] - P[i - 1][2])), M = Math.max(...G); if (M < 45) continue; const cut = Math.max(33, M * .2), at = []; for (let i = 1; i < N - 1; i++) if (G[i] > cut && G[i] >= G[i - 1] && G[i] > G[i + 1]) { const e = G[i - 1] - 2 * G[i] + G[i + 1], f = e ? .5 * (G[i - 1] - G[i + 1]) / e : 0; at.push(-R + 2 * R * (i + Math.max(-.5, Math.min(.5, f))) / (N - 1)); } if (at.length) pts.push([t - .5, at]); }
    // the outermost straight edge that most of the side agrees on; the frame printed inside the card is also straight, but further in
    let best = null; const near = (a, b, p) => { let m = 1, v = 0; for (const x of p[1]) { const e = Math.abs(x - a - b * p[0]); if (e < m) { m = e; v = x; } } return m < .006 ? v : null; };
    for (let i = 0; i < N && !(best && -R + 2 * R * i / (N - 1) > best.a + .009); i++) { const a = -R + 2 * R * i / (N - 1); for (let b = -.05; b <= .051; b += .01) { let n = 0; for (const p of pts) if (near(a, b, p) !== null) n++; if (n > K * .6 && (!best || n > best.n)) best = { a, b, n }; } }
    if (!best) return [0, 0]; let n = 0, x = 0, y = 0, xx = 0, xy = 0; for (const p of pts) { const v = near(best.a, best.b, p); if (v === null) continue; n++; x += p[0]; y += v; xx += p[0] * p[0]; xy += p[0] * v; } const b = (n * xy - x * y) / (n * xx - x * x || 1), a = (y - b * x) / n; return [a - b * .5, b]; };
  const [T, Rr, B, L] = [0, 1, 2, 3].map(line), meet = (ha, hb, va, vb) => { const v = (ha + hb * va) / (1 - hb * vb); return [va + vb * v, v]; }; // v = ha + hb u ; u = va + vb v
  const uv = [meet(T[0] * A, T[1] * A, L[0], L[1]), meet(T[0] * A, T[1] * A, 1 - Rr[0], -Rr[1]), meet(1 - B[0] * A, -B[1] * A, 1 - Rr[0], -Rr[1]), meet(1 - B[0] * A, -B[1] * A, L[0], L[1])], M = homo(q, 1, 1); return uv.map(([u, v]) => { const k = M[6] * u + M[7] * v + 1; return [(M[0] * u + M[1] * v + M[2]) / k, (M[3] * u + M[4] * v + M[5]) / k]; });
}
const g = new Float32Array(EMB * EMB);
async function look(im, q) { // fingerprint both ways up, and how crisp the picture is
  const c = cut(im, q, 620), n = EMB * EMB; if (!warp(c.src, c.q, EMB, EMB, (i, r, gr, b) => { g[i] = gr; inE[i] = (r / 255 - MEAN[0]) / STD[0]; inE[n + i] = (gr / 255 - MEAN[1]) / STD[1]; inE[2 * n + i] = (b / 255 - MEAN[2]) / STD[2]; })) return null;
  let e = 0, k = 0; for (let y = 24; y < EMB - 24; y += 2) for (let x = 24; x < EMB - 24; x += 2) { const i = y * EMB + x, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - EMB] - g[i + EMB]; e += l * l; k++; }
  const sig = new Float32Array(768); for (let p = 0; p < 3; p++) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let a = 0; for (let j = 4; j < 28; j += 8) for (let i = 4; i < 28; i += 8) a += inE[p * n + (y * 28 + j) * EMB + x * 28 + i]; sig[p * 256 + y * 16 + x] = a; } let m = 0, z = 0; for (const a of sig) m += a; m /= 768; for (let i = 0; i < 768; i++) { sig[i] -= m; z += sig[i] * sig[i]; } z = 1 / Math.sqrt(z || 1); for (let i = 0; i < 768; i++) sig[i] *= z;
  return { crisp: Math.sqrt(e / k), sig };
}
const print = async flip => { if (flip) for (let p = 0, n = EMB * EMB; p < 3; p++) inE.subarray(p * n, p * n + n).reverse(); const o = await emb.run({ image: new ort.Tensor('float32', inE, [1, 3, EMB, EMB]) }), v = Float32Array.from(o.embedding.data); let s = 0; for (const a of v) s += a * a; s = 1 / Math.sqrt(s || 1); for (let i = 0; i < D; i++) v[i] *= s; return v; };
const cos = (a, b) => { let d = 0; for (let i = 0; i < D; i++) d += a[i] * b[i]; return d; };

/* ---------- the little number at the bottom ---------- */
const OK = [0,25,26,27,28,29,93,94,425,487,631,632,933,1033,1034,1109,1217,1218,1219,1220,1221,1310,1381,1958,2156,2697,2710,2993,3316,3332,3333,3463,3506,3537,3538,3539,3587,3588,3589,3639,4136,4244,4245,4381,4389,4497,4544,4545,4546,4547,4548,4731,4741,4849,4902,4922,5033,5127,5128,5171,5193,5200,5233,5405,5493,6624], AB = '208-713H/546su9SYFDAPTrqJlxzetbLwihIBNMZCoEfUapyngQOkcvWRGdKXmVj ', NW = 320, NH = 48;
const at = (q, u, v) => { const m = homo(q, 1, 1), z = m[6] * u + m[7] * v + 1; return [(m[0] * u + m[1] * v + m[2]) / z, (m[3] * u + m[4] * v + m[5]) / z]; };
/* Finds the line with the number by itself: letters make many small upright edges, with clean card above and below. Works with the card in a plastic pocket or cut a little off. */
const SW = 320, SH = 236, sg = new Float32Array(SW * SH), sr = new Uint8Array(SW * SH * 3), LEFT = .02, RIGHT = .62, STRIP = .36, V0 = .845, V1 = 1.035;
async function read(im, q, side, many) { // side: 0 left, 1 right, 2 both
  const n = NH * NW, wins = [], at1 = [];
  for (const u of side === 2 ? [LEFT, RIGHT] : side ? [RIGHT] : [LEFT]) {
    const c = cut(im, [at(q, u, V0), at(q, u + STRIP, V0), at(q, u + STRIP, V1), at(q, u, V1)], 640); if (!warp(c.src, c.q, SW, SH, (i, r, gr, b) => { sr[i * 3] = b; sr[i * 3 + 1] = gr; sr[i * 3 + 2] = r; sg[i] = (r + gr + b) / 3; })) continue;
    const e = new Float32Array(SH), x = new Float32Array(SH), sc = new Float32Array(SH).fill(-9), a0 = Math.round(SW * .03), a1 = Math.round(SW * .92), half = 20; for (let y = 0; y < SH; y++) { let t = 0; for (let k = a0; k < a1; k++) t += Math.min(60, Math.abs(sg[y * SW + k + 2] - sg[y * SW + k])); e[y] = t / (a1 - a0); }
    for (let y = 2; y < SH - 2; y++) x[y] = (e[y - 2] + e[y - 1] + e[y] + e[y + 1] + e[y + 2]) / 5; for (let y = half; y < SH - half; y++) { let a = 0, b = 0; for (let k = -8; k < 9; k++) a += x[y + k]; for (let k = 0; k < 7; k++) b += x[y - half + k] + x[y + half - 7 + k]; sc[y] = a / 17 - b / 14; }
    for (let k = 0; k < (side === 2 ? Math.ceil(many / 2) : many); k++) { let b = 0; for (let y = 1; y < SH; y++) if (sc[y] > sc[b]) b = y; if (sc[b] <= 0) break; const o = new Float32Array(3 * n); for (let y = 0; y < NH; y++) { const f = Math.max(0, Math.min(SH - 1.01, b - half + (y + .5) * (2 * half) / NH - .5)), a = f | 0, w = f - a; for (let z = 0; z < NW; z++) for (let c = 0; c < 3; c++) o[c * n + y * NW + z] = (sr[(a * SW + z) * 3 + c] * (1 - w) + sr[((a + 1) * SW + z) * 3 + c] * w) / 127.5 - 1; } wins.push(o); at1.push(V0 + (V1 - V0) * b / SH); for (let y = Math.max(0, b - 11); y < Math.min(SH, b + 12); y++) sc[y] = -9; }
  }
  if (!wins.length) return []; const x = new Float32Array(wins.length * 3 * n); wins.forEach((w, i) => x.set(w, i * 3 * n));
  const r = Object.values(await num.run({ x: new ort.Tensor('float32', x, [wins.length, 3, NH, NW]) }))[0], [B, T, C] = r.dims, out = [];
  for (let b = 0; b < B; b++) { let s = '', last = 0, p = 0, k = 0; for (let t = 0; t < T; t++) { const o = (b * T + t) * C; let m = 0, v = -1; for (let i = 0; i < OK.length; i++) if (r.data[o + OK[i]] > v) { v = r.data[o + OK[i]]; m = i; } if (m && m !== last) { s += AB[m - 1]; p += v; k++; } last = m; } out.push([s, k ? p / k : 0, at1[b]]); } return out;
}
/* What is printed before the number: the letters of the collection and the language ("POR LA 073/088"). */
function tongue(texts, sid) { // the letters are tiny, so several pictures vote
  const code = facts.code.get(sid), n = {}; if (!code) return ''; for (const [s, p] of texts) { if (p < .55) continue; const m = s.toUpperCase().match(/^(.*?)(\d{2,3})\s?\/\s?\d{2,3}/); if (!m) continue; const w = m[1].replace(/[^A-Z]/g, ''), c = w.lastIndexOf(code); if (c < 0) continue; const z = w.slice(c + code.length), l = /^(LA|UA|IA|LR|LH|U|A|L|LI|UI)$/.test(z) ? 'LA' : /^(EN|FN|EM|EH|E|N|BN)$/.test(z) ? 'EN' : /^(ES|FR|DE|IT|PT)$/.test(z) ? z : ''; if (l) n[l] = (n[l] || 0) + (z.length > 1 ? 1.5 : 1); }
  const l = Object.entries(n).sort((a, b) => b[1] - a[1]); return l.length && l[0][1] >= 2 && (!l[1] || l[0][1] >= l[1][1] * 2.5) ? l[0][0] : '';
}
function numbers(texts) { const out = new Map(); for (const [s, p] of texts) { if (p < .55) continue; const u = s.toUpperCase().replace(/O(?=\d)|(?<=\d)O/g, '0'); for (const m of u.matchAll(/([A-Z]{0,3}?)(\d{1,3})\s?\/\s?([A-Z]{0,2})(\d{2,3})/g)) { const pre = /^(TG|GG|SV|RC|H|SH)$/.test(m[1]) ? m[1] : '', k = pre + +m[2] + '/' + +m[4]; out.set(k, Math.max(out.get(k) || 0, p)); } for (const m of u.matchAll(/(?:SVP|MEP)\s?(?:EN)?\s?(\d{1,3})(?![\d/])/g)) { const k = +m[1] + '/0'; out.set(k, Math.max(out.get(k) || 0, p)); } for (const m of u.matchAll(/\b(SWSH|SM|XY|BW|DP|HGSS)\s?(\d{2,3})\b/g)) { const k = m[1] + +m[2] + '/0'; out.set(k, Math.max(out.get(k) || 0, p)); } } return out; }

/* ---------- following each card from picture to picture ---------- */
const T = { sure: .78, gap: .07, less: .68, clear: .13, num: .5, near: .16, ask: .64, stay: .62 }; // measured with 126 real cards tilted, blurred, dark and shiny; other things stay under .59
async function photo(im, q, flip) { const W = 520, H = 726, c = cut(im, q, 900), x = canvas(W, H), d = x.createImageData(W, H), n = W * H; warp(c.src, c.q, W, H, (i, r, gr, b) => { const j = (flip ? n - 1 - i : i) * 4; d.data[j] = r; d.data[j + 1] = gr; d.data[j + 2] = b; d.data[j + 3] = 255; }); x.putImageData(d, 0, 0); return x.canvas.convertToBlob({ type: 'image/jpeg', quality: .86 }); }
let lastFlip = false;
async function one(im, f, t, still) {
  if (!f.s) f.q = snap(im, f.q); const full = f.q; if (f.s && !f.fine) f.q = around(f.q, f.k || .975); // the finder of all cards leaves a hair of the plastic pocket: compare it a little tighter or looser from picture to picture
  const [cx, cy] = middle(f.q);
  // a known card that is still there, seen the same way as a moment ago: nothing to look up again (the same card nearly always gives .93 or more, another card .88 at most)
  let mark = null; if (f.s) { const l = await look(im, around(full, .975)); if (!l) return null; mark = l; }
  const l = f.s && !f.fine && (f.k || .975) === .975 ? mark : await look(im, f.q); if (!l) return null; mark ||= l;
  for (const k of tracks) if (k.state === 'sure' && k.sig && k.f !== t && t - k.t < 700 && Math.hypot(cx - k.cx, cy - k.cy) < f.w * .3) { let d = 0; for (let i = 0; i < 768; i++) d += k.sig[i] * mark.sig[i]; if (d > (f.s ? .93 : .97)) { k.t = k.f = t; k.q = f.q; k.cx = cx; k.cy = cy; k.sig = mark.sig; k.n++; const w = Math.max(.15, Math.min(1, (f.sharp - .015) / .04)) * (f.seen ?? 1) ** 3 * Math.min(1, mark.crisp / 14) * Math.min(1, f.w / 600) * (f.s && !f.fine ? .7 : 1); if (w > k.best * 1.25) { k.best = k.sent = w; post({ type: 'photo', track: k.id, s: session, photo: await photo(im, f.s && !f.fine ? around(full, .985) : f.q, k.flip) }); } await speech(im, f.s ? { ...f, q: around(full, .975) } : f, k); return k; } }
  let flip = lastFlip, v = await print(flip), r = search(v, 12);
  // the same card as a moment ago? alike, and still the best (or nearly) match for what that one was
  const near = tracks.filter(k => t - k.t < 2500 && k.f !== t), mine = () => near.reduce((b, k) => { const s = cos(v, k.v); const here = f.s && t - k.t < 700 && Math.hypot(cx - k.cx, cy - k.cy) < f.w * .22 && Math.abs((k.w || f.w) / f.w - 1) < .25 && cos(v, k.last || k.v) > .5 && (() => { const i = k.pick >= 0 ? k.pick : k.r[0][0], z = score(v, i); return z > r[0][1] - .1 || r[0][1] < .6 && (k.state !== 'sure' || cos(v, k.last || k.v) > .8); })(); return here && (!b || !b.here || s > b.s) ? { k, s, here } : !b?.here && s > (b ? b.s : T.stay) && score(v, k.pick >= 0 ? k.pick : k.r[0][0]) > r[0][1] - .07 ? { k, s } : b; }, null)?.k, hint = mine();
  if (!(hint && hint.flip === flip && (r[0][1] > .6 || hint.n > 1 && hint.n % 4))) { const w = await print(true), r2 = search(w, 12); if (r2[0][1] > r[0][1]) { v = w; r = r2; flip = !flip; } } lastFlip = flip;
  let k = mine(); if (!k) { k = { id: nextId++, sum: new Float32Array(D), n: 0, t0: t, best: 0, reads: new Map(), code: new Map(), texts: [], tries: 0, skip: 0, flip, state: 'see', pick: -1 }; tracks.push(k); }
  const good = Math.max(.15, Math.min(1, (f.sharp - .015) / .04)) * Math.min(1, l.crisp / 14) * (f.seen ?? 1) ** 3 * Math.max(.12, Math.min(1, (r[0][1] - .3) / .55)) ** 2; k.last = v; k.w = f.w; k.t = k.f = t; k.q = f.q; k.flip = flip; k.cx = cx; k.cy = cy; k.sig = mark.sig; k.n++; for (let i = 0; i < D; i++) k.sum[i] += v[i] * good; let s = 0; for (const a of k.sum) s += a * a; s = 1 / Math.sqrt(s || 1); k.v = k.sum.map(a => a * s);
  const base = f.s && !f.fine ? around(full, .975) : f.q, q = flip ? [base[2], base[3], base[0], base[1]] : base, worth = good * Math.min(1, f.w / 600), better = worth > k.best * 1.15; if (k.n > 1) r = search(k.v, 12); k.r = r; k.score = r[0][1];
  if (k.state !== 'sure' && (k.score > .4 || f.s > .5) && k.tries < 12 && (k.tries < 3 || better || k.n % 3 === 0) && f.w > 200) { k.tries++; const x = await read(im, q, side(r), k.score > .6 ? 2 : 3); k.texts.push(...x); for (const [i, p] of coded(x)) k.code.set(i, (k.code.get(i) || 0) + p); for (const [n, p] of numbers(x)) k.reads.set(n, (k.reads.get(n) || 0) + p); }
  if (better) { k.best = worth; if (k.state === 'sure' && k.sent < worth / 1.2) { k.sent = worth; post({ type: 'photo', track: k.id, s: session, photo: await photo(im, f.s && !f.fine ? around(full, .985) : f.q, flip) }); } else if (k.state !== 'sure' && k.score > .4) k.pic = await photo(im, f.s && !f.fine ? around(full, .985) : f.q, flip); }
  if (k.state !== 'sure' && !k.pic && k.score > .4) k.pic = await photo(im, f.s && !f.fine ? around(full, .985) : f.q, flip);
  if (k.state !== 'sure') await decide(k, still); await speech(im, f, k); if (dbg) post({ type: 'raw', r: r.slice(0, 8).map(x => [cat.rows[x[0]][1], cat.rows[x[0]][2], cat.rows[x[0]][3], +x[1].toFixed(3), describe(x[0]).key]), reads: [...k.reads], crisp: l.crisp });
  return k;
}
/* "POR LA 064/088": the collection's letters, the number and the total agree. That names one card by itself, even when the picture is out of sight. */
function coded(texts) { const out = new Map(); for (const [s, p] of texts) { if (p < .72) continue; const m = s.toUpperCase().match(/^(.*?)(\d{3})\s?\/\s?(\d{2,3})/); if (!m) continue; const w = m[1].replace(/[^A-Z0-9]/g, ''), n = +m[2] + '/' + +m[3]; for (const i of cat.by.get(n) || []) { const f = cat.info[i].f, c = f && facts.code.get(f.sid); if (c && w.includes(c) && !cat.info[i].odd && ![...out.keys()].some(j => cat.info[j].f === f)) out.set(i, p); } } return out; }
/* where the number is printed: at the left since 2017, at the right before that */
const side = r => { let a = 0, b = 0; for (const [i] of r.slice(0, 5)) { const y = cat.rows[i][5] ? 2020 : cat.info[i].f?.year || 0; if (!y || y > 2015 && y < 2018) a = b = 1; else if (y > 2016) a = 1; else b = 1; } return a && b ? 2 : a ? 0 : 1; };
/* the language printed next to the number, for cards already known */
async function speech(im, f, k) { if (k.state !== 'sure' || k.lang || !facts.code.has(k.sid) || k.spoke > 6 || f.w < 200) return; k.lang = tongue(k.texts, k.sid); if (!k.lang) { k.spoke = (k.spoke || 0) + 1; k.texts.push(...await read(im, k.flip ? [f.q[2], f.q[3], f.q[0], f.q[1]] : f.q, 0, 1)); k.lang = tongue(k.texts, k.sid); } if (k.lang) post({ type: 'lang', track: k.id, s: session, lang: k.lang }); }
const shelf = new Map(), done = new Set(); // the collections and the cards already seen in this scan
const had = k => { const top = k.r[0][1]; return k.r.some(([i, s]) => s > top - .04 && done.has(describe(i).key)); };
async function decide(k, last) {
  let r = k.r, pick = -1, why = ''; const top = r[0], other = r.find(x => !same(x[0], top[0])), gap = top[1] - (other ? other[1] : 0), said = [];
  for (const [n, p] of k.reads) for (const i of cat.by.get(n) || []) { const s = score(k.v, i); if (s > T.num && s > top[1] - T.near) said.push([i, s, p]); }
  if (!said.length && k.reads.size) { // a symbol next to the number is sometimes read as one more digit: accept it when only one of the look-alikes fits
    const fit = r.filter(([i, s]) => s > top[1] - .1 && s > T.less && cat.info[i].t && [...k.reads.keys()].some(x => { const [a, b] = x.split('/'), t = String(cat.info[i].t); return a === cat.info[i].n && b !== '0' && (b.startsWith(t) || t.startsWith(b) || b.length === t.length && [...b].filter((c, j) => c !== t[j]).length === 1); })); if (fit.length && fit.every(x => same(x[0], fit[0][0]))) said.push([fit[0][0], fit[0][1], .5]);
  }
  const sure = [...k.code].map(([i, p]) => [i, p, score(k.v, i)]).filter(x => x[1] > 1.45 && x[2] > .24 || x[1] > .86 && x[2] > .4 && x[2] > top[1] - .2).sort((a, b) => b[1] - a[1]);
  if (sure.length && (sure.length === 1 || sure[0][1] > sure[1][1] * 1.8)) { pick = sure[0][0]; why = 'code'; }
  else if (said.length) { said.sort((a, b) => b[1] - (cat.info[b[0]].odd ? .03 : 0) - a[1] + (cat.info[a[0]].odd ? .03 : 0)); pick = said[0][0]; why = 'number'; }
  else if ((top[1] > T.sure && gap > T.gap || top[1] > T.less && gap > T.clear) && (k.n > 1 || last)) { pick = top[0]; why = 'picture'; }
  if (pick >= 0) { const tie = r.filter(x => same(x[0], pick)); k.state = 'sure'; k.pick = pick; k.sent = k.best; k.key = describe(pick).key; k.name = describe(pick).name; k.sid = describe(pick).sid; shelf.set(k.sid, (shelf.get(k.sid) || 0) + 1); done.add(k.key); post({ type: 'card', track: k.id, s: session, card: describe(pick), why, score: +score(k.v, pick).toFixed(3), n: k.n, photo: k.pic, t: k.t0, tie: tie.length }); k.pic = null; }
}
function choices(k) { const out = [], seen = new Set(); const add = i => { const c = describe(i); if (!seen.has(c.key)) { seen.add(c.key); out.push(c); } }; for (const n of k.reads.keys()) for (const i of cat.by.get(n) || []) if (score(k.v, i) > .35) add(i); for (const [i, s] of k.r) if (s > k.score - .2) add(i); const nm = out[0] && plain(out[0].name); return out.slice(0, 8).map((c, i) => [c, i - (plain(c.name) === nm && shelf.has(c.sid) ? 20 : 0)]).sort((a, b) => a[1] - b[1]).map(x => x[0]).slice(0, 6); } // a reprint is most likely from a collection that this child is already showing
let again = null, last = false;
function sweep(t, all) { // cards that left the picture without a sure answer are kept to ask about
  tracks = tracks.filter(k => { if (!all && t - k.t < 2500) return true; if (k.state === 'see' && had(k)) return false; if (again && k.state === 'see' && (k.score > .5 || k.n > 1 && k.score > .42)) { again.push([k.t0 / 1000 - .25, k.t / 1000 + .25, k]); return false; } if (k.state === 'see' && k.score > (last ? .6 : T.ask) && (k.n > 2 || k.still || k.n > 1 && k.r[0][1] - (k.r.find(x => plain(short(cat.rows[x[0]][1])) !== plain(short(cat.rows[k.r[0][0]][1]))) || [0, 0])[1] > .1)) { const cards = choices(k), a = k.r[0], b = k.r.find(x => !same(x[0], a[0])), nm = i => plain(short(cat.rows[i][1])), z = k.r.find(x => nm(x[0]) !== nm(a[0])); post({ type: 'ask', track: k.id, s: session, cards, score: +k.score.toFixed(3), photo: k.pic, t: k.t0, z: k.t, edition: (k.score > .74 || a[1] - (z ? z[1] : 0) > .1) && !!b && cards.length > 1 && nm(b[0]) === nm(a[0]) }); } return false; });
}
async function frame(m) {
  dbg = !!m.debug;
  const im = m.image, W = im.width, H = im.height, t = m.t, t0 = performance.now(), still = m.mode === 'photo', out = [], seen = [], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), mid = middle;
  const add = async f => { const c = mid(f.q); if (seen.some(o => far(o.c, c) < Math.min(o.f.w, f.w) * .5)) return null; const o = { f, c }; seen.push(o); const k = await one(im, f, t, still); if (k) { k.still = still; out.push({ track: k.id, q: f.q.map(p => [p[0] / W, p[1] / H]), state: k.state, name: k.name || '', key: k.key || '', score: k.score, wait: k.state === 'see' && k.n < 9 && (f.seen ?? 1) > .55 && !had(k) }); } return o; };
  let sharp = 0; const found = await spot(im);
  if (still) { const more = []; for (const [cx, cy] of [[.3, .3], [.7, .3], [.3, .7], [.7, .7]]) more.push(...await spot(im, Math.max(0, W * cx - W * .3), Math.max(0, H * cy - H * .3), W * .6, H * .6)); for (const c of more) { const at = c.m, o = found.findIndex(z => far(z.m, at) < Math.min(z.w, c.w) * .5); if (o < 0) { if (c.s > .45 && c.w < W * .42) found.push(c); } else if (c.w < W * .3 && c.s > found[o].s - .1) found[o] = c; } }
  /* the same card with its edges looked up close: better on a table, sometimes worse inside a pocket */
  const fine = async (f, how) => { if (f.seen < .97) return null; let q = f.q; if (how) { const s = Math.max(f.h, f.w * 1.39) * 1.28, x = Math.max(0, f.m[0] - s / 2), y = Math.max(0, f.m[1] - s / 2), r = await find(im, x, y, Math.min(W, x + s) - x, Math.min(H, y + s) - y); if (!r.ok || r.sharp < .03 || far(mid(r.q), f.m) > f.w * .2 || Math.abs(r.w / f.w - 1) > .3) return null; q = r.q; } q = snap(im, q); const z = shape(q); return z.ok ? { ...f, q, w: z.w, h: z.h, fine: 1 + how } : null; };
  const rate = async f => { const q = f.fine ? f.q : around(f.q, f.k || .975), l = await look(im, q); if (!l) return 0; const a = search(await print(false), 1)[0][1]; return Math.max(a, search(await print(true), 1)[0][1]); };
  if (found.length) {
    sharp = Math.max(...found.map(c => c.sharp)); const near = f => tracks.reduce((b, k) => { const d = Math.hypot(k.cx - f.m[0], k.cy - f.m[1]); return t - k.t < 900 && d < f.w * .4 && d < (b ? b.d : 1e9) ? { k, d } : b; }, null)?.k; // what is not known yet goes first
    const l = found.filter(f => f.seen > .4 && f.w > 90).map(f => ({ f, k: near(f) })).map(x => ({ ...x, o: (x.k?.state === 'sure' ? 2 : 0) + (x.f.seen < .9 ? 1 : 0) + (m.mode === 'live' ? Math.random() * .5 : 0) - x.f.s * .3 })).sort((a, b) => a.o - b.o), room = m.mode === 'live' ? 2 : still ? 60 : 9; let n = 0;
    for (const { f, k } of l) { f.k = k?.state !== 'sure' && (k?.n || 0) % 4 === 2 ? .95 : .975; if (n < room && !(k && k.state === 'see' && k.n > 12 && !still && k.n + ++k.skip & 3)) { n++; let g = f; if (still) { let top = await rate(f); for (const how of [0, 1]) { if (top > .9) break; const c = await fine(f, how), v = c ? await rate(c) : 0; if (v > top) { top = v; g = c; } } } else { const c = k?.state === 'sure' ? 0 : (k?.n || 0) % 4; if (c === 1 || c === 3) g = await fine(f, c === 3) || f; } await add(g); } else if (k && k.f !== t) { k.t = t; k.cx = f.m[0]; k.cy = f.m[1]; out.push({ track: k.id, q: f.q.map(p => [p[0] / W, p[1] / H]), state: k.state, name: k.name || '', key: k.key || '', score: k.score }); } }
  }
  if (!found.length || still && !out.some(c => c.state === 'sure') || m.mode !== 'photo' && found.length === 1 && out[0]?.state === 'see' && (misses++ & 3) === 3) { // nothing, or nothing clear: the other way of looking, one card at a time
  if (still && found.length) { tracks = tracks.filter(k => k.f !== t); out.length = 0; } seen.length = 0;
  let f = await find(im, 0, 0, W, H, true); sharp = Math.max(sharp, f.sharp);
  const close = async (f, k = 1.28) => { const c = mid(f.q), s = Math.max(f.h, f.w * 1.39) * k, x = Math.max(0, c[0] - s / 2), y = Math.max(0, c[1] - s / 2), w = Math.min(W, x + s) - x, h = Math.min(H, y + s) - y, r = await find(im, x, y, w, h); return r.ok ? r : f; };
  if (f.ok && f.w < W * .6) f = await close(f);
  if (!f.ok || f.sharp < .028) { // many cards at once confuse the first look: try smaller pieces of the picture
    const cuts = still || m.mode === 'video' && f.sharp > .012 ? [[.5, .5, .5], [.5, .5, .36], [.25, .25, .5], [.75, .25, .5], [.25, .75, .5], [.75, .75, .5]] : f.sharp > .012 && (misses++ & 1) ? [[.5, .5, misses & 2 ? .6 : .4]] : [];
    for (const [cx, cy, k] of cuts) { const s = Math.max(W, H) * k, x = Math.max(0, Math.min(W - s, W * cx - s / 2)), y = Math.max(0, Math.min(H - s, H * cy - s / 2)), r = await find(im, x, y, Math.min(W, s), Math.min(H, s)); if (r.ok && r.sharp > .035) { f = r.w < s * .55 ? await close(r) : r; break; } }
  }
  if (f.ok) {
    let first = await add(f), room = m.mode === 'live' ? 1 : still ? 40 : 5, line = first ? [first] : [];
    // several cards on a table or in an album page: look right next to the ones already found
    if (f.w < Math.min(W, H) * .5) while (line.length && room > 0) { const o = line.shift(), q = o.f.q, ux = [(q[1][0] - q[0][0] + q[2][0] - q[3][0]) / 2, (q[1][1] - q[0][1] + q[2][1] - q[3][1]) / 2], uy = [(q[3][0] - q[0][0] + q[2][0] - q[1][0]) / 2, (q[3][1] - q[0][1] + q[2][1] - q[1][1]) / 2]; const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]]; if (m.mode === 'live') dirs.sort(() => Math.random() - .5);
      for (const [a, b] of dirs) { if (room <= 0) break; const c = [o.c[0] + (ux[0] * a + uy[0] * b) * 1.09, o.c[1] + (ux[1] * a + uy[1] * b) * 1.09]; if (c[0] < o.f.w * .3 || c[1] < o.f.w * .3 || c[0] > W - o.f.w * .3 || c[1] > H - o.f.w * .3 || seen.some(z => far(z.c, c) < o.f.w * .5)) continue; room--; const s = o.f.h * 1.3, x = Math.max(0, c[0] - s / 2), y = Math.max(0, c[1] - s / 2), w = Math.min(W, x + s) - x, h = Math.min(H, y + s) - y, z = await find(im, x, y, w, h); if (z.ok && z.sharp > .03 && Math.abs(z.w / o.f.w - 1) < .4) { const n = await add(m.mode === 'live' ? z : await close(z, 1.13)); if (n) line.push(n); } } }
  }
  }
  for (let i = out.length - 1; i > 0; i--) if (out[i].key && out.slice(0, i).some(o => o.key === out[i].key && over(o.q, out[i].q) > .15)) out.splice(i, 1); // one card seen twice is not two cards
  const res = { type: 'frame', id: m.id, s: session, t, cards: out, sharp, light, ms: Math.round(performance.now() - t0) }; let show = null; if (m.show) { const k = 900 / Math.max(W, H), c = new OffscreenCanvas(Math.round(W * k), Math.round(H * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); show = res.view = c.transferToImageBitmap(); }
  im.close(); sweep(t, still); post({ ...res, ...m.tell }, show ? [show] : []); return out;
}
/* ---------- a whole video, start to end, without needing the page in front ---------- */
let halt = 0, watching = true, awake = () => {};
let filmAt = 0; async function film(m) {
  const { openFilm, play } = await import('./film.mjs'); let v; try { v = await openFilm(m.file); } catch (e) { post({ type: 'film-no', s: m.s, why: String(e?.message || e) }); return; }
  post({ type: 'film', s: m.s, len: v.len, W: v.W, H: v.H, codec: v.cfg.codec }); const over = () => halt === m.s, D = v.len; let at = Math.max(0, Math.min(D - .5, m.from || 0)), tries = 0, prev = null, calm = false, seeing = false, count = -1, looked = 0; again = []; last = false;
  const k = Math.min(1, 2560 / Math.max(v.W, v.H)), w = Math.round(v.W * k), h = Math.round(v.H * k), upright = f => { const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.translate(w / 2, h / 2); x.rotate(v.turn * Math.PI / 2); const a = v.turn & 1 ? h : w, b = v.turn & 1 ? w : h; x.drawImage(f, -a / 2, -b / 2, a, b); return c.transferToImageBitmap(); };
  const moved = g => { if (!prev) return 99; let d = 0; for (let i = 0; i < 9216; i += 5) d += Math.abs(g[i] - prev[i]); return d / 1844; };
  const use = pass => async (f, t, g) => { // nothing changed and everything in the picture is already known: no need to look again
    if (calm && moved(g) < 2.2) { for (const c of tracks) c.t = Math.max(c.t, t * 1000); at = t; if (++looked % 8 === 0) post({ type: 'film-at', s: m.s, at: t, len: D, pass }); return; }
    const out = await frame({ id: 1, t: t * 1000, mode: 'video', image: upright(f), show: watching, tell: { at: t, len: D, pass } }); if (!pass) at = t; prev = g.slice(); seeing = out.some(c => c.wait); calm = !out.some(c => c.state === 'see') && out.length === count; count = out.length; };
  const go = async (a, b, win, pass) => { for (let from = a, stuck = 0, was = -1; ;) { try { return await play(v, from, b, win, use(pass), over); } catch (e) { if (over()) return false; stuck = at > was + .05 ? 0 : stuck + 1; was = at; if (pass && stuck >= 2) return true; if (stuck >= (watching ? 2 : 5) || ++tries > 60) { filmAt = at; throw e; } post({ type: 'film-wait', s: m.s, why: String(e?.message || e) }); if (!watching) await new Promise(r => { awake = r; setTimeout(r, 20000); }); else await new Promise(r => setTimeout(r, 500)); from = pass ? a : at; } } };
  try {
    if (!await go(at, D, () => seeing ? .07 : .15, 0)) return; sweep(0, true); // now slowly, only where a card went by and could not be read
    const list = again.filter(x => !had(x[2])).map(x => [Math.max(0, x[0]), Math.min(D, x[1])]).sort((a, b) => a[0] - b[0]).reduce((l, x) => { const p = l[l.length - 1]; if (p && x[0] <= p[1] + .2) p[1] = Math.max(p[1], x[1]); else l.push(x); return l; }, []); again = null; last = true; let i = 0;
    for (const [a, b] of list) { calm = false; prev = null; post({ type: 'film-at', s: m.s, at: D, len: D, pass: 1, i: ++i, n: list.length }); if (!await go(a, b, () => .05, 1)) return; sweep(0, true); }
  } finally { again = null; last = false; if (!over()) sweep(0, true); }
}
let line = Promise.resolve(); self.onmessage = ({ data: m }) => { if (m.type === 'halt') { halt = m.s; awake(); return; } if (m.type === 'see') { watching = m.on; if (m.on) awake(); return; } line = line.then(async () => {
  if (m.type === 'init') { if (m.only) SIZE.list = 1; await load(m); }
  else if (m.type === 'frame') await frame(m);
  else if (m.type === 'film') { try { await film(m); } catch (e) { post({ type: 'film-no', s: m.s, why: String(e.message || e), at: filmAt }); return; } post({ type: 'film-end', s: m.s, halted: halt === m.s }); }
  else if (m.type === 'end') { sweep(0, true); post({ type: 'ended', s: session }); }
  else if (m.type === 'start') { tracks = []; shelf.clear(); done.clear(); session = m.s; again = null; last = false; }
}).catch(e => { if (m.image) try { m.image.close(); } catch (_) {} post({ type: 'error', on: m.type, id: m.id, s: m.s, message: String(e?.message || e) }); }); };
