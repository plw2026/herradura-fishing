// The battle. Every soldier is his own person: he looks for something to hide behind, fires, reloads, ducks, and goes back for his friends.
import {jobTick} from './jobs.js?v=p64';
import {vast,W,H,build,apply,clamp,hyp,PI,ix,near,inTrench,depth,sight,walkable,route,freeNear,posts,bldAt,canDig,segD,cellFace,KINDS,STRUCT} from './world.js?v=p64';
import {NAT} from './nations.js?v=p64';
import {STR,fits,raise,hurtStr,spawnAt,run as baseRun,aiBuild,price,need,wait,has,face} from './base.js?v=p64';
import {think,danger} from './brain.js?v=p64';
import {street as streetCmd,hoodTick,LOUD} from './hood.js?v=p64';
import {isMode,setupMode,modeTick,bigWar,SKY} from './modes.js?v=p64';
import {launch,droneTick,pilots,piloting} from './drones.js?v=p64';
import {howitzer,flak,bird,shield} from './arms.js?v=p64';
import {reb,nest,under,tunnels} from './tunnel.js?v=p64';
import {uses,supply,spend,shell,taken,isCut} from './supply.js?v=p64';
export {W,H,clamp,hyp,STR,price,need,has,fits};
export const DT=.1,SKYR=60;
export const SQ={
 rifle:{men:['r','r','r','mg','r','r'],price:40,range:46},mg:{men:['mg','r','r'],price:45,range:58},at:{men:['at','at','r'],price:50,range:46},
 sniper:{men:['sn','sn'],price:45,range:78},medic:{men:['md','md'],price:30,range:36},eng:{men:['en','en','en','en'],price:35,range:40},
 inf:{men:['r','r','r','gl','md'],price:45,range:47},hvy:{men:['mg','mg','at','at','r'],price:60,range:56},spec:{men:['sn','r','dr','en','en'],price:60,range:50},dro:{men:['dr'],price:999,range:46},
 sr:{men:['r'],price:0,range:47},smg:{men:['mg'],price:0,range:56},ssn:{men:['sn'],price:0,range:78},smd:{men:['md'],price:0,range:42},sgl:{men:['gl'],price:0,range:46},pr:{men:['r','r'],price:0,range:47},pmg:{men:['mg','r'],price:0,range:56},psn:{men:['sn','r'],price:0,range:74},pmd:{men:['md','r'],price:0,range:44},pat:{men:['at','gl'],price:0,range:46},
 // the street: every guy is his own team; rivals and police move in groups
 hsh:{men:['r'],price:5,range:35},hsg:{men:['sg'],price:6,range:21},hak:{men:['ak'],price:8,range:43},hmo:{men:['mo'],price:6,range:28},hdc:{men:['md'],price:7,range:27},hbg:{men:['bg'],price:9,range:32},hlk:{men:['sn'],price:8,range:62},
 hr2:{men:['r','sg'],price:9,range:33},hr3:{men:['r','r','sg'],price:12,range:33},hr4:{men:['ak','r','mo','r'],price:16,range:37},hbs:{men:['bs','ak','bg','ak'],price:30,range:40},hcp:{men:['cp','cp'],price:0,range:32},hsw:{men:['sw','sw','sw','sw'],price:0,range:42}};
/* who can handle a spade and explosives */
export const digs=k=>k==='eng'||k==='spec';
export const VEH={ifv:{price:90,hp:420,speed:6.2,range:56,cd:2.1,arm:.55,turn:1.5},tank:{price:145,hp:950,speed:4.4,range:68,cd:4.6,arm:.3,turn:1.05},truck:{price:0,hp:130,speed:7.5,range:0,cd:9,arm:.8,turn:1.7},sup:{price:25,hp:190,speed:7.5,range:0,cd:9,arm:.8,turn:1.7},spg:{price:130,hp:330,speed:4.3,range:135,cd:9,arm:.62,turn:1.1},aa:{price:85,hp:300,speed:5.8,range:46,cd:.3,arm:.62,turn:1.6},tech:{price:48,hp:165,speed:9.2,range:54,cd:.4,arm:.85,turn:2.0},bird:{price:175,hp:230,speed:19,range:46,cd:.3,arm:.8,turn:2},cop:{price:0,hp:170,speed:11,range:0,cd:9,arm:.8,turn:2.4},ride:{price:0,hp:200,speed:9,range:0,cd:9,arm:.8,turn:2.2}};
const CAR=k=>k==='truck'||k==='sup'||k==='cop'||k==='ride';
export const ARMS=['ifv','tank','spg','aa','bird','sup'];
export const SUP={smoke:{price:15,cd:12},drone:{price:35,cd:16},drop:{price:25,cd:22},hunt:{price:15,cd:9},arty:{price:55,cd:34},assault:{price:75,cd:50},heli:{price:120,cd:80},air:{price:110,cd:75},grad:{price:130,cd:85}};
export const BLD={trench:3,bags:8,wire:6,hedge:7,mine:12,tun:22,ied:14,nest:30,tent:40,barr:70,fact:110,depot:60,radar:80,fob:85,tower:25,bunker:60,jam:40};
/* every man has a name and earns his own stripes */
export const STRIPE=[2,5,9,14],stripes=m=>{const k=m.k||0;return k>=14?4:k>=9?3:k>=5?2:k>=2?1:0};
export const WPN={r:{dmg:36,cd:1.25,burst:3,mag:9},en:{dmg:34,cd:1.4,burst:2,mag:10},md:{dmg:30,cd:1.6,burst:2,mag:9},mg:{dmg:32,cd:.62,burst:4,mag:22},sn:{dmg:96,cd:3.1,burst:1,mag:5},at:{dmg:34,cd:1.5,burst:2,mag:9},gl:{dmg:34,cd:1.35,burst:2,mag:9},dr:{dmg:30,cd:1.6,burst:2,mag:9},sg:{dmg:88,cd:1.45,burst:1,mag:6},ak:{dmg:40,cd:1.1,burst:3,mag:9},mo:{dmg:28,cd:1,burst:1,mag:8},bg:{dmg:33,cd:.75,burst:4,mag:20},cp:{dmg:33,cd:1.05,burst:2,mag:8},sw:{dmg:38,cd:1,burst:3,mag:10},bs:{dmg:46,cd:1,burst:3,mag:12}};
export const CAP=54,capOf=g=>g.cap||CAP;
let R=Math.random;const pick=a=>a[(R()*a.length)|0];
export function fresh(o={}){
 const cfg={seed:o.seed||1+(Math.random()*1e6|0),biome:o.biome||'winter',trenches:o.trenches,light:o.light||'day',rules:o.rules||'war',size:o.size||(['base','front'].includes(o.rules)?'m':'s'),river:o.river,nat:o.nat||(o.biome==='hood'?['cr0','cr1','cop']:['ua','ru']),pts:o.pts,crew:o.crew,n:o.n};if(o.jobs??(o.mode!=='story'&&!o.bare&&cfg.size!=='s'&&['war','front'].includes(cfg.rules)))cfg.jobs=1;if(cfg.biome==='hood')cfg.trenches=false;
 const g={v:9,cap:{s:54,m:62,l:72,x:88,g:100}[cfg.size],mode:o.mode||'skirmish',level:o.level??1,cfg,t:0,seq:1,men:[],sq:[],veh:[],cash:o.cash||(cfg.size==='s'?[100,100]:[150,150]),tick:[100,100],kills:[0,0],saves:[0,0],lost:[0,0],used:[0,0],cd:[{},{}],
  pts:[],fox:[0,0],smoke:[],gren:[],strike:[],fly:[],ev:[],result:null,ai:{on:[false,o.mode!=='online'],t:3,buy:14,sup:30,plan:0},msn:o.msn||null,human:o.mode==='online'?[1,1]:[1,0],eid:0,log:[],rsv:[75,75],site:[],flag:null,truck:[14,17],pow:[0,0],intel:[0,0],vets:o.vets||null};
 g.w=build(cfg);g.pts=g.w.points.map(()=>({own:-1,by:-1,bar:0,fight:false}));
 // twenty men, four teams, each man with his own job
 const MD=isMode(cfg.rules);if(MD)o={...o,bare:true};if(cfg.biome==='hood'){g.hood=1;g.heat=0;for(const k of ['cash','tick','kills','saves','lost','used','rsv','truck','pow','intel','human'])g[k].push(k==='tick'?100:0);g.cd.push({})}
 if(!o.bare)for(let s=0;s<2;s++){const c=cfg.size==='s'?0:H/2-52,e=cfg.size==='s'?0:8,f=(k,x,z)=>addSquad(g,s,k,s?W-x-e:x+e,z+c);f('inf',24,40);f('inf',24,64);f('hvy',21,52);f('spec',16,57);if(cfg.size==='l'||vast(cfg.size))f('inf',30,82);if(vast(cfg.size)){f('hvy',30,20);f('rifle',22,96);addVeh(g,s,'tank',s?W-24-e:24+e,34+c)}addVeh(g,s,cfg.nat?.[s]==='reb'?'tech':'ifv',s?W-18-e:18+e,(s?46:60)+c);if(cfg.nat?.[s]==='reb')addVeh(g,s,'tech',s?W-24-e:24+e,(s?40:66)+c);
  if(cfg.rules==='base'){const h=g.w.hq[s],d=s?-1:1,put=(k,x,z)=>{for(let i=0;i<60;i++){const a=i*2.4,r=Math.sqrt(i)*1.9,X=h.x+d*x+Math.cos(a)*r,Z=h.z+z+Math.sin(a)*r;if(fits(g,s,k,X,Z)){raise(g,s,k,X,Z);return}}};put('hq',2,0);put('barr',4,-15);put('depot',3,14);put('bunker',19,-9);put('bunker',19,9);f('eng',26,H/2+6)}
  if(cfg.rules==='front')for(const i of vast(cfg.size)?(s?[4,5,6]:[0,1,2]):s?[3,4]:[0,1])g.pts[i].own=s}
 for(const s of [0,1])if(!o.bare&&reb(g,s)&&cfg.rules!=='base')nest(g,s);
 if(cfg.rules==='front'){g.tick=[100,100];g.rsv=[75,75]}
 if(MD)setupMode(g);else if(cfg.n&&cfg.rules==='war'&&!o.bare)bigWar(g);if(g.mode==='online')g.log=[];
 if(cfg.rules==='raid')g.flag={x:g.w.points[1].x+1.6,z:g.w.points[1].z+1.6,by:0,s:-1,cd:70};
 return g}
/* what the men shout; the drawing decides the words */
export const yell=(g,m,w,p=1)=>{const k='y'+m.s;if(g.t<(g[k]||0)||R()>p)return;g[k]=g.t+.7;g.ev.push({k:'yell',i:m.id,s:m.s,w})};
/* whoever stopped an enemy learns from it */
function credit(g,s,by,n,x,z,veh){const m=by&&(g.men.find(m=>m.id===by)||g.veh.find(v=>v.id===by));g.ev.push({k:'kill',s,by:by||0,x,z,v:veh||0});if(!m||m.s!==s)return;const a=stripes(m);m.k=(m.k||0)+n;if(m.n&&!veh)yell(g,m,'kill',.16);const b=stripes(m);if(b>a&&m.n)g.ev.push({k:'rank',s,i:m.id,n:m.n,lv:b})}
export const say=(g,s,who,m)=>{if(g.t-(g['said'+s]||-9)<2.6)return;g['said'+s]=g.t;g.ev.push({k:'say',s,who,m})};
export function addSquad(g,s,kind,x,z,n){
 const used=new Set(g.sq.filter(q=>q.s===s).map(q=>q.name)),q={id:g.seq++,s,kind,name:NAT[g.cfg.nat?.[s]||'ua'].call.find(k=>!used.has(k))||'Alfa '+(g.seq%90),sm:{rifle:1,eng:1,at:1,mg:1,inf:1,hvy:1,spec:1}[kind]||0,no:g['n'+s+kind]=(g['n'+s+kind]||0)+1,stance:0,path:[],x,z,ord:'hold',ctc:0,ph:0,b:-1,full:SQ[kind].men.length,th:s?-PI/2:PI/2,rt:0};if(g.coop&&s===0)q.pl=g.buyer|0;
 g.sq.push(q);SQ[kind].men.slice(0,n||9).forEach((r,i)=>addMan(g,q,r,x+(i%3-1)*1.5-(s?-1:1)*(i/3|0)*1.6,z+((i*1.7)%3-1)*1.4,i));if(g.hood&&SQ[kind].men.length===1)q.name=g.men.at(-1).n;assign(g,q);return q}
const freshName=(g,s)=>{const u=new Set(g.men.filter(m=>m.s===s).map(m=>m.n));const L=NAT[g.cfg.nat?.[s]||'ua'].sur;let n=pick(L);for(let i=0;i<12&&u.has(n);i++)n=pick(L);return n};
function addMan(g,q,r,x,z,ps=-1){if(ps<0){const have=new Set(g.men.filter(m=>m.q===q.id&&m.st!=='dead').map(m=>m.p));ps=SQ[q.kind].men.findIndex((k,i)=>k===r&&!have.has(i))}const p=freeNear(g.w,x,z);const m={id:g.seq++,q:q.id,s:q.s,r,n:freshName(g,q.s),x:p.x,z:p.z,y:0,f:q.s?-PI/2:PI/2,hp:r==='bg'?190:r==='bs'?270:r==='sw'?150:reb(g,q.s)?88:100,st:'ok',a:'idle',at:0,cd:R()*1.5,mag:WPN[r].mag,sup:0,wi:0,tx:p.x,tz:p.z,cv:0,ox:0,oz:0,cq:0,b:-1,tg:0,tv:0,think:R()*.6,g:r==='r'&&!g.hood?1:0,rk:r==='at'?reb(g,q.s)?5:4:0,gl:r==='gl'?9:r==='mo'?6:0,p:ps,rcd:0,task:null,seen:0};if(q.s===0&&g.vets?.length){const v=g.vets.shift();m.n=v.n;m.k=v.k;m.v=v.i}g.men.push(m);return m}
export function addVeh(g,s,kind,x,z){if(kind==='ifv'&&reb(g,s))kind='tech';const p=freeNear(g.w,x,z,true),v={id:g.seq++,s,kind,x:p.x,z:p.z,f:s?-PI/2:PI/2,a:s?-PI/2:PI/2,hp:VEH[kind].hp,path:[],v:0,cd:2,mg:0,tg:0,seen:0,ord:0};if(g.coop&&s===0)v.pl=g.buyer|0;g.veh.push(v);return v}
export const menOf=(g,q)=>g.men.filter(m=>m.q===q.id&&m.st==='ok');
export const count=(g,s)=>g.men.filter(m=>m.s===s&&(m.st==='ok'||m.st==='down'||m.st==='under')).length+g.veh.filter(v=>v.s===s&&!CAR(v.kind)).length*3;
export const center=(g,q)=>{const l=menOf(g,q);if(!l.length)return{x:q.x,z:q.z};let x=0,z=0;for(const m of l){x+=m.x;z+=m.z}return{x:x/l.length,z:z/l.length}};
const mut=(g,m)=>{apply(g.w,m);g.log.push(m)};export const mutate=mut,shellHit=0,vname=(g,v)=>NAT[g.cfg.nat?.[v.s]||'ua'].cars[v.kind];
/* ---- orders ---- */
export function command(g,s,c){ // everything a player can do, also what travels online
 if(g.result!==null||!c)return false;const k=c.k;if(k==='keep'||k==='hood')return streetCmd(g,s,c);
 if(k==='go'){let ok=false,first=true;(c.ids||[]).slice(0,24).forEach((id,i,all)=>{const q=g.sq.find(q=>q.id===id&&q.s===s),v=g.veh.find(v=>v.id===id&&v.s===s&&v.kind!=='truck');const a=i*2.4,r=all.length<2?0:Math.min(15,3.6*Math.sqrt(i));const x=clamp(c.x+Math.cos(a)*r,2,W-2),z=clamp(c.z+Math.sin(a)*r,2,H-2);if(q){g.lazy=!first;ok=orderSq(g,q,x,z,c.rush?'rush':'move',i===0||all.length<3)||ok;g.lazy=false;first=false;q.hum=g.t;q.dug=0;q.idle=0;q.fk=0;if(i===0){const m=menOf(g,q)[0];if(m){g['y'+s]=0;yell(g,m,c.rush?'run':'move');if(m.b<0&&!m.task)m.task={k:'pt',t:.7}}}}if(v){v.hum=g.t;if(v.kind==='spg'&&c.foe){const d=hyp(c.x-v.x,c.z-v.z);if(d>=32&&d<=140){v.fx=c.x;v.fz=c.z;v.ft=g.t+70;v.path=[];v.sal=null;v.cd=Math.min(v.cd,1.2);ok=true;return}}ok=orderVeh(g,v,x,z,c.tg)||ok}});return ok}
 if(k==='stop'){for(const id of c.ids||[]){const q=g.sq.find(q=>q.id===id&&q.s===s),v=g.veh.find(v=>v.id===id&&v.s===s);if(q){const p=center(g,q);q.path=[];q.x=p.x;q.z=p.z;q.ord='hold';for(const m of menOf(g,q)){if(m.task?.k==='dig')m.task=null}assign(g,q)}if(v){if(v.kind==='bird'){v.gx=v.x;v.gz=v.z}v.path=[];v.ft=0}}return true}
 if(k==='mode'){for(const id of c.ids||[]){const q=g.sq.find(q=>q.id===id&&q.s===s);if(q){q.stance=clamp(c.v|0,0,2);q.goal=null}}return true}
 if(k==='buy')return !!buy(g,s,c.u);
 if(k==='sup')return support(g,s,c.u,c.x,c.z,c.x2,c.z2);
 if(k==='dig')return plan(g,s,c.ids||[],c.pts||[]);
 if(k==='set')return plan(g,s,c.ids||[],[[c.x,c.z,c.a||0]],c.u);
 return false}
