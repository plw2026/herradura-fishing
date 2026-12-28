// ?warVisuals=1, WAR only: drones that look like the real ones, the front of your own drone in the goggles, the lens and the screen of real FPV goggles. Looks only: no rules, damage, scoring or online messages change here.
import * as T from '../vendor/three.module.js';
import {Mesh3,rbox} from './models.js?v=p86';
const PI=Math.PI;
const cv=(n,f)=>{const c=document.createElement('canvas');c.width=c.height=n;f(c.getContext('2d'),n);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t};
/* twill carbon: small woven squares, the dull shine of a real frame */
const weave=()=>{const t=cv(64,(x,n)=>{x.fillStyle='#16181a';x.fillRect(0,0,n,n);for(let i=0;i<8;i++)for(let j=0;j<8;j++){const o=(i+j)%2,g=x.createLinearGradient(i*8,j*8,i*8+(o?8:0),j*8+(o?0:8));g.addColorStop(0,'#1c1f22');g.addColorStop(.5,'#2c3034');g.addColorStop(1,'#16181a');x.fillStyle=g;x.fillRect(i*8+.5,j*8+.5,7,7)}});t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,3);return t};
/* a spinning propeller seen by the eye: a pale ring at the tips, faint blades, nearly clear in the middle */
const blur=(n=3,A=1)=>cv(128,(x)=>{const q=v=>Math.min(.9,v*A);x.translate(64,64);const g=x.createRadialGradient(0,0,6,0,0,63);g.addColorStop(0,'rgba(20,22,24,'+q(.5)+')');g.addColorStop(.18,'rgba(30,32,34,'+q(.16)+')');g.addColorStop(.80,'rgba(40,42,46,'+q(.16)+')');g.addColorStop(.93,'rgba(95,98,104,'+q(.36)+')');g.addColorStop(.985,'rgba(60,62,66,'+q(.22)+')');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,63,0,7);x.fill();
 for(let i=0;i<n;i++){x.save();x.rotate(i*PI*2/n);for(let k=0;k<14;k++){x.rotate(.045);x.fillStyle='rgba(14,15,17,'+q(.11-k*.007)+')';x.beginPath();x.moveTo(4,-3);x.quadraticCurveTo(34,-7,61,-2.5);x.lineTo(61,2.5);x.quadraticCurveTo(34,6,4,3);x.fill()}x.restore()}});
