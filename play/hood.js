// The street side: crews with invented names, five guys and their skills, money from every corner, and police who come when it gets loud.
import {W,H,hyp,clamp,route,freeNear,bldAt} from './world.js?v=p4';
import {addSquad,addVeh,orderSq,command,center,menOf,VEH,hitBy,bangAt} from './sim.js?v=p4';
import {NAT} from './nations.js?v=p4';
const S=t=>t.split(',');
/* every crew here is invented. The player can also type a name of his own */
export const CREWS=[['Canal Street Foxes','#ff8a2b','F'],['Ninth Avenue Ghosts','#e9edf2','9'],['Mango Lane Mob','#ffd02e','M'],['Railyard Ravens','#a86bff','R'],['Los del Puente','#28c76f','P'],['Copper Hill Wolves','#e0703a','W'],['Night Laundry Crew','#38c6ff','N'],['Tin Roof Boys','#c9d23a','T'],['Los Relámpagos','#ffe14a','L'],['Harbor Side Eels','#19b8a6','H'],['Velvet Hammers','#e0459b','V'],['Pier Eleven','#5f9bff','11'],['Brickyard Boys','#ff5d5d','B'],['La Cuadra Norte','#7ed957','C'],['Sunset Scorpions','#ff6f91','S'],['Dead End Elm','#d7a13b','E']];
const FIRST=S('Nico,Tavo,Dre,Memo,Jojo,Rico,Marlon,Chepe,Trey,Beto,Malik,Pana,Curtis,Luisito,Dex,Moncho,Andre,Flaco,Kev,Toño,Rome,Chucho,Terrell,Goyo,Wilo,Ty,Güero,Marcus,Pipe,Jamal,Vince,Nando,Boogie,Ñoño,Quincy,Paco,Lenny,Darnell,Kike Jr,Omar,Bibi,Junior,Tito,Shawn,Lalo'),COPS=S('Miller,Hayes,Ortega,Brooks,Santos,Walsh,Diaz,Turner,Kowalski,Reyes,Grant,Lopez,Bennett,Cole,Vargas,Flynn');
const dark=(h,k)=>{const n=parseInt(h.slice(1),16);return((n>>16)*k|0)<<16|((n>>8&255)*k|0)<<8|(n&255)*k|0};
/* a crew becomes an army the rest of the game understands */
export function crew(id,name,col,mark){NAT[id]={t:[name,name],col,dark:'#0b1a22c9',hex:parseInt(col.slice(1),16),band:parseInt(col.slice(1),16),lang:'es',cars:{tank:'SUV',ifv:'SUV',truck:'Van',heli:'Heli',assault:'Van',cop:'Car',ride:'Car'},call:S('A,B,C,D,E,F,G,H,I,J,K,L,M,N,O,P,Q,R,S,T'),sur:FIRST,crew:1,mark:mark||name[0].toUpperCase(),coat:dark(col,.55)};return id}
crew('cr0',...CREWS[0]);crew('cr1',...CREWS[3]);NAT.cop={t:['Police','Policía'],col:'#7fb4ff',dark:'#0b1a22c9',hex:0x7fb4ff,band:0xd8b24a,lang:'en',cars:{cop:'Patrol car',truck:'Van',ride:'Car',tank:'Van',ifv:'Van'},call:S('Unit 1,Unit 2,Unit 3,Unit 4,Unit 5,Unit 6,Unit 7,Unit 8'),sur:COPS,crew:1,mark:'★',coat:0x1a2740};
export const ME=['hsh','hsg','hak','hmo','hdc','hbg','hlk'],LOUD={r:.27,sg:.6,ak:.4,sn:.8,mo:.22,bg:.38,md:.25,bs:.4};
/* your five: always a full hand of skills */
export const FIVE=['hsh','hsg','hak','hmo','hdc'];
export function home(g,vets,n=5){const h=g.w.hq[0],v=(vets||[]).slice(0,8),l=v.map(q=>q.kind).filter(k=>ME.includes(k));for(const k of FIVE)if(l.length<n&&!l.includes(k))l.push(k);while(l.length<n)l.push('hsh');l.forEach((k,i)=>{const p=freeNear(g.w,h.x+4+(i%4)*2.4,h.z+(i>>2)*2.4-1.2),q=addSquad(g,0,k,p.x,p.z),m=g.men.at(-1);if(v[i]){m.n=v[i].n;m.k=v[i].k||0;m.v=v[i].i}q.name=m.n})}
export const rivals=(g,k,x,z,fix=1)=>{const p=freeNear(g.w,x,z),q=addSquad(g,1,k,p.x,p.z);orderSq(g,q,p.x,p.z,'hold',true);q.fixed=fix;return q};
const alive=(g,s)=>g.men.filter(m=>m.s===s&&m.st==='ok').length;
/* ---- the police ---- */
const ends=w=>[...w.Z.flatMap(z=>[[4,z],[W-4,z]]),...w.X.flatMap(x=>[[x,4],[x,H-4]])];
function dispatch(g,n){const P=g.pd,w=g.w,t=g.noise;if(!t)return;const e=ends(w).map(p=>[hyp(p[0]-t.x,p[1]-t.z),p]).filter(p=>p[0]>38).sort((a,b)=>a[0]-b[0]);const [,p]=e[(P.n++)%Math.min(2,e.length)]||e[0];const v=addVeh(g,2,'cop',p[0],p[1]);v.swat=n>=3;const r=route(w,v.x,v.z,t.x,t.z,true);v.path=r;v.end=p;v.to={x:t.x,z:t.z};g.ev.push({k:'cops',n,x:p[0],z:p[1]})}
function police(g,dt){const P=g.pd||={lv:0,n:0,cd:0,quiet:0};P.cd-=dt;const T=g.t;
 g.quiet=T-(g.noise?.t??-99);if(g.quiet>4)g.heat=Math.max(0,g.heat-dt*(g.quiet>14?3.4:1.9)*(g.calm>T?3:1));
 const want=g.nocops?0:g.heat>=94?3:g.heat>=68?2:g.heat>=36?1:0;if(want>P.lv&&P.cd<=0&&g.men.filter(m=>m.s===2&&m.st==='ok').length<9){P.lv=want;P.cd=22;dispatch(g,want);if(want===2)dispatch(g,1)}
 for(const v of g.veh.slice()){if(v.kind!=='cop')continue;const d=v.to?hyp(v.x-v.to.x,v.z-v.to.z):0;
  if(!v.out&&(!v.path.length||d<17)){v.out=1;v.path=[];const n=v.swat?['hsw']:['hcp'];for(const k of n){const p=freeNear(g.w,v.x+Math.cos(v.f)*2.4,v.z-Math.sin(v.f)*2.4),q=addSquad(g,2,k,p.x,p.z);q.car=v.id;orderSq(g,q,v.to.x,v.to.z,'move',false)}}
  if(v.go&&!v.path.length&&hyp(v.x-v.end[0],v.z-v.end[1])<9){g.veh.splice(g.veh.indexOf(v),1)}}
 const cops=g.sq.filter(q=>q.s===2);if(!cops.length&&!g.veh.some(v=>v.kind==='cop')){if(g.heat<30)P.lv=0;P.quiet=0;return}
 P.quiet=g.heat<14&&g.quiet>7?P.quiet+dt:0;
 for(const q of cops){const c=center(g,q);if(P.quiet>5){const v=g.veh.find(v=>v.id===q.car),t=v||{x:ends(g.w)[0][0],z:ends(g.w)[0][1]};if(!q.lv){q.lv=1;orderSq(g,q,t.x+2,t.z+2,'move',false)}if(hyp(c.x-t.x,c.z-t.z)<6||P.quiet>34){g.men=g.men.filter(m=>m.q!==q.id||m.st==='dead');if(v&&!v.go&&!g.sq.some(k=>k!==q&&k.car===v.id&&menOf(g,k).length)){v.go=1;v.path=route(g.w,v.x,v.z,v.end[0],v.end[1],true)}}}
  else{q.lv=0;if(q.ctc<=0&&g.noise&&(q.nt||0)<g.noise.t-1&&T>(q.rt||0)){q.rt=T+4;q.nt=g.noise.t;orderSq(g,q,g.noise.x+(q.id%5-2)*1.6,g.noise.z+(q.id%3-1)*2,'move',false)}}}
 // a man on the ground with an officer over him is gone
 for(const m of g.men)if(m.s===0&&m.st==='down'){const o=g.men.find(o=>o.s===2&&o.st==='ok'&&hyp(o.x-m.x,o.z-m.z)<2.6);if(o){m.ar=(m.ar||0)+dt;if(m.ar>2.4){m.st='dead';m.dn=-1;g.jail=(g.jail||0)+1;g.ev.push({k:'jail',n:m.n,x:m.x,z:m.z})}}else{m.ar=0;const c=g.men.find(o=>o.s===2&&o.st==='ok'&&!g.sq.find(q=>q.id===o.q)?.ctc&&hyp(o.x-m.x,o.z-m.z)<20);if(c){const q=g.sq.find(q=>q.id===c.q);if(q&&T>(q.rt||0)){q.rt=T+5;orderSq(g,q,m.x,m.z,'move',false)}}}}}
