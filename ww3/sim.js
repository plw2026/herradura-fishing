// The battle. Every soldier is his own person: he looks for something to hide behind, fires, reloads, ducks, and goes back for his friends.
import {W,H,build,apply,clamp,hyp,PI,ix,near,inTrench,depth,sight,walkable,route,freeNear,posts,bldAt,canDig,segD,cellFace,KINDS} from './world.js?v=2';
export {W,H,clamp,hyp};
export const DT=.1;
export const SQ={
 rifle:{men:['r','r','r','mg','r','r'],price:40,range:46},mg:{men:['mg','r','r'],price:45,range:58},at:{men:['at','at','r'],price:50,range:46},
 sniper:{men:['sn','sn'],price:45,range:78},medic:{men:['md','md'],price:30,range:36},eng:{men:['en','en','en','en'],price:35,range:40}};
export const VEH={ifv:{price:90,hp:420,speed:6.2,range:56,cd:2.1,arm:.55,turn:1.5},tank:{price:145,hp:950,speed:4.4,range:68,cd:4.6,arm:.3,turn:1.05}};
export const SUP={smoke:{price:15,cd:12},arty:{price:55,cd:34},drone:{price:35,cd:16},air:{price:110,cd:75}};
export const BLD={trench:3,bags:8,wire:6,hedge:7};
const WPN={r:{dmg:36,cd:1.25,burst:3,mag:9},en:{dmg:34,cd:1.4,burst:2,mag:10},md:{dmg:30,cd:1.6,burst:2,mag:9},mg:{dmg:32,cd:.62,burst:4,mag:22},sn:{dmg:96,cd:3.1,burst:1,mag:5},at:{dmg:34,cd:1.5,burst:2,mag:9}};
export const CAP=54;
const NAMES=['Alpha','Bravo','Echo','Lima','Delta','Hunter','Nova','Fox','Orbit','Vega','Kodiak','Puma','Sierra','Comet','Iris','Raven','Tango','Zulu'];
const SUR='Mora,Vargas,Rojas,Grant,Osei,Nguyen,Collins,Markov,Solano,Campos,Reyes,Hale,Brandt,Silva,Quiros,Arias,Novak,Kerr,Duarte,Lang'.split(',');
let R=Math.random;const pick=a=>a[(R()*a.length)|0];
export function fresh(o={}){
 const cfg={seed:o.seed||1+(Math.random()*1e6|0),biome:o.biome||'winter',trenches:o.trenches};
 const g={v:5,mode:o.mode||'skirmish',level:o.level??1,cfg,t:0,seq:1,men:[],sq:[],veh:[],cash:o.cash||[90,90],tick:[100,100],kills:[0,0],saves:[0,0],lost:[0,0],used:[0,0],cd:[{},{}],
  pts:[-1,-1,-1].map(()=>({own:-1,by:-1,bar:0,fight:false})),smoke:[],gren:[],strike:[],fly:[],ev:[],result:null,ai:{on:[false,o.mode!=='online'],t:3,buy:14,sup:30,plan:0},msn:o.msn||null,human:o.mode==='online'?[1,1]:[1,0],eid:0,log:[]};
 g.w=build(cfg);
 if(!o.bare)for(let s=0;s<2;s++){const f=(k,x,z)=>addSquad(g,s,k,s?W-x:x,z);f('rifle',22,40);f('rifle',22,62);f('eng',18,52);f('medic',14,56);f('mg',20,48);addVeh(g,s,'ifv',s?W-18:18,s?46:58)}
 return g}
const say=(g,s,who,m)=>{if(g.t-(g['said'+s]||-9)<2.6)return;g['said'+s]=g.t;g.ev.push({k:'say',s,who,m})};
export function addSquad(g,s,kind,x,z,n){
 const used=new Set(g.sq.filter(q=>q.s===s).map(q=>q.name)),q={id:g.seq++,s,kind,name:NAMES.find(k=>!used.has(k))||'Zulu',path:[],x,z,ord:'hold',ctc:0,ph:0,b:-1,full:SQ[kind].men.length,th:s?-PI/2:PI/2,rt:0};
 g.sq.push(q);SQ[kind].men.slice(0,n||9).forEach((r,i)=>addMan(g,q,r,x+(i%3-1)*1.5-(s?-1:1)*(i/3|0)*1.6,z+((i*1.7)%3-1)*1.4));assign(g,q);return q}
function addMan(g,q,r,x,z){const p=freeNear(g.w,x,z);const m={id:g.seq++,q:q.id,s:q.s,r,n:pick(SUR),x:p.x,z:p.z,y:0,f:q.s?-PI/2:PI/2,hp:100,st:'ok',a:'idle',at:0,cd:R()*1.5,mag:WPN[r].mag,sup:0,wi:0,tx:p.x,tz:p.z,cv:0,ox:0,oz:0,cq:0,b:-1,tg:0,tv:0,think:R()*.6,g:r==='r'?1:0,rk:r==='at'?4:0,rcd:0,task:null,seen:0};g.men.push(m);return m}
export function addVeh(g,s,kind,x,z){const p=freeNear(g.w,x,z,true),v={id:g.seq++,s,kind,x:p.x,z:p.z,f:s?-PI/2:PI/2,a:s?-PI/2:PI/2,hp:VEH[kind].hp,path:[],v:0,cd:2,mg:0,tg:0,seen:0,ord:0};g.veh.push(v);return v}
export const menOf=(g,q)=>g.men.filter(m=>m.q===q.id&&m.st==='ok');
export const count=(g,s)=>g.men.filter(m=>m.s===s&&m.st!=='dead').length+g.veh.filter(v=>v.s===s).length*3;
export const center=(g,q)=>{const l=menOf(g,q);if(!l.length)return{x:q.x,z:q.z};let x=0,z=0;for(const m of l){x+=m.x;z+=m.z}return{x:x/l.length,z:z/l.length}};
const mut=(g,m)=>{apply(g.w,m);g.log.push(m)};
/* ---- orders ---- */
export function command(g,s,c){ // everything a player can do, also what travels online
 if(g.result!==null||!c)return false;const k=c.k;
 if(k==='go'){let ok=false;(c.ids||[]).slice(0,24).forEach((id,i,all)=>{const q=g.sq.find(q=>q.id===id&&q.s===s),v=g.veh.find(v=>v.id===id&&v.s===s);const a=i*2.4,r=all.length<2?0:Math.min(15,3.6*Math.sqrt(i));const x=clamp(c.x+Math.cos(a)*r,2,W-2),z=clamp(c.z+Math.sin(a)*r,2,H-2);if(q)ok=orderSq(g,q,x,z,c.rush?'rush':'move',i===0||all.length<3)||ok;if(v)ok=orderVeh(g,v,x,z,c.tg)||ok});return ok}
 if(k==='stop'){for(const id of c.ids||[]){const q=g.sq.find(q=>q.id===id&&q.s===s),v=g.veh.find(v=>v.id===id&&v.s===s);if(q){const p=center(g,q);q.path=[];q.x=p.x;q.z=p.z;q.ord='hold';for(const m of menOf(g,q)){if(m.task?.k==='dig')m.task=null}assign(g,q)}if(v)v.path=[]}return true}
 if(k==='buy')return !!buy(g,s,c.u);
 if(k==='sup')return support(g,s,c.u,c.x,c.z,c.x2,c.z2);
 if(k==='dig')return plan(g,s,c.ids||[],c.pts||[]);
 if(k==='set')return plan(g,s,c.ids||[],[[c.x,c.z,c.a||0]],c.u);
 return false}
