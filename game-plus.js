/* Camila's Kitty Plus — original wardrobe, daily rewards, and care milestones. */
(() => {
  'use strict';

  const GUARD = '__kikeCamilaKittyPlusV1';
  if (window[GUARD]) return;
  window[GUARD] = true;

  const KEY = 'kike.camilaKitty.plus.v1';
  const OUTFITS = ['classic', 'crown', 'glasses', 'scarf', 'dress'];
  const LABELS = {
    classic: 'Classic bow',
    crown: 'Star crown',
    glasses: 'Heart glasses',
    scarf: 'Velvet scarf',
    dress: 'Party dress'
  };
  const ACHIEVEMENTS = [
    { id: 'feeds', title: 'First feast', hint: 'Feed Mimi 1 meal', target: 1, reward: 2 },
    { id: 'baths', title: 'Bubble expert', hint: 'Finish 2 bubble baths', target: 2, reward: 3 },
    { id: 'toys', title: 'Toy champion', hint: 'Catch 10 moving toys', target: 10, reward: 4 },
    { id: 'sleeps', title: 'Sweet dreams', hint: 'Put Mimi to sleep', target: 1, reward: 2 }
  ];

  const icons = {
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.8 2.8 5.7 6.3.9-4.5 4.4 1 6.2-5.6-3-5.6 3 1-6.2-4.5-4.4 6.3-.9Z"/></svg>',
    gift: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h16v11H4zM3 6h18v4H3zM12 6v15M12 6H8.5A2.5 2.5 0 1 1 11 3.5ZM12 6h3.5A2.5 2.5 0 1 0 13 3.5Z"/></svg>',
    hanger: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5a2 2 0 1 1 2 2v2M3 18l9-8 9 8a1.4 1.4 0 0 1-1 2.4H4A1.4 1.4 0 0 1 3 18Z"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 5-7 7 7 7M3 12h18"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>'
  };

  const thumbs = {
    classic: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M30 27C11 8 5 35 26 38ZM34 27C53 8 59 35 38 38Z" fill="#f48fb1" stroke="#9d608b" stroke-width="2"/><circle cx="32" cy="32" r="8" fill="#ffc0d3" stroke="#9d608b" stroke-width="2"/></svg>',
    crown: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="m9 47-4-31 17 13L32 8l11 21 16-13-5 31Z" fill="#ffd66b" stroke="#9a6a51" stroke-width="2.5" stroke-linejoin="round"/><path d="M10 48h44v8H10z" fill="#f2ae62" stroke="#9a6a51" stroke-width="2.5"/><circle cx="32" cy="39" r="4" fill="#ed8fb6"/></svg>',
    glasses: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M29 29C20 13 3 22 8 36c4 12 16 16 23 5 4-6 4-9-2-12ZM35 29c9-16 26-7 21 7-4 12-16 16-23 5-4-6-4-9 2-12Z" fill="#f6a7c4" fill-opacity=".55" stroke="#8c659d" stroke-width="3"/><path d="M29 31h6" stroke="#8c659d" stroke-width="3"/></svg>',
    scarf: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M12 17q20 15 40 0l-3 18q-17 12-34 0Z" fill="#9b83df" stroke="#654e91" stroke-width="2.5"/><path d="m38 38 13 4-5 17-13-5Z" fill="#bd9ceb" stroke="#654e91" stroke-width="2.5"/><path d="m42 48 7 2M40 53l7 2" stroke="#eadffa" stroke-width="2"/></svg>',
    dress: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M23 8h18l3 15 12 32H8l12-32Z" fill="#ef94bd" stroke="#8f5d8f" stroke-width="2.5" stroke-linejoin="round"/><path d="M18 27h28M15 43h34" stroke="#ffd9e9" stroke-width="3"/><circle cx="32" cy="17" r="4" fill="#fff0f6"/></svg>'
  };

  const artwork = {
    classic: '',
    crown: '<svg class="ckp-outfit-svg" viewBox="0 0 260 270" aria-hidden="true"><g transform="translate(84 13)"><path d="m4 48-4-36 25 17L42 2l18 27 25-17-5 36Z" fill="#ffd56a" stroke="#a87357" stroke-width="3" stroke-linejoin="round"/><path d="M5 48h75v13H5z" rx="5" fill="#efad64" stroke="#a87357" stroke-width="3"/><circle cx="42" cy="42" r="6" fill="#ed8fb6"/><circle cx="18" cy="42" r="4" fill="#a993e9"/><circle cx="66" cy="42" r="4" fill="#a993e9"/></g></svg>',
    glasses: '<svg class="ckp-outfit-svg" viewBox="0 0 260 270" aria-hidden="true"><g stroke="#835b91" stroke-width="5" stroke-linejoin="round"><path d="M123 103c-15-28-49-20-50 5-1 27 31 42 47 20 8-11 10-18 3-25ZM137 103c15-28 49-20 50 5 1 27-31 42-47 20-8-11-10-18-3-25Z" fill="#f5a2c3" fill-opacity=".38"/><path d="M123 106q7-5 14 0M73 101l-20-7M187 101l20-7" fill="none" stroke-linecap="round"/></g><path d="m92 113 5 7M155 112l5 7" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/></svg>',
    scarf: '<svg class="ckp-outfit-svg" viewBox="0 0 260 270" aria-hidden="true"><path d="M75 157q55 32 110 0l-5 32q-50 28-100 0Z" fill="#9b83df" stroke="#674e91" stroke-width="3"/><path d="m144 185 32 7-10 55-34-10Z" fill="#b99be8" stroke="#674e91" stroke-width="3" stroke-linejoin="round"/><path d="m145 219 23 6M141 230l23 6" stroke="#eee5ff" stroke-width="4" stroke-linecap="round"/><circle cx="130" cy="181" r="8" fill="#e4d7ff"/></svg>',
    dress: '<svg class="ckp-outfit-svg" viewBox="0 0 260 270" aria-hidden="true"><path d="M88 167q42 20 84 0l8 27 23 48q-73 28-146 0l23-48Z" fill="#ed91ba" stroke="#955e8d" stroke-width="3" stroke-linejoin="round"/><path d="M79 195q51 20 102 0M67 229q63 23 126 0" fill="none" stroke="#ffd8e8" stroke-width="5" stroke-linecap="round"/><path d="M91 171q39 28 78 0" fill="none" stroke="#fff0f7" stroke-width="5"/><circle cx="130" cy="181" r="6" fill="#fff1f7"/><g fill="#fff0f7"><circle cx="101" cy="214" r="4"/><circle cx="132" cy="223" r="4"/><circle cx="163" cy="211" r="4"/></g></svg>'
  };

  function number(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : 0;
  }

  function freshState() {
    return {
      stars: 0,
      outfit: 'classic',
      lastGift: '',
      counts: { feeds: 0, baths: 0, toys: 0, sleeps: 0 },
      unlocked: {}
    };
  }

  function loadState() {
    const clean = freshState();
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!saved || typeof saved !== 'object') return clean;
      clean.stars = Math.min(999999, number(saved.stars));
      clean.outfit = OUTFITS.includes(saved.outfit) ? saved.outfit : 'classic';
      clean.lastGift = typeof saved.lastGift === 'string' ? saved.lastGift.slice(0, 10) : '';
      for (const item of ACHIEVEMENTS) {
        clean.counts[item.id] = Math.min(999999, number(saved.counts && saved.counts[item.id]));
        clean.unlocked[item.id] = Boolean(saved.unlocked && saved.unlocked[item.id]);
      }
    } catch (_) {}
    return clean;
  }

  function localDay(date = new Date()) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  let observer;
  let initialized = false;

  function init() {
    if (initialized) return true;
    const section = document.getElementById('v-game');
    if (!section || section.dataset.ckpPlusReady === 'true') return Boolean(section);
    const stage = section.querySelector('#kittyStage');
    const panel = section.querySelector('#kittyPanel');
    const pet = section.querySelector('#kittyPet');
    const rooms = section.querySelector('.kitty-scenes');
    const bubble = section.querySelector('#kittyBubble');
    if (!stage || !panel || !pet || !rooms) return false;

    initialized = true;
    section.dataset.ckpPlusReady = 'true';
    let state = loadState();
    let dressing = false;
    let toastTimer = null;
    let midnightTimer = null;

    const style = document.createElement('style');
    style.textContent = `
#v-game .ckp-room{display:inline-flex;align-items:center;gap:5px}
#v-game .ckp-room svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#v-game .ckp-outfit{position:absolute;inset:0;z-index:3;pointer-events:none}
#v-game .ckp-outfit-svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 3px 2px #5b3f6225)}
#v-game .ckp-outfit.ckp-twinkle{animation:ckpTwinkle .55s ease}
#kittyStage[data-scene=dressup]{background:radial-gradient(circle at 22% 18%,#fff9 0 3px,transparent 4px),radial-gradient(circle at 82% 29%,#fff9 0 2px,transparent 3px),linear-gradient(145deg,#f5e5ff 0%,#ffe4ed 56%,#e5ddf8 56%,#d4c3e7 100%)}
#kittyStage[data-scene=dressup] .kitty-window{background:linear-gradient(#c7b7ee,#f9e5f2);box-shadow:0 0 28px #fff9}
#kittyStage[data-scene=dressup] .kitty-rug{background:linear-gradient(90deg,#fff6,#f7d5e888,#fff6);box-shadow:0 0 25px #fff7}
#v-game .ckp-is-dressup{border:1px solid #fff;background:linear-gradient(135deg,#ffffffed,#f8eff5e8);box-shadow:0 14px 35px #74538418,inset 0 1px 0 #fff;backdrop-filter:blur(16px)}
#v-game .ckp-looks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin:12px 0}
#v-game .ckp-look{position:relative;display:flex;min-width:0;min-height:104px;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:8px 5px;border:1px solid #e5d7e8;border-radius:17px;background:#ffffffb8;box-shadow:0 3px 10px #6d4b7908;transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease}
#v-game .ckp-look:hover{transform:translateY(-2px);border-color:#b89ad7;box-shadow:0 7px 18px #79589218}
#v-game .ckp-look[aria-pressed=true]{border-color:#9b76c1;background:linear-gradient(145deg,#fff,#f2e8fa);box-shadow:0 0 0 2px #bda2d83b,0 8px 20px #79589218}
#v-game .ckp-look-art{display:block;width:51px;height:51px}
#v-game .ckp-look-art svg{display:block;width:100%;height:100%}
#v-game .ckp-look-name{font-size:12px;font-weight:800;line-height:1.2}
#v-game .ckp-look-check{position:absolute;right:7px;top:7px;display:none;width:19px;height:19px;padding:3px;border-radius:50%;background:#8262ad;color:#fff}
#v-game .ckp-look[aria-pressed=true] .ckp-look-check{display:block}
#v-game .ckp-look-check svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
#v-game .ckp-dress-actions{display:flex;justify-content:flex-end;margin-top:10px}
#v-game .ckp-back{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:8px 15px;border-radius:99px;background:#fff;border-color:#d9c6e2;font-size:12px;font-weight:800}
#v-game .ckp-back svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#v-game .ckp-dock{position:relative;margin-top:10px;border:1px solid #ffffffe8;border-radius:21px;background:linear-gradient(120deg,#ffffffdc,#fbf3ffcc);box-shadow:0 10px 30px #674f7712,inset 0 1px 0 #fff;backdrop-filter:blur(16px);overflow:hidden}
#v-game .ckp-rewards{display:flex;align-items:center;gap:11px;padding:12px 13px}
#v-game .ckp-star-badge{display:flex;align-items:center;gap:7px;min-width:90px;padding:7px 11px;border:1px solid #f2dfb2;border-radius:15px;background:linear-gradient(135deg,#fff9e9,#fff);box-shadow:0 4px 12px #b78b3210}
#v-game .ckp-star-badge>svg{width:25px;height:25px;fill:#f5bd4d;stroke:#b77d32;stroke-width:1.2;stroke-linejoin:round;filter:drop-shadow(0 2px 3px #e8b74e55)}
#v-game .ckp-star-number{display:block;font-size:19px;line-height:1;color:#6d4c68}
#v-game .ckp-star-word{display:block;margin-top:2px;font-size:10px;font-weight:750;color:#92778d}
#v-game .ckp-gift-copy{flex:1;min-width:120px}
#v-game .ckp-gift-copy strong{display:block;font-size:13px;color:#654d71}
#v-game .ckp-gift-copy small{display:block;margin-top:3px;font-size:10px;line-height:1.35;color:#8d7a91}
#v-game .ckp-gift{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:42px;padding:7px 12px;border:0;border-radius:14px;background:linear-gradient(135deg,#9876c4,#dc8eb3);box-shadow:0 6px 15px #a575ac30;color:#fff;font-size:11px;font-weight:800;white-space:nowrap;transition:transform .2s ease,box-shadow .2s ease}
#v-game .ckp-gift,#v-game .ckp-gift *{color:#fff}
#v-game .ckp-gift:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 9px 20px #a575ac45}
#v-game .ckp-gift:disabled{cursor:default;opacity:.62;background:linear-gradient(135deg,#a99aaf,#b8a5b2);box-shadow:none}
#v-game .ckp-gift svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#v-game .ckp-journey{border-top:1px solid #e9ddea}
#v-game .ckp-journey summary{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;cursor:pointer;list-style:none;font-size:12px;font-weight:800;color:#6f557a;user-select:none}
#v-game .ckp-journey summary::-webkit-details-marker{display:none}
#v-game .ckp-journey summary:after{content:'+';display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#eee4f3;color:#80628e;font-size:16px;font-weight:500}
#v-game .ckp-journey[open] summary:after{content:'−'}
#v-game .ckp-journey-count{margin-left:auto;padding:3px 8px;border-radius:99px;background:#f0e7f5;color:#80628e;font-size:10px}
#v-game .ckp-achievements{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:0 12px 12px}
#v-game .ckp-achievement{padding:9px 10px;border:1px solid #eadfec;border-radius:13px;background:#ffffffa6}
#v-game .ckp-achievement-top{display:flex;justify-content:space-between;gap:7px;font-size:11px;font-weight:800;color:#68526f}
#v-game .ckp-achievement small{display:block;margin-top:5px;font-size:9px;line-height:1.35;color:#907e94}
#v-game .ckp-progress{height:5px;margin-top:7px;border-radius:99px;background:#ebe2ed;overflow:hidden}
#v-game .ckp-progress i{display:block;width:0;height:100%;border-radius:inherit;background:linear-gradient(90deg,#bf9bdf,#ed9cba);transition:width .45s ease}
#v-game .ckp-achievement.ckp-complete{border-color:#e5d39e;background:linear-gradient(135deg,#fffdf4,#fff)}
#v-game .ckp-achievement.ckp-complete .ckp-progress i{background:linear-gradient(90deg,#f2c45f,#e9a768)}
#v-game .ckp-achievement.ckp-complete .ckp-progress-label{color:#9c7237}
#v-game .ckp-toast{position:absolute;z-index:30;left:50%;bottom:12px;width:max-content;max-width:calc(100% - 24px);padding:9px 14px;border:1px solid #fff;border-radius:99px;background:#665079ed;box-shadow:0 8px 25px #503b6230;color:#fff;font-size:11px;font-weight:800;text-align:center;pointer-events:none;opacity:0;transform:translate(-50%,10px);transition:opacity .25s ease,transform .25s ease}
#v-game .ckp-toast,#v-game .ckp-toast *{color:#fff}
#v-game .ckp-toast.ckp-show{opacity:1;transform:translate(-50%,0)}
#v-game .ckp-dock.ckp-celebrate{animation:ckpGlow .8s ease}
#v-game .ckp-room:focus-visible,#v-game .ckp-look:focus-visible,#v-game .ckp-back:focus-visible,#v-game .ckp-gift:focus-visible{outline:3px solid #8564b3;outline-offset:3px}
@keyframes ckpTwinkle{0%,100%{opacity:1;transform:scale(1)}45%{opacity:.45;transform:scale(.96)}70%{opacity:1;transform:scale(1.025)}}
@keyframes ckpGlow{50%{box-shadow:0 0 0 5px #f3cf7430,0 12px 38px #b68ac22b}}
@media(max-width:520px){#v-game .ckp-rewards{flex-wrap:wrap;gap:9px}#v-game .ckp-gift-copy{min-width:140px}#v-game .ckp-gift{margin-left:auto}#v-game .ckp-achievements{grid-template-columns:1fr}#v-game .ckp-looks{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}#v-game .ckp-look{min-height:96px}#v-game .ckp-dress-actions{justify-content:stretch}#v-game .ckp-back{width:100%}}
@media(max-width:350px){#v-game .ckp-gift-copy{flex-basis:100%;order:3}#v-game .ckp-star-badge{min-width:82px}#v-game .ckp-rewards{padding:10px}}
@media(prefers-reduced-motion:reduce){#v-game .ckp-outfit,#v-game .ckp-dock,#v-game .ckp-look,#v-game .ckp-gift,#v-game .ckp-toast,#v-game .ckp-progress i{animation:none!important;transition:none!important}#v-game .ckp-look:hover,#v-game .ckp-gift:hover:not(:disabled){transform:none}}
`;
    section.appendChild(style);

    const dressButton = document.createElement('button');
    dressButton.type = 'button';
    dressButton.className = 'ckp-room';
    dressButton.dataset.room = 'dressup';
    dressButton.setAttribute('aria-pressed', 'false');
    dressButton.innerHTML = `${icons.hanger}<span>Dress up</span>`;
    rooms.appendChild(dressButton);

    const overlay = document.createElement('div');
    overlay.className = 'ckp-outfit';
    overlay.setAttribute('aria-hidden', 'true');
    pet.appendChild(overlay);

    const dock = document.createElement('section');
    dock.className = 'ckp-dock';
    dock.setAttribute('aria-label', "Camila's star rewards and care progress");
    dock.innerHTML = `
      <div class="ckp-rewards">
        <div class="ckp-star-badge" aria-label="Camila's saved stars">${icons.star}<div><strong class="ckp-star-number" data-ckp-stars>0</strong><span class="ckp-star-word">stars saved</span></div></div>
        <div class="ckp-gift-copy"><strong>A daily gift for Camila</strong><small data-ckp-gift-note>Five stars, once each local day.</small></div>
        <button type="button" class="ckp-gift" data-ckp-gift>${icons.gift}<span data-ckp-gift-label>Claim +5</span></button>
      </div>
      <details class="ckp-journey">
        <summary><span>Camila's care journey</span><span class="ckp-journey-count" data-ckp-journey-count>0 / 4</span></summary>
        <div class="ckp-achievements">
          ${ACHIEVEMENTS.map(item => `<div class="ckp-achievement" data-ckp-achievement="${item.id}"><div class="ckp-achievement-top"><span>${item.title}</span><span class="ckp-progress-label" data-ckp-progress-label>0/${item.target}</span></div><div class="ckp-progress" data-ckp-progress role="progressbar" aria-label="${item.title}" aria-valuemin="0" aria-valuemax="${item.target}" aria-valuenow="0"><i></i></div><small data-ckp-hint>${item.hint} · +${item.reward} stars</small></div>`).join('')}
        </div>
      </details>
      <div class="ckp-toast" data-ckp-toast role="status" aria-live="polite" aria-atomic="true"></div>`;
    panel.insertAdjacentElement('afterend', dock);

    const giftButton = dock.querySelector('[data-ckp-gift]');
    const giftLabel = dock.querySelector('[data-ckp-gift-label]');
    const giftNote = dock.querySelector('[data-ckp-gift-note]');
    const toast = dock.querySelector('[data-ckp-toast]');

    function save() {
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {}
    }

    function announce(message) {
      clearTimeout(toastTimer);
      toast.textContent = message;
      toast.classList.add('ckp-show');
      toastTimer = setTimeout(() => toast.classList.remove('ckp-show'), 2800);
    }

    function renderOutfit(animate = false) {
      overlay.innerHTML = artwork[state.outfit] || '';
      pet.setAttribute('data-ckp-outfit', state.outfit);
      if (animate) {
        overlay.classList.remove('ckp-twinkle');
        void overlay.offsetWidth;
        overlay.classList.add('ckp-twinkle');
        setTimeout(() => overlay.classList.remove('ckp-twinkle'), 600);
      }
      panel.querySelectorAll('[data-ckp-outfit]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.ckpOutfit === state.outfit));
      });
    }

    function renderRewards() {
      dock.querySelector('[data-ckp-stars]').textContent = String(state.stars);
      const claimed = state.lastGift === localDay();
      giftButton.disabled = claimed;
      giftButton.setAttribute('aria-label', claimed ? "Camila's daily gift is claimed" : "Claim Camila's daily gift of five stars");
      giftLabel.textContent = claimed ? 'Gift claimed' : 'Claim +5';
      giftNote.textContent = claimed ? 'Another gift arrives tomorrow.' : 'Five stars, once each local day.';
    }

    function renderJourney() {
      let complete = 0;
      for (const item of ACHIEVEMENTS) {
        const card = dock.querySelector(`[data-ckp-achievement="${item.id}"]`);
        const value = Math.min(item.target, state.counts[item.id] || 0);
        const unlocked = Boolean(state.unlocked[item.id]);
        if (unlocked) complete++;
        card.classList.toggle('ckp-complete', unlocked);
        card.querySelector('[data-ckp-progress-label]').textContent = unlocked ? 'Complete' : `${value}/${item.target}`;
        card.querySelector('[data-ckp-hint]').textContent = unlocked ? `${item.reward} stars earned · Milestone complete` : `${item.hint} · +${item.reward} stars`;
        const progress = card.querySelector('[data-ckp-progress]');
        progress.setAttribute('aria-valuenow', String(value));
        progress.querySelector('i').style.width = `${(value / item.target) * 100}%`;
      }
      dock.querySelector('[data-ckp-journey-count]').textContent = `${complete} / ${ACHIEVEMENTS.length}`;
    }

    function celebrate() {
      dock.classList.remove('ckp-celebrate');
      void dock.offsetWidth;
      dock.classList.add('ckp-celebrate');
      setTimeout(() => dock.classList.remove('ckp-celebrate'), 850);
    }

    function record(kind) {
      if (!Object.prototype.hasOwnProperty.call(state.counts, kind)) return;
      state.counts[kind] = Math.min(999999, state.counts[kind] + 1);
      let unlockedTitle = '';
      let earned = 0;
      for (const item of ACHIEVEMENTS) {
        if (state.counts[item.id] >= item.target && !state.unlocked[item.id]) {
          state.unlocked[item.id] = true;
          state.stars = Math.min(999999, state.stars + item.reward);
          unlockedTitle = item.title;
          earned = item.reward;
        }
      }
      save();
      renderJourney();
      renderRewards();
      if (unlockedTitle) {
        announce(`Milestone: ${unlockedTitle} · +${earned} stars`);
        celebrate();
      }
    }

    function renderDressPanel() {
      panel.classList.add('ckp-is-dressup');
      panel.innerHTML = `
        <h3>Camila's dressing room</h3>
        <p>Pick an original look for Mimi. The outfit stays on in every room and saves on this device.</p>
        <div class="ckp-looks" role="group" aria-label="Choose an outfit for Mimi">
          ${OUTFITS.map(id => `<button type="button" class="ckp-look" data-ckp-outfit="${id}" aria-pressed="${id === state.outfit}"><span class="ckp-look-check">${icons.check}</span><span class="ckp-look-art">${thumbs[id]}</span><span class="ckp-look-name">${LABELS[id]}</span></button>`).join('')}
        </div>
        <div class="ckp-dress-actions"><button type="button" class="ckp-back" data-ckp-back>${icons.back}<span>Back to Home</span></button></div>`;
    }

    function openDressup() {
      dressing = false;
      panel.classList.remove('ckp-is-dressup');
      const home = rooms.querySelector('[data-room="home"]');
      if (home) home.click();
      dressing = true;
      stage.dataset.scene = 'dressup';
      rooms.querySelectorAll('[data-room]').forEach(button => {
        button.setAttribute('aria-pressed', String(button === dressButton));
      });
      renderDressPanel();
      renderOutfit();
      if (bubble) bubble.textContent = 'A special look for Mimi, chosen by Camila!';
    }

    function backHome() {
      dressing = false;
      panel.classList.remove('ckp-is-dressup');
      const home = rooms.querySelector('[data-room="home"]');
      if (home) home.click();
    }

    function claimGift() {
      const today = localDay();
      if (state.lastGift === today) return;
      state.lastGift = today;
      state.stars = Math.min(999999, state.stars + 5);
      save();
      renderRewards();
      announce('Five gift stars saved for Camila!');
      celebrate();
    }

    section.addEventListener('click', event => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const button = target.closest('button');
      if (!button || !section.contains(button)) return;

      if (button.dataset.room === 'dressup') {
        event.preventDefault();
        event.stopImmediatePropagation();
        openDressup();
        return;
      }
      if (button.hasAttribute('data-ckp-back')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        backHome();
        return;
      }
      if (button.hasAttribute('data-ckp-outfit')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        const outfit = button.dataset.ckpOutfit;
        if (!OUTFITS.includes(outfit)) return;
        state.outfit = outfit;
        save();
        renderOutfit(true);
        if (bubble) bubble.textContent = `${LABELS[outfit]} — lovely choice, Camila!`;
        return;
      }
      if (button.hasAttribute('data-ckp-gift')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        claimGift();
        return;
      }

      if (button.dataset.room && dressing) {
        dressing = false;
        panel.classList.remove('ckp-is-dressup');
      }

      if (button.dataset.food) record('feeds');
      else if (button.dataset.action === 'dry') record('baths');
      else if (button.dataset.action === 'sleep') record('sleeps');
      else if (button.classList.contains('kitty-toy')) record('toys');
    }, true);

    function scheduleNextDay() {
      clearTimeout(midnightTimer);
      const next = new Date();
      next.setHours(24, 0, 0, 100);
      midnightTimer = setTimeout(() => {
        renderRewards();
        scheduleNextDay();
      }, Math.max(1000, next.getTime() - Date.now()));
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) renderRewards();
    });

    renderOutfit();
    renderRewards();
    renderJourney();
    save();
    scheduleNextDay();
    return true;
  }

  function start() {
    if (init() && observer) {
      observer.disconnect();
      observer = null;
    }
  }

  if (!init()) {
    observer = new MutationObserver(start);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', start, { once: true });
    setTimeout(() => {
      if (observer) observer.disconnect();
    }, 15000);
  }
})();