/* ---- your car comes down the street with two men at the windows ---- */
function rides(g,dt){for(const v of g.veh.slice()){if(v.kind!=='ride')continue;v.cd-=dt;if(v.cd<=0){v.cd=.16;let T=null,b=27;for(const e of g.men)if(e.s!==v.s&&e.s!==2&&e.st==='ok'&&e.b<0){const d=hyp(e.x-v.x,e.z-v.z);if(d<b){b=d;T=e}}if(T)hitBy(g,v,T,.30-b*.006,34)}if(!v.path.length)g.veh.splice(g.veh.indexOf(v),1)}}
/* ---- orders only the street knows ---- */
export function street(g,s,c){const pay=n=>{if(g.cash[s]<n)return false;g.cash[s]-=n;return true};
 if(c.k==='keep'){const o=g.offer;if(!o||s!==0)return false;const p=g.w.points[o.i];for(const i of (c.pick||[]).slice(0,2)){const e=o.l[i];if(!e)continue;const a=freeNear(g.w,p.x+(i-1)*1.6,p.z+1.5),q=addSquad(g,0,e.kind,a.x,a.z),m=g.men.at(-1);m.n=q.name=e.n;m.k=e.k;g.join=(g.join||0)+1;g.ev.push({k:'joined',n:e.n,x:a.x,z:a.z,i:m.id})}g.offer=null;return true}
 if(c.k==='hood'){if((g.cd[s]['h'+c.u]||0)>g.t)return false;const w=g.w;
  if(c.u==='ride'){const zs=w.Z.slice().sort((a,b)=>Math.abs(a-c.z)-Math.abs(b-c.z)),z=zs[0],a=c.x>W/2;if(!pay(6))return false;const v=addVeh(g,s,'ride',a?4:W-4,z);v.path=route(w,v.x,v.z,a?W-4:4,z,true);v.cd=.5;g.cd[s].hride=g.t+45;g.ev.push({k:'ride',s,x:v.x,z:v.z})}
  else if(c.u==='party'){if(!pay(3))return false;const p=freeNear(w,c.x,c.z);g.cd[s].hparty=g.t+35;g.noise={x:p.x,z:p.z,t:g.t+9};g.fx=g.t+9;for(let i=0;i<9;i++)g.strike.push({k:'fw',s,x:p.x,z:p.z,t:.4+i*.9+Math.random()*.4});for(const q of g.sq)if(q.s===2){q.rt=0;q.nt=0;q.ctc=0}}
  else if(c.u==='bribe'){if(!pay(9))return false;g.cd[s].hbribe=g.t+80;g.heat=Math.max(0,g.heat-55);g.calm=g.t+20;g.ev.push({k:'bribe'})}
  else return false;return true}
 return false}
