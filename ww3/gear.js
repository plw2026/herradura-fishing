// Everything that rolls, flies or stands about: which model, which paint, and how it moves.
import {T,Pool} from './kit.js?v=10';
import {pack,weld,tracked,painted,shadowMat} from './art.js?v=10';
const PI=Math.PI,KEY={tankua:'tu',tankru:'te',ifvua:'iu',ifvru:'ie'},GEO={},mm=(x,y,z,ry=0)=>new T.Matrix4().makeRotationY(ry).setPosition(x,y,z);
export const loadGear=()=>Promise.all([pack('armor'),pack('soft')]).then(([a,b])=>({armor:a,soft:b}));
/* one set of shapes, kept between battles */
function shapes(A){if(GEO.tu)return GEO;const P=A.gear.armor,S=A.gear.soft.g;for(const k of ['tu','te','iu','ie'])GEO[k]={h:tracked(P,k),H:tracked(P,k,'~'),t:P.g[k+'.turret'],Tl:P.g[k+'.turret~'],g:P.g[k+'.gun'],Gl:P.g[k+'.gun~'],i:P.meta.info[k]};
 for(const l of ['','~']){const L=[[S['truck.body'+l],mm(0,0,0),false,null]];for(const s of [-1,1])for(const z of [2.42,-1.55,-2.75])L.push([S['truck.wheel'+l],mm(s*.98,.55,z),s>0,[1,.55,z,.55]]);GEO['truck'+l]=weld(L,true)}
 GEO.fence=S.fence.clone().rotateY(PI);GEO['fence~']=S['fence~'].clone().rotateY(PI);return GEO}
export function armory(v){const A=v.A,bio=v.w.cfg.biome,G=v.G3=shapes(A),env=v.env,wet=v.light==='storm',b={bio,env,wet},R={C:A.armC,N:A.armN,...b},S={C:A.sofC,N:A.sofN,...b},set=(nat,burnt)=>({nat,hull:painted({...R,nat,burnt,moving:1}),tur:painted({...R,nat,burnt}),truck:painted({...S,nat,burnt,moving:1})});
 v.vm=v.nat.map(n=>set(n,0));v.burnt=set(v.nat[0],1);v.vsh=shadowMat();v.air=v.nat.map(n=>painted({...S,nat:n}));
 const ol=bio==='desert'?0x9a8456:bio==='winter'?0x6d7268:0x565d40;v.sm=painted({...S,flat:[ol],key:'one'});v.si=painted({...S,flat:[ol],key:'one',inst:1});v.ci=painted({...S,flat:[0xffffff],key:'car',inst:1,tint:1,dirt:.5});v.gunG=A.gear.soft.g.gun;v.dg=A.gear.soft.g.drone}
/* the same shape for every vehicle, with a private count of metres rolled */
const own=g=>{const o=new T.InstancedBufferGeometry();o.index=g.index;for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);const r=new T.InstancedBufferAttribute(new Float32Array(1),1).setUsage(T.DynamicDrawUsage);o.setAttribute('roll',r);o.instanceCount=1;o.boundingSphere=g.boundingSphere||(g.computeBoundingSphere(),g.boundingSphere);return[o,r]};
export function vehicle(v,kind,mat,nat){const G=new T.Group(),near=[],far=[],roll=[],mk=(g,m,p,l)=>{const e=new T.Mesh(g,m);e.castShadow=e.receiveShadow=true;p.add(e);l.push(e);return e},rol=(g,m,l)=>{const [o,r]=own(g);const e=mk(o,m,G,l);e.customDepthMaterial=v.vsh;roll.push(r)};
 if(kind==='truck'){rol(v.G3.truck,mat.truck,near);rol(v.G3['truck~'],mat.truck,far);G.userData={U:new T.Group(),br:new T.Object3D(),z:0,near,far,roll}}
 else{const K=v.G3[KEY[kind+nat]],I=K.i;rol(K.h,mat.hull,near);rol(K.H,mat.hull,far);const U=new T.Group();U.position.set(0,I.t[0],I.t[1]);mk(K.t,mat.tur,U,near);mk(K.Tl,mat.tur,U,far);const br=new T.Group();br.position.set(0,I.b[0],I.b[1]);mk(K.g,mat.tur,br,near);mk(K.Gl,mat.tur,br,far);U.add(br);G.add(U);G.userData={U,br,z:I.b[1],near,far,roll}}
 for(const m of far)m.visible=false;v.s.add(G);return G}
export function detail(U,far){if(U.lod===far)return;U.lod=far;for(const m of U.near)m.visible=!far;for(const m of U.far)m.visible=far}
export function rolled(U,d){U.rl=(U.rl||0)+d;for(const r of U.roll){r.array[0]=U.rl;r.needsUpdate=true}}
/* where the shell leaves the barrel: metres ahead, metres up */
export const muzzle=(v,kind,nat)=>v.G3[KEY[kind+nat]]?.i.mz||[4,2];
export const flags=(v,kind,nat)=>v.G3[KEY[kind+nat]]?.i.flag;
/* things in numbers */
export function stock(v,name,n,o={}){const g=v.A.gear.soft.g,G=v.G3[name]||g[name],f=v.G3[name+'~']||g[name+'~'];return new Pool(G.clone(),o.mat||v.si,n,{cast:true,cull:o.r||2.5,far:f&&{geo:f.clone(),d:o.d||60},...o})}
export function copter(v,k,side){const S=v.A.gear.soft.g,G=new T.Group(),mk=(g,m,p)=>{const e=new T.Mesh(g,m);e.castShadow=true;p.add(e);return e},h=k==='heli';mk(S[h?'ah.body':'th.body'],v.air[side],G).receiveShadow=true;
 const ro=mk(S.rotor,v.rbm??=new T.MeshStandardMaterial({color:0x14181a,transparent:true,opacity:.42,depthWrite:false}),G),ds=new T.Mesh(v.rdg??=new T.CircleGeometry(5.6,48).rotateX(-PI/2),v.rdm??=new T.MeshBasicMaterial({color:0x1a2024,transparent:true,opacity:.15,depthWrite:false,side:T.DoubleSide}));ro.add(ds);ro.position.y=1.76;const tr=mk(S.trotor,v.rbm,G);tr.rotation.z=PI/2;tr.position.set(.17,h?1.35:1.5,h?-5.55:-6.95);return{G,ro,tr}}
