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
 ais:['VesselFinder · AIS','https://www.vesselfinder.com/'],
 tambor:['Fish Costa Rica · Tambor / Pochote','https://fishcostarica.com/tambor-pochote-bay-fishing-calm-waters-and-family-adventure/'],
 qp:['Legacy · Quepos','https://www.legacyfishingcostarica.com/blog/roosterfish-inshore-fishing-quepos'],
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
 ['tambor','Tambor',9.72,-85.01,'tambor','Rocky points and reef areas · check local restrictions','Puntas rocosas y arrecifes · revise las restricciones'],
 ['pochote','Pochote',9.75,-84.99,'tambor','Estuary and sandbars · check local restrictions','Estero y bancos de arena · revise las restricciones'],
 ['quepos-f','Quepos',9.42,-84.18,'qp','Roosterfish reports around points and river mouths','Reportes de pez gallo en puntas y desembocaduras'],
 ['herradura-in','Bahía Herradura',9.6465,-84.6765,'bay','Bay edges · rocky bottom reported. Havannah hazard area.','Bordes rocosos reportados. Zona de peligro por Roca Havannah.'],
 ['tortuga-f','Isla Tortuga',9.7638,-84.8870,'dive','Reef area · watch for divers and check rules','Zona de arrecife · atención a buzos y restricciones'],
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
el.innerHTML='<div id="tpMap"></div><div id="tpTop"><div id="tpHead"></div><div id="tpTabs"></div></div><div id="tpFloat"></div><button id="tpGpsTip" hidden></button><div id="tpFoot"></div><div id="lmRadio" hidden></div><div id="tpCredit"></div>';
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
function summits(){return S.peaks.filter(inRadius).map(p=>({...p,id:'p'+p.no,icon:'mount',kind:'peak'}));}
function mine(){return A.LS.get('ff.spots.v1',[]).filter(inRadius).map((p,i)=>({...p,record:p,id:'m'+i,kind:'mine',icon:'star'}));}
// Heights compare the summit with its local median. The comparison radius
// is NOT the width. For a span require two observed half-relief crossings.
const spans=new Map(), shortVal=x=>S.depthVal(x,S.feet());
function shape(p){
 if(!sea.fine||!p?.no)return null;
 if(spans.has(p.no))return spans.get(p.no);
 const dx=111320*Math.cos(p.lat*Math.PI/180),dy=111200;
 const at=(x,y=0)=>sea.at(p.lat+y/dy,p.lon+x/dx);
 const lim=p.top+p.rise/2;
 function side(u,v){
  let prev=at(0);
  if(!prev?.d||prev.known<.95||prev.d>=lim)return;
  for(let i=15;i<=p.radius*1.7;i+=15){
   const q=at(i*u,i*v);
   if(!q?.d||q.known<.95)return;
   if(q.d>=lim)return i-15+15*(lim-prev.d)/(q.d-prev.d);
   prev=q;
  }
 }
 const left=side(-1,0),right=side(1,0);
 const span=left+right;
 const width=Number.isFinite(span)&&span>=120?Math.round(span/50)*50:null;
 const range=Math.min(2300,Math.max(p.radius,Math.ceil(Math.max(left||0,right||0)*1.35/60)*60));
 const samples=[];
 for(let i=-24;i<=24;i++){
  const q=at(i*range/24);
  samples.push(q?.d&&q.known>=.95?q.d:null);
 }
 const ring=[];
 for(let i=0;i<36;i++){
   const a=i*Math.PI/18,u=Math.cos(a),v=Math.sin(a),d=side(u,v);
   if(!d){ring.length=0;break;}
   ring.push([p.lat+d*v/dy,p.lon+d*u/dx]);
 }
 const obj={left,right,width,lim,range,samples,ring};spans.set(p.no,obj);return obj;
}
function widthLabel(p){
 const w=shape(p)?.width;
 return w?'≈'+(S.feet()?Math.round(w/.3048/50)*50+' ft':w+' m'):'—';
}
function graph(p){
 const s=shape(p);
 if(!s)return '';
 const a=s.samples,b=a.filter(d=>d!=null);if(b.length<7)return '';
 const mn=Math.min(...b,p.top),mx=Math.max(...b,p.rim),xx=i=>5+i*302/48,yy=d=>8+39*(d-mn)/Math.max(mx-mn,1);
 let path='',area='',start;
 for(let i=0;i<a.length;i++){
  if(a[i]==null)continue;
  const x=xx(i),y=yy(a[i]).toFixed(1),first=a[i-1]==null;
  if(first)start=x;
  path+=(first?'M':'L')+x.toFixed(1)+' '+y+' ';
  area+=(first?'M':'L')+x.toFixed(1)+' '+y+' ';
  if(a[i+1]==null)area+='L'+x.toFixed(1)+' 54H'+start.toFixed(1)+'Z';
 }
 const l=156-151*s.left/s.range,r=156+151*s.right/s.range,h=yy(s.lim).toFixed(1);
 return '<svg class="rvGraph" role="img" aria-label="'+tr('West to east depth profile, enlarged vertically','Perfil oeste a este, altura ampliada')+'" viewBox="0 0 312 55" preserveAspectRatio="none">'+
 '<path d="M5 12H307 M5 31H307 M5 50H307" stroke="#b0dfec33" stroke-dasharray="3 4"/>'+
 '<path d="'+area+'" fill="#3b898f" opacity=".4"/><path d="'+path+'" fill="none" stroke="#9be2db" stroke-linejoin="round" stroke-width="2"/>'+
 (s.width?'<path d="M'+l+' '+h+'H'+r+' M'+l+' '+(h-4)+'v8 M'+r+' '+(h-4)+'v8" stroke="#ffd388" fill="none" stroke-width="2"/>':'')+
 '<circle cx="156" cy="'+yy(a[24])+'" r="4.3" fill="#ffd388" stroke="#09212b" stroke-width="1.6"/></svg>';
}
function metrics(p){
 const metric=(name,value)=>'<div><small>'+name+'</small><b>'+value+'</b></div>';
 return '<div class="rvMetrics">'+metric(tr('Depth over top','Hasta la cima'),'≈'+shortVal(p.top))+metric(tr('Height','Altura'),'↑ '+shortVal(p.rise))+metric(tr('Width W–E','Ancho O–E'),widthLabel(p))+'</div>';
}
function profile(p,brief=false){
 const sh=shape(p);if(!sh)return '';
 return '<div class="rvSection">'+(brief?'':metrics(p))+'<div class="rvGraphBox">'+graph(p)+'</div><div class="rvCaption"><span>'+tr('Bottom ≈','Fondo ≈')+shortVal(p.rim)+'</span><span>'+tr('Profile','Perfil')+' · '+shortVal(2*sh.range)+'</span></div></div>';
}
function geomNote(p){
 return shape(p)?.width?
 tr('Estimated W–E span at half height. Rock and fish unconfirmed.','Ancho O–E estimado a media altura. Roca y peces sin confirmar.'):
 tr('Width unresolved. Check the bottom with sonar.','Sin ancho fiable. Confirme el fondo con la sonda.');
}
// A single locally rendered hillshade and contour canvas over the visible area.
// Work is bounded by viewport size. No imagery requests while panning.
let reliefTile,reliefStamp='';
function terrain(){
 if(!sea.ok||!page()||!map)return;
 const z=map.getZoom(),sz=map.getSize();
 if(z<9||!sz.x||!sz.y){if(reliefTile)reliefTile.style.display='none';reliefStamp='';return;}
 const tl=map.containerPointToLatLng([0,0]),br=map.containerPointToLatLng(sz);
 const stamp=[tl.lat,tl.lng,z,sz.x,sz.y,sea.fine].join('|');
 if(stamp===reliefStamp)return;
 reliefStamp=stamp;
 if(!reliefTile){
  const pane=map.createPane('rvContours');pane.style.cssText='pointer-events:none;z-index:365';
  reliefTile=L.DomUtil.create('canvas','rvContours leaflet-zoom-hide',pane);
 }
 const cx=reliefTile,ratio=Math.min(1.65,devicePixelRatio||1,Math.sqrt(1400000/(sz.x*sz.y)));
 cx.width=Math.ceil(sz.x*ratio);cx.height=Math.ceil(sz.y*ratio);
 cx.style.cssText='position:absolute;width:'+sz.x+'px;height:'+sz.y+'px;';
 L.DomUtil.setPosition(cx,map.containerPointToLayerPoint([0,0]));
 const c=cx.getContext('2d'),step=Math.max(3,Math.ceil(Math.sqrt(sz.x*sz.y/34000)));
 c.scale(ratio,ratio);
 const w=Math.ceil(sz.x/step)+2,h=Math.ceil(sz.y/step)+2;
 const a=new Float32Array(w*h),mx=map.project(tl,z);
 const yRows=Array.from({length:h},(_,j)=>map.unproject(mx.add([0,j*step]),z).lat);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const q=sea.at(yRows[j],tl.lng+(br.lng-tl.lng)*i*step/sz.x);
  if(q?.d&&q.shore>18)a[j*w+i]=q.d;
 }
 const shaded=document.createElement('canvas');shaded.width=w;shaded.height=h;
 const k=shaded.getContext('2d'),im=k.createImageData(w,h),px=im.data;
 const levels=z<10.8?[20,50,100,200,500,1000,2000,3000]:z<12.4?[10,20,30,40,50,60,75,100,125,150,200,250,300,400,500,750,1000,1500,2000,2500,3000]:null;
 const paths=[new Path2D(),new Path2D()];
 const dense=z>=12.4,base=z>=14?2:5,scale=step*156543*Math.cos(tl.lat*Math.PI/180)/Math.pow(2,z);
 function isoline(x,y,A,B,C,D,d,major){
   const p=paths[major?1:0];let first=true;
   function cross(x,y){if(first)p.moveTo(x,y);else p.lineTo(x,y);first=!first;}
   if((A<d)!==(B<d))cross(x+(d-A)/(B-A)*step,y);
   if((B<d)!==(C<d))cross(x+step,y+(d-B)/(C-B)*step);
   if((C<d)!==(D<d))cross(x+(d-D)/(C-D)*step,y+step);
   if((D<d)!==(A<d))cross(x,y+(d-A)/(D-A)*step);
 }
 for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
  const n=j*w+i,A=a[n],B=a[n+1],C=a[n+w+1],D=a[n+w];if(!(A&&B&&C&&D))continue;
  const m=4*n,l=((B-(a[n-1]||A))*.86+(D-(a[n-w]||A))*.58)/scale;
  const u=Math.min(1,Math.abs(l)*4.1);
  px[m]=l<0?157:1;px[m+1]=l<0?229:17;px[m+2]=l<0?217:34;px[m+3]=u*(l<0?107:150);
  const lo=Math.min(A,B,C,D),hi=Math.max(A,B,C,D);
  if(lo===hi)continue;
  if(levels){for(const d of levels)if(d>lo&&d<=hi)isoline(i*step,j*step,A,B,C,D,d,d%50===0);}
  else {
   const gap=base*(lo<150?1:lo<500?2:lo<1200?5:10);
   if(hi-lo>gap*2)continue;
   for(let d=(Math.floor(lo/gap)+1)*gap;d<=hi;d+=gap)isoline(i*step,j*step,A,B,C,D,d,d%(gap*5)===0);
  }
 }
 k.putImageData(im,0,0);c.drawImage(shaded,-step/2,-step/2,w*step,h*step);
 paths.forEach((p,i)=>{c.lineWidth=i?1.14:.75;c.strokeStyle=i?'rgba(183,230,224,.38)':'rgba(165,218,215,.24)';c.stroke(p);});
}
let terrainFrame;
function queueTerrain(){
 cancelAnimationFrame(terrainFrame);
 terrainFrame=requestAnimationFrame(terrain);
}