export function orderSq(g,q,x,z,ord='move',exact=true,flat=false){
 // finding a way across a big field costs time, so many orders at once are worked through a few per step
 const l=g.rq||=[];for(let i=l.length;i--;)if(l[i][0]===q.id)l.splice(i,1);if(g.lazy){l.push([q.id,x,z,ord,exact?1:0]);q.goal=null;return true}
 const p=center(g,q);if(!flat){if(q.tun&&g.men.some(m=>m.q===q.id&&m.st==='under')){q.tun.x=x;q.tun.z=z;return true}q.tun=null;if(reb(g,q.s)&&ord!=='hold'&&q.ctc<=0){const u=under(g,q,p,x,z);if(u&&orderSq(g,q,u[0].x,u[0].z,'move',false,true)){q.tun={a:u[0].id,b:u[1].id,x,z,ord:ord==='dig'?'move':ord};q.goal=null;return true}}}let b=exact?bldAt(g.w,x,z):null;if(b&&(['medic'].includes(q.kind)||g.men.some(m=>m.b===b.i&&m.s!==q.s&&m.st==='ok')))b=null;
 let path=route(g.w,p.x,p.z,x,z,false,ord==='rush'?null:g.dng?.[q.s]);if(!path.length)return false;q.goal=null;q.path=path;q.x=b?x:path.at(-1)[0];q.z=b?z:path.at(-1)[1];q.ord=ord;q.b=b?b.i:-1;q.done=false;
 const o=path.length>1?path.at(-2):[p.x,p.z];if(hyp(q.x-o[0],q.z-o[1])>1.5)q.th=Math.atan2(q.x-o[0],q.z-o[1]);
 for(const m of menOf(g,q)){m.wi=0;m.back=0;m.task=['kb','up','daze'].includes(m.task?.k)||m.task?.k==='res'&&ord!=='rush'?m.task:null;leave(g,m)}
 q.build=null;assign(g,q);return true}
function routes(g){for(let n=0;n<2&&g.rq?.length;n++){const [id,x,z,o,e]=g.rq.shift(),q=g.sq.find(q=>q.id===id);if(!q||q.build)continue;const k=q.goal;orderSq(g,q,x,z,o,!!e);q.goal=k}}
export function leave(g,m){if(m.b>=0){const b=g.w.blds[m.b],p=freeNear(g.w,m.x,m.z);m.x=p.x;m.z=p.z;m.y=0;m.b=-1}if(m.nd){m.nd.by=0;m.nd=null}}
export function orderVeh(g,v,x,z,tg){if(v.kind==='bird'){v.path=[[clamp(x,3,W-3),clamp(z,3,H-3)]];if(v.home)v.ret=[x,z];return true}v.ft=0;const p=route(g.w,v.x,v.z,x,z,true);v.path=p;v.tg=tg||0;return p.length>0}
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
export function buy(g,s,k){if(reb(g,s)){if(k==='ifv'||k==='aa')k='tech';if(k==='spg'||k==='bird')return null}else if(k==='tech')return null;if(k==='bird'&&g.veh.filter(v=>v.s===s&&v.kind==='bird').length>1||k==='truck'||k==='sup'&&(!uses(g)||g.veh.filter(v=>v.s===s&&v.kind==='sup').length>2)||!(SQ[k]||VEH[k])||need(g,s,k))return null;const c=price(g,s,k);if(g.cash[s]<c||count(g,s)+(VEH[k]?CAR(k)?0:3:SQ[k].men.length)>capOf(g)+4)return null;g.cash[s]-=c;const h=spawnAt(g,s,!!VEH[k]),d=s?-1:1,z=h.z+(g.seq%5-2)*(h.fwd?1.6:3.5);say(g,s,'HQ',h.fwd?'fwd':'reinf');if(k==='sup'){const v=addVeh(g,s,k,h.x+d*7,z);v.ld=1;return v}if(k==='bird'){const b=g.w.hq[s],v=addVeh(g,s,k,b.x+d*13,b.z+16);v.y=.6;return v}return VEH[k]?addVeh(g,s,k,h.x-(h.fwd?0:d*3),z):addSquad(g,s,k,h.x,z)}
export const supOf=(g,k)=>g.md?.r==='sky'?SKY[k]||null:SUP[k];
export function support(g,s,k,x,z,x2,z2){const c=supOf(g,k);if(!c||!(x>=0&&z>=0&&x<=W&&z<=H)||g.cash[s]<c.price||(g.cd[s][k]||0)>g.t||k==='assault'&&count(g,s)>capOf(g)-2||need(g,s,k))return false;g.cash[s]-=c.price;g.cd[s][k]=g.t+wait(g,s,c.cd);g.used[s]++;
 if(k==='smoke')for(let i=0;i<4;i++)g.strike.push({k:'sm',s,x:x+(R()-.5)*9,z:z+(R()-.5)*9,t:1.2+i*.35});
 if(k==='arty'){g.ev.push({k:'warn',s,x,z,r:11});for(let i=0;i<9;i++){const a=R()*6.28,r=Math.sqrt(R())*10;g.strike.push({k:'sh',s,x:x+Math.cos(a)*r,z:z+Math.sin(a)*r,t:4+i*.62+R()*.4,r:4.6,p:115})}}
 if(k==='air'){let dx=(x2??x+1)-x,dz=(z2??z)-z;const L=hyp(dx,dz);if(L<2){dx=.35;dz=.94}else{dx/=L;dz/=L}g.ev.push({k:'plane',s,x,z,dx,dz});const AA=shield(g,s,x,z);if(AA)g.ev.push({k:'flak',s,x,z});for(let i=0;i<(AA?3:7);i++)g.strike.push({k:'sh',s,x:x+dx*(i-3)*5.2+(R()-.5)*2,z:z+dz*(i-3)*5.2+(R()-.5)*2,t:3.4+i*.17,r:6.2,p:190})}
 if(k==='drone'||k==='drop'||k==='hunt')launch(g,s,x,z,k==='drone'?'fpv':k);
 if(k==='heli'||k==='assault'){const h=g.w.hq[s],p=k==='assault'?freeNear(g.w,x,z):{x,z};g.fly.push({id:g.seq++,s,k,x:h.x-(s?-26:26),z:h.z+(z-h.z)*.3,y:15,tx:p.x,tz:p.z,t:0,hp:100,f:s?-PI/2:PI/2,cd:0,rk:0,st:0})}
 if(k==='grad'){const l=[];g.ev.push({k:'warn',s,x,z,r:15});for(let i=0;i<24;i++){const a=i*2.4+R()*.5,r=Math.sqrt((i+.5)/24)*14,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r,t=3.2+i*.17+R()*.12;l.push([+X.toFixed(1),+Z.toFixed(1),+t.toFixed(2)]);g.strike.push({k:'sh',s,x:X,z:Z,t,r:4.2,p:115})}g.ev.push({k:'storm',s,x,z,l})}
 say(g,s,'HQ',k);return true}
/* digging and building */
export function plan(g,s,ids,pts,kind){
 let l=ids.map(i=>g.sq.find(q=>q.id===i&&q.s===s)).filter(q=>q&&!['medic','sniper'].includes(q.kind));if(!l.length)return false;l.sort((a,b)=>digs(b.kind)-digs(a.kind));const q=l[0],jobs=[];
 if(kind){if(!BLD[kind]||(kind==='tun'||kind==='ied')&&!reb(g,s)||kind==='tun'&&g.site.filter(t=>t.k==='tun'&&t.s===s).length>5)return false;const [x,z,a]=pts[0];if(STR[kind]){if(g.cash[s]<BLD[kind]||has(g,s,kind)+g.sq.filter(q=>q.s===s&&q.build?.some(j=>j.k===kind)).length>=STR[kind].max||!fits(g,s,kind,x,z))return false}else if(g.cash[s]<BLD[kind]||g.w.block[ix(x,z)]||inTrench(g.w,x,z)||kind==='tent'&&g.site.filter(t=>t.k==='tent'&&t.s===s).length>1)return false;g.cash[s]-=BLD[kind];jobs.push({k:kind,x,z,a:STR[kind]?face(s):a,w:STR[kind]?.w||(kind==='tun'?13:kind==='tent'?9:kind==='nest'?6:3)})}
 else{pts=pts.slice(0,14).filter(p=>Number.isFinite(p[0])&&Number.isFinite(p[1]));for(let i=1;i<pts.length;i++){let [a,b]=pts[i-1],[c,d]=pts[i];const L=hyp(c-a,d-b),n=Math.max(1,Math.ceil(L/3));for(let k=0;k<n;k++){const e=[a+(c-a)*k/n,b+(d-b)*k/n,a+(c-a)*(k+1)/n,b+(d-b)*(k+1)/n];if(g.cash[s]<BLD.trench||!canDig(g.w,...e))continue;g.cash[s]-=BLD.trench;jobs.push({k:'trench',e,x:(e[0]+e[2])/2,z:(e[1]+e[3])/2,w:4.2})}}}
 if(!jobs.length)return false;q.build=(q.build||[]).concat(jobs);q.ord='dig';q.path=[];q.goal=null;{const c=center(g,q),j=q.build[0];if(hyp(c.x-j.x,c.z-j.z)>9){q.path=route(g.w,c.x,c.z,j.x,j.z,false,g.dng?.[s]);q.done=false;for(const m of menOf(g,q)){m.wi=0;m.task=null}}}for(const m of menOf(g,q))leave(g,m);say(g,s,q.name,'dig');return true}
function digging(g,q,dt){
 const j=q.build[0],l=menOf(g,q);if(!l.length)return;if(q.path.length){const c=center(g,q);if(hyp(c.x-j.x,c.z-j.z)>7&&!l.every(m=>m.wi>=q.path.length))return;q.path=[]}const rr=STR[j.k]?STRUCT[j.k][0]+.9:1.3;if(!q.bs&&(q.bs=1))yell(g,l[0],'build',.8);let n=0;l.forEach((m,i)=>{if(m.st!=='ok'||m.task&&m.task.k!=='dig')return;const t=j.e?(i+.5)/l.length:.5,x=j.e?j.e[0]+(j.e[2]-j.e[0])*t:j.x+Math.cos(i*2.1)*rr,z=j.e?j.e[1]+(j.e[3]-j.e[1])*t:j.z+Math.sin(i*2.1)*rr;m.task={k:'dig',x,z};if(hyp(m.x-x,m.z-z)<1.1)n+=m.r==='en'?1.5:.8});
 j.w-=n*dt*.55;if(j.w>0)return;q.build.shift();q.bs=0;if(STR[j.k]){if(fits(g,q.s,j.k,j.x,j.z)){raise(g,q.s,j.k,j.x,j.z);g.ev.push({k:'built',s:q.s,w:j.k,x:j.x,z:j.z})}else g.cash[q.s]+=BLD[j.k]}else if(j.k==='trench')mut(g,['t',...j.e.map(v=>Math.round(v*10)/10)]);else if(j.k==='tun'||j.k==='ied'){g.site.push({id:g.seq++,k:j.k,s:q.s,x:Math.round(j.x*10)/10,z:Math.round(j.z*10)/10,a:0,hp:j.k==='tun'?170:1});g.ev.push({k:'dug',s:q.s,w:j.k,x:j.x,z:j.z})}else if(['mine','nest','tent'].includes(j.k)){const r1=v=>Math.round(v*10)/10,c=Math.cos(j.a),e=-Math.sin(j.a);if(j.k==='mine')for(const o of [-2.4,0,2.4])g.site.push({id:g.seq++,k:'mine',s:q.s,x:r1(j.x+c*o),z:r1(j.z+e*o),a:0,hp:1});else{g.site.push({id:g.seq++,k:j.k,s:q.s,x:r1(j.x),z:r1(j.z),a:j.a,hp:j.k==='tent'?160:140,cd:0,mg:0});if(j.k==='nest')mut(g,['p','bags',r1(j.x+Math.sin(j.a)*1.1),r1(j.z+Math.cos(j.a)*1.1),Math.round(j.a*100)/100])}}
 else mut(g,['p',j.k,Math.round(j.x*10)/10,Math.round(j.z*10)/10,Math.round(j.a*100)/100]);
 if(!q.build.length){q.build=null;q.ord='hold';[q.x,q.z]=j.fox&&q.home||[j.x+(STR[j.k]?Math.cos(1)*rr:0),j.z+(STR[j.k]?Math.sin(1)*rr:0)];yell(g,l[0],'ready',.5);for(const m of l)m.task=null;assign(g,q)}}
/* ---- explosions ---- */
export function boom(g,x,z,r,p,s,kind='he',y=0,by=0){
 const w=g.w;g.ev.push({k:'boom',x,z,y,r,kind});
 const b=bldAt(w,x,z)||w.blds.find(b=>!b.down&&x>b.x-r*.45&&x<b.x+b.a+r*.45&&z>b.z-r*.45&&z<b.z+b.b+r*.45);
 if(b)hurtBld(g,b,p*(kind==='ap'?1.1:1.5),x,z,r,y,by);else if(r>1.6&&y<1&&w.wet[ix(x,z)]===1)g.ev.push({k:'splash',x,z,r});else if(r>1.6&&y<1)mut(g,['c',+x.toFixed(1),+z.toFixed(1),+(r*.42).toFixed(2),(R()*4)|0]);
 for(const m of g.men){if(m.st==='dead')continue;const d=hyp(m.x-x,m.z-z);if(d>r*1.9||Math.abs(m.y-y)>4)continue;m.sup=1;if(d>r)continue;let k=p*(1-d/r*.8);if(depth(w,m.x,m.z)<-.5&&!(depth(w,x,z)<-.5))k*=.16;else if(m.a==='prone'||m.a==='crawl')k*=.5;if(m.b>=0)k*=.45;else if(cvr(m,x,z))k*=.5;if(m.st==='down'&&m.b<0){k*=.5;if(k<30)continue}const sh=depth(w,m.x,m.z)<-.5&&!(depth(w,x,z)<-.5),was=m.st;hurt(g,m,k*(m.s===s?.6:1),s,x,z,true,by);
  // whoever is close is thrown; those who live lie there, get up and stagger
  if(m.b<0&&!sh&&d<r*.95&&was!=='dead'&&!m.air&&(m.st!=='ok'||k>9)){const a=d<.3?R()*6.3:Math.atan2(m.x-x,m.z-z),f=(1-d/r)*(1.2+r*.55)+.5,q=freeNear(w,m.x+Math.sin(a)*f,m.z+Math.cos(a)*f);m.ts={x:q.x,z:q.z,t:.5};m.f=a+PI;g.ev.push({k:'toss',i:m.id,h:.5+f*.5});if(m.st==='ok'&&m.task?.k!=='res'){if(m.nd){m.nd.by=0;m.nd=null}m.task={k:'kb',t:.55+R()*.5};pose(m,'blown')}}}
 for(const v of g.veh.slice()){const d=hyp(v.x-x,v.z-z);if(d<r+1.6)hurtVeh(g,v,p*(kind==='ap'?2.6:kind==='drone'?2.5:1.15)*(1-Math.max(0,d-1.6)/r*.75),s,x,z,by,kind)}
 for(const t of g.site.slice()){const d=hyp(t.x-x,t.z-z);if(STR[t.k]){const e=Math.max(0,d-STRUCT[t.k][0]*.95);if(e<r)hurtStr(g,t,p*(kind==='ap'?1.15:kind==='gren'?.5:1.25)*(1-e/r*.7)*(t.s===s?.5:1),s,by);continue}if(d>r+(t.k==='tent'?2:.6))continue;if(t.k==='mine'){if(d<r*.6&&t.s!==-1){t.s=-1;g.strike.push({k:'sh',s:1-s,x:t.x,z:t.z,t:.12,r:3,p:150})}g.site.splice(g.site.indexOf(t),1);continue}t.hp-=p*(1-Math.min(.8,d/(r+2)*.6));if(t.hp<=0){g.site.splice(g.site.indexOf(t),1);g.ev.push({k:'wreckage',x:t.x,z:t.z})}}
 for(const t of w.trees)if(!t.fell&&hyp(t.x-x,t.z-z)<r*.62&&t.k!==3)mut(g,['f',t.i,+Math.atan2(t.x-x||.1,t.z-z).toFixed(2)]);
 for(const q of w.props)if(q.on&&hyp(q.x-x,q.z-z)<r*(q.t==='car'?.85:.5)&&R()<.75){if(q.t==='car'&&p>50){if(!(g.fuse||=[]).some(f=>f.i===q.i))g.fuse.push({i:q.i,t:.15+R()*.8,s,by})}else mut(g,['x',q.i])}
 if(r>2)for(let i=0;i<w.fences.length;i++)if(!w.fgone[i]){const f=w.fences[i];if(hyp(f[0]+(f[2]?0:1.5)-x,f[1]+(f[2]?1.5:0)-z)<r*.6)mut(g,['h',i])}
 if(kind!=='gren')g.shake=1}