const COLW={c:[0x1a1c1f,.55,.1],b:[0x22252a,.62,.05],w:[0x4a5232,.55,.12],t:[0x8a8c88,.78,0],r:[0x4a4e54,.34,.75],k:[0x0c0d0e,.25,.3],o:[0x7a1d16,.6,0],g:[0x5d6153,.55,.15],y:[0xb89a2a,.6,.1]};
/* the four kinds: kamikaze racing drone with a warhead, hunter that rams other drones, the big six-motor bomber, and the high recon plane */
function quad(hunt){const M={c:new Mesh3(),b:new Mesh3(),w:new Mesh3(),t:new Mesh3(),r:new Mesh3(),k:new Mesh3(),o:new Mesh3(),g:new Mesh3()},P=[];const B=(m,x,y,z,p,r,c=.18)=>M[m].add(rbox(x,y,z,c),{p,r});
 // bottom plate and four arms of a seven-inch X frame, top plate on standoffs
 M.c.box(.07,.006,.20,{p:[0,0,0]});for(const a of [PI/4,-PI/4])M.c.box(.028,.006,.64,{p:[0,0,0],r:[0,a,0]});M.c.box(.066,.004,.15,{p:[0,.046,-.005]});for(const [x,z] of [[-.026,.06],[.026,.06],[-.026,-.07],[.026,-.07]])M.r.cyl(.004,.004,.042,6,{p:[x,.024,z]});
 // flight stack between the plates, a green board edge
 B('g',.034,.012,.034,[0,.018,-.005],[0,0,0],.1);
 // motors: base, bell, shaft and nut; props sit on top
 for(const [x,z] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const X=x*.226,Z=z*.226;M.k.cyl(.020,.022,.008,12,{p:[X,.007,Z]});M.r.cyl(.024,.024,.020,14,{p:[X,.021,Z]});M.k.cyl(.019,.019,.004,12,{p:[X,.033,Z]});M.r.cyl(.004,.004,.016,6,{p:[X,.040,Z]});P.push([X,.046,Z,.092])}
 // camera in its cage at the front, tilted up, the lens dark glass
 for(const s of [-1,1])M.c.box(.004,.034,.036,{p:[s*.022,.022,-.098]});B('k',.021,.021,.02,[0,.023,-.104],[.45,0,0],.2);M.k.cyl(.0085,.0085,.012,12,{p:[0,.027,-.116],r:[PI/2+.45,0,0]});M.r.cyl(.0095,.0095,.003,12,{p:[0,.028,-.120],r:[PI/2+.45,0,0]});
 // video antenna at the back with its rubber cap, two receiver whiskers
 M.r.cyl(.003,.003,.07,5,{p:[0,.07,.105],r:[-.55,0,0]});M.o.ball(.010,8,6,{p:[0,.10,.125]});for(const s of [-1,1])M.k.cyl(.0018,.0018,.09,4,{p:[s*.03,.05,.085],r:[-.9,0,s*.55]});
 // the battery strapped on top, a strap across it
 B('b',.046,.034,.135,[0,.066,-.004]);B('o',.050,.038,.012,[0,.066,.03],[0,0,0],.1);B('o',.050,.038,.012,[0,.066,-.04],[0,0,0],.1);B('k',.040,.004,.10,[0,.084,-.004],[0,0,0],.1);
 if(!hunt){// a shaped-charge warhead slung under the frame, nose forward, held on with grey tape
  M.w.cyl(.034,.034,.16,14,{p:[0,-.048,.02],r:[PI/2,0,0]});M.w.cyl(.034,.024,.055,14,{p:[0,-.048,-.087],r:[-PI/2,0,0]});M.w.add(new T.ConeGeometry(.024,.11,14),{p:[0,-.048,-.169],r:[-PI/2,0,0]});M.r.cyl(.006,.009,.03,8,{p:[0,-.048,-.236],r:[-PI/2,0,0]});M.w.cyl(.022,.034,.04,12,{p:[0,-.048,.12],r:[PI/2,0,0]});M.k.cyl(.014,.014,.05,8,{p:[0,-.048,.16],r:[PI/2,0,0]});
  for(const z of [-.03,.06])M.t.cyl(.037,.037,.024,14,{p:[0,-.047,z],r:[PI/2,0,0]});for(const s of [-1,1])M.t.box(.016,.05,.012,{p:[s*.028,-.02,-.03]});B('g',.03,.014,.04,[0,-.012,.10],[0,0,0],.1);M.o.cyl(.0018,.0018,.08,4,{p:[0,-.03,.07],r:[.9,0,0]})}
 else{// the hunter: no warhead, a short charge and a bright marker to find it
  M.w.cyl(.026,.026,.08,12,{p:[0,-.036,-.02],r:[PI/2,0,0]});M.w.add(new T.SphereGeometry(.026,12,6,0,PI*2,0,PI/2),{p:[0,-.036,-.06],r:[-PI/2,0,0]});for(const z of [-.04,0])M.t.cyl(.028,.028,.016,12,{p:[0,-.035,z],r:[PI/2,0,0]})}
 return {M,P,led:[[0,.03,.10,'r'],[0,-.004,-.09,'w']]}}
