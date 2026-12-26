// Where every round ends up: holes and dust on walls, dirt kicked off the ground, blood on what stands behind a man, brass on the floor, and the flash at the muzzle.
import * as T from '../vendor/three.module.js';
import {Pool} from './kit.js?v=p37';
const PI=Math.PI,R=Math.random;
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
export class Impacts{
 constructor(v){this.v=v;this.q=v.q;this.w=v.w;const s=v.s;this.holes=[];this.sp=[];this.br=[];
  const hole=cv(64,64,(x,w)=>{x.translate(32,32);for(let i=0;i<9;i++){const a=i*.7+R()*.4,r=10+R()*13;x.fillStyle=`rgba(${198+R()*30|0},${186+R()*26|0},${168+R()*24|0},.75)`;x.beginPath();x.moveTo(0,0);x.lineTo(Math.cos(a)*r,Math.sin(a)*r);x.lineTo(Math.cos(a+.75)*r*(.6+R()*.4),Math.sin(a+.75)*r*(.6+R()*.4));x.fill()}const g=x.createRadialGradient(0,0,2,0,0,13);g.addColorStop(0,'rgba(8,6,5,1)');g.addColorStop(.5,'rgba(18,14,12,.95)');g.addColorStop(1,'rgba(40,32,28,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,13,0,7);x.fill()});
  const pg=new T.PlaneGeometry(1,1),m=(map,o={})=>new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.9,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-12,side:T.DoubleSide,...o});
  this.hp=new Pool(pg,m(hole),this.q?420:200);this.hp.m.renderOrder=2;s.add(this.hp.m);
  const spl=cv(128,128,(x)=>{x.translate(64,46);for(let i=0;i<90;i++){const a=R()*6.3,r=i<22?R()*13:12+R()*R()*44,z=i<22?5+R()*8:.7+R()*R()*4.2;x.fillStyle=i<22?'rgba(78,5,4,.86)':'rgba(92,8,6,.9)';x.beginPath();x.ellipse(Math.cos(a)*r,Math.sin(a)*r,z*(i<22?1:1.7),z*.8,a,0,7);x.fill()}for(let i=0;i<7;i++){const q=-16+R()*32,l=14+R()*52;x.fillStyle='rgba(80,5,4,.82)';x.fillRect(q,0,1.4+R()*1.6,l);x.beginPath();x.arc(q+1,l,2.1,0,7);x.fill()}});
  this.bp=new Pool(pg,m(spl,{roughness:.38}),90);this.bp.m.renderOrder=2;s.add(this.bp.m);
  // brass
  this.cg=new Pool(new T.CylinderGeometry(.5,.5,1,7).rotateX(PI/2),new T.MeshStandardMaterial({color:0xd9a441,metalness:.75,roughness:.32,emissive:0x5a3d10,emissiveIntensity:.35}),this.q?320:140);s.add(this.cg.m);this.cn=0;
  // the flash: hot spikes that never look the same twice
  const star=cv(128,128,(x)=>{x.translate(64,64);const g=x.createRadialGradient(0,0,0,0,0,62);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.16,'rgba(255,236,176,.95)');g.addColorStop(.42,'rgba(255,164,60,.42)');g.addColorStop(1,'rgba(255,90,10,0)');x.fillStyle=g;for(let i=0;i<6;i++){x.save();x.rotate(i*PI/3+(R()-.5)*.35);const l=34+R()*28,w=5+R()*4;x.beginPath();x.moveTo(-w,0);x.quadraticCurveTo(-w*.2,-l*.55,0,-l);x.quadraticCurveTo(w*.2,-l*.55,w,0);x.fill();x.restore()}x.beginPath();x.arc(0,0,19,0,7);x.fill()});
  const hot=v.post?new T.Color(5.2,3.5,1.7):new T.Color(0xffe0a8);this.fl=Array.from({length:this.q?26:14},()=>{const o=new T.Sprite(new T.SpriteMaterial({map:star,blending:T.AdditiveBlending,depthWrite:false,transparent:true,color:hot}));o.visible=false;o.t=0;o.renderOrder=8;s.add(o);return o});this.k=0;this.ck=0}
 flash(x,y,z,s){const o=this.fl[this.k++%this.fl.length];o.visible=true;o.t=.05;o.position.set(x,y,z);o.scale.setScalar(s*(.8+R()*.5));o.material.rotation=R()*6.3;o.material.opacity=1}
 /* the first wall on the way; the shooter's own house does not count */
 wall(x,y,z,dx,dy,dz,far){let best=null,bt=far;for(const b of this.w.blds){if(b.down||x>b.x-.3&&x<b.x+b.a+.3&&z>b.z-.3&&z<b.z+b.b+.3)continue;let t0=0,t1=bt,ax=0;for(const [o,d,l,h,k] of [[x,dx,b.x,b.x+b.a,1],[z,dz,b.z,b.z+b.b,2]]){if(Math.abs(d)<1e-5){if(o<l||o>h){t1=-1;break}continue}let a=(l-o)/d,c=(h-o)/d;if(a>c)[a,c]=[c,a];if(a>t0){t0=a;ax=k}t1=Math.min(t1,c)}
   if(t1<=t0||!ax)continue;const Y=y+dy*t0;if(Y<.05||Y>b.h-.1)continue;bt=t0;best={t:t0,x:x+dx*t0,y:Y,z:z+dz*t0,nx:ax===1?-Math.sign(dx):0,nz:ax===2?-Math.sign(dz):0,b}}return best}
 /* follow one round from the muzzle past its target to where it stops */
 trace(x,y,z,X,Y,Z,body){const L=Math.hypot(X-x,Y-y,Z-z)||1,dx=(X-x)/L,dy=(Y-y)/L,dz=(Z-z)/L,far=body?L:L+26,h=this.wall(x,y,z,dx,dy,dz,far);if(h)return{X:h.x,Y:h.y,Z:h.z,h};if(body)return{X,Y,Z,body:1};if(dy<-.004){const t=Math.min(far,(y-.04)/-dy);return{X:x+dx*t,Y:.05,Z:z+dz*t,g:1}}return{X:x+dx*far,Y:y+dy*far,Z:z+dz*far,air:1}}
 /* it arrives */
 land(r){const v=this.v;if(r.air||r.body)return;const {X,Y,Z}=r;if(r.h){const {nx,nz,b}=r.h;if(v.zoom<120){const i=this.hp.add(X+nx*.05,Y,Z+nz*.05,Math.atan2(nx,nz),.17+R()*.12,.17+R()*.12,1,0,R()*6);this.holes[i]=b}
   const c=b.kind==='barn'||b.kind==='bung'?[.62,.5,.36]:[.86,.80,.72];v.p('smoke',X+nx*.12,Y,Z+nz*.12,.16,.55,{g:.75,vx:nx*1.5,vz:nz*1.5,vy:.25,a:.62,c,f0:4});if(v.zoom<70){for(let i=0;i<2;i++)this.bit(X,Y,Z,nx*(1+R()*2)+(R()-.5)*1.6,R()*1.6,nz*(1+R()*2)+(R()-.5)*1.6);if(R()<.18)v.spark(X+nx*.1,Y,Z+nz*.1,4,3)}}
  else{v.p('smoke',X,.12,Z,.2,.7,{g:.8,vy:1.1+R()*.5,a:.6,c:v.dust,f0:3});if(v.zoom<60){v.p('dirt',X,-.02,Z,.55+R()*.4,.42,{c:v.w.desert?[1.4,1.1,.76]:[.7,.58,.45]});if(R()<.5)this.bit(X,.1,Z,(R()-.5)*2,1.6+R()*2,(R()-.5)*2)}}}
 bit(x,y,z,vx,vy,vz){if(this.v.dl.length<235)this.v.dl.push({x,y,z,vx,vy,vz,s:.018+R()*.035,t:3.4,r:R()*6})}
 /* a man is hit: what leaves him lands on the wall behind him */
 behind(e){const a=e.a||0,h=this.wall(e.x,(e.y||0)+1.1,e.z,Math.sin(a),-.05,Math.cos(a),4.2);if(!h)return;const s=.7+R()*.8;this.sb||=[];const i=this.bp.add(h.x+h.nx*.045,h.y+.1,h.z+h.nz*.045,Math.atan2(h.nx,h.nz),s,s,1);this.sb[i]=h.b}
 brass(x,y,z,f,w){if(this.v.zoom>46||w==='gl')return;const big=w==='sn'||w==='sg'?1.5:w==='p'||w==='cp'||w==='mo'?.72:1;if(this.br.length>=this.cg.max)this.br.shift();const s=2+R()*1.3;this.br.push({x:x-Math.sin(f)*.55-Math.cos(f)*.16,y:y+.02,z:z-Math.cos(f)*.55+Math.sin(f)*.16,vx:-Math.cos(f)*s-Math.sin(f)*.6*R(),vy:1.4+R()*1.3,vz:Math.sin(f)*s-Math.cos(f)*.6*R(),r:R()*6,q:R()*6,b:big,t:0,red:w==='sg'})}
 tick(dt,real){for(const o of this.fl)if(o.visible){o.t-=real;if(o.t<=0)o.visible=false;else o.material.opacity=.4+o.t*12}
  let n=0;this.br=this.br.filter(c=>{c.t+=dt;if(c.t>42)return false;if(!c.st){c.vy-=9.8*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt;c.r+=dt*18;c.q+=dt*13;const g=c.g??(c.g=this.v.gy?.(c.x,c.z)??0);if(c.y<g+.035){c.y=g+.035;if(c.vy<-1){if(!c.s){c.s=1;this.v.onBrass?.(c.x,c.z)}c.vy*=-.34;c.vx*=.45;c.vz*=.45}else{c.st=1;c.q=0}}}this.cg.put(n++,c.x,c.y,c.z,c.r,.030*c.b,.030*c.b,.095*c.b,c.q);return true});this.cg.m.count=n;
  if((this.ck-=real)<0){this.ck=1;this.holes.forEach((b,i)=>{if(b?.down){this.hp.hide(i);this.holes[i]=null}});this.sb?.forEach((b,i)=>{if(b?.down){this.bp.hide(i);this.sb[i]=null}})}}}
