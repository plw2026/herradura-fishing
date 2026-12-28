// The battlefield: made from a seed, changed only through apply(), so a save or a rival's phone can rebuild it exactly.
import {street} from './street.js?v=p86';
import {quarters,WALLS} from './oasis.js?v=p86';
import {hugePoints,hugeRoads,hugeRiverPath,roadField,hugeLand,hugeWoods} from './theatre.js?v=p86';
export let W=160,H=104,N=W*H;
export const SIZES={s:[160,104],m:[256,164],l:[340,212],x:[480,304],g:[640,400],t:[2024,1264]},HOODS={s:[160,104],m:[224,144],l:[331,227],x:[441,275],g:[552,359]},NMAX=640*400,vast=k=>k==='x'||k==='g'||k==='t',huge=k=>k==='t';
/* the danger map is cut in 8 m squares, DG of them in a row */
export let DG=96;
export function resize(k,T=SIZES){const [a,b]=T[k]||T.s;W=a;H=b;N=a*b;DG=W>768?Math.ceil(W/8):96;grow()}
/* things an army puts up: half width, half depth, height that blocks the view */
export const STRUCT={hq:[5,4,3.3],barr:[5,3,2.9],fact:[6,4.5,4.6],depot:[4,3,1.4],radar:[2.4,2.4,1.4],fob:[3.6,3,2.2],tower:[1.1,1.1,0],jam:[1,1,0],mast:[2.4,2.2,1.6],bunker:[2.3,2,1.7],med:[4.6,3.3,2.9],guns:[3.9,3.3,1],air:[3.4,2.6,2.7],pad:[0,0,0]};
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,PI=Math.PI;
export function rng(s){s=s>>>0||1;return()=>{s=Math.imul(s^s>>>15,1|s);s=s+Math.imul(s^s>>>7,61|s)^s;s=s+0x6D2B79F5|0;return((s^s>>>14)>>>0)/4294967296}}
export const ix=(x,z)=>clamp(x|0,0,W-1)+clamp(z|0,0,H-1)*W;
export const KINDS={ // w,d in 3 m modules; wall = the surfaces it may be built with
 house:{w:3,d:2,f:1,wall:[2,3,4,3],roof:'gable',hp:260},cottage:{w:2,d:2,f:1,wall:[3,3,7],roof:'gable',hp:210},barn:{w:4,d:3,f:1,wall:[6,6,5],roof:'tin',hp:230},
 block:{w:6,d:3,f:3,wall:[0,1,5],roof:'flat',hp:900},shop:{w:4,d:3,f:2,wall:[2,5,4],roof:'flat',hp:520},villa:{w:3,d:3,f:2,wall:[14],roof:'flat',hp:460},hut:{w:2,d:2,f:1,wall:[14],roof:'flat',hp:220},
 tower:{w:6,d:3,f:5,wall:[1,0],roof:'flat',hp:1300},church:{w:4,d:2,f:2,wall:[3],roof:'church',hp:620},factory:{w:7,d:4,f:2,wall:[4,5],roof:'saw',hp:1000},farm:{w:3,d:2,f:2,wall:[4,2,3],roof:'gable',hp:420}};
// what stands in the hood
Object.assign(KINDS,{
 row:{w:2,d:3,f:2,wall:[4,5,4,4],roof:'flat',hp:620},home:{w:3,d:3,f:2,wall:[3,7,2,6,3],roof:'gable',hp:480},bung:{w:3,d:3,f:1,wall:[7,3,2,7],roof:'gable',hp:380},
 store:{w:4,d:3,f:2,wall:[4,2,5,14],roof:'flat',hp:700},apt:{w:5,d:3,f:4,wall:[5,4,0,4],roof:'flat',hp:1500},gar:{w:2,d:2,f:1,wall:[7,8,0],roof:'flat',hp:300},high:{w:6,d:4,f:8,wall:[0,5,4],roof:'flat',hp:3200},ware:{w:7,d:4,f:2,wall:[8,4,0],roof:'flat',hp:1500}});export const TAG='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const FH=2.9;export const floorH=FH;
