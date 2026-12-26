// The hood: a grid of streets, row houses, corner stores, flats, yards and an alley behind them. Same rules as the battlefield, so saves and online games rebuild it exactly.
import {TAG,W,H,N,HOODS,vast,resize,KINDS,rng,hyp,clamp,ix,PI,floorH as FH,apply,_i} from './world.js?v=p37';
export const ROAD=4.6,WALK=2.3;
const SHOPS=[['MARKET 24H','#ffd257','#c0281f'],['LAUNDRY','#7fe4ff','#12405f'],['BARBER','#ffffff','#9b1f2f'],['TACOS','#ffef9a','#0d7a4a'],['LIQUOR','#ff6b5a','#2a1420'],['PAWN','#ffe14a','#2b2f7a'],['TIRES','#ffffff','#b5471c'],['PIZZA','#ffffff','#b3261e'],['PHARMACY','#aaffc4','#0f5136'],['CHECKS CASHED','#ffe14a','#7a1717'],['POLLO','#ffd257','#a63a12'],['BAKERY','#ffe9c9','#6b3a1c']];
export function street(cfg){
 resize(cfg.size||'s',HOODS);const r=rng(cfg.seed),big=W>170;
 const [X,Z]={s:[[40,80,120],[27,77]],m:[[38,75,112,149,186],[26,72,118]],l:[[34,71,108,145,182,219,256,293],[30,72,114,156,198]],x:[[34,71,108,145,182,219,256,293,330,367,404],[28,70,112,154,196,238]],g:[[34,71,108,145,182,219,256,293,330,367,404,441,478,515],[28,70,112,154,196,238,280,322]]}[cfg.size||'s'].map(l=>l.slice());
 const w={cfg,desert:false,hood:true,X,Z,trees:[],blds:[],props:[],segs:[],craters:[],wrecks:[],roads:[],fences:[],poles:[],nodes:[],bucket:new Map(),log:[],lamps:[],signs:[],tags:[],yards:[],lots:[],courts:[],
  low:new Uint8Array(N),wet:new Uint8Array(N),river:null,bridges:[],fields:[],round:[],fmap:new Uint16Array(N),fgone:[],block:new Uint8Array(N),vblk:new Uint8Array(N),tall:new Float32Array(N),td:new Float32Array(N*4).fill(9),ver:0,vdirty:true,
  hq:[{x:11,z:Z.at(-1)+5.6},{x:W-11,z:Z[0]-5.6},{x:W/2,z:Z[0]}],points:[]};
 for(const z of Z)w.roads.push(Object.assign([[-6,z],[W*.25,z],[W*.5,z],[W*.75,z],[W+6,z]],{k:'a'}));for(const x of X)w.roads.push(Object.assign([[x,-6],[x,H*.5],[x,H+6]],{k:'a'}));
 // the corners that matter, from your side of the hood to theirs
 const all=[];for(const [i,x] of X.entries())for(const [j,z] of Z.entries())all.push([i,j,x,z]);const want=cfg.pts||({m:[[0,2],[1,1],[2,0],[2,2],[4,0]],l:[[0,4],[1,2],[3,3],[2,0],[4,2],[6,3],[7,1]],x:[[0,5],[1,3],[3,4],[2,1],[5,3],[6,5],[7,1],[9,3],[10,1]],g:[[0,7],[2,4],[4,6],[3,1],[7,3],[9,6],[10,1],[11,4],[13,1]]}[cfg.size]||[[0,1],[1,0],[1,1],[2,1],[2,0]]);
 w.points=want.map(([i,j],k)=>({x:X[i]+(i%2?-1:1)*(ROAD+1.5),z:Z[j]+(j%2?-1:1)*(ROAD+1.5),tag:TAG[k],i,j}));if(cfg.jobs&&w.points.length>4){const n=w.points.length,q=['crib','look','clin'].sort(()=>r()-.5);w.jobs=w.points.map((_,i)=>i===n>>1?'cash':q[Math.min(i,n-1-i)%3])}
 const free=(x,z,a,b,m=.4)=>!w.blds.some(q=>x<q.x+q.a+m&&q.x<x+a+m&&z<q.z+q.b+m&&q.z<z+b+m)&&x>1&&z>1&&x+a<W-1&&z+b<H-1;
 // face: 0 looks to -z, 1 to +x, 2 to +z, 3 to -x
 const put=(kind,x,z,face)=>{const k=KINDS[kind],rot=face%2===1,a=(rot?k.d:k.w)*3,b=(rot?k.w:k.d)*3;x=Math.round(x);z=Math.round(z);if(!free(x,z,a,b,0))return null;const nx=a/3,nz=b/3,per=2*(nx+nz),B={i:w.blds.length,kind,x,z,a,b,rot,nx,nz,per,f:k.f,h:k.f*FH,hp:k.hp,max:k.hp,down:false,cells:new Uint8Array(per*k.f),types:[],seed:(r()*1e6)|0,face};
  const q=rng(B.seed),side=c=>c<nx?0:c<nx+nz?1:c<2*nx+nz?2:3,front=[];for(let c=0;c<per;c++)if(side(c)===face)front.push(c);const door=front[kind==='store'||kind==='apt'?front.length>>1:(q()*front.length)|0];
  for(let f=0;f<k.f;f++)for(let c=0;c<per;c++){const s=side(c),fr=s===face,bk=s===(face+2)%4;B.types.push(f===0&&c===door?2:kind==='gar'?0:fr?1:bk?q()<.6?1:0:kind==='apt'?q()<.55?1:0:q()<.22?1:0)}
  B.wall=k.wall[(q()*k.wall.length)|0];B.door=door;w.blds.push(B);return B};
 const sign=(b,t)=>{const f=b.face,L=f%2?b.b:b.a;w.signs.push({b:b.i,x:f===1?b.x+b.a+.16:f===3?b.x-.16:b.x+b.a/2,z:f===0?b.z-.16:f===2?b.z+b.b+.16:b.z+b.b/2,ry:[PI,PI/2,0,-PI/2][f],y:3.15,l:Math.min(L-1,8.2),t})};
 const shops=SHOPS.slice().sort(()=>r()-.5);let sh=0;
 // one line of houses along a street
 const line=(x0,x1,z,face,mix)=>{let x=x0;const D=KINDS.row.d*3;while(x<x1-5){const e=r();let k=mix==='flats'?(e<.55?'apt':'row'):mix==='shops'?(e<.7?'store':'row'):mix==='rows'?(e<.86?'row':'bung'):e<.45?'home':e<.72?'bung':'row';const L=KINDS[k].w*3;if(x+L>x1){if(x+6<=x1&&k!=='row')k='row';else break}
   const set=k==='home'||k==='bung'?2:k==='row'?1:0,b=put(k,x,face===0?z+set:z-D-set,face);x+=KINDS[k].w*3;if(b){if(k==='store')sign(b,shops[sh++%shops.length]);if(set>1)w.yards.push([b.x-1,face===0?z-.2:z-set-.0,b.a+2,set+.3]);if(r()<.6)w.tags.push({b:b.i,s:r()<.5?1:3,i:(r()*9)|0})}
   x+=k==='row'?(r()<.72?0:2.2):k==='apt'?2.6:k==='store'?(r()<.55?0:2.2):2.4+r()*1.8}};
 const XB=[0,...X,W],ZB=[0,...Z,H],E=ROAD+WALK;let court=0;
 for(let j=0;j<ZB.length-1;j++)for(let i=0;i<XB.length-1;i++){const x0=XB[i]+(i?E:2),x1=XB[i+1]-(i<XB.length-2?E:2),z0=ZB[j]+(j?E:1.5),z1=ZB[j+1]-(j<ZB.length-2?E:1.5),mid=j>0&&j<ZB.length-2,home=i===0&&j===ZB.length-2,theirs=i===XB.length-2&&j===0;
  const e=r(),mix=home||theirs?'homes':e<.26?'shops':e<.46?'flats':e<.72?'rows':'homes';w.lots.push([x0,z0,x1-x0,z1-z0]);
  // the bigger the city, the more kinds of blocks: towers, a park, a car park, warehouses, a petrol station
  if(big&&!home&&!theirs){const o=r(),LW=x1-x0,LD=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,busy=w.points.some(p=>p.x>x0+6&&p.x<x1-6&&p.z>z0+6&&p.z<z1-6);if(LW>19&&LD>16&&!busy){
   if(o<.12&&LD>14){let n=0;for(const s of LW>40?[-1,1]:[0]){const b=put('high',cx+s*LW*.25-9,cz-6,s>0?0:2);if(b)n++}if(n){w.paved=(w.paved||[]).concat([[x0,z0,LW,LD]]);line(x0,x1,z0,0,'shops');continue}}
   else if(o<.19){(w.parks||=[]).push([x0,z0,LW,LD]);w.yards.push([x0,z0,LW,LD]);for(let k=0;k<LW*LD/42;k++){const a=x0+1.5+r()*(LW-3),b=z0+1.5+r()*(LD-3);if(Math.abs(a-cx)<2.6||Math.abs(b-cz)<2.6||hyp(a-cx,b-cz)<6)continue;w.trees.push({i:w.trees.length,x:a,z:b,k:r()<.8?0:3,s:.9+r()*.6,a:r()*6.3,fell:0})}continue}
   else if(o<.255&&LD>17){(w.parkings||=[]).push([x0,z0,LW,LD]);w.paved=(w.paved||[]).concat([[x0,z0,LW,LD]]);w.rowcars=(w.rowcars||[]);for(let zz=z0+3.4;zz<z1-2.4;zz+=7.4)for(let a=x0+2;a<x1-1.6;a+=2.9)if(r()<.56)w.rowcars.push([a,zz,PI/2]);continue}
   else if(o<.33){let n=0;for(let a=x0;a+21<=x1;a+=22.5)for(const s of LD>27?[0,1]:[0])if(put('ware',a,s?z1-12.4:z0+.4,s?2:0))n++;if(n){w.paved=(w.paved||[]).concat([[x0,z0,LW,LD]]);continue}}
   else if(o<.385&&LW>22){(w.gas||=[]).push([cx,cz]);w.paved=(w.paved||[]).concat([[x0,z0,LW,LD]]);put('store',cx-6,z0+.5,2);w.rowcars=(w.rowcars||[]);w.rowcars.push([cx-3.4,cz+5.6,0],[cx+3.8,cz+1.4,0]);continue}}}
  // one block is a playground with a court
  if(mid&&!court&&(i===1||r()<.3)&&!w.points.some(p=>p.x>x0-4&&p.x<x1+4&&p.z>z0+9&&p.z<z1-9)){court=1;const cx=(x0+x1)/2,cz=(z0+z1)/2;w.courts.push([cx-11,cz-7.500,22,15]);w.yards.push([x0,z0,x1-x0,z1-z0]);line(x0,x1,z0,0,'shops');for(const s of [-1,1]){const hx=cx+s*10.4;w.block[ix(hx,cz)]=2}for(let k=0;k<7;k++){const t=[x0+1+r()*(x1-x0-2),z1-1.5-r()*5];w.trees.push({i:w.trees.length,x:t[0],z:t[1],k:0,s:.8+r()*.4,a:r()*6.3,fell:0})}continue}
  if(j<ZB.length-2)line(x0,x1,z1,2,mix);if(j>0)line(x0,x1,z0,0,r()<.5?mix:'homes');
  // what stands behind the houses
  const az0=j>0?z0+12:z0,az1=j<ZB.length-2?z1-12:z1;if(az1-az0>5){w.yards.push([x0,az0,x1-x0,az1-az0]);if(mid)w.alley=(az0+az1)/2;for(let k=0;k<2;k++)if(r()<.65&&az1-az0>9)put('gar',x0+1+r()*(x1-x0-8),az0+(r()<.5?.6:az1-az0-6.6),k?0:2)}}
 for(const b of w.blds)_i.stamp(w,b);
 const open=(x,z,m=1)=>{for(let a=-m;a<=m;a++)for(let b=-m;b<=m;b++)if(w.block[ix(x+a,z+b)])return false;return x>2&&z>2&&x<W-2&&z<H-2&&!w.points.some(p=>hyp(p.x-x,p.z-z)<3)},road=(x,z,m)=>X.some(a=>Math.abs(x-a)<m)||Z.some(b=>Math.abs(z-b)<m);
 const tree=(x,z,k)=>{if(open(x,z)&&!w.courts.some(c=>x>c[0]-1.5&&x<c[0]+c[2]+1.5&&z>c[1]-1.5&&z<c[1]+c[3]+1.5)&&!road(x,z,ROAD+.4))w.trees.push({i:w.trees.length,x,z,k,s:.75+r()*.5,a:r()*6.3,fell:0})};
 // cars by the kerb, lamps, trees along the pavement
 const P=(t,x,z,a)=>apply(w,['p',t,+x.toFixed(1),+z.toFixed(1),+a.toFixed(2)]);
 for(const z of Z)for(let x=6;x<W-6;x+=6.4+r()*3)for(const s of [-1,1])if(r()<.40&&!X.some(a=>Math.abs(x-a)<10)&&x>16&&x<W-16&&open(x,z+s*3.4,2))P('car',x,z+s*3.4,(r()<.5?0:PI)+(r()-.5)*.06);
 for(const x of X)for(let z=5;z<H-5;z+=6.6+r()*3)for(const s of [-1,1])if(r()<.36&&!Z.some(a=>Math.abs(z-a)<10)&&open(x+s*3.4,z,2))P('car',x+s*3.4,z,PI/2+(r()-.5)*.06);
 for(const z of Z)for(let x=9,k=0;x<W-4;x+=17,k++)if(!X.some(a=>Math.abs(x-a)<5.2))w.lamps.push([x,z+(k%2?1:-1)*(ROAD+.7),k%2?PI:0]);
 for(const x of X)for(let z=9,k=0;z<H-4;z+=17,k++)if(!Z.some(a=>Math.abs(z-a)<6))w.lamps.push([x+(k%2?1:-1)*(ROAD+.7),z,k%2?-PI/2:PI/2]);
 for(const x of X)for(const z of Z)w.lamps.push([x-ROAD-.8,z-ROAD-.8,PI/4]);
 for(const z of Z)for(let x=5;x<W;x+=8.5)for(const s of [-1,1])if(r()<.34)tree(x+r()*3,z+s*(ROAD+1.5),0);
 for(const [x,z,a,b] of w.yards)for(let k=0;k<a*b/70;k++)tree(x+r()*a,z+r()*b,r()<.45?0:3);
 for(const [x,z,a] of w.rowcars||[])if(!w.block[ix(x,z)])P('car',x,z,a+(r()<.5?0:PI)+(r()-.5)*.05);for(const [x,z] of w.gas||[])for(const s of [-1,1])for(const e of [-1.6,1.6]){const q=ix(x+s*3.6,z+3.4+e);w.block[q]=2}
 // the alley: bins, pallets, low walls; good places to hide
 const park=(x,z)=>(w.parks||[]).some(p=>x>=p[0]-.1&&x<=p[0]+p[2]+.1&&z>=p[1]-.1&&z<=p[1]+p[3]+.1);for(const [x,z,a,b] of w.parks||[])for(let u=-3;u<=3;u++)for(let v=-3;v<=3;v++)if(hyp(u,v)<3.4)w.block[ix(x+a/2+u,z+b/2+v)]=2;
 for(const [x,z,a,b] of w.yards){if(b<5||park(x+a/2,z+b/2))continue;for(let k=0;k<a*b/85;k++){const u=x+1.5+r()*(a-3),v=z+1.2+r()*(b-2.4);if(!open(u,v,2)||w.courts.some(c=>u>c[0]-2&&u<c[0]+c[2]+2&&v>c[1]-2&&v<c[1]+c[3]+2))continue;const e=r();P(e<.45?'dump':e<.75?'crate':'wall',u,v,r()<.5?0:PI/2)}}
 for(const p of w.points)for(const [u,v,a] of [[-3.4,-3.2,0],[3.4,3,PI/2]]){const x=p.x+u,z=p.z+v;if(!w.block[ix(x,z)]&&!road(x,z,ROAD))P('dump',x,z,a)}
 // wooden fences between the yards
 const fence=(a,b,v)=>{const i=w.fences.length;let ok=true;for(let k=.2;k<3;k+=.7)if(w.block[ix(a+(v?0:k),b+(v?k:0))])ok=false;if(!ok||road(a,b,E))return;w.fences.push([a,b,v]);w.fgone.push(0);for(let k=.2;k<3;k+=.7){const q=ix(a+(v?0:k),b+(v?k:0));if(!w.fmap[q]){w.fmap[q]=i+1;w.low[q]=1}}};
 for(const [x,z,a,b] of w.yards){if(b<8||park(x+a/2,z+b/2)||w.courts.some(c=>c[0]>x&&c[0]<x+a))continue;for(let u=x+6+r()*6;u<x+a-4;u+=9+r()*6)for(let v=z+.5;v<z+b-3;v+=3)if(r()<.8&&Math.abs(v+1.5-(z+b/2))>2.6)fence(u,v,1)}
 for(let x=4;x<W;x+=24)w.poles.push([x,Z[0]-ROAD-1.7]);w.poles=w.poles.filter(p=>!w.block[ix(p[0],p[1])]&&!X.some(a=>Math.abs(p[0]-a)<ROAD+1));
 for(const t of w.trees)if(t.k<3)_i.ring8(w,t.x,t.z,.75,.42,5,'t'+t.i);for(const b of w.blds)_i.bnodes(w,b);
 w.log=[];return w}
