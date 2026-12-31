/* Kike World shell — home screen, games hub and the main menu. Loads after app.js; every tab drives the app's own view switcher. */
(() => {
  'use strict';
  const app = document.getElementById('app'), nav = document.getElementById('mainNav'), $ = id => document.getElementById(id); if (!app || !nav || window.KWShell) return;
  document.head.appendChild($('shellStyle')); document.head.appendChild($('themeStyle')); document.body.classList.add('kw-shell');
  const es = () => (document.documentElement.lang || 'es').startsWith('es'), t = (e, s) => es() ? s : e, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // Draw the menu and shortcuts on the same 24 unit grid.
  const I = {
    times:'<circle cx="12" cy="12" r="9"/><path d="M12 6.5v6l4 2"/>',
    home:'<path class="tone" d="M2 10.5 10.5 3q1.5-1.3 3 0L22 10.5M4.5 9.5v9A2.5 2.5 0 0 0 7 21h10a2.5 2.5 0 0 0 2.5-2.5v-9"/><path d="M9.5 21v-6a2.5 2.5 0 0 1 5 0v6"/>',
    music:'<path class="tone" d="m8.5 9 12-3V2.5l-12 3z"/><path d="M8.5 9v8.6M20.5 6v8.6"/><g class="solid" transform="rotate(-18 12 16)"><ellipse cx="4.8" cy="16.3" rx="3.7" ry="2.85"/><ellipse cx="17.1" cy="17.1" rx="3.7" ry="2.85"/></g>',
    movies:'<path class="tone" d="M2.5 10.5h19v8.25q0 2.25-2.25 2.25H4.75Q2.5 21 2.5 18.75Z"/><path d="m2.5 10.5-.86-3.4Q1.22 5.3 3 4.95l14.8-3.07q1.88-.39 2.23 1.42l.56 2.92zM5.2 4.67l3.6 4.25m2.44-5.46 3.5 4.06"/><path class="solid" d="M10.3 13.1q0-.85.8-.4l4.22 2.42q.9.5 0 1L11.1 18.6q-.8.4-.8-.44z"/>',
    tube:'<path d="m8.600 2.600 3.400 3.900 3.400-3.900"/><rect class="tone" x="2.500" y="6.500" width="19" height="13.500" rx="4"/><path class="solid" d="M10.100 10.700q0-1 .9-.5l4.200 2.500q.9.550 0 1.100l-4.200 2.500q-.9.500-.9-.5z"/>',
    pokemon:'<path d="M7.200 5.600 3.900 6.500Q2.300 7 2.700 8.600l2.600 9.700q.500 1.500 2 1.200"/><rect class="tone" x="8.700" y="3" width="12" height="17" rx="2.300" transform="rotate(7 14.700 11.500)"/><path class="solid" d="m15.700 6.300-4 5.900h2.700l-1.200 4.700 4.400-6.300h-2.900z"/>',
    fish:'<path class="tone" d="M2 12C6 6 11 5 17 10l4.6-3q-1.4 5 0 10L17 14C11 19 6 18 2 12Z"/><path d="M7 7.7q3-3 7-3l-1.5 3.1M9 17l3 2.8 1.4-3.4M8.3 8.5q2.3 3.5 0 7"/><circle class="solid" cx="6.3" cy="11.6" r="1.05"/>',
    games:'<path class="tone" d="M8 6h8q4 0 5 5l1.1 6Q22 22 18.5 19L15 16H9l-3.5 3Q2 22 2 17l1-6q1-5 5-5Z"/><path d="M6 11h4m-2-2v4"/><g class="solid"><circle cx="15" cy="12" r="1.1"/><circle cx="17.7" cy="10" r="1.1"/></g>',
    walkie:'<path d="M8.2 8.2a5.3 5.3 0 0 0 0 7.6m7.6 0a5.3 5.3 0 0 0 0-7.6M5.2 5.2a9.6 9.6 0 0 0 0 13.6m13.6 0a9.6 9.6 0 0 0 0-13.6M12 13v8"/><circle class="solid" cx="12" cy="12" r="2.55"/>',
    map:'<path class="tone" d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3z"/><path d="M9 3v15m6-12v15"/>',
    water:'<path d="M2 18q2.5-2.3 5 0t5 0 5 0 5 0M2 13c5 0 6-9 13-9q6 0 7 5c-5-4-9 3-4 4q2-1 4 0M4 13q2-1 4 0t5 0"/>',
    spots:'<path class="tone" d="M12 22Q4.3 14 4.3 9A7.7 7.7 0 0 1 19.7 9Q19.7 14 12 22Z"/><circle cx="12" cy="9.5" r="2.8"/>',
    setup:'<path class="tone" d="m9 4 1-2h4l1 2 2 1.2 2.5.1 2 3.5-1.3 2v2.4l1.3 2-2 3.5-2.5.1L15 20l-1 2h-4l-1-2-2-1.2-2.5-.1-2-3.5 1.3-2v-2.4l-1.3-2 2-3.5L7 5.2Z"/><circle cx="12" cy="12" r="3.5"/>',
    studio:'<path d="M2.5 10v4M7 5v14m5-16v18m5-14v10m4.5-7v4"/>',
    play:'<path d="M7 5.5q0-1.6 1.6-.8l11 6.4q1.5.9 0 1.8l-11 6.4q-1.6.8-1.6-.8Z"/>',
    tv:'<rect class="tone" x="7" y="2.5" width="10" height="19" rx="3.6"/><circle cx="12" cy="8.2" r="2.1"/><path d="M10 13.6h.01M14 13.6h.01M10 17h.01M14 17h.01"/>',
    ana:'<path class="tone" d="M12 20.5s-8-4.6-8-10.6A4.6 4.6 0 0 1 12 7.3a4.6 4.6 0 0 1 8 2.6c0 6-8 10.6-8 10.6Z"/><path d="M8.5 11.5h2l1-2 1.5 4 1-2h1.5"/>',
    pause:'<path d="M8 5v14M16 5v14"/>',go:'<path d="M5 12h14m-6-6 6 6-6 6"/>'
  };
  const ic = n => '<svg class="kwGlyph" viewBox="0 0 24 24" aria-hidden="true">' + I[n] + '</svg>';
  const GROUP = { home: ['home'], music: ['music', 'studio'], movies: ['movies'], tube: ['tube'], ana: ['ana'], tv: ['tv'], fishing: ['map', 'fish', 'water', 'spots'], games: ['games', 'game', 'arena', 'kart', 'mx', 'soccer', 'ww3', 'pokemon'], walkie: ['walkie'] };
  const NAME = { ana: ['Ana', 'Ana'], tv: ['Remote', 'Control'], home: ['Home', 'Inicio'], music: ['Music', 'Música'], fishing: ['Fishing', 'Pesca'], games: ['Games', 'Juegos'], movies: ['Movies', 'Cine'], tube: ['YouTube', 'YouTube'], pokemon: ['Pokémon', 'Pokémon'], walkie: ['Radio', 'Radio'], fish: ['Best times', 'Mejores horas'], map: ['Map', 'Mapa'], water: ['Sea', 'Mar'], spots: ['Spots', 'Puntos'], setup: ['Settings', 'Ajustes'], studio: ['Add music', 'Agregar música'] }, nm = k => NAME[k][es() ? 1 : 0];
  let last = { fishing: 'map', music: 'music' }, cur = '', group = 'home';
  const cinema = $('v-movies');
  if (cinema) {
    const setBadge = () => {
      const title = cinema.querySelector('.kwHi h2');
      if (title && !title.querySelector('.kwGlyph')) title.insertAdjacentHTML('afterbegin',ic('movies'));
    };
    new MutationObserver(setBadge).observe(cinema,{childList:true});
    setBadge();
  }
  const bar = document.createElement('div'); bar.id = 'kwBar'; bar.setAttribute('role', 'tablist'); bar.innerHTML = Object.keys(GROUP).map(g => '<button role="tab" data-g="' + g + '">' + ic(g === 'fishing' ? 'fish' : g) + '<span></span></button>').join(''); app.appendChild(bar);
  const sub = document.createElement('div'); sub.id = 'kwSub'; sub.setAttribute('role', 'tablist'); sub.hidden = true; app.querySelector('header').after(sub);
  const gear = document.createElement('button'); gear.id = 'kwGear'; gear.innerHTML = ic('setup'); app.querySelector('header').appendChild(gear); gear.onclick = () => go('setup');
  // Draw from the same displayed values as the marine table. Missing readings
  // produce gaps. A slider selects a forecast row without changing the forecast.
  let selectedMetric=1;
  function seaGraph(view) {
    const flow=view.querySelector('.seaFlow'),table=flow?.querySelector('table');
    if (!table || view.querySelector('.forecast')) return;
    const data=Array.from(table.tBodies[0]?.rows||[],r=>Array.from(r.cells,c=>c.textContent.trim()));
    if(data.length<2)return;
    const headings=Array.from(table.tHead?.rows[0]?.cells||[],c=>c.textContent);
    const val=s=>{const m=/^([0-9]+(?:[.,][0-9]+)?)\s*(?:m|s|kn|%)$/.exec(s);return m?Number(m[1].replace(',','.')):null};
    const series=headings.map((name,i)=>({name,i,values:data.map(row=>val(row[i]))})).filter(s=>s.i>0&&s.values.filter(v=>v!==null).length>1);
    if(!series.length)return;
    const div=document.createElement('div');
    div.className='forecast';
    div.innerHTML='<div class="fcControls"></div><output><span></span><b></b></output><div class="fcPlot"><div class="fcScale" aria-hidden="true"><span></span><span></span><span>0</span></div><svg viewBox="0 0 600 152" preserveAspectRatio="none" role="slider" tabindex="0" aria-valuemin="1"></svg></div><div class="fcAxis"><span></span><span></span></div>';
    const graph=div.querySelector('svg'),out=div.querySelector('output'),controls=div.querySelector('.fcControls'),axis=div.querySelector('.fcAxis');
    const count=data.length,x=j=>12+576*j/(count-1);
    let index=0,current,limit;
    axis.firstChild.textContent=data[0][0];axis.lastChild.textContent=data[count-1][0];
    graph.setAttribute('aria-valuemax',count);
    function pick(j) {
      index=Math.max(0,Math.min(count-1,j));
      graph.querySelector('.marker').setAttribute('transform','translate('+x(index)+' 0)');
      const reading=current.values[index],point=graph.querySelector('.fcPoint');
      point.setAttribute('visibility',reading===null?'hidden':'visible');
      point.setAttribute('transform','translate(0 '+(136-reading/limit*122)+')');
      const [date,value]=[data[index][0],data[index][current.i]];
      out.firstChild.textContent=date;out.lastChild.textContent=value;
      graph.setAttribute('aria-valuenow',index+1);
      graph.setAttribute('aria-valuetext',date+' · '+value);
    }
    function plot(s) {
      selectedMetric=s.i;current=s;
      const peak=Math.max(.1,...s.values.filter(v=>v!==null));
      const unit=peak<=.5?.2:peak<=2?.5:peak<=8?1:peak<=25?2:10;
      const max=limit=s.i===5?100:Math.ceil(peak/unit)*unit;
      const scale=div.querySelector('.fcScale');
      scale.firstChild.textContent=String(Number(max.toFixed(2)));
      scale.children[1].textContent=String(Number((max/2).toFixed(2)));
      const y=v=>136-v/max*122;
      let line='',shade='',dots='',a=0;
      s.values.forEach((v,j)=>{
        if(v===null)return;
        const start=!j||s.values[j-1]===null;
        if(start)a=x(j);
        const cmd=(start?'M':'L')+x(j)+' '+y(v);
        line+=cmd;shade+=cmd;
        if(j===count-1||s.values[j+1]===null)shade+='V136H'+a+'Z';
        dots+='<path d="M'+x(j)+' '+y(v)+'h.01" vector-effect="non-scaling-stroke"/>';
      });
      graph.setAttribute('aria-label',s.name);
      graph.innerHTML='<defs><linearGradient id="kwArea" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#4debce" stop-opacity=".46"/><stop offset="1" stop-color="#28cabb" stop-opacity=".03"/></linearGradient></defs>'+
        '<path d="M12 14H588M12 75H588M12 136H588" fill="none" stroke="#8dbbce" stroke-opacity=".29" stroke-dasharray="3 5"/>'+
        '<path fill="url(#kwArea)" d="'+shade+'"/><path fill="none" stroke="#60efdb" stroke-linejoin="round" stroke-width="2.3" vector-effect="non-scaling-stroke" d="'+line+'"/>'+
        '<g stroke="#b5fff3" stroke-width="5" stroke-linecap="round">'+dots+'</g><g class="marker"><path d="M0 5V141" stroke="#ffd786" stroke-width="1.65" vector-effect="non-scaling-stroke"/><g class="fcPoint" stroke-linecap="round"><path d="M0 0h.01" vector-effect="non-scaling-stroke" stroke="#092334" stroke-width="14"/><path d="M0 0h.01" vector-effect="non-scaling-stroke" stroke="#ffcf7d" stroke-width="9"/></g></g>';
      Array.from(controls.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(series[j]===s)));
      pick(index);
    }
    for(const s of series){
      const b=document.createElement('button');b.type='button';b.textContent=s.name;
      b.onclick=()=>plot(s);controls.appendChild(b);
    }
    const point=e=>{const b=graph.getBoundingClientRect();pick(Math.round(((e.clientX-b.left)*600/b.width-12)/576*(count-1)))};
    graph.onpointerdown=e=>{try{graph.setPointerCapture(e.pointerId)}catch(_){}point(e)};
    graph.onpointermove=e=>{if(graph.hasPointerCapture?.(e.pointerId))point(e)};
    graph.onkeydown=e=>{
      const k={ArrowRight:index+1,ArrowUp:index+1,ArrowLeft:index-1,ArrowDown:index-1,Home:0,End:count-1}[e.key];
      if(typeof k==='number'){e.preventDefault();pick(k)}
    };
    plot(series.find(s=>s.i===selectedMetric)||series[0]);
    (flow.closest('details')||flow).before(div);
  }
  const water=$('v-water');
  if(water){
    new MutationObserver(()=>seaGraph(water)).observe(water,{childList:true});
    seaGraph(water);
  }
  function go(v) {
    if (v === 'world3d') { window.KWWorld3D.open(); return; }
    const b = nav.querySelector('[data-v="' + v + '"]'); if (b) b.click(); else if (typeof selectView === 'function') selectView(v); }
  bar.onclick = e => { const b = e.target.closest('button'); if (!b) return; const g = b.dataset.g; go(g === 'fishing' ? 'map' : g === 'music' ? 'music' : g); };
  sub.onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.v); };

  const home = $('v-home'), games = $('v-games');
  const card = (v, art, title, text, cta) => '<button class="kwGame" data-go="' + v + '"><img src="' + art + '" alt="" loading="lazy" decoding="async" width="900" height="620"><span class="in"><b>' + title + '</b><small>' + text + '</small><i>' + ic('play') + cta + '</i></span></button>';
  function gameCards() {
    return card('world3d', 'world3d-dolphins.jpg?v=1', '3D World',
      t('360° VR, haunted houses, rides and ocean adventures', 'RV 360°, casas embrujadas, atracciones y aventuras en el mar'),
      t('Watch', 'Ver')) + card('soccer', 'soccer/kickoff.webp?v=1', 'Moto Soccer', t('Giant ball. Turbo bikes. 1 vs 1 or 2 vs 2 on one screen or two phones.', 'Balón gigante y motos con turbo. 1 vs 1 o 2 vs 2 en una pantalla o dos teléfonos.'), t('Play', 'Jugar')) + card('mx', 'art/mx.webp?v=1', 'Dirt Rush MX', t('1 vs 1 on one screen or two phones. Wheelies, drifts and flips!', '1 vs 1 en una pantalla o dos teléfonos. ¡Wheelies, derrapes y vueltas!'), t('Ride', 'Correr')) + card('kart', 'art/kart.webp?v=1', 'Kike Gold Cart', t('Drift, jump and chase three medals with up to 6 racers', 'Derrapes, saltos y tres medallas para hasta 6 pilotos'), t('Race', 'Correr')) + card('game', 'art/luna.webp?v=3', 'Camila', t('Find five butterflies in Luna’s house and explore 54 outings', 'Busca cinco mariposas en la casa de Luna y disfruta de 54 juegos'), t('Play', 'Jugar')) + card('arena', 'art/arena.webp?v=5', 'Enzo vs Mathias', t('Six new designs, team battles and superpowers for up to 6 players', 'Seis diseños nuevos, equipos y superpoderes para hasta 6'), t('Play', 'Jugar')) + card('ww3', 'ww3/hero.webp?v=4', 'World War III', t('For grown-ups. Ukraine or Russia. Big fields, base building, soldiers who think for themselves, and online 1 vs 1.', 'Para adultos. Ucrania o Rusia. Campos enormes, construcción de bases, soldados que piensan solos y 1 vs 1 en línea.'), t('Deploy', 'Desplegar')) + card('pokemon', 'art/cards.webp?v=1', t('Pokémon cards', 'Cartas Pokémon'), t('An album for each kid. The camera reads the cards.', 'Un álbum para cada niño. La cámara lee las cartas.'), t('Open', 'Abrir')); }
  // tide and next good hour, for the bar inside the sea picture
  function fishing() {
    try { const p = crParts(Date.now()), a = analyzeDay(crMidnight(p.y, p.m, p.d)), n = Date.now(), h = tideAt(n), up = tideAt(n + 6e5) > h, b = a.best.find(w => w.b > n); return '<span><small>' + (up ? t('Sea coming in', 'Mar subiendo') : t('Sea going out', 'Mar bajando')) + '</small><b>' + h.toFixed(1) + ' m</b></span><span><small>' + (b ? b.a <= n ? t('Good now, until', 'Buena ahora, hasta') : t('Next good hour', 'Próxima hora buena') : t('Good hours', 'Horas buenas')) + '</small><b>' + (b ? esc(fmtTime(b.a <= n ? b.b : b.a)) : t('Tomorrow', 'Mañana')) + '</b></span><i>' + ic('go') + '</i>'; } catch (_) { return '<span><b>' + t('Fishing today', 'Pesca hoy') + '</b></span><span></span><i>' + ic('go') + '</i>'; }
  }
  function song() { try { const s = KWApp.song(); return s ? [s.title, s.artist] : null; } catch (_) { return null; } }
  const playing = () => { try { return KWApp.playing(); } catch (_) { return false; } };
  function paintSong() { const s = song(), m = home.querySelector('.kwSong'); if (!m) return; const on = playing(), k = [s, on, es()].join('|'); if (m.dataset.k === k) return; m.dataset.k = k; m.classList.toggle('listening',on); m.querySelector('small').textContent = on ? t('Now playing', 'Sonando ahora') : t('Your music', 'Tu música'); m.querySelector('b').textContent = s ? s[0] : t('Open your library', 'Abre tu biblioteca'); m.querySelector('span span').textContent = s ? s[1] || '' : ''; const b = m.querySelector('.kwPlay'); b.innerHTML = ic(on ? 'pause' : 'play'); b.classList.toggle('on', on); b.setAttribute('aria-label', on ? t('Pause', 'Pausa') : t('Play', 'Reproducir')); }
  const wave = '<span class="kwWave" aria-hidden="true">' + Array.from({length:62}, (_,i)=>{
    const amp = Math.pow(Math.sin(i*.235),2)*.52 + .36*Math.pow(Math.cos(i*1.34),2);
    return '<i style="height:'+Math.round(10+amp*88)+'%;animation-delay:-'+(i%13)*.11+'s"></i>';
  }).join('')+'</span>';
  function paintHome() {
    const h = +new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/Costa_Rica' }) % 24, hi = h < 5 || h >= 19 ? t('Good evening', 'Buenas noches') : h < 12 ? t('Good morning', 'Buenos días') : t('Good afternoon', 'Buenas tardes'); let who = ''; try { who = KWApp.profile() || ''; } catch (_) {}
    const date = new Date().toLocaleDateString(es() ? 'es-CR' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Costa_Rica' });
    home.innerHTML = '<div class="kwWrap"><button class="hs" data-go="map"><canvas aria-hidden="true"></canvas><span class="t"><p>' + esc(date) + '</p><h2>' + esc(hi + (who ? ', ' + who : '')) + '</h2></span><span class="b">' + fishing() + '</span></button><div class="kwCard kwSong"><button class="kwOpen" data-go="music"><img src="kw-jaguar.webp" alt="" width="84" height="84"><span><small></small><b></b><span></span></span></button>' + wave + '<button class="kwPlay" data-play></button></div><div class="kwHead kwOut"><h3>' + ic('games') + t('Games', 'Juegos') + '</h3></div><div class="kwGames">' + gameCards() + '</div>' + (window.KWAna ? KWAna.home() : '') + (window.KWMovies ? '<div class="kwHead kwOut"><h3>' + ic('movies') + t('Movies', 'Películas') + '</h3><button class="kwAll" data-go="movies">' + t('See all', 'Ver todas') + '</button></div>' + KWMovies.strip() : '') + '<div class="kwHead kwOut"><h3>' + ic('map') + t('Everything else', 'Todo lo demás') + '</h3></div><div class="kwTiles">' + ['map', 'water', 'spots', 'tv', 'walkie', 'studio', 'setup'].map(v => '<button data-go="' + v + '">' + ic(v) + '<span>' + nm(v) + '</span></button>').join('') + '<button data-rest><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.500C10 5 7 4.500 3.500 5v13c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500zM12 6.500v13"/></svg><span>' + t('Verses', 'Versículos') + '</span></button></div></div>'; paintSong(); if (home.classList.contains('show') && !document.body.classList.contains('kw-rest')) window.KWScene?.start(home.querySelector('.hs canvas'));
  }
  function paintGames() { games.innerHTML = '<div class="kwWrap"><div class="kwHi"><p>' + t('Pick a game', 'Elige un juego') + '</p><h2>' + ic('games') + t('Games', 'Juegos') + '</h2></div><div class="kwGames big">' + gameCards() + '</div></div>'; }
  for (const v of [home, games]) v.addEventListener('click', e => { const p = e.target.closest('[data-play]'); if (p) { if (!song()) { go('music'); return; } try { KWApp.toggle(); } catch (_) { go('music'); } setTimeout(paintSong, 80); return; } const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
  function labels() { bar.querySelectorAll('button').forEach(b => b.querySelector('span').textContent = nm(b.dataset.g)); gear.setAttribute('aria-label', nm('setup')); if (cur) sync(true); paintHome(); paintGames(); }
  function sync(force) {
    const s = document.querySelector('section.view.show'), v = s ? s.id.slice(2) : ''; if (!v || (v === cur && force !== true)) return; const was = cur; cur = v; const g = Object.keys(GROUP).find(k => GROUP[k].includes(v)); group = g || ''; if (g && last[g]) last[g] = v === 'studio' ? 'music' : v; bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.g === g)); gear.classList.toggle('on', v === 'setup'); document.body.classList.toggle('kw-immersive', v === 'game' || v === 'arena' || v === 'kart' || v === 'mx' || v === 'soccer' || v === 'ww3'); document.body.dataset.view = v;
    const aboard = g === 'fishing';
    document.body.classList.toggle('kwFishing',aboard);
    sub.setAttribute('aria-label',aboard ? nm('fishing') : nm('music'));
    const tabs = aboard ? [...GROUP.fishing,'home'] : g === 'music' ? ['music', 'studio'] : null; sub.hidden = !tabs; if (tabs) sub.innerHTML = tabs.map(k => '<button role="tab" data-v="' + k + '" aria-selected="' + (k === v) + '">' + (aboard ? ic(k==='fish'?'times':k)+'<span>'+(k==='fish'?t('Times','Horas'):nm(k))+'</span>' : nm(k)) + '</button>').join('');
    if (v !== 'home' && was === 'home' && window.KWScene?.cur?.cv === home.querySelector('.hs canvas')) KWScene.stop();
    if (v === 'home' && was !== 'home') { paintHome(); home.scrollTop = 0; } if (v === 'map') setTimeout(() => dispatchEvent(new Event('resize')), 60);
  }
  new MutationObserver(() => sync()).observe(app.querySelector('main'), { subtree: true, attributes: true, attributeFilter: ['class'] });
  new MutationObserver(labels).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  setInterval(() => { if (cur === 'home' && !document.hidden) paintSong(); }, 700); setInterval(() => { if (cur === 'home' && !document.hidden) { const f = home.querySelector('.hs .b'); if (f) f.innerHTML = fishing(); } }, 6e4);
  // Installed on an iPhone, the page can be measured shorter than the screen by the height of the clock bar, leaving a black strip below. Make the page itself as tall as the screen.
  const fit = () => { const alone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches, full = Math.max(screen.height, screen.width), gap = innerHeight > innerWidth ? full - innerHeight : 0, on = alone && /iPhone|iPad/.test(navigator.userAgent) && (gap > 15 && gap < 90 || gap === 0 && document.documentElement.classList.contains('kw-tall') && innerHeight > innerWidth), root = document.documentElement; root.classList.toggle('kw-tall', on); root.style.setProperty('--kwH', on ? full + 'px' : '100%'); };
  fit(); for (const n of ['resize', 'orientationchange', 'pageshow']) addEventListener(n, () => { fit(); setTimeout(fit, 400); }); setTimeout(fit, 1200); addEventListener('scroll', () => { if (document.documentElement.classList.contains('kw-tall') && scrollY) scrollTo(0, 0); }, { passive: true });
  // Nobody should have to know what a version is: a page left open updates itself when nothing is going on, or offers a button.
  const parts = t => new Map([...t.matchAll(/([\w-]+\.(?:js|css))\?v=(\d+)/g)].map(m => [m[1], +m[2]])), mine = parts([...document.querySelectorAll('script[src],link[href]')].map(e => e.getAttribute('src') || e.getAttribute('href')).join(' ')); let checked = 0, pill = null;
  const calm = () => !['ana', 'tv', 'music', 'studio', 'walkie', 'game', 'arena', 'kart', 'mx', 'soccer', 'ww3', 'setup'].includes(cur) && ![...document.querySelectorAll('audio,video')].some(a => !a.paused) && !window.KWApp?.playing?.() && !document.querySelector('#dlg.show,#kw3d[open],#mvP.on,#pkScan.on,#pkSheet.on,#kwRest:not([hidden])') && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
  async function renew() { if (document.hidden || Date.now() - checked < 60000 || !navigator.onLine) return; checked = Date.now(); try { const r = await fetch('index.html', { cache: 'no-store' }); if (!r.ok) return; const now = [...parts(await r.text())].filter(([f, v]) => mine.has(f) && v > mine.get(f)).join(); if (!now) return; if (calm() && sessionStorage.kwRenewed !== now) { sessionStorage.kwRenewed = now; location.reload(); return; } if (!pill) { pill = document.createElement('button'); pill.id = 'kwNew'; pill.onclick = () => { if (cur === 'arena') { try { sessionStorage.kwArenaGo = '1'; } catch (_) {} location.hash = 'arena'; } location.reload(); }; document.body.append(pill); } pill.textContent = es() ? 'Hay una versión nueva · Actualizar' : 'New version · Update'; pill.hidden = document.querySelector('#v-arena.show')?.dataset.state === 'game'; } catch (_) {} }
  document.addEventListener('visibilitychange', () => setTimeout(renew, 800)); setInterval(renew, 120000); setTimeout(renew, 5000);
  window.KWShell = { go, get view() { return cur; } }; labels(); sync(true);

  // A shared 3D World link uses the normal app lock and returns to Games on exit.
  function openWorldLink() {
    const url = new URL(location.href);
    if (url.searchParams.get('play') !== '3d') return;
    const lock = $('lock');
    if (!lock || !window.KWWorld3D) return;
    const unlocked = () => {
      if (!lock.classList.contains('hide')) return;
      observer.disconnect();
      if (cur !== 'games') go('games');
      url.searchParams.delete('play');
      url.hash = 'games';
      try { history.replaceState(history.state, '', url); } catch (_) {}
      games.scrollTop = 0;
      games.querySelector('[data-go="world3d"]')?.focus({ preventScroll: true });
      go('world3d');
    };
    const observer = new MutationObserver(unlocked);
    observer.observe(lock, { attributes: true, attributeFilter: ['class'] });
    unlocked();
  }
  openWorldLink();
})();
