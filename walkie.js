/* Fleet walkie. One media stream per peer for the life of a channel.
   The microphone starts disabled. Push-to-talk gates the track locally.
   Audio and discovery require network service, and a peer on the channel. */
(()=>{
'use strict';
if(window.__wkInternetInit)return;
window.__wkInternetInit=1;
const $=id=>document.getElementById(id),v=$('v-walkie');
if(!v)return;
const tr=(en,es)=>document.documentElement.lang==='es'?es:en;
const power=$('wkEnable'),ptt=$('wkPtt'),chans=$('wkChans'),fleet=$('wkFleet'),status=$('wkStatus'),wake=$('wkWake');
const names=['','Herradura 1','Herradura 2','Los Sueños','Tárcoles'];
let name='';
try{name=localStorage.getItem('wk.name')||'';}catch{}
if(!name){
 name='Bote '+Math.floor(100+Math.random()*900);
 try{localStorage.setItem('wk.name',name);}catch{}
}
let enabled=false,channel=1,client,room,profile,epoch=0,connection='off',ctx,sessionType,mic,micPending;
let talk=false,held=null,timer,retry,requested=0,serial=0;
let needsReconnect=false,restart=null,attempts=0;
const peers=new Map(), remote=new Map(), links=new Set();
const txIds=()=>[...peers].filter(([id,p])=>p.tx&&remote.has(id)&&!remote.get(id).blocked).map(([id])=>id);
const peerName=id=>peers.get(id)?.name||'Bote '+String(id).slice(0,4);
function duck(on){
 const a=$('audio');if(!a)return;
 try{
   if(on){if(a.__vol==null)a.__vol=a.volume;a.volume=Math.min(a.__vol,.12);}
   else if(a.__vol!=null){a.volume=a.__vol;a.__vol=null;}
 }catch{}
}
function makeBoat(label,sub,rx){
 const d=document.createElement('div');d.className='wk-boat'+(rx?' rx':'');
 const dot=document.createElement('i');dot.className='dot';
 const body=document.createElement('div'),small=document.createElement('small');
 body.textContent=label;small.textContent=sub;body.appendChild(small);d.append(dot,body);return d;
}
function render(){
 const n=peers.size,ids=txIds(),ready=connection==='room'&&n>0,blocked=[...remote.values()].some(a=>a.blocked);
 const starting=connection==='starting',offline=connection==='offline';
 const micOK=mic?.getAudioTracks().some(t=>t.readyState==='live'&&!t.muted);
 power.setAttribute('aria-pressed',String(enabled));power.textContent=enabled?tr('Radio on · Turn off','Radio activa · Apagar'):tr('Turn on radio','Encender radio');
 $('wkConn').classList.toggle('off',!ready);$('wkConnTxt').textContent=!enabled?tr('Off','Apagada'):offline?tr('Offline','Sin internet'):starting?tr('Connecting…','Conectando…'):!n?tr('Waiting for boats','Buscando botes'):n+' '+tr(n===1?'other boat':'other boats',n===1?'otro bote':'otros botes');
 $('wkChannel').textContent=tr('Channel','Canal');
 $('wkPeers').textContent=tr('Boats on channel','Botes en el canal')+' · '+names[channel];
 $('wkHelp').textContent=tr('Internet required on both phones. Open channel. Not an emergency radio.','Ambos teléfonos necesitan internet. Canal abierto. No es radio de emergencia.');
 $('wkHelp2').textContent=tr('Choose the same channel. Turn on audio, allow the microphone, then hold to talk and release to listen. If a call pauses audio, tap Restore sound.','Elijan el mismo canal. Enciendan la radio y permitan el micrófono. Mantengan el botón para hablar y suelten para escuchar. Si una llamada pausa el audio, toquen Recuperar sonido.');
 ptt.disabled=!ready;ptt.classList.toggle('tx',talk);ptt.classList.toggle('wkListening',!talk&&ids.length>0);
 ptt.setAttribute('aria-pressed',String(talk));
 ptt.querySelector('span').textContent=talk?tr('Talking','Hablando'):ids.length?tr('Listening','Escuchando'):tr('Hold','Mantén');
 ptt.querySelector('small').textContent=talk?tr('release to listen','suelta para oír'):ids.length?tr('Receiving','Recibiendo'):tr('to talk','para hablar');
 wake.hidden=!(enabled&&(blocked||(!micOK&&!micPending&&connection==='room')));
 wake.textContent=blocked?tr('Restore sound','Recuperar sonido'):tr('Enable microphone','Permitir micrófono');
 status.textContent=!enabled?tr('Turn on to listen and talk.','Enciende para escuchar y hablar.'):
 offline?tr('Reconnecting when internet returns…','Esperando a que vuelva internet…'):
 starting?tr('Joining ','Entrando a ')+names[channel]+'…':
 connection==='failed'?tr('Connection failed. Turn off and on to retry.','Falló la conexión. Apaga y vuelve a encender.'):
 blocked?tr('Tap to restore incoming audio.','Toca para recuperar el audio.'):
 talk?tr('Sending on ','Enviando en ')+names[channel]:
 ids.length?tr('Listening to ','Escuchando a ')+ids.map(peerName).join(', '):
 !n?tr('No other boat yet. Choose the same channel on both phones.','Aún no hay otro bote. Usa el mismo canal en ambos teléfonos.'):
 !micOK?micPending?tr('Waiting for microphone…','Esperando micrófono…'):tr('Listen only. Allow the microphone to talk.','Solo escucha. Permite el micrófono para hablar.'):
 links.size?tr('Ready. Release to listen.','Lista. Suelta para escuchar.'):tr('Setting up audio…','Preparando audio…');
 duck(talk||ids.length>0);
 fleet.replaceChildren(makeBoat(name,tr('You','Tú'),talk));
 for(const [id,p] of peers)fleet.appendChild(makeBoat(peerName(id),ids.includes(id)?tr('Speaking','Hablando'):remote.get(id)?.blocked?tr('Audio paused','Audio en pausa'):remote.has(id)?tr('Audio linked','Audio conectado'):tr('Connected','Conectado'),ids.includes(id)));
 window.dispatchEvent(new Event('kw-radio'));
}
function resume(){
 try{
  if(navigator.audioSession){sessionType??=navigator.audioSession.type;navigator.audioSession.type='play-and-record';}
  if(!ctx||ctx.state==='closed'){
    ctx=new(window.AudioContext||window.webkitAudioContext)();
    ctx.onstatechange=()=>{if(enabled&&ctx&&ctx.state!=='running'&&[...remote.values()].some(r=>r.src)){for(const r of remote.values())if(r.src)r.blocked=true;render();}};
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
 }catch{}
}
function clearAudio(id){
 const r=remote.get(id);if(!r)return;
 remote.delete(id);r.src?.disconnect();r.audio.onpause=null;r.audio.pause();r.audio.srcObject=null;r.audio.remove();
}
async function play(id,r){
 if(!enabled||remote.get(id)!==r||r.playing)return;
 r.playing=true;
 // A real playing media element starts the browser's remote WebRTC playout.
 // Only use a Web Audio source as the alternate output. Never play both.
 try{
  r.src?.disconnect();r.src=null;r.audio.muted=false;
  await r.audio.play();
  if(remote.get(id)!==r)return;
  r.blocked=false;
 }catch{
  if(remote.get(id)!==r)return;
  r.blocked=true;
  if(ctx?.state==='running'){
    try{r.audio.muted=true;r.src=ctx.createMediaStreamSource(r.stream);r.src.connect(ctx.destination);r.blocked=false;}catch{}
  }
 }finally{r.playing=false;if(remote.get(id)===r)render();}
}
function receive(stream,id,meta){
 if(!stream.getAudioTracks().length)return;
 clearAudio(id);
 const audio=document.createElement('audio');
 audio.setAttribute('playsinline','');audio.autoplay=true;audio.controls=false;audio.hidden=true;
 audio.muted=false;audio.volume=1;audio.srcObject=stream;
 const r={audio,stream,blocked:false,playing:false};
 remote.set(id,r);v.appendChild(audio);
 const current=peers.get(id)||{};peers.set(id,current);
 if(!meta?.persistent&&!current.version)current.tx=true;
 audio.onpause=()=>{if(enabled&&!r.playing&&!r.src&&remote.get(id)===r){r.blocked=true;render();}};
 const end=()=>{if(remote.get(id)===r){clearAudio(id);current.tx=false;render();}};
 stream.addEventListener('inactive',end);
 for(const t of stream.getAudioTracks()){
  t.addEventListener('ended',end);
  t.addEventListener('unmute',()=>{if(audio.paused||r.blocked)play(id,r);});
  t.addEventListener('mute',()=>{if(!current.version&&remote.get(id)===r){current.tx=false;render();}});
 }
 play(id,r);render();
}
function restore(){
 if(!enabled||document.hidden)return;
 resume();
 for(const [id,r] of remote)if(r.blocked||r.audio.paused||r.src)play(id,r);
}
function announce(){
 if(profile)profile.set({name,version:5,tx:talk}).catch(()=>{});
}
async function link(id){
 if(!room||!mic||links.has(id)||!peers.has(id))return;
 const targetRoom=room,local=mic;
 links.add(id);
 try{
  await targetRoom.addStream(local,{target:id,metadata:{kind:'walkie',name,persistent:true}});
  if(room===targetRoom&&local===mic)render();
 }catch{
  if(room!==targetRoom||mic!==local)return;
  links.delete(id);render();
  clearTimeout(retry);
  retry=setTimeout(()=>{if(enabled&&room===targetRoom&&mic===local)for(const id of peers.keys())link(id);},3200);
 }
}
function closeMic(){
 serial++;micPending=null;
 const stream=mic;mic=null;
 if(stream){stream.getTracks().forEach(t=>{t.enabled=false;t.stop();});try{room?.removeStream(stream);}catch{}}
 links.clear();
}
async function microphone(){
 if(mic?.getAudioTracks().some(t=>t.readyState==='live'&&!t.muted))return mic;
 if(micPending)return micPending;
 if(!enabled||!navigator.mediaDevices?.getUserMedia)return;
 closeMic();const token=serial;
 const request=navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1},video:false});
 micPending=request.then(stream=>{
   const t=stream.getAudioTracks()[0];if(t)t.enabled=false;
   if(!enabled||token!==serial||!t){stream.getTracks().forEach(t=>t.stop());return;}
   mic=stream;
   for(const id of peers.keys())link(id);
   t.onended=()=>{if(mic===stream){release();closeMic();render();}};
   t.onmute=()=>{if(mic===stream){release();render();}};t.onunmute=()=>{if(mic===stream)render();};
   return stream;
 }).catch(()=>null).finally(()=>{if(token===serial){micPending=null;render();}});
 return micPending;
}
function release(){
 const was=talk;held=null;talk=false;clearTimeout(timer);
 if(mic)mic.getAudioTracks().forEach(t=>t.enabled=false);
 if(was){announce();render();}
}
async function press(key){
 if(!enabled||held!==null||ptt.disabled||!room||!peers.size||document.hidden)return;
 held=key;restore();const r=room;
 const input=await microphone();
 if(held!==key||!enabled||r!==room||!input||document.hidden||!peers.size){if(!input&&held===key)release();return;}
 if(!links.size){release();render();return;}
 talk=true;input.getAudioTracks().forEach(t=>t.enabled=true);
 announce();render();timer=setTimeout(release,60000);
}


