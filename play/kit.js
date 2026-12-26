// Small tools shared by everything that draws.
import * as T from '../vendor/three.module.js';
export {T};
/* clouds drift over the land: every lit thing loses some sun where one passes. One shared object, so moving it moves the shade on everything */
export const CLOUD={x:0,y:0,z:0};
if(!T.ShaderChunk.lights_pars_begin.includes('cloudAt')){T.ShaderLib.physical.uniforms.cloud=T.ShaderLib.standard.uniforms.cloud={value:CLOUD};
 T.ShaderChunk.lights_pars_begin+='\n#ifdef STANDARD\nuniform vec3 cloud;float cloudAt(vec2 p){p=p*.034+cloud.xy;vec2 q=p+vec2(sin(p.y*1.7),cos(p.x*1.3))*.8;float v=sin(q.x)*sin(q.y*1.1+1.)+.5*sin(q.x*2.3+q.y*1.1)*sin(q.y*2.7-.6*q.x)+.22*sin(q.x*5.1+2.*q.y)*sin(q.y*6.3-q.x)+.09*sin(q.x*13.+q.y*4.)*sin(q.y*11.-q.x*5.);return 1.-cloud.z*smoothstep(.30,.72,v);}\n#endif\n';
 T.ShaderChunk.lights_fragment_begin=T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );\n\t\t#ifdef STANDARD\n\t\tif(cloud.z>0.)directLight.color*=cloudAt((cameraPosition-vViewPosition*mat3(viewMatrix)).xz);\n\t\t#endif')}
// noise comes from a small picture made once, much cheaper for a phone than working it out for every dot
export const NZ=(()=>{const n=256,d=new Uint8Array(n*n*4);let s=9;for(let i=0;i<n*n;i++){s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0;const v=((s^s>>>14)>>>0)%256;d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255}const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t})();
export const NOISE=`uniform sampler2D nz;float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(nz,(i+f+.5)/256.).r;}`;
/* a tangent frame worked out on the spot, for surfaces whose texture has no seams to follow */
export const FRAME=`mat3 tfr(vec3 p,vec3 n,vec2 uv){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(uv),d=dFdy(uv);vec3 e=cross(b,n),f=cross(n,a);vec3 t=e*c.x+f*d.x,u=e*c.y+f*d.y;float k=max(dot(t,t),dot(u,u));k=k==0.?0.:inversesqrt(k);return mat3(t*k,u*k,n);}`;
/* whatever stands between the camera and the place it looks at opens up, so nobody fights hidden by a roof */
export const HOLE=`uniform vec4 foc;float bay(vec2 p){vec2 a=mod(floor(p),4.);vec2 b=mod(a,2.),c=floor(a*.5);return (b.x+b.y*2.-b.x*b.y*4.+4.*b.x*b.y*.0+(c.x+c.y*2.)*.25+.5)/4.;}void hole(vec3 P){if(foc.w<=0.)return;vec3 d=foc.xyz-cameraPosition;float L=length(d);d/=L;vec3 q=P-cameraPosition;float t=dot(q,d);if(t>L-1.2||P.y<1.1)return;float r=length(q-d*t);float k=smoothstep(foc.w,foc.w*.62,r)*smoothstep(1.2,4.,L-t);if(k>.985||k>fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584)))))discard;}`;
/* the close-up surface sheet, filled in by near.js */
export const SHEET={t:null};
export const patch=(mat,key,fn)=>{mat.onBeforeCompile=s=>{s.uniforms.nz={value:NZ};s.uniforms.det={value:SHEET.t};fn(s);mat.userData.s=s};mat.customProgramCacheKey=()=>key;return mat};
export const rep=(s,a,b)=>{if(!s.includes(a))console.warn('shader',a);return s.replace(a,b)};
/* ?warVisuals=1: the new WAR look, kept apart until the owner says yes */
export const WV=new URLSearchParams(location.search).get('warVisuals')==='1';
/* the older Duet rubble, kept for comparison only: &rubble=duet. The rubble everybody sees is ruins.js */
export const WRB=WV&&new URLSearchParams(location.search).get('rubble')==='duet';
export class Pool{ // instanced mesh with simple add
 constructor(geo,mat,n,o={}){this.m=new T.InstancedMesh(geo,mat,n);this.n=0;this.max=n;this.m.count=0;this.m.frustumCulled=false;this.m.castShadow=!!o.cast;this.m.receiveShadow=o.recv!==false;this.o=new T.Object3D()}
 put(i,x,y,z,ry=0,sx=1,sy=sx,sz=sx,rx=0,rz=0){const o=this.o;o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'YXZ');o.scale.set(sx,sy,sz);o.updateMatrix();this.m.setMatrixAt(i,o.matrix);this.m.instanceMatrix.needsUpdate=true}
 add(...a){let i=this.n%this.max;this.n++;this.put(i,...a);this.m.count=Math.min(this.n,this.max);return i}
 hide(i){this.put(i,0,-90,0,0,.001)}}
export const lerpT=(t,x)=>{if(x<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++)if(x<=t[i][0]){const k=(x-t[i-1][0])/(t[i][0]-t[i-1][0]);return t[i-1][1]+(t[i][1]-t[i-1][1])*(k*k*(3-2*k))}return t.at(-1)[1]};