/* rounds that miss the man hit the car he hides behind; it smokes, burns, and then everybody had better be gone */
function hurtCar(g,i,n,s,by){const q=g.w.props[i];if(q?.t!=='car'||!q.on||g.fuse?.some(f=>f.i===i))return;const h=g.cars||={},o=h[i]??150;h[i]=o-n;if(o>70&&h[i]<=70)g.ev.push({k:'carsmoke',x:q.x,z:q.z});if(h[i]<=0){delete h[i];(g.fuse||=[]).push({i,t:2.8+R()*1.6,s,by,b:1});g.ev.push({k:'carfire',x:q.x,z:q.z})}}
function fuses(g,dt){if(!g.fuse?.length)return;for(const f of g.fuse.slice()){f.t-=dt;const q=g.w.props[f.i];if(f.b&&f.t<2.4)for(const m of g.men)if(m.st==='ok'&&m.b<0&&!m.task&&hyp(m.x-q.x,m.z-q.z)<4.6&&R()<dt*3.2){const a=Math.atan2(m.x-q.x,m.z-q.z),p=freeNear(g.w,m.x+Math.sin(a)*5,m.z+Math.cos(a)*5);if(m.nd){m.nd.by=0;m.nd=null}m.task={k:'flee',x:p.x,z:p.z,t:1.4};yell(g,m,'gren',.5)}if(f.t<=0){g.fuse.splice(g.fuse.indexOf(f),1);if(!q.on)continue;mut(g,['x',f.i]);boom(g,q.x,q.z,4.3,118,f.s,'veh',0,f.by);if(g.hood)g.heat=Math.min(100,g.heat+9)}}}
function hurtBld(g,b,p,x,z,r,y,by){b.hp-=p;const c=[];for(let i=0;i<b.per*b.f;i++)if(!b.cells[i]){const f=cellFace(b,i%b.per),h=(i/b.per|0)*2.9+1.4;if(hyp(f.x-x,f.z-z,(h-y)*.45)<r*.55+.9&&R()<.85)c.push(i)}if(c.length)mut(g,['b',b.i,c,Math.round(b.hp)]);
 if(b.hp<b.max*.16){mut(g,['k',b.i]);g.ev.push({k:'fall',b:b.i,x:b.x+b.a/2,z:b.z+b.b/2});for(const m of g.men)if(m.b===b.i&&m.st!=='dead'){m.b=-1;m.y=0;const q=freeNear(g.w,m.x,m.z);m.x=q.x;m.z=q.z;hurt(g,m,70+R()*70,1-m.s,m.x,m.z,true,by)}for(const q of g.sq)if(q.b===b.i){q.b=-1;assign(g,q)}}}
export const cvr=(m,x,z)=>{const n=m.hop&&hyp(m.x-m.hop.x,m.z-m.hop.z)<.8?m.hop:hyp(m.x-m.tx,m.z-m.tz)<1.1&&m.cq?m:null;if(!n)return 0;const a=n.ox-m.x,b=n.oz-m.z,c=x-m.x,d=z-m.z;return a*c+b*d>.4*hyp(a,b)*hyp(c,d)?(n===m?m.cq:n.q):0};
export function hurt(g,m,n,s,x,z,blast,by){
 if(m.st==='dead'||m.st==='pow')return;n*=1-.04*stripes(m);if(g.buff){n*=(g.buff[s]?.d||1)/(g.buff[m.s]?.h||1)}if(m.id===g.msn?.pilot&&m.st==='down')return;if(m.id===g.msn?.pilot)n*=[.3,.5,.8][g.level];m.hp-=n;m.sup=Math.min(1,m.sup+.35);if(g['ow'+m.s]?.length<40)g['ow'+m.s].push([m.x,m.z]);const ha=x===undefined?0:Math.atan2(m.x-x,m.z-z);if(m.hp>0){if(m.st==='ok'){m.bl=Math.min(1,(m.bl||0)+.3);g.ev.push({k:'hit',i:m.id,x:m.x,z:m.z,y:m.y,a:ha});if(m.hp<45)yell(g,m,'hit',.5);else yell(g,m,'curse',.3)}return}
 const was=m.st;const fwd=((x-m.x)*Math.sin(m.f)+(z-m.z)*Math.cos(m.f))<0;m.at=0;m.bl=1;m.cr=0;m.fall=fwd?'dieF':'dieB';if(m.nd){m.nd.by=0;m.nd=null}m.task=null;if(m.b>=0)leave(g,m);
 if(was==='ok'){g.lost[m.s]++;if(s!==m.s){g.kills[s]++;if(g.hood&&(s===0&&m.s===1||g.pvp&&s===1&&m.s===0))g.cash[s]+=1;credit(g,s,by,1,m.x,m.z)}g.ev.push({k:'blood',x:m.x,z:m.z,a:ha,y:m.y,b:blast?1:0});g.tick[m.s]=Math.max(0,g.tick[m.s]-.22);
  if(m.hp>-70&&R()<.7){m.st='down';m.hp=0;m.dn=30+R()*12;const q=g.sq.find(q=>q.id===m.q);if(q)say(g,m.s,m.n,'man');yell(g,m,'medic');return}}
 m.st='dead';m.dn=95;m.a=was==='down'?'hurt':m.fall;const o=g.men.find(o=>o.q===m.q&&o!==m&&o.st==='ok'&&hyp(o.x-m.x,o.z-m.z)<9);if(o)yell(g,o,'lost',.45)}
export function hurtVeh(g,v,n,s,x,z,by,kd){if(v.kind==='bird'){if(v.y>4&&kd!=='air')return;v.hp-=n*.8;v.hot=g.t;v.lh=[s,by||0];return}const rear=x===undefined?1:(((x-v.x)*Math.sin(v.f)+(z-v.z)*Math.cos(v.f))<-1.5?1.55:1);n*=VEH[v.kind].arm*rear*1.7;if(kd==='ap'&&rear===1&&v.kind==='tank'&&R()<.3){n*=.12;g.ev.push({k:'rico',x:v.x,z:v.z,a:v.f})}else if((kd==='ap'||kd==='mine')&&n>55&&v.kind!=='truck'&&!(v.trk>0)&&R()<(kd==='mine'?.8:.2)){v.trk=24;g.ev.push({k:'track',s:v.s,x:v.x,z:v.z});say(g,v.s,vname(g,v),'track')}
 v.hp-=n;v.hot=g.t;if(v.hp>0){if(v.hp<VEH[v.kind].hp*.35)say(g,v.s,vname(g,v),'vhit');return}
 if(v.gone)return;v.gone=1;g.veh.splice(g.veh.indexOf(v),1);if(v.kind==='truck'||v.kind==='sup'){(g.tkl||=[0,0])[v.s]++;if(v.ld>.3)g.strike.push({k:'sh',s,x:v.x+1.5,z:v.z+1,t:.5,r:4.6,p:90,y:0});g.lost[v.s]++;g.tick[v.s]=Math.max(0,g.tick[v.s]-1.5);say(g,v.s,'HQ','convoy')}else{g.kills[s]+=2;g.lost[v.s]+=2;g.tick[v.s]=Math.max(0,g.tick[v.s]-3)}if(s!==v.s)credit(g,s,by,3,v.x,v.z,v.kind);mut(g,['w',v.kind,+v.x.toFixed(1),+v.z.toFixed(1),+v.f.toFixed(2),v.s]);g.ev.push({k:'boom',x:v.x,z:v.z,y:1,r:5.5,kind:'veh'});for(const m of g.men)if(m.st==='ok'&&hyp(m.x-v.x,m.z-v.z)<4)hurt(g,m,60,s,v.x,v.z,true,by)}
/* ---- one soldier ---- */
const SPD={walk:1.7,run:4.15,crouchrun:3.3,crawl:.8,drag:1.3,limp:2.0,vault:3.0,surw:1.8};
export const turn=(a,b,k)=>{const d=Math.atan2(Math.sin(b-a),Math.cos(b-a));return a+clamp(d,-k,k)};
export function pose(m,a){if(m.a!==a){m.a=a;m.at=0}}
function moveTo(g,m,x,z,a,dt){const d=hyp(x-m.x,z-m.z);if(d<.12)return true;if(m.vt>0){m.vt-=dt;a='vault'}else if(a!=='walk'&&a!=='surw'&&a!=='crawl'){if(m.hp<42&&m.s===m.s&&a!=='vault')a='limp';if(m.b<0&&vaults(g.w,m.x,m.z,x,z,d)){m.vt=.55;a='vault'}}let v=SPD[a]*dt;const i=ix(m.x,m.z);if(g.w.block[i]===3)v*=.3;pose(m,a);let nx=m.x+(x-m.x)/d*Math.min(v,d),nz=m.z+(z-m.z)/d*Math.min(v,d);
 if(g.w.block[ix(nx,nz)]===1&&g.w.block[i]!==1){if(g.w.block[ix(nx,m.z)]!==1)nz=m.z;else if(g.w.block[ix(m.x,nz)]!==1)nx=m.x;else{m.stuck=(m.stuck||0)+1;if(m.stuck>8){const p=freeNear(g.w,x,z);m.x+=(p.x-m.x)*.2;m.z+=(p.z-m.z)*.2;m.stuck=0}return false}}
 m.x=nx;m.z=nz;m.f=turn(m.f,Math.atan2(x-nx+(x-m.x)*.01,z-nz+(z-m.z)*.01)||m.f,dt*9);return d<=v}
const vaults=(w,ax,az,bx,bz,d)=>{const k=Math.min(1,1.15/d),x=ax+(bx-ax)*k,z=az+(bz-az)*k,c=ix(x,z);return w.block[c]===2&&w.block[ix(ax,az)]!==2||w.low?.[c]&&!w.low[ix(ax,az)]};
function eye(m){return m.y+(m.a==='prone'?.35:m.a==='aim'?1.5:1)}
function seek(g,m,q){ // choose a target
 const w=g.w,R0=m.r==='sn'?80:m.r==='mg'?62:SQ[q.kind].range,l=[];const mt=depth(w,m.x,m.z)<-.5;
 for(const e of g.men)if(e.s!==m.s&&(e.st==='ok')){const d=hyp(e.x-m.x,e.z-m.z);if(g.hood&&(m.s===2?g.t-(e.lt??-99)>(g.pd?.lv>2?16:8)&&d>7:e.s===2&&g.t-(g.cf??-99)>7))continue;if(d<R0&&(e.seen>0||d<34)){const et=depth(w,e.x,e.z)<-.5;if(et&&!mt&&d>40&&e.a!=='aim')continue;l.push([d-(e.id===m.tg?6:0)+(e.r==='mg'?-4:0),e])}}
 l.sort((a,b)=>a[0]-b[0]);for(let i=0;i<Math.min(6,l.length);i++){const e=l[i][1];if(sight(w,m.x,m.z,eye(m)+.4,e.x,e.z,e.y+1,g.smoke))return e}return null}
function shootVeh(g,m,q){let best=null,bd=62;for(const v of g.veh)if(v.s!==m.s&&v.seen>0&&v.kind!=='bird'){const d=hyp(v.x-m.x,v.z-m.z);if(d<bd&&d>6&&sight(g.w,m.x,m.z,eye(m)+.5,v.x,v.z,1.6,g.smoke)){bd=d;best=v}}return best}
/* the nearest thing that stops bullets from (X,Z); hurt men want it further back */
function coverNear(g,m,X,Z,r,back){const w=g.w,dE=hyp(X-m.x,Z-m.z);let best=null,bs=-1e9;near(w,m.x,m.z,r,(n,d)=>{if(n.by&&n.by!==m.id||n.q<.4)return;const dx=X-n.x,dz=Z-n.z,D=hyp(dx,dz)||1,f=n.tag==='tr'?1:((n.ox-n.x)*dx+(n.oz-n.z)*dz)/(D*(hyp(n.ox-n.x,n.oz-n.z)||1));if(f<.35||D<6)return;const k=n.q*f*2-d*.16+(back?(D-dE)*.14:-Math.max(0,dE-D)*.2);if(k>bs&&walkable(w,m.x,m.z,n.x,n.z)&&!g.men.some(o=>o!==m&&o.st==='ok'&&o.s===m.s&&hyp(o.tx-n.x,o.tz-n.z)<1)){bs=k;best=n}});return best}
function claim(m,n){if(m.nd&&m.nd!==n)m.nd.by=0;n.by=m.id;m.nd=n;m.tx=n.x;m.tz=n.z;m.ox=n.ox;m.oz=n.oz;m.cq=n.q;m.hop=null}
/* under fire and in the open: get behind something, or back from it when bleeding */
function duck(g,m,q,e,tr){if(m.b>=0||tr||m.task||m.wi<q.path.length||q.ord==='dig'||q.build||g.t<(m.ct||0)||m.id===g.msn?.pilot||m.r==='sn'&&q.kind==='sniper')return false;const hurtB=m.hp<45&&q.ctc>0;if(m.sup<.38&&!hurtB)return false;const f=e||(q.lf&&g.t-q.lf.t<6?q.lf:null);if(!f)return false;
 if(hyp(m.x-m.tx,m.z-m.tz)<1.1&&m.cq&&cvr(m,f.x,f.z)>.3&&!hurtB)return false;m.ct=g.t+3.5+R()*1.5;
 const n=coverNear(g,m,f.x,f.z,hurtB?14:9,hurtB);if(n){claim(m,n);if(m.sup>.7)yell(g,m,'pinned',.15);return true}
 if(hurtB&&m.sup>.5&&!m.back){const a=Math.atan2(m.x-f.x,m.z-f.z),p=freeNear(g.w,m.x+Math.sin(a)*8,m.z+Math.cos(a)*8);if(walkable(g.w,m.x,m.z,p.x,p.z)){if(m.nd){m.nd.by=0;m.nd=null}m.tx=p.x;m.tz=p.z;m.cq=0;m.back=1;return true}}return false}