/* who among the beaten would come with you */
function offer(g,i){const p=g.w.points[i],l=[];for(const m of g.men.filter(m=>m.s===1&&(m.st==='down'||m.st==='pow')&&hyp(m.x-p.x,m.z-p.z)<30).slice(0,3)){l.push({n:m.n,k:m.k||0,kind:{r:'hsh',sg:'hsg',ak:'hak',mo:'hmo',md:'hdc',bg:'hbg',sn:'hlk',bs:'hbg'}[m.r]||'hsh'});m.st='dead';m.dn=-1}
 const pool=['hsh','hbg','hak','hlk','hsg','hdc','hmo'].sort(()=>Math.random()-.5);while(l.length<3){const n=FIRST[(Math.random()*FIRST.length)|0];if(!l.some(e=>e.n===n)&&!g.men.some(m=>m.n===n))l.push({n,k:(Math.random()*4)|0,kind:pool.pop()})}g.offer={i,l,t:g.t};g.ev.push({k:'offer',i})}
/* ---- a tenth of a second in the hood ---- */
export function hoodTick(g,dt=.1){police(g,dt);rides(g,dt);
 g.pts.forEach((p,i)=>{const was=g.po?.[i];if(was!==undefined&&was!==0&&p.own===0&&!g.gave?.[i]&&g.mode!=='online'){(g.gave||={})[i]=1;offer(g,i)}if(was===0&&p.own===1&&g.msn)g.msn.lost=1});g.po=g.pts.map(p=>p.own);
 for(const k of g.strike)if(k.k==='fw'&&k.t<=.11&&!k.d){k.d=1;g.ev.push({k:'fw',x:k.x+(Math.random()-.5)*5,z:k.z+(Math.random()-.5)*5,y:9+Math.random()*7})}
 // rivals who want their corner back
 const A=g.rv;if(A&&g.t>A.t&&alive(g,1)<A.max){A.t=g.t+A.gap*(.85+Math.random()*.3);const l=g.w.points.map((p,i)=>[p,i]).filter(([p,i])=>g.pts[i].own===0);if(l.length){const h=g.w.hq[1];l.sort((a,b)=>hyp(a[0].x-h.x,a[0].z-h.z)-hyp(b[0].x-h.x,b[0].z-h.z));const [p,i]=l[(Math.random()*Math.min(2,l.length))|0],k=A.n%3===2&&g.level?'hr4':'hr3';A.n++;const q=addSquad(g,1,k,h.x-2,h.z);orderSq(g,q,p.x+Math.random()*4-2,p.z+Math.random()*4-2,'move',false);g.ev.push({k:'push',s:1,i})}}}
