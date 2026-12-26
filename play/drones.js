// Drones the way this war uses them: a pilot with goggles sends a small racing drone with a warhead, it hunts, dives and is gone. Heavier ones hang above a trench and let go of grenades. Jammers cut the link.
import {W,H,clamp,hyp,PI,freeNear,depth,bldAt} from './world.js?v=p37';
import {boom,setYell,menOf,turn,pose} from './sim.js?v=p37';
import {handTick} from './pilot.js?v=p37';
const R=Math.random;
export const JAM=27;
const pilotOf=(g,s,x,z)=>{let b=null,bd=1e9;for(const m of g.men)if(m.s===s&&m.r==='dr'&&m.st==='ok'&&!(m.task?.k==='pil')&&m.b<0){const d=hyp(m.x-x,m.z-z);if(d<bd){bd=d;b=m}}return b&&bd<135?b:null};
/* up it goes: from the pilot when there is one, otherwise from the base */
export function launch(g,s,x,z,kind='fpv',m=pilotOf(g,s,x,z)){const h=g.w.hq[s],p=m||h,a=Math.atan2(x-p.x,z-p.z),f={id:g.seq++,s,m:kind,x:p.x+Math.sin(a)*1.3,z:p.z+Math.cos(a)*1.3,y:m?.6:9,tx:x,tz:z,t:0,tg:0,f:a,v:m?3:14,p:0,j:0,by:m?m.id:0,n:kind==='drop'?3:1,hx:p.x,hz:p.z};
 g.fly.push(f);if(m){m.task={k:'pil',id:f.id,t:26};m.f=a;m.at=0}g.ev.push({k:'lift',s,x:p.x,z:p.z,i:f.id,own:!!m});return f}
/* the pilot kneels with the goggles on until it is over */
export function piloting(g,m,dt){const t=m.task;t.t-=dt;pose(m,'kneel');const f=g.fly.find(f=>f.id===t.id);if(!f||t.t<0){m.task=null;return}m.f=turn(m.f,Math.atan2(f.x-m.x,f.z-m.z),dt*2)}
/* what is worth a drone around here */
function prey(g,f,x,z,r){let T=null,b=-1e9;for(const v of g.veh)if(v.s!==f.s&&v.s!==2&&v.kind!=='bird'){const d=hyp(v.x-x,v.z-z);if(d<r&&30-d>b){b=30-d;T=v}}for(const m of g.men)if(m.s!==f.s&&m.st==='ok'&&m.b<0&&m.seen>0){const d=hyp(m.x-x,m.z-z);if(d>=r)continue;let c=0;for(const o of g.men)if(o.s===m.s&&o.st==='ok'&&o.b<0&&hyp(o.x-m.x,o.z-m.z)<3)c++;const k=c*7-d+(m.r==='dr'?6:0)-(f.m==='fpv'&&depth(g.w,m.x,m.z)<-.5?7:0)+(f.m==='drop'&&depth(g.w,m.x,m.z)<-.5?6:0);if(k>b){b=k;T=m}}if(g.mast)for(const t of g.site)if(t.k==='mast'&&t.s!==f.s){const d=hyp(t.x-x,t.z-z);if(d<r+8&&34-d>b){b=34-d;T=t}}return T}
/* they hear it: some fire at it, the ones under it run or throw themselves down */
function heard(g,f,d,dt){let n=0;for(const m of g.men){if(m.s===f.s||m.st!=='ok'||m.b>=0)continue;const k=hyp(m.x-f.x,m.z-f.z);if(k>26)continue;if(!f.h){f.h=1;setYell(g,m,'drone')}
  if(k<20&&n<4&&!m.task){n++;m.f=turn(m.f,Math.atan2(f.x-m.x,f.z-m.z),dt*8);if(R()<dt*1.6)g.ev.push({k:'shot',i:m.id,x:m.x,z:m.z,y:1.5,tx:f.x+(R()-.5)*2,tz:f.z+(R()-.5)*2,ty:f.y+(R()-.5),w:m.r==='mg'?'mg':'r',f:m.f,n:3})}
  if(k<7&&d<10&&f.m==='fpv'&&!f['v'+m.id]){f['v'+m.id]=1;if(R()<.62){const a=Math.atan2(m.x-f.x,m.z-f.z)+(R()<.5?1:-1)*(.7+R()*.5),p=freeNear(g.w,m.x+Math.sin(a)*4,m.z+Math.cos(a)*4);m.task={k:'flee',x:p.x,z:p.z,t:.9}}}}
 return n>0&&R()<dt*(g.mast?.35:1)*(f.m==='drop'?.020:.030)*n*(1+.4*(g.human[f.s]?g.level:1))}
