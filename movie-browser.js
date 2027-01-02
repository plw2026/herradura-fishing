'use strict';
// Catalog rendering, incremental rows and search. No player lifecycle or route state.
window.KWMovieBrowser = function createMovieBrowser({
  main, nav, ART, by, seen, t, pick, esc, ic, hasPicker, paintOn
}) {
  const { F, NEW, TAG_TTS, CAT_TITLES } = window.KWMovieCatalog;
  const TMDB_IMG = 'https://image.tmdb.org/t/p/';
  const picNew = (f, wide) => (f.img || f.poster) ? '<img src="'
    + esc(f.img || (TMDB_IMG
    + (wide && f.backdrop ? 'w1280/'
    + f.backdrop : 'w500/'
    + f.poster)))
    + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : '';
  const playerBase = f => (f.kind === 's' ? 'https://playlatinsrc.co/serial/' : 'https://playlatinsrc.co/movie/') + f.tt;
  const playerUrl = (f, lang) => f.kind === 's' ? playerBase(f) + '?s=1&e=1' : playerBase(f) + '?lang=' + (lang || 'latino');
  const AUDIO_LBL = { latino: 'Latino', castellano: 'Castellano', subtitulado: 'Subtitulado' };
  const audioLbl = f => (f.audio || []).map(a => AUDIO_LBL[a] || a).join(' · ') || 'Latino';
  const posterNew = f => '<a class="mvC mvNew" href="'
    + esc(playerUrl(f, 'latino'))
    + '" target="_blank" rel="noopener noreferrer" data-ext="'
    + esc(f.id)
    + '"><span class="mvA" style="--h:'
    + f.h
    + '"><b>'
    + esc(pick(f.t))
    + '</b><i>'
    + (f.kind === 's' ? t('Series', 'Serie') : f.y)
    + '</i>'
    + picNew(f, false)
    + '<em class="mvY">'
    + (f.kind === 's' ? 'Serie' : f.y)
    + '</em></span><strong>'
    + esc(pick(f.t))
    + '</strong><small>'
    + esc(f.kind === 's' ? t('Series', 'Serie')
    + ' · '
    + (f.eps?.length || 1)
    + ' '
    + t('seasons', 'temporadas') : (audioLbl(f)
    + ' · '
    + f.y))
    + '</small></a>';
  let building = false, rowObserver, renderedLang = '', lists = [];
  const pageSize = 10;
  function rowNew(name, list) {
    if (!list.length) return '';
    const title = '<div class="kwHead kwOut mvNewHead"><h3>' + esc(name) + '</h3></div>';
    if (!building) return title + '<div class="mvR mvNewRow">' + list.map(posterNew).join('') + '</div>';
    const id = lists.push(list) - 1;
    return title + '<div class="mvR mvNewRow" data-list="' + id + '" aria-label="' + esc(name) + '">' +
      (id < 2 || !window.IntersectionObserver ? cards(id, 0) : '') + '</div>';
  }
  function cards(id, offset) {
    const list = lists[id], end = offset + pageSize;
    return list.slice(offset, end).map(posterNew).join('') + (end < list.length ?
      '<button class="mvB mvLoadMore" type="button" data-offset="' + end + '">' + t('Show more','Ver más') + '</button>' : '');
  }
  function appendCards(row) {
    const marker = row.querySelector('[data-offset]');
    if (!marker) return;
    const focus = marker === document.activeElement;
    const last = marker.previousElementSibling;
    marker.insertAdjacentHTML('beforebegin', cards(+row.dataset.list, +marker.dataset.offset));
    marker.remove();
    if (focus) last?.nextElementSibling?.focus();
  }
  function showRows() {
    if (!window.IntersectionObserver) return;
    rowObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const row = entry.target;
        if (!entry.isIntersecting || !view.contains(row)) continue;
        rowObserver.unobserve(row);
        if (!row.childElementCount) row.innerHTML = cards(+row.dataset.list, 0);
      }
    }, {root:view, rootMargin:'450px 0px'});
    for (const row of view.querySelectorAll('[data-list]:empty')) rowObserver.observe(row);
  }
  const TALK = [['No words', 'Sin palabras'], ['Silent, signs in English', 'Muda, letreros en inglés'], ['In English', 'En inglés']];
  /* ---------- the page ---------- */
  const view = document.createElement('section'); view.className = 'view'; view.id = 'v-movies'; view.setAttribute('aria-label', 'Movies'); main.appendChild(view);
  const tab = document.createElement('button'); tab.dataset.v = 'movies'; tab.setAttribute('aria-selected', 'false'); tab.textContent = 'Movies'; nav.appendChild(tab);
  view.addEventListener('scroll', e => {
    const row = e.target;
    if (row?.hasAttribute?.('data-list') && row.scrollWidth - row.clientWidth - row.scrollLeft < 550) appendCards(row);
  }, {capture:true,passive:true});
  view.addEventListener('click', e => {
    const marker = e.target.closest?.('[data-offset]');
    if (marker) appendCards(marker.parentElement);
  });
  const pic = (f, w) => f.art ? '<img src="'
    + ART
    + encodeURIComponent(f.art)
    + '?width='
    + (w || (f.wide ? 960 : 500))
    + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"'
    + (f.pos ? ' style="object-position:'
    + f.pos
    + ' 50%"' : '')
    + '>' : '';
  const len = f => f.m < 60 ? f.m + ' min' : Math.floor(f.m / 60) + ' h ' + (f.m % 60 ? f.m % 60 + ' min' : '');
  const left = f => { const s = seen[f.id]; return s && s.d ? Math.max(2, Math.min(100, s.t / s.d * 100)) : 0; };
  const nativePoster = f => '<button class="mvC" data-film="'
    + f.id
    + '"><span class="mvA" style="--h:'
    + f.h
    + '"><b>'
    + esc(pick(f.t))
    + '</b><i>'
    + f.y
    + '</i>'
    + pic(f)
    + (f.age ? '<em>'
    + f.age
    + '+</em>' : '')
    + (left(f) ? '<u style="width:'
    + left(f)
    + '%"></u>' : '')
    + '</span><strong>'
    + esc(pick(f.t))
    + '</strong><small>'
    + len(f)
    + ' · '
    + pick(TALK[f.talk])
    + '</small></button>';
  function poster(f) {
    if (f.ext) return posterNew(f);
    if (!hasPicker()) return nativePoster(f);
    const label = t('AirPlay ', 'AirPlay para ') + pick(f.t);
    return '<div class="mvQuick">'
      + nativePoster(f)
      + '<button type="button" class="mvCastNow" data-cast-film="'
      + f.id
      + '" aria-label="'
      + esc(label)
      + '">'
      + ic('tv')
      + 'AirPlay</button></div>';
  }
  const row = (name, list) => list.length ? '<div class="kwHead kwOut"><h3>'
    + esc(name)
    + '</h3></div><div class="mvR">'
    + list.map(poster).join('')
    + '</div>' : '';
  const SITES = [['Tubi', 'https://tubitv.com/', ['Free, with ads', 'Gratis, con anuncios']],
    ['Pluto TV', 'https://pluto.tv/', ['Free, with ads', 'Gratis, con anuncios']],
    ['ViX', 'https://vix.com/es-es', ['In Spanish, part of it free', 'En español, una parte gratis']],
    ['Plex', 'https://watch.plex.tv/on-demand', ['Free, with ads', 'Gratis, con anuncios']]];
  const inCR = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone === 'America/Costa_Rica'; } catch (_) { return true; } };
  let term = '', catalogTerm = '', catalogLimit = 60;
  function searchCatalog(query) {
    const words = plain(query.trim()).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const seen = new Set();
    return [...F, ...NEW].filter(f => {
      if (!f.t?.length || !(f.ext ? f.tt : f.src?.length)) return false;
      const key = f.tt || f.id;
      if (seen.has(key)) return false;
      const title = plain(f.t.join(' '));
      if (!words.every(word => title.includes(word))) return false;
      seen.add(key); return true;
    }).sort((a,b) => {
      const q=plain(query.trim()), rank=f=>f.t.some(x=>plain(x)===q)?0:f.t.some(x=>plain(x).startsWith(q))?1:2;
      return rank(a)-rank(b)||Number(b.y)-Number(a.y);
    });
  }
  function renderCatalogSearch() {
    const result = view.querySelector('#mvCatalogResults');
    const browse = view.querySelector('#mvCatalogBrowse');
    const clear = view.querySelector('[data-mv-clear]');
    if (!result || !browse || !clear) return;
    const q = catalogTerm.trim();
    clear.hidden = !q;
    result.hidden = !q;
    browse.hidden = !!q;
    if (!q) return result.replaceChildren();
    const found = searchCatalog(q);
    const count = t(found.length + ' results', found.length + ' resultados');
    const grid = found.length
      ? '<div class="mvCatalogGrid">' + found.slice(0, catalogLimit).map(poster).join('') + '</div>'
      : '<p class="mvCatalogEmpty">' + t('No matching titles in your library.', 'No hay títulos que coincidan.') + '</p>';
    const more = found.length > catalogLimit
      ? '<button type="button" class="mvB" data-mv-more>' + t('See more results', 'Ver más resultados') + '</button>'
      : '';
    result.innerHTML = '<p class="mvCatalogCount" role="status">' + esc(count) + '</p>' + grid + more;
  }

  const SERIES_SECTIONS = [
    [['Popular on Netflix', 'Series populares en Netflix'], f => f.kind === 's' && f.plats.includes('nfx')],
    [['Popular on HBO / Max', 'Series populares en HBO y Max'], f => f.kind === 's' && f.plats.includes('mxx')],
    [['Showtime & Paramount+ — popular series', 'Series populares en Showtime y Paramount+'], f => f.kind === 's' && (f.plats.includes('sho') || f.plats.includes('ppp'))],
    [['Popular on Disney+', 'Series populares en Disney+'], f => f.kind === 's' && f.plats.includes('dnp')],
    [['Popular on Prime Video', 'Series populares en Prime Video'], f => f.kind === 's' && f.plats.includes('amp')],
    [['Popular on Apple TV+', 'Series populares en Apple TV+'], f => f.kind === 's' && f.plats.includes('atp')]
  ];
  const MOVIE_SECTIONS = [
    [['Netflix — new & popular movies (2025–2026)', 'Netflix — películas nuevas y populares (2025–2026)'], f => f.kind !== 's' && f.plats.includes('nfx')],
    [['HBO Max & Paramount+ — movies (2025–2026)', 'HBO Max y Paramount+ — películas (2025–2026)'], f => f.kind !== 's' && (f.plats.includes('mxx') || f.plats.includes('ppp'))],
    [['Disney+, Prime Video & Apple TV+ — movies (2025–2026)', 'Disney+, Prime Video y Apple TV+ — películas (2025–2026)'],
      f => f.kind !== 's' && (f.plats.includes('dnp') || f.plats.includes('amp') || f.plats.includes('atp'))]
  ];
  const ALL_NEW_SECTIONS = [
    [['All 2026 movies, newest first', 'Películas de 2026 — las más nuevas primero'], f => f.kind !== 's' && f.y === 2026],
    [['Popular 2025 movies', 'Películas 2025 populares'], f => f.kind !== 's' && f.y === 2025]
  ];
  
  const IN_NEW_CAT = new Set(Object.values(TAG_TTS).flat());
  const catByTag = (tag) => {
    const tts = TAG_TTS[tag] || [];
    const m = new Map();
    for (const f of NEW) { if (f.kind !== 's' && f.tt && !m.has(f.tt)) m.set(f.tt, f); }
    const seenTt = new Set(), out = [];
    for (const tt of tts) { const f = m.get(tt); if (f && !seenTt.has(tt)) { seenTt.add(tt); out.push(f); } }
    return out;
  };
  function extraRows() {
    const byTag = tag => NEW.filter(f => f.in.includes(tag) && !IN_NEW_CAT.has(f.tt));
    const km = byTag('kidsmovie'), ks = NEW.filter(f => f.in.includes('kidsseries'));
    const kmTitles = [t('Kids’ animated movie favorites', 'Películas animadas favoritas para niños'),
      t('More animated & kids’ movies', 'Más películas animadas e infantiles'), t('Even more kids’ movie picks', 'Aún más películas para niños')];
    let kmRows = '';
    kmTitles.forEach((name, i) => { const chunk = km.slice(i * 40, i * 40 + 40); if (chunk.length) kmRows += rowNew(name, chunk); });
    const catRows = ['shrek','minions','pixar','dreamworks','disneytoon','cartoonfranchise','classicaction','modernaction','horrorclassic','horrormodern','comedyclassic','comedymodern']
      .map(tag => rowNew(t(CAT_TITLES[tag][0], CAT_TITLES[tag][1]), catByTag(tag))).join('');
    const dedupYear = (list) => { const seenT = new Set(); return list.filter(f => { const k = f.tt || f.id; if (seenT.has(k)) return false; seenT.add(k); return true; }); };
    const modernRecent = dedupYear(NEW.filter(f => f.kind === 'm' && f.y >= 2024 && f.y <= 2026));
    const modern34 = dedupYear(NEW.filter(f => f.kind === 'm' && (f.y === 2022 || f.y === 2023)));
    return rowNew(t(CAT_TITLES.newerhits[0], CAT_TITLES.newerhits[1]), catByTag('newerhits'))
      + rowNew(t(CAT_TITLES.more2000s[0], CAT_TITLES.more2000s[1]), catByTag('more2000s'))
      + rowNew(t('Modern movies — 2026, 2025 & 2024', 'Películas modernas — 2026, 2025 y 2024'), modernRecent)
      + rowNew(t('More modern favorites — 2022 & 2023', 'Más favoritas modernas — 2022 y 2023'), modern34)
      + catRows
      + rowNew(t('1990s classic movies', 'Clásicos de películas de los 90'), byTag('c90s'))
      + rowNew(t('2000s classic movies', 'Clásicos de películas de los 2000s'), byTag('c2000s'))
      + rowNew(t('2010s & 2020s hit movies', 'Éxitos de películas de 2010s y 2020s'), byTag('c2010s'))
      + kmRows
      + rowNew(t('Classic cartoon series', 'Series clásicas de dibujos animados'), NEW.filter(f => f.in.includes('classiccartoonseries')))
      + rowNew(t('Kids’ series — most popular', 'Series infantiles — las más populares'), ks.slice(0, 35))
      + rowNew(t('More kids’ and family series', 'Más series infantiles y familiares'), ks.slice(35))
      + row(t('Kids’ cartoons & shorts, free in the app', 'Dibujos infantiles y cortos gratis en la app'), F.filter(f => f.in.includes('kids')));
  }
  function paint() {
    if (renderedLang === document.documentElement.lang && view.firstElementChild) {
      paintOn();
      for (const el of view.querySelectorAll('[data-film]')) {
        const f = by[el.dataset.film], art = el.querySelector('.mvA');
        if (!art || !f) continue;
        const percent = left(f), bar = art.querySelector('u');
        if (!percent) bar?.remove();
        else if (bar) bar.style.width = percent + '%';
        else art.insertAdjacentHTML('beforeend','<u style="width:' + percent + '%"></u>');
      }
      return;
    }
    rowObserver?.disconnect();
    renderedLang = document.documentElement.lang;
    lists = []; building = true;
    const star = NEW.find(f => f.id === 'n-doomsday') || NEW.find(f => f.audio.includes('latino')) || NEW[0];
    view.innerHTML = '<div class="kwWrap mvW"><div class="kwHi"><p>'
      + t('2026 newest movies first, plus cartoons, action, horror, comedy and classics', 'Estrenos de 2026 primero, y clásicos de los 90 y 2000, dibujos e infantiles')
      + '</p><h2>'
      + t('Movies', 'Películas')
      + '</h2></div><div id="mvOn"></div>'
      + '<form class="mvS mvCatalogSearch" role="search" aria-label="'
        + t('Search movies in your library','Buscar películas en tu biblioteca')
        + '"><label>'
        + ic('look')
        + '<input type="search" name="kwq" enterkeyhint="search" autocomplete="off" maxlength="100" placeholder="'
        + t('Search movies or series…','Buscar películas o series…')
        + '" aria-label="'
        + t('Search saved movies and series','Buscar películas y series guardadas')
        + '" value="'
        + esc(catalogTerm)
        + '"><button class="mvCatalogClear" data-mv-clear type="button" aria-label="'
        + t('Clear search','Borrar búsqueda')
        + '" hidden>×</button></label></form><div id="mvCatalogResults" hidden></div><div id="mvCatalogBrowse">'
      + '<details class="mvDirect"><summary>'
        + ic('tv')
        + t('Direct video for AirPlay','Video directo para AirPlay')
        + ' · '
        + F.length
        + '</summary>' +
        '<a class="mvB" href="tv.html?lang=' + (t('en','es')) + '">' +
        t('Test AirPlay · 3 min', 'Probar AirPlay · 3 min') + '</a>' +
        '<div class="mvR">' + F.map(poster).join('') + '</div></details>'
      + '<a class="mvHero" href="'
        + esc(playerUrl(star))
        + '" target="_blank" rel="noopener noreferrer" data-ext="'
        + esc(star.id)
        + '">'
        + picNew(star, true)
        + '<span><b>'
        + esc(pick(star.t))
        + '</b><small>'
        + esc(pick(star.d))
        + '</small><i>'
        + ic('play')
        + t('Watch full movie here', 'Ver película completa aquí')
        + '</i></span></a>'
      + rowNew(pick(ALL_NEW_SECTIONS[0][0]), NEW.filter(ALL_NEW_SECTIONS[0][1]))
        + rowNew(t(CAT_TITLES.picks[0], CAT_TITLES.picks[1]), catByTag('picks'))
        + ALL_NEW_SECTIONS.slice(1).concat(MOVIE_SECTIONS).map(([n, fn]) => rowNew(pick(n), NEW.filter(fn))).join('')
        + extraRows()
        + SERIES_SECTIONS.map(([n, fn]) => rowNew(pick(n), NEW.filter(fn))).join('')
        + '<p class="mvWatchNote" style="margin:6px 4px 0">'
        + t('Newest 2025 and 2026 movies are at the top. Classics from the 1990s, 2000s and 2010s+, kids’ movies and series play in the external player.',
            'Las películas más nuevas de 2025 y 2026 están arriba. Clásicos de los 90, 2000 y 2010+, infantiles y series se reproducen en el reproductor externo.')
        + '</p>'
      + '<div class="kwHead kwOut"><h3>'
        + t('Looking for another movie?', '¿Buscas otra película?')
        + '</h3></div><form class="mvS" role="search"><p>'
        + t('Type its name and see which official service has it in your country.', 'Escribe el nombre y mira en qué servicio oficial está en tu país.')
        + '</p><label>'
        + ic('look')
        + '<input type="search" name="q" enterkeyhint="search" autocomplete="off" maxlength="80" placeholder="'
        + t('Name of the movie', 'Nombre de la película')
        + '" aria-label="'
        + t('Name of the movie', 'Nombre de la película')
        + '" value="'
        + esc(term)
        + '"></label><div class="mvG"><button class="mvB gold" data-find="where">'
        + t('Where is it?', '¿Dónde está?')
        + '</button><button class="mvB" data-find="tubi">'
        + t('Search free on Tubi', 'Buscar gratis en Tubi')
        + '</button></div><div class="mvF"></div></form><div class="mvL">'
        + SITES.map(s => '<a href="'
        + s[1]
        + '" target="_blank" rel="noopener"><b>'
        + s[0]
        + '</b><small>'
        + pick(s[2])
        + '</small>'
        + ic('out')
        + '</a>').join('')
        + '</div><p class="mvN">'
        + t('Those services open in their own app or page. AirPlay support depends on the service.', 'Esos servicios se abren en su propia app o página. La compatibilidad con AirPlay depende del servicio.')
        + '</p></div></div>';
    building = false; showRows(); paintOn(); renderCatalogSearch();
  }
  view.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.classList.contains('mvCatalogSearch')) return renderCatalogSearch();
    const field = view.querySelector('[name=q]');
    const q = field.value.trim();
    if (!q) return field.focus();
    const service = e.submitter?.dataset.find;
    const prefix = service === 'tubi' ? 'https://tubitv.com/search/'
      : 'https://www.justwatch.com/' + (inCR() ? 'cr/buscar' : 'us/search') + '?q=';
    open(prefix + encodeURIComponent(q), '_blank', 'noopener');
  });
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  view.addEventListener('input', e => {
    if (e.target.name === 'kwq') {
      catalogTerm = e.target.value;
      catalogLimit = 60;
      return renderCatalogSearch();
    }
    if (e.target.name !== 'q') return;
    term = e.target.value;
    const q = plain(term.trim());
    const hit = q.length > 1 ? F.concat(NEW).filter(f => plain(f.t.join(' ')).includes(q)).slice(0, 24) : [];
    view.querySelector('.mvF').innerHTML = hit.length
      ? '<p>' + t('Here in the app', 'Aquí en la app') + '</p><div class="mvR">' + hit.map(poster).join('') + '</div>'
      : '';
  });
  view.addEventListener('click', e => {
    if (e.target.closest('[data-mv-clear]')) {
      catalogTerm = '';
      catalogLimit = 60;
      const input = view.querySelector('[name=kwq]');
      input.value = '';
      renderCatalogSearch();
      input.focus();
    }
    if (e.target.closest('[data-mv-more]')) {
      catalogLimit += 60;
      renderCatalogSearch();
    }
  });

  return {
    view, tab, paint, rowNew, poster, posterNew, len, TALK,
    audioLbl, AUDIO_LBL, playerBase, playerUrl,
    languageChanged: () => renderedLang !== document.documentElement.lang
  };
};
