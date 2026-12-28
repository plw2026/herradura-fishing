/* The parts of the map people touch: what is at a point, rocks and reefs near the marina, maps for days with no signal. */
(() => {
'use strict';
const $ = id => document.getElementById(id), tr = (en, es) => document.documentElement.lang === 'es' ? es : en, esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const A = () => window.KWMap, km = d => d < 1 ? Math.round(d * 100) * 10 + ' m' : d.toFixed(d < 10 ? 1 : 0) + ' km';
const DIR = [['north', 'norte'], ['northeast', 'noreste'], ['east', 'este'], ['southeast', 'sureste'], ['south', 'sur'], ['southwest', 'suroeste'], ['west', 'oeste'], ['northwest', 'noroeste']], dirW = g => DIR[Math.round(g / 45) % 8][document.documentElement.lang === 'es' ? 1 : 0];
const P = {
  wall: '<path d="M3 6h8v7l3 6h7M3 6v14h18"/><path d="M15 6v6M12.500 9.500L15 12l2.500-2.500"/>', canyon: '<path d="M2.500 6l4 1.500L10 17l2 3 2-3 3.500-9.500 4-1.500"/><path d="M8 5c1.300 1 2.700 1 4 0s2.700-1 4 0"/>', rise: '<path d="M2.500 19c4 0 5-9 9.500-9s5.500 9 9.500 9z"/><path d="M5 5.500c1.300 1 2.700 1 4 0s2.700-1 4 0 2.700 1 4 0"/>', mount: '<path d="M2.500 20L10 7l3.500 5.500L16 9l5.500 11z"/>',
  rock: '<path d="M4 18l2-8 5-4 6 2.500 3 9.500z"/><path d="M11 6l1.500 6 5 1M12.500 12L9 18"/>', reef: '<path d="M12 20V9M12 13c-4 0-5-2-5-6M12 11c4 0 5-2 5-6M7 10c-2 0-3-1-3-3M17 9c2 0 3-1 3-3M5 20h14"/>', islet: '<path d="M3 17c3-1 4-7 9-7s6 6 9 7z"/><path d="M12 10V5M12 5c-2-1.500-3.500-1-4.500.5M12 5c2-1.500 3.500-1 4.500.5"/>', wreck: '<path d="M3 13h16l-2 5H7zM8 13V6l7 7"/>', mark: '<path d="M9 20l1.500-12h3L15 20zM12 8V4M7 20h10"/>',
  pic: '<rect x="3.500" y="5" width="17" height="14" rx="3"/><path d="M4 16l5-5 4 4 2.500-2.500L20 17M15.500 9.500h.01"/>', wave: '<path d="M2 9c2.500 0 2.500 2 5 2s2.500-2 5-2 2.500 2 5 2 2.500-2 5-2M2 15c2.500 0 2.500 2 5 2s2.500-2 5-2 2.500 2 5 2 2.500-2 5-2"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', down: '<path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/>', trash: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', star: '<path d="M12 4l2.500 5 5.500.8-4 3.900.9 5.500L12 16.600l-4.900 2.600.9-5.500-4-3.900 5.500-.8z"/>', cube: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM12 12l8-4.500M12 12v9M12 12L4 7.500"/>', fish: '<path d="M3 12c3-5 9-6 13-2l5-3v10l-5-3c-4 4-10 3-13-2z"/><circle cx="8" cy="11" r=".9" fill="currentColor"/>', boat: '<path d="M3 14h18l-2.500 5h-13zM12 14V4l6 7h-6"/>'
};
const ic = n => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || P.rock) + '</svg>';
const KIND = { wall: ['Steep drop', 'Caída fuerte'], canyon: ['Underwater canyon', 'Cañón submarino'], rise: ['Possible shoal', 'Posible bajo'], mount: ['Underwater mountain', 'Montaña submarina'] };
const SAY = {
  wall: ['The bottom falls from about 100 m to 500 m in a few kilometres. Small fish gather at the edge and big fish come to hunt.', 'El fondo cae de unos 100 m a 500 m en pocos kilómetros. En el borde se junta la carnada y los peces grandes llegan a cazar.'],
  canyon: ['Deep cuts in the edge of the shelf. The current brings food up through them.', 'Zanjas hondas en el borde de la plataforma. La corriente sube comida por ellas.'],
  rise: ['The map shows a rise. Check the bottom type with your sounder.', 'El mapa muestra una elevación. Confirme el tipo de fondo con su sonda.'],
  mount: ['Rises about {r} m above the deep bottom. Too deep to touch with a hook, but tuna and marlin pass over this kind of place.', 'Sube unos {r} m sobre el fondo. Muy hondo para llegar con el anzuelo, pero por encima de lugares así pasan atunes y marlines.']
};
const say = p => tr(...SAY[p.k]).replace('{r}', p.rise || '');
const NAMES = { rock: ['Rock', 'Piedra'], bare_rock: ['Rock above water', 'Piedra que sobresale'], stone: ['Rock', 'Piedra'], reef: ['Reef', 'Arrecife'], shoal: ['Shoal, shallow', 'Bajo, poca agua'], wreck: ['Wreck', 'Barco hundido'], obstruction: ['Obstruction', 'Obstáculo'], islet: ['Islet', 'Islote'] };
const icK = k => k === 'reef' || k === 'shoal' ? 'reef' : k === 'islet' ? 'islet' : k === 'wreck' || k === 'obstruction' ? 'wreck' : 'rock';
const mid = f => f.lat != null ? [f.lat, f.lon] : [f.g.reduce((a, p) => a + p[0], 0) / f.g.length, f.g.reduce((a, p) => a + p[1], 0) / f.g.length];
/* ---------- a sheet that slides up ---------- */
function sheet(html, cls) { let s = $('seaSheet'); if (!s) { s = document.createElement('div'); s.id = 'seaSheet'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); document.body.appendChild(s); s.addEventListener('click', e => { if (e.target === s || e.target.closest('.seaX')) close(); }); addEventListener('keydown', e => { if (e.key === 'Escape') close(); }); } s.className = cls || ''; s.innerHTML = '<div class="seaBox"><button class="seaX" aria-label="' + tr('Close', 'Cerrar') + '">' + ic('close') + '</button>' + html + '</div>'; s.hidden = false; requestAnimationFrame(() => s.classList.add('on')); return s; }
function close() { const s = $('seaSheet'); if (s) { s.classList.remove('on'); s.hidden = true; } }

const go = (label, dist, deg) => '<li><svg viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(' + Math.round(deg) + 'deg)"><path d="M12 3l6.500 17-6.500-4-6.500 4z" fill="currentColor"/></svg><span><small>' + label + '</small><b>' + km(dist) + '</b> <em>' + tr('to the ', 'al ') + dirW(deg) + ' · ' + Math.round(deg) + '°</em></span></li>';
// Positions describe named coastal areas, not coral coordinates or habitat boundaries.
// MarViva, Atlas Marino-Costero del Golfo de Nicoya (fig. 57), reproduced in
// the INCOP habitat assessment, fig. 3. Rounded reference centres for label placement.
const atlasURL = 'https://www.incop.go.cr/wp-content/uploads/general/ModPtoCaldera/DocumentosReferencia/21-Evaluacion%20Habitat%20Critico.pdf#page=5';
const sites = [
 ['Playa Balsitas',9.57,-85.13],['Isla Cabo Blanco',9.54,-85.11],['Playa Cabo Blanco',9.56,-85.10],
 ['Tambor · Punta Coco',9.73,-84.98],['Piedra Colorada',9.74,-84.94],['Punta Georgia',9.76,-84.93],
 ['Talolinga · Tortuga',9.77,-84.89],['Alcatraz · Tortuga',9.78,-84.90],['Curú',9.79,-84.92],
 ['Quesera',9.80,-84.90],['Negritos',9.82,-84.84],['Cedros',9.85,-84.86],
 ['Punta Leona',9.70,-84.67],['Punta Conejo · Herradura',9.65,-84.68],['Punta Guapinol · Jacó',9.59,-84.63],
 ['Punta Judas · Punta Mala',9.52,-84.52]
].map(([n,lat,lon])=>({n,k:'area',lat,lon,area:true}));
const tags = {spot:['My spot','Mi punto'],big:['Large submerged rock','Piedra grande sumergida'],peak:['Underwater rise','Bajo sumergido'],small:['Small rock','Piedra pequeña'],rock:['Rock','Piedra'],marl:['Marl / hard bottom','Marga / fondo duro'],reef:['Reef','Arrecife'],coral:['Coral','Coral'],drop:['Drop-off','Caída'],wreck:['Wreck','Naufragio'],bait:['Baitfish','Carnada'],catch:['Catch','Captura']};
Object.assign(NAMES,{coral:tags.coral,area:['Coral area ≈','Zona de coral ≈'],bare_rock:['Exposed rock','Roca expuesta']});
const cleanKind = k => Object.hasOwn(tags,k) ? k : 'spot';
const tagName = k => tr(...tags[cleanKind(k)]);
const depthVal = (d,ft) => !Number.isFinite(d)||d<=0 ? '—' : (d*(ft?1/.3048:1)<1?'<1':Math.round(d*(ft?1/.3048:1)))+(ft?' ft':' m');
const feet = () => A().LS.get('ff.depthUnit','m')==='ft', dual = d => depthVal(d,feet())+' · '+depthVal(d,!feet());
const wetDepth = f => KWSea.at(f.lat,f.lon)?.d || null;
const valid = f => f && Number.isFinite(f.lat) && Number.isFinite(f.lon) && Math.abs(f.lat)<=90 && Math.abs(f.lon)<=180;
const validSound = n => Number.isFinite(n) && n>0 && n<=11000;
const myMarks = () => A().LS.get('ff.spots.v1',[]).filter(valid).map(f=>({...f,k:cleanKind(f.kind),mine:true}));
const category = f => f.area || f.k==='coral' || f.k==='reef' ? 'coral' : ['small','big','marl','rock','bare_rock','stone'].includes(f.k)? 'rock' : f.mine?'mine': f.k==='islet'?'islet':f.k==='shoal'?'shoal':'shape';
const symbol = f => f.mine ? (category(f)==='rock'?'rock':category(f)==='coral'?'reef':'star') : f.area || f.k==='coral'?'reef':KIND[f.k]?f.k:icK(f.k);
let rawChart=[];
const originalName = f => f.n || f.name || '';
function charted(){
  return rawChart.filter(f => Object.hasOwn(NAMES,f.k));
}
const nearPlace = f => { let b = null, d = 14; for (const [n, la, lo] of A().PLACES) { const k = hav(la, lo, f.lat, f.lon); if (k < d) { d = k; b = n; } } return b ? tr('near ', 'cerca de ') + b.replace(' ≈', '') : ''; };
const featureType = f => f.mine ? tagName(f.k) : KIND[f.k] ? tr(...KIND[f.k]) : tr(...(NAMES[f.k] || ['Sea mark','Señal marítima']));
const nameOf = f => originalName(f) || [featureType(f),nearPlace(f)].filter(Boolean).join(' ');
const placeInfo = p => ({ n: tr(p.en, p.es), kind: tr(...KIND[p.k]), t: say(p), tag: 'drop' });
const dataInfo = f => f.mine ? {...f,kind:tagName(f.k),tag:f.k} :
  KIND[f.k] ? placeInfo(f) : {n:nameOf(f),kind:featureType(f),tag:f.k==='stone'||f.k==='bare_rock'?'rock':cleanKind(f.k),
   t:tr('OpenStreetMap feature. Check its position and depth with your sounder.','Referencia de OpenStreetMap. Confirme la posición y profundidad con su sonda.')};
