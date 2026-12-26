// The battlefield: made from a seed, changed only through apply(), so a save or a rival's phone can rebuild it exactly.
export const W=160,H=104,N=W*H;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,PI=Math.PI;
export function rng(s){s=s>>>0||1;return()=>{s=Math.imul(s^s>>>15,1|s);s=s+Math.imul(s^s>>>7,61|s)^s;s=s+0x6D2B79F5|0;return((s^s>>>14)>>>0)/4294967296}}
export const ix=(x,z)=>clamp(x|0,0,W-1)+clamp(z|0,0,H-1)*W;
export const KINDS={ // w,d in 3 m modules
 house:{w:3,d:2,f:1,wall:2,win:3,roof:'gable',hp:260},cottage:{w:2,d:2,f:1,wall:4,win:5,roof:'gable',hp:210},barn:{w:4,d:3,f:1,wall:6,win:6,roof:'tin',hp:230},
 block:{w:6,d:3,f:3,wall:0,win:1,roof:'flat',hp:900},shop:{w:4,d:3,f:2,wall:4,win:5,roof:'flat',hp:520},villa:{w:3,d:3,f:2,wall:2,win:3,roof:'flat',hp:460},hut:{w:2,d:2,f:1,wall:2,win:3,roof:'flat',hp:220}};