// A regional review area is never drawn as a course. A recorded track, if
// supplied, stays in memory on this device. Bounds and estimates use it only
// for its matching trip.
let cruise=Number(A.LS.get('ff.cruiseKn',20)),recording=null,customNm=0;
if(!Number.isFinite(cruise)||cruise<3||cruise>50)cruise=20;
const boxes=new Map();
function trackGap(p){
 if(!recording)return Infinity;
 if(boxes.has(p.id))return boxes.get(p.id);
 let best=Infinity;
 for(const r of recording.edges){
  const px=(p.lon-r.x)*109.6,py=(p.lat-r.y)*111.2;
  const f=Math.max(0,Math.min(1,(px*r.u+py*r.v)/r.mag));
  const a=px-f*r.u,b=py-f*r.v;
  best=Math.min(best,a*a+b*b);
 }
 const d=Math.sqrt(best);if(p.id&&p.kind!=='mine')boxes.set(p.id,d);
 return d;
}
function resetTrip(){
 recording=null;customNm=0;boxes.clear();
}
const groundDistance=()=>dist(dest)/1.852;
const travelDistance=()=>recording?.nm||customNm||groundDistance();
const sailingTime=(kn=cruise,mi=travelDistance())=>{
 const min=Math.max(1,Math.round(60*mi/kn));
 return (min>=60?Math.floor(min/60)+' h ':'')+(min%60||min<60?min%60+' min':'');
};
const coverage=()=>recording?tr('Within 7 km of your track.','A menos de 7 km de la traza.'):tr('Review area within 7 km of the direct crossing.','Área de revisión hasta 7 km del cruce directo.');
const isNear=f=>nearTrip(f,7);
const tripRises=()=>summits().filter(isNear).sort((a,b)=>dist(a)-dist(b));
const tripRocks=()=>[...rocks,...refs].filter(inRadius).filter(isNear);
const namedTrip=()=>esc(home.n)+' → '+esc(islandName(dest));
const timeNote=()=>recording?tr('Recorded track','Recorrido grabado'):customNm?tr('Entered distance','Distancia indicada'):tr('Direct','Directa');
function planner(){
 const tort=dest.id==='i10',list=warnings();
 const main='<button data-tp="see-trip" class="rvChoice">'+ic('trip')+'<span><small>'+timeNote()+' · '+nm(travelDistance()*1.852)+'</small><b>'+namedTrip()+'</b></span>'+ic('more')+'</button>';
 sheet(tr('Plan a trip','Planear viaje'),main+
 '<div class="rvOptions">'+(tort?'':button('to-i10','island','Isla Tortuga'))+button('dest','island',tr('Change island','Cambiar isla'))+'</div>'+
 '<div class="rvCalculator"><div><span><small>'+tr('One way','Solo ida')+'</small><b id="rvDuration">≈ '+sailingTime()+'</b></span><span><small>'+tr('Average speed','Velocidad media')+'</small><b id="rvKn">'+cruise+' kn</b></span></div>'+
 '<input type="range" id="rvSpeed" min="3" max="50" step="1" value="'+cruise+'" aria-label="'+tr('Average speed in knots','Velocidad media en nudos')+'">'+
 '<div class="rvTicks">'+[10,15,20,25,30].map(n=>button('speed-'+n,'',n+' kn')).join('')+'</div></div>'+
 '<p class="rvFine">'+(recording?tr('Based on your recorded track. Check today’s conditions.','Según su recorrido grabado. Revise las condiciones de hoy.'):tr('Time = distance ÷ average speed. The direct distance can cross land. Allow for detours, weather and slow zones.','Tiempo según distancia y velocidad. La línea recta puede cruzar tierra. Considere desvíos, oleaje y zonas lentas.'))+'</p>'+
 '<details class="rvCustom" '+(recording||customNm?'open':'')+'><summary>'+tr('Use your Garmin distance or GPX track','Usar distancia del Garmin o recorrido GPX')+'</summary>'+
 (recording?button('reset-track','close',tr('Remove recorded track','Quitar recorrido')):'<label for="rvLength">'+tr('Planned nautical miles','Millas náuticas previstas')+'</label><div><input id="rvLength" type="number" inputmode="decimal" min=".1" max="500" step=".1" placeholder="'+groundDistance().toFixed(1)+'" value="'+(customNm||'')+'">'+button('set-length','',tr('Apply','Aplicar'))+'</div><label class="rvFile">'+tr('Open GPX track on this phone','Abrir recorrido GPX en este teléfono')+'<input id="rvFile" type="file" accept=".gpx,application/gpx+xml,application/xml,text/xml"></label>')+
 '<p class="rvFine">'+tr('One continuous recorded leg between the two areas, up to 3 MB. Stays on this device.','Un solo tramo grabado entre ambas zonas, hasta 3 MB. Se queda en el dispositivo.')+'</p><div id="rvError" role="alert"></div></details>'+
 '<div class="rvOptions rvCounts">'+button('structures','mount',tripRises().length+tr(' rises',' bajos'))+button('route-rocks','rock',tripRocks().length+tr(' features',' marcas'))+button('notices','alert',list.length+tr(' alerts',' avisos'))+'</div>'+
 '<div class="rvOptions">'+button('lm-guide','list',tr('On this trip','En el viaje'))+button('lm-start','gps',tr('Follow trip','Seguir viaje'),'rvPrimary')+'</div>');
 const input=$('rvSpeed');
 input.oninput=()=>{
   cruise=+input.value;$('rvKn').textContent=cruise+' kn';$('rvDuration').textContent='≈ '+sailingTime();
   $('tpTime').textContent=etaLine();
 };
 input.onchange=()=>A.LS.set('ff.cruiseKn',cruise);
 if($('rvFile'))$('rvFile').onchange=e=>loadRecording(e.currentTarget.files[0],e.currentTarget);
}
function etaLine(){
 return (customNm||recording?'':tr('Direct · ','Directa · '))+nm(travelDistance()*1.852)+'  ·  ≈'+sailingTime()+'  ·  '+cruise+' kn';
}
async function loadRecording(file,input){
 if(!file)return;
 try{
  if(file.size>3145728)throw Error();
  const raw=await file.text();if(!input.isConnected)return;
  if(/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error();
  const doc=new DOMParser().parseFromString(raw,'application/xml'),parts=doc.getElementsByTagNameNS('*','trkseg');
  if(doc.querySelector('parsererror')||parts.length!==1)throw Error();
  const pts=Array.from(parts[0].getElementsByTagNameNS('*','trkpt'),e=>({lat:Number(e.getAttribute('lat')),lon:Number(e.getAttribute('lon'))}));
  if(pts.length<2||pts.length>15000||pts.some(p=>!within(p,94)))throw Error();
  if(dist(pts[0],dest)<dist(pts[0]))pts.reverse();
  if(dist(pts[0])>3||dist(pts[pts.length-1],dest)>4)throw Error();
  let length=0,ships=false;const edges=[];
  for(let i=1;i<pts.length;i++){
   const p=pts[i-1],q=pts[i],d=dist(p,q);
   if(d>1.5)throw Error();if(!d)continue;
   length+=d;const u=(q.lon-p.lon)*109.6,v=(q.lat-p.lat)*111.2;
   edges.push({x:p.lon,y:p.lat,u,v,mag:u*u+v*v});
   if(!ships)ships=laneDistance(p)<1.3||laneDistance(q)<1.3;
  }
  if(length<.2||length>400)throw Error();
  resetTrip();recording={points:pts,nm:length/1.852,ships,edges};change('trip');
 }catch(e){
  if(input.isConnected){input.value='';$('rvError').textContent=tr('Check the file, the endpoints and GPS gaps. No new track was loaded.','Revise el archivo, los extremos y los saltos de GPS. No se cargó un recorrido.');}
 }
}
let section='rises',allRange=false;
function sectionRows(){
 let list=section==='rises'?summits():section==='rocks'?[...refs,...rocks]:section==='corals'?coral:mine();
 return list.filter(inRadius).filter(p=>allRange||isNear(p)).sort((a,b)=>recording&&!allRange?trackGap(a)-trackGap(b):dist(a)-dist(b));
}
function structureSheet(){
 const rowsList=sectionRows();
 const types=[['rises',tr('Rises','Bajos')],['rocks',tr('Rocks','Piedras')],['corals','Coral'],['saved',tr('Mine','Míos')]];
 const label=section==='rises'?tr('Estimated seabed relief. Rock composition is unknown.','Relieve estimado. Se desconoce el tipo de fondo.'):section==='rocks'?tr('Includes exposed rocks, reefs and shoals. Depth is unverified.','Incluye rocas expuestas, arrecifes y bancos. Profundidad sin verificar.'):section==='corals'?tr('Reported areas. Keep anchors off coral.','Zonas reportadas. No ancle en coral.'):tr('Waypoints saved on this device.','Marcas guardadas en este dispositivo.');
 sheet(tr('Explore the bottom','Explorar el fondo'),
 switches([['scope-trip',islandName(dest).slice(0,21)],['scope-reg',mls()]],allRange?'scope-reg':'scope-trip')+
 switches(types.map(([k,n])=>['show-'+k,n]),'show-'+section)+
 '<p class="rvFine">'+(allRange?tr('From Los Sueños. ','Desde Los Sueños. '):coverage()+' ')+label+'</p>'+
 (section==='rises'&&!sea.fine?desc(!sea.ok&&!gridFailed?tr('Loading profiles…','Cargando perfiles…'):tr('Detailed grid unavailable. Reopen online.','Falta la malla detallada. Abra con internet.')):'')+
 '<div class="rvCount"><strong>'+rowsList.length+' · '+types.find(t=>t[0]===section)[1]+'</strong>'+button('map-bottom','trip',tr('Map','Mapa'))+'</div>'+
 (rowsList.length>8?search():'')+'<div id="tpRows"></div>');
 const draw=q=>{
  const filtered=rowsList.filter(p=>!q||normalize(title(p)+' '+(p.no||'')).includes(q));
  $('tpRows').innerHTML=filtered.map((p,i)=>{
   const warn=caution(p);
   const where=recording&&!allRange?tr('Track gap ','A la traza ')+km(trackGap(p)):tr('Marina · ','Marina · ')+nm(dist(p));
   const sub=p.kind==='peak'?tr('Top ≈','Cima ≈')+shortVal(p.top)+'  ·  ↑ '+shortVal(p.rise)+'  ·  '+tr('W–E ','O–E ')+widthLabel(p):
     p.kind==='rock'?tr('Feature ','Marca ')+(i+1)+' '+(p.approx?tr('· Approx.','· Aprox.'):''):p.kind==='mine'?S.tagName(p.record.kind):type(p);
   return '<button class="rvRow" data-tp="at-'+p.id+'"><span><b>'+esc(title(p))+'</b><small>'+where+'</small></span><em>'+esc(sub)+'</em>'+
   (warn?'<span class="rvFlag">'+ic('alert')+esc(warn)+'</span>':'')+'</button>';
  }).join('')||desc(tr('No matching records here. This does not mean clear water.','Sin registros aquí. Pueden existir peligros.'));
 };
 if($('tpSearch'))$('tpSearch').oninput=e=>draw(normalize(e.target.value.trim()));
 draw('');
}
function rvAction(a){
 if(a==='trip'||a==='plan'){if(mode!=='trip'||focus||regional)change('trip');planner();}
 else if(a==='see-trip')change('trip');
 else if(a==='set-length'){
   const f=$('rvLength');
   if(f.value&&(!f.checkValidity()||+f.value<.1||+f.value>500)||f.validity.badInput){$('rvError').textContent=tr('Enter 0.1 to 500 NM.','Ingrese entre 0,1 y 500 mn.');return true;}
   customNm=+f.value||0;head();planner();
 }
 else if(a==='reset-track'){resetTrip();change('trip');planner();}
 else if(a.startsWith('speed-')){const f=$('rvSpeed');f.value=a.slice(6);f.oninput();f.onchange();}
 else if(a==='structures'||a==='route-rocks'){section=a==='structures'?'rises':'rocks';allRange=regional;structureSheet();}
 else if(a==='scope-trip'||a==='scope-reg'){allRange=a==='scope-reg';structureSheet();}
 else if(a.startsWith('show-')){section=a.slice(5);structureSheet();}
 else if(a==='map-bottom'){
  hide();mode='trip';regional=allRange;focus=null;following=false;
  if(section==='corals'||section==='saved'){mode='fish';tab=section==='saved'?'mine':'coral';}
  render();fit();
 }
 else if(a==='wide'){hide();mode='trip';regional=!regional;focus=null;render();fit();}
 else if(a==='trip-dive'){
   const p=tripRises().sort((a,b)=>b.rise-a.rise)[0];
   if(!p||!sea.fine||!KWDive.ok()){section='rises';allRange=false;structureSheet();}
   else{hide();KWDive.open(p.lat,p.lon);}
 }
 else return false;
 return true;
}


// Interactive depth labels stay out of each other's way without moving the
// position they refer to. Where a label won't fit, the original dot stays.
function structures(on,used,z){
 const w=map.getSize().x,h=map.getSize().y;
 const pad=$('tpTop').offsetHeight+23,low=h-$('tpFoot').offsetHeight-28;
 const compact=wideScreen(),region=regional||z<9.6;
 const busy=used.map(q=>[q.x-22,q.y-21,q.x+22,q.y+24]);
 const safe=(x,y,width,height)=>{
  if(x<6||x+width>w-6||y<pad||y+height>low)return false;
  if(compact&&x+width>w-300||!compact&&x+width>w-69&&y<365)return false;
  if(!compact&&A.tracking&&x<w-70&&y<pad+60)return false;
  return !busy.some(b=>x<b[2]+4&&x+width>b[0]-4&&y<b[3]+4&&y+height>b[1]-4);
 };
 function callout(p,name,content,cls,candidates,width,height,fn){
  const q=map.latLngToContainerPoint(pos(p));
  for(const [u,v] of candidates){
   const x=Math.round(q.x+u),y=Math.round(q.y+v);
   if(!safe(x,y,width,height))continue;
   const launch=[Math.min(x+width,Math.max(x,q.x)),Math.min(y+height,Math.max(y,q.y))];
   const anchor=map.containerPointToLatLng(launch);
   L.polyline([pos(p),anchor],{interactive:false,color:cls.includes('rock')?'#ffa180':'#ffdf99',opacity:.94,weight:1.3}).addTo(highlight);
   const icon=L.divIcon({className:'rvPin '+cls,html:content,iconSize:[width,height],iconAnchor:[-u,-v]});
   const marker=L.marker(pos(p),{title:name,alt:name,icon,zIndexOffset:420,bubblingMouseEvents:false,autoPanOnFocus:false});
   marker.on('click',fn).addTo(markers);marker.getElement()?.setAttribute('aria-label',name);
   busy.push([x,y,x+width,y+height]);
   return true;
  }
 }
 const addDot=(p,color,r,fn)=>{
   L.circleMarker(pos(p),{radius:r,color:'#061723',weight:1.5,fillColor:color,fillOpacity:1,bubblingMouseEvents:false}).on('click',fn).addTo(highlight);
 };
 const rises=summits().filter(on).filter(p=>!passage||isNear(p)).sort((a,b)=>Number(isNear(b))-Number(isNear(a))||b.lat-a.lat);
 const large=z>=12.25;
 const other=passage?[]:[...rocks,...refs].filter(on).filter(inRadius);
 const closeToDest=other.filter(p=>dist(p,dest)<3.4);
 for(const p of other){
  if(focus?.id===p.id)continue;
  addDot(p,p.approx?'#e58ca1':'#ff916f',large?4.8:region?2.8:3.9,()=>select(p));
 }
 if(!focus&&!region&&z<12.5&&closeToDest.length>1){
   const f=closeToDest.sort((a,b)=>b.lat-a.lat)[0];
   const zoom=()=>{following=false;map.fitBounds(L.latLngBounds(closeToDest.map(pos)),{...padding(),maxZoom:14});};
   callout(f,tr('Inspect rock outlines','Ver contornos de roca'),ic('rock')+'<b>'+closeToDest.length+' '+tr('marks','marcas')+'</b>','rock',[[0,-54],[-21,-62],[19,-41],[-24,77]],94,33,zoom);
 }
 const seen=[];
 for(const p of rises){
  if(focus?.id===p.id)continue;
  const cautionary=caution(p),anchor=map.latLngToContainerPoint(pos(p));
  const show=()=>live?liveChoose(p):select(p);
  if(large)drawShape(p,false);
  addDot(p,'#ffda82',region?4:5.3,show);
  if(focus&&!large||regional&&!large&&z<9.5||!regional&&!large&&!isNear(p))continue;
  const d=shortVal(p.top),rise=shortVal(p.rise),cuts=w<364;
  const width=cuts?74:84,height=cuts?37:42;
  const close=seen.some(c=>Math.abs(c.x-anchor.x)<35&&Math.abs(c.y-anchor.y)<28);
  const options=[[30,-height-7],[34,8],[35,-height*2-7],[35,height+10],[-width-27,-height-6],[-width-27,9],[-width-32,-height*2-6],[-width-32,height+10],[-width*.5,-height-26],[-width*.5,30]];
  if(!close&&p.lat<home.lat+.046)options.unshift([-width-28,7]);
  const label='<span>'+ic('mount')+'<b>↑ '+rise+'</b></span><small>'+tr('Top ','Cima ')+d+'</small>';
  if(callout(p,title(p)+' · '+d,label,cautionary?'traffic':'',options,width,height,show))seen.push(anchor);
 }
 if(focus?.kind==='peak')drawShape(focus,true);
 if(!focus&&!live)for(const f of mine().filter(on)){
  if(['big','rock','small','coral','marl','reef','shoal','wreck','peak','obstruction'].includes(f.record.kind))
    addDot(f,'#64f5d6',6,()=>select(f));
 }
}
function drawShape(p,selected){
 const sh=shape(p);
 if(!sh)return;
 if(sh.ring.length)L.polygon(sh.ring,{interactive:false,color:'#ffda84',fillColor:'#f8c273',opacity:.98,fillOpacity:selected?.20:.1,weight:selected?2:1.3}).addTo(highlight);
 if(selected&&sh.width){
  const unit=111320*Math.cos(p.lat*Math.PI/180);
  L.polyline([[p.lat,p.lon-sh.left/unit],[p.lat,p.lon+sh.right/unit]],{color:'#ffe7ae',weight:2.5,interactive:false}).addTo(highlight);
 }
}
function surveyFrame(){
 const pk=tripRises();
 return {home,dest,pk,rocks:[...rocks,...refs].filter(inRadius),lanes:node,recording:recording?.points};
}
function extent(p){
 if(!p.poly||p.poly.length<3)return '';
 const b=L.latLngBounds(p.poly),w=b.getNorthWest().distanceTo(b.getNorthEast()),l=b.getSouthWest().distanceTo(b.getNorthWest());
 return tr('Mapped bounds','Contorno en mapa')+' ≈ '+shortVal(w)+' × '+shortVal(l);
}

function nearTrip(p,buffer=5){
 if(recording)return trackGap(p)<=buffer;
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
 if(recording)return recording.ships;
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
  if(map){drawCoast();render();if(!focus&&page()&&!live)fit();}
 }catch(_){if(visible)$('tpCredit').prepend(tr('Coast detail unavailable · ','Sin detalle costero · '));}
 finally{loading=false;}
}

