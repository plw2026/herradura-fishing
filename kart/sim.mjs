/* Kike Gold Cart — how the carts drive, drift, bump and use their surprises. No drawing and no network in here.
   Each phone moves its own cart (and one phone also moves the computer's). `R.emit` tells the rest what happened. */
import { clamp, lerp, damp, turnTo } from './track.mjs?v=1';

export const TOP = 25.5, GRAV = 25, DRIFT = [.75, 1.7, 2.8], BODY = {
  classic: { name: ['Classic', 'Clásico'], tag: ['Does everything well', 'Hace todo bien'], v: 1, a: 1, h: 1 },
  buggy: { name: ['Dune', 'Playero'], tag: ['Quick start, easy to turn', 'Arranca rápido y gira fácil'], v: .975, a: 1.3, h: 1.1 },
  racer: { name: ['Racer', 'Veloz'], tag: ['Fastest on the straights', 'El más rápido en las rectas'], v: 1.03, a: .82, h: .93 }
};
/** Surprises, in the order of their number on the network. */
export const ITEMS = ['cafe', 'cafe3', 'bola', 'pina', 'escudo', 'tormenta', 'jaguar'];
export const ITEM = {
  cafe: { name: ['Turbo coffee', 'Café turbo'], c: 0xff9a3c }, cafe3: { name: ['Three coffees', 'Tres cafés'], c: 0xff9a3c }, bola: { name: ['Crazy golf ball', 'Pelota loca'], c: 0xffffff },
  pina: { name: ['Slippery pineapple', 'Piña resbalosa'], c: 0xffc928 }, escudo: { name: ['Jade shield', 'Escudo de jade'], c: 0x2fe0a0 }, tormenta: { name: ['Sand storm', 'Tormenta de arena'], c: 0xe2b46a }, jaguar: { name: ['Jaguar mode', 'Modo jaguar'], c: 0xffd23c }
};
// how likely each surprise is for the first and for the last: whoever is behind gets the strong ones
const ODDS = { cafe: [16, 16], cafe3: [0, 24], bola: [10, 20], pina: [40, 4], escudo: [34, 6], tormenta: [0, 14], jaguar: [0, 20] };
export function drawItem(place, total, rnd = Math.random) { const p = total > 1 ? clamp((place - 1) / (total - 1), 0, 1) : .4, w = ITEMS.map(k => { const [a, b] = ODDS[k], q = lerp(a, b, p); return k === 'bola' || k === 'cafe' ? q + 14 * Math.sin(p * Math.PI) : q; }); let r = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) if ((r -= w[i]) < 0) return ITEMS[i]; return 'cafe'; }

export function makeRace(T, { laps = T.laps, emit = () => {}, fx = () => {} } = {}) { return { T, laps, time: -4, going: false, karts: [], pines: new Map(), balls: new Map(), emit, fx, n: 0, o: {} }; }
export function makeKart(R, seat, grid, x = {}) {
  const row = Math.floor(grid / 2), s = R.T.wrap(-7 - row * 5 - (grid % 2) * 2.2), d = grid % 2 ? -2.6 : 2.6, p = R.T.pos(s, d);
  return { seat, s, d, total: s - R.T.L, x: p.px, y: p.py, z: p.pz, h: Math.atan2(p.tx, p.tz), v: 0, vy: 0, px: 0, pz: 0, steer: 0, slip: 0, air: false, airAt: 0, drift: 0, charge: 0, boost: 0, spin: 0, inv: 0, shield: 0, jag: 0, fog: 0, coins: 0, item: '', left: 0, roll: 0, draft: 0, off: false, body: 'classic', mine: false, bot: false, done: 0, place: grid + 1, ai: 1, aim: 0, wander: 0, useAt: 0, stuck: 0, pitch: 0, bank: 0, bump: 0, ...x };
}
export const driftLevel = k => k.drift ? DRIFT.filter(v => k.charge >= v).length : 0;
export function hit(R, k, why = '') { // spun out: a second lost and three coins gone
  if (k.jag > 0 || k.inv > 0 || k.spin > 0) return false; if (k.shield > 0) { k.shield = 0; k.inv = 1; R.fx('block', k); R.emit('ev', { s: k.seat, e: 'block' }); return false; }
  k.spin = 1.15; k.inv = 3; k.drift = 0; k.charge = 0; k.boost = 0; const lost = Math.min(3, k.coins); k.coins -= lost; R.fx('hit', k, { why, lost }); R.emit('ev', { s: k.seat, e: 'hit', n: lost }); return true;
}

