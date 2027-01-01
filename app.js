/* Kike World — offline fishing helper. Plain script, no build step. */
{
'use strict';

/* ---------- constants ---------- */
const BOX = { s: 8.9, n: 10.3, w: -85.6, e: -84.1 };          // about 100 km around Herradura
const HOME = { lat: 9.6499, lon: -84.6648, name: 'Los Sueños Marina' };
const INNER_KM = 50;
const TZ_OFF = -6;                                            // Costa Rica, no daylight time
const TERR = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
const SEAM = (z, x, y) => `https://tiles.openseamap.org/seamark/${z}/${x}/${y}.png`;
const SAT = (z, x, y) => `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/g/${z}/${y}/${x}.jpg`;
const SATHD = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const OVERPASS = 'https://overpass-api.de/api/interpreter';
const SAT_KM = 25;
const TILE_CACHE = 'ff-tiles-v2';
// v1 kept satellite pictures in a form that phones count as very large; drop it.
try { 'caches' in self && caches.delete('ff-tiles-v1'); } catch (e) {}
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
if (LS.get('ff.cachev', 1) !== 2) { LS.set('ff.maps', null); LS.set('ff.cachev', 2); }  // maps must be downloaded again into the new store
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const R = Math.PI / 180;

/* Places for labels. ≈ means approximate position. */
const PLACES = [
  ['Los Sueños Marina', 9.6499, -84.6648], ['Jacó ≈', 9.615, -84.628], ['Puntarenas', 9.967, -84.833],
  ['Caldera port', 9.911, -84.719], ['Quepos', 9.457, -84.139], ['Tárcoles river', 9.786, -84.641],
  ['Isla Tortuga', 9.769, -84.893], ['Islas Negritos', 9.823, -84.846], ['Isla San Lucas', 9.939, -84.906],
  ['Isla Chira', 10.100, -85.146], ['Cabo Blanco', 9.558, -85.111], ['Montezuma ≈', 9.655, -85.069],
  ['Punta Leona ≈', 9.700, -84.668], ['Playa Hermosa ≈', 9.560, -84.580]
];

/* Known areas: general guidance only. */
const KNOWN = [
  { n: 'Herradura Bay rocky edges', lat: 9.6465, lon: -84.6765, ap: 1, sp: 'Roosterfish, jacks, snapper, grouper', t: 'Rocky bottom and structure in the bay. Roosterfish all year.' },
  { n: 'Punta Leona rocks', lat: 9.7010, lon: -84.6748, ap: 1, sp: 'Roosterfish, jacks, snapper', t: 'Rocky point north of the bay. Work the edges on a moving tide.' },
  { n: 'Tárcoles river mouth', lat: 9.786, lon: -84.645, ap: 1, sp: 'Snook, corvina, snapper', t: 'River mouths hold snook. Best on the falling tide.' },
  { n: 'Isla Tortuga (Tolinga and Alcatraz)', lat: 9.7638, lon: -84.8870, ap: 1, sp: 'Roosterfish, snapper, jacks, grouper', t: 'Popular inshore trip from Herradura, about 25 km out.' },
  { n: 'Jacó beach and jetty', lat: 9.612, lon: -84.632, ap: 1, sp: 'Snook, roosterfish', t: 'Surf fishing. Jetty to the south, river to the north.' },
  { n: 'Reefs in the outer bay', lat: 9.640, lon: -84.700, ap: 1, sp: 'Cubera, mullet and dogtooth snapper, grouper', t: 'Cubera snapper best May to November. The "Rocks and reefs" button lists the ones on the chart.' },
  { n: 'Shelf edge (about 200 m)', lat: null, lon: null, sp: 'Sailfish, marlin, dorado, tuna', t: 'About 20 to 35 km offshore. Follow the bold 200 m contour on the map. Billfish best December to May.' },
  { n: 'Isla San Lucas, inner gulf', lat: 9.9300, lon: -84.9082, ap: 1, sp: 'Snapper, corvina', t: 'Calmer, shallow gulf water.' },
  { n: 'Islas Negritos reserve', lat: 9.823, lon: -84.846, ap: 0, sp: 'Protected area', t: 'Biological reserve. Check SINAC rules before fishing nearby.' },
  { n: 'Cabo Blanco reserve', lat: 9.558, lon: -85.111, ap: 0, sp: 'Protected area', t: 'Absolute reserve with a marine zone. Fishing there may be banned.' }
];

/* Fitted tide constants for Playa Herradura. t = hours since 2026-12-01 00:00 local (UTC-6). */
const TIDE = {
  epoch: Date.UTC(2026, 11, 1, 6, 0),
  Z0: 1.4176,
  c: [ // amp (m), phase (deg), speed (deg/h)
    [1.1052, 227.119, 28.9841042], [0.18034, 136.651, 30.0], [0.24408, 248.007, 28.4397295],
    [0.11574, 350.170, 15.0410686], [0.04140, 177.818, 13.9430356], [0.01065, 148.837, 57.9682084],
    [0.00470, 303.949, 58.9841042],
    [0.18034 * 0.27, 136.651, 30.0821373],   // K2 tied to S2
    [0.11574 * 0.33, 350.170, 14.9589314]    // P1 tied to K1
  ]
};

/* ---------- small helpers ---------- */
function hav(a, b, c, d) { const dl = (c - a) * R, dn = (d - b) * R; const x = Math.sin(dl / 2) ** 2 + Math.cos(a * R) * Math.cos(c * R) * Math.sin(dn / 2) ** 2; return 6371 * 2 * Math.asin(Math.sqrt(x)); }
function brg(a, b, c, d) { const y = Math.sin((d - b) * R) * Math.cos(c * R); const x = Math.cos(a * R) * Math.sin(c * R) - Math.sin(a * R) * Math.cos(c * R) * Math.cos((d - b) * R); return (Math.atan2(y, x) / R + 360) % 360; }
function dest(lat, lon, km, deg) { const d = km / 6371, t = deg * R, p = lat * R, l = lon * R; const p2 = Math.asin(Math.sin(p) * Math.cos(d) + Math.cos(p) * Math.sin(d) * Math.cos(t)); const l2 = l + Math.atan2(Math.sin(t) * Math.sin(d) * Math.cos(p), Math.cos(d) - Math.sin(p) * Math.sin(p2)); return [p2 / R, l2 / R]; }
const compass = d => ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'][Math.round(d / 22.5) % 16];
const fmtDist = km => `${km < 10 ? km.toFixed(1) : Math.round(km)} km (${(km / 1.852).toFixed(1)} nm)`;
const fmtDepth = d => `${Math.round(d)} m · ${Math.round(d * 3.281)} ft · ${(d / 1.8288).toFixed(0)} fathoms`;
const fmtLL = (lat, lon) => `${Math.abs(lat).toFixed(5)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(5)}° ${lon >= 0 ? 'E' : 'W'}`;
function crParts(ms) { const d = new Date(ms + TZ_OFF * 3600e3); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), wd: d.getUTCDay() }; }
function fmtTime(ms) { const p = crParts(ms); const h = p.h % 12 || 12; return `${h}:${String(p.mi).padStart(2, '0')} ${p.h < 12 ? 'am' : 'pm'}`; }
function crMidnight(y, m, d) { return Date.UTC(y, m, d) - TZ_OFF * 3600e3; }
function todayKey() { const p = crParts(Date.now()); return `${p.y}-${String(p.m + 1).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`; }
const DAYN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/* ---------- tide model ---------- */
function tideAt(ms) {
  const t = (ms - TIDE.epoch) / 3600e3; let h = TIDE.Z0;
  for (const [a, p, w] of TIDE.c) h += a * Math.cos((w * t - p) * R);
  return h;
}
function tideExtremes(t0, t1) {
  const out = [], step = 6 * 60e3; let prev = tideAt(t0 - step), cur = tideAt(t0);
  for (let t = t0; t < t1; t += step) {
    const nxt = tideAt(t + step);
    if ((cur - prev) * (nxt - cur) < 0 || (cur - prev) === 0 && (nxt - cur) !== 0) {
      const den = prev - 2 * cur + nxt; const off = den ? 0.5 * (prev - nxt) / den : 0;
      const tt = t + off * step; out.push({ t: tt, h: tideAt(tt), hi: nxt < cur });
    }
    prev = cur; cur = nxt;
  }
  return out;
}

/* ---------- sun and moon (standard low-precision formulas) ---------- */
const E = R * 23.4397;
const toDays = ms => ms / 86400000 + 2440587.5 - 2451545;
function sunCoords(d) {
  const M = R * (357.5291 + 0.98560028 * d);
  const C = R * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const L = M + C + R * 102.9372 + Math.PI;
  return { dec: Math.asin(Math.sin(E) * Math.sin(L)), ra: Math.atan2(Math.sin(L) * Math.cos(E), Math.cos(L)) };
}
function moonCoords(d) {
  const L = R * (218.316 + 13.176396 * d), M = R * (134.963 + 13.064993 * d), F = R * (93.272 + 13.229350 * d);
  const l = L + R * 6.289 * Math.sin(M), b = R * 5.128 * Math.sin(F);
  return { ra: Math.atan2(Math.sin(l) * Math.cos(E) - Math.tan(b) * Math.sin(E), Math.cos(l)), dec: Math.asin(Math.sin(b) * Math.cos(E) + Math.cos(b) * Math.sin(E) * Math.sin(l)) };
}
function altitude(c, d, lat, lon) {
  const H = R * (280.16 + 360.9856235 * d) + lon * R - c.ra, p = lat * R;
  return Math.asin(Math.sin(p) * Math.sin(c.dec) + Math.cos(p) * Math.cos(c.dec) * Math.cos(H)) / R;
}
const sunAlt = ms => { const d = toDays(ms); return altitude(sunCoords(d), d, HOME.lat, HOME.lon); };
const moonAlt = ms => { const d = toDays(ms); return altitude(moonCoords(d), d, HOME.lat, HOME.lon); };
function moonAge(ms) { const s = 29.530588853; return (((toDays(ms) + 2451545 - 2451550.1) % s) + s) % s; }
function moonPhaseName(a) {
  if (a < 1.5 || a > 28) return 'New moon'; if (a < 6.4) return 'Waxing crescent'; if (a < 8.9) return 'First quarter';
  if (a < 13.8) return 'Waxing gibbous'; if (a < 15.8) return 'Full moon'; if (a < 21.1) return 'Waning gibbous';
  if (a < 23.6) return 'Last quarter'; return 'Waning crescent';
}
function crossings(fn, t0, t1, h0, step) {
  const out = []; let p = fn(t0) - h0;
  for (let t = t0 + step; t <= t1; t += step) {
    const c = fn(t) - h0;
    if (p === 0 || p * c < 0) { const tt = t - step + step * (p / (p - c)); out.push({ t: tt, up: c > p }); }
    p = c;
  }
  return out;
}
function transits(fn, t0, t1, step) {
  const out = []; let a = fn(t0 - step), b = fn(t0);
  for (let t = t0; t < t1; t += step) {
    const c = fn(t + step);
    if ((b - a) * (c - b) < 0) { const den = a - 2 * b + c; const off = den ? 0.5 * (a - c) / den : 0; out.push({ t: t + off * step, upper: c < b }); }
    a = b; b = c;
  }
  return out;
}

/* ---------- fishing day analysis ---------- */
function analyzeDay(t0) {
  const t1 = t0 + 86400e3, st = 5 * 60e3;
  const sun = crossings(sunAlt, t0, t1, -0.833, st);
  const rise = sun.find(x => x.up), set = sun.find(x => !x.up);
  const mc = crossings(moonAlt, t0 - 3600e3, t1 + 3600e3, 0.133, st);
  const mt = transits(moonAlt, t0 - 2 * 3600e3, t1 + 2 * 3600e3, 10 * 60e3);
  const majors = mt.map(x => ({ a: x.t - 3600e3, b: x.t + 3600e3, kind: x.upper ? 'Moon overhead' : 'Moon underfoot', c: x.t }));
  const minors = mc.map(x => ({ a: x.t - 45 * 60e3, b: x.t + 45 * 60e3, kind: x.up ? 'Moonrise' : 'Moonset', c: x.t }));
  const tides = tideExtremes(t0 - 7 * 3600e3, t1 + 7 * 3600e3);
  const age = moonAge(t0 + 43200e3);
  const phaseScore = 1 + Math.cos(4 * Math.PI * age / 29.530588853);   // 2 at new/full moon, 0 at quarters
  // score 10-minute slots
  const slots = [], N = 144;
  for (let i = 0; i < N; i++) {
    const t = t0 + i * 600e3 + 300e3; let s = 0; const why = [];
    const mj = majors.find(m => t >= m.a && t <= m.b); if (mj) { s += 3; why.push(mj.kind); }
    const mn = minors.find(m => t >= m.a && t <= m.b); if (mn) { s += 2; why.push(mn.kind); }
    if (rise && Math.abs(t - rise.t) <= 75 * 60e3) { s += 2; why.push('Sunrise'); }
    if (set && Math.abs(t - set.t) <= 75 * 60e3) { s += 2; why.push('Sunset'); }
    const rate = (tideAt(t + 15 * 60e3) - tideAt(t - 15 * 60e3)) * 2;   // m per hour
    if (Math.abs(rate) > 0.25) { s += 1; why.push(rate > 0 ? 'Rising tide' : 'Falling tide'); }
    const lastEx = tides.filter(x => x.t <= t).pop();
    if (lastEx && t - lastEx.t < 90 * 60e3 && t - lastEx.t > 20 * 60e3) { s += 1; why.push(lastEx.hi ? 'First of the falling tide' : 'First of the rising tide'); }
    slots.push({ t, s, why });
  }
  // merge into windows
  const wins = []; let cur = null;
  for (const sl of slots) {
    if (sl.s >= 4) { if (!cur) cur = { a: sl.t - 300e3, b: sl.t + 300e3, max: sl.s, why: new Set(sl.why), sum: sl.s }; else { cur.b = sl.t + 300e3; cur.max = Math.max(cur.max, sl.s); cur.sum += sl.s; sl.why.forEach(w => cur.why.add(w)); } }
    else if (cur) { wins.push(cur); cur = null; }
  }
  if (cur) wins.push(cur);
  wins.forEach(w => w.why = [...w.why].filter(x => !/tide/i.test(x) || true));
  const best = wins.filter(w => w.b - w.a >= 30 * 60e3).sort((a, b) => b.max - a.max || b.sum - a.sum).slice(0, 3).sort((a, b) => a.a - b.a);
  const sunBonus = majors.some(m => (rise && m.a < rise.t + 3600e3 && m.b > rise.t - 3600e3) || (set && m.a < set.t + 3600e3 && m.b > set.t - 3600e3)) ? 1 : 0;
  const rating = Math.max(1, Math.min(5, Math.round(1.5 + phaseScore * 1.1 + sunBonus)));
  const dayT = tides.filter(x => x.t >= t0 && x.t < t1);
  return { t0, t1, rise, set, majors, minors, tides, dayT, age, rating, best, slots };
}

/* ---------- tile math & depth data ---------- */
const lon2tx = (lon, z) => (lon + 180) / 360 * 2 ** z;
const lat2ty = (lat, z) => (1 - Math.asinh(Math.tan(lat * R)) / Math.PI) / 2 * 2 ** z;
const tx2lon = (x, z) => x / 2 ** z * 360 - 180;
const ty2lat = (y, z) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / 2 ** z))) / R;
function tilesFor(z, box) {
  const out = [];
  const x0 = Math.floor(lon2tx(box.w, z)), x1 = Math.floor(lon2tx(box.e, z));
  const y0 = Math.floor(lat2ty(box.n, z)), y1 = Math.floor(lat2ty(box.s, z));
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push([z, x, y]);
  return out;
}
const OFF = () => !navigator.onLine || /[?&]offline/.test(location.search);
let cacheOK = true;
async function openCache() { if (!cacheOK || !('caches' in self)) return null; try { return await caches.open(TILE_CACHE); } catch (e) { cacheOK = false; return null; } }
function fetchT(url, init = {}, ms = 20000) {
  const ac = 'AbortController' in self ? new AbortController() : null; const t = ac && setTimeout(() => ac.abort(), ms);
  return fetch(url, ac ? { ...init, signal: ac.signal } : init).finally(() => clearTimeout(t));
}
// Pictures: ask with cors first so the phone stores their real size; fall back if the server refuses.
async function getNet(url, mode) {
  if (mode !== 'img') return fetchT(url, { mode: mode || 'cors' });
  try { return await fetchT(url, { mode: 'cors' }); } catch (e) { return fetchT(url, { mode: 'no-cors' }); }
}
async function cachedFetch(url, opts = {}) {
  const c = await openCache();
  if (c) { try { const r = await c.match(url); if (r) return r; } catch (e) {} }
  if (opts.cacheOnly) {
    if (c && url.includes('s2cloudless-2025')) return c.match(url.replace('s2cloudless-2025','s2cloudless-2024'));
    return null;
  }
  const r = await getNet(url, opts.mode);
  if (c && r.ok) { try { await c.put(url, r.clone()); } catch (e) {} }
  return r;
}
const elevMem = new Map(); const pending = new Map();
let decodeCanvas = null;
async function decodePNG(blob) {
  const bmp = await createImageBitmap(blob);
  if (!decodeCanvas) { decodeCanvas = document.createElement('canvas'); decodeCanvas.width = decodeCanvas.height = 256; }
  const ctx = decodeCanvas.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, 256, 256); ctx.drawImage(bmp, 0, 0); bmp.close && bmp.close();
  const px = ctx.getImageData(0, 0, 256, 256).data; const e = new Float32Array(65536);
  for (let i = 0, j = 0; i < 65536; i++, j += 4) e[i] = px[j] * 256 + px[j + 1] + px[j + 2] / 256 - 32768;
  return e;
}
function getElev(z, x, y, cacheOnly) {
  const k = `${z}/${x}/${y}`;
  if (elevMem.has(k)) { const v = elevMem.get(k); elevMem.delete(k); elevMem.set(k, v); return Promise.resolve(v); }
  if (pending.has(k)) return pending.get(k);
  const p = (async () => {
    const r = await cachedFetch(TERR(z, x, y), { cacheOnly });
    if (!r || !r.ok) throw new Error('missing');
    const e = await decodePNG(await r.blob());
    elevMem.set(k, e); if (elevMem.size > 260) elevMem.delete(elevMem.keys().next().value);
    return e;
  })().finally(() => pending.delete(k));
  pending.set(k, p); return p;
}
const dataZoom = () => LS.get('ff.z12', false) ? 12 : 11;
async function sampleAt(z, lat, lon) {
  const fx = lon2tx(lon, z) * 256, fy = lat2ty(lat, z) * 256;
  const tx = Math.floor(fx / 256), ty = Math.floor(fy / 256);
  const e = await getElev(z, tx, ty, OFF());
  const px = Math.min(254, Math.max(0, fx - tx * 256 - 0.5)), py = Math.min(254, Math.max(0, fy - ty * 256 - 0.5));
  const i = Math.floor(px), j = Math.floor(py), a = px - i, b = py - j;
  return e[j * 256 + i] * (1 - a) * (1 - b) + e[j * 256 + i + 1] * a * (1 - b) + e[(j + 1) * 256 + i] * (1 - a) * b + e[(j + 1) * 256 + i + 1] * a * b;
}
// land height, only if that piece is already on the phone
async function getElevSaved(z, lat, lon) { const x = Math.floor(lon2tx(lon, z)), y = Math.floor(lat2ty(lat, z)), e = await getElev(z, x, y, true), i = Math.min(255, Math.floor((lon2tx(lon, z) - x) * 256)), j = Math.min(255, Math.floor((lat2ty(lat, z) - y) * 256)); return e[j * 256 + i]; }
async function depthAt(lat, lon) {
  if (window.KWSea) { try { await KWSea.load(); } catch (e) {} const q = KWSea.at(lat, lon); if (q) { if (q.d) return { elev: -q.d, z: 12, known: q.known, coast: q.shore }; let h = null; for (const z of [12, 11]) { try { const e = await getElevSaved(z, lat, lon); if (e > .5) { h = e; break; } } catch (e) {} } return { elev: h == null ? 1 : h, z: 11, land: true, unknown: h == null }; } }
  let sea = null, sz = null;
  for (const z of [SEAZ, 9, 8]) { try { sea = await sampleAt(z, lat, lon); sz = z; break; } catch (e) {} }
  let land = null;
  for (const z of (dataZoom() === 12 ? [12, 11] : [11])) { try { land = await sampleAt(z, lat, lon); break; } catch (e) {} }
  if (sea == null && land == null) return null;
  if (land == null) return { elev: sea, z: sz };
  if (sea == null) return Math.abs(land) > 0.5 ? { elev: land, z: 11 } : null;
  const v = blend(land, sea);
  return { elev: v, z: sz, shore: Math.abs(land) <= 0.5 && sea >= -0.5 };
}

/* ---------- rendering ---------- */
const WATER = [[0, [196, 240, 244]], [5, [160, 228, 236]], [10, [120, 210, 230]], [20, [80, 186, 222]], [50, [44, 150, 204]], [100, [30, 116, 178]], [200, [22, 88, 146]], [500, [16, 64, 112]], [1000, [12, 46, 84]], [3000, [6, 26, 52]]];
const LAND = [[0, [214, 206, 168]], [50, [176, 188, 130]], [300, [128, 160, 100]], [1000, [110, 130, 90]], [2500, [150, 130, 110]]];
function ramp(tab, v) {
  if (v <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) if (v <= tab[i][0]) { const [a, ca] = tab[i - 1], [b, cb] = tab[i]; const f = (v - a) / (b - a); return [ca[0] + (cb[0] - ca[0]) * f, ca[1] + (cb[1] - ca[1]) * f, ca[2] + (cb[2] - ca[2]) * f]; }
  return tab[tab.length - 1][1];
}
function levelsFor(z) {
  if (z <= 9) return [50, 100, 200, 500, 1000, 2000, 3000];
  if (z <= 11) return [10, 20, 30, 50, 75, 100, 150, 200, 300, 500, 1000, 1500, 2000, 3000];
  return [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000, 3000];
}
const opts = Object.assign({ contours: true, structure: true, seamarks: false, rings: true, rocks: true, peaks: true, base: 'sea', alpha: 0.55, steep: false, measured: false }, LS.get('ff.layers', {}));
// the living sea map is the first thing everyone sees once; after that each person keeps their own choice
if (!LS.get('ff.seamap', false) || !['sea', 'sat', 'sathd'].includes(opts.base)) { opts.base = 'sea'; LS.set('ff.seamap', true); LS.set('ff.layers', opts); }
const seaOK = () => !!(window.KWSea && KWSea.supported());

// The open terrain tiles hold sea-floor depths only up to zoom 10. From zoom 11 on they hold
// land heights with the sea set to 0, so we take land from zoom 11/12 and water from zoom 10.
const SEAZ = 10;
async function gridAt(z, x, y, sz) {
  if (z === sz) return getElev(z, x, y, OFF());
  const sc = 2 ** (z - sz), bx = Math.floor(x / sc), by = Math.floor(y / sc);
  const src = await getElev(sz, bx, by, OFF());
  const ox = (x - bx * sc) * 256 / sc, oy = (y - by * sc) * 256 / sc, k = 1 / sc;
  const g = new Float32Array(65536);
  for (let j = 0; j < 256; j++) {
    const py = Math.min(254.999, Math.max(0, oy + (j + 0.5) * k - 0.5)), j0 = Math.floor(py), b = py - j0;
    for (let i = 0; i < 256; i++) {
      const px = Math.min(254.999, Math.max(0, ox + (i + 0.5) * k - 0.5)), i0 = Math.floor(px), a = px - i0, q = j0 * 256 + i0;
      g[j * 256 + i] = src[q] * (1 - a) * (1 - b) + src[q + 1] * a * (1 - b) + src[q + 256] * (1 - a) * b + src[q + 257] * a * b;
    }
  }
  return g;
}
const blend = (l, w) => Math.abs(l) > 0.5 ? l : (w < -0.5 ? w : -0.5);
async function tileGrid(z, x, y) {
  if (window.KWSea) { try { await KWSea.load(); const g = KWSea.tile(z, x, y); if (g) return g; } catch (e) {} }
  if (z <= SEAZ) return getElev(z, x, y, OFF());
  const sea = await gridAt(z, x, y, SEAZ);
  let land = null;
  for (const lz of (dataZoom() === 12 && z >= 12 ? [12, 11] : [11])) { try { land = await gridAt(z, x, y, lz); break; } catch (e) {} }
  if (!land) return sea;
  const g = new Float32Array(65536);
  for (let i = 0; i < 65536; i++) g[i] = blend(land[i], sea[i]);
  return g;
}

function paint(cv, g, z, y) {
  const ctx = cv.getContext('2d'); const img = ctx.createImageData(256, 256); const d = img.data;
  const lat = ty2lat(y + 0.5, z); const ps = 40075016.686 * Math.cos(lat * R) / (256 * 2 ** z);
  const Lx = -0.5, Ly = 0.5, Lz = 0.7071;
  const thr = Math.tan((z >= 12 ? 4 : 2.5) * R);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
    const k = j * 256 + i, e = g[k];
    const ex = (g[j * 256 + Math.min(255, i + 1)] - g[j * 256 + Math.max(0, i - 1)]) / (2 * ps);
    const ey = (g[Math.max(0, j - 1) * 256 + i] - g[Math.min(255, j + 1) * 256 + i]) / (2 * ps);
    const water = e < 0, f = water ? 4 : (z >= 13 ? 1.6 : 2.4);
    const nx = -ex * f, ny = -ey * f, nl = Math.hypot(nx, ny, 1);
    const sh = Math.max(0, (nx * Lx + ny * Ly + Lz) / nl);
    let c = water ? ramp(WATER, -e) : ramp(LAND, e);
    const m = water ? 0.55 + 0.6 * sh : 0.35 + 0.85 * sh;
    let r = c[0] * m, gg = c[1] * m, b = c[2] * m;
    if (water && opts.structure && -e > 5 && -e < 250) {
      const sl = Math.hypot(ex, ey);
      if (sl > thr) { const a = Math.min(0.75, (sl - thr) / thr * 0.6 + 0.25); r = r * (1 - a) + 255 * a; gg = gg * (1 - a) + 61 * a; b = b * (1 - a) + 139 * a; }
    }
    const q = k * 4; d[q] = r; d[q + 1] = gg; d[q + 2] = b;
    d[q + 3] = opts.base === 'sea' ? (water ? 255 : 0) : water ? Math.round(255 * Math.min(1, opts.alpha + Math.min(0.35, -e / 600)) * Math.min(1, Math.max(0, (-e - 1.5) / 12))) : 0;
  }
  ctx.putImageData(img, 0, 0);
  if (opts.contours) drawContours(ctx, g, levelsFor(z));
}
function drawContours(ctx, g, levels) {
  // marching squares on depth (positive down), water only
  const bold = new Set([100, 200, 500, 1000]);
  for (const L of levels) {
    ctx.beginPath(); let any = false;
    for (let j = 0; j < 255; j++) for (let i = 0; i < 255; i++) {
      const k = j * 256 + i;
      const a = -g[k], b = -g[k + 1], c = -g[k + 257], d = -g[k + 256];
      const mn = Math.min(a, b, c, d), mx = Math.max(a, b, c, d);
      if (L <= mn || L > mx) continue;
      const pts = [];
      const ed = (v0, v1, x0, y0, x1, y1) => { if ((v0 < L) !== (v1 < L)) { const t = (L - v0) / (v1 - v0); pts.push([x0 + (x1 - x0) * t + 0.5, y0 + (y1 - y0) * t + 0.5]); } };
      ed(a, b, i, j, i + 1, j); ed(b, c, i + 1, j, i + 1, j + 1); ed(d, c, i, j + 1, i + 1, j + 1); ed(a, d, i, j, i, j + 1);
      for (let p = 0; p + 1 < pts.length; p += 2) { ctx.moveTo(pts[p][0], pts[p][1]); ctx.lineTo(pts[p + 1][0], pts[p + 1][1]); any = true; }
    }
    if (!any) continue;
    ctx.strokeStyle = bold.has(L) ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.42)';
    ctx.lineWidth = bold.has(L) ? 1.4 : 0.8; ctx.stroke();
  }
}
function paintMissing(cv) {
  return; // leave it clear so the built-in overview relief shows through
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#071c36'; ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(143,211,255,.12)'; ctx.lineWidth = 1;
  for (let i = -256; i < 256; i += 16) { ctx.beginPath(); ctx.moveTo(i, 256); ctx.lineTo(i + 256, 0); ctx.stroke(); }
}

/* ---------- map ---------- */
window.KWMap = { get map() { return map; }, get fix() { return lastFix && Date.now() - lastFix.t < 45000 ? lastFix : null; },
  get tracking() { return gpsWatch !== null; }, get following() { return follow; },
  recenter:()=>{ if(follow && KWMap.fix)centerBoat(lastFix); }, get weather() { return oceanData; }, get loading() { return !!fetchingWater; },
  refresh: () => waterUpdate(true), pause: () => { follow = false; SeaUI.update(); },
  go: selectView, spot: spotDialog, save: items => setSpots(items), stop: stopGPS, known: KNOWN, HOME, PLACES, LS, SAT, opts };
Object.assign(window, { openCache, OFF, fmtLL, showPoint, checkSaved, sunAlt, moonAlt });
let map, depthLayer, satLayer, satHDLayer, bmLayer, seaLayer, seaNo, rocksLayer, seamLayer, ringLayer, knownLayer, mineLayer, foundLayer, gpsMark, gpsAcc, gpsWatch = null, follow = false, lastFix = null;
const SEA_CREDIT = 'Adapted sea floor: <a href="https://www.gmrt.org" target="_blank" rel="noopener">GMRT</a> (Ryan et al. 2009, CC BY 4.0), <a href="https://www.gebco.net" target="_blank" rel="noopener">GEBCO</a> · Coast: GSHHG · Not for navigation';
function initMap() {
  const b = L.latLngBounds([BOX.s, BOX.w], [BOX.n, BOX.e]);
  map = L.map('map', { zoomControl: false, minZoom: 8, maxZoom: 18, maxBounds: b.pad(0.15), preferCanvas: true, attributionControl: true }).setView([9.635, -84.690], 12);
  map.attributionControl.setPrefix(false);
  const Depth = L.GridLayer.extend({
    createTile(c, done) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      const tb = { w: tx2lon(c.x, c.z), e: tx2lon(c.x + 1, c.z), n: ty2lat(c.y, c.z), s: ty2lat(c.y + 1, c.z) };
      if (tb.e < BOX.w - 0.3 || tb.w > BOX.e + 0.3 || tb.s > BOX.n + 0.3 || tb.n < BOX.s - 0.3) { paintMissing(cv); setTimeout(() => done(null, cv)); return cv; }
      tileGrid(c.z, c.x, c.y).then(g => { paint(cv, g, c.z, c.y); done(null, cv); }).catch(() => { paintMissing(cv); done(null, cv); });
      return cv;
    }
  });
  const Sat = L.TileLayer.extend({
    createTile(c, done) {
      const img = document.createElement('img'); img.alt = '';
      cachedFetch(SAT(c.z, c.x, c.y), { mode: 'img', cacheOnly: OFF() }).then(r => r ? r.blob() : null).then(bl => { if (bl && bl.size) { const src=URL.createObjectURL(bl);img.onload=img.onerror=()=>{URL.revokeObjectURL(src);done(null,img);};img.src=src; } else done(new Error('none'), img); }).catch(() => done(new Error('none'), img));
      return img;
    }
  });
  satLayer = new Sat('', { maxNativeZoom: 14, maxZoom: 18, attribution: 'Satellite: EOxCloudless 2025 by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2025)' });
  satHDLayer = L.tileLayer(SATHD, { maxNativeZoom: 18, maxZoom: 18, attribution: 'Sharp satellite: Esri, Maxar, Earthstar Geographics (online only)' });
  map.createPane('bm'); map.getPane('bm').style.zIndex = 150;
  bmLayer = L.tileLayer('bm/{z}/{x}/{y}.jpeg', { pane: 'bm', minNativeZoom: 4, maxNativeZoom: 7, maxZoom: 18, bounds: L.latLngBounds([8.6, -86.0], [10.6, -83.8]), attribution: 'Overview relief: NASA Blue Marble' });
  map.createPane('depth'); map.getPane('depth').style.zIndex = 250;
  depthLayer = new Depth({ pane: 'depth', tileSize: 256, maxZoom: 18, keepBuffer: 1, updateWhenIdle: true, attribution: SEA_CREDIT });
  const Seam = L.TileLayer.extend({
    createTile(c, done) {
      const img = document.createElement('img'); img.alt = '';
      cachedFetch(SEAM(c.z, c.x, c.y), { mode: 'img', cacheOnly: OFF() }).then(r => r ? r.blob() : null).then(bl => { if (bl && bl.size) { const src=URL.createObjectURL(bl);img.onload=img.onerror=()=>{URL.revokeObjectURL(src);done(null,img);};img.src=src; } else done(new Error('none'), img); }).catch(() => done(new Error('none'), img));
      return img;
    }
  });
  map.createPane('seam'); map.getPane('seam').style.zIndex = 260;
  seamLayer = new Seam('', { pane: 'seam', maxZoom: 18, maxNativeZoom: 15, minZoom: 9, attribution: 'Sea marks © OpenSeaMap' });
  if (opts.seamarks) seamLayer.addTo(map);
  if (seaOK()) { seaLayer = new KWSea.Layer({ lines: opts.contours, steep: opts.steep, measured: opts.measured, attribution: SEA_CREDIT }); }
  seaNo = new KWSea.Numbers();
  // on the sea map the land turns into a photo when you come close, if there is a photo for it
  for (const l of [satLayer, satHDLayer]) { l.ph = [0, 0]; l.on('tileload', () => { l.ph[0]++; seaPhoto(); }); l.on('loading', () => { l.ph = [0, 0]; }); l.on('tileerror', () => { l.ph[1]++; seaPhoto(); }); }
  map.on('zoomend', () => { if (opts.base === 'sea') seaClose(); });
  setBase(opts.base);
  map.attributionControl.addAttribution('<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>');
  rocksLayer = L.layerGroup(); if (opts.rocks) rocksLayer.addTo(map); try { reefFallback(); } catch (e) {} drawRocks();
  ringLayer = L.layerGroup([25, 50, 100].map(km => L.circle([HOME.lat, HOME.lon], { radius: km * 1000, color: '#ffe2a0', weight: 1.4, opacity: .5, dashArray: '2 8', lineCap: 'round', fill: false, interactive: false })));
  [25, 50, 100].forEach(km => { const p = dest(HOME.lat, HOME.lon, km, 225); ringLayer.addLayer(L.marker(p, { icon: L.divIcon({ className: 'lbl-place', html: `<span class="mpKm">${km} km</span>`, iconSize: [50, 14] }), interactive: false })); });
  if (opts.rings) ringLayer.addTo(map);
  const places = L.layerGroup(PLACES.map(([n, la, lo]) => L.circleMarker([la, lo], { radius: 3, color: '#fff', weight: 1, fillColor: '#0a2540', fillOpacity: 1, interactive: false }).bindTooltip(esc(n), { permanent: true, direction: 'right', className: 'lbl-place', offset: [4, 0] }))).addTo(map);
  map.on('zoomend', () => { if (map.getZoom() < 9) map.removeLayer(places); else if (!map.hasLayer(places)) places.addTo(map); });
  knownLayer = L.layerGroup().addTo(map); mineLayer = L.layerGroup().addTo(map); foundLayer = L.layerGroup().addTo(map);
  drawKnown(); drawMine(); drawFound();
  map.on('click', e => showPoint(e.latlng.lat, e.latlng.lng));
  map.on('dragstart', () => { follow = false; SeaUI.dismiss(true); });
  L.marker([HOME.lat, HOME.lon], { icon: pinIcon('home'), zIndexOffset: 400, alt: 'Marina' }).on('click', ev => { L.DomEvent.stopPropagation(ev); showPoint(HOME.lat, HOME.lon, { n: HOME.name }); }).addTo(map);
  mapExtras();
  $('zin').onclick = () => map.zoomIn(); $('zout').onclick = () => map.zoomOut();
  $('b-home').onclick = () => { follow = false; SeaUI.dismiss(); map.setView([HOME.lat, HOME.lon], 15); };
  $('b-gps').onclick = toggleGPS; $('b-layers').onclick = layersDialog; $('b-find').onclick = SeaUI.rocks; $('b-off').onclick = SeaUI.offline; $('b-3d').onclick = SeaUI.diveHere; $('b-3d').hidden = !window.KWDive?.ok();
  seaLegend();
  SeaUI.mount();
}
new MutationObserver(() => renderSpots()).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
function mapExtras() {
  // one short credit line that opens in full with a tap
  const at = map.attributionControl.getContainer(); at.setAttribute('role', 'button'); at.tabIndex = 0; at.onclick = e => { if (e.target.tagName !== 'A') at.classList.toggle('open'); };
  const draw = () => {
    const p = crParts(Date.now()), a = analyzeDay(crMidnight(p.y, p.m, p.d)), t = Date.now(), cur = a.best.find(w => t >= w.a && t < w.b), nb = a.best.find(w => w.a > t), b = $('mapNow'); b.hidden = false; b.classList.toggle('go', !!cur);
    const hour=cur?cur.b:nb?.a;
    b.innerHTML=SeaUI.ic('clock')+'<span><small>'+(cur?tr('Good until','Buena hasta'):nb?tr('Next window','Mejor hora'):tr('Fishing','Pesca'))+'</small><b>'+(hour?fmtTime(hour):tr('Best times','Mejores horas'))+'</b></span>';
  };
  draw(); $('mapNow').onclick = () => selectView('fish'); setInterval(() => { if (!document.hidden && $('v-map').classList.contains('show')) draw(); }, 60e3); new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
}
const seaPhoto = () => { if (seaLayer) seaLayer.photoOn = [satLayer, satHDLayer].some(l => map.hasLayer(l) && l.ph[0] > 1 && l.ph[0] > l.ph[1] * 2); };
function seaClose() {
  const near = map.getZoom() >= 12 && opts.base === 'sea' && seaOK(), hd = near && map.getZoom() >= 13 && !OFF();
  if (near) { if (!map.hasLayer(satLayer)) satLayer.addTo(map); } else { map.removeLayer(satLayer); if (seaLayer) seaLayer.photoOn = false; }
  if (hd) { if (!map.hasLayer(satHDLayer)) satHDLayer.addTo(map); } else map.removeLayer(satHDLayer);
}
function setBase(b) {
  opts.base = b;
  KWSea.load().then(()=>{
    if(opts.contours && !map.hasLayer(seaNo))seaNo.addTo(map);
    if(!opts.contours)map.removeLayer(seaNo);
  }).catch(()=>{});
  if (b === 'sea') {
    if (seaOK()) {
      map.removeLayer(depthLayer); map.removeLayer(bmLayer);
      KWSea.load().then(() => { if (opts.base !== 'sea') return; if (!map.hasLayer(seaLayer)) seaLayer.addTo(map); if (opts.contours && !map.hasLayer(seaNo)) seaNo.addTo(map); }).catch(() => { if (opts.base === 'sea') depthLayer.addTo(map); });
      seaClose();
    } else { map.removeLayer(satLayer); map.removeLayer(satHDLayer); bmLayer.addTo(map); depthLayer.addTo(map); depthLayer.redraw(); }
    seaLegend(); return;
  }
  if (seaLayer) map.removeLayer(seaLayer); bmLayer.addTo(map);
  if (!map.hasLayer(depthLayer)) depthLayer.addTo(map);
  if (b === 'sat' || (b==='sathd' && OFF())) { satLayer.addTo(map); if (!OFF()) satHDLayer.addTo(map); else map.removeLayer(satHDLayer); }
  else { map.removeLayer(satLayer); satHDLayer.addTo(map); if (!navigator.onLine) toast(tr('Sharp satellite needs internet. Offline, use Satellite instead.', 'El satélite nítido necesita internet. Sin señal, use Satélite.')); }
  depthLayer.redraw(); seaLegend();
}
// the colours of the legend are the colours of the water on screen
function seaLegend() { if (!$('ramp')) return; $('ramp').innerHTML = opts.base === 'sea' && seaOK() ? '<i style="flex:1;width:auto;background:linear-gradient(90deg,#ccf7e6,#6be6db 14%,#26bdcc 27%,#0f8fbd 42%,#0b69a6 56%,#094787 70%,#083069 82%,#071d4a)"></i>' : [0, 5, 10, 20, 35, 50, 75, 100, 150, 200, 500, 1000].map(v => { const c = ramp(WATER, v); return `<i style="background:rgb(${c.map(Math.round)})"></i>`; }).join(''); }
const ROCK_NAMES = { buoy_lateral:'Lateral buoy', buoy_cardinal:'Cardinal buoy', buoy_special_purpose:'Special buoy', light_major:'Light', light_minor:'Light', beacon_lateral:'Lateral beacon', beacon_cardinal:'Cardinal beacon', rock: 'Rock', bare_rock: 'Bare rock', stone: 'Rock', reef: 'Reef', shoal: 'Shoal', wreck: 'Wreck', obstruction: 'Obstruction', islet: 'Islet', cliff: 'Cliff' };
// Regional snapshot © OpenStreetMap contributors, ODbL 1.0.
// https://www.openstreetmap.org/copyright — source Overpass, 2026-12-21T18:47:51Z.
// Derived database distributed below under https://opendatacommons.org/licenses/odbl/1-0/.
// Each row is a type, name and [latitude, longitude] deltas in ten-millionths of a degree.
const reefDate='2026-12-21T18:47:51Z';
function regionalFeatures(){
  const data=[
["stone","Cuesta colorada",99538817,-846035617],
["light_major","",98223098,-848264547],
["light_major","",96276030,-846747309],
["rock","",95365690,-851129173],
["rock","",95380185,-851140183],
["rock","",95382540,-851114085],
["rock","Roca Del Minero",98775284,-841151516],
["stone","",99207040,-841773068],
["rock","",98919338,-841740389],
["beacon_lateral","",101048160,-843395757],
["beacon_lateral","La del Bast\u00f3n",100876497,-843416633],
["islet","",98713833,-849072602,2167,701,1030,-1560,344,-2253,-1374,-1386,-2601,0,-332,2084,211,938,555,1476],
["islet","Isla Herradura",96269328,-846706050,559,3244,1015,901,1345,695,1573,1776,1726,4633,254,2420,-279,2600,-736,952,406,2008,127,1930,257,1844,-3604,257,-1370,1261,406,1107,-1421,489,939,875,2360,-128,3299,1415,2385,824,609,1184,-3451,-77,-1205,438,1586,2908,2664,927,2437,669,2461,3269,5630,3730,3760,2010,4036,7253,4307,3058,4701,1129,3695,950,2155,-914,1364,-1638,-1687,-3568,-143,-5314,-251,-4660,-1615,-2730,-2728,-2730,-1759,-2549,1436,-3676,-1113,-3022,-287,-4077,287,-7462,467,-6080,251,-5351,72,-2220,1256,-1202,969,-255,1064,-1790,330,-1621,-762,-1982,-380,-2523,-762,-1956,-1345,-1184,-761,-824,0,-1647,-756,-1726,-3228,-1440,-1548,-1287,-127,-1159,659,-1210,1168,-360,1218,-232,863,-849,-26,-850,-939,-1415,-2106,-1030,-1243,-1364,50,-2677,508,-1184,685,-1828,-304,-1441,-1904,-1570,-2512,-2497,-355,-1210,559,-254,736,-231,76,-464,-635,-463,-939,90,-1168,-197,-2562,-704,254,-1454,-406,-1055,-1422,-592,-1015,-1468,-571,-1917,191,-721,888,-348,-51,-682,-1002,-772,-977,-1120,-153,-888,-761,-373,-1193,77,-1561,1365,-977,-477,-304,-913,863,-773,-546,-1145,-1586,-283,-888,-682,495,-966,-178,-695,-799,-115,-787,38,-711,-1081,140,-772,266,-283,1257,-181,685,-656,-51,-1004,-825,-605,-647,-978,-1979,-257,-318,1403,546,1068,482,759,-139,618,-762,270,-2258,-1171,634,-1429,-673,-1042,-634,-566,-1421,1068,-2233,-1146,-1282,-630,-1015,-322,-1066,232,-355,746,672,554,1117,617,926,425,1028,322,482,296,-507,425,-3360,-1151,-1974,-838,-1220,474,-431,1383,1005,972,269,637,-377,328,-1022,-18,-1257,-546,-1005,-310,-1166,164,-808,710,-125,1565,1005,1365,682,837,1381,1002,377,1292,-771,1947,-790,1365,-359,1020,-753,1201,-629,564,-1561,-400,-1328,-255,-556,-55,-144,838,-502,455,-682,-1092,-861,-237,-862,-36,-287,819,449,1783,520,1529,413,747,592,109,359,-219,215,-564,180,-855,197,-728,485,382,736,692,663,946,898,-473,-341,1274,377,637,1166,-473,485,18,897,3513,-251,1219,-1131,146,-251,783,610,655,772,-18,628,218,592,710,-162,418,-646,55,-2656,-1165,-1040,73,-718,182,125,764,1041,437,1005,-236,646,127,108,419,-126,309,-843,55,-646,382,1184,746,2046,546,1256,892,682,-200,538,-746,1221,-219,1543,128,807,619,503,1219,377,1110,-198,1820,40,2289,-1041,2317,-1066,1313,-1243,1132,-2234,2137,-1116,386,-1066,-1133,-1218,747,533,1158,-305,618,-1878,-155,-203,824,609,927,1269,180,2132,-669,863,-1030,1522,-257,889,669,253,1287,990,154,863,103,152,1262,-406,2239,-1269,850,-1522,875,-889,154,711,1133,1091,540,635,-283,660,798,1142,953,152,2110,-761,1519,355,438,1624,231,964,1673],
["islet","Islas Pajaros",98689697,-849102483,-624,725,468,2574,2121,4480,-26,2280,528,1314,736,3511,2118,1961,1295,402,2913,962,681,-130,211,-242,872,-1421,2211,-1532,-70,-2116,-2431,-2360,-1242,-2602,-2009,-2575,-1400,268,-872,269,-1771,-671,-1268,-1234,-819,-1824,-1622,-2039],
["islet","Islas Zopilote",99276889,-849223213,290,-157,1889,-2139,191,-362,-46,-285,-211,-251,-1691,-1244,-264,-288,-859,-1878,-363,-325,-196,-12,-312,263,-318,6381,192,295,277,161,1421,-159],
["islet","Isla Guayabo",99114829,-848770368,-603,51,318,1153,79,1341,713,456,317,778,344,-1207,1007,-1330,816,-280,396,-804,-423,-1073,-370,-1878,-260,-2505,37,-1690,752,-847,1585,-805,2562,-1134,1111,-1119,62,-979,546,-282,1118,-39,969,-631,977,-1127,89,-763,-386,-2065,-205,-1463,-845,-349,370,-1019,204,-2234,-918,-1494,-2695,-1717,-2739,-749,-2962,-2598,-1565,-1400,-1215,-832,-476,1529,-26,1314,-951,644,-319,1559,55,2223,-132,2092,-212,630,-581,121,-330,161,253,1513,-372,1518,-24,1497,-240,1346,-582,510,-555,348,-660,-53,-264,-644,-487,274,-623,450,-79,537,660,-108,-26,456,-484,1549,-1339,1563,-397,161,-284,563,126,912,720,2383,680,326,687,-349,264,-805,1242,322,1541,660,1281,1011,1320,1489,1301,1346,383,993,-256,593],
["islet","",97818867,-848907628,-936,531,-701,161,-400,-377,-234,-736,-410,-416,-168,-820,-405,-404,-352,500,-185,1019,410,751,-172,1083,-102,2000,-531,3033,-200,1609,-545,1305,-624,1329,-267,2597,-668,979,-303,1454,424,1782,924,665,1062,-754,1019,-2053,96,-1205,719,-413,956,186,670,543,225,894,-238,1368,468,416,800,94,1533,939,1530,481,638,-173,423,-469,1086,-73,235,-839,-264,-885,449,-1234,-375,-958,-752,-831,-300,-1698,-402,-978,-814,-524,-268,-840,-370,-994,-141,-1097,-271,-1681,-504,-529,-455,-103,-528,510,-328,567,-626,0,626,-2033,354,-1123,-211,-1126,170,-862,-767,-568],
["islet","Isla Mogote",93646858,-841155089,3828,3229,4740,-1601,3949,572,3612,1944,3949,-1944,3432,1746,2888,-1746,2643,-2829,-150,-5026,-10003,-2502,-3047,-771,-3436,-1911,-3702,1110,-2144,2487,-5917,-55,46,3075,-688,4222],
["islet","Isla Patricia",98818739,-849176538,1268,1663,793,-2360,1849,-2093,1057,-2950,-740,-3540,582,-3541,1162,-1663,1692,-1341,475,-3058,-687,-1931,423,-3058,793,-1341,1638,-2307,4069,-2092,2188,-51,455,-2041,-476,-1555,-2907,-751,-4175,-1824,-5698,772,-2229,2446,-1902,3487,-370,2682,1744,2575,1057,1663,-529,2253,-581,2200,-1057,4184,-423,3862,-264,2039,855,2909,-62,4762],
["islet","Isla Olocuita",93725705,-841559883,1453,858,3441,3025,-2613,2432,3545,1403,1218,-1193,3624,2203,-724,-2131,1135,-520,624,867,1616,594,1076,-1118,673,-1364,1098,401,921,2012,2573,349,118,1120,2263,-88,-813,-2220,828,-2099,1470,-2385,-2816,-1340,207,-2886,-2070,-787,-2080,886,-923,-3772,-2277,-157,-52,-1626,-2433,-787,13,994,1102,532,-3704,2094,-2174,-2938,-2862,-18,-761,1015,-1036,2570,-1553,0,-1246,1473,1139,2601],
["islet","Isla Muertos",98836813,-849223208,4175,-483,2589,-1663,2960,-1771,2166,-214,4281,375,3329,-643,3066,-1985,1955,-1341,5066,232,6930,4488,5338,6330,3118,1932,3329,2414,1784,537,5351,-537,1796,-1771,-634,-1448,-422,-2843,-687,-2575,1056,-1556,265,-2628,-323,-3443,2699,-2598,2169,-4366,634,-2790,-2008,-2253,-106,-2467,1268,-4346,1638,-1609,5605,-370,684,-4136,423,-1556,476,-2414,3963,-3808,3012,-2414,2431,-1932,1163,-2843,423,-3058,0,-1877,-3013,214,-4262,-4675,-4616,438,-3184,2060,-4531,-827,-2854,805,-2537,1985,-1480,161,-3998,-924,-5408,-5138,-1110,-1663,-2431,-912,-1351,1214,1034,2005,634,1180,-468,7215,-4235,3514,52,3809,53,5042,-211,1931,-959,3805,-4907,2525,-3964,3434,-1162,536,-4862,5847,-3700,6384,-7134,6759,-5866,1448,-635,-1931,-528,-1824,-1427,-53,-2854,3111,529,2360,423,3595],
["islet","Isla Serrucho",93539354,-841224624,-699,-1463,-2030,2,-1556,-2075,-2375,332,491,1328,-4669,2490,-901,1412,-2702,830,-1261,2118,-4226,2066,1760,1004,1030,1617,-429,1609,5337,-1359,4246,-412,3453,-999,2048,166,1884,-3071,599,-5595],
["islet","Negritos Afuera",98232235,-848404685,-19,670,-67,597,-152,583,-33,691,-33,791,20,805,106,784,86,443,106,469,0,369,-9,467,15,539,-6,516,46,430,53,536,-53,409,-93,228,-317,235,-231,100,-297,-27,-331,-281,-370,-315,-442,-389,-641,-429,-595,-477,-522,-469,-410,-342,-350,-67,-297,47,-357,215,-258,402,-297,369,-324,234,-330,101,-297,40,-265,-13,-244,-134,-215,-208,-129,-201,-129,-272,-194,-412,-166,-188,-251,-91,-244,71,-225,174,-145,349,-40,691,86,522,185,644,132,684,79,1315,-237,1488,-397,1086,-409,751,-384,631,-317,362,-713,670,-925,671,-780,308,-740,202,-780,402,-370,241,-614,550,-337,530,-238,510,-251,382,-264,576,-291,523,-212,309,-303,308,-318,215,-489,563,-198,711,80,496,158,416,324,449,244,302,179,342,33,536,-27,550,-66,470,-79,335,-145,396,-166,496,-171,268,-258,288,-198,215,-304,429,-185,396,-40,482,66,658,251,630,265,939,92,1005,53,886,238,697,423,818,555,684,502,563,449,617,463,724,383,886,291,791,436,818,674,670,991,1020,1440,1515,819,1167,569,577,779,938,740,765,317,670,93,952,-106,819,-53,737,331,698,647,469,601,241,463,356,324,436,310,744,172,489,126,617,-93,624,-291,751,-356,677,-146,631,27,751,171,536,251,503,344,422,350,362,337,483,317,631,146,556,92,1093,264,537,252,201,436,268,502,241,409,537,331,657,304,684,53,644,26,697,-112,885,-40,402,46,450,126,322,205,281,204,376,113,483,99,583,-119,577,-244,965,-291,1261,-106,610,-66,496,0,342,-40,416,-66,362,-125,248,-278,423,-343,328,-423,282,-324,167,-337,108,-403,94,-284,60,-344,161,-277,141,-291,214,-396,228,-450,141,-442,27,-450,-54,-370,-74,-330,-73,-310,-61,-354,-16,-363,50,-265,33,-191,-23,-232,-131,-109,-221,-56,-302,20,-352,50,-794,-7,-946,-59,-382,-278,-262,-608,-288,-912,-114,-561,47,-278,94,-581,389,-549,442,-330,423,-264,516,-251,429,-370,597,-265,456,-277,503,-350,590,-324,603,-73,483,-6,362,53,510,171,530,199,208,251,114,330,-7,542,-60,515,-61,674,-60,621,-74,780,-94,680,-47,562,141,198,127,80,175,46,147,-46,242,-972,845,-515,402,-634,637,-496,1033,-264,777,-198,912,119,1006,138,302,179,235,211,87,436,33,337,34,225,134,79,376,-86,161,-178,134,-638,207,-145,249,10,311,20,101,188,171,287,3,367,-144,188,-70,182,53,92,131,43,309,-76,358,-95,322,-588,1237,-218,718,-159,731,132,657,350,409,436,208,232,221,132,309,-33,375,-73,483,-145,737,-205,1147,-297,1019,-489,953,-311,435,-390,309,-495,449,-337,604,-179,576,-304,1140,-409,979,-595,1100,-211,724,-53,1006,-205,516,-463,383,-429,80,-396,-114,-298,-422,-343,-577,-324,-537,-568,-295,-476,-13,-608,228,-470,613,-257,735,-161,682,-143,424,-290,483,-595,349,-522,154,-456,47,-297,-7,-324,-13,-403,87,-225,241,-165,523,-119,899,-26,1059,53,1046,145,1610,218,1166,-13,477,-139,556,-476,429,-409,215,-469,174,-324,148,-430,214,-343,215,-106,168,-7,295,100,281,376,335,198,336,113,201,66,288,-106,523,-172,322,-119,342,-46,288,139,369,468,539,272,527,92,336,-145,322,-310,295,-285,288,-224,476,-60,349,27,375,-132,242,-195,50,-215,-3,-317,-54,-350,-101,-390,-67,-304,-73,-231,-34,-278,20,-251,114,-66,228,20,268,152,295,416,275,396,141,324,14,459,-47,314,-7,416,-50,489,-44,466,-34,340,-40,357,-167,271,-141,251,-295,159,-235,125,-315,166,-228,237,-195,271,-127,423,-134,350,-47,469,-94,569,-188,515,-140,601,60,212,147,152,349,33,785,53,610,99,939,297,912,529,616,528,778,251,859,-79,643,-251,1221,-185,643,-337,617,-264,590,19,497,351,590,548,523,337,442,264,544,27,616,-159,235,-357,288,-231,242,-165,275,-152,436,-20,409,-6,657,79,831,208,600,198,185,245,-7,373,-121,548,-670,413,-369,341,-235,350,-13,324,94,488,496,569,697,984,1315,377,563,370,577,938,932,780,382,515,141,588,53,509,0,386,61,73,171,0,208,-83,117,-208,127,-380,141,-859,456,-581,349,-965,898,-779,1382,-355,1146,-280,818,-85,872,52,812,-13,496,-337,603,-485,312,-321,245,-489,506,-376,459,-516,463,-548,583,-469,477,-384,596,-151,403,-34,382,139,295,383,60,503,-127,1083,-617,767,-550,674,-469,660,-483,476,-443,423,-402,476,-469,409,-577,410,-402,396,-121,502,40,516,201,304,175,218,301,86,383,-47,342,-178,744,-106,684,-26,939,145,979,291,1073,172,1287,-80,899,-52,1140,-53,1274,198,1287,145,979,185,617,185,416,344,80,317,-127,145,-503,53,-872,14,-925,79,-1019,79,-933,304,-1005,159,-356,416,-489,324,-429,264,-664,92,-644,27,-764,-119,-859,-212,-764,-125,-527,43,-321,106,-165,274,-332,515,-325,205,-349,106,-429,-20,-650,-46,-476,72,-463,212,-255,409,-248,919,-650,608,-644,422,-1127,318,-1488,53,-1462,-277,-1175,-662,-1091,-660,-765,-899,-1086,-370,-818,-66,-617,-66,-1207,198,-1221,515,-1555,450,-1529,449,-1931,449,-1475,344,-2012,528,-2414,133,-1583,237,-2119,370,-2440,306,-2786,619,-2579,496,-1540,548,-1410,727,-1167,621,-872,555,-1086,502,-952,238,-698,66,-576,-26,-429,-119,-564,53,-670,555,-1140,687,-966,581,-831,648,-885,720,-1523,245,-1414,-93,-966,-291,-1408,-251,-1127,27,-1193,132,-1315,132,-1126,291,-1650,-80,-1502,-52,-1166,330,-1207,502,-1167,1097,-1449,410,-442,621,-322,1044,-228,753,-67,845,-241,318,-470,66,-469,-14,-470,-251,-536,-489,-536,-555,-993,-251,-670,-145,-711,-79,-724,-93,-751,-66,-859,13,-992,212,-845,568,-912,727,-805,568,-710,753,-1194,529,-738,713,-871,661,-644,1004,-765,912,-979,1055,-1444,212,-1965,-302,-1633,-767,-1395,-1057,-939,-859,-1300,-647,-1382,-185,-1046,66,-1126,370,-711,489,-993,277,-1394,-66,-1355,-119,-872,-145,-858,40,-1368,198,-764,515,-1449,436,-1797,-132,-2092,-449,-1287,-529,-1288,-79,-1395,53,-1528,172,-1985,145,-1744,119,-1770,145,-2092,66,-1381,-185,-738,-515,-939,-555,-657,-661,-872,-436,-791,-277,-1032,-27,-953,-13,-858,79,-1033,238,-1274,251,-1421,278,-1207,357,-966,964,-1529,1137,-1368,1916,-1730,1453,-1207,1626,-871,1440,-738,1520,-617,475,121,384,174,343,456,271,456,172,362,363,476,390,134,496,54,753,-94,859,-154,251,-121,238,-335,-7,-443,-172,-623,-469,-1241,-568,-1073,-542,-979,-515,-925,-727,-1287,-753,-832,-344,-402,-357,-885,0,-658,199,-938,92,-1636,-198,-1489,-132,-1355,211,-979,423,-1368,185,-724,344,-1234,264,-1823,13,-1677,-185,-1529,-238,-1435,-621,-2092,-647,-697,-648,-262,-568,7,-548,47,-621,201,-483,282,-257,382,-232,355,-409,1107,-384,912,-356,818,-542,670,-582,523,-858,228,-873,27,-634,-147,-555,-242,-462,-80,-483,-34,-588,67,-647,215,-674,221,-701,40,-726,-53,-806,-295,-555,-242,-807,-456,-436,-429,-607,-657,-397,-617,-343,-791,-291,-899,-317,-764,-463,-496,-621,-349,-793,-107,-753,214,-608,181,-575,195,-515,302,-443,503,-231,556,-423,496,-423,168,-383,0,-344,-349,-297,-483,-158,-462,-80,-570,-132,-329,-244,-369,-218,-140,-232,47,-165,114,-53,456,-13,449,13,369,47,590,39,583,-79,604,-126,784,-26,704,264,1234,192,630,66,443,-79,422,-146,242,-337,201,-456,27,-376,-181,-436,-456,-463,-725,-198,-455,-205,-403,-324,-261,-343,-175,-317,-120,-416,-148,-582,-442,-244,-108,-503,-60,-337,114,-323,154,-341,221,-254,269,-324,295,-310,154,-568,141,-608,100,-284,128,-278,301,-218,711,-40,952,304,886,423,831,410,899,310,375,251,188,225,60,476,81,449,120,370,141,357,356,244,254,99,309,-13,295,7,278,76,235,211,80,321,-77,462,-221,337,-141,357,-54,178,181,126,269,20,690,-60,664,0,671,165,677,337,335,397,94,396,-194,364,-329,449,-174,377,87,350,349,125,456,33,744,-13,899,132,737,199,630,19,544],
["islet","Isla Comercio",98469200,-849164399,1593,6502,3594,4372,2613,-375,1061,-2548,185,-1020,-80,-2360,-528,-1877,-1533,-1529,-1982,-3219,-1110,-3675,-1112,-1971,-2033,-2642,-1110,-778,-1189,-134,-740,1207,-29,2347,981,2696,1519,2403,-100,2601],
["islet","",100690061,-849783361,354,1386,1244,1571,1309,2703,1726,438,1093,-183,1193,-4542,-7,-5252,-1141,-1828,-1022,95,-1736,228,-924,1369,-765,1897,-965,1084,-359,1034],
["islet","",100665873,-849758851,-586,1790,-681,1792,-385,1803,457,2468,437,2690,726,1877,732,1680,579,559,768,-190,614,-1832,1039,-2803,1055,-889,1761,-446,1597,-386,875,-273,616,-443,-242,-1782,-1178,-2319,-2316,-762,-1131,-1561,-1626,-1401,-2131,-618,-980,1046],
["islet","Isla P\u00e1jaros",100926603,-849967414,704,4521,2283,2512,3548,622,2493,1731,2202,379,2679,-105,2291,-1745,2963,-974,2101,-1262,3971,-242,1700,427,-2154,-3677,-3275,-2745,-2561,-1190,-962,-1639,-131,-1885,-2090,-756,-3707,1308,-5179,-112,-311,105,-3599,2545,-2966,2182],
["islet","Isla Toro",102025155,-852357759,1703,-764,633,-241,739,-242,1083,-255,1307,-214,1517,-175,1347,-241,1755,-349,1690,-429,1267,-375,2600,-751,1135,-349,1439,-724,2402,-1274,1439,-510,963,-282,990,-214,1056,-27,647,-107,422,-134,317,-188,369,-402,462,-550,753,-832,871,-938,620,-322,449,-121,792,-201,3959,-885,924,-389,885,-483,580,-537,212,-402,184,-657,66,-872,-184,-1073,-396,-1368,-581,-1716,-779,-1650,-647,-1073,-844,-1019,-753,-791,-910,-657,-1465,-724,-1188,-470,-1307,-214,-1544,53,-1360,268,-1174,497,-634,509,-515,523,-963,1167,-885,1100,-1016,952,-1782,1167,-1650,804,-858,363,-1174,362,-1782,254,-937,269,-739,295,-858,456,-2601,2159,-1465,1395,-1544,1622,-1109,1636,-924,1503,-937,1274,-924,1005,-2151,1891,-1861,1288,-700,550,-620,670,-224,617,-40,765,198,630,317,416,435,295,608,161,818,-27,1056,-242,1016,-456],
["islet","Isla Yuca",101363403,-851340832,95,902,271,1119,583,1363,1278,1835,2069,2017,1211,899,808,237,538,-248,544,-1192,476,-3389,178,-3238,-94,-1924,-147,-1936,-317,-1628,-525,-1304,-533,-1312,-584,-1196,-1165,-2015,-483,-1037,-100,-698,-364,-122,-316,182,-1293,4051,-1334,4863,-592,2067,-161,852,-43,852],
["islet","",101351961,-851242422,2498,5201,2701,2599,2500,0,-2056,-4387,-3045,-6012,-2598,0,0,2599],
["islet","Isla Paloma",101093979,-852023714,433,213,1726,382,1700,201,568,-47,369,-268,1000,-2253,119,-396,-3,-395,-152,-2790,-125,-825,-258,-690,-1802,-2696,-403,-255,-490,-9,-2906,217,-429,128,-256,248,-71,355,78,2193,72,476,-46,530,-355,1797,-5,563,-4,1281,-379,962,-21756,12288,-738,1999,2063,2042,416,-2667,-446,-989,20621,-12043,628,274,592,-197,239,371],
["islet","Isla Chora",98631156,-855135296,974,-1352,347,-1979,-1252,-1162,-1521,-1341,-1614,-2149,-1788,-1429,-1436,-2330,883,-1801,980,-94,-94,-1078,-278,-2335,169,-1978,1601,-726,1157,-185,87,-449,-1427,-443,-1872,-81,-1251,-493,-540,-1476,-1516,-352,-850,352,169,1213,-2334,1773,-1336,6,-2053,-799,-627,-626,-806,-985,-536,-267,-444,361,-175,720,-707,1171,269,448,-176,360,-447,-177,-713,-87,-888,723,-981,-355,-1519,-802,-1157,185,-975,1263,-800,363,-1872,-171,-1336,6,-619,1171,99,2156,274,1436,692,933,880,989,-46,587,-801,273,-859,728,-600,953,135,1387,-434,885,532,725,446,267,621,-542,802,-93,-86,719,1425,-96,2671,-552,1252,1073,1609,1071,1603,-97,1247,-186,1523,1970,1339,353,1424,-366,1068,-94,1251,803,1882,2565,985,746,892,266,1248,174,535,177,717,895,981,175,272,1077,629,1165,1159,-5,888,-633,794,-1711,-6,-1347,261,-1439],
["islet","",97712141,-848803720,-741,-385,-310,86,-183,698,-187,442,254,515,698,262,494,1012,510,652,466,147,208,-496,-75,-513,-438,-923,-337,-464,-359,-1033],
["islet","",97700758,-848831657,-926,-647,-226,469,72,878,-328,797,-4,730,404,76,215,-101,482,449,487,-73,425,-387,459,-49,286,-102,39,-904,-280,-281,-548,-20,-557,-835],
["islet","",97703457,-848800100,53,-1390,102,-943,-562,-226,-517,364,-626,1588,-626,444,-685,0,-566,0,-410,330,-306,849,-36,790,764,235,700,-194,912,-120,643,210,694,-977,466,-960],
["islet","",97700412,-848817184,1303,279,848,783,981,180,555,-444,898,82,727,-27,369,848,54,1053,1020,14,598,-179,593,-349,750,408,373,-874,-314,-603,-1157,-640,594,-1202,292,-782,649,-348,517,-603,11,-873,-377,-437,-756,242,-916,461,-927,112,-121,-1248,-811,-964,-919,-173,-973,315,-613,107,-538,-970,-702,-609,-326,-962,-696,-1397,-709,-874,-580,-124,-267,871,-308,1562,-224,1057,-485,214,-235,724,-545,1208,199,1139,568,1060,449,-349,595,188,278,1019,278,1105],
["islet","",97714367,-848800220,-766,63,-501,743,487,719,433,415,565,-721,207,-653,-425,-566],
["islet","",97634001,-848961800,-270,467,257,673,-31,736,26,316,362,-172,188,-612,25,-458,-192,-472,-247,-434,-118,-44],
["islet","",97635506,-848963327,-287,553,-307,1425,300,837,591,-304,496,-518,2,-1067,211,-539,-626,-109,-380,-278],
["islet","",97824890,-848902664,113,365,703,90,838,-833,322,-449,216,-756,-125,-516,-354,-373,-564,464,-278,385,-240,482,-305,361,-83,384,-243,396],
["islet","",97784060,-849057302,-1529,-229,-594,288,-562,679,66,538,615,530,1155,1,780,73,384,870,1052,567,810,19,424,-183,79,-722,-462,-875,-780,-390,-624,-266,-814,-900],
["islet","",97811596,-848929094,-375,-39,-638,418,-119,818,330,548,768,424,657,-80,379,253,375,-16,181,249,247,7,140,-509,-183,-228,-32,-216,-191,-95,-362,278,-269,-89,-125,-683,-167,-320,-287,-13,-329,-707],
["islet","",97630029,-848965203,-376,-39,-166,167,-117,476,-280,442,86,184,249,-56,236,327,-114,309,426,55,-18,1325,-360,101,-204,719,244,842,165,-276,131,-479,549,-292,325,-606,-155,-999,271,-296,401,383,121,589,559,-627,-184,-945,-498,-402,-277,-473,-624,-11,-390,-418],
["islet","",93703869,-841519198,-828,-687,74,-1057,-1810,-48,-1148,697,1369,468,-425,1406,-1976,779,1249,304,1134,-95,1321,-610,1040,-1157],
["islet","",93707603,-841514596,-535,-707,-1133,-546,-1155,175,-1190,658,-1397,220,-579,866,1025,259,512,668,1080,-816,889,1531,1887,315,1253,-332,638,-1421,-512,-538,-783,-332],
["islet","",93711666,-841494869,-1346,525,-2485,210,-103,2833,-518,2518,-725,1994,2278,840,3209,-735,0,-2099,1968,-1469,2588,-314,414,-2204,1760,-1049,1035,-1260,311,-1783,-1449,314,-2071,105,-311,2204,-828,1049,-1449,-1049,-2278,-630],
["islet","",101403996,-852457964,-19320,-42,-4700,-912,-6865,-1180,-4224,-698,-1901,-107,-1637,858,-934,1559,-4336,32623,649,2350,79,2334,977,1877,1796,1851,-423,2763,1136,1743,422,2065,2587,2580,6749,3536,9410,-1422,3354,-349,4657,987,2577,-2542,3406,-832,2350,-2655,2535,-1019,1072,-1607,3363,-405,3428,-1544,3222,-5569,2301,-2570,343,-2709,2377,-1395,3617,-2038,6231,-6813,4066,-2119,2904,-2253,-422,-1046,2006,-2253,1373,-644,1400,-536,1082,-188,872,-885,-502,-536,-634,-296,871,-1421,238,-1073,-609,-1122,-1081,-2311,-1218,-1799,-1475,-2841,-1029,-1288,-1637,-349,-1664,698,-2772,375,-2561,483,-2060,805,-2165,0,-2561,402,-7736,134,-8984,-655],
["islet","",98845004,-849204084,0,2896,2484,1234,898,939,952,1663,51,2466,345,3086,1215,3648,661,536,661,993,1479,2280,-211,2226,-159,2226,397,1315,1242,295,711,-726,-262,-2091,898,-1126,20,-1707,-733,-3148,-1427,-939,-555,-375,-581,-1181,-476,-1341,-185,-1663,-26,-3138,-1322,-2655,-739,-1931,-1559,-617,-1295,-778,-951,-1395,-1533,-992],
["islet","",100747617,-849509723,-290,491,0,525,419,294,452,-98,290,-491,193,-393,-161,-524,-484,32,-419,164],
["islet","",100732072,-849515029,516,1081,484,1146,580,393,1097,-164,516,230,-452,360,-677,33,-1322,-328,-645,0,-807,459,-129,557,226,655,65,655,-516,1146,-355,1114,129,721,2838,1179,871,98,645,-491,322,-917,420,-426,580,229,742,786,387,721,322,524,678,-66,451,-294,-32,-426,419,33,742,131,1903,-688,806,-99,903,-229,645,-688,677,-622,484,-131,677,-426,516,-786,258,-950,-32,-950,-484,-983,-709,-851,-355,-557,-548,-360,-677,-197,-452,0,-226,-328,-903,-458,-1096,-426,-903,753,-774,492,-65,-393,484,-655,258,-459,-451,-295,-678,66,-613,786,-680,254,-351,-943,-952,-622,-818,112,-524,-449,-446,-419,-902,231,-1227,804,-549,630,-291,697],
["islet","",100732117,-849516348,-762,-271,-533,194,342,-735,-266,-580,-1029,-310,-838,-425,-952,38,-685,735,342,658,648,812,609,1006,605,152,80,856,-228,966,737,975,984,189,667,-389,600,-306,90,-465,-234,-535,-288,-631,-152,-755,475,-894,-212,-285],
["islet","",100727415,-849514934,-27,-693,-382,-305,-465,0,-437,361,-27,443,328,555,382,305,519,-194,109,-472],
["islet","",100730638,-849509109,218,-777,328,-721,-273,-749,-574,-554,-1065,-389,-874,167,-874,915,-382,1082,328,1026,437,277,246,611,245,443,929,167,983,-389,300,-360,28,-749],
["islet","",100729682,-849507167,-410,-167,-683,-139,-464,84,-491,277,245,804,683,416,792,139,628,-527,-27,-499,-273,-388],
["islet","",100730791,-849500583,1037,358,862,-60,392,358,567,259,1097,-259,470,-477,587,0,627,-358,117,-656,-215,-517,509,0,1527,79,1194,-258,882,-736,744,-855,117,-736,-352,-616,-607,-319,-1019,140,-646,477,-254,497,-490,80,-920,-339,-783,40,-587,398,-177,597,39,384,-222,-414,-306,-408,-509,-60,-274,418,-20,636,-313,-179,0,-914,-39,-895,-500,-850,-725,-307,-473,-245,-624,-123,-453,41,-453,-123,-362,164,-463,388,-554,460,-211,338,383,971,312,1370,151,838,503,1042,434,371],
["islet","",100737366,-849504979,-166,-314,-321,-157,-285,-12,-167,205,-24,338,286,169,428,24,249,-253],
["islet","",100708217,-849525896,-355,-638,-873,-83,-765,56,-574,360,0,694,629,332,1420,84,491,-222,27,-583],
["islet","",100697628,-849516729,69,-565,-278,-354,-487,71,-522,212,-505,283,18,442,417,441,783,-106,505,-424],
["islet","",100696288,-849512523,52,-477,-209,-248,-104,-424,-400,-141,-696,18,-940,424,-121,530,469,459,662,283,1026,-194,261,-230],
["islet","",100694339,-849511604,-69,-477,-261,-248,-400,0,-314,-212,-295,-212,-627,336,-504,831,-70,1042,453,318,626,106,835,-318,418,-548,208,-618],
["islet","",100694966,-849514679,278,-106,0,-442,-261,-141,-261,300,52,248,192,141],
["islet","",100695088,-849523514,-244,-248,-191,-176,-105,-318,-261,-283,139,-424,18,-389,-244,-265,-313,-71,-365,106,-209,442,-70,353,157,213,-279,300,-243,512,104,495,627,371,609,124,504,-212,258,-255,108,-275],
["islet","",100694188,-849533612,313,-194,0,-424,-313,-194,-70,-566,-452,-230,-592,124,-174,442,18,548,295,441,488,159,487,-106],
["islet","",100688081,-849538418,122,-583,-192,-477,-400,-142,-365,36,-348,229,-122,495,313,460,487,176,505,-194],
["islet","",100688742,-849535520,0,-601,-383,-495,-435,-424,-243,124,-348,-88,-418,-71,-69,318,-244,141,-278,177,69,230,714,353,609,601,521,124,366,-89,139,-300],
["islet","",100683992,-849537393,70,-407,-261,-424,-209,-247,-487,159,-157,406,87,442,174,195,383,53,400,-177],
["islet","",100673232,-849553405,-49,-665,485,-543,-97,-517,-388,-370,-582,74,-607,641,-243,641,364,493,510,295,607,-49],
["islet","",100681517,-849570728,982,-3988,541,-1994,203,-996,-169,-963,-609,-103,-779,309,-541,482,-339,756,-812,275,-508,687,0,791,-474,412,-473,1307,575,1478,237,928,305,894,846,343,710,-206,305,-412],
["islet","",98412640,-848711456,-26,-470,-145,54,-40,349,92,161,119,-94],
["islet","",98478318,-848623735,152,-40,0,-194,-138,-54,-159,67,20,188,125,33],
["islet","",98477202,-848624070,132,-282,-79,-281,-198,-81,-199,201,40,430,145,134,159,-121],
["islet","",98468204,-848579934,581,-108,158,-777,-211,-751,-634,-510,-502,215,105,992,291,724,212,215],
["islet","",98468521,-848585299,528,-617,-158,-456,-423,-348,-423,268,-370,939,396,268,450,-54],
["islet","",98469128,-848589268,899,-349,291,-376,-159,-429,-555,-241,-661,80,-317,564,0,697,502,54],
["islet","",98468706,-848598924,845,-537,185,-563,-132,-563,-502,-349,-581,81,-450,429,53,912,185,429,397,161],
["islet","",98472511,-848598334,-502,-108,-476,54,-290,671,-450,509,-581,456,-159,322,397,537,317,268,106,509,290,322,159,671,264,295,449,-268,635,-242,290,-536,291,-403,-79,-375,26,-644,-291,-617,27,-536,-132,-483,-291,-402],
["islet","",98472577,-848879282,304,-644,159,-429,-318,-349,-422,-308,-476,27,-515,134,-93,483,172,482,410,228,462,309,317,67],
["islet","",98422577,-848945077,357,-268,-27,-483,-317,-201,-753,-54,-449,94,-172,295,225,309,475,134,436,241,225,-67],
["islet","",98362613,-848871075,26,-1126,-277,-832,-344,-429,-370,-67,-489,470,-475,952,211,1019,449,630,661,134,423,-375,185,-376],
["islet","",98505809,-848807064,211,-791,93,-805,-172,-375,-278,-121,-594,402,-608,698,185,469,357,67,343,456,251,161,212,-161],
["islet","",98518824,-848751636,489,215,515,-208,132,-396,-132,-147,66,-845,27,-791,-344,-41,-330,-161,-436,175,-357,389,-515,214,185,295,0,604,52,563,318,134,330,0],
["islet","",98506985,-848677178,158,-308,-264,-268,-264,-108,-185,228,135,367,222,143,198,-54],
["islet","",98410883,-848713079,951,-402,185,-456,-290,-537,-586,-172,-524,-69,-529,322,-264,670,186,440,501,-11,370,215],
["islet","",98433584,-848723084,661,-939,423,-590,158,-1046,-502,-348,-317,-322,-159,-510,-370,81,-211,590,238,456,-344,831,-317,1100,211,644,212,321,317,-268],
["islet","",98435910,-848728234,26,-429,-396,108,79,563,291,-242],
["islet","",98436623,-848729521,238,-1448,396,-912,-158,-698,-264,-322,290,-429,-53,-804,-634,80,-925,429,-740,724,-343,698,0,831,581,134,396,510,344,778,-106,590,-26,268,1004,-429],
["islet","",98441380,-848761091,-634,349,-80,671,185,670,635,242,845,-376,423,-617,-79,-510,-740,-321,-555,-108],
["bare_rock","",98214402,-848482624,60,121,-53,295,-46,154,-99,14,-73,-181,106,-248,105,-155],
["bare_rock","",98212922,-848480250,146,174,-205,362,-152,443,-53,429,-264,201,-238,-107,-476,-67,-264,-282,-132,-335,39,-442,133,-403,290,-40,238,389,251,201,291,-188,396,-335],
["bare_rock","",98214323,-848481041,-462,516,-225,128,-291,53,-185,-335,-66,-335,291,-362,343,-376,344,-201,330,416,-79,496],
["bare_rock","",98165991,-848630910,376,604,172,577,476,938,119,1100,846,912,1004,831,885,966,608,1127,740,1193,449,979,-224,1824,-767,2213,-436,2468,-1030,2320,-410,791,-727,402,-1757,-831,-754,0,-555,375,-1017,1636,-753,604,-754,456,-845,1086,-450,1301,53,1033,634,1609,1428,697,1268,-1233,2167,-993,1348,-778,714,-1153,733,-523,96,543,20,459,-129,530,-324,493,-482,530,-535,415,-1090,624,-840,402,-806,389,-726,523,-357,604,-370,1260,-265,859,-158,218,-96,27,-135,-7,-133,-134,-79,-211,-155,-467,-178,-187,-453,-171,-459,20,-532,429,-476,376,-700,321,-436,155,-522,154,-232,-87,-165,-155,-152,-422,86,-523,139,-952,-94,-731,-303,-490,-372,-347,-467,-511,-99,-342,27,-349,99,-328,357,-309,442,-281,271,-342,139,-443,191,-550,265,-617,224,-274,298,-249,423,-207,574,-262,694,-439,611,-329,631,-399,628,-603,297,-396,185,-476,113,-617,66,-657,-66,-1059,-198,-745,-218,-670,-261,-507,-248,-459,-66,-463,66,-184,186,-96,166,22,140,57,373,215,284,201,377,335,443,423,330,335,615,905,713,872,674,228,714,-14,644,-369,558,-610,265,-563,171,-1408,53,-992,185,-1060,96,-412,221,-433,291,-415,436,-725,132,-523,-53,-543,-138,-328,-443,-537,-681,-851,-323,-389,-423,-520,-331,-352,-244,-302,-231,-255,-225,-281,-145,-155,-185,-140,-192,-47,-238,-7,-469,20,-482,0,-357,-127,-423,-148,-330,-20,-232,101,-416,281,-476,61,-528,-34,-330,-295,-119,-295,-4,-251,-13,-202,-89,-231,-192,-181,-193,-218,-45,-178,35,-137,40,-84,130,-13,179,20,150,-5,122,-50,157,-240,139,-389,106,-322,125,-577,258,-583,370,-630,244,-161,278,-87,515,6,324,-47,205,-161],
["bare_rock","",98172691,-848634598,191,-80,284,-40,271,26,496,141,-588,624,-872,885,-714,1904,-912,758,198,-556,205,-899,132,-496,152,-356,139,-348,185,-356,178,-281,146,-195,139,-362,244,-295,126,-74],
["bare_rock","",98183573,-848641960,568,-215,489,-141,396,1469,423,778,53,858,-872,724,-555,1019,0,1020,-476,1394,-449,725,-1691,456,-592,-356,56,-154,27,-195,33,-529,86,-651,158,-664,258,-268,436,-288,264,-268,99,-389,-33,-315,-125,-242,-185,-228,-139,-349,-92,-308,10,-345,135,-332,284,-637,430,-651,389,-449,615,-469],
["bare_rock","",98187028,-848641920,-1380,-543,218,-208,105,-396,99,-261,33,-523,265,-295,324,-108,284,148,112,228,79,355,-33,798,-106,805],
["bare_rock","",98189004,-848641410,251,1180,-898,938,-694,-1086,376,-27,304,-161,245,-261,416,-583],
["bare_rock","",98192308,-848643023,-407,577,-89,-118,-195,-211,-112,-154,-86,-151,-40,-238,96,-178,162,-60,188,30,192,114,205,225,86,164],
["bare_rock","",98209427,-848629750,-284,-878,106,-469,654,-872,1031,-898,561,-698,430,-60,489,161,469,241,363,221,654,416,331,322,39,241,-20,195,-297,261,-555,114,-575,40,-426,-107,-334,10,-297,74,-281,97,-264,134,-198,81,-169,84,-171,144,-176,167,-181,161,-271,175,-430,255,-198,388],
["bare_rock","",98240977,-848516849,-1533,-268,766,-758,317,-630,331,-510,310,-476,298,-395,350,-141,251,80,132,322,-99,309,-403,737,-271,503,-205,523,-244,704],
["islet","",98256305,-848640606,-26,-523,-264,-483,-344,-496,-238,40,0,376,-198,188,119,496,330,349,370,308,251,-255],
["islet","",98255473,-848636127,-159,-1193,0,-1153,13,-684,-277,-510,-463,-215,-330,336,-383,429,-53,831,396,496,-39,403,-423,-40,-211,496,264,402,449,-67,489,188,53,362,436,228,238,-309],
["islet","",98214409,-848482208,53,-295,-60,-121,-105,155,-106,248,73,181,99,-14,46,-154],
["islet","",98212658,-848478842,53,-429,152,-443,205,-362,-146,-174,-396,335,-291,188,-251,-201,-238,-389,-290,40,-133,403,-39,442,132,335,264,282,476,67,238,107,264,-201],
["islet","",98213861,-848480525,462,-516,79,-496,-330,-416,-344,201,-343,376,-291,362,66,335,185,335,291,-53,225,-128],
["bare_rock","",98222780,-848484501,-1414,1327,-224,-885,-383,-898,-199,-1556,-541,-818,-780,-603,-502,-899,-820,-215,-885,188,-885,-67,-925,-94,-1124,201,-607,-737,-476,-926,-93,-1072,-555,-1677,304,-1328,423,-1515,119,-1408,79,-1837,-806,-2589,-674,-1314,14,-1220,330,-1516,92,-1448,67,-2186,-331,-1945,-647,-2012,-621,-1783,-344,-1771,-410,-1622,-317,-1274,-568,-1677,-79,-1341,370,-1153,-185,-1609,-793,-2254,-1322,-1716,-951,-858,-1189,-456,-1243,-108,-1057,-965,-1110,-671,-951,-670,185,-1073,-132,-1046,-212,-1502,-687,-3514,-502,-2816,-476,-1529,-713,-966,-1031,-483,-872,-1287,-635,-1690,-1110,-805,-1215,-402,-1639,563,-1216,-617,-740,-1099,-423,-1502,-396,-2200,-264,-1609,502,-1207,991,-416,792,-175,754,-106,1097,13,727,174,1149,107,1441,-214,1136,-402,-528,-1610,-661,-1556,-634,-1448,-608,-1072,-1480,-2710,-2643,-3272,-1612,-1716,-1005,-1905,-581,-2602,-529,-1984,-1691,-1234,-2405,-993,-846,-1180,-53,-1985,344,-1689,-53,-1315,-1084,-1234,-1850,-1823,-1348,-1798,423,-1958,952,-1582,-608,-2146,-899,-349,212,-2601,-873,-1905,-792,-2360,-423,-1743,-1348,-1073,-1163,-269,-1559,-898,-1348,-805,-833,201,13,1087,40,-409,211,-309,238,-114,288,-6,492,368,661,403,489,295,449,389,436,335,509,80,376,0,555,74,595,389,390,349,205,328,198,590,132,503,152,658,205,777,357,946,337,905,264,798,139,543,46,597,-60,671,-211,583,-26,456,145,483,496,536,607,402,337,275,212,322,106,470,-86,449,-212,248,-284,174,-945,450,-495,643,-152,543,0,604,125,858,331,993,330,576,463,684,819,725,1110,576,806,470,614,633,235,416,83,288,52,476,-46,299,-142,218,-201,144,-179,268,-33,429,60,443,6,308,-139,631,-343,757,-231,644,53,503,231,382,462,416,674,194,1038,101,925,288,627,356,727,483,648,456,403,321,284,396,191,624,93,536,-46,590,-106,463,-145,315,-212,369,-13,395,92,463,285,510,231,228,244,275,317,362,410,563,370,456,509,677,588,564,1176,958,819,872,626,1012,868,1737,673,1362,760,1093,516,764,449,845,337,617,244,489,288,594,221,419,162,352,17,248,-109,104,-129,37,-476,67,-393,40,-159,-60,-142,-84,-178,-174,-245,-141,-363,-175,-238,14,-291,60,-389,141,-595,154,-456,87,-225,14,-284,7,-376,0,-351,46,-310,0,-449,34,-390,-74,-383,-141,-172,-93,-218,-155,-328,-277,-227,-219,-152,-94,-261,-144,-459,-130,-380,46,-209,97,-138,252,26,329,413,301,268,228,115,165,-16,207,-83,121,-82,60,-179,124,-310,131,-423,51,-377,-81,-423,-208,-528,-94,-291,14,-330,53,-1087,331,-942,219,-661,208,-601,376,-390,375,-128,208,-34,282,53,137,123,117,171,41,410,-74,476,-67,409,114,364,208,376,208,417,268,575,382,832,376,568,241,436,295,370,523,344,1006,79,764,0,684,106,711,277,671,489,442,661,329,482,127,417,161,102,107,83,161,-33,222,-331,342,-160,186,-33,191,5,97,53,84,137,27,243,-5,324,-64,436,-74,178,-3,192,84,109,160,62,259,-6,271,-159,268,-172,212,-224,231,-225,201,-185,329,-185,489,-271,684,-72,188,-24,171,63,211,155,81,295,20,307,-114,353,-637,317,-255,430,-168,456,-154,423,-228,528,-463,324,-315,277,-315,205,-221,192,-268,284,-309,245,-248,224,-147,245,-14,285,121,164,275,33,301,40,416,66,369,86,255,323,362,265,342,304,489,363,383,363,221,536,161,449,107,324,148,290,422,311,1301,139,865,138,945,238,1221,185,1167,132,704,119,546,119,708,20,605,-99,964,-330,483,-793,382,-324,114,-225,248,-171,670,-86,611,13,623,106,785,160,576,341,709,397,405,231,134,243,-29,93,-164,63,-301,10,-84,34,-509,33,-959,27,-415,110,-298,388,-224,524,-211,451,-79,403,94,456,396,350,509,383,557,410,235,628,43,396,-10,971,201,1044,550,773,631,714,844,581,993,397,1006,152,717,46,751,-192,1120,-85,764,145,1060,53,952,-113,926,47,523,244,724,231,536,159,349,53,885,-93,785,-99,395,-489,563,-231,416,-20,604,119,415,198,168,318,-13,396,-195,423,-141,330,-20,278,208,337,691,376,1039,218,1160,27,1060,-238,1220,-198,1529,-66,1180,119,1676,713,2347,463,1556,264,1019,26,778,-224,926,-331,630,-436,476,-449,845,-192,764,-13,530,-66,530,-7,416,67,610,158,684,304,778,264,683,212,805,277,657,317,724,331,537,502,442,357,235,469,215,442,208,371,207,469,262,337,235,343,201,364,221,284,141,390,322,284,268,204,228,324,315,271,275,212,181,257,255,218,349,225,395,145,369,251,550,265,436,310,315,463,161,396,27,403,-134,251,-134,146,-128,125,-275,106,-342,112,-530,165,-684,621,-1394],
["bare_rock","",98228383,-848491851,-1321,349,-502,228,-952,1663,740,-442,806,-456,410,-242,449,-550,370,-550],
["bare_rock","",98230511,-848497336,-463,611,-687,945,383,154,258,208,172,342,132,295,145,181,185,0,337,-107,166,-215,6,-456,-218,-576,-258,-671,-158,-711],
["bare_rock","",98237640,-848500635,-799,121,-351,597,113,563,171,1140,67,489,102,339,175,158,129,-10,86,-67,106,-299,-37,-741,238,-2290],
["islet","",98447088,-848824297,185,-268,53,-416,40,-442,-198,-161,-265,0,-277,26,106,523,39,711,225,201,92,-174],
["bare_rock","",98233999,-848423964,14,255,-172,456,-198,-94,-27,-349,159,-281,224,13],
["bare_rock","",98231317,-848421013,-79,389,-212,174,-185,-577,-105,-523,-106,-429,106,-402,-14,-148,93,-389,264,188,225,469,92,671,-79,577],
["bare_rock","",98222239,-848393856,-53,523,-265,174,-92,-375,-251,-537,-119,-456,92,-536,225,-443,278,27,185,322,-14,563,14,738],
["bare_rock","",98222133,-848391885,26,711,-53,590,-488,859,-318,684,-674,496,-700,0,-277,-403,145,-523,291,-536,26,-604,330,-268,318,-147,264,-832,436,-402,370,-483,198,161,106,697],
["bare_rock","",98218089,-848361763,-449,549,-344,322,-475,-107,-14,-295,-198,-657,53,-537,389,-571,338,-300,449,-41,304,242,27,684,-80,711],
["bare_rock","",98226117,-848328081,211,308,27,389,-172,403,-211,107,-172,-121,-119,-469,145,-376,291,-241],
["bare_rock","",98224789,-848328826,-145,590,-238,-147,-172,-336,93,-335,224,-281,198,40,40,469],
["bare_rock","",98223732,-848326975,-291,134,-251,-67,40,-362,158,-376,278,215,66,456],
["bare_rock","",98218063,-848331749,-344,0,-158,321,-370,269,-423,-242,-212,-751,291,-697,449,-537,318,-187,26,-269,264,-241,317,188,133,697,0,510,-53,483,-238,456],
["bare_rock","",98220613,-848313390,-172,94,-145,-308,159,-362,238,-108,39,295,-119,389],
["bare_rock","",98220455,-848312679,-40,268,-291,523,-356,-94,-67,-415,225,-336,330,-147,199,201],
["bare_rock","",98216821,-848305129,92,363,185,388,53,430,-26,818,-146,201,-224,13,-384,-268,-356,-255,-185,-469,171,-443,291,-348,53,-658,277,-40,199,268],
["bare_rock","",98207861,-848297082,-489,107,-317,-389,-79,-375,158,-201,331,107,462,-268,278,-470,211,27,27,590,-172,456,-410,416],
["bare_rock","",98208588,-848293930,-119,161,-132,-255,-159,-335,-304,-242,354,-166,294,-102,198,134,0,362,-132,443],
["bare_rock","",98212605,-848274699,331,268,145,416,-238,389,-383,54,-476,-134,-370,67,-502,93,211,-603,344,-590,251,-362,317,-215,265,282,105,335],
["bare_rock","",98212130,-848268637,-304,241,-251,-40,-159,-295,53,-429,238,-188,251,309,172,402],
["bare_rock","",98219834,-848198551,-14,-322,291,-255,198,188,-39,389,171,510,-145,134,-357,0,-171,-335,66,-309],
["bare_rock","",98219252,-848201019,93,-321,211,67,119,295,-26,402,-212,94,-26,-309,-159,-228],
["bare_rock","",98218565,-848202869,-79,-336,-212,-147,93,-322,238,-94,237,148,172,322,27,388,145,604,27,577,-67,187,-171,14,-119,-255,-40,-416,-145,-268,-278,94,-238,-94,27,-161,251,40,132,-281],
["bare_rock","",98216847,-848207831,264,295,370,147,291,215,145,348,14,376,-212,550,-132,188,-172,-135,-277,-268,-79,-496,-119,-402,-291,-242,-13,-375,211,-201],
["bare_rock","",98222995,-848327334,-20,352,56,302,109,221,232,131,191,23,265,-33,363,-50,354,16,310,61,330,73,370,74,450,54,-304,1706,-159,540,66,939,648,1207,-212,1153,-370,1395,27,1717,-397,2306,-634,1797,-1110,832,-132,1985,-476,1582,-846,2066,-766,2896,-1057,1958,-212,1342,-634,1528,-766,832,-185,912,0,1877,-793,1449,-1216,-429,-1321,-483,-1163,644,-370,1233,581,1663,-53,1395,-740,1127,-1321,536,-1322,1448,0,1502,370,1610,1692,375,1744,-536,1533,1126,1004,2307,-898,1180,-1057,1288,211,2092,1163,1341,264,2360,159,2522,687,1126,1269,-858,1321,-215,1639,1073,158,805,27,778,-529,576,-277,684,541,1033,1573,590,951,1596,1031,1421,938,1744,-53,1448,-1321,698,-1110,965,-79,1529,845,1797,1930,1422,1612,53,793,-1421,449,-2361,-344,-1555,-1189,-1180,-1083,-590,-344,-1744,211,-1985,965,-1234,-198,1221,66,1207,66,617,370,818,899,1086,660,765,662,1091,277,1175,-53,1462,-318,1488,-422,1127,-608,644,-919,650,-409,248,-212,255,-72,463,46,476,20,650,-106,429,-205,349,-515,325,-274,332,-106,165,-43,321,125,527,212,764,119,859,-27,764,-92,644,-264,664,-324,429,-416,489,-159,356,-304,1005,-79,933,-79,1019,-14,925,-53,872,-145,503,-317,127,-344,-80,-185,-416,-185,-617,-145,-979,-198,-1287,53,-1274,52,-1140,80,-899,-172,-1287,-291,-1073,-145,-979,26,-939,106,-684,178,-744,47,-342,-86,-383,-218,-301,-304,-175,-516,-201,-502,-40,-396,121,-410,402,-409,577,-476,469,-423,402,-476,443,-660,483,-674,469,-767,550,-1083,617,-503,127,-383,-60,-139,-295,34,-382,151,-403,384,-596,469,-477,548,-583,516,-463,376,-459,489,-506,321,-245,485,-312,337,-603,13,-496,-52,-812,85,-872,280,-818,355,-1146,779,-1382,965,-898,581,-349,859,-456,380,-141,208,-127,83,-117,0,-208,-73,-171,-386,-61,-509,0,-588,-53,-515,-141,-780,-382,-938,-932,-370,-577,-377,-563,-984,-1315,-569,-697,-488,-496,-324,-94,-350,13,-341,235,-413,369,-548,670,-373,121,-245,7,-198,-185,-208,-600,-79,-831,6,-657,20,-409,152,-436,165,-275,231,-242,357,-288,159,-235,-27,-616,-264,-544,-337,-442,-548,-523,-351,-590,-19,-497,264,-590,337,-617,185,-643,251,-1221,79,-643,-251,-859,-528,-778,-529,-616,-297,-912,-99,-939,-53,-610,-33,-785,-152,-349,-212,-147,-601,-60,-515,140,-569,188,-469,94,-350,47,-423,134,-271,127,-237,195,-166,228,-125,315,-159,235,-251,295,-271,141,-357,167,-340,40,-466,34,-489,44,-416,50,-314,7,-459,47,-324,-14,-396,-141,-416,-275,-152,-295,-20,-268,66,-228,251,-114,278,-20,231,34,304,73,390,67,350,101,317,54,215,3,195,-50,132,-242,-27,-375,60,-349,224,-476,285,-288,310,-295,145,-322,-92,-336,-272,-527,-468,-539,-139,-369,46,-288,119,-342,172,-322,106,-523,-66,-288,-113,-201,-198,-336,-376,-335,-100,-281,7,-295,106,-168,343,-215,430,-214,324,-148,469,-174,409,-215,476,-429,139,-556,13,-477,-218,-1166,-145,-1610,-53,-1046,26,-1059,119,-899,165,-523,225,-241,403,-87,324,13,297,7,456,-47,522,-154,595,-349,290,-483,143,-424,161,-682,257,-735,470,-613,608,-228,476,13,568,295,324,537,343,577,298,422,396,114,429,-80,463,-383,205,-516,53,-1006,211,-724,595,-1100,409,-979,304,-1140,179,-576,337,-604,495,-449,390,-309,311,-435,489,-953,297,-1019,205,-1147,145,-737,73,-483,33,-375,-132,-309,-232,-221,-436,-208,-350,-409,-132,-657,159,-731,218,-718,588,-1237,95,-322,76,-358,-43,-309,-92,-131,-182,-53,-188,70,-367,144,-287,-3,-188,-171,-20,-101,-10,-311,145,-249,638,-207,178,-134,86,-161,-79,-376,-225,-134,-337,-34,-436,-33,-211,-87,-179,-235,-138,-302,-119,-1006,198,-912,264,-777,496,-1033,634,-637,515,-402,972,-845,46,-242,-46,-147,-80,-175,-198,-127,-562,-141,-680,47,-780,94,-621,74,-674,60,-515,61,-542,60,-330,7,-251,-114,-199,-208,-171,-530,-53,-510,6,-362,73,-483,324,-603,350,-590,277,-503,265,-456,370,-597,251,-429,264,-516,330,-423,549,-442,581,-389,278,-94,561,-47,912,114,608,288,278,262,59,382,7,946,-50,794],
["bare_rock","",98230214,-848396035,-760,1280,-687,-549,-701,-765,-687,-308,-912,576,-568,832,-687,845,-304,1287,13,885,278,604,-106,845,-965,456,-845,724,-1190,1113,-1044,738,-1070,737,-1388,979,-541,1180,26,1288,-304,1247,-1017,2092,-754,1435,-370,1180,529,1181,145,1140,489,1797,-39,2065,185,1287,753,1194,1031,657,1083,-375,1639,643,1295,215,1453,536,846,1315,952,2709,502,2360,475,2441,846,2923,555,2200,608,241,819,-483,265,456,-159,1248,-344,1381,-766,630,-965,161,-409,309,304,670,224,698,648,201,687,268,238,912,-251,1676,238,805,1559,536,1189,1100,397,1958,792,1127,661,1394,1084,1181,1031,858,343,1609,-687,2146,-925,644,-106,1126,-185,1046,-238,1288,344,778,211,1153,-396,912,-1110,295,-793,295,-793,912,-951,-27,-687,858,-1401,510,-793,-349,-1606,-3614,450,-141,396,-228,291,-214,277,-141,344,-161,284,-60,403,-94,337,-108,324,-167,423,-282,343,-328,278,-423,125,-248,66,-362,40,-416,0,-342,66,-496,106,-610,291,-1261,244,-965,119,-577,-99,-583,-113,-483,-204,-376,-205,-281,-126,-322,-46,-450,40,-402,112,-885,-26,-697,-53,-644,-304,-684,-331,-657,-409,-537,-502,-241,-436,-268,-252,-201,-264,-537,-92,-1093,-146,-556,-317,-631,-337,-483,-350,-362,-344,-422,-251,-503,-171,-536,-27,-751,146,-631,356,-677,291,-751,93,-624,-126,-617,-172,-489,-310,-744,-324,-436,-463,-356,-601,-241,-647,-469,-331,-698,53,-737,106,-819,-93,-952,-317,-670,-740,-765,-779,-938,-569,-577,-819,-1167,-1440,-1515,-991,-1020,-674,-670,-436,-818,-291,-791,-383,-886,-463,-724,-449,-617,-502,-563,-555,-684,-423,-818,-238,-697,-53,-886,-92,-1005,-265,-939,-251,-630,-66,-658,40,-482,185,-396,304,-429,198,-215,258,-288,171,-268,166,-496,145,-396,79,-335,66,-470,27,-550,-33,-536,-179,-342,-244,-302,-324,-449,-158,-416,-80,-496,198,-711,489,-563,318,-215,303,-308,212,-309,291,-523,264,-576,251,-382,238,-510,337,-530,614,-550,370,-241,780,-402,740,-202,780,-308,925,-671,713,-670,317,-362,384,-631,409,-751,397,-1086,237,-1488,-79,-1315,-132,-684,-185,-644,-86,-522,40,-691,145,-349,225,-174,244,-71,251,91,166,188,194,412,129,272,129,201,215,208,244,134,265,13,297,-40,330,-101,324,-234,297,-369,258,-402,357,-215,297,-47,350,67,410,342,522,469,595,477,641,429],
["bare_rock","",98228179,-848419840,-483,-87,-581,389,-529,0,-687,295,-581,751,-331,617,172,563,621,537,912,348,634,550,991,1180,912,993,634,1059,952,-40,806,241,846,255,1625,1516,647,1032,238,1824,80,2629,251,2253,-265,1663,146,2172,-172,2186,-172,2052,-489,926,489,1166,-132,1435,-899,1167,-806,-40,-753,-1368,-357,-429,-621,791,-581,469,-595,-322,555,-4579,370,315,331,281,297,27,231,-100,317,-235,93,-228,53,-409,-53,-536,-46,-430,6,-516,-15,-539,9,-467,0,-369,-106,-469,-86,-443,-106,-784,-20,-805,33,-791,33,-691,152,-583,67,-597,19,-670,-19,-544,-199,-630,-132,-737,13,-899,-33,-744,-125,-456,-350,-349,-377,-87,-449,174,-364,329,-396,194,-397,-94,-337,-335,-165,-677,0,-671,60,-664,-20,-690,-126,-269,-178,-181,-357,54,-337,141,-462,221,-321,77,-211,-80,-76,-235,-7,-278,13,-295,-99,-309,-244,-254,-357,-356,-370,-141,-449,-120,-476,-81,-225,-60,-251,-188,-310,-375,-410,-899,-423,-831,-304,-886,40,-952,218,-711,278,-301,284,-128,608,-100,568,-141,310,-154,324,-295,254,-269,341,-221,323,-154,337,-114,503,60,244,108,582,442],
["bare_rock","",98236814,-848424333,-238,865,-779,765,-1058,1462,-898,549,-714,483,53,1730,489,1583,-476,1569,-1585,-295,-991,-671,-688,-563,-449,-603,-423,-886,-462,-1347,317,120,343,175,324,261,205,403,198,455,463,725,436,456,376,181,456,-27,337,-201,146,-242,79,-422,-66,-443,-192,-630,-264,-1234,26,-704,126,-784,79,-604,-39,-583,-47,-590,-13,-369,13,-449,53,-456,165,-114,232,-47,218,140,244,369,132,329,80,570,158,462,297,483,344,349,383,0,423,-168,423,-496,231,-556,443,-503,515,-302,575,-195],
["bare_rock","",98258089,-848423213,-1202,403,-555,938,-185,2200,-820,1797,-687,1207,-1110,-107,-1506,321,-1943,-2159,873,-27,858,-228,582,-523,542,-670,356,-818,384,-912,409,-1107,232,-355,257,-382,483,-282,621,-201,548,-47,568,-7,648,262,647,697],
["bare_rock","",98257191,-848397115,-780,-1985,476,-617,951,81,872,1448,450,-348,-106,-1127,-185,-1529,-436,-1797,753,832,727,1287,515,925,542,979,568,1073,469,1241,172,623,7,443,-238,335,-251,121,-859,154,-753,94,-496,-54,-390,-134,-363,-476,-172,-362,-271,-456,-343,-456,-384,-174,-475,-121],
["islet","",98219213,-848201729,-27,-577,-145,-604,-27,-388,-172,-322,-237,-148,-238,94,-93,322,212,147,79,336,-132,281,-251,-40,-27,161,238,94,278,-94,145,268,40,416,119,255,171,-14,67,-187],
["islet","",98219649,-848200576,26,-402,-119,-295,-211,-67,-93,321,159,228,26,309,212,-94],
["islet","",98220441,-848198041,-171,-510,39,-389,-198,-188,-291,255,14,322,-66,309,171,335,357,0,145,-134],
["islet","",98217719,-848205900,212,-550,-14,-376,-145,-348,-291,-215,-370,-147,-264,-295,-211,201,13,375,291,242,119,402,79,496,277,268,172,135,132,-188],
["islet","",98220124,-848311888,291,-523,40,-268,-199,-201,-330,147,-225,336,67,415,356,94],
["islet","",98220613,-848313390,119,-389,-39,-295,-238,108,-159,362,145,308,172,-94],
["islet","",98217125,-848303130,26,-818,-53,-430,-185,-388,-92,-363,-199,-268,-277,40,-53,658,-291,348,-171,443,185,469,356,255,384,268,224,-13,146,-201],
["islet","",98207861,-848297082,410,-416,172,-456,-27,-590,-211,-27,-278,470,-462,268,-331,-107,-158,201,79,375,317,389,489,-107],
["islet","",98208588,-848293930,132,-443,0,-362,-198,-134,-294,102,-129,45,-225,121,304,242,159,335,132,255,119,-161],
["islet","",98211826,-848268396,304,-241,-172,-402,-251,-309,-238,188,-53,429,159,295,251,40],
["islet","",98213081,-848274015,-145,-416,-331,-268,-105,-335,-265,-282,-317,215,-251,362,-344,590,-211,603,502,-93,370,-67,476,134,383,-54,238,-389],
["islet","",98233841,-848423253,172,-456,-14,-255,-224,-13,-159,281,27,349,198,94],
["islet","",98231317,-848421013,79,-577,-92,-671,-225,-469,-264,-188,-93,389,14,148,-106,402,106,429,105,523,185,577,212,-174,79,-389],
["islet","",98222239,-848393856,-14,-738,14,-563,-185,-322,-278,-27,-225,443,-92,536,119,456,251,537,92,375,265,-174,53,-523],
["islet","",98219926,-848388545,700,0,674,-496,318,-684,488,-859,53,-590,-26,-711,-106,-697,-198,-161,-370,483,-436,402,-264,832,-318,147,-330,268,-26,604,-291,536,-145,523,277,403],
["islet","",98217640,-848361214,449,-549,80,-711,-27,-684,-304,-242,-449,41,-338,300,-389,571,-53,537,198,657,14,295,475,107,344,-322],
["islet","",98223732,-848326975,-66,-456,-278,-215,-158,376,-40,362,251,67,291,-134],
["islet","",98224644,-848328236,145,-590,-40,-469,-198,-40,-224,281,-93,335,172,336,238,147],
["islet","",98226183,-848326981,172,-403,-27,-389,-211,-308,-291,241,-145,376,119,469,172,121,211,-107],
["islet","",98210835,-848333547,317,349,634,349,462,134,133,-550,251,-389,-80,-550,146,-415,-212,-537,-290,-577,-159,-509,-277,-148,-106,429,-238,403,-278,228,-13,362,-396,282,-251,295,105,442,252,402],
["islet","",98218354,-848333198,-133,-697,-317,-188,-264,241,-26,269,-318,187,-449,537,-291,697,212,751,423,242,370,-269,158,-321,344,0,238,-456,53,-483,0,-510],
["bare_rock","",98212698,-848334619,-146,415,80,550,-251,389,-133,550,-462,-134,-634,-349,-317,-349,-252,-402,-105,-442,251,-295,396,-282,13,-362,278,-228,238,-403,106,-429,277,148,159,509,290,577,212,537],
["bare_rock","",98216556,-848332152,291,-697,449,-537,318,-187,26,-269,264,-241,317,188,133,697,0,510,-53,483,-238,456,-344,0,-158,321,-370,269,-423,-242,-212,-751],
["islet","",101230266,-852315608,1188,-912,1320,-1341,1347,-1690,1954,-1609,2244,-1985,1294,-536,845,80,713,-751,158,-965,317,-805,1769,-1582,1505,-832,1321,-80,739,-859,1003,-965,740,-912,501,-966,-713,376,-1082,482,-1769,1073,-1347,725,-528,804,-871,295,-1558,966,-1294,965,-1452,1046,-924,1154,-1532,1287,-1690,1449,-1742,1636,-793,805,-448,938,-238,1154,-343,348,-687,376,-502,349,159,429,396,53],
["islet","",101253317,-852334651,1056,-751,1479,-295,1003,-430,-264,-456,-1188,54,-1003,27,-951,751,-1030,349,-185,590,529,348,554,-187],
["bare_rock","",97727076,-848992310,-1923,-765,-1956,-1153,-2115,-724,-793,-1315,158,-2306,-264,-2334,-925,-912,344,-1877,317,-1932,-317,-2038,-926,-1744,-1083,188,-688,1931,873,1663,638,1842,208,599,-370,1985,-1269,1100,-2221,1180,-1797,-1234,-1057,-724,-767,1260,-264,1637,-978,1153,-2009,-1019,-1507,643,-1374,-321,-2247,-1341,-1428,321,-1110,966,0,1717,1586,1904,2908,2199,1850,2602,555,3192,-2537,5686,-1877,1556,-2458,805,-3357,-188,-2406,-2414,-1348,-2763,-1956,-805,-1269,1073,-661,4238,-925,1502,185,2709,-2114,3675,-688,2709,-925,1287,-1691,-107,-1798,-2950,-1877,-2119,-2432,-322,-1876,295,-1692,912,-767,2360,-660,2119,-1798,-322,-1163,-1260,-2670,-644,-1876,54,-1190,-108,-1322,403,-475,777,-423,1154,-1771,2387,-1771,885,-1560,5606,-2591,2173,-2749,831,-2696,-2521,-2326,-751,-1982,1287,-1296,2253,-158,3594,1691,3943,1111,6143,-1322,3674,-978,3809,740,6035,-1084,7510,-185,2843,1031,3380,-53,4318,1269,3004,2432,644,3780,-1904,2492,-476,-3497,2702,-2260,979,-1731,496,-1956,-443,-1163,-1247,-936,-2578,-386,-3296,-357,-1582,-585,-2127,-2071,-3238,-673,-2241,-385,-3123,-532,-2563,-736,-2185,-133,-1689,529,-1449,555,-992,317,-1127,899,-2146,370,-1877,291,-2146,-79,-1636,-1031,-3514,-582,-1609,-291,-537,-422,-1314,-238,-858,185,-2307,2828,-6947,397,-1475,52,-1234,-475,-1931,-133,-805,318,-509,1189,-429,1824,-349,1110,-604,635,-1488,-53,-1475,79,-684,225,-175,423,27,661,376,766,1019,2207,3862,793,483,1137,-54,5577,-2092,1838,-1153,2511,-2615,925,-362,1546,161,1533,268,2498,-40,1018,-228,1057,-376,1185,-1266,639,-906,820,-376,2432,0,2194,-80,2656,-175,2313,-67,1071,-845,555,-1113,164,-1052,-164,-1684,-93,-1260,53,-430,225,-227,832,-121,767,-282,780,-536,1665,-2803,40,-751,-503,-1596,-238,-630,212,-886,1427,-992,1322,-282,952,188,2207,1006,2392,1770,1216,108,1956,-832,2353,-3138,343,-2535,-489,-1046,-2194,-1851,-436,-496,26,-442,595,-590,2829,-2535,1149,-121,2644,523,1189,0,820,-349,1784,-1595,39,-591,-145,-415,-766,-564,-1520,-1072,-357,-416,-278,-416,93,-442,449,-296,1005,41,5405,1850,1507,-26,1057,-590,291,-859,-79,-1019,-1362,-2629,14,-616,700,-1207,211,-698,-39,-831,-331,-765,-244,-614,-245,-1129,-119,-993,93,-509,344,-322,396,-27,516,94,634,510,687,670,1055,854,1152,983,701,872,291,818,264,2414,172,550,304,295,515,-27,806,-898,370,-40,251,228,265,844,198,1838,-172,898,-383,805,-317,818,-93,671,370,2709,-39,482,-278,993,-819,1569,119,697,462,470,2221,670,1638,416,807,362,356,550,523,1489],
["bare_rock","",97717144,-848851503,-1084,-783,-1586,-295,-1375,322,-819,1100,661,2923,-265,1744,-1824,-27,-2934,483,-611,9,-1160,18,-1401,-939,-1691,-1261,132,-1448,793,-1261,846,107,1189,1932,1877,187,1639,-965,1136,-1610,978,-1850,1005,-4238,-450,-2065,-1348,-2012,-1242,-2146,26,-2065,-819,-1905,-2168,-1850,-1242,-1717,-2273,-858,-3463,-644,-2115,215,-1453,-376,-1507,-3084,-1983,-3407,-3647,-1690,-2538,-2038,-10732,-5820,-1242,-2200,106,-1985,1031,-2789,211,-3541,-1190,-3245,-1083,-1610,-3357,-3916,-4494,-2065,-3806,-2467,-3965,-644,-2379,670,-1745,1636,-680,2985,812,-1348,1005,-389,555,-14,1401,483,1876,402,1031,349,555,483,265,375,449,684,476,295,542,175,1546,27,2525,147,2577,470,925,777,344,698,-212,1824,397,1636,1110,1046,1612,2333,106,993,-476,1153,-2299,1744,-1494,992,-172,563,53,765,2062,2508,581,1636,53,1341,53,2065,317,1153,846,912,1401,590,1110,-53,1534,-537,1083,-295,1097,-26,1309,254,1493,322,1679,537,2035,764,806,697,992,1610,277,979,-119,603,-489,362,-1969,202,-1309,643,-713,1060,-463,268,-859,201,-806,242,-106,402,132,563,1771,1288,2089,1582,1321,1046,1190,134,1744,-456,1454,-241,740,241,978,993,1176,1837,886,174,806,-161,740,-684,833,-2373,423,-859,793,-375,4599,268,1666,590,925,1046,185,805,-159,992,-185,1529,264,644,661,456,1745,80,793,242,846,1153,846,2065,691,2152,102,1872,-291,1126,-806,845,-1309,175,-489,228,-79,415,595,1100,0,577,-212,402,-806,308,-780,-13,-595,-295,-1189,-1046,-621,-215,-701,108,-1202,845,-701,818,-529,1005,-581,363,-859,80,-542,80,-185,295,-93,537,582,2508,211,1314,-264,1288,-581,1153,-331,670,-53,537,278,161,753,53,925,175,450,228,290,322,93,429,225,590,475,362,555,483,304,630,212,1006,515,1301,582,898,515,564,542,1005,331,175,238,-67,251,-322,13,-483,-436,-3272,53,-496,356,-644,978,-1247,466,-711,565,-577,912,-1234,159,-563,203,-1334,537,-999,582,-175,674,54,2088,952,978,268,436,-94,251,-442,701,-3366,-14,-658,-158,-429,-952,-1529,-40,-603,199,-308,502,-188,1414,94,476,-94,516,-344],
["islet","",97705870,-848809960,-119,-510,-146,-268,-317,94,-79,402,304,335,158,134,199,-187],
["islet","",97705989,-848809250,-476,-40,-370,228,-159,362,0,282,502,13,410,-13,264,-188,-171,-644],
["islet","",97701839,-848804730,-27,536,225,403,264,-94,0,-470,-185,-214,-277,-161],
["bare_rock","",97704574,-848796965,-601,951,-33,524,425,573,803,-325,504,-737,408,-1347,-109,-932,-619,-332,-672,753,-106,872],
["bare_rock","",97701281,-848800263,-685,0,-566,0,-410,330,-306,849,-36,790,764,235,700,-194,912,-120,643,210,694,-977,466,-960,53,-1390,102,-943,-562,-226,-517,364,-626,1588,-626,444],
["bare_rock","",97714585,-848799001,207,-653,-425,-566,-766,63,-501,743,487,719,433,415,565,-721],
["bare_rock","",97711672,-848802102,494,1012,510,652,466,147,208,-496,-75,-513,-438,-923,-337,-464,-359,-1033,-741,-385,-310,86,-183,698,-187,442,254,515,698,262],
["bare_rock","",97698825,-848823278,-235,724,-545,1208,199,1139,568,1060,449,-349,595,188,278,1019,278,1105,1303,279,848,783,981,180,555,-444,898,82,727,-27,369,848,54,1053,1020,14,598,-179,593,-349,750,408,373,-874,-314,-603,-1157,-640,594,-1202,292,-782,649,-348,517,-603,11,-873,-377,-437,-756,242,-916,461,-927,112,-121,-1248,-811,-964,-919,-173,-973,315,-613,107,-538,-970,-702,-609,-326,-962,-696,-1397,-709,-874,-580,-124,-267,871,-308,1562,-224,1057,-485,214],
["bare_rock","",97694636,-848819201,-793,-523,-555,-571,-1245,-599,-685,-50,-279,358,0,1080,-81,746,-419,905,-278,1370,328,916,924,809,857,435,925,-613,640,-387,224,-550,416,5,345,1318,572,360,386,-342,294,-209,62,732,233,596,393,514,674,157,577,-749,231,-1169,-105,-1287,-707,-1441,-608,-926,-674,-268,-899,-268,-753,-349],
["bare_rock","",97692971,-848823307,258,929,904,1045,899,563,740,470,516,992,938,671,463,-54,-119,-644,-420,-1060,-313,-1016,-563,-1016,-688,-445,-1127,-889,-670,-1736,-654,628,-164,1562],
["islet","",97705352,-848798590,-672,753,-106,872,-601,951,-33,524,425,573,803,-325,504,-737,408,-1347,-109,-932,-619,-332],
["islet","",97697150,-848820395,-313,-1016,-563,-1016,-688,-445,-1127,-889,-670,-1736,-654,628,-164,1562,258,929,904,1045,899,563,740,470,516,992,938,671,463,-54,-119,-644,-420,-1060],
["islet","",97693288,-848820295,-1245,-599,-685,-50,-279,358,0,1080,-81,746,-419,905,-278,1370,328,916,924,809,857,435,925,-613,640,-387,224,-550,416,5,345,1318,572,360,386,-342,294,-209,62,732,233,596,393,514,674,157,577,-749,231,-1169,-105,-1287,-707,-1441,-608,-926,-674,-268,-899,-268,-753,-349,-793,-523,-555,-571],
["bare_rock","",97700758,-848831657,-926,-647,-226,469,72,878,-328,797,-4,730,404,76,215,-101,482,449,487,-73,425,-387,459,-49,286,-102,39,-904,-280,-281,-548,-20,-557,-835],
["islet","",97638346,-848907593,-899,215,-370,536,819,349,846,-54,238,-697,-634,-349],
["islet","",97647227,-848898661,238,1207,846,322,238,-644,-608,-778,-714,-107],
["bare_rock","",97641227,-848905045,-555,-939,-1454,-26,-661,643,-105,1207,1057,1476,1031,643,1401,188,872,-617,-608,-1153,-978,-1422],
["islet","",97640672,-848905984,-1454,-26,-661,643,-105,1207,1057,1476,1031,643,1401,188,872,-617,-608,-1153,-978,-1422,-555,-939],
["bare_rock","",97635412,-848915103,819,1851,635,80,555,-241,1136,268,450,-188,-767,-1502,27,-1207,-291,-992,-397,-832,-555,-161,-740,349,-264,751,-397,322,-211,1502],
["islet","",97637976,-848917034,-397,-832,-555,-161,-740,349,-264,751,-397,322,-211,1502,819,1851,635,80,555,-241,1136,268,450,-188,-767,-1502,27,-1207,-291,-992],
["bare_rock","",97635465,-848919770,793,1073,766,348,317,-509,-423,-939,-1004,-1234,-608,-348,-264,563,423,1046],
["islet","",97635042,-848920816,423,1046,793,1073,766,348,317,-509,-423,-939,-1004,-1234,-608,-348,-264,563],
["bare_rock","",97631443,-848962327,559,-627,-184,-945,-498,-402,-277,-473,-624,-11,-390,-418,-376,-39,-166,167,-117,476,-280,442,86,184,249,-56,236,327,-114,309,426,55,-18,1325,-360,101,-204,719,244,842,165,-276,131,-479,549,-292,325,-606,-155,-999,271,-296,401,383,121,589],
["bare_rock","",97634533,-848960392,25,-458,-192,-472,-247,-434,-118,-44,-270,467,257,673,-31,736,26,316,362,-172,188,-612],
["bare_rock","",97636301,-848962401,211,-539,-626,-109,-380,-278,-287,553,-307,1425,300,837,591,-304,496,-518,2,-1067],
["bare_rock","",97656122,-848968714,-53,289,60,194,641,369,489,47,377,-87,231,-235,53,-268,-66,-275,-139,-175,-502,-221,-463,-20,-291,114,-337,268],
["bare_rock","",97655554,-848969337,1057,-134,265,-537,53,-456,-344,-134,-502,563,-529,322,0,376],
["bare_rock","",97658462,-848971966,290,54,741,187,211,-482,291,-939,-79,-322,-344,-54,-555,725,-582,321,27,510],
["islet","",97655554,-848969337,1057,-134,265,-537,53,-456,-344,-134,-502,563,-529,322,0,376],
["islet","",97658752,-848971912,741,187,211,-482,291,-939,-79,-322,-344,-54,-555,725,-582,321,27,510,290,54],
["islet","",97670092,-848981702,159,-1127,529,-1019,660,-402,106,-778,-502,-564,-608,430,-476,1126,-713,1019,-423,1100,423,376,845,-161],
["bare_rock","",97686131,-848983862,165,-30,134,-127,36,-106,-3,-92,-101,-228,-297,-248,-218,-30,-109,60,-67,148,53,462,76,131,119,54,212,6],
["bare_rock","",97712584,-849008484,-1269,-671,-516,416,252,831,475,483,450,108,621,0,225,-255,-238,-912],
["bare_rock","",97713086,-849017926,277,711,463,27,-79,-416,-317,-523,-304,-13,-40,214],
["bare_rock","",97708434,-849021828,713,241,410,-134,-185,-469,-396,-644,-437,-228,-264,308,-132,336,291,590],
["islet","",97713086,-849017926,277,711,463,27,-79,-416,-317,-523,-304,-13,-40,214],
["islet","",97708143,-849022418,291,590,713,241,410,-134,-185,-469,-396,-644,-437,-228,-264,308,-132,336],
["islet","",97711976,-849007317,621,0,225,-255,-238,-912,-1269,-671,-516,416,252,831,475,483,450,108],
["bare_rock","",97835794,-849028628,-1370,1516,-2590,1502,-3066,751,-2511,-885,-714,-644,973,-498,-418,-1567,159,-885,771,-243,1280,187,1729,538,870,-256,279,-1651,84,-1695,823,-2454,968,-420,-85,-953,601,-428,642,143,250,-699,705,-780,860,225,511,1585,207,3261,-1085,2808,127,1542],
["bare_rock","",97815839,-849039246,-1477,1807,-2194,885,-2088,161,-3674,2629,-6370,2146,1241,-1134,221,-1354,222,-1074,563,75,581,885,714,483,233,-475,-233,-1966,-630,-903,419,-1618,1130,-1481,2161,-1732,1202,-19,1107,-1347,598,-88,520,455,-269,2012,-291,1261,150,1210,537,667,1005,81,197,-963,596,-1692,185,-1637,578,-543,572,405,1123,1587,1371,1277],
["bare_rock","",97798390,-849028638,-204,1553,-1956,2253,-1850,751,-2221,-2843,-2590,-1985,-1316,-2486,1939,982,2840,109,2038,947,1372,674,1948,45],
["bare_rock","",97812301,-848977518,845,-751,1481,0,1212,142,460,1826,-800,1331,-1796,1082,-451,-1350,-211,-1965,-740,-315],
["bare_rock","",97757228,-849002644,1203,-301,1851,214,951,858,-264,2146,-245,7367,-1018,-763,266,-1976,-354,-2201,-1859,-2066,-796,-1931,265,-1347],
["bare_rock","",97743134,-849017684,1447,-228,1850,1234,1745,1341,1744,1716,1057,1717,582,1877,-582,1824,-255,1832,-390,675,-2447,-2185,-1650,-3144,-788,-3294,-2313,-3365],
["bare_rock","",97780348,-849038595,-4471,674,-1586,-859,-1322,-1931,-1586,-2629,-3172,-2145,-1850,-269,-1797,751,-1851,2951,-740,2950,-2431,1932,-2168,590,-5075,-1824,-2009,536,-2537,2468,-1851,4345,-1744,3219,-2009,1663,-2326,1287,-1411,-16,-501,445,-970,254,-783,-508,-500,-1747,517,-681,939,-113,893,198,1049,-434,482,-875,1369,-1281,-212,-714,-577,-480,-2181,278,-311,-997,2223,-1966,1216,-429,729,-770,-1114,-114,487,-943,2818,-2531,2287,-416,830,-1016,924,-572,486,-543,869,-774,947,-435,1099,-335,713,-643,555,214,863,-448,-413,-759,-31,-689,797,-1054,185,-832,-52,-1421,237,-349,423,751,582,-295,-212,-993,529,-134,480,955,1291,-525,1414,-26,1437,-1102,585,-160,1560,81,1110,-430,1065,139,938,913,744,1239,1482,392,1084,-1047,1057,-402,492,-669,1240,-694,832,-1051,820,-563,1096,166,756,895,1292,1783,636,1704,-238,1948,422,2704,1509,2299,1641,1909],
["bare_rock","",97734378,-849028856,1268,483,1348,-295,53,-885,-53,-992,-26,-805,-634,-188,-1190,-53,-687,268,-608,804,53,1100,476,563],
["islet","",97735646,-849028373,1348,-295,53,-885,-53,-992,-26,-805,-634,-188,-1190,-53,-687,268,-608,804,53,1100,476,563,1268,483],
["bare_rock","",97745770,-849042213,-502,-80,-714,-188,-449,456,-106,375,502,349,370,1046,1296,-215,1295,-616,476,-671,-106,-805,-925,-375,-873,-242,-211,403,211,348,-264,215],
["islet","",97744871,-849040255,1296,-215,1295,-616,476,-671,-106,-805,-925,-375,-873,-242,-211,403,211,348,-264,215,-502,-80,-714,-188,-449,456,-106,375,502,349,370,1046],
["bare_rock","",97820429,-849034904,264,-630,396,-631,344,-536,-159,-308,-660,214,-503,496,-238,698,93,563,159,255,304,-121],
["islet","",97820429,-849034904,264,-630,396,-631,344,-536,-159,-308,-660,214,-503,496,-238,698,93,563,159,255,304,-121],
["bare_rock","",97822107,-849038860,317,-429,370,-671,317,-1100,-105,-885,-265,-456,-449,188,-185,1261,-344,348,-449,832,-79,536,-344,698,529,107,687,-429],
["islet","",97822424,-849039289,370,-671,317,-1100,-105,-885,-265,-456,-449,188,-185,1261,-344,348,-449,832,-79,536,-344,698,529,107,687,-429,317,-429],
["bare_rock","",97783991,-849055422,384,870,1052,567,810,19,424,-183,79,-722,-462,-875,-780,-390,-624,-266,-814,-900,-1529,-229,-594,288,-562,679,66,538,615,530,1155,1,780,73],
["bare_rock","",97824890,-848902664,243,-396,83,-384,305,-361,240,-482,278,-385,564,-464,354,373,125,516,-216,756,-322,449,-838,833,-703,-90,-113,-365],
["bare_rock","",97815076,-848908170,185,-1019,352,-500,405,404,168,820,410,416,234,736,400,377,-489,1650,-819,2253,-502,2146,-159,2762,-687,1663,132,1100,740,831,153,936,-96,1205,-1019,2053,-1062,754,-924,-665,-424,-1782,303,-1454,668,-979,267,-2597,624,-1329,545,-1305,200,-1609,531,-3033,102,-2000,172,-1083,-410,-751],
["islet","",97823746,-848884338,0,-510,-265,-161,-290,188,-132,483,-133,536,476,-27,344,-509],
["bare_rock","",99232276,-848986624,450,-2776,1902,-3782,2061,-4131,159,-2870,-819,-2172,-2616,-1100,-1295,-4372,-885,-1502,185,4882,172,2146,158,1636,-502,1261,212,992,13,1114,-159,1126,-568,429,-1018,321,-1000,1438,-281,1594,106,1609,-475,751,-423,160,-53,523,1401,416,1070,966,-278,1274,1136,456,1347,-389],
["islet","",99226041,-848982950,872,-979,648,-643,290,-631,-343,-509,-476,-188,-515,241,-436,738,-462,858,-370,657,53,577,422,134,317,-255],
["islet","",99228274,-848986611,119,-402,-304,-389,-528,-94,-463,121,-198,442,264,269,701,80,409,-27],
["islet","",99228261,-848988569,-251,-308,-647,-268,-172,147,66,362,515,67,489,0],
["bare_rock","",99117200,-848777356,-14,-1410,1453,-1234,1057,-738,951,-603,1361,-738,1255,-1113,1162,-1529,1308,-1784,344,-777,-119,-738,-1004,-590,105,-1153,238,-912,812,-1537,-204,2234,-370,1019,845,349,205,1463,386,2065,-89,763,-977,1127,-969,631,-1118,39,-546,282,-1198,1006,-1612,724,-2008,1100,-502,1207,-752,847],
["bare_rock","",99114015,-848801002,1215,832,1565,1400,-930,1657,-978,1636,-528,1610,-133,3218,-554,3460,-1137,2066,-1083,509,-792,-241,240,-1346,24,-1497,372,-1518,-253,-1513,330,-161,581,-121,212,-630,132,-2092,-55,-2223,319,-1559,951,-644,26,-1314,476,-1529],
["bare_rock","",99117793,-848771283,-792,-27,-687,295,-661,-778,-396,-1904,-951,-2146,-1480,-1207,-1691,-402,-1823,-268,-1348,134,-924,-564,-608,-1207,-211,-616,-397,161,-284,563,126,912,720,2383,680,326,687,-349,264,-805,1242,322,1541,660,1281,1011,1320,1489,1301,1346,383,993,-256,593,-603,51,318,1153,79,1341,713,456,317,778,344,-1207,1007,-1330,816,-280,396,-804,-423,-1073],
["islet","",99108704,-848814306,-39,-603,-172,-403,-198,14,-93,335,212,282,132,281,158,94],
["islet","",99110977,-848812160,-397,-912,-343,-617,-291,-107,-211,215,185,455,396,483,344,617,290,215,27,-349],
["bare_rock","",101554997,-854499162,264,-1475,-12119,-5660,-712,778,12567,6357],
["bare_rock","",101633382,-854506942,-1361,-1992,-3681,3151,1540,1809,3502,-2968],
["bare_rock","",97289837,-849534153,-494,-669,-742,-195,-715,-56,-632,474,-27,1143,192,837,742,223,-220,920,138,446,467,139,137,697,-577,-195,-467,84,-192,836,439,809,797,111,880,-223,137,-920,357,-864,330,-837,0,-1199,-192,-780,-358,-781],
["bare_rock","",97327160,-849505152,-568,-807,-890,-633,-303,115,19,480,568,499,379,480,151,615,208,250,246,19,284,153,208,0,95,-403,-397,-768],
["bare_rock","",97323544,-849506957,-322,-192,-321,96,-95,249,95,308,265,96,321,-116,57,-441],
["bare_rock","",97322806,-849504384,-360,-346,-530,-153,-94,365,75,710,-208,384,95,250,322,-77,378,-346,379,-307,-57,-480],
["bare_rock","",97329923,-849501254,757,193,644,979,0,538,378,19,398,-231,359,442,114,615,-473,557,-852,518,-530,557,-606,634,-435,-519,-227,-595,170,-730,-322,-595,-321,-461,208,-557,-114,-557,133,-346,719,-461],
["bare_rock","",97853755,-849175382,-1852,-779,-632,367,0,1100,903,458,1084,596,678,-321,180,-917,-361,-504],
["bare_rock","",97848967,-849174832,-2393,-229,-633,642,-180,916,722,1284,994,596,1129,-413,1039,-2108,-678,-688],
["bare_rock","",97843547,-849176573,-361,-642,-768,137,-90,780,632,550,633,-230,-46,-595],
["bare_rock","",98157222,-848760041,-385,-1282,-495,-446,-467,892,-302,1227,-137,808,110,809,604,558,714,-363,522,-725,303,-641,-467,-837],
["islet","Isla de Cabo Blanco",95397564,-851113093,1322,27,1191,-295,2036,-590,1032,-617,1402,-1502,952,-751,1085,-537,1454,-53,2698,590,1984,912,1640,1555,900,1637,740,1636,450,1368,654,1763,695,1348,873,1153,476,269,555,40,291,-242,278,-616,238,-1838,291,-1167,542,-1274,781,-831,1018,-805,1640,-764,1931,-523,1322,0,1349,-161,900,27,1428,536,1164,617,774,235,707,100,1045,-322,754,-523,1693,-1274,1137,-1274,1005,-1019,635,-1126,714,-2146,675,-2092,26,-979,-331,-1181,-621,-643,-701,-483,-1177,-604,-1376,-911,-965,-926,-926,-952,-886,-389,-1018,-107,-847,-54,-727,-241,-741,-577,-542,-684,-304,-724,-331,-1113,-264,-1502,-397,-2039,-820,-1985,-1362,-1743,-1243,-952,-701,-322,-609,-161,-469,-54,-562,27,-450,121,-450,201,-20,342,172,322,397,174,489,128,457,295,886,764,939,550,443,248,231,248,40,295,-132,322,-536,463,-324,201,-317,114,-219,-24,-145,-124,-337,-281,-503,-322,-595,-148,-833,-67,-635,-107,-582,-121,-661,-496,-899,-483,-966,-308,-727,107,-338,175,-112,335,-13,670,238,1073,291,698,-146,616,-370,349,-397,268,-436,141,-285,-67,-297,-342,-179,-154,-297,-141,-219,7,-416,47,-754,174,-886,201,-595,242,-754,348,-569,295,-846,228,-992,-67,-661,-281,-1230,-724,-1085,-376,-727,134,-622,349,-886,684,-833,442,-648,215,-569,-13,-569,-202,-463,-550,-66,-603,305,-899,79,-777,-331,-1060,-754,-778,-701,-402,-502,-40,-688,161,-1005,1166,-952,1905,-503,1314,-979,2334,-1137,2333,-1508,697,-912,94,-728,14,-390,-47,-264,-114,-166,-228,27,-684,198,-1851,-198,-711,-344,-308,-516,-107,-714,-67,-780,-108,-529,-335,-331,-443,-357,-697,-648,-939,-476,-281,-450,13,-370,134,-291,228,-199,483,-13,671,-39,777,-239,550,-449,510,-979,764,-688,698,-582,804,-172,564,-92,482,132,590,132,389,305,792,515,777,93,698,-192,563,-119,315,-79,242,40,221,125,147,185,41,245,-87,595,-523,1276,-1576,609,-483,793,-255,675,-67,648,241,304,564,66,483,-79,992,-437,1180,-172,832,80,804,436,564,939,388,900,349,780,282,635,362,397,362,449,483,463,737,278,577,357,1006,436,845,675,1140,555,670,1006,563,1772,215],
["shoal","",96722320,-846774682,-423,4291,4653,1932,5500,429,4442,1716,1692,-3218,-5288,-859,-4653,-858,-5923,-3433],
["islet","",93694850,-841234678,1218,-725,-511,-171,-1376,-242,-1845,-123,-979,563,-2646,215,-265,751,1138,54,3361,-161,1905,-161],
["islet","",93699402,-841240740,45,338,987,171,794,-429,212,-670,900,-295,-344,-403,-529,-161,-371,322,-423,644,-133,215,-1138,268],
["bare_rock","",93735632,-841241759,-2234,2070,-7410,1341,-3440,-2628,-2954,-891,-2223,1717,-3122,3916,53,1931,2858,2253,3083,1068,-2180,445,-2877,-723,-3452,-2554,-218,27,-6272,497,-1172,423,-1233,267,-1722,1467,-390,725,-2307,375,-1171,-452,984,-292,552,-671,-8,-64,-881,-162,-355,-420,-5793,-747,162,-1061,1409,-163,1472,-117,2411,-406,1350,-1134,87,-51,2988,275,296,-873,4281,-508,3326,-975,372,-2150,2270,-1184,882,324,618,-179,423,-321,74,-369,151,-576,654,-802,41,-812,-812,-628,-616,-1153,-1410,300,913,-1961,959,-441,1162,-580,1078,775,1405,126,-193,2998,1195,983,2748,-321,3132,793,2119,2417,3047,-1177,1640,-469,751,-1041,2074,-776,-473,-1664,-1569,-993,624,-625,-1100,-354,461,-1069,-1582,-587,62,-26,1212,-104,133,-660,955,-578,2286,16,1456,82,-2182,1864,-548,2077,1690,4940],
["bare_rock","",93811230,-841364696,-521,146,-238,135,521,2106,723,656,423,-697,-265,-1770,-370,-966,-368,-524,-437,-38,532,952],
["bare_rock","",93770670,-841389227,680,1867,-72,1594,-669,-1112,0,-563,-469,-336,-158,-510,-458,-227,-132,-670,7,-659,763,-47,918,-794,-410,1457],
["bare_rock","",93772682,-841353285,-903,1118,-1108,236,-984,-436,-298,-587,-165,-1759,517,4,454,-150,321,-306,-132,-603,-550,-1399,1704,-336,-12,-448,1262,-1494,-1798,843,-910,242,610,-2106,666,-275,44,-631,885,-414,680,-922,375,3677,-658,5746],
["bare_rock","",93766708,-841463977,1770,1101,371,1143,-1222,2581,-586,812,-992,2092,571,1505,1322,326,-1363,4832,1887,2321,-521,-1857,318,-1771,608,-1260,106,-1931,53,-2254,344,-2655,212,-3540,-477,-4051,-688,-2199,1106,-2249,-1397,-1640,-370,-3675,-1615,-910,-1245,-1029,819,3294,291,1079,624,361,-584,1197,503,2491,-2304,909,-2527,990,2068,1039,2283,-232,635,3180],
["islet","",93831387,-841679714,-1036,-1649,-3022,-454,-3100,1754,-3969,3670,-3089,2909,-3222,375,-23,1335,-3807,673,-1597,1785,-2616,4151,-2265,405,-2953,1328,5246,1038,5704,-2087,4612,-2968,4978,-5194,4612,-2300,3880,-816,1470,-2238,197,-1717],
["islet","",101407346,-841950659,66,-3,62,-94,208,13,189,-268,-103,-325,-135,-208,-248,43,-439,466,208,64,7,151,185,161],
["reef","Esterillos Oeste",95249349,-845046564,-17562,3075,-8831,-21107,-2471,-15289,-3294,-23256,-6209,-16574,-10074,-64,4942,-33278,7096,-27431,-11784,-4689,-54710,-79955,-30653,-87414,3512,-40956,68810,36747,-8581,37555,7475,36344,8112,43318,36497,54618,2457,42222,374,6415,283,4866,793,13643,289,4957,200,3442,-533,9828,584,2193,2147,3928,11382,46863,-251,-1],
["bare_rock","",100785544,-844763133,2082,-1724,2466,3009,-2114,1919,-2434,-3204],
["islet","",100175591,-846453862,-4163,6017,-2402,1870,-2322,5123,2482,5122,-3924,9676,-720,5041,560,1545,11050,-13985,1041,-9432,-1206,-4807,-396,-6170],
["islet","",100167678,-846414453,1426,2146,-845,5525,-1215,4453,-2589,3916,-2219,2146,-1406,836,-625,-3130,-418,-3380,-11,-3550,1615,-3007,2536,-2843,3751,-3112],
["islet","",100164942,-846439389,481,-4309,8887,-12847,961,-14229,-9688,-21059,-881,-13091,3363,-11627,160,-3578,-2642,-4878,-1442,-12847,-5284,11952,801,16343,0,13986,2482,7480,-3363,8700,-1682,10896,4644,24311,3203,4797],
["islet","",100183403,-846475828,-5605,11140,-320,-7725,-9288,-19758,-801,-12603,3763,-11708,-960,-5773,-2322,-4716,-1842,-18214,2322,-19432,801,-3009,800,21628,1522,6099,-160,6992,4484,15612,-3443,4797,3443,22279,7606,14391],
["islet","",100168773,-846571807,-281,-4879,-3202,-5854,-3083,6505,-641,3049,3964,17359,1201,-10366,2042,-5814]
  ];
  return data.map(([k,name,...points])=>{
    let lat=0,lon=0;
    const g=[];
    for(let i=0;i<points.length;i+=2){
      lat+=points[i];lon+=points[i+1];g.push([lat/1e7,lon/1e7]);
    }
    return g.length===1?{k,name,lat:g[0][0],lon:g[0][1]}:{k,name,g};
  });
}
function reefFallback(){
  const prev=LS.get('ff.osmrocks',[]),date=LS.get('ff.reef.date','');
  if(prev.length&&date>=reefDate)return [prev.length,date];
  const list=regionalFeatures();
  localStorage.setItem('ff.osmrocks',JSON.stringify(list));
  localStorage.setItem('ff.reef.date',JSON.stringify(reefDate));
  return [list.length,reefDate];
}
function drawRocks() {
  if (!rocksLayer) return; rocksLayer.clearLayers();
  SeaUI.drawChart(rocksLayer);
}
async function fetchRocks() {
  const bb = `${BOX.s},${BOX.w},${BOX.n},${BOX.e}`;
  const q = `[out:json][timeout:24];(node["natural"~"^(rock|bare_rock|stone|reef|shoal|coral)$"](${bb});way["natural"~"^(reef|shoal|bare_rock|rock|stone|coral)$"](${bb});node["seamark:type"~"^(rock|reef|shoal|wreck|obstruction|buoy_lateral|buoy_cardinal|buoy_special_purpose|light_major|light_minor|beacon_lateral|beacon_cardinal)$"](${bb});node["reef"="coral"](${bb});way["reef"="coral"](${bb});node["place"="islet"](${bb});way["place"="islet"](${bb}););out body geom;`;
  let j=null;
  for(const endpoint of [OVERPASS,'https://overpass.private.coffee/api/interpreter']){
    if(OFF()||stopSync)break;
    try{
      const r=await fetchT(endpoint,{method:'POST',body:new URLSearchParams({data:q}),cache:'no-store'},25000);
      if(!r.ok)continue;
      const data=await r.json();
      if(!data.remark&&data.elements?.some(el=>Number.isFinite(el.lat)||el.geometry?.length)){j=data;break;}
    }catch{}
  }
  if(!j||!j.osm3s?.timestamp_osm_base)throw Error('map service unavailable');
  const stamp=j.osm3s.timestamp_osm_base;
  if(!Number.isFinite(Date.parse(stamp)) || stamp<reefDate || stamp<LS.get('ff.reef.date',''))throw Error('older map');
  const out=[];
  for (const el of j.elements || []) {
    const t = el.tags || {}; const k = t.reef === 'coral' ? 'coral' : t.place === 'islet' ? 'islet' : t['seamark:type'] || t.natural || 'rock';
    const name = typeof t.name === 'string' ? t.name.slice(0, 60) : '';
    if (el.type === 'node' && typeof el.lat === 'number') out.push({ k, name, lat: +el.lat.toFixed(6), lon: +el.lon.toFixed(6) });
    else if (el.type === 'way' && Array.isArray(el.geometry) && el.geometry.length) {
      const g = el.geometry.filter(p => p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)).map(p => [+p.lat.toFixed(6), +p.lon.toFixed(6)]);
      if(!g.length)continue;
      const lat = g.reduce((a, p) => a + p[0], 0) / g.length, lon = g.reduce((a, p) => a + p[1], 0) / g.length;
      out.push({ k, name, lat, lon, g });
    }
  }
  if(!out.length||j.remark)throw Error('no data');
  localStorage.setItem('ff.osmrocks',JSON.stringify(out));
  localStorage.setItem('ff.reef.date',JSON.stringify(stamp));
  return [out.length,stamp];
}
const PIN = { known: '<path d="M8.500 16.200c2.300-3.800 6.800-4.500 9.800-1.500l3.700-2.300v7.600l-3.700-2.300c-3 3-7.500 2.300-9.800-1.500z" fill="#fff6dc"/><circle cx="12.300" cy="15.500" r=".9" fill="#4a3208"/>', mine: '<path d="M16 9l2.200 4.500 4.900.7-3.500 3.400.8 4.900-4.400-2.300-4.400 2.300.8-4.900-3.500-3.400 4.900-.7z" fill="#fff"/>', home: '<g fill="none" stroke="#fff" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="10.700" r="1.700"/><path d="M16 12.500v10M12.800 14.800h6.400M10.300 17c.4 3.300 2.700 5.200 5.700 5.500 3-.3 5.300-2.200 5.700-5.500"/></g>' };
const pinIcon = kind => L.divIcon({ className: 'mpPin ' + kind, iconSize: [32, 41], iconAnchor: [16, 39], html: '<svg width="32" height="41" viewBox="0 0 32 41"><path class="b" d="M16 1.500C8 1.500 1.500 7.800 1.500 15.700 1.500 26 16 39.500 16 39.500S30.500 26 30.500 15.700C30.500 7.800 24 1.500 16 1.500z"/>' + PIN[kind] + '</svg>' });
function spotMarker(s, kind, layer, label) {
  const m = L.marker([s.lat, s.lon], { icon: pinIcon(kind), riseOnHover: true, keyboard: true, alt: s.n });
  m.bindTooltip(esc(label || s.n), { className: 'tip', direction: 'top', offset: [0, -38] });
  m.on('click', ev => { L.DomEvent.stopPropagation(ev); showPoint(s.lat, s.lon, s); });
  layer.addLayer(m);
}
function drawKnown() { knownLayer.clearLayers(); KNOWN.filter(s => s.lat != null).forEach(s => spotMarker(s, 'known', knownLayer)); }
function drawMine() { mineLayer.clearLayers(); SeaUI.drawMine(mineLayer); }
// big shapes that ship sonar has measured (sea-map.js)
function drawFound() {
  foundLayer.clearLayers(); if (!window.KWSea) return;
  for (const f of KWSea.places) {
    const m = L.marker([f.lat, f.lon], { icon: L.divIcon({ className: 'mpF sea-' + f.k, iconSize: [30, 30], html: SeaUI.ic(f.k) }), keyboard: true, alt: tr(f.en, f.es) });
    m.bindTooltip(() => esc(tr(f.en, f.es)), { className: 'tip', direction: 'top', offset: [0, -14] });
    m.on('click', ev => { L.DomEvent.stopPropagation(ev); showPoint(f.lat, f.lon, SeaUI.placeInfo(f)); });
    foundLayer.addLayer(m);
  }
}
async function showPoint(lat, lon, spot) {
  if(!KWSea.at(lat,lon) && KWSea.ok) { toast(tr("Outside the depth map.","Fuera del mapa de profundidad.")); return; }
  const n = showPoint.n = (showPoint.n || 0) + 1;
  const d = await depthAt(lat, lon).catch(() => null);
  if (n !== showPoint.n) return;
  const savedSpot = spot?.id && getSpots().find(s => s.id === spot.id);
  SeaUI.point(lat, lon, spot, d, () => spotDialog(savedSpot || {
    lat, lon, n: spot?.n || '', kind: spot?.tag || '', depth: d && !d.land && d.elev < 0 ? -d.elev : null
  }));
}

/* GPS is a position only. Age is based on the fix, not the callback. */
let gpsGeneration = 0;
function stopGPS() {
  gpsGeneration++;
  if (gpsWatch !== null) navigator.geolocation.clearWatch(gpsWatch);
  gpsWatch = null; follow = false; lastFix = null;
  gpsMark?.remove(); gpsAcc?.remove(); gpsMark = gpsAcc = null;
  SeaUI.update();
}
function toggleGPS() {
  SeaUI.dismiss();
  if (gpsWatch !== null) {
    if (follow) return stopGPS();
    follow = true;
    if (KWMap.fix) centerBoat(lastFix);
    SeaUI.update();
    return;
  }
  if (!navigator.geolocation) return toast(tr('GPS is unavailable.','GPS no disponible.'));
  follow = true;
  const generation = ++gpsGeneration;
  let refreshing=false,lastAttempt=0;
  const options={enableHighAccuracy:true,maximumAge:5000,timeout:30000};
  const accept=p=>{
    if (generation !== gpsGeneration || Date.now()-p.timestamp >= 45000 || p.timestamp<(lastFix?.t||0)) return;
    const { latitude:lat, longitude:lon, accuracy, speed, heading } = p.coords;
    const firstFix = !gpsMark;
    lastFix = { lat, lon, accuracy, speed, heading, t:p.timestamp };
    if (!gpsMark) {
      gpsMark = L.circleMarker([lat,lon],{radius:8,color:'#fff',weight:3,fillColor:'#087bfd',fillOpacity:1}).addTo(map);
      gpsMark.on('click', e=>{ L.DomEvent.stopPropagation(e); if(KWMap.fix) SeaUI.inspectBoat(); });
      gpsAcc = L.circle([lat,lon],{radius:accuracy,color:'#2f8cff',weight:1,fillOpacity:.12,interactive:false}).addTo(map);
    }
    gpsMark.setLatLng([lat,lon]); gpsAcc.setLatLng([lat,lon]).setRadius(accuracy);
    if(follow && !window.KWTrips?.active() && !document.getElementById("info").classList.contains("show")) centerBoat(lastFix,firstFix);
    SeaUI.update();
  };
  const lost=err=>{
    if(generation!==gpsGeneration)return;
    if(err.code===1){
      stopGPS();
      return toast(tr('Allow location for this site, then tap My GPS.','Permita la ubicación de este sitio y toque Mi GPS.'));
    }
    lastFix=null;
    gpsMark?.remove();gpsAcc?.remove();gpsMark=gpsAcc=null;
    SeaUI.update();
  };
  const renew=()=>{
    if(generation!==gpsGeneration)return;
    // Some phones stop watch callbacks while anchored. Refresh before the
    // boat view expires its reading, with only one outstanding request.
    const aboard=window.KWTrips?.active()&&document.getElementById('tp')?.classList.contains('lmOn');
    if(!document.hidden && !refreshing && Date.now()-Math.max(lastFix?.t||0,lastAttempt)>=(aboard?8000:30000)){
      lastAttempt=Date.now();refreshing=true;
      navigator.geolocation.getCurrentPosition(p=>{refreshing=false;accept(p);},e=>{refreshing=false;if(!KWMap.fix||e.code===1)lost(e);},aboard?{...options,maximumAge:0,timeout:10000}:options);
    }
    setTimeout(renew,aboard?2000:5000);
  };
  lastAttempt=Date.now();
  gpsWatch=navigator.geolocation.watchPosition(accept,lost,options);
  renew();SeaUI.update();
}
function centerBoat(f,zoomIn=true) {
  if(KWSea.at(f.lat,f.lon)) map.setView([f.lat,f.lon],zoomIn?Math.max(map.getZoom(),13):map.getZoom(),{animate:false});
}
setInterval(()=>{
  if(gpsWatch !== null && lastFix && gpsMark && !KWMap.fix){
    gpsMark?.remove(); gpsAcc?.remove(); gpsMark = gpsAcc = null;
    SeaUI.update();
  }
},3000);

/* ---------- layers dialog ---------- */
function layersDialog() {
  const sea = opts.base === 'sea' && seaOK();
  const items = [['contours', tr('Depth lines and numbers', 'Líneas y números de profundidad')], sea ? ['steep', tr('Highlight steep drops', 'Resaltar caídas fuertes')] : ['structure', tr('Steep drop-offs in pink', 'Caídas fuertes en rosado')], ...(sea ? [['measured', tr('Show survey coverage', 'Ver cobertura de sondeos')]] : []), ['peaks', tr('Underwater rises', 'Bajos sumergidos')], ['rocks', tr('Rocks, reefs and coral areas', 'Piedras, arrecifes y zonas de coral')], ['seamarks', tr('Buoys and sea marks', 'Boyas y señales de mar')], ['rings', tr('Distance rings 25, 50, 100 km', 'Círculos de 25, 50 y 100 km')]];
  const bases = [['sea', tr('Living sea', 'Mar vivo'), tr('The bottom and the water. Works with no signal.', 'El fondo y el agua. Funciona sin señal.')], ['sat', tr('Satellite and depths', 'Satélite y profundidad'), tr('Photo with depth colors.', 'Foto con colores de profundidad.')], ['sathd', tr('Sharp satellite', 'Satélite nítido'), tr('Needs internet. Docks and boats up close.', 'Necesita internet. Muelles y botes de cerca.')]];
  dialog(`<h3 style="margin-top:0">${tr('Map view', 'Vista del mapa')}</h3><div class="mpBases">${bases.map(([k, t, d]) => `<label class="${k}"><input type="radio" name="base" value="${k}" ${opts.base === k ? 'checked' : ''}><i aria-hidden="true"></i><b>${t}</b><small>${d}</small></label>`).join('')}</div>
    ${sea ? '' : `<label class="mpRange" for="alphaR"><span>${tr('Water color strength over satellite', 'Fuerza del color del agua sobre la foto')}</span><input type="range" id="alphaR" min="0" max="90" value="${Math.round(opts.alpha * 100)}"></label>`}
    <div class="mpSw" style="margin-top:14px">${items.map(([k, t]) => `<label><span>${t}</span><input type="checkbox" role="switch" data-k="${k}" ${opts[k] ? 'checked' : ''}><i aria-hidden="true"></i></label>`).join('')}</div><p class="small mute" id="seaKey" ${opts.measured && sea ? '' : 'hidden'}>${tr('Clear areas include survey data. Stripes show estimated areas. Small rocks can be missing in both.', 'Las zonas sin rayas incluyen datos de sondeos. Las rayas indican zonas estimadas. Pueden faltar piedras pequeñas en ambas.')}</p><button class="primary" id="dDone" style="width:100%;margin-top:14px">${tr('Done', 'Listo')}</button>`);
  $('dlgBox').querySelectorAll('input[name=base]').forEach(i => i.onchange = () => { setBase(i.value); LS.set('ff.layers', opts); layersDialog(); });
  if ($('alphaR')) $('alphaR').onchange = () => { opts.alpha = $('alphaR').value / 100; LS.set('ff.layers', opts); depthLayer.redraw(); };
  $('dlgBox').querySelectorAll('input[data-k]').forEach(i => i.onchange = () => {
    const k = i.dataset.k; opts[k] = i.checked; LS.set('ff.layers', opts);
    if (k === 'seamarks') i.checked ? seamLayer.addTo(map) : map.removeLayer(seamLayer);
    else if (k === 'rings') i.checked ? ringLayer.addTo(map) : map.removeLayer(ringLayer);
    else if (k === 'peaks') SeaUI.drawPeaks();
    else if (k === 'rocks') i.checked ? rocksLayer.addTo(map) : map.removeLayer(rocksLayer);
    else if (sea) { seaLayer.set({ lines: opts.contours, steep: opts.steep, measured: opts.measured }); if (k === 'contours') i.checked ? seaNo.addTo(map) : map.removeLayer(seaNo); if (k === 'measured') $('seaKey').hidden = !i.checked; }
    else { depthLayer.redraw(); if(k==='contours')i.checked?seaNo.addTo(map):map.removeLayer(seaNo); }
  });
  $('dDone').onclick = closeDialog;
}
function dialog(html) { $('dlgBox').innerHTML = html; $('dlg').classList.add('show'); }
function closeDialog() { $('dlg').classList.remove('show'); }
$('dlg').addEventListener('click', e => { if (e.target.id === 'dlg') closeDialog(); });
let toastT;
function toast(msg) {
  let t = $('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); t.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);width:max-content;max-width:min(92vw,520px);bottom:calc(env(safe-area-inset-bottom) + 88px);z-index:3000;background:#241b0df7;color:#fff9ec;border:1px solid #f4c95d66;border-radius:18px;padding:12px 18px;font-size:15px;box-shadow:0 12px 40px rgba(0,0,0,.6)'; document.body.appendChild(t); }
  t.textContent = msg; t.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => t.style.display = 'none', 5000);
}

/* ---------- spots ---------- */
const getSpots = () => LS.get('ff.spots.v1', []);
const setSpots = s => {
  try { localStorage.setItem('ff.spots.v1',JSON.stringify(s)); }
  catch { toast(tr('Storage full. Spot not saved.','Sin espacio. No se guardó el punto.')); return false; }
  drawMine(); renderSpots(); SeaUI.update(); return true;
};
function spotDialog(s) {
  const edit = !!s.id;
  dialog(`<h3 style="margin-top:0">${edit ? 'Edit spot' : 'Save spot'}</h3>
    <div class="small mute">${fmtLL(s.lat, s.lon)}${s.depth != null ? ` · ${tr("Map estimate","Estimación del mapa")} ≈${SeaUI.dual(s.depth)}` : ''}</div>
    ${SeaUI.spotFields(s)}
    <input id="spName" placeholder="Name, for example Rock north of Tortuga" value="${esc(s.n || '')}">
    <input id="spFish" placeholder="Fish caught or seen" value="${esc(s.sp || '')}">
    <textarea id="spNote" rows="2" placeholder="Notes: bait, tide, real depth on sonar">${esc(s.note || '')}</textarea>
    <div class="row"><button class="primary" id="spOk">Save</button><button id="spCancel">Cancel</button>${edit ? '<button id="spDel" style="margin-left:auto;color:#ff8aa8">Delete</button>' : ''}</div>`);
  $('spCancel').onclick = closeDialog;
  $('spOk').onclick = () => {
    const fields = SeaUI.readFields(s); if (!fields) return;
    const all = getSpots(); const rec = { ...s, ...fields, id: s.id || 's' + Date.now(), n: $('spName').value.trim() || SeaUI.tagName(fields.kind), sp: $('spFish').value.trim(), note: $('spNote').value.trim(), lat: s.lat, lon: s.lon, depth: s.depth ?? null, at: s.at || Date.now() };
    const i = all.findIndex(x => x.id === rec.id); if (i >= 0) all[i] = rec; else all.push(rec);
    if(setSpots(all)) { closeDialog(); SeaUI.dismiss(); toast(tr('Spot saved on this phone.','Punto guardado en este teléfono.')); }
  };
  if (edit) $('spDel').onclick = () => { if(setSpots(getSpots().filter(x => x.id !== s.id))){closeDialog();SeaUI.dismiss();} };
}
function rowFor(s, extra, kind = 'known') {
  const km = s.lat != null ? hav(HOME.lat, HOME.lon, s.lat, s.lon) : null;
  return `<li><i class="spPin mpPin ${kind}" aria-hidden="true">${pinIcon(kind).options.html}</i><div class="t"><b>${esc(s.n)}</b>${s.sp ? `<span class="spFish">${esc(s.sp)}</span>` : ''}${km != null ? `<div class="spTags"><span>${fmtDist(km)}</span>${s.depth != null ? `<span>≈${SeaUI.dual(s.depth)}</span>` : ''}${s.kind ? `<span>${esc(SeaUI.tagName(s.kind))}</span>` : ''}${s.soundM>0 ? `<span>${s.source==='GPX'?'GPX':'Sonar'} · ${SeaUI.dual(s.soundM)}</span>` : ''}${s.ap ? `<span>${tr('approximate', 'aproximado')}</span>` : ''}</div>` : ''}${s.t ? `<div class="small mute">${esc(s.t)}</div>` : ''}${s.note ? `<div class="small mute">${esc(s.note)}</div>` : ''}${extra ? `<div class="spBtns">${extra}</div>` : ''}</div></li>`;
}
function goTo(lat, lon) { selectView('map'); setTimeout(() => { map.invalidateSize(); map.setView([lat, lon], 13); showPoint(lat, lon); }, 50); }
async function renderSpots() {
  const mine = getSpots();
  const icon=SeaUI.ic;
  $('bvSpTitle').textContent=tr('My spots','Mis puntos')+(mine.length?' · '+mine.length:'');
  $('addHere').innerHTML=icon('pin')+tr('Save GPS','Guardar GPS');
  $('spBrowse').innerHTML=icon('crag')+tr('Rocks & reefs','Piedras y coral');
  $('spBrowse').onclick=()=>{selectView('map');setTimeout(()=>SeaUI.rocks(),90);};
  $('fhGPX').innerHTML=icon('folder')+tr('Import GPX','Importar GPX');
  $('spBackup').innerHTML=icon('stack')+tr('Backup / restore','Respaldo');
  $('bvRegion').textContent=tr('Around Herradura','Cerca de Herradura');
  $('bvSpNote').textContent=tr('Approximate areas · Distance from marina','Zonas aproximadas · Distancia desde la marina');
  $('bvRelief').textContent=tr('Canyons and drops','Cañones y caídas');
  // Depth thumbnail from the same cached grid as the full map, north up.
  function mini(s){
    if(!KWSea.ok||s.lat==null)return icon('pin');
    const size=24,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
    const g=canvas.getContext('2d');
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const q=KWSea.at(s.lat+(11.5-j)*.0019,s.lon+(i-11.5)*.00194);
      const z=q?.d?Math.min(1,Math.log2(1+q.d/5)/7):0;
      g.fillStyle=!q?'#102c3b':!q.d?'#364d43':'hsl('+(173+46*z)+' 70% '+(78-56*z)+'%)';
      g.fillRect(i,j,1,1);
    }
    return '<img alt="" src="'+canvas.toDataURL()+'">'+icon('pin');
  }
  function place(s,i,own){
    const code=own?'go':'k',has=s.lat!=null,tag=own&&s.kind?SeaUI.tagName(s.kind):'';
    const tags=[tag,has?fmtDist(hav(HOME.lat,HOME.lon,s.lat,s.lon)).split(' (')[0]:'',s.soundM>0?(s.source==='GPX'?'GPX':'Sonar')+' '+SeaUI.dual(s.soundM):s.depth>0?'≈'+SeaUI.dual(s.depth):''].filter(Boolean);
    const body='<span class="bvMini">'+(has&&(!own||i<16)?mini(s):icon('star'))+'</span><span><b>'+esc(s.n)+'</b><small>'+esc(tags.join(' · '))+'</small>'+(s.sp&&!own?'<em>'+esc(s.sp)+'</em>':'')+'</span>';
    return '<li>'+(has?'<button class="bvPlace" data-'+code+'="'+i+'">'+body+'<i>›</i></button>':'<div class="bvPlace">'+body+'</div><p>'+esc(s.t||'')+'</p>')+(own?'<button class="bvEdit" data-ed="'+i+'">'+tr('Edit','Editar')+'</button>':'')+'</li>';
  }
  $('mySpots').innerHTML=mine.length?mine.map((s,i)=>place(s,i,true)).join(''):'<li class="bvEmpty">'+icon('pin')+'<b>'+tr('Save your first spot','Marca tu primer punto')+'</b><span>'+tr('Use GPS here or tap a spot on the map.','Usa el GPS o toca un lugar en el mapa.')+'</span></li>';
  $('mySpots').querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const s = mine[b.dataset.go]; selectView('map'); setTimeout(() => SeaUI.locate(s),70); });
  $('mySpots').querySelectorAll('[data-ed]').forEach(b => b.onclick = () => spotDialog(mine[b.dataset.ed]));
  const known = await Promise.all(KNOWN.map(async s => { if (s.lat == null) return s; const d = await depthAt(s.lat, s.lon).catch(() => null); return { ...s, depth: d && !d.land && d.elev < 0 ? Math.round(-d.elev) : null }; }));
  $('knownSpots').innerHTML=known.map((s,i)=>place(s,i,false)).join('');
  $('knownSpots').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const s = KNOWN[b.dataset.k]; selectView('map'); setTimeout(() => SeaUI.locate(s),70); });
  const found = KWSea.places.map(f => ({ ...f, km: hav(HOME.lat, HOME.lon, f.lat, f.lon) })).sort((a, b) => a.km - b.km);
  $('foundSpots').innerHTML = found.map((f, i) => `<li><i class="mpF sea-${f.k}" aria-hidden="true">${SeaUI.ic(f.k)}</i><div class="t"><b>${esc(tr(f.en, f.es))}</b><div class="small mute">${tr(...SeaUI.KIND[f.k])} · ${f.to ? tr('from ', 'de ') + f.d + tr(' to ', ' a ') + f.to : tr('about ', 'unos ') + f.d} m · ${fmtDist(f.km)}</div></div><button data-f="${i}">${tr('Map', 'Mapa')}</button></li>`).join('');
  $('foundSpots').querySelectorAll('[data-f]').forEach(b => b.onclick = () => { const f = found[b.dataset.f]; selectView('map'); setTimeout(() => { map.invalidateSize(); map.setView([f.lat, f.lon], 11); showPoint(f.lat, f.lon, SeaUI.placeInfo(f)); }, 50); });
}
$('addHere').onclick = () => {
  if (KWMap.fix) { const {lat, lon} = KWMap.fix; depthAt(lat,lon).then(d => spotDialog({ lat, lon, depth: d && d.elev < 0 ? Math.round(-d.elev) : null })); return; }
  if (!('geolocation' in navigator)) { toast('No GPS access here.'); return; }
  toast('Getting your position…');
  navigator.geolocation.getCurrentPosition(async p => { const { latitude: lat, longitude: lon } = p.coords; const d = await depthAt(lat, lon); spotDialog({ lat, lon, depth: d && d.elev < 0 ? Math.round(-d.elev) : null }); }, e => toast(e.code === 1 ? 'Location is not allowed. Allow it in Settings > Privacy > Location.' : 'No GPS fix. Try again under open sky.'), { enableHighAccuracy: true, timeout: 30000 });
};
$('fhGPX').onclick=SeaUI.importGPX;
$('spBackup').onclick = () => {
  dialog(`<h3 style="margin-top:0">Backup your spots</h3><p class="small mute">Copy this text and keep it in Notes. To restore, paste it here and tap Restore.</p><textarea id="bkTxt" rows="6">${esc(JSON.stringify(getSpots()))}</textarea><div class="row"><button class="primary" id="bkCopy">Copy</button><button id="bkLoad">Restore</button><button id="bkClose">Close</button></div>`);
  $('bkClose').onclick = closeDialog;
  $('bkCopy').onclick = () => { const t = $('bkTxt'); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => toast('Copied.')).catch(() => { t.select(); toast('Select all and copy.'); }); };
  $('bkLoad').onclick = () => { try { const a = JSON.parse($('bkTxt').value); if (!Array.isArray(a)) throw 0; const ok = a.filter(s => s && Number.isFinite(s.lat) && Number.isFinite(s.lon) && Math.abs(s.lat)<=90 && Math.abs(s.lon)<=180).map(s => ({ id: String(s.id || 's' + Math.random()), n: String(s.n || 'Spot'), sp: String(s.sp || ''), note: String(s.note || ''), lat: s.lat, lon: s.lon, depth: typeof s.depth === 'number' ? s.depth : null, kind: SeaUI.cleanKind(s.kind), source:s.source==='GPX'?'GPX':'', soundM: Number.isFinite(s.soundM) && s.soundM>0 ? s.soundM : null, at: s.at || Date.now() })); const cur = getSpots(); ok.forEach(s => { if (!cur.some(c => c.id === s.id)) cur.push(s); }); if(!setSpots(cur)) return; closeDialog(); toast(`Restored ${ok.length} spots.`); } catch (e) { toast('That text is not a spots backup.'); } };
};

/* ---------- fishing view ---------- */
let dayT0 = null; Object.defineProperty(window, 'ffDay', { get: () => dayT0 });
function setDay(t0) { dayT0 = t0; const p = crParts(t0 + 3600e3); $('dPick').value = `${p.y}-${String(p.m + 1).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`; renderFish(); }
// drawing of this screen: fishing.js
$('dPick').onchange = () => { const [y, m, d] = $('dPick').value.split('-').map(Number); if (y) setDay(crMidnight(y, m - 1, d)); };
$('dPrev').onclick = () => setDay(dayT0 - 86400e3); $('dNext').onclick = () => setDay(dayT0 + 86400e3);
$('dToday').onclick = () => { const p = crParts(Date.now()); setDay(crMidnight(p.y, p.m, p.d)); };

/* ---------- music ---------- */
let dbP = null;
function db() { if (!dbP) dbP = new Promise((res, rej) => { const r = indexedDB.open('ff-music', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs', { keyPath: 'id' }); r.onsuccess = () => {
 const d=r.result; d.onversionchange=()=>{d.close();dbP=null;};d.onclose=()=>{dbP=null;};res(d);
}; r.onerror = () => {dbP=null;rej(r.error);}; }); return dbP; }
function store(mode, fn) { return db().then(d => new Promise((res, rej) => { const t = d.transaction('songs', mode); const r = fn(t.objectStore('songs')); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); })); }
let plist = LS.get('ff.plist', 'captain'), songs = [], curIdx = -1, shuffle = LS.get('ff.shuffle', false), curURL = null;
const audio = $('audio');
let loadStamp=0;
function readableTrack(entry){
  if(entry?.bytes instanceof ArrayBuffer && !entry.blob){
    const {bytes,...meta}=entry;return {...meta,blob:new Blob([bytes],{type:meta.type||'audio/mpeg'})};
  }
  return entry;
}
async function saveAudioRecord(rec){
  try {await store('readwrite',st=>st.put(rec));}
  catch(err){
    if(err?.name==='QuotaExceededError')throw err;
    const {blob,...meta}=rec,bytes=await blob.arrayBuffer();
    await store('readwrite',st=>st.put({...meta,bytes}));
  }
}
async function loadSongs() {
  const stamp=++loadStamp;
  try {
    const records=await store('readonly',s=>s.getAll())||[];
    if(stamp!==loadStamp)return;
    deviceSongs=records.map(readableTrack);songs=visibleSongs(deviceSongs);libraryWarning='';
  }catch{
    if(stamp!==loadStamp)return;
    songs=visibleSongs(deviceSongs);
    libraryWarning=tr('Music storage unavailable. Reopen the app outside private browsing.','No hay almacenamiento. Abra la aplicación fuera del modo privado.');
  }
  renderSongs();renderShared();
}

// Finder and the shared library can encode the same accent differently.
// Compare normalized labels without changing stored filenames or download URLs.
function sameAudioFile(a, b) {
  return a.size === b.size && typeof a.name === 'string' && typeof b.name === 'string' &&
    a.name.normalize('NFC') === b.name.normalize('NFC');
}

// Save many songs at once, one at a time so the phone's memory isn't overloaded.
let importing = false;
$('addSongs').onchange = async e => {
  const files = [...e.target.files].filter(f => /^audio\//.test(f.type) || /\.(mp3|m4a|aac|wav|ogg|flac)$/i.test(f.name)); e.target.value = '';
  if (!files.length || importing || dlRunning) return;
  importing = true; $('addSongs').disabled = true;
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (err) {}
  const list = plist, need = files.reduce((a, f) => a + f.size, 0);
  try { const q = await navigator.storage.estimate(); if (q.quota && q.quota - q.usage < need * 1.1) toast(`These songs need ${(need / 1048576).toFixed(0)} MB, but the app may only have ${((q.quota - q.usage) / 1048576).toFixed(0)} MB left. Some may not save.`); } catch (err) {}
  let have = [];
  try { have = (await store('readonly', st => st.getAll())).filter(x => x.list === list); } catch (err) {}
  let n = 0, skip = 0; const bad = [];
  for (let i = 0; i < files.length; i++) {
    const f = files[i], name = f.name.replace(/\.[^.]+$/, '');
    $('musicProg').textContent = `Saving ${i + 1} of ${files.length}: ${name}`;
    if (have.some(x => sameAudioFile(x, {name, size:f.size}))) { skip++; continue; }
    try {
      const blob = new Blob([await f.arrayBuffer()], { type: f.type || 'audio/mpeg' });
      await saveAudioRecord({ id: 'm' + Date.now() + Math.random().toString(36).slice(2, 7), list, name, size: f.size, type: blob.type, at: Date.now() + i, blob });
      n++;
    } catch (err) { bad.push(name); }
  }
  importing = false; $('addSongs').disabled = false;
  $('musicProg').textContent = `Saved ${n} of ${files.length} songs.` + (skip ? ` ${skip} were already here.` : '') + (bad.length ? ` ${bad.length} did not save (the phone may be out of space): ${bad.slice(0, 3).join(', ')}${bad.length > 3 ? '…' : ''}` : '');
  loadSongs();
};
/* Public folder, one validated offline copy per device, private imports per profile. */
const tr = (en, es) => document.documentElement.lang === 'es' ? es : en;
const profiles = {kike:'Kike', captain:'Captain', ana:'Ana'};
const userEntries=()=>Object.entries(LS.get('kw.listeners',{})||{}).filter(([k,n])=>/^u[a-f0-9]{16}$/.test(k)&&typeof n==='string'&&n.length<=64&&n.trim());
for(const [k,n] of userEntries())profiles[k]=n;
for(const [k,n] of Object.entries(LS.get('kw.names',{})||{}))if(Object.hasOwn(profiles,k)&&typeof n==='string'&&n.trim())profiles[k]=n.trim().slice(0,32);
for(const k of LS.get('kw.gone',[])||[])if(Object.keys(profiles).length>1)delete profiles[k];
function createListener(input,where){
 const n=input.value.normalize('NFC').replace(/[\x00-\x1f\x7f]/g,'').trim().replace(/\s+/g,' ');
 if(!n||n.length>32||importing){input.focus();return}
 const storeNames=Object.fromEntries(userEntries());
 const all={...profiles,...storeNames};
 let id=Object.keys(all).find(k=>all[k].toLowerCase()===n.toLowerCase());
 if(!id){
  id='u'+[...crypto.getRandomValues(new Uint8Array(8))].map(b=>b.toString(16).padStart(2,'0')).join('');
  storeNames[id]=n;
  try{localStorage.setItem('kw.listeners',JSON.stringify(storeNames))}catch{toast(tr('No space to save your name.','Sin espacio para guardar el nombre.'));return}
 }
 Object.assign(profiles,storeNames);
 input.value='';useProfile(id);$('musicMenu').open=false;
 if(where==='settings')selectView('music');
 toast(tr('Listening as ','Perfil activo · ')+profileName());
}
function addProfileTools(){
 for(const [node,where] of [[$('profileCard'),'settings'],[$('musicMenu').querySelector('.options'),'music']]){
  const f=document.createElement('form');f.className='addListener';
  f.innerHTML='<input type="text" autocomplete="off" maxlength="32" required><button type="submit"></button>';
  node.querySelector('.people').after(f);
  f.onsubmit=e=>{e.preventDefault();createListener(f.querySelector('input'),where)};
 }
}

if (!Object.hasOwn(profiles, plist)) plist = Object.keys(profiles)[0];
const apiRoot = 'https://api.github.com/repos/plw2026/herradura-fishing';
const catalogKey = 'ff.songIndex.v1';
const baseMusic=[{"file":"99 Problems — JAY-Z [6uikJTnmtgw].mp3","name":"99 Problems — JAY-Z [6uikJTnmtgw]","size":6176644,"sha":"da83f6ef21a8512153cb11aba6d9a8fa890dc14a"},{"file":"A BAILAR — Miguel Gomez & MV Moore [fEhZdMxVT3g].mp3","name":"A BAILAR — Miguel Gomez & MV Moore [fEhZdMxVT3g]","size":4093954,"sha":"728f12fe3db2508bad481c4ddb2d1793e5d92b3d"},{"file":"AMISTA — BLESSD (REMIX IA) — Kristrak [i4t7jVDIWnE].mp3","name":"AMISTA — BLESSD (REMIX IA) — Kristrak [i4t7jVDIWnE]","size":5203009,"sha":"07798fed4a92ab81bb3f709f43d0215d8aee51bb"},{"file":"AMISTA — Blessd & Ovy On The Drums [z2XuBkOOhhw].mp3","name":"AMISTA — Blessd & Ovy On The Drums [z2XuBkOOhhw]","size":4270751,"sha":"4364223dbc31b0a5e9895afb1797bdba7a1a2d91"},{"file":"Another Love (Tiësto Remix) — Tiësto & Tom Odell [f3onSYwTsq4].mp3","name":"Another Love (Tiësto Remix) — Tiësto & Tom Odell [f3onSYwTsq4]","size":4450682,"sha":"55cc89baeeadd70a3f48b8b066212ae956e53a3d"},{"file":"BRRR — Anuel AA [4gttn-m_Yqg].mp3","name":"BRRR — Anuel AA [4gttn-m_Yqg]","size":5181066,"sha":"b11402ebbf7d20731e8f38fc6524c40df4ef4bce"},{"file":"Bad Boyz (feat. Barrington Levy) — Shyne [lmFPTqexVzE].mp3","name":"Bad Boyz (feat. Barrington Levy) — Shyne [lmFPTqexVzE]","size":5495162,"sha":"2c09a52da9a3b3345eddbcea96e725f97980ff09"},{"file":"Billete Grande — Fuerza Regida [B-FxjQjK5hA].mp3","name":"Billete Grande — Fuerza Regida [B-FxjQjK5hA]","size":3939727,"sha":"cd95c7e0485cf9e7d09dbb5c01a39ee47f0e7c22"},{"file":"Bogota Sonidito (Guaratech) — Mayestik SBMUSIC [_si7EYXK3NY].mp3","name":"Bogota Sonidito (Guaratech) — Mayestik SBMUSIC [_si7EYXK3NY]","size":3889572,"sha":"205ef2487ddfc2439a70ec9a1d2650da982755ce"},{"file":"Bookshelf — Beenie Man [jV3Lgw59xx8].mp3","name":"Bookshelf — Beenie Man [jV3Lgw59xx8]","size":4562277,"sha":"fedf50de1a0a57fe4c3ee6648ec9f24d511c2f59"},{"file":"Borro Cassette — Maluma [Xk0wdDTTPA0].mp3","name":"Borro Cassette — Maluma [Xk0wdDTTPA0]","size":5947185,"sha":"9d07f6ff491585729e919eea945c3e782c420955"},{"file":"Burlao — Bryant Myers [sjqEJEUX0So].mp3","name":"Burlao — Bryant Myers [sjqEJEUX0So]","size":4459459,"sha":"b978689e320bef3b26360722c186e026fb731d11"},{"file":"CAR AUDIO 2021 — Veneno de Serpiente — DJ Tito Pizarro [7UI1MZ7WG78].mp3","name":"CAR AUDIO 2021 — Veneno de Serpiente — DJ Tito Pizarro [7UI1MZ7WG78]","size":4369180,"sha":"9250ff421104b029f3eb0b1c44fc5095ebb3d977"},{"file":"Cabron Yo Puedo — Grupo Origen [xdDC24i8igg].mp3","name":"Cabron Yo Puedo — Grupo Origen [xdDC24i8igg]","size":4703338,"sha":"0c139a5e12de8f403f6820b86cb5df1156759daa"},{"file":"Cabrón y Vago (En Vivo) — El Fantasma & Los Dos Carnales [lk7hTtOWFPo].mp3","name":"Cabrón y Vago (En Vivo) — El Fantasma & Los Dos Carnales [lk7hTtOWFPo]","size":3041324,"sha":"e5aacb01a85e14dd268e116a6115ef341fa96c1e"},{"file":"Drift — Teejay [Xj0BjCfMwTw].mp3","name":"Drift — Teejay [Xj0BjCfMwTw]","size":3918411,"sha":"b945f09ddda733bb04f708953f515c78b2682e0c"},{"file":"Déjala Que Vuelva — Piso 21 & Manuel Turizo [EIqw-bnCu9Y].mp3","name":"Déjala Que Vuelva — Piso 21 & Manuel Turizo [EIqw-bnCu9Y]","size":5284511,"sha":"bcc8472890396750d3110ee59bc73cde63871148"},{"file":"El Bélico — El Fantasma [OkM6pGRaz8c].mp3","name":"El Bélico — El Fantasma [OkM6pGRaz8c]","size":3021262,"sha":"1f6bfe2c81c2cb3cb74d0041cce90a208a3f3f53"},{"file":"El Circo — El Fantasma [PuLKCxnWF8w].mp3","name":"El Circo — El Fantasma [PuLKCxnWF8w]","size":4021229,"sha":"901bf337197e850b2a23eac15b5630bb85ba579b"},{"file":"El Envidioso — Los Dos Carnales [QUv_VdNLrfU].mp3","name":"El Envidioso — Los Dos Carnales [QUv_VdNLrfU]","size":4916497,"sha":"16c0eb78a5f0c03de8a2311656c87ceb152d25f8"},{"file":"El Mayor De Los Ranas (Version VV) — Victor Valverde [oOl5vy6KiAs].mp3","name":"El Mayor De Los Ranas (Version VV) — Victor Valverde [oOl5vy6KiAs]","size":4423097,"sha":"62fe5c675518086ee93223d3b67e7dda6d34b89d"},{"file":"El Mayor de los Ranas (En Vivo) — Grupo Marca Registrada & Victor Valverde [Eu1nHThYu5w].mp3","name":"El Mayor de los Ranas (En Vivo) — Grupo Marca Registrada & Victor Valverde [Eu1nHThYu5w]","size":4178591,"sha":"d85a2d6f9e5058dbc8f298603ee52b4d99894be9"},{"file":"El Mejor — Chayín Rubio [11GoRwmmnyE].mp3","name":"El Mejor — Chayín Rubio [11GoRwmmnyE]","size":5085144,"sha":"8a726f152fc23ad5b7f4a7c5cc0c8ba8f2e1a2be"},{"file":"Ellos Saben — FREE CDOBLETA [ZHV6sfXXYdE].mp3","name":"Ellos Saben — FREE CDOBLETA [ZHV6sfXXYdE]","size":3004334,"sha":"435cc20736e2b6ff72294026828025f131c168c7"},{"file":"Frecuencia — Los Dareyes De La Sierra [-_cCsQjTSyM].mp3","name":"Frecuencia — Los Dareyes De La Sierra [-_cCsQjTSyM]","size":4571681,"sha":"379aa3ff55b6efa6dd416b1c345116c7c0c20b7b"},{"file":"God’s Plan — Drake (Album Audio) [FrsOnNxIrg8].mp3","name":"God’s Plan — Drake (Album Audio) [FrsOnNxIrg8]","size":4776690,"sha":"bd3ceaf86aa436e010354b30e2edcf53927e1342"},{"file":"God’s Plan — Drake (Official Video) [xpVfcZ0ZcFM].mp3","name":"God’s Plan — Drake (Official Video) [xpVfcZ0ZcFM]","size":8567789,"sha":"f46ce85661140c1d82796625426f2d76d03b49e5"},{"file":"Good Times — Styles P [dhVmXaUz5z0].mp3","name":"Good Times — Styles P [dhVmXaUz5z0]","size":5077621,"sha":"2a18627b077aa3b9140f84d88107e0e89846c277"},{"file":"Gucci Gang — Lil Pump [9alXo1OXTec].mp3","name":"Gucci Gang — Lil Pump [9alXo1OXTec]","size":2979884,"sha":"59f0e0ce1f386165042615ce5690a4a5faff40c1"},{"file":"HADES 66 - MILWAUKEE 2 ( OFFICIAL VIDEO ).mp3","name":"HADES 66 - MILWAUKEE 2 ( OFFICIAL VIDEO )","size":3497828,"sha":"a9049e3f7abcd9be4ea1f74dc4f282df748fad80"},{"file":"Happy Monday (W Sound 10) — Hades66, W Sound & Ovy On The Drums [LY0oG3LJ5zU].mp3","name":"Happy Monday (W Sound 10) — Hades66, W Sound & Ovy On The Drums [LY0oG3LJ5zU]","size":4465729,"sha":"01872f1995ffa6b853e6800d42af6c1ef6f50d8c"},{"file":"Hate It Or Love It (feat. 50 Cent) — The Game [B_1moEBS4TE].mp3","name":"Hate It Or Love It (feat. 50 Cent) — The Game [B_1moEBS4TE]","size":4955368,"sha":"cf1e205031944093d1730b722023795564bcb569"},{"file":"Hot N gga — Bobby Shmurda [vJwKKKd2ZYE].mp3","name":"Hot N gga — Bobby Shmurda [vJwKKKd2ZYE]","size":4762271,"sha":"1948c991291890da6202dcb869d33f9ac82dd3eb"},{"file":"How We Do (feat. 50 Cent) — The Game [TaQwW5eQZeY].mp3","name":"How We Do (feat. 50 Cent) — The Game [TaQwW5eQZeY]","size":5654404,"sha":"4b9d53728446c06ecb26d771acf35f16dc22dfeb"},{"file":"In My Mind — Dynoro & Gigi D’Agostino [q0pdLCQy8l8].mp3","name":"In My Mind — Dynoro & Gigi D’Agostino [q0pdLCQy8l8]","size":4468863,"sha":"c1ddce7d725fc92aa88df7358f9adb3fe161c392"},{"file":"Instagram — Blessd [tNQIziAWwGA].mp3","name":"Instagram — Blessd [tNQIziAWwGA]","size":3889572,"sha":"aefb0d9792783ce1577d4061f0517b5304449915"},{"file":"Int’l Players Anthem (I Choose You) (feat. Outkast) — UGK [yetGML1gWow].mp3","name":"Int’l Players Anthem (I Choose You) (feat. Outkast) — UGK [yetGML1gWow]","size":6218649,"sha":"99cbafb5abb7d395735973b2687979fcb6bd1eaa"},{"file":"Knuck If You Buck (feat. Lil’ Scrappy) — Crime Mob [8PK-zz8KNcg].mp3","name":"Knuck If You Buck (feat. Lil’ Scrappy) — Crime Mob [8PK-zz8KNcg]","size":4924648,"sha":"b4cdc6315adb7a1b2a88ec57eea34e5ee5b95062"},{"file":"Lejanía — Ryan Castro & Blessd [HCeFR_QvSbk].mp3","name":"Lejanía — Ryan Castro & Blessd [HCeFR_QvSbk]","size":5625565,"sha":"6c3f14f3d63df6f70ed0bc05c41776a558bc7525"},{"file":"Like A Pimp (feat. Lil’ Flip) — David Banner [xgxRrFUgeDY].mp3","name":"Like A Pimp (feat. Lil’ Flip) — David Banner [xgxRrFUgeDY]","size":6114577,"sha":"9972918da60f39f11377729c54e08c2d848af945"},{"file":"MATCHA — Los Dareyes De La Sierra [cU6UdB0y9n4].mp3","name":"MATCHA — Los Dareyes De La Sierra [cU6UdB0y9n4]","size":3918411,"sha":"214678a24e8660b7e90c2dcdd05f6f594797359d"},{"file":"Me Metí En El Ruedo — Luis R Conriquez [4yFWnwL2p94].mp3","name":"Me Metí En El Ruedo — Luis R Conriquez [4yFWnwL2p94]","size":4198026,"sha":"e33ad8529c6ff40e46834900c7e8a454e26b7f52"},{"file":"Mean Mug (feat. La Chat) — Three 6 Mafia [xm8WBV6mn6o].mp3","name":"Mean Mug (feat. La Chat) — Three 6 Mafia [xm8WBV6mn6o]","size":6987903,"sha":"19e7da89034b6e442383e0f525370b9b919dd4e6"},{"file":"Megvtron — YOVNGCHIMI [EybLkAWMjkA].mp3","name":"Megvtron — YOVNGCHIMI [EybLkAWMjkA]","size":4114643,"sha":"a2d805d5ff935cc3eda565b79036c2669f54065c"},{"file":"Mírame — Blessd & Ovy On The Drums [EiJwi8ttzrM].mp3","name":"Mírame — Blessd & Ovy On The Drums [EiJwi8ttzrM]","size":3780484,"sha":"10c3ae0cf94841f683a2e6421135d038d3097415"},{"file":"No Diggity (Official Music Video) — Blackstreet, Dr. Dre & Queen Pen [3KL9mRus19o].mp3","name":"No Diggity (Official Music Video) — Blackstreet, Dr. Dre & Queen Pen [3KL9mRus19o]","size":6494502,"sha":"66fb65e47c70653b2ccd6938d29ab03ec1c3b53a"},{"file":"No Fue Suerte, Fue Dios — Cristian Robles [glqkQynuP3Q].mp3","name":"No Fue Suerte, Fue Dios — Cristian Robles [glqkQynuP3Q]","size":4551619,"sha":"6e3e924b1d963cb6d77b06cc647bb8dcb8e5c8ee"},{"file":"No Limit REMIX — G-Eazy, A$AP Rocky, French Montana, Juicy J & Belly [bufrJ7sYGPo].mp3","name":"No Limit REMIX — G-Eazy, A$AP Rocky, French Montana, Juicy J & Belly [bufrJ7sYGPo]","size":6676315,"sha":"65af9220f869e43bd6b48dee18bfbd68df01c98d"},{"file":"Otro Trago — Sech & Darell [t_qn-f7XfJo].mp3","name":"Otro Trago — Sech & Darell [t_qn-f7XfJo]","size":5534032,"sha":"2835bf5c2b16799acd6b91c1215f6fc63d2d04aa"},{"file":"PRC — Peso Pluma & Natanael Cano [kJflWOiAc6I].mp3","name":"PRC — Peso Pluma & Natanael Cano [kJflWOiAc6I]","size":4434382,"sha":"535cea3f97920f94e1f1022866057670c9cf7e6f"},{"file":"Pa Tripea — Lil Naay & Huan62 [Vc1mCMHtjFM].mp3","name":"Pa Tripea — Lil Naay & Huan62 [Vc1mCMHtjFM]","size":3209970,"sha":"b82d6336484b4c37887203147ce171e6710e7f05"},{"file":"Panda — Desiigner [4NJlUribp3c].mp3","name":"Panda — Desiigner [4NJlUribp3c]","size":5942796,"sha":"1ee4e3ba54b0d2d873590940fa474089e4e86ce9"},{"file":"Quien TV — Blessd [cuKSZMWJh58].mp3","name":"Quien TV — Blessd [cuKSZMWJh58]","size":3751018,"sha":"007f67cb7310aef0aaca5696017e4ec52d34b382"},{"file":"Relación (Remix) — Sech, Daddy Yankee, J Balvin, Rosalía & Farruko [XseIJg8Vyj0].mp3","name":"Relación (Remix) — Sech, Daddy Yankee, J Balvin, Rosalía & Farruko [XseIJg8Vyj0]","size":6001729,"sha":"4797125313e65248c8a5b04967a781e0f391b876"},{"file":"Relación — Sech [c6D8v6DhKc4].mp3","name":"Relación — Sech [c6D8v6DhKc4]","size":4502718,"sha":"48cc9f20a46b8dcafc726ab7e0874f695d11710e"},{"file":"SUPERSTAR — Blessd & Los Money Makers [RH0W1kcijZk].mp3","name":"SUPERSTAR — Blessd & Los Money Makers [RH0W1kcijZk]","size":4673872,"sha":"54392015e50653c3a34e087c292422d661b43c81"},{"file":"So Fresh, So Clean — Outkast [p0SNRDRSOLI].mp3","name":"So Fresh, So Clean — Outkast [p0SNRDRSOLI]","size":5762238,"sha":"35622f459b61555c8e933e7cce1fbde77eddbbc0"},{"file":"Soy Buen Amigo — El Fantasma [8tN0v4f1f4A].mp3","name":"Soy Buen Amigo — El Fantasma [8tN0v4f1f4A]","size":3806189,"sha":"e01045ed832824a52e6021dd3360b7514a45ecdc"},{"file":"Still Tippin’ (feat. Paul Wall & Slim Thug) — Mike Jones [iLsLQeXyrhw].mp3","name":"Still Tippin’ (feat. Paul Wall & Slim Thug) — Mike Jones [iLsLQeXyrhw]","size":6507041,"sha":"9cf9dfc4909d8217bbaf18674f63e969cf0fdf33"},{"file":"Sígueme (Remix) — Feid & Sech [LTFAscJHmVY].mp3","name":"Sígueme (Remix) — Feid & Sech [LTFAscJHmVY]","size":4845026,"sha":"b21f53c9ba92bbb83c8407fb8bbb610c400531e9"},{"file":"Te Boté (Remix) — Nio García, Casper Mágico, Bad Bunny, Darell, Ozuna & Nicky Jam [9jI-z9QN6g8].mp3","name":"Te Boté (Remix) — Nio García, Casper Mágico, Bad Bunny, Darell, Ozuna & Nicky Jam [9jI-z9QN6g8]","size":10141405,"sha":"b86e23328463215be6ac68fd5d4724a76df8acb3"},{"file":"The Way I Am — Eminem [82lB-gI-uuQ].mp3","name":"The Way I Am — Eminem [82lB-gI-uuQ]","size":6971603,"sha":"4e2d71f70e5d98ac7b76bc97d52265cc3fc10e1a"},{"file":"The Way You Move (Official HD Video) — Outkast & Sleepy Brown [xI5NQ-0Ubfs].mp3","name":"The Way You Move (Official HD Video) — Outkast & Sleepy Brown [xI5NQ-0Ubfs]","size":6962826,"sha":"7db608b1fb3c15c0ecbd9fd99c4f6566da7e75da"},{"file":"Todo Lo Fue — Lenin Ramirez [tdS3ijuqxW4].mp3","name":"Todo Lo Fue — Lenin Ramirez [tdS3ijuqxW4]","size":4611178,"sha":"ebe591efcd115be238804ba293374b3d978d5e22"},{"file":"Top Shotter — DMX, Sean Paul & Mr. Vegas [fqCq-M9ML1g].mp3","name":"Top Shotter — DMX, Sean Paul & Mr. Vegas [fqCq-M9ML1g]","size":4870104,"sha":"e96d665460e82f2aa414b194aed7780ced3a725e"},{"file":"Tu sin Mi — Dread Mar, Canserbero (Remix of Alberto Pzk) [pO0Jq3FDvFg].mp3","name":"Tu sin Mi — Dread Mar, Canserbero (Remix of Alberto Pzk) [pO0Jq3FDvFg]","size":5720233,"sha":"0f7be613d3629cdc20a0d0e9a6cee73885429b8c"},{"file":"UN ERROR — Esteban Rojas & The Essence [R93LZVPCHWA].mp3","name":"UN ERROR — Esteban Rojas & The Essence [R93LZVPCHWA]","size":2673937,"sha":"748a4ed5a892f6117ef6efae596e3c1aa630f670"},{"file":"VVS Switch (Verso Hades) — AceOnTheBeat [RJ1TvIa4O-A].mp3","name":"VVS Switch (Verso Hades) — AceOnTheBeat [RJ1TvIa4O-A]","size":2937879,"sha":"cc0b601e529c0d1038968a1be8b7d1cf8b0b9c8f"},{"file":"Vida Ventajosa — Los Dos Carnales [1wOmhG-N3Kg].mp3","name":"Vida Ventajosa — Los Dos Carnales [1wOmhG-N3Kg]","size":3763557,"sha":"595f4871b797627d7605483f0b1ca5f932fe8e6e"},{"file":"We Ain’t Scared Ho — Project Pat [JaoGWLgmNAQ].mp3","name":"We Ain’t Scared Ho — Project Pat [JaoGWLgmNAQ]","size":6129624,"sha":"3f687e783ecfef66a2b083dede382d26a3a7b447"},{"file":"We Can Get Gangsta — Project Pat [7UzwtVPSN_s].mp3","name":"We Can Get Gangsta — Project Pat [7UzwtVPSN_s]","size":5794212,"sha":"314d9c9344474d36d0bb9d2a2de3597970f8be49"},{"file":"Whatever You Like — T.I [nQJACVmankY].mp3","name":"Whatever You Like — T.I [nQJACVmankY]","size":6178525,"sha":"5a05d8f9cfd2b5a2f7ec3790c364b26c1bb42bc8"},{"file":"What’s Your Fantasy (feat. Shawnna) — Ludacris [RjJHa4Sbx1c].mp3","name":"What’s Your Fantasy (feat. Shawnna) — Ludacris [RjJHa4Sbx1c]","size":6623652,"sha":"7a0ce57ebceac85dbda5901cf02c612be4f45780"},{"file":"YOGURCITO — Blessd [do8wJXpm__I].mp3","name":"YOGURCITO — Blessd [do8wJXpm__I]","size":4406169,"sha":"dd684b70a4515586a1f702f46953ef69349b9beb"},{"file":"no tiene sentido — Beéle [4euOs3qqcmE].mp3","name":"no tiene sentido — Beéle [4euOs3qqcmE]","size":3794277,"sha":"a6bad041c891c8cf6db1c8b5ed0d26ab454cbfd9"},{"file":"rockstar (feat. 21 Savage) — Post Malone [4GFAZBKZVJY].mp3","name":"rockstar (feat. 21 Savage) — Post Malone [4GFAZBKZVJY]","size":5233729,"sha":"96b46853170eb1edb0a41ce44017d32907b7e9e0"}];
const installedMusic=[...baseMusic,...(KikeWorld.published?.()||[])];
let shared = LS.get(catalogKey,installedMusic);
if(!Array.isArray(shared)||shared.length<installedMusic.length)shared=installedMusic;
let catalogRequest = null, catalogOK = false, catalogAt = 0, shBusy = false;
let deviceSongs = [];
const profileName = () => profiles[plist];
function shMatch(r, s) {
  if (!r || !r.blob || !r.blob.size || (s.size && r.blob.size !== s.size)) return false;
  return r.sharedFile ? r.sharedFile === s.file && (!s.sha || r.sharedSHA === s.sha) : r.name === s.name;
}
function sharedRecord(s, all = deviceSongs) {
  return all.find(r => (r.list === 'device' || r.sharedFile || /^w\d/.test(r.id)) && shMatch(r,s));
}
function visibleSongs(records) {
  const personal = records.filter(r => r.list === plist && !r.sharedFile && !/^w\d/.test(r.id));
  const common = new Map();
  for (const r of records) {
    if (!(r.list === 'device' || r.sharedFile || /^w\d/.test(r.id)) || !r.blob || !r.blob.size) continue;
    const key = r.sharedFile || (shared.find(s => shMatch(r,s)) || {}).file || r.name+'.mp3';
    if (!common.has(key) || r.list === 'device') common.set(key,r);
  }
  const byName=new Set([...common.values()].map(t=>t.size+'|'+t.name.normalize('NFC')));
  return [...common.values(),...personal.filter(r=>!byName.has(r.size+'|'+r.name.normalize('NFC')))].sort((a,b)=>a.at-b.at);
}
const isSharedTrack = r=>r.list==='device'||!!r.sharedFile||/^w\d/.test(r.id);
function musicSummary() {
  const n = shared.filter(s=>sharedRecord(s)).length;
  return n+'/'+shared.length+' '+tr('saved','guardadas');
}
/* The playlist lives in the offline app. Its video links never count as saved audio. */
const boatTracks=[["MILWAUKEE 2 — Hades66","d2WoY1f3ej4"],["UN ERROR — Esteban Rojas & The Essence","R93LZVPCHWA"],["BRRR — Anuel AA","4gttn-m_Yqg"],["SUPERSTAR — Blessd & Los Money Makers","RH0W1kcijZk"],["Megvtron — YOVNGCHIMI","EybLkAWMjkA"],["El Bélico — El Fantasma","OkM6pGRaz8c"],["El Circo — El Fantasma","PuLKCxnWF8w"],["Cabrón y Vago (En Vivo) — El Fantasma & Los Dos Carnales","lk7hTtOWFPo"],["Drift — Teejay","Xj0BjCfMwTw"],["Soy Buen Amigo — El Fantasma","8tN0v4f1f4A"],["El Envidioso — Los Dos Carnales","QUv_VdNLrfU"],["Vida Ventajosa — Los Dos Carnales","1wOmhG-N3Kg"],["PRC — Peso Pluma & Natanael Cano","kJflWOiAc6I"],["A BAILAR — Miguel Gomez & MV Moore","fEhZdMxVT3g"],["Bogota Sonidito (Guaratech) — Mayestik / SBMUSIC","_si7EYXK3NY"],["No Fue Suerte, Fue Dios — Cristian Robles","glqkQynuP3Q"],["Top Shotter — DMX, Sean Paul & Mr. Vegas","fqCq-M9ML1g"],["We Can Get Gangsta — Project Pat","7UzwtVPSN_s"],["We Ain’t Scared Ho — Project Pat","JaoGWLgmNAQ"],["Mean Mug (feat. La Chat) — Three 6 Mafia","xm8WBV6mn6o"],["CAR AUDIO 2021 — Veneno de Serpiente — DJ Tito Pizarro","7UI1MZ7WG78"],["Another Love (Tiësto Remix) — Tiësto & Tom Odell","f3onSYwTsq4"],["In My Mind — Dynoro & Gigi D’Agostino","q0pdLCQy8l8"],["Instagram — Blessd","tNQIziAWwGA"],["Tu sin Mi — Dread Mar, Canserbero (Remix of Alberto Pzk)","pO0Jq3FDvFg"],["El Mayor De Los Ranas (Version VV) — Victor Valverde","oOl5vy6KiAs"],["El Mayor de los Ranas (En Vivo) — Grupo Marca Registrada & Victor Valverde","Eu1nHThYu5w"],["El Mejor — Chayín Rubio","11GoRwmmnyE"],["Frecuencia — Los Dareyes De La Sierra","-_cCsQjTSyM"],["Me Metí En El Ruedo — Luis R Conriquez","4yFWnwL2p94"],["Sígueme (Remix) — Feid & Sech","LTFAscJHmVY"],["Otro Trago — Sech & Darell","t_qn-f7XfJo"],["Relación (Remix) — Sech, Daddy Yankee, J Balvin, Rosalía & Farruko","XseIJg8Vyj0"],["Relación — Sech","c6D8v6DhKc4"],["AMISTA — BLESSD (REMIX IA) — Kristrak","i4t7jVDIWnE"],["Déjala Que Vuelva — Piso 21 & Manuel Turizo","EIqw-bnCu9Y"],["Burlao — Bryant Myers","sjqEJEUX0So"],["Borro Cassette — Maluma","Xk0wdDTTPA0"],["AMISTA — Blessd & Ovy On The Drums","z2XuBkOOhhw"],["Lejanía — Ryan Castro & Blessd","HCeFR_QvSbk"],["Like A Pimp (feat. Lil’ Flip) — David Banner","xgxRrFUgeDY"],["The Way I Am — Eminem","82lB-gI-uuQ"],["No Diggity (Official Music Video) — Blackstreet, Dr. Dre & Queen Pen","3KL9mRus19o"],["no tiene sentido — Beéle","4euOs3qqcmE"],["YOGURCITO — Blessd","do8wJXpm__I"],["Quien TV — Blessd","cuKSZMWJh58"],["Mírame — Blessd & Ovy On The Drums","EiJwi8ttzrM"],["Hustlin’ — Rick Ross","ew9o4gRbHWo"],["How We Do (feat. 50 Cent) — The Game","TaQwW5eQZeY"],["Whatever You Like — T.I.","nQJACVmankY"],["Back That Azz Up — Juvenile, Lil Wayne & Mannie Fresh","FYqmQPklI_0"],["Hate It Or Love It (feat. 50 Cent) — The Game","B_1moEBS4TE"],["God’s Plan — Drake (Official Video)","xpVfcZ0ZcFM"],["God’s Plan — Drake (Album Audio)","FrsOnNxIrg8"],["Panda — Desiigner","4NJlUribp3c"],["Got Money (feat. T-Pain) — Lil Wayne","FDjo3o-Dljk"],["99 Problems — JAY-Z","6uikJTnmtgw"],["The Way You Move (Official HD Video) — Outkast & Sleepy Brown","xI5NQ-0Ubfs"],["Knuck If You Buck (feat. Lil’ Scrappy) — Crime Mob","8PK-zz8KNcg"],["What’s Your Fantasy (feat. Shawnna) — Ludacris","RjJHa4Sbx1c"],["Good Times — Styles P","dhVmXaUz5z0"],["So Fresh, So Clean — Outkast","p0SNRDRSOLI"],["Day ’N’ Nite (Nightmare) — Kid Cudi","E_CVcXtCjnU"],["Still Tippin’ (feat. Paul Wall & Slim Thug) — Mike Jones","iLsLQeXyrhw"],["Int’l Players Anthem (I Choose You) (feat. Outkast) — UGK","yetGML1gWow"],["MATCHA — Los Dareyes De La Sierra","cU6UdB0y9n4"],["Todo Lo Fue — Lenin Ramirez","tdS3ijuqxW4"],["Ellos Saben — FREE CDOBLETA","ZHV6sfXXYdE"],["Happy Monday (W Sound 10) — Hades66, W Sound & Ovy On The Drums","LY0oG3LJ5zU"],["VVS Switch (Verso Hades) — AceOnTheBeat","RJ1TvIa4O-A"],["Pa Tripea — Lil Naay & Huan62","Vc1mCMHtjFM"],["Hot N*gga — Bobby Shmurda","vJwKKKd2ZYE"],["Gucci Gang — Lil Pump","9alXo1OXTec"],["Billete Grande — Fuerza Regida","B-FxjQjK5hA"],["Cabron Yo Puedo — Grupo Origen","xdDC24i8igg"],["Bad Boyz (feat. Barrington Levy) — Shyne","lmFPTqexVzE"],["Bookshelf — Beenie Man","jV3Lgw59xx8"],["No Limit REMIX — G-Eazy, A$AP Rocky, French Montana, Juicy J & Belly","bufrJ7sYGPo"],["Te Boté (Remix) — Nio García, Casper Mágico, Bad Bunny, Darell, Ozuna & Nicky Jam","9jI-z9QN6g8"],["rockstar (feat. 21 Savage) — Post Malone","4GFAZBKZVJY"],["Neva Eva — Trillville","nb5Q3cmxbAM"],["Ms. Fat Booty — Mos Def","aZvjiLbDQq8"],["LOS DIABLOS — Anuel AA, Cosculluela & Chris Jedi","j9zK2cWrDKE"]].map(([label,video],i)=>{
  const parts=label.split(' — '),artist=parts.pop(),title=parts.join(' — ');
  return {label,title,artist,video,order:i+1};
});
const titleKey=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  .replace(/(?:official|oficial)\s*(?:music\s*)?(?:video|audio)|video\s*(?:oficial|official)|visualizer|lyrics?/g,' ')
  .replace(/[^a-z0-9]+/g,'');
const trackKeys=new Map();
for(const t of boatTracks){
  for (const title of [t.label,t.title,t.artist+' '+t.title]){
    const k=titleKey(title);
    if(!k)continue;
    if(!trackKeys.has(k))trackKeys.set(k,t.video);
    else if(trackKeys.get(k)!==t.video)trackKeys.set(k,null);
  }
}
const fileTrack=s=>{
  const name=s.name||'';
  const ref=boatTracks.find(t=>name.includes(t.video));
  if(ref)return ref.video;
  const cleaned=name.replace(/^\s*\d{1,3}[.)]\s+/,'');
  const k=titleKey(cleaned);
  if(k==='hades66milwaukee2'||k==='milwaukee2hades66')return boatTracks[0].video;
  if(k.includes('losdiablos')&&k.includes('anuelaa'))return boatTracks[82].video;
  return trackKeys.get(k)||null;
};
let filterMode='all',searchFor='',libraryWarning='',genreChoice='all';
const starList=()=>{
 const v=LS.get('ff.favorites.'+plist,[]);
 return new Set(Array.isArray(v)?v:[]);
};
function filteredTracks(){
 const q=titleKey(searchFor),stars=starList();
 return tracksNow().filter(r=>{
  if(genreChoice!=='all'&&String(genreId(r.track))!==genreChoice)return false;
  if(filterMode==='saved'&&!r.song||filterMode==='online'&&r.song||filterMode==='stars'&&!stars.has(r.key))return false;
  return !q||titleKey(r.track.label).includes(q)||String(r.track.order)===q;
 });
}
function activeQueue(item){
 const all=filteredTracks(),available=all.filter(r=>r.song||!OFF()&&(r.remote||r.sc||r.track.video));
 if(item&&!available.some(r=>r.key===item.key))return [item];
 // Keep MP3 playback continuous. A video-only entry opens only when chosen.
 const list=available.filter(r=>r.song||r.remote||r.sc||r.key===item?.key);
 return list.length?list:available;
}
function markFavorite(){
 const t=selected||firstAvailable();if(!t)return;
 const stars=starList();if(stars.has(t.key))stars.delete(t.key);else stars.add(t.key);
 LS.set('ff.favorites.'+plist,[...stars]);renderSongs();
}
function miniControls(){
 const mini=newEl('div','miniControls');
 mini.innerHTML='<button id="miniTitle"></button><button id="miniPrev"></button><button id="miniPlay"></button><button id="miniNext"></button>';
 document.querySelector('#app>header').prepend(mini);
 $('miniTitle').onclick=()=>window.KWNow?KWNow.open():selectView('music');
 $('miniPlay').onclick=togglePlay;$('miniPrev').onclick=()=>step(-1);$('miniNext').onclick=()=>step(1);
 $('favoriteSong').onclick=()=>KWApp.like();
}
function updateMini(){
 const mini=$('miniControls');if(!mini)return;
 mini.hidden=musicView.classList.contains('show')||!selected||source!=='file';
 if(mini.hidden)return;
 $('miniTitle').textContent=selected.track.title;
 $('miniTitle').title=selected.track.label;
 buttonIcon('miniPlay',started?'pause':'play',started?tr('Pause','Pausa'):tr('Play','Reproducir'));
 buttonIcon('miniPrev','prev',tr('Previous song','Anterior'));
 buttonIcon('miniNext','next',tr('Next song','Siguiente'));
}
const taggedTrack=name=>name?.match(/\[([\w-]{11})\]$/)?.[1];
function libraryTrack(s,order){
 const video=taggedTrack(s.name);
 const label=s.name.replace(/\s*\[[\w-]{11}\]$/,'');
 const parts=label.split(' — '),artist=parts.length>1?parts.pop():'';
 return {video,label,title:parts.join(' — '),artist,order};
}
function musicRows(){
 const rows=boatTracks.map(track=>({track,idx:-1}));
 const byVideo=new Map(rows.map(r=>[r.track.video,r]));
 const byName=new Map();
 for(const s of shared){
   let k=taggedTrack(s.name)||fileTrack(s),row=byVideo.get(k);
   if(!row){
     row={track:libraryTrack(s,rows.length+1),idx:-1};
     rows.push(row);if(k)byVideo.set(k,row);
   }
   row.remote=s;byName.set(s.name.normalize('NFC'),row);
 }
 songs.forEach((r,idx)=>{
  const k=taggedTrack(r.name)||fileTrack(r);
  const row=byVideo.get(k)||byName.get(r.name.normalize('NFC'));
  if(row&&row.idx<0){row.idx=idx;return}
  if(row&&sameAudioFile(r,songs[row.idx]))return;
  rows.push({track:libraryTrack(r,rows.length+1),idx});
 });
 const newer=r=>r.remote?.media&&!boatTracks.includes(r.track);
 return [...rows.filter(newer),...rows.filter(r=>!newer(r)&&(r.remote||r.idx>=0)),...rows.filter(r=>!r.remote&&r.idx<0)].map((r,i)=>({...r,track:{...r.track,order:i+1}}));
}
function playlistCounts(){
  const rows=musicRows();
  const saved=rows.filter(r=>r.idx>=0).length,online=rows.filter(r=>r.idx<0&&!r.remote).length;
  return {total:rows.length,saved,online,pending:rows.length-saved-online};
}
function playlistLine(){
  const {total,saved,online,pending}=playlistCounts();
  return saved+'/'+total+tr(' offline',' sin conexión')+
    (online?' · '+online+tr(' need audio',' sin archivo de audio'):'')+
    (pending?' · '+pending+tr(' pending',' pendientes'):'');
}
const ownGenres=LS.get('kw.genres',{})||{},genreId=t=>{const n=ownGenres[t.video||t.label];return Number.isInteger(n)&&KikeWorld.groupNames[n]?n:Number.isInteger(t.scGenre)?t.scGenre:KikeWorld.genre(t);};
const genreName=t=>KikeWorld.label(genreId(t),document.documentElement.lang==='es');
function renderSongs(){
  document.dispatchEvent(new Event('kw:library'));
  if(window.KWTunes){if($('musicUse'))$('musicUse').textContent=playlistLine();playerLabels();return;}
  const list=filteredTracks(),stars=starList();
  const genres=$('genres');
  if(genres){
   const counts=KikeWorld.groupNames.map(()=>0);
   for(const row of musicRows())counts[KikeWorld.genre(row.track)]++;
   const gTitle=tr('All genres','Todos los géneros');
   const genreMarkup='<option value="all">'+gTitle+'</option>'+counts.map((n,i)=>n||genreChoice===String(i)?'<option value="'+i+'">'+KikeWorld.label(i,document.documentElement.lang==='es')+' · '+n+'</option>':'').join('');
   if(genres.dataset.last!==genreMarkup){genres.innerHTML=genreMarkup;genres.dataset.last=genreMarkup;genres.value=genreChoice}
   genres.setAttribute('aria-label',tr('Genre','Género'));
  }
  $('songs').innerHTML=list.map((row,i)=>{
    const {track:t,song,key}=row;
    const active=started&&selected?.key===key;
    const st=song?tr('Offline','Guardada'):OFF()?tr('Missing','Falta audio'):row.remote?tr('Save','Guardar'):'YouTube';
    const ready=!!song||!!(row.remote||t.video)&&!OFF();
    const hue=[186,160,214,292,14,42,198][(t.order||i)%7];
    return '<li class="trackRow'+(active?' playing':'')+'"><button class="rowPlay" data-mix="'+i+'" data-play-key="'+esc(key)+'" aria-label="'+tr('Play ','Reproducir ')+esc(t.label)+'" '+(!ready?'disabled':'')+'>'+
      '<span class="thumb'+(stars.has(key)?' liked':'')+'" aria-hidden="true" style="--h:'+hue+';--sun:'+ (28+(i*13)%45)+'%"></span>'+
      '<span class="t"><b>'+esc(t.title)+'</b><span class="artName">'+esc(t.artist||profileName())+'</span><span class="kwGenre">'+esc(genreName(t))+'</span></span>'+
      '<span class="how '+(song?'saved':'')+'">'+st+' '+(ready?glyph(active?'pause':'play'):'')+'</span></button>'+
      (song&&!isSharedTrack(song)?'<button data-x="'+i+'" aria-label="'+tr('Remove','Quitar')+' '+esc(t.title)+'">×</button>':'')+'</li>';
  }).join('')||'<li class="mute">'+(filterMode==='stars'?tr('Tap the heart on the player to save a favorite.','Toca el corazón en el reproductor para guardar una favorita.'):tr('No matches. Try All or change your search.','Sin coincidencias. Pruebe Todas o cambie la búsqueda.'))+'</li>';
  $('songs').querySelectorAll('[data-mix]').forEach(b=>b.onclick=()=>chooseItem(list[+b.dataset.mix]));
  $('songs').querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{
    const row=list[+b.dataset.x];if(selected?.key===row.key)closeMix();
    await store('readwrite',st=>st.delete(row.song.id));await loadSongs();
  });
  if($('musicUse'))$('musicUse').textContent=playlistLine();
  playerLabels();
}

function updateTrackLabels(){
  const input=$('findTitle');if(!input)return;
  input.placeholder=tr('Search by song or artist','Buscar canción o artista');
  input.setAttribute('aria-label',input.placeholder);
  for(const [key,en,es] of [['all','All','Todas'],['saved','Offline','Sin conexión'],['stars','Favorites','Favoritas'],['online','Not saved','Sin guardar']]){
    const button=$('show_'+key);
    button.textContent=tr(en,es);
    button.setAttribute('aria-pressed',String(filterMode===key));
  }
}
function renderShared(){
  paintTools();
  if(!$('songMissing'))return;
  const {online,pending,saved,total}=playlistCounts();
  playerLabels();
  $('songMissing').textContent=libraryWarning||[
    online?tr('YouTube tracks need internet.','YouTube requiere internet.'):'',
    pending?tr('Keep this screen open while saving.','Mantén la pantalla abierta mientras guardas.'):'',
    !online&&!pending?tr('All audio saved on this device.','Todo el audio está guardado en este dispositivo.'):''
  ].filter(Boolean).join(' ');
  if($('musicUse'))$('musicUse').textContent=playlistLine();
  if($('statMusic')&&!shBusy&&!(dlRunning&&stats.Music?.state==='bad')){
    statusRow('Music',playlistLine(),libraryWarning||pending?'bad':online?'':'good');
  }
  if($('packLibrary')){
    $('packLibrary').textContent=libraryWarning||(online?tr('Offline music is incomplete. Only tracks with saved audio will play at sea.','Falta música. Solo las canciones guardadas se escucharán en el mar.'):'');
    $('seeTracks').textContent=tr('Open Music','Ver música')+' · '+total;
  }
}


async function catalog(){
 const base=baseMusic;
 try{
   const response=await fetchT(apiRoot+'/git/trees/music-library?recursive=1',{cache:'no-store',headers:{Accept:'application/vnd.github+json'}},20000);
   if(!response.ok)throw Error('catalog');
   const result=await response.json();
   if(!Array.isArray(result.tree)||result.truncated)throw Error('incomplete');
   const extra=result.tree.filter(f=>f.type==='blob'&&f.size>0&&/^tracks\/[^/]+\.mp3$/i.test(f.path)&&/^[a-f0-9]{40}$/i.test(f.sha))
     .map(f=>({file:f.path.slice(7),name:f.path.slice(7,-4),size:f.size,sha:f.sha,media:true}));
   const index=new Map([...base,...extra].map(x=>[x.file.normalize('NFC'),x]));
   shared=[...index.values()];
   LS.set(catalogKey,shared);catalogAt=Date.now();catalogOK=true;return true;
 }catch{
   catalogOK=false;
   if(!shared?.length)shared=installedMusic;
   return false;
 }
}
function loadShared(force=false) {
  if(OFF()){renderShared();return Promise.resolve(false);}
  if(catalogRequest)return catalogRequest;
  if(!force && catalogOK && Date.now()-catalogAt<60000)return Promise.resolve(true);
  catalogRequest=catalog().finally(()=>{catalogRequest=null;renderShared();renderSongs();});
  return catalogRequest;
}
let activeAudioSync;
function syncAllSongs(report,automatic=false){
  if(!activeAudioSync)activeAudioSync=doAudioSync(report,automatic).finally(()=>{activeAudioSync=null;});
  return activeAudioSync;
}
function movieBusy() {
  return !!window.KWMovies?.film || !!document.getElementById('v-movies')?.classList.contains('show');
}
async function doAudioSync(report,automatic) {
  shBusy=true;paintTools();
  try {
    const fresh=await loadShared(Date.now()-catalogAt>15000);
    const records=((await store('readonly',s=>s.getAll()))||[]).map(readableTrack);
    let bad=0, ok=0;
    for (const s of shared) {
      if (stopSync || (automatic && movieBusy())) break;
      if(sharedRecord(s,records)){ok++;continue;}
      report((ok+bad+1)+'/'+shared.length+' · '+s.name.replace(/\s*\[[\w-]{11}\]$/,''));
      try {
        const rec=await cacheOne(s);
        records.push(rec);ok++;
        if(!sharedRecord(s))deviceSongs.push(rec);songs=visibleSongs(deviceSongs);paintTools();if(ok%6===0)renderSongs();
      } catch(err) {bad++; if(err.name==='QuotaExceededError'||OFF()) break;}
    }
    await loadSongs();
    return [ok===shared.length && !libraryWarning && shared.every(s=>sharedRecord(s)), playlistLine()+(fresh?'':tr(' · Catalog unavailable',' · Catálogo sin conexión'))];
  } finally {shBusy=false;paintTools();}
}
let lastMusicCheck=0;
async function syncNewAudio(){
  if(movieBusy()||dlRunning||importing||shBusy||OFF()||document.hidden||(!$('lock').classList.contains('hide')||!autoEnabled()||navigator.connection?.saveData||navigator.connection?.type==='cellular')||Date.now()-lastMusicCheck<120000)return;
  lastMusicCheck=Date.now();
  try{
    stopSync=false;await loadSongs();const ok=await loadShared();
    if(movieBusy()||!shared.length||!autoEnabled()||dlRunning||importing||shBusy||!shared.some(s=>!sharedRecord(s)))return;
    $('musicFeedback').textContent='';
    const [fullySaved]=await syncAllSongs(m=>{$('musicProg').textContent=tr('Saving · ','Guardando · ')+m;},true);
    if(!fullySaved&&!stopSync&&!movieBusy())$('musicFeedback').textContent=tr('Some downloads paused. Check Wi-Fi and storage.','Algunas descargas pendientes. Revisa el wifi y el espacio.');
  }catch{}finally{if(!importing)$('musicProg').textContent='';renderShared();}
}
setInterval(()=>{if(!document.hidden)syncNewAudio();},150000);
function refreshMusic() {
  if (!shBusy && ($('v-music').classList.contains('show') || $('v-setup').classList.contains('show'))) {loadSongs(); loadShared();}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refreshMusic();syncNewAudio();}});
addEventListener('online',()=>{refreshMusic();syncNewAudio();});


async function shAudio(s) {
  const file = encodeURIComponent(s.file);
  const urls = s.media ? ['https://raw.githubusercontent.com/plw2026/herradura-fishing/music-library/tracks/'+file] : ['songs/' + file, 'https://raw.githubusercontent.com/plw2026/herradura-fishing/gh-pages/songs/' + file];
  // Some raw-file endpoints reject an escaped comma. A Git blob URL also
  // lets us recover by content ID if a filename cannot be served.
  if(s.media&&file.includes('%2C'))urls.unshift(urls[0].replaceAll('%2C',','));
  if(/^[0-9a-f]{40}$/i.test(s.sha))urls.push(apiRoot+'/git/blobs/'+s.sha);
  for (const url of urls) {
    try {
      const byId=url.startsWith(apiRoot+'/git/blobs/');
      const r = await fetchT(byId?url:url + '?v=' + encodeURIComponent(s.sha || s.size), {cache:'no-store',headers:byId?{Accept:'application/vnd.github.raw+json'}:{}}, 90000);
      if (!r.ok || /^text\/|^application\/(json|xml)/i.test(r.headers.get('content-type') || '')) continue;
      const blob = await r.blob();
      if (!blob.size || (s.size && blob.size !== s.size)) continue;
      if(!s.size){
        const h = new Uint8Array(await blob.slice(0,3).arrayBuffer());
        if(!(h[0]===73&&h[1]===68&&h[2]===51 || h[0]===255&&(h[1]&224)===224))continue;
      }
      // Check the exact Git blob before committing the offline copy. Pages may lag an upload.
      if (self.crypto && self.crypto.subtle && /^[0-9a-f]{40}$/i.test(s.sha)) {
        const bytes = await new Blob(['blob ' + blob.size + '\0', blob]).arrayBuffer();
        const hash = new Uint8Array(await crypto.subtle.digest('SHA-1', bytes));
        if (Array.from(hash, n => n.toString(16).padStart(2, '0')).join('') !== s.sha) continue;
      }
      const ext = s.file.split('.').pop().toLowerCase();
      const type = {mp3:'audio/mpeg', m4a:'audio/mp4', aac:'audio/aac', wav:'audio/wav'}[ext];
      return blob.slice(0, blob.size, type);
    } catch (err) { if (OFF()) break; }
  }
  throw new Error('audio unavailable');
}

/* One queue, with verified audio preferred whenever it is on this device. */
let lineup=[],atSong=-1,selected=null,source='',repeat=LS.get('ff.repeat','all'),muted=false,doingSeek=false;
let videoPlayer=null,videoFrame=0,playerLoader=null,started=false,lastAt=0,ownSeek=0,handedOn=0;
const mixIcons={
 star:'<path stroke="currentColor" stroke-width="1.7" d="M12 20.8 3.9 13a6.1 6.1 0 1 1 8.1-9 6.1 6.1 0 1 1 8.1 9Z"/>',
 play:'<path fill="currentColor" d="M7 4v16l13-8z"/>',pause:'<path fill="currentColor" d="M6 5h4v14H6zM15 5h4v14h-4z"/>',
 prev:'<path d="M5 5v14"/><path fill="currentColor" d="M19 5v14L8 12z"/>',
 next:'<path d="M19 5v14"/><path fill="currentColor" d="M5 5v14l11-7z"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8c2 2 2 6 0 8M19 5c4 4 4 10 0 14"/>',
 silent:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
 shuffle:'<path d="M3 6h2c7 0 7 12 14 12h2m-3-3 3 3-3 3M3 18h2c2 0 3-1 5-4m4-5c2-2 3-3 5-3h2m-3-3 3 3-3 3"/>',
 repeat:'<path d="M17 2l3 3-3 3M20 5H8a5 5 0 0 0-5 5m4 12-3-3 3-3m-3 3h12a5 5 0 0 0 5-5"/>',
 one:'<path d="M17 2l3 3-3 3M20 5H8a5 5 0 0 0-5 5m4 12-3-3 3-3m-3 3h12a5 5 0 0 0 5-5M10 10l2-2v7"/>'
};
const glyph=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+mixIcons[n]+'</svg>';
const fmtT=x=>{const s=Math.max(0,Math.floor(x||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
const entryFor=r=>({track:r.track,remote:r.remote,song:r.idx>=0?songs[r.idx]:null,key:r.track.video||songs[r.idx]?.id||r.track.label});
let scRowsCache=null,scRowsRef=null;function scRows(){const d=window.KWSC;if(!d)return[];if(scRowsCache&&scRowsRef===d)return scRowsCache;const mk=(arr,mix,off)=>(arr||[]).map((r,i)=>{const id=r[0],title=String(r[1]),artist=String(r[2]),g=r[3],dur=r[4],art=r[5],url=r[6],label=title+' — '+artist;return{key:'sc:'+id,song:null,remote:null,sc:{id,url,art,dur,mix:!!mix},track:{video:'',label,title,artist,order:off+i+1,scGenre:g,dur}};});scRowsCache=[...mk(d.songs,false,0),...mk(d.mixes,true,(d.songs||[]).length)];scRowsRef=d;return scRowsCache;}
const tracksNow=()=>[...musicRows().map(entryFor),...scRows()];
function firstAvailable(){
  const all=filteredTracks();
  return all.find(x=>x.song)||all[0]||tracksNow().find(x=>x.song)||tracksNow()[0];
}
function artMarkup(){
 return '<img src="kw-jaguar.webp" alt="Kike World"><span class="kwGlint"></span><div class="kwWord" aria-hidden="true">KIKE <em>WORLD</em></div>';
}
function buttonIcon(id,icon,label,on){
 const b=$(id);
 if(b.dataset.icon!==icon){b.innerHTML=glyph(icon);b.dataset.icon=icon;}
 b.setAttribute('aria-label',label);b.title=label;
 if(on!==undefined)b.setAttribute('aria-pressed',String(!!on));
}
function playerLabels(){
 updateMini();
 if(!$('deck'))return;
 const item=selected||firstAvailable();
 if(!item)return;
 const t=item.track;
 $('vinyl').style.setProperty('--tone',(((t.order||1)-1)*19%88-16)+'deg');
 $('trackName').textContent=t.title;$('trackArtist').textContent=(t.artist||profileName())+' · '+genreName(t);
 $('mixSource').textContent=(item.song?tr('Offline audio','Audio sin conexión'):item.sc?tr('SoundCloud · Online','SoundCloud · En línea'):item.remote?tr('Listen & save','Escuchar y guardar'):tr('YouTube · Internet required','YouTube · Requiere internet'));
 $('mixNo').textContent=(t.order||'♪')+' / '+tracksNow().length;
 $('mixRange').setAttribute('aria-label',tr('Song position','Posición'));
 $('libraryName').textContent=tr('Music','Música');
 buttonIcon('toggleSong',started?'pause':'play',started?tr('Pause','Pausa'):tr('Play','Reproducir'));
 buttonIcon('prevSong','prev',tr('Previous song','Anterior'));
 buttonIcon('nextSong','next',tr('Next song','Siguiente'));
 const liked=starList().has(item.key);
 buttonIcon('favoriteSong','star',liked?tr('Remove from favorites','Quitar de favoritas'):tr('Add to favorites','Agregar a favoritas'),liked);
 buttonIcon('muteSong',muted?'silent':'mute',muted?tr('Unmute','Activar sonido'):tr('Mute','Silenciar'),muted);
 buttonIcon('mixShuffle','shuffle',tr('Shuffle','Aleatorio'),shuffle);
 buttonIcon('mixRepeat',repeat==='one'?'one':'repeat',tr('Repeat ','Repetir ')+tr(repeat==='off'?'off':repeat==='all'?'all':'one',repeat==='off'?'desactivado':repeat==='all'?'todo':'una'),repeat!=='off');
}
function updateState(on) {
 started=on;$('deck').classList.toggle('isPlaying',on);playerLabels();
 document.querySelectorAll('#songs [data-play-key]').forEach(b=>{
  const active=on&&b.dataset.playKey===selected?.key;
  const changed=b.closest('li').classList.contains('playing')!==active;if(!changed)return;
  b.closest('li').classList.toggle('playing',active);
  const icon=b.querySelector('.how svg');
  if(icon)icon.innerHTML=mixIcons[active?'pause':'play'];
 });
 if((source==='file'||source==='sc')&&'mediaSession' in navigator)try{navigator.mediaSession.playbackState=on?'playing':'paused';}catch{}
 document.dispatchEvent(new Event('kw:music'));
}
function clockValues(){
 try{if(source==='video')return [videoPlayer?.getCurrentTime?.()||0,videoPlayer?.getDuration?.()||0];if(source==='sc')return [scPos||0,scDur||0];}catch{}
 return source==='file'?[audio.currentTime||0,Number.isFinite(audio.duration)?audio.duration:0]:[0,0];
}
function showTime(){
 if(!$('mixRange'))return;
 const [c,d]=clockValues(),r=$('mixRange');
 r.disabled=!d;
 if(!doingSeek)r.value=d?Math.min(1000,1000*c/d):0;
 r.style.setProperty('--mixPos',r.value/10+'%');
 $('mixNow').textContent=fmtT(doingSeek?d*r.value/1000:c);
 $('mixEnd').textContent=fmtT(d);
}
function jump(sec){
 const d=clockValues()[1];if(!d)return;
 sec=Math.min(d,Math.max(sec,0));
 if(source==='file'){ownSeek=Date.now();lastAt=sec;audio.currentTime=sec;carPosition();}
 else if(source==='sc'){scPos=sec;try{scW?.seekTo?.(sec*1000);}catch{}}
 else videoPlayer?.seekTo?.(sec,true);
 showTime();
}
function videoAPI(){
 if(window.YT?.Player)return Promise.resolve(window.YT);
 if(!playerLoader){
  playerLoader=new Promise((resolve,reject)=>{
   const s=document.createElement('script');
   const timeout=setTimeout(()=>reject(Error('offline')),12000);
   window.onYouTubeIframeAPIReady=()=>{clearTimeout(timeout);resolve(window.YT);};
   s.src='https://www.youtube.com/iframe_api';s.async=true;
   s.onerror=()=>{clearTimeout(timeout);s.remove();reject(Error('api'));};
   document.head.appendChild(s);
  }).catch(e=>{playerLoader=null;throw e;});
 }
 return playerLoader;
}
function hint(en='',es=''){if($('mixHint'))$('mixHint').textContent=tr(en,es);}
function stopMedia(){
 stopScWidget();
 source='';videoFrame++;doingSeek=false;started=false;
 try{videoPlayer?.destroy?.();}catch{}
 videoPlayer=null;audio.pause();audio.removeAttribute('src');audio.load();
 if(curURL)URL.revokeObjectURL(curURL);curURL=null;
 $('ytBox').hidden=true;$('vinyl').hidden=false;$('ytBox').innerHTML='';
 hint();showTime();
}
function closeMix(){++playIntent;stopMedia();lineup=[];atSong=-1;selected=null;updateState(false);}
function pauseMix(){
 if(source==='sc'){try{scW?.pause();}catch{}updateState(false);return;}
 if(source==='video'){videoPlayer?.pauseVideo?.();updateState(false);}
 else audio.pause();
}
async function embed(item){
 const stamp=videoFrame;
 const valid=()=>stamp===videoFrame&&source==='video';
 const fail=()=>{if(valid()){updateState(false);hint('Video unavailable here. Choose Next or add the recording.','Video no disponible. Use Siguiente o agregue el audio.');}};
 $('vinyl').hidden=true;$('ytBox').hidden=false;$('ytBox').innerHTML='<div id="filmMount"></div>';
 hint('Loading YouTube…','Cargando YouTube…');
 try{
  const api=await videoAPI();if(!valid())return;
  videoPlayer=new api.Player('filmMount',{
    host:'https://www.youtube-nocookie.com',videoId:item.track.video,width:'100%',height:'100%',
    playerVars:{origin:location.origin,playsinline:1,controls:1,rel:0},
    events:{
      onReady:e=>{if(!valid())return;hint();if(muted)e.target.mute();else e.target.unMute();
        if(!document.hidden&&musicView.classList.contains('show')&&musicView.scrollTop<80)e.target.playVideo();},
      onStateChange:e=>{if(!valid())return;
        if(e.data===1){if(document.hidden||!musicView.classList.contains('show')){e.target.pauseVideo();return;}hint();updateState(true);}
        else if(e.data===2||e.data===5)updateState(false);
        else if(e.data===0){updateState(false);step(1,true);}
        showTime();
      },
      onAutoplayBlocked:()=>{if(valid())hint('Tap Play on the video.','Toque Reproducir en el video.');},
      onError:fail
    }
  });
 }catch{fail();}
}
/* The car screen, the lock screen and the headphones.
   iPhone only accepts "previous" and "next" while a song is already playing, so they are given again every time one starts.
   Left alone it shows ±10 seconds instead. */
function setMute(v){muted=!!v;audio.muted=muted;if(source==='video')muted?videoPlayer?.mute?.():videoPlayer?.unMute?.();try{scW?.setVolume(muted?0:100);}catch{}playerLabels();document.dispatchEvent(new Event('kw:music'));}
function carKeys(){
 if(!('mediaSession' in navigator))return;
 const keys={play:()=>{if(source==='file')audio.play().catch(()=>{});else togglePlay();},pause:pauseMix,stop:pauseMix,nexttrack:()=>step(1,false,true),previoustrack:()=>step(-1,false,true),seekto:e=>jump(e.seekTime),seekbackward:null,seekforward:null};
 for(const k in keys)try{if(keys[k])navigator.mediaSession.setActionHandler(k,null);navigator.mediaSession.setActionHandler(k,keys[k]);}catch{}
}
function carPosition(){
 const d=audio.duration;if(source!=='file'||!Number.isFinite(d)||!d||!navigator.mediaSession?.setPositionState)return;
 try{navigator.mediaSession.setPositionState({duration:d,playbackRate:audio.playbackRate||1,position:Math.min(d,Math.max(0,audio.currentTime||0))});}catch{}
}
/** Song, artist and picture for the car. The picture is drawn at once and changes to the real cover when it arrives. */
function carCard(item){
 if(!('mediaSession' in navigator)||typeof MediaMetadata==='undefined')return;
 const art=window.KWNow?.art?.(item,()=>{if(selected?.key===item.key&&source==='file')carCard(item);});
 try{navigator.mediaSession.metadata=new MediaMetadata({title:item.track.title||item.track.label,artist:item.track.artist||profileName(),album:'Kike World',artwork:art?[{src:art,sizes:'800x800',type:'image/jpeg'}]:[{src:'icon-512.png?v=kw1',sizes:'512x512',type:'image/png'}]});}catch{}
}
/** Songs on the site can start right away; the ones in the big library must be saved first. */
// Every song starts at once from the network, also the ones in the big library, so the car never waits or skips one that is not saved yet.
const canStream=item=>!item.song&&!!item.remote&&!OFF();
const songURL=s=>s.media?'https://raw.githubusercontent.com/plw2026/herradura-fishing/music-library/tracks/'+encodeURIComponent(s.file).replaceAll('%2C',','):'songs/'+encodeURIComponent(s.file);

let scW=null,scTimer=0,scPos=0,scDur=0,scStamp=0,scApiP=null,scDock=null,scReady=false;
function scApi(){
 if(window.SC&&window.SC.Widget)return Promise.resolve(window.SC);
 if(!scApiP)scApiP=new Promise((res,rej)=>{const s=document.createElement('script');const tm=setTimeout(()=>rej(Error('timeout')),12000);s.onload=()=>{clearTimeout(tm);window.SC&&window.SC.Widget?res(window.SC):rej(Error('api'));};s.onerror=()=>{clearTimeout(tm);s.remove();rej(Error('net'));};s.src='https://w.soundcloud.com/player/api.js';s.async=true;document.head.appendChild(s);}).catch(e=>{scApiP=null;throw e;});
 return scApiP;
}
function scEnsureDock(){
 if(scDock&&document.body.contains(scDock))return scDock;
 scDock=document.createElement('div');scDock.id='kwScDock';scDock.hidden=true;
 scDock.innerHTML='<div class="kwScHead"><span class="kwScDot" aria-hidden="true"></span><span class="kwScLbl">SoundCloud</span><b id="kwScName"></b><a id="kwScLink" href="#" target="_blank" rel="noopener noreferrer">'+tr('Open','Abrir')+' ↗</a><button type="button" id="kwScMin" aria-label="'+tr('Collapse player','Contraer reproductor')+'">−</button></div><div class="kwScBody"><div id="kwScFrameBox"></div></div>';
 document.body.appendChild(scDock);
 $('kwScMin').onclick=()=>{const f=scDock.classList.toggle('mini');$('kwScMin').textContent=f?'+':'−';};
 return scDock;
}
function stopScWidget(){
 scStamp++;
 if(scTimer){clearInterval(scTimer);scTimer=0;}
 try{scW&&scW.pause&&scW.pause();}catch(_){}
 scW=null;scReady=false;scPos=0;
 const box=$('kwScFrameBox');if(box)box.innerHTML='';
 if(scDock)scDock.hidden=true;
}
function startScWidget(item){
 stopScWidget();
 stopMedia();
 const stamp=scStamp;
 source='sc';selected=item;resumeAt=0;scPos=0;scDur=item.sc.dur||0;doingSeek=false;lastAt=0;
 document.dispatchEvent(new CustomEvent('kw:song',{detail:item.key}));
 carCard(item);
 const dock=scEnsureDock();dock.hidden=false;dock.classList.remove('mini');$('kwScMin').textContent='−';
 $('kwScName').textContent=item.track.title||item.track.label;
 $('kwScLink').href=item.sc.url;
 hint('Loading SoundCloud…','Cargando SoundCloud…');
 const ifr=document.createElement('iframe');
 ifr.title='SoundCloud: '+(item.track.title||item.track.label);
 ifr.width='100%';ifr.height='166';ifr.frameBorder='0';ifr.allow='autoplay';
 ifr.src='https://w.soundcloud.com/player/?url='+encodeURIComponent(item.sc.url)+'&color=%23ff5500&auto_play=true&inverse=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false';
 $('kwScFrameBox').appendChild(ifr);
 try{if(navigator.audioSession&&navigator.audioSession.type==='auto')navigator.audioSession.type='playback';}catch(_){}
 scApi().then(SC=>{
  if(stamp!==scStamp||source!=='sc')return;
  const w=SC.Widget(ifr);scW=w;
  w.bind(SC.Widget.Events.READY,()=>{
   if(stamp!==scStamp||source!=='sc')return;
   scReady=true;w.setVolume(muted?0:100);w.getDuration(d=>{if(stamp===scStamp&&d)scDur=d/1000;});
   hint();updateState(true);
  });
  w.bind(SC.Widget.Events.PLAY,()=>{if(stamp===scStamp&&source==='sc'){hint();updateState(true);}});
  w.bind(SC.Widget.Events.PAUSE,()=>{if(stamp===scStamp&&source==='sc'&&scReady)updateState(false);});
  w.bind(SC.Widget.Events.FINISH,()=>{if(stamp===scStamp&&source==='sc'){updateState(false);step(1,true);}});
  w.bind(SC.Widget.Events.ERROR,()=>{if(stamp===scStamp&&source==='sc'){updateState(false);hint('SoundCloud track unavailable here. Use Open to hear it on SoundCloud.','Esta canción no carga desde SoundCloud. Usa Abrir para oírla en SoundCloud.');}});
  scTimer=setInterval(()=>{
   if(stamp!==scStamp||source!=='sc'||!scReady)return;
   try{
    w.getPosition(p=>{if(stamp===scStamp&&typeof p==='number')scPos=p/1000;});
    w.isPaused(p=>{if(stamp!==scStamp||source!=='sc'||!scReady)return;if(!!p!==!started)updateState(!p);});
   }catch(_){}
  },1000);
 }).catch(()=>{if(stamp===scStamp){updateState(false);hint('SoundCloud could not load. Check your connection.','No se pudo cargar SoundCloud. Revisa tu conexión.');}});
 updateState(true);showTime();
}
function startItem(item){
 if(!item)return;
 ++playIntent;
 if(item.sc&&!item.song){if(OFF()){hint('SoundCloud needs internet.','SoundCloud necesita internet.');return;}startScWidget(item);return;}
 if(source==='sc')stopMedia();
 if(!item.song&&OFF()){hint('No offline recording yet.','Falta el archivo de audio.');return;}
 const live=canStream(item);
 if(!item.song&&item.remote&&!live){void playRemote(item);return;}
 if(!item.song&&!live){
   stopMedia();selected=item;updateState(false);musicView.scrollTop=0;source='video';void embed(item);return;
 }
 // Pause, change the song and play in one go. Emptying the player in between would end the session and the car would go silent.
 if(source==='video')stopMedia();
 const old=curURL,intent=playIntent;audio.pause();source='file';selected=item;resumeAt=0;document.dispatchEvent(new CustomEvent('kw:song',{detail:item.key}));doingSeek=false;lastAt=0;handedOn=0;hint();
 curURL=item.song?URL.createObjectURL(item.song.blob):null;audio.loop=true;audio.muted=muted;audio.src=curURL||songURL(item.remote);
 try{if(navigator.audioSession&&navigator.audioSession.type==='auto')navigator.audioSession.type='playback';}catch{}
 carCard(item);
 audio.play().catch(e=>{if(source!=='file'||intent!==playIntent||e?.name==='AbortError')return;updateState(false);hint('Tap Play or add a compatible recording.','Toque Reproducir o agregue un archivo compatible.');});
 updateState(true);showTime();
 if(old)setTimeout(()=>URL.revokeObjectURL(old),5000);
 if(live&&autoEnabled())cacheOne(item.remote).then(rec=>{if(!sharedRecord(item.remote))deviceSongs.push(rec);songs=visibleSongs(deviceSongs);renderSongs();renderShared();}).catch(()=>{});
}
let queueName='',plain=null,resumeAt=0;
function mixed(list){ // random order without the same artist twice in a row when it can be avoided
 const pool=[...list],out=[];for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
 while(pool.length){const last=out.at(-1)?.track.artist;let k=pool.findIndex(x=>x.track.artist!==last);if(k<0||k>12)k=0;out.push(pool.splice(k,1)[0]);}return out;
}
function setShuffle(on){
 shuffle=!!on;LS.set('ff.shuffle',shuffle);const now=lineup[atSong];
 if(lineup.length){if(shuffle){plain=[...lineup];lineup=[...(now?[now]:[]),...mixed(lineup.filter((x,i)=>i!==atSong))];atSong=now?0:-1;}else if(plain){lineup=plain;plain=null;atSong=now?lineup.findIndex(x=>x.key===now.key):-1;}}
 playerLabels();document.dispatchEvent(new Event('kw:music'));
}
/** Plays a list (a genre, an artist, the liked songs…) from one song on. */
function playList(items,key,name=''){
 const list=items.filter(x=>x.song||x.remote||x.sc);if(!list.length)return;let first=key?list.find(x=>x.key===key):null;
 if(key&&first&&selected?.key===key&&(source==='file'||source==='sc')&&queueName===name){togglePlay();return;}
 queueName=name;plain=null;if(shuffle){plain=[...list];first||=list[Math.floor(Math.random()*list.length)];lineup=[first,...mixed(list.filter(x=>x!==first))];atSong=0;}else{lineup=list;first||=list.find(x=>x.song||!OFF())||list[0];atSong=lineup.indexOf(first);}
 startItem(lineup[atSong]);
}
function chooseItem(item){
 if(selected?.key===item.key&&source&&(source==='file'||!item.song)){if(source==='video')musicView.scrollTop=0;togglePlay();return;}
 const at=lineup.findIndex(x=>x.key===item.key);
 if(at>=0&&!item.fresh){atSong=at;startItem({...lineup[at],...item});return;}
 playList(activeQueue(item),item.key,'');if(!lineup.length&&!item.song&&!item.remote){lineup=[item];atSong=0;startItem(item);}
}
/* Remembers the song, the second and the queue, so opening the app continues where it stopped. */
function keepPlace(){if(!selected||source!=='file')return;LS.set('kw.last',{k:selected.key,t:Math.round(audio.currentTime||0),l:lineup.slice(0,400).map(x=>x.key),n:queueName,u:plist});}
function takePlace(){
 const p=LS.get('kw.last',null);if(!p?.k||selected||source)return;const all=new Map(tracksNow().map(x=>[x.key,x])),list=(p.l||[]).map(k=>all.get(k)).filter(x=>x&&(x.song||x.remote)),item=all.get(p.k);if(!item||!(item.song||item.remote))return;
 lineup=list.length?list:[item];atSong=Math.max(0,lineup.findIndex(x=>x.key===item.key));selected=item;queueName=String(p.n||'');resumeAt=p.t>5?p.t:0;playerLabels();document.dispatchEvent(new Event('kw:music'));
}
function togglePlay(){
 if(started){pauseMix();return;}
 if(selected&&!source&&lineup[atSong]?.key===selected.key){const back=resumeAt,x=tracksNow().find(q=>q.key===selected.key)||selected;startItem(x);if(back)audio.addEventListener('loadedmetadata',()=>{if(selected?.key===x.key&&back<audio.duration-10)jump(back);},{once:true});return;}
 if(!selected||!source){const chosen=selected||firstAvailable();if(chosen){if(chosen.song&&filterMode==='online'){filterMode='all';updateTrackLabels();renderSongs()}chooseItem(chosen);}return;}
 if(source==='sc'){try{scW?.play();}catch{}return;}
 if(source==='file'){audio.play().catch(()=>hint('Audio unavailable.','Audio no disponible.'));return;}
 if(videoPlayer?.playVideo)videoPlayer.playVideo();else startItem(selected);
}
/** The next two songs are kept ready on the phone, so "next" is instant and also works while it is locked. */
let aheadTimer=0;
async function saveAhead(){
 if(OFF()||source!=='file'||!started||!lineup.length)return;
 const now=new Map(tracksNow().map(x=>[x.key,x])),want=[];
 for(let n=1;n<lineup.length&&want.length<2;n++){const x=now.get(lineup[(atSong+n)%lineup.length].key);if(x&&(x.song||x.remote))want.push(x);}
 for(const x of want){if(x.song||!x.remote||fetchingSongs.has(x.remote.file))continue;try{const rec=await cacheOne(x.remote);if(!sharedRecord(x.remote))deviceSongs.push(rec);songs=visibleSongs(deviceSongs);if(!document.hidden){renderSongs();renderShared();}}catch{return;}}
}
/** `away`: the phone is locked or the order came from the car, so only songs with sound of their own count, never a video. */
function step(dir,auto=false,away=document.hidden){
  if(!lineup.length){
    lineup=activeQueue();
    if(!lineup.length)return;
    atSong=selected?lineup.findIndex(x=>x.key===selected.key):Math.max(0,lineup.findIndex(x=>x.song));if(atSong===-1&&dir<0)atSong=0;
  }
 const current=new Map(tracksNow().map(x=>[x.key,x]));
 lineup=lineup.map(x=>current.get(x.key)||x);
 let options=lineup.map((x,i)=>x.song||!OFF()&&(x.remote||x.sc||!auto&&!away&&x.track.video)?i:-1).filter(i=>i>=0);
 if(away){const quick=options.filter(i=>lineup[i].song||lineup[i].sc||canStream(lineup[i]));if(quick.length)options=quick;}
 if(!options.length){pauseMix();return;}
 let next=atSong;
 for(let n=0;n<lineup.length;n++){
   next+=dir;
   if(next<0){jump(0);if(source==='file'&&audio.paused&&!auto)audio.play().catch(()=>{});return;} // already at the first song: start it again
   if(next>=lineup.length){if(auto&&repeat==='off'){pauseMix();jump(0);updateState(false);return;}next=0;}
   if(options.includes(next))break;
 }
 atSong=next;startItem(lineup[next]);
}
const autoEnabled=()=>LS.get('ff.music.enabled',!!LS.get('ff.pack.last',null)||deviceSongs.some(isSharedTrack));
function storageControls(){
 const block=newEl('details','kwStorage');
 block.innerHTML='<summary id="kwStorageName"></summary><p class="small mute" id="cacheCount"></p><button id="clearMusic"></button><p class="small" id="cacheResult" role="status"></p>';
 $('profileCard').after(block);block.className='card';
 const candidates=()=>{
  const index=new Map(shared.map(s=>[s.file,s]));
  const loved=new Set(Object.keys(profiles).flatMap(u=>LS.get('ff.favorites.'+u,[])||[])),kept=new Set(tracksNow().filter(x=>x.song&&loved.has(x.key)).map(x=>x.song.id)); // liked songs stay
  return deviceSongs.filter(r=>r.list==='device'&&!kept.has(r.id)&&r.id==='device:'+r.sharedFile&&index.has(r.sharedFile)&&r.sharedSHA&&shMatch(r,index.get(r.sharedFile)));
 };
 const stats=()=>{
  const copies=candidates(),size=copies.reduce((n,r)=>n+r.size,0);
  const first=Math.min(...copies.map(r=>r.at));
  $('kwStorageName').textContent=tr('Offline music storage','Espacio de música sin conexión');
  $('cacheCount').textContent=copies.length+tr(' downloaded copies',' copias descargadas')+' · '+Math.round(size/1048576)+' MB'+(Number.isFinite(first)?tr(' · Oldest copy ',' · Primera copia ')+new Date(first).toLocaleString():'');
  $('clearMusic').textContent=tr('Remove downloaded copies from this browser','Quitar copias descargadas de este navegador');
  $('clearMusic').disabled=dlRunning||shBusy||importing||!copies.length;
 };
 block.ontoggle=stats;block.refreshStats=stats;stats();
 $('clearMusic').onclick=async()=>{
  if(OFF()){$('cacheResult').textContent=tr('Connect first so we can verify every published copy.','Conéctate para verificar cada copia publicada.');return}
  if(dlRunning||shBusy||importing||fetchingSongs.size)return;
  $('clearMusic').disabled=true;
  try{
   const copies=candidates(),index=new Map(copies.map(r=>[r.id,r]));
   if(!copies.length||!await loadShared(true)||shBusy||dlRunning||importing)throw Error('check');
   const remote=new Map(shared.map(s=>[s.file,s]));
   if(!copies.every(r=>remote.has(r.sharedFile)&&shMatch(r,remote.get(r.sharedFile))))throw Error('changed');
   if(!confirm(tr('Remove '+copies.length+' shared MP3 copies from this browser and turn off automatic saving here? Originals, maps, personal files and other devices are unchanged.','¿Quitar '+copies.length+' copias de música compartida y pausar el guardado automático en este navegador? Tus archivos, mapas y otros dispositivos se conservan.')))return;
   LS.set('ff.music.enabled',false);closeMix();lineup=[];atSong=-1;
   const database=await db();
   let removed=0;
   await new Promise((ok,bad)=>{
    const tx=database.transaction('songs','readwrite'),st=tx.objectStore('songs');
    tx.oncomplete=ok;tx.onabort=tx.onerror=()=>bad(tx.error);
    const cur=st.openCursor();
    cur.onsuccess=()=>{
     const ptr=cur.result;if(!ptr)return;
     const r=ptr.value,saved=index.get(r.id);
     if(saved&&r.list==='device'&&r.sharedFile===saved.sharedFile&&r.sharedSHA===saved.sharedSHA&&r.at===saved.at&&r.size===saved.size){
      ptr.delete();removed++;
     }
     ptr.continue();
    };
   });
   deviceSongs=[];songs=[];await loadSongs();
   $('cacheResult').textContent=removed+tr(' offline copies removed. Automatic saving is off on this device.',' copias eliminadas. Guardado automático desactivado aquí.');
  }catch{$('cacheResult').textContent=tr('Could not confirm the published library. Retry when online.','No se pudo comprobar la biblioteca. Inténtalo de nuevo con conexión.')}
  finally{stats()}
 };
}

function libraryTools(){
 const panel=newEl('div','libraryTools');
 panel.innerHTML='<div class="syncTop"><span id="deviceSummary"></span><button id="getMusic"></button></div><progress id="deviceProgress" max="100" value="0"></progress><p id="musicFeedback" role="status"></p>';
 const genres=newEl('select','genres');
 const search=newEl('div','searchArea');
 $('findTitle').before(search);search.append($('findTitle'),genres);
 genres.onchange=()=>{genreChoice=genres.value;lineup=[];atSong=-1;renderSongs();musicView.scrollTop=0};
 const menu=newEl('details','musicMenu');
 menu.innerHTML='<summary id="moreMusic"></summary><div class="options"><label class="autoLabel"><input type="checkbox" id="autoMusic"><span id="autoName"></span></label><p id="autoHint"></p><div id="localTools"></div></div>';
 const studioLink=newEl('a','studioLink');studioLink.href='#studio';studioLink.onclick=e=>{e.preventDefault();selectView('studio')};
 const bar=$('catalogBar'),add=$('addSongs').closest('label'),person=$('browse').querySelector('.people');
 bar.append(studioLink,menu);
 const batch=newEl('a','mixShortcut');batch.href='#studio';batch.onclick=e=>{e.preventDefault();selectView('studio')};
 panel.append(batch);
 document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;$('moreMusic').focus()}});
 $('localTools').append(add,$('toSettings'));
 menu.querySelector('.options').append(person,$('musicUse'),$('songMissing'));
 add.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('addSongs').click()}};
 $('musicProg').before(panel);
 $('autoMusic').onchange=e=>{
  LS.set('ff.music.enabled',e.target.checked);
  if(e.target.checked){lastMusicCheck=0;syncNewAudio()}
  else if(shBusy&&!dlRunning)stopSync=true;
  paintTools();
 };
 $('getMusic').onclick=async()=>{
  if(dlRunning||importing||OFF())return;
  if(shBusy){stopSync=true;LS.set('ff.music.enabled',false);paintTools();return}
  stopSync=false;lastMusicCheck=Date.now();
  $('getMusic').disabled=true;$('musicFeedback').textContent=tr('Checking the shared library…','Buscando canciones…');
  LS.set('ff.music.enabled',true);
  try{
   navigator.storage?.persist?.().catch(()=>{});
   const [ok]=await syncAllSongs(m=>{$('musicFeedback').textContent=m});
   $('musicFeedback').textContent=stopSync?tr('Paused. Tap Download music to resume.','En pausa. Toca Descargar música para continuar.'):ok?(catalogOK?tr('Up to date. New releases will save automatically.','Al día. Las novedades se guardarán automáticamente.'):tr('Saved the known list. Check for updates when connected.','Lista guardada. Busca novedades al conectarte.')):!catalogOK?tr('Library check unavailable. Try again later.','Biblioteca no disponible. Inténtalo más tarde.'):tr('Some tracks need a retry. Check Wi-Fi and free space.','Faltan canciones. Revisa el wifi y el espacio disponible.');
  }catch{$('musicFeedback').textContent=tr('Could not save music. Check storage and retry.','Revisa el espacio disponible e inténtalo de nuevo.')}
  finally{paintTools()}
 };
 new MutationObserver(()=>{if($('lock').classList.contains('hide'))syncNewAudio()}).observe($('lock'),{attributes:true,attributeFilter:['class']});
 paintTools();
}
function paintTools(){
 if(!$('libraryTools'))return;
 if($('kwStorage')?.open)$('kwStorage').refreshStats?.();
 const remaining=shared.filter(s=>!sharedRecord(s)),saved=shared.length-remaining.length;
 const mb=Math.ceil(remaining.reduce((n,t)=>n+t.size,0)/1048576);
 $('deviceProgress').max=shared.length||1;$('deviceProgress').value=saved;
 $('deviceSummary').textContent=saved+' / '+shared.length+tr(' MP3s offline',' MP3 sin conexión');
 $('deviceProgress').setAttribute('aria-label',$('deviceSummary').textContent);
 $('getMusic').textContent=shBusy?(dlRunning?tr('Saving…','Guardando…'):stopSync?tr('Pausing…','Pausando…'):tr('Pause','Pausa')):OFF()?tr('Offline','Sin señal'):remaining.length?(tr('Download music','Descargar música')+(mb?' · '+mb+' MB':'')):tr('Check for new music','Buscar música nueva');
 $('getMusic').disabled=dlRunning||importing||OFF()||shBusy&&stopSync;
 $('studioLink').textContent=tr('＋ Add music','＋ Agregar');
 $('mixShortcut').textContent=tr('Mix 2 · 1,000 songs · View download queue ↗','Mix 2 · 1.000 canciones · Ver cola de descargas ↗');
 $('studioLink').title=tr('Music Studio · convert and publish from Mac','Estudio de música · convertir y publicar desde Mac');
 $('moreMusic').textContent=tr('Options','Opciones');
 $('autoMusic').checked=autoEnabled();
 $('autoName').textContent=tr('Automatically save new MP3s','Guardar los nuevos MP3 automáticamente');
 $('autoHint').textContent=tr('Keep Kike World open on Wi-Fi. Downloads can use mobile data. Personal files stay on this device.','Mantén Kike World abierta con wifi. Las descargas pueden usar datos móviles. Tus archivos privados se quedan aquí.');
 $('addSongs').closest('label').firstChild.nodeValue=tr('Add private files','Agregar archivos privados');
}
const fetchingSongs=new Map();
function cacheOne(s){
 if(fetchingSongs.has(s.file))return fetchingSongs.get(s.file);
 const save=async()=>{
  const id='device:'+s.file,old=await store('readonly',st=>st.get(id));
  if(shMatch(readableTrack(old),s))return readableTrack(old);
  const blob=await shAudio(s);
  const rec={id,list:'device',name:s.name,size:blob.size,sharedFile:s.file,sharedSHA:s.sha,at:Date.now(),type:blob.type,blob};
  await saveAudioRecord(rec);
  const persisted=readableTrack(await store('readonly',st=>st.get(id)));
  if(!shMatch(persisted,s))throw Error('save');
  return rec;
 };
 const request=(navigator.locks?navigator.locks.request('herradura:audio:'+s.file,save):save()).finally(()=>fetchingSongs.delete(s.file));
 fetchingSongs.set(s.file,request);return request;
}
let playIntent=0;
async function playRemote(item){
 const intent=++playIntent;
 if(source==='video')stopMedia();else audio.pause();source='';selected=item;updateState(false);
 hint('Saving this song for offline play…','Guardando la canción para escuchar sin conexión…');
 try {
  const record=await cacheOne(item.remote);
  if(!sharedRecord(item.remote))deviceSongs.push(record);
  songs=visibleSongs(deviceSongs);renderSongs();renderShared();
  if(intent===playIntent&&selected===item){hint();startItem({...item,song:record})}
 }catch{
  if(intent===playIntent)hint('Could not save this song. Check your connection and storage.','No se pudo guardar. Revisa la conexión y el espacio.');
 }
}

function mountDeck(){
 const studio=newEl('div','studio'),deck=newEl('div','deck'),list=newEl('div','browse');
 const add=$('addSongs').closest('label'),person=musicView.querySelector('.people');
 deck.innerHTML='<canvas class="kwRain" aria-hidden="true"></canvas><div class="ribbon"><span id="mixSource"></span><small id="mixNo"></small></div><div id="artWrap"><div id="vinyl">'+artMarkup()+'</div><div id="ytBox" hidden></div></div><div class="trackHead"><div id="mixMeta"><b id="trackName"></b><span id="trackArtist"></span></div><button id="favoriteSong"></button><button id="muteSong"></button></div><div><input type="range" min="0" max="1000" step="1" value="0" id="mixRange"><div class="timers"><span id="mixNow">0:00</span><span id="mixEnd">0:00</span></div></div><div class="mixcontrols"><button id="mixShuffle"></button><button id="prevSong"></button><button id="toggleSong"></button><button id="nextSong"></button><button id="mixRepeat"></button></div><p id="mixHint" role="status"></p>';
 const bar=newEl('div','catalogBar','catalogBar');bar.innerHTML='<strong id="libraryName"></strong>';
 bar.append(add,$('toSettings'));
 list.append(bar,person,$('musicUse'),$('musicProg'),$('songMissing'),$('findTitle'),$('trackFilters'),$('songs'));
 studio.append(deck,list);
 musicView.replaceChildren(studio,audio);
 $('toggleSong').onclick=togglePlay;$('nextSong').onclick=()=>step(1);$('prevSong').onclick=()=>step(-1);
 $('mixShuffle').onclick=()=>setShuffle(!shuffle);
 $('mixRepeat').onclick=()=>{repeat=repeat==='off'?'all':repeat==='all'?'one':'off';LS.set('ff.repeat',repeat);playerLabels();};
 $('muteSong').onclick=()=>setMute(!muted);
 $('mixRange').oninput=()=>{doingSeek=true;showTime();};
 $('mixRange').onchange=()=>{const c=clockValues()[1]*$('mixRange').value/1000;doingSeek=false;jump(c);};
 audio.onplay=()=>{if(source==='file'){hint();updateState(true);}};
 audio.onplaying=()=>{if(source==='file'){carKeys();carPosition();updateState(true);clearTimeout(aheadTimer);aheadTimer=setTimeout(saveAhead,4000);}};
 setInterval(()=>{if(started)keepPlace();},8000);addEventListener('pagehide',keepPlace);
 audio.onpause=()=>{if(source==='file'&&audio.paused){keepPlace();updateState(false);carPosition();}};
 /* A song that reaches its natural end closes the audio session on iPhone, and with the phone locked nothing can open it again.
    So it never gets there: the player is set to loop and the next song starts just before the end. */
 const songOver=()=>{if(source!=='file'||repeat==='one'||handedOn===playIntent)return;handedOn=playIntent;step(1,true);};
 audio.onended=songOver;
 audio.onseeking=()=>{const t=audio.currentTime;if(source==='file'&&lastAt>3&&t<1.5&&lastAt-t>2&&Date.now()-ownSeek>1500)songOver();};
 audio.onseeked=()=>{lastAt=audio.currentTime;carPosition();};
 audio.onloadedmetadata=()=>{if(source==='file'){showTime();carPosition();}};
 audio.ontimeupdate=()=>{if(source!=='file')return;showTime();const t=audio.currentTime,d=audio.duration;if(Number.isFinite(d)&&d>5&&!audio.paused&&!doingSeek&&d-t<.4){songOver();return;}lastAt=t;};
 audio.onerror=()=>{if(source!=='file')return;const item=selected;if(item&&!item.song&&item.remote&&!OFF()){void playRemote(item);return;}updateState(false);hint('Cannot play this recording. Add a compatible file.','No se puede reproducir este archivo.');};
 setInterval(()=>{if(source==='video'&&!document.hidden){showTime();if(videoPlayer?.isMuted){const v=videoPlayer.isMuted();if(typeof v==='boolean'&&muted!==v){muted=v;playerLabels();}}}},600);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&source==='video')pauseMix();});
 musicView.addEventListener('scroll',()=>{if(source==='video'&&started&&$('ytBox').getBoundingClientRect().bottom<musicView.getBoundingClientRect().top)pauseMix();},{passive:true});
 carKeys();
 showTime();playerLabels();
}

function netPill() { const p = $('netpill'); p.textContent = !OFF() ? 'Online' : 'Offline'; p.className = 'pill ' + (!OFF() ? '' : 'ok'); }
addEventListener('online', netPill); addEventListener('offline', netPill);

/* ---------- views ---------- */
function selectView(v) {
  if(v!=='music'&&source==='video')pauseMix();
  if(v!=='map'&&$('v-map').classList.contains('show')){SeaUI.dismiss();SeaUI.close();}
  if(v==='map'&&!$('v-map').classList.contains('show'))KWMap.recenter();

  document.querySelectorAll('section.view').forEach(s => s.classList.toggle('show', s.id === 'v-' + v));
  updateMini();
  document.querySelectorAll('#mainNav button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === v));
  if (v === 'map' && map) setTimeout(() => {map.invalidateSize(); SeaUI.enter();}, 30);
  if (v === 'fish') renderFish();
  if (v === 'spots') renderSpots();
  if (v === 'water') {waterView.scrollTop=0;renderWater();waterUpdate();}
  if (v === 'setup') {setup.scrollTop=0;checkSaved();loadSongs();loadShared();}
  if (v === 'music') { musicView.scrollTop=0;renderSongs();loadSongs();loadShared();syncNewAudio(); }
  if (v === 'studio') { $('v-studio').scrollTop=0; }
  try { history.replaceState(null, '', '#' + v); } catch (e) {}
}

addEventListener('resize', () => { if ($('v-fish').classList.contains('show')) renderFish(); });

/* Profiles, main navigation, and a single device download panel. */
const setup=$('v-setup'), musicView=$('v-music');
const localStyles=document.createElement('style');
localStyles.textContent=`
#musicUse{font-size:13px;color:#a9cbe4;flex:1 1 170px;line-height:1.45}
#sharedCard{display:grid;grid-template-columns:1fr auto;column-gap:6px;align-items:center;margin:7px 0;padding:12px 14px}
#songSummary{grid-column:1;grid-row:1}#toSettings{grid-column:2;grid-row:1;min-height:38px;font-size:13px}
#songMissing,#findTitle,#trackFilters{grid-column:1/-1}
#songMissing{margin:6px 0 10px}#findTitle{border-radius:12px;min-height:44px;background:#091c2690;width:100%;min-width:0;padding:10px 12px;color:#e1f3ff;border:1px solid #85bbff35;font-size:16px}
#findTitle::placeholder{color:#aac2d8}#trackFilters{display:grid;grid-template-columns:.75fr 1.25fr 1fr;gap:4px;margin-top:10px}
#trackFilters button{font-size:13px;padding:4px 2px;border-radius:11px;min-height:40px}
#trackFilters button[aria-pressed=true]{color:#fadc90;background:#dba41821;border-color:#d7b04d8a}
#localHint{margin:5px 0 9px}
#songs .trackRow{gap:9px;padding:13px 0}#songs .trackNum{width:21px;flex:none;font-variant-numeric:tabular-nums;color:#7da7c7;font-size:12px;text-align:center}
#songs .trackRow .t{flex:1;min-width:0;white-space:normal}
#songs .trackRow b{white-space:normal;font-size:15px;line-height:1.3;display:block;overflow-wrap:anywhere}
#songs .artName,#songs .trackState{display:block;white-space:normal;margin-top:3px;font-size:13px;color:#aec8df;line-height:1.35}
#songs .trackState{font-size:11px;color:#98afc4}#songs .trackState.ready{color:#f2cd6f}
#songs .watchTrack,#songs .noSignal,#songs .syncSong{font-size:12px;color:#9fd5ff;white-space:nowrap}
#songs .watchTrack{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 7px;text-decoration:none;border:1px solid #a5dfff35;border-radius:12px;background:#a5dfff0a}
#songs .songPlay{min-width:44px;border-radius:50%;color:#fbdf9a;background:#cea23421}
#seeTracks{margin:3px 0;color:#fbe4a9}
#v-music #player{position:relative;bottom:auto;margin:12px auto}
#v-music #player.hasTrack{position:sticky;bottom:0;z-index:10}
@media(max-width:360px){#songs .trackRow{gap:5px}#songs .watchTrack{padding:0 4px;font-size:11px}#songs .trackRow b{font-size:14px}}

[hidden]{display:none!important}
nav{grid-template-columns:repeat(6,minmax(0,1fr))}nav button{font-size:clamp(9px,2.65vw,12px);padding:6px 0;min-width:0;white-space:nowrap}
#v-water,#v-setup,#v-music{padding:16px max(14px,calc((100% - 680px)/2)) 52px}
#v-water a,#v-setup a{color:var(--sky)}#v-setup h2,#v-water h2,#v-music h2{margin:0 0 13px;letter-spacing:-.04em}
#v-setup .small,#v-water .small,#v-music .small{font-size:13px;line-height:1.55}
#v-setup .card p,#v-water .card p{margin:8px 0}
.ocean-card{background:radial-gradient(130% 145% at 90% -20%,#10546699,transparent 64%),linear-gradient(140deg,#154259,#0f3040)!important}
.ocean-label{color:#e4c167;font-size:11px;font-weight:750;letter-spacing:.12em;text-transform:uppercase}
.people{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:10px 0 12px}
.people button{display:grid;justify-items:center;font-size:14px;gap:6px;padding:10px 2px;min-width:0}
.people button[aria-pressed=true]{background:#cfa0281a;box-shadow:0 0 0 1px #d6ae4a inset;color:#fadb8d}
.ava{border-radius:50%;height:46px;width:46px;background:linear-gradient(145deg,#386989,#194b64);display:inline-grid;place-items:center;overflow:hidden;color:#fef7e7;font-size:18px;font-weight:740;box-shadow:inset 0 0 0 1px #ffffff28}
.ava.ana{background:linear-gradient(140deg,#ac6290,#663d78)}.ava.kike{background:linear-gradient(140deg,#93721d,#125762)}.ava img{height:100%;width:100%;object-fit:cover}
#who{border:0;display:grid;place-items:center;min-width:38px;padding:0;background:none}#who .ava{width:34px;height:34px;font-size:15px}
#v-music .list .t,#v-setup .list .t{min-width:0;overflow-wrap:anywhere}.actionPair{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:15px 0}
.actionPair button{font-size:15px;padding:7px;min-height:50px}.actionPair button[disabled]{opacity:.6}
#packStats{margin:8px 0 4px}.packRow{display:grid;grid-template-columns:9px minmax(0,1fr) minmax(68px,50%);gap:8px;align-items:center;font-size:13px;padding:10px 0;border-bottom:1px solid var(--line)}
.packRow:last-child{border-bottom:0}.packRow i{height:7px;width:7px;border-radius:50%;background:#90a6bd}.packRow i.good{background:#e8c05c}.packRow i.bad{background:#ffbf68}.packRow i.active{background:#70bcf7}
.packRow span{text-align:right;color:#bad4e9;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}.metric{background:#0b232fa8;border:1px solid #a6ddeb1c;border-radius:14px;padding:11px;min-width:0}.metric strong{display:block;color:#effbff;font-size:clamp(17px,4.9vw,23px);font-variant-numeric:tabular-nums;letter-spacing:-.03em}.metric span{color:#a7c2d9;font-size:12px;display:block}
.seaFlow{overflow-x:auto}.seaFlow table{width:100%;border-collapse:collapse;font-size:13px;text-align:left;white-space:nowrap}.seaFlow td,.seaFlow th{padding:10px 12px 10px 0;border-bottom:1px solid var(--line);font-variant-numeric:tabular-nums}.seaFlow th{color:#9fc8ce}
#zoneBar button{padding:5px;font-size:13px}#zoneBar button[aria-pressed=true]{color:#fad986;border-color:#5797a1;background:#785f1e45}
#info{max-height:73%;overflow-y:auto}#dlgBox{overflow-y:auto;max-height:88dvh}
@media(max-width:390px){#v-music .ctrls{gap:2px}#v-music .ctrls button{min-width:0;flex-shrink:1;padding:0}#v-music .ctrls svg{max-width:100%}}
#packStatus{overflow-wrap:anywhere}.sourceNotes summary{cursor:pointer;font-weight:650;min-height:36px}.sourceNotes[open] summary{margin-bottom:10px}
#pickPicture{position:relative;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;border-radius:12px;padding:10px 15px;min-height:44px;border:1px solid var(--line);font-size:14px}#headshot{opacity:0;position:absolute;inset:0;cursor:pointer;min-height:100%;width:100%}
@media(max-width:620px){header #mappill{display:none}header h1{font-size:17px;line-height:1.12}header h1:before{display:none}header{gap:5px}#netpill{font-size:10px;padding:4px 6px}}
@media(max-width:355px){header #netpill{display:none}.packRow{font-size:12px}.metrics{gap:6px}.metric{padding:9px}}
`;
localStyles.textContent+=`#v-music.view{padding:0;background:linear-gradient(155deg,#102b38,#081422 54%,#07101a)}
#v-music.view.show{display:block}
#studio{width:min(1080px,100%);display:grid;grid-template-columns:minmax(320px,.94fr) minmax(360px,1.06fr);margin:auto;min-height:100%;align-items:start}
#deck{position:sticky;top:0;text-align:left;padding:18px 23px;display:flex;flex-direction:column;gap:13px;min-width:0;background:radial-gradient(ellipse at 20% 0,#205b61,#103046 46%,#0b1e2e 85%);border-radius:0 0 26px 26px;box-shadow:0 13px 40px #020d1844}
#browse{min-width:0;padding:14px 19px 40px}
#deck .ribbon,#deck .trackHead,#deck .mixcontrols,#deck .timers,#browse .catalogBar{display:flex;justify-content:space-between;align-items:center;gap:8px}
#deck .ribbon{font-weight:700;font-size:10px;letter-spacing:.17em;text-transform:uppercase;color:#eddaa9}
#deck .ribbon small{font-size:10px;letter-spacing:.05em;color:#e9f7ff}
#artWrap{display:flex;justify-content:center;align-items:center;min-width:0}
#vinyl{overflow:hidden;position:relative;border-radius:16px;box-shadow:0 14px 40px #030b1566;width:min(92%,39dvh,375px);aspect-ratio:1;display:grid;place-items:center;background:linear-gradient(135deg,#193b5a,#483810)}
#vinyl svg{width:100%;height:100%;display:block}
#ytBox{width:100%;aspect-ratio:16/9;min-height:202px;background:#020810;overflow:hidden;border-radius:8px}
#ytBox iframe{width:100%;height:100%;min-height:202px;display:block;border:none}
#mixMeta{min-width:0;flex:1}#trackName,#trackArtist{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#trackName{font-size:clamp(19px,4vw,26px);letter-spacing:-.04em;line-height:1.2;color:#f4fcff}
#trackArtist{font-size:14px;color:#b4cdd9;margin-top:4px}
#deck button{display:flex;align-items:center;justify-content:center;min-width:40px;min-height:42px;padding:0;color:#d7eaf2;border:0;background:none}
#deck button svg{height:22px;width:22px;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;fill:none}
#deck button[aria-pressed=true]{color:#f6cc63}#deck button:disabled{opacity:.4}
#deck #toggleSong{width:64px;height:64px;flex:none;border-radius:50%;color:#241c06;background:#f1cc70;box-shadow:0 5px 20px #f5b20a29}
#deck #toggleSong svg{width:29px;height:29px}
#deck .mixcontrols{gap:3px;max-width:390px;width:100%;margin:auto}
#deck .timers{font-size:11px;font-variant-numeric:tabular-nums;color:#c0d7e0}
#mixRange{display:block;width:100%;height:22px;padding:0;margin:0;min-height:0;accent-color:#fadc8e;cursor:pointer;appearance:none;background:transparent;border:0}
#mixRange::-webkit-slider-runnable-track{border-radius:10px;height:4px;background:linear-gradient(to right,#f6d787 var(--mixPos,0%),#ffffff2b var(--mixPos,0%))}
#mixRange::-webkit-slider-thumb{appearance:none;background:white;height:13px;width:13px;border-radius:50%;margin-top:-4px}
#mixHint{font-size:12px;line-height:1.4;color:#ffd698;margin:0}#mixHint:empty{display:none}
#browse .catalogBar{margin:0 0 10px}#browse .catalogBar strong{font-size:18px;letter-spacing:-.03em}
#browse .catalogBar button,#browse .catalogBar label{font-size:12px;min-height:38px;padding:7px 10px;border-radius:12px}
#browse .catalogBar strong{margin-right:auto}
#browse .people{display:flex;gap:6px;margin:8px 0}
#browse .people button{display:flex;flex:1;min-height:38px;gap:6px;justify-content:center;align-items:center;padding:4px;border-radius:20px;font-size:13px}
#browse .people .ava{height:24px;width:24px;font-size:12px}
#browse #musicUse{display:block;color:#b8d5df;margin:8px 0;font-size:13px}
#browse #songMissing{margin:6px 0;font-size:12px;line-height:1.42}
#browse #findTitle{margin-top:6px}#browse #trackFilters{margin:8px 0}
#browse #songs{padding:0;margin:0}
#browse #songs li.trackRow{padding:6px 0;min-height:64px;gap:9px;border-bottom:1px solid #ffffff0b}
#browse #songs .rowPlay{padding:0;display:flex;align-items:center;gap:10px;min-width:0;flex:1;text-align:left;background:none;border:0;border-radius:4px}
#browse #songs .rowPlay .thumb{flex:0 0 44px;height:44px;border-radius:8px;display:grid;place-items:center;font-size:15px;font-weight:800;position:relative;overflow:hidden;color:#fef9ed;background:radial-gradient(circle at 65% 26%,#ffffff26,transparent 35%),linear-gradient(140deg,hsl(var(--h) 48% 37%),hsl(calc(var(--h) + 42) 46% 19%))}
#browse #songs .playing .thumb{box-shadow:inset 0 0 0 2px #dfbc65}
#browse #songs .rowPlay .artName{font-weight:400;font-size:12px;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
#browse #songs .trackRow .rowPlay b{font-size:14px;line-height:1.3}
#browse #songs .rowPlay .how{color:#aac3d6;font-weight:500;font-size:11px;flex:0 0 56px;text-align:right}
#browse #songs .rowPlay .how.saved{color:#f2d383}
#browse #songs .playing b{color:#f2d07a}
#browse #songs .rowPlay:disabled{opacity:.62}
@media(max-width:740px){
 #studio{display:block;max-width:560px}#deck{position:relative;border-radius:0 0 24px 24px;padding:12px 16px;gap:9px}
 #vinyl{width:min(66%,30dvh,270px)}#deck #toggleSong{width:55px;height:55px}
 #deck .mixcontrols{max-width:335px}#browse{padding:13px 15px 46px}
 #deck .trackHead{padding-top:3px}#deck .ribbon{font-size:10px}#trackArtist{margin-top:2px;font-size:13px}
}
@media(min-width:741px) and (max-height:600px){#deck{position:relative}}

`;
localStyles.textContent+=`:root{--bg:#061720;--ink:#fcf9f3;--bg2:#112d36;--sky:#e8d092;--teal:#eec766;--green:#edca70;--mute:#a2bec7;--line:#e5d2a21f;--glass:#071b24f5;--glass2:#0b2330ed;--grad:linear-gradient(110deg,#f1d388,#e8c364);--shadow:0 14px 38px #02091338}
body{background:radial-gradient(90% 72% at 0 0,#123d46,transparent 85%),#061720;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
#lock{background:radial-gradient(90% 60% at 45% 0,#164f55,transparent),#061720}
header{padding-inline:max(16px,calc((100% - 1130px)/2));background:#061820ee}
header h1{font-weight:740;letter-spacing:-.03em}
header .pill,header #langBtn{color:#bdd5da;font-weight:540;background:#9ee6ef09!important;border-color:var(--line)!important}
#netpill:before,#mixSource:before{display:inline-block;content:"";vertical-align:2px;margin-right:7px;width:6px;height:6px;background:var(--teal);border-radius:100%;box-shadow:0 0 12px #f8cb58aa}
#netpill.ok:before{background:#fdc685;box-shadow:none}
nav{padding:5px max(6px,calc((100% - 1000px)/2)) calc(4px + env(safe-area-inset-bottom));background:#061820fc}
nav button{justify-content:center;gap:4px;line-height:1.2;color:#92acb5}
nav button svg{width:22px;height:22px;stroke-width:1.65}
nav button[aria-selected=true]{background:linear-gradient(#e6bc521c,#eec86709);color:#f2d282}
nav button[aria-selected=true] svg{stroke:currentColor;filter:none}
.card{background:linear-gradient(165deg,#1a3b43aa,#0e242eee);border-radius:19px}
button.primary,button.on,label.file{box-shadow:none}
button:focus-visible,input:focus-visible,summary:focus-visible,a:focus-visible,label:focus-visible{outline:2px solid #ffc58d;outline-offset:3px}
#v-music.view{background:radial-gradient(85% 80% at 2% 0%,#16434a7f,transparent 85%),linear-gradient(115deg,#081f2a,#06141d 65%);padding:0;scrollbar-color:#29434c transparent}
#studio{width:min(1130px,100%);grid-template-columns:minmax(305px,.83fr) minmax(370px,1.17fr);padding:clamp(16px,3vw,34px) 20px 30px;gap:clamp(26px,4vw,60px)}
#deck{isolation:isolate;top:20px;gap:15px;overflow:hidden;position:sticky;border-radius:26px;background:linear-gradient(160deg,#163f47,#0b202b 72%);border:1px solid #f6e7c122;box-shadow:0 24px 56px #0109143d;padding:clamp(17px,2.2vw,29px)}
#deck:before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-radial-gradient(ellipse at 5% -40%,transparent 0 19px,#e9cc820d 20px,transparent 21px 26px);mask-image:linear-gradient(#000,transparent 72%);z-index:-1}
#deck .ribbon{letter-spacing:.14em;color:#f9e3ab}
#deck .ribbon small,#deck .timers{font-variant-numeric:tabular-nums;color:#a7c5cb}
#vinyl{width:min(100%,36dvh,360px);border-radius:15px;box-shadow:0 20px 35px #020f16a6,0 0 0 1px #f6ebce12;transform:rotate(-1.6deg);margin:5px 0}
#vinyl svg{filter:hue-rotate(var(--tone,0deg)) saturate(1.14);transition:filter .6s}
#vinyl:after{content:"";position:absolute;inset:0;background:linear-gradient(130deg,transparent 25%,#ffedcc11 37%,transparent 60%);box-shadow:inset 0 0 0 1px #ffffff16;border-radius:inherit}
#deck.isPlaying #mixSource:before{animation:hpulse 1.6s ease-in-out infinite}
@keyframes hpulse{50%{box-shadow:0 0 0 6px #fad98528,0 0 20px #f9d26f66}}
#trackName{font-size:clamp(19px,2.2vw,29px);font-weight:730;letter-spacing:-.035em}
#trackArtist{color:#b4cdd0;font-size:15px}
#deck #toggleSong{background:var(--grad);box-shadow:0 6px 26px #e8bc4d25}
#deck #prevSong svg,#deck #nextSong svg{height:25px;width:25px}
#browse{padding:0 2px 30px}
#browse .catalogBar{position:relative;margin:0 0 12px;gap:8px;flex-wrap:wrap}
#browse .catalogBar strong{font-size:clamp(26px,3.4vw,39px);font-weight:750;letter-spacing:-.045em;line-height:1.18}
#studioLink,#moreMusic,#localTools label,#localTools button{display:inline-flex;align-items:center;justify-content:center;min-height:40px;text-decoration:none;border-radius:25px;padding:7px 14px;color:#eee8da;font-size:13px;font-weight:620;border:1px solid #c9e8f125;background:#c9e8f109;cursor:pointer}
#studioLink{background:#e9c874;color:#251b03;border-color:transparent}
#moreMusic{list-style:none}
#moreMusic::-webkit-details-marker{display:none}
#moreMusic:after{content:"⌄";padding-left:6px;line-height:1;transform:translateY(-2px)}
#musicMenu[open] #moreMusic{color:var(--green)}
#musicMenu .options{position:absolute;top:calc(100% + 9px);right:0;z-index:10;width:min(100%,390px);background:#112b36;border:1px solid #ebdfbf2b;border-radius:19px;padding:17px;box-shadow:0 22px 56px #0008}
#musicMenu .autoLabel{display:flex;gap:10px;align-items:center;font-size:15px;font-weight:650;cursor:pointer;padding:0}
#autoMusic{margin:0;min-height:0;width:19px;height:19px;accent-color:var(--teal)}
#autoHint,#browse #musicUse,#songMissing{font-size:12px;color:#d0c7af;line-height:1.45;margin:7px 0 0}
#localTools{display:flex;gap:8px;margin:14px 0}
#localTools label{box-shadow:none}
#libraryTools{margin:0 0 11px}
.syncTop{display:flex;gap:10px;align-items:center;justify-content:space-between}
#deviceSummary,#getMusic{font-size:13px;line-height:1.3;font-variant-numeric:tabular-nums}
#deviceSummary{color:#bdd4d7}
#getMusic{background:none;border:0;color:#f2d68e;min-height:38px;padding:0 0 0 6px;text-align:right;font-weight:650;max-width:57%}
#deviceProgress{width:100%;height:4px;appearance:none;border:0;display:block;border-radius:9px;overflow:hidden;background:#203843}
#deviceProgress::-webkit-progress-bar{background:#203843}
#deviceProgress::-webkit-progress-value{background:var(--grad);border-radius:7px}
#deviceProgress::-moz-progress-bar{background:var(--teal)}
#musicFeedback,#musicProg{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#f9cd95;font-size:12px;line-height:1.4;margin:8px 0}
#musicFeedback:empty,#musicProg:empty{display:none}
#browse #findTitle{padding:10px 15px 10px 43px;border-radius:14px;min-height:46px;border-color:var(--line);background:#a1dfed09 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='21' height='21' viewBox='0 0 24 24' fill='none' stroke='%2398bbc0' stroke-width='1.8' stroke-linecap='round'%3E%3Ccircle cx='10' cy='10' r='7'/%3E%3Cpath d='m16 16 5 5'/%3E%3C/svg%3E") no-repeat 13px center}
#findTitle::placeholder{color:#92adb6}
#browse #trackFilters{display:flex;gap:6px;flex-wrap:wrap;margin:11px 0 9px}
#trackFilters button{background:transparent;border:none;border-radius:24px;padding:6px 16px;min-height:36px;color:#a2bcc7}
#trackFilters button[aria-pressed=true]{color:#0a2a2d;background:#f5ecd5}
#browse #songs li.trackRow{min-height:68px;padding:3px 0}
#browse #songs .rowPlay{min-height:60px;padding:4px;gap:14px;border-radius:14px}
#browse #songs .playing .rowPlay{background:#efca6b0f}
#browse #songs .rowPlay .thumb{flex:0 0 48px;height:48px;border-radius:10px;background:radial-gradient(circle at var(--sun) 42%,#fff0b9 0 15%,transparent 16%),linear-gradient(164deg,hsl(var(--h) 54% 28%),hsl(calc(var(--h) + 45) 79% 69%) 57%,#f4ad6d 70%);box-shadow:inset 0 0 0 1px #ffffff20}
#browse .thumb:before,#browse .thumb:after{content:"";position:absolute;height:55%;width:125%;bottom:-13%;left:-12%;clip-path:polygon(0 32%,25% 5%,45% 41%,66% 26%,100% 0,100% 100%,0 100%);background:hsl(var(--h) 48% 23%)}
#browse .thumb:after{background:#041825b0;transform:scaleX(-1) translateY(6px)}
#browse #songs .trackRow .rowPlay b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:#f0f8fa;font-weight:620;font-size:15px;letter-spacing:-.015em}
#browse #songs .rowPlay .artName{color:#a1b9c2;font-size:13px}
#browse #songs .playing .rowPlay b{color:#edcc78}
#browse #songs .rowPlay .how{display:flex;align-items:center;justify-content:flex-end;gap:9px;font-size:12px;flex-basis:87px;white-space:nowrap}
#browse #songs .rowPlay .how svg{width:28px;height:28px;padding:6px;flex:none;background:#f4e4bc0d;border-radius:50%;color:#f4efe1}
#browse #songs .rowPlay .how.saved{color:#e0c685}
@media(hover:hover){#browse #songs .rowPlay:hover,#deck button:not(#toggleSong):hover,nav button:hover,#moreMusic:hover{background:#eee0bd10}#studioLink:hover,#deck #toggleSong:hover{filter:brightness(1.12)}#getMusic:hover{text-decoration:underline}}
@media(min-width:861px){nav button{flex-direction:row;gap:10px;font-size:14px;min-height:50px}}
@media(min-width:741px) and (max-height:750px){#deck{gap:8px;padding:16px;top:10px}#vinyl{width:min(90%,32dvh)}}
@media(min-width:741px) and (max-height:615px){#deck{position:relative}}
@media(max-width:740px){
 #studio{padding:0 0 20px;max-width:610px}
 #deck{top:0;z-index:12;display:grid;grid-template-columns:62px minmax(0,1fr);gap:3px 14px;padding:12px 16px 9px;border:0;border-bottom:1px solid #e8ce8d29;border-radius:0 0 21px 21px;box-shadow:0 12px 21px #03101a5c;background:linear-gradient(110deg,#133942,#0b202b)}
 #vinyl{width:61px;border-radius:9px;margin:0}
 #deck .ribbon{display:none}
 #deck .trackHead{padding:0;min-width:0}
 #deck .mixcontrols,#deck .timers,#mixHint,#deck .trackHead+div{grid-column:1/-1}
 #deck .mixcontrols{max-width:335px}
 #deck #toggleSong{width:47px;height:47px}
 #deck #toggleSong svg{width:23px;height:23px}
 #deck .timers{margin-top:-3px;line-height:1;font-size:10px}
 #deck #mixRange{height:19px}
 #trackName{font-size:18px}#trackArtist{font-size:13px}
 #deck:has(#ytBox:not([hidden])){display:flex;position:relative}
 #browse{padding:16px 16px 32px}
 #browse .catalogBar{margin:0 0 4px}
 #browse .catalogBar strong{font-size:27px}
 #studioLink,#moreMusic{font-size:12px;min-height:38px;padding:6px 12px}
 #libraryTools{margin-bottom:7px}
 #deviceSummary,#getMusic{font-size:12px}
 #browse #trackFilters{margin:8px 0 5px}
 #trackFilters button{font-size:13px;padding:6px 13px}
 #browse #songs li.trackRow{min-height:62px}
 #browse #songs .rowPlay{gap:10px;min-height:54px;padding-inline:0}
 #browse #songs .rowPlay .thumb{flex-basis:41px;height:41px}
 #browse #songs .rowPlay .how{flex-basis:71px;gap:5px;font-size:11px}
 #browse #songs .rowPlay .how svg{width:23px;height:23px;padding:4px}
 #browse #songs .trackRow .rowPlay b{font-size:14px}
 #browse #songs .rowPlay .artName{font-size:12px}
}
@media(max-width:370px){#browse{padding:12px 10px 26px}#browse .catalogBar strong{font-size:23px}#studioLink,#moreMusic{padding:5px 8px}#trackFilters button{padding:4px 10px}#browse #songs .rowPlay .how svg{display:none}#browse #songs .rowPlay .how{flex-basis:48px}header{padding-inline:10px}}
@media(max-height:550px) and (max-width:740px){#deck{position:relative}}
@media(prefers-reduced-motion:reduce){#deck *,#deck *:before{animation:none!important;transition:none!important}}
header h1:before{display:block;background:var(--grad);border-radius:0;box-shadow:none;-webkit-mask:url("data:image/svg+xml,%3Csvg width='36' height='36' viewBox='0 0 36 36' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M17 2v17L4 21zM20 6l11 14-11-1zM2 24h32l-6 5H8zM1 33q4-3 8-1t9 0 9 0 8 0v3H1z'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg width='36' height='36' viewBox='0 0 36 36' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M17 2v17L4 21zM20 6l11 14-11-1zM2 24h32l-6 5H8zM1 33q4-3 8-1t9 0 9 0 8 0v3H1z'/%3E%3C/svg%3E") center/contain no-repeat}
@media(max-width:400px){header h1:before{display:none}}
#deck #favoriteSong[aria-pressed=true] svg{fill:#ffb095;color:#ffb095}
#deck .trackHead{gap:3px}
#browse .thumb.liked{outline:2px solid #ffb095;outline-offset:1px}
#miniControls{display:flex;align-items:center;gap:5px;min-width:0;flex:1}
#miniControls button{display:flex;align-items:center;justify-content:center;min-height:42px;padding:0 9px;border:0;background:transparent;color:var(--teal)}
#miniControls button svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-linejoin:round;stroke-width:1.6}
#miniControls #miniTitle{display:block;padding:0 4px;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:15px}
#miniControls #miniTitle:before{content:"♫";margin-right:9px}
header:has(#miniControls:not([hidden])) h1{display:none}
@media(max-width:740px){
 #deck .trackHead button{min-width:34px}
 #deck .trackHead button svg{width:20px}
 #browse #trackFilters{gap:4px;justify-content:space-between}
 #trackFilters button{flex:auto;font-size:12px;padding:4px 9px}
}
@media(max-width:390px){#trackFilters button{font-size:11px;padding:3px 6px}}
@media(max-width:355px){#deck #muteSong{display:none}#trackFilters button{font-size:10px;padding:4px}}
`;
document.head.appendChild(localStyles);document.head.appendChild($('worldStyle'));
const newEl=(tag,id,cls)=>{const el=document.createElement(tag);el.id=id;if(cls)el.className=cls;return el;};
const waterView=newEl('section','v-water','view');
$('v-map').after(waterView);
document.querySelector('#mainNav').prepend(document.querySelector('#mainNav [data-v=music]'));
const waterButton=document.createElement('button');
waterButton.dataset.v='water';
waterButton.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6q3 -3 6 0t6 0t8 0M2 12q3 -3 6 0t6 0t8 0M2 18q3 -3 6 0t6 0t8 0"/></svg><span></span>';
document.querySelector('#mainNav [data-v=map]').after(waterButton);
const avatarButton=newEl('button','who');
document.querySelector('#app>header').appendChild(avatarButton);
const photos=LS.get('ff.profile.photos',{})||{};
function badge(key) {
  const photo=photos[key];
  return '<span class="ava '+key+'">'+(typeof photo==='string'&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(photo)?'<img src="'+photo+'" alt=""/>':esc(Array.from(profiles[key])[0].toUpperCase()))+'</span>';
}
function renderProfiles(){
  document.querySelectorAll('.addListener').forEach(f=>{
   const i=f.querySelector('input');i.placeholder=tr('Your name','Tu nombre');i.setAttribute('aria-label',i.placeholder);
   f.querySelector('button').textContent=tr('Create profile','Crear perfil');
  });
  const row=Object.keys(profiles).map(key=>'<button type="button" aria-label="'+esc(profiles[key])+'" data-person="'+key+'" aria-pressed="'+(plist===key)+'">'+badge(key)+'<span>'+esc(profiles[key])+'</span></button>').join('');
  document.querySelectorAll('.people').forEach(box=>{
    box.innerHTML=row;
    box.querySelectorAll('button').forEach(btn=>btn.onclick=()=>useProfile(btn.dataset.person));
  });
  avatarButton.innerHTML=badge(plist)+'<span class="listenerName">'+esc(profileName())+'</span>';
  avatarButton.setAttribute('aria-label',profileName()+' · '+tr('Profiles and settings','Perfiles y ajustes'));
  $('photoLabel').textContent=tr('Choose photo for ','Elegir foto para ')+profileName();
  $('removePhoto').hidden=!photos[plist];
  $('profileHelp').textContent=tr('Photos and personal songs stay on this device. All profiles can save the full shared library once per device.','Las fotos y canciones personales se guardan en este dispositivo. Todos los perfiles pueden guardar toda la biblioteca una vez por dispositivo.');
}
function useProfile(key){
  if(!Object.hasOwn(profiles,key)||importing)return;
  genreChoice='all';if($('genres'))$('genres').value='all';filterMode='all';searchFor='';$('findTitle').value='';updateTrackLabels();
  $('photoFeedback').textContent='';
  if(plist!==key){
    if(selected?.song&&!isSharedTrack(selected.song))closeMix(); // the music goes on when somebody else picks up the phone
    plist=key;LS.set('ff.plist',key);$('musicProg').textContent='';
  }
  songs=visibleSongs(deviceSongs);renderProfiles();renderSongs();renderShared();loadSongs();
}
function keepPhoto(key,src){
  const next={...photos};if(src)next[key]=src;else delete next[key];
  try {localStorage.setItem('ff.profile.photos',JSON.stringify(next));if(src)photos[key]=src;else delete photos[key];renderProfiles();
    $('photoFeedback').textContent=profiles[key]+' · '+(src?tr('Photo saved on this device','Foto guardada en este dispositivo'):tr('Photo removed','Foto eliminada'));
  }catch{ $('photoFeedback').textContent=tr('No space to save this photo.','No hay espacio para guardar esta foto.'); }
}
async function readPicture(input){
  const key=plist,file=input.files[0];input.value='';if(!file)return;
  const src=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=src;await img.decode();
    const side=Math.min(img.naturalWidth,img.naturalHeight);
    if(!side)throw Error('image');
    const c=document.createElement('canvas');c.width=c.height=320;
    c.getContext('2d').drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,320,320);
    keepPhoto(key,c.toDataURL('image/jpeg',.83));
  }catch{$('photoFeedback').textContent=tr('Choose a photo this browser can open, such as JPG or PNG.','Elija una imagen compatible, como JPG o PNG.');}
  finally{URL.revokeObjectURL(src);}
}
const staticHelp=setup.querySelectorAll('h3');
const savedHelp=Array.from(staticHelp).slice(-2).map(h=>[h,h.nextElementSibling]);
setup.innerHTML=`<h2 id="settingsName"></h2>
<div class="card ocean-card" id="wholePack">
  <div class="ocean-label" id="packTitle"></div>
  <p class="small mute" id="packHint"></p>
  <div class="actionPair"><button class="primary" id="dlBtn"></button><button id="updatePack"></button></div>
  <div class="bar"><i id="dlBar"></i></div>
  <p class="small" role="status" id="packStatus"></p>
  <div id="packStats"></div>
  <p class="small mute" id="packLibrary"></p>
  <button id="seeTracks"></button>
  <button hidden id="stopPack"></button>
  <p class="small mute" id="storageRoom"></p>
</div>
<div class="card" id="profileCard">
  <div id="profileTitle" class="ocean-label"></div>
  <div class="people"></div>
  <div class="row"><label id="pickPicture"><span id="photoLabel"></span><input id="headshot" type="file" accept="image/*"></label><button id="removePhoto"></button></div>
  <p role="status" class="small" id="photoFeedback"></p><p class="small mute" id="profileHelp"></p>
</div>
<div class="card" id="installTips"></div>
<details class="card sourceNotes"><summary id="creditTitle"></summary><div id="references" class="small mute"></div></details>
<details class="card sourceNotes"><summary id="manageLabel"></summary><p id="cleanHint" class="small"></p><button id="dlClear"></button></details>`;
$('references').innerHTML='<p>© <a href="https://www.openstreetmap.org/copyright" rel="noopener" target="_blank">OpenStreetMap contributors</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/" rel="noopener" target="_blank">ODbL 1.0</a> · <a href="https://github.com/plw2026/herradura-fishing/blob/gh-pages/app.js" rel="noopener" target="_blank">Regional data · 2026-12-21</a></p>';
for(const [h,box] of savedHelp){$('references').append(h,box);}
$('references').querySelectorAll('p').forEach(p=>{
  if(p.textContent.includes('EOxCloudless'))p.innerHTML='<a href="https://maps.eox.at/" target="_blank" rel="noopener noreferrer">EOxCloudless</a> 2025 · EOX IT Services GmbH · Contains modified Copernicus Sentinel data 2025. CC BY-NC-SA 4.0. Esri World Imagery online only.';
});
$('headshot').onchange=e=>readPicture(e.target);
$('removePhoto').onclick=()=>{if(confirm(tr('Remove the profile photo for ','¿Eliminar la foto de ')+profileName()+'?'))keepPhoto(plist,null);};
avatarButton.onclick=()=>{selectView('setup');$('profileCard').scrollIntoView({block:'center'});};
musicView.querySelector('.seg').outerHTML='<div class="people"></div>';
$('sharedCard').innerHTML='<div id="songSummary" class="ocean-label"></div><p id="songMissing" class="small mute"></p><button id="toSettings"></button>';
$('sharedCard').nextElementSibling.id='localHint';
$('sharedCard').innerHTML+='<input type="search" id="findTitle" autocomplete="off" maxlength="160"><div id="trackFilters"><button id="show_all"></button><button id="show_saved"></button><button id="show_stars"></button><button id="show_online"></button></div>';
$('findTitle').oninput=e=>{searchFor=e.target.value;renderSongs();};
for(const key of ['all','saved','stars','online'])$('show_'+key).onclick=()=>{filterMode=key;lineup=[];atSong=-1;updateTrackLabels();renderSongs();};
$('seeTracks').onclick=()=>{genreChoice='all';if($('genres'))$('genres').value='all';filterMode='all';searchFor='';$('findTitle').value='';updateTrackLabels();selectView('music');renderSongs();};
$('toSettings').onclick=()=>selectView('setup');
const setText=(id,en,es)=>{$(id).textContent=tr(en,es);};
function paintLabels(){
  const nav=document.querySelector('#mainNav');
  for(const [k,en,es] of [['setup','Settings','Ajustes'],['fish','Times','Horas']]){
    const el=nav.querySelector('[data-v='+k+']');
    const t=el.lastChild;
    if(t.nodeType===3)t.nodeValue=tr(en,es);
  }
  waterButton.querySelector('span').textContent=tr('Water','Mar');
  setText('settingsName','Settings','Ajustes');
  setText('packTitle','Offline on this device','Sin conexión en este dispositivo');
  setText('dlBtn','Download all','Descargar todo');setText('updatePack','Update','Actualizar');setText('stopPack','Stop','Detener');
  setText('packHint','Download all saves maps, forecasts, the playlist and available audio on this device. Update checks for new files. Keep the app open on Wi-Fi.','Descargar todo guarda mapas, pronóstico, lista y audio disponible en este dispositivo. Actualizar busca nuevos archivos. Mantenga la aplicación abierta con wifi.');
  setText('profileTitle','Profiles','Perfiles');setText('removePhoto','Remove photo','Quitar foto');
  setText('toSettings','Settings','Ajustes');

  setText('creditTitle','Map sources and limits','Fuentes y límites del mapa');setText('manageLabel','Manage map storage','Gestionar mapas');
  setText('cleanHint','Clears offline maps only. Your photos, songs and saved spots stay on this device.','Borra solo los mapas. Conserva las fotos, la música y los puntos guardados.');
  setText('dlClear','Delete maps','Borrar mapas');
  $('installTips').innerHTML='<b>'+tr('Before leaving shore','Antes de salir')+'</b><p class="small mute">'+tr('Install from Safari → Share → Add to Home Screen, or use Chrome → Install app. Open the home screen icon first and download there on each phone. Test in airplane mode. A different browser or private tab can have separate storage.','En Safari use Compartir → Agregar a inicio, o en Chrome → Instalar aplicación. Abra el ícono y descargue allí en cada teléfono. Pruebe en modo avión. Cada navegador puede guardar datos por separado.')+'</p>';
  renderProfiles();updateTrackLabels();renderSongs();renderShared();renderSaved();renderWater();
}


/* Three fixed locations keep GPS coordinates private. Model times are UTC seconds. */
const seaZones=[
  ['Herradura','Herradura',9.61,-84.71],
  ['Outer gulf','Golfo',9.58,-84.86],
  ['Offshore','Mar abierto',9.33,-84.96]
];
const feeds={
  sea:['https://marine-api.open-meteo.com/v1/marine','wave_height,wave_direction,wave_period,swell_wave_height,swell_wave_direction,swell_wave_period,wind_wave_height,wind_wave_direction,wind_wave_period,sea_surface_temperature,ocean_current_velocity,ocean_current_direction,sea_level_height_msl'],
  sky:['https://api.open-meteo.com/v1/forecast','temperature_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation,precipitation_probability,visibility,pressure_msl,weather_code,cloud_cover,uv_index']
};
let waterZone=0, horizon=0, fetchingWater=null, lastAttempt=0;
let oceanData=LS.get('ff.sea.2',{}), waterProblems=[];
const seaStamp=t=>new Intl.DateTimeFormat(document.documentElement.lang==='es'?'es-CR':'en-US',{timeZone:'America/Costa_Rica',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(t));
const hSec=()=>Math.floor(Date.now()/3600000)*3600;
const zoneName=z=>tr(seaZones[z][0],seaZones[z][1]);
function forecastURL(key) {
  const [base,fields]=feeds[key];
  const p=new URLSearchParams({latitude:seaZones.map(z=>z[2]).join(','),longitude:seaZones.map(z=>z[3]).join(','),
    hourly:fields,forecast_days:'5',timeformat:'unixtime',timezone:'GMT',cell_selection:'sea'});
  return base+'?'+p;
}
async function seaFeed(key){
  const r=await fetchT(forecastURL(key),{cache:'no-store'},23000);
  if(!r.ok)throw Error('forecast '+r.status);
  const data=await r.json();
  if(!Array.isArray(data)||data.length!==seaZones.length)throw Error('forecast data');
  const now=hSec();
  let available=0;
  for(const [i,d] of data.entries()){
    const j=d.hourly?.time?.indexOf(now);
    if(j==null||j<0||!feeds[key][1].split(',').some(k=>Number.isFinite(d.hourly[k]?.[j])))continue;
    oceanData[key+i]={at:Date.now(),lat:d.latitude,lon:d.longitude,h:d.hourly,u:d.hourly_units};
    available++;
  }
  if(available!==seaZones.length)throw Error('partial');
}
function waterUpdate(force=false){
  if(fetchingWater)return fetchingWater;
  if(OFF()||(!force&&Date.now()-lastAttempt<900000))return Promise.resolve(!waterProblems.length&&!!oceanData.sea0);
  lastAttempt=Date.now();
  fetchingWater=Promise.allSettled([seaFeed('sea'),seaFeed('sky')]).then(rs=>{
    waterProblems=rs.flatMap((r,i)=>r.status==='rejected'?[i?'weather':'ocean']:[]);
    try{localStorage.setItem('ff.sea.2',JSON.stringify(oceanData));}catch{waterProblems.push('storage');}
    return !waterProblems.length;
  }).finally(()=>{fetchingWater=null;renderWater();SeaUI.update();});
  renderWater();return fetchingWater;
}
function seaAt(feed,sec){
  const i=feed?.h?.time?.indexOf(sec);
  const read=k=>{const v=feed?.h?.[k]?.[i];return Number.isFinite(v)?v:null;};
  return read;
}
function seaFmt(value,unit='',digits=1){
  return Number.isFinite(value)?value.toFixed(digits)+(unit?' '+unit:''):'—';
}
function knots(x,unit){return x==null?'—':seaFmt(x*(unit==='kn'||unit==='kt'?1:unit==='m/s'?1.94384:1/1.852),'kn');}
const bearing=d=>d==null?'—':compass(d)+' '+Math.round(d)+'°';
function renderWater(){
  if(!waterView)return;
  const zone=seaZones[waterZone],a=oceanData['sea'+waterZone],b=oceanData['sky'+waterZone];
  const sec=hSec()+3600*horizon;
  const m=seaAt(a,sec),w=seaAt(b,sec);
  const t=tr, seaSpeed=x=>knots(x,a?.u?.ocean_current_velocity),wind=x=>knots(x,b?.u?.wind_speed_10m);
  const val=(x,unit,d=1)=>seaFmt(x,unit,d);
  const dir=(d,to=false)=>d==null?'—':(to?t('To ','Hacia '):t('From ','De '))+bearing(d);
  const metric=(n,v,k='')=>'<div class="metric"><span>'+n+'</span><strong>'+v+'</strong><span>'+k+'</span></div>';
  const wave=(title,key)=>metric(title,val(m(key+'_height'),'m'),dir(m(key+'_direction'))+' · '+val(m(key+'_period'),'s'));
  const age=[a,b].filter(Boolean).map(x=>x.at);
  const stale=!a||!b||age.some(x=>Date.now()-x>6*3600000)||waterProblems.length;
  const status=fetchingWater?t('Checking forecasts…','Consultando pronóstico…'):OFF()?(stale?t('Offline · check dates','Sin conexión · revise las fechas'):t('Offline · saved forecast','Sin conexión · pronóstico guardado')):stale?t('Partial or older forecast','Pronóstico parcial o anterior'):t('Model forecast','Pronóstico del modelo');
  const zoneButtons=seaZones.map((z,i)=>'<button data-zone="'+i+'" aria-pressed="'+(i===waterZone)+'">'+zoneName(i)+'</button>').join('');
  const tide=tideExtremes(sec*1000,sec*1000+26*3600000).slice(0,4).map(x=>'<div class="row" style="justify-content:space-between;padding:5px 0"><span>'+seaStamp(x.t)+'</span><b>'+(x.hi?t('High','Alta'):t('Low','Baja'))+' · '+val(x.h,'m',2)+'</b></div>').join('');
  const rain=w('precipitation_probability'),temp=m('sea_surface_temperature');
  const ready=[a,b].some(d=>d?.h?.time?.includes(sec));
  const dateLine=(a?t('Ocean ','Mar ')+seaStamp(a.at):t('Ocean unavailable','Mar no disponible'))+' · '+(b?t('Weather ','Tiempo ')+seaStamp(b.at):t('Weather unavailable','Tiempo no disponible'));
  let rows='';
  for(let j=0;j<72;j+=3){
    const at=hSec()+3600*j,mo=seaAt(a,at),sk=seaAt(b,at);
    if(![a,b].some(d=>d?.h?.time?.includes(at)))continue;
    rows+='<tr><td data-label="'+t('Time','Hora')+'">'+seaStamp(at*1000)+'</td><td data-label="'+t('Wave','Ola')+'">'+val(mo('wave_height'),'m')+'</td><td data-label="'+t('Period','Período')+'">'+val(mo('wave_period'),'s')+'</td><td data-label="'+t('Wind','Viento')+'">'+wind(sk('wind_speed_10m'))+'</td><td data-label="'+t('Current','Corriente')+'">'+seaSpeed(mo('ocean_current_velocity'))+'</td><td data-label="'+t('Rain','Lluvia')+'">'+val(sk('precipitation_probability'),'%',0)+'</td></tr>';
  }
  // The current API gives the destination. Meteorological wind bearings give the origin.
  // Both compass arrows show the direction of travel.
  const vector=(label,v,d,color)=>'<div class="bvDirection" style="--arrow:'+color+'"><small>'+label+'</small>'+SeaUI.compassFace(d)+'<b>'+v+'</b><span>'+(d==null?'—':t('Toward ','Hacia ')+SeaUI.shortDir(d)+' · '+Math.round(d)%360+'°')+'</span></div>';
  const current=m('ocean_current_velocity')>0?m('ocean_current_direction'):null;
  const wd=w('wind_direction_10m'), breeze=wd!=null&&w('wind_speed_10m')>0?(wd+180)%360:null;
  const forecastItem=(icon,label,n)=>'<div>'+SeaUI.ic(icon)+'<span>'+label+'</span><b>'+n+'</b></div>';
  const waveArt='<svg viewBox="0 0 180 96" aria-hidden="true"><defs><linearGradient id="bvFoam" x2=".2" y2="1"><stop stop-color="#65f6e4"/><stop offset="1" stop-color="#1479a6"/></linearGradient></defs><path fill="#229aaa" opacity=".7" d="M0 77Q19 51 60 63T123 52T180 45V96H0Z"/><path fill="url(#bvFoam)" d="M0 86C63 87 58 11 119 15Q147 17 151 38Q118 24 119 47T180 79V96H0Z"/><path d="M22 83C66 69 75 5 118 15Q144 16 151 38Q119 22 117 44C111 29 117 25 123 24Q95 20 76 47T22 83Z" fill="#c8fff7"/><g fill="none" stroke="#bbfaff" stroke-linecap="round"><path d="M48 85Q80 73 85 53T107 29M88 80Q90 73 97 72M101 58Q112 81 165 84" opacity=".7"/><path d="M146 19l6 5M132 10h3M154 44h1M112 9h1M170 67h3" stroke-width="3"/></g></svg>';
  waterView.innerHTML='<h2>'+t('Water','Mar')+'</h2><div id="zoneBar" class="seg" style="grid-template-columns:1fr 1fr 1fr">'+zoneButtons+'</div>'+

    '<div class="bvForecast"><div class="bvStamp"><b>'+seaStamp(sec*1000)+' CR</b><small>'+status+'</small></div>'+
    '<div class="bvFast">'+[0,3,6,12].map(h=>'<button data-plus="'+h+'" aria-pressed="'+(h===horizon)+'">'+(h?'+'+h+' h':t('Now','Ahora'))+'</button>').join('')+'</div>'+
        (w('weather_code')>=95?'<p class="warnbox">'+t('Thunderstorms forecast. Check official warnings.','Tormentas previstas. Consulte los avisos oficiales.')+'</p>':'')+

    (ready?'<div class="bvWaves"><div><span>'+t('Waves','Oleaje')+'</span><b>'+val(m('wave_height'),'m')+'</b><small>'+val(m('wave_period'),'s')+' · '+dir(m('wave_direction'))+'</small></div>'+waveArt+'</div>'+
    '<div class="bvDials">'+vector(t('Surface current','Corriente superficial'),seaSpeed(m('ocean_current_velocity')),current,'#87f8d9')+vector(t('Wind','Viento'),wind(w('wind_speed_10m')),breeze,'#ffd17e')+'</div>'+
    '<div class="bvStrip">'+forecastItem('temp',t('Water','Agua'),val(temp,'°C'))+forecastItem('drop',t('Rain','Lluvia'),val(rain,'%',0))+forecastItem('air',t('Gusts','Ráfagas'),wind(w('wind_gusts_10m')))+'</div>':
    '<p class="bvNo">'+t('No forecast at this hour. Try another time or reconnect.','Sin pronóstico a esta hora. Prueba otra hora o revisa tu conexión.')+'</p>')+
    '<div class="bvActions"><button id="showBed">'+SeaUI.ic('crag')+t('Seafloor','Ver fondo')+'</button>'+
        '<div class="row" style="margin:12px 0"><select id="seaHour" style="width:100%" aria-label="'+t('Forecast hour','Hora del pronóstico')+'">'+[0,3,6,12,18,24,36,48,60,72].map(n=>'<option value="'+n+'" '+(horizon===n?'selected':'')+'>'+(n?'+'+n+' h · '+seaStamp((hSec()+n*3600)*1000):t('Current hour','Hora actual'))+'</option>').join('')+'</select></div>'+

    '</div><details class="bvMore"><summary>'+t('All readings and sources','Todos los datos y fuentes')+'</summary><p class="small mute" id="bedState"></p>'+
        (ready?'<div class="metrics">'+
      metric(t('Water surface','Superficie del mar'),val(temp,'°C'),temp==null?'':val(temp*1.8+32,'°F'))+
      metric(t('Surface current','Corriente superficial'),seaSpeed(m('ocean_current_velocity')),dir(m('ocean_current_direction'),true))+
      wave(t('Waves','Oleaje'),'wave')+wave(t('Swell','Mar de fondo'),'swell_wave')+
      wave(t('Wind waves','Olas de viento'),'wind_wave')+
      metric(t('Sea level','Nivel del mar'),val(m('sea_level_height_msl'),'m',2),t('Global mean datum','Media global'))+
      metric(t('Wind','Viento'),wind(w('wind_speed_10m')),dir(w('wind_direction_10m')))+metric(t('Gusts','Ráfagas'),wind(w('wind_gusts_10m')),t('Pressure ','Presión ')+val(w('pressure_msl'),'hPa',0))+
      metric(t('Rain chance','Prob. de lluvia'),val(rain,'%',0),val(w('precipitation'),'mm'))+
      metric(t('Air visibility','Visibilidad aérea'),val(w('visibility')==null?null:w('visibility')/1000,'km'),t('Clouds ','Nubes ')+val(w('cloud_cover'),'%',0))+
      metric(t('Air temperature','Temperatura del aire'),val(w('temperature_2m'),'°C'))+metric(t('UV index','Índice UV'),val(w('uv_index')))+
      '</div>':'<p>'+t('No forecast for this hour. Connect and use Settings → Update.','Sin pronóstico para esta hora. Conéctese y use Ajustes → Actualizar.')+'</p>')+
    '<p class="small mute">'+t('Last received · ','Última consulta · ')+dateLine+'</p><p class="small mute">'+t('A dash means no measurement is available. Coastal models can miss local conditions. For planning only. Use official charts and marine alerts.','Un guion indica datos no disponibles. Los modelos costeros son aproximados. Solo para planificación. Consulte cartas y avisos oficiales.')+'</p></details>'+

    '</div>'+
    (rows?'<div class="card"><div class="ocean-label">'+t('Next 72 hours','Próximas 72 horas')+'</div><details class="bvMore"><summary>'+t('Hourly table','Tabla por hora')+'</summary><div class="seaFlow"><table><thead><tr>'+[t('Time','Hora'),t('Wave','Ola'),t('Period','Período'),t('Wind','Viento'),t('Current','Corriente'),t('Rain','Lluvia')].map(n=>'<th>'+n+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div></details></div>':'')+
    '<div class="card"><div class="ocean-label">'+t('Herradura · Estimated tides','Herradura · Mareas estimadas')+'</div>'+tide+'<p class="small mute">'+t('Local tide estimate. Its reference level differs from the global sea level above.','Estimación local con referencia distinta del nivel medio global.')+'</p></div>'+
    '<p class="small mute"><a href="https://open-meteo.com/en/docs/marine-weather-api" target="_blank" rel="noopener">Open-Meteo</a> · Météo-France / Copernicus Marine · ECMWF · DWD · NOAA · CC BY 4.0</p>';
  $('zoneBar').querySelectorAll('button').forEach(btn=>btn.onclick=()=>{waterZone=+btn.dataset.zone;renderWater();});
  $('seaHour').onchange=e=>{horizon=+e.target.value;renderWater();};
  waterView.querySelectorAll('[data-plus]').forEach(el=>el.onclick=()=>{horizon=+el.dataset.plus;renderWater();});
  $('showBed').onclick=()=>{follow=false;SeaUI.dismiss();selectView('map');setBase('sea');LS.set('ff.layers',opts);map.setView([zone[2],zone[3]],10);};
  renderBedStatus();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&waterView.classList.contains('show')){renderWater();waterUpdate();}});
setInterval(()=>{if(!document.hidden&&waterView.classList.contains('show')){renderWater();waterUpdate();}},3600000);


/* The sea floor map is part of the app now (sea-map.js), so there is nothing to fetch here. */
function renderBedStatus(){const el=$('bedState');if(el)el.textContent=tr('Saved with the app. GMRT, GEBCO and GSHHG data. For planning only.','Guardado con la aplicación. Datos de GMRT, GEBCO y GSHHG. Solo para planificar.');}


/* A device-wide transfer. Failed groups do not prevent the other groups from running. */
let dlRunning=false,stopSync=false;
const controlNames={
  Music:['Music','Música'],App:['Offline app','Aplicación'],Water:['Water & weather','Mar y tiempo'],Bed:['Sea floor map','Mapa del fondo'],
  Rocks:['Reefs & sea marks','Arrecifes y señales'],Sat:['Satellite 2025','Satélite 2025']
};
const groups=Object.keys(controlNames);
const stats=LS.get('ff.device.sync',{})||{};
function statusRow(key,msg,state){
  stats[key]={msg,state};
  const item=$('stat'+key);
  if(item){item.textContent=msg;item.parentElement.firstElementChild.className=state;}
}
function packRows(){
  $('packStats').innerHTML=groups.map(k=>'<div class="packRow"><i></i><b>'+tr(...controlNames[k])+'</b><span id="stat'+k+'">—</span></div>').join('');
  for(const k of groups){
    const prev=stats[k];
    if(prev)statusRow(k,prev.msg,prev.state);
  }
  renderShared();
}
function groupURLs(kind){
  const list=[8,9,10,11,12].flatMap(z=>tilesFor(z,BOX));
  const [n]=dest(HOME.lat,HOME.lon,SAT_KM,0),[s]=dest(HOME.lat,HOME.lon,SAT_KM,180);
  const [,e]=dest(HOME.lat,HOME.lon,SAT_KM,90),[,w]=dest(HOME.lat,HOME.lon,SAT_KM,270);
  return list.concat(tilesFor(13,{n,s,e,w}),tilesFor(14,{n,s,e,w})).map(c=>SAT(...c));
}
const plan={Sat:groupURLs('Sat')};
const showCount=(a,b)=>a+'/'+b;
async function transferTiles(key,force,report){
  const c=await openCache();
  if(!c)throw Error('cache');
  const urls=plan[key],existing=new Set((await c.keys()).map(x=>x.url));
  let index=0,done=0,ok=0,stale=0,errors=0,blocked=false,quota=false;
  async function worker(){
    while(index<urls.length&&!stopSync&&!OFF()&&!blocked){
      const url=urls[index++],have=existing.has(url);
      try{
        if(force||!have){
          const r=await fetchT(url,{cache:force?'no-cache':'default',mode:'cors'},15000);
          if(r.status===429||r.status===403)blocked=true;
          if(!r.ok) throw Error('tile');
          const data=await r.blob();
          if(!data.size||/^(?:text|application\/(?:xml|json))/.test(data.type))throw Error('image');
          const prefix=new Uint8Array(await data.slice(0,12).arrayBuffer());
          if(!(prefix[0]===137&&prefix[1]===80||prefix[0]===255&&prefix[1]===216||prefix[0]===82&&prefix[8]===87))throw Error('image');
          await c.put(url,new Response(data,{headers:{'Content-Type':data.type}}));
          existing.add(url);
        }
        ok++;errors=0;
      }catch(err){
        if(have)stale++;
        if(err.name==='QuotaExceededError'){blocked=true;quota=true;}
        if(++errors>=10)blocked=true;
      }
      done++;if(done%5===0||done===urls.length)report(showCount(ok,urls.length),done/urls.length);
    }
  }
  await Promise.all(Array.from({length:key==='Sat'?3:5},worker));
  const count=urls.filter(u=>existing.has(u)).length;
  LS.set('ff.satDl',count===urls.length);
  if(map?.hasLayer(satLayer))satLayer.redraw();
  return [ok===urls.length,showCount(count,urls.length)+(quota?tr(' · Storage full',' · Sin espacio'):ok!==urls.length&&force&&count?tr(' · Refreshed ',' · Al día ')+ok:blocked?tr(' · Retry later',' · Reintentar'):'')];
}
function flagButtons(b){
  $('dlBtn').disabled=b;$('updatePack').disabled=b;$('dlClear').disabled=b;
  $('stopPack').hidden=!b;$('addSongs').disabled=b;paintTools();
}
async function checkAppFiles() {
  if(!navigator.serviceWorker || !window.caches)return [false,tr('Use installed app','Abra la aplicación instalada')];
  const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('app')),20000))]);
  const keys=(await caches.keys()).filter(n=>n.startsWith('ff-shell-v')).sort((a,b)=>parseInt(b.slice(10))-parseInt(a.slice(10)));
  const files=['index.html','app.js','i18n.js','leaflet.js','leaflet.css','manifest.webmanifest'];
  for(const k of keys){
    const c=await caches.open(k);
    const found=await Promise.all(files.map(f=>c.match(f,{ignoreSearch:true})));
    if(reg.active && found.every(r=>r?.ok))return [true,tr('Ready','Lista')];
  }
  return [false,tr('Reopen online','Abrir con internet')];
}
async function deviceSync(force) {
  if(dlRunning||importing||shBusy){toast(tr('A download is already running.','Ya hay una descarga activa.'));return;}
  if(OFF()){setText('packStatus','Connect to Wi-Fi, then try again. Saved files are still available.','Conéctese a wifi e intente de nuevo. Los archivos guardados siguen disponibles.');return;}
  dlRunning=true;stopSync=false;flagButtons(true);
  let wake=null;
  const steps={}, failed=[];
  const tick=()=>{$('dlBar').style.width=Math.min(100,Math.round(Object.values(steps).reduce((x,y)=>x+y,0)*100/groups.length))+'%';};
  for(const k of groups)statusRow(k,tr('Waiting','En espera'),'');
  setText('packStatus','Saving on this device. Keep the app open.','Guardando en este dispositivo. Mantenga la aplicación abierta.');
  tick();
  const task=async(k,fn)=>{
    if(stopSync)return;
    const say=(msg,frac=0)=>{steps[k]=frac;statusRow(k,msg,'active');tick();};
    say(tr('Checking…','Consultando…'));
    let ok=false,txt=tr('Retry','Reintentar');
    try{[ok,txt]=await fn(say);}catch(e){if(e.name==='QuotaExceededError')txt=tr('Storage full','Sin espacio');}
    if(!ok)failed.push(k);
    statusRow(k,txt,ok?'good':'bad');steps[k]=1;tick();
    LS.set('ff.device.sync',stats);
  };
  try{
    navigator.storage?.persist?.().catch(()=>{});
    try{wake=await navigator.wakeLock?.request('screen');}catch{}
    try{navigator.serviceWorker?.getRegistration().then(reg=>reg?.update()).catch(()=>{});}catch{}
    await Promise.allSettled([
      task('Music',syncAllSongs),task('App',checkAppFiles),
      task('Water',async()=>{const ok=await waterUpdate(true);return [ok,ok?seaStamp(Date.now()):tr('Partial · retry','Parcial · reintentar')];}),
      task('Bed',async()=>{try{await KWSea.load();await KWSea.relief();return [true,tr('Part of the app','Parte de la aplicación')];}catch{return [false,tr('Reopen online','Abrir con internet')];}}),
      task('Rocks',async()=>{
        let result, backup=false;
        try{result=await fetchRocks();}
        catch(err){if(stopSync)return [false,tr('Stopped','Detenido')];result=reefFallback();backup=true;}
        drawRocks();
        const [count,date]=result;
        const source=backup?tr('saved map','mapa guardado'):tr('mapped','en mapa');
        return [true,count+' '+source+' · '+date.slice(0,10)];
      }),
      task('Sat',fn=>transferTiles('Sat',force,fn))
    ]);
    for(const k of groups)if(steps[k]!==1){statusRow(k,tr('Pending','Pendiente'),'bad');if(!failed.includes(k))failed.push(k);}
    const success=!failed.length&&!stopSync;
    const last={at:Date.now(),ok:success,failed};
    LS.set('ff.pack.last',last);LS.set('ff.device.sync',stats);
    $('packStatus').textContent=stopSync?tr('Stopped. Download all resumes missing files.','Detenido. Descargar todo reanuda lo pendiente.'):
      success?(playlistCounts().online?tr('Maps saved · Music incomplete','Mapas guardados · Falta música'):tr('Saved offline · ','Guardado sin conexión · ')+seaStamp(last.at)):
      tr('Some items need another try. Saved copies were kept. ','Algunos elementos siguen pendientes. Conservamos las copias guardadas. ')+failed.map(k=>tr(...controlNames[k])).join(' · ');
  }finally{
    dlRunning=false;flagButtons(false);
    if(wake)wake.release().catch(()=>{});
    checkSaved();renderSpots();renderWater();
  }
}
$('dlBtn').onclick=()=>deviceSync(false);
$('updatePack').onclick=()=>deviceSync(true);
$('stopPack').onclick=()=>{stopSync=true;setText('packStatus','Finishing active files…','Terminando archivos activos…');};
$('dlClear').onclick=async()=>{
  if(dlRunning||!confirm(tr('Delete saved map layers from this device?','¿Borrar los mapas guardados de este dispositivo?')))return;
  try{await caches.delete(TILE_CACHE);}catch{return;}
  LS.set('ff.areas',[]);
  elevMem.clear();LS.set('ff.maps',null);LS.set('ff.z12',false);LS.set('ff.osmrocks',[]);LS.set('ff.reef.date','');LS.set('ff.pack.last',null);
  for(const k of ['Rocks','Sat'])statusRow(k,'—','');
  LS.set('ff.device.sync',stats);
  try{reefFallback();}catch{}
  drawRocks();drawFound();renderSpots();checkSaved();setText('packStatus','Saved maps cleared.','Se borraron los mapas guardados.');
};
function mapPill(){
  const p=$('mappill'),ok=savedInfo?.ok;
  p.textContent=ok?tr('Maps saved','Mapas guardados'):tr('Sea map ready','Mapa del mar listo');
  p.className='pill ok';
}
let savedInfo=null;
function renderSaved(){
  packRows();mapPill();
  const banner=$('offBanner');
  if(banner){
    banner.classList.toggle('show',!!(OFF()&&savedInfo&&!savedInfo.ok));
    banner.textContent=tr('No signal. The sea map works. Some land photos are not saved.','Sin señal. El mapa del mar funciona. Faltan algunas fotos de tierra.');
  }
  if(!dlRunning&&!$('packStatus').textContent){
    const last=LS.get('ff.pack.last',null);
    if(last && last.ok)$('dlBar').style.width='100%';
    $('packStatus').textContent=last?(last.ok?tr('Last download · ','Última descarga · '):tr('Last attempt · ','Último intento · '))+seaStamp(last.at):tr('Ready for your first download.','Listo para descargar.');
  }
}
async function checkSaved(){
  try{
    const c=await openCache();const keys=new Set(c?(await c.keys()).map(r=>r.url):[]);
    const count=k=>plan[k].reduce((n,u)=>n+Number(keys.has(u)),0);
    savedInfo={ok:count('Sat')===plan.Sat.length};
    if(!dlRunning){
      const previous=LS.get('ff.osmrocks',[]).length;
      if(!previous&&stats.Rocks?.state==='good')statusRow('Rocks','—','');
      for(const k of ['Sat']){
        const have=count(k);
        if(stats[k]?.state!=='bad'||!stats[k]?.msg?.startsWith(String(have)+'/'))statusRow(k,showCount(have,plan[k].length),have===plan[k].length?'good':'');
      }
      statusRow('Bed',tr('Part of the app','Parte de la aplicación'),'good');
      const estimate=await navigator.storage?.estimate?.();
      if(estimate?.quota)$('storageRoom').textContent=((estimate.quota-estimate.usage)/1073741824).toFixed(1)+tr(' GB available to this app',' GB disponibles para esta aplicación');
    }
  }catch{}
  renderSaved();
}



for (const e of ['online','offline']) addEventListener(e, () => {
  netPill();renderSaved();renderSongs();if(map)setBase(opts.base);renderWater();
  if(!OFF()&&waterView.classList.contains('show'))waterUpdate(true);
});
/* ---------- start ---------- */
document.querySelectorAll('#mainNav button').forEach(b => b.onclick = () => selectView(b.dataset.v));
$('studioBack').onclick=()=>selectView('music');
$('studioMusicLink').onclick=e=>{e.preventDefault();selectView('music')};
mountDeck();KikeWorld.rain();miniControls();window.KWApp={
 song:()=>selected?.track||songs[0]&&libraryTrack(songs[0],0)||null,item:()=>selected,playing:()=>!!started,toggle:()=>togglePlay(),profile:()=>profileName(),hasSound:()=>source==='file'||source==='sc'||!!selected?.song||!!selected?.remote||!!selected?.sc,step:d=>step(d),jump,clock:clockValues,
 shuffle:v=>{if(v!==undefined)setShuffle(v);return shuffle;},repeat:v=>{if(v){repeat=v;LS.set('ff.repeat',v);playerLabels();}return repeat;},mute:v=>{if(v!==undefined)setMute(v);return muted;},
 all:tracksNow,genre:genreName,genreId,genreNames:()=>KikeWorld.groupNames.map((n,i)=>KikeWorld.label(i,document.documentElement.lang==='es')),setGenre:(t,n)=>{ownGenres[t.video||t.label]=n;LS.set('kw.genres',ownGenres);renderSongs();},
 play:playList,video:x=>{lineup=[x];atSong=0;plain=null;queueName='';startItem(x);},queue:()=>({list:lineup,at:atSong,name:queueName}),next:()=>{if(repeat==='one')return null;for(let n=1;n<=lineup.length;n++){const x=lineup[(atSong+n)%lineup.length];if(x&&(x.song||x.remote||x.sc))return x.key===selected?.key?null:x;}return null;},
 playAt:i=>{if(lineup[i]){atSong=i;startItem(tracksNow().find(x=>x.key===lineup[i].key)||lineup[i]);}},enqueue:(x,now)=>{if(!lineup.length){playList([x],x.key,'');return;}if(now)lineup.splice(atSong+1,0,x);else lineup.push(x);if(plain)plain.push(x);document.dispatchEvent(new Event('kw:music'));},unqueue:i=>{if(i===atSong||!lineup[i])return;lineup.splice(i,1);if(i<atSong)atSong--;document.dispatchEvent(new Event('kw:music'));},
 users:()=>Object.keys(profiles).map(id=>({id,name:profiles[id],photo:photos[id]||'',me:id===plist})),user:()=>plist,useUser:useProfile,
 addUser:name=>{const n=String(name||'').normalize('NFC').replace(/[\x00-\x1f\x7f]/g,'').trim().replace(/\s+/g,' ').slice(0,32);if(!n)return false;const old=Object.keys(profiles).find(k=>profiles[k].toLowerCase()===n.toLowerCase());if(old){useProfile(old);return true;}const id='u'+[...crypto.getRandomValues(new Uint8Array(8))].map(b=>b.toString(16).padStart(2,'0')).join(''),names=Object.fromEntries(userEntries());names[id]=n;LS.set('kw.listeners',names);profiles[id]=n;useProfile(id);return true;},
 nameUser:(id,name)=>{const n=String(name||'').replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,32);if(!n||!Object.hasOwn(profiles,id))return false;profiles[id]=n;LS.set('kw.names',{...(LS.get('kw.names',{})||{}),[id]:n});renderProfiles();renderSongs();return true;},
 dropUser:id=>{if(!Object.hasOwn(profiles,id)||Object.keys(profiles).length<2)return false;LS.set('kw.gone',[...new Set([...(LS.get('kw.gone',[])||[]),id])]);delete profiles[id];if(plist===id)useProfile(Object.keys(profiles)[0]);else{renderProfiles();renderSongs();}return true;},
 photo:()=>$('headshot').click(),addFiles:()=>$('addSongs').click(),
 likedKeys:(u=plist)=>{const v=LS.get('ff.favorites.'+u,[]);return Array.isArray(v)?v:[];},liked:(x=selected)=>!!x&&starList().has(x.key),like:(x=selected)=>{if(!x)return false;const keys=new Set(starList()),on=!keys.has(x.key);if(on)keys.add(x.key);else keys.delete(x.key);LS.set('ff.favorites.'+plist,[...keys]);renderSongs();document.dispatchEvent(new CustomEvent('kw:like',{detail:{key:x.key,on}}));return on;},
 online:()=>!OFF(),saving:x=>!!x?.remote&&fetchingSongs.has(x.remote.file),
 save:async x=>{const now=tracksNow().find(q=>q.key===x.key)||x;if(now.song)return true;if(!now.remote||OFF())return false;navigator.storage?.persist?.().catch(()=>{});const rec=await cacheOne(now.remote);if(!sharedRecord(now.remote))deviceSongs.push(rec);songs=visibleSongs(deviceSongs);renderSongs();return true;},
 forget:async x=>{const now=tracksNow().find(q=>q.key===x.key);if(!now?.song)return;await store('readwrite',st=>st.delete(now.song.id));await loadSongs();},isOwn:x=>!!x?.song&&!isSharedTrack(x.song)
};
libraryTools();addProfileTools();storageControls();netPill(); paintLabels();loadSongs().then(takePlace);setTimeout(syncNewAudio,1800);
new MutationObserver(paintLabels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
try { initMap(); } catch (e) { $('map').innerHTML = '<p style="padding:20px">The map could not start.</p>'; }
{ const p = crParts(Date.now()); dayT0 = crMidnight(p.y, p.m, p.d); setDay(dayT0); renderWeek(); }
renderSpots(); checkSaved();
const landing=location.hash;
const start=['#profiles','#storage','#settings'].includes(landing)?'setup':(['#mix2','#linkedState'].includes(landing)?'studio':(landing||'#movies').slice(1)); if (start==='movies') selectView(window.KWMovies ? 'movies' : 'home'); else if (['home','games','map','water', 'fish', 'spots', 'music', 'studio', 'setup', 'walkie'].includes(start)) selectView(start); else if(!['arena','game','kart'].includes(start)) selectView(window.KWMovies ? 'movies' : 'home');
if(landing==='#storage'||landing==='#profiles'){
 const showTools=()=>{
  if(!$('lock').classList.contains('hide'))return;
  const panel=landing==='#storage'?$('kwStorage'):$('profileCard');
  if(landing==='#storage')panel.open=true;
  panel.scrollIntoView({block:'center'});
  observeTools.disconnect();
 };
 const observeTools=new MutationObserver(showTools);observeTools.observe($('lock'),{attributes:true,attributeFilter:['class']});
 showTools();
}
try { if ('serviceWorker' in navigator && location.protocol === 'https:' && window.self === window.top) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
}
