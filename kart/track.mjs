/* Kike Gold Cart — the circuits. Pure numbers: no drawing here, so the race can also be simulated without a screen.
   A circuit is a closed line with a width and a height. Everything on it is placed by "s" (metres from the start line)
   and "d" (metres to the left of the middle). */
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const turnTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

/* points: [x, z, height, half width, kind]; kind: 0 ground, 1 bridge or pier (nothing underneath) */
export const TRACKS = {
  playa: {
    name: ['Horseshoe Beach', 'Playa Herradura'], tag: ['Sun, palms and a pier over the sea', 'Sol, palmeras y un muelle sobre el mar'], laps: 3, seed: 7,
    pts: [[-34, -112, 1.6, 8], [10, -116, 1.6, 8], [58, -108, 1.8, 7.5], [98, -82, 2.6, 7.5], [122, -40, 4.6, 7.2], [112, 4, 6.4, 7.2], [124, 44, 4.2, 7.2], [108, 84, 2, 7.2], [78, 96, 1.4, 7], [60, 72, 1.5, 7], [72, 40, 1.8, 6.6, 1], [70, 4, 2.4, 6.6, 1], [48, -32, 3, 6.6, 1], [8, -48, 3.2, 6.8, 1], [-34, -40, 2.6, 6.6, 1], [-60, -8, 2, 6.6, 1], [-62, 34, 1.6, 6.8], [-50, 66, 1.5, 7], [-68, 92, 1.4, 7], [-100, 86, 2, 7.2], [-122, 52, 3.8, 7.2], [-114, 14, 5.6, 7.2], [-126, -28, 5, 7.2], [-108, -74, 2.8, 7.6], [-76, -102, 1.8, 8]],
    pads: [[.085, 0], [.315, -2.6], [.53, 2.5], [.53, -2.5], [.79, 2.2], [.955, 0]], ramps: [[.245, 1.3], [.655, 1.2]], boxes: [.13, .37, .575, .845], coins: [[.05, 0, 6], [.19, 3, 6], [.285, -3, 5], [.43, 2.4, 6], [.505, -2.4, 6], [.64, 0, 6], [.75, -3, 6], [.9, 3, 6]]
  },
  jaguar: {
    name: ['Jaguar Temple', 'Templo del Jaguar'], tag: ['Jungle, ruins and a big jump', 'Selva, ruinas y un gran salto'], laps: 3, seed: 21,
    pts: [[-20, 96, 2, 7.6], [24, 98, 2, 7.6], [66, 92, 2.4, 7.2], [94, 64, 4, 7], [88, 28, 6.4, 7], [54, 8, 8.6, 6.8], [14, 2, 9.8, 6.8, 1], [-24, -4, 9.6, 6.8, 1], [-62, -18, 8, 7], [-92, -46, 5.4, 7], [-88, -84, 3.4, 7.2], [-52, -100, 2.6, 7.2], [-16, -84, 2.2, 7], [-2, -50, 1.8, 7], [4, -10, 1.2, 7], [-6, 28, 1.4, 7], [-34, 48, 2, 7], [-70, 36, 3, 7], [-104, 30, 3.6, 7], [-122, 56, 3.2, 7.2], [-104, 86, 2.6, 7.4], [-64, 94, 2, 7.6]],
    pads: [[.07, 0], [.225, 2.4], [.41, -2.4], [.585, 0], [.8, 2.4]], ramps: [[.335, 1.5], [.645, 1.2]], boxes: [.12, .37, .555, .87], coins: [[.04, 2.5, 6], [.17, -2.5, 6], [.275, 0, 6], [.46, 3, 6], [.52, -2.5, 6], [.7, 2.5, 6], [.76, -2.5, 6], [.93, 0, 6]]
  },
  noche: {
    name: ['Golden Night', 'Noche de Oro'], tag: ['Neon lights on the golf course', 'Luces de neón en el campo de golf'], laps: 3, seed: 33,
    pts: [[-60, 78, 1, 8], [-10, 80, 1, 8], [44, 78, 1, 8], [88, 66, 1.4, 7.6], [104, 34, 2.4, 7.4], [82, 10, 3, 7.2], [42, 12, 3.2, 7], [18, -10, 4.4, 7], [42, -36, 6.2, 7], [84, -38, 7.6, 7.2], [108, -66, 7, 7.4], [88, -98, 4.8, 7.4], [40, -104, 3, 7.4], [-4, -92, 2, 7.2], [-24, -58, 1.6, 7], [-54, -34, 1.6, 7], [-92, -48, 2.4, 7.2], [-124, -24, 3.6, 7.4], [-122, 14, 3.2, 7.4], [-102, 40, 2, 7.4], [-92, 66, 1.3, 7.8]],
    pads: [[.045, 0], [.265, 0], [.47, -2.6], [.47, 2.6], [.68, 0], [.955, 2]], ramps: [[.43, 1.3], [.77, 1.2]], boxes: [.11, .335, .57, .83], coins: [[.07, 3, 6], [.17, -3, 6], [.3, 2.5, 6], [.4, -2.5, 6], [.52, 0, 6], [.63, 2.6, 6], [.73, -2.6, 6], [.9, 0, 6]]
  }
};
export const TRACK_KEYS = Object.keys(TRACKS);