export const _i={segD:(...a)=>segD(...a),stamp:(...a)=>stamp(...a),bnodes:(...a)=>bnodes(...a),ring8:(...a)=>ring8(...a)};
export function build(cfg){if(cfg.biome==='hood')return street(cfg);
 resize(cfg.size||'s');const r=rng(cfg.seed),desert=cfg.biome==='desert',big=!!cfg.size&&cfg.size!=='s',CZ=H/2,HG=huge(cfg.size);
 const w={cfg,desert,trees:[],blds:[],props:[],segs:[],craters:[],wrecks:[],roads:[],fences:[],poles:[],nodes:[],bucket:new Map(),log:[],
  low:new Uint8Array(N),wet:new Uint8Array(N),river:null,bridges:[],fields:[],round:[],fmap:new Uint16Array(N),fgone:[],block:new Uint8Array(N),vblk:new Uint8Array(N),tall:new Float32Array(N),td:new Float32Array(N*4).fill(9),ver:0,vdirty:true,
  hq:[{x:big?13:9,z:CZ},{x:W-(big?13:9),z:CZ}],points:[]};
 const mid=W/2,j=()=>(r()-.5)*8;
 const at=(a,b)=>({x:W*a+j()*.5,z:H*b+j()*.4});
 w.points=HG?hugePoints(w,r):(!big?[{x:mid-4+j(),z:19+j()*.4},{x:mid,z:52},{x:mid+4+j(),z:85+j()*.4}]:vast(cfg.size)?(cfg.rules==='front'?[at(.165,.56),at(.275,.30),at(.385,.64),at(.5,.5),at(.615,.36),at(.725,.70),at(.835,.44)]:[at(.5,.10),at(.27,.24),at(.5,.5),at(.73,.76),at(.5,.90),at(.27,.74),at(.73,.26),at(.16,.48),at(.84,.52)]):cfg.rules==='front'?[at(.21,.56),at(.355,.34),at(.5,.5),at(.645,.66),at(.79,.44)]:[at(.52,.135),at(.29,.34),at(.5,.5),at(.71,.66),at(.48,.865)]).map((p,i)=>({x:Math.round(p.x),z:Math.round(p.z),tag:TAG[i]}));
 // roads: one along the valley, one across it, and a farm track
 const wob=(a,b,k)=>{const o=[];const n=12;for(let i=0;i<=n;i++){const t=i/n;o.push([a[0]+(b[0]-a[0])*t+Math.sin(t*PI*k)*4,a[1]+(b[1]-a[1])*t+Math.sin(t*PI*(k+1)+1)*3.2])}return o};
 if(!big)w.roads=[wob([-6,50],[W+6,55],2),wob([72,-6],[90,H+6],2),wob([18,-6],[58,H+6],1)];
 else if(HG)w.roads=hugeRoads(w,r);else if(vast(cfg.size))vastRoads(w,r,cfg);else grandRoads(w,r,cfg);
 w.roads.forEach((p,i)=>p.k=p.k||(i<2&&!desert||i<1?'a':'d'));if(HG)w.rdf=roadField(w);if(big&&cfg.river!==0&&!desert)river(w,r,HG);
 const RF=w.rdf,onRoad=RF?(x,z,m)=>RF[ix(x,z)]<m*4:(x,z,m)=>w.roads.some(p=>p.some((q,i)=>i&&segD(x,z,p[i-1][0],p[i-1][1],q[0],q[1])<m));
 const EX=big?33:20,put=(kind,x,z,rot)=>{const k=KINDS[kind],a=(rot?k.d:k.w)*3,b=(rot?k.w:k.d)*3;x=Math.round(x-a/2);z=Math.round(z-b/2);
  if(x<EX||z<4||x+a>W-EX||z+b>H-4)return;if(w.river)for(let u=x-2;u<=x+a+2;u+=1.5)for(let v=z-2;v<=z+b+2;v+=1.5)if(w.wet[ix(u,v)])return;
  if(w.blds.some(q=>x<q.x+q.a+2.6&&q.x<x+a+2.6&&z<q.z+q.b+2.6&&q.z<z+b+2.6))return;
  for(let u=x;u<=x+a;u+=1.5)for(let v=z;v<=z+b;v+=1.5)if(onRoad(u,v,desert?4.3:big?3.3:2.6))return;
  if(w.points.some(p=>hyp(p.x-clamp(p.x,x,x+a),p.z-clamp(p.z,z,z+b))<(desert?6.5:big?4.6:3.2)))return;
  const nx=a/3,nz=b/3,per=2*(nx+nz),B={i:w.blds.length,kind,x,z,a,b,rot,nx,nz,per,f:k.f,h:k.f*FH,hp:k.hp,max:k.hp,down:false,cells:new Uint8Array(per*k.f),types:[],seed:(r()*1e6)|0};
  const q=rng(B.seed),door=(q()*per)|0;for(let f=0;f<k.f;f++)for(let c=0;c<per;c++)B.types.push(f===0&&c===door?2:q()<(kind==='barn'?.12:kind==='block'?.86:.62)?1:0);
  {const l=desert&&WALLS[kind]||k.wall;B.wall=l[(q()*l.length)|0]}B.door=door;w.blds.push(B);return B};
 const town=['house','cottage','block','shop','house','cottage'];
 const ring=(cx,cz,n,R,list)=>{for(let i=0,t=0;t<n&&i<n*9;i++){const a=r()*PI*2,d=6+r()*R;if(put(list[(r()*list.length)|0],cx+Math.cos(a)*d*1.25,cz+Math.sin(a)*d,r()<.5))t++}};
 if(desert)quarters(w,r,put,ring,onRoad);else if(HG)hugeLand(w,r,put,ring);else if(vast(cfg.size))vastLand(w,r,put,ring,desert);else if(big)grandTown(w,r,put,ring,desert,mid);else{put('block',mid+13,40,false);
 ring(mid,52,12,19,town);
 ring(w.points[0].x,w.points[0].z,3,11,['barn','house','cottage']);
 ring(w.points[2].x,w.points[2].z,3,11,['barn','cottage']);
 ring(42,72,2,9,['house','barn']);ring(118,32,2,9,['house','barn'])}
 for(const b of w.blds)stamp(w,b);if(cfg.jobs&&big)deal(w,onRoad);
 // trees: woods on the edges, single trees and shrubs in the fields
 const tree=(x,z,k)=>{if(x<2||z<2||x>W-2||z>H-2||w.block[ix(x,z)]||onRoad(x,z,2.4)||w.wet[ix(x,z)]||hyp(x-w.hq[0].x,z-CZ)<(big?27:11)||hyp(x-w.hq[1].x,z-CZ)<(big?27:11)||w.round.some(p=>hyp(p[1]-x,p[2]-z)<p[3]+2)||w.points.some(p=>hyp(p.x-x,p.z-z)<4))return;
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(w.block[ix(x+a,z+b)])return;w.trees.push({i:w.trees.length,x,z,k,s:.8+r()*.55,a:r()*6.3,fell:0})};
 fieldsOf(w,r,desert);const KA=big?W*H/16640:1;
 for(let i=0;i<150*Math.sqrt(KA)*(big?1.25:1);i++){const e=r();tree(r()*W,e<.45?r()*9:e<.9?H-r()*9:r()*H,desert?(r()<.5?2:3):(r()<.62?0:1))}
 for(let i=0;i<5*KA;i++){const cx=28+r()*(W-56),cz=12+r()*(H-24);for(let k=0;k<(big?11:7);k++)tree(cx+(r()-.5)*13,cz+(r()-.5)*10,desert?(r()<.6?2:3):(r()<.55?0:r()<.6?1:3))}
 for(let i=0;i<46*KA;i++)tree(r()*W,r()*H,3);
 if(HG&&!desert)hugeWoods(w,r,tree);
 const row=(ax,az,bx,bz,gap)=>{const n=HG?Math.max(1,hyp(bx-ax,bz-az)/gap|0):hyp(bx-ax,bz-az)/gap|0;for(let i=0;i<=n;i++)if(r()<.86)tree(ax+(bx-ax)*i/n+(r()-.5)*1.4,az+(bz-az)*i/n+(r()-.5)*1.4,desert?2:0)};
 if(big)belts(w,r,row,desert);else{const t=w.roads[2];for(let i=2;i<t.length-1;i++){const [a,b]=t[i-1],[c,d]=t[i],L=hyp(c-a,d-b)||1,nx=-(d-b)/L*3.6,nz=(c-a)/L*3.6;row(a+nx,b+nz,c+nx,d+nz,desert?9:4.6)}}
 if(desert)for(const b of w.blds){const n=b.f>2?2:1;for(let i=0;i<n;i++)if(r()<.62){const a=r()*2|0,e=r()<.5;tree(a?b.x+(e?-2.4:b.a+2.4):b.x+r()*b.a,a?b.z+r()*b.b:b.z+(e?-2.4:b.b+2.4),2)}}
 if(!desert&&!big)for(let i=0;i<4;i++){const x=36+r()*88,z=12+r()*78,h=r()<.5;row(x,z,x+(h?20:3),z+(h?3:16),3.4)}
 // a fence can be jumped by a man and flattened by anything heavier
 const fence=(a,b,v)=>{const i=w.fences.length;w.fences.push([a,b,v]);w.fgone.push(0);for(let k=.2;k<3;k+=.7){const q=ix(a+(v?0:k),b+(v?k:0));if(!w.block[q]&&!w.fmap[q]){w.fmap[q]=i+1;w.low[q]=1}}};
 // yards: stone walls, crates and cars around the houses
 const clear=(x,z,m)=>{for(let a=-m;a<=m;a++)for(let b=-m;b<=m;b++)if(w.block[ix(x+a,z+b)]||w.wet[ix(x+a,z+b)])return false;return x>18&&x<W-18&&z>3&&z<H-3&&!w.points.some(p=>hyp(p.x-x,p.z-z)<4)};
 for(const b of w.blds){if(['block','tower','factory','church'].includes(b.kind)||b.kind==='barn'&&r()<.6)continue;const side=r()*4|0,d=3+r()*1.6;for(const sd of desert&&b.kind!=='shop'?[side,(side+1)%4,(side+2)%4].slice(0,2+(r()<.6?1:0)):r()<.5?[side]:[side,(side+1)%4]){const h=sd%2===0,L=h?b.a:b.b,n=Math.max(2,Math.round((L+d)/3)),gap=1+(r()*(n-1)|0);for(let i=0;i<n;i++){if(i===gap)continue;const o=(i+.5)*3-(n*3-L)/2,x=h?b.x+o:sd===1?b.x+b.a+d:b.x-d,z=h?(sd===0?b.z-d:b.z+b.b+d):b.z+o;if(!clear(x,z,1)||onRoad(x,z,desert?4.6:3.1))continue;
    if(desert||b.kind!=='cottage')apply(w,['p','wall',+x.toFixed(1),+z.toFixed(1),h?0:+(PI/2).toFixed(2)]);else fence(h?x-1.5:x,h?z:z-1.5,h?0:1)}}
  if(r()<.55){const e=r()*4|0,x=b.x+(e===1?b.a+1.3:e===3?-1.3:r()*b.a),z=b.z+(e===0?-1.3:e===2?b.b+1.3:r()*b.b);if((!desert||!onRoad(x,z,3.4))&&clear(x,z,0))apply(w,["p","crate",+x.toFixed(1),+z.toFixed(1),+(r()*3).toFixed(2)])}}
 for(let i=0,t=0;i<(desert?150:60)*KA&&t<(desert?16:8)*KA;i++){const rd=w.roads[r()<.6?0:1],k=2+(r()*(rd.length-3)|0),[a,c]=rd[k],[e,f]=rd[k+1],L=hyp(e-a,f-c)||1,sd=r()<.5?1:-1,x=a-(f-c)/L*sd*((desert?3.7:2.6)+r()*1.6),z=c+(e-a)/L*sd*((desert?3.7:2.6)+r()*1.6);if(desert&&onRoad(x,z,3.6))continue;if(x<34||x>W-34||!clear(x,z,2)||w.props.some(p=>p.t==='car'&&hyp(p.x-x,p.z-z)<(desert?6:9)))continue;apply(w,['p','car',+x.toFixed(1),+z.toFixed(1),+(-Math.atan2(f-c,e-a)+(r()-.5)*.7).toFixed(2)]);t++}
 // farm fences and power poles
 for(let i=0;i<7*KA;i++){const x=30+r()*(W-64),z=10+r()*(H-20),h=r()<.5,n=3+(r()*4|0);for(let k=0;k<n;k++){const a=x+(h?k*3:0),b=z+(h?0:k*3);if(!w.block[ix(a,b)]&&!w.block[ix(a+(h?3:0),b+(h?0:3))]&&!onRoad(a+(h?1.5:0),b+(h?0:1.5),2.6))fence(a,b,h?0:1)}}
 const rd=w.roads[0];for(let i=1;i<rd.length;i++)w.poles.push([rd[i][0],rd[i][1]-4.2]);
 w.poles=w.poles.filter(p=>p[0]>3&&p[0]<W-3&&!w.block[ix(p[0],p[1])]);
 for(const t of w.trees)if(t.k<3)ring8(w,t.x,t.z,.75,.42,5,'t'+t.i);
 for(const b of w.blds)bnodes(w,b);
 for(let i=0;i<34*KA;i++){const x=24+r()*(W-48),z=6+r()*(H-12);if(!w.block[ix(x,z)]&&!w.wet[ix(x,z)])apply(w,['c',x,z,.9+r()*r()*2.6,(r()*4)|0])}
 // opening trenches: each army holds a zigzag line, the middle keeps an older broken one
 if(cfg.trenches!==false&&!desert){
  const line=(x0,z0,z1,dir)=>{let px=x0,pz=z0;for(let z=z0;z<z1;){const nz=Math.min(z1,z+4+r()*3.5),nx=x0+(r()-.5)*5;if(!hits(w,px,pz,nx,nz))apply(w,['t',px,pz,nx,nz]);if(r()<.34&&!hits(w,nx,nz,nx+dir*7,nz+(r()-.5)*4))apply(w,['t',nx,nz,nx+dir*(5+r()*4),nz+(r()-.5)*5]);px=nx;pz=nz;z=nz}};
  if(big){const a=W*.255,b=W-a,c=W*.415,d=W-c,h=H/2;for(const [x,D] of [[a,-1],[b,1]]){line(x,9,h-9,D);line(x+D*-1,h+8,H-9,D)}line(c,h+20,H-12,-1);line(d,10,h-20,1);if(cfg.rules==='front')line(W*.5,8,h-22,1);if(vast(cfg.size)){line(W*.335,12,h-26,-1);line(W*.665,h+26,H-12,1);line(W*.56,h+30,H-14,1);line(W*.44,14,h-30,-1)}}
  else{line(47,8,42,-1);line(48,60,96,-1);line(113,8,44,1);line(112,60,96,1);line(68,70,97,-1);line(93,6,34,1)}
  for(const [x,s] of big?[[W*.255+6,1],[W-W*.255-6,-1]]:[[52,1],[108,-1]])for(let i=0;i<9*(big?1.4:1);i++){const z=9+i*10.5+r()*3;if(!w.block[ix(x,z)]&&!w.wet[ix(x,z)]&&!onRoad(x,z,3))apply(w,['p',i%3===1?'hedge':'wire',x+(r()-.5)*3,z,i%3===1?0:PI/2+(r()-.5)*.4])}
 }
 for(const [u,v,a] of [[-5,-5,0],[6,6,PI],[2,-7,PI/2],[-6,5,PI/2]])for(const [q,p] of (big?w.points:[{x:80,z:52}]).entries()){const x=p.x+u,z=p.z+v;if(!w.block[ix(x,z)]&&!w.wet[ix(x,z)])apply(w,['p','bags',x,z,a])}
 for(const a of w.set||[])if(clear(a[2],a[3],1)&&!onRoad(a[2],a[3],4.6)&&!w.props.some(p=>hyp(p.x-a[2],p.z-a[3])<(p.t==='wall'?1.6:2.4)))apply(w,['p',a[1],a[2],a[3],a[4]]);
 scars(w);
 for(let s=0;s<2;s++){const h=w.hq[s],d=s?-1:1;for(const [a,b,t] of [[7,-6,0],[8,0,0],[7,6,0]])apply(w,['p','bags',h.x+a*d,h.z+b,PI/2])}
 w.rdg=new Uint8Array(N);for(const p of w.roads)for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[c,d]=p[i],L=hyp(c-a,d-b),n=Math.ceil(L);for(let k=0;k<=n;k++){const x=a+(c-a)*k/n,z=b+(d-b)*k/n;for(let u=-2;u<3;u++)for(let v=-2;v<3;v++)if(u*u+v*v<6&&x+u>=0&&z+v>=0&&x+u<W&&z+v<H)w.rdg[ix(x+u,z+v)]=1}}
 if(big)open3(w);w.log=[];return w}
