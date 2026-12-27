// The sergeant's head. Orders say where to go; how to get there alive is decided here, squad by squad.
import {W,H,clamp,hyp,PI,ix,near,inTrench,sight,route,freeNear,canDig,KINDS} from './world.js?v=p65';
import {orderSq,call} from './sim.js?v=p65';
/* a map of where it hurts, 8 m squares, one for each army; roads through it cost more */
export function danger(g,s){const D=(g.dng||=[new Float32Array(4800),new Float32Array(4800)])[s];for(let i=0;i<D.length;i++)D[i]*=.7;
 const put=(x,z,r,k)=>{for(let b=Math.max(0,(z-r)>>3);b<=Math.min((H-1)>>3,(z+r)>>3);b++)for(let a=Math.max(0,(x-r)>>3);a<=Math.min((W-1)>>3,(x+r)>>3);a++){const d=hyp(a*8+4-x,b*8+4-z);if(d<r){const i=a+b*96;D[i]=Math.min(5,D[i]+k*(1-d/r))}}};
 for(const e of g.men)if(e.s!==s&&e.st==='ok'&&e.seen>0)put(e.x,e.z,e.r==='mg'?40:e.r==='sn'?44:27,e.r==='mg'?.7:e.r==='sn'?.5:.16);
 for(const v of g.veh)if(v.s!==s&&v.seen>0&&(v.kind==='tank'||v.kind==='ifv'))put(v.x,v.z,36,.9);for(const t of g.site)if(t.s===1-s&&(t.k==='nest'&&t.crew||t.k==='bunker'))put(t.x,t.z,44,1.2);
 for(const p of g['ow'+s]||[])put(p[0],p[1],14,.7);g['ow'+s]=[]}
/* the best place with cover close by: to the side or back (or ahead on the way), never much closer to them */
function spot(g,q,l,x,z,best,R,ahead){const w=g.w,D=g.dng?.[q.s],a=Math.atan2(x-best.x,z-best.z),d0=hyp(x-best.x,z-best.z),sc=(X,Z)=>{let c1=0;near(w,X,Z,6,k=>{if(k.by&&!l.some(m=>m.id===k.by))return;const dx=best.x-k.x,dz=best.z-k.z,f=k.tag==='tr'?1:((k.ox-k.x)*dx+(k.oz-k.z)*dz)/((hyp(dx,dz)||1)*(hyp(k.ox-k.x,k.oz-k.z)||1));if(f>.35)c1+=k.q*f});return Math.min(5,c1*.55)+(inTrench(w,X,Z)?2.5:0)-(D?D[(X>>3)+(Z>>3)*96]*1.4:0)};
 const here=sc(x,z);let c=null,cs=here+1.3;const O=ahead?[-2.6,-2,-1.4,-.7,0,.7,1.4,2,2.6,3.14]:[-1.7,-1.1,-.55,0,.55,1.1,1.7];for(const o of O)for(const r of R>16?[9,16,24]:[6,10,14]){const X=x+Math.sin(a+o)*r,Z=z+Math.cos(a+o)*r;if(X<4||Z<4||X>W-4||Z>H-4||hyp(X-best.x,Z-best.z)<Math.min(d0-4,d0*.8))continue;const k=sc(X,Z)-r*.045;if(k>cs){cs=k;c=[X,Z,o]}}return c}