function hexa(){const M={c:new Mesh3(),b:new Mesh3(),w:new Mesh3(),t:new Mesh3(),r:new Mesh3(),k:new Mesh3(),o:new Mesh3(),g:new Mesh3()},P=[];const B=(m,x,y,z,p,r,c=.18)=>M[m].add(rbox(x,y,z,c),{p,r});
 // body: a flat hub with a domed shell, the big battery on top, the position puck on a short mast
 M.c.cyl(.16,.17,.05,18,{p:[0,.04,0]});M.g.ball(.15,16,8,{p:[0,.07,0],s:[1,.42,1.1]});B('b',.13,.07,.26,[0,.13,-.01]);B('k',.135,.01,.19,[0,.168,-.01],[0,0,0],.1);M.k.cyl(.006,.006,.11,6,{p:[.05,.19,.07]});M.g.cyl(.035,.035,.018,12,{p:[.05,.25,.07]});
 // six folding arms: carbon tubes, a hinge near the body, the motor pod at the end
 for(let i=0;i<6;i++){const a=i*PI/3+PI/6,cx=Math.cos(a),sz=Math.sin(a),X=cx*.62,Z=sz*.62;M.c.cyl(.017,.017,.46,8,{p:[cx*.39,.05,sz*.39],r:[0,-a,PI/2],o:'YXZ'});M.k.cyl(.026,.026,.05,10,{p:[cx*.19,.05,sz*.19],r:[0,-a,PI/2],o:'YXZ'});M.k.cyl(.036,.04,.03,12,{p:[X,.055,Z]});M.r.cyl(.04,.04,.035,14,{p:[X,.085,Z]});M.k.cyl(.008,.008,.02,6,{p:[X,.11,Z]});P.push([X,.118,Z,.27])}
 // landing gear: two legs, two skids
 for(const s of [-1,1]){M.c.cyl(.009,.009,.30,6,{p:[s*.13,-.10,0],r:[0,0,s*.38]});M.c.cyl(.009,.009,.44,6,{p:[s*.19,-.24,0],r:[PI/2,0,0]})}
 // the camera ball under the nose and the release rail for the grenades
 M.k.ball(.045,10,8,{p:[0,-.04,.15]});M.k.cyl(.018,.018,.02,10,{p:[0,-.04,.19],r:[PI/2,0,0]});B('g',.30,.022,.05,[0,-.03,-.02],[0,0,0],.1);for(const x of [-.11,0,.11])B('k',.03,.04,.03,[x,-.05,-.02],[0,0,0],.15);
 return {M,P,led:[[-.62*Math.cos(PI/6),.06,.62*Math.sin(PI/6),'r'],[.62*Math.cos(PI/6),.06,.62*Math.sin(PI/6),'g'],[0,.06,-.18,'w']]}}
/* the recon plane: twin booms, a pusher propeller, a camera ball under the nose */
function plane(){const M={c:new Mesh3(),b:new Mesh3(),w:new Mesh3(),t:new Mesh3(),r:new Mesh3(),k:new Mesh3(),o:new Mesh3(),g:new Mesh3()};
 M.g.cyl(.07,.05,.7,12,{p:[0,0,.05],r:[PI/2,0,0]});M.g.add(new T.SphereGeometry(.07,12,8,0,PI*2,0,PI/2),{p:[0,0,.40],r:[PI/2,0,0]});M.g.cyl(.05,.03,.15,10,{p:[0,0,-.37],r:[-PI/2,0,0]});
 M.g.box(2.2,.025,.22,{p:[0,.05,0]});for(const s of [-1,1]){M.g.box(.30,.02,.16,{p:[s*1.2,.10,-.03],r:[0,0,s*.25]});M.g.cyl(.02,.02,.9,8,{p:[s*.32,.04,-.32],r:[PI/2,0,0]});M.g.box(.02,.17,.13,{p:[s*.32,.12,-.72]})}M.g.box(.68,.02,.12,{p:[0,.2,-.73]});
 M.k.ball(.05,10,8,{p:[0,-.08,.28]});M.k.cyl(.02,.02,.02,10,{p:[0,-.08,.33],r:[PI/2,0,0]});M.k.cyl(.012,.012,.06,6,{p:[0,0,-.46],r:[PI/2,0,0]});
 return {M,P:[[0,0,-.49,.22,1]],led:[[-1.32,.05,0,'r'],[1.32,.05,0,'g'],[0,.04,-.75,'w']]}}
let G=null;
export function partsW(){if(G)return G;const fin=s=>({g:Object.fromEntries(Object.entries(s.M).filter(([,m])=>m.p.length).map(([k,m])=>[k,m.make()])),P:s.P,led:s.led});
 const bomb=new Mesh3();bomb.cyl(.03,.03,.085,12,{p:[0,0,0]}).add(new T.SphereGeometry(.03,10,6,0,PI*2,PI/2,PI/2),{p:[0,-.0425,0]}).cyl(.010,.028,.05,8,{p:[0,.067,0]}).cyl(.032,.032,.035,12,{p:[0,.11,0]});for(let i=0;i<4;i++)bomb.box(.03,.04,.003,{p:[Math.cos(i*PI/2)*.016,.115,Math.sin(i*PI/2)*.016],r:[0,-i*PI/2,0]});
 return G={fpv:fin(quad(0)),hunt:fin(quad(1)),drop:fin(hexa()),plane:fin(plane()),bomb:bomb.make(),blur3:blur(3),blur2:blur(2),weave:weave()}}
