// The battlefield: made from a seed, changed only through apply(), so a save or a rival's phone can rebuild it exactly.
export let W=160,H=104,N=W*H;
export const SIZES={s:[160,104],m:[224,144],l:[288,184],b:[360,232],h:[480,304],g:[640,400]},NMAX=640*400,GW=128; // GW: squares of 8 m per row in the coarse maps
export function resize(k){const [a,b]=SIZES[k]||SIZES.s;W=a;H=b;N=a*b}
/* things an army puts up: half width, half depth, height that blocks the view */
export const STRUCT={hq:[5,4,3.3],barr:[5,3,2.9],fact:[6,4.5,4.6],depot:[4,3,1.4],radar:[2.4,2.4,1.4],fob:[3.6,3,2.2],tower:[1.1,1.1,0],bunker:[2.3,2,1.7],pad:[0,0,0]};
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,PI=Math.PI;
export function rng(s){s=s>>>0||1;return()=>{s=Math.imul(s^s>>>15,1|s);s=s+Math.imul(s^s>>>7,61|s)^s;s=s+0x6D2B79F5|0;return((s^s>>>14)>>>0)/4294967296}}
export const ix=(x,z)=>clamp(x|0,0,W-1)+clamp(z|0,0,H-1)*W;
export const KINDS={ // w,d in 3 m modules; wall = the surfaces it may be built with
 house:{w:3,d:2,f:1,wall:[2,3,4,3],roof:'gable',hp:260},cottage:{w:2,d:2,f:1,wall:[3,3,7],roof:'gable',hp:210},barn:{w:4,d:3,f:1,wall:[6,6,5],roof:'tin',hp:230},
 block:{w:6,d:3,f:3,wall:[0,1,5],roof:'flat',hp:900},shop:{w:4,d:3,f:2,wall:[2,5,4],roof:'flat',hp:520},villa:{w:3,d:3,f:2,wall:[14],roof:'flat',hp:460},hut:{w:2,d:2,f:1,wall:[14],roof:'flat',hp:220},
 tower:{w:6,d:3,f:5,wall:[1,0],roof:'flat',hp:1300},church:{w:4,d:2,f:2,wall:[3],roof:'church',hp:620},factory:{w:7,d:4,f:2,wall:[4,5],roof:'saw',hp:1000},farm:{w:3,d:2,f:2,wall:[4,2,3],roof:'gable',hp:420}};
