/* Kike World MX — local, pass-and-play stunt cup */
import * as T from './vendor/three.module.js';
import {CHARS, Fx} from './arena-premium.mjs?v=6';
import {buildWorld} from './kart/world.mjs?v=2';
import {buildTrack, TRACKS, clamp} from './kart/track.mjs?v=1';
import {newRide,step} from './mx-ride.mjs?v=1';
import {motocross} from './mx-model.mjs?v=1';

const root=document.querySelector('#v-mx'),$=s=>root.querySelector(s);
const tr=(en,es)=>document.documentElement.lang.startsWith('es')?es:en;
const names=CHARS,colors=['#ff672e','#29bfff','#ff5799','#bd7bff','#3ddc97','#ffb434','#3d70ff','#ff3658','#b3f53c'];
const face=i=>'<img src="art/'+names[i].toLowerCase()+'.webp?v=2" alt="">';
const modeName=k=>({wheel:'Wheelie',drift:tr('Drift','Derrape'),mix:tr('Freestyle','Estilo libre')})[k];
const storage='kike.mx.v1',reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
let record={};
try{record=JSON.parse(localStorage.getItem(storage))||{}}catch{}
const save=()=>{try{localStorage.setItem(storage,JSON.stringify(record))}catch{}};
let riders=[0],party=false,mode='mix',track='playa',rounds=[],phase='off',token=0;
const current=()=>riders[rounds.length], key=i=>[track,mode,i].join('/'), best=i=>record[key(i)]||0;
let ctx,src,bus,buffer,loading;
function unlock(){
 try{
   if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();bus=ctx.createGain();bus.connect(ctx.destination)}
   ctx.resume().catch(()=>{});bus.gain.value=record.mute?0:.58;
   loading||=fetch('fx/motor.mp3?v=1').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>buffer=b).catch(()=>{loading=null});
 }catch{}
}
function stopMotor(){if(src){src.stop();src.disconnect();src=null}}
function rpm(v){
 if(!buffer||!ctx||record.mute)return;
 if(!src){src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;let g=ctx.createGain();g.gain.value=.32;src.connect(g).connect(bus);src.start()}
 src.playbackRate.setTargetAtTime(.54+v*.033+(a.pitch*.24)+(a.air?.33:0)+.035*Math.sin(a.time*13),ctx.currentTime,.085);
}
function ping(f,d=.16){
 if(!ctx||record.mute)return;const s=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
 s.frequency.value=f;s.frequency.exponentialRampToValueAtTime(f*1.38,t+d);
 g.gain.setValueAtTime(.15,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 s.connect(g).connect(bus);s.start();s.stop(t+d);
}
const btn=(k,name,cls='',attr='')=>'<button class="'+cls+'" data-mx="'+k+'" '+attr+'>'+name+'</button>';
const sound=()=>btn('sound',record.mute?tr('Sound off','Sin sonido'):tr('Sound on','Con sonido'),'mxGlass');
function layer(html){$('.mxLayer').innerHTML=html}
function menu(){
 stop();phase='menu';root.dataset.stage='menu';
 const options=(items,selected,group,fn)=>'<div class="mxOpts">'+items.map(x=>btn(group+x,fn(x),'','aria-pressed="'+(x===selected)+'"')).join('')+'</div>';
 layer('<div class="mxMenu"><div class="mxTop">'+btn('back','‹ '+tr('Games','Juegos'),'mxGlass')+sound()+'</div><div class="mxHero"><div><small>KIKE WORLD &nbsp; / &nbsp; COSTA RICA</small><h1>DIRT <em>RUSH</em></h1><strong>MX &nbsp;•&nbsp; '+tr('Stunt Cup','Copa de trucos')+'</strong></div></div><div class="mxPanel">'+
   options(['solo','cup'],party?'cup':'solo','',x=>x==='solo'?tr('Solo','Individual'):tr('Family cup','Copa familiar'))+
   '<h3>'+(party?tr('Pick 2–9 riders in turn order','Elige de 2 a 9 en orden de turno'):tr('Choose a rider','Elige piloto'))+'</h3><div class="mxPeople">'+names.map((n,i)=>{
    const j=riders.indexOf(i);return btn('kid'+i,face(i)+'<b>'+n+'</b>'+(j>=0?'<i>'+(party?j+1:'✓')+'</i>':''),'','style="--paint:'+colors[i]+'" aria-pressed="'+(j>=0)+'"')
   }).join('')+'</div><h3>'+tr('Contest','Concurso')+' <span>45 s</span></h3>'+
   options(['mix','wheel','drift'],mode,'mode',modeName)+
   '<h3>'+tr('Course','Circuito')+'</h3><div class="mxTracks">'+Object.keys(TRACKS).map(x=>btn('map'+x,'<b>'+tr(...TRACKS[x].name)+'</b>','','style="background-image:linear-gradient(transparent,#081529e8),url(art/kart-'+x+'.webp?v=1)" aria-pressed="'+(x===track)+'"')).join('')+'</div>'+
   '<div class="mxBar"><span>'+(party?tr('Pass the phone','Por turnos')+' · '+riders.length:tr('Best','Récord')+' · '+best(current()))+'</span>'+btn('start',tr('Ride','Correr')+' →','mxGo',party&&riders.length<2?'disabled':'')+'</div></div></div>');
}
function ready(){
 stop();phase='ready';root.dataset.stage='ready';
 const i=current();
 layer('<div class="mxCenter"><div class="mxCard"><small>'+modeName(mode)+' · '+(rounds.length+1)+' / '+riders.length+'</small>'+face(i)+'<h2>'+names[i]+'</h2><p>'+tr('Auto-drive is on. Steer for coins and boost pads.','Avance automático. Gira por monedas y turbos.')+'</p><p><b>Wheelie</b> · '+tr('Hold, then tap to stay in green.','Mantén y luego toca para seguir en verde.')+'</p><p><b>'+modeName('drift')+'</b> · '+tr('Hold in curves. Release before red to score. Tap on a jump to whip!','Mantén en las curvas. Suelta antes del rojo para sumar. ¡Toca en el salto para girar!')+'</p><strong>'+(mode==='mix'?tr('Chain tricks up to ×5','Combina trucos hasta ×5'):modeName(mode)+' ×2')+'</strong><footer>'+btn('menu',tr('Exit','Salir'),'mxGlass')+btn('go',tr('Go!','¡Vamos!'),'mxGo')+'</footer></div></div>');
}
let renderer,cam,world,road,model,fx,a,raf,last,dtSum,liveTime,toastTime,count,quality=1,frames,slow;
const keys=new Set(),pointers=new Map(),clear=()=>{keys.clear();pointers.clear();root.querySelectorAll('.pressed').forEach(b=>b.classList.remove('pressed'))};
function stop(){
 token++;cancelAnimationFrame(raf);clear();stopMotor();
 if(world){fx.clear();world.dispose();world=null;fx=null;model=null}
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
   road=buildTrack(track);road.boxes=[];
   road.ramps=[.14,.34,.56,.81].map(f=>({s:f*road.L,h:1.25}));
   world=buildWorld(renderer,road,{quality:'Medium',mx:true});
   renderer.toneMappingExposure=world.theme.exp;
   const i=current();model=motocross(names[i],colors[i],i+1);
   world.scene.add(model.root);fx=new Fx(world.scene,.55);
   a=newRide(mode);liveTime=dtSum=toastTime=0;count=4;
   renderer.domElement.hidden=false;phase='race';root.dataset.stage='race';
   const hold=(action,title,key)=>'<button data-hold="'+action+'">'+title+'<small>'+key+'</small></button>';
   layer('<div class="mxHud"><div class="mxTop"><div class="mxScore">'+face(i)+'<div><small>'+names[i]+'</small><b id="mxPoints">0</b></div></div><strong id="mxTime">45</strong>'+btn('pause','Ⅱ','mxGlass','aria-label="'+tr('Pause','Pausa')+'"')+'</div><div id="mxCoach"></div><div id="mxPop"></div><div id="mxCount"></div><div class="mxGauge"><b></b><div><i></i></div></div><footer><div>'+hold('left','‹','←')+hold('right','›','→')+'</div><div>'+hold('drift',modeName('drift'),'D')+hold('wheel','Wheelie','W')+'</div></footer></div>');
   draw(.016);last=performance.now();raf=requestAnimationFrame(tick);
 }catch(e){console.error('MX',e);stop();phase='error';layer('<div class="mxCenter"><div class="mxCard"><p>'+tr('3D could not start. Please try again.','No se pudo iniciar el juego 3D. Intenta otra vez.')+'</p>'+btn('menu',tr('Back','Volver'),'mxGo')+'</div></div>')}
}
function event(k,n){
 if(k==='coin'){ping(1190);fx.stars(model.root.position.clone().add(new T.Vector3(0,1,0)),.75);return}
 const msg={bank:'+'+n+'   ×'+a.combo,land:tr('Landed','Aterrizaje')+' +'+n,whip:'WHIP! +'+n,boost:'TURBO!',reset:tr('Try again!','¡Otra vez!'),jump:tr('Air! Tap drift','¡Salto! Toca derrape')};
 $('#mxPop').textContent=msg[k];toastTime=.85;ping(k==='reset'?115:k==='bank'?500+a.combo*95:590);
}
function draw(dt){
 const p=road.pos(a.s,a.d), angle=Math.atan2(p.tx,p.tz),v=model.root.position;
 const yaw=angle-a.steer*.135-a.skid*.54+(a.whip?Math.sin(clamp((5.6-a.up)/13.7,0,1)*Math.PI)*1.24:0);
 const slope=road.pos(a.s+1,a.d).py-p.py;
 v.set(p.px,p.py+a.y+.012,p.pz);
 model.root.rotation.set(-slope-(a.y&&!a.air?.21:0),yaw,-p.b+a.skid*.42+.21*a.steer-clamp(p.k*5,-.24,.24),'YXZ');
 model.pivot.rotation.x=-a.pitch;
 model.rider.rotation.x=a.pitch*.55+Math.sin(liveTime*27)*.012+a.bounce*.35;
 model.rider.rotation.z=-a.skid*.2;
 model.wheels.forEach(w=>w.rotation.x+=a.speed*dt/.36);
 if(!a.air&&a.speed>3){
   const n=Math.abs(a.skid)>.2?4:1;
   for(let i=0;i<n;i++)fx.pt.emit({p:new T.Vector3(v.x-.78*Math.sin(yaw),v.y+.1,v.z-.78*Math.cos(yaw)),v:new T.Vector3((Math.random()-.5)*3-p.tx*2,Math.random()*1.7+.4,(Math.random()-.5)*3-p.tz*2),life:.55,size:.2,to:n===1?.68:1.16,color:a.boost?0x57ffff:0xe59960,add:0,alpha:n===1?.26:.44,kind:'smoke'});
 }
 world.follow(v);world.update(liveTime,dt,Math.max(.01,a.time),cam);world.light(Math.ceil(a.time+3),a.time>=0);
 fx.update(dt,renderer.domElement.height);
 const port=cam.aspect<1,intro=reduce?0:clamp((-a.time-.4)/2.6,0,1)**2;
 const swing=reduce?0:a.pitch*(port?.52:.89)+a.skid*.245;
 const h=angle+swing+intro*2.52,d=(port?5.1:4.15)+.55*a.boost;
 cam.position.set(v.x-Math.sin(h)*d,p.py+(port?2.6:2.02)+a.y*.5+a.pitch*.38,v.z-Math.cos(h)*d);
 const floor=world.land(cam.position.x,cam.position.z);
 if(Math.abs(floor-p.py)<4)cam.position.y=Math.max(cam.position.y,floor+.58);
 const look=road.pos(a.s+(1-intro)*Math.max(.25,2.6-2.1*a.pitch),a.d);
 cam.lookAt(look.px,look.py+1.01+a.y*.71+a.pitch*.59,look.pz);renderer.render(world.scene,cam);
 const digit=Math.ceil(-a.time);
 if(digit!==count){count=digit;$('#mxCount').textContent=digit>0?digit:digit===0?tr('GO!','¡YA!'):'';if(digit>=0)ping(digit?370:820)}
 const drift=a.trick==='drift',ratio=drift?a.hold/2.65:a.pitch/1.18,bar=$('.mxGauge');
 bar.hidden=!a.trick&&!a.pitch;bar.classList.toggle('slide',drift);
 bar.querySelector('i').style.left=(100*ratio)+'%';
 bar.querySelector('b').textContent=(ratio>.81?tr('Release!','¡Suelta!'):modeName(drift?'drift':'wheel'))+'  +'+Math.floor(a.pending*a.combo);
 $('#mxTime').textContent=Math.ceil(a.left);$('#mxPoints').textContent=a.score;
 $('#mxCoach').textContent=a.trick?(a.sweet?'★ ':'')+Math.floor(drift?a.drift:a.wheelie)+' m  ·  ×'+a.combo: a.time<0?modeName(mode):a.chain?'×'+a.combo+'   '+tr('Next trick!','¡Otro truco!'):Math.abs(a.bend)>.012?modeName('drift')+' '+(a.bend>0?'←':'→'):'↑ Wheelie';
 $('#mxPop').hidden=(toastTime-=dt)<=0;
}
function tick(t){
 if(phase!=='race')return;
 const elapsed=Math.max(0,(t-last)/1000);last=t;
 if(document.hidden||elapsed>2){pause();return}
 const dt=Math.min(.2,elapsed);liveTime+=dt;dtSum+=dt;
 const active=new Set([...keys,...pointers.values()]);
 const input={steer:+active.has('right')-Number(active.has('left')),wheel:active.has('wheel'),drift:active.has('drift')};
 while(dtSum>=1/90){step(a,road,input,1/90,event);dtSum-=1/90}
 if((slow+=dt)>2){if(frames/slow<38&&quality>.65){quality*=.83;resize()}slow=frames=0}frames++;
 rpm(a.speed);draw(dt);
 if(a.left<=0){finish();return}
 raf=requestAnimationFrame(tick);
}
function pause(){
 if(phase!=='race')return;
 phase='pause';cancelAnimationFrame(raf);clear();stopMotor();
 $('.mxLayer').insertAdjacentHTML('beforeend','<div class="mxCenter"><div class="mxCard"><h2>'+tr('Paused','Pausa')+'</h2>'+sound()+'<footer>'+btn('menu',tr('Exit cup','Salir'),'mxGlass')+btn('resume',tr('Resume','Seguir'),'mxGo')+'</footer></div></div>');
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
function finish(){
 const i=current(),pb=a.score>best(i);
 record[key(i)]=Math.max(best(i),a.score);save();rounds.push({i,score:a.score});
 stop();phase='result';root.dataset.stage='result';ping(820,.4);
 const more=rounds.length<riders.length,sorted=[...rounds].sort((a,b)=>b.score-a.score);
 const title=more?tr('Standings','Posiciones'):party?sorted.filter(x=>x.score===sorted[0].score).map(x=>names[x.i]).join(' & ')+' ★':pb?tr('New record!','¡Nuevo récord!'):tr('Finish!','¡Meta!');
 layer('<div class="mxCenter"><div class="mxCard"><small>'+modeName(mode)+' · '+tr(...TRACKS[track].name)+'</small><h2>'+title+'</h2>'+
 sorted.map(({i,score},j)=>'<div class="mxRow">'+(sorted.findIndex(x=>x.score===score)+1)+face(i)+names[i]+'<b>'+score+'</b></div>').join('')+
 '<p>'+names[i]+' · Wheelie '+Math.floor(a.bestWheelie)+' m · '+modeName('drift')+' '+Math.floor(a.bestDrift)+' m · '+tr('Jumps','Saltos')+' '+a.jumps+'</p><footer>'+btn('menu',tr('Menu','Menú'),'mxGlass')+btn(more?'next':'start',more?names[current()]+' →':tr('Rematch','Revancha'),'mxGo')+'</footer></div></div>');
 if(!more)celebrate();
}
root.addEventListener('click',e=>{
 const b=e.target.closest('[data-mx]');if(!b)return;const k=b.dataset.mx;unlock();
 if(k==='back')return window.KWShell.go('games');
 if(k==='sound'){record.mute=!record.mute;save();unlock();b.outerHTML=sound();return}
 if(k==='pause')return pause();
 if(k==='resume'){phase='race';$('.mxCenter').remove();last=performance.now();raf=requestAnimationFrame(tick);return}
 if(k==='start'){if(!riders.length||party&&riders.length<2)return;rounds=[];return ready()}
 if(k==='next')return ready();
 if(k==='go')return start();
 if(k==='solo'){party=false;riders=[riders[0]??0]}
 if(k==='cup'&&!party){party=true;riders=[riders[0],riders[0]===0?1:0]}
 if(k.startsWith('kid')){const i=+k.slice(3);riders=party?riders.includes(i)?riders.filter(x=>x!==i):[...riders,i]:[i]}
 if(k.startsWith('mode'))mode=k.slice(4);
 if(k.startsWith('map'))track=k.slice(3);
 const scroll=$('.mxMenu')?.scrollTop||0;rounds=[];menu();$('.mxMenu').scrollTop=scroll;
});
root.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-hold]');if(!b||phase!=='race')return;e.preventDefault();b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,b.dataset.hold);b.classList.add('pressed')});
for(const type of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(type,e=>{pointers.delete(e.pointerId);e.target.closest('[data-hold]')?.classList.remove('pressed')});
const keyMap={ArrowLeft:'left',ArrowRight:'right',KeyW:'wheel',KeyD:'drift',Space:'wheel'};
addEventListener('keydown',e=>{if(phase!=='race')return;if(e.code==='Escape')pause();const k=keyMap[e.code];if(k){e.preventDefault();keys.add(k)}});
addEventListener('keyup',e=>keys.delete(keyMap[e.code]));
addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
export function open(){root.innerHTML='<div class="mxLayer"></div>';if(renderer)root.prepend(renderer.domElement);rounds=[];menu()}
export function close(){phase='off';stop()}
