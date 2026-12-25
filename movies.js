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
    {"id":"n-1372443","ext":1,"y":2026,"m":125,"h":312,"r":0,"in":["new"],"t":["Mr. Irrelevant","Mr. Irrelevant: La historia de John Tuggle"],"poster":"v9xESDLVKXw9CqzbzA7MNWs1ROT.jpg","backdrop":"xhQsgJwT9vSLsqNWQCqKEgx6A1G.jpg","tt":"tt30093348","audio":["subtitulado"],"d":["Full 2026 movie · Drama.","La historia real de John Tuggle, quien recibió el título tras ser la última elección de la última ronda del draft de la NFL de 1983."]},
    {"id":"n-1300926","ext":1,"y":2026,"m":96,"h":69,"r":5.7,"in":["new","kids"],"t":["The Angry Birds Movie 3","Angry Birds 3: La Pelicula"],"poster":"Ac6pEfyqB2Aqvw5VQ2gYwESWHNz.jpg","backdrop":"ieAytQ8YcWEZGQpbBy7vHVddwd.jpg","tt":"tt32557122","audio":["subtitulado"],"d":["Full 2026 movie · Animation, Adventure.","Red se enfrenta a su mayor desafío hasta la fecha: sobrevivir a la paternidad mientras salva el mundo."]},
    {"id":"n-1620334","ext":1,"y":2026,"m":100,"h":67,"r":0,"in":["new","es"],"t":["Zemsta","Zemsta"],"poster":"7RnXB04o8NfDJZ2ShyWuncGIpvQ.jpg","backdrop":"nTYNC5KMMr1hGjzox9Ihc7zAgQ2.jpg","tt":"tt39384188","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Comedy, Thriller.","Película de Comedia y Suspense."]},
    {"id":"n-1393964","ext":1,"y":2026,"m":99,"h":293,"r":5,"in":["new"],"t":["After the Silence","After the Silence"],"poster":"9Iz5KhFlc46UxvxteAcBliwkdXy.jpg","backdrop":"lwMiVCUkNjtiz1kC4YtKBxio8UI.jpg","tt":"tt32637236","audio":["subtitulado"],"d":["Full 2026 movie · Mystery, Thriller.","Película de Misterio y Suspense. 99 minutos."]},
    {"id":"n-1619544","ext":1,"y":2026,"m":86,"h":18,"r":3.8,"in":["new","es"],"t":["Felicidades","Felicidades"],"poster":"rbZHQQ0FBpBZjSLeyWpHnGaZGgb.jpg","backdrop":"t5x49EhdIzWTn6VKZt94IFxYZd1.jpg","tt":"tt39379537","audio":["latino"],"d":["Full 2026 movie · Comedy.","Película de Comedia. 86 minutos."]},
    {"id":"n-1417487","ext":1,"y":2026,"m":100,"h":140,"r":7.7,"in":["new","es"],"t":["चोर निकल के भागा २","El crucero de los ladrones"],"poster":"2vODsBIz3bNp6kMaBQJDVEDM9D.jpg","backdrop":"hflmFzOxsxxBrHifrGfMiohqJEw.jpg","tt":"tt38354266","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Action, Drama.","En un crucero, una corona de valor incalculable se convierte en el eje central de un peligroso juego de engaños, trasfondo del mayor atraco "]},
    {"id":"n-1760714","ext":1,"y":2026,"m":65,"h":164,"r":5,"in":["new","es"],"t":["Os Crentes","Os Crentes"],"poster":"rfKR0ADRDPQDCHGoACoaMokKbwo.jpg","backdrop":"gRpWVmb5biD2nkBLy9rxnhSvupk.jpg","tt":"tt51547785","audio":["latino","subtitulado"],"d":["Full 2026 movie · Comedy.","Película de Comedia. 65 minutos."]},
    {"id":"n-1559982","ext":1,"y":2026,"m":97,"h":357,"r":6.9,"in":["new","es"],"t":["Give Me Some Sugah","Dulce Destino"],"poster":"aLAQ44kOXhO6wVDCLJQUR3YTkeI.jpg","backdrop":"5XVXXqwh4hTQuumWzALn3R3Yf89.jpg","tt":"tt38884617","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Drama.","Lenore es una mujer felizmente casada que ha encontrado seguridad en su trabajo como contable en una gran empresa. Pero cuando a los 55 años"]},
    {"id":"n-1831555","ext":1,"y":2026,"m":100,"h":226,"r":6,"in":["new","es"],"t":["A Deadly Affair: The Pamela Smart Story","A Deadly Affair: The Pamela Smart Story"],"poster":"4m2ZAKU3FBRHVjsjnDhZPF9FSZv.jpg","backdrop":"b8m1SMVRT6GgKwXfmPQ8i2Cm9xN.jpg","tt":"tt51547873","audio":["castellano"],"d":["Full 2026 movie · Crime, Documentary.","Película de Crimen y Documental."]},
    {"id":"n-1620662","ext":1,"y":2026,"m":100,"h":161,"r":6,"in":["new","es"],"t":["Campioni","Campioni"],"poster":"yeejjq0swfwzg87k5cdh44TRdSk.jpg","backdrop":"7wxoJmFd8NCkE3cgpuXpO9XQtT0.jpg","tt":"tt39385923","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Comedy, Drama.","Película de Comedia y Drama."]},
    {"id":"n-1822888","ext":1,"y":2026,"m":57,"h":115,"r":7.3,"in":["new","es"],"t":["The Chosen: The Three Kings","The Chosen: The Three Kings"],"poster":"b8IsqOqVdN5PpaiyCL3cQuxNgaf.jpg","backdrop":"1QCc2KhQqv3VVUNC6HYCTN0LwG3.jpg","tt":"tt51000136","audio":["latino","subtitulado"],"d":["Full 2026 movie · Drama.","Película de Drama. 57 minutos."]},
    {"id":"n-1389765","ext":1,"y":2026,"m":76,"h":237,"r":7.3,"in":["new","kids"],"t":["Batman: Knightfall Part 2: Knightquest","Batman: Knightfall Part 2: Knightquest"],"poster":"nIc9dGVJAYtG3zMoHz8pWHmFC8B.jpg","backdrop":"2Jcw1LQCReeSLB1TRodHqs2a0Cv.jpg","tt":"tt38807532","audio":["subtitulado"],"d":["Full 2026 movie · Action, Animation.","Película de Acción y Animación. 76 minutos."]},
    {"id":"n-1841136","ext":1,"y":2026,"m":102,"h":42,"r":8,"in":["new"],"t":["the eternal sunshine tour","the eternal sunshine tour"],"poster":"bAOTzlBHygp7pw2XyyT6rEtMe74.jpg","backdrop":"8y0M57UEaAnVBljFuYUHOFSIlpL.jpg","tt":"tt42694116","audio":["subtitulado"],"d":["Full 2026 movie · Music.","Película de Música. 102 minutos."]},
    {"id":"n-1213643","ext":1,"y":2026,"m":102,"h":188,"r":5.3,"in":["new","es"],"t":["Killing Castro","Killing Castro"],"poster":"pxiUYMlevGn56mnfPqfADdvo9ab.jpg","backdrop":"nsmQDtAYtpICyaTR7cglWXHL4eZ.jpg","tt":"tt30057115","audio":["latino"],"d":["Full 2026 movie · Drama, History.","En 1960, Fidel Castro llega a Estados Unidos para hablar en la ONU. Malcolm X lo invita a hospedarse en Harlem, en el famoso Hotel Theresa. "]},
    {"id":"n-1780021","ext":1,"y":2026,"m":92,"h":187,"r":3.9,"in":["new","es"],"t":["Another Disaster Holiday","Another Disaster Holiday"],"poster":"bEXZjPJn5jhxBbAAqkmm12gVVhj.jpg","backdrop":"z5zZDTUQxcB1f0aJDlfFbLPTiFI.jpg","tt":"tt45862036","audio":["latino","subtitulado"],"d":["Full 2026 movie · Comedy.","Película de Comedia. 92 minutos."]},
    {"id":"n-1876373","ext":1,"y":2026,"m":10,"h":203,"r":4.1,"in":["new","kids","es"],"t":["Marvel's Doctor Doom vs. Avengers","Marvel's Doctor Doom vs. Avengers"],"poster":"8DBvNEIrieDpRiOJnHD7VIDgHIw.jpg","backdrop":"iqEDOvhCJsdfR56UbmonUUsz868.jpg","tt":"tt53055982","audio":["latino"],"d":["Full 2026 movie · Action, Animation.","Ver Marvel's Doctor Doom vs. Avengers (2026) online en español. Película de Acción y Animación. 10 minutos."]},
    {"id":"n-1515392","ext":1,"y":2026,"m":103,"h":254,"r":5.7,"in":["new","es"],"t":["Bad Day","Un mal día"],"poster":"bzAtbMrSaZhCNzeAXAwJtUiOhhY.jpg","backdrop":"a1Vxv9ExM4LyyQukguWqlQrx8xe.jpg","tt":"tt37593192","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Comedy.","En esta comedia con Cameron Diaz, Joy, una madre soltera, lidia con uno de los peores y más locos días de su vida e intenta cumplir una pequ"]},
    {"id":"n-1623160","ext":1,"y":2026,"m":126,"h":127,"r":7.5,"in":["new","es"],"t":["En nombre de otro","En nombre de otro"],"poster":"wCPh8HMAxXkcfvE5os2CR92qM2k.jpg","backdrop":"o8lwVSOsDpSrnxPi3C10lx1bPj3.jpg","tt":"tt38973703","audio":["castellano"],"d":["Full 2026 movie · Crime, Drama.","En la mañana de Nochebuena, un hombre entra en una comisaría y confiesa haber matado a dos personas... o tres. Pero detrás de su confesión se esconde una pregun"]},
    {"id":"n-1391239","ext":1,"y":2026,"m":105,"h":136,"r":7.7,"in":["new","es"],"t":["The Debut","El debut"],"poster":"heJUue5EBWExxsLs2q37RNent8f.jpg","backdrop":"aHLsPqNXjWCj0gpva8PeBiojcN3.jpg","tt":"tt34718200","audio":["latino"],"d":["Full 2026 movie · Comedy, Drama.","Cuando Mona Friedman consigue un papel menor en un pequeño teatro comunitario, se transforma de una ama de casa tímida y discreta en una act"]},
    {"id":"n-1532610","ext":1,"y":2026,"m":116,"h":156,"r":6.9,"in":["new","es"],"t":["INK","Ink. El escándalo es noticia"],"poster":"szw4uloM6CdDb5UOcfwKbyBCxmE.jpg","backdrop":"sWtM1GfbjMkcvpj2riGW8QxlTr.jpg","tt":"tt37967547","audio":["latino","subtitulado"],"d":["Full 2026 movie · Drama, History.","A finales de la década de 1960, en Gran Bretaña, el magnate de los medios de comunicación Rupert Murdoch adquiere el periódico The Sun, que "]},
    {"id":"n-1625106","ext":1,"y":2026,"m":105,"h":129,"r":5.9,"in":["new","es"],"t":["Permafrost","Permafrost"],"poster":"oC0klFKBs9KqSWSslMWW7OEJxJA.jpg","backdrop":"bVH15dCOu7C0Z6nOWWyUVBIkB6e.jpg","tt":"tt39396318","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Action, Comedy.","Un virus mortal cae en las manos equivocadas y dos policías totalmente incompatibles deben trabajar en equipo para evitar un ataque durante "]},
    {"id":"n-1386749","ext":1,"y":2026,"m":85,"h":86,"r":5.9,"in":["new","es"],"t":["The Perfect Christmas Date","The Perfect Christmas Date"],"poster":"qoLCxXu3di0bHxwsTMxzcpRoq9s.jpg","backdrop":"7MPeSTZk4xF7271i9coWyVbqfYZ.jpg","tt":"tt34006829","audio":["latino"],"d":["Full 2026 movie · Película de TV, Romance.","Película de Película de TV y Romance. 85 minutos."]},
    {"id":"n-1866031","ext":1,"y":2026,"m":15,"h":313,"r":7.2,"in":["new","kids","es"],"t":["Sing: Holiday Dance-Off","Sing: Holiday Dance-Off"],"poster":"brXnS6gHNbSG5ajHwZc2taFLhh1.jpg","backdrop":"5tjugOHNlHX3JHew207GG044nsJ.jpg","tt":"tt53142050","audio":["latino","castellano"],"d":["Full 2026 movie · Animation, Comedy.","Película de Animación y Comedia. 15 minutos."]},
    {"id":"n-1794619","ext":1,"y":2026,"m":8,"h":295,"r":7.8,"in":["new","kids","es"],"t":["On the Fort Day of Christmas: A Bob's Burgers Holiday Short","Un fuerte por Navidad: Un corto de Bob's Burgers"],"poster":"6BAqdf1uruwlLPm1uu2xkR608V4.jpg","backdrop":"dFzorRfICmIi4VJHNDLvA7juI3B.jpg","tt":"tt43711668","audio":["latino","subtitulado","castellano"],"d":["Full 2026 movie · Animation, Comedy.","Una nevada navideña histórica solo significa una cosa para los hermanos Belcher: un fuerte de nieve de récord."]},
    {"id":"n-1857055","ext":1,"y":2026,"m":100,"h":169,"r":0,"in":["new","es"],"t":["Las cinco calaveras","Las cinco calaveras"],"poster":"vOSHLHxyS3znDuCJ33zV1ddfXRz.jpg","backdrop":"v983ulb1N7whpdheCLBPDmXkltD.jpg","tt":"tt50828736","audio":["castellano"],"d":["Full 2026 movie · Drama, Mystery.","Gira en torno a cinco meigas quemadas en la hoguera cuyos espíritus, a través de las calaveras, leen el corazón de quienes se acercan y exig"]},
    {"id":"n-1766531","ext":1,"y":2026,"m":90,"h":287,"r":0,"in":["new","es"],"t":["TV Land","TV Land"],"poster":"rbUGyEg6k8HrgRP9Z705ZmgNpel.jpg","backdrop":"rbUGyEg6k8HrgRP9Z705ZmgNpel.jpg","tt":"tt41091126","audio":["latino","subtitulado"],"d":["Full 2026 movie · Drama, Fantasy.","Película de Drama y Fantasía. 90 minutos."]},
    {"id":"n-1125822","ext":1,"y":2026,"m":115,"h":39,"r":6,"in":["new"],"t":["Eternal Return","Eternal Return"],"poster":"vbyd7Q5b2WHVlefq8pAmA21xoPa.jpg","backdrop":"1v5YyPDfLpAhcyaU7pWsOcM2MGY.jpg","tt":"tt27725750","audio":["subtitulado"],"d":["Full 2026 movie · Fantasy, Romance.","Sigue a Cass, una joven que ha llegado a un punto personal de invulnerabilidad emocional, hasta que conoce a Virgil, un cartógrafo. Junto co"]},
    {"id":"n-1824685","ext":1,"y":2026,"m":99,"h":172,"r":5.2,"in":["new","es"],"t":["¿Quién mató a la viuda del banquero?","¿Quién mató a la viuda del banquero?"],"poster":"9n7qh21FnsS2mO7dIIHK61Q6vxy.jpg","backdrop":"iTlVguXADSNReHMrvHuYPXI03Pb.jpg","tt":"tt50819963","audio":["castellano"],"d":["Full 2026 movie · Crime, Documentary.","Película de Crimen y Documental. 99 minutos."]},
    {"id":"n-1519780","ext":1,"y":2026,"m":73,"h":109,"r":5.2,"in":["new","kids","es"],"t":["Diary of a Wimpy Kid Christmas: The Getaway","El Diario De Greg en Navidad: Volando voy"],"poster":"ax8BahPf1pPq8NfAqFz6sYnAcsb.jpg","backdrop":"11duoXZ23yJPBSUdfyhK7FtZKlD.jpg","tt":"tt48503221","audio":["latino","castellano"],"d":["Full 2026 movie · Animation, Comedy.","Con el estrés de las navidades a la vuelta de la esquina, la familia Heffley —para desgracia de Greg— toma una decisión a última hora: escap"]},
    {"id":"n-1379537","ext":1,"y":2026,"m":94,"h":263,"r":5.5,"in":["new","es"],"t":["The Gallerist","The Gallerist"],"poster":"i6UlG5u8BTsbsSnjFvcoqy68gDH.jpg","backdrop":"u4CvavtqC4kDAcnyZ1TBJ6Ne2Cm.jpg","tt":"tt34382912","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Comedy, Drama.","Una marchante de arte guiada por la ambición se enfrentará a rivalidades y escándalos durante el Miami Art Basel."]},
    {"id":"n-1408207","ext":1,"y":2026,"m":115,"h":280,"r":5.9,"in":["new","es"],"t":["Zero A.D.: The Birth of Christ","Año Cero: El Nacimiento De Cristo"],"poster":"pMwZH2IF5fJvuVGPeQVL9wvinsZ.jpg","backdrop":"mH4RXqdkpOzdV3730HDfssPUQvb.jpg","tt":"tt34491649","audio":["latino","subtitulado"],"d":["Full 2026 movie · Drama, Thriller.","Una estrella surge sobre Belén mientras nace Cristo. Pero, cuando Herodes ordena la matanza de los inocentes, María y José deben proteger al"]},
    {"id":"n-1198746","ext":1,"y":2026,"m":87,"h":84,"r":4.5,"in":["new","es"],"t":["Above the Below","Above the Below"],"poster":"f9muAWuy6QOX6aLtX4la2alQr6n.jpg","backdrop":"iQyfEtvOlBYH4jGVDsdkVdTK8sN.jpg","tt":"tt29634374","audio":["latino"],"d":["Full 2026 movie · Sci-Fi, Thriller.","Película de Ciencia ficción y Suspense. 87 minutos."]},
    {"id":"n-1096831","ext":1,"y":2026,"m":92,"h":316,"r":7.4,"in":["new"],"t":["Maserati: The Brothers","Maserati: The Brothers"],"poster":"uMqSH5wp4BaKBPKPv87BTgcg0cQ.jpg","backdrop":"2DFlJCi9QtRQSVcNdnPvOvLcH0A.jpg","tt":"tt27052307","audio":["subtitulado"],"d":["Full 2026 movie · Drama, History.","Película de Drama y Historia. 92 minutos."]},
    {"id":"n-1801852","ext":1,"y":2026,"m":35,"h":223,"r":6.1,"in":["new","kids","es"],"t":["Fraggle Rock: A Holiday Gift","Los Fraguel: Un regalo navideño"],"poster":"lCOJ4ZqBAkwlz3uCtIn0mOUgfxS.jpg","backdrop":"72GEYmf40psyPIQIRkjQKkv3900.jpg","tt":"tt50901529","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Comedy, Family.","Es la época navideña en Fraggle Rock y Dudo intenta contagiar su alegría, pero cuando el espíritu festivo decae, Dudo se propone descubrir q"]},
    {"id":"n-1591961","ext":1,"y":2026,"m":99,"h":50,"r":5.6,"in":["new","es"],"t":["僕の狂ったフェミ彼女","Las locuras de mi novia feminista"],"poster":"5VLYSm8Hsi3aT37YfCgD68vofeF.jpg","backdrop":"pdMyjet825NClkQFC5b6GSp3og5.jpg","tt":"tt39107065","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Comedy, Romance.","La exnovia de un hombre que aún sigue enamorado se vuelve feminista y se enfrenta a él en torno al amor y los derechos."]},
    {"id":"n-1078446","ext":1,"y":2026,"m":110,"h":48,"r":6.4,"in":["new","es"],"t":["Violent Night 2","Noche de paz 2"],"poster":"umpPayqiHjj6ErEC4c1IJ8N28SN.jpg","backdrop":"1YOXsFT9UUZxs1R5j6RGjueI3G6.jpg","tt":"tt32432428","audio":["latino","subtitulado"],"d":["Full 2026 movie · Action, Comedy.","Cuando Santa olvida el verdadero significado de la Navidad, se encuentra en el corazón de un animado centro comercial que necesita desespera"]},
    {"id":"n-1452168","ext":1,"y":2026,"m":127,"h":285,"r":7.2,"in":["new","es"],"t":["Behemoth!","Behemoth!"],"poster":"51kfJbUK3Hf7Wk7KFRceiHNgU09.jpg","backdrop":"b3YTMlknqSqJVV7I45kIQNVzErs.jpg","tt":"tt36415529","audio":["latino","subtitulado"],"d":["Full 2026 movie · Drama, Music.","El talentoso violonchelista Alex Serian regresa a su hogar en Los Ángeles después de 20 años de giras. La música, que ha sido el río constan"]},
    {"id":"n-1588626","ext":1,"y":2026,"m":107,"h":264,"r":5.6,"in":["new","es"],"t":["In a Holidaze","Atrapada en las vacaciones"],"poster":"snenScnyZmElBoco92lOuITgl2I.jpg","backdrop":"bhypmjA9rx1diuvMPDpeISpYOZJ.jpg","tt":"tt34691287","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Comedy, Fantasy.","Tras un monumental fracaso amoroso, una veinteañera sin rumbo fijo se ve atrapada en un bucle temporal que la obliga a vivir la misma Navida"]},
    {"id":"n-1137888","ext":1,"y":2026,"m":111,"h":174,"r":5.6,"in":["new","kids","es"],"t":["The Man with the Bag","En busca del saco mágico"],"poster":"1mgZyHcwrUwS8MjhL4YllbAysTe.jpg","backdrop":"7SGz2lSS2JC2vIsoyfjX9ubYntD.jpg","tt":"tt16995302","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Action, Comedy.","Cuando una elfa rebelde y con sed de venganza roba el icónico saco rojo de Papá Noel, la Navidad se ve amenazada. Con la noche más importante"]},
    {"id":"n-1863144","ext":1,"y":2026,"m":84,"h":135,"r":5.1,"in":["new","scary"],"t":["Hollywoods","Hollywoods"],"poster":"fqa1cvsxgY950snlJJskoyuiOB.jpg","backdrop":"wjebjsZ1RKrZWOf4Y6DmqcY7ZC9.jpg","tt":"tt34238476","audio":["subtitulado"],"d":["Full 2026 movie · Horror.","Una ingenua ingenua sigue su sueño al bosque solo para enfrentar la peor pesadilla de Hollywood, un actor fallido."]},
    {"id":"n-1855813","ext":1,"y":2026,"m":67,"h":349,"r":4.5,"in":["new","es"],"t":["Elegí un mal día para ser cómico","Elegí un mal día para ser cómico"],"poster":"yY6G0sIJwcl9z7seQkYNaPEZtsL.jpg","backdrop":"yY6G0sIJwcl9z7seQkYNaPEZtsL.jpg","tt":"tt52752320","audio":["castellano"],"d":["Full 2026 movie · Comedy.","Todo cómico tiene una historia que jamás olvidará. O precisamente una que desearía olvidar para siempre. Actuar delante de cientos de person"]},
    {"id":"n-1827764","ext":1,"y":2026,"m":24,"h":83,"r":6.4,"in":["new","kids","es"],"t":["Family Guy The Peter Clause","Padre de familia: The Peter Clause"],"poster":"sacCcCWSpdSafOL95f7F8IwIjnW.jpg","backdrop":"m3x3TS4Oe2Q6lw9Fgyg4fY7ueex.jpg","tt":"tt43677787","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Animation, Comedy.","Brian descubre que el chocolate le da una voz angelical, pero le advierten que si come demasiado, morirá. Mientras tanto, Peter está devasta"]},
    {"id":"n-1616675","ext":1,"y":2026,"m":129,"h":260,"r":5.1,"in":["new","es"],"t":["Secrets","Secretos"],"poster":"GUku1L12A2adz2f3wzznYAEi3s.jpg","backdrop":"kIRulLmC9Q4UlQXqs5om4LxS40Y.jpg","tt":"tt39370903","audio":["latino","castellano"],"d":["Full 2026 movie · Drama, Thriller.","Pami, una extrabajadora sexual, ha conseguido llevar una vida tranquila junto a su hija, pero su violento ex vuelve y amenaza con destrozar "]},
    {"id":"n-1594516","ext":1,"y":2026,"m":100,"h":109,"r":6,"in":["new","kids","es"],"t":["Holiday Ever After: A Disney World Wish Come True","Holiday Ever After: Un deseo de Navidad en Disney"],"poster":"1Fgnu9qD4sshTWdow5TCxLpU0oh.jpg","backdrop":"vp62d2pIFGMZ8NUXFD6meufC3pU.jpg","tt":"tt39126701","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Comedy, Family.","Tras una desastrosa cita a ciegas, Lindsey y Philip se reencuentran en Walt Disney World Resort, donde un deseo navideño los hace pasar del "]},
    {"id":"n-1811599","ext":1,"y":2026,"m":103,"h":112,"r":7.5,"in":["new"],"t":["Tyson Fury","Tyson Fury"],"poster":"wAffyCmjFZOI3uvmVvpg7Lz8Yn5.jpg","backdrop":"6bmg6cWBM6PzHM3ibeLDCNskABq.jpg","tt":"tt50307351","audio":["subtitulado"],"d":["Full 2026 movie · Documentary, Drama.","Película de Documental y Drama. 103 minutos."]},
    {"id":"n-1828828","ext":1,"y":2026,"m":108,"h":115,"r":3.5,"in":["new","scary"],"t":["On the Last Day of Christmas","On the Last Day of Christmas"],"poster":"1IfozMOp09BtUVLhEQ5wpaU6iig.jpg","backdrop":"kUZnShj8I8wJW3KA6fBqBKNo8fO.jpg","tt":"tt42940046","audio":["subtitulado"],"d":["Full 2026 movie · Comedy, Horror.","Película de Comedia y Terror. 108 minutos."]},
    {"id":"n-1817736","ext":1,"y":2026,"m":44,"h":231,"r":5.9,"in":["new","kids","es"],"t":["Dasher","Centella El Reno que Cambió la Navidad"],"poster":"q0B2ezKvwFKUIKKKDjzUR5v04e.jpg","backdrop":"sqkwlQgZnrCI99I4wFFphhI0CY4.jpg","tt":"tt37232950","audio":["latino"],"d":["Full 2026 movie · Animation, Adventure.","Película de Animación y Aventura. 44 minutos."]},
    {"id":"n-1480665","ext":1,"y":2026,"m":100,"h":228,"r":6,"in":["new","es"],"t":["Quasimodo, l'âme de Paris","Quasimodo, el alma de París"],"poster":"necpLRF5VF381uNR5PWkz7klQlG.jpg","backdrop":"fILFJb7okqkNdzAataH4CxywwZX.jpg","tt":"tt37267166","audio":["latino","subtitulado"],"d":["Full 2026 movie · Drama, Romance.","París, 1830. Mientras el cólera se extiende, un jorobado al que persiguen para hacer experimentos médicos con él se ve atrapado entre la ine"]},
    {"id":"n-1045968","ext":1,"y":2026,"m":90,"h":141,"r":7.3,"in":["new","es"],"t":["The Fox","El lobo"],"poster":"unIaSB9LZ0r3iZ2jBAQ2Qi5mFIp.jpg","backdrop":"24fTCT6aavjyWC2RwzISUNMF2XL.jpg","tt":"tt12525406","audio":["latino","subtitulado"],"d":["Full 2026 movie · Comedy, Fantasy.","Un afable cazador de zorros se encuentra con un zorro parlante que le ofrece la oportunidad de transformar a su prometida en la mujer perfec"]},
    {"id":"n-1767284","ext":1,"y":2026,"m":90,"h":353,"r":4.2,"in":["new","es"],"t":["Scorpion","Scorpion"],"poster":"dOO8M71ROj5V8gsC2O2gRt52YDV.jpg","backdrop":"4HGguU2fNzhw3GRa1KQ6vGiHLWB.jpg","tt":"tt33473834","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Thriller.","Un asesino de la CIA pasa a la clandestinidad tras cargar con la culpa de una misión fallida. Para proteger a su hija, debe acabar con el je"]},
    {"id":"n-1723884","ext":1,"y":2026,"m":45,"h":231,"r":6.6,"in":["new","kids","es"],"t":["SpongeBob SquarePants: Merry Christmas, Mr. Plankton","Bob Esponja: Feliz Navidad, Sr. Plankton"],"poster":"sZiPj77l3AzazIuZSckzat2stpy.jpg","backdrop":"at3ipqB0F1ES2viO6sdH97RO9Kq.jpg","tt":"tt44866108","audio":["latino"],"d":["Full 2026 movie · Animation, Comedy.","Cuando Plankton toma el Polo Norte, Bob Esponja, Don Cangrejo y un grupo de inadaptados se unen para salvar la Navidad."]},
    {"id":"n-1773727","ext":1,"y":2026,"m":110,"h":52,"r":7.5,"in":["new"],"t":["The JLO Show","The JLO Show"],"poster":"6uc4X6ytnytrZ9cWP9NI6mihqdb.jpg","backdrop":"qBSWU70e99BH6t06DsNjzQovyyK.jpg","tt":"tt46076014","audio":["subtitulado"],"d":["Full 2026 movie · Music.","Película de Música. 110 minutos."]},
    {"id":"n-1715686","ext":1,"y":2026,"m":27,"h":172,"r":6.3,"in":["new","kids","es"],"t":["Mickey's Home Alone","Mickey: Solo en casa"],"poster":"yBPfZmi3Ou38aiZUxyzhPfhiquR.jpg","backdrop":"2VWwc7jnjy6jQcmg0ALEWba8zkd.jpg","tt":"tt43589736","audio":["latino"],"d":["Full 2026 movie · Animation, Comedy.","Cuando la pandilla se deja en casa sin querer a Mickey y Pluto por Navidad, la pareja debe proteger su cena de Nochebuena de unos peludos la"]},
    {"id":"n-1538497","ext":1,"y":2026,"m":103,"h":115,"r":6.6,"in":["new","kids","es"],"t":["Hexed","Hechizo: Bienvenidos a Hexe"],"poster":"zPaypaMulDEVhuTCN1hPN1Hg4DI.jpg","backdrop":"wdjW11Tp4w9EfDBxbjyBJvDVHDA.jpg","tt":"tt38077943","audio":["latino","subtitulado"],"d":["Full 2026 movie · Animation, Family.","Billie, una adolescente impulsiva y poco convencional, desata accidentalmente unos poderes mágicos secretos y sale disparada de los suburbio"]},
    {"id":"n-1461490","ext":1,"y":2026,"m":110,"h":223,"r":6.6,"in":["new","es"],"t":["Hershey","Hershey"],"poster":"ojd8Gu2bPsOzdMz6Ip5AYDu4Vki.jpg","backdrop":"mFAalGTR6PBJPPNbjVklMJ6OhSB.jpg","tt":"tt17055444","audio":["latino","subtitulado"],"d":["Full 2026 movie · Drama, History.","Película de Drama y Historia. 110 minutos."]},
    {"id":"n-1457866","ext":1,"y":2026,"m":141,"h":85,"r":7.7,"in":["new","es"],"t":["THE FURTHER MIS-ADVENTURES OF CLIFF BOOTH","Las nuevas desventuras de Cliff Booth"],"poster":"40bbOEa0ISI1KQmQmy2zQ2DD0tD.jpg","backdrop":"aRO4TuqF8dkRCb5tPlsSlpJbmQD.jpg","tt":"tt36408401","audio":["latino","castellano"],"d":["Full 2026 movie · Crime, Thriller.","Ocho años después de los eventos de \"Érase una vez en... Hollywood\", Cliff Booth regresa a un Los Ángeles cambiante. Ahora trabajando como \""]},
    {"id":"n-1599329","ext":1,"y":2026,"m":100,"h":296,"r":4.5,"in":["new","es"],"t":["All for Christmas","All for Christmas"],"poster":"oGdv5eh69qZBws5vjIFJvvSH1Uz.jpg","backdrop":"uIq62I9VTGeOlZeCHZuLviyMScA.jpg","tt":"tt39201392","audio":["latino","subtitulado"],"d":["Full 2026 movie · Comedy, Romance.","Película de Comedia y Romance."]},
    {"id":"n-1280115","ext":1,"y":2026,"m":106,"h":6,"r":6.4,"in":["new","kids","es"],"t":["Way of the Warrior Kid","El camino del pequeño guerrero"],"poster":"uh9hCepFpB2xvLUeYSZKrjcjnvk.jpg","backdrop":"1JL6mDxYRauwv81bLupSZczC39M.jpg","tt":"tt32213169","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Drama, Family.","Jake es un SEAL de la Marina herido que se convierte en el mentor de su tímido sobrino Marc. Utilizando los principios de su formación milit"]},
    {"id":"n-1802703","ext":1,"y":2026,"m":91,"h":99,"r":7,"in":["new","es"],"t":["Rob Lowe: The Outsider","Rob Lowe: El marginado"],"poster":"y3XuUpU1MTuropNrTkg5CAbnkN7.jpg","backdrop":"2sT2NlSqz7J0vyyOYkuB2ejZpRT.jpg","tt":"tt47597255","audio":["castellano"],"d":["Full 2026 movie · Documentary.","En este documental, Rob Lowe, una de las figuras más prominentes de Hollywood, reconstruye décadas de fama, obstáculos y nuevos comienzos."]},
    {"id":"n-1611767","ext":1,"y":2026,"m":110,"h":197,"r":5.7,"in":["new","es"],"t":["Clashing Through the Snow","Bronca Navidad"],"poster":"ftCr0HXk945B19kJw3fO2L9n8yI.jpg","backdrop":"x6kwEsxxqLIoqpIrZOXRV0LORqm.jpg","tt":"tt39316936","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Comedy, Romance.","Dos editores rivales, Ryan Michell y Hannah Hendricks, se quedan tirados por una nevada navideña y se ven obligados a alquilar un coche para"]},
    {"id":"n-1400336","ext":1,"y":2026,"m":105,"h":245,"r":6.3,"in":["new","es"],"t":["Focker In-Law","Ahora los suegros son ellos"],"poster":"iU2XxFhMxC5Z2gOPASkRmtuDjJQ.jpg","backdrop":"6IfsmHoVWwgJwzxA9DLim2XZbSn.jpg","tt":"tt34966140","audio":["latino","subtitulado"],"d":["Full 2026 movie · Comedy, Romance.","Henry, hijo de Greg y Pam Focker, se enfrenta al caos familiar cuando decide casarse con una mujer de carácter fuerte que parece ser totalme"]},
    {"id":"n-1773334","ext":1,"y":2026,"m":84,"h":196,"r":6.3,"in":["new","es"],"t":["Our Holiday Playbook","Our Holiday Playbook"],"poster":"sSgjBkHCdhyPj0l9YWwVwxeXV6D.jpg","backdrop":"uXMzojW1TAyqlZej4ro5mbj2wli.jpg","tt":"tt46076042","audio":["latino","subtitulado"],"d":["Full 2026 movie · Comedy, Película de TV.","Película de Comedia y Película de TV. 84 minutos."]},
    {"id":"n-1854897","ext":1,"y":2026,"m":84,"h":330,"r":5.3,"in":["new","scary","es"],"t":["Woodmor: The Face of Death","Woodmor: The Face of Death"],"poster":"sHslVZITbQxE2Klraiv27S9qjr7.jpg","backdrop":"sHslVZITbQxE2Klraiv27S9qjr7.jpg","tt":"tt44373021","audio":["latino","subtitulado"],"d":["Full 2026 movie · Horror.","Película de Terror. 84 minutos."]},
    {"id":"n-1287520","ext":1,"y":2026,"m":105,"h":13,"r":6.1,"in":["new","es"],"t":["November 1963","November 1963"],"poster":"aJdGySccVwjH0F4QMbNziOnIukZ.jpg","backdrop":"mFg8dG2mDA4MIHJ0Leu2FZvMCGJ.jpg","tt":"tt9219630","audio":["latino","subtitulado"],"d":["Full 2026 movie · Crime, Drama.","Película de Crimen y Drama. 105 minutos."]},
    {"id":"n-1599230","ext":1,"y":2026,"m":111,"h":77,"r":7.8,"in":["new","es"],"t":["Elsinore","Elsinore"],"poster":"kohUtEueIVyDXC30MaOdi36aAwn.jpg","backdrop":"AlUUcnCiPbZUcAKoiS7GyXN7y6Z.jpg","tt":"tt37363222","audio":["latino","subtitulado"],"d":["Full 2026 movie · Drama.","La historia real, profundamente emotiva e inspiradora, de Ian Charleson, un actor de gran talento cuyo mayor desafío se convierte en su mayo"]},
    {"id":"n-1458249","ext":1,"y":2026,"m":100,"h":291,"r":4.7,"in":["new","kids"],"t":["Unbearable Christmas","Unbearable Christmas"],"poster":"8GFwwkwj4X7a5ejPlsRGuWSZ6PU.jpg","backdrop":"l5F9srTwYesGHzhPdBZDrktWYk1.jpg","tt":"tt36303063","audio":["subtitulado"],"d":["Full 2026 movie · Comedy, Family.","Película de Comedia y Familia."]},
    {"id":"n-1595124","ext":1,"y":2026,"m":107,"h":165,"r":6.7,"in":["new","kids","es"],"t":["Steps","Hermanastras"],"poster":"5f69fuZBiPoa8H1AJ3UHH4AztOb.jpg","backdrop":"g1bEboMx1a8JCg1jXeDCh24RtgW.jpg","tt":"tt14413964","audio":["latino","castellano"],"d":["Full 2026 movie · Animation, Adventure.","En esta encantadora e inusual comedia de acción, la hermanastra «malvada» de Cenicienta roba la varita del Hada Madrina y destruye la histor"]},
    {"id":"n-1568060","ext":1,"y":2026,"m":103,"h":134,"r":5.3,"in":["new","es"],"t":["Perfectos mentirosos","Perfectos mentirosos"],"poster":"1amYmUeoBi23kGcR2pWQclEzXk2.jpg","backdrop":"OiXyM1w9NxdV450GpV92B0YPMj.jpg","tt":"tt18351090","audio":["castellano","subtitulado"],"d":["Full 2026 movie · Drama, Romance.","Bienvenidos a Tagus, donde el poder, el privilegio y los secretos mortales se esconden tras fachadas perfectas. Jude Derry llega a esta excl"]},
    {"id":"n-1805698","ext":1,"y":2026,"m":100,"h":235,"r":5.1,"in":["new","es"],"t":["كريبتو","كريبتو"],"poster":"yWibGjHkPLKbiI4aGYX6FLd0GXu.jpg","backdrop":"yWibGjHkPLKbiI4aGYX6FLd0GXu.jpg","tt":"tt51407602","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Action, Comedy.","Película de Acción y Comedia. 100 minutos."]},
    {"id":"n-1299329","ext":1,"y":2026,"m":119,"h":203,"r":8,"in":["new"],"t":["Josephine","Josephine"],"poster":"gF32JEJZE3XURwumCSjUTjbZG1l.jpg","backdrop":"mFC8CT6L6PaoPc3s8WpvALPNLRD.jpg","tt":"tt32321285","audio":["subtitulado"],"d":["Full 2026 movie · Crime, Drama.","Después de que Josephine, de ocho años, presencia accidentalmente un crimen en el Golden Gate Park, comienza a reaccionar de forma violenta "]},
    {"id":"n-1551025","ext":1,"y":2026,"m":109,"h":157,"r":6.1,"in":["new","es"],"t":["Guarding Stars","Guardaespaldas por navidad"],"poster":"baYwDjfwRQud2Eibpay4XgvYSmv.jpg","backdrop":"qHvap0vpfTBIbv7cnR0OyBRqQHG.jpg","tt":"tt6611324","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Comedy, Romance.","Una estricta guardaespaldas viaja a un rancho de Montana con el famoso actor al que protege. Pero al fingir ser pareja por Navidad surge un "]},
    {"id":"n-1561834","ext":1,"y":2026,"m":122,"h":76,"r":5.3,"in":["new","es"],"t":["Son Yemek","La última cena"],"poster":"gEnlXUpFG2dK8Roakyxcy69yphw.jpg","backdrop":"u3riq0UYL2aowB6u1xScMfDUFmr.jpg","tt":"tt50016818","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Drama, Romance.","Bekir está en una misión encubierta, y en su ruta de escape se cruza con una joven pianista, Sebahat. Este es el inicio de los sucesos que u"]},
    {"id":"n-1131943","ext":1,"y":2026,"m":112,"h":100,"r":5.5,"in":["new","es"],"t":["Madden","Madden"],"poster":"bRa83oPFFPqaAF3wrpVWPqqfFel.jpg","backdrop":"lRsapglJZIyMfGl8oQyNASlZqDC.jpg","tt":"tt24818230","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Comedy, Drama.","Narra la increíble trayectoria de John Madden junto a su mejor amigo y figura verdaderamente singular, Al Davis: desde su colaboración con l"]},
    {"id":"n-1801870","ext":1,"y":2026,"m":100,"h":283,"r":4.4,"in":["new"],"t":["Second Chance Holiday","Second Chance Holiday"],"poster":"lSDX9TKJ0y4Jn5CDR0qLral5G2Z.jpg","backdrop":"ocYYXEi2THSMFG25QR2SLtVH2jb.jpg","tt":"tt46832540","audio":["subtitulado"],"d":["Full 2026 movie · Película de TV, Romance.","Película de Película de TV y Romance."]},
    {"id":"n-1791730","ext":1,"y":2026,"m":115,"h":136,"r":6.8,"in":["new","es"],"t":["Primetime Preacher$","Predicadore$ mediáticos"],"poster":"ilFRKYUhsYyW0mpSifpFZmpR9yo.jpg","backdrop":"gwrGO8A61CtuxxurWjo3OAl1wcO.jpg","tt":"tt48434154","audio":["castellano"],"d":["Full 2026 movie · Documentary.","Personas de su entorno cuentan cómo tres poderosos televangelistas de los años 80 vendieron la salvación por televisión hasta que la codicia"]},
    {"id":"n-1716604","ext":1,"y":2026,"m":51,"h":193,"r":5.6,"in":["new","kids","es"],"t":["A Proud Family Wizmas","La familia Proud: Especial de navidad"],"poster":"8JY6G5DSp8NUweUz5xJ5NtyqSp3.jpg","backdrop":"8hp2pULH1tBxYdbrQHkYjo7kffC.jpg","tt":"tt43596156","audio":["latino","castellano"],"d":["Full 2026 movie · Animation, Comedy.","Tras arruinar accidentalmente la Navidad, Penny Proud debe hacer lo necesario para salvarla en Emilyville y el resto del mundo."]},
    {"id":"n-1822271","ext":1,"y":2026,"m":84,"h":71,"r":7.6,"in":["new","es"],"t":["POG1: The Making of a Legend","POG1: The Making of a Legend"],"poster":"hYyppBtKrkC7JJBCVMWpMbev8xK.jpg","backdrop":"hYyppBtKrkC7JJBCVMWpMbev8xK.jpg","tt":"tt50557892","audio":["castellano"],"d":["Full 2026 movie · Documentary.","Película de Documental. 84 minutos."]},
    {"id":"n-1506401","ext":1,"y":2026,"m":104,"h":5,"r":5.6,"in":["new","es"],"t":["El niño","El niño"],"poster":"6wLVChqjN2qsZ3uolEmetkCuzeO.jpg","backdrop":"kkierrbus8z4QpsexmSg8QSKqak.jpg","tt":"tt36823912","audio":["castellano"],"d":["Full 2026 movie · Drama.","Narra la historia de Mariaje y Nicasio, madre y abuelo de uno de los niños que fallecieron en la explosión de gas."]},
    {"id":"n-1505424","ext":1,"y":2026,"m":100,"h":159,"r":5.3,"in":["new","scary","es"],"t":["Dead of Night","Dead of Night"],"poster":"uyaSdkCnGDWnb0YQP36s6WQe1J7.jpg","backdrop":"uyaSdkCnGDWnb0YQP36s6WQe1J7.jpg","tt":"tt34385315","audio":["latino"],"d":["Full 2026 movie · Thriller, Horror.","Película de Suspense y Terror."]},
    {"id":"n-1543469","ext":1,"y":2026,"m":114,"h":230,"r":5.5,"in":["new","es"],"t":["Heartland","Heartland"],"poster":"zhxlzxBlO1sWB1rPn7RmAoeQ2na.jpg","backdrop":"psTMZj8gvsfYVfvd7FZCHH4xL6P.jpg","tt":"tt38213251","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Drama, Mystery.","La antigua estrella del country Misty Jones sale de su retiro de 20 años para investigar la desaparición de su sobrina, Charlie Heart, una p"]},
    {"id":"n-1381273","ext":1,"y":2026,"m":115,"h":133,"r":6.8,"in":["new"],"t":["Paper Tiger","Paper Tiger. Negocios de familia"],"poster":"p6oLmq5KmuWY6uRXBQBL2q30jia.jpg","backdrop":"wg4Qr8ppCXDgCEgupW9lNsUijF7.jpg","tt":"tt34385689","audio":["subtitulado"],"d":["Full 2026 movie · Crime, Drama.","Dos hermanos se ven envueltos en un plan que resulta ser demasiado bueno para ser verdad. Mientras intentan desenvolverse en el peligroso mu"]},
    {"id":"n-1314786","ext":1,"y":2026,"m":133,"h":258,"r":5.8,"in":["new","es"],"t":["Zeta","Zeta"],"poster":"tEFMZGcmxBDCodbLAqmrjdjCTwm.jpg","backdrop":"cmP55W8EqqIE41Ck9D7uWRpzLwS.jpg","tt":"tt32880540","audio":["castellano","subtitulado"],"d":["Full 2026 movie · Drama, Thriller.","Cuatro ex-oficiales de inteligencia españoles son asesinados al mismo tiempo en distintas embajadas del mundo. El CNI descubre que todos par"]},
    {"id":"n-1793752","ext":1,"y":2026,"m":100,"h":22,"r":5.6,"in":["new","es"],"t":["Atrápelo quien pueda","Atrápelo quien pueda"],"poster":"3Nxa6J4yUVJLsa8PkpIkdBO0kcB.jpg","backdrop":"3Nxa6J4yUVJLsa8PkpIkdBO0kcB.jpg","tt":"tt38553257","audio":["latino"],"d":["Full 2026 movie · Comedy, Romance.","Película de Comedia y Romance."]},
    {"id":"n-1780407","ext":1,"y":2026,"m":33,"h":15,"r":7.2,"in":["new","kids","es"],"t":["Snoopy Presents: 12 Days of Snoopy","Snoopy presenta: 12 días para Navidad"],"poster":"vRgNjtr3TnhnBHqX3b7OdGprMgV.jpg","backdrop":"AkcxwZUldIwD6JSUknmzEgeoN4.jpg","tt":"tt47791876","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Animation, Family.","Para salir de la lista de los traviesos de Papá Noel, Snoopy hace buenas acciones."]},
    {"id":"n-1757174","ext":1,"y":2026,"m":103,"h":320,"r":5.4,"in":["new","es"],"t":["Bara till jul","El intercambio navideño"],"poster":"xKhsKS0VY21uHXTBk5Wyrx9VfPZ.jpg","backdrop":"4BsOLok9WaTTTcSpmoMtCLERScS.jpg","tt":"tt39313557","audio":["latino","castellano","subtitulado"],"d":["Full 2026 movie · Comedy, Romance.","Dos hermanas que son como la noche y el día se ven obligadas a intercambiar sus vidas unas semanas antes de Navidad. En su nuevo entorno, am"]},
    {"id":"n-spider","ext":1,"y":2026,"m":145,"h":59,"r":7.8,"in":["new","hit"],"t":["Spider-Man: Brand New Day","Spider-Man: Un nuevo día"],"poster":"fBFjaDWfNslvrs6bJjknmG27wOS.jpg","backdrop":"subj7knTn4DeS6KS7qI66EQKe9i.jpg","tt":"tt22084616","audio":["latino","castellano","subtitulado"],"d":["Spider-Man starts a new chapter in a world that has moved on.","Spider-Man empieza una nueva etapa en un mundo que siguió adelante."]},
    {"id":"n-doomsday","ext":1,"y":2026,"m":151,"h":216,"r":6.7,"in":["new","hit"],"t":["Avengers: Doomsday","Avengers: Doomsday"],"poster":"7bQczUMnjz8iwxNP9YrmLkfI8od.jpg","backdrop":"tXNt66khUBZcusc22INKCeGRr4l.jpg","tt":"tt21357150","audio":["latino"],"d":["The Avengers face a threat bigger than anything before.","Los Avengers se enfrentan a una amenaza como ninguna otra."]},
    {"id":"n-odisea","ext":1,"y":2026,"m":173,"h":161,"r":8.3,"in":["new","hit"],"t":["The Odyssey","La Odisea"],"poster":"9aeb5U0saB7Tuu0QITaoENZBxFF.jpg","backdrop":"bulFtfy3oBQtCnAMSi7g6DSSds3.jpg","tt":"tt33764258","audio":["latino","castellano","subtitulado"],"d":["After the fall of Troy, Odysseus sets out on a long journey home.","Tras la caída de Troya, Odiseo emprende un largo viaje de regreso a casa."]},
    {"id":"n-toystory5","ext":1,"y":2026,"m":102,"h":0,"r":7.3,"in":["new","hit","kids"],"t":["Toy Story 5","Toy Story 5"],"poster":"zkQmhKTszD48vEcjIfwAlqLnGSr.jpg","backdrop":"qjTqY5coNiz6sVtPng40IzltsoN.jpg","tt":"tt29355505","audio":["latino","castellano","subtitulado"],"d":["Woody, Buzz and the gang return for a brand-new adventure.","Woody, Buzz y toda la pandilla vuelven en una nueva aventura."]},
    {"id":"n-michael","ext":1,"y":2026,"m":128,"h":225,"r":7.3,"in":["new","hit"],"t":["Michael","Michael"],"poster":"zm0KAbOjlt9eR5y7vDiL2dEOwMl.jpg","backdrop":"ufSwlnECLoUbBjPrFqEQcWBzHwc.jpg","tt":"tt11378946","audio":["latino","castellano","subtitulado"],"d":["The life of Michael Jackson, from child singer to King of Pop.","La vida de Michael Jackson, de niño cantante a Rey del Pop."]},
    {"id":"n-mario","ext":1,"y":2026,"m":98,"h":38,"r":6.2,"in":["new","hit","kids"],"t":["The Super Mario Galaxy Movie","Super Mario Galaxy: La película"],"poster":"79EVB4qhyfrdlMgT8GIRAikdzsQ.jpg","backdrop":"kxQiIJ4gVcD3K6o14MJ72p5yRcE.jpg","tt":"tt28650488","audio":["latino","castellano","subtitulado"],"d":["Mario and friends head into the galaxy for a new adventure.","Mario y sus amigos se lanzan a la galaxia en una nueva aventura."]},
    {"id":"n-dune3","ext":1,"y":2026,"m":150,"h":341,"r":7.8,"in":["new","hit"],"t":["Dune: Part Three","Duna: Parte tres"],"poster":"uj4EuGmFNAc4CHBVEtRZ04MXzka.jpg","backdrop":"Ab0xvjvnZIbqKUItfX08jf1qH17.jpg","tt":"tt31378509","audio":["latino"],"d":["The story of Paul Atreides continues on Arrakis.","La historia de Paul Atreides continúa en Arrakis."]},
    {"id":"n-hunger","ext":1,"y":2026,"m":159,"h":1,"r":7.4,"in":["new","hit"],"t":["The Hunger Games: Sunrise on the Reaping","Los juegos del hambre: Amanecer en la cosecha"],"poster":"nijGyrqQbDhSGss4uugQokvBAsG.jpg","backdrop":"aqFZcr2dxSZ2UwWSo1WC6C0rwDf.jpg","tt":"tt32558705","audio":["latino","subtitulado"],"d":["Young Haymitch is sent to the Games, long before Katniss.","El joven Haymitch entra a los Juegos, mucho antes de Katniss."]},
    {"id":"n-prada2","ext":1,"y":2026,"m":119,"h":12,"r":6.3,"in":["new","hit"],"t":["The Devil Wears Prada 2","El diablo viste a la moda 2"],"poster":"ly9m3Uc947BUPe3dKu8UgWBhIXz.jpg","backdrop":"dRoFlUbH1l51ACmx5oPCI3jfvZq.jpg","tt":"tt33612209","audio":["latino","castellano","subtitulado"],"d":["Miranda Priestly is back, and her old assistant is now her rival.","Vuelve Miranda Priestly, y su antigua asistente ahora es su rival."]},
    {"id":"n-hail","ext":1,"y":2026,"m":156,"h":306,"r":8.2,"in":["new","hit"],"t":["Project Hail Mary","Proyecto Fin del Mundo"],"poster":"cWpvRQcppLnXD0Kno4OZUzkA05R.jpg","backdrop":"8Tfys3mDZVp4tNoH2ktm06a0Tau.jpg","tt":"tt12042730","audio":["latino","castellano","subtitulado"],"d":["A science teacher wakes aboard a spaceship with a mission to save Earth.","Un profesor de ciencias despierta en una nave espacial con una misión para salvar la Tierra."]},
    {"id":"n-grogu","ext":1,"y":2026,"m":132,"h":260,"r":6.7,"in":["new","hit"],"t":["The Mandalorian and Grogu","The Mandalorian and Grogu"],"poster":"sWitU9IjgFwf6y1OrI0zUaL3GNa.jpg","backdrop":"ysLlsAxwgNSxBWHCgTKJrmjxpRQ.jpg","tt":"tt30825738","audio":["latino","castellano","subtitulado"],"d":["The bounty hunter and little Grogu take on a new Star Wars mission.","El cazarrecompensas y el pequeño Grogu salen a otra misión de Star Wars."]},
    {"id":"n-disclosure","ext":1,"y":2026,"m":146,"h":227,"r":6.3,"in":["new","hit"],"t":["Disclosure Day","El día de la revelación"],"poster":"dPTa7jSIeaDhie2d9JSZr7qI0Tf.jpg","backdrop":"1e0KDRYKRPHiVNj8yQKYuU2jVyQ.jpg","tt":"tt15047880","audio":["latino","castellano","subtitulado"],"d":["What would happen if we had proof that we are not alone?","¿Qué pasaría si hubiera pruebas de que no estamos solos?"]},
    {"id":"n-raygunn","ext":1,"y":2026,"m":120,"h":34,"r":7.4,"in":["new","hit"],"t":["Ray Gunn","Ray Gunn"],"poster":"beGZqhL2Eb3lmAMLBGOmXPRuUnc.jpg","backdrop":"un5fEbM3dDqe4V5i0z7VjKX6kmA.jpg","tt":"tt18270542","audio":["latino","castellano","subtitulado"],"d":["An animated sci-fi noir directed by Brad Bird.","Animación de ciencia ficción y noir dirigida por Brad Bird."]},
    {"id":"n-charro","ext":1,"y":2026,"m":94,"h":81,"r":6.9,"in":["new","es","kids"],"t":["La venganza del Charro Negro","La venganza del Charro Negro"],"poster":"k60FyAa1FSBVfQQkJ0gSXZzoD7B.jpg","backdrop":"hWiWUU8GydzJkapzmBL6JMV7J6n.jpg","tt":"tt37959568","audio":["latino"],"d":["The Charro Negro returns to settle his score with Leo San Juan.","El Charro Negro regresa a cobrarle una vieja deuda a Leo San Juan."]},
    {"id":"n-torrente","ext":1,"y":2026,"m":103,"h":235,"r":5.6,"in":["new","es"],"t":["Torrente presidente","Torrente presidente"],"poster":"oD9He3Kpxs1FMm10y82JYAqYDAJ.jpg","backdrop":"1I6QPJ2s6lch1WYO54Cv2j2Y8Z4.jpg","tt":"tt37969901","audio":["subtitulado","latino","castellano"],"d":["Torrente, the worst cop in Spain, goes into politics.","Torrente, el peor policía de España, se mete en política."]},
    {"id":"n-novia","ext":1,"y":2026,"m":97,"h":223,"r":5.6,"in":["new","es"],"t":["¿Quieres ser mi novia?","¿Quieres ser mi novia?"],"poster":"oscW8xV8EhRYj7iAhyVlBohKqxo.jpg","backdrop":"1ZruuRXztqC3QQybbgbVxVrdNjv.jpg","tt":"tt35979013","audio":["latino","castellano","subtitulado"],"d":["Javi and Lu are in love, until temptation shows up for both.","Javi y Lu se quieren, hasta que a los dos les llega la tentación."]},
    {"id":"n-tadeo","ext":1,"y":2026,"m":94,"h":267,"r":6.3,"in":["new","es","kids"],"t":["Tadeo Jones y la lámpara maravillosa","Tadeo Jones y la lámpara maravillosa"],"poster":"71G1b8bqa7gzP9yU7q2fgNf2t0D.jpg","backdrop":"zbpimMxf6Ms96v3Zypuv8WltMSO.jpg","tt":"tt36164852","audio":["latino","subtitulado","castellano"],"d":["Tadeo sets off an ancient spell and has to put it right.","Tadeo despierta un hechizo antiguo y ahora tiene que arreglarlo."]},
    {"id":"n-socias","ext":1,"y":2026,"m":85,"h":114,"r":5.5,"in":["new","es"],"t":["Socias por accidente","Socias por accidente"],"poster":"sr1Yoj6XLPTWYcbDoBy67xivW4I.jpg","backdrop":"iCML6fBe3X0y06P33bM7dyYXPKZ.jpg","tt":"tt40187050","audio":["latino","castellano","subtitulado"],"d":["Two women fooled by the same man decide to team up.","Dos mujeres engañadas por el mismo hombre deciden unirse."]},
    {"id":"n-bola","ext":1,"y":2026,"m":159,"h":336,"r":8,"in":["new","es"],"t":["La bola negra","La bola negra"],"poster":"t1azKLExwUxKj6v6m2L535evuRa.jpg","backdrop":"bDsmYvrzto7xrEwqDpLC3SPhn9A.jpg","tt":"tt35511966","audio":["latino","castellano","subtitulado"],"d":["Three men in three different times, joined by one story.","Tres hombres de tres épocas distintas, unidos por una misma historia."]},
    {"id":"n-corazon","ext":1,"y":2026,"m":86,"h":176,"r":5.1,"in":["new","es"],"t":["Bendito corazón","Bendito corazón"],"poster":"iAUKEORVdNcSaXGIdJ7QKJrBxVr.jpg","backdrop":"xh2IXxK62vZeLAn0VQmJLRH3ObU.jpg","tt":"tt34937388","audio":["latino","castellano","subtitulado"],"d":["The story of the Sacred Heart, told by Father Arturo Cornejo.","La historia del Sagrado Corazón, contada por el padre Arturo Cornejo."]},
    {"id":"n-semana","ext":1,"y":2026,"m":97,"h":71,"r":5,"in":["new","es"],"t":["Un hombre por semana","Un hombre por semana"],"poster":"rHwOvosfDFRsjBihdh9dIHnMgbO.jpg","backdrop":"z4rHWzEQlg4DGy3fiGeOzjmfkyP.jpg","tt":"tt37538207","audio":["latino","castellano","subtitulado"],"d":["Newly divorced Mónica gets a dare: one date with a new man every week.","Mónica, recién divorciada, acepta un reto: salir con un hombre cada semana."]},
    {"id":"n-abuela","ext":1,"y":2026,"m":87,"h":60,"r":4.1,"in":["new","es"],"t":["Abuela tremenda","Abuela tremenda"],"poster":"7rPJWJNmIPHSppjLMGqjzwpkOs6.jpg","backdrop":"wbVyx9bYj7AephcGFWY9VjZYs1r.jpg","tt":"tt37455096","audio":["latino","castellano","subtitulado"],"d":["A wild grandma turns a quiet country trip upside down.","Una abuela sin freno pone de cabeza un paseo al campo."]},
    {"id":"n-aida","ext":1,"y":2026,"m":98,"h":171,"r":6,"in":["new","es"],"t":["Aída y vuelta","Aída y vuelta"],"poster":"k3Bk1v28P0ZVQKFL90WtttpQhEP.jpg","backdrop":"1tC0rMYwIqTplk3B3tlJ8oAFvPW.jpg","tt":"tt33797166","audio":["latino","castellano","subtitulado"],"d":["Trouble behind the cameras of the TV comedy Aída.","Líos detrás de cámaras en la comedia de televisión Aída."]},
    {"id":"n-idolos","ext":1,"y":2026,"m":128,"h":242,"r":5.3,"in":["new","es"],"t":["Ídolos","Ídolos"],"poster":"j2gYxk9EQXh2hz1jNZQOe9WOUXU.jpg","backdrop":"y3j0JkvgKNN9hhDxLwp1xEmhFme.jpg","tt":"tt27590933","audio":["castellano","latino","subtitulado"],"d":["A reckless young motorcycle racer gets his big chance.","Un joven piloto de motos, muy arriesgado, recibe su gran oportunidad."]},
    {"id":"n-querido","ext":1,"y":2026,"m":136,"h":53,"r":7.2,"in":["new","es"],"t":["El ser querido","El ser querido"],"poster":"LdKLipXCdKHNXxUxn8l7UTdnXJ.jpg","backdrop":"pXtbTukWUFdkQmYydHihDceDFcU.jpg","tt":"tt33451014","audio":["latino","castellano","subtitulado"],"d":["Javier Bardem plays a famous film director with a dark past.","Javier Bardem es un director de cine famoso con un pasado oscuro."]},
    {"id":"n-minions","ext":1,"y":2026,"m":90,"h":87,"r":6.3,"in":["new","kids"],"t":["Minions & Monsters","Minions & Monstruos"],"poster":"tQ8CR2Xuokcg8Pp2R7KDTA5N683.jpg","backdrop":"kkcwhgSFd81QDlXo8ytrpHPQjhy.jpg","tt":"tt32890033","audio":["latino","castellano","subtitulado"],"d":["The Minions take Hollywood and become movie stars.","Los Minions conquistan Hollywood y se vuelven estrellas de cine."]},
    {"id":"n-moana","ext":1,"y":2026,"m":115,"h":236,"r":5.8,"in":["new","kids"],"t":["Moana","Moana"],"poster":"xUUksaUc30wX5orsYytApurKbX.jpg","backdrop":"c6BPbkO5Npt1OdwttAxCFo06wtH.jpg","tt":"tt27419466","audio":["latino","castellano","subtitulado"],"d":["Moana crosses the ocean with Maui, now with real actors.","Moana cruza el mar con Maui, ahora con actores de verdad."]},
    {"id":"n-paw","ext":1,"y":2026,"m":88,"h":160,"r":6,"in":["new","kids"],"t":["PAW Patrol: The Dino Movie","Paw Patrol: La dino película"],"poster":"fcBc0yfACuTU9oX9cm54IrFJzEW.jpg","backdrop":"dY4LyVSvjk9dN20YsxuouaMIMox.jpg","tt":"tt29356163","audio":["latino","subtitulado","castellano"],"d":["The pups get stranded on an island full of dinosaurs.","Los cachorros quedan varados en una isla llena de dinosaurios."]},
    {"id":"n-hoppers","ext":1,"y":2026,"m":104,"h":121,"r":7.2,"in":["new","kids"],"t":["Hoppers","Hoppers: Operación castor"],"poster":"4Z0E1W7YvQ0aVtgj7KKtktb9ukd.jpg","backdrop":"u53UYu5XG2hNgWGvs3xGhAVzypl.jpg","tt":"tt26443616","audio":["latino","castellano","subtitulado"],"d":["A girl puts her mind into a robot beaver to talk with the animals.","Una muchacha pasa su mente a un castor robot para hablar con los animales."]},
    {"id":"n-goat","ext":1,"y":2026,"m":100,"h":289,"r":6.6,"in":["new","kids"],"t":["GOAT","GOAT: La cabra que cambió el juego"],"poster":"l8Y8o3RpFg54gmQQ8GVaxVroFmY.jpg","backdrop":"vcM0CWnMGdOo6ty1iyt7zE1jtd6.jpg","tt":"tt27613895","audio":["latino","castellano","subtitulado"],"d":["A little goat with big dreams gets to play with the pros.","Un cabrito con grandes sueños llega a jugar con los profesionales."]},
    {"id":"n-resident","ext":1,"y":2026,"m":94,"h":214,"r":7.4,"in":["new","scary"],"t":["Resident Evil","Resident Evil: Noche cero"],"poster":"ntmaNFJ7O60n45E1E6HZlXeSV5e.jpg","backdrop":"3icyRAqgakNcQn6aDVz9libFmBA.jpg","tt":"tt35538033","audio":["latino","castellano","subtitulado"],"d":["A fresh take on survival horror in Raccoon City.","Una nueva versión de terror y supervivencia en Raccoon City."]},
    {"id":"n-clayface","ext":1,"y":2026,"m":109,"h":356,"r":7.3,"in":["new","scary"],"t":["Clayface","Clayface"],"poster":"avCm6vJzdIz9SCIZJ2CuBupGWDQ.jpg","backdrop":"VnT9D7NogVWrmN2UuT30exIYPh.jpg","tt":"tt34890576","audio":["latino","castellano"],"d":["A darker story of a performer whose body begins to change.","La historia oscura de un actor cuyo cuerpo empieza a transformarse."]},
    {"id":"n-scream7","ext":1,"y":2026,"m":114,"h":162,"r":5.4,"in":["new","scary"],"t":["Scream 7","Scream 7"],"poster":"hflipaW7mtfKZM9WFEyzUdFsgSk.jpg","backdrop":"3eUyLEF5M0ky3h6KJsWiWzaakB8.jpg","tt":"tt27047903","audio":["latino","castellano","subtitulado"],"d":["Ghostface finds the town where Sidney Prescott made a new life.","Ghostface llega al pueblo donde Sidney Prescott rehízo su vida."]},
    {"id":"n-backrooms","ext":1,"y":2026,"m":111,"h":283,"r":6.7,"in":["new","scary"],"t":["Backrooms","Backrooms: Sin salida"],"poster":"ur2yYTVGPkEDmLdoQ1Obm2RKXuU.jpg","backdrop":"QNE9Ihuas4duMHJYGQgAcuRtXz.jpg","tt":"tt26657236","audio":["castellano","latino","subtitulado"],"d":["A strange door in a basement leads to endless empty rooms.","Una puerta extraña en un sótano lleva a cuartos vacíos sin fin."]},
    {"id":"n-scary","ext":1,"y":2026,"m":96,"h":18,"r":4.7,"in":["new","scary"],"t":["Scary Movie","Scary Movie: Terroríficamente incorrecta"],"poster":"cAvdDPtiuVCauhjCwqK4EX2woHL.jpg","backdrop":"xWBiXclrRmTggQHMRsIn84YHavs.jpg","tt":"tt32093575","audio":["latino","castellano","subtitulado"],"d":["The gang is back to make fun of every horror movie.","Vuelve la pandilla a burlarse de todas las películas de terror."]}
  ];
  const TMDB_IMG = 'https://image.tmdb.org/t/p/';
  const picNew = (f, wide) => '<img src="' + TMDB_IMG + (wide ? 'w1280/' + f.backdrop : 'w500/' + f.poster) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">';
  const playerBase = f => 'https://playlatinsrc.co/movie/' + f.tt;
  const playerUrl = (f, lang) => playerBase(f) + '?lang=' + (lang || 'latino');
  const AUDIO_LBL = { latino: 'Latino', castellano: 'Castellano', subtitulado: 'Subtitulado' };
  const audioLbl = f => (f.audio || []).map(a => AUDIO_LBL[a] || a).join(' · ') || 'Latino';
  const posterNew = f => '<a class="mvC mvNew" href="' + esc(playerUrl(f)) + '" target="_blank" rel="noopener noreferrer" data-ext="' + esc(f.id) + '"><span class="mvA" style="--h:' + f.h + '"><b>' + esc(pick(f.t)) + '</b><i>' + f.y + '</i>' + picNew(f, false) + '<em class="mvY">' + f.y + '</em></span><strong>' + esc(pick(f.t)) + '</strong><small>' + esc(audioLbl(f)) + ' · ' + f.y + '</small></a>';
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
  function paint() {
    const all = new Map([...F, ...NEW].map(f => [f.id, f]));
    const star = NEW.find(f => f.id === 'n-doomsday') || NEW.find(f => f.audio.includes('latino')) || NEW[0], going = Object.entries(seen).filter(([k, s]) => all.has(k) && s?.t >= 5).sort((a, b) => b[1].at - a[1].at).map(([k]) => all.get(k)).slice(0, 8);
    view.innerHTML = '<div class="kwWrap mvW"><div class="kwHi"><p>' + t('All the latest movies from this year — watch right here in the app', 'Todas las películas más nuevas de este año — míralas aquí mismo en la app') + '</p><h2>' + t('Movies', 'Películas') + '</h2></div><div id="mvOn"></div>'
      + '<a class="mvHero" href="' + esc(playerUrl(star)) + '" target="_blank" rel="noopener noreferrer" data-ext="' + esc(star.id) + '">' + picNew(star, true) + '<span><b>' + esc(pick(star.t)) + '</b><small>' + esc(pick(star.d)) + '</small><i>' + ic('play') + t('Watch right here · full movie', 'Ver aquí mismo · película completa') + '</i></span></a>'
      + row(t('Keep watching', 'Seguir viendo'), going) + ROWS.map(([k, n]) => rowNew(pick(n), NEW.filter(f => f.in.includes(k)))).join('')
      + row(t('Movies with a built-in AirPlay button', 'Películas con botón de AirPlay integrado'), F.filter(f => !f.age).concat(F.filter(f => f.age)))
      + '<div class="kwHead kwOut"><h3>' + t('Looking for another movie?', '¿Buscas otra película?') + '</h3></div><form class="mvS" role="search"><p>' + t('Type its name and see which official service has it in your country.', 'Escribe el nombre y mira en qué servicio oficial está en tu país.') + '</p><label>' + ic('look') + '<input type="search" name="q" enterkeyhint="search" autocomplete="off" maxlength="80" placeholder="' + t('Name of the movie', 'Nombre de la película') + '" aria-label="' + t('Name of the movie', 'Nombre de la película') + '" value="' + esc(term) + '"></label><div class="mvG"><button class="mvB gold" data-find="where">' + t('Where is it?', '¿Dónde está?') + '</button><button class="mvB" data-find="tubi">' + t('Search free on Tubi', 'Buscar gratis en Tubi') + '</button></div><div class="mvF"></div></form><div class="mvL">' + SITES.map(s => '<a href="' + s[1] + '" target="_blank" rel="noopener"><b>' + s[0] + '</b><small>' + pick(s[2]) + '</small>' + ic('out') + '</a>').join('') + '</div><p class="mvN">' + t('Those services open in their own app or page. AirPlay support depends on the service.', 'Esos servicios se abren en su propia app o página. La compatibilidad con AirPlay depende del servicio.') + '</p></div>';
    paintOn();
  }
  view.addEventListener('submit', e => { e.preventDefault(); const q = view.querySelector('[name=q]').value.trim(), b = e.submitter?.dataset.find || 'where'; if (!q) { view.querySelector('[name=q]').focus(); return; } open(b === 'tubi' ? 'https://tubitv.com/search/' + encodeURIComponent(q) : 'https://www.justwatch.com/' + (inCR() ? 'cr/buscar' : 'us/search') + '?q=' + encodeURIComponent(q), '_blank', 'noopener'); });
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  view.addEventListener('input', e => { if (e.target.name !== 'q') return; term = e.target.value; const q = plain(term.trim()), hit = q.length > 1 ? NEW.concat(F).filter(f => plain(f.t.join(' ')).includes(q)).slice(0, 8) : []; view.querySelector('.mvF').innerHTML = hit.length ? '<p>' + t('Here in the app', 'Aquí en la app') + '</p><div class="mvR">' + hit.map(f => f.ext ? posterNew(f) : poster(f)).join('') + '</div>' : ''; });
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
  let extLang = 'latino';
  function infoExt(note) {
    const f = film; if (!f || !f.ext) return;
    const langs = ['latino', 'castellano', 'subtitulado'].filter(l => (f.audio || []).includes(l));
    if (!langs.length) langs.push('latino');
    if (!langs.includes(extLang)) extLang = langs[0];
    box.querySelector('.mvT b').textContent = pick(f.t);
    box.querySelector('[data-m=back]').setAttribute('aria-label', t('Back', 'Volver'));
    const href = playerUrl(f, extLang);
    frameHref = href; frameOpen.href = href; frame.title = pick(f.t); syncFrameUI();
    const meta = [f.y, f.m ? len(f) : '', audioLbl(f), f.r ? '★ ' + Number(f.r).toFixed(1) : ''].filter(Boolean).join(' · ');
    const chipBtns = langs.map(l => '<button type="button" data-ext-lang="' + l + '" aria-pressed="' + (extLang === l) + '">' + AUDIO_LBL[l] + '</button>').join('');
    const others = NEW.filter(x => x !== f && x.in.some(k => f.in.includes(k) && k !== 'new')).slice(0, 14);
    box.querySelector('.mvI').innerHTML = '<div class="mvW2"><h2>' + esc(pick(f.t)) + '</h2><p class="mvX">' + esc(meta) + '</p>'
      + '<button type="button" class="mvB gold big" data-m="tv">' + ic('tv') + tvLabel() + '</button>'
      + '<p class="mvN" id="mvTip" role="status">' + (handoff ? t('Use the video controls to change your TV.', 'Usa los controles del video para cambiar de TV.') : t('AirPlay availability depends on the video source.', 'La disponibilidad de AirPlay depende de la fuente del video.')) + '</p>' + tvDetails()
      + '<div class="mvAudio" role="group" aria-label="' + t('Audio language', 'Idioma de audio') + '">' + chipBtns + '</div>'
      + '<a class="mvProvider" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer"><span><b>' + t('Open direct player in new tab', 'Abrir reproductor directo en otra pestaña') + '</b><small>playlatinsrc.co · ' + esc(extLang) + '</small></span>' + ic('out') + '</a>'
      + '<p class="mvWatchNote">' + t('Pop-up windows from the player are blocked by the browser. The player belongs to an external site: press its play button, and if a server fails use the cloud icon to switch servers.', 'El navegador bloquea las ventanas emergentes del reproductor. El reproductor es de un sitio externo: pulsa su botón de play y, si un servidor falla, usa el icono de nube para cambiar.') + '</p>'
      + (note ? '<p class="mvN">' + esc(note) + '</p>' : '')
      + '<p class="mvD">' + esc(pick(f.d)) + '</p>'
      + watchDirectory()
      + (others.length ? '<h3>' + t('More new movies', 'Más estrenos') + '</h3><div class="mvR">' + others.map(posterNew).join('') + '</div>' : '')
      + '</div>';
  }
  function openExtFrame() {
    if (!film || !film.ext) return;
    const langs = ['latino', 'castellano', 'subtitulado'].filter(l => (film.audio || []).includes(l));
    if (!langs.includes(extLang)) extLang = langs[0] || 'latino';
    const href = playerUrl(film, extLang);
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
  window.KWMovies = { strip: () => '<div class="mvR">' + NEW.filter(f => f.in.includes('new')).slice(0, 16).map(posterNew).join('') + '</div>' + rowNew(t('Movies in Spanish', 'Películas en español'), NEW.filter(f => f.in.includes('es')).slice(0, 20)), films: F, play: id => by[id] && play(by[id]), playNew: id => { const f = NEW.find(x => x.id === id); if (f) playExt(f); }, extUrl: id => { const f = NEW.find(x => x.id === id); return f ? playerUrl(f) : ''; }, video, get film() { return film?.id || ''; } };
  if (location.hash === '#movies') setTimeout(() => { if (!view.classList.contains('show')) tab.click(); }, 90);
})();
