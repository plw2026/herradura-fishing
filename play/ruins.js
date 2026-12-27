// What a house leaves behind when it falls: a heap of the stuff it was built from. Brick leaves bricks, concrete leaves slabs and bent steel, timber leaves planks.
import {T,patch,rep,NOISE,FRAME,Pool} from './kit.js?v=p75';
import {holed} from './town.js?v=p75';
import {chunk} from './models.js?v=p75';
import {made} from './near.js?v=p75';
import {rng,W,H,ix} from './world.js?v=p75';
const PI=Math.PI;
/* 0 brick 1 concrete 2 timber */
export const stuff=(v,wall)=>wall===6||!v.w.desert&&wall===7?2:v.w.desert||wall===0||wall===1||wall===12?1:0;
/* how high the heap stands, 0..1, by how far from its middle: the same sum lifts the men who walk over it */
const rise=(u,w)=>{const r=Math.pow(u*u*u*u+w*w*w*w,.25),t=Math.min(1,Math.max(0,(1.02-r)/.8));return t*t*(3-2*t)};
function heapGeo(seed,fine){const r=rng(seed),n=fine?22:14,B=Array.from({length:9},()=>[r()*1.5-.75,r()*1.5-.75,.16+r()*.3,(r()-.38)*.75]),p=[],e=[],I=[];
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const u=i/n*2-1,w=j/n*2-1;let h=rise(u,w),b=0;for(const [x,z,s,k] of B)b+=k*Math.exp(-((u-x)**2+(w-z)**2)/(s*s));p.push(u/2,h*(.8+b)+(r()-.5)*.13*h-.03,w/2);e.push(Math.pow(u*u*u*u+w*w*w*w,.25))}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;(i+j)%2?I.push(a,c,b,b,c,d):I.push(a,c,d,a,d,b)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setAttribute('edge',new T.Float32BufferAttribute(e,1));g.setIndex(I);g.computeVertexNormals();return g}
/* several boxes in one piece, each with its own colour */
function boxes(l){const p=[],n=[],c=[],I=[],m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler();for(const [s,o,r,k] of l){const g=new T.BoxGeometry(...s);m.compose(new T.Vector3(...o),q.setFromEuler(e.set(...(r||[0,0,0]))),new T.Vector3(1,1,1));g.applyMatrix4(m);const a=p.length/3;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++)c.push(...k);for(const i of g.index.array)I.push(a+i)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(I);return g}
/* a lump of wall that held together */
function lump(seed){const r=rng(seed),l=[],mo=[.20,.178,.148];for(let y=0;y<4;y++)for(let i=0;i<4;i++){if(r()<(y===3||i===0||i===3?.5:.08))continue;const k=.7+r()*.5,x=(i-1.5)*.27+(y&1?.13:0);l.push([[.25,.075,.25],[x,(y-1.5)*.088,0],[0,(r()-.5)*.05,0],[.27*k,.082*k,.052*k]])}l.push([[.74,.29,.21],[0,0,0],0,mo]);return boxes(l)}
/* a slab with its steel showing */
function slab(seed){const r=rng(seed),l=[[[1.1,.16,.8],[0,0,0],0,[.30,.29,.27]],[[.5,.15,.5],[.62,.01,(r()-.5)*.3],[0,.5,0],[.27,.26,.245]],[[.45,.16,.4],[-.55,0,(r()-.5)*.4],[0,.8,0],[.31,.30,.28]]],s=[.11,.055,.03];for(let i=0;i<5;i++){const z=-.3+i*.15,b=(r()-.5)*.9,L=.3+r()*.35;l.push([[L,.02,.02],[.8+L/2,.02+Math.sin(b)*L/2,z],[0,0,b],s]);if(r()<.6)l.push([[.26,.02,.02],[.8+L*Math.cos(b*.8)+.08,.02+Math.sin(b)*L+.06,z],[0,.4,b+1],s])}return boxes(l)}
const plank=()=>{const g=new T.BoxGeometry(1,1,1,1,1,1),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getX(i)>0&&p.getZ(i)>0)p.setX(i,.38);g.computeVertexNormals();return g};
function pictures(v){const A=v.A;if(A.rub3)return A.rub3;const cut=(im,k,srgb)=>{const n=im.height,c=document.createElement('canvas');c.width=c.height=n;c.getContext('2d').drawImage(im,k*n,0,n,n,0,0,n,n);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=v.q>1?8:4;if(srgb)t.colorSpace=T.SRGBColorSpace;return t};
 return A.rub3=A.shared.rub3||(A.shared.rub3=[0,1,2].map(k=>[cut(A.rubble.image,k,1),cut(A.rubbleN.image,k,0)]))}
