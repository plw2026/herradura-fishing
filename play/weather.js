// ?warVisuals=1, WAR only: weather the land can feel. For now lightning in a storm: a bolt far out over the hills,
// the sky and the whole field lit for a blink, two or three flickers. One small line and two lights changed, so it costs nothing on a phone.
import {T,patch,rep,WV} from './kit.js?v=p80';
import {W,H,rng} from './world.js?v=p80';
const Q=new URLSearchParams(location.search);
// a far line is squeezed toward the camera like the far land, so it never needs a longer camera
const FAR=`#include <project_vertex>
{float fz=projectionMatrix[3][2]/(projectionMatrix[2][2]+1.);float L0=fz*.5,L1=fz*.96,d=-mvPosition.z;if(d>L0){float e=L0+(L1-L0)*(1.-exp(-(d-L0)/(L1-L0)));mvPosition.xyz*=e/d;gl_Position=projectionMatrix*mvPosition;}}`;
export function weather(v){if(!WV||v.hood||v.light!=='storm'||v.snow||v.w.desert)return null;
 const r=rng(v.w.cfg.seed+333),hemi=v.s.children.find(o=>o.isHemisphereLight),h0=hemi?.intensity||1,s0=v.sun.intensity,bg0=v.s.background?.isColor?v.s.background.clone():null,fg0=v.s.fog?.color.clone(),lit=new T.Color(.86,.9,1);
 // the bolt: a jagged line with forks, made new for each strike
 const N=64,pos=new Float32Array(N*2*3),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
 const m=patch(new T.LineBasicMaterial({color:new T.Color(5,5.4,6),transparent:true,depthWrite:false,fog:false}),'wxBolt',s=>{s.vertexShader=rep(s.vertexShader,'#include <project_vertex>',FAR)});
 const bolt=new T.LineSegments(g,m);bolt.frustumCulled=false;bolt.visible=false;bolt.renderOrder=-1;v.s.add(bolt);
 const make=()=>{const a=Q.get('bolt')?Math.PI/2+(r()-.5)*.3:r()*Math.PI*2,d=520+r()*700,x0=W/2+Math.cos(a)*(W/2+d),z0=H/2+Math.sin(a)*(H/2+d),top=260+r()*160;let n=0,x=x0,y=top,z=z0;
  const seg=(x1,y1,z1)=>{if(n>=N)return;pos.set([x,y,z,x1,y1,z1],n*6);n++;x=x1;y=y1;z=z1};
  const forks=[];while(y>0&&n<N-14){const st=top/22;seg(x+(r()-.5)*st*1.3,Math.max(0,y-st*(.6+r()*.8)),z+(r()-.5)*st*1.3);if(r()<.14&&y>top*.3)forks.push([x,y,z])}
  for(const [fx,fy,fz] of forks){x=fx;y=fy;z=fz;for(let k=0;k<5&&n<N;k++){const st=top/30;seg(x+(r()-.5)*st*1.6,y-st*(.5+r()*.7),z+(r()-.5)*st*1.6)}}
  pos.fill(0,n*6);g.attributes.position.needsUpdate=true;g.setDrawRange(0,n*2)};
 let next=4+r()*8,t0=-9,pulses=[],was=false;
 const tick=()=>{const t=v.time||0;if(t>next||Q.get('bolt')&&t-t0>2.5){make();t0=t;pulses=[0,.09+r()*.06,.26+r()*.18].slice(0,2+(r()<.5?1:0));next=t+6+r()*14}
  let k=0;for(const p of pulses){const e=t-t0-p;if(e>=0)k=Math.max(k,Math.exp(-e*16))}if(Q.get('bolt')&&t-t0<2.5)k=Math.max(k,.85);
  if(k>.002||was){if(hemi)hemi.intensity=h0*(1+k*2.6);v.sun.intensity=s0*(1+k*.6);if(bg0)v.s.background.copy(bg0).lerp(lit,k*.4);if(fg0)v.s.fog.color.copy(fg0).lerp(lit,k*.4);was=k>.002}
  bolt.visible=k>.15;m.opacity=Math.min(1,k*1.4)};
 return{tick}}