const LEDC={r:[6,.25,.15],g:[.2,5,.6],w:[5,5,4.6]};
/* the drones in the world: the same Group shape the old code used, so fpv.js moves them as before */
export class Look{
 constructor(v){this.v=v;this.mat={};this.lm={}}
 m(k){if(this.mat[k])return this.mat[k];const [c,r,mt]=COLW[k],P=partsW(),n=this.v.light==='night';return this.mat[k]=new T.MeshStandardMaterial({color:c,roughness:r,metalness:mt,map:k==='c'?P.weave:null,emissive:c,emissiveIntensity:n?.22:.03})}
 led(k){return this.lm[k]||=new T.MeshBasicMaterial({color:new T.Color(...LEDC[k]),toneMapped:true})}
 make(kind){const P=partsW(),S=P[kind]||P.fpv,g=new T.Group(),b=new T.Group();for(const [k,q] of Object.entries(S.g)){const e=new T.Mesh(q,this.m(k));e.castShadow=true;b.add(e)}
  const pm=(n)=>this['pm'+n]||=new T.MeshBasicMaterial({map:n===2?P.blur2:P.blur3,transparent:true,depthWrite:false,side:T.DoubleSide,color:this.v.light==='night'?0x6a6a6a:0xffffff}),pg=this.pg||=new T.PlaneGeometry(2,2).rotateX(-PI/2);
  g.userData.p=S.P.map(([x,y,z,r,pusher])=>{const e=new T.Mesh(pg,pm(kind==='drop'||pusher?2:3));e.position.set(x,y,z);e.scale.setScalar(r);if(pusher){e.rotation.x=PI/2;e.userData.ax='z'}b.add(e);return e});
  if(kind==='drop'){const l=[];for(let i=0;i<3;i++){const e=new T.Mesh(P.bomb,this.m('w'));e.position.set((i-1)*.11,-.12,-.02);e.castShadow=true;b.add(e);l.push(e)}g.userData.load=l}
  const lg=this.lg||=new T.SphereGeometry(1,6,5),L=[];for(const [x,y,z,k] of S.led){const e=new T.Mesh(lg,this.led(k));e.position.set(x,y,z);e.scale.setScalar(kind==='plane'?.03:kind==='drop'?.018:.01);e.userData.k=k;b.add(e);L.push(e)}
  g.userData.led={set visible(on){for(const e of L)e.visible=e.userData.k==='w'?on:true}};g.userData.leds=L;g.add(b);g.userData.b=b;this.v.s.add(g);return g}
 /* spinning props: the pusher turns about its own axis */
 spin(r,time){for(const [i,p] of r.userData.p.entries()){if(p.userData.ax)p.rotation.z=time*41+i;else p.rotation.y=(i%2?1:-1)*time*47+i}}}
/* high above their own lines, out of reach: one recon plane for each side, flying slow circles. Only for the eye */
export class Watch{
 constructor(v,look){this.v=v;this.look=look;this.o=[];if(v.hood||!v.g?.w?.hq)return;const P=v.g.w.hq;for(let s=0;s<2;s++){const h=P[s];if(!h)continue;const r=look.make('plane');r.scale.setScalar(2.4*(v.big||1));this.o.push({r,cx:h.x,cz:h.z,R:55+s*12,y:62+s*9,a:s*2.2,sp:(s?-1:1)*.085})}}
 tick(dt,time){for(const q of this.o){q.a+=q.sp*dt;const x=q.cx+Math.sin(q.a)*q.R,z=q.cz+Math.cos(q.a)*q.R,f=q.a+(q.sp>0?PI/2:-PI/2);q.r.position.set(x,q.y+Math.sin(time*.3+q.a)*1.5,z);q.r.rotation.set(0,f,q.sp>0?-.22:.22,'YXZ');this.look.spin(q.r,time);for(const e of q.r.userData.leds)if(e.userData.k==='w')e.visible=(time*1.3+q.a)%1<.12}}
 dispose(){for(const q of this.o)this.v.s.remove(q.r)}}
