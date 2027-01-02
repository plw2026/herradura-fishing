// Kike World Movies. Owns a single player, its current title and the active TV session.
(() => {
  'use strict';
  const app = document.getElementById('app'), main = app?.querySelector('main'), nav = document.getElementById('mainNav');
  if (!main || !nav || window.KWMovies) return;
  const es = () => (document.documentElement.lang || 'es').startsWith('es');
  const t = (e, s) => es() ? s : e, pick = a => a[es() ? 1 : 0];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const BASE = 'https://archive.org/download/', ART = 'https://commons.wikimedia.org/wiki/Special:FilePath/', path = s => s.split('/').map(encodeURIComponent).join('/');

  const { F, NEW, PD } = window.KWMovieCatalog;
  const by = Object.fromEntries(F.map(f => [f.id, f]));
  const ICON = {
    play: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    tv: '<path d="M3 16V5h18v11M6 21l6-7 6 7z" />',
    look: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>',
    out: '<path d="M14 5h5v5M19 5l-8 8M10 6H6.500A1.500 1.500 0 0 0 5 7.500v10A1.500 1.500 0 0 0 6.500 19h10a1.500 1.500 0 0 0 1.500-1.500V14"/>'
  };
  const ic = n => '<svg viewBox="0 0 24 24" aria-hidden="true">'
    + ICON[n]
    + '</svg>';
  const KEY = 'kw.movies.v1';
  let seen = {};
  try { seen = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) {}
  function keep() {
    try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (_) {}
  }

  const browser = window.KWMovieBrowser({
    main, nav, ART, by, seen, t, pick, esc, ic, hasPicker: () => hasPicker(), paintOn
  });
  const {
    view, tab, paint, rowNew, poster, posterNew, len, TALK,
    audioLbl, AUDIO_LBL, playerBase, playerUrl
  } = browser;
  function prepareSource(e) {
    const hit = e.target.closest?.('[data-film],[data-cast-film]');
    const f = by[hit?.dataset.castFilm || hit?.dataset.film];
    if (f && navigator.onLine) void find(f.src[0]);
    if (frameOn && !handoff && !mediaURL && e.target.closest?.('[data-m="tv"]')) askSource();
  }
  document.addEventListener('pointerdown', prepareSource, { passive: true });
  document.addEventListener('focusin', prepareSource);
  document.addEventListener('click', e => {
    const f = by[e.target.closest?.('[data-cast-film]')?.dataset.castFilm];
    if (!f) return;
    play(f);
    cast();
  });
  // a poster whose picture does not arrive keeps its own drawn cover
  for (const event of ['error', 'load']) {
    document.addEventListener(event, e => {
      const img = e.target;
      if (img.tagName !== 'IMG' || !img.closest?.('.mvA,.mvHero')) return;
      img.classList.add(event === 'load' ? 'in' : 'no');
    }, true);
  }
  document.addEventListener('click', e => {
    const link = e.target.closest?.('[data-ext]');
    if (link) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      const title = external.get(link.dataset.ext);
      if (title) playExt(title);
      return;
    }
    const local = e.target.closest?.('[data-film]');
    if (local && by[local.dataset.film]) play(by[local.dataset.film]);
  });

  /* ---------- the player ---------- */
  const box = document.createElement('div'); box.id = 'mvP'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.hidden = true;
  box.innerHTML = `
    <div class="mvT">
      <button class="mvK" data-m="back">${ic('back')}</button>
      <b></b>
      <div class="mvFrameHead" hidden>
        <p class="mvFrameTrade" aria-live="polite"></p>
        <button type="button" class="mvReturn" data-m="return" hidden></button>
        <a class="mvFrameOpen" target="_blank" rel="noopener noreferrer"></a>
      </div>
      <button type="button" class="mvK mvFold" data-m="fold">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="3"/>
          <path d="M12 12h7v5h-7z" fill="currentColor"/>
        </svg><span></span>
      </button>
      <button class="mvK tv" data-m="tv">${ic('tv')}<span></span></button>
      <button type="button" class="mvK mvStop" data-m="stop">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18L18 6"/></svg>
      </button>
    </div>
    <div class="mvV">
      <video playsinline webkit-playsinline x-webkit-airplay="allow" controls preload="auto"></video>
      <iframe class="mvFrame" allowfullscreen title="" referrerpolicy="no-referrer" loading="lazy"
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
        sandbox="allow-scripts allow-same-origin allow-forms allow-presentation" hidden></iframe>
      <p class="mvFrameFb" hidden></p>
      <div class="mvM" hidden></div>
    </div>
    <div class="mvI"></div>
    <dialog class="mvAir" aria-labelledby="mvAirTitle"></dialog>`;
  document.body.appendChild(box); const video = box.querySelector('video'), msg = box.querySelector('.mvM'); video.disableRemotePlayback = false;
  let frame = box.querySelector('.mvFrame');
  const frameHead = box.querySelector('.mvFrameHead'), frameTrade = box.querySelector('.mvFrameTrade'), frameOpen = box.querySelector('.mvFrameOpen'), frameFb = box.querySelector('.mvFrameFb');
  let frameOn = false, frameTimer = 0, frameTurn = 0, frameHref = '';
  let film = null, at = 0, turn = 0, wait = 0, saved = 0, near = null, resume = 0, viaPlain = false;
  let externalAir = false, folded = false, framePlaying = false, frameDuration = 0, pendingSeek = 0, pickerUntil = 0;
  let resumeRouteUntil = 0, background = null, pauseByUser = false, controlTouch = 0, lostTV = false;
  let wake = null, awakeWanted = false, wakePending = false;
  let allowIdle = false;
  // An external video owns its AirPlay route. Keep only its visible iOS screen
  // awake after interaction. The viewer can always turn automatic lock back on.
  function keepExternalScreen(){
    if (!frameOn || handoff || !film?.ext || folded || allowIdle || pausedFrame || document.hidden) return;
    if (!hasPicker() || !navigator.maxTouchPoints || !navigator.wakeLock?.request) return;
    screenOn(true);
  }
  addEventListener('blur', () => {
    if (!frameOn || handoff) return;
    const current = frame;
    setTimeout(() => {
      if (frame === current && document.activeElement === frame) keepExternalScreen();
    }, 0);
  });
  const foldButton = box.querySelector('.mvFold'), stopButton = box.querySelector('.mvStop');
  function fold(value) {
    folded = value;
    box.classList.toggle('mvFolded', value);
    box.setAttribute('aria-modal', String(!value));
    document.body.classList.toggle('mv-open', !value && !box.hidden);
    updateTVButton();
  }
  function openPlayer() {
    box.hidden = false; box.classList.add('on'); fold(false);
  }
  function minimize() {
    if (!film) return;
    if (mirroring) setMirror(false);
    if (frameOn && !handoff) screenOn(false);
    mark(true); dismissAir(); fold(true); paint();
  }
  function restore() {
    if (!film) return;
    openPlayer(); info(); paintOn();
    if (framePlaying || externalAir) keepExternalScreen();
  }
  function wantsTV() {
    return preparing || wantsRoute();
  }
  function wantsRoute() {
    return !!route?.loss || onTV() || video.remote?.state === 'connecting' || (pickerUntil > Date.now() && nativeActive());
  }
  function wakeControl() {
    if (!navigator.wakeLock?.request || onTV()) return '';
    return '<button class="mvB big" type="button" data-m="awake"></button>' +
      '<small class="mvWakeInfo" role="status"></small>';
  }
  function wakeLabel() {
    const active = !!wake && !wake.released;
    for (const key of box.querySelectorAll('[data-m="awake"]')) {
      key.setAttribute('aria-pressed', String(active));
      key.textContent = active ? t('Allow auto-lock', 'Permitir bloqueo automático') :
        t('Keep screen on for TV', 'Mantener pantalla activa para TV');
    }
  }
  // In-app films (archive.org): the phone stays awake while the TV plays. A phone that
  // auto-locks can suspend the page, and the TV then loses the film.
  const lockFree = () => onTV() && !film?.src;
  async function screenOn(want) {
    awakeWanted = !!want;
    if (!want || document.hidden || lockFree()) {
      const old = wake; wake = null;
      try { await old?.release(); } catch (_) {}
    } else if (!wakePending && (!wake || wake.released) && navigator.wakeLock?.request) {
      wakePending = true;
      try {
        const lock = await navigator.wakeLock.request('screen');
        if (awakeWanted && !document.hidden && !lockFree()) {
          wake = lock; lock.addEventListener('release', wakeLabel);
          for (const tip of box.querySelectorAll('.mvWakeInfo')) tip.textContent = '';
        } else await lock.release();
      } catch (_) {
        awakeWanted = false;
        for (const tip of box.querySelectorAll('.mvWakeInfo')) {
          tip.textContent = t('Screen lock is controlled by this device.', 'Este dispositivo controla el bloqueo de pantalla.');
        }
      } finally { wakePending = false; }
    }
    wakeLabel();
  }
  const nativeActive = () => !!film && (!frameOn || handoff) && !!video.getAttribute('src');

  const { onTV, hasPicker, canTV, playbackMode, setPlaybackMode, sources, real, find } =
    window.KWMovieAirPlay(video, nativeActive, () => extLang, path);
  function say(html) { msg.innerHTML = html || ''; msg.hidden = !html; }
  const { watchDirectory, providerHref, setAudioFilter, frameProvider } =
    window.KWMovieDirectory({ t, pick, esc, ic, box, currentFilm: () => film });

  let frameTitleProvider = '';
  function syncFrameUI() {
    const embedded = frameOn && !handoff;
    box.classList.toggle('mvFrameOn', embedded);
    frame.hidden = !embedded;
    updateTVButton();
    video.hidden = embedded;
    if (embedded) say('');
    frameHead.hidden = !frameOn;
    frameTrade.textContent = handoff ? (onTV() ? t('Connected to TV', 'Conectada a la TV') : t('Playing in the device player', 'Reproducción en el dispositivo'))
      : t('External player', 'Reproductor externo');
    const back = box.querySelector('.mvReturn');
    back.hidden = !handoff;
    back.textContent = t('Back to player', 'Volver al reproductor');
    frameOpen.hidden = handoff;
    frameOpen.textContent = t('Open in new tab', 'Abrir en otra pestaña');
    if (frameHref) frameOpen.href = frameHref; else frameOpen.removeAttribute('href');
  }
  function openFrame(p) {
    if (!p || !p.frameable || !film) return;
    const href = providerHref(p, film); if (!href) return;
    mark(true); resetSource();
    frameOn = true; frameHref = href; frameTitleProvider = p.name;
    frameFb.hidden = true; frameFb.innerHTML = '';
    syncFrameUI();
    frame.hidden = false;
    frame.title = pick(film.t) + ' · ' + p.name;
    clearTimeout(frameTimer);
    const my = ++frameTurn;
    frameTimer = setTimeout(() => {
      if (!frameOn || my !== frameTurn) return;
      frameFb.innerHTML = '<a href="'
        + esc(frameHref)
        + '" target="_blank" rel="noopener noreferrer">'
        + esc(t('Nothing here? Open it in a new tab', '¿No carga? Ábrela en otra pestaña'))
        + '</a>';
      frameFb.hidden = false;
    }, 6000);
    frame.src = href;
  }
  function stopFrame() {
    resetSource();
    clearTimeout(frameTimer); frameTimer = 0; frameTurn++;
    frameOn = false; frameHref = ''; frameTitleProvider = '';
    frame.hidden = true; frameFb.hidden = true; frameFb.innerHTML = ''; frameHead.hidden = true;
    frame.src = 'about:blank';
    box.classList.remove('mvFrameOn');
    video.hidden = false;
    msg.hidden = true;
  }
  function frameLoaded() {
    if (this !== frame || !frameOn || handoff) return;
    // Silence after load is normal for a nested player, especially during pause.
    if (frameIssue !== 'error') clearHelp();
    askSource();
  }
  frame.addEventListener('load', frameLoaded);
  function info(note) {
    const f = film; if (!f) return; if (f.ext) { infoExt(note); return; } const others = F.filter(x => x !== f && x.in.some(k => f.in.includes(k))).slice(0, 8), s = seen[f.id];
    box.querySelector('.mvT b').textContent = pick(f.t); box.querySelector('[data-m=back]').setAttribute('aria-label', t('Back', 'Volver')); updateTVButton();
    if (frameOn) syncFrameUI();
    box.querySelector('.mvI').innerHTML = '<div class="mvW2"><h2>'
      + esc(pick(f.t))
      + '</h2><p class="mvX">'
      + [f.y, len(f), pick(TALK[f.talk]), f.age ? t('Age ', 'Edad ')
      + f.age
      + '+' : '', '≈ '
      + f.mb
      + ' MB'].filter(Boolean).join(' · ')
      + '</p><button class="mvB gold big" data-m="tv">'
      + ic('tv')
      + (onTV() && !tv?.failed ? t('Connected · change TV', 'Conectada · cambiar TV') : tvLabel())
      + '</button><p class="mvN" id="mvTip" role="status">'
      + (note || t('The phone and the TV must be on the same Wi-Fi.', 'El teléfono y la TV tienen que estar en el mismo Wi-Fi.'))
      + '</p>'
      + tvDetails()
      + (s && s.t > 20 ? '<button class="mvB" data-m="zero">'
      + t('Start from the beginning', 'Empezar desde el principio')
      + '</button>' : '')
      + '<p class="mvD">'
      + esc(pick(f.d))
      + '</p>'
      + watchDirectory()
      + '<p class="mvN">'
      + (f.by ? '© '
      + f.by : pick(PD))
      + ' · archive.org</p>'
      + (others.length ? '<h3>'
      + t('More like this', 'Más como esta')
      + '</h3><div class="mvR">'
      + others.map(poster).join('')
      + '</div>' : '')
      + '</div>';
  }
  let extLang = 'latino', extS = 1, extE = 1;
  let tvMode = false, serverIndex = -1;
  const defaultServers = [
    {host:'mixdrop.ag', name:'Mixdrop'},
    {host:'supervideo.tv', name:'Supervideo'},
    {host:'doodstream.com', name:'Doodstream'},
    {host:'dropload.io', name:'Dropload'}
  ];
  // Public embeds already offered in the movie's server menu, scoped by audio.
  const latinoKnockedUp = [
    {host:'videoapp.zip', name:'VideoAPI', embed:'https://videoapp.zip/e/movie/4964', minutes:129},
    ...defaultServers.filter(server => ['supervideo.tv', 'dropload.io'].includes(server.host))
  ];
  // These two movies have a working timed alternate on both listed tracks.
  const timedMovies = new Map([['tt0100419', 81], ['tt0102719', 91]]);
  const preferKey = 'kw.movies.preferMixdrop';
  let preferMixdrop = false;
  try { preferMixdrop = localStorage.getItem(preferKey) === '1'; } catch (_) {}
  let preferences = defaultServers;
  function selectInitialServer(title, requested) {
    const key = title.tt + ':' + extLang;
    preferences = key === 'tt0478311:latino' ? latinoKnockedUp : defaultServers;
    const fallback = preferences[0].embed ? preferences[0].host :
      (timedMovies.has(title.tt) || preferMixdrop) ? 'mixdrop.ag' : null;
    const allowed = preferences.some(server => server.host === requested);
    const host = allowed || requested === 'regular' ? requested : fallback;
    serverIndex = title.kind === 's' ? -1 : preferences.findIndex(server => server.host === host);
    tvMode = false;
  }

  // Safari opens the current page from the in-app compass. Keep only catalog
  // choices in that link, never the provider's temporary media address.
  function syncMovieLink(forSafari = false) {
    if (!location.href) return;
    const url = new URL(location.href);
    const q = url.searchParams;
    if (!forSafari && !q.has('movie')) return;
    if (film?.ext && film.kind !== 's' && (!url.hash || url.hash === '#movies')) {
      q.set('movie', film.id);
      q.set('audio', extLang);
      q.set('server', preferences[serverIndex]?.host || 'regular');
    } else {
      for (const name of ['movie', 'audio', 'server']) q.delete(name);
    }
    if (url.href !== location.href) {
      try { history.replaceState(history.state, '', url); } catch (_) {}
    }
  }

  function tvSourceOptions() {
    if (!film?.ext || film.kind === 's' || preferences !== defaultServers || onTV()) return '';
    const alternate = serverIndex !== 0
      ? '<button class="mvB big" type="button" data-m="alternate">' +
        t('Switch to Mixdrop', 'Cambiar a Mixdrop') + '</button>' : '';
    return alternate + '<label class="mvN"><input type="checkbox" data-prefer-mixdrop' +
      (preferMixdrop ? ' checked' : '') + '> ' +
      t('Try Mixdrop first for other movies', 'Probar Mixdrop primero en otras películas') + '</label>';
  }
  const serverQuery = () => preferences[serverIndex] ? '&lastserver=' + preferences[serverIndex].host : '';
  function changeServer(index = (serverIndex + 1) % preferences.length) {
    if (!film?.ext || film.kind === 's' || onTV()) return;
    if (!Number.isInteger(index) || index < -1 || index >= preferences.length || index === serverIndex) return;
    const pos = (nativeActive() ? moviePosition() : pendingSeek || frameTime) || 0;
    mark(true);
    serverIndex = index;
    tvMode = index >= 0;
    openExtFrame();
    if (pos > 1) pendingSeek = pos;
    infoExt(); box.querySelector('.mvI').scrollTop = 0;
  }
  const extHref = f => f.kind === 's' ? playerBase(f) + '?s=' + extS + '&e=' + extE :
    preferences[serverIndex]?.embed ? preferences[serverIndex].embed :
    serverIndex >= 0 ? providerOrigin
      + '/custom/movie/'
      + encodeURIComponent(f.tt)
      + '?lang='
      + extLang
      + '&autoplay=0&muted=0&controls=1'
      + serverQuery() : playerUrl(f, extLang);
  function tvModeButton() {
    if (!film?.ext || film.kind === 's' || onTV()) return '';
    const options = [...preferences.map((server,i)=>[i,server.name]), [-1,t('Regular player','Reproductor normal')]];
    const entries = options.map(([i,name]) =>
      '<option value="' + i + '"' + (i === serverIndex ? ' selected' : '') + '>' + esc(name) + '</option>');
    return '<label class="mvServer">' + t('Preferred server','Servidor preferido') +
      '<select data-server>' + entries.join('') + '</select></label>' +
      '<small class="mvN">' + t('The provider may substitute another server.',
        'El proveedor puede usar otro servidor si no está disponible.') + '</small>';
  }
  function extControls(f) {
    if (f.kind !== 's') {
      const langs = ['latino', 'castellano', 'subtitulado'].filter(l => (f.audio || []).includes(l));
      if (!langs.length) langs.push('latino');
      return '<div class="mvAudio" role="group" aria-label="'
        + t('Audio language', 'Idioma de audio')
        + '">'
        + langs.map(l => '<button type="button" data-ext-lang="'
        + l
        + '" aria-pressed="'
        + (extLang === l)
        + '">'
        + AUDIO_LBL[l]
        + '</button>').join('')
        + '</div>';
    }
    const eps = f.eps || [10], si = Math.min(Math.max(extS - 1, 0), eps.length - 1), curN = eps[si] || 1;
    let sOpts = '', eOpts = '';
    for (let i = 1; i <= eps.length; i++) sOpts += '<option value="'
      + i
      + '"'
      + (i === extS ? ' selected' : '')
      + '>'
      + t('Season ', 'Temporada ')
      + i
      + '</option>';
    for (let e = 1; e <= curN; e++) eOpts += '<option value="'
      + e
      + '"'
      + (e === extE ? ' selected' : '')
      + '>'
      + t('Episode ', 'Episodio ')
      + e
      + '</option>';
    return '<div class="mvEpPick"><label>'
      + t('Season', 'Temporada')
      + '<select data-ext-s>'
      + sOpts
      + '</select></label><label>'
      + t('Episode', 'Episodio')
      + '<select data-ext-e>'
      + eOpts
      + '</select></label></div>';
  }
  function infoExt(note) {
    const f = film; if (!f || !f.ext) return;
    const langs = ['latino', 'castellano', 'subtitulado'].filter(l => (f.audio || []).includes(l));
    if (!langs.length) langs.push('latino');
    if (!langs.includes(extLang)) extLang = langs[0];
    box.querySelector('.mvT b').textContent = pick(f.t);
    box.querySelector('[data-m=back]').setAttribute('aria-label', t('Back', 'Volver'));
    const href = extHref(f);
    frameHref = href; frameOpen.href = href; frame.title = pick(f.t); syncFrameUI();
    const selected = preferences[serverIndex];
    const timed = selected?.host === 'mixdrop.ag' && timedMovies.get(f.tt);
    const minutes = timed || selected?.minutes || f.m;
    const runtime = minutes ? len({m:minutes}) : '';
    const meta = (f.kind === 's' ? [f.y, t('Series', 'Serie'), (f.eps?.length || 1)
      + ' '
      + t('seasons', 'temporadas'), f.r ? '★ '
      + Number(f.r).toFixed(1) : ''] : [f.y, runtime, audioLbl(f), f.r ? '★ '
      + Number(f.r).toFixed(1) : '']).filter(Boolean).join(' · ');
    const others = NEW.filter(x => x !== f && x.in.some(k => f.in.includes(k) && k !== 'new')).slice(0, 14);
    box.querySelector('.mvI').innerHTML = '<div class="mvW2"><h2>' + esc(pick(f.t)) + '</h2><p class="mvX">' + esc(meta) + '</p>'
      + (providerMovie() && !handoff ? resumeControls() : '')
      + (!handoff ? extControls(f) + tapHelp() : '')
      + '<button type="button" class="mvB big' + (handoff || mediaURL && canTV() ? ' gold' : '') +
        '" data-m="tv">' + ic('tv') + tvLabel() + '</button>'
      + '<p class="mvN" id="mvTip" role="status">'
        + (handoff ? t('Use the video controls to change your TV.', 'Usa los controles del video para cambiar de TV.')
          : t('AirPlay availability depends on the video source.', 'La disponibilidad de AirPlay depende de la fuente del video.'))
        + '</p>'
        + tvDetails()
        + (!handoff ? wakeControl() : '')
      + (!handoff ? reloadControl() : '')
      + (handoff ? extControls(f) : '')
      + '<a class="mvProvider" href="'
        + esc(href)
        + '" target="_blank" rel="noopener noreferrer"><span><b>'
        + t('Open external player in new tab', 'Abrir reproductor externo en otra pestaña')
        + '</b><small>' + esc(new URL(href).hostname) + ' · '
        + (f.kind === 's' ? 'S'
        + extS
        + ' E'
        + extE : esc(extLang))
        + '</small></span>'
        + ic('out')
        + '</a>'
      + '<p class="mvWatchNote">'
        + t('Tap ▶ inside the video. If it stays frozen, try another server.',
            'Pulsa ▶ dentro del video. Si sigue trabado, prueba otro servidor.')
        + '</p>'
      + (note ? '<p class="mvN">' + esc(note) + '</p>' : '')
      + '<p class="mvD">' + esc(pick(f.d)) + '</p>'
      + watchDirectory()
      + (others.length ? '<h3>'
        + (f.kind === 's' ? t('More series', 'Más series') : t('More movies', 'Más películas'))
        + '</h3><div class="mvR">'
        + others.map(posterNew).join('')
        + '</div>' : '')
      + '</div>';
    if (!handoff && selected?.embed) {
      frameTrade.textContent = selected.name + ' · ' + AUDIO_LBL[extLang];
      box.querySelector('#mvTip').textContent = t(
        'Start the movie and look for AirPlay inside the video. If the TV stays connected without video, try Screen Mirroring.',
        'Inicia la película y busca AirPlay en el video. Si la TV sigue conectada sin imagen, prueba Duplicar pantalla.');
    } else if (providerMovie() && !handoff) frameStatus();

    else if (preparing) refreshPreparation();
    wakeLabel();
  }
  function openExtFrame() {
    if (!film || !film.ext) return;
    const langs = ['latino', 'castellano', 'subtitulado'].filter(l => (film.audio || []).includes(l));
    if (!langs.includes(extLang)) extLang = langs[0] || 'latino';
    syncMovieLink();
    const href = extHref(film);
    resetSource();
    pendingSeek = seen[film.id]?.t || 0;
    // Give each language and title a distinct window so late messages cannot select a previous movie.
    const nextFrame = frame.cloneNode(false);
    nextFrame.loading = 'eager';
    nextFrame.hidden = false;
    nextFrame.addEventListener('load', frameLoaded);
    // Supply the real URL before insertion. A blank frame can fire a misleading load.
    nextFrame.src = href;
    const previous = frame;
    frame = nextFrame;
    frameOn = true; frameHref = href;
    playbackMode();
    frameFb.hidden = true; frameFb.innerHTML = '';
    syncFrameUI();
    frame.hidden = false;
    frame.title = pick(film.t);
    clearTimeout(frameTimer);
    ++frameTurn;
    frameStarted = false;
    frameFb.className = 'mvFrameFb mvLoading';
    frameFb.innerHTML = '<i class="mvZ"></i><span role="status">' + t('Opening movie…','Abriendo película…') + '</span>';
    frameFb.hidden = false;
    previous.replaceWith(frame);
    scheduleHelp();
  }
  let frameStarted = false, frameHelp = false;
  function clearHelp() {
    clearTimeout(frameTimer); frameHelp = false;
    frameFb.hidden = true;
    frameFb.className = 'mvFrameFb';
  }
  function showHelp() {
    if (!film?.ext || !frameOn || handoff || mirroring || folded || externalAir || document.hidden) return;
    frameHelp = true;
    frameFb.className = 'mvFrameFb mvRecovery';
    frameFb.innerHTML = '<button type="button" class="mvReload" data-m="reloadMovie">' + t('Retry','Reintentar') + '</button>' +
      (film.kind !== 's' ? '<button type="button" data-m="server">' + t('Switch server','Otro servidor') + '</button>' : '') +
      '<button type="button" data-m="hideRetry" aria-label="' + t('Dismiss','Cerrar') + '">×</button>';
    frameFb.hidden = false;
  }
  function scheduleHelp() {
    const my = frameTurn;
    clearTimeout(frameTimer);
    frameTimer = setTimeout(() => {
      if (my !== frameTurn || handoff || !frameOn) return;
      if (!frameHelp) clearHelp();
      if (!frameStarted && !framePlaying) showHelp();
    },12000);
  }
  function reloadExternal() {
    if (!film?.ext || !frameOn || handoff) return;
    const pos = pendingSeek || frameTime;
    mark(true); openExtFrame();
    if (pos) pendingSeek = pos;
    infoExt();
  }
  function playExt(f, link) {
    if (!f || !f.tt) return;
    try { if (window.KWApp?.playing()) KWApp.toggle(); } catch (_) {}
    if (film === f && (frameOn || folded || handoff)) {
      restore();
      return;
    }
    mark(true);
    if (film !== f) {
      allowIdle = false;
      if (f.kind === 's') { extS = 1; extE = 1; }
      const audio = link?.get('audio');
      const previous = f.audio?.includes(audio) ? audio : seen[f.id]?.lang;
      extLang = f.audio?.includes(previous) ? previous : (f.audio?.includes('latino') ? 'latino' : f.audio?.[0] || 'latino');
      selectInitialServer(f, link?.get('server'));
    }
    film = f;
    openPlayer();
    openExtFrame();
    infoExt();
    box.querySelector('.mvI').scrollTop = 0;
    keys(false);
  }

  // Only the provider can expose media from its cross-origin player. Use its public
  // player API, never send an embed page, blob, or browser-only stream to the TV.
  const { origin: providerOrigin, command, requestMedia } = window.KWMovieProvider({
    current: () => providerMovie() && !handoff && !frameParked ? frame.contentWindow : null,
    receive: providerEvent
  });
  const air = box.querySelector('.mvAir');
  let frameParked = false, handoff = false, mediaURL = '', frameTime = 0, pickerTurn = -1;
  function resetSource() {
    if (mirroring) setMirror(false);
    clearHelp(); clearStall();
    tvSources = [];
    turn++; clearTimeout(wait); resetRoute(); dismissAir();
    if (handoff) keys(false);
    screenOn(false);
    externalAir = framePlaying = false; frameDuration = pendingSeek = 0;
    background = null; autoPauseAt = 0; pauseByUser = false; controlTouch = 0; lostTV = false;
    frameCheck.cancel();
    localCheck.cancel();
    frameIssue = '';
    pausedFrame = false;
    reportedClock = false;
    startupExpired = frameParked = handoff = false; mediaURL = ''; frameTime = resume = 0;
    video.pause();
    if (video.hasAttribute('src')) { video.removeAttribute('src'); video.load(); }
  }
  const providerMovie = () => frameOn && film?.ext &&
    (frameHref.startsWith(providerOrigin + '/movie/') || frameHref.startsWith(providerOrigin + '/custom/movie/'));
  function askSource() {
    if (providerMovie() && !handoff && !mirroring && !frameParked) requestMedia();
  }
  // Some provider responses wrap a signed media URL or omit its file suffix.
  let tvSources = [];

  function receiveMedia(data, reset = false) {
    const urls = sources(data);
    if (urls.length || reset) tvSources = urls;
    mediaURL = tvSources[0] || '';
  }
  function nextTVSource() {
    if (!handoff || tvSources.length < 2 || onTV() || !nativeActive()) return false;
    const pos = tv?.position || resume || video.currentTime || frameTime || seen[film.id]?.t || 0;
    mark(true); clearTimeout(wait); turn++; resetRoute();
    lostTV = pauseByUser = false; background = null; resume = pos;
    tvSources.shift(); mediaURL = tvSources[0];
    preparing = true;
    infoExt(); say(''); start(mediaURL); refreshPreparation();
    const my = turn;
    wait = setTimeout(() => {
      if (turn === my) checkStartup();
    },18000);
    return true;
  }
  let frameIssue = '';
  let pausedFrame = false, reportedClock = false;

  function resumeControls() {
    return '<button type="button" class="mvB big" data-m="resumeFrame" style="display:none"></button>'
      + '<p id="mvResumeHint" class="mvN" role="status" hidden></p>';
  }

  function tapHelp() {
    return '<details class="mvN mvTap"><summary>' +
      t('Play button not responding?', '¿No responde el botón de reproducción?') +
      '</summary><p>' +
      t('An external player may cover its own controls. On iPhone, try Settings → Accessibility → Voice Control. Say “Show names”, then “Tap Play Video” if that name appears.',
        'El reproductor externo puede tapar sus controles. En el iPhone, prueba Configuración → Accesibilidad → Control por voz. Di «Mostrar nombres» y luego «Tocar» y el nombre del botón de reproducción.') +
      '</p><p>' +
      t('If the video buffers on the phone, try a different server before connecting the TV.',
        'Si el video se traba en el teléfono, prueba otro servidor antes de conectar la TV.') +
      '</p></details>';
  }
  function reloadControl() {
    return '<button type="button" class="mvB" data-m="reloadMovie">'
      + t('Reload player', 'Recargar reproductor') + '</button>';
  }

  function resumeLabel() {
    const again = box.querySelector('[data-m="resumeFrame"]');
    const hint = box.querySelector('#mvResumeHint');
    // A nested video may ignore all commands. Expose Continue only when
    // the provider actually sent a position and a pause for this frame.
    const canContinue = reportedClock && frameTime > 0 && !pendingSeek
      && (pausedFrame || frameIssue === 'stall') && frameIssue !== 'error';
    const at = Math.floor(frameTime || 0);
    const clock = Math.floor(at / 60) + ':' + String(at % 60).padStart(2, '0');
    if (again) {
      const label = frameIssue === 'stall' ? t('Retry from here', 'Reintentar desde aquí')
        : t('Continue', 'Continuar');
      again.textContent = label + (at > 0 ? ' · ' + clock : '');
      again.style.display = canContinue ? '' : 'none';
    }
    if (hint) {
      hint.hidden = !frameIssue && (canContinue || framePlaying || !reportedClock);
      hint.textContent = !frameIssue || frameIssue === 'unknown'
        ? t('Use ▶ inside the video to play or resume.', 'Pulsa ▶ en el video para iniciar o continuar.')
        : frameIssue === 'stall'
          ? t('The movie has not advanced. Retry here or switch servers.',
              'La película no avanza. Reintenta aquí o cambia de servidor.')
          : t('Reload the player or choose another server.', 'Recarga el reproductor o cambia de servidor.');
    }
  }
  function frameStatus() {
    if (!providerMovie() || handoff) return;
    const direct = mediaURL && canTV();
    const providerLabel = box.querySelector('#mvProviderState');
    if (providerLabel) providerLabel.textContent = providerState();
    const button = box.querySelector('.mvI [data-m="tv"]');
    const tip = box.querySelector('#mvTip');
    resumeLabel();
    frameTrade.textContent = direct ? t('Video available for TV', 'Video disponible para TV')
      : t('External player', 'Reproductor externo');
    if (button) {
      button.classList.toggle('gold', !!direct);
      if (button.textContent !== tvLabel()) button.innerHTML = ic('tv') + tvLabel();
    }
    if (tip) tip.textContent = direct
      ? t('Prepare the video, then tap Choose TV.', 'Prepara el video y luego toca Elegir TV.')
      : t('Wait for the movie clock to advance, then use AirPlay inside the video if available. If the TV stays blank, choose another server in TV options.',
          'Espera a que avance el tiempo y usa AirPlay en el video si aparece. Si la TV queda sin imagen, cambia de servidor en Opciones de TV.');
  }
  // A provider may expose just a nested frame. Missing telemetry is not a playback error.
  const localFrame = () => providerMovie() && !handoff && !externalAir && !mirroring &&
    !tvMode && !folded && !air.open && !document.hidden;
  const frameCheck = window.KWMovieResume({
    position: () => frameTime,
    active: localFrame,
    probe() { command('getCurrentTime'); },
    stalled() {
      frameIssue = frameTime > 0 ? 'stall' : 'unknown';
      mark(true);
      frameStatus();
    }
  });

  // No periodic probes while a TV may be receiving the movie.
  function trackFrame(playing) {
    framePlaying = playing;
    if (!playing) {
      frameCheck.cancel();
      return;
    }
    if (pausedFrame && reportedClock && frameTime > 0) frameCheck.begin();
    pausedFrame = false;
    keepExternalScreen();
  }

  function retryFrame() {
    if (!providerMovie() || handoff || !reportedClock || !frameTime || pendingSeek) return;
    playbackMode();
    clearHelp();
    // Only an explicit retry of a stuck clock can step over a buffered boundary.
    // Normal Continue just plays the current frame, without touching its position.
    if (frameIssue === 'stall' && localFrame() && frameTime > 0 && !pendingSeek) {
      command('seek', [frameTime + 0.1]);
    }
    frameIssue = '';
    frameCheck.cancel();
    frameCheck.begin();
    command('play');
    askSource();
    frameStatus();
  }

  function readFramePosition(pos, duration, seeking = false) {
    if (Number.isFinite(duration) && duration > 0) frameDuration = duration;
    if (!Number.isFinite(pos) || pos < 0) return;
    if (seeking) {
      pendingSeek = 0;
      frameCheck.cancel();
    } else {
      // Discard stale replies from before pause or a checkpoint restore. A real
      // backward scrub is handled by seeked, including a seek to the beginning.
      if (pendingSeek || pos < frameTime) return;
    }
    if (pos > 0) reportedClock = true;
    if (pos === frameTime) return;
    if (seeking && pos < 5 && film && seen[film.id]) {
      delete seen[film.id];
      keep();
    }
    frameTime = pos;
    frameCheck.progress();
    if (frameIssue || (!framePlaying && pausedFrame)) {
      frameIssue = '';
      resumeLabel();
      if (frameHelp) clearHelp();
    }
  }

  // Only opening a title or explicitly changing/reloading its source arms a seek.
  function resumeProvider(pos) {
    if (!pendingSeek || (tvMode && !framePlaying)) return;
    const target = pendingSeek;
    pendingSeek = 0;
    if (frameDuration && target >= frameDuration - 2 && frameDuration >= film.m * 30) return;
    if (Number.isFinite(pos) && pos >= target - 1) {
      readFramePosition(pos);
      return;
    }
    frameTime = target;
    command('seek', [target]);
  }

  function providerFailure() {
    // An embedded receiver can be active before any play events reach us.
    // Offer another server without replacing the current frame on its own.
    trackFrame(false);
    mark(true);
    frameIssue = 'error';
    receiveMedia(null, true);
    clearHelp();
    showHelp();
  }

  function providerEnded(pos) {
    trackFrame(false);
    const total = film.m >= 10 && frameDuration < film.m * 30 ? film.m * 60 : frameDuration;
    if (total && frameTime > 5 && frameTime < total - 20 &&
        (!Number.isFinite(pos) || pos < total - 20)) {
      mark(true);
      frameIssue = 'error';
      return;
    }
    frameTime = pendingSeek = 0;
    delete seen[film.id];
    keep();
    screenOn(false);
    if (folded) stopMovie();
  }

  function providerReply(name, result, media) {
    if (name === 'getSource') {
      const old = tvSources;
      if (result != null || media != null) receiveMedia(result ?? media, true);
      if (tvSources.length === 1 && old.includes(mediaURL)) {
        tvSources = [mediaURL, ...old.filter(url => url !== mediaURL)];
      }
    } else if (name === 'getCurrentTime') {
      readFramePosition(result?.currentTime ?? result);
      mark(document.hidden || pausedFrame);
    } else if (name === 'getDuration') {
      readFramePosition(null, result?.duration ?? result);
    }
  }

  function providerEvent({ type, position, duration, media, name, result }) {
    switch (type) {
      case 'error':
        providerFailure();
        break;
      case 'ready':
      case 'sourceused':
        clearHelp();
        // Repeated readiness messages are common on resume. Do not reset the clock.
        receiveMedia(media, type === 'sourceused');
        askSource();
        break;
      case 'loadedmetadata':
      case 'play':
        clearHelp();
        if (type === 'play') {
          frameStarted = true;
          frameIssue = '';
          trackFrame(true);
        }
        if (!mediaURL) receiveMedia(media);
        readFramePosition(position, duration);
        resumeProvider(position);
        if (!mediaURL && !reportedClock) askSource();
        break;
      case 'pause':
      case 'seeked':
        clearHelp();
        frameStarted = true;
        frameIssue = '';
        if (type === 'pause') {
          pausedFrame = true;
          if (!mirroring) screenOn(false);
          trackFrame(false);
          if (!Number.isFinite(position)) command('getCurrentTime');
        }
        readFramePosition(position, duration, type === 'seeked');
        mark(true);
        break;
      case 'ended':
        clearHelp();
        providerEnded(position);
        if (!film) return;
        break;
      case 'timeupdate':
        if (position > 0 && (!frameStarted || frameHelp)) {
          clearHelp();
          frameStarted = true;
        }
        if (!framePlaying && !pendingSeek && frameTime > 0 && position > frameTime + 0.25) {
          // Some players send progress without sending a separate play event.
          trackFrame(true);
          resumeLabel();
        }
        readFramePosition(position, duration);
        if (pendingSeek && Number.isFinite(position)) resumeProvider(position);
        mark(false);
        return;
      case 'response':
        providerReply(name, result, media);
        break;
      default:
        return;
    }
    updateTVButton();
    frameStatus();
    const send = air.open && air.querySelector('[data-m="send"]');
    if (send) send.hidden = !(mediaURL && canTV());
  }
  let startupExpired = false;
  function checkStartup() {
    startupExpired = false;
    if (!handoff || tv || decoded || pauseByUser || wantsRoute() || video.paused) return;
    if (document.hidden) { startupExpired = true; return; }
    if (!nextTVSource()) restoreFrame(true);
  }
  function useProviderVideo() {
    if (!frameOn || handoff || !mediaURL || !canTV()) return;
    mark(true); command('pause'); trackFrame(false);
    handoff = true; resume = frameTime || pendingSeek; pendingSeek = 0; turn++;
    clearTimeout(frameTimer); frameFb.hidden = true;
    infoExt();
    start(mediaURL);
    const my = turn;
    wait = setTimeout(() => { if (my === turn) checkStartup(); }, 18000);
  }
  function restoreFrame(failed) {
    if (!handoff) return;
    mark(true);
    const position = tv?.position || video.currentTime || resume || frameTime || seen[film.id]?.t || 0;
    const reopen = frameParked;
    if (reopen) {
      openExtFrame();
      pendingSeek = position;
    } else {
      resetSource();
      frameTime = position;
      if (position > 0) command('seek', [position]);
    }
    infoExt();
    if (failed && !document.hidden && !folded) showAir(t('This source could not open in the Apple player.', 'Esta fuente no se pudo abrir en el reproductor de Apple.'));
    else askSource();
  }

  function tvLabel() {
    if (preparing && !onTV()) return readyForTV() ? t('Choose TV', 'Elegir TV') : t('Preparing video…', 'Preparando video…');
    if (lostTV && (!tv?.started || tv?.failed) && (handoff ? tvSources.length > 1 : film.src?.length > 1)) return t('Try next stream', 'Probar otra fuente');
    if (tv?.failed) return t('Reconnect TV', 'Reconectar TV');
    if (onTV()) return t('Change TV', 'Cambiar TV');
    if (lostTV && !onTV()) return t('Reconnect TV', 'Reconectar TV');
    if (frameOn && !handoff) return mediaURL && canTV() ?
      (hasPicker() ? t('Prepare AirPlay', 'Preparar AirPlay') : t('Prepare TV', 'Preparar TV')) : t('TV options', 'Opciones de TV');
    if (hasPicker()) return 'AirPlay';
    return canTV() ? t('Watch on TV', 'Ver en la TV') : t('AirPlay help', 'Ayuda de AirPlay');
  }
  function updateTVButton() {
    const button = box.querySelector('.tv');
    const embedded = frameOn && !handoff;
    foldButton.setAttribute('aria-label', folded ? t('Restore movie', 'Ampliar película') : t('Mini player', 'Minirreproductor'));
    foldButton.querySelector('span').textContent = folded ? t('Open', 'Abrir') : '';
    stopButton.setAttribute('aria-label', t('Stop movie', 'Detener película'));
    button.querySelector('span').textContent = preparing && !onTV() ? (readyForTV() ? t('Choose TV', 'Elegir TV') : '…')

      : tv?.failed || lostTV ? t('Reconnect', 'Reconectar') : onTV() ? t('On TV', 'En la TV')
      : embedded && (!mediaURL || !canTV()) ? 'TV' : 'AirPlay';
    button.classList.toggle('on', onTV());
    button.setAttribute('aria-label', embedded ? tvLabel() : !hasPicker() && !onTV() ? t('AirPlay options', 'Opciones de AirPlay') : tvLabel());
    box.classList.toggle('near', !!near && !embedded);
  }
  function dismissAir() { if (air.open) air.close(); }
  function expandPlayer() {
    dismissAir();
    if (!frameOn || handoff) return;
    const my = turn;
    frame.requestFullscreen().catch(() => {
      if (my === turn) showAir(t('Use the full-screen button inside the video.', 'Usa el botón de pantalla completa del video.'));
    });
  }
  function showAir(reason = '') {
    const external = frameOn && !handoff;
    if (external) {
      clearHelp();
      externalAir = true;
      if (film?.ext && film.kind !== 's') syncMovieLink(true);
      keepExternalScreen();
      frameCheck.cancel();
    }
    const how = external
      ? t('This server controls AirPlay. Start the movie and wait for the time to advance before choosing AirPlay inside the video. If it stays on LIVE with no picture, switch servers.',
          'Este servidor controla AirPlay. Inicia la película y espera a que avance el tiempo antes de elegir AirPlay en el video. Si queda en LIVE sin imagen, cambia de servidor.')
      : t('Open this movie in Safari. Start playback and choose AirPlay in the video controls.',
          'Abre esta película en Safari. Inicia el video y elige AirPlay en los controles.');
    air.innerHTML = '<h2 id="mvAirTitle">' + ic('tv') + ' AirPlay</h2>' +
      (reason ? '<p role="status">' + esc(reason) + '</p>' : '') +
      '<button type="button" class="mvB gold big" data-m="send" hidden>' + t('Prepare AirPlay', 'Preparar AirPlay') + '</button>' +
      '<p>' + t('Connect both devices to the same Wi-Fi.', 'Conecta ambos dispositivos al mismo Wi-Fi.') + ' ' + how + '</p>' +
      (external && film?.ext && film.kind !== 's' ? '<p>' +
        t('On iPhone, tap the compass at bottom right if shown to open this movie in Safari before starting.',
          'En el iPhone, si ves la brújula abajo a la derecha, tócala para abrir esta película en Safari antes de empezar.') + '</p>' : '') +
      (external ? tvSourceOptions() : '') + tvModeButton() + mirrorButton() + testTVLink() +
      '<p><b>' + t('No AirPlay icon?', '¿No ves el icono de AirPlay?') + '</b> ' +
      t('Control Center → Screen Mirroring shares everything on screen. Keep the movie open and the phone unlocked. For lock-screen playback, use the video’s AirPlay button when available.',
        'Centro de control → Duplicar pantalla comparte toda la pantalla. Deja la película abierta y el teléfono desbloqueado. Para bloquearlo, usa AirPlay en el video si está disponible.')
          + '</p>' +
      wakeControl() +
      (!external && !hasPicker() && canTV() ? '<button class="mvB gold big" type="button" data-m="cast">'
        + t('Use browser casting', 'Transmitir con el navegador')
        + '</button>' : '') +
      (external && document.fullscreenEnabled && frame.requestFullscreen ? '<button class="mvB gold big" type="button" data-m="expand">'
        + t('Full screen', 'Pantalla completa')
        + '</button>' : '') +
      '<button type="button" class="mvB big" data-m="dismiss">' + t('Back to movie', 'Volver a la película') + '</button>';
    air.querySelector('[data-m="send"]').hidden = !(external && mediaURL && canTV());
    if (!air.open) air.showModal();
    wakeLabel();
  }
  // Don't send a fresh, unbuffered element or a pending seek to the receiver.
  // The second tap gives WebKit a new user activation once playback is ready.
  let preparing = false, decoded = false;
  function readyForTV() {
    return nativeActive() && !initialSeek && !video.seeking && !video.error && !video.ended &&
      video.readyState >= 2 && decoded;
  }
  function refreshPreparation() {
    if (!preparing || !nativeActive() || onTV()) return;
    const ready = readyForTV();
    updateTVButton();
    const key = box.querySelector('.mvI [data-m="tv"]');
    if (key) key.innerHTML = ic('tv') + tvLabel();
    const hint = box.querySelector('#mvTip');
    if (hint) hint.textContent = ready
      ? t('Video ready. Tap Choose TV to connect.', 'Video listo. Toca Elegir TV para conectar.')
      : t('Let the video start here first. Press Play if paused.', 'Espera a que empiece el video aquí. Si está en pausa, pulsa ▶.');
  }
  function start(u) {
    localCheck.cancel();
    clearStall(); startupExpired = decoded = false;
    initialSeek = true;
    video.src = u;
    playVideo();
  }
  function playVideo() {
    const my = turn;
    video.play()?.catch(e => {
      if (my !== turn || !nativeActive() || video.ended || pauseByUser || decoded && !video.paused) return;
      if (e.name === 'NotAllowedError') say('<button class="mvGo" data-m="go" aria-label="'
        + t('Play', 'Reproducir')
        + '">'
        + ic('play')
        + '</button>');
      else if (handoff && !tv && e.name !== 'AbortError' && !nextTVSource()) restoreFrame(true);
    });
  }
  function load(n, plain) {
    if (frameOn || !film?.src) return;
    clearStall();
    const s = film?.src[n]; at = n; const my = ++turn; clearTimeout(wait);
    if (!s || !navigator.onLine) { turn++; resetRoute(); video.removeAttribute('src'); video.load(); say('<p>'
      + (navigator.onLine ? t('This movie did not open. Try again in a little while.', 'Esta película no abrió. Intenta de nuevo en un ratito.')
        : t('No internet. Movies need a connection.', 'No hay internet. Las películas necesitan conexión.'))
      + '</p><button class="mvB gold" data-m="again">'
      + t('Try again', 'Intentar de nuevo')
      + '</button>'); return; }
    say('<i class="mvZ"></i><p>'
      + (n ? t('That copy did not play. Trying another one…', 'Esa copia no abrió. Probando otra…') : t('Opening…', 'Abriendo…'))
      + '</p>');
    playbackMode();
    viaPlain = !!plain || !real.has(s); start(viaPlain ? BASE + path(s) : real.get(s).u);
    // Resolve redirects early, but never reload a video under an open picker.
    if (viaPlain && !plain) find(s).then(u => {
      if (u && my === turn && !tv && pickerTurn !== my && !document.hidden && !onTV() && video.remote?.state !== 'connecting'
          && video.readyState < 1 && video.currentTime < 1) { viaPlain = false; start(u); }
    });
    watchLocalStart();
  }
  function watchLocalStart() {
    const my = turn;
    clearTimeout(wait);
    wait = setTimeout(function inspect() {
      if (my !== turn || tv || frameOn || !nativeActive() || decoded || video.ended) return;
      if (document.hidden || wantsRoute()) {
        wait = setTimeout(inspect, 5000);
        return;
      }
      if (video.paused || pauseByUser) {
        say('<button class="mvGo" data-m="go" aria-label="' + t('Play', 'Reproducir') + '">' + ic('play') + '</button>');
        return;
      }
      if (video.currentTime > 1) resume = video.currentTime;
      next();
    },15000);
  }
  // While a movie is playing locally, offer a retry only after real loss of progress.
  // A receiver has its own clock and recovery logic.
  let localRecoveryAt = null;
  function showLocalRecovery() {
    localRecoveryAt = video.currentTime;
    mark(true);
    say('<p>' + t('Still buffering','El video sigue cargando') + '</p><button class="mvB gold" data-m="resumeLocal">' +
        t('Retry from here','Reintentar desde aquí') + '</button>');
  }

  // A resume can hang with HAVE_ENOUGH_DATA and no waiting event. Give a
  // local player one small buffered seek, then offer a checkpoint reload.
  const localCheck = window.KWMovieResume({
    position: () => video.currentTime,
    active: () => nativeActive() && !tv && !wantsRoute() && !mirroring &&
      !document.hidden && !pauseByUser && !video.paused && !video.ended &&
      !video.error && !video.seeking && !initialSeek && decoded,
    probe(from) {
      const ranges = video.buffered;
      if (!ranges || !navigator.onLine) return;
      for (let i = 0; i < ranges.length; i++) {
        if (ranges.start(i) <= from && ranges.end(i) > video.currentTime + 0.25) {
          try { video.currentTime += 0.1; } catch (_) {}
          return;
        }
      }
    },
    stalled: showLocalRecovery
  });
  let localStall = 0;
  function clearStall() {
    localRecoveryAt = null;
    clearTimeout(localStall); localStall = 0;
    if (msg.querySelector('[data-m="resumeLocal"]')) say('');
  }
  function localWait() {
    if (localStall || !decoded || !nativeActive() || tv || video.paused || video.ended || wantsRoute()) return;
    const from = video.currentTime, my = turn;
    localStall = setTimeout(() => {
      localStall = 0;
      if (my !== turn || !nativeActive() || tv || video.paused || video.ended || document.hidden ||
          video.error || wantsRoute() || Math.abs(video.currentTime - from) > 0.25 || video.readyState >= 3) return;
      showLocalRecovery();
    },12000);
  }
  const next = () => { if (!viaPlain) load(at, true); else load(at
    + 1); }; // the same file by the normal address first, then another copy
  function play(f) {
    if (film === f && nativeActive() && !video.error) { restore(); return; }
    if (mirroring) setMirror(false);
    mark(true); autoPauseAt = 0; controlTouch = 0;
    if (frameOn) stopFrame();
    try { if (window.KWApp?.playing()) KWApp.toggle(); } catch (_) {}
    background = null; lostTV = pauseByUser = false; screenOn(false); openPlayer();
    film = f; syncMovieLink(); resume = 0; resetRoute(); dismissAir(); info(); box.querySelector('.mvI').scrollTop = 0; load(0); if (navigator.onLine) f.src.slice(1).forEach(s => void find(s));
  }
  // Treat a drastically short runtime as incomplete, even if WebKit fires ended.
  function shortStream() {
    return (!film?.ext || handoff) && film?.m >= 10 && video.duration > 0 && video.duration < film.m * 60 * .5;
  }
  function earlyEnd() {
    const position = tv?.position || video.currentTime || seen[film.id]?.t || 0;
    if (!shortStream() && !(tv && Number.isFinite(video.duration) && position > 5 && Math.max(position, video.currentTime) < video.duration - 20)) return false;
    if (tv) { clearTimeout(tv.timer); recordIssue(t('Video ended early', 'El video terminó antes de tiempo')); }
    const last = Math.max(position, seen[film.id]?.t || 0);
    if (last >= 5) {
      seen[film.id] = { t: Math.round(last), d: shortStream() ? film.m * 60 : Math.round(video.duration), at: Date.now(),
        ...(film.ext ? {lang:extLang} : {}) };
      keep();
    }
    const other = !film.ext && film.src.length > 1;
    say('<p>' + t('The stream ended early.', 'El video terminó antes de tiempo.') + '</p>' +
      '<button class="mvB gold" data-m="resumeStream">' +
      (other ? t('Try another copy', 'Probar otra copia') : t('Try again', 'Intentar de nuevo')) + '</button>');
    return true;
  }
  function reopenStream() {
    if (!nativeActive() || !video.ended) return;
    const pos = seen[film.id]?.t || 0;
    resume = Math.max(0, pos - 3);
    if (film.ext) start(mediaURL);
    else if (film.src.length > 1) load((at + 1) % film.src.length);
    else load(at, !viaPlain);
  }
  function mark(force) {
    if (!film || (!nativeActive() && !(frameOn && film.ext))) return;
    const native = nativeActive();
    const c = native ? moviePosition() : frameTime;
    const d = native ? (shortStream() ? film.m * 60 : video.duration)
      : (film.m >= 10 && frameDuration < film.m * 30 ? film.m * 60 : frameDuration);
    if (!Number.isFinite(c) || c < 5 || (native && (video.ended || initialSeek))) return;
    if (native && shortStream() && seen[film.id]?.t >= video.duration - 2 && c < seen[film.id].t) return;
    if (!force && Date.now() - saved < 4000 && seen[film.id]) return;
    saved = Date.now();
    if (Number.isFinite(d) && d > 0 && c > d - Math.min(12, d * .02)) delete seen[film.id];
    else seen[film.id] = {t: Math.round(c), d: Number.isFinite(d) ? Math.round(d) : 0, at: saved,
      ...(film.ext ? {lang:extLang} : {})};
    keep();
  }
  // Reposition the same player without removing its video or the provider frame.
  // An iframe's own AirPlay route isn't visible to the outer document.
  function close() {
    if (mirroring) { setMirror(false); info(); return; }
    if (folded) { restore(); return; }
    if (wantsTV() || (lostTV && tv?.started) || (frameOn && !handoff && (film?.ext || externalAir || framePlaying || awakeWanted))) {
      minimize(); return;
    }
    stopMovie();
  }
  function stopMovie() {
    mark(true); dismissAir();
    box.classList.remove('on'); box.hidden = true; document.body.classList.remove('mv-open');
    fold(false);
    if (mirroring) setMirror(false);
    if (frameOn) stopFrame(); else resetSource();
    film = null; syncMovieLink(); keys(false);
    paint();
  }
  function paintOn() { const o = view.querySelector('#mvOn'); if (o) o.innerHTML = film && folded && onTV() ? '<button class="mvTv" data-'
    + (film.ext ? 'ext' : 'film')
    + '="'
    + film.id
    + '">'
    + ic('tv')
    + '<span><small>'
    + t('On the TV', 'En la TV')
    + '</small><b>'
    + esc(pick(film.t))
    + '</b></span></button>' : ''; }
  // WebKit and Remote Playback may announce the same route. Keep only one
  // session. Keep the checkpoint separate from the connection and its timers.
  let route = null, retry = false, tv = null, initialSeek = false;
  function moviePosition() {
    const now = video.currentTime;
    if (!tv) return now;
    // A receiver can reset the clock before notifying us of the disconnect.
    // A real seek or a deliberate restart replaces the checkpoint instead.
    if (initialSeek || !Number.isFinite(now) || (now < 5 && tv.position > 10 && Date.now() - controlTouch > 1500)) return tv.position;
    if (!video.seeking) tv.position = now;
    return now;
  }
  function restoreCheckpoint() {
    if (!tv || initialSeek || video.error || video.ended || video.seeking) return;
    if (tv.position > 10 && video.currentTime < 5 && Date.now() - controlTouch > 1500) {
      try { video.currentTime = tv.position; } catch (_) {}
    }
  }
  // Mirroring is started by the user in Control Center. Keep the video inline
  // and keep its existing browsing context, position and chosen language.
  let mirroring = false, restoreWake = false;
  const mirrorExit = document.createElement('button');
  mirrorExit.type = 'button'; mirrorExit.className = 'mvK mvMirrorExit';
  mirrorExit.dataset.m = 'exitMirror'; mirrorExit.hidden = true;
  box.appendChild(mirrorExit);
  function mirrorButton() {
    return '<button class="mvB big" type="button" data-m="mirror">' + ic('tv') +
      t('Roku · Screen Mirroring', 'Roku · Duplicar pantalla') + '</button>';
  }
  function mirrorGuide() {
    air.innerHTML = '<h2 id="mvAirTitle">' + ic('tv') + ' Roku</h2>' +
      '<p>'
        + t('If AirPlay is active, switch back to iPhone first.', 'Si AirPlay está activo, vuelve a seleccionar el iPhone.')
        + '</p>' +
      '<p>' + t('1. Tap Prepare screen. Swipe down from the top right and tap Screen Mirroring (two overlapping rectangles).',
                '1. Toca Preparar pantalla. Desliza hacia abajo desde la esquina superior derecha y toca Duplicar pantalla (dos rectángulos).')
                  + '</p>' +
      '<p>'
        + t('2. Select your Roku. Return here, turn the phone sideways and press Play. Leave the video inline, without tapping AirPlay.',
                '2. Elige tu Roku. Vuelve aquí, gira el iPhone y pulsa ▶. Deja el video aquí sin tocar AirPlay ni pantalla completa.')
                  + '</p>' +
      '<p>' + t('Your entire screen is shared. Leave your phone unlocked. Some providers block mirroring.',
                'Se comparte toda la pantalla. Deja el iPhone desbloqueado. Algunas fuentes bloquean la duplicación.') + '</p>' +
      '<button class="mvB gold big" type="button" data-m="startMirror">' + t('Prepare screen','Preparar pantalla') + '</button>' +
      '<button class="mvB big" type="button" data-m="dismiss">' + t('Cancel','Cancelar') + '</button>';
    if (!air.open) air.showModal();
  }
  function setMirror(on) {
    if (mirroring === on) return;
    if (on && (onTV() || route?.loss || video.remote?.state === 'connecting')) {
      mirrorGuide();
      const first = air.querySelector('p');
      first.textContent = t('Select iPhone in AirPlay before continuing.', 'Selecciona el iPhone en AirPlay antes de continuar.');
      return;
    }
    dismissAir();
    mirroring = on;
    if (on) {
      restoreWake = awakeWanted;
      if (folded) fold(false);
      if (nativeActive()) {
        mark(true);
        const pending = initialSeek;
        resetRoute(); initialSeek = pending;
        lostTV = false; decoded = video.readyState >= 2 && !pending;
      }
      else { frameCheck.cancel(); }
    }
    try { video.disableRemotePlayback = on; } catch (_) {}
    video.setAttribute('x-webkit-airplay', on ? 'deny' : 'allow');
    box.classList.toggle('mvMirror', on);
    mirrorExit.textContent = t('Exit', 'Salir') + ' ×';
    mirrorExit.hidden = !on;
    screenOn(on || restoreWake);
    if (!on && framePlaying && !handoff) trackFrame(true);
    if (!on) updateTVButton();
  }
  function providerState() {
    const mode = mediaURL ? t('Direct video available.', 'Video directo disponible.') :
      t('No direct stream reported.', 'La fuente no ha enviado un enlace de video.');
    return mode
      + ' '
      + t('Only the external player can see its AirPlay status.', 'Solo el reproductor externo puede ver el estado de su AirPlay.');
  }
  const tvPage = () => 'tv.html?v=30&lang=' + (es() ? 'es' : 'en');
  function simplePlayerLink() {
    const url = tvPage() + '&film=' + encodeURIComponent(film.id);
    return '<a class="mvB big" href="' + esc(url) + '" data-m="testTV">' +
      t('Open in simple TV player', 'Abrir en reproductor simple para TV') + '</a>';
  }
  function testTVLink() {
    return '<a class="mvB big" href="' + tvPage() + '" data-m="testTV">' +
      t('Test AirPlay · 3 min', 'Probar AirPlay · 3 min') + '</a>';
  }
  function tvDetails() {
    let issue = tv?.issue;
    if (!issue) try { issue = sessionStorage.getItem('kw.tv.' + film.id); } catch (_) {}
    const state = frameOn && !handoff ? '<span id="mvProviderState">' + providerState() + '</span>'
      : onTV() && video.paused ? t('Paused on TV', 'En pausa en la TV')
      : onTV() && route?.resumeFrom != null ? t('Resuming on TV…', 'Reanudando en la TV…')
      : onTV() ? route?.started ? t('Playing on TV', 'Reproduciendo en la TV') : t('TV selected. Waiting for playback…', 'TV seleccionada. Esperando el video…')
      : lostTV ? t('AirPlay disconnected','AirPlay se desconectó') :
        t('Device player · waiting for AirPlay', 'Reproductor del dispositivo · en espera de AirPlay');
    return (onTV() ? '' : mirrorButton())
      + (film.src && !frameOn ? simplePlayerLink() : '')
      + tvModeButton()
      + '<details class="mvN"><summary>'
      + t('TV status', 'Estado de TV')
      + '</summary><span id="mvRouteLabel">'
      + state
      + '</span>' +
      '<div id="mvIssue">' + esc(issue || '') + '</div>' +
      testTVLink() + '</details>';
  }
  // Record only an observation and the movie time in this tab. No URLs or device info.
  function recordIssue(reason) {
    if (!tv) return;
    const sec = Math.floor(tv.position);
    tv.issue = t('Last interruption at ', 'Última interrupción en ') + Math.floor(sec / 60) + ':' +
      String(sec % 60).padStart(2, '0') + ' · ' + reason +
      (navigator.onLine === false ? t(' · Offline', ' · Sin internet') : '') +
      (document.hidden ? t(' · Page hidden', ' · Página en segundo plano') : t(' · Page visible', ' · Página visible'));
    try { sessionStorage.setItem('kw.tv.' + film.id, tv.issue); } catch (_) {}
    const el = box.querySelector('#mvIssue');
    if (el) el.textContent = tv.issue;
  }
  function clearConnection() {
    clearTimeout(route?.timer); clearTimeout(route?.loss); route = null; retry = false; pickerTurn = -1; pickerUntil = 0; resumeRouteUntil = 0;
  }
  function resetRoute() {
    localCheck.cancel();
    clearConnection(); preparing = decoded = false;
    clearTimeout(tv?.timer); clearTimeout(tv?.stall); tv = null; initialSeek = false;
  }
  function canResumeTV() {
    return onTV() && !pauseByUser && !video.ended && !window.KWApp?.playing?.() && navigator.audioSession?.state !== 'interrupted';
  }
  function restartStream() {
    localCheck.cancel();
    // A terminal MediaError needs a fresh load. Keep the same element, URL and time.
    clearTimeout(tv.timer);
    clearTimeout(tv.stall); tv.stall = 0;
    resume = tv.position;
    decoded = false; initialSeek = true;
    video.load();
    if (canResumeTV()) { playVideo(); watchStall(); }
  }
  const canRetry = () => (tv.tries || 0) < (handoff ? 2 : 6);
  function countTry() { tv.tries = (tv.tries || 0) + 1; tv.triedAt = tv.position; }
  // A WebKit 'stalled' event alone doesn't mean playback stopped. A receiver
  // can be advancing normally while Safari is no longer downloading segments.
  function watchStall() {
    if (!tv || tv.stall || !canResumeTV() || video.paused || video.error) return;
    const session = tv, from = video.currentTime, since = Date.now();
    tv.stall = setTimeout(() => {
      session.stall = 0;
      if (tv !== session) return;
      checkRoute();
      if (tv !== session || !canResumeTV() || video.paused || video.error || video.ended) return;
      const moving = Math.abs(video.currentTime - from) > .25;
      // A timer suspended by iOS cannot tell whether the TV froze. Sample again.
      if (moving || document.hidden || Date.now() - since > 24000 || video.seeking || navigator.onLine === false) {
        if (moving) { moviePosition(); tv.waiting = false; tv.nudged = false; }
        watchStall(); return;
      }
      if (!tv.waiting && video.readyState >= 3) {
        // A healthy receiver can stop reporting times. Offer help without
        // interrupting the route or reloading media behind the user's back.
        if (route?.resumeFrom != null) retryHint();
        watchStall();
        return;
      }
      if (!tv.nudged) {
        tv.nudged = true;
        playVideo(); watchStall(); return;
      }
      // A receiver can buffer or stop reporting time without losing the route.
      // Reload only for a media error or after the viewer taps Reconnect TV.
      if (tv.failed) return;
      tv.failed = true;
      recordIssue(t('Playback stalled', 'El video se trabó'));
      updateTVButton();
      const tip = box.querySelector('#mvTip');
      if (tip) tip.textContent = t('If playback stopped, tap Reconnect TV.', 'Si se detuvo, toca Reconectar TV.');
      const button = box.querySelector('.mvI [data-m="tv"]');
      if (button) button.innerHTML = ic('tv') + tvLabel();
    }, 12000);
  }
  function clearTVWarning() {
    if (tv.failed && !video.error) {
      tv.failed = false; updateTVButton();
      const button = box.querySelector('.mvI [data-m="tv"]');
      if (button) button.innerHTML = ic('tv') + tvLabel();
      const tip = box.querySelector('#mvTip');
      if (tip) tip.textContent = onTV() ? (route?.started ? t('Playing on TV', 'Reproduciendo en la TV') : t('Waiting for playback…','Esperando el video…')) : '';
    }
  }
  function steady() {
    if (!tv) return;
    if (tv.tries && !video.paused && tv.position > tv.triedAt + 60) tv.tries = 0;
    if (onTV()) watchStall();
  }
  function retryNetwork() {
    if (!tv?.failed || !tv.allowRetry || !canRetry() || video.error?.code !== 2 || !canResumeTV() || navigator.onLine === false) return;
    countTry();
    restartStream();
  }
  function streamFailed() {
    clearTimeout(wait);
    const code = video.error.code;
    const reason = [null, t('Video request cancelled', 'Carga de video cancelada'),
      t('Video network error', 'Error de red del video'), t('Video decoding error', 'Error al decodificar el video'),
      t('Source unavailable', 'Fuente no disponible')][code] || t('Video error', 'Error de video');
    recordIssue(reason);
    tv.allowRetry = !pauseByUser && (!video.paused || !autoPauseAt || Date.now() - autoPauseAt < 1500 || resumeRouteUntil > Date.now());
    tv.failed = true;
    clearTimeout(tv.timer);
    if (code === 2 && canRetry()) tv.timer = setTimeout(retryNetwork, film.src ? Math.min(1500 * 2 ** (tv.tries || 0), 15000) : 1500);
    updateTVButton();
    const button = box.querySelector('.mvI [data-m="tv"]');
    if (button) button.innerHTML = ic('tv') + tvLabel();
    const tip = box.querySelector('#mvTip');
    if (tip) tip.textContent = reason
      + '. '
      + t('Position saved. Tap Reconnect if playback does not resume.', 'Posición guardada. Toca Reconectar si la película no continúa.');
  }
  addEventListener('online', () => { retryNetwork(); watchStall(); });
  function retryHint() {
    retry = true;
    const tip = box.querySelector('#mvTip');
    if (tip) tip.textContent = t('If the movie did not start on your TV, tap the TV button to retry.', 'Si la película no empezó en la TV, toca el botón de TV para volver a intentar.');
  }
  // Some receivers change the wireless flag without a matching event. Reconcile
  // on media events too, using the same grace period for a temporary loss.
  function checkRoute() {
    if (!nativeActive() || mirroring) return;
    if (onTV() !== !!route || (route?.loss && onTV())) onRoute();
  }
  function onRoute() {
    if (mirroring || !nativeActive()) return;
    if (onTV()) {
      localCheck.cancel();
      clearStall(); preparing = false;
      if (route) {
        if (route.loss) {
          clearTimeout(route.loss); route.loss = 0; restoreCheckpoint();
          if (route.resumeAfterGap && video.paused && canResumeTV() && !video.error &&
              Date.now() - controlTouch > 1000) playVideo();
          route.resumeAfterGap = false;
          watchStall();
        }
        return;
      }
      if (!tv) tv = { position: resume || video.currentTime || seen[film.id]?.t || 0 };
      tv.connectedAt = Date.now();
      restoreCheckpoint();
      clearTimeout(wait);
      const session = route = { from: Math.max(video.currentTime || 0, tv.position || 0), started: false };
      // Also cover the system picker's own button in the video controls.
      const picked = (pickerTurn === turn && pickerUntil > Date.now() || decoded && !lostTV) && autoPauseAt > 0 &&
        Date.now() - autoPauseAt < 2500 && Date.now() - controlTouch > 1200;
      const rejoin = ((lostTV && Date.now() < resumeRouteUntil) || picked) && video.paused && !pauseByUser && !video.ended;
      resumeRouteUntil = 0;
      lostTV = retry = false; pickerUntil = 0;
      screenOn(!!film.src && !video.paused); setPlaybackMode(); keys(true); syncPlayback(true);
      say(''); info(); paintOn();
      const tip = box.querySelector('#mvTip');
      if (tip) tip.textContent = t('TV selected. Waiting for playback…', 'TV seleccionada. Esperando el video…');
      if (video.error) {
        if (rejoin) retryNetwork();
        return;
      }
      watchStall();
      if (rejoin && canResumeTV()) {
        playVideo();
      } else recoverTV();
      session.timer = setTimeout(() => {
        if (session !== route) return;
        checkRoute();
        if (onTV() && !session.started && !video.paused) retryHint();
      }, 18000);
      return;
    }
    if (!route || route.loss) return;
    // WebKit can drop its wireless flag briefly as the receiver takes over.
    // Don't pause, swap the source or destroy the session on the first edge.
    const session = route;
    session.resumeAfterGap = !pauseByUser && (!video.paused || (autoPauseAt > 0 &&
      Date.now() - autoPauseAt < 800 && Date.now() - controlTouch > 1200));
    session.loss = setTimeout(() => {
      if (session !== route || !nativeActive()) return;
      if (onTV()) { onRoute(); return; }
      session.loss = 0;
      finishDisconnect();
    }, session.started ? 1400 : 3000);
  }
  function finishDisconnect() {
    mark(true);
    const dropped = !route.started && !tv?.started && !video.ended;
    lostTV = !!route && !video.ended;
    const playingAtLoss = route.resumeAfterGap || !video.paused || (autoPauseAt && Date.now() - autoPauseAt < 1500);
    clearConnection();
    if (tv) { tv.interrupted = false; clearTimeout(tv.stall); tv.stall = 0; }
    if (film.src) screenOn(false);
    if (lostTV && tv && !tv.failed) {
      recordIssue(tv.waiting ? t('TV disconnected while buffering', 'TV desconectada durante la carga')
        : t('TV disconnected', 'TV desconectada'));
    }
    if (lostTV && playingAtLoss && !pauseByUser) {
      resumeRouteUntil = Date.now() + 60000;
      if (!video.paused) video.pause();
    }
    info(); paintOn();
    if ((handoff ? tvSources.length > 1 : film.src?.length > 1) && (dropped || tv?.failed)) {
      const tip = box.querySelector('#mvTip');
      if (tip) tip.textContent = t('TV disconnected. Try the next stream for this movie.', 'La TV se desconectó. Prueba otra fuente de esta película.');
    } else if (dropped && !tv?.failed) {
      retryHint();
      if (handoff) {
        const tip = box.querySelector('#mvTip');
        if (tip) tip.textContent = t('TV disconnected. Try another server or Roku screen mirroring below.', 'La TV se desconectó. Prueba otro servidor o Duplicar pantalla en Roku.');
      }
    }
    else if (lostTV) {
      const hint = box.querySelector('#mvTip');
      if (hint) hint.textContent = t('TV disconnected. Tap Reconnect to continue here.', 'TV desconectada. Toca Reconectar para continuar aquí.');
    }
  }
  function setRouteText(text) {
    for (const id of ['#mvRouteLabel', '#mvTip']) {
      const node = box.querySelector(id);
      if (node) node.textContent = text;
    }
  }

  function routeProgress() {
    if (!route || !tv || !onTV() || initialSeek || video.seeking || video.paused || video.error) return;
    if (route.started && route.resumeFrom == null) return;
    if (video.currentTime <= (route.resumeFrom ?? route.from) + 0.5) return;
    route.resumeFrom = null;
    route.started = tv.started = true;
    clearTimeout(route.timer);
    retry = false;
    setRouteText(t('Playing on TV', 'Reproduciendo en la TV'));
  }
  function cast() {
    if (!film) return;
    if (frameOn && !handoff && (!mediaURL || !canTV())) {
      askSource(); showAir(); return;
    }
    if (!canTV()) { showAir(); return; }
    playbackMode(); pauseByUser = false;
    if (frameOn && !handoff) useProviderVideo();
    if (route?.loss && !onTV()) return;
    if (lostTV && (!tv?.started || tv?.failed) && nextTVSource()) return;
    if (lostTV && !handoff && film.src?.length > 1 && (!tv?.started || tv?.failed)) {
      const pos = moviePosition() || tv?.position || 0;
      resetRoute(); lostTV = false; background = null; resume = pos;
      preparing = true;
      load((at + 1) % film.src.length);
      info(); refreshPreparation();
      return;
    }
    if (nativeActive() && tv) {
      if (lostTV) resumeRouteUntil = Date.now() + 60000;
      if (video.error || tv.failed) {
        tv.tries = 0; tv.nudged = false;
        restartStream();
        if (onTV()) return;
      } else restoreCheckpoint();
    }
    if (!nativeActive() || video.error) {
      if (handoff && !tv) restoreFrame(true);
      else showAir(t('Start the video before choosing a TV.', 'Inicia el video antes de elegir una TV.'));
      return;
    }
    if (!onTV()) {
      // Keep a working source stable. Only change copies after a failed connection.
      if (retry && !tv?.started && !film.ext && !readyForTV()) {
        resume = video.currentTime || resume;
        const direct = real.get(film.src[at])?.u;
        if (viaPlain && direct) load(at);
        else if (film.src.length > 1) load((at + 1) % film.src.length);
        else if (!viaPlain) load(at, true);
        else playVideo();
      } else if (!lostTV && video.paused && !video.ended) playVideo();
    }
    if (!nativeActive()) return;
    retry = false;
    if (canTV() && !onTV() && !readyForTV()) {
      preparing = true;
      if (lostTV && video.paused && !video.ended) playVideo();
      refreshPreparation();
      return;
    }
    preparing = false;
    const my = pickerTurn = turn;
    if (!onTV()) pickerUntil = Date.now() + 15000;
    const failed = e => {
      if (my !== turn) return;
      pickerUntil = 0;
      if (box.hidden || onTV() || e?.name === 'AbortError' || e?.name === 'NotAllowedError') return;
      showAir(t('The TV picker is unavailable. Make sure AirPlay is enabled on the TV.', 'No se pudo abrir el selector de TV. Revisa que AirPlay esté activado en la TV.'));
    };
    // The system picker requires the original tap, before any awaited work.
    try {
      if (hasPicker()) {
        video.webkitShowPlaybackTargetPicker();
        if (near === false && !onTV()) {
          const tip = box.querySelector('#mvTip');
          if (tip) tip.textContent = t('No TV detected yet. Check the TV’s AirPlay setting and connect both devices to the same Wi-Fi.',
              'Aún no se detecta una TV. Activa AirPlay en la TV y conecta ambos dispositivos al mismo Wi-Fi.');
        }
      }
      else video.remote.prompt().catch(failed);
    } catch (e) { failed(e); }
  }
  box.addEventListener('change', e => {
    if (e.target.closest('[data-prefer-mixdrop]')) {
      preferMixdrop = e.target.checked;
      try { localStorage.setItem(preferKey, preferMixdrop ? '1' : '0'); } catch (_) {}
      return;
    }
    const server = e.target.closest('[data-server]');
    if (server) {
      const next = Number(server.value);
      if (onTV()) { server.value = String(serverIndex); return; }
      return changeServer(next);
    }
    const sSel = e.target.closest('[data-ext-s]'), eSel = e.target.closest('[data-ext-e]');
    if ((!sSel && !eSel) || !film || film.kind !== 's') return;
    if (sSel) { extS = +sSel.value || 1; extE = 1; } else extE = +eSel.value || 1;
    openExtFrame(); infoExt();
  });
  box.addEventListener('click', e => {
    const el = e.target.closest('[data-ext-lang]');
    if (el && film?.ext) {
      if (extLang === el.dataset.extLang) return;
      mark(true);
      extLang = el.dataset.extLang;
      selectInitialServer(film);
      openExtFrame();
      infoExt();
      return;
    }
    const chip = e.target.closest('[data-audio]');
    if (chip) return setAudioFilter(chip.dataset.audio);
    const entry = e.target.closest('[data-play-here]');
    if (entry) {
      const provider = frameProvider(entry.dataset.playHere);
      if (provider) openFrame(provider);
      return;
    }
    const b = e.target.closest('[data-m]'); if (!b) return;
    const m = b.dataset.m; if (m === 'dismiss') dismissAir();
    else if (m === 'fold') folded ? restore() : minimize();
    else if (m === 'stop') stopMovie();
    else if (m === 'awake') {
      const want = !wake || wake.released;
      if (frameOn && !handoff) allowIdle = !want;
      screenOn(want);
    }
    else if (m === 'expand') expandPlayer();
    else if (m === 'send') { dismissAir(); cast(); }
    else if (m === 'mirror') mirrorGuide();
    else if (m === 'startMirror') setMirror(true);
    else if (m === 'exitMirror') { setMirror(false); info(); }
    else if (m === 'testTV') {
      mark(true);
      if (nativeActive()) pauseMovie();
      else { command('pause'); trackFrame(false); }
    }
    else if (m === 'return') restoreFrame(false);
    else if (m === 'back') close();
    else if (m === 'cast') { dismissAir(); cast(); }
    else if (m === 'tv') {
      if (b.classList?.contains('tv') && !hasPicker() && !onTV() && !frameOn) showAir();
      else cast();
    }
    else if (m === 'again') load(0);
    else if (m === 'alternate' && preferences === defaultServers) changeServer(0);
    else if (m === 'server') changeServer();
    else if (m === 'hideRetry') clearHelp();
    else if (m === 'reloadMovie') reloadExternal();
    else if (m === 'resumeFrame') retryFrame();
    else if (m === 'resumeStream') reopenStream();
    else if (m === 'resumeLocal' && nativeActive() && !tv && !wantsRoute()) {
      mark(true); resume = video.currentTime || seen[film.id]?.t || 0; pauseByUser = false;
      if (handoff) {
        if (!nextTVSource()) {
          say(''); start(mediaURL);
          const current = turn;
          wait = setTimeout(() => { if (current === turn) checkStartup(); },18000);
        }
      } else if (film.src.length > 1) load((at + 1) % film.src.length);
      else load(at, !viaPlain);
    }
    else if (m === 'go') {
      say(''); pauseByUser = false; playVideo();
      if (!frameOn && !decoded) watchLocalStart();
    } else if (m === 'zero') { if (tv) tv.position = 0; resume = 0; video.currentTime = 0; delete seen[film.id]; keep(); video.play().catch(() => {}); info(); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !air.open && !folded && !box.hidden && !document.fullscreenElement) close(); });
  video.addEventListener('loadedmetadata', () => {
    if (!nativeActive()) return;
    // WebKit may repeat this event when AirPlay changes. Seek just once per load.
    if (!initialSeek) {
      if (tv && onTV() && Date.now() - tv.connectedAt < 5000) restoreCheckpoint();
      return;
    }
    initialSeek = false;
    const pos = resume || seen[film.id]?.t || 0;
    resume = 0;
    if (pos > 1 && (!Number.isFinite(video.duration) || pos < video.duration - 2)) {
      try { video.currentTime = pos; } catch (_) {}
    }
    syncPlayback(true);
  });
  for (const event of ['waiting', 'stalled']) video.addEventListener(event, () => {
    localWait();
    if (tv && onTV() && video.readyState < 3 && !video.seeking) { tv.waiting = true; watchStall(); }
  });
  video.addEventListener('playing', () => {
    if (!nativeActive()) return;
    if (handoff && !frameParked && video.readyState >= 2 && !video.paused) {
      frameParked = true;
      frame.src = 'about:blank';
    }
    clearStall(); decoded = true; checkRoute(); refreshPreparation();
    if (tv) {
      if (onTV() && Date.now() - tv.connectedAt < 5000) restoreCheckpoint();
      tv.waiting = false;
      watchStall();
      clearTVWarning();
    }
    say(''); clearTimeout(wait);
    try { if (window.KWApp?.playing()) KWApp.toggle(); } catch (_) {}
    pauseByUser = false; keys(true); syncPlayback(true);
    if (film.src && onTV()) screenOn(true);
  });
  video.addEventListener('error', () => {
    if (!nativeActive() || !video.error) return;
    checkRoute();
    mark(true);
    clearStall(); preparing = false;
    if (tv && (route || onTV() || tv.started || tv.position > 5 || video.error.code === 2)) { streamFailed(); return; }
    if (handoff) { if (!nextTVSource()) restoreFrame(true); return; }
    if (video.currentTime > 1) resume = video.currentTime;
    next();
  });
  let positionStamp = 0, autoPauseAt = 0, ownSession = false;
  function syncPlayback(force) {
    const s = navigator.mediaSession;
    if (!s || !nativeActive() || window.KWApp?.playing?.()) return;
    const state = video.ended ? 'none' : video.paused ? 'paused' : 'playing';
    try { if (s.playbackState !== state) s.playbackState = state; } catch (_) {}
    if (!force && Date.now() - positionStamp < 2000) return;
    const duration = video.duration;
    if (!(duration > 0 && Number.isFinite(duration))) return;
    positionStamp = Date.now();
    try {
      s.setPositionState?.({duration, position: Math.max(0, Math.min(video.currentTime || 0, duration)), playbackRate: video.playbackRate || 1});
    } catch (_) {}
  }
  function pauseMovie() {
    pauseByUser = true; background = null; resumeRouteUntil = 0;
    if (tv) { tv.interrupted = false; clearTimeout(tv.stall); tv.stall = 0; }
    video.pause(); mark(true); syncPlayback(true);
  }
  // Recover only a pause coincident with backgrounding. Never send audio to the
  // phone after route loss, or loop play() over an intentional lock-screen pause.
  function recoverTV() {
    const state = background;
    if (!state || state.turn !== turn || !state.interrupted || pauseByUser || !onTV()
        || !video.paused || video.ended || video.error || window.KWApp?.playing?.()) return;
    if (navigator.audioSession?.state === 'interrupted') return;
    const stage = document.hidden ? 'hidden' : 'visible';
    if (state[stage]) return;
    state[stage] = true;
    setPlaybackMode();
    video.play()?.catch(() => {
      if (turn !== state.turn || !video.paused) return;
      const hint = box.querySelector('#mvTip');
      if (hint) hint.textContent = t('Press Play to continue from your saved position.', 'Pulsa Reproducir para continuar desde donde quedaste.');
    });
  }
  function saveBeforeBackground() {
    if (!film) return;
    mark(true);
    frameCheck.cancel();
    localCheck.cancel();
    if (frameOn && !handoff) {
      if (!window.KWApp?.playing?.()) setPlaybackMode();
      return;
    }
    if (!wantsTV() || pauseByUser || video.ended) return;
    const justPaused = video.paused && Date.now() - autoPauseAt < 1000;
    if (video.paused && !justPaused) return;
    if (!background || background.turn !== turn || background.returned) {
      background = {turn, left:Date.now(), interrupted:justPaused};
    }
    setPlaybackMode(); syncPlayback(true); recoverTV();
  }
  function foreground() {
    if (!film || document.hidden) return;
    if (awakeWanted && !lockFree()) screenOn(true);
    if (frameOn && !handoff) {
      if (!window.KWApp?.playing?.()) setPlaybackMode();
      return;
    }
    if (!nativeActive()) return;
    checkRoute();
    if (startupExpired) { checkStartup(); return; }
    if (tv && video.error) retryNetwork();
    if (onTV()) {
      setPlaybackMode(); keys(true); syncPlayback(true); recoverTV();
      if (tv) { clearTimeout(tv.stall); tv.stall = 0; tv.nudged = false; }
      watchStall();
    }
    if (background) background.returned = true;
  }
  document.addEventListener('visibilitychange', () => document.hidden ? saveBeforeBackground() : foreground());
  addEventListener('pagehide', saveBeforeBackground);
  addEventListener('pageshow', foreground);
  function audioChanged() {
    const state = navigator.audioSession?.state;
    if (state === 'interrupted') {
      if (tv && onTV() && !pauseByUser && (!video.paused || Date.now() - autoPauseAt < 1500)) tv.interrupted = true;
      return;
    }
    if (tv?.interrupted && state === 'active') {
      tv.interrupted = false;
      if (video.paused && canResumeTV() && !video.error) {
        background = null;
        playVideo();
        return;
      }
    }
    recoverTV(); retryNetwork();
  }
  try { navigator.audioSession?.addEventListener?.('statechange', audioChanged); } catch (_) {}
  for (const event of ['pointerdown', 'keydown']) video.addEventListener(event, () => { controlTouch = Date.now(); });
  video.addEventListener('pause', () => {
    if (!nativeActive() || !video.paused) return;
    localCheck.cancel();
    clearStall();
    checkRoute();
    if (route && onTV() && !video.ended && !video.error) {
      setRouteText(t('Paused on TV', 'En pausa en la TV'));
    }
    mark(true); syncPlayback(true);
    if (tv) { clearTimeout(tv.stall); tv.stall = 0; tv.nudged = false; }
    if (film.src && onTV()) screenOn(false);
    if (Date.now() - controlTouch < 650 && !video.error && !lostTV) pauseByUser = true;
    if (pauseByUser || video.ended) { background = null; autoPauseAt = 0; return; }
    autoPauseAt = Date.now();
    if (tv && onTV() && navigator.audioSession?.state === 'interrupted') tv.interrupted = true;
    if (background && !background.returned && autoPauseAt - background.left < 1500) {
      background.interrupted = true; recoverTV();
    } else background = null;
  });
  video.addEventListener('play', () => {
    if (!nativeActive()) return;
    if (tv) tv.interrupted = false;
    pauseByUser = false; autoPauseAt = 0; syncPlayback(true);
    if (route && onTV() && decoded && !initialSeek) {
      route.resumeFrom = video.currentTime;
      setRouteText(t('Resuming on TV…', 'Reanudando en la TV…'));
      watchStall();
    } else if (decoded) localCheck.begin();
  });
  video.addEventListener('seeked', () => { mark(true); syncPlayback(true); refreshPreparation(); });
  video.addEventListener('canplay', refreshPreparation);
  video.addEventListener('timeupdate', () => {
    checkRoute();
    localCheck.progress();
    if (localRecoveryAt !== null && video.currentTime > localRecoveryAt + 0.25) clearStall();
    if (tv && video.readyState >= 3 && !video.paused) {
      tv.waiting = false;
      if (video.currentTime > tv.position + 0.25) {
        tv.nudged = false;
        clearTVWarning();
      }
    }
    mark(false); routeProgress(); steady(); syncPlayback(false);
  });
  video.addEventListener('ended', () => {
    if (!nativeActive() || !video.ended) return;
    resumeRouteUntil = 0; background = null; screenOn(false); syncPlayback(true);
    if (earlyEnd()) return;
    if (tv) { clearTimeout(tv.timer); clearTimeout(tv.stall); tv.stall = 0; tv.position = 0; tv.started = false; }
    delete seen[film.id]; keep();
    if (folded) { stopMovie(); return; }
    if (film.ext) return;
    const l = F.filter(f => f.in.includes(film.in[film.in.length - 1])), n = l[(l.indexOf(film) + 1) % l.length];
    if (document.fullscreenElement) document.exitFullscreen?.();
    try { video.webkitExitFullscreen?.(); } catch (_) {}
    say('<p>'
      + t('The end', 'Fin')
      + '</p><button class="mvB gold" data-film="'
      + n.id
      + '">'
      + ic('play')
      + t('Next: ', 'Sigue: ')
      + esc(pick(n.t))
      + '</button><button class="mvB" data-m="go">'
      + t('Watch again', 'Verla otra vez')
      + '</button>');
  });
  function availability(available) { near = available; updateTVButton(); }
  video.addEventListener('webkitplaybacktargetavailabilitychanged', e => availability(e.availability === 'available'));
  video.addEventListener('webkitcurrentplaybacktargetiswirelesschanged', onRoute);
  if (video.remote) {
    for (const n of ['connect', 'disconnect']) video.remote.addEventListener(n, onRoute);
    try { video.remote.watchAvailability?.(availability)?.catch(() => {}); } catch (_) {}
  }
  document.addEventListener('kw:music', () => { try { if (film && !video.paused && !wantsTV() && window.KWApp?.playing()) video.pause(); } catch (_) {} });
  /** While a movie plays, the lock screen and the headphones control the movie. The music takes them back by itself when a song starts. */
  function keys(on) {
    const s = navigator.mediaSession;
    // Music may have installed lock-screen handlers before a movie opened.
    // Release them for an embedded player even if no native movie played first.
    const embedded = frameOn && !handoff && film?.ext;
    if (!s || (!on && !ownSession && !embedded)) return;
    if (window.KWApp?.playing?.()) { ownSession = false; return; }
    ownSession = on;
    const actions = {
      play: () => { pauseByUser = false; if (tv && video.error && onTV()) restartStream(); else playVideo(); },
      pause: pauseMovie, stop: pauseMovie,
      seekbackward: () => { controlTouch = Date.now(); video.currentTime = Math.max(0, video.currentTime - 10); },
      seekforward: () => { video.currentTime = Math.min(video.duration || Infinity, video.currentTime + 10); },
      seekto: e => { controlTouch = Date.now(); video.currentTime = e.seekTime; }, previoustrack: null, nexttrack: null
    };
    for (const [name, fn] of Object.entries(actions)) try { s.setActionHandler(name, on ? fn : null); } catch (_) {}
    if (!on) {
      try { s.playbackState = 'none'; s.metadata = null; s.setPositionState?.(); } catch (_) {}
      return;
    }
    try {
      if (film) s.metadata = new MediaMetadata({ title: pick(film.t), artist: String(film.y), album: 'Kike World',
        artwork: [film.art ? { src: ART + encodeURIComponent(film.art) + '?width=500', sizes:'500x750', type:'image/jpeg' } :
          { src:'icon-512.png?v=kw1', sizes:'512x512', type:'image/png' }] });
    } catch (_) {}
  }

  let shown = false;
  new MutationObserver(() => {
    const visible = view.classList.contains('show');
    if (visible === shown) return;
    shown = visible;
    if (shown) {
      paint();
      view.scrollTop = 0;
    }
  }).observe(view, { attributes: true, attributeFilter: ['class'] });

  new MutationObserver(() => {
    if (shown && browser.languageChanged()) paint();
    if (film) info();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  const external = new Map(NEW.map(f => [f.id, f]));
  window.KWMovies = {
    strip() {
      const movies = NEW.filter(f => f.kind !== 's' && f.y === 2026);
      const series = NEW.filter(f => f.kind === 's' && f.plats.includes('nfx'));
      return rowNew(t('New movies from 2026', 'Películas nuevas de 2026'), movies.slice(0, 16))
        + rowNew(t('Popular series on Netflix', 'Series populares en Netflix'), series.slice(0, 16));
    },
    films: F,
    play: id => by[id] && play(by[id]),
    playNew(id) {
      const f = external.get(id);
      if (f) playExt(f);
    },
    extUrl(id) {
      const f = external.get(id);
      return f ? playerUrl(f, 'latino') : '';
    },
    video,
    get film() { return film?.id || ''; }
  };
  // Show the default view as soon as the player is ready, before other apps initialize.
  if (!location.hash || location.hash === '#movies') {
    view.classList.add('show');
    tab.setAttribute('aria-selected', 'true');
    // Only open saved titles. Never accept a remote player URL from a link.
    const link = new URLSearchParams(location.search);
    const id = link.get('movie');
    if (id && external.has(id)) playExt(external.get(id), link);
  }
})();
