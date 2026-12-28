/* Kike World • Los Sueños trip review. Regional planning information only.
   No calculated courses or safety clearances. OSM-derived data in costa.json (ODbL 1.0).
   golfo.webp: shaded relief adapted from GMRT v4.5.1 Ryan et al. (2009) CC BY 4.0 and OSM.
   Charted descriptions are attached to sectors, never converted to hazard waypoints. */
(()=>{
'use strict';
const $=id=>document.getElementById(id), v=$('v-map'), A=window.KWMap, S=window.SeaUI, sea=window.KWSea;
if(!v||!A?.map||!S||!window.L)return;
const tr=(en,es)=>document.documentElement.lang==='es'?es:en;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
 trip:'<path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>',
 alert:'<path d="M10.4 4.5a1.9 1.9 0 0 1 3.2 0l8 14A1.65 1.65 0 0 1 20 21H4a1.7 1.7 0 0 1-1.6-2.5Z"/><path d="M12 9v5m0 3v.1"/>',
 island:'<path d="M2 19c4 0 6-4 10-4s6 4 10 4M7 21h10M12 15c1-4 0-6-2-9m-6 4q0-5 6-4Q5 1 3 5m7 1q3-6 7-2-5-1-7 2 6-2 8 4-5-3-8-4z"/>',
 gps:'<circle cx="12" cy="12" r="7.6"/><circle cx="12" cy="12" r="2.8"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/>',
 dock:'<circle cx="12" cy="5" r="2.6"/><path d="M12 8v13M7 11h10M2 15c2 8 18 8 20 0m-20 3v-3l3 1m14 0 3-1v3"/>',
 ship:'<path d="M4 12V6h16v6m-10-6V3h4v3M5 18l-3-5 10-4 10 4-3 5M12 9v8M2 21q3-4 6 0 4-4 8 0 3-4 6 0"/>',
 fit:'<path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5"/><circle cx="12" cy="12" r="3"/>',
 list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3"/>',
 more:'<path d="m9 5 7 7-7 7"/>',drop:'<path d="M5 9l7 7 7-7"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.2"/>',
 plus:'<path d="M5 12h14m-7-7v14"/>',minus:'<path d="M5 12h14"/>',
 close:'<path d="M5 5l14 14m0-14L5 19"/>',
 buoy:'<path d="M3 15h18l-4 4H7zM9 15l2-9h2l2 9M4 6l3 2m10 0 3-2M12 3V1M4 22h16"/>'
};
const ic=k=>icons[k]?'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>':S.ic(k);
const home={lat:A.HOME.lat,lon:A.HOME.lon,n:'Los Sueños',id:'marina',kind:'home'};
const pos=p=>[p.lat,p.lon],dist=(p,q=home)=>L.latLng(pos(p)).distanceTo(pos(q))/1000;
const within=(p,n)=>Number.isFinite(p?.lat)&&Number.isFinite(p?.lon)&&dist(p)<=n;
const mls=()=>radius===92.6?'50 '+tr('NM','mn'):'50 mi';
const km=d=>d<1?Math.round(d*100)*10+' m':(d<10?d.toFixed(1):Math.round(d))+' km';
const nm=d=>(d/1.852).toFixed(1)+' '+tr('NM','mn');
const distance=p=>nm(dist(p))+' · '+km(dist(p));
const normalize=n=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const sources={
 mopt:['MOPT · '+tr('Notices to mariners','Avisos a navegantes'),'https://www.mopt.go.cr/destacados/infraestructura/maritimo-portuaria/avisos-navegantes'],
 forecast:['MIO–CIMAR · '+tr('Sea forecast','Pronóstico del mar'),'https://miocimar.ucr.ac.cr/'],
 rules:['INCOPESCA · '+tr('Closures','Vedas'),'https://incopesca.go.cr/publicaciones/veda/veda.aspx'],
 parks:['SINAC · '+tr('Protected areas','Áreas protegidas'),'https://www.sinac.go.cr/'],
 nga:['NGA 153 · 2021, §§ 7.17–7.26','https://ys-uploads-prod2.s3.us-west-1.amazonaws.com/event_documents/15442/aeabd622-2ef5-4171-a97d-eed58b3ce6f0.pdf#page=120'],
 decree:[tr('Decree','Decreto')+' 41003 · Art. 3','https://repositorio.mopt.go.cr/server/api/core/bitstreams/b71c5d9b-c247-409d-801a-d9872a7ea097/content#page=10'],
 marina:['Los Sueños Marina','https://lossuenos.com/'],
 bay:['Coastal Angler · 2018','https://coastalanglermag.com/117335-2-duplicated/'],
 leona:['Fish Costa Rica · Punta Leona','https://fishcostarica.com/punta-leona-playa-blanca-fishing-trips-calm-bays-and-blue-water-nearby/'],
 jaco:['Costa Rica Fishing Experts · Jacó','https://www.costaricafishingexperts.com/jaco-inshore-fishing-hotspots/'],
 reef:['FishingBooker · El 26','https://fishingbooker.com/reports/view/112861'],
 dive:['My Costa Rica · Tortuga','https://www.mycostarica.com/activities/central-pacific-dive-sites'],
 atlas:['MarViva · INCOP, fig. 3',S.atlasURL],
 grid:['GMRT 4.5.1 · Ryan et al. 2009 · CC BY 4.0','https://www.gmrt.org/services/gridserverinfo.php'],
 coast:['© OpenStreetMap · ODbL 1.0','https://www.openstreetmap.org/copyright'],
 geo:['GeoNames · CC BY 4.0','https://www.geonames.org/export/']
};
const link=k=>'<a href="'+sources[k][1]+'" target="_blank" rel="noopener noreferrer">'+esc(sources[k][0])+' ↗</a>';
// Article 3 of Costa Rican Decree 41003, published 2018. WGS84 degrees / decimal minutes.
const node=[[39.670,49.670],[50.170,48.020],[49.710,45.060],[39.205,46.705],
 [39.520,48.685],[50.020,47.030],[49.860,46.045],[39.370,47.700]].map(([a,b])=>[9+a/60,-84-b/60]);
const sep=[node[4],node[5],node[6],node[7]],west=[node[0],node[1],node[5],node[4]],east=[node[2],node[3],node[7],node[6]];
function inside(p,g){
 let hit=false;
 for(let i=0,j=g.length-1;i<g.length;j=i++){
  const [y,x]=g[i],[v,u]=g[j];
  if((y>p.lat)!==(v>p.lat)&&p.lon<(u-x)*(p.lat-y)/(v-y)+x)hit=!hit;
 }
 return hit;
}
function edge(p,g){
 if(inside(p,g))return 0;
 let min=Infinity;
 for(let i=0,j=g.length-1;i<g.length;j=i++){
  const x=(g[j][1]-p.lon)*109.6,y=(g[j][0]-p.lat)*111.2;
  const u=(g[i][1]-g[j][1])*109.6,v=(g[i][0]-g[j][0])*111.2;
  const t=Math.max(0,Math.min(1,-(x*u+y*v)/(u*u+v*v||1)));
  min=Math.min(min,Math.hypot(x+t*u,y+t*v));
 }
 return min;
}
const laneDistance=p=>edge(p,node.slice(0,4));
function caution(p){
 const d=laneDistance(p);
 if(d<.001)return tr('Inside the shipping scheme. Keep clear of traffic.','Dentro del dispositivo de tráfico. No interfiera con los buques.');
 if(d<1.25)return tr('Near shipping lanes. Check the chart.','Cerca de carriles de buques. Revise la carta.');
 if([[9.823,-84.845,4.5],[9.911,-84.878,2],[9.941,-84.905,4],[9.549,-85.111,7.5],[9.382,-84.149,4],[9.79,-84.924,2]].some(([lat,lon,r])=>dist(p,{lat,lon})<r))
  return tr('Protected area nearby. Check SINAC and INCOPESCA.','Área protegida cercana. Consulte SINAC e INCOPESCA.');
 return '';
}
const info=(id,n,lat,lon,r,icon,source,en,es)=>({id,n,lat,lon,r,icon,source,en,es,kind:'warn'});
const hazards=[
 info('bay','Bahía Herradura',9.640,-84.677,3.1,'alert','nga',
 'Roca Havannah can be hard to see even at low tide. A 2021 guide reports just 0.6 m over it. The reef between island and shore almost dries. Check with the marina.',
 'Roca Havannah casi no se ve. El derrotero de 2021 indica apenas 0,6 m sobre ella. El arrecife entre isla y costa casi se descubre. Consulte a la marina.'),
 info('ships','Golfo de Nicoya',9.741,-84.792,0,'ship','decree',
 'Large ships use these traffic lanes. The middle strip separates them. Check the official chart and watch for traffic.',
 'Los buques usan estos carriles. La franja central los separa. Consulte la carta oficial y vigile el tráfico.'),
 info('tort','Islas Tortugas',9.773,-84.892,2.5,'reef','nga',
 'The islands sit on a shoal bank with rocky islets. Check soundings, tides and the landing area. Watch for swimmers and divers.',
 'Las islas están sobre un banco de poca profundidad con islotes rocosos. Revise carta, marea y desembarque. Atención a bañistas y buzos.'),
 info('sail','Negritos · Sail Rock',9.823,-84.824,3.5,'wave','nga',
 'A rocky ledge extends east of Negritos Afuera. Strong currents and tide rips are reported near Sail Rock.',
 'Una restinga se extiende al este de Negritos Afuera. Hay reportes de corrientes fuertes y remolinos de marea cerca de Sail Rock.'),
 info('lucas','Negritos – San Lucas',9.881,-84.873,5.7,'alert','nga',
 'Detached shoals, islets and a drying shoal are reported in this part of the gulf. Check protected areas.',
 'Hay reportes de bajos aislados, islotes y un bajo que se descubre con la marea. Revise las áreas protegidas.'),
 info('chira','Isla Chira',10.10,-85.15,7.5,'reef','nga',
 'Shallow banks surround much of Chira. Farther up the gulf, mudflats can dry out.',
 'Hay bancos de poca profundidad alrededor de gran parte de Chira. En el interior del golfo hay planicies que se descubren.'),
 info('tarcoles','Río Tárcoles',9.786,-84.652,2.6,'wave','nga',
 'A shallow bank extends offshore at the river mouth. Check its current extent on a chart.',
 'Un banco se extiende mar adentro frente a la desembocadura. Revise su extensión actual en la carta.'),
 info('judas','Punta Judas · Esterillos',9.516,-84.53,3.2,'reef','nga',
 'A reef extends offshore to the southwest and dries at low water. Breaking waves are reported here.',
 'Hay un arrecife hacia el suroeste que queda expuesto en bajamar. Se reportan rompientes.'),
 info('cabo','Cabo Blanco',9.549,-85.111,3,'alert','nga',
 'Rocks around the island. The passage between island and cape is discouraged. Check the protected area.',
 'Hay rocas alrededor de la isla. El derrotero desaconseja el paso entre el cabo y la isla. Revise el área protegida.'),
 info('quepos','Quepos · Flat Rock',9.40,-84.18,3,'alert','nga',
 'Flat Rock can be awash at low tide. A second shoal to the north can break. More rocks lie off the islands to the southeast.',
 'Flat Rock puede quedar a ras de agua en bajamar. Hay otro bajo con rompientes al norte y más rocas en las islas al sureste.')
];
const places=[
 ['leona','Punta Leona',9.70,-84.67,'leona','Rocky points · roosterfish and cubera','Puntas rocosas · pez gallo y pargo cubera'],
 ['outer','Herradura',9.64,-84.7,'bay','Outer reefs · cubera and amberjack','Arrecifes exteriores · cubera y medregal'],
 ['jaco','Jacó',9.607,-84.65,'jaco','Offshore reefs · snapper and jacks','Arrecifes frente a la costa · pargos y jureles'],
 ['south','Sur de Jacó',9.58,-84.632,'jaco','Rocky points · roosterfish and snapper','Puntas rocosas · pez gallo y pargo'],
 ['river','Tárcoles',9.785,-84.648,'jaco','River mouth · look for bait and current seams','Desembocadura · busque carnada y cambios de corriente']
].map(([id,n,lat,lon,source,en,es])=>({id,n,lat,lon,kind:'fish',icon:'fish',source,en,es}));
const coral=(S.sites||[]).map((p,i)=>({...p,kind:'coral',icon:'reef',id:'c'+i,approx:true}));
const mainDest={id:'i10',n:'Isla Tortuga',kind:'island',lat:9.76925,lon:-84.89275};
let dest=mainDest,mode='trip',radius=A.LS.get('ff.tripMiles',50)===92.6?92.6:80.4672;
let data,islands=[],rocks=[],refs=[],map,markers,draw,highlight,boat,focus=null,following=false,regional=false,loading=false,lastGps='';
let tab='areas',filter='named',islandFilter='named',visible=false;
const entry=$('v-map');
const el=document.createElement('div');el.id='tp';el.hidden=true;
el.innerHTML='<div id="tpMap"></div><div id="tpTop"><div id="tpHead"></div><div id="tpTabs"></div></div><div id="tpFloat"></div><button id="tpGpsTip" hidden></button><div id="tpFoot"></div><div id="tpCredit"></div>';
entry.appendChild(el);
const back=document.createElement('button');back.id='tpBack';$('ctlR').appendChild(back);
const dialog=document.createElement('div');dialog.id='tpModal';dialog.hidden=true;dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');document.body.appendChild(dialog);
const page=()=>visible&&v.classList.contains('show');
const inRadius=p=>within(p,radius);
const title=p=>p.kind==='peak'?S.peakName(p):p.n||tr('Unnamed islet','Islote sin nombre')+' · '+String(p.id||'').slice(1);
const what=p=>tr(p.en,p.es);
const type=p=>({island:tr('Island reference','Referencia de isla'),coral:tr('Reported coral','Coral reportado'),rock:tr('Mapped feature','Referencia del mapa'),peak:tr('Mapped rise','Bajo estimado'),fish:tr('Fishing area','Zona de pesca'),mine:tr('Saved here','Mi marca'),warn:tr('Review area','Zona de precaución'),pick:tr('Selected point','Punto elegido')})[p.kind];
const svgBtn=(a,k,t,cls='')=>'<button class="'+cls+'" data-tp="'+a+'" aria-label="'+esc(t)+'">'+ic(k)+'</button>';
const button=(a,k,t,cls='')=>'<button data-tp="'+a+'" class="'+cls+'">'+(k?ic(k):'')+esc(t)+'</button>';
const islandName=p=>p.id==='i10'?'Isla Tortuga':title(p);
const currentSet=()=>[...hazards,...islands,...places,...coral,...refs,...rocks,...summits(),...mine()];
function summits(){return sea.fine?S.peaks.filter(inRadius).map(p=>({...p,id:'p'+p.no,icon:'mount',kind:'peak'})):[];}
function mine(){return A.LS.get('ff.spots.v1',[]).filter(inRadius).map((p,i)=>({...p,record:p,id:'m'+i,kind:'mine',icon:'star'}));}
function nearTrip(p,buffer=5){
 // Only relevance filtering. No course geometry is rendered or used to give headings.
 const ax=(dest.lon-home.lon)*109.6,ay=(dest.lat-home.lat)*111.2;
 const x=(p.lon-home.lon)*109.6,y=(p.lat-home.lat)*111.2;
 const t=Math.max(0,Math.min(1,(ax*x+ay*y)/(ax*ax+ay*ay||1)));
 return Math.hypot(x-ax*t,y-ay*t)<buffer;
}
function warnings(){
 const list=hazards.filter(h=>h.id==='ships'?crossing():nearTrip(h,h.r+1.6));
 return list.sort((a,b)=>dist(a)-dist(b));
}
function crossing(){
 for(let i=0;i<=100;i++){
  if(laneDistance({lat:home.lat+(dest.lat-home.lat)*i/100,lon:home.lon+(dest.lon-home.lon)*i/100})<1.2)return true;
 }
 return false;
}
function nameRock(k){return ({bare_rock:tr('Exposed rock','Roca expuesta'),rock:tr('Rock','Roca'),reef:tr('Reef','Arrecife'),shoal:tr('Shoal','Banco de poca profundidad')})[k];}
async function load(){
 if(data||loading)return;
 loading=true;
 try{
  const r=await fetch('costa.json?v=1');if(!r.ok)throw Error('coast');
  const g=await r.json();
  islands=g.islands.map(([i,n,lat,lon,poly])=>({id:'i'+i,n,lat,lon,poly,kind:'island',icon:'island'}));
  islands.push(...g.approx.map(([n,lat,lon],i)=>({id:'a'+i,n,lat,lon,approx:true,kind:'island',icon:'island'})));
  refs=g.refs.map(([n,lat,lon],i)=>({id:'g'+i,n,lat,lon,kind:'rock',approx:true,icon:'rock'}));
  rocks=g.rocks.map(([k,lat,lon,poly,id],i)=>({id:'r'+i,k,lat,lon,poly,kind:'rock',icon:k==='reef'?'reef':'rock',get n(){return nameRock(k);}}));
  data=g;dest=islands.find(i=>i.id===dest.id)||dest;
  if(map){drawCoast();render();if(!focus&&page())fit();}
 }catch(_){if(visible)$('tpCredit').prepend(tr('Coast detail unavailable · ','Sin detalle costero · '));}
 finally{loading=false;}
}

// The overview has its own uncluttered map. The complete bathymetry tools remain intact.
function create(){
 map=L.map('tpMap',{preferCanvas:true,attributionControl:false,zoomControl:false,minZoom:6.25,maxZoom:15,zoomSnap:.25,zoomDelta:1,maxBounds:[[8.4,-86.15],[10.85,-83.15]],maxBoundsViscosity:1});
 map.setView([9.71,-84.775],10,{animate:false});
 map.createPane('boatPosition').style.zIndex=655;
 const image=L.imageOverlay('golfo.webp?v=1',[[8.4,-86.15],[10.85,-83.15]],{interactive:false}).addTo(map);
 image.on('error',()=>{$('tpMap').classList.add('noBg');$('tpCredit').prepend(tr('Base unavailable · ','Sin fondo · '));});
 const group=()=>L.layerGroup().addTo(map);
 draw=group();highlight=group();markers=group();boat=group();
 map.on('moveend zoomend',paint);
 map.on('dragstart',()=>{following=false;});
 map.on('click',e=>{
  const p={lat:e.latlng.lat,lon:e.latlng.lng,kind:'pick',n:tr('Map point','Punto del mapa'),icon:'pin',id:'pick'};
  select(p,false);
 });
 if(data)drawCoast();
 new ResizeObserver(()=>{if(page()&&el.clientWidth){map.invalidateSize({animate:false});if(!focus&&!following)fit();else paint();}}).observe(el);
}
function drawCoast(){
 draw.clearLayers();
 const style={weight:1.2,color:'#b7eaca',opacity:.72,interactive:false,fillColor:'#255f49',fillOpacity:.09,smoothFactor:.45};
 for(const poly of data.land)L.polygon(poly,style).addTo(draw);
 for(const f of islands)if(f.poly)L.polygon(f.poly,{...style,weight:1.1,fillOpacity:.38}).addTo(draw);
}
const wideScreen=()=>map.getSize().x>=620&&map.getSize().y<=520;
function padding(){
 const wide=wideScreen();
 return {paddingTopLeft:[wide?50:47,$('tpTop').offsetHeight+29],paddingBottomRight:[wide?320:53,wide?57:$('tpFoot').offsetHeight+48],animate:false};
}
function fit(){
 if(!map||!page()||!map.getSize().x)return;
 following=false;
 const opt=padding();
 let bound;
 if(regional||mode==='island'){
   bound=L.latLng(pos(home)).toBounds(radius*2000);opt.paddingTopLeft[0]=opt.paddingBottomRight[0]===320?15:21;
   if(opt.paddingBottomRight[0]!==320)opt.paddingBottomRight[0]=21;
 }else{
   if(!wideScreen())opt.paddingBottomRight[0]=84;
   if((wideScreen()||map.getSize().x<355)&&mode==='trip')opt.paddingTopLeft[1]+=18;
   const extra=mode==='fish'?(tab==='areas'?places.filter(f=>nearTrip(f,7)):fishing().filter(p=>nearTrip(p,6))):[];
   bound=L.latLngBounds([pos(home),pos(dest),...extra.map(pos)]);
   if(mode==='fish'&&tab==='areas'){
     bound=L.latLngBounds([...places.map(pos),pos(home)]);
     if(!wideScreen()){opt.paddingBottomRight[0]=100;opt.paddingBottomRight[1]+=22;}
   }
 }
 opt.maxZoom=12.5;
 map.fitBounds(bound,opt);paint();
}
function centerOn(p,z){
 const wide=wideScreen();
 const d=wide?L.point(144,-25):L.point(0,($('tpFoot').offsetHeight+24-$('tpTop').offsetHeight)/2);
 map.setView(map.unproject(map.project(pos(p),z).add(d),z),z,{animate:false});
}
function drawLane(){
 const color='#f59bba';
 for(const [g,mid] of [[west,false],[east,false],[sep,true]]){
  L.polygon(g,{color,fillColor:mid?'#eb86ae':'#d571aa',weight:mid?1:1.6,opacity:.9,dashArray:mid?'':'5 4',fillOpacity:mid ? .41 : .12,interactive:false}).addTo(highlight);
 }
 if(map.getZoom()>=10.25)for(const [a,b,d] of [[node[0],node[1],189],[node[3],node[2],9]]){
  for(const t of [.21,.8]){
   const lat=a[0]+t*(b[0]-a[0]);
   const shift=d===189?.0082:-.0082;
   const loc=[lat,a[1]+t*1.65/60+shift];
   label(loc,'<span style="transform:rotate('+d+'deg)">↑</span>','shipDir');
  }
 }
}
function label(ll,html,cls){
 L.marker(ll,{interactive:false,keyboard:false,zIndexOffset:-600,icon:L.divIcon({className:'tpLabel '+cls,html,iconSize:[0,0],iconAnchor:[0,0]})}).addTo(markers);
}
function marker(p,k,caption,cls='',fn=()=>select(p),z=50){
 const html='<i>'+ic(k)+'</i>'+(caption?'<span>'+esc(caption)+'</span>':'');
 const m=L.marker(pos(p),{title:title(p),alt:title(p),bubblingMouseEvents:false,keyboard:true,zIndexOffset:z,icon:L.divIcon({className:'tpPin '+cls,iconSize:[34,34],iconAnchor:[17,17],html})});
 m.on('click',fn).addTo(markers);
}
const hazard=id=>hazards.find(f=>f.id===id);
function field(p,override){
 const section=p.kind==='warn'||p.kind==='fish'||p.approx;
 if(!section||p.id==='ships')return;
 const rad=override||p.r|| (p.approx ? .85 : 1.6);
 L.circle(pos(p),{radius:rad*1000,color:p.kind==='fish'?'#ffdb82':'#ff8970',fillOpacity:.08,weight:1.8,dashArray:'5 6',interactive:false}).addTo(highlight);
}
function paint(){
 if(!map||!page())return;
 markers.clearLayers();highlight.clearLayers();
 const z=map.getZoom(),bounds=map.getBounds().pad(.12),on=p=>bounds.contains(pos(p));
 drawLane();
 if(regional||mode==='island')L.circle(pos(home),{radius:radius*1000,weight:1.8,fill:false,opacity:.85,color:'#91f4e5',dashArray:'7 7',interactive:false}).addTo(highlight);
 const crowded=mode==='island'||regional;
 const hero=!focus&&!crowded&&mode==='trip';
 const dense=map.getSize().x<355||wideScreen();
 const used=[];
 function enough(p,w,h){
   const q=map.latLngToContainerPoint(pos(p));if(used.some(o=>Math.abs(q.x-o.x)<w&&Math.abs(q.y-o.y)<h))return false;
   used.push(q);return true;
 }
 const alerts=mode==='warn'&&!focus&&filter!=='rocks';
 if(!alerts&&!(following&&A.fix&&dist(A.fix,home)<1.5)&&!(mode==='fish'&&tab==='areas')&&on(home)&&focus?.id!=='bay'&&focus?.id!==home.id){
  marker(home,'dock',hero&&(!following||!A.fix)?'Los Sueños':null,'start '+(hero?'tagLeft':''),()=>select(hazard('bay')),250);
  enough(home,55,46);
 }
 if(!alerts&&!(following&&A.fix&&dist(A.fix,dest)<1.5)&&!(focus&&dist(focus,dest)<1.3)&&!(mode==='fish'&&tab==='areas')&&on(dest)&&focus?.id!==dest.id&&focus?.id!=='tort'){
  marker(dest,'island',hero?islandName(dest):null,'end '+(hero?(dense?'tagRight topTag':'tagRight'):''),()=>select(dest),230);
  enough(dest,55,46);
 }
 if(hero&&!(following&&A.fix)&&crossing()&&on(hazard('ships'))&&enough(hazard('ships'),47,45)){
   marker(hazard('ships'),'ship',tr('Ship traffic','Buques'),'ships',()=>select(hazard('ships')),135);enough(hazard('ships'),56,48);
 }
 if(hero){
   const texts=[['Punta Leona',9.705,-84.651],['Jacó',9.615,-84.628],['Negritos',9.825,-84.848],['Tárcoles',9.779,-84.627],['Cabo Blanco',9.555,-85.10],['Puntarenas',9.98,-84.84],['Quepos',9.435,-84.156],['Tambor',9.742,-85.015]];
   for(const [n,lat,lon] of texts){
    const p={lat,lon},q=map.latLngToContainerPoint(pos(p));
    if(q.x>40&&q.x<map.getSize().x-(q.y<375?95:52)&&q.y>$('tpTop').offsetHeight+18&&q.y<map.getSize().y-$('tpFoot').offsetHeight-50&&enough(p,74,60))
     label(pos(p),'<b>'+n+'</b>','geoName');
   }
 }
 if(!focus){
   let rows=mode==='island'?islandList():mode==='fish'?fishing():mode==='warn'?warningList():[];
   for(const p of rows){
    if(!on(p)||p.id===dest.id)continue;
    const key=p.kind;
    const detail=z>11.5||key==='fish';
    if(!enough(p,detail?90:41,key==='fish'?54:detail?62:43)){
     L.circleMarker(pos(p),{radius:3.5,color:'#071c29',weight:1,fillColor:key==='warn'||key==='rock'?'#ff9e84':key==='island'?'#b0efff':'#ffd16b',fillOpacity:1,interactive:false}).addTo(highlight);
     continue;
    }
    if(key==='warn')field(p);
    const caption=key==='peak'?'≈'+S.depthVal(p.top,S.feet()):key==='warn'&&!crowded?phase(p):detail&&p.n?.length<19?title(p):'';
    marker(p,p.icon,caption,key+(key==='warn'&&p.id==='bay'?' tagLeft':key==='warn'&&p.id==='tort'?' tagRight':'')+(caution(p)&&key==='peak'?' watch':''),()=>select(p),45);
   }
 }
 // At island scale show every small mapped rock and islet at its real footprint.
 if(z>=12||mode==='warn')for(const p of rocks)if(on(p)&&p.poly.length>2){
  L.polygon(p.poly,{weight:1.5,color:'#ff9978',fillColor:'#ff805e',fillOpacity:.56,bubblingMouseEvents:false}).on('click',()=>select(p)).addTo(highlight);
 }
 if(z>=12)for(const p of islands)if(on(p)&&p.poly){
  L.polygon(p.poly,{weight:1.3,color:'#e7e6ad',fillColor:'#3b694d',fillOpacity:.43,bubblingMouseEvents:false}).on('click',()=>select(p)).addTo(highlight);
 }
 if(focus){
  field(focus);
  if(focus.poly?.length>2)L.polygon(focus.poly,{color:'#ffda83',weight:2,fillOpacity:.13,interactive:false}).addTo(highlight);
  if(focus.kind!=='warn'||focus.id==='ships')marker(focus,focus.icon||'pin','',focus.kind+' chosen',()=>{},300);
  else label(pos(focus),'<b>'+tr('Review area','Zona a revisar')+'</b>','zoneText');
 }
}
function warningList(){
 if(filter==='rocks')return [...refs,...rocks].filter(inRadius).sort((a,b)=>dist(a)-dist(b));
 return (regional?hazards:warnings()).filter(inRadius);
}
function fishing(){
 let rows=tab==='mine'?mine():tab==='rises'||tab==='all'?summits().filter(p=>tab==='all'||p.top<=200&&!caution(p)&&!hazards.some(h=>h.r&&dist(h,p)<h.r)):places;
 if(tab==='coral')rows=coral.filter(inRadius);
 return rows.slice().sort((a,b)=>dist(a)-dist(b));
}
function islandList(){
 return islands.filter(i=>inRadius(i)&&(islandFilter==='every'||!!i.n)&&i.id!=='i239').sort((a,b)=>dist(a)-dist(b));
}
function clearFocus(){
 focus=null;render();fit();
}
function select(p,move=true){
 if(!p)return;
 hide();focus=p;following=false;render();
 if(!move){const q=map.latLngToContainerPoint(pos(p));if(q.y<160||q.y>map.getSize().y-$('tpFoot').offsetHeight-40||wideScreen())centerOn(p,map.getZoom());}
 if(move){
  let z=p.kind==='peak'?13.5:p.kind==='warn'?p.id==='ships'?10.75:p.r>5?11:12:p.kind==='fish'||p.approx?12:p.kind==='island'?12.75:14;
  if(p.poly?.length>2)z=Math.min(z,map.getBoundsZoom(L.latLngBounds(p.poly),false,L.point(75,Math.min(map.getSize().y*.64,340))));
  centerOn(p,z);
 }
 paint();
}
function change(k){
 hide();mode=k;focus=null;regional=k==='island';filter='named';tab='areas';render();fit();
}
function showMap(p){
 if(!visible)return;
 hide();visible=false;el.hidden=true;v.classList.remove('tpOn');
 S.dismiss(true);
 if(p)A.pause();
 A.map.invalidateSize({animate:false});
 if(p)A.map.setView(pos(p),p.kind==='peak'?14:13,{animate:false});
 else if(A.following&&A.fix)A.recenter();
 S.enter();
 if(p?.kind==='peak')S.openPeak(p);
 else if(p?.kind==='mine')S.locate(p.record);
 else if(p&&sea.at(p.lat,p.lon))S.locate({lat:p.lat,lon:p.lon,n:title(p)});
}
function start(){
 if(!v.classList.contains('show'))return;
 S.dismiss(true);S.close();
 visible=true;el.hidden=false;v.classList.add('tpOn');
 if(!map)create();
 render();map.invalidateSize({animate:false});if(!focus)fit();else paint();
 if(!data)load();gps(true);
}
function head(){
 $('tpHead').innerHTML='<button data-tp="dest" id="tpDest"><span>'+esc('Los Sueños')+' <i>→</i> '+esc(islandName(dest))+' '+ic('drop')+'</span><small>'+tr('Direct distance','En línea recta')+' · '+distance(dest)+'</small></button>'+
 '<button data-tp="gps" id="tpGps" aria-pressed="'+A.tracking+'">'+ic('gps')+'<span>GPS</span></button>';
 $('tpTabs').innerHTML=[['trip',tr('Trip','Viaje')],['warn',tr('Alerts','Alertas')],['fish',tr('Fishing','Pesca')],['island',tr('Islands','Islas')]].map(([k,t])=>'<button data-tp="'+k+'" aria-pressed="'+(k===mode)+'">'+ic(k==='warn'?'alert':k)+t+'</button>').join('');
 $('tpFloat').innerHTML=svgBtn('fit','fit',tr('Full overview','Ver todo el viaje'))+
 '<button data-tp="bed" aria-label="'+tr('Depth map and 3D','Profundidad y 3D')+'">'+ic('cube')+'<small>'+tr('Depth','Fondo')+'</small></button>'+
 '<div>'+svgBtn('plus','plus',tr('Zoom in','Acercar'))+svgBtn('minus','minus',tr('Zoom out','Alejar'))+'</div>';
 $('tpCredit').innerHTML='<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> · '+button('info','','GMRT · GeoNames ⓘ');
}
const phase=p=>p.id==='bay'?tr('Departure','Salida'):p.id==='ships'?tr('Crossing','Cruce'):p.id==='tort'?tr('Arrival','Llegada'):p.n.split(' · ')[0];
function footer(){
 const card=$('tpFoot'),w=warnings();
 card.dataset.tip=mode==='trip'&&!focus&&!A.tracking?(KWDive.ok()?tr('Tap water for depth and 3D','Toque el mar para ver profundidad y 3D'):tr('Tap water for map depth','Toque el mar para ver la profundidad')):'';
 if(focus){card.innerHTML=details(focus);return;}
 let h='';
 if(mode==='trip'){
   h='<button class="tpLine" data-tp="notices"><b>'+ic('alert')+tr('Review before departure','Revisar antes de salir')+'</b>'+ic('more')+'</button>'+
    '<div class="tpSteps">'+w.slice(0,w.length>3?2:3).map(p=>button('at-'+p.id,p.icon,phase(p))).join('')+(w.length>3?button('notices','list','+'+(w.length-2)):'')+'</div>';
 }else{
   const items=mode==='island'?islandList():mode==='warn'?warningList():fishing();
   const t=mode==='island'?tr('Islands & islets','Islas e islotes'):mode==='warn'?filter==='rocks'?tr('Rock & reef references','Rocas y arrecifes'):tr('Review areas','Zonas a revisar'):tab==='mine'?tr('Saved spots','Mis puntos'):tab==='coral'?tr('Coral areas','Zonas de coral'):tab==='areas'?tr('Fishing areas','Zonas de pesca'):tr('Seabed rises','Bajos del fondo');
   h='<button class="tpLine" data-tp="list"><b>'+ic('list')+t+' · '+items.length+'</b>'+ic('more')+'</button><div class="tpSteps">'+(
    mode==='island'?button('radius','fit',mls())+button('list','list',tr('Find','Buscar'))+button('fit','island',tr('See all','Ver todo')):
    mode==='warn'?button('tripwarn','alert',tr('Trip','Viaje'))+button('region','fit',mls())+button('rocks','rock',tr('Rocks','Piedras')):
    button('areas','fish',tr('Areas','Zonas'))+button('rises','mount',tr('Rises','Bajos'))+button('coral','reef','Coral')+button('mine','star',tr('Saved','Míos')) )+'</div>';
 }
 card.innerHTML=h+'<div class="tpBase"><span>'+tr('Overview only · Use official charts','Solo referencia · Use carta oficial')+'</span><button data-tp="checks">'+tr('Sea & notices','Mar y avisos')+' ›</button></div>';
}
function render(){if(!map)return;head();footer();paint();gps(true);}

function details(p){
 const k=p.kind,q=sea.at(p.lat,p.lon),d=q?.d,warning=caution(p);
 let description='',stats='',buttons='',note='';
 if(k==='coral'){
  description=tr('Coral reported in this coastal area. Individual coral heads and limits are unknown. Avoid anchoring on coral.', 'Hay reportes de coral en este sector. Se desconoce la posición de cada coral y sus límites. No ancle en el coral.');
  note=tr('Approximate area · MarViva / INCOP','Zona aproximada · MarViva / INCOP');
  buttons=button('coral','reef',tr('Coral areas','Corales'))+button('checks','alert',tr('Rules','Reglas'));
 }else if(k==='warn'){
  description=what(p);
  note=p.id==='ships'?tr('Pink = ship traffic · Decree 41003','Rosado = tráfico marítimo · Decreto 41003'):tr('Approximate sector. The outline is not a safe limit.','Sector aproximado. El borde no indica una distancia segura.');
  buttons=button('notices','alert',tr('All warnings','Ver avisos'))+button('checks','wave',tr('Check sea','Ver el mar'));
 }else if(k==='island'){
  description=({i10:what(hazard('tort')),i13:what(hazard('tort')),i16:what(hazard('bay')),i11:what(hazard('sail')),i14:what(hazard('sail')),i2:what(hazard('chira')),i23:what(hazard('cabo'))})[p.id]||tr('Review the approaches, depths and landing rules on the official chart and with local authorities.','Revise los accesos, profundidades y permisos de desembarque con la carta oficial y las autoridades locales.');
  note=(p.approx?tr('Approximate locality','Zona aproximada'):tr('Island reference','Referencia de isla'))+' · '+distance(p);
  buttons=button('use','trip',tr('View trip','Ver viaje'))+button('island-list','island',tr('More islands','Más islas'));
 }else if(k==='rock'){
  description=p.approx?tr('Approximate place name from GeoNames. Its exact location, depth and exposure are unverified.','Nombre de referencia de GeoNames. Posición, profundidad y exposición sin confirmar.'):tr('OpenStreetMap outline. Check the official chart for extent, depth and hazards below the surface.','Contorno de OpenStreetMap. Verifique en la carta oficial la extensión, profundidad y peligros sumergidos.');
  note=tr('Reference only · No clearance data','Solo referencia · Sin datos de paso');
  buttons=button('rocks','rock',tr('Rocks','Piedras'))+button('checks','alert',tr('Notices','Avisos'));
 }else if(k==='fish'){
  description=what(p);
  const area=hazards.find(h=>h.r&&dist(p,h)<h.r);
  if(area)description+=' · ⚠ '+area.n+' '+tr('has reported hazards. Open Alerts.','tiene peligros reportados. Revise Alertas.');
  note=tr('General report area · Verify with sonar','Zona de reportes · Confirme con la sonda');
  buttons=button('rises','mount',tr('Rises','Bajos'))+button('reports','fish',tr('Reports','Reportes'));
 }else{
  const depth=k==='peak'?p.top:d;
  const flow=depth&&S.flowAt(p);
  const metric=(n,t)=>'<div><small>'+n+'</small><b>'+t+'</b></div>';
  stats='<div class="tpStats">'+metric(k==='peak'?tr('Water over top','Agua sobre cima'):tr('Depth · map','Fondo · mapa'),depth?'≈'+S.depthVal(depth,S.feet()):'—')+
   (k==='peak'?metric(tr('Rise','Se eleva'),'↑ '+S.depthVal(p.rise,S.feet())):(p.record?.soundM?metric('Sonar',S.depthVal(p.record.soundM,S.feet())):metric(tr('Distance','Distancia'),nm(dist(p)))))+
   metric(tr('Current','Corriente'),flow&&!flow.old?flow.v.toFixed(1)+' kn '+(flow.d==null?'':S.shortDir(flow.d)):'—')+'</div>';
  description=!q?tr('Outside the depth grid.','Fuera del mapa de profundidad.'):!d?tr('Land or unresolved shore. No depth available.','Tierra o costa sin detalle. No hay profundidad disponible.'):k==='peak'?tr('Mapped shape only. Check bottom type and bait with sonar.','Relieve estimado. Confirme el tipo de fondo y la carnada con la sonda.'):tr('Map depth. Confirm with sonar.','Fondo estimado. Confirme con la sonda.');
  if(k==='mine')note=S.tagName(p.record.kind);
  if(flow&&!flow.old&&flow.v>0&&flow.d!=null)description+=' '+tr('Surface forecast. Water moves toward ','Pronóstico en superficie. El agua va hacia el ')+S.shortDir(flow.d)+'.';
  buttons=(d&&KWDive.ok()?button('dive','cube',tr('Seafloor 3D','Fondo 3D')):'')+(q?button('inspect','pin',tr('Details','Detalle')):'')+
   (k==='mine'?button('edit','star',tr('Edit','Editar')):d?button('save','star',tr('Save','Guardar')):'');
 }
 return '<div class="tpDetail"><div class="tpName"><b>'+ic(p.icon)+'<span>'+esc(title(p))+'</span></b>'+svgBtn('clear','close',tr('Back to overview','Volver a la vista general'))+'</div>'+
  (warning&&k!=='warn'?'<p class="tpCaution">'+esc(warning)+'</p>':'')+stats+'<p>'+esc(description)+'</p>'+
  (note?'<small>'+esc(note)+'</small>':'')+'<div class="tpActions">'+buttons+'</div></div>';
}
function hide(){dialog.hidden=true;dialog.innerHTML='';}
function sheet(t,body){
 dialog.innerHTML='<div class="tpPanel"><div class="tpName"><b>'+esc(t)+'</b>'+svgBtn('hide','close',tr('Close','Cerrar'))+'</div>'+body+'</div>';
 dialog.setAttribute('aria-label',t);dialog.hidden=false;
}
const desc=t=>'<p class="tpDesc">'+esc(t)+'</p>';
function listRow(p,action='at'){
 const k=p.kind;
 let text=type(p);
 if(k==='peak')text=tr('Top ≈','Cima ≈')+S.depthVal(p.top,S.feet())+' · ↑ '+S.depthVal(p.rise,S.feet());
 if(k==='warn'||k==='fish')text=what(p);
 if(k==='mine')text=S.tagName(p.record.kind)+(p.record.soundM?' · '+S.depthVal(p.record.soundM,S.feet()):'');
 if(k==='coral')text=type(p);
 else if(p.approx)text=tr('Approximate area','Zona aproximada');
 if(k==='island'&&!p.approx)text=tr('Island reference','Referencia de isla');
 const warning=caution(p);
 return '<button class="tpRow '+k+'" data-tp="'+action+'-'+p.id+'"><i>'+ic(p.icon)+'</i><span><b>'+esc(title(p))+'</b><small>'+esc(text)+'</small>'+
 (warning&&k!=='warn'?'<small class="tpCaution">'+esc(warning)+'</small>':'')+'</span>'+(k!=='warn'&&k!=='fish'&&!p.approx?'<em>'+nm(dist(p))+'</em>':'')+ic('more')+'</button>';
}
function switches(items,active){return '<div class="tpChips">'+items.map(([id,n])=>'<button data-tp="'+id+'" aria-pressed="'+(id===active)+'">'+esc(n)+'</button>').join('')+'</div>';}
function rows(list,action='at'){
 const draw=term=>{
   const a=list.filter(p=>!term||normalize(title(p)).includes(term));const box=$('tpRows');
   if(box)box.innerHTML=a.map(p=>listRow(p,action)).join('')||desc(tr('No matching marks.','Sin marcas para mostrar.'));
 };
 const input=$('tpSearch');
 if(input)input.oninput=()=>draw(normalize(input.value.trim()));
 draw('');
}
const search=()=>'<input type="search" id="tpSearch" placeholder="'+tr('Find by name or number','Buscar por nombre o número')+'" aria-label="'+tr('Find a place','Buscar un lugar')+'">';
function islandSheet(choose){
 const list=islandList();
 const d=tr('Direct distances from Los Sueños to island references. Never steer to these points.','Distancias directas desde Los Sueños a referencias de islas. No navegue hacia estos puntos.');
 sheet(choose?tr('From Los Sueños','Desde Los Sueños'):tr('Islands & islets','Islas e islotes'),switches([['statute','50 mi · 80 km'],['nautical','50 '+tr('NM','mn')+' · 93 km']],radius===92.6?'nautical':'statute')+
   desc(d)+switches([['named',tr('Named','Con nombre')],['every',tr('All outlines','Todos los islotes')]],islandFilter==='every'?'every':'named')+
   search()+'<div id="tpRows"></div>');
 dialog.dataset.choose=choose?'1':'0';
 rows(list,choose?'to':'at');
}
function fishSheet(){
 let arr=fishing();
 const note=tab==='areas'?tr('Local reports describe areas. They do not verify a catch or the exact position of a rock.','Los reportes describen zonas. No confirman capturas ni la posición exacta de una piedra.'):
  tab==='rises'?tr('Tops within 200 m. Rises we flagged near traffic, hazards or reserves are excluded. Check current boundaries and closures.','Cimas hasta 200 m. Se omiten los bajos marcados cerca del tráfico, peligros o reservas. Revise límites y vedas vigentes.'):
  tab==='coral'?tr('Approximate coral areas. Review local rules. Never anchor on coral.','Zonas de coral aproximadas. Revise las reglas locales. No ancle en el coral.'):
  tab==='mine'?tr('Your marks on this device, within the selected radius.','Marcas de este dispositivo dentro del radio.'):
  tr('All modeled rises, including deep water and traffic zones. For inspection only.','Todo el relieve detectado, incluso aguas profundas y tráfico. Solo para inspección.');
 sheet(tr('Fishing from Los Sueños','Pesca desde Los Sueños'),switches([['areas',tr('Areas','Zonas')],['rises',tr('Rises','Bajos')],['coral','Coral'],['all',tr('All depths','Todo')],['mine',tr('Saved','Míos')]],tab)+
  desc(note)+'<div class="tpLine"><b>'+arr.length+' · '+mls()+'</b>'+button('reports','info',tr('Reports','Reportes'))+'</div>'+
  ((tab==='rises'||tab==='all')&&!sea.fine?desc(tr('Fine grid unavailable. Reopen online.','Falta la malla detallada. Abra con internet.')):'')+
  (arr.length>8?search():'')+'<div id="tpRows"></div>'+button('checks','alert',tr('Check closures','Consultar vedas'),'tpWide'));
 rows(arr);
}
function warnSheet(){
 const arr=warningList(),trip=filter!=='rocks'&&!regional;
 sheet(tr('Areas to review','Zonas a revisar'),switches([['tripwarn',tr('Trip','Viaje')],['region',mls()],['rocks',tr('Rocks','Piedras')]],filter==='rocks'?'rocks':regional?'region':'tripwarn')+
 desc(filter==='rocks'?tr('Approximate names and mapped features. Some may be exposed. Never rely on this list for clearance.','Nombres aproximados y formas del mapa. Algunas rocas quedan expuestas. La lista no garantiza el paso.'):
 tr('Selected hazards only. The shaded sectors are approximate. Verify with current charts and notices.','Peligros seleccionados. Las zonas son aproximadas. Confirme con cartas y avisos vigentes.'))+
 (trip&&dest.id!=='i10'?'<p class="tpCaution">'+tr('Partial regional coverage. Arrival and approach have not been checked.','Cobertura parcial. No se ha verificado el acceso ni la llegada.')+'</p>':'')+
 (arr.length>15?search():'')+'<div id="tpRows"></div>'+button('checks','wave',tr('Weather and notices','Mar y avisos'),'tpWide'));
 rows(arr);
}
function checks(){
 sheet(tr('Before departure','Antes de salir'),desc(tr('Confirm today’s conditions, traffic and restrictions again before leaving. These links require internet.','Vuelva a confirmar las condiciones, el tráfico y las restricciones antes de salir. Los enlaces requieren internet.'))+
 '<div class="tpLinks">'+['mopt','forecast','rules','parks','marina'].map(link).join('')+'</div>'+
 desc(tr('Use a current official chart for the gulf and detailed approaches. Confirm exit and landing with local operators. GPS does not detect rocks.','Use carta oficial vigente del golfo y planos de acceso. Confirme salida y desembarque con los operadores locales. El GPS no detecta rocas.'))+
 button('info','info',tr('Sources & limits','Fuentes y límites'),'tpWide'));
}
function reports(){
 sheet(tr('What has been reported','Lo que se ha reportado'),desc(tr('Fish move. Look for bait, current seams and changes in bottom shape with your sonar. Confirm fishing rules before stopping.','Los peces se mueven. Busque carnada, cambios de corriente y desniveles con su sonda. Revise las reglas de pesca antes de detenerse.'))+
 '<div class="tpStory"><b>El 26</b><p>'+tr('A named fishing reef in trip reports. No verified position available, so it has no pin.','Arrecife citado en reportes de pesca. No tiene posición verificada y queda sin marcador.')+'</p>'+link('reef')+'</div>'+
 '<div class="tpStory"><b>Isla Tortuga · Aquarius / Cañones / Bye Bye Reef</b><p>'+tr('Documented dive sites. Watch for divers. These names do not authorize fishing.','Sitios de buceo reportados. Atención a los buzos. Los nombres no autorizan la pesca.')+'</p>'+link('dive')+'</div>'+
 '<div class="tpLinks">'+['bay','leona','jaco','rules'].map(link).join('')+'</div>');
}
function references(){
 sheet(tr('Sources & limits','Fuentes y límites'),desc(tr('Trip review, no steering course. Regional coverage is incomplete. The rock list can miss submerged hazards. Colors and depth estimates do not account for the tide.','Vista para planificar, sin rumbo de navegación. Cobertura parcial. Pueden faltar rocas sumergidas. Los colores y profundidades no incluyen la marea.'))+
 desc(tr('GPS prompts use approximate areas, including a 1.25 km traffic buffer and 1 km around recorded features. No safe distance is implied. The app must be open.','Los avisos GPS usan zonas aproximadas, 1,25 km alrededor del tráfico y 1 km de las referencias registradas. No son márgenes seguros. Mantenga la app abierta.'))+
 desc(tr('Regional extract · December 2026. Shorelines and relief simplified for display. Coverage and names may differ from nautical charts.','Datos regionales · diciembre 2026. Costas y relieve simplificados. Cobertura y nombres pueden diferir de las cartas náuticas.'))+
 '<div class="tpLinks">'+['decree','nga','atlas','coast','geo','grid','mopt','forecast','rules','parks'].map(link).join('')+'</div>'+
 button('reports','fish',tr('Fishing reports','Reportes de pesca'),'tpWide'));
}
function gps(force=false){
 if(!page()||!boat)return;
 const p=A.fix,active=A.tracking,key=[active,p?.lat,p?.lon,p?.accuracy,p?.t,following,data!=null,document.documentElement.lang].join('/');
 if(!force&&key===lastGps)return;
 lastGps=key;boat.clearLayers();
 const t=$('tpGpsTip');t.hidden=!active;$('tpGps')?.setAttribute('aria-pressed',String(active));
 $('tpGps')?.setAttribute('aria-label',active&&following?tr('Stop GPS','Apagar GPS'):tr('Locate me','Mi ubicación'));
 t.dataset.hit='';t.classList.remove('tpDanger');
 if(active)$('tpFoot').dataset.tip='';
 if(!active)return;
 if(!p){t.textContent=tr('Waiting for a fresh GPS fix…','Buscando señal GPS…');return;}
 if(!within(p,92.6)){t.textContent=tr('GPS outside study area','GPS fuera de la zona');return;}
 L.circle(pos(p),{radius:Math.max(3,p.accuracy),color:'#6fc8ff',fillOpacity:.1,weight:1,interactive:false}).addTo(boat);
 L.marker(pos(p),{pane:'boatPosition',title:tr('My position','Mi ubicación'),bubblingMouseEvents:false,icon:L.divIcon({
   className:'tpBoatDot',iconSize:[32,32],iconAnchor:[16,16],
   html:'<i style="display:block;width:21px;height:21px;box-sizing:border-box;border-radius:50%;margin:5.5px;background:#1d93ff;border:3px solid white;box-shadow:0 1px 7px #00192a"></i>'
 })}).on('click',()=>doAction('here')).addTo(boat);
 const around=hazards.find(h=>h.id==='ships'?laneDistance(p)<1.25:dist(p,h)<h.r);
 const close=[...refs,...rocks,...islands,...mine().filter(f=>['small','big','rock','reef','coral','marl'].includes(f.record.kind))].find(f=>f.poly?.length>=3?edge(p,f.poly)<1:dist(p,f)<1);
 const target=around||close;
 const alertName=target?.id==='ships'?tr('Ship traffic','Tráfico de buques'):target?.id==='bay'?'Roca Havannah · '+tr('area','zona'):target?.id==='tort'?tr('Tortuga shoals','Bajos de Tortuga'):target&&title(target);
 t.dataset.hit=target?.id||'';
 t.classList.toggle('tpDanger',!!target||!!caution(p));
 t.textContent=target?'⚠ '+alertName+' ›':caution(p)||('GPS ±'+Math.round(p.accuracy)+' m · '+tr('Partial coverage','Cobertura parcial'));
 const gd=sea.at(p.lat,p.lon)?.d;
 if(following&&!focus&&gd)t.innerHTML+='<b data-tp="here">'+tr('Map depth ≈','Fondo en mapa ≈')+S.depthVal(gd,S.feet())+' · '+tr('Details','Detalle')+' ›</b>';
 if(following&&!focus)centerOn(p,Math.max(map.getZoom(),12));
}
function doAction(a){
 if(!a)return;
 const choose=dialog.dataset.choose==='1';
 if(a==='hide')return hide();
 if(a==='info')return references();
 if(a==='reports')return reports();
 if(a==='checks')return checks();
 if(a==='dest'||a==='island-list'){if(a==='island-list')change('island');return islandSheet(a==='dest');}
 if(a==='radius')return islandSheet(false);
 if(a==='every'||a==='named'){islandFilter=a;if(mode==='island')render();return islandSheet(choose);}
 if(a==='statute'||a==='nautical'){
   radius=a==='nautical'?92.6:80.4672;A.LS.set('ff.tripMiles',radius);
   if(!inRadius(dest))dest=islands.find(p=>p.id==='i10')||mainDest;
   focus=null;render();fit();return islandSheet(choose);
 }
 if(a==='use'||a.startsWith('to-')){dest=a==='use'?focus:islands.find(p=>p.id===a.slice(3))||dest;return change('trip');}
 if(a.startsWith('at-'))return select(currentSet().find(p=>p.id===a.slice(3)));
 if(a==='notices'){if(mode!=='trip'&&mode!=='warn')change('warn');filter='named';regional=false;if(mode==='warn')render();return warnSheet();}
 if(['tripwarn','region','rocks'].includes(a)){
   const open=!dialog.hidden;
   mode='warn';filter=a==='rocks'?'rocks':'named';regional=a!=='tripwarn';focus=null;render();fit();
   if(open||a==='rocks')warnSheet();return;
 }
 if(['areas','coral','rises','all','mine'].includes(a)){
   mode='fish';tab=a;regional=a!=='areas';focus=null;render();fit();return fishSheet();
 }
 if(a==='list')return mode==='island'?islandSheet(false):mode==='fish'?fishSheet():warnSheet();
 if(['trip','warn','fish','island'].includes(a))return change(a);
 if(a==='bed'){
   if(focus&&['peak','pick','mine'].includes(focus.kind))return showMap(focus);
   const c=map.getCenter();
   showMap(null);
   if(!(A.following&&A.fix)&&sea.at(c.lat,c.lng))A.map.setView(c,Math.max(10,map.getZoom()),{animate:false});
   return;
 }
 if(a==='inspect')return showMap(focus);
 if(a==='save'&&focus)return A.spot({lat:focus.lat,lon:focus.lon,n:focus.kind==='peak'?title(focus):'',kind:focus.kind==='peak'?'peak':'spot',depth:sea.at(focus.lat,focus.lon)?.d});
 if(a==='edit'&&focus?.record)return A.spot(focus.record);
 if(a==='dive'&&focus)return KWDive.open(focus.lat,focus.lon);
 if(a==='clear'||a==='fit')return clearFocus();
 if(a==='plus'||a==='minus'){following=false;return a==='plus'?map.zoomIn():map.zoomOut();}
 if(a==='gps'){
  if(!A.tracking){following=true;focus=null;$('b-gps').click();render();}
  else if(following){following=false;A.stop();}
  else{focus=null;following=true;render();}
  gps(true);
 }
 if(a==='gps-tip'||a==='here'){
   if(!A.fix||!within(A.fix,92.6))return;
   const id=a==='gps-tip'&&$('tpGpsTip').dataset.hit;
   const found=id&&currentSet().find(p=>p.id===id);
   if(found)return select(found);
   return select({id:'pick',n:tr('Boat at selection','Bote al seleccionar'),kind:'pick',icon:'gps',...A.fix});
 }
}
function handle(e){
 const b=e.target.closest('[data-tp]');
 if(b){e.stopPropagation();doAction(b.dataset.tp);}
 else if(e.target===dialog)hide();
}
el.addEventListener('click',handle);dialog.addEventListener('click',handle);
$('tpGpsTip').dataset.tp='gps-tip';
back.onclick=()=>{focus=null;start();};
function localize(){
 back.innerHTML=ic('trip')+'<span>'+tr('Trips','Viajes')+'</span>';
 back.setAttribute('aria-label',tr('Trip overview','Resumen del viaje'));
 if(page()){hide();render();}
}
localize();
new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.hidden)hide();});
document.addEventListener('click',e=>{
 if(e.target.closest('#kwBar [data-g=fishing], #kwSub [data-v=map], [data-go=map]')){
   requestAnimationFrame(()=>{focus=null;mode='trip';regional=false;filter='named';start();});
 }
},true);
let showing=v.classList.contains('show');
new MutationObserver(()=>{
 const now=v.classList.contains('show');
 if(now===showing)return;
 showing=now;hide();
 if(now&&visible)requestAnimationFrame(start);
 if(!now){visible=false;v.classList.remove('tpOn');el.hidden=true;}
}).observe(v,{attributes:true,attributeFilter:['class']});
new MutationObserver(()=>{
 if(!$('dlg').classList.contains('show')&&page()){
   if(focus?.record)focus=mine().find(p=>p.record.id===focus.record.id)||null;
   render();
 }
}).observe($('dlg'),{attributes:true,attributeFilter:['class']});
setInterval(()=>{if(!document.hidden&&page())gps();},1200);
window.KWTrips={start,caution,active:()=>page(),from3D:p=>{if(page())showMap({...p,kind:'peak',id:'p'+p.no});else S.openPeak(p);}};
if(showing&&!new URL(location.href).searchParams.has('bajo'))start();
sea.load().then(()=>{if(page())render();}).catch(()=>{});
})();
