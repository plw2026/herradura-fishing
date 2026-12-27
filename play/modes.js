// The five ways to play that are not a campaign: quick kills, a drone duel, one against one, a very big war, and holding out.
import {W,H,clamp,hyp,freeNear} from './world.js?v=p74';
import {addSquad,addVeh,orderSq,center,support,menOf,command} from './sim.js?v=p74';
import {STR,raise,fits} from './base.js?v=p74';
import {home,ME,ends} from './hood.js?v=p74';
import {launch} from './drones.js?v=p74';
import {field,fieldTick,duelField} from './pilot.js?v=p74';
const R=Math.random,pick=a=>a[R()*a.length|0];
export const isMode=r=>r==='tdm'||r==='sky';
/* what each man of the small teams does */
const SOLO=['sr','smg','ssn','smd','sgl'],PAIR=['pr','pmg','psn','pmd','pat'],HOODL=['hsh','hsg','hak','hmo','hdc','hak','hsh','hbg','hsg','hlk'];
export const SKY={drone:{price:18,cd:3},drop:{price:22,cd:6},hunt:{price:10,cd:2},smoke:{price:12,cd:14}};
/* the settings behind each card */
export const WAYS={war:['sky','conq','tdm','arena','surv'],hood:['tdm','conq','arena','surv']};
export const wayCfg=(w,hood,o={})=>({tdm:{rules:'tdm',n:+o.n||5,size:'s'},conq:{rules:'war',n:32,size:o.size||'l'},sky:{rules:'sky',size:'m'},arena:{rules:'tdm',n:5,size:'s'}})[w];
export function setupMode(g){const c=g.cfg,n=c.n||5;g.md={r:c.rules,n,sc:[0,0],left:c.rules==='sky'?420:n>5?540:360,goal:c.rules==='sky'?80:n>5?50:25,slot:[[],[]],due:[[],[]]};g.md.max=g.md.left;g.tick=[100,100].concat(g.hood?[100]:[]);
 if(g.hood){g.pvp=1;g.heat=0;g.gave={}}if(c.rules==='tdm'){g.cap=n*2+8;const L=g.hood?HOODL.slice(0,n):n>5?PAIR:SOLO;for(const s of [0,1])L.forEach((k,i)=>{g.md.slot[s][i]={k,no:1+L.slice(0,i).filter(x=>x===k).length};put(g,s,i,true)});g.cash=[0,0].concat(g.hood?[0]:[])}
 else{g.cap=40;g.cash=[45,45];g.mast=[3,3];g.dk=[0,0];for(const s of [0,1]){const h=g.w.hq[s],d=s?-1:1;for(const [i,z] of [-30,0,30].entries()){let ok=0;for(let k=0;k<90&&!ok;k++){const a=k*2.4,r=Math.sqrt(k)*2.1,x=clamp(h.x+d*(16+(i===1?14:0))+Math.cos(a)*r,12,W-12),z1=clamp(h.z+z+Math.sin(a)*r,14,H-14);if(fits(g,s,'mast',x,z1)){raise(g,s,'mast',x,z1);ok=1}}}
   for(const z of [-9,0,9]){const q=addSquad(g,s,'dro',h.x+d*7,clamp(h.z+z,6,H-6));q.ord='hold'}const l=g.site.filter(t=>t.k==='mast'&&t.s===s);l.forEach((t,i)=>{const p=freeNear(g.w,t.x+d*7,t.z+4),q=addSquad(g,s,i===1?'mg':'rifle',p.x,p.z);orderSq(g,q,p.x,p.z,'hold',true)})}g.mast=[0,1].map(s=>g.site.filter(t=>t.k==='mast'&&t.s===s).length);if(!g.hood){if(g.mode!=='online')field(g);else if(c.rules==='sky')duelField(g)}}}
