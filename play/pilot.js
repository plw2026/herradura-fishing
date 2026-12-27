// You fly it. The stick turns and climbs, the boost dives, and whatever you hit, you hit.
import {W,H,clamp,hyp,PI,bldAt,sight,freeNear} from './world.js?v=p71';
import {boom,addVeh,orderVeh,addSquad,orderSq,VEH} from './sim.js?v=p71';
import {launch,JAM} from './drones.js?v=p71';
import {raise,fits} from './base.js?v=p71';
const R=Math.random,ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const PTS={man:50,truck:250,tech:250,sup:250,ifv:400,aa:400,spg:500,tank:600,bird:600,mast:500,drone:250};
const NAMES=()=>0;
/* everything worth hitting: [thing, kind, height] */
export function targets(g,f){const o=[];for(const v of g.veh)if(v.s!==f.s&&v.s!==2&&v.hp>0)o.push([v,v.kind,v.kind==='bird'?v.y:1.1]);for(const t of g.site)if(t.s!==f.s&&t.s>=0&&(t.k==='mast'||t.k==='jam'||t.k==='hq'||t.k==='fob'||t.k==='radar'||t.k==='fact'||t.k==='depot'))o.push([t,t.k,1.6]);for(const q of g.fly)if(!q.k&&q.s!==f.s&&!q.lost)o.push([q,'drone',q.y]);for(const m of g.men)if(m.s!==f.s&&m.s!==2&&m.st==='ok'&&m.b<0)o.push([m,'man',.9]);return o}
/* what the nose is pointing at */
export function aimed(g,f,l=targets(g,f)){let b=null,k=.34;const sy=Math.sin(f.pt||0);for(const [t,n,y] of l){const dx=t.x-f.x,dz=t.z-f.z,d=hyp(dx,dz)||.1;if(d>(n==='man'?60:120))continue;const a=Math.abs(ang(Math.atan2(dx,dz)-f.f)),e=Math.abs(Math.atan2(y-f.y,d)-(f.pt||0));if(a>1.1)continue;const c=hyp(a,e*.8)*(n==='man'?1.25:n==='drone'?1.1:.8)+d*.0012-(t.id===f.tg?.06:0);if(c<k&&(n==='drone'||sight(g.w,f.x,f.z,f.y,t.x,t.z,y+.6,[]))){k=c;b=[t,n,y,d]}}return b}
/* one picture's worth of flight. I: x turns, y climbs, b boost */
export function flyHand(g,f,I,dt,big){if(f.lost||dt<=0)return null;const L=aimed(g,f);f.tg=L?L[0].id:0;f.hold=L&&f.tg===f.lt?(f.hold||0)+dt:0;f.lt=f.tg;const lock=f.lok=!!L&&f.hold>.18;
 const bo=I.b&&f.bt>.02;f.bt=clamp((f.bt??1)+dt*(bo?-.22:.11),0,1);const sp=f.t<.5?10:bo?31:17.5;f.v+=(sp-f.v)*Math.min(1,dt*(bo?3.4:1.9));
 let yr=I.x*(bo?1.75:2.35),pt=I.y*(I.y<0?1.15:.85);if(lock){const [t,n,y,d]=L,lead=(n==='man'?.0:.35)*Math.min(1,d/20),tx=t.x+Math.sin(t.f||0)*(t.v||0)*lead,tz=t.z+Math.cos(t.f||0)*(t.v||0)*lead,da=ang(Math.atan2(tx-f.x,tz-f.z)-f.f),de=Math.atan2(y-f.y,d),k=(bo?1:.5)*clamp(1.5-d/70,.25,1);yr+=clamp(da*5,-2.2,2.2)*k*(1-.45*Math.abs(I.x));pt+=(de-pt)*k*(1-.6*Math.abs(I.y))}
 f.yr=(f.yr||0)+(yr-(f.yr||0))*Math.min(1,dt*7);f.pt=(f.pt||0)+(pt-(f.pt||0))*Math.min(1,dt*5);const low=f.y<2.4&&f.pt<0&&!(lock&&L[3]<34);if(low)f.pt*=Math.max(0,1-dt*9);
 f.f=ang(f.f+f.yr*dt);const c=Math.cos(f.pt),ox=f.x,oz=f.z,oy=f.y;f.x+=Math.sin(f.f)*c*f.v*dt;f.z+=Math.cos(f.f)*c*f.v*dt;f.y=Math.min(46,f.y+Math.sin(f.pt)*f.v*dt+(low?(2.4-f.y)*dt*2:0));
 // the edge of the field turns it round
 for(const [k,m] of [['x',W],['z',H]])if(f[k]<-6||f[k]>m+6){f[k]=clamp(f[k],-6,m+6);f.f+=ang(Math.atan2(W/2-f.x,H/2-f.z)-f.f)*Math.min(1,dt*4)}
 f.tx=L?L[0].x:f.x+Math.sin(f.f)*40;f.tz=L?L[0].z:f.z+Math.cos(f.f)*40;f.p=.3;
 // does it touch anything between there and here
 const n=Math.max(1,Math.ceil(f.v*dt/.45));for(let i=1;i<=n;i++){const x=ox+(f.x-ox)*i/n,z=oz+(f.z-oz)*i/n,y=oy+(f.y-oy)*i/n;for(const [t,k] of targets(g,f)){const d=hyp(t.x-x,t.z-z),r=k==='man'?1.15:k==='drone'?1.7*big:k==='tank'||k==='ifv'||k==='spg'?2.5:k==='mast'||k==='hq'||k==='fact'?3.1:2.1,ty=k==='drone'||k==='bird'?t.y:0,h=k==='man'?2.3:k==='mast'?6:3;if(d<r&&(k==='drone'||k==='bird'?Math.abs(ty-y)<1.7*big:y<h))return{x,z,y:Math.max(.2,y),t,k}}
  if(f.t<.6)continue;if(y<.22)return{x,z,y:.2,k:''};const b=bldAt(g.w,x,z);if(b&&y<b.h+(b.roofh||0))return{x,z,y,k:'',b};for(const o of g.w.round)if(hyp(o[1]-x,o[2]-z)<o[3]+.2&&y<(o[0]==='stack'?16:9))return{x,z,y,k:''};if(y<5.2)for(const t of g.w.trees)if(!t.fell&&t.k<3&&Math.abs(t.x-x)<.8&&Math.abs(t.z-z)<.8&&hyp(t.x-x,t.z-z)<.42+.3*(y>2?1:0))return{x,z,y,k:''}}
 return null}