function soldier(g,m,q,dt){
 if(m.air>0){m.air-=dt;pose(m,'rope');return}
 m.at+=dt;const lv=stripes(m);m.sup=Math.max(0,m.sup-dt*(.22+.03*lv));m.cd-=dt;m.rcd-=dt;m.think-=dt;if(m.gr>0)m.gr-=dt;
 const w=g.w,ph=(q.ph+(m.id&1))&1,tr=depth(w,m.x,m.z)<-.5;if(m.b<0)m.y=0;
 // a grenade next to him: get away or go flat
 if(!m.task||m.task.k!=='flee'){for(const n of g.gren)if(n.t<1.7&&hyp(n.x-m.x,n.z-m.z)<4.6&&m.b<0){if(hyp(n.x-m.x,n.z-m.z)<1.9&&n.t>.55&&!n.back&&R()<.17){g.gren.splice(g.gren.indexOf(n),1);g.ev.push({k:'ungren',id:n.id});m.task={k:'thr',x:n.x0,z:n.z0,back:1};pose(m,'throw');m.at=.18;m.f=Math.atan2(n.x0-m.x,n.z0-m.z);g['y'+m.s]=0;yell(g,m,'back');break}yell(g,m,'gren');if(R()<.55){const a=Math.atan2(m.x-n.x,m.z-n.z),p=freeNear(w,m.x+Math.sin(a)*4.5,m.z+Math.cos(a)*4.5);m.task={k:'flee',x:p.x,z:p.z,t:1.8}}else{m.task={k:'flat',t:n.t+.8,dive:1}}break}}
 if(m.task){const t=m.task;
  if(t.k==='tc'){t.t-=dt;const n=t.n,d=hyp(n.x-m.x,n.z-m.z);if(d<.5||t.t<0){m.task=null;if(d<.9){m.hop=n;m.ht=g.t+4}return}if(moveTo(g,m,n.x,n.z,d<3.5||m.sup>.93?'crawl':'crouchrun',dt)){m.hop=n;m.ht=g.t+4;m.task=null}return}
  if(t.k==='flee'){t.t-=dt;if(moveTo(g,m,t.x,t.z,'run',dt)||t.t<0)m.task=null;return}
  if(t.k==='kb'){t.t-=dt;if(m.ts)return;pose(m,'dieB');if(m.at<.9)m.at=.9;if(t.t<0){m.task={k:'up',t:1.05};pose(m,'getup')}return}
  if(t.k==='up'){t.t-=dt;pose(m,'getup');if(t.t<0)m.task=R()<.65?{k:'daze',t:1.1+R()*1.7,a:R()*6.3}:null;return}
  if(t.k==='daze'){t.t-=dt;pose(m,'daze');t.a+=(R()-.5)*3*dt;const nx=m.x+Math.sin(t.a)*.55*dt,nz=m.z+Math.cos(t.a)*.55*dt;if(!w.block[ix(nx,nz)]){m.x=nx;m.z=nz}m.f=turn(m.f,t.a,dt*2);if(t.t<0||m.sup<.1)m.task=null;return}
  if(t.k==='pt'){t.t-=dt;pose(m,'point');const p=q.path[0];if(p)m.f=turn(m.f,Math.atan2(p[0]-m.x,p[1]-m.z),dt*12);if(t.t<0||q.ctc>0)m.task=null;return}
  if(t.k==='chr'){t.t-=dt;pose(m,'cheer');if(t.t<0||q.ctc>0)m.task=null;return}
  if(t.k==='bash'){t.t-=dt;pose(m,'bash');const o=g.men.find(o=>o.id===t.id);if(o)m.f=turn(m.f,Math.atan2(o.x-m.x,o.z-m.z),dt*12);if(!t.d&&m.at>.32){t.d=1;if(o&&o.st==='ok'&&hyp(o.x-m.x,o.z-m.z)<2.4&&R()<.7)hurt(g,o,95,m.s,m.x,m.z,false,m.id)}if(t.t<0)m.task=null;return}
  if(t.k==='patch'){const o=g.men.find(o=>o.id===t.id);t.w=(t.w||0)+dt;if(!o||o.st!=='ok'||o.hp>88||t.w>14||m.sup>.65){m.task=null;return}if(hyp(o.x-m.x,o.z-m.z)>1.3)moveTo(g,m,o.x,o.z,q.ctc>0?'crouchrun':'run',dt);else{pose(m,'treat');m.f=turn(m.f,Math.atan2(o.x-m.x,o.z-m.z),dt*7);t.t=(t.t||0)+dt;if(t.t>2.6){o.hp=92;o.bl=.25;yell(g,o,'thanks',.6);m.task=null}}return}
  if(t.k==='chg'){const o=g.site.find(o=>o.id===t.id);t.w=(t.w||0)+dt;if(!o||t.w>16){m.task=null;return}const R0=STRUCT[o.k][0]+1.1,d=hyp(o.x-m.x,o.z-m.z);if(d>R0+.6){const k=t.p?.[t.i];if(k){if(hyp(k[0]-m.x,k[1]-m.z)<1)t.i++;else moveTo(g,m,k[0],k[1],'run',dt)}else moveTo(g,m,o.x,o.z,'crouchrun',dt)}else{pose(m,'dig');m.f=turn(m.f,Math.atan2(o.x-m.x,o.z-m.z),dt*7);t.t=(t.t||0)+dt;if(t.t>2.4){const a=Math.atan2(o.x-m.x,o.z-m.z);g.strike.push({k:'sh',s:m.s,x:m.x+Math.sin(a)*1.2,z:m.z+Math.cos(a)*1.2,t:2.6,r:4,p:300,by:m.id});const p=freeNear(w,m.x-Math.sin(a)*9,m.z-Math.cos(a)*9);m.task={k:'flee',x:p.x,z:p.z,t:3.4};yell(g,m,'gren')}}return}
  if(t.k==='pow'){const o=g.men.find(o=>o.id===t.id&&o.st==='pow');if(!o){m.task=null;return}if(hyp(o.x-m.x,o.z-m.z)>2.6)moveTo(g,m,o.x,o.z,'run',dt);else{o.go=m.s;pose(m,'aim');m.f=turn(m.f,Math.atan2(o.x-m.x,o.z-m.z),dt*7);t.t=(t.t||0)+dt;if(t.t>1.6){yell(g,m,'walk');m.task=null}}return}
  if(t.k==='flat'){t.t-=dt;pose(m,'prone');if(t.t<0)m.task=null;return}
  if(t.k==='thr'){pose(m,'throw');if(m.at>.55&&!t.d){t.d=1;const e=hyp(t.x-m.x,t.z-m.z);g.gren.push({id:g.seq++,s:m.s,by:m.id,back:t.back||0,x:t.x+(R()-.5)*(1+e*.09),z:t.z+(R()-.5)*(1+e*.09),t:t.back?1.35:2.3,x0:m.x,z0:m.z,h:m.y});g.ev.push({k:'gren',id:g.gren.at(-1).id,l:t.back?1.35:2.3,x:m.x,z:m.z,y:m.y+1.4,tx:g.gren.at(-1).x,tz:g.gren.at(-1).z})}if(m.at>.85)m.task=null;return}
  if(t.k==='pil'){piloting(g,m,dt);return}
  if(t.k==='rel'){t.t-=dt;pose(m,'reload');if(t.t<0){m.mag=t.dry?Math.ceil(WPN[m.r].mag*.4):WPN[m.r].mag;m.task=null}return}
  if(t.k==='dig'){if(hyp(t.x-m.x,t.z-m.z)>.5)moveTo(g,m,t.x,t.z,'run',dt);else pose(m,'dig');if(!q.build)m.task=null;return}
  if(t.k==='res'){rescue(g,m,q,t,dt);return}}
 if(m.mag<=0){const dry=spend(g,q);m.task={k:'rel',t:(m.r==='mg'?3.2:2.1)*(1-.08*lv)*(dry?3.6:1),dry:dry?1:0};yell(g,m,'reload',.35);return}
 // thinking, twice a second: who to shoot, what to throw, who to save
 if(m.think<=0){m.think=(.45+R()*.25)*(1-.1*lv);const e=seek(g,m,q);m.tg=e?e.id:0;if(e){if(q.ctc<=0)yell(g,m,'contact',.8);q.ctc=3;e.spot=1}
  if(e&&m.b<0&&e.b<0&&hyp(e.x-m.x,e.z-m.z)<2.1){m.task={k:'bash',id:e.id,t:.75};pose(m,'bash');return}
  if(duck(g,m,q,e,tr))return;
  // in cover and the rounds keep coming: keep the head down a moment
  if(e&&m.sup>.78&&m.b<0&&(tr||m.cq&&hyp(m.x-m.tx,m.z-m.tz)<1.1)&&!(m.dk>g.t)&&R()<.45-.06*lv)m.dk=g.t+.9+R()*1.3;
  // alone, pinned and surrounded: some give up
  if(e&&m.sup>.72&&m.b<0&&m.s<2&&e.s<2&&(!g.msn||m.s===1)&&q.kind!=='sniper'&&q.id!==g.flag?.q){const a=menOf(g,q).length,d=hyp(e.x-m.x,e.z-m.z);if(a<2&&q.full>2&&d<24&&R()<.16&&!g.men.some(o=>o!==m&&o.s===m.s&&o.st==='ok'&&hyp(o.x-m.x,o.z-m.z)<15)){surrender(g,m,e);return}}
  if(!e&&m.b<0&&q.ctc<=0){const o=g.men.find(o=>o.st==='pow'&&o.s!==m.s&&o.go===undefined&&hyp(o.x-m.x,o.z-m.z)<30&&!o.gu);if(o){o.gu=1;m.task={k:'pow',id:o.id};return}}
  if(m.r==='md'&&!e&&(q.ctc<=0||m.sup<.45)&&m.b<0&&q.ord!=='rush'&&m.id!==g.msn?.pilot){let b=null,bd=26;for(const o of g.men)if(o.s===m.s&&o!==m&&o.st==='ok'&&o.hp<64&&o.b<0&&(q.ctc<=0||o.hp<50&&(depth(w,o.x,o.z)<-.5||o.cq&&hyp(o.x-o.tx,o.z-o.tz)<1.1))){const d=hyp(o.x-m.x,o.z-m.z);if(d<bd){bd=d;b=o}}if(b&&!g.men.some(k=>k.task?.k==='patch'&&k.task.id===b.id)){m.task={k:'patch',id:b.id};return}}
  if(!e&&q.ctc<=0&&m.b<0&&!q.path.length)yell(g,m,'chat',.006);
  m.tv=0;if(m.r==='at'&&m.rk>0){const v=shootVeh(g,m,q);if(v){m.tv=v.id;yell(g,m,'tank',.3)}else if(e&&e.b>=0&&m.rcd<0&&R()<.3)m.tb=e.b}
  if(e&&m.r==='mo'&&m.gl>0&&m.sup<.8&&(m.gcd||0)<g.t&&e.s!==2){const d=hyp(e.x-m.x,e.z-m.z);if(d<25&&d>5.5&&m.b<0&&!g.men.some(o=>o.s===m.s&&o.st==='ok'&&hyp(o.x-e.x,o.z-e.z)<4)){m.gl--;m.gcd=g.t+13;const t=.5+d*.035,x=e.x+(R()-.5)*(1+d*.07),z=e.z+(R()-.5)*(1+d*.07);m.f=Math.atan2(e.x-m.x,e.z-m.z);m.task={k:'rel',t:.7};pose(m,'throw');m.at=.2;m.lt=g.t;g.gren.push({id:g.seq++,s:m.s,by:m.id,back:1,x,z,t,x0:m.x,z0:m.z,h:m.y,mo:1});g.ev.push({k:'gren',id:g.gren.at(-1).id,l:t,x:m.x,z:m.z,y:m.y+1.6,tx:x,tz:z,mo:1});yell(g,m,'frag',.7);return}}
  if(e&&m.r==='gl'&&m.gl>0&&m.sup<.8&&(m.gcd||0)<g.t){const d=hyp(e.x-m.x,e.z-m.z);if(d<48&&d>11&&(m.b<0||m.y>1)&&!g.men.some(o=>o.s===m.s&&o.st==='ok'&&hyp(o.x-e.x,o.z-e.z)<5)){m.gl--;m.gcd=g.t+6.5+R()*3;const t=.35+d*.021,x=e.x+(R()-.5)*(1+d*.05),z=e.z+(R()-.5)*(1+d*.05);m.f=Math.atan2(e.x-m.x,e.z-m.z);pose(m,'kaim');m.at=0;m.cd=1.1;g.gren.push({id:g.seq++,s:m.s,by:m.id,back:1,x,z,t,x0:m.x,z0:m.z,h:m.y,gl:1});g.ev.push({k:'gren',id:g.gren.at(-1).id,l:t,x:m.x,z:m.z,y:m.y+1.3,tx:x,tz:z,gl:1});return}}
  if(e&&m.g>0&&m.sup<.6&&(m.gcd||0)<g.t){const d=hyp(e.x-m.x,e.z-m.z);if(d<21&&d>5&&(e.cq||depth(w,e.x,e.z)<-.5||e.b>=0)&&R()<.26){m.g--;m.gcd=g.t+9;m.task={k:'thr',x:e.x,z:e.z};yell(g,m,'frag',.6);m.at=0;pose(m,'throw');m.f=Math.atan2(e.x-m.x,e.z-m.z);return}}
  if(q.ord!=='rush'&&m.sup<(m.r==='md'?.85:.75)&&q.ord!=='dig'&&m.id!==g.msn?.pilot){const md=m.r==='md';let best=null,bd=md?52:16,th=null;for(const o of g.men)if(o.s===m.s&&o.st==='down'&&!o.by){const d=hyp(o.x-m.x,o.z-m.z);if(d<bd&&(md||o.q===m.q||d<10)){let hot=0,f=null,fd=60;for(const k of g.men)if(k.s!==m.s&&k.st==='ok'&&k.seen>0){const e2=hyp(k.x-o.x,k.z-o.z);if(e2<12)hot++;if(e2<fd){fd=e2;f=k}}if(hot>(md?1:0)&&o.dn>10)continue;bd=d;best=o;th=f}}if(best&&(md||R()<.55)){best.by=m.id;yell(g,m,'coming',.9);if(q.ctc>0||th){const o=menOf(g,q).find(o=>o!==m&&!o.task);if(o)setYell(g,o,'cover');if(th){const sp={x:th.x,z:th.z,t:g.t+9};q.sp=sp;const oq=g.sq.find(k=>k.id===best.q);if(oq&&oq!==q)oq.sp=sp}if((md&&g.cash[m.s]>=4||q.sm>0&&th&&hyp(th.x-best.x,th.z-best.z)<40)&&!(g['sm'+m.s]>g.t)){g['sm'+m.s]=g.t+16;if(md&&g.cash[m.s]>=4)g.cash[m.s]-=4;else q.sm--;yell(g,m,'smoke',.5);const th=threat(g,q,best);g.strike.push({k:'sm',s:m.s,x:best.x+Math.sin(th)*3.5,z:best.z+Math.cos(th)*3.5,t:.8,r:3.6,l:9})}}m.task={k:'res',id:best.id,p:route(w,m.x,m.z,best.x,best.z),i:0};if(m.b>=0)leave(g,m);return}}}
 const e=m.tg&&g.men.find(o=>o.id===m.tg&&o.st==='ok'),contact=q.ctc>0;
 // inside a building
 if(m.b>=0){const p=m.post;if(p){m.x=p.x;m.z=p.z;m.y=p.y}if(e)fire(g,m,e,q,dt);else{pose(m,'kneel');m.f=turn(m.f,p?p.a:q.th,dt*5);veh2(g,m)}return}
 // moving
 const last=m.wi>=q.path.length;let tx=m.tx,tz=m.tz;
 if(!last){const p=q.path[m.wi],e0=(m.id%5-2)*.9,f0=(m.id%3-1)*.9;const s=freeNear(w,p[0]+(tr||inTrench(w,p[0],p[1])?0:e0),p[1]+(tr||inTrench(w,p[0],p[1])?0:f0));tx=s.x;tz=s.z;if(!walkable(w,m.x,m.z,tx,tz)){tx=p[0];tz=p[1]}if(m.wi===q.path.length-1&&hyp(m.tx-m.x,m.tz-m.z)<16&&walkable(w,m.x,m.z,m.tx,m.tz))m.wi++;else if(hyp(tx-m.x,tz-m.z)<1.3)m.wi++}
 const far=hyp(tx-m.x,tz-m.z)>.3;
 if(far){
  if(m.sup>.82&&q.ord!=='rush'&&!tr){yell(g,m,'pinned',.04);if(last&&m.cq&&hyp(tx-m.x,tz-m.z)<5){moveTo(g,m,tx,tz,'crawl',dt);return}
   // pinned in the open: not lying there until he is hit, but crawling or dashing to the nearest thing that stops bullets
   const f=e||(q.lf&&g.t-q.lf.t<6?q.lf:null);if(f&&g.t>(m.ct||0)&&!(m.hop&&hyp(m.hop.x-m.x,m.hop.z-m.z)<.9)){m.ct=g.t+2.5;const n=coverNear(g,m,f.x,f.z,7,false);if(n){m.task={k:'tc',n:{x:n.x,z:n.z,ox:n.ox,oz:n.oz,q:n.q},t:9};return}}
   pose(m,'prone');if(e)fire(g,m,e,q,dt,'prone');return}
  // half the squad fires while the other half moves
  if(contact&&q.ord!=='rush'&&e&&ph&&hyp(m.tx-m.x,m.tz-m.z)>3){if(!tr&&!(m.ht>g.t)){m.ht=g.t+4.6;m.hop=null;let b=null,bs=0;const dx=e.x-m.x,dz=e.z-m.z,D=hyp(dx,dz)||1;near(w,m.x,m.z,5,(n,d)=>{if(n.by||n.q<.4)return;const f=((n.ox-n.x)*dx+(n.oz-n.z)*dz)/(D*(hyp(n.ox-n.x,n.oz-n.z)||1)),k=n.q*f*2-d*.16;if(f>.35&&k>bs&&walkable(w,m.x,m.z,n.x,n.z)){bs=k;b=n}});if(b)m.hop={x:b.x,z:b.z,ox:b.ox,oz:b.oz,q:b.q}}
   if(m.hop&&hyp(m.hop.x-m.x,m.hop.z-m.z)>.4){moveTo(g,m,m.hop.x,m.hop.z,'crouchrun',dt);return}fire(g,m,e,q,dt,tr?'aim':'kaim');return}
  if(!contact)m.hop=null;const calm=!contact&&q.ord!=='rush'&&g.t-(q.lc||-99)>12&&hyp(q.x-m.x,q.z-m.z)<7;
  moveTo(g,m,tx,tz,calm?(m.hp<42?'limp':'walk'):contact||m.sup>.25?'crouchrun':'run',dt);return}
 if(m.post&&q.b>=0&&!w.blds[q.b].down){m.b=q.b;m.nd=null;m.x=m.post.x;m.z=m.post.z;m.y=m.post.y;m.pk=m.post.x.toFixed(1)+m.post.z.toFixed(1)+m.post.y;return}
 // in position
 if(m.tb>=0&&m.rcd<0&&m.rk>0){const b=w.blds[m.tb];m.tb=-1;if(!b.down&&hyp(b.x+b.a/2-m.x,b.z+b.b/2-m.z)<60){rocket(g,m,b.x+b.a/2,b.z+b.b/2,2.5);return}}
 if(veh2(g,m))return;if(!e&&siege(g,m,q,dt))return;
 {const sp=q.sp&&q.sp.t>g.t?q.sp:null;if(!e&&sp&&m.mag>3&&q.b<0&&!['sn','md','at','en'].includes(m.r)&&hyp(sp.x-m.x,sp.z-m.z)<62){const a=Math.atan2(sp.x-m.x,sp.z-m.z);m.f=turn(m.f,a,dt*7);pose(m,tr?'aim':m.cq?'kaim':'prone');if(m.cd<=0){const mg=m.r==='mg'||m.r==='bg';m.cd=(mg?.7:1.25)+R()*.5;m.mag--;m.at=.07;const X=sp.x+(R()-.5)*4,Z=sp.z+(R()-.5)*4;g.ev.push({k:'shot',i:m.id,x:m.x,z:m.z,y:eye(m),tx:X,tz:Z,ty:.4+R()*.8,w:m.r,f:m.f,n:WPN[m.r].burst});for(const o of g.men)if(o.s!==m.s&&o.st==='ok'&&hyp(o.x-X,o.z-Z)<4)o.sup=Math.min(1,o.sup+(mg?.12:.07))}return}}
 if(!e&&m.r==='mg'&&q.lf&&g.t-q.lf.t<5.5&&m.mag>6&&q.b<0&&hyp(q.lf.x-m.x,q.lf.z-m.z)<58){const a=Math.atan2(q.lf.x-m.x,q.lf.z-m.z);m.f=turn(m.f,a,dt*7);pose(m,tr?'aim':'prone');if(m.cd<=0){m.cd=.7+R()*.3;m.mag--;const X=q.lf.x+(R()-.5)*3,Z=q.lf.z+(R()-.5)*3;g.ev.push({k:'shot',i:m.id,x:m.x,z:m.z,y:eye(m),tx:X,tz:Z,ty:.4,w:'mg',f:m.f,n:4});for(const o of g.men)if(o.s!==m.s&&o.st==='ok'&&hyp(o.x-X,o.z-Z)<4)o.sup=Math.min(1,o.sup+.12)}return}
 if(e&&m.dk>g.t){pose(m,tr||m.cq>.6?'kneel':'prone');m.f=turn(m.f,Math.atan2(e.x-m.x,e.z-m.z),dt*4);return}
 if(e)fire(g,m,e,q,dt,tr?'aim':m.sup>.7||(!m.cq&&m.sup>.2)||m.r==='sn'?'prone':'kaim');
 else{const alert=contact||m.sup>.15||g.t-(q.lc||-99)<14;pose(m,m.sup>.7&&!tr?'prone':alert||tr||m.cq||m.r==='sn'?(tr?'idle':m.r==='sn'?'prone':'kneel'):'idle');m.f=turn(m.f,q.th+((m.id*37)%7-3)*.16,dt*3);if(m.mag<WPN[m.r].mag*.5&&!contact)m.task={k:'rel',t:2.1}}}
