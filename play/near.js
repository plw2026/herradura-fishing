// What you see when you come close: worn surfaces, blades of grass, stones, and dark corners where things touch.
import {T,patch,rep,NOISE,SHEET} from './kit.js?v=p80';
import {W,H,rng,clamp} from './world.js?v=p80';
/* one sheet of six small surfaces: 0 plaster, 1 wood, 2 metal, 3 sackcloth, 4 soil, 5 gravel. Every lit thing picks one by its DET number */
export const DK={x:0,y:0,z:0,w:0},GR={x:.09,y:.065,z:.045};export const grime=(x,y,z)=>{GR.x=x;GR.y=y;GR.z=z};
const PARS=`
#if defined(STANDARD)&&defined(OPAQUE)&&!defined(USE_ALPHATEST)&&!defined(NODET)
#define NEAR
#ifndef DET
#define DET 0.
#endif
#ifndef DETS
#define DETS .45
#endif
#ifndef DETA
#define DETA .85
#endif
#ifndef MACB
#define MACB .25
#endif
#ifndef DETB
#define DETB 1.1
#endif
#ifndef GRIME
#define GRIME grime
#endif
uniform vec3 grime;uniform highp sampler2DArray det;uniform vec4 detk;vec2 dtV;vec3 dtX,dtY;
#endif
`;
const COL=`
#ifdef NEAR
dtV=vec2(0.);dtX=dtY=vec3(0.);
if(detk.x>.01){
 #ifdef DETO
 vec3 dp=vDp;
 #else
 vec3 dp=cameraPosition-vViewPosition*mat3(viewMatrix);
 #endif
 vec3 dx=dFdx(dp),dy=dFdy(dp),gn=abs(cross(dx,dy));vec2 uv,ux,uy;
 if(gn.y>max(gn.x,gn.z)){uv=dp.xz;ux=dx.xz;uy=dy.xz;}else if(gn.x>gn.z){uv=dp.zy;ux=dx.zy;uy=dy.zy;}else{uv=dp.xy;ux=dx.xy;uy=dy.xy;}
 vec3 d=textureGrad(det,vec3(uv*DETS,DET),ux*DETS,uy*DETS).rgb,e=textureGrad(det,vec3((mat2(.8,-.6,.6,.8)*uv)*.115+.31,6.),ux*.115,uy*.115).rgb;
 #ifndef GROUND
 // stains, sun and dirt that a surface picks up over months outside
 float gm=(e.b-.5)*1.7+(d.b-.5)*1.3,k0=clamp(detk.x*DETA,0.,1.6);diffuseColor.rgb*=max(.25,1.+gm*k0*1.25);
 #ifndef DETO
 float gy=smoothstep(.75,.02,dp.y+gm*.55)*step(-.3,dp.y)*k0;diffuseColor.rgb=mix(diffuseColor.rgb,GRIME*(.75+d.b*.5),gy*.62);
 #endif
 #else
 diffuseColor.rgb*=mix(1.,d.b*2.,clamp(detk.x*DETA,0.,1.4))*(1.+(e.b-.5)*detk.x*DETA*.9);
 #endif
 dtV=((d.rg*2.-1.)+(e.rg*2.-1.)*MACB)*detk.x*DETB;dtX=vec3(ux,1.);dtY=vec3(uy,1.);
}
#endif
`;
const NRM=`
#ifdef NEAR
if(detk.x>.01){vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition),a=cross(q1,normal),b=cross(normal,q0);vec3 tt=a*dtX.x+b*dtY.x,bb=a*dtX.y+b*dtY.y;float m=max(dot(tt,tt),dot(bb,bb));if(m>0.)normal=normalize(normal+(tt*dtV.x+bb*dtV.y)*inversesqrt(m));}
#endif
`;
const C=T.ShaderChunk;if(!C.common.includes('vDp')){
 C.common+='\n#ifdef DETO\nvarying vec3 vDp;\n#endif\n';C.begin_vertex+='\n#ifdef DETO\nvDp=position;\n#endif\n';
 C.lights_pars_begin+=PARS;C.color_fragment+=COL;C.normal_fragment_maps+=NRM;for(const l of [T.ShaderLib.standard,T.ShaderLib.physical]){l.uniforms.detk={value:DK};l.uniforms.grime={value:GR}}
 T.MeshStandardMaterial.prototype.onBeforeCompile=function(s){s.uniforms.det={value:SHEET.t}}}
