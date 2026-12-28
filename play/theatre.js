// The theatre: a war ten times the size of the giant map. A city split by a river, towns, plants and farms, woods and long trench lines,
// eighteen places worth fighting for. Both halves are the same turned round, so neither side starts with the better ground.
import {W,H,PI,hyp,clamp,segD,ix,spline} from './world.js?v=p86';
/* x, z as parts of the map, what stands there, what it gives; the east half is the west turned round */
const HALF=[['W1',.085,.28,'farm','dep'],['W2',.085,.72,'hamlet','med'],['W3',.215,.13,'station','rad'],['W4',.225,.50,'town','fac'],['W5',.215,.87,'plant','bar'],['W6',.355,.31,'suburb','gun'],['W7',.365,.69,'estate','air'],['C1',.46,.10,'plant','rad'],['C2',.465,.385,'city','fac']];
export const TOWN={};
export function hugePoints(w,r){const l=[];for(const [n,x,z,k,j] of HALF){l.push({n,x,z,k,j,s0:n[0]==='W'?(+n[1]<=5?0:-1):-1});l.push({n:(n[0]==='W'?'E':'D')+n.slice(1),x:1-x,z:1-z,k,j,s0:n[0]==='W'?(+n[1]<=5?1:-1):-1})}
 l.sort((a,b)=>a.x-b.x||a.z-b.z);const at={};const P=l.map(p=>{const q={x:p.x*W+(r()-.5)*24,z:p.z*H+(r()-.5)*20};at[p.n]=q;return q});
 w.hjobs=l.map(p=>p.j);w.hkind=l.map(p=>p.k);w.hown=l.map(p=>p.s0);w.hname=at;return P}
/* the roads: a chain of named places and map fractions; most come twice, the second turned round */
export function hugeRoads(w,r){const at=w.hname,h=w.hq,P=(v)=>typeof v==='string'?(v==='HQ0'?[h[0].x,h[0].z]:v==='HQ1'?[h[1].x,h[1].z]:[at[v].x,at[v].z]):[v[0]*W+(r()-.5)*10,v[1]*H+(r()-.5)*8],
  M=v=>typeof v==='string'?(v==='HQ0'?'HQ1':v==='HQ1'?'HQ0':(v[0]==='W'?'E':v[0]==='E'?'W':v[0]==='C'?'D':'C')+v.slice(1)):[1-v[0],1-v[1]];
 const L=[['a',0,[[-.004,.5],'HQ0','W4',[.36,.49],[.43,.505],[.5,.5],[.57,.495],[.64,.51],'E4','HQ1',[1.004,.5]]],
  ['a',1,[[-.004,.30],'W1',[.15,.245],'W6',[.42,.35],'C2',[.6,.30],[.7,.22],[.86,.115],[1.004,.10]]],
  ['d',1,[[.12,-.006],'W3',[.29,.18],[.39,.125],'C1',[.62,.07],[.69,-.006]]],
  ['d',1,[[.23,-.006],'W3',[.24,.3],'W4',[.21,.7],'W5',[.22,1.006]]],
  ['d',1,[[.36,-.006],[.35,.15],'W6',[.375,.5],'W7',[.36,.85],[.37,1.006]]],
  ['d',1,['W1',[.055,.5],'W2']],['d',1,['HQ0',[.05,.38],'W1']],
  ['a',1,[[.445,-.006],'C1',[.442,.25],'C2',[.448,.55],[.452,.75],[.44,1.006]]],
  ['d',1,['W6',[.41,.2],'C1']],['d',1,['W4',[.29,.41],'W6']],['d',1,['W4',[.29,.6],'W7']],['d',1,['W7',[.42,.80],[.49,.86],'D1']],['d',1,['W5',[.31,.92],[.42,.95],[.52,.96]]],['d',1,['W2',[.14,.8],'W5']]];
 const o=[];for(const [k,m,c] of L){o.push(spline(c.map(P),k));if(m)o.push(spline(c.map(v=>P(M(v))),k))}
 // the city: a grid of streets on both banks
 const C=TOWN.box=[W*.39,H*.30,W*.61,H*.70];const st=(a,b,c,d)=>o.push(spline([[a,b],[(a+c)/2,(b+d)/2],[c,d]],'a'));
 for(const z of [.335,.415,.585,.665])st(W*.39,H*z,W*.475,H*z),st(W*.525,H*(1-z),W*.61,H*(1-z));for(const x of [.40,.42])st(W*x,H*.30,W*x,H*.70),st(W*(1-x),H*.30,W*(1-x),H*.70);
 return o}