/* what each place is good for, the same for both sides, and the building that shows it from far away */
const MARK={fac:'fact',dep:'depot',bar:'barr',rad:'mast',med:'med',gun:'guns',air:'air'};
function deal(w,onRoad){const r=rng(w.cfg.seed+771),P=w.points,n=P.length,J=w.jobs=Array(n),two=a=>r()<.5?a:a.slice().reverse(),front=w.cfg.rules==='front';
 if(w.hjobs)w.hjobs.forEach((k,i)=>J[i]=k);else if(front){const l=two(['bar','rad']);for(let i=0;i<n;i++){const e=Math.min(i,n-1-i);J[i]=n&1&&i===n>>1?'fac':e===0?'dep':l[(e-1)%2]}if(n>5)J[(n>>1)-1]=J[(n>>1)+1]='gun'}
 else if(n>7){J[2]='fac';[J[0],J[4]]=two(['gun','air']);const l=two(['bar','rad']);J[1]=J[6]=l[0];J[3]=J[5]=l[1];J[7]=J[8]='dep';if(r()<.5)J[5]=J[6]='med'}
 else{J[2]='fac';[J[0],J[4]]=two(['gun','rad']);J[1]=J[3]=pickr(r,['bar','med','air'])}
 P.forEach((p,i)=>{const k=MARK[J[i]],[hx,hz]=STRUCT[k];for(let q=0;q<150;q++){const a=r()*6.28,d=8+hx+q*.12,x=Math.round(p.x+Math.cos(a)*d*1.15),z=Math.round(p.z+Math.sin(a)*d);let ok=x>34&&x<W-34&&z>hz+4&&z<H-hz-4;for(let u=-hx-1.6;ok&&u<=hx+1.6;u+=.8)for(let v=-hz-1.6;v<=hz+1.6;v+=.8)if(w.block[ix(x+u,z+v)]||w.wet[ix(x+u,z+v)]){ok=false;break}
   if(!ok||w.round.some(o=>hyp(o[1]-x,o[2]-z)<o[3]+hx+2)||onRoad(x-hx,z,3.4)||onRoad(x+hx,z,3.4)||onRoad(x,z-hz,3.4)||onRoad(x,z+hz,3.4)||onRoad(x,z,4))continue;apply(w,['p',k,x,z,p.x<W/2?0:PI]);break}})}