function heapMat(v,k,D,S){const [map,nm]=pictures(v)[k];return patch(new T.MeshStandardMaterial({map,normalMap:v.q>0?nm:null,roughness:.96,color:D?new T.Color(1.42,1.16,.80):k===1?0xd6d3cc:0xdcd6d0}),'heap'+k+D+S+(v.q>0),s=>{
  s.vertexShader=rep(rep(s.vertexShader,'#include <common>','#include <common>\nattribute float edge;varying float vE;varying vec3 vWp;varying float vUp;'),'#include <begin_vertex>','#include <begin_vertex>\nvE=edge;vWp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');
  let f=rep(s.fragmentShader,'#include <common>','#include <common>\nvarying float vE;varying vec3 vWp;vec2 huv;'+NOISE+FRAME);
  f=rep(f,'#include <map_fragment>',`float n1=vn(vWp.xz*2.6),n2=vn(vWp.xz*.45+7.),n3=vn(vWp.xz*9.);if(vE+(n1-.5)*.26+(n3-.5)*.16>.95)discard;huv=vWp.xz/3.1+vec2(vWp.y*.22,vWp.y*.17);
   vec2 h2=mat2(.62,.785,-.785,.62)*huv*.83+.37;vec3 c1=texture2D(map,huv).rgb,c2=texture2D(map,h2).rgb;float mx=smoothstep(.44,.56,n2+(n1-.5)*.25);vec3 cc=mix(c1,c2,mx);
   cc*=(.88+.45*n2)*${k===2?'1.45':'1.15'};cc*=mix(.55,1.,smoothstep(.0,.34,vWp.y));cc=mix(cc,vec3(dot(cc,vec3(.33)))*vec3(1.12,1.05,.95)*1.15,smoothstep(.45,.8,vn(vWp.xz*.8+3.))*.5);cc*=mix(1.,.34,smoothstep(.58,.78,vn(vWp.xz*.36+21.)));
   ${S?`{float sn=vn(vWp.xz*1.1)*.5+n1*.3+n3*.2;float cv=smoothstep(.40,.56,sn);cc=mix(cc,vec3(.74,.78,.86)*(.9+.15*n3),cv*.88);}`:''}diffuseColor.rgb*=cc;`);
  f=rep(f,'#include <normal_fragment_maps>',v.q>0?'{vec3 m1=texture2D(normalMap,huv).xyz*2.-1.,m2=texture2D(normalMap,h2).xyz*2.-1.;m2.xy=mat2(.62,-.785,.785,.62)*m2.xy;vec3 mn=mix(m1,m2,mx);mn.xy*=1.15;normal=normalize(tfr(-vViewPosition,normal,huv)*mn);}':'');s.fragmentShader=f})}
