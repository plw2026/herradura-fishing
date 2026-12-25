import {unlock,stopMotor,engine,bang,ping} from '../mx-sound.mjs?v=1';
let ctx,bus,muted,active=new Set(),samples={};
export function enable(silent){
 muted=silent;
 unlock(silent);
 try{
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)();
   bus=ctx.createGain();const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;
   bus.connect(comp).connect(ctx.destination);
  }
  ctx.resume().catch(()=>{});bus.gain.setTargetAtTime(silent?0:.72,ctx.currentTime,.014);
  if(silent)return;
  for(const k of ['kick','roar'])if(!samples[k]){
   samples[k]=1;
   fetch('soccer/'+k+'.mp3?v=1').then(r=>r.arrayBuffer()).then(x=>ctx.decodeAudioData(x)).then(b=>samples[k]=b).catch(()=>delete samples[k]);
  }
 }catch{}
}
function sample(k,v,rate){
 if(!ctx||muted||!samples[k]?.duration)return;
 const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=samples[k];s.playbackRate.value=rate;g.gain.value=v;
 s.connect(g).connect(bus);s.start();active.add(s);
 s.onended=()=>{active.delete(s);g.disconnect();s.disconnect()};
}
export function sound(e){
 if(muted)return;
 if(e==='goal')sample('roar',.76,1);
 if(e==='go'||e==='end')ping(e==='go'?1260:1540,.39);
 if(e==='boost')bang('boost');
 if(e==='count')ping(490,.11);
 if(e==='post')ping(804,.23);
 if(['hit','wall','smash','save','post','bounce'].includes(e))sample('kick',e==='wall'?.31:e==='smash'?.99:.78,e==='wall'?1.37:e==='smash'?.79:.96+Math.random()*.2);
}
export function drive(f,t){
 if(muted)return;
 const motor=([,,,lean,boost,,,v])=>({speed:v*1.65,gear:v<5?1:v<8?2:3,skid:lean,pitch:boost*.8,air:0,boost,time:t});
 engine(motor(f.r[0]),motor(f.r[1]));
}
export function quiet(){stopMotor();for(const s of active)s.stop();active.clear()}
