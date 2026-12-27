// ?warVisuals=1, WAR only: real land past the edge of the map. Hills, ridges, far mountains and woods, all in 3D,
// fading into the haze, so the world never just stops. One mesh for the land and two for the woods: cheap on phones.
import {T,patch,rep,NOISE,WV} from './kit.js?v=p79';
import {W,H,rng} from './world.js?v=p79';
import {weather} from './weather.js?v=p79';
const Q=new URLSearchParams(location.search);
// how far the haze swallows the land, in metres, by hour and season
const HAZE={day:{summer:1400,autumn:1150,winter:950,desert:1050},dusk:{summer:1150,autumn:1050,winter:850,desert:950},night:{summer:800,autumn:740,winter:700,desert:800},storm:{summer:480,autumn:450,winter:340,desert:330}};
// land colours far away: grass or snow or sand, wood floor, bare rock
const LANDC={summer:[null,0x3a4527,0x7b776c],autumn:[null,0x5a4529,0x7d766a],winter:[null,0x5b625f,0x8b8d92],desert:[null,0x8d6a45,0xa27652]};
const CROWN={summer:[0x34452a,0x415533,0x2c3a24,0x4a5b36],autumn:[0x7a5a2c,0x8e6a32,0x5e5a32,0x6d4a28],winter:[0x3c4a40,0x47524a,0x6a7470,0x323d36],desert:[0x6a6a3c,0x7a7244,0x5a5a34,0x857a4a]};
// a small value noise worked out once per point; the land is made one time, when the battle loads
function noise(seed){const p=new Uint8Array(512),r=rng(seed);for(let i=0;i<256;i++)p[i]=i;for(let i=255;i>0;i--){const j=r()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<256;i++)p[i+256]=p[i];
 const h=(x,y)=>p[p[x&255]+(y&255)]/255,s=t=>t*t*(3-2*t);
 const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=s(x-i),g=s(y-j),a=h(i,j),b=h(i+1,j),c=h(i,j+1),d=h(i+1,j+1);return a+(b-a)*f+(c-a)*g+(a-b-c+d)*f*g};
 const fbm=(x,y,o=4)=>{let v=0,a=.5,t=0;for(let k=0;k<o;k++){v+=vn(x,y)*a;t+=a;x=x*2.03+17.1;y=y*2.03-9.4;a*=.5}return v/t};
 const ridge=(x,y)=>{let v=0,a=.5,t=0;for(let k=0;k<4;k++){v+=(1-Math.abs(vn(x,y)*2-1))**2*a;t+=a;x=x*2.1+3.3;y=y*2.1+7.7;a*=.5}return v/t};return{fbm,ridge}}
