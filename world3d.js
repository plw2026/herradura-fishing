/* 3D World — play one recording, draw both views from each decoded frame. */
(() => {
  'use strict';
  const clips = window.KWWorldClips;
  const commons = 'https://upload.wikimedia.org/wikipedia/commons/';
  const fileName = name => encodeURIComponent(name.replaceAll(' ', '_'));
  const txt = (en, es) => document.documentElement.lang.startsWith('es') ? es : en;
  const title = index => txt(clips[index].en, clips[index].es);
  const nextIndex = i => { do { i=(i+1)%clips.length; } while(clips[i].intense); return i; };
  const icon = {
    close: 'M6 6l12 12M18 6 6 18', play: 'M7 4v16l13-8Z',
    pause: 'M8 5v14M16 5v14', next: 'M5 5v14l11-7ZM19 5v14',
    again: 'M4 10a8 8 0 1 1 2 7M4 4v6h6',
    grid: 'M3 4h7v6H3zM14 4h7v6h-7zM3 14h7v6H3zM14 14h7v6h-7z',
    info: 'M12 11v5M12 7v.25M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    split: 'M2 5h20v14H2zM12 5v14', single: 'M2 5h20v14H2z',
    sound: 'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q6 6 0 12',
    mute: 'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
    motion: 'M12 2v4M12 18v4M2 12h4M18 12h4M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10',
    home: 'M3 10l9-7 9 7v10h-7v-6h-4v6H3z',
    rotate: 'M3 8q1-5 7-5M3 4v4h4M21 16q-1 5-7 5m7-1v-4h-4M7 14l7-8 4 4-7 8z'
  };
  const glyph = name => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icon[name] + '"/></svg>';
  const button = (id, label, shape, text = '') => '<button type="button" data-act="' + id +
    '" aria-label="' + label + '">' + (shape ? glyph(shape) : '') + text + '</button>';

  function streams(clip, player) {
    if(clip.local) return [clip.local+'.mp4?v=1'];
    const name = fileName(clip.file), path = clip.dir + '/' + name;
    const prefix = commons + 'transcoded/' + path + '/' + name + '.';
    if(clip.vr){return player.canPlayType('video/webm; codecs="vp9"') ? [prefix+'1080p.vp9.webm',prefix+'720p.vp9.webm',prefix+'480p.vp9.webm',prefix+'360p.mpeg4.mov'] : [prefix+'360p.mpeg4.mov',prefix+'720p.vp9.webm',prefix+'480p.vp9.webm'];}
    const standard = clip.original ? commons + path : prefix + '480p.vp9.webm';
    const small = prefix + '240p.vp9.webm';
    const mov = prefix + '360p.mpeg4.mov';
    return player.canPlayType('video/webm; codecs="vp9"') ?
      [standard, mov, small] : [mov, standard, small];
  }

  function poster(i) {
    if (document.body.hasAttribute('data-local-frames')) return 'frames/' + i + '.png';
    const c = clips[i]; if(c.local) return c.local+'.jpg?v=1'; const name=fileName(c.file);
    return 'https://thumb.wikimedia.org/wikipedia/commons/thumb/' + c.dir + '/' + name +
      (c.widePoster ? '/960px-' : '/330px-') + name + '.jpg';
  }

  function choices(container) {
    container.replaceChildren();
    clips.forEach((c, i) => {
      const b = document.createElement('button'), img = document.createElement('img');
      const caption = document.createElement('span');
      b.type = 'button';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.alt = '';
      img.onerror = () => { img.onerror = null; img.src = 'world3d-dolphins.jpg?v=1'; };
      img.src = poster(i);
      caption.textContent = title(i);
      const kind=document.createElement('small');
      kind.textContent=c.vr ? (c.animated?txt('360° • Original animated ride','360° • Paseo animado original'):txt('360° • Real footage','360° • Video real')):txt('POV • Fixed camera','POV • Cámara fija');
      if(c.intense)kind.textContent+=' · '+txt('Spooky · select only','Miedo · selección manual');
      b.dataset.kind=c.vr?'vr':'pov'; b.dataset.category=c.category||(/coaster|plunge|rush|race|twists|dips/i.test(c.en)?'rides':'nature');
      b.append(img, caption, kind);
      b.onclick = () => open(i);
      container.append(b);
    });
  }

  function credits(container) {
    const link = (label, url) => {
      const a = document.createElement('a');
      a.textContent = label;
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      return a;
    };
    const list = document.createElement('ol');
    const intro = document.createElement('p');
    intro.textContent = txt(
      '360° videos let you look around. Headset mode uses the same monoscopic panorama for each eye. POV videos have a fixed camera. Original animated experiences are made for Kike World; other footage is from Wikimedia Commons. Some videos are silent.',
      'Los videos 360° permiten mirar alrededor. El modo visor muestra el mismo panorama monoscópico a cada ojo. Los videos POV tienen cámara fija. Los paseos animados son originales de Kike World; los demás provienen de Wikimedia Commons. Algunos no tienen sonido.');
    for (const c of [...clips, {file:'Spinner dolphins underwater.jpg', by:'Oregon State University', license:'by-sa/2.0'}]) {
      const item = document.createElement('li');
      if(c.local){item.textContent=c.en+' · '+txt('Original animated experience by Kike World','Experiencia animada original de Kike World');list.append(item);continue;}
      const terms = 'CC ' + c.license.replace('/', ' ').toUpperCase();
      item.append(link(c.file, 'https://commons.wikimedia.org/wiki/File:' + fileName(c.file)),
        ' · ' + c.by + ' · ', link(terms, 'https://creativecommons.org/licenses/' + c.license + '/'));
      if (c.source) item.append(' · ', link(txt('Source', 'Fuente'), c.source));
      list.append(item);
    }
    container.append(intro, list);
  }

  let ui, video, canvas, ctx, lens, screenLock, resizeObserver, panorama, vrCanvas, vrFailed=false, vrMode=false;
  let index, sources, phase, attempt, seekTime, sequence = 0, failed = 0, auto = true;
  let single = false, split = false, panel = '', frameId = null, loadingTimer, fadeTimer, tick, seconds;
  const find = selector => ui.querySelector(selector);
  const control = key => find('[data-act="' + key + '"]');

  function mount() {
    ui = document.createElement('dialog');
    ui.id = 'kw3d';
    ui.setAttribute('aria-label', '3D World');
    ui.innerHTML =
      '<video playsinline webkit-playsinline preload="auto" disablepictureinpicture></video>' +
      '<canvas aria-hidden="true" hidden></canvas><canvas class="w3-vr" aria-hidden="true" hidden></canvas>' +
      '<div class="w3-tap"></div>' +
      '<div class="w3-head">' + button('exit', txt('Close','Cerrar'), 'close') +
        '<div class="w3-heading"><small>3D World <span class="w3-count"></span></small><strong></strong></div>' +
        button('motion',txt('Motion look','Mirar con movimiento'),'motion') + button('home',txt('Center view','Centrar vista'),'home') + button('sound','','mute') + button('lens','','split') + '</div>' +
      '<div class="w3-hint">' + glyph('rotate') + txt('Turn sideways for two views','Gira el teléfono para ver dos imágenes') + '</div>' +
      '<div class="w3-center">' +
        '<div class="w3-message" role="status"></div>' +
        '<div class="w3-actions">' +
        button('again',txt('Replay','Repetir'),'again') +
        button('main','','play') + button('next',txt('Next','Siguiente'),'next',txt('Next','Siguiente')) +
        '</div></div>' +
      '<div class="w3-foot">' +
        button('list',txt('Pick a video','Elegir video'),'grid',txt('Videos','Videos')) +
        button('auto',txt('Autoplay','Reproducción automática'),null,'Auto <i></i>') +
        button('credits',txt('Credits','Créditos'),'info') + '</div>' +
      '<div class="w3-track" aria-hidden="true"><div></div></div>' +
      '<div class="w3-panel" hidden><div class="w3-bar"><strong></strong>' +
        button('back',txt('Close','Cerrar'),'close') + '</div>' +
        '<div class="w3-filter" hidden></div><div class="w3-options"></div><div class="w3-sources"></div></div>';
    document.body.append(ui);
    video = find('video');
    video.playsInline = true;
    canvas = find('canvas');
    ctx = canvas.getContext('2d', { alpha: false });
    lens = control('lens'); vrCanvas=find('.w3-vr');
    try { panorama=window.KWPanorama?.(vrCanvas,video,find('.w3-tap'),on=>control('motion').setAttribute('aria-pressed',String(on)),()=>{vrFailed=true;resize();message(txt('360° unavailable on this device','360° no disponible en este dispositivo'));}); } catch(e){panorama=null;}
    control('motion').hidden=control('home').hidden=true;
    ui.addEventListener('cancel', event => {
      event.preventDefault();
      if (panel) showPanel(''); else close();
    });
    ui.addEventListener('keydown', event => {
      event.stopPropagation();
      if (event.key === ' ' && !panel && event.target === ui) {
        event.preventDefault(); toggle();
      }
    });
    ui.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      switch (b.dataset.act) {
        case 'exit': close(); break;
        case 'main': toggle(); break;
        case 'motion': panorama?.toggleMotion().then(on=>{if(!on) message(txt('Drag to look around','Arrastra para mirar alrededor'));reveal();}); break;
        case 'home': panorama?.reset(); reveal(); break;
        case 'sound': video.muted = !video.muted; sound(); reveal(); break;
        case 'lens': single = !single; resize(); reveal(); break;
        case 'list': case 'credits': showPanel(b.dataset.act); break;
        case 'back': showPanel(''); break;
        case 'auto': auto = !auto; syncAuto(); countdown(); break;
        case 'again': start(index); break;
        case 'next': if (finished()) start(nextIndex(index)); break;
      }
    });
    find('.w3-tap').onclick = () => {
      if(vrMode){if(find('.w3-tap').dataset.dragged)return;reveal();return;}
      if (phase === 'playing' || phase === 'paused') toggle();
      else reveal();
    };
    ui.addEventListener('focusin', reveal);
    ui.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') reveal(); });
    video.addEventListener('loadedmetadata', () => {
      if (!active()) return;
      if (seekTime > 0 && seekTime < video.duration) {
        try { video.currentTime = seekTime; } catch (_) {}
      }
      resize();
    });
    video.addEventListener('playing', () => {
      if (!active() || video.paused || !video.readyState) return;
      if (document.hidden || panel || phase === 'paused') return pause();
      if (!video.videoWidth && video.readyState >= 2) return recover();
      clearTimeout(loadingTimer);
      failed = 0;
      state('playing'); resize(); keepAwake();
    });
    video.addEventListener('pause', () => {
      if (active() && (phase === 'playing' || phase === 'loading') && video.paused && !video.ended && !video.error) pause();
    });
    video.addEventListener('waiting', () => {
      if (active() && !video.paused && !video.ended && phase === 'playing') {
        state('loading'); watchLoad();
      }
    });
    video.addEventListener('timeupdate', () => {
      if (!active() || !video.duration || !Number.isFinite(video.duration)) return;
      if (video.currentTime > 0) seekTime = video.currentTime;
      find('.w3-track div').style.width = 100 * video.currentTime / video.duration + '%';
    });
    video.addEventListener('ended', () => {
      if (!active() || !video.ended) return;
      clearTimeout(loadingTimer); stopFrames();
      state('ended'); countdown();
    });
    video.addEventListener('error', () => {
      if (active() && video.error && phase !== 'paused') recover();
    });
    window.addEventListener('resize', resize);
    if (window.ResizeObserver) {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(ui);
    }
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', close);
    window.addEventListener('hashchange', close);
  }

  function visibility() {
      if (!ui?.open) return;
      if (document.hidden) {
        clearTimeout(tick); release();
        if (!finished()) pause();
      } else {
        resize(); countdown();
      }

  }

  function sound() {
    const muted = video.muted;
    control('sound').setAttribute('aria-label', muted ? txt('Sound on','Activar sonido') : txt('Mute','Silenciar'));
    control('sound').innerHTML = glyph(muted ? 'mute' : 'sound');
  }

  function syncAuto() {
    control('auto').setAttribute('aria-pressed', String(auto));
  }

  function showPanel(key) {
    if (key && !finished()) pause();
    clearTimeout(tick);
    panel = key;
    find('.w3-panel').hidden = !key;
    for (const part of ['.w3-head', '.w3-foot', '.w3-center']) find(part).inert = !!key;
    if (key) {
      const list = key === 'list';
      find('.w3-bar strong').textContent = list ? txt('Pick a video','Elige un video') : txt('Credits','Créditos');
      const opts = find('.w3-options'), sources = find('.w3-sources');
      opts.hidden = !list;
      sources.hidden = list;
      const filters=find('.w3-filter');filters.hidden=!list;
      if(list&&!opts.firstChild){
        choices(opts);
        for(const [tag,label] of [['all',txt('All','Todos')],['vr','360°'],['rides',txt('Rides','Atracciones')],['spooky',txt('Haunted','Embrujados')],['nature',txt('Nature','Naturaleza')]]){
          const btn=document.createElement('button');btn.textContent=label;btn.setAttribute('aria-pressed',String(tag==='all'));btn.onclick=()=>{for(const item of opts.children)item.hidden=tag!=='all'&&item.dataset.kind!==tag&&item.dataset.category!==tag;for(const item of filters.children)item.setAttribute('aria-pressed',String(item===btn));};filters.append(btn);
        }
      }
      if (!list && !sources.firstChild) credits(sources);
      find('.w3-panel').scrollTop = 0;
      control('back').focus();
    } else {
      if (finished()) countdown();
      (finished() ? control('next') : control('main')).focus();
    }
  }

  // Let the original inline element handle portrait, sound and timing. In
  // landscape the canvas samples each frame once for both eyes, even on seek.
  function resize() {
    if (!ui?.open) return;
    const w = ui.clientWidth, h = ui.clientHeight;
    const wide = w > h;
    vrMode=!!clips[index]?.vr && !!panorama && !vrFailed;
    control('motion').hidden=control('home').hidden=!vrMode;
    find('.w3-hint').textContent=vrMode?txt('360° • Drag or turn your phone to look around','360° • Arrastra o gira el teléfono para mirar'):clips[index]?.vr?txt('Panorama preview • 360° unavailable','Vista panorámica • 360° no disponible'):txt('POV • Fixed camera','POV • Cámara fija');
    ui.classList.toggle('w3-pano',vrMode);vrCanvas.hidden=!vrMode;
    if(vrMode){
      split=false;canvas.hidden=true;stopFrames();const dual=wide&&!single;
      lens.hidden=!wide;lens.innerHTML=glyph(dual?'single':'split');lens.setAttribute('aria-label',dual?txt('One view','Una vista'):txt('Headset views','Modo visor'));
      panorama.resize(w,h,dual);panorama.show();return;
    }
    panorama?.hide();
    lens.hidden = !wide || !ctx;
    split = !!ctx && wide && !single;
    lens.innerHTML = glyph(split ? 'single' : 'split');
    lens.setAttribute('aria-label', split ? txt('One view','Una vista') : txt('Two views','Dos vistas'));
    canvas.hidden = !split;
    stopFrames();
    if (!split) return;
    const d = Math.min(window.devicePixelRatio || 1, 2.5, 2200 / w, 1280 / h);
    canvas.width = Math.floor(w * d / 2) * 2;
    canvas.height = Math.round(h * d);
    paint();
  }

  function paint() {
    frameId = null;
    if (!ui?.open || !split) return;
    const w = canvas.width / 2, h = canvas.height;
    if (video.readyState >= 2 && video.videoWidth && video.videoHeight) {
      const scale = Math.min(w / video.videoWidth, h / video.videoHeight);
      const width = Math.round(video.videoWidth * scale), height = Math.round(video.videoHeight * scale);
      const x = Math.round((w - width) / 2), y = Math.round((h - height) / 2);
      try {
        ctx.drawImage(video, x, y, width, height);
        ctx.drawImage(video, x + w, y, width, height);
      } catch (_) {
        // Devices unable to copy a video frame can still play it directly.
        single = true; resize(); return;
      }
    }
    if (phase === 'playing' && !video.paused) {
      frameId = video.requestVideoFrameCallback ? video.requestVideoFrameCallback(paint) : requestAnimationFrame(paint);
    }
  }

  function stopFrames() {
    if (frameId !== null) {
      if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frameId);
      else cancelAnimationFrame(frameId);
      frameId = null;
    }
  }

  function release() {
    const old = screenLock;
    screenLock = null;
    if (old) old.release().catch(() => {});
  }
  async function keepAwake() {
    if (!navigator.wakeLock || (screenLock && !screenLock.released)) return;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (!ui?.open || document.hidden || phase !== 'playing') await lock.release();
      else screenLock = lock;
    } catch (_) { /* Power saver can decline the request. */ }
  }

  const finished = () => phase === 'ended' || phase === 'error';
  const active = () => ui?.open && !finished() && phase !== 'closed';
  function reveal() {
    clearTimeout(fadeTimer);
    ui.classList.remove('w3-quiet');
    if (phase === 'playing') fadeTimer = setTimeout(() => ui.classList.add('w3-quiet'), 2400);
  }
  function message(s) { find('.w3-message').textContent = s; }
  function state(s) {
    phase = s;
    ui.dataset.state = s;
    const main = control('main');
    main.hidden = finished();
    control('again').hidden = !finished();
    control('next').hidden = !finished();
    control('again').setAttribute('aria-label', s === 'error' ? txt('Try again','Reintentar') : txt('Replay','Repetir'));
    const play = s === 'paused';
    main.innerHTML = glyph(play ? 'play' : 'pause');
    main.setAttribute('aria-label', play ? txt('Play','Reproducir') : txt('Pause','Pausa'));
    message(s === 'loading' ? txt('Loading…','Cargando…') : '');
    if (s === 'paused' || s === 'error' || (s === 'ended' && !auto)) release();
    reveal();
  }

  function countdown() {
    clearTimeout(tick);
    if (!finished() || panel || document.hidden || !ui?.open) return;
    const offline = navigator.onLine === false;
    const prefix = phase === 'error' ? (offline ? txt('Check your internet','Revisa tu conexión') :
      txt('Video unavailable','Video no disponible')) : txt('Up next','Ahora sigue');
    const note = prefix + (offline && phase === 'error' ? '' : ' · ' + title(nextIndex(index)));
    if (!auto || offline || failed >= 3) { message(note); release(); return; }
    seconds = 4;
    const step = () => {
      if (!finished() || panel || document.hidden || !ui?.open) return;
      if (seconds === 0) { start(nextIndex(index)); return; }
      message(note + '  ·  ' + seconds--);
      tick = setTimeout(step, 1000);
    };
    step();
  }

  function pause() {
    if (!active()) return;
    clearTimeout(loadingTimer); stopFrames();
    state('paused');
    video.pause();
  }
  function toggle() {
    if (!active()) return;
    if (phase === 'paused') {
      if (video.error || !video.getAttribute('src')) loadSource();
      else play();
    } else pause();
  }
  function watchLoad() {
    clearTimeout(loadingTimer);
    const stamp = sequence;
    loadingTimer = setTimeout(() => {
      if (sequence === stamp && active() && phase === 'loading') recover();
    }, 18000);
  }
  function play() {
    const stamp = ++sequence;
    state('loading'); watchLoad();
    video.play().catch(error => {
      if (stamp !== sequence || !active() || phase === 'paused') return;
      if (error.name === 'NotAllowedError' && !video.muted) {
        video.muted = true; sound(); play();
      } else if (error.name === 'NotAllowedError' || error.name === 'AbortError') pause();
      else recover();
    });
  }
  function loadSource() {
    stopFrames();
    if(clips[index]?.vr)video.crossOrigin='anonymous';else video.removeAttribute('crossorigin');
    video.src = sources[attempt];
    video.load();
    play();
  }
  function recover() {
    ++sequence;
    clearTimeout(loadingTimer); stopFrames();
    if (video.currentTime > 0) seekTime = video.currentTime;
    if (navigator.onLine !== false && ++attempt < sources.length) {
      loadSource();
    } else {
      ++failed;
      state('error'); video.pause(); countdown();
    }
  }
  function start(i) {
    ++sequence;
    clearTimeout(tick); clearTimeout(loadingTimer); stopFrames();
    index = i; attempt = 0; seekTime = 0;vrFailed=false;panorama?.begin();
    sources = streams(clips[i], video);
    find('.w3-heading strong').textContent = title(i);
    find('.w3-count').textContent = (i + 1) + ' / ' + clips.length;
    find('.w3-track div').style.width = '0%';
    video.setAttribute('aria-label', title(i));
    loadSource(); resize();
  }
  function open(i = 1) {
    if (!ui) mount();
    if (!ui?.open) {
      if (window.KWApp?.playing?.()) window.KWApp.toggle();
      window.KWMovies?.video?.pause?.();
      ui.showModal();
      failed = 0; single = false;
      video.muted = false;
      sound(); syncAuto();
    }
    if (panel) showPanel('');
    start(i);
  }
  function close() {
    if (!ui?.open) return;
    phase = 'closed'; ++sequence; panel = '';
    ui.close(); video.pause(); video.removeAttribute('src'); video.load();
    clearTimeout(loadingTimer); clearTimeout(tick); clearTimeout(fadeTimer);
    stopFrames(); release();
    panorama?.destroy();panorama=null;vrCanvas.width=vrCanvas.height=0;canvas.width = canvas.height = 0;
    ui.remove();
    resizeObserver?.disconnect();
    window.removeEventListener('resize', resize);
    window.removeEventListener('pagehide', close);
    window.removeEventListener('hashchange', close);
    document.removeEventListener('visibilitychange', visibility);
    ui = null;
  }
  window.KWWorld3D = { open, choices };
})();
