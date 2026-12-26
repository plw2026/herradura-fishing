// The third army: no factories, no jets. Gun trucks, bombs under the road, and tunnels that come up where nobody looks.
import {W,H,hyp,clamp,PI,ix,freeNear} from './world.js?v=p33';
import {menOf,center,orderSq,leave,pose,setYell,boom,hurtVeh,hurt,say,assign} from './sim.js?v=p33';
const R=Math.random;
export const reb=(g,s)=>g.cfg.nat?.[s]==='reb';
export const holes=(g,s)=>g.site.filter(t=>t.k==='tun'&&t.s===s);
const put=(g,k,s,x,z,o={})=>{const p=freeNear(g.w,x,z,true);const t={id:g.seq++,k,s,x:Math.round(p.x*10)/10,z:Math.round(p.z*10)/10,a:0,hp:k==='tun'?170:1,...o};g.site.push(t);return t};
export const dig=put;
/* they were here first: ways under the town and wires under the road */
export function nest(g,s){const h=g.w.hq[s],e=g.w.hq[1-s],D=s?-1:1,P=g.w.points,n=P.length>3?4:3;put(g,'tun',s,h.x+D*15,h.z-13);const l=P.map(p=>({p,d:hyp(p.x-h.x,p.z-h.z)})).sort((a,b)=>a.d-b.d);const pick=P.length>3?[l[1],l[2],l[l.length-2]]:[l[0],l[1]];for(const q of pick.slice(0,n-1))if(q)put(g,'tun',s,q.p.x-D*(7+R()*3),q.p.z+(R()<.5?-1:1)*(8+R()*4));
 const rd=g.w.roads.filter(r=>r.k==='a').concat(g.w.roads)[0],k=P.length>5?8:P.length>3?6:4;for(let i=0,t=0;t<k&&i<60;i++){const q=rd[1+(R()*(rd.length-2)|0)],u=(q[0]-h.x)/(e.x-h.x);if(u<.22||u>.76||g.site.some(o=>o.k==='ied'&&hyp(o.x-q[0],o.z-q[1])<11)||P.some(p=>hyp(p.x-q[0],p.z-q[1])<9))continue;put(g,'ied',s,q[0]+(R()-.5)*2,q[1]+(R()-.5)*2);t++}}