/* tell a material what it is made of */
export const made=(m,k,o={})=>{m.defines={...m.defines,DET:k.toFixed(1)};if(o.s)m.defines.DETS=o.s.toFixed(3);if(o.a!==undefined)m.defines.DETA=o.a.toFixed(2);if(o.b!==undefined)m.defines.DETB=o.b.toFixed(2);if(o.f)m.defines.MACB=o.f.toFixed(2);if(o.own)m.defines.DETO='';return m};
export function loadNear(img){const n=512,k=7,c=document.createElement('canvas');c.width=n;c.height=n*k;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);const d=new Uint8Array(x.getImageData(0,0,n,n*k).data.buffer.slice(0));const t=new T.DataArrayTexture(d,n,n,k);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;SHEET.t=t;return t}
export function blank(){if(SHEET.t)return;const t=new T.DataArrayTexture(new Uint8Array(4*7).fill(128),1,1,7);t.needsUpdate=true;SHEET.t=t}
/* ---- grass and litter around the place you look at. They live on the graphics card: a square of ground that wraps round the camera ---- */
const LAY=`uniform sampler2D splat,sp2,fld,sdf,rdf;uniform vec2 wh;uniform vec4 ext;uniform vec4 at;uniform vec4 gus[2];uniform float time;attribute vec4 cell;varying float vK;`+NOISE.replace('uniform sampler2D nz;','uniform sampler2D nz;')+`
 vec2 spot(){return (fract(cell.xy-at.xy/at.z)-.5)*at.z+at.xy;}
 /* how much bare earth, paving and water is here */
 vec4 land(vec2 w){vec2 wu=w/wh;vec4 r=vec4(1.);if(wu.x<.002||wu.y<.002||wu.x>.998||wu.y>.998)return r;vec2 e=(w+ext.xy)/ext.zw;vec3 a=textureLod(splat,wu,0.).rgb,b=textureLod(sp2,e,0.).rgb;float td=textureLod(sdf,wu,0.).r*4.,rv=textureLod(rdf,e,0.).r*15.94;float n1=vn(w*1.7),n2=vn(w*.23+9.);float ty=floor(textureLod(fld,e,0.).r*255./40.);
  float mk=max(max(a.r*1.5,b.g*1.2),smoothstep(3.,1.2,td));float pt=smoothstep(.58,.82,n2*.7+n1*.3)*.5*(ty<.5?1.:.35);r.x=max(mk,pt);r.y=max(smoothstep(.25,.55,b.r),smoothstep(6.6,6.1,rv)+step(td,1.25));r.z=ty;r.w=b.b;return r;}`;
/* on the street: lawns and verges are the third colour of the street plan */
const LAYH=`uniform sampler2D splat;uniform vec2 wh;uniform vec4 at;uniform vec4 gus[2];uniform float time;attribute vec4 cell;varying float vK;`+NOISE+`
 vec2 spot(){return (fract(cell.xy-at.xy/at.z)-.5)*at.z+at.xy;}
 vec4 land(vec2 w){vec2 wu=w/wh;if(wu.x<.002||wu.y<.002||wu.x>.998||wu.y>.998)return vec4(1.);vec3 k=textureLod(splat,wu,0.).rgb;float n1=vn(w*1.7),n5=vn(w*.55+30.);float gd=smoothstep(.55,.75,k.b+(n1-.5)*.3)*(1.-step(.12,k.r))*(1.-step(.12,k.g));float bare=smoothstep(.5,.75,n5*.6+n1*.4);return vec4(1.-gd*(1.-bare*.8),0.,0.,0.);}`;