const gone=(g,f)=>{const i=g.fly.indexOf(f);if(i>=0)g.fly.splice(i,1)};
/* one drone sent after another: it climbs, closes in and rams */
function hunt(g,f,dt){let T=g.fly.find(o=>o.id===f.tg&&!o.lost);if(!T){f.tg=0;if((f.sk=(f.sk||0)-dt)<=0){f.sk=.2;let b=60;for(const o of g.fly)if(!o.k&&o.s!==f.s&&!o.lost&&!o.home){const d=hyp(o.x-f.x,o.z-f.z)-(o.m==='hunt'?-8:0);if(d<b){b=d;T=o}}if(T){f.tg=T.id;g.ev.push({k:'lock',s:f.s,x:T.x,z:T.z,i:f.id})}}}
 if(T){f.tx=T.x+Math.sin(T.f)*T.v*.18;f.tz=T.z+Math.cos(T.f)*T.v*.18;f.lo=0}else f.lo=(f.lo||0)+dt;const up=f.t<1&&f.by,d=hyp(f.tx-f.x,f.tz-f.z);let a=Math.atan2(f.tx-f.x,f.tz-f.z);if(!T&&d<9)a+=1.3;f.f=turn(f.f,a,dt*(T?4.6:3));const sp=up?8:T?T.hand?22.5:24:15;f.v+=(sp-f.v)*Math.min(1,dt*2);const gy=up?6:T?T.y+(d>6?1.2:0):11;f.y+=(gy-f.y)*Math.min(1,dt*(T&&d<8?6:2.4));f.p=T?.55:.3;f.x=clamp(f.x+Math.sin(f.f)*f.v*dt,-20,W+20);f.z=clamp(f.z+Math.cos(f.f)*f.v*dt,-20,H+20);
 if(T&&d<1.5&&Math.abs(T.y-f.y)<2){const ok=R()<(T.hand?.55:g.mast?.62:.78);if(ok){if(T.hand){T.lost=.01;T.lf=T.f;T.vy=1;T.shot=2}else gone(g,T);g.ev.push({k:'shotdown',s:T.s,x:T.x,z:T.z,by:f.s,air:1});if(g.dk)g.dk[f.s]++}else{f.f+=PI*(.5+R());f.v*=.5}g.ev.push({k:'boom',x:T.x,z:T.z,y:T.y,r:1.7,kind:'air'});if(ok){gone(g,f);if(T.n>0&&T.m!=='hunt')g.ev.push({k:'crash',x:T.x,z:T.z})}return}
 if(f.lo>9||f.t>30){f.lost=.01;f.lf=f.f;f.vy=0}}