export function orderSq(g,q,x,z,ord='move',exact=true){
 const p=center(g,q);let b=exact?bldAt(g.w,x,z):null;if(b&&(['medic'].includes(q.kind)||g.men.some(m=>m.b===b.i&&m.s!==q.s&&m.st==='ok')))b=null;
 let path=route(g.w,p.x,p.z,x,z);if(!path.length)return false;q.path=path;q.x=b?x:path.at(-1)[0];q.z=b?z:path.at(-1)[1];q.ord=ord;q.b=b?b.i:-1;q.done=false;
 const o=path.length>1?path.at(-2):[p.x,p.z];if(hyp(q.x-o[0],q.z-o[1])>1.5)q.th=Math.atan2(q.x-o[0],q.z-o[1]);
 for(const m of menOf(g,q)){m.wi=0;m.task=m.task?.k==='res'&&ord!=='rush'?m.task:null;leave(g,m)}
 q.build=null;assign(g,q);return true}
function leave(g,m){if(m.b>=0){const b=g.w.blds[m.b],p=freeNear(g.w,m.x,m.z);m.x=p.x;m.z=p.z;m.y=0;m.b=-1}if(m.nd){m.nd.by=0;m.nd=null}}
function orderVeh(g,v,x,z,tg){const p=route(g.w,v.x,v.z,x,z,true);v.path=p;v.tg=tg||0;return p.length>0}
/* where the danger comes from, seen by this squad */
function threat(g,q,p){let best=null,bd=75;for(const e of g.men)if(e.s!==q.s&&e.st==='ok'&&e.seen>0){const d=hyp(e.x-p.x,e.z-p.z);if(d<bd){bd=d;best=e}}for(const e of g.veh)if(e.s!==q.s&&e.seen>0){const d=hyp(e.x-p.x,e.z-p.z);if(d<bd){bd=d;best=e}}return best?Math.atan2(best.x-p.x,best.z-p.z):q.th}
/* give each man of the squad his own place near the destination */
export function assign(g,q){
 const l=menOf(g,q),w=g.w;if(!l.length)return;const p={x:q.x,z:q.z},th=threat(g,q,p);q.th=th;const tx=Math.sin(th),tz=Math.cos(th);
 for(const m of l)if(m.nd){m.nd.by=0;m.nd=null}
 if(q.b>=0){const b=w.blds[q.b];if(b.down)q.b=-1;else{const ps=posts(b,p.x+tx*60,p.z+tz*60),taken=new Set(g.men.filter(m=>m.b===q.b&&m.q!==q.id).map(m=>m.pk));let k=0;for(const m of l){while(k<ps.length&&taken.has(ps[k].x.toFixed(1)+ps[k].z.toFixed(1)+ps[k].y))k++;m.post=ps[k++]||null;const d=freeNear(w,b.x+b.a/2-tx*(b.a/2+1.2),b.z+b.b/2-tz*(b.b/2+1.2));m.tx=d.x;m.tz=d.z;m.cq=0}return}}
 const c=[];near(w,p.x,p.z,q.kind==='sniper'?10:9.5,(n,d)=>{if(n.by&&n.by!==0||n.q<=0)return;const f=n.tag==='tr'?.55+.45*Math.abs((n.ox-n.x)*tx+(n.oz-n.z)*tz)/2:((n.ox-n.x)*tx+(n.oz-n.z)*tz)/(hyp(n.ox-n.x,n.oz-n.z)||1);if(f<.25&&n.tag!=='tr')return;c.push([n.q*(.45+.55*f)*2.1-d*.13,n])});
 c.sort((a,b)=>b[0]-a[0]);let i=0;
 for(const m of l){m.post=null;let n=null;while(i<c.length){const k=c[i++][1];if(k.by)continue;if(l.some(o=>o!==m&&o.nd&&hyp(o.nd.x-k.x,o.nd.z-k.z)<1.05))continue;n=k;break}
  if(n&&m.r!=='x'){n.by=m.id;m.nd=n;m.tx=n.x;m.tz=n.z;m.ox=n.ox;m.oz=n.oz;m.cq=n.q}else{const e=l.indexOf(m),lat=((e%2?1:-1)*((e+1)>>1))*2,k=freeNear(w,p.x+tz*lat-tx*(e%3),p.z-tx*lat-tz*(e%3));m.tx=k.x;m.tz=k.z;m.cq=0}}
}
export function buy(g,s,k){const c=(SQ[k]||VEH[k])?.price;if(!c||g.cash[s]<c||count(g,s)+(VEH[k]?3:SQ[k].men.length)>CAP+4)return null;g.cash[s]-=c;const h=g.w.hq[s],d=s?-1:1,z=h.z+(g.seq%5-2)*3.5;say(g,s,'HQ','reinf');return VEH[k]?addVeh(g,s,k,h.x-d*3,z):addSquad(g,s,k,h.x+d*2,z)}
export function support(g,s,k,x,z,x2,z2){const c=SUP[k];if(!c||!(x>=0&&z>=0&&x<=W&&z<=H)||g.cash[s]<c.price||(g.cd[s][k]||0)>g.t)return false;g.cash[s]-=c.price;g.cd[s][k]=g.t+c.cd;g.used[s]++;
 if(k==='smoke')for(let i=0;i<4;i++)g.strike.push({k:'sm',s,x:x+(R()-.5)*9,z:z+(R()-.5)*9,t:1.2+i*.35});
 if(k==='arty'){g.ev.push({k:'warn',s,x,z,r:11});for(let i=0;i<9;i++){const a=R()*6.28,r=Math.sqrt(R())*10;g.strike.push({k:'sh',s,x:x+Math.cos(a)*r,z:z+Math.sin(a)*r,t:4+i*.62+R()*.4,r:4.6,p:115})}}
 if(k==='air'){let dx=(x2??x+1)-x,dz=(z2??z)-z;const L=hyp(dx,dz);if(L<2){dx=.35;dz=.94}else{dx/=L;dz/=L}g.ev.push({k:'plane',s,x,z,dx,dz});for(let i=0;i<7;i++)g.strike.push({k:'sh',s,x:x+dx*(i-3)*5.2+(R()-.5)*2,z:z+dz*(i-3)*5.2+(R()-.5)*2,t:3.4+i*.17,r:6.2,p:190})}
 if(k==='drone'){const h=g.w.hq[s];g.fly.push({id:g.seq++,s,x:h.x,z:h.z,y:14,tx:x,tz:z,t:0,tg:0})}
 say(g,s,'HQ',k);return true}
/* digging and building */
function plan(g,s,ids,pts,kind){
 let l=ids.map(i=>g.sq.find(q=>q.id===i&&q.s===s)).filter(q=>q&&!['medic','sniper'].includes(q.kind));if(!l.length)return false;l.sort((a,b)=>(b.kind==='eng')-(a.kind==='eng'));const q=l[0],jobs=[];
 if(kind){if(!BLD[kind])return false;const [x,z,a]=pts[0];if(g.cash[s]<BLD[kind]||g.w.block[ix(x,z)]||inTrench(g.w,x,z))return false;g.cash[s]-=BLD[kind];jobs.push({k:kind,x,z,a,w:3})}
 else{pts=pts.slice(0,14).filter(p=>Number.isFinite(p[0])&&Number.isFinite(p[1]));for(let i=1;i<pts.length;i++){let [a,b]=pts[i-1],[c,d]=pts[i];const L=hyp(c-a,d-b),n=Math.max(1,Math.ceil(L/3));for(let k=0;k<n;k++){const e=[a+(c-a)*k/n,b+(d-b)*k/n,a+(c-a)*(k+1)/n,b+(d-b)*(k+1)/n];if(g.cash[s]<BLD.trench||!canDig(g.w,...e))continue;g.cash[s]-=BLD.trench;jobs.push({k:'trench',e,x:(e[0]+e[2])/2,z:(e[1]+e[3])/2,w:4.2})}}}
 if(!jobs.length)return false;q.build=(q.build||[]).concat(jobs);q.ord='dig';q.path=[];for(const m of menOf(g,q))leave(g,m);say(g,s,q.name,'dig');return true}