/* it went off. What did that do? */
export function hitAt(g,f,h){const s=f.s,o=1-s,men=g.men.filter(m=>m.s===o&&m.st==='ok'&&hyp(m.x-h.x,m.z-h.z)<9),veh=g.veh.filter(v=>v.s===o&&hyp(v.x-h.x,v.z-h.z)<7).map(v=>[v,v.hp]),st=g.site.filter(t=>t.s===o&&hyp(t.x-h.x,t.z-h.z)<9).map(t=>[t,t.hp]),i=g.fly.indexOf(f);if(i>=0)g.fly.splice(i,1);let p=0,own=0;const w=[];const X=clamp(h.x,1,W-1),Z=clamp(h.z,1,H-1);
 if(h.k==='drone'){const j=g.fly.indexOf(h.t);if(j>=0)g.fly.splice(j,1);g.ev.push({k:'shotdown',s:o,x:h.x,z:h.z,by:s,air:1},{k:'boom',x:h.x,z:h.z,y:h.y,r:2.2,kind:'air'});if(g.dk)g.dk[s]++;p+=PTS.drone;own+=50;w.push('drone')}else boom(g,X,Z,h.b?3.4:3.6,h.t&&h.k!=='man'?430:170,s,'drone',h.y>3?h.y:0,f.by);
 let n=0;for(const m of men)if(m.st!=='ok'){n++;if(m.st==='dead')own+=50}if(n){p+=n*PTS.man;w.push(n>1?n+'men':'man')}for(const [v,hp] of veh)if(!g.veh.includes(v)||v.hp<=0){p+=PTS[v.kind]||300;w.push(v.kind)}else if(v.hp<hp-20){p+=100;w.push('hurt')}for(const [t,hp] of st){const gone=!g.site.includes(t)||t.hp<=0,l=Math.round(hp-(gone?0:Math.max(0,t.hp)));if(t.k==='mast'){own+=l;p+=l+(gone?250:0)}else if(gone)p+=PTS[t.k]||300;else if(l>20)p+=100;if(gone)w.push(t.k);else if(l>20)w.push('hurt')}return{p,own,w}}