const FH=2.9;export const floorH=FH;
export function build(cfg){
 const r=rng(cfg.seed),desert=cfg.biome==='desert';
 const w={cfg,desert,trees:[],blds:[],props:[],segs:[],craters:[],wrecks:[],roads:[],fences:[],poles:[],nodes:[],bucket:new Map(),log:[],
  low:new Uint8Array(N),fmap:new Uint16Array(N),fgone:[],block:new Uint8Array(N),vblk:new Uint8Array(N),tall:new Float32Array(N),td:new Float32Array(N*4).fill(9),ver:0,vdirty:true,
  hq:[{x:9,z:52},{x:W-9,z:52}],points:[]};
 const mid=80,j=()=>(r()-.5)*8;
 w.points=[{x:mid-4+j(),z:19+j()*.4},{x:mid,z:52},{x:mid+4+j(),z:85+j()*.4}].map((p,i)=>({x:Math.round(p.x),z:Math.round(p.z),tag:'ABC'[i]}));
 // roads: one along the valley, one across it, and a farm track
 const wob=(a,b,k)=>{const o=[];const n=12;for(let i=0;i<=n;i++){const t=i/n;o.push([a[0]+(b[0]-a[0])*t+Math.sin(t*PI*k)*4,a[1]+(b[1]-a[1])*t+Math.sin(t*PI*(k+1)+1)*3.2])}return o};
 w.roads=[wob([-6,50],[W+6,55],2),wob([72,-6],[90,H+6],2),wob([18,-6],[58,H+6],1)];
 const onRoad=(x,z,m)=>w.roads.some(p=>p.some((q,i)=>i&&segD(x,z,p[i-1][0],p[i-1][1],q[0],q[1])<m));
 const put=(kind,x,z,rot)=>{const k=KINDS[kind],a=(rot?k.d:k.w)*3,b=(rot?k.w:k.d)*3;x=Math.round(x-a/2);z=Math.round(z-b/2);
  if(x<20||z<4||x+a>W-20||z+b>H-4)return;
  if(w.blds.some(q=>x<q.x+q.a+2.6&&q.x<x+a+2.6&&z<q.z+q.b+2.6&&q.z<z+b+2.6))return;
  for(let u=x;u<=x+a;u+=1.5)for(let v=z;v<=z+b;v+=1.5)if(onRoad(u,v,2.6))return;
  if(w.points.some(p=>hyp(p.x-clamp(p.x,x,x+a),p.z-clamp(p.z,z,z+b))<3.2))return;
  const nx=a/3,nz=b/3,per=2*(nx+nz),B={i:w.blds.length,kind,x,z,a,b,rot,nx,nz,per,f:k.f,h:k.f*FH,hp:k.hp,max:k.hp,down:false,cells:new Uint8Array(per*k.f),types:[],seed:(r()*1e6)|0};
  const q=rng(B.seed),door=(q()*per)|0;for(let f=0;f<k.f;f++)for(let c=0;c<per;c++)B.types.push(f===0&&c===door?2:q()<(kind==='barn'?.12:kind==='block'?.86:.62)?1:0);
  B.door=door;w.blds.push(B);return B};
 const town=desert?['villa','hut','villa','shop','hut','hut']:['house','cottage','block','shop','house','cottage'];
 const ring=(cx,cz,n,R,list)=>{for(let i=0,t=0;t<n&&i<n*9;i++){const a=r()*PI*2,d=6+r()*R;if(put(list[(r()*list.length)|0],cx+Math.cos(a)*d*1.25,cz+Math.sin(a)*d,r()<.5))t++}};
 if(!desert)put('block',mid+13,40,false);
 ring(mid,52,desert?14:12,19,town);
 ring(w.points[0].x,w.points[0].z,desert?5:3,11,desert?['hut','villa']:['barn','house','cottage']);
 ring(w.points[2].x,w.points[2].z,desert?5:3,11,desert?['hut','shop']:['barn','cottage']);
 ring(42,72,2,9,desert?['hut']:['house','barn']);ring(118,32,2,9,desert?['hut']:['house','barn']);
 for(const b of w.blds)stamp(w,b);
 // trees: woods on the edges, single trees and shrubs in the fields
 const tree=(x,z,k)=>{if(x<2||z<2||x>W-2||z>H-2||w.block[ix(x,z)]||onRoad(x,z,2.4)||hyp(x-9,z-52)<11||hyp(x-W+9,z-52)<11||w.points.some(p=>hyp(p.x-x,p.z-z)<4))return;
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(w.block[ix(x+a,z+b)])return;w.trees.push({i:w.trees.length,x,z,k,s:.8+r()*.55,a:r()*6.3,fell:0})};
 for(let i=0;i<150;i++){const e=r();tree(r()*W,e<.45?r()*9:e<.9?H-r()*9:r()*H,desert?(r()<.5?2:3):(r()<.62?0:1))}
 for(let i=0;i<5;i++){const cx=28+r()*104,cz=12+r()*80;for(let k=0;k<7;k++)tree(cx+(r()-.5)*13,cz+(r()-.5)*10,desert?(r()<.6?2:3):(r()<.55?0:r()<.6?1:3))}
 for(let i=0;i<46;i++)tree(r()*W,r()*H,3);
 const row=(ax,az,bx,bz,gap)=>{const n=hyp(bx-ax,bz-az)/gap|0;for(let i=0;i<=n;i++)if(r()<.86)tree(ax+(bx-ax)*i/n+(r()-.5)*1.4,az+(bz-az)*i/n+(r()-.5)*1.4,desert?2:0)};
 {const t=w.roads[2];for(let i=2;i<t.length-1;i++){const [a,b]=t[i-1],[c,d]=t[i],L=hyp(c-a,d-b)||1,nx=-(d-b)/L*3.6,nz=(c-a)/L*3.6;row(a+nx,b+nz,c+nx,d+nz,desert?9:4.6)}}
 if(!desert)for(let i=0;i<4;i++){const x=36+r()*88,z=12+r()*78,h=r()<.5;row(x,z,x+(h?20:3),z+(h?3:16),3.4)}
 // a fence can be jumped by a man and flattened by anything heavier
 const fence=(a,b,v)=>{const i=w.fences.length;w.fences.push([a,b,v]);w.fgone.push(0);for(let k=.2;k<3;k+=.7){const q=ix(a+(v?0:k),b+(v?k:0));if(!w.block[q]&&!w.fmap[q]){w.fmap[q]=i+1;w.low[q]=1}}};
 // yards: stone walls, crates and cars around the houses
 const clear=(x,z,m)=>{for(let a=-m;a<=m;a++)for(let b=-m;b<=m;b++)if(w.block[ix(x+a,z+b)])return false;return x>18&&x<W-18&&z>3&&z<H-3&&!w.points.some(p=>hyp(p.x-x,p.z-z)<4)};
 for(const b of w.blds){if(b.kind==='block'||b.kind==='barn'&&r()<.6)continue;const side=r()*4|0,d=3+r()*1.6;for(const sd of r()<.5?[side]:[side,(side+1)%4]){const h=sd%2===0,L=h?b.a:b.b,n=Math.max(2,Math.round((L+d)/3)),gap=1+(r()*(n-1)|0);for(let i=0;i<n;i++){if(i===gap)continue;const o=(i+.5)*3-(n*3-L)/2,x=h?b.x+o:sd===1?b.x+b.a+d:b.x-d,z=h?(sd===0?b.z-d:b.z+b.b+d):b.z+o;if(!clear(x,z,1)||onRoad(x,z,3.1))continue;
    if(desert||b.kind!=='cottage')apply(w,['p','wall',+x.toFixed(1),+z.toFixed(1),h?0:+(PI/2).toFixed(2)]);else fence(h?x-1.5:x,h?z:z-1.5,h?0:1)}}
  if(r()<.55){const e=r()*4|0,x=b.x+(e===1?b.a+1.3:e===3?-1.3:r()*b.a),z=b.z+(e===0?-1.3:e===2?b.b+1.3:r()*b.b);if(clear(x,z,0))apply(w,['p','crate',+x.toFixed(1),+z.toFixed(1),+(r()*3).toFixed(2)])}}
 for(let i=0,t=0;i<60&&t<8;i++){const rd=w.roads[r()<.6?0:1],k=2+(r()*(rd.length-3)|0),[a,c]=rd[k],[e,f]=rd[k+1],L=hyp(e-a,f-c)||1,sd=r()<.5?1:-1,x=a-(f-c)/L*sd*(2.6+r()*1.6),z=c+(e-a)/L*sd*(2.6+r()*1.6);if(x<34||x>W-34||!clear(x,z,2)||w.props.some(p=>p.t==='car'&&hyp(p.x-x,p.z-z)<9))continue;apply(w,['p','car',+x.toFixed(1),+z.toFixed(1),+(-Math.atan2(f-c,e-a)+(r()-.5)*.7).toFixed(2)]);t++}
 // farm fences and power poles
 for(let i=0;i<7;i++){const x=30+r()*96,z=10+r()*84,h=r()<.5,n=3+(r()*4|0);for(let k=0;k<n;k++){const a=x+(h?k*3:0),b=z+(h?0:k*3);if(!w.block[ix(a,b)]&&!w.block[ix(a+(h?3:0),b+(h?0:3))]&&!onRoad(a+(h?1.5:0),b+(h?0:1.5),2.6))fence(a,b,h?0:1)}}
 const rd=w.roads[0];for(let i=1;i<rd.length;i++)w.poles.push([rd[i][0],rd[i][1]-4.2]);
 w.poles=w.poles.filter(p=>p[0]>3&&p[0]<W-3&&!w.block[ix(p[0],p[1])]);
 for(const t of w.trees)if(t.k<3)ring8(w,t.x,t.z,.75,.42,5,'t'+t.i);
 for(const b of w.blds)bnodes(w,b);
 for(let i=0;i<34;i++){const x=24+r()*112,z=6+r()*92;if(!w.block[ix(x,z)])apply(w,['c',x,z,.9+r()*r()*2.6,(r()*4)|0])}
 // opening trenches: each army holds a zigzag line, the middle keeps an older broken one
 if(cfg.trenches!==false&&!desert){
  const line=(x0,z0,z1,dir)=>{let px=x0,pz=z0;for(let z=z0;z<z1;){const nz=Math.min(z1,z+4+r()*3.5),nx=x0+(r()-.5)*5;if(!hits(w,px,pz,nx,nz))apply(w,['t',px,pz,nx,nz]);if(r()<.34&&!hits(w,nx,nz,nx+dir*7,nz+(r()-.5)*4))apply(w,['t',nx,nz,nx+dir*(5+r()*4),nz+(r()-.5)*5]);px=nx;pz=nz;z=nz}};
  line(47,8,42,-1);line(48,60,96,-1);line(113,8,44,1);line(112,60,96,1);line(68,70,97,-1);line(93,6,34,1);
  for(const [x,s] of [[52,1],[108,-1]])for(let i=0;i<9;i++){const z=9+i*10.5+r()*3;if(!w.block[ix(x,z)]&&!onRoad(x,z,3))apply(w,['p',i%3===1?'hedge':'wire',x+(r()-.5)*3,z,i%3===1?0:PI/2+(r()-.5)*.4])}
 }
 for(const [x,z,a] of [[75,47,0],[86,58,PI],[82,45,PI/2],[74,57,PI/2]])if(!w.block[ix(x,z)])apply(w,['p','bags',x,z,a]);
 for(let s=0;s<2;s++){const h=w.hq[s],d=s?-1:1;for(const [a,b,t] of [[7,-6,0],[8,0,0],[7,6,0]])apply(w,['p','bags',h.x+a*d,h.z+b,PI/2])}
 w.log=[];return w}