function digging(g,q,dt){
 const j=q.build[0],l=menOf(g,q);if(!l.length)return;let n=0;l.forEach((m,i)=>{if(m.st!=='ok'||m.task&&m.task.k!=='dig')return;const t=j.e?(i+.5)/l.length:.5,x=j.e?j.e[0]+(j.e[2]-j.e[0])*t:j.x+Math.cos(i*2.1)*1.3,z=j.e?j.e[1]+(j.e[3]-j.e[1])*t:j.z+Math.sin(i*2.1)*1.3;m.task={k:'dig',x,z};if(hyp(m.x-x,m.z-z)<1.1)n+=m.r==='en'?1.5:.8});
 j.w-=n*dt*.55;if(j.w>0)return;q.build.shift();if(j.k==='trench')mut(g,['t',...j.e.map(v=>Math.round(v*10)/10)]);else mut(g,['p',j.k,Math.round(j.x*10)/10,Math.round(j.z*10)/10,Math.round(j.a*100)/100]);
 if(!q.build.length){q.build=null;q.ord='hold';q.x=j.x;q.z=j.z;for(const m of l)m.task=null;assign(g,q)}}
/* ---- explosions ---- */
export function boom(g,x,z,r,p,s,kind='he',y=0){
 const w=g.w;g.ev.push({k:'boom',x,z,y,r,kind});
 const b=bldAt(w,x,z)||w.blds.find(b=>!b.down&&x>b.x-r*.45&&x<b.x+b.a+r*.45&&z>b.z-r*.45&&z<b.z+b.b+r*.45);
 if(b)hurtBld(g,b,p*(kind==='ap'?1.1:1.5),x,z,r,y);else if(r>1.6&&y<1)mut(g,['c',+x.toFixed(1),+z.toFixed(1),+(r*.42).toFixed(2),(R()*4)|0]);
 for(const m of g.men){if(m.st==='dead')continue;const d=hyp(m.x-x,m.z-z);if(d>r*1.9||Math.abs(m.y-y)>4)continue;m.sup=1;if(d>r)continue;let k=p*(1-d/r*.8);if(depth(w,m.x,m.z)<-.5&&!(depth(w,x,z)<-.5))k*=.16;else if(m.a==='prone'||m.a==='crawl')k*=.5;if(m.b>=0)k*=.45;else if(m.cq&&covers(m,x,z))k*=.5;hurt(g,m,k*(m.s===s?.6:1),s,x,z,true)}
 for(const v of g.veh.slice()){const d=hyp(v.x-x,v.z-z);if(d<r+1.6)hurtVeh(g,v,p*(kind==='ap'?2.6:kind==='drone'?2.5:1.15)*(1-Math.max(0,d-1.6)/r*.75),s,x,z)}
 for(const t of w.trees)if(!t.fell&&hyp(t.x-x,t.z-z)<r*.62&&t.k!==3)mut(g,['f',t.i,+Math.atan2(t.x-x||.1,t.z-z).toFixed(2)]);
 for(const q of w.props)if(q.on&&hyp(q.x-x,q.z-z)<r*.5&&R()<.75)mut(g,['x',q.i]);
 if(kind!=='gren')g.shake=1}
function hurtBld(g,b,p,x,z,r,y){b.hp-=p;const c=[];for(let i=0;i<b.per*b.f;i++)if(!b.cells[i]){const f=cellFace(b,i%b.per),h=(i/b.per|0)*2.9+1.4;if(hyp(f.x-x,f.z-z,(h-y)*.45)<r*.55+.9&&R()<.85)c.push(i)}if(c.length)mut(g,['b',b.i,c,Math.round(b.hp)]);
 if(b.hp<b.max*.16){mut(g,['k',b.i]);g.ev.push({k:'fall',b:b.i,x:b.x+b.a/2,z:b.z+b.b/2});for(const m of g.men)if(m.b===b.i&&m.st!=='dead'){m.b=-1;m.y=0;const q=freeNear(g.w,m.x,m.z);m.x=q.x;m.z=q.z;hurt(g,m,70+R()*70,1-m.s,m.x,m.z,true)}for(const q of g.sq)if(q.b===b.i){q.b=-1;assign(g,q)}}}
const covers=(m,x,z)=>{const a=m.ox-m.x,b=m.oz-m.z,c=x-m.x,d=z-m.z;return hyp(m.x-m.tx,m.z-m.tz)<1.1&&(a*c+b*d)>.4*hyp(a,b)*hyp(c,d)};
function hurt(g,m,n,s,x,z,blast){
 if(m.st==='dead')return;m.hp-=n;m.sup=Math.min(1,m.sup+.35);if(m.hp>0){if(m.st==='ok')g.ev.push({k:'hit',x:m.x,z:m.z,y:m.y});return}
 const was=m.st;const fwd=((x-m.x)*Math.sin(m.f)+(z-m.z)*Math.cos(m.f))<0;m.at=0;m.fall=fwd?'dieF':'dieB';if(m.nd){m.nd.by=0;m.nd=null}m.task=null;if(m.b>=0)leave(g,m);
 if(was==='ok'){g.lost[m.s]++;if(s!==m.s)g.kills[s]++;g.ev.push({k:'blood',x:m.x,z:m.z});g.tick[m.s]=Math.max(0,g.tick[m.s]-.2);
  if(m.hp>-70&&R()<.7){m.st='down';m.hp=0;m.dn=30+R()*12;const q=g.sq.find(q=>q.id===m.q);if(q)say(g,m.s,m.n,'man');return}}
 m.st='dead';m.dn=42;m.a=was==='down'?'hurt':m.fall}
function hurtVeh(g,v,n,s,x,z){const rear=x===undefined?1:(((x-v.x)*Math.sin(v.f)+(z-v.z)*Math.cos(v.f))<-1.5?1.55:1);v.hp-=n*VEH[v.kind].arm*rear*1.7;if(v.hp>0){if(v.hp<VEH[v.kind].hp*.35)say(g,v.s,v.kind==='tank'?'Atlas':'Bison','vhit');return}
 if(v.gone)return;v.gone=1;g.veh.splice(g.veh.indexOf(v),1);g.kills[s]+=2;g.lost[v.s]+=2;g.tick[v.s]=Math.max(0,g.tick[v.s]-3);mut(g,['w',v.kind,+v.x.toFixed(1),+v.z.toFixed(1),+v.f.toFixed(2),v.s]);g.ev.push({k:'boom',x:v.x,z:v.z,y:1,r:5.5,kind:'veh'});for(const m of g.men)if(m.st==='ok'&&hyp(m.x-v.x,m.z-v.z)<4)hurt(g,m,60,s,v.x,v.z,true)}