const pickr=(r,a)=>a[r()*a.length|0];
/* armour must be able to drive to every sector: whatever stands in the way and can be carried off, is */
function open3(w){for(let q=0;q<4;q++){const g=vgrid(w),R=[8,13,19,27][q];let bad=0;for(const p of w.points){let ok=0;for(let a=-4;a<5;a++)for(let b=-4;b<5;b++)if(!g[ix(p.x+a,p.z+b)])ok=1;if(ok)continue;bad=1;for(const o of w.props){if(o.t==='gone'||hyp(o.x-p.x,o.z-p.z)>R)continue;unnode(w,'p'+o.i);const L=o.t==='car'?2:PLEN[o.t]||.9,c=Math.cos(o.a),s=-Math.sin(o.a);for(let e=-L-.4;e<=L+.4;e+=.3)for(const f of o.t==='car'?[-.5,0,.5]:[0]){const k=ix(o.x+c*e-s*f,o.z+s*e+c*f);if(w.wet[k]||w.blds.some(b=>!b.down&&o.x+c*e-s*f>=b.x&&o.x+c*e-s*f<b.x+b.a&&o.z+s*e+c*f>=b.z&&o.z+s*e+c*f<b.z+b.b))continue;w.block[k]=0}o.t='gone';o.on=0;w.vdirty=true}}if(!bad)return}}
/* the war was here before you: holes in the walls, whole houses gone, burnt armour on the roads, trees cut to splinters */
function scars(w){const r=rng(w.cfg.seed+4111),mid=W/2,F=w.cfg.size&&w.cfg.size!=='s',far=(x,z,m)=>w.points.every(p=>hyp(p.x-x,p.z-z)>m)&&w.hq.every(p=>hyp(p.x-x,p.z-z)>m);
 for(const b of w.blds){const cx=b.x+b.a/2,cz=b.z+b.b/2,near=1-Math.min(1,Math.abs(cx-mid)/(W*.46)),k=r();if(k<.05+.13*near&&far(cx,cz,17)&&b.kind!=='church'){apply(w,['k',b.i]);continue}if(k<.30+.34*near){const c0=r()*b.per|0,l=[];for(let f=b.f-1;f>=0;f--)for(let c=0;c<b.per;c++){const d=Math.min((c-c0+b.per)%b.per,(c0-c+b.per)%b.per);if(d<=1+(f===b.f-1?1:0)-(r()<.4?1:0)&&(f>0||b.f===1&&r()<.6||r()<.35)&&b.types[c+f*b.per]!==2)l.push(c+f*b.per)}if(l.length)apply(w,['b',b.i,l,Math.round(b.hp*(.62+.2*r()))])}}
 const n=F?Math.round(3+W*H/16640*1.6):2;for(let i=0,t=0;t<n&&i<120;i++){const rd=w.roads[r()*w.roads.length|0],k=1+(r()*(rd.length-2)|0),[a,c]=rd[k],[e,f]=rd[k+1]||rd[k-1],x=a+(r()-.5)*7,z=c+(r()-.5)*7;if(x<40||x>W-40||z<8||z>H-8||!far(x,z,9)||w.wet[ix(x,z)])continue;let ok=1;for(let u=-3;u<4;u++)for(let v=-3;v<4;v++)if(w.block[ix(x+u,z+v)])ok=0;if(!ok)continue;apply(w,['w',['tank','ifv','truck','ifv'][r()*4|0],+x.toFixed(1),+z.toFixed(1),+(Math.atan2(e-a,f-c)+(r()-.5)*1.6).toFixed(2),x<mid?1:0]);t++}
 for(const p of w.props)if(p.t==='car'&&p.on&&r()<.18+.42*(1-Math.min(1,Math.abs(p.x-mid)/(W*.44))))apply(w,['x',p.i]);
 for(const t of w.trees){const near=1-Math.min(1,Math.abs(t.x-mid)/(W*.40));if(t.k<2&&r()<.06+.34*near)t.dead=1}}
/* the largest map: seven or nine places worth fighting for, three roads side by side and lanes between them */
export function spline(pts,k){const o=[];for(let i=1;i<pts.length;i++){const p=pts[Math.max(0,i-2)],a=pts[i-1],b=pts[i],n=pts[Math.min(pts.length-1,i+1)],L=Math.max(2,Math.round(hyp(b[0]-a[0],b[1]-a[1])/9));for(let q=i>1?1:0;q<=L;q++){const t=q/L,t2=t*t,t3=t2*t,f=c=>.5*(2*a[c]+(b[c]-p[c])*t+(2*p[c]-5*a[c]+4*b[c]-n[c])*t2+(-p[c]+3*a[c]-3*b[c]+n[c])*t3);o.push([f(0),f(1)])}}o.k=k;return o}
function vastRoads(w,r,cfg){const P=w.points,h=w.hq,j=k=>(r()-.5)*k,q=(p,a=0,b=0)=>[p.x+a,p.z+b],S=spline;
 if(cfg.rules==='front')w.roads=[S([[-8,h[0].z+2],q(h[0],14,2),...P.map((p,i)=>q(p,0,i%2?5:-4)),q(h[1],-14,2),[W+8,h[1].z+2]],'a'),S([[W*.47+j(9),-8],[W*.48,H*.22],q(P[3],3),[W*.53,H*.78],[W*.52+j(9),H+8]],'a'),S([[W*.08,-8],[W*.17,H*.16],[W*.38,H*.13+j(6)],[W*.62,H*.15],[W*.84,H*.18],[W*.93,-8]],'d'),S([[W*.07,H+8],[W*.16,H*.86],[W*.36,H*.87+j(6)],[W*.62,H*.86],[W*.85,H*.83],[W*.94,H+8]],'d'),S([[W*.27,-8],q(P[1],-3),[W*.30,H*.55],[W*.27,H+8]],'d'),S([[W*.72,-8],[W*.70,H*.42],q(P[5],3),[W*.73,H+8]],'d')];
 else w.roads=[S([[-8,h[0].z+2],q(h[0],16,2),q(P[7],0,3),[W*.33,H*.52+j(5)],q(P[2],0,-3),[W*.67,H*.48+j(5)],q(P[8],0,-3),q(h[1],-16,2),[W+8,h[1].z+2]],'a'),S([[W*.53,-8],q(P[0],4),[W*.53,H*.31],q(P[2],3),[W*.47,H*.69],q(P[4],-4),[W*.46,H+8]],'a'),S([[W*.10,-8],[W*.17,H*.20],q(P[1],0,-3),q(P[0],0,4),q(P[6],0,-3),[W*.84,H*.22],[W*.91,-8]],'d'),S([[W*.09,H+8],[W*.16,H*.80],q(P[5],0,3),q(P[4],0,-4),q(P[3],0,3),[W*.85,H*.78],[W*.92,H+8]],'d'),S([q(P[1],3,2),[W*.29,H*.48],q(P[5],3,-2)],'d'),S([q(P[6],-3,2),[W*.71,H*.52],q(P[3],-3,-2)],'d')]}