const FH=2.9;export const floorH=FH;
const SECT7=[[.5,.12],[.25,.28],[.74,.25],[.5,.5],[.26,.75],[.75,.72],[.5,.88]],SECT9=[[.5,.10],[.22,.22],[.78,.24],[.36,.45],[.5,.5],[.64,.55],[.22,.76],[.5,.90],[.78,.78]];
export function build(cfg){
 resize(cfg.size||'s');const r=rng(cfg.seed),desert=cfg.biome==='desert',big=!!cfg.size&&cfg.size!=='s',xl=W>300,CZ=H/2;
 const w={cfg,desert,trees:[],blds:[],props:[],segs:[],craters:[],wrecks:[],roads:[],fences:[],poles:[],nodes:[],bucket:new Map(),log:[],
  low:new Uint8Array(N),wet:new Uint8Array(N),river:null,bridges:[],fields:[],round:[],fmap:new Uint16Array(N),fgone:[],block:new Uint8Array(N),vblk:new Uint8Array(N),tall:new Float32Array(N),td:new Float32Array(N*4).fill(9),ver:0,vdirty:true,
  hq:[{x:big?13:9,z:CZ},{x:W-(big?13:9),z:CZ}],points:[]};
 const mid=W/2,j=()=>(r()-.5)*8;
 const at=(a,b)=>({x:W*a+j()*.5,z:H*b+j()*.4});
 w.points=(!big?[{x:mid-4+j(),z:19+j()*.4},{x:mid,z:52},{x:mid+4+j(),z:85+j()*.4}]:cfg.rules==='front'?xl&&cfg.size!=='b'?[.18,.29,.39,.5,.61,.71,.82].map((x,i)=>at(x,[.56,.36,.62,.5,.38,.64,.44][i])):[at(.21,.56),at(.355,.34),at(.5,.5),at(.645,.66),at(.79,.44)]:xl?(cfg.size==='g'?SECT9:SECT7).map(p=>at(...p)):[at(.52,.135),at(.29,.34),at(.5,.5),at(.71,.66),at(.48,.865)]).map((p,i)=>({x:Math.round(p.x),z:Math.round(p.z),tag:'ABCDEFGHI'[i]}));
 // roads: one along the valley, one across it, and a farm track
 const wob=(a,b,k)=>{const o=[];const n=12;for(let i=0;i<=n;i++){const t=i/n;o.push([a[0]+(b[0]-a[0])*t+Math.sin(t*PI*k)*4,a[1]+(b[1]-a[1])*t+Math.sin(t*PI*(k+1)+1)*3.2])}return o};
 if(!big)w.roads=[wob([-6,50],[W+6,55],2),wob([72,-6],[90,H+6],2),wob([18,-6],[58,H+6],1)];
 else if(xl)wideRoads(w,r,cfg);else grandRoads(w,r,cfg);
 w.roads.forEach((p,i)=>p.k=p.k||(i<2&&!desert||i<1?'a':'d'));if(big&&cfg.river!==0&&!desert)river(w,r);
 const onRoad=(x,z,m)=>w.roads.some(p=>p.some((q,i)=>i&&segD(x,z,p[i-1][0],p[i-1][1],q[0],q[1])<m));
 const EX=big?33:20,put=(kind,x,z,rot)=>{const k=KINDS[kind],a=(rot?k.d:k.w)*3,b=(rot?k.w:k.d)*3;x=Math.round(x-a/2);z=Math.round(z-b/2);
  if(x<EX||z<4||x+a>W-EX||z+b>H-4)return;if(w.river)for(let u=x-2;u<=x+a+2;u+=1.5)for(let v=z-2;v<=z+b+2;v+=1.5)if(w.wet[ix(u,v)])return;
  if(w.blds.some(q=>x<q.x+q.a+2.6&&q.x<x+a+2.6&&z<q.z+q.b+2.6&&q.z<z+b+2.6))return;
  for(let u=x;u<=x+a;u+=1.5)for(let v=z;v<=z+b;v+=1.5)if(onRoad(u,v,2.6))return;
  if(w.points.some(p=>hyp(p.x-clamp(p.x,x,x+a),p.z-clamp(p.z,z,z+b))<3.2))return;
  const nx=a/3,nz=b/3,per=2*(nx+nz),B={i:w.blds.length,kind,x,z,a,b,rot,nx,nz,per,f:k.f,h:k.f*FH,hp:k.hp,max:k.hp,down:false,cells:new Uint8Array(per*k.f),types:[],seed:(r()*1e6)|0};
  const q=rng(B.seed),door=(q()*per)|0;for(let f=0;f<k.f;f++)for(let c=0;c<per;c++)B.types.push(f===0&&c===door?2:q()<(kind==='barn'?.12:kind==='block'?.86:.62)?1:0);
  B.wall=k.wall[(q()*k.wall.length)|0];B.door=door;w.blds.push(B);return B};
 const town=desert?['villa','hut','villa','shop','hut','hut']:['house','cottage','block','shop','house','cottage'];
 const ring=(cx,cz,n,R,list)=>{for(let i=0,t=0;t<n&&i<n*9;i++){const a=r()*PI*2,d=6+r()*R;if(put(list[(r()*list.length)|0],cx+Math.cos(a)*d*1.25,cz+Math.sin(a)*d,r()<.5))t++}};
 if(xl)wideTown(w,r,put,ring,desert);else if(big)grandTown(w,r,put,ring,desert,mid);else{if(!desert)put('block',mid+13,40,false);
 ring(mid,52,desert?14:12,19,town);
 ring(w.points[0].x,w.points[0].z,desert?5:3,11,desert?['hut','villa']:['barn','house','cottage']);
 ring(w.points[2].x,w.points[2].z,desert?5:3,11,desert?['hut','shop']:['barn','cottage']);
 ring(42,72,2,9,desert?['hut']:['house','barn']);ring(118,32,2,9,desert?['hut']:['house','barn'])}
 for(const b of w.blds)stamp(w,b);
 // trees: woods on the edges, single trees and shrubs in the fields
 const tree=(x,z,k)=>{if(x<2||z<2||x>W-2||z>H-2||w.block[ix(x,z)]||onRoad(x,z,2.4)||w.wet[ix(x,z)]||hyp(x-w.hq[0].x,z-CZ)<(big?27:11)||hyp(x-w.hq[1].x,z-CZ)<(big?27:11)||w.round.some(p=>hyp(p[1]-x,p[2]-z)<p[3]+2)||w.points.some(p=>hyp(p.x-x,p.z-z)<4))return;
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(w.block[ix(x+a,z+b)])return;w.trees.push({i:w.trees.length,x,z,k,s:.8+r()*.55,a:r()*6.3,fell:0})};
 fieldsOf(w,r,desert);const KA=big?W*H/16640:1;
 for(let i=0;i<150*Math.sqrt(KA)*(big?1.25:1);i++){const e=r();tree(r()*W,e<.45?r()*9:e<.9?H-r()*9:r()*H,desert?(r()<.5?2:3):(r()<.62?0:1))}
 for(let i=0;i<5*KA;i++){const cx=28+r()*(W-56),cz=12+r()*(H-24);for(let k=0;k<(big?11:7);k++)tree(cx+(r()-.5)*13,cz+(r()-.5)*10,desert?(r()<.6?2:3):(r()<.55?0:r()<.6?1:3))}
 for(let i=0;i<46*KA;i++)tree(r()*W,r()*H,3);
 const row=(ax,az,bx,bz,gap)=>{const n=hyp(bx-ax,bz-az)/gap|0;for(let i=0;i<=n;i++)if(r()<.86)tree(ax+(bx-ax)*i/n+(r()-.5)*1.4,az+(bz-az)*i/n+(r()-.5)*1.4,desert?2:0)};
 if(big)belts(w,r,row,desert);else{const t=w.roads[2];for(let i=2;i<t.length-1;i++){const [a,b]=t[i-1],[c,d]=t[i],L=hyp(c-a,d-b)||1,nx=-(d-b)/L*3.6,nz=(c-a)/L*3.6;row(a+nx,b+nz,c+nx,d+nz,desert?9:4.6)}}
 if(!desert&&!big)for(let i=0;i<4;i++){const x=36+r()*88,z=12+r()*78,h=r()<.5;row(x,z,x+(h?20:3),z+(h?3:16),3.4)}
 // a fence can be jumped by a man and flattened by anything heavier
 const fence=(a,b,v)=>{const i=w.fences.length;w.fences.push([a,b,v]);w.fgone.push(0);for(let k=.2;k<3;k+=.7){const q=ix(a+(v?0:k),b+(v?k:0));if(!w.block[q]&&!w.fmap[q]){w.fmap[q]=i+1;w.low[q]=1}}};
 // yards: stone walls, crates and cars around the houses
 const clear=(x,z,m)=>{for(let a=-m;a<=m;a++)for(let b=-m;b<=m;b++)if(w.block[ix(x+a,z+b)]||w.wet[ix(x+a,z+b)])return false;return x>18&&x<W-18&&z>3&&z<H-3&&!w.points.some(p=>hyp(p.x-x,p.z-z)<4)};
 for(const b of w.blds){if(['block','tower','factory','church'].includes(b.kind)||b.kind==='barn'&&r()<.6)continue;const side=r()*4|0,d=3+r()*1.6;for(const sd of r()<.5?[side]:[side,(side+1)%4]){const h=sd%2===0,L=h?b.a:b.b,n=Math.max(2,Math.round((L+d)/3)),gap=1+(r()*(n-1)|0);for(let i=0;i<n;i++){if(i===gap)continue;const o=(i+.5)*3-(n*3-L)/2,x=h?b.x+o:sd===1?b.x+b.a+d:b.x-d,z=h?(sd===0?b.z-d:b.z+b.b+d):b.z+o;if(!clear(x,z,1)||onRoad(x,z,3.1))continue;
    if(desert||b.kind!=='cottage')apply(w,['p','wall',+x.toFixed(1),+z.toFixed(1),h?0:+(PI/2).toFixed(2)]);else fence(h?x-1.5:x,h?z:z-1.5,h?0:1)}}
  if(r()<.55){const e=r()*4|0,x=b.x+(e===1?b.a+1.3:e===3?-1.3:r()*b.a),z=b.z+(e===0?-1.3:e===2?b.b+1.3:r()*b.b);if(clear(x,z,0))apply(w,['p','crate',+x.toFixed(1),+z.toFixed(1),+(r()*3).toFixed(2)])}}
 for(let i=0,t=0;i<60*KA&&t<8*KA;i++){const rd=w.roads[r()<.6?0:1],k=2+(r()*(rd.length-3)|0),[a,c]=rd[k],[e,f]=rd[k+1],L=hyp(e-a,f-c)||1,sd=r()<.5?1:-1,x=a-(f-c)/L*sd*(2.6+r()*1.6),z=c+(e-a)/L*sd*(2.6+r()*1.6);if(x<34||x>W-34||!clear(x,z,2)||w.props.some(p=>p.t==='car'&&hyp(p.x-x,p.z-z)<9))continue;apply(w,['p','car',+x.toFixed(1),+z.toFixed(1),+(-Math.atan2(f-c,e-a)+(r()-.5)*.7).toFixed(2)]);t++}
 // farm fences and power poles
 for(let i=0;i<7*KA;i++){const x=30+r()*(W-64),z=10+r()*(H-20),h=r()<.5,n=3+(r()*4|0);for(let k=0;k<n;k++){const a=x+(h?k*3:0),b=z+(h?0:k*3);if(!w.block[ix(a,b)]&&!w.block[ix(a+(h?3:0),b+(h?0:3))]&&!onRoad(a+(h?1.5:0),b+(h?0:1.5),2.6))fence(a,b,h?0:1)}}
 const rd=w.roads[0];for(let i=1;i<rd.length;i++)w.poles.push([rd[i][0],rd[i][1]-4.2]);
 w.poles=w.poles.filter(p=>p[0]>3&&p[0]<W-3&&!w.block[ix(p[0],p[1])]);
 for(const t of w.trees)if(t.k<3)ring8(w,t.x,t.z,.75,.42,5,'t'+t.i);
 for(const b of w.blds)bnodes(w,b);
 for(let i=0;i<34*(xl?6+KA*.5:KA);i++){const x=24+r()*(W-48),z=6+r()*(H-12);if(!w.block[ix(x,z)]&&!w.wet[ix(x,z)])apply(w,['c',x,z,.9+r()*r()*2.6,(r()*4)|0])}
 // opening trenches: each army holds a zigzag line, the middle keeps an older broken one
 if(cfg.trenches!==false&&!desert){
  const line=(x0,z0,z1,dir)=>{let px=x0,pz=z0;for(let z=z0;z<z1;){const nz=Math.min(z1,z+4+r()*3.5),nx=x0+(r()-.5)*5;if(!hits(w,px,pz,nx,nz))apply(w,['t',px,pz,nx,nz]);if(r()<.34&&!hits(w,nx,nz,nx+dir*7,nz+(r()-.5)*4))apply(w,['t',nx,nz,nx+dir*(5+r()*4),nz+(r()-.5)*5]);px=nx;pz=nz;z=nz}};
  if(xl)for(const [i,p] of w.points.entries()){const own=p.x<W*.42?-1:p.x>W*.58?1:0;for(const D of own?[own]:[-1,1]){const x=p.x-D*(15+r()*5),z=p.z+(r()-.5)*10,L=13+r()*9;line(x,Math.max(8,z-L),Math.min(H-8,z+L),-D);if(r()<.5)line(x+D*13,Math.max(8,z-9),Math.min(H-8,z+8),-D)}}
  else if(big){const a=W*.255,b=W-a,c=W*.415,d=W-c,h=H/2;for(const [x,D] of [[a,-1],[b,1]]){line(x,9,h-9,D);line(x+D*-1,h+8,H-9,D)}line(c,h+20,H-12,-1);line(d,10,h-20,1);if(cfg.rules==='front')line(W*.5,8,h-22,1)}
  else{line(47,8,42,-1);line(48,60,96,-1);line(113,8,44,1);line(112,60,96,1);line(68,70,97,-1);line(93,6,34,1)}
  if(xl)for(const p of w.points)for(const D of p.x<W*.42?[-1]:p.x>W*.58?[1]:[-1,1])for(let i=0;i<4;i++){const x=p.x-D*(24+r()*4),z=p.z-20+i*12+r()*4;if(z>5&&z<H-5&&!w.block[ix(x,z)]&&!w.wet[ix(x,z)]&&!onRoad(x,z,3))apply(w,['p',i%3===1?'hedge':'wire',+x.toFixed(1),+z.toFixed(1),i%3===1?0:+(PI/2+(r()-.5)*.4).toFixed(2)])}
  for(const [x,s] of xl?[]:big?[[W*.255+6,1],[W-W*.255-6,-1]]:[[52,1],[108,-1]])for(let i=0;i<9*(big?1.4:1);i++){const z=9+i*10.5+r()*3;if(!w.block[ix(x,z)]&&!w.wet[ix(x,z)]&&!onRoad(x,z,3))apply(w,['p',i%3===1?'hedge':'wire',x+(r()-.5)*3,z,i%3===1?0:PI/2+(r()-.5)*.4])}
 }
 for(const [u,v,a] of [[-5,-5,0],[6,6,PI],[2,-7,PI/2],[-6,5,PI/2]])for(const [q,p] of (big?w.points:[{x:80,z:52}]).entries()){const x=p.x+u,z=p.z+v;if(!w.block[ix(x,z)]&&!w.wet[ix(x,z)])apply(w,['p','bags',x,z,a])}
 for(let s=0;s<2;s++){const h=w.hq[s],d=s?-1:1;for(const [a,b,t] of [[7,-6,0],[8,0,0],[7,6,0]])apply(w,['p','bags',h.x+a*d,h.z+b,PI/2])}
 w.log=[];return w}