export function droneTick(g,f,dt){if(f.hand&&!f.lost){handTick(g,f,dt,heard);return}f.t+=dt;const w=g.w;f.m||='fpv';
 // no link: the picture freezes and it falls
 if(f.lost){f.lost+=dt;f.f+=dt*9;f.vy=(f.vy||0)-7*dt;f.y+=f.vy*dt;f.x+=Math.sin(f.lf)*5*dt;f.z+=Math.cos(f.lf)*5*dt;if(f.y<.3||bldAt(w,f.x,f.z)&&f.y<3){gone(g,f);if(f.n>0&&R()<.55)boom(g,clamp(f.x,1,W-1),clamp(f.z,1,H-1),2.2,60,f.s,'gren',0,f.by);else g.ev.push({k:'crash',x:f.x,z:f.z})}return}
 const pm=f.by&&g.men.find(m=>m.id===f.by),cut=f.by&&!f.home&&(!pm||pm.st!=='ok');let jam=cut?2.2:0;
 for(const t of g.site)if(t.k==='jam'&&t.s!==f.s&&t.s>=0&&!t.bar1){const d=hyp(t.x-f.x,t.z-f.z);if(d<JAM)jam=Math.max(jam,.55+(1-d/JAM)*1.5)}
 f.j=clamp(f.j+(jam?jam*dt:-dt*.6),0,1.2);if(f.j>=1){f.lost=.01;f.lf=f.f;f.vy=1;g.ev.push({k:'cut',s:f.s,x:f.x,z:f.z,y:f.y,why:cut?'pilot':'jam'});return}
 if(f.m==='hunt'){hunt(g,f,dt);return}
 let T=g.veh.find(v=>v.id===f.tg)||g.men.find(m=>m.id===f.tg&&m.st==='ok'&&m.b<0)||g.mast&&g.site.find(t=>t.id===f.tg);if(!T)f.tg=0;const d0=hyp(f.tx-f.x,f.tz-f.z);
 if(!T&&!f.home&&d0<26&&(f.sk=(f.sk||0)-dt)<=0){f.sk=.35;T=prey(g,f,f.tx,f.tz,10+Math.min(14,f.lo||0)*1.6);if(T){f.tg=T.id;f.lk=f.t;g.ev.push({k:'lock',s:f.s,x:T.x,z:T.z,i:f.id})}}
 if(T){f.tx=T.x;f.tz=T.z}
 const d=hyp(f.tx-f.x,f.tz-f.z),b=bldAt(w,f.x+Math.sin(f.f)*6,f.z+Math.cos(f.f)*6)||bldAt(w,f.x,f.z);
 if(f.m==='drop'){ // hangs over them and lets go of what it carries
  const top=14;f.y+=((b&&!b.down?Math.max(top,b.h+3):top)-f.y)*Math.min(1,dt*1.4);let gx=f.tx,gz=f.tz;if(!T&&d<3)f.lo=(f.lo||0)+dt;f.cd=(f.cd||0)-dt;
  if(T&&d<1&&f.cd<0&&f.n>0&&!f.home){f.cd=2.5;f.n--;const er=.35+(T.v>1||T.a==='run'?1.6:.5);const x=clamp(T.x+(R()-.5)*er*2,1,W-1),z=clamp(T.z+(R()-.5)*er*2,1,H-1),ft=Math.sqrt(f.y/4.9);g.strike.push({k:'sh',s:f.s,x,z,t:ft,r:2.7,p:92,y:0,by:f.by});g.ev.push({k:'bomb',x:f.x,z:f.z,y:f.y,tx:x,tz:z,l:ft,s:f.s})}
  if(!f.home&&(!f.eye&&f.n<=0&&f.cd<1.6||(f.lo||0)>9||f.t>(f.eye?28:40)))f.home=1;if(f.home){gx=f.hx;gz=f.hz;f.tx=gx;f.tz=gz;f.tg=0;if(hyp(gx-f.x,gz-f.z)<2){gone(g,f);return}}
  const k=hyp(gx-f.x,gz-f.z),sp=Math.min(12,k*1.6);f.v+=(sp-f.v)*Math.min(1,dt*2);if(k>.2){f.f=k>3?turn(f.f,Math.atan2(gx-f.x,gz-f.z),dt*3):f.f;f.x+=(gx-f.x)/k*Math.min(k,f.v*dt);f.z+=(gz-f.z)/k*Math.min(k,f.v*dt)}f.p=clamp(f.v/40,0,.3)}
 else{const up=f.t<1.2&&f.by,dive=!up&&(T&&d<17||f.dv);if(!T&&!up&&d<7){f.lo=(f.lo||0)+dt;if(f.lo>7)f.dv=1}
  let a=Math.atan2(f.tx-f.x,f.tz-f.z);if(f.lo&&!T&&!f.dv)a+=1.35;f.f=turn(f.f,a,dt*(dive?3.7:2.9));const sp=up?6:dive?22:f.lo&&!T?9:17.5;f.v+=(sp-f.v)*Math.min(1,dt*(dive?3.2:1.6));
  const ty=T?(T.y||0)+(T.st?.9:1.3):0,gy=up?5.5:dive?Math.max(0,Math.min(f.y+1,ty+Math.max(0,d-1)*.36)):b&&!b.down?b.h+2.6:6.5+Math.sin(f.t*1.3+f.id)*.9;f.y+=(gy-f.y)*Math.min(1,dt*(dive?6:b?4:2.2));f.p=dive?.95:up?-.15:.35+f.v*.012;
  f.x=clamp(f.x+Math.sin(f.f)*f.v*dt,-20,W+20);f.z=clamp(f.z+Math.cos(f.f)*f.v*dt,-20,H+20);
  if(!up&&(d<(T?1.25:.9)||f.y<.25||dive&&b&&!b.down&&f.y<b.h-.4&&bldAt(w,f.x,f.z)||f.t>24)){gone(g,f);boom(g,clamp(f.x,1,W-1),clamp(f.z,1,H-1),3,150,f.s,'drone',0,f.by);return}}
 if(heard(g,f,d,dt)){gone(g,f);g.ev.push({k:'boom',x:f.x,z:f.z,y:f.y,r:1.4,kind:'gren'});g.ev.push({k:'shotdown',s:f.s,x:f.x,z:f.z})}}