/* nobody left to shoot at but their buildings are in reach */
function siege(g,m,q,dt){if(!g.site.length||q.ord==='rush'&&q.path.length)return false;let t=null,bd=46;for(const o of g.site)if(o.s===1-m.s&&STR[o.k]){const d=hyp(o.x-m.x,o.z-m.z);if(d<bd){bd=d;t=o}}if(!t)return false;const [hx]=STRUCT[t.k];
 if(m.r==='en'&&bd<30&&q.ctc<=0){m.task={k:'chg',id:t.id,p:route(g.w,m.x,m.z,t.x,t.z),i:0};return true}
 if(m.r==='at'&&m.rk>0&&m.rcd<0){rocket(g,m,t.x,t.z,1.6);return true}if(bd>38)return false;
 const a=Math.atan2(t.x-m.x,t.z-m.z);m.f=turn(m.f,a,dt*7);if(m.a!=='kaim')pose(m,'kaim');if(m.at>.25)m.at=0;if(m.cd>0)return true;m.cd=WPN[m.r].cd*(1+R()*.6);m.mag--;const X=t.x-Math.sin(a)*hx+(R()-.5)*3,Z=t.z-Math.cos(a)*hx+(R()-.5)*3;g.ev.push({k:'shot',i:m.id,x:m.x,z:m.z,y:eye(m),tx:X,tz:Z,ty:.6+R()*1.6,w:m.r,f:m.f,n:WPN[m.r].burst});if(m.g>0&&bd<hx+17&&R()<.1){m.g--;m.task={k:'thr',x:X,z:Z};pose(m,'throw');m.at=0}hurtStr(g,t,m.r==='mg'?3:1.6,m.s,m.id);return true}
/* a gun behind concrete */
export function aimAt(g,t,rg,cd){let T=null,b=rg;for(const e of g.men)if(e.s!==t.s&&e.st==='ok'&&e.seen>0){const d=hyp(e.x-t.x,e.z-t.z);if(d<b&&sight(g.w,t.x+(e.x-t.x)/d*3.4,t.z+(e.z-t.z)/d*3.4,1.7,e.x,e.z,e.y+1,g.smoke)){b=d;T=e}}if(!T){t.cd=.5;return}t.cd=cd;t.f=Math.atan2(T.x-t.x,T.z-t.z);const hit=R()<Math.max(.05,.29-b*.0033)*(depth(g.w,T.x,T.z)<-.5?.25:T.b>=0?.3:1-cvr(T,t.x,t.z))*(T.a==='prone'?.6:1),o=STRUCT[t.k][0]+.2;g.ev.push({k:'shot',x:t.x+Math.sin(t.f)*o,z:t.z+Math.cos(t.f)*o,y:1.2,tx:T.x+(hit?0:(R()-.5)*2.6),tz:T.z+(hit?0:(R()-.5)*2.6),ty:T.y+(hit?1:.1),w:'mg',f:t.f,n:4});for(const o of g.men)if(o.s===T.s&&o.st==='ok'&&hyp(o.x-T.x,o.z-T.z)<4)o.sup=Math.min(1,o.sup+.12);if(hit)hurt(g,T,38+R()*16,t.s,t.x,t.z,false,0)}
/* fired from a car window */
export const hitBy=(g,v,T,p,dmg)=>{const a=Math.atan2(T.x-v.x,T.z-v.z),hit=R()<p*(cvr(T,v.x,v.z)?.45:1);g.ev.push({k:'shot',x:v.x+Math.sin(a)*1.1,z:v.z+Math.cos(a)*1.1,y:1.2,tx:T.x+(hit?0:(R()-.5)*3),tz:T.z+(hit?0:(R()-.5)*3),ty:hit?1:.2,w:'r',f:a,n:3});T.sup=Math.min(1,T.sup+.2);if(g.hood&&v.s!==2){g.heat=Math.min(100,g.heat+.7);g.noise={x:v.x,z:v.z,t:g.t}}if(hit)hurt(g,T,dmg*(.75+R()*.6),v.s,v.x,v.z,false,v.id)},bangAt=(...a)=>boom(...a);
export const call=(g,m,w)=>{if(!m)return;g['y'+m.s]=0;yell(g,m,w)};
function veh2(g,m){if(m.tv&&m.rcd<0&&m.rk>0){const v=g.veh.find(v=>v.id===m.tv);if(v){rocket(g,m,v.x,v.z,1.2,v);return true}}return false}
function rocket(g,m,x,z,ty,v){m.rk--;m.rcd=6.5;m.f=Math.atan2(x-m.x,z-m.z);pose(m,'kaim');m.at=0;const d=hyp(x-m.x,z-m.z),miss=R()<(v?.16+d*.004+(v.v>2?.14:0):.05);if(miss){x+=(R()-.5)*7;z+=(R()-.5)*7}g.ev.push({k:'rocket',i:m.id,x:m.x,z:m.z,y:eye(m),tx:x,tz:z,ty,d:d/70});g.strike.push({k:'sh',s:m.s,x,z,t:d/70,r:2.6,p:v?165:125,ap:1,y:v?1:ty,by:m.id});yell(g,m,'rocket',.8)}
function fire(g,m,e,q,dt,ps){
 const w=g.w;if(!ps)ps=depth(w,m.x,m.z)<-.5?'aim':m.b>=0&&m.y>.5?'kaim':'kaim';const a=Math.atan2(e.x-m.x,e.z-m.z);m.f=turn(m.f,a,dt*7);
 if(m.a!==ps)pose(m,ps);if(m.at>.25)m.at=0;if(m.cd>0)return;if(Math.abs(Math.atan2(Math.sin(a-m.f),Math.cos(a-m.f)))>.3)return;
 const W0=WPN[m.r],d=hyp(e.x-m.x,e.z-m.z);const lv=stripes(m);m.cd=W0.cd*(.8+R()*.5)*(1+m.sup*.9)*(1-.05*lv);m.mag--;m.at=.07;m.fl=1;if(g.hood){m.lt=g.t;if(m.s===2)g.cf=g.t;else{g.heat=Math.min(100,g.heat+(LOUD[m.r]||.42)*(e.s===2?1.6:1)*[.8,1,1.2][g.level]);if(!(g.fx>g.t))g.noise={x:m.x,z:m.z,t:g.t}}}
 let p=(m.r==='sn'?.62-d*.0035:m.r==='mg'||m.r==='bg'?.27-d*.0036:m.r==='sg'?.78-d*.036:m.r==='ak'||m.r==='sw'||m.r==='bs'?.37-d*.005:m.r==='cp'||m.r==='mo'?.33-d*.0076:.36-d*.0058);p=Math.max(.035,p)*(1-m.sup*.55)*(1+.07*lv);
 const mt=depth(w,m.x,m.z)<-.5,et=depth(w,e.x,e.z)<-.5;let c=1;
 if(e.b>=0)c=.3;else if(et&&!(mt&&d<14))c=.24;else if(cvr(e,m.x,m.z))c=1-cvr(e,m.x,m.z);else if(e.nd?.tag==='tr')c=1;
 if(e.dk>g.t)c*=.4;if(e.a==='prone'||e.a==='crawl')c*=.55;else if(e.a==='run'||e.a==='crouchrun')c*=.72;if(g.human[m.s]===0)p*=(g.hood?[.48,.66,.88]:[.62,.85,1.1])[g.level];
 const hit=R()<p*c;const mx=hit?0:(R()-.5)*2.4,mz=hit?0:(R()-.5)*2.4;g.ev.push({k:'shot',i:m.id,x:m.x,z:m.z,y:eye(m),tx:e.x+mx,tz:e.z+mz,ty:hit?e.y+1:(et?.05:.2)+e.y*.9,w:m.r,f:m.f,n:W0.burst});
 for(const o of g.men)if(o.s===e.s&&o.st==='ok'&&hyp(o.x-e.x,o.z-e.z)<3.4)o.sup=Math.min(1,o.sup+(m.r==='mg'||m.r==='bg'?.13:m.r==='sn'||m.r==='sg'?.2:.06));
 if(hit)hurt(g,e,W0.dmg*(.75+R()*.6),m.s,m.x,m.z,false,m.id);else if(e.nd?.tag?.[0]==='p'&&e.cq)hurtCar(g,+e.nd.tag.slice(1),W0.dmg*W0.burst*.10,m.s,m.id)}
function rescue(g,m,q,t,dt){
 const o=g.men.find(o=>o.id===t.id);const end=()=>{m.task=null;if(o&&o.by===m.id)o.by=0;if(o)o.tow=0;m.wi=q.path.length;if(hyp(q.x-m.x,q.z-m.z)>14)m.wi=Math.max(0,q.path.length-1)};
 if(!o||o.st!=='down'){end();return}const d=hyp(o.x-m.x,o.z-m.z);
 if(!t.drag&&!t.heal){if(d>1.2){const p=t.p?.[t.i];if(p&&hyp(p[0]-m.x,p[1]-m.z)<1)t.i++;const go=p||[o.x,o.z];moveTo(g,m,t.i>=(t.p?.length||0)-1&&d<6?o.x:go[0],t.i>=(t.p?.length||0)-1&&d<6?o.z:go[1],q.ctc>0?'crouchrun':'run',dt);t.t=(t.t||0)+dt;if(t.t>22)end();return}
  // under fire: drag him behind the closest cover first
  let best=null,bd=11;if(q.ctc>0||m.sup>.1){const th=threat(g,q,o),x=Math.sin(th),z=Math.cos(th);near(g.w,o.x,o.z,10,(n,k)=>{if(n.q<.42||n.by)return;const f=n.tag==='tr'?1:((n.ox-n.x)*x+(n.oz-n.z)*z)/(hyp(n.ox-n.x,n.oz-n.z)||1);if(f>.3&&k<bd&&walkable(g.w,o.x,o.z,n.x,n.z)){bd=k;best=n}})}
  if(best&&bd>1.3)t.drag={x:best.x,z:best.z};else if(!best&&(q.ctc>0||m.sup>.1)&&depth(g.w,o.x,o.z)>-.5){const th=threat(g,q,o),p=freeNear(g.w,o.x-Math.sin(th)*7,o.z-Math.cos(th)*7);if(walkable(g.w,o.x,o.z,p.x,p.z))t.drag={x:p.x,z:p.z};else t.heal=m.r==='md'?2.6:4.8}else t.heal=m.r==='md'?2.6:4.8;t.t=0;return}
 if(t.drag){t.t+=dt;const a=Math.atan2(t.drag.x-m.x,t.drag.z-m.z);pose(m,'drag');const k=SPD.drag*dt,D=hyp(t.drag.x-m.x,t.drag.z-m.z);if(D>k&&t.t<11){m.x+=(t.drag.x-m.x)/D*k;m.z+=(t.drag.z-m.z)/D*k;m.f=turn(m.f,a+PI,dt*8);o.x=m.x+Math.sin(m.f)*1.05;o.z=m.z+Math.cos(m.f)*1.05;o.f=m.f;o.tow=1;o.dn=Math.max(o.dn,4)}else{t.drag=null;o.tow=0;t.heal=m.r==='md'?2.6:4.8}return}
 pose(m,'treat');yell(g,m,'awake',.02);m.f=turn(m.f,Math.atan2(o.x-m.x,o.z-m.z),dt*7);o.dn=Math.max(o.dn,3);t.heal-=dt;if(t.heal<=0){o.st='ok';o.dwn=(o.dwn||0)+1;o.bl=.5;o.hp=(m.r==='md'?85:55)-Math.min(30,(o.dwn-1)*12);yell(g,o,'thanks',.8);o.dn=0;o.a='kneel';o.task=null;o.sup=.3;o.tow=0;g.saves[m.s]++;const oq=g.sq.find(s=>s.id===o.q);if(oq){o.wi=oq.path.length;assign(g,oq)}else{o.q=q.id}say(g,m.s,m.n,'up');end()}}
export const setYell=(g,m,w)=>{g['y'+m.s]=0;yell(g,m,w)};
/* a wounded man crawls to cover while he can, bleeds, and still fires his pistol */
function wounded(g,m,dt){
 const w=g.w;if(m.by){const r=g.men.find(o=>o.id===m.by);if(!r||r.st!=='ok'||r.task?.k!=='res'||r.task.id!==m.id){m.by=0;m.tow=0}}if(m.at<.75){m.a=m.fall;return}if(m.ts)return;if(m.tow){m.a=m.pt>0?'pistol':'towed'}else if(m.a!=='crawlh')m.a=m.pt>0?'pistol':'hurt';if(m.pt>0)m.pt-=dt;
 if(m.at>1.8&&!m.cr&&!m.tow&&!m.by&&m.dn<9000){m.cr=1;let best=null,bd=8;if(depth(w,m.x,m.z)>-.5)near(w,m.x,m.z,8,(n,d)=>{if(n.q<.42||d>=bd||d<1.4||!walkable(w,m.x,m.z,n.x,n.z))return;bd=d;best=n});if(best&&R()<.75){m.cx=best.x;m.cz=best.z;m.cr=2}}
 if(m.cr===2&&!m.tow&&!m.by){const x=m.cx-m.x,z=m.cz-m.z,d=hyp(x,z);if(d<.35||m.dn<5){m.cr=3;m.a='hurt'}else{m.a='crawlh';m.f=turn(m.f,Math.atan2(x,z),dt*2.5);m.x+=x/d*.42*dt;m.z+=z/d*.42*dt}}
 else if(m.a==='crawlh')m.a='hurt';
 m.pc=(m.pc??2+R()*3)-dt;if(m.pc<0&&m.a!=='crawlh'&&m.dn<9000){m.pc=2.2+R()*3.5;let e=null,bd=20;for(const o of g.men)if(o.s!==m.s&&o.st==='ok'&&o.seen>0){const d=hyp(o.x-m.x,o.z-m.z);if(d<bd){bd=d;e=o}}if(e&&sight(w,m.x,m.z,.7,e.x,e.z,e.y+1,g.smoke)){m.pt=.7;m.a='pistol';if(!m.tow)m.f=Math.atan2(e.x-m.x,e.z-m.z);const hit=R()<.07;g.ev.push({k:'shot',i:m.id,x:m.x,z:m.z,y:.55,tx:e.x+(hit?0:(R()-.5)*3),tz:e.z+(hit?0:(R()-.5)*3),ty:hit?1:.3,w:'p',f:Math.atan2(e.x-m.x,e.z-m.z),n:1});if(hit)hurt(g,e,26,m.s,m.x,m.z,false,m.id)}}
 if(!m.by&&!m.tow)yell(g,m,'medic',dt*.12)}
/* hands up: he is walked to the rear and tells what he knows */
function surrender(g,m,e){m.st='pow';m.q=0;m.a='sur';m.at=0;m.task=null;if(m.nd){m.nd.by=0;m.nd=null}m.seen=9999;g.lost[m.s]++;g.pow[1-m.s]++;g.tick[m.s]=Math.max(0,g.tick[m.s]-1.2);setYell(g,m,'surr');g.ev.push({k:'pow',s:1-m.s,x:m.x,z:m.z})}
function prisoner(g,m,dt){m.at+=dt;m.seen=5;if(m.go===undefined){m.a='sur';m.wt=(m.wt||0)+dt;if(m.wt>45)m.go=1-m.s;return}
 const h=g.w.hq[m.go];if(!m.pp){m.pp=route(g.w,m.x,m.z,h.x,h.z);m.pi=0}const p=m.pp[m.pi];if(!p||hyp(h.x-m.x,h.z-m.z)<6){m.st='dead';m.dn=-1;return}
 if(!m.talk&&m.pi>=1||!m.talk&&m.at>7){m.talk=1;g.intel[m.go]=g.t+14;g.cash[m.go]=Math.min(400,g.cash[m.go]+15);setYell(g,m,'intel');g.ev.push({k:'intel',s:m.go,x:m.x,z:m.z})}
 if(hyp(p[0]-m.x,p[1]-m.z)<.6)m.pi++;else{m.a='surw';const d=hyp(p[0]-m.x,p[1]-m.z);m.f=turn(m.f,Math.atan2(p[0]-m.x,p[1]-m.z),dt*4);m.x+=(p[0]-m.x)/d*1.8*dt;m.z+=(p[1]-m.z)/d*1.8*dt}}
