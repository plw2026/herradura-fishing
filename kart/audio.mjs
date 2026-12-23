/* Kike Gold Cart — every sound is made here on the spot: motor, tyres, surprises, music and the announcer. */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hz = m => 440 * Math.pow(2, (m - 69) / 12), rand = Math.random;
const TUNE = {
  menu: { bpm: 100, ch: [[43, 59, 62, 67], [40, 55, 59, 64], [36, 55, 60, 64], [38, 54, 57, 62]], beat: 'dembow', lead: 'steel', mel: [7, , , 11, , , 14, , 12, , 11, , 7, , , , 4, , , 7, , , 11, , 9, , 7, , 4, , 2, ,], root: 67 },
  playa: { bpm: 106, ch: [[43, 59, 62, 67], [36, 55, 60, 64], [40, 55, 59, 64], [38, 54, 57, 62]], beat: 'dembow', lead: 'steel', mel: [0, , 4, 7, , 7, , 11, 12, , 11, , 7, , 4, , 5, , 5, 9, , 12, , 9, 7, , 4, , 2, , , ,], root: 67 },
  jaguar: { bpm: 124, ch: [[45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62], [40, 56, 59, 64]], beat: 'tribal', lead: 'flute', mel: [0, , , 3, 5, , 7, , , , 7, 5, 3, , 5, , 8, , 7, , 5, , 3, , 2, , , 3, , , , ,], root: 69 },
  noche: { bpm: 128, ch: [[38, 53, 57, 62], [34, 53, 58, 62], [41, 53, 57, 60], [36, 55, 60, 64]], beat: 'house', lead: 'synth', mel: [0, 7, 12, 7, 15, 12, 7, 12, 0, 7, 12, 7, 17, 15, 12, 10, 8, , 12, , 15, , 12, , 10, , 14, , 17, , 14, ,], root: 62 },
  win: { bpm: 118, ch: [[43, 59, 62, 67], [36, 55, 60, 64], [38, 54, 57, 62], [43, 59, 62, 67]], beat: 'dembow', lead: 'steel', mel: [0, , 4, , 7, , 12, , , , 11, , 12, , , , 16, , 14, , 12, , 11, , 12, , 7, , 12, , , ,], root: 67 }
};
export class Sound {
  constructor(opt) { this.o = opt; this.ctx = null; this.kind = ''; this.timer = 0; this.engines = new Map(); this.fast = 1; }
  async unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const c = this.ctx = new AC(), G = () => c.createGain(); this.master = G(); this.mus = G(); this.sfx = G(); this.motor = G(); const cp = c.createDynamicsCompressor(); cp.threshold.value = -15; cp.ratio.value = 5; cp.attack.value = .004; cp.release.value = .18; for (const g of [this.mus, this.sfx, this.motor]) g.connect(this.master); this.master.connect(cp); cp.connect(c.destination);
        const n = c.sampleRate * 2 | 0; this.noise = c.createBuffer(1, n, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = rand() * 2 - 1; const ir = c.createBuffer(2, c.sampleRate | 0, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (rand() * 2 - 1) * Math.pow(1 - i / q.length, 3); } const cv = c.createConvolver(), w = G(); w.gain.value = .16; cv.buffer = ir; this.sfx.connect(w); this.mus.connect(w); w.connect(cv); cv.connect(this.master); this.apply();
      }
      if (this.ctx.state === 'suspended') await this.ctx.resume(); if (!this.voiced && 'speechSynthesis' in window) { this.voiced = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
    } catch (e) { console.warn('Kart audio', e); }
  }
  get on() { return this.ctx && this.ctx.state === 'running' && !this.o.muted; }
  apply() { if (!this.ctx) return; const t = this.ctx.currentTime, s = (g, v) => g.gain.setTargetAtTime(v, t, .04); s(this.master, this.o.muted ? 0 : .9); s(this.mus, this.o.music ? .34 : 0); s(this.sfx, this.o.sfx ? 1 : 0); s(this.motor, this.o.sfx ? 1 : 0); }
  tone(f0, f1, d, v = .15, type = 'sine', { when = 0, a = .004, mus = false, pan = 0 } = {}) { if (!this.on) return; const c = this.ctx, t = mus ? Math.max(c.currentTime, when) : c.currentTime + when, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(Math.max(20, f0), t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); let out = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; } out.connect(mus ? this.mus : this.sfx); o.start(t); o.stop(t + d + .03); }
  hiss(f0, f1, d, v = .2, type = 'lowpass', { when = 0, a = .003, q = .8, mus = false } = {}) { if (!this.on) return; const c = this.ctx, t = mus ? Math.max(c.currentTime, when) : c.currentTime + when, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(clamp(f0, 30, 18000), t); f.frequency.exponentialRampToValueAtTime(clamp(f1, 30, 18000), t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f); f.connect(g); g.connect(mus ? this.mus : this.sfx); s.start(t, rand() * 1.4); s.stop(t + d + .03); }
  /** near: 1 for our own cart, less for one far away */
  play(n, near = 1, x = 0) {
    if (!this.on || !this.o.sfx || near < .04) return; const v = near, run = (ns, gap, d, vol, ty) => ns.forEach((m, i) => this.tone(hz(m), hz(m), d, vol * v, ty, { when: i * gap }));
    switch (n) {
      case 'tap': this.tone(620, 880, .06, .1, 'triangle'); break;
      case 'count': this.tone(440, 440, .22, .24, 'square'); this.tone(880, 880, .18, .08); break;
      case 'go': this.tone(880, 880, .6, .22, 'square'); this.tone(1319, 1319, .7, .12, 'triangle'); this.hiss(900, 6000, .5, .12, 'bandpass'); break;
      case 'coin': this.tone(988, 988, .07, .11 * v, 'square'); this.tone(1319 + x * 40, 1319 + x * 40, .28, .11 * v, 'square', { when: .07 }); break;
      case 'box': this.hiss(5000, 9000, .16, .2 * v, 'highpass'); for (let i = 0; i < 6; i++) this.tone(1200 + rand() * 1800, 900, .12, .05 * v, 'sine', { when: i * .02 }); break;
      case 'roll': this.tone(700 + x * 60, 700 + x * 60, .04, .05, 'square'); break;
      case 'item': run([72, 76, 79, 84], .05, .2, .12, 'triangle'); break;
      case 'boost': this.hiss(300, 3800, .75, .42 * v, 'bandpass', { q: .7, a: .02 }); this.tone(120, 420, .5, .22 * v, 'sawtooth'); break;
      case 'mini': this.hiss(700, 4200, .4, .3 * v, 'bandpass'); this.tone(260 + x * 90, 780 + x * 160, .28, .16 * v, 'sawtooth'); break;
      case 'spark': run([84 + x * 4, 88 + x * 4], .04, .1, .07, 'square'); break;
      case 'hop': this.tone(260, 480, .1, .1 * v, 'triangle'); break;
      case 'jump': this.tone(300, 900, .35, .14 * v, 'triangle'); break;
      case 'land': this.tone(130, 50, .18, .4 * v); this.hiss(500, 120, .14, .3 * v); break;
      case 'bump': this.tone(170, 70, .12, .34 * v, 'triangle'); this.hiss(1400, 300, .07, .22 * v); break;
      case 'wall': this.tone(120, 50, .2, .4 * v, 'triangle'); this.hiss(2400, 400, .16, .3 * v); break;
      case 'hit': this.tone(700, 110, .75, .22 * v, 'sawtooth'); this.tone(500, 90, .8, .16 * v, 'square'); this.hiss(2000, 300, .3, .3 * v); break;
      case 'splat': this.hiss(900, 200, .2, .4 * v); this.tone(420, 120, .2, .2 * v, 'triangle'); break;
      case 'ball': this.tone(1500, 500, .07, .3 * v, 'triangle'); this.hiss(4000, 1200, .05, .25 * v, 'highpass'); break;
      case 'shield': run([67, 74, 79, 86], .05, .5, .1, 'sine'); break;
      case 'block': this.tone(1800, 600, .3, .2 * v, 'triangle'); this.hiss(8000, 3000, .25, .2 * v, 'highpass'); break;
      case 'storm': this.hiss(300, 900, 1.6, .5 * v, 'bandpass', { a: .3, q: .5 }); break;
      case 'jaguar': this.tone(95, 62, .9, .34 * v, 'sawtooth', { a: .08 }); this.hiss(420, 160, .9, .5 * v, 'bandpass', { a: .06, q: 1.4 }); this.tone(190, 110, .7, .18 * v, 'square', { a: .1 }); run([79, 83, 86, 91], .06, .3, .08, 'square'); break;
      case 'tow': this.hiss(500, 2600, .5, .3 * v, 'bandpass'); break;
      case 'lap': run([79, 83, 86], .09, .25, .13, 'square'); break;
      case 'last': run([79, 79, 79, 84, 88], .11, .24, .15, 'square'); break;
      case 'win': run([67, 71, 74, 79, 74, 79, 83], .12, .32, .15, 'square'); break;
      case 'up': this.tone(520, 840, .12, .09, 'triangle'); break; case 'down': this.tone(560, 330, .14, .08, 'triangle'); break;
      case 'link': run([76, 83, 88], .08, .18, .13, 'triangle'); break; case 'emote': run([84, 88], .06, .12, .1, 'sine'); break; case 'perfect': run([72, 79, 84, 91], .05, .24, .13, 'square'); break;
    }
  }
  /** One motor per cart that is close: soft, electric, higher with speed. */
  engine(id, on, v = 0, drift = 0, vol = 1, boost = 0, off = false) {
    let e = this.engines.get(id); if (!on || !this.on) { if (e) { this.engines.delete(id); try { e.g.gain.setTargetAtTime(0, this.ctx.currentTime, .05); for (const s of e.src) s.stop(this.ctx.currentTime + .3); } catch (_) {} } return; }
    const c = this.ctx, t = c.currentTime; if (!e) { const g = c.createGain(), f = c.createBiquadFilter(), a = c.createOscillator(), b = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), n = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain(); a.type = 'sawtooth'; b.type = 'square'; l.type = 'sine'; g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 500; f.Q.value = 2; lg.gain.value = 6; l.connect(lg); lg.connect(a.frequency); a.connect(f); const bg = c.createGain(); bg.gain.value = .35; b.connect(bg); bg.connect(f); f.connect(g); n.buffer = this.noise; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 1500; nf.Q.value = 2.2; ng.gain.value = 0; n.connect(nf); nf.connect(ng); ng.connect(this.motor); g.connect(this.motor); a.start(); b.start(); l.start(); n.start(0, rand()); e = { g, f, a, b, l, nf, ng, src: [a, b, l, n] }; this.engines.set(id, e); }
    const k = Math.abs(v) / 25, F = 58 + k * 118 + boost * 26, s = (p, x, q = .05) => p.setTargetAtTime(x, t, q); s(e.a.frequency, F); s(e.b.frequency, F * 1.503); s(e.l.frequency, 14 + k * 22); s(e.f.frequency, 380 + k * 1500 + boost * 900); s(e.g.gain, (.035 + k * .05) * vol, .08); s(e.nf.frequency, off ? 700 : 1350 + drift * 500, .1); s(e.ng.gain, (drift ? .085 : off ? .06 * k : .012 * k) * vol, .06);
  }
  quiet() { for (const id of [...this.engines.keys()]) this.engine(id, false); }
  music(kind) {
    if (!this.ctx || !this.o.music || this.o.muted) { this.stop(); return; } if (this.kind === kind && this.timer) return; this.stop(); this.kind = kind; const M = TUNE[kind] || TUNE.menu; let n = 0, at = this.ctx.currentTime + .08;
    const tick = () => {
      if (!this.ctx || this.ctx.state !== 'running') return; const now = this.ctx.currentTime, st = 60 / (M.bpm * this.fast) / 4; if (at < now - .3) at = now + .05;
      while (at < now + .3) {
        const s = n % 16, bar = n >> 4, c = M.ch[bar % 4], o = { when: at, mus: true }, sec = (bar >> 3) % 3, full = kind !== 'menu' || sec > 0, kick = () => { this.tone(150, 42, .2, .55, 'sine', o); }, snare = v => { this.hiss(2400, 1300, .12, .26 * v, 'bandpass', o); this.tone(230, 150, .08, .16 * v, 'triangle', o); }, hat = v => this.hiss(9500, 8000, .035, v, 'highpass', o);
        if (M.beat === 'dembow') { if (s % 4 === 0) kick(); if (full && (s === 3 || s === 6 || s === 11 || s === 14)) snare(s % 8 === 6 ? 1 : .75); if (s % 2 === 0) hat(.05); if (full && s % 4 === 2) this.hiss(5200, 6400, .06, .06, 'bandpass', { ...o, q: 3 }); }
        else if (M.beat === 'tribal') { if (s === 0 || s === 6 || s === 10) this.tone(120, 48, .28, .6, 'sine', o); if ([2, 3, 7, 12, 13, 15].includes(s)) this.tone([220, 260, 180][n % 3], 110, .14, .26, 'sine', o); if (s % 8 === 4) snare(.7); if (s % 2) hat(.045); }
        else { if (s % 4 === 0) kick(); if (s % 8 === 4) snare(.9); if (s % 4 === 2) hat(.1); hat(.025); }
        const bass = M.beat === 'dembow' ? [0, 3, 6, 8, 11, 14].includes(s) : M.beat === 'tribal' ? s % 2 === 0 && s % 8 !== 2 : s % 4 !== 0; if (bass) this.tone(hz(c[0]), hz(c[0]), st * 1.7, M.beat === 'house' ? .2 : .3, M.beat === 'house' ? 'sawtooth' : 'triangle', o);
        if (s === 0 || (M.beat === 'dembow' && (s === 6 || s === 12)) || M.beat === 'house' && s % 4 === 2) for (const m of c.slice(1)) this.tone(hz(m), hz(m), s === 0 && M.beat !== 'house' ? st * 6 : st * 2, .032, 'sawtooth', { ...o, a: .012 });
        const m = M.mel[n % 32]; if (m !== undefined && (kind === 'menu' ? sec !== 0 : sec !== 2 || bar % 2)) { const f = hz(M.root + m + (sec === 1 && bar % 4 > 1 ? 12 : 0)); if (M.lead === 'steel') { this.tone(f, f, .34, .09, 'sine', o); this.tone(f * 2.01, f * 2, .18, .045, 'sine', o); this.tone(f * 3.98, f * 3.98, .07, .02, 'sine', o); } else if (M.lead === 'flute') { this.tone(f, f, st * 2.6, .075, 'triangle', { ...o, a: .03 }); this.hiss(f * 2, f * 2, st * 2, .02, 'bandpass', { ...o, q: 8 }); } else { this.tone(f, f, st * 1.4, .05, 'sawtooth', o); this.tone(f * 1.005, f * 1.005, st * 1.4, .035, 'square', o); } }
        at += st; n++;
      }
    };
    tick(); this.timer = setInterval(tick, 90);
  }
  stop() { clearInterval(this.timer); this.timer = 0; this.kind = ''; }
  sleep() { this.stop(); this.quiet(); try { speechSynthesis?.cancel?.(); } catch (_) {} if (this.ctx?.state === 'running') this.ctx.suspend().catch(() => {}); }
  say(text, urgent = true, es = true) { if (this.o.muted || !this.o.voice || !('speechSynthesis' in window)) return; try { if (speechSynthesis.speaking || speechSynthesis.pending) { if (!urgent) return; speechSynthesis.cancel(); } const u = new SpeechSynthesisUtterance(text), all = speechSynthesis.getVoices?.() || []; let v = null; for (const w of es ? ['es-cr', 'es-mx', 'es-us', 'es-419', 'es'] : ['en-us', 'en']) { const l = all.filter(q => q.lang.replace('_', '-').toLowerCase().startsWith(w)); if (l.length) { v = l.find(q => /paulina|m[oó]nica|google|natural|enhanced|premium/i.test(q.name)) || l[0]; break; } } u.lang = v?.lang || (es ? 'es-MX' : 'en-US'); if (v) u.voice = v; u.rate = 1.1; u.pitch = 1.1; const duck = k => { if (this.ctx) this.mus.gain.setTargetAtTime(this.o.music ? .34 * k : 0, this.ctx.currentTime, .08); }; duck(.35); u.onend = u.onerror = () => duck(1); speechSynthesis.speak(u); } catch (_) {} }
}
