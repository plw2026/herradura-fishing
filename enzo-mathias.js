/* Enzo vs Mathias — Phase 1 standalone arena. Load before app.js. */
(() => {
  'use strict';
  if (window.__enzoMathiasArena) return;
  window.__enzoMathiasArena = true;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const touch = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const STORE = 'kike.enzoMathias.stats.v1';
  const SETTINGS = 'kike.enzoMathias.settings.v1';
  const blankStats = () => ({matches:0,wins:0,losses:0,rounds:0,eliminations:0,shots:0,hits:0,streak:0,bestStreak:0,history:[],lastWinner:'None'});
  const load = (k, d) => { try { return Object.assign(d, JSON.parse(localStorage.getItem(k)) || {}); } catch (_) { return d; } };
  let stats = load(STORE, blankStats());
  if (!Array.isArray(stats.history)) stats.history = [];
  let options = load(SETTINGS, {quality:touch?'Medium':'High',sensitivity:0.7,volume:0.72,music:0.45,vibration:true,speech:true});
  const saveStats = () => { try { localStorage.setItem(STORE, JSON.stringify(stats)); } catch (_) {} };
  const saveOptions = () => { try { localStorage.setItem(SETTINGS, JSON.stringify(options)); } catch (_) {} };
  const weapons = {
    pistol:{name:'PX-9 Pistol',damage:26,rate:.28,mag:12,reserve:60,spread:.006,reload:1.05,recoil:.019,pellets:1,auto:false,range:75,color:0x66cfff},
    rifle:{name:'AR-4 Rifle',damage:20,rate:.105,mag:30,reserve:120,spread:.011,reload:1.65,recoil:.012,pellets:1,auto:true,range:100,color:0x45e0c8},
    smg:{name:'Viper SMG',damage:14,rate:.068,mag:35,reserve:140,spread:.019,reload:1.4,recoil:.008,pellets:1,auto:true,range:60,color:0xffc65c},
    shotgun:{name:'Tide-12 Shotgun',damage:12,rate:.82,mag:6,reserve:36,spread:.062,reload:1.85,recoil:.045,pellets:8,auto:false,range:36,color:0xff865c},
    sniper:{name:'Longshot Sniper',damage:90,rate:1.22,mag:5,reserve:20,spread:.0014,reload:2.25,recoil:.06,pellets:1,auto:false,range:180,color:0xd69cff}
  };
  const weaponKeys = Object.keys(weapons);
  const difficulty = {
    Easy:{reaction:.72,spread:.075,cooldown:.85,speed:3.2,damage:.65},
    Medium:{reaction:.4,spread:.04,cooldown:.52,speed:4.2,damage:.85},
    Hard:{reaction:.18,spread:.018,cooldown:.3,speed:5.1,damage:1}
  };
  let selectedCharacter = 'Enzo', selectedWeapon = 'rifle', mode = 'ai', aiLevel = 'Medium';
  const PORTRAITS = Object.freeze({
    Enzo:{src:'arena/142e98d0-fafc-47c4-b943-0e579fe580d8.jpg',position:'50% 24%',crop:[120,10,570,690]},
    Mathias:{src:'arena/5704772b-68ac-4daf-987f-bc23820afb5b.jpg',position:'50% 30%',crop:[180,0,760,900]}
  });
  const safeNumber = (value,fallback,min=-Infinity,max=Infinity) => { const n=Number(value);return Number.isFinite(n)?clamp(n,min,max):fallback; };
  const portraitImg = (name,className='') => { const p=PORTRAITS[name]||PORTRAITS.Enzo;return `<img class="${className}" src="${p.src}" alt="${name} portrait" style="object-position:${p.position}">`; };
  const portraitTextures = {};
  let THREE, renderer, scene, camera, world, fighterRig, trophy, menuActors = [];
  let enginePromise = null, weaponLight = null, hadPointerLock = false;
  let state = 'boot', paused = false, active = false, lastTime = 0, elapsed = 0;
  let colliders = [], hitMeshes = [], doors = [], particles = [], waypoints = [], waterSurfaces = [];
  let player = null, opponent = null, previewActor = null, remotePeer = null;
  let room = null, trystero = null, net = {}, isHost = false, roomCode = '', connection = 'offline';
  let peerReady = false, localReady = false, rematchLocal = false, rematchPeer = false;
  let roundWins = {Enzo:0,Mathias:0}, round = 0, roundTimer = 120, overtime = false;
  let matchId = '', matchWinner = '', countdownStart = 0, countdownLast = 4, countdownRemaining = 0, cinematicStart = 0;
  let firing = false, aiming = false, reloading = false, reloadEnd = 0, lastShot = 0;
  let yaw = 0, pitch = 0, recoil = 0, bob = 0, stepClock = 0, netClock = 0, aiClock = 0;
  let keys = {}, joy = {x:0,y:0}, mobileSprint = false, matchStats = null, roundRecorded = false;
  let raycaster, center, tmpV, tmpV2, clockSeed = Math.random() * 100;
  let toastTimer, feedTimer, resultCommitted = false;

  const css = `
  #v-arena{padding:0;overflow:hidden;background:#020810;color:#eef8ff;isolation:isolate;font-family:Inter,ui-sans-serif,system-ui,-apple-system,sans-serif}
  #v-arena *{box-sizing:border-box}#v-arena button{min-height:42px;border-radius:9px;letter-spacing:.08em;text-transform:uppercase;font-size:12px;font-weight:800}
  #v-arena .em-shell{position:absolute;inset:0;overflow:hidden;background:radial-gradient(circle at 50% 30%,#123555,#02070e 70%)}
  #v-arena .em-stage,#v-arena .em-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
  #v-arena .em-shade{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,rgba(0,5,12,.86),rgba(0,5,12,.2) 55%,rgba(0,5,12,.42)),linear-gradient(0deg,rgba(0,0,0,.7),transparent 40%);z-index:2}
  #v-arena .em-brand{position:absolute;left:28px;top:20px;z-index:12;pointer-events:none;text-shadow:0 3px 15px #000}
  #v-arena .em-brand small{font-size:10px;letter-spacing:.4em;color:#71d9ff}#v-arena .em-brand b{display:block;font-size:21px;letter-spacing:.05em}
  #v-arena .em-screen{position:absolute;inset:0;z-index:10;display:flex;align-items:center;padding:70px 6vw 30px;overflow:auto}
  #v-arena .em-screen[hidden],#v-arena [hidden]{display:none!important}
  #v-arena .em-hero{width:min(530px,100%);margin-right:auto}.em-kicker{font-size:11px;letter-spacing:.36em;color:#68d9ff;font-weight:800}
  #v-arena .em-title{font-size:clamp(42px,7vw,86px);line-height:.85;margin:12px 0 18px;letter-spacing:-.065em;font-weight:950;color:#fff;text-transform:uppercase;text-shadow:0 5px 35px #000}
  #v-arena .em-title i{display:block;font-style:normal;color:#64d8ff}#v-arena .em-title em{font-size:.35em;letter-spacing:.1em;color:#ff586d;font-style:normal;vertical-align:middle}
  #v-arena .em-sub{color:#b6c9d9;max-width:440px;font-size:14px;margin-bottom:20px}.em-menu-buttons{display:grid;grid-template-columns:1fr 1fr;gap:8px;max-width:500px}
  #v-arena .em-btn{background:linear-gradient(120deg,rgba(16,41,62,.92),rgba(7,22,36,.9));border:1px solid rgba(118,203,255,.24);color:#eaf7ff;text-align:left;padding:12px 16px;backdrop-filter:blur(8px)}
  #v-arena .em-btn:hover,#v-arena .em-btn:focus-visible{border-color:#62d7ff;background:#153e5d;transform:translateX(2px)}
  #v-arena .em-btn.primary{background:linear-gradient(110deg,#29a9e8,#5ee4db);color:#02131e;border:0;grid-column:1/-1;font-size:14px;box-shadow:0 8px 25px #20b6dd33}
  #v-arena .em-btn.danger{color:#ff99a7}.em-version{font-size:10px;color:#7893a7;margin-top:14px;letter-spacing:.12em}
  #v-arena .em-panel{margin:auto;width:min(660px,100%);max-height:100%;overflow:auto;padding:24px;border:1px solid #67cfff38;border-radius:18px;background:linear-gradient(145deg,rgba(8,25,41,.96),rgba(3,12,22,.96));box-shadow:0 20px 80px #000a;backdrop-filter:blur(16px)}
  #v-arena .em-panel h2{font-size:28px;margin:0 0 4px;color:#fff;background:none;-webkit-text-fill-color:initial}.em-panel>p{color:#9db5c8;font-size:13px}.em-panel .row{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.em-panel .row>*{flex:1}
  #v-arena .em-choice{border:1px solid #6acfff35;background:#0a2135;color:#dff4ff;padding:12px}#v-arena .em-choice.on{border-color:#5ee4db;background:#13455a;color:#fff;box-shadow:inset 0 0 20px #55d9ef18}
  #v-arena .em-choice.em-character{display:flex;align-items:center;gap:12px;text-align:left;min-height:112px;padding:10px}
  #v-arena .em-select-photo{width:76px;height:90px;flex:0 0 76px;object-fit:cover;border-radius:10px;border:2px solid #77dfff66;box-shadow:0 5px 18px #0008}
  #v-arena .em-character small{display:block;margin-top:5px;color:#a9c3d4;font-size:9px;line-height:1.4;letter-spacing:.04em;text-transform:none}
  #v-arena .em-character.on small{color:#e2f8ff}
  #v-arena .em-back{background:#0c2336;border:1px solid #6093b644;color:#cbe9ff;margin-top:12px}.em-note{font-size:11px!important;color:#829bad!important}.em-code{font:900 28px/1 monospace;letter-spacing:.25em;color:#6fe6ff;text-align:center;padding:12px;background:#020b14;border-radius:8px}
  #v-arena input,#v-arena select{background:#061827;border:1px solid #5f9abb55}#v-arena label{font-size:12px;color:#bcd2e2;display:block;margin:10px 0}#v-arena input[type=range]{padding:0;min-height:26px}
  .em-statgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.em-stat{padding:12px 8px;background:#061827;border:1px solid #8acff22a;border-radius:10px;text-align:center}.em-stat b{font-size:22px;display:block;color:#67dbff}.em-stat small{font-size:9px;letter-spacing:.1em;color:#91aabc}
  .em-history{max-height:180px;overflow:auto;margin-top:12px}.em-history div{display:flex;justify-content:space-between;border-bottom:1px solid #ffffff12;padding:7px;font-size:11px}.em-win{color:#63edbd}.em-loss{color:#ff8394}
  #v-arena .em-conn{position:absolute;right:18px;top:18px;z-index:30;padding:6px 10px;border-radius:20px;background:#03101cbb;border:1px solid #8cc9e533;color:#9cb8ca;font-size:10px;letter-spacing:.1em;text-transform:uppercase}
  #v-arena .em-conn.connected{color:#64efbd;border-color:#64efbd55}#v-arena .em-conn.error{color:#ff8796}
  #v-arena .em-hud{position:absolute;inset:0;z-index:5;pointer-events:none;font-variant-numeric:tabular-nums}.em-hud-top{position:absolute;top:16px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:16px;padding:8px 16px;border-radius:12px;background:#02101ac9;border:1px solid #9edcff26;backdrop-filter:blur(8px)}
  .em-profile{display:flex;align-items:center;gap:8px;min-width:142px}.em-profile:last-child{flex-direction:row-reverse;text-align:right}.em-avatar{width:42px;height:42px;flex:0 0 42px;overflow:hidden;border-radius:50%;display:grid;place-items:center;background:#118fd0;border:2px solid #78dcff;font-weight:900}.em-avatar img{width:100%;height:100%;object-fit:cover}.em-profile.red .em-avatar{background:#a52335;border-color:#ff7382}.em-profile b{font-size:11px;letter-spacing:.1em}.em-hpbar{width:100px;height:5px;background:#ffffff20;margin-top:4px}.em-hpbar i{display:block;height:100%;background:#59e8bd;width:100%;transition:width .15s}.em-score{text-align:center}.em-score b{font-size:21px}.em-score small{display:block;color:#8cb2ca;font-size:9px;letter-spacing:.12em}
  #em-timer{position:absolute;top:80px;left:50%;transform:translateX(-50%);font-weight:800;font-size:13px;text-shadow:0 2px 5px #000}.em-hud-bottom{position:absolute;bottom:20px;left:24px;right:24px;display:flex;justify-content:space-between;align-items:end}.em-health{font-size:42px;font-weight:900;line-height:1}.em-health small{font-size:10px;display:block;letter-spacing:.2em;color:#9cb6c8}.em-ammo{text-align:right;font-size:38px;font-weight:900;line-height:1}.em-ammo small{font-size:14px;color:#91a9ba}.em-ammo label{display:block;font-size:10px;color:#69d8ff;letter-spacing:.12em;margin-top:5px}
  #em-cross{position:absolute;left:50%;top:50%;width:22px;height:22px;transform:translate(-50%,-50%)}#em-cross:before,#em-cross:after{content:'';position:absolute;background:#eaffff;box-shadow:0 0 3px #000}#em-cross:before{width:16px;height:2px;left:3px;top:10px}#em-cross:after{height:16px;width:2px;left:10px;top:3px}#em-cross.hit{filter:drop-shadow(0 0 5px #ff354e);transform:translate(-50%,-50%) rotate(45deg)}
  #em-lock-hint{position:absolute;left:50%;bottom:76px;transform:translateX(-50%);padding:6px 11px;border-radius:7px;background:#03101acc;border:1px solid #8ddfff44;color:#dff7ff;font-size:11px;letter-spacing:.03em;text-align:center;white-space:nowrap}
  #em-feed{position:absolute;right:20px;top:85px;width:280px;text-align:right;font-size:11px;color:#d8edfa;text-shadow:0 2px 4px #000}#em-feed div{margin:4px;padding:5px 8px;background:#03101a99;border-radius:5px}
  #em-count{position:absolute;z-index:15;left:50%;top:42%;transform:translate(-50%,-50%);font-size:clamp(70px,15vw,150px);font-weight:950;color:#fff;text-shadow:0 0 40px #4acfff;pointer-events:none}
  #em-message{position:absolute;z-index:7;top:26%;left:50%;transform:translateX(-50%);font-size:18px;font-weight:900;letter-spacing:.15em;text-shadow:0 3px 10px #000;white-space:nowrap}
  #em-damage{position:absolute;inset:0;z-index:4;pointer-events:none;opacity:0;background:radial-gradient(circle,transparent 40%,#d51035aa);transition:opacity .15s}
  #em-toast{position:absolute;z-index:60;left:50%;bottom:90px;transform:translateX(-50%);max-width:90%;padding:10px 16px;background:#071c2eee;border:1px solid #72d8ff66;border-radius:8px;color:#dff6ff;font-size:12px;text-align:center;pointer-events:none}
  #v-arena .em-pause{position:absolute;inset:0;z-index:25;background:#010812bb;backdrop-filter:blur(8px);display:grid;place-items:center}.em-pause .em-panel{width:min(390px,90%);text-align:center}
  #v-arena .em-result{position:absolute;z-index:20;left:50%;bottom:22px;transform:translateX(-50%);width:min(680px,94%);padding:16px;text-align:center;background:#03111eea;border:1px solid #ffda7166;border-radius:15px;backdrop-filter:blur(10px)}.em-result h2{margin:0;color:#ffdf79;font-size:30px}.em-result .row{display:flex;gap:7px}.em-result button{flex:1;background:#123249;color:#fff;padding:8px;font-size:10px}
  #em-cine-title{position:absolute;z-index:8;left:0;right:0;top:12%;text-align:center;pointer-events:none;text-shadow:0 4px 25px #000}#em-cine-title small{letter-spacing:.5em;color:#ffdf79}#em-cine-title h2{font-size:clamp(35px,7vw,72px);margin:8px;color:#fff}
  #em-mobile{position:absolute;inset:0;z-index:9;pointer-events:none;touch-action:none}#em-stick{position:absolute;left:24px;bottom:35px;width:120px;height:120px;border:2px solid #ffffff35;border-radius:50%;background:#05182755;pointer-events:auto;touch-action:none}#em-knob{position:absolute;left:35px;top:35px;width:48px;height:48px;border-radius:50%;background:#a5e8ff77;border:1px solid #fff8}
  #em-look{position:absolute;right:0;top:15%;bottom:0;width:55%;pointer-events:auto;touch-action:none}.em-mbuttons{position:absolute;right:16px;bottom:22px;display:grid;grid-template-columns:repeat(3,54px);gap:8px;pointer-events:auto}.em-mbuttons button{padding:0;min-height:48px;border-radius:50%;background:#082239aa;color:#fff;border:1px solid #ffffff44;font-size:9px}.em-mbuttons .fire{grid-row:span 2;height:104px;border-radius:30px;background:#b3283dbb}.em-mbuttons .aim{background:#167da3bb}
  #em-weapons{position:absolute;left:50%;bottom:15px;transform:translateX(-50%);display:flex;gap:4px;pointer-events:auto}#em-weapons button{min-height:32px;width:34px;padding:0;background:#041524aa;color:#aac4d4;border:1px solid #ffffff33}#em-weapons button.on{color:#66ddff;border-color:#66ddff}
  #em-error{position:absolute;inset:0;z-index:80;background:#030a12;display:grid;place-items:center;padding:25px;text-align:center}#em-error div{max-width:480px}#em-error h2{color:#ff8796}#em-error button{background:#167fa9;color:white}
  @media(max-width:700px){#v-arena .em-screen{padding:62px 18px 18px;align-items:flex-end}#v-arena .em-title{font-size:45px}.em-sub{display:none}.em-menu-buttons{gap:6px}.em-panel{padding:16px}.em-statgrid{grid-template-columns:repeat(2,1fr)}#v-arena .em-brand{left:16px;top:12px}.em-hud-top{top:8px;padding:5px 8px;gap:6px}.em-profile{min-width:85px}.em-hpbar{width:65px}.em-avatar{display:none}.em-hud-bottom{bottom:150px;left:15px;right:15px}.em-health{font-size:30px}.em-ammo{font-size:28px}#em-feed{top:65px;font-size:9px}.em-result .row{flex-wrap:wrap}.em-result button{min-width:40%}#em-toast{bottom:160px}}
  @media(pointer:fine){#em-mobile{display:none}}@media(prefers-reduced-motion:reduce){#v-arena *{transition:none!important}}
  `;
  const style = document.createElement('style'); style.id = 'enzoMathiasStyle'; style.textContent = css; document.head.appendChild(style);
  const section = document.createElement('section'); section.className = 'view'; section.id = 'v-arena'; section.setAttribute('aria-label','Enzo versus Mathias arena');
  section.innerHTML = `<div class="em-shell"><div class="em-stage" id="em-stage" aria-label="3D game viewport"></div><div class="em-shade" id="em-shade"></div>
    <div class="em-brand"><small>KIKE WORLD // PHASE 1</small><b>ENZO <span style="color:#ff586d">VS</span> MATHIAS</b></div><div class="em-conn" id="em-conn">Single player</div>
    <div class="em-screen" id="em-menu"><div class="em-hero"><div class="em-kicker">TROPICAL TACTICAL CHAMPIONSHIP</div><h1 class="em-title">ENZO <em>VS</em><i>MATHIAS</i></h1><p class="em-sub">Enter a luxury compound on the Pacific coast. Five weapons. Three rounds. One champion.</p><div class="em-menu-buttons">
    <button class="em-btn primary" data-action="play">Play Now</button><button class="em-btn" data-action="multiplayer">Multiplayer</button><button class="em-btn" data-action="computer">Play Against Computer</button><button class="em-btn" data-action="characters">Character Selection</button><button class="em-btn" data-action="weapons">Weapon Selection</button><button class="em-btn" data-action="stats">Statistics</button><button class="em-btn" data-action="settings">Settings</button><button class="em-btn danger" data-action="exit">Exit Game</button></div><div class="em-version">ORIGINAL PROCEDURAL 3D · LOCAL + REAL P2P · PHASE 1</div></div></div>
    <div class="em-screen" id="em-panel" hidden><div class="em-panel" id="em-panel-body"></div></div>
    <div class="em-hud" id="em-hud" hidden><div class="em-hud-top"><div class="em-profile" id="em-p1"><span class="em-avatar">E</span><div><b>ENZO</b><div class="em-hpbar"><i></i></div></div></div><div class="em-score"><b id="em-score">0 — 0</b><small id="em-round">ROUND 1 · BEST OF 3</small></div><div class="em-profile red" id="em-p2"><span class="em-avatar">M</span><div><b>MATHIAS</b><div class="em-hpbar"><i></i></div></div></div></div><div id="em-timer">02:00</div><div class="em-hud-bottom"><div class="em-health"><small>HEALTH</small><span id="em-health">100</span></div><div class="em-ammo"><span id="em-mag">30</span> <small id="em-reserve">/ 120</small><label id="em-weapon">AR-4 RIFLE</label></div></div><div id="em-cross"></div><div id="em-lock-hint" hidden>Click to capture mouse · drag to look · WASD always works</div><div id="em-feed"></div></div>
    <div id="em-count" hidden></div><div id="em-message" hidden></div><div id="em-damage"></div><div id="em-cine-title" hidden></div><div class="em-result" id="em-result" hidden></div>
    <div class="em-pause" id="em-pause" hidden><div class="em-panel"><div class="em-kicker">MATCH SUSPENDED</div><h2>PAUSED</h2><p>Pointer released. Your match is still here.</p><div class="row"><button class="em-btn primary" data-action="resume">Resume</button><button class="em-btn" data-action="pause-settings">Settings</button><button class="em-btn danger" data-action="main-menu">Main Menu</button></div></div></div>
    <div id="em-mobile" hidden><div id="em-look"></div><div id="em-stick"><div id="em-knob"></div></div><div id="em-weapons">${weaponKeys.map((w,i)=>`<button data-weapon="${w}" aria-label="Select ${weapons[w].name}">${i+1}</button>`).join('')}</div><div class="em-mbuttons"><button class="fire" data-hold="fire">Fire</button><button class="aim" data-hold="aim">Aim</button><button data-mobile="jump">Jump</button><button data-mobile="crouch">Crouch</button><button data-mobile="reload">Reload</button><button data-hold="sprint">Sprint</button><button data-mobile="use">Use</button></div></div>
    <div id="em-toast" role="status" aria-live="polite" hidden></div><div id="em-error" hidden><div><h2>3D ENGINE UNAVAILABLE</h2><p id="em-error-text"></p><button data-action="retry">Retry 3D Engine</button><button class="em-back" data-action="exit">Return to Music</button></div></div></div>`;
  const main = $('main') || $('#app'); const walkieView = $('#v-walkie');
  if (walkieView) walkieView.before(section); else main.appendChild(section);
  const nav = $('nav');
  if (nav && !nav.querySelector('[data-v="arena"]')) {
    const b = document.createElement('button'); b.dataset.v = 'arena'; b.setAttribute('aria-label','Arena'); b.setAttribute('aria-selected','false');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16v9a4 4 0 0 1-7 2l-1-1-1 1a4 4 0 0 1-7-2z"/><path d="M7 12v4M5 14h4M16 13h.01M18 15h.01M9 8V5h6v3"/></svg>Arena';
    const walkie = nav.querySelector('[data-v="walkie"]'); if (walkie) walkie.before(b); else nav.appendChild(b);
    nav.style.gridTemplateColumns = 'repeat(9,minmax(0,1fr))';
    b.addEventListener('click', () => activateArena(), true);
  }
  const stage = $('#em-stage',section), menu = $('#em-menu',section), panel = $('#em-panel',section), panelBody = $('#em-panel-body',section);
  const hud = $('#em-hud',section), pauseEl = $('#em-pause',section), mobile = $('#em-mobile',section);

  function toast(text, ms = 2600) { const e=$('#em-toast',section); e.textContent=text; e.hidden=false; clearTimeout(toastTimer); toastTimer=setTimeout(()=>e.hidden=true,ms); }
  function feed(text) { const f=$('#em-feed',section), d=document.createElement('div'); d.textContent=text; f.prepend(d); while(f.children.length>5)f.lastChild.remove(); setTimeout(()=>d.remove(),5000); }
  function setConnection(text, kind='') { const e=$('#em-conn',section); e.textContent=text; e.className='em-conn '+kind; }
  function hideScreens() { menu.hidden=true; panel.hidden=true; pauseEl.hidden=true; $('#em-result',section).hidden=true; $('#em-cine-title',section).hidden=true; }
  function vibrate(pattern) { if(options.vibration && navigator.vibrate) try{navigator.vibrate(pattern);}catch(_){} }


  class AudioEngine {
    constructor(){this.ctx=null;this.timer=null;this.ambient=null;this.musicKind='';this.failures=0;this.warned=false;}
    fail(error){this.failures++;if(!this.warned){this.warned=true;console.warn('Arena audio unavailable; gameplay will continue.',error);}}
    async unlock(){
      try{
        if(!this.ctx){
          const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
          this.ctx=new AC();this.master=this.ctx.createGain();this.musicGain=this.ctx.createGain();this.sfx=this.ctx.createGain();
          this.musicGain.connect(this.master);this.sfx.connect(this.master);this.master.connect(this.ctx.destination);this.apply();
          const rate=safeNumber(this.ctx.sampleRate,44100,8000,192000),len=Math.max(1,Math.floor(rate*2));this.noise=this.ctx.createBuffer(1,len,rate);const d=this.noise.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
          this.startAmbient();
        }
        if(this.ctx.state==='suspended')await this.ctx.resume();
        return this.ctx.state!=='closed';
      }catch(error){this.fail(error);try{await this.ctx?.close();}catch(_){}this.ctx=null;return false;}
    }
    apply(){if(!this.ctx||this.ctx.state==='closed')return;try{const t=safeNumber(this.ctx.currentTime,0,0);this.master.gain.setValueAtTime(safeNumber(options.volume,.72,0,1),t);this.musicGain.gain.setValueAtTime(safeNumber(options.music,.45,0,1),t);}catch(error){this.fail(error);}}
    route(pos,vol=1,toMusic=false){
      if(!this.ctx||this.ctx.state==='closed')return null;
      const g=this.ctx.createGain(),t=safeNumber(this.ctx.currentTime,0,0),destination=toMusic?this.musicGain:this.sfx;g.gain.setValueAtTime(safeNumber(vol,1,0,1),t);
      const spatial=pos&&['x','y','z'].every(k=>Number.isFinite(Number(pos[k])));
      if(spatial){const p=this.ctx.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=3;p.maxDistance=90;p.rolloffFactor=1.2;p.positionX.setValueAtTime(Number(pos.x),t);p.positionY.setValueAtTime(Number(pos.y),t);p.positionZ.setValueAtTime(Number(pos.z),t);g.connect(p);p.connect(destination);}else g.connect(destination);return g;
    }
    tone(freq=440,dur=.1,type='sine',vol=.12,when=0,pos=null,slide=0,toMusic=false){
      if(!this.ctx||this.ctx.state==='closed')return;let o,g;
      try{
        const rate=safeNumber(this.ctx.sampleRate,44100,8000,192000),maxFreq=Math.max(40,rate*.45),t=safeNumber(this.ctx.currentTime,0,0)+safeNumber(when,0,0,10),duration=safeNumber(dur,.1,.005,4),level=safeNumber(vol,.12,0,1),startFreq=safeNumber(freq,440,20,maxFreq),endFreq=safeNumber(startFreq+safeNumber(slide,0,-maxFreq,maxFreq),startFreq,20,maxFreq),end=t+duration;
        o=this.ctx.createOscillator();g=this.route(pos,level,toMusic);if(!g)return;o.type=['sine','square','sawtooth','triangle'].includes(type)?type:'sine';o.frequency.setValueAtTime(startFreq,t);if(Math.abs(endFreq-startFreq)>.01)o.frequency.exponentialRampToValueAtTime(endFreq,end);g.gain.setValueAtTime(Math.max(.0001,level),t);g.gain.exponentialRampToValueAtTime(.0001,end);o.connect(g);o.start(t);o.stop(end+.02);
      }catch(error){this.fail(error);try{o?.stop();}catch(_){}try{o?.disconnect();g?.disconnect();}catch(_){}}
    }
    burst(dur=.1,vol=.15,filter=1000,pos=null,when=0){
      if(!this.ctx||this.ctx.state==='closed'||!this.noise)return;let s,g;
      try{
        const rate=safeNumber(this.ctx.sampleRate,44100,8000,192000),t=safeNumber(this.ctx.currentTime,0,0)+safeNumber(when,0,0,10),duration=safeNumber(dur,.1,.005,4),level=safeNumber(vol,.15,0,1),cutoff=safeNumber(filter,1000,40,rate*.45),end=t+duration;
        s=this.ctx.createBufferSource();const f=this.ctx.createBiquadFilter();g=this.route(pos,level);if(!g)return;s.buffer=this.noise;f.type='lowpass';f.frequency.setValueAtTime(cutoff,t);g.gain.setValueAtTime(Math.max(.0001,level),t);g.gain.exponentialRampToValueAtTime(.0001,end);s.connect(f);f.connect(g);s.start(t);s.stop(end+.02);
      }catch(error){this.fail(error);try{s?.stop();}catch(_){}try{s?.disconnect();g?.disconnect();}catch(_){}}
    }
    play(name,pos=null,variant='rifle'){
      if(!this.ctx||this.ctx.state==='closed')return;
      try{
        if(name==='shot'){const cfg={pistol:[190,.11,1800],rifle:[125,.13,2400],smg:[155,.08,2000],shotgun:[80,.25,1300],sniper:[65,.35,3200]}[variant]||[130,.12,2200];this.burst(cfg[1],.38,cfg[2],pos);this.tone(cfg[0],cfg[1],'sawtooth',.24,0,pos,-cfg[0]*.7);if(variant==='sniper')this.burst(.5,.12,500,pos,.03);}
        else if(name==='reload'){this.tone(540,.045,'square',.07,0,pos,-180);this.tone(320,.06,'square',.08,.22,pos,120);this.tone(680,.04,'square',.06,.65,pos,-200);}
        else if(name==='impact'){this.burst(.06,.1,2800,pos);this.tone(110,.05,'sine',.05,0,pos,-50);}
        else if(name==='glass'){for(let i=0;i<5;i++)this.tone(1100+Math.random()*1800,.12+Math.random()*.2,'sine',.05,i*.015,pos,-500);this.burst(.22,.1,6500,pos);}
        else if(name==='door'){this.tone(90,.28,'sawtooth',.07,0,pos,-35);this.burst(.12,.06,400,pos,.12);}
        else if(name==='step'){this.burst(.055,.055,240,pos);}
        else if(name==='count'){this.tone(520,.12,'sine',.12);}
        else if(name==='go'){this.tone(780,.28,'square',.1);this.tone(1170,.3,'sine',.08,.06);}
        else if(name==='hit'){this.tone(950,.035,'square',.04);}
        else if(name==='empty'){this.tone(180,.04,'square',.04);}
        else if(name==='victory'){[261,329,392,523,659].forEach((n,i)=>this.tone(n,.65,'triangle',.09,i*.15,null,20));}
      }catch(error){this.fail(error);}
    }
    startAmbient(){
      if(!this.ctx||this.ctx.state==='closed'||this.ambient||!this.noise)return;
      try{const t=safeNumber(this.ctx.currentTime,0,0),s=this.ctx.createBufferSource(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();s.buffer=this.noise;s.loop=true;f.type='lowpass';f.frequency.setValueAtTime(420,t);g.gain.setValueAtTime(.028,t);s.connect(f);f.connect(g);g.connect(this.sfx);s.start(t);this.ambient=s;const bird=()=>{if(this.ctx&&active){this.tone(1400+Math.random()*900,.12,'sine',.018,0,null,500);this.tone(1800,.09,'sine',.012,.15,null,-300);}this.birdTimer=setTimeout(bird,5000+Math.random()*9000);};bird();}catch(error){this.fail(error);}
    }
    music(kind='menu'){
      if(!this.ctx||this.ctx.state==='closed')return;try{if(this.musicKind===kind&&this.timer)return;this.musicKind=kind;clearInterval(this.timer);let n=0;const menuNotes=[110,0,165,220,0,196,165,147,110,0,165,247,220,0,196,165],battle=[110,110,147,165,110,196,165,147],win=[262,330,392,523,392,659,523,784];const tick=()=>{const seq=kind==='victory'?win:kind==='battle'?battle:menuNotes,f=seq[n++%seq.length];if(f){this.tone(f,kind==='battle'?.18:.42,'triangle',.055,0,null,1,true);if(n%4===1)this.tone(f/2,.55,'sine',.04,0,null,1,true);}};tick();this.timer=setInterval(tick,kind==='battle'?190:300);}catch(error){this.fail(error);}
    }
    stopMusic(){clearInterval(this.timer);this.timer=null;this.musicKind='';}
  }
  const audio = new AudioEngine();











































  async function ensureEngine(force=false){
    if(renderer&&!force){active=true;return true;}
    if(enginePromise&&!force)return enginePromise;
    $('#em-error',section).hidden=true;
    enginePromise=(async()=>{try{
      if(!THREE)THREE=await import('https://esm.run/three@0.170.0');
      if(!renderer){
        renderer=new THREE.WebGLRenderer({antialias:options.quality!=='Low',alpha:false,powerPreference:'high-performance'});
        renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
        stage.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-label','Enzo versus Mathias real-time 3D canvas');
        raycaster=new THREE.Raycaster();center=new THREE.Vector2(0,0);tmpV=new THREE.Vector3();tmpV2=new THREE.Vector3();
        bindCanvas();applyQuality();renderer.setAnimationLoop(loop);
      }
      active=true;
      // A delayed module import must never replace a match or preview with the menu.
      if(!['game','cinematic','preview'].includes(state))buildMenuWorld();resize();requestAnimationFrame(resize);
      return true;
    }catch(e){console.error('Arena engine',e);$('#em-error-text',section).textContent='WebGL or the Three.js module could not start. Check internet access and hardware acceleration, then retry. '+(e.message||'');$('#em-error',section).hidden=false;return false;}
    })();
    try{return await enginePromise;}finally{enginePromise=null;}
  }
  function activateArena(){active=true;audio.unlock().then(()=>audio.music(state==='game'?'battle':'menu')).catch(()=>{});ensureEngine().then(()=>requestAnimationFrame(resize));requestAnimationFrame(resize);if(state==='game')updateLockHint();}
  function applyQuality(){if(!renderer)return;const q=options.quality,mobileCap=touch?1.4:2,cap=Math.min({Low:1,Medium:1.25,High:1.65,Ultra:2}[q]||1.25,mobileCap);renderer.setPixelRatio(Math.min(devicePixelRatio||1,cap));renderer.shadowMap.enabled=q!=='Low';renderer.shadowMap.type=q==='Ultra'?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;if(scene)scene.traverse(o=>{if(o.isDirectionalLight&&o.shadow){const size={Low:512,Medium:1024,High:1536,Ultra:2048}[q]||1024;o.shadow.mapSize.set(size,size);if(o.shadow.map){o.shadow.map.dispose();o.shadow.map=null;}}if(o.material?.map)o.material.map.anisotropy=Math.min(q==='Low'?2:touch?4:8,renderer.capabilities.getMaxAnisotropy());});resize();}
  function resize(){if(!renderer||!camera)return;const w=stage.clientWidth||1,h=stage.clientHeight||1;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
  function disposeScene(){if(!scene)return;scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{for(const k of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap'])if(m[k]&&!m[k].userData.persistent)m[k].dispose();m.dispose();});}});scene.clear();weaponLight=null;}
  function proceduralMaterial(kind,color,rough=.85,metal=0,repeat=[4,4]){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d'),base='#'+new THREE.Color(color).getHexString();ctx.fillStyle=base;ctx.fillRect(0,0,128,128);
    for(let i=0;i<850;i++){const light=Math.random()>.5;ctx.fillStyle=light?'rgba(255,255,255,.055)':'rgba(0,0,0,.065)';const s=Math.random()*2+.4;ctx.fillRect(Math.random()*128,Math.random()*128,s,s);}
    if(kind==='grass'){for(let i=0;i<180;i++){ctx.strokeStyle=i%3?'rgba(20,65,30,.18)':'rgba(190,220,125,.13)';ctx.beginPath();const x=Math.random()*128,y=Math.random()*128;ctx.moveTo(x,y);ctx.lineTo(x+(Math.random()-.5)*3,y-3-Math.random()*5);ctx.stroke();}}
    if(kind==='sand'){for(let i=0;i<160;i++){ctx.fillStyle='rgba(105,78,42,.13)';ctx.beginPath();ctx.arc(Math.random()*128,Math.random()*128,Math.random()*1.3,0,Math.PI*2);ctx.fill();}}
    if(kind==='concrete'||kind==='wall'){ctx.strokeStyle='rgba(35,45,45,.12)';ctx.lineWidth=.7;for(let i=0;i<9;i++){ctx.beginPath();let x=Math.random()*128,y=Math.random()*128;ctx.moveTo(x,y);for(let j=0;j<4;j++){x+=(Math.random()-.5)*15;y+=Math.random()*8;ctx.lineTo(x,y);}ctx.stroke();}if(kind==='wall'){ctx.strokeStyle='rgba(255,255,255,.09)';for(let y=16;y<128;y+=24){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(128,y);ctx.stroke();}}}
    if(kind==='wood'){for(let x=0;x<128;x+=21){ctx.fillStyle='rgba(25,12,4,.16)';ctx.fillRect(x,0,2,128);}for(let i=0;i<35;i++){ctx.strokeStyle='rgba(45,20,7,.18)';ctx.beginPath();const x=Math.random()*128;ctx.moveTo(x,0);ctx.bezierCurveTo(x+8,35,x-7,80,x+3,128);ctx.stroke();}}
    if(kind==='metal'){for(let y=0;y<128;y+=16){ctx.fillStyle='rgba(255,255,255,.055)';ctx.fillRect(0,y,128,1);}for(let i=0;i<30;i++){ctx.strokeStyle='rgba(255,255,255,.1)';ctx.beginPath();const x=Math.random()*128,y=Math.random()*128;ctx.moveTo(x,y);ctx.lineTo(x+8+Math.random()*25,y+(Math.random()-.5)*2);ctx.stroke();}}
    if(kind==='water'){for(let y=5;y<128;y+=11){ctx.strokeStyle=y%3?'rgba(210,250,255,.18)':'rgba(4,70,105,.22)';ctx.lineWidth=1.2;ctx.beginPath();for(let x=0;x<=128;x+=4){const yy=y+Math.sin(x*.15+y)*2;!x?ctx.moveTo(x,yy):ctx.lineTo(x,yy);}ctx.stroke();}}
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(repeat[0],repeat[1]);map.anisotropy=Math.min(touch?4:8,renderer?.capabilities.getMaxAnisotropy()||4);return mat(0xffffff,rough,metal,{map});
  }
  function makeSky(){const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#247fbd');g.addColorStop(.46,'#84cde8');g.addColorStop(.72,'#d9edf0');g.addColorStop(1,'#8cb7bd');x.fillStyle=g;x.fillRect(0,0,1024,512);const glow=x.createRadialGradient(730,110,2,730,110,84);glow.addColorStop(0,'#fffde8');glow.addColorStop(.16,'#fff5bd');glow.addColorStop(1,'rgba(255,240,180,0)');x.fillStyle=glow;x.fillRect(630,10,200,200);for(const cloud of [[170,120,1.1],[490,175,.75],[850,210,.9]]){const [cx,cy,s]=cloud;x.fillStyle='rgba(255,255,255,.42)';for(let i=0;i<7;i++){x.beginPath();x.ellipse(cx+(i-3)*24*s,cy-Math.sin(i)*13*s,(34+i%3*8)*s,(14+i%2*7)*s,0,0,Math.PI*2);x.fill();}}const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;const sky=mesh(new THREE.SphereGeometry(210,32,18),new THREE.MeshBasicMaterial({map,side:THREE.BackSide,fog:false,depthWrite:false}),scene,false);sky.position.y=-32;sky.renderOrder=-100;}
  function baseScene(bg=0x071521,fog=0x0b2534){disposeScene();scene=new THREE.Scene();scene.background=new THREE.Color(bg);scene.fog=new THREE.FogExp2(fog,.011);camera=new THREE.PerspectiveCamera(68,1,.05,340);scene.add(camera);world=new THREE.Group();scene.add(world);colliders=[];hitMeshes=[];doors=[];particles=[];waypoints=[];waterSurfaces=[];menuActors=[];fighterRig=null;trophy=null;previewActor=null;
    scene.add(new THREE.HemisphereLight(0xc4e7ff,0x506344,1.75));scene.add(new THREE.AmbientLight(0xd7e7ef,.38));const sun=new THREE.DirectionalLight(0xffe7c4,3.2);sun.position.set(-32,52,24);sun.castShadow=true;sun.shadow.camera.left=-58;sun.shadow.camera.right=58;sun.shadow.camera.top=58;sun.shadow.camera.bottom=-58;sun.shadow.camera.near=1;sun.shadow.camera.far=140;sun.shadow.bias=-.00035;sun.shadow.normalBias=.025;scene.add(sun);applyQuality();}
  function mat(color,rough=.65,metal=.05,extra={}){return new THREE.MeshStandardMaterial(Object.assign({color,roughness:rough,metalness:metal},extra));}
  function mesh(geo,material,parent=world,shadow=true){const m=new THREE.Mesh(geo,material);m.castShadow=shadow;m.receiveShadow=shadow;parent.add(m);return m;}
  function box(x,y,z,w,h,d,material,solid=true,kind='wall'){
    const m=mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y+h/2,z);m.userData.kind=kind;
    if(solid){const c={box:new THREE.Box3().setFromObject(m),mesh:m,active:true,kind};colliders.push(c);m.userData.collider=c;hitMeshes.push(m);}return m;
  }
  function cylinder(x,y,z,rt,rb,h,material,parent=world,segments=12){const m=mesh(new THREE.CylinderGeometry(rt,rb,h,segments),material,parent);m.position.set(x,y+h/2,z);return m;}
  function addSmoke(pos,count=10,color=0x6c8b9b){if(!THREE)return;const n=options.quality==='Low'?Math.ceil(count/3):options.quality==='Medium'?Math.ceil(count/2):count;for(let i=0;i<n;i++){const m=mesh(new THREE.SphereGeometry(.25+Math.random()*.45,7,5),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.12,depthWrite:false}),world,false);m.position.copy(pos).add(new THREE.Vector3((Math.random()-.5)*2,Math.random()*2,(Math.random()-.5)*2));particles.push({mesh:m,vel:new THREE.Vector3((Math.random()-.5)*.15,.12+Math.random()*.18,(Math.random()-.5)*.15),life:4+Math.random()*5,max:8,smoke:true});}}


  function portraitTexture(name){
    if(portraitTextures[name])return portraitTextures[name];
    const p=PORTRAITS[name]||PORTRAITS.Enzo,c=document.createElement('canvas');c.width=512;c.height=576;const x=c.getContext('2d');
    const rounded=(a,b,w,h,r)=>{x.beginPath();x.moveTo(a+r,b);x.lineTo(a+w-r,b);x.quadraticCurveTo(a+w,b,a+w,b+r);x.lineTo(a+w,b+h-r);x.quadraticCurveTo(a+w,b+h,a+w-r,b+h);x.lineTo(a+r,b+h);x.quadraticCurveTo(a,b+h,a,b+h-r);x.lineTo(a,b+r);x.quadraticCurveTo(a,b,a+r,b);x.closePath();};
    const draw=img=>{x.clearRect(0,0,512,576);x.save();rounded(8,8,496,560,52);x.clip();const bg=x.createLinearGradient(0,0,512,576);bg.addColorStop(0,name==='Enzo'?'#174f70':'#792d3b');bg.addColorStop(1,'#07131d');x.fillStyle=bg;x.fillRect(0,0,512,576);if(img){x.drawImage(img,...p.crop,8,8,496,560);}else{x.fillStyle='#ffffff22';x.beginPath();x.arc(256,225,125,0,Math.PI*2);x.fill();x.fillStyle='#fff';x.font='900 150px system-ui';x.textAlign='center';x.fillText(name[0],256,275);}const shade=x.createLinearGradient(0,430,0,576);shade.addColorStop(0,'rgba(3,12,20,0)');shade.addColorStop(1,'rgba(3,12,20,.88)');x.fillStyle=shade;x.fillRect(0,410,512,166);x.fillStyle='#fff';x.font='900 38px system-ui';x.textAlign='center';x.fillText(name.toUpperCase(),256,538);x.restore();rounded(8,8,496,560,52);x.lineWidth=14;x.strokeStyle=name==='Enzo'?'#55d9ff':'#ff6578';x.stroke();};
    draw();const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer?.capabilities.getMaxAnisotropy()||1);texture.userData.persistent=true;portraitTextures[name]=texture;const img=new Image();img.decoding='async';img.onload=()=>{draw(img);texture.needsUpdate=true;};img.src=p.src;return texture;
  }
  function createFighter(name,weapon='rifle'){
    const blue=name==='Enzo',accent=mat(blue?0x28caff:0xff465c,.34,.42,{emissive:blue?0x073c52:0x4b0b14,emissiveIntensity:.16}),black=mat(0x202a31,.78,.12),cloth=mat(blue?0x426f91:0xb8a58a,.9,0),skin=mat(blue?0xca916b:0xb97c56,.78,0),gear=mat(0x35444d,.52,.32),hair=mat(blue?0x241c18:0xd8ceb0,.96,0);
    const g=new THREE.Group();g.name=name;const body=new THREE.Group();g.add(body);
    const torso=mesh(new THREE.CapsuleGeometry(.32,.52,5,12),cloth,body);torso.position.y=1.16;torso.scale.set(1,.98,.74);
    const vest=mesh(new THREE.BoxGeometry(.59,.5,.35),gear,body);vest.position.set(0,1.17,.02);const plate=mesh(new THREE.BoxGeometry(.44,.32,.045),black,body);plate.position.set(0,1.2,.215);
    for(let i=-1;i<=1;i++){const pouch=mesh(new THREE.BoxGeometry(.15,.15,.11),black,body);pouch.position.set(i*.17,.98,.25);const stripe=mesh(new THREE.BoxGeometry(.11,.022,.116),accent,body);stripe.position.set(i*.17,1.025,.255);}
    const belt=mesh(new THREE.CylinderGeometry(.32,.32,.1,12),black,body);belt.position.y=.84;belt.scale.z=.75;const buckle=mesh(new THREE.BoxGeometry(.13,.09,.045),accent,body);buckle.position.set(0,.85,.27);
    cylinder(0,1.47,0,.105,.115,.15,skin,body);const head=new THREE.Group();head.position.y=1.75;body.add(head);const skull=mesh(new THREE.SphereGeometry(.25,20,16),skin,head);skull.scale.set(.94,1.04,.9);
    const hairCap=mesh(new THREE.SphereGeometry(.263,20,12,0,Math.PI*2,0,Math.PI*.52),hair,head);hairCap.position.y=.035;hairCap.scale.set(.98,1.02,.94);
    for(const side of [-1,1]){const ear=mesh(new THREE.SphereGeometry(.072,10,8),skin,head);ear.position.set(side*.235,-.015,0);ear.scale.set(.48,1,.58);}
    const face=mesh(new THREE.PlaneGeometry(.4,.45),new THREE.MeshBasicMaterial({map:portraitTexture(name),transparent:true,alphaTest:.05,toneMapped:false}),head,false);face.position.set(0,-.012,.272);face.rotation.x=-.025;face.renderOrder=2;
    const headset=mesh(new THREE.CylinderGeometry(.06,.06,.065,10),gear,head);headset.rotation.z=Math.PI/2;headset.position.set(.255,0,0);const mic=mesh(new THREE.CylinderGeometry(.009,.009,.2,6),gear,head);mic.rotation.z=1.1;mic.position.set(.205,-.12,.1);
    function limb(side,arm){
      const pivot=new THREE.Group();pivot.position.set(side*(arm?.37:.18),arm?1.42:.95,0);body.add(pivot);
      const upper=mesh(new THREE.CapsuleGeometry(arm?.088:.115,arm?.28:.32,4,10),arm?cloth:black,pivot);upper.position.y=arm?-.19:-.24;
      const pad=mesh(new THREE.SphereGeometry(arm?.115:.135,10,8),gear,pivot);pad.position.set(0,arm?-.08:-.34,arm?0:.065);pad.scale.set(1,.72,1);
      const lowerPivot=new THREE.Group();lowerPivot.position.y=arm?-.4:-.46;pivot.add(lowerPivot);const joint=mesh(new THREE.SphereGeometry(arm?.09:.11,10,8),gear,lowerPivot);joint.scale.set(1,.8,1);
      const lower=mesh(new THREE.CapsuleGeometry(arm?.074:.098,arm?.26:.3,4,10),arm?(blue?skin:cloth):black,lowerPivot);lower.position.y=arm?-.17:-.21;
      const band=mesh(new THREE.CylinderGeometry(arm?.083:.105,arm?.083:.105,.055,10),accent,lowerPivot);band.position.y=arm?-.055:-.06;
      if(arm){const glove=mesh(new THREE.SphereGeometry(.095,12,9),gear,lowerPivot);glove.position.y=-.38;}else{const boot=mesh(new THREE.BoxGeometry(.22,.18,.34),gear,lowerPivot);boot.position.set(0,-.38,.065);const sole=mesh(new THREE.BoxGeometry(.235,.04,.36),black,lowerPivot);sole.position.set(0,-.475,.065);}
      pivot.userData.lower=lowerPivot;return pivot;
    }
    const leftArm=limb(-1,true),rightArm=limb(1,true),leftLeg=limb(-1,false),rightLeg=limb(1,false);
    leftArm.rotation.set(-.72,0,-.18);rightArm.rotation.set(-1.02,0,.18);leftArm.userData.lower.rotation.x=-.42;rightArm.userData.lower.rotation.x=-.34;
    const gun=createGun(weapon,false);gun.scale.setScalar(.68);gun.position.set(.14,1.16,.3);gun.rotation.set(-.12,Math.PI,0);body.add(gun);
    const light=new THREE.PointLight(blue?0x00aaff:0xff1838,.75,2.5);light.position.set(0,1.3,.45);g.add(light);
    g.userData.parts={body,head,leftArm,rightArm,leftLeg,rightLeg,gun};g.userData.character=name;g.traverse(o=>{if(o.isMesh){o.userData.fighter=name;o.castShadow=true;}});return g;
  }



















  function createGun(type,firstPerson=true){
    const g=new THREE.Group(),dark=mat(0x202a31,.26,.78),metal=mat(0x71818a,.22,.88),accent=mat(weapons[type]?.color||0x55d9ff,.24,.55,{emissive:weapons[type]?.color||0x55d9ff,emissiveIntensity:.12}),grip=mat(0x303638,.88,.04),black=mat(0x0d1216,.35,.65);
    const add=(geo,ma,x,y,z)=>{const m=mesh(geo,ma,g);m.position.set(x,y,z);return m;},boxPart=(w,h,d,ma,x,y,z)=>add(new THREE.BoxGeometry(w,h,d),ma,x,y,z),tube=(r,len,ma,x,y,z,open=false)=>{const m=add(new THREE.CylinderGeometry(r,r,len,16,1,open),ma,x,y,z);m.rotation.x=Math.PI/2;return m;};
    const long=type==='sniper'?1.42:type==='rifle'?1.08:type==='shotgun'?1.2:type==='smg'?.76:.56;
    // Receiver, upper assembly, ejection port, charging handle and fastener detail.
    boxPart(.19,.22,long*.7,dark,0,0,-long*.34);boxPart(.15,.105,long*.76,metal,0,.135,-long*.39);
    boxPart(.012,.075,.2,black,.101,.025,-long*.3);boxPart(.018,.035,.13,accent,.109,.04,-long*.32);
    const bolt=boxPart(.07,.035,.08,metal,.145,.12,-long*.17);g.userData.bolt=bolt;
    for(const side of [-1,1])for(let i=0;i<4;i++){const screw=add(new THREE.CylinderGeometry(.012,.012,.008,8),metal,side*.102,.075,-long*(.16+i*.16));screw.rotation.z=Math.PI/2;}
    // Picatinny rail and individual slots remain visible in hip fire.
    boxPart(.085,.035,long*.65,black,0,.21,-long*.38);for(let i=0;i<9;i++)boxPart(.105,.025,.025,metal,0,.232,-long*(.12+i*.064));
    const barrel=tube(type==='shotgun'?.048:type==='sniper'?.037:.032,long*.66,metal,0,.035,-long*.99);
    const muzzleZ=-long*1.34;tube(type==='shotgun'?.065:.052,.13,black,0,.035,muzzleZ+.045);for(let i=0;i<4;i++)boxPart(.012,.025,.07,metal,(i-1.5)*.025,.035,muzzleZ+.04);
    // Pistol slide serrations, SMG ventilation, rifle/shotgun handguards.
    if(type==='pistol'){boxPart(.17,.115,.5,metal,0,.11,-.25);for(let i=0;i<6;i++)boxPart(.18,.065,.012,black,0,.11,-.04-i*.025);boxPart(.11,.3,.17,grip,0,-.2,-.05).rotation.x=-.18;}
    else{boxPart(.17,.17,long*.42,dark,0,-.005,-long*.72);for(const side of [-1,1])for(let i=0;i<5;i++)boxPart(.012,.055,.075,black,side*.091,.015,-long*(.57+i*.07));}
    if(type==='smg'){tube(.055,.34,black,0,.035,-1.02);boxPart(.055,.32,.08,metal,0,-.03,.17);boxPart(.32,.055,.07,metal,0,.11,.2);}
    if(type==='shotgun'){tube(.045,.82,metal,0,-.085,-.69);const pump=tube(.095,.38,grip,0,-.075,-.72);g.userData.pump=pump;for(let i=0;i<7;i++)tube(.098,.012,black,0,-.075,-.87+i*.05);}
    // Magazine, angled grip, trigger and guard.
    const gripPart=boxPart(.13,.32,.18,grip,0,-.235,-long*.13);gripPart.rotation.x=-.2;
    let magazine=null;if(type!=='shotgun'){magazine=boxPart(type==='pistol'?.105:.15,type==='sniper'?.25:type==='pistol'?.25:.38,type==='pistol'?.13:.2,dark,0,-.27,-long*(type==='pistol'?.13:.43));magazine.rotation.x=type==='rifle'?.13:0;boxPart(.16,.035,.22,accent,0,magazine.position.y-(type==='pistol'?.13:.2),magazine.position.z);}
    else magazine=boxPart(.09,.12,.3,dark,0,-.18,-.28);
    g.userData.magazine=magazine;if(magazine)magazine.userData.baseY=magazine.position.y;boxPart(.035,.12,.025,metal,0,-.12,-long*.2).rotation.x=-.35;const guard=add(new THREE.TorusGeometry(.075,.012,6,14,Math.PI),black,0,-.12,-long*.2);guard.rotation.x=Math.PI/2;
    // Stock geometry differs by platform and frames the weapon rather than hiding it.
    if(type==='rifle'||type==='sniper'){boxPart(.17,.16,.38,dark,0,.005,.24);boxPart(.21,.3,.1,grip,0,-.025,.47);boxPart(.07,.07,.32,metal,0,.04,.18);if(type==='sniper')boxPart(.14,.12,.22,grip,0,-.16,.2);}
    if(type==='shotgun'){boxPart(.18,.22,.48,grip,0,-.035,.29);boxPart(.21,.3,.09,black,0,-.04,.56);}
    // True common sight heights are used by ADS, including an open scope tube.
    const sightY=type==='sniper'?.31:type==='pistol'?.205:type==='shotgun'?.19:.285;
    if(type==='sniper'){tube(.075,.58,black,0,sightY,-.37,true);for(const z of [-.64,-.1])tube(.09,.055,metal,0,sightY,z,true);const lens=add(new THREE.CircleGeometry(.066,20),new THREE.MeshBasicMaterial({color:0x72cbe8,transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false}),0,sightY,-.665);boxPart(.025,.13,.035,metal,0,.24,-.42);boxPart(.025,.13,.035,metal,0,.24,-.15);}
    else{const rear=add(new THREE.TorusGeometry(.043,.009,6,14),black,0,sightY,.015);const front=boxPart(.014,.065,.018,accent,0,sightY-.025,-long*1.03);boxPart(.09,.025,.04,black,0,sightY-.047,.015);}
    // Accent inlays and original platform markings.
    boxPart(.202,.025,long*.28,accent,0,-.055,-long*.38);for(let i=0;i<3;i++)boxPart(.204,.018,.035,metal,0,.07,-long*(.25+i*.07));
    const muzzle=new THREE.Object3D();muzzle.position.set(0,.035,muzzleZ);g.add(muzzle);g.userData.muzzle=muzzle;g.userData.ads=new THREE.Vector3(0,-sightY,type==='pistol'?-.48:-.52);g.userData.sightY=sightY;g.userData.type=type;return g;
  }
  function animateFighter(g,t,speed=0,victory=false){if(!g?.userData.parts)return;const p=g.userData.parts,phase=t*(speed>5?11:8),w=Math.sin(phase)*Math.min(.68,speed*.115);p.leftLeg.rotation.x=w;p.rightLeg.rotation.x=-w;p.leftLeg.userData.lower.rotation.x=Math.max(0,-w)*.72;p.rightLeg.userData.lower.rotation.x=Math.max(0,w)*.72;if(victory){p.leftArm.rotation.z=-2.65;p.rightArm.rotation.z=2.65;p.leftArm.rotation.x=Math.sin(t*5)*.2;p.rightArm.rotation.x=-Math.sin(t*5)*.2;p.leftArm.userData.lower.rotation.x=-.2;p.rightArm.userData.lower.rotation.x=-.2;p.body.position.y=Math.abs(Math.sin(t*3))*.1;p.head.rotation.y=Math.sin(t*2)*.25;p.gun.rotation.x=.25;}else{p.leftArm.rotation.x=-.72-w*.18;p.rightArm.rotation.x=-1.02+w*.16;p.leftArm.rotation.z=-.18;p.rightArm.rotation.z=.18;p.leftArm.userData.lower.rotation.x=-.42+w*.08;p.rightArm.userData.lower.rotation.x=-.34-w*.08;p.body.position.y=Math.abs(Math.sin(phase))*Math.min(.035,speed*.006);p.body.rotation.z=Math.sin(phase*.5)*Math.min(.022,speed*.003);p.head.rotation.y=Math.sin(t*.8)*.055;p.head.rotation.x=Math.sin(t*.55)*.018;p.gun.rotation.x=-.12+Math.sin(phase)*Math.min(.018,speed*.003);}}

  function buildMenuWorld(){if(!THREE)return;state='menu';paused=false;hideScreens();menu.hidden=false;hud.hidden=true;mobile.hidden=true;$('#em-shade',section).hidden=false;baseScene(0x020912,0x06131e);camera.position.set(0,2.6,8);camera.lookAt(0,1.2,0);
    const floor=mesh(new THREE.CylinderGeometry(6.5,7,0.5,48),mat(0x101d25,.3,.65));floor.position.y=-.28;const ring=mesh(new THREE.TorusGeometry(5.7,.035,8,64),new THREE.MeshBasicMaterial({color:0x23bde9}));ring.rotation.x=Math.PI/2;ring.position.y=.01;
    const enzo=createFighter('Enzo',selectedWeapon),mathias=createFighter('Mathias','sniper');enzo.position.set(-1.8,0,0);enzo.rotation.y=.55;mathias.position.set(1.8,0,0);mathias.rotation.y=-.55;world.add(enzo,mathias);menuActors=[enzo,mathias];
    const blue=new THREE.PointLight(0x00aaff,35,13,2);blue.position.set(-3,3,2);scene.add(blue);const red=new THREE.PointLight(0xff2445,35,13,2);red.position.set(3,3,2);scene.add(red);
    for(let i=0;i<8;i++){const pillar=box((i-3.5)*2,-.1,-5-Math.abs(i-3.5),1.2,5+Math.random()*4,1.2,mat(0x0b1822,.8,.2),false);pillar.castShadow=false;}addSmoke(new THREE.Vector3(0,0,-1),18);setConnection(mode==='multiplayer'&&connection==='connected'?'P2P connected':'Single player',connection==='connected'?'connected':'');audio.music('menu');}

  function makePalm(x,z,s=1){const trunk=proceduralMaterial('wood',0x826246,1,0,[2,5]),leaf=mat(0x2d8a58,.82,0,{side:THREE.DoubleSide});const g=new THREE.Group();g.position.set(x,0,z);world.add(g);for(let i=0;i<6;i++){const seg=cylinder(Math.sin(i*.25)*.09*s,i*.68*s,0,.11*s,.16*s,.76*s,trunk,g,10);seg.rotation.z=.035*i;}for(let i=0;i<10;i++){const verts=[],idx=[],segments=6;for(let j=0;j<=segments;j++){const t=j/segments,len=3.1*s*t,w=Math.sin(Math.PI*t)*.48*s+.015;verts.push(len,-.62*s*t*t,-w,len,-.62*s*t*t,w);if(j<segments){const n=j*2;idx.push(n,n+1,n+2,n+1,n+3,n+2);}}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();const f=mesh(geo,leaf,g);f.position.y=4.15*s;f.rotation.y=i*Math.PI/5;}for(let i=0;i<4;i++){const c=mesh(new THREE.SphereGeometry(.14*s,9,7),mat(0x6d4b2d),g);c.position.set(Math.cos(i*1.57)*.2,3.9*s,Math.sin(i*1.57)*.2);}return g;}
  function makeContainer(x,z,color=0x23627a,rot=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;world.add(g);const painted=proceduralMaterial('metal',color,.5,.48,[3,2]),trim=mat(0x26373e,.55,.6);const body=mesh(new THREE.BoxGeometry(6,2.6,2.5),painted,g);body.position.set(0,1.3,0);for(let i=-5;i<=5;i++)for(const side of [-1,1]){const rib=mesh(new THREE.BoxGeometry(.065,2.3,.065),trim,g);rib.position.set(i*.5,1.3,side*1.275);}for(const y of [.08,2.52]){for(const side of [-1,1]){const rail=mesh(new THREE.BoxGeometry(6.12,.09,.09),trim,g);rail.position.set(0,y,side*1.28);}}for(const x0 of [-3.02,3.02])for(const z0 of [-1.27,1.27]){const post=mesh(new THREE.BoxGeometry(.12,2.65,.12),trim,g);post.position.set(x0,1.32,z0);}for(const x0 of [-1.45,0,1.45]){const bar=mesh(new THREE.BoxGeometry(.055,2.15,.07),trim,g);bar.position.set(x0,1.3,1.32);}const c={box:new THREE.Box3().setFromObject(g),mesh:body,active:true,kind:'container'};colliders.push(c);body.userData.collider=c;hitMeshes.push(body);}
  function makeVehicle(x,z,rot=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;world.add(g);const paint=proceduralMaterial('metal',0x355c50,.38,.58,[2,2]),rubber=mat(0x171b1d,.95,0),trim=mat(0x303b40,.35,.75),glass=mat(0x8ac6d6,.08,.35,{transparent:true,opacity:.58});const b=mesh(new THREE.BoxGeometry(3.6,.75,1.8),paint,g);b.position.y=.85;const top=mesh(new THREE.BoxGeometry(1.9,.75,1.65),paint,g);top.position.set(-.3,1.55,0);const wind=mesh(new THREE.BoxGeometry(.08,.52,1.42),glass,g);wind.position.set(.7,1.57,0);for(const side of [-1,1]){const windowSide=mesh(new THREE.BoxGeometry(1.25,.48,.035),glass,g);windowSide.position.set(-.35,1.58,side*.84);const bumper=mesh(new THREE.BoxGeometry(.16,.18,1.9),trim,g);bumper.position.set(side*1.82,.62,0);for(const xx of [-1.15,1.15]){const w=mesh(new THREE.CylinderGeometry(.43,.43,.3,18),rubber,g);w.rotation.x=Math.PI/2;w.position.set(xx,.45,side*.94);const hub=mesh(new THREE.CylinderGeometry(.2,.2,.315,12),trim,g);hub.rotation.x=Math.PI/2;hub.position.copy(w.position);}const light=mesh(new THREE.BoxGeometry(.06,.2,.34),mat(0xffe5a3,.2,.2,{emissive:0xffd47a,emissiveIntensity:.5}),g);light.position.set(1.83,.95,side*.55);}const c={box:new THREE.Box3().setFromObject(g),mesh:b,active:true,kind:'vehicle'};colliders.push(c);b.userData.collider=c;hitMeshes.push(b);}
  function makeDoor(x,z,rot=0){const pivot=new THREE.Group();pivot.position.set(x,0,z);pivot.rotation.y=rot;world.add(pivot);const m=mesh(new THREE.BoxGeometry(1.7,2.55,.12),mat(0x315266,.38,.65),pivot);m.position.set(.85,1.275,0);m.userData.kind='door';const handle=mesh(new THREE.SphereGeometry(.055,8,6),mat(0xd5b66c,.2,.8),m);handle.position.set(.62,0,.09);const d={pivot,mesh:m,open:false,target:0,base:rot,box:new THREE.Box3(),active:true};m.userData.door=d;const c={box:d.box,mesh:m,active:true,kind:'door'};d.collider=c;m.userData.collider=c;colliders.push(c);hitMeshes.push(m);doors.push(d);d.box.setFromObject(m);return d;}
  function makeGlass(x,y,z,w,h,rot=0){const frame=new THREE.Group();frame.position.set(x,y+h/2,z);frame.rotation.y=rot;world.add(frame);const trim=mat(0x354a53,.35,.65);for(const xx of [-w/2,w/2]){const m=mesh(new THREE.BoxGeometry(.075,h+.14,.1),trim,frame);m.position.x=xx;}for(const yy of [-h/2,h/2]){const m=mesh(new THREE.BoxGeometry(w+.14,.075,.1),trim,frame);m.position.y=yy;}const mullion=mesh(new THREE.BoxGeometry(.045,h,.08),trim,frame);const m=mesh(new THREE.BoxGeometry(w,h,.055),mat(0x9de0ed,.06,.28,{transparent:true,opacity:.32,side:THREE.DoubleSide}));m.position.set(x,y+h/2,z);m.rotation.y=rot;m.userData.kind='glass';m.userData.hp=35;const c={box:new THREE.Box3().setFromObject(m),mesh:m,active:true,kind:'glass'};m.userData.collider=c;colliders.push(c);hitMeshes.push(m);return m;}
  function buildArena(){
    baseScene(0x8ccbe0,0xa2c6c8);scene.fog.density=.0048;camera.position.set(0,1.7,0);world.add(camera);makeSky();
    const sand=proceduralMaterial('sand',0xd7c38b,.95,0,[16,4]),grass=proceduralMaterial('grass',0x56815a,.96,0,[18,16]),concrete=proceduralMaterial('concrete',0xa4aaa5,.86,.04,[3,3]),wall=proceduralMaterial('wall',0xe0ddc9,.8,.03,[3,2]),dark=proceduralMaterial('metal',0x3d5159,.58,.42,[3,2]),wood=proceduralMaterial('wood',0x8a6644,.78,0,[4,2]);
    const ground=mesh(new THREE.PlaneGeometry(112,100),grass);ground.rotation.x=-Math.PI/2;ground.userData.kind='ground';ground.receiveShadow=true;hitMeshes.push(ground);
    const beach=mesh(new THREE.PlaneGeometry(112,20),sand);beach.rotation.x=-Math.PI/2;beach.position.set(0,.012,40);const ocean=mesh(new THREE.PlaneGeometry(320,190,24,16),proceduralMaterial('water',0x238fac,.16,.22,[24,16]));ocean.rotation.x=-Math.PI/2;ocean.position.set(0,-.16,135);waterSurfaces.push({mesh:ocean,baseY:-.16,speed:1});const foam=mesh(new THREE.PlaneGeometry(112,1.1),new THREE.MeshBasicMaterial({color:0xd9f5ef,transparent:true,opacity:.58,depthWrite:false}),world,false);foam.rotation.x=-Math.PI/2;foam.position.set(0,.025,49.4);waterSurfaces.push({mesh:foam,baseY:.025,speed:1.7,foam:true});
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
    box(25,-.12,32,18,.2,10,wall,false);const pool=mesh(new THREE.PlaneGeometry(14,7),mat(0x39c9dc,.08,.2,{transparent:true,opacity:.82}));pool.rotation.x=-Math.PI/2;pool.position.set(25,.02,32);box(17.7,0,32,.3,.55,8,wall);box(32.3,0,32,.3,.55,8,wall);
    const canal=mesh(new THREE.PlaneGeometry(80,5),mat(0x2b93a6,.14,.28));canal.rotation.x=-Math.PI/2;canal.position.set(-7,.018,35);box(-3,.55,35,12,.35,5,wood,false);for(let i=0;i<8;i++){box(-10+i*.7,0,31.8+i*.4,.72,.12+i*.14,1.4,wood,false);box(4-i*.7,0,38.2-i*.4,.72,.12+i*.14,1.4,wood,false);}box(-3,.7,32.3,12,.12,.12,dark,false);box(-3,.7,37.7,12,.12,.12,dark,false);
    // Elevated eastern deck with a true walkable ramp, posts and handrails.
    box(41,2.1,-4,12,.35,12,concrete,false);for(let i=0;i<12;i++)box(35+i*.55,i*.175,4,.58,.18+i*.175,3,concrete,false);box(47,0,-4,.4,2.2,12,dark);for(let z=-9;z<=1;z+=2.5){box(35.2,2.25,z,.09,1,.09,dark,false);box(46.7,2.25,z,.09,1,.09,dark,false);}box(35.2,3.2,-4,.1,.1,12,dark,false);box(46.7,3.2,-4,.1,.1,12,dark,false);
    makeVehicle(-6,-32,.3);makeVehicle(38,22,-.5);makeVehicle(-42,-25,Math.PI/2);
    [[-48,30,1.2],[-46,-36,1.1],[46,-34,1.2],[48,36,1],[-14,40,.9],[9,42,1.1],[37,-30,.9],[-48,18,1],[-8,-42,.9],[50,9,1]].forEach(p=>makePalm(...p));
    const rockMat=proceduralMaterial('concrete',0x7f8983,.94,.02,[2,2]);for(let i=0;i<18;i++){const r=mesh(new THREE.DodecahedronGeometry(.3+(i%4)*.12,0),rockMat,world,false);r.position.set(-50+i*5.8,.12+(i%3)*.04,43.5+(i%4)*.85);r.scale.set(1.4,.65+(i%3)*.12,1);r.rotation.set(i*.37,i*.71,i*.19);}
    // Map navigation graph; edges are validated against real colliders.
    const pts=[[-45,35],[-30,35],[-15,35],[0,27],[15,28],[35,25],[45,15],[45,0],[42,-18],[27,-32],[8,-32],[-10,-32],[-28,-34],[-45,-30],[-45,-12],[-39,2],[-39,20],[-25,14],[-13,20],[0,17],[8,7],[7,-5],[-5,-5],[-25,-2],[-22,-15],[22,-15],[25,0],[15,10],[-3,35]];
    waypoints=pts.map((p,i)=>({id:i,pos:new THREE.Vector3(p[0],0,p[1]),edges:[]}));for(let i=0;i<waypoints.length;i++)for(let j=i+1;j<waypoints.length;j++){const a=waypoints[i].pos,b=waypoints[j].pos;if(a.distanceTo(b)<24&&segmentClear(a,b)){waypoints[i].edges.push(j);waypoints[j].edges.push(i);}}
    player=makePlayer(selectedCharacter);opponent=makeOpponent(selectedCharacter==='Enzo'?'Mathias':'Enzo');world.add(opponent.group);buildFirstPerson();resetPositions();
  }
  function segmentClear(a,b){const d=tmpV.copy(b).sub(a),len=d.length();raycaster.set(new THREE.Vector3(a.x,.8,a.z),d.normalize());raycaster.far=len;const hits=raycaster.intersectObjects(hitMeshes.filter(m=>m.userData.kind!=='ground'),false);return !hits.length;}
  function groundHeight(x,z){if(x>-10&&x<4&&z>31.5&&z<38.5)return .73;if(x>=35&&x<=41.5&&z>2.4&&z<5.6)return clamp((x-35)/6.5*2.1,0,2.1);if(x>41.5&&x<47&&z>-10&&z<5.6)return 2.1;return 0;}
  function makePlayer(character){return {character,pos:new THREE.Vector3(),vel:new THREE.Vector3(),hp:100,height:1.72,crouch:false,onGround:true,weapon:selectedWeapon,ammo:Object.fromEntries(weaponKeys.map(k=>[k,{mag:weapons[k].mag,reserve:weapons[k].reserve}])),shots:0,hits:0};}
  function makeOpponent(character){const group=createFighter(character,'rifle');return {character,group,pos:group.position,hp:100,vel:new THREE.Vector3(),yaw:0,targetYaw:0,path:[],pathAt:0,lastThink:0,lastShot:0,seen:false,remote:false};}
  function syncCamera(){if(!camera||!player)return;const height=player.crouch?1.15:1.68;camera.position.set(player.pos.x,player.pos.y+height+Math.sin(bob)*.025,player.pos.z);camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch-recoil;camera.rotation.z=0;camera.updateMatrixWorld();}
  function resetPositions(){if(!player||!opponent)return;const flip=player.character==='Mathias';player.pos.set(flip?40:-40,0,flip?-30:28);opponent.pos.set(flip?-40:40,0,flip?28:-30);const dx=opponent.pos.x-player.pos.x,dz=opponent.pos.z-player.pos.z;yaw=Math.atan2(-dx,-dz);pitch=0;recoil=0;bob=0;player.vel.set(0,0,0);opponent.group.rotation.y=Math.atan2(-dx,-dz);opponent.targetYaw=opponent.group.rotation.y;opponent.group.visible=true;player.hp=opponent.hp=100;roundTimer=120;overtime=false;reloading=false;firing=false;aiming=false;syncCamera();}
  function buildFirstPerson(){if(!camera||!player)return;if(fighterRig)camera.remove(fighterRig);if(weaponLight)camera.remove(weaponLight);fighterRig=new THREE.Group();fighterRig.visible=true;camera.add(fighterRig);fighterRig.userData.arms=[];const skin=mat(player.character==='Enzo'?0xca916b:0xb97c56,.76,0),sleeve=mat(player.character==='Enzo'?0x426f91:0xb8a58a,.88,0),accent=mat(player.character==='Enzo'?0x28caff:0xff465c,.34,.4,{emissive:player.character==='Enzo'?0x0b6280:0x70101c,emissiveIntensity:.16}),glove=mat(0x252d31,.74,.1);
    for(const side of [-1,1]){const arm=mesh(new THREE.CapsuleGeometry(.095,.55,5,10),sleeve,fighterRig,false);arm.rotation.x=Math.PI/2.35;arm.rotation.z=side*.2;arm.position.set(side*.29,-.43,-.39);arm.userData.side=side;fighterRig.userData.arms.push(arm);const cuff=mesh(new THREE.CylinderGeometry(.108,.108,.11,12),accent,arm,false);cuff.position.y=-.34;const pad=mesh(new THREE.BoxGeometry(.12,.07,.18),glove,arm,false);pad.position.set(0,-.24,.035);}
    const gun=createGun(player.weapon,true);gun.position.set(.25,-.27,-.78);fighterRig.add(gun);fighterRig.userData.gun=gun;
    const type=player.weapon,long=type==='sniper'?1.42:type==='rifle'?1.08:type==='shotgun'?1.2:type==='smg'?.76:.56;
    function hand(x,y,z,support){const h=new THREE.Group();h.position.set(x,y,z);gun.add(h);const palm=mesh(new THREE.SphereGeometry(.105,12,9),glove,h,false);palm.scale.set(.85,1.05,1.25);for(let i=0;i<4;i++){const finger=mesh(new THREE.CapsuleGeometry(.018,.095,3,6),i===0?skin:glove,h,false);finger.rotation.x=Math.PI/2;finger.rotation.z=support?.35:-.25;finger.position.set((i-1.5)*.035,-.045,-.065);}const thumb=mesh(new THREE.CapsuleGeometry(.025,.09,3,6),skin,h,false);thumb.rotation.z=support?-.8:.8;thumb.position.set(support?-.09:.09,.02,-.01);return h;}
    hand(.025,-.23,-long*.13,false);hand(-.025,type==='pistol'?-.2:-.12,type==='pistol'?-.25:-long*.7,true);
    const flash=new THREE.Group();flash.position.copy(gun.userData.muzzle.position);gun.add(flash);const flameMat=new THREE.MeshBasicMaterial({color:0xffe29a,transparent:true,opacity:.95,depthTest:false,depthWrite:false});const core=mesh(new THREE.SphereGeometry(.075,8,6),flameMat,flash,false);const flame=mesh(new THREE.ConeGeometry(.11,.34,7),flameMat,flash,false);flame.rotation.x=-Math.PI/2;flame.position.z=-.15;flash.visible=false;fighterRig.userData.flash=flash;const light=new THREE.PointLight(0xffb04a,0,5);light.position.copy(flash.position);gun.add(light);fighterRig.userData.flashLight=light;
    weaponLight=new THREE.PointLight(0xfff0d8,8,4.5,1.4);weaponLight.position.set(.15,.25,.15);camera.add(weaponLight);
    fighterRig.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.renderOrder=1000;o.castShadow=false;o.receiveShadow=false;const materials=Array.isArray(o.material)?o.material:[o.material];materials.forEach(m=>{m.depthTest=false;m.depthWrite=false;});}});
  }

  function setupMatch(newMode='ai',level=aiLevel){
    if(!THREE||!renderer){state='game';active=true;ensureEngine().then(ok=>{if(ok&&state==='game')setupMatch(newMode,level);});return;}
    state='game';active=true;mode=newMode;aiLevel=level;matchStats={shots:0,hits:0,eliminations:0,rounds:0};roundWins={Enzo:0,Mathias:0};round=0;resultCommitted=false;roundRecorded=false;matchWinner='';
    if(mode==='ai'){matchId='local-'+Date.now()+'-'+Math.random().toString(36).slice(2,8);connection='offline';setConnection('AI · '+aiLevel);}
    buildArena();hideScreens();hud.hidden=false;mobile.hidden=!touch;$('#em-shade',section).hidden=true;startCountdown();audio.music('battle');updateHUD();lastTime=performance.now();renderer.render(scene,camera);
  }
  function startCountdown(){round++;roundRecorded=false;player.hp=opponent.hp=100;player.ammo=Object.fromEntries(weaponKeys.map(k=>[k,{mag:weapons[k].mag,reserve:weapons[k].reserve}]));player.weapon=selectedWeapon;buildFirstPerson();resetPositions();countdownStart=performance.now();countdownRemaining=3.35;countdownLast=4;paused=false;state='game';hud.hidden=false;mobile.hidden=!touch;pauseEl.hidden=true;$('#em-message',section).hidden=true;$('#em-count',section).hidden=false;$('#em-count',section).textContent='3';feed(`Round ${round} — first to 2 rounds wins`);updateLockHint();if(mode==='multiplayer'&&isHost)sendNet('round',{phase:'countdown',round,wins:roundWins,matchId,start:Date.now()+3200});syncCamera();renderer.render(scene,camera);}
  function beginPlaying(){countdownStart=0;countdownRemaining=0;$('#em-count',section).hidden=true;feed('GO — weapons free');updateLockHint();if(!touch)requestLock();audio.play('go');}
  function updateLockHint(){const e=$('#em-lock-hint',section);if(e)e.hidden=!(state==='game'&&!touch&&!paused&&document.pointerLockElement!==renderer?.domElement);}
  function requestLock(){if(!renderer||touch||state!=='game'||paused||document.pointerLockElement===renderer.domElement)return;try{const p=renderer.domElement.requestPointerLock?.();if(p?.catch)p.catch(()=>updateLockHint());}catch(_){updateLockHint();}updateLockHint();}
  function useDoor(){if(!player)return;let best=null,dist=3.2;for(const d of doors){const p=new THREE.Vector3();d.mesh.getWorldPosition(p);const dd=p.distanceTo(player.pos);if(dd<dist){best=d;dist=dd;}}if(best){best.open=!best.open;best.target=best.base+(best.open?-Math.PI/2:0);audio.play('door',best.mesh.position);feed(best.open?'Door opened':'Door closed');}else toast('No interactive door nearby');}
  function collides(pos,height=player?.height||1.7){const r=.38,feet=pos.y;for(const c of colliders){if(!c.active)continue;const b=c.box;if(feet>=b.max.y-.06||feet+height<=b.min.y+.03)continue;const x=clamp(pos.x,b.min.x,b.max.x),z=clamp(pos.z,b.min.z,b.max.z);if((pos.x-x)**2+(pos.z-z)**2<r*r)return true;}return Math.abs(pos.x)>54||pos.z<-48||pos.z>47;}
  function moveEntity(pos,dx,dz,height=1.7){dx=safeNumber(dx,0,-10,10);dz=safeNumber(dz,0,-10,10);const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.18)),sx=dx/steps,sz=dz/steps;for(let i=0;i<steps;i++){const p=tmpV2.copy(pos);p.x+=sx;if(!collides(p,height))pos.x=p.x;p.copy(pos);p.z+=sz;if(!collides(p,height))pos.z=p.z;}pos.y=groundHeight(pos.x,pos.z);}
  function switchWeapon(key){if(!player||!weapons[key]||player.weapon===key||reloading)return;player.weapon=key;selectedWeapon=key;aiming=false;buildFirstPerson();audio.play('reload');updateWeaponButtons();updateHUD();}
  function reload(){if(!player||state!=='game'||countdownStart||reloading||roundRecorded)return;const a=player.ammo[player.weapon],w=weapons[player.weapon];if(a.mag>=w.mag||a.reserve<=0)return;reloading=true;reloadEnd=elapsed+w.reload;aiming=false;audio.play('reload');feed('Reloading '+w.name);}
  function finishReload(){const a=player.ammo[player.weapon],w=weapons[player.weapon],need=w.mag-a.mag,take=Math.min(need,a.reserve);a.mag+=take;a.reserve-=take;reloading=false;updateHUD();}
  function fireWeapon(){if(!player||state!=='game'||paused||countdownStart||reloading||roundRecorded)return;const now=elapsed||performance.now()/1000,w=weapons[player.weapon],a=player.ammo[player.weapon];if(now-lastShot<w.rate)return;if(a.mag<=0){audio.play('empty');lastShot=now;return;}lastShot=now;a.mag--;recoil=Math.min(.15,recoil+w.recoil);pitch=clamp(pitch+w.recoil,-1.45,1.45);vibrate(18);
    const rig=fighterRig,flash=rig?.userData.flash,flashLight=rig?.userData.flashLight;if(flash)flash.visible=true;if(flashLight)flashLight.intensity=16;setTimeout(()=>{if(flash)flash.visible=false;if(flashLight)flashLight.intensity=0;},48);
    const origin=camera.getWorldPosition(new THREE.Vector3()),dirs=[];for(let i=0;i<w.pellets;i++){const spread=w.spread*(aiming?.38:1)*(player.crouch?.75:1);const dir=new THREE.Vector3((Math.random()-.5)*spread,(Math.random()-.5)*spread,-1).applyQuaternion(camera.quaternion).normalize();dirs.push([dir.x,dir.y,dir.z]);recordShot();if(mode==='ai')traceShot(origin,dir,w,true);else traceVisualOnly(origin,dir,w);}
    if(mode==='multiplayer'&&net.fire)net.fire({origin:origin.toArray(),dirs,weapon:player.weapon,time:Date.now()});audio.play('shot',null,player.weapon);ejectShell();updateHUD();}
  function recordShot(){stats.shots++;if(matchStats)matchStats.shots++;saveStats();}
  function recordHit(){stats.hits++;if(matchStats)matchStats.hits++;saveStats();const c=$('#em-cross',section);if(c){c.classList.add('hit');setTimeout(()=>c.classList.remove('hit'),100);}audio.play('hit');}
  function traceVisualOnly(origin,dir,w){const hit=rayWorld(origin,dir,w.range,false);const end=hit?hit.point:origin.clone().addScaledVector(dir,w.range);tracer(origin,end,w.color);if(hit&&(hit.object.userData.kind==='glass'||hit.object.userData.kind==='door'))resolveEnvironmentHit(hit,w.damage);}
  function rayWorld(origin,dir,range,includeOpponent=true){raycaster.set(origin,dir);raycaster.far=range;const objects=hitMeshes.filter(m=>m.parent&&m.userData.collider?.active!==false);if(includeOpponent&&opponent?.group)objects.push(opponent.group);const hits=raycaster.intersectObjects(objects,true);return hits.find(h=>h.object.visible&&h.object.material?.opacity!==0)||null;}
  function traceShot(origin,dir,w,local){const hit=rayWorld(origin,dir,w.range,true),end=hit?hit.point:origin.clone().addScaledVector(dir,w.range),muzzle=local&&fighterRig?.userData.gun?.userData.muzzle?fighterRig.userData.gun.userData.muzzle.getWorldPosition(new THREE.Vector3()):origin;tracer(muzzle,end,w.color);if(!hit)return;const fighter=hit.object.userData.fighter;if(fighter&&fighter===opponent.character){if(local){damageOpponent(w.damage,hit.point,true);recordHit();}else damageOpponent(w.damage,hit.point,false);impact(hit.point,0xff5367,5);}else{resolveEnvironmentHit(hit,w.damage);impact(hit.point,0xffd598,4);audio.play('impact',hit.point);}}
  function resolveEnvironmentHit(hit,damage){const o=hit.object;if(o.userData.kind==='glass'&&o.parent){o.userData.hp-=damage;if(o.userData.hp<=0){o.userData.collider.active=false;o.visible=false;hitMeshes=hitMeshes.filter(x=>x!==o);audio.play('glass',hit.point);impact(hit.point,0x9eefff,22);feed('Glass shattered');}}else if(o.userData.kind==='door'){impact(hit.point,0xffd598,3);}}
  function damageOpponent(amount,point,local){if(mode==='multiplayer'&&!isHost)return;if(opponent.hp<=0)return;opponent.hp=Math.max(0,opponent.hp-amount);if(mode==='multiplayer')sendNet('health',{target:'guest',hp:opponent.hp,by:player.character});if(opponent.hp<=0){if(local){matchStats.eliminations++;stats.eliminations++;saveStats();}completeRound(player.character);}updateHUD();}
  function damagePlayer(amount,by=opponent?.character||'Mathias'){if(player.hp<=0||countdownStart)return;player.hp=Math.max(0,player.hp-amount);const d=$('#em-damage',section);d.style.opacity=.85;setTimeout(()=>d.style.opacity=0,160);vibrate([35,25,35]);feed(`${by} hit you for ${Math.round(amount)}`);if(mode==='multiplayer'&&isHost)sendNet('health',{target:'host',hp:player.hp,by});if(player.hp<=0)completeRound(by);updateHUD();}
  function tracer(a,b,color){const geo=new THREE.BufferGeometry().setFromPoints([a.clone(),b.clone()]),line=new THREE.Line(geo,new THREE.LineBasicMaterial({color,transparent:true,opacity:.9}));scene.add(line);particles.push({mesh:line,vel:new THREE.Vector3(),life:.075,max:.075,tracer:true});}
  function impact(pos,color,count=6){const cap={Low:3,Medium:8,High:16,Ultra:28}[options.quality];count=Math.min(count,cap);for(let i=0;i<count;i++){const m=mesh(new THREE.BoxGeometry(.025,.025,.08),new THREE.MeshBasicMaterial({color}),world,false);m.position.copy(pos);particles.push({mesh:m,vel:new THREE.Vector3((Math.random()-.5)*5,Math.random()*4,(Math.random()-.5)*5),life:.5+Math.random()*.5,max:1});}}
  function ejectShell(){if(!fighterRig)return;const p=camera.getWorldPosition(new THREE.Vector3()),m=mesh(new THREE.CylinderGeometry(.012,.012,.055,6),mat(0xd7ae49,.25,.8),world,false);m.position.copy(p);particles.push({mesh:m,vel:new THREE.Vector3((Math.random()+1)*1.2,1.3,(Math.random()-.5)).applyQuaternion(camera.quaternion),life:1,max:1});}

  function updateWeaponPose(dt){if(!fighterRig||!player)return;const gun=fighterRig.userData.gun;if(!gun)return;const ads=gun.userData.ads||new THREE.Vector3(0,-.2,-.5),moving=keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD||Math.abs(joy.x)+Math.abs(joy.y)>.1,sprint=(keys.ShiftLeft||keys.ShiftRight||mobileSprint)&&!aiming;const tx=aiming?ads.x:.25,ty=(aiming?ads.y:-.27)+(moving?Math.sin(bob)*.012:0),tz=(aiming?ads.z:-.78)+(elapsed-lastShot<.08?.09:0);gun.position.x=lerp(gun.position.x,tx,Math.min(1,dt*14));gun.position.y=lerp(gun.position.y,ty,Math.min(1,dt*14));gun.position.z=lerp(gun.position.z,tz,Math.min(1,dt*16));gun.rotation.y=lerp(gun.rotation.y,aiming?0:-.025,Math.min(1,dt*12));gun.rotation.x=lerp(gun.rotation.x,recoil*.8,Math.min(1,dt*18));fighterRig.rotation.z=lerp(fighterRig.rotation.z,moving?Math.sin(bob*.5)*.018:0,Math.min(1,dt*8));fighterRig.rotation.x=lerp(fighterRig.rotation.x,sprint?.09:0,Math.min(1,dt*8));for(const arm of fighterRig.userData.arms||[]){const side=arm.userData.side;arm.position.x=lerp(arm.position.x,side*(aiming?.15:.29),Math.min(1,dt*12));arm.position.y=lerp(arm.position.y,(aiming?-.34:-.43)+(sprint?-.06:0),Math.min(1,dt*12));arm.position.z=lerp(arm.position.z,aiming?-.34:-.39,Math.min(1,dt*12));arm.rotation.z=lerp(arm.rotation.z,side*(aiming?.08:.2),Math.min(1,dt*12));}if(reloading){const p=clamp(1-Math.abs((reloadEnd-elapsed)/weapons[player.weapon].reload*2-1),0,1);gun.rotation.z=p*.75;gun.position.y-=p*.22;if(gun.userData.magazine)gun.userData.magazine.position.y=gun.userData.magazine.userData.baseY-p*.28;}else{gun.rotation.z=lerp(gun.rotation.z,0,Math.min(1,dt*10));if(gun.userData.magazine)gun.userData.magazine.position.y=lerp(gun.userData.magazine.position.y,gun.userData.magazine.userData.baseY,Math.min(1,dt*12));}}
  function updatePlayer(dt){
    if(countdownStart||paused)return;const forward=(keys.KeyW?1:0)-(keys.KeyS?1:0)-joy.y,side=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x;player.crouch=!!keys.KeyC;const sprint=(keys.ShiftLeft||keys.ShiftRight||mobileSprint)&&forward>0&&!aiming&&!player.crouch;const speed=player.crouch?2.2:sprint?7.4:4.5;const len=Math.hypot(forward,side)||1,sy=Math.sin(yaw),cy=Math.cos(yaw);const dx=(side*cy-forward*sy)/len*speed*dt,dz=(-side*sy-forward*cy)/len*speed*dt;
    const oldY=player.pos.y;moveEntity(player.pos,dx,dz,player.crouch?1.15:player.height);if(!player.onGround||player.vel.y>0){player.vel.y-=18*dt;player.pos.y=oldY+player.vel.y*dt;const floor=groundHeight(player.pos.x,player.pos.z);if(player.pos.y<=floor){player.pos.y=floor;player.vel.y=0;player.onGround=true;}}else player.pos.y=groundHeight(player.pos.x,player.pos.z);
    const moving=Math.abs(forward)+Math.abs(side)>.1;if(moving&&player.onGround){bob+=dt*(sprint?13:8);stepClock-=dt;if(stepClock<=0){audio.play('step');stepClock=sprint?.3:.45;}}syncCamera();recoil=lerp(recoil,0,Math.min(1,dt*9));
    const targetFov=aiming?(player.weapon==='sniper'?28:48):sprint?76:68;camera.fov=lerp(camera.fov,targetFov,Math.min(1,dt*10));camera.updateProjectionMatrix();updateWeaponPose(dt);
    if(firing&&weapons[player.weapon].auto)fireWeapon();if(reloading&&elapsed>=reloadEnd)finishReload();
  }
  function jump(){if(player&&state==='game'&&!countdownStart&&player.onGround&&!player.crouch){player.vel.y=6.3;player.onGround=false;}}
  function updateAI(dt){if(mode!=='ai'||!opponent||countdownStart||opponent.hp<=0||roundRecorded)return;const cfg=difficulty[aiLevel],now=elapsed,toPlayer=tmpV.copy(player.pos).sub(opponent.pos),dist=toPlayer.length();let sees=false;if(dist<weapons.rifle.range){const origin=opponent.pos.clone().add(new THREE.Vector3(0,1.45,0)),target=player.pos.clone().add(new THREE.Vector3(0,player.crouch?.8:1.35,0)),dir=target.clone().sub(origin),len=dir.length();const h=rayWorld(origin,dir.normalize(),len,false);sees=!h||h.point.distanceTo(target)<1.2;}opponent.seen=sees;
    if(now-opponent.lastThink>cfg.reaction){opponent.lastThink=now;if(!sees){opponent.path=findPath(opponent.pos,player.pos);opponent.pathAt=0;}else opponent.path=[];}
    let move=new THREE.Vector3();if(sees){const dir=toPlayer.normalize();opponent.targetYaw=Math.atan2(dir.x,dir.z);if(dist>16)move.copy(dir);else if(dist<7)move.copy(dir).multiplyScalar(-.7);else move.set(dir.z,0,-dir.x).multiplyScalar(Math.sin(now*.8)>0?1:-1);if(now-opponent.lastShot>cfg.cooldown){opponent.lastShot=now;aiShoot(cfg,dist);}}else if(opponent.path.length){const node=waypoints[opponent.path[opponent.pathAt]];if(node){move.copy(node.pos).sub(opponent.pos);move.y=0;if(move.length()<1.3)opponent.pathAt=Math.min(opponent.pathAt+1,opponent.path.length-1);else{move.normalize();opponent.targetYaw=Math.atan2(move.x,move.z);}}}
    if(move.lengthSq()){move.normalize();moveEntity(opponent.pos,move.x*cfg.speed*dt,move.z*cfg.speed*dt);}opponent.group.rotation.y=lerpAngle(opponent.group.rotation.y,opponent.targetYaw,dt*8);animateFighter(opponent.group,now,cfg.speed*move.length());}
  function lerpAngle(a,b,t){let d=(b-a+Math.PI)%(Math.PI*2)-Math.PI;return a+d*clamp(t,0,1);}
  function findPath(from,to){if(!waypoints.length)return[];const nearest=p=>{let best=0,d=Infinity;waypoints.forEach((w,i)=>{const dd=w.pos.distanceToSquared(p);if(dd<d){d=dd;best=i;}});return best;};const start=nearest(from),goal=nearest(to),queue=[start],prev={[start]:-1};while(queue.length){const n=queue.shift();if(n===goal)break;for(const e of waypoints[n].edges)if(prev[e]===undefined){prev[e]=n;queue.push(e);}}if(prev[goal]===undefined)return[];const path=[];let n=goal;while(n!==start&&n>=0){path.unshift(n);n=prev[n];}return path;}
  function aiShoot(cfg,dist){const w=weapons.rifle,origin=opponent.pos.clone().add(new THREE.Vector3(0,1.35,0)),target=player.pos.clone().add(new THREE.Vector3(0,player.crouch?.7:1.3,0)),dir=target.sub(origin).normalize();dir.x+=(Math.random()-.5)*cfg.spread;dir.y+=(Math.random()-.5)*cfg.spread;dir.z+=(Math.random()-.5)*cfg.spread;dir.normalize();audio.play('shot',origin,'rifle');const hit=rayWorld(origin,dir,w.range,false),end=hit?hit.point:origin.clone().addScaledVector(dir,w.range);tracer(origin,end,0xff4058);impact(end,0xffaa77,3);if(!hit||hit.point.distanceTo(player.pos.clone().add(new THREE.Vector3(0,1,0)))<2.2){const hitPlayer=player.pos.clone().add(new THREE.Vector3(0,1,0)).sub(origin),projection=hitPlayer.dot(dir),closest=origin.clone().addScaledVector(dir,projection).distanceTo(player.pos.clone().add(new THREE.Vector3(0,1,0)));if(projection>0&&projection<dist+2&&closest<(player.crouch?.42:.55))damagePlayer(w.damage*cfg.damage,opponent.character);}animateMuzzle(opponent.group);}
  function animateMuzzle(group){const muzzle=group.userData.parts?.gun?.userData.muzzle,p=muzzle?muzzle.getWorldPosition(new THREE.Vector3()):group.position.clone().add(new THREE.Vector3(0,1.3,0));impact(p,0xffd36a,3);}
  function updateRemote(dt){if(mode!=='multiplayer'||!opponent)return;opponent.group.rotation.y=lerpAngle(opponent.group.rotation.y,opponent.targetYaw,dt*12);animateFighter(opponent.group,elapsed,opponent.vel.length());}

  function completeRound(winner){if(state!=='game'||roundRecorded)return;if(mode==='multiplayer'&&!isHost)return;roundRecorded=true;roundWins[winner]=(roundWins[winner]||0)+1;matchStats.rounds++;stats.rounds++;saveStats();feed(`${winner} wins round ${round}`);$('#em-message',section).textContent=`${winner.toUpperCase()} WINS ROUND ${round}`;$('#em-message',section).hidden=false;firing=false;aiming=false;reloading=false;document.exitPointerLock?.();const champion=roundWins[winner]>=2;
    if(mode==='multiplayer')sendNet('round',{phase:'end',round,winner,wins:roundWins,champion,matchId});
    if(champion){matchWinner=winner;setTimeout(()=>finishMatch(winner),1500);}else setTimeout(()=>{if(state==='game')startCountdown();},2400);}
  function finishMatch(winner,networkData=null){if(resultCommitted&&state==='cinematic')return;matchWinner=winner;state='cinematic';cinematicStart=performance.now();paused=false;firing=false;hud.hidden=true;mobile.hidden=true;$('#em-message',section).hidden=true;$('#em-count',section).hidden=true;document.exitPointerLock?.();if(fighterRig)fighterRig.visible=false;
    const data=networkData||{matchId,winner,mode,score:[roundWins.Enzo,roundWins.Mathias]};commitResult(data);setupCinematic(winner);audio.music('victory');audio.play('victory');if(options.speech&&'speechSynthesis'in window){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(`${winner} is the champion of Kike World Arena`);u.rate=.88;u.pitch=.82;speechSynthesis.speak(u);}catch(_){} }}
  function commitResult(data){if(!data.matchId||stats.history.some(h=>h.matchId===data.matchId))return;const won=data.winner===player.character;stats.matches++;if(won){stats.wins++;stats.streak++;stats.bestStreak=Math.max(stats.bestStreak,stats.streak);}else{stats.losses++;stats.streak=0;}stats.lastWinner=data.winner;stats.history.unshift({matchId:data.matchId,date:new Date().toISOString(),mode:data.mode||mode,opponent:opponent.character,result:won?'Win':'Loss',winner:data.winner,score:data.score||[roundWins.Enzo,roundWins.Mathias]});stats.history=stats.history.slice(0,24);saveStats();resultCommitted=true;}
  function setupCinematic(winner){
    // Retain the compound, replace combatants with a winner and an original golden trophy.
    if(opponent?.group)world.remove(opponent.group);const actor=createFighter(winner,'rifle');actor.position.set(0,groundHeight(0,20),20);world.add(actor);previewActor=actor;
    trophy=new THREE.Group();const gold=mat(0xffc738,.18,.88),base=mat(0x3b2514,.35,.6);cylinder(0,0,0,.6,.72,.18,base,trophy,20);cylinder(0,.18,0,.13,.17,.8,gold,trophy,16);const cup=mesh(new THREE.SphereGeometry(.52,20,12,0,Math.PI*2,0,Math.PI*.58),gold,trophy);cup.position.y=1.25;cup.rotation.x=Math.PI;for(const s of [-1,1]){const h=mesh(new THREE.TorusGeometry(.38,.065,8,20,Math.PI),gold,trophy);h.position.set(s*.45,1.25,0);h.rotation.y=s*Math.PI/2;}const star=mesh(new THREE.OctahedronGeometry(.18),gold,trophy);star.position.y=1.55;trophy.position.set(1.4,0,20);world.add(trophy);const glow=new THREE.PointLight(0xffcc55,25,15);glow.position.set(0,4,20);scene.add(glow);addSmoke(new THREE.Vector3(0,0,20),24,0xd7b86c);$('#em-shade',section).hidden=false;$('#em-shade',section).style.background='linear-gradient(0deg,rgba(0,0,0,.75),transparent 55%)';$('#em-cine-title',section).innerHTML=`<small>KIKE WORLD CHAMPION</small><h2>${esc(winner.toUpperCase())}</h2>`;$('#em-cine-title',section).hidden=false;
  }
  function showResultButtons(){const r=$('#em-result',section);r.innerHTML=`<h2>${esc(matchWinner)} CHAMPION</h2><p>${roundWins.Enzo} — ${roundWins.Mathias} · ${matchStats.shots?Math.round(matchStats.hits/matchStats.shots*100):0}% accuracy · result saved on this device</p><div class="row"><button data-action="play-again">Play Again</button><button data-action="rematch">Rematch</button><button data-action="result-stats">View Statistics</button><button data-action="main-menu">Return to Main Menu</button></div>`;r.hidden=false;}
  function updateCinematic(dt,t){const e=(performance.now()-cinematicStart)/1000;if(previewActor){animateFighter(previewActor,e,0,true);previewActor.rotation.y=Math.sin(e*.35)*.25;}if(trophy)trophy.rotation.y+=dt*.6;const radius=reduced?7:6+Math.sin(e*.3);camera.position.set(Math.sin(e*.28)*radius,2.8+Math.sin(e*.5)*.4,20+Math.cos(e*.28)*radius);camera.lookAt(0,1.25,20);if(Math.random()<dt*(options.quality==='Low'?1:4)){const colors=[0xffcf55,0x55dfff,0xff526b];impact(new THREE.Vector3((Math.random()-.5)*10,3+Math.random()*4,18+(Math.random()-.5)*6),colors[Math.floor(Math.random()*3)],20);}if(e>=9&&$('#em-result',section).hidden)showResultButtons();}

  async function joinMultiplayer(host,code){
    await audio.unlock();if(!await ensureEngine())return;cleanupRoom();mode='multiplayer';isHost=host;roomCode=code.toUpperCase();connection='connecting';localReady=peerReady=false;remotePeer=null;setConnection('Connecting P2P…');showMultiplayer();
    try{if(!trystero)trystero=await import('https://esm.run/trystero');room=trystero.joinRoom({appId:'plw2026.github.io/kike-world',identity:'none',relayConfig:{redundancy:5,warnOnRelayFailure:false}},'enzo-mathias-'+roomCode);
      for(const name of ['state','fire','health','ready','round','result','rematch']){const [send,on]=room.makeAction(name);net[name]=send;on((data,info)=>handleNet(name,data,info));}
      room.onUserJoin(info=>{if(remotePeer&&remotePeer!==info.userId)return;remotePeer=info.userId;connection='connected';setConnection(`P2P connected · ${isHost?'Enzo host':'Mathias guest'}`,'connected');sendNet('ready',{ready:localReady,character:isHost?'Enzo':'Mathias',host:isHost,matchId});showMultiplayer();toast(`Connected as ${isHost?'Enzo (host)':'Mathias (guest)'}`);});
      room.onUserLeave(info=>{if(info.userId!==remotePeer)return;remotePeer=null;peerReady=false;connection='error';setConnection('Peer disconnected','error');feed('Opponent disconnected — no result recorded');if(state==='game'){paused=true;document.exitPointerLock?.();}toast('Peer disconnected. Return to Multiplayer to reconnect.',5000);showMultiplayer();});
      connection='waiting';setConnection(host?'Waiting for guest…':'Finding host…');showMultiplayer();
    }catch(e){connection='error';setConnection('Connection error','error');showMultiplayer('Could not initialize P2P. Check your connection and retry. '+(e.message||''));}
  }
  function sendNet(name,data){try{if(net[name]&&remotePeer)net[name](data,{target:remotePeer});}catch(e){console.warn('Arena send',name,e);}}
  function handleNet(name,data,info){if(remotePeer&&info.userId!==remotePeer)return;if(!remotePeer)remotePeer=info.userId;connection='connected';setConnection(`P2P connected · ${isHost?'Enzo host':'Mathias guest'}`,'connected');
    if(name==='state'&&opponent&&state==='game'){const p=data.p;if(Array.isArray(p)){opponent.vel.copy(opponent.pos).sub(new THREE.Vector3(...p)).multiplyScalar(-10);opponent.pos.lerp(new THREE.Vector3(...p),.75);}if(data.r)opponent.targetYaw=data.r[0];if(data.w&&weapons[data.w]&&opponent.group.userData.parts){/* weapon identity is mirrored in HUD/feed; detailed rig remains procedural */}opponent.hp=clamp(data.hp??opponent.hp,0,100);}
    else if(name==='fire'){remoteFire(data);}
    else if(name==='health'){const mine=(isHost&&data.target==='host')||(!isHost&&data.target==='guest');if(mine){player.hp=clamp(data.hp,0,100);const d=$('#em-damage',section);d.style.opacity=.7;setTimeout(()=>d.style.opacity=0,140);vibrate(30);}else opponent.hp=clamp(data.hp,0,100);updateHUD();}
    else if(name==='ready'){peerReady=!!data.ready;if(!isHost&&data.matchId)matchId=data.matchId;showMultiplayer();if(isHost&&localReady&&peerReady)beginNetworkMatch();}
    else if(name==='round'){if(data.matchId)matchId=data.matchId;if(data.phase==='countdown'){if(state!=='game')setupNetworkFromHost();round=data.round||round;roundWins=data.wins||roundWins;startCountdown(false);}else if(data.phase==='end'&&!isHost){roundWins=data.wins;matchStats.rounds++;stats.rounds++;saveStats();roundRecorded=true;$('#em-message',section).textContent=`${data.winner.toUpperCase()} WINS ROUND ${round}`;$('#em-message',section).hidden=false;firing=false;if(data.champion)setTimeout(()=>finishMatch(data.winner,{matchId,winner:data.winner,mode:'multiplayer',score:[roundWins.Enzo,roundWins.Mathias]}),1500);}}
    else if(name==='result'){if(data.matchId)matchId=data.matchId;finishMatch(data.winner,data);}
    else if(name==='rematch'){rematchPeer=!!data.ready;if(rematchLocal&&rematchPeer&&isHost)beginNetworkMatch();else toast('Opponent is ready for a rematch');}
  }
  function beginNetworkMatch(){if(!isHost||!remotePeer)return;matchId='mp-'+Date.now()+'-'+Math.random().toString(36).slice(2,8);selectedCharacter='Enzo';localReady=peerReady=true;rematchLocal=rematchPeer=false;setupMatch('multiplayer');matchId=arguments[0]||('mp-'+Date.now()+'-'+Math.random().toString(36).slice(2,8));sendNet('result',{phase:'init',matchId,winner:'',mode:'multiplayer'});}
  function setupNetworkFromHost(){selectedCharacter=isHost?'Enzo':'Mathias';setupMatch('multiplayer');}
  function remoteFire(data){if(!data||!Array.isArray(data.dirs)||!player)return;const origin=new THREE.Vector3(...data.origin),w=weapons[data.weapon]||weapons.rifle;audio.play('shot',origin,data.weapon);for(const arr of data.dirs.slice(0,w.pellets)){const dir=new THREE.Vector3(...arr).normalize();if(isHost){const old=opponent;const hit=rayAgainstPlayer(origin,dir,w.range);const env=rayWorld(origin,dir,w.range,false);const end=hit&&(!env||hit.distance<env.distance)?hit.point:(env?env.point:origin.clone().addScaledVector(dir,w.range));tracer(origin,end,w.color);if(hit&&(!env||hit.distance<env.distance)){const dmg=w.damage;damagePlayer(dmg,opponent.character);}else if(env)resolveEnvironmentHit(env,w.damage);}else traceVisualOnly(origin,dir,w);}}
  function rayAgainstPlayer(origin,dir,range){const target=player.pos.clone().add(new THREE.Vector3(0,player.crouch?.65:1,0)),to=target.clone().sub(origin),projection=to.dot(dir);if(projection<0||projection>range)return null;const closest=origin.clone().addScaledVector(dir,projection),distance=closest.distanceTo(target);if(distance>.68)return null;return{distance:projection,point:closest};}
  function cleanupRoom(){try{room?.leave();}catch(_){}room=null;net={};remotePeer=null;peerReady=localReady=false;connection='offline';}
  function rematch(){if(mode==='ai'){setupMatch('ai',aiLevel);return;}if(!remotePeer){toast('No peer connected. Create or join a new room.');showMultiplayer();return;}rematchLocal=true;sendNet('rematch',{ready:true});toast('Rematch requested — waiting for opponent');if(rematchPeer&&isHost)beginNetworkMatch();}

  function showMultiplayer(error=''){
    if(state==='game')return;hideScreens();panel.hidden=false;const chars=isHost?'You will be Enzo · host authoritative':'You will be Mathias · guest';
    panelBody.innerHTML=`<div class="em-kicker">REAL PEER-TO-PEER</div><h2>MULTIPLAYER</h2><p>No fake bots in this mode. The host is authoritative for damage and rounds; both devices receive the committed result.</p>${error?`<p style="color:#ff8998">${esc(error)}</p>`:''}<div class="em-code">${esc(roomCode||'----')}</div><p class="em-note">Status: ${esc(connection)} · ${esc(chars)} · Room codes use 4–6 letters/numbers. WebRTC relay availability depends on both networks.</p><div class="row"><button class="em-choice" data-action="host-room">Create Room</button><button class="em-choice" data-action="ready" ${!remotePeer?'disabled':''}>${localReady?'Ready ✓':'Ready'}</button></div><div class="row"><input id="em-room-input" maxlength="6" value="${esc(roomCode)}" aria-label="Room code" placeholder="ROOM CODE"><button class="em-btn primary" data-action="join-room">Join Room</button></div><p class="em-note">${remotePeer?`Peer connected. ${peerReady?'Opponent ready ✓':'Waiting for opponent ready…'}`:'Share the code with one opponent. Keep this tab open.'}</p><button class="em-back" data-action="main-menu">Back</button>`;
  }
  function showCharacters(){hideScreens();panel.hidden=false;buildPreview(selectedCharacter);panelBody.innerHTML=`<div class="em-kicker">TACTICAL PROFILES</div><h2>CHARACTER SELECTION</h2><p>Drag the 3D preview to rotate. Your choice is used in single player; multiplayer assigns Enzo to host and Mathias to guest.</p><div class="row">${['Enzo','Mathias'].map(name=>`<button class="em-choice em-character ${selectedCharacter===name?'on':''}" data-character="${name}">${portraitImg(name,'em-select-photo')}<span>${name}<small>${name==='Enzo'?'Blue shirt · dark hair':'Blond hair · light hoodie'}<br>Supplied portrait</small></span></button>`).join('')}</div><p class="em-note">The supplied photos appear in these cards, the match HUD, and framed textures on stylized procedural characters. The 3D models are not photorealistic reconstructions.</p><button class="em-back" data-action="main-menu">Select & Back</button>`;}
  function buildPreview(name){state='preview';baseScene(0x030a12,0x071522);camera.position.set(0,1.55,4.7);camera.lookAt(0,1,0);const actor=createFighter(name,selectedWeapon);actor.position.set(0,0,0);world.add(actor);previewActor=actor;const pedestal=mesh(new THREE.CylinderGeometry(1.15,1.3,.25,32),mat(0x142936,.25,.6));pedestal.position.y=-.14;const key=new THREE.PointLight(name==='Enzo'?0x24bdff:0xff4058,25,9);key.position.set(2,3,3);scene.add(key);menu.hidden=true;panel.hidden=false;hud.hidden=true;}
  function showWeapons(){hideScreens();panel.hidden=false;panelBody.innerHTML=`<div class="em-kicker">ARMORY // 5 PLATFORM SYSTEM</div><h2>WEAPON SELECTION</h2><p>Every platform has distinct damage, fire rate, spread, recoil, ammunition, reload and ADS behavior.</p>${weaponKeys.map((k,i)=>{const w=weapons[k];return`<button class="em-choice ${selectedWeapon===k?'on':''}" data-weapon="${k}" style="width:100%;text-align:left;margin:4px 0">${i+1} · ${w.name} <span style="float:right">${w.damage} DMG · ${w.mag} MAG · ${(1/w.rate).toFixed(1)}/s</span></button>`;}).join('')}<p class="em-note">Current: ${weapons[selectedWeapon].name}. Keyboard 1–5 or the mobile selector switches weapons in combat.</p><button class="em-back" data-action="main-menu">Equip & Back</button>`;}
  function showStats(){hideScreens();panel.hidden=false;const accuracy=stats.shots?Math.min(100,stats.hits/stats.shots*100):0,win=stats.matches?stats.wins/stats.matches*100:0;const enzo=stats.history.filter(h=>h.winner==='Enzo').length,mathias=stats.history.filter(h=>h.winner==='Mathias').length,champ=enzo===mathias?'Tied rivalry':enzo>mathias?'Enzo':'Mathias';panelBody.innerHTML=`<div class="em-kicker">CAREER RIVALRY</div><h2>STATISTICS</h2><p>Champion: <b>${champ}</b> · recorded finals ${enzo} Enzo / ${mathias} Mathias · last winner ${esc(stats.lastWinner)}</p><div class="em-statgrid">${[['Matches',stats.matches],['Wins',stats.wins],['Losses',stats.losses],['Win %',win.toFixed(0)+'%'],['Rounds',stats.rounds],['Eliminations',stats.eliminations],['Accuracy',accuracy.toFixed(1)+'%'],['Best streak',stats.bestStreak]].map(a=>`<div class="em-stat"><b>${a[1]}</b><small>${a[0]}</small></div>`).join('')}</div><p class="em-note">${stats.shots} shots · ${stats.hits} hits · current streak ${stats.streak} · saved on this device. Multiplayer result sync saves on both peers and deduplicates by match ID.</p><div class="em-history">${stats.history.length?stats.history.map(h=>`<div><span class="${h.result==='Win'?'em-win':'em-loss'}">${h.result} vs ${esc(h.opponent)}</span><span>${esc(h.winner)} · ${h.score?.join('–')||''}</span><span>${new Date(h.date).toLocaleDateString()}</span></div>`).join(''):'<p>No matches yet. Play a complete best-of-3 match to record a result.</p>'}</div><button class="em-back" data-action="main-menu">Back</button>`;}
  function showSettings(fromPause=false){if(fromPause)pauseEl.hidden=true;else{hideScreens();panel.hidden=false;}panel.hidden=false;panelBody.innerHTML=`<div class="em-kicker">SYSTEM CONFIGURATION</div><h2>SETTINGS</h2><label>Graphics quality<select id="em-quality">${['Low','Medium','High','Ultra'].map(q=>`<option ${options.quality===q?'selected':''}>${q}</option>`).join('')}</select></label><label>Mouse / look sensitivity <span id="em-sens-val">${options.sensitivity.toFixed(2)}</span><input id="em-sens" type="range" min="0.15" max="1.5" step="0.05" value="${options.sensitivity}"></label><label>Master volume <span id="em-vol-val">${Math.round(options.volume*100)}%</span><input id="em-volume" type="range" min="0" max="1" step="0.05" value="${options.volume}"></label><label>Music volume <span id="em-music-val">${Math.round(options.music*100)}%</span><input id="em-music" type="range" min="0" max="1" step="0.05" value="${options.music}"></label><label><input id="em-vibration" type="checkbox" ${options.vibration?'checked':''} style="width:auto;min-height:auto"> Vibration / haptics</label><label><input id="em-speech" type="checkbox" ${options.speech?'checked':''} style="width:auto;min-height:auto"> Victory speech announcement</label><p class="em-note">Quality changes pixel ratio, shadow resolution and particle density. Mobile defaults to Medium; DPR is capped. Reduced-motion preferences limit menu/cinematic orbit.</p><button class="em-back" data-action="${fromPause?'back-pause':'main-menu'}">${fromPause?'Back to Pause':'Apply & Back'}</button>`;panelBody.dataset.fromPause=fromPause?'1':'';}

  function mainMenu(){document.exitPointerLock?.();if(mode==='multiplayer'&&(state==='game'||state==='cinematic'))cleanupRoom();firing=false;paused=false;state='menu';$('#em-shade',section).style.background='';buildMenuWorld();audio.music('menu');}
  function resumeGame(){panel.hidden=true;pauseEl.hidden=true;paused=false;lastTime=performance.now();updateLockHint();if(!touch)requestLock();audio.music('battle');syncCamera();}
  function pauseGame(){if(state!=='game')return;paused=true;firing=false;pauseEl.hidden=false;panel.hidden=true;updateLockHint();document.exitPointerLock?.();}
  function exitGame(){cleanupRoom();firing=false;paused=false;document.exitPointerLock?.();audio.stopMusic();const music=$('nav [data-v="music"]');if(music)music.click();else{section.classList.remove('show');$$('nav button').forEach(b=>b.setAttribute('aria-selected','false'));}}

  section.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;const a=b.dataset.action;await audio.unlock();audio.apply();
    if(b.dataset.character){selectedCharacter=b.dataset.character;showCharacters();return;}
    if(b.dataset.weapon){selectedWeapon=b.dataset.weapon;if(state==='preview')buildPreview(selectedCharacter);if(state==='game')switchWeapon(selectedWeapon);else showWeapons();updateWeaponButtons();return;}
    if(b.dataset.mobile){const m=b.dataset.mobile;if(m==='jump')jump();if(m==='reload')reload();if(m==='crouch'&&player){player.crouch=!player.crouch;keys.KeyC=player.crouch;}if(m==='use')useDoor();return;}
    switch(a){
      case'play':if(await ensureEngine())setupMatch('ai','Medium');break;
      case'computer':hideScreens();panel.hidden=false;panelBody.innerHTML=`<div class="em-kicker">SINGLE PLAYER</div><h2>PLAY AGAINST COMPUTER</h2><p>The AI uses map waypoints, collision, line-of-sight checks and live raycast fire.</p><div class="row">${Object.keys(difficulty).map(d=>`<button class="em-choice" data-difficulty="${d}">${d}</button>`).join('')}</div><p class="em-note">Easy: slower reactions and wider aim. Hard: faster navigation, reactions and accurate fire.</p><button class="em-back" data-action="main-menu">Back</button>`;break;
      case'multiplayer':showMultiplayer();break;
      case'characters':showCharacters();break;
      case'weapons':showWeapons();break;
      case'stats':showStats();break;
      case'settings':showSettings();break;
      case'exit':exitGame();break;
      case'retry':ensureEngine(true);break;
      case'main-menu':mainMenu();break;
      case'resume':resumeGame();break;
      case'pause-settings':showSettings(true);break;
      case'back-pause':panel.hidden=true;pauseEl.hidden=false;break;
      case'host-room':{const code=new Uint32Array(1);crypto.getRandomValues(code);const c=code[0].toString(36).toUpperCase().padStart(6,'0').slice(0,6);joinMultiplayer(true,c);break;}
      case'join-room':{const c=$('#em-room-input',section)?.value.trim().toUpperCase();if(!/^[A-Z0-9]{4,6}$/.test(c||'')){toast('Enter a valid 4–6 character room code');break;}joinMultiplayer(false,c);break;}
      case'ready':if(!remotePeer){toast('Wait for a peer to connect');break;}localReady=!localReady;selectedCharacter=isHost?'Enzo':'Mathias';sendNet('ready',{ready:localReady,character:selectedCharacter,host:isHost,matchId});showMultiplayer();if(isHost&&localReady&&peerReady)beginNetworkMatch();break;
      case'play-again':case'rematch':rematch();break;
      case'result-stats':buildMenuWorld();showStats();break;
    }
    if(b.dataset.difficulty&&await ensureEngine())setupMatch('ai',b.dataset.difficulty);
  });
  section.addEventListener('input',e=>{const id=e.target.id;if(id==='em-quality'){options.quality=e.target.value;applyQuality();}if(id==='em-sens'){options.sensitivity=+e.target.value;$('#em-sens-val',section).textContent=options.sensitivity.toFixed(2);}if(id==='em-volume'){options.volume=+e.target.value;$('#em-vol-val',section).textContent=Math.round(options.volume*100)+'%';audio.apply();}if(id==='em-music'){options.music=+e.target.value;$('#em-music-val',section).textContent=Math.round(options.music*100)+'%';audio.apply();}if(id==='em-vibration')options.vibration=e.target.checked;if(id==='em-speech')options.speech=e.target.checked;saveOptions();});

  function bindCanvas(){const c=renderer.domElement;let dragLook=null;c.addEventListener('contextmenu',e=>e.preventDefault());c.addEventListener('mousedown',e=>{if(state==='preview'){c.dataset.drag='1';c.dataset.x=e.clientX;return;}if(state!=='game'||paused)return;e.preventDefault();if(!touch&&document.pointerLockElement!==c){dragLook={x:e.clientX,y:e.clientY};requestLock();}if(e.button===0){firing=true;fireWeapon();}if(e.button===2)aiming=true;});addEventListener('mouseup',e=>{if(e.button===0)firing=false;if(e.button===2)aiming=false;dragLook=null;if(c.dataset.drag)delete c.dataset.drag;});addEventListener('mousemove',e=>{if(state==='preview'&&c.dataset.drag&&previewActor){previewActor.rotation.y+=(e.clientX-+c.dataset.x)*.012;c.dataset.x=e.clientX;return;}if(state!=='game'||paused||touch)return;const locked=document.pointerLockElement===c;if(!locked&&!dragLook)return;const dx=locked?e.movementX:e.clientX-dragLook.x,dy=locked?e.movementY:e.clientY-dragLook.y,s=options.sensitivity*.0018;yaw-=dx*s;pitch=clamp(pitch-dy*s,-1.45,1.45);if(!locked)dragLook={x:e.clientX,y:e.clientY};syncCamera();});document.addEventListener('pointerlockchange',()=>{const locked=document.pointerLockElement===c;if(locked){hadPointerLock=true;dragLook=null;}else{const realLoss=hadPointerLock;hadPointerLock=false;if(realLoss&&!touch&&state==='game'&&!countdownStart&&!paused&&!roundRecorded&&active)pauseGame();}updateLockHint();});document.addEventListener('pointerlockerror',()=>{hadPointerLock=false;updateLockHint();});}
  addEventListener('keydown',e=>{if(!active||!section.classList.contains('show'))return;keys[e.code]=true;if(state==='game'&&['Space','KeyW','KeyA','KeyS','KeyD','KeyR','KeyC','Digit1','Digit2','Digit3','Digit4','Digit5'].includes(e.code))e.preventDefault();if(e.code==='Space')jump();if(e.code==='KeyR')reload();if(e.code==='KeyE')useDoor();if(/^Digit[1-5]$/.test(e.code))switchWeapon(weaponKeys[+e.code.slice(-1)-1]);if(e.code==='Escape'&&state==='game'&&!paused)pauseGame();});
  addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='KeyC'&&player)player.crouch=false;});
  addEventListener('blur',()=>{keys={};firing=false;if(state==='game'&&!countdownStart)pauseGame();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='game')pauseGame();});
  new MutationObserver(()=>{const show=section.classList.contains('show');active=show;if(!show){firing=false;if(state==='game')pauseGame();document.exitPointerLock?.();}else activateArena();}).observe(section,{attributes:true,attributeFilter:['class']});
  addEventListener('resize',resize);
  function updateWeaponButtons(){$$('#em-weapons button',section).forEach(b=>b.classList.toggle('on',b.dataset.weapon===(player?.weapon||selectedWeapon)));}
  // Mobile dual-stick controls.
  const stick=$('#em-stick',section),knob=$('#em-knob',section),look=$('#em-look',section);let stickId=null,lookId=null,lookLast=null;
  stick.addEventListener('pointerdown',e=>{stickId=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e);});stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId)moveStick(e);});const endStick=e=>{if(e.pointerId!==stickId)return;stickId=null;joy.x=joy.y=0;knob.style.transform='';};stick.addEventListener('pointerup',endStick);stick.addEventListener('pointercancel',endStick);
  function moveStick(e){const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,len=Math.hypot(x,y),max=42,k=Math.min(1,max/(len||1));joy.x=x/max*k;joy.y=y/max*k;knob.style.transform=`translate(${x*k}px,${y*k}px)`;}
  look.addEventListener('pointerdown',e=>{lookId=e.pointerId;lookLast=[e.clientX,e.clientY];look.setPointerCapture(e.pointerId);});look.addEventListener('pointermove',e=>{if(e.pointerId!==lookId||!lookLast)return;const s=options.sensitivity*.004;yaw-=(e.clientX-lookLast[0])*s;pitch=clamp(pitch-(e.clientY-lookLast[1])*s,-1.45,1.45);lookLast=[e.clientX,e.clientY];});look.addEventListener('pointerup',()=>{lookId=null;lookLast=null;});
  $$('[data-hold]',section).forEach(b=>{const set=v=>{if(b.dataset.hold==='fire'){firing=v;if(v)fireWeapon();}if(b.dataset.hold==='aim')aiming=v;if(b.dataset.hold==='sprint')mobileSprint=v;};b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);set(true);});b.addEventListener('pointerup',()=>set(false));b.addEventListener('pointercancel',()=>set(false));});

  function updateHUD(){if(!player||!opponent)return;$('#em-health',section).textContent=Math.ceil(player.hp);$('#em-score',section).textContent=`${roundWins.Enzo} — ${roundWins.Mathias}`;$('#em-round',section).textContent=`ROUND ${Math.max(1,round)} · BEST OF 3`;const p1=$('#em-p1',section),p2=$('#em-p2',section);p1.classList.toggle('red',player.character==='Mathias');p2.classList.toggle('red',opponent.character==='Mathias');p1.querySelector('b').textContent=player.character.toUpperCase();const a1=p1.querySelector('.em-avatar');if(a1.dataset.character!==player.character){a1.dataset.character=player.character;a1.innerHTML=portraitImg(player.character);}p1.querySelector('i').style.width=player.hp+'%';p2.querySelector('b').textContent=opponent.character.toUpperCase();const a2=p2.querySelector('.em-avatar');if(a2.dataset.character!==opponent.character){a2.dataset.character=opponent.character;a2.innerHTML=portraitImg(opponent.character);}p2.querySelector('i').style.width=opponent.hp+'%';const a=player.ammo[player.weapon];$('#em-mag',section).textContent=a.mag;$('#em-reserve',section).textContent='/ '+a.reserve;$('#em-weapon',section).textContent=(reloading?'RELOADING · ':aiming?'ADS · ':'')+weapons[player.weapon].name;const s=Math.max(0,Math.ceil(roundTimer));$('#em-timer',section).textContent=`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}${overtime?' · OVERTIME':''}`;}
  function updateDoors(dt){for(const d of doors){d.pivot.rotation.y=lerp(d.pivot.rotation.y,d.target,dt*7);d.box.setFromObject(d.mesh);}}
  function updateEnvironment(dt,t){for(const w of waterSurfaces){if(!w.mesh?.parent)continue;w.mesh.position.y=w.baseY+Math.sin(t*.001*w.speed)*(w.foam?.012:.025);const map=w.mesh.material?.map;if(map){map.offset.x=(t*.000006*w.speed)%1;map.offset.y=(t*.000003*w.speed)%1;}if(w.foam)w.mesh.material.opacity=.5+Math.sin(t*.0017)*.12;}}
  function updateParticles(dt){const limit=touch?{Low:45,Medium:75,High:110,Ultra:140}[options.quality]:{Low:70,Medium:130,High:220,Ultra:320}[options.quality];while(particles.length>(limit||100)){const p=particles.shift();p.mesh.parent?.remove(p.mesh);p.mesh.geometry?.dispose();p.mesh.material?.dispose();}for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=dt;if(p.life<=0){p.mesh.parent?.remove(p.mesh);p.mesh.geometry?.dispose();if(p.mesh.material)p.mesh.material.dispose();particles.splice(i,1);continue;}p.mesh.position.addScaledVector(p.vel,dt*(state==='cinematic'?.35:1));if(!p.tracer&&!p.smoke)p.vel.y-=7*dt;if(p.smoke){p.mesh.scale.multiplyScalar(1+dt*.08);p.mesh.material.opacity=.12*Math.min(1,p.life);}else if(p.mesh.material)p.mesh.material.opacity=Math.min(1,p.life/(p.max||1));}}
  function networkTick(dt){if(mode!=='multiplayer'||!remotePeer||state!=='game')return;netClock-=dt;if(netClock<=0){netClock=1/15;sendNet('state',{p:player.pos.toArray(),r:[yaw,pitch],hp:player.hp,c:player.character,w:player.weapon,s:keys.ShiftLeft});}}
  function updateFrame(dt,t,force=false,draw=true){if(!renderer||!scene)return;if(!force&&(!active||document.hidden))return;elapsed=t/1000;
    if(state==='menu'){if(!reduced){camera.position.x=Math.sin(t*.00012)*1.2;camera.position.y=2.5+Math.sin(t*.0003)*.18;camera.lookAt(0,1.2,0);}menuActors.forEach((a,i)=>{animateFighter(a,t/1000+i,0);a.rotation.y+=(i?1:-1)*Math.sin(t*.0004)*.0008;});}
    else if(state==='preview'&&previewActor){if(!reduced&&!renderer.domElement.dataset.drag)previewActor.rotation.y+=dt*.3;animateFighter(previewActor,t/1000,0);camera.lookAt(0,1,0);}
    else if(state==='game'){if(!paused){if(countdownStart){countdownRemaining=Math.max(0,countdownRemaining-dt);const left=countdownRemaining,n=Math.ceil(left-.35);$('#em-count',section).textContent=n>0?n:'GO';if(n!==countdownLast){countdownLast=n;if(n>0)audio.play('count');}syncCamera();updateWeaponPose(dt);if(left<=0)beginPlaying();}else if(!roundRecorded){roundTimer-=dt;if(roundTimer<=0){if(mode==='multiplayer'&&!isHost)roundTimer=0;else if(player.hp===opponent.hp){if(!overtime){overtime=true;feed('OVERTIME — next advantage wins');}roundTimer=30;}else completeRound(player.hp>opponent.hp?player.character:opponent.character);}updatePlayer(dt);updateAI(dt);updateRemote(dt);networkTick(dt);if(overtime&&!roundRecorded&&player.hp!==opponent.hp)completeRound(player.hp>opponent.hp?player.character:opponent.character);}updateDoors(dt);updateHUD();}}
    else if(state==='cinematic')updateCinematic(dt,t);
    updateEnvironment(dt,t);updateParticles(dt);if(draw)renderer.render(scene,camera);
  }
  function loop(t){if(!renderer||!scene)return;const dt=clamp((t-lastTime)/1000||.016,0,.05);lastTime=t;updateFrame(dt,t);}
  updateWeaponButtons();
  // Opt-in diagnostics for automated background-tab checks. Never installed in normal play.
  if(new URLSearchParams(location.search).get('test')==='arena'){
    const snapshot=()=>{let objects=0,meshes=0,lights=0;scene?.traverse(o=>{objects++;if(o.isMesh)meshes++;if(o.isLight)lights++;});const ammo=player?{...player.ammo[player.weapon]}:null;return {state,paused,active,round,roundRecorded,reloading,audio:{state:audio.ctx?.state||'unavailable',failures:audio.failures},sceneObjects:objects,scene:{objects,meshes,lights,colliders:colliders.length,hitMeshes:hitMeshes.length,particles:particles.length},camera:camera?{position:camera.position.toArray(),rotation:[camera.rotation.x,camera.rotation.y,camera.rotation.z],fov:camera.fov}:null,player:player?{pos:player.pos.toArray(),position:player.pos.toArray(),hp:player.hp}:null,opponent:opponent?{character:opponent.character,pos:opponent.pos.toArray(),position:opponent.pos.toArray(),hp:opponent.hp,visible:opponent.group.visible}:null,ammo,weapon:player?.weapon||selectedWeapon,countdown:countdownStart?countdownRemaining:0,fighterRigPresent:!!fighterRig,fighterRigChildren:fighterRig?.children.length||0,fighterRig:fighterRig?{present:true,children:fighterRig.children.length}: {present:false,children:0},rendererFrame:renderer?.info.render.frame||0,pointerLocked:document.pointerLockElement===renderer?.domElement};};
    window.__arenaTest={snapshot,startAI:async()=>{active=true;if(!await ensureEngine())throw new Error('Arena engine failed to initialize');setupMatch('ai','Medium');updateFrame(0,performance.now(),true);return snapshot();},step:(seconds=1/60)=>{const total=clamp(Number(seconds)||0,0,120),n=Math.max(1,Math.ceil(total*60)),dt=total/n;let t=lastTime||performance.now();for(let i=0;i<n;i++){t+=dt*1000;updateFrame(dt,t,true,false);}lastTime=t;renderer?.render(scene,camera);return snapshot();},setKey:(code,down)=>{keys[code]=!!down;return snapshot();},fire:()=>{fireWeapon();renderer?.render(scene,camera);return snapshot();},aim:value=>{aiming=!!value;updateWeaponPose(.2);renderer?.render(scene,camera);return snapshot();},look:(newYaw,newPitch=0)=>{yaw=Number(newYaw)||0;pitch=clamp(Number(newPitch)||0,-1.45,1.45);syncCamera();renderer?.render(scene,camera);return snapshot();},reload:()=>{reload();renderer?.render(scene,camera);return snapshot();},placeOpponent:(x,z)=>{if(opponent){opponent.pos.set(safeNumber(x,opponent.pos.x,-54,54),0,safeNumber(z,opponent.pos.z,-47,47));opponent.pos.y=groundHeight(opponent.pos.x,opponent.pos.z);opponent.path=[];opponent.vel.set(0,0,0);opponent.group.updateMatrixWorld(true);}return snapshot();},audioProbe:()=>{audio.tone(NaN,NaN,'invalid',Infinity,NaN,{x:NaN,y:0,z:0},Infinity);audio.burst(NaN,Infinity,NaN,null,NaN);return snapshot();},resume:()=>{resumeGame();return snapshot();},render:()=>{renderer?.render(scene,camera);return snapshot();}};
  }
  updateWeaponButtons();
  // app.js attaches its generic data-v handlers after this file; deep link only after that initialization.
  const openArena=()=>{if(location.hash==='#arena'&&!section.classList.contains('show'))$('nav [data-v="arena"]')?.click();};setTimeout(()=>{openArena();setTimeout(openArena,120);},0);
  addEventListener('beforeunload',()=>{cleanupRoom();try{renderer?.dispose();}catch(_){}});
})();