const blob=(f,n=256)=>{const c=document.createElement('canvas');c.width=c.height=n;f(c.getContext('2d'),n);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
export class Ruins{
 constructor(v,add){this.v=v;const w=v.w,D=w.desert,S=w.cfg.biome==='winter',q=v.q,n=w.blds.length+30,M=q>1?1:q?.7:.4;this.top=new Float32Array(W*H);this.D=D;
  this.heap=[0,1,2].map(k=>{const m=heapMat(v,k,D,S);return [11,29].map(s=>add(new Pool(heapGeo(s+k,q>0),m,n*2,{cast:true})))});
  const vc=o=>new T.MeshStandardMaterial({color:0xffffff,roughness:1,...o}),tn=D?0xd8b98a:0xffffff;
  this.brk=add(new Pool(new T.BoxGeometry(.26,.08,.13),made(vc(),0,{s:3,a:.8,b:.8}),Math.round(6500*M),{cast:q>1}));this.lmp=[3,8].map(s=>add(new Pool(lump(s),made(vc({vertexColors:true}),0,{s:2,a:.9,b:.9}),700,{cast:true})));
  this.slb=[4,9].map(s=>add(new Pool(slab(s),made(vc({vertexColors:true,color:tn}),0,{s:1.2,a:1.1,b:1.1}),500,{cast:true})));this.stn=[1,2].map(k=>add(new Pool(chunk(k),made(vc({flatShading:true}),0,{s:1.3,a:1.2,b:1.3}),Math.round(2600*M),{cast:true})));
  this.plk=add(new Pool(plank(),made(vc(),1,{s:.9,a:1.1,b:1}),Math.round(2600*M),{cast:true}));
  const flat=(map,o={})=>new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,...o}),R=rng(99);
  this.dst=add(new Pool(new T.PlaneGeometry(1,1).rotateX(-PI/2),flat(blob((x,n)=>{for(let i=0;i<520;i++){const a=R()*6.3,d=Math.pow(R(),.8)*n*.36,r=n*(.02+R()*.09)*(1.3-d/n*2),X=n/2+Math.cos(a)*d,Y=n/2+Math.sin(a)*d,g=x.createRadialGradient(X,Y,0,X,Y,Math.max(3,r)),k=60+R()*90;g.addColorStop(0,`rgba(${k|0},${k*.94|0},${k*.86|0},.16)`);g.addColorStop(1,`rgba(${k|0},${k*.94|0},${k*.86|0},0)`);x.fillStyle=g;x.fillRect(X-r,Y-r,r*2,r*2)}for(let i=0;i<900;i++){const a=R()*6.3,d=Math.sqrt(R())*n*.46,k=50+R()*110;x.fillStyle=`rgba(${k|0},${k*.9|0},${k*.8|0},${.35+R()*.4})`;x.fillRect(n/2+Math.cos(a)*d,n/2+Math.sin(a)*d,1+R()*2,1+R()*2)}}),{color:D?0xd9bd92:0xb9b2a8}),n*2));this.dst.m.renderOrder=1;
  /* smoke has licked up the wall over every hole */
  this.soot=add(new Pool(new T.PlaneGeometry(1,1),holed(v,flat(blob((x,n)=>{for(let i=0;i<420;i++){const t=Math.pow(R(),1.25),X=n/2+(R()-.5)*n*(.42+t*.36),Y=n*.96-t*n*.86,r=n*(.05+R()*.09),g=x.createRadialGradient(X,Y,0,X,Y,r),a=.17*(1-t)+.012;g.addColorStop(0,`rgba(10,9,8,${a})`);g.addColorStop(1,'rgba(10,9,8,0)');x.fillStyle=g;x.fillRect(X-r,Y-r,r*2,r*2)}},128),{side:T.DoubleSide}),'soot'),700));this.soot.m.renderOrder=1;this.c=new T.Color()}
 tint(P,i,r,g,b){P.m.setColorAt(i,this.c.setRGB(r,g,b));P.m.instanceColor.needsUpdate=true;return i}
 /* pieces lying about: y0 gives the ground under them */
 bits(k,n,at,r){const D=this.D;for(let i=0;i<n;i++){const [x,y,z]=at(),a=r()*6.3,l=r();
   if(k===0){if(l<.8){const s=1+r()*.3,m=r()<.1?1.25:1,g=.75+r()*.5;this.tint(this.brk,this.brk.add(x,y+.04,z,a,s*(r()<.4?.55:1),s,s,(r()-.5)*1.3,(r()-.5)*1.3),.255*g*(m>1?1.5:1),.092*g*m*(m>1?1.7:1),.058*g*m*(m>1?2.1:1))}else if(l<.88){const s=.8+r()*.7;this.lmp[i&1].add(x,y+.1*s,z,a,s,s,s,(r()-.5)*1.4,(r()-.5)*1.4)}else{const s=.14+r()*.3,g=.24+r()*.16;this.tint(this.stn[i&1],this.stn[i&1].add(x,y+s*.12,z,a,s,s*.8,s,r(),r()),g,g*.93,g*.83)}}
   else if(k===1){if(l<.84){const s=.14+r()*r()*.95,g=.17+r()*.2;this.tint(this.stn[i&1],this.stn[i&1].add(x,y+s*.12,z,a,s,s*(.45+r()*.4),s,(r()-.5)*.9,(r()-.5)*.9),g*(D?1.6:1),g*(D?1.28:.97),g*(D?.86:.90))}else if(l<.93){const s=.7+r()*.9;this.slb[i&1].add(x,y+.1*s,z,a,s,s,s,(r()-.5)*1.0,(r()-.5)*1.0)}else{const g=.8+r()*.4;this.tint(this.brk,this.brk.add(x,y+.04,z,a,1.1,1.1,1.1,(r()-.5)*1.3,(r()-.5)*1.3),.24*g,.095*g,.062*g)}}
   else{const g=.5+r()*.8,L=.5+r()*r()*2.6,q=r()<.25?1:0;this.tint(this.plk,this.plk.add(x,y+.06,z,a,L,.035+r()*.03,.1+r()*.12,(r()-.5)*.5,(r()-.5)*.6),(q?.15:.165)*g,(q?.14:.112)*g,(q?.128:.070)*g)}}}
 /* the whole house comes down */
 house(b,r){const v=this.v,k=stuff(v,b.wall??2),M=v.q>1?1:v.q?.65:.4,hh=Math.min(1.55,.5+b.f*.24)*(k===2?.75:1),cx=b.x+b.a/2,cz=b.z+b.b/2,A=b.a*1.16,B=b.b*1.16;
  this.heap[k][b.seed&1].add(cx,0,cz,r()<.5?PI:0,A,hh,B);for(let z=Math.max(0,b.z-2|0);z<Math.min(H,b.z+b.b+2);z++)for(let x=Math.max(0,b.x-2|0);x<Math.min(W,b.x+b.a+2);x++)this.top[ix(x,z)]=hh*.8*rise((x+.5-cx)/A*2,(z+.5-cz)/B*2);
  this.dst.add(cx,.07,cz,r()*.3,b.a+9,1,b.b+9);const at=()=>{const o=r()<.24?1.42:1.02,u=(r()*2-1)*o,w=(r()*2-1)*o;return[cx+u*A/2,hh*.84*rise(u,w),cz+w*B/2]};
  this.bits(k,Math.round(Math.min(420,b.a*b.b*(k===2?.9:1.7)*(1+b.f*.12))*M),at,r);if(k!==2)this.bits(2,Math.round(b.a*b.b*.09*M),at,r)}
 /* one hole in a wall: a skirt of rubble under it, soot over it */
 hole(b,f,y,fl,r){const v=this.v,k=stuff(v,b.wall??2),M=v.q>1?1:v.q?.65:.4,ry=Math.atan2(f.nx,f.nz),tx=Math.abs(f.nz),tz=Math.abs(f.nx),s=.75+r()*.5,X=f.x+f.nx*.75,Z=f.z+f.nz*.75;this.heap[k][r()<.5?0:1].add(X,-.02,Z,ry,3.3*s,.42*s,2.5*s);const at=()=>{const u=(r()+r()-1)*2.1,d=r()*r()*2.6;return[f.x+f.nx*(.2+d)+tx*u,Math.max(0,.3-d*.2-Math.abs(u)*.1),f.z+f.nz*(.2+d)+tz*u]};this.bits(k,Math.round(24*M),at,r);
  const h=Math.min(2.2+r()*1.5,(b.h-y-1.35)*1.02);if(h>.9&&r()<.85){const i=this.soot.add(f.x+f.nx*.045,y+1.5+h*.44,f.z+f.nz*.045,ry,2.5+r()*.8,h,1);return i}}
 lift(x,z){return x<0||z<0||x>=W||z>=H?0:this.top[ix(x|0,z|0)]}
 scatter(k,x,z,a,n){const r=Math.random;this.bits(k,n,()=>[x+(r()-.5)*a,.02,z+(r()-.5)*a],r)}}
