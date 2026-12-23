/* Camila's Kitty — an original, offline baby-kitten care game for Kike World. */
(() => {
  'use strict';
  if (document.getElementById('v-game')) return;

  const PLAYER = 'Camila';
  const KEY = 'kike.camilaKitty.v1';
  const clamp = n => Math.max(0, Math.min(100, Math.round(n)));
  const fresh = { full: 78, fun: 74, clean: 76, energy: 82, scene: 'home', sound: true, last: Date.now() };
  let state = { ...fresh };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') state = { ...fresh, ...saved };
  } catch (_) {}
  for (const k of ['full', 'fun', 'clean', 'energy']) state[k] = clamp(Number(state[k]) || fresh[k]);
  if (!['home', 'kitchen', 'play', 'bath', 'bedroom'].includes(state.scene)) state.scene = 'home';
  const awayHours = Math.min(12, Math.max(0, (Date.now() - (Number(state.last) || Date.now())) / 3600000));
  state.full = clamp(state.full - awayHours * 1.3);
  state.fun = clamp(state.fun - awayHours * 1.1);
  state.clean = clamp(state.clean - awayHours * .55);
  state.energy = clamp(state.energy - awayHours * .65);

  const section = document.createElement('section');
  section.className = 'view';
  section.id = 'v-game';
  section.setAttribute('aria-label', "Camila's Kitty game");
  section.innerHTML = `
<style>
#v-game{--kg-ink:#49364f;--kg-muted:#826f88;--kg-pink:#ff8fb5;--kg-purple:#9b83ec;--kg-cream:#fffaf3;background:radial-gradient(circle at 10% 0,#ffe8f4 0,transparent 34%),radial-gradient(circle at 95% 12%,#e7e0ff 0,transparent 32%),#fff9f2;color:var(--kg-ink);padding:12px 12px 32px}
#v-game *{color:var(--kg-ink)}
#v-game button{font:inherit;color:var(--kg-ink);border-color:#dfcfe7;background:#fff;min-height:44px;touch-action:manipulation}
#v-game button:focus-visible{outline-color:#8f6be0}
.kitty-wrap{max-width:720px;margin:0 auto}
.kitty-top{display:flex;align-items:center;gap:10px;margin:0 2px 10px}
.kitty-top>div{flex:1;min-width:0}.kitty-top h2{color:#543b64;font-size:27px;margin:0 0 3px;letter-spacing:-.5px}.kitty-top p{margin:0;color:var(--kg-muted);font-size:13px}
.kitty-sound{border-radius:99px!important;padding:0 12px!important;white-space:nowrap;font-size:12px!important;font-weight:700}
.kitty-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-bottom:10px}
.kitty-stat{background:#ffffffc9;border:1px solid #eadde9;border-radius:14px;padding:8px 8px 7px;box-shadow:0 3px 12px #76577908}
.kitty-stat label{display:flex;gap:4px;align-items:center;font-size:11px;font-weight:750;margin-bottom:5px;white-space:nowrap}.kitty-stat label span:last-child{margin-left:auto;font-size:10px;color:var(--kg-muted)}
.kitty-track{height:7px;border-radius:10px;background:#eee5ef;overflow:hidden}.kitty-fill{display:block;height:100%;width:50%;border-radius:10px;background:linear-gradient(90deg,#ffa2be,#ff7da9);transition:width .45s ease}.kitty-stat:nth-child(2) .kitty-fill{background:linear-gradient(90deg,#c1a4ff,#9678eb)}.kitty-stat:nth-child(3) .kitty-fill{background:linear-gradient(90deg,#83e0e4,#4ebfcf)}.kitty-stat:nth-child(4) .kitty-fill{background:linear-gradient(90deg,#ffd97e,#ffb84e)}
.kitty-scenes{display:flex;gap:6px;overflow-x:auto;padding:1px 1px 8px;scrollbar-width:none}.kitty-scenes::-webkit-scrollbar{display:none}.kitty-scenes button{flex:1 0 auto;border-radius:99px;padding:0 11px;font-size:12px;font-weight:700;box-shadow:none}.kitty-scenes button[aria-pressed=true]{background:#7656ad;border-color:#7656ad;color:#fff;box-shadow:0 4px 12px #7656ad30}.kitty-scenes button[aria-pressed=true] *{color:#fff}
.kitty-stage{height:clamp(310px,46vh,430px);position:relative;overflow:hidden;border-radius:27px;border:3px solid #fff;background:linear-gradient(#ffe9d6 0 66%,#d9b68f 66%);box-shadow:0 12px 35px #6a446522,inset 0 0 0 1px #8a6c8020;isolation:isolate;transition:background .4s}
.kitty-stage[data-scene=kitchen]{background:linear-gradient(#dff4ef 0 66%,#c5aa91 66%)}.kitty-stage[data-scene=play]{background:linear-gradient(#e9e1ff 0 66%,#d2b4d1 66%)}.kitty-stage[data-scene=bath]{background:linear-gradient(#dff6ff 0 66%,#b6dce8 66%)}.kitty-stage[data-scene=bedroom]{background:linear-gradient(#dcd9f7 0 66%,#b8a8c9 66%)}
.kitty-stage:before{content:"";position:absolute;left:0;right:0;top:66%;height:3px;background:#ffffff60;z-index:-1}.kitty-stage:after{content:"";position:absolute;width:170px;height:170px;border-radius:50%;right:-55px;top:-65px;background:#ffffff35;z-index:-1}
.kitty-decor{position:absolute;inset:0;pointer-events:none;z-index:-1}.kitty-window{position:absolute;left:7%;top:9%;width:74px;height:82px;border:7px solid #fff9;background:linear-gradient(#9cdbf3,#e9f9ff);border-radius:35px 35px 8px 8px;box-shadow:0 4px 0 #806a7a15}.kitty-window:before{content:"☀";position:absolute;color:#ffc45c;font-size:30px;left:19px;top:8px}.kitty-window:after{content:"";position:absolute;left:30px;top:0;bottom:0;width:4px;background:#fff8}
.kitty-rug{position:absolute;width:230px;height:64px;border-radius:50%;background:#fff5;left:50%;bottom:4%;transform:translateX(-50%)}.kitty-prop{position:absolute;font-size:42px;right:7%;bottom:19%;filter:drop-shadow(0 4px 3px #523b5020)}.kitty-stage[data-scene=home] .kitty-prop:after{content:"🧸"}.kitty-stage[data-scene=kitchen] .kitty-prop:after{content:"🍼"}.kitty-stage[data-scene=play] .kitty-prop:after{content:"🪀"}.kitty-stage[data-scene=bath] .kitty-prop:after{content:"🛁";font-size:65px}.kitty-stage[data-scene=bedroom] .kitty-prop:after{content:"🌙"}.kitty-stage[data-scene=bath] .kitty-window:before{content:"☁";color:#fff}.kitty-stage[data-scene=bedroom] .kitty-window{background:linear-gradient(#5b5795,#ada8db)}.kitty-stage[data-scene=bedroom] .kitty-window:before{content:"★";color:#fff1a7}
.kitty-bubble{position:absolute;z-index:8;top:14px;left:50%;transform:translateX(-50%);max-width:88%;width:max-content;background:#fff;border:2px solid #ead8ee;border-radius:18px 18px 18px 5px;padding:9px 14px;font-size:14px;font-weight:750;text-align:center;box-shadow:0 5px 16px #51345a15;transition:transform .2s}.kitty-bubble:after{content:"";position:absolute;bottom:-8px;left:24px;width:13px;height:13px;background:#fff;border-right:2px solid #ead8ee;border-bottom:2px solid #ead8ee;transform:rotate(45deg)}.kitty-bubble.pop{animation:kittyBubble .35s ease}
.kitty-pet{position:absolute!important;z-index:4;left:50%;bottom:-5px;transform:translateX(-50%);width:242px!important;height:250px;min-height:0!important;padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important;border-radius:45%!important;overflow:visible;cursor:pointer}.kitty-pet:hover{background:transparent!important}.kitty-pet svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 8px 5px #60445922)}.kitty-pet .kitty-tail{transform-origin:180px 205px;animation:kittyTail 2.8s ease-in-out infinite}.kitty-pet .kitty-head{transform-origin:130px 125px;animation:kittyHead 4s ease-in-out infinite}.kitty-pet .kitty-eye-closed{display:none}.kitty-stage.is-sleeping .kitty-eye-open{display:none}.kitty-stage.is-sleeping .kitty-eye-closed{display:block}.kitty-stage.is-sleeping .kitty-head{animation:none;transform:rotate(-7deg) translateY(5px)}.kitty-stage.is-sleeping .kitty-tail{animation-play-state:paused}.kitty-stage.is-eating .kitty-mouth{transform-origin:130px 146px;animation:kittyEat .3s ease 5}.kitty-stage.is-playing .kitty-pet{animation:kittyPlay .65s ease-in-out infinite}.kitty-stage.is-happy .kitty-pet{animation:kittyHappy .45s ease 2}
.kitty-talk{position:absolute;z-index:7;right:12px;top:13px;border-radius:99px!important;padding:0 12px!important;background:#ffffffdf!important;font-size:12px!important;font-weight:800;box-shadow:0 3px 10px #60445915}.kitty-zzz{display:none;position:absolute;z-index:6;left:65%;top:31%;font-weight:900;font-size:26px;color:#8c75c4;animation:kittyZzz 2s ease-in-out infinite}.kitty-stage.is-sleeping .kitty-zzz{display:block}.kitty-sleep-shade{position:absolute;inset:0;background:#30245345;z-index:3;pointer-events:none;opacity:0;transition:opacity .5s}.kitty-stage.is-sleeping .kitty-sleep-shade{opacity:1}
.kitty-bubbles{position:absolute;inset:0;z-index:5;pointer-events:none;display:none}.kitty-stage.is-soapy .kitty-bubbles{display:block}.kitty-bubbles i{position:absolute;width:27px;height:27px;border:3px solid #fff;background:#c8f4ff55;border-radius:50%;left:42%;top:48%;animation:kittyBub 2.5s ease-in-out infinite}.kitty-bubbles i:nth-child(2){left:55%;top:40%;width:19px;height:19px;animation-delay:.3s}.kitty-bubbles i:nth-child(3){left:35%;top:58%;width:35px;height:35px;animation-delay:.7s}.kitty-bubbles i:nth-child(4){left:62%;top:61%;animation-delay:1s}.kitty-bubbles i:nth-child(5){left:48%;top:70%;width:18px;height:18px;animation-delay:1.3s}.kitty-bubbles i:nth-child(6){left:58%;top:28%;width:31px;height:31px;animation-delay:1.6s}.kitty-bubbles i:nth-child(7){left:30%;top:38%;width:17px;height:17px;animation-delay:2s}
.kitty-toy{position:absolute!important;z-index:12;width:58px;height:58px;min-height:58px!important;padding:0!important;border-radius:50%!important;font-size:29px!important;background:#fff7c7!important;border:3px solid #fff!important;box-shadow:0 5px 16px #63477530!important;animation:kittyToy .8s ease-in-out infinite alternate;transition:left .18s,top .18s}.kitty-float{position:absolute;z-index:15;pointer-events:none;font-size:30px;animation:kittyFloat 1.15s ease-out forwards}
.kitty-panel{margin-top:10px;background:#ffffffd9;border:1px solid #eadde9;border-radius:21px;padding:14px;box-shadow:0 6px 20px #6f506d0c;min-height:132px}.kitty-panel h3{font-size:18px;margin:0 0 4px;color:#593f67}.kitty-panel p{font-size:13px;color:var(--kg-muted);margin:0 0 11px}.kitty-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.kitty-actions button{border-radius:14px;padding:9px 8px;font-size:13px;font-weight:750;line-height:1.3}.kitty-actions button.primary-kitty{background:linear-gradient(135deg,#ff9cbd,#b399f2);border:0;color:#fff;box-shadow:0 5px 14px #bc85c32b}.kitty-actions button.primary-kitty *{color:#fff}.kitty-actions button span{display:block;font-size:23px;margin-bottom:3px}.kitty-actions.three{grid-template-columns:repeat(3,minmax(0,1fr))}.kitty-actions.one{grid-template-columns:1fr}.kitty-score{display:flex;justify-content:space-between;align-items:center;background:#f7f0fb;border-radius:12px;padding:8px 11px;margin:9px 0;font-size:13px;font-weight:750}.kitty-steps{display:flex;gap:5px;margin:10px 0}.kitty-steps i{height:5px;flex:1;background:#e9deed;border-radius:9px}.kitty-steps i.done{background:#7dd6dd}.kitty-note{text-align:center;font-size:11px!important;margin:10px 0 0!important;color:#98859c!important}
@keyframes kittyTail{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(10deg)}}@keyframes kittyHead{0%,88%,100%{transform:rotate(0)}92%{transform:rotate(3deg)}96%{transform:rotate(-3deg)}}@keyframes kittyEat{50%{transform:scaleY(1.8)}}@keyframes kittyPlay{0%,100%{transform:translateX(-50%) rotate(-2deg)}50%{transform:translateX(-50%) translateY(-9px) rotate(2deg)}}@keyframes kittyHappy{50%{transform:translateX(-50%) translateY(-13px) scale(1.02)}}@keyframes kittyBubble{50%{transform:translateX(-50%) scale(1.05)}}@keyframes kittyZzz{0%{opacity:0;transform:translateY(8px) scale(.8)}50%{opacity:1}100%{opacity:0;transform:translate(15px,-20px) scale(1.2)}}@keyframes kittyBub{0%,100%{transform:translateY(3px)}50%{transform:translateY(-8px)}}@keyframes kittyToy{to{transform:rotate(9deg) scale(1.08)}}@keyframes kittyFloat{0%{opacity:0;transform:translateY(5px) scale(.6)}20%{opacity:1}100%{opacity:0;transform:translateY(-90px) scale(1.25)}}
@media(max-width:430px){#v-game{padding:9px 9px 26px}.kitty-top h2{font-size:24px}.kitty-top p{font-size:12px}.kitty-sound{width:44px;padding:0!important;font-size:0!important}.kitty-sound span{font-size:18px}.kitty-stats{gap:5px}.kitty-stat{padding:7px 5px}.kitty-stat label{font-size:10px}.kitty-stat label span:last-child{display:none}.kitty-stage{height:330px}.kitty-pet{width:226px!important;height:235px}.kitty-bubble{font-size:13px;top:12px}.kitty-talk{top:auto;bottom:10px;right:9px}.kitty-panel{padding:12px}}
@media(max-height:650px){.kitty-stage{height:300px}.kitty-pet{height:225px;width:220px!important}}
@media(prefers-reduced-motion:reduce){#v-game *{animation:none!important;transition:none!important}}
</style>
<div class="kitty-wrap">
  <div class="kitty-top">
    <div><h2>Camila's Kitty</h2><p>Mimi is your little baby kitten, Camila.</p></div>
    <button class="kitty-sound" id="kittySound" aria-label="Turn kitten sound off"><span>🔊</span> Sound on</button>
  </div>
  <div class="kitty-stats" aria-label="Mimi's needs">
    ${[['full','🍼','Full'],['fun','💜','Happy'],['clean','🫧','Clean'],['energy','🌙','Rested']].map(([key,icon,label]) => `<div class="kitty-stat"><label><span>${icon}</span> ${label}<span id="kitty-${key}-num">0</span></label><div class="kitty-track" id="kitty-${key}-track" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100"><i class="kitty-fill" id="kitty-${key}-bar"></i></div></div>`).join('')}
  </div>
  <div class="kitty-scenes" role="group" aria-label="Choose a room">
    <button data-room="home" aria-pressed="true">🏡 Home</button>
    <button data-room="kitchen" aria-pressed="false">🍽️ Kitchen</button>
    <button data-room="play" aria-pressed="false">🧸 Playroom</button>
    <button data-room="bath" aria-pressed="false">🛁 Bathroom</button>
    <button data-room="bedroom" aria-pressed="false">🌙 Bedroom</button>
  </div>
  <div class="kitty-stage" id="kittyStage" data-scene="home">
    <div class="kitty-decor" aria-hidden="true"><div class="kitty-window"></div><div class="kitty-rug"></div><div class="kitty-prop"></div></div>
    <div class="kitty-bubble" id="kittyBubble" role="status" aria-live="polite">Hi, Camila! Tap me and I'll say your name! 💛</div>
    <button class="kitty-talk" data-action="talk" aria-label="Hear Mimi talk to Camila">💬 Talk</button>
    <div class="kitty-sleep-shade"></div>
    <button class="kitty-pet" id="kittyPet" data-action="talk" aria-label="Mimi, Camila's baby kitten. Tap to talk.">
      <svg viewBox="0 0 260 270" role="img" aria-label="A cute cream-colored baby kitten with a pink bow">
        <ellipse cx="130" cy="249" rx="72" ry="12" fill="#72576b" opacity=".13"/>
        <g class="kitty-tail"><path d="M180 213c58 20 66-29 42-42-12-6-21 4-15 13 5 7 15 2 13-4" fill="none" stroke="#e8ba91" stroke-width="21" stroke-linecap="round"/><path d="M215 169c7 5 9 13 7 20" fill="none" stroke="#c88f77" stroke-width="7" stroke-linecap="round"/></g>
        <ellipse cx="130" cy="190" rx="65" ry="60" fill="#efc59e"/>
        <ellipse cx="130" cy="192" rx="40" ry="45" fill="#ffead2"/>
        <ellipse cx="82" cy="231" rx="30" ry="19" fill="#f7d5b3"/><ellipse cx="178" cy="231" rx="30" ry="19" fill="#f7d5b3"/>
        <path d="M68 225c8-6 17-6 25 0M167 225c8-6 17-6 25 0" fill="none" stroke="#dca886" stroke-width="3" stroke-linecap="round"/>
        <g class="kitty-head">
          <path d="M67 102 55 31q0-9 8-4l59 39M193 102l12-71q0-9-8-4l-59 39" fill="#efc59e" stroke="#dba884" stroke-width="3" stroke-linejoin="round"/>
          <path d="m68 77-5-35 35 26M192 77l5-35-35 26" fill="#f6b8b7"/>
          <ellipse cx="130" cy="108" rx="78" ry="70" fill="#f2cba7"/>
          <path d="M95 53c10 16 12 31 8 43M130 45v42M165 53c-10 16-12 31-8 43" fill="none" stroke="#d9a17e" stroke-width="7" stroke-linecap="round" opacity=".65"/>
          <ellipse cx="98" cy="108" rx="13" ry="17" fill="#4a3b4c" class="kitty-eye-open"/><ellipse cx="162" cy="108" rx="13" ry="17" fill="#4a3b4c" class="kitty-eye-open"/>
          <g class="kitty-eye-open" fill="#fff"><ellipse cx="93" cy="101" rx="4.5" ry="6"/><ellipse cx="157" cy="101" rx="4.5" ry="6"/><circle cx="102" cy="114" r="2.5"/><circle cx="166" cy="114" r="2.5"/></g>
          <g class="kitty-eye-closed" fill="none" stroke="#594353" stroke-width="5" stroke-linecap="round"><path d="M84 109q14 13 28 0M148 109q14 13 28 0"/></g>
          <ellipse cx="79" cy="139" rx="16" ry="8" fill="#f5a8aa" opacity=".55"/><ellipse cx="181" cy="139" rx="16" ry="8" fill="#f5a8aa" opacity=".55"/>
          <path d="M121 131q9-8 18 0-2 12-9 12t-9-12" fill="#d97f8d"/>
          <g class="kitty-mouth" fill="none" stroke="#77515c" stroke-width="3.5" stroke-linecap="round"><path d="M130 143v5M130 148q-10 13-20 2M130 148q10 13 20 2"/></g>
          <g fill="none" stroke="#ad8a7b" stroke-width="2.5" stroke-linecap="round"><path d="M88 137 42 128M88 146l-47 3M172 137l46-9M172 146l47 3"/></g>
          <g transform="translate(180 48) rotate(15)"><path d="M0 12C-25-9-31 20-5 24Z" fill="#ff8faf"/><path d="M8 12C33-9 39 20 13 24Z" fill="#ff8faf"/><circle cx="4" cy="17" r="9" fill="#ffb1c8"/></g>
        </g>
      </svg>
    </button>
    <div class="kitty-bubbles" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
    <div class="kitty-zzz" aria-hidden="true">Z z z</div>
  </div>
  <div class="kitty-panel" id="kittyPanel"></div>
  <p class="kitty-note">Made just for Camila · Progress saves on this device · No ads or purchases</p>
</div>`;

  const main = document.querySelector('main');
  if (!main) return;
  main.appendChild(section);

  const nav = document.querySelector('nav');
  const gameTab = document.createElement('button');
  gameTab.dataset.v = 'game';
  gameTab.setAttribute('aria-selected', 'false');
  gameTab.setAttribute('aria-label', "Camila's Kitty game");
  gameTab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9-1-6 5 3a9 9 0 0 1 6 0l5-3-1 6a8 8 0 1 1-14 0z"/><path d="M9 12h.01M15 12h.01M10 16q2 2 4 0"/></svg><span>Game</span>';
  const walkieTab = nav && nav.querySelector('[data-v="walkie"]');
  if (nav) {
    nav.insertBefore(gameTab, walkieTab || null);
    nav.style.gridTemplateColumns = 'repeat(8,minmax(0,1fr))';
  }

  const $ = id => section.querySelector('#' + id);
  const stage = $('kittyStage');
  const panel = $('kittyPanel');
  const bubble = $('kittyBubble');
  let greeted = false;
  let phrase = 0;
  let bathStep = 0;
  let playTimer = null;
  let playClock = null;
  let playToy = null;
  let playScore = 0;
  let playLeft = 15;
  let sleepTimer = null;
  let sleeping = false;
  let bubbleTimer = null;

  function save() {
    state.last = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {}
  }

  function renderStats() {
    for (const k of ['full', 'fun', 'clean', 'energy']) {
      $('kitty-' + k + '-num').textContent = state[k] + '%';
      $('kitty-' + k + '-bar').style.width = state[k] + '%';
      $('kitty-' + k + '-track').setAttribute('aria-valuenow', state[k]);
    }
    $('kittySound').innerHTML = '<span>' + (state.sound ? '🔊' : '🔇') + '</span> ' + (state.sound ? 'Sound on' : 'Sound off');
    $('kittySound').setAttribute('aria-label', state.sound ? 'Turn kitten sound off' : 'Turn kitten sound on');
  }

  function say(text, voice = true) {
    clearTimeout(bubbleTimer);
    bubble.textContent = text;
    bubble.classList.remove('pop');
    void bubble.offsetWidth;
    bubble.classList.add('pop');
    bubbleTimer = setTimeout(() => bubble.classList.remove('pop'), 500);
    if (!voice || !state.sound || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text.replace(/[💛💜🍼🐟🍓🫧✨🌙🧶⭐🎉]/gu, ''));
      utter.lang = 'en-US';
      utter.pitch = 1.55;
      utter.rate = .96;
      utter.volume = 1;
      const voices = speechSynthesis.getVoices();
      const preferred = voices.find(v => /^en[-_]/i.test(v.lang) && /samantha|zira|female|karen|serena/i.test(v.name)) || voices.find(v => /^en[-_]/i.test(v.lang));
      if (preferred) utter.voice = preferred;
      speechSynthesis.speak(utter);
    } catch (_) {}
  }

  function react(emoji = '💛') {
    const el = document.createElement('span');
    el.className = 'kitty-float';
    el.textContent = emoji;
    el.style.left = (38 + Math.random() * 25) + '%';
    el.style.top = (42 + Math.random() * 18) + '%';
    stage.appendChild(el);
    setTimeout(() => el.remove(), 1250);
  }

  function animate(className, duration = 1100) {
    stage.classList.remove(className);
    void stage.offsetWidth;
    stage.classList.add(className);
    setTimeout(() => stage.classList.remove(className), duration);
  }

  function renderPanel() {
    stopPlay(false);
    if (state.scene !== 'bedroom') stopSleep(false);
    if (state.scene === 'home') {
      panel.innerHTML = `<h3>What should we do, Camila?</h3><p>Choose an activity. Mimi is ready to spend the day with you!</p><div class="kitty-actions"><button data-go="kitchen"><span>🍼</span>Feed Mimi</button><button data-go="play"><span>🧶</span>Play together</button><button data-go="bath"><span>🫧</span>Bubble bath</button><button data-go="bedroom"><span>🌙</span>Bedtime</button></div>`;
    } else if (state.scene === 'kitchen') {
      panel.innerHTML = `<h3>Yummy snacks for Mimi</h3><p>Camila, pick something tasty for your baby kitten.</p><div class="kitty-actions three"><button data-food="fish"><span>🐟</span>Fish</button><button data-food="milk"><span>🥛</span>Milk</button><button data-food="treat"><span>🍓</span>Treat</button></div>`;
    } else if (state.scene === 'play') {
      panel.innerHTML = `<h3>Catch the toys with Camila</h3><p>Tap as many moving toys as you can in 15 seconds. Every catch makes Mimi happier!</p><div class="kitty-score"><span>Camila's score</span><strong id="kittyScore">Ready!</strong></div><div class="kitty-actions one"><button class="primary-kitty" data-action="start-play">▶ Start playing</button></div>`;
    } else if (state.scene === 'bath') {
      renderBath();
    } else if (state.scene === 'bedroom') {
      panel.innerHTML = `<h3>${sleeping ? 'Shhh… Mimi is sleeping' : 'Time for a cozy nap'}</h3><p>${sleeping ? 'Mimi is getting rested. Tap Wake up when Camila is ready to play again.' : 'Dim the lights and let Mimi rest. Her Rested meter grows while she sleeps.'}</p><div class="kitty-actions one"><button class="primary-kitty" data-action="${sleeping ? 'wake' : 'sleep'}">${sleeping ? '☀️ Wake up, Mimi' : '🌙 Sleep tight, Mimi'}</button></div>`;
    }
  }

  function renderBath() {
    const titles = ['Bubble bath time!', 'Lots of bubbles!', 'Rinse every bubble', 'All fluffy and clean!'];
    const helps = ['Camila, start with some kitten-safe soap.', 'Now rinse Mimi with warm water.', 'One last step: dry her soft fur.', 'Great job, Camila! Mimi is squeaky clean.'];
    const action = bathStep === 0 ? 'soap' : bathStep === 1 ? 'rinse' : bathStep === 2 ? 'dry' : 'again';
    const label = bathStep === 0 ? '🧼 Add soap' : bathStep === 1 ? '🚿 Rinse Mimi' : bathStep === 2 ? '☁️ Dry Mimi' : '🫧 Another bath';
    panel.innerHTML = `<h3>${titles[bathStep]}</h3><p>${helps[bathStep]}</p><div class="kitty-steps" aria-label="Bath step ${Math.min(3, bathStep + 1)} of 3"><i class="${bathStep > 0 ? 'done' : ''}"></i><i class="${bathStep > 1 ? 'done' : ''}"></i><i class="${bathStep > 2 ? 'done' : ''}"></i></div><div class="kitty-actions one"><button class="primary-kitty" data-action="${action}">${label}</button></div>`;
  }

  function setScene(scene, announce = true) {
    if (!['home', 'kitchen', 'play', 'bath', 'bedroom'].includes(scene)) return;
    if (scene !== 'play') stopPlay(false);
    if (scene !== 'bedroom') stopSleep(false);
    state.scene = scene;
    stage.dataset.scene = scene;
    section.querySelectorAll('[data-room]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.room === scene)));
    if (scene !== 'bath') {
      bathStep = 0;
      stage.classList.remove('is-soapy');
    }
    renderPanel();
    save();
    if (announce) {
      const lines = {
        home: `What should we do, ${PLAYER}?`,
        kitchen: `I'm hungry, ${PLAYER}! What may I eat?`,
        play: `Let's play together, ${PLAYER}!`,
        bath: `Bubble bath time, ${PLAYER}!`,
        bedroom: `I'm sleepy, ${PLAYER}.`
      };
      say(lines[scene], false);
    }
  }

  function feed(kind) {
    const foods = {
      fish: { amount: 23, icon: '🐟', text: `Yummy fish! Thank you, ${PLAYER}!` },
      milk: { amount: 18, icon: '🥛', text: `Mmm, milk! Thank you, ${PLAYER}!` },
      treat: { amount: 12, icon: '🍓', text: `A sweet treat! I love it, ${PLAYER}!` }
    };
    const food = foods[kind];
    if (!food) return;
    if (state.full >= 98) {
      say(`I'm full right now, ${PLAYER}. Let's play!`);
      react('💚');
      return;
    }
    state.full = clamp(state.full + food.amount);
    state.fun = clamp(state.fun + 3);
    state.clean = clamp(state.clean - 2);
    renderStats();
    animate('is-eating', 1600);
    react(food.icon);
    setTimeout(() => react('💛'), 250);
    say(food.text);
    save();
  }

  function talk() {
    const phrases = [
      `Hi, ${PLAYER}! I'm Mimi, your baby kitten!`,
      `I love you, ${PLAYER}!`,
      `You're my best friend, ${PLAYER}!`,
      `Let's have fun today, ${PLAYER}!`,
      `Purr, purr! You're doing a great job, ${PLAYER}!`
    ];
    say(phrases[phrase % phrases.length]);
    phrase++;
    animate('is-happy', 950);
    react(phrase % 2 ? '💜' : '💛');
  }

  function moveToy() {
    if (!playToy) return;
    playToy.style.left = (6 + Math.random() * 74) + '%';
    playToy.style.top = (15 + Math.random() * 49) + '%';
    playToy.textContent = ['⭐', '🧶', '🎀', '🐭'][Math.floor(Math.random() * 4)];
  }

  function startPlay() {
    stopPlay(false);
    playScore = 0;
    playLeft = 15;
    stage.classList.add('is-playing');
    playToy = document.createElement('button');
    playToy.className = 'kitty-toy';
    playToy.setAttribute('aria-label', `Catch this toy for ${PLAYER}`);
    playToy.addEventListener('click', () => {
      if (!playToy) return;
      playScore++;
      state.fun = clamp(state.fun + 3);
      $('kittyScore').textContent = playScore + (playScore === 1 ? ' toy' : ' toys');
      renderStats();
      react(playScore % 3 ? '⭐' : '💜');
      moveToy();
    });
    stage.appendChild(playToy);
    moveToy();
    $('kittyScore').textContent = '0 toys · 15s';
    panel.querySelector('[data-action="start-play"]').textContent = 'Catch the toys!';
    say(`Ready, ${PLAYER}? Catch the toys!`);
    playClock = setInterval(() => {
      playLeft--;
      if ($('kittyScore')) $('kittyScore').textContent = playScore + ' toys · ' + playLeft + 's';
      if (playLeft <= 0) stopPlay(true);
    }, 1000);
    playTimer = setTimeout(() => stopPlay(true), 15500);
  }

  function stopPlay(finished) {
    clearInterval(playClock);
    clearTimeout(playTimer);
    playClock = playTimer = null;
    if (playToy) playToy.remove();
    playToy = null;
    stage.classList.remove('is-playing');
    if (finished) {
      state.fun = clamp(state.fun + Math.min(15, playScore * 2));
      state.energy = clamp(state.energy - 6);
      renderStats();
      say(`Great playing, ${PLAYER}! You caught ${playScore} ${playScore === 1 ? 'toy' : 'toys'}!`);
      react('🎉');
      save();
      if (state.scene === 'play') {
        const score = $('kittyScore');
        if (score) score.textContent = playScore + ' toys — great job!';
        const start = panel.querySelector('[data-action="start-play"]');
        if (start) start.textContent = '▶ Play again';
      }
    }
  }

  function bath(action) {
    if (action === 'again') {
      bathStep = 0;
      stage.classList.remove('is-soapy');
      renderBath();
      return;
    }
    if (action === 'soap' && bathStep === 0) {
      bathStep = 1;
      stage.classList.add('is-soapy');
      say(`So many bubbles, ${PLAYER}!`);
      react('🫧');
    } else if (action === 'rinse' && bathStep === 1) {
      bathStep = 2;
      stage.classList.remove('is-soapy');
      say(`Rinse, rinse, rinse! Good job, ${PLAYER}!`);
      react('🚿');
    } else if (action === 'dry' && bathStep === 2) {
      bathStep = 3;
      state.clean = 100;
      state.fun = clamp(state.fun + 5);
      state.energy = clamp(state.energy - 2);
      say(`I'm clean and fluffy! Thank you, ${PLAYER}!`);
      animate('is-happy');
      react('✨');
      save();
    }
    renderStats();
    renderBath();
  }

  function startSleep() {
    if (sleeping) return;
    sleeping = true;
    stage.classList.add('is-sleeping');
    say(`Good night, ${PLAYER}. I love you!`);
    sleepTimer = setInterval(() => {
      state.energy = clamp(state.energy + 2);
      state.full = clamp(state.full - .15);
      renderStats();
      if (state.energy >= 100) {
        stopSleep(true);
        say(`Good morning, ${PLAYER}! I'm ready to play!`);
      }
      save();
    }, 1500);
    renderPanel();
  }

  function stopSleep(announce = true) {
    clearInterval(sleepTimer);
    sleepTimer = null;
    const wasSleeping = sleeping;
    sleeping = false;
    stage.classList.remove('is-sleeping');
    if (wasSleeping && announce) {
      say(`Good morning, ${PLAYER}!`);
      react('🌤️');
    }
    if (wasSleeping) save();
  }

  section.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.room) return setScene(button.dataset.room);
    if (button.dataset.go) return setScene(button.dataset.go);
    if (button.dataset.food) return feed(button.dataset.food);
    const action = button.dataset.action;
    if (action === 'talk') talk();
    else if (action === 'start-play') startPlay();
    else if (['soap', 'rinse', 'dry', 'again'].includes(action)) bath(action);
    else if (action === 'sleep') startSleep();
    else if (action === 'wake') { stopSleep(true); renderPanel(); }
  });

  $('kittySound').addEventListener('click', () => {
    state.sound = !state.sound;
    if (!state.sound && 'speechSynthesis' in window) speechSynthesis.cancel();
    renderStats();
    save();
    if (state.sound) say(`Hi, ${PLAYER}! My voice is back!`);
  });

  gameTab.addEventListener('click', () => {
    setTimeout(() => {
      if (!greeted) {
        greeted = true;
        say(`Hi, ${PLAYER}! I'm Mimi, your baby kitten. Let's play!`);
        animate('is-happy');
      }
      section.scrollTop = 0;
    }, 40);
  });

  setInterval(() => {
    if (!section.classList.contains('show') || sleeping || playClock) return;
    state.full = clamp(state.full - .2);
    state.fun = clamp(state.fun - .15);
    state.clean = clamp(state.clean - .08);
    state.energy = clamp(state.energy - .1);
    renderStats();
    save();
  }, 60000);

  renderStats();
  setScene(state.scene, false);
  save();
  if (location.hash === '#game') setTimeout(() => gameTab.click(), 80);
})();