const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const out=(x,z)=>{const dx=Math.max(-x,0,x-W),dz=Math.max(-z,0,z-H);return Math.hypot(dx,dz)};
const segD=(px,pz,a,b,c,d)=>{const vx=c-a,vz=d-b,L=vx*vx+vz*vz||1;let t=((px-a)*vx+(pz-b)*vz)/L;t=Math.max(0,Math.min(1,t));return Math.hypot(px-a-vx*t,pz-b-vz*t)};
const HZV=`varying float hzD;varying vec3 hzV;`,HZF=`varying float hzD;varying vec3 hzV;uniform float hzR;uniform vec3 hzS,hzSC,hzFC;uniform vec4 hzF;`;
// the far land is squeezed toward the camera, keeping its place on screen and its order, so it never needs a longer camera
const PROJ=`#include <project_vertex>
hzD=length(mvPosition.xyz);hzV=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;{float fz=projectionMatrix[3][2]/(projectionMatrix[2][2]+1.);float L0=fz*.5,L1=fz*.96,d=-mvPosition.z;if(d>L0){float e=L0+(L1-L0)*(1.-exp(-(d-L0)/(L1-L0)));mvPosition.xyz*=e/d;gl_Position=projectionMatrix*mvPosition;}}`;
const FOG=`#ifdef USE_FOG
{float h=1.-exp(-max(0.,hzD-80.)/hzR);vec2 dv=normalize(hzV.xz+1e-4);float sd=max(0.,dot(dv,hzS.xy)),fd=max(0.,dot(dv,hzF.xy));vec3 hc=fogColor+hzSC*pow(sd,5.)*hzS.z+hzFC*hzF.z*pow(fd,hzF.w)*(.35+.65*smoothstep(.6,.0,hzV.y/max(1.,hzD)));gl_FragColor.rgb=mix(gl_FragColor.rgb,hc,min(h,.93))+hzFC*hzF.z*pow(fd,hzF.w)*.12*smoothstep(150.,900.,hzD);}
#endif`;
const HU={hzS:{value:new T.Vector3()},hzSC:{value:new T.Color()},hzFC:{value:new T.Color(1,.42,.12)},hzF:{value:new T.Vector4(1,0,0,40)}};
function hazy(m,key,R,extra){return patch(m,key,s=>{s.uniforms.hzR={value:R};Object.assign(s.uniforms,HU);s.vertexShader=rep(rep(s.vertexShader,'#include <common>','#include <common>\n'+HZV),'#include <project_vertex>',PROJ);s.fragmentShader=rep(rep(s.fragmentShader,'#include <common>','#include <common>\n'+HZF),'#include <fog_fragment>',FOG);extra?.(s)})}
// average colour of a picture, so the textured foot of a hill turns into the same flat colour far away
function avg(t,fb){try{const c=document.createElement('canvas');c.width=c.height=8;const x=c.getContext('2d');x.drawImage(t.image,0,0,8,8);const d=x.getImageData(0,0,8,8).data;let r=0,g=0,b=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2]}const n=d.length/4;return new T.Color().setRGB(r/n/255,g/n/255,b/n/255,T.SRGBColorSpace)}catch{return new T.Color(fb)}}
// a crown on a stem, or a fir, one metre tall; colour darker at the foot, for the shade inside a wood
function treeGeo(fir){const parts=[];const add=(g,y)=>{g.translate(0,y,0);parts.push(g.index?g.toNonIndexed():g)};add(new T.CylinderGeometry(.035,.05,.4,5,1,true),.2);
 if(fir){add(new T.ConeGeometry(.34,.62,7),.52);add(new T.ConeGeometry(.25,.46,7),.78)}else for(const [r0,ox,oy,oz] of [[.34,0,.62,0],[.26,.17,.5,.08],[.25,-.14,.55,-.1],[.22,.02,.78,.05]]){const g=new T.IcosahedronGeometry(r0,1),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),k=.88+.2*Math.sin(x*23+z*17+ox*9)*Math.cos(y*19+x*7);P.setXYZ(i,x*k+ox,y*k*.9,z*k+oz)}g.computeVertexNormals();add(g,oy)}
 let n=0;for(const g of parts)n+=g.attributes.position.count;const p=new Float32Array(n*3),nm=new Float32Array(n*3),c=new Float32Array(n*3);let o=0;
 for(let j=0;j<parts.length;j++){const g=parts[j],P=g.attributes.position,N=g.attributes.normal;for(let i=0;i<P.count;i++,o++){p.set([P.getX(i),P.getY(i),P.getZ(i)],o*3);nm.set([N.getX(i),N.getY(i),N.getZ(i)],o*3);const y=P.getY(i),k=j===0?.42:.5+.6*Math.min(1,Math.max(0,(y-.25)/.75));c.set(j===0?[.42,.34,.27]:[k,k,k],o*3)}}
 const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(p,3));G.setAttribute('normal',new T.BufferAttribute(nm,3));G.setAttribute('color',new T.BufferAttribute(c,3));return G}
