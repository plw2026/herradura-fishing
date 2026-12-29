import * as T from '../vendor/three.module.js';
import {motocross} from '../mx-model.mjs?v=2';
import {X,Z,G,H,B,clamp,names} from './match.mjs?v=3';
const V=(...args)=>new T.Vector3(...args),PI=Math.PI;
const colors=['#17c9ff','#ff5932'],paint=['#087aff','#ff3118'];
const smooth=t=>t*t*(3-2*t);
const simple=(color,params={})=>new T.MeshBasicMaterial({color,toneMapped:false,...params});
const matte=(color,params={})=>new T.MeshStandardMaterial({color,roughness:.62,...params});
function put(group,geo,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);group.add(m);return m;
}
function canvas(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=6;return tex;
}
const box=(g,m,x,y,z,w,h,d)=>put(g,new T.BoxGeometry(w,h,d),m,x,y,z);
const flat=(g,m,x,y,z,w,h)=>{const a=put(g,new T.PlaneGeometry(w,h),m,x,y,z);a.rotation.x=-PI/2;return a};
function batch(g,geo,mat,items){
 const d=new T.Object3D(),mesh=new T.InstancedMesh(geo,mat,items.length);
 items.forEach(([x,y,z,w,h,l,c,r=0],i)=>{
  d.position.set(x,y,z);d.scale.set(w,h,l);d.rotation.y=r;d.updateMatrix();mesh.setMatrixAt(i,d.matrix);
  if(c)mesh.setColorAt(i,new T.Color(c));
 });g.add(mesh);return mesh;
}
function turf(){
 return canvas(2048,1280,(c,w,h)=>{
  let seed=8745;
  const rand=()=>((seed=16807*seed%2147483647)/2147483647);
  const img=c.createImageData(w,h),data=img.data;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const u=i/w,v=j/h,k=(i+j*w)*4;
   const wear=Math.sin(i*.21+j*.22)*.015+Math.sin(i*.055+j*.019)*.019;
   const edge=Math.hypot((u-.5)*1.52,(v-.5)*1.3);
   const s=1.15-.46*edge*edge+(Math.floor(u*14)%2?.066:-.065)+(Math.floor(v*10)%2)*.025+wear+(rand()-.5)*.22;
   data[k]=15+s*12;data[k+1]=141*s;data[k+2]=81*s+6;data[k+3]=255;
  }
  c.putImageData(img,0,0);
  for(let i=0;i<84000;i++){
   c.fillStyle=rand()<.5?'#c0fc7821':'#00203929';c.fillRect(rand()*w,rand()*h,1.2,1+rand()*5)
  }
  c.scale(w/(2*X),h/(2*Z));c.translate(X,Z);
  c.lineWidth=.082;c.strokeStyle='rgba(229,255,240,.88)';
  const circle=(x,z,r,a=0,b=2*PI)=>{c.beginPath();c.arc(x,z,r,a,b);c.stroke()};
  c.strokeRect(-X+.12,-Z+.12,2*X-.24,2*Z-.24);
  c.beginPath();c.moveTo(0,-Z);c.lineTo(0,Z);c.stroke();
  circle(0,0,2.73);circle(0,0,.112);
  for(let j=0;j<2;j++){
   c.save();if(j===1)c.rotate(PI);
   let grad=c.createLinearGradient(-X,0,-X+5.2,0);
   grad.addColorStop(0,colors[j]+'a8');grad.addColorStop(1,colors[j]+'00');
   c.fillStyle=grad;c.fillRect(-X,-Z,5.2,Z*2);
   c.strokeRect(-X+.12,-5.25,4.07,10.5);c.strokeRect(-X+.12,-3.86,1.76,7.72);
   circle(-X+3.25,0,.094);circle(-X+3.25,0,2.28,-1.14,1.14);
   for(const k of [-1,1])circle(-X+.12,k*(Z-.12),.8,k===-1?0:-PI/2,k===-1?PI/2:0);
   c.fillStyle='#e6ffff4a';c.font='italic 1000 0.49px system-ui';c.textAlign='center';c.fillText('MOTO   /   SOCCER',0,-5.6);
   c.restore();
  }
 });
}
// Truncating the twenty faces of an icosahedron gives a stitched 12-pentagon / 20-hexagon shell.
function football(scene){
 const ball=new T.Group();scene.add(ball);
 put(ball,new T.SphereGeometry(B*.986,40,24),matte(0x20283d));
 const base=new T.IcosahedronGeometry(1),pos=base.attributes.position;
 const fans=new Map(),panels=[[],[]];
 function panel(vs,idx){
  const normal=vs.reduce((p,v)=>p.add(v),V()).normalize();
  const u=vs[0].clone().projectOnPlane(normal).normalize(),w=normal.clone().cross(u);
  vs.sort((a,b)=>Math.atan2(a.dot(w),a.dot(u))-Math.atan2(b.dot(w),b.dot(u)));
  const pp=vs.map(p=>p.clone().lerp(normal,.027).normalize());
  function tri(a,b,c,k){
   if(!k){for(const v of [a,b,c])panels[idx].push(...v.clone().multiplyScalar(B).toArray());return}
   const ab=a.clone().add(b).normalize(),bc=b.clone().add(c).normalize(),ca=c.clone().add(a).normalize();
   tri(a,ab,ca,k-1);tri(b,bc,ab,k-1);tri(c,ca,bc,k-1);tri(ab,bc,ca,k-1);
  }
  pp.forEach((v,i)=>tri(normal,v,pp[(i+1)%pp.length],2));
 }
 for(let i=0;i<pos.count;i+=3){
  const vs=[0,1,2].map(k=>V().fromBufferAttribute(pos,i+k)),hex=[];
  for(const a of vs){
   const id=a.toArray().join();
   if(!fans.has(id))fans.set(id,new Map());
   for(const b of vs)if(a!==b){const p=a.clone().lerp(b,1/3).normalize();hex.push(p);fans.get(id).set(b.toArray().join(),p)}
  }
  panel(hex,0);
 }
 for(const fan of fans.values())panel([...fan.values()],1);
 panels.forEach((p,i)=>{
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(p.map(x=>x/B),3));
  put(ball,geo,matte(i?0x0b1425:0xfffefa,{roughness:.37,emissive:i?0x020305:0x252728}));
 });
 base.dispose();return ball;
}
function goal(scene,team){
 const s=team?1:-1,unit=new T.Group();scene.add(unit);
 unit.position.x=s*X;unit.rotation.y=team?PI:0;
 const line=simple(colors[team]),post=matte(0xf6feff,{emissive:0x606275});
 const netTex=canvas(128,128,(c,w,h)=>{c.lineWidth=5;c.strokeStyle='#e8f7ff';c.strokeRect(0,0,w,h)});
 netTex.wrapS=netTex.wrapT=T.RepeatWrapping;netTex.repeat.set(19,11);
 const net=simple(0xffffff,{map:netTex,transparent:true,opacity:.58,side:T.DoubleSide,depthWrite:false});
 const cage=new T.Group();unit.add(cage);
 for(const k of [-1,1]){
  box(unit,post,0,H/2,G*k,.18,H,.18);box(unit,line,-.11,H/2,G*k,.1,H,.21);
  box(cage,line,-1.09,H,G*k,2.18,.086,.088);
  box(cage,line,-2.18,H/2,G*k,.078,H,.08);
  put(cage,new T.PlaneGeometry(2.18,H),net,-1.09,H/2,G*k);
 }
 box(unit,post,0,H,0,.18,.18,G*2+.16);box(unit,line,.015,H+.097,0,.21,.046,G*2+.16);
 box(cage,line,-2.18,H,0,.13,.12,G*2);
 put(cage,new T.PlaneGeometry(G*2,H),net,-2.18,H/2,0).rotation.y=PI/2;
 flat(cage,net,-1.09,H,0,2.18,G*2);
 flat(cage,simple(team?0xad351e:0x0059d0),-1.1,.016,0,2.22,G*2);
 const light=new T.PointLight(colors[team],12,6);light.position.set(1,1.7,0);unit.add(light);
 return {unit,cage,light,net};
}
function led(label,color){
 return canvas(1024,96,(c,w,h)=>{
  c.fillStyle='#080e23';c.fillRect(0,0,w,h);c.fillStyle=color;
  for(let i=0;i<4;i++)for(const start of [20,780]){
   let x=start+i*54;c.beginPath();c.moveTo(x,12);c.lineTo(x+33,12);c.lineTo(x+3,h-12);c.lineTo(x-30,h-12);c.fill()
  }
  c.font='italic 1000 63px system-ui';c.fillStyle='#ffffff';c.textAlign='center';c.fillText(label,512,72,524);
  c.fillStyle=color;c.fillRect(0,0,w,5);c.fillRect(0,91,w,5);
 });
}
function terracing(side,j,len,mid,material,blocks,strips,glow){
 const long=j%2===0,far=mid+10,front=mid+2.65;
 const flags=[];
 const half=long?2:1;
 for(let k=0;k<half;k++){
  const team=long?(j===0?k:1-k):+(j===1);
  // Each row follows the taper of the stand. The team sections meet at the centre line.
  const geo=new T.BufferGeometry(),v=[],uv=[],col=[],indices=[];
  for(let i=0;i<=12;i++){
   const a=i/12,w=len+2*(2.65+7.25*a),z=-front-7.25*a,y=.33+a*5.04;
   const shade=(.65+.26*Math.sin(a*PI))*(i===0?.6:1);
   for(let s=0;s<=1;s++){
    const u=(s+k)/half;
    v.push((u-.5)*w,y,z);
    uv.push(s,a);col.push(shade*.81,shade*.88,shade);
   }
   const q=i*2;
   if(i)indices.push(q-2,q-1,q,q,q-1,q+1);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
  geo.setIndex(indices);put(side,geo,material[team]);
  const width=(len+5.3)/half,loc=(k+.5-half*.5)*width;
  blocks.push([loc,.29,-front,width,.64,.14,0x0c1d3c]);
  strips.push([loc,.62,-front+.07,width,.085,.08,colors[team]]);
  for(let q=0;q<4;q++){
   const x=loc+width*((q+.5)/4-.5);
   const lamp=new T.Sprite(new T.SpriteMaterial({map:glow,color:colors[team],transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.48}));
   lamp.scale.set(5,1.25,1);lamp.position.set(x,.59,-front+.2);side.add(lamp)
  }
  for(let n=0;n<(long?2:3);n++){
   const x=loc+width*(long?(n-.5)*.52:(n-1)*.31);
   const group=new T.Group();group.position.set(x,.66,-front-.58-Math.abs(n%2)*.34);side.add(group);
   box(group,simple(0xb8cfe2),0,1.04,0,.04,2.08,.04);
   const cloth=new T.PlaneGeometry(1.61,.96,10,2);cloth.translate(.8,1.65,0);
   const texture=canvas(128,72,c=>{
    c.fillStyle=paint[team];c.fillRect(0,0,128,72);c.fillStyle='#fff7dd';
    c.beginPath();c.moveTo(0,41);c.lineTo(128,2);c.lineTo(128,25);c.lineTo(0,64);c.fill();
    c.fillStyle=colors[team];c.fillRect(0,66,128,6);
   });
   const flag=put(group,cloth,simple(0xffffff,{map:texture,side:T.DoubleSide}));
   flags.push({group,flag,phase:x+team*5});
  }
 }
 // Light strips on the upper deck and terraces along the pitch
 for(let i=0;i<12;i++)blocks.push([(i-5.5)*(len+20)/12,5.11,-far,(len+20)/12-.05,.78,.2,0x111b39]);
 for(const k of [-1,1]){
  const lamp=new T.Sprite(new T.SpriteMaterial({map:glow,color:k<0?0x32cfff:0xff5315,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.41}));
  lamp.scale.set(13,7,1);lamp.position.set(k*len*.39,4.5,-far+2);side.add(lamp);
 }
 side.userData.flags=flags;
}
function apron(){
 return canvas(2048,1360,(c,w,h)=>{
  c.fillStyle='#0e1933';c.fillRect(0,0,w,h);
  c.scale(w/38,h/26);c.translate(19,13);
  for(const team of [0,1]){
   c.save();if(team)c.rotate(PI);
   const grad=c.createRadialGradient(-12,8,1,-12,8,15);
   grad.addColorStop(0,colors[team]+'90');grad.addColorStop(1,colors[team]+'00');
   c.fillStyle=grad;c.fillRect(-19,-13,19,26);
   for(const s of [-1,1]){
    c.save();c.scale(1,s);
    c.fillStyle='#0b142e';c.fillRect(-16,8,16,2.75);
    for(let i=0;i<19;i++){
     const x=-15.7+i*.81;
     c.fillStyle=colors[team]+(i%4===2?'8a':'43');
     c.beginPath();c.moveTo(x,8.12);c.lineTo(x+.35,8.12);c.lineTo(x+.95,8.75);c.lineTo(x+.6,8.75);c.fill();
    }
    for(const y of [8.03,8.95,10.04]){
     c.fillStyle=colors[team];c.fillRect(-16,y,16,.055);
    }
    c.fillStyle='#f5f8ff99';c.textAlign='center';c.font='italic 900 .61px system-ui';
    if(s>0)c.fillText('K I K E   W O R L D      /      M O T O   S O C C E R',-8,9.7,14);
    c.restore()
   }
   c.lineWidth=.09;c.strokeStyle=colors[team];c.strokeRect(-16,-10.2,16,20.4);c.restore();
  }
 });
}


const scenery=['sunset','blue','orange'].map(key=>{
 const map=new T.TextureLoader().load('soccer/'+key+'.webp?v=1');
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
});
function stands(scene,glow){
 const bleachers=scenery.slice(1).map(map=>simple(0xffffff,{map,vertexColors:true,side:T.DoubleSide}));
 const sections=[];
 const signs=['MOTO SOCCER','PURA VIDA','KIKE WORLD'].map((s,i)=>simple(0xffffff,{map:led(s,['#32d7ff','#dfff28','#ff5a2a'][i]),side:T.DoubleSide}));

 for(let j=0;j<4;j++){
  const side=new T.Group(),long=j%2===0,len=long?26:16;
  const mid=long?Z:X;
  side.rotation.y=-j*PI/2;
  scene.add(side);
  sections.push(side);
  const d=mid+.18;
  const boards=long?[[-8.66,8.63],[0,8.63],[8.66,8.63]]:[[-5.78,4.37],[5.78,4.37]];
  boards.forEach(([x,w],i)=>{
   box(side,matte(0x091223),x,.45,-d,w,.96,.27);
   put(side,new T.PlaneGeometry(w,.79),signs[(i+j)%3],x,.46,-d+.143);
   box(side,simple(long?(x<0?colors[0]:x>0?colors[1]:0xc4ff5b):colors[j===1?1:0]),x,.954,-d,w,.045,.27);
  });
  const blocks=[],lights=[],strips=[];
  terracing(side,j,len,mid,bleachers,blocks,strips,glow);
  const far=mid+10;
  for(const y of [5.15,5.42])strips.push([0,y,-far,len+16,.096,.18,0x8ce3ff]);
  for(const s of [-1,1]){
   const x=(len*.48)*s;
   blocks.push([x,5.2,-far,.22,10.4,.24,0x1c2645],[x,10.5,-far,4.4,1.69,.23,0x2b3e67]);
   for(let i=-4;i<=4;i++)for(let k=-1;k<=1;k++)lights.push([x+i*.46,10.5+k*.474,-far+.18,.34,.34,.2,0xf7ffff]);
   const lamp=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xb4edff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.85}));
   lamp.scale.set(8.1,5.8,1);lamp.position.set(x,10.5,-far+.54);side.add(lamp);
  }
  batch(side,new T.BoxGeometry(),simple(0xffffff),blocks);
  batch(side,new T.BoxGeometry(),simple(0xffffff),lights.concat(strips));
 }
 return sections;
}
function soft(){
 return canvas(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'white');g.addColorStop(.28,'#ffffffa5');g.addColorStop(.67,'#ffffff30');g.addColorStop(1,'#ffffff00');
  c.fillStyle=g;c.fillRect(0,0,128,128);
 });
}
function shadows(scene,glow){
 return flat(scene,simple(0x031629,{map:glow,transparent:true,opacity:.9,depthWrite:false}),0,.03,0,3.2,3.2)
}
function halo(scene,glow,color){
 const s=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,color,blending:T.AdditiveBlending,toneMapped:false}));
 scene.add(s);return s;
}
function trail(scene,color,n){
 const path=[],v=new Float32Array(n*6),col=[],idx=[];
 const geo=new T.BufferGeometry();const rgb=new T.Color(color);
 for(let i=0;i<n;i++){
  let k=i*2;
  for(let a=0;a<2;a++)col.push(rgb.r,rgb.g,rgb.b,(1-i/n)**2*.76);
  if(i<n-1)idx.push(k,k+1,k+2,k+1,k+3,k+2)
 }
 geo.setAttribute('position',new T.BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,4));geo.setIndex(idx);
 const m=put(scene,geo,simple(0xffffff,{transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));m.frustumCulled=false;
 return (x,y,z,power)=>{
  if(!power){path.length=0;m.visible=false;return}
  m.visible=true;path.unshift(V(x,y,z));if(path.length>n)path.pop();
  for(let j=0;j<n;j++){
   const p=path[j]||path.at(-1),a=path[j+1]||p,b=path[j-1]||p,w=power*(1-j/n);
   const f=Math.atan2(a.x-b.x,a.z-b.z);
   for(let k=0;k<2;k++){
    const sign=k?1:-1;
    geo.attributes.position.setXYZ(2*j+k,p.x+Math.cos(f)*sign*w,p.y+.44*w*sign,p.z-Math.sin(f)*sign*w);
   }
  }
  geo.attributes.position.needsUpdate=true;
 };
}
function sparks(scene){
 const n=170,q=new T.Object3D(),mesh=new T.InstancedMesh(new T.BoxGeometry(1,.3,1.7),simple(0xffffff),n);
 mesh.frustumCulled=false;mesh.count=0;scene.add(mesh);
 let pool=[];
 return {
  burst(x,z,team,goal){
   for(let i=0;i<(goal?128:21);i++){
    const s=goal?1:.4;
    const tint=[colors[team],0xffdf4b,0xfcffff,paint[team]][i%4];
    pool.push({x,z,y:1.1,l:s*(.76+Math.random()),vx:s*(Math.random()-.5)*16,vy:s*(3+Math.random()*9),vz:s*(Math.random()-.5)*13,w:s*.145,c:new T.Color(tint)})
   }
   pool=pool.slice(-n);
  },
  tick(dt){
   let i=0;pool=pool.filter(p=>(p.l-=dt)>0&&p.y>-.06);
   for(const p of pool){
    p.x+=dt*p.vx;p.z+=dt*p.vz;p.y+=dt*(p.vy-=dt*13);
    q.position.set(p.x,p.y,p.z);q.rotation.set(p.l*11,p.x,p.z*3);q.scale.setScalar(p.w*Math.min(1,3*p.l));q.updateMatrix();
    mesh.setMatrixAt(i,q.matrix);mesh.setColorAt(i++,p.c);
   }
   mesh.count=i;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  }
 };
}
export function arena(renderer,g,reduce){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(28,1,.16,245);
 const glow=soft();
 const sky=scenery[0];
 sky.wrapS=T.MirroredRepeatWrapping;sky.repeat.x=2;
 put(scene,new T.CylinderGeometry(110,110,121,96,1,true),simple(0xffffff,{side:T.BackSide,map:sky}),0,25,0);
 scene.background=new T.Color(0x141b4d);
 scene.add(new T.HemisphereLight(0xfffbf7,0x82a0ca,1.69));
 const sun=new T.DirectionalLight(0xffebd7,2.17);sun.position.set(-11,24,-11);scene.add(sun);
 sun.castShadow=true;sun.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches?1024:2048);
 Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,far:65,near:1});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.bias=-.00035;sun.shadow.normalBias=.021;
 const edge=new T.DirectionalLight(0x70baff,1.15);edge.position.set(10,5,7);scene.add(edge);
 flat(scene,matte(0x102244),0,-.1,0,160,160);
 flat(scene,simple(0xffffff,{map:apron()}),0,-.013,0,38,26);
 const field=flat(scene,new T.MeshStandardMaterial({map:turf(),roughness:.92,emissive:0x001207}),0,0,0,X*2,Z*2);
 field.receiveShadow=true;
 const crowd=stands(scene,glow);
 const goals=[goal(scene,0),goal(scene,1)],ball=football(scene),shadow=shadows(scene,glow),heat=halo(scene,glow,0xffdd54),arc=trail(scene,0xffcf3b,13),dust=sparks(scene);
 const actors=g.riders.map(p=>{
  const i=p.team,m=motocross(names[p.id],paint[i],p.id+1),drop=shadows(scene,glow),flame=halo(scene,glow,colors[i]);
  scene.add(m.root);
  m.root.scale.setScalar(1.29);
  const ring=put(scene,new T.RingGeometry(1.17,1.28,64),simple(colors[i],{side:T.DoubleSide,transparent:true,opacity:p.i<2?1:.57}),0,.026,0);
  ring.rotation.x=-PI/2;
  const arrow=put(scene,new T.ConeGeometry(.21,.46,3).rotateX(PI/2),simple(0xffffff));
  const tag=canvas(256,64,c=>{
   c.fillStyle='#041629';c.beginPath();c.roundRect(5,4,246,56,28);c.fill();
   c.strokeStyle=colors[i];c.lineWidth=4;c.stroke();c.textAlign='center';c.fillStyle='#ffffff';c.font='900 36px system-ui';
   c.fillText(names[p.id].toUpperCase(),128,45,206);
  });
  const label=new T.Sprite(new T.SpriteMaterial({map:tag,transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));
  scene.add(label);label.scale.set(2.58,.645,1);label.renderOrder=7;
  return {m,drop,ring,arrow,label,flame,path:trail(scene,colors[i],11)};
 });
 // Aim guide: for each person, a ground arrow from the ball shows where a hit from this angle will go.
 const guideTex=canvas(64,256,c=>{
  c.fillStyle='#fff';
  for(let k=0;k<4;k++){const y=24+k*56,a=1-k*.2;c.globalAlpha=a;c.beginPath();c.moveTo(32,y);c.lineTo(58,y+34);c.lineTo(46,y+34);c.lineTo(32,y+16);c.lineTo(18,y+34);c.lineTo(6,y+34);c.closePath();c.fill()}
 });
 const guides=g.riders.map(p=>{
  if(p.auto)return null;
  const m=put(scene,new T.PlaneGeometry(1.05,4.4).rotateX(-PI/2),simple(0xdcff4c,{map:guideTex,transparent:true,depthWrite:false,opacity:0,toneMapped:false}));
  m.renderOrder=3;m.visible=false;return {m,team:p.team};
 });
 const aim=V(),pos=V(),centre=V(),behind=V();
 let prev=0;
 function render(snapshot,time,dt,state){
  const [x,y,z,rx,rz,hot]=snapshot.ball;
  const aspect=state.w/state.h,portrait=state.port;
  const replay=state.replay;
  const intro=state.phase==='kickoff'&&!reduce?smooth(clamp((state.delay-.38)/1.84,0,1)):0;
  const highlight=replay&&!reduce;
  const action=highlight||intro>.55;
  const team=state.team;
  const fov=28+intro*14+(highlight?17:0);
  camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix();
  const fy=Math.tan(fov*PI/360),elev=portrait?1.205:aspect>1.9?.85:.987;
  const depth=portrait?X+2.4:Z+.78,width=portrait?Z+.72:X+2.14;
  const reserve=clamp(state.safe/state.h,.06,.29);
  const length=Math.max(depth*Math.sin(elev)/((1-reserve)*fy),width/(aspect*fy))+depth*Math.cos(elev);
  const cut=portrait?-.04:-.018;
  behind.set(portrait?-1:0,0,portrait?0:1);
  centre.copy(behind).multiplyScalar(depth*depth*Math.cos(elev)/length);
  if(!reduce){centre.x+=x*.021;centre.z+=z*.027}
  pos.copy(behind).multiplyScalar(Math.cos(elev)*length).add(centre);pos.y=length*Math.sin(elev);
  if(highlight){
   const dir=team?-1:1;
   const d=clamp(1.2/aspect,1,1.7);
   pos.set(x-dir*(6+state.progress*2.2)*d,3.6+d,z+(5.8-state.progress)*d);
   aim.set(x+dir,1.11,z*.82);
  }else{
   aim.copy(centre);
   if(intro){
    pos.lerp(portrait?V(-5.6,2.6,6.6):V(-2.5+1.5*state.delay,2.75,Math.max(12.3,21.2/aspect)),intro);
    aim.lerp(V(0,1,0),intro);
   }
   camera.projectionMatrix.elements[9]=cut+(state.bottom-state.top)/state.h;
  }
  camera.position.copy(pos);camera.lookAt(aim);camera.updateMatrixWorld();
  crowd.forEach((group,i)=>{
   group.visible=highlight?true:portrait?i!==3:i!==2;
   if(!group.visible)return;
   for(const {group:pole,flag,phase} of group.userData.flags){
    const a=phase+(reduce?0:time*4);
    pole.rotation.z=.08+.26*Math.sin(a)*(state.phase==='goal'?1.7:1);
    const v=flag.geometry.attributes.position;
    for(let q=0;q<v.count;q++)v.setZ(q,.19*v.getX(q)*Math.sin(v.getX(q)*4-a*2));
    v.needsUpdate=true;
   }
  });
  goals.forEach(({unit,cage,light,net},index)=>{
   const flash=state.phase==='goal'&&index!==team;
   light.intensity=flash?62+Math.sin(time*15)*15:9;
   cage.scale.x=1+(flash?.11*Math.sin(time*17):0);net.opacity=portrait&&index===0&&!action?.18:.52;
  });
  ball.position.set(x,y,z);ball.rotation.set(rx,.31,rz);shadow.position.set(x,.04,z);shadow.material.opacity=.92/y;
  heat.position.copy(ball.position);heat.scale.setScalar(4.8);heat.material.opacity=hot*.75;
  arc(x,y,z,reduce?0:hot*.86);
  for(const [j,t] of actors.entries()){
   const [px,pz,face,lean,boost,charge,hit,speed]=snapshot.r[j],power=boost>0;
   t.m.root.position.set(px,.018,pz);t.m.root.rotation.set(0,face,lean*.68,'YXZ');
   t.m.pose({pitch:power?.29:hit*.1,spin:0,twist:0,steer:lean*1.4,skid:lean*.42,bounce:hit,y:0,speed,boost},dt,time);
   t.drop.position.set(px,.027,pz);t.ring.position.set(px,.04,pz);
   const sx=Math.sin(face),sz=Math.cos(face);
   t.arrow.position.set(px+1.5*sx,.135,pz+1.5*sz);t.arrow.rotation.y=face;
   t.arrow.visible=j<2&&!action;
   t.label.visible=!action&&j<2;
   t.label.position.set(px,3.25+(j===1&&Math.hypot(px-snapshot.r[0][0],pz-snapshot.r[0][1])<2.45?1.55:0),pz);
   t.flame.position.set(px-sx*1.2,.72,pz-sz*1.2);t.flame.scale.setScalar(2.67);t.flame.material.opacity=power?.91:0;
   t.path(px-sx*.96,.37,pz-sz*.96,reduce||!power?0:.46);
  }
  for(const [j,q] of guides.entries()){
   if(!q)continue;
   const [px,pz,face]=snapshot.r[j],s=q.team?-1:1,dx=x-px,dz=z-pz,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d;
   const facing=Math.sin(face)*ux+Math.cos(face)*uz;
   let k=state.phase==='live'&&!state.replay&&y<2.4&&ux*s>.1?clamp((6.2-d)/2.6,0,1)*clamp((facing-.35)/.35,0,1):0;
   q.m.material.opacity+= (k*.85-q.m.material.opacity)*Math.min(1,dt*12);
   q.m.visible=q.m.material.opacity>.02;
   if(!q.m.visible)continue;
   const tx=X*s-x,tz=clamp(z*.21,-1.7,1.7)-z,tl=Math.hypot(tx,tz)||1;
   let ax=ux+(tx/tl-ux)*.78,az=uz+(tz/tl-uz)*.78;const al=Math.hypot(ax,az)||1;ax/=al;az/=al;
   q.m.position.set(x+ax*(B+2.35),.05,z+az*(B+2.35));q.m.rotation.y=Math.atan2(-ax,-az);
  }
  if(prev!==state.seq&&state.phase==='goal')dust.burst(x,z,team,true);
  prev=state.seq;dust.tick(dt);
  renderer.render(scene,camera);
 }
 return {render,camera,burst:(x,z,team)=>{if(!reduce)dust.burst(x,z,team,false)},dispose(){
  const mats=new Set(),shapes=new Set(),textures=new Set();
  scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry&&!o.isSprite)shapes.add(o.geometry);if(o.material)mats.add(o.material)});
  for(const m of mats){if(m.map)textures.add(m.map);m.dispose()}
  for(const t of textures)t.dispose();for(const s of shapes)s.dispose();sun.shadow.dispose();
 }};
}