export function stepKart(R, k, inp, dt) {
  const T = R.T, st = BODY[k.body] || BODY.classic, o = T.at(k.s, k.o ||= {}), go = R.going || k.done; for (const n of ['boost', 'inv', 'shield', 'jag', 'fog', 'spin', 'bump']) if (k[n] > 0) k[n] = Math.max(0, k[n] - dt);
  let want = clamp(inp.steer || 0, -1, 1); const jag = k.jag > 0, tang = Math.atan2(o.tx, o.tz);
  k.off = !k.air && Math.abs(k.d) > o.w - .2 && !o.bridge;
  if (jag) { const a = T.pos(k.s + 9 + k.v * .4, o.line * .5); want = clamp(-turnTo(k.h, Math.atan2(a.px - k.x, a.pz - k.z)) * 3.4, -1, 1); }
  else if (inp.help && !k.spin) { // a hand for beginners: follows the road, and never lets the cart lean on the edge
    const edge = Math.abs(k.d) / o.w, a = T.pos(k.s + 8 + k.v * .5, clamp(k.d, -o.w * .55, o.w * .55)), auto = clamp(-turnTo(k.h, Math.atan2(a.px - k.x, a.pz - k.z)) * 2.4, -1, 1), free = 1 - Math.min(1, Math.abs(want) * 1.6); want = clamp(want + auto * (free * .55 + (1 - free) * clamp((edge - .5) * 1.4, 0, .55)), -1, 1);
  }
  k.steer = damp(k.steer, k.spin ? 0 : want, 13, dt);
  // speed
  let top = TOP * st.v * (1 + k.coins * .007) * (k.ai || 1); if (k.fog > 0) top *= .93; if (k.off && !(k.boost > 0) && !jag) top *= .6; if (k.boost > 0) top += 8.5; if (jag) top = 37;
  let target = go ? top : 0, acc = lerp(15, 6, clamp(k.v / top, 0, 1)) * st.a * (k.boost > 0 || jag ? 4 : 1), dec = k.off ? 24 : k.boost > 0 ? 6 : 11; if (inp.brake && !jag) { target = k.v > 1 ? 0 : -6; dec = 26; acc = 9; } if (k.spin > 0) { target = 0; dec = 15; }
  if (!k.air) { target *= 1 - .07 * Math.abs(k.steer) * (k.drift ? .3 : 1); k.v += clamp(target - k.v, -dec * dt, acc * dt); }
  // turning and drifting
  const sp = clamp(Math.abs(k.v) / TOP, 0, 1.3); let w = -k.steer * lerp(2.7, 1.5, Math.min(1, sp)) * Math.min(1, Math.abs(k.v) / 5) * st.h * (k.v < 0 ? -1 : 1);
  if (inp.drift && !k.drift && !k.air && !k.spin && !jag && k.v > 11 && Math.abs(k.steer) > .22) { k.drift = k.steer > 0 ? 1 : -1; k.charge = 0; k.vy = 2.6; k.air = true; k.airAt = R.time; k.hop = true; R.fx('hop', k); }
  if (k.drift) {
    if (!inp.drift || k.v < 8 || k.spin || jag) { const l = driftLevel(k); k.drift = 0; k.charge = 0; if (l && !k.spin && !jag && k.v > 8) { k.boost = Math.max(k.boost, [0, .55, 1.05, 1.7][l]); R.fx('mini', k, { l }); } }
    else { const in1 = k.steer * k.drift; w = -k.drift * (1.2 + .8 * in1) * lerp(1, .9, sp) * st.h; if (!k.air) { const was = driftLevel(k); k.charge += dt * (.75 + .5 * Math.max(0, in1)); if (driftLevel(k) > was) R.fx('spark', k, { l: was + 1 }); } }
  }
  if (k.air && !k.hop) w *= .35; if (k.spin > 0) w = 0; k.h += w * dt; k.slip = damp(k.slip, k.drift ? k.drift * .42 : k.steer * .07 * sp, 7, dt); k.roll = damp(k.roll, w * sp * .055, 8, dt);
  // move
  k.x += (Math.sin(k.h) * k.v + k.px) * dt; k.z += (Math.cos(k.h) * k.v + k.pz) * dt; k.px = damp(k.px, 0, 6, dt); k.pz = damp(k.pz, 0, 6, dt);
  const f = T.find(k.x, k.z, k.s); let ds = f.s - k.s; if (ds > T.L / 2) ds -= T.L; if (ds < -T.L / 2) ds += T.L; const s0 = k.s; k.total += ds; k.s = f.s; k.d = f.d; T.at(k.s, o);
  // side walls: the cart slides along them
  const lim = o.w + (o.bridge ? -.35 : 1.9) - .75; if (Math.abs(k.d) > lim) {
    const sg = Math.sign(k.d), tg = Math.atan2(o.tx, o.tz), da = turnTo(tg, k.h), out = Math.sin(da) * sg > 0; k.d = sg * lim; const p = T.pos(k.s, k.d); k.x = p.px; k.z = p.pz; if (out) { const hard = Math.abs(Math.sin(da)); if (hard > .22 && !(k.bump > 0)) { k.bump = .35; R.fx('wall', k, { hard }); } k.v *= 1 - Math.min(.45, hard * .7) * (Math.cos(da) > 0 ? .7 : 1); k.h = tg + (Math.cos(da) > 0 ? -da * .12 : da * .9); if (hard > .5) { k.drift = 0; k.charge = 0; } }
  }
  if (Math.cos(turnTo(tang, k.h)) < -.2 && go && !k.done) k.wrong = (k.wrong || 0) + dt; else k.wrong = 0;
  // height, ramps and jumps
  let g = o.y - k.d * Math.tan(o.b); for (const r of T.ramps) { let u = k.s - r.s; if (u < -T.L / 2) u += T.L; if (u > -7 && u <= 0) g += r.h * Math.pow((u + 7) / 7, 1.35); let u0 = s0 - r.s; if (u0 < -T.L / 2) u0 += T.L; if (u0 <= 0 && u > 0 && u < 8 && !k.air && k.v > 9) { k.air = true; k.hop = false; k.airAt = R.time; k.vy = 4.2 + k.v * .15; k.y += r.h; R.fx('jump', k); } }
  if (k.air) { k.vy -= GRAV * dt; k.y += k.vy * dt; if (k.y <= g) { const fly = R.time - k.airAt, fall = -k.vy; k.y = g; k.vy = 0; k.air = false; if (!k.hop && fly > .3) { k.boost = Math.max(k.boost, .7); R.fx('land', k, { fall }); } k.hop = false; } }
  else { k.vy = clamp((g - k.y) / dt, -8, 8); k.y = g; }
  k.pitch = damp(k.pitch, k.air && !k.hop ? clamp(-k.vy * .04, -.35, .4) : -Math.atan2(T.at(k.s + 1.2, R.o).y - o.y, 1.2) * Math.cos(turnTo(tang, k.h)), 10, dt); k.bank = damp(k.bank, k.air ? 0 : -o.b * Math.cos(turnTo(tang, k.h)), 8, dt);
}

