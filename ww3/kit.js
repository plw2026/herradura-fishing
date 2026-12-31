// Small tools shared by everything that draws.
import * as T from '../vendor/three.module.js';
export {T};
// noise comes from a small picture made once, much cheaper for a phone than working it out for every dot
export const NZ=(()=>{const n=256,d=new Uint8Array(n*n*4);let s=9;for(let i=0;i<n*n;i++){s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0;const v=((s^s>>>14)>>>0)%256;d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255}const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t})();
export const NOISE=`uniform sampler2D nz;float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(nz,(i+f+.5)/256.).r;}`;
/* a tangent frame worked out on the spot, for surfaces whose texture has no seams to follow */
export const FRAME=`mat3 tfr(vec3 p,vec3 n,vec2 uv){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(uv),d=dFdy(uv);vec3 e=cross(b,n),f=cross(n,a);vec3 t=e*c.x+f*d.x,u=e*c.y+f*d.y;float k=max(dot(t,t),dot(u,u));k=k==0.?0.:inversesqrt(k);return mat3(t*k,u*k,n);}`;
/* whatever stands between the camera and the place it looks at opens up, so nobody fights hidden by a roof */
export const HOLE=`uniform vec4 foc;float bay(vec2 p){vec2 a=mod(floor(p),4.);vec2 b=mod(a,2.),c=floor(a*.5);return (b.x+b.y*2.-b.x*b.y*4.+4.*b.x*b.y*.0+(c.x+c.y*2.)*.25+.5)/4.;}void hole(vec3 P){if(foc.w<=0.)return;vec3 d=foc.xyz-cameraPosition;float L=length(d);d/=L;vec3 q=P-cameraPosition;float t=dot(q,d);if(t>L-1.2||P.y<1.1)return;float r=length(q-d*t);float k=smoothstep(foc.w,foc.w*.62,r)*smoothstep(1.2,4.,L-t);if(k>.985||k>fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584)))))discard;}`;
export const patch=(mat,key,fn)=>{mat.onBeforeCompile=s=>{s.uniforms.nz={value:NZ};fn(s);mat.userData.s=s};mat.customProgramCacheKey=()=>key;return mat};
export const rep=(s,a,b)=>{if(!s.includes(a))console.warn('shader',a);return s.replace(a,b)};
/* Copies of one shape. With cull set, only those the camera can see (or whose shadow falls into view) go to the graphics chip;
   far={geo,d,mat} draws a lighter shape beyond d metres. */
