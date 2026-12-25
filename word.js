/* Kike World — the Word: verses about Jesus with a question for the kids. Used by the app's screensaver and by palabra.html (the page that opens from the lock screen). */
(() => {
  'use strict';
  if (window.KWWord) return; const $ = id => document.getElementById(id), es = () => (document.documentElement.lang || 'es').startsWith('es'), L = () => es() ? 0 : 1, t = (e, s) => es() ? s : e, esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KEY = 'kw.word.v1', st = { on: true, know: {}, last: [] }; try { Object.assign(st, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (_) {} const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (_) {} };
  const I = { x: '<path d="M6 6l12 12M18 6L6 18"/>', say: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', ok: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', next: '<path d="M9 5.500l6.500 6.500L9 18.500"/>' }, ic = n => '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[n] + '</svg>';
  let data = null; const load = () => data ||= fetch('palabra.json?v=1').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => d.items).catch(e => { data = null; throw e; });
  /* the ones not known yet come first, and nothing repeats soon */
  function pick(all) { const fresh = all.filter(i => !st.last.includes(i.id)), poor = fresh.filter(i => !st.know[i.id]), l = poor.length && Math.random() < .8 ? poor : fresh.length ? fresh : all, i = l[Math.floor(Math.random() * l.length)]; st.last = [i.id, ...st.last.filter(x => x !== i.id)].slice(0, 25); keep(); return i; }
  const hush = () => { try { speechSynthesis.cancel(); } catch (_) {} };
  function say(s) { try { hush(); const u = new SpeechSynthesisUtterance(s), want = es() ? ['es-mx', 'es-us', 'es-419', 'es-cr', 'es'] : ['en-us', 'en']; u.lang = es() ? 'es-MX' : 'en-US'; const v = speechSynthesis.getVoices(); for (const w of want) { const f = v.find(x => x.lang.toLowerCase().replace('_', '-').startsWith(w)); if (f) { u.voice = f; break; } } u.rate = .92; speechSynthesis.speak(u); } catch (_) {} }

  /* one verse, one question, and the answer right there */
  function quiz(box, item, all, close, closeName) {
    const order = [0, 1, 2]; for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } const l = L(), n = Object.keys(st.know).length; let done = false;
    box.innerHTML = '<div class="wdIn"><p class="wdV">' + esc(item.v[l]) + '</p><p class="wdR">' + esc(item.r[l]) + '<button data-w="say">' + ic('say') + '<span>' + t('Listen', 'Escuchar') + '</span></button></p><h2>' + esc(item.q[l]) + '</h2><div class="wdA">' + order.map(i => '<button data-a="' + i + '"><span>' + esc(item.a[l][i]) + '</span></button>').join('') + '</div><div class="wdE" role="status"></div><div class="wdB"><button data-w="next" class="go">' + t('Another question', 'Otra pregunta') + '</button><button data-w="x">' + esc(closeName) + '</button></div></div>'; box.scrollTop = 0;
    box.onclick = e => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; if (b.dataset.w === 'say') say(item.v[l] + ' ' + item.r[l].replace(':', t(', verse ', ', versículo ')) + '. ' + item.q[l] + (done ? ' ' + item.a[l][0] + '. ' + item.w[l] : ' ' + order.map(i => item.a[l][i]).join('. '))); else if (b.dataset.w === 'next') { hush(); quiz(box, pick(all), all, close, closeName); box.querySelector('h2').tabIndex = -1; } else if (b.dataset.w === 'x') { hush(); close(); }
      else if (b.dataset.a && !done) { done = true; const right = b.dataset.a === '0'; if (right) { st.know[item.id] = (st.know[item.id] || 0) + 1; keep(); } box.querySelectorAll('.wdA button').forEach(x => { x.disabled = true; if (x.dataset.a === '0') { x.classList.add('yes'); x.insertAdjacentHTML('beforeend', ic('ok')); } else x.classList.add(x === b ? 'no' : 'off'); }); const k = Object.keys(st.know).length; box.querySelector('.wdE').innerHTML = '<b>' + (right ? t('That’s right!', '¡Muy bien!') : t('Almost. It is: ', 'Casi. Es: ') + esc(item.a[l][0])) + '</b><p>' + esc(item.w[l]) + '</p>' + (k ? '<small>' + t('You know ' + k + ' of ' + all.length, 'Ya sabes ' + k + ' de ' + all.length) + '</small>' : ''); box.querySelector('.wdE').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } };
  }

  /* ---------- the page that opens from the lock screen: just the verse and its question ---------- */
  if (document.body.dataset.word) { const q = new URLSearchParams(location.search); let lang = q.get('l') || ''; try { lang ||= localStorage.getItem('ff.lang') || ''; } catch (_) {} document.documentElement.lang = lang === 'en' || !lang && !/^es/i.test(navigator.language) ? 'en' : 'es'; const box = $('wdPage'), home = () => { location.href = './'; }; const go = () => load().then(all => quiz(box, all.find(i => i.id === q.get('id')) || pick(all), all, home, t('Open Kike World', 'Abrir Kike World'))).catch(() => { box.innerHTML = '<div class="wdIn"><h2>' + t('It could not be loaded', 'No se pudo cargar') + '</h2><p class="wdR">' + t('Check the internet and try again.', 'Revisa el internet y prueba otra vez.') + '</p><div class="wdB"><button class="go">' + t('Try again', 'Probar otra vez') + '</button></div></div>'; box.querySelector('button').onclick = go; }); void go(); window.KWWord = { load }; return; }

  /* ---------- screensaver ---------- */
  const R = document.createElement('div'); R.id = 'kwRest'; R.hidden = true; R.setAttribute('role', 'dialog'); R.setAttribute('aria-label', 'Kike World'); R.innerHTML = '<canvas aria-hidden="true"></canvas><div class="rsT"><b></b><span></span></div><button class="rsP" hidden></button><p class="rsH"></p><div class="wdBox" hidden></div>'; document.body.append(R);
  const cv = R.querySelector('canvas'), pop = R.querySelector('.rsP'), box = R.querySelector('.wdBox'), clk = R.querySelector('.rsT'), hint = R.querySelector('.rsH'); let all = null, item = null, tm = 0, tick = 0, lock = null, unlock = 0, from = null, opened = 0;
  const clock = () => { const d = new Date(), loc = es() ? 'es-CR' : 'en-US'; clk.firstChild.textContent = d.toLocaleTimeString(loc, { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s*[ap]\.?\s*m\.?/i, ''); const s = d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' }); clk.lastChild.textContent = s[0].toUpperCase() + s.slice(1); };
  // Prefer the water below the hull or the open left edge of the bay.
  // Use the actual card and clock sizes, including longer translations.
  function placeReading() {
    if (R.hidden || pop.hidden) return;
    const W=R.clientWidth,H=R.clientHeight,w=pop.offsetWidth,h=pop.offsetHeight;
    const wide=W>=H && H<=620;
    const left=wide?Math.ceil(W*.42):12, right=Math.max(12,W-w-12);
    const top=wide?12:clk.offsetTop+clk.offsetHeight+16;
    const bottom=H-h-(wide?18:56);
    const keel=Math.ceil(H*.585),open=Math.floor(W*.39)-w-12;
    const between=(lo,hi)=>Math.round(lo+Math.random()*Math.max(0,hi-lo));
    const side=open>=left && bottom>=top && (bottom<keel || Math.random()<.45);
    const x=between(Math.min(left,right),side?open:right);
    let y;
    if(side) y=between(top,Math.min(bottom,Math.round(H*.6)));
    else if(bottom>=keel) y=between(Math.max(keel,top),bottom);
    else if(wide && top+h<H*.3) y=between(top,H*.3-h);
    else y=Math.min(Math.max(top,bottom),Math.max(8,H-h-12));
    pop.style.left=x+'px';pop.style.top=y+'px';
  }
  addEventListener('resize',placeReading);
  function show() { // a verse or a question comes up somewhere new every time
    clearTimeout(tm); if (R.hidden || !box.hidden) return; item = pick(all); const l = L(), ask = Math.random() < .62; pop.hidden = false; pop.classList.remove('in'); pop.innerHTML = ask ? '<b>' + esc(item.q[l]) + '</b><span>' + t('Tap to answer', 'Toca para responder') + '</span>' : '<b class="v">' + esc(item.v[l]) + '</b><span>' + esc(item.r[l]) + '</span>';
    placeReading(); void pop.offsetWidth; pop.classList.add('in');
    tm = setTimeout(() => { pop.classList.remove('in'); tm = setTimeout(show, 2500 + Math.random() * 9000); }, 15000 + Math.random() * 6000);
  }
  const awake = async on => { try { if (!on) { const w = lock; lock = null; await w?.release(); } else if (!lock || lock.released) { const w = await navigator.wakeLock?.request('screen'); if (R.hidden) w?.release(); else lock = w; } } catch (_) {} };
  async function rest() { if (!R.hidden) return; try { all = await load(); } catch (_) { return; } if (!R.hidden) return; opened = performance.now(); from = document.activeElement; R.hidden = false; box.hidden = true; document.body.classList.add('kw-rest'); clock(); tick = setInterval(clock, 5000); hint.textContent = t('Tap the sea to go back', 'Toca el mar para volver'); hint.classList.remove('off'); setTimeout(() => hint.classList.add('off'), 7000); window.KWScene?.start(cv); void awake(true); clearTimeout(unlock); unlock = setTimeout(() => awake(false), 36e5); tm = setTimeout(show, 900); pop.classList.remove('in'); }
  function stop() { if (R.hidden) return; hush(); clearTimeout(tm); clearInterval(tick); clearTimeout(unlock); R.hidden = true; box.hidden = true; pop.hidden = true; document.body.classList.remove('kw-rest'); void awake(false); const c = document.querySelector('#v-home .hs canvas'); if (c) window.KWScene?.start(c); else window.KWScene?.stop(); touch(); from?.focus?.({ preventScroll: true }); }
  const back = () => { box.hidden = true; R.classList.remove('ask'); tm = setTimeout(show, 1500); };
  pop.onclick = e => { e.stopPropagation(); clearTimeout(tm); pop.classList.remove('in'); box.hidden = false; R.classList.add('ask'); quiz(box, item, all, back, t('Back to the sea', 'Volver al mar')); };
  R.addEventListener('click', e => { if (performance.now() - opened < 500) return; if (!box.hidden) { hush(); back(); return; } if (!e.target.closest('.rsP')) stop(); });
  addEventListener('keydown', e => { if (R.hidden) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); box.hidden ? stop() : (hush(), back()); } else if (box.hidden && !['Tab', 'Enter', ' ', 'Shift'].includes(e.key)) stop(); }, true);

  /* It comes by itself after a minute with nobody touching the phone, and never over something in use: a game, the map, a movie, music, a scan or a form. */
  let at = Date.now(); const touch = () => { at = Date.now(); }; for (const k of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart', 'input']) addEventListener(k, touch, { passive: true, capture: true }); document.addEventListener('visibilitychange', () => { touch(); if (!document.hidden && !R.hidden) { clock(); void awake(true); } });
  const seen = e => !!e && !!e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden', free = () => !document.hidden && document.hasFocus() && ['home', 'fish', 'water', 'spots', 'games', 'movies', 'pokemon', 'music', 'setup'].includes(window.KWShell?.view) && !seen($('lock')) && ![...document.querySelectorAll('audio,video')].some(a => !a.paused && !a.ended) && !window.KWApp?.playing?.() && !document.querySelector('#dlg.show,#mvP.on,#pkScan.on,#pkSheet.on,dialog[open]') && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') && !document.fullscreenElement;
  setInterval(() => { if (st.on && R.hidden && Date.now() - at > (st.wait || 60) * 1000 && free()) void rest(); }, 5000);

  /* ---------- in Settings and on the home screen ---------- */
  const setup = $('v-setup'), card = document.createElement('div'); card.className = 'wdSet'; card.translate = false; card.setAttribute('data-word', ''); setup?.querySelector('h2')?.after(card);
  function paint() { const url = 'webcal://' + location.host + location.pathname.replace(/[^/]*$/, '') + 'palabra-' + (es() ? 'es' : 'en') + '.ics'; card.innerHTML = '<h3>' + t('Verses and questions', 'Versículos y preguntas') + '</h3><div class="card"><p>' + t('Questions about Jesus with their Bible verse. The answer comes right there, so everyone learns.', 'Preguntas sobre Jesús con su versículo de la Biblia. La respuesta sale ahí mismo, y así todos aprenden.') + '</p><label class="wdSw"><span><b>' + t('Screensaver', 'Protector de pantalla') + '</b><small>' + t('After a minute without touching the app. Never during a game, a movie, music or the map.', 'Después de un minuto sin tocar la app. Nunca durante un juego, una película, la música o el mapa.') + '</small></span><input type="checkbox" role="switch"' + (st.on ? ' checked' : '') + '></label><button class="primary" data-w="see">' + t('See it now', 'Verlo ahora') + '</button></div><div class="card"><p><b>' + t('On the locked screen', 'En la pantalla bloqueada') + '</b></p><p>' + t('Three questions a day, at different hours, pop up with the phone locked. They come through the iPhone’s Calendar. Tap one to read the verse and answer.', 'Tres preguntas al día, a horas distintas, salen con el teléfono bloqueado. Llegan por el Calendario del iPhone. Toca una para leer el versículo y responder.') + '</p><ol><li>' + t('Tap the button and accept the calendar.', 'Toca el botón y acepta el calendario.') + '</li><li>' + t('If you see “Remove Alarms”, leave it off: without alarms nothing pops up.', 'Si sale «Eliminar alarmas», déjalo apagado: sin alarmas no aparece nada.') + '</li></ol><a class="wdCal" href="' + esc(url) + '">' + t('Turn on in this iPhone', 'Activar en este iPhone') + '</a><p class="small mute">' + t('To stop them: Calendar, Calendars, Kike World, Delete.', 'Para quitarlas: Calendario, Calendarios, Kike World, Eliminar.') + '</p></div><p class="small mute">' + t('Verses: World English Bible, public domain.', 'Versículos: Santa Biblia libre para el mundo, dominio público.') + '</p>'; }
  card.addEventListener('change', e => { if (e.target.type === 'checkbox') { st.on = e.target.checked; keep(); } }); card.addEventListener('click', e => { if (e.target.closest('[data-w=see]')) { e.stopPropagation(); void rest(); } }); new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); paint();
  document.addEventListener('click', e => { if (e.target.closest('[data-rest]')) void rest(); });
  window.KWWord = { rest, stop, load, get on() { return !R.hidden; }, st };
})();