function vastLand(w,r,put,ring,desert){const P=w.points,M=P.length>7?2:3,V=(p,l,n,R)=>ring(p.x,p.z,n,R,l),first=(p,k)=>{for(let i=0;i<30;i++){const a=r()*PI*2,d=9+r()*9;if(put(k,p.x+Math.cos(a)*d*1.2,p.z+Math.sin(a)*d,r()<.5))return}};
 const roundAt=(k,x,z,R)=>{for(let q=0;q<26;q++){const a=r()*6.28,d=q?5+q*.7:0,u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;if(u<36||u>W-36||v<R+3||v>H-R-3||w.blds.some(b=>u>b.x-R-1.5&&u<b.x+b.a+R+1.5&&v>b.z-R-1.5&&v<b.z+b.b+R+1.5)||w.points.some(p=>hyp(p.x-u,p.z-v)<R+4)||w.round.some(p=>hyp(p[1]-u,p[2]-v)<R+p[3]+1))continue;let ok=true;for(let i=0;i<12;i++){const X=u+Math.cos(i)*(R+2),Z=v+Math.sin(i)*(R+2);if(w.wet[ix(X,Z)]||w.roads.some(p=>p.some((c,i)=>i&&segD(X,Z,p[i-1][0],p[i-1][1],c[0],c[1])<2.6)))ok=false}if(!ok)continue;w.round.push([k,+u.toFixed(1),+v.toFixed(1),R]);return true}};
 if(desert){P.forEach((p,i)=>V(p,i===M?['villa','hut','villa','shop']:['hut','villa','hut','shop'],i===M?24:11,i===M?30:17));roundAt('water',P[M].x,P[M].z,2.2);for(let i=0;i<16;i++)ring(40+r()*(W-80),14+r()*(H-28),2,9,['hut'])}
 else{const p=P[M];first(p,'church');for(const [a,b,k,t] of [[20,-20,'tower',0],[-21,20,'tower',1],[-22,-17,'block',0],[22,17,'block',1],[42,-6,'tower',1],[-43,8,'block',1],[6,-40,'block',0],[-8,41,'tower',0]])put(k,p.x+a,p.z+b,!!t);V(p,['shop','house','block','shop','farm','house'],24,40);
  const kinds=['plant','farm','suburb','hamlet','estate','station'].sort(()=>r()-.5);let n=0;for(const [i,q] of P.entries()){if(i===M)continue;const k=kinds[n++%6];
   if(k==='plant'){first(q,'factory');first(q,'factory');roundAt('tank',q.x,q.z,3.2);roundAt('tank',q.x+4,q.z,3.2);roundAt('stack',q.x,q.z,1.4);roundAt('stack',q.x-6,q.z+4,1.4);V(q,['shop','block','house','farm'],6,20)}
   else if(k==='farm'){first(q,'barn');first(q,'barn');roundAt('silo',q.x,q.z,2.6);roundAt('silo',q.x+3,q.z+2,2.6);roundAt('silo',q.x-4,q.z+5,2.6);V(q,['barn','cottage','farm','cottage'],7,18)}
   else if(k==='suburb'){V(q,['house','farm','house','shop','block'],15,26);roundAt('water',q.x,q.z,1.7)}
   else if(k==='estate'){for(const [a,b,t] of [[-17,-14,0],[17,14,0],[-18,16,1],[19,-15,1]])put(r()<.5?'block':'tower',q.x+a,q.z+b,!!t);V(q,['shop','house'],6,22)}
   else if(k==='station'){first(q,'block');first(q,'factory');roundAt('water',q.x+6,q.z,1.7);V(q,['shop','farm','house','barn'],7,19)}
   else{first(q,'church');V(q,['cottage','house','cottage','farm','barn'],10,19)}}
  for(let i=0;i<22;i++)ring(42+r()*(W-84),12+r()*(H-24),1+(r()*2|0),8,['cottage','house','barn'])}
 for(const [k,x,z,R] of w.round)for(let a=-R;a<=R;a+=.5)for(let b=-R;b<=R;b+=.5)if(a*a+b*b<R*R){const q=ix(x+a,z+b);w.block[q]=1;w.tall[q]=k==='water'?0:6}}
/* ---- the big battlefields: roads, a river with bridges, villages with a face of their own, fields and tree belts ---- */
function grandRoads(w,r,cfg){const P=w.points,h=w.hq,S=(pts,k)=>{const o=[];for(let i=1;i<pts.length;i++){const p=pts[Math.max(0,i-2)],a=pts[i-1],b=pts[i],n=pts[Math.min(pts.length-1,i+1)],L=Math.max(2,Math.round(hyp(b[0]-a[0],b[1]-a[1])/9));for(let q=i>1?1:0;q<=L;q++){const t=q/L,t2=t*t,t3=t2*t,f=c=>.5*(2*a[c]+(b[c]-p[c])*t+(2*p[c]-5*a[c]+4*b[c]-n[c])*t2+(-p[c]+3*a[c]-3*b[c]+n[c])*t3);o.push([f(0),f(1)])}}o.k=k;return o},j=k=>(r()-.5)*k,q=(p,a=0,b=0)=>[p.x+a,p.z+b];
 if(cfg.rules==='front')w.roads=[S([[-8,h[0].z+2],q(h[0],14,2),q(P[0],0,-4),q(P[1],0,5),q(P[2],0,-3),q(P[3],0,-5),q(P[4],0,4),q(h[1],-14,2),[W+8,h[1].z+2]],'a'),S([[W*.46+j(9),-8],[W*.47,H*.24],q(P[2],3),[W*.54,H*.78],[W*.53+j(9),H+8]],'a'),S([[W*.12,-8],[W*.25,H*.16],[W*.5,H*.14+j(6)],[W*.76,H*.2],[W*.9,-8]],'d'),S([[W*.1,H+8],[W*.26,H*.84],[W*.5,H*.86+j(6)],[W*.74,H*.82],[W*.9,H+8]],'d')];
 else w.roads=[S([[-8,h[0].z+2],q(h[0],16,2),[W*.27,H*.53+j(4)],q(P[2],0,-3),[W*.73,H*.47+j(4)],q(h[1],-16,2),[W+8,h[1].z+2]],'a'),S([[W*.56,-8],q(P[0],4,0),[W*.545,H*.31],q(P[2],3,0),[W*.455,H*.69],q(P[4],-4,0),[W*.44,H+8]],'a'),S([[W*.12,-8],[W*.17,H*.18],q(P[1],2,3),[W*.33,H*.62],[W*.3,H*.86],[W*.24,H+8]],'d'),S([[W*.88,H+8],[W*.83,H*.82],q(P[3],-2,-3),[W*.67,H*.38],[W*.7,H*.14],[W*.76,-8]],'d')]}