/* ---------- what is on the road ---------- */
const near = (T, a, b) => { let v = a - b; if (v > T.L / 2) v -= T.L; if (v < -T.L / 2) v += T.L; return v; };
export function touchRoad(R, k, dt) { // only for the carts this phone is in charge of
  const T = R.T, t = R.time; if (k.air && !k.hop && k.y > T.at(k.s, R.o).y + 1.4) return;
  for (const p of T.pads) if (Math.abs(near(T, k.s, p.s)) < 2.4 && Math.abs(k.d - p.d) < 1.9 && !(k.padAt > t - .8)) { k.padAt = t; k.boost = Math.max(k.boost, .95); R.fx('pad', k); }
  for (const b of T.boxes) if (t > b.off && Math.abs(near(T, k.s, b.s)) < 1.5 && Math.abs(k.d - b.d) < 1.35) { b.off = t + 5; R.emit('box', { i: b.i }); R.fx('box', k, { b }); if (!k.item && !(k.rollAt > t)) { k.rollAt = t + 1.3; k.next = drawItem(k.place, R.karts.length); } }
  if (k.next && t >= k.rollAt) { k.item = k.next; k.left = k.item === 'cafe3' ? 3 : 1; k.next = ''; k.useAt = t + .8 + Math.random() * 3.4; R.fx('item', k); }
  for (const c of T.coins) if (t > c.off && Math.abs(near(T, k.s, c.s)) < 1.3 && Math.abs(k.d - c.d) < 1.25) { c.off = t + 9; R.emit('coin', { i: c.i }); if (k.coins < 10) k.coins++; R.fx('coin', k, { c }); }
  for (const p of R.pines.values()) if (t - p.at > (p.s === k.seat ? .9 : 0) && Math.hypot(p.x - k.x, p.z - k.z) < 1.35 && Math.abs(p.y - k.y) < 1.6) { R.pines.delete(p.id); R.emit('pop', { id: p.id }); R.fx('splat', k, { p }); hit(R, k, 'pina'); }
  for (const b of R.balls.values()) if (t - b.at > (b.s === k.seat ? 1.2 : .05) && Math.hypot(b.x - k.x, b.z - k.z) < 1.5 && Math.abs(b.y - k.y) < 1.8) { R.balls.delete(b.id); R.emit('pop', { id: b.id }); R.fx('popball', k, { b }); hit(R, k, 'bola'); }
  // riding close behind somebody builds up speed
  let tow = false; for (const q of R.karts) { if (q === k) continue; const g = near(T, q.s, k.s); if (g > 2.2 && g < 13 && Math.abs(q.d - k.d) < 1.5 && q.v > 14) tow = true;
    const dx = k.x - q.x, dz = k.z - q.z, l = Math.hypot(dx, dz); if (l < 1.9 && l > .01 && Math.abs(k.y - q.y) < 1.4) { if (q.jag > 0 && !(k.jag > 0)) hit(R, k, 'jaguar'); else if (!(k.jag > 0)) { const f = (1.9 - l) * 4 + (q.boost > 0 && !(k.boost > 0) ? 7 : 2.4); k.px += dx / l * f; k.pz += dz / l * f; k.x += dx / l * (1.9 - l) * .5; k.z += dz / l * (1.9 - l) * .5; if (!(k.bump > 0)) { k.bump = .4; R.fx('bump', k); } } } }
  if (tow && k.v > 15 && !k.spin) { k.draft += dt; if (k.draft > 1.25) { k.draft = -1.5; k.boost = Math.max(k.boost, .9); R.fx('tow', k); } } else k.draft = k.draft < 0 ? Math.min(0, k.draft + dt) : Math.max(0, k.draft - dt * 2);
}
/** Uses the surprise. Returns what the other phones must be told. */
export function useItem(R, k) {
  if (!k.item || k.spin > 0 || k.done || !R.going) return null; const i = k.item, T = R.T, m = { s: k.seat, i: ITEMS.indexOf(i), id: k.seat + '.' + (++R.n) }; if (--k.left <= 0) k.item = '';
  if (i === 'bola') { m.a = [+T.wrap(k.s + 2.4).toFixed(2), +k.d.toFixed(2)]; } if (i === 'pina') { m.a = [+T.wrap(k.s - 2.6).toFixed(2), +k.d.toFixed(2)]; } if (i === 'tormenta') m.t = +k.total.toFixed(1); playItem(R, m); R.emit('use', m); return m;
}
export function playItem(R, m) {
  const i = ITEMS[m.i], k = R.karts[m.s], T = R.T; if (!i || !k) return; R.fx('use', k, { i });
  if (i === 'cafe' || i === 'cafe3') { if (k.mine) k.boost = Math.max(k.boost, 1.5); }
  else if (i === 'escudo') { if (k.mine) k.shield = 10; }
  else if (i === 'jaguar') { if (k.mine) { k.jag = 4.4; k.spin = 0; k.drift = 0; } }
  else if (i === 'tormenta') { for (const q of R.karts) if (q.mine && q !== k && !q.done && q.total > m.t) { if (q.shield > 0) { q.shield = 0; R.fx('block', q); } else if (!(q.jag > 0)) { q.fog = 4.5; R.fx('fog', q); } } }
  else if (Array.isArray(m.a)) { const p = T.pos(m.a[0], m.a[1]), o = { id: String(m.id), s: m.s, at: R.time, sp: m.a[0], d: m.a[1], x: p.px, y: p.py, z: p.pz }; if (i === 'pina') { R.pines.set(o.id, o); if (R.pines.size > 24) R.pines.delete(R.pines.keys().next().value); } else R.balls.set(o.id, o); }
}
/** Golf balls run along the road and lean towards the next cart. Every phone moves them the same way. */
export function stepBalls(R, dt) {
  const T = R.T; for (const b of R.balls.values()) {
    const o = T.at(b.sp, b.o ||= {}); let to = null, best = 34; for (const q of R.karts) { if (q.seat === b.s && R.time - b.at < 2.5) continue; const g = near(T, q.s, b.sp); if (g > -1 && g < best) { best = g; to = q; } }
    const want = to ? to.d : o.line * .4; b.d += clamp(want - b.d, -6.5 * dt, 6.5 * dt); b.sp = T.wrap(b.sp + 41 * dt / (1 - clamp(o.k * b.d, -.6, .6))); const p = T.pos(b.sp, b.d, b.o); b.x = p.px; b.y = p.py; b.z = p.pz;
    for (const q of R.pines.values()) if (Math.hypot(q.x - b.x, q.z - b.z) < 1.3) { R.pines.delete(q.id); R.balls.delete(b.id); R.fx('pop2', null, { p: q }); } if (R.time - b.at > 9) { R.balls.delete(b.id); R.fx('pop2', null, { p: b }); }
  }
}
export function places(R) { const a = [...R.karts].sort((p, q) => (p.done && q.done ? p.done - q.done : p.done ? -1 : q.done ? 1 : q.total - p.total) || p.seat - q.seat); a.forEach((k, i) => { k.place = i + 1; }); return a; }