// The overview has its own uncluttered map. The complete bathymetry tools remain intact.
function create(){
 map=L.map('tpMap',{preferCanvas:true,attributionControl:false,zoomControl:false,minZoom:6.25,maxZoom:15,zoomSnap:.25,zoomDelta:1,maxBounds:[[8.4,-86.15],[10.85,-83.15]],maxBoundsViscosity:1});
 map.setView([9.71,-84.775],10,{animate:false});
 map.createPane('boatPosition').style.zIndex=655;
 const image=L.imageOverlay('golfo.webp?v=1',[[8.4,-86.15],[10.85,-83.15]],{interactive:false,pane:'tilePane'}).addTo(map);
 image.on('error',()=>{$('tpMap').classList.add('noBg');$('tpCredit').prepend(tr('Base unavailable · ','Sin fondo · '));});
 const group=()=>L.layerGroup().addTo(map);
 draw=group();highlight=group();markers=group();boat=group();
 map.on('moveend',paint);
 map.on('dragstart',()=>{following=false;});
 map.on('click',e=>{
  const p={lat:e.latlng.lat,lon:e.latlng.lng,kind:'pick',n:tr('Map point','Punto del mapa'),icon:'pin',id:'pick'};
  if(live)liveChoose(p);else select(p,false);
 });
 if(data)drawCoast();
 new ResizeObserver(()=>{if(page()&&el.clientWidth){map.invalidateSize({animate:false});if(live&&courseView)liveFrame();else if(!focus&&!following&&!live)fit();else paint();}}).observe(el);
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
   if(mode==='trip'){
    if(recording)for(const p of recording.points)bound.extend(pos(p));
    for(const p of tripRises())bound.extend(pos(p));
    if(!wideScreen()){
      opt.paddingBottomRight[0]=63;
      opt.paddingTopLeft[0]=45;
      if(map.getSize().y>655)opt.paddingTopLeft[1]+=27;
    }
   }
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
 if(map.getZoom()>=10.25&&(mode!=='trip'||map.getZoom()>11.8))for(const [a,b,d] of [[node[0],node[1],189],[node[3],node[2],9]]){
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
 queueTerrain();
 drawLane();if(live)return paintLive(on,z);
 if(recording&&mode==='trip'&&!regional)L.polyline(recording.points.map(pos),{color:'#dbc1ff',weight:2.7,dashArray:'4 7',opacity:.98,interactive:false}).addTo(highlight);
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
 if(hero&&!(following&&A.fix)&&crossing()&&on(hazard('ships'))&&map.getZoom()>12&&enough(hazard('ships'),47,45))
  marker(hazard('ships'),'ship',tr('Ship traffic','Buques'),'ships',()=>select(hazard('ships')),135);
 if(mode==='trip'||focus?.kind==='peak')structures(on,used,z);
 if(hero&&z>=11.65){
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
 if(z>=11.35||mode==='warn'||mode==='trip')for(const p of rocks)if(on(p)&&p.poly.length>2){
  L.polygon(p.poly,{weight:1.5,color:'#ff9978',fillColor:'#ff805e',fillOpacity:.56,bubblingMouseEvents:false}).on('click',()=>select(p)).addTo(highlight);
 }
 if(z>=12)for(const p of islands)if(on(p)&&p.poly){
  L.polygon(p.poly,{weight:1.3,color:'#e7e6ad',fillColor:'#3b694d',fillOpacity:.43,bubblingMouseEvents:false}).on('click',()=>select(p)).addTo(highlight);
 }
 if(focus){
  field(focus);
  if(focus.poly?.length>2)L.polygon(focus.poly,{color:'#ffda83',weight:2,fillOpacity:.13,interactive:false}).addTo(highlight);
  if(focus.kind==='peak'){
   L.circleMarker(pos(focus),{radius:6,weight:2.4,fillColor:'#ffd084',fillOpacity:1,color:'#fff9db',interactive:false}).addTo(highlight);
  }else if(focus.kind!=='warn'||focus.id==='ships')marker(focus,focus.icon||'pin','',focus.kind+' chosen',()=>{},300);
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
  let z=p.kind==='peak'?(p.radius>600?13.75:15):p.kind==='warn'?p.id==='ships'?10.75:p.r>5?11:12:p.kind==='fish'||p.approx?12:p.kind==='island'?12.75:14;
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
 S.enter();A.map.fire('fhunits');
 if(p?.kind==='peak')S.openPeak(p);
 else if(p?.kind==='mine')S.locate(p.record);
 else if(p&&sea.at(p.lat,p.lon))S.locate({lat:p.lat,lon:p.lon,n:title(p)});
}
function start(){
 if(!v.classList.contains('show'))return;
 S.dismiss(true);S.close();
 visible=true;el.hidden=false;v.classList.add('tpOn');
 if(!map)create();
 if(live){render();map.invalidateSize({animate:false});if(courseView)liveFrame();return;}
 render();map.invalidateSize({animate:false});if(!focus)fit();else paint();
 if(!data)load();gps(true);
}
function head(){
 if(live)return liveHead();
 $('tpHead').innerHTML='<button data-tp="plan" id="tpDest"><span>'+esc(home.n)+' <i>→</i> '+esc(islandName(dest))+' '+ic('drop')+'</span><small id="tpTime">'+etaLine()+'</small></button>'+
 '<button data-tp="gps" id="tpGps" aria-pressed="'+A.tracking+'">'+ic('gps')+'<span>GPS</span></button>';
 $('tpTabs').innerHTML=[['trip',tr('Trip','Viaje')],['warn',tr('Alerts','Alertas')],['fish',tr('Fishing','Pesca')],['island',tr('Islands','Islas')]].map(([k,t])=>'<button data-tp="'+k+'" aria-pressed="'+(k===mode)+'">'+ic(k==='warn'?'alert':k)+t+'</button>').join('');
 $('tpFloat').innerHTML=svgBtn('fit','fit',tr('Full overview','Ver todo el viaje'))+
 (mode==='trip'?'<button data-tp="wide" class="rvWide">'+ic('trip')+'<small>'+(regional?tr('Trip','Viaje'):mls())+'</small></button>':'')+
 '<button data-tp="bed" aria-label="'+tr('Depth map and 3D','Profundidad y 3D')+'">'+ic('stack')+'<small>'+tr('Depth','Fondo')+'</small></button>'+
 '<div>'+svgBtn('plus','plus',tr('Zoom in','Acercar'))+svgBtn('minus','minus',tr('Zoom out','Alejar'))+'</div>';
 $('tpCredit').innerHTML='<span class="lmNotice">'+tr('Reference only','Solo referencia')+'</span><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> · '+button('info','','GMRT · GeoNames ⓘ');
}
const phase=p=>p.id==='bay'?tr('Departure','Salida'):p.id==='ships'?tr('Crossing','Cruce'):p.id==='tort'?tr('Arrival','Llegada'):p.n.split(' · ')[0];
function footer(){
 if(live)return liveFoot();
 const card=$('tpFoot'),w=regional?hazards.filter(inRadius):warnings();card.classList.toggle('hasPeak',focus?.kind==='peak');
 card.dataset.tip=mode==='trip'&&!focus&&!A.tracking?(recording&&!regional?'GPX · '+tr('Recorded track','Recorrido grabado'):crossing()?tr('Pink · Ship lanes    /    ↑ Rise height','Rosado · Buques    /    ↑ Altura del bajo'):''):'';
 if(focus){card.innerHTML=details(focus);return;}
 let h='';
 if(mode==='trip'){
   const nr=regional?summits().length:tripRises().length,count=regional?[...refs,...rocks].filter(inRadius).length:tripRocks().length;
   const hdr=recording&&!regional?tr('Recorded track','Traza grabada'):regional?mls():tr('Trip area','Zona del viaje');
   const summary=hdr+' · '+nr+tr(' rises',' bajos')+' · '+count+tr(' marks',' marcas');
   h='<button class="tpLine" data-tp="structures"><b>'+ic('mount')+esc(summary)+'</b>'+ic('more')+'</button>'+
    '<div class="tpSteps rvTripKeys">'+button('route-rocks','rock',tr('Rocks','Piedras'))+button('notices','alert',tr('Alerts','Avisos')+' '+w.length)+
    (sea.fine&&KWDive.ok()&&tripRises().length&&!regional?button('trip-dive','cube',tr('3D view','Ver 3D'),'rvMain'):button('structures','mount',tr('Rises','Bajos'),'rvMain'))+'</div>';
 }else{
   const items=mode==='island'?islandList():mode==='warn'?warningList():fishing();
   const t=mode==='island'?tr('Islands & islets','Islas e islotes'):mode==='warn'?filter==='rocks'?tr('Rock & reef references','Rocas y arrecifes'):tr('Review areas','Zonas a revisar'):tab==='mine'?tr('Saved spots','Mis puntos'):tab==='coral'?tr('Coral areas','Zonas de coral'):tab==='areas'?tr('Fishing areas','Zonas de pesca'):tr('Seabed rises','Bajos del fondo');
   h='<button class="tpLine" data-tp="list"><b>'+ic('list')+t+' · '+items.length+'</b>'+ic('more')+'</button><div class="tpSteps">'+(
    mode==='island'?button('radius','fit',mls())+button('list','list',tr('Find','Buscar'))+button('fit','island',tr('See all','Ver todo')):
    mode==='warn'?button('tripwarn','alert',tr('Trip','Viaje'))+button('region','fit',mls())+button('rocks','rock',tr('Rocks','Piedras')):
    button('areas','fish',tr('Areas','Zonas'))+button('rises','mount',tr('Rises','Bajos'))+button('coral','reef','Coral')+button('mine','star',tr('Saved','Míos')) )+'</div>';
 }
 card.innerHTML=h+'<div class="tpBase">'+(mode==='trip'&&!regional?button('lm-guide','trip',tr('On this trip','En el viaje')):'<span>'+tr('Use official charts','Use carta oficial')+'</span>')+(mode==='trip'&&!regional?button('lm-start','gps',tr('Follow trip','Seguir viaje')):'')+'<button data-tp="checks">'+tr('Sea & notices','Mar y avisos')+' ›</button></div>';
}
function render(){if(!map)return;if(live){refreshDots();head();footer();gps(true);paint();return;}head();footer();paint();gps(true);}

function details(p){
 const k=p.kind,q=sea.at(p.lat,p.lon),d=q?.d,warning=caution(p);
 if(k==='peak')return '<div class="tpDetail"><div class="tpName"><b>'+ic('mount')+esc(title(p))+' · '+nm(dist(p))+'</b>'+svgBtn('clear','close',tr('Overview','Volver'))+'</div>'+
 (warning?'<div class="rvFlag">'+ic('alert')+esc(warning)+'</div>':'')+
 (profile(p)||metrics(p))+'<p class="rvFine">'+(!sea.ok&&!gridFailed?tr('Loading profile…','Cargando perfil…'):geomNote(p))+'</p><div class="tpActions">'+(sea.fine&&KWDive.ok()?button('dive','cube',tr('See 3D','Ver 3D')):'')+(sea.fine?button('inspect','pin',tr('Details','Detalle')):'')+button('save','star',tr('Save','Guardar'))+'</div></div>';
 let description='',stats='',buttons='',note='';
 if(k==='coral'){
  description=tr('Coral reported in this coastal area. Individual coral heads and limits are unknown. Avoid anchoring on coral.', 'Hay reportes de coral en este sector. Se desconoce la posición de cada coral y sus límites. No ancle en el coral.');
  note=tr('Approximate area · MarViva / INCOP','Zona aproximada · MarViva / INCOP');
  buttons=button('coral','reef',tr('Coral areas','Corales'))+button('checks','alert',tr('Rules','Reglas'));
 }else if(k==='warn'){
  description=what(p);
  note=p.id==='ships'?tr('Pink = ship traffic · Decree 41003','Rosado = tráfico marítimo · Decreto 41003'):tr('Approximate sector. The outline is not a safe limit.','Sector aproximado. El borde no indica una distancia segura.');
  buttons=button('notices','alert',tr('All warnings','Ver avisos'))+button(p.id==='ships'?'structures':'route-rocks',p.id==='ships'?'mount':'rock',p.id==='ships'?tr('Rises','Bajos'):tr('Rocks','Piedras'));
 }else if(k==='island'){
  description=({i10:what(hazard('tort')),i13:what(hazard('tort')),i16:what(hazard('bay')),i11:what(hazard('sail')),i14:what(hazard('sail')),i2:what(hazard('chira')),i23:what(hazard('cabo'))})[p.id]||tr('Review the approaches, depths and landing rules on the official chart and with local authorities.','Revise los accesos, profundidades y permisos de desembarque con la carta oficial y las autoridades locales.');
  note=(p.approx?tr('Approximate locality','Zona aproximada'):tr('Island reference','Referencia de isla'))+' · '+distance(p);
  buttons=button('use','trip',tr('View trip','Ver viaje'))+button('island-list','island',tr('More islands','Más islas'));
 }else if(k==='rock'){
  description=p.approx?tr('Approximate place name from GeoNames. Its exact location, depth and exposure are unverified.','Nombre de referencia de GeoNames. Posición, profundidad y exposición sin confirmar.'):tr('OpenStreetMap outline. Check the official chart for extent, depth and hazards below the surface.','Contorno de OpenStreetMap. Verifique en la carta oficial la extensión, profundidad y peligros sumergidos.');
  note=(extent(p)?extent(p)+' · ':'')+tr('No clearance data','Sin datos de paso');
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
 '<div class="tpLinks">'+['bay','leona','jaco','tambor','qp','rules'].map(link).join('')+'</div>');
}
function references(){
 sheet(tr('Sources & limits','Fuentes y límites'),desc(tr('Gold marks show modeled rises. Coral-colored dots are rock, reef or shoal references. Pink bands are shipping lanes. The half-height width is a rough west–east section, rounded to 50 m. GMRT source detail can be coarser than 100 m. No individual boulder size is inferred.', 'Dorado indica bajos estimados. Los puntos salmón indican rocas, arrecifes y bancos. Rosado indica carriles de buques. El ancho de oeste a este a media altura se redondea a 50 m. GMRT puede tener menos detalle que 100 m. No se mide cada piedra.'))+desc(tr('Trip review, no steering course. Regional coverage is incomplete. The rock list can miss submerged hazards. Colors and depth estimates do not account for the tide.','Vista para planificar, sin rumbo de navegación. Cobertura parcial. Pueden faltar rocas sumergidas. Los colores y profundidades no incluyen la marea.'))+
 desc(tr('GPS prompts use approximate areas, including a 1.25 km traffic buffer and 1 km around recorded features. No safe distance is implied. The app must be open.','Los avisos GPS usan zonas aproximadas, 1,25 km alrededor del tráfico y 1 km de las referencias registradas. No son márgenes seguros. Mantenga la app abierta.'))+
 desc(tr('Regional extract · December 2026. Shorelines and relief simplified for display. Coverage and names may differ from nautical charts.','Datos regionales · diciembre 2026. Costas y relieve simplificados. Cobertura y nombres pueden diferir de las cartas náuticas.'))+
 '<div class="tpLinks">'+['decree','nga','atlas','coast','geo','grid','mopt','forecast','rules','parks'].map(link).join('')+'</div>'+
 button('reports','fish',tr('Fishing reports','Reportes de pesca'),'tpWide'));
}

// Same radio, microphone, and channel on both screens. Never create a
// second call when the map controls open. Only a deliberate hold can talk.
function mapRadio(){
 const b=$('lmRadio');
 if(!b)return;
 const k=window.__walkie;
 if(!k)return;
 const state=k.state();
 if(!b.firstChild){
   b.innerHTML='<div class="lmRadLine"><select aria-label="'+tr('Channel','Canal')+'">'+[...$('wkChans').children].map(c=>'<option value="'+c.dataset.ch+'">'+esc(c.textContent)+'</option>').join('')+'</select><button id="lmPow"></button>'+svgBtn('lm-radio','close',tr('Hide controls','Ocultar controles'))+'</div><small role="status" id="lmRadioStatus"></small><button id="lmTalk"></button>';
   b.querySelector('select').onchange=e=>$('wkChans').querySelector('[data-ch="'+Number(e.target.value)+'"]')?.click();
   $('lmPow').onclick=()=>$('wkEnable').click();
   const talk=$('lmTalk');
   talk.onpointerdown=e=>{
    if(e.isPrimary===false||e.button!==0||talk.disabled)return;
    e.preventDefault();if(!$('wkWake').hidden)return $('wkWake').click();
    try{talk.setPointerCapture(e.pointerId);}catch{}
    k.press(e.pointerId);
   };
   for(const ev of ['pointerup','pointercancel','lostpointercapture','blur'])talk.addEventListener(ev,k.release);
   talk.oncontextmenu=e=>e.preventDefault();
   talk.onkeydown=e=>{if([' ','Enter'].includes(e.key)&&!e.repeat){e.preventDefault();if(!$('wkWake').hidden)$('wkWake').click();else k.press(e.key);}};
   talk.onkeyup=e=>{if([' ','Enter'].includes(e.key))k.release();};
 }
 b.querySelector('select').value=state.channel;
 $('lmPow').textContent=state.enabled?tr('Turn off','Apagar'):tr('Turn on','Encender');
 $('lmPow').setAttribute('aria-pressed',String(state.enabled));
 $('lmRadioStatus').textContent=state.enabled?$('wkStatus').textContent:tr('Open channel · Internet required','Canal abierto · Requiere internet');
 const talk=$('lmTalk');talk.hidden=!state.enabled;talk.disabled=$('wkPtt').disabled&&$('wkWake').hidden;
 talk.setAttribute('aria-pressed',String(state.txActive));
 talk.textContent=!$('wkWake').hidden?$('wkWake').textContent:state.txActive?tr('Talking · Release to listen','Hablando · Suelta para escuchar'):tr('Hold to talk','Mantén para hablar');
}
window.addEventListener('kw-radio',()=>{
 if($('lmRadio')&&!$('lmRadio').hidden)mapRadio();
 const btn=el.querySelector('[data-tp="lm-radio"]');
 if(btn)btn.classList.toggle('radioOn',!!window.__walkie?.state().enabled);
});

let gridFailed=false;
// One view driven by the existing watchPosition feed. Coordinates and saved
// marks stay on this device. Danger areas and fishing reports are not targets.
let live=false, passage=false, pick=null, nearest=null, readings=[], hazardNow=null;
let dots=[], fixKey='',needsFit=false,chosenRange='all',tracked=[],speedSample=null,courseView=false;
let oldBounds,meDot,meRing;
const validLL=p=>Number.isFinite(p?.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180;
const fresh=()=>{const p=A.fix;return A.tracking&&validLL(p)&&p.accuracy>0&&Number.isFinite(p.accuracy)&&Date.now()-p.t<12000&&p.t<=Date.now()+2000?p:null;};
const accurate=p=>p&&p.accuracy<=50;
const isArea=p=>p.approx||['fish','coral','warn'].includes(p.kind);
const myDots=()=>A.LS.get('ff.spots.v1',[]).filter(validLL).map((q,i)=>({lat:q.lat,lon:q.lon,n:q.n||S.tagName(q.kind),record:q,id:'u'+i,kind:'mine',icon:'star'}));
const localTypes=['small','big','rock','reef','marl','coral','wreck','shoal','stone','bare_rock','obstruction'];
const dotName=p=>p.kind==='mine'?S.tagName(p.record.kind):p.kind==='peak'?tr('Summit','Cima')+' ≈'+shortVal(p.top)+' · ↑ '+shortVal(p.rise):p.kind==='rock'?(p.approx?'GeoNames · ≈':tr('Mapped outline','Contorno en mapa')):p.kind==='bed'?tr('Seafloor feature','Relieve del fondo'):type(p);
function refreshDots(){
 const osm=S.charted().filter(p=>localTypes.includes(p.k)&&!rocks.some(a=>dist(p,a)<.025||p.g?.some(x=>a.poly?.[0]?.[0]===x[0]&&a.poly[0][1]===x[1]))).map((q,i)=>({...q,poly:q.g,n:S.nameOf(q),id:'o'+i,icon:'rock',kind:'rock'}));
 const beds=sea.places.map(p=>({...p,id:'b-'+p.id,kind:'bed',icon:'mount',n:what(p)}));
 dots=[...myDots(),...rocks,...osm,...S.peaks.map(p=>({...p,id:'p'+p.no,kind:'peak',icon:'mount'})),...beds,...refs,...places,...coral];
 if(pick?.kind==='mine')pick=dots.find(f=>f.record&&f.record.id===pick.record.id)||null;
}
function gap(p,q){
 if(q.poly?.length>=3)return edge(p,q.poly)*1000;
 return dist(q,p)*1000;
}
const meters=n=>n<2000?Math.round(n)+' m':(n/1000).toFixed(n<10000?2:1)+' km';
const labelDist=(d,q)=>q.poly?.length>=3&&d===0?tr('In outline','En contorno'):(isArea(q)?'≈':'')+meters(d);
function under(p){
 if(!accurate(p))return tr('GPS imprecise','GPS impreciso');
 const match=readings.find(({q,d})=>q.record&&d<=Math.max(4,p.accuracy)&&p.accuracy<=25);
 const point=readings.find(({q,d})=>q.kind==='rock'&&d===0&&q.poly?.length>2);
 const rise=readings.find(({q,d})=>q.kind==='peak'&&d<q.radius*1.7&&shape(q)?.ring.length&&inside(p,shape(q).ring));
 if(point)return tr('In mapped outline · ','En contorno · ')+title(point.q);
 if(match)return tr('GPS near ','GPS junto a ')+S.tagName(match.q.record.kind);
 if(rise)return tr('Over modeled ','Sobre ')+title(rise.q)+' ≈';
 return tr('No rock confirmed','Sin roca confirmada');
}
function measure(p){
 readings=dots.map(q=>({q,d:gap(p,q)})).sort((a,b)=>a.d-b.d);
 // Prefer the closest non-approximate reference. Do not guide to area centroids.
 nearest=readings.find(r=>!isArea(r.q)&&r.d<80500);
 hazardNow=hazards.find(h=>h.id==='ships'?laneDistance(p)<1.25:dist(p,h)<h.r);
 const reef=readings.find(r=>r.q.kind==='rock'&&r.d<1000+p.accuracy);
 const island=islands.find(q=>q.poly?.length>=3&&dist(p,q)<20&&edge(p,q.poly)<.4+p.accuracy/1000);
 const saved=readings.find(r=>r.q.record&&localTypes.includes(r.q.record.kind)&&r.d<200+p.accuracy);
 const nearby=reef||saved;
 const risk=hazardNow?.id==='ships'?tr('Ship traffic zone','Zona de buques'):hazardNow?.id==='bay'?tr('Havannah rock · area','Zona de Roca Havannah'):hazardNow?.n||caution(p)||(island?tr('Island nearby','Isla cercana'):'');
 const more=nearby?title(nearby.q)+' ≈'+meters(nearby.d):'';
 const warn=[risk,more].filter(Boolean).join(' · ');
 const el=$('lmDanger');el.hidden=!warn;el.innerHTML=ic('alert')+'<span>'+esc(warn)+'</span>'+ic('more');
}
function motion(p,q,d){
 // Use actual fix timestamps. Never infer movement from coordinate jitter,
 // poor accuracy, a switched spot, an expired fix, or repeated callbacks.
 const last=tracked.at(-1);
 if(!accurate(p)||last&&(p.t-last.t>12000||last.q!==q.id||p.t<last.t)){tracked=[];speedSample=null;}
 if(!accurate(p))return ['',tr('Weak GPS','GPS impreciso')];
 if(d<=Math.max(4,p.accuracy)){tracked=[];speedSample=null;return ['',tr('Within GPS error','Dentro del margen GPS')];}
 if(tracked.at(-1)?.t!==p.t){
   tracked.push({d,q:q.id,t:p.t,a:p.accuracy});tracked=tracked.filter(r=>p.t-r.t<=15000).slice(-50);
   const a=tracked.findLast(r=>p.t-r.t>=3000)||tracked[0];
   const delta=d-a.d;
   if(a.t!==p.t&&Math.abs(delta)>Math.max(6,p.accuracy+a.a)){
     speedSample={t:p.t,closer:delta<0};tracked=[tracked.at(-1)];
   }
 }
 if(speedSample&&p.t-speedSample.t<=5500)return speedSample.closer?['in',tr('Getting closer','Te acercas')]:['out',tr('Moving away','Te alejas')];
 return ['',tracked.length<2?tr('Measuring…','Midiendo…'):tr('No clear change','Sin cambio claro')];
}
function liveHead(){
 if(!$('tpCredit').firstChild)$('tpCredit').innerHTML='<span class="lmNotice">'+tr('Reference only','Solo referencia')+'</span><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> · '+button('info','','GMRT · GeoNames ⓘ');
 $('tpHead').innerHTML='<button data-tp="lm-center" class="lmHere">'+ic('gps')+'<span><b>'+esc(passage?islandName(dest):tr('My position','Mi posición'))+'</b><small id="lmAccuracy"></small></span></button>'+
 (passage?'<button id="lmExpand" data-tp="lm-expand" aria-expanded="'+!el.classList.contains('lmLite')+'">'+ic('stack')+'<span>'+(el.classList.contains('lmLite')?tr('More','Más'):tr('Less','Menos'))+'</span></button>':button('lm-back','trip',tr('Trip','Viaje')))+svgBtn('lm-exit','close',tr('Stop GPS','Apagar GPS'));
 $('tpTabs').innerHTML='<button data-tp="lm-here"><small>'+tr('Map depth','Fondo estimado')+'</small><b id="lmDepth">—</b></button><button data-tp="lm-here"><small>'+tr('Under the boat','Bajo el bote')+'</small><b id="lmUnder">—</b></button>'+
 '<button data-tp="lm-here"><small>'+tr('Surface flow','Corriente sup.')+'</small><b id="lmFlow">—</b></button>';
 $('tpFloat').innerHTML=svgBtn('lm-center','gps',tr('Center on boat','Centrar bote'))+svgBtn('lm-frame','fit',tr('Show both points','Ver ambos puntos'))+
 '<div>'+svgBtn('plus','plus',tr('Zoom in','Acercar'))+svgBtn('minus','minus',tr('Zoom out','Alejar'))+'</div>';
 $('tpGpsTip').hidden=true;
}
function liveFoot(){
 const c=$('tpFoot');c.dataset.tip='';c.classList.remove('hasPeak');
 c.innerHTML='<button id="lmDanger" data-tp="lm-risk" hidden></button>'+
 '<button data-tp="lm-detail" id="lmTarget"><i id="lmIcon"></i><span><small id="lmKind"></small><b id="lmName"></b><small id="lmInfo"></small></span><span class="lmNumber"><b id="lmMeters"></b><small id="lmChange"></small></span>'+ic('more')+'</button>'+
 '<div class="tpSteps">'+button('lm-near','list',tr('Nearby','Cerca'),'rvMain')+button('lm-3d','cube',tr('Here 3D','Aquí 3D'))+button('lm-save','star',tr('Save','Guardar'))+'</div>'+
 '<div class="tpBase">'+button('lm-guide','trip',tr('Trip stops','En el viaje'))+button('lm-ais','ship',tr('Traffic','Tráfico'))+button('lm-radio','buoy','Radio',window.__walkie?.state().enabled?'radioOn':'')+'</div>';
}
const lmSet=(id,s)=>{const x=$(id);if(x&&x.textContent!==s)x.textContent=s;};
function liveStatus(force){
 const p=fresh(),sec=p?Math.max(0,Math.floor((Date.now()-p.t)/1000)):0;
 const state=[!!p,p?.t,p?.lat,p?.lon,p?.accuracy,A.tracking,!!data,sea.ok,sea.fine,pick?.id,passage,document.documentElement.lang].join('/');
 const age=sec<2?tr('now','ahora'):sec+' s';
 lmSet('lmAccuracy',p?'GPS ±'+Math.ceil(p.accuracy)+' m · '+age:!A.tracking?tr('Tap to retry GPS','Reintentar GPS'):tr('Waiting for GPS','Esperando GPS'));
 if(!force&&state===fixKey)return;
 fixKey=state;
 const set=(id,text)=>lmSet('lm'+id,text);
 const q=p&&sea.at(p.lat,p.lon),wet=accurate(p)&&q?.d;
 $('tpFoot').querySelector('[data-tp="lm-3d"]').disabled=!(wet&&KWDive.ok());
 $('tpFoot').querySelector('[data-tp="lm-save"]').disabled=!accurate(p);
 if(!p){
  boat.clearLayers();meDot=meRing=null;nearest=null;readings=[];tracked=[];speedSample=null;$('lmDanger').hidden=true;
  for(const s of ['Depth','Under','Flow','Meters','Change'])set(s,'—');
  set('Kind',tr('Readings paused','Medición en pausa'));set('Name',A.tracking?tr('Getting a fresh position','Buscando señal GPS'):tr('Allow GPS · try again','Permita GPS y reintente'));
  set('Info',tr('No current position','Sin posición actual'));$('lmIcon').innerHTML=ic('gps');return;
 }
 measure(p);breadcrumb(p);
 const flow=wet&&S.flowAt(p),dsp=flow&&!flow.old?flow.v.toFixed(1)+' kn'+(flow.d!=null?' '+S.shortDir(flow.d):''):'—';
 set('Depth',wet?'≈'+shortVal(q.d):!sea.ok&&!gridFailed?'…':'—');
 set('Under',under(p));set('Flow',dsp);
 const target=pick||nearest?.q,goal=passage&&!pick?dest:target;
 if(goal&&accurate(p)){
   const d=goal===dest?dist(p,goal)*1000:gap(p,goal);
   const [cls,status]=motion(p,goal,d);
   const current=goal===dest,press=goal.kind==='rock'||caution(goal);
   set('Kind',current?tr('Direct · island area','Directa · zona de la isla'):pick?tr('Selected spot','Punto elegido'):tr('Closest mark','Marca más cercana'));
   set('Name',current?tr('Island area','Zona de la isla'):title(goal));
   set('Info',current?(d<800?tr('Near the island area','Cerca de la isla'):'≈'+sailingTime(cruise,d/1852)+' · '+cruise+' kn · '+tr('direct','directa')):dotName(goal));
   set('Meters',current&&d>2000?nm(d/1000):labelDist(d,goal));set('Change',status);
   $('lmChange').className=cls;
   const icon=ic(current?'island':goal.icon);
   if($('lmIcon').innerHTML!==icon)$('lmIcon').innerHTML=icon;
   $('lmIcon').className=press?'risk':'';
 }else{
   tracked=[];speedSample=null;set('Kind',tr('Local coverage','Cobertura local'));set('Name',accurate(p)?tr('No marks nearby','Sin marcas cerca'):tr('GPS imprecise','GPS impreciso'));
   set('Info',q?tr('Check chart and sonar','Revise carta y sonda'):tr('Outside depth grid','Sin cobertura de fondo'));set('Meters','—');set('Change','');$('lmIcon').innerHTML=ic('info');
 }
 if(!meDot){
   boat.clearLayers();
   meRing=L.circle(pos(p),{radius:p.accuracy,color:'#80dfff',weight:1,fillOpacity:.14,interactive:false}).addTo(boat);
   meDot=L.marker(pos(p),{pane:'boatPosition',title:tr('My GPS','Mi GPS'),icon:L.divIcon({className:'lmBoat',iconSize:[32,32],iconAnchor:[16,16],html:'<i></i>'}),bubblingMouseEvents:false}).on('click',()=>liveDetails(true)).addTo(boat);
 }else{meDot.setLatLng(pos(p));meRing.setLatLng(pos(p)).setRadius(p.accuracy);}
 if(needsFit&&accurate(p))liveFrame();
 else if(following&&courseView){
   const xy=map.latLngToContainerPoint(pos(p)),size=map.getSize();
   if(xy.x<26||xy.x>size.x-37||xy.y<$('tpTop').offsetHeight+28||xy.y>size.y-$('tpFoot').offsetHeight-42)liveFrame();
 }
 else if(following&&!courseView){
   const pt=map.latLngToContainerPoint(pos(p)),sz=map.getSize();
   if(force||map.getZoom()<13||pt.x<60||pt.x>sz.x-63||pt.y<$('tpTop').offsetHeight+55||pt.y>sz.y-$('tpFoot').offsetHeight-67)centerOn(p,Math.max(13.25,map.getZoom()));
 }
}

function liveFrame(){
 const p=fresh();if(!p)return;
 const target=pick||(passage?dest:nearest?.q);
 needsFit=false;following=true;courseView=true;
 if(!target||dist(target,p)>120||!accurate(p)){courseView=false;centerOn(p,13.25);return;}
 const opt=padding();opt.paddingTopLeft[1]+=22;opt.paddingBottomRight[1]+=23;
 if(!wideScreen())opt.paddingBottomRight[0]=84;
 const box=L.latLngBounds([pos(p),pos(target)]);
 if(passage&&!pick){
   box.extend(pos(home));
   for(const a of [...tripRises(),...places.filter(isNear)])box.extend(pos(a));
 }
 if(passage&&!pick&&recording)recording.points.forEach(x=>box.extend(pos(x)));
 map.fitBounds(box,{...opt,maxZoom:15});paint();
}
function paintLive(on,z){
 if(passage){
   if(recording)L.polyline(recording.points.map(pos),{color:'#dbc1ff',weight:3,dashArray:'5 6',interactive:false}).addTo(highlight);
   for(const q of [home,dest])if(on(q)&&!(q===home&&fresh()&&dist(q,fresh())<1.6))marker(q,q===home?'dock':'island',q===home?'Los Sueños':islandName(q),q===home?'start tagLeft':'end tagRight',tripGuide,190);
 }
 const p=fresh(),focusDot=pick||(!passage&&nearest?.q);
 const avail=map.getSize(),t=$('tpTop').offsetHeight+60,b=avail.y-$('tpFoot').offsetHeight-62;
 const used=p?[map.latLngToContainerPoint(pos(p))]:[];
 if(passage)used.push(map.latLngToContainerPoint(pos(dest)),map.latLngToContainerPoint(pos(home)));
 const overview=passage&&!pick&&z<12.5;
 if(overview)structures(on,used,z);
 const seen=new Set();
 let count=0;
 const add=q=>{
   if(!q||seen.has(q.id)||!on(q)||overview&&q.kind==='peak'&&isNear(q))return;seen.add(q.id);
   if(passage&&!pick&&!isNear(q)&&(!p||dist(q,p)>4))return;
   const at=map.latLngToContainerPoint(pos(q)),sel=q===focusDot||q.id===focusDot?.id;
   const color=q.kind==='mine'?'#8af8de':q.kind==='rock'?'#ff967c':q.kind==='coral'?'#f7a8db':q.kind==='fish'?'#a2ebff':'#ffcf74';
   if(q.poly?.length>2)L.polygon(q.poly,{color,weight:sel?2.2:1.1,fillOpacity:.35,bubblingMouseEvents:false}).on('click',()=>liveChoose(q)).addTo(highlight);
   if(q.kind==='peak'&&z>12.3)drawShape(q,sel);
   const big=sel||q.kind==='mine'||q.kind==='fish'||q.kind==='peak'&&z>=10;
   const showLabel=big&&at.x>47&&at.x<avail.x-74&&at.y>t&&at.y<b&&count<6&&!used.some(u=>Math.abs(u.x-at.x)<97&&Math.abs(u.y-at.y)<72);
   if(showLabel&&!(overview&&q.kind==='fish'&&used.some(u=>Math.abs(u.x-at.x)<84&&Math.abs(u.y-at.y)<72))){
     used.push(at);count++;
     const text=(q.kind==='fish'?'≈ ':'')+title(q);
     marker(q,q.icon,text.length>19?text.slice(0,18)+'…':text,q.kind+' lmTag'+(sel?' lmSel':''),()=>liveChoose(q),sel?260:100);
   }else{
     L.circleMarker(pos(q),{color:sel?'#fff':'#062336',weight:sel?2:1,radius:sel?9:isArea(q)?5:6,fillColor:color,fillOpacity:1,bubblingMouseEvents:false}).on('click',()=>liveChoose(q)).addTo(highlight);
   }
 };
 add(focusDot);for(const q of dots)add(q);
}
function switchLive(on,trip=false,target=null){
 hide();$('lmRadio').hidden=true;window.__walkie?.release();live=on;passage=on&&trip;focus=null;following=on;pick=target;meRing=meDot=null;boat.clearLayers();
 fixKey='';readings=[];tracked=[];nearest=null;speedSample=null;courseView=false;
 el.classList.toggle('lmOn',on);el.classList.toggle('lmFull',passage);el.classList.toggle('lmLite',passage);
 if(on){
   if(!trailGroup)trailGroup=L.layerGroup().addTo(map);if(!oldBounds){oldBounds=map.options.maxBounds;map.setMaxBounds(null);}
   refreshDots();needsFit=!!pick||passage;
   if(!A.tracking)$('b-gps').click();
   S.refreshFlow?.().then(()=>{if(live&&page())liveStatus(true);}).catch(()=>{});
   if(!sea.ok)sea.load().then(()=>{if(page())render();}).catch(()=>{gridFailed=true;if(page())render();});
   render();if(!fresh()&&target)centerOn(target,14);
 }else{
   trail=[];if(trailGroup){trailGroup.path=null;trailGroup.clearLayers();}if(oldBounds){map.setMaxBounds(oldBounds);oldBounds=null;}
   if(A.tracking)A.stop();
   mode='trip';regional=false;render();fit();
 }
}
function liveChoose(q){
 if(!fresh())return noSignal();
 if(isArea(q))return zoneInfo(q);
 hide();pick=q;tracked=[];speedSample=null;needsFit=true;liveStatus(true);paint();
}
function zoneInfo(q){
 const p=fresh();
 sheet(title(q),desc((q.kind==='fish'?what(q):q.kind==='coral'?tr('Reported coral area. Do not anchor on coral.','Zona de coral reportado. No ancle sobre coral.'):tr('Approximate named feature','Referencia aproximada')))+
 desc(tr('General area only. No verified waypoint. Check local restrictions.','Zona aproximada. Sin punto verificado. Revise las restricciones.'))+
 (caution(q)?desc(caution(q)):'')+'<div class="tpLinks">'+link(q.source||(q.kind==='coral'?'atlas':'geo'))+link('rules')+link('parks')+'</div>'+
 button('lm-zone','fit',tr('See area','Ver zona'),'tpWide')+button('lm-near','list',tr('Nearby','Cerca'),'tpWide'));
 $('tpModal').querySelector('[data-tp="lm-zone"]').onclick=e=>{e.stopPropagation();hide();following=false;centerOn(q,12.5);field(q);};
}
function liveRow(r,i){
 const {q,d}=r,risk=caution(q);
 return '<button data-tp="lm-select-'+i+'" class="tpRow '+q.kind+'"><i>'+ic(q.icon)+'</i><span><b>'+esc(title(q))+'</b><small>'+esc(isArea(q)?tr('Area only','Solo zona'):dotName(q))+'</small>'+
 (risk?'<small class="tpCaution">'+ic('alert')+esc(risk.split('.')[0])+'</small>':'')+
 '</span><em>'+esc(labelDist(d,q))+'</em>'+ic('more')+'</button>';
}
let nearbySnapshot=[];
function liveList(cat='all'){
 const p=fresh();chosenRange=cat;if(!accurate(p))return noSignal();
 measure(p);nearbySnapshot=readings.filter(({q,d})=>cat==='mine'?q.record: d<=80500&&(cat==='all'?!isArea(q):cat==='zone'?isArea(q):cat==='rock'?q.kind==='rock'||localTypes.includes(q.record?.kind):q.kind==='peak'||q.kind==='bed'));
 const keys=[['all',tr('Near','Cerca')],['rock',tr('Rocks','Rocas')],['rise',tr('Rises','Bajos')],['mine',tr('Saved','Míos')],['zone',tr('Areas','Zonas')]];
 const stamp=new Date(p.t).toLocaleTimeString(tr('en-GB','es-CR'),{hour12:false});
 sheet(tr('From my position','Desde mi posición'),switches(keys.map(([k,n])=>['lm-cat-'+k,n]),'lm-cat-'+cat)+
 '<div class="lmStamp"><span>GPS · '+stamp+' · ±'+Math.ceil(p.accuracy)+' m</span>'+button('lm-now','gps',tr('Refresh','Actualizar'))+'</div>'+
 '<p class="rvFine">'+(cat==='zone'?tr('Distances to approximate area centers. No waypoints.','Distancias a centros aproximados. No son puntos de paso.'):tr('Distance to marks or mapped edges. Tap one to measure as you move.','Distancia a la marca o al borde del contorno. Toque una para medir en vivo.'))+'</p>'+
 (nearbySnapshot.length>10?'<input id="lmFilter" class="tpSearch" placeholder="'+tr('Find by name or type','Buscar por nombre o tipo')+'">':'')+'<div id="lmRows"></div>'+
 button('lm-nearest','gps',tr('Follow closest mark','Ver la más cercana'),'tpWide')+button('lm-guide','trip',tr('On this trip','En el viaje'),'tpWide'));
 const fill=()=>{
  const query=normalize($('lmFilter')?.value||'');let h='';
  nearbySnapshot.forEach((r,i)=>{if(!query||normalize(title(r.q)+' '+dotName(r.q)).includes(query))h+=liveRow(r,i);});
  $('lmRows').innerHTML=h||desc(cat==='mine'?tr('Save a mark or import Garmin waypoints under Spots.','Guarde un punto o importe GPX en Puntos.'):tr('No matches in this area. Coverage is incomplete.','Sin resultados. La cobertura es parcial.'));
 };
 if($('lmFilter'))$('lmFilter').oninput=fill;fill();
}
function noSignal(){
 sheet(tr('GPS paused','GPS en pausa'),desc(!A.tracking?tr('Allow location on this site, then try again.','Permita la ubicación del sitio y vuelva a intentar.'):tr('Waiting for a position less than 12 seconds old with accuracy within 50 m.','Esperando una posición de menos de 12 s con un margen de hasta 50 m.'))+button('lm-retry','gps',tr('Retry GPS','Reintentar GPS'),'rvPrimary')+button('lm-guide','trip',tr('Review trip','Revisar viaje'),'tpWide'));
}
let detailPoint=null;
function liveDetails(here=false){
 const p=fresh();if(!accurate(p))return noSignal();
 if(!here&&passage&&!pick)return tripGuide();
 const q=here?p:pick||nearest?.q;if(!q)return liveList();
 const l=sea.at(q.lat,q.lon),wet=l?.d,f=wet&&S.flowAt(q),slope=wet&&sea.slope(q.lat,q.lon);
 detailPoint=q;
 const h=here?tr('At GPS','En mi GPS'):title(q),src=q.kind==='rock'?'OpenStreetMap':q.record?S.tagName(q.record.kind):'GMRT';
 const cautionText=caution(q)||((q.kind==='rock'||localTypes.includes(q.record?.kind))?tr('Possible hazard. Depth over rock unknown.','Posible peligro. Se desconoce la profundidad sobre la roca.'):'');
 const current=f&&!f.old?'<b>'+f.v.toFixed(1)+' kn'+(f.d!=null?' · '+tr('toward ','hacia ')+S.shortDir(f.d):'')+'</b>':'—';
 const near=readings.find(r=>(!isArea(r.q)&&r.q.kind==='rock')||localTypes.includes(r.q.record?.kind));
 const safeUnder=here?under(p):dotName(q);
 const value=(n,val)=>'<div><small>'+n+'</small><b>'+val+'</b></div>';
 const stamp=new Date(p.t).toLocaleTimeString(tr('en-GB','es-CR'),{hour12:false});
 sheet(h,'<p class="rvFine">'+tr('Snapshot','Captura')+' · '+stamp+' · '+esc(src)+' · '+q.lat.toFixed(5)+', '+q.lon.toFixed(5)+'</p>'+
 (cautionText?'<p class="rvFlag">'+ic('alert')+esc(cautionText)+'</p>':'')+
 '<div class="lmFacts">'+value(tr('Map depth','Fondo estimado'),wet?'≈'+S.dual(wet):'—')+value(here?tr('Below','Debajo'):tr('Distance','Distancia'),esc(here?safeUnder:labelDist(gap(p,q),q)))+
 value(tr('Slope · 500 m','Pendiente · 500 m'),slope!=null&&wet?'≈'+slope.toFixed(1)+'°':'—')+value(tr('Surface forecast','Corriente prevista'),current)+'</div>'+
 (q.record?.soundM?desc(tr('Saved reading','Lectura guardada')+' · '+S.dual(q.record.soundM)):'')+
 (q.kind==='peak'?profile(q)+desc(geomNote(q)):'')+
 (extent(q)?desc(extent(q)):'')+
 (f&&!f.old?desc(tr('Forecast grid, ','Pronóstico a ')+km(f.distance)+tr(' away. Bottom current can differ. Look for bait at changes in slope.',' del punto. El fondo puede tener otra corriente. Busque carnada donde cambia la pendiente.')):'')+
 (here&&near&&near.d<80500?button('lm-near-rock','rock',tr('Closest rock / reef','Roca o arrecife')+' · '+meters(near.d),'tpWide'):'')+
 (wet&&KWDive.ok()?button('lm-spot-3d','cube',tr('Open 3D here','Ver en 3D'),'rvPrimary'):'')+
 (here?button('lm-save','star',tr('Save current GPS','Guardar GPS actual'),'tpWide'):button('lm-frame','fit',tr('Show boat and mark','Ver bote y punto'),'tpWide'))+
 (passage&&pick?button('lm-dest','island',tr('Back to island distance','Volver a la isla'),'tpWide'):'')+
 (q.record?button('lm-edit','star',tr('Edit mark','Editar marca'),'tpWide'):'')+
 desc(!l?tr('No depth coverage here.','Sin cobertura de profundidad.'):!wet?tr('Coast or land. No reliable depth.','Costa o tierra. Sin profundidad fiable.'):tr('Map estimate without tide. Use official charts and sonar. No verified route.','Estimación sin marea. Use carta oficial y sonda. Sin ruta verificada.')));
}
function trafficSheet(){
 const p=fresh(),d=accurate(p)?laneDistance(p):null;
 sheet(tr('Ship traffic','Tráfico de buques'),'<p class="rvFlag">'+ic('ship')+tr('Pink shows lanes, not live ships.','Rosado indica carriles, no buques en vivo.')+'</p>'+
 (d!=null?desc(d===0?tr('GPS inside the traffic scheme. Keep clear of shipping.','GPS dentro del dispositivo. No interfiera con el tráfico.'):tr('Distance to mapped scheme ≈ ','Distancia al dispositivo ≈ ')+meters(d*1000)):'')+
 desc(what(hazard('ships')))+desc(tr('Open VesselFinder for reported AIS positions. Look around Caldera, Costa Rica. Reports may be delayed or missing. Keep a lookout.','Abra VesselFinder y busque Caldera, Costa Rica. Los reportes AIS pueden faltar o llegar tarde. Mantenga vigilancia.'))+
 '<div class="tpLinks">'+link('ais')+link('decree')+link('mopt')+'</div>'+button('lm-guide','trip',tr('Review crossing','Revisar cruce'),'tpWide'));
}


let tripRows=[],trail=[],trailGroup;
function breadcrumb(p){
 if(!passage||!accurate(p)||p.accuracy>30||!p.t)return;
 const last=trail.at(-1)?.at(-1);
 if(last&&last.t>=p.t)return;
 const moved=last?dist(last,p)*1000:0;
 if(!last||p.t-last.t>30000||moved>Math.max(80,(p.t-last.t)*.033+last.accuracy+p.accuracy)){
   trail.push([p]);trailGroup.path=null;
 }else if(moved>Math.max(15,p.accuracy+last.accuracy)){
   const line=trail.at(-1);line.push(p);
   if(!trailGroup.path)trailGroup.path=L.polyline(line.map(pos),{interactive:false,weight:3,opacity:.95,color:'#68ecff'}).addTo(trailGroup);
   else trailGroup.path.addLatLng(pos(p));
 }
 if(trail.length>80||trail.at(-1).length>4000){
   if(trail.length>80)trail.shift();else trail.at(-1).splice(0,500);
   trailGroup.clearLayers();trailGroup.path=null;
   for(const line of trail)if(line.length>1)trailGroup.path=L.polyline(line.map(pos),{interactive:false,weight:3,color:'#68ecff'}).addTo(trailGroup);
   if(trail.at(-1).length<2)trailGroup.path=null;
 }
}
function tripGuide(){
 const p=fresh(),list=warnings(),s=tripRises(),rr=tripRocks();
 tripRows=[];
 const anchor=accurate(p)?p:home;
 const range=dist(dest),r=Math.min(range/3,7);
 const side=q=>dist(q)<r?0:dist(q,dest)<r?2:1;
 const accessible=[...places,...coral,...mine(),...s].filter(isNear);
 const group=(i,t,n,icon)=>{
  const targets=accessible.filter(q=>side(q)===i).sort((a,b)=>dist(a)-dist(b));
  const marks=rr.filter(q=>side(q)===i),watch=list.filter(q=>side(q)===i||q.id==='ships'&&i===1).filter(q=>q.id!=='ships'||i===1);
  return '<section class="lmStage"><h4>'+ic(icon)+esc(t)+'<small>'+esc(n)+'</small></h4>'+
   watch.map(q=>'<button class="lmWarn" data-tp="lm-warn-'+q.id+'">'+ic('alert')+esc(q.id==='ships'?tr('Shipping lanes · no live AIS','Buques · sin AIS en vivo'):q.id==='bay'?tr('Havannah rock · sector','Roca Havannah · zona'):q.id==='tort'?tr('Shoals and divers','Bajos y buzos'):title(q))+ic('more')+'</button>').join('')+
   (marks.length?button('lm-marks-'+i,'rock',marks.length+(marks.length===1?tr(' rock / reef mark',' marca de roca o arrecife'):tr(' rock / reef marks',' marcas de roca o arrecife')),'lmWarn'):'')+
   targets.map(q=>{
    const j=tripRows.push(q)-1;
    const text=q.kind==='fish'?what(q):q.kind==='peak'?dotName(q)+(caution(q)?tr(' · Traffic',' · Tráfico'):''):dotName(q);
    return '<button class="lmPlace" data-tp="lm-stage-'+j+'">'+ic(q.icon)+'<span><b>'+esc(title(q))+'</b><small>'+esc(text)+'</small></span><em>'+(isArea(q)?'≈':'')+km(dist(q,anchor))+'</em></button>';
   }).join('')+'</section>';
 };
 sheet(tr('On this trip','En el viaje'),'<div class="lmRoute">'+namedTrip()+'</div><div class="rvOptions">'+
 (passage?button('lm-dest','fit',tr('Full trip','Ver viaje')):button('lm-start','gps',tr('Follow trip','Seguir viaje'),'rvPrimary'))+button('lm-ais','ship',tr('Traffic','Tráfico'))+'</div>'+
 '<p class="rvFine">'+(accurate(p)?tr('From GPS at ','Desde GPS a las ')+new Date(p.t).toLocaleTimeString('es-CR',{hour12:false}):tr('From Los Sueños','Desde Los Sueños'))+' · '+coverage()+' '+tr('Review areas only, no course.','Son zonas, no una ruta segura.')+'</p>'+
 group(0,tr('Departure','Salida'),'Los Sueños','dock')+group(1,tr('Crossing','Cruce'),tr('Gulf','Golfo'),'ship')+group(2,tr('Arrival','Llegada'),islandName(dest),'island')+
 desc(tr('Pink · ship lanes. Blue · your past GPS positions this session. Purple · imported track. No live AIS or clearance data. Never follow a mark through hazards.','Rosado · carriles de buques. Celeste · recorrido GPS de esta sesión. Morado · traza importada. Sin AIS en vivo ni paso verificado. No siga una marca a través de peligros.'))+
 button('checks','alert',tr('Sea and official notices','Mar y avisos oficiales'),'tpWide'));
 for(let i=0;i<3;i++){
   const b=dialog.querySelector('[data-tp="lm-marks-'+i+'"]');
   if(b)b.onclick=e=>{
    e.stopPropagation();tripRows=rr.filter(q=>side(q)===i).sort((a,b)=>dist(a,anchor)-dist(b,anchor));
    sheet(tr('Rock and reef marks','Marcas de roca y arrecife'),button('lm-guide','trip',tr('Trip','Viaje'),'tpWide')+desc(tr('Approximate positions. No clearance information.','Referencias aproximadas. Sin datos de paso.'))+
    tripRows.map((q,j)=>'<button data-tp="lm-stage-'+j+'" class="lmPlace">'+ic(q.icon)+'<span>'+esc(title(q))+' · '+(j+1)+'</span><em>'+km(dist(q,anchor))+'</em></button>').join(''));
   };
 }
}
function spotAction(a){
 if(a==='lm-radio'){
   const b=$('lmRadio');b.hidden=!b.hidden;
   if(!b.hidden)mapRadio();else window.__walkie?.release();return;
 }
 if(a==='lm-expand'){
    const small=el.classList.toggle('lmLite');$('lmExpand').setAttribute('aria-expanded',String(!small));
    $('lmExpand').querySelector('span').textContent=small?tr('More','Más'):tr('Less','Menos');
    if(courseView)liveFrame();else paint();return;
 }
 if(a==='lm-guide')return tripGuide();
 if(a==='lm-start')return switchLive(true,true);
 if(a==='lm-ais')return trafficSheet();
 if(a==='lm-risk'||a.startsWith('lm-warn-')){
   const h=a==='lm-risk'?hazardNow:hazard(a.slice(8));
   if(h?.id==='ships')return trafficSheet();
   if(!h)return sheet(tr('Review area','Revisar zona'),desc(caution(fresh()||home)||tr('Mapped hazards nearby. Confirm on an official chart.','Posibles peligros cerca. Consulte la carta oficial.'))+button('lm-near','rock',tr('Nearby','Cerca'),'tpWide')+button('checks','info',tr('Notices','Avisos'),'tpWide'));
   return sheet(title(h),desc(what(h))+'<div class="tpLinks">'+link(h.source)+link('mopt')+'</div>'+button('lm-guide','trip',tr('On this trip','En el viaje'),'tpWide'));
 }
 if(a.startsWith('lm-stage-')){
   const q=tripRows[Number(a.slice(9))];
   if(q)return live?liveChoose(q):select(q);
 }
 if(a==='lm-back'||a==='lm-exit')return switchLive(false);
 if(a==='lm-center'||a==='lm-retry'){
   hide();following=true;courseView=false;needsFit=false;
   if(!A.tracking||a==='lm-retry'){if(A.tracking)A.stop();$('b-gps').click();}
   return liveStatus(true);
 }
 if(a==='lm-dest'||a==='lm-nearest'){
   hide();pick=null;passage=a==='lm-dest';el.classList.toggle('lmFull',passage);el.classList.toggle('lmLite',passage);tracked=[];speedSample=null;needsFit=true;
   if(!passage){trail=[];trailGroup?.clearLayers();if(trailGroup)trailGroup.path=null;}
   render();return;
 }
 if(a==='lm-frame'){hide();return liveFrame();}
 if(a==='lm-near'||a==='lm-now'||a==='lm-near-rock'||a.startsWith('lm-cat-'))return liveList(a==='lm-now'?chosenRange:a==='lm-near-rock'?'rock':a==='lm-near'?'all':a.slice(7));
 if(a.startsWith('lm-select-')){const q=nearbySnapshot[+a.slice(10)]?.q;if(q)return liveChoose(q);}
 if(a==='lm-detail'||a==='lm-here')return liveDetails(a==='lm-here');
 if(a==='lm-spot-3d'||a==='lm-3d'){
  const p=a==='lm-spot-3d'?detailPoint:fresh();
  if(!p)return noSignal();
  hide();return KWDive.open(p.lat,p.lon);
 }
 if(a==='lm-edit'){hide();return A.spot(detailPoint.record);}
 if(a==='lm-save'){
   const p=fresh();if(!accurate(p))return noSignal();
   hide();return A.spot({lat:p.lat,lon:p.lon,depth:sea.at(p.lat,p.lon)?.d||null,kind:'spot',n:''});
 }
}


function gps(force=false){
 if(!page()||!boat)return;
 if(live)return liveStatus(force);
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
 if(a.startsWith('lm-'))return spotAction(a);
 if(a==='gps'||a==='here')return switchLive(true,false,focus&&['mine','peak','rock','pick'].includes(focus.kind)&&!isArea(focus)?focus:null);
 if(rvAction(a))return;
 if(a==='info')return references();
 if(a==='reports')return reports();
 if(a==='checks')return checks();
 if(a==='dest'||a==='island-list'){if(a==='island-list')change('island');return islandSheet(a==='dest');}
 if(a==='radius')return islandSheet(false);
 if(a==='every'||a==='named'){islandFilter=a;if(mode==='island')render();return islandSheet(choose);}
 if(a==='statute'||a==='nautical'){
   radius=a==='nautical'?92.6:80.4672;A.LS.set('ff.tripMiles',radius);
   if(!inRadius(dest)){resetTrip();dest=islands.find(p=>p.id==='i10')||mainDest;}
   focus=null;render();fit();return islandSheet(choose);
 }
 if(a==='use'||a.startsWith('to-')){resetTrip();dest=a==='use'?focus:islands.find(p=>p.id===a.slice(3))||dest;return change('trip');}
 if(a.startsWith('at-'))return select(currentSet().find(p=>p.id===a.slice(3)));
 if(a==='notices'){if(mode!=='trip'&&mode!=='warn')change('warn');filter='named';return warnSheet();}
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
 if(a==='gps-tip'){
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
 if(!now){window.__walkie?.release();$('lmRadio').hidden=true;visible=false;v.classList.remove('tpOn');el.hidden=true;}
}).observe(v,{attributes:true,attributeFilter:['class']});
new MutationObserver(()=>{
 if(!$('dlg').classList.contains('show')&&page()){
   if(focus?.record)focus=mine().find(p=>p.record.id===focus.record.id)||null;
   render();
 }
}).observe($('dlg'),{attributes:true,attributeFilter:['class']});
setInterval(()=>{if(!document.hidden&&page())gps();},1000);
document.addEventListener('visibilitychange',()=>{if(page()&&!document.hidden)gps(true);});
document.addEventListener('click',e=>{
 const button=e.target.closest('#mySpots button[data-go]');
 if(!button)return;
 const target=myDots()[+button.dataset.go];if(!target)return;
 e.stopPropagation();A.go('map');requestAnimationFrame(()=>{if(!page())start();switchLive(true,false,target);});
},true);
window.KWTrips={start,openBoat:()=>{if(!page())start();switchLive(true);},onFix:()=>{if(live&&!document.hidden&&$('lmMeters'))gps();},caution,shape,profile,metrics,geomNote,widthLabel,surveyFrame,active:()=>page(),from3D:p=>{
 if(page()&&live){const q=p.no?{...p,kind:'peak',id:'p'+p.no,icon:'mount'}:p;liveChoose(q);liveDetails();return;}
 if(page())showMap(p.no?{...p,kind:'peak',id:'p'+p.no}:p);else if(p.no)S.openPeak(p);else S.locate(p);
}};
if(showing&&!new URL(location.href).searchParams.has('bajo'))start();
sea.load().then(()=>{if(page())render();}).catch(()=>{gridFailed=true;if(page())render();});
})();