/* is it shorter below? where to go down and where to come up */
export function under(g,q,p,x,z){const l=holes(g,q.s);if(l.length<2)return null;const d0=hyp(p.x-x,p.z-z);if(d0<38)return null;let b=null,bs=d0*.8;for(const A of l){const a=hyp(A.x-p.x,A.z-p.z);if(a>bs)continue;for(const B of l)if(B!==A){const c=a+hyp(B.x-x,B.z-z)+hyp(A.x-B.x,A.z-B.z)*.3+9;if(c<bs){bs=c;b=[A,B]}}}return b}
export function tunnels(g,dt){
 for(const q of g.sq){const T=q.tun;if(!T)continue;const A=g.site.find(t=>t.id===T.a),B=g.site.find(t=>t.id===T.b);const l=menOf(g,q),below=g.men.filter(m=>m.q===q.id&&m.st==='under');
  if(!below.length&&(!A||!B)){q.tun=null;if(!q.lazyBack)orderSq(g,q,T.x,T.z,T.ord,true,true);continue}
  if(A&&B)for(const m of l){if(hyp(m.x-A.x,m.z-A.z)<3.4&&m.b<0&&!m.air&&m.task?.k!=='res'){const n=(T.n=(T.n||0)+1);if(m.nd){m.nd.by=0;m.nd=null}m.st='under';m.task=null;m.ug=1+n*.45+hyp(A.x-B.x,A.z-B.z)/11;m.tg=0;m.ub=B.id;if(n===1)g.ev.push({k:'down1',s:q.s,x:A.x,z:A.z,i:q.id})}}
  // the last one is through: on to where they were sent
  if(T.up&&!below.some(m=>m.ug>0)&&(!l.some(m=>A&&hyp(m.x-A.x,m.z-A.z)<30&&hyp(m.x-(B||A).x,m.z-(B||A).z)>8)||(T.w=(T.w||0)+dt)>9)){q.tun=null;orderSq(g,q,T.x,T.z,T.ord,true,true)}else if(!T.up&&!below.length&&(T.w=(T.w||0)+dt)>45){q.tun=null;orderSq(g,q,T.x,T.z,T.ord,true,true)}}
 // up they come, whatever has happened to the plan
 for(const m of g.men)if(m.st==='under'){m.ug-=dt;if(m.ug>0)continue;const E=g.site.find(t=>t.id===m.ub)||holes(g,m.s)[0]||g.w.hq[m.s],p=freeNear(g.w,E.x+(R()-.5)*3,E.z+(R()-.5)*3);m.st='ok';m.x=p.x;m.z=p.z;m.y=0;m.a='getup';m.at=0;m.task={k:'up',t:.7};m.cd=.4;m.sup=0;m.b=-1;const q=g.sq.find(q=>q.id===m.q);if(q?.tun&&!q.tun.up||q&&!q.tun&&!(q.upt>g.t)){q.upt=g.t+12;if(q.tun)q.tun.up=1;g.ev.push({k:'up1',s:m.s,x:E.x,z:E.z,i:m.q});const e=g.men.find(o=>o.s!==m.s&&o.st==='ok'&&hyp(o.x-E.x,o.z-E.z)<26);if(e)setYell(g,e,'contact')}if(q&&!q.tun){m.wi=q.path.length;q.done=true;if(!g.men.some(o=>o.q===q.id&&o.st==='under'))assign(g,q)}}
 // holes and wires
 g.tnl=(g.tnl||0)-dt;if(g.tnl>0)return;g.tnl=.3;for(const t of g.site.slice()){
  if(t.k==='tun'){let foe=0,own=0;for(const m of g.men)if(m.st==='ok'&&m.b<0){const d=hyp(m.x-t.x,m.z-t.z);if(m.s===t.s){if(d<9)own++}else{if(d<17&&!t.fd){t.fd=1;g.ev.push({k:'found',s:1-t.s,x:t.x,z:t.z,w:'tun'})}if(d<3.6)foe+=m.r==='en'?2:1}}if(foe&&!own){t.bl=(t.bl||0)+.3*Math.min(3,foe);if(t.bl>3){g.site.splice(g.site.indexOf(t),1);g.ev.push({k:'sealed',s:1-t.s,x:t.x,z:t.z});boom(g,t.x,t.z,2.6,40,1-t.s,'gren',0,0)}}else t.bl=Math.max(0,(t.bl||0)-.3)}
  else if(t.k==='ied'){let hit=0;for(const v of g.veh)if(v.s!==t.s&&v.kind!=='bird'&&hyp(v.x-t.x,v.z-t.z)<2.7)hit=v;if(!hit){let n=0;for(const m of g.men)if(m.s!==t.s&&m.st==='ok'&&m.b<0){const d=hyp(m.x-t.x,m.z-t.z);if(m.r==='en'&&d<9){t.fd=(t.fd||0)+.3;if(t.fd>2.4){g.site.splice(g.site.indexOf(t),1);g.ev.push({k:'found',s:m.s,x:t.x,z:t.z,w:'ied'});n=-9;break}}if(d<2.2)n++}if(n>1)hit=1}
   if(hit){g.site.splice(g.site.indexOf(t),1);if(hit!==1)hurtVeh(g,hit,hit.kind==='tank'?330:420,t.s,t.x,t.z,0,'mine');g.strike.push({k:'sh',s:t.s,x:t.x,z:t.z,t:.02,r:6.2,p:155,y:0});g.ev.push({k:'ied',s:t.s,x:t.x,z:t.z})}}}}
