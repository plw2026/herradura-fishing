/* Herradura Fishing — offline fishing helper. Plain script, no build step. */
{
'use strict';

/* ---------- constants ---------- */
const BOX = { s: 8.9, n: 10.3, w: -85.6, e: -84.1 };          // about 100 km around Herradura
const HOME = { lat: 9.6499, lon: -84.6648, name: 'Los Sueños Marina' };
const INNER_KM = 50;
const TZ_OFF = -6;                                            // Costa Rica, no daylight time
const TERR = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
const SEAM = (z, x, y) => `https://tiles.openseamap.org/seamark/${z}/${x}/${y}.png`;
const SAT = (z, x, y) => `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/${z}/${y}/${x}.jpg`;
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
  { n: 'Herradura Bay rocky edges', lat: 9.652, lon: -84.676, ap: 1, sp: 'Roosterfish, jacks, snapper, grouper', t: 'Rocky bottom and structure in the bay. Roosterfish all year.' },
  { n: 'Punta Leona rocks', lat: 9.700, lon: -84.672, ap: 1, sp: 'Roosterfish, jacks, snapper', t: 'Rocky point north of the bay. Work the edges on a moving tide.' },
  { n: 'Tárcoles river mouth', lat: 9.786, lon: -84.645, ap: 1, sp: 'Snook, corvina, snapper', t: 'River mouths hold snook. Best on the falling tide.' },
  { n: 'Isla Tortuga (Tolinga and Alcatraz)', lat: 9.769, lon: -84.893, ap: 1, sp: 'Roosterfish, snapper, jacks, grouper', t: 'Popular inshore trip from Herradura, about 25 km out.' },
  { n: 'Jacó beach and jetty', lat: 9.612, lon: -84.632, ap: 1, sp: 'Snook, roosterfish', t: 'Surf fishing. Jetty to the south, river to the north.' },
  { n: 'Reefs in the outer bay', lat: 9.640, lon: -84.700, ap: 1, sp: 'Cubera, mullet and dogtooth snapper, grouper', t: 'Cubera snapper best May to November. Use "Find structure" to look for high spots.' },
  { n: 'Shelf edge (about 200 m)', lat: null, lon: null, sp: 'Sailfish, marlin, dorado, tuna', t: 'About 20 to 35 km offshore. Follow the bold 200 m contour on the map. Billfish best December to May.' },
  { n: 'Isla San Lucas, inner gulf', lat: 9.939, lon: -84.906, ap: 0, sp: 'Snapper, corvina', t: 'Calmer, shallow gulf water.' },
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
const SEASON = [
  ['Roosterfish', 'All year (catch and release)'], ['Snook', 'All year'],
  ['Sailfish and marlin', 'Best December to May'], ['Cubera snapper', 'May to November'],
  ['Dorado (mahi mahi)', 'May to September'], ['Yellowfin tuna', 'Peak August to October']
];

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
  if (opts.cacheOnly) return null;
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
async function depthAt(lat, lon) {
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
const opts = Object.assign({ contours: true, structure: true, seamarks: false, rings: true, rocks: true, base: 'sat', alpha: 0.55 }, LS.get('ff.layers', {}));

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
    d[q + 3] = opts.base === 'chart' ? 255 : water ? Math.round(255 * Math.min(1, opts.alpha + Math.min(0.35, -e / 600)) * Math.min(1, Math.max(0, (-e - 1.5) / 12))) : 0;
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
let map, depthLayer, satLayer, satHDLayer, rocksLayer, seamLayer, ringLayer, knownLayer, mineLayer, foundLayer, gpsMark, gpsAcc, gpsWatch = null, follow = false, lastFix = null;
function initMap() {
  const b = L.latLngBounds([BOX.s, BOX.w], [BOX.n, BOX.e]);
  map = L.map('map', { zoomControl: false, minZoom: 8, maxZoom: 18, maxBounds: b.pad(0.15), preferCanvas: true, attributionControl: true }).setView([HOME.lat - 0.02, HOME.lon - 0.12], 10);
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
      cachedFetch(SAT(c.z, c.x, c.y), { mode: 'img', cacheOnly: OFF() }).then(r => r ? r.blob() : null).then(bl => { if (bl && bl.size) { img.onload = () => done(null, img); img.onerror = () => done(null, img); img.src = URL.createObjectURL(bl); } else done(new Error('none'), img); }).catch(() => done(new Error('none'), img));
      return img;
    }
  });
  satLayer = new Sat('', { maxNativeZoom: 14, maxZoom: 18, attribution: 'Satellite: EOxCloudless 2024 by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2024)' });
  satHDLayer = L.tileLayer(SATHD, { maxNativeZoom: 18, maxZoom: 18, attribution: 'Sharp satellite: Esri, Maxar, Earthstar Geographics (online only)' });
  map.createPane('bm'); map.getPane('bm').style.zIndex = 150;
  L.tileLayer('bm/{z}/{x}/{y}.jpeg', { pane: 'bm', minNativeZoom: 4, maxNativeZoom: 7, maxZoom: 18, bounds: L.latLngBounds([8.6, -86.0], [10.6, -83.8]), attribution: 'Overview relief: NASA Blue Marble' }).addTo(map);
  map.createPane('depth'); map.getPane('depth').style.zIndex = 250;
  depthLayer = new Depth({ pane: 'depth', tileSize: 256, maxZoom: 18, keepBuffer: 1, updateWhenIdle: true, attribution: 'Depths: Mapzen terrain tiles (NOAA ETOPO1, GMRT, SRTM)' }).addTo(map);
  const Seam = L.TileLayer.extend({
    createTile(c, done) {
      const img = document.createElement('img'); img.alt = '';
      cachedFetch(SEAM(c.z, c.x, c.y), { mode: 'img', cacheOnly: OFF() }).then(r => r ? r.blob() : null).then(bl => { if (bl && bl.size) { img.onload = () => done(null, img); img.onerror = () => done(null, img); img.src = URL.createObjectURL(bl); } else done(null, img); }).catch(() => done(null, img));
      return img;
    }
  });
  map.createPane('seam'); map.getPane('seam').style.zIndex = 260;
  seamLayer = new Seam('', { pane: 'seam', maxZoom: 18, maxNativeZoom: 15, minZoom: 9, attribution: 'Sea marks © OpenSeaMap' });
  if (opts.seamarks) seamLayer.addTo(map);
  setBase(opts.base);
  rocksLayer = L.layerGroup(); if (opts.rocks) rocksLayer.addTo(map); drawRocks();
  ringLayer = L.layerGroup([25, 50, 100].map(km => L.circle([HOME.lat, HOME.lon], { radius: km * 1000, color: '#8fd3ff', weight: 1, opacity: .55, dashArray: '4 6', fill: false, interactive: false })));
  [25, 50, 100].forEach(km => { const p = dest(HOME.lat, HOME.lon, km, 225); ringLayer.addLayer(L.marker(p, { icon: L.divIcon({ className: 'lbl-place', html: `<span style="color:#8fd3ff">${km} km</span>`, iconSize: [50, 14] }), interactive: false })); });
  if (opts.rings) ringLayer.addTo(map);
  const places = L.layerGroup(PLACES.map(([n, la, lo]) => L.circleMarker([la, lo], { radius: 3, color: '#fff', weight: 1, fillColor: '#0a2540', fillOpacity: 1, interactive: false }).bindTooltip(esc(n), { permanent: true, direction: 'right', className: 'lbl-place', offset: [4, 0] }))).addTo(map);
  map.on('zoomend', () => { if (map.getZoom() < 9) map.removeLayer(places); else if (!map.hasLayer(places)) places.addTo(map); });
  knownLayer = L.layerGroup().addTo(map); mineLayer = L.layerGroup().addTo(map); foundLayer = L.layerGroup().addTo(map);
  drawKnown(); drawMine(); drawFound();
  map.on('click', e => showPoint(e.latlng.lat, e.latlng.lng));
  map.on('dragstart', () => { if (follow) { follow = false; $('b-gps').classList.toggle('on', !!gpsWatch); } });
  $('zin').onclick = () => map.zoomIn(); $('zout').onclick = () => map.zoomOut();
  $('b-home').onclick = () => map.setView([HOME.lat, HOME.lon], 15);
  $('b-gps').onclick = toggleGPS; $('b-layers').onclick = layersDialog; $('b-find').onclick = findStructure;
  $('ramp').innerHTML = [0, 5, 10, 20, 35, 50, 75, 100, 150, 200, 500, 1000].map(v => { const c = ramp(WATER, v); return `<i style="background:rgb(${c.map(Math.round)})"></i>`; }).join('');
}
function setBase(b) {
  opts.base = b;
  if (b === 'sat') { satLayer.addTo(map); if (!OFF()) satHDLayer.addTo(map); else map.removeLayer(satHDLayer); }
  else if (b === 'sathd') { map.removeLayer(satLayer); satHDLayer.addTo(map); if (!navigator.onLine) toast('Sharp satellite needs internet. Offline, use Satellite instead.'); }
  else { map.removeLayer(satLayer); map.removeLayer(satHDLayer); }
  depthLayer && depthLayer.redraw();
}
const ROCK_ICON = L.divIcon({ className: '', iconSize: [16, 16], html: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" fill="#3a1020" stroke="#fff" stroke-width="1.5"/><path d="M5 5l6 6M11 5l-6 6" stroke="#fff" stroke-width="1.6"/></svg>' });
const ROCK_NAMES = { rock: 'Rock', bare_rock: 'Bare rock', stone: 'Rock', reef: 'Reef', shoal: 'Shoal', wreck: 'Wreck', obstruction: 'Obstruction', islet: 'Islet', cliff: 'Cliff' };
function drawRocks() {
  if (!rocksLayer) return; rocksLayer.clearLayers();
  for (const f of LS.get('ff.osmrocks', [])) {
    const name = (f.name ? f.name + ' · ' : '') + (ROCK_NAMES[f.k] || 'Rock');
    const info = { n: name, t: 'Mapped in OpenStreetMap or OpenSeaMap. Check the position yourself.' };
    if (f.g && f.g.length > 2) {
      const poly = L.polygon(f.g, { color: f.k === 'islet' ? '#ffffff' : '#ff5c8a', weight: 2, fillOpacity: f.k === 'islet' ? 0 : 0.25, dashArray: f.k === 'shoal' ? '4 4' : null });
      poly.on('click', ev => { L.DomEvent.stopPropagation(ev); showPoint(ev.latlng.lat, ev.latlng.lng, info); });
      rocksLayer.addLayer(poly);
    } else {
      const m = L.marker([f.lat, f.lon], { icon: ROCK_ICON }); m.bindTooltip(esc(name), { className: 'tip', direction: 'top', offset: [0, -8] });
      m.on('click', ev => { L.DomEvent.stopPropagation(ev); showPoint(f.lat, f.lon, info); });
      rocksLayer.addLayer(m);
    }
  }
}
async function fetchRocks() {
  const bb = `${BOX.s},${BOX.w},${BOX.n},${BOX.e}`;
  const q = `[out:json][timeout:90];(node["natural"~"^(rock|bare_rock|stone|reef|shoal)$"](${bb});way["natural"~"^(reef|shoal|bare_rock|rock)$"](${bb});node["seamark:type"~"^(rock|wreck|obstruction)$"](${bb});node["place"="islet"](${bb});way["place"="islet"](${bb}););out tags geom;`;
  const r = await fetchT(OVERPASS, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }, 25000);
  if (!r.ok) throw new Error('overpass');
  const j = await r.json(); const out = [];
  for (const el of j.elements || []) {
    const t = el.tags || {}; const k = t.place === 'islet' ? 'islet' : t['seamark:type'] || t.natural || 'rock';
    const name = typeof t.name === 'string' ? t.name.slice(0, 60) : '';
    if (el.type === 'node' && typeof el.lat === 'number') out.push({ k, name, lat: +el.lat.toFixed(6), lon: +el.lon.toFixed(6) });
    else if (el.type === 'way' && Array.isArray(el.geometry) && el.geometry.length) {
      const g = el.geometry.filter(p => typeof p.lat === 'number').map(p => [+p.lat.toFixed(6), +p.lon.toFixed(6)]);
      const lat = g.reduce((a, p) => a + p[0], 0) / g.length, lon = g.reduce((a, p) => a + p[1], 0) / g.length;
      out.push({ k, name, lat, lon, g: g.length > 400 ? g.filter((_, i) => i % Math.ceil(g.length / 400) === 0) : g });
    }
  }
  LS.set('ff.osmrocks', out); drawRocks(); return out.length;
}
function spotMarker(s, color, layer, label) {
  const m = L.circleMarker([s.lat, s.lon], { radius: 7, color: '#0a2540', weight: 2, fillColor: color, fillOpacity: 1 });
  m.bindTooltip(esc(label || s.n), { className: 'tip', direction: 'top', offset: [0, -6] });
  m.on('click', ev => { L.DomEvent.stopPropagation(ev); showPoint(s.lat, s.lon, s); });
  layer.addLayer(m);
}
function drawKnown() { knownLayer.clearLayers(); KNOWN.filter(s => s.lat != null).forEach(s => spotMarker(s, '#ffc34d', knownLayer)); }
function drawMine() { mineLayer.clearLayers(); getSpots().forEach(s => spotMarker(s, '#ff5c8a', mineLayer)); }
function drawFound() {
  foundLayer.clearLayers();
  for (const f of LS.get('ff.found', [])) {
    const icon = L.divIcon({ className: '', iconSize: [16, 16], html: f.k === 'hump' ? '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 2l6 12H2z" fill="#ffc34d" stroke="#0a2540" stroke-width="1.5"/></svg>' : '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="3" y="3" width="10" height="10" transform="rotate(45 8 8)" fill="#ff5c8a" stroke="#0a2540" stroke-width="1.5"/></svg>' });
    const m = L.marker([f.lat, f.lon], { icon });
    m.on('click', ev => { L.DomEvent.stopPropagation(ev); showPoint(f.lat, f.lon, { n: f.k === 'hump' ? `Possible high spot, rises about ${Math.round(f.p)} m` : `Drop-off, about ${Math.round(f.p)} m change over 300 m`, t: 'Found in the mapped depth data. Check with sonar.' }); });
    foundLayer.addLayer(m);
  }
}
async function showPoint(lat, lon, spot) {
  const box = $('info'); box.classList.add('show');
  box.innerHTML = `<div class="lbl">Reading depth…</div>`;
  const d = await depthAt(lat, lon);
  const km = hav(HOME.lat, HOME.lon, lat, lon), bb = brg(HOME.lat, HOME.lon, lat, lon);
  let depthTxt;
  if (!d) depthTxt = '<span class="mute">No map data here yet. Download maps in Setup.</span>';
  else if (d.shore) depthTxt = 'Shallow water near shore. The map has no depth here.';
  else if (d.elev >= 0) depthTxt = `Land, about ${Math.round(d.elev)} m high`;
  else depthTxt = `<span class="big">${Math.round(-d.elev)} m</span><div class="small mute">${fmtDepth(-d.elev)} · mapped, not measured</div>`;
  let fromMe = '';
  if (lastFix) { const k2 = hav(lastFix.lat, lastFix.lon, lat, lon), b2 = brg(lastFix.lat, lastFix.lon, lat, lon); fromMe = `<div class="small">From you: ${fmtDist(k2)}, heading ${Math.round(b2)}° ${compass(b2)}</div>`; }
  box.innerHTML = `${spot ? `<b>${esc(spot.n)}</b>${spot.sp ? `<div class="small">${esc(spot.sp)}</div>` : ''}${spot.t ? `<div class="small mute">${esc(spot.t)}</div>` : ''}${spot.note ? `<div class="small mute">${esc(spot.note)}</div>` : ''}` : ''}
    <div style="margin:6px 0">${depthTxt}</div>
    <div class="small">From marina: ${fmtDist(km)}, heading ${Math.round(bb)}° ${compass(bb)}</div>${fromMe}
    <div class="small mute">${fmtLL(lat, lon)}</div>
    <div class="row" style="margin-top:8px"><button class="primary" id="iSave">Save spot here</button><button id="iClose">Close</button></div>`;
  $('iClose').onclick = () => box.classList.remove('show');
  $('iSave').onclick = () => spotDialog({ lat, lon, depth: d && d.elev < 0 ? Math.round(-d.elev) : null });
}

/* ---------- GPS ---------- */
function toggleGPS() {
  if (gpsWatch !== null) { navigator.geolocation.clearWatch(gpsWatch); gpsWatch = null; follow = false; $('b-gps').classList.remove('on'); $('gpsbox').style.display = 'none'; return; }
  if (!('geolocation' in navigator)) { toast('This browser has no GPS access.'); return; }
  follow = true; $('b-gps').classList.add('on');
  $('gpsbox').style.display = 'block'; $('gpsbox').textContent = 'Finding GPS…';
  gpsWatch = navigator.geolocation.watchPosition(onFix, err => {
    $('gpsbox').textContent = err.code === 1 ? 'Location is not allowed. Allow it in Settings > Privacy > Location.' : 'No GPS fix yet…';
  }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
}
async function onFix(p) {
  const { latitude: lat, longitude: lon, accuracy, speed, heading } = p.coords; lastFix = { lat, lon, t: p.timestamp };
  if (!gpsMark) { gpsMark = L.circleMarker([lat, lon], { radius: 8, color: '#fff', weight: 3, fillColor: '#2f8cff', fillOpacity: 1 }).addTo(map); gpsAcc = L.circle([lat, lon], { radius: accuracy, color: '#2f8cff', weight: 1, fillOpacity: .12, interactive: false }).addTo(map); }
  gpsMark.setLatLng([lat, lon]); gpsAcc.setLatLng([lat, lon]).setRadius(accuracy);
  if (follow) map.setView([lat, lon], Math.max(map.getZoom(), 12));
  const d = await depthAt(lat, lon);
  const km = hav(HOME.lat, HOME.lon, lat, lon), back = brg(lat, lon, HOME.lat, HOME.lon);
  const kn = speed != null && speed >= 0 ? (speed * 1.94384).toFixed(1) + ' kn' : '';
  $('gpsbox').innerHTML = `<b>${d && d.shore ? 'Near shore, no mapped depth' : d && d.elev < 0 ? Math.round(-d.elev) + ' m mapped depth' : d ? 'On land' : 'No map data'}</b><br>${kn}${heading != null && !isNaN(heading) ? ' · ' + Math.round(heading) + '°' : ''}<br>Marina: ${fmtDist(km)} at ${Math.round(back)}°<br><span class="mute">±${Math.round(accuracy)} m</span>`;
}

/* ---------- find structure ---------- */
async function findStructure() {
  const btn = $('b-find'); btn.disabled = true; btn.textContent = 'Scanning…';
  try {
    const z = SEAZ, tiles = tilesFor(z, BOX), grid = new Map(), pxm = 40075016.686 / (256 * 2 ** z);
    for (const [tz, x, y] of tiles) { try { grid.set(`${x}/${y}`, await getElev(tz, x, y, true)); } catch (e) {} }
    if (grid.size < tiles.length * 0.5) { toast('Download the maps first (Setup tab).'); return; }
    const x0 = tiles[0][1], y0 = Math.min(...tiles.map(t => t[2]));
    const sample = (gx, gy) => { const tx = Math.floor(gx / 256), ty = Math.floor(gy / 256); const e = grid.get(`${tx}/${ty}`); if (!e) return NaN; return e[(gy - ty * 256) * 256 + (gx - tx * 256)]; };
    const xs = Math.min(...tiles.map(t => t[1])) * 256, xe = (Math.max(...tiles.map(t => t[1])) + 1) * 256;
    const ys = y0 * 256, ye = (Math.max(...tiles.map(t => t[2])) + 1) * 256;
    const step = 1, ring = 7, dirs = [];
    for (let a = 0; a < 16; a++) dirs.push([Math.round(Math.cos(a * Math.PI / 8) * ring), Math.round(Math.sin(a * Math.PI / 8) * ring)]);
    const humps = [], drops = [];
    for (let gy = ys + ring; gy < ye - ring; gy += step) {
      for (let gx = xs + ring; gx < xe - ring; gx += step) {
        const e = sample(gx, gy); if (!(e < -3) || e < -400) continue;
        const lon = tx2lon((gx + 0.5) / 256, z), lat = ty2lat((gy + 0.5) / 256, z);
        if (hav(HOME.lat, HOME.lon, lat, lon) > 100) continue;
        let mn = Infinity, sum = 0, n = 0;
        for (const [dx, dy] of dirs) { const v = sample(gx + dx, gy + dy); if (isNaN(v)) { n = -1; break; } mn = Math.min(mn, v); sum += v; n++; }
        if (n <= 0) continue;
        const depth = -e, prom = e - sum / n, minProm = e - Math.max(...dirs.map(([dx, dy]) => sample(gx + dx, gy + dy)));
        if (prom > Math.max(4, depth * 0.08) && minProm > 0.5) humps.push({ lat, lon, p: prom, k: 'hump' });
        const e4 = sample(gx + 4, gy), e4b = sample(gx - 4, gy), e4c = sample(gx, gy + 4), e4d = sample(gx, gy - 4);
        const ch = Math.max(Math.abs(e4 - e4b), Math.abs(e4c - e4d)) * 300 / (8 * pxm * Math.cos(lat * R));
        if (ch > Math.max(15, depth * 0.25) && depth > 8) drops.push({ lat, lon, p: ch, k: 'drop' });
      }
    }
    const nms = (arr, km, max) => { arr.sort((a, b) => b.p - a.p); const out = []; for (const a of arr) { if (out.every(o => hav(o.lat, o.lon, a.lat, a.lon) > km)) out.push(a); if (out.length >= max) break; } return out; };
    const found = [...nms(humps, 2, 40), ...nms(drops, 3, 30)].map(f => ({ ...f, lat: +f.lat.toFixed(5), lon: +f.lon.toFixed(5) }));
    LS.set('ff.found', found); drawFound(); renderSpots();
    toast(`Found ${found.filter(f => f.k === 'hump').length} possible high spots and ${found.filter(f => f.k === 'drop').length} drop-offs. Triangles are high spots, diamonds are drop-offs.`);
  } finally { btn.disabled = false; btn.textContent = 'Find structure'; }
}

/* ---------- layers dialog ---------- */
function layersDialog() {
  const items = [['contours', 'Depth contour lines'], ['structure', 'Steep drop-offs in pink'], ['rocks', 'Charted rocks, reefs and islets'], ['seamarks', 'Sea marks (OpenSeaMap)'], ['rings', 'Distance rings 25, 50, 100 km']];
  const bases = [['sat', 'Satellite + depths', 'Sharp photos when online, saved photos offline.'], ['sathd', 'Sharp satellite + depths', 'Needs internet. Shows rocks, docks and boats up close.'], ['chart', 'Depth chart only', 'Works offline. Depth colors on water, shaded hills on land.']];
  dialog(`<h3 style="margin-top:0">Map view</h3>${bases.map(([k, t, d]) => `<label class="row" style="gap:10px;min-height:44px;align-items:flex-start;margin-bottom:6px"><input type="radio" name="base" value="${k}" ${opts.base === k ? 'checked' : ''} style="width:24px;min-height:24px;margin-top:2px"><span><b>${t}</b><br><span class="small mute">${d}</span></span></label>`).join('')}
    <label class="small mute" for="alphaR">Water color strength over satellite</label><input type="range" id="alphaR" min="0" max="90" value="${Math.round(opts.alpha * 100)}" style="padding:0;min-height:32px">
    <h3>Layers</h3>${items.map(([k, t]) => `<label class="row" style="gap:10px;min-height:44px"><input type="checkbox" data-k="${k}" ${opts[k] ? 'checked' : ''} style="width:24px;min-height:24px"> ${t}</label>`).join('')}<button class="primary" id="dDone" style="width:100%">Done</button>`);
  $('dlgBox').querySelectorAll('input[name=base]').forEach(i => i.onchange = () => { setBase(i.value); LS.set('ff.layers', opts); });
  $('alphaR').onchange = () => { opts.alpha = $('alphaR').value / 100; LS.set('ff.layers', opts); depthLayer.redraw(); };
  $('dlgBox').querySelectorAll('input[data-k]').forEach(i => i.onchange = () => {
    opts[i.dataset.k] = i.checked; LS.set('ff.layers', opts);
    if (i.dataset.k === 'seamarks') i.checked ? seamLayer.addTo(map) : map.removeLayer(seamLayer);
    else if (i.dataset.k === 'rings') i.checked ? ringLayer.addTo(map) : map.removeLayer(ringLayer);
    else if (i.dataset.k === 'rocks') i.checked ? rocksLayer.addTo(map) : map.removeLayer(rocksLayer);
    else depthLayer.redraw();
  });
  $('dDone').onclick = closeDialog;
}
function dialog(html) { $('dlgBox').innerHTML = html; $('dlg').classList.add('show'); }
function closeDialog() { $('dlg').classList.remove('show'); }
$('dlg').addEventListener('click', e => { if (e.target.id === 'dlg') closeDialog(); });
let toastT;
function toast(msg) {
  let t = $('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); t.style.cssText = 'position:fixed;left:14px;right:14px;top:calc(env(safe-area-inset-top) + 60px);z-index:3000;background:#0e3156;border:1px solid #8fd3ff;border-radius:14px;padding:12px 14px;box-shadow:0 8px 30px rgba(0,0,0,.5)'; document.body.appendChild(t); }
  t.textContent = msg; t.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => t.style.display = 'none', 5000);
}

/* ---------- spots ---------- */
const getSpots = () => LS.get('ff.spots.v1', []);
const setSpots = s => { LS.set('ff.spots.v1', s); drawMine(); renderSpots(); };
function spotDialog(s) {
  const edit = !!s.id;
  dialog(`<h3 style="margin-top:0">${edit ? 'Edit spot' : 'Save spot'}</h3>
    <div class="small mute">${fmtLL(s.lat, s.lon)}${s.depth != null ? ` · mapped depth ${s.depth} m` : ''}</div>
    <input id="spName" placeholder="Name, for example Rock north of Tortuga" value="${esc(s.n || '')}">
    <input id="spFish" placeholder="Fish caught or seen" value="${esc(s.sp || '')}">
    <textarea id="spNote" rows="2" placeholder="Notes: bait, tide, real depth on sonar">${esc(s.note || '')}</textarea>
    <div class="row"><button class="primary" id="spOk">Save</button><button id="spCancel">Cancel</button>${edit ? '<button id="spDel" style="margin-left:auto;color:#ff8aa8">Delete</button>' : ''}</div>`);
  $('spCancel').onclick = closeDialog;
  $('spOk').onclick = () => {
    const all = getSpots(); const rec = { id: s.id || 's' + Date.now(), n: $('spName').value.trim() || 'My spot', sp: $('spFish').value.trim(), note: $('spNote').value.trim(), lat: s.lat, lon: s.lon, depth: s.depth ?? null, at: s.at || Date.now() };
    const i = all.findIndex(x => x.id === rec.id); if (i >= 0) all[i] = rec; else all.push(rec);
    setSpots(all); closeDialog(); toast('Spot saved on this phone.');
  };
  if (edit) $('spDel').onclick = () => { setSpots(getSpots().filter(x => x.id !== s.id)); closeDialog(); };
}
function rowFor(s, extra) {
  const km = s.lat != null ? hav(HOME.lat, HOME.lon, s.lat, s.lon) : null;
  return `<li><div class="t"><b>${esc(s.n)}</b><span class="small">${esc(s.sp || '')}</span>${km != null ? `<div class="small mute">${fmtDist(km)} from marina${s.depth != null ? ` · ${s.depth} m mapped` : ''}${s.ap ? ' · position ≈' : ''}</div>` : ''}${s.t ? `<div class="small mute">${esc(s.t)}</div>` : ''}${s.note ? `<div class="small mute">${esc(s.note)}</div>` : ''}</div>${extra || ''}</li>`;
}
function goTo(lat, lon) { selectView('map'); setTimeout(() => { map.invalidateSize(); map.setView([lat, lon], 13); showPoint(lat, lon); }, 50); }
async function renderSpots() {
  const mine = getSpots();
  $('mySpots').innerHTML = mine.length ? mine.map((s, i) => rowFor(s, `<button data-go="${i}">Map</button><button data-ed="${i}">Edit</button>`)).join('') : '<li class="mute">No saved spots yet. Tap the map, or use "Save my position" at sea.</li>';
  $('mySpots').querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const s = mine[b.dataset.go]; goTo(s.lat, s.lon); });
  $('mySpots').querySelectorAll('[data-ed]').forEach(b => b.onclick = () => spotDialog(mine[b.dataset.ed]));
  const known = await Promise.all(KNOWN.map(async s => { if (s.lat == null) return s; const d = await depthAt(s.lat, s.lon).catch(() => null); return { ...s, depth: d && d.elev < 0 ? Math.round(-d.elev) : null }; }));
  $('knownSpots').innerHTML = known.map((s, i) => rowFor(s, s.lat != null ? `<button data-k="${i}">Map</button>` : '')).join('');
  $('knownSpots').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const s = KNOWN[b.dataset.k]; goTo(s.lat, s.lon); });
  const found = LS.get('ff.found', []);
  $('foundSpots').innerHTML = found.length ? found.slice(0, 60).map((f, i) => `<li><div class="t"><b>${f.k === 'hump' ? 'High spot' : 'Drop-off'}</b><div class="small mute">${f.k === 'hump' ? `Rises about ${Math.round(f.p)} m above the bottom around it` : `About ${Math.round(f.p)} m depth change over 300 m`} · ${fmtDist(hav(HOME.lat, HOME.lon, f.lat, f.lon))} from marina</div></div><button data-f="${i}">Map</button></li>`).join('') : '<li class="mute">Nothing yet. Download the maps, then tap "Find structure" on the map.</li>';
  $('foundSpots').querySelectorAll('[data-f]').forEach(b => b.onclick = () => { const f = found[b.dataset.f]; goTo(f.lat, f.lon); });
}
$('addHere').onclick = () => {
  if (lastFix && Date.now() - lastFix.t < 60e3) { depthAt(lastFix.lat, lastFix.lon).then(d => spotDialog({ lat: lastFix.lat, lon: lastFix.lon, depth: d && d.elev < 0 ? Math.round(-d.elev) : null })); return; }
  if (!('geolocation' in navigator)) { toast('No GPS access here.'); return; }
  toast('Getting your position…');
  navigator.geolocation.getCurrentPosition(async p => { const { latitude: lat, longitude: lon } = p.coords; lastFix = { lat, lon, t: Date.now() }; const d = await depthAt(lat, lon); spotDialog({ lat, lon, depth: d && d.elev < 0 ? Math.round(-d.elev) : null }); }, e => toast(e.code === 1 ? 'Location is not allowed. Allow it in Settings > Privacy > Location.' : 'No GPS fix. Try again under open sky.'), { enableHighAccuracy: true, timeout: 30000 });
};
$('spBackup').onclick = () => {
  dialog(`<h3 style="margin-top:0">Backup your spots</h3><p class="small mute">Copy this text and keep it in Notes. To restore, paste it here and tap Restore.</p><textarea id="bkTxt" rows="6">${esc(JSON.stringify(getSpots()))}</textarea><div class="row"><button class="primary" id="bkCopy">Copy</button><button id="bkLoad">Restore</button><button id="bkClose">Close</button></div>`);
  $('bkClose').onclick = closeDialog;
  $('bkCopy').onclick = () => { const t = $('bkTxt'); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => toast('Copied.')).catch(() => { t.select(); toast('Select all and copy.'); }); };
  $('bkLoad').onclick = () => { try { const a = JSON.parse($('bkTxt').value); if (!Array.isArray(a)) throw 0; const ok = a.filter(s => s && typeof s.lat === 'number' && typeof s.lon === 'number').map(s => ({ id: String(s.id || 's' + Math.random()), n: String(s.n || 'Spot'), sp: String(s.sp || ''), note: String(s.note || ''), lat: s.lat, lon: s.lon, depth: typeof s.depth === 'number' ? s.depth : null, at: s.at || Date.now() })); const cur = getSpots(); ok.forEach(s => { if (!cur.some(c => c.id === s.id)) cur.push(s); }); setSpots(cur); closeDialog(); toast(`Restored ${ok.length} spots.`); } catch (e) { toast('That text is not a spots backup.'); } };
};

