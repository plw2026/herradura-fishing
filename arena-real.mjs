/* Real World mode: the phone camera is the battlefield. A small on-device model (MoveNet) finds the person in view and the
   cartoon avatar is drawn over them. Every frame is processed and forgotten on this phone; no picture is stored or sent. */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), TAN = Math.tan(32.5 * Math.PI / 180);
const FACE = [0, 1, 2, 3, 4], IN = 192, REAL_H = 1.35; // a child, in metres: only used to guess the distance

export class RealWorld {
  constructor(o) { Object.assign(this, o); this.on = this.ready = false; this.T = this.PX.THREE; this.sign = 1; this.trust = 0; this.crop = null; this.miss = 9; this.hits = 0; this.target = null; this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = IN; this.ctx = this.cv.getContext('2d', { willReadFrequently: true }); this.gyro = { x: 0, y: 0 }; this.motion = e => this.onMotion(e); }

  /* ---- camera + model ---- */
  alive() { const t = this.stream?.getVideoTracks()[0]; return !!t && t.readyState === 'live' && this.stream.active; }
  /** The picture only: quick, so the player sees the camera is on while the rest loads. */
  async openCamera() {
    if (this.alive()) return; if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no camera'), { name: 'NotFoundError' }); const v = this.video, size = { width: { ideal: 1280 }, height: { ideal: 720 } };
    let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, ...size, frameRate: { ideal: 30 } } }); } catch (e) { if (['NotAllowedError', 'NotFoundError', 'SecurityError'].includes(e?.name)) throw e; s = await navigator.mediaDevices.getUserMedia({ audio: false, video: true }); }
    this.stream?.getTracks().forEach(t => t.stop()); this.stream = s; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.muted = v.playsInline = true; v.srcObject = s; v.play().catch(() => {});
    const t0 = performance.now(); while (!v.videoWidth) { if (performance.now() - t0 > 9000) throw new Error('camera timeout'); if (this.stream !== s) throw new Error('camera closed'); await new Promise(r => setTimeout(r, 60)); }
  }
  async prepare() {
    if (this.ready && this.alive()) return; await this.openCamera(); const v = this.video;
    if (!this.model) { const { tf, loadGraphModel } = await import('./arena/vision/tf.mjs'); this.tf = tf; await tf.setBackend('webgl'); await tf.ready(); this.model = await loadGraphModel(new URL('./arena/vision/movenet.json', import.meta.url).href); }
    await this.infer({ x: 0, y: 0, s: Math.max(v.videoWidth, v.videoHeight) }); // compile once, before the match
    this.ready = true; addEventListener('devicemotion', this.motion);
  }
  async infer(c) { // c: square in video pixels
    const v = this.video, k = this.ctx; k.fillStyle = '#000'; k.fillRect(0, 0, IN, IN); const x0 = Math.max(0, c.x), y0 = Math.max(0, c.y), x1 = Math.min(v.videoWidth, c.x + c.s), y1 = Math.min(v.videoHeight, c.y + c.s), q = IN / c.s; if (x1 <= x0 || y1 <= y0) return null;
    k.drawImage(v, x0, y0, x1 - x0, y1 - y0, (x0 - c.x) * q, (y0 - c.y) * q, (x1 - x0) * q, (y1 - y0) * q); const tf = this.tf, out = tf.tidy(() => this.model.execute(tf.cast(tf.expandDims(tf.browser.fromPixels(this.cv), 0), 'int32'))), d = await out.data(); out.dispose();
    const p = []; for (let i = 0; i < 17; i++) p.push({ x: c.x + d[i * 3 + 1] * c.s, y: c.y + d[i * 3] * c.s, s: d[i * 3 + 2] }); return p;
  }

  /* ---- match life ---- */
  begin({ scene, camera, world, fx, sun }) {
    const T = this.T; Object.assign(this, { scene, camera, world, fx }); this.on = true; this.video.hidden = false; this.video.play().catch(() => {}); this.moved = performance.now(); this.vt = -1; this.dark = false; this.target = null; this.hits = 0; this.miss = 9; this.crop = null; this.queue = []; this.lost = 0; camera.position.set(0, 0, 0); camera.rotation.set(0, 0, 0); camera.near = .05; camera.far = 60;
    sun.position.set(1.5, 4, 3); sun.target.position.set(0, 0, -3); sun.castShadow = false; sun.intensity = 1.7; sun.color.set(0xffffff); scene.children.forEach(o => { if (o.isHemisphereLight) { o.intensity = .75; o.color.set(0xffffff); o.groundColor.set(0x8a8a8a); } });
    this.holder = new T.Group(); this.holder.visible = false; world.add(this.holder);
    // Invisible sheet that hides the part of the avatar behind a sofa or a wall
    this.mask = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ colorWrite: false })); this.mask.renderOrder = -10; this.mask.visible = false; world.add(this.mask); this.run = (this.run || 0) + 1; this.loop(this.run);
  }
  setOpponent(g) { this.avatar = g; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.visible = true; this.holder.add(g); g.userData.motion.aim = 1; }
  stop(full = false) { this.on = false; this.run = (this.run || 0) + 1; this.video.hidden = true; if (full) { this.ready = false; removeEventListener('devicemotion', this.motion); this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; this.video.srcObject = null; } }
  wake() { if (this.stream && this.on) this.video.play().catch(() => {}); this.moved = performance.now(); }
  /** A phone call, a locked screen or another app can take the camera away: get it back without leaving the match. */
  async watch() { const v = this.video, now = performance.now(); if (v.currentTime !== this.vt && this.alive()) { this.vt = v.currentTime; this.moved = now; if (this.dark) { this.dark = false; this.onStatus(''); } return; } if (document.hidden || this.fixing || now - (this.moved || 0) < 1500) return; v.play().catch(() => {}); if (now - this.moved < 3500) return; this.fixing = true; this.dark = true; this.onStatus('camera'); try { this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; await this.openCamera(); } catch (_) {} this.moved = performance.now(); this.fixing = false; }

  /* ---- finding the other player ---- */
  async loop(id) { while (this.on && id === this.run) { const t = performance.now(); this.watch(); try { if (!document.hidden && !this.dark) await this.look(); } catch (e) { if (!this.warned) { this.warned = true; console.warn('Arena vision', e); } await new Promise(r => setTimeout(r, 400)); } await new Promise(r => setTimeout(r, Math.max(8, 48 - (performance.now() - t)))); } }
  scan() { const v = this.video, w = v.videoWidth, h = v.videoHeight, s = Math.min(w, h), L = Math.max(w, h), n = this.miss % 4, at = o => w > h ? { x: o, y: 0, s } : { x: 0, y: o, s }; return n === 0 ? { x: (w - L) / 2, y: (h - L) / 2, s: L } : at([0, (L - s) / 2, L - s][n - 1]); }
  async look() {
    const c = this.crop || this.scan(), g0 = { ...this.gyro }, p = await this.infer(c); if (!this.on || !p) return; const b = this.body(p);
    if (!b) { this.miss++; this.hits = 0; if (this.miss > 2) this.crop = null; return; } this.miss = 0; this.hits++; const s = clamp(b.H * 1.35, 140, Math.max(this.video.videoWidth, this.video.videoHeight)); this.crop = { x: b.cx - s / 2, y: b.top + b.H * .5 - s * .5, s };
    if (this.hits < 2) return; const S = this.screen(), moved = { x: (this.gyro.x - g0.x) * S.F * this.sign, y: (this.gyro.y - g0.y) * S.F * this.sign }, q = { hx: (b.head.x - S.vw / 2) * S.k + moved.x, hy: (b.head.y - S.vh / 2) * S.k + moved.y, cx: (b.cx - S.vw / 2) * S.k + moved.x, H: b.H * S.k, low: b.low, turn: b.turn, seen: performance.now() };
    if (this.target && this.shift) { const dx = q.cx - this.target.cx + this.shift.x; if (Math.abs(this.shift.x) > 24 && Math.abs(dx) > 24) { this.trust = lerp(this.trust, Math.sign(dx * this.shift.x), .3); if (this.trust < -.6) { this.sign *= -1; this.trust = 0; } } } this.shift = { x: 0, y: 0 }; const fresh = !this.target || performance.now() - this.target.seen > 700; this.target = q; if (fresh || !this.pos) this.pos = { ...q };
  }
  body(p) { // one person from 17 points; tolerant of a half-hidden body
    const ok = i => p[i].s > .28, mid = (a, b) => ok(a) && ok(b) ? { x: (p[a].x + p[b].x) / 2, y: (p[a].y + p[b].y) / 2 } : ok(a) ? p[a] : ok(b) ? p[b] : null, face = FACE.filter(ok), S = mid(5, 6), Hp = mid(11, 12), K = mid(13, 14), A = mid(15, 16); if (!S) return null; const best = [...p].map(q => q.s).sort((a, b) => b - a).slice(0, 6).reduce((a, b) => a + b, 0) / 6; if (best < .42 || (face.length < 2 && !(Hp && best > .55))) return null;
    const w = ok(5) && ok(6) ? Math.hypot(p[5].x - p[6].x, p[5].y - p[6].y) : 0, head = face.length ? { x: face.reduce((a, i) => a + p[i].x, 0) / face.length, y: face.reduce((a, i) => a + p[i].y, 0) / face.length } : null, est = []; if (head && A) est.push(Math.abs(A.y - head.y) / .87); if (Hp) est.push(Math.hypot(S.x - Hp.x, S.y - Hp.y) / .3); if (head) est.push(Math.hypot(S.x - head.x, S.y - head.y) / .15); if (w) est.push(w / .25); est.sort((a, b) => a - b); const H = est[est.length >> 1]; if (!(H > 40)) return null;
    const h = head || { x: S.x, y: S.y - H * .15 }; return { head: h, cx: Hp ? (S.x + Hp.x) / 2 : S.x, top: h.y - H * .09, H, low: A ? 1.3 : K ? .76 : Hp ? .56 : .36, turn: ok(5) && ok(6) ? clamp((p[5].x - p[6].x) / Math.max(1, H * .25), -1, 1) : 1 };
  }
  screen() { const v = this.video, W = this.stage.clientWidth || 1, Hh = this.stage.clientHeight || 1, vw = v.videoWidth || W, vh = v.videoHeight || Hh, k = Math.max(W / vw, Hh / vh); return { W, H: Hh, vw, vh, k, F: Math.max(vw, vh) / 2 / TAN * k }; }
  onMotion(e) { // turn of the phone since the last look keeps the avatar glued to the person
    const r = e.rotationRate; if (!r || !this.on) return; const dt = clamp((e.interval > 1 ? e.interval / 1000 : e.interval) || .016, .004, .05), a = ((screen.orientation?.angle ?? window.orientation ?? 0) + 360) % 360, D = Math.PI / 180 * dt; let yw = (r.gamma || 0) * D, pt = (r.beta || 0) * D; if (a === 90) [yw, pt] = [pt, -yw]; else if (a === 270) [yw, pt] = [-pt, yw]; else if (a === 180) [yw, pt] = [-yw, -pt]; if (Math.abs(yw) + Math.abs(pt) < .0004) return;
    this.gyro.x += yw; this.gyro.y += pt; const F = this.screen().F * this.sign; for (const q of [this.target, this.pos]) if (q) { q.cx += yw * F; q.hx += yw * F; q.hy += pt * F; } if (this.shift) { this.shift.x += yw * F; this.shift.y += pt * F; }
  }

  /* ---- every frame ---- */
  update(dt, t) {
    const S = this.screen(), cam = this.camera, fov = 2 * Math.atan(S.H / 2 / S.F) * 180 / Math.PI; if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.position.set(0, 0, 0); cam.quaternion.identity(); cam.updateMatrixWorld(); this.fx.eye = cam.position;
    const now = performance.now(), live = this.target && now - this.target.seen < 650; this.lost = live ? 0 : this.lost + dt; const p = this.pos;
    if (p && this.target) { const q = this.target, k = 16; for (const n of ['cx', 'hx', 'hy']) p[n] = damp(p[n], q[n], k, dt); p.H = damp(p.H, q.H, 9, dt); p.low = damp(p.low, q.low, 7, dt); p.turn = damp(p.turn ?? 1, q.turn, 6, dt); }
    this.visible = !!(live && p); this.holder.visible = this.visible; const down = this.avatar.userData.P?.down || 0; this.mask.visible = this.visible && p.low < 1 && down < .3; this.onStatus(this.dark ? 'camera' : this.visible ? (this.dist < 9 ? '≈ ' + this.dist.toFixed(1) + ' m' : '') : 'search');
    if (this.visible) {
      const T = this.T, z = clamp(REAL_H * S.F / p.H, .5, 14), size = 1.42 * (this.avatar.userData.P?.size || 1), sc = REAL_H * 1.12 / 1.66; this.dist = z; const x = lerp(p.cx, p.hx, .5) / S.F * z, y = -p.hy / S.F * z; this.holder.position.set(x, y - (size - down * .52) * sc, -z); this.holder.scale.setScalar(sc); this.holder.rotation.y = Math.atan2(-x, z) + (1 - Math.abs(p.turn)) * .5;
      if (this.mask.visible) { const yc = -(p.hy + (p.low - .09) * p.H) / S.F * z, w = p.H / S.F * z * 1.6, zz = z - .75 * sc, r = zz / z; this.mask.scale.set(w * r, w * 2 * r, 1); this.mask.position.set(x * r, (yc - w) * r, -zz); } this.head = new T.Vector3(x, y, -z); this.chest = new T.Vector3(p.cx / S.F * z, -(p.hy + p.H * .2) / S.F * z, -z);
    }
    for (let i = this.queue.length - 1; i >= 0; i--) { const q = this.queue[i]; if ((q.t -= dt) <= 0) { this.queue.splice(i, 1); q.f(); } }
  }
  box(extra = 0) { const p = this.pos, S = this.screen(), m = p.H * .05 + S.W * .025 + extra * p.H; return { l: Math.min(p.cx, p.hx) - p.H * .14 - m, r: Math.max(p.cx, p.hx) + p.H * .14 + m, t: p.hy - p.H * .1 - m * .6, b: p.hy + p.H * Math.min(.9, p.low - .06) + m * .4 }; }
  aimed(extra = 0) { if (!this.visible || this.avatar.userData.motion.down) return false; const b = this.box(extra); return b.l < 0 && b.r > 0 && b.t < 0 && b.b > 0; }
  bullseye() { const p = this.pos; return this.visible && Math.hypot(p.hx, p.hy) < p.H * .085 + 6; }
  fire(type, muzzle) {
    const T = this.T, w = this.PX.BLASTERS[type], wide = { ice: .1, dragon: .12, comet: .25 }[type] || 0, hit = this.aimed(wide) && (type !== 'dragon' || this.dist < 5), z = hit ? this.dist : 7, aim = new T.Vector3(0, 0, -z); if (hit) { const c = this.bullseye() ? this.head : this.chest; aim.lerp(c, wide ? .8 : .35); } const dir = aim.clone().sub(muzzle).normalize(), head = hit && !wide && this.bullseye(), give = () => this.onHit(Math.round(w.damage * (w.pellets > 1 ? Math.max(3, w.pellets - this.dist * .6) : 1) * (head ? 1.5 : 1)), head, type);
    if (w.mode === 'orb' || w.mode === 'rocket') { const L = Math.max(.3, aim.distanceTo(muzzle)), sp = w.speed * .55, rk = w.mode === 'rocket'; this.fx.muzzle(muzzle, dir, type); const end = p => { if (rk) { this.fx.boom(p.clone(), .5); this.onBoom(); } else if (hit) this.fx.hitOrb(p.clone(), w.color); if (hit) give(); }; rk ? this.fx.rocket(muzzle, dir, sp, L, end) : this.fx.orb(muzzle, dir, sp, L, w.color, end); return; }
    const dirs = [dir]; for (let i = 1; i < w.pellets; i++) dirs.push(dir.clone().add(new T.Vector3((Math.random() - .5) * w.spread * 2, (Math.random() - .5) * w.spread * 2, 0)).normalize()); const L = aim.distanceTo(muzzle); this.fx.shoot(type, muzzle, dirs, dirs.map(d => muzzle.clone().addScaledVector(d, L)), dirs.map(() => hit)); if (hit) this.queue.push({ t: w.mode === 'shards' ? L / 78 : .02, f: give });
  }
  remoteFire(type) { // the other player's shot, coming at this phone
    const T = this.T, w = this.PX.BLASTERS[type]; if (!w) return; const from = this.visible ? this.avatar.userData.parts.gun.userData.muzzle.getWorldPosition(new T.Vector3()) : new T.Vector3((Math.random() - .5) * 5, .4, -5), to = new T.Vector3((Math.random() - .5) * .9, -.2 + (Math.random() - .5) * .5, -.35), d = to.clone().sub(from), L = d.length(); d.normalize(); if (!this.visible) return; this.fx.muzzle(from, d, type); if (w.mode === 'orb') this.fx.orb(from, d, w.speed * .5, L, w.color); else if (w.mode === 'rocket') this.fx.rocket(from, d, w.speed * .5, L, p => { this.fx.boom(p.clone(), .35); this.onBoom(); }); else this.fx.shoot(type, from, [d], [to], [false]);
  }
  koStars() { if (this.head) this.fx.stars(this.head.clone(), 1.3); }
  render() { const r = this.renderer; r.setRenderTarget(null); r.setClearColor(0x000000, 0); r.clear(); r.render(this.scene, this.camera); }
}
