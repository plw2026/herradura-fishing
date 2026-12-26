// Bullets run out. Trucks bring more, up the road from the base to every sector you hold. Whoever stands on that road cuts it, and the front behind it goes quiet.
import {W,H,hyp,clamp,route} from './world.js?v=p35';
import {SQ,VEH,WPN,menOf,center,addVeh,say,orderVeh,orderSq} from './sim.js?v=p35';
export const uses=g=>!g.hood&&(!g.msn||!!g.msn.free||!!g.msn.log);
const MAGS=3,R=Math.random;
const init=g=>({st:g.pts.map(p=>p.own>=0?70:30),ln:[[],[]],cut:[{},{}],r:0,q:0,c:0,f:0,t:[7,10],raid:[95,70]});
/* a man puts in his last magazine */
export function spend(g,q){if(!g.lg)return false;const a=q.am??1;q.am=Math.max(0,a-1/(q.full*MAGS));if(a>.3&&q.am<=.3)g.ev.push({k:'low',s:q.s,i:q.id});if(a>0&&q.am<=0)g.ev.push({k:'dry',s:q.s,i:q.id});return q.am<=0}
export const shell=(g,v,n)=>{if(!g.lg&&v.kind!=='bird')return 1;v.am=Math.max(0,(v.am??1)-n);return v.am<=0?3.6:1};
/* the way a truck takes to a sector, and the places on it that count */
const len=p=>{let l=0;for(let i=1;i<p.length;i++)l+=hyp(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return l};
function trace(g,s,i){const h=g.w.hq[s],p=g.w.points[i],r=route(g.w,h.x+(s?-6:6),h.z,p.x+(s?6:-6),p.z+2,true,null,true);return r.length?[[h.x+(s?-6:6),h.z],...r].map(([x,z])=>[Math.round(x*10)/10,Math.round(z*10)/10]):null}
const along=(p,step)=>{const o=[];let need=0;for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[c,d]=p[i],L=hyp(c-a,d-b);let t=need;while(t<L){o.push([a+(c-a)*t/L,b+(d-b)*t/L]);t+=step}need=t-L}return o};
/* one line at a time: where it runs, and whether somebody stands on it */
export function lines(g,dt){const L=g.lg||=init(g);L.r-=dt;if(L.r>0)return L;L.r=.3;const N=g.pts.length*2;L.q=(L.q+1)%N;const s=L.q&1,i=L.q>>1,own=g.pts[i].own===s;if(!own){L.ln[s][i]=null;delete L.cut[s][i];return L}
 const o=L.ln[s][i];if(!o||g.t-o.t>25){const p=trace(g,s,i);L.ln[s][i]=p?{p,t:g.t,l:len(p)}:{p:[],t:g.t,l:0}}return L}
function check(g,L){const s=L.c&1,n=g.pts.length,i=(L.c>>1)%n;L.c=(L.c+1)%(n*2);const l=L.ln[s][i];if(!l||g.pts[i].own!==s||!l.p.length)return;const pt=g.w.points[i],h=g.w.hq[s];let at=null;
 const foes=g.men.filter(m=>m.s===1-s&&m.st==='ok'),mine=g.men.filter(m=>m.s===s&&m.st==='ok'),fv=g.veh.filter(v=>v.s===1-s&&VEH[v.kind].range>0&&v.kind!=='bird');
 for(const [x,z] of along(l.p,5)){if(hyp(x-h.x,z-h.z)<20||hyp(x-pt.x,z-pt.z)<12)continue;let a=0;for(const m of foes)if(Math.abs(m.x-x)<11&&hyp(m.x-x,m.z-z)<11)a++;for(const v of fv)if(hyp(v.x-x,v.z-z)<14)a+=3;if(a<2)continue;let b=0;for(const m of mine)if(hyp(m.x-x,m.z-z)<13)b++;if(b<a){at=[Math.round(x),Math.round(z)];break}}
 const c=L.cut[s][i];if(at){if(!c)L.cut[s][i]={x:at[0],z:at[1],t:g.t,ok:0};else{c.x=at[0];c.z=at[1];c.off=0;if(!c.ok&&g.t-c.t>2.5){c.ok=1;g.ev.push({k:'cutoff',s,i,x:c.x,z:c.z})}}}
 else if(c&&(c.off=(c.off||0)+1)>1){if(c.ok)g.ev.push({k:'reopen',s,i,x:c.x,z:c.z});delete L.cut[s][i]}}