export function buildTrack(key) {
  const D = TRACKS[key] || TRACKS.playa, P = D.pts, n = P.length, raw = [];
  // smooth closed curve (centripetal Catmull–Rom), then equal steps of about two metres
  const at = i => P[(i % n + n) % n];
  for (let i = 0; i < n; i++) {
    const p = [at(i - 1), at(i), at(i + 1), at(i + 2)], k = (a, b) => Math.pow(Math.hypot(a[0] - b[0], a[1] - b[1]), .5), t0 = 0, t1 = t0 + k(p[0], p[1]), t2 = t1 + k(p[1], p[2]), t3 = t2 + k(p[2], p[3]);
    for (let j = 0; j < 40; j++) {
      const t = lerp(t1, t2, j / 40), o = []; for (let c = 0; c < 4; c++) { const g = q => p[q][c] ?? 7, A1 = (t1 - t) / (t1 - t0) * g(0) + (t - t0) / (t1 - t0) * g(1), A2 = (t2 - t) / (t2 - t1) * g(1) + (t - t1) / (t2 - t1) * g(2), A3 = (t3 - t) / (t3 - t2) * g(2) + (t - t2) / (t3 - t2) * g(3), B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2, B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3; o[c] = (t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2; }
      o[4] = (at(i)[4] || 0) && (at(i + 1)[4] || 0) ? 1 : 0; raw.push(o);
    }
  }
  const len = [0]; for (let i = 1; i <= raw.length; i++) { const a = raw[i - 1], b = raw[i % raw.length]; len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = len.at(-1), N = Math.round(L / 2), ds = L / N, X = new Float32Array(N), Y = new Float32Array(N), Z = new Float32Array(N), W = new Float32Array(N), TX = new Float32Array(N), TZ = new Float32Array(N), K = new Float32Array(N), B = new Float32Array(N), BR = new Uint8Array(N);
  for (let i = 0, j = 0; i < N; i++) { const s = i * ds; while (len[j + 1] < s) j++; const f = (s - len[j]) / (len[j + 1] - len[j] || 1), a = raw[j], b = raw[(j + 1) % raw.length]; X[i] = lerp(a[0], b[0], f); Z[i] = lerp(a[1], b[1], f); Y[i] = lerp(a[2], b[2], f); W[i] = lerp(a[3], b[3], f); BR[i] = a[4]; }
  const smooth = (A, r, times = 1) => { for (let q = 0; q < times; q++) { const c = A.slice(); for (let i = 0; i < N; i++) { let v = 0; for (let j = -r; j <= r; j++) v += c[(i + j + N) % N]; A[i] = v / (r * 2 + 1); } } };
  smooth(Y, 3, 2); smooth(W, 3);
  for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N, dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz); TX[i] = dx / l; TZ[i] = dz / l; }
  for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N; K[i] = turnTo(Math.atan2(TX[a], TZ[a]), Math.atan2(TX[b], TZ[b])) / (2 * ds); } smooth(K, 2);
  for (let i = 0; i < N; i++) B[i] = clamp(K[i] * 5.2, -.17, .17); smooth(B, 6, 2);
  // the quick way round: cut towards the inside of each bend
  const line = new Float32Array(N); for (let i = 0; i < N; i++) line[i] = clamp(K[i] * 230, -1, 1) * (W[i] - 2.2); smooth(line, 9, 3);
  const T = {
    key, def: D, N, L, ds, X, Y, Z, W, TX, TZ, K, B, BR, line, laps: D.laps,
    wrap: s => (s % L + L) % L,
    /** everything about the road at a distance s */
    at(s, o = {}) { s = T.wrap(s) / ds; const i = Math.floor(s) % N, j = (i + 1) % N, f = s - Math.floor(s); o.x = lerp(X[i], X[j], f); o.y = lerp(Y[i], Y[j], f); o.z = lerp(Z[i], Z[j], f); o.w = lerp(W[i], W[j], f); const tx = lerp(TX[i], TX[j], f), tz = lerp(TZ[i], TZ[j], f), l = Math.hypot(tx, tz); o.tx = tx / l; o.tz = tz / l; o.k = lerp(K[i], K[j], f); o.b = lerp(B[i], B[j], f); o.line = lerp(line[i], line[j], f); o.bridge = BR[i]; return o; },
    /** position of a place (s, d) */
    pos(s, d, o = {}) { T.at(s, o); o.px = o.x + o.tz * d; o.pz = o.z - o.tx * d; o.py = o.y - d * Math.tan(o.b); return o; },
    /** where on the circuit is this spot? `hint` is the last known s, so bridges never confuse it. */
    find(x, z, hint = -1) {
      let a = 0, n2 = N; if (hint >= 0) { a = Math.floor(T.wrap(hint) / ds) - 9; n2 = 19; } let best = 1e9, bi = 0; for (let q = 0; q < n2; q++) { const i = ((a + q) % N + N) % N, e = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (e < best) { best = e; bi = i; } }
      const along = (x - X[bi]) * TX[bi] + (z - Z[bi]) * TZ[bi], s = T.wrap(bi * ds + along), o = T.at(s), d = (x - o.x) * o.tz - (z - o.z) * o.tx; return { s, d };
    }
  };
  T.pads = D.pads.map(([f, d]) => ({ s: f * L, d })); T.ramps = D.ramps.map(([f, h]) => ({ s: f * L, h })); T.boxes = []; for (const f of D.boxes) { const w = T.at(f * L).w; for (let i = 0; i < 4; i++) T.boxes.push({ i: T.boxes.length, s: f * L, d: (i - 1.5) * w * .42, off: 0 }); }
  T.coins = []; for (const [f, d, c] of D.coins) for (let i = 0; i < c; i++) T.coins.push({ i: T.coins.length, s: T.wrap(f * L + i * 3.4), d, off: 0 });
  return T;
}