export const pickRival=(mine)=>{const l=CREWS.filter(c=>c[0]!==mine[0]&&c[1]!==mine[1]);return l[(Math.random()*l.length)|0]};
/* ---- levels ---- */
const P=(g,i)=>g.w.points[i],start=(g,vets,o={})=>{g.hood=1;g.heat=0;g.cap=16;g.cash=[o.cash??12,0,0];home(g,vets,o.n||5);g.pts.forEach((p,i)=>p.own=(o.mine||[0]).includes(i)?0:1);g.gave={};for(const i of o.mine||[0])g.gave[i]=1};
const guard=(g,i,list,sp=4)=>list.forEach((k,j)=>{const p=P(g,i),a=j*2.4;rivals(g,k,p.x+Math.cos(a)*sp*(j?1:.2),p.z+Math.sin(a)*sp*(j?1:.2))});
export const HOOD=[
{id:40,hood:1,light:'dusk',seed:11,pts:[[0,1],[0,0]],par:{m:2,h:1},t:['Your corner','Tu esquina'],b:['Five friends and one corner. The crew up the street says it is theirs too. Go and tell them it is not.','Cinco amigos y una esquina. El grupo de más arriba dice que también es suya. Ve y diles que no.'],lose:['All your guys go down.','Caen todos tus muchachos.'],
 start(g){start(g,g.vets);guard(g,1,['hr3']);if(g.level)rivals(g,'hr2',P(g,1).x+9,P(g,1).z+6)},
 goals:[{t:['Take the corner up the street','Toma la esquina de más arriba'],at:g=>P(g,1),ok:g=>g.pts[1].own===0},{t:['Pick who joins you, then hold both corners','Elige quién se une y defiende las dos esquinas'],at:g=>P(g,1),go(g){g.msn.t0=g.msn.t;g.msn.n=0},left:g=>70-(g.msn.t-g.msn.t0),ok:g=>g.msn.t-g.msn.t0>70&&g.pts[1].own===0&&!g.pts[1].fight,bad:g=>g.pts[1].own===1&&g.pts[0].own===1}],
 tick(g){const m=g.msn;if(m.i===1&&!g.offer&&m.n<(g.level?2:1)&&m.t-m.t0>10+m.n*26){m.n++;const h=g.w.hq[1],q=addSquad(g,1,'hr3',Math.min(h.x,P(g,1).x+58),g.w.Z[0]);orderSq(g,q,P(g,1).x,P(g,1).z,'move',false)}},
 coach:[{t:['Hold the left button and drag a box around your five guys.','Mantén el botón izquierdo y arrastra un cuadro sobre tus cinco muchachos.'],m:['Tap All at the bottom.','Toca Todos, abajo.'],ok:(g,u)=>u.sel.size>=3||g.msn.i>0},
  {t:['Right-click the corner under the gold arrow. They use cars, bins and walls as cover on their own.','Clic derecho en la esquina bajo la flecha dorada. Solos se cubren con carros, basureros y paredes.'],m:['Tap the corner under the gold arrow. They take cover on their own.','Toca la esquina bajo la flecha dorada. Se cubren solos.'],ok:g=>g.men.some(m=>m.s===0&&hyp(m.x-P(g,1).x,m.z-P(g,1).z)<26)||g.msn.i>0},
  {t:['Watch the stars at the top. Every shot makes noise, and noise brings the police.','Mira las estrellas de arriba. Cada disparo hace ruido, y el ruido trae a la policía.'],ok:g=>g.msn.i>0},
  {t:['Police only shoot at men they saw shooting. Walk away or go inside a house, and wait until they leave.','La policía solo dispara a quien vio disparar. Aléjate o métete en una casa y espera a que se vayan.'],ok:g=>g.msn.i>1||g.msn.t-(g.msn.t0||1e9)>26}],
 say:[[1,'Nico',['That is our corner up there. Everybody knows it.','Esa esquina de allá es nuestra. Todo el mundo lo sabe.']]]},
{id:41,hood:1,light:'night',seed:24,pts:[[0,1],[0,0],[1,0]],par:{m:3,f:300},t:['The store','La tienda'],b:['Whoever holds the store corner gets paid first. They keep men inside and one on the roof. Go in from the back or make them come out.','Quien tenga la esquina de la tienda cobra primero. Tienen gente adentro y uno en el techo. Entra por atrás o hazlos salir.'],lose:['All your guys go down.','Caen todos tus muchachos.'],
 start(g){start(g,g.vets,{mine:[0,1],cash:14});guard(g,2,g.level?['hr3','hr2']:['hr3']);const p=P(g,2),b=g.w.blds.filter(b=>b.kind!=='gar').sort((a,b)=>hyp(a.x+a.a/2-p.x,a.z+a.b/2-p.z)-hyp(b.x+b.a/2-p.x,b.z+b.b/2-p.z))[0];if(b){const q=addSquad(g,1,'hr2',b.x+b.a/2,b.z-2);orderSq(g,q,b.x+b.a/2,b.z+b.b/2,'hold',true);q.fixed=1;g.msn.bx=b.x+b.a/2;g.msn.bz=b.z+b.b/2}},
 goals:[{t:['Take the store corner','Toma la esquina de la tienda'],at:g=>P(g,2),ok:g=>g.pts[2].own===0},{t:['Earn $400 before they regroup','Gana $400 antes de que se reagrupen'],at:g=>P(g,2),go(g){g.rv={t:g.t+24,gap:[40,30,23][g.level],max:9,n:0}},ok:g=>g.cash[0]>=40,num:g=>'$'+Math.floor(g.cash[0]*10)+' / $400',bad:g=>g.pts.every(p=>p.own!==0)}],
 say:[[1,'Dre',['A shotgun wins inside a house. Send him in first.','Una escopeta gana dentro de una casa. Mándalo primero.']],[22,'Dre',['Molotov on the front, and we go in the back.','Molotov al frente, y nosotros por atrás.']]]}];