export class Close{
 constructor(v){this.v=v;const q=v.q,D=v.w.desert,SN=v.snow,FA=v.bio==='autumn';this.at=new T.Vector4(0,0,q>1?74:66,0);this.gu=[new T.Vector4(),new T.Vector4()];this.gi=0;if(!v.gu)return;const HD=v.hood,LY=HD?LAYH:v.dig?LAY.replace('vec4 land(vec2 w){','uniform sampler2D cdf;vec4 land0(vec2 w);vec4 land(vec2 w){vec4 r=land0(w);r.x=max(r.x,smoothstep(.25,.6,textureLod(cdf,w/wh,0.).r));return r;}vec4 land0(vec2 w){'):LAY;const U={...v.gu,...v.u,at:{value:this.at},gus:{value:this.gu}};
  const cells=(n,seed)=>{const a=new Float32Array(n*4),r=rng(seed),k=Math.ceil(Math.sqrt(n));for(let i=0;i<n;i++){a[i*4]=((i%k)+r())/k;a[i*4+1]=((i/k|0)+r())/k;a[i*4+2]=r();a[i*4+3]=r()}return new T.InstancedBufferAttribute(a,4)};
  const add=(g,n,seed,m)=>{const e=new T.InstancedBufferGeometry();e.index=g.index;for(const k in g.attributes)e.setAttribute(k,g.attributes[k]);e.setAttribute('cell',cells(n,seed));e.instanceCount=n;const o=new T.Mesh(e,m);o.frustumCulled=false;o.receiveShadow=true;o.visible=false;v.s.add(o);return o};
  // a tuft: a handful of bent blades, darker at the root
  {const p=[],nn=[],h=[],I=[],r=rng(77),B=q>1?8:6;for(let i=0;i<B;i++){const a=r()*6.283,d=.02+r()*.17,l=.55+r()*.75,wd=.012+r()*.011,bx=Math.cos(a)*d,bz=Math.sin(a)*d,b=a+(r()-.5)*1.6,k=.25+r()*.55,k0=p.length/3;for(const [t,w] of [[0,1],[.5,.82],[1,0]]){const y=l*(t-k*.28*t*t),o=k*l*t*t*.62,x=bx+Math.cos(b)*o,z=bz+Math.sin(b)*o,sx=-Math.sin(b)*wd*w,sz=Math.cos(b)*wd*w;if(w){p.push(x-sx,y,z-sz,x+sx,y,z+sz);h.push(t,i/B,t,i/B);nn.push(0,1,0,0,1,0)}else{p.push(x,y,z);h.push(t,i/B);nn.push(0,1,0)}}I.push(k0,k0+1,k0+2,k0+1,k0+3,k0+2,k0+2,k0+3,k0+4)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.setAttribute('uv',new T.Float32BufferAttribute(h,2));g.setIndex(I);
   const n=(q>1?34000:16000)*(D?.16:SN?.13:1)|0,tone=D?'vec3(.50,.40,.21)':SN?'vec3(.40,.33,.21)':FA?'mix(vec3(.27,.21,.10),vec3(.15,.16,.06),cell.w)':'mix(vec3(.085,.115,.030),vec3(.205,.205,.080),smoothstep(.3,.95,cell.w*.75+vn(w*.13+3.)*.45))';
   const m=patch(new T.MeshStandardMaterial({roughness:1,side:T.DoubleSide}),'blade'+v.bio+(HD?'h':''),s=>{Object.assign(s.uniforms,U);s.vertexShader=rep(rep(rep(s.vertexShader,'#include <common>','#include <common>\nvarying vec3 vC;varying float vH;'+LY),'#include <begin_vertex>',`vec2 w=spot();vec4 L=land(w);float ty=L.z;float ok=(1.-smoothstep(.22,.55,L.x+(cell.z-.5)*.25))*(1.-step(.35,L.y));if(ty==1.)ok*=step(.93,cell.z);else if(ty==2.)ok*=step(.3,cell.z);else if(ty==3.)ok*=step(.8,cell.z);
     float hh=${D?'.30':SN?'.34':FA?'.27':'.21'}*(.55+.85*cell.w)*(ty==2.?.8:1.)*(1.+.7*smoothstep(.62,.9,vn(w*.19+20.)))*ok*at.w;{vec2 eg=abs(w-at.xy)/at.z;hh*=1.-smoothstep(.34,.49,max(eg.x,eg.y));}vH=uv.x;vec3 tn=${tone};if(ty==2.)tn=vec3(.46,.37,.18);vC=tn*mix(.45,1.2,uv.x)*(.82+.36*fract(cell.z*7.3+uv.y*3.1));
     float an=cell.z*37.;mat2 R=mat2(cos(an),-sin(an),sin(an),cos(an));vec3 q=position;q.xz=R*q.xz*(1.+.5*cell.w);q*=vec3(1.,1.,1.)*max(hh,0.)*1.0;q.xz*=1.7;float wi=sin(time*1.7+w.x*.35+w.y*.22)*.6+sin(time*3.9+w.x*1.3-w.y*.8+cell.z*6.)*.4;q.xz+=vec2(.8,.45)*wi*uv.x*uv.x*hh*.22;for(int i=0;i<2;i++){vec2 o=w-gus[i].xy;float l=length(o)+.01,k=(1.-smoothstep(gus[i].z*.25,gus[i].z,l))*gus[i].w;q.xz+=o/l*k*hh*uv.x*(.9+.35*sin(time*31.+cell.z*20.));q.y*=1.-k*.55*uv.x;}if(hh<.03)q=vec3(0.,-9.,0.);vec3 transformed=q+vec3(w.x,.015,w.y);`),'#include <beginnormal_vertex>','vec3 objectNormal=normalize(vec3((cell.x-.5)*.5,1.,(cell.y-.5)*.5));');s.fragmentShader=rep(rep(s.fragmentShader,'#include <common>','#include <common>\nvarying vec3 vC;varying float vH;'),'#include <map_fragment>','diffuseColor.rgb=vC;').replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;')});
   m.defines={...m.defines,NODET:''};this.g=add(g,n,v.w.cfg.seed+5,m)}
  // stones, splinters and spent brass where the earth is bare
  {const g=new T.IcosahedronGeometry(1,0),p=g.attributes.position;const r=rng(9),mv=new Map();for(let i=0;i<p.count;i++){const k=[0,1,2].map(j=>p.getComponent(i,j).toFixed(2)).join();if(!mv.has(k))mv.set(k,.72+r()*.5);const f=mv.get(k);p.setXYZ(i,p.getX(i)*f,p.getY(i)*f*.62,p.getZ(i)*f*.85)}g.computeVertexNormals();const n=(q>1?5200:2200)*(SN?.35:HD?.5:1)|0;
   const m=patch(new T.MeshStandardMaterial({roughness:.95}),'litter'+v.bio+(HD?'h':''),s=>{Object.assign(s.uniforms,U);s.vertexShader=rep(rep(s.vertexShader,'#include <common>','#include <common>\nvarying vec3 vC;'+LY),'#include <begin_vertex>',`vec2 w=spot();vec4 L=land(w);float ok=max(smoothstep(.35,.8,L.x),smoothstep(.2,.7,L.w))*(1.-step(.8,L.y)*step(cell.z,.86));float bk=step(.55,L.w)*step(.5,fract(cell.w*5.7));float sz=mix(.018,.085,pow(cell.w,5.))*(1.+bk*.8);vec3 q=position*sz*mix(vec3(1.),vec3(1.5,.8,.8),bk);${HD?'if(L.x<.5||cell.w<.55)ok=0.;q*=vec3(1.,.55,1.);':''}if(ok<cell.z*.9)q=vec3(0.);
     float an=cell.z*41.;q.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*q.xz;vC=${HD?'cell.w>.93?vec3(.62,.60,.56):cell.w>.88?vec3(.42,.07,.05):mix(vec3(.05),vec3(.24,.23,.22),fract(cell.z*3.7));if(false)vC=':''}bk>.5?mix(vec3(.30,.13,.08),vec3(.42,.38,.33),step(.5,fract(cell.z*9.1))):${D?'mix(vec3(.50,.38,.24),vec3(.66,.55,.40),cell.z)':'mix(vec3(.12,.10,.08),vec3(.30,.28,.25),fract(cell.z*3.7))'};vec3 transformed=q*step(.02,at.w)+vec3(w.x,sz*.25,w.y);`);s.fragmentShader=rep(rep(s.fragmentShader,'#include <common>','#include <common>\nvarying vec3 vC;'),'#include <map_fragment>','diffuseColor.rgb=vC;')});m.defines={...m.defines,NODET:''};this.l=add(g,n,v.w.cfg.seed+15,m)}}
 /* rotor wash and shock waves lay the grass down */
 gust(x,z,r,k){const a=this.gu.findIndex(q=>Math.abs(q.x-x)+Math.abs(q.y-z)<4&&q.w>0),i=a>=0?a:(this.gi=1-this.gi);this.gu[i].set(x,z,r,Math.max(k,a>=0?this.gu[i].w:0))}
 step(dt=.016){const v=this.v,z=v.zoom;for(const q of this.gu)q.w=Math.max(0,q.w-dt*2.2);DK.x=v.q>0||z<40?1-clamp((z-38)/92,0,1):0;if(!this.g)return;const k=1-clamp((z-60)/32,0,1);this.at.x=v.f.x;this.at.y=v.f.z;this.at.w=k;this.g.visible=k>.01;this.l.visible=k>.2}}
/* a filled sandbag: heavy at the bottom, pinched and tied at one end */
export function sack(fine=1){const g=new T.SphereGeometry(.5,fine?13:8,fine?8:6),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i)*2,y=p.getY(i)*2,z=p.getZ(i)*2;const f=v=>Math.sign(v)*Math.pow(Math.abs(v),.55);x=f(x);y=f(y);z=f(z);const e=Math.abs(x);const pin=1-.34*Math.pow(e,6),sag=.93+.12*Math.cos(x*2.3+1)+.05*Math.sin(z*5+x*7);y=y*pin*sag;z*=pin*(1+.05*Math.sin(x*9));if(x>.82)y+=.10*(x-.82)*4;p.setXYZ(i,x*.325,y*.128,z*.185)}g.computeVertexNormals();return g}
/* which surface a plain colour is most likely to be */
export const guess=(c,r)=>{const R=c>>16,G=c>>8&255,B=c&255,d=Math.max(R,G,B)-Math.min(R,G,B);return R-B>20&&R<0xb0?1:r<.85?2:d<22?0:2};
