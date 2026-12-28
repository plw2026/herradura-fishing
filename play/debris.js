// ?warVisuals=1, WAR only: when a house comes down, pieces of what it was built from fly out of it: brick lumps, concrete slabs with steel, planks and roof sheets.
// They tumble, bounce, roll to a stop beside the heap and sink into it a few seconds later. Looks only: nothing here touches the battle.
import {T} from './kit.js?v=p89';
import {chunk} from './models.js?v=p89';
import {stuff} from './ruins.js?v=p89';
const COL=[[[.5,.24,.16],[.6,.33,.23],[.48,.42,.37]],[[.58,.57,.53],[.48,.47,.44],[.66,.64,.6]],[[.44,.33,.22],[.36,.27,.18],[.55,.53,.5]]];
export class Debris{
 constructor(v){this.v=v;const m=()=>new T.MeshStandardMaterial({roughness:.93,metalness:0});const mk=(g,n)=>{const p=new T.InstancedMesh(g,m(),n);p.count=0;p.frustumCulled=false;p.castShadow=true;p.receiveShadow=true;p.setColorAt(0,new T.Color());v.s.add(p);return p};
  this.k=[mk(chunk(4),160),mk(new T.BoxGeometry(1,.22,.8),70),mk(new T.BoxGeometry(1.6,.07,.22),90)];this.l=[];this.o=new T.Object3D();this.c=new T.Color()}
 // one house: how many and of what, from its size and what its walls are made of
 burst(b){const v=this.v,R=Math.random,k=stuff(v,b.wall??2),cx=b.x+b.a/2,cz=b.z+b.b/2,n=Math.min(64,26+Math.round(b.a*b.b*b.h/25));
  for(let i=0;i<n;i++){const t=k===2?(R()<.75?2:0):k===1?(R()<.55?1:0):(R()<.12?2:0),side=R()*4|0,u=R();
   const x=side<2?b.x+u*b.a:side===2?b.x:b.x+b.a,z=side<2?(side?b.z+b.b:b.z):b.z+u*b.b,y=b.h*(.25+R()*.75);
   let dx=x-cx,dz=z-cz;const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;const sp=3.5+R()*7.5*(.5+b.h/18);
   const s=t===0?.32+R()*R()*.7:t===1?.45+R()*.7:.6+R()*.8;const cl=COL[k][R()*3|0];
   this.l.push({t,x,y,z,vx:dx*sp+(R()-.5)*2,vz:dz*sp+(R()-.5)*2,vy:2+R()*6,rx:R()*6,ry:R()*6,rz:R()*6,wx:(R()-.5)*12,wy:(R()-.5)*8,wz:(R()-.5)*12,s,age:0,rest:0,c:[cl[0]*(.85+R()*.3),cl[1]*(.85+R()*.3),cl[2]*(.85+R()*.3)]})}
  if(this.l.length>300)this.l.splice(0,this.l.length-300)}
 tick(dt){if(dt>.06){for(let n=Math.min(10,Math.ceil(dt/.05)),i=0;i<n;i++)this.tick(dt/n);return}if(!this.l.length){for(const p of this.k)p.count=0;return}const g=-15,o=this.o,v=this.v,cnt=[0,0,0];
  this.l=this.l.filter(d=>{d.age+=dt;if(d.age>14)return false;
   if(!d.rest){if(d.s>.55&&d.y>.6&&(d.e=(d.e||0)+dt)>.07){d.e=0;v.p?.('smoke',d.x,d.y,d.z,.35+d.s*.5,1.1,{g:.8,a:.42,c:v.dust,vy:.2})}d.vy+=g*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.rx+=d.wx*dt;d.ry+=d.wy*dt;d.rz+=d.wz*dt;const fl=d.s*(d.t===2?.04:d.t===1?.12:.3);
    if(d.y<fl){d.y=fl;if(d.vy<-2.2){d.vy*=-.3;d.vx*=.55;d.vz*=.55;d.wx*=.5;d.wz*=.5;if(d.vy>1.2&&Math.random()<.5)v.p?.('smoke',d.x,.3,d.z,.5+d.s,1.4,{g:1.1,a:.45,c:v.dust,vy:.4})}else{d.vy=0;d.vx*=.86;d.vz*=.86;d.wx*=.8;d.wy*=.8;d.wz*=.8;if(Math.hypot(d.vx,d.vz)<.25){d.rest=1;
     // lie flat on the ground the way it fell
     d.rx=d.t?(Math.round(d.rx/Math.PI)*Math.PI):d.rx;d.rz=d.t?(Math.round(d.rz/Math.PI)*Math.PI):d.rz}}}}
   const sink=d.age>10?(d.age-10)/4:0,i=cnt[d.t]++,P=this.k[d.t];if(i>=P.instanceMatrix.count)return true;
   o.position.set(d.x,d.y-sink*d.s*.9,d.z);o.rotation.set(d.rx,d.ry,d.rz);o.scale.setScalar(d.s*(1-sink*.35));o.updateMatrix();P.setMatrixAt(i,o.matrix);P.setColorAt(i,this.c.setRGB(d.c[0],d.c[1],d.c[2]));return true});
  for(let t=0;t<3;t++){const P=this.k[t];P.count=cnt[t];P.instanceMatrix.needsUpdate=true;if(P.instanceColor)P.instanceColor.needsUpdate=true}}
 dispose(){for(const p of this.k){p.geometry.dispose();p.material.dispose();p.dispose?.()}}}