/* a place on the road of one side: k runs from the base (0) to the sector (1) */
export const roadAt=(g,s,i,k)=>{const L=g.lg||=init(g);if(!L.ln[s][i]){const p=trace(g,s,i);if(p)L.ln[s][i]={p,t:g.t,l:len(p)}}const a=along(L.ln[s][i]?.p||[],4),q=a[(a.length*k)|0];return q?{x:q[0],z:q[1]}:g.w.points[i]};
export const isCut=(g,s,i)=>!!g.lg?.cut[s][i]?.ok;
/* where can this squad fill its pouches */
export function source(g,s,x,z,r){const h=g.w.hq[s];let b=null,bd=r;const t=(X,Z,k,o)=>{const d=hyp(X-x,Z-z);if(d<bd){bd=d;b={x:X,z:Z,k,o}}};t(h.x+(s?-4:4),h.z,'hq');for(const e of g.site)if(e.s===s&&['depot','fob','barr','hq'].includes(e.k))t(e.x,e.z,'site');g.w.points.forEach((p,i)=>{if(g.pts[i].own===s&&g.lg.st[i]>3)t(p.x,p.z,'pt',i)});for(const v of g.veh)if(v.s===s&&(v.kind==='sup'||v.kind==='truck')&&v.ld>.04)t(v.x,v.z,'veh',v);return b}
const REACH={hq:19,site:14,pt:14.5,veh:11.5};
function fill(g,s,x,z,want,cost){const o=source(g,s,x,z,20);if(!o||hyp(o.x-x,o.z-z)>REACH[o.k])return 0;if(o.k==='pt'){const n=Math.min(want,g.lg.st[o.o]/cost);g.lg.st[o.o]-=n*cost;return n}if(o.k==='veh'){const n=Math.min(want,o.o.ld*100/cost);o.o.ld=Math.max(0,o.o.ld-n*cost/100);return n}return want}
function refill(g){
 for(const q of g.sq){const l=menOf(g,q);if(!l.length)continue;let a=q.am??1;if(a>=1){if(l.some(m=>m.r==='at'&&m.rk<2||m.r==='gl'&&m.gl<3))a=.8;else continue}const c=center(g,q),n=fill(g,q.s,c.x,c.z,Math.min(1-a+.001,q.ctc>0?.035:.09),17);if(n<=0){q.am=a;continue}q.am=Math.min(1,a+n);q.fil=g.t;if(q.am>=.999){q.am=1;for(const m of l){if(m.r==='at')m.rk=4;else if(m.r==='gl')m.gl=9;else if(m.r==='r')m.g=Math.max(m.g,1)}if(q.dry){q.dry=0;g.ev.push({k:'full',s:q.s,i:q.id})}}}
 for(const v of g.veh){if(v.kind==='sup'){if((v.ld??1)<1){const o=source(g,v.s,v.x,v.z,24);if(o&&o.k==='hq'){v.ld=Math.min(1,(v.ld??1)+.12);if(v.ld>=1&&v.back){const b=v.back;v.back=null;orderVeh(g,v,b[0],b[1])}}else if(v.ld<=.05&&!v.back&&!v.path.length){v.back=[v.x,v.z];const h=g.w.hq[v.s];orderVeh(g,v,h.x+(v.s?-9:9),h.z+5);g.ev.push({k:'empty',s:v.s,i:v.id})}}continue}
  if(!VEH[v.kind].range||v.kind==='bird')continue;const a=v.am??1;if(a>=1)continue;const n=fill(g,v.s,v.x,v.z,Math.min(1-a+.001,.07),20);if(n>0){v.am=Math.min(1,a+n);v.fil=g.t}}}
/* a squad with nothing left walks back for more and returns to its post */
function errands(g){for(const q of g.sq){const am=q.am??1;if(am>.1||q.ctc>0||q.build||q.back||q.dry&&q.goal||g.t<(q.et||0)||g.flag?.q===q.id)continue;const ai=!g.human[q.s];if(!ai&&(q.stance===1||q.path.length&&!q.done||g.t-(q.hum||-99)<9))continue;const c=center(g,q),o=source(g,q.s,c.x,c.z,ai?400:80);q.et=g.t+12;if(!o||hyp(o.x-c.x,o.z-c.z)<REACH[o.k]-2)continue;const back={x:q.x,z:q.z,o:'move',b:q.b},hum=q.hum;if(!orderSq(g,q,o.x+(R()-.5)*7,o.z+(R()-.5)*7,'move',false))continue;q.hum=hum;q.dry=1;q.why='ammo';q.wt=g.t+20;if(!ai){q.goal=back;q.gt=g.t+hyp(o.x-c.x,o.z-c.z)/3.4+13}}}
/* the enemy commander also knows what a road is worth */
function raids(g,L,dt){for(let s=0;s<2;s++){if(g.human[s]||g.level<1)continue;L.raid[s]-=dt;if(L.raid[s]>0)continue;L.raid[s]=g.level>1?50:70;
  const free=g.sq.filter(q=>q.s===s&&['rifle','inf','spec','eng'].includes(q.kind)&&!q.build&&q.ctc<=0&&!q.back&&!q.dry&&(q.am??1)>.4&&menOf(g,q).length>=3);if(!free.length)continue;
  const go=(x,z,t)=>{const q=free.map(q=>[hyp(center(g,q).x-x,center(g,q).z-z),q]).sort((a,b)=>a[0]-b[0])[0];if(!q||q[0]>130)return;q[1].raid=g.t+t;q[1].go=-1;orderSq(g,q[1],x,z,'move',false)};
  const mine=Object.values(L.cut[s]).find(c=>c.ok);if(mine){go(mine.x,mine.z,32);L.raid[s]=28;continue}
  if(free.length<3)continue;const l=L.ln[1-s].filter((l,i)=>l&&l.l>50&&!L.cut[1-s][i]);if(!l.length)continue;const p=l[(R()*l.length)|0].p,a=along(p,6),q=a[(a.length*(.38+R()*.34))|0];if(q&&hyp(q[0]-g.w.hq[1-s].x,q[1]-g.w.hq[1-s].z)>34)go(q[0],q[1],46)}}
