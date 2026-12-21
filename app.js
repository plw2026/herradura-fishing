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
    d[q + 3] = (opts.base === 'chart' || (opts.base==='bed' && !bedURL)) ? 255 : opts.base==='bed' ? (water ? 54 : 0) : water ? Math.round(255 * Math.min(1, opts.alpha + Math.min(0.35, -e / 600)) * Math.min(1, Math.max(0, (-e - 1.5) / 12))) : 0;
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
      cachedFetch(SAT(c.z, c.x, c.y), { mode: 'img', cacheOnly: OFF() }).then(r => r ? r.blob() : null).then(bl => { if (bl && bl.size) { const src=URL.createObjectURL(bl);img.onload=img.onerror=()=>{URL.revokeObjectURL(src);done(null,img);};img.src=src; } else done(new Error('none'), img); }).catch(() => done(new Error('none'), img));
      return img;
    }
  });
  satLayer = new Sat('', { maxNativeZoom: 14, maxZoom: 18, attribution: 'Satellite: EOxCloudless 2025 by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2025)' });
  satHDLayer = L.tileLayer(SATHD, { maxNativeZoom: 18, maxZoom: 18, attribution: 'Sharp satellite: Esri, Maxar, Earthstar Geographics (online only)' });
  map.createPane('bm'); map.getPane('bm').style.zIndex = 150;
  L.tileLayer('bm/{z}/{x}/{y}.jpeg', { pane: 'bm', minNativeZoom: 4, maxNativeZoom: 7, maxZoom: 18, bounds: L.latLngBounds([8.6, -86.0], [10.6, -83.8]), attribution: 'Overview relief: NASA Blue Marble' }).addTo(map);
  map.createPane('depth'); map.getPane('depth').style.zIndex = 250;
  depthLayer = new Depth({ pane: 'depth', tileSize: 256, maxZoom: 18, keepBuffer: 1, updateWhenIdle: true, attribution: 'Depths: Mapzen terrain tiles (NOAA ETOPO1, GMRT, SRTM)' }).addTo(map);
  const Seam = L.TileLayer.extend({
    createTile(c, done) {
      const img = document.createElement('img'); img.alt = '';
      cachedFetch(SEAM(c.z, c.x, c.y), { mode: 'img', cacheOnly: OFF() }).then(r => r ? r.blob() : null).then(bl => { if (bl && bl.size) { const src=URL.createObjectURL(bl);img.onload=img.onerror=()=>{URL.revokeObjectURL(src);done(null,img);};img.src=src; } else done(null, img); }).catch(() => done(null, img));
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
  if (b!=='bed' && bedLayer && map.hasLayer(bedLayer)) map.removeLayer(bedLayer);
  if (b==='bed') void drawBed();
  if (b === 'sat' || (b==='sathd' && OFF())) { satLayer.addTo(map); if (!OFF()) satHDLayer.addTo(map); else map.removeLayer(satHDLayer); }
  else if (b === 'sathd') { map.removeLayer(satLayer); satHDLayer.addTo(map); if (!navigator.onLine) toast('Sharp satellite needs internet. Offline, use Satellite instead.'); }
  else { map.removeLayer(satLayer); map.removeLayer(satHDLayer); }
  depthLayer && depthLayer.redraw();
}
const ROCK_ICON = L.divIcon({ className: '', iconSize: [16, 16], html: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" fill="#3a1020" stroke="#fff" stroke-width="1.5"/><path d="M5 5l6 6M11 5l-6 6" stroke="#fff" stroke-width="1.6"/></svg>' });
const ROCK_NAMES = { buoy_lateral:'Lateral buoy', buoy_cardinal:'Cardinal buoy', buoy_special_purpose:'Special buoy', light_major:'Light', light_minor:'Light', beacon_lateral:'Lateral beacon', beacon_cardinal:'Cardinal beacon', rock: 'Rock', bare_rock: 'Bare rock', stone: 'Rock', reef: 'Reef', shoal: 'Shoal', wreck: 'Wreck', obstruction: 'Obstruction', islet: 'Islet', cliff: 'Cliff' };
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
      const m = /^(buoy|light|beacon)/.test(f.k)?L.circleMarker([f.lat,f.lon],{radius:5,color:'#082339',weight:2,fillColor:'#53ffea',fillOpacity:.95}):L.marker([f.lat, f.lon], { icon: ROCK_ICON }); m.bindTooltip(esc(name), { className: 'tip', direction: 'top', offset: [0, -8] });
      m.on('click', ev => { L.DomEvent.stopPropagation(ev); showPoint(f.lat, f.lon, info); });
      rocksLayer.addLayer(m);
    }
  }
}
async function fetchRocks() {
  const bb = `${BOX.s},${BOX.w},${BOX.n},${BOX.e}`;
  const q = `[out:json][timeout:24];(node["natural"~"^(rock|bare_rock|stone|reef|shoal)$"](${bb});way["natural"~"^(reef|shoal|bare_rock|rock)$"](${bb});node["seamark:type"~"^(rock|wreck|obstruction|buoy_lateral|buoy_cardinal|buoy_special_purpose|light_major|light_minor|beacon_lateral|beacon_cardinal)$"](${bb});node["place"="islet"](${bb});way["place"="islet"](${bb}););out body geom;`;
  let j=null;
  for(const endpoint of ['https://overpass.private.coffee/api/interpreter',OVERPASS]){
    if(OFF()||stopSync)break;
    try{
      const r=await fetchT(endpoint+'?data='+encodeURIComponent(q),{cache:'no-store'},29000);
      if(!r.ok)continue;
      const data=await r.json();
      if(!data.remark&&data.elements?.some(el=>Number.isFinite(el.lat)||el.geometry?.length)){j=data;break;}
    }catch{}
  }
  if(!j)throw Error('map service unavailable');
  const out=[];
  for (const el of j.elements || []) {
    const t = el.tags || {}; const k = t.place === 'islet' ? 'islet' : t['seamark:type'] || t.natural || 'rock';
    const name = typeof t.name === 'string' ? t.name.slice(0, 60) : '';
    if (el.type === 'node' && typeof el.lat === 'number') out.push({ k, name, lat: +el.lat.toFixed(6), lon: +el.lon.toFixed(6) });
    else if (el.type === 'way' && Array.isArray(el.geometry) && el.geometry.length) {
      const g = el.geometry.filter(p => p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)).map(p => [+p.lat.toFixed(6), +p.lon.toFixed(6)]);
      if(!g.length)continue;
      const lat = g.reduce((a, p) => a + p[0], 0) / g.length, lon = g.reduce((a, p) => a + p[1], 0) / g.length;
      out.push({ k, name, lat, lon, g: g.length > 400 ? g.filter((_, i) => i % Math.ceil(g.length / 400) === 0) : g });
    }
  }
  if(!out.length||j.remark)throw Error('no data');
  localStorage.setItem('ff.osmrocks',JSON.stringify(out)); drawRocks(); return out.length;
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
  if (!d) depthTxt = '<span class="mute">No map data here yet. Use Settings → Download all.</span>';
  else if (d.shore) depthTxt = 'Shallow water near shore. The map has no depth here.';
  else if (d.elev >= 0) depthTxt = `Land, about ${Math.round(d.elev)} m high`;
  else depthTxt = `<span class="big">${Math.round(-d.elev)} m</span><div class="small mute">${fmtDepth(-d.elev)} · mapped, not measured</div>`;
  let fromMe = '';
  if (lastFix) { const k2 = hav(lastFix.lat, lastFix.lon, lat, lon), b2 = brg(lastFix.lat, lastFix.lon, lat, lon); fromMe = `<div class="small">From you: ${fmtDist(k2)}, heading ${Math.round(b2)}° ${compass(b2)}</div>`; }
  box.innerHTML = `${spot ? `<b>${esc(spot.n)}</b>${spot.sp ? `<div class="small">${esc(spot.sp)}</div>` : ''}${spot.t ? `<div class="small mute">${esc(spot.t)}</div>` : ''}${spot.note ? `<div class="small mute">${esc(spot.note)}</div>` : ''}` : ''}
    <div style="margin:6px 0">${depthTxt}</div>
    ${d && !d.shore && d.elev < 0 ? '<div id="depthTransect"></div>' : ''}
    <div class="small">From marina: ${fmtDist(km)}, heading ${Math.round(bb)}° ${compass(bb)}</div>${fromMe}
    <div class="small mute">${fmtLL(lat, lon)}</div>
    <div class="row" style="margin-top:8px"><button class="primary" id="iSave">Save spot here</button><button id="iClose">Close</button></div>`;
  if ($('depthTransect')) bottomProfile(lat,lon);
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
    if (grid.size < tiles.length * 0.5) { toast('Download the maps first (Settings tab).'); return; }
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
  const items = [['contours', 'Depth contour lines'], ['structure', 'Steep drop-offs in pink'], ['rocks', 'Mapped rocks, reefs and sea marks'], ['seamarks', 'Sea marks (OpenSeaMap)'], ['rings', 'Distance rings 25, 50, 100 km']];
  const bases = [['bed',tr('Seafloor relief','Fondo marino'),tr('GEBCO and depth contours','GEBCO y curvas de profundidad')],['sat', 'Satellite + depths', 'Sharp photos when online, saved photos offline.'], ['sathd', 'Sharp satellite + depths', 'Needs internet. Shows rocks, docks and boats up close.'], ['chart', 'Depth chart only', 'Works offline. Depth colors on water, shaded hills on land.']];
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
  try { deviceSongs=(await store('readonly',s=>s.getAll()))||[]; songs=visibleSongs(deviceSongs); }
  catch (e) { songs = []; $('songs').innerHTML = '<li class="mute">Song storage is not available here. Open the app from the Home Screen.</li>'; return; }
  renderSongs(); usage(); renderShared();
}
function renderSongs() {
  $('songs').innerHTML = songs.length ? songs.map((s, i) => { const on = curSong() && curSong().id === s.id; return `<li class="${on ? 'playing' : ''}"><div class="t"><b>${esc(s.name)}</b><span class="small mute">${(s.size / 1048576).toFixed(1)} MB</span></div><button data-p="${i}" aria-label="Play">${on && !audio.paused ? 'Playing' : 'Play'}</button>${isSharedTrack(s)?'<span class="tag">'+tr('Saved','Guardada')+'</span>':`<button data-x="${i}" aria-label="Remove">✕</button>`}</li>`; }).join('') : '<li class="mute">No songs in this playlist yet.</li>';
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
/* Public folder, one validated offline copy per device, private imports per profile. */
const tr = (en, es) => document.documentElement.lang === 'es' ? es : en;
const profiles = {kike:'Kike', captain:'Captain', ana:'Ana'};
if (!Object.hasOwn(profiles, plist)) plist = 'captain';
const apiRoot = 'https://api.github.com/repos/plw2026/herradura-fishing';
const catalogKey = 'ff.songIndex.v1';
let shared = LS.get(catalogKey, []);
if (!Array.isArray(shared)) shared = [];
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
  return [...common.values(),...personal.filter(r=>![...common.values()].some(t=>t.name===r.name&&t.size===r.size))].sort((a,b)=>a.at-b.at);
}
const isSharedTrack = r=>r.list==='device'||!!r.sharedFile||/^w\d/.test(r.id);
function musicSummary() {
  const n = shared.filter(s=>sharedRecord(s)).length;
  return n+'/'+shared.length+' '+tr('saved','guardadas');
}
function renderShared() {
  if (!$('songSummary')) return;
  $('songSummary').textContent = (shared.length ? musicSummary() : tr('No published audio found','Sin audio publicado'))+
    (catalogOK ? '' : tr(' · Last known list',' · Última lista conocida'));
  const missing = shared.filter(s=>!sharedRecord(s));
  $('songMissing').textContent = missing.length ? tr('Pending: ','Pendientes: ')+missing.slice(0,5).map(s=>s.name).join(' · ')+(missing.length>5?' …':'') : '';
  if ($('statMusic') && !shBusy && !(dlRunning && stats.Music?.state==='bad')) {
    const saved=shared.filter(s=>sharedRecord(s)).length;
    if(shared.length)statusRow('Music',musicSummary()+(catalogOK?'':tr(' · Last list',' · Última lista')),saved===shared.length?'good':'bad');
    else if(!stats.Music)statusRow('Music',tr('Check with Update','Use Actualizar'),'');
  }
}
async function catalog() {
  const sources = [
    apiRoot+'/contents/songs?ref=gh-pages',
    apiRoot+'/git/trees/gh-pages?recursive=1'
  ];
  for (const url of sources) {
    try {
      const r = await fetchT(url,{cache:'no-store',headers:{Accept:'application/vnd.github+json'}},13000);
      if(r.status===403 || r.status===429) break;
      if(!r.ok) continue;
      const data = await r.json();
      if(!Array.isArray(data)&&(!Array.isArray(data.tree)||data.truncated)) continue;
      const files = Array.isArray(data)?data.filter(f=>f.type==='file'):data.tree.filter(f=>f.type==='blob'&&/^songs\/[^/]+$/.test(f.path)).map(f=>({...f,name:f.path.slice(6)}));
      const result = files.filter(f=>f.size>0&&/\.(mp3|m4a|wav|aac)$/i.test(f.name)).map(f=>({file:f.name,name:f.name.replace(/\.[^.]+$/,''),size:f.size,sha:f.sha}));
      if (!result.length && shared.length) continue;
      shared=result;
      LS.set(catalogKey,shared);
      catalogAt=Date.now();catalogOK=true;return true;
    } catch(e) { if(OFF()) break; }
  }
  catalogOK=false;
  // Bootstraps a new device with the known published file when the GitHub list is temporarily unavailable.
  if(!shared.length)shared=[{file:'HADES 66 - MILWAUKEE 2 ( OFFICIAL VIDEO ).mp3',name:'HADES 66 - MILWAUKEE 2 ( OFFICIAL VIDEO )',size:0,sha:''}];
  LS.set(catalogKey,shared);
  return false;
}
function loadShared(force=false) {
  if(OFF()){renderShared();return Promise.resolve(false);}
  if(catalogRequest)return catalogRequest;
  if(!force && catalogOK && Date.now()-catalogAt<60000)return Promise.resolve(true);
  catalogRequest=catalog().finally(()=>{catalogRequest=null;renderShared();});
  return catalogRequest;
}
async function syncAllSongs(report) {
  shBusy=true;
  try {
    const fresh=await loadShared(true);
    const records=await store('readonly',s=>s.getAll())||[];
    let bad=0, ok=0;
    for (const s of shared) {
      if (stopSync) break;
      report((ok+bad+1)+'/'+shared.length+' · '+s.name);
      if(sharedRecord(s,records)){ok++;continue;}
      try {
        const blob=await shAudio(s);
        const id='device:'+s.file;
        const rec={id,list:'device',name:s.name,size:blob.size,sharedFile:s.file,sharedSHA:s.sha,at:Date.now(),type:blob.type,blob};
        await store('readwrite',st=>st.put(rec));
        const persisted=await store('readonly',st=>st.get(id));
        if(!shMatch(persisted,s))throw Error('save');
        records.push(rec);ok++;
      } catch(err) {bad++; if(err.name==='QuotaExceededError'||OFF()) break;}
    }
    await loadSongs();
    return [fresh && ok===shared.length, musicSummary()+(fresh?'':tr(' · Catalog unavailable',' · Catálogo sin conexión'))];
  } finally {shBusy=false;}
}
function refreshMusic() {
  if (!shBusy && ($('v-music').classList.contains('show') || $('v-setup').classList.contains('show'))) {loadSongs(); loadShared();}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshMusic();});
