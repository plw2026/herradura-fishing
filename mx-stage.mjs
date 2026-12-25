import * as T from './vendor/three.module.js';
import {buildWorld} from './kart/world.mjs?v=3';
import {rng,clamp} from './kart/track.mjs?v=1';
import {makePalms} from './arena-premium.mjs?v=6';
const loader=new T.TextureLoader(),art={};
export function preload(){
 for(const n of ['coast','jungle','clay']){
  if(art[n])continue;
  const t=loader.load('art/mx-'+n+'.webp?v=1',undefined,undefined,()=>{delete art[n]});
  t.colorSpace=T.SRGBColorSpace;t.userData.persistent=true;t.anisotropy=4;art[n]=t;
 }
}
function paint(w,h,fn){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;fn(canvas.getContext('2d'),w,h);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
function graphic(title,accent){
 return paint(1024,192,(c,w,h)=>{
  c.fillStyle='#101822';c.fillRect(0,0,w,h);c.save();c.transform(1,0,-.34,1,56,0);
  c.fillStyle=accent;
  for(let i=0;i<3;i++){c.fillRect(i*61,0,40,h);c.fillRect(803+i*61,0,40,h)}
  c.restore();c.fillStyle='#ffffff';c.font='italic 1000 118px system-ui';c.textAlign='center';
  c.fillText(title,w/2,137,w*.58);c.fillStyle=accent;c.fillRect(0,0,w,7);c.fillRect(0,h-7,w,7);
 });
}
function bermTexture(){
 return paint(1024,512,(c,w,h)=>{
  c.fillStyle='#29232a';c.fillRect(0,0,w,h);
  for(let j=0;j<h;j+=14){c.fillStyle='#5c4741';c.fillRect(0,j,w,3)}
  for(let n of [0,1,2,3,4,5]){
   const x=n*w/6;
   for(let j=-100;j<h;j+=170){
    c.beginPath();c.moveTo(x,j+94);c.lineTo(x+86,j+12);c.lineTo(x+171,j+94);
    c.lineWidth=37;c.strokeStyle=n===0||n===5?'#ff6231':'#f6e864';c.stroke();
   }
  }
 });
}
function scenery(scene,road,world,night){
 const R=rng(404+road.def.seed),stones=[],trees=[],brush=[],flags=[],poles=[],walls=[],posts=[],tires=[];
 const loc=(s,d,h=0)=>{let p=road.pos(s,d);return [p.px,p.py+h,p.pz,Math.atan2(p.tx,p.tz)]};
 const dummy=new T.Object3D();
 function add(list,geo,mat,casts=false){
  if(!list.length)return;
  const m=new T.InstancedMesh(geo,mat,list.length);
  list.forEach(([x,y,z,rot,sx=1,sy=sx,sz=sx,c],i)=>{
   dummy.position.set(x,y,z);dummy.rotation.set(0,rot,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);
   if(c!=null)m.setColorAt(i,new T.Color(c));
  });
  m.castShadow=casts;m.receiveShadow=true;scene.add(m);
 }
 for(let i=0;i<road.N;i++){
  const s=i*road.ds,q=road.at(s);
  for(let side of [-1,1]){
   const d=side*(q.w+.7);
   if(!q.bridge){
    let bend=side*q.k<-.005;
    if(i<14||i>road.N-12||bend||i%37<10){
     walls.push([...loc(s,d,.3),1,1,(1-q.k*d)*road.ds/2,night?(i%6<3?0x09edfe:0xe731b6):i%6<3?0x2c3045:0xfb501c]);
    }else if(i%4===0){
     for(let j=0;j<3;j++)tires.push([...loc(s,d,.13+.23*j),1,1,1,j===1?0xecc441:0x262634]);
    }
    if(i%19===0||i===5||i===11){
     const [x,y,z,r]=loc(s,d+side*.72);
     flags.push([x,y+3.87,z,r+Math.PI+side*.32,1,1,1]);poles.push([x,y+2.45,z,r]);
    }
    if(i%12===4){
     const [x,y,z,r]=loc(s,d+side*.82);
     posts.push([x,y+.76,z,r-side*Math.PI/2,1,1,1]);
    }
    for(let k=0;k<2;k++){
     const [x,y,z,r]=loc(s+R(),d+side*(.22+R()*2),-.055);
     stones.push([x,y,z,r+R()*6,.09+R()*.28,.06+R()*.18,.16+R()*.48,R()<.6?0x96512d:0x65361e]);
    }
    const far=side*q.k>0;
    if(i%2===0&&(!far||i%17<6||road.key==='jaguar')){
     const [x,y,z,r]=loc(s,d+side*(2.65+R()*3));
     if(road.find(x,z).d**2<Math.pow(q.w+1.2,2))continue;
     const ground=world.land(x,z),scale=.45+R()*.82;
     if(ground>-.1){
      for(let k=0;k<2;k++)brush.push([x,ground-.14,z,r+R()*.65+1.6*k,scale,scale*(.7+R()*.65),scale,R()<.5?0xb0c9bd:0xffefda]);
      if(i%8===0)trees.push([x,z,.8+R()*.83,ground-.19]);
     }
    }
   }
  }
 }
 const solid=()=>new T.MeshStandardMaterial({roughness:.91});
 add(stones,new T.DodecahedronGeometry(1,0),solid());
 add(tires,new T.CylinderGeometry(.45,.45,.224,18),solid(),true);
 add(walls,new T.BoxGeometry(.65,.71,1.95),solid(),true);
 const banner=(s,c)=>new T.MeshBasicMaterial({map:graphic(s,c),side:T.DoubleSide});
 for(const i of [0,1]){
  add(posts.filter((_,j)=>j%2===i),new T.BoxGeometry(.12,1.17,5.82).rotateY(Math.PI/2),banner(i?'DIRT RUSH':'COSTA RICA',i?'#e5ff3f':'#ff6936'),true);
  add(flags.filter((_,j)=>j%2===i),new T.PlaneGeometry(4.15,.91).rotateZ(Math.PI/2),banner(i?'RUSH MX':'RIDE!',i?'#ff6035':'#d9ff42'),true);
 }
 add(poles,new T.CylinderGeometry(.041,.064,6.45,6),solid(),true);
 const leaves=new T.MeshBasicMaterial({map:art.jungle,alphaTest:.48,side:T.DoubleSide,toneMapped:false,color:night?0x594f89:0xffffff});
 // Group alpha-tested foliage by sector so the GPU can cull the other side of the course.
 for(let i=0;i<brush.length;i+=50)add(brush.slice(i,i+50),new T.PlaneGeometry(6.5,3.31).translate(0,1.55,0),leaves,true);
 if(trees.length)makePalms(trees,scene);
}
function mountainSky(world,shade){
 const sky=world.scene.children.find(x=>x.renderOrder===-100);
 if(!sky)return;
 const texture=art.coast;
 texture.wrapS=T.MirroredRepeatWrapping;
 sky.material.dispose();
 sky.material=new T.ShaderMaterial({uniforms:{coast:{value:texture},tone:{value:shade}},side:T.BackSide,depthWrite:false,toneMapped:false,
 vertexShader:'varying vec3 ray;void main(){ray=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
 fragmentShader:`varying vec3 ray;uniform sampler2D coast;uniform vec3 tone;
 void main(){
  vec3 v=normalize(ray);float h=asin(clamp(v.y,-1.,1.));
  float x=atan(v.z,v.x)*.31830989+.27;
  float y=.215+h*1.28;
  vec3 c=texture2D(coast,vec2(x,clamp(y,.001,.998))).rgb;
  c=mix(c,vec3(.04,.24,.59),smoothstep(.93,1.17,y));
  gl_FragColor=vec4(c*tone,1.);
  #include <colorspace_fragment>
 }`});
}
export function stage(renderer,road){
 preload();const night=road.key==='noche',jungle=road.key==='jaguar';
 const clay=art.clay;clay.wrapS=clay.wrapT=T.MirroredRepeatWrapping;clay.repeat.set(2.4,2.1);clay.anisotropy=12;
 const dirt=new T.MeshStandardMaterial({map:clay,roughness:.94,bumpMap:clay,bumpScale:.052,side:T.DoubleSide,
  color:night?0x9f92c5:jungle?0xbca383:0xe1cdb5});
 const world=buildWorld(renderer,road,{mx:{dirt,ramp:bermTexture()},quality:'Medium'});
 const {scene,sun}=world;
 scene.environmentIntensity=night?.64:.29;
 scene.fog.density=night?.006:jungle?.007:.004;
 if(!night){
  mountainSky(world,jungle?new T.Vector3(.8,.93,.86):new T.Vector3(1,1,1));
  sun.intensity=3.5;sun.color.set(0xffe5bb);
  world.sunD.set(-.48,.68,.62).normalize();
  const hemi=scene.children.find(x=>x.isHemisphereLight);
  if(hemi){hemi.intensity=.98;hemi.groundColor.set(0xbc765e)}
 }
 sun.shadow.normalBias=.022;sun.shadow.bias=-.00028;
 sun.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches?1024:2048);
 const fr=sun.shadow.camera;fr.left=fr.bottom=-16;fr.right=fr.top=16;fr.updateProjectionMatrix();
 scenery(scene,road,world,night);
 world.exposure=night?1.04:.91;
 return world;
}
export function bikeShadow(scene){
 const t=paint(96,192,(c,w,h)=>{
  c.scale(w,h);const g=c.createRadialGradient(.5,.5,.01,.5,.5,.5);g.addColorStop(0,'#110611fa');g.addColorStop(.55,'#1c0c17b0');g.addColorStop(1,'#10071100');c.fillStyle=g;c.fillRect(0,0,1,1);
 });
 const m=new T.Mesh(new T.PlaneGeometry(1.46,3.12).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));
 scene.add(m);return m;
}
export function roost(scene){
 const n=170,geo=new T.IcosahedronGeometry(1,0),m=new T.InstancedMesh(geo,new T.MeshLambertMaterial({color:0x713313}),n);
 const q=new T.Object3D(),bits=Array.from({length:n},()=>({life:0}));let index=0;
 m.frustumCulled=false;scene.add(m);
 return {
  spray(v,yaw,amount){
   for(let i=0;i<amount;i++){
    const b=bits[index++%n],angle=yaw+(Math.random()-.5)*1.7;
    Object.assign(b,{x:v.x-.76*Math.sin(yaw),y:v.y+.09,z:v.z-.76*Math.cos(yaw),dx:-Math.sin(angle)*6,dz:-Math.cos(angle)*6,dy:Math.random()*4.3+1,life:.45,size:.014+Math.random()*.046});
   }
  },
  tick(dt){
   let j=0;
   for(const b of bits)if((b.life-=dt)>0){
    b.x+=b.dx*dt;b.y+=(b.dy-=dt*15)*dt;b.z+=b.dz*dt;
    q.position.set(b.x,b.y,b.z);q.rotation.set(b.life*19,b.x,b.z);q.scale.setScalar(b.size*clamp(b.life*5,0,1));q.updateMatrix();m.setMatrixAt(j++,q.matrix);
   }
   m.count=j;m.instanceMatrix.needsUpdate=true;
  }
 };
}
