// Every car on the map: parked, moving, shot up or burnt out.
import {made} from './near.js?v=p33';
import {T,Pool,patch,rep,NOISE} from './kit.js?v=p33';
import {car,wheelOf,spec,shine} from './cars.js?v=p33';
import {LM} from './hoodview.js?v=p33';
const PI=Math.PI;
const HUES=[[0x7c0f10,3],[0x12305c,3],[0x8b9095,4],[0x101215,5],[0x1f3d2c,1],[0x575c62,3],[0xb08a3a,1],[0x3f1637,1],[0xaeaca4,3],[0x0e4a55,1],[0xa4400f,1]],OLDS=[[0x7a1f1a,2],[0x35506b,2],[0x86827a,3],[0x4c5c42,2],[0x8d7b4b,2],[0x30343a,1],[0x9a9482,2]];
const pickW=(l,r)=>{let t=0;for(const e of l)t+=e[1];let q=r()*t;for(const e of l)if((q-=e[1])<=0)return e[0];return l[0][0]};
const CITY=[['sedan',4],['suv',2.4],['hatch',2.2],['coupe',1.6],['pickup',1.6],['van',1.1],['classic',1.7],['taxi',.8]],LAND=[['lada',5],['hatch',1],['van',1.2],['pickup',1]];
export const env=v=>v.envT||=shine(v.r,v.light);
/* one paint for all of them: lacquer, glass, rubber, chrome, and a black crust once it has burnt */
export function paint(v,o={}){const H=v.hood,on=v.lk>.2||v.light==='night'||v.light==='dusk';return patch(new T.MeshStandardMaterial({color:0xffffff,envMap:env(v),envMapIntensity:v.light==='night'?1.25:1,roughness:.3,metalness:.3}),'garage'+v.light+!!H+(o.lights?1:0),s=>{if(H)Object.assign(s.uniforms,{lm:v.u.lm,lk:v.u.lk,wh:v.u.wh});
  s.vertexShader=rep(rep(s.vertexShader,'#include <common>','#include <common>\nattribute vec2 rb;varying float vR;varying vec3 vWl,vO;'),'#include <project_vertex>',`#include <project_vertex>\nvR=rb.x;vO=position;{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvWl=(modelMatrix*q).xyz;}`);
  s.fragmentShader=rep(rep(rep(rep(rep(s.fragmentShader,'#include <common>','#include <common>\nvarying float vR;varying vec3 vWl,vO;int ro;float bu;float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}'+NOISE+(H?LM:'')),'#include <color_fragment>',`#include <color_fragment>\nro=int(vR+.5);bu=step(max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),.0045);
   if(ro>0)diffuseColor.rgb=ro==1?vec3(.010,.014,.018):ro==2?vec3(.018):ro==3?vec3(.60,.61,.63):ro==4?vec3(.86,.86,.82):ro==5?vec3(.34,.012,.01):ro==6?vec3(.017):ro==7?vec3(.80):ro==8?vec3(.72,.72,.66):vec3(.008);
   {float gr=smoothstep(.55,.15,vO.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${v.w.desert?'.30,.23,.15':v.snow?'.42,.42,.44':'.07,.062,.055'}),gr*(ro==6?.35:${H?'.32':'.62'})*(.6+.4*h1(floor(vO.xz*14.))));}
   if(bu>.5){float n=vn(vO.xz*2.1+vO.y*1.7)*.6+vn(vO.zy*5.3+vO.x*3.)*.4;diffuseColor.rgb=ro==1?vec3(.004):mix(vec3(.018,.016,.015),vec3(.15,.075,.042),smoothstep(.35,.8,n)*.8);}`),'#include <roughnessmap_fragment>',`float roughnessFactor=bu>.5?.97:ro==0?${H?'.26':'.52'}:ro==1?${H?'.05':'.14'}:ro==3?.20:ro==4||ro==5?.10:ro==6?.88:.62;`),'#include <metalnessmap_fragment>','float metalnessFactor=bu>.5?.1:ro==0?.25:ro==3?.92:0.;'),'#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${o.lights&&on?`if(bu<.5){if(ro==4)totalEmissiveRadiance+=vec3(1.,.93,.78)*${v.post?'7.':'1.'};if(ro==5)totalEmissiveRadiance+=vec3(1.,.07,.03)*${v.post?'2.6':'.8'};}`:''}${H?'totalEmissiveRadiance+=diffuseColor.rgb*lampAt(vWl)*2.0*exp(-max(0.,vWl.y)*.10);':''}`)})}
export class Fleet{
 constructor(v){this.v=v;this.p={};const n=v.w.props.filter(p=>p.t==='car').length;this.cap=n;this.mat=made(paint(v),2,{s:.7,a:v.hood?.22:.6,b:v.hood?.2:.6});this.fine=0}
 /* close up they get every spoke; from above, a shape with a third of the faces */
 look(z){const f=this.v.q>1&&z<33?1:0;if(f===this.fine)return;this.fine=f;for(const t in this.p)this.p[t].m.geometry=car(this.p[t].t,f)}
 pool(t,q=''){return this.p[t+q]||=(()=>{const p=new Pool(car(t,this.fine),this.mat,Math.min(q?60:1e9,Math.ceil(this.cap*(t==='sedan'||t==='lada'?.55:.34))+6),{cast:true});this.v.s.add(p.m);p.t=t;return p})()}
 /* the same car stands in the same place every time */
 add(x,z,a,r){const v=this.v,H=v.hood;const Q='|'+(x/80|0)+','+(z/80|0);let t=pickW(H?CITY:LAND,r),p=this.pool(t,Q);for(const [q] of H?CITY:LAND)if(p.n>=p.max)p=this.pool(t=q,Q);const s=H?1.04:1.08,k=p.add(x,-.005,z,a,s,s,s);for(let i=0;i<3;i++)r();const c=new T.Color(t==='taxi'?0xe2a010:pickW(H?HUES:OLDS,r));p.m.setColorAt(k,c);p.m.instanceColor.needsUpdate=true;p.m.computeBoundingSphere();p.m.boundingSphere.radius+=3;p.m.frustumCulled=true;return[p,k,x,z,a,s]}
 /* burnt out: sunk on its rims, crooked */
 burn(e){const [p,k,x,z,a,s]=e;p.put(k,x,-.10,z,a+(Math.random()-.5)*.14,s,s*.95,s,(Math.random()-.5)*.03,(Math.random()-.5)*.06);p.m.setColorAt(k,new T.Color(0,0,0));p.m.instanceColor.needsUpdate=true}}
/* a car that drives: wheels that turn, lamps that throw light, a bar on the roof for the police */
export function rider(v,type,col,o={}){const G=new T.Group(),s=spec(type),burnt=col===0x0b0b0c,B=new T.Mesh(car(type,v.q>1?1:0,false),(()=>{const m=paint(v,{lights:1});m.color=new T.Color(burnt?0:col);return m})()),W=[];B.castShadow=true;G.add(B);
 for(const z of s.wb)for(const e of [1,-1]){const g=new T.Group(),w=new T.Mesh(wheelOf(type,v.q>1?1:0),B.material);w.castShadow=true;w.scale.x=e;g.add(w);g.position.set((s.W/2-.125)*e,s.R,z);g.userData={w,front:z>0};G.add(g);W.push(g)}
 G.userData={U:new T.Group(),br:new T.Object3D(),z:0,wh:W,R:s.R};
 const em=(c,k)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(v.post?k:1),toneMapped:!!v.post,fog:false}),mk=(g,m,p,sh)=>{const e=new T.Mesh(g,m);e.position.set(...p);e.castShadow=!!sh;G.add(e);return e};
 if(type==='cop'&&!burnt){mk(new T.BoxGeometry(1.12,.05,.30),new T.MeshStandardMaterial({color:0x101215,roughness:.5}),[0,s.roof+.03,-.24],1);const L=new T.BoxGeometry(.50,.11,.24);G.userData.bl=[mk(L,em(0xff1020,1),[-.30,s.roof+.115,-.24]),mk(L,em(0x1040ff,1),[.30,s.roof+.115,-.24])]}
 if(!burnt&&v.lk>.2&&v.q>0){const t=v.beamT||=(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'rgba(255,240,205,.95)');g.addColorStop(1,'rgba(255,240,205,0)');for(let i=0;i<9;i++){x.globalAlpha=.16;x.fillStyle=g;const q=i*3.4;x.beginPath();x.moveTo(29,0);x.lineTo(35,0);x.lineTo(34+q,128);x.lineTo(30-q,128);x.fill()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();for(const e of [-1,1]){const p=mk(v.beamG||=new T.PlaneGeometry(4.8,10.5).rotateX(-PI/2),v.beamM||=new T.MeshBasicMaterial({map:t,transparent:true,opacity:.34,blending:T.AdditiveBlending,depthWrite:false,fog:false}),[e*.66,.06,s.L/2+5.1]);p.rotation.y=PI}}
 G.scale.setScalar(1.04);v.s.add(G);return G}
export function roll(U,d,turn=0){if(!U.wh)return;for(const g of U.wh){g.userData.w.rotation.x+=d/U.R;if(g.userData.front)g.rotation.y+=(Math.max(-.5,Math.min(.5,turn))-g.rotation.y)*.2}}
