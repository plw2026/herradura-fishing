import {fresh,step,alive,health,visible,order,stop,underCover,dig,buy,drone,smoke,dist,specs,hqs,held,clamp,DT,W,H,GOAL} from './sim.js';
import {View,colors} from './view.js';
const $=id=>document.getElementById(id);
const ico={
 sound:'M11 5 6 9H3v6h3l5 4V5z M15 9q3 3 0 6 M18 6q6 6 0 12',
 mute:'M11 5 6 9H3v6h3l5 4V5z M16 9l6 6m-6 0 6-6',
 guide:'M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1V5z M12 6v14',
 control:'M5 22V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0',raid:'M3 7h18v13H3z M9 7V4h6v3 M3 12h18m-10-1v3h2v-3',
 play:'M7 4v16l13-8z',menu:'M4 6h16M4 12h16M4 18h16',pause:'M8 5v14m8-14v14',
 fit:'M8 3H3v5m13-5h5v5m0 8v5h-5m-8 0H3v-5 M8 12h8m-4-4v8',
 rifle:'m4 4 8 5 8-5v5l-8 5-8-5z M4 14l8 5 8-5',
 engineer:'M4 20 15 9 M9 5l9 9 4-4-9-9z M2 18l4 4',
 medic:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
 tank:'M5 14h14a3 3 0 0 1 0 6H5a3 3 0 0 1 0-6z M5 14l2-4h9l2 4 M10 9V6h5v3m0-2h7m-16 10h1m4 0h1m4 0h1',
 group:'M3 6h8v5H3z M14 6h7v5h-7z M3 14h8v5H3z M14 14h7v5h-7z',
 drone:'M5 5l14 14M5 19 19 5 M5 2a3 3 0 1 0 .01 0M19 2a3 3 0 1 0 .01 0M5 16a3 3 0 1 0 .01 0M19 16a3 3 0 1 0 .01 0M10 10h4v4h-4z',
 smoke:'M6 19a4.5 4.5 0 0 1-.5-9A6.5 6.5 0 0 1 18 9a5 5 0 0 1 0 10zM6 10q3 0 3 3M14 11q1-2 4-2',
 dig:'M4 21h16M13 7l4-5 4 4-5 4-3-3zm1 2-5 6m-4-3 7 6-8 1z',
 base:'M2 11 12 3l10 8M5 10v11h14V10m-9 11v-7h4v7',
 stop:'M8 3h8l5 5v8l-5 5H8l-5-5V8zM9 9h6v6H9z',
 plus:'M12 4v16M4 12h16',back:'M3 3h13v4M3 3v18h13v-4M9 12h13m-4-4 4 4-4 4',
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="'+(k==='play'?'currentColor':'none')+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(k==='pause'?3.4:1.75)+'"><path d="'+ico[k]+'"/></svg>';
const set=(id,s)=>{if($(id)._content!==s){$(id).innerHTML=s;$(id)._content=s}};
const get=k=>{try{return localStorage.getItem('kw.ww3.'+k)}catch{return null}};
function put(k,v){try{if(v===null)localStorage.removeItem('kw.ww3.'+k);else localStorage.setItem('kw.ww3.'+k,v);return true}catch{return false}}
const embed=window.parent!==window&&new URLSearchParams(location.search).get('kw')==='1';
let es=(new URLSearchParams(location.search).get('lang')||get('lang')||navigator.language).startsWith('es');
let tracking=0;
let mode='control',level=1,sound=get('sound')!=='off',game=null,view=null,ids=[],paused=false,speed=1,tool='',target=null,tips='',toastTime=0,saveAt=0,renderId=0,flashed=false,acc=0,prev=0,tickUI=0;
const tr=(a,b)=>es?b:a;
const names=()=>({rifle:tr('Rifles','Fusileros'),engineer:tr('Engineers','Ingenieros'),medic:tr('Medics','Médicos'),tank:tr('Tank','Tanque')});
const textTime=t=>Math.floor(t/60).toString().padStart(2,0)+':'+Math.floor(t%60).toString().padStart(2,0);
const men=()=>game.army.filter(a=>!a.side);
const squad=()=>men().filter(a=>ids.includes(a.id));
const button=(key,t)=>'<button data-act="'+key+'">'+t+'</button>';
const say=(s,ms=2500)=>{set('notice',s);toastTime=performance.now()+ms};
const sBtn=(id,key,t)=>{set(id,icon(key));$(id).title=t;$(id).setAttribute('aria-label',t)};
let ac,noise,lastBang=0;
function initSound(){
 if(!sound)return;
 try{if(!ac){
  ac=new (window.AudioContext||window.webkitAudioContext)();
  noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
  let z=noise.getChannelData(0);for(let i=0;i<z.length;i++)z[i]=Math.random()*2-1
 }if(ac.state==='suspended')ac.resume().catch(()=>{})}catch{}
}
function effect(k='tap',pan=0){
 if(!sound||!ac||!noise)return;
 const t=ac.currentTime;
 if(k==='shot'&&t-lastBang<.085)return;
 if(k==='shot')lastBang=t;
 const burst=(f,sec,amp,delay=0,q=1)=>{
  const n=ac.createBufferSource(),b=ac.createBiquadFilter(),v=ac.createGain(),start=t+delay;
  n.buffer=noise;b.type='lowpass';b.frequency.value=f;b.Q.value=q;
  v.gain.setValueAtTime(amp,start);v.gain.exponentialRampToValueAtTime(.0001,start+sec);
  n.connect(b);b.connect(v);
  if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=clamp(pan,-1,1);v.connect(p);p.connect(ac.destination)}else v.connect(ac.destination);
  n.start(start,Math.random()*.08);n.stop(start+sec)
 };
 const ping=(f,d,vol,end=f)=>{const osc=ac.createOscillator(),v=ac.createGain();osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(end,t+d);v.gain.setValueAtTime(vol,t);v.gain.exponentialRampToValueAtTime(.0001,t+d);osc.connect(v);v.connect(ac.destination);osc.start(t);osc.stop(t+d)};
 if(k==='shot'){burst(1800,.115,.10);burst(940,.14,.095,.085);burst(820,.13,.085,.155)}
 else if(['boom','shell','missile'].includes(k)){burst(220,.9,.69);burst(1950,.25,.15);ping(100,.56,.105,30)}
 else if(k==='hiss')burst(3150,.78,.072);
 else if(k==='launch'){burst(650,.85,.12,0,5);ping(120,.84,.055,480)}
 else if(k==='capture'||k==='taken')ping(640,.24,.064,1040);
 else{burst(3100,.07,.068);ping(620,.064,.05,320)}
}
function readSave(){try{let o=JSON.parse(get('save'));if(o?.g?.version===3&&o.g.result===null&&Array.isArray(o.g.army))return o}catch{}return null}
function save(){
 if(!game||game.result!==null)return false;
 return put('save',JSON.stringify({g:game,ids,zoom:view.zoom,focus:view.focus}));
}
function landing(){
 document.documentElement.lang=es?'es':'en';
 set('lang',es?'EN':'ES');sBtn('sound',sound?'sound':'mute',sound?tr('Mute','Silencio'):tr('Enable sound','Activar sonido'));
 $('leave').hidden=!embed;sBtn('leave','back',tr('Games','Juegos'));
 set('mapName',tr('Isla Bruma  / Solo vs AI','Isla Bruma  / Contra la IA'));
 for(let m of ['control','raid']){$(m).setAttribute('aria-pressed',mode===m);set(m,icon(m)+(m==='control'?tr('Control','Control'):tr('Data raid','Incursión')))}
 set('brief',mode==='control'?tr('Hold any two sectors to score. First to 90 points wins the island.','Controla dos sectores para sumar puntos. Gana la isla al llegar a 90.'):tr('Recover the case at the crossroads and bring it back to your HQ before time runs out.','Recupera el maletín en el cruce y llévalo a tu base antes de que se agote el tiempo.'));
 set('diffLabel',tr('Difficulty','Dificultad'));
 set('levels',[tr('Easy','Fácil'),tr('Normal','Normal'),tr('Hard','Difícil')].map((s,i)=>'<button data-level="'+i+'" aria-pressed="'+(i===level)+'">'+s+'</button>').join(''));
 set('launch',icon('play')+tr('Deploy','Desplegar'));
 const saved=readSave();$('resume').hidden=!saved;
 set('resume',icon('play')+tr('Resume','Continuar')+(saved?' · '+textTime(Math.ceil(saved.g.left)):''));
 set('guide',icon('guide')+tr('How to play','Cómo jugar'));
}
$('lang').onclick=()=>{es=!es;put('lang',es?'es':'en');landing()};
$('sound').onclick=()=>{sound=!sound;put('sound',sound?'on':'off');initSound();effect();landing()};
$('leave').onclick=()=>{if(embed)parent.postMessage({type:'kw-ww3-exit'},location.origin)};
for(let m of ['control','raid'])$(m).onclick=()=>{mode=m;landing()};
$('levels').onclick=e=>{let b=e.target.closest('button');if(b){level=+b.dataset.level;landing()}};
function panel(title,html){
 $('panel').innerHTML='<div class="overline">WORLD WAR III</div><h2>'+title+'</h2>'+html;
 $('modal').hidden=false;$('panel').scrollTop=0;clearInput()
}
function closePanel(){$('modal').hidden=true;prev=performance.now()}
function guide(){
 const rows=es?[
 ['Control','Envía infantería a dos sectores. Cada captura tarda 5 s. Mantén dos sectores sin disputar para sumar 1 punto por segundo. Gana al llegar a 90 o tener más puntos al final.'],
 ['Incursión','Un soldado recoge el maletín. Selecciona al portador y pulsa Base para volver. Si cae su grupo, otro puede recogerlo.'],
 ['Órdenes','Toca un grupo azul abajo y luego el terreno, un enemigo o A, B o C. Todos selecciona tu ejército. Puedes dar órdenes en pausa. Arrastra para moverte y pellizca para acercarte.'],
 ['Apoyo','Recibes 2 suministros por segundo. Despliega refuerzos, humo o un dron. Las trincheras reducen el daño. Los ingenieros cavan más rápido. Los tanques no capturan.'],
 ['Rescate','Coloca a los médicos cerca del grupo herido. Pueden reanimar a un soldado durante 22 segundos si queda alguien en pie. En la base, todos recuperan salud.']
 ]:[
 ['Control','Move infantry onto any two sectors. A capture takes 5 seconds. Hold two uncontested sectors for 1 point per second. Reach 90 or lead when time runs out.'],
 ['Data raid','Move infantry to the case, then choose the carrier and tap Base to return. If the squad falls, another can recover the case.'],
 ['Orders','Pick a blue squad below, then tap the ground, an enemy or A, B or C. All selects your army. Drag to pan and pinch to zoom. Issue orders while paused.'],
 ['Support','Gain 2 supplies per second. Call reinforcements, smoke or a drone. Dig trenches to reduce damage. Engineers dig faster. Tanks cannot capture.'],
 ['Recovery','Place medics beside injured teams. They can revive a fallen soldier for 22 seconds if the squad survives. Return to HQ to repair or heal.'],
 ['Desktop','Use 1–9 to select, Shift to queue waypoints, WASD to pan, Space to pause and Esc for the menu.']
 ];
 panel(tr('Field guide','Guía de campo'),rows.map(([a,b])=>'<p><b>'+a+'</b> · '+b+'</p>').join('')+button('close',tr('Got it','Entendido')));
}
$('guide').onclick=guide;
function confirmNew(){
 if(readSave())panel(tr('Start over?','¿Empezar de nuevo?'),'<p>'+tr('Deploying replaces the saved battle on this device.','Al desplegar se reemplaza la partida guardada en este dispositivo.')+'</p>'+button('start',tr('New battle','Nueva partida'))+button('close',tr('Cancel','Cancelar')));
 else begin();
}
$('launch').onclick=confirmNew;
$('resume').onclick=()=>{const s=readSave();if(s)begin(s)};
function menu(){
 panel(tr('Battle paused','En pausa'),button('close',icon('play')+tr('Resume battle','Continuar'))+button('guide',tr('Field guide','Guía de campo'))+button('sound',icon(sound?'sound':'mute')+tr(sound?'Mute effects':'Enable sound',sound?'Silenciar efectos':'Activar sonido'))+button('save',tr('Save and exit','Guardar y salir'))+button('restart',tr('Restart battle','Reiniciar partida')));
}
function finish(){
 const g=game;put('save',null);
 const won=g.result===0,draw=g.result===2;
 const stats=[[tr('Mission time','Duración'),textTime(g.t)],[tr('Soldiers revived','Reanimados'),g.saves[0]],[tr('Drones deployed','Drones desplegados'),g.calls[0]],[tr('Enemy troops and vehicles downed','Bajas y vehículos neutralizados'),g.kills[0]]];
 let reason=g.mode==='raid'?(won?tr('Case delivered to headquarters.','Maletín entregado en la base.'):tr('Time expired before extraction.','Se acabó el tiempo.')):tr('Sector score','Puntos de control')+' · '+Math.round(g.pts[0])+' / '+Math.round(g.pts[1]);
 panel(draw?tr('Draw','Empate'):won?tr('Victory','Victoria'):tr('Defeat','Derrota'),'<p>'+reason+'</p>'+stats.map(([a,b])=>'<div class="stat">'+a+'<b>'+b+'</b></div>').join('')+button('start',tr('Play again','Revancha'))+button('home',tr('Main menu','Inicio')))
}
$('panel').onclick=e=>{
 let k=e.target.closest('button')?.dataset.act;if(!k)return;
 if(k==='close')closePanel();
 if(k==='save'){if(save())home();else panel(tr('Storage unavailable','Sin almacenamiento'),button('close',tr('Return','Regresar'))+button('home',tr('Exit without saving','Salir sin guardar')))}
 if(k==='start')begin();
 if(k==='guide')guide();
 if(k==='home')home();
 if(k==='sound'){sound=!sound;put('sound',sound?'on':'off');initSound();effect();menu()}
 if(k==='restart')panel(tr('Restart battle?','¿Reiniciar partida?'),button('start',tr('Restart','Reiniciar'))+button('close',tr('Cancel','Cancelar')));
};
function begin(saved=null){
 cancelAnimationFrame(renderId);closePanel();initSound();effect();clearInput();
 $('front').hidden=true;$('battle').hidden=false;$('intake').hidden=true;
 game=saved?.g||fresh(mode,level,Math.floor(Math.random()*1e8));level=game.level;mode=game.mode;
 ids=saved?.ids||[game.army[0].id];paused=false;speed=1;tool='';target=null;
 view=new View($('map'),$('mini'));view.zoom=saved?.zoom||1;
 view.look(saved?.focus||{x:view.w/view.h<.95?480:740,y:490},true);
 flashed=!!saved;acc=0;tickUI=0;prev=performance.now();saveAt=game.t+6;set('notice','');
 sBtn('menu','menu',tr('Battle menu','Menú'));sBtn('fit','fit',tr('Reset camera','Centrar'));
 $('more').ariaLabel=tr('Zoom in','Acercar');$('less').ariaLabel=tr('Zoom out','Alejar');
 set('us',tr('Allies','Aliados'));set('them',tr('Enemy','Enemigo'));
 set('rule',mode==='raid'?tr('Case / HQ','Caja / Base'):tr('First to 90','Hasta 90'));
 hud();save();loop(prev)
}
function home(){
 cancelAnimationFrame(renderId);clearInput();closePanel();game=null;view=null;$('battle').hidden=true;$('front').hidden=false;landing()
}
function select(a,center=false,add=false){
 if(!a)return;
 ids=add?(ids.includes(a.id)?ids.filter(n=>n!==a.id):ids.concat(a.id)):[a.id];
 if(!ids.length)ids=[a.id];
 tracking=center&&a.path.length?a.id:0;if(center)view.look(a);tool='';target=null;$('intake').hidden=true;effect();hud()
}
function go(p,append=false,enemy=0){
 tracking=0;
 if(!squad().length){say(tr('Choose a squad or call reinforcements','Elige un grupo o pide refuerzos'));return}
 const group=squad();let done=false;
 const sector=game.mode==='control'&&game.points.find(a=>a===p);
 const blocked=sector?men().filter(a=>!group.includes(a)).map(a=>a.path.at(-1)||a).filter(q=>dist(q,p)<95):[];
 for(let [i,a] of group.entries()){
   const angle=i*2.4,r=group.length===1?0:Math.min(73,34*Math.sqrt(i));
   let dest={x:p.x+r*Math.cos(angle),y:p.y+r*Math.sin(angle)};
   if(sector){
    const choices=[[0,0],[-54,32],[42,44],[-6,-59],[-59,-36],[52,-45],[3,65],[-69,0],[64,0],[0,-35]].map(([x,y])=>({x:x+p.x,y:y+p.y}));
    dest=choices.find(q=>blocked.every(b=>dist(q,b)>48))||choices[i];blocked.push(dest);
   }
   if(order(game,a,dest,append,enemy))done=true
 }
 if(!done){say(tr('Path blocked. Choose another spot.','Camino bloqueado. Elige otro punto.'));return}
 if(view.w/view.h<1||view.zoom>1.2||view.h<=500)tracking=group[0].id;
 flashed=true;view.emit({kind:'ping',x:p.x,y:p.y});effect();hud()
}
function setTool(k){
 if(k==='drone'&&game.droneCd[0]>0){say(tr('Drone available in ','Dron disponible en ')+Math.ceil(game.droneCd[0])+' s');return}
 if(game.cash[0]<(k==='drone'?30:15)){say(tr('Waiting for supplies','Esperando suministros'));return}
 tool=k===tool?'':k;target=null;effect();hud()
}
function action(k){
 if(!game)return;
 $('intake').hidden=true;
 if(['drone','smoke'].includes(k)){setTool(k);return}
 tool='';target=null;
 const a=squad();if(!a.length)return;
 if(k==='stop'){tracking=0;a.forEach(u=>stop(game,u));say(tr('Holding position','Mantener posición'))}
 if(k==='dig'){
   if(a.every(u=>u.kind==='tank')){say(tr('Select infantry or engineers to build a trench.','Elige infantería o ingenieros para cavar.'));return}
   const success=a.map(u=>dig(game,u)).filter(Boolean).length;
   say(success?tr('Digging in · stay here for cover','Cavando · permanece aquí para cubrirte'):tr('Use infantry on clear ground with 8–15 supplies.','Usa infantería en terreno libre con 8–15 suministros.'))
 }
 if(k==='base'){go(hqs[0]);if(!tracking)view.look(hqs[0])}
 effect();hud()
}
function issueAt(p,append=false){
 $('intake').hidden=true;
 if(tool){
  const ok=tool==='drone'?drone(game,0,p):smoke(game,0,p);
  if(ok){say(tool==='drone'?tr('Drone inbound · three passes','Dron en camino · tres pasadas'):tr('Smoke screen · 8 seconds','Cortina de humo · 8 segundos'));tool='';target=null;flashed=true}
  else say(tr('Support unavailable','Apoyo no disponible'));
  hud();return;
 }
 const threshold=Math.max(37,21/view.scale);
 const hit=game.army.filter(a=>visible(game,a)).map(a=>[a,Math.min(dist(a,p),dist({x:a.x,y:a.y-36-10/view.scale},p))]).filter(([,d])=>d<threshold).sort((a,b)=>a[1]-b[1])[0]?.[0];
 const sector=game.mode==='control'&&game.points.find(t=>dist(view.sector(t),p)<Math.max(28,22/view.scale));
 if(sector){go(sector,append);return}
 if(hit){if(!hit.side)select(hit,false,append);else go(hit,append,hit.id);return}
 go(p,append)
}
function plan(){
 const g=game;
 if(!g||g.result!==null)return;
 paused=!paused;effect();if(paused)save();hud()
}
function hud(){
 const g=game;if(!g)return;
 ids=ids.filter(id=>g.army.some(a=>a.id===id));
 const ours=men(),sel=squad(),s=sel[0],raid=mode==='raid',our=held(g,0),their=held(g,1);
 const v=n=>String(Math.floor(n+.000001));
 set('clock',textTime(Math.ceil(g.left)));
 set('ourPts',raid?(g.raider?'1/2':'0/2'):v(g.pts[0]));set('theirPts',raid?String(g.army.filter(a=>a.side).length):v(g.pts[1]));
 $('ourBar').style.width=(raid?g.pts[0]*50:g.pts[0]/GOAL*100)+'%';$('theirBar').style.width=(raid?g.left/210*100:g.pts[1]/GOAL*100)+'%';
 set('them',raid?tr('Squads','Grupos'):tr('Enemy','Enemigo'));
 set('speed',speed+'×');sBtn('pause',paused?'play':'pause',paused?tr('Resume','Continuar'):tr('Plan orders','Pausa táctica'));
 $('pause').style.color=paused?'var(--gold)':'';
 set('tabs',raid?button('case',icon('raid')+(g.raider?tr('Carrier','Portador'):tr('Case','Maletín')))+button('base',icon('base')+'HQ'):g.points.map((p,i)=>'<button data-act="'+i+'" style="--t:'+(p.fight?'#ffd476':colors[p.own]||'#eee9d9')+'">'+p.tag+(p.fight?'<b>!</b>':p.bar?'<b>'+Math.floor(p.bar*100)+'%</b>':'')+'</button>').join(''));
 let msg='';
 if(!flashed&&game.t<20)msg=raid?tr('Tap Case to send your squad.','Toca Maletín para avanzar.'):tr('Tap A, B or C to send selected troops.','Toca A, B o C para avanzar.');
 else if(raid)msg=g.raider?(sel.some(u=>u.id===g.raider&&u.path.length&&dist(u.path.at(-1),hqs[0])<103)?tr('Returning to HQ · protect the carrier','Regresando a HQ · protege al portador'):tr('Case secured. Tap Carrier, then HQ.','Maletín asegurado. Toca Portador y luego HQ.')):tr('Move infantry to the case.','Lleva a la infantería al maletín.');
 else if(our>=2)msg=tr('Holding '+our+' sectors   ·   +1 point / sec','Controlas '+our+' sectores   ·   +1 punto / s');
 else if(their>=2)msg=tr('Enemy scoring   ·   Contest a red sector','El enemigo suma   ·   Disputa un sector rojo');
 else msg=tr('Hold 2 sectors   ·   '+our+' secured','Controla 2 sectores   ·   '+our+' en tu poder');
 if(s?.kind==='tank'&&sel.length===1&&!raid&&game.t<12)msg=tr('Tanks support infantry. Only troops capture.','Los tanques apoyan. Solo la infantería captura.');
 if(!sel.length)msg=ours.length?tr('Choose a squad below','Elige un grupo abajo'):tr('Call reinforcements to continue','Pide refuerzos para continuar');
 if(paused)msg=tr('PAUSED   ·   Give orders, then tap play','PAUSA   ·   Da órdenes y pulsa continuar');
 if(tool)msg=(tool==='drone'?tr('Drone','Dron'):tr('Smoke','Humo'))+tr('   ·   Tap target or tap the tool to cancel','   ·   Toca un punto o pulsa otra vez para cancelar');
 set('tips',msg);
 const act=[['drone',tr('Drone','Dron'),g.droneCd[0]>0?Math.ceil(g.droneCd[0])+'s':'30'],['smoke',tr('Smoke','Humo'),'15'],['dig',tr('Dig','Cavar'),s?.kind==='engineer'?'8':'15'],['stop',tr('Hold','Alto'),''],['base',tr('Base','Base'),'']];
 set('tools',act.map(([k,t,n])=>'<button data-act="'+k+'" class="'+(tool===k?'active':'')+'">'+icon(k)+'<span>'+t+(n?' <small>'+n+'</small>':'')+'</span></button>').join(''));
 const key=es+':'+ours.map(a=>a.id).join('-')+':'+ids.join('.');
 if($('squads').dataset.key!==key){
  const offset=$('squads').scrollLeft;
  $('squads').dataset.key=key;
  $('squads').innerHTML='<button class="group" data-id="all">'+icon('group')+tr('All','Todos')+'</button>'+ours.map(a=>'<button class="'+(ids.includes(a.id)?'active':'')+'" data-id="'+a.id+'" title="'+names()[a.kind]+'">'+icon(a.kind)+'<strong>'+a.name+'</strong><small id="s'+a.id+'"></small><i><b id="h'+a.id+'"></b></i></button>').join('');
  $('squads').scrollLeft=offset;
  if(sel.length===1){let node=$('squads').querySelector('.active');if(node)node.scrollIntoView({inline:'nearest',block:'nearest'})}
 }
 for(let a of ours){
  set('s'+a.id,a.id===g.raider?tr('Carrier','Portador'):a.build?tr('Digging','Cavando'):a.path.length?tr('Moving','En ruta'):underCover(g,a)?tr('In cover','Cubierto'):a.kind==='tank'?tr('Tank','Tanque'):names()[a.kind]+' '+alive(a));
  $('h'+a.id).style.width=health(a)*100+'%';
 }
 set('recruit',icon('plus')+'<span>'+tr('Deploy','Refuerzo')+'</span><small>'+Math.floor(g.cash[0])+' '+tr('SUP','SUM')+'</small>');
 if(!$('intake').hidden)shop()
}
function shop(){
 set('intake','<div class="overline">'+tr('Reinforcements','Refuerzos')+' · '+men().length+'/10</div>'+Object.entries(names()).map(([k,n])=>button(k,icon(k)+n+' <b>'+specs[k].price+'</b>')).join('')+button('cancel',tr('Close','Cerrar')));
}
$('recruit').onclick=()=>{tool='';target=null;$('intake').hidden=!$('intake').hidden;shop();hud()};
$('intake').onclick=e=>{
 const k=e.target.closest('button')?.dataset.act;if(!k)return;
 if(k==='cancel'){$('intake').hidden=true;return}
 const u=buy(game,0,k);
 if(!u){say(men().length>=10?tr('10 squad limit','Máximo de 10 grupos'):tr('Insufficient supplies','Faltan suministros'));return}
 select(u,true);say(u.name+tr(' deployed at HQ',' en la base'))
};
$('squads').onclick=e=>{
 const id=e.target.closest('button')?.dataset.id;
 if(id==='all'){tracking=0;ids=men().map(a=>a.id);tool='';target=null;effect();hud();return}
 if(id)select(men().find(a=>a.id===+id),true,e.shiftKey)
};
$('tools').onclick=e=>{const k=e.target.closest('button')?.dataset.act;if(k)action(k)};
$('tabs').onclick=e=>{
 let k=e.target.closest('button')?.dataset.act;if(k===undefined)return;
 if(k==='case'&&game.raider){select(men().find(u=>u.id===game.raider),true);return}
 const p=k==='base'?hqs[0]:k==='case'?game.intel:game.points[+k];
 if(tool){tracking=0;issueAt(p);view.look(p)}else{go(p,e.shiftKey);if(!tracking)view.look(p)}
};
$('pause').onclick=plan;$('speed').onclick=()=>{speed=speed===1?2:speed===2?.5:1;hud()};$('menu').onclick=menu;
$('fit').onclick=()=>{tracking=0;view.zoom=1;view.look({x:800,y:500});view.bounds()};
$('more').onclick=()=>view.magnify(1.4);$('less').onclick=()=>view.magnify(1/1.4);
let pointers=new Map(),keys=new Set(),gesture=false;
function clearInput(){tracking=0;keys.clear();pointers.clear();gesture=false;target=null}
const field=$('map');
field.oncontextmenu=e=>e.preventDefault();
field.onpointerdown=e=>{
 if(!game)return;
 field.setPointerCapture(e.pointerId);initSound();
 if(!pointers.size)gesture=false;
 pointers.set(e.pointerId,{x:e.offsetX,y:e.offsetY,sx:e.offsetX,sy:e.offsetY});
 if(pointers.size>1){gesture=true;target=null}
};
field.onpointermove=e=>{
 if(!game)return;
 const p=pointers.get(e.pointerId),x=e.offsetX,y=e.offsetY;
 if(!p){if(tool&&e.pointerType==='mouse')target={...view.pos(x,y),type:tool};return}
 if(Math.hypot(p.sx-x,p.sy-y)>6)gesture=true;
 if(!gesture)return;tracking=0;
 if(pointers.size===1)view.pan(x-p.x,y-p.y);
 else if(pointers.size===2){
  const q=[...pointers.values()].find(a=>a!==p);
  const ratio=dist(q,{x,y})/Math.max(1,dist(p,q));
  view.magnify(ratio,(q.x+x)/2,(q.y+y)/2);view.pan((x-p.x)/2,(y-p.y)/2)
 }
 p.x=x;p.y=y;target=null
};
field.onpointerup=e=>{
 if(!pointers.has(e.pointerId))return;
 pointers.delete(e.pointerId);
 if(!gesture&&game){if(!$('intake').hidden){$('intake').hidden=true;return}issueAt(view.pos(e.offsetX,e.offsetY),e.shiftKey)}
};
field.onpointercancel=clearInput;
field.onlostpointercapture=e=>{if(pointers.has(e.pointerId))clearInput()};
field.addEventListener('wheel',e=>{e.preventDefault();tracking=0;view?.magnify(Math.exp(-e.deltaY*.0014),e.offsetX,e.offsetY)},{passive:false});
$('mini').onpointerdown=e=>{tracking=0;const r=$('mini').getBoundingClientRect();view.look({x:W*(e.clientX-r.left)/r.width,y:H*(e.clientY-r.top)/r.height})};
window.addEventListener('resize',()=>{clearInput();view?.resize()});
window.addEventListener('blur',clearInput);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('modal').hidden&&game?.result==null){closePanel();return}
 if(!game||!$('modal').hidden||game.result!==null)return;
 if(e.key==='Escape'){if(tool||!$('intake').hidden){tool='';target=null;$('intake').hidden=true;hud()}else menu();return}
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)plan();return}
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 keys.add(e.code);if(e.repeat)return;
 if(e.key>='1'&&e.key<='9')select(men()[+e.key-1],true,e.shiftKey);
 if(e.key==='0'){ids=men().map(a=>a.id);hud()}
});
document.addEventListener('keyup',e=>keys.delete(e.code));
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&game&&game.result===null){clearInput();paused=true;save();hud()}prev=performance.now()
});
window.addEventListener('pagehide',save);
window.addEventListener('message',e=>{if(embed&&e.origin===location.origin&&e.source===parent&&e.data?.type==='kw-ww3-hide'){save();home()}});
function events(){
 for(let a of game.events.splice(0)){
  if(['shot','shell','missile','boom','aid','deploy','track'].includes(a.kind))view.emit(a);
  if(['shot','shell','missile','boom','capture','launch','hiss','taken'].includes(a.kind))effect(a.kind,(a.x-view.focus.x)*view.scale/view.w);
  if(a.kind==='lost'&&!a.side)say(a.name+tr(' lost · deploy reinforcements',' fuera · pide refuerzos'));
  if(a.kind==='launch'&&a.side)say(tr('Enemy drone approaching · move out of the red circle','Dron enemigo · sal del círculo rojo'));
  if(a.kind==='capture')say((a.side?tr('Enemy seized ','El enemigo tomó '):tr('Sector secured · ','Sector asegurado · '))+a.tag,1700);
  if(a.kind==='taken'){select(men().find(u=>u.id===game.raider));say(tr('Case recovered · return to HQ','Maletín recuperado · vuelve a HQ'))}
  if(a.kind==='drop')say(tr('Case dropped · recover it','Maletín perdido · recupéralo'))
 }
}
function loop(t){
 if(!game)return;
 const elapsed=clamp((t-prev)/1000,0,.15);prev=t;
 if(!$('modal').hidden){renderId=requestAnimationFrame(loop);return}
 const dt=paused?0:elapsed*speed;
 acc+=dt;while(acc>=DT&&game.result===null){
  if(acc<DT*2)view.previous=new Map(game.army.map(({id,x,y,face,aim,walk})=>[id,{x,y,face,aim,walk}]));
  step(game);acc-=DT
 }
 view.fraction=clamp(acc/DT,0,1);
 if(game.events.length)events();
 let dx=+keys.has('KeyA')-keys.has('KeyD'),dy=+keys.has('KeyW')-keys.has('KeyS');
 if(dx||dy){tracking=0;view.pan(dx*elapsed*600,dy*elapsed*600)}
 if(tracking&&dt){
  const u=game.army.find(v=>v.id===tracking);
  if(u?.path.length){
   const p=u.path[0],f=Math.min(.5,80/(dist(u,p)||1));
   view.look({x:u.x+f*(p.x-u.x),y:u.y+f*(p.y-u.y)})
  }else tracking=0
 }
 if(t>toastTime)set('notice','');
 if(t>=tickUI||game.result!==null){hud();tickUI=t+116}
 view.draw(game,ids,dt,elapsed,target);
 if(game.t>=saveAt){save();saveAt=game.t+7}
 if(game.result!==null){finish();return}
 renderId=requestAnimationFrame(loop)
}
document.querySelector('.dust').innerHTML=Array.from({length:25},()=>'<i style="left:'+Math.random()*92+'%;top:'+(64+Math.random()*44)+'%;animation-delay:-'+Math.random()*8+'s"></i>').join('');
landing();