/* ---- the goggles ---- */
/* what the pilot sees of his own drone: the two front props turning at the bottom corners, the arms, the warhead's nose poking out below. Built where the camera is, tilted up like a real FPV camera */
export class Nose{
 constructor(v,look){this.v=v;const P=partsW(),O=this.O=new T.Group(),o=this.o0=new T.Group(),M={c:new Mesh3(),w:new Mesh3(),r:new Mesh3(),k:new Mesh3(),t:new Mesh3()};
  // the front arms run down and out from under the lens to the two front motors
  for(const s of [-1,1]){const A=new T.Vector3(s*.035,-.12,-.03),Bv=new T.Vector3(s*.215,-.15,-.175),d=Bv.clone().sub(A),L=d.length(),m=A.clone().add(Bv).multiplyScalar(.5);const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),d.normalize()),e=new T.Euler().setFromQuaternion(q);M.c.add(new T.BoxGeometry(.02,.006,L),{p:[m.x,m.y,m.z],r:[e.x,e.y,e.z]});
   M.k.cyl(.021,.023,.009,14,{p:[s*.215,-.155,-.172],r:[.42,0,0]});M.r.cyl(.025,.025,.021,16,{p:[s*.215,-.140,-.168],r:[.42,0,0]});M.r.cyl(.004,.004,.02,6,{p:[s*.215,-.125,-.162],r:[.42,0,0]});
   M.c.box(.004,.03,.05,{p:[s*.06,-.09,-.02]})}
  // the warhead under the camera, its nose forward: green body, grey tape, a pointed fuse at the tip
  const Y=-.23;M.w.cyl(.032,.032,.30,18,{p:[0,Y,-.13],r:[PI/2,0,0]});M.w.cyl(.032,.023,.05,18,{p:[0,Y,-.305],r:[-PI/2,0,0]});M.w.add(new T.ConeGeometry(.023,.10,18),{p:[0,Y,-.38],r:[-PI/2,0,0]});M.r.cyl(.0045,.0075,.028,10,{p:[0,Y,-.444],r:[-PI/2,0,0]});
  for(const z of [-.20,-.08])M.t.cyl(.0315,.0315,.028,18,{p:[0,Y,z],r:[PI/2,0,0]});
  for(const [k,m] of Object.entries(M))if(m.p.length)o.add(new T.Mesh(m.make(),look.m(k)));
  const pm=new T.MeshBasicMaterial({map:P.blurN||=blur(3,3.6),transparent:true,depthWrite:false,side:T.DoubleSide,color:v.light==='night'?0x5a5a5a:0xffffff}),pg=new T.PlaneGeometry(2,2).rotateX(-PI/2);this.p=[];
  for(const s of [-1,1]){const h=new T.Group();h.position.set(s*.215,-.12,-.16);h.rotation.x=.42;const e=new T.Mesh(pg,pm);e.scale.setScalar(.095);h.add(e);o.add(h);this.p.push(e)}
  O.add(o);this.o=O;O.visible=false;O.traverse(e=>{e.castShadow=false;e.receiveShadow=false;e.frustumCulled=false});v.s.add(O)}
 on(c,time){const tall=c.aspect<1;this.o0.scale.x=tall?.58:1;this.o0.position.y=tall?-.06:0;this.o.visible=true;this.o.position.copy(c.position);this.o.quaternion.copy(c.quaternion);this.o.updateMatrixWorld(true);for(const [i,p] of this.p.entries())p.rotation.y=(i%2?1:-1)*time*47+i;this.n0=c.near;c.near=.02;c.updateProjectionMatrix()}
 off(c){this.o.visible=false;if(this.n0){c.near=this.n0;c.updateProjectionMatrix();this.n0=0}}
 dispose(){this.v.s.remove(this.o)}}