function cross(a,b,c,d){const x=b[0]-a[0],y=b[1]-a[1],u=d[0]-c[0],v=d[1]-c[1],k=x*v-y*u;if(Math.abs(k)<1e-6)return null;const t=((c[0]-a[0])*v-(c[1]-a[1])*u)/k,s=((c[0]-a[0])*y-(c[1]-a[1])*x)/k;return t>=0&&t<=1&&s>=0&&s<=1?[a[0]+x*t,a[1]+y*t,Math.atan2(y,x)]:null}
function river(w,r,HG){let o=[],n=Math.round(W/8);const hw=5.2;if(HG)({o,n}=hugeRiverPath(w,r));else{const up=r()<.5,z0=up?H*.235:H*.765,ph=r()*6;for(let i=-1;i<=n+1;i++){const t=i/n;o.push([t*W,z0+(up?1:-1)*(Math.sin(t*PI*1.0+.0)*H*.045)+Math.sin(t*7.2+ph)*H*.032+Math.sin(t*15+ph*2)*H*.012+(t-.5)*(up?1:-1)*H*.10])}
 for(const p of w.points){const d=Math.min(...o.map((q,i)=>i?segD(p.x,p.z,o[i-1][0],o[i-1][1],q[0],q[1]):99));if(d<13)for(const q of o){const k=Math.max(0,1-Math.abs(q[0]-p.x)/52);q[1]+=(q[1]>p.z?1:-1)*(14.5-d)*k*k*(3-2*k)}}}
 w.river=o;w.rhw=hw;const D=(x,z)=>{let b=99;for(let i=1;i<o.length;i++){const d=segD(x,z,o[i-1][0],o[i-1][1],o[i][0],o[i][1]);if(d<b)b=d}return b};
 for(let i=1;i<o.length;i++){const [a,b]=o[i-1],[c,d]=o[i],x0=Math.max(0,Math.floor(Math.min(a,c)-hw-1)),x1=Math.min(W-1,Math.ceil(Math.max(a,c)+hw+1)),z0=Math.max(0,Math.floor(Math.min(b,d)-hw-1)),z1=Math.min(H-1,Math.ceil(Math.max(b,d)+hw+1));for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)if(segD(x+.5,z+.5,a,b,c,d)<hw){w.wet[x+z*W]=1;w.block[x+z*W]=1}}
 // a bridge where a road meets it, and two fords between
 for(const p of w.roads)for(let i=1;i<p.length;i++)for(let k=1;k<o.length;k++){const c=cross(p[i-1],p[i],o[k-1],o[k]);if(c&&!w.bridges.some(b=>hyp(b.x-c[0],b.z-c[1])<13))w.bridges.push({x:c[0],z:c[1],a:c[2],l:hw+4.4,w:4.3,k:p.k})}
 const open=(b,v,wv)=>{const c=Math.cos(b.a),s=Math.sin(b.a);for(let z=Math.floor(b.z-15);z<b.z+15;z++)for(let x=Math.floor(b.x-15);x<b.x+15;x++){if(x<0||z<0||x>=W||z>=H)continue;const u=(x+.5-b.x)*c+(z+.5-b.z)*s,q=-(x+.5-b.x)*s+(z+.5-b.z)*c;if(Math.abs(u)<b.l&&Math.abs(q)<b.w&&w.wet[x+z*W]){w.wet[x+z*W]=wv;w.block[x+z*W]=v}}};
 for(const b of w.bridges)open(b,0,3);w.fords=[];for(const t of [.17,.36,.62,.83]){const i=clamp(Math.round(t*n)+1,1,o.length-2),x=o[i][0],z=o[i][1];if(w.bridges.some(b=>hyp(b.x-x,b.z-z)<22))continue;const f={x,z,a:Math.atan2(o[i+1][1]-o[i-1][1],o[i+1][0]-o[i-1][0])+PI/2,l:hw+3,w:5.5};w.fords.push(f);open(f,3,2)}}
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
/* the land is a patchwork: ploughed black earth, stubble, winter crop, meadow, with trees between the strips */
function fieldsOf(w,r,desert){const l=[],cut=(x,z,a,b,d)=>{const m=W>170?54:44;if(d>(W>1000?10:6)||a<m&&b<m*.8||r()<.08&&d>2){l.push([x,z,a,b]);return}if(a/b>(r()*.7+.75)){const c=a*(.36+r()*.28);cut(x,z,c,b,d+1);cut(x+c,z,a-c,b,d+1)}else{const c=b*(.36+r()*.28);cut(x,z,a,c,d+1);cut(x,z+c,a,b-c,d+1)}};cut(-90,-90,W+180,H+180,0);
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
function node(w,x,z,ox,oz,q,tag,tall=0){if(x<1||z<1||x>W-1||z>H-1||w.block[ix(x,z)]===1)return;const n={x,z,ox,oz,q,tag,tall,by:0};w.nodes.push(n);const k=(x>>3)+(z>>3)*512;let b=w.bucket.get(k);if(!b)w.bucket.set(k,b=[]);b.push(n)}
function unnode(w,tag){for(const b of w.bucket.values())for(let i=b.length;i--;)if(b[i].tag===tag){b[i].q=0;b.splice(i,1)}w.nodes=w.nodes.filter(n=>n.tag!==tag)}
function ring8(w,x,z,r,q,n,tag,tall=0){for(let i=0;i<n;i++){const a=i/n*PI*2+.4;node(w,x+Math.cos(a)*(r+.35),z+Math.sin(a)*(r+.35),x,z,q,tag,tall)}}
function bnodes(w,b){const t='b'+b.i,o=.55;for(const [x,z] of [[b.x-o,b.z-o],[b.x+b.a+o,b.z-o],[b.x-o,b.z+b.b+o],[b.x+b.a+o,b.z+b.b+o]]){const cx=b.x+b.a/2,cz=b.z+b.b/2,sx=Math.sign(cx-x),sz=Math.sign(cz-z);
  node(w,x+sx*1.3,z,x+sx*1.3,z+sz*2,.72,t,1);node(w,x,z+sz*1.3,x+sx*2,z+sz*1.3,.72,t,1)}
 for(let x=b.x+3;x<b.x+b.a-2;x+=3){node(w,x,b.z-o,x,b.z+2,.72,t,1);node(w,x,b.z+b.b+o,x,b.z+b.b-2,.72,t,1)}
 for(let z=b.z+3;z<b.z+b.b-2;z+=3){node(w,b.x-o,z,b.x+2,z,.72,t,1);node(w,b.x+b.a+o,z,b.x+b.a-2,z,.72,t,1)}}
export function near(w,x,z,r,f){for(let b=(z-r)>>3;b<=(z+r)>>3;b++)for(let a=(x-r)>>3;a<=(x+r)>>3;a++){const l=w.bucket.get(a+b*512);if(l)for(const n of l){const d=hyp(n.x-x,n.z-z);if(d<r)f(n,d)}}}
const PLEN={bags:1.7,wire:2.6,hedge:.9,wall:1.5,stall:1.3,crate:.5,car:0,dump:1.1};
export const inTrench=(w,x,z)=>w.td[clamp(x*2|0,0,W*2-1)+clamp(z*2|0,0,H*2-1)*W*2]<.95;
export const depth=(w,x,z)=>{const d=w.td[clamp(x*2|0,0,W*2-1)+clamp(z*2|0,0,H*2-1)*W*2];return d<.8?-1.25:d<1.3?-1.25*(1.3-d)/.5:0};
/* every lasting change to the ground goes through here */
export function apply(w,m){
 w.log.push(m);const k=m[0];
 if(k==='t'){const [,a,b,c,d]=m;w.segs.push([a,b,c,d]);const x0=clamp((Math.min(a,c)-3)*2|0,0,W*2-1),x1=clamp((Math.max(a,c)+3)*2|0,0,W*2-1),z0=clamp((Math.min(b,d)-3)*2|0,0,H*2-1),z1=clamp((Math.max(b,d)+3)*2|0,0,H*2-1);
   for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const i=x+z*W*2,q=segD(x/2+.25,z/2+.25,a,b,c,d);if(q<w.td[i])w.td[i]=q}
   const L=hyp(c-a,d-b),n=Math.max(1,Math.round(L/1.5)),nx=-(d-b)/L,nz=(c-a)/L;for(let i=0;i<=n;i++)for(const s of [-1,1]){const x=a+(c-a)*i/n,z=b+(d-b)*i/n;node(w,x+nx*s*.42,z+nz*s*.42,x+nx*s*2,z+nz*s*2,.8,'tr',2)}w.ver++}
 else if(k==='c'){const [,x,z,r]=m;w.craters.push(m.slice(1));if(w.craters.length>330)w.craters.shift();if(r>1.5&&!inTrench(w,x,z))ring8(w,x,z,.25,.42,r>2.3?5:3,'c')}
 else if(k==='b'){const b=w.blds[m[1]];for(const c of m[2])b.cells[c]=1;if(m[3]!==undefined)b.hp=m[3]}
 else if(k==='k'){const b=w.blds[m[1]];b.down=true;b.hp=0;stamp(w,b);unnode(w,'b'+b.i);const r=rng(b.seed+9);for(let i=0;i<b.a*b.b/7;i++){const x=b.x+.8+r()*(b.a-1.6),z=b.z+.8+r()*(b.b-1.6);ring8(w,x,z,.3,.6,3,'r'+b.i)}}
 else if(k==='p'&&STRUCT[m[1]]){const [,t,x,z,a]=m,i=w.props.length,p={i,t,x,z,a,s:m[5]||0,on:1,q:[]};w.props.push(p);const [hx,hz,hh]=STRUCT[t],c=Math.cos(a),s=Math.sin(a);
   for(let v=-9;v<=9;v++)for(let u=-9;u<=9;u++){const X=Math.floor(x)+u,Z=Math.floor(z)+v;if(X<0||Z<0||X>=W||Z>=H)continue;const e=X+.5-x,f=Z+.5-z,lx=e*c-f*s,lz=e*s+f*c;if(Math.abs(lx)<hx&&Math.abs(lz)<hz){const q=X+Z*W;if(w.block[q]!==1){p.q.push(q,w.block[q]);w.block[q]=1;w.tall[q]=hh}}}
   if(hx>1.5)for(const [e,f,o,g] of [[-1,0,1,0],[1,0,-1,0],[0,-1,0,1],[0,1,0,-1]])for(const d of [-.6,0,.6]){const lx=e?e*(hx+.7):d*hx*1.3,lz=f?f*(hz+.7):d*hz*1.3,X=x+lx*c+lz*s,Z=z-lx*s+lz*c;node(w,X,Z,X+(o*c+g*s)*2,Z+(-o*s+g*c)*2,.7,'p'+i,1)}w.vdirty=true;w.ver++}
 else if(k==='p'){const [,t,x,z,a]=m,i=w.props.length,L=PLEN[t]||.9;w.props.push({i,t,x,z,a,on:1});const c=Math.cos(a),s=-Math.sin(a);
   if(t==='bags')for(const e of [-1.1,0,1.1])for(const f of [-1,1])node(w,x+c*e-s*f*.8,z+s*e+c*f*.8,x+c*e+s*f*1.2,z+s*e-c*f*1.2,.66,'p'+i);
   if(t==='hedge')ring8(w,x,z,.6,.34,4,'p'+i);
   if(t==='wall')for(const e of [-1,0,1])for(const f of [-1,1])node(w,x+c*e-s*f*.75,z+s*e+c*f*.75,x+c*e+s*f*1.2,z+s*e-c*f*1.2,.7,'p'+i);
   if(t==='dump'){for(const e of [-.8,0,.8])for(const f of [-1,1])node(w,x+c*e-s*f*1.05,z+s*e+c*f*1.05,x+c*e+s*f*.8,z+s*e-c*f*.8,.7,'p'+i)}
   if(t==='crate')ring8(w,x,z,.75,.58,6,'p'+i);
   if(t==='stall')for(const e of [-1,0,1])for(const f of [-1,1])node(w,x+c*e-s*f*.8,z+s*e+c*f*.8,x+c*e+s*f*1.2,z+s*e-c*f*1.2,.5,'p'+i);
   if(t==='car'){for(const e of [-1.5,0,1.5])for(const f of [-1,1])node(w,x+c*e-s*f*1.35,z+s*e+c*f*1.35,x+c*e+s*f,z+s*e-c*f,.66,'p'+i);for(let e=-1.8;e<=1.8;e+=.6)for(const f of [-.5,.5]){const q=ix(x+c*e-s*f,z+s*e+c*f);if(!w.block[q])w.block[q]=1}}
   for(let e=-L;e<=L;e+=.8){const q=ix(x+c*e,z+s*e);if(!w.block[q])w.block[q]=t==='wire'?3:2}w.vdirty=true;w.ver++}
 else if(k==='x'){const p=w.props[m[1]];if(!p?.on)return;p.on=0;if(p.q){for(let i=0;i<p.q.length;i+=2){w.block[p.q[i]]=0;w.tall[p.q[i]]=0}unnode(w,'p'+p.i);w.vdirty=true;w.ver++;return}if(p.t==='dump'){w.props[m[1]].on=1;return}if(p.t!=='car')unnode(w,'p'+p.i);if(p.t==='car')return;const L=PLEN[p.t]||.9,c=Math.cos(p.a),s=-Math.sin(p.a);for(let e=-L;e<=L;e+=.8){const q=ix(p.x+c*e,p.z+s*e);if(w.block[q]>1)w.block[q]=0}w.vdirty=true;w.ver++}
 else if(k==='h'){const i=m[1];if(w.fgone[i])return;w.fgone[i]=1;for(let q=0;q<N;q++)if(w.fmap[q]===i+1){w.fmap[q]=0;w.low[q]=0}}
 else if(k==='f'){const t=w.trees[m[1]];if(t.fell)return;t.fell=m[2]||.01;unnode(w,'t'+t.i);const a=m[2];for(const e of [1.2,2.4,3.6])for(const f of [-1,1])node(w,t.x+Math.sin(a)*e+Math.cos(a)*f*.7,t.z+Math.cos(a)*e-Math.sin(a)*f*.7,t.x+Math.sin(a)*e-Math.cos(a)*f,t.z+Math.cos(a)*e+Math.sin(a)*f,.46,'log')}
 else if(k==='w'){const [,kind,x,z,a]=m;w.wrecks.push({kind,x,z,a,side:m[5],t:0});ring8(w,x,z,2,.62,9,'w');for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){const q=ix(x+u,z+v);if(!w.block[q])w.block[q]=2}w.vdirty=true;w.ver++}
}
/* line of sight: buildings block it, except from or to someone inside or above */
export function sight(w,ax,az,ay,bx,bz,by,smoke){
 const d=hyp(bx-ax,bz-az),n=Math.ceil(d);for(let i=1;i<n;i++){const t=i/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t,h=w.tall[ix(x,z)];if(h>1.5&&h>ay+(by-ay)*t)return false}
 if(smoke)for(const s of smoke)if(segD(s.x,s.z,ax,az,bx,bz)<s.r*.8)return false;return true}