/* ---- the big battlefields: roads, a river with bridges, villages with a face of their own, fields and tree belts ---- */
function grandRoads(w,r,cfg){const P=w.points,h=w.hq,S=(pts,k)=>{const o=[];for(let i=1;i<pts.length;i++){const p=pts[Math.max(0,i-2)],a=pts[i-1],b=pts[i],n=pts[Math.min(pts.length-1,i+1)],L=Math.max(2,Math.round(hyp(b[0]-a[0],b[1]-a[1])/9));for(let q=i>1?1:0;q<=L;q++){const t=q/L,t2=t*t,t3=t2*t,f=c=>.5*(2*a[c]+(b[c]-p[c])*t+(2*p[c]-5*a[c]+4*b[c]-n[c])*t2+(-p[c]+3*a[c]-3*b[c]+n[c])*t3);o.push([f(0),f(1)])}}o.k=k;return o},j=k=>(r()-.5)*k,q=(p,a=0,b=0)=>[p.x+a,p.z+b];
 if(cfg.rules==='front')w.roads=[S([[-8,h[0].z+2],q(h[0],14,2),q(P[0],0,-4),q(P[1],0,5),q(P[2],0,-3),q(P[3],0,-5),q(P[4],0,4),q(h[1],-14,2),[W+8,h[1].z+2]],'a'),S([[W*.46+j(9),-8],[W*.47,H*.24],q(P[2],3),[W*.54,H*.78],[W*.53+j(9),H+8]],'a'),S([[W*.12,-8],[W*.25,H*.16],[W*.5,H*.14+j(6)],[W*.76,H*.2],[W*.9,-8]],'d'),S([[W*.1,H+8],[W*.26,H*.84],[W*.5,H*.86+j(6)],[W*.74,H*.82],[W*.9,H+8]],'d')];
 else w.roads=[S([[-8,h[0].z+2],q(h[0],16,2),[W*.27,H*.53+j(4)],q(P[2],0,-3),[W*.73,H*.47+j(4)],q(h[1],-16,2),[W+8,h[1].z+2]],'a'),S([[W*.56,-8],q(P[0],4,0),[W*.545,H*.31],q(P[2],3,0),[W*.455,H*.69],q(P[4],-4,0),[W*.44,H+8]],'a'),S([[W*.12,-8],[W*.17,H*.18],q(P[1],2,3),[W*.33,H*.62],[W*.3,H*.86],[W*.24,H+8]],'d'),S([[W*.88,H+8],[W*.83,H*.82],q(P[3],-2,-3),[W*.67,H*.38],[W*.7,H*.14],[W*.76,-8]],'d')]}
