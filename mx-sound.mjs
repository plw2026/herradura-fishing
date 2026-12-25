import {clamp} from './kart/track.mjs?v=1';
let ctx,master,noise,muted=false,prev=null;
const samples={},loops=new Map(),playing=new Set();
export function unlock(mute){
 muted=!!mute;
 try{
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)();
   const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-15;limiter.knee.value=10;limiter.ratio.value=5;
   master=ctx.createGain();master.connect(limiter).connect(ctx.destination);
   noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
   let v=0;const d=noise.getChannelData(0);
   for(let i=0;i<d.length;i++){v=.83*v+.17*(Math.random()*2-1);d[i]=v}
  }
  ctx.resume().catch(()=>{});master.gain.setTargetAtTime(muted?0:.68,ctx.currentTime,.02);
  if(!muted)for(const k of ['idle','launch','load','grit'])if(!samples[k]){
   samples[k]='pending';fetch('fx/mx-'+k+'.mp3?v=1').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(x=>samples[k]=x).catch(()=>delete samples[k]);
  }
 }catch{}
}
function source(key,vol,rate,loop,pan=0){
 if(!ctx||muted)return;
 const buffer=key==='wind'?noise:samples[key];if(!buffer?.duration)return;
 const src=ctx.createBufferSource(),g=ctx.createGain();
 src.buffer=buffer;src.loop=loop;src.playbackRate.value=rate;src.connect(g);g.gain.value=vol;
 if(pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;g.connect(p).connect(master)}else g.connect(master);
 src.start();playing.add(src);src.onended=()=>{playing.delete(src);src.disconnect();g.disconnect()};
 return {src,g};
}
function blend(id,key,vol,rate,pan){
 if(!loops.has(id)){
  const q=source(key,0,rate,true,pan);if(!q)return;loops.set(id,q);
 }
 const {src,g}=loops.get(id);
 src.playbackRate.setTargetAtTime(rate,ctx.currentTime,.06);g.gain.setTargetAtTime(vol,ctx.currentTime,.045);
}
export function stopMotor(){
 for(const s of playing)try{s.stop()}catch{}
 loops.clear();prev=null;playing.clear();
}
export function engine(a,b){
 if(!ctx||muted)return;
 const speed=Math.max(0,a.speed),run=clamp(speed/9,0,1);
 const load=clamp(.63+speed/[1,14,23,28,33,41][a.gear]+.25*a.pitch+.18*Math.abs(a.skid)+.19*a.air+.13*(a.boost>0)+.025*Math.sin(a.time*15),.64,2.04);
 if(prev&&prev.t<0&&a.time>=0)source('launch',.75,1,false);
 if(prev&&prev.g<a.gear)impact(.17,120,.075);
 prev={g:a.gear,t:a.time};
 blend(0,'idle',.65-.51*run,.96+run*.49+Math.sin(a.time*8)*.02);
 blend(1,'load',run*(a.cooldown?.22:a.boost?.86:.68),load,b?-.3:0);
 blend(2,'grit',a.air?0:Math.abs(a.skid)*.41,.91+run*.24);
 blend(3,'wind',clamp(speed*.005+(a.air?.18:0),0,.4),.45+.011*speed);
 if(b)blend(4,'load',run*.39,clamp(.67+b.speed*.026+.48*b.pitch+.18*b.air+.17*Math.abs(b.skid),.65,2.1),.43);
}
function impact(vol,f,d){
 if(!ctx||muted)return;
 const t=ctx.currentTime,s=ctx.createOscillator(),g=ctx.createGain();s.frequency.value=f;s.frequency.exponentialRampToValueAtTime(39,t+d);
 g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.0001,t+d);
 s.connect(g).connect(master);s.start();s.stop(t+d);
}
export function bang(k){
 if(!ctx||muted)return;
 if(['flip','whip','double','land','reset'].includes(k)){
  impact(.58,143,.25);const q=source('grit',.38,1.5,false);if(q){q.g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.31);q.src.stop(ctx.currentTime+.34)}
 }
 if(k==='boost'||k==='perfect')source('launch',.29,1.38,false);
}
export function ping(f,d=.12){
 if(!ctx||muted)return;
 const s=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
 s.frequency.value=f;s.frequency.exponentialRampToValueAtTime(f*1.13,t+d);
 g.gain.setValueAtTime(.085,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 s.connect(g).connect(master);s.start();s.stop(t+d);
}