/* ---- one soldier ---- */
const SPD={walk:1.7,run:4.0,crouchrun:3.15,crawl:.8,drag:1.25};
const turn=(a,b,k)=>{const d=Math.atan2(Math.sin(b-a),Math.cos(b-a));return a+clamp(d,-k,k)};
function pose(m,a){if(m.a!==a){m.a=a;m.at=0}}
function moveTo(g,m,x,z,a,dt){const d=hyp(x-m.x,z-m.z);if(d<.12)return true;let v=SPD[a]*dt;const i=ix(m.x,m.z);if(g.w.block[i]===3)v*=.3;pose(m,a);let nx=m.x+(x-m.x)/d*Math.min(v,d),nz=m.z+(z-m.z)/d*Math.min(v,d);
 if(g.w.block[ix(nx,nz)]===1&&g.w.block[i]!==1){if(g.w.block[ix(nx,m.z)]!==1)nz=m.z;else if(g.w.block[ix(m.x,nz)]!==1)nx=m.x;else{m.stuck=(m.stuck||0)+1;if(m.stuck>8){const p=freeNear(g.w,x,z);m.x+=(p.x-m.x)*.2;m.z+=(p.z-m.z)*.2;m.stuck=0}return false}}
 m.x=nx;m.z=nz;m.f=turn(m.f,Math.atan2(x-nx+(x-m.x)*.01,z-nz+(z-m.z)*.01)||m.f,dt*9);return d<=v}
function eye(m){return m.y+(m.a==='prone'?.35:m.a==='aim'?1.5:1)}
function seek(g,m,q){ // choose a target
 const w=g.w,R0=SQ[q.kind].range*(m.r==='sn'?1.05:m.r==='mg'?1.1:1),l=[];const mt=depth(w,m.x,m.z)<-.5;
 for(const e of g.men)if(e.s!==m.s&&(e.st==='ok')){const d=hyp(e.x-m.x,e.z-m.z);if(d<R0&&(e.seen>0||d<34)){const et=depth(w,e.x,e.z)<-.5;if(et&&!mt&&d>40&&e.a!=='aim')continue;l.push([d-(e.id===m.tg?6:0)+(e.r==='mg'?-4:0),e])}}
 l.sort((a,b)=>a[0]-b[0]);for(let i=0;i<Math.min(6,l.length);i++){const e=l[i][1];if(sight(w,m.x,m.z,eye(m)+.4,e.x,e.z,e.y+1,g.smoke))return e}return null}
function shootVeh(g,m,q){let best=null,bd=62;for(const v of g.veh)if(v.s!==m.s&&v.seen>0){const d=hyp(v.x-m.x,v.z-m.z);if(d<bd&&d>6&&sight(g.w,m.x,m.z,eye(m)+.5,v.x,v.z,1.6,g.smoke)){bd=d;best=v}}return best}
function soldier(g,m,q,dt){
 m.at+=dt;m.sup=Math.max(0,m.sup-dt*.22);m.cd-=dt;m.rcd-=dt;m.think-=dt;if(m.gr>0)m.gr-=dt;
 const w=g.w,ph=(q.ph+(m.id&1))&1,tr=depth(w,m.x,m.z)<-.5;if(m.b<0)m.y=0;
 // a grenade next to him: get away or go flat
 if(!m.task||m.task.k!=='flee'){for(const n of g.gren)if(n.t<1.7&&hyp(n.x-m.x,n.z-m.z)<4.6&&m.b<0){if(R()<.55){const a=Math.atan2(m.x-n.x,m.z-n.z),p=freeNear(w,m.x+Math.sin(a)*4.5,m.z+Math.cos(a)*4.5);m.task={k:'flee',x:p.x,z:p.z,t:1.8}}else{m.task={k:'flat',t:n.t+.8}}break}}
 if(m.task){const t=m.task;
  if(t.k==='flee'){t.t-=dt;if(moveTo(g,m,t.x,t.z,'run',dt)||t.t<0)m.task=null;return}
  if(t.k==='flat'){t.t-=dt;pose(m,'prone');if(t.t<0)m.task=null;return}
  if(t.k==='thr'){pose(m,'throw');if(m.at>.55&&!t.d){t.d=1;const e=hyp(t.x-m.x,t.z-m.z);g.gren.push({id:g.seq++,s:m.s,x:t.x+(R()-.5)*(1+e*.09),z:t.z+(R()-.5)*(1+e*.09),t:2.3,x0:m.x,z0:m.z,h:m.y});g.ev.push({k:'gren',x:m.x,z:m.z,y:m.y+1.4,tx:g.gren.at(-1).x,tz:g.gren.at(-1).z})}if(m.at>.85)m.task=null;return}
  if(t.k==='rel'){t.t-=dt;pose(m,'reload');if(t.t<0){m.mag=WPN[m.r].mag;m.task=null}return}
  if(t.k==='dig'){if(hyp(t.x-m.x,t.z-m.z)>.5)moveTo(g,m,t.x,t.z,'run',dt);else pose(m,'dig');if(!q.build)m.task=null;return}
  if(t.k==='res'){rescue(g,m,q,t,dt);return}}
 if(m.mag<=0){m.task={k:'rel',t:m.r==='mg'?3.2:2.1};return}
 // thinking, twice a second: who to shoot, what to throw, who to save
 if(m.think<=0){m.think=.45+R()*.25;const e=seek(g,m,q);m.tg=e?e.id:0;if(e){q.ctc=3;e.spot=1}
  m.tv=0;if(m.r==='at'&&m.rk>0){const v=shootVeh(g,m,q);if(v)m.tv=v.id;else if(e&&e.b>=0&&m.rcd<0&&R()<.3)m.tb=e.b}
  if(e&&m.g>0&&m.sup<.6&&(m.gcd||0)<g.t){const d=hyp(e.x-m.x,e.z-m.z);if(d<21&&d>5&&(e.cq||depth(w,e.x,e.z)<-.5||e.b>=0)&&R()<.26){m.g--;m.gcd=g.t+9;m.task={k:'thr',x:e.x,z:e.z};m.at=0;pose(m,'throw');m.f=Math.atan2(e.x-m.x,e.z-m.z);return}}
  if(q.ord!=='rush'&&m.sup<.75&&q.ord!=='dig'){const md=m.r==='md';let best=null,bd=md?48:13;for(const o of g.men)if(o.s===m.s&&o.st==='down'&&!o.by){const d=hyp(o.x-m.x,o.z-m.z);if(d<bd&&(md||o.q===m.q||d<8)){bd=d;best=o}}if(best&&(md||R()<.4)){best.by=m.id;m.task={k:'res',id:best.id,p:route(w,m.x,m.z,best.x,best.z),i:0};if(m.b>=0)leave(g,m);return}}}
 const e=m.tg&&g.men.find(o=>o.id===m.tg&&o.st==='ok'),contact=q.ctc>0;
 // inside a building
 if(m.b>=0){const p=m.post;if(p){m.x=p.x;m.z=p.z;m.y=p.y}if(e)fire(g,m,e,q,dt);else{pose(m,'kneel');m.f=turn(m.f,p?p.a:q.th,dt*5);veh2(g,m)}return}
 // moving
 const last=m.wi>=q.path.length;let tx=m.tx,tz=m.tz;
 if(!last){const p=q.path[m.wi],e0=(m.id%5-2)*.9,f0=(m.id%3-1)*.9;const s=freeNear(w,p[0]+(tr||inTrench(w,p[0],p[1])?0:e0),p[1]+(tr||inTrench(w,p[0],p[1])?0:f0));tx=s.x;tz=s.z;if(!walkable(w,m.x,m.z,tx,tz)){tx=p[0];tz=p[1]}if(m.wi===q.path.length-1&&hyp(m.tx-m.x,m.tz-m.z)<16&&walkable(w,m.x,m.z,m.tx,m.tz))m.wi++;else if(hyp(tx-m.x,tz-m.z)<1.3)m.wi++}
 const far=hyp(tx-m.x,tz-m.z)>.3;
 if(far){
  if(m.sup>.82&&q.ord!=='rush'&&!tr){pose(m,'prone');if(e)fire(g,m,e,q,dt,'prone');return}
  // half the squad fires while the other half moves
  if(contact&&q.ord!=='rush'&&e&&ph&&hyp(m.tx-m.x,m.tz-m.z)>3){fire(g,m,e,q,dt,tr?'aim':'kaim');return}
  const calm=!contact&&q.ord!=='rush'&&g.t-(q.lc||-99)>12&&hyp(q.x-m.x,q.z-m.z)<7;
  moveTo(g,m,tx,tz,calm?'walk':contact||m.sup>.25?'crouchrun':'run',dt);return}
 if(m.post&&q.b>=0&&!w.blds[q.b].down){m.b=q.b;m.nd=null;m.x=m.post.x;m.z=m.post.z;m.y=m.post.y;m.pk=m.post.x.toFixed(1)+m.post.z.toFixed(1)+m.post.y;return}
 // in position
 if(m.tb>=0&&m.rcd<0&&m.rk>0){const b=w.blds[m.tb];m.tb=-1;if(!b.down&&hyp(b.x+b.a/2-m.x,b.z+b.b/2-m.z)<60){rocket(g,m,b.x+b.a/2,b.z+b.b/2,2.5);return}}
 if(veh2(g,m))return;
 if(e)fire(g,m,e,q,dt,tr?'aim':m.sup>.7||(!m.cq&&m.sup>.2)||m.r==='sn'?'prone':'kaim');
 else{const alert=contact||m.sup>.15||g.t-(q.lc||-99)<14;pose(m,m.sup>.7&&!tr?'prone':alert||tr||m.cq||m.r==='sn'?(tr?'idle':m.r==='sn'?'prone':'kneel'):'idle');m.f=turn(m.f,q.th+((m.id*37)%7-3)*.16,dt*3);if(m.mag<WPN[m.r].mag*.5&&!contact)m.task={k:'rel',t:2.1}}}