function scheduleReconnect(delay){
 clearTimeout(restart);
 if(!enabled||peers.size||attempts>=4)return;
 restart=setTimeout(()=>{
  if(!enabled||!navigator.onLine||peers.size||document.hidden)return;
  attempts++;needsReconnect=true;connect();
 },delay+Math.random()*1100);
}
function bind(r){
 r.onUserJoin(({userId:id})=>{
   if(room!==r)return;
   if(!peers.has(id))peers.set(id,{});
   clearTimeout(restart);needsReconnect=false;attempts=0;
   link(id);render();
 });
 r.onUserLeave(({userId:id})=>{
   if(room!==r)return;
   peers.delete(id);links.delete(id);clearAudio(id);if(!peers.size)release();render();
 });
 r.onPeerStream((stream,info)=>{
   if(r!==room||info.metadata?.kind!=='walkie')return;
   receive(stream,info.userId,info.metadata);
 });
 profile=r.makeUserState('profile',{name,version:5,tx:false});
 profile.onChange((value,info)=>{
   if(room!==r||info.self||info.removed||!value)return;
   const id=info.userId,peer=peers.get(id)||{};
   if(typeof value.name==='string')peer.name=value.name.slice(0,40);
   peer.version=Number(value.version)||0;if(peer.version)peer.tx=value.tx===true;
   peers.set(id,peer);
   if(peer.tx&&remote.get(id)?.audio.paused)play(id,remote.get(id));
   render();
 });
 r.onError(e=>{
   if(room!==r)return;
   if(['banned','room-full','identity-failed'].includes(e.code)){disconnect();connection='failed';render();return;}
   if(!peers.size&&['peer-connect-failed','handshake-failed','peer-error'].includes(e.code))scheduleReconnect(2000+attempts*3000);
 });
 announce();
}
let leaving=Promise.resolve();
function disconnect(){
 epoch++;clearTimeout(restart);clearTimeout(retry);release();
 const old=room;room=null;profile=null;
 for(const id of remote.keys())clearAudio(id);
 links.clear();peers.clear();duck(false);
 if(old)leaving=Promise.resolve().then(()=>old.leave()).catch(()=>{});
}
async function connect(){
 disconnect();
 if(!enabled)return;
 if(navigator.onLine===false){connection='offline';render();return;}
 const token=epoch;connection='starting';requested=Date.now();render();
 try{
  client??=await import('./radio-core.mjs?v=1');
  await leaving;
  if(epoch!==token||!enabled)return;
  room=client.joinRoom({
      appId: 'plw2026.github.io/kike-world',
      identity: 'none',
      relayConfig: {redundancy: 5, warnOnRelayFailure: false}
    }, 'fleet-channel-' + channel);
  bind(room);connection='room';render();if(needsReconnect)scheduleReconnect(9400+attempts*3400);
 }catch{
  if(epoch!==token)return;
  disconnect();connection='failed';render();
 }
}
function off(){
 enabled=false;needsReconnect=false;attempts=0;disconnect();closeMic();connection='off';
 if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});ctx=null;
 try{if(navigator.audioSession&&sessionType!=null)navigator.audioSession.type=sessionType;}catch{}
 sessionType=null;render();
}
power.onclick=()=>{
 if(enabled)return off();
 enabled=true;
 if(navigator.onLine!==false){resume();microphone();}
 connect();
};
wake.onclick=()=>{restore();microphone();};
ptt.addEventListener('pointerdown',e=>{
 if(e.isPrimary===false||e.button!==0||ptt.disabled)return;
 e.preventDefault();try{ptt.setPointerCapture(e.pointerId);}catch{}
 press(e.pointerId);
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])ptt.addEventListener(event,e=>{if(e.pointerId===held)release();});
ptt.addEventListener('contextmenu',e=>e.preventDefault());
ptt.onkeydown=e=>{if([' ','Enter'].includes(e.key)&&!e.repeat){e.preventDefault();press(e.key);}};
ptt.onkeyup=e=>{if(e.key===held){e.preventDefault();release();}};
ptt.onblur=release;
chans.onclick=e=>{
 const c=e.target.closest('[data-ch]');if(!c||+c.dataset.ch===channel)return;
 release();channel=+c.dataset.ch;
 for(const b of chans.querySelectorAll('[data-ch]')){b.classList.toggle('on',b===c);b.setAttribute('aria-pressed',String(b===c));}
 if(enabled){restore();needsReconnect=peers.size>0;attempts=0;connect();}else render();
};
window.addEventListener('offline',()=>{if(enabled){needsReconnect=needsReconnect||peers.size>0;attempts=0;disconnect();connection='offline';render();}});
window.addEventListener('online',()=>{if(enabled){restore();if(!mic)microphone();connect();}});
window.addEventListener('blur',release);
window.addEventListener('pagehide',off);
document.addEventListener('visibilitychange',()=>{if(document.hidden)release();else if(enabled){restore();if(needsReconnect&&!peers.size)scheduleReconnect(3500);}});
new MutationObserver(()=>{if(!v.classList.contains('show'))release();else restore();}).observe(v,{attributes:true,attributeFilter:['class']});
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
setInterval(()=>{
 if(!enabled||document.hidden||connection!=='room'||peers.size||!navigator.onLine)return;
 if(Date.now()-requested>22000&&!Object.values(client.getRelaySockets()).some(s=>s?.readyState===1))connect();
},8000);
for(const b of chans.querySelectorAll('[data-ch]'))b.setAttribute('aria-pressed',String(b.classList.contains('on')));
window.__walkie={press,release,state:()=>({enabled,channel,connected:!!(room&&peers.size),peers:[...peers.keys()].map(id=>({id,name:peerName(id)})),txActive:talk,receiving:txIds(),audioState:ctx?.state||'off',microphone:mic?.getAudioTracks().map(t=>({readyState:t.readyState,enabled:t.enabled,muted:t.muted}))||[]})};
render();
})();

