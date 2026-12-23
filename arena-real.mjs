/* Real World mode: the phone camera is the battlefield. A small on-device model (MoveNet, in its own thread) finds the person in
   view and the cartoon avatar is drawn over them. The computer's players stand in the room and stay in their place when the phone
   turns. Every frame is processed and forgotten on this phone; no picture is stored or sent. */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), TAN = Math.tan(32.5 * Math.PI / 180), rand = Math.random, wrap = a => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };
const FACE = [0, 1, 2, 3, 4], IN = 192, REAL_H = 1.35; // a child, in metres: only used to guess the distance
const FLOOR = -1.2; // the phone is held about this high
const SHIRT = [[226, 59, 59], [255, 138, 42], [255, 210, 60], [63, 168, 104], [47, 127, 230], [194, 91, 224], [245, 245, 245], [34, 37, 46]];

export class RealWorld {
  constructor(o) { Object.assign(this, o); this.on = this.ready = false; this.T = this.PX.THREE; this.sign = 1; this.trust = 0; this.crop = null; this.miss = 9; this.hits = 0; this.spot = null; this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = IN; this.ctx = this.cv.getContext('2d', { willReadFrequently: true }); this.gyro = { x: 0, y: 0 }; this.sway = { x: 0, y: 0 }; this.vote = {}; this.gems = []; this.motion = e => this.onMotion(e); this.orient = e => this.onOrient(e); this.head = 0; this.sensor = 0; }