const compareTo = (p,list) => list.map(f=>({...f,km:hav(p.lat,p.lon,f.lat,f.lon),dir:brg(p.lat,p.lon,f.lat,f.lon)})).sort((a,b)=>a.km-b.km);
const isRock = f=>['rock','bare_rock','stone','small','big','marl','reef','shoal','wreck','obstruction','coral'].includes(f.k);
function nearest(p){return compareTo(p,[...charted(),...myMarks()].filter(isRock))[0];}
function marks(){return [...(A().opts.rocks?[...charted(),...sites]:[]),...myMarks()];}
function center(){
 const c=A().map.getCenter(),fix=A().fix;
 return A().following && A().tracking ? (fix&&{...fix,boat:true}) : {lat:c.lat,lon:c.lng};
}
function dot(f,layer){
 const side = f.mine?31:f.area?32:25, cls = f.mine?'mine':category(f), name=nameOf(f);
 const icon=L.divIcon({className:'fhDot '+cls+(f.area?' area':''),iconSize:[side,side],iconAnchor:[side/2,side/2],html:ic(symbol(f))});
 const m=L.marker([f.lat,f.lon],{icon,keyboard:true,alt:name,riseOnHover:true,zIndexOffset:f.mine?750:f.area?130:40});
 m.bindTooltip(esc((f.area?'≈ ':'')+name),{className:'tip',direction:'top',offset:[0,-side/2]});
 m.on('click',()=>f.area?areaInfo(f):showPoint(f.lat,f.lon,dataInfo(f)));layer.addLayer(m);
}
// Polygons retain their outlines at every zoom. Show individual targets as the
// user zooms in. The searchable list always includes every individual record.
let chartDots,chartGroup;
// Relief candidates derived from GMRT topo-mask for this region. No substrate or
// fish classification. Local minima in smoothed depth, surrounded by deeper cells
// in >=19 of 24 directions. Require full survey support, a multi-cell summit,
// and at least 4 m difference from median depth on the comparison ring.
// Fields: latitude, longitude, summit depth, median ring depth, radius in metres.
const peaks=[[9.845586,-84.789419,32.8,38.2,300],[9.840728,-84.763103,27.2,35.0,300],[9.829933,-84.757072,34.0,45.5,360],[9.768394,-84.772971,38.5,48.0,300],[9.762995,-84.774068,37.2,48.5,300],[9.677144,-84.790515,71.2,76.2,300],[9.677144,-85.486239,852.8,916.6,540],[9.642041,-85.466502,923.5,962.6,540],[9.618277,-85.391941,522.0,550.1,300],[9.616657,-85.558607,1332.0,1436.2,540],[9.604234,-85.515844,1311.8,1361.2,900],[9.597212,-85.360143,400.0,460.2,900],[9.591271,-84.848081,132.2,137.5,240],[9.579927,-85.349178,462.2,537.8,540],[9.5594,-85.513103,1543.0,1785.8,1260],[9.55724,-85.50159,1511.0,1564.9,540],[9.549136,-85.302577,250.8,338.5,540],[9.53347,-85.476371,1295.5,1414.1,1260],[9.525366,-85.3108,500.0,562.4,300],[9.51294,-85.491721,1452.0,1698.6,1260],[9.501594,-85.096436,131.2,136.4,300],[9.501594,-85.101371,129.2,134.2,240],[9.501053,-85.078344,126.5,152.6,540],[9.497271,-85.093695,131.0,135.6,300],[9.491328,-84.985143,319.5,351.0,900],[9.488626,-85.478015,1497.2,1586.4,300],[9.483223,-84.996107,336.0,354.0,540],[9.481062,-85.015844,336.8,347.8,540],[9.479981,-85.02023,337.2,351.2,540],[9.479441,-85.441283,1064.8,1198.9,1260],[9.476199,-85.41716,1045.5,1084.8,540],[9.474038,-85.151809,276.0,310.2,900],[9.471876,-85.433059,1049.0,1104.0,300],[9.456746,-84.878783,365.8,551.2,540],[9.451343,-84.880976,365.0,633.6,540],[9.450802,-85.09534,486.8,505.2,300],[9.450262,-85.099726,486.0,503.9,300],[9.442697,-85.113432,479.5,538.6,900],[9.441076,-85.093147,524.2,543.8,540],[9.439995,-85.084923,524.5,546.4,300],[9.439454,-85.070669,576.5,598.4,540],[9.434591,-85.035033,581.2,607.4,540],[9.43405,-85.020779,593.5,620.5,540],[9.43297,-84.736787,105.8,122.4,300],[9.425404,-85.268586,582.8,674.8,1260],[9.424323,-84.79216,585.2,612.9,300],[9.375682,-85.291064,672.5,703.8,540],[9.37352,-85.28284,659.2,685.4,540],[9.367575,-85.271327,628.2,653.8,300],[9.365413,-84.763651,522.2,563.8,300],[9.364332,-85.266393,618.0,669.2,900],[9.363791,-85.084923,1582.0,1652.4,540],[9.355143,-85.300384,650.5,681.9,300],[9.351359,-84.711568,84.2,88.9,240],[9.340008,-85.282292,556.8,590.2,540],[9.338927,-85.288871,579.8,602.0,300],[9.338927,-85.296546,626.5,665.4,540],[9.337846,-85.144682,1652.5,1737.9,900],[9.336224,-85.282292,555.8,585.6,540],[9.3319,-85.256524,511.8,536.6,300],[9.329197,-85.249397,547.0,572.6,300],[9.327575,-85.077796,1736.2,1815.8,540],[9.318385,-85.402357,1094.2,1195.0,1260],[9.315142,-85.269682,426.0,467.9,300],[9.315142,-85.282292,534.0,557.1,300],[9.315142,-85.579989,2598.5,2674.5,540],[9.311358,-85.271875,438.2,476.8,300],[9.309736,-85.265844,458.8,482.9,300],[9.302708,-85.278454,513.0,535.0,300],[9.301627,-85.263651,476.0,499.0,540],[9.300005,-85.27023,470.5,492.1,540],[9.290815,-85.271875,477.0,498.9,540],[9.289193,-85.263651,454.2,476.2,300],[9.277299,-85.262007,449.8,508.6,1260],[9.277299,-85.579989,2530.8,2610.5,1260],[9.275677,-85.536678,2426.5,2549.9,1260],[9.271893,-85.147423,1777.0,1847.4,900],[9.265945,-85.580537,2548.8,2644.1,1260],[9.265405,-84.481305,168.0,210.5,540],[9.264864,-85.362336,1276.0,1342.1,540],[9.254051,-84.494463,239.2,273.8,300],[9.249184,-85.302577,1313.2,1431.0,300],[9.244859,-85.038871,1609.8,1678.6,900],[9.244318,-85.521327,2548.2,2615.6,900],[9.242155,-84.601371,110.5,116.5,300],[9.231882,-85.223081,1114.5,1247.0,300],[9.224312,-84.539967,350.8,381.4,540],[9.21566,-84.545998,366.0,403.8,300],[9.211334,-84.413322,607.0,653.8,300],[9.204305,-84.561897,388.2,417.8,300],[9.203223,-85.516393,2810.8,2887.4,1260],[9.198897,-85.534485,2833.2,2902.5,1260],[9.190785,-85.584923,3044.5,3138.8,1260],[9.181592,-85.470888,2833.0,2900.2,1260],[9.176725,-85.482401,2840.2,2938.2,1260],[9.174021,-84.799836,737.2,760.9,1260],[9.16645,-85.287226,3081.2,3223.8,540],[9.164827,-85.4983,2913.0,2987.8,1260],[9.163746,-84.799287,741.8,778.8,1260],[9.15996,-85.291064,3070.2,3294.4,900],[9.15996,-85.32341,3152.8,3395.1,1260],[9.156174,-84.820669,787.8,817.8,540],[9.154011,-84.810252,778.5,805.6,540],[9.152388,-84.838213,867.5,907.8,540],[9.146439,-84.360691,565.8,588.5,300],[9.146439,-85.553125,3160.2,3284.0,1260],[9.144816,-84.365077,564.0,602.9,300],[9.143735,-85.287226,3374.2,3454.5,540],[9.139408,-84.356305,554.0,582.6,300],[9.131295,-85.325603,3359.5,3626.2,900],[9.130213,-84.405099,744.2,828.4,300],[9.124264,-84.800932,864.5,916.9,540],[9.1221,-85.194572,2928.2,2990.6,540],[9.098301,-85.506524,2983.0,3055.2,300],[9.089646,-85.512555,2721.2,3013.0,900],[9.0864,-85.46705,2043.0,2230.5,540],[9.085859,-84.265844,471.2,490.2,540],[9.084236,-84.649068,1442.5,1499.8,540],[9.082614,-85.427029,2658.2,2771.5,300],[9.08045,-85.51091,2816.0,2896.2,540],[9.079368,-85.453893,1901.8,2115.9,900],[9.078286,-85.412226,2790.8,3059.2,900],[9.071254,-85.443476,2144.5,2250.9,300],[9.065844,-85.460471,1821.5,2089.1,1260],[9.062598,-85.478564,1746.0,2066.0,900],[9.054484,-85.367818,3236.5,3333.1,540],[9.054484,-85.446217,2059.5,2461.4,1260],[9.05232,-85.490077,1965.2,2217.8,900],[9.047992,-84.869463,2257.8,2335.8,540],[9.039877,-84.891941,2190.8,2277.4,540],[9.026351,-85.445669,2593.2,2729.9,540],[9.024187,-84.329989,697.5,720.6,300],[9.024187,-85.532292,2701.0,3018.9,900],[9.017695,-85.550932,2866.2,2988.0,900],[9.012284,-84.310252,725.8,751.8,540],[9.008497,-85.282292,3219.8,3379.9,900],[9.006333,-85.558607,2780.5,2939.5,900],[9.005251,-85.510362,2522.8,2974.4,1260],[9.00471,-85.541612,2826.0,3006.8,540],[9.004169,-84.320669,771.5,799.9,540],[9.003628,-85.43909,2909.8,2990.5,540],[9.002546,-84.180318,193.2,226.8,240],[8.997676,-85.493366,2888.2,2981.2,540],[8.996053,-85.547643,2699.8,2933.1,900],[8.992265,-85.572314,2639.2,2813.8,540],[8.990101,-85.295998,3166.2,3240.0,540],[8.983067,-85.555866,2630.5,2770.9,540],[8.977656,-85.58273,2666.8,2748.0,540],[8.977115,-84.646875,1066.8,1164.4,1260],[8.973868,-85.565735,2542.0,2686.4,540],[8.970622,-84.630976,1027.2,1079.4,540],[8.963587,-84.632072,1038.2,1088.9,540],[8.962505,-85.575055,2649.2,2729.9,540],[8.961423,-85.317379,3063.8,3132.1,900],[8.957094,-85.249397,3128.5,3194.5,540],[8.9506,-85.30148,3055.8,3127.0,540],[8.944106,-84.899616,3120.0,3189.5,1260],[8.940859,-84.198958,491.8,511.8,300],[8.937612,-84.389748,1238.8,1301.8,540],[8.93653,-84.200603,494.2,531.1,300],[8.931118,-84.309704,968.5,1006.1,300],[8.930577,-84.753235,2584.0,2704.8,1260],[8.929495,-84.200603,470.5,526.4,300],[8.923542,-84.2017,473.2,503.2,300],[8.917048,-84.883717,3153.2,3221.5,1260],[8.915424,-84.2017,408.5,449.1,300],[8.914883,-85.161129,2949.8,3044.2,540]].map(([lat,lon,top,rim,radius],i)=>({lat,lon,top,rim,radius,rise:rim-top,no:i+1,k:'peak'}));
const peakName=p=>tr('Rise ','Bajo ')+String(p.no).padStart(3,'0');
const nearPeaks=(origin,list=peaks)=>KWSea.fine&&valid(origin)?compareTo(origin,list):[];
const peakAt=(lat,lon)=>KWSea.fine&&peaks.find(p=>Math.abs(p.lat-lat)<.00001&&Math.abs(p.lon-lon)<.00001);
const pkVal=v=>depthVal(v,feet());
const pkSmall=peaks.filter(p=>p.top<=200);
let peakLayer,peakMode='shelf',showSubset=null;
const pkRef=p=>{
 let best=Infinity,where='';
 for(const [n,lat,lon] of A().PLACES){
   const k=hav(p.lat,p.lon,lat,lon);
   if(k<best){best=k;where=shortDir(brg(lat,lon,p.lat,p.lon))+' · '+n.replace(' ≈','');}
 }
 return where.replace(' · ',tr(' of ',' de '));
};
function pkProfile(p){
 const a=[];
 for(let i=-10;i<=10;i++){
   const [la,lo]=dest(p.lat,p.lon,i*p.radius/10000,90),v=KWSea.at(la,lo)?.d;
   if(!v)return ic('mount');
   a.push(v);
 }
 const lo=Math.min(...a),hi=Math.max(...a),y=v=>(9+(v-lo)*27/Math.max(1,hi-lo)).toFixed(1);
 const line='M'+a.map((v,i)=>4*i+' '+y(v)).join(' L');
 return '<svg viewBox="0 0 80 45" class="pkProfile" aria-hidden="true"><path d="'+line+' V45 H0 Z" fill="#348a91"/><path d="'+line+'" stroke="#8dffe5" fill="none" stroke-width="2"/><circle fill="#ffd664" stroke="#122e39" cx="40" cy="'+y(a[10])+'" r="4"/></svg>';
}
function drawPeaks(){
 if(!peakLayer)return;
 peakLayer.clearLayers();
 if(!KWSea.fine||!A().opts.peaks)return;
 const m=A().map,z=m.getZoom(),b=m.getBounds().pad(.15);
 const shown=(showSubset||peaks).filter(p=>b.contains([p.lat,p.lon])).sort((a,b)=>a.top-b.top);
 // Keep positions fixed. If markers touch, group them at the shallowest record
 // and zoom into the group on tap instead of moving individual rocks apart.
 const groups=[];
 for(const p of shown){
   const ll=[p.lat,p.lon],xy=m.latLngToContainerPoint(ll);
   const g=groups.find(g=>Math.abs(g.x-xy.x)<(z>=11?44:33)&&Math.abs(g.y-xy.y)<(z>=11?51:34));
   if(g)g.items.push(p);else groups.push({x:xy.x,y:xy.y,items:[p]});
 }
 for(const {items} of groups){
   const p=items[0],ll=[p.lat,p.lon],multi=items.length>1;
   const large=z>=11||p.top<=200||multi||!!showSubset;
   const name=multi?items.length+tr(' rises · zoom in',' bajos · acercar'):peakName(p)+' · ≈'+pkVal(p.top)+' · ↑'+pkVal(p.rise);
   const caption=multi?items.length+tr(' rises',' bajos'):pkVal(p.top);
   const icon=L.divIcon({className:'pkMarker'+(large?' full':' tiny'),iconSize:[32,32],iconAnchor:[16,16],
     html:'<i>'+(multi?items.length:large?ic('mount'):'')+'</i>'+(large&&(z>=11||showSubset?.length<=3)?'<b>'+caption+'</b>':'')});
   const mark=L.marker(ll,{icon,title:name,alt:name,keyboard:true,riseOnHover:true,bubblingMouseEvents:false,zIndexOffset:large?370:10});
   mark.on('click',()=>{
     if(!multi)return openPeak(p);
     A().pause();
     const bbox=L.latLngBounds(items.map(q=>[q.lat,q.lon]));
     const zoom=Math.min(16,Math.max(z+1,m.getBoundsZoom(bbox,false,L.point(120,Math.min(m.getSize().y*.7,350)))));
     m.setView(bbox.getCenter(),zoom,{animate:false});
   });
   peakLayer.addLayer(mark);
 }
}
function openPeak(p){
 if(!p||!KWSea.fine)return;
 close();dismiss(true);A().pause();
 A().map.setView([p.lat,p.lon],p.radius>600?13:14,{animate:false});
 showPoint(p.lat,p.lon,{peak:p,n:peakName(p),kind:pkRef(p),tag:'peak'});
}
function peakFacts(p){
 return '<div class="pkFacts"><div><small>'+tr('Top depth','Hasta la cima')+'</small><b>≈'+pkVal(p.top)+'</b></div><div><small>'+tr('Rise','Se eleva')+'</small><b>↑ '+pkVal(p.rise)+'</b></div><div><small>'+tr('Around it','Alrededor')+'</small><b>≈'+pkVal(p.rim)+'</b></div></div>'+
 '<p class="pkHint">GMRT · '+tr('Typical depth at ~','Fondo típico a ~')+p.radius+' m. '+tr('Check for rock with your sounder.','Confirme si es roca con la sonda.')+'</p>';
}
// Regional note only. No point geometry can be inferred from a narrative hazard report.
function bayNote(p){
 if(!p||hav(p.lat,p.lon,9.6465,-84.6765)>5)return '';
 return '<p class="pkBay"><b>Bahía Herradura · Roca Havannah</b> '+tr('Submerged hazard reported in the bay. No precise position here. Check current official charts.','Peligro sumergido reportado en la bahía. Sin posición precisa aquí. Consulte cartas oficiales vigentes.')+' <small>NGA 153 · 2021</small></p>';
}
function peakList(origin){
 if(KWSea.ok&&!KWSea.fine)return toast(tr('Open online to load detailed relief.','Abra con internet para cargar el relieve detallado.'));
 const here=center()||mapOrigin(),gps=A().fix;
 let p=valid(origin)?{...origin,boat:!!(gps&&hav(gps.lat,gps.lon,origin.lat,origin.lon)<.005)}:here||gps;
 if(!p||!KWSea.fine)return;
 const s=sheet('<h3>'+tr('Nearby rises','Bajos cerca')+'</h3>'+
 '<div class="pkOrigins" id="pkOrigin"></div><div id="pkFilter"></div><div id="pkResults"></div>','pkSheet');
 let mode=peakMode,amount=12,list=[],mine=false;
 function render(){
   mine=mode==='mine';
   const source=mine?myMarks().filter(f=>['rock','big','small','marl','coral','reef','peak'].includes(f.k)):mode==='shelf'?pkSmall:mode==='strong'?pkSmall.filter(f=>f.rise>=10):peaks;
   list=compareTo(p,source);
   $('pkOrigin').innerHTML='<span>'+tr('From ','Desde ')+(p.boat?'GPS':tr('map center','el mapa'))+'</span>'+(gps&&here&&!here.boat?'<button data-pk="switch">'+(p.boat?tr('Use map','Usar mapa'):tr('Use GPS','Usar GPS'))+'</button>':'')+
   (list.length>3?'<button data-pk="local">'+tr('Closest 3','Ver 3 cerca')+'</button>':'')+'<button data-pk="fit" '+(list.length?'':'disabled')+'>'+tr('Map','Mapa')+' ('+list.length+')</button>';
   $('pkFilter').innerHTML=[['shelf','≤ '+pkVal(200)],['strong','↑ '+pkVal(10)+'+'],['all',tr('All','Todos')],['mine',tr('Saved','Guardados')]].map(([k,n])=>'<button data-mode="'+k+'" aria-pressed="'+(mode===k)+'">'+n+'</button>').join('');
   $('pkResults').innerHTML='<div class="pkExplain">'+(mine?tr('Rocks, reefs and rises saved on this phone.','Piedras, arrecifes y bajos guardados en este teléfono.'):
   (mode==='strong'?tr('Top ≤ ','Cima ≤ ')+pkVal(200)+'. ':'')+tr('Top = water above the high point. ↑ = height above nearby bottom.','Cima = agua sobre el bajo. ↑ = altura sobre el fondo vecino.'))+'</div>'+
   (mine?'':'<div class="pkCaution">'+tr('GMRT estimates. Confirm rock or coral with your sonar.','Estimados GMRT. Confirme roca o coral con su sonda.')+'</div>')+
   list.slice(0,amount).map((f,i)=>{
     const d=mine?validSound(f.soundM)?f.soundM:wetDepth(f):f.top;
     const attention=window.KWTrips?.caution(f);
     const value=mine?(validSound(f.soundM)?tr('Recorded ','Guardado '):tr('Map ≈','Mapa ≈')):tr('Top ≈','Cima ≈');
     return '<div class="pkRow"><button class="pkOpen" data-pmap="'+i+'">'+(mine?ic('star'):pkProfile(f))+
     '<span><strong>'+(f.km<.01?tr('Here','Aquí'):km(f.km)+' '+shortDir(f.dir))+' <small>· '+esc(mine?nameOf(f):peakName(f))+'</small></strong><b>'+value+pkVal(d)+(mine?'':' <em>↑ '+pkVal(f.rise)+'</em>')+'</b><small>'+esc(attention|| (mine?tagName(f.k):pkRef(f)))+'</small></span></button>'+
     (KWDive.ok()&&wetDepth(f)?'<button class="pkSee" aria-label="3D '+esc(mine?nameOf(f):peakName(f))+'" data-p3="'+i+'">'+ic('cube')+'3D</button>':'')+'</div>';
   }).join('')+(!list.length?'<p>'+tr('No saved rocks yet. Tap Save here and pick the type of structure.','Aún no hay piedras guardadas. Toque Guardar aquí y elija el tipo de fondo.')+'</p>':'')+
   (list.length>amount?'<button class="pkExtra" data-pk="more">'+tr('Show more','Ver más')+' ('+(list.length-amount)+')</button>':'')+
   (A().fix&&KWSea.at(A().fix.lat,A().fix.lon)?.d?'<button class="pkExtra" data-pk="save">'+tr('Save large rock at GPS','Marcar piedra grande en GPS')+'</button>':'')+
   '<button class="pkExtra" data-pk="rocks">'+tr('Other rocks & reef areas','Otras piedras y zonas de arrecife')+' ›</button>'+
   '<p class="pkExplain">'+tr('Central Pacific of Costa Rica. Only rises with enough survey coverage. Some features are smaller than the grid. No live sonar. Use official charts.','Pacífico central de Costa Rica. Solo bajos con cobertura suficiente. Se pueden omitir piedras pequeñas. Sin sonar en vivo. Use cartas oficiales.')+'</p>';
 }
 s.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   const {mode:m,pk,pmap,p3}=b.dataset;
   if(m){mode=m;if(m!=='mine')peakMode=m;amount=12;render();return;}
   if(pmap!=null){const f=list[+pmap];if(mine)locate(f);else openPeak(f);return;}
   if(p3!=null){const f=list[+p3];close();KWDive.open(f.lat,f.lon);return;}
   if(pk==='more'){amount+=18;render();return;}
   if(pk==='switch'){const f=A().fix;if(!p.boat&&!f)return close();p=p.boat?here:{...f,boat:true};render();return;}
   if(pk==='rocks'){close();rocks();return;}
   if(pk==='save'){const f=A().fix;close();if(f&&wetDepth(f))A().spot({lat:f.lat,lon:f.lon,kind:'big',depth:wetDepth(f)});else toast(tr('Check GPS.','Revise su GPS.'));return;}
   if((pk==='fit'||pk==='local')&&list.length){
     close();dismiss(true);A().pause();clearResults();
     const subset=pk==='local'?list.slice(0,3):list;
     const m=A().map,covered=$('fhDock').offsetHeight;
     const pts=subset.map(f=>[f.lat,f.lon]);
     if(pk==='local'&&KWSea.at(p.lat,p.lon))pts.push([p.lat,p.lon]);
     m.fitBounds(pts,{paddingTopLeft:[35,104],paddingBottomRight:[60,Math.min(covered+55,m.getSize().y*.46)],maxZoom:14,animate:false});
     if(mine){focusResults(subset);return;}
     if(!A().opts.peaks){A().opts.peaks=true;A().LS.set('ff.layers',A().opts);}
     showSubset=subset;$('fhClear').hidden=false;
     drawPeaks();
   }
 };
 render();
}
function mapOrigin(){
 const c=A().map.getCenter();
 return {lat:c.lat,lon:c.lng};
}
function updateNear(p,assign){
 p ||= mapOrigin(); // No position fix: label distances from map, never from GPS.
 const row=$('pkNear');
 if(!row)return;
 row.hidden=!KWSea.fine||!p||!KWSea.at(p.lat,p.lon);
 if(row.hidden)return;
 const list=showSubset||(peakMode==='all'?peaks:peakMode==='strong'?pkSmall.filter(f=>f.rise>=10):pkSmall);
 let best=null,d=Infinity;
 for(const f of list){const r=hav(p.lat,p.lon,f.lat,f.lon);if(r<d){best=f;d=r;}}
 if(!best)return;
 const dir=shortDir(brg(p.lat,p.lon,best.lat,best.lon));
 const name=tr('Nearby rises','Bajos cerca');
 assign('pkBrowse',ic('mount')+'<b>'+name+' ›</b><span>'+(d<.01?tr('Here','Aquí'):km(d)+' '+dir)+' · '+(p.boat?'GPS':tr('map','mapa'))+'</span>');
 const see=$('pk3');see.hidden=!KWDive.ok();see._target=best;
 see.setAttribute('aria-label',tr('Nearest rise in 3D','Bajo más cercano en 3D')+' · '+peakName(best));
}
// Public links use the regional record number only. Wait for the normal app
// sign-in and the map layout before opening the selected card.
function landingPeak(){
 const u=new URL(location.href),n=Number(u.searchParams.get('bajo'));
 if(!Number.isInteger(n)||!peaks[n-1]||u.hash!=='#map')return;
 const lock=$('lock');
 const run=()=>{
   if(lock&&!lock.classList.contains('hide'))return;
   observer.disconnect();
   KWSea.load().then(()=>setTimeout(()=>{
     if(!$('v-map').classList.contains('show'))return;
     if(!KWSea.fine)return toast(tr('Reopen online for detailed seabed data.','Abra con internet para descargar el fondo detallado.'));
     A().map.invalidateSize();openPeak(peaks[n-1]);
   },180)).catch(()=>{});
 };
 const observer=new MutationObserver(run);
 if(lock)observer.observe(lock,{attributes:true,attributeFilter:['class']});
 run();
}
function initPeaks(){
 const m=A().map;peakLayer=L.layerGroup().addTo(m);
 $('fhDock').insertAdjacentHTML('afterbegin','<div id="pkNear" hidden><button id="pkBrowse"></button><button id="pk3">'+ic('cube')+'3D</button></div>');
 $('pkBrowse').onclick=peakList;
 $('pk3').onclick=()=>{const p=$('pk3')._target;if(p)KWDive.open(p.lat,p.lon);};
 m.on('moveend resize fhunits',drawPeaks);
 landingPeak();
 KWSea.load().then(()=>{drawPeaks();update();}).catch(()=>{});
}
function redrawDots(){
 if (!chartDots) return;
 chartDots.clearLayers();
 const map=A().map,z=map.getZoom(),b=map.getBounds().pad(.26);
 for(const f of [...charted(),...sites]){
   if(!b.contains([f.lat,f.lon]))continue;
   if(f.area?z<=13:!f.g||z>=13||(z>=10&&f.k!=='islet'&&f.k!=='bare_rock'))dot(f,chartDots);
 }
}
function drawChart(layer){
 const list=A().LS.get('ff.osmrocks',[]);
 rawChart=list.map(f=>{
   if(!f)return null;
   if(!valid(f) && !f.g?.length)return null;
   const [lat,lon]=mid(f);return {...f,n:f.name||'',lat,lon};
 }).filter(valid);
 chartGroup=layer;chartDots=L.layerGroup().addTo(layer);
 for(const f of rawChart){
   if(f.g?.length>2){
     const reef=['reef','coral','shoal'].includes(f.k);
     const poly=L.polygon(f.g,{color:reef?'#ff875b':'#fff1c9',weight:reef?2.6:1.6,fillColor:reef?'#ff956f':'#604531',fillOpacity:f.k==='islet'?.06:.37,bubblingMouseEvents:false});
     poly.on('click',e=>showPoint(e.latlng.lat,e.latlng.lng,dataInfo(f)));layer.addLayer(poly);
   }else if(!Object.hasOwn(NAMES,f.k)){
     const m=L.circleMarker([f.lat,f.lon],{radius:5,color:'#082339',weight:2,fillColor:'#f8cb5a',fillOpacity:1,bubblingMouseEvents:false});
     m.on('click',()=>showPoint(f.lat,f.lon,{n:f.name||featureType(f)}));layer.addLayer(m);
   }
 }
 redrawDots();
}
function drawMine(layer){for (const f of myMarks())dot(f,layer);}
function dismiss(noPan=false){
 showPoint.n=(showPoint.n||0)+1;
 $('info').classList.remove('show');$('v-map').classList.remove('fhInspect');$('legend').classList.remove('open');
 $('legend').setAttribute('aria-expanded','false');if(pointer){
   const pos=pointer.getLatLng();pointer.remove();pointer=null;
   if(noPan!==true){
     if(A().tracking&&A().following)A().recenter();
     else A().map.panTo(pos,{animate:false});
   }
 }
 update();
}
function locate(f){
 close();dismiss();A().pause();
 if(f.area){areaInfo(f);return;}
 if(!KWSea.at(f.lat,f.lon) && KWSea.ok){toast(tr('Outside this map. Your saved mark is still in Spots.','Fuera del mapa. Su marca sigue en Puntos.'));return;}
 const m=A().map;
 const shape=!!KIND[f.k];
 m.setView([f.lat,f.lon],shape?12:15,{animate:false});
 const info=f.id&&!f.mine&&!shape?dataInfo({...f,k:cleanKind(f.kind),mine:true}):f.mine||shape||f.k?dataInfo(f):f;
 showPoint(f.lat,f.lon,info);
}
function areaInfo(f){
 close();dismiss();A().pause();
 const m=A().map;m.setView([f.lat,f.lon],12,{animate:false});
 const s=sheet('<h3>'+esc(f.n)+'</h3><p class="fhKicker">'+tr('Coral reported in this area','Coral reportado en esta zona')+'</p><p>'+tr('This is a named stretch of coast. The symbol is a regional reference. It does not pinpoint individual coral heads or show reef boundaries.','Es un sector de la costa. El símbolo solo ubica la zona general. No identifica cada coral ni los límites del arrecife.')+'</p><p>'+tr('Protect the reef. Keep anchors off coral and check local protected areas.','Cuide el arrecife. Evite anclar sobre coral y revise las áreas protegidas.')+'</p><p class="seaLead"><a href="'+atlasURL+'" target="_blank" rel="noopener">MarViva · Atlas del Golfo de Nicoya ↗</a> · '+tr('INCOP, figure 3','INCOP, figura 3')+'</p><button class="fhWide" id="fhViewArea">'+tr('Explore this area','Explorar la zona')+'</button>');
 s.onclick=null;$('fhViewArea').onclick=close;
}
function rocks(){
 const p=center() || A().map.getCenter(),origin=p.lon==null?{lat:p.lat,lon:p.lng}:p;
 const C=charted(),mine=myMarks(),items=compareTo(origin,[...mine,...C,...sites,...KWSea.places.map(f=>({...f,n:tr(f.en,f.es)}))]);
 let selected='all';
 const filters=[['all','All','Todo'],['rock','Rocks','Piedras'],['coral','Reefs & coral','Arrecifes y coral'],['mine','Mine','Mis puntos'],['slope','Drops & shoals','Caídas y bajos'],['islet','Islets','Islotes']];
 const s=sheet('<h3>'+tr('Rocks & reefs','Piedras y arrecifes')+'</h3><p class="seaLead">'+tr('Nearest','Más cerca')+' · '+(origin.boat?tr('from your GPS','desde su GPS'):tr('from map center','desde el centro del mapa'))+'</p><button id="pkLink">'+ic('mount')+tr('Find underwater rises','Buscar bajos sumergidos')+' ›</button><div class="fhFilters">'+filters.map(([k,en,es])=>'<button data-filter="'+k+'" aria-pressed="'+(k===selected)+'">'+ic(({all:'stack',rock:'crag',coral:'reef',mine:'star',slope:'canyon',islet:'islet'})[k])+tr(en,es)+'</button>').join('')+'</div>'+
  '<input id="fhSearch" type="search" placeholder="'+tr('Find a place or saved mark','Buscar una zona o marca')+'" aria-label="'+tr('Search','Buscar')+'"><div class="fhCount"><b id="fhTotal"></b><button id="fhFit">'+tr('Show on map','Ver en mapa')+'</button></div><p id="fhNote"></p><div id="fhRows"></div>','fhSearchSheet');
 $('pkLink').insertAdjacentHTML('afterend',bayNote(origin));$('pkLink').onclick=peakList;
 const norm=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 let visible;
 function paintRows(){
   const term=norm($('fhSearch').value.trim());
   visible=items.filter(f=>{
    if(selected==='mine'?!f.mine:selected==='slope'?!['shape','shoal'].includes(category(f))&&f.k!=='drop':selected!=='all'&&selected!==category(f))return false;
    return !term || norm([nameOf(f),featureType(f),f.note,f.sp,nearPlace(f)].join(' ')).includes(term);
   });
   $('fhTotal').textContent=visible.length+tr(' results',' resultados');$('fhFit').disabled=!visible.length;
   $('fhNote').textContent=tr('≈ Coral areas are approximate. Bare rock can be above water.','≈ Zonas de coral aproximadas. Una roca expuesta puede estar fuera del agua.');
   $('fhRows').innerHTML=visible.map((f,i)=>{
      const d=f.area?null:wetDepth(f),sd=validSound(f.soundM)?f.soundM:0;
      const details=[f.area?tr('Reported area','Zona reportada'):f.mine?tr('My mark','Mi marca'):KIND[f.k]?tr('Relief','Relieve'):'OSM',featureType(f),sd?(f.source==='GPX'?'GPX ':'Sonar ')+depthVal(sd,feet()):d?'≈'+depthVal(d,feet()):''].filter(Boolean).join(' · ');
      return '<button class="seaRow" data-i="'+i+'"><i class="fhDot '+(f.mine?'mine':category(f))+'">'+ic(symbol(f))+'</i><span><b>'+esc(nameOf(f))+'</b><small>'+esc(details)+'</small></span><em>'+(f.area?'≈'+Math.round(f.km)+' km':km(f.km))+'<small>'+shortDir(f.dir)+'</small></em></button>';
   }).join('')||'<p>'+tr('No matches. Save a rock at your GPS position or choose another filter.','Sin resultados. Guarde una piedra con su GPS o pruebe otro filtro.')+'</p>';
 }
 $('fhSearch').oninput=paintRows;
 s.onclick=e=>{
   const b=e.target.closest('[data-i]'),t=e.target.closest('[data-filter]');
   if(b)locate(visible[+b.dataset.i]);
   if(t){selected=t.dataset.filter;s.querySelectorAll('[data-filter]').forEach(v=>v.setAttribute('aria-pressed',v===t));paintRows();}
   if(e.target.closest('#fhFit')&&visible.length){
     close();dismiss();A().pause();const m=A().map;
     if(!A().opts.rocks){A().opts.rocks=true;A().LS.set('ff.layers',A().opts);chartGroup.addTo(m);}
     m.fitBounds(visible.map(f=>[f.lat,f.lon]),{paddingTopLeft:[46,58],paddingBottomRight:[60,160],maxZoom:visible.some(f=>f.area)?12:15,animate:false});
     focusResults(visible);
   }
 };
 paintRows();
}
let highlights;
function focusResults(list){
 const m=A().map;highlights?.remove();highlights=L.layerGroup().addTo(m);
 // Small overview marks preserve the individual positions even when icons touch.
 for(const f of list)L.circleMarker([f.lat,f.lon],{radius:f.area?7:4,weight:1.75,color:'#062638',fillColor:f.area?'#ff8e7c':f.mine?'#53ffcf':'#ffda79',fillOpacity:.95,bubblingMouseEvents:false}).on('click',()=>locate(f)).addTo(highlights);
 $('fhClear').hidden=false;
}
function clearResults(){if(showSubset){showSubset=null;drawPeaks();}highlights?.remove();highlights=null;if($('fhClear'))$('fhClear').hidden=true;}
function spotFields(s){
 const ft=feet(),v=validSound(s.soundM)?+(s.soundM/(ft?.3048:1)).toFixed(2):'';
 return '<div class="fhForm"><label>'+tr('What did you find?','¿Qué encontró?')+'<select id="fhKind">'+Object.keys(tags).map(k=>'<option value="'+k+'" '+(k===cleanKind(s.kind)?'selected':'')+'>'+tagName(k)+'</option>').join('')+'</select></label>'+
 '<label>'+(s.source==='GPX'&&validSound(s.soundM)?tr('Depth from GPX','Profundidad del GPX'):tr('Your sonar reading (optional)','Lectura de su sonar (opcional)'))+'<span><input type="text" inputmode="decimal" id="fhSound" placeholder="—" value="'+v+'"><select id="fhUnit" aria-label="'+tr('Unit','Unidad')+'"><option>m</option><option '+(ft?'selected':'')+'>ft</option></select></span></label></div>';
}
function readFields(s){
 const text=$('fhSound').value.trim().replace(',','.'),v=Number(text)*($('fhUnit').value==='ft'?.3048:1);
 if(text&&(!/^\d+(\.\d+)?$/.test(text)||!validSound(v))){toast(tr('Enter a positive sonar depth or leave it blank.','Indique una profundidad positiva o deje el campo vacío.'));$('fhSound').focus();return null;}
 const same=text===$('fhSound').defaultValue && $('fhUnit').value===(feet()?'ft':'m');
 return {kind:cleanKind($('fhKind').value),soundM:text?(same&&validSound(s.soundM)?s.soundM:v):null,source:same&&s.source==='GPX'?'GPX':''};
}
// Local GPX import. A waypoint elevation (ele) is never a water depth.
// Garmin's GpxExtensions v3 Depth is explicitly in metres.
function readGPX(xml){
 if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('xml');
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 if(doc.documentElement.localName!=='gpx'||doc.getElementsByTagName('parsererror').length)throw Error('xml');
 const time=Date.now(),key=f=>JSON.stringify([f.lat,f.lon,f.n]),seen=new Set(myMarks().map(key)),pending=[];
 let duplicate=0,invalid=0,outside=0;
 for(const el of doc.documentElement.children){
   if(el.localName!=='wpt')continue;
   const la=el.getAttribute('lat')?.trim(),lo=el.getAttribute('lon')?.trim();
   const p={lat:Number(la),lon:Number(lo)};
   if(!la||!lo||!valid(p)){invalid++;continue;}
   const q=KWSea.at(p.lat,p.lon);if(!q){outside++;continue;}
   const field=k=>Array.from(el.children).find(x=>x.localName===k)?.textContent.trim()||'';
   p.n=(field('name')||'GPX '+fmtLL(p.lat,p.lon)).slice(0,128);
   if(seen.has(key(p))){duplicate++;continue;}
   seen.add(key(p));
   const sym=field('sym'),v=(p.n+' '+sym).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
   const kinds=[['small',/\b(small rock|piedra pequena|piedrita|roca pequena)s?\b/],['marl',/\b(marl|marga|hard bottom|fondo duro)\b/],['coral',/\b(coral|corales)\b/],['reef',/\b(arrecife|reef)s?\b/],['rock',/\b(rock|piedra|roca)s?\b/],['wreck',/\b(wreck|naufragio)\b/]];
   const k=kinds.find(([,re])=>re.test(v))?.[0]||'spot';
   const dep=Number(el.getElementsByTagNameNS('http://www.garmin.com/xmlschemas/GpxExtensions/v3','Depth')[0]?.textContent);
   const note=Array.from(new Set([field('desc'),field('cmt'),sym].filter(Boolean))).join(' · ').slice(0,480);
   pending.push({...p,id:'g'+time+'-'+pending.length,note,sp:'',source:'GPX',kind:k,depth:q.d||null,soundM:validSound(dep)?dep:null,at:time});
 }
 return {pending,duplicate,invalid,outside};
}
function importGPX(){
 const s=sheet('<h3>'+tr('Import waypoints','Importar puntos')+'</h3><p>'+tr('Choose a Garmin GPX file. This reads saved waypoints on your phone. It skips tracks and routes. No file is uploaded.','Elija un archivo GPX de Garmin. Se leen los puntos guardados en su teléfono y se omiten recorridos y rutas. El archivo se queda en este dispositivo.')+'</p>'+
  '<input type="file" accept=".gpx,.xml,application/gpx+xml" hidden id="fhFile"><button class="fhWide" id="fhChoose">'+tr('Choose GPX file','Elegir archivo GPX')+'</button><div id="fhPreview" aria-live="polite"></div>');
 s.onclick=null;
 const file=$('fhFile'),preview=$('fhPreview');
 $('fhChoose').onclick=()=>{file.value='';file.click();};
 file.onchange=async()=>{
   const f=file.files[0];if(!f)return;
   preview.textContent=tr('Reading…','Leyendo…');
   if(f.size>12*1024*1024){preview.textContent=tr('Choose a GPX file under 12 MB.','Elija un GPX de menos de 12 MB.');return;}
   try{
     await KWSea.load();
     const {pending,duplicate,invalid,outside}=readGPX(await f.text());
     if(!preview.isConnected||s.hidden||file.files[0]!==f)return;
     preview.innerHTML='<p class="fhEx"><b>'+pending.length+tr(' new waypoints',' puntos nuevos')+'</b><br>'+duplicate+tr(' duplicates',' repetidos')+' · '+outside+tr(' outside map',' fuera del mapa')+' · '+invalid+tr(' invalid',' inválidos')+'</p>'+
       (pending.length?'<p class="seaLead">'+tr('Types are suggested from waypoint names and symbols. Edit them in Spots. Only an explicit Garmin depth is listed as a GPX depth.','El nombre y el símbolo sugieren el tipo. Puede cambiarlo en Puntos. Solo se indica una profundidad GPX si Garmin la registró.')+'</p>'+
       pending.slice(0,4).map(p=>'<p class="fhGPXsample"><b>'+esc(p.n)+'</b> · '+tagName(p.kind)+(p.soundM?' · GPX '+dual(p.soundM):'')+'</p>').join('')+'<button class="fhWide" id="fhMerge">'+tr('Add ','Agregar ')+pending.length+tr(' to my spots',' a mis puntos')+'</button>':'');
     if(pending.length)$('fhMerge').onclick=()=>{
       const all=A().LS.get('ff.spots.v1',[]),seen=new Set(all.map(p=>JSON.stringify([p.lat,p.lon,p.n])));
       const fresh=pending.filter(p=>!seen.has(JSON.stringify([p.lat,p.lon,p.n])));
       if(A().save([...fresh,...all])){close();toast(fresh.length+tr(' waypoints added on this phone.',' puntos agregados en este teléfono.'));}
     };
   }catch{preview.textContent=KWSea.ok?tr('Could not read this file. Choose a valid GPX export.','No se pudo leer. Elija un archivo GPX válido.'):tr('Open the map with signal first.','Primero abra el mapa con señal.');}
 };
}
// Fixed sea cells only. No track, waypoint or GPS coordinate goes to the forecast provider.
const stations = [[9.63,-84.70],[9.71,-84.71],[9.56,-84.68],[9.64,-84.79],[9.51,-84.79],[9.43,-84.76],
 [9.58,-84.88],[9.73,-84.87],[9.63,-84.99],[9.51,-85.10],[9.40,-84.95],[9.32,-84.62],[9.48,-84.53],
 [9.35,-84.38],[9.35,-84.18],[9.82,-84.77],[9.30,-84.96],[9.43,-84.64]];
