import * as T from '../vendor/three.module.js';
import {names,clamp,createGame,advance,frame,blendFrame,DT} from './match.mjs?v=3';
import {arena} from './stadium.mjs?v=3';
import {connect,code} from './online.mjs?v=3';
import {enable,quiet,sound,drive} from './audio.mjs?v=1';

const root=document.getElementById('v-soccer'),$=s=>root.querySelector(s);
const es=()=>document.documentElement.lang.startsWith('es');
const t=(a,b)=>es()?b:a;
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch=matchMedia('(any-pointer:coarse)').matches;
const face=i=>'<img draggable="false" alt="" src="art/'+names[i].toLowerCase()+'.webp?v=2">';
const paths={
 back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',volume:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',silent:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6l-6 6',
 play:'M6 4l13 8-13 8z',pause:'M8 5v14M16 5v14',exit:'M5 5l14 14M19 5L5 19',
 solo:'M16 21v-2a5 5 0 0 0-5-5H8a5 5 0 0 0-5 5v2M13.5 7a4 4 0 1 0-8 0 4 4 0 0 0 8 0M17 4l4 4-4 4',
 local:'M4 5h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V7q0-2 2-2zM12 5v13M6 11h2m-1-1v2m9-1h1',
 online:'M4 4h8v17H4zM15 3h5v16h-5M8 18h.1',
 bolt:'M14 2L4 14h7l-1 8 10-13h-7z',cup:'M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 15v5M8 21h8',
 again:'M3 12a9 9 0 1 1 3 6M3 6v6h6',check:'M4 12l5 5L20 6',move:'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'" fill="'+(['bolt','play'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const b=(action,label,cls='',attr='')=>'<button type="button" data-ms="'+action+'" class="'+cls+'" '+attr+'>'+label+'</button>';
const pressed=x=>'aria-pressed="'+!!x+'"';
const imgButton=(action,label,ic)=>b(action,icon(ic),'msIcon','aria-label="'+label+'" title="'+label+'"');
const audioBtn=()=>imgButton('sound',muted?t('Turn sound on','Activar sonido'):t('Mute','Silenciar'),muted?'silent':'volume');
const back=()=>b('menu',icon('back')+t('Menu','Menú'),'msBack');
const team=i=>i?t('Orange','Naranja'):t('Blue','Azul');
const port=()=>root.clientHeight>root.clientWidth*1.16;
let config={ids:[0,1],mode:'solo',squad:false,hard:false},pick=0,phase='off',muted=false,ui,match,connection,stage,renderer;
let raf,token=0,t0,acc,now=0,oldDigit=9,history=[],film=[],lastFilm=0,remote={},lastMsg=0,remoteAt=0,from,to,roundWins=[0,0],quality=1,perfTime=0,frames=0;
const held=new Set(),contacts=new Map();
const sticks=[{x:0,z:0},{x:0,z:0}],burst=[false,false];
let padEls=[],queued=[false,false],remoteBoost=false,padH=0;
try{muted=localStorage.getItem('kw.soccer.quiet')==='1'}catch{}
function clear(){
 held.clear();contacts.clear();burst.fill(false);queued=[false,false];
 for(let j=0;j<2;j++){
  sticks[j]={x:0,z:0};
  const q=padEls[j];if(q){q.nub.style.transform='';q.shot.classList.remove('active')}
 }
}
function stop(){
 token++;cancelAnimationFrame(raf);quiet();clear();padEls=[];stage?.dispose();stage=null;
 if(renderer){renderer.domElement.hidden=true;renderer.renderLists.dispose()}
 match=null;film=[];history=[];remote={};remoteBoost=false;from=to=null;
}
function leave(){connection?.leave();connection=null}
function layer(mode,html){
 phase=mode;root.dataset.screen=mode;ui.innerHTML=html;ui.scrollTop=0;
}
function modal(mode,content){layer(mode,'<div class="msScrim"><div class="msCard">'+content+'</div></div>')}
const teamBadge=i=>'<div class="msCaptain msT'+i+'">'+face(config.ids[i])+'<div><small>'+team(i)+'</small><b>'+names[config.ids[i]]+'</b></div></div>';
const pairing=()=>'<div class="msPair">'+teamBadge(0)+'<em>VS</em>'+teamBadge(1)+'</div>';
function menu(keep=false){
 const old=keep?$('.msPanel')?.scrollTop:0,y=keep?ui.scrollTop:0;
 if(!keep){leave();stop();roundWins=[0,0]}
 const {mode,squad,hard,ids}=config;
 const types=[['solo',t('Solo','Individual')],['local',t('1 screen','1 pantalla')],['online',t('2 phones','2 teléfonos')]];
 const modeText=mode==='solo'?t('You play blue against the computer.','Juegas con el azul contra la compu.'):mode==='local'?t('Two players on the same screen.','Dos jugadores en la misma pantalla.'):t('Play a friend with a six-digit code.','Juega con un amigo usando un código de 6 dígitos.');
 const choose=(label,items)=>'<div class="msSelect"><small>'+label+'</small>'+items+'</div>';
 const seg=(k,l,on)=>b(k,l,'',pressed(on));
 const teamSlot=j=>b('captain'+j,face(ids[j])+'<div><small>'+team(j)+' · '+(j===1&&mode==='solo'?'CPU':'P'+(j+1))+'</small><b>'+names[ids[j]]+'</b></div>','msCaptain msT'+j,pressed(pick===j));
 layer('menu','<div class="msLobby"><div class="msCover"><div class="msNav">'+b('back',icon('back')+t('Games','Juegos'),'msBack')+audioBtn()+'</div>'+
 '<div class="msTitle"><small>KIKE WORLD &nbsp; / &nbsp; COSTA RICA</small><h1>MOTO <em>SOCCER</em></h1><div><i></i>'+t('First to 3','Primero a 3')+' <span>·</span> 90 s <span>·</span> '+t('Golden goal','Gol de oro')+'</div></div></div>'+
 '<div class="msPanel"><div class="msChoices"><h2>'+t('Kickoff','Partida')+'</h2><div class="msTabs">'+types.map(([m,label])=>b(m,icon(m)+label,'',pressed(mode===m))).join('')+'</div><p class="msInfo">'+modeText+'</p>'+
 '<div class="msPair">'+teamSlot(0)+'<em>VS</em>'+teamSlot(1)+'</div>'+
 '<small class="msPick">'+t('Choose a rider','Elige piloto')+' <span> / '+team(pick)+'</span></small><div class="msRoster">'+names.map((n,i)=>{
  const j=ids.indexOf(i);
  return b('rider'+i,face(i)+'<b>'+n+'</b>'+(j<0?'':'<i>'+(j+1)+'</i>'),'msKid msT'+j,pressed(j>=0));
 }).join('')+'</div>'+
 choose(t('Teams','Equipos'),seg('one','1 vs 1',!squad)+seg('two','2 vs 2',squad))+
 (mode==='solo'?choose(t('Rival','Rival'),seg('easy',t('Rookie','Fácil'),!hard)+seg('pro','Pro',hard)):'')+
 (squad?'<p class="msInfo">'+t('One computer teammate on each side.','Un compañero de la compu por equipo.')+'</p>':'')+
 '<div class="msFoot">'+b(mode==='online'?'phones':'play',(mode==='online'?t('Match room','Sala de juego'):t('Play now','Jugar ahora'))+icon('next'),'msPrimary')+'</div></div></div></div>');
 if(keep){$('.msPanel').scrollTop=old||0;ui.scrollTop=y||0}
}
const helpRow=(ic,title,txt)=>'<div class="msHint">'+icon(ic)+'<div><b>'+title+'</b><p>'+txt+'</p></div></div>';
function brief(){
 const shared=config.mode==='local';
 const user=connection&&!connection.host?1:0;
 const arrows=t('Arrows','Flechas');
 const hints=shared?'P1 · WASD + '+t('Space','Espacio')+' &nbsp; / &nbsp; P2 · '+arrows+' + Enter':arrows+' / WASD + '+t('Space','Espacio');
 modal('brief','<small>'+(config.squad?'2 vs 2':'1 vs 1')+' &nbsp; / &nbsp; 90 s</small>'+pairing()+'<h2>'+t('First to 3','Primero a 3')+'</h2>'+
 helpRow('move',shared?t('Each rider gets a stick','Una palanca por piloto'):t('You ride as ','Tu piloto es ')+names[config.ids[user]],
 t('Steer into the ball. Score in the opposite color goal. The yellow arrow shows where your hit will go.','Maneja hacia el balón. Anota en la portería del otro color. La flecha amarilla muestra a dónde irá tu tiro.'))+
 helpRow('bolt','Turbo',t('Tap to dash. With no steering, turbo aims at the ball.','Toca para acelerar. Sin girar, el turbo apunta al balón.'))+
 '<div class="msKeys">'+(touch?t('Left thumb steers, right thumb turbo. Works standing up or sideways.','Pulgar izquierdo gira, pulgar derecho turbo. Funciona de pie o de lado.'):hints)+'</div>'+
 '<div class="msButtons">'+back()+b('ready',t('Kick off','¡Vamos!')+icon('play'),'msPrimary')+'</div>');
}
function phones(){
 modal('phones','<small>MOTO SOCCER &nbsp; / &nbsp; ONLINE</small><h2>'+t('Two phones','Dos teléfonos')+'</h2>'+pairing()+
 '<p>'+t('Blue picks the teams and creates a room. Orange joins with the code.','Azul elige los equipos y crea la sala. Naranja ingresa el código para unirse.')+'</p>'+
 b('host',t('Create room','Crear sala'),'msPrimary')+'<div class="msOr">'+t('OR','O')+'</div>'+
 '<input inputmode="numeric" type="text" maxlength="6" autocomplete="off" placeholder="000000" aria-label="'+t('Room code','Código de sala')+'">'+
 '<div class="msButtons">'+back()+b('join',t('Join','Unirme')+icon('next'))+'</div>');
}
function waiting(msg){modal('waiting','<div class="msSpinner"></div><p>'+msg+'</p>'+back())}
function problem(msg){leave();stop();modal('error','<small>MOTO SOCCER</small><h2>'+msg+'</h2><div class="msButtons">'+back()+b('retry',t('Try again','Reintentar'),'msPrimary')+'</div>')}
function disconnected(){problem(t('Connection lost','Se perdió la conexión'))}
function network(host,key){
 modal('pair','<small>'+t('Match code','Código de partida')+'</small><h2 class="msCode">'+key+'</h2><div class="msSpinner"></div><p id="msStatus">'+t('Connecting…','Conectando…')+'</p>'+back());
 connection=connect(host,key,config,{
  status(ok){const q=$('#msStatus');if(q)q.textContent=ok?t('Waiting for the other rider…','Esperando al otro piloto…'):t('Connecting to the stadium…','Conectando al estadio…')},
  paired(c){config=c;brief()},
  prepare,start:begin,failed:disconnected,
  input(cmd){remote=cmd;remoteBoost||=cmd.boost;remoteAt=performance.now()},
  snapshot(p){
   if(phase!=='play'||!match)return false;
   const old=match.phase,hits=match.riders.map(r=>r.impact);
   if(!receiveSnapshot(match,p))return false;
   lastMsg=performance.now();
   if(old!==match.phase){
    if(match.phase==='goal')event('goal',match.goal);
    if(match.phase==='live'){match.kicktime=0;event('go')}
    if(match.phase==='kickoff'){history=[];film=[]}
   }
   match.riders.forEach((r,i)=>{if(hits[i]<r.impact)event('hit',i)});
   from=old===match.phase?to:null;to=frame(match);
   return true;
  }
 });
}
import {receive as receiveSnapshot} from './online.mjs?v=3';
function resize(){
 const w=root.clientWidth,h=root.clientHeight;
 if(!renderer||!w||!h)return;
 renderer.setPixelRatio(Math.min(1.7,devicePixelRatio||1,Math.sqrt(2050000/(w*h)))*quality);
 renderer.setSize(w,h,false);
}
new ResizeObserver(()=>{resize();clear();padH=0}).observe(root);
async function prepare(){
 stop();const ticket=token;
 waiting(t('Lighting the stadium…','Encendiendo el estadio…'));
 await new Promise(done=>requestAnimationFrame(done));
 if(ticket!==token)return;
 try{
  if(!renderer){
   renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
   renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
   root.prepend(renderer.domElement);
   renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(stage)problem(t('Graphics paused','Gráficos en pausa'))});
  }
  quality=1;resize();match=createGame(config);stage=arena(renderer,match,reduce);
  drawScene(frame(match),0);
  if(connection){waiting(t('Waiting for kickoff…','Esperando el inicio…'));connection.loaded()}
  else begin();
 }catch(e){console.error('Moto Soccer',e);problem(t('3D unavailable','3D no disponible'))}
}
function pad(j){
 return '<div class="msPad msT'+j+'" data-pad="'+j+'"><div class="msStick" data-stick="'+j+'" role="group" aria-label="'+team(j)+'"><i></i></div>'+
 '<button data-boost="'+j+'" aria-label="Turbo '+team(j)+'" class="msShot">'+icon('bolt')+'<span>Turbo</span></button></div>';
}
let hud;
function begin(){
 previousHUD=toast='';until=0;
 const shared=config.mode==='local',seat=connection&&!connection.host?1:0;
 const score=j=>'<div class="msScore msT'+j+'">'+face(config.ids[j])+'<div><small>'+team(j)+'</small><b>'+names[config.ids[j]]+'</b></div><strong>0</strong></div>';
 layer('play','<div class="msHud '+(shared?'msShared':'msSingle')+'">'+
 '<div class="msBoard">'+score(0)+'<div class="msClock"></div>'+score(1)+'</div>'+
 '<div class="msTools">'+audioBtn()+imgButton(connection?'leave':'pause',connection?t('Exit','Salir'):t('Pause','Pausa'),connection?'exit':'pause')+'</div>'+
 '<div class="msMessage"></div><div class="msStatusBar"></div><div class="msPads">'+(shared?pad(0)+pad(1):pad(seat))+'</div></div>');
 hud={clock:$('.msClock'),message:$('.msMessage'),banner:$('.msStatusBar'),nums:root.querySelectorAll('.msScore strong')};
 padEls=[];padH=0;
 for(const node of root.querySelectorAll('[data-pad]')){
  const j=Number(node.dataset.pad);
  padEls[j]={base:node.querySelector('.msStick'),nub:node.querySelector('i'),shot:node.querySelector('.msShot'),label:node.querySelector('.msShot span')};
 }
 t0=lastMsg=performance.now();acc=now=perfTime=frames=lastFilm=0;oldDigit=-1;
 renderer.domElement.hidden=false;
 updateHUD();drawScene(frame(match),0);
 raf=requestAnimationFrame(loop);
}
let toast='',until=0,previousHUD='';
function event(k,j){
 if(k==='goal'){
  film=history.slice();film.push(frame(match));quiet();sound('goal');clear();
 }else if(k==='go'){history=[];film=[];toast='';sound('go')}
 else if(k==='end'||k==='overtime')return;
 else {
  if(k==='boost'||k==='hit'||k==='smash'||k==='save'){
   const p=match.riders[j],b=match.ball;
   stage.burst(k==='boost'?p.x:b.x,k==='boost'?p.z:b.z,p.team);
   if(k==='smash'||k==='save'){toast=(k==='smash'?t('Power shot','Cañonazo'):t('Save','Atajada'))+' · '+names[p.id];until=now+.93}
  }
  sound(k);
 }
}
function updateHUD(){
 const g=match,secs=Math.ceil(g.time);
 const msg=g.ot?t('GOLDEN GOAL','GOL DE ORO'):Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0');
 if(hud.clock.textContent!==msg)hud.clock.textContent=msg;
 hud.clock.classList.toggle('msOT',g.ot);
 hud.clock.classList.toggle('msHurry',secs<=10);
 for(const j of [0,1]){
  if(+hud.nums[j].textContent!==g.score[j])hud.nums[j].textContent=g.score[j];
  const q=padEls[j];if(!q)continue;
  const charge=g.riders[j].charge;
  q.shot.style.setProperty('--charge',Math.floor(charge*360)+'deg');q.shot.classList.toggle('cool',charge<.999);
  const txt=charge<.999?(Math.ceil((1-charge)*26.5)/10).toFixed(1):'Turbo';
  if(q.label.textContent!==txt)q.label.textContent=txt;
 }
 const replay=g.phase==='goal'&&g.delay<2.27&&film.length>2&&!reduce;
 const count=g.phase==='kickoff'?Math.ceil(g.delay):-1;
 if(count>0&&oldDigit!==count)sound('count');oldDigit=count;
 const win=g.goal>=0?g.goal:0;
 const kicker=g.scorer>=0?names[match.riders[g.scorer].id]:team(win);
 const label=g.phase==='goal'?'<div class="msT'+win+' '+(replay?'msReplay':'msGoal')+'">'+(replay?'● '+t('Replay','Repetición')+' · '+kicker:t('GOAL!','¡GOL!')+'<small>'+kicker+'</small>')+'</div>':count>0?'<div class="msCount">'+count+'</div>':'';
 if(label!==previousHUD){hud.message.innerHTML=label;previousHUD=label}
 const tip=g.phase==='live'?g.kicktime<1.25?t('GO!','¡YA!'):until>now?toast:'':g.phase==='kickoff'&&g.ot?t('Next goal wins','El próximo gol gana'):'';
 if(hud.banner.textContent!==tip)hud.banner.textContent=tip;
}
function drawScene(f,dt){
 const w=root.clientWidth,h=root.clientHeight;
 if(!w||!h)return;
 if(!padH)padH=root.querySelector('.msPads')?.offsetHeight||0;
 const top=h<500?53:80,bottom=Math.max(Math.min(125,h*.19),Math.min(h*.24,padH*.8)),margin=top+bottom;
 const replay=match.phase==='goal'&&match.delay<2.27&&film.length>2&&!reduce;
 const progress=clamp(1-match.delay/2.27,0,1);
 if(replay){
  const idx=progress*(film.length-1),i=Math.floor(idx);
  f=blendFrame(film[i],film[Math.min(i+1,film.length-1)],idx-i);
 }
 stage.render(f,now,dt,{w,h,top,bottom,safe:margin,port:port(),replay,progress,seq:match.seq,team:match.goal,phase:match.phase,delay:match.delay});
}
function loop(time){
 if(phase!=='play')return;
 let dt=Math.max(0,(time-t0)/1000);t0=time;
 if(!connection&&(dt>1.4||document.hidden))return pause();
 dt=Math.min(.17,dt);now+=dt;
 const guest=connection&&!connection.host;
 let f;
 if(guest){
  if(match.phase==='live')match.kicktime+=dt;
  if(performance.now()-lastMsg>13000)return disconnected();
  const c=control(1);connection.update(match,c,dt,queued[1]);queued[1]=false;
  f=to?blendFrame(from,to,clamp((performance.now()-lastMsg)/52,0,1)):frame(match);
 }else{
  acc+=dt;const was=match.phase;
  while(acc>=DT){
   let cmds=[control(0),control(1)];
   if(connection){
    cmds[1]=performance.now()-remoteAt>425?{}:{...remote,boost:remote.boost||remoteBoost};
    remoteBoost=false;
   }
   advance(match,cmds,event);queued=[false,false];acc-=DT;
  }
  if(connection)connection.update(match,null,dt,was!==match.phase);
  f=frame(match);
 }
 if(match.phase==='over'){finish();return}
 if(match.phase==='live'&&now-lastFilm>=1/40){
  history.push(f);if(history.length>45)history.shift();lastFilm=now;
 }
 if(match.phase!=='goal')drive(f,now);
 updateHUD();drawScene(f,dt);
 if((perfTime+=dt)>2.5){
  if(frames/perfTime<35&&quality>.72){quality*=.83;resize()}
  frames=perfTime=0;
 }
 raf=requestAnimationFrame(loop);
}
function finish(){
 const g=match,j=g.goal;roundWins[j]++;
 const champs=g.riders.filter(p=>p.team===j).map(p=>names[p.id]).join(' + ');
 const stats=[0,1].map(i=>g.riders.filter(p=>p.team===i).reduce((s,p)=>[s[0]+p.shots,s[1]+p.saves],[0,0]));
 const row=(title,l,r)=>'<div class="msStat"><b>'+l+'</b><small>'+title+'</small><b>'+r+'</b></div>';
 stop();sound('end');
 modal('result','<div class="msCup msT'+j+'">'+icon('cup')+'</div><small>'+t('Champions','Campeones')+'</small><h2>'+champs+'</h2>'+
 '<div class="msFinal"><span>'+g.score[0]+'</span> – <span>'+g.score[1]+'</span></div>'+pairing()+
 row(t('Ball hits','Toques'),stats[0][0],stats[1][0])+row(t('Saves','Atajadas'),stats[0][1],stats[1][1])+row(t('Wins','Victorias'),...roundWins)+
 '<div class="msButtons">'+back()+b('again',icon('again')+t('Rematch','Revancha'),'msPrimary')+'</div>');
}
function pause(){
 if(phase!=='play')return;
 clear();if(connection)return;
 cancelAnimationFrame(raf);phase='pause';quiet();
 ui.insertAdjacentHTML('beforeend','<div class="msScrim"><div class="msCard"><small>MOTO SOCCER</small><h2>'+t('Paused','Pausa')+'</h2>'+pairing()+'<div class="msButtons">'+back()+b('resume',t('Resume','Seguir')+icon('play'),'msPrimary')+'</div></div></div>');
}
const binding={KeyW:[0,'up'],KeyS:[0,'down'],KeyA:[0,'left'],KeyD:[0,'right'],Space:[0,'dash'],ArrowUp:[1,'up'],ArrowDown:[1,'down'],ArrowLeft:[1,'left'],ArrowRight:[1,'right'],Enter:[1,'dash'],ShiftRight:[1,'dash']};
const player=j=>config.mode==='local'?j:connection&&!connection.host?1:0;
function control(j){
 const heldKey=k=>+held.has(j+k);
 let x=heldKey('right')-heldKey('left')||sticks[j].x,z=heldKey('down')-heldKey('up')||sticks[j].z;
 const length=Math.max(1,Math.hypot(x,z));x/=length;z/=length;
 const boost=queued[j]||burst[j]||!!heldKey('dash');
 return port()?{x:-z,z:x,boost}:{x,z,boost};
}
function keyboard(e){
 if(phase==='pause'&&e.code==='Escape'&&e.type==='keydown'&&!e.repeat){resume();return}
 if(phase!=='play')return;
 if(e.code==='Escape'){if(!connection&&!e.repeat&&e.type==='keydown')pause();return}
 const bind=binding[e.code];if(!bind)return;
 e.preventDefault();
 const j=player(bind[0]),key=bind[1];
 if(e.type==='keydown'){
  if(key==='dash'&&!e.repeat)queued[j]=true;
  held.add(j+key);
 }else held.delete(j+key);
 if(key==='dash')padEls[j]?.shot.classList.toggle('active',e.type==='keydown');
}
function drag(e){
 const c=contacts.get(e.pointerId);if(!c||c.shot)return;
 const q=padEls[c.j],r=q.base.getBoundingClientRect(),a=r.width*.39;
 const x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2,l=Math.max(a,Math.hypot(x,z));
 q.nub.style.transform='translate('+x/l*a+'px,'+z/l*a+'px)';
 sticks[c.j]=Math.hypot(x,z)<a*.11?{x:0,z:0}:{x:x/l,z:z/l};
}
function release(e){
 const c=contacts.get(e.pointerId);if(!c)return;
 contacts.delete(e.pointerId);
 const q=padEls[c.j];
 if(c.shot){burst[c.j]=false;q.shot.classList.remove('active')}
 else{q.nub.style.transform='';sticks[c.j]={x:0,z:0}}
}
root.addEventListener('pointerdown',e=>{
 if(phase!=='play')return;
 const node=e.target.closest('[data-stick],[data-boost]');if(!node)return;
 e.preventDefault();
 const shot=node.hasAttribute('data-boost'),j=Number(shot?node.dataset.boost:node.dataset.stick);
 if([...contacts.values()].some(c=>c.j===j&&c.shot===shot))return;
 node.setPointerCapture(e.pointerId);contacts.set(e.pointerId,{j,shot});
 if(shot){queued[j]=burst[j]=true;node.classList.add('active')}
 else drag(e);
});
root.addEventListener('pointermove',drag);
for(const k of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(k,release);
root.addEventListener('contextmenu',e=>{if(phase==='play')e.preventDefault()});
function resume(){
 if(phase!=='pause')return;
 clear();$('.msScrim').remove();phase='play';t0=performance.now();raf=requestAnimationFrame(loop);
}
function kickoff(){
 if(connection){waiting(t('Waiting for the other player…','Esperando al otro jugador…'));connection.ready()}
 else prepare();
}
root.addEventListener('click',e=>{
 const el=e.target.closest('[data-ms]');if(!el)return;
 const k=el.dataset.ms;
 if(k==='sound'){
  muted=!muted;enable(muted);el.outerHTML=audioBtn();
  try{localStorage.setItem('kw.soccer.quiet',muted?'1':'0')}catch{}
  return;
 }
 if(k==='back')return window.KWShell.go('games');
 if(k==='menu'||k==='leave')return menu();
 if(k==='pause')return pause();
 if(k==='resume')return resume();
 if(k==='phones')return phones();
 if(k==='host')return network(true,code());
 if(k==='join'){
  const input=$('.msCard input');input.setCustomValidity('');
  if(!/^\d{6}$/.test(input.value.trim())){input.setCustomValidity(t('Enter six digits','Ingresa seis dígitos'));input.reportValidity();return}
  return network(false,input.value.trim());
 }
 if(k==='play')return brief();
 if(k==='retry')return config.mode==='online'?phones():brief();
 if(k==='again'||k==='ready'){enable(muted);return kickoff()}
 if(['local','solo','online'].includes(k))config.mode=k;
 if(k==='one'||k==='two')config.squad=k==='two';
 if(k==='easy'||k==='pro')config.hard=k==='pro';
 if(k.startsWith('captain'))pick=+k.at(-1);
 if(k.startsWith('rider')){
  const i=+k.slice(5);if(config.ids[1-pick]===i)config.ids.reverse();else config.ids[pick]=i;
  pick=1-pick;
 }
 menu(true);
});
addEventListener('keydown',keyboard);addEventListener('keyup',keyboard);
addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
export function open(){
 root.innerHTML='<div class="msUI"></div>';ui=$('.msUI');
 if(renderer)root.prepend(renderer.domElement);menu();
}
export function close(){leave();stop();phase='off';root.dataset.screen='off'}
