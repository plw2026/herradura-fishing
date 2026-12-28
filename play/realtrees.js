// ?warVisuals=1, WAR only, High setting: real trees with branches, photo bark and photo leaves, in place of the simple shapes.
// Made from the free ez-tree generator (MIT, see ASSETS.md). Looks only: the same trees stand in the same places and still fall the same way.
import {T,NOISE,HOLE,patch,rep} from './kit.js?v=p82';
const V='?v=3';
const KIND={0:['Oak Medium','Oak Large','Ash Medium'],1:['Pine Medium','Pine Large'],2:['Aspen Medium'],3:['Bush 1','Bush 2']};
const geo=(bin,e,nrm,H)=>{const g=new T.BufferGeometry(),pos=new Int16Array(bin,e.p[0],e.p[1]),uv=new Int16Array(bin,e.uv[0],e.uv[1]),ix=new Uint16Array(bin,e.i[0],e.i[1]),P=new Float32Array(pos.length),U=new Float32Array(uv.length);
 const s=1.2/32767*H;for(let i=0;i<pos.length;i++)P[i]=pos[i]*s;const su=e.us/32767;for(let i=0;i<uv.length;i++)U[i]=uv[i]*su;g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setIndex(new T.BufferAttribute(new Uint16Array(ix),1));
 if(nrm){const n=new Int16Array(bin,e.nm[0],e.nm[1]),N=new Float32Array(n.length);for(let i=0;i<n.length;i++)N[i]=n[i]/32767;g.setAttribute('normal',new T.BufferAttribute(N,3))}else g.computeVertexNormals();g.computeBoundingSphere();return g};
