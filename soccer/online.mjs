import {createRoom} from '../arena-room.js?v=2';
import {names,frame} from './match.mjs?v=2';
export const code=()=>String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
const count=(x,n)=>Number.isInteger(x)&&x>=0&&x<n;
const ok=(x,n,bound=1e5)=>Array.isArray(x)&&x.length===n&&x.every(z=>Number.isFinite(z)&&Math.abs(z)<=bound);
const valid=cfg=>cfg&&Array.isArray(cfg.ids)&&cfg.ids.length===2&&cfg.ids[0]!==cfg.ids[1]&&cfg.ids.every(x=>count(x,names.length))&&typeof cfg.squad==='boolean';
const phases=['kickoff','live','goal','over'];
export function packet(g){
 const f=frame(g),round=x=>Math.round(x*1000)/1000;
 return [phases.indexOf(g.phase),round(g.time),round(g.delay),g.ot?1:0,g.seq,g.goal,g.last,g.scorer,g.stage,...g.score,f.ball.map(round),g.riders.map((p,j)=>[...f.r[j].map(round),p.goals,p.shots,p.saves])];
}
export function receive(g,p){
 if(!Array.isArray(p)||p.length!==13||!ok(p.slice(0,11),11,100)||!count(p[0],4)||!ok(p[11],6)||
 !Array.isArray(p[12])||p[12].length!==g.riders.length||!p[12].every(r=>ok(r,11,10000))||
 !count(p[5]+1,3)||!count(p[6]+1,g.riders.length+1)||!count(p[7]+1,g.riders.length+1)||
 !count(p[9],4)||!count(p[10],4)||p[1]<0||p[2]<0||p[0]>=2&&p[5]<0)return false;
 g.phase=phases[p[0]];g.time=p[1];g.delay=p[2];g.ot=!!p[3];g.seq=p[4];g.goal=p[5];g.last=p[6];g.scorer=p[7];g.stage=p[8];g.score=p.slice(9,11);
 const b=g.ball;
 [b.x,b.y,b.z,b.rx,b.rz,b.hot]=p[11];
 g.riders.forEach((r,i)=>{
  [r.x,r.z,r.face,r.lean,r.boost,r.charge,r.impact,r.vx,r.goals,r.shots,r.saves]=p[12][i];r.vz=0
 });
 return true;
}
// Use a single instance so a new challenge does not register more page listeners.
let room,hooks;
function channel(next){
 hooks=next;
 return room||=createRoom({onStatus:(...a)=>hooks.onStatus(...a),onRoom:r=>hooks.onRoom(r),onMessage:(...msg)=>hooks.onMessage(...msg),holding:()=>hooks.holding()});
}
export function connect(host,key,cfg,cb,factory=channel){
 let peer=null,state='search',round=1,me=false,you=false,loaded=false,other=false,requested=false,closed=false,timeout;
 let outgoing=0,incoming=0,gt=0;
 const net=factory({
  onStatus(s,x){if(closed)return;if(s==='idle')fail();else if(!peer)cb.status(x?.online)},
  holding:()=>!closed&&['loading','play'].includes(state),
  onRoom({members}){
   if(closed)return;
   if(peer){if(!members.some(p=>p.id===peer)&&state!=='end')fail();return}
   const rival=members.find(p=>!p.me&&p.card?.soccer===1&&p.card.host===!host&&p.phase==='lobby');
   if(!rival)return;
   const settings=host?cfg:rival.card.cfg;if(!valid(settings))return;
   peer=rival.id;state='lobby';clearTimeout(timeout);
   cb.paired({mode:'online',squad:settings.squad,ids:[...settings.ids],hard:false});
  },
  onMessage(type,data,sender){
   if(closed||sender!==peer||!Array.isArray(data))return;
   const [n,t,p]=data;
   if(n===round+1&&state==='end'&&type==='ready'){requested=true;return}
   if(n!==round)return;
   if(type==='ready'){you=true;begin()}
   if(type==='loaded'){other=true;go()}
   if(type==='start'&&!host&&loaded&&state==='loading')run();
   if(state!=='play'||!Number.isSafeInteger(t)||t<=incoming)return;
   if(host&&type==='input'&&ok(p,3,1)){incoming=t;cb.input({x:p[0],z:p[1],boost:!!p[2]})}
   if(!host&&type==='state'&&cb.snapshot(p)){incoming=t;if(p[0]===3)state='end'}
  }
 });
 const send=(type,p=null,reliable=true)=>net.send(type,[round,++outgoing,p],{to:peer,reliable});
 function deadline(ms){clearTimeout(timeout);timeout=setTimeout(fail,ms)}
 function begin(){
  if(!me||!you||state!=='lobby')return;
  state='loading';net.hold(22000);deadline(30000);cb.prepare();
 }
 function run(){clearTimeout(timeout);state='play';net.setInfo('game','soccer'+round);cb.start()}
 function go(){if(host&&state==='loading'&&loaded&&other){send('start');run()}}
 function leave(){clearTimeout(timeout);closed=true;net.leave(true)}
 function fail(){if(!closed){leave();cb.failed()}}
 net.setCard({soccer:1,host,cfg:host?{squad:cfg.squad,ids:cfg.ids}:null});deadline(110000);net.join('moto-soccer1-'+key);
 return {
  host,leave,
  ready(){
   if(state==='end'){
    state='lobby';round++;me=loaded=other=false;you=requested;requested=false;gt=0;
   }
   if(state!=='lobby'||me)return;
   me=true;deadline(70000);send('ready');begin();
  },
  loaded(){if(state!=='loading')return;net.ready();loaded=true;send('loaded');go()},
  update(g,input,dt,force){
   if(closed||state!=='play')return;
   gt-=dt;if(gt>0&&!force)return;
   gt=.047;
   if(host){
    send('state',packet(g),!!force);
    if(g.phase==='over')state='end';
   }else send('input',[input.x,input.z,+input.boost],!!force);
  }
 };
}
