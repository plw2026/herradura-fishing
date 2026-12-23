/* Camila's Kitty — original music-box score and activity sounds. */
(() => {
  'use strict';
  if (window.__kittyAudioV1) return;
  window.__kittyAudioV1 = true;
  const section = document.getElementById('v-game');
  const soundButton = document.getElementById('kittySound');
  if (!section || !soundButton) return;

  let ctx = null, master = null, musicBus = null, fxBus = null;
  let unlocked = false, timer = null, nextNote = 0, step = 0, activeVoices = 0;
  const melody = [523.25,659.25,783.99,659.25,587.33,698.46,880,698.46,523.25,659.25,783.99,1046.5,880,783.99,659.25,587.33];
  const bass = [130.81,130.81,146.83,146.83,174.61,174.61,196,196];

  function enabled() {
    try {
      const state = JSON.parse(localStorage.getItem('kike.camilaKitty.v1') || '{}');
      return state.sound !== false;
    } catch (_) { return true; }
  }
  function visible() { return section.classList.contains('show') && !document.hidden; }

  function init() {
    if (ctx) return true;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    try {
      ctx = new Audio();
      master = ctx.createGain(); master.gain.value = 0;
      musicBus = ctx.createGain(); musicBus.gain.value = .24;
      fxBus = ctx.createGain(); fxBus.gain.value = .55;
      musicBus.connect(master); fxBus.connect(master); master.connect(ctx.destination);
      return true;
    } catch (_) { ctx = null; return false; }
  }

  async function unlock() {
    if (!enabled() || !init()) return;
    try {
      await ctx.resume();
      unlocked = ctx.state === 'running';
      if (unlocked) sync();
    } catch (_) {}
  }

  function tone(freq, at, duration, volume, type = 'sine', destination = fxBus, slide = 0) {
    if (!ctx || !destination || activeVoices > 22) return;
    activeVoices++;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(Math.max(30, freq), at);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), at + duration);
    gain.gain.setValueAtTime(.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0002, volume), at + Math.min(.025, duration / 4));
    gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    osc.connect(gain); gain.connect(destination);
    osc.start(at); osc.stop(at + duration + .03);
    osc.onended = () => { activeVoices = Math.max(0, activeVoices - 1); osc.disconnect(); gain.disconnect(); };
  }

  function noise(at, duration, volume, highpass = 500) {
    if (!ctx || activeVoices > 22) return;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    filter.type = 'highpass'; filter.frequency.value = highpass;
    gain.gain.setValueAtTime(volume, at); gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    source.buffer = buffer; source.connect(filter); filter.connect(gain); gain.connect(fxBus);
    source.start(at); source.stop(at + duration + .02);
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
  }

  function chime(notes, spacing = .065, volume = .11, type = 'sine') {
    if (!unlocked || !enabled()) return;
    const now = ctx.currentTime + .008;
    notes.forEach((f, i) => tone(f, now + i * spacing, .22 + i * .025, volume, type));
  }
  function sfx(name) {
    if (!unlocked || !enabled()) return;
    const now = ctx.currentTime + .005;
    if (name === 'feed') { chime([392,523.25,659.25],.055,.1); tone(180,now,.08,.05,'triangle'); }
    else if (name === 'catch') chime([880,1174.66],.035,.08,'triangle');
    else if (name === 'play') chime([523.25,659.25,783.99,1046.5],.06,.1,'triangle');
    else if (name === 'soap') { noise(now,.16,.035,1400); chime([783.99,987.77],.09,.055); }
    else if (name === 'rinse') noise(now,.55,.045,900);
    else if (name === 'dry') { noise(now,.28,.025,1800); chime([659.25,880,1046.5],.08,.09); }
    else if (name === 'sleep') chime([659.25,523.25,392],.18,.065);
    else if (name === 'wake') chime([392,523.25,659.25,783.99],.1,.085);
    else if (name === 'gift') chime([523.25,659.25,783.99,1046.5,1318.5],.075,.11,'triangle');
    else if (name === 'dress') chime([698.46,880,1046.5],.055,.08,'triangle');
    else if (name === 'talk') tone(740,now,.07,.035,'sine',fxBus,120);
    else tone(520,now,.055,.035,'sine');
  }

  function schedule() {
    if (!ctx || !unlocked || !enabled() || !visible()) return;
    while (nextNote < ctx.currentTime + .7) {
      const note = melody[step % melody.length];
      if (note) {
        tone(note,nextNote,.72,.045,'sine',musicBus);
        tone(note * 2,nextNote,.34,.012,'triangle',musicBus);
      }
      if (step % 4 === 0) tone(bass[Math.floor(step / 4) % bass.length],nextNote,1.8,.025,'sine',musicBus);
      if (step % 8 === 6) tone(melody[(step + 3) % melody.length] / 2,nextNote + .23,.5,.018,'sine',musicBus);
      nextNote += .42;
      step++;
    }
  }
  function startMusic() {
    if (timer || !unlocked || !enabled() || !visible()) return;
    nextNote = ctx.currentTime + .08;
    schedule(); timer = setInterval(schedule,220);
  }
  function stopMusic() { clearInterval(timer); timer = null; }
  function sync() {
    if (!ctx || !master) return;
    const on = unlocked && enabled() && visible();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(on ? .72 : 0,ctx.currentTime,.06);
    if (on) startMusic(); else stopMusic();
    soundButton.title = enabled() ? 'Music, sounds and Mimi voice are on' : 'Music, sounds and Mimi voice are off';
  }

  section.addEventListener('pointerdown', () => { void unlock(); }, {capture:true,passive:true});
  section.addEventListener('click', event => {
    const b = event.target.closest('button');
    if (!b) return;
    void unlock();
    if (b === soundButton) { setTimeout(sync,30); return; }
    let sound = 'tap';
    if (b.classList.contains('kitty-toy')) sound = 'catch';
    else if (b.dataset.food) sound = 'feed';
    else if (b.dataset.action === 'start-play') sound = 'play';
    else if (b.dataset.action === 'soap') sound = 'soap';
    else if (b.dataset.action === 'rinse') sound = 'rinse';
    else if (b.dataset.action === 'dry') sound = 'dry';
    else if (b.dataset.action === 'sleep') sound = 'sleep';
    else if (b.dataset.action === 'wake') sound = 'wake';
    else if (b.dataset.action === 'talk') sound = 'talk';
    else if (/gift|reward|achievement/i.test(b.dataset.action || b.className)) sound = 'gift';
    else if (b.dataset.outfit || /crown|glasses|scarf|dress|outfit/i.test(b.dataset.action || b.className)) sound = 'dress';
    else if (b.closest('.kitty-plus')) sound = 'dress';
    setTimeout(() => sfx(sound),20);
  }, {capture:true});

  const gameTab = document.querySelector('nav [data-v="game"]');
  gameTab?.addEventListener('pointerdown', () => { void unlock(); }, {passive:true});
  gameTab?.addEventListener('click', () => setTimeout(() => { void unlock(); sync(); },80));
  new MutationObserver(sync).observe(section,{attributes:true,attributeFilter:['class']});
  new MutationObserver(() => setTimeout(sync,0)).observe(soundButton,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-label']});
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('pointerdown',event => { if (visible() && !unlocked && section.contains(event.target)) void unlock(); },{passive:true});
  addEventListener('pagehide',() => { stopMusic(); if (ctx) { try { ctx.close(); } catch (_) {} } });
  soundButton.title = 'Music, sounds and Mimi voice';
})();