  /* ---- camera + model ---- */
  alive() { const t = this.stream?.getVideoTracks()[0]; return !!t && t.readyState === 'live' && this.stream.active; }
  /** The picture only: quick, so the player sees the camera is on while the rest loads. */
  async openCamera() {
    if (this.alive()) return; if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no camera'), { name: 'NotFoundError' }); const v = this.video, size = { width: { ideal: 1280 }, height: { ideal: 720 } };
    let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, ...size, frameRate: { ideal: 30 } } }); } catch (e) { if (['NotAllowedError', 'NotFoundError', 'SecurityError'].includes(e?.name)) throw e; s = await navigator.mediaDevices.getUserMedia({ audio: false, video: true }); }
    this.stream?.getTracks().forEach(t => t.stop()); this.stream = s; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.muted = v.playsInline = true; v.srcObject = s; v.play().catch(() => {});
    const t0 = performance.now(); while (!v.videoWidth) { if (performance.now() - t0 > 9000) throw new Error('camera timeout'); if (this.stream !== s) throw new Error('camera closed'); await new Promise(r => setTimeout(r, 60)); }
  }
  /** The game only needs the camera. Finding people starts by itself as soon as its engine is ready. */
  async prepare() { await this.openCamera(); if (!this.listening) { this.listening = true; addEventListener('devicemotion', this.motion); addEventListener('deviceorientation', this.orient); } this.engine(); this.ready = true; }
  engine() {
    if (this.worker || this.broken) return; const base = new URL('./arena/vision/', import.meta.url).href; let w; try { w = this.worker = new Worker(base + 'worker.js?v=1'); } catch (e) { this.broken = true; console.warn('Arena vision', e); return; }
    w.onmessage = e => { const m = e.data; if (m.k === 'ready') { this.sees = true; return; } const f = this.waiting; this.waiting = null; if (m.k === 'error') console.warn('Arena vision', m.message); f?.(m.k === 'pose' ? m : null); }; w.onerror = e => { console.warn('Arena vision', e.message); this.broken = true; this.sees = false; const f = this.waiting; this.waiting = null; f?.(null); }; w.postMessage({ k: 'load', base });
  }
  async infer(c) { // c: square in video pixels
    const v = this.video, k = this.ctx; k.fillStyle = '#000'; k.fillRect(0, 0, IN, IN); const x0 = Math.max(0, c.x), y0 = Math.max(0, c.y), x1 = Math.min(v.videoWidth, c.x + c.s), y1 = Math.min(v.videoHeight, c.y + c.s), q = IN / c.s; if (x1 <= x0 || y1 <= y0) return null;
    k.drawImage(v, x0, y0, x1 - x0, y1 - y0, (x0 - c.x) * q, (y0 - c.y) * q, (x1 - x0) * q, (y1 - y0) * q); const px = k.getImageData(0, 0, IN, IN).data.buffer, m = await new Promise(r => { this.waiting = r; this.worker.postMessage({ k: 'run', px }, [px]); setTimeout(() => { if (this.waiting === r) { this.waiting = null; r(null); } }, 4000); }); if (!m) return null; this.ms = m.ms;
    const d = m.d, p = []; for (let i = 0; i < 17; i++) p.push({ x: c.x + d[i * 3 + 1] * c.s, y: c.y + d[i * 3] * c.s, s: d[i * 3 + 2] }); p.shirt = this.shirt(new Uint8ClampedArray(m.px), d); return p;
  }
  /** Average colour of the shirt, from the middle of the chest. */
  shirt(px, d) { const at = i => [d[i * 3 + 1] * IN, d[i * 3] * IN, d[i * 3 + 2]], a = [5, 6, 11, 12].map(at); if (a[0][2] < .28 || a[1][2] < .28) return null; const x = (a[0][0] + a[1][0]) / 2, w = Math.max(3, Math.abs(a[0][0] - a[1][0]) * .3), y = (a[0][1] + a[1][1]) / 2, low = a[2][2] > .25 || a[3][2] > .25 ? Math.max(a[2][1], a[3][1]) : y + w * 4, c = [0, 0, 0]; let n = 0; for (let j = Math.round(y + (low - y) * .2); j < y + (low - y) * .7; j++) for (let i = Math.round(x - w); i < x + w; i++) { if (i < 0 || j < 0 || i >= IN || j >= IN) continue; const o = (j * IN + i) * 4; c[0] += px[o]; c[1] += px[o + 1]; c[2] += px[o + 2]; n++; } return n > 8 ? c.map(v => v / n) : null; }

  /* ---- match life ---- */
  begin({ scene, camera, world, fx, sun, list }) {
    const T = this.T; Object.assign(this, { scene, camera, world, fx, list }); this.on = true; this.video.hidden = false; this.video.play().catch(() => {}); this.moved = performance.now(); this.vt = -1; this.dark = false; this.spot = null; this.who = null; this.vote = {}; this.hits = 0; this.miss = 9; this.crop = null; this.queue = []; this.lost = 0; this.wind = new Map(); this.gems = []; this.gemAt = 0; this.blank = 0; this.checkAt = 1; camera.position.set(0, 0, 0); camera.rotation.set(0, 0, 0); camera.near = .05; camera.far = 60;
    sun.position.set(1.5, 4, 3); sun.target.position.set(0, 0, -3); sun.castShadow = false; sun.intensity = 1.9; sun.color.set(0xffffff); scene.children.forEach(o => { if (o.isHemisphereLight) { o.intensity = .55; o.color.set(0xffffff); o.groundColor.set(0x8a8a8a); } });
    this.holder = new T.Group(); this.holder.visible = false; world.add(this.holder); this.room = new T.Group(); world.add(this.room); this.qNow = new T.Quaternion(); this.qTo = new T.Quaternion(); this.front = null; this.turned = 0; this.sensor = 0; this.places = new Map();
    // Invisible sheet that hides the part of the avatar behind a sofa or a wall
    this.mask = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ colorWrite: false })); this.mask.renderOrder = -10; this.mask.visible = false; world.add(this.mask); this.run = (this.run || 0) + 1; this.loop(this.run);
  }
  stop(full = false) { this.on = false; this.onPlain(false); this.run = (this.run || 0) + 1; this.video.hidden = true; if (full) { this.ready = false; this.listening = false; removeEventListener('devicemotion', this.motion); removeEventListener('deviceorientation', this.orient); this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; this.video.srcObject = null; } }
  wake() { if (this.stream && this.on) this.video.play().catch(() => {}); this.moved = performance.now(); }
  /** A phone call, a locked screen or another app can take the camera away: get it back without leaving the match. */
  async watch() { const v = this.video, now = performance.now(); if (v.currentTime !== this.vt && this.alive()) { this.vt = v.currentTime; this.moved = now; if (this.dark) { this.dark = false; this.onStatus(''); } return; } if (document.hidden || this.fixing || now - (this.moved || 0) < 1500) return; v.play().catch(() => {}); if (now - this.moved < 3500) return; this.fixing = true; this.dark = true; this.onStatus('camera'); try { this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; await this.openCamera(); } catch (_) {} this.moved = performance.now(); this.fixing = false; }
  /* ---- finding the other players ---- */
  async loop(id) { while (this.on && id === this.run) { const t = performance.now(); this.watch(); try { if (this.sees && !document.hidden && !this.dark && this.people().length) await this.look(); } catch (e) { if (!this.warned) { this.warned = true; console.warn('Arena vision', e); } await new Promise(r => setTimeout(r, 400)); } await new Promise(r => setTimeout(r, Math.max(8, 48 - (performance.now() - t)))); } }
  people() { return this.list().filter(a => !a.bot && !a.me); }
  scan() { const v = this.video, w = v.videoWidth, h = v.videoHeight, s = Math.min(w, h), L = Math.max(w, h), n = this.miss % 4, at = o => w > h ? { x: o, y: 0, s } : { x: 0, y: o, s }; return n === 0 ? { x: (w - L) / 2, y: (h - L) / 2, s: L } : at([0, (L - s) / 2, L - s][n - 1]); }
  async look() {
    const c = this.crop || this.scan(), g0 = { ...this.gyro }, p = await this.infer(c); if (!this.on || !p) return; const b = this.body(p);
    if (!b) { this.miss++; this.hits = 0; if (this.miss > 2) this.crop = null; return; } this.miss = 0; this.hits++; const s = clamp(b.H * 1.35, 140, Math.max(this.video.videoWidth, this.video.videoHeight)); this.crop = { x: b.cx - s / 2, y: b.top + b.H * .5 - s * .5, s };
    if (this.hits < 2) return; const S = this.screen(), moved = { x: (this.gyro.x - g0.x) * S.F * this.sign, y: (this.gyro.y - g0.y) * S.F * this.sign }, q = { hx: (b.head.x - S.vw / 2) * S.k + moved.x, hy: (b.head.y - S.vh / 2) * S.k + moved.y, cx: (b.cx - S.vw / 2) * S.k + moved.x, H: b.H * S.k, low: b.low, turn: b.turn, seen: performance.now() };
    if (this.spot && this.shift) { const dx = q.cx - this.spot.cx + this.shift.x; if (Math.abs(this.shift.x) > 24 && Math.abs(dx) > 24) { this.trust = lerp(this.trust, Math.sign(dx * this.shift.x), .3); if (this.trust < -.6) { this.sign *= -1; this.trust = 0; } } } this.shift = { x: 0, y: 0 }; const fresh = !this.spot || performance.now() - this.spot.seen > 700; if (fresh || (this.pos && Math.abs(q.cx - this.pos.cx) > q.H * .9)) this.vote = {}; this.spot = q; if (fresh || !this.pos) this.pos = { ...q }; this.name(p.shirt);
  }
  /** Who is it? With two players there is no doubt; with more, the colour of the shirt decides. */
  name(rgb) {
    const P = this.people(); if (!P.length) { this.who = null; return; } if (P.length === 1) { this.who = P[0]; return; } const up = P.filter(a => !a.down), L = up.length ? up : P; if (!rgb) { if (!L.includes(this.who)) this.who = L[0]; return; }
    const tone = c => { const m = Math.max(...c), n = Math.min(...c), s = m ? (m - n) / m : 0; return [...c.map(v => m > n ? (v - n) / (m - n) * s : 0), m / 255 * (1 - s) * 1.1]; }, a = tone(rgb); for (const q of L) { const s = q.shirt >= 0 ? tone(SHIRT[q.shirt]) : null, d = s ? Math.hypot(...a.map((v, i) => v - s[i])) : .75; this.vote[q.seat] = lerp(this.vote[q.seat] ?? d, d, .3); }
    const best = [...L].sort((x, y) => this.vote[x.seat] - this.vote[y.seat])[0]; if (!L.includes(this.who) || this.vote[best.seat] < this.vote[this.who.seat] - .12) this.who = best;
  }
  body(p) { // one person from 17 points; tolerant of a half-hidden body
    const ok = i => p[i].s > .28, mid = (a, b) => ok(a) && ok(b) ? { x: (p[a].x + p[b].x) / 2, y: (p[a].y + p[b].y) / 2 } : ok(a) ? p[a] : ok(b) ? p[b] : null, face = FACE.filter(ok), S = mid(5, 6), Hp = mid(11, 12), K = mid(13, 14), A = mid(15, 16); if (!S) return null; const best = [...p].map(q => q.s).sort((a, b) => b - a).slice(0, 6).reduce((a, b) => a + b, 0) / 6; if (best < .42 || (face.length < 2 && !(Hp && best > .55))) return null;
    const w = ok(5) && ok(6) ? Math.hypot(p[5].x - p[6].x, p[5].y - p[6].y) : 0, head = face.length ? { x: face.reduce((a, i) => a + p[i].x, 0) / face.length, y: face.reduce((a, i) => a + p[i].y, 0) / face.length } : null, est = []; if (head && A) est.push(Math.abs(A.y - head.y) / .87); if (Hp) est.push(Math.hypot(S.x - Hp.x, S.y - Hp.y) / .3); if (head) est.push(Math.hypot(S.x - head.x, S.y - head.y) / .15); if (w) est.push(w / .25); est.sort((a, b) => a - b); const H = est[est.length >> 1]; if (!(H > 40)) return null;
    const h = head || { x: S.x, y: S.y - H * .15 }; return { head: h, cx: Hp ? (S.x + Hp.x) / 2 : S.x, top: h.y - H * .09, H, low: A ? 1.3 : K ? .76 : Hp ? .56 : .36, turn: ok(5) && ok(6) ? clamp((p[5].x - p[6].x) / Math.max(1, H * .25), -1, 1) : 1 };
  }
  screen() { const v = this.video, W = this.stage.clientWidth || 1, Hh = this.stage.clientHeight || 1, vw = v.videoWidth || W, vh = v.videoHeight || Hh, k = Math.max(W / vw, Hh / vh); return { W, H: Hh, vw, vh, k, F: Math.max(vw, vh) / 2 / TAN * k }; }
  onMotion(e) { // turn of the phone since the last look keeps the avatar glued to the person
    const r = e.rotationRate; if (!r || !this.on) return; const dt = clamp((e.interval > 1 ? e.interval / 1000 : e.interval) || .016, .004, .05), a = ((screen.orientation?.angle ?? window.orientation ?? 0) + 360) % 360, D = Math.PI / 180 * dt; let yw = (r.gamma || 0) * D, pt = (r.beta || 0) * D; if (a === 90) [yw, pt] = [pt, -yw]; else if (a === 270) [yw, pt] = [-pt, yw]; else if (a === 180) [yw, pt] = [-yw, -pt]; if (Math.abs(yw) + Math.abs(pt) < .0004) return;
    this.gyro.x += yw; this.gyro.y += pt; const F = this.screen().F * this.sign; for (const q of [this.spot, this.pos]) if (q) { q.cx += yw * F; q.hx += yw * F; q.hy += pt * F; } if (this.shift) { this.shift.x += yw * F; this.shift.y += pt * F; }
  }
  /** Where the phone points, so the room stays still around the player. */
  onOrient(e) { if (!this.on || e.alpha === null || e.beta === null) return; const T = this.T, D = Math.PI / 180, a = ((screen.orientation?.angle ?? window.orientation ?? 0)) * D, q = new T.Quaternion().setFromEuler(new T.Euler(e.beta * D, e.alpha * D, -e.gamma * D, 'YXZ')).multiply(new T.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -a)); if (this.front === null) { const f = new T.Vector3(0, 0, -1).applyQuaternion(q); this.front = Math.atan2(-f.x, -f.z); this.qNow.copy(this.level(q)); } this.sensor = performance.now(); this.qTo.copy(this.level(q)); }
  level(q) { return new this.T.Quaternion().setFromAxisAngle(new this.T.Vector3(0, 1, 0), -(this.front || 0)).multiply(q); }
  /** Without sensors (a computer, or no permission) a drag turns the room. */
  drag(dx, dy) { if (performance.now() - this.sensor < 1500) return; this.turned += dx * .005; this.tilt = clamp((this.tilt || 0) + dy * .003, -.5, .5); this.qTo.setFromEuler(new this.T.Euler(this.tilt, this.turned, 0, 'YXZ')); }

  /* ---- every frame ---- */
  update(dt, t) {
    const T = this.T, S = this.screen(), cam = this.camera, fov = 2 * Math.atan(S.H / 2 / S.F) * 180 / Math.PI; this.t = t; if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.position.set(0, 0, 0); cam.quaternion.identity(); cam.updateMatrixWorld(); this.fx.eye = cam.position;
    const was = this.qNow.clone(); this.qNow.slerp(this.qTo, 1 - Math.exp(-22 * dt)); this.room.quaternion.copy(this.qNow).invert(); this.room.updateMatrixWorld(true); const f = new T.Vector3(0, 0, -1).applyQuaternion(this.qNow), f0 = new T.Vector3(0, 0, -1).applyQuaternion(was), yaw = Math.atan2(-f.x, -f.z), inv = 1 / Math.max(dt, .008), vy = wrap(yaw - Math.atan2(-f0.x, -f0.z)) * inv, vp = (Math.asin(clamp(f.y, -1, 1)) - Math.asin(clamp(f0.y, -1, 1))) * inv; this.head = yaw; this.sway.x = damp(this.sway.x, clamp(vy * .16, -.32, .32), 9, dt); this.sway.y = damp(this.sway.y, clamp(vp * .16, -.3, .3), 9, dt);
    const now = performance.now(), live = this.spot && now - this.spot.seen < 650 && this.who; this.lost = live ? 0 : this.lost + dt; const p = this.pos; if (p && this.spot) { const q = this.spot, k = 16; for (const n of ['cx', 'hx', 'hy']) p[n] = damp(p[n], q[n], k, dt); p.H = damp(p.H, q.H, 9, dt); p.low = damp(p.low, q.low, 7, dt); p.turn = damp(p.turn ?? 1, q.turn, 6, dt); }
    this.visible = !!(live && p); for (const a of this.list()) { if (a.me) continue; const home = a.bot ? this.room : this.holder; if (a.group.parent !== home) { home.add(a.group); a.group.position.set(0, 0, 0); a.group.rotation.set(0, 0, 0); if (a.bot) this.settle(a); } a.group.visible = a.bot ? !this.hidden(a) : a === this.who && this.visible && !this.hidden(a); if (a.bot) this.stroll(a, dt, t); else a.group.userData.motion.aim = 1; }
    this.holder.visible = this.visible; const A = this.visible ? this.who.group : null, down = A?.userData.P?.down || 0; this.mask.visible = this.visible && p.low < 1 && down < .3;
    if (this.visible) {
      const z = clamp(REAL_H * S.F / p.H, .5, 14), size = 1.42 * (A.userData.P?.size || 1), sc = REAL_H * 1.12 / 1.66; this.dist = z; const x = lerp(p.cx, p.hx, .5) / S.F * z, y = -p.hy / S.F * z; this.holder.position.set(x, y - (size - down * .52) * sc, -z); this.holder.scale.setScalar(sc); this.holder.rotation.y = Math.atan2(-x, z) + (1 - Math.abs(p.turn)) * .5;
      if (this.mask.visible) { const yc = -(p.hy + (p.low - .09) * p.H) / S.F * z, w = p.H / S.F * z * 1.6, zz = z - .75 * sc, r = zz / z; this.mask.scale.set(w * r, w * 2 * r, 1); this.mask.position.set(x * r, (yc - w) * r, -zz); } this.face = new T.Vector3(x, y, -z); this.chest = new T.Vector3(p.cx / S.F * z, -(p.hy + p.H * .2) / S.F * z, -z);
    }
    this.winds(dt, t); this.jewels(dt, t); this.arrows(S); for (let i = this.queue.length - 1; i >= 0; i--) { const q = this.queue[i]; if ((q.t -= dt) <= 0) { this.queue.splice(i, 1); q.f(); } }
    const seen = this.visible || this.foes().some(a => a.bot && Math.abs(this.bearing(a)) < .5); this.onStatus(this.dark ? 'camera' : seen ? '' : 'search');
  }
  /* the computer's players walk around the room */
  settle(a) { const n = this.places.size, side = n % 2 ? 1 : -1, y = this.sensor ? this.head : 0; this.places.set(a.seat, { a: y + side * (.12 + Math.ceil(n / 2) * .42), d: 2.7 + n * .35, to: null, next: 0, bob: rand() * 6 }); const q = this.places.get(a.seat); a.group.position.set(-Math.sin(q.a) * q.d, FLOOR, -Math.cos(q.a) * q.d); }
  stroll(a, dt, t) {
    const q = this.places.get(a.seat), SC = this.screen(), near0 = Math.max(2.3, 1.55 * SC.F / (SC.H * .58)), wide = this.sensor ? 1.25 : .42; if (!a.down && !this.wind.has(a) && (!q.to || t > q.next)) { q.next = t + 2.4 + rand() * 3.4; const near = this.sensor && rand() < .55 ? this.head : 0; q.to = { a: clamp(near + (rand() - .5) * wide * 1.6, -wide * 1.5, wide * 1.5), d: near0 + rand() * 1.7 }; for (const [s, o] of this.places) if (s !== a.seat && Math.abs((o.to || o).a - q.to.a) < .3) q.to.a += .36 * (rand() < .5 ? -1 : 1); }
    if (q.to && !a.down && !this.wind.has(a)) { const v = a.slow > t ? .18 : .42; q.a += clamp(wrap(q.to.a - q.a), -v * dt, v * dt); q.d += clamp(q.to.d - q.d, -.7 * dt, .7 * dt); } q.d = Math.max(q.d, near0); a.group.position.set(-Math.sin(q.a) * q.d, FLOOR, -Math.cos(q.a) * q.d); a.group.rotation.y = q.a; const m = a.group.userData.motion; m.aim = this.wind.has(a) ? 1 : .3; m.pitch = this.wind.has(a) ? .12 : 0;
  }
  world3(a, y) { return a.group.localToWorld(new this.T.Vector3(0, y * (a.size || 1), 0)); }
  bearing(a) { if (!a.bot) return a === this.who && this.visible ? 0 : 9; const p = this.world3(a, 1); return Math.atan2(p.x, -p.z); }
  /** Little arrows at the sides: a rival is over there. */
  arrows(S) { const half = Math.atan(S.W / 2 / S.F); let l = null, r = null; for (const a of this.foes()) { if (!a.bot) continue; const b = this.bearing(a); if (Math.abs(b) < half) continue; const w = this.wind.has(a); if (b < 0) { if (!l || w) l = { a, w }; } else if (!r || w) r = { a, w }; } this.onArrows(l, r); }

  /* ---- aiming ---- */
  box(extra = 0) { const p = this.pos, S = this.screen(), m = p.H * .05 + S.W * .025 + extra * p.H; return { l: Math.min(p.cx, p.hx) - p.H * .14 - m, r: Math.max(p.cx, p.hx) + p.H * .14 + m, t: p.hy - p.H * .1 - m * .6, b: p.hy + p.H * Math.min(.9, p.low - .06) + m * .4 }; }
  /** The rival under the crosshair, if any. */
  aimed(extra = 0) {
    const F = this.foes(), S = this.screen(); let best = null, top = 1e9; if (this.visible && F.includes(this.who) && !this.who.down) { const b = this.box(extra); if (b.l < 0 && b.r > 0 && b.t < 0 && b.b > 0) { best = this.who; top = Math.hypot(this.pos.cx, this.pos.hy + this.pos.H * .2); } }
    for (const a of F) { if (!a.bot || a.down) continue; const h = this.world3(a, 1.6), f = this.world3(a, .1); if (h.z > -.4) continue; const z = -h.z, x = h.x / z * S.F, y1 = -h.y / z * S.F, y2 = -f.y / Math.max(.4, -f.z) * S.F, m = S.F * (.3 / z) + S.W * .03 + extra * S.F / z; if (Math.abs(x) < m && y1 - m * .4 < 0 && y2 + m * .3 > 0) { const d = Math.abs(x); if (d < top) { top = d; best = a; } } } return best;
  }
  target() { return this.aimed(.35) || this.foes().filter(a => a.bot || a === this.who).sort((a, b) => Math.abs(this.bearing(a)) - Math.abs(this.bearing(b)))[0] || null; }
  bullseye(a) { if (!a.bot) return Math.hypot(this.pos.hx, this.pos.hy) < this.pos.H * .085 + 6; const S = this.screen(), h = this.world3(a, 1.38), z = -h.z; return Math.hypot(h.x, h.y) / z * S.F < .24 / z * S.F + 6; }
  point(a, head) { return a.bot ? this.world3(a, head ? 1.38 : .95) : (head ? this.face : this.chest)?.clone() || new this.T.Vector3(0, 0, -3); }
  fire(type, muzzle) {
    const T = this.T, w = this.PX.BLASTERS[type], wide = { ice: .1, dragon: .12, comet: .25 }[type] || 0, gem = this.gems.find(g => g.on && this.angle(g.g.getWorldPosition(new T.Vector3())) < .1); let a = this.aimed(wide); const far = a ? this.point(a).length() : 7; if (type === 'dragon' && far > 5) a = null; const head = !!a && !wide && this.bullseye(a), aim = new T.Vector3(0, 0, -(a ? far : gem ? 2.4 : 7)); if (a) aim.lerp(this.point(a, head), wide ? .8 : .45); if (gem && !a) this.grab(gem);
    const dir = aim.clone().sub(muzzle).normalize(), give = () => { if (!a || a.down) return; this.stopWind(a); this.onHit(a, Math.round(w.damage * (w.pellets > 1 ? Math.max(3, w.pellets - far * .6) : 1) * (head ? 1.5 : 1)), head, type); };
    if (w.mode === 'orb' || w.mode === 'rocket') { const L = Math.max(.3, aim.distanceTo(muzzle)), sp = w.speed * .55, rk = w.mode === 'rocket'; this.fx.muzzle(muzzle, dir, type); const end = p => { if (rk) { this.fx.boom(p.clone(), .5); this.onBoom(); } else if (a) this.fx.hitOrb(p.clone(), w.color); give(); }; rk ? this.fx.rocket(muzzle, dir, sp, L, end) : this.fx.orb(muzzle, dir, sp, L, w.color, end); return; }
    const dirs = [dir]; for (let i = 1; i < w.pellets; i++) dirs.push(dir.clone().add(new T.Vector3((rand() - .5) * w.spread * 2, (rand() - .5) * w.spread * 2, 0)).normalize()); const L = aim.distanceTo(muzzle); this.fx.shoot(type, muzzle, dirs, dirs.map(d => muzzle.clone().addScaledVector(d, L)), dirs.map(() => !!a)); if (a) this.queue.push({ t: w.mode === 'shards' ? L / 78 : .02, f: give });
  }
  angle(p) { return p.z > -.2 ? 9 : Math.atan2(Math.hypot(p.x, p.y), -p.z); }
  gunTip(a) { return a.group.userData.parts.gun.userData.muzzle.getWorldPosition(new this.T.Vector3()); }
  /** A shot from someone else: coming at this phone, or at `to`. */
  remoteFire(a, type, to = null) {
    const T = this.T, w = this.PX.BLASTERS[type]; if (!w || !a.group.visible || (!a.bot && !this.visible)) return; const from = this.gunTip(a), end = to || new T.Vector3((rand() - .5) * .9, -.2 + (rand() - .5) * .5, -.35), d = end.clone().sub(from), L = d.length(); d.normalize(); this.fx.muzzle(from, d, type); if (w.mode === 'orb') this.fx.orb(from, d, w.speed * .5, L, w.color); else if (w.mode === 'rocket') this.fx.rocket(from, d, w.speed * .5, L, p => { this.fx.boom(p.clone(), .35); this.onBoom(); }); else this.fx.shoot(type, from, [d], [end], [false]);
  }
  show(a, v) { if (a.group.visible && v.group.visible) { a.group.userData.P.kick = 1; this.remoteFire(a, a.weapon, this.point(v)); } }

  /* ---- the computer attacks: it aims for a moment first, and a hit in time stops it ---- */
  windup(a, cfg) { if (!this.on || a.down || this.wind.has(a)) return; const s = new this.T.Sprite(new this.T.SpriteMaterial({ map: this.PX.softTex(), color: new this.T.Color(0xff5a3c).multiplyScalar(2), transparent: true, depthWrite: false, blending: this.T.AdditiveBlending })); s.renderOrder = 8; this.world.add(s); this.wind.set(a, { t: 0, T: clamp(1.15 + cfg.reaction * .7, 1.2, 2), cfg, s }); this.onWarn(a); }
  stopWind(a) { const w = this.wind.get(a); if (!w) return; this.world.remove(w.s); w.s.material.dispose(); this.wind.delete(a); this.onStop(a); }
  winds(dt) {
    for (const [a, w] of this.wind) { if (a.down || !a.bot) { this.world.remove(w.s); w.s.material.dispose(); this.wind.delete(a); continue; } w.t += dt; const k = w.t / w.T; w.s.position.copy(this.gunTip(a)); w.s.scale.setScalar(.15 + k * .75 + Math.sin(w.t * 30) * .05); a.group.userData.status.power = .1; if (k < 1) continue; this.world.remove(w.s); w.s.material.dispose(); this.wind.delete(a); a.group.userData.P.kick = 1; this.onShot(a.weapon); this.remoteFire(a, a.weapon); const hit = rand() < clamp(.45 + (1 - w.cfg.reaction) * .5, .4, .92); this.queue.push({ t: .3, f: () => { if (hit) this.onAttack(a, Math.round((15 + rand() * 12) * (.7 + w.cfg.damage * .6))); } }); }
  }

  /* ---- stars and hearts float in the room: point at them ---- */
  jewels(dt, t) {
    if (!this.gemAt) this.gemAt = t + 4; if (t > this.gemAt && this.gems.filter(g => g.on).length < 2) { this.gemAt = t + 9 + rand() * 5; const r = rand(), type = r < .5 ? 'star' : r < .72 ? 'heart' : r < .87 ? 'power' : 'shield', g = this.itemMesh(type), y = (this.sensor ? this.head : 0) + (rand() - .5) * (this.sensor ? 1.7 : .4), d = 2 + rand() * .8; g.children[1].visible = false; g.position.set(-Math.sin(y) * d, -.35 + rand() * .75, -Math.cos(y) * d); g.scale.setScalar(.01); this.room.add(g); this.gems.push({ g, type, on: true, k: 0, born: t, y: g.position.y }); }
    for (let i = this.gems.length - 1; i >= 0; i--) { const q = this.gems[i]; if (!q.on) { this.gems.splice(i, 1); continue; } q.g.userData.m.rotation.y = t * 2.2; q.g.position.y = q.y + Math.sin(t * 2 + i) * .06; const at = this.angle(q.g.getWorldPosition(new this.T.Vector3())) < .085; q.k = clamp(q.k + (at ? dt : -dt * 2), 0, 1); q.g.scale.setScalar(Math.min(1, (t - q.born) * 3) * (.5 + q.k * .7)); if (q.k > .4) this.grab(q); else if (t - q.born > 16) { this.room.remove(q.g); q.on = false; } }
  }
  grab(q) { if (!q.on) return; q.on = false; const p = q.g.getWorldPosition(new this.T.Vector3()); this.room.remove(q.g); this.fx.stars(p, .8); this.onItem(q.type); }

  /* ---- super powers ---- */
  rain(v, give) { for (let i = 0; i < 6; i++) this.queue.push({ t: .25 + i * .22, f: () => { const seen = v?.group.visible, p = seen ? this.point(v) : null; if (p) { if (i) p.add(new this.T.Vector3((rand() - .5) * .9, (rand() - .5) * .4, 0)); const top = p.clone().add(new this.T.Vector3(-1.2, 3.2, .4)), d = p.clone().sub(top), L = d.length(); this.fx.rocket(top, d.normalize(), 9, L, q => { this.fx.boom(q.clone(), .45); this.onBoom(); if (v && !v.down) give?.(30); }); } else if (v && !v.down) give?.(22); } }); }
  slam(give) { const p = new this.T.Vector3(0, -.8, -2.6); this.queue.push({ t: .35, f: () => { this.fx.boom(p.clone(), 1); this.onBoom(); for (let i = 0; i < 7; i++) this.fx.stars(new this.T.Vector3((i - 3) * .5, -.7 + rand() * .5, -2.4), .5); if (give) for (const a of this.foes()) if ((a.bot && Math.abs(this.bearing(a)) < 1) || (a === this.who && this.visible)) { this.stopWind(a); give(a, 70); } } }); }
  koStars(v) { if (v && !v.me && v.group.visible) this.fx.stars(this.point(v, true), 1.3); }

  /** Light effects must add light to the camera picture, never cover it. */
  glow() { const T = this.T; this.scene.traverse(o => { const m = o.material; if (!m || m.blending !== T.AdditiveBlending) return; m.blending = T.CustomBlending; m.blendEquation = T.AddEquation; m.blendSrc = m.premultipliedAlpha ? T.OneFactor : T.SrcAlphaFactor; m.blendDst = T.OneFactor; m.blendSrcAlpha = T.ZeroFactor; m.blendDstAlpha = T.OneFactor; }); }

  /** Drawn straight on the see-through canvas. If a phone shows nothing there, a picture of the blaster takes its place. */
  render() {
    const r = this.renderer, g = r.getContext(); if (g.isContextLost()) { this.onPlain(true); return; } this.glow(); r.setRenderTarget(null); r.setClearColor(0x000000, 0); r.clear(); r.render(this.scene, this.camera);
    if (this.t > this.checkAt + 1.5 || !this.checked) { this.checkAt = this.t; this.checked = true; const W = g.drawingBufferWidth, H = g.drawingBufferHeight, px = new Uint8Array(4); let n = 0; for (const [x, y] of [[.62, .12], [.7, .2], [.6, .22], [.8, .1], [.55, .16], [.68, .28]]) { g.readPixels(W * x | 0, H * y | 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); if (px[3] > 40) n++; } this.blank = n ? 0 : this.blank + 1; this.onPlain(this.blank > 2); }
  }
}
