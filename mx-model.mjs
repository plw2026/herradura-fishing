import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
const V=(...a)=>new T.Vector3(...a);
/* Build a small set of rigid meshes with baked vertex colors, keeping mobile draw calls low. */
export function motocross(name,color,number){
 const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();parent?.add(g);g.position.set(x,y,z);return g};
 const root=group(),flip=group(root,0,.98,0),pivot=group(flip,0,-.615,-.74),frame=group(pivot,0,-.365,.74),body=group(frame),rider=group(body,0,.97,-.14),helmet=group(rider,0,.735,.21);
 const ink=0x101827,black=0x141419,white=0xfff5df,steel=0xbcc9d3,gold=0xf3ac3d,teal=0x00dbe6;
 const batches=new Map();
 function add(g,geo,c,x,y,z,rot=0,metal=false){
   if(!batches.has(g))batches.set(g,[[],[]]);
   geo.rotateX(rot);geo.translate(x,y,z);
   const mesh=geo.index?geo.toNonIndexed():geo,N=mesh.attributes.position.count,col=new Float32Array(N*3),v=new T.Color(c);
   for(let i=0;i<N;i++)v.toArray(col,i*3);
   mesh.setAttribute('color',new T.BufferAttribute(col,3));batches.get(g)[+metal].push(mesh);
 }
 const box=(g,c,x,y,z,w,h,d,rot)=>add(g,new T.BoxGeometry(w,h,d),c,x,y,z,rot);
 const egg=(g,c,x,y,z,w,h,d,rot=0,m=false)=>add(g,new T.SphereGeometry(1,16,12).scale(w,h,d),c,x,y,z,rot,m);
 function rod(g,c,p,q,r,r2=r,m=false,n=10){
   const a=V(...p),b=V(...q),mid=a.clone().lerp(b,.5),geo=new T.CylinderGeometry(r2,r,a.distanceTo(b),n);
   geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),b.sub(a).normalize()));
   add(g,geo,c,...mid.toArray(),0,m);
 }
 const wheels=[];
 for(const z of [-.74,.74]){
   const g=group(frame,0,.365,z);wheels.push(g);
   const ring=(r,w,c,metal=false)=>add(g,new T.TorusGeometry(r,w,9,36).rotateY(Math.PI/2),c,0,0,0,0,metal);
   ring(.294,.068,0x101019);ring(.232,.021,0x45414b,true);ring(.251,.009,color);
   ring(.109,.009,steel,true);ring(.099,.008,gold,true);
   for(const dir of [-1,1]){
    add(g,new T.TorusGeometry(.238,.006,6,36).rotateY(1.571),color,.022*dir,0,0);
    add(g,new T.TorusGeometry(.298,.004,6,36).rotateY(1.571),0x423e3e,.068*dir,0,0);
   }
   rod(g,steel,[-.093,0,0],[.093,0,0],.065,.065,true,18);
   for(let i=0;i<32;i++){
     const a=i*Math.PI/16, s=Math.sin(a),c=Math.cos(a);
     box(g,0x222127,0,c*.359,s*.359,i%2?.068:.078,.028,.042,a);
     for(const dir of [-1,1])box(g,i%4?0x211f24:0x493732,.057*dir,Math.cos(a+.074)*.339,Math.sin(a+.074)*.339,.047,.036,.051,a+.074);
     if(i%2===0)rod(g,steel,[.042,c*.043,s*.043],[.042,c*.114,s*.114],.007,.012,true,5);
     rod(g,steel,[i%4===1?.045:-.045,0,0],[0,c*.226,s*.226],.005,.005,true,5);
   }
 }
 for(const s of [-1,1]){
   const x=s*.105;
   rod(body,steel,[x,.37,-.74],[x,.47,.12],.046,.057,true);
   rod(body,steel,[x,.365,.74],[x,.79,.58],.029,.03,true);
   rod(body,gold,[x,.71,.61],[x,1.22,.42],.047,.043,true);
   rod(body,color,[x,.41,-.1],[x,1.05,.35],.04);
   rod(body,ink,[x,.44,-.08],[x,.9,-.44],.035);
   rod(body,steel,[x,1.18,.42],[.36*s,1.19,.28],.022,.022,true);
   rod(body,ink,[s*.31,1.19,.28],[s*.46,1.19,.28],.032);
   egg(body,color,.16*s,.89,.18,.064,.17,.305,-.41);
   egg(body,white,s*.159,.865,-.35,.042,.119,.222,.12);
   rod(body,ink,[s*.15,1,-.13],[s*.222,.78,.19],.117,.102);
   rod(body,color,[s*.22,.78,.19],[s*.217,.44,-.045],.101,.081);
   rod(body,white,[s*.22,.64,.10],[s*.217,.44,-.045],.099,.085);
   egg(body,ink,s*.22,.436,.023,.092,.08,.159);
   egg(body,ink,s*.225,.78,.19,.104,.125,.106);
   for(let k=0;k<3;k++){
    const yy=.473+.055*k;
    rod(body,k===1?ink:color,[s*.22,yy,-.026+k*.035],[s*.22,yy+.022,-.012+k*.035],.095,.097);
   }
   egg(body,white,s*.218,.443,.101,.095,.068,.102);
   egg(body,ink,s*.22,.386,.045,.101,.026,.161);
   rod(body,steel,[x,.815,-.52],[x,.985,-.32],.023,.024,true);
   rod(body,ink,[x,.97,-.48],[x,.98,.21],.022);
   egg(body,color,s*.425,1.20,.337,.101,.081,.044);
   egg(body,ink,s*.37,1.19,.28,.08,.076,.091);
   egg(rider,ink,s*.182,.43,.125,.109,.107,.115);
   egg(rider,color,s*.198,.45,.125,.103,.106,.121);
   egg(rider,white,s*.199,.46,.108,.106,.048,.116);
   // Molded angular side panels, heel plates and scuff guards.
   for(const [c,yy,zz,w,h,l,angle] of [[ink,.9,-.336,.06,.195,.41,.23],[color,.898,-.345,.067,.127,.39,.23],[white,.844,-.324,.072,.023,.33,.23],[ink,.875,.254,.093,.151,.33,-.54],[color,.89,.274,.1,.103,.345,-.54]]){
    box(body,c,s*.151,yy,zz,w,h,l,angle)
   }
   for(let j=0;j<5;j++)box(body,black,s*.128,.746+j*.032,.263,.024,.011,.139,-.14);
   rod(body,steel,[s*.166,.435,-.061],[s*.265,.435,-.061],.017,.017,true);
   rod(body,steel,[s*.11,.404,-.065],[s*.11,.537,.281],.028,.03,true);
   for(let j=0;j<6;j++)box(body,0x4a5064,s*.114,.399+j*.008,-.645+j*.062,.084,.066,.044,.06);
   const wire=new T.CatmullRomCurve3([V(.35*s,1.19,.29),V(.31*s,1.28,.41),V(.116*s,1.32,.47),V(x,1.19,.49),V(x,.72,.578)]);
   add(body,new T.TubeGeometry(wire,15,.007,5),0x181720,0,0,0);
 }
 // Rising-rate shock, rear sprocket and chain.
 for(let j=0;j<10;j++)add(body,new T.TorusGeometry(.06,.011,5,16).rotateX(1.571),j%2?gold:color,0,.48+j*.039,-.32+.014*j);
 for(const h of [.279,.451])rod(body,0x59462c,[-.124,h,-.74],[-.124,.436+(h-.36)*.62,-.05],.012);
 rod(body,steel,[-.14,.365,-.74],[-.105,.365,-.74],.104,.104,true,24);
 egg(body,ink,0,.618,0,.158,.206,.17);
 for(let i=0;i<6;i++)box(body,steel,0,.55+i*.042,.048,.332,.014,.2);
 rod(body,steel,[.17,.69,-.12],[.185,.927,-.73],.057,.077,true);
 rod(body,black,[.185,.927,-.73],[.185,.943,-.774],.061);
 for(let i=0;i<3;i++){
  const t=.2+i*.22;
  rod(body,i===1?0x313340:0x999db1,[.17+t*.015,.69+t*.237,-.12-t*.61],[.17+t*.015,.704+t*.237,-.151-t*.61],.078,.079,true,18);
 }
 rod(body,0x24262b,[.185,.946,-.775],[.185,.952,-.798],.043,.043,false,18);
 box(body,ink,0,.942,-.65,.247,.06,.682,.15);
 box(body,color,0,.966,-.66,.26,.047,.69,.15);
 box(body,white,0,1.019,-.85,.105,.019,.206,.15);
 for(let j=0;j<6;j++)box(body,0x1e1f29,0,1.023,-.417+j*.046,.23,.021,.026,.15);
 egg(body,ink,0,.954,-.12,.183,.086,.45,-.05);
 egg(body,color,0,.934,.18,.185,.134,.26);
 box(body,ink,0,.904,.815,.218,.052,.636,-.08);
 box(body,color,0,.939,.815,.235,.042,.646,-.08);
 box(body,white,0,.925,.98,.075,.026,.295,-.08);
 box(body,white,0,1.069,.569,.285,.275,.061,-.32);
 egg(rider,ink,0,.217,.046,.229,.33,.158,.24);
 egg(rider,color,0,.353,.096,.253,.235,.166,.24);
 egg(rider,white,0,.134,.031,.23,.052,.163,.24);
 const arms=[];
 function limb(parent,c,r,R){
  const g=group(parent);
  rod(g,c,[0,0,0],[0,1,0],r,R);
  return g;
 }
 for(const s of [-1,1]){
  const up=limb(body,color,.096,.073),fore=limb(body,ink,.081,.058);
  rod(up,white,[0,.35,0],[0,.47,0],.092,.09);
  rod(up,ink,[0,.49,0],[0,.57,0],.089,.088);
  egg(up,ink,0,1,0,.084,.267,.083);
  rod(fore,white,[0,.15,0],[0,.53,0],.083,.074);
  rod(fore,color,[0,.56,0],[0,.76,0],.073,.069);
  const shoulder=V(s*.19,.43,.125),hand=V(s*.37,1.19,.28);
  const aim=(mesh,a,b)=>{mesh.position.copy(a);mesh.scale.y=a.distanceTo(b);mesh.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())};
  arms.push(()=>{
   const pt=shoulder.clone().applyQuaternion(rider.quaternion).add(rider.position);
   const elbow=pt.clone().lerp(hand,.55).add(V(s*.153,.014,-.172));
   aim(up,pt,elbow);aim(fore,elbow,hand);
  });
 }
 // Curved, striped shell, peak, vents and wrap-around goggle lens.
 egg(helmet,ink,0,0,0,.239,.242,.257);
 egg(helmet,color,0,-.125,.138,.204,.086,.17,-.14);
 egg(helmet,ink,0,-.115,.251,.156,.068,.079);
 egg(helmet,teal,0,.003,.191,.221,.089,.114,0,true);
 for(const s of [-1,1]){
  egg(helmet,ink,s*.198,-.063,.112,.046,.112,.148,.3);
  egg(helmet,color,s*.20,-.1,.126,.044,.062,.151,.31);
  rod(helmet,steel,[s*.219,.035,.077],[s*.245,.035,.077],.024,.024,true);
  for(let j=0;j<3;j++)box(helmet,0x141320,s*(.024+.028*j),-.119,.324-j*.004,.014,.044,.014,-.16);
  add(helmet,new T.BoxGeometry(.048,.025,.132).rotateY(s*.17),ink,s*.09,.222,-.073,.26);
  box(helmet,ink,s*.087,.072,-.228,.063,.023,.023,.34);
 }
 egg(helmet,color,0,.129,.20,.262,.028,.195,-.115);
 egg(helmet,ink,0,.109,.205,.258,.018,.186,-.115);
 egg(helmet,white,0,.139,.24,.087,.025,.155,-.115);
 const badge=String(number).padStart(2,'0');
 const surface=(g,geo,paint,rough=.42)=>{
  const cv=document.createElement('canvas');cv.width=768;cv.height=384;const cx=cv.getContext('2d');paint(cx);
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({map,roughness:rough,metalness:.09}));m.castShadow=m.receiveShadow=true;g.add(m);return m;
 };
 surface(helmet,new T.SphereGeometry(1,44,28).scale(.242,.245,.261),(cx)=>{
  cx.fillStyle=color;cx.fillRect(0,0,768,384);
  for(const [y,h,col] of [[0,43,'#161f31'],[53,8,'white'],[171,59,'#0a101b'],[174,4,'white'],[224,4,'white'],[293,95,'#151b22'],[275,7,'white']]){
   cx.fillStyle=col;cx.fillRect(0,y,768,h);
  }
  for(const x of [224,392,466,652,700]){
   cx.save();cx.translate(x,0);cx.transform(1,0,x<570?.45:-.45,1,0,0);
   cx.fillStyle='#10192c';cx.fillRect(0,45,43,123);cx.fillStyle='#f7f7ee';cx.fillRect(48,55,12,116);cx.restore();
  }
  cx.textAlign='center';cx.font='italic 1000 42px system-ui';cx.fillStyle='#f6ffdf';cx.fillText('MX  '+badge,576,215);
 },.21);
 const panel=surface(rider,new T.PlaneGeometry(.34,.351,20,5),(c)=>{
  c.fillStyle='#101827';c.fillRect(0,0,768,384);
  c.fillStyle=color;for(const x of [0,726])c.fillRect(x,0,42,384);
  c.textAlign='center';c.fillStyle='#fffce5';c.font='1000 72px system-ui';c.fillText(name.toUpperCase(),385,77,597);
  c.font='italic 1000 240px system-ui';c.save();c.scale(2.15,1);c.fillText(badge,173,301,258);c.restore();
  c.fillStyle=color;c.fillRect(74,332,620,25);
 });
 for(let i=0,attr=panel.geometry.attributes.position;i<attr.count;i++)attr.setZ(i,-1.34*attr.getX(i)**2);
 panel.rotation.set(.247,Math.PI,0);panel.position.set(0,.308,-.117);
 for(const [g,pair] of batches)pair.forEach((list,i)=>{
   if(!list.length)return;
   const mesh=new T.Mesh(mergeGeometries(list),new T.MeshStandardMaterial({vertexColors:true,roughness:i?.23:.47,metalness:i?.58:.085}));
   mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);
 });
 function pose(a,dt,time){
  pivot.rotation.x=-a.pitch;
  flip.rotation.x=-a.spin;flip.rotation.z=a.twist*.43;
  body.position.y=-a.bounce*.078+.009*Math.sin(time*32)*Math.min(1,a.speed/16);
  rider.position.y=.969+Math.min(1,a.y)*.096-a.bounce*.039;
  rider.rotation.x=a.pitch*.36+Math.sin(time*27)*.014+a.bounce*.36+.16*(a.boost>0);
  rider.rotation.z=-a.skid*.31-.15*a.steer;
  helmet.rotation.y=-a.skid*.47-.24*a.steer;
  helmet.rotation.x=-rider.rotation.x*.59-.05;
  wheels.forEach(w=>w.rotation.x+=a.speed*dt/.36);
  arms.forEach(fn=>fn());
 }
 arms.forEach(fn=>fn());return {root,pivot,rider,wheels,pose};
}