function cross(a,b,c,d){const x=b[0]-a[0],y=b[1]-a[1],u=d[0]-c[0],v=d[1]-c[1],k=x*v-y*u;if(Math.abs(k)<1e-6)return null;const t=((c[0]-a[0])*v-(c[1]-a[1])*u)/k,s=((c[0]-a[0])*y-(c[1]-a[1])*x)/k;return t>=0&&t<=1&&s>=0&&s<=1?[a[0]+x*t,a[1]+y*t,Math.atan2(y,x)]:null}
function river(w,r){const up=r()<.5,o=[],hw=5.2,z0=up?H*.235:H*.765,n=Math.round(W/8),ph=r()*6;for(let i=-1;i<=n+1;i++){const t=i/n;o.push([t*W,z0+(up?1:-1)*(Math.sin(t*PI*1.0+.0)*H*.045)+Math.sin(t*7.2+ph)*H*.032+Math.sin(t*15+ph*2)*H*.012+(t-.5)*(up?1:-1)*H*.10])}
 for(const p of w.points){const d=Math.min(...o.map((q,i)=>i?segD(p.x,p.z,o[i-1][0],o[i-1][1],q[0],q[1]):99));if(d<13)for(const q of o){const k=Math.max(0,1-Math.abs(q[0]-p.x)/52);q[1]+=(q[1]>p.z?1:-1)*(14.5-d)*k*k*(3-2*k)}}
 w.river=o;w.rhw=hw;const D=(x,z)=>{let b=99;for(let i=1;i<o.length;i++){const d=segD(x,z,o[i-1][0],o[i-1][1],o[i][0],o[i][1]);if(d<b)b=d}return b};
 const zs=o.map(q=>q[1]),zA=Math.max(0,Math.floor(Math.min(...zs)-8)),zB=Math.min(H,Math.ceil(Math.max(...zs)+8));for(let z=zA;z<zB;z++)for(let x=0;x<W;x++)if(D(x+.5,z+.5)<hw){w.wet[x+z*W]=1;w.block[x+z*W]=1}
 // a bridge where a road meets it, and two fords between
 for(const p of w.roads)for(let i=1;i<p.length;i++)for(let k=1;k<o.length;k++){const c=cross(p[i-1],p[i],o[k-1],o[k]);if(c&&!w.bridges.some(b=>hyp(b.x-c[0],b.z-c[1])<13))w.bridges.push({x:c[0],z:c[1],a:c[2],l:hw+4.4,w:4.3,k:p.k})}
 const open=(b,v,wv)=>{const c=Math.cos(b.a),s=Math.sin(b.a);for(let z=Math.floor(b.z-15);z<b.z+15;z++)for(let x=Math.floor(b.x-15);x<b.x+15;x++){if(x<0||z<0||x>=W||z>=H)continue;const u=(x+.5-b.x)*c+(z+.5-b.z)*s,q=-(x+.5-b.x)*s+(z+.5-b.z)*c;if(Math.abs(u)<b.l&&Math.abs(q)<b.w&&w.wet[x+z*W]){w.wet[x+z*W]=wv;w.block[x+z*W]=v}}};
 for(const b of w.bridges)open(b,0,3);w.fords=[];for(const t of W>300?[.12,.27,.42,.58,.73,.88]:[.17,.36,.62,.83]){const i=clamp(Math.round(t*n)+1,1,o.length-2),x=o[i][0],z=o[i][1];if(w.bridges.some(b=>hyp(b.x-x,b.z-z)<22))continue;const f={x,z,a:Math.atan2(o[i+1][1]-o[i-1][1],o[i+1][0]-o[i-1][0])+PI/2,l:hw+3,w:5.5};w.fords.push(f);open(f,3,2)}}
function grandTown(w,r,put,ring,desert,mid){const P=w.points,A=w.cfg.rules==='front',V=(p,l,n,R)=>ring(p.x,p.z,n,R,l),first=(p,k)=>{for(let i=0;i<30;i++){const a=r()*PI*2,d=9+r()*9;if(put(k,p.x+Math.cos(a)*d*1.2,p.z+Math.sin(a)*d,r()<.5))return}};
 const roundAt=(k,x,z,R)=>{for(let q=0;q<26;q++){const a=r()*6.28,d=q?5+q*.7:0,u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;if(u<36||u>W-36||v<R+3||v>H-R-3||w.blds.some(b=>u>b.x-R-1.5&&u<b.x+b.a+R+1.5&&v>b.z-R-1.5&&v<b.z+b.b+R+1.5)||w.points.some(p=>hyp(p.x-u,p.z-v)<R+4)||w.round.some(p=>hyp(p[1]-u,p[2]-v)<R+p[3]+1))continue;let ok=true;for(let i=0;i<12;i++){const X=u+Math.cos(i)*(R+2),Z=v+Math.sin(i)*(R+2);if(w.wet[ix(X,Z)]||w.roads.some(p=>p.some((c,i)=>i&&segD(X,Z,p[i-1][0],p[i-1][1],c[0],c[1])<2.6)))ok=false}if(!ok)continue;w.round.push([k,+u.toFixed(1),+v.toFixed(1),R]);return true}};
 if(desert){for(const i of [2])V(P[i],['villa','hut','villa','shop','hut','villa'],20,25);for(const i of [0,1,3,4])V(P[i],['hut','villa','hut','shop'],9,16);for(let i=0;i<6;i++)ring(40+r()*(W-80),14+r()*(H-28),2,9,['hut']);roundAt('water',P[2].x,P[2].z,2.2);return}
 // the town in the middle: flats, shops, a church on the square
 first(P[2],'church');put('tower',P[2].x+20,P[2].z-20,false);put('tower',P[2].x-21,P[2].z+20,r()<.5);put('block',P[2].x-22,P[2].z-17,false);put('block',P[2].x+22,P[2].z+17,true);V(P[2],['shop','house','block','shop','farm','house'],11,25);
 const k=r()<.5,fa=k?P[0]:P[4],fb=k?P[4]:P[0];first(fa,'factory');roundAt('tank',fa.x,fa.z,3.2);roundAt('tank',fa.x+4,fa.z,3.2);roundAt('stack',fa.x,fa.z,1.4);V(fa,['shop','block','house','farm'],5,18);
 first(fb,'barn');roundAt('silo',fb.x,fb.z,2.6);roundAt('silo',fb.x+3,fb.z+2,2.6);V(fb,['barn','cottage','farm','cottage'],6,17);
 for(const p of [P[1],P[3]]){V(p,['cottage','house','cottage','farm','barn','house'],8,18);roundAt('water',p.x,p.z,1.7)}
 for(const c of w.round)c[0]==='tank'&&0;
 // lone farms along the way
 for(let i=0;i<(W>240?11:7);i++)ring(42+r()*(W-84),12+r()*(H-24),1+(r()*2|0),8,['cottage','house','barn']);
 for(const [k,x,z,R] of w.round)for(let a=-R;a<=R;a+=.5)for(let b=-R;b<=R;b+=.5)if(a*a+b*b<R*R){const q=ix(x+a,z+b);w.block[q]=1;w.tall[q]=k==='water'?0:6}}