function veh2(g,m){if(m.tv&&m.rcd<0&&m.rk>0){const v=g.veh.find(v=>v.id===m.tv);if(v){rocket(g,m,v.x,v.z,1.2,v);return true}}return false}
function rocket(g,m,x,z,ty,v){m.rk--;m.rcd=6.5;m.f=Math.atan2(x-m.x,z-m.z);pose(m,'kaim');m.at=0;const d=hyp(x-m.x,z-m.z),miss=R()<(v?.16+d*.004+(v.v>2?.14:0):.05);if(miss){x+=(R()-.5)*7;z+=(R()-.5)*7}g.ev.push({k:'rocket',i:m.id,x:m.x,z:m.z,y:eye(m),tx:x,tz:z,ty,d:d/70});g.strike.push({k:'sh',s:m.s,x,z,t:d/70,r:2.6,p:v?150:125,ap:1,y:v?1:ty})}
function fire(g,m,e,q,dt,ps){
 const w=g.w;if(!ps)ps=depth(w,m.x,m.z)<-.5?'aim':m.b>=0&&m.y>.5?'kaim':'kaim';const a=Math.atan2(e.x-m.x,e.z-m.z);m.f=turn(m.f,a,dt*7);
 if(m.a!==ps)pose(m,ps);if(m.at>.25)m.at=0;if(m.cd>0)return;if(Math.abs(Math.atan2(Math.sin(a-m.f),Math.cos(a-m.f)))>.3)return;
 const W0=WPN[m.r],d=hyp(e.x-m.x,e.z-m.z);m.cd=W0.cd*(.8+R()*.5)*(1+m.sup*.9);m.mag--;m.at=.07;m.fl=1;
 let p=(m.r==='sn'?.62-d*.0035:m.r==='mg'?.27-d*.0036:.36-d*.0058);p=Math.max(.035,p)*(1-m.sup*.55);
 const mt=depth(w,m.x,m.z)<-.5,et=depth(w,e.x,e.z)<-.5;let c=1;
 if(e.b>=0)c=.3;else if(et&&!(mt&&d<14))c=.24;else if(e.cq&&covers(e,m.x,m.z))c=1-e.cq;else if(e.nd?.tag==='tr')c=1;
 if(e.a==='prone'||e.a==='crawl')c*=.55;else if(e.a==='run'||e.a==='crouchrun')c*=.72;if(g.human[m.s]===0)p*=[.62,.85,1.1][g.level];
 const hit=R()<p*c;const mx=hit?0:(R()-.5)*2.4,mz=hit?0:(R()-.5)*2.4;g.ev.push({k:'shot',i:m.id,x:m.x,z:m.z,y:eye(m),tx:e.x+mx,tz:e.z+mz,ty:hit?e.y+1:(et?.05:.2)+e.y*.9,w:m.r,f:m.f,n:W0.burst});
 for(const o of g.men)if(o.s===e.s&&o.st==='ok'&&hyp(o.x-e.x,o.z-e.z)<3.4)o.sup=Math.min(1,o.sup+(m.r==='mg'?.13:m.r==='sn'?.2:.06));
 if(hit)hurt(g,e,W0.dmg*(.75+R()*.6),m.s,m.x,m.z)}
function rescue(g,m,q,t,dt){
 const o=g.men.find(o=>o.id===t.id);const end=()=>{m.task=null;if(o&&o.by===m.id)o.by=0;if(o)o.tow=0;m.wi=q.path.length;if(hyp(q.x-m.x,q.z-m.z)>14)m.wi=Math.max(0,q.path.length-1)};
 if(!o||o.st!=='down'){end();return}const d=hyp(o.x-m.x,o.z-m.z);
 if(!t.drag&&!t.heal){if(d>1.2){const p=t.p?.[t.i];if(p&&hyp(p[0]-m.x,p[1]-m.z)<1)t.i++;const go=p||[o.x,o.z];moveTo(g,m,t.i>=(t.p?.length||0)-1&&d<6?o.x:go[0],t.i>=(t.p?.length||0)-1&&d<6?o.z:go[1],q.ctc>0?'crouchrun':'run',dt);t.t=(t.t||0)+dt;if(t.t>22)end();return}
  // under fire: drag him behind the closest cover first
  let best=null,bd=11;if(q.ctc>0||m.sup>.1){const th=threat(g,q,o),x=Math.sin(th),z=Math.cos(th);near(g.w,o.x,o.z,10,(n,k)=>{if(n.q<.42||n.by)return;const f=n.tag==='tr'?1:((n.ox-n.x)*x+(n.oz-n.z)*z)/(hyp(n.ox-n.x,n.oz-n.z)||1);if(f>.3&&k<bd&&walkable(g.w,o.x,o.z,n.x,n.z)){bd=k;best=n}})}
  if(best&&bd>1.3)t.drag={x:best.x,z:best.z};else t.heal=m.r==='md'?2.6:4.8;t.t=0;return}
 if(t.drag){t.t+=dt;const a=Math.atan2(t.drag.x-m.x,t.drag.z-m.z);pose(m,'drag');const k=SPD.drag*dt,D=hyp(t.drag.x-m.x,t.drag.z-m.z);if(D>k&&t.t<11){m.x+=(t.drag.x-m.x)/D*k;m.z+=(t.drag.z-m.z)/D*k;m.f=turn(m.f,a+PI,dt*8);o.x=m.x+Math.sin(m.f)*1.05;o.z=m.z+Math.cos(m.f)*1.05;o.f=m.f;o.tow=1;o.dn=Math.max(o.dn,4)}else{t.drag=null;o.tow=0;t.heal=m.r==='md'?2.6:4.8}return}
 pose(m,'treat');m.f=turn(m.f,Math.atan2(o.x-m.x,o.z-m.z),dt*7);o.dn=Math.max(o.dn,3);t.heal-=dt;if(t.heal<=0){o.st='ok';o.hp=m.r==='md'?80:50;o.dn=0;o.a='kneel';o.task=null;o.sup=.3;o.tow=0;g.saves[m.s]++;const oq=g.sq.find(s=>s.id===o.q);if(oq){o.wi=oq.path.length;assign(g,oq)}else{o.q=q.id}say(g,m.s,m.n,'up');end()}}