export class Pool{
 constructor(geo,mat,n,o={}){this.m=new T.InstancedMesh(geo,mat,n);this.n=0;this.max=n;this.m.count=0;this.m.frustumCulled=false;this.m.castShadow=!!o.cast;this.m.receiveShadow=o.recv!==false;this.o=new T.Object3D();
  if(o.cull&&Pool.reg){const p=this;this.cr=o.cull;this.M=new Float32Array(n*16);this.C=null;this.ex=[];this.dirty=true;this.top=0;this.m.setMatrixAt=(i,x)=>{x.toArray(p.M,i*16);if(i>=p.top)p.top=i+1;p.dirty=true};this.m.getMatrixAt=(i,x)=>x.fromArray(p.M,i*16);
   this.m.setColorAt=(i,c)=>{if(!p.C){p.C=new Float32Array(n*3).fill(1);p.m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);if(p.f)p.f.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3)}c.toArray(p.C,i*3);p.dirty=true};
   if(o.far){const f=this.f=new T.InstancedMesh(o.far.geo,o.far.mat||mat,n);f.count=0;f.frustumCulled=false;f.castShadow=o.far.cast??this.m.castShadow;f.receiveShadow=this.m.receiveShadow;this.fd=o.far.d;this.m.add(f);f.matrixAutoUpdate=false}Pool.reg.push(this)}}
 put(i,x,y,z,ry=0,sx=1,sy=sx,sz=sx,rx=0,rz=0){const o=this.o;o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'YXZ');o.scale.set(sx,sy,sz);o.updateMatrix();this.m.setMatrixAt(i,o.matrix);this.m.instanceMatrix.needsUpdate=true}
 add(...a){let i=this.n%this.max;this.n++;this.put(i,...a);if(!this.M)this.m.count=Math.min(this.n,this.max);return i}
 hide(i){this.put(i,0,-90,0,0,.001)}
 /* P: planes of the view as 4 numbers each, c: camera */
 pick(P,c){const M=this.M,E=this.m.instanceMatrix,A=E.array,F=this.f,B=F?.instanceMatrix.array,C=this.C,D=C&&this.m.instanceColor.array,G=C&&F?.instanceColor.array,r=this.cr,X=this.ex,np=P.length,d2=F?this.fd*this.fd:0;let n=0,k=0;
  for(let i=0,e=0;i<this.top;i++,e+=16){const x=M[e+12],y=M[e+13],z=M[e+14];if(y<-50||M[e+15]===0)continue;let ok=true;for(let q=0;q<np;q+=4)if(P[q]*x+P[q+1]*(y+1)+P[q+2]*z+P[q+3]<-r){ok=false;break}if(!ok)continue;
   if(F){const a=x-c.x,b=y-c.y,g=z-c.z;if(a*a+b*b+g*g>d2){const o=k*16;for(let q=0;q<16;q++)B[o+q]=M[e+q];if(G){G[k*3]=C[i*3];G[k*3+1]=C[i*3+1];G[k*3+2]=C[i*3+2]}k++;continue}}
   const o=n*16;if(o!==e||A!==M)for(let q=0;q<16;q++)A[o+q]=M[e+q];if(D){D[n*3]=C[i*3];D[n*3+1]=C[i*3+1];D[n*3+2]=C[i*3+2]}for(let q=0;q<X.length;q++){const [s,src,t]=X[q];for(let w=0;w<s;w++)t.array[n*s+w]=src[i*s+w]}n++}
  const up=(a,q)=>{a.clearUpdateRanges();a.addUpdateRange(0,q);a.needsUpdate=true};this.m.count=n;if(n){up(E,n*16);if(D)up(this.m.instanceColor,n*3);for(const [s,,t] of X)up(t,n*s)}if(F){F.count=k;if(k){up(F.instanceMatrix,k*16);if(G)up(F.instanceColor,k*3)}}this.dirty=false}
 /* a value per copy that must travel with it */
 extra(name,s,src){const t=new T.InstancedBufferAttribute(new Float32Array(this.max*s),s);this.m.geometry.setAttribute(name,t);if(this.M)this.ex.push([s,src,t]);return t}}
Pool.reg=null;
const FR=typeof T.Frustum==='function'?new T.Frustum():null,PM=new T.Matrix4(),L={x:1e9,y:0,z:0,a:0,b:0,f:0,P:null};
/* is this spot (or its shadow) in the picture? */
export const inView=(x,y,z,r)=>{const P=L.P;if(P)for(let q=0;q<P.length;q+=4)if(P[q]*x+P[q+1]*y+P[q+2]*z+P[q+3]<-r)return false;return true};
/* called once per picture: refills every pool when the camera has moved enough, or just the ones that changed */
export function sweep(reg,cam,far){const p=cam.position,e=cam.matrixWorld.elements,mv=Math.hypot(p.x-L.x,p.y-L.y,p.z-L.z)>Math.max(1.2,p.y*.05)||Math.abs(e[8]-L.a)>.02||Math.abs(e[10]-L.b)>.02||Math.abs(e[9]-L.c)>.02||Math.abs(cam.fov*cam.aspect-L.f)>.5||L.reg!==reg;
 if(mv){Object.assign(L,{x:p.x,y:p.y,z:p.z,a:e[8],b:e[10],c:e[9],f:cam.fov*cam.aspect,reg});FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));L.P=[];for(let i=0;i<4;i++){const q=FR.planes[i];L.P.push(q.normal.x,q.normal.y,q.normal.z,q.constant+Math.max(1.4,p.y*.07))}L.P.push(e[8],e[9],e[10],far-(e[8]*p.x+e[9]*p.y+e[10]*p.z))}
 for(const q of reg)if(mv||q.dirty)q.pick(L.P,p)}
export const lerpT=(t,x)=>{if(x<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++)if(x<=t[i][0]){const k=(x-t[i-1][0])/(t[i][0]-t[i-1][0]);return t[i-1][1]+(t[i][1]-t[i-1][1])*(k*k*(3-2*k))}return t.at(-1)[1]};