/* ---- the wide maps: a net of roads between seven or nine places, each with a trade of its own ---- */
function spline(pts,k){const o=[];for(let i=1;i<pts.length;i++){const p=pts[Math.max(0,i-2)],a=pts[i-1],b=pts[i],n=pts[Math.min(pts.length-1,i+1)],L=Math.max(2,Math.round(hyp(b[0]-a[0],b[1]-a[1])/9));for(let q=i>1?1:0;q<=L;q++){const t=q/L,t2=t*t,t3=t2*t,f=c=>.5*(2*a[c]+(b[c]-p[c])*t+(2*p[c]-5*a[c]+4*b[c]-n[c])*t2+(-p[c]+3*a[c]-3*b[c]+n[c])*t3);o.push([f(0),f(1)])}}o.k=k;return o}
function wideRoads(w,r,cfg){const P=w.points,h=w.hq,j=k=>(r()-.5)*k,q=(i,a=0,b=0)=>[P[i].x+a,P[i].z+b],S=spline,A=[-8,h[0].z+2],B=[W+8,h[1].z+2],a1=[h[0].x+16,h[0].z+2],b1=[h[1].x-16,h[1].z+2];
 if(cfg.rules==='front'){w.roads=[S([A,a1,...P.map((p,i)=>q(i,0,i%2?4:-4)),b1,B],'a'),S([[W*.47+j(9),-8],[W*.48,H*.24],q(P.length>>1,3),[W*.53,H*.78],[W*.52+j(9),H+8]],'a'),S([[W*.1,-8],[W*.22,H*.17],[W*.5,H*.13+j(8)],[W*.78,H*.18],[W*.9,-8]],'d'),S([[W*.1,H+8],[W*.24,H*.83],[W*.5,H*.87+j(8)],[W*.76,H*.82],[W*.9,H+8]],'d'),S([[W*.27,-8],[W*.28,H*.5],[W*.26,H+8]],'d'),S([[W*.74,-8],[W*.72,H*.5],[W*.73,H+8]],'d')];return}
 const n=P.length===9;w.roads=n?[S([A,a1,q(3,0,-4),q(4,0,3),q(5,0,-3),b1,B],'a'),S([[W*.52,-8],q(0,4),[W*.53,H*.3],q(4,3),[W*.47,H*.7],q(7,-4),[W*.48,H+8]],'a'),S([[W*.17,-8],q(1,3),[W*.2,H*.5],q(6,-3),[W*.18,H+8]],'d'),S([[W*.83,-8],q(2,-3),[W*.8,H*.5],q(8,3),[W*.82,H+8]],'d'),S([[-8,H*.2],q(1,0,3),[W*.36,H*.15+j(8)],q(0,0,3),[W*.64,H*.16+j(8)],q(2,0,-3),[W+8,H*.22]],'a'),S([[-8,H*.78],q(6,0,-3),[W*.36,H*.84+j(8)],q(7,0,-3),[W*.64,H*.85+j(8)],q(8,0,3),[W+8,H*.8]],'d'),S([q(3,2,2),[W*.33,H*.62],q(6,3,-2)],'d'),S([q(5,-2,-2),[W*.67,H*.38],q(2,-3,2)],'d')]
  :[S([A,a1,[W*.3,H*.52+j(6)],q(3,0,-3),[W*.7,H*.48+j(6)],b1,B],'a'),S([[W*.53,-8],q(0,4),[W*.54,H*.3],q(3,3),[W*.46,H*.7],q(6,-4),[W*.47,H+8]],'a'),S([[W*.2,-8],q(1,3),[W*.23,H*.52],q(4,-3),[W*.22,H+8]],'d'),S([[W*.8,-8],q(2,-3),[W*.77,H*.48],q(5,3),[W*.78,H+8]],'d'),S([[-8,H*.24],q(1,0,3),q(0,0,4),q(2,0,-3),[W+8,H*.2]],'d'),S([[-8,H*.8],q(4,0,-3),q(6,0,-4),q(5,0,3),[W+8,H*.76]],'d')]}
function wideTown(w,r,put,ring,desert){const P=w.points,M=P.length>>1,g=P.length===9||w.cfg.size==='h',V=(p,l,n,R)=>ring(p.x,p.z,n,R,l),first=(p,k,R=9)=>{for(let i=0;i<40;i++){const a=r()*PI*2,d=R+r()*10;if(put(k,p.x+Math.cos(a)*d*1.2,p.z+Math.sin(a)*d,r()<.5))return}};
 const roundAt=(k,x,z,R)=>{for(let q=0;q<26;q++){const a=r()*6.28,d=q?5+q*.8:0,u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;if(u<36||u>W-36||v<R+3||v>H-R-3||w.blds.some(b=>u>b.x-R-1.5&&u<b.x+b.a+R+1.5&&v>b.z-R-1.5&&v<b.z+b.b+R+1.5)||w.points.some(p=>hyp(p.x-u,p.z-v)<R+4)||w.round.some(p=>hyp(p[1]-u,p[2]-v)<R+p[3]+1))continue;let ok=true;for(let i=0;i<12;i++){const X=u+Math.cos(i)*(R+2),Z=v+Math.sin(i)*(R+2);if(w.wet[ix(X,Z)]||w.roads.some(p=>p.some((c,i)=>i&&segD(X,Z,p[i-1][0],p[i-1][1],c[0],c[1])<2.6)))ok=false}if(!ok)continue;w.round.push([k,+u.toFixed(1),+v.toFixed(1),R]);return true}};
 if(desert){V(P[M],['villa','hut','villa','shop','hut','villa'],g?34:26,g?38:31);P.forEach((p,i)=>i!==M&&V(p,['hut','villa','hut','shop'],g?14:11,20));for(let i=0;i<W/40;i++)ring(40+r()*(W-80),14+r()*(H-28),3,11,['hut','villa']);roundAt('water',P[M].x,P[M].z,2.2);roundAt('tank',P[0].x,P[0].z,3.2)}
 else{const c=P[M];first(c,'church');for(const [a,b] of g?[[24,-22],[-25,23],[40,8],[-41,-7]]:[[22,-21],[-23,21]])put('tower',c.x+a,c.z+b,r()<.5);for(const [a,b] of g?[[-24,-19],[24,19],[2,-38],[-3,38],[44,-26],[-45,27]]:[[-23,-18],[23,18],[1,-34]])put('block',c.x+a,c.z+b,r()<.5);V(c,['shop','house','block','shop','farm','house'],g?26:17,g?42:32);
  const kinds=['factory','village','farmland','village','farmland','factory','village','village'];let n=0;P.forEach((p,i)=>{if(i===M)return;const k=kinds[n++];
   if(k==='factory'){first(p,'factory');first(p,'factory',18);for(const [a,q] of [['tank',3.2],['tank',3.2],['stack',1.4]])roundAt(a,p.x+r()*6,p.z,q);V(p,['shop','block','house','farm'],g?9:7,24)}
   else if(k==='farmland'){first(p,'barn');first(p,'barn',15);roundAt('silo',p.x,p.z,2.6);roundAt('silo',p.x+3,p.z+2,2.6);roundAt('silo',p.x+6,p.z,2.2);V(p,['barn','cottage','farm','cottage'],g?9:7,22)}
   else{if(i%2)first(p,'church',12);V(p,['cottage','house','cottage','farm','shop','house'],g?13:10,24);roundAt('water',p.x,p.z,1.7)}});
  // hamlets and lone farms along every road
  for(const t of w.roads)for(let i=6;i<t.length-4;i+=5+(r()*6|0)){const [x,z]=t[i];if(x<48||x>W-48||z<14||z>H-14||P.some(p=>hyp(p.x-x,p.z-z)<44))continue;ring(x,z,1+(r()*3|0),10,['cottage','house','barn','farm','cottage'])}}
 for(const [k,x,z,R] of w.round)for(let a=-R;a<=R;a+=.5)for(let b=-R;b<=R;b+=.5)if(a*a+b*b<R*R){const q=ix(x+a,z+b);w.block[q]=1;w.tall[q]=k==='water'?0:6}}
