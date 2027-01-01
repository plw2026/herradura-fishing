// Remote playback capabilities, receiver-compatible sources and device audio mode.
window.KWMovieAirPlay = function createAirPlay(video, nativeActive, language, path) {
  'use strict';
  const onTV = () => nativeActive() && !!(video.webkitCurrentPlaybackTargetIsWireless || video.remote?.state === 'connected');
  const hasPicker = () => typeof video.webkitShowPlaybackTargetPicker === 'function';
  const canTV = () => hasPicker() || typeof video.remote?.prompt === 'function';
  function setPlaybackMode() {
    try {
      const session = navigator.audioSession;
      if (session && session.type !== 'playback' && session.type !== 'play-and-record') session.type = 'playback';
    } catch (_) {}
  }
  function playbackMode() {
    // A deliberate movie start releases any previous walkie-talkie audio mode.
    try { if (navigator.audioSession?.type === 'play-and-record') navigator.audioSession.type = 'playback'; } catch (_) {}
    setPlaybackMode();
    try { if (window.KWApp?.playing()) KWApp.toggle(); } catch (_) {}
  }
  // Only use an explicit video format. A web player URL cannot be sent to a receiver.
  // Only consider media the active provider offers for the selected language.
  // URLs, including tokens, live only for this movie and are never logged.
  function collectMedia(data, out, depth = 0, hint = '') {
    if (!data || depth > 3 || out.length >= 12) return;
    if (Array.isArray(data)) {
      for (const item of data.slice(0, 12)) collectMedia(item, out, depth + 1, hint);
      return;
    }
    if (typeof data === 'object') {
      const version = String(data.version || data.lang || '').toLowerCase();
      if (['latino','castellano','subtitulado'].includes(version) && version !== language()) return;
      if (data.drm || data.licenseUrl || data.requiresHeaders || data.headers || data.disableRemotePlayback) return;
      const mime = String(data.mimeType || data.type || hint).split(';')[0].trim().toLowerCase();
      for (const field of ['file','src','url','source','sources','currentSrc','playlist']) collectMedia(data[field], out, depth
        + 1, mime);
      return;
    }
    if (typeof data !== 'string' || !/^https:\/\//i.test(data)) return;
    try {
      const u = new URL(data);
      if (u.username || u.password || u.port || !/\.[a-z]{2,}$/i.test(u.hostname)
          || /\.(local|internal|localhost|home|lan)$/i.test(u.hostname)
          || /\.(html?|js|php|mpd)$/i.test(u.pathname) || out.some(x => x.url === u.href)) return;
      const hls = /\.m3u8$/i.test(u.pathname) || ['application/vnd.apple.mpegurl','application/x-mpegurl'].includes(hint);
      if (hls ? !video.canPlayType('application/vnd.apple.mpegurl')
          : !/\.(mp4|m4v)$/i.test(u.pathname) && hint !== 'video/mp4') return;
      out.push({url:u.href, hls});
    } catch (_) {}
  }

  function sources(data) {
    const candidates = [];
    collectMedia(data, candidates);
    return candidates.sort((a,b) => Number(b.hls) - Number(a.hls)).map(c => c.url);
  }


  // Resolve the final Archive.org address once per file for receivers that cannot follow redirects.
  const REAL = 'kw.movies.real', real = new Map(), asking = new Map();
  try {
    const entries = JSON.parse(localStorage.getItem(REAL)) || {};
    for (const [key, value] of Object.entries(entries)) {
      if (value.at > Date.now() - 216e5) real.set(key, value);
    }
  } catch (_) {}

  async function resolveArchive(file) {
    const [item, ...rest] = file.split('/');
    const response = await fetch('https://archive.org/metadata/' + encodeURIComponent(item), {
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: window.AbortSignal?.timeout?.(8000)
    });
    if (!response.ok) return '';
    const meta = await response.json();
    if (!meta?.dir || !/^[\w.-]+\.archive\.org$/.test(meta.server || '')) return '';
    if (!meta.files?.some(f => f.name === rest.join('/'))) return '';
    const url = 'https://' + meta.server + meta.dir + '/' + path(rest.join('/'));
    real.set(file, {u: url, at: Date.now()});
    try { localStorage.setItem(REAL, JSON.stringify(Object.fromEntries(real))); } catch (_) {}
    return url;
  }

  function find(file) {
    if (real.has(file)) return Promise.resolve(real.get(file).u);
    if (!asking.has(file)) {
      const request = resolveArchive(file).catch(() => '').finally(() => asking.delete(file));
      asking.set(file, request);
    }
    return asking.get(file);
  }

  return Object.freeze({ real, find, onTV, hasPicker, canTV, setPlaybackMode, playbackMode, sources });
};