addEventListener('online',refreshMusic);


async function shAudio(s) {
  const file = encodeURIComponent(s.file);
  const urls = ['songs/' + file, 'https://raw.githubusercontent.com/plw2026/herradura-fishing/gh-pages/songs/' + file];
  for (const url of urls) {
    try {
      const r = await fetchT(url + '?v=' + encodeURIComponent(s.sha || s.size), {cache:'no-store'}, 90000);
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

/* Player: plays from a queue so switching playlists does not stop the song. */
let queue = [], qIdx = -1, repeat = LS.get('ff.repeat', 'all');
const PLAY_SVG = '<path d="M7 4v16l13-8z"/>', PAUSE_SVG = '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>';
const fmtT = t => { if (!isFinite(t)) return '0:00'; t = Math.floor(t); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const listName = l => l==='device'?tr('Shared music','Música compartida'):(profiles[l]||profileName());
function playFrom(list, i) {
  if (!list[i]) return; queue = list.slice(); qIdx = i;
  const s = queue[i]; if (curURL) URL.revokeObjectURL(curURL);
  curURL = URL.createObjectURL(s.blob); audio.src = curURL;
  audio.play().catch(() => toast('Tap Play to start.'));
  $('nowTitle').textContent = s.name; $('nowList').textContent = listName(isSharedTrack(s)?'device':s.list);
  if ('mediaSession' in navigator) { try { navigator.mediaSession.metadata = new MediaMetadata({ title: s.name, artist: listName(isSharedTrack(s)?'device':s.list), album: 'Herradura Fishing' }); } catch (e) {} }
  renderSongs();
}
function play(i) { playFrom(songs, i); }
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
function netPill() { const p = $('netpill'); p.textContent = !OFF() ? 'Online' : 'Offline'; p.className = 'pill ' + (!OFF() ? '' : 'ok'); }
addEventListener('online', netPill); addEventListener('offline', netPill);

/* ---------- views ---------- */
function selectView(v) {
  if(v==='music' && !$('v-music').classList.contains('show')) $('v-music').scrollTop=0;
  document.querySelectorAll('section.view').forEach(s => s.classList.toggle('show', s.id === 'v-' + v));
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === v));
  if (v === 'map' && map) setTimeout(() => map.invalidateSize(), 30);
  if (v === 'fish') renderFish();
  if (v === 'spots') renderSpots();
  if (v === 'water') {waterView.scrollTop=0;renderWater();waterUpdate();}
  if (v === 'setup') {setup.scrollTop=0;checkSaved();loadSongs();loadShared();}
  if (v === 'music') { loadSongs(); loadShared(); }
  try { history.replaceState(null, '', '#' + v); } catch (e) {}
}

addEventListener('resize', () => { if ($('v-fish').classList.contains('show')) renderFish(); });

/* Profiles, main navigation, and a single device download panel. */
const setup=$('v-setup'), musicView=$('v-music');
const localStyles=document.createElement('style');
localStyles.textContent=`
[hidden]{display:none!important}
nav{grid-template-columns:repeat(6,minmax(0,1fr))}nav button{font-size:clamp(9px,2.65vw,12px);padding:6px 0;min-width:0;white-space:nowrap}
#v-water,#v-setup,#v-music{padding:16px max(14px,calc((100% - 680px)/2)) 52px}
#v-water a,#v-setup a{color:var(--sky)}#v-setup h2,#v-water h2,#v-music h2{margin:0 0 13px;letter-spacing:-.04em}
#v-setup .small,#v-water .small,#v-music .small{font-size:13px;line-height:1.55}
#v-setup .card p,#v-water .card p{margin:8px 0}
.ocean-card{background:radial-gradient(130% 145% at 90% -20%,#10546699,transparent 64%),linear-gradient(140deg,#123454,#0c223d)!important}
.ocean-label{color:#67e4d4;font-size:11px;font-weight:750;letter-spacing:.12em;text-transform:uppercase}
.people{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:10px 0 12px}
.people button{display:grid;justify-items:center;font-size:14px;gap:6px;padding:10px 2px;min-width:0}
.people button[aria-pressed=true]{background:#28cfbc1a;box-shadow:0 0 0 1px #4ad6c8 inset;color:#88ffed}
.ava{border-radius:50%;height:46px;width:46px;background:linear-gradient(145deg,#386989,#173e5d);display:inline-grid;place-items:center;overflow:hidden;color:#e6ffff;font-size:18px;font-weight:740;box-shadow:inset 0 0 0 1px #ffffff28}
.ava.ana{background:linear-gradient(140deg,#ac6290,#663d78)}.ava.kike{background:linear-gradient(140deg,#1d938f,#125762)}.ava img{height:100%;width:100%;object-fit:cover}
#who{border:0;display:grid;place-items:center;min-width:38px;padding:0;background:none}#who .ava{width:34px;height:34px;font-size:15px}
#v-music .list .t,#v-setup .list .t{min-width:0;overflow-wrap:anywhere}.actionPair{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:15px 0}
.actionPair button{font-size:15px;padding:7px;min-height:50px}.actionPair button[disabled]{opacity:.6}
#packStats{margin:8px 0 4px}.packRow{display:grid;grid-template-columns:9px minmax(0,1fr) minmax(68px,50%);gap:8px;align-items:center;font-size:13px;padding:10px 0;border-bottom:1px solid var(--line)}
.packRow:last-child{border-bottom:0}.packRow i{height:7px;width:7px;border-radius:50%;background:#90a6bd}.packRow i.good{background:#5ce8b4}.packRow i.bad{background:#ffbf68}.packRow i.active{background:#70bcf7}
.packRow span{text-align:right;color:#bad4e9;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}.metric{background:#061a30a8;border:1px solid #a6ddeb1c;border-radius:14px;padding:11px;min-width:0}.metric strong{display:block;color:#effbff;font-size:clamp(17px,4.9vw,23px);font-variant-numeric:tabular-nums;letter-spacing:-.03em}.metric span{color:#a7c2d9;font-size:12px;display:block}
.seaFlow{overflow-x:auto}.seaFlow table{width:100%;border-collapse:collapse;font-size:13px;text-align:left;white-space:nowrap}.seaFlow td,.seaFlow th{padding:10px 12px 10px 0;border-bottom:1px solid var(--line);font-variant-numeric:tabular-nums}.seaFlow th{color:#8be2e1}
#zoneBar button{padding:5px;font-size:13px}#zoneBar button[aria-pressed=true]{color:#85fbe7;border-color:#39bfaf;background:#1e786645}
#info{max-height:73%;overflow-y:auto}#dlgBox{overflow-y:auto;max-height:88dvh}
@media(max-width:390px){#v-music .ctrls{gap:2px}#v-music .ctrls button{min-width:0;flex-shrink:1;padding:0}#v-music .ctrls svg{max-width:100%}}
#packStatus{overflow-wrap:anywhere}.sourceNotes summary{cursor:pointer;font-weight:650;min-height:36px}.sourceNotes[open] summary{margin-bottom:10px}
#pickPicture{position:relative;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;border-radius:12px;padding:10px 15px;min-height:44px;border:1px solid var(--line);font-size:14px}#headshot{opacity:0;position:absolute;inset:0;cursor:pointer;min-height:100%;width:100%}
@media(max-width:620px){header #mappill{display:none}header h1{font-size:17px;line-height:1.12}header h1:before{display:none}header{gap:5px}#netpill{font-size:10px;padding:4px 6px}}
@media(max-width:355px){header #netpill{display:none}.packRow{font-size:12px}.metrics{gap:6px}.metric{padding:9px}}
`;
document.head.appendChild(localStyles);
const newEl=(tag,id,cls)=>{const el=document.createElement(tag);el.id=id;if(cls)el.className=cls;return el;};
const waterView=newEl('section','v-water','view');
$('v-map').after(waterView);
const waterButton=document.createElement('button');
waterButton.dataset.v='water';
waterButton.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6q3 -3 6 0t6 0t8 0M2 12q3 -3 6 0t6 0t8 0M2 18q3 -3 6 0t6 0t8 0"/></svg><span></span>';
document.querySelector('nav [data-v=map]').after(waterButton);
const avatarButton=newEl('button','who');
document.querySelector('header').appendChild(avatarButton);
const photos=LS.get('ff.profile.photos',{})||{};
function badge(key) {
  const photo=photos[key];
  return '<span class="ava '+key+'">'+(typeof photo==='string'&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(photo)?'<img src="'+photo+'" alt=""/>':profiles[key][0])+'</span>';
}
function renderProfiles(){
  const row=Object.keys(profiles).map(key=>'<button type="button" aria-label="'+profiles[key]+'" data-person="'+key+'" aria-pressed="'+(plist===key)+'">'+badge(key)+profiles[key]+'</button>').join('');
  document.querySelectorAll('.people').forEach(box=>{
    box.innerHTML=row;
    box.querySelectorAll('button').forEach(btn=>btn.onclick=()=>useProfile(btn.dataset.person));
  });
  avatarButton.innerHTML=badge(plist);
  avatarButton.setAttribute('aria-label',profileName()+' · '+tr('Profiles and settings','Perfiles y ajustes'));
  $('photoLabel').textContent=tr('Choose photo for ','Elegir foto para ')+profileName();
  $('removePhoto').hidden=!photos[plist];
  $('profileHelp').textContent=tr('Photos and personal songs stay on this device. The shared library is available to all three profiles.','Las fotos y canciones personales se guardan en este dispositivo. Los tres perfiles tienen acceso a la biblioteca compartida.');
}
function useProfile(key){
  if(!Object.hasOwn(profiles,key)||importing)return;
  $('photoFeedback').textContent='';
  if(plist!==key){
    audio.pause();queue=[];qIdx=-1;audio.removeAttribute('src');audio.load();
    if(curURL){URL.revokeObjectURL(curURL);curURL=null;}
    $('nowTitle').textContent='Nothing playing';$('nowList').textContent='';
    plist=key;LS.set('ff.plist',key);$('musicProg').textContent='';songs=[];
  }
  renderProfiles();loadSongs();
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
$('toSettings').onclick=()=>selectView('setup');
const setText=(id,en,es)=>{$(id).textContent=tr(en,es);};
function paintLabels(){
  const nav=document.querySelector('nav');
  for(const [k,en,es] of [['setup','Settings','Ajustes'],['fish','Times','Horas']]){
    const el=nav.querySelector('[data-v='+k+']');
    const t=el.lastChild;
    if(t.nodeType===3)t.nodeValue=tr(en,es);
  }
  waterButton.querySelector('span').textContent=tr('Water','Mar');
  setText('settingsName','Settings','Ajustes');
  setText('packTitle','Offline on this device','Sin conexión en este dispositivo');
  setText('dlBtn','Download all','Descargar todo');setText('updatePack','Update','Actualizar');setText('stopPack','Stop','Detener');
  setText('packHint','Download once on Wi-Fi. Update checks every source for newer data and adds missing songs. Keep this screen open until it finishes.','Descargue una vez con wifi. Actualizar consulta todas las fuentes y agrega las canciones nuevas. Mantenga la pantalla abierta hasta terminar.');
  setText('profileTitle','Profiles','Perfiles');setText('removePhoto','Remove photo','Quitar foto');
  setText('toSettings','Open download settings','Abrir ajustes de descarga');
  setText('localHint','Add songs imports files for this profile. Published songs are saved for everyone on this device.','Agregar canciones importa archivos para este perfil. La música publicada se guarda para todos en este dispositivo.');
  setText('creditTitle','Map sources and limits','Fuentes y límites del mapa');setText('manageLabel','Manage map storage','Gestionar mapas');
  setText('cleanHint','Clears offline maps only. Your photos, songs and saved spots stay on this device.','Borra solo los mapas. Conserva las fotos, la música y los puntos guardados.');
  setText('dlClear','Delete maps','Borrar mapas');
  $('installTips').innerHTML='<b>'+tr('Before leaving shore','Antes de salir')+'</b><p class="small mute">'+tr('Install from Safari → Share → Add to Home Screen, or use Chrome → Install app. Open the home screen icon first and download there on each phone. Test in airplane mode. A different browser or private tab can have separate storage.','En Safari use Compartir → Agregar a inicio, o en Chrome → Instalar aplicación. Abra el ícono y descargue allí en cada teléfono. Pruebe en modo avión. Cada navegador puede guardar datos por separado.')+'</p>';
  renderProfiles();renderShared();renderSaved();renderWater();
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
  }).finally(()=>{fetchingWater=null;renderWater();});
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
    rows+='<tr><td>'+seaStamp(at*1000)+'</td><td>'+val(mo('wave_height'),'m')+'</td><td>'+val(mo('wave_period'),'s')+'</td><td>'+wind(sk('wind_speed_10m'))+'</td><td>'+seaSpeed(mo('ocean_current_velocity'))+'</td><td>'+val(sk('precipitation_probability'),'%',0)+'</td></tr>';
  }
  waterView.innerHTML='<h2>'+t('Water','Mar')+'</h2><div id="zoneBar" class="seg" style="grid-template-columns:1fr 1fr 1fr">'+zoneButtons+'</div>'+
    '<div class="card ocean-card"><div class="ocean-label">'+status+'</div><h3 style="margin:9px 0 2px">'+zoneName(waterZone)+' · '+seaStamp(sec*1000)+'</h3>'+
    '<div class="small mute">'+zone[2].toFixed(2)+'° N, '+Math.abs(zone[3]).toFixed(2)+'° W · '+t('Costa Rica time','Hora de Costa Rica')+'</div>'+
    '<div class="row" style="margin:12px 0"><select id="seaHour" style="width:100%" aria-label="'+t('Forecast hour','Hora del pronóstico')+'">'+[0,3,6,12,18,24,36,48,60,72].map(n=>'<option value="'+n+'" '+(horizon===n?'selected':'')+'>'+(n?'+'+n+' h · '+seaStamp((hSec()+n*3600)*1000):t('Current hour','Hora actual'))+'</option>').join('')+'</select></div>'+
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
    (w('weather_code')>=95?'<p class="warnbox">'+t('Thunderstorms forecast. Check official warnings.','Tormentas previstas. Consulte los avisos oficiales.')+'</p>':'')+
    '<p class="small mute">'+t('Last received · ','Última consulta · ')+dateLine+'</p><p class="small mute">'+t('A dash means no measurement is available. Coastal models can miss local conditions. For planning only. Use official charts and marine alerts.','Un guion indica datos no disponibles. Los modelos costeros son aproximados. Solo para planificación. Consulte cartas y avisos oficiales.')+'</p></div>'+
    '<div class="card"><div class="ocean-label">'+t('Seafloor','Fondo marino')+'</div><p class="small">'+t('Explore mapped relief, reefs, wrecks and steep slopes. Tap the map for a bottom profile. These are survey estimates, not live sonar.','Explore el relieve, arrecifes, naufragios y pendientes. Toque el mapa para ver el perfil. Son estimaciones, no sonar en vivo.')+'</p><button id="showBed">'+t('Open seafloor map','Ver fondo marino')+'</button><p class="small mute" id="bedState"></p></div>'+
    (rows?'<div class="card"><div class="ocean-label">'+t('Next 72 hours','Próximas 72 horas')+'</div><div class="seaFlow"><table><thead><tr>'+[t('Time','Hora'),t('Wave','Ola'),t('Period','Período'),t('Wind','Viento'),t('Current','Corriente'),t('Rain','Lluvia')].map(n=>'<th>'+n+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div></div>':'')+
    '<div class="card"><div class="ocean-label">'+t('Herradura · Estimated tides','Herradura · Mareas estimadas')+'</div>'+tide+'<p class="small mute">'+t('Local tide estimate. Its reference level differs from the global sea level above.','Estimación local con referencia distinta del nivel medio global.')+'</p></div>'+
    '<p class="small mute"><a href="https://open-meteo.com/en/docs/marine-weather-api" target="_blank" rel="noopener">Open-Meteo</a> · Météo-France / Copernicus Marine · ECMWF · DWD · NOAA · CC BY 4.0</p>';
  $('zoneBar').querySelectorAll('button').forEach(btn=>btn.onclick=()=>{waterZone=+btn.dataset.zone;renderWater();});
  $('seaHour').onchange=e=>{horizon=+e.target.value;renderWater();};
  $('showBed').onclick=()=>{selectView('map');setBase('bed');LS.set('ff.layers',opts);map.setView([zone[2],zone[3]],10);};
  renderBedStatus();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&waterView.classList.contains('show')){renderWater();waterUpdate();}});
