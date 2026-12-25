/* Kike World — Movies. The page links the 2026 films to full-movie pages on external providers. The older films below stay reachable from the search box. Those are only films that are free to share: open movies (Creative Commons) and old films in the public domain, played straight from the Internet Archive with no ads or pop-ups. */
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
  /* 2026 films: poster preview + direct link to the full-movie page on a verified external provider. in: hit, es (made in Spanish), kids, scary. */
  const NEW = [
    {"id":"n-1372443","ext":1,"kind":"m","tt":"tt30093348","t":["Mr. Irrelevant","Mr. Irrelevant: La historia de John Tuggle"],"poster":"v9xESDLVKXw9CqzbzA7MNWs1ROT.jpg","backdrop":"xhQsgJwT9vSLsqNWQCqKEgx6A1G.jpg","y":2026,"m":125,"h":312,"r":0,"audio":["subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","La historia real de John Tuggle, quien recibió el título tras ser la última elección de la última ronda del draft de la NFL de 1983."]},
    {"id":"n-1300926","ext":1,"kind":"m","tt":"tt32557122","t":["The Angry Birds Movie 3","Angry Birds 3: La Pelicula"],"poster":"Ac6pEfyqB2Aqvw5VQ2gYwESWHNz.jpg","backdrop":"ieAytQ8YcWEZGQpbBy7vHVddwd.jpg","y":2026,"m":96,"h":69,"r":5.7,"audio":["subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Red se enfrenta a su mayor desafío hasta la fecha: sobrevivir a la paternidad mientras salva el mundo."]},
    {"id":"n-1620334","ext":1,"kind":"m","tt":"tt39384188","t":["Zemsta","Zemsta"],"poster":"7RnXB04o8NfDJZ2ShyWuncGIpvQ.jpg","backdrop":"nTYNC5KMMr1hGjzox9Ihc7zAgQ2.jpg","y":2026,"m":100,"h":67,"r":0,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Comedia y Suspense."]},
    {"id":"n-1393964","ext":1,"kind":"m","tt":"tt32637236","t":["After the Silence","After the Silence"],"poster":"9Iz5KhFlc46UxvxteAcBliwkdXy.jpg","backdrop":"lwMiVCUkNjtiz1kC4YtKBxio8UI.jpg","y":2026,"m":99,"h":293,"r":5,"audio":["subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Misterio y Suspense. 99 minutos."]},
    {"id":"n-1619544","ext":1,"kind":"m","tt":"tt39379537","t":["Felicidades","Felicidades"],"poster":"rbZHQQ0FBpBZjSLeyWpHnGaZGgb.jpg","backdrop":"t5x49EhdIzWTn6VKZt94IFxYZd1.jpg","y":2026,"m":86,"h":18,"r":3.8,"audio":["latino"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Comedia. 86 minutos."]},
    {"id":"n-1417487","ext":1,"kind":"m","tt":"tt38354266","t":["El crucero de los ladrones","El crucero de los ladrones"],"poster":"2vODsBIz3bNp6kMaBQJDVEDM9D.jpg","backdrop":"hflmFzOxsxxBrHifrGfMiohqJEw.jpg","y":2026,"m":100,"h":140,"r":7.7,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","En un crucero, una corona de valor incalculable se convierte en el eje central de un peligroso juego de engaños, trasfondo del mayor atraco"]},
    {"id":"n-1760714","ext":1,"kind":"m","tt":"tt51547785","t":["Os Crentes","Os Crentes"],"poster":"rfKR0ADRDPQDCHGoACoaMokKbwo.jpg","backdrop":"gRpWVmb5biD2nkBLy9rxnhSvupk.jpg","y":2026,"m":65,"h":164,"r":5,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Comedia. 65 minutos."]},
    {"id":"n-1559982","ext":1,"kind":"m","tt":"tt38884617","t":["Give Me Some Sugah","Dulce Destino"],"poster":"aLAQ44kOXhO6wVDCLJQUR3YTkeI.jpg","backdrop":"5XVXXqwh4hTQuumWzALn3R3Yf89.jpg","y":2026,"m":97,"h":357,"r":6.9,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Lenore es una mujer felizmente casada que ha encontrado seguridad en su trabajo como contable en una gran empresa. Pero cuando a los 55 años"]},
    {"id":"n-1831555","ext":1,"kind":"m","tt":"tt51547873","t":["A Deadly Affair: The Pamela Smart Story","A Deadly Affair: The Pamela Smart Story"],"poster":"4m2ZAKU3FBRHVjsjnDhZPF9FSZv.jpg","backdrop":"b8m1SMVRT6GgKwXfmPQ8i2Cm9xN.jpg","y":2026,"m":100,"h":226,"r":6,"audio":["castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Crimen y Documental."]},
    {"id":"n-1620662","ext":1,"kind":"m","tt":"tt39385923","t":["Campioni","Campioni"],"poster":"yeejjq0swfwzg87k5cdh44TRdSk.jpg","backdrop":"7wxoJmFd8NCkE3cgpuXpO9XQtT0.jpg","y":2026,"m":100,"h":161,"r":6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Comedia y Drama."]},
    {"id":"n-1822888","ext":1,"kind":"m","tt":"tt51000136","t":["The Chosen: The Three Kings","The Chosen: The Three Kings"],"poster":"b8IsqOqVdN5PpaiyCL3cQuxNgaf.jpg","backdrop":"1QCc2KhQqv3VVUNC6HYCTN0LwG3.jpg","y":2026,"m":57,"h":115,"r":7.3,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Drama. 57 minutos."]},
    {"id":"n-1389765","ext":1,"kind":"m","tt":"tt38807532","t":["Batman: Knightfall Part 2: Knightquest","Batman: Knightfall Part 2: Knightquest"],"poster":"nIc9dGVJAYtG3zMoHz8pWHmFC8B.jpg","backdrop":"2Jcw1LQCReeSLB1TRodHqs2a0Cv.jpg","y":2026,"m":76,"h":237,"r":7.3,"audio":["subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Acción y Animación. 76 minutos."]},
    {"id":"n-1841136","ext":1,"kind":"m","tt":"tt42694116","t":["the eternal sunshine tour","the eternal sunshine tour"],"poster":"bAOTzlBHygp7pw2XyyT6rEtMe74.jpg","backdrop":"8y0M57UEaAnVBljFuYUHOFSIlpL.jpg","y":2026,"m":102,"h":42,"r":8,"audio":["subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Música. 102 minutos."]},
    {"id":"n-1213643","ext":1,"kind":"m","tt":"tt30057115","t":["Killing Castro","Killing Castro"],"poster":"pxiUYMlevGn56mnfPqfADdvo9ab.jpg","backdrop":"nsmQDtAYtpICyaTR7cglWXHL4eZ.jpg","y":2026,"m":102,"h":188,"r":5.3,"audio":["latino"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","En 1960, Fidel Castro llega a Estados Unidos para hablar en la ONU. Malcolm X lo invita a hospedarse en Harlem, en el famoso Hotel Theresa."]},
    {"id":"n-1780021","ext":1,"kind":"m","tt":"tt45862036","t":["Another Disaster Holiday","Another Disaster Holiday"],"poster":"bEXZjPJn5jhxBbAAqkmm12gVVhj.jpg","backdrop":"z5zZDTUQxcB1f0aJDlfFbLPTiFI.jpg","y":2026,"m":92,"h":187,"r":3.9,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Comedia. 92 minutos."]},
    {"id":"n-1876373","ext":1,"kind":"m","tt":"tt53055982","t":["Marvel's Doctor Doom vs. Avengers","Marvel's Doctor Doom vs. Avengers"],"poster":"8DBvNEIrieDpRiOJnHD7VIDgHIw.jpg","backdrop":"iqEDOvhCJsdfR56UbmonUUsz868.jpg","y":2026,"m":10,"h":203,"r":4.1,"audio":["latino"],"in":["movie"],"plats":["dnp"],"eps":null,"d":["Full 2026 movie in the app.","Ver Marvel's Doctor Doom vs. Avengers (2026) online en español. Película de Acción y Animación. 10 minutos."]},
    {"id":"n-1515392","ext":1,"kind":"m","tt":"tt37593192","t":["Bad Day","Un mal día"],"poster":"bzAtbMrSaZhCNzeAXAwJtUiOhhY.jpg","backdrop":"a1Vxv9ExM4LyyQukguWqlQrx8xe.jpg","y":2026,"m":103,"h":254,"r":5.7,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","En esta comedia con Cameron Diaz, Joy, una madre soltera, lidia con uno de los peores y más locos días de su vida e intenta cumplir una pequ"]},
    {"id":"n-1623160","ext":1,"kind":"m","tt":"tt38973703","t":["En nombre de otro","En nombre de otro"],"poster":"wCPh8HMAxXkcfvE5os2CR92qM2k.jpg","backdrop":"o8lwVSOsDpSrnxPi3C10lx1bPj3.jpg","y":2026,"m":126,"h":127,"r":7.5,"audio":["castellano"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","En la mañana de Nochebuena, un hombre entra en una comisaría y confiesa haber matado a dos personas... o tres. Pero detrás de su confesión se esconde"]},
    {"id":"n-1391239","ext":1,"kind":"m","tt":"tt34718200","t":["The Debut","El debut"],"poster":"heJUue5EBWExxsLs2q37RNent8f.jpg","backdrop":"aHLsPqNXjWCj0gpva8PeBiojcN3.jpg","y":2026,"m":105,"h":136,"r":7.7,"audio":["latino"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Cuando Mona Friedman consigue un papel menor en un pequeño teatro comunitario, se transforma de una ama de casa tímida y discreta en una act"]},
    {"id":"n-1532610","ext":1,"kind":"m","tt":"tt37967547","t":["INK","Ink. El escándalo es noticia"],"poster":"szw4uloM6CdDb5UOcfwKbyBCxmE.jpg","backdrop":"sWtM1GfbjMkcvpj2riGW8QxlTr.jpg","y":2026,"m":116,"h":156,"r":6.9,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","A finales de la década de 1960, en Gran Bretaña, el magnate de los medios de comunicación Rupert Murdoch adquiere el periódico The Sun, que"]},
    {"id":"n-1625106","ext":1,"kind":"m","tt":"tt39396318","t":["Permafrost","Permafrost"],"poster":"oC0klFKBs9KqSWSslMWW7OEJxJA.jpg","backdrop":"bVH15dCOu7C0Z6nOWWyUVBIkB6e.jpg","y":2026,"m":105,"h":129,"r":5.9,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Un virus mortal cae en las manos equivocadas y dos policías totalmente incompatibles deben trabajar en equipo para evitar un ataque durante"]},
    {"id":"n-1386749","ext":1,"kind":"m","tt":"tt34006829","t":["The Perfect Christmas Date","The Perfect Christmas Date"],"poster":"qoLCxXu3di0bHxwsTMxzcpRoq9s.jpg","backdrop":"7MPeSTZk4xF7271i9coWyVbqfYZ.jpg","y":2026,"m":85,"h":86,"r":5.9,"audio":["latino"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Película de TV y Romance. 85 minutos."]},
    {"id":"n-1866031","ext":1,"kind":"m","tt":"tt53142050","t":["Sing: Holiday Dance-Off","Sing: Holiday Dance-Off"],"poster":"brXnS6gHNbSG5ajHwZc2taFLhh1.jpg","backdrop":"5tjugOHNlHX3JHew207GG044nsJ.jpg","y":2026,"m":15,"h":313,"r":7.2,"audio":["latino","castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Animación y Comedia. 15 minutos."]},
    {"id":"n-1794619","ext":1,"kind":"m","tt":"tt43711668","t":["On the Fort Day of Christmas: A Bob's Burgers Holiday Short","Un fuerte por Navidad: Un corto de Bob's Burgers"],"poster":"6BAqdf1uruwlLPm1uu2xkR608V4.jpg","backdrop":"dFzorRfICmIi4VJHNDLvA7juI3B.jpg","y":2026,"m":8,"h":295,"r":7.8,"audio":["latino","subtitulado","castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Una nevada navideña histórica solo significa una cosa para los hermanos Belcher: un fuerte de nieve de récord."]},
    {"id":"n-1857055","ext":1,"kind":"m","tt":"tt50828736","t":["Las cinco calaveras","Las cinco calaveras"],"poster":"vOSHLHxyS3znDuCJ33zV1ddfXRz.jpg","backdrop":"v983ulb1N7whpdheCLBPDmXkltD.jpg","y":2026,"m":100,"h":169,"r":0,"audio":["castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Gira en torno a cinco meigas quemadas en la hoguera cuyos espíritus, a través de las calaveras, leen el corazón de quienes se acercan y exig"]},
    {"id":"n-1766531","ext":1,"kind":"m","tt":"tt41091126","t":["TV Land","TV Land"],"poster":"rbUGyEg6k8HrgRP9Z705ZmgNpel.jpg","backdrop":"rbUGyEg6k8HrgRP9Z705ZmgNpel.jpg","y":2026,"m":90,"h":287,"r":0,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Drama y Fantasía. 90 minutos."]},
    {"id":"n-1125822","ext":1,"kind":"m","tt":"tt27725750","t":["Eternal Return","Eternal Return"],"poster":"vbyd7Q5b2WHVlefq8pAmA21xoPa.jpg","backdrop":"1v5YyPDfLpAhcyaU7pWsOcM2MGY.jpg","y":2026,"m":115,"h":39,"r":6,"audio":["subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Sigue a Cass, una joven que ha llegado a un punto personal de invulnerabilidad emocional, hasta que conoce a Virgil, un cartógrafo. Junto co"]},
    {"id":"n-1824685","ext":1,"kind":"m","tt":"tt50819963","t":["¿Quién mató a la viuda del banquero?","¿Quién mató a la viuda del banquero?"],"poster":"9n7qh21FnsS2mO7dIIHK61Q6vxy.jpg","backdrop":"iTlVguXADSNReHMrvHuYPXI03Pb.jpg","y":2026,"m":99,"h":172,"r":5.2,"audio":["castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Crimen y Documental. 99 minutos."]},
    {"id":"n-1519780","ext":1,"kind":"m","tt":"tt48503221","t":["Diary of a Wimpy Kid Christmas: The Getaway","El Diario De Greg en Navidad: Volando voy"],"poster":"ax8BahPf1pPq8NfAqFz6sYnAcsb.jpg","backdrop":"11duoXZ23yJPBSUdfyhK7FtZKlD.jpg","y":2026,"m":73,"h":109,"r":5.2,"audio":["latino","castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Con el estrés de las navidades a la vuelta de la esquina, la familia Heffley —para desgracia de Greg— toma una decisión a última hora: escap"]},
    {"id":"n-1379537","ext":1,"kind":"m","tt":"tt34382912","t":["The Gallerist","The Gallerist"],"poster":"i6UlG5u8BTsbsSnjFvcoqy68gDH.jpg","backdrop":"u4CvavtqC4kDAcnyZ1TBJ6Ne2Cm.jpg","y":2026,"m":94,"h":263,"r":5.5,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Una marchante de arte guiada por la ambición se enfrentará a rivalidades y escándalos durante el Miami Art Basel."]},
    {"id":"n-1408207","ext":1,"kind":"m","tt":"tt34491649","t":["Zero A.D.: The Birth of Christ","Año Cero: El Nacimiento De Cristo"],"poster":"pMwZH2IF5fJvuVGPeQVL9wvinsZ.jpg","backdrop":"mH4RXqdkpOzdV3730HDfssPUQvb.jpg","y":2026,"m":115,"h":280,"r":5.9,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Una estrella surge sobre Belén mientras nace Cristo. Pero, cuando Herodes ordena la matanza de los inocentes, María y José deben proteger al"]},
    {"id":"n-1198746","ext":1,"kind":"m","tt":"tt29634374","t":["Above the Below","Above the Below"],"poster":"f9muAWuy6QOX6aLtX4la2alQr6n.jpg","backdrop":"iQyfEtvOlBYH4jGVDsdkVdTK8sN.jpg","y":2026,"m":87,"h":84,"r":4.5,"audio":["latino"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Ciencia ficción y Suspense. 87 minutos."]},
    {"id":"n-1096831","ext":1,"kind":"m","tt":"tt27052307","t":["Maserati: The Brothers","Maserati: The Brothers"],"poster":"uMqSH5wp4BaKBPKPv87BTgcg0cQ.jpg","backdrop":"2DFlJCi9QtRQSVcNdnPvOvLcH0A.jpg","y":2026,"m":92,"h":316,"r":7.4,"audio":["subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Drama y Historia. 92 minutos."]},
    {"id":"n-1801852","ext":1,"kind":"m","tt":"tt50901529","t":["Fraggle Rock: A Holiday Gift","Los Fraguel: Un regalo navideño"],"poster":"lCOJ4ZqBAkwlz3uCtIn0mOUgfxS.jpg","backdrop":"72GEYmf40psyPIQIRkjQKkv3900.jpg","y":2026,"m":35,"h":223,"r":6.1,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Es la época navideña en Fraggle Rock y Dudo intenta contagiar su alegría, pero cuando el espíritu festivo decae, Dudo se propone descubrir q"]},
    {"id":"n-1591961","ext":1,"kind":"m","tt":"tt39107065","t":["Las locuras de mi novia feminista","Las locuras de mi novia feminista"],"poster":"5VLYSm8Hsi3aT37YfCgD68vofeF.jpg","backdrop":"pdMyjet825NClkQFC5b6GSp3og5.jpg","y":2026,"m":99,"h":50,"r":5.6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","La exnovia de un hombre que aún sigue enamorado se vuelve feminista y se enfrenta a él en torno al amor y los derechos."]},
    {"id":"n-1078446","ext":1,"kind":"m","tt":"tt32432428","t":["Violent Night 2","Noche de paz 2"],"poster":"umpPayqiHjj6ErEC4c1IJ8N28SN.jpg","backdrop":"1YOXsFT9UUZxs1R5j6RGjueI3G6.jpg","y":2026,"m":110,"h":48,"r":6.4,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Cuando Santa olvida el verdadero significado de la Navidad, se encuentra en el corazón de un animado centro comercial que necesita desespera"]},
    {"id":"n-1452168","ext":1,"kind":"m","tt":"tt36415529","t":["Behemoth!","Behemoth!"],"poster":"51kfJbUK3Hf7Wk7KFRceiHNgU09.jpg","backdrop":"b3YTMlknqSqJVV7I45kIQNVzErs.jpg","y":2026,"m":127,"h":285,"r":7.2,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","El talentoso violonchelista Alex Serian regresa a su hogar en Los Ángeles después de 20 años de giras. La música, que ha sido el río constan"]},
    {"id":"n-1588626","ext":1,"kind":"m","tt":"tt34691287","t":["In a Holidaze","Atrapada en las vacaciones"],"poster":"snenScnyZmElBoco92lOuITgl2I.jpg","backdrop":"bhypmjA9rx1diuvMPDpeISpYOZJ.jpg","y":2026,"m":107,"h":264,"r":5.6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Tras un monumental fracaso amoroso, una veinteañera sin rumbo fijo se ve atrapada en un bucle temporal que la obliga a vivir la misma Navida"]},
    {"id":"n-1137888","ext":1,"kind":"m","tt":"tt16995302","t":["The Man with the Bag","En busca del saco mágico"],"poster":"1mgZyHcwrUwS8MjhL4YllbAysTe.jpg","backdrop":"7SGz2lSS2JC2vIsoyfjX9ubYntD.jpg","y":2026,"m":111,"h":174,"r":5.6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Cuando una elfa rebelde y con sed de venganza roba el icónico saco rojo de Papá Noel, la Navidad se ve amenazada. Con la noche más importante"]},
    {"id":"n-1863144","ext":1,"kind":"m","tt":"tt34238476","t":["Hollywoods","Hollywoods"],"poster":"fqa1cvsxgY950snlJJskoyuiOB.jpg","backdrop":"wjebjsZ1RKrZWOf4Y6DmqcY7ZC9.jpg","y":2026,"m":84,"h":135,"r":5.1,"audio":["subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Una ingenua ingenua sigue su sueño al bosque solo para enfrentar la peor pesadilla de Hollywood, un actor fallido."]},
    {"id":"n-1855813","ext":1,"kind":"m","tt":"tt52752320","t":["Elegí un mal día para ser cómico","Elegí un mal día para ser cómico"],"poster":"yY6G0sIJwcl9z7seQkYNaPEZtsL.jpg","backdrop":"yY6G0sIJwcl9z7seQkYNaPEZtsL.jpg","y":2026,"m":67,"h":349,"r":4.5,"audio":["castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Todo cómico tiene una historia que jamás olvidará. O precisamente una que desearía olvidar para siempre. Actuar delante de cientos de person"]},
    {"id":"n-1827764","ext":1,"kind":"m","tt":"tt43677787","t":["Family Guy The Peter Clause","Padre de familia: The Peter Clause"],"poster":"sacCcCWSpdSafOL95f7F8IwIjnW.jpg","backdrop":"m3x3TS4Oe2Q6lw9Fgyg4fY7ueex.jpg","y":2026,"m":24,"h":83,"r":6.4,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Brian descubre que el chocolate le da una voz angelical, pero le advierten que si come demasiado, morirá. Mientras tanto, Peter está devasta"]},
    {"id":"n-1616675","ext":1,"kind":"m","tt":"tt39370903","t":["Secrets","Secretos"],"poster":"GUku1L12A2adz2f3wzznYAEi3s.jpg","backdrop":"kIRulLmC9Q4UlQXqs5om4LxS40Y.jpg","y":2026,"m":129,"h":260,"r":5.1,"audio":["latino","castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Pami, una extrabajadora sexual, ha conseguido llevar una vida tranquila junto a su hija, pero su violento ex vuelve y amenaza con destrozar"]},
    {"id":"n-1594516","ext":1,"kind":"m","tt":"tt39126701","t":["Holiday Ever After: A Disney World Wish Come True","Holiday Ever After: Un deseo de Navidad en Disney"],"poster":"1Fgnu9qD4sshTWdow5TCxLpU0oh.jpg","backdrop":"vp62d2pIFGMZ8NUXFD6meufC3pU.jpg","y":2026,"m":100,"h":109,"r":6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Tras una desastrosa cita a ciegas, Lindsey y Philip se reencuentran en Walt Disney World Resort, donde un deseo navideño los hace pasar del"]},
    {"id":"n-1811599","ext":1,"kind":"m","tt":"tt50307351","t":["Tyson Fury","Tyson Fury"],"poster":"wAffyCmjFZOI3uvmVvpg7Lz8Yn5.jpg","backdrop":"6bmg6cWBM6PzHM3ibeLDCNskABq.jpg","y":2026,"m":103,"h":112,"r":7.5,"audio":["subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Documental y Drama. 103 minutos."]},
    {"id":"n-1828828","ext":1,"kind":"m","tt":"tt42940046","t":["On the Last Day of Christmas","On the Last Day of Christmas"],"poster":"1IfozMOp09BtUVLhEQ5wpaU6iig.jpg","backdrop":"kUZnShj8I8wJW3KA6fBqBKNo8fO.jpg","y":2026,"m":108,"h":115,"r":3.5,"audio":["subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Comedia y Terror. 108 minutos."]},
    {"id":"n-1817736","ext":1,"kind":"m","tt":"tt37232950","t":["Dasher","Centella El Reno que Cambió la Navidad"],"poster":"q0B2ezKvwFKUIKKKDjzUR5v04e.jpg","backdrop":"sqkwlQgZnrCI99I4wFFphhI0CY4.jpg","y":2026,"m":44,"h":231,"r":5.9,"audio":["latino"],"in":["movie"],"plats":["dnp"],"eps":null,"d":["Full 2026 movie in the app.","Película de Animación y Aventura. 44 minutos."]},
    {"id":"n-1480665","ext":1,"kind":"m","tt":"tt37267166","t":["Quasimodo, l'âme de Paris","Quasimodo, el alma de París"],"poster":"necpLRF5VF381uNR5PWkz7klQlG.jpg","backdrop":"fILFJb7okqkNdzAataH4CxywwZX.jpg","y":2026,"m":100,"h":228,"r":6,"audio":["latino","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","París, 1830. Mientras el cólera se extiende, un jorobado al que persiguen para hacer experimentos médicos con él se ve atrapado entre la ine"]},
    {"id":"n-1045968","ext":1,"kind":"m","tt":"tt12525406","t":["The Fox","El lobo"],"poster":"unIaSB9LZ0r3iZ2jBAQ2Qi5mFIp.jpg","backdrop":"24fTCT6aavjyWC2RwzISUNMF2XL.jpg","y":2026,"m":90,"h":141,"r":7.3,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Un afable cazador de zorros se encuentra con un zorro parlante que le ofrece la oportunidad de transformar a su prometida en la mujer perfec"]},
    {"id":"n-1767284","ext":1,"kind":"m","tt":"tt33473834","t":["Scorpion","Scorpion"],"poster":"dOO8M71ROj5V8gsC2O2gRt52YDV.jpg","backdrop":"4HGguU2fNzhw3GRa1KQ6vGiHLWB.jpg","y":2026,"m":90,"h":353,"r":4.2,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Un asesino de la CIA pasa a la clandestinidad tras cargar con la culpa de una misión fallida. Para proteger a su hija, debe acabar con el je"]},
    {"id":"n-1723884","ext":1,"kind":"m","tt":"tt44866108","t":["SpongeBob SquarePants: Merry Christmas, Mr. Plankton","Bob Esponja: Feliz Navidad, Sr. Plankton"],"poster":"sZiPj77l3AzazIuZSckzat2stpy.jpg","backdrop":"at3ipqB0F1ES2viO6sdH97RO9Kq.jpg","y":2026,"m":45,"h":231,"r":6.6,"audio":["latino"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Cuando Plankton toma el Polo Norte, Bob Esponja, Don Cangrejo y un grupo de inadaptados se unen para salvar la Navidad."]},
    {"id":"n-1773727","ext":1,"kind":"m","tt":"tt46076014","t":["The JLO Show","The JLO Show"],"poster":"6uc4X6ytnytrZ9cWP9NI6mihqdb.jpg","backdrop":"qBSWU70e99BH6t06DsNjzQovyyK.jpg","y":2026,"m":110,"h":52,"r":7.5,"audio":["subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Música. 110 minutos."]},
    {"id":"n-1715686","ext":1,"kind":"m","tt":"tt43589736","t":["Mickey's Home Alone","Mickey: Solo en casa"],"poster":"yBPfZmi3Ou38aiZUxyzhPfhiquR.jpg","backdrop":"2VWwc7jnjy6jQcmg0ALEWba8zkd.jpg","y":2026,"m":27,"h":172,"r":6.3,"audio":["latino"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Cuando la pandilla se deja en casa sin querer a Mickey y Pluto por Navidad, la pareja debe proteger su cena de Nochebuena de unos peludos la"]},
    {"id":"n-1538497","ext":1,"kind":"m","tt":"tt38077943","t":["Hexed","Hechizo: Bienvenidos a Hexe"],"poster":"zPaypaMulDEVhuTCN1hPN1Hg4DI.jpg","backdrop":"wdjW11Tp4w9EfDBxbjyBJvDVHDA.jpg","y":2026,"m":103,"h":115,"r":6.6,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Billie, una adolescente impulsiva y poco convencional, desata accidentalmente unos poderes mágicos secretos y sale disparada de los suburbio"]},
    {"id":"n-1461490","ext":1,"kind":"m","tt":"tt17055444","t":["Hershey","Hershey"],"poster":"ojd8Gu2bPsOzdMz6Ip5AYDu4Vki.jpg","backdrop":"mFAalGTR6PBJPPNbjVklMJ6OhSB.jpg","y":2026,"m":110,"h":223,"r":6.6,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Drama y Historia. 110 minutos."]},
    {"id":"n-1457866","ext":1,"kind":"m","tt":"tt36408401","t":["THE FURTHER MIS-ADVENTURES OF CLIFF BOOTH","Las nuevas desventuras de Cliff Booth"],"poster":"40bbOEa0ISI1KQmQmy2zQ2DD0tD.jpg","backdrop":"aRO4TuqF8dkRCb5tPlsSlpJbmQD.jpg","y":2026,"m":141,"h":85,"r":7.7,"audio":["latino","castellano"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Ocho años después de los eventos de \"Érase una vez en... Hollywood\", Cliff Booth regresa a un Los Ángeles cambiante. Ahora trabajando como \""]},
    {"id":"n-1599329","ext":1,"kind":"m","tt":"tt39201392","t":["All for Christmas","All for Christmas"],"poster":"oGdv5eh69qZBws5vjIFJvvSH1Uz.jpg","backdrop":"uIq62I9VTGeOlZeCHZuLviyMScA.jpg","y":2026,"m":100,"h":296,"r":4.5,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Comedia y Romance."]},
    {"id":"n-1280115","ext":1,"kind":"m","tt":"tt32213169","t":["Way of the Warrior Kid","El camino del pequeño guerrero"],"poster":"uh9hCepFpB2xvLUeYSZKrjcjnvk.jpg","backdrop":"1JL6mDxYRauwv81bLupSZczC39M.jpg","y":2026,"m":106,"h":6,"r":6.4,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["atp"],"eps":null,"d":["Full 2026 movie in the app.","Jake es un SEAL de la Marina herido que se convierte en el mentor de su tímido sobrino Marc. Utilizando los principios de su formación milit"]},
    {"id":"n-1802703","ext":1,"kind":"m","tt":"tt47597255","t":["Rob Lowe: The Outsider","Rob Lowe: El marginado"],"poster":"y3XuUpU1MTuropNrTkg5CAbnkN7.jpg","backdrop":"2sT2NlSqz7J0vyyOYkuB2ejZpRT.jpg","y":2026,"m":91,"h":99,"r":7,"audio":["castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","En este documental, Rob Lowe, una de las figuras más prominentes de Hollywood, reconstruye décadas de fama, obstáculos y nuevos comienzos."]},
    {"id":"n-1611767","ext":1,"kind":"m","tt":"tt39316936","t":["Clashing Through the Snow","Bronca Navidad"],"poster":"ftCr0HXk945B19kJw3fO2L9n8yI.jpg","backdrop":"x6kwEsxxqLIoqpIrZOXRV0LORqm.jpg","y":2026,"m":110,"h":197,"r":5.7,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["amp"],"eps":null,"d":["Full 2026 movie in the app.","Dos editores rivales, Ryan Michell y Hannah Hendricks, se quedan tirados por una nevada navideña y se ven obligados a alquilar un coche para"]},
    {"id":"n-1400336","ext":1,"kind":"m","tt":"tt34966140","t":["Focker In-Law","Ahora los suegros son ellos"],"poster":"iU2XxFhMxC5Z2gOPASkRmtuDjJQ.jpg","backdrop":"6IfsmHoVWwgJwzxA9DLim2XZbSn.jpg","y":2026,"m":105,"h":245,"r":6.3,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Henry, hijo de Greg y Pam Focker, se enfrenta al caos familiar cuando decide casarse con una mujer de carácter fuerte que parece ser totalme"]},
    {"id":"n-1773334","ext":1,"kind":"m","tt":"tt46076042","t":["Our Holiday Playbook","Our Holiday Playbook"],"poster":"sSgjBkHCdhyPj0l9YWwVwxeXV6D.jpg","backdrop":"uXMzojW1TAyqlZej4ro5mbj2wli.jpg","y":2026,"m":84,"h":196,"r":6.3,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Comedia y Película de TV. 84 minutos."]},
    {"id":"n-1854897","ext":1,"kind":"m","tt":"tt44373021","t":["Woodmor: The Face of Death","Woodmor: The Face of Death"],"poster":"sHslVZITbQxE2Klraiv27S9qjr7.jpg","backdrop":"sHslVZITbQxE2Klraiv27S9qjr7.jpg","y":2026,"m":84,"h":330,"r":5.3,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Terror. 84 minutos."]},
    {"id":"n-1287520","ext":1,"kind":"m","tt":"tt9219630","t":["November 1963","November 1963"],"poster":"aJdGySccVwjH0F4QMbNziOnIukZ.jpg","backdrop":"mFg8dG2mDA4MIHJ0Leu2FZvMCGJ.jpg","y":2026,"m":105,"h":13,"r":6.1,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Crimen y Drama. 105 minutos."]},
    {"id":"n-1599230","ext":1,"kind":"m","tt":"tt37363222","t":["Elsinore","Elsinore"],"poster":"kohUtEueIVyDXC30MaOdi36aAwn.jpg","backdrop":"AlUUcnCiPbZUcAKoiS7GyXN7y6Z.jpg","y":2026,"m":111,"h":77,"r":7.8,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","La historia real, profundamente emotiva e inspiradora, de Ian Charleson, un actor de gran talento cuyo mayor desafío se convierte en su mayo"]},
    {"id":"n-1458249","ext":1,"kind":"m","tt":"tt36303063","t":["Unbearable Christmas","Unbearable Christmas"],"poster":"8GFwwkwj4X7a5ejPlsRGuWSZ6PU.jpg","backdrop":"l5F9srTwYesGHzhPdBZDrktWYk1.jpg","y":2026,"m":100,"h":291,"r":4.7,"audio":["subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Comedia y Familia."]},
    {"id":"n-1595124","ext":1,"kind":"m","tt":"tt14413964","t":["Steps","Hermanastras"],"poster":"5f69fuZBiPoa8H1AJ3UHH4AztOb.jpg","backdrop":"g1bEboMx1a8JCg1jXeDCh24RtgW.jpg","y":2026,"m":107,"h":165,"r":6.7,"audio":["latino","castellano"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","En esta encantadora e inusual comedia de acción, la hermanastra «malvada» de Cenicienta roba la varita del Hada Madrina y destruye la histor"]},
    {"id":"n-1568060","ext":1,"kind":"m","tt":"tt18351090","t":["Perfectos mentirosos","Perfectos mentirosos"],"poster":"1amYmUeoBi23kGcR2pWQclEzXk2.jpg","backdrop":"OiXyM1w9NxdV450GpV92B0YPMj.jpg","y":2026,"m":103,"h":134,"r":5.3,"audio":["castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Bienvenidos a Tagus, donde el poder, el privilegio y los secretos mortales se esconden tras fachadas perfectas. Jude Derry llega a esta excl"]},
    {"id":"n-1805698","ext":1,"kind":"m","tt":"tt51407602","t":["كريبتو","كريبتو"],"poster":"yWibGjHkPLKbiI4aGYX6FLd0GXu.jpg","backdrop":"yWibGjHkPLKbiI4aGYX6FLd0GXu.jpg","y":2026,"m":100,"h":235,"r":5.1,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Acción y Comedia. 100 minutos."]},
    {"id":"n-1299329","ext":1,"kind":"m","tt":"tt32321285","t":["Josephine","Josephine"],"poster":"gF32JEJZE3XURwumCSjUTjbZG1l.jpg","backdrop":"mFC8CT6L6PaoPc3s8WpvALPNLRD.jpg","y":2026,"m":119,"h":203,"r":8,"audio":["subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Después de que Josephine, de ocho años, presencia accidentalmente un crimen en el Golden Gate Park, comienza a reaccionar de forma violenta"]},
    {"id":"n-1551025","ext":1,"kind":"m","tt":"tt6611324","t":["Guarding Stars","Guardaespaldas por navidad"],"poster":"baYwDjfwRQud2Eibpay4XgvYSmv.jpg","backdrop":"qHvap0vpfTBIbv7cnR0OyBRqQHG.jpg","y":2026,"m":109,"h":157,"r":6.1,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Una estricta guardaespaldas viaja a un rancho de Montana con el famoso actor al que protege. Pero al fingir ser pareja por Navidad surge un"]},
    {"id":"n-1561834","ext":1,"kind":"m","tt":"tt50016818","t":["Son Yemek","La última cena"],"poster":"gEnlXUpFG2dK8Roakyxcy69yphw.jpg","backdrop":"u3riq0UYL2aowB6u1xScMfDUFmr.jpg","y":2026,"m":122,"h":76,"r":5.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Bekir está en una misión encubierta, y en su ruta de escape se cruza con una joven pianista, Sebahat. Este es el inicio de los sucesos que u"]},
    {"id":"n-1131943","ext":1,"kind":"m","tt":"tt24818230","t":["Madden","Madden"],"poster":"bRa83oPFFPqaAF3wrpVWPqqfFel.jpg","backdrop":"lRsapglJZIyMfGl8oQyNASlZqDC.jpg","y":2026,"m":112,"h":100,"r":5.5,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["amp"],"eps":null,"d":["Full 2026 movie in the app.","Narra la increíble trayectoria de John Madden junto a su mejor amigo y figura verdaderamente singular, Al Davis: desde su colaboración con l"]},
    {"id":"n-1801870","ext":1,"kind":"m","tt":"tt46832540","t":["Second Chance Holiday","Second Chance Holiday"],"poster":"lSDX9TKJ0y4Jn5CDR0qLral5G2Z.jpg","backdrop":"ocYYXEi2THSMFG25QR2SLtVH2jb.jpg","y":2026,"m":100,"h":283,"r":4.4,"audio":["subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Película de TV y Romance."]},
    {"id":"n-1791730","ext":1,"kind":"m","tt":"tt48434154","t":["Primetime Preacher$","Predicadore$ mediáticos"],"poster":"ilFRKYUhsYyW0mpSifpFZmpR9yo.jpg","backdrop":"gwrGO8A61CtuxxurWjo3OAl1wcO.jpg","y":2026,"m":115,"h":136,"r":6.8,"audio":["castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Personas de su entorno cuentan cómo tres poderosos televangelistas de los años 80 vendieron la salvación por televisión hasta que la codicia"]},
    {"id":"n-1716604","ext":1,"kind":"m","tt":"tt43596156","t":["A Proud Family Wizmas","La familia Proud: Especial de navidad"],"poster":"8JY6G5DSp8NUweUz5xJ5NtyqSp3.jpg","backdrop":"8hp2pULH1tBxYdbrQHkYjo7kffC.jpg","y":2026,"m":51,"h":193,"r":5.6,"audio":["latino","castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Tras arruinar accidentalmente la Navidad, Penny Proud debe hacer lo necesario para salvarla en Emilyville y el resto del mundo."]},
    {"id":"n-1822271","ext":1,"kind":"m","tt":"tt50557892","t":["POG1: The Making of a Legend","POG1: The Making of a Legend"],"poster":"hYyppBtKrkC7JJBCVMWpMbev8xK.jpg","backdrop":"hYyppBtKrkC7JJBCVMWpMbev8xK.jpg","y":2026,"m":84,"h":71,"r":7.6,"audio":["castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Documental. 84 minutos."]},
    {"id":"n-1506401","ext":1,"kind":"m","tt":"tt36823912","t":["El niño","El niño"],"poster":"6wLVChqjN2qsZ3uolEmetkCuzeO.jpg","backdrop":"kkierrbus8z4QpsexmSg8QSKqak.jpg","y":2026,"m":104,"h":5,"r":5.6,"audio":["castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Narra la historia de Mariaje y Nicasio, madre y abuelo de uno de los niños que fallecieron en la explosión de gas."]},
    {"id":"n-1505424","ext":1,"kind":"m","tt":"tt34385315","t":["Dead of Night","Dead of Night"],"poster":"uyaSdkCnGDWnb0YQP36s6WQe1J7.jpg","backdrop":"uyaSdkCnGDWnb0YQP36s6WQe1J7.jpg","y":2026,"m":100,"h":159,"r":5.3,"audio":["latino"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Suspense y Terror."]},
    {"id":"n-1543469","ext":1,"kind":"m","tt":"tt38213251","t":["Heartland","Heartland"],"poster":"zhxlzxBlO1sWB1rPn7RmAoeQ2na.jpg","backdrop":"psTMZj8gvsfYVfvd7FZCHH4xL6P.jpg","y":2026,"m":114,"h":230,"r":5.5,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","La antigua estrella del country Misty Jones sale de su retiro de 20 años para investigar la desaparición de su sobrina, Charlie Heart, una p"]},
    {"id":"n-1381273","ext":1,"kind":"m","tt":"tt34385689","t":["Paper Tiger","Paper Tiger. Negocios de familia"],"poster":"p6oLmq5KmuWY6uRXBQBL2q30jia.jpg","backdrop":"wg4Qr8ppCXDgCEgupW9lNsUijF7.jpg","y":2026,"m":115,"h":133,"r":6.8,"audio":["subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Dos hermanos se ven envueltos en un plan que resulta ser demasiado bueno para ser verdad. Mientras intentan desenvolverse en el peligroso mu"]},
    {"id":"n-1314786","ext":1,"kind":"m","tt":"tt32880540","t":["Zeta","Zeta"],"poster":"tEFMZGcmxBDCodbLAqmrjdjCTwm.jpg","backdrop":"cmP55W8EqqIE41Ck9D7uWRpzLwS.jpg","y":2026,"m":133,"h":258,"r":5.8,"audio":["castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Cuatro ex-oficiales de inteligencia españoles son asesinados al mismo tiempo en distintas embajadas del mundo. El CNI descubre que todos par"]},
    {"id":"n-1793752","ext":1,"kind":"m","tt":"tt38553257","t":["Atrápelo quien pueda","Atrápelo quien pueda"],"poster":"3Nxa6J4yUVJLsa8PkpIkdBO0kcB.jpg","backdrop":"3Nxa6J4yUVJLsa8PkpIkdBO0kcB.jpg","y":2026,"m":100,"h":22,"r":5.6,"audio":["latino"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Película de Comedia y Romance."]},
    {"id":"n-1780407","ext":1,"kind":"m","tt":"tt47791876","t":["Snoopy Presents: 12 Days of Snoopy","Snoopy presenta: 12 días para Navidad"],"poster":"vRgNjtr3TnhnBHqX3b7OdGprMgV.jpg","backdrop":"AkcxwZUldIwD6JSUknmzEgeoN4.jpg","y":2026,"m":33,"h":15,"r":7.2,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["atp"],"eps":null,"d":["Full 2026 movie in the app.","Para salir de la lista de los traviesos de Papá Noel, Snoopy hace buenas acciones."]},
    {"id":"n-1757174","ext":1,"kind":"m","tt":"tt39313557","t":["Bara till jul","El intercambio navideño"],"poster":"xKhsKS0VY21uHXTBk5Wyrx9VfPZ.jpg","backdrop":"4BsOLok9WaTTTcSpmoMtCLERScS.jpg","y":2026,"m":103,"h":320,"r":5.4,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Dos hermanas que son como la noche y el día se ven obligadas a intercambiar sus vidas unas semanas antes de Navidad. En su nuevo entorno, am"]},
    {"id":"n-spider","ext":1,"kind":"m","tt":"tt22084616","t":["Spider-Man: Brand New Day","Spider-Man: Un nuevo día"],"poster":"fBFjaDWfNslvrs6bJjknmG27wOS.jpg","backdrop":"subj7knTn4DeS6KS7qI66EQKe9i.jpg","y":2026,"m":145,"h":59,"r":7.8,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Spider-Man empieza una nueva etapa en un mundo que siguió adelante."]},
    {"id":"n-doomsday","ext":1,"kind":"m","tt":"tt21357150","t":["Avengers: Doomsday","Avengers: Doomsday"],"poster":"7bQczUMnjz8iwxNP9YrmLkfI8od.jpg","backdrop":"tXNt66khUBZcusc22INKCeGRr4l.jpg","y":2026,"m":151,"h":216,"r":6.7,"audio":["latino"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Los Avengers se enfrentan a una amenaza como ninguna otra."]},
    {"id":"n-odisea","ext":1,"kind":"m","tt":"tt33764258","t":["The Odyssey","La Odisea"],"poster":"9aeb5U0saB7Tuu0QITaoENZBxFF.jpg","backdrop":"bulFtfy3oBQtCnAMSi7g6DSSds3.jpg","y":2026,"m":173,"h":161,"r":8.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Tras la caída de Troya, Odiseo emprende un largo viaje de regreso a casa."]},
    {"id":"n-toystory5","ext":1,"kind":"m","tt":"tt29355505","t":["Toy Story 5","Toy Story 5"],"poster":"zkQmhKTszD48vEcjIfwAlqLnGSr.jpg","backdrop":"qjTqY5coNiz6sVtPng40IzltsoN.jpg","y":2026,"m":102,"h":0,"r":7.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["dnp"],"eps":null,"d":["Full 2026 movie in the app.","Woody, Buzz y toda la pandilla vuelven en una nueva aventura."]},
    {"id":"n-michael","ext":1,"kind":"m","tt":"tt11378946","t":["Michael","Michael"],"poster":"zm0KAbOjlt9eR5y7vDiL2dEOwMl.jpg","backdrop":"ufSwlnECLoUbBjPrFqEQcWBzHwc.jpg","y":2026,"m":128,"h":225,"r":7.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","La vida de Michael Jackson, de niño cantante a Rey del Pop."]},
    {"id":"n-mario","ext":1,"kind":"m","tt":"tt28650488","t":["The Super Mario Galaxy Movie","Super Mario Galaxy: La película"],"poster":"79EVB4qhyfrdlMgT8GIRAikdzsQ.jpg","backdrop":"kxQiIJ4gVcD3K6o14MJ72p5yRcE.jpg","y":2026,"m":98,"h":38,"r":6.2,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Mario y sus amigos se lanzan a la galaxia en una nueva aventura."]},
    {"id":"n-dune3","ext":1,"kind":"m","tt":"tt31378509","t":["Dune: Part Three","Duna: Parte tres"],"poster":"uj4EuGmFNAc4CHBVEtRZ04MXzka.jpg","backdrop":"Ab0xvjvnZIbqKUItfX08jf1qH17.jpg","y":2026,"m":150,"h":341,"r":7.8,"audio":["latino"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","La historia de Paul Atreides continúa en Arrakis."]},
    {"id":"n-hunger","ext":1,"kind":"m","tt":"tt32558705","t":["The Hunger Games: Sunrise on the Reaping","Los juegos del hambre: Amanecer en la cosecha"],"poster":"nijGyrqQbDhSGss4uugQokvBAsG.jpg","backdrop":"aqFZcr2dxSZ2UwWSo1WC6C0rwDf.jpg","y":2026,"m":159,"h":1,"r":7.4,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","El joven Haymitch entra a los Juegos, mucho antes de Katniss."]},
    {"id":"n-prada2","ext":1,"kind":"m","tt":"tt33612209","t":["The Devil Wears Prada 2","El diablo viste a la moda 2"],"poster":"ly9m3Uc947BUPe3dKu8UgWBhIXz.jpg","backdrop":"dRoFlUbH1l51ACmx5oPCI3jfvZq.jpg","y":2026,"m":119,"h":12,"r":6.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Vuelve Miranda Priestly, y su antigua asistente ahora es su rival."]},
    {"id":"n-hail","ext":1,"kind":"m","tt":"tt12042730","t":["Project Hail Mary","Proyecto Fin del Mundo"],"poster":"cWpvRQcppLnXD0Kno4OZUzkA05R.jpg","backdrop":"8Tfys3mDZVp4tNoH2ktm06a0Tau.jpg","y":2026,"m":156,"h":306,"r":8.2,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Un profesor de ciencias despierta en una nave espacial con una misión para salvar la Tierra."]},
    {"id":"n-grogu","ext":1,"kind":"m","tt":"tt30825738","t":["The Mandalorian and Grogu","The Mandalorian and Grogu"],"poster":"sWitU9IjgFwf6y1OrI0zUaL3GNa.jpg","backdrop":"ysLlsAxwgNSxBWHCgTKJrmjxpRQ.jpg","y":2026,"m":132,"h":260,"r":6.7,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["dnp"],"eps":null,"d":["Full 2026 movie in the app.","El cazarrecompensas y el pequeño Grogu salen a otra misión de Star Wars."]},
    {"id":"n-disclosure","ext":1,"kind":"m","tt":"tt15047880","t":["Disclosure Day","El día de la revelación"],"poster":"dPTa7jSIeaDhie2d9JSZr7qI0Tf.jpg","backdrop":"1e0KDRYKRPHiVNj8yQKYuU2jVyQ.jpg","y":2026,"m":146,"h":227,"r":6.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","¿Qué pasaría si hubiera pruebas de que no estamos solos?"]},
    {"id":"n-raygunn","ext":1,"kind":"m","tt":"tt18270542","t":["Ray Gunn","Ray Gunn"],"poster":"beGZqhL2Eb3lmAMLBGOmXPRuUnc.jpg","backdrop":"un5fEbM3dDqe4V5i0z7VjKX6kmA.jpg","y":2026,"m":120,"h":34,"r":7.4,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Animación de ciencia ficción y noir dirigida por Brad Bird."]},
    {"id":"n-charro","ext":1,"kind":"m","tt":"tt37959568","t":["La venganza del Charro Negro","La venganza del Charro Negro"],"poster":"k60FyAa1FSBVfQQkJ0gSXZzoD7B.jpg","backdrop":"hWiWUU8GydzJkapzmBL6JMV7J6n.jpg","y":2026,"m":94,"h":81,"r":6.9,"audio":["latino"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","El Charro Negro regresa a cobrarle una vieja deuda a Leo San Juan."]},
    {"id":"n-torrente","ext":1,"kind":"m","tt":"tt37969901","t":["Torrente presidente","Torrente presidente"],"poster":"oD9He3Kpxs1FMm10y82JYAqYDAJ.jpg","backdrop":"1I6QPJ2s6lch1WYO54Cv2j2Y8Z4.jpg","y":2026,"m":103,"h":235,"r":5.6,"audio":["subtitulado","latino","castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Torrente, el peor policía de España, se mete en política."]},
    {"id":"n-novia","ext":1,"kind":"m","tt":"tt35979013","t":["¿Quieres ser mi novia?","¿Quieres ser mi novia?"],"poster":"oscW8xV8EhRYj7iAhyVlBohKqxo.jpg","backdrop":"1ZruuRXztqC3QQybbgbVxVrdNjv.jpg","y":2026,"m":97,"h":223,"r":5.6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Javi y Lu se quieren, hasta que a los dos les llega la tentación."]},
    {"id":"n-tadeo","ext":1,"kind":"m","tt":"tt36164852","t":["Tadeo Jones y la lámpara maravillosa","Tadeo Jones y la lámpara maravillosa"],"poster":"71G1b8bqa7gzP9yU7q2fgNf2t0D.jpg","backdrop":"zbpimMxf6Ms96v3Zypuv8WltMSO.jpg","y":2026,"m":94,"h":267,"r":6.3,"audio":["latino","subtitulado","castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Tadeo despierta un hechizo antiguo y ahora tiene que arreglarlo."]},
    {"id":"n-socias","ext":1,"kind":"m","tt":"tt40187050","t":["Socias por accidente","Socias por accidente"],"poster":"sr1Yoj6XLPTWYcbDoBy67xivW4I.jpg","backdrop":"iCML6fBe3X0y06P33bM7dyYXPKZ.jpg","y":2026,"m":85,"h":114,"r":5.5,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Dos mujeres engañadas por el mismo hombre deciden unirse."]},
    {"id":"n-bola","ext":1,"kind":"m","tt":"tt35511966","t":["La bola negra","La bola negra"],"poster":"t1azKLExwUxKj6v6m2L535evuRa.jpg","backdrop":"bDsmYvrzto7xrEwqDpLC3SPhn9A.jpg","y":2026,"m":159,"h":336,"r":8,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Tres hombres de tres épocas distintas, unidos por una misma historia."]},
    {"id":"n-corazon","ext":1,"kind":"m","tt":"tt34937388","t":["Bendito corazón","Bendito corazón"],"poster":"iAUKEORVdNcSaXGIdJ7QKJrBxVr.jpg","backdrop":"xh2IXxK62vZeLAn0VQmJLRH3ObU.jpg","y":2026,"m":86,"h":176,"r":5.1,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","La historia del Sagrado Corazón, contada por el padre Arturo Cornejo."]},
    {"id":"n-semana","ext":1,"kind":"m","tt":"tt37538207","t":["Un hombre por semana","Un hombre por semana"],"poster":"rHwOvosfDFRsjBihdh9dIHnMgbO.jpg","backdrop":"z4rHWzEQlg4DGy3fiGeOzjmfkyP.jpg","y":2026,"m":97,"h":71,"r":5,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Mónica, recién divorciada, acepta un reto: salir con un hombre cada semana."]},
    {"id":"n-abuela","ext":1,"kind":"m","tt":"tt37455096","t":["Abuela tremenda","Abuela tremenda"],"poster":"7rPJWJNmIPHSppjLMGqjzwpkOs6.jpg","backdrop":"wbVyx9bYj7AephcGFWY9VjZYs1r.jpg","y":2026,"m":87,"h":60,"r":4.1,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Una abuela sin freno pone de cabeza un paseo al campo."]},
    {"id":"n-aida","ext":1,"kind":"m","tt":"tt33797166","t":["Aída y vuelta","Aída y vuelta"],"poster":"k3Bk1v28P0ZVQKFL90WtttpQhEP.jpg","backdrop":"1tC0rMYwIqTplk3B3tlJ8oAFvPW.jpg","y":2026,"m":98,"h":171,"r":6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Líos detrás de cámaras en la comedia de televisión Aída."]},
    {"id":"n-idolos","ext":1,"kind":"m","tt":"tt27590933","t":["Ídolos","Ídolos"],"poster":"j2gYxk9EQXh2hz1jNZQOe9WOUXU.jpg","backdrop":"y3j0JkvgKNN9hhDxLwp1xEmhFme.jpg","y":2026,"m":128,"h":242,"r":5.3,"audio":["castellano","latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Un joven piloto de motos, muy arriesgado, recibe su gran oportunidad."]},
    {"id":"n-querido","ext":1,"kind":"m","tt":"tt33451014","t":["El ser querido","El ser querido"],"poster":"LdKLipXCdKHNXxUxn8l7UTdnXJ.jpg","backdrop":"pXtbTukWUFdkQmYydHihDceDFcU.jpg","y":2026,"m":136,"h":53,"r":7.2,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Javier Bardem es un director de cine famoso con un pasado oscuro."]},
    {"id":"n-minions","ext":1,"kind":"m","tt":"tt32890033","t":["Minions & Monsters","Minions & Monstruos"],"poster":"tQ8CR2Xuokcg8Pp2R7KDTA5N683.jpg","backdrop":"kkcwhgSFd81QDlXo8ytrpHPQjhy.jpg","y":2026,"m":90,"h":87,"r":6.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Los Minions conquistan Hollywood y se vuelven estrellas de cine."]},
    {"id":"n-moana","ext":1,"kind":"m","tt":"tt27419466","t":["Moana","Moana"],"poster":"xUUksaUc30wX5orsYytApurKbX.jpg","backdrop":"c6BPbkO5Npt1OdwttAxCFo06wtH.jpg","y":2026,"m":115,"h":236,"r":5.8,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["dnp"],"eps":null,"d":["Full 2026 movie in the app.","Moana cruza el mar con Maui, ahora con actores de verdad."]},
    {"id":"n-paw","ext":1,"kind":"m","tt":"tt29356163","t":["PAW Patrol: The Dino Movie","Paw Patrol: La dino película"],"poster":"fcBc0yfACuTU9oX9cm54IrFJzEW.jpg","backdrop":"dY4LyVSvjk9dN20YsxuouaMIMox.jpg","y":2026,"m":88,"h":160,"r":6,"audio":["latino","subtitulado","castellano"],"in":["movie"],"plats":["ppp"],"eps":null,"d":["Full 2026 movie in the app.","Los cachorros quedan varados en una isla llena de dinosaurios."]},
    {"id":"n-hoppers","ext":1,"kind":"m","tt":"tt26443616","t":["Hoppers","Hoppers: Operación castor"],"poster":"4Z0E1W7YvQ0aVtgj7KKtktb9ukd.jpg","backdrop":"u53UYu5XG2hNgWGvs3xGhAVzypl.jpg","y":2026,"m":104,"h":121,"r":7.2,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["dnp"],"eps":null,"d":["Full 2026 movie in the app.","Una muchacha pasa su mente a un castor robot para hablar con los animales."]},
    {"id":"n-goat","ext":1,"kind":"m","tt":"tt27613895","t":["GOAT","GOAT: La cabra que cambió el juego"],"poster":"l8Y8o3RpFg54gmQQ8GVaxVroFmY.jpg","backdrop":"vcM0CWnMGdOo6ty1iyt7zE1jtd6.jpg","y":2026,"m":100,"h":289,"r":6.6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Un cabrito con grandes sueños llega a jugar con los profesionales."]},
    {"id":"n-resident","ext":1,"kind":"m","tt":"tt35538033","t":["Resident Evil","Resident Evil: Noche cero"],"poster":"ntmaNFJ7O60n45E1E6HZlXeSV5e.jpg","backdrop":"3icyRAqgakNcQn6aDVz9libFmBA.jpg","y":2026,"m":94,"h":214,"r":7.4,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Una nueva versión de terror y supervivencia en Raccoon City."]},
    {"id":"n-clayface","ext":1,"kind":"m","tt":"tt34890576","t":["Clayface","Clayface"],"poster":"avCm6vJzdIz9SCIZJ2CuBupGWDQ.jpg","backdrop":"VnT9D7NogVWrmN2UuT30exIYPh.jpg","y":2026,"m":109,"h":356,"r":7.3,"audio":["latino","castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","La historia oscura de un actor cuyo cuerpo empieza a transformarse."]},
    {"id":"n-scream7","ext":1,"kind":"m","tt":"tt27047903","t":["Scream 7","Scream 7"],"poster":"hflipaW7mtfKZM9WFEyzUdFsgSk.jpg","backdrop":"3eUyLEF5M0ky3h6KJsWiWzaakB8.jpg","y":2026,"m":114,"h":162,"r":5.4,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2026 movie in the app.","Ghostface llega al pueblo donde Sidney Prescott rehízo su vida."]},
    {"id":"n-backrooms","ext":1,"kind":"m","tt":"tt26657236","t":["Backrooms","Backrooms: Sin salida"],"poster":"ur2yYTVGPkEDmLdoQ1Obm2RKXuU.jpg","backdrop":"QNE9Ihuas4duMHJYGQgAcuRtXz.jpg","y":2026,"m":111,"h":283,"r":6.7,"audio":["castellano","latino","subtitulado"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2026 movie in the app.","Una puerta extraña en un sótano lleva a cuartos vacíos sin fin."]},
    {"id":"n-scary","ext":1,"kind":"m","tt":"tt32093575","t":["Scary Movie","Scary Movie: Terroríficamente incorrecta"],"poster":"cAvdDPtiuVCauhjCwqK4EX2woHL.jpg","backdrop":"xWBiXclrRmTggQHMRsIn84YHavs.jpg","y":2026,"m":96,"h":18,"r":4.7,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["ppp"],"eps":null,"d":["Full 2026 movie in the app.","Vuelve la pandilla a burlarse de todas las películas de terror."]},
    {"id":"mp-32547691","ext":1,"kind":"m","tt":"tt32547691","t":["Pressure","Tiempo de victoria"],"poster":"byKFPj2xvKkqMKQ4i0Ayq6N7Z9E.jpg","backdrop":"apfyLCPVFttB8oXcsLJ7q0NSFLx.jpg","y":2026,"m":101,"h":304,"r":7.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Quedan 72 horas para el Día D y todo está listo salvo un elemento clave: el tiempo. El capitán James Stagg, jefe del servicio meteorológico británico,"]},
    {"id":"mp-37287335","ext":1,"kind":"m","tt":"tt37287335","t":["Obsession","Obsession"],"poster":"p1QFjQ8wwlXXlxwaWlehJ37uXVj.jpg","backdrop":"5lTZyuBTNOfawsfPT8Q0cIg6qAF.jpg","y":2026,"m":109,"h":155,"r":7.8,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","El anhelo romántico desesperado de un chico por su amor platónico de toda la vida desencadena un siniestro hechizo: Nikki se vuelve irracionalmente ob"]},
    {"id":"mp-37675037","ext":1,"kind":"m","tt":"tt37675037","t":["Maddie's Secret","Maddie's Secret"],"poster":"aC1t9UU6DWiS3s4no7OezFdiyKt.jpg","backdrop":"39RIvioR4KJWMnzjjZGUWOoQxzv.jpg","y":2026,"m":100,"h":95,"r":6.2,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Ver Maddie's Secret (2026) online en español. Película de Comedia y Drama. 100 minutos."]},
    {"id":"mp-33365126","ext":1,"kind":"m","tt":"tt33365126","t":["Carolina Caroline","Carolina Caroline"],"poster":"upneZFvNRp7F8LXFWVzn2QVYMzd.jpg","backdrop":"vmh1swoyktHGM0Lcl7wwYSDeF3b.jpg","y":2026,"m":107,"h":86,"r":6.6,"audio":["latino","subtitulado","castellano"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Una joven se une a un encantador estafador a la fuga, dejando un rastro de crimen y pasión mientras recorren el sudeste en busca de su distanciada mad"]},
    {"id":"mp-36413910","ext":1,"kind":"m","tt":"tt36413910","t":["The Mosquito Bowl","The Mosquito Bowl"],"poster":"5MJut3ltm3GphR3PyloDbuXoptr.jpg","backdrop":"k2djfMwL3LhpvZMfPN7IFX4DG5N.jpg","y":2026,"m":128,"h":264,"r":6.6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Ver The Mosquito Bowl (2026) online en español. Película de Bélica y Drama. 128 minutos."]},
    {"id":"mp-41593493","ext":1,"kind":"m","tt":"tt41593493","t":["Avedon","Avedon"],"poster":"ziyEHM0P1TgvhVXIqqguoMAD0TJ.jpg","backdrop":"8mdZuwDtyhidCrb7ffsfl0FLeoN.jpg","y":2026,"m":104,"h":95,"r":7.5,"audio":["subtitulado","latino","castellano"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Ver Avedon (2026) online en español. Película de Documental. 104 minutos."]},
    {"id":"mp-34385184","ext":1,"kind":"m","tt":"tt34385184","t":["Misty Green","Verde Brumoso"],"poster":"173w6q4DWeOui4tisWZ6KdpuvkU.jpg","backdrop":"vb8ynrTs7xp7gaEIplf0zcjJZeh.jpg","y":2026,"m":103,"h":153,"r":5.8,"audio":["latino","subtitulado","castellano"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Años después de su gran éxito en Hollywood, una actriz talentosa cuya carrera se ha estancado lucha por su segundo acto."]},
    {"id":"mp-37020296","ext":1,"kind":"m","tt":"tt37020296","t":["Gentle Monster","Un monstruo amable"],"poster":"rv3PprTMvEf317skaiTeEYAfJcr.jpg","backdrop":"bJsIZ6ruMzhs5z1MssENrRpb6uq.jpg","y":2026,"m":114,"h":56,"r":6.5,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Lucy y Philip son felices: acaban de mudarse con su hijo a una casa de campo cerca de Múnich. Una mañana, su vida da un vuelco cuando la policía se pr"]},
    {"id":"mp-32393988","ext":1,"kind":"m","tt":"tt32393988","t":["Insidious: Out of the Further","Insidious: Fuera del más allá"],"poster":"uIMddTcnM9P6PrJiDjsXIeYp902.jpg","backdrop":"p40lmrdI4blcAPZQMTPaiy5v5Ym.jpg","y":2026,"m":106,"h":222,"r":6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","La saga de terror vuelve a sus raíces sobrenaturales. Una nueva protagonista se enfrenta a misteriosas apariciones que van mucho más allá de los fenóm"]},
    {"id":"mp-23148884","ext":1,"kind":"m","tt":"tt23148884","t":["Funny Money: The Dane Cook Story","Funny Money: The Dane Cook Story"],"poster":"5oKnnzzoOJk8v1wR4Qal8iRgllg.jpg","backdrop":"uK74mGQvWIWE08jxOvSCb64RAj6.jpg","y":2026,"m":118,"h":35,"r":7.4,"audio":["subtitulado","latino"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Ver Funny Money: The Dane Cook Story (2026) online en español. Película de Documental. 118 minutos."]},
    {"id":"mp-36834010","ext":1,"kind":"m","tt":"tt36834010","t":["Gail Daughtry and the Celebrity Sex Pass","Gail Daughtry y el vale por un rollo VIP"],"poster":"9izcOArtiNWM3Uywt0rz1kX55U0.jpg","backdrop":"bXbGmoSlfLRi7IIlmxMpqy89tsL.jpg","y":2026,"m":94,"h":292,"r":5.9,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Gail Daughtry, una peluquera de un pequeño pueblo, está prometida con Tom, su novio de toda la vida. Su vida da un vuelco cuando él conoce y acaba aco"]},
    {"id":"mp-32141377","ext":1,"kind":"m","tt":"tt32141377","t":["28 Years Later: The Bone Temple","28 años después: El templo de los huesos"],"poster":"2DTPapravB7kVBWjm6RsqEWyNqn.jpg","backdrop":"hHDNOlATHhre4eZ7aYz5cdyJLik.jpg","y":2026,"m":109,"h":175,"r":7.2,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","El Dr. Kelson (Ralph Fiennes) se ve envuelto en una nueva y sorprendente relación, cuyas consecuencias podrían cambiar el mundo tal y como se conoce."]},
    {"id":"mp-31049299","ext":1,"kind":"m","tt":"tt31049299","t":["Animals","Animales"],"poster":"hhycOr6ji35RMGHnstHN4UKAvR4.jpg","backdrop":"tzoarEu7TsG959upiELyYPm5kO9.jpg","y":2026,"m":109,"h":214,"r":5.7,"audio":["latino","subtitulado","castellano"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","El secuestro de su hijo obliga a un candidato a la alcaldía de Los Ángeles y a su mujer a reunir el dinero del rescate y a tomar decisiones que podría"]},
    {"id":"mp-32268992","ext":1,"kind":"m","tt":"tt32268992","t":["Sacrifice","Sacrificio"],"poster":"yTBEtVlCGxZc61JLv82tWNTgewi.jpg","backdrop":"uBRVzvMlNlKsegUCDXIwP7W6Ygb.jpg","y":2026,"m":103,"h":8,"r":5,"audio":["latino","subtitulado","castellano"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Durante una gala benéfica repleta de estrellas —entre ellas celebridades, multimillonarios y discursos vacíos—, una estrella de cine inmersa en una cr"]},
    {"id":"mp-33100314","ext":1,"kind":"m","tt":"tt33100314","t":["Remarkably Bright Creatures","Criaturas luminosas"],"poster":"aNixJoh0U4kN85YM6vPyVZL6ALF.jpg","backdrop":"bVGHSe47W6oCQL1Q88pvRAet51A.jpg","y":2026,"m":114,"h":312,"r":7.6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","En este drama, basado en el bestseller homónimo, una viuda forja un vínculo con un pulpo muy listo y un joven a la deriva mientras trabaja de noche en"]},
    {"id":"mp-38515310","ext":1,"kind":"m","tt":"tt38515310","t":["A Dog's Perfect Christmas","La razón de estar contigo: Una Navidad perfecta"],"poster":"eixA3LDfxqMKpz2L8uIM1kTIJ8g.jpg","backdrop":"hhQT0TySg3LXCE8BEPpfPJ5zJA2.jpg","y":2026,"m":102,"h":233,"r":6.4,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Una urgencia médica separa a la familia Goss y Winstead, su fiel perro, hará todo lo posible por reunirlos de nuevo antes de Nochebuena."]},
    {"id":"mp-34459219","ext":1,"kind":"m","tt":"tt34459219","t":["The Breadwinner","Cambio de roles"],"poster":"lb9Uiume49hANO73P0CUU17pIfx.jpg","backdrop":"dgqBcgTzaUiSLvKJPDF9AbdFEMO.jpg","y":2026,"m":100,"h":334,"r":5.6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Una supermamá consigue un lucrativo contrato laboral y cambia los papeles con su marido, que es el sostén de la familia. Él lucha por adaptarse como p"]},
    {"id":"mp-44822485","ext":1,"kind":"m","tt":"tt44822485","t":["Norm: The Tale of Norm Macdonald","Norm: The Tale of Norm Macdonald"],"poster":"sQw3m4hl1xyoT9zr7shnNCHDKI3.jpg","backdrop":"hE90kqyiFm9apunHLQirvdO7KyR.jpg","y":2026,"m":127,"h":124,"r":7.8,"audio":["subtitulado","latino","castellano"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Ver Norm: The Tale of Norm Macdonald (2026) online en español. Película de Documental. 127 minutos."]},
    {"id":"mp-14173636","ext":1,"kind":"m","tt":"tt14173636","t":["The Invite","La invitación"],"poster":"21JnfyCARiRkms9AZHtTXiZKbIj.jpg","backdrop":"lEwqBGNR65KZv6Ej5ufcmhZu2y2.jpg","y":2026,"m":107,"h":178,"r":7.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2026 movie in the app.","Una pareja invita a los vecinos a su casa, lo que desencadena una velada llena de giros inesperados, revelando emociones profundamente reprimidas y un"]},
    {"id":"mp-32268691","ext":1,"kind":"m","tt":"tt32268691","t":["Onslaught","Aniquilación"],"poster":"tRVR2QNr7ua6xEL226N0zRVeDI.jpg","backdrop":"pmPXXniQlb4EdYY0gVZO90rf54F.jpg","y":2026,"m":92,"h":4,"r":5.4,"audio":["latino","subtitulado","castellano"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2026 movie in the app.","Una francotiradora del ejército utiliza sus habilidades para proteger a su hija de un escuadrón de máquinas asesinas que escapó de una base militar se"]},
    {"id":"mp-32588798","ext":1,"kind":"m","tt":"tt32588798","t":["Practical Magic 2","Prácticamente magia 2"],"poster":"xCXznyg1BOAKISMuduRJLtcAgCR.jpg","backdrop":"oIglj0Jy9duG4LnrRUpH8n001Pk.jpg","y":2026,"m":130,"h":227,"r":5.9,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2026 movie in the app.","Las hermanas Owens deben enfrentarse a la oscura maldición que amenaza con desintegrar a su familia de una vez por todas."]},
    {"id":"mp-27165187","ext":1,"kind":"m","tt":"tt27165187","t":["The End of Oak Street","El final de Oak Street"],"poster":"g9DUGw8ufetrwhCIrwq3h1NlpWO.jpg","backdrop":"b9q9VmbXDvJmTziRqkwdEmFdwhr.jpg","y":2026,"m":100,"h":304,"r":6.1,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2026 movie in the app.","Después de que un misterioso fenómeno cósmico arranque Oak Street de su entorno suburbano y transporte a sus habitantes a un lugar desconocido, la fam"]},
    {"id":"mp-33071426","ext":1,"kind":"m","tt":"tt33071426","t":["The Drama","El drama"],"poster":"oEdNEIO7641g6ZXJEe6zhQC4Jsj.jpg","backdrop":"1oKLEA9JOhvaBwLpqjROisvWMy7.jpg","y":2026,"m":105,"h":113,"r":7.1,"audio":["latino","subtitulado","castellano"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2026 movie in the app.","Una pareja, en los días previos a su boda, se enfrenta a una crisis cuando unas inesperadas revelaciones desbaratan lo que uno de ellos creía saber so"]},
    {"id":"mp-33095251","ext":1,"kind":"m","tt":"tt33095251","t":["Tony","Tony"],"poster":"iP0QEfCuvPvfDmvQPrJN52jgtAG.jpg","backdrop":"vR9dfiU7kipJJmeXrPEMOURK0lq.jpg","y":2026,"m":107,"h":325,"r":7.2,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2026 movie in the app.","Biopic del célebre chef Anthony Bourdain durante un verano en sus primeros años en la cocina mucho antes de la fama."]},
    {"id":"mp-32332915","ext":1,"kind":"m","tt":"tt32332915","t":["I Want Your Sex","Quiero tu sexo"],"poster":"aMFx35t0T61S1ILDZrycPFRu95u.jpg","backdrop":"hJDq4JjXor9VLeoOHINJ3Jqxqhp.jpg","y":2026,"m":90,"h":85,"r":5.8,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2026 movie in the app.","Cuando el joven e ingenuo Elliot consigue un emocionante trabajo para Erika Tracy, una reconocida artista, ícono y provocadora, sus fantasías se hacen"]},
    {"id":"mp-32333324","ext":1,"kind":"m","tt":"tt32333324","t":["Batman: Knightfall Part 1: Knightfall","Batman: El ocaso del Caballero Oscuro - Primera parte"],"poster":"fXvnylD29aoKx4ai3wBlHRXMSVp.jpg","backdrop":"caBIySpwuFi2i7ynvHIlnxJLOdN.jpg","y":2026,"m":79,"h":20,"r":7.7,"audio":["subtitulado","latino","castellano"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2026 movie in the app.","Cuando el misterioso gigante conocido únicamente como Bane libera a toda la galería de villanos de Batman del Manicomio de Arkham, el Cruzado Encapuch"]},
    {"id":"mp-31195136","ext":1,"kind":"m","tt":"tt31195136","t":["Normal","Normal"],"poster":"vEv0XaKUajU6Z8LiMLmgTDGmNBM.jpg","backdrop":"1YU6Hy3x7fUh7dfOzSfjifTp20g.jpg","y":2026,"m":91,"h":176,"r":6.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2026 movie in the app.","Ulysses es un sheriff sustituto que llega al tranquilo y apartado pueblo de Normal, Minnesota, huyendo de un pasado turbulento. Sin embargo, cuando el"]},
    {"id":"mp-8814476","ext":1,"kind":"m","tt":"tt8814476","t":["Supergirl","Supergirl"],"poster":"xhei2GX9L2H1eQlrHeFw44VNLd1.jpg","backdrop":"heZQmyNvkH236ha2M3JckdUQQqb.jpg","y":2026,"m":108,"h":77,"r":5.8,"audio":["latino","subtitulado","castellano"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2026 movie in the app.","Kara Zor-El es una heroína errabunda que decide aliarse a regañadientes con un compañero improbable para comenzar un viaje épico e interestelar de ven"]},
    {"id":"mp-32897959","ext":1,"kind":"m","tt":"tt32897959","t":["“Wuthering Heights”","“Cumbres Borrascosas”"],"poster":"kCb3QJNLi0alrk7i5aCphkkuoFl.jpg","backdrop":"xEc9tzMd1DETn0Zqv2psfBGO2pa.jpg","y":2026,"m":136,"h":169,"r":6.1,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["mxx","amp"],"eps":null,"d":["Full 2026 movie in the app.","Una apasionada y tumultuosa historia de amor con los páramos de Yorkshire como telón de fondo, que explora la intensa y destructiva relación entre Hea"]},
    {"id":"mp-27200708","ext":1,"kind":"m","tt":"tt27200708","t":["Mother Mary","Mother Mary"],"poster":"d4CWItPJIjdnnRsao1DPBO3u5AD.jpg","backdrop":"9eynUDRhChIsgSYLK82aC4zIQ2M.jpg","y":2026,"m":112,"h":293,"r":5.4,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2026 movie in the app.","La intensa relación entre la cantante de pop Mary y Sam, una antigua amiga suya, diseñadora de moda, que se vuelven a reunir tras la necesidad de la p"]},
    {"id":"mp-32273171","ext":1,"kind":"m","tt":"tt32273171","t":["The Death of Robin Hood","La muerte de Robin Hood"],"poster":"pC2hVl4J522GcMVc5OghRHSs0tq.jpg","backdrop":"lh3BDkmWJh998n4fQcHYcVi7dpm.jpg","y":2026,"m":123,"h":23,"r":6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2026 movie in the app.","Robin Hood intenta lidiar con sus demonios tras una larga vida de crímenes y asesinatos. Cuando en una sangrienta batalla resulta herido de gravedad,"]},
    {"id":"mp-33296751","ext":1,"kind":"m","tt":"tt33296751","t":["Tuner","Un talento único"],"poster":"3B6mx5mhAPYvCHhyxYC83BlWGd0.jpg","backdrop":"y04gpYp8rJoUud6vf8okqHIdP4V.jpg","y":2026,"m":109,"h":303,"r":7.2,"audio":["latino"],"in":["movie"],"plats":["ppp"],"eps":null,"d":["Full 2026 movie in the app.","Las meticulosas habilidades de un talentoso afinador de pianos le llevan a descubrir una inesperada aptitud para abrir cajas fuertes, lo que pone su v"]},
    {"id":"mp-34379051","ext":1,"kind":"m","tt":"tt34379051","t":["By Any Means","Por todos los medios"],"poster":"cXkTZ1Lr24ur2KGpzLUQCKZb1kF.jpg","backdrop":"nw9Q3idNO8EsTPnvr8vBJTpkWGA.jpg","y":2026,"m":107,"h":59,"r":6.5,"audio":["latino","subtitulado","castellano"],"in":["movie"],"plats":["ppp"],"eps":null,"d":["Full 2026 movie in the app.","En el Mississippi de 1966, un joven agente negro del FBI es enviado a investigar una oleada de brutales asesinatos de líderes de los derechos civiles."]},
    {"id":"mp-30850718","ext":1,"kind":"m","tt":"tt30850718","t":["April X","April X"],"poster":"fuAfAm7XfCNOrVFEJVhIroLWeGP.jpg","backdrop":"e5HtlJjrEJDoRZOkM6UDXbSokH6.jpg","y":2026,"m":100,"h":59,"r":4.6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2026 movie in the app.","En un futuro cercano fracturado, los hermanos gemelos Bax y April se ven separados por fuerzas que ninguno de los dos comprende del todo. Observamos a"]},
    {"id":"mp-4357198","ext":1,"kind":"m","tt":"tt4357198","t":["How to Make a Killing","Jugada maestra"],"poster":"wpAt80FtHAQySEC8SwsDGhFp8MF.jpg","backdrop":"bkUa5ZDqjQPx6rkxs0hM87vaWVa.jpg","y":2026,"m":105,"h":316,"r":6.4,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2026 movie in the app.","Becket, un potencial heredero de una fortuna millonaria, solo tiene un pequeño problema: que es el octavo en la línea de sucesión. Lo cual, por supues"]},
    {"id":"mp-1756855","ext":1,"kind":"m","tt":"tt1756855","t":["Coyote vs. Acme","Coyote vs. Acme"],"poster":"e4P8CIoffzsyjTm9e6U87Mng2CU.jpg","backdrop":"rueyXwlewVPAP5NkqCUJx4RjhqB.jpg","y":2026,"m":103,"h":46,"r":7.2,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["ppp"],"eps":null,"d":["Full 2026 movie in the app.","Después de que todos los productos fabricados por ACME Corporation le salgan mal a Wile E. Coyote, en su persecución del Correcaminos, contrata a un a"]},
    {"id":"mp-17490712","ext":1,"kind":"m","tt":"tt17490712","t":["Mortal Kombat II","Mortal Kombat II"],"poster":"niXSl8jLAZu9fL1ywfNyLGCRXLh.jpg","backdrop":"4EAAwpylq313qrDqpCxulUrXBNF.jpg","y":2026,"m":116,"h":238,"r":6.2,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2026 movie in the app.","Los campeones favoritos de los fans, ahora acompañados por el propio Johnny Cage, se enfrentan cara a cara en la definitiva y sangrienta batalla a mue"]},
    {"id":"mp-33978029","ext":1,"kind":"m","tt":"tt33978029","t":["Ready or Not: Here I Come","Noche de bodas 2"],"poster":"nDXKMOLJuBUKhYmHAY9qJdikuAq.jpg","backdrop":"lE9CIX0NqKppnwopQdnabID6hZ1.jpg","y":2026,"m":108,"h":248,"r":6.5,"audio":["latino","subtitulado","castellano"],"in":["movie"],"plats":["dnp"],"eps":null,"d":["Full 2026 movie in the app.","Momentos después de sobrevivir a un ataque de la familia Le Domas, Grace descubre que ha alcanzado el siguiente nivel del juego, y esta vez acompañada"]},
    {"id":"mp-36150957","ext":1,"kind":"m","tt":"tt36150957","t":["Oasis: Don't Look Back in Anger","Oasis: Don't Look Back in Anger"],"poster":"yFRtW9h82WoHJ7G0HqU0g6vDzB6.jpg","backdrop":"7Ud7QIJo21odjCaev6V4md9sK16.jpg","y":2026,"m":123,"h":333,"r":7.9,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["dnp"],"eps":null,"d":["Full 2026 movie in the app.","Narra la gira de reunión de Liam y Noel Gallagher, \"Oasis Live ‘25\", uno de los regresos al rock más esperados. La película relata el acontecimiento m"]},
    {"id":"mp-39316472","ext":1,"kind":"m","tt":"tt39316472","t":["Jackass: Best and Last","Jackass: Lo mejor para el final"],"poster":"15Hs6RG2V4zOEJKi8zRazYqQ5PQ.jpg","backdrop":"dUbP1HNdI0aCq1zgRJw28PWSqmk.jpg","y":2026,"m":104,"h":272,"r":6.1,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["ppp"],"eps":null,"d":["Full 2026 movie in the app.","Johnny Knoxville, Steve-O y el elenco clásico —junto a los integrantes más jóvenes— se reúnen por última vez en un formato que combina nuevas bromas y"]},
    {"id":"mp-18259538","ext":1,"kind":"m","tt":"tt18259538","t":["Avatar Aang: The Last Airbender","Avatar Aang: El último maestro del aire"],"poster":"e2VzQmZufeY3BPH0zWtIyr07Z7w.jpg","backdrop":"ezbrL1dMymKQZw7mDEWa2ZTzN7d.jpg","y":2026,"m":99,"h":38,"r":7.6,"audio":["latino","subtitulado","castellano"],"in":["movie"],"plats":["ppp"],"eps":null,"d":["Full 2026 movie in the app.","Cuando el Avatar Aang, el último maestro del aire del mundo, descubre un poder ancestral que podría salvar a su cultura de la extinción, él y sus amig"]},
    {"id":"mp-32261958","ext":1,"kind":"m","tt":"tt32261958","t":["Verity","Verity. La sombra de un engaño"],"poster":"5j1YUuamobLACkzlkzvWfNuzFNg.jpg","backdrop":"cKetrF2dAnQ0AMV5i4BMOs41I5P.jpg","y":2026,"m":117,"h":153,"r":6,"audio":["castellano","latino","subtitulado"],"in":["movie"],"plats":["amp"],"eps":null,"d":["Full 2026 movie in the app.","Lowen Ashleigh es contratada como escritora fantasma por Jeremy Crawford para escribir las novelas de su esposa Verity, autora de bestsellers, impedid"]},
    {"id":"mp-6743524","ext":1,"kind":"m","tt":"tt6743524","t":["Camp Rock 3","Camp Rock 3"],"poster":"lUGn8nzz0wU0zoApaex8WmwaCpT.jpg","backdrop":"vJb3fniB8E0JnSMr1tDyIsb6gPi.jpg","y":2026,"m":93,"h":100,"r":5.1,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["dnp"],"eps":null,"d":["Full 2026 movie in the app.","Los Connect 3 buscan un nuevo artista para abrir sus conciertos. La competencia por el puesto desata rivalidades y romances, ya que todos luchan por d"]},
    {"id":"mp-32357218","ext":1,"kind":"m","tt":"tt32357218","t":["Shelter","Shelter: El Protector"],"poster":"buPFnHZ3xQy6vZEHxbHgL1Pc6CR.jpg","backdrop":"nHxWyy18SvAZ8jJeemtS8k1UNjM.jpg","y":2026,"m":107,"h":358,"r":6.2,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["amp"],"eps":null,"d":["Full 2026 movie in the app.","En una remota isla, un hombre que vive en el exilio rescata a una niña de una peligrosa tempestad, lo que desencadena una serie de eventos que los pon"]},
    {"id":"mp-32565993","ext":1,"kind":"m","tt":"tt32565993","t":["The Sheep Detectives","Las ovejas detectives"],"poster":"3RpiAGjwlV517P3L378QzEVFBP4.jpg","backdrop":"g6uEVedSBXsZ3QuXKP4WDCeSsOy.jpg","y":2026,"m":109,"h":9,"r":7.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["amp"],"eps":null,"d":["Full 2026 movie in the app.","Cada noche, un pastor lee en voz alta un asesinato misterioso, fingiendo que sus ovejas pueden entenderlo. Cuando lo encuentran muerto, las ovejas se"]},
    {"id":"mp-34494076","ext":1,"kind":"m","tt":"tt34494076","t":["Hungry","Hungry"],"poster":"t4X5HtZBtwNzbg9K5prABkC0nDJ.jpg","backdrop":"rH0quYUAU9E0nKU299AXqPRRAko.jpg","y":2026,"m":93,"h":244,"r":4.9,"audio":["latino","subtitulado","castellano"],"in":["movie"],"plats":["amp"],"eps":null,"d":["Full 2026 movie in the app.","Un grupo de turistas deben luchar por sus vidas contra un hipopótamo desbocado, que anda suelto tras perderse en los pantanos de Luisiana."]},
    {"id":"mp-19499670","ext":1,"kind":"m","tt":"tt19499670","t":["Merry Christmas Aubrey Flint","Merry Christmas Aubrey Flint"],"poster":"taVz0AaGDTKIZ8GWYvbsLW5ueWW.jpg","backdrop":"y1qwFKNJhdlsknjpTI3Eob8yLvd.jpg","y":2026,"m":98,"h":102,"r":6.8,"audio":["latino","subtitulado","castellano"],"in":["movie"],"plats":["amp"],"eps":null,"d":["Full 2026 movie in the app.","Ver Merry Christmas Aubrey Flint (2026) online en español. Película de Comedia. 98 minutos."]},
    {"id":"mp-6262770","ext":1,"kind":"m","tt":"tt6262770","t":["Tenzing","Tenzing"],"poster":"wqLaFFN8Qd88Y5QpfvKu82Kw5iD.jpg","backdrop":"ePeud7VHoAIMtK4mHEZQkoAeFt.jpg","y":2026,"m":126,"h":309,"r":7.4,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["atp"],"eps":null,"d":["Full 2026 movie in the app.","Un hombre se embarca en una arriesgada expedición para, contra todo pronóstico, intentar cumplir el sueño de ser el primero en alcanzar la cima del Ev"]},
    {"id":"mp-28014327","ext":1,"kind":"m","tt":"tt28014327","t":["Mayday","Mayday"],"poster":"i3bkXZa5Ut1uuhKa0f0GmtXdLD3.jpg","backdrop":"g7Ccid5kuD7A8hXWlsQiNfwOxaD.jpg","y":2026,"m":111,"h":294,"r":6.8,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["atp"],"eps":null,"d":["Full 2026 movie in the app.","Cuando un piloto de la Marina estadounidense en misión ultrasecreta durante la Guerra Fría queda atrapado tras las líneas enemigas, su única oportunid"]},
    {"id":"mp-33402927","ext":1,"kind":"m","tt":"tt33402927","t":["Vicentina Pede Desculpas","Las disculpas de Vicentina"],"poster":"vdjmlH6UXpMffEBa4qRQq8Xj0Lo.jpg","backdrop":"tTevcc0y0EQLeEyg4aMsrGyy7NO.jpg","y":2026,"m":148,"h":267,"r":6.5,"audio":["latino","subtitulado","castellano"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Vicentina lucha por sobrellevar la muerte de su hijo Wesley tras un trágico accidente de autobús que él mismo conducía. A medida que avanza la investi"]},
    {"id":"mp-23724682","ext":1,"kind":"m","tt":"tt23724682","t":["Outcome","Outcome"],"poster":"9uriReigJBf5zVBNaHj5C9kDDTe.jpg","backdrop":"avwIERZtWiWa34qShf5biDzAVaF.jpg","y":2026,"m":84,"h":211,"r":4.5,"audio":["castellano","subtitulado","latino"],"in":["movie"],"plats":["atp"],"eps":null,"d":["Full 2026 movie in the app.","Reef Hawk, emblema de Hollywood desde los seis años, está en crisis. Ante un chantaje relacionado con un misterioso vídeo, Reef decide emprender una g"]},
    {"id":"mp-38420997","ext":1,"kind":"m","tt":"tt38420997","t":["The Gospel of Christmas","Góspel de Navidad"],"poster":"k5OOd5sMEqPlKKhgFnkj1jBhNTf.jpg","backdrop":"v6HTcvMFbscM0Uz5ab3hoeGWYaY.jpg","y":2026,"m":103,"h":189,"r":5.5,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Un joven pastor, que intenta estar a la altura del legado de su padre, traslada a su esposa e hijos de Georgia a Nueva York para salvar una iglesia mo"]},
    {"id":"mp-36352591","ext":1,"kind":"m","tt":"tt36352591","t":["You, Me & Tuscany","Tu, yo y la Toscana"],"poster":"f0Gip8ZwWySoVXuv7icSdP5B8U3.jpg","backdrop":"2TWIlmhE06ghspeQLEX1VmnEBiE.jpg","y":2026,"m":105,"h":331,"r":5.9,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Anna es una joven que ha abandonado sus sueños de convertirse en chef y ahora se encuentra a la deriva. Cuando pierde de un plumazo su trabajo de cuid"]},
    {"id":"mp-37042061","ext":1,"kind":"m","tt":"tt37042061","t":["Marcha das Onças","El viaje del jaguar"],"poster":"xm2uT07hbJ0O0Gux2la3Ghj6tZs.jpg","backdrop":"hP2fwUHdm7AP64GU5lkn5BYsBsz.jpg","y":2026,"m":75,"h":260,"r":7.2,"audio":["subtitulado","latino","castellano"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2026 movie in the app.","Un grupo de jaguares del Pantanal debe proteger su territorio y su linaje frente a las amenazas de la naturaleza y del ser humano."]},
    {"id":"m25-20969586","ext":1,"kind":"m","tt":"tt20969586","t":["Thunderbolts*","Thunderbolts*"],"poster":"yDWU8YyFkPnlVY627QXPvct8bz9.jpg","backdrop":"rthMuZfFv4fqEU4JVbgSW9wQ8rs.jpg","y":2025,"m":127,"h":153,"r":7.1,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["dnp"],"eps":null,"d":["Full 2025 movie in the app.","Un grupo de supervillanos poco convencional es reclutado para hacer misiones para el gobierno: Yelena Belova, Bucky Barnes, Red Guardian, Ghost, Taskm"]},
    {"id":"m25-10676052","ext":1,"kind":"m","tt":"tt10676052","t":["The Fantastic 4: First Steps","Los Cuatro Fantásticos: Primeros pasos"],"poster":"ckfiXWGEMWrUP53cc6QyHijLlhl.jpg","backdrop":"s94NjfKkcSczZ1FembwmQZwsuwY.jpg","y":2025,"m":115,"h":195,"r":6.8,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["dnp"],"eps":null,"d":["Full 2025 movie in the app.","Con un mundo retrofuturista inspirado en los años 60 como telón de fondo, la Primera Familia de Marvel deberá hacer frente a su mayor desafío hasta la"]},
    {"id":"m25-1757678","ext":1,"kind":"m","tt":"tt1757678","t":["Avatar: Fire and Ash","Avatar: Fuego y ceniza"],"poster":"coJkkPBDeBsYecxoqMnZm8TKlBL.jpg","backdrop":"u8DU5fkLoM5tTRukzPC31oGPxaQ.jpg","y":2025,"m":198,"h":11,"r":7.1,"audio":["latino","subtitulado"],"in":["movie"],"plats":["dnp"],"eps":null,"d":["Full 2025 movie in the app.","Jake Sully y Neytiri enfrentan una nueva amenaza en Pandora: los Ash People, una tribu Na'vi violenta y sedienta de poder, liderada por la implacable"]},
    {"id":"m25-5950044","ext":1,"kind":"m","tt":"tt5950044","t":["Superman","Superman"],"poster":"fvUJb08yatV2b3NUSwuYdQKYoFd.jpg","backdrop":"eGX66zonvc4bXg3rM08RUxdYSDx.jpg","y":2025,"m":130,"h":117,"r":7,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","En un mundo que ha perdido la fe en la bondad, Superman lucha por reconciliar su herencia kryptoniana con los valores humanos que moldearon su carácte"]},
    {"id":"m25-9603208","ext":1,"kind":"m","tt":"tt9603208","t":["Mission: Impossible - The Final Reckoning","Misión: Imposible - Sentencia final"],"poster":"mKK7cVNg4mQmKl0Qry9fvr5AqP7.jpg","backdrop":"xPNDRM50a58uvv1il2GVZrtWjkZ.jpg","y":2025,"m":169,"h":238,"r":7.1,"audio":["latino","subtitulado"],"in":["movie"],"plats":["ppp"],"eps":null,"d":["Full 2025 movie in the app.","El agente Ethan Hunt continúa su misión de impedir que Gabriel controle el tecnológicamente omnipotente programa de IA conocido como La Entidad."]},
    {"id":"m25-30144839","ext":1,"kind":"m","tt":"tt30144839","t":["One Battle After Another","Una batalla tras otra"],"poster":"iZ1499F6hYxDxiqioy8oSUaxipG.jpg","backdrop":"hiazLNa1UXuX35OTnMQRKOx3eTk.jpg","y":2025,"m":162,"h":110,"r":7.6,"audio":["latino","castellano"],"in":["movie"],"plats":["mxx","amp"],"eps":null,"d":["Full 2025 movie in the app.","Un ex revolucionario, tras años apartado de la lucha, se ve obligado a volver a la acción para enfrentar a viejos enemigos en un ambiente cargado de t"]},
    {"id":"m25-31193180","ext":1,"kind":"m","tt":"tt31193180","t":["Sinners","Los pecadores"],"poster":"jIVa5m9s7bKYdI0KH8wFw1qLxHl.jpg","backdrop":"nAxGnGHOsfzufThz20zgmRwKur3.jpg","y":2025,"m":138,"h":344,"r":7.5,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Tratando de dejar atrás sus problemáticas vidas, dos hermanos gemelos regresan a su pueblo natal para empezar de nuevo, solo para descubrir que un mal"]},
    {"id":"m25-32820897","ext":1,"kind":"m","tt":"tt32820897","t":["Guardianes de la noche: Kimetsu no Yaiba La fortaleza infinita","Guardianes de la noche: Kimetsu no Yaiba La fortaleza infinita"],"poster":"lYnhd124Fi3vVYlh6qmItxpGZXd.jpg","backdrop":"1RgPyOhN4DRs225BGTlHJqCudII.jpg","y":2025,"m":155,"h":27,"r":8.3,"audio":["latino","castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","El Cuerpo de Cazadores de Demonios se enfrenta a los Doce Kizuki restantes antes de enfrentarse a Muzan en el Castillo del Infinito para derrotarlo de"]},
    {"id":"m25-30472557","ext":1,"kind":"m","tt":"tt30472557","t":["Chainsaw Man - La película: El arco de Reze","Chainsaw Man - La película: El arco de Reze"],"poster":"fJdnp5OO2wh07tdy6noACNyaqMJ.jpg","backdrop":"gqTz24ZRsCP6AKjARmEivY7m0cK.jpg","y":2025,"m":100,"h":81,"r":8.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Denji trabajaba como cazador de demonios para la yakuza, tratando de saldar la deuda que había heredado de sus padres, pero la yakuza lo traicionó y l"]},
    {"id":"m25-14205554","ext":1,"kind":"m","tt":"tt14205554","t":["KPop Demon Hunters","Las guerreras k-pop"],"poster":"6EQMqEmdG5HoGe2zT1WwWUMvVhv.jpg","backdrop":"w3Bi0wygeFQctn6AqFTwhGNXRwL.jpg","y":2025,"m":95,"h":44,"r":7.4,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Cuando no están llenando estadios, las superestrellas del K-pop Rumi, Mira y Zoey usan sus poderes secretos para proteger a sus fans de una amenaza so"]},
    {"id":"m25-3566834","ext":1,"kind":"m","tt":"tt3566834","t":["A Minecraft Movie","Una película de Minecraft"],"poster":"rZYYmjgyF5UP1AVsvhzzDOFLCwG.jpg","backdrop":"2Nti3gYAX513wvhp8IiLL6ZDyOm.jpg","y":2025,"m":100,"h":275,"r":5.5,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Cuatro inadaptados se encuentran luchando con problemas ordinarios cuando de repente se ven arrastrados a través de un misterioso portal al Mundo Exte"]},
    {"id":"m25-7181546","ext":1,"kind":"m","tt":"tt7181546","t":["Ballerina","Ballerina"],"poster":"gQCrYmvCK7JCLXjCGTMRF5Lzr5c.jpg","backdrop":"1yktYsxkmUtUFTUnCAUaqG6FEiz.jpg","y":2025,"m":125,"h":32,"r":6.8,"audio":["latino","subtitulado"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2025 movie in the app.","Eve Macarro es una asesina entrenada por la Ruska Roma desde su infancia, la misma organización criminal encargada del adiestramiento de John Wick. En"]},
    {"id":"m25-14364480","ext":1,"kind":"m","tt":"tt14364480","t":["Wake Up Dead Man: A Knives Out Mystery","Puñales por la espalda III. De entre los muertos"],"poster":"uM1rllOZpiiL1CtrzHs1TDGhqar.jpg","backdrop":"fiRDzpcJe7qz3yIR43hdXIE3NHv.jpg","y":2025,"m":145,"h":138,"r":7.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2025 movie in the app.","El detective Benoit Blanc se une a un joven y honesto sacerdote para investigar un crimen totalmente imposible en la iglesia de un pequeño pueblo con"]},
    {"id":"m25-9619824","ext":1,"kind":"m","tt":"tt9619824","t":["Final Destination Bloodlines","Destino final: Lazos de sangre"],"poster":"frNkbclQpexf3aUzZrnixF3t5Hw.jpg","backdrop":"uIpJPDNFoeX0TVml9smPrs9KUVx.jpg","y":2025,"m":110,"h":249,"r":6.7,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Acosada por una violenta pesadilla recurrente, la estudiante universitaria Stefanie se dirige a casa para localizar a la única persona que podría ser"]},
    {"id":"m25-10548174","ext":1,"kind":"m","tt":"tt10548174","t":["28 Years Later","28 años después"],"poster":"rlqdMZRPK8IELWcI5cJXLoA18XW.jpg","backdrop":"6WqqEjiycNvDLjbEClM1zCwIbDD.jpg","y":2025,"m":115,"h":168,"r":6.6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["nfx"],"eps":null,"d":["Full 2025 movie in the app.","Casi 30 años después de que el virus de la rabia asolara Inglaterra el joven Spike y su padre abandonan la seguridad de su fortaleza en una remota isl"]},
    {"id":"m25-22898462","ext":1,"kind":"m","tt":"tt22898462","t":["The Conjuring: Last Rites","Expediente Warren: El último rito"],"poster":"mCzTN28knc7dNFFwBPyQ3MVXzU8.jpg","backdrop":"i8MupUe4xgmYXoRNAQMYvuoexSU.jpg","y":2025,"m":136,"h":149,"r":6.2,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Los investigadores de lo paranormal Ed y Lorraine Warren se enfrentan a un último caso aterrador en el que están implicadas entidades misteriosas a la"]},
    {"id":"m25-33014583","ext":1,"kind":"m","tt":"tt33014583","t":["Dhurandhar","Patriotismo"],"poster":"kOLkpkS2T4HAdA6J7uq4eipNTup.jpg","backdrop":"snYOXem8pUGOffnLbbGq4aB1pg4.jpg","y":2025,"m":214,"h":105,"r":8.2,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","A principios de los 2000, un operativo encubierto se infiltra en el submundo de Karachi para desmantelar una violenta red criminal."]},
    {"id":"m25-6208148","ext":1,"kind":"m","tt":"tt6208148","t":["Snow White","Blancanieves"],"poster":"sm91FNDF6OOKU4hT9BDW6EMoyDB.jpg","backdrop":"tyfO9jHgkhypUFizRVYD0bytPjP.jpg","y":2025,"m":99,"h":149,"r":2.2,"audio":["latino","castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Tras la desaparición del benévolo Rey, la Reina Malvada dominó la otrora bella tierra con una vena cruel. La princesa Blancanieves huye del castillo c"]},
    {"id":"m25-26584495","ext":1,"kind":"m","tt":"tt26584495","t":["Companion","La acompañante"],"poster":"nyloao2GWttUvS7KVcEM2eSDwUn.jpg","backdrop":"sc1abgWNXc29wSBaerrjGBih06l.jpg","y":2025,"m":97,"h":31,"r":6.9,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","La muerte de un multimillonario desencadena una serie de acontecimientos para Iris y sus amigos durante un viaje de fin de semana a su finca junto al"]},
    {"id":"m25-10374610","ext":1,"kind":"m","tt":"tt10374610","t":["The Long Walk","La larga marcha"],"poster":"vH7WPEgHxy1JLKsjBgSfY7NIf9W.jpg","backdrop":"2dlt9I2ga6hweywz9zsFUz1PVii.jpg","y":2025,"m":108,"h":160,"r":6.6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2025 movie in the app.","En un futuro distópico, cien adolescentes participan en una brutal competición conocida como \"La larga marcha\", donde deben caminar sin descanso: si s"]},
    {"id":"m25-31434030","ext":1,"kind":"m","tt":"tt31434030","t":["Dracula","Drácula"],"poster":"ff7fyDdtXM2wu9jsm9gOMYtpvOl.jpg","backdrop":"be5SIsRGMckO8tU9lrLcIik70Dy.jpg","y":2025,"m":130,"h":306,"r":6.2,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["ppp"],"eps":null,"d":["Full 2025 movie in the app.","Tras una devastadora pérdida, el príncipe Vlad II, conde Drácula (Caleb Landy Jones), renuncia a Dios y es maldecido a la vida eterna, condenado a vag"]},
    {"id":"m25-4627382","ext":1,"kind":"m","tt":"tt4627382","t":["Roofman","Roofman: Un ladrón en el tejado"],"poster":"KPBBH2PeWmaY8FBaEzezwgOnxZ.jpg","backdrop":"E7hhuSZ1U5xymN2Olg2EOr4N4P.jpg","y":2025,"m":126,"h":242,"r":6.9,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["ppp","amp"],"eps":null,"d":["Full 2025 movie in the app.","La historia real de Jeffrey Manchester (Tatum), un criminal que asaltó más de 60 McDonald's entrando por un agujero que hacía en el techo en medio de"]},
    {"id":"m25-24950660","ext":1,"kind":"m","tt":"tt24950660","t":["Eternity","Eternity"],"poster":"eCXvwJccgeeb5S0NfEk4FAqKPxd.jpg","backdrop":"fuacZLpnohQtLD0AhtCErcPVL98.jpg","y":2025,"m":114,"h":290,"r":6.9,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["atp"],"eps":null,"d":["Full 2025 movie in the app.","En un más allá donde las almas tienen una semana para decidir dónde pasarán la eternidad, Joan (Elizabeth Olsen) se enfrenta a la diabólica disyuntiva"]},
    {"id":"m25-33086385","ext":1,"kind":"m","tt":"tt33086385","t":["Сводишь с ума","You Drive Me Crazy"],"poster":"fzGgBtW07PkUlXYMCmWvLyJLyD4.jpg","backdrop":"6QKDBQRFHe6aG7QflvG5NQV1zr3.jpg","y":2025,"m":99,"h":294,"r":6.7,"audio":["latino"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Ver You Drive Me Crazy (2025) online en español. Película de Comedia y Fantasía. 99 minutos."]},
    {"id":"m25-27714581","ext":1,"kind":"m","tt":"tt27714581","t":["Affeksjonsverdi","Valor sentimental"],"poster":"s4a3hpTmws0mNLEn0BNBRiX5q3g.jpg","backdrop":"mDIMSMXFkOXUyQ2lnmeBu6kDUCH.jpg","y":2025,"m":133,"h":53,"r":7.7,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Una exploración íntima y conmovedora de la familia, los recuerdos y el poder reconciliador del arte."]},
    {"id":"m25-30017619","ext":1,"kind":"m","tt":"tt30017619","t":["The Bad Guys 2","Los tipos malos 2"],"poster":"mZmnKDhIS2yNmtfzde5vtdCYzBF.jpg","backdrop":"jvpkBenB6hv19WWYVlaiow8zklq.jpg","y":2025,"m":104,"h":225,"r":7,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Un genial equipo de animales que no respetan la ley, los ahora muy reformados Tipos Malos, se esfuerzan (mucho, muchísimo) en ser buenos, pero se ven"]},
    {"id":"m25-21267296","ext":1,"kind":"m","tt":"tt21267296","t":["Hell of a Summer","Verano infernal"],"poster":"gCEJCaIzrU7FiOrv6fMMMnQ163B.jpg","backdrop":"517uHmTS9Z9nUWBe0gcFaoehNk6.jpg","y":2025,"m":88,"h":23,"r":5.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","El monitor Jason Hochberg, de 24 años, llega al campamento Pineway pensando que su mayor problema es que se siente desconectado de sus compañeros adol"]},
    {"id":"m25-1527793","ext":1,"kind":"m","tt":"tt1527793","t":["No hay otra opción","No hay otra opción"],"poster":"xJtG8d6NAGdA8iL0fZqrHweQBUd.jpg","backdrop":"1eM6Ey1FzpgJigrxRiSYtntSWq7.jpg","y":2025,"m":139,"h":4,"r":7.5,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","La historia sigue a un hombre de mediana edad llamado Man-su que se embarca decidido en una búsqueda de trabajo tras ser despedido inesperadamente de"]},
    {"id":"m25-30274401","ext":1,"kind":"m","tt":"tt30274401","t":["Five Nights at Freddy's 2","Five Nights at Freddy's 2"],"poster":"bYdANgEjbb3L1k1KpprAeZ6a5HN.jpg","backdrop":"laWV5ohHOxYnCkvrJcZf6IDOIDO.jpg","y":2025,"m":104,"h":279,"r":5.1,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Un año después de la pesadilla sobrenatural en Freddy Fazbear's Pizza, las historias sobre lo ocurrido allí se han convertido en una leyenda local ext"]},
    {"id":"m25-32434379","ext":1,"kind":"m","tt":"tt32434379","t":["My Fault: London","Culpa mía: Londres"],"poster":"q0HxfkF9eoa6wSVnzwMhuDSK7ba.jpg","backdrop":"uJK0jjJ8QDOQw5lcNBwu059ht4D.jpg","y":2025,"m":119,"h":83,"r":6.2,"audio":["latino"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Noah, de 18 años, se traslada de Estados Unidos a Londres con su madre, que se ha enamorado recientemente de William, un adinerado hombre de negocios"]},
    {"id":"m25-7068946","ext":1,"kind":"m","tt":"tt7068946","t":["The Accountant²","El contable 2"],"poster":"jcV9YfjBRo6occxqeWtEiyWwMoG.jpg","backdrop":"yBDvgpyynDsbMyK21FoQu1c2wYR.jpg","y":2025,"m":133,"h":340,"r":6.6,"audio":["latino","castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Cuando un viejo conocido es asesinado, Wolff se ve obligado a resolver el caso. Al darse cuenta de que son necesarias medidas más extremas, Wolff recl"]},
    {"id":"m25-6604188","ext":1,"kind":"m","tt":"tt6604188","t":["TRON: Ares","TRON: Ares"],"poster":"dz1PbMrkpVhURKtvv7w2Ib1iZDK.jpg","backdrop":"pUNfHmVqfwRdILhCkU8TdysVOXo.jpg","y":2025,"m":119,"h":153,"r":6.1,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","La historia de Ares, un programa muy sofisticado que se envía desde el mundo digital al mundo real en una misión peligrosa y que va a representar el p"]},
    {"id":"m25-19704542","ext":1,"kind":"m","tt":"tt19704542","t":["Sidelined: The QB and Me","El quarterback y yo"],"poster":"sjGlKaK5jqd23ZOsBqbV2YDiIbP.jpg","backdrop":"wbDkvShcrveXNFsgyujY4kdurVa.jpg","y":2025,"m":99,"h":140,"r":5.7,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Cuando Dallas, una joven y ambiciosa bailarina que sueña con escapar de su pueblo, conoce al quarterback y estrella del equipo, las chispas saltan y l"]},
    {"id":"m25-32376165","ext":1,"kind":"m","tt":"tt32376165","t":["A House of Dynamite","Una casa llena de dinamita"],"poster":"ku4vTAnfTgO5oPPaHqyLtP39LrE.jpg","backdrop":"5SVRVwBfHCIkffiq0MmbdvnHWSz.jpg","y":2025,"m":112,"h":81,"r":6.4,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Cuando un misil de origen no identificado es lanzado desde mitad del océano Pacífico en dirección a Estados Unidos, la Casa Blanca comienza una carrer"]},
    {"id":"m25-33311244","ext":1,"kind":"m","tt":"tt33311244","t":["Culpa nuestra","Culpa nuestra"],"poster":"6kmi6vmp6iOn4KzI7WfnVtAeJhU.jpg","backdrop":"7QirCB1o80NEFpQGlQRZerZbQEp.jpg","y":2025,"m":110,"h":339,"r":5.4,"audio":["castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","La boda de Jenna y Lion propicia el tan deseado reencuentro entre Noah y Nick tiempo después de su ruptura. La incapacidad de Nick para perdonar a Noa"]},
    {"id":"m25-9362736","ext":1,"kind":"m","tt":"tt9362736","t":["Die My Love","Die My Love"],"poster":"8sgIIVQppRC96wHW099xegCrIzw.jpg","backdrop":"dEkFlZzj2cb5F7SShvqkL54E4lr.jpg","y":2025,"m":119,"h":96,"r":6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Intenso drama psicológico y comedia negra que sigue a Grace (Jennifer Lawrence), una joven madre y escritora que comienza a sufrir una profunda depres"]},
    {"id":"m25-32246771","ext":1,"kind":"m","tt":"tt32246771","t":["Bring Her Back","Devuélvemela"],"poster":"7Gh8dMAGNMvyr5YA2H1KgJK3wq3.jpg","backdrop":"2IIKts2A9vnUdM9tTC76B8tDmuZ.jpg","y":2025,"m":104,"h":320,"r":7.1,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Un hermano y su hermana descubren un aterrador ritual en la apartada casa de su nueva madre adoptiva. Lo que parece un hogar seguro pronto se conviert"]},
    {"id":"m25-30253473","ext":1,"kind":"m","tt":"tt30253473","t":["Materialists","Materialistas"],"poster":"u15ytqp6QmHymVVw1xxdodZ5N02.jpg","backdrop":"lqwwGkwJHtz9QgKtz4zeY19YgDg.jpg","y":2025,"m":116,"h":345,"r":6.2,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Lucy es una joven casamentera de Nueva York que se encarga de unir solteros para encontrar la pareja perfecta. Sin embargo, su mundo se desestabiliza"]},
    {"id":"m25-0899043","ext":1,"kind":"m","tt":"tt0899043","t":["The Amateur","Amateur"],"poster":"9WPWF0AmklsKclrXeyKXbQ543ZA.jpg","backdrop":"aD7FXrm2GErTmzrIFBntPyhAqS9.jpg","y":2025,"m":123,"h":3,"r":6.5,"audio":["latino","castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Charlie Heller es un brillante pero introvertido decodificador de la CIA que trabaja en una oficina en el sótano de la sede de Langley. Su vida cambia"]},
    {"id":"m25-1674782","ext":1,"kind":"m","tt":"tt1674782","t":["Karate Kid: Legends","Karate Kid: Legends"],"poster":"bwNAjGUsHt35eqT0Aj8NHU02WPl.jpg","backdrop":"7Q2CmqIVJuDAESPPp76rWIiA0AD.jpg","y":2025,"m":94,"h":275,"r":6.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Tras una tragedia familiar, el prodigio del kung fu Li Fong se ve obligado a abandonar su hogar en Pekín y trasladarse a Nueva York con su madre. Li l"]},
    {"id":"m25-27813235","ext":1,"kind":"m","tt":"tt27813235","t":["The Surfer","The Surfer"],"poster":"q994if41VjAmdKG1GSdblxWtxIG.jpg","backdrop":"iuW4CPRcaTZzTRDr8iLg2KYdKCM.jpg","y":2025,"m":100,"h":139,"r":5.9,"audio":["castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Un hombre regresa a su ciudad natal junto a la playa en Australia muchos años después de haber construido una vida en Estados Unidos y es humillado fr"]},
    {"id":"m25-33244668","ext":1,"kind":"m","tt":"tt33244668","t":["Anaconda","Anaconda"],"poster":"9PBECvTohqOnh9nYr6huoA7UQ4J.jpg","backdrop":"swxhEJsAWms6X1fDZ4HdbvYBSf9.jpg","y":2025,"m":100,"h":234,"r":5.5,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Doug y Griff son muy buenos amigos desde que eran niños y siempre han soñado con hacer un remake de su película favorita de todos los tiempos: el «clá"]},
    {"id":"m25-30840798","ext":1,"kind":"m","tt":"tt30840798","t":["The Phoenician Scheme","La trama fenicia"],"poster":"bsZZAXuQ0qMtxhqRuMtF6edF3Lk.jpg","backdrop":"bajke0ThKJ2V2iHE9DDYOJGdS7a.jpg","y":2025,"m":102,"h":27,"r":6.6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","El magnate Zsa-zsa Korda es un rico empresario europeo que se ve envuelto en una trama de espionaje junto a su hija Liesl, una monja con la que mantie"]},
    {"id":"m25-31434639","ext":1,"kind":"m","tt":"tt31434639","t":["Warfare","Warfare: Tiempo de guerra"],"poster":"fkVpNJugieKeTu7Se8uQRqRag2M.jpg","backdrop":"30jbD8Er4aB7FbfUbyZLORMDnJN.jpg","y":2025,"m":95,"h":321,"r":7.1,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Basada en las experiencias reales del ex marine Ray Mendoza (codirector y coguionista de la película) durante la guerra de Irak. Introduce al espectad"]},
    {"id":"m25-23572848","ext":1,"kind":"m","tt":"tt23572848","t":["The SpongeBob Movie: Search for SquarePants","Bob Esponja: Una aventura pirata"],"poster":"s19EZefg4g1EOWx0zA11tQJjHe2.jpg","backdrop":"pMxO1beNNFYMDM7RcDyKW5Wheuz.jpg","y":2025,"m":88,"h":177,"r":5.7,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Desesperado por ser un gran tipo, Bob Esponja se propone demostrar su valentía al Sr. Krabs siguiendo a The Flying Dutchman, un misterioso pirata fant"]},
    {"id":"m25-32600395","ext":1,"kind":"m","tt":"tt32600395","t":["100 metros lisos","100 metros lisos"],"poster":"oQUJegdtpjncduBEBkXCdE4MKwY.jpg","backdrop":"3vvRZ4jrASzTObkhfne6Mky8LBP.jpg","y":2025,"m":106,"h":76,"r":7.6,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Un velocista con un talento innato entrena a un compañero de clase decidido pero inexperto, sin saber que está creando un rival que lo desafiará en la"]},
    {"id":"m25-35521200","ext":1,"kind":"m","tt":"tt35521200","t":["Deux procureurs","Dos fiscales"],"poster":"axsydvlnKnIGnpBENqRrnq5lzZB.jpg","backdrop":"3bFyBL1gFghrWH3FG0wNwZc1BGp.jpg","y":2025,"m":118,"h":276,"r":7,"audio":["castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Unión Soviética, 1937. Miles de cartas de detenidos acusados ​​falsamente por el régimen son quemadas en una celda. Contra todo pronóstico, una de ell"]},
    {"id":"m25-13357520","ext":1,"kind":"m","tt":"tt13357520","t":["Heads of State","Jefes de Estado"],"poster":"2CSdwqOUMH23cEBodqAJynMFz7c.jpg","backdrop":"vJbEUMeI2AxBUZKjP6ZVeVNNTLh.jpg","y":2025,"m":117,"h":164,"r":6.4,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","El primer ministro del Reino Unido y el presidente de EE. UU. tienen una rivalidad pública que pone en riesgo la alianza entre sus países. Pero cuando"]},
    {"id":"m25-36491653","ext":1,"kind":"m","tt":"tt36491653","t":["Un simple accident","Un simple accidente"],"poster":"xEOFCfTqmee7nmuC2r4UEsMI39a.jpg","backdrop":"zhoMwQofjgVec5Sin05hWECJtVQ.jpg","y":2025,"m":105,"h":295,"r":7.4,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Un hombre conduce de noche con su esposa embarazada cuando atropella y mata a un perro, lo que le obliga a llevar el coche a un taller dirigido por un"]},
    {"id":"m25-8503618","ext":1,"kind":"m","tt":"tt8503618","t":["Hamilton","Hamilton"],"poster":"4foSw1T4wvq5w0jnaL4llDlmDed.jpg","backdrop":"uWVkEo9PWHu9algZsiLPi6sRU64.jpg","y":2025,"m":160,"h":1,"r":8.3,"audio":["subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","La historia gira en torno a los padres fundadores de los Estados Unidos, como George Washington y Thomas Jefferson, y a las experiencias vividas por A"]},
    {"id":"m25-27847051","ext":1,"kind":"m","tt":"tt27847051","t":["O Agente Secreto","El agente secreto"],"poster":"qYWybdgL6casJxbZE0xLGXsdWOP.jpg","backdrop":"eeGRpU64sIrRApjWXvTpK5Lep2K.jpg","y":2025,"m":161,"h":82,"r":7.1,"audio":["castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","En Brasil, en 1977, Marcelo, un especialista en tecnología que huye de un pasado misterioso, regresa a Recife en busca de paz, pero se da cuenta de qu"]},
    {"id":"m25-30955489","ext":1,"kind":"m","tt":"tt30955489","t":["Until Dawn","Until Dawn"],"poster":"exgfubqSbF4veI4uXFOdbV66gEf.jpg","backdrop":"3xKJ0nyUTlySmMBCpOcsuSnFPI1.jpg","y":2025,"m":103,"h":181,"r":5.7,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Un año después de la misteriosa desaparición de su hermana Melanie, Clover y sus amigas se dirigen al remoto valle donde desapareció en busca de respu"]},
    {"id":"m25-34434461","ext":1,"kind":"m","tt":"tt34434461","t":["Dímelo bajito","Dímelo bajito"],"poster":"dvebFZgb6HczmYkOA43bGfSrvYl.jpg","backdrop":"rtv6da2U8poERiAZSAbCOePXzql.jpg","y":2025,"m":119,"h":287,"r":4.7,"audio":["castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Kami cree que lo tiene todo controlado… Todo excepto el inesperado regreso de sus vecinos, los hermanos Di Bianco, después de 7 años. Thiago le robó s"]},
    {"id":"m25-27714946","ext":1,"kind":"m","tt":"tt27714946","t":["The Monkey","The Monkey"],"poster":"eEhZyX9s15RRjDZ358GNNQRBMWs.jpg","backdrop":"cjZ7No0DX2L3ielLSoUOMYPw7C.jpg","y":2025,"m":97,"h":178,"r":5.9,"audio":["latino","castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Cuando dos hermanos gemelos encuentran un misterioso mono de cuerda, una serie de muertes atroces separan a su familia. Veinticinco años después, el m"]},
    {"id":"m25-1493274","ext":1,"kind":"m","tt":"tt1493274","t":["Caught Stealing","Bala perdida"],"poster":"dpEGQKgOeDo9GmmKDnEWjTLTi4u.jpg","backdrop":"41043LV7mfluH8iXEUPVseCDAv5.jpg","y":2025,"m":107,"h":150,"r":6.8,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Cuando su vecino punki Russ le pide que cuide de su gato durante unos días, Hank Thompson se encuentra atrapado en medio de un variopinto grupo de gán"]},
    {"id":"m25-14123284","ext":1,"kind":"m","tt":"tt14123284","t":["Havoc","Estragos"],"poster":"tbsDLmo2Ej8YFM0HKcOGfNMTlyJ.jpg","backdrop":"7rKyFSg6SdLoCRCVoWLjL5k658k.jpg","y":2025,"m":107,"h":43,"r":5.6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Cuando un robo de drogas tiene consecuencias fatales, un policía lucha contra el submundo criminal de una ciudad corrupta para salvar al hijo de un po"]},
    {"id":"m25-30988739","ext":1,"kind":"m","tt":"tt30988739","t":["Black Bag","Confidencial (Black Bag)"],"poster":"1MTMK7xcZECsUir3EptGGI1fE2n.jpg","backdrop":"9ctmJLf3uUngYkwHbRttukm2n5l.jpg","y":2025,"m":94,"h":125,"r":6.7,"audio":["latino","castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Cuando su amada esposa Kathryn es sospechosa de traicionar a la nación, el legendario agente de inteligencia George Woodhouse se enfrenta a la prueba"]},
    {"id":"m25-7766378","ext":1,"kind":"m","tt":"tt7766378","t":["The Electric State","Estado eléctrico"],"poster":"swUvAF9d9WKWGQwVCPDu8Qi8ilZ.jpg","backdrop":"2n7lYEeIbucsEQCswRcVB6ZYmMP.jpg","y":2025,"m":125,"h":224,"r":5.9,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Una adolescente huérfana emprende un viaje para encontrar a su hermano desaparecido junto con un misterioso robot, un cínico contrabandista y su ocurr"]},
    {"id":"m25-10954718","ext":1,"kind":"m","tt":"tt10954718","t":["Dog Man","Policán"],"poster":"fYrX4Xn8hIaIBx5p1HRFJ3uG7uH.jpg","backdrop":"iXU87IdtNsYt7n6OigPJBDdbFf1.jpg","y":2025,"m":89,"h":353,"r":6.2,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Un perro y un agente de policía resultan heridos juntos en el trabajo. Una operación quirúrgica que les salva la vida cambia el curso de la historia c"]},
    {"id":"m25-29768334","ext":1,"kind":"m","tt":"tt29768334","t":["Train Dreams","Sueños de trenes"],"poster":"2gE6z0de4RZVW7YG1IcYBClH9MZ.jpg","backdrop":"u5NWHVhZ6HWc1fXnqn82cMar5St.jpg","y":2025,"m":102,"h":30,"r":7.5,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Un leñador introvertido pero afable se topa con el amor y la pérdida durante una época de cambios colosales en los EE. UU. de principios del siglo XX."]},
    {"id":"m25-29344903","ext":1,"kind":"m","tt":"tt29344903","t":["Den stygge stesøsteren","La hermanastra fea"],"poster":"uI8ho9i1Dl6LUyyJ8ZqkE7SxVq4.jpg","backdrop":"kG8bBajeSTUxJGmS47WujcraZUk.jpg","y":2025,"m":109,"h":172,"r":7,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Elvira lucha contra su hermosa hermanastra en un reino donde la belleza reina suprema. Ella recurre a medidas extremas para cautivar al príncipe, en m"]},
    {"id":"m25-33088452","ext":1,"kind":"m","tt":"tt33088452","t":["Regretting You","A pesar de ti"],"poster":"kDSdgH26sX3ctZIG1CWM7bgkmZB.jpg","backdrop":"m3WlBJJRbFPaut1QS0PbOG8Wezy.jpg","y":2025,"m":116,"h":261,"r":6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Morgan es una madre joven que intenta evitar que su hija Clara, de 16 años, cometa los mismos errores que ella, que se quedó embarazada y se casó dema"]},
    {"id":"m25-31184028","ext":1,"kind":"m","tt":"tt31184028","t":["Together","Together"],"poster":"pp2ho64ah9W9jCCIHavXUCuqISr.jpg","backdrop":"39Niij05MXfibXBsHiUU0Ml0POX.jpg","y":2025,"m":102,"h":75,"r":6.7,"audio":["latino","castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Una pareja con problemas en su relación se muda al campo, donde descubren una cueva con una fuerza sobrenatural. Al beber agua de la cueva, comienzan"]},
    {"id":"m25-31844586","ext":1,"kind":"m","tt":"tt31844586","t":["Sisu 2","Sisu: Camino a la venganza"],"poster":"mM92ShBRS17LdUemUY2ca79EyMo.jpg","backdrop":"3daFO7PHE62Q7WFIlVdipDjfNeU.jpg","y":2025,"m":89,"h":237,"r":6.7,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Al regresar a la casa donde su familia fue brutalmente asesinada durante la guerra, «el hombre que se niega a morir» la desmantela, la carga en un cam"]},
    {"id":"m25-18392014","ext":1,"kind":"m","tt":"tt18392014","t":["Play Dirty","Juego sucio"],"poster":"70Na5MXfOsFlJvoX6oKYAwOhNN9.jpg","backdrop":"k6tdiMTO39RQj3dhfspuzprfoe0.jpg","y":2025,"m":128,"h":226,"r":5.9,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Un experto ladrón lleva a cabo el mayor robo de su vida. Parker, junto a Grofield, Zen y un equipo experto, se ven involucrados en un golpe que los en"]},
    {"id":"m25-29644189","ext":1,"kind":"m","tt":"tt29644189","t":["Black Phone 2","Black Phone 2"],"poster":"i5OfOjbZMxNfiFGkdETdbJUOLAq.jpg","backdrop":"6zKjoOOb3OZnZuiHtQZn4Kd69Gq.jpg","y":2025,"m":114,"h":31,"r":6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Ambientada en 1982, cuatro años después de que Finney Blake lograra matar al secuestrador y asesino en serie conocido como \"The Grabber\". Finney, ahor"]},
    {"id":"m25-27829510","ext":1,"kind":"m","tt":"tt27829510","t":["High Rollers","Ladrones con clase 2"],"poster":"7vjwNL36sP2pti8ttSnNu5DYmE3.jpg","backdrop":"tsRtpoXBKWVe8B3qh3nqEjdq2Zj.jpg","y":2025,"m":101,"h":22,"r":3.9,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Un ladrón brillante se ve obligado a robar un casino cuando su archienemigo secuestra a su novia. Entre criminales y el FBI, arriesga todo por amor."]},
    {"id":"m25-36463894","ext":1,"kind":"m","tt":"tt36463894","t":["Predator: Killer of Killers","Predator: Asesino de asesinos"],"poster":"dTlMY8qQ0721i1r7kURqvM4T7us.jpg","backdrop":"3AGZKVr2DPT9H53gYtkSEC1tK1E.jpg","y":2025,"m":85,"h":1,"r":7.4,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Esta antología original de animación narra las aventuras de tres de los guerreros más fieros de la historia de la humanidad: una saqueadora vikinga qu"]},
    {"id":"m25-31176520","ext":1,"kind":"m","tt":"tt31176520","t":["Eddington","Eddington"],"poster":"2uB5UFi0ZMpFglg0QhMAVKCf27X.jpg","backdrop":"znr3SYHph3FtTLpcFTeuMAAJ5mP.jpg","y":2025,"m":148,"h":253,"r":6.6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":["mxx"],"eps":null,"d":["Full 2025 movie in the app.","En mayo de 2020, la disputa entre el sheriff de un pequeño pueblo y su alcalde prende un auténtico polvorín al enfrentar a los vecinos de Eddington, N"]},
    {"id":"m25-37284198","ext":1,"kind":"m","tt":"tt37284198","t":["罗小黑战记 2","罗小黑战记 2"],"poster":"bwthi7yu3VTdgE2IXJoDfF58uxL.jpg","backdrop":"5tVZ1W5Pt6YbmJE4wrWcbVEUlAV.jpg","y":2025,"m":119,"h":330,"r":8.1,"audio":["subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Ver 罗小黑战记 2 (2025) online en español. Película de Acción y Animación. 119 minutos."]},
    {"id":"m25-27075958","ext":1,"kind":"m","tt":"tt27075958","t":["Fountain of Youth","La fuente de la eterna juventud"],"poster":"9bhDUyOCrcwPLKbPyHM4uKOa65T.jpg","backdrop":"arGs8D4RfUfsk7vMiMjDi6Mtabv.jpg","y":2025,"m":126,"h":151,"r":5.7,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Un genio cazatesoros reúne a un equipo para una misión que cambiará vidas. Pero para esquivar y superar los obstáculos que se encontrará, necesitará a"]},
    {"id":"m25-18069420","ext":1,"kind":"m","tt":"tt18069420","t":["Smurfs","Pitufos"],"poster":"zBdQclxQnEDOhDOjkKgKPW6jEHh.jpg","backdrop":"9whEVuKte4Qi0LI4TzPf7glinJW.jpg","y":2025,"m":89,"h":138,"r":4.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Película musical de animación centrada en las icónicas creaciones de Peyo. Cuando Papá Pitufo es secuestrado de forma misteriosa por los malvados bruj"]},
    {"id":"m25-4045450","ext":1,"kind":"m","tt":"tt4045450","t":["I Know What You Did Last Summer","Sé lo que hicisteis el último verano"],"poster":"bThFlzGyuIwA0ZL9Xe0bcCjGj62.jpg","backdrop":"gVPjIcYo1gTaACF43OMsralrcUS.jpg","y":2025,"m":111,"h":262,"r":5.1,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Cuando cinco amigos provocan sin querer un accidente de coche mortal, encubren su implicación y hacen un pacto para mantenerlo en secreto en lugar de"]},
    {"id":"m25-29927663","ext":1,"kind":"m","tt":"tt29927663","t":["El gran diluvio","El gran diluvio"],"poster":"qIzSyT2AmDxkcQ0zOAeTbtZR9EQ.jpg","backdrop":"218MafWtM9XpPRuNdh0uhrNezi5.jpg","y":2025,"m":107,"h":32,"r":5.4,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","En el que podría ser el último día en la Tierra, una lucha a vida o muerte en un piso inundado se convierte en la única esperanza de supervivencia de"]},
    {"id":"m25-28443655","ext":1,"kind":"m","tt":"tt28443655","t":["Death of a Unicorn","La muerte del unicornio"],"poster":"7ONypZBnKXAAzr1zCNDo88AD6qf.jpg","backdrop":"4rLaMBcCJ1pMq72vCulBMPsbAyh.jpg","y":2025,"m":107,"h":205,"r":5.8,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Padre e hija, Ridley y Elliot, atropellan a un unicornio con su coche y lo llevan al refugio, en medio de la naturaleza, de un multimillonario directo"]},
    {"id":"m25-34276058","ext":1,"kind":"m","tt":"tt34276058","t":["The Family Plan 2","Plan en familia 2"],"poster":"sxoN17pPyL6SiqD8F6DXmTPILwJ.jpg","backdrop":"hXc9jZuIfJ3lCrKJsZVwJM4anRf.jpg","y":2025,"m":106,"h":23,"r":5.6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Dan ha dejado atrás su pasado como asesino y lo único que quiere esta Navidad es pasar tiempo de calidad con sus hijos. Pero, al ver que su hija tiene"]},
    {"id":"m25-21103218","ext":1,"kind":"m","tt":"tt21103218","t":["The Lost Bus","Laberinto en llamas"],"poster":"8n0kkUc4wKknqEJfq8eErWrvvUL.jpg","backdrop":"wofTDrrNvySkjrv2v34jqpPZAP6.jpg","y":2025,"m":130,"h":336,"r":6.8,"audio":["latino","subtitulado"],"in":["movie"],"plats":["atp"],"eps":null,"d":["Full 2025 movie in the app.","En uno de los incendios forestales más mortíferos de la historia de Estados Unidos que amenaza la ciudad de Paradise, Kevin McKay, un conductor de aut"]},
    {"id":"m25-35636950","ext":1,"kind":"m","tt":"tt35636950","t":["Kaiju No. 8: Misión de reconocimiento","Kaiju No. 8: Misión de reconocimiento"],"poster":"okYOor2hdF7EFjxs2TxSzwGeKEQ.jpg","backdrop":"iZ0ZSnhmHB3k1KDkDzEz65f5iia.jpg","y":2025,"m":110,"h":145,"r":6.8,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","En un Japón repleto de Kaiju, Kafka Hibino trabaja como limpiador de monstruos. Tras reencontrarse con su amiga de la infancia, Mina Ashiro, una joven"]},
    {"id":"m25-10078772","ext":1,"kind":"m","tt":"tt10078772","t":["Flight Risk","Amenaza en el aire"],"poster":"8T6nkYb4W8BIeafmFffyfsRciTL.jpg","backdrop":"hwlyY7LJdEFbCPaGNXiskKKmJ5X.jpg","y":2025,"m":91,"h":140,"r":5.2,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","En este claustrofóbico thriller, un piloto (Mark Wahlberg) transporta en su avioneta a una agente del servicio de MARSHALS de Estados Unidos (Michelle"]},
    {"id":"m25-32063050","ext":1,"kind":"m","tt":"tt32063050","t":["Bridget Jones: Mad About the Boy","Bridget Jones: Loca por él"],"poster":"9K4xBef7N7YZTnke23FiNTHBGNU.jpg","backdrop":"zwSDvbnN51JqU1ULzPnEc22DkqV.jpg","y":2025,"m":124,"h":217,"r":6.5,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Bridget está sola después de enviudar hace cuatro años y se encuentra en una especie de limbo emocional mientras cuida a los niños con la ayuda de sus"]},
    {"id":"m25-8008948","ext":1,"kind":"m","tt":"tt8008948","t":["Den of Thieves 2: Pantera","Juego de ladrones 2: Pantera"],"poster":"cD5WrzWVjA5Q5rHNLoZ1DsZIOLR.jpg","backdrop":"1mCEzHxDcJdkM3Ye7CTeZ04HVBB.jpg","y":2025,"m":144,"h":337,"r":6.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Big Nick está buscando en Europa a Donnie, quien está envuelto en el peligroso mundo de los ladrones de diamantes y la infame mafia Panther, mientras"]},
    {"id":"m25-36826841","ext":1,"kind":"m","tt":"tt36826841","t":["Siccîn 8","Siccîn 8"],"poster":"lHka4D0xAQtCdhuMC4Lqq4BXiO.jpg","backdrop":"jubKyr7To2WZodsHS9dApHCddla.jpg","y":2025,"m":104,"h":56,"r":3.6,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Ver Siccîn 8 (2025) online en español. Película de Terror. 104 minutos."]},
    {"id":"m25-31998881","ext":1,"kind":"m","tt":"tt31998881","t":["Oh. What. Fun.","Oh. What. Fun."],"poster":"uNmyZChmLKqxROmbsylj5sbzGUR.jpg","backdrop":"haAekI7zBtffqILr90DkviTe9fk.jpg","y":2025,"m":107,"h":275,"r":5.3,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Claire Clauster es el nexo que mantiene unida a su caótica, aunque encantadora familia durante las vacaciones. Pero este año, tras planear una salida"]},
    {"id":"m25-35672930","ext":1,"kind":"m","tt":"tt35672930","t":["Sidelined 2: Intercepted","Sidelined 2: Intercepted"],"poster":"zvAR8EBA7clpBJgdIdGmaVHEfgg.jpg","backdrop":"7XWGi7q8G7nJRLQJ1uZaSjg7kLn.jpg","y":2025,"m":100,"h":203,"r":5.4,"audio":["latino","castellano"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Drayton, el talentoso quarterback de primer año, lucha contra el peso de las expectativas tras un revés devastador, mientras que Dallas, bailarina, co"]},
    {"id":"m25-1633359","ext":1,"kind":"m","tt":"tt1633359","t":["The Toxic Avenger Unrated","El vengador tóxico"],"poster":"41wHrp3eAJlcNogEjLqHoFiSPcg.jpg","backdrop":"qo7WRoSXkpgvmc9TgaklzrsukLW.jpg","y":2025,"m":102,"h":270,"r":5.8,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Cuando un conserje oprimido, Winston Gooze, sufre un catastrófico accidente tóxico, se transforma en un nuevo tipo de héroe: el Vengador Tóxico. Ahora"]},
    {"id":"m25-27621210","ext":1,"kind":"m","tt":"tt27621210","t":["Ice Road: Vengeance","Ice Road: Venganza"],"poster":"5Wb1sOZvFulzzJE5JDWCnFSCvJ5.jpg","backdrop":"hoss3jgj7ahhL9TDgs7TD0urD1C.jpg","y":2025,"m":113,"h":69,"r":4.9,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","El camionero del hielo Mike McCann, cumpliendo el último deseo de su hermano, viaja a Nepal para esparcir sus cenizas en el monte Everest. En un autob"]},
    {"id":"m25-29603959","ext":1,"kind":"m","tt":"tt29603959","t":["Novocaine","Novocaine"],"poster":"6YbTJhN5GJQOlZ1IyRiCyhKSiJE.jpg","backdrop":"lyBH2mFFU6qrHwD5QKotL2JnEb6.jpg","y":2025,"m":110,"h":31,"r":6.5,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Cuando la chica de sus sueños es secuestrada, Nate, un chico corriente, convierte su incapacidad para sentir dolor en una fuerza inesperada en su luch"]},
    {"id":"m25-4216984","ext":1,"kind":"m","tt":"tt4216984","t":["Wolf Man","Hombre lobo"],"poster":"6bYzhQ4DbuyEKmekOJosDBTfAyu.jpg","backdrop":"wwARk7hRIfHfh2n2ubN6N7lvTne.jpg","y":2025,"m":103,"h":334,"r":5.6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Blake es un hombre casado y padre de familia residente en San Francisco que hereda la remota casa donde creció en una zona rural de Oregón tras la des"]},
    {"id":"m25-21191806","ext":1,"kind":"m","tt":"tt21191806","t":["Back in Action","De vuelta a la acción"],"poster":"6OslAO6q53d1FWDU9uRL3EZYXrX.jpg","backdrop":"mkxGpqh4yOYqtENv01IrDcesFRf.jpg","y":2025,"m":114,"h":136,"r":5.9,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Emily y Matt renunciaron hace años a ser espías de la CIA para formar una familia. Pero, cuando se descubre su tapadera, se ven arrastrados de nuevo a"]},
    {"id":"m25-29538620","ext":1,"kind":"m","tt":"tt29538620","t":["ปัง","Bang"],"poster":"1kQTLtNy8A5lAWEU2LfjWxg6UQJ.jpg","backdrop":"sW0X1265yuRHUorLKCrJDv9TJD7.jpg","y":2025,"m":88,"h":53,"r":4.7,"audio":["latino","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Ver Bang (2025) online en español. Película de Acción y Suspense. 88 minutos."]},
    {"id":"m25-13964560","ext":1,"kind":"m","tt":"tt13964560","t":["The Astronaut","La astronauta"],"poster":"78plNwd87erkJOWlFK956QuKnoi.jpg","backdrop":"3C01kAcKGR6FwsUUSOvJ8N82pqr.jpg","y":2025,"m":90,"h":142,"r":4.8,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Sam Walker (Kate Mara) regresa en extrañas circunstancias de su primera misión espacial. El general William Harris (Laurence Fishburne) la obliga a pe"]},
    {"id":"m25-26342662","ext":1,"kind":"m","tt":"tt26342662","t":["M3GAN 2.0","M3GAN 2.0"],"poster":"zgsdwQ6XciR0IzgeRXyKzVhzVzP.jpg","backdrop":"cT9ZfwoPDk8JbgkessmQgxAWiaM.jpg","y":2025,"m":120,"h":169,"r":6,"audio":["latino","castellano","subtitulado"],"in":["movie"],"plats":[],"eps":null,"d":["Full 2025 movie in the app.","Con el futuro de la existencia humana en juego, Gemma se da cuenta de que la única opción es resucitar a M3GAN y darle unas cuantas mejoras, haciéndol"]},
    {"id":"s-2085059","ext":1,"kind":"s","tt":"tt2085059","t":["Black Mirror","Black Mirror"],"poster":"pY80haDeUJLHjWLW7edqWaQ2UfW.jpg","backdrop":"dg3OindVAGZBjlT3xYKqIAdukPL.jpg","y":2011,"m":45,"h":352,"r":8.7,"audio":["latino"],"in":["series"],"plats":["nfx"],"eps":[3,4,6,6,3,5,6],"d":["Full series episodes in the player.","Las historias más retorcidas pueblan esta alucinante serie antológica que muestra los peores rasgos de la humanidad, sus mayores innovaciones y mucho"]},
    {"id":"s-7335184","ext":1,"kind":"s","tt":"tt7335184","t":["You","You"],"poster":"30vdq2GJKUgYW3utQnXDOiE6tvn.jpg","backdrop":"wY1US9I51xxkwDJXQp6ktmhfh2Z.jpg","y":2018,"m":45,"h":174,"r":7.6,"audio":["latino"],"in":["series"],"plats":["nfx"],"eps":[10,10,10,10,10],"d":["Full series episodes in the player.","Un hombre peligrosamente encantador y obsesivo recurre a métodos poco ortodoxos para introducirse en las vidas de las mujeres que le fascinan."]},
    {"id":"s-11126994","ext":1,"kind":"s","tt":"tt11126994","t":["Arcane","Arcane"],"poster":"a36DmrKhgh1MexagX6bTmb9bZqn.jpg","backdrop":"5cvnxEHT3e39DvT6ARw4GNCFrB0.jpg","y":2021,"m":45,"h":224,"r":9,"audio":["latino"],"in":["series"],"plats":["nfx"],"eps":[9,9],"d":["Full series episodes in the player.","Con las dispares ciudades de Piltover y Zaun como telón de fondo, dos hermanas luchan en bandos opuestos de una guerra entre tecnologías mágicas y cre"]},
    {"id":"s-8740790","ext":1,"kind":"s","tt":"tt8740790","t":["Bridgerton","Los Bridgerton"],"poster":"4MQf8yWM47OVjjtxRdhc1SzoZVE.jpg","backdrop":"6umsRLI7t0ydFwCl0JNEIO0q2LH.jpg","y":2020,"m":45,"h":298,"r":7.5,"audio":["latino"],"in":["series"],"plats":["nfx"],"eps":[8,8,8,8],"d":["Full series episodes in the player.","Ambientada en la alta sociedad londinense de principios del siglo XIX, la historia se centra en la familia Bridgerton, formada por varios hermanos y h"]},
    {"id":"s-5180504","ext":1,"kind":"s","tt":"tt5180504","t":["The Witcher","The Witcher"],"poster":"gvn0m0LCIslrURjSo7UG5Rx6mV2.jpg","backdrop":"foGkPxpw9h8zln81j63mix5B7m8.jpg","y":2019,"m":45,"h":196,"r":7.8,"audio":["latino"],"in":["series"],"plats":["nfx"],"eps":[8,8,8,8],"d":["Full series episodes in the player.","Geralt, un brujo que se dedica a cazar monstruos genéticamente modificados, busca su lugar en un mundo donde a menudo los humanos demuestran ser peore"]},
    {"id":"s-4574334","ext":1,"kind":"s","tt":"tt4574334","t":["Stranger Things","Stranger Things"],"poster":"AsPD90QEQsIAtSxfSjV3fN7XFpt.jpg","backdrop":"9P4IIMYY3HifqeruZq0ZZ9g7YUi.jpg","y":2016,"m":45,"h":293,"r":8.6,"audio":["castellano","latino"],"in":["series"],"plats":["nfx"],"eps":[8,9,8,9,8],"d":["Full series episodes in the player.","A raíz de la desaparición de un niño, un pueblo desvela un misterio relacionado con experimentos secretos, fuerzas sobrenaturales aterradoras y una ni"]},
    {"id":"s-5753856","ext":1,"kind":"s","tt":"tt5753856","t":["Dark","Dark"],"poster":"eDKtPI0GAq1atAF6GQM15BALTWy.jpg","backdrop":"3jDXL4Xvj3AzDOF6UH1xeyHW8MH.jpg","y":2017,"m":45,"h":272,"r":8.7,"audio":["castellano","latino"],"in":["series"],"plats":["nfx"],"eps":[10,8,8],"d":["Full series episodes in the player.","Tras la desaparición de un niño, cuatro familias desesperadas tratan de entender lo ocurrido a medida que van desvelando un retorcido misterio que aba"]},
    {"id":"s-13443470","ext":1,"kind":"s","tt":"tt13443470","t":["Wednesday","Miércoles"],"poster":"bNKwoYqkCXfIhhr5Jz8slrsw32r.jpg","backdrop":"iHSwvRVsRyxpX7FE7GbviaDvgGZ.jpg","y":2022,"m":45,"h":277,"r":8,"audio":["latino"],"in":["series"],"plats":["nfx"],"eps":[8,8],"d":["Full series episodes in the player.","Miércoles Addams, lista, sarcástica y un poco muerta por dentro, investiga misterios retorcidos mientras hace amigos —y enemigos— en la Academia Nunca"]},
    {"id":"s-4786824","ext":1,"kind":"s","tt":"tt4786824","t":["The Crown","The Crown"],"poster":"1ZMVKJoWK5KfxaQA8BwpfOEYKKy.jpg","backdrop":"8VXhcrl5z2I1zEU9X3pkkNrZlD.jpg","y":2016,"m":45,"h":272,"r":8.6,"audio":["latino"],"in":["series"],"plats":["nfx"],"eps":[10,10,10,10,10,10],"d":["Full series episodes in the player.","Drama sobre las rivalidades políticas y los romances acaecidos durante el reinado de Isabel II, así como de los eventos que moldearían la segunda mita"]},
    {"id":"s-10293938","ext":1,"kind":"s","tt":"tt10293938","t":["Outer Banks","Outer Banks"],"poster":"hOb5vSaMq4JLcobvguwKpj4qxrO.jpg","backdrop":"fGk5GVPP7qfEHr8b9pzS6AWsOmV.jpg","y":2020,"m":45,"h":226,"r":7.5,"audio":["latino","castellano"],"in":["series"],"plats":["nfx"],"eps":[10,10,10,10,10],"d":["Full series episodes in the player.","En una isla de Carolina del Norte dividida entre ricos y pobres, John B y su unida tripulación de amigos se enfrentan a misterios y aventuras mientras"]},
    {"id":"s-7221388","ext":1,"kind":"s","tt":"tt7221388","t":["Cobra Kai","Cobra Kai"],"poster":"wbFSslyJrJV0nn3lv0KZb2bEfs1.jpg","backdrop":"5NrSIzfcBOFI9HRGV4nRYgMGhDU.jpg","y":2018,"m":45,"h":24,"r":8.4,"audio":["latino"],"in":["series"],"plats":["nfx"],"eps":[10,10,10,10,10,15],"d":["Full series episodes in the player.","Enemigos acérrimos. Dojos rivales. Sangre fresca. En esta secuela de las películas de ‘Karate Kid’, Daniel y Johnny reavivan viejas rencillas en el We"]},
    {"id":"s-31806037","ext":1,"kind":"s","tt":"tt31806037","t":["Adolescence","Adolescencia"],"poster":"cZdsqlIqhRbYNo8ttxb2ThC09Wa.jpg","backdrop":"llZodlkVKRkTdUsiRxvn8h80hhx.jpg","y":2025,"m":45,"h":189,"r":8.1,"audio":["latino"],"in":["series"],"plats":["nfx"],"eps":[4],"d":["Full series episodes in the player.","El mundo de una familia se pone patas arriba cuando Jamie Miller, de 13 años, es arrestado y acusado de asesinar a una compañera de clase. Los cargos"]},
    {"id":"s-10919420","ext":1,"kind":"s","tt":"tt10919420","t":["El juego del calamar","El juego del calamar"],"poster":"g72YfmqUU0AlbDXRiYmDZWs28f7.jpg","backdrop":"2meX1nMdScFOoV4370rqHWKmXhY.jpg","y":2021,"m":45,"h":337,"r":7.9,"audio":["latino"],"in":["series"],"plats":["nfx"],"eps":[9,7,6],"d":["Full series episodes in the player.","Cientos de personas con problemas de dinero aceptan una invitación rarísima para competir en juegos infantiles. Dentro los esperan un tentador premio"]},
    {"id":"s-2531336","ext":1,"kind":"s","tt":"tt2531336","t":["Lupin","Lupin"],"poster":"gZ2ocZUwqVetPz9AvVVhzrFrpPA.jpg","backdrop":"jgAZYiuRV37pCxmhx8NTdhE36RL.jpg","y":2021,"m":45,"h":76,"r":7.5,"audio":["latino"],"in":["series"],"plats":["nfx"],"eps":[10,7,8],"d":["Full series episodes in the player.","Inspirado por las aventuras de Arsène Lupin, el ladrón de guante blanco Assane Diop se propone vengar la injusticia sufrida por su padre a manos de un"]},
    {"id":"s-11198330","ext":1,"kind":"s","tt":"tt11198330","t":["House of the Dragon","La casa del dragón"],"poster":"8MaxftF69sEAAD5673vTjIl8yT3.jpg","backdrop":"577eXC8wFQT0eUrJcgznSiFPRmk.jpg","y":2022,"m":45,"h":337,"r":8.2,"audio":["latino","castellano"],"in":["series"],"plats":["mxx"],"eps":[10,8,8],"d":["Full series episodes in the player.","Basada en el libro 'Fuego y Sangre' de George R.R. Martin. La serie se centra en la casa Targaryen, trescientos años antes de los eventos vistos en 'J"]},
    {"id":"s-11612120","ext":1,"kind":"s","tt":"tt11612120","t":["Sweet Home","Sweet Home"],"poster":"MIcVR5JVNBjvmd6xW6xnNbory5.jpg","backdrop":"mceCXNTny6a5F3rQgShLoyARw4l.jpg","y":2020,"m":45,"h":145,"r":7.2,"audio":["latino"],"in":["series"],"plats":["nfx"],"eps":[10,8],"d":["Full series episodes in the player.","Cuando unos monstruos brutales siembran el terror y amenazan a la humanidad, un adolescente problemático y atormentado es la mejor baza de sus vecinos"]},
    {"id":"s-10048342","ext":1,"kind":"s","tt":"tt10048342","t":["The Queen's Gambit","Gambito de dama"],"poster":"3Skm8boxLsoQZK9xq2chf0rQHfF.jpg","backdrop":"ktZaQ4FEmKpRgetiBooZETYQbmQ.jpg","y":2020,"m":45,"h":333,"r":8.5,"audio":["latino"],"in":["series"],"plats":["nfx"],"eps":[7],"d":["Full series episodes in the player.","Kentucky, años 50. En el orfanato, una chica descubre que posee un talento extraordinario para el ajedrez mientras intenta superar una adicción."]},
    {"id":"s-2707408","ext":1,"kind":"s","tt":"tt2707408","t":["Narcos","Narcos"],"poster":"hbe0lyWfTu7Rm9bC9HsjTNVKOBU.jpg","backdrop":"y9ekzkPFmWSqUU3Kj0wHmYUM8qu.jpg","y":2015,"m":45,"h":351,"r":8.7,"audio":["latino"],"in":["series"],"plats":["nfx"],"eps":[10,10,10],"d":["Full series episodes in the player.","La verdadera historia de los poderosos y violentos cárteles colombianos sirve de hilo conductor en esta serie dramática de mafiosos de gran realismo."]},
    {"id":"s-3581920","ext":1,"kind":"s","tt":"tt3581920","t":["The Last of Us","The Last of Us"],"poster":"tNQWO6cNzQYCyvw36mUcAQQyf5F.jpg","backdrop":"lY2DhbA7Hy44fAKddr06UrXWWaQ.jpg","y":2023,"m":45,"h":291,"r":8.4,"audio":["latino"],"in":["series"],"plats":["mxx"],"eps":[9,7],"d":["Full series episodes in the player.","Año 2023, veinte años después del comienzo de una plaga mundial que infectó a población con un hongo mutado transformando a las personas en unas criat"]},
    {"id":"s-14169960","ext":1,"kind":"s","tt":"tt14169960","t":["Estamos muertos","Estamos muertos"],"poster":"8jClvC5U756Uhd8zDYek50ihO49.jpg","backdrop":"bDAf6B19vXQr1e7Y6TMsuMgo1pj.jpg","y":2022,"m":45,"h":347,"r":7.6,"audio":["latino"],"in":["series"],"plats":["nfx"],"eps":[12],"d":["Full series episodes in the player.","Un grupo de estudiantes se da cuenta de que tienen que enfrentarse con las pocas existencias que tienen a una situación de crisis extrema. Estos queda"]},
    {"id":"s-8772296","ext":1,"kind":"s","tt":"tt8772296","t":["Euphoria","Euphoria"],"poster":"6Sdm5XwdCnspdEF8fTFx6UJrl7o.jpg","backdrop":"aJN0VtMbtYndK0M0XoaoKBoAzPu.jpg","y":2019,"m":45,"h":4,"r":8.1,"audio":["latino"],"in":["series"],"plats":["mxx"],"eps":[8,8,8],"d":["Full series episodes in the player.","Una reflexión sobre la adolescencia a través de un grupo de estudiantes de instituto que tienen que hacer frente a temas recurrentes de su edad, como"]},
    {"id":"s-10466872","ext":1,"kind":"s","tt":"tt10466872","t":["Dune: Prophecy","Dune: La profecía"],"poster":"kwWQHEBTL2TrUFcINqgLjSJdqIQ.jpg","backdrop":"lBoHzOgft2QfpjkVVvZCqeM4ttT.jpg","y":2024,"m":45,"h":135,"r":7.3,"audio":["latino"],"in":["series"],"plats":["mxx"],"eps":[6,8],"d":["Full series episodes in the player.","Ambientada 10.000 años antes de los acontecimientos de la novela Dune de 1965, la serie sigue a las hermanas Valya y Tula Harkonnen en su lucha contra"]},
    {"id":"s-31938062","ext":1,"kind":"s","tt":"tt31938062","t":["The Pitt","The Pitt"],"poster":"jLxZPL8OGvkiZW5J7uXN8RK8HCi.jpg","backdrop":"z3BkMbCy5ajZPMyKEUwsPHuz2cV.jpg","y":2025,"m":45,"h":253,"r":8.9,"audio":["latino"],"in":["series"],"plats":["mxx"],"eps":[15,15,1],"d":["Full series episodes in the player.","The Pitt ofrece una visión realista de los retos a los que se enfrenta el personal sanitario en los Estados Unidos de hoy, visto a través de la lente"]},
    {"id":"s-13406094","ext":1,"kind":"s","tt":"tt13406094","t":["The White Lotus","The White Lotus"],"poster":"7n06DhBEVVBDLxSwQK1RCUfeUbH.jpg","backdrop":"qVBIAcZkK5j6WRq7JehJcOMbdgb.jpg","y":2021,"m":45,"h":68,"r":8,"audio":["latino"],"in":["series"],"plats":["mxx"],"eps":[6,7,8],"d":["Full series episodes in the player.","Ingeniosa sátira social que sigue las andanzas de diferentes empleados y huéspedes de un exclusivo resort a lo largo de una semana de lo más transform"]},
    {"id":"s-13146488","ext":1,"kind":"s","tt":"tt13146488","t":["Peacemaker","El Pacificador"],"poster":"t7NakS7qZekeXSocv6jcyd5on7A.jpg","backdrop":"aJcUU3LMlqMKBi8L3eaxGfAbd4G.jpg","y":2022,"m":45,"h":316,"r":8.2,"audio":["latino"],"in":["series"],"plats":["mxx"],"eps":[8,8],"d":["Full series episodes in the player.","La historia de origen de Peacemaker, un hombre que cree en la paz a cualquier precio, no importa cuántas personas tenga que matar para conseguirla."]},
    {"id":"s-0944947","ext":1,"kind":"s","tt":"tt0944947","t":["Game of Thrones","Juego de tronos"],"poster":"6eEYfJtcJQ6e6J2lzkgzUDShR6V.jpg","backdrop":"zZqpAXxVSBtxV9qPBcscfXBcL2w.jpg","y":2011,"m":45,"h":210,"r":9.2,"audio":["latino"],"in":["series"],"plats":["mxx"],"eps":[10,10,10,10,10,10,7,6],"d":["Full series episodes in the player.","En una tierra donde los veranos duran décadas y los inviernos pueden durar toda una vida, los problemas acechan. Desde las maquinaciones del sur a las"]},
    {"id":"s-7660850","ext":1,"kind":"s","tt":"tt7660850","t":["Succession","Succession"],"poster":"xyHasySw0HQ4ndRWHvrpRTAsWXd.jpg","backdrop":"d87JXX3DLkRJMfm5StCmmnmhHuX.jpg","y":2018,"m":45,"h":145,"r":8.8,"audio":["latino"],"in":["series"],"plats":["mxx"],"eps":[10,10,9,10],"d":["Full series episodes in the player.","La serie gira en torno a la vida de la familia Roy. Son multimillonarios y poderosos, tienen todo lo que ansían, salvo vida familiar. Son dueños de un"]},
    {"id":"s-2356777","ext":1,"kind":"s","tt":"tt2356777","t":["True Detective","True Detective"],"poster":"xZSuQm2KQQKoVKf31HgUWkjAVga.jpg","backdrop":"v8YFr8BbU9qsO8PYIulzTeM6Qk.jpg","y":2014,"m":45,"h":300,"r":8.8,"audio":["latino"],"in":["series"],"plats":["mxx"],"eps":[8,8,8,6],"d":["Full series episodes in the player.","En Luisiana, en 1995, dos detectives investigan el atroz asesinato de una joven que fue sometida a un ritual pagano. En el año 2012, unos policías int"]},
    {"id":"s-15435876","ext":1,"kind":"s","tt":"tt15435876","t":["The Penguin","El Pingüino"],"poster":"mW2qLgX1Z336obi5rWKQFaKw98n.jpg","backdrop":"4TdmuuwiIiKw3JOjIuhdgYxRXnN.jpg","y":2024,"m":45,"h":230,"r":8.5,"audio":["latino"],"in":["series"],"plats":["mxx"],"eps":[8],"d":["Full series episodes in the player.","Sigue la lucha de Oswald “Oz” Cobb por hacerse con el control de Gotham. Con la ciudad destrozada después del colapso de los diques, Oz busca llenar e"]},
    {"id":"s-27497448","ext":1,"kind":"s","tt":"tt27497448","t":["A Knight of the Seven Kingdoms","El caballero de los Siete Reinos"],"poster":"vd1Qw2E8fgRVzeoCkeZBGUCHOyS.jpg","backdrop":"7mkUu1F2hVUNgz24xO8HPx0D6mK.jpg","y":2026,"m":45,"h":116,"r":8.6,"audio":["latino"],"in":["series"],"plats":["mxx"],"eps":[6],"d":["Full series episodes in the player.","Un siglo antes de los acontecimientos de \"Juego de Tronos\", dos héroes improbables vagaban por Poniente: un joven e ingenuo, pero valiente caballero,"]},
    {"id":"s-10802170","ext":1,"kind":"s","tt":"tt10802170","t":["The Rehearsal","Los ensayos"],"poster":"atOSF8y9MNn50gu3NYdTM8AumRJ.jpg","backdrop":"iFPbB1II79kZNPbT7ePx2W06cd2.jpg","y":2022,"m":45,"h":120,"r":8.5,"audio":["latino"],"in":["series"],"plats":["mxx"],"eps":[6,6],"d":["Full series episodes in the player.","Nathan Fielder regresa a la televisión en una nueva serie que explora hasta dónde llegará un hombre para reducir las incertidumbres de la vida cotidia"]},
    {"id":"s-7366338","ext":1,"kind":"s","tt":"tt7366338","t":["Chernobyl","Chernobyl"],"poster":"hlLXt2tOPT6RRnjiUmoxyG1LTFi.jpg","backdrop":"900tHlUYUkp7Ol04XFSoAaEIXcT.jpg","y":2019,"m":45,"h":59,"r":9.3,"audio":["latino"],"in":["series"],"plats":["mxx"],"eps":[5],"d":["Full series episodes in the player.","En Abril de 1986, la Central Nuclear de Chernóbil en Ucrania (en aquel entonces, la Unión Soviética), sufrió una explosión masiva que liberó material"]},
    {"id":"s-0773262","ext":1,"kind":"s","tt":"tt0773262","t":["Dexter","Dexter"],"poster":"aOu61W72LN0Nf4GeqwWB1PmQmMI.jpg","backdrop":"nS5ZSmrX92lu1GYAlXZye1mkDfd.jpg","y":2006,"m":45,"h":170,"r":8.6,"audio":["latino","castellano"],"in":["series"],"plats":["sho"],"eps":[12,12,12,12,12,12,12,12],"d":["Full series episodes in the player.","Dexter Morgan, un analista de patrones de salpicaduras de sangre de la Policía Metropolitana de Miami, también lleva una vida secreta como asesino en"]},
    {"id":"s-33043892","ext":1,"kind":"s","tt":"tt33043892","t":["Dexter: Resurrection","Dexter: Resurrección"],"poster":"lZyvtYfG6RMJm3B6sjfJvcTVtFw.jpg","backdrop":"vcpj6rRDS93ImHCLPY8bwBuFGjR.jpg","y":2025,"m":45,"h":43,"r":9,"audio":["latino"],"in":["series"],"plats":["sho"],"eps":[10,10],"d":["Full series episodes in the player.","Dexter Morgan despierta de un coma de diez semanas y, mientras comienza una dolorosa recuperación, se entera de que su hijo Harrison Morgan ha huido a"]},
    {"id":"s-1586680","ext":1,"kind":"s","tt":"tt1586680","t":["Shameless","Shameless"],"poster":"lgVR6tOSO0CcOkCAFpH9cubU2I8.jpg","backdrop":"3w1iNNuMiFVDDUyycJoSAFksjc7.jpg","y":2011,"m":45,"h":27,"r":8.5,"audio":["latino"],"in":["series"],"plats":["sho"],"eps":[12,12,12,12,12,12,12,12,14,12,12],"d":["Full series episodes in the player.","En la peculiar familia Gallagher, Frank, un padre soltero y alcohólico, intenta educar a sus seis inteligentes, salvajes e independientes hijos. Es u"]},
    {"id":"s-11041332","ext":1,"kind":"s","tt":"tt11041332","t":["Yellowjackets","Yellowjackets"],"poster":"5Zr3UpAQ6bQVnjG1VNn9hqJzLRF.jpg","backdrop":"ibFWJDWS8cTO6s2vZVd2uKDm8p.jpg","y":2021,"m":45,"h":206,"r":7.6,"audio":["latino","castellano"],"in":["series"],"plats":["sho"],"eps":[10,9,10,10],"d":["Full series episodes in the player.","Después de un accidente de avión en las profundidades de Ontario, los miembros de un equipo de fútbol femenino son los únicos supervivientes del accid"]},
    {"id":"s-7440726","ext":1,"kind":"s","tt":"tt7440726","t":["Your Honor","Your Honor"],"poster":"eylBw8lpN6d4u8cCF7jDmLl04NE.jpg","backdrop":"t73x5Pb81mIGZR417aeGwbkR520.jpg","y":2020,"m":45,"h":353,"r":7.6,"audio":["latino"],"in":["series"],"plats":["sho"],"eps":[10,10],"d":["Full series episodes in the player.","El juez de Nueva Orleans, Michael Desiato, se ve obligado a enfrentar sus propias convicciones más profundas cuando su hijo se ve involucrado en un go"]},
    {"id":"s-32252772","ext":1,"kind":"s","tt":"tt32252772","t":["Dexter: Original Sin","Dexter: Pecado Original"],"poster":"lk8KJsYInahuD71aqJqjzlln0c1.jpg","backdrop":"7f2bZ9TdBOlnKpdiir8xWDv6yOi.jpg","y":2024,"m":45,"h":251,"r":8.1,"audio":["latino","castellano"],"in":["series"],"plats":["sho"],"eps":[10],"d":["Full series episodes in the player.","En 1991, en Miami, Dexter Morgan pasa de ser estudiante a ser un asesino en serie vengador. Cuando sus impulsos sanguinarios ya no pueden ignorarse, D"]},
    {"id":"s-14186672","ext":1,"kind":"s","tt":"tt14186672","t":["Landman","Landman: Un negocio crudo"],"poster":"hGbYOuUVoxfXa96pmNLFJ9a7U5T.jpg","backdrop":"mh2UczqEXJJVgqohbyZbHTuxwhL.jpg","y":2024,"m":45,"h":166,"r":8.2,"audio":["latino"],"in":["series"],"plats":["ppp"],"eps":[10,10],"d":["Full series episodes in the player.","Ambientada en las proverbiales ciudades en auge del oeste de Texas, se trata de un drama sobre la búsqueda de la fortuna en el mundo de las plataforma"]},
    {"id":"s-13111078","ext":1,"kind":"s","tt":"tt13111078","t":["Lioness","Operaciones Especiales: Lioness"],"poster":"d0r0rxI9UjMVvD5Krc5oET2O0gU.jpg","backdrop":"mU7l9UaEItxHbg2YBNs0sHjoFVY.jpg","y":2023,"m":45,"h":123,"r":7.9,"audio":["latino"],"in":["series"],"plats":["ppp"],"eps":[8,8,8],"d":["Full series episodes in the player.","Cruz Manuelos, una joven infante de marina ruda pero apasionada, es reclutada para unirse al Equipo Lioness Engagement de la CIA para ayudar a acabar"]},
    {"id":"s-16358384","ext":1,"kind":"s","tt":"tt16358384","t":["Tulsa King","Tulsa King"],"poster":"yzRnj5GMZEjiW9xTGkz8cVNyzH9.jpg","backdrop":"mNHRGO1gFpR2CYZdANe72kcKq7G.jpg","y":2022,"m":45,"h":319,"r":7.9,"audio":["latino"],"in":["series"],"plats":["ppp"],"eps":[9,10,10,10],"d":["Full series episodes in the player.","Justo después de ser liberado de prisión después de 25 años, el capo de la mafia de Nueva York, Dwight \"El General\" Manfredi, es exiliado sin contempl"]},
    {"id":"s-31510819","ext":1,"kind":"s","tt":"tt31510819","t":["MobLand","Tierra de mafiosos"],"poster":"xOBnonAeHiZuiTPOLBFMFSPI6jy.jpg","backdrop":"h0OC7ouop8YLwbAVfS3UUE2Lw4T.jpg","y":2025,"m":45,"h":99,"r":8.4,"audio":["latino"],"in":["series"],"plats":["ppp"],"eps":[10,10],"d":["Full series episodes in the player.","El poder está en juego cuando los Harrigan y los Stevenson, dos familias criminales londinenses en guerra, se enfrentan en una batalla de matar o mori"]},
    {"id":"s-4236770","ext":1,"kind":"s","tt":"tt4236770","t":["Yellowstone","Yellowstone"],"poster":"8mPGPuSx8NbSDmjABbEqlja0I96.jpg","backdrop":"ynSOcgDLZfdLCZfRSYZGiTgYJVo.jpg","y":2018,"m":45,"h":262,"r":8.6,"audio":["latino"],"in":["series"],"plats":["ppp"],"eps":[9,10,10,10,14],"d":["Full series episodes in the player.","John Dutton es el propietario del rancho más grande de Estados Unidos. Él y sus hijos entablarán una lucha sin cuartel contra una reserva india y cont"]},
    {"id":"s-8111088","ext":1,"kind":"s","tt":"tt8111088","t":["The Mandalorian","The Mandalorian"],"poster":"iLg3DzrwCDsHNovNaWx5JnQAsiV.jpg","backdrop":"9zcbqSxdsRMZWHYtyCd1nXPr2xq.jpg","y":2019,"m":45,"h":110,"r":8.6,"audio":["latino"],"in":["series"],"plats":["dnp"],"eps":[8,8,8],"d":["Full series episodes in the player.","En el anárquico período tras el hundimiento del Imperio Galáctico, un cazarrecompensas con armadura conocido solo como El Mandaloriano emprende una mi"]},
    {"id":"s-12327578","ext":1,"kind":"s","tt":"tt12327578","t":["Star Trek: Strange New Worlds","Star Trek: Strange New Worlds"],"poster":"5xORQi93Nuyexx1DXv3bjxZOFZ2.jpg","backdrop":"fZJs6xgU9dqIg9phIXjZAZOInzy.jpg","y":2022,"m":45,"h":136,"r":8.1,"audio":["latino"],"in":["series"],"plats":["ppp"],"eps":[10,10,10,10],"d":["Full series episodes in the player.","El capitán Pike, el oficial científico Spock y Number One exploran nuevos mundos alrededor de la galaxia a bordo de la USS Enterprise."]},
    {"id":"s-36849871","ext":1,"kind":"s","tt":"tt36849871","t":["Marshals","Marshals: Una historia de Yellowstone"],"poster":"eYY0w7tyAQrwoAT6fpw8gIxeWhv.jpg","backdrop":"yGJGwt7DdIWTUXuahLfhcH1gi7G.jpg","y":2026,"m":45,"h":297,"r":6.2,"audio":["latino"],"in":["series"],"plats":["ppp"],"eps":[13,6],"d":["Full series episodes in the player.","Kayce Dutton, un ex SEAL de la Marina, deja el rancho Yellowstone para unirse a los U.S. Marshals. Utiliza sus habilidades como vaquero y militar para"]},
    {"id":"s-2934286","ext":1,"kind":"s","tt":"tt2934286","t":["Halo","Halo"],"poster":"m8tW2ssuqib10BUlUZfbYlfqEfd.jpg","backdrop":"flFggscMhUyA9p7P8SbFyn6HPN1.jpg","y":2022,"m":45,"h":327,"r":7.3,"audio":["latino"],"in":["series"],"plats":["ppp"],"eps":[9,8],"d":["Full series episodes in the player.","En el siglo 26, la humanidad tiene que lidiar con una amenaza alienígena conocida como the Covenant (El Pacto). Halo tejerá historias personales reple"]},
    {"id":"s-11712058","ext":1,"kind":"s","tt":"tt11712058","t":["Mayor of Kingstown","Mayor of Kingstown"],"poster":"6rWIip9MZELAA0SKii5WqsBDCYW.jpg","backdrop":"39bifj2FNytJ2m1cqOBcWMTKgmV.jpg","y":2021,"m":45,"h":156,"r":8.1,"audio":["latino"],"in":["series"],"plats":["ppp"],"eps":[10,10,10,10],"d":["Full series episodes in the player.","Ambientada en una pequeña ciudad de Michigan donde la única industria que queda son las cárceles federales, estatales y privadas, la historia sigue a"]},
    {"id":"s-9140554","ext":1,"kind":"s","tt":"tt9140554","t":["Loki","Loki"],"poster":"mLNTzVTF6lREjMWYaCVrhdvnF3C.jpg","backdrop":"q3jHCb4dMfYF6ojikKuHd6LscxC.jpg","y":2021,"m":45,"h":231,"r":8.2,"audio":["latino"],"in":["series"],"plats":["dnp"],"eps":[6,6],"d":["Full series episodes in the player.","Loki es llevado ante la misteriosa organización llamada AVT (Autoridad de Variación Temporal) después de los acontecimientos ocurridos en \"Avengers:"]},
    {"id":"s-18923754","ext":1,"kind":"s","tt":"tt18923754","t":["Daredevil: Born Again","Daredevil: Born Again"],"poster":"7oIWjtR9wf6cZnI6OU6MfzUNJEb.jpg","backdrop":"qrTAc0ZtQ859Qu5O8cixJzNJpQs.jpg","y":2025,"m":45,"h":20,"r":8.1,"audio":["latino"],"in":["series"],"plats":["dnp"],"eps":[9,8],"d":["Full series episodes in the player.","Matt Murdock, un abogado ciego con habilidades super desarrolladas lucha por la justicia desde su ajetreado bufete mientras el antiguo jefe mafioso Wi"]},
    {"id":"s-9253284","ext":1,"kind":"s","tt":"tt9253284","t":["Andor","Andor"],"poster":"e3cWQzBxHK803AbZGjp1feQFgyS.jpg","backdrop":"quCeAmVQHfsdcYkicbxZWVauCVb.jpg","y":2022,"m":45,"h":326,"r":8.6,"audio":["latino"],"in":["series"],"plats":["dnp"],"eps":[12,12],"d":["Full series episodes in the player.","Ambientada cinco años antes de los eventos de la película Rogue One,​ la serie sigue al espía Cassian Andor durante los años de formación de la Alianz"]},
    {"id":"s-9140560","ext":1,"kind":"s","tt":"tt9140560","t":["WandaVision","Bruja Escarlata y Visión"],"poster":"j2VeSZ7tncd2p8z1CeMnxbxK76b.jpg","backdrop":"fSCb3lzRbHknuKD7apdH4RYJLkc.jpg","y":2021,"m":45,"h":258,"r":7.9,"audio":["latino"],"in":["series"],"plats":["dnp"],"eps":[9],"d":["Full series episodes in the player.","Combinando el estilo clásico de las sitcoms con el MCU (Universo Cinematográfico de Marvel), cuenta la historia Wanda Maximoff y Vision, dos seres con"]},
    {"id":"s-16026746","ext":1,"kind":"s","tt":"tt16026746","t":["X-Men '97","X-Men '97"],"poster":"oudLzoZ9vqcH7BQAOAeHeC7bcjT.jpg","backdrop":"jIyEmnBrZtl6SEWyBoMO2hZnzMa.jpg","y":2024,"m":45,"h":163,"r":8.7,"audio":["latino"],"in":["series"],"plats":["dnp"],"eps":[10,9],"d":["Full series episodes in the player.","X-Men '97 vuelve a la icónica época de los años 90, donde los X-Men, un grupo de mutantes que utilizan sus asombrosos poderes para proteger a un mundo"]},
    {"id":"s-10168312","ext":1,"kind":"s","tt":"tt10168312","t":["What If...?","¿Qué pasaría si...?"],"poster":"ebKQ0Lb84EF897UBk3d1KzMO33V.jpg","backdrop":"jnzoh5qoxRLFRIQAxnl6D3RStPC.jpg","y":2021,"m":45,"h":273,"r":7.3,"audio":["latino"],"in":["series"],"plats":["dnp"],"eps":[9,9,8],"d":["Full series episodes in the player.","Inspirándose en los cómics del mismo nombre, cada episodio explora un momento crucial del Universo Cinematográfico Marvel."]},
    {"id":"s-13622776","ext":1,"kind":"s","tt":"tt13622776","t":["Ahsoka","Ahsoka"],"poster":"zcuJsJEhaORzxaz6aRxm66NWgt7.jpg","backdrop":"loDy1LWCkPjECjVTRmyKtOoUpNN.jpg","y":2023,"m":45,"h":75,"r":7.4,"audio":["latino"],"in":["series"],"plats":["dnp"],"eps":[8],"d":["Full series episodes in the player.","Ambientada después de la caída del Imperio, la serie sigue al antiguo caballero Jedi mientras investiga una amenaza que se cierne sobre la galaxia."]},
    {"id":"s-7678620","ext":1,"kind":"s","tt":"tt7678620","t":["Bluey","Bluey"],"poster":"mspONkqgKmRuwc2wOYqs1MdwZNB.jpg","backdrop":"tWdNZ3xuFBhJ2ZoQ9vShNGHTb85.jpg","y":2018,"m":45,"h":59,"r":9.2,"audio":["latino"],"in":["series"],"plats":["dnp"],"eps":[52,51,50],"d":["Full series episodes in the player.","Bluey es una perrita de seis años incansable. Esta pastor ganadero australiano azul convierte el día a día con su familia en una aventura extraordinar"]},
    {"id":"s-10234724","ext":1,"kind":"s","tt":"tt10234724","t":["Moon Knight","Caballero Luna"],"poster":"5AHnvXfW0mtsm047OP54n4pnV0R.jpg","backdrop":"1uegR4uAxRxiMyX4nQnpzbXhrTw.jpg","y":2022,"m":45,"h":334,"r":7.3,"audio":["latino"],"in":["series"],"plats":["dnp"],"eps":[6],"d":["Full series episodes in the player.","Steven Grant, un amable empleado de una tienda de regalos, sufre pérdidas de memoria y experimenta recuerdos de otra vida. Steven descubre que tiene u"]},
    {"id":"s-8466564","ext":1,"kind":"s","tt":"tt8466564","t":["Obi-Wan Kenobi","Obi-Wan Kenobi"],"poster":"mVHpVzGwhB9NBpyS5j6qJsME7lo.jpg","backdrop":"p3Jmm6d1ShUrJEuU3DYD2K19c66.jpg","y":2022,"m":45,"h":62,"r":7,"audio":["latino"],"in":["series"],"plats":["dnp"],"eps":[6],"d":["Full series episodes in the player.","Tras la destrucción de la República y el ascenso del Imperio, el maestro Jedi Obi-Wan Kenobi debe lidiar con las consecuencias de su mayor derrota: la"]},
    {"id":"s-10160804","ext":1,"kind":"s","tt":"tt10160804","t":["Hawkeye","Ojo de Halcón"],"poster":"3ZcJetFxd8fwJ1I5xsLHCMTAKQo.jpg","backdrop":"uHESULlKh7VSc0MRcqfyIf9Alk4.jpg","y":2021,"m":45,"h":1,"r":7.4,"audio":["subtitulado"],"in":["series"],"plats":["dnp"],"eps":[6],"d":["Full series episodes in the player.","Después del Lapso en Nueva York, el exvengador Clint Burton (alias Ojo de Halcón) debe cumplir una misión aparentemente sencilla: volver con su famili"]},
    {"id":"s-7826376","ext":1,"kind":"s","tt":"tt7826376","t":["Upload","Upload"],"poster":"dfYCwOFeIFxeSghFp8uIze97vkx.jpg","backdrop":"moH3PdysmUl8vrsYVM4l2ZZiRAd.jpg","y":2020,"m":45,"h":92,"r":7.7,"audio":["latino"],"in":["series"],"plats":["amp"],"eps":[10,7,8,4],"d":["Full series episodes in the player.","En un futuro en el que los humanos pueden 'cargarse' a su elección preferida de la otra vida, Nathan se encuentra con su muerte temprana y Nora lo sal"]},
    {"id":"s-6741278","ext":1,"kind":"s","tt":"tt6741278","t":["INVINCIBLE","INVENCIBLE"],"poster":"AdcfiT5FsjUooyP7CrKzEGmP9K1.jpg","backdrop":"9qrroces8C6R9aKr08hACNPVXdZ.jpg","y":2021,"m":45,"h":28,"r":8.7,"audio":["latino"],"in":["series"],"plats":["amp"],"eps":[8,8,8,8],"d":["Full series episodes in the player.","Mark Grayson es un adolescente normal, excepto por el hecho de que su padre es el superhéroe más poderoso del planeta. Poco después de su decimoséptim"]},
    {"id":"s-1190634","ext":1,"kind":"s","tt":"tt1190634","t":["The Boys","The Boys"],"poster":"5kgY14oisiHcJ4zq0Xgq1e97PHm.jpg","backdrop":"bq28ajZaoMyzEIm6REelqyqtEDZ.jpg","y":2019,"m":45,"h":287,"r":8.5,"audio":["latino"],"in":["series"],"plats":["amp"],"eps":[8,8,8,8,8],"d":["Full series episodes in the player.","La serie tiene lugar en un mundo en el que los superhéroes representan el lado oscuro de la celebridad y la fama. Un grupo de vigilantes que se hacen"]},
    {"id":"s-12637874","ext":1,"kind":"s","tt":"tt12637874","t":["Fallout","Fallout"],"poster":"uNctKf62RRL8RKPTrdyFrcttwT2.jpg","backdrop":"coaPCIqQBPUZsOnJcWZxhaORcDT.jpg","y":2024,"m":45,"h":349,"r":8.3,"audio":["latino"],"in":["series"],"plats":["amp"],"eps":[8,8],"d":["Full series episodes in the player.","Basada en una de las mayores sagas de videojuegos de todos los tiempos, Fallout es la historia de unos privilegiados y unos desposeídos en un mundo en"]},
    {"id":"s-15571732","ext":1,"kind":"s","tt":"tt15571732","t":["Agatha All Along","Agatha, ¿quién si no?"],"poster":"nbkbguUUNWQZygVJKjODyELBQk9.jpg","backdrop":"tYLXJW1sZQU09VWY1BhSVPKGIwc.jpg","y":2024,"m":45,"h":132,"r":7.1,"audio":["latino"],"in":["series"],"plats":["dnp"],"eps":[9],"d":["Full series episodes in the player.","Agatha Harkness reúne un aquelarre de brujas y parte hacia la Senda de las Brujas."]},
    {"id":"s-9288030","ext":1,"kind":"s","tt":"tt9288030","t":["Reacher","Reacher"],"poster":"puKRIbG2asaTFHIjJS5sydIW1zB.jpg","backdrop":"pF0qkRsrHkdYadPWY9AMeFZfcwk.jpg","y":2022,"m":45,"h":323,"r":8,"audio":["latino"],"in":["series"],"plats":["amp"],"eps":[8,8,8,8],"d":["Full series episodes in the player.","Cuando el exagente de la Policía Militar Jack Reacher es detenido por un asesinato que no ha cometido, se ve envuelto en una mortífera conspiración ll"]},
    {"id":"s-5875444","ext":1,"kind":"s","tt":"tt5875444","t":["Slow Horses","Slow Horses"],"poster":"jnbQWjyWxcCf6DaGQXC5AACHCYv.jpg","backdrop":"gPQppUnLx9vqPDLz3WwZ2HJsNbt.jpg","y":2022,"m":45,"h":210,"r":8.4,"audio":["latino"],"in":["series"],"plats":["atp"],"eps":[6,6,6,6,6,6],"d":["Full series episodes in the player.","Drama de espías con tintes de comedia negra centrado en las andanzas de un incompetente equipo de agentes del MI5 y en su jefe, el irreverente Jackson"]},
    {"id":"s-11247158","ext":1,"kind":"s","tt":"tt11247158","t":["The Legend of Vox Machina","La leyenda de Vox Machina"],"poster":"zaupUro1dIxKE4GyikKDyxNU6Tu.jpg","backdrop":"qCGwPCwlSiLdlYinzy9rSQDjQX1.jpg","y":2022,"m":45,"h":280,"r":8.4,"audio":["latino"],"in":["series"],"plats":["amp"],"eps":[12,12,12,12],"d":["Full series episodes in the player.","Son un hatajo de pendencieros inadaptados reconvertidos en mercenarios. A Vox Machina le interesa más el dinero fácil y la cerveza barata que proteger"]},
    {"id":"s-13159924","ext":1,"kind":"s","tt":"tt13159924","t":["Gen V","Generación V"],"poster":"fLJzwWk28vRrNQIvIXUSU5YBdT5.jpg","backdrop":"tldMHeR7UnihV5ffrxxM8cDhbtT.jpg","y":2023,"m":45,"h":105,"r":7.6,"audio":["latino"],"in":["series"],"plats":["amp"],"eps":[8,8],"d":["Full series episodes in the player.","En la única universidad para superhéroes de Estados Unidos, los estudiantes superdotados ponen a prueba sus límites morales, compitiendo por la clasif"]},
    {"id":"s-14688458","ext":1,"kind":"s","tt":"tt14688458","t":["Silo","Silo"],"poster":"s4yRu8IRcMLbfoUsO4q9Yuci4F0.jpg","backdrop":"4XccmjsOmQZw8S2iW1wvlvmb5v1.jpg","y":2023,"m":45,"h":205,"r":8.1,"audio":["latino"],"in":["series"],"plats":["atp"],"eps":[10,10,10],"d":["Full series episodes in the player.","En un futuro ruinoso y tóxico, existe una comunidad en un gigantesco silo subterráneo que alcanza cientos de pisos de profundidad. Allí, las personas"]},
    {"id":"s-7631058","ext":1,"kind":"s","tt":"tt7631058","t":["The Lord of the Rings: The Rings of Power","El Señor de los Anillos: Los Anillos de Poder"],"poster":"suvlZfDAoq5vfVUrfb468KJhFlL.jpg","backdrop":"achmETPRJZc9QVXsMPgHwYEyNar.jpg","y":2022,"m":45,"h":293,"r":6.8,"audio":["latino"],"in":["series"],"plats":["amp"],"eps":[8,8,8],"d":["Full series episodes in the player.","Un reparto coral de personajes —unos conocidos y otros nuevos— debe afrontar la reaparición del mal en la Tierra Media. Desde las profundidades más os"]},
    {"id":"s-7462410","ext":1,"kind":"s","tt":"tt7462410","t":["The Wheel of Time","La rueda del tiempo"],"poster":"2KsxHDAiBABc2v99DGmXiVy4RoG.jpg","backdrop":"1P3QtW1IkivqDrKbbwuR0zCYIf8.jpg","y":2021,"m":45,"h":17,"r":7.2,"audio":["latino"],"in":["series"],"plats":["amp"],"eps":[8,8,8],"d":["Full series episodes in the player.","Ambientada en un mundo de fantasía donde la magia existe, pero solo unos pocos pueden acceder a ella, una mujer llamada Moiraine conoce a cinco hombre"]},
    {"id":"s-9794044","ext":1,"kind":"s","tt":"tt9794044","t":["Citadel","Citadel"],"poster":"tHVDujX5C7HnUPC4ybOZLdbp99M.jpg","backdrop":"mce2ZupMnD6fmIT5AcpriP3zNTA.jpg","y":2023,"m":45,"h":150,"r":6.2,"audio":["latino"],"in":["series"],"plats":["amp"],"eps":[6,7],"d":["Full series episodes in the player.","Hace ocho años, Citadel, agencia de espionaje global e independiente, fue destruida por una nueva organización, Manticore. Con la memoria borrada, los"]},
    {"id":"s-11743610","ext":1,"kind":"s","tt":"tt11743610","t":["The Terminal List","LA LISTA FINAL"],"poster":"mrdpavkKMA5tySLaYk1UplTvQQp.jpg","backdrop":"2qS2LGqsAyT1NEDeIj24Hp2IR10.jpg","y":2022,"m":45,"h":304,"r":7.9,"audio":["latino"],"in":["series"],"plats":["amp"],"eps":[8,8],"d":["Full series episodes in the player.","El comandante James Reece quiere venganza, mientras investiga las misteriosas fuerzas que hay tras la muerte de todo su pelotón. Ya lejos de la estruc"]},
    {"id":"s-7203552","ext":1,"kind":"s","tt":"tt7203552","t":["The Morning Show","The Morning Show"],"poster":"b1CJ2jJn1R2aCZEj2cUkEwdPoUQ.jpg","backdrop":"uMsTtNaUEWOE2q64m8zthBIMgen.jpg","y":2019,"m":45,"h":347,"r":8.1,"audio":["latino","castellano"],"in":["series"],"plats":["atp"],"eps":[10],"d":["Full series episodes in the player.","Una mirada al interior de la vida de las personas que ayudan a Estados Unidos a despertarse cada mañana, explorando los desafíos únicos que enfrentan"]},
    {"id":"s-15677150","ext":1,"kind":"s","tt":"tt15677150","t":["Shrinking","Terapia sin filtro"],"poster":"1paLVdoniAR45emRMlOTGnZG0F7.jpg","backdrop":"hI9z1UuNhBthvkm3iJ8m3zv43Pf.jpg","y":2023,"m":45,"h":163,"r":8.2,"audio":["latino"],"in":["series"],"plats":["atp"],"eps":[10,12,11],"d":["Full series episodes in the player.","Jimmy trata de asimilar la muerte de su esposa mientras ejerce de padre, amigo y terapeuta. Decide cambiar su forma de ser con la gente y volverse una"]},
    {"id":"s-22202452","ext":1,"kind":"s","tt":"tt22202452","t":["Pluribus","Pluribus"],"poster":"stkYbERuo2YYuay37rYaE41Izyu.jpg","backdrop":"ulm1ex4JFYJByyaPyqTr47MFyEQ.jpg","y":2025,"m":45,"h":270,"r":7.9,"audio":["latino"],"in":["series"],"plats":["atp"],"eps":[9],"d":["Full series episodes in the player.","La persona más desgraciada de la Tierra tiene que salvar al mundo de la felicidad."]},
    {"id":"s-0804484","ext":1,"kind":"s","tt":"tt0804484","t":["Foundation","Fundación"],"poster":"wSUYYcMMNtob0qslOwA0PAcqH0J.jpg","backdrop":"7NNNXo0qG2SqH4JoG7GPvJ2hzes.jpg","y":2021,"m":45,"h":291,"r":7.6,"audio":["latino"],"in":["series"],"plats":["atp"],"eps":[10,10,10],"d":["Full series episodes in the player.","Basada en la fascinante obra de Isaac Asimov, Foundation gira en torno a un grupo de exiliados en el ocaso del Imperio Galáctico y su afán por salvar"]},
    {"id":"s-19231492","ext":1,"kind":"s","tt":"tt19231492","t":["Dark Matter","Materia oscura"],"poster":"2JWIUUGf8AfEYNtCjxwMS79JUqw.jpg","backdrop":"wFEAy4xRes1eeclsu7Z73Vzz7ET.jpg","y":2024,"m":45,"h":102,"r":7.6,"audio":["latino"],"in":["series"],"plats":["atp"],"eps":[9,10],"d":["Full series episodes in the player.","Jason Dessen acaba en una versión alternativa de su vida. Para volver con su auténtica familia, se embarca en un tortuoso viaje para salvarla del enem"]},
    {"id":"s-11280740","ext":1,"kind":"s","tt":"tt11280740","t":["Severance","Separación"],"poster":"wrZjYKxObEaWZmjB7scQMYo40o8.jpg","backdrop":"ixgFmf1X59PUZam2qbAfskx2gQr.jpg","y":2022,"m":45,"h":274,"r":8.6,"audio":["latino"],"in":["series"],"plats":["atp"],"eps":[9,10],"d":["Full series episodes in the player.","Mark Scout dirige un equipo en Lumon Industries cuyos empleados se han sometido a un procedimiento quirúrgico que separa sus recuerdos entre trabajo y"]},
    {"id":"s-10986410","ext":1,"kind":"s","tt":"tt10986410","t":["Ted Lasso","Ted Lasso"],"poster":"6YUzArR2TElmGMj1HmnnfVlgunL.jpg","backdrop":"4bG49jVR7NrCNQjahDUsDqvIwle.jpg","y":2020,"m":45,"h":340,"r":8.7,"audio":["latino"],"in":["series"],"plats":["atp"],"eps":[10,12,12,10],"d":["Full series episodes in the player.","Un ingenuo entrenador de fútbol americano decide probar suerte en un club de fútbol inglés, pero su inexperiencia despierta recelo y desdén entre juga"]},
    {"id":"s-17677860","ext":1,"kind":"s","tt":"tt17677860","t":["Presumed Innocent","Presunto inocente"],"poster":"tSBeMzdbfZuifTwaQGl6ngNhxZh.jpg","backdrop":"qzi8rTS2KpkrYNWxC1tt7xkRlTY.jpg","y":2024,"m":45,"h":83,"r":7.7,"audio":["latino"],"in":["series"],"plats":["atp"],"eps":[8],"d":["Full series episodes in the player.","Un asesinato horrible trastoca a la Fiscalía de Chicago cuando uno de los suyos es sospechoso del crimen. El acusado deberá luchar por mantener unida"]},
    {"id":"s-15203646","ext":1,"kind":"s","tt":"tt15203646","t":["Bad Monkey","Mono malo"],"poster":"1O9U18Qk11DQ57GBEQw79JC2kTh.jpg","backdrop":"yj8g84iczcJVg3zCxVGpfdEMMxg.jpg","y":2024,"m":45,"h":248,"r":7.4,"audio":["castellano","latino"],"in":["series"],"plats":["atp"],"eps":[10,10],"d":["Full series episodes in the player.","Un detective convertido en inspector de restaurantes en el sur de Florida se ve arrastrado a un mundo de codicia y corrupción cuando un turista encuen"]},
    {"id":"s-7772588","ext":1,"kind":"s","tt":"tt7772588","t":["For All Mankind","Para toda la humanidad"],"poster":"ShJbUinyrpRBEAGxxeWkNaGV5o.jpg","backdrop":"9OQ5BIITkJwRJo9JA6AlCfJIGBQ.jpg","y":2019,"m":45,"h":337,"r":8.1,"audio":["latino"],"in":["series"],"plats":["atp"],"eps":[10,10,10,10,10],"d":["Full series episodes in the player.","Imagina un mundo donde la carrera espacial global nunca terminó. Entra en un cautivante \"qué pasaría si\" en la historia, donde el programa espacial de"]}
  ];
  const TMDB_IMG = 'https://image.tmdb.org/t/p/';
  const picNew = (f, wide) => '<img src="' + TMDB_IMG + (wide ? 'w1280/' + f.backdrop : 'w500/' + f.poster) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">';
  const playerBase = f => (f.kind === 's' ? 'https://playlatinsrc.co/serial/' : 'https://playlatinsrc.co/movie/') + f.tt;
  const playerUrl = (f, lang) => f.kind === 's' ? playerBase(f) + '?s=1&e=1' : playerBase(f) + '?lang=' + (lang || 'latino');
  const AUDIO_LBL = { latino: 'Latino', castellano: 'Castellano', subtitulado: 'Subtitulado' };
  const audioLbl = f => (f.audio || []).map(a => AUDIO_LBL[a] || a).join(' · ') || 'Latino';
  const posterNew = f => '<a class="mvC mvNew" href="' + esc(playerUrl(f, 'latino')) + '" target="_blank" rel="noopener noreferrer" data-ext="' + esc(f.id) + '"><span class="mvA" style="--h:' + f.h + '"><b>' + esc(pick(f.t)) + '</b><i>' + (f.kind === 's' ? t('Series', 'Serie') : f.y) + '</i>' + picNew(f, false) + '<em class="mvY">' + (f.kind === 's' ? 'Serie' : f.y) + '</em></span><strong>' + esc(pick(f.t)) + '</strong><small>' + esc(f.kind === 's' ? t('Series', 'Serie') + ' · ' + (f.eps?.length || 1) + ' ' + t('seasons', 'temporadas') : (audioLbl(f) + ' · ' + f.y)) + '</small></a>';
  const ROWS = [['new', ['Every new release of 2026, latest first', 'Todos los estrenos de 2026, los más nuevos primero']], ['hit', ['The big ones of 2026', 'Las más famosas de 2026']], ['es', ['In Spanish', 'En español']], ['kids', ['For the kids', 'Para los niños']], ['scary', ['Horror', 'De terror']]];
  const rowNew = (name, list) => '<div class="kwHead kwOut mvNewHead"><h3>' + esc(name) + '</h3></div><div class="mvR mvNewRow">' + list.map(posterNew).join('') + '</div>';
  const TALK = [['No words', 'Sin palabras'], ['Silent, signs in English', 'Muda, letreros en inglés'], ['In English', 'En inglés']];
  const ICON = { play: '<path d="M8 5v14l11-7z" fill="currentColor"/>', back: '<path d="M15 5l-7 7 7 7"/>', tv: '<path d="M3 16V5h18v11M6 21l6-7 6 7z" />', look: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', out: '<path d="M14 5h5v5M19 5l-8 8M10 6H6.500A1.500 1.500 0 0 0 5 7.500v10A1.500 1.500 0 0 0 6.500 19h10a1.500 1.500 0 0 0 1.500-1.500V14"/>' }, ic = n => '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + '</svg>';
  const KEY = 'kw.movies.v1'; let seen = {}; try { seen = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) {} const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (_) {} };

  /* ---------- the page ---------- */
  const view = document.createElement('section'); view.className = 'view'; view.id = 'v-movies'; view.setAttribute('aria-label', 'Movies'); main.appendChild(view);
  const tab = document.createElement('button'); tab.dataset.v = 'movies'; tab.setAttribute('aria-selected', 'false'); tab.textContent = 'Movies'; nav.appendChild(tab); tab.addEventListener('click', () => { if (typeof selectView === 'function') selectView('movies'); });
  const pic = (f, w) => f.art ? '<img src="' + ART + encodeURIComponent(f.art) + '?width=' + (w || (f.wide ? 960 : 500)) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"' + (f.pos ? ' style="object-position:' + f.pos + ' 50%"' : '') + '>' : '';
  const len = f => f.m < 60 ? f.m + ' min' : Math.floor(f.m / 60) + ' h ' + (f.m % 60 ? f.m % 60 + ' min' : '');
  const left = f => { const s = seen[f.id]; return s && s.d ? Math.max(2, Math.min(100, s.t / s.d * 100)) : 0; };
  const nativePoster = f => '<button class="mvC" data-film="' + f.id + '"><span class="mvA" style="--h:' + f.h + '"><b>' + esc(pick(f.t)) + '</b><i>' + f.y + '</i>' + pic(f) + (f.age ? '<em>' + f.age + '+</em>' : '') + (left(f) ? '<u style="width:' + left(f) + '%"></u>' : '') + '</span><strong>' + esc(pick(f.t)) + '</strong><small>' + len(f) + ' · ' + pick(TALK[f.talk]) + '</small></button>';
  function poster(f) {
    if (f.ext) return posterNew(f);
    if (!hasPicker()) return nativePoster(f);
    const label = t('AirPlay ', 'AirPlay para ') + pick(f.t);
    return '<div class="mvQuick">' + nativePoster(f) + '<button type="button" class="mvCastNow" data-cast-film="' + f.id + '" aria-label="' + esc(label) + '">' + ic('tv') + 'AirPlay</button></div>';
  }
  const row = (name, list) => list.length ? '<div class="kwHead kwOut"><h3>' + esc(name) + '</h3></div><div class="mvR">' + list.map(poster).join('') + '</div>' : '';
  const SITES = [['Tubi', 'https://tubitv.com/', ['Free, with ads', 'Gratis, con anuncios']], ['Pluto TV', 'https://pluto.tv/', ['Free, with ads', 'Gratis, con anuncios']], ['ViX', 'https://vix.com/es-es', ['In Spanish, part of it free', 'En español, una parte gratis']], ['Plex', 'https://watch.plex.tv/on-demand', ['Free, with ads', 'Gratis, con anuncios']]];
  const inCR = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone === 'America/Costa_Rica'; } catch (_) { return true; } };
  let term = '';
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
    [['Disney+, Prime Video & Apple TV+ — movies (2025–2026)', 'Disney+, Prime Video y Apple TV+ — películas (2025–2026)'], f => f.kind !== 's' && (f.plats.includes('dnp') || f.plats.includes('amp') || f.plats.includes('atp'))]
  ];
  const ALL_NEW_SECTIONS = [
    [['All 2026 movies, newest first', 'Películas de 2026 — las más nuevas primero'], f => f.kind !== 's' && f.y === 2026],
    [['Popular 2025 movies', 'Películas 2025 populares'], f => f.kind !== 's' && f.y === 2025]
  ];
  function paint() {
    const all = new Map([...F, ...NEW].map(f => [f.id, f]));
    const star = NEW.find(f => f.id === 'n-doomsday') || NEW.find(f => f.audio.includes('latino')) || NEW[0], going = Object.entries(seen).filter(([k, s]) => all.has(k) && s?.t >= 5).sort((a, b) => b[1].at - a[1].at).map(([k]) => all.get(k)).slice(0, 8);
    view.innerHTML = '<div class="kwWrap mvW"><div class="kwHi"><p>' + t('2025 & 2026 movies, plus top series on Netflix, HBO, Showtime and more', 'Películas de 2025 y 2026, y series populares en Netflix, HBO, Showtime y más') + '</p><h2>' + t('Movies', 'Películas') + '</h2></div><div id="mvOn"></div>'
      + '<a class="mvHero" href="' + esc(playerUrl(star)) + '" target="_blank" rel="noopener noreferrer" data-ext="' + esc(star.id) + '">' + picNew(star, true) + '<span><b>' + esc(pick(star.t)) + '</b><small>' + esc(pick(star.d)) + '</small><i>' + ic('play') + t('Watch full movie here', 'Ver película completa aquí') + '</i></span></a>'
      + SERIES_SECTIONS.concat(MOVIE_SECTIONS, ALL_NEW_SECTIONS).map(([n, fn]) => rowNew(pick(n), NEW.filter(fn))).join('') + '<p class="mvWatchNote" style="margin:6px 4px 0">' + t('Popular titles on each service, played through external players rather than the official apps. Only 2025 and 2026 movies are listed.', 'Títulos populares de cada servicio, reproducidos en reproductores externos y no en las apps oficiales. Solo se muestran películas de 2025 y 2026.') + '</p>'
      + '<div class="kwHead kwOut"><h3>' + t('Looking for another movie?', '¿Buscas otra película?') + '</h3></div><form class="mvS" role="search"><p>' + t('Type its name and see which official service has it in your country.', 'Escribe el nombre y mira en qué servicio oficial está en tu país.') + '</p><label>' + ic('look') + '<input type="search" name="q" enterkeyhint="search" autocomplete="off" maxlength="80" placeholder="' + t('Name of the movie', 'Nombre de la película') + '" aria-label="' + t('Name of the movie', 'Nombre de la película') + '" value="' + esc(term) + '"></label><div class="mvG"><button class="mvB gold" data-find="where">' + t('Where is it?', '¿Dónde está?') + '</button><button class="mvB" data-find="tubi">' + t('Search free on Tubi', 'Buscar gratis en Tubi') + '</button></div><div class="mvF"></div></form><div class="mvL">' + SITES.map(s => '<a href="' + s[1] + '" target="_blank" rel="noopener"><b>' + s[0] + '</b><small>' + pick(s[2]) + '</small>' + ic('out') + '</a>').join('') + '</div><p class="mvN">' + t('Those services open in their own app or page. AirPlay support depends on the service.', 'Esos servicios se abren en su propia app o página. La compatibilidad con AirPlay depende del servicio.') + '</p></div>';
    paintOn();
  }
  view.addEventListener('submit', e => { e.preventDefault(); const q = view.querySelector('[name=q]').value.trim(), b = e.submitter?.dataset.find || 'where'; if (!q) { view.querySelector('[name=q]').focus(); return; } open(b === 'tubi' ? 'https://tubitv.com/search/' + encodeURIComponent(q) : 'https://www.justwatch.com/' + (inCR() ? 'cr/buscar' : 'us/search') + '?q=' + encodeURIComponent(q), '_blank', 'noopener'); });
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  view.addEventListener('input', e => { if (e.target.name !== 'q') return; term = e.target.value; const q = plain(term.trim()), hit = q.length > 1 ? NEW.filter(f => plain(f.t.join(' ')).includes(q)).slice(0, 12) : []; view.querySelector('.mvF').innerHTML = hit.length ? '<p>' + t('Here in the app', 'Aquí en la app') + '</p><div class="mvR">' + hit.map(posterNew).join('') + '</div>' : ''; });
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
    cast(); // retain the original tap, even before metadata arrives
  });
  // a poster whose picture does not arrive keeps its own drawn cover
  for (const n of ['error', 'load']) document.addEventListener(n, e => { const i = e.target; if (i.tagName === 'IMG' && i.closest?.('.mvA,.mvHero')) i.classList.add(n === 'load' ? 'in' : 'no'); }, true);
  document.addEventListener('click', e => { const a = e.target.closest?.('[data-ext]'); if (a) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; e.preventDefault(); const f = NEW.find(x => x.id === a.dataset.ext); if (f) playExt(f); return; } const b = e.target.closest?.('[data-film]'); if (b && by[b.dataset.film]) play(by[b.dataset.film]); });

  /* ---------- the player ---------- */
  const box = document.createElement('div'); box.id = 'mvP'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.hidden = true;
  box.innerHTML = '<div class="mvT"><button class="mvK" data-m="back">' + ic('back') + '</button><b></b><div class="mvFrameHead" hidden><p class="mvFrameTrade" aria-live="polite"></p><button type="button" class="mvReturn" data-m="return" hidden></button><a class="mvFrameOpen" target="_blank" rel="noopener noreferrer"></a></div><button type="button" class="mvK mvFold" data-m="fold"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M12 12h7v5h-7z" fill="currentColor"/></svg><span></span></button><button class="mvK tv" data-m="tv">' + ic('tv') + '<span></span></button><button type="button" class="mvK mvStop" data-m="stop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18L18 6"/></svg></button></div><div class="mvV"><video playsinline webkit-playsinline x-webkit-airplay="allow" controls preload="auto"></video><iframe class="mvFrame" allowfullscreen title="" referrerpolicy="no-referrer" loading="lazy" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" sandbox="allow-scripts allow-same-origin allow-forms allow-presentation" hidden></iframe><p class="mvFrameFb" hidden></p><div class="mvM" hidden></div></div><div class="mvI"></div><dialog class="mvAir" aria-labelledby="mvAirTitle"></dialog>';
  document.body.appendChild(box); const video = box.querySelector('video'), msg = box.querySelector('.mvM'); video.disableRemotePlayback = false;
  let frame = box.querySelector('.mvFrame');
  const frameHead = box.querySelector('.mvFrameHead'), frameTrade = box.querySelector('.mvFrameTrade'), frameOpen = box.querySelector('.mvFrameOpen'), frameFb = box.querySelector('.mvFrameFb');
  let frameOn = false, frameTimer = 0, frameTurn = 0, frameHref = '';
  let film = null, at = 0, turn = 0, wait = 0, saved = 0, near = null, resume = 0, viaPlain = false;
  let externalAir = false, folded = false, framePlaying = false, frameDuration = 0, pendingSeek = 0, pickerUntil = 0;
  let resumeRouteUntil = 0, background = null, pauseByUser = false, controlTouch = 0, lostTV = false;
  let wake = null, awakeWanted = false, wakePending = false;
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
    mark(true); dismissAir(); fold(true); paint();
  }
  function restore() {
    if (!film) return;
    openPlayer(); info(); paintOn();
  }
  function wantsTV() {
    return onTV() || video.remote?.state === 'connecting' || (pickerUntil > Date.now() && nativeActive());
  }
  function wakeLabel() {
    if (!air.open) return;
    const key = air.querySelector('[data-m="awake"]');
    if (!key) return;
    key.setAttribute('aria-pressed', String(!!wake && !wake.released));
    key.textContent = wake && !wake.released ? t('Allow auto-lock', 'Permitir bloqueo automático') :
      t('Keep screen on for mirroring', 'Mantener pantalla activa al duplicar');
  }
  async function screenOn(want) {
    awakeWanted = !!want;
    if (!want || document.hidden || onTV()) {
      const old = wake; wake = null;
      try { await old?.release(); } catch (_) {}
    } else if (!wakePending && (!wake || wake.released) && navigator.wakeLock?.request) {
      wakePending = true;
      try {
        const lock = await navigator.wakeLock.request('screen');
        if (awakeWanted && !document.hidden && !onTV()) {
          wake = lock; lock.addEventListener('release', wakeLabel);
        } else await lock.release();
      } catch (_) {
        awakeWanted = false;
        const tip = air.querySelector('.mvWakeInfo');
        if (tip) tip.textContent = t('Screen lock is controlled by this device.', 'Este dispositivo controla el bloqueo de pantalla.');
      } finally { wakePending = false; }
    }
    wakeLabel();
  }
  /* The TV opens the film by itself, straight from its address, and many TVs give up when that address sends them somewhere else. So the phone finds out first on which archive.org machine the file really is. */
  const REAL = 'kw.movies.real', real = new Map(); try { for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(REAL)) || {})) if (v.at > Date.now() - 216e5) real.set(k, v); } catch (_) {}
  const asking = new Map(); function find(s) { if (real.has(s)) return Promise.resolve(real.get(s).u); if (asking.has(s)) return asking.get(s); const [item, ...rest] = s.split('/'), p = fetch('https://archive.org/metadata/' + encodeURIComponent(item), { credentials: 'omit', referrerPolicy: 'no-referrer', signal: window.AbortSignal?.timeout?.(8000) }).then(r => r.ok ? r.json() : null).then(m => { if (!m?.dir || !/^[\w.-]+\.archive\.org$/.test(m.server || '') || !m.files?.some(f => f.name === rest.join('/'))) return ''; const u = 'https://' + m.server + m.dir + '/' + path(rest.join('/')); real.set(s, { u, at: Date.now() }); try { localStorage.setItem(REAL, JSON.stringify(Object.fromEntries(real))); } catch (_) {} return u; }).catch(() => '').finally(() => asking.delete(s)); asking.set(s, p); return p; }
  const nativeActive = () => !!film && (!frameOn || handoff) && !!video.getAttribute('src');
  const onTV = () => nativeActive() && !!(video.webkitCurrentPlaybackTargetIsWireless || video.remote?.state === 'connected');
  const hasPicker = () => typeof video.webkitShowPlaybackTargetPicker === 'function';
  const canTV = () => hasPicker() || typeof video.remote?.prompt === 'function';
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
    const embedded = frameOn && !handoff;
    box.classList.toggle('mvFrameOn', embedded);
    frame.hidden = !embedded;
    updateTVButton();
    video.hidden = embedded;
    if (embedded) say('');
    frameHead.hidden = !frameOn;
    frameTrade.textContent = handoff ? (onTV() ? t('Connected to TV', 'Conectada a la TV') : t('Playing in the device player', 'Reproducción en el dispositivo'))
      : t('Start the movie, then choose AirPlay.', 'Inicia la película y luego elige AirPlay.');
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
      frameFb.innerHTML = '<a href="' + esc(frameHref) + '" target="_blank" rel="noopener noreferrer">' + esc(t('Nothing here? Open it in a new tab', '¿No carga? Ábrela en otra pestaña')) + '</a>';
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
    if (this !== frame || !frameOn) return;
    clearTimeout(frameTimer); frameFb.hidden = true;
    askSource();
  }
  frame.addEventListener('load', frameLoaded);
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
      + (SHOW_UNOFFICIAL && !film?.official ? '<div class="mvWatchUnofficial"><h4>' + t('Other sources (external)', 'Otras fuentes') + '</h4><p class="mvWatchNote">' + t('External index — we do not host or verify licenses.', 'Índice externo — no alojamos ni verificamos licencias.') + '</p><div class="mvProviderRow" data-tier="unofficial">' + watchList('unofficial') + '</div></div>' : '')
      + '<p class="mvWatchExternal">' + t("Playback happens on the provider's site. Pop-ups come from them, not from this app.", 'La reproducción ocurre en el sitio del proveedor. Las ventanas emergentes vienen de ese sitio, no de esta app.') + '</p></section>';
  }
  function refreshWatchDirectory() { const old = box.querySelector('.mvWatch'); if (old && film) old.outerHTML = watchDirectory(); }
  function info(note) {
    const f = film; if (!f) return; if (f.ext) { infoExt(note); return; } const others = F.filter(x => x !== f && x.in.some(k => f.in.includes(k))).slice(0, 8), s = seen[f.id];
    box.querySelector('.mvT b').textContent = pick(f.t); box.querySelector('[data-m=back]').setAttribute('aria-label', t('Back', 'Volver')); updateTVButton();
    if (frameOn) syncFrameUI();
    box.querySelector('.mvI').innerHTML = '<div class="mvW2"><h2>' + esc(pick(f.t)) + '</h2><p class="mvX">' + [f.y, len(f), pick(TALK[f.talk]), f.age ? t('Age ', 'Edad ') + f.age + '+' : '', '≈ ' + f.mb + ' MB'].filter(Boolean).join(' · ') + '</p><button class="mvB gold big" data-m="tv">' + ic('tv') + (onTV() && !tv?.failed ? t('Playing on the TV · change', 'Se ve en la TV · cambiar') : tvLabel()) + '</button><p class="mvN" id="mvTip" role="status">' + (note || t('The phone and the TV must be on the same Wi-Fi.', 'El teléfono y la TV tienen que estar en el mismo Wi-Fi.')) + '</p>' + tvDetails() + (s && s.t > 20 ? '<button class="mvB" data-m="zero">' + t('Start from the beginning', 'Empezar desde el principio') + '</button>' : '') + '<p class="mvD">' + esc(pick(f.d)) + '</p>' + watchDirectory() + '<p class="mvN">' + (f.by ? '© ' + f.by : pick(PD)) + ' · archive.org</p>' + (others.length ? '<h3>' + t('More like this', 'Más como esta') + '</h3><div class="mvR">' + others.map(poster).join('') + '</div>' : '') + '</div>';
  }
  let extLang = 'latino', extS = 1, extE = 1;
  const extHref = f => f.kind === 's' ? playerBase(f) + '?s=' + extS + '&e=' + extE : playerUrl(f, extLang);
  function extControls(f) {
    if (f.kind !== 's') {
      const langs = ['latino', 'castellano', 'subtitulado'].filter(l => (f.audio || []).includes(l));
      if (!langs.length) langs.push('latino');
      return '<div class="mvAudio" role="group" aria-label="' + t('Audio language', 'Idioma de audio') + '">' + langs.map(l => '<button type="button" data-ext-lang="' + l + '" aria-pressed="' + (extLang === l) + '">' + AUDIO_LBL[l] + '</button>').join('') + '</div>';
    }
    const eps = f.eps || [10], si = Math.min(Math.max(extS - 1, 0), eps.length - 1), curN = eps[si] || 1;
    let sOpts = '', eOpts = '';
    for (let i = 1; i <= eps.length; i++) sOpts += '<option value="' + i + '"' + (i === extS ? ' selected' : '') + '>' + t('Season ', 'Temporada ') + i + '</option>';
    for (let e = 1; e <= curN; e++) eOpts += '<option value="' + e + '"' + (e === extE ? ' selected' : '') + '>' + t('Episode ', 'Episodio ') + e + '</option>';
    return '<div class="mvEpPick"><label>' + t('Season', 'Temporada') + '<select data-ext-s>' + sOpts + '</select></label><label>' + t('Episode', 'Episodio') + '<select data-ext-e>' + eOpts + '</select></label></div>';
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
    const meta = (f.kind === 's' ? [f.y, t('Series', 'Serie'), (f.eps?.length || 1) + ' ' + t('seasons', 'temporadas'), f.r ? '★ ' + Number(f.r).toFixed(1) : ''] : [f.y, f.m ? len(f) : '', audioLbl(f), f.r ? '★ ' + Number(f.r).toFixed(1) : '']).filter(Boolean).join(' · ');
    const chipBtns = langs.map(l => '<button type="button" data-ext-lang="' + l + '" aria-pressed="' + (extLang === l) + '">' + AUDIO_LBL[l] + '</button>').join('');
    const others = NEW.filter(x => x !== f && x.in.some(k => f.in.includes(k) && k !== 'new')).slice(0, 14);
    box.querySelector('.mvI').innerHTML = '<div class="mvW2"><h2>' + esc(pick(f.t)) + '</h2><p class="mvX">' + esc(meta) + '</p>'
      + '<button type="button" class="mvB gold big" data-m="tv">' + ic('tv') + tvLabel() + '</button>'
      + '<p class="mvN" id="mvTip" role="status">' + (handoff ? t('Use the video controls to change your TV.', 'Usa los controles del video para cambiar de TV.') : t('AirPlay availability depends on the video source.', 'La disponibilidad de AirPlay depende de la fuente del video.')) + '</p>' + tvDetails()
      + extControls(f)
      + '<a class="mvProvider" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer"><span><b>' + t('Open direct player in new tab', 'Abrir reproductor directo en otra pestaña') + '</b><small>playlatinsrc.co · ' + (f.kind === 's' ? 'S' + extS + ' E' + extE : esc(extLang)) + '</small></span>' + ic('out') + '</a>'
      + '<p class="mvWatchNote">' + t('Pop-up windows from the player are blocked by the browser. The player belongs to an external site: press its play button, and if a server fails use the cloud icon to switch servers.', 'El navegador bloquea las ventanas emergentes del reproductor. El reproductor es de un sitio externo: pulsa su botón de play y, si un servidor falla, usa el icono de nube para cambiar.') + '</p>'
      + (note ? '<p class="mvN">' + esc(note) + '</p>' : '')
      + '<p class="mvD">' + esc(pick(f.d)) + '</p>'
      + watchDirectory()
      + (others.length ? '<h3>' + (f.kind === 's' ? t('More series', 'Más series') : t('More movies', 'Más películas')) + '</h3><div class="mvR">' + others.map(posterNew).join('') + '</div>' : '')
      + '</div>';
  }
  function openExtFrame() {
    if (!film || !film.ext) return;
    const langs = ['latino', 'castellano', 'subtitulado'].filter(l => (film.audio || []).includes(l));
    if (!langs.includes(extLang)) extLang = langs[0] || 'latino';
    const href = extHref(film);
    resetSource();
    pendingSeek = seen[film.id]?.t || 0;
    // Give each language and title a distinct window so late messages cannot select a previous movie.
    const nextFrame = frame.cloneNode(false);
    nextFrame.removeAttribute('src');
    frame.replaceWith(nextFrame);
    frame = nextFrame;
    frame.addEventListener('load', frameLoaded);
    frameOn = true; frameHref = href;
    playbackMode();
    frameFb.hidden = true; frameFb.innerHTML = '';
    syncFrameUI();
    frame.hidden = false;
    frame.title = pick(film.t);
    clearTimeout(frameTimer);
    const my = ++frameTurn;
    frameTimer = setTimeout(() => {
      if (!frameOn || my !== frameTurn) return;
      frameFb.innerHTML = '<a href="' + esc(frameHref) + '" target="_blank" rel="noopener noreferrer">' + esc(t('Nothing here? Open the direct player in a new tab', '¿No carga? Abre el reproductor directo en otra pestaña')) + '</a>';
      frameFb.hidden = false;
    }, 8000);
    frame.src = href;
  }
  function playExt(f) {
    if (!f || !f.tt) return;
    try { if (window.KWApp?.playing()) KWApp.toggle(); } catch (_) {}
    if (film === f && (folded || handoff || framePlaying)) {
      restore(); return;
    }
    mark(true);
    if (film !== f) {
      if (f.kind === 's') { extS = 1; extE = 1; }
      const previous = seen[f.id]?.lang;
      extLang = f.audio?.includes(previous) ? previous : (f.audio?.includes('latino') ? 'latino' : f.audio?.[0] || 'latino');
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
  const providerOrigin = 'https://playlatinsrc.co';
  const air = box.querySelector('.mvAir');
  let handoff = false, mediaURL = '', frameTime = 0, pickerTurn = -1;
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
  function resetSource() {
    turn++; clearTimeout(wait); resetRoute(); dismissAir();
    if (handoff) keys(false);
    screenOn(false);
    externalAir = framePlaying = false; frameDuration = pendingSeek = 0;
    background = null; autoPauseAt = 0; pauseByUser = false; controlTouch = 0; lostTV = false;
    handoff = false; mediaURL = ''; frameTime = resume = 0;
    video.pause();
    if (video.hasAttribute('src')) { video.removeAttribute('src'); video.load(); }
  }
  function command(name, args = []) {
    if (!frameOn || !film?.ext || !frameHref.startsWith(providerOrigin + '/movie/')) return;
    frame.contentWindow?.postMessage({type: 'playlatinsrc:command', command: name, args}, providerOrigin);
  }
  function askSource() {
    if (handoff) return;
    command('getSource'); command('getCurrentTime'); if (!frameDuration) command('getDuration');
  }
  function playableSource(data) {
    const raw = typeof data === 'string' ? data : data?.src || data?.url || data?.file;
    if (typeof raw !== 'string' || !/^https:\/\//i.test(raw)) return '';
    try {
      const u = new URL(raw);
      if (u.username || u.password || u.port || !/\.[a-z]{2,}$/i.test(u.hostname)
          || /\.(local|internal|localhost|home|lan)$/i.test(u.hostname)) return '';
      if (!/\.(mp4|m4v|m3u8)$/i.test(u.pathname)) return '';
      if (/\.m3u8$/i.test(u.pathname) && !video.canPlayType('application/vnd.apple.mpegurl')) return '';
      return u.href;
    } catch (_) { return ''; }
  }
  function readFramePosition(pos, duration) {
    if (Number.isFinite(duration) && duration > 0) frameDuration = duration;
    if (Number.isFinite(pos) && pos >= 0 && !pendingSeek) {
      if (pos < 2 && frameTime > 10 && !framePlaying) {
        pendingSeek = frameTime; return;
      }
      frameTime = pos;
    }
  }
  function resumeProvider() {
    if (!pendingSeek) return;
    const target = pendingSeek;
    pendingSeek = 0;
    if (frameDuration && target >= frameDuration - 2) return;
    frameTime = target;
    command('seek', [target]);
  }
  addEventListener('message', e => {
    if (!frameOn || !film?.ext || handoff || e.source !== frame.contentWindow || e.origin !== providerOrigin) return;
    const msg = e.data;
    if (!msg || typeof msg !== 'object') return;
    const payload = msg.data ?? msg.payload;
    const type = msg.type;
    if (type === 'playlatinsrc:sourceused' || type === 'playlatinsrc:ready' || type === 'playlatinsrc:error') {
      mediaURL = ''; framePlaying = false;
      if (frameTime >= 5) { mark(true); pendingSeek = frameTime; }
      frameTime = 0; frameDuration = 0;
      if (type !== 'playlatinsrc:error') askSource();
    } else if (type === 'playlatinsrc:play' || type === 'playlatinsrc:loadedmetadata') {
      if (type === 'playlatinsrc:play') framePlaying = true;
      readFramePosition(msg.currentTime ?? payload?.currentTime, msg.duration ?? payload?.duration);
      resumeProvider(); askSource();
    } else if (type === 'playlatinsrc:pause' || type === 'playlatinsrc:seeked') {
      if (type === 'playlatinsrc:pause') framePlaying = false;
      if (type === 'playlatinsrc:seeked' && Number.isFinite(msg.currentTime ?? payload?.currentTime)) frameTime = pendingSeek = 0;
      readFramePosition(msg.currentTime ?? payload?.currentTime, msg.duration ?? payload?.duration);
      mark(true);
    } else if (type === 'playlatinsrc:ended') {
      const endTime = msg.currentTime ?? payload?.currentTime;
      if (frameDuration && frameTime > 10 && frameTime < frameDuration - 20 &&
          Number.isFinite(endTime) && endTime < frameDuration - 20) {
        // Some providers end a failed stream far short of the movie's duration.
        framePlaying = false; mark(true); pendingSeek = frameTime;
        const tip = box.querySelector('#mvTip');
        if (tip) tip.textContent = t('Player stopped early. Press Play to resume.', 'El video se interrumpió. Pulsa Reproducir para continuar.');
        return;
      }
      framePlaying = false; frameTime = pendingSeek = 0;
      delete seen[film.id]; keep(); screenOn(false);
      if (folded) stopMovie();
      return;
    } else if (type === 'playlatinsrc:timeupdate') {
      const pos = msg.currentTime ?? payload?.currentTime;
      if (pendingSeek && Number.isFinite(pos)) {
        if (Math.abs(pos - pendingSeek) < 3) pendingSeek = 0;
        else { resumeProvider(); return; }
      }
      readFramePosition(pos, msg.duration ?? payload?.duration);
      mark(false);
      return;
    } else if (type === 'playlatinsrc:response') {
      const name = msg.command ?? payload?.command;
      const result = msg.result ?? msg.value ?? payload?.result ?? payload?.value ?? payload;
      if (name === 'getSource') mediaURL = playableSource(result);
      if (name === 'getCurrentTime') {
        readFramePosition(result);
        if (document.hidden) mark(true);
      }
      if (name === 'getDuration') readFramePosition(null, result);
    } else return;
    updateTVButton();
    if (air.open) air.querySelector('[data-m="send"]').hidden = !(mediaURL && hasPicker());
  });
  function useProviderVideo() {
    if (!frameOn || handoff || !mediaURL || !hasPicker()) return;
    mark(true); command('pause'); framePlaying = false;
    handoff = true; resume = frameTime || pendingSeek; pendingSeek = 0; turn++;
    clearTimeout(frameTimer); frameFb.hidden = true;
    infoExt();
    start(mediaURL);
    const my = turn;
    wait = setTimeout(() => { if (my === turn && !tv && handoff && video.readyState < 1 && !document.hidden && !onTV()) restoreFrame(true); }, 18000);
  }
  function restoreFrame(failed) {
    if (!handoff) return;
    mark(true);
    const position = tv?.position || video.currentTime || resume || frameTime || seen[film.id]?.t || 0;
    resetSource();
    infoExt();
    frameTime = position;
    if (position > 0) command('seek', [position]);
    if (failed && !document.hidden && !folded) showAir(t('This source could not open in the Apple player.', 'Esta fuente no se pudo abrir en el reproductor de Apple.'));
    else askSource();
  }

  function tvLabel() {
    if (tv?.failed) return t('Reconnect TV', 'Reconectar TV');
    if (onTV()) return t('Change TV', 'Cambiar TV');
    if (lostTV && !onTV()) return t('Reconnect TV', 'Reconectar TV');
    if (frameOn && !handoff) return t('AirPlay options', 'Opciones de AirPlay');
    if (hasPicker()) return 'AirPlay';
    return canTV() ? t('Watch on TV', 'Ver en la TV') : t('AirPlay help', 'Ayuda de AirPlay');
  }
  function updateTVButton() {
    const button = box.querySelector('.tv');
    const embedded = frameOn && !handoff;
    foldButton.setAttribute('aria-label', folded ? t('Restore movie', 'Ampliar película') : t('Mini player', 'Minirreproductor'));
    foldButton.querySelector('span').textContent = folded ? t('Open', 'Abrir') : '';
    stopButton.setAttribute('aria-label', t('Stop movie', 'Detener película'));
    button.querySelector('span').textContent = tv?.failed || lostTV ? t('Reconnect', 'Reconectar') : onTV() ? t('On TV', 'En la TV') : 'AirPlay';
    button.classList.toggle('on', onTV());
    button.setAttribute('aria-label', !hasPicker() && !onTV() ? t('AirPlay options', 'Opciones de AirPlay') : tvLabel());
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
    if (external) externalAir = true;
    const how = external
      ? t('In Safari, play the movie and open the video full screen. Tap the AirPlay icon in the video controls if shown, then choose your TV.',
          'En Safari, inicia la película y abre el video en pantalla completa. Si ves el icono de AirPlay en los controles, tócalo y elige tu TV.')
      : t('Open this movie in Safari. Start playback and choose AirPlay in the video controls.',
          'Abre esta película en Safari. Inicia el video y elige AirPlay en los controles.');
    air.innerHTML = '<h2 id="mvAirTitle">' + ic('tv') + ' AirPlay</h2>' +
      (reason ? '<p role="status">' + esc(reason) + '</p>' : '') +
      '<button type="button" class="mvB gold big" data-m="send" hidden>' + t('Choose TV', 'Elegir TV') + '</button>' +
      '<p>' + t('Connect both devices to the same Wi-Fi.', 'Conecta ambos dispositivos al mismo Wi-Fi.') + ' ' + how + '</p>' +
      '<p><b>' + t('No AirPlay icon?', '¿No ves el icono de AirPlay?') + '</b> ' +
      t('Control Center → Screen Mirroring shares everything on screen. Keep the movie open and the phone unlocked. For lock-screen playback, use the video’s AirPlay button when available.',
        'Centro de control → Duplicar pantalla comparte toda la pantalla. Deja la película abierta y el teléfono desbloqueado. Para bloquearlo, usa AirPlay en el video si está disponible.') + '</p>' +
      (navigator.wakeLock?.request && !onTV() ? '<button class="mvB big" type="button" data-m="awake"></button><small class="mvWakeInfo" role="status"></small>' : '') +
      (!external && !hasPicker() && canTV() ? '<button class="mvB gold big" type="button" data-m="cast">' + t('Use browser casting', 'Transmitir con el navegador') + '</button>' : '') +
      (external && document.fullscreenEnabled && frame.requestFullscreen ? '<button class="mvB gold big" type="button" data-m="expand">' + t('Full screen', 'Pantalla completa') + '</button>' : '') +
      '<button type="button" class="mvB big" data-m="dismiss">' + t('Back to movie', 'Volver a la película') + '</button>';
    air.querySelector('[data-m="send"]').hidden = !(external && mediaURL && hasPicker());
    if (!air.open) air.showModal();
    wakeLabel();
  }
  function start(u) {
    initialSeek = true;
    video.src = u;
    playVideo();
  }
  function playVideo() {
    const my = turn;
    video.play()?.catch(e => {
      if (my !== turn || !nativeActive()) return;
      if (e.name === 'NotAllowedError') say('<button class="mvGo" data-m="go" aria-label="' + t('Play', 'Reproducir') + '">' + ic('play') + '</button>');
      else if (handoff && !tv && e.name !== 'AbortError') restoreFrame(true);
    });
  }
  function load(n, plain) {
    if (frameOn || !film?.src) return;
    const s = film?.src[n]; at = n; const my = ++turn; clearTimeout(wait);
    if (!s || !navigator.onLine) { turn++; resetRoute(); video.removeAttribute('src'); video.load(); say('<p>' + (navigator.onLine ? t('This movie did not open. Try again in a little while.', 'Esta película no abrió. Intenta de nuevo en un ratito.') : t('No internet. Movies need a connection.', 'No hay internet. Las películas necesitan conexión.')) + '</p><button class="mvB gold" data-m="again">' + t('Try again', 'Intentar de nuevo') + '</button>'); return; }
    say('<i class="mvZ"></i><p>' + (n ? t('That copy did not play. Trying another one…', 'Esa copia no abrió. Probando otra…') : t('Opening…', 'Abriendo…')) + '</p>');
    playbackMode();
    viaPlain = !!plain || !real.has(s); start(viaPlain ? BASE + path(s) : real.get(s).u);
    // Resolve redirects early, but never reload a video under an open picker.
    if (viaPlain && !plain) find(s).then(u => {
      if (u && my === turn && !tv && pickerTurn !== my && !document.hidden && !onTV() && video.remote?.state !== 'connecting'
          && video.readyState < 1 && video.currentTime < 1) { viaPlain = false; start(u); }
    });
    wait = setTimeout(() => {
      if (my !== turn || tv || video.readyState >= 1) return;
      if (wantsTV() || document.hidden) return retryHint();
      next();
    }, 20000);
  }
  const next = () => { if (!viaPlain) load(at, true); else load(at + 1); }; // the same file by the normal address first, then another copy
  function play(f) {
    if (film === f && nativeActive() && !video.error) { restore(); return; }
    mark(true); autoPauseAt = 0; controlTouch = 0;
    if (frameOn) stopFrame();
    try { if (window.KWApp?.playing()) KWApp.toggle(); } catch (_) {}
    background = null; lostTV = pauseByUser = false; screenOn(false); openPlayer();
    film = f; resume = 0; resetRoute(); dismissAir(); info(); box.querySelector('.mvI').scrollTop = 0; load(0); if (navigator.onLine) f.src.slice(1).forEach(s => void find(s));
  }
  // Treat a drastically short runtime as incomplete, even if WebKit fires ended.
  function shortStream() {
    return !film?.ext && film?.m >= 10 && video.duration > 0 && video.duration < film.m * 60 * .5;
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
    const d = native ? (shortStream() ? film.m * 60 : video.duration) : frameDuration;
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
    if (folded) { restore(); return; }
    if (wantsTV() || (lostTV && tv?.started) || (frameOn && !handoff && (externalAir || framePlaying || awakeWanted))) {
      minimize(); return;
    }
    stopMovie();
  }
  function stopMovie() {
    mark(true); dismissAir();
    box.classList.remove('on'); box.hidden = true; document.body.classList.remove('mv-open');
    fold(false);
    if (frameOn) stopFrame(); else resetSource();
    film = null; keys(false);
    paint();
  }
  function paintOn() { const o = view.querySelector('#mvOn'); if (o) o.innerHTML = film && folded && onTV() ? '<button class="mvTv" data-' + (film.ext ? 'ext' : 'film') + '="' + film.id + '">' + ic('tv') + '<span><small>' + t('On the TV', 'En la TV') + '</small><b>' + esc(pick(film.t)) + '</b></span></button>' : ''; }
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
  function tvDetails() {
    let issue = tv?.issue;
    if (!issue) try { issue = sessionStorage.getItem('kw.tv.' + film.id); } catch (_) {}
    const state = frameOn && !handoff ? t('External player. This page cannot see its TV connection.', 'Reproductor externo. Esta página no puede ver su conexión de TV.')
      : onTV() ? t('TV connected', 'TV conectada') : t('No TV connection reported', 'Sin conexión de TV detectada');
    return '<details class="mvN"><summary>' + t('TV status', 'Estado de TV') + '</summary>' + state +
      '<div id="mvIssue">' + esc(issue || '') + '</div></details>';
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
    clearTimeout(route?.timer); route = null; retry = false; pickerTurn = -1; pickerUntil = 0; resumeRouteUntil = 0;
  }
  function resetRoute() {
    clearConnection();
    clearTimeout(tv?.timer); tv = null; initialSeek = false;
  }
  function canResumeTV() {
    return onTV() && !pauseByUser && !video.ended && !window.KWApp?.playing?.() && navigator.audioSession?.state !== 'interrupted';
  }
  function restartStream() {
    // A terminal MediaError needs a fresh load. Keep the same element, URL and time.
    clearTimeout(tv.timer);
    resume = tv.position;
    initialSeek = true;
    video.load();
    if (canResumeTV()) playVideo();
  }
  function retryNetwork() {
    if (!tv?.failed || !tv.allowRetry || tv.retried || video.error?.code !== 2 || !canResumeTV() || navigator.onLine === false) return;
    tv.retried = true;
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
    if (code === 2 && !tv.retried) tv.timer = setTimeout(retryNetwork, 1500);
    updateTVButton();
    const button = box.querySelector('.mvI [data-m="tv"]');
    if (button) button.innerHTML = ic('tv') + tvLabel();
    const tip = box.querySelector('#mvTip');
    if (tip) tip.textContent = reason + '. ' + t('Position saved. Tap Reconnect if playback does not resume.', 'Posición guardada. Toca Reconectar si la película no continúa.');
  }
  addEventListener('online', retryNetwork);
  function retryHint() {
    retry = true;
    const tip = box.querySelector('#mvTip');
    if (tip) tip.textContent = t('If the movie did not start on your TV, tap the TV button to retry.', 'Si la película no empezó en la TV, toca el botón de TV para volver a intentar.');
  }
  function onRoute() {
    if (!nativeActive()) return;
    if (onTV()) {
      if (route) return;
      if (!tv) tv = { position: resume || video.currentTime || seen[film.id]?.t || 0 };
      tv.connectedAt = Date.now();
      restoreCheckpoint();
      clearTimeout(wait);
      const session = route = { from: video.currentTime || 0, started: false };
      const rejoin = lostTV && Date.now() < resumeRouteUntil && video.paused && !pauseByUser && !video.ended;
      resumeRouteUntil = 0;
      lostTV = retry = false; pickerUntil = 0;
      screenOn(false); setPlaybackMode(); keys(true); syncPlayback(true);
      say(''); info(); paintOn();
      const tip = box.querySelector('#mvTip');
      if (tip) tip.textContent = t('TV connected. Use the mini player to browse while the movie plays.', 'TV conectada. Usa el minirreproductor para navegar sin salir de la película.');
      if (video.error) {
        if (rejoin) retryNetwork();
        return;
      }
      if (rejoin && canResumeTV()) {
        playVideo();
      } else recoverTV();
      session.timer = setTimeout(() => {
        if (session === route && !session.started && !video.paused) retryHint();
      }, 18000);
      return;
    }
    if (!route) return;
    mark(true);
    const dropped = !route.started && !tv?.started && !video.ended;
    lostTV = !!route && !video.ended;
    const playingAtLoss = !video.paused || (autoPauseAt && Date.now() - autoPauseAt < 1500);
    clearConnection();
    if (tv) tv.interrupted = false;
    if (lostTV && tv && !tv.failed) {
      recordIssue(tv.waiting ? t('TV disconnected while buffering', 'TV desconectada durante la carga')
        : t('TV disconnected', 'TV desconectada'));
    }
    if (lostTV && playingAtLoss && !pauseByUser) {
      resumeRouteUntil = Date.now() + 60000;
      if (!video.paused) video.pause();
    }
    info(); paintOn();
    if (dropped && !tv?.failed) retryHint();
    else if (lostTV) {
      const hint = box.querySelector('#mvTip');
      if (hint) hint.textContent = t('TV disconnected. Tap Reconnect to continue here.', 'TV desconectada. Toca Reconectar para continuar aquí.');
    }
  }
  function routeProgress() {
    if (route && !route.started && onTV() && video.currentTime > route.from + 2) {
      route.started = tv.started = true; clearTimeout(route.timer); retry = false;
      const tip = box.querySelector('#mvTip');
      if (tip) tip.textContent = t('Playing on TV', 'Reproduciendo en la TV');
    }
  }
  function cast() {
    if (!film) return;
    if (frameOn && !handoff && (!mediaURL || !hasPicker())) {
      askSource(); showAir(); return;
    }
    if (!canTV()) { showAir(); return; }
    playbackMode(); pauseByUser = false;
    if (frameOn && !handoff) useProviderVideo();
    if (nativeActive() && tv) {
      if (lostTV) resumeRouteUntil = Date.now() + 60000;
      if (video.error) {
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
      if (retry && !tv?.started && !film.ext) {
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
          if (tip) tip.textContent = t('No TV detected yet. Check the TV’s AirPlay setting and connect both devices to the same Wi-Fi.', 'Aún no se detecta una TV. Activa AirPlay en la TV y conecta ambos dispositivos al mismo Wi-Fi.');
        }
      }
      else video.remote.prompt().catch(failed);
    } catch (e) { failed(e); }
  }
  box.addEventListener('change', e => {
    const sSel = e.target.closest('[data-ext-s]'), eSel = e.target.closest('[data-ext-e]');
    if ((!sSel && !eSel) || !film || film.kind !== 's') return;
    if (sSel) { extS = +sSel.value || 1; extE = 1; } else extE = +eSel.value || 1;
    openExtFrame(); infoExt();
  });
  box.addEventListener('click', e => {
    const el = e.target.closest('[data-ext-lang]'); if (el && film && film.ext) { if (extLang === el.dataset.extLang) return; mark(true); extLang = el.dataset.extLang; openExtFrame(); infoExt(); return; }
    const chip = e.target.closest('[data-audio]'); if (chip) { watchFilter = chip.dataset.audio; refreshWatchDirectory(); return; }
    const ph = e.target.closest('[data-play-here]'); if (ph) { const key = ph.dataset.playHere, sep = key.indexOf(':'), ptier = key.slice(0, sep), pid = key.slice(sep + 1), prov = (providerCatalog[ptier] || []).find(x => x.id === pid && x.frameable); if (prov) openFrame(prov); return; }
    const b = e.target.closest('[data-m]'); if (!b) return;
    const m = b.dataset.m; if (m === 'dismiss') dismissAir();
    else if (m === 'fold') folded ? restore() : minimize();
    else if (m === 'stop') stopMovie();
    else if (m === 'awake') screenOn(!wake || wake.released);
    else if (m === 'expand') expandPlayer();
    else if (m === 'send') { dismissAir(); cast(); }
    else if (m === 'return') restoreFrame(false);
    else if (m === 'back') close();
    else if (m === 'cast') { dismissAir(); cast(); }
    else if (m === 'tv') {
      if (b.classList?.contains('tv') && !hasPicker() && !onTV() && !frameOn) showAir();
      else cast();
    }
    else if (m === 'again') load(0);
    else if (m === 'resumeStream') reopenStream();
    else if (m === 'go') { say(''); video.play().catch(() => {}); } else if (m === 'zero') { if (tv) tv.position = 0; resume = 0; video.currentTime = 0; delete seen[film.id]; keep(); video.play().catch(() => {}); info(); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !air.open && !folded && !box.hidden && !document.fullscreenElement) close(); });
  video.addEventListener('loadedmetadata', () => {
    if (!nativeActive()) return;
    clearTimeout(wait);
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
    if (tv && onTV() && video.readyState < 3 && !video.seeking) tv.waiting = true;
  });
  video.addEventListener('playing', () => {
    if (!nativeActive()) return;
    if (tv) {
      if (onTV() && Date.now() - tv.connectedAt < 5000) restoreCheckpoint();
      tv.waiting = false;
      if (tv.failed) {
        tv.failed = false; updateTVButton();
        const button = box.querySelector('.mvI [data-m="tv"]');
        if (button) button.innerHTML = ic('tv') + tvLabel();
        const tip = box.querySelector('#mvTip');
        if (tip) tip.textContent = onTV() ? t('Playing on TV', 'Reproduciendo en la TV') : '';
      }
    }
    say(''); clearTimeout(wait);
    try { if (window.KWApp?.playing()) KWApp.toggle(); } catch (_) {}
    pauseByUser = false; keys(true); syncPlayback(true);
  });
  video.addEventListener('error', () => {
    if (!nativeActive() || !video.error) return;
    mark(true);
    if (tv && (tv.started || tv.position > 5 || video.error.code === 2)) { streamFailed(); return; }
    if (handoff) { restoreFrame(true); return; }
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
    if (tv) tv.interrupted = false;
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
    if (frameOn && !handoff) { command('getCurrentTime'); return; }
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
    if (awakeWanted && !onTV()) screenOn(true);
    if (!nativeActive()) return;
    if (onTV() !== !!route) onRoute();
    if (tv && video.error) retryNetwork();
    if (onTV()) { setPlaybackMode(); keys(true); syncPlayback(true); recoverTV(); }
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
    mark(true); syncPlayback(true);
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
  });
  video.addEventListener('seeked', () => { mark(true); syncPlayback(true); });
  video.addEventListener('timeupdate', () => {
    if (!route && onTV()) onRoute();
    if (tv && video.readyState >= 3 && !video.paused) tv.waiting = false;
    mark(false); routeProgress(); syncPlayback(false);
  });
  video.addEventListener('ended', () => {
    if (!nativeActive() || !video.ended) return;
    resumeRouteUntil = 0; background = null; screenOn(false); syncPlayback(true);
    if (earlyEnd()) return;
    if (tv) { clearTimeout(tv.timer); tv.position = 0; tv.started = false; }
    delete seen[film.id]; keep();
    if (folded) { stopMovie(); return; }
    if (film.ext) return;
    const l = F.filter(f => f.in.includes(film.in[film.in.length - 1])), n = l[(l.indexOf(film) + 1) % l.length];
    if (document.fullscreenElement) document.exitFullscreen?.();
    try { video.webkitExitFullscreen?.(); } catch (_) {}
    say('<p>' + t('The end', 'Fin') + '</p><button class="mvB gold" data-film="' + n.id + '">' + ic('play') + t('Next: ', 'Sigue: ') + esc(pick(n.t)) + '</button><button class="mvB" data-m="go">' + t('Watch again', 'Verla otra vez') + '</button>');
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
    if (!s || (!on && !ownSession)) return;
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

  new MutationObserver(() => { if (view.classList.contains('show') !== shown) { shown = !shown; if (shown) { paint(); view.scrollTop = 0; } } }).observe(view, { attributes: true, attributeFilter: ['class'] }); let shown = false;
  new MutationObserver(() => { paint(); if (film) info(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  window.KWMovies = { strip: () => rowNew(t('New movies from 2026', 'Películas nuevas de 2026'), NEW.filter(f => f.kind !== 's' && f.y === 2026).slice(0, 16)) + rowNew(t('Popular series on Netflix', 'Series populares en Netflix'), NEW.filter(f => f.kind === 's' && f.plats.includes('nfx')).slice(0, 16)), films: F, play: id => by[id] && play(by[id]), playNew: id => { const f = NEW.find(x => x.id === id); if (f) playExt(f); }, extUrl: id => { const f = NEW.find(x => x.id === id); return f ? playerUrl(f, 'latino') : ''; }, video, get film() { return film?.id || ''; } };
  if (location.hash === '#movies') setTimeout(() => { if (!view.classList.contains('show')) tab.click(); }, 90);
})();