const hour=3600000, nowHour=()=>Math.floor(Date.now()/hour)*3600;
let regional=[],request=null,attempt=0;
function toKnots(n,u){
 const factors={'km/h':1/1.852,'kmh':1/1.852,'m/s':3600/1852,kn:1,kt:1,knots:1,mph:1609.344/1852};
 return Number.isFinite(n)&&n>=0&&Object.hasOwn(factors,u)?n*factors[u]:null;
}
const shortDir=d=>tr(['N','NE','E','SE','S','SW','W','NW'],['N','NE','E','SE','S','SO','O','NO'])[Math.round(d/45)%8];
const speedText=f=>f.v>0&&f.v<.05?'<0.1 kn':f.v.toFixed(1)+' kn';
const arrow=d=>'<svg class="fhArrow" viewBox="0 0 32 32" aria-hidden="true" style="transform:rotate('+d+'deg)"><path d="M16 2L28 28L16 22L4 28Z" fill="currentColor" stroke="currentColor" stroke-linejoin="round"/></svg>';
function flowAt(p,offset=0){
 if(!p || !wetDepth(p))return null;
 const sec=nowHour()+offset*3600, feeds=[...regional,...[0,1,2].map(i=>A().weather?.['sea'+i])];
 let best=null;
 for(const f of feeds){
   if(!valid(f)||!Number.isFinite(f.at)||f.at>Date.now()+60000||Date.now()-f.at>48*hour)continue;
   const h=f.h,i=h?.time?.indexOf(sec);if(!(i>=0))continue;
   const d=h.ocean_current_direction?.[i],v=toKnots(h.ocean_current_velocity?.[i],f.u?.ocean_current_velocity);
   if(v==null || v>25 || (v>0&&(!Number.isFinite(d)||d<0||d>360)))continue;
   const distance=hav(p.lat,p.lon,f.lat,f.lon);
   if(distance>20)continue;
   const rank=distance+(Date.now()-f.at>6*hour?20:0);
   if(best&&rank>=best.rank)continue;
   const temp=h.sea_surface_temperature?.[i];
   best={sec,d:v>0?d%360:null,v,rank,distance,at:f.at,old:Date.now()-f.at>6*hour,
     temp:Number.isFinite(temp)&&temp>-3&&temp<45&&f.u?.sea_surface_temperature==='°C'?temp:null};
 }
 return best;
}
async function refreshFlow(force=false){
 if(request)return request;
 if(OFF())return;
 const now=Date.now(),recent=regional.length&&regional.every(f=>now-f.at<3*hour&&f.h?.time?.includes(nowHour()));
 if(!force&&(recent||now-attempt<15*60000))return;
 if(force&&now-attempt<15000)return;
 attempt=now;
 const params=new URLSearchParams({latitude:stations.map(p=>p[0]).join(','),longitude:stations.map(p=>p[1]).join(','),
   hourly:'ocean_current_velocity,ocean_current_direction,sea_surface_temperature',forecast_days:5,timeformat:'unixtime',timezone:'GMT',cell_selection:'sea'});
 request=(async()=>{
   try{
     const r=await fetchT('https://marine-api.open-meteo.com/v1/marine?'+params,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'},15500);
     if(!r.ok)throw Error('forecast');
     const data=await r.json();if(!Array.isArray(data)||data.length!==stations.length)throw Error('incomplete');
     const rows=data.map((f,id)=>({id,lat:f.latitude,lon:f.longitude,h:f.hourly,u:f.hourly_units,at:Date.now()}));
     const keep=new Map(regional.filter(f=>now-f.at<48*hour).map(f=>[f.id,f]));
     for(const f of rows){
       const i=f.h?.time?.indexOf(nowHour());
       if(valid(f)&&i>=0&&toKnots(f.h.ocean_current_velocity?.[i],f.u?.ocean_current_velocity)!=null&&Number.isFinite(f.h.ocean_current_direction?.[i]))keep.set(f.id,f);
     }
     regional=Array.from(keep.values());A().LS.set('ff.fishing.flow1',regional);
   }catch{ /* Use the last valid hours and the Mar screen's existing forecast. */ }
 })();
 update();await request;request=null;update();
}
const flowArrow=f=>f?.d!=null?arrow(f.d):'';
const flowLabel=f=>!f?tr('No forecast','Sin pronóstico'):speedText(f)+(f.d!=null?' '+shortDir(f.d):'');
// Instrument and menu icons shared between views.
Object.assign(P,{
 folder:'<path d="M3 7V5q0-2 2-2h5l2 3h7q2 0 2 2v11q0 2-2 2H5q-2 0-2-2ZM3 10h18"/>',
 air:'<path d="M2 8h11a3 3 0 1 0-3-3M2 12h17a2.7 2.7 0 1 0-2.6-3.3M5 16h8a3 3 0 1 1-3 3"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 crag:'<path d="m2 16 3-7 5-1 2-4 5 1 5 11M5 9l4 2 3 5m-2-8 5 2 2-5m-2 5-1 5M2 19q2.5-2 5 0t5 0 5 0 5 0"/>',
 stack:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z"/><path d="M9 10h6m-3-3v6"/>',
 more:'<g fill="currentColor" stroke="none"><circle cx="4" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="20" cy="12" r="2"/></g>',
 sound:'<path d="M5 6l3-3 3 3M8 4v13m-3-3 3 3 3-3m3-9h6m-6 4h3m-3 4h6m-6 4h3M3 21h18"/>',
 drop:'<path d="M12 2s-7 8-7 13a7 7 0 1 0 14 0c0-5-7-13-7-13ZM9 15a3 3 0 0 0 3 3"/>',
 temp:'<path d="M9 13V5a3 3 0 0 1 6 0v8a5 5 0 1 1-6 0ZM12 8v10m6-13h3m-3 4h2"/>',
 lang:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M3 12h18"/>',
 tune:'<path d="M2 7h6m5 0h9M2 17h11m5 0h4"/><circle cx="10" cy="7" r="2.5"/><circle cx="16" cy="17" r="2.5"/>',
 boat:'<path d="M2 12h20l-4 6H6Zm5 0 2-6h6l3 6M12 6V3M3 21h18"/>'
});
function mapTools(){
 const tools=[['legend',ic('sound'),tr('Depth units','Metros y pies')],['b-home',ic('boat'),'Marina'],
  ['b-off',$('b-off').querySelector('svg').outerHTML,tr('Offline maps','Sin señal')],['b-layers',$('b-layers').querySelector('svg').outerHTML,tr('Layers','Capas')],
  ['langBtn',ic('lang'),tr('Español','English')],['kwGear',ic('tune'),tr('Settings','Ajustes')]];
 const s=sheet('<h3>'+tr('Map tools','Herramientas')+'</h3><div class="bvTools">'+tools.map(([id,img,n])=>'<button data-tool="'+id+'">'+img+n+'</button>').join('')+'</div>');
 s.onclick=e=>{const id=e.target.closest('[data-tool]')?.dataset.tool;if(id){close();$(id)?.click();}};
}
function compassFace(deg){
 return '<svg class="bvDial" viewBox="0 0 94 94" aria-hidden="true"><circle cx="47" cy="47" r="44" fill="#081e30" stroke="#97d4e866"/>'+
 Array.from({length:32},(_,i)=>i===0?'':'<path transform="rotate('+i*11.25+' 47 47)" d="M47 7v'+(i%8===0?8:3)+'" stroke="'+(i%8===0?'#e4faff':'#598397')+'" stroke-width="1.8"/>').join('')+
 '<text x="47" y="17" fill="#e6fcff" text-anchor="middle" font-weight="800" font-size="14">N</text>'+
 (Number.isFinite(deg)?'<g transform="rotate('+deg+' 47 47)"><path d="M47 21 62 67 47 57 32 67Z" fill="currentColor"/><path d="M47 21 47 57 32 67Z" fill="#001937" opacity=".20"/></g>':'<path d="M36 47h22" stroke="#8aabbb" stroke-width="3"/>')+'</svg>';
}
// Side view for teaching only, not an observation at these coordinates.
function currentSketch(f){
 const known=f?.d!=null&&f.v>=.1;
 const left=tr('Bait','Carnada')+(known?' · '+shortDir((f.d+180)%360):'');
 const right=tr('Shelter','Refugio')+(known?' · '+shortDir(f.d):'');
 const fish=(x,y,z,c)=>'<g transform="translate('+x+' '+y+') scale('+z+')"><path fill="'+c+'" d="M-11 0Q-3-7 6-2L11-5 10 0 11 5 6 2Q-3 7-11 0M-4-3 1-6 4-3"/><circle cx="-6" cy="-.5" r=".9" fill="#202938"/></g>';
 return '<svg class="bvCut" viewBox="0 0 340 145" role="img" aria-label="'+left+' / '+right+'"><defs>'+
 '<linearGradient id="bvSea" x2="0" y2="1"><stop stop-color="#14718a"/><stop offset="1" stop-color="#08263b"/></linearGradient>'+
 '<linearGradient id="bvRock" x2=".35" y2="1"><stop stop-color="#bf9456"/><stop offset="1" stop-color="#443537"/></linearGradient></defs>'+
 '<rect width="340" height="145" fill="url(#bvSea)"/><path fill="#aef9ff" opacity=".06" d="M38 0h57l-89 145H0v-57ZM126 0h15L51 145H36ZM239 0h34l-89 145h-32Z"/>'+
 '<g stroke="#99f9e3" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M17 51C80 51 84 43 113 38l-10-5m10 5-8 9M132 34Q167 26 201 34l-7-9m7 9-10 5M222 38Q267 51 314 48l-9-7m9 7-8 8M27 65l42-3-7-6m7 6-6 6"/><path opacity=".5" d="M216 81q19-25 44-10t-10 27l5-7m-5 7 8 3" stroke-dasharray="4 5" stroke-width="2"/></g>'+
 '<path d="M0 122 24 118 65 121 111 112 183 110 240 125 268 124 303 116 340 117V145H0Z" fill="#86604a"/><path d="M0 129 78 126 140 131 270 130 340 122V145H0Z" fill="#473e3c"/>'+
 '<path d="M65 127 86 109 112 101 126 70 143 59 165 53 188 61 196 88 212 93 220 111 240 123 220 131 121 136Z" fill="url(#bvRock)"/>'+
 '<path fill="#fcd78b" opacity=".56" d="M112 101 126 70 143 59 165 53 188 61 160 60 142 73 129 75ZM68 124 86 109 112 101 102 110Z"/>'+
 '<path fill="#352d36" opacity=".68" d="M142 73 183 68 188 61 196 88 179 102 150 109 173 93 176 77ZM184 104 212 93 220 111 240 123 216 119 214 125 193 123Z"/>'+
 [[82,64],[93,77],[72,80],[85,90],[53,91],[37,81]].map(([x,y])=>fish(x,y,.68,'#feefaa')).join('')+fish(235,89,1.34,'#ffbc56')+fish(276,106,1.11,'#ffcf75')+
 '<g fill="#f0ffff" font-size="14" font-weight="750"><text x="13" y="21">'+left+'</text><text text-anchor="end" x="327" y="21">'+right+'</text></g></svg>';
}

function flowSheet(p){
 let offset=0;
 const s=sheet('<h3>'+tr('Surface current','Corriente superficial')+'</h3><p class="seaLead">'+(p.boat?tr('GPS at selection','GPS al seleccionar'):tr('Selected spot','Punto elegido'))+' · '+tr('Regional forecast','Pronóstico regional')+'</p><div id="fhCarousel"></div><div id="fhRead"></div>'+
 '<div class="bvSketch"><b>'+tr('Where to look','Dónde buscar')+'</b><small>'+tr('Example','Ejemplo')+'</small></div><div id="bvExample"></div><p class="seaLead" id="bvTip"></p>'+
 '<details class="bvMore"><summary>'+tr('Source and accuracy','Fuente y precisión')+'</summary><p class="seaLead" id="fhForecastTime"></p>'+
  '<p class="seaLead"><a href="https://open-meteo.com/en/docs/marine-weather-api" target="_blank" rel="noopener">Open-Meteo ↗</a> · Copernicus Marine / Météo-France · CC BY 4.0 · '+tr('~8 km grid. Local bays and tides can differ. For planning only.','Malla de ~8 km. En las bahías las condiciones pueden variar. Solo para planificar.')+'</p></details><div class="fhActions"><button id="fhReload"></button><button id="fhForecast">'+tr('Waves & wind','Olas y viento')+'</button></div>','fhCurrent');
 const panel=$('fhRead');
 function render(){
   if(!$('fhRead')||s.hidden||!s.contains(panel))return;
   const f=flowAt(p,offset);
   $('fhCarousel').innerHTML=[0,3,6,12].map(h=>{
     const item=flowAt(p,h);
     return '<button data-hr="'+h+'" aria-pressed="'+(offset===h)+'"><b>'+(h?'+'+h+' h':tr('Now','Ahora'))+'</b><span>'+flowArrow(item)+(item?.d!=null?shortDir(item.d):'—')+'</span><small>'+(item?speedText(item):'—')+'</small></button>';
   }).join('');
   const stamp=t=>new Intl.DateTimeFormat(tr('en-US','es-CR'),{timeZone:'America/Costa_Rica',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}).format(new Date(t));
   const ahead=f?.d!=null, direction=ahead?tr('Toward ','Hacia el ')+dirW(f.d):tr('Still water','Agua quieta');
   panel.innerHTML=f?'<div class="bvVector">'+compassFace(f.d)+'<div><b>'+speedText(f).replace(' kn',tr(' knots',' nudos'))+'</b><strong>'+direction+(ahead?' · '+Math.round(f.d)%360+'°':'')+'</strong><span>'+tr('Water','Agua')+' ≈ '+Math.round(f.v*1852/6)+' m / 10 min</span></div></div>'+
    '<p class="bvTime">'+(f.old?tr('Older · ','Anterior · '):OFF()?tr('Saved · ','Guardado · '):'')+stamp(f.sec*1000)+' CR'+(f.temp!=null?'  ·  '+f.temp.toFixed(1)+' °C':'')+'</p>':
     '<p class="fhEx">'+(request?tr('Checking the model…','Buscando el pronóstico…'):!wetDepth(p)?tr('Select water inside the depth map.','Elija un punto en el agua dentro del mapa.'):tr('No usable local forecast for this hour. Try again with signal.','No hay un pronóstico cercano para esta hora. Vuelva a intentar con señal.'))+'</p>';
   $('bvExample').innerHTML=currentSketch(f);
   $('bvTip').textContent=(ahead&&f.v>=.1?tr('Check the incoming side for bait and the sheltered side for fish.','Busca carnada donde llega el agua y peces al otro lado de la piedra.'):tr('Check both sides of the rock for bait.','Busca carnada a los dos lados de la piedra.'))+' '+tr('Flow at depth may differ. Check with sonar.','Abajo puede fluir distinto. Confirma con la sonda.');
   $('fhForecastTime').textContent=f?((f.old?tr('Older forecast','Pronóstico anterior'):OFF()?tr('Saved forecast','Pronóstico guardado'):tr('Forecast','Pronóstico'))+' · '+stamp(f.sec*1000)+' CR · '+tr('model point ','punto del modelo a ')+km(f.distance)+' · '+tr('retrieved ','consultado ')+stamp(f.at)):'';
   $('fhReload').disabled=!!request||OFF();$('fhReload').textContent=OFF()?tr('Offline','Sin señal'):request?tr('Updating…','Consultando…'):tr('Refresh','Actualizar');
 }
 s.onclick=e=>{const b=e.target.closest('[data-hr]');if(b){offset=+b.dataset.hr;render();}};
 $('fhReload').onclick=()=>{const task=refreshFlow(true);render();task.then(render);};
 $('fhForecast').onclick=()=>{close();dismiss();A().go('water');};
 render();if(request)request.then(render);
}
let pointer=null, mounted=false, repaint=0;
function enter(){
 if(!mounted)return;
 KWSea.load().then(()=>{drawPeaks();update();}).catch(update);
 redrawDots();update();refreshFlow();
}
function inspectBoat(){if(window.KWTrips?.openBoat)return KWTrips.openBoat();const f=A().fix;if(f)showPoint(f.lat,f.lon,{n:tr('At your boat','En tu bote'),boat:true});}
function diveHere(){const c=center()||mapOrigin();if(!c||!wetDepth(c))return toast(tr('Select a mapped point in the water.','Elija un punto del mar con profundidad.'));KWDive.open(c.lat,c.lon);}
function mount(){
 if(mounted)return;
 const cache=A().LS.get('ff.fishing.flow1',[]);regional=Array.isArray(cache)?cache.filter(valid):[];
 const v=$('v-map');
 v.insertAdjacentHTML('beforeend','<div id="fhReticle" aria-hidden="true"></div><div id="fhWaterDir" aria-hidden="true" hidden><svg viewBox="0 0 28 38"><path d="M14 2 26 18 18 15 18 34 10 34 10 15 2 18Z"/></svg></div><button id="fhStatus" hidden></button><button id="fhClear" hidden></button>'+
  '<div id="fhDock"><div class="fhReadouts"><button id="fhDepth"></button><button id="fhFlow"></button></div><div id="fhAct"><button id="fhMark"></button></div></div>');
 $('fhAct').prepend($('b-find'));
 $('fhAct').insertAdjacentHTML('beforeend','<button id="fhTools"></button>');
 $('fhTools').onclick=mapTools;
 v.appendChild($('b-gps'));v.appendChild($('b-home'));
 $('fhDepth').onclick=()=>{const c=center();if(!c)return;if(c.boat)inspectBoat();else showPoint(c.lat,c.lon);};
 $('fhFlow').onclick=()=>{const c=center();if(c)flowSheet(c);};
 $('fhMark').onclick=()=>{const c=center();if(c)A().spot({lat:c.lat,lon:c.lon,depth:wetDepth(c)});};
 $('fhClear').onclick=clearResults;
 $('fhStatus').onclick=()=>{if(A().following&&A().fix)inspectBoat();else $('b-gps').click();};
 A().map.on('move',()=>{if(!repaint)repaint=requestAnimationFrame(()=>{repaint=0;update();});});
 A().map.on('moveend resize',()=>{redrawDots();update();});
 A().map.on('layerremove',e=>{if(e.layer===chartGroup)clearResults();});
 $('legend').onclick=()=>{
   const s=sheet('<h3>'+tr('Read the map','Leer el mapa')+'</h3><p class="seaLead">'+tr('Choose your main depth unit. Both stay visible.','Elija la unidad principal. Siempre verá las dos.')+'</p><div class="fhActions"><button data-unit="m" aria-pressed="'+!feet()+'">'+tr('Meters','Metros')+'</button><button data-unit="ft" aria-pressed="'+feet()+'">'+tr('Feet','Pies')+'</button></div><div class="fhRamp"></div><div class="fhScale">'+[0,20,100,500,2000].map(d=>'<span>'+(d?depthVal(d,feet()):'0')+'</span>').join('')+'</div>'+
     '<div class="fhEx">'+tr('The green arrow shows surface current, not boat direction. Lighter water is shallower. Closely spaced lines mean the bottom drops faster. The gold contour marks 200 m / 656 ft.','La flecha verde indica la corriente superficial. El color más claro indica menos profundidad. Líneas juntas indican que el fondo cae más rápido. La línea dorada marca 200 m / 656 ft.')+'</div>'+
     [['summit','mount','Underwater rise · depth at top','Bajo sumergido · profundidad en la cima'],['mine','star','Your saved marks','Sus marcas guardadas'],['rock','rock','Mapped rock','Piedra en el mapa'],['coral','reef','Reef or shoal','Arrecife o bajo'],['area','reef','Reported coral area, approximate','Zona de coral reportada, aproximada'],['shape','canyon','Canyon or change in depth','Cañón o cambio de profundidad']].map(([k,i,en,es])=>'<div class="fhKey"><i class="fhDot '+k+'">'+ic(i)+'</i>'+tr(en,es)+'</div>').join('')+
     '<p class="seaLead">'+tr('Gold fish pins are general fishing areas. GMRT / GEBCO. Samples spaced about 60 m in detailed areas, 180 m on the base map. Gaps are estimated. Small rocks can be missed. Check depth on your sonar. Use official charts for navigation.','Los peces dorados marcan zonas generales de pesca. GMRT / GEBCO. Muestras cada 60 m aprox. en zonas detalladas y 180 m en el mapa base. Los vacíos son estimados. Pueden faltar piedras pequeñas. Confirme la profundidad con el sonar. Navegue con cartas oficiales.')+'</p>');
   s.onclick=e=>{const b=e.target.closest('[data-unit]');if(b){A().LS.set('ff.depthUnit',b.dataset.unit);A().map.fire('fhunits');update();close();}};
 };
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&v.classList.contains('show'))enter();});
 addEventListener('online',()=>{if(v.classList.contains('show'))enter();});
 addEventListener('offline',update);
 setInterval(()=>{if(!document.hidden&&v.classList.contains('show')){update();refreshFlow();}},60000);
 new MutationObserver(()=>{dismiss();close();localize();redrawDots();drawPeaks();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 mounted=true;initPeaks();localize();update();
}
function localize(){
 $('fhClear').textContent=tr('Clear selection ×','Quitar selección ×');
 $('b-find').innerHTML=ic('crag')+'<span>'+tr('Rocks','Piedras')+'</span>';
 $('b-find').setAttribute('aria-label',tr('Rocks and reefs','Piedras y arrecifes'));
 $('fhTools').innerHTML=ic('more')+'<span>'+tr('More','Más')+'</span>';
 $('legend').setAttribute('aria-label',tr('Map key and depth units','Leyenda y unidades'));
 $('legend').innerHTML='<i></i><b>'+tr('Units','Unidades')+'</b>';
}
function update(){
 if(!mounted)return;
 if(window.KWTrips?.active()){KWTrips.onFix();return;}
 const p=center(),q=p&&KWSea.at(p.lat,p.lon),fix=A().fix,follow=A().tracking&&A().following, gps=$('b-gps'),f=flowAt(p);
 const assign=(id,s)=>{const el=$(id);if(el._content!==s){el._content=s;el.innerHTML=s;}};
 updateNear(p,assign);
 const gpsName=follow?tr('Stop GPS','Parar GPS'):A().tracking?tr('Recenter','Volver'):tr('My GPS','Mi GPS');
 if(gps.querySelector('span').textContent!==gpsName)gps.querySelector('span').textContent=gpsName;
 if(gps.getAttribute('aria-label')!==gpsName)gps.setAttribute('aria-label',gpsName);
 gps.setAttribute('aria-pressed',String(follow));gps.classList.toggle('on',follow);
 $('fhStatus').hidden=!A().tracking;$('v-map').classList.toggle('fhTracking',A().tracking);
 $('fhReticle').hidden=follow||!!pointer;
 const dir=$('fhWaterDir');
 dir.hidden=!f||f.d==null||f.v<.05||!!pointer;
 if(!dir.hidden){
   const at=A().map.latLngToContainerPoint([p.lat,p.lon]);
   dir.style.left=at.x+'px';dir.style.top=at.y+'px';dir.style.transform='rotate('+f.d+'deg)';
 }
 if(A().tracking)assign('fhStatus',!follow?tr('Back to boat','Volver al bote'):!fix?tr('Finding GPS…','Buscando GPS…'):!KWSea.at(fix.lat,fix.lon)?tr('Outside map','Fuera del mapa'):
   ('GPS ±'+Math.round(fix.accuracy)+' m'+(Number.isFinite(fix.speed)&&fix.speed>=0?' · '+(fix.speed*1.94384).toFixed(1)+' kn':'')));
 const where=follow?tr('At boat','Bajo el bote'):tr('Map center','Centro del mapa');
 const absent=!p?tr('Waiting for GPS','Buscando GPS'):!KWSea.ok?tr('No depth yet','Sin datos'):!q?tr('Outside map','Sin mapa'):tr('Land / shore','Tierra / costa');
 const meta=q?.d?(q.shore<180?tr('Coast · check sonar','Costa · revise sonar'):tr('Map estimate','Fondo estimado')):tr('No depth','Sin profundidad');
 assign('fhDepth','<small>'+where+' ›</small>'+(q?.d?'<strong>≈'+depthVal(q.d,feet())+' <em>'+depthVal(q.d,!feet())+'</em></strong>':'<strong class="fhAbsent">'+absent+'</strong>')+'<span>'+meta+'</span>');
 assign('fhFlow','<small>'+tr('Current','Corriente')+' ›</small>'+(f?compassFace(f.d):'')+'<strong class="'+(f?'':'fhAbsent')+'">'+(f?speedText(f):request?tr('Loading','Cargando'):tr('No forecast','Sin pronóstico'))+'</strong><span>'+(f?(f.d!=null?shortDir(f.d)+' · ':'')+(f.old?tr('Older','Anterior'):OFF()?tr('Cached','Guardado'):tr('Forecast','Pronóstico')):tr('How it works','Cómo funciona'))+'</span>');
 assign('fhMark',ic('pin')+'<span>'+(follow?tr('Mark GPS','Marcar GPS'):tr('Save here','Guardar aquí'))+'</span>');
 $('fhMark').disabled=$('fhDepth').disabled=$('fhFlow').disabled=!p;
 $('fhMark').disabled=!p||!q;
 $('fhDepth').classList.toggle('fhLarge',q?.d>=(feet()?304.8:1000));
 $('b-3d').disabled=p?!q?.d:!wetDepth(mapOrigin());
}
// Compare mapped depths 500 m either side of the selected position. The
// result describes relief only. Never infer rock composition from a slope.
function crossSection(p,angle){
 const out=[];
 for(let i=-5;i<=5;i++){
   const [la,lo]=dest(p.lat,p.lon,i*.1,angle);
   out.push(KWSea.at(la,lo)?.d||null);
 }
 return out;
}
function steepest(p){
 let best=-1,angle=90;
 for(let a=0;a<180;a+=22.5){
   const x=crossSection(p,a);
   if(!x[0]||!x[10]||x.some(v=>!v))continue;
   const range=Math.max(...x)-Math.min(...x);
   if(range>best){best=range;angle=a;}
 }
 return angle;
}
function transect(p,angle){
 const values=crossSection(p,angle),samples=values.filter(x=>x!=null),max=Math.max(...samples),min=Math.min(...samples);
 if(samples.length<3)return '<p>'+tr('Too few water samples to draw a profile.','Faltan datos de agua para mostrar el perfil.')+'</p>';
 const base=Math.max(0,min-Math.max(3,(max-min)*.28)),bottom=max+Math.max(3,(max-min)*.18);
 const X=i=>14+30*i,Y=v=>24+(v-base)/(bottom-base)*66;
 let line='',dots='';
 for(let i=0;i<11;i++){
   const v=values[i]; if(!v) continue;
   const x=X(i),y=Y(v);
   if(values[i-1])line+='<path d="M'+(x-30)+' '+Y(values[i-1])+' L'+x+' '+y+' V99 H'+(x-30)+'Z" fill="url(#fhSand)"/><path d="M'+(x-30)+' '+Y(values[i-1])+' L'+x+' '+y+'" stroke="#ffde85" stroke-width="2.5"/>';
   if(i===5)dots+='<path d="M164 12V'+Math.max(12,y-24)+'" stroke="#fff" stroke-dasharray="3 3"/>'+(p.boat?'<path d="M152 6H176L171 11H156ZM159 5V2H166L170 5Z" fill="#f7faff"/>':'<circle cx="164" cy="8" r="3" fill="#fff"/>');
   if(i%5===0)dots+='<circle cx="'+x+'" cy="'+y+'" r="'+(i===5?4.5:3)+'" fill="#ffda70"/><text x="'+x+'" y="'+(y-8)+'" text-anchor="'+(i===0?'start':i===10?'end':'middle')+'">'+depthVal(v,feet())+'</text>';
 }
 const en=tr('Left to right','De izquierda a derecha'),desc=shortDir((angle+180)%360)+' → '+shortDir(angle);
 const copy=values.every(Boolean)?tr('Across 1 km','En 1 km')+' · '+tr('depth changes by ','el fondo cambia ')+depthVal(Math.max(.001,max-min),feet()):tr('Blank areas have no mapped water depth.','Los espacios en blanco no tienen profundidad disponible.');
 return '<svg viewBox="0 0 328 121" role="img" aria-label="'+en+' '+desc+'"><defs><linearGradient id="fhSea" x2="0" y2="1"><stop stop-color="#0f667f"/><stop offset="1" stop-color="#07253d"/></linearGradient><linearGradient id="fhSand" x2="0" y2="1"><stop stop-color="#cc9c4a"/><stop offset="1" stop-color="#73563e"/></linearGradient></defs><rect width="328" height="99" rx="10" fill="url(#fhSea)"/>'+line+dots+'<text x="5" y="115">500 m '+shortDir((angle+180)%360)+'</text><text x="164" y="115" text-anchor="middle">'+tr('Point','Punto')+'</text><text x="323" y="115" text-anchor="end">500 m '+shortDir(angle)+'</text></svg><p>'+copy+' · '+tr('relief enlarged','relieve ampliado')+'</p>';
}
function point(lat,lon,spot,d,saved){
 const p={lat,lon,boat:!!spot?.boat}, H=A().HOME, m=A().map, box=$('info'), q=KWSea.at(lat,lon);
 const wet=d&&!d.land&&d.elev<0, depth=wet?-d.elev:null, current=flowAt(p), fix=A().fix;
 const near=wet&&nearest(p), angle=wet&&q?.d?steepest(p):90;
 if(!spot?.boat)A().pause();
 if(pointer)pointer.remove();
 pointer=L.circleMarker([lat,lon],{radius:13,weight:3,color:'#fff7dc',fillOpacity:.08,interactive:false}).addTo(m);
 $('v-map').classList.add('fhInspect');box.classList.add('show');box.scrollTop=0;update();
 const cover=wet&&q?.d?(q.known>=.5?tr('Survey grid','Mapa con sondeos'):tr('Interpolated','Interpolada')):tr('Map','Mapa');
 const caution=window.KWTrips?.caution(p);
 const f=wet&&!caution&&window.KWFish?KWFish.at(depth,near?.km??99):[];
 const drop=wet?KWSea.slope(lat,lon):null;
 const terrain=drop==null?tr('Incomplete coverage','Cobertura parcial'):drop<1.2?tr('Gentle relief','Relieve suave'):drop<4?tr('Sloping bottom','Fondo inclinado'):tr('Steep drop','Caída fuerte');
 const advice=spot?.ap===0&&spot?.sp==='Protected area'?tr('Protected area. Check restrictions.','Área protegida. Revise las restricciones.'):
    spot?.peak?tr('Check the top and both edges for bait on your sounder. The arrow shows surface drift. Flow at the bottom can differ.','Revise la cima y ambos bordes con su sonda para buscar carnada. La flecha muestra la deriva superficial. En el fondo puede ser distinta.'):
    near&&near.km<1?tr('Look for bait along the edge and just above the structure.','Busque carnada a los lados y justo encima de la estructura.'):
    drop!=null&&drop>=1.2?tr('Check the shallow lip and the base of the drop for bait.','Revise el borde alto y el pie de la caída en busca de carnada.'):
    tr('Look for bait or an isolated bump on your sonar. Small rocks can be missing here.','Busque carnada o una elevación aislada en el sonar. El mapa puede omitir piedras pequeñas.');
 box.innerHTML='<div class="mpHead"><div><b>'+esc(spot?.n||tr('Selected point','Punto elegido'))+'</b><span>'+esc(spot?.kind||spot?.sp||fmtLL(lat,lon))+'</span></div><button id="iClose" aria-label="'+tr('Close','Cerrar')+'">'+ic('close')+'</button></div>'+
  (caution?'<p class="tpCaution">'+esc(caution)+'</p>':'')+
  '<div class="bvPoint">'+
  (wet?'<div class="fhPointDepth"><b>≈'+depthVal(depth,feet())+'</b><span>'+depthVal(depth,!feet())+'<small>'+tr('Map estimate','Fondo estimado')+'</small></span></div>':'<p>'+(!d?tr('Outside the depth map.','Fuera del mapa de profundidad.'):tr('Land or shore on this map. No water depth here.','Tierra o costa en este mapa. Sin profundidad disponible.'))+'</p>')+
  (wet?'<button id="fhPointFlow">'+(current?compassFace(current.d):'')+'<span>'+tr('Current','Corriente')+'<b>'+flowLabel(current)+(current?.old?tr(' · older',' · anterior'):'')+'</b></span><em>'+'›'+'</em></button>':'')+
  '</div>'+
  (spot?.peak?peakFacts(spot.peak):'')+
  (validSound(spot?.soundM)?'<div class="fhRecorded">'+(spot.source==='GPX'?tr('Depth from GPX','Profundidad del GPX'):tr('Saved sonar reading','Lectura guardada del sonar'))+' · '+dual(spot.soundM)+'</div>':'')+
  (wet&&!spot?.peak?'<div class="fhMeta">'+terrain+' · '+cover+(q?.shore<180?tr(' · near shore',' · cerca de costa'):'')+'</div>':'')+
  (q?.d?'<div class="fhProfileHead"><b>'+tr('Bottom profile','Perfil del fondo')+'</b><button id="fhAngle"></button></div><div id="depthTransect"></div>':'')+
  (f.length?'<div class="seaFish"><em>'+tr('Possible fish at this depth','Posibles peces a esta profundidad')+'</em>'+f.map(x=>'<button data-fish="'+x.id+'">'+x.pic+'<span>'+x.n+'</span></button>').join('')+'</div>':'')+
  (near&&near.km<8&&near.km>.02?'<button class="seaNear" id="iNear"><i>'+ic(symbol(near))+'</i><span>'+tr('Nearest structure','Estructura cercana')+' · '+km(near.km)+' '+shortDir(near.dir)+'<br><b>'+esc(nameOf(near))+'</b></span></button>':'')+
  bayNote(p)+
  (wet&&!caution?'<p class="fhAdvice">'+advice+'</p>':'')+
  [spot?.t,spot?.note,spot?.sp&&spot?.kind?spot.sp:null].filter(Boolean).map(t=>'<p>'+esc(t)+'</p>').join('')+
  '<details class="bvMore"><summary>'+tr('Position and distances','Posición y distancias')+'</summary>'+
  '<ul class="mpGo">'+go(tr('From marina','Desde marina'),hav(H.lat,H.lon,lat,lon),brg(H.lat,H.lon,lat,lon))+(fix&&!p.boat&&hav(fix.lat,fix.lon,lat,lon)>.005?go(tr('From boat','Desde bote'),hav(fix.lat,fix.lon,lat,lon),brg(fix.lat,fix.lon,lat,lon)):'')+'</ul>'+
  '<p class="seaLL">'+fmtLL(lat,lon)+'</p></details><p class="fhWarn">'+tr('Estimated depths, without live sonar or tide correction. Confirm depths on board. Use official charts.','Profundidades estimadas, sin sonar en vivo ni ajuste por marea. Confirme con la sonda y use cartas oficiales.')+'</p>'+
  '<div class="seaBtns"><button class="primary" id="iSave">'+ic('star')+(spot?.id?tr('Edit','Editar'):tr('Save','Guardar'))+'</button>'+(q?.d&&KWDive.ok()?'<button id="iDive">'+ic('cube')+tr('Bottom in 3D','Fondo en 3D')+'</button>':'')+'</div>';
 if($('fhAngle')){
   const angles=[[angle,tr('Relief','Relieve')],[90,tr('W–E','O–E')],[180,'N–S']];
   if(current?.d!=null)angles.splice(1,0,[current.d,tr('Current','Corriente')]);
   let idx=0;
   const draw=()=>{$('fhAngle').textContent=angles[idx][1]+' ↻';$('depthTransect').innerHTML=transect(p,angles[idx][0]);};
   $('fhAngle').onclick=()=>{idx=(idx+1)%angles.length;draw();};draw();
 }
 if($('iDive'))$('iDive').onclick=()=>KWDive.open(lat,lon);
 if($('iNear'))$('iNear').onclick=()=>locate(near);
 if($('fhPointFlow'))$('fhPointFlow').onclick=()=>flowSheet(p);
 box.querySelectorAll('[data-fish]').forEach(b=>b.onclick=()=>KWFish.open(b.dataset.fish));
 $('iSave').onclick=saved;$('iClose').onclick=dismiss;
 if(innerWidth<760){
   const c=m.latLngToContainerPoint([lat,lon]),free=m.getSize().y-box.offsetHeight-25;
   m.panBy([c.x-m.getSize().x/2,c.y-Math.max(55,free*.59)],{animate:false});
 }
}
/* ---------- maps for days with no signal ---------- */
const AREAS = [
  { id: 'herradura', en: 'Herradura and Jacó', es: 'Herradura y Jacó', b: [9.52, 9.72, -84.78, -84.55], z: 14 }, { id: 'gulf', en: 'Gulf of Nicoya and Tortuga', es: 'Golfo de Nicoya y Tortuga', b: [9.68, 10.02, -85.02, -84.6], z: 14 },
  { id: 'cabo', en: 'Montezuma and Cabo Blanco', es: 'Montezuma y Cabo Blanco', b: [9.5, 9.72, -85.2, -84.95], z: 14 }, { id: 'quepos', en: 'Quepos and Manuel Antonio', es: 'Quepos y Manuel Antonio', b: [9.33, 9.58, -84.5, -84.1], z: 14 }, { id: 'all', en: 'The whole area, from far', es: 'Toda la zona, de lejos', b: [8.9, 10.3, -85.6, -84.1], z: 12 }
];
const D = { on: null, stop: false, n: 0, all: 1, mb: 0 };
const tilesOf = a => { const out = []; for (let z = a.id === 'all' ? 8 : 11; z <= a.z; z++) out.push(...tilesFor(z, { s: a.b[0], n: a.b[1], w: a.b[2], e: a.b[3] })); return out.map(c => A().SAT(...c)); };
async function savedSet() { const c = await openCache(); return new Set(c ? (await c.keys()).map(r => r.url) : []); }
const myAreas = () => A().LS.get('ff.areas', []);
const mbOf = n => { const a = A().LS.get('ff.tile.kb', 14); return Math.max(1, Math.round(n * a / 1000)); };
async function offline() {
  const s = sheet('<h3>' + tr('Maps with no internet', 'Mapas sin internet') + '</h3><div class="seaIn"><i>' + ic('check') + '</i><span><b>' + tr('Already on this phone', 'Ya está en este teléfono') + '</b><small>' + tr('Sea floor, depths, rocks, tides, best hours and your spots work with no signal. Your GPS too.', 'El fondo del mar, las profundidades, las piedras, las mareas, las mejores horas y sus puntos funcionan sin señal. El GPS también.') + '</small></span></div><h4>' + tr('Add photos of the land', 'Agregar fotos de la tierra') + '</h4><p class="seaLead">' + tr('Satellite photos of beaches, islands and rivers. Save them at home on Wi-Fi before you go out.', 'Fotos de satélite de playas, islas y ríos. Guárdelas en casa con wifi antes de salir.') + '</p><div id="seaAreas"></div><p class="seaLead" id="seaRoom"></p>', 'off');
  s.onclick = e => { const b = e.target.closest('[data-get]'), x = e.target.closest('[data-del]'); if (b) get(b.dataset.get); else if (x) drop(x.dataset.del); else if (e.target.closest('#seaStop')) D.stop = true; };
  paint(); try { const q = await navigator.storage?.estimate?.(); if (q?.quota && $('seaRoom')) $('seaRoom').textContent = tr('Free space for this app: about ', 'Espacio libre para esta aplicación: unos ') + Math.max(0, (q.quota - q.usage) / 1e9).toFixed(1) + ' GB'; } catch (_) {}
}
async function paint() {
  const box = $('seaAreas'); if (!box) return; const have = await savedSet(), m = A().map, b = m.getBounds(), z = m.getZoom(), here = { id: 'here', en: 'What I see on the map now', es: 'Lo que veo ahora en el mapa', b: [Math.max(8.9, b.getSouth()), Math.min(10.3, b.getNorth()), Math.max(-85.6, b.getWest()), Math.min(-84.1, b.getEast())], z: z >= 10.5 ? 14 : 12 };
  D.here = D.on === 'here' ? D.here : here; const L = [D.here, ...AREAS, ...myAreas()];
  if (!$('seaAreas')) return; $('seaAreas').innerHTML = L.map(a => {
    const u = tilesOf(a), n = u.reduce((k, x) => k + have.has(x), 0), full = n === u.length; if (full && a === D.here) return ''; const on = D.on === a.id, own = !AREAS.includes(a) && a !== D.here;
    return '<div class="seaArea ' + (full ? 'full' : '') + (on ? ' on' : '') + '"><i>' + ic(full ? 'check' : 'pic') + '</i><span><b>' + esc(tr(a.en, a.es)) + '</b><small>' + (on ? tr('Saving ', 'Guardando ') + Math.round(D.n / D.all * 100) + '% · ' + D.mb.toFixed(1) + ' MB' : full ? tr('Saved. Works with no signal.', 'Guardado. Funciona sin señal.') : n ? tr('Part saved. About ', 'Guardado en parte. Faltan unos ') + mbOf(u.length - n) + ' MB' + tr(' left', '') : tr('About ', 'Unos ') + mbOf(u.length) + ' MB') + '</small>' + (on ? '<u><s style="width:' + (D.n / D.all * 100).toFixed(1) + '%"></s></u>' : '') + '</span>' + (on ? '<button id="seaStop">' + tr('Stop', 'Parar') + '</button>' : full ? '<button class="bin" data-del="' + a.id + '" aria-label="' + tr('Delete ', 'Borrar ') + esc(tr(a.en, a.es)) + '">' + ic('trash') + '</button>' : '<button class="primary" data-get="' + a.id + '" ' + (D.on ? 'disabled' : '') + '>' + ic('down') + tr('Save', 'Guardar') + '</button>') + '</div>';
  }).join('');
}
const areaOf = id => id === 'here' ? D.here : AREAS.find(a => a.id === id) || myAreas().find(a => a.id === id);
async function get(id) {
  if (D.on) return; if (OFF()) { toast(tr('Connect to Wi-Fi first. What you saved still works.', 'Primero conéctese a wifi. Lo guardado sigue funcionando.')); return; }
  const a = areaOf(id); if (!a) return; const c = await openCache(); if (!c) { toast(tr('This phone does not let the app save maps here. Open it from the Home Screen icon.', 'Este teléfono no deja guardar mapas aquí. Abra la aplicación desde el icono de la pantalla de inicio.')); return; }
  const have = await savedSet(), L = tilesOf(a).filter(u => !have.has(u)); D.on = id; D.stop = false; D.n = 0; D.all = Math.max(1, L.length); D.mb = 0; let i = 0, bad = 0, row = 0, full = false, busy = 0; navigator.storage?.persist?.().catch(() => {}); let wake = null; try { wake = await navigator.wakeLock?.request('screen'); } catch (_) {}
  const tick = () => { if (Date.now() - busy > 350) { busy = Date.now(); paint(); } }; paint();
  const work = async () => { while (i < L.length && !D.stop && row < 8 && !full) { const u = L[i++]; try { const r = await fetchT(u, { mode: 'cors' }, 15000); if (!r.ok) throw Error(r.status); const b = await r.blob(); if (!b.size || !/^image\//.test(b.type)) throw Error('type'); await c.put(u, new Response(b, { headers: { 'Content-Type': b.type } })); D.mb += b.size / 1e6; row = 0; } catch (e) { bad++; row++; if (e.name === 'QuotaExceededError') full = true; } D.n++; tick(); } };
  await Promise.all([work(), work(), work(), work()]); wake?.release?.().catch(() => {}); const got = D.n - bad; if (got > 20) A().LS.set('ff.tile.kb', Math.round(D.mb * 1000 / got * 10) / 10);
  const done = !bad && !D.stop && i >= L.length; D.on = null; if (id === 'here' && done) { const t = new Date(), nm = tr('Area saved on ', 'Zona guardada el ') + t.getDate() + '/' + (t.getMonth() + 1); A().LS.set('ff.areas', [...myAreas(), { ...a, id: 'a' + Date.now(), en: nm, es: nm }].slice(-12)); }
  toast(full ? tr('The phone is full. Free some space and try again.', 'El teléfono está lleno. Libere espacio e intente de nuevo.') : D.stop ? tr('Stopped. What was saved stays.', 'Detenido. Lo guardado se queda.') : done ? tr('Saved. It works with no signal now.', 'Guardado. Ya funciona sin señal.') : tr('Some photos did not arrive. Tap Save to finish.', 'Faltaron algunas fotos. Toque Guardar para terminar.')); paint(); window.checkSaved?.();
}
async function drop(id) { const a = areaOf(id); if (!a || !confirm(tr('Delete these photos from the phone?', '¿Borrar estas fotos del teléfono?'))) return; const c = await openCache(), have = await savedSet(), keep = new Set([...AREAS, ...myAreas()].filter(x => x.id !== id).flatMap(x => { const u = tilesOf(x); return u.every(q => have.has(q)) ? u : []; })); for (const u of tilesOf(a)) if (!keep.has(u)) await c.delete(u); A().LS.set('ff.areas', myAreas().filter(x => x.id !== id)); paint(); window.checkSaved?.(); }
window.KWDive = { ok: () => KWSea.supported(), open: async (lat,lon)=>{
 if(window.KWDive.busy||document.getElementById('kwDive'))return;
 const signal={};window.KWDive.busy=signal;
 const launch=document.createElement('button');launch.id='rvLaunch';
 launch.textContent=tr('Opening 3D…   ×','Abriendo 3D…   ×');
 const cancel=()=>{launch.remove();if(window.KWDive.busy===signal)window.KWDive.busy=null;};
 launch.onclick=cancel;document.body.appendChild(launch);
 const halt=setTimeout(()=>{if(window.KWDive.busy===signal){cancel();toast(tr('3D is unavailable. Try again online.','3D no disponible. Intente con internet.'));}},15000);
 try{
   const [m]=await Promise.all([import('./dive-3d.mjs?v=5'),KWSea.load()]);
   if(window.KWDive.busy===signal&&$('v-map').classList.contains('show'))return await m.open(lat,lon);
 }catch(e){console.error(e);toast(tr('The 3D view could not start.', 'La vista 3D no pudo abrir.'));}
 finally{clearTimeout(halt);cancel();}
 } };
window.SeaUI = { sites, atlasURL, openPeak, nearPeaks, peakAt, peakName, drawPeaks, peakList, peaks, compassFace, shortDir, importGPX, mount, update, enter, inspectBoat, diveHere, dismiss, locate, drawChart, drawMine, spotFields, readFields, tagName, cleanKind, dual, feet, depthVal, flowAt, refreshFlow, marks, nameOf, category, rocks, offline, point, close, ic, charted, placeInfo, KIND, tilesOf, AREAS };
})();