/* the land is a patchwork: ploughed black earth, stubble, winter crop, meadow, with trees between the strips */
function fieldsOf(w,r,desert){const l=[],cut=(x,z,a,b,d)=>{const m=W>170?54:44;if(d>6||a<m&&b<m*.8||r()<.08&&d>2){l.push([x,z,a,b]);return}if(a/b>(r()*.7+.75)){const c=a*(.36+r()*.28);cut(x,z,c,b,d+1);cut(x+c,z,a-c,b,d+1)}else{const c=b*(.36+r()*.28);cut(x,z,a,c,d+1);cut(x,z+c,a,b-c,d+1)}};cut(-90,-90,W+180,H+180,0);
 const bio=w.cfg.biome,T=bio==='summer'?[2,2,2,3,0,4,1,0]:bio==='autumn'?[1,1,1,2,2,0,4,3]:bio==='desert'?[0,0,0,1]:[1,1,0,2,2,4,0,1];w.fields=l.map(([x,z,a,b])=>({x,z,a,b,t:T[(r()*T.length)|0],an:+((r()<.72?0:PI/2)+(r()-.5)*.12).toFixed(3),s:+r().toFixed(2)}))}
function belts(w,r,row,desert){for(const f of w.fields){if(f.x+f.a<4||f.z+f.b<4||f.x>W-4||f.z>H-4)continue;const e=r(),g=desert?11:3.1;if(f.x>4&&e<.42){const a=Math.max(3,f.z),b=Math.min(H-3,f.z+f.b);row(f.x,a,f.x,b,g);if(e<.2)row(f.x+2.4,a,f.x+2.4,b,g*1.3)}else if(f.z>4&&e<.74){const a=Math.max(3,f.x),b=Math.min(W-3,f.x+f.a);row(a,f.z,b,f.z,g);if(e<.55)row(a,f.z+2.4,b,f.z+2.4,g*1.3)}}
 for(const t of w.roads)if(t.k==='d')for(let i=2;i<t.length-1;i++){const [a,b]=t[i-1],[c,d]=t[i],L=hyp(c-a,d-b)||1,nx=-(d-b)/L*3.8,nz=(c-a)/L*3.8;if(i%5<3)row(a+nx,b+nz,c+nx,d+nz,desert?12:4.4)}
 // willows along the water
 if(w.river)for(let i=1;i<w.river.length;i++){const [a,b]=w.river[i-1],[c,d]=w.river[i],L=hyp(c-a,d-b)||1;for(const s of [-1,1])if(r()<.5){const k=w.rhw+1.6+r()*2;row(a-(d-b)/L*k*s,b+(c-a)/L*k*s,c-(d-b)/L*k*s,d+(c-a)/L*k*s,4.2)}}}
export function segD(x,z,a,b,c,d){const u=c-a,v=d-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1);return hyp(x-a-u*t,z-b-v*t)}
function hits(w,a,b,c,d){const n=Math.ceil(hyp(c-a,d-b)*1.5);for(let i=0;i<=n;i++){const x=a+(c-a)*i/n,z=b+(d-b)*i/n;for(const [p,q] of [[0,0],[1.4,0],[-1.4,0],[0,1.4],[0,-1.4]])if(w.block[ix(x+p,z+q)]===1)return true}return false}
export const canDig=(w,a,b,c,d)=>!hits(w,a,b,c,d);
function stamp(w,b){for(let z=b.z;z<b.z+b.b;z++)for(let x=b.x;x<b.x+b.a;x++){const k=ix(x,z);w.block[k]=b.down?0:1;w.tall[k]=b.down?.9:b.h+(KINDS[b.kind].roof==='flat'?.6:1.6)}w.vdirty=true;w.ver++}
/* cover nodes: a place to stand and the object that protects it */
function node(w,x,z,ox,oz,q,tag,tall=0){if(x<1||z<1||x>W-1||z>H-1||w.block[ix(x,z)]===1)return;const n={x,z,ox,oz,q,tag,tall,by:0};w.nodes.push(n);const k=(x>>3)+(z>>3)*GW;let b=w.bucket.get(k);if(!b)w.bucket.set(k,b=[]);b.push(n)}
function unnode(w,tag){for(const b of w.bucket.values())for(let i=b.length;i--;)if(b[i].tag===tag){b[i].q=0;b.splice(i,1)}w.nodes=w.nodes.filter(n=>n.tag!==tag)}
function ring8(w,x,z,r,q,n,tag,tall=0){for(let i=0;i<n;i++){const a=i/n*PI*2+.4;node(w,x+Math.cos(a)*(r+.35),z+Math.sin(a)*(r+.35),x,z,q,tag,tall)}}
function bnodes(w,b){const t='b'+b.i,o=.55;for(const [x,z] of [[b.x-o,b.z-o],[b.x+b.a+o,b.z-o],[b.x-o,b.z+b.b+o],[b.x+b.a+o,b.z+b.b+o]]){const cx=b.x+b.a/2,cz=b.z+b.b/2,sx=Math.sign(cx-x),sz=Math.sign(cz-z);
  node(w,x+sx*1.3,z,x+sx*1.3,z+sz*2,.72,t,1);node(w,x,z+sz*1.3,x+sx*2,z+sz*1.3,.72,t,1)}
 for(let x=b.x+3;x<b.x+b.a-2;x+=3){node(w,x,b.z-o,x,b.z+2,.72,t,1);node(w,x,b.z+b.b+o,x,b.z+b.b-2,.72,t,1)}
 for(let z=b.z+3;z<b.z+b.b-2;z+=3){node(w,b.x-o,z,b.x+2,z,.72,t,1);node(w,b.x+b.a+o,z,b.x+b.a-2,z,.72,t,1)}}
