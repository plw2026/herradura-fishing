import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
const V=(...a)=>new T.Vector3(...a);
/* Build a small set of rigid meshes with baked vertex colors, keeping mobile draw calls low. */
export function motocross(name,color,number){
 const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();parent?.add(g);g.position.set(x,y,z);return g};
 const root=group(),pivot=group(root,0,.365,-.74),body=group(pivot,0,-.365,.74),rider=group(body,0,.97,-.14);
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
   const g=group(body,0,.365,z);wheels.push(g);
   const ring=(r,w,c,metal=false)=>add(g,new T.TorusGeometry(r,w,9,36).rotateY(Math.PI/2),c,0,0,0,0,metal);
   ring(.293,.069,black);ring(.232,.021,steel,true);ring(.252,.011,color);
   rod(g,steel,[-.093,0,0],[.093,0,0],.065,.065,true,18);
   for(let i=0;i<32;i++){
     const a=i*Math.PI/16, s=Math.sin(a),c=Math.cos(a);
     box(g,0x23252c,0,c*.358,s*.358,i%2?.132:.11,.027,.046,a);
     if(i%2)rod(g,steel,[i%4===1?.045:-.045,0,0],[0,c*.226,s*.226],.005,.005,true,5);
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
   rod(rider,color,[s*.195,.435,.11],[s*.385,.19,-.005],.108,.083);
   rod(rider,white,[s*.385,.19,-.005],[s*.37,.225,.42],.085,.068);
   rod(rider,ink,[s*.38,.21,.26],[s*.37,.225,.42],.087,.076);
   egg(body,ink,s*.37,1.19,.28,.082,.076,.095);
 }
 egg(body,ink,0,.618,0,.158,.206,.17);
 for(let i=0;i<6;i++)box(body,steel,0,.55+i*.042,.048,.332,.014,.2);
 rod(body,steel,[.17,.69,-.12],[.185,.927,-.73],.057,.077,true);
 rod(body,black,[.185,.927,-.73],[.185,.943,-.774],.061);
 egg(body,color,0,.938,-.55,.179,.046,.445,.12);
 egg(body,ink,0,.954,-.12,.183,.086,.45,-.05);
 egg(body,color,0,.934,.18,.185,.134,.26);
 egg(body,color,0,.922,.78,.14,.043,.338,.06);
 box(body,white,0,1.069,.569,.285,.275,.061,-.32);
 egg(rider,ink,0,.217,.046,.229,.33,.158,.24);
 egg(rider,color,0,.353,.096,.253,.235,.166,.24);
 egg(rider,white,0,.134,.031,.23,.052,.163,.24);
 // Layered motocross helmet, dark goggle band and mirrored lens.
 egg(rider,ink,0,.654,.17,.287,.301,.313);
 egg(rider,color,0,.697,.171,.294,.292,.32);
 egg(rider,white,0,.738,.169,.109,.264,.329);
 egg(rider,ink,0,.653,.19,.302,.122,.335);
 egg(rider,teal,0,.654,.35,.27,.10,.182,0,true);
 egg(rider,color,0,.789,.425,.307,.037,.224,-.085);
 egg(rider,color,0,.532,.33,.25,.089,.203);
 for(const [g,pair] of batches)pair.forEach((list,i)=>{
   if(!list.length)return;
   const mesh=new T.Mesh(mergeGeometries(list),new T.MeshStandardMaterial({vertexColors:true,roughness:i?.23:.47,metalness:i?.58:.085}));
   mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);
 });
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const c=canvas.getContext('2d');c.textAlign='center';c.fillStyle='#101622';c.fillRect(0,0,256,256);c.fillStyle='#fffce5';
 c.font='900 39px system-ui';c.fillText(name.toUpperCase(),128,56,222);c.font='italic 1000 165px system-ui';c.fillText(String(number).padStart(2,'0'),121,210,205);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const tag=new T.Mesh(new T.PlaneGeometry(.295,.306),new T.MeshStandardMaterial({map:tex}));
 tag.rotation.set(.245,Math.PI,0);tag.position.set(0,.31,-.107);rider.add(tag);
 return {root,pivot,rider,wheels};
}