const occupied=(g,b,s)=>g.men.some(m=>m.b===b.i&&m.st==='ok'&&(m.s!==s||true));
export function think(g,q,l,R){
 const w=g.w,T=g.t,s=q.s,n=l.length;let x=0,z=0,sup=0,cv=0,rk=0,tr=0;for(const m of l){x+=m.x;z+=m.z;sup+=m.sup;cv+=m.cq||0;rk+=m.rk||0;if(inTrench(w,m.x,m.z))tr++}x/=n;z/=n;sup/=n;cv/=n;
 const st=q.stance|0,rush=q.ord==='rush'||st===2,moving=q.path.length>0&&!q.done;let foes=0,fx=0,fz=0,best=null,bd=99,tank=null,td=99,help=0;
 for(const e of g.men){if(e.st!=='ok')continue;const d=hyp(e.x-x,e.z-z);if(e.s===s){if(e.q!==q.id&&d<40)help++}else if(e.seen>0&&d<56){foes++;fx+=e.x;fz+=e.z;if(d<bd){bd=d;best=e}}}
 for(const v of g.veh)if(v.s!==s&&v.seen>0&&(v.kind==='tank'||v.kind==='ifv')){const d=hyp(v.x-x,v.z-z);if(d<td){td=d;tank=v}}
 if(best)q.lf={x:best.x,z:best.z,t:T};const why=(k,t=7)=>{q.why=k;q.wt=T+t};if(q.wt<T)q.why='';
 if(q.build||g.flag&&g.flag.q===q.id||q.back)return;
 const goal=moving||q.goal?q.goal||{x:q.x,z:q.z,o:q.ord,b:q.b}:null,go=(X,Z,k,back)=>{const o=goal||(back?{x:q.x,z:q.z,o:'move',b:q.b}:null),hum=q.hum;if(!orderSq(g,q,X,Z,'move',true))return false;q.goal=o;q.gt=T+(back||0);q.hum=hum;why(k,9);return true};
 // smoke between us and them, when men lie pinned in the open
 if(sup>.4&&q.sm>0&&best&&bd>13&&T>(g['smk'+s]||0)&&(moving||cv<.3&&!tr)&&q.b<0){q.sm--;g['smk'+s]=T+15;const a=Math.atan2(best.x-x,best.z-z),k=Math.min(bd*.42,14);for(const o of [-3.3,3.3])g.strike.push({k:'sm',s,x:x+Math.sin(a)*k+Math.cos(a)*o,z:z+Math.cos(a)*k-Math.sin(a)*o,t:.9+R()*.4,r:4.4,l:11});call(g,l[0],'smoke');why('smoke',5);if(!moving)return}
 if(q.fixed)return;
 // armour and nothing to stop it: out of its sight
 if(tank&&!rk&&!rush&&td<48&&q.b<0&&!tr&&T>(q.hd||0)&&(!moving||sup>.35)&&!(st===1&&cv>.4)){q.hd=T+15;let b=null,d0=17;if(q.kind!=='medic')for(const k of w.blds){if(k.down)continue;const d=hyp(k.x+k.a/2-x,k.z+k.b/2-z);if(d<d0&&!occupied(g,k,s)){d0=d;b=k}}if(b){if(go(b.x+b.a/2,b.z+b.b/2,'hide',18)){call(g,l[0],'hide');return}}
  let c=null,cs=0;near(w,x,z,16,(k,d)=>{if(k.by||k.q<.4||sight(w,tank.x,tank.z,2.3,k.x,k.z,1,g.smoke))return;const v=k.q*3-d*.08;if(v>cs){cs=v;c=k}});if(c&&go(c.x,c.z,'hide',18)){call(g,l[0],'tank');return}}
 // too few, too many of them: live to fight later
 if(!rush&&st!==1&&q.full>2&&n<=Math.ceil(q.full*.5)&&best&&bd<46&&(foes>=n*1.6+1||sup>.6&&foes>n)&&T>(q.fb||0)&&q.b<0&&help<foes){q.fb=T+30;const a=Math.atan2(x-best.x,z-best.z),D=g.dng?.[s];let c=null,cs=-1e9;for(const o of [-.8,-.4,0,.4,.8])for(const r of [17,27]){const X=x+Math.sin(a+o)*r,Z=z+Math.cos(a+o)*r;if(X<4||Z<4||X>W-4||Z>H-4)continue;let k=-(D?D[(X>>3)+(Z>>3)*96]*2:0)-r*.02,c1=0;near(w,X,Z,6,m=>{if(!m.by)c1+=m.q});k+=Math.min(3,c1*.7);for(const m of g.men)if(m.s===s&&m.st==='ok'&&m.q!==q.id&&hyp(m.x-X,m.z-Z)<14)k+=.12;if(k>cs){cs=k;c=[X,Z]}}
  if(c&&go(c[0],c[1],'fall',16)){call(g,l[0],'fall');if(q.sm>0){q.sm--;g.strike.push({k:'sm',s,x:x+(best.x-x)*.3,z:z+(best.z-z)*.3,t:.6,r:4.6,l:10})}return}}
 // a long firefight with friends holding them: go round the side
 q.ff=best&&q.ctc>0?(q.ff||0)+1.2:Math.max(0,(q.ff||0)-.6);
 if((q.kind==='rifle'||q.kind==='inf')&&!rush&&st!==1&&q.ff>6&&T>(q.fk||0)&&n>=4&&help>=2&&foes<=(n+help)*1.15&&bd>14&&bd<50&&q.b<0&&(moving||g.human[s]===0||q.goal)){q.fk=T+46;const X=fx/foes,Z=fz/foes,a0=Math.atan2(x-X,z-Z);const L=[];for(const o of [-1.35,-1.0,1.0,1.35]){const p=freeNear(w,X+Math.sin(a0+o)*19,Z+Math.cos(a0+o)*19);if(p.x<5||p.z<5||p.x>W-5||p.z>H-5||hyp(p.x-x,p.z-z)>62)continue;let c1=0;near(w,p.x,p.z,6,m=>{if(!m.by)c1+=m.q});L.push([c1*.6-hyp(p.x-x,p.z-z)*.04-(g.dng?g.dng[s][(p.x>>3)+(p.z>>3)*96]:0)*1.1,p,o])}L.sort((a,b)=>b[0]-a[0]);let c=null;for(const [,p,o] of L.slice(0,2)){const r=route(w,x,z,p.x,p.z,false,g.dng?.[s]);let len=0,q0=[x,z];for(const k of r){len+=hyp(k[0]-q0[0],k[1]-q0[1]);q0=k}if(r.length&&len<95){c=[p.x,p.z,o];break}}
  if(c&&go(c[0],c[1],c[2]>0?'left':'right',3)){call(g,l[0],c[2]>0?'left':'right');return}}
 // finished there: carry on with the order
 if(q.goal&&!moving&&T>(q.gt||0)&&sup<.3&&(q.why!=='hide'||!tank||td>55)){const o=q.goal;q.goal=null;if(hyp(o.x-x,o.z-z)>4&&(foes<=n*1.7+help||foes===0)){if(orderSq(g,q,o.x,o.z,o.o==='rush'?'rush':'move',true)){why('on',5);return}}else q.goal=foes?o:null}
 // shot at on the way: stop at the nearest good cover, win the firefight, then carry on with the order
 if(moving&&foes&&best&&bd<48&&q.ctc>0&&(sup>.12||foes>1||g.human[s]===0)&&cv<.3&&tr<n/2&&!rush&&st!==1&&!l.some(m=>m.b>=0)&&T>(q.ch||0)&&(T-(q.hum||-99)>8||sup>.5)&&hyp(q.x-x,q.z-z)>12&&q.kind!=='sniper'&&q.kind!=='medic'&&!q.raid){q.ch=T+30;const c=spot(g,q,l,x,z,best,14,true);if(c&&go(c[0],c[1],'cover',12)){q.wt=T+14;call(g,l[0],'contact');return}}
 if(moving)return;
 // a house beats a snowdrift
 if(foes&&q.ord==='hold'&&q.b<0&&!tr&&cv<.42&&T>(q.gr||0)&&!['medic','sniper'].includes(q.kind)&&T-(q.hum||-99)>5){q.gr=T+24;let b=null,d0=14;for(const k of w.blds){if(k.down||KINDS[k.kind].roof==='church')continue;const d=hyp(k.x+k.a/2-x,k.z+k.b/2-z);if(d<d0&&!occupied(g,k,s)){d0=d;b=k}}if(b&&go(b.x+b.a/2,b.z+b.b/2,'house')){q.goal=null;call(g,l[0],'hide');return}}
 // caught in the open under fire: the best cover close by, to the side or back, never closer to them
 if(foes&&best&&q.b<0&&!tr&&cv<.3&&sup>.35&&st!==1&&!rush&&T>(q.cr||0)&&T-(q.hum||-99)>6&&q.kind!=='sniper'&&bd<60){q.cr=T+22;const c=spot(g,q,l,x,z,best,24,false);if(c&&go(c[0],c[1],'cover',4)){call(g,l[0],Math.abs(c[2])>1.2?'fall':'move');return}}
 // quiet and nothing to hide behind: a spade is cover too
 q.idle=!foes&&q.ctc<=0?(q.idle||0)+1.2:0;const F=g.fox||=[0,0];if(q.idle>11&&q.ord==='hold'&&q.b<0&&!tr&&cv<.38&&!q.dug&&F[s]<(w.cfg.size==='l'?34:w.cfg.size==='x'||w.cfg.size==='g'?40:24)&&['rifle','mg','at','inf','hvy'].includes(q.kind)&&T-(q.hum||-99)>9){q.dug=1;const c=Math.cos(q.th),e=Math.sin(q.th),jobs=[];for(let i=0;i<Math.ceil(n/2);i++){const o=(i-(Math.ceil(n/2)-1)/2)*4.6,X=q.x+c*o+e*((i&1)*1.6),Z=q.z-e*o+c*((i&1)*1.6),r=v=>Math.round(v*10)/10,k=[r(X-c*.85),r(Z+e*.85),r(X+c*.85),r(Z-e*.85)];if(X<4||Z<4||X>W-4||Z>H-4||w.wet[ix(X,Z)]||w.block[ix(X,Z)]||!canDig(w,...k)||g.site.some(t=>hyp(t.x-X,t.z-Z)<6)||w.points.some(p=>hyp(p.x-X,p.z-Z)<2.4))continue;jobs.push({k:'trench',e:k,x:X,z:Z,w:3.2,fox:1})}if(jobs.length){F[s]+=jobs.length;q.home=[q.x,q.z];q.build=jobs;q.ord='dig';why('dig',12);call(g,l[0],'dig')}}}