/* a pilot does not wait for orders when he sees something worth it */
export function pilots(g,dt){if(g.md?.r==='sky')return;if((g.pl=(g.pl||0)-dt)>0)return;g.pl=.8;for(const m of g.men){if(m.r!=='dr'||m.st!=='ok')continue;m.fp??=2;m.fr=(m.fr||0)+.8;if(m.fr>42&&m.fp<3){m.fr=0;m.fp++}m.fc=(m.fc??(8+R()*8))-.8;if((m.hc=(m.hc||0)-.8)<=0&&!m.task&&m.b<0&&g.t>20){const e=g.fly.find(o=>!o.k&&o.s!==m.s&&!o.lost&&o.m!=='hunt'&&hyp(o.x-m.x,o.z-m.z)<60&&!g.fly.some(h=>h.m==='hunt'&&h.tg===o.id));if(e){m.hc=[30,22,15][g.human[m.s]?1:g.level];launch(g,m.s,e.x,e.z,'hunt',m);continue}}if(m.fc>0||m.fp<=0||m.task||m.b>=0||m.sup>.5)continue;const q=g.sq.find(q=>q.id===m.q);if(!q||q.path.length&&q.ord==='rush')continue;if(q.path.length)continue;
  let T=null,b=6;const chk=(e,v)=>{const d=hyp(e.x-m.x,e.z-m.z);if(d<20||d>88)return;const k=v-d*.12;if(k>b){b=k;T=e}};for(const v of g.veh)if(v.s!==m.s&&v.seen>0&&v.kind!=='bird')chk(v,30);for(const e of g.men)if(e.s!==m.s&&e.st==='ok'&&e.seen>0&&e.b<0){let c=0;for(const o of g.men)if(o.s===e.s&&o.st==='ok'&&hyp(o.x-e.x,o.z-e.z)<3.5)c++;chk(e,8+c*4+(e.r==='sn'||e.r==='mg'?4:0))}
  if(!T){m.fc=3;continue}m.fp--;m.fc=g.human[m.s]?24:[42,28,19][g.level];launch(g,m.s,T.x,T.z,'fpv',m)}}