export function horizon(v){if(!WV||v.hood)return null;if(Q.get('horizon')==='0')return{place:()=>tcam(v)};const w=v.w,bio=v.bio,D=w.desert,SN=v.snow,A=v.A,q=v.q,LT=v.light,cx=W/2,cz=H/2;
 const N=noise(w.cfg.seed*7+3),R=(HAZE[LT]||HAZE.day)[bio]||700;
 // where the river leaves the map it keeps going, down a valley
 const riv=[];if(v.rext?.length>3){const E=v.rext;for(const [i,j] of [[0,3],[E.length-1,E.length-4]]){const [a,b]=E[i],[c,d]=E[j],L=Math.hypot(a-c,b-d)||1;riv.push([a,b,a+(a-c)/L*2600,b+(b-d)/L*2600])}}
 const rv=(x,z)=>{let d=1e9;for(const s of riv)d=Math.min(d,segD(x,z,...s));return d};
 const ht=(x,z)=>{const d=out(x,z);if(d<=0)return -2;const f=N.fbm(x/190,z/190),r=N.ridge(x/460+3,z/460-2),g=N.fbm(x/55+9,z/55+4,3);
  let h=D?(8+34*f*f+6*g)*Math.pow(sm(30,280,d),.6)+sm(380,1000,d)*(40+170*Math.pow(r,1.6))*(.5+.5*f)   // dunes, then mesas and bare ranges
   :(7+44*f+8*g)*Math.pow(sm(30,280,d),.6)+sm(300,900,d)*(50+240*r*r)*(.45+.7*f)+sm(900,1600,d)*190*r;     // rolling fields, wooded ridges, far mountains
  h=-1.6+(h+1.6)*sm(34+40*N.fbm(x/60+2,z/60-3,2),112,d);if(d>106)h=Math.max(h,.25);if(riv.length){const k=sm(9,48,rv(x,z));h=-1.2+(h+1.2)*k}return h};
 // the ring of land: rays from the middle of the map, rings further and further apart
 const NP=q>1?320:q>0?240:150,NR=q>1?46:q>0?38:26,FAR=2200,pos=[],col=[],uv=[],idx=[],hw=[],sc=SN||D?14:7.5;
 const base0=avg(SN?A.snow:D?A.sand:A.grass,SN?0xe6eaf0:D?0xc8a36e:0x6b7444),base=base0.clone(),LC=LANDC[bio]||LANDC.summer,wood=new T.Color(LC[1]),rock=new T.Color(LC[2]),snowC=new T.Color(0xe4e8ee),tmp=new T.Color();
 const woodK=(x,z,d)=>D?0:sm(.5,.68,N.fbm(x/150-5,z/150+8,3))*sm(30,90,d)*(riv.length?sm(16,40,rv(x,z)):1);
 for(let j=0;j<=NR;j++){const dd=4+FAR*Math.pow(j/NR,1.9);for(let i=0;i<NP;i++){const a=i/NP*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a),t=Math.min((W/2)/Math.abs(ca||1e-6),(H/2)/Math.abs(sa||1e-6));const x=cx+ca*(t+dd),z=cz+sa*(t+dd),h=ht(x,z),d=out(x,z);
  const sl=Math.min(1,Math.abs(ht(x+6,z)-h)/6+Math.abs(ht(x,z+6)-h)/6);tmp.copy(base).lerp(wood,woodK(x,z,d)*.85).lerp(rock,sm(.35,.9,sl)*(D?.8:.6));if(!D&&!SN&&bio!=='autumn'&&h>170)tmp.lerp(snowC,sm(170,240,h)*.7);if(riv.length&&!SN){const k=1-sm(4,20,rv(x,z));tmp.lerp(new T.Color(0x2c3430),k*.6)}
  pos.push(x,h,z);col.push(tmp.r,tmp.g,tmp.b);hw.push(woodK(x,z,d),sm(.3,.8,sl));uv.push(x/sc,z/sc);if(j)idx.push((j-1)*NP+i,(j-1)*NP+(i+1)%NP,j*NP+i,(j-1)*NP+(i+1)%NP,j*NP+(i+1)%NP,j*NP+i)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('hw',new T.Float32BufferAttribute(hw,2));g.setIndex(idx);g.computeVertexNormals();
 const FT={summer:'vec3(.8,1.08,.64),vec3(1.28,1.12,.66),vec3(.8,.66,.52),vec3(.98,1.1,.76)',autumn:'vec3(1.25,1.02,.62),vec3(.84,.66,.48),vec3(1.35,1.12,.7),vec3(.98,.95,.7)',winter:'vec3(1.),vec3(.96,.97,1.),vec3(1.02),vec3(.92,.94,.98)',desert:'vec3(1.),vec3(1.06,1.,.92),vec3(.94,.9,.86),vec3(1.03)'}[bio]||'vec3(.92,1.02,.78),vec3(1.22,1.08,.72),vec3(.78,.66,.52),vec3(1.1,1.12,.86)';
 const land=hazy(new T.MeshStandardMaterial({map:SN?A.snow:D?A.sand:A.grass,vertexColors:true,roughness:1}),'hzLand'+bio,R,s=>{s.uniforms.bse={value:base0};s.vertexShader=rep(rep(s.vertexShader,'#include <common>','#include <common>\nattribute vec2 hw;varying vec2 hzK;varying vec3 hzW;'),'#include <begin_vertex>','#include <begin_vertex>\nhzK=hw;hzW=position;');s.fragmentShader=rep(rep(rep(s.fragmentShader,'#include <common>','#include <common>\nvarying vec2 hzK;varying vec3 hzW;uniform vec3 bse;'+NOISE),'#include <map_fragment>','{vec3 tx=texture2D(map,vMapUv).rgb;float fr=smoothstep(120.,420.,hzD);vec3 c=vColor;vec2 p=mat2(.86,.5,-.5,.86)*hzW.xz;vec2 cl=floor(p/vec2(150.,95.)+vec2(vn(p*.004)*1.6,vn(p*.004+9.)*1.6));float id=vn(cl*7.31+.5);vec2 e=abs(fract(p/vec2(150.,95.)+vec2(vn(p*.004)*1.6,vn(p*.004+9.)*1.6))-.5);float hed=smoothstep(.47,.495,max(e.x*1.,e.y));'+(D?'float fk=0.;':'float fk=(1.-hzK.x)*(1.-hzK.y)*(1.-smoothstep(900.,1500.,length(hzW.xz-vec2('+cx.toFixed(1)+','+cz.toFixed(1)+'))));')+'vec3 ft[4]=vec3[4]('+FT+');vec3 tint=ft[int(min(3.,id*4.))];c*=mix(vec3(1.),tint,fk);c*=mix(1.,'+(SN?'.72':'.48')+',hed*fk*(1.-smoothstep(500.,1100.,hzD)));float br=vn(hzW.xz*.11)*.55+vn(hzW.xz*.031)*.45;c*=.84+.32*br;c=mix(c,c*.7,hzK.x*vn(hzW.xz*.07));diffuseColor.rgb=diffuse*c*mix(min(tx/max(vec3(.02),bse),vec3(1.8)),vec3(1.),fr);}'),'#include <color_fragment>','')});
 const L=new T.Mesh(g,Q.get('hdbg')==='1'?new T.MeshBasicMaterial({color:0xff0000}):Q.get('hdbg')==='2'?new T.MeshStandardMaterial({vertexColors:true}):land);L.frustumCulled=false;L.receiveShadow=false;L.castShadow=false;L.renderOrder=-2;v.s.add(L);const all=[L];
 // the river going on into the distance: dark still water down the valley
 if(riv.length&&!SN){const p=[],I=[];for(const [a,b,c,d] of riv){const L2=Math.hypot(c-a,d-b),nx=-(d-b)/L2,nz=(c-a)/L2,k=p.length/3;for(let s=0;s<=40;s++){const t=s/40,x=a+(c-a)*t,z=b+(d-b)*t,wd=5.4+t*14;p.push(x+nx*wd,-.34,z+nz*wd,x-nx*wd,-.34,z-nz*wd);if(s)I.push(k+s*2-2,k+s*2-1,k+s*2,k+s*2,k+s*2-1,k+s*2+1)}}
  const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(p,3));rg.setIndex(I);rg.computeVertexNormals();if(rg.attributes.normal)for(let i=0;i<rg.attributes.normal.count;i++)rg.attributes.normal.setXYZ(i,0,1,0);
  const wm=new T.Mesh(rg,hazy(new T.MeshStandardMaterial({color:D?0x4f5a52:0x3c4a4c,roughness:.22,metalness:.1,side:T.DoubleSide}),'hzRiver',R));wm.frustumCulled=false;wm.renderOrder=-1;v.s.add(wm);all.push(wm)}
 // woods on the hills: firs in winter and on the high ground, round crowns elsewhere; a few in the desert by the river only
 const n=Math.round((q>1?7000:q>0?4200:1600)*(D?.12:1)),r=rng(w.cfg.seed+611),cc=CROWN[bio]||CROWN.summer,tm=hazy(new T.MeshStandardMaterial({vertexColors:true,roughness:1}),'hzTree',R,s=>{s.vertexShader=rep(rep(s.vertexShader,'#include <common>','#include <common>\nvarying vec3 hzP;'),'#include <begin_vertex>','#include <begin_vertex>\nhzP=position*vec3(9.,7.,9.)+instanceMatrix[3].xyz*.37;');s.fragmentShader=rep(rep(s.fragmentShader,'#include <common>','#include <common>\nvarying vec3 hzP;'+NOISE),'#include <color_fragment>','#include <color_fragment>\n{float c=vn(hzP.xz+hzP.y*1.3)*.6+vn(hzP.zy*2.1+hzP.x)*.4;diffuseColor.rgb*=.62+.62*c;}')});
 const pools=[0,1].map(f=>{const m=new T.InstancedMesh(treeGeo(f),tm,n);m.count=0;m.frustumCulled=false;m.castShadow=m.receiveShadow=false;v.s.add(m);all.push(m);return m}),o=new T.Object3D(),c=new T.Color();
 for(let k=0,tries=0;k<n&&tries<n*14;tries++){const a=r()*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a),t=Math.min((W/2)/Math.abs(ca||1e-6),(H/2)/Math.abs(sa||1e-6)),dd=48+1300*Math.pow(r(),2.1),x=cx+ca*(t+dd),z=cz+sa*(t+dd),d=out(x,z);
  let wk=D?(riv.length?1-sm(14,40,rv(x,z)):0)*.7:woodK(x,z,d)+(r()<.035?.8:0);if(!D&&riv.length&&rv(x,z)<14)wk=0;if(r()>wk)continue;const h=ht(x,z);if(h<.15)continue;const sl=Math.abs(ht(x+5,z)-h)/5;if(sl>.9)continue;
  const fir=SN||h>90&&r()<.7||r()<(bio==='autumn'?.35:.22),pm=pools[fir?1:0],s=(fir?11:9)+r()*(fir?9:7);o.position.set(x,h-.3,z);o.rotation.set(0,r()*6.3,0);o.scale.set(s*(.85+r()*.4),s,s*(.85+r()*.4));o.updateMatrix();pm.setMatrixAt(pm.count,o.matrix);
  c.set(cc[r()*cc.length|0]).multiplyScalar(.8+r()*.4);if(SN&&r()<.5)c.lerp(new T.Color(0xdfe4ea),.35+r()*.3);pm.setColorAt(pm.count,c);pm.count++;k++}
 for(const m of pools){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 // ?hcam=x,y,z,lx,ly,lz: a fixed camera for test pictures, only with that address
  // the light by hour: a warm glow in the haze toward a low sun, a cold one toward the moon; a little more moon and less flat sky light at night
 const GL={day:[0xfff2dc,.18],dusk:[0xff9a52,.85],night:[0x5a74a8,.35],storm:[0xd8e0e8,.08]}[LT]||[0xfff2dc,.18];HU.hzSC.value.set(GL[0]);const glK=GL[1];
 if(LT==='night'){v.sun.color.lerp(new T.Color(0xb4c8f2),.5);v.sun.intensity*=1.28;for(const o of v.s.children)if(o.isHemisphereLight)o.intensity*=.84}
 if(LT==='dusk'){v.sun.intensity*=1.06;for(const o of v.s.children)if(o.isHemisphereLight)o.intensity*=.92}
 {const k={night:.5,dusk:.88,storm:.86}[LT]||1;land.color.setScalar(k);tm.color.setScalar(k)}
 const wx=weather(v),guns=LT==='night'||LT==='dusk'||LT==='storm',fr=rng(w.cfg.seed+71);let nextF=3,fl=0,fa=0,fk=0;
 const tick=()=>{const S=v.sun,dx=S.position.x-S.target.position.x,dz=S.position.z-S.target.position.z,L=Math.hypot(dx,dz)||1;HU.hzS.value.set(dx/L,dz/L,glK);
  if(guns){const t=v.time||0;if(t>nextF){fa=fr()*Math.PI*2;fl=t;fk=.6+fr()*.9;nextF=t+1.5+fr()*(LT==='night'?6:9)}const e=t-fl,p=e<0?0:Math.exp(-e*9)+(e>.22?.55*Math.exp(-(e-.22)*11):0);HU.hzF.value.set(Math.cos(fa),Math.sin(fa),p*fk*(LT==='night'?1.6:.8),30);if(Q.get('hflash'))HU.hzF.value.set(-.25,.97,1.2,30)}};
 return{all,ht,place:()=>{tick();wx?.tick();tcam(v)},
  dispose(){for(const m of all){v.s.remove(m);m.geometry.dispose()}land.dispose();tm.dispose()}}}
// ?hcam=x,y,z,lx,ly,lz: a fixed camera for test pictures, only with that address; haze set as the game sets it for that distance
const hc=Q.get('hcam')?.split(',').map(Number);
function tcam(v){if(hc?.length===6){const C=v.cam;C.position.set(hc[0],hc[1],hc[2]);C.lookAt(hc[3],hc[4],hc[5]);const Dd=C.position.distanceTo(new T.Vector3(hc[3],hc[4],hc[5])),z=Dd/1.955,k0=Math.max(0,z-52),F=v.s.fog;F.near=v.fg[0]+k0*1.5+Dd-z;F.far=v.fg[1]+k0*2.3+Dd-z;C.near=hc[1]<60?1:Math.max(1,Dd-z*1.15-34);C.far=Dd*1.6+260;C.updateProjectionMatrix();C.updateMatrixWorld()}}
