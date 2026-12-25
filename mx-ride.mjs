/* Stunt cup rules. All riders run the same course at a fixed simulation rate. */
import {clamp, damp} from './kart/track.mjs?v=1';
export function newRide(mode) {
  return {mode, time:-3, left:45, s:0, d:0, speed:0, steer:0, skid:0, pitch:0, rate:0,
    score:0, combo:1, chain:0, cooldown:0, air:0, y:0, bounce:0, boost:0,
    coins:0, wheelie:0, drift:0, bestWheelie:0, bestDrift:0, jumps:0, trick:'', pending:0, hold:0};
}
export function step(a,track,input,dt,emit){
  if(a.left<=0)return;
  a.time+=dt;
  if(a.time<0)return;
  a.left=Math.max(0,45-a.time);
  const q=track.at(a.s), bend=track.at(a.s+11).k, steer=clamp(input.steer,-1,1);
  a.bend=bend;
  a.cooldown=Math.max(0,a.cooldown-dt);
  a.boost=Math.max(0,a.boost-dt);
  a.chain=Math.max(0,a.chain-dt);
  if(!a.chain&&!a.trick)a.combo=1;
  a.steer=damp(a.steer,steer,8,dt);
  const sliding=input.drift&&!a.cooldown&&!a.air;
  const side=Math.abs(a.steer)>.25?a.steer:Math.abs(bend)>.004?-Math.sign(bend):a.side||1;
  if(!sliding)a.side=0;else if(!a.side)a.side=Math.sign(side);
  a.skid=damp(a.skid,sliding?side:0,6,dt);
  a.speed=damp(a.speed,a.cooldown?10:22+(a.boost?7:0)-(sliding?3:0),3,dt);
  const ds=a.speed*dt;
  a.s+=ds;
  // Autosteer follows the spline. Left/right chooses a line and countersteers a slide.
  a.d+=(-a.steer*7.6-a.d*(steer?0.28:0.66)-a.skid*1.8)*dt;
  if(Math.abs(a.d)>q.w-.65){
    a.d=Math.sign(a.d)*(q.w-1.1);
    if(!a.cooldown)miss();
  }
  function miss(){
    a.pitch=a.rate=a.hold=a.pending=a.chain=a.skid=0;
    a.trick='';a.combo=1;a.cooldown=.82;a.boost=0;
    emit('reset');
  }
  function bank(){
    if(a.hold>.28){
      const score=Math.round(a.pending*a.combo);
      a.score+=score;
      a.combo=Math.min(5,a.combo+1);a.chain=3.2;
      emit('bank',score);
    }
    a.trick='';a.hold=a.pending=0;
  }
  a.bounce=damp(a.bounce,0,9,dt);
  if(!a.air){
    a.y=0;
    for(const r of track.ramps){
      const x=track.wrap(r.s-a.s);
      if(x<=7)a.y=r.h*Math.pow(1-x/7,1.35);
      if(track.wrap(a.s-r.s)<ds){
        a.air=1;a.y=r.h;a.up=5.6;a.rate=0;bank();emit('jump');break;
      }
    }
  }else{
    a.up-=16*dt;a.y+=a.up*dt;
    if(a.y<=0){
      a.air=a.pitch=a.y=a.rate=0;a.bounce=1;a.jumps++;
      const bonus=(a.whip?240:80)*a.combo;
      a.score+=bonus;emit(a.whip?'whip':'land',bonus);a.whip=false;
    }
  }
  if(a.air){
    if(input.drift&&a.up>0)a.whip=true;
    a.pitch=damp(a.pitch,input.wheel?.45:clamp(a.up*.04,-.24,.28),6,dt);
  }else{
    const pull=input.wheel&&!sliding&&!a.cooldown;
    a.rate=damp(a.rate,pull?1.24:-1.45,8,dt);
    a.pitch=Math.max(0,a.pitch+a.rate*dt);
    if(!a.pitch)a.rate=0;
    if(a.pitch>1.18)miss();
    const wheel=a.pitch>.23&&!sliding;
    const slide=sliding&&Math.abs(a.skid)>.26;
    const trick=wheel?'wheel':slide?'drift':'';
    if(a.trick!==trick){bank();a.trick=trick}
    a.wheelie=wheel?a.wheelie+ds:0;
    a.drift=slide?a.drift+ds:0;
    a.bestWheelie=Math.max(a.bestWheelie,a.wheelie);
    a.bestDrift=Math.max(a.bestDrift,a.drift);
    a.sweet=wheel?(a.pitch>.52&&a.pitch<.95):slide&&Math.abs(bend)>.009&&bend*a.skid<0;
    if(trick){
      a.hold+=dt;
      a.pending+=ds*(a.sweet?14:5)*(a.mode===trick?2:a.mode==='mix'?1.25:.55);
      if(slide&&a.hold>2.65)miss();
    }
  }
  for(const coin of track.coins)if(a.time>coin.off&&Math.abs(coin.d-a.d)<1.45&&track.wrap(a.s-coin.s)<ds){
    coin.off=a.time+6;a.coins++;a.score+=35*a.combo;emit('coin');
  }
  for(const pad of track.pads)if(Math.abs(pad.d-a.d)<1.9&&track.wrap(a.s-pad.s)<ds){a.boost=1.3;emit('boost')}
  if(!a.left)bank();
}