export function segD(x,z,a,b,c,d){const u=c-a,v=d-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1);return hyp(x-a-u*t,z-b-v*t)}
function hits(w,a,b,c,d){const n=Math.ceil(hyp(c-a,d-b)*1.5);for(let i=0;i<=n;i++){const x=a+(c-a)*i/n,z=b+(d-b)*i/n;for(const [p,q] of [[0,0],[1.4,0],[-1.4,0],[0,1.4],[0,-1.4]])if(w.block[ix(x+p,z+q)]===1)return true}return false}
export const canDig=(w,a,b,c,d)=>!hits(w,a,b,c,d);
function stamp(w,b){for(let z=b.z;z<b.z+b.b;z++)for(let x=b.x;x<b.x+b.a;x++){const k=ix(x,z);w.block[k]=b.down?0:1;w.tall[k]=b.down?.9:b.h+(KINDS[b.kind].roof==='flat'?.6:1.6)}w.vdirty=true;w.ver++}
/* cover nodes: a place to stand and the object that protects it */
function node(w,x,z,ox,oz,q,tag,tall=0){if(x<1||z<1||x>W-1||z>H-1||w.block[ix(x,z)]===1)return;const n={x,z,ox,oz,q,tag,tall,by:0};w.nodes.push(n);const k=(x>>3)+(z>>3)*64;let b=w.bucket.get(k);if(!b)w.bucket.set(k,b=[]);b.push(n)}
function unnode(w,tag){for(const b of w.bucket.values())for(let i=b.length;i--;)if(b[i].tag===tag){b[i].q=0;b.splice(i,1)}w.nodes=w.nodes.filter(n=>n.tag!==tag)}
function ring8(w,x,z,r,q,n,tag,tall=0){for(let i=0;i<n;i++){const a=i/n*PI*2+.4;node(w,x+Math.cos(a)*(r+.35),z+Math.sin(a)*(r+.35),x,z,q,tag,tall)}}
function bnodes(w,b){const t='b'+b.i,o=.55;for(const [x,z] of [[b.x-o,b.z-o],[b.x+b.a+o,b.z-o],[b.x-o,b.z+b.b+o],[b.x+b.a+o,b.z+b.b+o]]){const cx=b.x+b.a/2,cz=b.z+b.b/2,sx=Math.sign(cx-x),sz=Math.sign(cz-z);
  node(w,x+sx*1.3,z,x+sx*1.3,z+sz*2,.72,t,1);node(w,x,z+sz*1.3,x+sx*2,z+sz*1.3,.72,t,1)}
 for(let x=b.x+3;x<b.x+b.a-2;x+=3){node(w,x,b.z-o,x,b.z+2,.72,t,1);node(w,x,b.z+b.b+o,x,b.z+b.b-2,.72,t,1)}
 for(let z=b.z+3;z<b.z+b.b-2;z+=3){node(w,b.x-o,z,b.x+2,z,.72,t,1);node(w,b.x+b.a+o,z,b.x+b.a-2,z,.72,t,1)}}
