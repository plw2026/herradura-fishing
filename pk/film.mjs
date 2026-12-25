/* Kike World — opens a phone video by itself, inside the background worker, so it keeps going when the page is not the one in front.
   Reads MP4 and MOV files piece by piece (never the whole file at once) and hands out the sharpest picture of every moment. */
const dec4 = (d, o) => String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3)), hex = (n, l = 2) => n.toString(16).padStart(l, '0');
function* boxes(d, a, b) { while (a + 8 <= b) { let n = d.getUint32(a), h = 8; const k = dec4(d, a + 4); if (n === 1) { n = Number(d.getBigUint64(a + 8)); h = 16; } else if (n === 0) n = b - a; if (n < h) return; yield { k, a: a + h, b: Math.min(b, a + n) }; a += n; } }
const kid = (d, p, k) => { for (const x of boxes(d, p.a, p.b)) if (x.k === k) return x; return null; }, path = (d, p, ...ks) => ks.reduce((x, k) => x && kid(d, x, k), p);
async function moov(file) { // the index of the video: iPhones write it at the end of the file
  let at = 0; while (at + 8 <= file.size) { const h = new DataView(await file.slice(at, at + 16).arrayBuffer()); if (h.byteLength < 8) break; let n = h.getUint32(0), s = 8; const k = dec4(h, 4); if (n === 1 && h.byteLength >= 16) { n = Number(h.getBigUint64(8)); s = 16; } else if (n === 0) n = file.size - at; if (k === 'moov') return new DataView(await file.slice(at + s, at + n).arrayBuffer()); if (n < 8 || !/^[\w ©-]{4}$/.test(k)) break; at += n; } return null;
}
function codec(d, e) { // name and setup data of the picture format
  const k = e.k, box = n => { for (const x of boxes(d, e.a + 78, e.b)) if (x.k === n) return x; return null; }, bytes = x => new Uint8Array(d.buffer.slice(d.byteOffset + x.a, d.byteOffset + x.b)); let x;
  if ((k === 'avc1' || k === 'avc3') && (x = box('avcC'))) { const b = bytes(x); return { codec: k + '.' + hex(b[1]) + hex(b[2]) + hex(b[3]), description: b }; }
  if (/^(hvc1|hev1|dvh1|dvhe)$/.test(k) && (x = box('hvcC'))) { const b = bytes(x), v = new DataView(b.buffer); let f = v.getUint32(2), r = 0; for (let i = 0; i < 32; i++) { r = r << 1 | f & 1; f >>>= 1; } const c = [...b.slice(6, 12)]; while (c.length && !c[c.length - 1]) c.pop(); return { codec: (k === 'hev1' || k === 'dvhe' ? 'hev1.' : 'hvc1.') + ['', 'A', 'B', 'C'][b[1] >> 6] + (b[1] & 31) + '.' + (r >>> 0).toString(16) + '.' + (b[1] & 32 ? 'H' : 'L') + b[12] + c.map(n => '.' + n.toString(16)).join(''), description: b }; }
  if (k === 'av01' && (x = box('av1C'))) { const b = bytes(x), hi = b[2] >> 6 & 1; return { codec: 'av01.' + (b[1] >> 5) + '.' + String(b[1] & 31).padStart(2, '0') + (b[2] >> 7 ? 'H' : 'M') + '.' + (hi ? b[2] >> 5 & 1 ? '12' : '10' : '08') }; }
  if (k === 'vp09' && (x = box('vpcC'))) { const b = bytes(x); return { codec: 'vp09.' + [b[4], b[5], b[6] >> 4].map(n => String(n).padStart(2, '0')).join('.') }; } return null;
}
export async function openFilm(file) {
  const d = await moov(file); if (!d) throw Error('index'); const all = { a: 0, b: d.byteLength };
  for (const tr of boxes(d, 0, d.byteLength)) { if (tr.k !== 'trak') continue; const md = kid(d, tr, 'mdia'), hd = md && kid(d, md, 'hdlr'); if (!hd || dec4(d, hd.a + 8) !== 'vide') continue;
    const th = kid(d, tr, 'tkhd'), tv = d.getUint8(th.a), mx = th.a + (tv ? 52 : 40), fx = o => d.getInt32(mx + o) / 65536, turn = (Math.round(Math.atan2(fx(4), fx(0)) / (Math.PI / 2)) + 4) % 4, mh = kid(d, md, 'mdhd'), v1 = d.getUint8(mh.a), ts = d.getUint32(mh.a + (v1 ? 20 : 12)), st = path(d, md, 'minf', 'stbl'); if (!st) continue; const sd = kid(d, st, 'stsd'), en = [...boxes(d, sd.a + 8, sd.b)][0], c = en && codec(d, en); if (!c) throw Error('format ' + (en ? en.k : '?'));
    const W = d.getUint16(en.a + 24), H = d.getUint16(en.a + 26), sz = kid(d, st, 'stsz'), fixed = d.getUint32(sz.a + 4), n = d.getUint32(sz.a + 8); if (!n) throw Error('empty');
    const size = new Uint32Array(n), pos = new Float64Array(n), dts = new Float64Array(n), cts = new Float64Array(n), key = new Uint8Array(n); for (let i = 0; i < n; i++) size[i] = fixed || d.getUint32(sz.a + 12 + i * 4);
    { const s = kid(d, st, 'stts'), m = d.getUint32(s.a + 4); let i = 0, t = 0; for (let j = 0; j < m; j++) { const c = d.getUint32(s.a + 8 + j * 8), e = d.getUint32(s.a + 12 + j * 8); for (let q = 0; q < c && i < n; q++) { dts[i++] = t / ts; t += e; } } }
    { const s = kid(d, st, 'ctts'); let i = 0; if (s) { const m = d.getUint32(s.a + 4); for (let j = 0; j < m; j++) { const c = d.getUint32(s.a + 8 + j * 8), e = d.getInt32(s.a + 12 + j * 8); for (let q = 0; q < c && i < n; q++, i++) cts[i] = dts[i] + e / ts; } } for (; i < n; i++) cts[i] = dts[i]; }
    { const s = kid(d, st, 'stss'); if (s) { const m = d.getUint32(s.a + 4); for (let j = 0; j < m; j++) { const i = d.getUint32(s.a + 8 + j * 4) - 1; if (i < n) key[i] = 1; } } else key.fill(1); key[0] = 1; }
    { const co = kid(d, st, 'stco'), c6 = co ? null : kid(d, st, 'co64'), b = co || c6, m = d.getUint32(b.a + 4), off = j => co ? d.getUint32(b.a + 8 + j * 4) : Number(d.getBigUint64(b.a + 8 + j * 8)), sc = kid(d, st, 'stsc'), r = d.getUint32(sc.a + 4); let i = 0; for (let j = 0; j < r; j++) { const a = d.getUint32(sc.a + 8 + j * 12) - 1, per = d.getUint32(sc.a + 12 + j * 12), z = j + 1 < r ? d.getUint32(sc.a + 20 + j * 12) - 1 : m; for (let k = a; k < z && i < n; k++) { let o = off(k); for (let q = 0; q < per && i < n; q++, i++) { pos[i] = o; o += size[i]; } } } if (i < n) throw Error('table'); }
    let t0 = Infinity, t1 = 0; for (let i = 0; i < n; i++) { if (cts[i] < t0) t0 = cts[i]; if (cts[i] > t1) t1 = cts[i]; } const cfg = { codec: c.codec, codedWidth: W, codedHeight: H, optimizeForLatency: false }; if (c.description) cfg.description = c.description;
    const ok = async x => { try { return (await VideoDecoder.isConfigSupported(x)).supported; } catch (_) { return false; } }; if (typeof VideoDecoder === 'undefined') throw Error('decoder'); if (!await ok(cfg)) { cfg.hardwareAcceleration = 'prefer-software'; if (!await ok(cfg)) throw Error('format ' + c.codec); }
    return { file, n, size, pos, dts, cts, key, t0, len: t1 - t0 + 1 / 30, cfg, turn, W: turn & 1 ? H : W, H: turn & 1 ? W : H }; }
  throw Error('no picture');
}
const small = new OffscreenCanvas(96, 96).getContext('2d', { willReadFrequently: true });
function crisp(f, g) { small.drawImage(f, 0, 0, 96, 96); const d = small.getImageData(0, 0, 96, 96).data; let e = 0; for (let i = 0, j = 0; i < 9216; i++, j += 4) g[i] = d[j + 1]; for (let y = 8; y < 88; y++) for (let x = 8; x < 88; x++) { const i = y * 96 + x, a = g[i] - g[i + 1], b = g[i] - g[i + 96]; e += a * a + b * b; } return e; }
/* Goes through the video from second a to second b. use(frame, t, gray) gets the sharpest frame of every `win()` seconds and may take its time. */
export async function play(v, a, b, win, use, stop) {
  let first = 0; for (let i = 0; i < v.n; i++) { if (v.dts[i] > a + v.t0) break; if (v.key[i]) first = i; }
  const q = []; let wake = () => {}, err = null, end = false, buf = null, from = 0; const dec = new VideoDecoder({ output: f => { q.push(f); wake(); }, error: e => { err = e; wake(); } }); dec.configure(v.cfg); let i = first, flush = false, best = null, bs = -1, bt = 0, edge = a, bg = null, g = new Uint8ClampedArray(9216), spare = new Uint8ClampedArray(9216);
  const bytes = async i => { const s = v.pos[i], n = v.size[i]; if (!buf || s < from || s + n > from + buf.byteLength) { from = s; buf = new Uint8Array(await v.file.slice(s, Math.min(v.file.size, s + Math.max(n, 6e6))).arrayBuffer()); } return buf.subarray(s - from, s - from + n); };
  try { for (;;) {
    if (stop()) return false; if (err) throw err; while (i < v.n && v.dts[i] - v.t0 <= b + .5 && dec.decodeQueueSize + q.length < 5 && !err) { const data = await bytes(i); dec.decode(new EncodedVideoChunk({ type: v.key[i] ? 'key' : 'delta', timestamp: Math.round((v.cts[i] - v.t0) * 1e6), data })); i++; }
    if (!flush && (i >= v.n || v.dts[i] - v.t0 > b + .5)) { flush = true; dec.flush().then(() => { end = true; wake(); }, e => { err = err || e; wake(); }); }
    if (!q.length) { if (end) break; if (err) throw err; await new Promise(r => { wake = r; if (q.length || end || err || !flush && dec.decodeQueueSize < 3) r(); else setTimeout(r, 400); }); continue; }
    const f = q.shift(), t = f.timestamp / 1e6; if (t < a - .001 || t > b) { f.close(); continue; }
    if (best && t >= edge + win()) { const o = best; best = null; bs = -1; edge = t; try { await use(o, bt, bg); } finally { o.close(); } if (stop()) { f.close(); return false; } }
    const s = crisp(f, g); if (s > bs) { best?.close(); best = f; bs = s; bt = t; const o = bg || spare; bg = g; g = o; if (o === spare) spare = new Uint8ClampedArray(9216); } else f.close(); }
    if (best) { const o = best; best = null; try { await use(o, bt, bg); } finally { o.close(); } } return true;
  } finally { best?.close(); for (const f of q) f.close(); try { dec.close(); } catch (_) {} }
}