/* the lens of a wide FPV camera and the picture of digital goggles: corners bent, colour fringes at the edge, darker corners, fine grain, a jump when the link breaks up */
export class Lens{
 constructor(r){this.r=r;this.rt=new T.WebGLRenderTarget(4,4,{depthBuffer:false});this.s=new T.Scene();this.c=new T.OrthographicCamera(-1,1,1,-1,0,1);
  this.mt=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{t:{value:this.rt.texture},k:{value:0},j:{value:0},px:{value:new T.Vector2()}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`varying vec2 u;uniform sampler2D t;uniform float k,j;uniform vec2 px;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec2 q=u-.5;float r=dot(q,q);vec2 p=.5+q*(1.+r*.20)*.93;float ln=floor(p.y*180.);p.x+=j*(h(vec2(ln,floor(k*20.)))-.5)*.08*step(.6,h(vec2(floor(p.y*7.),floor(k*9.))));
     float s=.0016*(.3+r*3.)+j*.008;vec3 c=vec3(texture2D(t,clamp(p+vec2(s,0.),0.,1.)).r,texture2D(t,clamp(p,0.,1.)).g,texture2D(t,clamp(p-vec2(s,0.),0.,1.)).b);
     vec3 b=(texture2D(t,clamp(p+vec2(px.x,0.),0.,1.)).rgb+texture2D(t,clamp(p-vec2(px.x,0.),0.,1.)).rgb+texture2D(t,clamp(p+vec2(0.,px.y),0.,1.)).rgb+texture2D(t,clamp(p-vec2(0.,px.y),0.,1.)).rgb)*.25;c+=(c-b)*.3;
     float n=h(floor(p/px/1.5)*1.5+fract(k)*13.);c+=(n-.5)*(.045+j*.4);c*=1.-smoothstep(.12,.42,r)*.55;c*=.985+.015*sin(k*60.);
     if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)c=vec3(.0);gl_FragColor=vec4(c,1.);}`});const m=new T.Mesh(new T.PlaneGeometry(2,2),this.mt);m.frustumCulled=false;this.s.add(m)}
 /* run the game's own camera film, catching its last picture here, then lay it on the screen through the lens */
 draw(post,scene,cam,time,box,j){const r=this.r,v=r.getDrawingBufferSize(new T.Vector2());if(this.rt.width!==v.x||this.rt.height!==v.y)this.rt.setSize(v.x,v.y);this.mt.uniforms.px.value.set(1/v.x,1/v.y);
  const P=post.pass,rt=this.rt;post.pass=function(m,s,d){return P.call(this,m,s,d===null?rt:d)};try{post.render(scene,cam,time)}finally{post.pass=P}
  this.mt.uniforms.k.value=time%61;this.mt.uniforms.j.value=j;const a=r.autoClear;r.setRenderTarget(null);r.autoClear=false;const pv=r.getViewport(new T.Vector4());r.setViewport(box.x,box.y,box.w,box.h);r.render(this.s,this.c);r.setViewport(pv);r.autoClear=a}
 dispose(){this.rt.dispose();this.mt.dispose()}}
/* what real goggles print over the picture: link quality, battery, used charge, flight time, mode. Thin white letters with a black edge */
export function gogglesOsd(c,w,h,u,f,es){const t=f.t||0,V=Math.max(19.8,25.1-t*.045-(f.v>20?.5:0)-(f.bt!=null&&f.bt<.5?.3:0)),mah=Math.round(t*(9+(f.v||0)*.55)),lq=Math.max(9,Math.round(99-(f.j||0)*70-Math.min(25,Math.hypot((f.x||0)-(f.hx??f.x),(f.z||0)-(f.hz??f.z))*.12))),y0=h*(w<h?.24:.27),L=16+(w>h?16:0),R=w-L,s=Math.round(15*u);
 c.save();c.font='700 '+s+'px ui-monospace,Menlo,Consolas,monospace';c.textBaseline='middle';c.lineWidth=3;c.strokeStyle='#000';c.shadowBlur=0;const tx=(q,x,y,a,col='#f2f4f0')=>{c.textAlign=a;c.strokeText(q,x,y);c.fillStyle=col;c.fillText(q,x,y)};
 tx('LQ '+lq,L,y0,'left',lq<40?'#ff5a3c':undefined);tx('RSSI '+Math.round(-55-(99-lq)*.45)+'dB',L,y0+s*1.35,'left');tx('ACRO 6S',L,y0+s*2.7,'left');
 tx(V.toFixed(1)+'V',R,y0,'right',V<21?'#ff5a3c':undefined);tx(mah+'mAh',R,y0+s*1.35,'right');const k=t|0;tx(String(k/60|0).padStart(2,'0')+':'+String(k%60).padStart(2,'0'),R,y0+s*2.7,'right');
 c.restore()}