/* ---------- fishing view ---------- */
let dayT0 = null;
function setDay(t0) { dayT0 = t0; const p = crParts(t0 + 3600e3); $('dPick').value = `${p.y}-${String(p.m + 1).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`; renderFish(); }
function stars(n) { return `<span class="stars" aria-label="${n} of 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'f' : ''}"></i>`).join('')}</span>`; }
const ratingWord = n => ['', 'Slow', 'Fair', 'Good', 'Very good', 'Excellent'][n];
function renderFish() {
  const a = analyzeDay(dayT0); const p = crParts(dayT0 + 3600e3);
  const isToday = todayKey() === $('dPick').value;
  $('fishTitle').textContent = isToday ? 'Today' : `${DAYN[p.wd]} ${p.d} ${MON[p.m]}`;
  // now card
  let now = '';
  if (isToday) {
    const t = Date.now(), h = tideAt(t), rising = tideAt(t + 600e3) > h;
    const nx = tideExtremes(t, t + 14 * 3600e3)[0];
    const nb = a.best.find(w => w.b > t);
    now = `<div class="card"><div class="grid2"><div><div class="lbl">Tide now</div><div class="big">${h.toFixed(1)} m</div><div class="small">${rising ? 'Rising' : 'Falling'}${nx ? `, ${nx.hi ? 'high' : 'low'} ${fmtTime(nx.t)}` : ''}</div></div>
      <div><div class="lbl">Next best window</div><div class="big">${nb ? fmtTime(Math.max(nb.a, t)) : '—'}</div><div class="small">${nb ? 'until ' + fmtTime(nb.b) : 'None left today'}</div></div></div></div>`;
  }
  $('fishNow').innerHTML = now;
  drawChart(a, isToday);
  $('fishDay').innerHTML = `<div class="card"><div class="row" style="justify-content:space-between"><div><div class="lbl">Day rating</div><div style="font-size:20px;font-weight:700">${stars(a.rating)} ${ratingWord(a.rating)}</div></div><div style="text-align:right"><div class="lbl">Moon</div><div>${moonPhaseName(a.age)}</div></div></div></div>
   <div class="card"><div class="lbl">Best windows</div><ul class="list">${a.best.length ? a.best.map(w => `<li><div class="t"><b>${fmtTime(w.a)} to ${fmtTime(w.b)}</b><span class="small mute">${esc(w.why.join(', '))}</span></div><span class="tag">${w.max >= 6 ? 'Top' : 'Good'}</span></li>`).join('') : '<li class="mute">No strong windows. Fish the moving tide.</li>'}</ul></div>
   <div class="card grid2"><div><div class="lbl">Tides</div>${a.dayT.map(x => `<div>${x.hi ? 'High' : 'Low'} ${fmtTime(x.t)} <span class="mute">${x.h.toFixed(1)} m</span></div>`).join('')}</div>
   <div><div class="lbl">Sun and moon</div><div>Sunrise ${a.rise ? fmtTime(a.rise.t) : '—'}</div><div>Sunset ${a.set ? fmtTime(a.set.t) : '—'}</div>${a.majors.filter(m => m.c >= a.t0 && m.c < a.t1).map(m => `<div>${m.kind} ${fmtTime(m.c)}</div>`).join('')}${a.minors.filter(m => m.c >= a.t0 && m.c < a.t1).map(m => `<div>${m.kind} ${fmtTime(m.c)}</div>`).join('')}</div></div>`;
}
function drawChart(a, isToday) {
  const svg = $('tidechart'), W = svg.clientWidth || 340, H = 210, top = 16, bot = 26, pl = 30, pr = 6;
  const X = t => pl + (t - a.t0) / 86400e3 * (W - pl - pr), Y = h => top + (3.4 - h) / 3.9 * (H - top - bot);
  let s = '';
  const nightA = a.rise ? a.rise.t : a.t0, nightB = a.set ? a.set.t : a.t1;
  s += `<rect x="${pl}" y="${top}" width="${X(nightA) - pl}" height="${H - top - bot}" fill="rgba(0,0,0,.35)"/><rect x="${X(nightB)}" y="${top}" width="${W - pr - X(nightB)}" height="${H - top - bot}" fill="rgba(0,0,0,.35)"/>`;
  const clip = (u, v) => [Math.max(u, a.t0), Math.min(v, a.t1)];
  for (const m of a.majors) { const [u, v] = clip(m.a, m.b); if (v > u) s += `<rect x="${X(u)}" y="${top}" width="${X(v) - X(u)}" height="${H - top - bot}" fill="rgba(255,195,77,.32)"/>`; }
  for (const m of a.minors) { const [u, v] = clip(m.a, m.b); if (v > u) s += `<rect x="${X(u)}" y="${top}" width="${X(v) - X(u)}" height="${H - top - bot}" fill="rgba(255,195,77,.15)"/>`; }
  for (const w of a.best) s += `<rect x="${X(w.a)}" y="${top + 1}" width="${X(w.b) - X(w.a)}" height="${H - top - bot - 2}" fill="none" stroke="#ff5c8a" stroke-width="2" rx="3"/>`;
  for (const h of [0, 1, 2, 3]) s += `<line x1="${pl}" x2="${W - pr}" y1="${Y(h)}" y2="${Y(h)}" stroke="rgba(255,255,255,.12)"/><text x="${pl - 5}" y="${Y(h) + 4}" font-size="11" text-anchor="end" fill="#a9c4de">${h}m</text>`;
  let path = ''; for (let i = 0; i <= 144; i++) { const t = a.t0 + i * 600e3; path += (i ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(tideAt(t)).toFixed(1); }
  s += `<path d="${path} L${X(a.t1)} ${H - bot} L${pl} ${H - bot}Z" fill="rgba(143,211,255,.18)"/><path d="${path}" fill="none" stroke="#8fd3ff" stroke-width="2.5"/>`;
  for (const x of a.dayT) s += `<circle cx="${X(x.t)}" cy="${Y(x.h)}" r="3.5" fill="#fff"/><text x="${Math.min(W - 30, Math.max(pl + 20, X(x.t)))}" y="${x.hi ? Y(x.h) - 7 : Y(x.h) + 16}" font-size="11" text-anchor="middle" fill="#fff">${fmtTime(x.t).replace(' ', '')}</text>`;
  for (let hr = 0; hr <= 24; hr += 3) s += `<text x="${X(a.t0 + hr * 3600e3)}" y="${H - 8}" font-size="11" text-anchor="middle" fill="#a9c4de">${hr === 0 || hr === 24 ? '12a' : hr === 12 ? '12p' : hr < 12 ? hr + 'a' : (hr - 12) + 'p'}</text>`;
  if (isToday) { const x = X(Date.now()); s += `<line x1="${x}" x2="${x}" y1="${top}" y2="${H - bot}" stroke="#ff5c8a" stroke-width="2" stroke-dasharray="3 3"/>`; }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
}
function renderWeek() {
  const p = crParts(Date.now()); const t0 = crMidnight(p.y, p.m, p.d); let h = '';
  for (let i = 0; i < 14; i++) {
    const a = analyzeDay(t0 + i * 86400e3), q = crParts(a.t0 + 3600e3);
    h += `<li><div class="t"><b>${i === 0 ? 'Today' : DAYN[q.wd] + ' ' + q.d + ' ' + MON[q.m]}</b><span class="small mute">${moonPhaseName(a.age)}${a.best[0] ? ' · best ' + fmtTime(a.best[0].a) : ''}</span></div>${stars(a.rating)}<button data-d="${a.t0}">Open</button></li>`;
  }
  $('fishWeek').innerHTML = h;
  $('fishWeek').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { setDay(+b.dataset.d); $('v-fish').scrollTo({ top: 0, behavior: 'smooth' }); });
  $('season').innerHTML = `<ul class="list">${SEASON.map(([f, w]) => `<li><div class="t"><b>${f}</b><span class="small mute">${w}</span></div></li>`).join('')}</ul>`;
}
$('dPick').onchange = () => { const [y, m, d] = $('dPick').value.split('-').map(Number); if (y) setDay(crMidnight(y, m - 1, d)); };
$('dPrev').onclick = () => setDay(dayT0 - 86400e3); $('dNext').onclick = () => setDay(dayT0 + 86400e3);
$('dToday').onclick = () => { const p = crParts(Date.now()); setDay(crMidnight(p.y, p.m, p.d)); };

/* ---------- music ---------- */
let dbP = null;
function db() { if (!dbP) dbP = new Promise((res, rej) => { const r = indexedDB.open('ff-music', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); return dbP; }
function store(mode, fn) { return db().then(d => new Promise((res, rej) => { const t = d.transaction('songs', mode); const r = fn(t.objectStore('songs')); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); })); }
let plist = LS.get('ff.plist', 'captain'), songs = [], curIdx = -1, shuffle = LS.get('ff.shuffle', false), curURL = null;
const audio = $('audio');
async function loadSongs() {
  try { const all = await store('readonly', s => s.getAll()); songs = (all || []).filter(x => x.list === plist).sort((a, b) => a.at - b.at); }
  catch (e) { songs = []; $('songs').innerHTML = '<li class="mute">Song storage is not available here. Open the app from the Home Screen.</li>'; return; }
  renderSongs(); usage(); renderShared();
}
function renderSongs() {
  $('pl-captain').classList.toggle('on', plist === 'captain'); $('pl-kike').classList.toggle('on', plist === 'kike');
  $('songs').innerHTML = songs.length ? songs.map((s, i) => { const on = curSong() && curSong().id === s.id; return `<li class="${on ? 'playing' : ''}"><div class="t"><b>${esc(s.name)}</b><span class="small mute">${(s.size / 1048576).toFixed(1)} MB</span></div><button data-p="${i}" aria-label="Play">${on && !audio.paused ? 'Playing' : 'Play'}</button><button data-x="${i}" aria-label="Remove">✕</button></li>`; }).join('') : '<li class="mute">No songs in this playlist yet.</li>';
  $('songs').querySelectorAll('[data-p]').forEach(b => b.onclick = () => play(+b.dataset.p));
  $('songs').querySelectorAll('[data-x]').forEach(b => b.onclick = async () => { const s = songs[+b.dataset.x]; if (curSong() && curSong().id === s.id) { audio.pause(); queue = []; qIdx = -1; $('nowTitle').textContent = 'Nothing playing'; $('nowList').textContent = ''; } await store('readwrite', st => st.delete(s.id)); loadSongs(); });
  $('pShuf').classList.toggle('on', shuffle);
}
const curSong = () => queue[qIdx];
async function usage() {
  const tot = songs.reduce((a, x) => a + (x.size || 0), 0);
  let txt = `${songs.length} song${songs.length === 1 ? '' : 's'} · ${(tot / 1048576).toFixed(0)} MB`;
  try { const e = await navigator.storage.estimate(); if (e.quota) txt += ` · ${((e.quota - e.usage) / 1073741824).toFixed(1)} GB free`; } catch (e) {}
  $('musicUse').textContent = txt;
}
// Save many songs at once, one at a time so the phone's memory isn't overloaded.
let importing = false;
$('addSongs').onchange = async e => {
  const files = [...e.target.files].filter(f => /^audio\//.test(f.type) || /\.(mp3|m4a|aac|wav|ogg|flac)$/i.test(f.name)); e.target.value = '';
  if (!files.length || importing) return;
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
    if (have.some(x => x.name === name && x.size === f.size)) { skip++; continue; }
    try {
      const blob = new Blob([await f.arrayBuffer()], { type: f.type || 'audio/mpeg' });
      await store('readwrite', st => st.put({ id: 'm' + Date.now() + Math.random().toString(36).slice(2, 7), list, name, size: f.size, type: blob.type, at: Date.now() + i, blob }));
      n++;
    } catch (err) { bad.push(name); }
  }
  importing = false; $('addSongs').disabled = false;
  $('musicProg').textContent = `Saved ${n} of ${files.length} songs.` + (skip ? ` ${skip} were already here.` : '') + (bad.length ? ` ${bad.length} did not save (the phone may be out of space): ${bad.slice(0, 3).join(', ')}${bad.length > 3 ? '…' : ''}` : '');
  loadSongs();
};
/* Shared recordings are catalogued on GitHub and saved by playlist in IndexedDB. */
const SONGS_API = 'https://api.github.com/repos/plw2026/herradura-fishing/contents/songs?ref=gh-pages';
const catalogKey = 'ff.songIndex.v1';
const remembered = LS.get(catalogKey, null);
let shared = Array.isArray(remembered) ? remembered : null;
let shBusy = false, shRequest = null, shFailure = '', shLast = 0;
const shText = (en, es) => document.documentElement.lang === 'es' ? es : en;
const shPlaylist = () => plist === 'kike' ? shText("Kike's music", 'Música de Kike') : shText("Captain's music", 'Música del capitán');
const shUpdate = document.createElement('button');
shUpdate.id = 'shUpdate';
const shHint = $('sharedCard').querySelector('p');
const shTools = document.createElement('div');
shTools.className = 'row';
shTools.style.margin = '10px 0';
shHint.before(shTools);
shTools.append(shUpdate, $('shAll'));
shHint.setAttribute('aria-live', 'polite');

function shMatch(rec, s) {
  if (!rec || !rec.blob || !s.size || rec.blob.size !== s.size || rec.size !== s.size) return false;
  if (rec.sharedFile) return rec.sharedFile === s.file && rec.sharedSHA === s.sha;
  return rec.name === s.name;
}
function shFind(s, records, list) {
  return records.find(rec => rec.list === list && shMatch(rec, s));
}
function renderShared() {
  const el = $('shList');
  const missing = (shared || []).filter(s => !shFind(s, songs, plist)).length;
  shUpdate.textContent = shBusy ? shText('Saving…', 'Guardando…') : shRequest ? shText('Checking…', 'Consultando…') : shText('Update songs', 'Actualizar canciones');
  shUpdate.disabled = !!(shBusy || shRequest || importing);
  $('shAll').disabled = shUpdate.disabled || !missing || OFF();
  const count = shared ? (shared.length - missing) + '/' + shared.length : '';
  const info = OFF() ? shText('Play saved songs below.', 'Reproduzca las canciones guardadas abajo.')
    : shFailure || shText('Update checks GitHub and saves missing songs here.', 'Actualizar consulta GitHub y guarda aquí las canciones que faltan.');
  shHint.textContent = shPlaylist() + (count ? ' · ' + count + shText(' saved offline. ', ' guardadas sin conexión. ') : ' · ') + info;
  if (!shared) {
    el.innerHTML = shRequest ? '<li class="mute">Checking for songs…</li>' : '';
    return;
  }
  el.innerHTML = shared.length ? shared.map((s, i) => {
    const have = shFind(s, songs, plist);
    const action = have
      ? '<span class="tag">Saved</span><button data-shp="' + i + '">Play</button>'
      : '<button data-sh="' + i + '" ' + (shUpdate.disabled || OFF() ? 'disabled' : '') + '>Download</button>';
    return '<li style="flex-wrap:wrap"><div class="t" style="min-width:110px;overflow-wrap:anywhere"><b>' + esc(s.name) + '</b><span class="small mute">' + (s.size / 1048576).toFixed(1) + ' MB</span></div>' + action + '</li>';
  }).join('') : '<li class="mute">No songs posted yet.</li>';
  el.querySelectorAll('[data-sh]').forEach(b => b.onclick = () => getShared(shared[+b.dataset.sh].file));
  el.querySelectorAll('[data-shp]').forEach(b => b.onclick = () => {
    const rec = shFind(shared[+b.dataset.shp], songs, plist);
    if (rec) playRecord(rec);
  });
}
function loadShared() {
  if (shRequest) return shRequest;
  if (OFF()) { renderShared(); return Promise.resolve(false); }
  shRequest = Promise.resolve().then(async () => {
    const r = await fetchT(SONGS_API, { cache: 'no-store', headers: { Accept: 'application/vnd.github+json' } }, 18000);
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json();
    if (!Array.isArray(j)) throw new Error('list');
    shared = j.filter(f => f.type === 'file' && /\.(mp3|m4a|aac|wav)$/i.test(f.name) && f.size > 0)
      .map(f => ({file: f.name, name: f.name.replace(/\.[^.]+$/, ''), size: f.size, sha: f.sha}));
    LS.set(catalogKey, shared);
    shLast = Date.now();
    shFailure = '';
    return true;
  }).catch(err => {
    shFailure = /^(403|429)$/.test(err.message)
      ? shText('GitHub is limiting requests. Try again later.', 'GitHub limita las consultas. Intente más tarde.')
      : shText('Could not refresh. Check your connection and try again.', 'No se pudo actualizar. Revise su conexión e intente de nuevo.');
    return false;
  }).finally(() => { shRequest = null; renderShared(); });
  renderShared();
  return shRequest;
}
async function shAudio(s) {
  const file = encodeURIComponent(s.file);
  const urls = ['songs/' + file, 'https://raw.githubusercontent.com/plw2026/herradura-fishing/gh-pages/songs/' + file];
  for (const url of urls) {
    try {
      const r = await fetchT(url + '?v=' + encodeURIComponent(s.sha || s.size), {cache:'no-store'}, 90000);
      if (!r.ok || /^text\/|^application\/(json|xml)/i.test(r.headers.get('content-type') || '')) continue;
      const blob = await r.blob();
      if (!blob.size || blob.size !== s.size) continue;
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
async function getShared(file) {
  if (shBusy || importing) return;
  const progress = $('musicProg');
  if (OFF()) { progress.textContent = shText('Connect to the internet to update songs.', 'Conéctese a internet para actualizar canciones.'); return; }
  const list = plist, label = shPlaylist();
  shBusy = true;
  const controls = [$('pl-kike'), $('pl-captain'), $('addSongs')];
  controls.forEach(b => b.disabled = true);
  progress.textContent = shText('Checking for songs…', 'Buscando canciones…');
  renderShared();
  let n = 0, skipped = 0, full = false;
  const bad = [];
  try {
    if (!await loadShared()) { progress.textContent = shFailure; return; }
    const wanted = file ? shared.filter(s => s.file === file) : shared.slice();
    if (!wanted.length) { progress.textContent = shText('No songs available to download.', 'No hay canciones para descargar.'); return; }
    const records = await store('readonly', st => st.getAll()) || [];
    const missing = wanted.filter(s => !shFind(s, records, list));
    skipped = wanted.length - missing.length;
    if (missing.length) {
      try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
    }
    for (let i = 0; i < missing.length; i++) {
      const s = missing[i];
      progress.textContent = shText('Saving ', 'Guardando ') + (i + 1) + '/' + missing.length + ' · ' + s.name;
      try {
        const previous = records.find(rec => rec.list === list && rec.sharedFile === s.file);
        const copy = records.find(rec => rec.sharedSHA === s.sha && rec.sharedFile === s.file && shMatch(rec, s));
        const blob = copy ? copy.blob : await shAudio(s);
        const record = { id: previous ? previous.id : 'shared:' + list + ':' + s.file,
          list, name: s.name, size: blob.size, type: blob.type, sharedFile:s.file, sharedSHA:s.sha,
          at: previous ? previous.at : Date.now() + i, blob };
        await store('readwrite', st => st.put(record));
        n++;
      } catch (err) {
        bad.push(s.name);
        if (err && err.name === 'QuotaExceededError') { full = true; break; }
        if (OFF()) break;
      }
    }
    const failed = missing.length - n;
    progress.textContent = label + ' · ' + (missing.length === 0
      ? shText('Up to date. All songs are saved offline.', 'Al día. Todas las canciones están guardadas sin conexión.')
      : shText('Saved offline: ', 'Guardadas sin conexión: ') + n + '.'
        + (skipped ? shText(' Already saved: ', ' Ya guardadas: ') + skipped + '.' : '')
        + (failed ? shText(' Still pending: ', ' Pendientes: ') + failed + ' (' + bad.slice(0, 2).join(', ') + '). '
          + (full ? shText('Free up space and retry.', 'Libere espacio y vuelva a intentar.') : shText('Tap Update songs to retry.', 'Toque Actualizar canciones para reintentar.')) : ''));
  } catch (err) {
    progress.textContent = shText('Could not access saved music. Check device storage.', 'No se pudo abrir la música guardada. Revise el espacio del dispositivo.');
  } finally {
    try { await loadSongs(); } finally {
      shBusy = false;
      controls.forEach(b => b.disabled = false);
      renderShared();
    }
  }
}
shUpdate.onclick = $('shAll').onclick = () => getShared();
function refreshMusic() {
  if (!shBusy && $('v-music').classList.contains('show')) {
    loadSongs();
    if (OFF() || shFailure || Date.now() - shLast > 60000) loadShared();
  }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshMusic(); });
addEventListener('online', refreshMusic);
addEventListener('offline', renderShared);
new MutationObserver(renderShared).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
/* Player: plays from a queue so switching playlists does not stop the song. */
let queue = [], qIdx = -1, repeat = LS.get('ff.repeat', 'all');
const PLAY_SVG = '<path d="M7 4v16l13-8z"/>', PAUSE_SVG = '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>';
const fmtT = t => { if (!isFinite(t)) return '0:00'; t = Math.floor(t); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const listName = l => l === 'captain' ? "Captain's music" : "Kike's music";
function playFrom(list, i) {
  if (!list[i]) return; queue = list.slice(); qIdx = i;
  const s = queue[i]; if (curURL) URL.revokeObjectURL(curURL);
  curURL = URL.createObjectURL(s.blob); audio.src = curURL;
  audio.play().catch(() => toast('Tap Play to start.'));
  $('nowTitle').textContent = s.name; $('nowList').textContent = listName(s.list);
  if ('mediaSession' in navigator) { try { navigator.mediaSession.metadata = new MediaMetadata({ title: s.name, artist: listName(s.list), album: 'Herradura Fishing' }); } catch (e) {} }
  renderSongs();
}
function play(i) { playFrom(songs, i); }
async function playRecord(rec) {
  try { const all = await store('readonly', st => st.getAll()); const list = all.filter(x => x.list === rec.list).sort((a, b) => a.at - b.at); playFrom(list, Math.max(0, list.findIndex(x => x.id === rec.id))); } catch (e) {}
}
function step(dir, auto) {
  if (!queue.length) { if (songs.length) play(0); return; }
  if (auto && repeat === 'one') { audio.currentTime = 0; audio.play().catch(() => {}); return; }
  let n;
  if (shuffle && queue.length > 1) { do n = Math.floor(Math.random() * queue.length); while (n === qIdx); }
  else { n = qIdx + dir; if (n >= queue.length || n < 0) { if (auto && repeat === 'off') { audio.pause(); audio.currentTime = 0; return; } n = (n + queue.length) % queue.length; } }
  playFrom(queue, n);
}
function seekBy(sec) { if (audio.duration) audio.currentTime = Math.max(0, Math.min(audio.duration - 0.5, audio.currentTime + sec)); }
function showRepeat() { const b = $('pRep'); b.classList.toggle('on', repeat !== 'off'); b.classList.toggle('one', repeat === 'one'); b.setAttribute('aria-label', repeat === 'off' ? 'Repeat: off' : repeat === 'all' ? 'Repeat: all' : 'Repeat: one song'); }
$('pPlay').onclick = () => { if (qIdx < 0 || !queue.length) { if (songs.length) play(0); return; } audio.paused ? audio.play().catch(() => {}) : audio.pause(); };
$('pNext').onclick = () => step(1); $('pPrev').onclick = () => { if (audio.currentTime > 3) audio.currentTime = 0; else step(-1); };
$('pBack').onclick = () => seekBy(-15); $('pFwd').onclick = () => seekBy(15);
$('pShuf').onclick = () => { shuffle = !shuffle; LS.set('ff.shuffle', shuffle); renderSongs(); };
$('pRep').onclick = () => { repeat = repeat === 'off' ? 'all' : repeat === 'all' ? 'one' : 'off'; LS.set('ff.repeat', repeat); showRepeat(); };
showRepeat();
audio.onended = () => step(1, true);
audio.onplay = audio.onpause = () => {
  $('playIcon').innerHTML = audio.paused ? PLAY_SVG : PAUSE_SVG; $('pPlay').setAttribute('aria-label', audio.paused ? 'Play' : 'Pause');
  $('player').classList.toggle('on', !audio.paused);
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = audio.paused ? 'paused' : 'playing';
  renderSongs();
};
let seeking = false;
const showTime = () => {
  const d = audio.duration || 0, c = audio.currentTime || 0;
  if (!seeking) $('seek').value = d ? Math.round(c / d * 1000) : 0;
  $('seek').style.setProperty('--p', ($('seek').value / 10) + '%');
  $('tCur').textContent = fmtT(c); $('tDur').textContent = fmtT(d);
  if ('mediaSession' in navigator && d && navigator.mediaSession.setPositionState) { try { navigator.mediaSession.setPositionState({ duration: d, position: Math.min(c, d), playbackRate: audio.playbackRate }); } catch (e) {} }
};
audio.ontimeupdate = showTime; audio.onloadedmetadata = showTime;
$('seek').oninput = () => { seeking = true; $('seek').style.setProperty('--p', ($('seek').value / 10) + '%'); if (audio.duration) $('tCur').textContent = fmtT($('seek').value / 1000 * audio.duration); };
$('seek').onchange = () => { if (audio.duration) audio.currentTime = $('seek').value / 1000 * audio.duration; seeking = false; };
if ('mediaSession' in navigator) {
  const h = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (e) {} };
  h('play', () => audio.play()); h('pause', () => audio.pause());
  h('nexttrack', () => step(1)); h('previoustrack', () => step(-1));
  h('seekbackward', d => seekBy(-((d && d.seekOffset) || 15))); h('seekforward', d => seekBy((d && d.seekOffset) || 15));
  h('seekto', d => { if (d && d.seekTime != null) audio.currentTime = d.seekTime; });
}
$('pl-captain').onclick = () => { if (shBusy || importing) return; $('musicProg').textContent = ''; plist = 'captain'; LS.set('ff.plist', plist); loadSongs(); };
$('pl-kike').onclick = () => { if (shBusy || importing) return; $('musicProg').textContent = ''; plist = 'kike'; LS.set('ff.plist', plist); loadSongs(); };

/* ---------- map download ---------- */
function plannedTiles() {
  const list = [];
  for (const z of [8, 9, 10, 11]) list.push(...tilesFor(z, BOX));
  if ($('optZ12').checked) {
    const [n] = dest(HOME.lat, HOME.lon, 100, 0), [s] = dest(HOME.lat, HOME.lon, 100, 180), [, e] = dest(HOME.lat, HOME.lon, 100, 90), [, w] = dest(HOME.lat, HOME.lon, 100, 270);
    list.push(...tilesFor(12, { n: Math.min(n, BOX.n), s: Math.max(s, BOX.s), e: Math.min(e, BOX.e), w: Math.max(w, BOX.w) }));
  }
  return list;
}
let dlRunning = false;
async function downloadMaps() {
  if (dlRunning) return;
  if (!navigator.onLine) { toast('You need internet for the download. Do it at home on Wi-Fi.'); return; }
  const c = await openCache(); if (!c) { $('dlTxt').textContent = 'This browser window cannot save maps. Open the app from its own web address or Home Screen icon.'; return; }
  dlRunning = true; $('dlBtn').disabled = true;
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
  const tiles = plannedTiles(); const seam = $('optSeam').checked ? [9, 10, 11, 12].flatMap(z => tilesFor(z, BOX)) : [];
  let sat = [];
  if ($('optSat').checked) {
    const [n] = dest(HOME.lat, HOME.lon, SAT_KM, 0), [s] = dest(HOME.lat, HOME.lon, SAT_KM, 180), [, e] = dest(HOME.lat, HOME.lon, SAT_KM, 90), [, w] = dest(HOME.lat, HOME.lon, SAT_KM, 270);
    sat = [...[8, 9, 10, 11, 12].flatMap(z => tilesFor(z, BOX)), ...[13, 14].flatMap(z => tilesFor(z, { n, s, e, w }))];
  }
  const jobs = [...tiles.map(t => ({ url: TERR(...t), mode: 'cors', k: 'd' })), ...sat.map(t => ({ url: SAT(...t), mode: 'img', k: 's' })), ...seam.map(t => ({ url: SEAM(...t), mode: 'img', k: 'm' }))];
  const bad = { d: 0, s: 0, m: 0 }, why = {};
  let done = 0, failed = 0, bytes = 0, i = 0;
  const upd = () => { $('dlBar').style.width = (done / jobs.length * 100).toFixed(1) + '%'; $('dlTxt').textContent = `${done} of ${jobs.length} map pieces · ${(bytes / 1048576).toFixed(1)} MB${failed ? ` · ${failed} failed` : ''}`; };
  const worker = async () => {
    while (i < jobs.length) {
      const j = jobs[i++];
      try {
        let r = await c.match(j.url);
        if (!r) { r = await getNet(j.url, j.mode); if (r.ok) await c.put(j.url, r.clone()); else { failed++; bad[j.k]++; why[j.k] = r.type === 'opaque' ? 'blocked' : 'HTTP ' + r.status; } }
        if (r && r.ok) { const b = await r.clone().blob(); bytes += b.size; }
      } catch (e) { failed++; bad[j.k]++; why[j.k] = (e && e.name) || 'error'; }
      done++; if (done % 3 === 0 || done === jobs.length) upd();
    }
  };
  upd();
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker)); upd();
  try { $('dlTxt').textContent += ' · Getting charted rocks and reefs…'; const n = await fetchRocks(); toast(`Saved ${n} charted rocks, reefs and islets.`); }
  catch (e) { toast('Could not get charted rocks right now. Everything else is saved.'); }
  LS.set('ff.z12', $('optZ12').checked); LS.set('ff.seamDl', $('optSeam').checked); LS.set('ff.satDl', $('optSat').checked);
  if (!bad.d) {
    LS.set('ff.maps', { at: Date.now(), n: jobs.length, z12: $('optZ12').checked });
    $('dlTxt').textContent = 'Depth map saved. It works offline now.' + (bad.s ? ` Satellite photos could not be saved (${bad.s}, ${why.s}); the sharp satellite still shows when you have internet.` : '') + (bad.m ? ' Some sea marks could not be saved.' : '');
  } else $('dlTxt').textContent += ' · Some pieces failed. Tap Download maps again to finish.';
  if (/[?&]debug/.test(location.search)) $('dlTxt').textContent += ` [d ${bad.d} ${why.d || ''} · s ${bad.s} ${why.s || ''} · m ${bad.m} ${why.m || ''}]`;
  dlRunning = false; $('dlBtn').disabled = false; depthLayer && depthLayer.redraw(); mapPill(); renderSpots(); checkSaved();
}
$('dlBtn').onclick = downloadMaps;
$('dlClear').onclick = async () => { try { await caches.delete(TILE_CACHE); } catch (e) {} elevMem.clear(); LS.set('ff.maps', null); LS.set('ff.found', []); LS.set('ff.osmrocks', []); drawRocks(); mapPill(); depthLayer.redraw(); drawFound(); renderSpots(); checkSaved(); toast('Maps deleted from this phone.'); };
$('optZ12').checked = LS.get('ff.z12', false); $('optSeam').checked = LS.get('ff.seamDl', false); $('optSat').checked = LS.get('ff.satDl', true);
function mapPill() { const m = LS.get('ff.maps', null); const p = $('mappill'); p.textContent = m ? 'Maps saved' : 'Maps: not saved'; p.className = 'pill ' + (m ? 'ok' : 'warn'); }
function netPill() { const p = $('netpill'); p.textContent = navigator.onLine ? 'Online' : 'Offline'; p.className = 'pill ' + (navigator.onLine ? '' : 'ok'); }
addEventListener('online', netPill); addEventListener('offline', netPill);

/* ---------- views ---------- */
function selectView(v) {
  document.querySelectorAll('section.view').forEach(s => s.classList.toggle('show', s.id === 'v-' + v));
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === v));
  if (v === 'map' && map) setTimeout(() => map.invalidateSize(), 30);
  if (v === 'fish') renderFish();
  if (v === 'spots') renderSpots();
  if (v === 'music') { loadSongs(); loadShared(); }
  try { history.replaceState(null, '', '#' + v); } catch (e) {}
}
document.querySelectorAll('nav button').forEach(b => b.onclick = () => selectView(b.dataset.v));
addEventListener('resize', () => { if ($('v-fish').classList.contains('show')) renderFish(); });

/* ---------- environment ---------- */
function envNote() {
  let framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
  const sw = !framed && 'serviceWorker' in navigator && location.protocol === 'https:';
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  let h;
  if (standalone) h = '<b>Installed.</b> You are using the Home Screen app.';
  else if (sw) h = '<b>Ready to install.</b> Follow step 2 below, then download the maps from the Home Screen app. On iPhone, maps saved in Safari do not carry over to the Home Screen app.';
  else h = '<b>Preview only.</b> This copy runs inside a viewer that blocks offline saving, map downloads and GPS. Put the app files on a website (https) and open it in Safari to install it.';
  $('envNote').innerHTML = h;
}

/* ---------- what is saved on this phone ---------- */
const isApp = () => !!(navigator.standalone || matchMedia('(display-mode: standalone)').matches);
let savedInfo = null;
async function checkSaved() {
  const info = { d: 0, dNeed: 0, s: 0, rocks: LS.get('ff.osmrocks', []).length, app: isApp(), ok: false };
  for (const z of [8, 9, 10, 11]) info.dNeed += tilesFor(z, BOX).length;
  try {
    const c = await openCache();
    if (c) for (const r of await c.keys()) { if (/terrarium/.test(r.url)) info.d++; else if (/eox/.test(r.url)) info.s++; }
  } catch (e) {}
  info.ok = info.d >= info.dNeed * 0.95;
  savedInfo = info; renderSaved(); return info;
}
function renderSaved() {
  const i = savedInfo; if (!i) return;
  const row = (ok, t, n) => `<i class="dot ${ok === true ? 'ok' : ok === false ? 'no' : ''}"></i><b>${t}</b><span class="n">${n}</span>`;
  $('saveStatus').innerHTML = `<div class="status">${row(i.ok, 'Depth map', `${Math.min(i.d, i.dNeed)} of ${i.dNeed}`)}${row(i.s > 300 ? true : i.s ? null : false, 'Satellite photos', `${i.s}`)}${row(i.rocks ? true : null, 'Charted rocks', `${i.rocks}`)}${row(i.app ? true : null, 'Opened from Home Screen', i.app ? 'Yes' : 'No')}</div>`;
  const b = $('offBanner');
  if (OFF() && !i.ok) {
    b.innerHTML = i.app ? 'No saved map on this phone yet. Connect to Wi-Fi, open Setup and tap Download maps.' : 'No saved map in this browser. Open the app from its Home Screen icon. Maps saved there only show there.';
    b.classList.add('show');
  } else b.classList.remove('show');
  const p = $('mappill'); p.textContent = i.ok ? 'Maps saved' : 'Maps: not saved'; p.className = 'pill ' + (i.ok ? 'ok' : 'warn');
}
addEventListener('online', () => { netPill(); renderSaved(); setBase(opts.base); }); addEventListener('offline', () => { netPill(); renderSaved(); setBase(opts.base); });

/* ---------- start ---------- */
netPill(); mapPill(); envNote();
try { initMap(); } catch (e) { $('map').innerHTML = '<p style="padding:20px">The map could not start.</p>'; }
{ const p = crParts(Date.now()); dayT0 = crMidnight(p.y, p.m, p.d); setDay(dayT0); renderWeek(); }
renderSpots(); checkSaved();
const start = (location.hash || '').slice(1); if (['map', 'fish', 'spots', 'music', 'setup'].includes(start)) selectView(start);
setTimeout(() => { if (savedInfo && !savedInfo.ok && !OFF()) toast('First time? Go to Setup and download the maps while you have internet.'); }, 1500);
try { if ('serviceWorker' in navigator && location.protocol === 'https:' && window.self === window.top) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
}