/* they hear a drone: some fire at it, the ones under it throw themselves down */
/* gunship and transport helicopter */
function copter(g,f,dt){
 f.t+=dt;const w=g.w,h=w.hq[f.s],D=f.s?1:-1,d=hyp(f.tx-f.x,f.tz-f.z);let gx=f.tx,gz=f.tz,gy=15,sp=17,face=null;
 for(const m of g.men)if(m.s!==f.s&&m.st==='ok'){const k=hyp(m.x-f.x,m.z-f.z);if(k>36)continue;if(m.r==='at'&&m.rk>0&&m.rcd<0&&!m.task&&R()<dt*.35){m.rk--;m.rcd=6.5;m.f=Math.atan2(f.x-m.x,f.z-m.z);pose(m,'kaim');const hit=R()<.42;g.ev.push({k:'rocket',i:m.id,x:m.x,z:m.z,y:1.4,tx:f.x+(hit?0:4),tz:f.z+(hit?0:3),ty:f.y,d:k/70});if(hit)f.hp-=75}else if(k<26&&R()<dt*.5){f.hp-=m.r==='mg'?1.6:.6;if(R()<.3)g.ev.push({k:'shot',i:m.id,x:m.x,z:m.z,y:1.5,tx:f.x+(R()-.5)*3,tz:f.z+(R()-.5)*3,ty:f.y+(R()-.5)*2,w:m.r,f:Math.atan2(f.x-m.x,f.z-m.z),n:3})}}
 if(f.hp<=0){f.fall=(f.fall||0)+dt;f.y-=dt*(4+f.fall*9);f.f+=dt*5;f.x+=Math.sin(f.f)*3*dt;f.z+=Math.cos(f.f)*3*dt;if(f.y<.6){g.fly.splice(g.fly.indexOf(f),1);const x=clamp(f.x,3,W-3),z=clamp(f.z,3,H-3);boom(g,x,z,5.5,170,1-f.s,'veh',0);mut(g,['w','ifv',+x.toFixed(1),+z.toFixed(1),+f.f.toFixed(2),f.s]);g.tick[f.s]=Math.max(0,g.tick[f.s]-2);g.kills[1-f.s]+=2;g.ev.push({k:'down',s:f.s,x,z})}return}
 if(f.k==='assault'){if(f.st===0){if(d<1.5)f.st=1;gy=d<26?9:15;sp=d<14?5+d*.5:19}else if(f.st===1){gy=8.6;f.cd-=dt;if(f.cd<=0){if(f.n===undefined){f.n=0;const q=addSquad(g,f.s,'rifle',f.tx,f.tz);f.q=q.id;const l=menOf(g,q);l.forEach((m,i)=>{m.air=1.3+i*.55;m.ai=m.air;const p=freeNear(w,f.tx+Math.cos(i*2.1)*1.5,f.tz+Math.sin(i*2.1)*1.5);m.x=p.x;m.z=p.z});say(g,f.s,q.name,'land')}f.cd=.5;if(++f.n>9)f.st=2}}else{gx=h.x+D*30;gz=h.z;sp=20;if(f.x<-14||f.x>W+14){g.fly.splice(g.fly.indexOf(f),1);return}}}
 else{const a=f.t*.42*(f.s?-1:1);if(f.t<26){if(d<30||f.st){f.st=1;gx=f.tx+Math.cos(a)*17;gz=f.tz+Math.sin(a)*17;sp=11}
   let T=null,bs=-1;for(const l of [g.veh,g.men])for(const e of l)if(e.s!==f.s&&e.seen>0&&e.kind!=='bird'&&(e.st===undefined||e.st==='ok')){const k=hyp(e.x-f.x,e.z-f.z);if(k>44)continue;const v=(l===g.veh?30:e.r==='at'?24:10)-k*.3-(e.b>=0?6:0)+R()*4;if(v>bs){bs=v;T=e}}
   if(T){T.spot=1;face=Math.atan2(T.x-f.x,T.z-f.z);f.cd-=dt;f.rk-=dt;const k=hyp(T.x-f.x,T.z-f.z);if(f.cd<=0){f.cd=.34;const hit=R()<.24*(depth(w,T.x,T.z)<-.5?.45:T.b>=0?.35:T.cq?.7:1)&&T.st;g.ev.push({k:'shot',x:f.x+Math.sin(face)*2.5,z:f.z+Math.cos(face)*2.5,y:f.y-1,tx:T.x+(hit?0:(R()-.5)*3),tz:T.z+(hit?0:(R()-.5)*3),ty:hit?1:.1,w:'mg',f:face,n:4});if(T.st){T.sup=Math.min(1,T.sup+.2);if(hit)hurt(g,T,70,f.s,f.x,f.z)}else hurtVeh(g,T,9,f.s,f.x,f.z)}
    if(f.rk<=0&&k<40){f.rk=2.6;for(const o of [-1,1]){const x=T.x+(R()-.5)*3.4,z=T.z+(R()-.5)*3.4;g.ev.push({k:'rocket',x:f.x+Math.cos(face)*o*1.6,z:f.z-Math.sin(face)*o*1.6,y:f.y-1,tx:x,tz:z,ty:.3,d:k/70});g.strike.push({k:'sh',s:f.s,x,z,t:k/70+(o>0?.12:0),r:2.7,p:T.st?85:130,ap:T.st?0:1,y:0})}}}}
  else{gx=h.x+D*34;gz=h.z;sp=20;if(f.x<-14||f.x>W+14){g.fly.splice(g.fly.indexOf(f),1);return}}}
 const x=gx-f.x,z=gz-f.z,L=hyp(x,z)||1,k=Math.min(1,dt*1.7);f.vx=(f.vx||0)+(x/L*Math.min(sp,L*1.6)-(f.vx||0))*k;f.vz=(f.vz||0)+(z/L*Math.min(sp,L*1.6)-(f.vz||0))*k;f.x+=f.vx*dt;f.z+=f.vz*dt;f.y+=(gy-f.y)*dt*1.1;if(face!==null)f.f=turn(f.f,face,dt*2.2);else if(hyp(f.vx,f.vz)>2)f.f=turn(f.f,Math.atan2(f.vx,f.vz),dt*1.8)}
/* mines, manned machine guns and the field hospital */
function sites(g,dt){
 for(const t of g.site.slice()){
  if(t.k==='mine'){if(t.s<0)continue;let hit=0;for(const v of g.veh)if(v.s!==t.s&&v.kind!=='bird'&&hyp(v.x-t.x,v.z-t.z)<2)hit=2;if(!hit)for(const m of g.men)if(m.s!==t.s&&m.st==='ok'&&m.b<0&&m.r!=='en'&&hyp(m.x-t.x,m.z-t.z)<.95){hit=1;break}if(hit){g.site.splice(g.site.indexOf(t),1);g.strike.push({k:'sh',s:t.s,x:t.x,z:t.z,t:.02,r:3.1,p:hit>1?230:150,ap:hit>1?2:0,y:0})}continue}
  if(t.k==='nest'){t.cd-=dt;let c=null,bd=3.2;for(const m of g.men)if(m.st==='ok'&&m.b<0){const d=hyp(m.x-t.x,m.z-t.z);if(d<bd){bd=d;c=m}}t.crew=c?c.id:0;if(!c)continue;t.s=c.s;let T=null,b=64;for(const e of g.men)if(e.s!==t.s&&e.st==='ok'&&e.seen>0){const d=hyp(e.x-t.x,e.z-t.z);if(d<b&&Math.abs(Math.atan2(Math.sin(Math.atan2(e.x-t.x,e.z-t.z)-t.a),Math.cos(Math.atan2(e.x-t.x,e.z-t.z)-t.a)))<1.25&&sight(g.w,t.x,t.z,1.5,e.x,e.z,e.y+1,g.smoke)){b=d;T=e}}
   if(T&&t.cd<=0){t.cd=.36;t.f=Math.atan2(T.x-t.x,T.z-t.z);const hit=R()<Math.max(.05,.3-b*.0032)*(depth(g.w,T.x,T.z)<-.5?.25:T.b>=0?.3:1-cvr(T,t.x,t.z))*(T.a==='prone'?.6:1);g.ev.push({k:'shot',x:t.x+Math.sin(t.f)*.5,z:t.z+Math.cos(t.f)*.5,y:1.05,tx:T.x+(hit?0:(R()-.5)*2.4),tz:T.z+(hit?0:(R()-.5)*2.4),ty:T.y+(hit?1:.1),w:'mg',f:t.f,n:4});for(const o of g.men)if(o.s===T.s&&o.st==='ok'&&hyp(o.x-T.x,o.z-T.z)<4)o.sup=Math.min(1,o.sup+.12);if(hit)hurt(g,T,40+R()*16,t.s,t.x,t.z,false,c.id)}continue}
  if(t.k==='tent')for(const m of g.men)if(m.s===t.s&&hyp(m.x-t.x,m.z-t.z)<11){if(m.st==='ok'){m.hp=Math.min(100,m.hp+dt*5);if(m.hp>70)m.bl=Math.max(0,(m.bl||0)-dt*.1)}else if(m.st==='down'&&m.dn<9000){m.dn=Math.max(m.dn,6);m.hl=(m.hl||0)+dt;if(m.hl>7){m.hl=0;m.st='ok';m.hp=90;m.dn=0;m.a='kneel';m.task=null;m.tow=0;m.by=0;g.saves[m.s]++;const q=g.sq.find(q=>q.id===m.q);if(q){m.wi=q.path.length;assign(g,q)}}}}}}
/* trucks bring supplies up the road to the sectors you hold; the other side can ambush them */
function convoy(g,dt){
 if(g.msn&&!g.msn.free)return;for(let s=0;s<2;s++){g.truck[s]-=dt;if(g.truck[s]>0)continue;const h=g.w.hq[s],l=g.w.points.filter((p,i)=>g.pts[i].own===s&&!g.pts[i].fight);if(!l.length||g.veh.filter(v=>v.s===s&&v.kind==='truck').length>1){g.truck[s]=6;continue}
  g.truck[s]=30;const p=l[(g.seq*7)%l.length],v=addVeh(g,s,'truck',h.x-(s?-3:3),h.z+(g.seq%2?7:-7));if(orderVeh(g,v,p.x+(s?7:-7),p.z+2))v.load=1;else g.veh.splice(g.veh.indexOf(v),1)}
 for(const v of g.veh.slice())if(v.kind==='truck'&&!v.path.length){const h=g.w.hq[v.s];if(v.load){v.w=(v.w||0)+dt;if(v.w<2.5)continue;v.load=0;const n=(g.pts.length>3?20:24)+(g.human[v.s]?0:[-8,0,8][g.level]);g.cash[v.s]=Math.min(400,g.cash[v.s]+n);g.ev.push({k:'supply',s:v.s,x:v.x,z:v.z,n});if(!orderVeh(g,v,h.x,h.z))g.veh.splice(g.veh.indexOf(v),1)}else g.veh.splice(g.veh.indexOf(v),1)}}
/* the side that is being crushed gets its reserves: a battle is never over early */
function reserves(g,dt){
 if(g.msn&&!g.msn.free||g.cfg.rules==='base'&&g.t>330)return;for(let s=0;s<2;s++)if(g.t>g.rsv[s]&&g.tick[s]>8){let a=0,b=0;for(const m of g.men)if(m.st==='ok')m.s===s?a++:b++;const own=g.pts.filter(p=>p.own===s).length,foe=g.pts.filter(p=>p.own===1-s).length;if(foe<=own||a>=b*.62)continue;
  g.rsv[s]=g.t+62;const h=spawnAt(g,s,false),d=s?-1:1,A=v=>v.kind!=='truck',tk=g.veh.filter(v=>v.s!==s&&A(v)).length>g.veh.filter(v=>v.s===s&&A(v)).length;for(const [i,k] of ['rifle',tk?'at':'mg','rifle'].entries())if(count(g,s)<capOf(g)-3)addSquad(g,s,k,h.x+d*3,h.z+(i-1)*6);if(tk&&g.tick[s]<60)addVeh(g,s,g.t>150?'tank':'ifv',h.x-d*2,h.z+9);g.cash[s]=Math.min(400,g.cash[s]+35);g.ev.push({k:'reserve',s})}}
/* the briefcase: whoever carries it home wins at once */
function caseRun(g,dt){const f=g.flag;if(f.cd>0){f.cd-=dt;if(f.cd<=0&&!f.open){f.open=1;g.ev.push({k:'case',st:'open',x:f.x,z:f.z})}return}const m=f.by&&g.men.find(m=>m.id===f.by&&m.st==='ok');
 if(f.by&&!m){f.by=0;f.s=-1;f.cd=1.5;const p=freeNear(g.w,f.x,f.z);f.x=p.x;f.z=p.z;g.ev.push({k:'case',st:'drop',x:f.x,z:f.z});return}
 if(m){f.x=m.x;f.z=m.z;f.q=m.q;const h=g.w.hq[f.s];if(hyp(f.x-h.x,f.z-h.z)<8&&g.result===null){g.ev.push({k:'case',st:'home',s:f.s,x:f.x,z:f.z});g.result=f.s}return}
 let b=null,bd=1.7;for(const m of g.men)if(m.st==='ok'&&m.b<0){const d=hyp(m.x-f.x,m.z-f.z);if(d<bd){bd=d;b=m}}if(b){f.by=b.id;f.s=b.s;f.q=b.q;g.ev.push({k:'case',st:'got',s:b.s,x:f.x,z:f.z})}}
/* ---- vehicles ---- */
function vehicle(g,v,dt){
 const S=VEH[v.kind],w=g.w;v.cd-=dt;v.mg-=dt;if(v.fl>0)v.fl-=dt;const p=v.trk>0?null:v.path[0];let want=0;if(v.hold){v.v=Math.max(0,v.v-dt*7);if(CAR(v.kind))return}if(v.trk>0){v.trk-=dt*(g.men.some(m=>m.s===v.s&&m.st==='ok'&&m.r==='en'&&hyp(m.x-v.x,m.z-v.z)<9)?3:1)}
 if(p){const d=hyp(p[0]-v.x,p[1]-v.z),a=Math.atan2(p[0]-v.x,p[1]-v.z),e=Math.atan2(Math.sin(a-v.f),Math.cos(a-v.f));if(d<(v.path.length>1?2.6:.8))v.path.shift();else{v.f=turn(v.f,a,S.turn*dt);want=Math.abs(e)>.9?0:S.speed*(1-Math.abs(e)*.7)*(d<6&&v.path.length<2?.5:1)*(inTrench(w,v.x,v.z)?.45:1)}}
 v.v+=clamp(want-v.v,-6*dt,2.6*dt);if(v.v>.05){v.x=clamp(v.x+Math.sin(v.f)*v.v*dt,3,W-3);v.z=clamp(v.z+Math.cos(v.f)*v.v*dt,3,H-3);for(const t of w.trees)if(!t.fell&&hyp(t.x-v.x,t.z-v.z)<1.8)mut(g,['f',t.i,+v.f.toFixed(2)]);for(const q of w.props)if(q.on&&q.t!=='hedge'&&q.t!=='car'&&hyp(q.x-v.x,q.z-v.z)<2.1)mut(g,['x',q.i]);
  if(w.fmap){const f=w.fmap[ix(v.x+Math.sin(v.f)*1.6,v.z+Math.cos(v.f)*1.6)];if(f&&!w.fgone[f-1])mut(g,['h',f-1])}
  for(const o of g.veh)if(o!==v&&o.kind!=='bird'){const d=hyp(o.x-v.x,o.z-v.z);if(d<4.4&&d>.01){v.x+=(v.x-o.x)/d*.12;v.z+=(v.z-o.z)/d*.12}}
  for(const m of g.men)if(m.st==='ok'&&m.b<0){const d=hyp(m.x-v.x,m.z-v.z);if(d<2.2&&d>.01&&!inTrench(w,m.x,m.z)){m.x+=(m.x-v.x)/d*.35;m.z+=(m.z-v.z)/d*.35}}}
 if(CAR(v.kind))return;
 // a crew that is losing pops smoke and backs away to be mended
 if(v.hp<S.hp*.42&&!(g.msn&&!g.msn.free&&v.s===1)&&!(v.sm>g.t)&&v.hot>g.t-3&&!(v.trk>0)&&!(g.t-(v.hum||-99)<4)){v.sm=g.t+45;const h=w.hq[v.s],a=v.tk?v.a:v.f;for(const o of [-3.5,0,3.5])g.strike.push({k:'sm',s:v.s,x:v.x+Math.sin(a)*7+Math.cos(a)*o,z:v.z+Math.cos(a)*7-Math.sin(a)*o,t:.3,r:4.4,l:11});const L=hyp(h.x-v.x,h.z-v.z)||1,k=Math.min(L,46);orderVeh(g,v,v.x+(h.x-v.x)/L*k,v.z+(h.z-v.z)/L*k);say(g,v.s,vname(g,v),'vback');v.why='fall';v.wt=g.t+8}
 if(v.kind==='spg'){howitzer(g,v,dt);return}if(v.kind==='aa'||v.kind==='tech'){g.sees=(a,b,c,d,e,f)=>sight(w,a,b,c,d,e,f,g.smoke);flak(g,v,dt);return}
 v.th=(v.th||0)-dt;if(v.th<=0){v.th=.5;let b=null,s=-1e9;for(const e of g.veh)if(e.s!==v.s&&e.seen>0&&e.kind!=='bird'){const d=hyp(e.x-v.x,e.z-v.z);if(d<S.range&&sight(w,v.x,v.z,2.3,e.x,e.z,1.6,g.smoke)){const k=(e.kind==='truck'?48:60)-d*.4;if(k>s){s=k;b=['v',e.id]}}}
  for(const e of g.men)if(e.s!==v.s&&e.st==='ok'&&e.seen>0){const d=hyp(e.x-v.x,e.z-v.z);if(d<S.range&&sight(w,v.x,v.z,2.3,e.x,e.z,e.y+1,g.smoke)){const k=40-d*.5+(e.r==='at'?22:0)+(e.b>=0?8:0)+(v.tk?.[1]===e.id?6:0);if(k>s){s=k;b=['m',e.id]}}}if(!b)for(const e of g.site)if(e.s===1-v.s&&STR[e.k]){const d=hyp(e.x-v.x,e.z-v.z);if(d<S.range*.8&&-d>s){s=-d;b=['s',e.id]}}v.tk=b}
 const T=v.tk&&(v.tk[0]==='s'?g.site.find(e=>e.id===v.tk[1]):v.tk[0]==='v'?g.veh.find(e=>e.id===v.tk[1]):g.men.find(e=>e.id===v.tk[1]&&e.st==='ok'));const a=T?Math.atan2(T.x-v.x,T.z-v.z):v.f;v.a=turn(v.a,a,1.5*dt);
 if(!T)return;T.spot=1;const er=Math.abs(Math.atan2(Math.sin(a-v.a),Math.cos(a-v.a)));if(er>.09)return;const d=hyp(T.x-v.x,T.z-v.z),man=v.tk[0]==='m';if(p&&d<S.range*.7&&!(g.t-(v.hum||-99)<5))v.v=Math.min(v.v,S.speed*.45);if(!p&&!man&&v.v<.2)v.f=turn(v.f,a,S.turn*.4*dt);
 if(v.cd<0&&(!man||d>7)){v.cd=S.cd*(.9+R()*.25)*(1-.03*Math.min(6,v.k||0))*shell(g,v,v.kind==='tank'?1/28:1/70);v.fl=.16;const sp=(man?1.9:1.1)*(d/45)*(v.v>1?1.7:1);const x=T.x+(R()-.5)*sp*2,z=T.z+(R()-.5)*sp*2,y=man?T.y:1;g.ev.push({k:'gun',i:v.id,x:v.x,z:v.z,a:v.a,tx:x,tz:z,ty:y+.8,big:v.kind==='tank',d:d/160});g.strike.push({k:'sh',s:v.s,x,z,t:d/160,r:v.kind==='tank'?3.9:2.1,p:v.kind==='tank'?(man?105:165):(man?50:62),ap:!man,y,by:v.id})}
 if(man&&v.mg<0&&d<48){v.mg=.42+R()*.2;const c=(depth(w,T.x,T.z)<-.5?.2:T.b>=0?.25:1-cvr(T,v.x,v.z))*(T.a==='prone'?.55:1),hit=R()<Math.max(.03,.2-d*.003)*c;g.ev.push({k:'shot',x:v.x+Math.sin(v.a)*1.3,z:v.z+Math.cos(v.a)*1.3,y:2.4,tx:T.x+(hit?0:(R()-.5)*2),tz:T.z+(hit?0:(R()-.5)*2),ty:T.y+(hit?1:.1),w:'mg',f:v.a,n:4});T.sup=Math.min(1,T.sup+.14);if(hit)hurt(g,T,34+R()*18,v.s,v.x,v.z,false,v.id)}}