setInterval(()=>{if(!document.hidden&&waterView.classList.contains('show')){renderWater();waterUpdate();}},3600000);


/* Regional relief image plus the existing, independently sampled elevation grid. */
const BED='https://wms.gebco.net/mapserv?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=GEBCO_LATEST&STYLES=&CRS=EPSG:4326&BBOX=8.9,-85.6,10.3,-84.1&WIDTH=900&HEIGHT=840&FORMAT=image/jpeg';
let bedLayer=null,bedURL='',bedTask=null,bedState='idle';
function renderBedStatus(){
  const el=$('bedState');
  if(el)el.textContent=(bedState==='fallback'?tr('Using the local depth chart. ','Usando la carta de profundidad local. '):bedState==='saved'?tr('Relief saved. ','Relieve guardado. '):'')+'GEBCO Latest · GEBCO Compilation Group · '+tr('For planning only','Solo para planificación');
}
async function checkedImage(r){
  if(!r||!r.ok||r.type==='opaque')throw Error('unreadable');
  const blob = await r.blob();
  if(!blob.size||!/image\//.test(blob.type))throw Error('image');
  const tmp=URL.createObjectURL(blob);
  try{const img=new Image();img.src=tmp;await img.decode();if(!img.naturalWidth)throw Error('decode');}
  finally{URL.revokeObjectURL(tmp);}
  return blob;
}
async function getBed(refresh=false){
  if(bedTask)return bedTask;
  bedTask=(async()=>{
    const c=await openCache();
    let blob=null,ok=false;
    if(!refresh && c)try{blob=await checkedImage(await c.match(BED));ok=true;}catch{}
    if(!blob&&!OFF()){
      try{
        const r=await fetchT(BED,{cache:'no-store'},20000);
        blob=await checkedImage(r);
        if(c){await c.put(BED,new Response(blob,{headers:{'Content-Type':blob.type}}));ok=true;}
      }catch{}
    }
    if(!blob&&c)try{blob=await checkedImage(await c.match(BED));}catch{}
    if(blob){
      if(bedURL)URL.revokeObjectURL(bedURL);
      bedURL=URL.createObjectURL(blob);bedState=ok?'saved':'old';
      if(bedLayer)bedLayer.setUrl(bedURL);
    } else {bedState='fallback';}
    renderBedStatus();return ok;
  })().finally(()=>{bedTask=null;});
  return bedTask;
}
async function drawBed(){
  await getBed();
  if(opts.base!=='bed'||!map)return;
  if(!bedURL){toast(tr('Using the depth chart. GEBCO image unavailable.','Relieve GEBCO no disponible. Se muestra la carta de profundidad.'));depthLayer.redraw();return;}
  if(!bedLayer)bedLayer=L.imageOverlay(bedURL,[[BOX.s,BOX.w],[BOX.n,BOX.e]],{pane:'tilePane',interactive:false,attribution:'<a href="https://www.gebco.net/data-products/gebco-web-services/web-map-service">GEBCO Latest</a> · GEBCO Compilation Group'});
  bedLayer.addTo(map);depthLayer.redraw();
}
async function bottomProfile(lat,lon){
  const el=$('depthTransect');if(!el)return;
  const arr=await Promise.all(Array.from({length:13},async(_,i)=>{
    const [a,b]=dest(lat,lon,Math.abs(i-6)*.5,i<6?270:90);
    try{const p=await depthAt(a,b);return !p||p.shore||p.elev>=0?null:Math.round(-p.elev);}catch{return null;}
  }));
  if(!el.isConnected)return;
  const known=arr.filter(Number.isFinite);if(known.length<2){el.textContent=tr('Not enough mapped depths for a profile.','Faltan datos de profundidad para este perfil.');return;}
  const max=Math.max(1,...known);
  const bars=arr.map((v,i)=>v===null?'<rect x="'+(i*24+2)+'" y="1" width="20" height="58" fill="#ffffff0d"/>':'<rect x="'+(i*24+2)+'" width="20" height="'+Math.max(1,58*v/max)+'" rx="2" fill="'+(i===6?'#62f5cd':'#459ad6')+'"/>').join('');
  el.innerHTML='<div class="small">'+tr('Mapped depths · West to east','Profundidad estimada · Oeste a este')+' · 6 km</div><svg viewBox="0 0 312 60" width="100%" height="60" role="img" aria-label="'+tr('Depth profile','Perfil de profundidad')+'">'+bars+'</svg><div class="small mute">'+Math.min(...known)+'–'+max+' m · '+tr('Center in green. Blank columns = land or no data.','Centro verde. Espacios vacíos = tierra o sin datos.')+'</div>';
}


/* A device-wide transfer. Failed groups do not prevent the other groups from running. */
let dlRunning=false,stopSync=false;
const controlNames={
  Music:['Music','Música'],App:['Offline app','Aplicación'],Water:['Water & weather','Mar y tiempo'],Bed:['Seafloor relief','Relieve del fondo'],
  Rocks:['Reefs & sea marks','Arrecifes y señales'],Depth:['Depth tiles','Profundidad'],Sat:['Satellite 2025','Satélite 2025']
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
  if(kind==='Depth')return list.map(c=>TERR(...c));
  const [n]=dest(HOME.lat,HOME.lon,SAT_KM,0),[s]=dest(HOME.lat,HOME.lon,SAT_KM,180);
  const [,e]=dest(HOME.lat,HOME.lon,SAT_KM,90),[,w]=dest(HOME.lat,HOME.lon,SAT_KM,270);
  return list.concat(tilesFor(13,{n,s,e,w}),tilesFor(14,{n,s,e,w})).map(c=>SAT(...c));
}
const plan={Depth:groupURLs('Depth'),Sat:groupURLs('Sat')};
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
  if(key==='Depth'){
    const coarse=[8,9,10,11].flatMap(z=>tilesFor(z,BOX)).map(t=>TERR(...t));
    if(coarse.every(u=>existing.has(u)))LS.set('ff.maps',{at:Date.now(),n:count,z12:count===urls.length});
    LS.set('ff.z12',count===urls.length);
    elevMem.clear();depthLayer?.redraw();
  }else{
    LS.set('ff.satDl',count===urls.length);
    if(map?.hasLayer(satLayer))satLayer.redraw();
  }
  return [ok===urls.length,showCount(count,urls.length)+(quota?tr(' · Storage full',' · Sin espacio'):ok!==urls.length&&force&&count?tr(' · Refreshed ',' · Al día ')+ok:blocked?tr(' · Retry later',' · Reintentar'):'')];
}
function flagButtons(b){
  $('dlBtn').disabled=b;$('updatePack').disabled=b;$('dlClear').disabled=b;
  $('stopPack').hidden=!b;$('addSongs').disabled=b;
}
async function checkAppFiles() {
  if(!navigator.serviceWorker || !window.caches)return [false,tr('Use installed app','Abra la aplicación instalada')];
  const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('app')),20000))]);
  const keys=(await caches.keys()).filter(n=>n.startsWith('ff-shell-v')).sort((a,b)=>parseInt(b.slice(10))-parseInt(a.slice(10)));
  const files=['index.html','app.js?v=17','i18n.js?v=17','leaflet.js','leaflet.css','manifest.webmanifest'];
  for(const k of keys){
    const c=await caches.open(k);
    const found=await Promise.all(files.map(f=>c.match(f)));
    if(reg.active && found.every(r=>r?.ok))return [true,tr('Ready','Lista')];
  }
  return [false,tr('Reopen online','Abrir con internet')];
}
async function deviceSync(force) {
  if(dlRunning||importing)return;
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
      task('Bed',async()=>{const ok=await getBed(force);if(ok&&opts.base==='bed'&&!bedLayer)await drawBed();return [ok,ok?'GEBCO Latest':tr('Depth chart only','Solo profundidades')];}),
      task('Rocks',async()=>{
        try{const n=await fetchRocks();return [true,String(n)+tr(' mapped',' en mapa')];}
        catch(err){const n=LS.get('ff.osmrocks',[]).length;return [false,n?n+tr(' saved · Retry',' guardados · Reintentar'):tr('No update · Retry','Sin datos · Reintentar')];}
      }),
      task('Depth',fn=>transferTiles('Depth',force,fn)).then(()=>task('Sat',fn=>transferTiles('Sat',force,fn)))
    ]);
    for(const k of groups)if(steps[k]!==1){statusRow(k,tr('Pending','Pendiente'),'bad');if(!failed.includes(k))failed.push(k);}
    const success=!failed.length&&!stopSync;
    const last={at:Date.now(),ok:success,failed};
    LS.set('ff.pack.last',last);LS.set('ff.device.sync',stats);
    $('packStatus').textContent=stopSync?tr('Stopped. Download all resumes missing files.','Detenido. Descargar todo reanuda lo pendiente.'):
      success?tr('Saved offline · ','Guardado sin conexión · ')+seaStamp(last.at):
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
  if(bedLayer)map.removeLayer(bedLayer);
  if(bedURL)URL.revokeObjectURL(bedURL);
  bedLayer=null;bedURL='';bedState='idle';
  elevMem.clear();LS.set('ff.maps',null);LS.set('ff.z12',false);LS.set('ff.found',[]);LS.set('ff.osmrocks',[]);LS.set('ff.pack.last',null);
  for(const k of ['Rocks','Sat','Depth','Bed'])statusRow(k,'—','');
  LS.set('ff.device.sync',stats);
  drawRocks();drawFound();renderSpots();checkSaved();setText('packStatus','Saved maps cleared.','Se borraron los mapas guardados.');
};
function mapPill(){
  const p=$('mappill'),ok=savedInfo?.ok;
  p.textContent=ok?tr('Maps saved','Mapas guardados'):tr('Maps pending','Mapas pendientes');
  p.className='pill '+(ok?'ok':'warn');
}
let savedInfo=null;
function renderSaved(){
  packRows();mapPill();
  const banner=$('offBanner');
  if(banner){
    banner.classList.toggle('show',!!(OFF()&&savedInfo&&!savedInfo.ok));
    banner.textContent=tr('Some maps are missing. Use Settings → Download all on Wi-Fi.','Faltan mapas. En wifi, use Ajustes → Descargar todo.');
  }
  if(!dlRunning&&!$('packStatus').textContent){
    const last=LS.get('ff.pack.last',null);
    if(last && last.ok)$('dlBar').style.width='100%';
    $('packStatus').textContent=last?(last.ok?tr('Saved offline · ','Guardado · '):tr('Last attempt · ','Último intento · '))+seaStamp(last.at):tr('Ready for your first download.','Listo para descargar.');
  }
}
async function checkSaved(){
  try{
    const c=await openCache();const keys=new Set(c?(await c.keys()).map(r=>r.url):[]);
    const count=k=>plan[k].reduce((n,u)=>n+Number(keys.has(u)),0);
    const n=count('Depth');savedInfo={ok:n===plan.Depth.length && count('Sat')===plan.Sat.length};
    if(!dlRunning){
      for(const k of ['Depth','Sat']){
        const have=count(k);
        if(stats[k]?.state!=='bad'||!stats[k]?.msg?.startsWith(String(have)+'/'))statusRow(k,showCount(have,plan[k].length),have===plan[k].length?'good':'');
      }
      if(!keys.has(BED)&&stats.Bed?.state==='good')statusRow('Bed','—','');
      const estimate=await navigator.storage?.estimate?.();
      if(estimate?.quota)$('storageRoom').textContent=((estimate.quota-estimate.usage)/1073741824).toFixed(1)+tr(' GB available to this app',' GB disponibles para esta aplicación');
    }
  }catch{}
  renderSaved();
}



for (const e of ['online','offline']) addEventListener(e, () => {
  netPill();renderSaved();if(map)setBase(opts.base);renderWater();
  if(!OFF()&&waterView.classList.contains('show'))waterUpdate(true);
});
/* ---------- start ---------- */
document.querySelectorAll('nav button').forEach(b => b.onclick = () => selectView(b.dataset.v));
netPill(); paintLabels();loadSongs();
new MutationObserver(paintLabels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
try { initMap(); } catch (e) { $('map').innerHTML = '<p style="padding:20px">The map could not start.</p>'; }
{ const p = crParts(Date.now()); dayT0 = crMidnight(p.y, p.m, p.d); setDay(dayT0); renderWeek(); }
renderSpots(); checkSaved();
const start=location.hash==='#settings'?'setup':(location.hash||'').slice(1); if (['map','water', 'fish', 'spots', 'music', 'setup'].includes(start)) selectView(start);
setTimeout(() => { if (savedInfo && !savedInfo.ok && !OFF() && !dlRunning && !setup.classList.contains('show')) toast('On Wi-Fi, open Settings and tap Download all.'); }, 1500);
try { if ('serviceWorker' in navigator && location.protocol === 'https:' && window.self === window.top) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
}