export function near(w,x,z,r,f){for(let b=(z-r)>>3;b<=(z+r)>>3;b++)for(let a=(x-r)>>3;a<=(x+r)>>3;a++){const l=w.bucket.get(a+b*GW);if(l)for(const n of l){const d=hyp(n.x-x,n.z-z);if(d<r)f(n,d)}}}
const PLEN={bags:1.7,wire:2.6,hedge:.9,wall:1.5,crate:.5,car:0};
export const inTrench=(w,x,z)=>w.td[clamp(x*2|0,0,W*2-1)+clamp(z*2|0,0,H*2-1)*W*2]<.95;
export const depth=(w,x,z)=>{const d=w.td[clamp(x*2|0,0,W*2-1)+clamp(z*2|0,0,H*2-1)*W*2];return d<.8?-1.25:d<1.3?-1.25*(1.3-d)/.5:0};
/* every lasting change to the ground goes through here */
export function apply(w,m){
 w.log.push(m);const k=m[0];
 if(k==='t'){const [,a,b,c,d]=m;w.segs.push([a,b,c,d]);const x0=clamp((Math.min(a,c)-3)*2|0,0,W*2-1),x1=clamp((Math.max(a,c)+3)*2|0,0,W*2-1),z0=clamp((Math.min(b,d)-3)*2|0,0,H*2-1),z1=clamp((Math.max(b,d)+3)*2|0,0,H*2-1);
   for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const i=x+z*W*2,q=segD(x/2+.25,z/2+.25,a,b,c,d);if(q<w.td[i])w.td[i]=q}
   const L=hyp(c-a,d-b),n=Math.max(1,Math.round(L/1.5)),nx=-(d-b)/L,nz=(c-a)/L;for(let i=0;i<=n;i++)for(const s of [-1,1]){const x=a+(c-a)*i/n,z=b+(d-b)*i/n;node(w,x+nx*s*.42,z+nz*s*.42,x+nx*s*2,z+nz*s*2,.8,'tr',2)}w.ver++}
 else if(k==='c'){const [,x,z,r]=m;w.craters.push(m.slice(1));if(w.craters.length>(W>300?640:330))w.craters.shift();if(r>1.5&&!inTrench(w,x,z))ring8(w,x,z,.25,.42,r>2.3?5:3,'c')}
 else if(k==='b'){const b=w.blds[m[1]];for(const c of m[2])b.cells[c]=1;if(m[3]!==undefined)b.hp=m[3]}
 else if(k==='k'){const b=w.blds[m[1]];b.down=true;b.hp=0;stamp(w,b);unnode(w,'b'+b.i);const r=rng(b.seed+9);for(let i=0;i<b.a*b.b/7;i++){const x=b.x+.8+r()*(b.a-1.6),z=b.z+.8+r()*(b.b-1.6);ring8(w,x,z,.3,.6,3,'r'+b.i)}}
 else if(k==='p'&&STRUCT[m[1]]){const [,t,x,z,a]=m,i=w.props.length,p={i,t,x,z,a,s:m[5]||0,on:1,q:[]};w.props.push(p);const [hx,hz,hh]=STRUCT[t],c=Math.cos(a),s=Math.sin(a);
   for(let v=-9;v<=9;v++)for(let u=-9;u<=9;u++){const X=Math.floor(x)+u,Z=Math.floor(z)+v;if(X<0||Z<0||X>=W||Z>=H)continue;const e=X+.5-x,f=Z+.5-z,lx=e*c-f*s,lz=e*s+f*c;if(Math.abs(lx)<hx&&Math.abs(lz)<hz){const q=X+Z*W;if(w.block[q]!==1){p.q.push(q,w.block[q]);w.block[q]=1;w.tall[q]=hh}}}
   if(hx>1.5)for(const [e,f,o,g] of [[-1,0,1,0],[1,0,-1,0],[0,-1,0,1],[0,1,0,-1]])for(const d of [-.6,0,.6]){const lx=e?e*(hx+.7):d*hx*1.3,lz=f?f*(hz+.7):d*hz*1.3,X=x+lx*c+lz*s,Z=z-lx*s+lz*c;node(w,X,Z,X+(o*c+g*s)*2,Z+(-o*s+g*c)*2,.7,'p'+i,1)}w.vdirty=true;w.ver++}
 else if(k==='p'){const [,t,x,z,a]=m,i=w.props.length,L=PLEN[t]||.9;w.props.push({i,t,x,z,a,on:1});const c=Math.cos(a),s=-Math.sin(a);
   if(t==='bags')for(const e of [-1.1,0,1.1])for(const f of [-1,1])node(w,x+c*e-s*f*.8,z+s*e+c*f*.8,x+c*e+s*f*1.2,z+s*e-c*f*1.2,.66,'p'+i);
   if(t==='hedge')ring8(w,x,z,.6,.34,4,'p'+i);
   if(t==='wall')for(const e of [-1,0,1])for(const f of [-1,1])node(w,x+c*e-s*f*.75,z+s*e+c*f*.75,x+c*e+s*f*1.2,z+s*e-c*f*1.2,.7,'p'+i);
   if(t==='crate')ring8(w,x,z,.75,.58,6,'p'+i);
   if(t==='car'){for(const e of [-1.5,0,1.5])for(const f of [-1,1])node(w,x+c*e-s*f*1.35,z+s*e+c*f*1.35,x+c*e+s*f,z+s*e-c*f,.66,'p'+i);for(let e=-1.8;e<=1.8;e+=.6)for(const f of [-.5,.5]){const q=ix(x+c*e-s*f,z+s*e+c*f);if(!w.block[q])w.block[q]=1}}
   for(let e=-L;e<=L;e+=.8){const q=ix(x+c*e,z+s*e);if(!w.block[q])w.block[q]=t==='wire'?3:2}w.vdirty=true;w.ver++}
 else if(k==='x'){const p=w.props[m[1]];if(!p?.on)return;p.on=0;if(p.q){for(let i=0;i<p.q.length;i+=2){w.block[p.q[i]]=0;w.tall[p.q[i]]=0}unnode(w,'p'+p.i);w.vdirty=true;w.ver++;return}if(p.t!=='car')unnode(w,'p'+p.i);if(p.t==='car')return;const L=PLEN[p.t]||.9,c=Math.cos(p.a),s=-Math.sin(p.a);for(let e=-L;e<=L;e+=.8){const q=ix(p.x+c*e,p.z+s*e);if(w.block[q]>1)w.block[q]=0}w.vdirty=true;w.ver++}
 else if(k==='h'){const i=m[1];if(w.fgone[i])return;w.fgone[i]=1;const F=w.fences[i];for(let v=-1;v<5;v++)for(let u=-1;u<5;u++){const q=ix(F[0]+u,F[1]+v);if(w.fmap[q]===i+1){w.fmap[q]=0;w.low[q]=0}}}
 else if(k==='f'){const t=w.trees[m[1]];if(t.fell)return;t.fell=m[2]||.01;unnode(w,'t'+t.i);const a=m[2];for(const e of [1.2,2.4,3.6])for(const f of [-1,1])node(w,t.x+Math.sin(a)*e+Math.cos(a)*f*.7,t.z+Math.cos(a)*e-Math.sin(a)*f*.7,t.x+Math.sin(a)*e-Math.cos(a)*f,t.z+Math.cos(a)*e+Math.sin(a)*f,.46,'log')}
 else if(k==='w'){const [,kind,x,z,a]=m;w.wrecks.push({kind,x,z,a,side:m[5],t:0});ring8(w,x,z,2,.62,9,'w');for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){const q=ix(x+u,z+v);if(!w.block[q])w.block[q]=2}w.vdirty=true;w.ver++}
}
/* line of sight: buildings block it, except from or to someone inside or above */
export function sight(w,ax,az,ay,bx,bz,by,smoke){
 const d=hyp(bx-ax,bz-az),n=Math.ceil(d);for(let i=1;i<n;i++){const t=i/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t,h=w.tall[ix(x,z)];if(h>1.5&&h>ay+(by-ay)*t)return false}
 if(smoke)for(const s of smoke)if(segD(s.x,s.z,ax,az,bx,bz)<s.r*.8)return false;return true}