/* ---- enemy commander: gathers, prepares the ground with fire, attacks together, and falls back to try again ---- */
export function commander(g,s,lite){g.lazy=true;try{command2(g,s,lite)}finally{g.lazy=false}}
function command2(g,s,lite){
 const o=1-s,L=g.level,A=(g.ai['A'+s]||={mood:'attack',buy:g.ai.buy||14,sup:g.ai.sup||30}),H0=g.w.hq[s],D=s?1:-1,base=g.cfg.rules==='base',front=g.cfg.rules==='front';let P=g.w.points;const mine=g.sq.filter(q=>q.s===s&&menOf(g,q).length);
 const own=g.pts.map(p=>p.own),men=mine.reduce((n,q)=>n+menOf(g,q).length,0),foeMen=g.men.filter(m=>m.s===o&&m.st==='ok').length;
 const seen=(x,z,r)=>g.men.filter(m=>m.s===o&&m.st==='ok'&&m.seen>0&&hyp(m.x-x,m.z-z)<r).length;
 let tgt=null;if(base){let b=1e9;for(const t of g.site)if(t.s===o&&STR[t.k]){const d=hyp(t.x-H0.x,t.z-H0.z)-(t.k==='hq'?18:0);if(d<b){b=d;tgt=t}}if(tgt){P=[...P,{x:tgt.x,z:tgt.z}];own.push(o)}}const NP=P.length,IDX=P.map((_,i)=>i),mid=g.pts.length>>1;
 const val=i=>{const p=g.pts[i];if(!p){const a=own.filter(v=>v===s).length,b=own.filter(v=>v===o).length-1;return .55+(a-b)*.16+clamp(men/Math.max(6,foeMen)-1,-1,1.2)*.65+(g.t>420?.25:0)}if(front){const f=can(g,s,i),e=can(g,o,i);if(own[i]===s?!e:!f)return -3}return(p.own===s?.25:p.own===o?1.25:1.15)+(p.fight?.45:0)+(i===mid?.12:0)-Math.min(.6,seen(P[i].x,P[i].z,20)*.035)};
 A.mood??='attack';
 // beaten? pull back, wait for fresh men, then come again all at once
 if(!lite&&A.mood==='attack'&&g.t>45&&(men<10||men<foeMen*.5)&&g.t>(A.next||0)){A.mood='gather';A.need=Math.min(26,Math.max(15,foeMen*.75));A.until=g.t+[58,42,30][L];for(const q of mine)if(q.ctc<=0||menOf(g,q).length<3){q.go=-1;const k=own.map((w,i)=>w===s?i:-1).filter(i=>i>=0).sort((a,b)=>Math.abs(P[a].z-q.z)-Math.abs(P[b].z-q.z))[0];const t=k===undefined?{x:H0.x-D*20,z:H0.z+(R()-.5)*34}:P[k];orderSq(g,q,t.x+D*(4+R()*4),t.z+(R()-.5)*12,'move',true)}}
 if(A.mood==='gather'&&(men>=A.need||g.t>A.until)){A.mood='attack';A.next=g.t+40;A.focus=IDX.filter(i=>own[i]!==s).sort((a,b)=>val(b)-val(a))[0]??mid;for(const q of mine)q.rt=0;const f=P[A.focus];if(L>0&&g.cash[s]>SUP.arty.price&&seen(f.x,f.z,16)>3)support(g,s,'arty',f.x-D*2,f.z);else if(g.cash[s]>SUP.smoke.price)support(g,s,'smoke',f.x+D*9,f.z);if(!lite)g.ev.push({k:'push',s,i:A.focus})}
 if(A.mood==='attack'&&(A.focus===undefined||own[A.focus]===s||g.t>(A.ft||0))){A.ft=g.t+38+R()*20;const l=IDX.filter(i=>own[i]!==s);A.focus=l.length?l.sort((a,b)=>val(b)-val(a)+(R()-.5)*.3)[0]:undefined}
 const load=IDX.map(()=>0);for(const q of mine)if(q.go>=NP)q.go=-1;for(const q of mine)if(q.go>=0)load[q.go]++;const F=g.flag;
 if(F){const near=mine.filter(q=>q.kind!=='medic'&&!q.build&&(!lite||g.t-(q.hum||-99)>25)&&(F.open||F.cd<14)).map(q=>[hyp(center(g,q).x-F.x,center(g,q).z-F.z),q]).sort((a,b)=>a[0]-b[0]);if(F.s===s){for(const [d,q] of near.slice(0,3))if(g.t>(q.ft||0)){q.ft=g.t+5;if(q.id===F.q)orderSq(g,q,H0.x,H0.z,'rush',false);else if(d<40)orderSq(g,q,clamp(F.x-D*6,4,W-4),F.z+(R()-.5)*8,'move',false);q.rt=g.t+7}}else for(const [d,q] of near.slice(0,F.s===o?3:g.t<12&&L<2?1:2))if(g.t>(q.ft||0)&&(q.ctc<=0||F.s===o)){q.ft=g.t+6;orderSq(g,q,F.x,F.z,F.s===o?'rush':'move',false);q.rt=g.t+8}}
 for(const q of mine){const n=menOf(g,q).length,c=center(g,q);if(q.goal&&!q.done||q.why==='left'||q.why==='right'||q.why==='fall'||q.why==='cover')continue;if(q.build||q.ord==='rush'&&q.path.length&&!q.done||q.raid>g.t)continue;if(q.dry){if((q.am??1)>.7)q.dry=0;else continue}if(lite&&(q.path.length&&!q.done||g.t-(q.hum||-99)<25))continue;
  if(n<=q.full*.34&&q.full>2&&!q.back&&!lite){q.back=1;q.go=-1;orderSq(g,q,H0.x-D*6,c.z*.3+H0.z*.7,'move',false);continue}if(q.back){if(n>=q.full*.8)q.back=0;else continue}
  if(q.kind==='medic'){let b=null,bs=0;for(const k of mine)if(k!==q&&k.kind!=='medic'&&k.go>=0){const e=g.men.filter(m=>m.q===k.id&&m.st==='down').length*2+k.ctc+R();if(e>bs){bs=e;b=k}}if(b&&g.t>q.rt){q.rt=g.t+9;const e=center(g,b);orderSq(g,q,e.x+D*7,e.z,'move',false)}continue}
  if(g.t<q.rt||A.mood==='gather'&&!lite)continue;if(q.ctc>0&&q.go>=0&&hyp(c.x-P[q.go].x,c.z-P[q.go].z)<20&&R()<.8)continue;
  let b=0,bs=-9;for(let i=0;i<NP;i++){const v=val(i)-load[i]*(NP>4?.2:.17)+(i===A.focus?[.2,.5,.75][L]:0)-hyp(c.x-P[i].x,c.z-P[i].z)*.0045+(q.go===i?.22:0)+R()*.12;if(v>bs){bs=v;b=i}}
  q.rt=g.t+[24,15,9][L]+R()*7;const t=P[b];if(q.go!==b||hyp(c.x-t.x,c.z-t.z)>13){if(q.go>=0)load[q.go]--;q.go=b;load[b]++;const sg=b>=g.pts.length;let x=t.x+D*(sg?14+R()*8:2+R()*6),z=t.z+(R()-.5)*(sg?26:15);const hb=q.kind!=='at'&&g.w.blds.filter(k=>!k.down&&hyp(k.x+k.a/2-t.x,k.z+k.b/2-t.z)<17&&!g.men.some(m=>m.b===k.i));if(hb&&hb.length&&R()<(q.kind==='mg'||q.kind==='sniper'?.75:.35)){const k=pick(hb);x=k.x+k.a/2;z=k.z+k.b/2}orderSq(g,q,x,z,'move',true)}
  else if(!lite&&digs(q.kind)&&!(q.ctc>0)&&g.pts[b]?.own===s&&g.cash[s]>30&&R()<.6){const x=t.x-D*9,z=t.z-7+R()*4;if(R()<.4&&g.cash[s]>45&&!g.site.some(e=>e.k==='nest'&&hyp(e.x-x,e.z-t.z)<9))plan(g,s,[q.id],[[x,t.z+(R()-.5)*8,s?-PI/2:PI/2]],'nest');else if(R()<.35)plan(g,s,[q.id],[[x-D*5,t.z+(R()-.5)*12,PI/2]],'mine');else plan(g,s,[q.id],[[x,z],[x+(R()-.5)*3,z+5],[x+(R()-.5)*3,z+10]])}}
 for(const v of g.veh)if(v.s===s&&!CAR(v.kind)&&!v.path.length&&(v.rt||0)<g.t){v.rt=g.t+12+R()*8;if(lite&&['spg','aa','bird'].includes(v.kind))continue;
  if(v.kind==='spg'){const f=P[A.focus??mid],d=hyp(v.x-f.x,v.z-f.z);if(!v.sal&&(d>118||d<44))orderVeh(g,v,clamp(f.x+D*78,14,W-14),clamp(f.z+(R()-.5)*40,10,H-10));v.rt=g.t+22;continue}
  if(v.kind==='aa'){const l=mine.filter(q=>q.go>=0&&q.kind!=='medic');if(l.length){const c=center(g,pick(l));orderVeh(g,v,c.x+D*13,c.z+(R()-.5)*8)}v.rt=g.t+16;continue}
  if(v.kind==='bird'){if(v.home)continue;const f=g.men.filter(m=>m.s===o&&m.st==='ok'&&m.seen>0&&m.r!=='at'),m=f.length&&f[(R()*f.length)|0],t=m||P[A.focus??mid];if(!g.veh.some(e=>e.s===o&&e.kind==='aa'&&e.seen>0&&hyp(e.x-t.x,e.z-t.z)<SKYR))orderVeh(g,v,t.x+D*6,t.z);v.rt=g.t+13;continue}if(v.hp<VEH[v.kind].hp*.3){orderVeh(g,v,H0.x-D*3,H0.z);continue}let b=0,bs=-9;for(let i=0;i<NP;i++){const k=val(i)+load[i]*.08+(i===A.focus?.35:0)+R()*.3-hyp(v.x-P[i].x,v.z-P[i].z)*.003;if(k>bs){bs=k;b=i}}orderVeh(g,v,P[b].x+D*(12+R()*8),P[b].z+(R()-.5)*16)}
 if(lite)return;if(reb(g,s)&&g.t>(A.tn||40)){A.tn=g.t+[70,48,34][L];const l=g.site.filter(t=>t.k==='tun'&&t.s===s),e=mine.filter(q=>digs(q.kind)&&!q.build&&q.ctc<=0&&!q.tun)[0];if(e){const c=center(g,e);if(l.length<5&&g.cash[s]>BLD.tun&&!l.some(t=>hyp(t.x-c.x,t.z-c.z)<26))plan(g,s,[e.id],[[c.x+3,c.z+3,0]],'tun');else if(g.cash[s]>BLD.ied+10){const q=(g.lg?.ln[o]||[]).filter(l=>l&&l.p.length>3)[0],p=q&&q.p[(q.p.length*(.4+R()*.3))|0];if(p&&hyp(p[0]-c.x,p[1]-c.z)<70)plan(g,s,[e.id],[[p[0],p[1],0]],'ied')}else A.eng=1}else A.eng=1}
 const saving=aiBuild(g,s,A,mine)&&A.sv&&men>12&&R()<.6;
 if(g.t>A.buy&&L>0&&g.t>100&&R()<.3){A.buy=g.t+[0,17,12][L];A.sup=Math.min(A.sup,g.t+3)}
 if(g.t>A.buy&&!saving){const n=count(g,s),vs=g.veh.filter(v=>v.s===s&&!CAR(v.kind)).length,has=k=>mine.filter(q=>q.kind===k).length,big=g.pts.length>3,foeV=g.veh.filter(v=>v.s===o&&v.seen>0&&!CAR(v.kind)&&v.kind!=='bird').length;let k=A.eng&&!has('eng')&&(A.eng=0,1)?'eng':!has('medic')&&!has('inf')&&men>8?'medic':foeV&&has('at')<foeV?'at':vs<1+(g.t>150)+(L>1&&g.t>260)&&g.cash[s]>110&&L?(g.t>120?'tank':'ifv'):has('rifle')+has('inf')<(big?4:3)?'inf':pick(['rifle','mg','inf','at','sniper','eng']);if(vs<2&&g.t>170&&g.cash[s]<145&&men>14&&R()<.4&&L>0)k=null;if(k&&g.t>90&&L>0&&g.t>(A.hv||0)){const n1=t=>g.veh.filter(v=>v.s===s&&v.kind===t).length,air=g.veh.filter(v=>v.s===o&&v.kind==='bird').length*2+(g.used[o]>3?1:0);const w1=air>n1('aa')*2&&g.cash[s]>VEH.aa.price+6?'aa':null;if(w1){k=w1;A.hv=g.t+40}else if(g.pts.length>3||g.t>240){/* one big thing at a time: it saves for it while the line holds */if(!A.want&&g.t>(A.wt??[150,115,80][L]))A.want=n1('spg')?n1('bird')||R()<.5?'tank':'bird':R()<.3?'bird':'spg';if(A.want){const pr=price(g,s,A.want)*[.9,.6,.5][L];if(g.cash[s]>=pr){g.cash[s]+=price(g,s,A.want)-pr;k=A.want;A.want=null;A.wt=g.t+[140,95,60][L]}else if(men>Math.max(13,foeMen*.8))k=null}}}if(k&&reb(g,s)){if(['ifv','spg','aa','bird'].includes(k)||k==='tank'&&R()<.6)k='tech';if(A.want&&A.want!=='tank')A.want=null}if(k&&need(g,s,k))k='rifle';if(k&&n<capOf(g)-4&&buy(g,s,k))A.buy=g.t+[16,9,5][L]*(A.mood==='gather'?.5:1)}
 if(g.t>A.sup&&L>0){const foes=g.men.filter(m=>m.s===o&&m.st==='ok'&&m.seen>0);let b=null,bs=0;for(const m of foes){const n=foes.filter(k=>hyp(k.x-m.x,k.z-m.z)<8).length-g.men.filter(k=>k.s===s&&k.st==='ok'&&hyp(k.x-m.x,k.z-m.z)<11).length*2;if(n>bs){bs=n;b=m}}const v=g.veh.find(v=>v.s===o&&v.seen>0&&v.kind!=='bird');
  const sky=g.fly.find(f=>!f.k&&f.s!==s&&!f.lost&&f.t>.8);if(sky&&!g.hood&&R()<.5&&support(g,s,'hunt',sky.x,sky.z))A.sup=g.t+[24,14,8][L];else if(v&&R()<.6&&support(g,s,'drone',v.x,v.z))A.sup=g.t+[60,34,18][L];else if(b&&bs>=6&&L>1&&g.t>170&&R()<.4&&support(g,s,'air',b.x,b.z))A.sup=g.t+30;else if(b&&bs>=4&&support(g,s,'arty',b.x,b.z))A.sup=g.t+[70,40,24][L];else if(b&&bs>=5&&g.t>150&&R()<.35&&support(g,s,'grad',b.x,b.z))A.sup=g.t+[90,50,34][L];else if(b&&g.t>130&&R()<.3&&support(g,s,'heli',b.x,b.z))A.sup=g.t+[90,45,28][L];else if(L>1&&g.t>120&&men<30&&A.mood==='attack'&&A.focus!==undefined&&R()<.25&&support(g,s,'assault',P[A.focus].x+D*12,P[A.focus].z+(R()-.5)*14))A.sup=g.t+20;else if(b&&R()<.3&&support(g,s,'drone',b.x,b.z))A.sup=g.t+[60,34,20][L]}}
