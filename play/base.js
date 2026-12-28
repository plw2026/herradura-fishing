// What an army builds behind and at the front: each piece costs supplies, does one clear job and can be blown up.
import {W,H,STRUCT,clamp,hyp,PI,ix,sight,freeNear,apply,huge} from './world.js?v=p89';
import {digs,SQ,VEH,SUP,shellHit,menOf,center,mutate,say,plan,aimAt} from './sim.js?v=p89';
export const STR={hq:{price:0,hp:2600,w:200,max:1},barr:{price:70,hp:640,w:40,max:2},fact:{price:110,hp:820,w:54,max:2},depot:{price:60,hp:480,w:30,max:3},radar:{price:80,hp:380,w:34,max:1},fob:{price:85,hp:560,w:34,max:2},tower:{price:25,hp:190,w:14,max:4},jam:{price:40,hp:210,w:16,max:2},bunker:{price:60,hp:950,w:36,max:5},mast:{price:0,hp:520,w:0,max:9}};
export const has=(g,s,k)=>g.site.filter(t=>t.s===s&&t.k===k).length;
const war=g=>g.cfg.rules==='base';
/* in a base war armour needs a factory and heavy support a radar; elsewhere those only make things cheaper and faster */
export const need=(g,s,k)=>!war(g)?'':VEH[k]&&k!=='sup'&&k!=='tech'&&!has(g,s,'fact')?'fact':['arty','air','grad','heli','assault'].includes(k)&&!has(g,s,'radar')?'radar':'';
export const price=(g,s,k)=>{const p=((SQ[k]||VEH[k]||SUP[k])?.price||0)*(SQ[k]&&g.cfg.nat?.[s]==='reb'?.72:1),n=SQ[k]?has(g,s,'barr'):VEH[k]?has(g,s,'fact')-(war(g)?1:0):0;return Math.round(p*(1-.15*clamp(n,0,2)))};
export const wait=(g,s,c)=>c*(has(g,s,'radar')?.65:1);
export const face=s=>s?PI:0;
export function fits(g,s,k,x,z){const [hx,hz]=STRUCT[k]||[1,1],w=g.w,m=1;if(!STR[k]||x<hx+2||z<hz+2||x>W-hx-2||z>H-hz-2)return false;for(let a=-hx-m;a<=hx+m;a+=.9)for(let b=-hz-m;b<=hz+m;b+=.9){const i=ix(x+a,z+b);if(w.block[i]||w.wet[i]||w.td[clamp((x+a)*2|0,0,W*2-1)+clamp((z+b)*2|0,0,H*2-1)*W*2]<1.4)return false}
 if(w.points.some(p=>hyp(p.x-x,p.z-z)<hx+3)||hyp(w.hq[1-s].x-x,w.hq[1-s].z-z)<48)return false;
 return !g.site.some(t=>STR[t.k]?hyp(t.x-x,t.z-z)<hx+(STRUCT[t.k][0])+1.2:hyp(t.x-x,t.z-z)<hx+2)&&!g.men.some(m=>m.s!==s&&m.st==='ok'&&m.seen>0&&hyp(m.x-x,m.z-z)<16)}
export function raise(g,s,k,x,z){const a=face(s),r1=v=>Math.round(v*10)/10,w=g.w,[hx,hz]=STRUCT[k];x=r1(x);z=r1(z);for(const t of w.trees)if(!t.fell&&Math.abs(t.x-x)<hx+1&&Math.abs(t.z-z)<hz+1)mutate(g,['f',t.i,.1]);w.fences.forEach((f,i)=>{if(!w.fgone[i]&&Math.abs(f[0]-x)<hx+2&&Math.abs(f[1]-z)<hz+2)mutate(g,['h',i])});
 mutate(g,['p',k,x,z,a,s]);const t={id:g.seq++,k,s,x,z,a,hp:STR[k].hp,cd:0,pi:w.props.length-1};g.site.push(t);for(const m of g.men)if(m.st!=='dead'&&m.b<0&&w.block[ix(m.x,m.z)]===1){const p=freeNear(w,m.x,m.z);m.x=p.x;m.z=p.z}return t}
export function hurtStr(g,t,n,s,by){if(!STR[t.k])return;t.hp-=n;t.hot=g.t;if(t.hp>0){if(g.t>(g['al'+t.s]||0)&&s!==t.s){g['al'+t.s]=g.t+9;g.ev.push({k:'alarm',s:t.s,w:t.k,x:t.x,z:t.z})}return}
 const i=g.site.indexOf(t);if(i<0)return;g.site.splice(i,1);mutate(g,['x',t.pi]);g.ev.push({k:'razed',s:t.s,w:t.k,x:t.x,z:t.z});g.ev.push({k:'boom',x:t.x,z:t.z,y:1,r:6.5,kind:'veh'});if(s!==t.s){g.kills[s]+=2;g.cash[s]=Math.min(400,g.cash[s]+15)}g.tick[t.s]=Math.max(0,g.tick[t.s]-(t.k==='tower'||t.k==='jam'?1:4))}