export function near(w,x,z,r,f){for(let b=(z-r)>>3;b<=(z+r)>>3;b++)for(let a=(x-r)>>3;a<=(x+r)>>3;a++){const l=w.bucket.get(a+b*64);if(l)for(const n of l){const d=hyp(n.x-x,n.z-z);if(d<r)f(n,d)}}}
const PLEN={bags:1.7,wire:2.6,hedge:.9,wall:1.5,crate:.5,car:0};
export const inTrench=(w,x,z)=>w.td[clamp(x*2|0,0,W*2-1)+clamp(z*2|0,0,H*2-1)*W*2]<.95;
export const depth=(w,x,z)=>{const d=w.td[clamp(x*2|0,0,W*2-1)+clamp(z*2|0,0,H*2-1)*W*2];return d<.8?-1.25:d<1.3?-1.25*(1.3-d)/.5:0};
/* every lasting change to the ground goes through here */
export function apply(w,m){
 w.log.push(m);const k=m[0];
 if(k==='t'){const [,a,b,c,d]=m;w.segs.push([a,b,c,d]);const x0=clamp((Math.min(a,c)-3)*2|0,0,W*2-1),x1=clamp((Math.max(a,c)+3)*2|0,0,W*2-1),z0=clamp((Math.min(b,d)-3)*2|0,0,H*2-1),z1=clamp((Math.max(b,d)+3)*2|0,0,H*2-1);
   for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const i=x+z*W*2,q=segD(x/2+.25,z/2+.25,a,b,c,d);if(q<w.td[i])w.td[i]=q}
   const L=hyp(c-a,d-b),n=Math.max(1,Math.round(L/1.5)),nx=-(d-b)/L,nz=(c-a)/L;for(let i=0;i<=n;i++)for(const s of [-1,1]){const x=a+(c-a)*i/n,z=b+(d-b)*i/n;node(w,x+nx*s*.42,z+nz*s*.42,x+nx*s*2,z+nz*s*2,.8,'tr',2)}w.ver++}
 else if(k==='c'){const [,x,z,r]=m;w.craters.push(m.slice(1));if(w.craters.length>230)w.craters.shift();if(r>1.5&&!inTrench(w,x,z))ring8(w,x,z,.25,.42,r>2.3?5:3,'c')}
 else if(k==='b'){const b=w.blds[m[1]];for(const c of m[2])b.cells[c]=1;if(m[3]!==undefined)b.hp=m[3]}
 else if(k==='k'){const b=w.blds[m[1]];b.down=true;b.hp=0;stamp(w,b);unnode(w,'b'+b.i);const r=rng(b.seed+9);for(let i=0;i<b.a*b.b/7;i++){const x=b.x+.8+r()*(b.a-1.6),z=b.z+.8+r()*(b.b-1.6);ring8(w,x,z,.3,.6,3,'r'+b.i)}}
 else if(k==='p'){const [,t,x,z,a]=m,i=w.props.length,L=PLEN[t]||.9;w.props.push({i,t,x,z,a,on:1});const c=Math.cos(a),s=-Math.sin(a);
   if(t==='bags')for(const e of [-1.1,0,1.1])for(const f of [-1,1])node(w,x+c*e-s*f*.8,z+s*e+c*f*.8,x+c*e+s*f*1.2,z+s*e-c*f*1.2,.66,'p'+i);
   if(t==='hedge')ring8(w,x,z,.6,.34,4,'p'+i);
   if(t==='wall')for(const e of [-1,0,1])for(const f of [-1,1])node(w,x+c*e-s*f*.75,z+s*e+c*f*.75,x+c*e+s*f*1.2,z+s*e-c*f*1.2,.7,'p'+i);
   if(t==='crate')ring8(w,x,z,.75,.58,6,'p'+i);
   if(t==='car'){for(const e of [-1.5,0,1.5])for(const f of [-1,1])node(w,x+c*e-s*f*1.35,z+s*e+c*f*1.35,x+c*e+s*f,z+s*e-c*f,.66,'p'+i);for(let e=-1.8;e<=1.8;e+=.6)for(const f of [-.5,.5]){const q=ix(x+c*e-s*f,z+s*e+c*f);if(!w.block[q])w.block[q]=1}}
   for(let e=-L;e<=L;e+=.8){const q=ix(x+c*e,z+s*e);if(!w.block[q])w.block[q]=t==='wire'?3:2}w.vdirty=true;w.ver++}
 else if(k==='x'){const p=w.props[m[1]];if(!p.on)return;p.on=0;if(p.t!=='car')unnode(w,'p'+p.i);if(p.t==='car')return;const L=PLEN[p.t]||.9,c=Math.cos(p.a),s=-Math.sin(p.a);for(let e=-L;e<=L;e+=.8){const q=ix(p.x+c*e,p.z+s*e);if(w.block[q]>1)w.block[q]=0}w.vdirty=true;w.ver++}
 else if(k==='h'){const i=m[1];if(w.fgone[i])return;w.fgone[i]=1;for(let q=0;q<N;q++)if(w.fmap[q]===i+1){w.fmap[q]=0;w.low[q]=0}}
 else if(k==='f'){const t=w.trees[m[1]];if(t.fell)return;t.fell=m[2]||.01;unnode(w,'t'+t.i);const a=m[2];for(const e of [1.2,2.4,3.6])for(const f of [-1,1])node(w,t.x+Math.sin(a)*e+Math.cos(a)*f*.7,t.z+Math.cos(a)*e-Math.sin(a)*f*.7,t.x+Math.sin(a)*e-Math.cos(a)*f,t.z+Math.cos(a)*e+Math.sin(a)*f,.46,'log')}
 else if(k==='w'){const [,kind,x,z,a]=m;w.wrecks.push({kind,x,z,a,side:m[5],t:0});ring8(w,x,z,2,.62,9,'w');for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){const q=ix(x+u,z+v);if(!w.block[q])w.block[q]=2}w.vdirty=true;w.ver++}
}
/* line of sight: buildings block it, except from or to someone inside or above */
export function sight(w,ax,az,ay,bx,bz,by,smoke){
 const d=hyp(bx-ax,bz-az),n=Math.ceil(d);for(let i=1;i<n;i++){const t=i/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t,h=w.tall[ix(x,z)];if(h>1.5&&h>ay+(by-ay)*t)return false}
 if(smoke)for(const s of smoke)if(segD(s.x,s.z,ax,az,bx,bz)<s.r*.8)return false;return true}