export function walkable(w,a,b,c,d,veh){const g=veh?vgrid(w):w.block,n=Math.ceil(hyp(c-a,d-b)*1.7)||1;for(let i=0;i<=n;i++){const v=g[ix(a+(c-a)*i/n,b+(d-b)*i/n)];if(v===1||(veh&&v))return false}return true}
/* the cells within reach of something solid (a 5 x 5 square without its corners), in four passes over the map */
let DA=new Uint8Array(0),DB=DA;function dilate(B,o){if(DA.length<N){DA=new Uint8Array(N);DB=new Uint8Array(N)}for(let z=0;z<H;z++){const r=z*W;for(let x=0;x<W;x++){let a=0,b=0;for(let k=-2;k<3;k++){const X=x+k;if(X<0||X>=W)continue;const v=B[r+X];if(v===1||v===2){a=1;if(k>-2&&k<2){b=1;break}}}DA[r+x]=a;DB[r+x]=b}}
 for(let z=0;z<H;z++)for(let x=0;x<W;x++){const i=x+z*W;let v=0;for(let k=-2;k<3&&!v;k++){const Z=z+k;if(Z<0||Z>=H)continue;const j=x+Z*W;if(DB[j]||k>-2&&k<2&&DA[j])v=1}o[i]=v}}
