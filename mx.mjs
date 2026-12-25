import * as T from './vendor/three.module.js';
import {CHARS,Fx} from './arena-premium.mjs?v=6';
import {buildTrack, TRACKS,clamp,damp} from './kart/track.mjs?v=1';
import {newRide,step,HZ,setupCourse,rival,medals} from './mx-ride.mjs?v=2';
import {motocross} from './mx-model.mjs?v=2';
import {stage,bikeShadow,roost,preload} from './mx-stage.mjs?v=1';
import {engine,unlock,stopMotor,ping,bang} from './mx-sound.mjs?v=1';
import {connect,replay,matchNumber,controls} from './mx-duel.mjs?v=1';
const root=document.querySelector('#v-mx'),$=s=>root.querySelector(s);
const tr=(en,es)=>document.documentElement.lang.startsWith('es')?es:en;
const names=CHARS,colors=['#ff672e','#29bfff','#ff5799','#bd7bff','#3ddc97','#ffb434','#3d70ff','#ff3658','#b3f53c'];
const face=i=>'<img src="art/'+names[i].toLowerCase()+'.webp?v=2" alt="">';
const modeName=k=>({wheel:'Wheelie',drift:tr('Drift','Derrape'),mix:tr('Freestyle','Estilo libre')})[k];
const storage='kike.mx.v1',reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
let record={};
try{record=JSON.parse(localStorage.getItem(storage))||{}}catch{}
const save=()=>{try{localStorage.setItem(storage,JSON.stringify(record))}catch{}};
let riders=[0,1],party=false,mode='mix',track='playa',rounds=[],phase='off',token=0;
const current=()=>riders[rounds.length], key=i=>[track,mode,i].join('/'), best=i=>record[key(i)]||0;
let duel=true,seat=0,net=null,remoteKeys=controls(0),won=[0,0],actors=[],debris;
let renderer,cam,world,road,fx,a,raf,last,dtSum,liveTime,count,quality=1,frames,slow,aim=0,zoom=0,baseHeight=0;
const leave=()=>{net?.leave();net=null;seat=0;remoteKeys=controls(0)};
const btn=(k,name,cls='',attr='')=>'<button class="'+cls+'" data-mx="'+k+'" '+attr+'>'+name+'</button>';
const sound=()=>btn('sound',record.mute?tr('Sound off','Sin sonido'):tr('Sound on','Con sonido'),'mxGlass');
function layer(html){$('.mxLayer').innerHTML=html}
function menu(){
 leave();won=[0,0];rounds=[];
 stop();phase='menu';root.dataset.stage='menu';
 const options=(items,selected,group,fn)=>'<div class="mxOpts">'+items.map(x=>btn(group+x,fn(x),'','aria-pressed="'+(x===selected)+'"')).join('')+'</div>';
 layer('<div class="mxMenu"><div class="mxTop">'+btn('back','‹ '+tr('Games','Juegos'),'mxGlass')+sound()+'</div><div class="mxHero"><div><small>KIKE WORLD &nbsp; / &nbsp; COSTA RICA</small><h1>DIRT <em>RUSH</em></h1><strong>MX &nbsp;•&nbsp; '+tr('Stunt Cup','Copa de trucos')+'</strong></div></div><div class="mxPanel">'+
   options(['duel','solo','cup'],duel?'duel':party?'cup':'solo','',x=>x==='duel'?'⚡ 1 vs 1':x==='solo'?tr('Solo','Individual'):tr('Family cup','Copa familiar'))+
   (duel?'<div class="mxMatch">'+riders.map((i,j)=>btn('slot'+j,face(i)+'<b>'+names[i]+'</b>','','aria-pressed="'+(seatPick===j)+'"')).join('<em>VS</em>')+'</div>':'')+
   '<h3>'+(duel?tr('Choose rider ','Elige piloto ')+(seatPick+1):party?tr('Pick 2–9 riders in turn order','Elige de 2 a 9 en orden de turno'):tr('Choose a rider','Elige piloto'))+'</h3><div class="mxPeople">'+names.map((n,i)=>{
    const j=riders.indexOf(i);return btn('kid'+i,face(i)+'<b>'+n+'</b>'+(j>=0?'<i>'+((party||duel)?j+1:'✓')+'</i>':''),'','style="--paint:'+colors[i]+'" aria-pressed="'+(j>=0)+'"')
   }).join('')+'</div><h3>'+tr('Contest','Concurso')+' <span>45 s</span></h3>'+
   options(['mix','wheel','drift'],mode,'mode',modeName)+
   '<h3>'+tr('Course','Circuito')+'</h3><div class="mxTracks">'+Object.keys(TRACKS).map(x=>btn('map'+x,'<b>'+tr(...TRACKS[x].name)+'</b>','','style="background-image:linear-gradient(transparent,#081529e8),url(art/'+(x==='playa'?'mx-coast':'kart-'+x)+'.webp?v=1)" aria-pressed="'+(x===track)+'"')).join('')+'</div>'+
   '<div class="mxBar">'+(duel?btn('phones',tr('2 phones','2 teléfonos'),'mxGlass'):('<span>'+(party?tr('Pass the phone','Por turnos')+' · '+riders.length:tr('Best','Récord')+' · '+best(current()))+'</span>'))+btn('start',(duel?tr('1 screen','1 pantalla'):tr('Ride','Correr'))+' →','mxGo',party&&riders.length<2?'disabled':'')+'</div></div></div>');
}
let seatPick=0;
function card(s){layer('<div class="mxCenter"><div class="mxCard">'+s+'</div></div>')}
const exit=()=>btn('menu',tr('Exit','Salir'),'mxGlass');
const namesLine=()=>'<div class="mxMatch">'+riders.map((i,j)=>'<div>'+face(i)+'<b>'+names[i]+'</b></div>').join('<em>VS</em>')+'</div>';
function ready(){
 stop();phase='ready';root.dataset.stage='ready';
 const i=current();
 const hint=mode==='mix'?tr('Chain tricks up to ×5','Combina trucos hasta ×5'):modeName(mode)+' ×2';
 const pair=net?tr('You ride as ','Tu piloto es ')+names[riders[seat]]:tr('Left uses A / S. Right uses K / L. Or tap your side.','Izquierda usa A / S. Derecha usa K / L. O toca tu lado.');
 card('<small>'+tr(...TRACKS[track].name)+' · '+modeName(mode)+'</small>'+
 (duel?namesLine()+'<h2>1 VS 1</h2>':face(i)+'<h2>'+names[i]+'</h2>')+
 '<p>'+(duel?pair:tr('Steer for coins and turbo pads. Beat two rivals!','Gira para agarrar monedas y turbos. ¡Supera a dos rivales!'))+'</p>'+
 '<div class="mxTips"><b>Wheelie + '+modeName('drift')+'</b><p>'+tr('Hold either button, then let go in green for turbo.','Mantén un botón y suéltalo en verde para ganar turbo.')+'</p><b>'+tr('In the air','En el aire')+'</b><p>'+tr('Wheelie flips. Drift whips. Try both!','Wheelie da una vuelta. Derrape gira la moto. ¡Prueba ambos!')+'</p></div>'+
 '<strong>'+hint+' · '+tr('Last 10 s ×2','Últimos 10 s ×2')+'</strong>'+
 '<p>'+tr('Most points wins!','¡Gana quien sume más puntos!')+'</p><footer>'+exit()+btn('go',tr('Go!','¡Vamos!'),'mxGo')+'</footer>');
}
function phones(){
 phase='phones';root.dataset.stage='ready';
 card('<small>DIRT RUSH MX · 1 VS 1</small><h2>'+tr('Two phones','Dos teléfonos')+'</h2>'+namesLine()+
 '<p>'+tr('Player 1 creates the match. Player 2 enters the code on another phone.','El piloto 1 crea la partida. El piloto 2 ingresa el código en otro teléfono.')+'</p>'+
 btn('host',tr('Create a match','Crear partida'),'mxGo')+
 '<p>'+tr('Have a code?','¿Ya tienes código?')+'</p><input type="text" autocomplete="off" inputmode="numeric" maxlength="6" placeholder="000000" aria-label="'+tr('Match code','Código de partida')+'" id="mxPin"><footer>'+exit()+btn('join',tr('Join','Unirme'),'mxGlass')+'</footer>');
}
function waiting(msg){
 card('<small>1 VS 1</small><h2>'+msg+'</h2><footer>'+exit()+'</footer>');
}
function lost(){
 leave();stop();phase='lost';root.dataset.stage='ready';
 waiting(tr('Match disconnected','Partida desconectada'));
}
function network(host,code){
 phase='pair';seat=host?0:1;
 card('<small>'+tr('Match code','Código de partida')+'</small><h2>'+code+'</h2><p id="mxNet">'+tr('Connecting…','Conectando…')+'</p><p>'+tr('Keep both screens open.','Mantén ambas pantallas abiertas.')+'</p><footer>'+exit()+btn('local',tr('1 screen','1 pantalla'),'mxGlass')+'</footer>');
 net=connect({host,code,setup:{riders,mode,track},
  status:ok=>{const el=$('#mxNet');if(el)el.textContent=ok?tr('Waiting for the other rider…','Esperando al otro piloto…'):tr('Connecting to the internet…','Buscando conexión…')},
  linked:cfg=>{riders=cfg.riders;mode=cfg.mode;track=cfg.track;ready()},
  load:start,go:delay=>run(delay),remote:b=>remoteKeys=b,fault:lost,
  finish:inputs=>{
   const other=actors[1-seat],verified=replay(mode,other.a.lane,road,inputs);
   if(!verified)return lost();
   other.a=verified;finish();
  }
 });
}
const keys=new Set(),pointers=new Map(),clear=()=>{keys.clear();pointers.clear();root.querySelectorAll('.pressed').forEach(b=>b.classList.remove('pressed'))};
function stop(){
 token++;cancelAnimationFrame(raf);clear();stopMotor();
 if(world){fx?.clear();world.dispose();world=null;fx=null;actors=[];debris=null}
 if(renderer)renderer.domElement.hidden=true;
}
function resize(){
 if(!renderer||!root.clientWidth||!root.clientHeight)return;
 const w=root.clientWidth,h=root.clientHeight;
 renderer.setPixelRatio(Math.min(1.65,devicePixelRatio,Math.sqrt(1700000/(w*h)))*quality);
 renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?66:53;cam.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(root);
const waitFrame=()=>new Promise(r=>requestAnimationFrame(r));
async function start(){
 stop();phase='loading';const id=token;root.dataset.stage='loading';
 layer('<div class="mxCenter"><h2>'+tr('Warming up…','Calentando…')+'</h2></div>');
 await waitFrame();await waitFrame();if(id!==token)return;
 try{
   if(!renderer){
     renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
     renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
     renderer.toneMapping=T.ACESFilmicToneMapping;renderer.outputColorSpace=T.SRGBColorSpace;
     cam=new T.PerspectiveCamera(52,1,.08,1500);root.prepend(renderer.domElement);
     renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(world)menu()});
   }
   quality=1;frames=slow=0;resize();
   road=setupCourse(buildTrack(track),duel);
   world=stage(renderer,road);renderer.toneMappingExposure=world.exposure;
   debris=roost(world.scene);fx=new Fx(world.scene,.62);
   const i=current();
   const roster=duel?riders:[i,(i+1)%9,(i+2)%9];
   actors=roster.map((id,j)=>{
    const bot=!duel&&j>0,model=motocross(names[id],colors[id],id+1);
    const state=newRide(mode,duel?(j===0?1:-1):0);
    world.scene.add(model.root);
    if(bot){state.s=2.15*j;state.d=j===1?2.65:-2.65}
    return {id,model,bot,a:state,j,glow:0,shadow:bikeShadow(world.scene),course:bot?{...road,coins:[],pads:[]}:road};
   });
   a=actors[0].a;remoteKeys=controls(0);liveTime=dtSum=aim=zoom=0;count=4;baseHeight=road.pos(0,0).py;
   renderer.domElement.hidden=false;
   if(net){
    phase='wait';waiting(tr('On the grid…','En la salida…'));
    render(.016);net.loaded();
   }else run(0);
 }catch(e){console.error('MX',e);leave();stop();phase='error';waiting(tr('Could not start 3D. Try again.','No se pudo iniciar el juego 3D.'))}
}
function run(delay){
 phase='race';root.dataset.stage='race';net?.running();
 const hold=(action,title,key)=>'<button data-hold="'+action+'">'+title+'<small>'+key+'</small></button>';
 const set=(j,k1,k2)=>'<div class="mxSet" data-side="'+j+'">'+hold('wheel'+j,'Wheelie',k1)+hold('drift'+j,modeName('drift'),k2)+'</div>';
 const single=!duel||net;
 const buttons=single?(duel?'<div class="mxYou">'+face(riders[seat])+names[riders[seat]]+'</div>':'<div>'+hold('left','‹','←')+hold('right','›','→')+'</div>')+set(seat,'W','D'):set(0,'A','S')+set(1,'K','L');
 const rows=actors.filter(b=>!b.bot);
 const score=b=>'<div id="mxR'+b.j+'" class="mxScore" style="--team:'+colors[b.id]+'">'+face(b.id)+'<div><small>'+names[b.id]+'</small><b>0</b></div></div>';
 const meters=rows.map(b=>'<div class="mxMeter" data-meter="'+b.j+'"><span></span><div class="mxGauge" hidden><b></b><div><i></i></div></div></div>').join('');
 layer('<div class="mxHud '+(duel?'mxVersus':'')+' '+(duel&&!net?'mxShared':'')+'"><div class="mxTop">'+score(rows[0])+'<strong id="mxTime">45</strong>'+(duel?score(rows[1]):'<div id="mxSpeed">0</div>')+'</div><div id="mxCoach"></div><div id="mxCount"></div>'+
 btn('pause',net?'×':'Ⅱ','mxGlass', 'aria-label="'+(net?tr('Leave','Salir'):tr('Pause','Pausa'))+'"')+
 '<div id="mxMeters">'+meters+'</div><footer>'+buttons+'</footer><div class="mxStreak"></div></div>');
 for(const b of rows){b.panel=$('#mxR'+b.j);b.meter=$('[data-meter="'+b.j+'"]');b.pop=b.meter.querySelector('span');b.gauge=b.meter.querySelector('.mxGauge')}
 draw(.016);last=performance.now()-delay;raf=requestAnimationFrame(tick);
}
function event(b,k,n){
 if(b.bot)return;
 const v=b.model.root.position.clone().add(new T.Vector3(0,1,0));
 if(k==='coin'){ping(1190);fx.stars(v,.74);return}
 if(k==='jump')return;
 if(['perfect','whip','flip','double','boost'].includes(k))fx.stars(v,1.09);
 bang(k);
 const message={perfect:tr('Perfect!','¡Perfecto!'),bank:'×'+b.a.combo,land:tr('Landed','Aterrizaje'),whip:'WHIP!',double:'SUPER FLIP!',flip:'BACKFLIP!',boost:'TURBO!',reset:tr('Try again!','¡Otra vez!')};
 b.pop.textContent=message[k]+(n?' +'+n:'');b.glow=1;
}
function position(b,dt){
 const {a,model,shadow}=b;
 const p=road.pos(a.s,a.d),v=model.root.position;
 const yaw=Math.atan2(p.tx,p.tz)-a.steer*.145-a.skid*.69+a.twist;
 const slope=road.pos(a.s+1,a.d).py-p.py;
 const landing=a.y&&!a.air;
 const roll=-p.b+a.skid*.46+.25*a.steer-clamp(p.k*6,-.26,.26);
 v.set(p.px,p.py+a.y+.029,p.pz);
 model.root.rotation.set(-slope-(landing?.26:0),yaw,roll,'YXZ');
 model.pose(a,dt,liveTime);
 shadow.position.set(p.px,p.py+.067+(landing?a.y:0),p.pz);
 shadow.rotation.set(-slope-(landing?.26:0),yaw,-p.b,'YXZ');shadow.material.opacity=.84/(1+.68*a.y);
 if(!a.air&&a.speed>3){
  const sliding=Math.abs(a.skid)>.2,boost=a.boost>0;
  if(!p.bridge)debris.spray(v,yaw,b.bot?1:sliding?5:2);
  for(let i=0;i<(b.bot?1:sliding||boost?3:1);i++)fx.pt.emit({
   p:new T.Vector3(v.x-.79*Math.sin(yaw),v.y+.14,v.z-.79*Math.cos(yaw)),
   v:new T.Vector3((Math.random()-.5)*4-p.tx*2,Math.random()*1.85+.5,(Math.random()-.5)*4-p.tz*2),
   life:sliding?.64:.39,size:.19,to:sliding?1.2:.71,color:boost?0x69efff:0xe9a26b,add:boost?1:0,alpha:b.bot?.11:sliding?.51:.28,kind:'smoke'});
 }
}
function render(dt){
 for(const b of actors)position(b,dt);
 const port=cam.aspect<1;
 const s=duel?(a.dist||0):a.s,d=duel?0:a.d;
 const p=road.pos(s,d),angle=Math.atan2(p.tx,p.tz);
 const intro=reduce?0:clamp((-a.time-.3)/2.7,0,1)**2;
 const lift=duel?Math.max(a.y,actors[1].a.y):a.y;
 const jump=a.air?Math.sin(Math.PI*clamp(a.fly/a.duration,0,1)):0;
 aim=damp(aim,reduce?0:duel?clamp(-p.k*3,-.12,.12):a.pitch*(port?.47:.82)+a.skid*.32-.095+clamp(p.k*4,-.22,.22)+jump*.5,6,dt);
 zoom=damp(zoom,reduce?0:Number(a.boost>0||duel&&actors[1].a.boost>0),6,dt);
 const h=angle+aim+intro*(duel?.66:2.53);
 const fov=(port?63:51)+zoom*5+jump*4+(duel?4:0);
 if(Math.abs(cam.fov-fov)>.08){cam.fov=fov;cam.updateProjectionMatrix()}
 const dist=duel?Math.max(5.75,2.97/(cam.aspect*Math.tan(fov*Math.PI/360))+1.3):(port?4.7:4.28);
 const back=dist+.3*zoom+.65*jump;
 const height=duel?2.53:port?2.13:1.99;
 baseHeight=damp(baseHeight,p.py,19,dt);
 const x=p.px-Math.sin(h)*back,z=p.pz-Math.cos(h)*back;
 let y=baseHeight+height+lift*.61+a.pitch*.32+(reduce?0:.062*a.bounce*Math.sin(liveTime*52));
 const floor=world.land(x,z);if(Math.abs(floor-p.py)<4)y=Math.max(y,floor+.58);
 cam.position.set(x,y,z);
 const look=road.pos(s+(1-intro)*(duel?2.3:Math.max(.38,2-1.86*a.pitch)),d);
 cam.lookAt(look.px,look.py+(duel?1.1:1.43)+lift*.83+a.pitch*(duel?.15:.53),look.pz);
 if(!reduce)cam.rotateZ(clamp(p.k*.8,-.037,.037)+a.skid*(duel?.014:.057));
 world.follow(actors[0].model.root.position);world.update(liveTime,dt,Math.max(.01,a.time),cam.position);
 world.light(Math.ceil(a.time+3),a.time>=0);debris.tick(dt);fx.update(dt,renderer.domElement.height);
 renderer.render(world.scene,cam);
}
function draw(dt){
 render(dt);
 const digit=Math.ceil(-a.time);
 if(digit!==count){count=digit;$('#mxCount').textContent=digit>0?digit:digit===0?tr('GO!','¡YA!'):'';if(digit>=0)ping(digit?370:820)}
 for(const b of actors){
  if(b.bot)continue;
  const t=b.a,bar=b.gauge,drift=t.trick==='drift',ratio=drift?t.hold/2.38:t.pitch/1.18;
  b.pop.hidden=(b.glow-=dt)<=0;
  if(b.before!==t.score){b.panel.querySelector('b').textContent=t.score.toLocaleString();b.before=t.score}
  b.panel.classList.toggle('mxFirst',duel&&t.score>actors[1-b.j].a.score);
  bar.hidden=!t.trick||!!t.air;bar.querySelector('i').style.left=clamp(100*ratio,0,100)+'%';
  bar.querySelector('b').textContent=(ratio>.81?tr('Release!','¡Suelta!'):Math.floor(drift?t.drift:t.wheelie)+' m')+' ×'+t.combo;
 }
 const clock=$('#mxTime');clock.textContent=Math.ceil(a.left);clock.classList.toggle('mxFinal',a.left<=10);
 if(!duel)$('#mxSpeed').innerHTML=(1+actors.filter(b=>b.a.score>a.score).length)+'/3 <small>'+Math.round(a.speed*3.6)+' km/h</small>';
 $('.mxStreak').style.opacity=reduce?0:zoom*.6;
 const near=road.ramps.some(r=>road.wrap(r.s-a.s)<22);
 const tip=a.air?tr('Flip + whip!','¡Vuelta + giro!'):near?tr('Jump ahead!','¡Salto!'):a.left<=10?tr('Double points!','¡Puntos dobles!'):a.time<0?modeName(mode):Math.abs(a.bend)>.009?modeName('drift')+' '+(a.bend>0?'←':'→'):'↑ Wheelie';
 $('#mxCoach').textContent=tip;
 for(const b of root.querySelectorAll('[data-hold]')){
  const val=b.dataset.hold,air=actors[Number(val.at(-1))]?.a.air;
  if(val.startsWith('wheel'))b.firstChild.nodeValue=air?'Flip':'Wheelie';
  if(val.startsWith('drift'))b.firstChild.nodeValue=air?'Whip':modeName('drift');
 }
}
function tick(t){
 if(phase!=='race')return;
 const elapsed=Math.max(0,(t-last)/1000);last=t;
 if(!net&&(document.hidden||elapsed>2)){pause();return}
 const dt=Math.min(.2,elapsed);liveTime+=dt;dtSum+=net?Math.min(elapsed,5):dt;
 const active=new Set([...keys,...pointers.values()]);
 const intents=[0,1].map(j=>({steer:+active.has('right')-Number(active.has('left')),wheel:active.has('wheel'+j),drift:active.has('drift'+j),brake:active.has('brake')}));
 if(net)intents[1-seat]=remoteKeys;
 while(dtSum>=1/HZ&&a.left>0){
  if(net)net.push(intents[seat]);
  for(const b of actors){
   const input=b.bot?rival(b.a,b.course,b.j-1):intents[b.j];
   step(b.a,b.course,input,1/HZ,(k,n)=>event(b,k,n));
   if(b.bot){
    const delta=a.s-b.a.s;
    b.a.s+=clamp((delta+4+b.j*1.9)*.72,-6,6)/HZ;
    if(Math.abs(delta)<3.3&&Math.abs(b.a.d-a.d)<1.15)b.a.d+=Math.sign(b.a.d-a.d||1)*.053;
   }
  }
  dtSum-=1/HZ;
 }
 if((slow+=dt)>2){if(frames/slow<38&&quality>.69){quality*=.84;resize()}slow=frames=0}frames++;
 engine(a,duel?actors[1].a:null);draw(dt);
 if(a.left<=0){
  if(net){
   phase='checking';stopMotor();root.dataset.stage='ready';waiting(tr('Photo finish…','Revisando la meta…'));net.done();
  }else finish();
  return;
 }
 raf=requestAnimationFrame(tick);
}
function pause(){
 if(phase!=='race')return;
 if(net){if(document.hidden||!document.hasFocus())clear();else menu();return}
 phase='pause';cancelAnimationFrame(raf);clear();stopMotor();
 $('.mxLayer').insertAdjacentHTML('beforeend','<div class="mxCenter"><div class="mxCard"><h2>'+tr('Paused','Pausa')+'</h2>'+sound()+'<footer>'+exit()+btn('resume',tr('Resume','Seguir'),'mxGo')+'</footer></div></div>');
}
function celebrate(){
 if(reduce)return;
 const box=document.createElement('div');box.className='mxConfetti';box.setAttribute('aria-hidden','true');
 $('.mxLayer').append(box);
 for(let i=0;i<58;i++){
   const f=document.createElement('i');
   f.style.cssText='left:'+Math.random()*100+'%;background:'+colors[i%colors.length]+';animation-duration:'+(1.55+Math.random()*1.6)+'s;animation-delay:'+Math.random()*.56+'s';
   box.append(f);
 }
 box.addEventListener('animationend',e=>{e.target.remove();if(!box.children.length)box.remove()});
}
function scoreLine(state){
 const m=medals(state);
 return '<div class="mxMedals">'+m.map(y=>y?'★':'☆').join(' ')+'</div><p>'+[state.mode==='wheel'?'20 m wheelie':state.mode==='drift'?'28 m '+modeName('drift'):tr('2 air tricks','2 trucos aéreos'),tr('4 turbos','4 turbos'),'12,500 pts'].map((t,i)=>'<span>'+ (m[i]?'✓ ':'')+t+'</span>').join(' · ')+'</p>';
}
function finish(){
 const i=current(),pb=a.score>best(i);
 let lastRun=a;const position=1+actors.filter(b=>b.a.score>a.score).length;
 if(duel){
  rounds=actors.map(b=>({i:b.id,score:b.a.score}));
  if(rounds[0].score!==rounds[1].score)won[Number(rounds[1].score>rounds[0].score)]++;
 }else{record[key(i)]=Math.max(best(i),a.score);save();rounds.push({i,score:a.score})}
 stop();phase='result';root.dataset.stage='result';ping(820,.4);
 const more=rounds.length<riders.length,sorted=[...rounds].sort((a,b)=>b.score-a.score);
 const title=more?tr('Standings','Posiciones'):party||duel?(sorted[0].score===sorted[1].score?tr('Tie!','¡Empate!'):names[sorted[0].i]+' ★'):pb?tr('New record!','¡Nuevo récord!'):tr('Finish!','¡Meta!');
 card('<small>'+modeName(mode)+' · '+tr(...TRACKS[track].name)+'</small><h2>'+title+'</h2>'+
 sorted.map(({i,score})=>'<div class="mxRow">'+(sorted.findIndex(x=>x.score===score)+1)+face(i)+names[i]+'<b>'+score.toLocaleString()+'</b></div>').join('')+
 (duel?'<p>'+tr('Wins','Victorias')+' · '+names[riders[0]]+' '+won[0]+' – '+won[1]+' '+names[riders[1]]+'</p>':(party?'':'<strong>'+tr('Place','Puesto')+' '+position+' / 3</strong>')+scoreLine(lastRun)+
 '<p>'+names[i]+' · Wheelie '+Math.floor(lastRun.bestWheelie)+' m · '+modeName('drift')+' '+Math.floor(lastRun.bestDrift)+' m · '+tr('Jumps','Saltos')+' '+lastRun.jumps+'</p>')+
 '<footer>'+btn('menu',tr('Menu','Menú'),'mxGlass')+btn(more?'next':'start',more?names[current()]+' →':tr('Rematch','Revancha'),'mxGo')+'</footer>');
 if(!more)celebrate();
}
root.addEventListener('click',e=>{
 const b=e.target.closest('[data-mx]');if(!b)return;const k=b.dataset.mx;unlock(record.mute);
 if(k==='back')return window.KWShell.go('games');
 if(k==='sound'){record.mute=!record.mute;save();unlock(record.mute);b.outerHTML=sound();return}
 if(k==='pause')return net?menu():pause();
 if(k==='resume'){phase='race';$('.mxCenter').remove();last=performance.now();raf=requestAnimationFrame(tick);return}
 if(k==='phones')return phones();
 if(k==='host')return network(true,matchNumber());
 if(k==='join'){
  const box=$('#mxPin');
  if(!/^\d{6}$/.test(box.value.trim())){box.setCustomValidity(tr('Enter six digits','Ingresa seis dígitos'));box.reportValidity();return}
  return network(false,box.value.trim());
 }
 if(k==='local'){leave();return ready()}
 if(k==='start'){if(!riders.length||party&&riders.length<2)return;rounds=[];return ready()}
 if(k==='next')return ready();
 if(k==='go'){
  if(net){phase='waiting';waiting(tr('Waiting for rider…','Esperando al piloto…'));net.ready();return}
  return start();
 }
 if(k==='solo'){party=duel=false;riders=[riders[0]??0]}
 if(k==='cup'&&!party){party=true;duel=false;riders=[riders[0]??0,riders[1]??(riders[0]===0?1:0)]}
 if(k==='duel'&&!duel){duel=true;party=false;riders=[riders[0]??0,riders[1]??((riders[0]??0)===0?1:0)];seatPick=0}
 if(k.startsWith('slot'))seatPick=Number(k.slice(-1));
 if(k.startsWith('kid')){
  const i=+k.slice(3);
  if(duel){if(riders[1-seatPick]===i)riders.reverse();else riders[seatPick]=i;seatPick=1-seatPick}
  else riders=party?riders.includes(i)?riders.filter(x=>x!==i):[...riders,i]:[i];
 }
 if(k.startsWith('mode'))mode=k.slice(4);
 if(k.startsWith('map'))track=k.slice(3);
 const scroll=$('.mxMenu')?.scrollTop||0,panel=$('.mxPanel')?.scrollTop||0;
 rounds=[];menu();$('.mxMenu').scrollTop=scroll;$('.mxPanel').scrollTop=panel;
});
root.addEventListener('pointerdown',e=>{
 const b=e.target.closest('[data-hold]');if(!b||phase!=='race')return;
 e.preventDefault();b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,b.dataset.hold);b.classList.add('pressed');
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(type,e=>{pointers.delete(e.pointerId);e.target.closest('[data-hold]')?.classList.remove('pressed')});
const action=code=>({ArrowLeft:'left',ArrowRight:'right',ArrowDown:'brake',KeyW:'wheel'+seat,KeyD:'drift'+seat,Space:'wheel'+seat,KeyA:'wheel0',KeyS:'drift0',KeyK:'wheel1',KeyL:'drift1'})[code];
addEventListener('keydown',e=>{
 if(phase!=='race')return;if(e.code==='Escape'){if(!net)pause();return}
 const k=action(e.code);if(k){e.preventDefault();keys.add(k);$('[data-hold="'+k+'"]')?.classList.add('pressed')}
});
addEventListener('keyup',e=>{const k=action(e.code);keys.delete(k);if(k)$('[data-hold="'+k+'"]')?.classList.remove('pressed')});
addEventListener('blur',()=>{if(net)clear();else pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden){if(net)clear();else pause()}});
export function open(){root.innerHTML='<div class="mxLayer"></div>';if(renderer)root.prepend(renderer.domElement);rounds=[];menu();preload()}
export function close(){leave();phase='off';stop()}