/* ---- vehicles ---- */
function vehicle(g,v,dt){
 const S=VEH[v.kind],w=g.w;v.cd-=dt;v.mg-=dt;if(v.fl>0)v.fl-=dt;const p=v.path[0];let want=0;
 if(p){const d=hyp(p[0]-v.x,p[1]-v.z),a=Math.atan2(p[0]-v.x,p[1]-v.z),e=Math.atan2(Math.sin(a-v.f),Math.cos(a-v.f));if(d<(v.path.length>1?2.6:.8))v.path.shift();else{v.f=turn(v.f,a,S.turn*dt);want=Math.abs(e)>.9?0:S.speed*(1-Math.abs(e)*.7)*(d<6&&v.path.length<2?.5:1)*(inTrench(w,v.x,v.z)?.45:1)}}
 v.v+=clamp(want-v.v,-6*dt,2.6*dt);if(v.v>.05){v.x=clamp(v.x+Math.sin(v.f)*v.v*dt,3,W-3);v.z=clamp(v.z+Math.cos(v.f)*v.v*dt,3,H-3);for(const t of w.trees)if(!t.fell&&hyp(t.x-v.x,t.z-v.z)<1.8)mut(g,['f',t.i,+v.f.toFixed(2)]);for(const q of w.props)if(q.on&&q.t!=='hedge'&&hyp(q.x-v.x,q.z-v.z)<1.9)mut(g,['x',q.i]);
  for(const o of g.veh)if(o!==v){const d=hyp(o.x-v.x,o.z-v.z);if(d<4.4&&d>.01){v.x+=(v.x-o.x)/d*.12;v.z+=(v.z-o.z)/d*.12}}
  for(const m of g.men)if(m.st==='ok'&&m.b<0){const d=hyp(m.x-v.x,m.z-v.z);if(d<2.2&&d>.01&&!inTrench(w,m.x,m.z)){m.x+=(m.x-v.x)/d*.35;m.z+=(m.z-v.z)/d*.35}}}
 v.th=(v.th||0)-dt;if(v.th<=0){v.th=.5;let b=null,s=-1e9;for(const e of g.veh)if(e.s!==v.s&&e.seen>0){const d=hyp(e.x-v.x,e.z-v.z);if(d<S.range&&sight(w,v.x,v.z,2.3,e.x,e.z,1.6,g.smoke)){const k=60-d*.4;if(k>s){s=k;b=['v',e.id]}}}
  for(const e of g.men)if(e.s!==v.s&&e.st==='ok'&&e.seen>0){const d=hyp(e.x-v.x,e.z-v.z);if(d<S.range&&sight(w,v.x,v.z,2.3,e.x,e.z,e.y+1,g.smoke)){const k=40-d*.5+(e.r==='at'?22:0)+(e.b>=0?8:0)+(v.tk?.[1]===e.id?6:0);if(k>s){s=k;b=['m',e.id]}}}v.tk=b}
 const T=v.tk&&(v.tk[0]==='v'?g.veh.find(e=>e.id===v.tk[1]):g.men.find(e=>e.id===v.tk[1]&&e.st==='ok'));const a=T?Math.atan2(T.x-v.x,T.z-v.z):v.f;v.a=turn(v.a,a,1.5*dt);
 if(!T)return;T.spot=1;const er=Math.abs(Math.atan2(Math.sin(a-v.a),Math.cos(a-v.a)));if(er>.09)return;const d=hyp(T.x-v.x,T.z-v.z),man=v.tk[0]==='m';
 if(v.cd<0&&(!man||d>7)){v.cd=S.cd*(.9+R()*.25);v.fl=.16;const sp=(man?1.9:1.1)*(d/45)*(v.v>1?1.7:1);const x=T.x+(R()-.5)*sp*2,z=T.z+(R()-.5)*sp*2,y=man?T.y:1;g.ev.push({k:'gun',i:v.id,x:v.x,z:v.z,a:v.a,tx:x,tz:z,ty:y+.8,big:v.kind==='tank',d:d/160});g.strike.push({k:'sh',s:v.s,x,z,t:d/160,r:v.kind==='tank'?3.9:2.1,p:v.kind==='tank'?(man?105:165):(man?50:62),ap:!man,y})}
 if(man&&v.mg<0&&d<48){v.mg=.42+R()*.2;const c=(depth(w,T.x,T.z)<-.5?.2:T.b>=0?.25:T.cq&&covers(T,v.x,v.z)?1-T.cq:1)*(T.a==='prone'?.55:1),hit=R()<Math.max(.03,.2-d*.003)*c;g.ev.push({k:'shot',x:v.x+Math.sin(v.a)*1.3,z:v.z+Math.cos(v.a)*1.3,y:2.4,tx:T.x+(hit?0:(R()-.5)*2),tz:T.z+(hit?0:(R()-.5)*2),ty:T.y+(hit?1:.1),w:'mg',f:v.a,n:4});T.sup=Math.min(1,T.sup+.14);if(hit)hurt(g,T,34+R()*18,v.s,v.x,v.z)}}
