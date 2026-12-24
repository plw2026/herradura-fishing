/* Kike World — Movies. Only films that are free to share: open movies (Creative Commons) and old films in the public domain, played straight from the Internet Archive with no ads or pop-ups. */
(() => {
  'use strict';
  const app = document.getElementById('app'), main = app?.querySelector('main'), nav = document.getElementById('mainNav'); if (!main || !nav || window.KWMovies) return;
  const es = () => (document.documentElement.lang || 'es').startsWith('es'), t = (e, s) => es() ? s : e, pick = a => a[es() ? 1 : 0], esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const BASE = 'https://archive.org/download/', ART = 'https://commons.wikimedia.org/wiki/Special:FilePath/', path = s => s.split('/').map(encodeURIComponent).join('/');
  const BL = 'Blender Foundation · blender.org · CC BY', PD = ['Public domain', 'Dominio público'];
  /* talk: 0 no dialogue, 1 silent film with signs in English, 2 spoken in English. src: copies of the same film; if one does not play, the next one is tried. */
  const F = [
    { id: 'llamigos', t: ['Caminandes: Llamigos', 'Caminandes: Llamigos'], y: 2016, m: 3, mb: 139, talk: 0, in: ['xmas', 'kids'], h: 214, art: 'Blender_Foundation_-_Caminandes_-_Episode_3_-_Llamigos_-_Cover_thumbnail.png', wide: 1, pos: '22%', src: ['CaminandesLlamigos/Caminandes_ Llamigos-1080p.mp4'], d: ['Koro the llama and a hungry little penguin chase the same berries in the snow.', 'La llama Koro y un pingüino con hambre persiguen las mismas frutas en la nieve.'], by: BL },
    { id: 'navidad36', t: ['Christmas Comes But Once a Year', 'La Navidad llega una vez al año'], y: 1936, m: 8, mb: 51, talk: 2, in: ['xmas', 'kids'], h: 14, src: ['ChristmasComesButOnceAYear-1936/CC-Christmas_Comes_But_Once_A_Year-512K.mp4', 'Christmas_Comes_But_Once_A_Year_1936/Christmas_Comes_But_Once_A_Year_1936_512kb.mp4'], d: ['An inventor saves Christmas for the orphans with toys made from kitchen things.', 'Un inventor les salva la Navidad a unos huerfanitos con juguetes hechos de cosas de la cocina.'] },
    { id: 'scrooge', t: ['Scrooge', 'Scrooge: Cuento de Navidad'], y: 1935, m: 78, mb: 485, talk: 2, in: ['xmas'], h: 160, src: ['Scrooge_1935/Scrooge_1935.mp4', 'Scrooge_1935/Scrooge_1935_512kb.mp4'], d: ['The old miser meets three ghosts on Christmas Eve.', 'El viejo tacaño recibe la visita de tres fantasmas en Nochebuena.'] },
    { id: 'bunny', t: ['Big Buck Bunny', 'Big Buck Bunny'], y: 2008, m: 10, mb: 339, talk: 0, in: ['kids'], h: 42, art: 'Big_buck_bunny_poster_big.jpg', src: ['BigBuckBunnyFULLHD60FPS/Big Buck Bunny - FULL HD 60FPS.mp4', 'BigBuckBunny1280x720Stereo/big_buck_bunny_720_stereo.mp4', 'BigBuckBunny_124/Content/big_buck_bunny_720p_surround.mp4'], d: ['A giant, gentle rabbit teaches three bullies of the forest a lesson.', 'Un conejo gigante y bueno les da una lección a tres abusones del bosque.'], by: BL },
    { id: 'dillama', t: ['Caminandes: Gran Dillama', 'Caminandes: Gran Dillama'], y: 2013, m: 3, mb: 126, talk: 0, in: ['kids'], h: 186, art: 'Blender_Foundation_-_Caminandes_-_Episode_2_-_Gran_Dillama_-_Cover_thumbnail.png', wide: 1, pos: '58%', src: ['Caminandes2GranDillama/02_gran_dillama_1080p.mp4'], d: ['Koro wants the fruit on the other side of the fence. The fence is electric.', 'Koro quiere la fruta del otro lado de la cerca. La cerca da toques.'], by: BL },
    { id: 'llamadrama', t: ['Caminandes: Llama Drama', 'Caminandes: Llama Drama'], y: 2013, m: 2, mb: 35, talk: 0, in: ['kids'], h: 42, art: 'Pablo_Vazquez_-_Caminandes_-_Episode_1_-_Llama_Drama_-_Cover_thumbnail.png', wide: 1, src: ['Caminandes1LlamaDrama/01_llama_drama_1080p.mp4'], d: ['Koro only wants to cross the road in Patagonia.', 'Koro solo quiere cruzar la calle en la Patagonia.'], by: BL },
    { id: 'spring', t: ['Spring', 'Primavera'], y: 2019, m: 8, mb: 48, talk: 0, in: ['kids', 'fun'], h: 160, art: 'Spring2019PillarPosterBlender.jpg', src: ['spring_blenderopenmovie/Spring - Blender Open Movie - YouTube.mp4'], d: ['A shepherd girl and her dog wake up the spring in the mountains.', 'Una pastorcita y su perro despiertan la primavera en las montañas.'], by: BL },
    { id: 'gulliver', t: ["Gulliver's Travels", 'Los viajes de Gulliver'], y: 1939, m: 76, mb: 476, talk: 2, in: ['kids', 'fun'], h: 214, art: 'Gullivers_travel_poster_3.jpg', src: ['GulliversTravels720p_652/GulliversTravels.mp4'], d: ['Gulliver wakes up on the beach of a country where everybody is tiny.', 'Gulliver despierta en la playa de un país donde todos son chiquititos.'] },
    { id: 'popeye', t: ['Popeye Meets Sindbad', 'Popeye y Simbad el Marino'], y: 1936, m: 17, mb: 92, talk: 2, in: ['kids'], h: 14, art: 'Popeye_Meets_Sinbad.PNG', src: ['popeye-the-sailor-meets-sindbad-the-sailor-1936/Popeye the Sailor Meets Sindbad the Sailor (1936).mp4', 'POPEYEMeetsSindbadTheSailor1936/POPEYE meets Sindbad The Sailor (1936).mp4'], d: ['Popeye, his spinach and an island full of monsters.', 'Popeye, sus espinacas y una isla llena de monstruos.'] },
    { id: 'sintel', t: ['Sintel', 'Sintel'], y: 2010, m: 15, mb: 283, talk: 2, age: 10, in: ['fun'], h: 14, art: 'Sintel_poster.jpg', src: ['Sintel/sintel-2048-stereo.mp4', 'Sintel/sintel-2048-stereo_512kb.mp4'], d: ['A girl crosses the world looking for the little dragon she raised.', 'Una muchacha cruza el mundo buscando al dragoncito que ella crió.'], by: BL },
    { id: 'tears', t: ['Tears of Steel', 'Lágrimas de acero'], y: 2012, m: 12, mb: 76, talk: 2, age: 12, in: ['fun'], h: 186, art: 'Tos-poster.png', src: ['Tears-of-Steel/tears_of_steel_1080p.mp4', 'Tears-of-Steel/tears_of_steel_720p.mp4'], d: ['Soldiers and scientists in Amsterdam try to stop the robots.', 'Soldados y científicos en Ámsterdam tratan de detener a los robots.'], by: BL },
    { id: 'sprite', t: ['Sprite Fright', 'Sprite Fright'], y: 2021, m: 10, mb: 111, talk: 2, age: 12, in: ['fun', 'scary'], h: 292, art: 'Sprite_Fright-movie_poster.jpg', src: ['sprite-fright/Sprite Fright - Open Movie by Blender Studio-804p.mp4'], d: ['Some teenagers disturb the forest, and the mushrooms do not like it.', 'Unos jóvenes molestan en el bosque, y a los honguitos no les gusta.'], by: BL },
    { id: 'agent', t: ['Agent 327', 'Agente 327'], y: 2017, m: 4, mb: 48, talk: 2, age: 10, in: ['fun'], h: 42, src: ['agent327operationbarbershop/agent327-1080.mp4', 'agent327operationbarbershop/agent327.mp4'], d: ['A secret agent goes to a very suspicious barber shop.', 'Un agente secreto entra a una barbería muy sospechosa.'], by: BL },
    { id: 'lostworld', t: ['The Lost World', 'El mundo perdido'], y: 1925, m: 68, mb: 425, talk: 1, in: ['fun'], h: 160, art: 'The_Lost_World_(1925)_-_film_poster.jpg', src: ['lost_world/lost_world.mp4', 'lost_world/lost_world_512kb.mp4'], d: ['Explorers find a land where the dinosaurs are still alive.', 'Unos exploradores encuentran una tierra donde todavía viven los dinosaurios.'] },
    { id: 'zorro', t: ['The Mark of Zorro', 'La marca del Zorro'], y: 1920, m: 107, mb: 965, talk: 1, in: ['fun'], h: 14, art: 'FairbanksMarkofZorro.jpg', src: ['vidzo/The-Mark-of-Zorro-v2.mp4'], d: ['The first Zorro of the movies, sword in hand.', 'El primer Zorro del cine, con espada en mano.'] },
    { id: 'general', t: ['The General', 'El maquinista de la General'], y: 1926, m: 107, mb: 979, talk: 1, in: ['laugh'], h: 42, art: 'The_General_(1926)_-_Movie_Poster_2.png', src: ['TheGeneral720p1926/TheGeneral720p.mp4'], d: ['Buster Keaton chases his stolen train, with stunts that he really did.', 'Buster Keaton persigue su tren robado, con acrobacias que hizo de verdad.'] },
    { id: 'sherlock', t: ['Sherlock Jr.', 'El moderno Sherlock Holmes'], y: 1924, m: 44, mb: 627, talk: 1, in: ['laugh'], h: 214, art: 'Sherlock_jr_poster.jpg', src: ['MyMovie_20190318/My Movie.mp4'], d: ['A man who works at the cinema dreams that he walks into the movie.', 'Un muchacho que trabaja en el cine sueña que se mete en la película.'] },
    { id: 'steamboat', t: ['Steamboat Bill, Jr.', 'El héroe del río'], y: 1928, m: 67, mb: 613, talk: 1, in: ['laugh'], h: 186, art: 'Steamboat_bill_poster.jpg', src: ['SteamboatBillJr_201411/Steamboat-Bill-Jr-v2.mp4'], d: ['Buster Keaton, a riverboat and the most famous storm of the silent movies.', 'Buster Keaton, un barco de río y el huracán más famoso del cine mudo.'] },
    { id: 'friday', t: ['His Girl Friday', 'Luna nueva'], y: 1940, m: 92, mb: 575, talk: 2, in: ['laugh'], h: 292, art: 'His_Girl_Friday_(1940_poster)_crop.jpg', src: ['his_girl_friday/his_girl_friday.mp4', 'his_girl_friday/his_girl_friday_512kb.mp4'], d: ['Cary Grant will do anything so that his best reporter does not quit.', 'Cary Grant hace de todo para que su mejor periodista no renuncie.'] },
    { id: 'godfrey', t: ['My Man Godfrey', 'Al servicio de las damas'], y: 1936, m: 95, mb: 591, talk: 2, in: ['laugh'], h: 292, art: 'My_Man_Godfrey_(1936_poster_-_Style_C).jpg', src: ['MyManGodfrey1936/MyManGodfrey1936.mp4', 'MyManGodfrey1936/MyManGodfrey1936_512kb.mp4'], d: ['A crazy rich family hires a butler who has a secret.', 'Una familia rica y loca contrata a un mayordomo que guarda un secreto.'] },
    { id: 'nosferatu', t: ['Nosferatu', 'Nosferatu'], y: 1922, m: 93, mb: 581, talk: 1, age: 12, in: ['scary'], h: 214, src: ['nosferatu_201508/dom-6567newnosferatu.mp4'], d: ['The first great vampire of the movies.', 'El primer gran vampiro del cine.'] },
    { id: 'phantom', t: ['The Phantom of the Opera', 'El fantasma de la ópera'], y: 1925, m: 107, mb: 1094, talk: 1, age: 12, in: ['scary'], h: 14, art: 'Phantom_of_the_opera_1925_poster.jpg', src: ['ThePhantomOfTheOpera_201612/The Phantom of the Opera.mp4'], d: ['Under the opera house of Paris lives a man with a mask.', 'Debajo de la ópera de París vive un hombre con una máscara.'] }
  ];
  const by = Object.fromEntries(F.map(f => [f.id, f]));
  const NEW_YEAR = new Date().getFullYear();
  const NEW = [
    { id: 'n-spider', ext: 1, y: 2026, m: 145, h: 350, t: ['Spider-Man: Brand New Day', 'Spider-Man: Brand New Day'], poster: 'fBFjaDWfNslvrs6bJjknmG27wOS.jpg', backdrop: 'subj7knTn4DeS6KS7qI66EQKe9i.jpg', d: ['Spider-Man starts a new chapter in a world that has moved on.', 'Spider-Man empieza una nueva etapa en un mundo que siguió adelante.'] },
    { id: 'n-doomsday', ext: 1, y: 2026, m: 165, h: 18, t: ['Avengers: Doomsday', 'Vengadores: Doomsday'], poster: '7bQczUMnjz8iwxNP9YrmLkfI8od.jpg', backdrop: 'tXNt66khUBZcusc22INKCeGRr4l.jpg', d: ['The Avengers face a threat bigger than anything before.', 'Los Vengadores se enfrentan a una amenaza como ninguna otra.'] },
    { id: 'n-dune3', ext: 1, y: 2026, m: 150, h: 32, t: ['Dune: Part Three', 'Dune: Parte tres'], poster: 'uj4EuGmFNAc4CHBVEtRZ04MXzka.jpg', backdrop: 'Ab0xvjvnZIbqKUItfX08jf1qH17.jpg', d: ['The story of Paul Atreides continues on Arrakis.', 'La historia de Paul Atreides continúa en Arrakis.'] },
    { id: 'n-odisea', ext: 1, y: 2026, m: 173, h: 28, t: ['The Odyssey', 'La Odisea'], poster: '9aeb5U0saB7Tuu0QITaoENZBxFF.jpg', backdrop: 'bulFtfy3oBQtCnAMSi7g6DSSds3.jpg', d: ['After the fall of Troy, Odysseus sets out on a long journey home.', 'Tras la caída de Troya, Odiseo emprende un largo viaje de regreso a casa.'] },
    { id: 'n-hail', ext: 1, y: 2026, m: 156, h: 195, t: ['Project Hail Mary', 'Proyecto Salvación'], poster: 'cWpvRQcppLnXD0Kno4OZUzkA05R.jpg', backdrop: '8Tfys3mDZVp4tNoH2ktm06a0Tau.jpg', d: ['A science teacher wakes aboard a spaceship with a mission to save Earth.', 'Un profesor de ciencias despierta en una nave espacial con una misión para salvar la Tierra.'] },
    { id: 'n-mario', ext: 1, y: 2026, m: 98, h: 220, t: ['The Super Mario Galaxy Movie', 'Super Mario Galaxy la película'], poster: '79EVB4qhyfrdlMgT8GIRAikdzsQ.jpg', backdrop: 'kxQiIJ4gVcD3K6o14MJ72p5yRcE.jpg', d: ['Mario and friends head into the galaxy for a new adventure.', 'Mario y sus amigos se lanzan a la galaxia en una nueva aventura.'] },
    { id: 'n-toystory5', ext: 1, y: 2026, m: 102, h: 20, t: ['Toy Story 5', 'Toy Story 5'], poster: 'zkQmhKTszD48vEcjIfwAlqLnGSr.jpg', backdrop: 'qjTqY5coNiz6sVtPng40IzltsoN.jpg', d: ['Woody, Buzz and the gang return for a brand-new adventure.', 'Woody, Buzz y toda la pandilla vuelven en una nueva aventura.'] },
    { id: 'n-resident', ext: 1, y: 2026, m: 94, h: 150, t: ['Resident Evil', 'Resident Evil'], poster: 'ntmaNFJ7O60n45E1E6HZlXeSV5e.jpg', backdrop: '3icyRAqgakNcQn6aDVz9libFmBA.jpg', d: ['A fresh take on survival horror in Raccoon City.', 'Una nueva versión de terror y supervivencia en Raccoon City.'] },
    { id: 'n-clayface', ext: 1, y: 2026, m: 109, h: 30, t: ['Clayface', 'Clayface'], poster: 'avCm6vJzdIz9SCIZJ2CuBupGWDQ.jpg', backdrop: 'VnT9D7NogVWrmN2UuT30exIYPh.jpg', d: ['A darker story of a performer whose body begins to change.', 'La historia oscura de un actor cuyo cuerpo empieza a transformarse.'] },
    { id: 'n-raygunn', ext: 1, y: 2026, m: 120, h: 265, t: ['Ray Gunn', 'Ray Gunn'], poster: 'beGZqhL2Eb3lmAMLBGOmXPRuUnc.jpg', backdrop: 'un5fEbM3dDqe4V5i0z7VjKX6kmA.jpg', d: ['An animated sci-fi noir directed by Brad Bird.', 'Animación de ciencia ficción y noir dirigida por Brad Bird.'] }
  ];
  const byNew = Object.fromEntries(NEW.map(f => [f.id, f]));
  const TMDB_IMG = 'https://image.tmdb.org/t/p/';
  const picNew = (f, wide) => '<img src="' + TMDB_IMG + (wide ? 'w1280/' + f.backdrop : 'w500/' + f.poster) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">';
  const posterNew = f => '<button class="mvC mvNew" data-new="' + f.id + '"><span class="mvA" style="--h:' + f.h + '"><b>' + esc(pick(f.t)) + '</b><i>' + f.y + '</i>' + picNew(f, false) + '<em class="mvY">' + f.y + '</em></span><strong>' + esc(pick(f.t)) + '</strong><small>' + t('New release', 'Estreno') + ' · ' + f.y + '</small></button>';
  const now = new Date(), xmas = now.getMonth() === 11 || now.getMonth() === 0 && now.getDate() < 7;
  const ROWS = [...(xmas ? [['xmas', ['For Christmas', 'Para Navidad']]] : []), ['kids', ['For the kids', 'Para los niños']], ['fun', ['Adventure and fantasy', 'Aventura y fantasía']], ['laugh', ['Classic comedies', 'Comedias clásicas']], ...(xmas ? [] : [['xmas', ['Christmas', 'Navidad']]]), ['scary', ['A little scary', 'De miedo']]];
  const TALK = [['No words', 'Sin palabras'], ['Silent, signs in English', 'Muda, letreros en inglés'], ['In English', 'En inglés']];
  const ICON = { play: '<path d="M8 5v14l11-7z" fill="currentColor"/>', back: '<path d="M15 5l-7 7 7 7"/>', tv: '<path d="M4 16.500V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9.500M3 20a1 1 0 0 1 1 1M3 16.500A4.500 4.500 0 0 1 7.500 21M3 13a8 8 0 0 1 8 8" /><path d="M15 21h3a2 2 0 0 0 2-2v-1"/>', look: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', out: '<path d="M14 5h5v5M19 5l-8 8M10 6H6.500A1.500 1.500 0 0 0 5 7.500v10A1.500 1.500 0 0 0 6.500 19h10a1.500 1.500 0 0 0 1.500-1.500V14"/>' }, ic = n => '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + '</svg>';
  const KEY = 'kw.movies.v1'; let seen = {}; try { seen = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) {} const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (_) {} };

  /* ---------- the page ---------- */
  const view = document.createElement('section'); view.className = 'view'; view.id = 'v-movies'; view.setAttribute('aria-label', 'Movies'); main.appendChild(view);
  const tab = document.createElement('button'); tab.dataset.v = 'movies'; tab.setAttribute('aria-selected', 'false'); tab.textContent = 'Movies'; nav.appendChild(tab); tab.addEventListener('click', () => { if (typeof selectView === 'function') selectView('movies'); });
  const pic = (f, w) => f.art ? '<img src="' + ART + encodeURIComponent(f.art) + '?width=' + (w || (f.wide ? 960 : 500)) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"' + (f.pos ? ' style="object-position:' + f.pos + ' 50%"' : '') + '>' : '';
  const len = f => f.m < 60 ? f.m + ' min' : Math.floor(f.m / 60) + ' h ' + (f.m % 60 ? f.m % 60 + ' min' : '');
  const left = f => { const s = seen[f.id]; return s && s.d ? Math.max(2, Math.min(100, s.t / s.d * 100)) : 0; };
  const poster = f => '<button class="mvC" data-film="' + f.id + '"><span class="mvA" style="--h:' + f.h + '"><b>' + esc(pick(f.t)) + '</b><i>' + f.y + '</i>' + pic(f) + (f.age ? '<em>' + f.age + '+</em>' : '') + (left(f) ? '<u style="width:' + left(f) + '%"></u>' : '') + '</span><strong>' + esc(pick(f.t)) + '</strong><small>' + len(f) + ' · ' + pick(TALK[f.talk]) + '</small></button>';
  const row = (name, list) => list.length ? '<div class="kwHead kwOut"><h3>' + esc(name) + '</h3></div><div class="mvR">' + list.map(poster).join('') + '</div>' : '';
  const SITES = [['Tubi', 'https://tubitv.com/', ['Free, with ads', 'Gratis, con anuncios']], ['Pluto TV', 'https://pluto.tv/', ['Free, with ads', 'Gratis, con anuncios']], ['ViX', 'https://vix.com/es-es', ['In Spanish, part of it free', 'En español, una parte gratis']], ['Plex', 'https://watch.plex.tv/on-demand', ['Free, with ads', 'Gratis, con anuncios']]];
  const inCR = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone === 'America/Costa_Rica'; } catch (_) { return true; } };
  let term = '';
  function paint() {
    const star = NEW[0], going = Object.entries(seen).filter(([k, s]) => by[k] && s.t > 20).sort((a, b) => b[1].at - a[1].at).map(([k]) => by[k]).slice(0, 8);
    view.innerHTML = '<div class="kwWrap mvW"><div class="kwHi"><p>' + t('Free films from the archive, plus other sites to check', 'Películas gratis del archivo, y otros sitios para buscar') + '</p><h2>' + t('Movies', 'Películas') + '</h2></div><div id="mvOn"></div>'
      + '<button class="mvHero" data-new="' + star.id + '">' + picNew(star, true) + '<span><b>' + esc(pick(star.t)) + '</b><small>' + esc(pick(star.d)) + '</small><i>' + ic('play') + t('Preview & where to watch', 'Vista previa y dónde verla') + '</i></span></button>' + '<div class="kwHead kwOut mvNewHead"><h3>' + t('New in ' + NEW_YEAR, 'Nuevas de ' + NEW_YEAR) + '</h3></div><div class="mvR mvNewRow">' + NEW.filter(f => f.y === NEW_YEAR).map(posterNew).join('') + '</div>'
      + row(t('Keep watching', 'Seguir viendo'), going) + ROWS.map(([k, n]) => row(pick(n), F.filter(f => f.in.includes(k)))).join('')
      + '<div class="kwHead kwOut"><h3>' + t('Looking for another movie?', '¿Buscas otra película?') + '</h3></div><form class="mvS" role="search"><p>' + t('Type its name and see which official service has it in your country.', 'Escribe el nombre y mira en qué servicio oficial está en tu país.') + '</p><label>' + ic('look') + '<input type="search" name="q" enterkeyhint="search" autocomplete="off" maxlength="80" placeholder="' + t('Name of the movie', 'Nombre de la película') + '" aria-label="' + t('Name of the movie', 'Nombre de la película') + '" value="' + esc(term) + '"></label><div class="mvG"><button class="mvB gold" data-find="where">' + t('Where is it?', '¿Dónde está?') + '</button><button class="mvB" data-find="tubi">' + t('Search free on Tubi', 'Buscar gratis en Tubi') + '</button></div><div class="mvF"></div></form><div class="mvL">' + SITES.map(s => '<a href="' + s[1] + '" target="_blank" rel="noopener"><b>' + s[0] + '</b><small>' + pick(s[2]) + '</small>' + ic('out') + '</a>').join('') + '</div><p class="mvN">' + t('Those services open in their own app or page. From there you can also send the movie to the TV.', 'Esos servicios se abren en su propia app o página. Desde ahí también puedes mandar la película a la TV.') + '</p></div>';
    paintOn();
  }
  view.addEventListener('submit', e => { e.preventDefault(); const q = view.querySelector('[name=q]').value.trim(), b = e.submitter?.dataset.find || 'where'; if (!q) { view.querySelector('[name=q]').focus(); return; } open(b === 'tubi' ? 'https://tubitv.com/search/' + encodeURIComponent(q) : 'https://www.justwatch.com/' + (inCR() ? 'cr/buscar' : 'us/search') + '?q=' + encodeURIComponent(q), '_blank', 'noopener'); });
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  view.addEventListener('input', e => { if (e.target.name !== 'q') return; term = e.target.value; const q = plain(term.trim()), hit = q.length > 1 ? F.filter(f => plain(f.t.join(' ')).includes(q)).slice(0, 6) : []; view.querySelector('.mvF').innerHTML = hit.length ? '<p>' + t('Here in the app', 'Aquí en la app') + '</p><div class="mvR">' + hit.map(poster).join('') + '</div>' : ''; });
  // a poster whose picture does not arrive keeps its own drawn cover
  for (const n of ['error', 'load']) document.addEventListener(n, e => { const i = e.target; if (i.tagName === 'IMG' && i.closest?.('.mvA,.mvHero')) i.classList.add(n === 'load' ? 'in' : 'no'); }, true);
  document.addEventListener('click', e => { const n = e.target.closest?.('[data-new]'); if (n && byNew[n.dataset.new]) { previewNew(byNew[n.dataset.new]); return; } const b = e.target.closest?.('[data-film]'); if (b && by[b.dataset.film]) play(by[b.dataset.film]); });

  /* ---------- the player ---------- */
  const box = document.createElement('div'); box.id = 'mvP'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.hidden = true;
  box.innerHTML = '<div class="mvT"><button class="mvK" data-m="back">' + ic('back') + '</button><b></b><div class="mvFrameHead" hidden><p class="mvFrameTrade"></p><a class="mvFrameOpen" target="_blank" rel="noopener noreferrer"></a></div><button class="mvK tv" data-m="tv">' + ic('tv') + '<span></span></button></div><div class="mvV"><video playsinline webkit-playsinline x-webkit-airplay="allow" controls preload="auto"></video><img class="mvExtPic" alt="" hidden><iframe class="mvFrame" title="" referrerpolicy="no-referrer" loading="lazy" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation" hidden></iframe><p class="mvFrameFb" hidden></p><div class="mvM" hidden></div></div><div class="mvI"></div>';
  document.body.appendChild(box); const video = box.querySelector('video'), msg = box.querySelector('.mvM'); video.disableRemotePlayback = false;
  const extPic = box.querySelector('.mvExtPic'), frame = box.querySelector('.mvFrame'), frameHead = box.querySelector('.mvFrameHead'), frameTrade = box.querySelector('.mvFrameTrade'), frameOpen = box.querySelector('.mvFrameOpen'), frameFb = box.querySelector('.mvFrameFb');
  let frameOn = false, frameTimer = 0, frameTurn = 0, frameHref = '';
  let film = null, at = 0, turn = 0, wait = 0, saved = 0, near = null;
  const onTV = () => !!(video.webkitCurrentPlaybackTargetIsWireless || video.remote?.state === 'connected'), canTV = () => !!(video.webkitShowPlaybackTargetPicker || video.remote?.prompt);
  function say(html) { msg.innerHTML = html || ''; msg.hidden = !html; }
  /* Provider JSON schema: { id, name, domain, searchUrl, audioTags[], note, tier, frameable }.
     searchUrl is an HTTPS search path containing {query}; tier is "official" or "unofficial".
     audioTags use latino, castellano, subtitulado, english and english-subs (matches Subtitulado).
     frameable is boolean: only true offers "Play here"; missing or non-boolean means false.
     Unofficial rows live in providers.unofficial.json and render when SHOW_UNOFFICIAL is true. */
  const SHOW_UNOFFICIAL = true;
  const providerCatalog = { official: [], unofficial: [] }, providerErrors = { official: false, unofficial: false };
  let providerReady = false, watchFilter = 'latino';
  const audioKey = tag => { const k = String(tag).toLowerCase(); return k === 'english-subs' ? 'subtitulado' : k; };
  const providerLoads = ['official', 'unofficial'].map(tier => fetch('providers.' + tier + '.json').then(r => {
    if (!r.ok) throw Error('Provider catalog unavailable'); return r.json();
  }).then(rows => {
    if (!Array.isArray(rows)) throw Error('Provider catalog must be an array');
    providerCatalog[tier] = rows.filter(p => p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.domain === 'string' && typeof p.searchUrl === 'string' && p.searchUrl.startsWith('https://') && p.searchUrl.includes('{query}') && Array.isArray(p.audioTags) && p.audioTags.every(x => typeof x === 'string') && typeof p.note === 'string' && p.tier === tier).map(p => Object.assign({}, p, { frameable: p.frameable === true }));
  }).catch(() => { providerErrors[tier] = true; }));
  Promise.all(providerLoads).then(() => { providerReady = true; refreshWatchDirectory(); });
  function providerHref(p, f) {
    const href = p.searchUrl.replace(/\{query\}/g, encodeURIComponent(pick(f.t)));
    try { return new URL(href).protocol === 'https:' ? href : ''; } catch (_) { return ''; }
  }
  function providerLink(p, f) {
    const href = providerHref(p, f); if (!href) return '';
    const link = '<a class="mvProvider" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer"><span><b>' + t('Watch on ', 'Ver en ') + esc(p.name) + '</b><small>' + esc(p.domain) + '</small></span>' + ic('out') + '</a>';
    if (!p.frameable || !film) return link;
    return '<div class="mvProviderGroup">' + link + '<button type="button" class="mvPlayHere" data-play-here="' + esc(p.tier + ':' + p.id) + '">' + ic('play') + '<span>' + t('Play here', 'Reproducir aquí') + '</span></button></div>';
  }
  let frameTitleProvider = '';
  function syncFrameUI() {
    box.classList.toggle('mvFrameOn', frameOn);
    video.hidden = frameOn;
    if (frameOn) say(''); else msg.hidden = true;
    frameHead.hidden = !frameOn;
    frameTrade.textContent = t('This plays inside the app, so no sending it to the TV.', 'Esto se reproduce dentro de la app, así que no se puede mandar a la TV.');
    frameOpen.textContent = t('Open in new tab', 'Abrir en pestaña nueva');
    if (frameHref) frameOpen.href = frameHref; else frameOpen.removeAttribute('href');
  }
  function openFrame(p) {
    if (!p || !p.frameable || !film) return;
    const href = providerHref(p, film); if (!href) return;
    mark(true); clearTimeout(wait); turn++; video.pause();
    frameOn = true; frameHref = href; frameTitleProvider = p.name;
    frameFb.hidden = true; frameFb.innerHTML = '';
    syncFrameUI();
    frame.hidden = false;
    frame.title = pick(film.t) + ' · ' + p.name;
    clearTimeout(frameTimer);
    const my = ++frameTurn;
    frameTimer = setTimeout(() => {
      if (!frameOn || my !== frameTurn) return;
      frameFb.innerHTML = '<a href="' + esc(frameHref) + '" target="_blank" rel="noopener noreferrer">' + esc(t('Nothing here? Open it in a new tab', '¿No carga? Ábrela en otra pestaña')) + '</a>';
      frameFb.hidden = false;
    }, 6000);
    frame.src = href;
  }
  function stopFrame() {
    clearTimeout(frameTimer); frameTimer = 0; frameTurn++;
    frameOn = false; frameHref = ''; frameTitleProvider = '';
    frame.hidden = true; frameFb.hidden = true; frameFb.innerHTML = ''; frameHead.hidden = true;
    frame.src = 'about:blank';
    box.classList.remove('mvFrameOn');
    video.hidden = false;
    msg.hidden = true;
  }
  frame.addEventListener('load', () => { if (!frameOn) return; clearTimeout(frameTimer); frameFb.hidden = true; });
  function watchRows(tier) { return providerCatalog[tier].filter(p => p.audioTags.some(tag => audioKey(tag) === watchFilter)); }
  function watchList(tier) {
    if (!providerReady) return '<p class="mvWatchEmpty">' + t('Loading services…', 'Cargando servicios…') + '</p>';
    if (providerErrors[tier] && !providerCatalog[tier].length) return '<p class="mvWatchEmpty">' + t('This provider list could not load.', 'No se pudo cargar esta lista de servicios.') + '</p>';
    const rows = watchRows(tier);
    if (!rows.length) return '<p class="mvWatchEmpty">' + (providerCatalog[tier].length ? t('No sources match this audio filter.', 'No hay fuentes para este filtro de audio.') : t('No external sources have been added yet.', 'Todavía no se han añadido fuentes externas.')) + '</p>';
    return rows.map(p => providerLink(p, film)).join('');
  }
  function watchDirectory() {
    const chips = [['latino', 'Latino'], ['castellano', 'Castellano'], ['subtitulado', 'Subtitulado'], ['english', 'English']];
    return '<section class="mvWatch" aria-label="' + t('Where to watch', 'Dónde verla') + '"><h3>' + t('Where to watch', 'Dónde verla') + '</h3><div class="mvAudio" role="group" aria-label="' + t('Audio language', 'Idioma de audio') + '">' + chips.map(([id, label]) => '<button type="button" data-audio="' + id + '" aria-pressed="' + (watchFilter === id) + '">' + label + '</button>').join('') + '</div><div class="mvProviderRow" data-tier="official">' + watchList('official') + '</div>'
      + (SHOW_UNOFFICIAL ? '<div class="mvWatchUnofficial"><h4>' + t('Other sources (external)', 'Otras fuentes') + '</h4><p class="mvWatchNote">' + t('External index — we do not host or verify licenses.', 'Índice externo — no alojamos ni verificamos licencias.') + '</p><div class="mvProviderRow" data-tier="unofficial">' + watchList('unofficial') + '</div></div>' : '')
      + '<p class="mvWatchExternal">' + t("Playback happens on the provider's site. Pop-ups come from them, not from this app.", 'La reproducción ocurre en el sitio del proveedor. Las ventanas emergentes vienen de ese sitio, no de esta app.') + '</p></section>';
  }
  function refreshWatchDirectory() { const old = box.querySelector('.mvWatch'); if (old && film) old.outerHTML = watchDirectory(); }
  function info(note) {
    const f = film; if (!f) return; const others = f.ext ? NEW.filter(x => x !== f) : F.filter(x => x !== f && x.in.some(k => f.in.includes(k))).slice(0, 8), s = seen[f.id];
    box.querySelector('.mvT b').textContent = pick(f.t); box.querySelector('[data-m=back]').setAttribute('aria-label', t('Back', 'Volver')); box.querySelector('.tv span').textContent = onTV() ? t('On the TV', 'En la TV') : t('TV', 'TV'); box.querySelector('.tv').classList.toggle('on', onTV()); box.querySelector('.tv').setAttribute('aria-label', t('Watch on the TV', 'Ver en la TV'));
    if (frameOn) syncFrameUI();
    box.querySelector('.mvI').innerHTML = '<div class="mvW2"><h2>' + esc(pick(f.t)) + '</h2><p class="mvX">' + (f.ext ? [f.y, len(f)].join(' · ') : [f.y, len(f), pick(TALK[f.talk]), f.age ? t('Age ', 'Edad ') + f.age + '+' : '', '≈ ' + f.mb + ' MB'].filter(Boolean).join(' · ')) + '</p>'
      + (f.ext ? '<p class="mvN" id="mvTip">' + t('Preview image. Choose a provider below to open its search in a new tab.', 'Imagen de vista previa. Elige abajo un proveedor para abrir su búsqueda en otra pestaña.') + '</p>' : '<button class="mvB gold big" data-m="tv">' + ic('tv') + (onTV() ? t('Playing on the TV · change', 'Se ve en la TV · cambiar') : t('Watch on the TV', 'Ver en la TV')) + '</button><p class="mvN" id="mvTip">' + (note || t('The phone and the TV must be on the same Wi-Fi.', 'El teléfono y la TV tienen que estar en el mismo Wi-Fi.')) + '</p>' + (s && s.t > 20 ? '<button class="mvB" data-m="zero">' + t('Start from the beginning', 'Empezar desde el principio') + '</button>' : ''))
      + '<p class="mvD">' + esc(pick(f.d)) + '</p>' + watchDirectory() + '<p class="mvN">' + (f.ext ? 'TMDB' : (f.by ? '© ' + f.by : pick(PD)) + ' · archive.org') + '</p>' + (others.length ? '<h3>' + t('More like this', 'Más como esta') + '</h3><div class="mvR">' + others.map(f.ext ? posterNew : poster).join('') + '</div>' : '') + '</div>';
  }
  const TIP = () => t('<b>iPhone or iPad:</b> an Apple TV or a TV with AirPlay (many Samsung, LG, Sony and Roku have it). <b>Android or computer:</b> open the app in Chrome and use a Chromecast or Google TV. Both must be on the same Wi-Fi.', '<b>iPhone o iPad:</b> un Apple TV o una TV con AirPlay (muchas Samsung, LG, Sony y Roku lo traen). <b>Android o computadora:</b> abre la app en Chrome y usa un Chromecast o Google TV. Los dos en el mismo Wi-Fi.');
  function load(n) {
    if (frameOn) return;
    const s = film?.src[n]; at = n; const my = ++turn; clearTimeout(wait);
    if (!s || !navigator.onLine) { turn++; video.removeAttribute('src'); video.load(); say('<p>' + (navigator.onLine ? t('This movie did not open. Try again in a little while.', 'Esta película no abrió. Intenta de nuevo en un ratito.') : t('No internet. Movies need a connection.', 'No hay internet. Las películas necesitan conexión.')) + '</p><button class="mvB gold" data-m="again">' + t('Try again', 'Intentar de nuevo') + '</button>'); return; }
    say('<i class="mvZ"></i><p>' + (n ? t('That copy did not play. Trying another one…', 'Esa copia no abrió. Probando otra…') : t('Opening…', 'Abriendo…')) + '</p>');
    video.src = BASE + path(s); const p = video.play(); p?.catch(e => { if (my === turn && e.name === 'NotAllowedError') say('<button class="mvGo" data-m="go" aria-label="' + t('Play', 'Reproducir') + '">' + ic('play') + '</button>'); });
    wait = setTimeout(() => { if (my === turn && video.readyState < 1) load(n + 1); }, 20000);
  }
  function clearExtPreview() {
    box.classList.remove('mvExtMode');
    video.hidden = false;
    if (extPic) { extPic.hidden = true; extPic.removeAttribute('src'); }
  }
  function previewNew(f) {
    if (frameOn) stopFrame();
    clearExtPreview();
    clearTimeout(wait); turn++;
    video.pause(); video.removeAttribute('src'); video.load();
    try { if (window.KWApp?.playing()) KWApp.toggle(); } catch (_) {}
    film = f;
    box.hidden = false; box.classList.add('on', 'mvExtMode'); document.body.classList.add('mv-open');
    extPic.src = TMDB_IMG + 'w1280/' + f.backdrop; extPic.hidden = false; video.hidden = true;
    info(); box.querySelector('.mvI').scrollTop = 0;
  }
  function play(f) {
    if (frameOn) stopFrame();
    clearExtPreview();
    try { if (window.KWApp?.playing()) KWApp.toggle(); } catch (_) {}
    box.hidden = false; box.classList.add('on'); document.body.classList.add('mv-open'); if (film === f && video.src && !video.error) { info(); video.play().catch(() => {}); return; }
    mark(true); film = f; info(); box.querySelector('.mvI').scrollTop = 0; load(0);
  }
  function mark(force) { if (!film || !video.duration || !isFinite(video.duration)) return; if (!force && Date.now() - saved < 5000) return; saved = Date.now(); const c = video.currentTime, d = video.duration; if (c > d - Math.min(60, d * .06)) delete seen[film.id]; else if (c > 5) seen[film.id] = { t: Math.round(c), d: Math.round(d), at: Date.now() }; keep(); }
  function close() { stopFrame(); clearExtPreview(); mark(true); box.classList.remove('on'); box.hidden = true; document.body.classList.remove('mv-open'); if (!onTV()) { turn++; clearTimeout(wait); video.pause(); video.removeAttribute('src'); video.load(); film = null; keys(false); } paint(); }
  function paintOn() { const o = view.querySelector('#mvOn'); if (o) o.innerHTML = film && box.hidden && onTV() ? '<button class="mvTv" data-film="' + film.id + '">' + ic('tv') + '<span><small>' + t('On the TV', 'En la TV') + '</small><b>' + esc(pick(film.t)) + '</b></span></button>' : ''; }
  async function cast() {
    const tip = () => { const p = box.querySelector('#mvTip'); if (p) { p.innerHTML = TIP(); p.scrollIntoView({ block: 'nearest' }); } };
    if (video.webkitShowPlaybackTargetPicker) { video.webkitShowPlaybackTargetPicker(); if (near === false) tip(); return; }
    if (video.remote?.prompt) { try { await video.remote.prompt(); } catch (e) { if (!['NotAllowedError', 'AbortError', 'OperationError'].includes(e.name)) tip(); } return; } tip();
  }
  box.addEventListener('click', e => { const chip = e.target.closest('[data-audio]'); if (chip) { watchFilter = chip.dataset.audio; refreshWatchDirectory(); return; } const ph = e.target.closest('[data-play-here]'); if (ph) { const key = ph.dataset.playHere, sep = key.indexOf(':'), ptier = key.slice(0, sep), pid = key.slice(sep + 1), prov = (providerCatalog[ptier] || []).find(x => x.id === pid && x.frameable); if (prov) openFrame(prov); return; } const b = e.target.closest('[data-m]'); if (!b) return; const m = b.dataset.m; if (m === 'back') close(); else if (m === 'tv') cast(); else if (m === 'again') load(0); else if (m === 'go') { say(''); video.play().catch(() => {}); } else if (m === 'zero') { video.currentTime = 0; delete seen[film.id]; keep(); video.play().catch(() => {}); info(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden && !document.fullscreenElement) close(); });
  video.addEventListener('loadedmetadata', () => { clearTimeout(wait); const s = seen[film?.id]; if (s && s.t > 20 && s.t < video.duration - 20) try { video.currentTime = s.t; } catch (_) {} });
  video.addEventListener('playing', () => { say(''); clearTimeout(wait); try { if (window.KWApp?.playing()) KWApp.toggle(); } catch (_) {} keys(true); });
  video.addEventListener('error', () => { if (film && video.getAttribute('src')) load(at + 1); });
  video.addEventListener('timeupdate', () => mark(false)); video.addEventListener('pause', () => mark(true)); addEventListener('pagehide', () => mark(true));
  video.addEventListener('ended', () => { if (!film) return; delete seen[film.id]; keep(); if (box.hidden) return; const l = F.filter(f => f.in.includes(film.in[film.in.length - 1])), n = l[(l.indexOf(film) + 1) % l.length]; if (document.fullscreenElement) document.exitFullscreen?.(); try { video.webkitExitFullscreen?.(); } catch (_) {} say('<p>' + t('The end', 'Fin') + '</p><button class="mvB gold" data-film="' + n.id + '">' + ic('play') + t('Next: ', 'Sigue: ') + esc(pick(n.t)) + '</button><button class="mvB" data-m="go">' + t('Watch again', 'Verla otra vez') + '</button>'); });
  const moved = () => { if (film) info(); paintOn(); };
  video.addEventListener('webkitplaybacktargetavailabilitychanged', e => { near = e.availability === 'available'; box.classList.toggle('near', near); }); video.addEventListener('webkitcurrentplaybacktargetiswirelesschanged', moved);
  if (video.remote) { for (const n of ['connect', 'disconnect']) video.remote.addEventListener(n, moved); video.remote.watchAvailability?.(v => { near = v; box.classList.toggle('near', v); }).catch(() => {}); }
  if (!canTV()) box.classList.add('noTV');
  document.addEventListener('kw:music', () => { try { if (film && !video.paused && !onTV() && window.KWApp?.playing()) video.pause(); } catch (_) {} });
  /** While a movie plays, the lock screen and the headphones control the movie. The music takes them back by itself when a song starts. */
  function keys(on) { const s = navigator.mediaSession; if (!s) return; const k = on ? { play: () => video.play(), pause: () => video.pause(), stop: () => video.pause(), seekbackward: () => { video.currentTime = Math.max(0, video.currentTime - 10); }, seekforward: () => { video.currentTime += 10; }, seekto: e => { video.currentTime = e.seekTime; }, previoustrack: null, nexttrack: null } : { play: null, pause: null, stop: null, seekbackward: null, seekforward: null, seekto: null }; for (const n in k) try { s.setActionHandler(n, k[n]); } catch (_) {} try { if (on && film) s.metadata = new MediaMetadata({ title: pick(film.t), artist: String(film.y), album: 'Kike World', artwork: [film.art ? { src: ART + encodeURIComponent(film.art) + '?width=500', sizes: '500x750' } : { src: 'icon-512.png?v=kw1', sizes: '512x512', type: 'image/png' }] }); } catch (_) {} }

  new MutationObserver(() => { if (view.classList.contains('show') !== shown) { shown = !shown; if (shown) { paint(); view.scrollTop = 0; } } }).observe(view, { attributes: true, attributeFilter: ['class'] }); let shown = false;
  new MutationObserver(() => { paint(); if (film) info(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  window.KWMovies = { strip: () => '<div class="mvR">' + ROWS.slice(0, 1).flatMap(([k]) => F.filter(f => f.in.includes(k))).concat(F.filter(f => f.in.includes('kids'))).filter((f, i, a) => a.indexOf(f) === i).slice(0, 7).map(poster).join('') + '</div>', films: F, play: id => by[id] && play(by[id]), video, get film() { return film?.id || ''; } };
  if (location.hash === '#movies') setTimeout(() => { if (!view.classList.contains('show')) tab.click(); }, 90);
})();
