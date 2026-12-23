/* Camila & Luna — original, offline baby-doll care game for Kike World.
 * All illustrations below are original layered vector graphics, not photographs
 * or photorealistic assets. All music and effects are synthesized with WebAudio.
 */
(() => {
  'use strict';

  const PLAYER = 'Camila';
  const DOLL = 'Luna';
  const KEY = 'kike.camilaDoll.v1';
  const NEED_KEYS = ['milk', 'food', 'poop', 'pee', 'sleep', 'play', 'shower', 'teeth'];
  const ROOMS = ['nursery', 'kitchen', 'bathroom', 'playroom', 'bedroom'];
  const TEST = new URLSearchParams(location.search).get('test') === 'doll';
  const clamp = (n, min = 0, max = 100) => Math.max(min, Math.min(max, Number.isFinite(Number(n)) ? Number(n) : min));
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const copy = value => JSON.parse(JSON.stringify(value));
  let testOffset = 0;
  const now = () => Date.now() + testOffset;
  const random = (min, max) => Math.round(min + Math.random() * (max - min));

  const NEED = {
    milk:   {label:'Bottle', room:'kitchen', stat:'milk', request:'Camila, I’m hungry for my bottle. Could you please give me some milk?', action:'Give Luna her bottle'},
    food:   {label:'Solid food', room:'kitchen', stat:'food', request:'Camila, my tummy needs solid food. Could you make me a little meal?', action:'Prepare Luna’s meal'},
    poop:   {label:'Poop diaper', room:'nursery', stat:'diaper', request:'Camila, my diaper is messy. Please help me with a gentle diaper change.', action:'Change Luna’s diaper'},
    pee:    {label:'Wet diaper', room:'nursery', stat:'diaper', request:'Camila, my diaper is wet. Could you help me into a clean, dry diaper?', action:'Change Luna’s diaper'},
    sleep:  {label:'Sleep', room:'bedroom', stat:'energy', request:'Camila, I’m tired. Please turn off the bedroom light so I can sleep.', action:'Tuck Luna into bed'},
    play:   {label:'Play', room:'playroom', stat:'fun', request:'Camila, I’m bored. Will you play catch the stars or peekaboo with me?', action:'Play with Luna'},
    shower: {label:'Shower', room:'bathroom', stat:'hygiene', request:'Camila, I need a gentle shower. Could you help me get clean?', action:'Give Luna a shower'},
    teeth:  {label:'Tooth brushing', room:'bathroom', stat:'teeth', request:'Camila, my little teeth need brushing. Could you help me brush them?', action:'Brush Luna’s teeth'}
  };
  const FIRST_DELAY = {milk:8, food:25, pee:43, sleep:65, play:88, poop:113, shower:142, teeth:169};
  const STATS = [
    ['milk','Milk','🍼'], ['food','Food','🥣'], ['diaper','Diaper','🧷'],
    ['energy','Rested','🌙'], ['fun','Joy','★'], ['hygiene','Clean','🫧'], ['teeth','Teeth','🦷']
  ];
  const ACHIEVEMENTS = [
    {id:'firstBottle', name:'First bottle', text:'Give Luna her first bottle.', goal:s => s.totals.milk >= 1},
    {id:'firstMeal', name:'Little foodie', text:'Serve Luna a solid-food meal.', goal:s => s.totals.food >= 1},
    {id:'diaperFive', name:'Fresh & cozy', text:'Complete 5 gentle diaper changes.', goal:s => s.totals.poop + s.totals.pee >= 5},
    {id:'showerOne', name:'Bubble expert', text:'Finish wet, soap, rinse and dry.', goal:s => s.totals.shower >= 1},
    {id:'teethThree', name:'Sparkling smile', text:'Finish 3 complete tooth-brushing routines.', goal:s => s.totals.teeth >= 3},
    {id:'starEight', name:'Star catcher', text:'Catch 8 stars in one play session.', goal:s => s.bestStars >= 8},
    {id:'sleepOne', name:'Sweet dreams', text:'Turn off the light for Luna’s sleep.', goal:s => s.totals.sleep >= 1},
    {id:'streakThree', name:'Caring rhythm', text:'Reach a 3-day care streak.', goal:s => s.streak.current >= 3},
    {id:'careTwenty', name:'Camila’s carebook', text:'Complete 20 thoughtful care activities.', goal:s => Object.values(s.totals).reduce((a,b) => a + b, 0) >= 20}
  ];

  function dayKey(time) {
    const d = new Date(time);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
  function previousDay(time) {
    const d = new Date(time); d.setHours(12,0,0,0); d.setDate(d.getDate()-1); return dayKey(d.getTime());
  }
  function schedule(key, time) {
    // Independent 120–180 minute schedules, with a small per-need offset.
    const offset = NEED_KEYS.indexOf(key) * 3;
    return time + random(120 + offset, 180 + offset) * 60000;
  }
  function freshState(time) {
    const needs = {};
    NEED_KEYS.forEach((key, i) => {
      needs[key] = {nextAt:time + (FIRST_DELAY[key] + random(0,7)) * 60000, due:false, dueAt:0, lastFussAt:0, completions:0};
    });
    return {
      version:1, player:PLAYER, doll:DOLL, createdAt:time, updatedAt:time, lastTick:time, lastActivation:0,
      stats:{milk:82, food:80, diaper:92, energy:84, fun:79, hygiene:84, teeth:90},
      needs, scene:'nursery', sound:true, lightsOff:false, sleeping:false, sleepStartedAt:0,
      daily:{day:dayKey(time), care:0}, streak:{current:0, best:0, lastCareDay:''},
      totals:{milk:0, food:0, poop:0, pee:0, sleep:0, play:0, shower:0, teeth:0, cuddle:0},
      achievements:{}, bestStars:0, log:[{at:time, text:'Camila welcomed Luna to her cozy carebook.'}]
    };
  }

  let state = freshState(now());
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && saved.version === 1) {
      const base = freshState(now());
      state = {...base, ...saved,
        stats:{...base.stats, ...(saved.stats || {})}, needs:{...base.needs},
        daily:{...base.daily, ...(saved.daily || {})}, streak:{...base.streak, ...(saved.streak || {})},
        totals:{...base.totals, ...(saved.totals || {})}, achievements:{...(saved.achievements || {})}
      };
      NEED_KEYS.forEach(key => {
        const old = saved.needs && saved.needs[key];
        state.needs[key] = {...base.needs[key], ...(old || {})};
        if (!Number.isFinite(Number(state.needs[key].nextAt))) state.needs[key].nextAt = schedule(key, now());
        state.needs[key].nextAt = Number(state.needs[key].nextAt);
        state.needs[key].due = Boolean(state.needs[key].due);
      });
    }
  } catch (_) {}
  STATS.forEach(([key]) => state.stats[key] = clamp(state.stats[key]));
  if (!ROOMS.includes(state.scene)) state.scene = 'nursery';
  state.log = Array.isArray(state.log) ? state.log.slice(0,60) : [];
  state.sleeping = Boolean(state.sleeping);
  state.lightsOff = Boolean(state.lightsOff || state.sleeping);
  state.sound = state.sound !== false;

  const main = document.querySelector('main');
  if (!main || document.getElementById('v-game')) return;
  const section = document.createElement('section');
  section.className = 'view';
  section.id = 'v-game';
  section.setAttribute('aria-label', 'Camila and Luna baby doll care game');

  const babySVG = `
  <!-- Original vector doll: layered skin shading, individual hair and fabric stitches. -->
  <svg class="cd-doll" viewBox="0 0 360 430" role="img" aria-labelledby="cdDollTitle cdDollDesc">
    <title id="cdDollTitle">Luna, Camila’s baby doll</title>
    <desc id="cdDollDesc">An original illustrated baby doll with brown eyes, soft curls, a stitched onesie, detailed hands and tiny toes.</desc>
    <defs>
      <radialGradient id="cdSkin" cx="38%" cy="25%" r="78%"><stop offset="0" stop-color="#ffe1c7"/><stop offset=".48" stop-color="#efb28f"/><stop offset=".82" stop-color="#cf896d"/><stop offset="1" stop-color="#ad6858"/></radialGradient>
      <linearGradient id="cdSkinSide" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f8c6a4"/><stop offset=".58" stop-color="#dd997b"/><stop offset="1" stop-color="#b86f5d"/></linearGradient>
      <radialGradient id="cdCheek"><stop stop-color="#e98282" stop-opacity=".52"/><stop offset="1" stop-color="#e98282" stop-opacity="0"/></radialGradient>
      <linearGradient id="cdHair" x1=".2" y1="0" x2=".8" y2="1"><stop stop-color="#624137"/><stop offset=".45" stop-color="#362421"/><stop offset="1" stop-color="#1f1719"/></linearGradient>
      <radialGradient id="cdIris" cx="35%" cy="30%"><stop stop-color="#a5764d"/><stop offset=".55" stop-color="#64432f"/><stop offset="1" stop-color="#251b1b"/></radialGradient>
      <linearGradient id="cdCloth" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f5c3d2"/><stop offset=".38" stop-color="#db91b0"/><stop offset=".7" stop-color="#b977a0"/><stop offset="1" stop-color="#835f8c"/></linearGradient>
      <linearGradient id="cdClothLight"><stop stop-color="#fff3f5"/><stop offset="1" stop-color="#dca2bd"/></linearGradient>
      <pattern id="cdFabric" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 2h10M2 0v10" stroke="#fff" stroke-opacity=".12" stroke-width=".7"/><circle cx="7" cy="7" r=".8" fill="#754f7c" fill-opacity=".18"/></pattern>
      <filter id="cdDollShadow" x="-40%" y="-30%" width="180%" height="190%"><feDropShadow dx="0" dy="12" stdDeviation="10" flood-color="#493145" flood-opacity=".28"/></filter>
      <filter id="cdSoft"><feGaussianBlur stdDeviation="5"/></filter>
    </defs>
    <ellipse cx="180" cy="397" rx="112" ry="20" fill="#533b59" opacity=".2" filter="url(#cdSoft)"/>
    <g class="cd-baby" filter="url(#cdDollShadow)">
      <g class="cd-legs">
        <path d="M133 287C113 309 108 349 117 371c6 15 28 16 40 4 14-14 20-48 20-70z" fill="url(#cdSkinSide)"/>
        <path d="M227 287c20 22 25 62 16 84-6 15-28 16-40 4-14-14-20-48-20-70z" fill="url(#cdSkinSide)"/>
        <path d="M112 365c-7 9-9 25-1 31 12 10 47 5 52-8 4-9-6-20-18-23z" fill="url(#cdSkin)"/>
        <path d="M248 365c7 9 9 25 1 31-12 10-47 5-52-8-4-9 6-20 18-23z" fill="url(#cdSkin)"/>
        <g fill="none" stroke="#b77565" stroke-width="1.5" stroke-linecap="round" opacity=".72">
          <path d="M112 383q5-8 10 0M124 387q5-9 10-1M137 388q5-8 9-2M149 386q4-6 7-2"/>
          <path d="M248 383q-5-8-10 0M236 387q-5-9-10-1M223 388q-5-8-9-2M211 386q-4-6-7-2"/>
        </g>
      </g>
      <path d="M128 194c-25 16-36 57-31 104 3 28 23 40 42 25l41-28 41 28c19 15 39 3 42-25 5-47-6-88-31-104z" fill="url(#cdCloth)"/>
      <path d="M128 194c-25 16-36 57-31 104 3 28 23 40 42 25l41-28 41 28c19 15 39 3 42-25 5-47-6-88-31-104z" fill="url(#cdFabric)"/>
      <path d="M143 191q37 27 74 0l10 16q-47 39-94 0z" fill="url(#cdClothLight)" stroke="#fff0f5" stroke-width="2"/>
      <path d="M180 218v73M115 287q23 10 42 4M245 287q-23 10-42 4" fill="none" stroke="#fff3f7" stroke-opacity=".65" stroke-width="2" stroke-dasharray="3 4"/>
      <path d="M115 237q12 9 21 2M245 237q-12 9-21 2M150 274q30 12 60 0" fill="none" stroke="#825578" stroke-opacity=".32" stroke-width="3"/>
      <g fill="#fff5f7" stroke="#ac718f" stroke-width="1"><circle cx="180" cy="241" r="4"/><circle cx="180" cy="260" r="4"/><circle cx="180" cy="279" r="4"/></g>
      <g class="cd-arms">
        <path d="M119 208c-19 2-31 19-37 42l-11 43c-4 15 18 23 25 7l19-42 23-19z" fill="url(#cdSkinSide)"/>
        <path d="M241 208c19 2 31 19 37 42l11 43c4 15-18 23-25 7l-19-42-23-19z" fill="url(#cdSkinSide)"/>
        <path d="M70 283c-7 7-10 22-4 28 5 5 10 1 12-5 0 9 7 12 11 7 2 8 10 8 12 1 5 5 12 1 12-5l-5-20z" fill="url(#cdSkin)"/>
        <path d="M290 283c7 7 10 22 4 28-5 5-10 1-12-5 0 9-7 12-11 7-2 8-10 8-12 1-5 5-12 1-12-5l5-20z" fill="url(#cdSkin)"/>
        <g fill="none" stroke="#b87866" stroke-width="1.4" stroke-linecap="round"><path d="M72 300l6-10M81 307l5-13M91 309l3-13M101 306l1-10"/><path d="M288 300l-6-10M279 307l-5-13M269 309l-3-13M259 306l-1-10"/></g>
      </g>
      <path d="M150 173v30q30 24 60 0v-30z" fill="url(#cdSkinSide)"/>
      <ellipse cx="99" cy="119" rx="19" ry="27" fill="url(#cdSkinSide)"/><ellipse cx="261" cy="119" rx="19" ry="27" fill="url(#cdSkinSide)"/>
      <path d="M96 116q12-14 15 4M264 116q-12-14-15 4" fill="none" stroke="#b77768" stroke-width="3" stroke-linecap="round"/>
      <path d="M102 91C104 35 137 13 180 13s76 22 78 78v52c0 52-34 81-78 81s-78-29-78-81z" fill="url(#cdSkin)"/>
      <ellipse cx="130" cy="151" rx="29" ry="22" fill="url(#cdCheek)"/><ellipse cx="230" cy="151" rx="29" ry="22" fill="url(#cdCheek)"/>
      <path d="M105 100C85 45 128 2 179 8c52-8 94 37 77 94-12-11-18-30-20-43-12 16-30 22-46 20-7 12-25 18-39 13-11 10-26 12-46 8z" fill="url(#cdHair)"/>
      <g fill="none" stroke-linecap="round">
        <path d="M113 77q-2-39 33-49M128 69q1-43 34-49M148 61q4-35 25-42M169 58q7-31 22-36M192 62q18-29 28-26M213 70q25-20 29-8M229 83q20-10 21-2" stroke="#8b6150" stroke-opacity=".52" stroke-width="4"/>
        <path d="M110 88q13-3 18-17M130 83q17-4 20-20M154 76q15 2 24-17M184 66q15 4 24-10M208 65q7 9 22 11" stroke="#2c2020" stroke-width="5"/>
        <path d="M133 35q8-17 23-11M171 23q12-11 24 1M204 33q14-5 20 10" stroke="#b58367" stroke-opacity=".35" stroke-width="2"/>
      </g>
      <path d="M121 106q19-13 38 0M201 106q19-13 38 0" fill="none" stroke="#6b463e" stroke-width="4" stroke-linecap="round"/>
      <g class="cd-eyes-open">
        <path d="M119 124q18-23 40 0-20 23-40 0zM201 124q18-23 40 0-20 23-40 0z" fill="#fff9f3"/>
        <ellipse cx="141" cy="124" rx="11" ry="14" fill="url(#cdIris)"/><ellipse cx="219" cy="124" rx="11" ry="14" fill="url(#cdIris)"/>
        <ellipse cx="141" cy="126" rx="5" ry="8" fill="#17151a"/><ellipse cx="219" cy="126" rx="5" ry="8" fill="#17151a"/>
        <circle cx="137" cy="118" r="4" fill="#fff"/><circle cx="215" cy="118" r="4" fill="#fff"/><circle cx="145" cy="130" r="1.7" fill="#fff" opacity=".8"/><circle cx="223" cy="130" r="1.7" fill="#fff" opacity=".8"/>
        <path d="M119 124q18-23 40 0M201 124q18-23 40 0" fill="none" stroke="#65463f" stroke-width="2.5"/>
      </g>
      <g class="cd-eyes-closed"><path d="M121 127q19 15 38 0M201 127q19 15 38 0" fill="none" stroke="#714c43" stroke-width="4" stroke-linecap="round"/></g>
      <path d="M174 130q-7 19-3 24 9 7 19 0" fill="none" stroke="#b77765" stroke-width="2.5" stroke-linecap="round"/>
      <ellipse cx="170" cy="153" rx="2.2" ry="1.4" fill="#9f6158"/><ellipse cx="190" cy="153" rx="2.2" ry="1.4" fill="#9f6158"/>
      <path d="M180 158v6" stroke="#c17d70" stroke-width="1.5"/>
      <g class="cd-mouth-smile"><path d="M157 174q23-12 46 0-5 27-23 27t-23-27z" fill="#9c4f59"/><path d="M159 174q21-7 42 0l-4 7h-34z" fill="#fff5ee"/><path d="M168 191q12-8 24 0-12 10-24 0z" fill="#e9878d"/></g>
      <g class="cd-mouth-fuss"><ellipse cx="180" cy="181" rx="15" ry="18" fill="#87454f"/><path d="M170 192q10-8 20 0" stroke="#e78c91" stroke-width="5" stroke-linecap="round"/></g>
      <g class="cd-tears"><path d="M126 137q-8 16 0 23 8-7 0-23zM234 137q-8 16 0 23 8-7 0-23z" fill="#9de5ff" opacity=".8"/></g>
      <g class="cd-teeth-sparkle" fill="#fff"><path d="M207 177l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/></g>
    </g>
  </svg>`;

  section.innerHTML = `
  <style>
    #v-game{--cd-ink:#49394f;--cd-muted:#7e6c83;--cd-plum:#705184;--cd-rose:#d978a0;--cd-gold:#d5a34c;background:radial-gradient(circle at 8% 0,#ffe8f1 0,transparent 30%),radial-gradient(circle at 95% 12%,#e8e0ff 0,transparent 30%),linear-gradient(155deg,#fffaf5,#f8f4ff);color:var(--cd-ink);padding:12px 12px 36px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
    #v-game,#v-game *{box-sizing:border-box}#v-game button{font:inherit;touch-action:manipulation}#v-game button:focus-visible,#v-game summary:focus-visible{outline:3px solid #8660ac;outline-offset:3px}
    .cd-shell{max-width:820px;margin:auto}.cd-head{display:flex;align-items:center;gap:12px;padding:5px 3px 13px}.cd-head>div{flex:1;min-width:0}.cd-kicker{display:block;font-size:10px;font-weight:850;letter-spacing:.19em;color:#9a7193}.cd-head h2{margin:2px 0 1px;font-size:29px;line-height:1.1;letter-spacing:-.04em;background:linear-gradient(120deg,#5b416d,#b26891);-webkit-background-clip:text;background-clip:text;color:transparent}.cd-head p{margin:0;color:var(--cd-muted);font-size:12px}
    .cd-sound{display:flex;align-items:center;justify-content:center;gap:6px;min-width:104px;min-height:44px;padding:8px 12px;border:1px solid #fff;border-radius:99px;background:#ffffffc9;box-shadow:0 6px 20px #74547712;font-size:12px;font-weight:800}.cd-sound svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8}
    .cd-hud{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;padding:9px;border:1px solid #ffffffe8;border-radius:20px;background:linear-gradient(135deg,#ffffffdb,#f9f1ffb8);box-shadow:0 12px 35px #634a7512,inset 0 1px 0 #fff;backdrop-filter:blur(18px)}
    .cd-stat{min-width:0;padding:5px 4px}.cd-stat-label{display:flex;align-items:center;gap:3px;margin-bottom:5px;font-size:10px;font-weight:800;white-space:nowrap}.cd-stat-label i{font-style:normal}.cd-stat-label b{margin-left:auto;font-size:10px;font-variant-numeric:tabular-nums}.cd-track{height:6px;border-radius:99px;background:#e8dfea;overflow:hidden}.cd-fill{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#e69bb7,#a883c9);transition:width .5s ease}.cd-stat:nth-child(3n+2) .cd-fill{background:linear-gradient(90deg,#f2c477,#e49583)}.cd-stat:nth-child(3n) .cd-fill{background:linear-gradient(90deg,#8ed6cf,#83b6d8)}
    .cd-dayline{display:flex;gap:7px;align-items:center;flex-wrap:wrap;padding:9px 4px}.cd-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border:1px solid #e8dce9;border-radius:99px;background:#ffffffa8;font-size:10px;font-weight:750;color:#796583}.cd-chip strong{color:#60466f}.cd-next{margin-left:auto}
    .cd-rooms{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-bottom:9px}.cd-room-btn{display:flex;align-items:center;justify-content:center;gap:5px;min-height:43px;padding:5px 6px;border:1px solid #e7d8e8;border-radius:14px;background:#ffffffad;box-shadow:0 3px 10px #6f4c7b08;font-size:11px;font-weight:800}.cd-room-btn span{font-size:17px}.cd-room-btn[aria-pressed=true]{border-color:#ad8aba;background:linear-gradient(135deg,#745485,#b4789e);box-shadow:0 6px 17px #89618d30}.cd-room-btn[aria-pressed=true],.cd-room-btn[aria-pressed=true] *{color:#fff}
    .cd-stage{position:relative;height:430px;overflow:hidden;border:1px solid #fff;border-radius:28px;background:#eadcf0;box-shadow:0 18px 45px #563a671c;isolation:isolate}.cd-room-art{position:absolute;inset:0;width:100%;height:100%}.cd-room-art svg{width:100%;height:100%;display:block}.cd-doll{position:absolute;z-index:3;left:50%;bottom:-7px;width:310px;height:370px;transform:translateX(-50%);overflow:visible}.cd-baby{transform-origin:180px 390px;animation:cdBreathe 3.8s ease-in-out infinite}.cd-eyes-closed,.cd-mouth-fuss,.cd-tears,.cd-teeth-sparkle{display:none}.cd-stage.is-sleeping .cd-eyes-open,.cd-stage.is-fussy .cd-eyes-open{display:none}.cd-stage.is-sleeping .cd-eyes-closed,.cd-stage.is-fussy .cd-eyes-closed{display:block}.cd-stage.is-fussy .cd-mouth-smile{display:none}.cd-stage.is-fussy .cd-mouth-fuss,.cd-stage.is-fussy .cd-tears{display:block}.cd-stage[data-animation=teeth] .cd-teeth-sparkle{display:block}.cd-stage[data-animation=happy] .cd-baby,.cd-stage[data-animation=play] .cd-baby{animation:cdHappy .6s ease-in-out infinite}.cd-stage[data-animation=milk] .cd-baby,.cd-stage[data-animation=food] .cd-baby{animation:cdNibble .4s ease-in-out infinite}.cd-stage[data-animation=diaper] .cd-baby{animation:cdWiggle .7s ease-in-out infinite}.cd-stage.is-fussy .cd-baby{animation:cdFuss 1.6s ease-in-out infinite}.cd-stage.is-sleeping .cd-baby{animation:cdSleep 4.5s ease-in-out infinite}.cd-stage.is-sleeping .cd-doll{transform:translateX(-50%) rotate(-4deg) translateY(9px)}
    .cd-night{position:absolute;z-index:4;inset:0;pointer-events:none;background:linear-gradient(#101837a8,#251a4996);opacity:0;transition:opacity .8s}.cd-stage.lights-off .cd-night{opacity:1}.cd-stage.lights-off .cd-doll{filter:brightness(.7) saturate(.75)}.cd-zzz{position:absolute;z-index:7;left:64%;top:29%;font:800 22px/1 Georgia,serif;color:#fff3c4;opacity:0;text-shadow:0 2px 8px #3d2e5c}.cd-stage.is-sleeping .cd-zzz{opacity:1;animation:cdZzz 2.4s ease-in-out infinite}
    .cd-request{position:absolute;z-index:8;top:12px;left:12px;right:12px;display:flex;align-items:center;gap:8px;padding:10px 11px;border:1px solid #ffffffde;border-radius:17px;background:#ffffffdc;box-shadow:0 8px 25px #4b38551c;backdrop-filter:blur(14px)}.cd-request-face{display:grid;place-items:center;width:33px;height:33px;flex:none;border-radius:50%;background:#f3e3ef;font-size:18px}.cd-request-copy{flex:1;min-width:0}.cd-request-copy strong{display:block;font-size:11px;color:#876080}.cd-request-copy span{display:block;margin-top:2px;font-size:12px;line-height:1.3}.cd-request button{flex:none;min-height:36px;padding:5px 9px;border:0;border-radius:11px;background:#78558a;font-size:10px;font-weight:800}.cd-request button,.cd-request button *{color:#fff}.cd-request button[hidden]{display:none}
    .cd-prop{position:absolute;z-index:6;pointer-events:none;font-size:45px;filter:drop-shadow(0 5px 5px #4e344d30);opacity:0}.cd-stage[data-animation=milk] .cd-prop-milk,.cd-stage[data-animation=food] .cd-prop-food{opacity:1;animation:cdProp 1.4s ease}.cd-prop-milk{left:25%;top:49%}.cd-prop-food{right:24%;top:50%}.cd-stage[data-animation=diaper] .cd-prop-diaper{opacity:1}.cd-prop-diaper{left:23%;bottom:13%;font-size:36px}.cd-stage[data-animation=teeth] .cd-prop-teeth{opacity:1;animation:cdBrush .35s ease-in-out infinite}.cd-prop-teeth{right:25%;top:44%;font-size:38px}
    .cd-shower-fx{position:absolute;z-index:5;inset:0;pointer-events:none;opacity:0}.cd-stage.is-wet .cd-shower-fx{opacity:1}.cd-shower-fx i{position:absolute;top:-20px;width:3px;height:26px;border-radius:99px;background:#b8e9ff;animation:cdRain 1s linear infinite}.cd-shower-fx i:nth-child(1){left:38%}.cd-shower-fx i:nth-child(2){left:46%;animation-delay:.2s}.cd-shower-fx i:nth-child(3){left:54%;animation-delay:.5s}.cd-shower-fx i:nth-child(4){left:62%;animation-delay:.7s}.cd-bubbles{position:absolute;z-index:6;inset:0;pointer-events:none;opacity:0}.cd-stage.is-soapy .cd-bubbles{opacity:1}.cd-bubbles i{position:absolute;width:27px;height:27px;border:2px solid #fff;background:#d8f6ff88;border-radius:50%;box-shadow:inset 4px 4px 5px #fff}.cd-bubbles i:nth-child(1){left:35%;top:45%}.cd-bubbles i:nth-child(2){left:58%;top:54%;width:38px;height:38px}.cd-bubbles i:nth-child(3){left:43%;top:66%;width:20px;height:20px}.cd-bubbles i:nth-child(4){left:62%;top:36%;width:18px;height:18px}
    .cd-particles{position:absolute;z-index:9;inset:0;pointer-events:none;overflow:hidden}.cd-particle{position:absolute;bottom:25%;font-size:22px;animation:cdFloat 1.3s ease-out forwards}.cd-toast{position:absolute;z-index:15;left:50%;bottom:13px;max-width:calc(100% - 24px);padding:8px 13px;border-radius:99px;background:#574163ed;box-shadow:0 7px 20px #38283d30;color:#fff;font-size:11px;font-weight:800;text-align:center;opacity:0;transform:translate(-50%,8px);transition:.25s;pointer-events:none}.cd-toast,.cd-toast *{color:#fff}.cd-toast.show{opacity:1;transform:translate(-50%,0)}
    .cd-panel{margin-top:10px;padding:15px;border:1px solid #ffffffe8;border-radius:22px;background:linear-gradient(140deg,#ffffffdf,#f8f1ffc9);box-shadow:0 10px 30px #634a7512;backdrop-filter:blur(16px)}.cd-panel h3{margin:0 0 4px;font-size:18px;letter-spacing:-.02em;color:#5f466d}.cd-panel p{margin:0 0 12px;color:var(--cd-muted);font-size:12px;line-height:1.45}.cd-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.cd-action{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:72px;padding:9px 7px;border:1px solid #e6d7e7;border-radius:16px;background:#fff;box-shadow:0 4px 12px #6548720b;font-size:11px;font-weight:800;line-height:1.25}.cd-action>span:first-child{font-size:25px}.cd-action:hover{border-color:#b693c2;transform:translateY(-1px)}.cd-action.primary{border:0;background:linear-gradient(135deg,#79568e,#c17b9f);box-shadow:0 7px 18px #94668f2b}.cd-action.primary,.cd-action.primary *{color:#fff}.cd-action:disabled{opacity:.55;cursor:default}.cd-action small{font-size:9px;font-weight:600;color:#8d778f}.cd-action.primary small{color:#faeaf3}.cd-steps{display:flex;gap:5px;margin:10px 0 12px}.cd-steps i{height:5px;flex:1;border-radius:99px;background:#e7dce9}.cd-steps i.done{background:linear-gradient(90deg,#a67cba,#d991ac)}.cd-caregrid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.cd-caregrid>div+div{padding-left:14px;border-left:1px solid #e6dbe8}.cd-zones{display:grid;grid-template-columns:1fr 1fr;gap:6px}.cd-zone{min-height:42px;padding:6px;border:1px solid #dfd1e5;border-radius:11px;background:#fff;font-size:10px;font-weight:750}.cd-zone.done{border-color:#9dcfc4;background:#eaf9f4;color:#46776d}
    .cd-playhud{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0;padding:9px 11px;border-radius:13px;background:#f0e8f6;font-size:12px}.cd-playhud strong{font-size:18px;color:#725080}.cd-star{position:absolute;z-index:12;display:grid;place-items:center;width:58px;height:58px;min-height:58px;padding:0;border:1px solid #fff7cf;border-radius:50%;background:radial-gradient(circle at 35% 25%,#fffbe2,#f5c55f);box-shadow:0 0 0 7px #fff4bc35,0 8px 25px #8f663f40;font-size:29px;transition:left .25s ease,top .25s ease}.cd-star:hover{transform:scale(1.08)}
    .cd-details{margin-top:10px;border:1px solid #e8dce9;border-radius:18px;background:#ffffffa6;overflow:hidden}.cd-details summary{display:flex;align-items:center;gap:7px;min-height:46px;padding:10px 13px;cursor:pointer;font-size:12px;font-weight:850;color:#654b72}.cd-details summary span{margin-left:auto;font-size:10px;color:#917c95}.cd-log{list-style:none;margin:0;padding:0 13px 10px;max-height:190px;overflow:auto}.cd-log li{display:flex;gap:9px;padding:8px 0;border-top:1px solid #eee4ee;font-size:11px;line-height:1.35}.cd-log time{flex:none;color:#9a849c;font-size:9px}.cd-achievements{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;padding:0 12px 12px}.cd-medal{padding:9px;border:1px solid #e7dce9;border-radius:13px;background:#f5f0f6;opacity:.65}.cd-medal.unlocked{border-color:#ead39b;background:linear-gradient(135deg,#fffdf3,#fff7e7);opacity:1}.cd-medal b{display:block;font-size:10px}.cd-medal small{display:block;margin-top:3px;font-size:9px;line-height:1.3;color:#8e7c90}.cd-medal i{display:block;margin-bottom:4px;font-style:normal;font-size:18px}
    .cd-facts{margin-top:10px;padding:14px 15px;border:1px solid #eadcbe;border-radius:20px;background:linear-gradient(135deg,#fffdf5,#fff9ee);box-shadow:0 6px 20px #8068370a}.cd-facts h3{margin:0 0 7px;font-size:14px;color:#775d3b}.cd-facts ul{margin:0;padding-left:18px}.cd-facts li{margin:5px 0;font-size:11px;line-height:1.45;color:#796d60}.cd-disclaimer{margin-top:8px!important;font-size:10px!important;color:#8b7965!important}.cd-footer{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:13px 4px 0}.cd-footer p{margin:0;font-size:10px;color:#948297}.cd-reset{min-height:38px;padding:6px 10px;border:1px solid #e5d6e5;border-radius:11px;background:#ffffff8c;font-size:10px;font-weight:750}
    @keyframes cdBreathe{50%{transform:translateY(-2px) scale(1.006)}}@keyframes cdHappy{50%{transform:translateY(-10px) rotate(2deg)}}@keyframes cdNibble{50%{transform:rotate(-2deg) translateY(2px)}}@keyframes cdWiggle{50%{transform:rotate(2deg)}}@keyframes cdFuss{25%{transform:rotate(-1.5deg)}75%{transform:rotate(1.5deg)}}@keyframes cdSleep{50%{transform:translateY(3px) scale(1.01)}}@keyframes cdZzz{50%{transform:translate(12px,-14px);opacity:.55}}@keyframes cdFloat{to{transform:translateY(-100px) rotate(15deg);opacity:0}}@keyframes cdRain{to{transform:translateY(440px)}}@keyframes cdProp{50%{transform:translateY(-13px) rotate(-8deg)}}@keyframes cdBrush{50%{transform:translateX(-10px) rotate(-15deg)}}
    @media(max-width:650px){.cd-hud{grid-template-columns:repeat(4,minmax(0,1fr))}.cd-stage{height:405px}.cd-doll{width:290px;height:350px}.cd-request{top:9px;left:9px;right:9px}.cd-request-copy span{font-size:11px}.cd-request button{max-width:104px}.cd-caregrid{grid-template-columns:1fr}.cd-caregrid>div+div{padding:13px 0 0;border-left:0;border-top:1px solid #e6dbe8}.cd-achievements{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:420px){#v-game{padding:9px 9px 28px}.cd-head h2{font-size:25px}.cd-head p{font-size:11px}.cd-sound{min-width:44px;width:44px;padding:0;font-size:0}.cd-sound svg{width:20px;height:20px}.cd-hud{gap:3px;padding:7px}.cd-stat-label{font-size:9px}.cd-stat-label i{display:none}.cd-room-btn{flex-direction:column;gap:0;font-size:9px;padding:4px 2px}.cd-room-btn span{font-size:16px}.cd-stage{height:385px;border-radius:23px}.cd-doll{width:270px;height:330px}.cd-request-face{display:none}.cd-request{padding:8px}.cd-request-copy strong{font-size:10px}.cd-request button{max-width:86px;padding:4px 7px}.cd-actions{gap:6px}.cd-action{font-size:10px;padding:7px 4px}.cd-panel{padding:12px}.cd-dayline{gap:4px}.cd-next{margin-left:0}.cd-footer{align-items:flex-start}}
    @media(prefers-reduced-motion:reduce){#v-game *,#v-game *:before,#v-game *:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}.cd-particles{display:none}.cd-action:hover,.cd-star:hover{transform:none}}
  </style>
  <div class="cd-shell">
    <header class="cd-head"><div><span class="cd-kicker">CAMILA’S CAREBOOK</span><h2>Luna & Camila</h2><p>A gentle baby-doll day, made just for Camila.</p></div><button type="button" class="cd-sound" id="cdSound" aria-pressed="true" aria-label="Turn all game sound off"></button></header>
    <div class="cd-hud" aria-label="Luna’s care meters">${STATS.map(([key,label,icon]) => `<div class="cd-stat"><div class="cd-stat-label"><i aria-hidden="true">${icon}</i><span>${label}</span><b id="cd-num-${key}">0%</b></div><div class="cd-track" id="cd-track-${key}" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100"><i class="cd-fill" id="cd-fill-${key}"></i></div></div>`).join('')}</div>
    <div class="cd-dayline"><span class="cd-chip">🌸 <strong id="cdStreak">0 days</strong> care streak</span><span class="cd-chip">✓ <strong id="cdToday">0</strong> cares today</span><span class="cd-chip cd-next">Next little moment: <strong id="cdNext">later</strong></span></div>
    <div class="cd-rooms" role="group" aria-label="Luna’s rooms">
      <button type="button" class="cd-room-btn" data-room="nursery"><span>🧸</span>Nursery</button><button type="button" class="cd-room-btn" data-room="kitchen"><span>🍼</span>Kitchen</button><button type="button" class="cd-room-btn" data-room="bathroom"><span>🫧</span>Bathroom</button><button type="button" class="cd-room-btn" data-room="playroom"><span>⭐</span>Playroom</button><button type="button" class="cd-room-btn" data-room="bedroom"><span>🌙</span>Bedroom</button>
    </div>
    <div class="cd-stage" id="cdStage" data-room="nursery" data-animation="idle">
      <div id="cdRoomArt" class="cd-room-art" aria-hidden="true"></div>${babySVG}<div class="cd-night"></div><div class="cd-zzz" aria-hidden="true">Z z z</div>
      <div class="cd-request" id="cdRequest" role="status" aria-live="polite"><div class="cd-request-face" id="cdRequestFace">💛</div><div class="cd-request-copy"><strong id="cdRequestTitle">Luna is cozy</strong><span id="cdBubble" aria-live="polite">Hi, Camila! I’m ready for our day together.</span></div><button type="button" id="cdRequestAction" hidden>Help</button></div>
      <span class="cd-prop cd-prop-milk" aria-hidden="true">🍼</span><span class="cd-prop cd-prop-food" aria-hidden="true">🥣</span><span class="cd-prop cd-prop-diaper" aria-hidden="true">🧷</span><span class="cd-prop cd-prop-teeth" aria-hidden="true">🪥</span>
      <div class="cd-shower-fx" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="cd-bubbles" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="cd-particles" id="cdParticles" aria-hidden="true"></div><div class="cd-toast" id="cdToast" role="status" aria-live="polite"></div>
    </div>
    <section class="cd-panel" id="cdPanel" aria-label="Care activities"></section>
    <details class="cd-details" id="cdLogDetails"><summary>Camila’s care log <span id="cdLogCount">0 entries</span></summary><ul class="cd-log" id="cdLog"></ul></details>
    <details class="cd-details"><summary>Luna’s achievements <span id="cdMedalCount">0 / ${ACHIEVEMENTS.length}</span></summary><div class="cd-achievements" id="cdAchievements"></div></details>
    <article class="cd-facts"><h3>Luna care facts · play & carebook tips</h3><ul><li><strong>Doll-care tip:</strong> A gentle order—wet, soap, rinse, dry—helps Camila practice sequencing and caring routines.</li><li><strong>Development fact:</strong> Peekaboo and rattles can support playful attention, turn-taking and sensory exploration.</li><li><strong>Cozy tip:</strong> A calm, dim environment is a useful bedtime cue in this doll-care story.</li></ul><p class="cd-disclaimer">These are general play and doll-care notes, not medical advice. Real babies have individual needs; Luna’s game timers are not feeding, sleep or hygiene guidance.</p></article>
    <footer class="cd-footer"><p>Saved on this device · Offline-aware timestamps · No push notifications</p><button type="button" class="cd-reset" id="cdReset">New game</button></footer>
  </div>`;
  main.appendChild(section);

  const $ = id => section.querySelector('#' + id);
  const stage = $('cdStage');
  const panel = $('cdPanel');
  let showerStep = 0;
  let diaperStep = 0;
  let diaperKind = 'pee';
  let brushZones = new Set();
  let actionName = 'idle';
  let actionUntil = 0;
  let toastUntil = 0;
  let playSession = null;
  let starButton = null;
  let lastRenderSecond = -1;
  let lastSavedTick = now();
  let greeted = false;

  function save() {
    state.updatedAt = now();
    state.lastTick = now();
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {}
  }
  function addLog(text) {
    state.log.unshift({at:now(), text});
    state.log = state.log.slice(0,60);
  }
  function rollDay(time) {
    const today = dayKey(time);
    if (state.daily.day !== today) state.daily = {day:today, care:0};
  }
  function recordCare(key, text) {
    rollDay(now());
    if (Object.prototype.hasOwnProperty.call(state.totals, key)) state.totals[key]++;
    state.daily.care++;
    const today = dayKey(now());
    if (state.streak.lastCareDay !== today) {
      state.streak.current = state.streak.lastCareDay === previousDay(now()) ? state.streak.current + 1 : 1;
      state.streak.lastCareDay = today;
      state.streak.best = Math.max(state.streak.best, state.streak.current);
    }
    addLog(text);
    checkAchievements();
  }
  function checkAchievements() {
    const unlocked = [];
    ACHIEVEMENTS.forEach(a => {
      if (!state.achievements[a.id] && a.goal(state)) {
        state.achievements[a.id] = now(); unlocked.push(a.name); addLog(`Achievement unlocked: ${a.name}.`);
      }
    });
    if (unlocked.length) toast(`Achievement: ${unlocked.join(' + ')}`);
  }
  function completeNeed(key, text) {
    if (!NEED[key]) return;
    const n = state.needs[key];
    n.due = false; n.dueAt = 0; n.lastFussAt = 0; n.completions++;
    n.nextAt = schedule(key, now());
    recordCare(key, text);
    save(); renderAll();
  }
  function activeNeeds() {
    return NEED_KEYS.filter(k => state.needs[k].due).sort((a,b) => state.needs[a].dueAt - state.needs[b].dueAt);
  }
  function toast(text) {
    $('cdToast').textContent = text; $('cdToast').classList.add('show'); toastUntil = now() + 3000;
  }
  function particles(symbols = ['💛','✨']) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i=0;i<6;i++) {
      const p = document.createElement('span'); p.className = 'cd-particle';
      p.textContent = symbols[i % symbols.length]; p.style.left = `${32 + Math.random()*40}%`; p.style.animationDelay = `${i*.09}s`;
      $('cdParticles').appendChild(p); setTimeout(() => p.remove(), 2100);
    }
  }
  function animate(name, duration = 1500, icons) {
    actionName = name; actionUntil = now() + duration; stage.dataset.animation = name;
    if (icons) particles(icons);
  }

  // Original generative music box and care sounds. No audio files are loaded.
  const audio = (() => {
    let ctx = null, master = null, musicTimer = null, nextNote = 0, note = 0, unlocked = false;
    const melody = [523.25,659.25,783.99,659.25,587.33,698.46,880,698.46,493.88,622.25,783.99,622.25,440,554.37,659.25,554.37];
    function context() {
      if (ctx) return ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = state.sound ? .7 : 0; master.connect(ctx.destination); return ctx;
    }
    function unlock() {
      if (!state.sound) return;
      const c = context(); if (!c) return;
      unlocked = true;
      if (c.state === 'suspended' && !document.hidden) c.resume().catch(() => {});
      startMusic();
    }
    function tone(freq, at, dur=.18, type='sine', vol=.08, destination=master) {
      if (!ctx || !destination) return;
      const o=ctx.createOscillator(), g=ctx.createGain(); o.type=type; o.frequency.setValueAtTime(freq,at);
      g.gain.setValueAtTime(.0001,at); g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol),at+.018); g.gain.exponentialRampToValueAtTime(.0001,at+dur);
      o.connect(g); g.connect(destination); o.start(at); o.stop(at+dur+.03);
    }
    function noise(dur=.3, freq=1400, vol=.08) {
      if (!ctx || !master) return;
      const length=Math.ceil(ctx.sampleRate*dur), buffer=ctx.createBuffer(1,length,ctx.sampleRate), data=buffer.getChannelData(0);
      for(let i=0;i<length;i++) data[i]=(Math.random()*2-1)*(1-i/length);
      const src=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), gain=ctx.createGain(); src.buffer=buffer; filter.type='lowpass'; filter.frequency.value=freq; gain.gain.value=vol;
      src.connect(filter); filter.connect(gain); gain.connect(master); src.start();
    }
    function musicBox(freq, at, vol=.027) { tone(freq,at,.9,'sine',vol); tone(freq*2,at,.45,'sine',vol*.23); }
    function startMusic() {
      if (!ctx || !unlocked || !state.sound || document.hidden || musicTimer) return;
      nextNote = ctx.currentTime + .08;
      const pump = () => {
        if (!ctx || !state.sound || document.hidden) return;
        while (nextNote < ctx.currentTime + .7) {
          musicBox(melody[note % melody.length],nextNote);
          if (note % 4 === 0) musicBox(melody[(note+6)%melody.length]/2,nextNote,.018);
          nextNote += .48; note++;
        }
      };
      pump(); musicTimer=setInterval(pump,250);
    }
    function stopMusic() { clearInterval(musicTimer); musicTimer=null; }
    function effect(kind) {
      if (!state.sound || !unlocked || document.hidden) return;
      const c=context(); if (!c) return; const t=c.currentTime;
      if (kind==='ui') { tone(660,t,.09,'sine',.045); tone(880,t+.06,.1,'sine',.03); }
      else if (kind==='milk') { tone(392,t,.16,'sine',.06); tone(440,t+.16,.18,'sine',.055); tone(523,t+.34,.28,'sine',.05); }
      else if (kind==='food') { tone(330,t,.07,'triangle',.05); tone(392,t+.12,.08,'triangle',.05); noise(.12,700,.025); }
      else if (kind==='diaper') { noise(.18,1800,.035); tone(740,t+.12,.22,'sine',.035); }
      else if (kind==='water') { noise(.75,2400,.08); tone(900,t+.08,.18,'sine',.018); tone(1200,t+.34,.14,'sine',.016); }
      else if (kind==='brush') { noise(.12,1100,.04); tone(210,t,.09,'sawtooth',.015); }
      else if (kind==='play') { [659,784,988].forEach((f,i)=>tone(f,t+i*.09,.25,'triangle',.05)); }
      else if (kind==='sleep') { [523,440,349].forEach((f,i)=>tone(f,t+i*.35,.75,'sine',.035)); }
      else if (kind==='coo') { tone(620,t,.18,'sine',.045); tone(780,t+.14,.28,'sine',.04); }
      else if (kind==='fuss') { tone(310,t,.3,'triangle',.035); tone(280,t+.28,.35,'triangle',.03); }
      else if (kind==='cry') { tone(350,t,.45,'sawtooth',.018); tone(300,t+.38,.55,'triangle',.025); }
      else if (kind==='win') { [523,659,784,1047].forEach((f,i)=>tone(f,t+i*.11,.45,'sine',.05)); }
    }
    function speak(text) {
      if (!state.sound || !unlocked || document.hidden || !('speechSynthesis' in window)) return;
      try {
        speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(text); u.lang='en-US'; u.pitch=1.35; u.rate=.92; u.volume=.8;
        const voices=speechSynthesis.getVoices(); const voice=voices.find(v=>/^en[-_]/i.test(v.lang)&&/samantha|zira|female|karen|serena/i.test(v.name))||voices.find(v=>/^en[-_]/i.test(v.lang));
        if(voice)u.voice=voice; speechSynthesis.speak(u);
      } catch (_) {}
    }
    function sync() {
      if(master) master.gain.setTargetAtTime(state.sound ? .7 : 0,ctx.currentTime,.03);
      if(state.sound && unlocked && !document.hidden){ctx&&ctx.resume().catch(()=>{});startMusic();}else{stopMusic();if(!state.sound&&'speechSynthesis'in window)speechSynthesis.cancel();}
    }
    document.addEventListener('visibilitychange',()=>{
      if(!ctx)return;
      if(document.hidden){stopMusic();ctx.suspend().catch(()=>{});if('speechSynthesis'in window)speechSynthesis.cancel();}
      else if(state.sound&&unlocked){ctx.resume().catch(()=>{});startMusic();}
    });
    return {unlock,effect,speak,sync,snapshot:()=>({supported:Boolean(window.AudioContext||window.webkitAudioContext),unlocked,enabled:state.sound,state:ctx?ctx.state:'not-created',musicPlaying:Boolean(musicTimer)})};
  })();

  function say(text, voice = true, sound = 'coo') {
    $('cdBubble').textContent = text;
    if(voice) audio.speak(text);
    if(sound) audio.effect(sound);
  }
  function roomArt(room) {
    const common = `<defs><linearGradient id="cdWall" x2="0" y2="1"><stop stop-color="#f6eaf4"/><stop offset="1" stop-color="#dbcce5"/></linearGradient><linearGradient id="cdFloor" x2="0" y2="1"><stop stop-color="#cfb7ab"/><stop offset="1" stop-color="#a98b82"/></linearGradient><pattern id="cdWallDots" width="34" height="34" patternUnits="userSpaceOnUse"><circle cx="8" cy="9" r="1.5" fill="#b898ba" opacity=".25"/><path d="M25 23l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#fff" opacity=".25"/></pattern><filter id="cdRoomShadow"><feDropShadow dx="0" dy="7" stdDeviation="7" flood-color="#5a415c" flood-opacity=".2"/></filter></defs><rect width="800" height="300" fill="url(#cdWall)"/><rect width="800" height="300" fill="url(#cdWallDots)"/><path d="M0 290h800v190H0z" fill="url(#cdFloor)"/><path d="M0 290h800" stroke="#fff8f0" stroke-width="12"/><path d="M0 362h800M0 425h800M100 290L45 480M270 290l-25 190M450 290l25 190M640 290l65 190" stroke="#ead8cc" stroke-opacity=".28" stroke-width="2"/><ellipse cx="410" cy="418" rx="235" ry="45" fill="#d4a6ba" opacity=".45"/><ellipse cx="410" cy="412" rx="218" ry="36" fill="#f1d4d6" opacity=".55"/>`;
    if(room==='kitchen') return `<svg viewBox="0 0 800 480" preserveAspectRatio="xMidYMid slice">${common}<rect y="290" width="800" height="190" fill="#d6c4b6" opacity=".45"/><path d="M0 80h800M0 160h800M0 240h800M100 0v290M200 0v290M300 0v290M400 0v290M500 0v290M600 0v290M700 0v290" stroke="#fff" stroke-opacity=".28"/><g filter="url(#cdRoomShadow)"><rect x="40" y="130" width="210" height="170" rx="12" fill="#f2e5dc"/><rect x="58" y="149" width="78" height="130" rx="7" fill="#b9d5cd"/><rect x="149" y="149" width="78" height="130" rx="7" fill="#b9d5cd"/><path d="M125 214h3M160 214h3" stroke="#7d9c98" stroke-width="5"/><rect x="570" y="72" width="175" height="235" rx="20" fill="#f4eee9"/><path d="M570 180h175" stroke="#d6c9c7" stroke-width="4"/><path d="M595 144v18M595 208v28" stroke="#a899a2" stroke-width="7" stroke-linecap="round"/><rect x="278" y="200" width="255" height="32" rx="8" fill="#fdf7ef"/><path d="M300 232v102M510 232v102" stroke="#96766f" stroke-width="17"/><rect x="300" y="140" width="90" height="60" rx="10" fill="#dfafbd"/><path d="M320 140v-25h50v25" fill="#f7e4df"/><path d="M340 115V87" stroke="#a78b86" stroke-width="5"/><ellipse cx="340" cy="82" rx="30" ry="10" fill="#b1c6a2"/></g><path d="M610 25v45M660 25v45M710 25v45" stroke="#d9b970" stroke-width="4"/><path d="M600 70h30l-5 24h-20zM650 70h30l-5 24h-20zM700 70h30l-5 24h-20z" fill="#f5d99a" opacity=".8"/></svg>`;
    if(room==='bathroom') return `<svg viewBox="0 0 800 480" preserveAspectRatio="xMidYMid slice">${common}<rect width="800" height="300" fill="#dceced" opacity=".65"/><path d="M0 75h800M0 150h800M0 225h800M100 0v300M200 0v300M300 0v300M400 0v300M500 0v300M600 0v300M700 0v300" stroke="#fff" stroke-opacity=".6" stroke-width="3"/><g filter="url(#cdRoomShadow)"><rect x="530" y="58" width="190" height="168" rx="80" fill="#b5d5df" stroke="#fff" stroke-width="12"/><ellipse cx="625" cy="142" rx="64" ry="52" fill="#d9f0f1"/><path d="M590 142q35-30 70 0-35 32-70 0" fill="#fff" opacity=".45"/><rect x="48" y="195" width="250" height="130" rx="35" fill="#fff7f3"/><ellipse cx="173" cy="201" rx="125" ry="35" fill="#d5edf2" stroke="#fff" stroke-width="9"/><path d="M85 310v30M260 310v30" stroke="#b69b99" stroke-width="14"/><path d="M112 185v-54q0-25 25-25t25 25v15" fill="none" stroke="#9baeb8" stroke-width="12" stroke-linecap="round"/><path d="M162 144h27" stroke="#9baeb8" stroke-width="12" stroke-linecap="round"/><rect x="630" y="253" width="85" height="91" rx="8" fill="#f0c6cf"/><path d="M630 272h85M630 291h85" stroke="#fff" stroke-opacity=".5" stroke-width="4"/></g><g fill="#fff" opacity=".75"><circle cx="460" cy="110" r="13"/><circle cx="488" cy="83" r="7"/><circle cx="447" cy="63" r="9"/><circle cx="500" cy="153" r="15"/></g></svg>`;
    if(room==='playroom') return `<svg viewBox="0 0 800 480" preserveAspectRatio="xMidYMid slice">${common}<path d="M0 40q400 95 800 0" fill="none" stroke="#a3829d" stroke-width="4"/><g><path d="M75 54l38 9-28 34z" fill="#eaa9b7"/><path d="M172 70l39 4-24 37z" fill="#e6c477"/><path d="M275 77l39-2-16 39z" fill="#a8cfc3"/><path d="M485 74l39-5-12 40z" fill="#bca8d6"/><path d="M590 62l39-8-6 41z" fill="#eaa9b7"/></g><g filter="url(#cdRoomShadow)"><rect x="50" y="170" width="220" height="28" rx="8" fill="#a47f79"/><rect x="65" y="198" width="18" height="135" fill="#a47f79"/><rect x="237" y="198" width="18" height="135" fill="#a47f79"/><rect x="75" y="120" width="65" height="50" rx="8" fill="#e6b5c3"/><path d="M95 120V95h28v25" fill="#f4d58e"/><circle cx="202" cy="143" r="34" fill="#b5d4c8"/><circle cx="188" cy="134" r="4" fill="#5b5261"/><circle cx="215" cy="134" r="4" fill="#5b5261"/><path d="M190 154q12 10 24 0" fill="none" stroke="#5b5261" stroke-width="3"/><rect x="580" y="125" width="130" height="170" rx="12" fill="#f4e8e0"/><path d="M580 185h130M580 240h130" stroke="#d0b8b0" stroke-width="5"/><g fill="#d99bb1"><rect x="600" y="145" width="30" height="40" rx="4"/><rect x="650" y="201" width="35" height="39" rx="4"/></g><g fill="#9ec8c0"><circle cx="675" cy="160" r="20"/><path d="M605 266l25-38 25 38z"/></g></g><ellipse cx="400" cy="407" rx="210" ry="55" fill="#e5c76f" opacity=".65"/><ellipse cx="400" cy="407" rx="170" ry="39" fill="none" stroke="#fff3c6" stroke-width="5" stroke-dasharray="8 10"/></svg>`;
    if(room==='bedroom') return `<svg viewBox="0 0 800 480" preserveAspectRatio="xMidYMid slice">${common}<rect width="800" height="300" fill="#c9c1df" opacity=".3"/><g filter="url(#cdRoomShadow)"><rect x="520" y="45" width="190" height="180" rx="90" fill="#756f9e" stroke="#f1e8f2" stroke-width="12"/><circle cx="615" cy="125" r="58" fill="#414d7d"/><circle cx="633" cy="106" r="35" fill="#fff2bd"/><circle cx="648" cy="94" r="35" fill="#414d7d"/><g fill="#fff4c8"><circle cx="573" cy="93" r="3"/><circle cx="582" cy="151" r="4"/><circle cx="674" cy="157" r="3"/></g><rect x="48" y="202" width="280" height="133" rx="20" fill="#f5e9e6"/><path d="M67 210v160M309 210v160M48 248h280" stroke="#b8979c" stroke-width="12"/><path d="M98 209v125M142 209v125M186 209v125M230 209v125M274 209v125" stroke="#d8bfc2" stroke-width="8"/><path d="M65 213q105-60 245 0" fill="#e9b8c8"/><rect x="580" y="260" width="120" height="23" rx="8" fill="#9c7c82"/><path d="M600 282v64M680 282v64" stroke="#9c7c82" stroke-width="12"/><path d="M610 260l20-75h35l20 75z" fill="#f5d9ad"/><ellipse cx="648" cy="183" rx="19" ry="8" fill="#fff1c9"/></g></svg>`;
    return `<svg viewBox="0 0 800 480" preserveAspectRatio="xMidYMid slice">${common}<g filter="url(#cdRoomShadow)"><rect x="42" y="160" width="240" height="177" rx="16" fill="#f3e5e2"/><rect x="64" y="184" width="196" height="55" rx="9" fill="#dfc1cb"/><rect x="64" y="254" width="196" height="55" rx="9" fill="#dfc1cb"/><circle cx="162" cy="211" r="5" fill="#a77e8d"/><circle cx="162" cy="281" r="5" fill="#a77e8d"/><path d="M110 160l20-70h62l20 70z" fill="#f0d6a6"/><ellipse cx="161" cy="89" rx="32" ry="10" fill="#fff0c9"/><rect x="550" y="185" width="205" height="150" rx="18" fill="#f4e8e5"/><path d="M570 190v175M735 190v175M550 235h205" stroke="#b6939f" stroke-width="12"/><path d="M605 192v135M650 192v135M695 192v135" stroke="#dbc0c8" stroke-width="8"/><path d="M550 190q90-60 205 0" fill="#c8a6c5"/></g><path d="M390 0v82" stroke="#9b7e9c" stroke-width="3"/><path d="M310 82h160" stroke="#9b7e9c" stroke-width="4"/><path d="M330 82v35M390 82v45M450 82v35" stroke="#9b7e9c" stroke-width="2"/><path d="M330 113l5 10 11 2-8 8 2 11-10 5-10-5 2-11-8-8 11-2z" fill="#e6bc65"/><circle cx="390" cy="137" r="14" fill="#d99bb8"/><path d="M450 115l12 8 12-8-4 14 9 11-15 1-8 12-5-14-15-4 12-9z" fill="#a8cbbb"/></svg>`;
  }

  function formatUntil(target, time) {
    const mins = Math.max(0, Math.ceil((target-time)/60000));
    if(mins<1)return 'now'; if(mins<60)return `${mins}m`;
    const h=Math.floor(mins/60), m=mins%60; return `${h}h${m?` ${m}m`:''}`;
  }
  function renderStats() {
    STATS.forEach(([key,label])=>{
      const value=Math.round(clamp(state.stats[key])); $(`cd-num-${key}`).textContent=`${value}%`;
      $(`cd-fill-${key}`).style.width=`${value}%`; const track=$(`cd-track-${key}`); track.setAttribute('aria-valuenow',String(value)); track.setAttribute('aria-valuetext',`${label} ${value} percent`);
    });
    $('cdStreak').textContent=`${state.streak.current} ${state.streak.current===1?'day':'days'}`;
    $('cdToday').textContent=String(state.daily.care);
    const upcoming=NEED_KEYS.filter(k=>!state.needs[k].due).sort((a,b)=>state.needs[a].nextAt-state.needs[b].nextAt)[0];
    $('cdNext').textContent=activeNeeds().length?`${activeNeeds().length} request${activeNeeds().length===1?'':'s'}`:upcoming?`${NEED[upcoming].label} · ${formatUntil(state.needs[upcoming].nextAt,now())}`:'All cozy';
    $('cdSound').setAttribute('aria-pressed',String(state.sound)); $('cdSound').setAttribute('aria-label',state.sound?'Turn all game sound off':'Turn all game sound on');
    $('cdSound').innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/>${state.sound?'<path d="M16 9q3 3 0 6M18 6q6 6 0 12"/>':'<path d="M17 9l5 6M22 9l-5 6"/>'}</svg><span>${state.sound?'Sound on':'Sound off'}</span>`;
  }
  function renderRequest() {
    const active=activeNeeds()[0];
    $('cdRequestTitle').textContent=active?`${DOLL} needs ${NEED[active].label.toLowerCase()}`:`${DOLL} feels loved`;
    $('cdRequestFace').textContent=active?'🥺':'💛';
    if(active && $('cdBubble').dataset.need!==active) {$('cdBubble').textContent=NEED[active].request;$('cdBubble').dataset.need=active;}
    if(!active){delete $('cdBubble').dataset.need;if(!$('cdBubble').textContent||$('cdBubble').textContent.includes('Please')||$('cdBubble').textContent.includes('Could'))$('cdBubble').textContent=`Thank you for taking care of me, ${PLAYER}!`;}
    const b=$('cdRequestAction'); b.hidden=!active; if(active){b.textContent=NEED[active].action;b.dataset.need=active;b.setAttribute('aria-label',NEED[active].action);}else delete b.dataset.need;
  }
  function renderStage() {
    const active=activeNeeds()[0];
    stage.dataset.room=state.scene; stage.dataset.animation=actionUntil>now()?actionName:'idle';
    stage.classList.toggle('is-fussy',Boolean(active)&&!state.sleeping);
    stage.classList.toggle('is-sleeping',state.sleeping);
    stage.classList.toggle('lights-off',state.scene==='bedroom'&&state.lightsOff);
    stage.classList.toggle('is-wet',state.scene==='bathroom'&&[1,3].includes(showerStep));
    stage.classList.toggle('is-soapy',state.scene==='bathroom'&&showerStep===2);
    section.querySelectorAll('[data-room]').forEach(b=>{if(b.classList.contains('cd-room-btn'))b.setAttribute('aria-pressed',String(b.dataset.room===state.scene));});
    stage.setAttribute('aria-label',state.sleeping?'Luna is sleeping with the bedroom light off':active?`Luna is fussing. ${NEED[active].request}`:'Luna is calm and content');
  }
  function renderLog() {
    $('cdLogCount').textContent=`${state.log.length} ${state.log.length===1?'entry':'entries'}`;
    $('cdLog').innerHTML=state.log.map(entry=>`<li><time datetime="${new Date(entry.at).toISOString()}">${new Date(entry.at).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</time><span>${esc(entry.text)}</span></li>`).join('');
    const count=ACHIEVEMENTS.filter(a=>state.achievements[a.id]).length; $('cdMedalCount').textContent=`${count} / ${ACHIEVEMENTS.length}`;
    $('cdAchievements').innerHTML=ACHIEVEMENTS.map(a=>`<div class="cd-medal ${state.achievements[a.id]?'unlocked':''}"><i>${state.achievements[a.id]?'🏅':'☆'}</i><b>${a.name}</b><small>${a.text}${state.achievements[a.id]?` · ${new Date(state.achievements[a.id]).toLocaleDateString()}`:''}</small></div>`).join('');
  }
  function renderPanel() {
    if(state.scene==='nursery') {
      const messy=state.needs.poop.due, wet=state.needs.pee.due;
      const labels=['Start gentle change','Wipe gently','Put on a clean diaper'];
      const descriptions=['A cozy changing mat is ready. No rush, Camila.','Use a soft wipe, then a little cuddle.','Fasten the clean diaper and Luna is fresh and cozy.'];
      panel.innerHTML=`<h3>${messy||wet?'A fresh diaper will help':'Nursery & diaper care'}</h3><p>${messy?'Luna has a messy diaper.':wet?'Luna has a wet diaper.':'Routine diaper care keeps Luna cozy.'} ${descriptions[diaperStep]}</p>${diaperStep?`<div class="cd-steps" aria-label="Diaper change step ${diaperStep} of 3"><i class="done"></i><i class="${diaperStep>=2?'done':''}"></i><i class="${diaperStep>=3?'done':''}"></i></div>`:''}<div class="cd-actions"><button type="button" class="cd-action primary" data-action="diaper"><span>🧷</span>${labels[diaperStep]||'Change complete'}</button><button type="button" class="cd-action" data-action="cuddle"><span>🤗</span>Gentle cuddle<small>A little extra comfort</small></button></div>`;
    } else if(state.scene==='kitchen') {
      panel.innerHTML=`<h3>Luna’s little kitchen</h3><p>Milk and solid food are separate needs. Choose what Luna is asking for, or share an extra caring moment.</p><div class="cd-actions"><button type="button" class="cd-action" data-feed="milk"><span>🍼</span>Warm bottle<small>Fills the Milk meter</small></button><button type="button" class="cd-action" data-feed="puree"><span>🥕</span>Veggie purée<small>Fills the Food meter</small></button><button type="button" class="cd-action" data-feed="oats"><span>🍌</span>Banana oat mash<small>Fills the Food meter</small></button></div>`;
    } else if(state.scene==='bathroom') {
      const showerLabels=['Wet with warm water','Add gentle soap','Rinse every bubble','Dry with a soft towel'];
      const showerText=['First, wet Luna gently with warm water.','Make a soft cloud of bubbles.','Rinse away all the soap.','Pat Luna dry and wrap her in a cozy towel.'];
      const zones=[['left','Left side'],['right','Right side'],['top','Top teeth'],['bottom','Bottom teeth']];
      panel.innerHTML=`<div class="cd-caregrid"><div><h3>Gentle shower</h3><p>${showerText[showerStep]||'Luna is clean and snug!'}</p><div class="cd-steps" aria-label="Shower progress">${[1,2,3,4].map(n=>`<i class="${showerStep>=n?'done':''}"></i>`).join('')}</div><button type="button" class="cd-action primary" style="width:100%" data-action="shower"><span>${['🚿','🧼','🚿','☁️'][showerStep]||'✨'}</span>${showerLabels[showerStep]||'Shower again'}</button></div><div><h3>Brush Luna’s little teeth</h3><p>Tap each area for a complete, gentle brushing routine.</p><div class="cd-zones">${zones.map(([id,label])=>`<button type="button" class="cd-zone ${brushZones.has(id)?'done':''}" data-zone="${id}" aria-pressed="${brushZones.has(id)}">${brushZones.has(id)?'✓ ':''}${label}</button>`).join('')}</div><div class="cd-steps" aria-label="${brushZones.size} of 4 tooth areas brushed">${zones.map(([id])=>`<i class="${brushZones.has(id)?'done':''}"></i>`).join('')}</div></div></div>`;
    } else if(state.scene==='playroom') {
      panel.innerHTML=`<h3>Catch the stars with Camila</h3><p>Start a 20-second game, then tap the moving golden star. Rattle and peekaboo are little care activities too.</p><div class="cd-playhud"><span>${playSession?'Stars caught':'Camila’s best'}</span><strong id="cdPlayScore">${playSession?`${playSession.score} ★ · ${Math.max(0,Math.ceil((playSession.endAt-now())/1000))}s`:`${state.bestStars} ★`}</strong></div><div class="cd-actions"><button type="button" class="cd-action primary" data-action="stars"><span>⭐</span>${playSession?'Catch the moving star!':'Start star catching'}</button><button type="button" class="cd-action" data-action="rattle"><span>🪇</span>Shake rattle</button><button type="button" class="cd-action" data-action="peekaboo"><span>🙈</span>Peekaboo</button></div>`;
    } else {
      panel.innerHTML=`<h3>${state.sleeping?'Shhh… Luna is sleeping':'A cozy bedtime routine'}</h3><p>${state.sleeping?'The room is dark and Luna is resting. Turn on the light when Camila is ready to wake her.':'Use the light switch to darken the room. Luna will close her eyes and begin a restful sleep.'}</p><button type="button" class="cd-action primary" style="width:100%" data-action="lights" aria-pressed="${state.lightsOff}"><span>${state.lightsOff?'☀️':'🌙'}</span>${state.lightsOff?'Turn on light & wake Luna':'Turn off light & sleep'}<small>${state.sleeping?`Resting since ${new Date(state.sleepStartedAt).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}`:'Lights visibly dim the whole bedroom'}</small></button>`;
    }
  }
  function renderAll() { renderStats();renderRequest();renderStage();renderLog(); }
  function setScene(room, announce=true) {
    if(!ROOMS.includes(room))return;
    if(state.sleeping&&room!=='bedroom'){state.sleeping=false;state.lightsOff=false;state.sleepStartedAt=0;}
    state.scene=room; $('cdRoomArt').innerHTML=roomArt(room); showerStep=0;diaperStep=0;brushZones=new Set();
    if(room!=='playroom')stopStars(false);
    renderPanel();renderAll();save();
    if(announce){const lines={nursery:`Let’s check Luna’s diaper, ${PLAYER}.`,kitchen:`What would Luna like to eat, ${PLAYER}?`,bathroom:`Gentle care time, ${PLAYER}.`,playroom:`Let’s play together, ${PLAYER}!`,bedroom:`It’s cozy bedtime, ${PLAYER}.`};say(lines[room],false,'ui');}
  }

  function feed(kind) {
    if(!['milk','puree','oats'].includes(kind))return;
    if(kind==='milk'){
      if(state.stats.milk>=98){toast('Luna’s milk meter is already full.');say(`I’m full right now, thank you, ${PLAYER}.`);return;}
      state.stats.milk=clamp(state.stats.milk+38);state.stats.fun=clamp(state.stats.fun+2);animate('milk',1800,['🍼','💛']);audio.effect('milk');
      say(`Mmm, warm milk! Thank you, ${PLAYER}!`,true,null);completeNeed('milk','Camila gave Luna a warm bottle of milk.');
    }else{
      if(state.stats.food>=98){toast('Luna’s food meter is already full.');say(`My tummy is full, ${PLAYER}.`);return;}
      state.stats.food=clamp(state.stats.food+36);state.stats.fun=clamp(state.stats.fun+2);animate('food',1800,['🥣','💛']);audio.effect('food');
      const name=kind==='puree'?'veggie purée':'banana oat mash';say(`Yummy ${name}! Thank you, ${PLAYER}!`,true,null);completeNeed('food',`Camila served Luna ${name}.`);
    }
  }
  function diaperAction() {
    if(diaperStep===0){diaperKind=state.needs.poop.due?'poop':'pee';diaperStep=1;animate('diaper',1200,['🧷']);say(`Let’s use a soft, clean diaper, ${PLAYER}.`,false);audio.effect('diaper');}
    else if(diaperStep===1){diaperStep=2;audio.effect('diaper');toast('Gentle wipe complete.');}
    else if(diaperStep===2){diaperStep=0;state.stats.diaper=100;state.stats.hygiene=clamp(state.stats.hygiene+5);state.stats.fun=clamp(state.stats.fun+3);animate('happy',1500,['✨','💛']);say(`Fresh and cozy! Thank you, ${PLAYER}!`,true,null);audio.effect('win');completeNeed(diaperKind,diaperKind==='poop'?'Camila completed a gentle messy-diaper change.':'Camila changed Luna’s wet diaper for a clean, dry one.');}
    renderPanel();renderAll();save();
  }
  function showerAction() {
    if(showerStep>=4)showerStep=0;
    showerStep++;audio.effect(showerStep===2?'diaper':'water');
    if(showerStep===1)say(`Warm water feels nice, ${PLAYER}.`,false);
    if(showerStep===2){say(`So many soft bubbles, ${PLAYER}!`);animate('happy',1200,['🫧']);}
    if(showerStep===3)say(`Let’s rinse every bubble, ${PLAYER}.`,false);
    if(showerStep===4){state.stats.hygiene=100;state.stats.fun=clamp(state.stats.fun+4);say(`I’m clean and cozy! Thank you, ${PLAYER}!`,true,null);audio.effect('win');animate('happy',1600,['✨','🫧']);completeNeed('shower','Camila finished Luna’s wet, soap, rinse and dry shower.');}
    renderPanel();renderAll();save();
  }
  function brush(zone) {
    if(!['left','right','top','bottom'].includes(zone)||brushZones.has(zone))return;
    brushZones.add(zone);state.stats.teeth=clamp(state.stats.teeth+5);audio.effect('brush');animate('teeth',900,['✨']);
    if(brushZones.size===4){state.stats.teeth=100;state.stats.fun=clamp(state.stats.fun+3);say(`My smile sparkles! Thank you, ${PLAYER}!`,true,null);audio.effect('win');completeNeed('teeth','Camila brushed all four areas of Luna’s little teeth.');setTimeout(()=>{brushZones=new Set();if(state.scene==='bathroom')renderPanel();},1200);}
    renderPanel();renderAll();save();
  }
  function toggleLights() {
    if(!state.lightsOff){state.lightsOff=true;state.sleeping=true;state.sleepStartedAt=now();state.stats.energy=clamp(state.stats.energy+20);audio.effect('sleep');say(`Good night, ${PLAYER}. I love you!`,true,null);completeNeed('sleep','Camila turned off the bedroom light and tucked Luna into sleep.');}
    else{state.lightsOff=false;state.sleeping=false;state.sleepStartedAt=0;state.stats.energy=clamp(state.stats.energy+12);addLog('Camila turned on the light and gently woke Luna.');say(`Good morning, ${PLAYER}! I’m ready to play!`,true,'coo');animate('happy',1300,['🌤️','💛']);save();}
    renderPanel();renderAll();
  }
  function cuddle() {state.stats.fun=clamp(state.stats.fun+8);state.stats.energy=clamp(state.stats.energy+2);recordCare('cuddle','Camila gave Luna a calm, gentle cuddle.');say(`I love you, ${PLAYER}!`);audio.effect('coo');animate('happy',1500,['💛','🌸']);save();renderAll();}

  function moveStar() {
    if(!starButton)return;starButton.style.left=`${8+Math.random()*72}%`;starButton.style.top=`${20+Math.random()*52}%`;
  }
  function startStars() {
    stopStars(false);playSession={startedAt:now(),endAt:now()+20000,score:0,credited:false};
    starButton=document.createElement('button');starButton.type='button';starButton.className='cd-star';starButton.dataset.action='catch-star';starButton.setAttribute('aria-label','Catch the golden star');starButton.textContent='⭐';stage.appendChild(starButton);moveStar();
    say(`Ready, ${PLAYER}? Catch the golden stars!`,true,'play');renderPanel();
  }
  function catchStar() {
    if(!playSession)return;playSession.score++;state.stats.fun=clamp(state.stats.fun+3);audio.effect('play');animate('play',650,['⭐']);
    if(!playSession.credited){playSession.credited=true;completeNeed('play','Camila played catch the stars with Luna.');}
    const score=$('cdPlayScore');if(score)score.textContent=`${playSession.score} ★ · ${Math.max(0,Math.ceil((playSession.endAt-now())/1000))}s`;moveStar();renderStats();save();
  }
  function stopStars(finished=true) {
    if(starButton)starButton.remove();starButton=null;
    if(playSession&&finished){const score=playSession.score;state.bestStars=Math.max(state.bestStars,score);state.stats.fun=clamp(state.stats.fun+Math.min(12,score));state.stats.energy=clamp(state.stats.energy-3);checkAchievements();toast(`Camila caught ${score} ${score===1?'star':'stars'}!`);say(`Wonderful playing, ${PLAYER}!`,true,'win');save();}
    playSession=null;if(state.scene==='playroom')renderPanel();
  }
  function littlePlay(kind) {
    if(kind==='rattle'){say(`Rattle, rattle! That’s fun, ${PLAYER}!`);animate('play',1400,['🪇','🎵']);audio.effect('play');completeNeed('play','Camila shook Luna’s rattle and made her smile.');}
    else{say(`Peekaboo! I see you, ${PLAYER}!`);animate('happy',1500,['🙈','💛']);audio.effect('play');completeNeed('play','Camila and Luna played a giggly game of peekaboo.');}
  }

  function activateNeed(key,time) {
    const n=state.needs[key];n.due=true;n.dueAt=time;n.lastFussAt=time;state.lastActivation=time;
    state.stats[NEED[key].stat]=Math.min(state.stats[NEED[key].stat],42);
    if(section.classList.contains('show')&&!state.sleeping){say(NEED[key].request,true,'fuss');animate('idle',1);}
    addLog(`Luna asked Camila for ${NEED[key].label.toLowerCase()} care.`);
  }
  function scheduler(time=now(),forced=null) {
    const elapsed=Math.max(0,time-(Number(state.lastTick)||time));const hours=elapsed/3600000;
    if(hours>0){
      const decay={milk:.65,food:.5,diaper:.18,fun:.28,hygiene:.16,teeth:.08};
      Object.entries(decay).forEach(([k,v])=>state.stats[k]=clamp(state.stats[k]-hours*v));
      state.stats.energy=clamp(state.stats.energy+(state.sleeping?hours*12:-hours*.22));state.lastTick=time;
    }
    rollDay(time);
    const ordered=NEED_KEYS.slice().sort((a,b)=>state.needs[a].nextAt-state.needs[b].nextAt);
    if(forced&&ordered.includes(forced)){ordered.splice(ordered.indexOf(forced),1);ordered.unshift(forced);}
    for(const key of ordered){
      const n=state.needs[key];
      if(n.nextAt<=time&&!n.due){
        const canAnnounce=key===forced||(!activeNeeds().length&&time-state.lastActivation>=45000);
        if(canAnnounce)activateNeed(key,time);
      }
    }
    const active=activeNeeds()[0];
    if(active&&section.classList.contains('show')&&!state.sleeping&&time-state.needs[active].lastFussAt>=90000){state.needs[active].lastFussAt=time;say(NEED[active].request,true,'fuss');}
    if(playSession&&time>=playSession.endAt)stopStars(true);
    if(actionUntil&&time>=actionUntil){actionName='idle';actionUntil=0;}
    if(toastUntil&&time>=toastUntil){$('cdToast').classList.remove('show');toastUntil=0;}
    if(time-lastSavedTick>=30000){save();lastSavedTick=time;}
  }

  section.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(event.isTrusted)audio.unlock();
    if(button.dataset.room){setScene(button.dataset.room);return;}
    if(button.dataset.feed){feed(button.dataset.feed);return;}
    if(button.dataset.zone){brush(button.dataset.zone);return;}
    const a=button.dataset.action;
    if(a==='diaper')diaperAction();else if(a==='shower')showerAction();else if(a==='lights')toggleLights();else if(a==='cuddle')cuddle();else if(a==='stars')startStars();else if(a==='catch-star')catchStar();else if(a==='rattle'||a==='peekaboo')littlePlay(a);
  });
  $('cdRequestAction').addEventListener('click',event=>{if(event.isTrusted)audio.unlock();const key=$('cdRequestAction').dataset.need;if(key)setScene(NEED[key].room);});
  $('cdSound').addEventListener('click',event=>{state.sound=!state.sound;if(state.sound&&event.isTrusted)audio.unlock();audio.sync();save();renderStats();if(state.sound){audio.effect('ui');say(`My gentle music and voice are back, ${PLAYER}!`);}});
  $('cdReset').addEventListener('click',()=>{
    if(!window.confirm('Start a new Luna care game? This clears Luna’s schedules, care log, streak and achievements on this device.'))return;
    resetGame();say(`A fresh carebook for us, ${PLAYER}!`);
  });

  // The app owns view routing. This tab is created before app.js wires all nav buttons.
  const nav=document.querySelector('nav');const gameTab=document.createElement('button');gameTab.type='button';gameTab.dataset.v='game';gameTab.setAttribute('aria-selected','false');gameTab.setAttribute('aria-label','Camila and Luna baby doll care');gameTab.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="5"/><path d="M6 21v-3a6 6 0 0 1 12 0v3M9 7h.01M15 7h.01M10 10q2 1.5 4 0M8 3l2 2M16 3l-2 2"/></svg><span>Baby</span>';
  if(nav){const before=nav.querySelector('[data-v="arena"]')||nav.querySelector('[data-v="walkie"]');nav.insertBefore(gameTab,before||null);const fit=()=>{nav.style.gridTemplateColumns=`repeat(${nav.querySelectorAll('button').length},minmax(0,1fr))`;};fit();new MutationObserver(fit).observe(nav,{childList:true});}
  gameTab.addEventListener('click',event=>{if(event.isTrusted)audio.unlock();section.scrollTop=0;if(!greeted){greeted=true;setTimeout(()=>say(`Hi, ${PLAYER}! I’m Luna, your baby doll. Let’s care and play together!`),80);}});

  function resetGame() {
    stopStars(false);testOffset=0;state=freshState(now());showerStep=0;diaperStep=0;brushZones=new Set();actionName='idle';actionUntil=0;greeted=false;
    try{localStorage.removeItem(KEY);}catch(_){}$('cdRoomArt').innerHTML=roomArt(state.scene);$('cdBubble').textContent=`Hi, ${PLAYER}! A fresh carebook is ready for us.`;renderPanel();renderAll();save();
  }
  $('cdRoomArt').innerHTML=roomArt(state.scene);renderPanel();scheduler(now());renderAll();
  setInterval(()=>{scheduler(now());const second=Math.floor(now()/1000);if(second!==lastRenderSecond){lastRenderSecond=second;renderStats();renderRequest();renderStage();if(playSession){const score=$('cdPlayScore');if(score)score.textContent=`${playSession.score} ★ · ${Math.max(0,Math.ceil((playSession.endAt-now())/1000))}s`;}}},1000);
  addEventListener('pagehide',save);
  setTimeout(()=>{if(location.hash==='#game')gameTab.click();},100);

  if(TEST){
    // Opt-in deterministic clock controls; never exposed during normal play.
    window.__dollTest={
      snapshot:()=>({state:copy(state),needs:copy(state.needs),timestamps:{now:now(),lastTick:state.lastTick,updatedAt:state.updatedAt,nextAt:Object.fromEntries(NEED_KEYS.map(k=>[k,state.needs[k].nextAt])),testOffset},audio:audio.snapshot(),activity:{showerStep,diaperStep,brushZones:[...brushZones],play:playSession?copy(playSession):null}}),
      trigger:key=>{if(!NEED_KEYS.includes(key))throw new Error(`Unknown need: ${key}`);state.needs[key].nextAt=now()-1;state.needs[key].due=false;state.needs[key].dueAt=0;state.needs[key].lastFussAt=0;scheduler(now(),key);renderAll();save();return copy(state.needs[key]);},
      step:seconds=>{const amount=Number(seconds);if(!Number.isFinite(amount)||amount<0)throw new Error('step(seconds) needs a non-negative number');testOffset+=Math.min(amount,1209600)*1000;scheduler(now());renderAll();if(state.scene==='playroom')renderPanel();return now();},
      reset:()=>{resetGame();return copy(state);}
    };
  }
})();