/* ---------- the computer at the wheel ---------- */
export const SKILL = { Easy: { v: .835, wob: 2.4, drift: 0, use: 1.6 }, Medium: { v: .91, wob: 1.4, drift: 1, use: 1 }, Hard: { v: .995, wob: .7, drift: 2, use: .6 } };
export function drive(R, k, level, dt) {
  const T = R.T, S = SKILL[level] || SKILL.Easy, t = R.time, inp = { steer: 0, drift: false, brake: false, use: false };
  if (!(k.thinkAt > t)) { k.thinkAt = t + 1.2 + Math.random() * 1.8; k.wander = (Math.random() - .5) * 2 * S.wob; k.toCoin = Math.random() < .5; }
  // nobody runs away: the computer eases off far ahead of the people and pushes when far behind
  let best = -1e9; for (const q of R.karts) if (!q.bot && !q.done) best = Math.max(best, q.total); const gap = best > -1e8 ? k.total - best : 0; k.ai = k.done ? .7 : S.v * (1 + clamp(-gap / 900, -.09, .075)) + (k.seat % 3 - 1) * .008;
  const look = 7 + k.v * .5, a = T.at(k.s + look, k.oa ||= {}); let d = a.line * .8 + k.wander; if (k.toCoin && k.coins < 10) for (const c of T.coins) { const g = near(T, c.s, k.s); if (g > 4 && g < look + 8 && t > c.off) { d = lerp(d, c.d, .8); break; } } if (!k.item && !k.next) for (const b of T.boxes) { const g = near(T, b.s, k.s); if (g > 3 && g < 30 && t > b.off && Math.abs(b.d - k.d) < 3.4) { d = b.d; break; } }
  for (const p of R.pines.values()) { const g = near(T, p.sp, k.s); if (g > 0 && g < 17 && Math.abs(p.d - d) < 1.9) d = p.d + (k.d >= p.d ? 2.6 : -2.6); }
  for (const q of R.karts) { if (q === k) continue; const g = near(T, q.s, k.s); if (g > 1 && g < 7 && Math.abs(q.d - k.d) < 1.7 && k.v > q.v + 1) d = q.d + (k.d >= q.d ? 2.3 : -2.3); }
  d = clamp(d, -a.w + 1.3, a.w - 1.3); k.aim = damp(k.aim, d, 3.2, dt); const p = T.pos(k.s + look, k.aim, k.oa), da = turnTo(k.h, Math.atan2(p.px - k.x, p.pz - k.z)); inp.steer = clamp(-da * 3.1, -1, 1);
  if (S.drift && !k.done) { let c = 0; for (let i = 0; i < 4; i++) c += T.at(k.s + 4 + i * 6, k.ob ||= {}).k / 4; const need = -Math.sign(c); if (k.drift ? Math.abs(c) > .013 && need === k.drift && !(S.drift < 2 && k.charge > 1.8) : Math.abs(c) > .03 && k.v > 17 && need * inp.steer > .2) { inp.drift = true; if (k.drift) inp.steer = k.drift * clamp((-da * 3.1 * k.drift - 1.2) / .8, -1, 1); } }
  if (k.item && t > k.useAt && !k.done) { const i = k.item; let ahead = 99, behind = 99; for (const q of R.karts) if (q !== k) { const g = near(T, q.s, k.s); if (g > 0) ahead = Math.min(ahead, g); else behind = Math.min(behind, -g); } inp.use = i === 'cafe' || i === 'cafe3' ? Math.abs(a.k) < .014 || t > k.useAt + 6 : i === 'bola' ? ahead < 45 || t > k.useAt + 9 : i === 'pina' ? behind < 22 || t > k.useAt + 8 : true; if (inp.use) k.useAt = t + 1.4 * S.use; }
  if (k.v < 3 && R.going && !k.spin) { k.stuck += dt; if (k.stuck > 1.2) { const q = T.pos(k.s, 0); k.x = q.px; k.z = q.pz; k.h = Math.atan2(q.tx, q.tz); k.v = 8; k.stuck = 0; } } else k.stuck = 0; return inp;
}