/* a man comes back a few seconds after he falls */
function put(g,s,i,first){const S=g.md.slot[s][i],h=g.w.hq[s],d=s?-1:1,n=g.md.slot[s].length||5,z=(i-(n-1)/2)*4.5;let x=h.x+d*(first?14:3),q0=h.z+z;if(!first){let b=-1;for(const [a,c] of [[h.x+d*3,h.z],[h.x+d*10,14],[h.x+d*10,H-14]]){let near=99;for(const m of g.men)if(m.s!==s&&m.st==='ok')near=Math.min(near,hyp(m.x-a,m.z-c));if(near>b){b=near;x=a;q0=c+z*.4}}}const p=freeNear(g.w,clamp(x,5,W-5),clamp(q0,5,H-5)),q=addSquad(g,s,S.k,p.x,p.z);q.slot=i+1;q.no=S.no;q.full=1;if(!first)g.ev.push({k:'back',s,x:p.x,z:p.z,q:q.id})}
const alive=(g,q)=>g.men.some(m=>m.q===q.id&&(m.st==='ok'||m.st==='down'));
export function modeTick(g,dt){const M=g.md;M.left-=dt;
 if(M.r==='tdm'){for(const s of [0,1]){M.sc[s]=g.lost[1-s];g.cash[s]=Math.min(400,g.cash[s]+dt*(g.hood?.02:.35)+Math.max(0,M.sc[s]-(M['p'+s]||0))*(g.hood?1.2:11));M['p'+s]=M.sc[s];M.slot[s].forEach((S,i)=>{if(g.sq.some(q=>q.s===s&&q.slot===i+1&&alive(g,q))){M.due[s][i]=0;return}M.due[s][i]=(M.due[s][i]||0)+dt;if(M.due[s][i]>7){M.due[s][i]=0;put(g,s,i)}})}
  const tie=M.left<=0&&M.sc[0]===M.sc[1];for(const s of [0,1])if(g.result===null&&(M.sc[s]>=M.goal||M.left<=0&&!tie&&M.sc[s]>M.sc[1-s]))g.result=s}
 else{if(M.fly===1)fieldTick(g,dt);const K=M.fly?50:1;if(M.fly){const L=g.level;if(M.fly===1)g.cash[1]=Math.min(160,g.cash[1]+dt*[0,1.4,2.8][L]);for(const s of [0,1]){let h=0;for(const t of g.site)if(t.k==='mast'&&t.s===s)h+=t.hp;const p=M['h'+s];if(p!==undefined&&p>h)M.sc[1-s]+=Math.round(p-h);M['h'+s]=h}}for(const s of [0,1]){g.cash[s]=Math.min(160,g.cash[s]+dt*(2.6+(g.human[s]?0:[-1,-.2,.7][g.level])))}const n=[0,1].map(s=>g.site.filter(t=>t.k==='mast'&&t.s===s).length);for(const s of [0,1]){if(n[s]<g.mast[s]){M.sc[1-s]+=(M.fly?0:10)*(g.mast[s]-n[s]);g.mast[s]=n[s]}}
  for(const s of [0,1]){const v=g.lost[1-s]+(g.dk?.[s]||0);M.sc[s]+=(v-(M['v'+s]||0))*K;M['v'+s]=v}
  for(const s of [0,1])if(g.result===null&&(!n[1-s]||M.sc[s]>=M.goal||M.left<=0&&M.sc[s]>M.sc[1-s]))g.result=s}
 for(const s of [0,1])if(g.ai.on[s]||M.fly&&(!s||M.fly===2)){M['a'+s]=(M['a'+s]??1)-dt;if(M['a'+s]<=0){if(M.r==='tdm'){M['a'+s]=1.4+R();brawl(g,s)}else{M['a'+s]=.8;sky(g,s,!g.ai.on[s])}}}}
/* they hunt in the open, from the side when they can, and go back when hurt */
function brawl(g,s){const F=g.men.filter(m=>m.s===1-s&&m.st==='ok');if(!F.length)return;for(const q of g.sq){if(q.s!==s)continue;const l=menOf(g,q);if(!l.length)continue;const c=center(g,q),hp=l.reduce((a,m)=>a+m.hp,0)/l.length;if(q.ctc>0&&hp>38&&R()<.72)continue;if(q.path.length&&R()<.7)continue;
  if(hp<34&&R()<.7){const h=g.w.hq[s];orderSq(g,q,c.x+(h.x-c.x)*.35,c.z+(h.z-c.z)*.35,'move');continue}
  let e=null,b=1e9;for(const m of F){const d=hyp(m.x-c.x,m.z-c.z)+R()*26-(m.seen>0?14:0);if(d<b){b=d;e=m}}const far=q.kind==='ssn'||q.kind==='psn'||q.kind==='hlk',cl=q.kind==='hsg'||q.kind==='hmo',r=far?34:cl?11:20,a=Math.atan2(c.x-e.x,c.z-e.z)+(R()-.5)*(g.level?1.9:.9),d=hyp(e.x-c.x,e.z-c.z);if(d<r*1.15&&e.seen>0&&R()<.6)continue;const p=freeNear(g.w,clamp(e.x+Math.sin(a)*r,4,W-4),clamp(e.z+Math.cos(a)*r,4,H-4));orderSq(g,q,p.x,p.z,'move')}
 if(!g.hood&&g.level>0&&R()<.16*g.level){const e=pick(F.filter(m=>m.seen>0));if(e)support(g,s,pick(['drone','drop','smoke']),e.x,e.z)}}
/* the other drone commander */
function sky(g,s,guard){const L=g.level,in1=g.fly.find(f=>!f.k&&f.s!==s&&!f.lost&&f.m!=='hunt'&&f.t>.6&&!g.fly.some(h=>h.m==='hunt'&&h.s===s&&h.tg===f.id));if(in1&&R()<[.07,.15,.28][L]&&support(g,s,'hunt',in1.x,in1.z)||guard)return;if(R()>[.22,.42,.7][L]*(g.md.fly?1.4:1))return;const T=g.site.filter(t=>t.k==='mast'&&t.s===1-s);const m=pick(g.men.filter(m=>m.s===1-s&&m.st==='ok'&&m.r==='dr'))||pick(g.men.filter(m=>m.s===1-s&&m.st==='ok'));if(R()<.72&&T.length){const t=T.sort((a,b)=>a.hp-b.hp)[R()<.6?0:R()*T.length|0];support(g,s,'drone',t.x,t.z)}else if(m)support(g,s,R()<.5?'drop':'drone',m.x,m.z)}
/* the big one: more men, more iron, from the first minute */
export function bigWar(g){const n=g.cfg.n||32;for(let s=0;s<2;s++){const h=g.w.hq[s],d=s?-1:1;let i=0;const K=['rifle','at','inf','eng','sniper','hvy','rifle','medic'];while(g.men.filter(m=>m.s===s).length<n&&i<K.length){const z=clamp(h.z+(i%2?1:-1)*(22+(i>>1)*13),8,H-8);addSquad(g,s,K[i],h.x+d*(12+(i%3)*5),z);i++}const v=g.cfg.nat?.[s]==='reb'?['tech','tech']:['tank','aa'];v.forEach((k,j)=>addVeh(g,s,k,h.x+d*10,clamp(h.z+(j?-1:1)*15,8,H-8)))}g.cash=[180,180]}