/* the ten times a second part: the link, the people shooting at it, and the ones who come after it */
export function handTick(g,f,dt,heard){f.t+=dt;let jam=0;for(const t of g.site)if(t.k==='jam'&&t.s!==f.s&&t.s>=0&&!t.bar1){const d=hyp(t.x-f.x,t.z-f.z);if(d<JAM)jam=Math.max(jam,.16+(1-d/JAM)*.5)}f.j=clamp(f.j+(jam?jam*dt:-dt*.5),0,1.2);
 if(f.j>=1||f.t>75){f.lost=.01;f.lf=f.f;f.vy=1;g.ev.push({k:'cut',s:f.s,x:f.x,z:f.z,y:f.y,why:'jam'});return}
 if(f.y<14&&f.t>1){const a=heard(g,f,9,dt*.42);if(a){f.lost=.01;f.lf=f.f;f.vy=1;f.shot=1;g.ev.push({k:'shotdown',s:f.s,x:f.x,z:f.z},{k:'boom',x:f.x,z:f.z,y:f.y,r:1.2,kind:'gren'});return}}
 const M=g.md;if(M?.fly){M.hu=(M.hu??9)-dt;if(M.hu<=0&&f.t>3){M.hu=[17,12,8][g.level]+R()*5;const l=g.men.filter(m=>m.s!==f.s&&m.r==='dr'&&m.st==='ok'),p=l.sort((a,b)=>hyp(a.x-f.x,a.z-f.z)-hyp(b.x-f.x,b.z-f.z))[0],e=launch(g,1-f.s,f.x,f.z,'hunt',null);if(p){e.x=p.x;e.z=p.z;e.y=2}else{const t=g.site.find(t=>t.k==='mast'&&t.s!==f.s);if(t){e.x=t.x;e.z=t.z;e.y=5}}e.tg=f.id;g.ev.push({k:'chase',s:f.s,i:e.id,x:e.x,z:e.z})}}}
