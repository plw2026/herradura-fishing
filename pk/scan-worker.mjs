/* Kike World — reads trading cards on the phone itself; no picture leaves the device.
   Finding the card and comparing its picture: models and ideas from CollectorVision (HanClinto, AGPL-3.0, see NOTICE.txt); this file is shared under the same licence.
   Reading the little number: PP-OCRv4 (PaddlePaddle, Apache-2.0). */
import * as ort from './ort.wasm.min.mjs';
import { here, BOX, SIZE, big, only, openEye, tight, spot, seen, shape, over, around, middle, homo, warp, cut, area, canvas, at, flat, inside } from './see.mjs?v=2';
const D = 128, DET = 384, EMB = 448, MEAN = [.485, .456, .406], STD = [.229, .224, .225];
const post = (m, t) => self.postMessage(m, t || []);
let extra = null, det, emb, num, cat = null, facts = null, tracks = new Map(), session = 0, port = null, stop = 0;

/* ---------- getting ready ---------- */
async function load(opt) {
  const got = {}, sum = Object.values(SIZE).reduce((a, b) => a + b, 0), tell = (k, v, s) => { got[k] = v * (s || SIZE[k]); post({ type: 'progress', ratio: Object.values(got).reduce((a, b) => a + b, 0) / sum }); };
  const [wasm, a, b, c, e] = await Promise.all(['ort.wasm', 'cornelius.onnx', 'milo.onnx', 'numbers.onnx', 'cards2.onnx'].map(n => big(n, v => tell(n, v))));
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = { mjs: here('./ort-wasm-simd-threaded.mjs') }; ort.env.wasm.wasmBinary = wasm;
  const o = { executionProviders: ['wasm'] }; det = await ort.InferenceSession.create(a, o); emb = await ort.InferenceSession.create(b, o); num = await ort.InferenceSession.create(c, o); await openEye(ort, e);
  facts = facts || makeFacts(await (await fetch(here('./cards.json'))).json());
  const lists = opt.list ? [opt.list, ...(opt.list2 ? [opt.list2] : [])] : [await list('pokemon', v => tell('list', v))];
  cat = join(lists); if (!opt.list) extra = list('pokemon-japan', () => {}).then(l => { cat = join([...lists, l]); }).catch(() => {}).finally(() => { extra = null; }); /* the Japanese cards come in quietly afterwards */ post({ type: 'ready', rows: cat.n, matched: cat.known, miss: opt.debug ? cat.rows.filter((r, i) => !cat.info[i].f).map(r => r.slice(1, 4).join(' | ')) : null });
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
const tight0 = s => plain(s).replace(/ /g, '');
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
  const by = new Map(); let known = 0; const info = rows.map((r, i) => { const f = r[5] ? null : fact(r), [n, t] = nums(r[2]); if (f) known++; const k = n + '/' + t; if (!by.has(k)) by.set(k, []); by.get(k).push(i); return { f, n, t, odd: /deck exclusive|prerelease|staff|stamp|league|battle academy|jumbo|championship|play pokemon|miscellaneous|burger|trick or trade|mcdonald/i.test(r[3] + ' ' + r[1]) && !(f && /^mcd/.test(f.sid) && !/cosmos|confetti|stamp/i.test(r[1])) }; });
  const tps = new Map(); info.forEach((o, i) => { if (!o.f || o.odd || /shadowless|\(cosmos|trainer kit/i.test(rows[i][1] + rows[i][3])) return; if (!tps.has(o.f.id)) tps.set(o.f.id, []); tps.get(o.f.id).push(+rows[i][0]); }); // TCGplayer's product numbers of each card, to make sure that a price is this card's
  const names = new Map(); rows.forEach((x, i) => { if (x[5]) return; const k = tight0(short(x[1])); if (k.length > 2) { if (!names.has(k)) names.set(k, []); names.get(k).push(i); } }); // every card of each name, to use what is printed on top
  return { rows, vec, info, by, tps, n: rows.length, en: lists[0].rows.length, known, names, keys: [...names.keys()].filter(k => k.length > 3).sort((a, b) => b.length - a.length) };
}
function describe(i) {
  const r = cat.rows[i], f = cat.info[i].f, jp = r[5] === 1; if (f) return { key: f.id, tps: cat.tps.get(f.id) || [], name: f.name, num: f.num, total: f.total, set: f.set, sid: f.sid, year: f.year, rar: f.rar || r[4], kind: f.kind, hp: f.hp, stage: f.stage, dex: f.dex, from: f.from };
  const [a, b] = String(r[2]).split('/'), z = jp && (cat.names.get(tight0(short(r[1]))) || []).find(j => cat.info[j].f && twins(i, j)), w = z >= 0 && z !== false ? cat.info[z].f : null; // a Japanese card takes its type, points and Pokédex number from the English one with the same drawing
  return { key: 't-' + r[0], tps: [+r[0]], ...(jp && { jc: (r[3].match(/^([A-Za-z0-9-]+)\s*:/) || [])[1] || '' }), name: short(r[1]) || r[1], num: a || '', total: +(b || '').replace(/\D/g, '') || 0, set: r[3].replace(jp ? /^[A-Za-z0-9-]+\s*:\s*/ : /^[A-Z0-9]+\s*:\s*/, ''), sid: (jp ? 'jp-' : 't-') + plain(r[3]).replace(/ /g, '-'), year: 0, rar: r[4], kind: w?.kind || (/energy$/i.test(short(r[1])) ? 'Energy' : ''), hp: w?.hp || 0, stage: w?.stage || '', dex: w?.dex || 0, from: w?.from || '', jp };
}
const same = (i, j) => { const a = cat.info[i], b = cat.info[j]; return i === j || (a.f && a.f === b.f) || (a.n === b.n && a.t === b.t && plain(short(cat.rows[i][1])) === plain(short(cat.rows[j][1])) && cat.rows[i][5] === cat.rows[j][5]); };
function search(q, k, from = 0, to = cat.en) { const s = new Float32Array(k).fill(-9), at = new Int32Array(k).fill(-1), v = cat.vec; for (let r = from, o = from * D; r < to; r++, o += D) { let d = 0; for (let c = 0; c < D; c += 4) d += v[o + c] * q[c] + v[o + c + 1] * q[c + 1] + v[o + c + 2] * q[c + 2] + v[o + c + 3] * q[c + 3]; if (d <= s[k - 1]) continue; let p = k - 1; while (p && d > s[p - 1]) { s[p] = s[p - 1]; at[p] = at[p - 1]; p--; } s[p] = d; at[p] = r; } return Array.from(at, (i, j) => [i, s[j]]).filter(x => x[0] >= 0); }
const score = (q, i) => { let d = 0; for (let c = 0, o = i * D; c < D; c++) d += cat.vec[o + c] * q[c]; return d; };

/* ---------- pictures ---------- */
const cd = canvas(DET, DET), inD = new Float32Array(3 * DET * DET), inE = new Float32Array(3 * EMB * EMB), LUT = [0, 1, 2].map(c => Float32Array.from({ length: 256 }, (_, v) => (v / 255 - MEAN[c]) / STD[c]));
function order(p, W, H) { // corners clockwise with a short side on top
  const cx = (p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, cy = (p[0][1] + p[1][1] + p[2][1] + p[3][1]) / 4, q = p.map(a => [a[0] * W, a[1] * H]).sort((a, b) => Math.atan2(a[1] - cy * H, a[0] - cx * W) - Math.atan2(b[1] - cy * H, b[0] - cx * W));
  let s = 0; for (let i = 1; i < 4; i++) if (q[i][0] + q[i][1] < q[s][0] + q[s][1]) s = i; const o = [0, 1, 2, 3].map(i => q[(s + i) % 4]), L = i => Math.hypot(o[i][0] - o[(i + 1) % 4][0], o[i][1] - o[(i + 1) % 4][1]); return L(0) + L(2) > L(1) + L(3) ? [o[3], o[0], o[1], o[2]] : o;
}
async function find(im, x, y, w, h, whole) {
  cd.drawImage(im, x, y, w, h, 0, 0, DET, DET); const d = cd.getImageData(0, 0, DET, DET).data, n = DET * DET; let l = 0; for (let i = 0, j = 0; i < n; i++, j += 4) { inD[i] = LUT[0][d[j]]; inD[n + i] = LUT[1][d[j + 1]]; inD[2 * n + i] = LUT[2][d[j + 2]]; if (!(i & 31)) l += d[j + 1]; } if (whole) seen.light = l / (n / 32);
  const o = await det.run({ image: new ort.Tensor('float32', inD, [1, 3, DET, DET]) }), c = o.corners.data, sharp = o.sharpness.data[0], q = order([0, 2, 4, 6].map(i => [Math.min(1, Math.max(0, c[i])), Math.min(1, Math.max(0, c[i + 1]))]), w, h).map(p => [p[0] + x, p[1] + y]), s = shape(q);
  return { q, sharp, w: s.w, h: s.h, ok: s.ok && sharp > .02 };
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
/* The name on top of the card: big letters, readable long before the little number is. Japanese names give no letters at all. */
const TW = 320, TH = 139, tg = new Float32Array(TW * TH), tr = new Uint8Array(TW * TH * 3);
async function title(im, q) {
  const n = NH * NW, c = cut(im, [at(q, .1, -.02), at(q, .68, -.02), at(q, .68, .16), at(q, .1, .16)], 640); if (!warp(c.src, c.q, TW, TH, (i, r, gr, b) => { tr[i * 3] = b; tr[i * 3 + 1] = gr; tr[i * 3 + 2] = r; tg[i] = (r + gr + b) / 3; })) return [];
  const e = new Float32Array(TH), x = new Float32Array(TH), sc = new Float32Array(TH).fill(-9), H = 24, wins = []; for (let y = 0; y < TH; y++) { let t = 0; for (let k = 10; k < 300; k++) t += Math.min(60, Math.abs(tg[y * TW + k + 2] - tg[y * TW + k])); e[y] = t / 290; }
  for (let y = 2; y < TH - 2; y++) x[y] = (e[y - 2] + e[y - 1] + e[y] + e[y + 1] + e[y + 2]) / 5; for (let y = H; y < TH - H; y++) { let a = 0, b = 0; for (let k = -10; k < 11; k++) a += x[y + k]; for (let k = 0; k < 6; k++) b += x[y - H + k] + x[y + H - 6 + k]; sc[y] = a / 21 - b / 12; }
  for (let k = 0; k < 3; k++) { let b = 0; for (let y = 1; y < TH; y++) if (sc[y] > sc[b]) b = y; if (sc[b] <= 0) break; const o = new Float32Array(3 * n); for (let y = 0; y < NH; y++) for (let z = 0; z < NW; z++) for (let c = 0; c < 3; c++) o[c * n + y * NW + z] = tr[((b - H + y) * TW + z) * 3 + c] / 127.5 - 1; wins.push(o); for (let y = Math.max(0, b - 14); y < Math.min(TH, b + 15); y++) sc[y] = -9; }
  return wins.length ? letters(wins) : [];
}
async function letters(wins) { const n = NH * NW, x = new Float32Array(wins.length * 3 * n); wins.forEach((w, i) => x.set(w, i * 3 * n)); const r = Object.values(await num.run({ x: new ort.Tensor('float32', x, [wins.length, 3, NH, NW]) }))[0], [B, T, C] = r.dims, out = []; for (let b = 0; b < B; b++) { let s = '', last = 0, p = 0, k = 0; for (let t = 0; t < T; t++) { const o = (b * T + t) * C; let m = 0, v = -1; for (let i = 0; i < OK.length; i++) if (r.data[o + OK[i]] > v) { v = r.data[o + OK[i]]; m = i; } if (m && m !== last) { s += AB[m - 1]; p += v; k++; } last = m; } out.push([s, k ? p / k : 0]); } return out; }
/* how far is `key` from the closest piece of `text`? */
function near(text, key, most) { const m = text.length, n = key.length; let a = new Uint8Array(m + 1); for (let i = 1; i <= n; i++) { const b = new Uint8Array(m + 1); b[0] = i; let low = i; for (let j = 1; j <= m; j++) { b[j] = Math.min(a[j - 1] + (text[j - 1] === key[i - 1] ? 0 : 1), a[j] + 1, b[j - 1] + 1); if (b[j] < low) low = b[j]; } if (low > most) return 99; a = b; } return Math.min(...a); }
function called(texts) { // the names that these readings can be: [name, how sure]
  const out = new Map(); for (const [s, p] of texts) { const w = tight0(s).replace(/[0-9]/g, ''); if (p < .5 || w.length < 4) continue; let hit = cat.keys.find(k => w.includes(k) && (p >= .6 || k.length > 4)), v = 1; if (!hit && p >= .6) { let best = 9; for (const k of cat.keys) { if (k.length < 5 || k.length > w.length + 2) continue; const most = k.length > 8 ? 2 : 1, d = near(w, k, most); if (d <= most && d / k.length < best) { best = d / k.length; hit = k; } } v = .7; } if (hit) out.set(hit, Math.max(out.get(hit) || 0, p * v)); } return out;
}
/* What is printed before the number: the letters of the collection and the language ("POR LA 073/088"). */
function tongue(texts, sid) { // the letters are tiny, so several pictures vote
  const code = facts.code.get(sid), n = {}; if (!code) return ''; for (const [s, p] of texts) { if (p < .55) continue; const m = s.toUpperCase().match(/^(.*?)(\d{2,3})\s?\/\s?\d{2,3}/); if (!m) continue; const w = m[1].replace(/[^A-Z]/g, ''), c = w.lastIndexOf(code); if (c < 0) continue; const z = w.slice(c + code.length), l = /^(LA|UA|IA|LR|LH|U|A|L|LI|UI)$/.test(z) ? 'LA' : /^(EN|FN|EM|EH|E|N|BN)$/.test(z) ? 'EN' : /^(ES|FR|DE|IT|PT)$/.test(z) ? z : ''; if (l) n[l] = (n[l] || 0) + (z.length > 1 ? 1.5 : 1); }
  const l = Object.entries(n).sort((a, b) => b[1] - a[1]); return l.length && l[0][1] >= 2 && (!l[1] || l[0][1] >= l[1][1] * 2.5) ? l[0][0] : '';
}
function numbers(texts) { const out = new Map(); for (const [s, p] of texts) { if (p < .55) continue; const u = s.toUpperCase().replace(/O(?=\d)|(?<=\d)O/g, '0'); for (const m of u.matchAll(/([A-Z]{0,3}?)(\d{1,3})\s?\/\s?([A-Z]{0,2})(\d{2,3})/g)) { const pre = /^(TG|GG|SV|RC|H|SH)$/.test(m[1]) ? m[1] : '', k = pre + +m[2] + '/' + +m[4]; out.set(k, Math.max(out.get(k) || 0, p)); } for (const m of u.matchAll(/(?:SVP|MEP)\s?(?:EN)?\s?(\d{1,3})(?![\d/])/g)) { const k = +m[1] + '/0'; out.set(k, Math.max(out.get(k) || 0, p)); } for (const m of u.matchAll(/\b(SWSH|SM|XY|BW|DP|HGSS)\s?(\d{2,3})\b/g)) { const k = m[1] + +m[2] + '/0'; out.set(k, Math.max(out.get(k) || 0, p)); } } return out; }

/* How well do the readings of the bottom line agree with what this card should say? 1 is letter by letter. The bar is often lost or read as a 1. */
const said1 = new Map(); function should(i) { let l = said1.get(i); if (!l) { const { n, t } = cat.info[i], d = n.match(/^([A-Z]*)(\d+)([A-Z]*)$/); l = !t || !d ? [] : [...new Set([n + '/' + t, d[1] + d[2].padStart(3, '0') + d[3] + '/' + String(t).padStart(3, '0'), d[1] + d[2].padStart(3, '0') + d[3] + '/' + t])]; if (said1.size > 4000) said1.clear(); said1.set(i, l); } return l; }
function apart(a, b) { let p = Float32Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { const c = new Float32Array(b.length + 1); c[0] = i; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : b[j - 1] === '/' && a[i - 1] === '1' ? .5 : 1), p[j] + 1, c[j - 1] + (b[j - 1] === '/' ? .5 : 1)); p = c; } return p[b.length]; }
function fits(texts, i) { let top = 0; for (const [s, p] of texts) { if (p < .5) continue; const m = s.toUpperCase().replace(/O/g, '0').match(/[A-Z]{0,2}\d[\d\/A-Z ]*\d/g); if (!m) continue; for (const w of m) { const d = w.replace(/^[A-Z]+(?=\d)/, x => /^(TG|GG|SV|RC|H|SH)$/.test(x) ? x : '').replace(/[^0-9A-Z\/]/g, ''); if (d.replace(/\D/g, '').length < 3) continue; for (const e of should(i)) top = Math.max(top, (1 - apart(d, e) / e.length) * (p > .7 ? 1 : .93)); } } return top; }

/* ---------- which card is it ---------- */
const T = { sure: .78, gap: .07, less: .68, clear: .13, num: .5, near: .16, ask: .64 }; // measured with 126 real cards tilted, blurred, dark and shiny; other things stay under .59
async function photo(im, q, flip) { const W = 520, H = 726, c = cut(im, q, 900), x = canvas(W, H), d = x.createImageData(W, H), n = W * H; warp(c.src, c.q, W, H, (i, r, gr, b) => { const j = (flip ? n - 1 - i : i) * 4; d.data[j] = r; d.data[j + 1] = gr; d.data[j + 2] = b; d.data[j + 3] = 255; }); x.putImageData(d, 0, 0); return x.canvas.convertToBlob({ type: 'image/jpeg', quality: .86 }); }
let lastFlip = false;
const shelf = new Map(), done = new Set(), alikes = new Set(), asked = new Set(), waiting = []; // the collections and the cards already seen in this scan, and the doubtful ones left for the end
const fresh = (id, m) => ({ id, sum: new Float32Array(D), n: 0, t0: m.t0 ?? m.t, t: m.t, best: 0, reads: new Map(), code: new Map(), names: new Map(), texts: [], latin: 0, mute: 0, jp: false, flip: null, state: 'see', pick: -1, r: null, score: 0 });
const JP = 3; // how many letters a clear name must give for the card not to be Japanese
/* One good view of one card, already laid flat. Tries the edges as the finder saw them and then more closely, both ways up, and keeps the reading that fits best. */
async function study(k, m, last) {
  const im = m.im, q0 = m.q, w0 = q0[1][0] - q0[0][0], h0 = q0[3][1] - q0[0][1], mid = middle(q0), upside = q => [q[2], q[3], q[0], q[1]]; let best = null;
  const attempt = async q => { const l = await look(im, q); if (!l) return; const first = k.flip ?? lastFlip; let v = await print(first), flip = first, r = search(v, 12); if (!(k.flip !== null && r[0][1] > .62)) { const w = await print(true), r2 = search(w, 12); if (r2[0][1] > r[0][1]) { v = w; r = r2; flip = !first; } } if (!best || r[0][1] > best.r[0][1]) best = { q, v, r, flip, crisp: l.crisp }; };
  const closer = async how => { if ((m.seen ?? 1) < .96) return; let q = q0; if (how) { const s = Math.min(im.width, im.height, h0 * 1.26), y = Math.max(0, mid[1] - h0 * .63), r = await find(im, Math.max(0, mid[0] - s / 2), y, Math.min(im.width, s), Math.min(im.height - y, h0 * 1.26)), z = shape(r.q); if (!r.ok || r.sharp < .03 || Math.hypot(middle(r.q)[0] - mid[0], middle(r.q)[1] - mid[1]) > w0 * .16 || Math.abs(z.w / w0 - 1) > .22 || Math.abs(z.h / h0 - 1) > .22) return; q = r.q; } q = snap(im, q); if (shape(q).ok) await attempt(q); };
  await attempt(around(q0, .975)); if (!best) return k; const enough = () => best.r[0][1] > .86; if (!enough()) await closer(1); if (!enough() && (best.r[0][1] < .76 || last)) await closer(0); if (best.r[0][1] < .6) await attempt(around(q0, .94)); if (best.r[0][1] < .52 && last) await attempt(around(q0, 1.03));
  if (k.n && cos(best.v, k.last) < .45 && best.r[0][1] > .62 && k.score > .62 && !same(best.r[0][0], k.r[0][0])) { await shut(k, true); const id = k.id; k = fresh(id, m); tracks.set(id, k); } // it was another card after all
  lastFlip = k.flip = best.flip; const good = Math.min(1, best.crisp / 14) * (m.seen ?? 1) ** 3 * Math.max(.12, Math.min(1, (best.r[0][1] - .3) / .55)) ** 2; k.last = best.v; k.t = m.t; k.n++; for (let i = 0; i < D; i++) k.sum[i] += best.v[i] * good; let s = 0; for (const a of k.sum) s += a * a; s = 1 / Math.sqrt(s || 1); k.v = k.sum.map(a => a * s); k.r = k.n > 1 ? search(k.v, 12) : best.r; if (best.r[0][1] > k.r[0][1] + .05) { k.r = best.r; k.v = best.v; } k.score = k.r[0][1]; k.top = Math.max(k.top || 0, k.score);
  const q = best.flip ? upside(best.q) : best.q;
  if (k.score > .36 || (m.score ?? 1) > .5) {
    const w = (m.seen ?? 1) > .7 ? await title(im, best.flip ? upside(around(q0, .985)) : around(q0, .985)) : [], got = w.reduce((a, [s, p]) => Math.max(a, p > .45 ? s.replace(/[^A-Za-z]/g, '').length * p : 0), 0); for (const [n, p] of called(w)) k.names.set(n, (k.names.get(n) || 0) + p);
    if (got >= JP) k.latin++; else if ((m.seen ?? 1) > .95 && best.crisp > 7) k.mute++; k.said = [...(k.said || []), ...w.map(x => x[0])].slice(-9);
    if ((m.src ?? 999) > 190) { const x = await read(im, q, side(k.r), k.score > .6 ? 2 : 3); k.texts.push(...x); for (const [i, p] of coded(x)) { k.code.set(i, (k.code.get(i) || 0) + p); k.latin++; } for (const [n, p] of numbers(x)) k.reads.set(n, (k.reads.get(n) || 0) + p); }
  }
  /* no letters at all in a clear name: a Japanese card. It has its own list, its own number and its own price */
  const mute = k.mute && !k.latin; if (mute && extra) await Promise.race([extra, new Promise(r => setTimeout(r, 20000))]); if (mute && cat.n > cat.en) { const j = search(k.v, 12, cat.en, cat.n), num = [...k.reads.keys()].some(n => (cat.by.get(n) || []).some(i => i >= cat.en && score(k.v, i) > Math.max(.5, j[0][1] - .12))); k.jp = j[0][1] > k.score - .06 || num; if (k.jp) { k.r = j; k.score = j[0][1]; } } else k.jp = false;
  const worth = good * Math.min(1, (m.src ?? 600) / 600); if (worth > k.best && k.score > .36) { k.best = worth; k.pic = await photo(im, best.q, best.flip); }
  if (k.state !== 'sure') await decide(k, last || k.r[0][1] > .82 && k.r[0][1] - (k.r.find(x => !same(x[0], k.r[0][0])) || [0, 0])[1] > .1); if (k.state === 'sure' && !k.jp && !k.lang && facts.code.has(k.sid)) { k.lang = tongue(k.texts, k.sid); if (k.lang) post({ type: 'lang', track: k.id, s: session, lang: k.lang }); }
  return k;
}
/* "POR LA 064/088": the collection's letters, the number and the total agree. That names one card by itself, even when the picture is out of sight. */
function coded(texts) { const out = new Map(); for (const [s, p] of texts) { if (p < .72) continue; const m = s.toUpperCase().match(/^(.*?)(\d{3})\s?\/\s?(\d{2,3})/); if (!m) continue; const w = m[1].replace(/[^A-Z0-9]/g, ''), n = +m[2] + '/' + +m[3]; for (const i of cat.by.get(n) || []) { const f = cat.info[i].f, c = f && facts.code.get(f.sid); if (c && w.includes(c) && !cat.info[i].odd && ![...out.keys()].some(j => cat.info[j].f === f)) out.set(i, p); } } return out; }
/* where the number is printed: at the left since 2017, at the right before that */
const side = r => { let a = 0, b = 0; for (const [i] of r.slice(0, 5)) { const y = cat.rows[i][5] ? 2020 : cat.info[i].f?.year || 0; if (!y || y > 2015 && y < 2018) a = b = 1; else if (y > 2016) a = 1; else b = 1; } return a && b ? 2 : a ? 0 : 1; };
const had = k => { const top = k.r[0][1]; return k.r.some(([i, s]) => s > top - .04 && (done.has(describe(i).key) || alikes.has(describe(i).key))); };
/* the cards whose name is the one printed on top, best picture first; null when no name could be read, or when it belongs to a neighbour */
function named(k) {
  if (k.jp || !k.names.size) return null; let out = null, top = -1; for (const [n, v] of k.names) { const l = (cat.names.get(n) || []).map(i => [i, score(k.v, i)]).sort((a, b) => b[1] - a[1]); if (l.length && l[0][1] + v * .04 + n.length * .002 > top) { top = l[0][1] + v * .04 + n.length * .002; out = l; } }
  return out && out[0][1] > .4 && out[0][1] > k.top - .2 ? out : null;
}
/* the same drawing printed again in another collection: only the number can tell them apart */
const twins = (i, j) => { const a = i * D, b = j * D; let d = 0; for (let c = 0; c < D; c++) d += cat.vec[a + c] * cat.vec[b + c]; return d > .86; };
async function decide(k, last) {
  const N = named(k); if (N) { const t = k.r[0]; /* another name with a much better picture wins over a badly read name */ if (!(plain(short(cat.rows[t[0]][1])).includes(plain(short(cat.rows[N[0][0]][1]))) && t[1] > N[0][1] + .05)) { k.r = N.slice(0, 24); k.score = k.r[0][1]; k.named = true; } else k.named = false; } else k.named = false;
  let r = k.r, pick = -1, why = ''; const top = r[0], other = r.find(x => !same(x[0], top[0])), gap = top[1] - (other ? other[1] : 0), said = [];
  for (const [n, p] of k.reads) for (const i of cat.by.get(n) || []) { if (k.jp !== i >= cat.en) continue; const s = score(k.v, i); if (s > T.num && s > top[1] - T.near) said.push([i, s, p]); }
  if (!said.length && k.reads.size) { // a symbol next to the number is sometimes read as one more digit: accept it when only one of the look-alikes fits
    const fit = r.filter(([i, s]) => s > top[1] - .1 && s > T.less && cat.info[i].t && [...k.reads.keys()].some(x => { const [a, b] = x.split('/'), t = String(cat.info[i].t); return a === cat.info[i].n && b !== '0' && (b.startsWith(t) || t.startsWith(b) || b.length === t.length && [...b].filter((c, j) => c !== t[j]).length === 1); })); if (fit.length && fit.every(x => same(x[0], fit[0][0]))) said.push([fit[0][0], fit[0][1], .5]);
  }
  const sure = [...k.code].map(([i, p]) => [i, p, score(k.v, i)]).filter(x => x[1] > 1.45 && x[2] > .24 || x[1] > .86 && x[2] > .4 && x[2] > top[1] - .2).sort((a, b) => b[1] - a[1]);
  /* readings with a digit missing still tell apart the few cards that look like this one */
  const like = r.filter(([i, s]) => s > Math.max(.42, top[1] - (k.named ? .2 : .12))).map(([i, s]) => [i, s, fits(k.texts, i)]).sort((a, b) => b[2] - a[2] || (cat.info[a[0]].odd ? 1 : 0) - (cat.info[b[0]].odd ? 1 : 0) || b[1] - a[1]), rest = like.find(x => !same(x[0], like[0][0])), twin = r.some(([i, s]) => s > top[1] - .2 && !cat.info[i].odd && !same(i, top[0]) && twins(i, top[0]));
  const both = k.named ? N.filter(([i, s]) => s > .25 && fits(k.texts, i) >= .9).sort((a, b) => (cat.info[a[0]].odd ? 1 : 0) - (cat.info[b[0]].odd ? 1 : 0) || b[1] - a[1]) : []; // the name and the whole number, letter by letter
  if (sure.length && (sure.length === 1 || sure[0][1] > sure[1][1] * 1.8)) { pick = sure[0][0]; why = 'code'; }
  else if (both.length && both.every(x => same(x[0], both[0][0]))) { pick = both[0][0]; why = 'both'; }
  else if (said.length) { said.sort((a, b) => b[1] - (cat.info[b[0]].odd ? .03 : 0) - a[1] + (cat.info[a[0]].odd ? .03 : 0)); pick = said[0][0]; why = 'number'; }
  else if (like.length && like[0][2] >= .74 && like[0][2] - (rest ? rest[2] : 0) >= .2 && (like[0][1] > .55 || k.named)) { pick = like[0][0]; why = 'print'; }
  else if (!twin && k.named && (top[1] > .58 && gap > .05 || top[1] > .7 && gap > .035 && last)) { pick = top[0]; why = 'name'; }
  else if (!twin && !k.jp && (top[1] > T.sure && gap > T.gap || top[1] > T.less && gap > T.clear) && (k.n > 1 || last)) { pick = top[0]; why = 'picture'; }
  else if (!twin && k.jp && last && top[1] > .74 && gap > .05) { pick = top[0]; why = 'picture'; }
  if (pick >= 0) { const tie = r.filter(x => same(x[0], pick)); k.state = 'sure'; k.pick = pick; k.key = describe(pick).key; k.name = describe(pick).name; k.sid = describe(pick).sid; shelf.set(k.sid, (shelf.get(k.sid) || 0) + 1); done.add(k.key); for (const [i, s] of [...r, ...(k.jp ? search(k.v, 6) : cat.n > cat.en ? search(k.v, 4, cat.en, cat.n) : [])]) if (s > k.score - .12 && twins(i, pick)) alikes.add(describe(i).key); post({ type: 'card', track: k.id, s: session, card: describe(pick), why, score: +score(k.v, pick).toFixed(3), n: k.n, photo: k.pic, t: k.t0, tie: tie.length }); k.pic = null; }
}
function choices(k) { const out = [], seen = new Set(); const add = i => { const c = describe(i); if (!seen.has(c.key)) { seen.add(c.key); out.push(c); } }; for (const n of k.reads.keys()) for (const i of cat.by.get(n) || []) if (k.jp === i >= cat.en && score(k.v, i) > .35) add(i); for (const [i, s] of k.r) if (s > k.score - .2) add(i); const nm = out[0] && plain(out[0].name); return out.slice(0, 8).map((c, i) => [c, i - (plain(c.name) === nm && shelf.has(c.sid) ? 20 : 0)]).sort((a, b) => a[1] - b[1]).map(x => x[0]).slice(0, 6); } // a reprint is most likely from a collection that this child is already showing
const doubt = k => { if (k.state !== 'see' || !k.r || had(k) || k.score < .74 && /energy/i.test(cat.rows[k.r[0][0]][1]) && !k.named) return false; const nm = i => plain(short(cat.rows[i][1])), a = k.r[0], z = k.r.find(x => nm(x[0]) !== nm(a[0])), clear = a[1] - (z ? z[1] : 0) > .1; return k.named && k.score > .55 || k.score > T.ask && (k.n > 1 || k.still || clear) || k.score > .6 && clear; };
function question(k) { if (!doubt(k)) return; const cards = choices(k), sig = cards.map(c => c.key).sort().join(); if (!cards.length || !k.still && asked.has(sig)) return; asked.add(sig); const a = k.r[0], nm = i => plain(short(cat.rows[i][1])), b = k.r.find(x => !same(x[0], a[0])), z = k.r.find(x => nm(x[0]) !== nm(a[0])); post({ type: 'ask', track: k.id, s: session, cards, score: +k.score.toFixed(3), photo: k.pic, t: k.t0, z: k.t, edition: (k.named || k.score > .74 || a[1] - (z ? z[1] : 0) > .1) && !!b && cards.length > 1 && nm(b[0]) === nm(a[0]) }); }
async function shut(k, later) { tracks.delete(k.id); if (k.state === 'see' && k.r) { await decide(k, true); if (k.state === 'see') later ? waiting.push(k) : question(k); } }
async function view(m) { // one view sent by the helper that watches
  if (m.s !== session || stop === session) { m.im.close(); port.postMessage({ type: 'read', gid: m.gid, state: 'off' }); return; }
  let k = tracks.get(m.gid); if (!k) tracks.set(m.gid, k = fresh(m.gid, m)); try { if (k.state !== 'sure') k = await study(k, m); } finally { m.im.close(); port.postMessage({ type: 'read', gid: m.gid, state: k.state, name: k.name || '', key: k.key || '', had: k.state !== 'sure' && !!k.r && had(k), score: k.score }); }
}
async function better(m) { const k = tracks.get(m.gid); try { if (m.s === session && k?.state === 'sure') { const q = snap(m.im, m.q); post({ type: 'photo', track: k.id, s: session, photo: await photo(m.im, shape(q).ok ? q : around(m.q, .985), k.flip) }); } } finally { m.im.close(); } }

/* ---------- photos ---------- */
let still = 1e6;
async function picture(m) {
  const im = m.image, W = im.width, H = im.height, t0 = performance.now(), out = [], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), l = await spot(im), light = seen.light;
  for (const n of W * H > 6e6 ? [2, 3] : [2]) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const w = W * (n === 2 ? .6 : .42), h = H * (n === 2 ? .6 : .42), x = (W - w) * (n > 1 ? a / (n - 1) : 0), y = (H - h) * (n > 1 ? b / (n - 1) : 0); for (const c of await spot(im, x, y, w, h, .42)) { const cutOff = c.q.some(p => p[0] < x + 2 && x > 2 || p[1] < y + 2 && y > 2 || p[0] > x + w - 2 && x + w < W - 2 || p[1] > y + h - 2 && y + h < H - 2), i = l.findIndex(z => far(z.m, c.m) < Math.min(z.w, c.w, z.h, c.h) * .5 || over(z.q, c.q) > .55); if (i < 0) { if (!cutOff) l.push(c); } else if (!cutOff && Math.max(c.w, c.h) < Math.min(w, h) * .8 && c.s > l[i].s - .12 && Math.max(l[i].w, l[i].h) < Math.max(W, H) * .4) l[i] = c; } }
  const give = async f => { const v = flat(im, (await tight(im, f.q)).q); if (!v) return null; const k = fresh(still++, { t: m.t }); k.still = true; const r = await study(k, { ...v, seen: f.seen, score: f.s, t: m.t }, true); if (r.state !== 'sure') question(r); out.push({ track: r.id, q: f.q.map(p => [p[0] / W, p[1] / H]), state: r.state, name: r.name || '', key: r.key || '', score: r.score }); return r; };
  for (const f of l.filter(f => f.seen > .45 && Math.min(f.w, f.h) > 60).sort((a, b) => b.w * b.h - a.w * a.h).slice(0, 60)) await give(f);
  if (!out.some(c => c.state === 'sure')) for (const [cx, cy, k] of [[.5, .5, 1], [.5, .5, .6], [.5, .5, .4]]) { const s = Math.max(W, H) * k, x = Math.max(0, W * cx - s / 2), y = Math.max(0, H * cy - s / 2), r = await find(im, x, y, Math.min(W - x, s), Math.min(H - y, s)); if (r.ok && r.sharp > .03) { const g = await give({ q: r.q, seen: inside(r.q, W, H), s: .6, w: r.w, h: r.h, m: middle(r.q) }); if (g?.state === 'sure') break; } }
  for (let i = out.length - 1; i > 0; i--) if (out[i].key && out.slice(0, i).some(o => o.key === out[i].key && over(o.q, out[i].q) > .15)) out.splice(i, 1); im.close(); post({ type: m.type === 'shot' ? 'shot' : 'frame', id: m.id, s: session, t: m.t, cards: out, light, ms: Math.round(performance.now() - t0) });
}
let line = Promise.resolve(); const next = (m, f) => { line = line.then(f).catch(e => { if (m.image) try { m.image.close(); } catch (_) {} post({ type: 'error', on: m.type, id: m.id, s: m.s, message: String(e?.message || e) }); }); };
function told(m) { if (m.type === 'start') next(m, () => { session = m.s; tracks.clear(); shelf.clear(); done.clear(); alikes.clear(); asked.clear(); waiting.length = 0; }); else if (m.type === 'view') next(m, () => view(m)); else if (m.type === 'photo') next(m, () => better(m)); else if (m.type === 'gone') next(m, async () => { const k = tracks.get(m.gid); if (k) await shut(k, m.later); }); else if (m.type === 'end') next(m, async () => { for (const k of [...tracks.values()]) await shut(k); for (const k of waiting.splice(0).sort((a, b) => b.score - a.score)) question(k); post({ type: 'ended', s: session }); }); }
self.onmessage = ({ data: m }) => { if (m.type === 'halt') { stop = m.s; return; } next(m, async () => {
  if (m.type === 'init') { port = m.port; if (port) port.onmessage = e => told(e.data); if (m.only) SIZE.list = 1; await load(m); }
  else if (m.type === 'start') { session = m.s; tracks.clear(); shelf.clear(); done.clear(); alikes.clear(); asked.clear(); waiting.length = 0; }
  else if (m.type === 'frame' || m.type === 'shot') await picture(m);
  else if (m.type === 'end') { for (const k of waiting.splice(0)) question(k); post({ type: 'ended', s: session }); }
}); };