/* trucks leave the base with crates and come back for more */
export function supply(g,dt){const L=lines(g,dt);L.f-=dt;if(L.f<=0){L.f=.5;refill(g);errands(g);check(g,L);check(g,L)}raids(g,L,dt);
 const most=1+(g.pts.length>3?1:0)+(g.pts.length>5?1:0);for(let s=0;s<2;s++){L.t[s]-=dt;if(L.t[s]>0)continue;L.t[s]=3;if(g.veh.filter(v=>v.s===s&&v.kind==='truck').length>=most)continue;let b=-1,bs=78;g.pts.forEach((p,i)=>{if(p.own!==s||p.fight||isCut(g,s,i)||!L.ln[s][i]?.p.length)return;const n=L.st[i]+R()*8+g.veh.filter(v=>v.kind==='truck'&&v.s===s&&v.to===i&&v.ld).length*45;if(n<bs){bs=n;b=i}});if(b<0)continue;
  const p=L.ln[s][b].p,v=addVeh(g,s,'truck',p[0][0],p[0][1]+(g.seq%2?2:-2));v.path=p.slice(1).map(q=>q.slice());v.to=b;v.ld=1;L.t[s]=g.pts.length>5?12:17}
 for(const v of g.veh.slice()){if(v.kind!=='truck'||v.to===undefined)continue;const h=g.w.hq[v.s],p=g.w.points[v.to],c=L.cut[v.s][v.to];
  if(v.ld&&v.path.length){const ahead=c?.ok&&hyp(c.x-v.x,c.z-v.z)<30&&hyp(c.x-p.x,c.z-p.z)<hyp(v.x-p.x,v.z-p.z)+4;v.hold=ahead&&!v.brave||g.pts[v.to].own!==v.s;if(v.hold){v.hw=(v.hw||0)+dt;if(v.hw>22||g.pts[v.to].own!==v.s){v.hold=false;v.gone0=1;v.hw=0;const ld=v.ld;if(orderVeh(g,v,h.x,h.z)){v.ld=0;v.keep=ld}else v.path=[]}}else v.hw=0;continue}
  if(v.path.length){v.hold=false;continue}
  if(v.ld){v.w=(v.w||0)+dt;if(v.w<2.5)continue;const i=v.to;if(g.pts[i].own===v.s){L.st[i]=Math.min(100,L.st[i]+42*v.ld);const n=g.msn&&!g.msn.free?6:(g.pts.length>3?20:24)+(g.human[v.s]?0:[-8,0,8][g.level]);g.cash[v.s]=Math.min(400,g.cash[v.s]+n);g.ev.push({k:'supply',s:v.s,x:v.x,z:v.z,n,i})}v.ld=0;if(!orderVeh(g,v,h.x,h.z))g.veh.splice(g.veh.indexOf(v),1);continue}
  g.veh.splice(g.veh.indexOf(v),1)}}
/* one truck that does not stop for anything */
export const send=(g,s,i)=>{const p=g.lg?.ln[s][i]?.p;if(!p?.length)return;const v=addVeh(g,s,'truck',p[0][0],p[0][1]);v.path=p.slice(1).map(q=>q.slice());v.to=i;v.ld=1;v.brave=1;return v};
/* what a sector still has when it changes hands */
export const taken=(g,i)=>{if(g.lg){g.lg.st[i]=clamp(g.lg.st[i]*.6,18,60);g.lg.ln[0][i]=g.lg.ln[1][i]=null}};
/* online: only the numbers travel, each side works out the lines itself */
export const wrap=g=>g.lg?[g.lg.st.map(Math.round),g.lg.cut.map(c=>Object.entries(c).filter(([,v])=>v.ok).map(([i,v])=>[+i,v.x,v.z]))]:0;
export const unwrap=(g,a)=>{if(!Array.isArray(a)||!Array.isArray(a[0]))return;const L=g.lg||=init(g);L.st=a[0].map(Number);L.cut=[0,1].map(s=>Object.fromEntries((a[1]?.[s]||[]).map(([i,x,z])=>[i,{x,z,ok:1}])))};