/* new men arrive at the most forward post that is not under fire */
export function spawnAt(g,s,veh){const h=g.w.hq[s],e=g.w.hq[1-s],ok=t=>t.s===s&&(t.k==='fob'||t.k===(veh?'fact':'barr'))&&!g.men.some(m=>m.s!==s&&m.st==='ok'&&hyp(m.x-t.x,m.z-t.z)<22);let b=null,bd=hyp(h.x-e.x,h.z-e.z)-4;for(const t of g.site)if(ok(t)){const d=hyp(t.x-e.x,t.z-e.z);if(d<bd){bd=d;b=t}}
 if(huge(g.cfg.size)&&g.w.points){let p0=null;g.w.points.forEach((p,i)=>{const o=g.pts[i];if(!o||o.own!==s||o.fight||g.men.some(m=>m.s!==s&&m.st==='ok'&&hyp(m.x-p.x,m.z-p.z)<70))return;const d=hyp(p.x-e.x,p.z-e.z);if(d<bd){bd=d;p0=p}});if(p0){const q=freeNear(g.w,clamp(p0.x+(s?1:-1)*10,6,W-6),p0.z,veh);return{x:q.x,z:q.z,fwd:1}}}
 return b?{x:b.x+(s?-1:1)*(STRUCT[b.k][0]+2.5),z:b.z,fwd:1}:{x:h.x+(s?-1:1)*(war(g)?9:2),z:h.z}}
/* once per step: guns in bunkers, healing, repairs, income, radar */
export function run(g,dt){for(const t of g.site){if(!STR[t.k])continue;
  if(t.k==='bunker'||t.k==='hq'){t.cd-=dt;if(t.cd<=0)aimAt(g,t,t.k==='bunker'?54:44,t.k==='bunker'?.42:.6)}
  else if(t.k==='depot')g.cash[t.s]=Math.min(400,g.cash[t.s]+dt*.36);
  if(t.k==='fob'||t.k==='barr'||t.k==='hq')for(const m of g.men)if(m.s===t.s&&m.st==='ok'&&hyp(m.x-t.x,m.z-t.z)<12){m.hp=Math.min(100,m.hp+dt*3.4);m.bl=Math.max(0,(m.bl||0)-dt*.05)}
  if(t.k==='fact')for(const v of g.veh)if(v.s===t.s&&hyp(v.x-t.x,v.z-t.z)<14)v.hp=Math.min(VEH[v.kind].hp,v.hp+dt*18);
  if(t.k==='radar'){t.cd-=dt;if(t.cd<=0){t.cd=26;g.intel[t.s]=Math.max(g.intel[t.s],g.t+3.4);g.ev.push({k:'ping',s:t.s,x:t.x,z:t.z})}}
  // anyone may mend what is damaged, engineers best
  if(t.hp<STR[t.k].hp&&g.t-(t.hot||-99)>6)for(const m of g.men)if(m.s===t.s&&m.st==='ok'&&m.r==='en'&&!m.task&&hyp(m.x-t.x,m.z-t.z)<9)t.hp=Math.min(STR[t.k].hp,t.hp+dt*7)}
 if(war(g)&&!g.msn)for(let s=0;s<2;s++){const h=g.site.find(t=>t.s===s&&t.k==='hq');g.tick[s]=h?Math.max(1,100*h.hp/STR.hq.hp):0;if(!h&&g.result===null)g.result=1-s}
 // whoever holds more of the map brings up his guns and shells the other base
 if(war(g)&&!g.msn&&g.t>60){g.sg=(g.sg??30)-dt;if(g.sg<=0){g.sg=27;const a=g.pts.filter(p=>p.own===0).length,b=g.pts.filter(p=>p.own===1).length,s=a>b?0:b>a?1:-1;if(s>=0){const l=g.site.filter(t=>t.s===1-s&&STR[t.k]).sort((p,q)=>(p.k==='hq')-(q.k==='hq')||q.hp-p.hp);const t=l[(Math.random()*Math.min(l.length,g.t>300?l.length:2))|0];if(t){const n=2+Math.abs(a-b)*2;g.ev.push({k:'siege',s,x:t.x,z:t.z});for(let i=0;i<n;i++)g.strike.push({k:'sh',s,x:t.x+(Math.random()-.5)*11,z:t.z+(Math.random()-.5)*11,t:3.4+i*.7+Math.random()*.3,r:4.4,p:120})}}}}}
/* the enemy commander also builds */
export function aiBuild(g,s,A,mine){if(g.cfg.size===undefined||g.cfg.size==='s'||g.t<(A.bt||0))return false;A.bt=g.t+[15,9,6][g.level];const L=g.level,h=g.w.hq[s],D=s?-1:1,q=mine.find(q=>digs(q.kind)&&!q.build&&q.ctc<=0);
 const list=war(g)?['depot','fact','bunker','barr','radar','jam','depot','fob','bunker','tower','bunker']:['fob','bunker','depot','barr'];const cnt={};let k=null;for(const i of list){cnt[i]=(cnt[i]||0)+1;if(has(g,s,i)<cnt[i]){k=i;break}}if(!k||!war(g)&&g.t<50)return false;
 if(!q){A.eng=1;return false}if(g.cash[s]<STR[k].price+8)return A.sv=k;A.sv=null;
 for(let i=0;i<26;i++){let x,z;const P=g.w.points.filter((p,i)=>g.pts[i].own===s&&!g.pts[i].fight);if((k==='fob'||k==='bunker'&&(!war(g)||i%2))&&P.length){const p=P[(Math.random()*P.length)|0];x=p.x-D*(5+Math.random()*9);z=p.z+(Math.random()-.5)*26}else{x=h.x+D*(k==='bunker'||k==='tower'||k==='jam'?16+Math.random()*12:-4+Math.random()*24);z=h.z+(Math.random()-.5)*46}if(fits(g,s,k,x,z)&&plan(g,s,[q.id],[[x,z,0]],k))return true}return false}
