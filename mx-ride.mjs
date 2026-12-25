import {clamp,damp} from './kart/track.mjs?v=1';
export const HZ=90,ROUND=45;
export function setupCourse(track,duel){
 track.boxes=[];
 track.ramps=[.062,.204,.369,.514,.688,.828,.956].map((f,i)=>({s:track.L*f,h:[1.6,2,1.45,2.1,1.55,2,1.7][i]}));
 if(duel){track.pads=[];track.coins=[]}
 else{
  const clear=p=>!track.ramps.some(r=>track.wrap(p.s-r.s+8)<36);
  track.pads=track.pads.filter(clear);
  track.coins=track.coins.filter(clear);
 }
 return track;
}
export function newRide(mode,lane=0){
 return {mode,lane,time:-3,tick:0,left:ROUND,s:0,d:lane*1.48,speed:0,steer:0,skid:0,pitch:0,rate:0,
  score:0,combo:1,chain:0,cooldown:0,air:0,y:0,bounce:0,boost:0,coins:0,wheelie:0,drift:0,
  carry:0,bestWheelie:0,bestDrift:0,jumps:0,trick:'',pending:0,hold:0,perfect:0,skill:0,
  flips:0,whips:0,spin:0,twist:0,gear:1,bend:0,streak:0,rev:0,fast:0,lead:0,hot:0};
}
export function step(a,track,input,dt,emit){
 if(a.left<=0)return;
 a.time=++a.tick/HZ-3;
 if(a.time<0)return;
 a.left=Math.max(0,ROUND-a.time);
 const q=track.at(a.s),bend=track.at(a.s+10).k,steer=a.lane?0:clamp(input.steer||0,-1,1);
 a.bend=bend;
 for(const k of ['cooldown','boost','chain','hot','fast'])a[k]=Math.max(0,a[k]-dt);
 if(!a.chain&&!a.trick)a.combo=1;
 a.steer=damp(a.steer,steer,10,dt);
 const slide=input.drift&&!a.cooldown&&!a.air;
 if(!slide)a.side=0;else if(!a.side)a.side=Math.abs(a.steer)>.25?Math.sign(a.steer):Math.abs(bend)>.003?-Math.sign(bend):a.lane||1;
 a.skid=damp(a.skid,slide?a.side:0,7,dt);
 const corner=Math.min(Math.abs(bend)*150,6);
 const throttle=a.cooldown?11:24.8-corner+(a.boost?8:0)+(a.fast?4:0)-(slide?2:0)-(input.brake?10:0);
 const before=a.s;
 if(a.lane){
  // A paired run keeps both players in sight. Each player's performance moves their own bike.
  a.pace=damp(a.pace||0,24.5-Math.min(Math.abs(track.at((a.dist||0)+10).k)*140,5),2.1,dt);
  a.dist=(a.dist||0)+a.pace*dt;
  a.lead=damp(a.lead,a.cooldown?-1.6:a.boost?1.4:0,3,dt);
  a.s=a.dist+a.lead;
  a.d=a.lane*1.47-.25*a.skid;
 }else{
  a.speed=damp(a.speed,throttle,a.cooldown?4:1.94,dt);
  a.s+=a.speed*dt;
  a.d+=(-a.steer*8.6-a.d*(steer?.24:.63)-a.skid*1.45)*dt;
  if(Math.abs(a.d)>q.w-.72){a.d=Math.sign(a.d)*(q.w-1.15);if(!a.cooldown)miss()}
 }
 const ds=a.s-before;
 if(a.lane)a.speed=ds/dt;
 if(a.speed>([0,9,16,22,28,90][a.gear]))a.gear++;
 if(a.gear>1&&a.speed<([0,0,6,13,18,24][a.gear]))a.gear--;
 function miss(){
  a.pitch=a.rate=a.hold=a.pending=a.chain=a.skid=a.carry=0;
  a.trick='';a.combo=1;a.cooldown=.78;a.boost=0;
  emit('reset');
 }
 function award(n,kind,clean){
  const score=Math.round(n*a.combo*(a.left<=10?2:1));
  a.score+=score;
  if(clean){a.perfect++;a.boost=1.25;a.hot=.7}
  a.combo=Math.min(5,a.combo+1);a.chain=3.45;a.streak=Math.max(a.streak,a.combo);emit(kind,score);
 }
 function bank(){
  if(a.hold>.17){
   const clean=a.carry>.105;
   award(a.pending+(clean?115:0),clean?'perfect':'bank',clean);
   a.skill++;
  }
  a.trick='';a.hold=a.pending=a.carry=0;
 }
 a.bounce=damp(a.bounce,0,8,dt);
 if(!a.air){
  a.y=0;
  for(const r of track.ramps){
   const x=track.wrap(r.s-a.s);
   if(x<=7)a.y=r.h*Math.pow(1-x/7,1.35);
   if(track.wrap(a.s-r.s)<ds){
    a.air=1;a.y=r.h;a.up=7+r.h*.8;a.rate=0;a.fly=0;a.launch=r.h;
    a.duration=(a.up+Math.sqrt(a.up*a.up+34*r.h))/17;
    a.flip=a.whip=false;a.spin=a.twist=0;bank();emit('jump');break;
   }
  }
 }else{
  a.fly+=dt;a.up-=17*dt;a.y+=a.up*dt;
  if(a.y<=0){
   a.air=a.pitch=a.y=a.rate=a.spin=a.twist=0;a.bounce=1;a.jumps++;
   if(a.flip||a.whip){
    if(a.flip)a.flips++;if(a.whip)a.whips++;
    award(a.flip&&a.whip?585:a.flip?340:260,a.flip&&a.whip?'double':a.flip?'flip':'whip',true);
   }else {a.score+=35;emit('land',35)}
   a.flip=a.whip=false;
  }
 }
 if(a.air){
  const f=a.fly/a.duration;
  if(f<.46){
   if(input.drift&&!a.whip){a.whip=true;a.whipAt=f}
   if(input.wheel&&!a.flip){a.flip=true;a.flipAt=f}
  }
  const fraction=t=>clamp((f-t)/(.97-t),0,1);
  if(a.whip)a.twist=Math.sin(Math.PI*fraction(a.whipAt))*1.37*(a.lane||1);
  if(a.flip){const t=fraction(a.flipAt);a.spin=Math.PI*2*t*t*(3-2*t)}
  a.pitch=damp(a.pitch,clamp(a.up*.041,-.24,.31),8,dt);
 }else{
  const pull=input.wheel&&!slide&&!a.cooldown;
  a.rate=damp(a.rate,pull?1.14:-1.37,10,dt);
  a.pitch=Math.max(0,a.pitch+a.rate*dt);
  if(!a.pitch)a.rate=0;
  if(a.pitch>1.18)miss();
  const wheel=a.pitch>.19&&!slide;
  const drifting=slide&&Math.abs(a.skid)>.26;
  const trick=wheel?'wheel':drifting?'drift':'';
  if(a.trick!==trick){bank();a.trick=trick}
  a.wheelie=wheel?a.wheelie+ds:0;a.drift=drifting?a.drift+ds:0;
  a.bestWheelie=Math.max(a.bestWheelie,a.wheelie);a.bestDrift=Math.max(a.bestDrift,a.drift);
  if(trick){
   a.hold+=dt;
   const ratio=drifting?a.hold/2.38:a.pitch/1.18;
   a.sweet=ratio>.42&&ratio<.82;
   if(a.sweet)a.carry+=dt;
   const style=(drifting&&Math.abs(bend)>.008&&(a.lane||bend*a.skid<0))||(!drifting&&Math.abs(bend)<.009);
   a.pending+=ds*(a.sweet?14:4)*(style?1.44:1)*(a.mode===trick?2:a.mode==='mix'?1.25:.48);
   if(drifting&&a.hold>2.38)miss();
  }
 }
 for(const coin of track.coins)if(a.time>coin.off&&Math.abs(coin.d-a.d)<1.45&&track.wrap(a.s-coin.s)<ds){
  coin.off=a.time+6;a.coins++;a.score+=35*a.combo;emit('coin');
  if(a.coins%5===0){a.boost=1.35;emit('boost')}
 }
 for(const pad of track.pads)if(Math.abs(pad.d-a.d)<1.9&&track.wrap(a.s-pad.s)<ds){a.boost=1.65;emit('boost')}
 if(!a.left)bank();
}
export function rival(a,road,index){
 const q=road.at(a.s+10),phase=a.time+index*2.4;
 const target=(index?1:-1)*(2.7+Math.sin(phase*.93)*1.25);
 return {steer:clamp((a.d-target)*.65-.07*a.d,-1,1),wheel:a.air?index===1:phase%5.3<.78,
 drift:a.air?!index:Math.abs(q.k)>.012&&phase%4<1.5};
}
export function medals(a){
 return [a.mode==='wheel'?a.bestWheelie>=20:a.mode==='drift'?a.bestDrift>=28:a.whips+a.flips>=2,a.perfect>=4,a.score>=12500];
}