function barkMat(v,tx,nx,ts){const m=new T.MeshStandardMaterial({map:tx,normalMap:nx,roughness:.95,color:0xd8d0c4});m.normalScale.set(1.2,1.2);return patch(m,'rbark'+ts,s=>{s.uniforms.foc=v.u.foc;
 s.vertexShader=rep(rep(s.vertexShader,'#include <common>','#include <common>\nvarying vec3 vHw;'),'#include <begin_vertex>','#include <begin_vertex>\nvHw=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader=rep(rep(s.fragmentShader,'#include <common>','#include <common>\nvarying vec3 vHw;'+NOISE+HOLE),'#include <map_fragment>','hole(vHw);\n#include <map_fragment>\ndiffuseColor.rgb*=mix(.55,1.,smoothstep(.0,1.2,vHw.y))*(.85+.3*vn(vHw.xz*.7));')})}
function leafMat(v,tx,au){const m=new T.MeshStandardMaterial({map:tx,alphaTest:.5,side:T.DoubleSide,roughness:.85});return patch(m,'rleaf'+au,s=>{s.uniforms.foc=v.u.foc;s.uniforms.time=v.u.time;
 s.vertexShader=rep(rep(s.vertexShader,'#include <common>','#include <common>\nuniform float time;varying vec3 vHw;'),'#include <begin_vertex>','#include <begin_vertex>\n{vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.);float k=max(0.,position.y)*.03;transformed.x+=sin(time*1.7+wp.x*.4+wp.z*.3)*k;transformed.z+=cos(time*1.3+wp.z*.4)*k*.6;}vHw=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader=rep(rep(s.fragmentShader,'#include <common>','#include <common>\nvarying vec3 vHw;'+NOISE+HOLE),'#include <map_fragment>','hole(vHw);\n#include <map_fragment>\n'+(au?'diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.4,.45,.15))*vec3(1.5,1.0,.45),.75);':'')+'diffuseColor.rgb*=.92+.2*vn(vHw.xz*.3);')})}
export async function realTrees(v){const w=v.w;if(w.desert||v.snow||!v.ti||new URLSearchParams(location.search).get('rt')==='0')return;let hd,bin;try{[hd,bin]=await Promise.all([fetch('wtrees.json'+V).then(r=>r.json()),fetch('wtrees.bin'+V).then(r=>r.arrayBuffer())])}catch(e){console.warn('real trees',e);return}if(!v.s)return;
 const L=new T.TextureLoader(),tex={},get=(f,c)=>{if(tex[f])return tex[f];const t=L.load(f+V);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(c)t.colorSpace=T.SRGBColorSpace;return tex[f]=t};const au=v.bio==='autumn',by={};for(const e of hd)by[e.n]=e;
 // the size each kind of tree has now, so the new ones are as tall
 const H={};for(const t of w.trees){const r=v.ti[t.i];if(!r||H[t.k])continue;const b=new T.Box3();r[0].m.geometry.computeBoundingBox();b.copy(r[0].m.geometry.boundingBox);if(r[2]){r[2].m.geometry.computeBoundingBox();b.union(r[2].m.geometry.boundingBox)}H[t.k]=b.max.y}
 const made={},mats={},pools=new Map();
 const variant=(k,p)=>{const l=KIND[k];if(!l)return null;let h=0;for(const c of p.m.uuid)h=(h*31+c.charCodeAt(0))>>>0;const e=by[l[h%l.length]];if(!e)return null;const key=e.n+'|'+k;if(!made[key])made[key]={b:geo(bin,e.b,1,H[k]*1.05),l:geo(bin,e.l,0,H[k]*1.05),e};return made[key]};
 for(const t of w.trees){const r=v.ti[t.i];if(!r||!KIND[t.k])continue;let P=pools.get(r[0]);if(!P){P={k:t.k,c:r[2],list:[]};pools.set(r[0],P)}P.list.push(t)}
 const drop=new Set(),near=[];for(const [p,P] of pools){const x=variant(P.k,p);if(!x)continue;const e=x.e,bk=e.bark,lf=e.leaf;
  const bm=mats['b'+bk]||=barkMat(v,get('wbark_'+bk+'_c.webp',1),get('wbark_'+bk+'_n.webp'),bk),lm=mats['l'+lf]||=leafMat(v,get('wleaf_'+lf+'.webp',1),au);
  if(e.ts){for(const k of ['map','normalMap'])bm[k]?.repeat.set(e.ts[0],e.ts[1]/3)}
  const keep={pg:p.m.geometry,pm:p.m.material,cg:P.c?.m.geometry,cm:P.c?.m.material};p.m.geometry=x.b;p.m.material=bm;p.m.castShadow=true;let c=P.c;
  if(c){c.m.geometry=x.l;c.m.material=lm;drop.add(c);if(c.m.instanceColor)for(let i=0;i<c.m.count;i++){const q=new T.Color();c.m.getColorAt(i,q);q.lerp(new T.Color(1,1,1),.55);c.m.setColorAt(i,q)}}
  else{c={m:new T.InstancedMesh(x.l,lm,p.m.count)};c.m.castShadow=true;c.m.receiveShadow=true;c.put=(i,X,Y,Z,a,s)=>{const o=new T.Object3D();o.position.set(X,Y,Z);o.scale.setScalar(s);o.updateMatrix();c.m.setMatrixAt(i,o.matrix);c.m.instanceMatrix.needsUpdate=true};v.s.add(c.m);for(const t of P.list){v.ti[t.i][2]=c}}
  let cx=0,cz=0;for(const t of P.list){cx+=t.x;cz+=t.z}cx/=P.list.length;cz/=P.list.length;near.push({p,c,cx,cz,on:1,keep,x,bm,lm,mine:!P.c});for(const t of P.list)v.setTree(t);for(const z of [p,c]){z.m.computeBoundingSphere();z.m.boundingSphere.radius+=9;z.m.frustumCulled=true}}
 if(v.tlod)v.tlod=v.tlod.filter(q=>!drop.has(q[0]));v.realTrees=1;
 // real trees only near the camera; the simple ones stand further away, so a big map stays light
 const look=()=>{if(v.dead||!v.s){clearInterval(iv);return}const f=v.f||{x:0,z:0},Rn=(v.zoom||50)>95?0:45+(v.zoom||50)*.7;for(const q of near){const on=Math.hypot(q.cx-f.x,q.cz-f.z)<Rn?1:0;if(on===q.on)continue;q.on=on;q.p.m.geometry=on?q.x.b:q.keep.pg;q.p.m.material=on?q.bm:q.keep.pm;if(q.mine)q.c.m.visible=!!on;else{q.c.m.geometry=on?q.x.l:q.keep.cg;q.c.m.material=on?q.lm:q.keep.cm}}};const iv=setInterval(look,400);look()}