/* ---- enemy commander ---- */
export function commander(g,s){
 const o=1-s,L=g.level,A=g.ai;const mine=g.sq.filter(q=>q.s===s&&menOf(g,q).length),P=g.w.points,H0=g.w.hq[s];
 const val=i=>{const p=g.pts[i],c=P[i],foe=g.men.filter(m=>m.s===o&&m.st==='ok'&&m.seen>0&&hyp(m.x-c.x,m.z-c.z)<20).length;return(p.own===s?.25:p.own===o?1.25:1.1)+(p.fight?.5:0)+(i===1?.12:0)-(foe>9?.25:0)};
 const load=[0,0,0];for(const q of mine)if(q.go>=0)load[q.go]++;
 for(const q of mine){const n=menOf(g,q).length,c=center(g,q);if(q.build||q.ord==='rush'&&q.path.length)continue;
  if(n<=q.full*.34&&q.full>2&&!q.back){q.back=1;q.go=-1;orderSq(g,q,H0.x+(s?-6:6),c.z*.3+H0.z*.7,'move',false);continue}if(q.back){if(n>=q.full*.8)q.back=0;else continue}
  if(q.kind==='medic'){let b=null,bs=0;for(const k of mine)if(k!==q&&k.kind!=='medic'&&k.go>=0){const e=g.men.filter(m=>m.q===k.id&&m.st==='down').length*2+k.ctc+R();if(e>bs){bs=e;b=k}}if(b&&g.t>q.rt){q.rt=g.t+9;const e=center(g,b);orderSq(g,q,e.x+(s?7:-7),e.z,'move',false)}continue}
  if(g.t<q.rt)continue;if(q.ctc>0&&q.go>=0&&hyp(c.x-P[q.go].x,c.z-P[q.go].z)<20&&R()<.8)continue;
  let b=0,bs=-9;for(let i=0;i<3;i++){const v=val(i)-load[i]*.2-hyp(c.x-P[i].x,c.z-P[i].z)*.0045+(q.go===i?.22:0)+R()*.12;if(v>bs){bs=v;b=i}}
  q.rt=g.t+[22,15,10][L]+R()*8;const t=P[b];if(q.go!==b||hyp(c.x-t.x,c.z-t.z)>13){if(q.go>=0)load[q.go]--;q.go=b;load[b]++;let x=t.x+(s?1:-1)*(2+R()*6),z=t.z+(R()-.5)*15;const hb=q.kind!=='at'&&g.w.blds.filter(k=>!k.down&&hyp(k.x+k.a/2-t.x,k.z+k.b/2-t.z)<17&&!g.men.some(m=>m.b===k.i));if(hb&&hb.length&&R()<(q.kind==='mg'||q.kind==='sniper'?.75:.35)){const k=pick(hb);x=k.x+k.a/2;z=k.z+k.b/2}orderSq(g,q,x,z,'move',true)}
  else if(q.kind==='eng'&&!q.ctc&&g.pts[b].own===s&&g.cash[s]>30&&R()<.6){const x=t.x+(s?-9:9),z=t.z-7+R()*4;plan(g,s,[q.id],[[x,z],[x+(R()-.5)*3,z+5],[x+(R()-.5)*3,z+10]])}}
 for(const v of g.veh)if(v.s===s&&!v.path.length&&(v.rt||0)<g.t){v.rt=g.t+12+R()*8;if(v.hp<VEH[v.kind].hp*.3){orderVeh(g,v,H0.x+(s?-3:3),H0.z);continue}let b=0,bs=-9;for(let i=0;i<3;i++){const k=val(i)+load[i]*.08+R()*.3-hyp(v.x-P[i].x,v.z-P[i].z)*.003;if(k>bs){bs=k;b=i}}orderVeh(g,v,P[b].x+(s?1:-1)*(12+R()*8),P[b].z+(R()-.5)*16)}
 if(g.t>A.buy){const n=count(g,s),vs=g.veh.filter(v=>v.s===s).length,has=k=>mine.filter(q=>q.kind===k).length,foeV=g.veh.filter(v=>v.s===o&&v.seen>0).length;let k=!has('medic')?'medic':foeV&&has('at')<foeV?'at':vs<1+(g.t>150)&&g.cash[s]>110&&L?(g.t>140?'tank':'ifv'):has('rifle')<3?'rifle':pick(['rifle','mg','rifle','at','sniper','eng']);if(vs<2&&g.t>200&&g.cash[s]<145&&R()<.4&&L>0)k=null;if(k&&n<CAP-4&&buy(g,s,k))A.buy=g.t+[17,10,6][L]}
 if(g.t>A.sup&&L>0){const foes=g.men.filter(m=>m.s===o&&m.st==='ok'&&m.seen>0);let b=null,bs=0;for(const m of foes){const n=foes.filter(k=>hyp(k.x-m.x,k.z-m.z)<8).length-g.men.filter(k=>k.s===s&&k.st==='ok'&&hyp(k.x-m.x,k.z-m.z)<11).length*2;if(n>bs){bs=n;b=m}}const v=g.veh.find(v=>v.s===o&&v.seen>0);
  if(v&&R()<.6&&support(g,s,'drone',v.x,v.z))A.sup=g.t+[60,34,20][L];else if(b&&bs>=6&&L>1&&g.t>200&&R()<.4&&support(g,s,'air',b.x,b.z))A.sup=g.t+30;else if(b&&bs>=4&&support(g,s,'arty',b.x,b.z))A.sup=g.t+[70,42,26][L];else if(b&&R()<.3&&support(g,s,'drone',b.x,b.z))A.sup=g.t+[60,36,22][L]}}