/* take the whole neighbourhood, five corners */
export const FREE={id:46,hood:1,light:'night',seed:0,par:{m:6,f:600},t:['Take the hood','Toma el barrio'],b:['Five corners, two crews and one police station. Every corner pays you. Keep growing until the whole hood is yours.','Cinco esquinas, dos grupos y una estación de policía. Cada esquina te paga. Sigue creciendo hasta que todo el barrio sea tuyo.'],lose:['You have no men and no money left.','Te quedas sin hombres y sin dinero.'],
 start(g){start(g,g.vets,{cash:16});guard(g,1,['hr3']);guard(g,2,['hr3']);guard(g,3,g.level?['hr3','hr2']:['hr3']);guard(g,4,g.level?['hr4','hr3']:['hr4']);g.rv={t:g.t+75,gap:[62,46,34][g.level],max:[14,18,22][g.level],n:0}},
 goals:[{t:['Own the five corners','Quédate con las cinco esquinas'],at:g=>{const i=g.pts.findIndex(p=>p.own!==0);return P(g,i<0?0:i)},ok:g=>g.pts.every(p=>p.own===0),num:g=>g.pts.filter(p=>p.own===0).length+' / 5'}],
 say:[[1,'Nico',['One corner at a time. Let the noise die down before the next one.','Una esquina a la vez. Deja que baje el ruido antes de la siguiente.']]]};
