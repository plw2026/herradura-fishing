// The city lives without you: cars that keep to their lane and brake for people, neighbours who walk, talk and sit on the steps, and run indoors at the first shot. They are never in the line of fire.
import {W,H,hyp,ix,clamp,rng} from './world.js?v=p21';
import {ROAD} from './street.js?v=p21';
import {rider,roll} from './garage.js?v=p21';
import {signal} from './streetset.js?v=p21';
const PI=Math.PI,R=Math.random,pick=l=>l[(R()*l.length)|0],LANE=1.32,CURB=ROAD+1.25;
const KIND=[['sedan',4],['suv',2.6],['hatch',2],['coupe',1.4],['pickup',1.6],['van',1.4],['classic',1.3],['taxi',2]],COL=[0x7c0f10,0x12305c,0x8b9095,0x101215,0x1f3d2c,0x575c62,0xaeaca4,0xa4400f,0x3f1637];
const typ=()=>{let q=R()*KIND.reduce((a,b)=>a+b[1],0);for(const [k,n] of KIND)if((q-=n)<=0)return k;return'sedan'};
export class Life{
 constructor(v){this.v=v;this.w=v.w;const A=W*H/16640,q=v.q;this.max=Math.round((q>1?5:q?3:1)*Math.sqrt(A)*1.25);this.pm=Math.round((q>1?17:q?10:5)*A**.8);this.cars=[];this.peds=[];this.bad=-99;this.t=0;this.ct=0;
  const w=this.w;this.doors=w.blds.filter(b=>b.kind!=='gar').map(b=>{const f=b.face;return{x:f===1?b.x+b.a+.5:f===3?b.x-.5:b.x+b.a/2,z:f===0?b.z-.5:f===2?b.z+b.b+.5:b.z+b.b/2,f:[PI,PI/2,0,-PI/2][f],b}});
  // people already out when you arrive
  for(let i=0;i<this.pm;i++)this.person(true);for(let i=0;i<this.max;i++)this.car(true)}
 calm(){return this.v.time-this.bad>14}
 /* a shot, a blast: everybody near it is gone */
 noise(x,z,r=46){this.bad=this.v.time;for(const p of this.peds)if(!p.gone&&p.a!=='crun'&&hyp(p.x-x,p.z-z)<r&&R()<.6)this.flee(p,x,z);for(const c of this.cars)if(hyp(c.x-x,c.z-z)<r)c.panic=1}
 flee(p,x,z){let b=null,bs=1e9;for(const d of this.doors){const k=hyp(d.x-p.x,d.z-p.z),away=hyp(d.x-x,d.z-z)<k*.8?22:0;if(!d.b.down&&k+away+R()*6<bs){bs=k+away;b=d}}if(!b)return;p.path=[[b.x,b.z]];p.in=1;p.a='crun';p.sp=4.6+R()*1.1;p.wait=0;p.mate=null}
 /* corners of the blocks, joined by pavements and crossings */
 person(now){const w=this.w,g=this.v.g;let x,z,t=0;do{const a=pick(w.X),b=pick(w.Z),s=R()<.5?-1:1,u=R()<.5?-1:1;if(R()<.55){x=4+R()*(W-8);z=b+s*CURB}else{x=a+s*CURB;z=4+R()*(H-8)}t++}while(t<20&&(w.block[ix(x,z)]||w.X.some(a=>Math.abs(x-a)<ROAD+.5)||w.Z.some(b=>Math.abs(z-b)<ROAD+.5)||g.men.some(m=>hyp(m.x-x,m.z-z)<9)||!now&&hyp(x-this.v.f.x,z-this.v.f.z)<this.v.zoom*.9));if(t>=20)return;
  const p={id:(R()*1e6)|0,x,z,f:R()*6.3,k:pick(['v1','v2','v3','v4']),a:'cwalk',sp:1.15+R()*.45,path:[],t:R()*9,c:R(),pf:0,fr:0,mx:1};const m=R();
  if(m<.30){const d=pick(this.doors);if(!d.b.down&&['row','home','bung','apt'].includes(d.b.kind)){p.x=d.x+(R()-.5)*1.4;p.z=d.z;p.f=d.f+(R()-.5)*.5;p.a=R()<.5?'csit':'cphone';p.wait=1e9}}
  else if(m<.52){const o={...p,id:p.id+7,k:pick(['v1','v2','v3','v4']),c:R(),t:R()*9};o.x+=.95;p.f=PI/2;o.f=-PI/2;p.a=o.a='ctalk';p.wait=o.wait=1e9;o.path=[];this.peds.push(o)}
  this.peds.push(p)}
 step(p){const w=this.w,near=(l,v)=>l.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a);const zx=near(w.X,p.x),zz=near(w.Z,p.z),onZ=Math.abs(Math.abs(p.z-zz)-CURB)<1.2,onX=Math.abs(Math.abs(p.x-zx)-CURB)<1.2;
  if(onZ&&!onX||onZ&&R()<.5){const s=R()<.5?-1:1,l=w.X.filter(a=>(a-p.x)*s>4);const X=l.length?(s>0?Math.min(...l):Math.max(...l)):null;p.path=[X===null?[s>0?W+3:-3,p.z]:[X-s*CURB,p.z]]}
  else if(onX){const s=R()<.5?-1:1,l=w.Z.filter(a=>(a-p.z)*s>4);const Z=l.length?(s>0?Math.min(...l):Math.max(...l)):null;p.path=[Z===null?[p.x,s>0?H+3:-3]:[p.x,Z-s*CURB]]}
  else p.path=[[zx+(p.x<zx?-CURB:CURB),p.z]];
  if(onZ&&onX&&R()<.45){p.path=R()<.5?[[2*zx-p.x,p.z]]:[[p.x,2*zz-p.z]]}}
 car(now){const w=this.w,h=R()<.55,s=R()<.5?1:-1,road=h?pick(w.Z):pick(w.X),L=h?W:H;let u=now?R()*L:s>0?-12:L+12;const c={h,s,road,x:h?u:road-s*LANE,z:h?road+s*LANE:u,f:h?(s>0?PI/2:-PI/2):(s>0?0:PI),v:now?6:8,sp:6.6+R()*2.6,t:typ(),turn:null};
  if(this.cars.some(o=>hyp(o.x-c.x,o.z-c.z)<13)||now&&this.v.g.men.some(m=>hyp(m.x-c.x,m.z-c.z)<16)||now&&w.X.concat().some(a=>Math.abs(c.x-a)<9)&&w.Z.some(b=>Math.abs(c.z-b)<9))return;c.G=rider(this.v,c.t,c.t==='taxi'?0xe2a010:pick(COL));c.G.position.set(c.x,0,c.z);c.G.rotation.y=c.f;this.cars.push(c)}
 drop(c){this.v.s.remove(c.G);this.cars.splice(this.cars.indexOf(c),1)}
 tick(dt){const v=this.v,g=v.g,w=this.w;if(!dt)return;dt=Math.min(dt,.12);this.t+=dt;
  if((this.ct-=dt)<0){this.ct=.9;if(this.calm()&&this.cars.length<this.max)this.car(false);if(this.calm()&&this.peds.length<this.pm&&R()<.5)this.person(false)}
  for(const c of this.cars.slice()){let want=c.panic?Math.max(12,c.sp*1.6):c.sp;const fx=Math.sin(c.f),fz=Math.cos(c.f);const ahead=(x,z,L,Wd)=>{const a=(x-c.x)*fx+(z-c.z)*fz,b=Math.abs((x-c.x)*fz-(z-c.z)*fx);return a>0&&a<L&&b<Wd?a:99};let d=99;const look=5+c.v*1.15;
   for(const o of this.cars)if(o!==c)d=Math.min(d,ahead(o.x,o.z,look+3,1.7)-4.9);for(const o of g.veh)d=Math.min(d,ahead(o.x,o.z,look+4,2.1)-5.4);for(const m of g.men)if(m.st!=='dead'&&m.b<0)d=Math.min(d,ahead(m.x,m.z,look,1.35)-3.4);for(const p of this.peds)if(!p.gone)d=Math.min(d,ahead(p.x,p.z,look,1.2)-3.4);
   if(!c.turn&&!c.panic){const l=c.h?w.X:w.Z,u=c.h?c.x:c.z,n=l.find(a=>(a-u)*c.s>6.4&&(a-u)*c.s<9+c.v*1.3);if(n!==undefined){const go=signal(v.time,c.h?n:c.road,c.h?c.road:n)[c.h?0:1],e=(n-u)*c.s-8.4;if(go===0||go===1&&e>c.v*.6)want=Math.min(want,Math.max(0,e*.9))}}
   if(d<90)want=Math.min(want,Math.max(0,d*1.1));if(want<.3)c.hold=(c.hold||0)+dt;else c.hold=0;
   // corners: straight on, or into the crossing street
   if(!c.turn){const l=c.h?w.X:w.Z,u=c.h?c.x:c.z;const n=l.find(a=>(a-u)*c.s>5.6&&(a-u)*c.s<5.6+c.v*dt+.35);if(n!==undefined&&c.last!==n){c.last=n;if(!c.panic&&R()<.42){const r=R()<.5?1:-1,cx=c.h?n:c.road,cz=c.h?c.road:n;const nf=c.f+(r>0?-PI/2:PI/2),ns=c.h?Math.round(Math.cos(nf)):Math.round(Math.sin(nf)),nh=!c.h;const ex=nh?cx+ns*6.2:cx-ns*LANE,ez=nh?cz+ns*LANE:cz+ns*6.2;c.turn={p0:[c.x,c.z],p1:c.h?[ex,c.z]:[c.x,ez],p2:[ex,ez],u:0,h:nh,s:ns,road:nh?cz:cx,L:hyp(ex-c.x,ez-c.z)*1.12,f0:c.f,f1:nf}}}}
   if(c.turn)want=Math.min(want,4.6);c.v+=clamp(want-c.v,-13*dt,(c.panic?7:3.2)*dt);const m=c.v*dt;let of=c.f;
   if(c.turn){const t=c.turn;t.u=Math.min(1,t.u+m/t.L);const a=1-t.u,b=t.u;c.x=a*a*t.p0[0]+2*a*b*t.p1[0]+b*b*t.p2[0];c.z=a*a*t.p0[1]+2*a*b*t.p1[1]+b*b*t.p2[1];const dx=a*(t.p1[0]-t.p0[0])+b*(t.p2[0]-t.p1[0]),dz=a*(t.p1[1]-t.p0[1])+b*(t.p2[1]-t.p1[1]);c.f=Math.atan2(dx,dz);if(t.u>=1){c.h=t.h;c.s=t.s;c.road=t.road;c.f=c.h?(c.s>0?PI/2:-PI/2):(c.s>0?0:PI);c.turn=null;c.last=undefined}}
   else{c.x+=fx*m;c.z+=fz*m;const L=c.h?c.road+c.s*LANE-c.z:c.road-c.s*LANE-c.x;if(c.h)c.z+=clamp(L,-dt,dt);else c.x+=clamp(L,-dt,dt)}
   const G=c.G,dv=Math.atan2(Math.sin(c.f-of),Math.cos(c.f-of));G.position.set(c.x,0,c.z);G.rotation.set(clamp((c.v-(c.pv??c.v))*-.012/Math.max(dt,.016),-.03,.03),c.f,0,'YXZ');c.pv=c.v;roll(G.userData,m,dv/Math.max(m,.02)*1.9);
   if(c.x<-14||c.z<-14||c.x>W+14||c.z>H+14||c.hold>16&&hyp(c.x-v.f.x,c.z-v.f.z)>v.zoom)this.drop(c)}
  for(const p of this.peds){p.t+=dt;if(p.wait>0){p.wait-=dt;continue}if(p.wait!==undefined&&p.wait<=0&&p.a!=='cwalk'&&p.a!=='crun')p.a='cwalk';const q=p.path[0];if(!q){this.step(p);continue}const d=hyp(q[0]-p.x,q[1]-p.z),m=p.sp*dt;if(d<.35||d<m){p.path.shift();if(p.in){p.gone=1;continue}if(p.x<-2||p.z<-2||p.x>W+2||p.z>H+2){p.gone=1;continue}if(!p.path.length&&R()<.22){p.a=R()<.5?'cphone':'cstand';p.wait=4+R()*12}continue}
   const f=Math.atan2(q[0]-p.x,q[1]-p.z);p.f+=Math.atan2(Math.sin(f-p.f),Math.cos(f-p.f))*Math.min(1,dt*8);const nx=p.x+(q[0]-p.x)/d*m,nz=p.z+(q[1]-p.z)/d*m;if(p.a==='cwalk'&&this.cars.some(c=>c.v>1&&hyp(c.x+Math.sin(c.f)*4-nx,c.z+Math.cos(c.f)*4-nz)<3.6))continue;if(w.block[ix(nx,nz)]===1&&!p.in){const sx=w.block[ix(p.x+m*1.5,p.z)]!==1?1:-1;p.x+=Math.cos(f)*m*sx;p.z-=Math.sin(f)*m*sx;p.stk=(p.stk||0)+dt;if(p.stk>2.5){p.path=[];p.stk=0}}else{p.x=nx;p.z=nz}}
  this.peds=this.peds.filter(p=>!p.gone)}
 dispose(){for(const c of this.cars)this.v.s.remove(c.G);this.cars=[]}}