export function walkable(w,a,b,c,d,veh){const g=veh?vgrid(w):w.block,n=Math.ceil(hyp(c-a,d-b)*1.7)||1;for(let i=0;i<=n;i++){const v=g[ix(a+(c-a)*i/n,b+(d-b)*i/n)];if(v===1||(veh&&v))return false}return true}
export function vgrid(w){if(!w.vdirty)return w.vblk;const o=w.vblk;o.fill(0);for(let z=0;z<H;z++)for(let x=0;x<W;x++){const v=w.block[x+z*W];if(v===1||v===2)for(let b=-2;b<3;b++)for(let a=-2;a<3;a++)if(a*a+b*b<6){const X=x+a,Z=z+b;if(X>=0&&Z>=0&&X<W&&Z<H)o[X+Z*W]=1}}w.vdirty=false;
 // only ground that can be driven to from the bases counts, so armour never waits for a road that does not exist
 let n=0;const Q=P;for(const h of w.hq)for(let r=0,ok=0;r<14&&!ok;r++)for(let a=0;a<16&&!ok;a++){const i=ix(h.x+Math.cos(a*.4)*r,h.z+Math.sin(a*.4)*r);if(o[i]===0){o[i]=9;Q[n++]=i;ok=1}else if(o[i]===9)ok=1}
 for(let k=0;k<n;k++){const i=Q[k],x=i%W;if(x>0&&o[i-1]===0){o[i-1]=9;Q[n++]=i-1}if(x<W-1&&o[i+1]===0){o[i+1]=9;Q[n++]=i+1}if(i>=W&&o[i-W]===0){o[i-W]=9;Q[n++]=i-W}if(i<N-W&&o[i+W]===0){o[i+W]=9;Q[n++]=i+W}}
 for(let i=0;i<N;i++)o[i]=o[i]===9?0:1;return o}
const G=new Float32Array(NMAX),P=new Int32Array(NMAX),M=new Int32Array(NMAX);let mark=0;const heapI=new Int32Array(NMAX*3),heapF=new Float32Array(NMAX*3);
export function freeNear(w,x,z,veh){const g=veh?vgrid(w):w.block;x=clamp(x,1.5,W-1.5);z=clamp(z,1.5,H-1.5);const bad=v=>veh?v:v===1;if(!bad(g[ix(x,z)]))return{x,z};for(let r=1;r<16;r++){let best=null,bd=1e9;for(let i=0;i<r*8;i++){const a=i/(r*8)*PI*2,u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;if(u<1||v<1||u>W-1||v>H-1||bad(g[ix(u,v)]))continue;const d=hyp(u-x,v-z);if(d<bd){bd=d;best={x:u,z:v}}}if(best)return best}return{x,z}}
/* dg: how dangerous each 8 m square looks to this side, so men walk around a field of fire */
export function route(w,ax,az,bx,bz,veh,dg){
 const g=veh?vgrid(w):w.block;const s=freeNear(w,ax,az,veh),e=freeNear(w,bx,bz,veh);if(walkable(w,s.x,s.z,e.x,e.z,veh)&&(veh||hyp(ax-bx,az-bz)<12))return[[e.x,e.z]];
 mark++;let n=0;const si=ix(s.x,s.z),ei=ix(e.x,e.z),ex=ei%W,ez=ei/W|0;const push=(i,f)=>{let k=n++;while(k){const p=(k-1)>>1;if(heapF[p]<=f)break;heapF[k]=heapF[p];heapI[k]=heapI[p];k=p}heapF[k]=f;heapI[k]=i};
 const pop=()=>{const r=heapI[0],f=heapF[--n],i=heapI[n];let k=0;for(;;){let c=k*2+1;if(c>=n)break;if(c+1<n&&heapF[c+1]<heapF[c])c++;if(heapF[c]>=f)break;heapF[k]=heapF[c];heapI[k]=heapI[c];k=c}heapF[k]=f;heapI[k]=i;return r};
 G[si]=0;P[si]=-1;M[si]=mark;push(si,0);let found=false,guard=0;const lo=veh?1:.72,far=hyp(s.x-e.x,s.z-e.z),hw=lo*(far>150?1.55:far>36?1.22:1);
 while(n&&guard++<(N>90000?150000:60000)){const c=pop();if(c===ei){found=true;break}const cx=c%W,cz=c/W|0;
  for(let dz=-1;dz<2;dz++)for(let dx=-1;dx<2;dx++){if(!dx&&!dz)continue;const x=cx+dx,z=cz+dz;if(x<0||z<0||x>=W||z>=H)continue;const i=x+z*W,v=g[i];if(v===1||(veh&&v))continue;if(dx&&dz){const p=g[cx+dx+cz*W],q=g[cx+(cz+dz)*W];if(p===1||q===1||(veh&&(p||q)))continue}
   let k=v===3?(w.wet[i]===2?2.4:5):v===2?2:1;if(dg)k*=1+dg[(x>>3)+(z>>3)*GW];if(!veh&&w.td[x*2+1+(z*2+1)*W*2]<1)k*=lo;const q=G[c]+k*(dx&&dz?1.414:1);if(M[i]!==mark||q<G[i]-1e-4){G[i]=q;P[i]=c;M[i]=mark;push(i,q+hyp(x-ex,z-ez)*hw)}}}
 if(!found)return[];const cells=[];for(let c=ei;c>=0;c=P[c])cells.push([c%W+.5,(c/W|0)+.5]);cells.reverse();
 const tr=(p)=>!veh&&inTrench(w,p[0],p[1]);const out=[];let i=0;while(i<cells.length-1){let j=Math.min(cells.length-1,i+18);const it=tr(cells[i]);while(j>i+1){let ok=walkable(w,cells[i][0],cells[i][1],cells[j][0],cells[j][1],veh);if(ok&&it)for(let k=i;k<=j&&ok;k++){const t=(k-i)/(j-i);if(tr(cells[k])&&!inTrench(w,cells[i][0]+(cells[j][0]-cells[i][0])*t,cells[i][1]+(cells[j][1]-cells[i][1])*t))ok=false}if(ok&&!it)for(let k=i+1;k<j;k++)if(tr(cells[k])){ok=false;break}if(ok)break;j--}out.push(cells[j]);i=j}
 if(out.length)out[out.length-1]=[e.x,e.z];return out}
/* where people fire from inside a building: roofs with a parapet first, then windows facing the threat */
export function posts(b,tx,tz){const flat=KINDS[b.kind].roof==='flat',o=[],cx=b.x+b.a/2,cz=b.z+b.b/2,L=hyp(tx-cx,tz-cz)||1,ux=(tx-cx)/L,uz=(tz-cz)/L;
 for(let c=0;c<b.per;c++){const f=cellFace(b,c),s=f.nx*ux+f.nz*uz;if(flat)o.push({x:f.x-f.nx*.75,z:f.z-f.nz*.75,y:b.h+.1,a:Math.atan2(f.nx,f.nz),s:s+.15,c:-1});for(let k=0;k<b.f;k++)if(b.types[k*b.per+c]===1||b.cells[k*b.per+c])o.push({x:f.x+f.nx*.02,z:f.z+f.nz*.02,y:k*FH+.12,a:Math.atan2(f.nx,f.nz),s:s+k*.1,c:k*b.per+c})}
 return o.sort((p,q)=>q.s-p.s)}
export function cellFace(b,c){if(c<b.nx)return{x:b.x+c*3+1.5,z:b.z,nx:0,nz:-1};c-=b.nx;if(c<b.nz)return{x:b.x+b.a,z:b.z+c*3+1.5,nx:1,nz:0};c-=b.nz;if(c<b.nx)return{x:b.x+b.a-c*3-1.5,z:b.z+b.b,nx:0,nz:1};c-=b.nx;return{x:b.x,z:b.z+b.b-c*3-1.5,nx:-1,nz:0}}
export const bldAt=(w,x,z)=>w.blds.find(b=>!b.down&&x>=b.x-.2&&x<=b.x+b.a+.2&&z>=b.z-.2&&z<=b.z+b.b+.2);
