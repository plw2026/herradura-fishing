'use strict';
// Keep messages scoped to the current iframe. Never trust messages from its nested players.
window.KWMovieProvider = function createMovieProvider({ current, receive }) {
  const origin = 'https://playlatinsrc.co';
  const prefix = 'playlatinsrc:';
  function command(name, args = []) {
    current()?.postMessage({type: prefix + 'command', command: name, args}, origin);
  }
  function requestMedia() {
    command('getSource');
    command('getCurrentTime');
    command('getDuration');
  }
  addEventListener('message', event => {
    if (event.origin !== origin || !event.source || event.source !== current()) return;
    const msg = event.data;
    if (!msg || typeof msg.type !== 'string' || !msg.type.startsWith(prefix)) return;
    const payload = msg.data ?? msg.payload;
    const position = msg.currentTime ?? payload?.currentTime;
    const duration = msg.duration ?? payload?.duration;
    const result = msg.result ?? msg.value ?? payload?.result ?? payload?.value ?? payload?.data ?? payload;
    receive({
      type: msg.type.slice(prefix.length),
      position, duration,
      media: msg.source ?? msg.sources ?? payload,
      name: msg.command ?? payload?.command,
      result
    });
  });
  return Object.freeze({ origin, command, requestMedia });
};

// External service directory. Only load the lists after opening a title.
window.KWMovieDirectory = function createDirectory(options) {
  'use strict';
  const { t, pick, esc, ic, box, currentFilm } = options;
  /* Provider JSON schema: { id, name, domain, searchUrl, audioTags[], note, tier, frameable }.
     searchUrl is an HTTPS search path containing {query}; tier is "official" or "unofficial".
     audioTags use latino, castellano, subtitulado, english and english-subs (matches Subtitulado).
     frameable is boolean: only true offers "Play here"; missing or non-boolean means false.
     Unofficial rows live in providers.unofficial.json and render when SHOW_UNOFFICIAL is true. */
  const SHOW_UNOFFICIAL = true;
  const providerCatalog = { official: [], unofficial: [] }, providerErrors = { official: false, unofficial: false };
  let providerReady = false, watchFilter = 'latino';
  const audioKey = tag => { const k = String(tag).toLowerCase(); return k === 'english-subs' ? 'subtitulado' : k; };
  let providerLoads;
  function validProvider(p, tier) {
    return p && p.tier === tier && typeof p.id === 'string' && typeof p.name === 'string'
      && typeof p.domain === 'string' && typeof p.note === 'string'
      && typeof p.searchUrl === 'string' && p.searchUrl.startsWith('https://')
      && p.searchUrl.includes('{query}') && Array.isArray(p.audioTags)
      && p.audioTags.every(tag => typeof tag === 'string');
  }
  async function readProviders(tier) {
    try {
      const response = await fetch('providers.' + tier + '.json');
      if (!response.ok) throw Error('Provider catalog unavailable');
      const rows = await response.json();
      if (!Array.isArray(rows)) throw Error('Invalid provider catalog');
      providerCatalog[tier] = rows.filter(p => validProvider(p, tier))
        .map(p => ({ ...p, frameable: p.frameable === true }));
    } catch (_) {
      providerErrors[tier] = true;
    }
  }
  function fetchDirectory() {
    if (providerLoads) return;
    providerLoads = Promise.all(['official', 'unofficial'].map(readProviders));
    providerLoads.then(() => {
      providerReady = true;
      refreshWatchDirectory();
    });
  }
  function providerHref(p, f) {
    const href = p.searchUrl.replace(/\{query\}/g, encodeURIComponent(pick(f.t)));
    try { return new URL(href).protocol === 'https:' ? href : ''; } catch (_) { return ''; }
  }
  function providerLink(p, f) {
    const href = providerHref(p, f); if (!href) return '';
    const link = '<a class="mvProvider" href="'
      + esc(href)
      + '" target="_blank" rel="noopener noreferrer"><span><b>'
      + t('Watch on ', 'Ver en ')
      + esc(p.name)
      + '</b><small>'
      + esc(p.domain)
      + '</small></span>'
      + ic('out')
      + '</a>';
    if (!p.frameable || !currentFilm()) return link;
    return '<div class="mvProviderGroup">'
      + link
      + '<button type="button" class="mvPlayHere" data-play-here="'
      + esc(p.tier
      + ':'
      + p.id)
      + '">'
      + ic('play')
      + '<span>'
      + t('Play here', 'Reproducir aquí')
      + '</span></button></div>';
  }
  function watchRows(tier) { return providerCatalog[tier].filter(p => p.audioTags.some(tag => audioKey(tag) === watchFilter)); }
  function watchList(tier) {
    if (!providerReady) return '<p class="mvWatchEmpty">' + t('Loading services…', 'Cargando servicios…') + '</p>';
    if (providerErrors[tier] && !providerCatalog[tier].length) return '<p class="mvWatchEmpty">'
      + t('This provider list could not load.', 'No se pudo cargar esta lista de servicios.')
      + '</p>';
    const rows = watchRows(tier);
    if (!rows.length) return '<p class="mvWatchEmpty">'
      + (providerCatalog[tier].length ? t('No sources match this audio filter.', 'No hay fuentes para este filtro de audio.')
        : t('No external sources have been added yet.', 'Todavía no se han añadido fuentes externas.'))
      + '</p>';
    return rows.map(p => providerLink(p, currentFilm())).join('');
  }
  function watchDirectory() {
    fetchDirectory();
    const chips = [['latino', 'Latino'], ['castellano', 'Castellano'], ['subtitulado', 'Subtitulado'], ['english', 'English']];
    return '<section class="mvWatch" aria-label="'
      + t('Where to watch', 'Dónde verla')
      + '"><h3>'
      + t('Where to watch', 'Dónde verla')
      + '</h3><div class="mvAudio" role="group" aria-label="'
      + t('Audio language', 'Idioma de audio')
      + '">'
      + chips.map(([id, label]) => '<button type="button" data-audio="'
      + id
      + '" aria-pressed="'
      + (watchFilter === id)
      + '">'
      + label
      + '</button>').join('')
      + '</div><div class="mvProviderRow" data-tier="official">'
      + watchList('official')
      + '</div>'
      + (SHOW_UNOFFICIAL && !currentFilm()?.official ? '<div class="mvWatchUnofficial"><h4>'
        + t('Other sources (external)', 'Otras fuentes')
        + '</h4><p class="mvWatchNote">'
        + t('External index — we do not host or verify licenses.', 'Índice externo — no alojamos ni verificamos licencias.')
        + '</p><div class="mvProviderRow" data-tier="unofficial">'
        + watchList('unofficial')
        + '</div></div>' : '')
      + '<p class="mvWatchExternal">'
        + t("Playback happens on the provider's site. Pop-ups come from them, not from this app.",
            'La reproducción ocurre en el sitio del proveedor. Las ventanas emergentes vienen de ese sitio, no de esta app.')
        + '</p></section>';
  }
  function refreshWatchDirectory() { const old = box.querySelector('.mvWatch'); if (old && currentFilm()) old.outerHTML = watchDirectory(); }

  function setAudioFilter(value) {
    watchFilter = value;
    refreshWatchDirectory();
  }

  function frameProvider(key) {
    const sep = key.indexOf(':');
    const tier = key.slice(0, sep), id = key.slice(sep + 1);
    return providerCatalog[tier]?.find?.(row => row.id === id && row.frameable);
  }
  return Object.freeze({ watchDirectory, providerHref, setAudioFilter, frameProvider });
};
