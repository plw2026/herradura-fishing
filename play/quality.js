// World War III graphics settings: Low, Medium, High, Ultra and Automatic.
// Only the WAR front behind ?warVisuals=1 uses them. Hood and the normal game keep the picture they always had.
// Nothing here touches the rules, the saves or what two players send each other.
export const LEVELS=['low','medium','high','ultra'];
// q: the detail level the scene is built with (0 1 2 as before, 3 adds Ultra on top of High)
// dpr: most screen pixels per CSS pixel. sd: how far sun shadows reach. dens: grass and ferns. far: trees outside the map.
// aniso: how sharp ground textures stay at a slant. taps: soft contact shadows, 0 means no film pass at all.
export const P={
 low:   {q:0,dpr:1,  shadow:1024,sd:.75,dens:.55,far:.4, aniso:1, taps:0, fx:'half'},
 medium:{q:1,dpr:1.5,shadow:2048,sd:1,  dens:1,  far:.75,aniso:4, taps:7, fx:'full'},
 high:  {q:2,dpr:2,  shadow:4096,sd:1,  dens:1,  far:1,  aniso:8, taps:12,fx:'full'},
 ultra: {q:3,dpr:2.5,shadow:4096,sd:1.3,dens:1.7,far:1.6,aniso:16,taps:16,fx:'full'}
};
// What the scene reads while it is built and every frame. All 1 means nothing changes.
export const QS={on:false,level:null,auto:false,dens:1,far:1,sd:1};
const OLD={'0':'low','1':'medium','2':'high','3':'ultra'};
export const norm=v=>v==null?null:LEVELS.includes(v)?v:OLD[v]||null;
const rd=k=>{try{return localStorage.getItem('gz.'+k)}catch{return null}},wr=(k,v)=>{try{v==null?localStorage.removeItem('gz.'+k):localStorage.setItem('gz.'+k,v)}catch{}};
// What this device gets when the player leaves it on Automatic. Phones start on Medium, small ones on Low.
export function devicePick(low,coarse){
 let l=low?'low':coarse?'medium':'high';
 // a level Automatic had to drop to in the last week starts the next battle there too
 try{const d=JSON.parse(rd('warQualityAuto')||'null');if(d&&Date.now()-d.t<6048e5&&LEVELS.indexOf(d.l)<LEVELS.indexOf(l))l=d.l}catch{}
 return l
}
// The detail level for the next battle. war=false gives back exactly what the game did before.
export function choose({war,url,saved,low,coarse}){
 Object.assign(QS,{on:false,level:null,auto:false,dens:1,far:1,sd:1});
 if(!war)return{q:url?+url:low?0:coarse?1:2,level:null};
 const fixed=norm(url)||norm(saved),level=fixed||devicePick(low,coarse),p=P[level];
 Object.assign(QS,{on:true,level,auto:!fixed,dens:p.dens,far:p.far,sd:p.sd});
 return{q:p.q,level,auto:!fixed}
}
// textures shared by every battle get their sharpness back when the battle ends, so Hood looks as before
const shared=new Map();
function textures(o,out){for(const m of [].concat(o.material||[])){if(!m)continue;for(const k in m){const t=m[k];if(t&&t.isTexture)out.add(t)}if(m.uniforms)for(const k in m.uniforms){const t=m.uniforms[k]?.value;if(t&&t.isTexture)out.add(t)}}}
export function apply(view,choice,art={}){
 // every battle, any mode: let go of what it put on the graphics card when it ends (this changes nothing on screen)
 const keep=new Set();(function walk(o,d){if(!o||typeof o!=='object'||d>3)return;if(o.isTexture){keep.add(o);return}if(o.isObject3D||o.nodeType)return;for(const k in o)walk(o[k],d+1)})(art,0);view.qKeep=keep;
 const d=view.dispose.bind(view);view.dispose=()=>{release(view);d()};
 if(!choice||!choice.level||!QS.on)return;
 const p=P[choice.level];
 view.qLevel=choice.level;view.qAuto=!!choice.auto;
 // the scene's own easing would fight a level the player chose; Automatic below does that job by whole levels
 view.wu=-1e12;
 view.dpr=p.dpr;view.resize();
 const max=view.r.capabilities.getMaxAnisotropy?.()||1,a=Math.min(p.aniso,max),seen=new Set();
 view.s.traverse(o=>textures(o,seen));
 for(const t of seen){if(keep.has(t)&&!shared.has(t))shared.set(t,t.anisotropy);t.anisotropy=a}
 if(choice.auto)watch(view);
 window.__quality=()=>stats(view);
}
export function stats(view){const r=view?.r;if(!r)return null;const i=r.info;return{level:view.qLevel,auto:view.qAuto,dpr:view.pd,shadow:view.sun?.shadow.mapSize.x,taps:view.post?.taps||0,post:!!view.post,calls:i.render.calls,triangles:i.render.triangles,geometries:i.memory.geometries,textures:i.memory.textures,programs:i.programs?.length||0}}
// Automatic: when the picture stays slow, the next level down, while the battle goes on. It remembers for next time.
function watch(view){
 const v=view;let last=0,l=[],warm=0,bad=0;
 const tick=t=>{if(v.dead)return;v.qRaf=requestAnimationFrame(tick);if(last){const d=t-last;if(d>0&&d<250)l.push(d)}last=t;
  if(l.length<90)return;l.sort((a,b)=>a-b);const ms=l[l.length>>1];l=[];if(++warm<3)return;
  const cap=(v.constructor.base||0)>25,slow=ms>39||ms>27&&!cap&&!(ms>31.5&&ms<35.5);
  v.qMs=ms;if(!slow){bad=0;return}if(++bad<2)return;bad=0;drop(v)};
 v.qRaf=requestAnimationFrame(tick)
}
export function drop(v){
 const i=LEVELS.indexOf(v.qLevel);
 if(i<=0){if(v.pd>.85){v.dpr=Math.max(.8,v.pd*.82);v.resize()}return false}
 const n=LEVELS[i-1],p=P[n];v.qLevel=n;QS.sd=p.sd;QS.level=n;
 v.dpr=p.dpr;
 if(v.sun&&v.sun.shadow.mapSize.x>p.shadow){v.sun.shadow.mapSize.set(p.shadow,p.shadow);v.sun.shadow.map?.dispose();v.sun.shadow.map=null}
 if(v.post&&!p.taps){v.post.dispose();v.post=null;v.tried=1}else if(v.post&&p.taps<v.post.taps){v.post.taps=0;v.post.end.uniforms.aok.value=0}
 v.resize();wr('warQualityAuto',JSON.stringify({l:n,t:Date.now()}));return true
}
// Between battles: the ended battle lets go of every texture, the shared pictures too. Without this the old renderer
// stays tied to the shared pictures and keeps the whole old battle alive: about 17 MB more after every battle.
// The shared pictures are sent to the graphics card again by the next battle; they look the same.
export function release(v){
 cancelAnimationFrame(v.qRaf||0);
 const seen=new Set(),mats=new Set(),P=v.r?.properties;
 v.s?.traverse(o=>{textures(o,seen);for(const m of [].concat(o.material||[]))if(m)mats.add(m)});
 // textures a material only gets while it is prepared for the screen (noise, splat maps) are found in the renderer's copy
 for(const m of mats){const u=P?.get(m)?.uniforms;if(u)for(const k in u){const t=u[k]?.value;if(t&&t.isTexture)seen.add(t)}}
 for(const t of [v.post?.main?.depthTexture,v.sun?.shadow?.map?.texture])if(t)seen.add(t);
 for(const t of seen)t.dispose();
 for(const m of mats)m.dispose();
 for(const [t,a] of shared)t.anisotropy=a;shared.clear();
 v.r?.renderLists?.dispose();
 Object.assign(QS,{on:false,level:null,auto:false,dens:1,far:1,sd:1})
}
// The settings page: five choices, each says in plain words what it changes.
export function menu(tr,value,override,build){
 const fixed=norm(override),cur=fixed||norm(value)||'auto';
 const rows=[['auto',tr('Automatic','Automático'),tr('Picks for this device and steps down if the game slows','Elige según el equipo y baja si el juego va lento')],
  ['low',tr('Low','Bajo'),tr('Smoothest: plain picture, short shadows, less grass','Lo más fluido: imagen simple, sombras cortas, menos hierba')],
  ['medium',tr('Medium','Medio'),tr('Film look and soft shadows. Phones start here','Aspecto de cine y sombras suaves. Los teléfonos empiezan aquí')],
  ['high',tr('High','Alto'),tr('Full detail, ferns and crops cast shadows','Todo el detalle, helechos y cultivos con sombra')],
  ['ultra',tr('Ultra','Ultra'),tr('Most grass, longest shadows, sharpest ground. Fast computers','Más hierba, sombras más largas, suelo más nítido. Equipos rápidos')]];
 return '<h2>'+tr('Graphics','Gráficos')+'</h2><small>World War III · '+tr('Build ','Versión ')+build+'</small><p>'+(fixed?tr('The link sets the quality. Open it without q to choose here.','El enlace fija la calidad. Ábrelo sin q para elegir aquí.'):tr('Applies to the next battle.','Se aplica a la próxima batalla.'))+'</p><div class="ww3-options">'+
  rows.map(([v,name,help])=>'<button data-a="ww-quality" data-v="'+v+'" aria-pressed="'+(cur===v)+'" '+(fixed?'disabled':'')+'><b>'+name+'</b><small>'+help+'</small></button>').join('')+'</div><button data-a="close">'+tr('Back','Volver')+'</button>'
}
// what the player picked, stored as 0-3 like before (3 is Ultra), so older pages still read it
export function save(put,v){if(v==='auto'){put('warQuality',null);wr('warQualityAuto',null);return true}if(LEVELS.includes(v)){put('warQuality',String(LEVELS.indexOf(v)));return true}return false}