/* ---- one tenth of a second ---- */
export function step(g,dt=DT,hook){
 if(g.result!==null)return;g.t+=dt;const w=g.w;
 for(let s=0;s<2;s++){const own=g.pts.filter(p=>p.own===s).length;g.cash[s]=Math.min(400,g.cash[s]+dt*(1.05+own*.5)*(g.human[s]?1:[.7,1,1.3][g.level]))}
 const by=new Map();for(const m of g.men){if(m.st==='ok'){let l=by.get(m.q);if(!l)by.set(m.q,l=[]);l.push(m)}}
 for(const q of g.sq){const l=by.get(q.id)||[];if(q.ctc>0){q.ctc-=dt;q.lc=g.t}q.pt=(q.pt||0)+dt;if(q.pt>2.4){q.pt=0;q.ph^=1}
  if(q.build)digging(g,q,dt);
  if(!q.path.length||l.every(m=>m.wi>=q.path.length)){if(!q.done){q.done=true;if(q.ord!=='dig'&&!q.build)q.ord='hold';q.re=0}q.re=(q.re||0)+dt;if(q.re>5&&q.ctc>0&&!q.build){q.re=0;const th=threat(g,q,center(g,q));if(Math.abs(Math.atan2(Math.sin(th-q.th),Math.cos(th-q.th)))>.8)assign(g,q)}}
  // fresh men arrive while the squad rests on ground it owns
  if(l.length&&l.length+g.men.filter(m=>m.q===q.id&&m.st==='down').length<q.full&&q.ctc<=0&&g.cash[q.s]>=6&&count(g,q.s)<CAP+4){const c=center(g,q),h=w.hq[q.s];if(hyp(c.x-h.x,c.z-h.z)<17||g.pts.some((p,i)=>p.own===q.s&&!p.fight&&hyp(c.x-w.points[i].x,c.z-w.points[i].z)<12)){q.rf=(q.rf||0)+dt;if(q.rf>5){q.rf=0;g.cash[q.s]-=6;const have=l.map(m=>m.r),role=SQ[q.kind].men.find(r=>have.filter(k=>k===r).length<SQ[q.kind].men.filter(k=>k===r).length)||'r',m=addMan(g,q,role,hyp(c.x-h.x,c.z-h.z)<17?h.x:c.x+(q.s?6:-6),hyp(c.x-h.x,c.z-h.z)<17?h.z:c.z);m.wi=q.path.length;assign(g,q)}}}}
 const qs=new Map(g.sq.map(q=>[q.id,q]));
 const ord=(g.t*10|0)&1?g.men:g.men.slice().reverse();
 for(const m of ord){if(m.seen>0)m.seen-=dt;if(m.st==='ok'){const q=qs.get(m.q);if(q)soldier(g,m,q,dt)}
  else if(m.st==='down'){m.at+=dt;m.dn-=dt;m.a=m.at<.75?m.fall:m.tow?'towed':'hurt';if(m.dn<=0){m.st='dead';m.dn=40;m.a='hurt';m.at=0;m.die=1}}
  else{m.at+=dt;m.dn-=dt}}
 // nobody stands inside somebody else
 const ok=g.men.filter(m=>m.st==='ok'&&m.b<0&&m.task?.k!=='res');for(let i=0;i<ok.length;i++)for(let j=i+1;j<ok.length;j++){const a=ok[i],b=ok[j],x=b.x-a.x,z=b.z-a.z;if(x>.75||x<-.75||z>.75||z<-.75)continue;const d=hyp(x,z);if(d<.75){const k=(.75-d)*.22/(d||.1);a.x-=x*k;a.z-=z*k;b.x+=x*k;b.z+=z*k}}
 if(g.men.some(m=>m.st==='dead'&&m.dn<0))g.men=g.men.filter(m=>m.st!=='dead'||m.dn>=0);
 g.sq=g.sq.filter(q=>g.men.some(m=>m.q===q.id&&m.st!=='dead'));
 for(const v of g.veh.slice()){if(v.seen>0)v.seen-=dt;if(!v.gone)vehicle(g,v,dt);if(v.hp<VEH[v.kind].hp&&hyp(v.x-w.hq[v.s].x,v.z-w.hq[v.s].z)<13)v.hp=Math.min(VEH[v.kind].hp,v.hp+dt*16)}
 for(const n of g.gren.slice()){n.t-=dt;if(n.t<=0){g.gren.splice(g.gren.indexOf(n),1);const b=bldAt(w,n.x,n.z);boom(g,n.x,n.z,3.3,105,n.s,'gren',0);if(b)for(const m of g.men)if(m.b===b.i&&m.st==='ok'&&R()<.3)hurt(g,m,50+R()*50,n.s,n.x,n.z,true)}}
 for(const k of g.strike.slice()){k.t-=dt;if(k.t<=0){g.strike.splice(g.strike.indexOf(k),1);if(k.k==='sm'){g.smoke.push({id:g.seq++,x:k.x,z:k.z,r:6.5,t:17});g.ev.push({k:'smoke',x:k.x,z:k.z})}else boom(g,clamp(k.x,1,W-1),clamp(k.z,1,H-1),k.r,k.p,k.s,k.ap?'ap':'he',k.y||0)}}
 g.smoke=g.smoke.filter(s=>(s.t-=dt)>0);
 for(const f of g.fly.slice()){f.t+=dt;let T=g.veh.find(v=>v.id===f.tg)||g.men.find(m=>m.id===f.tg&&m.st==='ok');const d0=hyp(f.tx-f.x,f.tz-f.z);if(!T&&d0<24){let b=7.5;for(const v of g.veh)if(v.s!==f.s){const d=hyp(v.x-f.tx,v.z-f.tz)*.6;if(d<b){b=d;T=v}}for(const m of g.men)if(m.s!==f.s&&m.st==='ok'&&m.b<0){const d=hyp(m.x-f.tx,m.z-f.tz);if(d<b){b=d;T=m}}if(T)f.tg=T.id}if(T){f.tx=T.x;f.tz=T.z}
  const d=hyp(f.tx-f.x,f.tz-f.z),sp=(d<20?17:21)*dt;f.f=Math.atan2(f.tx-f.x,f.tz-f.z);f.x+=(f.tx-f.x)/(d||1)*Math.min(sp,d);f.z+=(f.tz-f.z)/(d||1)*Math.min(sp,d);f.y+=((d<20?.8+d*.5:13)-f.y)*dt*3;
  if(d<1||f.t>16){g.fly.splice(g.fly.indexOf(f),1);boom(g,f.x,f.z,3,150,f.s,'drone',0)}else if(d<34&&g.human[1-f.s]===0&&R()<dt*[0,.012,.03][g.level]){g.fly.splice(g.fly.indexOf(f),1);g.ev.push({k:'boom',x:f.x,z:f.z,y:f.y,r:1.4,kind:'gren'})}}
 // what each army can see
 g.look=(g.look||0)+dt;if(g.look>.4){g.look=0;const eyes=[[],[]];for(const m of g.men)if(m.st==='ok')eyes[m.s].push([m.x,m.z,m.y+1.7,m.r==='sn'?76:54]);for(const v of g.veh)eyes[v.s].push([v.x,v.z,2.6,60]);for(const f of g.fly)eyes[f.s].push([f.x,f.z,f.y+9,40]);for(let s=0;s<2;s++)eyes[s].push([w.hq[s].x,w.hq[s].z,6,44]);
  const see=(e,x,z,y)=>{const l=eyes[1-e.s];for(let i=0;i<l.length;i++){const o=l[i],d=hyp(o[0]-x,o[1]-z);if(d<(e.spot?82:o[3])&&(d<13||sight(w,o[0],o[1],o[2],x,z,y,g.smoke)))return true}return false};
  for(const m of g.men)if(m.st!=='dead'){if(see(m,m.x,m.z,m.y+1.2))m.seen=2.4;m.spot=0}for(const v of g.veh){if(see(v,v.x,v.z,2))v.seen=2.4;v.spot=0}}
 // sectors
 w.points.forEach((c,i)=>{const p=g.pts[i],n=[0,0];for(const m of g.men)if(m.st==='ok'&&hyp(m.x-c.x,m.z-c.z)<11.5)n[m.s]++;p.fight=!!(n[0]&&n[1]);if(p.fight)return;const s=n[0]?0:n[1]?1:-1;if(s<0||s===p.own){p.bar=Math.max(0,p.bar-dt*.2);return}if(p.by!==s){p.by=s;p.bar=0}p.bar+=dt/7;if(p.bar>=1){p.own=s;p.bar=0;g.ev.push({k:'cap',s,i});say(g,s,pick(SUR),'cap')}});
 if(g.mode!=='story'){const a=g.pts.filter(p=>p.own===0).length,b=g.pts.filter(p=>p.own===1).length;if(a>b)g.tick[1]-=dt*.085*(a-b);if(b>a)g.tick[0]-=dt*.085*(b-a);for(let s=0;s<2;s++){if(!g.sq.some(q=>q.s===s)&&g.cash[s]<30)g.tick[s]-=dt*2;if(g.tick[s]<=0&&g.result===null){g.tick[s]=0;g.result=1-s}}}
 for(let s=0;s<2;s++)if(g.ai.on[s]){g.ai['n'+s]=(g.ai['n'+s]||0)-dt;if(g.ai['n'+s]<=0){g.ai['n'+s]=2.2;commander(g,s)}}
 if(hook)hook(g,dt);
 if(g.ev.length>400)g.ev.splice(0,g.ev.length-200)}
/* ---- save and load ---- */
export function pack(g){const {w,ev,log,...o}=g;const muts=g.all||[];return JSON.parse(JSON.stringify({...o,men:g.men.map(({nd,...m})=>m),muts,hp:w.blds.map(b=>Math.round(b.hp))}))}
export function unpack(o){const {muts,hp,...g}=o;g.w=build(g.cfg);for(const m of muts)apply(g.w,m);g.w.log=[];hp.forEach((h,i)=>g.w.blds[i].hp=h);g.all=muts;g.ev=[];g.log=[];for(const q of g.sq)if(!q.path.length)assign(g,q);return g}
export function flush(g){const l=g.log;g.log=[];if(g.mode==='online'){(g.hist||=[]).push(...l);g.total=g.hist.length;return l}(g.all||=[]).push(...l);if(g.all.length>900){const keep=g.all.filter(m=>m[0]!=='c'),c=g.all.filter(m=>m[0]==='c').slice(-150);g.all=keep.concat(c)}return l}
