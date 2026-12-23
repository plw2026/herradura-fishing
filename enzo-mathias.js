/* Enzo vs Mathias — blaster battle. Cartoon World (3D) and Real World (camera), one phone against another or practice. Load before app.js. */
(() => {
  'use strict';
  if (window.__enzoMathiasArena) return;
  window.__enzoMathiasArena = true;

  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rand = Math.random;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const touch = matchMedia('(pointer:coarse)').matches || innerWidth < 760, reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const NAMES = ['Enzo', 'Mathias'], other = n => n === 'Enzo' ? 'Mathias' : 'Enzo';
  const STORE = 'kike.enzoMathias.stats.v2', SETTINGS = 'kike.enzoMathias.settings.v1';
  const load = (k, d) => { try { return Object.assign(d, JSON.parse(localStorage.getItem(k)) || {}); } catch (_) { return d; } };
  let stats = load(STORE, {matches:0,wins:0,kos:0,stars:0,best:0,bestStreak:0,history:[]}); if (!Array.isArray(stats.history)) stats.history = [];
  let options = load(SETTINGS, {quality:touch?'Medium':'High',fpsLimit:60,sensitivity:0.7,volume:0.8,music:0.4,vibration:true,musicEnabled:true,voiceEnabled:true,effectsEnabled:true,muted:false,autoFire:false,assist:true,lang:'es',me:'Enzo',weapon:'plasma',field:'cartoon',level:'Easy'});
  options.fpsLimit = Number(options.fpsLimit) === 30 ? 30 : 60; if (!NAMES.includes(options.me)) options.me = 'Enzo';
  const isSpanish = () => options.lang !== 'en', tr = (en, es) => isSpanish() ? es : en, pick = a => a[isSpanish() ? 1 : 0];
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(stats)); localStorage.setItem(SETTINGS, JSON.stringify(options)); } catch (_) {} };
  const safeNumber = (value, fallback, min = -Infinity, max = Infinity) => { const n = Number(value); return Number.isFinite(n) ? clamp(n, min, max) : fallback; };
  const LEVELS = {
    Easy:{name:['Easy','Fácil'],reaction:.9,spread:.12,cooldown:1.25,speed:2.9,damage:.45},
    Medium:{name:['Medium','Medio'],reaction:.5,spread:.055,cooldown:.7,speed:3.8,damage:.7},
    Hard:{name:['Hard','Difícil'],reaction:.22,spread:.024,cooldown:.36,speed:4.8,damage:.95}
  };
  const MATCH = 180, DOWN = 3.6, GUARD = 2.8, EYE = 1.46, KO_POINTS = 100, STAR_POINTS = 50, LOBBY_WAIT = 15;
  const FACE = n => 'art/' + n.toLowerCase() + '.webp?v=1', PIC = k => 'art/b-' + k + '.webp?v=1';
  const ICON = {
    back:'<path d="M15 5l-7 7 7 7"/>', gear:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
    cup:'<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3M12 14v3M8.5 20h7M10 17h4"/>', zap:'<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>', pause:'<path d="M9 5.5v13M15 5.5v13"/>',
    sound:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>', mute:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>', up:'<path d="M12 19V5M6 11l6-6 6 6"/>',
    check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>', zoom:'<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M10.5 8v5M8 10.5h5"/>', cam:'<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    isle:'<path d="M3 19c3-1.6 6-1.6 9 0s6 1.6 9 0M12 17c0-4 .5-7 2-10M14 7c-2-2-5-2-7 0M14 7c1-2.500 4-3 6-1.500M14 7c-1.500 1-2.500 3-2 5M14 7c2 .5 3.500 2 3.500 4"/>', crown:'<path d="M4 17.500L3 7.500l5 4 4-6.500 4 6.500 5-4-1 10z"/>', bot:'<rect x="5" y="8" width="14" height="10" rx="3"/><path d="M12 4.500V8M9.500 12.500v1M14.500 12.500v1M3 12v3M21 12v3"/>'
  }, ico = n => '<svg class="em-i" viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + '</svg>';

  let THREE, PX, weapons = {}, weaponKeys = [], post = null, sun = null, dynRes = 1, dynHold = 0, vmScale = {value:1}, renderer, scene, camera, world, fighterRig, trophy, menuActors = [], fx = null, items = [], shots3 = [];
  let enginePromise = null, state = 'boot', paused = false, active = false, lastTime = 0, elapsed = 0, mode = 'ai', field = options.field === 'real' ? 'real' : 'cartoon', real = null;
  let colliders = [], hitMeshes = [], doors = [], particles = [], waypoints = [], waterSurfaces = [];
  let player = null, opponent = null, previewActor = null, match = null, me = options.me;
  let waiting = false; const frozen = () => waiting || !!countdownStart;
  let countdownStart = 0, countdownLast = 4, cinematicStart = 0, firing = false, aiming = false, reloadEnd = 0, lastShot = -9;
  let yaw = 0, pitch = 0, recoil = 0, bob = 0, netClock = 0, keys = {}, joy = {x:0,y:0}, raycaster, tmpV, tmpV2, hadPointerLock = false;
  let fpsSample = 0, fpsFrames = 0, fpsStarted = performance.now(), lastRenderTime = 0, toastTimer = 0, hitRun = 0, hitRunAt = 0, hitFromTimer = 0;
  // camera of each phone: 0 off, 1 ready, 2 starting, 3 not allowed, 4 failed
  const VERSION = +(document.querySelector('script[src*="enzo-mathias.js"]')?.src.match(/v=(\d+)/)?.[1] || 0);
  let duelRun = 0, camRun = 0, helloOut = 0, helloIn = 0, fieldRev = 0, lobbyLeft = 15, peerReady = false, peerName = '', peerAt = '', peerSince = 0, netNote = '', syncTimer = 0, loadingId = '', waitSince = 0, searchAt = 0, lastResult = null, camPrev = null, lobbyHtml = '';
  let link = null, remotePeer = null, isHost = false, matchId = '', connection = 'offline', lobbyAt = 0, lobbyTimer = 0, startAsked = false, peerWeapon = 'plasma', peerCam = 0, myCam = 0, localLoaded = false, peerLoaded = false, lostTimer = 0, rematchMine = false, rematchPeer = false, endTimer = 0, peerFinal = null;

  const section = document.createElement('section'); section.className = 'view'; section.id = 'v-arena'; section.setAttribute('aria-label', 'Enzo vs Mathias');
  section.innerHTML = `<div class="em-shell"><video id="em-video" playsinline muted autoplay hidden></video><div class="em-stage" id="em-stage"></div><div class="em-shade" id="em-shade"></div>
    <button class="em-round" id="em-exit" data-action="back" aria-label="Back">${ico('back')}</button><button class="em-round" id="em-mute" data-action="mute" aria-label="Sound">${ico(options.muted ? 'mute' : 'sound')}</button><div id="em-net" hidden></div>
    <div id="em-load"><i></i><span></span></div>
    <div class="em-screen" id="em-menu" hidden></div><div class="em-screen" id="em-panel" hidden><div class="em-card" id="em-panel-body"></div></div>
    <div id="em-hurt"></div><div id="em-frost"></div><div id="em-burn"></div><div id="em-scope" hidden><i></i><i></i></div>
    <div id="em-hud" hidden><div class="em-top"><div class="em-side" id="em-p1"><span class="em-pf"><img alt="">${ico('crown')}<s>0</s></span><div><b>0</b><i><u></u></i></div></div><div id="em-timer">3:00</div><div class="em-side r" id="em-p2"><span class="em-pf"><img alt="">${ico('crown')}<s>0</s></span><div><b>0</b><i><u></u></i></div></div></div><div id="em-feed"></div><div id="em-buffs"></div><canvas id="em-radar" width="260" height="260" aria-hidden="true"></canvas><div id="em-cross"><i></i><i></i><i></i><i></i><u></u></div><div id="em-from"></div><div id="em-pops"></div><div id="em-shout" role="status" hidden></div><div id="em-ammo"><span></span><small></small></div><div id="em-hint" hidden></div><div id="em-find" hidden></div></div>
    <button class="em-round" id="em-pausebtn" data-action="pause" aria-label="Pause" hidden>${ico('pause')}</button>
    <div id="em-touch" hidden><div id="em-look"></div><div id="em-move"></div><div id="em-stick"><div id="em-knob"></div></div><div class="em-pad"><button class="jump" data-hold="jump" aria-label="Jump">${ico('up')}</button><button class="zoom" data-hold="aim" aria-label="Zoom">${ico('zoom')}</button><button class="fire" data-hold="fire" aria-label="Fire"><svg viewBox="0 0 104 104"><circle class="bg" cx="52" cy="52" r="46"/><circle class="fg" cx="52" cy="52" r="46"/></svg><span>${ico('zap')}</span></button></div></div>
    <div id="em-belt" hidden></div><div id="em-count" hidden></div><div id="em-title" hidden></div><div id="em-result" hidden></div>
    <div class="em-pause" id="em-pause" hidden></div><div id="em-toast" role="status" aria-live="polite" hidden></div>
    <div id="em-error" hidden><div><h2></h2><p id="em-error-text"></p><button class="em-big go" data-action="retry"></button></div></div></div>`;
  const main = $('main') || $('#app'), walkieView = $('#v-walkie'); if (walkieView) walkieView.before(section); else main.appendChild(section);
  const nav = $('#mainNav');
  if (nav && !nav.querySelector('[data-v="arena"]')) { const b = document.createElement('button'); b.dataset.v = 'arena'; b.setAttribute('aria-label', 'Arena'); b.setAttribute('aria-selected', 'false'); b.textContent = 'Arena'; const w = nav.querySelector('[data-v="walkie"]'); if (w) w.before(b); else nav.appendChild(b); b.addEventListener('click', () => activateArena(), true); }
  const E = id => section.querySelector('#em-' + id), stage = E('stage'), menu = E('menu'), panel = E('panel'), panelBody = E('panel-body'), hud = E('hud'), pauseEl = E('pause'), touchEl = E('touch'), belt = E('belt');
  const show = (el, v) => { if (el.hidden === !!v) el.hidden = !v; };
  function toast(m, ms = 2300) { const e = E('toast'); e.textContent = m; e.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => e.hidden = true, ms); }
  function setNet(text, kind = '') { const e = E('net'); e.hidden = !text; e.textContent = text || ''; e.className = kind; }
  function vibrate(p) { if (options.vibration && navigator.vibrate) try { navigator.vibrate(p); } catch (_) {} }
  function pop(text, gold = false) { const h = E('pops'), b = document.createElement('b'); b.textContent = text; if (gold) b.className = 'gold'; b.style.setProperty('--x', ((rand() - .5) * 110).toFixed(0) + 'px'); h.append(b); setTimeout(() => b.remove(), 960); while (h.children.length > 7) h.firstChild.remove(); }
  /** Banner for every KO: who got whom, and for how many points. */
  function feed(win, lose, text) { const h = E('feed'), d = document.createElement('div'); d.className = win; d.innerHTML = '<img src="' + FACE(win) + '" alt="">' + ico('zap') + '<img class="x" src="' + FACE(lose) + '" alt=""><b>' + esc(text) + '</b>'; h.append(d); while (h.children.length > 2) h.firstChild.remove(); setTimeout(() => d.classList.add('out'), 2600); setTimeout(() => d.remove(), 3000); }
  let shoutTimer = 0;
  function shout(text, sub = '', ms = 1300) { const e = E('shout'); clearTimeout(shoutTimer); if (!text) { e.hidden = true; return; } e.innerHTML = esc(text) + (sub ? '<small>' + esc(sub) + '</small>' : ''); e.hidden = false; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); if (ms) shoutTimer = setTimeout(() => e.hidden = true, ms); }
  function screen3(view) { // which layers belong to each moment
    const play = view === 'play', flat = view === 'menu' || view === 'panel'; show(menu, view === 'menu'); show(panel, view === 'panel'); show(hud, play); show(touchEl, play && touch); show(belt, play); show(E('pausebtn'), play); show(E('exit'), flat); show(E('mute'), !play); show(E('shade'), flat); show(E('result'), false); show(E('title'), view === 'end'); show(pauseEl, false); show(E('scope'), false); show(E('load'), false); show(E('find'), false);
    if (!play) { for (const n of ['frost', 'burn', 'hurt']) E(n).style.opacity = 0; E('count').hidden = true; }
  }
  /* ---------- sound: everything is synthesised ---------- */
  class AudioEngine {
    constructor() { this.ctx = null; this.timer = 0; this.kind = ''; this.failures = 0; }
    fail(e) { if (!this.failures++) console.warn('Arena audio unavailable; the game continues.', e); }
    async unlock() {
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; const c = this.ctx = new AC(), G = () => c.createGain();
          this.master = G(); this.mus = G(); this.sfx = G(); this.wet = G(); const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = .003; comp.release.value = .16;
          this.mus.connect(this.master); this.sfx.connect(this.master); this.master.connect(comp); comp.connect(c.destination);
          const n = c.sampleRate * 2 | 0; this.noise = c.createBuffer(1, n, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = rand() * 2 - 1;
          const ir = c.createBuffer(2, c.sampleRate * 1.1 | 0, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (rand() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); }
          const cv = c.createConvolver(); cv.buffer = ir; this.wet.gain.value = .2; this.sfx.connect(this.wet); this.wet.connect(cv); cv.connect(this.master); this.apply();
        }
        if (this.ctx.state === 'suspended') await this.ctx.resume(); return true;
      } catch (e) { this.fail(e); return false; }
    }
    apply() { if (!this.ctx) return; const t = this.ctx.currentTime; this.master.gain.setTargetAtTime(options.muted ? 0 : safeNumber(options.volume, .8, 0, 1), t, .02); this.mus.gain.setTargetAtTime(options.musicEnabled ? safeNumber(options.music, .4, 0, 1) : 0, t, .05); this.sfx.gain.setTargetAtTime(options.effectsEnabled ? 1 : 0, t, .02); }
    out(pos, to) { const c = this.ctx, g = c.createGain(); g.gain.value = 0; if (pos && [pos.x, pos.y, pos.z].every(Number.isFinite)) { const p = c.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 5; p.rolloffFactor = .9; p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; g.connect(p); p.connect(to); } else g.connect(to); return g; }
    tone(f0, f1, dur, vol = .15, type = 'sine', { when = 0, pos = null, a = .003, mus = false } = {}) { if (!this.ctx || !this.noise) return; try { const c = this.ctx, t = mus ? Math.max(c.currentTime, when) : c.currentTime + when, o = c.createOscillator(), g = this.out(pos, mus ? this.mus : this.sfx); o.type = type; o.frequency.setValueAtTime(Math.max(20, f0), t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); o.start(t); o.stop(t + dur + .03); } catch (e) { this.fail(e); } }
    hiss(f0, f1, dur, vol = .2, type = 'lowpass', { when = 0, pos = null, q = .8, a = .002, mus = false } = {}) { if (!this.ctx || !this.noise) return; try { const c = this.ctx, t = mus ? Math.max(c.currentTime, when) : c.currentTime + when, s = c.createBufferSource(), f = c.createBiquadFilter(), g = this.out(pos, mus ? this.mus : this.sfx); s.buffer = this.noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(clamp(f0, 30, 18000), t); f.frequency.exponentialRampToValueAtTime(clamp(f1, 30, 18000), t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); s.start(t, rand() * 1.2); s.stop(t + dur + .03); } catch (e) { this.fail(e); } }
    play(name, pos = null, v = '') {
      if (options.muted || !options.effectsEnabled || !this.ctx || this.ctx.state !== 'running') return; const o = { pos }, k = 1 + (rand() - .5) * .08;
      const run = (notes, gap, dur, vol, type) => notes.forEach((f, i) => this.tone(f, f, dur, vol, type, { when: i * gap }));
      switch (name) {
        case 'shot': switch (v) {
          case 'spark': this.hiss(6000, 2600, .06, .34, 'highpass', o); this.tone(2300 * k, 190, .14, .2, 'sawtooth', o); this.tone(120, 60, .1, .2, 'square', o); for (let i = 0; i < 4; i++) this.hiss(7000, 5000, .015, .16, 'highpass', { ...o, when: .04 + rand() * .12 }); break;
          case 'plasma': this.tone(980 * k, 170, .13, .24, 'triangle', o); this.tone(1960 * k, 340, .07, .1, 'sine', o); this.hiss(3200, 700, .05, .12, 'bandpass', o); break;
          case 'dragon': this.hiss(520 * k, 900, .17, .34, 'lowpass', { ...o, a: .02 }); this.hiss(1900, 900, .1, .08, 'bandpass', o); this.tone(74 * k, 60, .15, .16, 'sawtooth', { ...o, a: .02 }); break;
          case 'ice': this.tone(150, 48, .2, .4, 'sine', o); this.hiss(9000, 3500, .22, .24, 'highpass', o); [2093, 2794, 3729, 4699].forEach((f, i) => this.tone(f * k, f * .98, .3 - i * .04, .055, 'sine', { ...o, when: i * .012 })); break;
          case 'nova': this.tone(180, 1500, .07, .2, 'sawtooth', o); this.tone(230, 34, .7, .5, 'sine', { ...o, when: .05 }); this.hiss(5200, 160, .55, .36, 'lowpass', { ...o, when: .05 }); this.tone(1100, 3200, .4, .06, 'sine', { ...o, when: .06 }); this.tone(1660, 830, .5, .06, 'triangle', { ...o, when: .1 }); break;
          case 'comet': this.tone(190, 46, .28, .42, 'sine', o); this.hiss(380, 2100, .42, .32, 'bandpass', { ...o, a: .03, q: 1.4 }); this.hiss(900, 300, .12, .25, 'lowpass', o); break;
        } break;
        case 'boom': this.tone(95, 26, .9, .62, 'sine', o); this.hiss(1500, 70, 1.1, .6, 'lowpass', o); this.hiss(4200, 500, .25, .24, 'bandpass', o); for (let i = 0; i < 6; i++) this.tone(1200 + rand() * 1800, 900, .18, .045, 'sine', { ...o, when: .18 + i * .06 }); break;
        case 'hit': { const s = Math.pow(1.122, Math.min(9, hitRun)); this.tone(720 * s, 900 * s, .07, .16, 'square'); this.tone(1440 * s, 1440, .1, .08, 'sine'); break; }
        case 'head': run([1047, 1319, 1568], .045, .16, .13, 'triangle'); break;
        case 'ko': run([523, 659, 784, 1047, 1319], .06, .24, .14, 'square'); run([1047, 1319, 1568, 2093, 2637], .06, .2, .06, 'sine'); break;
        case 'hurt': this.tone(210, 90, .16, .3, 'triangle'); this.hiss(900, 200, .1, .2); break;
        case 'down': run([523, 440, 349, 262], .13, .2, .16, 'triangle'); break;
        case 'star': run([1319, 1760, 2093], .06, .16, .12, 'sine'); break;
        case 'power': this.tone(262, 1047, .35, .16, 'sawtooth'); run([784, 988, 1319], .09, .22, .1, 'triangle'); break;
        case 'charge': for (let i = 0; i < 6; i++) this.tone(260 + i * 70, 300 + i * 80, .07, .06, 'square', { when: i * safeNumber(+v, 1, .3, 3) / 6.5 }); break;
        case 'ready': this.tone(880, 1320, .12, .12, 'triangle'); break;
        case 'step': this.hiss(420, 160, .06, .07, 'lowpass', o); break;
        case 'jump': this.tone(300, 620, .14, .1, 'triangle'); break;
        case 'door': this.hiss(700, 240, .22, .1, 'bandpass', o); break;
        case 'glass': for (let i = 0; i < 7; i++) this.tone(1300 + rand() * 2600, 900, .14 + rand() * .2, .05, 'sine', { ...o, when: i * .018 }); this.hiss(9000, 5000, .2, .14, 'highpass', o); break;
        case 'count': this.tone(523, 523, .16, .2, 'square'); this.tone(1047, 1047, .12, .08, 'sine'); break;
        case 'go': this.tone(1047, 1047, .45, .2, 'square'); this.tone(1568, 1568, .5, .1, 'triangle', { when: .03 }); break;
        case 'win': run([392, 523, 659, 784, 659, 784, 1047], .13, .3, .14, 'square'); run([196, 262, 330, 392, 330, 392, 523], .13, .3, .12, 'triangle'); break;
        case 'tap': this.tone(660, 880, .06, .1, 'triangle'); break;
        case 'link': run([659, 988, 1319], .08, .18, .13, 'triangle'); break;
      }
    }
    /* small step sequencer: drums, bass, chords and a bright lead */
    music(kind) {
      if (!this.ctx || !options.musicEnabled || options.muted) { this.stop(); return; } if (this.kind === kind && this.timer) return; this.stop(); this.kind = kind;
      const fight = kind === 'battle', bpm = fight ? 138 : kind === 'win' ? 126 : 104, st = 60 / bpm / 4, hz = m => 440 * Math.pow(2, (m - 69) / 12);
      const CH = fight ? [[45, 57, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]] : [[48, 60, 64, 67], [45, 57, 60, 64], [41, 53, 57, 60], [43, 55, 59, 62]], lead = fight ? [0, 2, 1, 2, 3, 2, 1, 2, 0, 2, 3, 2, 1, 3, 2, 1] : [0, , 2, , 3, , 2, , 1, , 2, , 3, , ,]; let n = 0, at = this.ctx.currentTime + .08;
      const tick = () => {
        if (!this.ctx) return; const now = this.ctx.currentTime; if (at < now - .3) at = now + .05;
        while (at < now + .28) {
          const s = n % 16, c = CH[(n >> 4) % 4], full = kind !== 'menu' || (n >> 6) % 2, o = { when: at, mus: true }, up = s % 8 === 6 ? 12 : 0;
          if (fight ? s % 4 === 0 : full && s % 8 === 0) this.tone(150, 44, .16, .5, 'sine', o);
          if (kind !== 'menu' && s % 8 === 4) { this.hiss(2600, 1400, .13, .24, 'bandpass', o); this.tone(210, 140, .08, .14, 'triangle', o); }
          if (s % 2 === 0) this.hiss(9000, 8000, s % 4 === 2 ? .07 : .03, .07, 'highpass', o);
          if (fight ? s % 2 === 0 : s % 8 === 0 || up) this.tone(hz(c[0] - 12 + up), hz(c[0] - 12 + up), fight ? .13 : .34, .24, 'triangle', o);
          if (s === 0) c.slice(1).forEach(m => this.tone(hz(m), hz(m), st * 14, .035, 'sawtooth', { ...o, a: .06 }));
          const l = lead[s]; if (l !== undefined && (!fight || (n >> 5) % 4 !== 3)) this.tone(hz(c[l] + 12), hz(c[l] + 12), .16, .055, fight ? 'square' : 'triangle', o);
          at += st; n++;
        }
      };
      tick(); this.timer = setInterval(tick, 90);
    }
    stop() { clearInterval(this.timer); this.timer = 0; this.kind = ''; }
    hidden() { this.stop(); try { speechSynthesis?.cancel?.(); } catch (_) {} if (this.ctx?.state === 'running') this.ctx.suspend().catch(() => {}); }
    listen() { const L = this.ctx?.listener; if (!L || !camera) return; const p = camera.position, f = camera.getWorldDirection(tmpV); try { if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, 0, 1, 0); } } catch (_) {} }
    /** Phones only let a page talk after a tap, so the first tap opens the voice silently. */
    openVoice() { if (this.voiced || !('speechSynthesis' in window)) return; this.voiced = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (_) {} }
    voice() { const all = speechSynthesis.getVoices?.() || [], want = isSpanish() ? ['es-cr', 'es-mx', 'es-us', 'es-419', 'es'] : ['en-us', 'en']; for (const w of want) { const v = all.filter(q => q.lang.replace('_', '-').toLowerCase().startsWith(w)); if (v.length) return v.find(q => /paulina|m[oó]nica|google|natural|enhanced|premium/i.test(q.name)) || v[0]; } return null; }
    /** Announcer. Urgent lines cut the current one; the others wait their turn or are skipped. */
    say(text, urgent = true) { if (options.muted || !options.voiceEnabled || !('speechSynthesis' in window)) return; try { if (speechSynthesis.speaking || speechSynthesis.pending) { if (!urgent) return; speechSynthesis.cancel(); } const u = new SpeechSynthesisUtterance(text), v = this.voice(); u.lang = v?.lang || (isSpanish() ? 'es-MX' : 'en-US'); if (v) u.voice = v; u.rate = 1.08; u.pitch = 1.1; u.volume = 1; const duck = k => { if (this.ctx) this.mus.gain.setTargetAtTime(options.musicEnabled ? safeNumber(options.music, .4, 0, 1) * k : 0, this.ctx.currentTime, .08); }; duck(.3); u.onend = u.onerror = () => duck(1); speechSynthesis.speak(u); } catch (_) {} }
  }
  const audio = new AudioEngine();

  /* ---------- engine ---------- */
  async function ensureEngine(force = false) {
    if (renderer && !force) { active = true; return true; } if (enginePromise && !force) return enginePromise; E('error').hidden = true;
    if (state === 'boot') { E('load').hidden = false; $('span', E('load')).textContent = tr('Loading…', 'Cargando…'); }
    enginePromise = (async () => {
      try {
        if (!PX) { const kit = await import('./arena-premium.mjs?v=3'); await kit.loadFighter(); THREE = kit.THREE; PX = kit; weapons = kit.BLASTERS; weaponKeys = kit.BLASTER_KEYS; if (!weapons[options.weapon]) options.weapon = 'plasma'; buildBelt(); }
        if (!renderer) {
          renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'high-performance'}); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; post = new PX.Post(renderer); post.bloom = .24;
          stage.appendChild(renderer.domElement); raycaster = new THREE.Raycaster(); tmpV = new THREE.Vector3(); tmpV2 = new THREE.Vector3(); bindCanvas(); applyQuality(); renderer.setAnimationLoop(loop);
        }
        active = true; E('load').hidden = true; if (state === 'boot' || state === 'menu') buildMenuWorld(); resize(); requestAnimationFrame(resize); return true;
      } catch (e) {
        console.error('Arena engine', e); E('load').hidden = true; const x = E('error'); $('h2', x).textContent = tr('The game could not load', 'No se pudo cargar el juego'); E('error-text').textContent = tr('Check the internet connection and try again.', 'Revisa la conexión a internet e intenta de nuevo.'); $('button', x).textContent = tr('Try again', 'Intentar de nuevo'); x.hidden = false; return false;
      }
    })();
    try { return await enginePromise; } finally { enginePromise = null; }
  }
  function activateArena() { active = true; document.body.classList.add('arena-open'); $$('audio,video').filter(e => !section.contains(e)).forEach(e => { try { e.pause(); } catch (_) {} }); dispatchEvent(new CustomEvent('kike:arena', {detail:{active:true}})); audio.unlock().then(() => audio.music(state === 'game' ? 'battle' : 'menu')).catch(() => {}); ensureEngine().then(() => { requestAnimationFrame(resize); try { if (sessionStorage.kwArenaGo && active && state === 'menu') { delete sessionStorage.kwArenaGo; duel(); } } catch (_) {} }); requestAnimationFrame(resize); }
  function applyQuality(){if(!renderer)return;const q=options.quality,mobileCap=touch?1.4:2,cap=Math.min({Low:1,Medium:1.25,High:1.65,Ultra:2}[q]||1.25,mobileCap);renderer.setPixelRatio(Math.min(devicePixelRatio||1,cap)*dynRes);renderer.shadowMap.enabled=q!=='Low';renderer.shadowMap.type=q==='Ultra'?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;if(scene)scene.traverse(o=>{if(o.isDirectionalLight&&o.shadow){const size={Low:512,Medium:1024,High:1536,Ultra:2048}[q]||1024;o.shadow.mapSize.set(size,size);if(o.shadow.map){o.shadow.map.dispose();o.shadow.map=null;}}if(o.material?.map)o.material.map.anisotropy=Math.min(q==='Low'?2:touch?4:8,renderer.capabilities.getMaxAnisotropy());});resize();}
  function resize(){if(!renderer||!camera)return;const w=stage.clientWidth||1,h=stage.clientHeight||1;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
  function disposeScene(){if(!scene)return;scene.traverse(o=>{if(o.geometry&&!o.geometry.userData.persistent)o.geometry.dispose();if(o.isSkinnedMesh)o.skeleton.dispose();if(o.isInstancedMesh)o.dispose();if(o.shadow?.map){o.shadow.map.dispose();o.shadow.map=null;}if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{for(const k of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap'])if(m[k]&&!m[k].userData.persistent)m[k].dispose();m.dispose();});}});scene.clear();}
  function proceduralMaterial(kind,color,rough=.85,metal=0){return PX.surface(kind,color,rough,metal);}
  function adaptResolution(){if(options.quality==='Low'||document.hidden||!fpsSample)return;const goal=options.fpsLimit;if(fpsSample<goal*.72){dynHold=0;if(dynRes>.55){dynRes=Math.max(.55,dynRes-.12);applyQuality();}}else if(fpsSample>goal*.95&&dynRes<1&&++dynHold>7){dynHold=0;dynRes=Math.min(1,dynRes+.06);applyQuality();}}
  function baseScene(bg=0x071521,fog=0x0b2534,sky='studio'){disposeScene();scene=new THREE.Scene();scene.background=new THREE.Color(bg);scene.fog=new THREE.FogExp2(fog,sky==='studio'?.03:.0034);camera=new THREE.PerspectiveCamera(68,1,.04,900);scene.add(camera);world=new THREE.Group();scene.add(world);colliders=[];hitMeshes=[];doors=[];particles=[];waypoints=[];waterSurfaces=[];menuActors=[];fighterRig=null;trophy=null;previewActor=null;
    const studio=sky==='studio';scene.add(new THREE.HemisphereLight(studio?0x9fc4e8:0xa9cdf0,studio?0x0a1018:0x6b6a44,studio?.35:.85));sun=new THREE.DirectionalLight(studio?0xe6f0ff:0xffd2a0,studio?2.5:4.2);sun.position.copy(studio?new THREE.Vector3(2,6,6):PX.SUN.clone().multiplyScalar(70));sun.castShadow=true;const span=studio?6:touch?26:34;Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:1,far:160});sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;scene.add(sun,sun.target);PX.applySky(renderer,scene,sky);applyQuality();}
  function mat(color,rough=.65,metal=.05,extra={}){return new THREE.MeshStandardMaterial(Object.assign({color,roughness:rough,metalness:metal},extra));}
  function mesh(geo,material,parent=world,shadow=true){const m=new THREE.Mesh(geo,material);m.castShadow=shadow;m.receiveShadow=shadow;parent.add(m);return m;}
  function box(x,y,z,w,h,d,material,solid=true,kind='wall'){
    const m=mesh(PX.boxUV(new THREE.BoxGeometry(w,h,d),w,h,d,material.userData.tile||3),material);m.position.set(x,y+h/2,z);m.userData.kind=kind;
    if(solid){const c={box:new THREE.Box3().setFromObject(m),mesh:m,active:true,kind};colliders.push(c);m.userData.collider=c;hitMeshes.push(m);}return m;
  }
  function cylinder(x,y,z,rt,rb,h,material,parent=world,segments=12){const m=mesh(new THREE.CylinderGeometry(rt,rb,h,segments),material,parent);m.position.set(x,y+h/2,z);return m;}
  function draw3D() {
    if (!renderer || !scene || !camera) return; if (real?.on && state === 'game') { real.render(); return; }
    if (sun && state === 'game') { const f = camera.getWorldDirection(new THREE.Vector3()); f.y = 0; f.normalize(); const span = sun.shadow.camera.right, step = span * 2 / sun.shadow.mapSize.x * 8, c = camera.position.clone().addScaledVector(f, span * .55); c.set(Math.round(c.x / step) * step, 0, Math.round(c.z / step) * step); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(PX.SUN, 70); sun.target.updateMatrixWorld(); }
    PX.tick(performance.now() / 1000 % 3600, camera.getWorldPosition(new THREE.Vector3())); if (options.quality === 'Low') { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
    post.hurt = 0; post.render(scene, camera, performance.now() / 1000, options.quality === 'Medium' ? 2 : 4, state === 'game' ? 1.06 : 1.08);
  }
  const fxQ = () => ({Low:.35, Medium:.7, High:1, Ultra:1.2}[options.quality] || .7), makeFx = root => fx = new PX.Fx(root, fxQ()), drawH = () => renderer.getDrawingBufferSize(new THREE.Vector2()).y;
  function createFighter(name, weapon = 'plasma') { const g = PX.createFighter(name, PX.createGun(weapon)); g.traverse(o => { if (o.isMesh && !o.userData.hitbox) o.raycast = () => {}; }); return g; }
  function setFighterGun(g, type) { const p = g?.userData.parts; if (!p || !weapons[type] || p.gun.userData.type === type) return; g.remove(p.gun); p.gun.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); p.gun = PX.createGun(type); p.gun.traverse(o => { o.raycast = () => {}; }); g.add(p.gun); }
  const animate = (g, t) => PX.animateFighter(g, t);

  /* ---------- menu, lobby and podium scenes ---------- */
  function backdrop() {
    const bg = document.createElement('canvas'); bg.width = bg.height = 512; const k = bg.getContext('2d'); let g = k.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, '#1678e0'); g.addColorStop(.47, '#2a57b8'); g.addColorStop(.53, '#a8447c'); g.addColorStop(1, '#f06a2a'); k.fillStyle = g; k.fillRect(0, 0, 512, 512);
    k.globalAlpha = .12; k.fillStyle = '#fff'; k.translate(256, 300); for (let i = 0; i < 18; i++) { k.rotate(Math.PI / 9); k.beginPath(); k.moveTo(0, 0); k.lineTo(-46, -700); k.lineTo(46, -700); k.fill(); } k.setTransform(1, 0, 0, 1, 0, 0); k.globalAlpha = 1;
    g = k.createRadialGradient(256, 290, 20, 256, 290, 300); g.addColorStop(0, 'rgba(255,255,255,.38)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(0, 0, 512, 512); g = k.createLinearGradient(0, 330, 0, 512); g.addColorStop(0, 'rgba(8,18,50,0)'); g.addColorStop(1, 'rgba(8,18,50,.85)'); k.fillStyle = g; k.fillRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(bg); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function studio() {
    baseScene(0x16325f, 0x16325f, 'studio'); scene.background = new THREE.Color(0x1b4484); scene.fog = null; scene.environmentIntensity = .95; sun.color.set(0xfff0dc); sun.intensity = 3; sun.position.set(2.2, 5, 5); scene.children.filter(o => o.isHemisphereLight).forEach(h => { h.color.set(0xbfdcff); h.groundColor.set(0x2a4a7a); h.intensity = 1.05; });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(26, 15), new THREE.MeshBasicMaterial({map: backdrop()})); wall.position.set(0, 3.2, -7); scene.add(wall);
    const floor = mesh(new THREE.CylinderGeometry(3, 3.12, .22, 72), new THREE.MeshPhysicalMaterial({color: 0x2d5fb4, roughness: .32, clearcoat: .7, clearcoatRoughness: .25})); floor.position.y = -.11; const base = mesh(new THREE.CylinderGeometry(20, 20, .1, 48), mat(0x17366c, .6, .1)); base.position.y = -.3;
    for (const [r, c] of [[2.96, 0xffd257], [2.3, 0x7fd8ff]]) { const ring = mesh(new THREE.TorusGeometry(r, .02, 8, 120), new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(1.6)}), world, false); ring.rotation.x = Math.PI / 2; ring.position.y = .01; }
    for (const [c, x] of [[0x49b8ff, -3.6], [0xff8a4a, 3.6]]) { const l = new THREE.PointLight(c, 26, 9, 1.6); l.position.set(x, 2.4, -1.4); scene.add(l); } makeFx(world);
  }
  function buildMenuWorld() { if (!THREE) return; state = 'menu'; paused = false; real?.stop(); renderMenu(); screen3('menu'); setNet(''); studio(); const a = createFighter('Enzo', 'spark'), b = createFighter('Mathias', 'comet'); a.position.set(-.56, 0, .1); a.rotation.y = .28; b.position.set(.56, 0, -.08); b.rotation.y = -.26; for (const g of [a, b]) { g.userData.motion.aim = 0; world.add(g); } menuActors = [a, b]; frameMenu(0); audio.music('menu'); }
  const wideView = () => stage.clientWidth >= 760;
  function frameMenu(t) { const wide = wideView(), asp = camera.aspect, d = wide ? 4.6 * Math.max(1, 1.35 / asp) : 5.1 * Math.max(1, .5 / asp), o = wide ? -1.05 : 0, s = reduced ? 0 : Math.sin(t * .00022) * .3; camera.fov = wide ? 34 : 38; camera.updateProjectionMatrix(); camera.position.set(o + s, 1.2, d); camera.lookAt(o + s * .2, wide ? .85 : -.02, 0); }
  function frameSide(t) { const s = reduced ? 0 : Math.sin(t * .0003) * .22; camera.fov = 34; camera.updateProjectionMatrix(); if (wideView()) { camera.position.set(.95 + s, 1.15, 4.3 * Math.max(1, 1.3 / camera.aspect)); camera.lookAt(.95, .85, 0); } else { camera.position.set(s, 1.2, 4.4); camera.lookAt(0, -.35, 0); } }
  function buildLobby() { if (!THREE || !renderer) return; state = 'lobby'; real?.stop(); studio(); const g = createFighter(me, options.weapon); g.rotation.y = .2; g.userData.motion.aim = 0; world.add(g); previewActor = g; frameSide(0); }
  function renderMenu() {
    menu.innerHTML = '<h1 class="em-logo"><b class="e">Enzo</b><i>vs</i><b class="m">Mathias</b></h1><div class="em-menu"><button class="em-big" data-action="duel">' + ico('zap') + '<span>' + tr('Play 1 vs 1', 'Jugar 1 vs 1') + '<small>' + tr('Finds the other phone by itself', 'Encuentra solo el otro teléfono') + '</small></span></button><button class="em-big blue" data-action="practice">' + ico('bot') + '<span>' + tr('Practice', 'Practicar') + '<small>' + tr('Against the computer', 'Contra la computadora') + '</small></span></button><div class="em-trio"><button data-action="blasters">' + ico('zap') + tr('Blasters', 'Blasters') + '</button><button data-action="stats">' + ico('cup') + tr('Trophies', 'Trofeos') + '</button><button data-action="settings">' + ico('gear') + tr('Settings', 'Ajustes') + '</button></div></div>';
  }
  const openPanel = (view, html) => { const same = view === 'lobby' && panelBody.dataset.view === view && html === lobbyHtml && !panel.hidden; if (!same) { panelBody.dataset.view = view; panelBody.innerHTML = html; } lobbyHtml = view === 'lobby' ? html : ''; if (panel.hidden) screen3('panel'); };
  const bars = k => '<span class="em-bars">' + weapons[k].stats.map(v => '<i style="--v:' + v * 20 + '%;--c:' + weapons[k].css + '"></i>').join('') + '</span>';
  const gunCards = () => '<div class="em-guns">' + (weaponKeys.length ? weaponKeys.map(k => '<button class="em-pick em-gun ' + (options.weapon === k ? 'on' : '') + '" data-blaster="' + k + '"><img src="' + PIC(k) + '" alt=""><span>' + pick(weapons[k].name) + '<small>' + pick(weapons[k].tag) + '</small>' + bars(k) + '</span></button>').join('') : '<p>' + tr('Loading…', 'Cargando…') + '</p>') + '</div>';

  /* one screen for both ways to play */
  function refreshLobby() {
    if (state !== 'lobby') return; const duo = mode === 'duel', on = duo && !!remotePeer && connection === 'connected', lost = connection === 'lost', idle = duo && connection === 'idle', sc = panelBody.scrollTop, cam = field === 'real';
    const face = (n, cap) => '<div class="em-duo ' + n + '">' + (n ? '<img src="' + FACE(n) + '" alt="">' : '<span class="em-wait"><i></i><i></i><i></i></span>') + '<b>' + (n || '?') + '</b><small>' + cap + '</small></div>';
    const title = !duo ? tr('Practice', 'Practicar') : on ? tr('Connected!', '¡Conectados!') : lost ? tr('Reconnecting…', 'Reconectando…') : idle ? tr('Shall we look again?', '¿Buscamos otra vez?') : tr('Looking for the other phone…', 'Buscando el otro teléfono…');
    const MY = [tr('Off', 'Apagada'), tr('Ready', 'Lista'), tr('Turning on…', 'Encendiendo…'), tr('Not allowed', 'Sin permiso'), tr('Did not start', 'No encendió')], who = other(me);
    const tile = (n, pic, name) => '<div class="em-cam s' + n + '"><div class="pic">' + pic + '<i>' + ico(n === 1 ? 'check' : 'cam') + '</i></div><b>' + name + '</b><small>' + MY[n] + '</small></div>', cams = cam ? '<div class="em-cams' + (on ? '' : ' one') + '">' + tile(myCam, '<div id="em-camslot"></div>', tr('Your camera', 'Tu cámara')) + (on ? tile(peerCam, '<img src="' + FACE(who) + '" alt="">', tr(who + '’s camera', 'Cámara de ' + who)) : '') + '</div>' : '';
    const camBtn = '<button class="em-big go pulse" data-action="camera">' + ico('cam') + (myCam > 2 ? tr('Try the camera again', 'Intentar otra vez') : tr('Turn on the camera', 'Encender la cámara')) + '</button>' + (myCam === 3 ? '<p class="em-tip">' + (/iPhone|iPad/.test(navigator.userAgent) ? tr('Tap <b>Allow</b> when the phone asks. If it does not ask: iPhone Settings, <b>Safari</b>, <b>Camera</b>, choose <b>Allow</b>, then open the app again.', 'Toca <b>Permitir</b> cuando el teléfono pregunte. Si no pregunta: Ajustes del iPhone, <b>Safari</b>, <b>Cámara</b>, elige <b>Permitir</b> y abre la app otra vez.') : tr('Tap <b>Allow</b> when the phone asks for the camera.', 'Toca <b>Permitir</b> cuando el teléfono pida la cámara.')) + '</p>' : '');
    const busy = t => '<div class="em-busy"><span></span><p>' + t + '</p></div>', toCartoon = '<button class="em-link" data-field="cartoon">' + tr('Play in Cartoon World instead', 'Mejor jugar en Mundo Cartoon') + '</button>';
    const start = duo ? '<button class="em-big go" data-action="start"><span>' + tr('Start now', 'Empezar ya') + ' · <span id="em-left">' + LOBBY_WAIT + '</span></span></button>' : '<button class="em-big go" data-action="start">' + tr('Start', 'Empezar') + '</button>';
    const mine = cam && myCam !== 1 ? (myCam === 2 ? busy(tr('Turning on your camera. If the phone asks, tap <b>Allow</b>.', 'Encendiendo tu cámara. Si el teléfono pregunta, toca <b>Permitir</b>.')) : camBtn) : '';
    const theirs = on && cam && peerCam !== 1 ? (peerCam === 2 ? busy(tr('Waiting for the other camera. If <b>that phone</b> asks, tap <b>Allow</b>.', 'Falta la otra cámara. Si <b>ese teléfono</b> pregunta, toca <b>Permitir</b>.')) : '<p class="em-tip big">' + (peerCam === 3 ? tr('The other phone did not allow the camera. On <b>that phone</b>, tap <b>Try again</b> and then <b>Allow</b>.', 'El otro teléfono no dio permiso. En <b>ese teléfono</b> toca <b>Intentar otra vez</b> y luego <b>Permitir</b>.') : tr('Your camera is ready. Now, on the <b>other phone</b>, tap <b>Turn on the camera</b>.', 'Tu cámara está lista. Ahora, en el <b>otro teléfono</b>, toca <b>Encender la cámara</b>.')) + '</p>') : '';
    const NOTE = {old: tr('The other device has an older copy of the game. <b>On a phone:</b> close the app completely and open it again. <b>On a computer:</b> reload the page.', 'El otro aparato tiene una versión vieja del juego. <b>Si es un teléfono:</b> cierra la app por completo y ábrela otra vez. <b>Si es una computadora:</b> recarga la página.'), alone: tr('<b>This device is online and looking.</b> The other one must show this same screen. If its screen turned off, unlock it.', '<b>Este aparato ya está en línea y buscando.</b> El otro debe mostrar esta misma pantalla. Si se le apagó la pantalla, desbloquéalo.'), update: tr('This phone has an older copy of the game. Close the app completely and open it again.', 'Este teléfono tiene una versión vieja del juego. Cierra la app por completo y ábrela otra vez.'), offline: tr('There is no internet on this phone.', 'Este teléfono no tiene internet.')};
    const go = !duo ? mine || start : on ? mine || (theirs ? theirs + toCartoon : peerReady ? start : busy(tr('The other phone is loading the game…', 'El otro teléfono está cargando el juego…'))) : idle ? '<button class="em-big go" data-action="duel">' + tr('Look again', 'Buscar otra vez') + '</button>' : '<p class="em-tip">' + tr('On the other phone, open <b>Games</b>, <b>Enzo vs Mathias</b> and tap <b>Play 1 vs 1</b>. They connect by themselves.', 'En el otro teléfono abre <b>Juegos</b>, <b>Enzo vs Mathias</b> y toca <b>Jugar 1 vs 1</b>. Se conectan solos.') + '</p>';
    const note = duo && !on && NOTE[netNote] ? '<p class="em-tip ' + (netNote === 'alone' ? 'ok' : 'warn') + '">' + NOTE[netNote] + '</p>' : '', another = on ? '<button class="em-link" data-action="skip">' + tr('Connected to ', 'Conectado con ') + (peerName || tr('another phone', 'otro teléfono')) + '. ' + tr('Not the right one? Look for another', '¿No es ese? Buscar otro') + '</button>' : '';
    openPanel('lobby', '<h2>' + title + '</h2><div class="em-versus">' + face(me, tr('You', 'Tú')) + '<em>VS</em>' + (duo ? face(on ? other(me) : '', on ? pick(weapons[peerWeapon]?.name || ['', '']) : idle ? '' : tr('Waiting', 'Esperando')) : face(other(me), tr('Computer', 'Computadora'))) + '</div>' + (duo && on ? tally() : '') + note + cams + go + another
      + '<h3>' + tr('Battlefield', 'Campo de batalla') + '</h3><div class="em-two"><button class="em-pick em-field ' + (field === 'cartoon' ? 'on' : '') + '" data-field="cartoon">' + ico('isle') + tr('Cartoon World', 'Mundo Cartoon') + '<small>' + tr('The 3D island', 'La isla en 3D') + '</small></button><button class="em-pick em-field ' + (field === 'real' ? 'on' : '') + '" data-field="real">' + ico('cam') + tr('Real World', 'Mundo Real') + '<small>' + tr('Your house, with the camera', 'Tu casa, con la cámara') + '</small></button></div>'
      + (field === 'real' ? '<p class="em-tip">' + tr('Hide around the house. When your camera sees the other player, the avatar appears on top: aim and fire. <b>Walk, don’t run</b>, and stay away from stairs, the street and the pool. The video never leaves your phone.', 'Escóndanse por la casa. Cuando tu cámara vea al otro jugador, su avatar aparece encima: apunta y dispara. <b>Caminen, no corran</b>, y lejos de gradas, calle y piscina. El video nunca sale de tu teléfono.') + '</p>' : '')
      + (!duo && field === 'cartoon' ? '<h3>' + tr('Difficulty', 'Dificultad') + '</h3><div class="em-three">' + Object.keys(LEVELS).map(k => '<button class="em-pick ' + (options.level === k ? 'on' : '') + '" data-level="' + k + '">' + pick(LEVELS[k].name) + '</button>').join('') + '</div>' : '')
      + '<h3>' + tr('Who are you?', '¿Quién eres?') + '</h3><div class="em-two">' + NAMES.map(n => '<button class="em-pick em-who ' + (me === n ? 'on' : '') + '" data-me="' + n + '"><img src="' + FACE(n) + '" alt="">' + n + '</button>').join('') + '</div><h3>' + tr('Your blaster', 'Tu blaster') + '</h3>' + gunCards());
    panelBody.scrollTop = sc; if (cam) camPicture(); lobbyTick();
  }
  function tally() { const h = stats.history.filter(x => x.m === 'duel'), n = k => h.filter(x => x.winner === k).length; return h.length ? '<p class="em-tally">' + tr('All matches', 'Marcador total') + ' · <b class="e">Enzo ' + n('Enzo') + '</b> – <b class="m">' + n('Mathias') + ' Mathias</b></p>' : ''; }
  function showBlasters() { buildLobby(); state = 'preview'; openPanel('blasters', '<h2>Blasters</h2><p style="text-align:center">' + tr('Bars: power, speed and distance', 'Barras: poder, velocidad y distancia') + '</p>' + gunCards()); }
  function showStats() {
    const cnt = n => stats.history.filter(h => h.winner === n).length, card = n => '<div class="em-duo ' + n + '"><img src="' + FACE(n) + '" alt=""><b>' + cnt(n) + '</b><small>' + tr('wins', 'victorias') + '</small></div>';
    openPanel('stats', '<h2>' + tr('Trophies', 'Trofeos') + '</h2><div class="em-versus">' + card('Enzo') + '<em>VS</em>' + card('Mathias') + '</div><div class="em-stat">' + [[stats.matches, tr('Matches', 'Partidas')], [stats.kos, 'KO'], [stats.best, tr('Best score', 'Mejor puntaje')], [stats.stars, tr('Stars', 'Estrellas')], [stats.bestStreak, tr('Best streak', 'Mejor racha')], [stats.wins, tr('My wins', 'Mis victorias')]].map(a => '<div><b>' + a[0] + '</b><small>' + a[1] + '</small></div>').join('') + '</div><div class="em-hist">' + (stats.history.slice(0, 8).map(h => '<div><b>' + (h.winner ? tr('Winner: ', 'Ganó ') + esc(h.winner) : tr('Draw', 'Empate')) + '</b><span>' + Number(h.a) + ' – ' + Number(h.b) + '</span></div>').join('') || '<p style="text-align:center">' + tr('Play your first match', 'Juega tu primera partida') + '</p>') + '</div>');
  }
  function showSettings() {
    const c = (k, l, s = '') => '<label class="em-set"><span>' + l + (s ? '<small>' + s + '</small>' : '') + '</span><input type="checkbox" data-opt="' + k + '" ' + (options[k] ? 'checked' : '') + '></label>', r = (k, l, a, b) => '<label class="em-set"><span>' + l + '</span><input type="range" data-opt="' + k + '" min="' + a + '" max="' + b + '" step=".05" value="' + options[k] + '"></label>';
    openPanel('settings', '<h2>' + tr('Settings', 'Ajustes') + '</h2>' + c('autoFire', tr('Automatic fire', 'Disparo automático'), tr('Fires when the other player is in the center', 'Dispara cuando el rival está en el centro')) + c('assist', tr('Aim help', 'Ayuda para apuntar')) + r('sensitivity', tr('Turning speed', 'Velocidad al girar'), .2, 1.5) + r('volume', tr('Volume', 'Volumen'), 0, 1) + r('music', tr('Music volume', 'Volumen de la música'), 0, 1) + c('musicEnabled', tr('Music', 'Música')) + '<label class="em-set"><span>' + tr('Language', 'Idioma') + '</span><select data-opt="lang"><option value="es" ' + (isSpanish() ? 'selected' : '') + '>Español</option><option value="en" ' + (isSpanish() ? '' : 'selected') + '>English</option></select></label>' + c('voiceEnabled', tr('Announcer voice', 'Voz del narrador')) + c('vibration', tr('Vibration', 'Vibración')) + '<label class="em-set"><span>' + tr('Graphics', 'Gráficos') + '<small>' + tr('Lower it if the phone gets hot', 'Bájalo si el teléfono se calienta') + '</small></span><select data-opt="quality">' + [['Low', 'Bajo'], ['Medium', 'Medio'], ['High', 'Alto'], ['Ultra', 'Ultra']].map(q => '<option value="' + q[0] + '" ' + (options.quality === q[0] ? 'selected' : '') + '>' + tr(q[0], q[1]) + '</option>').join('') + '</select></label>');
  }
  function openLobby(m) { mode = m; matchId = ''; match = null; rematchMine = rematchPeer = false; if (renderer) buildLobby(); else state = 'lobby'; screen3('panel'); refreshLobby(); if (!renderer) ensureEngine().then(ok => { if (ok && state === 'lobby') { buildLobby(); refreshLobby(); } }); }

  /* ---------- world ---------- */
  function makeContainer(x,z,color=0x23627a,rot=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;world.add(g);const painted=proceduralMaterial('corrugated',color,.48,.3),trim=mat(0x26373e,.55,.6);const body=mesh(PX.boxUV(new THREE.BoxGeometry(6,2.6,2.5),6,2.6,2.5,1.6),painted,g);body.position.set(0,1.3,0);for(const y of [.08,2.52]){for(const side of [-1,1]){const rail=mesh(new THREE.BoxGeometry(6.12,.09,.09),trim,g);rail.position.set(0,y,side*1.28);}}for(const x0 of [-3.02,3.02])for(const z0 of [-1.27,1.27]){const post=mesh(new THREE.BoxGeometry(.12,2.65,.12),trim,g);post.position.set(x0,1.32,z0);}for(const x0 of [-1.45,0,1.45]){const bar=mesh(new THREE.BoxGeometry(.055,2.15,.07),trim,g);bar.position.set(x0,1.3,1.32);}const c={box:new THREE.Box3().setFromObject(g),mesh:body,active:true,kind:'container'};colliders.push(c);body.userData.collider=c;hitMeshes.push(body);}
  function makeVehicle(x,z,rot=0,color=0x1d6fa8){const car=PX.makeCar(color,world),g=car.group;g.position.set(x,0,z);g.rotation.y=rot;const c={box:new THREE.Box3().setFromObject(g),mesh:car.body,active:true,kind:'vehicle'};colliders.push(c);car.body.userData.collider=c;hitMeshes.push(car.body);}
  function makeDoor(x,z,rot=0){const pivot=new THREE.Group();pivot.position.set(x,0,z);pivot.rotation.y=rot;world.add(pivot);const m=mesh(new THREE.BoxGeometry(1.7,2.55,.12),mat(0x315266,.38,.65),pivot);m.position.set(.85,1.275,0);m.userData.kind='door';const handle=mesh(new THREE.SphereGeometry(.055,8,6),mat(0xd5b66c,.2,.8),m);handle.position.set(.62,0,.09);const d={pivot,mesh:m,open:false,target:0,base:rot,box:new THREE.Box3(),active:true};m.userData.door=d;const c={box:d.box,mesh:m,active:true,kind:'door'};d.collider=c;m.userData.collider=c;colliders.push(c);hitMeshes.push(m);doors.push(d);d.box.setFromObject(m);return d;}
  function makeGlass(x,y,z,w,h,rot=0){const frame=new THREE.Group();frame.position.set(x,y+h/2,z);frame.rotation.y=rot;world.add(frame);const trim=mat(0x354a53,.35,.65);for(const xx of [-w/2,w/2]){const m=mesh(new THREE.BoxGeometry(.075,h+.14,.1),trim,frame);m.position.x=xx;}for(const yy of [-h/2,h/2]){const m=mesh(new THREE.BoxGeometry(w+.14,.075,.1),trim,frame);m.position.y=yy;}const mullion=mesh(new THREE.BoxGeometry(.045,h,.08),trim,frame);const m=mesh(new THREE.BoxGeometry(w,h,.055),mat(0x9de0ed,.06,.28,{transparent:true,opacity:.32,side:THREE.DoubleSide}));m.position.set(x,y+h/2,z);m.rotation.y=rot;m.userData.kind='glass';m.userData.hp=35;const c={box:new THREE.Box3().setFromObject(m),mesh:m,active:true,kind:'glass'};m.userData.collider=c;colliders.push(c);hitMeshes.push(m);return m;}
  function buildArena() {
    baseScene(0xd9b79a, 0xdcb99e, 'day'); sun.intensity = 4.4; camera.position.set(0, EYE, 0); world.add(camera);
    const sand=proceduralMaterial('sand',0xd7c38b,.95,0,[16,4]),grass=proceduralMaterial('grass',0x56815a,.96,0,[18,16]),concrete=proceduralMaterial('concrete',0xa4aaa5,.86,.04,[3,3]),wall=proceduralMaterial('wall',0xe0ddc9,.8,.03,[3,2]),dark=proceduralMaterial('metal',0x6b808a,.58,.42,[3,2]),wood=proceduralMaterial('wood',0x8a6644,.78,0,[4,2]);
    box(0,-.4,-50,112,3,2,dark,true);box(-56,-.4,0,2,3,100,dark,true);box(56,-.4,0,2,3,100,dark,true);box(0,-.4,49,112,1.2,2,sand,true);
    // Modern villa: open interior, operational doors, framed breakable panes and roof trim.
    box(-25,.02,-15,20,.25,16,concrete,false);box(-25,0,-23,20,3.4,.45,wall);box(-35,0,-15,.45,3.4,16,wall);box(-15,0,-19,.45,3.4,8,wall);box(-15,0,-8.5,.45,3.4,5,wall);box(-29.5,0,-7,11,3.4,.45,wall);box(-18,0,-7,4,3.4,.45,wall);makeDoor(-23.5,-7,0);makeGlass(-30,1,-6.74,4,1.6);makeGlass(-17,1,-14.8,4,1.6,Math.PI/2);
    box(-31,0,-15,.25,2.7,8,dark);box(-25,0,-15,7,2.7,.25,dark);const villaRoof=box(-25,3.35,-15,20,.3,16,dark,false);villaRoof.castShadow=true;box(-25,3.62,-23,20.5,.16,.35,wall,false);box(-25,3.62,-7,20.5,.16,.35,wall,false);box(-35.1,3.62,-15,.35,.16,16,wall,false);box(-14.9,3.62,-15,.35,.16,16,wall,false);
    // Warehouse and covered firing lanes.
    box(23,0,-24,20,5,.5,dark);box(13,0,-16,.5,5,16,dark);box(33,0,-16,.5,5,16,dark);box(16,0,-8,6,5,.5,dark);box(29,0,-8,8,5,.5,dark);makeDoor(22,-8,0);box(23,4.8,-16,20,.35,16,dark,false);makeGlass(28,1.2,-7.72,4,2);for(const x0 of [14,32])box(x0,4.95,-16,.18,.22,16.3,wall,false);
    // Central operations bunker with two entrances.
    box(-5,0,2,10,2.8,.6,concrete);box(-5,0,12,10,2.8,.6,concrete);box(-10,0,5,.6,2.8,6,concrete);box(-10,0,11,.6,2.8,2,concrete);box(0,0,4,.6,2.8,4,concrete);box(0,0,10.5,.6,2.8,3,concrete);makeDoor(-9.7,8.2,Math.PI/2);makeGlass(-4,1,1.68,3,1.3);box(-5,2.75,7,10,.3,10,concrete,false);
    // Secret passage / tunnel beneath the west ramp.
    box(-43,0,5,2,2.6,18,dark);box(-35,0,5,2,2.6,18,dark);box(-39,2.5,5,10,.35,18,dark,false);box(-39,0,-4,10,2.6,.6,dark);box(-43,0,14,2,2.6,.6,dark);box(-35,0,14,2,2.6,.6,dark);
    // Readable daylight fill in covered spaces; no black menu-like interiors.
    for(const p of [[-25,2.7,-15],[23,3.8,-16],[-5,2.25,7],[-39,2.1,5]]){const l=new THREE.PointLight(0xd8edff,22,15,1.6);l.position.set(...p);scene.add(l);}
    // Containers and balanced cover.
    makeContainer(16,15,0xc15e48,.15);makeContainer(24,17,0x337f91,-.1);makeContainer(21,20,0x687c4c,Math.PI/2);makeContainer(-20,24,0x33728e,Math.PI/2);makeContainer(-27,26,0xbb654d,Math.PI/2);
    [[-8,-20,4,1.1,2],[5,-16,3,1.3,3],[7,23,4,1.2,2],[-7,31,3,1.1,3],[36,5,3,1.3,4],[-28,7,3,1.2,2]].forEach(a=>box(a[0],0,a[1],a[2],a[3],a[4],concrete));
    // Luxury pool, bridge and accessible ramp/stairs to the sun deck.
    box(25,-.12,32,18,.2,10,wall,false);box(17.7,0,32,.3,.55,8,wall);box(32.3,0,32,.3,.55,8,wall);
    const bridgeCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(-11,.62,35),new THREE.Vector3(-5,1.1,32.8),new THREE.Vector3(0,1.1,32.8),new THREE.Vector3(5,.62,35)]);for(let i=0;i<22;i++){const u=i/21,p=bridgeCurve.getPoint(u),tan=bridgeCurve.getTangent(u),plank=box(p.x,p.y-.08,p.z,.42,.12,4.6,wood,false);plank.rotation.y=-Math.atan2(tan.z,tan.x);}for(const side of [-1,1]){const pts=bridgeCurve.getPoints(32).map(p=>p.clone().add(new THREE.Vector3(0,.75,side*2.15)));const rail=mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),32,.055,6,false),dark,world,false);rail.castShadow=true;}
    // Elevated eastern deck with a true walkable ramp, posts and handrails.
    box(41,2.1,-4,12,.35,12,concrete,false);for(let i=0;i<12;i++)box(35+i*.55,i*.175,4,.58,.18+i*.175,3,concrete,false);box(47,0,-4,.4,2.2,12,dark);for(let z=-9;z<=1;z+=2.5){box(35.2,2.25,z,.09,1,.09,dark,false);box(46.7,2.25,z,.09,1,.09,dark,false);}box(35.2,3.2,-4,.1,.1,12,dark,false);box(46.7,3.2,-4,.1,.1,12,dark,false);
    makeVehicle(-6,-32,.3,0xe8a21c);makeVehicle(38,22,-.5,0x1b74b8);makeVehicle(-42,-25,Math.PI/2,0xc22f2b);
    const rockMat=proceduralMaterial('concrete',0x7f8983,.94,.02,[2,2]);for(let i=0;i<18;i++){const r=mesh(new THREE.DodecahedronGeometry(.3+(i%4)*.12,0),rockMat,world,false);r.position.set(-50+i*5.8,.12+(i%3)*.04,43.5+(i%4)*.85);r.scale.set(1.4,.65+(i%3)*.12,1);r.rotation.set(i*.37,i*.71,i*.19);}
    const ground=PX.buildScenery({world,scene,quality:options.quality,boxes:colliders.filter(c=>c.kind!=='door'&&c.kind!=='glass').map(c=>c.box),solid:(x,z,r,h)=>{const m=mesh(new THREE.BoxGeometry(r,h,r),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}),world,false);m.position.set(x,h/2,z);const c={box:new THREE.Box3().setFromObject(m),mesh:m,active:true,kind:'tree'};m.userData.kind='tree';m.userData.collider=c;colliders.push(c);hitMeshes.push(m);}});ground.userData.kind='ground';hitMeshes.push(ground);
    // Map navigation graph; edges are validated against real colliders.
    const pts=[[-45,35],[-30,35],[-15,35],[0,27],[15,28],[35,25],[45,15],[45,0],[42,-18],[27,-32],[8,-32],[-10,-32],[-28,-34],[-45,-30],[-45,-12],[-39,2],[-39,20],[-25,14],[-13,20],[0,17],[8,7],[7,-5],[-5,-5],[-25,-2],[-19,-12],[22,-15],[25,0],[15,10],[-3,35]];
    waypoints=pts.map((p,i)=>({id:i,pos:new THREE.Vector3(p[0],0,p[1]),edges:[]}));for(let i=0;i<waypoints.length;i++)for(let j=i+1;j<waypoints.length;j++){const a=waypoints[i].pos,b=waypoints[j].pos;if(a.distanceTo(b)<24&&segmentClear(a,b)){waypoints[i].edges.push(j);waypoints[j].edges.push(i);}}
    drawRadarBase(); makeFx(world); buildItems();
  }
  function segmentClear(a,b){const d=tmpV.copy(b).sub(a),len=d.length();raycaster.set(new THREE.Vector3(a.x,.8,a.z),d.normalize());raycaster.far=len;const hits=raycaster.intersectObjects(hitMeshes.filter(m=>m.userData.kind!=='ground'),false);return !hits.length;}
  function groundHeight(x,z){if(x>-10&&x<4&&z>31.5&&z<38.5)return .73;if(x>=35&&x<=41.5&&z>2.4&&z<5.6)return clamp((x-35)/6.5*2.1,0,2.1);if(x>41.5&&x<47&&z>-10&&z<5.6)return 2.1;return 0;}
  function collides(pos,height=player?.height||1.7){const r=.38,feet=pos.y;for(const c of colliders){if(!c.active)continue;const b=c.box;if(feet>=b.max.y-.06||feet+height<=b.min.y+.03)continue;const x=clamp(pos.x,b.min.x,b.max.x),z=clamp(pos.z,b.min.z,b.max.z);if((pos.x-x)**2+(pos.z-z)**2<r*r)return true;}return Math.abs(pos.x)>54||pos.z<-48||pos.z>47;}
  function moveEntity(pos,dx,dz,height=1.7){dx=safeNumber(dx,0,-10,10);dz=safeNumber(dz,0,-10,10);const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.18)),sx=dx/steps,sz=dz/steps;for(let i=0;i<steps;i++){const p=tmpV2.copy(pos);p.x+=sx;if(!collides(p,height))pos.x=p.x;p.copy(pos);p.z+=sz;if(!collides(p,height))pos.z=p.z;}pos.y=groundHeight(pos.x,pos.z);}
  function updateDoors(dt){for(const d of doors){d.pivot.rotation.y=lerp(d.pivot.rotation.y,d.target,dt*7);d.box.setFromObject(d.mesh);}}
  function findPath(from,to){if(!waypoints.length)return[];const nearest=p=>{let best=0,d=Infinity;waypoints.forEach((w,i)=>{const dd=w.pos.distanceToSquared(p);if(dd<d){d=dd;best=i;}});return best;};const start=nearest(from),goal=nearest(to),queue=[start],prev={[start]:-1};while(queue.length){const n=queue.shift();if(n===goal)break;for(const e of waypoints[n].edges)if(prev[e]===undefined){prev[e]=n;queue.push(e);}}if(prev[goal]===undefined)return[];const path=[];let n=goal;while(n!==start&&n>=0){path.unshift(n);n=prev[n];}return path;}
  function lerpAngle(a,b,t){let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return a+d*clamp(t,0,1);}
  const START = {Enzo: [-25, 14], Mathias: [15, 10]};
  /** A return point far from the rival and from where you fell, out of sight and with room to walk. */
  const roomy = p => !collides(p, 1.5) && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(d => !collides({x: p.x + d[0], y: groundHeight(p.x + d[0], p.z + d[1]), z: p.z + d[1]}, 1.5)).length > 2;
  function spawnFor(foe, fell) { let best = null, top = -1e9; for (const w of waypoints) { const p = w.pos, d = p.distanceTo(foe), f = fell ? p.distanceTo(fell) : 40; if (!roomy({x: p.x, y: groundHeight(p.x, p.z), z: p.z})) continue; const eye = foe.clone().setY(foe.y + 1.3), to = p.clone().setY(groundHeight(p.x, p.z) + 1.1).sub(eye), L = to.length(), h = rayWorld(eye, to.normalize(), L, false), seen = !h || h.distance > L - 1, s = Math.min(d, 38) + Math.min(f, 30) - (d < 18 ? 80 : 0) - (f < 16 ? 60 : 0) - (seen ? 26 : 0) + rand() * 9; if (s > top) { top = s; best = p; } } return best || waypoints[0].pos; }
  function faceTo(p) { yaw = Math.atan2(-(p.x - player.pos.x), -(p.z - player.pos.z)); pitch = 0; }

  /* stars, hearts and power-ups */
  const ITEM = {star: {c: 0xffd23c, css: '#ffe07a'}, heart: {c: 0xff5c8a, css: '#ff8fb0'}, shield: {c: 0x4fd8ff, css: '#7fe4ff', t: 6, name: ['Shield', 'Escudo']}, turbo: {c: 0x7dff6a, css: '#a8ff8f', t: 8, name: ['Turbo', 'Turbo']}, power: {c: 0xff8a2a, css: '#ffb070', t: 8, name: ['Double power', 'Doble poder']}};
  function itemMesh(type) {
    const g = new THREE.Group(), c = ITEM[type].c, s = new THREE.Shape();
    if (type === 'star') { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 1.571, r = i % 2 ? .16 : .36; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } }
    else if (type === 'heart') { s.moveTo(0, -.32); s.bezierCurveTo(-.52, .02, -.32, .4, 0, .14); s.bezierCurveTo(.32, .4, .52, .02, 0, -.32); }
    else if (type === 'shield') { s.moveTo(0, -.36); s.bezierCurveTo(-.34, -.14, -.32, .1, -.3, .24); s.quadraticCurveTo(-.12, .24, 0, .36); s.quadraticCurveTo(.12, .24, .3, .24); s.bezierCurveTo(.32, .1, .34, -.14, 0, -.36); }
    else [[.08, .38], [-.24, -.06], [-.03, -.06], [-.1, -.38], [.24, .1], [.03, .1]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p));
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, {depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .04, bevelSegments: 4}).translate(0, 0, -.05), new THREE.MeshPhysicalMaterial({color: c, emissive: c, emissiveIntensity: .55, roughness: .25, clearcoat: 1})); m.castShadow = true; g.add(m);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.2, .3, 3.2, 20, 1, true), new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {c: {value: new THREE.Color(c)}}, vertexShader: 'varying float h;void main(){h=position.y/3.2+.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;uniform vec3 c;void main(){gl_FragColor=vec4(c*pow(1.-h,2.2)*.3,1.);}'})); beam.position.y = .7; g.add(beam); g.traverse(o => { o.raycast = () => {}; }); g.userData.m = m; return g;
  }
  function buildItems() { items = [[0, 27, 'star'], [-13, 20, 'star'], [8, 7, 'star'], [-5, -5, 'star'], [0, 17, 'heart'], [7, -5, 'power'], [-25, -2, 'heart'], [15, 28, 'turbo'], [22, -15, 'star'], [-19, -12, 'shield'], [25, 0, 'shield'], [-39, 2, 'star'], [42, -4, 'power']].map(([x, z, type], i) => { const g = itemMesh(type); g.position.set(x, groundHeight(x, z) + .95, z); world.add(g); return {i, type, g, on: true, back: 0}; }); }
  function setItem(i, on) { const q = items[i]; if (!q || q.on === on) return; q.on = on; q.g.visible = on; q.back = on ? 0 : elapsed + 14; if (!on) fx?.stars(q.g.position.clone(), q.type === 'star' ? 1.2 : .7); }
  function updateItems() {
    for (const q of items) {
      if (!q.on) { if ((mode === 'ai' || isHost) && elapsed > q.back) { setItem(q.i, true); sendNet('item', {i: q.i, on: 1}); } continue; }
      const p = q.g.position; q.g.userData.m.rotation.y = elapsed * 2 + q.i; q.g.userData.m.position.y = Math.sin(elapsed * 2.4 + q.i) * .1;
      if (!player.down && Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 1.15 && Math.abs(player.pos.y + .95 - p.y) < 1.4) { if (mode === 'duel' && !isHost) { if (!(q.ask > elapsed)) { q.ask = elapsed + .8; sendNet('grab', {i: q.i}); } } else { setItem(q.i, false); applyItem(q.type); sendNet('item', {i: q.i, on: 0}); } }
      else if (mode === 'ai' && !opponent.down && Math.hypot(opponent.pos.x - p.x, opponent.pos.z - p.z) < 1.1) { setItem(q.i, false); if (q.type === 'star') match.foe.pts += STAR_POINTS; if (q.type === 'heart') opponent.hp = 100; if (q.type === 'shield') opponent.group.userData.status.shield = 6; }
    }
  }
  function applyItem(type) { vibrate(20); if (type === 'star') { score(STAR_POINTS); stats.stars++; pop('+' + STAR_POINTS + ' ★', true); audio.play('star'); return; } audio.play('power'); if (type === 'heart') { player.hp = 100; pop(tr('Full energy!', '¡Energía llena!'), true); return; } player.buff[type] = elapsed + ITEM[type].t; if (type === 'shield') player.spawnShield = false; shout('¡' + pick(ITEM[type].name) + '!', '', 900); }

  /* ---------- players ---------- */
  const fullAmmo = () => Object.fromEntries(weaponKeys.map(k => [k, weapons[k].mag]));
  function makePlayer() { return {character: me, pos: new THREE.Vector3(), vel: new THREE.Vector3(), hp: 100, height: 1.5, crouch: false, onGround: true, weapon: options.weapon, ammo: fullAmmo(), mx: 0, mz: 0, speed: 0, eye: EYE, camY: 0, dip: 0, dipV: 0, roll: 0, fall: 0, aimK: 0, kick: 0, swayX: 0, swayY: 0, lastYaw: 0, lastPitch: 0, draw: 0, sprintK: 0, down: false, upAt: 0, hurtAt: -9, slow: 0, burn: 0, buff: {shield: 0, turbo: 0, power: 0}, spawnShield: false, freeAt: 0}; }
  function makeOpponent() { const name = other(me), weapon = mode === 'duel' ? peerWeapon : weaponKeys[Math.floor(rand() * 4)], group = createFighter(name, weapon); return {character: name, group, pos: group.position, hp: 100, down: false, targetYaw: 0, path: [], pathAt: 0, lastThink: 0, lastShot: 0, seen: false, mv: new THREE.Vector3(), net: null, netPitch: 0, weapon}; }
  function syncCamera(){if(!camera||!player)return;const q=reduced?.25:1,k=clamp(player.speed/6,0,1)*(1-player.aimK*.75)*q,sx=Math.sin(bob)*.024*k,sy=-Math.abs(Math.cos(bob))*.04*k+.02*k;camera.position.set(player.pos.x+Math.cos(yaw)*sx,player.camY+lerp(player.eye,.5,player.fall)+sy+player.dip,player.pos.z-Math.sin(yaw)*sx);camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=clamp(pitch+recoil*.55+Math.cos(bob*2)*.0022*k,-1.5,1.5);camera.rotation.z=player.roll*q+Math.sin(bob)*.0035*k+player.fall*.42;camera.updateMatrixWorld();}
  function settleView(dt){player.dipV+=(-player.dip*190-player.dipV*20)*dt;player.dip+=player.dipV*dt;const f=1-Math.exp(-12*dt);player.eye=lerp(player.eye,EYE,f);player.camY=player.onGround?lerp(player.camY,player.pos.y,1-Math.exp(-16*dt)):player.pos.y;recoil=lerp(recoil,0,1-Math.exp(-9*dt));}
  function place(a, p, foe) { a.pos.set(p.x, groundHeight(p.x, p.z), p.z); if (a === player) { faceTo(foe); Object.assign(player, {mx: 0, mz: 0, speed: 0, camY: player.pos.y, fall: 0, roll: 0, dip: 0, dipV: 0, lastYaw: yaw, lastPitch: 0, onGround: true}); player.vel.set(0, 0, 0); syncCamera(); } else { a.net = null; a.path = []; a.targetYaw = Math.atan2(foe.x - p.x, foe.z - p.z); a.group.rotation.y = a.targetYaw; a.mv.set(0, 0, 0); } }
  function dropFirstPerson() { if (!fighterRig) return; fighterRig.parent?.remove(fighterRig); fighterRig.traverse(o => { if (o.isMesh) { if (!o.geometry.userData.persistent) o.geometry.dispose(); o.material.dispose(); } if (o.isSkinnedMesh) o.skeleton.dispose(); }); fighterRig = null; }
  function buildFirstPerson() {
    if (!camera || !player) return; dropFirstPerson(); fighterRig = new THREE.Group(); camera.add(fighterRig); const gun = PX.createGun(player.weapon), arms = PX.createArms(player.character); fighterRig.add(gun, arms.group); Object.assign(fighterRig.userData, {gun, arms}); player.draw = 0;
    fighterRig.traverse(o => { o.raycast = () => {}; if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; if (!o.material.userData.vm) { o.material.userData.vm = true; PX.viewPatch(o.material, vmScale); } } }); updateWeaponPose(.016);
  }
  const muzzleWorld = () => { const gun = fighterRig?.userData.gun; if (!gun) return camera.position.clone(); const p = camera.worldToLocal(gun.userData.muzzle.getWorldPosition(new THREE.Vector3())); p.x *= vmScale.value; p.y *= vmScale.value; return camera.localToWorld(p); };
  function updateWeaponPose(dt) {
    if (!fighterRig || !player) return; const {gun, arms} = fighterRig.userData, ease = (a, b, k) => lerp(a, b, 1 - Math.exp(-k * dt)), q = reduced ? .3 : 1, type = player.weapon, nova = type === 'nova', small = type === 'spark', loading = reloadEnd > elapsed;
    player.aimK = ease(player.aimK, aiming && !loading && !player.down ? 1 : 0, 13); const A = player.aimK * player.aimK * (3 - 2 * player.aimK), sprint = player.speed > 5.4 && !aiming && !loading && elapsed - lastShot > .3; player.sprintK = ease(player.sprintK, sprint ? 1 : 0, 9); player.draw = ease(player.draw, 1, 8); player.kick = ease(player.kick, 0, 14); const S = player.sprintK, D = 1 - player.draw, K = player.kick;
    const dy = clamp(yaw - player.lastYaw, -.2, .2), dp = clamp(pitch - player.lastPitch, -.2, .2); player.lastYaw = yaw; player.lastPitch = pitch; const inv = 1 / Math.max(dt, .004); player.swayX = ease(player.swayX, clamp(dy * inv * .011, -.06, .06), 9); player.swayY = ease(player.swayY, clamp(dp * inv * .011, -.05, .05), 9);
    const mv = clamp(player.speed / 5, 0, 1.4) * (1 - A * .8) * q, air = player.onGround ? 0 : 1, bx = Math.sin(bob) * .012 * mv, by = -Math.abs(Math.cos(bob)) * .014 * mv + .006 * mv, br = Math.sin(elapsed * 1.6) * .0018 * q, port = clamp(1 - camera.aspect, 0, .55), pk = port / .55, hx = lerp(.135, .082, pk), hy = (small ? -.14 : -.155) - pk * .03, hz = (small ? -.4 : -.34) - pk * .1;
    gun.rotation.order = 'YXZ'; gun.position.set(lerp(hx, nova ? 0 : hx * .35, A) + bx + player.swayX * .5 - S * .03, lerp(hy, nova ? -PX.GUN[type].sight : hy + .035, A) + by + br - player.swayY * .35 - S * .04 - D * .28 - clamp(player.vel.y * air, -4, 4) * .004 + player.dip * .35, hz + A * .02 + K * .035 + S * .03);
    gun.rotation.set(player.swayY * .9 + K * .06 - S * .28 - D * .8 + br * 2, player.swayX * 1.1 + (1 - A) * .05 + S * .6, Math.sin(bob) * .022 * mv - player.roll * 1.6 + player.swayX * .9 - S * .12);
    if (type === 'dragon' && firing && elapsed - lastShot < .1) { gun.position.x += (rand() - .5) * .004; gun.position.y += (rand() - .5) * .004; }
    if (loading) { const p = clamp(1 - (reloadEnd - elapsed) / weapons[type].reload, 0, 1), k = Math.min(1, Math.sin(Math.PI * clamp(p * 1.05, 0, 1)) * 1.8); gun.rotation.z += k * .5; gun.rotation.x += k * .32; gun.position.y += k * .02 + Math.sin(elapsed * 34) * .0016 * k; gun.position.x -= k * .03; gun.userData.heat = Math.max(gun.userData.heat || 0, p * 1.2); }
    gun.userData.heat = Math.max(gun.userData.heat || 0, K * .8); PX.animateGun(gun, elapsed, dt);
    const vf = 52 + port * 26; vmScale.value = Math.tan(camera.fov * Math.PI / 360) / Math.tan(vf * Math.PI / 360); const scoped = nova && A > .9 && state === 'game' && !player.down && !real?.on; fighterRig.visible = state === 'game' && !scoped && !player.down; show(E('scope'), scoped); if (fighterRig.visible) PX.poseArms(arms, gun, fighterRig, null);
    const cross = E('cross'), sp = weapons[type].spread * 340 + player.speed * .9 + K * 6 + air * 8; cross.style.setProperty('--g', (4 + sp).toFixed(1) + 'px'); cross.style.opacity = scoped || player.down ? 0 : 1;
  }

  /* ---------- shooting ---------- */
  const shieldOn = () => player.buff.shield > elapsed, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), chest = () => opponent.pos.clone().add(V3(0, .98, 0)), foeMuzzle = () => opponent.group.userData.parts.gun.userData.muzzle.getWorldPosition(V3());
  function rayWorld(origin, dir, range, foe = true) { raycaster.set(origin, dir); raycaster.far = range; raycaster.camera = camera; const o = hitMeshes.filter(m => m.parent && m.userData.collider?.active !== false); if (foe && opponent?.group.visible) o.push(opponent.group); return raycaster.intersectObjects(o, true).find(h => h.object.visible) || null; }
  function assisted(dir, origin, w) { if (!options.assist || opponent.down || !opponent.group.visible) return dir; const to = chest().sub(origin), d = to.length(); to.divideScalar(d); const a = Math.acos(clamp(dir.dot(to), -1, 1)), lim = (touch ? .03 : .008) + (touch ? .5 : .16) / Math.max(3, d); if (d < w.range && a < lim && a > .001) { const hit = rayWorld(origin, to, d + .5, true); if (hit?.object.userData.fighter) return dir.lerp(to, touch ? .85 : .45).normalize(); } return dir; }
  function switchWeapon(k) { if (!player || !weapons[k] || player.weapon === k || player.down) return; player.weapon = options.weapon = k; reloadEnd = 0; aiming = false; buildFirstPerson(); audio.play('ready'); drawBelt(); save(); }
  function buildBelt() { belt.innerHTML = weaponKeys.map(k => '<button data-belt="' + k + '" style="--c:' + weapons[k].css + '" aria-label="' + esc(pick(weapons[k].name)) + '"><img src="' + PIC(k) + '" alt=""></button>').join(''); }
  function drawBelt() { const k = player?.weapon || options.weapon; $$('button', belt).forEach(b => b.classList.toggle('on', b.dataset.belt === k)); $('.fire', touchEl).style.setProperty('--c', weapons[k]?.css || '#fff'); }
  function reload() { if (!player || state !== 'game' || frozen() || reloadEnd > elapsed || player.down) return; const w = weapons[player.weapon]; if (player.ammo[player.weapon] >= w.mag) return; reloadEnd = elapsed + w.reload; audio.play('charge', null, w.reload); }
  const canFire = () => player && match && state === 'game' && !paused && !frozen() && !match.over && !player.down && elapsed > player.freeAt && !(reloadEnd > elapsed);
  function fireWeapon() {
    if (!canFire()) return; const type = player.weapon, w = weapons[type]; if (elapsed - lastShot < w.rate) return; if (player.ammo[type] <= 0) { reload(); return; }
    lastShot = elapsed; player.ammo[type]--; player.kick = Math.min(1.7, player.kick + (w.auto ? .4 : 1)); recoil = Math.min(.1, recoil + w.recoil); if (!w.auto || rand() < .3) vibrate(w.auto ? 8 : 22); audio.play('shot', null, type); if (player.ammo[type] <= 0) setTimeout(reload, w.rate * 1000);
    if (real?.on) { real.fire(type, muzzleWorld()); sendNet('fire', {w: type}); return; }
    pitch = clamp(pitch + w.recoil * .35, -1.4, 1.4); const eye = camera.getWorldPosition(V3()), muzzle = muzzleWorld(), dirs = []; fx.eye = eye;
    for (let i = 0; i < w.pellets; i++) { const s = w.spread * (aiming ? .5 : 1), d = V3((rand() - .5) * 2 * s, (rand() - .5) * 2 * s, -1).applyQuaternion(camera.quaternion).normalize(); dirs.push(i ? d : assisted(d, eye, w)); }
    shootMine(type, w, eye, muzzle, dirs); sendNet('fire', {w: type, o: eye.toArray().map(v => +v.toFixed(3)), d: dirs.map(d => d.toArray().map(v => +v.toFixed(4)))});
  }
  function shootMine(type, w, eye, muzzle, dirs) {
    if (w.mode === 'orb' || w.mode === 'rocket') { launch(type, w, eye, muzzle, dirs[0], true); return; }
    const ends = [], solid = []; let dmg = 0, head = false, at = null;
    if (w.mode === 'flame') { const h = rayWorld(eye, dirs[0], w.range, false); ends.push(h ? h.point : eye.clone().addScaledVector(dirs[0], w.range)); solid.push(!!h); const to = chest().sub(eye), d = to.length(); if (opponent.group.visible && !opponent.down && d < w.range && to.divideScalar(d).dot(dirs[0]) > Math.cos(.13 + .35 / Math.max(1.5, d))) { const b = rayWorld(eye, to, d, false); if (!b || b.distance > d - .4) { dmg = w.damage; at = chest(); fx.hitFlame(at); } } }
    else for (const d of dirs) { const h = rayWorld(eye, d, w.range, true), end = h ? h.point.clone() : eye.clone().addScaledVector(d, w.range); ends.push(end); solid.push(!!h); if (h?.object.userData.fighter && !opponent.down) { dmg += w.damage * (h.object.userData.head ? 1.5 : 1); head ||= !!h.object.userData.head; at = end; } else if (h) envHit(h, w.damage); }
    fx.shoot(type, muzzle, ends.map(e => e.clone().sub(muzzle).normalize()), ends, solid); if (dmg) iHit(Math.round(dmg), head && w.pellets === 1, type);
  }
  /* flying shots: energy balls and star rockets */
  function launch(type, w, eye, muzzle, dir, mine) {
    const h = rayWorld(eye, dir, w.range, false), end = h ? h.point.clone() : eye.clone().addScaledVector(dir, w.range), vd = end.clone().sub(muzzle), L = Math.max(.2, vd.length()); vd.normalize(); fx.muzzle(muzzle, vd, type); const q = {type, w, pos: muzzle.clone(), dir: vd, mine};
    const done = p => { q.dead = true; if (w.mode === 'rocket') explode(p.clone(), w, mine, false); else fx.hitOrb(p.clone(), w.color); if (h) envHit(h, w.damage); };
    q.e = w.mode === 'orb' ? fx.orb(muzzle, vd, w.speed, L, w.color, done) : fx.rocket(muzzle, vd, w.speed, L, done); shots3.push(q);
  }
  function stepShots(dt) {
    for (let i = shots3.length - 1; i >= 0; i--) {
      const q = shots3[i]; if (q.dead) { shots3.splice(i, 1); continue; } const s = q.w.speed * dt;
      if (q.mine && opponent.group.visible && !opponent.down) { raycaster.set(q.pos, q.dir); raycaster.far = s + .15; const h = raycaster.intersectObject(opponent.group, true)[0]; if (h) { const head = !!h.object.userData.head; finishShot(q, h.point.clone()); if (q.w.mode === 'orb') iHit(Math.round(q.w.damage * (head ? 1.5 : 1)), head, q.type); shots3.splice(i, 1); continue; } }
      else if (!q.mine && mode === 'ai' && !player.down) { const p = clamp(player.pos.clone().add(V3(0, .9, 0)).sub(q.pos).dot(q.dir), 0, s + .1), n = q.pos.clone().addScaledVector(q.dir, p).sub(player.pos); if (Math.hypot(n.x, n.z) < .42 && n.y > 0 && n.y < 1.6) { finishShot(q, q.pos.clone()); if (q.w.mode === 'orb') hurt(q.w.damage * LEVELS[options.level].damage, q.type); shots3.splice(i, 1); continue; } }
      q.pos.addScaledVector(q.dir, s);
    }
  }
  function finishShot(q, p) { q.dead = q.e.dead = true; if (q.w.mode === 'rocket') explode(p, q.w, q.mine, true); else fx.hitOrb(p, q.w.color); }
  function explode(p, w, mine, direct) {
    fx.boom(p, 1); audio.play('boom', p); const near = player.pos.distanceTo(p); if (near < 14) { player.dipV -= .9 * (1 - near / 14); player.roll += (rand() - .5) * .12 * (1 - near / 14); if (near < 8) vibrate(60); } const fall = d => w.damage * (1 - d / w.splash * .72);
    if (mine) { const d = direct ? 0 : chest().distanceTo(p); if (d < w.splash && !opponent.down && opponent.group.visible) iHit(Math.round(fall(d)), false, 'comet'); } else if (mode === 'ai') { const d = direct ? 0 : player.pos.clone().add(V3(0, .9, 0)).distanceTo(p); if (d < w.splash) hurt(fall(d) * LEVELS[options.level].damage, 'comet'); }
  }
  function envHit(h, dmg) { const o = h.object; if (o.userData.kind !== 'glass' || !o.parent) return; o.userData.hp -= dmg; if (o.userData.hp > 0) return; o.userData.collider.active = false; o.visible = false; hitMeshes = hitMeshes.filter(x => x !== o); audio.play('glass', h.point); for (let i = 0; i < 24; i++) fx.pt.emit({p: h.point.clone().add(V3((rand() - .5) * 1.6, (rand() - .5) * 1.2, (rand() - .5) * .4)), v: V3((rand() - .5) * 3, rand() * 2, (rand() - .5) * 3), life: .8, size: .12, to: .06, color: 0xc9f4ff, glow: 1.3, grav: 9, spin: 8, kind: 'flake'}); }

  /* ---------- points, energy and KOs. Each phone owns its own energy and its own score. ---------- */
  function score(n) { match.mine.pts += n; }
  function iHit(dmg, head, type) {
    if (!match || match.over || opponent.down) return; if (player.buff.power > elapsed) dmg *= 2; hitRun = elapsed - hitRunAt < 1.4 ? hitRun + 1 : 0; hitRunAt = elapsed; const c = E('cross'), st = opponent.group.userData.status; c.classList.add('hit'); clearTimeout(c._t); c._t = setTimeout(() => c.classList.remove('hit'), 120);
    if (st.shield > 0) { pop(tr('Shield!', '¡Escudo!')); audio.play('ready'); return; } PX.flinch(opponent.group, Math.min(1.2, .3 + dmg / 40)); if (type === 'ice') st.ice = 1.6; if (type === 'dragon') st.fire = .5; audio.play(head ? 'head' : 'hit'); score(dmg); if (head) { score(25); pop(tr('Bullseye! +', '¡Diana! +') + (dmg + 25), true); } else pop('+' + dmg);
    if (mode === 'duel') sendNet('hit', {d: dmg, w: type}); else foeDamage(dmg);
  }
  function foeDamage(d) { opponent.hp = Math.max(0, opponent.hp - d); opponent.hurtAt = elapsed; if (opponent.hp <= 0 && !opponent.down) { opponent.down = true; opponent.upAt = elapsed + DOWN; opponent.group.userData.motion.down = true; iKO(); } }
  function iKO() { const m = match.mine; foeStreak = 0; m.ko++; m.streak++; m.best = Math.max(m.best || 0, m.streak); stats.kos++; stats.bestStreak = Math.max(stats.bestStreak, m.streak); const bonus = KO_POINTS + Math.min(4, m.streak - 1) * 50; score(bonus); if (real?.on) real.koStars(); else fx?.stars(chest().add(V3(0, .5, 0)), 1.6); audio.play('ko'); vibrate([40, 40, 90]); shout('¡KO! +' + bonus, m.streak > 1 ? tr('Streak x', 'Racha x') + m.streak : '', 1500); feed(me, other(me), '+' + bonus); call(me, m.streak); if (match.golden && (mode === 'ai' || isHost)) setTimeout(endMatch, 700); }
  /** Spanish announcer: who won each KO, streaks and changes at the top. */
  let foeStreak = 0, leader = '', leadAt = 0;
  function call(n, k) { audio.say(k >= 4 ? tr(n + ', ' + k + ' in a row!', '¡' + n + ' ganó! ¡Racha de ' + k + '!') : k === 3 ? tr(n + ' is unstoppable!', '¡' + n + ' ganó! ¡Está imparable!') : k === 2 ? tr('Double KO, ' + n + '!', '¡' + n + ' ganó otra vez! ¡Doble KO!') : tr(n + ' wins!', '¡' + n + ' ganó!')); }
  function watchScore() { const a = match.mine.pts, b = match.foe.pts, l = a === b ? leader : a > b ? me : other(me); if (l !== leader) { if (leader && elapsed - leadAt > 14) { leadAt = elapsed; audio.say(tr(l + ' takes the lead!', '¡' + l + ' toma la delantera!'), false); } leader = l; } if (!match.called && !match.golden && match.time < 30 && match.time > 27) { match.called = true; audio.say(tr('Thirty seconds left!', '¡Quedan treinta segundos!'), false); } }
  function hurt(d, type) {
    if (!match || match.over || player.down || frozen() || state !== 'game') return; if (shieldOn()) { audio.play('ready'); sendNet('hp', {hp: Math.round(player.hp)}); return; }
    if (mode === 'ai') match.foe.pts += Math.round(Math.min(d, player.hp)); player.hp = Math.max(0, player.hp - d); player.hurtAt = elapsed; player.dipV -= .4; player.roll += (rand() - .5) * .08; if (type === 'ice') player.slow = elapsed + 1.6; if (type === 'dragon') player.burn = elapsed + .6; const h = E('hurt'); h.style.opacity = .95; clearTimeout(h._t); h._t = setTimeout(() => h.style.opacity = 0, 180); showHitFrom(); vibrate([30, 20, 30]); audio.play('hurt');
    const ko = player.hp <= 0; if (ko) goDown(); sendNet('hp', {hp: Math.round(player.hp), ko: ko ? 1 : 0});
  }
  function goDown() { player.down = true; player.upAt = elapsed + (real?.on ? 5 : DOWN); player.fell = player.pos.clone(); reloadEnd = 0; match.mine.streak = 0; foeStreak++; feed(other(me), me, 'KO'); call(other(me), foeStreak); if (selfActor && !real?.on) { selfActor.position.copy(player.pos); selfActor.rotation.y = yaw + Math.PI; setFighterGun(selfActor, player.weapon); selfActor.userData.motion.down = true; selfActor.visible = true; player.seeA = yaw; } if (mode === 'ai') { match.foe.ko++; match.foe.pts += KO_POINTS; } audio.play('down'); vibrate(200); shout(tr(other(me) + ' got you!', '¡Te dio ' + other(me) + '!'), tr('Back in a moment', 'Vuelves en un momento'), 0); if (match.golden && mode === 'ai') setTimeout(endMatch, 700); }
  function getUp() { player.down = false; player.hp = 100; player.buff = {shield: elapsed + GUARD, turbo: 0, power: 0}; player.spawnShield = true; player.freeAt = elapsed + .45; player.hurtAt = -9; if (selfActor) { selfActor.visible = false; selfActor.userData.motion.down = false; selfActor.userData.P.down = 0; } player.slow = player.burn = 0; player.ammo = fullAmmo(); reloadEnd = 0; shout(''); audio.play('ready'); if (!real?.on) place(player, spawnFor(opponent.pos, player.fell), opponent.pos); toast(tr('Protected for a moment. Go!', '¡Protegido por un momento! ¡Dale!'), 1500); sendNet('hp', {hp: 100, up: 1}); sendState(); }
  function showHitFrom() { if (real?.on) return; const e = E('from'), a = Math.atan2(-(opponent.pos.x - player.pos.x), -(opponent.pos.z - player.pos.z)); e.style.transform = 'rotate(' + (yaw - a) + 'rad)'; e.style.opacity = 1; clearTimeout(hitFromTimer); hitFromTimer = setTimeout(() => e.style.opacity = 0, 650); }
  function updateMe(dt) {
    if (player.down) { player.fall = lerp(player.fall, 1, 1 - Math.exp(-6 * dt)); const left = Math.ceil(player.upAt - elapsed), s = $('small', E('shout')); if (s && left > 0) s.textContent = tr('Back in ', 'Vuelves en ') + left; if (elapsed >= player.upAt) getUp(); } else if (elapsed - player.hurtAt > 5 && player.hp < 100) player.hp = Math.min(100, player.hp + 14 * dt);
    E('frost').style.opacity = player.slow > elapsed ? .9 : 0; E('burn').style.opacity = player.burn > elapsed ? .9 : 0;
  }

  /* ---------- match ---------- */
  let selfActor = null; const shown = [0, 0];
  function startMatch() { // both ways to play and both worlds
    if (!renderer) { ensureEngine().then(ok => ok && startMatch()); return; } state = 'game'; paused = false; match = {time: MATCH, over: false, golden: false, mine: {pts: 0, ko: 0, streak: 0}, foe: {pts: 0, ko: 0}}; peerFinal = null; foeStreak = 0; leader = ''; for (const k in hc) delete hc[k]; shown[0] = shown[1] = 0; localLoaded = false; shots3 = []; items = []; hitRun = 0; clearTimeout(endTimer); rematchMine = rematchPeer = false; reloadEnd = 0; lastShot = -9; firing = aiming = false; countdownStart = 0; waiting = mode === 'duel'; clearInterval(readyTimer); if (waiting) link?.hold(12000); if (camPrev) camPrev.srcObject = null; section.dataset.field = field; fighterRig = null; selfActor = null;
    if (field === 'real') { baseScene(0x000000, 0x000000, 'studio'); scene.background = null; scene.fog = null; scene.environmentIntensity = .55; makeFx(world); real.begin({scene, camera, world, fx, sun}); } else { real?.stop(); buildArena(); }
    player = makePlayer(); opponent = makeOpponent(); world.add(opponent.group); buildFirstPerson(); if (field === 'real') real.setOpponent(opponent.group); else { const a = V3(START[me][0], 0, START[me][1]), b = V3(START[other(me)][0], 0, START[other(me)][1]); place(opponent, b, a); place(player, a, b); selfActor = createFighter(me, player.weapon); selfActor.visible = false; world.add(selfActor); }
    screen3('play'); setNet(''); const flat = field === 'cartoon'; show(E('radar'), flat); show(E('stick'), flat); show($('.jump', touchEl), flat); show($('.zoom', touchEl), flat); shout(''); for (const [id, n] of [['p1', me], ['p2', other(me)]]) { const e = E(id); e.className = 'em-side ' + (id === 'p2' ? 'r ' : '') + n; $('img', e).src = FACE(n); } drawBelt(); audio.music('battle'); lastTime = performance.now(); draw3D(); localLoaded = true;
    if (mode === 'ai') countdown(); else { shout(tr('Ready!', '¡Listo!'), tr('Waiting for the other phone…', 'Esperando el otro teléfono…'), 0); if (!isHost) sendNet('loaded', {matchId}); else if (peerLoaded) countdown(true); link?.ready(); const id = matchId; waitSince = performance.now(); readyTimer = setInterval(() => { if (!waiting || state !== 'game' || id !== matchId) return clearInterval(readyTimer); if (performance.now() - waitSince > 25000) { openLobby('duel'); lobbyAt = performance.now(); announce(); toast(tr('The other phone did not answer. Try again.', 'El otro teléfono no respondió. Intenten otra vez.'), 4000); return; } if (isHost) sendNet('load', {matchId, host: me, field}); else sendNet('loaded', {matchId}); }, 2500); }
  }
  let readyTimer = 0;
  function countdown(tell = false) { waiting = false; clearInterval(readyTimer); shout(''); countdownStart = performance.now(); countdownLast = 4; if (tell) sendNet('go', {matchId}); }
  function endMatch() {
    if (!match || match.over || state !== 'game') return; if (match.mine.pts === match.foe.pts && !match.golden) { match.golden = true; match.time = 0; shout(tr('Golden point!', '¡Punto de oro!'), tr('The next KO wins', 'El próximo KO gana'), 2400); sendNet('golden', {}); return; }
    match.over = true; clearHeld(); document.exitPointerLock?.(); audio.stop(); shout(tr('Time!', '¡Tiempo!'), '', 1500); audio.play('go'); if (mode === 'duel') { sendNet('end', {}); endTimer = setTimeout(closeDuel, 3000); } else endTimer = setTimeout(() => finish({[me]: match.mine, [other(me)]: match.foe}), 1500);
  }
  function closeDuel() { clearTimeout(endTimer); if (!match || state !== 'game' || match.sent) return; match.sent = true; const r = {[me]: match.mine, [other(me)]: peerFinal || match.foe}; lastResult = {matchId, r}; sendNet('result', lastResult); setTimeout(() => finish(r), 900); }
  function finish(r) { if (state !== 'game') return; const a = r.Enzo, b = r.Mathias, winner = a.pts === b.pts ? (a.ko === b.ko ? '' : a.ko > b.ko ? 'Enzo' : 'Mathias') : a.pts > b.pts ? 'Enzo' : 'Mathias'; stats.matches++; if (winner === me) stats.wins++; stats.best = Math.max(stats.best, r[me].pts); stats.history.unshift({winner, a: a.pts, b: b.pts, d: Date.now(), m: mode}); stats.history = stats.history.slice(0, 40); save(); podium(winner, r); }
  function podium(winner, r) {
    state = 'end'; real?.stop(); cinematicStart = performance.now(); screen3('end'); studio(); fighterRig = null; const w = winner || 'Enzo', l = other(w), a = createFighter(w, 'spark'), b = createFighter(l, 'spark'), ped = mesh(new THREE.CylinderGeometry(.52, .6, .34, 48), new THREE.MeshPhysicalMaterial({color: 0xffc62b, roughness: .25, metalness: .35, clearcoat: 1})); ped.position.set(-.42, .17, 0);
    a.position.set(-.42, .34, 0); a.rotation.y = .12; b.position.set(.62, 0, -.1); b.rotation.y = -.3; a.userData.motion.victory = true; b.userData.motion.aim = 0; b.userData.motion.expr = 'smile'; if (!winner) b.userData.motion.victory = true; world.add(a, b); menuActors = [a, b];
    trophy = new THREE.Group(); const gold = mat(0xffc738, .18, .88), pr = [[0, 0], [.2, 0], [.21, .05], [.07, .1], [.05, .22], [.1, .28], [.24, .4], [.29, .62], [.3, .74], [.27, .74], [.23, .5], [0, .36]].map(p => new THREE.Vector2(p[0], p[1])), cup = mesh(new THREE.LatheGeometry(pr, 40), gold, trophy); cup.material.side = THREE.DoubleSide; for (const s of [-1, 1]) mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.28, .68], [.42, .7], [.43, .54], [.24, .46]].map(p => V3(s * p[0], p[1], 0))), 24, .022, 8), gold, trophy); trophy.scale.setScalar(.5); trophy.position.set(.14, 0, .62); world.add(trophy);
    E('title').textContent = winner ? tr(winner + ' wins!', '¡Ganó ' + winner + '!') : tr('It’s a tie!', '¡Empate!'); audio.play('win'); audio.music('win'); setTimeout(() => audio.say(winner ? tr(winner + ' is the champion!', '¡' + winner + ' ganó la partida! ¡' + winner + ' es el campeón!') : tr('It is a tie!', '¡Empate! ¡Otra vez!')), 700);
    const c = n => '<div><small>' + n + '</small><b style="color:' + (n === 'Enzo' ? '#59d0ff' : '#ff9a4d') + '">' + Number(r[n].pts) + '</b><small>' + Number(r[n].ko) + ' KO · ' + tr('streak', 'racha') + ' ' + Number(r[n].best || 0) + '</small></div>'; E('result').innerHTML = '<div class="in"><div class="em-final">' + c('Enzo') + '<em>' + tr('POINTS', 'PUNTOS') + '</em>' + c('Mathias') + '</div>' + (mode === 'duel' ? tally() : '') + '<div class="em-row"><button class="em-big go" data-action="rematch">' + tr('Play again', 'Otra vez') + '</button><button class="em-big blue go" data-action="lobby">' + tr('Change', 'Cambiar') + '</button></div></div>'; show(E('exit'), true); setTimeout(() => { if (state === 'end') show(E('result'), true); }, 1600);
  }
  function updatePodium(dt, t) { const e = (performance.now() - cinematicStart) / 1000, wide = wideView(); menuActors.forEach(a => animate(a, t / 1000)); if (trophy) trophy.rotation.y += dt * 1.2; const s = reduced ? 0 : Math.sin(e * .5) * .7; camera.fov = 36; camera.updateProjectionMatrix(); camera.position.set(s, 1.3, wide ? 4.9 : 6.9 * Math.max(1, .5 / camera.aspect)); camera.lookAt(0, wide ? .82 : .62, 0); if (rand() < dt * 5) for (let i = 0; i < 6; i++) fx.pt.emit({p: V3((rand() - .5) * 4.5, 3.1, (rand() - .5) * 2), v: V3((rand() - .5) * 1.2, -.4, rand() - .5), life: 3, size: .09, to: .07, color: [0xffd23c, 0x59d0ff, 0xff7a4a, 0x7dff9a, 0xff7ad1][Math.floor(rand() * 5)], add: .2, glow: 1.2, grav: .9, drag: .8, spin: 9, kind: i % 2 ? 'star' : 'soft'}); }

  /* ---------- movement ---------- */
  /** Never leave a player inside a wall: step out to the nearest free spot. */
  function setFree(p) { const q = tmpV.clone(); for (let r = .3; r < 5; r += .3) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; q.set(p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r); q.y = groundHeight(q.x, q.z); if (!collides(q, 1.5)) { p.copy(q); return true; } } return false; }
  /** While you are dizzy the camera steps out and circles your own character. */
  function koCamera(dt) { if (!selfActor?.visible) { syncCamera(); return; } player.seeA += dt * .55; const c = player.pos.clone().add(V3(0, .75, 0)), d = V3(Math.sin(player.seeA), .42, Math.cos(player.seeA)).normalize(), h = rayWorld(c, d, 3, false), L = h ? Math.max(.9, h.distance - .25) : 2.8; camera.position.lerp(c.addScaledVector(d, L), 1 - Math.exp(-9 * dt)); camera.fov = lerp(camera.fov, 58, 1 - Math.exp(-6 * dt)); camera.updateProjectionMatrix(); camera.lookAt(player.pos.x, player.pos.y + .62, player.pos.z); camera.updateMatrixWorld(); }
  function updatePlayer(dt) {
    if (player.down) { player.speed = lerp(player.speed, 0, 1 - Math.exp(-8 * dt)); settleView(dt); updateWeaponPose(dt); koCamera(dt); return; }
    if (collides(player.pos, player.height)) setFree(player.pos);
    const forward = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y, side = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x, sprint = (keys.ShiftLeft || keys.ShiftRight || (Math.hypot(joy.x, joy.y) > .93 && forward > .55)) && !aiming, turbo = player.buff.turbo > elapsed ? 1.4 : 1, slow = player.slow > elapsed ? .55 : 1, speed = (aiming ? 3.2 : sprint ? 6.8 : 4.6) * turbo * slow, len = Math.max(1, Math.hypot(forward, side)), sy = Math.sin(yaw), cy = Math.cos(yaw), moving = Math.abs(forward) + Math.abs(side) > .05;
    // Weight: legs push off and settle instead of switching speed on and off.
    const grip = player.onGround ? (moving ? 11 : 8.5) : 2.2, k = 1 - Math.exp(-grip * dt); player.mx = lerp(player.mx, (side * cy - forward * sy) / len * speed, k); player.mz = lerp(player.mz, (-side * sy - forward * cy) / len * speed, k);
    const oldY = player.pos.y, ox = player.pos.x, oz = player.pos.z; moveEntity(player.pos, player.mx * dt, player.mz * dt, player.height); const gx = (player.pos.x - ox) / Math.max(dt, .001), gz = (player.pos.z - oz) / Math.max(dt, .001); if (Math.abs(gx) < Math.abs(player.mx) * .3) player.mx = gx; if (Math.abs(gz) < Math.abs(player.mz) * .3) player.mz = gz; player.speed = lerp(player.speed, Math.hypot(gx, gz), 1 - Math.exp(-14 * dt));
    if (!player.onGround || player.vel.y > 0) { player.vel.y -= 18 * dt; player.pos.y = oldY + player.vel.y * dt; const floor = groundHeight(player.pos.x, player.pos.z); if (player.pos.y <= floor) { player.dipV = Math.max(-1.6, player.vel.y * .2); player.pos.y = floor; player.vel.y = 0; player.onGround = true; audio.play('step'); } } else player.pos.y = groundHeight(player.pos.x, player.pos.z);
    if (player.onGround && player.speed > .5) { const was = Math.floor(bob / Math.PI); bob += player.speed * dt * (sprint ? 1.6 : 1.95); if (Math.floor(bob / Math.PI) !== was) audio.play('step'); }
    player.roll = lerp(player.roll, -(player.mx * cy - player.mz * sy) / 7.4 * .03, 1 - Math.exp(-8 * dt)); settleView(dt); for (const d of doors) if (!d.open && Math.hypot(player.pos.x - d.pivot.position.x, player.pos.z - d.pivot.position.z) < 2.4) { d.open = true; d.target = d.base - Math.PI / 2; audio.play('door', d.pivot.position); }
    const zoom = aiming && !(reloadEnd > elapsed) ? (weapons[player.weapon].zoom || 48) : sprint && player.speed > 5.5 ? 76 : 69; camera.fov = lerp(camera.fov, zoom, 1 - Math.exp(-11 * dt)); camera.updateProjectionMatrix(); syncCamera(); updateWeaponPose(dt); trigger();
  }
  function trigger() { if (reloadEnd && elapsed >= reloadEnd) { reloadEnd = 0; player.ammo[player.weapon] = weapons[player.weapon].mag; audio.play('ready'); } const w = weapons[player.weapon], on = real?.on ? real.aimed() : onTarget(w); E('cross').classList.toggle('on', on); watchScore(); if (firing || (options.autoFire && on)) fireWeapon(); }
  let aimAt = 0, aimOn = false;
  function onTarget(w) { if (elapsed - aimAt < .09) return aimOn; aimAt = elapsed; if (!opponent.group.visible || opponent.down) return aimOn = false; const o = camera.getWorldPosition(V3()), d = camera.getWorldDirection(V3()), to = chest().sub(o), l = to.length(); if (l > w.range || d.dot(to.divideScalar(l)) < Math.cos(.05 + .55 / Math.max(3, l))) return aimOn = false; const h = rayWorld(o, to, l + .5, true); return aimOn = !!h?.object.userData.fighter; }
  function lookScale() { let k = camera ? camera.fov / 69 : 1; if (touch && options.assist && aimOn) k *= .55; return k; }
  function jump() { if (player && state === 'game' && !frozen() && player.onGround && !player.down && !real?.on) { player.vel.y = 6.4; player.onGround = false; audio.play('jump'); } }

  /* ---------- computer player ---------- */
  function updateAI(dt) {
    const cfg = LEVELS[options.level] || LEVELS.Easy, o = opponent, mo = o.group.userData.motion; if (o.down) { if (elapsed > o.upAt) { o.down = false; mo.down = false; o.hp = 100; place(o, spawnFor(player.pos), player.pos); setFighterGun(o.group, o.weapon = weaponKeys[Math.floor(rand() * weaponKeys.length)]); o.group.userData.status.shield = 1.6; } return; }
    if (elapsed - (o.hurtAt || -9) > 6 && o.hp < 100) o.hp = Math.min(100, o.hp + 9 * dt); const w = weapons[o.weapon] || weapons.plasma, to = player.pos.clone().sub(o.pos), dist = to.length(), eye = o.pos.clone().add(V3(0, 1.3, 0));
    if (elapsed - (o.lookAt || 0) > .12) { o.lookAt = elapsed; let sees = false; if (dist < 60 && !player.down) { const d = player.pos.clone().add(V3(0, 1.1, 0)).sub(eye), l = d.length(), h = rayWorld(eye, d.normalize(), l, false); sees = !h || h.distance > l - 1; } if (sees && !o.seen) o.lastShot = elapsed + cfg.reaction - cfg.cooldown; o.seen = sees; }
    const want = o.weapon === 'dragon' ? 6 : o.weapon === 'ice' ? 9 : 15;
    if (elapsed - o.lastThink > cfg.reaction + .2) { o.lastThink = elapsed; if (!o.seen) { let goal = player.pos; const n = items.filter(q => q.on).sort((a, b) => a.g.position.distanceTo(o.pos) - b.g.position.distanceTo(o.pos))[0]; if (n && n.g.position.distanceTo(o.pos) < 16) goal = n.g.position; const still = o.pos.distanceTo(o.was || goal) < .35; o.was = o.pos.clone(); let np = findPath(o.pos, goal); if (!np.length || (still && o.path.length)) { const r = waypoints[Math.floor(rand() * waypoints.length)]; np = elapsed < (o.roam || 0) ? o.path : findPath(o.pos, r.pos); if (elapsed >= (o.roam || 0)) o.roam = elapsed + 5; } else if (elapsed < (o.roam || 0)) np = o.path; if (np.join() !== o.path.join()) { o.path = np; o.pathAt = 0; } } else o.path = []; }
    const mv = V3(); if (o.seen) { const d = to.normalize(); o.targetYaw = Math.atan2(d.x, d.z); if (dist > want + 3) mv.copy(d); else if (dist < want * .45) mv.copy(d).multiplyScalar(-.7); mv.add(V3(d.z, 0, -d.x).multiplyScalar(Math.sin(elapsed * .8 + o.group.id) > 0 ? .8 : -.8)); const cd = Math.max(w.rate, cfg.cooldown * (w.auto ? .55 : 1.2)); if (elapsed - o.lastShot > cd && dist < w.range) { o.lastShot = elapsed; aiShoot(o, w, cfg, eye); } }
    else if (o.path.length) { const n = waypoints[o.path[o.pathAt]]; if (n) { mv.copy(n.pos).sub(o.pos); mv.y = 0; if (mv.length() < 1.3) o.pathAt = Math.min(o.pathAt + 1, o.path.length - 1); else o.targetYaw = Math.atan2(mv.x, mv.z); } }
    if (mv.lengthSq()) mv.normalize(); o.mv.lerp(mv, 1 - Math.exp(-6 * dt)); const sp = cfg.speed * (o.group.userData.status.ice > 0 ? .5 : 1); if (o.mv.lengthSq() > .0004) moveEntity(o.pos, o.mv.x * sp * dt, o.mv.z * sp * dt); o.group.rotation.y = lerpAngle(o.group.rotation.y, o.targetYaw, 1 - Math.exp(-8 * dt)); mo.aim = o.seen || elapsed - o.lastShot < 1.2 ? 1 : .25; mo.pitch = lerp(mo.pitch, o.seen ? Math.atan2(player.pos.y + 1.1 - o.pos.y - 1.15, Math.max(1, dist)) : 0, 1 - Math.exp(-8 * dt));
  }
  function aiShoot(o, w, cfg, eye) {
    const d = player.pos.clone().add(V3(0, .95, 0)).sub(eye).normalize(); d.x += (rand() - .5) * cfg.spread * 2; d.y += (rand() - .5) * cfg.spread; d.z += (rand() - .5) * cfg.spread * 2; d.normalize(); const m = foeMuzzle(); audio.play('shot', eye, o.weapon); if (o.group.userData.P) o.group.userData.P.kick = 1; if (w.mode === 'orb' || w.mode === 'rocket') { launch(o.weapon, w, eye, m, d, false); return; }
    const dirs = [d]; for (let i = 1; i < w.pellets; i++) dirs.push(d.clone().add(V3((rand() - .5) * w.spread * 2, (rand() - .5) * w.spread * 2, (rand() - .5) * w.spread * 2)).normalize()); let dmg = 0;
    const ends = dirs.map(q => { const h = rayWorld(eye, q, w.range, false), l = h ? h.distance : w.range, p = player.pos.clone().add(V3(0, .9, 0)).sub(eye).dot(q); if (p > 0 && p < l && eye.clone().addScaledVector(q, p).sub(player.pos).setY(0).length() < (w.mode === 'flame' ? 1 : .45)) { dmg += w.damage; return eye.clone().addScaledVector(q, Math.max(.5, p - .5)); } return h ? h.point : eye.clone().addScaledVector(q, l); }); fx.shoot(o.weapon, m, ends.map(e => e.clone().sub(m).normalize()), ends); if (dmg) hurt(dmg * cfg.damage * (w.mode === 'flame' ? 2.2 : 1), o.weapon);
  }

  /* ---------- one phone against the other ---------- */
  async function duel() {
    const my = ++duelRun; stayAwake(); searchAt = performance.now(); openLobby('duel'); connection = 'searching'; remotePeer = null; netNote = ''; clearTimeout(lostTimer); refreshLobby(); searching(); freshen();
    try { if (!link) { const m = await import('./arena-link.js?v=4'); link ||= m.createLink({onStatus: linkStatus, onPeer: linkUp, onLost: linkLost, onBack: linkBack, onMessage: onNet, holding: () => state === 'game' || state === 'end'}); } } catch (e) { console.warn('Arena link', e); if (my === duelRun) { connection = 'idle'; netNote = 'offline'; refreshLobby(); setNet(tr('No internet', 'Sin internet'), 'bad'); } return; }
    if (my !== duelRun || mode !== 'duel' || !active) return; link.play('family'); clearInterval(syncTimer); syncTimer = setInterval(sync, 1000);
  }
  /** The screen must not lock while the other phone is looking for this one. */
  let awake = null; async function stayAwake(on = true) { try { if (!on) { const w = awake; awake = null; await w?.release(); return; } if (awake && !awake.released) return; awake = await navigator.wakeLock?.request('screen') || null; } catch (_) { awake = null; } }
  const searching = () => setNet(tr('Looking for the other phone…', 'Buscando el otro teléfono…'));
  /** A phone still running an older copy of the game updates itself before playing. */
  async function freshen() { try { const t = await (await fetch('index.html', {cache: 'no-store'})).text(), v = +(t.match(/enzo-mathias\.js\?v=(\d+)/)?.[1] || 0); if (!VERSION || v <= VERSION || state !== 'lobby' || remotePeer || sessionStorage.kwArenaUp === String(v)) return; sessionStorage.kwArenaUp = String(v); sessionStorage.kwArenaGo = '1'; link?.stop(true); location.hash = 'arena'; location.reload(); } catch (_) {} }
  function linkStatus(s, x = {}) {
    if (mode !== 'duel') return;
    if (s === 'linked') { connection = 'connected'; if (state !== 'game') setNet(x.direct ? tr('Connected directly', 'Conexión directa') : tr('Connected', 'Conectados'), 'ok'); return; }
    if (s === 'idle') { connection = 'idle'; remotePeer = null; refreshLobby(); setNet(tr('Search paused', 'Búsqueda en pausa')); return; }
    if (s === 'searching') { connection = 'searching'; const n = x.old ? 'old' : x.update ? 'update' : ['old', 'update', 'alone'].includes(netNote) ? netNote : ''; if (n !== netNote) { netNote = n; refreshLobby(); } if (state === 'lobby') { if (x.online === false) setNet(tr('Connecting to the internet…', 'Conectando a internet…')); else searching(); } }
  }
  function linkUp(info) {
    if (mode !== 'duel' || !active) { link.stop(true); return; } // never answer from a closed game
    isHost = info.host; remotePeer = info.id; peerName = info.name || ''; connection = 'connected'; helloIn = 0; peerCam = 0; peerReady = peerLoaded = startAsked = false; peerAt = 'lobby'; peerSince = performance.now(); netNote = ''; clearTimeout(lostTimer); if (!renderer) link.hold(12000); if (state !== 'lobby') openLobby('duel');
    lobbyAt = performance.now(); lobbyLeft = LOBBY_WAIT; announce(); vibrate([30, 40, 60]); audio.play('link'); refreshLobby(); clearInterval(lobbyTimer); lobbyTimer = setInterval(lobbyTick, 250); if (field === 'real') cameraOn(true);
  }
  /** Everything the other phone must know. Sent at once on a change, and again every second so nothing can stay out of step. */
  const helloData = extra => ({i: ++helloOut, me, w: options.weapon, cam: myCam, rdy: renderer ? 1 : 0, at: state, id: matchId, f: field, fr: fieldRev, left: isHost ? lobbyLeft : -1, ...extra});
  function announce(extra) { sendNet('hello', helloData(extra)); }
  function sync() {
    if (mode === 'duel' && connection === 'searching' && state === 'lobby' && !netNote && link?.online && performance.now() - searchAt > 9000) { netNote = 'alone'; refreshLobby(); }
    if (mode !== 'duel' || !remotePeer || !link || connection !== 'connected') return; link.send('hello', helloData()); const away = performance.now() - peerSince > 3500;
    if (peerAt === 'lobby' && away && ((state === 'game' && !waiting) || state === 'end')) { openLobby('duel'); lobbyAt = performance.now(); announce(); }
  }
  function onHello(d) {
    if (!(d.i > helloIn)) return; helloIn = d.i; const was = [peerWeapon, peerCam, field, me, peerReady].join(); if (weapons[d.w] || !weaponKeys.length) peerWeapon = d.w || peerWeapon; peerCam = Math.round(safeNumber(d.cam, 0, 0, 4)); peerReady = !!d.rdy; if (peerAt !== d.at) { peerAt = String(d.at); peerSince = performance.now(); }
    const fr = safeNumber(d.fr, 0, 0, 1e6); if (['cartoon', 'real'].includes(d.f) && (fr > fieldRev || (!isHost && fr === fieldRev && d.f !== field))) setField(d.f, fr, true);
    if (state === 'lobby' && d.me === me && (d.take || !isHost)) { me = other(me); buildLobby(); toast(tr('You play as ', 'Juegas con ') + me); announce(); }
    if (d.more && isHost) moreTime(); if (!isHost && d.left >= 0) lobbyAt = performance.now() - (LOBBY_WAIT - d.left) * 1000;
    if (isHost && state === 'end' && d.at === 'game' && lastResult && d.id === lastResult.matchId) sendNet('result', lastResult); if (state === 'lobby' && was !== [peerWeapon, peerCam, field, me, peerReady].join()) refreshLobby();
  }
  function setField(f, rev, remote = false) { field = f; fieldRev = rev; if (!remote) { options.field = f; save(); } lobbyAt = performance.now(); if (state !== 'lobby') return; if (f === 'real') { if (myCam !== 1 && myCam !== 2 && (mode !== 'duel' || remotePeer || !remote)) cameraOn(remote); } else cameraOff(); }
  function moreTime() { if (lobbyLeft < 7) { lobbyLeft = 7; lobbyAt = performance.now() - (LOBBY_WAIT - 7) * 1000; } }
  const lobbyOk = () => !!renderer && peerReady && peerAt === 'lobby' && (field !== 'real' || (myCam === 1 && peerCam === 1));
  function lobbyTick() {
    if (state !== 'lobby' || mode !== 'duel' || !remotePeer || connection !== 'connected') return; const ok = lobbyOk(); if (!ok) lobbyAt = performance.now(); lobbyLeft = clamp(Math.ceil(LOBBY_WAIT - (performance.now() - lobbyAt) / 1000), 0, LOBBY_WAIT); const b = $('#em-left', section); if (b) b.textContent = lobbyLeft; if (isHost && ok && (lobbyLeft <= 0 || startAsked)) hostStart();
  }
  function hostStart() { startAsked = false; peerLoaded = false; matchId = 'm' + Date.now().toString(36); sendNet('load', {matchId, host: me, field}); startMatch(); }
  function linkLost(why) {
    if (mode !== 'duel') return; clearHeld();
    if (link.state === 'lost') { // in a match: wait for the other phone
      connection = 'lost'; if (state === 'game') { paused = true; shout(tr('Reconnecting…', 'Reconectando…'), tr('Waiting for the other phone', 'Esperando el otro teléfono'), 0); } else setNet(tr('Reconnecting…', 'Reconectando…'), 'bad'); clearTimeout(lostTimer); lostTimer = setTimeout(() => { if (connection === 'lost') duel(); }, 45000); return;
    }
    remotePeer = null; connection = 'searching'; searchAt = performance.now(); netNote = ''; clearInterval(lobbyTimer); clearTimeout(lostTimer); const msg = why === 'left' ? tr('The other player left', 'El otro jugador salió') : why === 'skip' ? tr('Looking for another phone…', 'Buscando otro teléfono…') : why === 'switch' ? tr('Another phone wants to play!', '¡Otro teléfono quiere jugar!') : tr('Connection lost. Looking again…', 'Se perdió la conexión. Buscando otra vez…');
    if (state === 'end') { toast(msg, 3000); return; } openLobby('duel'); searching(); toast(msg, 3000);
  }
  function linkBack() { clearTimeout(lostTimer); connection = 'connected'; lobbyAt = performance.now(); setNet(state === 'game' ? '' : tr('Connected', 'Conectados'), 'ok'); announce(); if (state === 'game') { paused = false; lastTime = performance.now(); shout(''); sendNet('hp', {hp: Math.round(player.hp)}); toast(tr('Back in the game!', '¡De vuelta en el juego!')); } else if (state === 'lobby') refreshLobby(); }
  function sendNet(name, data = {}) { if (mode !== 'duel' || !link || !remotePeer) return; link.send(name, data, name !== 'state' && (name !== 'fire' || link.direct)); }
  function onNet(name, d) {
    if (!d || typeof d !== 'object' || mode !== 'duel') return; const playing = state === 'game' && match && opponent;
    switch (name) {
      case 'hello': onHello(d); break;
      case 'start': startAsked = true; lobbyTick(); break;
      case 'load': { const id = String(d.matchId); if (id === matchId && state === 'game') { if (localLoaded) sendNet('loaded', {matchId}); return; } if (id === loadingId) return; loadingId = id; isHost = false; if (['cartoon', 'real'].includes(d.field)) field = d.field; if (NAMES.includes(d.host)) me = other(d.host); link.hold(12000); (renderer ? Promise.resolve(true) : ensureEngine()).then(ok => { loadingId = ''; if (!ok || !remotePeer) return; if (field === 'real' && myCam !== 1) { openLobby('duel'); announce(); return; } matchId = id; startMatch(); }); break; }
      case 'loaded': if (isHost && d.matchId === matchId) { peerLoaded = true; if (localLoaded && state === 'game') { if (waiting) countdown(true); else sendNet('go', {matchId}); } } break;
      case 'go': if (playing && waiting) countdown(); break;
      case 'state': {
        if (!playing) return; if (weapons[d.w]) peerWeapon = d.w; setFighterGun(opponent.group, peerWeapon); if (Array.isArray(d.s)) { match.foe.pts = safeNumber(d.s[0], 0, 0, 1e6); match.foe.ko = safeNumber(d.s[1], 0, 0, 999); match.foe.best = safeNumber(d.s[2], 0, 0, 999); } if (!isHost && Number.isFinite(d.t) && !match.golden && match.time < MATCH && Math.abs(match.time - d.t) > .4) match.time = clamp(d.t, .05, MATCH);
        const st = opponent.group.userData.status; st.shield = d.f & 1 ? .5 : 0; if (d.f & 2) st.power = .5; if (d.f & 4) st.ice = Math.max(st.ice, .3); if (field !== 'cartoon' || !Array.isArray(d.p) || d.p.length !== 3 || !d.p.every(Number.isFinite)) return;
        const p = V3(clamp(d.p[0], -54, 54), clamp(d.p[1], 0, 8), clamp(d.p[2], -47, 47)), b = opponent.buf ||= [], last = b.at(-1), at = safeNumber(d.c, 0); if (last && at <= last.c) return; const q = {p, y: safeNumber(d.r?.[0], 0) % (Math.PI * 2) + Math.PI, x: safeNumber(d.r?.[1], 0, -1.45, 1.45), c: at, at: performance.now()}; if (last && p.distanceTo(last.p) > 5) { b.length = 0; opponent.pos.copy(p); } b.push(q); if (b.length > 12) b.shift(); break; }
      case 'fire': if (playing && !waiting) remoteFire(d); break;
      case 'hit': if (playing) hurt(safeNumber(d.d, 0, 0, 260), String(d.w)); break;
      case 'hp': if (!playing) return; opponent.hp = safeNumber(d.hp, opponent.hp, 0, 100); if (d.ko && !opponent.down) { opponent.down = true; opponent.group.userData.motion.down = true; iKO(); } if (d.up) { opponent.down = false; opponent.group.userData.motion.down = false; } break;
      case 'grab': if (playing && isHost && items[d.i]?.on) { setItem(d.i, false); sendNet('item', {i: d.i, on: 0, you: 1}); } break;
      case 'item': if (playing && items[d.i]) { setItem(d.i, !!d.on); if (d.you) applyItem(items[d.i].type); } break;
      case 'golden': if (playing) { match.golden = true; match.time = 0; shout(tr('Golden point!', '¡Punto de oro!'), tr('The next KO wins', 'El próximo KO gana'), 2400); } break;
      case 'end': if (playing) { match.over = true; clearHeld(); audio.stop(); audio.play('go'); shout(tr('Time!', '¡Tiempo!'), '', 1500); sendNet('final', {s: match.mine}); } break;
      case 'final': if (playing && isHost && d.s) { peerFinal = {pts: safeNumber(d.s.pts, 0, 0, 1e6), ko: safeNumber(d.s.ko, 0, 0, 999), best: safeNumber(d.s.best, 0, 0, 999)}; closeDuel(); } break;
      case 'result': if (playing && (!d.matchId || d.matchId === matchId) && d.r?.Enzo && d.r?.Mathias) finish(d.r); break;
      case 'rematch': rematchPeer = true; if (rematchMine) { if (isHost) hostStart(); } else { toast(tr('The other player wants to play again!', '¡El otro jugador quiere jugar otra vez!'), 4000); $('[data-action=rematch]', section)?.animate?.([{transform: 'scale(1)'}, {transform: 'scale(1.07)'}, {transform: 'scale(1)'}], {duration: 600, iterations: 6}); } break;
      case 'lobby': if (state === 'end' || state === 'game') { openLobby('duel'); lobbyAt = performance.now(); announce(); } break;
    }
  }
  function remoteFire(d) {
    const w = weapons[d.w]; if (!w) return; const P = opponent.group.userData.P; if (P) P.kick = 1; if (real?.on) { audio.play('shot', null, d.w); real.remoteFire(d.w); return; } if (!Array.isArray(d.d) || !Array.isArray(d.o) || d.o.length !== 3 || !d.o.every(Number.isFinite)) return;
    const o = V3(...d.o), m = foeMuzzle(), dirs = d.d.slice(0, 8).filter(a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite)).map(a => V3(...a).normalize()); if (!dirs.length) return; audio.play('shot', o, d.w); if (w.mode === 'orb' || w.mode === 'rocket') { launch(d.w, w, o, m, dirs[0], false); return; }
    const ends = dirs.map(q => { const h = rayWorld(o, q, w.range, false); return h ? h.point : o.clone().addScaledVector(q, w.range); }); fx.shoot(d.w, m, ends.map(e => e.clone().sub(m).normalize()), ends);
  }
  /** Plays the other phone's movement a moment late and blends between updates, so it always looks fluid. */
  function updateRemote(dt) {
    const o = opponent, mo = o.group.userData.motion, b = o.buf; mo.aim = 1; if (!b?.length) return; const last = b.at(-1), off = last.at - last.c * 1000; o.off = o.off === undefined || Math.abs(off - o.off) > 1500 ? off : off < o.off ? lerp(o.off, off, .5) : lerp(o.off, off, 1 - Math.exp(-.6 * dt)); const t = (performance.now() - o.off) / 1000 - (link?.direct ? .11 : .24);
    let i = b.length - 1; while (i > 0 && b[i - 1].c > t) i--; const n = b[i], a = b[i - 1], k = a ? clamp((t - a.c) / Math.max(.001, n.c - a.c), 0, 1) : 1, p = a ? a.p.clone().lerp(n.p, k) : n.p.clone(); if (i === b.length - 1 && t > n.c && a) p.addScaledVector(n.p.clone().sub(a.p), Math.min(.12, t - n.c) / Math.max(.03, n.c - a.c)); o.pos.lerp(p, 1 - Math.exp(-26 * dt)); if (!o.down) o.group.rotation.y = lerpAngle(o.group.rotation.y, a ? lerpAngle(a.y, n.y, k) : n.y, 1 - Math.exp(-24 * dt)); mo.pitch = lerp(mo.pitch, a ? lerp(a.x, n.x, k) : n.x, 1 - Math.exp(-20 * dt));
  }
  function networkTick(dt) { if (mode !== 'duel' || !remotePeer) return; netClock -= dt; if (netClock > 0) return; netClock = link?.direct ? 1 / 24 : 1 / 10; sendState(); }
  function sendState() { const r = v => +v.toFixed(3); sendNet('state', {c: r(performance.now() / 1000), p: field === 'cartoon' ? player.pos.toArray().map(r) : 0, r: [r(yaw), r(pitch)], w: player.weapon, s: [match.mine.pts, match.mine.ko, match.mine.best || 0], t: r(match.time), f: (shieldOn() ? 1 : 0) | (player.buff.power > elapsed ? 2 : 0) | (player.slow > elapsed ? 4 : 0)}); }

  /* ---------- real world: the camera stays on this phone ---------- */
  // Turn sensors need a tap on iPhone. Without them the game still works; the avatar just follows a little later.
  let motionAsked = false; async function askMotion() { if (motionAsked) return; const q = globalThis.DeviceMotionEvent?.requestPermission; if (!q) { motionAsked = true; return; } try { await q.call(globalThis.DeviceMotionEvent); motionAsked = true; } catch (_) {} }
  function camChanged() { if (state === 'lobby') refreshLobby(); announce(); }
  function cameraOff() { camRun++; real?.stop(true); if (camPrev) camPrev.srcObject = null; if (myCam) { myCam = 0; announce(); } }
  async function cameraOn(auto = false) {
    if (myCam === 1 || myCam === 2) return; const my = ++camRun, gone = () => my !== camRun || field !== 'real'; myCam = 2; camChanged();
    try {
      if (!auto) await askMotion(); if (!await ensureEngine()) throw new Error('engine');
      if (!real) { const m = await import('./arena-real.mjs?v=2'); real = new m.RealWorld({PX, renderer, video: E('video'), stage, touch, onHit: (dmg, head, type) => iHit(dmg, head, type), onBoom: () => { audio.play('boom'); vibrate(60); }, onStatus: s => { const f = E('find'), t = s === 'search' ? tr('Look for the other player', 'Busca al otro jugador') : s === 'camera' ? tr('Turning the camera back on…', 'Encendiendo la cámara otra vez…') : s; show(f, !!s && state === 'game'); if (f.textContent !== t) f.textContent = t; }}); }
      await real.openCamera(); if (gone()) { real.stop(true); return; } camPicture(); // the picture shows at once
      link?.hold(15000); await real.prepare(); link?.ready(); if (gone()) { real.stop(true); return; } myCam = 1; camChanged();
    } catch (e) {
      link?.ready(); if (my !== camRun) return; console.warn('Arena camera', e?.name, e?.message); real?.stop(true); myCam = e?.name === 'NotAllowedError' ? 3 : 4; camChanged();
      if (!auto) toast(e?.name === 'NotAllowedError' ? tr('The camera is not allowed. Allow it and try again.', 'La cámara no tiene permiso. Permítela e intenta otra vez.') : e?.name === 'NotFoundError' ? tr('This device has no camera', 'Este aparato no tiene cámara') : tr('The camera could not start. Try again.', 'No se pudo encender la cámara. Intenta de nuevo.'), 5000);
    }
  }
  /** Live picture inside the lobby, so everyone can see the camera is on. */
  function camPicture() { const slot = $('#em-camslot', section); if (!slot || !real?.stream) return; if (!camPrev) { camPrev = document.createElement('video'); camPrev.muted = camPrev.autoplay = camPrev.playsInline = true; camPrev.setAttribute('playsinline', ''); camPrev.setAttribute('muted', ''); } if (camPrev.srcObject !== real.stream) camPrev.srcObject = real.stream; if (camPrev.parentNode !== slot) slot.append(camPrev); camPrev.play().catch(() => {}); }

  /* ---------- screen ---------- */
  const hc = {}, put = (k, el, f, v) => { if (hc[k] !== v) { hc[k] = v; f(el, v); } };
  function updateHUD() {
    if (!player || !match) return; const txt = (e, v) => e.textContent = v, wid = (e, v) => { e.style.width = v + '%'; e.style.background = v < 35 ? '#ff6b5e' : ''; }; [['p1', match.mine], ['p2', match.foe]].forEach(([id, m], i) => { const e = E(id), b = $('b', e), gap = m.pts - shown[i]; if (gap) shown[i] = Math.abs(gap) < 3 ? m.pts : Math.round(shown[i] + gap * .22 + Math.sign(gap)); put('a' + i, b, txt, shown[i]); if (hc['r' + i] !== m.pts) { if (m.pts > (hc['r' + i] || 0)) { b.classList.remove('up'); void b.offsetWidth; b.classList.add('up'); } hc['r' + i] = m.pts; } put('n' + i, $('s', e), txt, m.ko); put('q' + i, e, (x, v) => x.classList.toggle('lead', v), m.pts > (i ? match.mine : match.foe).pts); }); put('c', $('u', E('p1')), wid, Math.round(player.hp)); put('d', $('u', E('p2')), wid, Math.round(opponent.hp));
    const s = Math.max(0, Math.ceil(match.time)); put('e', E('timer'), txt, match.golden ? tr('Golden!', '¡Oro!') : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')); put('f', E('timer'), (e, v) => e.classList.toggle('hot', v), s <= 15 && !match.golden);
    const w = weapons[player.weapon], rl = reloadEnd > elapsed, k = rl ? 1 - (reloadEnd - elapsed) / w.reload : player.ammo[player.weapon] / w.mag; put('g', $('.fg', touchEl), (e, v) => e.style.strokeDashoffset = v, Math.round(289 * (1 - k))); put('i', $('span', E('ammo')), txt, rl ? '···' : player.ammo[player.weapon]); put('j', $('small', E('ammo')), txt, pick(w.name));
    const bf = ['shield', 'turbo', 'power'].filter(n => player.buff[n] > elapsed).map(n => n + Math.ceil(player.buff[n] - elapsed)).join(); put('k', E('buffs'), (e, v) => e.innerHTML = v.split(',').filter(Boolean).map(q => { const n = q.replace(/\d+$/, ''); return '<span style="--c:' + ITEM[n].css + '">' + pick(ITEM[n].name) + ' ' + q.match(/\d+$/)[0] + '</span>'; }).join(''), bf);
    put('l', E('hint'), (e, v) => { e.hidden = !v; e.textContent = tr('Click to look around · WASD to move', 'Haz clic para mirar · WASD para moverte'); }, !touch && !paused && document.pointerLockElement !== renderer?.domElement && !real?.on);
  }
  let radarBase = null, radarSkip = 0;
  function drawRadarBase(){radarBase=document.createElement('canvas');radarBase.width=560;radarBase.height=500;const k=radarBase.getContext('2d');k.fillStyle='rgba(120,190,220,.16)';k.fillRect(0,50,560,32);k.fillRect(284,85,27,310);k.fillStyle='rgba(50,170,210,.3)';k.fillRect(0,410,450,30);k.fillStyle='rgba(205,232,245,.62)';for(const c of colliders){const b=c.box;if(b.max.x-b.min.x>90||b.max.z-b.min.z>90||b.max.y<.5||c.kind==='door'||c.kind==='glass')continue;k.fillRect((b.min.x+56)*5,(b.min.z+50)*5,Math.max(2,(b.max.x-b.min.x)*5),Math.max(2,(b.max.z-b.min.z)*5));}}
  function drawRadar() {
    if (!radarBase || ++radarSkip % 3) return; const c = E('radar'), k = c.getContext('2d'), R = 130, z = .8; k.clearRect(0, 0, 260, 260); k.save(); k.beginPath(); k.arc(R, R, R - 3, 0, 7); k.clip(); k.fillStyle = 'rgba(12,30,66,.72)'; k.fillRect(0, 0, 260, 260); k.translate(R, R); k.rotate(yaw); k.save(); k.scale(z, z); k.drawImage(radarBase, -(player.pos.x + 56) * 5, -(player.pos.z + 50) * 5); k.restore();
    const dot = (x, y, r, col, edge) => { let a = (x - player.pos.x) * 5 * z, b = (y - player.pos.z) * 5 * z; const l = Math.hypot(a, b), m = R - 16; if (l > m) { if (!edge) return; a *= m / l; b *= m / l; } k.fillStyle = col; k.beginPath(); k.arc(a, b, r, 0, 7); k.fill(); };
    for (const q of items) if (q.on) dot(q.g.position.x, q.g.position.z, 7, ITEM[q.type].css); if (!opponent.down) { dot(opponent.pos.x, opponent.pos.z, 15, '#fff', true); dot(opponent.pos.x, opponent.pos.z, 11, opponent.character === 'Enzo' ? '#2fb4ff' : '#ff7a2a', true); } k.restore();
    k.fillStyle = '#ffe07a'; k.beginPath(); k.moveTo(R, R - 16); k.lineTo(R + 11, R + 11); k.lineTo(R, R + 5); k.lineTo(R - 11, R + 11); k.fill(); k.strokeStyle = 'rgba(255,255,255,.5)'; k.lineWidth = 5; k.beginPath(); k.arc(R, R, R - 3, 0, 7); k.stroke();
  }

  function pauseGame() { if (state !== 'game' || match?.over) return; if (mode === 'ai') paused = true; clearHeld(); document.exitPointerLock?.(); pauseEl.innerHTML = '<div class="em-card"><h2>' + tr('Pause', 'Pausa') + '</h2><button class="em-big go" data-action="resume">' + tr('Keep playing', 'Seguir jugando') + '</button><button class="em-big blue go" data-action="leave">' + tr('Leave the match', 'Salir de la partida') + '</button></div>'; pauseEl.hidden = false; }
  function resumeGame() { pauseEl.hidden = true; if (connection !== 'lost' || mode === 'ai') paused = false; lastTime = performance.now(); if (!touch) requestLock(); }
  const updateLockHint = () => {};
  function requestLock(){if(!renderer||touch||state!=='game'||paused||document.pointerLockElement===renderer.domElement)return;try{const p=renderer.domElement.requestPointerLock?.();if(p?.catch)p.catch(()=>updateLockHint());}catch(_){updateLockHint();}updateLockHint();}
  function leaveAll() { clearInterval(lobbyTimer); clearTimeout(lostTimer); clearTimeout(endTimer); if (link && mode === 'duel') link.stop(); remotePeer = null; connection = 'offline'; camRun++; duelRun++; stayAwake(false); myCam = peerCam = 0; clearInterval(syncTimer); clearInterval(readyTimer); if (camPrev) camPrev.srcObject = null; real?.stop(true); match = null; countdownStart = 0; waiting = false; }
  function mainMenu() { document.exitPointerLock?.(); leaveAll(); mode = 'ai'; me = options.me; clearHeld(); paused = false; if (renderer) buildMenuWorld(); else { state = 'menu'; renderMenu(); screen3('menu'); setNet(''); } }
  function exitGame() { leaveAll(); clearHeld(); paused = false; document.exitPointerLock?.(); audio.hidden(); document.body.classList.remove('arena-open'); dispatchEvent(new CustomEvent('kike:arena', {detail: {active: false}})); if (window.KWShell) { KWShell.go('games'); return; } section.classList.remove('show'); }

  section.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, a = d.action; audio.openVoice(); audio.unlock().then(() => { audio.apply(); if (!audio.timer && active) audio.music(state === 'game' ? 'battle' : state === 'end' ? 'win' : 'menu'); if (a || d.me || d.blaster || d.field || d.level) audio.play('tap'); }); if (field === 'real' && myCam && !motionAsked) askMotion();
    if (d.belt) { switchWeapon(d.belt); return; } if (d.me) { me = options.me = d.me; save(); buildLobby(); announce({take: 1, more: 1}); if (isHost) moreTime(); refreshLobby(); return; }
    if (d.blaster) { options.weapon = d.blaster; save(); if (previewActor) setFighterGun(previewActor, d.blaster); if (state === 'lobby') { announce({more: 1}); if (isHost) moreTime(); refreshLobby(); } else $$('[data-blaster]', panelBody).forEach(q => q.classList.toggle('on', q === b)); return; }
    if (d.field) { if (d.field !== field) { setField(d.field, fieldRev + 1); announce(); } else if (field === 'real' && myCam !== 1 && myCam !== 2) cameraOn(); refreshLobby(); return; } if (d.level) { options.level = d.level; save(); refreshLobby(); return; }
    switch (a) {
      case 'duel': duel(); break; case 'practice': openLobby('ai'); break; case 'blasters': if (await ensureEngine()) showBlasters(); break; case 'stats': showStats(); break; case 'settings': showSettings(); break; case 'camera': cameraOn(); break; case 'skip': link?.skip(); break;
      case 'start': if (mode === 'ai') startMatch(); else { b.disabled = true; startAsked = true; if (!isHost) sendNet('start', {}); lobbyTick(); } break;
      case 'back': if (!panel.hidden || state === 'end') mainMenu(); else exitGame(); break;
      case 'mute': options.muted = !options.muted; save(); audio.apply(); b.innerHTML = ico(options.muted ? 'mute' : 'sound'); if (options.muted) audio.stop(); else audio.music('menu'); break;
      case 'pause': pauseGame(); break; case 'resume': resumeGame(); break; case 'leave': mainMenu(); break; case 'retry': ensureEngine(true); break;
      case 'rematch': if (mode === 'ai') startMatch(); else if (!remotePeer) duel(); else { rematchMine = true; sendNet('rematch', {}); b.disabled = true; b.textContent = tr('Waiting…', 'Esperando…'); if (rematchPeer && isHost) hostStart(); } break;
      case 'lobby': if (mode === 'duel' && !remotePeer) duel(); else { openLobby(mode); if (mode === 'duel') { sendNet('lobby', {}); lobbyAt = performance.now(); announce(); } } break;
    }
  });
  section.addEventListener('input', e => { const k = e.target.dataset?.opt; if (!k) return; options[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? +e.target.value : e.target.value; if (k === 'quality') applyQuality(); if (k === 'lang') { save(); showSettings(); } audio.apply(); if (k === 'musicEnabled') { if (options.musicEnabled) audio.music('menu'); else audio.stop(); } save(); });

  function bindCanvas() {
    const c = renderer.domElement; let drag = null, spin = null; c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('pointerdown', e => { if (state === 'lobby' || state === 'preview') { spin = e.clientX; return; } if (state !== 'game' || paused || touch) return; e.preventDefault(); if (document.pointerLockElement !== c && !real?.on) { drag = {x: e.clientX, y: e.clientY}; requestLock(); } if (e.button === 0) { firing = true; fireWeapon(); } if (e.button === 2) aiming = true; });
    addEventListener('pointerup', e => { spin = drag = null; if (touch) return; if (e.button === 0) firing = false; if (e.button === 2) aiming = false; });
    addEventListener('pointermove', e => { if (spin !== null && previewActor && (state === 'lobby' || state === 'preview')) { previewActor.rotation.y += (e.clientX - spin) * .012; spin = e.clientX; previewActor.userData.held = performance.now(); return; } if (state !== 'game' || paused || touch || real?.on) return; const locked = document.pointerLockElement === c; if (!locked && !drag) return; const dx = locked ? e.movementX : e.clientX - drag.x, dy = locked ? e.movementY : e.clientY - drag.y, s = options.sensitivity * .0022 * lookScale(); yaw -= dx * s; pitch = clamp(pitch - dy * s, -1.4, 1.4); if (!locked) drag = {x: e.clientX, y: e.clientY}; });
    document.addEventListener('pointerlockchange', () => { const locked = document.pointerLockElement === c; if (locked) { hadPointerLock = true; drag = null; } else { const loss = hadPointerLock; hadPointerLock = false; if (loss && !touch && state === 'game' && !paused && !match?.over && active) pauseGame(); } });
  }
  addEventListener('keydown', e => { if (!active || !section.classList.contains('show') || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName || '')) return; keys[e.code] = true; if (state !== 'game') return; if (/^(Space|Arrow|Key[WASDR]|Digit[1-6])/.test(e.code)) e.preventDefault(); if (e.code === 'Space') jump(); if (e.code === 'KeyR') reload(); if (/^Digit[1-6]$/.test(e.code)) switchWeapon(weaponKeys[+e.code.slice(-1) - 1]); if (e.code === 'Escape' && pauseEl.hidden) pauseGame(); });
  addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { clearHeld(); if (state === 'game' && !touch && mode === 'ai' && !countdownStart) pauseGame(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearHeld(); if (state === 'game' && mode === 'ai') pauseGame(); audio.hidden(); } else if (active) { lastTime = performance.now(); if (mode === 'duel') { stayAwake(); searchAt = performance.now(); } real?.wake(); if (state === 'lobby' && field === 'real' && myCam === 1) { if (real?.alive()) camPicture(); else { myCam = 0; cameraOn(true); } } audio.unlock().then(() => audio.music(state === 'game' ? 'battle' : 'menu')).catch(() => {}); } });
  new MutationObserver(() => { const s = section.classList.contains('show'); if (s === section._shown) return; section._shown = s; active = s; document.body.classList.toggle('arena-open', s); if (s) { if (renderer) buildMenuWorld(); activateArena(); return; } leaveAll(); mode = 'ai'; clearHeld(); document.exitPointerLock?.(); audio.hidden(); if (state !== 'boot') state = 'menu'; dispatchEvent(new CustomEvent('kike:arena', {detail: {active: false}})); }).observe(section, {attributes: true, attributeFilter: ['class']});
  addEventListener('resize', resize);

  const stick = E('stick'), knob = E('knob'), look = E('look'), ENDS = ['pointerup', 'pointercancel', 'lostpointercapture']; let stickId = null, lookId = null, lookLast = null;
  function clearHeld() { keys = {}; joy.x = joy.y = 0; firing = aiming = false; stickId = lookId = lookLast = null; knob.style.transform = ''; }
  const zone = E('move'); let base = null; const moveStick = e => { const x = e.clientX - base[0], y = e.clientY - base[1], len = Math.hypot(x, y), max = 46, k = len ? Math.min(max, len) / len : 0, t = Math.min(1, len / max), an = t <= .12 ? 0 : (t - .12) / .88; joy.x = len ? x / len * an : 0; joy.y = len ? y / len * an : 0; knob.style.transform = `translate(${x * k}px,${y * k}px)`; };
  // The stick appears under the thumb, anywhere on the left side. A finger already down is picked up again after a pause.
  const grabStick = e => { stickId = e.pointerId; const s = section.getBoundingClientRect(), r = stick.offsetWidth / 2, x = clamp(e.clientX - s.left, r + 6, s.width * .5), y = clamp(e.clientY - s.top, r + 60, s.height - r - 6); stick.style.left = x - r + 'px'; stick.style.top = y - r + 'px'; stick.style.bottom = 'auto'; base = [x + s.left, y + s.top]; try { zone.setPointerCapture(e.pointerId); } catch (_) {} moveStick(e); };
  const dropStick = () => { stickId = null; joy.x = joy.y = 0; knob.style.transform = ''; stick.style.left = stick.style.top = stick.style.bottom = ''; };
  zone.addEventListener('pointerdown', e => { e.preventDefault(); grabStick(e); }); zone.addEventListener('pointermove', e => { if (stickId === null && e.pointerType === 'touch') grabStick(e); else if (e.pointerId === stickId) moveStick(e); }); for (const n of ENDS) zone.addEventListener(n, e => { if (e.pointerId === stickId) dropStick(); });
  const turn = (e, from) => { const s = options.sensitivity * .0055 * lookScale(); yaw -= (e.clientX - from[0]) * s; pitch = clamp(pitch - (e.clientY - from[1]) * s, -1.4, 1.4); return [e.clientX, e.clientY]; };
  look.addEventListener('pointerdown', e => { lookId = e.pointerId; lookLast = [e.clientX, e.clientY]; look.setPointerCapture(e.pointerId); if (real?.on) { firing = true; fireWeapon(); } }); look.addEventListener('pointermove', e => { if (real?.on) return; if (lookId === null && e.pointerType === 'touch') { lookId = e.pointerId; lookLast = [e.clientX, e.clientY]; } if (e.pointerId === lookId && lookLast) lookLast = turn(e, lookLast); }); for (const n of ENDS) look.addEventListener(n, e => { if (e.pointerId !== lookId) return; lookId = lookLast = null; if (real?.on) firing = false; });
  // The fire button also turns the view while it is held, so one thumb can aim and shoot.
  $$('[data-hold]', section).forEach(b => { let id = null, last = null; const kind = b.dataset.hold, set = v => { if (kind === 'fire') { firing = v; if (v) fireWeapon(); } if (kind === 'aim') aiming = v; if (kind === 'jump' && v) jump(); }; b.addEventListener('pointerdown', e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; last = [e.clientX, e.clientY]; try { b.setPointerCapture(e.pointerId); } catch (_) {} set(true); }); b.addEventListener('pointermove', e => { if (e.pointerId !== id || !last || kind === 'jump') return; if (kind === 'fire') firing = true; if (kind === 'aim') aiming = true; if (!real?.on) last = turn(e, last); }); for (const n of ENDS) b.addEventListener(n, e => { if (e.pointerId !== id) return; id = last = null; set(false); }); });

  /* ---------- loop ---------- */
  function updateFrame(dt, t, force = false, draw = true) {
    if (!renderer || !scene || (!force && (!active || document.hidden))) return; elapsed = t / 1000; if (section.dataset.state !== state) section.dataset.state = state;
    if (state === 'menu') { frameMenu(t); menuActors.forEach(a => animate(a, elapsed)); }
    else if ((state === 'lobby' || state === 'preview') && previewActor) { if (!reduced && !(performance.now() - (previewActor.userData.held || -9e9) < 2500)) previewActor.rotation.y = lerpAngle(previewActor.rotation.y, Math.sin(t * .0006) * .5 + .1, 1 - Math.exp(-2 * dt)); animate(previewActor, elapsed); frameSide(t); }
    else if (state === 'end') updatePodium(dt, t);
    else if (state === 'game' && player && match && !paused) {
      const live = !frozen() && !match.over;
      if (countdownStart) { const left = 3.35 - (t - countdownStart) / 1000, n = Math.ceil(left - .35), c = E('count'); if (n !== countdownLast) { countdownLast = n; c.hidden = false; c.textContent = n > 0 ? n : tr('GO!', '¡YA!'); c.classList.remove('p'); void c.offsetWidth; c.classList.add('p'); audio.play(n > 0 ? 'count' : 'go'); audio.say(n > 0 ? tr(['', 'One', 'Two', 'Three'][n], ['', '¡Uno!', '¡Dos!', '¡Tres!'][n]) : tr('Go!', '¡Ya!')); } if (left <= 0) { countdownStart = 0; c.hidden = true; if (!touch && !real?.on) requestLock(); } }
      if (live) { if (!match.golden) { match.time -= dt; if (match.time <= 0) { match.time = 0; if (mode === 'ai' || isHost) endMatch(); } } updateMe(dt); networkTick(dt); }
      if (real?.on) { if (live) trigger(); updateWeaponPose(dt); if (mode === 'ai' && opponent.down && elapsed > opponent.upAt) { opponent.down = false; opponent.hp = 100; opponent.group.userData.motion.down = false; } real.update(dt, elapsed); animate(opponent.group, elapsed); }
      else { if (live) { updatePlayer(dt); if (mode === 'ai') updateAI(dt); updateItems(); } else { player.speed = lerp(player.speed, 0, 1 - Math.exp(-8 * dt)); settleView(dt); syncCamera(); updateWeaponPose(dt); } if (mode === 'duel') updateRemote(dt); stepShots(dt); animate(opponent.group, elapsed); if (selfActor?.visible) animate(selfActor, elapsed); updateDoors(dt); drawRadar(); }
      updateHUD(); audio.listen();
    }
    fx?.update(dt, drawH()); if (draw) draw3D();
  }
  function loop(t) { if (!renderer || !scene) return; if (options.fpsLimit === 30 && t - lastRenderTime < 32.5) return; const dt = clamp((t - lastTime) / 1000 || .016, 0, .05); lastTime = t; lastRenderTime = t; fpsFrames++; if (t - fpsStarted >= 1000) { fpsSample = Math.round(fpsFrames * 1000 / (t - fpsStarted)); fpsFrames = 0; fpsStarted = t; adaptResolution(); } updateFrame(dt, t); }

  // Opt-in diagnostics for automated checks. Never installed in normal play.
  if (new URLSearchParams(location.search).get('test') === 'arena') {
    const r2 = v => +v.toFixed(2), snap = () => { let n = 0; scene?.traverse(() => n++); return {state, mode, field, me, paused, connection, isHost, peer: !!remotePeer, direct: !!link?.direct, fps: fpsSample, res: dynRes, quality: options.quality, countdown: !!countdownStart, waiting, myCam, peerCam, peerReady, peerAt, left: lobbyLeft, linkState: link?.state, match: match && {time: r2(match.time), over: match.over, golden: match.golden, mine: {...match.mine}, foe: {...match.foe}}, player: player && {pos: player.pos.toArray().map(r2), hp: Math.round(player.hp), down: player.down, w: player.weapon, ammo: player.ammo[player.weapon]}, opponent: opponent && {name: opponent.character, pos: opponent.pos.toArray().map(r2), hp: Math.round(opponent.hp), down: opponent.down, seen: opponent.seen, w: opponent.group.userData.parts.gun.userData.type}, sceneObjects: n, info: renderer && {...renderer.info.render, ...renderer.info.memory}, audio: audio.failures}; };
    window.__arenaTest = {snapshot: snap, options, dev: {freeze: () => renderer?.setAnimationLoop(null), PX: () => PX, fx: () => fx, real: () => real, link: () => link, opp: () => opponent, player: () => player, match: () => match, items: () => items, cam: (p, l, f = 55) => { camera.fov = f; camera.updateProjectionMatrix(); camera.position.set(...p); camera.lookAt(...l); if (fighterRig) fighterRig.visible = false; draw3D(); }, nav: () => waypoints.map(w => w.edges.length), lobby: m => openLobby(m), field: f => { field = f; refreshLobby(); }},
      start: async (o = {}) => { active = true; if (!await ensureEngine()) throw new Error('engine'); mode = 'ai'; if (o.me) me = o.me; if (o.weapon) options.weapon = o.weapon; if (o.level) options.level = o.level; field = o.field || 'cartoon'; startMatch(); if (o.skip) { countdownStart = 0; waiting = false; E('count').hidden = true; } updateFrame(0, performance.now(), true); return snap(); },
      step: (s = 1 / 60) => { const n = Math.max(1, Math.ceil(s * 60)), dt = s / n; let t = lastTime || performance.now(); for (let i = 0; i < n; i++) { t += dt * 1000; updateFrame(dt, t, true, false); } lastTime = t; draw3D(); return snap(); }, sim: s => { const n = Math.round(s * 60); let t = lastTime; for (let i = 0; i < n; i++) { t += 1000 / 60; updateFrame(1 / 60, t, true, false); } lastTime = t; },
      key: (c, v) => { keys[c] = !!v; }, joy: (x, y) => { joy.x = x; joy.y = y; }, fire: v => { firing = !!v; if (v) fireWeapon(); }, aim: v => { aiming = !!v; }, look: (y, p = 0) => { yaw = y; pitch = p; }, face: () => { const c = chest().sub(camera.position); yaw = Math.atan2(-c.x, -c.z); pitch = Math.atan2(c.y, Math.hypot(c.x, c.z)); },
      put: (x, z, ox, oz) => { player.pos.set(x, groundHeight(x, z), z); player.camY = player.pos.y; opponent.pos.set(ox, groundHeight(ox, oz), oz); opponent.path = []; opponent.net = null; }, weapon: k => switchWeapon(k), end: () => { match.time = .01; }, podium: (w, r) => podium(w, r)};
  }
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'arena.css?v=6'; document.head.appendChild(css);
  const openArena = () => { if (location.hash === '#arena' && !section.classList.contains('show')) $('#mainNav [data-v="arena"]')?.click(); }; setTimeout(() => { openArena(); setTimeout(openArena, 120); }, 0);
  addEventListener('beforeunload', () => { try { renderer?.dispose(); } catch (_) {} });
})();