export function vgrid(w){if(!w.vdirty)return w.vblk;const o=w.vblk;dilate(w.block,o);w.vdirty=false;
 // only ground that can be driven to from the bases counts, so armour never waits for a road that does not exist
 let n=0;const Q=P;for(const h of w.hq)for(let r=0,ok=0;r<14&&!ok;r++)for(let a=0;a<16&&!ok;a++){const i=ix(h.x+Math.cos(a*.4)*r,h.z+Math.sin(a*.4)*r);if(o[i]===0){o[i]=9;Q[n++]=i;ok=1}else if(o[i]===9)ok=1}
 for(let k=0;k<n;k++){const i=Q[k],x=i%W;if(x>0&&o[i-1]===0){o[i-1]=9;Q[n++]=i-1}if(x<W-1&&o[i+1]===0){o[i+1]=9;Q[n++]=i+1}if(i>=W&&o[i-W]===0){o[i-W]=9;Q[n++]=i-W}if(i<N-W&&o[i+W]===0){o[i+W]=9;Q[n++]=i+W}}
 for(let i=0;i<N;i++)o[i]=o[i]===9?0:1;return o}
let G=new Float32Array(NMAX),P=new Int32Array(NMAX),M=new Int32Array(NMAX),mark=0,heapI=new Int32Array(NMAX*3),heapF=new Float32Array(NMAX*3);
function grow(){if(N<=G.length)return;G=new Float32Array(N);P=new Int32Array(N);M=new Int32Array(N);mark=0;heapI=new Int32Array(Math.max(NMAX*3,N*2));heapF=new Float32Array(heapI.length)}
export function freeNear(w,x,z,veh){const g=veh?vgrid(w):w.block;x=clamp(x,1.5,W-1.5);z=clamp(z,1.5,H-1.5);const bad=v=>veh?v:v===1;if(!bad(g[ix(x,z)]))return{x,z};for(let r=1;r<16;r++){let best=null,bd=1e9;for(let i=0;i<r*8;i++){const a=i/(r*8)*PI*2,u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;if(u<1||v<1||u>W-1||v>H-1||bad(g[ix(u,v)]))continue;const d=hyp(u-x,v-z);if(d<bd){bd=d;best={x:u,z:v}}}if(best)return best}return{x,z}}
/* dg: how dangerous each 8 m square looks to this side, so men walk around a field of fire */
export function route(w,ax,az,bx,bz,veh,dg,rd){
 const g=veh?vgrid(w):w.block;const s=freeNear(w,ax,az,veh),e=freeNear(w,bx,bz,veh);if(!rd&&walkable(w,s.x,s.z,e.x,e.z,veh)&&(veh||hyp(ax-bx,az-bz)<12))return[[e.x,e.z]];
 mark++;let n=0;const si=ix(s.x,s.z),ei=ix(e.x,e.z),ex=ei%W,ez=ei/W|0;const push=(i,f)=>{let k=n++;while(k){const p=(k-1)>>1;if(heapF[p]<=f)break;heapF[k]=heapF[p];heapI[k]=heapI[p];k=p}heapF[k]=f;heapI[k]=i};
 const pop=()=>{const r=heapI[0],f=heapF[--n],i=heapI[n];let k=0;for(;;){let c=k*2+1;if(c>=n)break;if(c+1<n&&heapF[c+1]<heapF[c])c++;if(heapF[c]>=f)break;heapF[k]=heapF[c];heapI[k]=heapI[c];k=c}heapF[k]=f;heapI[k]=i;return r};
 G[si]=0;P[si]=-1;M[si]=mark;push(si,0);let found=false,guard=0;rd=rd&&w.rdg;const lo=rd?.5:veh?1:.72,SD=hyp(s.x-e.x,s.z-e.z),hw=lo*(N>300000&&SD>160?2.2:SD>36?1.22:1);
 while(n&&guard++<(N>300000?700000:150000)){const c=pop();if(c===ei){found=true;break}const cx=c%W,cz=c/W|0;
  for(let dz=-1;dz<2;dz++)for(let dx=-1;dx<2;dx++){if(!dx&&!dz)continue;const x=cx+dx,z=cz+dz;if(x<0||z<0||x>=W||z>=H)continue;const i=x+z*W,v=g[i];if(v===1||(veh&&v))continue;if(dx&&dz){const p=g[cx+dx+cz*W],q=g[cx+(cz+dz)*W];if(p===1||q===1||(veh&&(p||q)))continue}
   let k=v===3?(w.wet[i]===2?2.4:5):v===2?2:1;if(dg)k*=1+dg[(x>>3)+(z>>3)*DG];if(rd)k=w.rdg[i]?.5:1;if(!veh&&w.td[x*2+1+(z*2+1)*W*2]<1)k*=lo;const q=G[c]+k*(dx&&dz?1.414:1);if(M[i]!==mark||q<G[i]-1e-4){G[i]=q;P[i]=c;M[i]=mark;push(i,q+hyp(x-ex,z-ez)*hw)}}}
 if(!found)return[];const cells=[];for(let c=ei;c>=0;c=P[c])cells.push([c%W+.5,(c/W|0)+.5]);cells.reverse();
 const tr=(p)=>!veh&&inTrench(w,p[0],p[1]);const out=[];let i=0;while(i<cells.length-1){let j=Math.min(cells.length-1,i+(rd?7:18));const it=tr(cells[i]);while(j>i+1){let ok=walkable(w,cells[i][0],cells[i][1],cells[j][0],cells[j][1],veh);if(ok&&it)for(let k=i;k<=j&&ok;k++){const t=(k-i)/(j-i);if(tr(cells[k])&&!inTrench(w,cells[i][0]+(cells[j][0]-cells[i][0])*t,cells[i][1]+(cells[j][1]-cells[i][1])*t))ok=false}if(ok&&!it)for(let k=i+1;k<j;k++)if(tr(cells[k])){ok=false;break}if(ok)break;j--}out.push(cells[j]);i=j}
 if(out.length)out[out.length-1]=[e.x,e.z];return out}
/* where people fire from inside a building: roofs with a parapet first, then windows facing the threat */
export function posts(b,tx,tz){const flat=KINDS[b.kind].roof==='flat',o=[],cx=b.x+b.a/2,cz=b.z+b.b/2,L=hyp(tx-cx,tz-cz)||1,ux=(tx-cx)/L,uz=(tz-cz)/L;
 for(let c=0;c<b.per;c++){const f=cellFace(b,c),s=f.nx*ux+f.nz*uz;if(flat)o.push({x:f.x-f.nx*.75,z:f.z-f.nz*.75,y:b.h+.1,a:Math.atan2(f.nx,f.nz),s:s+.15,c:-1});for(let k=0;k<b.f;k++)if(b.types[k*b.per+c]===1||b.cells[k*b.per+c])o.push({x:f.x+f.nx*.02,z:f.z+f.nz*.02,y:k*FH+.12,a:Math.atan2(f.nx,f.nz),s:s+k*.1,c:k*b.per+c})}
 return o.sort((p,q)=>q.s-p.s)}
export function cellFace(b,c){if(c<b.nx)return{x:b.x+c*3+1.5,z:b.z,nx:0,nz:-1};c-=b.nx;if(c<b.nz)return{x:b.x+b.a,z:b.z+c*3+1.5,nx:1,nz:0};c-=b.nz;if(c<b.nx)return{x:b.x+b.a-c*3-1.5,z:b.z+b.b,nx:0,nz:1};c-=b.nx;return{x:b.x,z:b.z+b.b-c*3-1.5,nx:-1,nz:0}}
export const bldAt=(w,x,z)=>w.blds.find(b=>!b.down&&x>=b.x-.2&&x<=b.x+b.a+.2&&z>=b.z-.2&&z<=b.z+b.b+.2);