export function walkable(w,a,b,c,d,veh){const g=veh?vgrid(w):w.block,n=Math.ceil(hyp(c-a,d-b)*1.7)||1;for(let i=0;i<=n;i++){const v=g[ix(a+(c-a)*i/n,b+(d-b)*i/n)];if(v===1||(veh&&v))return false}return true}
export function vgrid(w){if(!w.vdirty)return w.vblk;const o=w.vblk;o.fill(0);for(let z=0;z<H;z++)for(let x=0;x<W;x++){const v=w.block[x+z*W];if(v===1||v===2)for(let b=-2;b<3;b++)for(let a=-2;a<3;a++)if(a*a+b*b<6){const X=x+a,Z=z+b;if(X>=0&&Z>=0&&X<W&&Z<H)o[X+Z*W]=1}}w.vdirty=false;return o}
const G=new Float32Array(N),P=new Int32Array(N),M=new Int32Array(N);let mark=0;const heapI=new Int32Array(N*3),heapF=new Float32Array(N*3);
export function freeNear(w,x,z,veh){const g=veh?vgrid(w):w.block;x=clamp(x,1.5,W-1.5);z=clamp(z,1.5,H-1.5);const bad=v=>veh?v:v===1;if(!bad(g[ix(x,z)]))return{x,z};for(let r=1;r<16;r++){let best=null,bd=1e9;for(let i=0;i<r*8;i++){const a=i/(r*8)*PI*2,u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;if(u<1||v<1||u>W-1||v>H-1||bad(g[ix(u,v)]))continue;const d=hyp(u-x,v-z);if(d<bd){bd=d;best={x:u,z:v}}}if(best)return best}return{x,z}}
export function route(w,ax,az,bx,bz,veh){
 const g=veh?vgrid(w):w.block;const s=freeNear(w,ax,az,veh),e=freeNear(w,bx,bz,veh);if(walkable(w,s.x,s.z,e.x,e.z,veh)&&(veh||hyp(ax-bx,az-bz)<12))return[[e.x,e.z]];
 mark++;let n=0;const si=ix(s.x,s.z),ei=ix(e.x,e.z),ex=ei%W,ez=ei/W|0;const push=(i,f)=>{let k=n++;while(k){const p=(k-1)>>1;if(heapF[p]<=f)break;heapF[k]=heapF[p];heapI[k]=heapI[p];k=p}heapF[k]=f;heapI[k]=i};
 const pop=()=>{const r=heapI[0],f=heapF[--n],i=heapI[n];let k=0;for(;;){let c=k*2+1;if(c>=n)break;if(c+1<n&&heapF[c+1]<heapF[c])c++;if(heapF[c]>=f)break;heapF[k]=heapF[c];heapI[k]=heapI[c];k=c}heapF[k]=f;heapI[k]=i;return r};
 G[si]=0;P[si]=-1;M[si]=mark;push(si,0);let found=false,guard=0;const lo=veh?1:.55;
 while(n&&guard++<30000){const c=pop();if(c===ei){found=true;break}const cx=c%W,cz=c/W|0;
  for(let dz=-1;dz<2;dz++)for(let dx=-1;dx<2;dx++){if(!dx&&!dz)continue;const x=cx+dx,z=cz+dz;if(x<0||z<0||x>=W||z>=H)continue;const i=x+z*W,v=g[i];if(v===1||(veh&&v))continue;if(dx&&dz){const p=g[cx+dx+cz*W],q=g[cx+(cz+dz)*W];if(p===1||q===1||(veh&&(p||q)))continue}
   let k=v===3?5:v===2?2:1;if(!veh&&w.td[x*2+1+(z*2+1)*W*2]<1)k*=lo;const q=G[c]+k*(dx&&dz?1.414:1);if(M[i]!==mark||q<G[i]-1e-4){G[i]=q;P[i]=c;M[i]=mark;push(i,q+hyp(x-ex,z-ez)*lo)}}}
 if(!found)return[];const cells=[];for(let c=ei;c>=0;c=P[c])cells.push([c%W+.5,(c/W|0)+.5]);cells.reverse();
 const tr=(p)=>!veh&&inTrench(w,p[0],p[1]);const out=[];let i=0;while(i<cells.length-1){let j=Math.min(cells.length-1,i+18);const it=tr(cells[i]);while(j>i+1){let ok=walkable(w,cells[i][0],cells[i][1],cells[j][0],cells[j][1],veh);if(ok&&it)for(let k=i;k<=j&&ok;k++){const t=(k-i)/(j-i);if(tr(cells[k])&&!inTrench(w,cells[i][0]+(cells[j][0]-cells[i][0])*t,cells[i][1]+(cells[j][1]-cells[i][1])*t))ok=false}if(ok&&!it)for(let k=i+1;k<j;k++)if(tr(cells[k])){ok=false;break}if(ok)break;j--}out.push(cells[j]);i=j}
 if(out.length)out[out.length-1]=[e.x,e.z];return out}
