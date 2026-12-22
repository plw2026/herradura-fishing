/* Spanish / English switch. The app is written in English; this file swaps every visible text to Spanish when Español is chosen. */
{
'use strict';
const ES = {
  'Kike World': 'Kike World', 'Online': 'En línea', 'Offline': 'Sin señal', 'Maps saved': 'Mapas guardados', 'Maps: not saved': 'Mapas: sin guardar',
  'Layers': 'Capas', 'Find structure': 'Buscar estructura', 'Home': 'Inicio', 'Depth (m)': 'Profundidad (m)', 'Scanning…': 'Buscando…',
  'Best times': 'Mejores horas', 'Today': 'Hoy', 'Moon major': 'Luna mayor', 'Moon minor': 'Luna menor', 'Best window': 'Mejor rato',
  'Next 14 days': 'Próximos 14 días', 'What bites when': 'Qué pica y cuándo', 'Fish guide': 'Guía de peces',
  'General guidance for this coast. Use your saved spots and sonar to find the exact rocks.': 'Guía general para esta costa. Use sus puntos guardados y el sonar para encontrar las piedras exactas.',
  'Roosterfish': 'Pez gallo', 'Where: Rocky points, beaches and islands, 3 to 20 m': 'Dónde: puntas rocosas, playas e islas, 3 a 20 m',
  'How: Slow-troll live bait (blue runner, sardine) or cast poppers': 'Cómo: carnada viva al curricán lento (bonito, sardina) o lanzar poppers',
  'When: Early morning, moving tide': 'Cuándo: temprano en la mañana, marea en movimiento', 'Catch and release by law': 'Captura y liberación por ley',
  'Snapper (cubera, rock, dogtooth)': 'Pargo (cubera, roquero, colorado)', 'Where: Rocks and reefs, 10 to 60 m': 'Dónde: piedras y arrecifes, 10 a 60 m',
  'How: Live bait or chunks on the bottom, vertical jigs': 'Cómo: carnada viva o en trozos al fondo, jigs verticales',
  'When: Dawn, dusk and night, around the tide change': 'Cuándo: amanecer, atardecer y noche, cerca del cambio de marea',
  'Grouper': 'Mero', 'Where: Rocky structure and drop-offs, 15 to 60 m': 'Dónde: estructura rocosa y caídas, 15 a 60 m',
  'How: Live bait on heavy tackle, pull them out of the rocks fast': 'Cómo: carnada viva con equipo pesado, sáquelo rápido de las piedras',
  'When: Slack to slow tide': 'Cuándo: marea parada o lenta', 'Snook': 'Róbalo', 'Where: River mouths and beaches (Tárcoles, Jacó)': 'Dónde: bocas de río y playas (Tárcoles, Jacó)',
  'How: Live shrimp or sardine, swim baits': 'Cómo: camarón o sardina viva, señuelos de vinil', 'When: Falling tide, dawn and dusk': 'Cuándo: marea bajando, amanecer y atardecer',
  'Jacks': 'Jureles', 'Where: Rocky points and bait schools': 'Dónde: puntas rocosas y cardúmenes de carnada', 'How: Poppers, spoons, live bait': 'Cómo: poppers, cucharas, carnada viva',
  'When: Any moving tide': 'Cuándo: cualquier marea en movimiento', 'Sierra mackerel': 'Macarela (sierra)', 'Where: Bays and points, near the surface': 'Dónde: bahías y puntas, cerca de la superficie',
  'How: Small spoons and plugs trolled fast': 'Cómo: cucharas y plugs pequeños al curricán rápido', 'When: Morning': 'Cuándo: mañana',
  'Dorado (mahi mahi)': 'Dorado', 'Where: Offshore, floating logs, weed lines': 'Dónde: mar afuera, troncos flotando, líneas de basura y alga',
  'How: Troll lures or ballyhoo, then cast live bait': 'Cómo: curricán con señuelos o balajú, luego lanzar carnada viva', 'When: Day, best May to September': 'Cuándo: de día, mejor de mayo a septiembre',
  'Yellowfin tuna': 'Atún aleta amarilla', 'Where: Offshore with dolphins and diving birds': 'Dónde: mar afuera con delfines y pájaros clavándose',
  'How: Troll lures, chunk or live bait near the school': 'Cómo: curricán, trozos o carnada viva cerca del cardumen', 'When: Day, peak August to October': 'Cuándo: de día, más fuerte de agosto a octubre',
  'Sailfish and marlin': 'Pez vela y marlín', 'Where: Past the shelf edge, 20 to 40 km out': 'Dónde: pasando el borde de la plataforma, 20 a 40 km afuera',
  'How: Troll teasers with ballyhoo or live bait on circle hooks': 'Cómo: teasers al curricán con balajú o carnada viva con anzuelo circular', 'When: Best December to May': 'Cuándo: mejor de diciembre a mayo',
  'Catch and release by law, keep them in the water': 'Captura y liberación por ley, manténgalos en el agua',
  'Rules in Costa Rica': 'Reglas en Costa Rica',
  'Every angler needs a fishing license, and the captain keeps it on board. The Coast Guard may check.': 'Cada pescador necesita licencia de pesca y el capitán la mantiene a bordo. Guardacostas puede revisar.',
  'Sailfish, marlin and roosterfish are catch and release by law. Lifting a billfish out of the water for photos can be fined.': 'El pez vela, el marlín y el pez gallo son de captura y liberación por ley. Sacar un picudo del agua para fotos puede tener multa.',
  'Circle hooks are required when you fish live bait.': 'Con carnada viva es obligatorio usar anzuelo circular.',
  'Sport fishing limit: five fish per boat, no matter how many people.': 'Límite de pesca deportiva: cinco peces por bote, sin importar cuántas personas.',
  'Reserves like Cabo Blanco and Islas Negritos have their own limits. Check SINAC before fishing there.': 'Reservas como Cabo Blanco e Islas Negritos tienen sus propios límites. Consulte al SINAC antes de pescar ahí.',
  'Source: FishCostaRica.org sustainable fishing checklist. Rules change, so confirm with INCOPESCA.': 'Fuente: lista de pesca sostenible de FishCostaRica.org. Las reglas cambian, confirme con INCOPESCA.',
  'Tide times are estimates for Playa Herradura (Pacific time, UTC−6, heights above lowest low water). Best times use the traditional sun and moon method plus tide movement. Neither is a guarantee.': 'Las mareas son estimadas para Playa Herradura (hora de Costa Rica, UTC−6, alturas sobre la bajamar más baja). Las mejores horas usan el método tradicional de sol y luna más el movimiento de la marea. Ninguno es una garantía.',
  'Spots': 'Puntos', 'Save my position': 'Guardar mi posición', 'Backup / restore': 'Respaldo', 'My spots': 'Mis puntos', 'Known areas near Herradura': 'Zonas conocidas cerca de Herradura',
  'General guidance from public fishing guides and charter reports. Positions marked ≈ are approximate. Depths come from the downloaded map data.': 'Guía general de guías de pesca y reportes de charters. Las posiciones con ≈ son aproximadas. Las profundidades vienen del mapa descargado.',
  'Found in the depth data': 'Encontrado en los datos de profundidad',
  'High spots (possible rocks or reefs) and steep drop-offs that "Find structure" found in the mapped depths. Check them with your boat\'s sonar.': 'Bajos (posibles piedras o arrecifes) y caídas fuertes que "Buscar estructura" encontró en las profundidades del mapa. Revíselos con el sonar del bote.',
  'Music': 'Música', "Captain's music": 'Música del Capitán', "Kike's music": 'Música de Kike', 'Add songs': 'Agregar canciones',
  'Pick audio files that are already on your iPhone (Files app). They are saved inside the app, so they play with no signal.': 'Escoja archivos de audio que ya estén en su iPhone (app Archivos). Se guardan dentro de la app y suenan sin señal.',
  'Tap Add songs, then Choose Files. In Files, tap Select (top right) and tick as many MP3s as you want, then Open. They save into the playlist that is showing, inside the app, so they play with no signal.': 'Toque Agregar canciones y luego Elegir archivos. En Archivos toque Seleccionar (arriba a la derecha), marque todos los MP3 que quiera y toque Abrir. Se guardan en la lista que está abierta, dentro de la app, y suenan sin señal.',
  'Nothing playing': 'Nada sonando', 'Play': 'Reproducir', 'Pause': 'Pausa', 'Playing': 'Sonando', 'Shuffle': 'Aleatorio', 'No songs in this playlist yet.': 'Todavía no hay canciones en esta lista.',
  'Song storage is not available here. Open the app from the Home Screen.': 'Aquí no se pueden guardar canciones. Abra la app desde la pantalla de inicio.',
  'Setup': 'Ajustes', '1. Download the maps': '1. Descargar los mapas',
  'Do this once at home on Wi-Fi. The app saves the depth map from Herradura out about 100 km, then works with no signal.': 'Hágalo una vez en la casa con Wi-Fi. La app guarda el mapa de profundidades desde Herradura hasta unos 100 km y luego funciona sin señal.',
  'Satellite photos for offline: whole zone, plus close-up within 25 km of Los Sueños (about 25 MB)': 'Fotos satelitales sin señal: toda la zona, más acercamiento a 25 km de Los Sueños (unos 25 MB)',
  'Extra depth detail (about 30 MB more)': 'Más detalle de profundidad (unos 30 MB más)', 'Sea marks layer: buoys, lights, charted rocks (OpenSeaMap)': 'Capa de señales: boyas, faros, piedras marcadas (OpenSeaMap)',
  'Download maps': 'Descargar mapas', 'Delete maps': 'Borrar mapas', '2. Put it on your Home Screen': '2. Póngala en su pantalla de inicio',
  "Open this app's web address in Safari.": 'Abra la dirección de esta app en Safari.', 'Tap the Share button, then': 'Toque el botón Compartir y luego',
  'Add to Home Screen': 'Agregar a inicio', 'Open it from the new Home Screen icon, then download the maps (step 1).': 'Ábrala desde el nuevo ícono y descargue los mapas (paso 1).',
  'Test it: turn on Airplane Mode and open the app. The map, tides and music should all work.': 'Pruébela: active el modo avión y abra la app. El mapa, las mareas y la música deben funcionar.',
  'GPS works offline. Allow location when the app asks. Keep the app opened from the Home Screen icon, not from a Safari tab, so iPhone keeps its saved maps and songs.': 'El GPS funciona sin señal. Permita la ubicación cuando la app lo pida. Ábrala siempre desde el ícono, no desde una pestaña de Safari, para que el iPhone conserve los mapas y canciones.',
  "What this app can and can't do": 'Qué puede y qué no puede hacer esta app', 'It can': 'Puede',
  'show satellite photos of the coast and the marina, rocks and reefs that people have charted, the depths that are already mapped, contour lines, steep drop-offs and possible high spots, your GPS position on that map, tide estimates, sun and moon best times, your saved spots and your music.': 'mostrar fotos satelitales de la costa y la marina, piedras y arrecifes que otros han marcado, las profundidades ya mapeadas, líneas de profundidad, caídas fuertes y posibles bajos, su posición GPS en ese mapa, mareas estimadas, mejores horas según sol y luna, sus puntos guardados y su música.',
  "It can't see under the water.": 'No puede ver debajo del agua.',
  'It shows old survey and satellite-based data, not live readings. To see fish, rocks and the real bottom under the boat, you need a sonar fish finder. Public depth data here is coarse (one value every few hundred meters to about 2 km), so small reefs and single rocks are often missing.': 'Muestra datos de levantamientos y satélites, no lecturas en vivo. Para ver peces, piedras y el fondo real debajo del bote necesita un sonar. Los datos públicos aquí son gruesos (un dato cada varios cientos de metros hasta unos 2 km), así que arrecifes pequeños y piedras sueltas muchas veces no aparecen.',
  'Not for navigation safety.': 'No es para seguridad de navegación.', 'Use official charts and keep a lookout near rocks and islands.': 'Use cartas oficiales y vigile cerca de piedras e islas.',
  'Some areas near here are protected (for example the Cabo Blanco and Islas Negritos reserves). Check SINAC and INCOPESCA rules before fishing there.': 'Algunas zonas cercanas están protegidas (por ejemplo las reservas de Cabo Blanco e Islas Negritos). Revise las reglas del SINAC y el INCOPESCA antes de pescar ahí.',
  'Where the data comes from': 'De dónde vienen los datos', 'Depths:': 'Profundidades:', 'Satellite:': 'Satélite:', 'Tides:': 'Mareas:', 'Seasons and spots:': 'Temporadas y puntos:',
  'Overview relief (built in, works before any download):': 'Relieve general (incluido, funciona sin descargar):', 'Charted rocks, reefs and islets:': 'Piedras, arrecifes e islotes marcados:', 'Sea marks (optional):': 'Señales marítimas (opcional):',
  'Map': 'Mapa', 'Zoom in': 'Acercar', 'Zoom out': 'Alejar', 'Show my position': 'Mostrar mi posición', 'Center on Herradura': 'Centrar en Herradura', 'Previous day': 'Día anterior', 'Next day': 'Día siguiente',
  'Tide curve with best fishing windows': 'Curva de marea con mejores horas', 'Song position': 'Posición de la canción', 'Previous': 'Anterior', 'Play or pause': 'Reproducir o pausar', 'Next': 'Siguiente', 'Remove': 'Quitar',
  "Mapzen/Tilezen terrain tiles on Amazon's open data registry, which combine NOAA ETOPO1 (about 1.8 km grid), GMRT ship multibeam surveys where they exist, and SRTM on land. Free to use with credit.": 'Mosaicos de terreno Mapzen/Tilezen del registro de datos abiertos de Amazon, que combinan NOAA ETOPO1 (malla de unos 1,8 km), levantamientos multihaz GMRT donde existen y SRTM en tierra. Uso libre con crédito.',
  'NASA Blue Marble shaded relief and bathymetry, about 1 km per pixel, from the @freetiler/nasa-bluemarble package (MIT).': 'Relieve y batimetría NASA Blue Marble, unos 1 km por píxel, del paquete @freetiler/nasa-bluemarble (MIT).',
  'EOxCloudless 2024 by EOX IT Services GmbH, contains modified Copernicus Sentinel data 2024 (CC BY-NC-SA 4.0, about 10 m detail, saved for offline). Sharp satellite: Esri World Imagery, online only, not saved.': 'EOxCloudless 2024 de EOX IT Services GmbH, contiene datos modificados de Copernicus Sentinel 2024 (CC BY-NC-SA 4.0, unos 10 m de detalle, guardado para usar sin señal). Satélite nítido: Esri World Imagery, solo con internet, no se guarda.',
  '© OpenStreetMap contributors (ODbL), saved once during the map download.': '© colaboradores de OpenStreetMap (ODbL), se guarda una vez al descargar los mapas.',
  'OpenSeaMap contributors (CC BY-SA). Coverage in Costa Rica is thin.': 'Colaboradores de OpenSeaMap (CC BY-SA). Hay poca cobertura en Costa Rica.',
  'fitted to a month of published predictions for Playa Herradura (tides4fishing, December 2026). Typical error 10 to 25 minutes and 10 to 20 cm, growing slowly over the coming years.': 'ajustadas a un mes de predicciones publicadas para Playa Herradura (tides4fishing, diciembre 2026). Error típico de 10 a 25 minutos y 10 a 20 cm, que crece poco a poco con los años.',
  "FishingBooker's Los Sueños guide and charter reports, Wikipedia for island positions.": 'Guía de Los Sueños de FishingBooker y reportes de charters, Wikipedia para la posición de las islas.',
  'Version 1.2 · December 2026': 'Versión 1.2 · diciembre 2026',
  'Tárcoles river': 'Río Tárcoles', 'Caldera port': 'Puerto Caldera', 'Los Sueños Marina': 'Marina Los Sueños',
  'Depth map saved. It works offline now.': 'Mapa de profundidad guardado. Ya funciona sin señal.',
  'Depth map saved. It works offline now. Satellite photos could not be saved; the sharp satellite still shows when you have internet.': 'Mapa de profundidad guardado. Ya funciona sin señal. Las fotos satelitales no se pudieron guardar; el satélite nítido se ve cuando hay internet.',
  'Depth map saved. It works offline now. Satellite photos could not be saved; the sharp satellite still shows when you have internet. Some sea marks could not be saved.': 'Mapa de profundidad guardado. Ya funciona sin señal. Las fotos satelitales no se pudieron guardar; el satélite nítido se ve cuando hay internet. Algunas señales no se pudieron guardar.',
  'Depth map saved. It works offline now. Some sea marks could not be saved.': 'Mapa de profundidad guardado. Ya funciona sin señal. Algunas señales no se pudieron guardar.',
  // map and dialogs
  'Reading depth…': 'Leyendo profundidad…', 'No map data here yet. Download maps in Setup.': 'Todavía no hay mapa aquí. Descargue los mapas en Ajustes.', 'mapped, not measured': 'del mapa, no medido',
  'Save spot here': 'Guardar punto aquí', 'Close': 'Cerrar', 'Save spot': 'Guardar punto', 'Edit spot': 'Editar punto', 'Save': 'Guardar', 'Cancel': 'Cancelar', 'Delete': 'Borrar', 'Edit': 'Editar', 'Done': 'Listo',
  'Name, for example Rock north of Tortuga': 'Nombre, por ejemplo Piedra al norte de Tortuga', 'Fish caught or seen': 'Peces pescados o vistos', 'Notes: bait, tide, real depth on sonar': 'Notas: carnada, marea, profundidad real en el sonar',
  'Spot saved on this phone.': 'Punto guardado en este teléfono.', 'My spot': 'Mi punto',
  'No saved spots yet. Tap the map, or use "Save my position" at sea.': 'Todavía no hay puntos. Toque el mapa o use "Guardar mi posición" en el mar.',
  'Nothing yet. Download the maps, then tap "Find structure" on the map.': 'Nada todavía. Descargue los mapas y toque "Buscar estructura" en el mapa.',
  'High spot': 'Bajo', 'Drop-off': 'Caída', 'Found in the mapped depth data. Check with sonar.': 'Encontrado en los datos del mapa. Revise con sonar.',
  'Mapped in OpenStreetMap or OpenSeaMap. Check the position yourself.': 'Marcado en OpenStreetMap u OpenSeaMap. Verifique la posición usted mismo.',
  'Map view': 'Vista del mapa', 'Satellite + depths': 'Satélite + profundidades', 'Works offline. Land, beaches and the marina. Clear to about 10 m.': 'Funciona sin señal. Tierra, playas y la marina. Claro hasta unos 10 m.', 'Sharp photos when online, saved photos offline.': 'Fotos nítidas con internet, fotos guardadas sin señal.',
  'Sharp satellite + depths': 'Satélite nítido + profundidades', 'Needs internet. Shows rocks, docks and boats up close.': 'Necesita internet. Muestra piedras, muelles y botes de cerca.',
  'Depth chart only': 'Solo carta de profundidad', 'Works offline. Depth colors on water, shaded hills on land.': 'Funciona sin señal. Colores de profundidad en el agua, relieve en tierra.',
  'Water color strength over satellite': 'Intensidad del color del agua sobre el satélite', 'Depth contour lines': 'Líneas de profundidad', 'Steep drop-offs in pink': 'Caídas fuertes en rosado',
  'Charted rocks, reefs and islets': 'Piedras, arrecifes e islotes marcados', 'Sea marks (OpenSeaMap)': 'Señales marítimas (OpenSeaMap)', 'Distance rings 25, 50, 100 km': 'Anillos de distancia 25, 50, 100 km',
  'Backup your spots': 'Respalde sus puntos', 'Copy this text and keep it in Notes. To restore, paste it here and tap Restore.': 'Copie este texto y guárdelo en Notas. Para recuperar, péguelo aquí y toque Recuperar.',
  'Copy': 'Copiar', 'Restore': 'Recuperar', 'Copied.': 'Copiado.', 'Select all and copy.': 'Seleccione todo y copie.', 'That text is not a spots backup.': 'Ese texto no es un respaldo de puntos.',
  'Finding GPS…': 'Buscando GPS…', 'No GPS fix yet…': 'Todavía sin señal GPS…', 'Location is not allowed. Allow it in Settings > Privacy > Location.': 'La ubicación no está permitida. Actívela en Ajustes > Privacidad > Localización.',
  'This browser has no GPS access.': 'Este navegador no tiene acceso al GPS.', 'No GPS access here.': 'Aquí no hay acceso al GPS.', 'Getting your position…': 'Buscando su posición…',
  'No GPS fix. Try again under open sky.': 'Sin señal GPS. Intente de nuevo a cielo abierto.', 'On land': 'En tierra', 'No map data': 'Sin mapa', 'Near shore, no mapped depth': 'Cerca de la orilla, sin profundidad en el mapa', 'Shallow water near shore. The map has no depth here.': 'Agua baja cerca de la orilla. El mapa no tiene profundidad aquí.',
  'Download the maps first (Setup tab).': 'Primero descargue los mapas (pestaña Ajustes).', 'Sharp satellite needs internet. Offline, use Satellite instead.': 'El satélite nítido necesita internet. Sin señal, use Satélite.',
  'First time? Go to Setup and download the maps while you have internet.': '¿Primera vez? Vaya a Ajustes y descargue los mapas mientras tenga internet.',
  'You need internet for the download. Do it at home on Wi-Fi.': 'Necesita internet para descargar. Hágalo en la casa con Wi-Fi.',
  'This browser window cannot save maps. Open the app from its own web address or Home Screen icon.': 'Esta ventana no puede guardar mapas. Abra la app desde su dirección o su ícono de inicio.',
  'Getting charted rocks and reefs…': 'Bajando piedras y arrecifes marcados…', 'Could not get charted rocks right now. Everything else is saved.': 'No se pudieron bajar las piedras marcadas ahora. Todo lo demás quedó guardado.',
  'Maps deleted from this phone.': 'Mapas borrados de este teléfono.', 'Tap Play to start.': 'Toque Reproducir para empezar.', 'The map could not start.': 'El mapa no pudo arrancar.',
  // fishing view
  'Tide now': 'Marea ahora', 'Next best window': 'Próximo mejor rato', 'None left today': 'No quedan hoy', 'Day rating': 'Calificación del día', 'Moon': 'Luna', 'Best windows': 'Mejores ratos',
  'No strong windows. Fish the moving tide.': 'Sin ratos fuertes. Pesque con la marea en movimiento.', 'Tides': 'Mareas', 'Sun and moon': 'Sol y luna', 'Top': 'Muy bueno', 'Good': 'Bueno', 'Open': 'Abrir',
  'Slow': 'Lento', 'Fair': 'Regular', 'Very good': 'Muy bueno', 'Excellent': 'Excelente',
  'New moon': 'Luna nueva', 'Waxing crescent': 'Creciente', 'First quarter': 'Cuarto creciente', 'Waxing gibbous': 'Gibosa creciente', 'Full moon': 'Luna llena',
  'Waning gibbous': 'Gibosa menguante', 'Last quarter': 'Cuarto menguante', 'Waning crescent': 'Menguante',
  'Moon overhead': 'Luna arriba', 'Moon underfoot': 'Luna abajo', 'Moonrise': 'Salida de luna', 'Moonset': 'Puesta de luna', 'Sunrise': 'Amanecer', 'Sunset': 'Atardecer',
  'Rising tide': 'Marea subiendo', 'Falling tide': 'Marea bajando', 'First of the falling tide': 'Inicio de la bajante', 'First of the rising tide': 'Inicio de la creciente',
  'Rising': 'Subiendo', 'Falling': 'Bajando', 'high': 'alta', 'low': 'baja', 'High': 'Alta', 'Low': 'Baja',
  'Sailfish and marlin ': 'Pez vela y marlín', 'Cubera snapper': 'Pargo cubera', 'Dorado (mahi mahi) ': 'Dorado',
  'All year (catch and release)': 'Todo el año (captura y liberación)', 'All year': 'Todo el año', 'Best December to May': 'Mejor de diciembre a mayo',
  'May to November': 'Mayo a noviembre', 'May to September': 'Mayo a septiembre', 'Peak August to October': 'Más fuerte de agosto a octubre',
  // known areas
  'Herradura Bay rocky edges': 'Bordes rocosos de Bahía Herradura', 'Roosterfish, jacks, snapper, grouper': 'Pez gallo, jureles, pargo, mero',
  'Rocky bottom and structure in the bay. Roosterfish all year.': 'Fondo rocoso y estructura en la bahía. Pez gallo todo el año.', 'Punta Leona rocks': 'Piedras de Punta Leona',
  'Roosterfish, jacks, snapper': 'Pez gallo, jureles, pargo', 'Rocky point north of the bay. Work the edges on a moving tide.': 'Punta rocosa al norte de la bahía. Trabaje los bordes con marea en movimiento.',
  'Tárcoles river mouth': 'Boca del río Tárcoles', 'Snook, corvina, snapper': 'Róbalo, corvina, pargo', 'River mouths hold snook. Best on the falling tide.': 'Las bocas de río tienen róbalo. Mejor con marea bajando.',
  'Isla Tortuga (Tolinga and Alcatraz)': 'Isla Tortuga (Tolinga y Alcatraz)', 'Roosterfish, snapper, jacks, grouper': 'Pez gallo, pargo, jureles, mero',
  'Popular inshore trip from Herradura, about 25 km out.': 'Viaje costero popular desde Herradura, unos 25 km.', 'Jacó beach and jetty': 'Playa y rompeolas de Jacó', 'Snook, roosterfish': 'Róbalo, pez gallo',
  'Surf fishing. Jetty to the south, river to the north.': 'Pesca de orilla. Rompeolas al sur, río al norte.', 'Reefs in the outer bay': 'Arrecifes en la bahía exterior',
  'Cubera, mullet and dogtooth snapper, grouper': 'Pargo cubera, lisa y colorado, mero', 'Cubera snapper best May to November. Use "Find structure" to look for high spots.': 'Pargo cubera mejor de mayo a noviembre. Use "Buscar estructura" para buscar bajos.',
  'Shelf edge (about 200 m)': 'Borde de la plataforma (unos 200 m)', 'Sailfish, marlin, dorado, tuna': 'Pez vela, marlín, dorado, atún',
  'About 20 to 35 km offshore. Follow the bold 200 m contour on the map. Billfish best December to May.': 'Unos 20 a 35 km mar afuera. Siga la línea gruesa de 200 m en el mapa. Picudos mejor de diciembre a mayo.',
  'Isla San Lucas, inner gulf': 'Isla San Lucas, golfo interior', 'Snapper, corvina': 'Pargo, corvina', 'Calmer, shallow gulf water.': 'Agua del golfo más calmada y bajita.',
  'Islas Negritos reserve': 'Reserva Islas Negritos', 'Protected area': 'Área protegida', 'Biological reserve. Check SINAC rules before fishing nearby.': 'Reserva biológica. Revise las reglas del SINAC antes de pescar cerca.',
  'Cabo Blanco reserve': 'Reserva Cabo Blanco', 'Absolute reserve with a marine zone. Fishing there may be banned.': 'Reserva absoluta con zona marina. Ahí la pesca puede estar prohibida.',
  'Rock': 'Piedra', 'Bare rock': 'Roca expuesta', 'Reef': 'Arrecife', 'Shoal': 'Bajo', 'Wreck': 'Naufragio', 'Obstruction': 'Obstrucción', 'Islet': 'Islote', 'Cliff': 'Acantilado',
  // environment notes
  'Installed.': 'Instalada.', 'You are using the Home Screen app.': 'Está usando la app desde la pantalla de inicio.', 'Ready to install.': 'Lista para instalar.',
  'Follow step 2 below, then download the maps from the Home Screen app.': 'Siga el paso 2 abajo y luego descargue los mapas desde la app en la pantalla de inicio.',
  'Follow step 2 below, then download the maps from the Home Screen app. On iPhone, maps saved in Safari do not carry over to the Home Screen app.': 'Siga el paso 2 abajo y luego descargue los mapas desde la app en la pantalla de inicio. En iPhone, los mapas guardados en Safari no pasan a la app de la pantalla de inicio.',
  'Saved on this phone': 'Guardado en este teléfono', 'Back 15 seconds': 'Atrás 15 segundos', 'Forward 15 seconds': 'Adelante 15 segundos', 'Repeat: off': 'Repetir: no', 'Repeat: all': 'Repetir: todas', 'Repeat: one song': 'Repetir: una canción', "Kike's recordings": 'Grabaciones de Kike', 'Download all': 'Descargar todas', 'Download': 'Descargar', 'Saved': 'Guardada', 'Songs posted on the website. Tap Download to keep one on this phone for offline play.': 'Canciones publicadas en la página. Toque Descargar para guardarla en este teléfono y oírla sin señal.', 'Connect to the internet to see the song list.': 'Conéctese a internet para ver la lista de canciones.', 'Checking for songs…': 'Buscando canciones…', 'Could not load the song list right now.': 'No se pudo cargar la lista de canciones ahora.', 'No songs posted yet.': 'Todavía no hay canciones publicadas.', 'You need internet to download songs.': 'Necesita internet para descargar canciones.', 'Enter your PIN': 'Ingrese su PIN', 'Checking…': 'Revisando…', 'Depth map': 'Mapa de profundidad', 'Satellite photos': 'Fotos satelitales', 'Charted rocks': 'Piedras marcadas', 'Opened from Home Screen': 'Abierta desde la pantalla de inicio', 'Yes': 'Sí', 'No': 'No',
  'No saved map on this phone yet. Connect to Wi-Fi, open Setup and tap Download maps.': 'Todavía no hay mapa guardado en este teléfono. Conéctese a Wi-Fi, abra Ajustes y toque Descargar mapas.',
  'No saved map in this browser. Open the app from its Home Screen icon. Maps saved there only show there.': 'No hay mapa guardado en este navegador. Abra la app desde su ícono en la pantalla de inicio. Los mapas guardados allí solo se ven allí.', 'Preview only.': 'Solo vista previa.',
  'This copy runs inside a viewer that blocks offline saving, map downloads and GPS. Put the app files on a website (https) and open it in Safari to install it.': 'Esta copia corre dentro de un visor que bloquea guardar, descargar mapas y el GPS. Ábrala desde su sitio web en Safari para instalarla.',
  // Storage, references and updated map guidance
  'Offline music storage':'Almacenamiento de música sin señal',
  'Remove downloaded copies from this browser':'Eliminar copias descargadas de este navegador',
  'Ready for your first download.':'Listo para su primera descarga.',
  'Mapped rocks, reefs and sea marks':'Piedras, arrecifes y señales marinas cartografiadas',
  'Version 1.4 · December 2026':'Versión 1.4 · diciembre de 2026',
  'OpenStreetMap contributors':'Colaboradores de OpenStreetMap',
  'Regional data':'Datos regionales',
  'Esri World Imagery online only.':'Esri World Imagery solo con internet.',
  'No map data here yet. Use Settings → Download all.':'Aún no hay datos del mapa aquí. Use Ajustes → Descargar todas.',
  'Download the maps first (Settings tab).':'Primero descargue los mapas (pestaña Ajustes).',
  'On Wi-Fi, open Settings and tap Download all.':'Con Wi-Fi, abra Ajustes y toque Descargar todas.',
  'Dialog':'Cuadro de diálogo',
  // Walkie
  'Fleet Walkie':'Radio del barco',
  'Walkie offline — enable audio to connect':'Radio sin conexión — active el audio para conectarse',
  'Channel':'Canal','Channels':'Canales','Push to talk':'Pulse para hablar','Boats on this channel':'Barcos en este canal',
  'Enable walkie audio':'Activar audio de la radio','HOLD / TRANSMIT':'MANTENGA / TRANSMITA',
  'Internet required. Tap Enable walkie audio to join this channel.':'Se necesita internet. Toque Activar audio de la radio para unirse a este canal.',
  'How boat-to-boat works':'Cómo funciona entre barcos','Connection indicator':'Indicador de conexión',
  'Standby — hold Transmit to talk':'En espera — mantenga Transmitir para hablar',
  'Tap Enable walkie audio to join this channel':'Toque Activar audio de la radio para unirse a este canal',
  'you — online':'usted — en línea','transmitting':'transmitiendo','online':'en línea',
  'Online — ':'En línea — ',' other boat':' otro barco','Walkie offline':'Radio sin conexión',
  'Receiving from ':'Recibiendo de ','Connecting…':'Conectando…','Connecting to internet walkie…':'Conectando la radio por internet…',
  'Opening a secure audio connection…':'Abriendo una conexión de audio segura…',
  'Could not connect. Check the internet connection and try again.':'No se pudo conectar. Revise internet e inténtelo otra vez.',
  'Retry walkie connection':'Reintentar conexión de radio','Microphone is not supported by this browser':'Este navegador no admite micrófono',
  'Preparing microphone…':'Preparando micrófono…','Transmitting on ':'Transmitiendo en ',
  'Microphone access is blocked. Allow it in browser settings, then try again.':'El micrófono está bloqueado. Permítalo en los ajustes del navegador e inténtelo otra vez.',
  'Microphone could not start: ':'No se pudo iniciar el micrófono: ','unknown error':'error desconocido',
  ' — tap Enable walkie audio to connect':' — toque Activar audio de la radio para conectarse',
  'Switching to ':'Cambiando a ','Channel connection failed. Check the internet and try again.':'Falló la conexión del canal. Revise internet e inténtelo otra vez.',
  ' — ready. Hold Transmit to talk.':' — lista. Mantenga Transmitir para hablar.',
  // Studio navigation and uploader
  'Music Studio':'Estudio de música','Add music':'Agregar música','Automatic':'Automático',
  'Add music here. Finished songs appear automatically in Kike World on your phone.':'Agregue música aquí. Las canciones terminadas aparecen automáticamente en Kike World en su teléfono.',
  'Mac folder disconnected':'Carpeta del Mac desconectada','Watching songs folder':'Vigilando la carpeta de canciones',
  'Paste YouTube links, one per line. Then tap Download & Upload.':'Pegue enlaces de YouTube, uno por línea. Luego toque Descargar y subir.',
  'Paste links':'Pegar enlaces','Download & Upload':'Descargar y subir','Play in Kike World':'Escuchar en Kike World',
  'Paste YouTube links here — one per line':'Pegue enlaces de YouTube aquí — uno por línea',
  'Upload MP3 files':'Subir archivos MP3','Only upload music you have permission to share. Finished songs appear automatically in Kike World while it is open on Wi-Fi.':'Suba solo música que tenga permiso para compartir. Las canciones terminadas aparecen automáticamente en Kike World mientras está abierta con Wi-Fi.',
  'Save only on my Mac':'Guardar solo en mi Mac','Add to local queue':'Agregar a la cola local',
  'Queue the links above for local conversion. They stay private unless you choose to publish them.':'Ponga los enlaces en la cola de conversión local. Permanecen privados a menos que decida publicarlos.',
  'Advanced setup & connection details':'Configuración avanzada y conexiones',
  'Bulk music queue':'Cola de música masiva','Download & Upload All':'Descargar y subir todo','Resume & publish':'Reanudar y publicar','Resume on Mac only':'Reanudar solo en Mac',
  'Pause after this song':'Pausar después de esta canción','Pause after current song':'Pausar después de la canción actual',
  'All genres':'Todos los géneros','All statuses':'Todos los estados','Queued':'En cola','Needs review':'Necesita revisión','On Mac':'En el Mac','Published':'Publicada',
  'Find an artist or song':'Buscar artista o canción','Download status':'Estado de descarga','Previous songs':'Canciones anteriores','Next songs':'Canciones siguientes',
  'Check on YouTube ↗':'Revisar en YouTube ↗','Queue this version':'Poner esta versión en cola',
  'Upload progress':'Progreso de subida','On this Mac':'En este Mac','To publish':'Por publicar',
  'Transfer queue':'Cola de transferencias','Needs attention':'Necesita atención','Retry failed uploads':'Reintentar subidas fallidas',
  'Review matching MP3s':'Revisar MP3 coincidentes','Import the original My Sounds batch':'Importar el lote original de My Sounds',
  'Start publishing':'Comenzar a publicar','Connect songs folder':'Conectar carpeta de canciones','Change folder':'Cambiar carpeta',
  'Mac connection':'Conexión del Mac','Your MP3 folder':'Su carpeta de MP3','Publishing setup':'Configuración de publicación',
  'Connect Mac converter':'Conectar convertidor del Mac','One-time Mac setup':'Configuración única del Mac',
  'Download Mac launcher':'Descargar iniciador para Mac','Review script':'Revisar script','Set up on Mac':'Configurar en Mac',
  'Use a temporary connection instead':'Usar una conexión temporal','For this tab only':'Solo para esta pestaña','Connect':'Conectar',
  'Disconnect GitHub':'Desconectar GitHub','Disconnect this session':'Desconectar esta sesión','How to connect GitHub':'Cómo conectar GitHub',
  'GitHub token settings ↗':'Ajustes del token de GitHub ↗','Publishing connected':'Publicación conectada',
  'Connect your folder to find new tracks.':'Conecte su carpeta para buscar canciones nuevas.',
  'Connect your Mac':'Conecte su Mac','Mac ready · Test again':'Mac listo · Probar otra vez',
  'Mac ready · zero cloud credits':'Mac listo · sin créditos en la nube','Ready · auto-publish on':'Listo · publicación automática activada',
  'Watching for new MP3s · checks every 20 seconds.':'Vigilando nuevos MP3 · revisa cada 20 segundos.',
  'Open Music on your phone over Wi-Fi. Choose Download music once. Keep Kike World open until the songs show Offline.':'Abra Música en su teléfono con Wi-Fi. Elija Descargar música una vez. Mantenga Kike World abierta hasta que las canciones indiquen Sin señal.',
  'Songs are matched, downloaded and uploaded automatically. Leave this page and Kike World Music open. Anything that needs your choice goes to Needs review.':'Las canciones se buscan, descargan y suben automáticamente. Deje abiertas esta página y Kike World Music. Todo lo que necesite su elección pasará a Necesita revisión.',
  'YouTube searches are queued by artist and title. Only close matches from artist channels convert. Publishing makes those recordings public. Use only with permission. Leave this tab and the Mac launcher open.':'Las búsquedas de YouTube se ponen en cola por artista y título. Solo se convierten coincidencias cercanas de canales del artista. Publicar hace públicas las grabaciones. Úselo solo con permiso. Deje abiertas esta pestaña y el iniciador del Mac.',
  'Only close matches from verified artist channels are used. Anything uncertain goes to Needs review.':'Solo se usan coincidencias cercanas de canales verificados del artista. Todo lo incierto pasa a Necesita revisión.',
  'No unique artist-channel match.':'No hay una coincidencia única con el canal del artista.',
  'This video matches another entry.':'Este video coincide con otra entrada.',
  'Existing file has another name. Check this version.':'El archivo existente tiene otro nombre. Revise esta versión.',
  'Unavailable or restricted. Choose a permitted file.':'No disponible o restringido. Elija un archivo permitido.',
  'Convert remaining':'Convertir restantes','Pause conversion':'Pausar conversión','Requeue failed songs':'Volver a poner en cola las canciones fallidas',
  'I have permission to download these videos as MP3s.':'Tengo permiso para descargar estos videos como MP3.',
  'Include these links in the public transfer queue. I have permission to share them.':'Incluya estos enlaces en la cola pública de transferencias. Tengo permiso para compartirlos.',
  'I have permission to publicly share this batch. Publish matching MP3s as they finish.':'Tengo permiso para compartir públicamente este lote. Publique los MP3 coincidentes al terminar.'
,
  'Folder connected':'Carpeta conectada','1,000 songs':'1.000 canciones','Mac · Free':'Mac · Gratis',
  'Paste YouTube links, one per line. Then tap ':'Pegue enlaces de YouTube, uno por línea. Luego toque ',
  'Open the Mix 2 launcher on your Mac, then choose Connect Mac converter.':'Abra el iniciador de Mix 2 en su Mac y luego elija Conectar convertidor del Mac.',
  '2. Connect Mac':'2. Conectar Mac','3. Publishing setup':'3. Configuración de publicación',
  'Songs are matched, downloaded and uploaded automatically. Leave this page and Kike World Music open. Anything that needs your review appears below. Use only music you have permission to share.':'Las canciones se buscan, descargan y suben automáticamente. Deje abiertas esta página y Kike World Music. Todo lo que necesite revisión aparece abajo. Use solo música que tenga permiso para compartir.',
  'Download Mac launcher for Mix 2':'Descargar iniciador de Mac para Mix 2','Review unsigned script':'Revisar script sin firma',
  'Failed to fetch':'Error de conexión','Folder restored. Connect your Mac to continue.':'Carpeta restaurada. Conecte su Mac para continuar.',
  'Open Kike World → Music':'Abrir Kike World → Música',
  ' on your phone over Wi-Fi. New songs download automatically when automatic music saving is on.':' en su teléfono con Wi-Fi. Las canciones nuevas se descargan automáticamente cuando el guardado automático está activado.',
  'LIVE':'EN VIVO','HOLD':'MANTENGA','TRANSMIT':'TRANSMITA','you':'usted',
  'Open the updated Kike World Music.command on your Mac, then connect. Leave it open while converting or publishing through Keychain.':'Abra el Kike World Music.command actualizado en su Mac y conéctelo. Déjelo abierto mientras convierte o publica mediante Keychain.',
  'Unzip the launcher, review the unsigned script and run only if you trust it. It uses Homebrew audio tools, stays on this Mac and works only while its window is open. Allow the connection when prompted.':'Descomprima el iniciador, revise el script sin firma y ejecútelo solo si confía en él. Usa herramientas de audio de Homebrew, permanece en este Mac y funciona solo mientras su ventana está abierta. Permita la conexión cuando se le solicite.',
  'Choose My-Sounds-Bridge → songs in Chrome on your Mac. Keep this tab open during transfers.':'Elija My-Sounds-Bridge → songs en Chrome en su Mac. Mantenga esta pestaña abierta durante las transferencias.',
  'Set this up once for future uploads. Store a dedicated, repository-only token in Mac Keychain. Renew it when it expires.':'Configúrelo una vez para futuras subidas. Guarde un token dedicado solo para este repositorio en Keychain del Mac. Renuévelo cuando venza.',
  'Connect your Mac before setting up Keychain.':'Conecte su Mac antes de configurar Keychain.',
  'Create a new fine-grained token with an expiration date for plw2026/herradura-fishing only. Select Contents → Read and write with the required metadata permission. Use Set up on Mac for automatic uploads. Enter the token in the Mac prompt. To stop access, revoke it in GitHub.':'Cree un token nuevo de acceso limitado con vencimiento solo para plw2026/herradura-fishing. Seleccione Contents → Read and write con el permiso de metadatos requerido. Use Configurar en Mac para subidas automáticas. Ingrese el token en el indicador del Mac. Para detener el acceso, revóquelo en GitHub.',
  'Country':'Country','Electronic':'Electrónica','Latin dance':'Baile latino','Latin pop':'Pop latino','Latin trap':'Trap latino','Regional mexican':'Regional mexicano','Regional mexicano':'Regional mexicano','Southern rap':'Rap sureño'

};
const DAYS = { Sun: 'Dom', Mon: 'Lun', Tue: 'Mar', Wed: 'Mié', Thu: 'Jue', Fri: 'Vie', Sat: 'Sáb' };
const MONS = { Jan: 'ene', Feb: 'feb', Mar: 'mar', Apr: 'abr', May: 'may', Jun: 'jun', Jul: 'jul', Aug: 'ago', Sep: 'sep', Oct: 'oct', Nov: 'nov', Dec: 'dic' };
const tr = s => ES[s] || s;
const list = s => s.split(', ').map(tr).join(', ');
const PAT = [
  [/^(\d+)–(\d+) of (\d+)$/, m => `${m[1]}–${m[2]} de ${m[3]}`],
  [/^(\d+) queued · (\d+) on Mac only · (\d+) published · (\d+) need review$/, m => `${m[1]} en cola · ${m[2]} solo en Mac · ${m[3]} publicadas · ${m[4]} necesitan revisión`],
  [/^(Saving|Matching) · (\d+) \/ (\d+) · (.*)$/, m => `${m[1]==='Saving'?'Guardando':'Buscando'} · ${m[2]} / ${m[3]} · ${m[4]}`],
  [/^Publishing · (.*)$/, m => `Publicando · ${m[1]}`],
  [/^(\d+) tagged MP3s found$/, m => `${m[1]} MP3 etiquetados encontrados`],
  [/^(.+) · (\d+) tagged MP3s found$/, m => `${m[1]} · ${m[2]} MP3 etiquetados encontrados`],
  [/^(\d+) new video links\. Skipped duplicates and non-video text\.$/, m => `${m[1]} enlaces nuevos. Se omitieron duplicados y texto sin videos.`],
  [/^Download & Upload (\d+) (song|songs)$/, m => `Descargar y subir ${m[1]} ${m[2]==='song'?'canción':'canciones'}`],
  [/^Online — (\d+) other boats?$/, m => `En línea — ${m[1]} ${m[1]==='1'?'otro barco':'otros barcos'}`],
  [/^(.*) km \((.*) nm\)$/, m => `${m[1]} km (${m[2]} mn)`],
  [/^(\d+) m · (\d+) ft · (\d+) fathoms · mapped, not measured$/, m => `${m[1]} m · ${m[2]} pies · ${m[3]} brazas · del mapa, no medido`],
  [/^From marina: (.*), heading (\d+)° (\w+)$/, m => `Desde la marina: ${m[1].replace(' nm)', ' mn)')}, rumbo ${m[2]}° ${m[3].replace(/W/g, 'O')}`],
  [/^From you: (.*), heading (\d+)° (\w+)$/, m => `Desde usted: ${m[1].replace(' nm)', ' mn)')}, rumbo ${m[2]}° ${m[3].replace(/W/g, 'O')}`],
  [/^Land, about (\d+) m high$/, m => `Tierra, unos ${m[1]} m de alto`],
  [/^Depth map saved\. It works offline now\. Satellite photos could not be saved \((\d+), (.*?)\); the sharp satellite still shows when you have internet\.( Some sea marks could not be saved\.)?$/, m => `Mapa de profundidad guardado. Ya funciona sin señal. ${m[1]} fotos satelitales no se pudieron guardar (${m[2]}); el satélite nítido se ve cuando hay internet.${m[3] ? ' Algunas señales no se pudieron guardar.' : ''}`],
  [/^(\d+) m mapped depth$/, m => `${m[1]} m de profundidad (mapa)`],
  [/^Marina: (.*) at (\d+)°$/, m => `Marina: ${m[1].replace(' nm)', ' mn)')} a ${m[2]}°`],
  [/^Found (\d+) possible high spots and (\d+) drop-offs\. Triangles are high spots, diamonds are drop-offs\.$/, m => `Se encontraron ${m[1]} posibles bajos y ${m[2]} caídas. Los triángulos son bajos y los rombos son caídas.`],
  [/^Possible high spot, rises about (\d+) m$/, m => `Posible bajo, sube unos ${m[1]} m`],
  [/^Drop-off, about (\d+) m change over 300 m$/, m => `Caída, unos ${m[1]} m de cambio en 300 m`],
  [/^Rises about (\d+) m above the bottom around it · (.*) from marina$/, m => `Sube unos ${m[1]} m sobre el fondo alrededor · ${m[2].replace(' nm)', ' mn)')} desde la marina`],
  [/^About (\d+) m depth change over 300 m · (.*) from marina$/, m => `Unos ${m[1]} m de cambio en 300 m · ${m[2].replace(' nm)', ' mn)')} desde la marina`],
  [/^(.*) from marina(?: · (\d+) m mapped)?( · position ≈)?$/, m => `${m[1].replace(' nm)', ' mn)')} desde la marina${m[2] ? ` · ${m[2]} m (mapa)` : ''}${m[3] ? ' · posición ≈' : ''}`],
  [/^(.*) · mapped depth (\d+) m$/, m => `${m[1]} · profundidad del mapa ${m[2]} m`],
  [/^(.+) · (Rock|Bare rock|Reef|Shoal|Wreck|Obstruction|Islet|Cliff)$/, m => `${m[1]} · ${tr(m[2])}`],
  [/^(Rising|Falling)(?:, (high|low) (.+))?$/, m => `${tr(m[1])}${m[2] ? `, ${tr(m[2])} ${m[3]}` : ''}`],
  [/^until (.+)$/, m => `hasta ${m[1]}`],
  [/^(.+ [ap]m) to (.+ [ap]m)$/, m => `${m[1]} a ${m[2]}`],
  [/^(High|Low) (.+ [ap]m)$/, m => `${tr(m[1])} ${m[2]}`],
  [/^(Sunrise|Sunset|Moon overhead|Moon underfoot|Moonrise|Moonset) (.+)$/, m => `${tr(m[1])} ${m[2]}`],
  [/^(New moon|Waxing crescent|First quarter|Waxing gibbous|Full moon|Waning gibbous|Last quarter|Waning crescent) · best (.+)$/, m => `${tr(m[1])} · mejor ${m[2]}`],
  [/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) (\d+) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/, m => `${DAYS[m[1]]} ${m[2]} ${MONS[m[3]]}`],
  [/^(\d) of 5$/, m => `${m[1]} de 5`],
  [/^(\d+) of (\d+)$/, m => `${m[1]} de ${m[2]}`],
  [/^(Slow|Fair|Good|Very good|Excellent)$/, m => tr(m[1])],
  [/^([\w\s,-]+(?:tide|Moon \w+|Moonrise|Moonset|Sunrise|Sunset)(?:, [\w\s-]+)*)$/, m => list(m[1])],
  [/^(\d+) MB used on this phone$/, m => `${m[1]} MB usados en este teléfono`],
  [/^(\d+) songs? · (\d+) MB(?: · ([\d.]+) GB free)?$/, m => `${m[1]} ${m[1] === '1' ? 'canción' : 'canciones'} · ${m[2]} MB${m[3] ? ` · ${m[3]} GB libres` : ''}`],
  [/^Saving (\d+) of (\d+): (.*)$/, m => `Guardando ${m[1]} de ${m[2]}: ${m[3]}`],
  [/^Downloading (\d+) of (\d+): (.*)$/, m => `Descargando ${m[1]} de ${m[2]}: ${m[3]}`],
  [/^Downloaded (\d+) songs? to this phone\.(?: (\d+) did not download: (.*))?$/, m => `${m[1] === '1' ? 'Se descargó 1 canción' : `Se descargaron ${m[1]} canciones`} a este teléfono.${m[2] ? ` ${m[2]} no se descargaron: ${m[3]}` : ''}`],
  [/^Saved (\d+) of (\d+) songs\.( (\d+) were already here\.)?( (\d+) did not save \(the phone may be out of space\): (.*))?$/, m => `Se guardaron ${m[1]} de ${m[2]} canciones.${m[3] ? ` ${m[4]} ya estaban aquí.` : ''}${m[5] ? ` ${m[6]} no se guardaron (el teléfono puede estar sin espacio): ${m[7]}` : ''}`],
  [/^These songs need (\d+) MB, but the app may only have (\d+) MB left\. Some may not save\.$/, m => `Estas canciones necesitan ${m[1]} MB, pero a la app le pueden quedar solo ${m[2]} MB. Algunas podrían no guardarse.`],
  [/^Added (\d+) songs?\.$/, m => `Se agregaron ${m[1]} canciones.`],
  [/^Could not save (.+)\. The phone may be out of space\.$/, m => `No se pudo guardar ${m[1]}. El teléfono puede estar sin espacio.`],
  [/^Restored (\d+) spots\.$/, m => `Se recuperaron ${m[1]} puntos.`],
  [/^Saved (\d+) charted rocks, reefs and islets\.$/, m => `Se guardaron ${m[1]} piedras, arrecifes e islotes marcados.`],
  [/^(\d+) of (\d+) map pieces · ([\d.]+) MB(.*)$/, m => `${m[1]} de ${m[2]} partes del mapa · ${m[3]} MB${m[4].replace(/ · (\d+) failed/, ' · $1 fallaron').replace(' · Done. Maps work offline now.', ' · Listo. Los mapas ya funcionan sin señal.').replace(' · Some pieces failed. Tap Download maps again to finish.', ' · Algunas partes fallaron. Toque Descargar mapas otra vez para terminar.').replace(' · Getting charted rocks and reefs…', ' · Bajando piedras y arrecifes marcados…')}`],
  [/^(.*) · Getting charted rocks and reefs…$/, m => `${toES(m[1])} · Bajando piedras y arrecifes marcados…`],
  [/^(\d+) km$/, m => `${m[1]} km`]
];
function toES(raw) {
  const s = raw.trim(); if (!s) return raw;
  let out = ES[s];
  if (out === undefined) for (const [re, f] of PAT) { const m = s.match(re); if (m) { out = f(m); break; } }
  if (out === undefined || out === s) return raw;
  return raw.replace(s, out);
}
let lang = 'en';
try { lang = localStorage.getItem('ff.lang') || ((navigator.language || '').toLowerCase().startsWith('es') ? 'es' : 'en'); } catch (e) {}
const origText = new WeakMap(), origAttr = new WeakMap();
const ATTRS = ['placeholder', 'aria-label', 'title'];
let busy = false;
function doNode(n) {
  if (n.nodeType === 3) {
    const p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return;
    if (!origText.has(n) || (origText.get(n).out !== n.nodeValue)) origText.set(n, { src: n.nodeValue, out: null });
    const o = origText.get(n); const v = lang === 'es' ? toES(o.src) : o.src;
    if (n.nodeValue !== v) n.nodeValue = v; o.out = n.nodeValue;
  } else if (n.nodeType === 1) {
    if (n.id === 'langBtn') return;
    let m = origAttr.get(n); if (!m) { m = {}; origAttr.set(n, m); }
    for (const a of ATTRS) if (n.hasAttribute(a)) {
      const cur = n.getAttribute(a); if (!m[a] || m[a].out !== cur) m[a] = { src: cur, out: null };
      const v = lang === 'es' ? toES(m[a].src) : m[a].src; if (cur !== v) n.setAttribute(a, v); m[a].out = v;
    }
    for (const c of n.childNodes) doNode(c);
  }
}
function run(root) { if (busy) return; busy = true; try { doNode(root); } finally { busy = false; } }
const mo = new MutationObserver(recs => { if (busy) return; busy = true; try { for (const r of recs) { if (r.type === 'characterData') doNode(r.target); else if (r.type === 'attributes') doNode(r.target); else r.addedNodes.forEach(doNode); } } finally { busy = false; } });
function setLang(l) {
  lang = l; try { localStorage.setItem('ff.lang', l); } catch (e) {}
  document.documentElement.lang = l; const b = document.getElementById('langBtn'); if (b) b.textContent = l === 'es' ? 'EN' : 'ES';
  if (b) b.setAttribute('aria-label', l === 'es' ? 'Switch to English' : 'Cambiar a español');
  run(document.body);
}
function start() {
  const h = document.querySelector('header');
  if (h && !document.getElementById('langBtn')) { const b = document.createElement('button'); b.id = 'langBtn'; b.style.cssText = 'min-height:32px;padding:0 10px;font-size:13px;border-radius:99px'; b.onclick = () => setLang(lang === 'es' ? 'en' : 'es'); h.appendChild(b); }
  setLang(lang);
  mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
}