/* the river runs north to south through the middle, so the city has two banks and every road east crosses a bridge */
export function hugeRiverPath(w,r){const o=[],n=Math.round(H/8),ph=r()*6,ph2=r()*6;for(let i=-1;i<=n+1;i++){const t=i/n;o.push([W*.5+Math.sin(t*PI*1.3+ph)*W*.016+Math.sin(t*7.2+ph2)*W*.008+Math.sin(t*15+ph)*W*.003,t*H])}
 for(const p of w.points){const d=Math.min(...o.map((q,i)=>i?segD(p.x,p.z,o[i-1][0],o[i-1][1],q[0],q[1]):99));if(d<40)for(const q of o){const k=Math.max(0,1-Math.abs(q[1]-p.z)/90);q[0]+=(q[0]>p.x?1:-1)*(42-d)*k*k*(3-2*k)}}return{o,n}}
/* how far each square metre is from the nearest road, in quarter metres (255 = far) */
export function roadField(w){const F=new Uint8Array(W*H).fill(255);for(const p of w.roads)for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[c,d]=p[i],x0=Math.max(0,Math.floor(Math.min(a,c)-14)),x1=Math.min(W-1,Math.ceil(Math.max(a,c)+14)),z0=Math.max(0,Math.floor(Math.min(b,d)-14)),z1=Math.min(H-1,Math.ceil(Math.max(b,d)+14));for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const q=Math.min(255,segD(x+.5,z+.5,a,b,c,d)*4)|0,k=x+z*W;if(q<F[k])F[k]=q}}return F}
/* what stands at each place, then farms and woods in between */
export function hugeLand(w,r,put,ring){const P=w.points,K=w.hkind,V=(p,l,n,R)=>ring(p.x,p.z,n,R,l),first=(p,k)=>{for(let i=0;i<30;i++){const a=r()*PI*2,d=9+r()*9;if(put(k,p.x+Math.cos(a)*d*1.2,p.z+Math.sin(a)*d,r()<.5))return}};
 const roundAt=(k,x,z,R)=>{for(let q=0;q<26;q++){const a=r()*6.28,d=q?5+q*.7:0,u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;if(u<36||u>W-36||v<R+3||v>H-R-3||w.blds.some(b=>u>b.x-R-1.5&&u<b.x+b.a+R+1.5&&v>b.z-R-1.5&&v<b.z+b.b+R+1.5)||w.points.some(p=>hyp(p.x-u,p.z-v)<R+4)||w.round.some(p=>hyp(p[1]-u,p[2]-v)<R+p[3]+1))continue;let ok=true;for(let i=0;i<12;i++){const X=u+Math.cos(i)*(R+2),Z=v+Math.sin(i)*(R+2);if(w.wet[ix(X,Z)]||w.rdf[ix(X,Z)]<11)ok=false}if(!ok)continue;w.round.push([k,+u.toFixed(1),+v.toFixed(1),R]);return true}};
 // the city first, block by block, so the houses face the streets
 const [x0,z0,x1,z1]=TOWN.box,big=['block','tower','shop','block','shop','tower','house'];for(let z=z0+8;z<z1-6;z+=13+r()*4)for(let x=x0+6;x<x1-6;x+=11+r()*5){const k=r()<.07?'factory':big[(r()*big.length)|0];put(k,x+(r()-.5)*3,z+(r()-.5)*3,r()<.5)}
 for(const [i,p] of P.entries()){const k=K[i];
  if(k==='city'){first(p,'church');V(p,['shop','block','tower','house'],14,34)}
  else if(k==='town'){first(p,'church');for(const [a,b,q,t] of [[20,-20,'tower',0],[-21,20,'block',1],[-22,-17,'block',0],[22,17,'shop',1]])put(q,p.x+a,p.z+b,!!t);V(p,['shop','house','block','shop','farm','house'],26,40)}
  else if(k==='plant'){first(p,'factory');first(p,'factory');first(p,'factory');roundAt('tank',p.x,p.z,3.2);roundAt('tank',p.x+4,p.z,3.2);roundAt('stack',p.x,p.z,1.4);roundAt('stack',p.x-6,p.z+4,1.4);V(p,['shop','block','house','farm'],8,24)}
  else if(k==='farm'){first(p,'barn');first(p,'barn');roundAt('silo',p.x,p.z,2.6);roundAt('silo',p.x+3,p.z+2,2.6);roundAt('silo',p.x-4,p.z+5,2.6);V(p,['barn','cottage','farm','cottage'],9,20)}
  else if(k==='suburb'){V(p,['house','farm','house','shop','block'],20,30);roundAt('water',p.x,p.z,1.7)}
  else if(k==='estate'){for(const [a,b,t] of [[-17,-14,0],[17,14,0],[-18,16,1],[19,-15,1]])put(r()<.5?'block':'tower',p.x+a,p.z+b,!!t);V(p,['shop','house'],9,24)}
  else if(k==='station'){first(p,'block');first(p,'factory');roundAt('water',p.x+6,p.z,1.7);V(p,['shop','farm','house','barn'],10,22)}
  else{first(p,'church');V(p,['cottage','house','cottage','farm','barn'],13,22)}}
 // hamlets and lone farms all over the country
 for(let i=0;i<70;i++){const x=42+r()*(W-84),z=14+r()*(H-28);if(x>x0-30&&x<x1+30&&z>z0-30&&z<z1+30)continue;ring(x,z,1+(r()*3|0),9,['cottage','house','barn','farm'])}
 for(const [k,x,z,R] of w.round)for(let a=-R;a<=R;a+=.5)for(let b=-R;b<=R;b+=.5)if(a*a+b*b<R*R){const q=ix(x+a,z+b);w.block[q]=1;w.tall[q]=k==='water'?0:6}}
/* big woods: a ragged edge, thick inside, a clearing or two */
export function hugeWoods(w,r,tree){const [x0,z0,x1,z1]=TOWN.box,l=[];for(let i=0,t=0;t<16&&i<400;i++){const R=55+r()*75,x=R+20+r()*(W-2*R-40),z=R+10+r()*(H-2*R-20);if(x>x0-R-20&&x<x1+R+20&&z>z0-R-20&&z<z1+R+20)continue;if(w.points.some(p=>hyp(p.x-x,p.z-z)<R+45)||w.hq.some(p=>hyp(p.x-x,p.z-z)<R+60)||l.some(q=>hyp(q[0]-x,q[1]-z)<q[2]+R+30))continue;l.push([x,z,R]);t++}
 for(const [x,z,R] of l){const ph=r()*6,f=a=>R*(.78+.16*Math.sin(a*3+ph)+.09*Math.sin(a*7+ph*2)),k0=r()<.5?0:1,n=Math.round(PI*R*R/26);for(let i=0;i<n;i++){const a=r()*PI*2,e=Math.sqrt(r()),d=e*f(a);tree(x+Math.cos(a)*d,z+Math.sin(a)*d,r()<.72?k0:r()<.6?1-k0:3)}}
 w.woods=l}