/* ---- one tenth of a second ---- */
export function step(g,dt=DT,hook){
 if(g.result!==null)return;g.t+=dt;const w=g.w;
 for(let s=0;s<2&&!g.md;s++){const own=g.pts.filter(p=>p.own===s).length;const foe=g.pts.filter(p=>p.own===1-s).length,mn=count(g,s),mo=count(g,1-s);g.cash[s]=g.hood?Math.min(400,g.cash[s]+dt*(s&&!g.pvp?0:.02+own*.062)):Math.min(400,g.cash[s]+dt*(1.1+own*(g.pts.length>3?.17:.2)+Math.max(0,foe-own)*(g.pts.length>3?.2:.3)+(mn<mo*.6?.6:0)-(mn>(g.pts.length>3?48:40)?.3:0))*(g.human[s]?1:[.7,1.15,1.45][g.level]))}
 for(const m of g.men)if(m.ts){const t=m.ts,k=Math.min(1,dt/Math.max(dt,t.t));m.x+=(t.x-m.x)*k;m.z+=(t.z-m.z)*k;t.t-=dt;if(t.t<=0)delete m.ts}
 const by=new Map();for(const m of g.men){if(m.st==='ok'){let l=by.get(m.q);if(!l)by.set(m.q,l=[]);l.push(m)}}
 for(const q of g.sq){const l=by.get(q.id)||[];if(q.ctc>0){q.ctc-=dt;q.lc=g.t}q.pt=(q.pt||0)+dt;if(q.pt>2.4){q.pt=0;q.ph^=1}
  if(q.build)digging(g,q,dt);if(l.length){q.tk=(q.tk??R()*1.2)-dt;if(q.tk<=0){q.tk=1.2;g.lazy=true;think(g,q,l,R);g.lazy=false}}
  if(!q.path.length||l.every(m=>m.wi>=q.path.length)){if(!q.done){q.done=true;if(q.ord!=='dig'&&!q.build)q.ord='hold';q.re=0}q.re=(q.re||0)+dt;if(q.re>5&&q.ctc>0&&!q.build){q.re=0;const th=threat(g,q,center(g,q));if(Math.abs(Math.atan2(Math.sin(th-q.th),Math.cos(th-q.th)))>.8)assign(g,q)}}
  // fresh men arrive while the squad rests on ground it owns
  if(l.length&&l.length+g.men.filter(m=>m.q===q.id&&m.st==='down').length<q.full&&q.ctc<=0&&g.cash[q.s]>=6&&count(g,q.s)<capOf(g)+4){const c=center(g,q),h=w.hq[q.s];if(hyp(c.x-h.x,c.z-h.z)<17||g.site.some(t=>t.s===q.s&&['fob','barr','hq'].includes(t.k)&&hyp(t.x-c.x,t.z-c.z)<15)||g.pts.some((p,i)=>p.own===q.s&&!p.fight&&!isCut(g,q.s,i)&&hyp(c.x-w.points[i].x,c.z-w.points[i].z)<12)){q.rf=(q.rf||0)+dt;if(q.rf>5+(g.msn&&!g.msn.free?0:clamp((g.tick[q.s]-g.tick[1-q.s])/9,-2.5,7))){q.rf=0;g.cash[q.s]-=6;const have=l.map(m=>m.r),role=SQ[q.kind].men.find(r=>have.filter(k=>k===r).length<SQ[q.kind].men.filter(k=>k===r).length)||'r',m=addMan(g,q,role,hyp(c.x-h.x,c.z-h.z)<17?h.x:c.x+(q.s?6:-6),hyp(c.x-h.x,c.z-h.z)<17?h.z:c.z);m.wi=q.path.length;assign(g,q)}}}}
 const qs=new Map(g.sq.map(q=>[q.id,q]));
 const ord=(g.t*10|0)&1?g.men:g.men.slice().reverse();
 for(const m of ord){if(m.seen>0)m.seen-=dt;if(m.st==='ok'){const q=qs.get(m.q);if(q)soldier(g,m,q,dt)}
  else if(m.st==='under'){m.seen=0}else if(m.st==='pow')prisoner(g,m,dt);
  else if(m.st==='down'){m.at+=dt;m.dn-=dt*(m.by?.5:1);wounded(g,m,dt);if(m.dn<=0){m.st='dead';m.dn=40;m.a='hurt';m.at=0;m.die=1}}
  else{m.at+=dt;m.dn-=dt}}
 // nobody stands inside somebody else
 const ok=g.men.filter(m=>m.st==='ok'&&m.b<0&&m.task?.k!=='res');for(let i=0;i<ok.length;i++)for(let j=i+1;j<ok.length;j++){const a=ok[i],b=ok[j],x=b.x-a.x,z=b.z-a.z;if(x>.75||x<-.75||z>.75||z<-.75)continue;const d=hyp(x,z);if(d<.75){const k=(.75-d)*.22/(d||.1);a.x-=x*k;a.z-=z*k;b.x+=x*k;b.z+=z*k}}
 {let n=0;for(const m of g.men)if(m.st==='dead')n++;if(n>46){let k=n-46;for(const m of g.men)if(k&&m.st==='dead'&&m.dn>3){m.dn=3;k--}}}
 if(g.men.some(m=>m.st==='dead'&&m.dn<0))g.men=g.men.filter(m=>m.st!=='dead'||m.dn>=0);
 g.sq=g.sq.filter(q=>g.men.some(m=>m.q===q.id&&(m.st==='ok'||m.st==='down'||m.st==='under')));
 for(const v of g.veh.slice()){if(v.seen>0)v.seen-=dt;if(!v.gone){if(v.kind==='bird')bird(g,v,dt);else vehicle(g,v,dt)}if(v.kind!=='bird'&&v.hp<VEH[v.kind].hp&&hyp(v.x-w.hq[v.s].x,v.z-w.hq[v.s].z)<13)v.hp=Math.min(VEH[v.kind].hp,v.hp+dt*16)}
 for(let i=0;i<g.veh.length;i++)for(let j=i+1;j<g.veh.length;j++){const a=g.veh[i],b=g.veh[j],x=b.x-a.x,z=b.z-a.z,d=hyp(x,z);if(d<4.9&&a.kind!=='bird'&&b.kind!=='bird'){const k=Math.min(.16,(4.9-d)*.2),ux=d>.05?x/d:1,uz=d>.05?z/d:0;for(const [v,s] of [[a,-1],[b,1]]){if(v.trk>1e6)continue;const X=clamp(v.x+ux*k*s,3,W-3),Z=clamp(v.z+uz*k*s,3,H-3);if(w.block[ix(X,Z)]!==1){v.x=X;v.z=Z}}}}
 for(const n of g.gren.slice()){n.t-=dt;if(n.t<=0){g.gren.splice(g.gren.indexOf(n),1);const b=bldAt(w,n.x,n.z);if(n.mo){(g.burn||=[]).push({x:n.x,z:n.z,t:7,s:n.s,by:n.by});g.ev.push({k:'burn',x:n.x,z:n.z,t:7});if(g.hood)g.heat=Math.min(100,g.heat+3);if(b)for(const m of g.men)if(m.b===b.i&&m.st==='ok'){leave(g,m);const p=freeNear(w,m.x+(R()-.5)*9,m.z+(R()-.5)*9);m.task={k:'flee',x:p.x,z:p.z,t:2.4};const q=g.sq.find(q=>q.id===m.q);if(q)q.b=-1}continue}boom(g,n.x,n.z,3.3,105,n.s,'gren',0,n.by);if(b)for(const m of g.men)if(m.b===b.i&&m.st==='ok'&&R()<.3)hurt(g,m,50+R()*50,n.s,n.x,n.z,true)}}
 if(g.burn?.length)g.burn=g.burn.filter(b=>{for(const m of g.men)if((m.st==='ok'||m.st==='down')&&m.b<0&&hyp(m.x-b.x,m.z-b.z)<2.5){hurt(g,m,26*dt,b.s,b.x,b.z,false,b.by);m.sup=1;if(m.st==='ok'&&!m.task){const a=Math.atan2(m.x-b.x,m.z-b.z),p=freeNear(w,m.x+Math.sin(a)*4,m.z+Math.cos(a)*4);m.task={k:'flee',x:p.x,z:p.z,t:1.2}}}return(b.t-=dt)>0});
 for(const k of g.strike.slice()){k.t-=dt;if(k.t<=0){g.strike.splice(g.strike.indexOf(k),1);if(k.k==='fw')continue;if(k.k==='sm'){g.smoke.push({id:g.seq++,x:k.x,z:k.z,r:k.r||6.5,t:k.l||17});g.ev.push({k:'smoke',x:k.x,z:k.z,r:k.r||6.5})}else boom(g,clamp(k.x,1,W-1),clamp(k.z,1,H-1),k.r,k.p,k.s,k.ap?(k.ap===2?'mine':'ap'):'he',k.y||0,k.by)}}
 fuses(g,dt);if(!g.hood)tunnels(g,dt);if(g.hood)hoodTick(g,dt);sites(g,dt);baseRun(g,dt);g.dt=(g.dt||0)-dt;if(g.dt<=0){g.dt=.9;g.ds=1-(g.ds||0);danger(g,g.ds)}if(uses(g))supply(g,dt);else if(!g.md)convoy(g,dt);if(g.flag)caseRun(g,dt);if(!g.md)reserves(g,dt);else modeTick(g,dt);if(g.w.jobs)jobTick(g,dt);
 g.smoke=g.smoke.filter(s=>(s.t-=dt)>0);
 for(const f of g.fly.slice()){if(f.k)copter(g,f,dt);else droneTick(g,f,dt)}if(!g.hood)pilots(g,dt);
 // what each army can see
 g.look=(g.look||0)+dt;if(g.look>.4){g.look=0;for(let s=0;s<2;s++)if(g.intel[s]>g.t)for(const l of [g.men,g.veh])for(const m of l)if(m.s!==s&&m.st!=='dead')m.seen=1;const eyes=g.hood?[[],[],[]]:[[],[]];for(const m of g.men)if(m.st==='ok')eyes[m.s].push([m.x,m.z,m.y+1.7,m.r==='sn'?76:54]);for(const v of g.veh)eyes[v.s].push(v.kind==='bird'?[v.x,v.z,v.y+9,v.y>4?62:20]:[v.x,v.z,2.6,60]);for(const f of g.fly)eyes[f.s].push([f.x,f.z,f.y+9,40]);for(let s=0;s<2;s++)eyes[s].push([w.hq[s].x,w.hq[s].z,6,44]);if(g.hood)w.points.forEach((p,i)=>{const o=g.pts[i].own;if(o===0||o===1&&g.pvp)eyes[o].push([p.x,p.z,5,34])});for(const t of g.site)if(STR[t.k]&&t.s>=0)eyes[t.s].push([t.x,t.z,t.k==='tower'?8.5:4.5,t.k==='tower'?92:t.k==='radar'?70:t.k==='jam'?30:46]);
  const see=(e,x,z,y)=>{const l=g.pvp?(e.s<2?eyes[1-e.s]:eyes[0].concat(eyes[1])):g.hood?(e.s===0?eyes[1].concat(eyes[2]):eyes[0]):eyes[1-e.s];for(let i=0;i<l.length;i++){const o=l[i],d=hyp(o[0]-x,o[1]-z);if(d<(e.spot?82:o[3])&&(d<13||sight(w,o[0],o[1],o[2],x,z,y,g.smoke)))return true}return false};
  for(const m of g.men)if(m.st==='ok'||m.st==='down'){if(see(m,m.x,m.z,m.y+1.2))m.seen=2.4;m.spot=0}for(const v of g.veh){if(see(v,v.x,v.z,2))v.seen=2.4;v.spot=0}}
 // sectors
 w.points.forEach((c,i)=>{const p=g.pts[i],n=[0,0];for(const m of g.men)if(m.st==='ok'&&hyp(m.x-c.x,m.z-c.z)<11.5)n[m.s]++;p.fight=!!(n[0]&&n[1]);if(p.fight)return;const s=n[0]?0:n[1]?1:-1;if(s<0||s===p.own||!can(g,s,i)){p.bar=Math.max(0,p.bar-dt*.2);return}if(p.by!==s){p.by=s;p.bar=0}p.bar+=dt/(g.cfg.rules==='front'?15:7);if(p.bar>=1){if(p.own===1-s&&!g.msn)g.tick[1-s]=Math.max(0,g.tick[1-s]-3);{const m=g.men.find(m=>m.s===s&&m.st==='ok'&&hyp(m.x-c.x,m.z-c.z)<12);if(m){g['y'+s]=0;yell(g,m,'cheer')}}for(const m of g.men)if(m.s===s&&m.st==='ok'&&hyp(m.x-c.x,m.z-c.z)<12&&!m.task&&m.b<0&&R()<.4)m.task={k:'chr',t:1.4};g.ev.push({k:'cap',s,i,w:p.own});p.own=s;p.bar=0;taken(g,i);say(g,s,freshName(g,s),'cap')}});
 if(g.mode!=='story'&&g.cfg.rules==='front'&&g.result===null)for(let s=0;s<2;s++)if(g.pts.every(p=>p.own===s))g.result=s;
 if(g.mode!=='story'&&g.cfg.rules!=='base'&&!g.md){const a=g.pts.filter(p=>p.own===0).length,b=g.pts.filter(p=>p.own===1).length;drain(g,a,b,dt);for(let s=0;s<2;s++){if(!g.sq.some(q=>q.s===s)&&g.cash[s]<(g.pvp?3:30))g.tick[s]-=dt*(g.pvp?9:2);if(g.tick[s]<=0&&g.result===null){g.tick[s]=0;g.result=1-s}}}
 for(let s=0;s<2&&!g.md;s++)if(g.ai.on[s]){g.ai['n'+s]=(g.ai['n'+s]||0)-dt;if(g.ai['n'+s]<=0){g.ai['n'+s]=2.2;commander(g,s)}}routes(g);
 if(hook)hook(g,dt);
 if(g.ev.length>400)g.ev.splice(0,g.ev.length-200)}
/* holding everything breaks the other side fast, a narrow lead slowly */
/* on a front line a sector can only fall when the one before it has */
export const can=(g,s,i)=>!g.md&&(g.cfg.rules!=='front'||(s?i===g.pts.length-1||g.pts[i+1].own===1:i===0||g.pts[i-1].own===0));
export function drain(g,a,b,dt){if(vast(g.cfg.size))dt*=g.cfg.size==='g'?.5:.62;const k=(g.cfg.rules==='front'?[0,.05,.07,.11,.17,.3]:g.pts.length>3?[0,.07,.12,.18,.27,.42]:[0,.1,.2,.42])[Math.min(g.pts.length>3?5:3,Math.abs(a-b))];if(a>b)g.tick[1]=Math.max(0,g.tick[1]-dt*k);if(b>a)g.tick[0]=Math.max(0,g.tick[0]-dt*k);
 // after six minutes both armies tire, so no battle drags on
 const T0=vast(g.cfg.size)?1000:g.pts.length>3?540:360;if(g.t>T0)for(let s=0;s<2;s++)g.tick[s]=Math.max(0,g.tick[s]-dt*Math.min(.22,(g.t-T0)*.0006))}
/* ---- save and load ---- */
export function pack(g){const {w,ev,log,hist,dng,...o}=g;const muts=g.all||[];return JSON.parse(JSON.stringify({...o,men:g.men.map(({nd,hop,...m})=>m),muts,hp:w.blds.map(b=>Math.round(b.hp))}))}
export function unpack(o){const {muts,hp,...g}=o;g.w=build(g.cfg);for(const m of muts)apply(g.w,m);g.w.log=[];hp.forEach((h,i)=>g.w.blds[i].hp=h);g.all=muts;g.ev=[];g.log=[];for(const q of g.sq)if(!q.path.length)assign(g,q);return g}
export function flush(g){const l=g.log;g.log=[];if(g.mode==='online'){(g.hist||=[]).push(...l);g.total=g.hist.length;return l}(g.all||=[]).push(...l);if(g.all.length>900){const keep=g.all.filter(m=>m[0]!=='c'),c=g.all.filter(m=>m[0]==='c').slice(-150);g.all=keep.concat(c)}return l}
