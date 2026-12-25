import {createRoom} from './arena-room.js?v=2';
import {newRide,step,HZ,ROUND} from './mx-ride.mjs?v=2';
const end=(ROUND+3)*HZ;
export const validSetup=d=>Array.isArray(d?.riders)&&d.riders.length===2&&d.riders[0]!==d.riders[1]&&
 d.riders.every(n=>Number.isInteger(n)&&n>=0&&n<9)&&['mix','drift','wheel'].includes(d.mode)&&['playa','jaguar','noche'].includes(d.track);
export const flags=input=>(input.wheel?1:0)+(input.drift?2:0);
export const controls=n=>({wheel:!!(n&1),drift:!!(n&2),steer:0});
// Only button states go into a replay. Neither side can author the other rider's points.
export function replay(mode,lane,road,inputs){
 if(typeof inputs!=='string'||inputs.length!==end||/[^0123]/.test(inputs))return null;
 const a=newRide(mode,lane);
 for(let i=0;i<end;i++)step(a,road,controls(+inputs[i]),1/HZ,()=>{});
 return a;
}
export function matchNumber(){
 return String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
}
// One room instance is reused after leaving so event listeners don't accumulate.
let shared,callbacks;
function transport(cb){
 callbacks=cb;
 return shared||=createRoom({
  onStatus:s=>callbacks.status(s),onRoom:r=>callbacks.room(r),onMessage:(...m)=>callbacks.msg(...m),holding:()=>callbacks.playing()
 });
}
export function connect({host,code,setup,linked,load,go,remote,finish,fault,status},make=transport){
 let id='',stage='join',round=1,agreed=false,ready=false,peerReady=false,built=false,peerBuilt=false,closed=false,sent=0,last=0,opTape='',ownTape='',rtt=0,timer;
 const net=make({
  status(s){if(!closed){if(s==='idle')fail();else status(net.online)}},
  playing:()=>!closed&&['load','wait','race','end'].includes(stage),
  room({members}){
   if(closed)return;
   const other=members.find(p=>!p.me&&p.card?.mx===2&&p.card.host===!host&&(!id||p.id===id));
   if(!other){if(id&&stage!=='result')fail();return}
   if(id)return;
   const cfg=host?setup:other.card.setup;
   if(!validSetup(cfg))return;
   id=other.id;stage='lobby';rtt=other.rtt||0;
   linked({riders:[...cfg.riders],track:cfg.track,mode:cfg.mode});
  },
  msg(c,d,f){
   if(closed||id!==f||!d||typeof d!=='object')return;
   if(d.n===round+1&&c==='ready'&&stage==='result'){agreed=true;return}
   if(d.n!==round)return;
   if(c==='ready'){peerReady=true;begin()}
   if(c==='loaded'){peerBuilt=true;launch()}
   if(c==='go'&&!host&&stage==='wait'&&built){stage='race';go(Math.min(150,rtt/2))}
   if((stage==='race'||stage==='end')&&c==='button'&&Number.isInteger(d.t)&&d.t>last&&d.t<=end&&[0,1,2,3].includes(d.b)){
    last=d.t;remote(controls(d.b));
   }
   if((stage==='race'||stage==='end')&&c==='tape'&&typeof d.s==='string'&&d.s.length===end&&!/[^0123]/.test(d.s)){
    opTape=d.s;resolve();
   }
  }
 });
 function send(c,data={},reliable=true){if(!closed&&id)net.send(c,{...data,n:round},{to:id,reliable})}
 function deadline(ms){clearTimeout(timer);timer=setTimeout(fail,ms)}
 function fail(){if(closed)return;leave();fault()}
 function begin(){
  if(!peerReady||!ready||stage!=='lobby')return;
  stage='load';deadline(32000);net.hold(22000);load();
 }
 function launch(){
  if(!host||!built||!peerBuilt||stage!=='wait')return;
  stage='race';send('go');go(0);
 }
 function resolve(){
  if(!opTape||stage!=='end')return;
  clearTimeout(timer);stage='result';finish(opTape);
 }
 function leave(){closed=true;clearTimeout(timer);net.leave(true)}
 net.setCard({mx:2,host,setup:host?setup:null});net.join('mx-duel-2-'+code);
 return {
  host,leave,
  ready(){
   if(stage==='result'){
    stage='lobby';round++;ready=built=peerBuilt=false;peerReady=agreed;agreed=false;
    sent=last=0;opTape=ownTape='';
   }
   if(stage!=='lobby'||ready)return;
   ready=true;deadline(60000);send('ready');begin();
  },
  loaded(){if(stage!=='load')return;net.ready();stage='wait';built=true;send('loaded');launch()},
  running(){clearTimeout(timer);net.setInfo('game',String(round))},
  push(input){
   const b=flags(input);ownTape+=b;
   if(b!==sent||ownTape.length%10===0){sent=b;send('button',{t:ownTape.length,b},false)}
  },
  done(){if(stage!=='race')return;stage='end';deadline(18000);send('tape',{s:ownTape});resolve()}
 };
}