/* the next one leaves from the post nearest to them */
export function nextDrone(g,s=0){const l=g.site.filter(t=>t.k==='mast'&&t.s===s),d=s?-1:1,h=l.sort((a,b)=>(b.x-a.x)*d)[l.length>1?R()*2|0:0]||g.w.hq[s],T=g.site.filter(t=>t.k==='mast'&&t.s===1-s).sort((a,b)=>hyp(a.x-h.x,a.z-h.z)-hyp(b.x-h.x,b.z-h.z))[0]||g.w.hq[1-s],f=launch(g,s,T.x,T.z,'fpv',null);f.x=h.x+d*4;f.z=h.z;f.f=Math.atan2(T.x-f.x,T.z-f.z);f.v=12;f.y=7;for(let k=0;k<=22;k+=2){const x=f.x+Math.sin(f.f)*k,z=f.z+Math.cos(f.f)*k,b=bldAt(g.w,x,z);if(b)f.y=Math.max(f.y,Math.min(24,b.h+(b.roofh||0)+3.5));for(const o of g.w.round)if(hyp(o[1]-x,o[2]-z)<o[3]+1.5)f.y=Math.max(f.y,o[0]==='stack'?18:11)}f.hand=1;f.bt=1;f.pt=0;f.hx=h.x;f.hz=h.z;return f}
export const take=f=>{f.hand=1;f.bt=1;f.pt=-(f.p||0)*.4;f.tg=0;return f};
/* the field of a drone war: lorries and armour on the move, men in the open, jammers near their posts */
export function field(g){const M=g.md,s=1;M.fly=1;M.goal=8000;M.left=240;M.max=240;const T=g.site.filter(t=>t.k==='mast'&&t.s===s);for(const t of T.slice(0,2)){for(let k=0;k<60;k++){const a=k*2.4,r=9+Math.sqrt(k)*2,x=t.x-Math.cos(a)*r,z=t.z+Math.sin(a)*r;if(fits(g,s,'jam',x,z)){raise(g,s,'jam',x,z);break}}}
 for(const [i,k] of ['rifle','mg','inf','rifle','at'].entries()){const p=freeNear(g.w,W*(.55+R()*.28),H*(.14+i*.18));const q=addSquad(g,s,k,p.x,p.z);orderSq(g,q,p.x,p.z,'hold',true)}for(let i=0;i<5;i++)roll(g,i<2)}
/* two people fly against each other online: the same field for both, with jammers by every post and some armour on each side */
export function duelField(g){const M=g.md;M.fly=2;M.goal=8000;M.left=240;M.max=240;for(const s of [0,1]){const T=g.site.filter(t=>t.k==='mast'&&t.s===s);for(const t of T.slice(0,2)){for(let k=0;k<60;k++){const a=k*2.4,r=9+Math.sqrt(k)*2,x=t.x+(s?-1:1)*Math.cos(a)*r,z=t.z+Math.sin(a)*r;if(fits(g,s,'jam',x,z)){raise(g,s,'jam',x,z);break}}}
 const l=[];for(const r of g.w.roads)for(const p of r)if((s?p[0]>W*.58:p[0]<W*.42)&&p[0]>8&&p[0]<W-8&&p[1]>8&&p[1]<H-8)l.push(p);for(let i=0;i<3&&l.length;i++){const p=l[R()*l.length|0],k=g.cfg.nat?.[s]==='reb'?'tech':['ifv','tank','aa'][i];addVeh(g,s,k,p[0],p[1])}}}
const roll=(g,near)=>{const l=[];for(const r of g.w.roads)for(const p of r)if(p[0]>W*(near?.5:.6)&&p[0]<W-8&&p[1]>8&&p[1]<H-8)l.push(p);if(!l.length)return;const p=l[R()*l.length|0],k=g.cfg.nat?.[1]==='reb'?'tech':['ifv','tank','tank','spg','aa'][R()*5|0],v=addVeh(g,1,k,p[0],p[1]);v.pat=1;return v};
export function fieldTick(g,dt){const M=g.md;M.pt=(M.pt||0)-dt;if(M.pt>0)return;M.pt=2.2;const l=g.veh.filter(v=>v.s===1&&v.pat);if(l.length<6&&R()<.5)roll(g);for(const v of l)if(!v.path.length&&R()<.6){const r=g.w.roads[R()*g.w.roads.length|0],p=r[R()*r.length|0];if(p[0]>W*.42&&p[0]<W-6&&p[1]>6&&p[1]<H-6)orderVeh(g,v,p[0],p[1])}
 const n=g.men.filter(m=>m.s===1&&m.st==='ok').length;if(n<26){const h=g.w.hq[1],q=addSquad(g,1,R()<.3?'dro':R()<.5?'rifle':'mg',h.x-8,clamp(h.z+(R()-.5)*50,8,H-8)),p=freeNear(g.w,W*(.55+R()*.28),H*(.12+R()*.76));orderSq(g,q,p.x,p.z,'move',true)}}
