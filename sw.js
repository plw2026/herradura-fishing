/* Service worker: keeps the app and its saved map pieces available offline. */
const V = '140';
const SHELL = 'ff-shell-v' + V;
const TILES = 'ff-tiles-v2';
// Names must match what index.html asks for, so the offline copy is always the newest one.
const FILES = [
  'ww3/index.html?kw=1&lang=es',
  'ww3/index.html?kw=1&lang=en',
  'ww3/BarlowCondensed_700Bold.ttf',
  'ww3/armor.bin?v=9',
  'ww3/armor.json?v=9',
  'ww3/armor_c.webp?v=9',
  'ww3/armor_n.webp?v=9',
  'ww3/art.js?v=10',
  'ww3/asphalt.webp',
  'ww3/audio.js?v=10',
  'ww3/base.js?v=10',
  'ww3/body.bin?v=9',
  'ww3/body.json?v=9',
  'ww3/body_c.webp?v=9',
  'ww3/body_n.webp?v=9',
  'ww3/brain.js?v=10',
  'ww3/camp.js?v=10',
  'ww3/crater2.webp',
  'ww3/crater2_n.webp',
  'ww3/detail.js?v=10',
  'ww3/dirt4.webp?v=9',
  'ww3/earth.webp',
  'ww3/earth_n.webp',
  'ww3/fire4.webp?v=9',
  'ww3/flame4.webp?v=9',
  'ww3/flora.js?v=10',
  'ww3/flora.webp?v=9',
  'ww3/frontline.js?v=10',
  'ww3/gear.js?v=10',
  'ww3/grass.webp',
  'ww3/grass_n.webp',
  'ww3/kit.js?v=10',
  'ww3/land.js?v=10',
  'ww3/main.js?v=10',
  'ww3/map.js?v=10',
  'ww3/mark.svg',
  'ww3/men.bin',
  'ww3/men.js?v=10',
  'ww3/men.json',
  'ww3/models.js?v=10',
  'ww3/moves.js?v=10',
  'ww3/mud.webp',
  'ww3/mud_n.webp',
  'ww3/nations.js?v=10',
  'ww3/post.js?v=10',
  'ww3/posts.js?v=10',
  'ww3/sand.webp',
  'ww3/sand_n.webp',
  'ww3/sim.js?v=10',
  'ww3/smoke4.webp?v=9',
  'ww3/snow2.webp',
  'ww3/snow2_n.webp',
  'ww3/soft.bin?v=9',
  'ww3/soft.json?v=9',
  'ww3/soft_c.webp?v=9',
  'ww3/soft_n.webp?v=9',
  'ww3/spearhead.webp?v=6',
  'ww3/story.js?v=10',
  'ww3/style.css?v=9',
  'ww3/town.js?v=10',
  'ww3/view.js?v=10',
  'ww3/walls3.webp?v=9',
  'ww3/walls3_n.webp?v=9',
  'ww3/words.js?v=10',
  'ww3/world.js?v=10',
  'ww3/net.js?v=10',
  'ww3/skyline.webp?v=8',
  'ww3/snd/sfx.mp3?v=5',
  'ww3/snd/far.mp3?v=5',
  'ww3/snd/uk.mp3?v=5',
  'ww3/snd/ru.mp3?v=5',
  'soccer/blue.webp?v=1',
  'soccer/orange.webp?v=1',
  'soccer/vertical.webp?v=1',
  'soccer/kickoff.webp?v=1',
  'soccer/sunset.webp?v=1',
  'soccer/kick.mp3?v=1',
  'soccer/roar.mp3?v=1',
  'soccer/match.mjs?v=3',
  'soccer/stadium.mjs?v=3',
  'soccer/game.mjs?v=3',
  'soccer/online.mjs?v=3',
  'soccer/audio.mjs?v=1',
  'soccer/style.css?v=3',
  'kart/world.mjs?v=1',
  'mx-stage.mjs?v=1',
  'mx-sound.mjs?v=1',
  'fx/mx-idle.mp3?v=1',
  'fx/mx-load.mp3?v=1',
  'fx/mx-launch.mp3?v=1',
  'fx/mx-grit.mp3?v=1',
  'art/mx-clay.webp?v=1',
  'art/mx-coast.webp?v=1',
  'art/mx-jungle.webp?v=1',
  'mx-duel.mjs?v=1',
  'kart/world.mjs?v=3',
  'mx.css?v=3',
  'mx.mjs?v=3',
  'mx-ride.mjs?v=2',
  'mx-model.mjs?v=2',
  'art/mx.webp?v=1',
  'fx/reports.mp3?v=1',
  'fx/motor.mp3?v=1',
  './',
  'index.html',
  'fishing.js?v=5',
  'fish-guide.js?v=2',
  'sea-map.js?v=4',
  'sea-ui.js?v=6',
  'sea.css?v=5',
  'viaje.css?v=2',
  'viaje.js?v=3',
  'golfo.webp?v=1',
  'costa.json?v=1',
  'dive-3d.mjs?v=5',
  'pacific.bin?v=1',
  'sea/depth.png?v=1',
  'sea/coast.png?v=1',
  'sea/relief.webp?v=1',
  'outdoors.css?v=4',
  'app.js?v=42',
  'now.js?v=4',
  'now.css?v=3',
  'tunes.js?v=3',
  'tunes.css?v=3',
  'i18n.js?v=25',
  'leaflet.js',
  'leaflet.css',
  'manifest.webmanifest',
  'icon-192.png?v=kw1',
  'icon-512.png?v=kw1',
  'apple-touch-icon.png?v=kw1',
  'kw-small.png',
  'kw-jaguar.webp',
  'kw.css?v=7',
  'mix2.js?v=1',
  'soundcloud-mix.js?v=1',
  'world.js?v=4',
  'playlist.js?v=1',
  'doll-game.js?v=7',
  'camila-care.mjs?v=4',
  'camila-lines.mjs?v=3',
  'outings-3d.mjs?v=4',
  'art/camila-plays.webp?v=3',
  'nursery-3d.mjs?v=6',
  'luna-3d.mjs?v=4',
  'vendor/RoundedBoxGeometry.js',
  'shell.js?v=26',
  'world3d-dolphins.jpg?v=1',
  'world3d.css?v=2',
  'world3d-clips.js?v=2',
  'world3d-vr.js?v=1',
  'world3d.js?v=2',
  'vr-haunted-house.mp4?v=1',
  'vr-midnight-crypt.mp4?v=1',
  'vr-sky-coaster.mp4?v=1',
  'vr-haunted-house.jpg?v=1',
  'vr-midnight-crypt.jpg?v=1',
  'vr-sky-coaster.jpg?v=1',
  'ana.js?v=7',
  'ana.css?v=5',
  'remote.js?v=3',
  'remote.css?v=3',
  'shell.css?v=7',
  'movie-catalog.js?v=1',
  'movie-browser.js?v=2',
  'movie-airplay.js?v=1',
  'movie-provider.js?v=1',
  'movie-resume.js?v=1',
  'movies.js?v=28',
  'movies.css?v=14',
  'providers.official.json',
  'providers.unofficial.json',
  'art/luna.webp?v=3',
  'art/arena.webp?v=5',
  'enzo-mathias.js?v=19',
  'arena-room.js?v=2',
  'arena-premium.mjs?v=6',
  'vendor/three.module.js',
  'vendor/GLTFLoader.js',
  'vendor/BufferGeometryUtils.js',
  'vendor/SkeletonUtils.js',
  'arena/moves.glb',
  'arena/kids/enzo-lo.kid?v=1',
  'arena/kids/mathias-lo.kid?v=1',
  'arena/kids/camila-lo.kid?v=1',
  'arena/kids/amanda-lo.kid?v=1',
  'arena/kids/snyder-lo.kid?v=1',
  'arena/kids/sofi-lo.kid?v=1',
  'arena/kids/nico-lo.kid?v=1',
  'arena/kids/kiara-lo.kid?v=1',
  'arena/kids/leo-lo.kid?v=1',
  'arena.css?v=11',
  'arena-real.mjs?v=3',
  'kids-3d.mjs?v=3',
  'blasters.mjs?v=2',
  'art/enzo.webp?v=2',
  'art/mathias.webp?v=2',
  'art/camila.webp?v=2',
  'art/amanda.webp?v=2',
  'art/snyder.webp?v=2',
  'art/sofi.webp?v=2',
  'art/nico.webp?v=2',
  'art/kiara.webp?v=2',
  'art/leo.webp?v=2',
  'art/pov-spark.webp?v=1',
  'art/pov-plasma.webp?v=1',
  'art/pov-dragon.webp?v=1',
  'art/pov-ice.webp?v=1',
  'art/pov-nova.webp?v=1',
  'art/pov-comet.webp?v=1',
  'art/b-spark.webp?v=1',
  'art/b-plasma.webp?v=1',
  'art/b-dragon.webp?v=1',
  'art/b-ice.webp?v=1',
  'art/b-nova.webp?v=1',
  'art/b-comet.webp?v=1',
  'kart.js?v=5',
  'kart.css?v=2',
  'kw-kart.mjs?v=3',
  'kw-progress.js?v=1',
  'kart/track.mjs?v=1',
  'kart/sim.mjs?v=1',
  'kart/carts.mjs?v=2',
  'kart/world.mjs?v=2',
  'kart/audio.mjs?v=1',
  'art/kart.webp?v=1',
  'art/kart-playa.webp?v=1',
  'art/kart-jaguar.webp?v=1',
  'art/kart-noche.webp?v=1',
  'studio.css?v=9',
  'studio.js?v=9',
  'walkie.js?v=5',
  'radio-core.mjs?v=1',
  'bm/4/4/7.jpeg',
  'bm/5/8/15.jpeg',
  'bm/6/16/30.jpeg',
  'bm/6/17/30.jpeg',
  'bm/7/33/60.jpeg',
  'bm/7/34/60.jpeg',
  'fish.css?v=1',
  'theme.css?v=2',
  'home-scene.js?v=2',
  'fish-charts.js?v=2',
  'adventures-3d.mjs?v=3',
  'fonts/gabarito.woff2?v=1',
  'house-3d.mjs?v=2',
  'pokemon.css?v=5',
  'pokemon.js?v=6',
  'pk/scan-worker.mjs?v=5',
  'pk/eye-worker.mjs?v=2',
  'pk/see.mjs?v=2',
  'pk/ort.wasm.min.mjs',
  'pk/ort-wasm-simd-threaded.mjs',
  'pk/catalog-v2.mjs',
  'palabra.html',
  'pk/film.mjs',
  'pk/cards.json',
  'art/cards.webp?v=1',
  'word.css?v=2',
  'tube.js?v=6',
  'tube.css?v=4',
  'card-prices.js?v=3',
  'word.js?v=2',
  'palabra.json?v=1',
  'pk-fx.js?v=1',
  'pk-duel.js?v=1'
];
self.addEventListener('install', e => {
  // Prioritize the entry page and movie player. Reuse the immutable
  // data and reuse only complete, successful responses with matching versions.
  e.waitUntil((async()=>{
    const c=await caches.open(SHELL);
    const previous=(await caches.keys()).filter(k=>k!==SHELL&&k.startsWith('ff-shell-')).pop();
    const old=previous?await caches.open(previous):null;
    const rank=f=>/^(?:\.\/|index\.html|movie-|movies\.|app\.|shell\.|i18n\.|kw\.|leaflet|world\.)/.test(f)?0:/^[^/]+\.(js|css|webmanifest)(\?|$)/.test(f)?1:2;
    const todo=[...new Set(FILES)].sort((a,b)=>rank(a)-rank(b));
    async function collect(){
      while(todo.length){
        const f=todo.shift();
        const reuse=/^(pacific\.bin|golfo\.webp|costa\.json|sea\/[^?]+|fonts\/gabarito\.woff2)\?v=/.test(f);
        const versioned = /[?&]v=[^&]+/.test(f) && !/\.html[?]/.test(f);
        const prior=old&&(reuse||versioned)?await old.match(f):null;
        const r=prior&&prior.ok?prior:await fetch(new Request(f,{cache:'no-cache',priority:rank(f)===0?'auto':'low'}));
        if(r.ok)await c.put(f,r);
        else if(!f.startsWith('bm/'))throw Error('Missing app file '+f);
      }
    }
    await Promise.all(Array.from({length:2},collect));
    return self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('ff-shell-') && k !== SHELL) || k === 'ff-tiles-v1').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Preserve the server's original media range responses and isolate the TV player.
  if (url.origin === location.origin && /\/(tv-clock\.mp4|tv\.html)$/.test(url.pathname)) return;
  // Songs, voice and large card assets have their own storage.
  if (url.origin === location.origin &&
      ['/songs/', '/voice/', '/pk/big/'].some(folder => url.pathname.includes(folder))) return;
  // Cached original VR video: Safari requests byte ranges even for small MP4s.
  if(url.origin===location.origin && /\/vr-(haunted-house|midnight-crypt|sky-coaster)\.mp4$/.test(url.pathname)){
    e.respondWith((async () => {
      const cache = await caches.open(SHELL);
      const full = await cache.match(req.url, {ignoreSearch: true});
      if (!full) return fetch(req);
      const range = req.headers.get('Range');
      if (!range) return full;
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match) return fetch(req);
      const data = await full.arrayBuffer(), size = data.byteLength;
      const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2] || 0));
      const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
      if (start >= size || end < start) {
        return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + size}});
      }
      return new Response(data.slice(start, end + 1), {
        status: 206,
        headers: {
          'Content-Type': 'video/mp4',
          'Content-Length': String(end - start + 1),
          'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
          'Accept-Ranges': 'bytes'
        }
      });
    })());
    return;
  }
  if (url.origin === location.origin) {
    // app files: newest copy when online (4 s limit), else the saved one
    e.respondWith(caches.open(SHELL).then(async c => {
      // A version bump changes the exact URL. Never mix different script versions.
      if (url.searchParams.has('v') && /\.(js|css|mjs)$/.test(url.pathname) && req.cache !== 'no-store' && req.cache !== 'reload') {
        const exact = await c.match(req);
        if (exact && exact.ok) return exact;
      }
      // This regional depth tile is immutable per version. Re-use the installed copy even at sea.
      const staticFiles = [
        '/pacific.bin',
        '/golfo.webp',
        '/costa.json',
        '/viaje.css',
        '/viaje.js',
        '/walkie.js',
        '/radio-core.mjs',
        '/sea-ui.js',
        '/sea-map.js',
        '/dive-3d.mjs',
        '/sea/depth.png',
        '/sea/coast.png',
        '/sea/relief.webp',
        '/fonts/gabarito.woff2'
      ];
      if ((url.searchParams.has('v') && staticFiles.some(n => url.pathname.endsWith(n))) ||
          url.pathname.endsWith('/vendor/three.module.js')) {
        const tile = await c.match(req);
        if (tile) return tile;
      }
      const saved = async () => (await c.match(req))
        || (url.pathname.endsWith('/palabra.html') ? await c.match('palabra.html') : null)
        || (req.mode === 'navigate' ? (await c.match('index.html')) || (await c.match('./')) : null)
        || (!/\.(js|css|mjs)$/.test(url.pathname) && await c.match(req, {ignoreSearch:true}));
      let late; const net = new Promise(res => {
        const entry = req.mode === 'navigate' && (url.pathname === new URL('./', self.location.href).pathname ||
          url.pathname === new URL('index.html', self.location.href).pathname);
        const t = setTimeout(() => res(null), entry ? 900 : 4000);
        late = fetch(req, { cache: 'no-cache' });
        late.then(r => {
          clearTimeout(t);
          if (r.ok) c.put(req, r.clone()).catch(() => {});
          res(r.ok ? r : null);
        }).catch(() => { clearTimeout(t); res(null); });
      });
      // Large files on a slow connection: wait for the download instead of reporting offline.
      return (await net) || (await saved()) || (await late.then(r => r.clone()).catch(() => null)) || new Response('Offline', { status: 503 });
    }));
    return;
  }
  // Small covers of the songs: kept on the phone the first time they are seen, so lists look the same with no signal.
  if (url.hostname === 'i.ytimg.com' && url.pathname.endsWith('/mqdefault.jpg')) {
    e.respondWith(caches.open('ff-thumbs-v1').then(async c =>
      (await c.match(url.href)) || fetch(url.href, {mode:'cors', credentials:'omit', referrerPolicy:'no-referrer'}).then(r => {
        if (r.ok) c.put(url.href, r.clone()).catch(() => {});
        return r;
      })
    ));
    return;
  }
  if (/elevation-tiles-prod|openseamap|tiles\.maps\.eox\.at/.test(url.href)) {
    // Update must reach the map source. The page validates each replacement first.
    if (['no-cache','reload','no-store'].includes(req.cache)) return;
    e.respondWith(caches.open(TILES).then(async c => (await c.match(req.url)) || fetch(req).then(r => { if (r.ok) c.put(req.url, r.clone()).catch(() => {}); return r; })));
  }
});