/* where people fire from inside a building: roofs with a parapet first, then windows facing the threat */
export function posts(b,tx,tz){const flat=KINDS[b.kind].roof==='flat',o=[],cx=b.x+b.a/2,cz=b.z+b.b/2,L=hyp(tx-cx,tz-cz)||1,ux=(tx-cx)/L,uz=(tz-cz)/L;
 for(let c=0;c<b.per;c++){const f=cellFace(b,c),s=f.nx*ux+f.nz*uz;if(flat)o.push({x:f.x-f.nx*.75,z:f.z-f.nz*.75,y:b.h+.1,a:Math.atan2(f.nx,f.nz),s:s+.15,c:-1});for(let k=0;k<b.f;k++)if(b.types[k*b.per+c]===1||b.cells[k*b.per+c])o.push({x:f.x+f.nx*.02,z:f.z+f.nz*.02,y:k*FH+.12,a:Math.atan2(f.nx,f.nz),s:s+k*.1,c:k*b.per+c})}
 return o.sort((p,q)=>q.s-p.s)}
export function cellFace(b,c){if(c<b.nx)return{x:b.x+c*3+1.5,z:b.z,nx:0,nz:-1};c-=b.nx;if(c<b.nz)return{x:b.x+b.a,z:b.z+c*3+1.5,nx:1,nz:0};c-=b.nz;if(c<b.nx)return{x:b.x+b.a-c*3-1.5,z:b.z+b.b,nx:0,nz:1};c-=b.nx;return{x:b.x,z:b.z+b.b-c*3-1.5,nx:-1,nz:0}}
export const bldAt=(w,x,z)=>w.blds.find(b=>!b.down&&x>=b.x-.2&&x<=b.x+b.a+.2&&z>=b.z-.2&&z<=b.z+b.b+.2);
