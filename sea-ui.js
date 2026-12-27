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
const tags = {spot:['My spot','Mi punto'],small:['Small rock','Piedra pequeña'],rock:['Rock','Piedra'],marl:['Marl / hard bottom','Marga / fondo duro'],reef:['Reef','Arrecife'],coral:['Coral','Coral'],drop:['Drop-off','Caída'],wreck:['Wreck','Naufragio'],bait:['Baitfish','Carnada'],catch:['Catch','Captura']};
Object.assign(NAMES,{coral:tags.coral,area:['Coral area ≈','Zona de coral ≈'],bare_rock:['Exposed rock','Roca expuesta']});
const cleanKind = k => Object.hasOwn(tags,k) ? k : 'spot';
const tagName = k => tr(...tags[cleanKind(k)]);
const depthVal = (d,ft) => !Number.isFinite(d)||d<=0 ? '—' : (d*(ft?1/.3048:1)<1?'<1':Math.round(d*(ft?1/.3048:1)))+(ft?' ft':' m');
const feet = () => A().LS.get('ff.depthUnit','m')==='ft', dual = d => depthVal(d,feet())+' · '+depthVal(d,!feet());
const wetDepth = f => KWSea.at(f.lat,f.lon)?.d || null;
const valid = f => f && Number.isFinite(f.lat) && Number.isFinite(f.lon) && Math.abs(f.lat)<=90 && Math.abs(f.lon)<=180;
const validSound = n => Number.isFinite(n) && n>0 && n<=11000;
const myMarks = () => A().LS.get('ff.spots.v1',[]).filter(valid).map(f=>({...f,k:cleanKind(f.kind),mine:true}));
const category = f => f.area || f.k==='coral' || f.k==='reef' ? 'coral' : ['small','marl','rock','bare_rock','stone'].includes(f.k)? 'rock' : f.mine?'mine': f.k==='islet'?'islet':f.k==='shoal'?'shoal':'shape';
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
const isRock = f=>['rock','bare_rock','stone','small','marl','reef','shoal','wreck','obstruction','coral'].includes(f.k);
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
 const s=sheet('<h3>'+tr('Rocks & reefs','Piedras y arrecifes')+'</h3><p class="seaLead">'+tr('Nearest','Más cerca')+' · '+(origin.boat?tr('from your GPS','desde su GPS'):tr('from map center','desde el centro del mapa'))+'</p><div class="fhFilters">'+filters.map(([k,en,es])=>'<button data-filter="'+k+'" aria-pressed="'+(k===selected)+'">'+ic(({all:'stack',rock:'crag',coral:'reef',mine:'star',slope:'canyon',islet:'islet'})[k])+tr(en,es)+'</button>').join('')+'</div>'+
  '<input id="fhSearch" type="search" placeholder="'+tr('Find a place or saved mark','Buscar una zona o marca')+'" aria-label="'+tr('Search','Buscar')+'"><div class="fhCount"><b id="fhTotal"></b><button id="fhFit">'+tr('Show on map','Ver en mapa')+'</button></div><p id="fhNote"></p><div id="fhRows"></div>','fhSearchSheet');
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
function clearResults(){highlights?.remove();highlights=null;if($('fhClear'))$('fhClear').hidden=true;}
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
 KWSea.load().then(update).catch(update);
 redrawDots();update();refreshFlow();
}
function inspectBoat(){const f=A().fix;if(f)showPoint(f.lat,f.lon,{n:tr('At your boat','En tu bote'),boat:true});}
function diveHere(){const c=center();if(!c||!wetDepth(c))return toast(tr('Select a mapped point in the water.','Elija un punto del mar con profundidad.'));KWDive.open(c.lat,c.lon);}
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
     [['mine','star','Your saved marks','Sus marcas guardadas'],['rock','rock','Mapped rock','Piedra en el mapa'],['coral','reef','Reef or shoal','Arrecife o bajo'],['area','reef','Reported coral area, approximate','Zona de coral reportada, aproximada'],['shape','canyon','Canyon or change in depth','Cañón o cambio de profundidad']].map(([k,i,en,es])=>'<div class="fhKey"><i class="fhDot '+k+'">'+ic(i)+'</i>'+tr(en,es)+'</div>').join('')+
     '<p class="seaLead">'+tr('Gold fish pins are general fishing areas. Depths use the GMRT / GEBCO grid, about 180 m between samples here. Gaps are estimated. Check depth on your sonar. Use official charts for navigation.','Los peces dorados marcan zonas generales de pesca. El mapa GMRT / GEBCO usa muestras separadas unos 180 m y estima los vacíos. Confirme la profundidad con el sonar. Navegue con cartas oficiales.')+'</p>');
   s.onclick=e=>{const b=e.target.closest('[data-unit]');if(b){A().LS.set('ff.depthUnit',b.dataset.unit);A().map.fire('fhunits');update();close();}};
 };
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&v.classList.contains('show'))enter();});
 addEventListener('online',()=>{if(v.classList.contains('show'))enter();});
 addEventListener('offline',update);
 setInterval(()=>{if(!document.hidden&&v.classList.contains('show')){update();refreshFlow();}},60000);
 new MutationObserver(()=>{dismiss();close();localize();redrawDots();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 mounted=true;localize();update();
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
 const p=center(),q=p&&KWSea.at(p.lat,p.lon),fix=A().fix,follow=A().tracking&&A().following, gps=$('b-gps'),f=flowAt(p);
 const assign=(id,s)=>{const el=$(id);if(el._content!==s){el._content=s;el.innerHTML=s;}};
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
 $('b-3d').disabled=!q?.d;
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
 const f=wet&&window.KWFish?KWFish.at(depth,near?.km??99):[];
 const drop=wet?KWSea.slope(lat,lon):null;
 const terrain=drop==null?tr('Incomplete coverage','Cobertura parcial'):drop<1.2?tr('Gentle relief','Relieve suave'):drop<4?tr('Sloping bottom','Fondo inclinado'):tr('Steep drop','Caída fuerte');
 const advice=spot?.ap===0&&spot?.sp==='Protected area'?tr('Protected area. Check restrictions.','Área protegida. Revise las restricciones.'):
    near&&near.km<1?tr('Look for bait along the edge and just above the structure.','Busque carnada a los lados y justo encima de la estructura.'):
    drop!=null&&drop>=1.2?tr('Check the shallow lip and the base of the drop for bait.','Revise el borde alto y el pie de la caída en busca de carnada.'):
    tr('Look for bait or an isolated bump on your sonar. Small rocks can be missing here.','Busque carnada o una elevación aislada en el sonar. El mapa puede omitir piedras pequeñas.');
 box.innerHTML='<div class="mpHead"><div><b>'+esc(spot?.n||tr('Selected point','Punto elegido'))+'</b><span>'+esc(spot?.kind||spot?.sp||fmtLL(lat,lon))+'</span></div><button id="iClose" aria-label="'+tr('Close','Cerrar')+'">'+ic('close')+'</button></div>'+
  '<div class="bvPoint">'+
  (wet?'<div class="fhPointDepth"><b>≈'+depthVal(depth,feet())+'</b><span>'+depthVal(depth,!feet())+'<small>'+tr('Map estimate','Fondo estimado')+'</small></span></div>':'<p>'+(!d?tr('Outside the depth map.','Fuera del mapa de profundidad.'):tr('Land or shore on this map. No water depth here.','Tierra o costa en este mapa. Sin profundidad disponible.'))+'</p>')+
  (wet?'<button id="fhPointFlow">'+(current?compassFace(current.d):'')+'<span>'+tr('Current','Corriente')+'<b>'+flowLabel(current)+(current?.old?tr(' · older',' · anterior'):'')+'</b></span><em>'+'›'+'</em></button>':'')+
  '</div>'+
  (validSound(spot?.soundM)?'<div class="fhRecorded">'+(spot.source==='GPX'?tr('Depth from GPX','Profundidad del GPX'):tr('Saved sonar reading','Lectura guardada del sonar'))+' · '+dual(spot.soundM)+'</div>':'')+
  (wet?'<div class="fhMeta">'+terrain+' · '+cover+(q?.shore<180?tr(' · near shore',' · cerca de costa'):'')+'</div>':'')+
  (q?.d?'<div class="fhProfileHead"><b>'+tr('Bottom profile','Perfil del fondo')+'</b><button id="fhAngle"></button></div><div id="depthTransect"></div>':'')+
  (f.length?'<div class="seaFish"><em>'+tr('Possible fish at this depth','Posibles peces a esta profundidad')+'</em>'+f.map(x=>'<button data-fish="'+x.id+'">'+x.pic+'<span>'+x.n+'</span></button>').join('')+'</div>':'')+
  (near&&near.km<8&&near.km>.02?'<button class="seaNear" id="iNear"><i>'+ic(symbol(near))+'</i><span>'+tr('Nearest structure','Estructura cercana')+' · '+km(near.km)+' '+shortDir(near.dir)+'<br><b>'+esc(nameOf(near))+'</b></span></button>':'')+
  (wet?'<p class="fhAdvice">'+advice+'</p>':'')+
  [spot?.t,spot?.note,spot?.sp&&spot?.kind?spot.sp:null].filter(Boolean).map(t=>'<p>'+esc(t)+'</p>').join('')+
  '<details class="bvMore"><summary>'+tr('Position and distances','Posición y distancias')+'</summary>'+
  '<ul class="mpGo">'+go(tr('From marina','Desde marina'),hav(H.lat,H.lon,lat,lon),brg(H.lat,H.lon,lat,lon))+(fix&&!p.boat&&hav(fix.lat,fix.lon,lat,lon)>.005?go(tr('From boat','Desde bote'),hav(fix.lat,fix.lon,lat,lon),brg(fix.lat,fix.lon,lat,lon)):'')+'</ul>'+
  '<p class="seaLL">'+fmtLL(lat,lon)+'</p></details><p class="fhWarn">'+tr('Map samples ~180 m apart. No live sonar or tide correction. Confirm depths on board. Use official charts.','Muestras del mapa cada ~180 m. Sin sonar en vivo ni ajuste por marea. Confirme con la sonda y use cartas oficiales.')+'</p>'+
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
window.KWDive = { ok: () => KWSea.supported(), open: (lat, lon) => import('./dive-3d.mjs?v=2').then(m => m.open(lat, lon)).catch(e => { console.error(e); toast(tr('The 3D view could not start.', 'La vista 3D no pudo abrir.')); }) };
window.SeaUI = { compassFace, shortDir, importGPX, mount, update, enter, inspectBoat, diveHere, dismiss, locate, drawChart, drawMine, spotFields, readFields, tagName, cleanKind, dual, feet, depthVal, flowAt, marks, nameOf, category, rocks, offline, point, close, ic, charted, placeInfo, KIND, tilesOf, AREAS };
})();
