// Shapes for everything on the battlefield, built in code.
import * as T from '../vendor/three.module.js';
export {T};
const V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI;
export class Mesh3{constructor(){this.p=[];this.n=[];this.u=[];this.r=[];this.b=[];this.i=[]}
 add(g,o={}){const m=new T.Matrix4().compose(V(...(o.p||[0,0,0])),new T.Quaternion().setFromEuler(new T.Euler(...(o.r||[0,0,0]),o.o||'XYZ')),V(...(o.s||[1,1,1]))),k=this.p.length/3;if(o.m)m.premultiply(o.m);g=g.clone();g.applyMatrix4(m);const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,RB=g.attributes.rb,v=V(),n=V();
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);n.fromBufferAttribute(N,i);this.p.push(v.x,v.y,v.z);this.n.push(n.x,n.y,n.z);const uv=o.uv?o.uv(v,n,U?U.getX(i):0,U?U.getY(i):0):[U?U.getX(i):0,U?U.getY(i):0];this.u.push(uv[0],uv[1]);this.r.push(o.role??(RB?RB.getX(i):0));this.b.push(o.bone||0)}
  const I=g.index;if(I)for(let i=0;i<I.count;i++)this.i.push(k+I.getX(i));else for(let i=0;i<P.count;i++)this.i.push(k+i);return this}
 box(x,y,z,o){return this.add(new T.BoxGeometry(x,y,z),o)}
 cyl(a,b,h,s,o){return this.add(new T.CylinderGeometry(a,b,h,s),o)}
 ball(r,a,b,o){return this.add(new T.SphereGeometry(r,a,b),o)}
 make(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('rb',new T.Float32BufferAttribute(this.r.flatMap((r,i)=>[r,this.b[i]]),2));g.setIndex(this.i);return g}}
/* tapered tube through rings [y, rx, rz, x, z] */
function loft(rings,seg=8){const p=[],n=[],u=[],I=[];const k=rings.length;for(let i=0;i<k;i++){const [y,a,b,x=0,z=0]=rings[i];for(let j=0;j<=seg;j++){const t=j/seg*PI*2,c=Math.cos(t),s=Math.sin(t);p.push(x+c*a,y,z+s*b);u.push(j/seg,i/(k-1))}}
 for(let i=0;i<k-1;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+1,c=a+seg+1,d=c+1;I.push(a,b,c,b,d,c)}
 const top=p.length/3;p.push(rings[0][3]||0,rings[0][0],rings[0][4]||0,rings[k-1][3]||0,rings[k-1][0],rings[k-1][4]||0);u.push(0,0,0,0);const e=(k-1)*(seg+1);for(let j=0;j<seg;j++){I.push(top,j+1,j);I.push(top+1,e+j,e+j+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(I);
 if(rings[0][0]>rings[k-1][0]){}else{for(let i=0;i<I.length;i+=3){const q=I[i+1];I[i+1]=I[i+2];I[i+2]=q}g.setIndex(I)}
 g.computeVertexNormals();const N=g.attributes.normal;for(let i=0;i<k;i++){const a=i*(seg+1),b=a+seg;const v=V(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,v.x,v.y,v.z);N.setXYZ(b,v.x,v.y,v.z)}return g}
/* roles: 0 cloth 1 vest 2 skin 3 metal 4 boots 5 helmet 6 team band 7 pack 8 white 9 wood */
export function soldier(kind,detail=false){
 const m=new Mesh3(),B={hips:0,spine:1,chest:2,head:3,armL:4,foreL:5,handL:6,armR:7,foreR:8,handR:9,thighL:10,shinL:11,footL:12,thighR:13,shinR:14,footR:15,gun:16};
 m.add(loft([[.12,.145,.105],[.02,.17,.125],[-.07,.165,.125],[-.13,.10,.09]]),{bone:B.hips,role:0});
 m.add(loft([[.13,.158,.115],[.09,.166,.122],[.075,.15,.11]]),{bone:B.hips,role:7}); // belt
 m.add(loft([[.2,.165,.115],[.08,.15,.108],[-.06,.15,.108]]),{bone:B.spine,role:0});
 m.add(loft([[.32,.075,.065],[.29,.15,.09],[.2,.2,.12],[.08,.185,.128],[-.04,.16,.112]]),{bone:B.chest,role:0});
 m.box(.31,.31,.075,{bone:B.chest,role:1,p:[0,.08,.115],r:[-.05,0,0]}).box(.31,.33,.06,{bone:B.chest,role:1,p:[0,.09,-.115]});
 for(const x of [-.1,0,.1])m.box(.082,.13,.05,{bone:B.chest,role:7,p:[x,-.02,.17]});m.box(.09,.07,.04,{bone:B.chest,role:7,p:[-.09,.16,.165]});
 for(const x of [-.115,.115])m.box(.06,.02,.25,{bone:B.chest,role:1,p:[x,.285,0]});
 if(kind==='md'){m.box(.36,.36,.19,{bone:B.chest,role:7,p:[0,.08,-.24]}).box(.17,.05,.012,{bone:B.chest,role:8,p:[0,.1,-.342]}).box(.05,.17,.012,{bone:B.chest,role:8,p:[0,.1,-.342]})}
 else if(kind==='at'){m.box(.27,.3,.15,{bone:B.chest,role:7,p:[0,.06,-.21]});for(const x of [-.09,.09])m.cyl(.045,.045,.62,8,{bone:B.chest,role:7,p:[x,.22,-.31],r:[.1,0,x]}).add(new T.ConeGeometry(.055,.17,8),{bone:B.chest,role:3,p:[x*1.45,.6,-.35]})}
 else{m.box(.29,.34,.15,{bone:B.chest,role:7,p:[0,.09,-.215]}).box(.2,.14,.06,{bone:B.chest,role:7,p:[0,.02,-.31]}).cyl(.05,.05,.33,7,{bone:B.chest,role:0,p:[0,.29,-.22],r:[0,0,PI/2]})}
 if(kind==='en')m.box(.05,.62,.03,{bone:B.chest,role:9,p:[.1,.12,-.33],r:[0,0,.35]}).box(.15,.2,.02,{bone:B.chest,role:3,p:[-.02,.44,-.335],r:[0,0,.35]});
 // head: face, helmet with a brim, ear cups, goggles
 m.ball(.098,10,8,{bone:B.head,role:2,p:[0,.13,.015],s:[.92,1.16,1.04]});m.cyl(.055,.065,.1,8,{bone:B.head,role:2,p:[0,.01,0]});
 m.add(new T.SphereGeometry(.137,12,7,0,PI*2,0,PI*.56),{bone:B.head,role:5,p:[0,.165,-.005],s:[.96,1.02,1.12]});m.add(loft([[.172,.14,.158],[.146,.15,.172],[.14,.135,.155]],12),{bone:B.head,role:5,p:[0,0,-.003]});
 for(const x of [-1,1])m.box(.035,.085,.07,{bone:B.head,role:3,p:[x*.118,.105,0]});m.box(.15,.04,.045,{bone:B.head,role:3,p:[0,.195,.142],r:[-.35,0,0]});
 for(const [k,s] of [['L',1],['R',-1]]){
  m.add(loft([[.048,.061,.067],[-.02,.076,.078],[-.15,.066,.07],[-.31,.056,.058]]),{bone:B['arm'+k],role:0});m.add(loft([[-.07,.077,.08],[-.15,.07,.072]]),{bone:B['arm'+k],role:6});
  m.add(loft([[.03,.047,.05],[-.12,.043,.046],[-.25,.034,.036]]),{bone:B['fore'+k],role:0});m.add(loft([[-.22,.037,.04],[-.29,.034,.042],[-.35,.02,.026]],6),{bone:B['fore'+k],role:3});
  m.add(loft([[.04,.091,.103],[-.1,.105,.108],[-.26,.091,.094],[-.31,.098,.092],[-.38,.086,.084],[-.45,.076,.083]]),{bone:B['thigh'+k],role:0});m.box(.045,.15,.11,{bone:B['thigh'+k],role:7,p:[s*.088,-.17,0]});if(k==='R')m.add(loft([[-.3,.10,.096],[-.37,.09,.088]]),{bone:B['thigh'+k],role:6});
  m.add(loft([[.04,.078,.079],[-.07,.082,.085],[-.13,.086,.084],[-.21,.076,.073],[-.255,.083,.08],[-.29,.065,.065]]),{bone:B['shin'+k],role:0});m.box(.095,.13,.04,{bone:B['shin'+k],role:7,p:[0,.0,.062]});m.add(loft([[-.25,.068,.072],[-.28,.074,.074],[-.32,.066,.071],[-.43,.059,.063]]),{bone:B['shin'+k],role:4});
  m.add(loft([[.03,.058,.07],[-.019,.068,.121,0,.045],[-.046,.071,.143,0,.062],[-.083,.071,.145,0,.061]],9),{bone:B['foot'+k],role:4})}
 if(detail){
  // Helmet mount, goggles and mask, radio, straps and protective pads follow the existing skeleton.
  m.add(loft([[.164,.101,.115],[.092,.105,.116],[.04,.091,.102],[-.015,.074,.073]],10),{bone:B.head,role:1});
  m.box(.135,.055,.05,{p:[0,.19,-.139],bone:B.head,role:1});
  m.box(.089,.027,.018,{p:[0,.19,-.168],bone:B.head,role:3});
  for(const side of [-1,1]){
   m.box(.023,.045,.169,{p:[side*.131,.183,0],bone:B.head,role:3,r:[.16,0,0]});
   m.cyl(.054,.054,.034,9,{p:[side*.128,.094,0],bone:B.head,role:1,r:[0,0,Math.PI/2]});
   m.box(.075,.188,.121,{p:[side*.162,.02,-.193],bone:B.chest,role:1});
  }
  m.box(.079,.062,.041,{p:[0,.212,.136],r:[-.42,0,0],bone:B.head,role:3});
  m.box(.176,.063,.052,{p:[0,.13,.109],bone:B.head,role:3});
  m.add(loft([[.112,.098,.101,0,.027],[.054,.087,.084,0,.029],[-.008,.072,.061]],8),{bone:B.head,role:1});
  m.box(.073,.157,.064,{p:[-.177,.161,-.137],bone:B.chest,role:3});
  m.box(.009,.213,.009,{p:[-.176,.332,-.139],bone:B.chest,role:3,r:[-.14,0,.11]});
  for(const x of [-1,1]){
   m.box(.057,.032,.027,{p:[.046*x,.129,.138],bone:B.head,role:1,r:[0,x*.23,0]});
   m.box(.036,.225,.022,{p:[x*.102,.149,.163],bone:B.chest,role:7,r:[-.12,0,-x*.08]});
   m.box(.032,.292,.019,{p:[x*.091,.088,-.292],bone:B.chest,role:1});
   m.box(.114,.087,.049,{p:[0,.005,.081],bone:x>0?B.shinL:B.shinR,role:1});
   m.cyl(.074,.073,.027,10,{p:[0,-.088,.061],s:[1,1,1.98],bone:x>0?B.footL:B.footR,role:3});
  }
 }
 const G=B.gun,g=(x,y,z,p,r,role=3)=>m.box(x,y,z,{bone:G,role,p,r}),c=(r,l,p,role=3)=>m.cyl(r,r,l,7,{bone:G,role,p,r:[PI/2,0,0]});
 if(kind==='mg'){g(.055,.085,.34,[0,.01,.08]);c(.017,.55,[0,.02,.52]);g(.045,.05,.24,[0,.0,.33],undefined,9);g(.13,.12,.1,[.07,-.06,.11],undefined,7);g(.04,.1,.24,[0,-.02,-.2]);g(.02,.17,.02,[.05,-.07,.66],[0,0,.35]);g(.02,.17,.02,[-.05,-.07,.66],[0,0,-.35])}
 else if(kind==='sn'){g(.045,.065,.4,[0,0,.06],undefined,7);c(.014,.62,[0,.02,.56]);c(.027,.27,[0,.085,.1]);g(.04,.1,.28,[0,-.03,-.22],undefined,7);c(.024,.13,[0,.02,.9])}
 else if(kind==='at'){c(.058,.95,[0,.1,.05],7);c(.075,.12,[0,.1,-.42]);m.add(new T.ConeGeometry(.075,.24,9),{bone:G,role:3,p:[0,.1,.64],r:[PI/2,0,0]});g(.03,.1,.04,[0,-.0,.0]);g(.03,.09,.04,[0,.0,.3]);g(.05,.07,.09,[.07,.14,.12])}
 else{g(.044,.075,.27,[0,.0,.05]);g(.04,.05,.23,[0,.005,.29],undefined,7);c(.012,.24,[0,.012,.5]);g(.03,.15,.055,[0,-.1,.12],[.25,0,0]);g(.035,.085,.2,[0,-.015,-.18]);g(.032,.045,.12,[0,.065,.08]);g(.03,.09,.035,[0,-.07,-.03],[-.3,0,0]);c(.018,.09,[0,.012,.63])}
 return m.make()}
/* ---- armour: uv picks the painted tops, skirts, links or plain paint from one sheet ---- */
const px=(x,y)=>[x/1024,1-y/1024],skin=(v,n)=>px(620+((v.x*70+v.y*41+90)%380+380)%380,860+((v.z*22+v.y*17+70)%150+150)%150);
export function hull(kind){const m=new Mesh3(),tk=kind==='tank',W=tk?1.75:1.5,L=tk?3.45:3.2,h=tk?1.05:1.25;
 const prof=tk?[[-L,.62],[-L,1.32],[-L+.5,1.42],[1.6,1.42],[L-.1,1.0],[L,.8],[L-.6,.45],[-L+.5,.42]]:[[-L,.6],[-L,1.72],[1.1,1.72],[L-.35,1.05],[L,.9],[L-.5,.45],[-L+.4,.42]];
 const sh=new T.Shape();prof.forEach(([a,b],i)=>i?sh.lineTo(a,b):sh.moveTo(a,b));const g=new T.ExtrudeGeometry(sh,{depth:W*1.46,bevelEnabled:true,bevelSize:.05,bevelThickness:.06,bevelSegments:1});g.translate(0,0,-W*.73);g.rotateY(-PI/2);g.computeVertexNormals();
 const top=tk?1.42:1.72;m.add(g.toNonIndexed?g:g,{uv:(v,n)=>n.y>.35?px(296+v.z/L*290,160-v.x/W*150):skin(v,n)});
 for(const s of [-1,1]){const x=s*(W-.25);const tr=new T.Shape(),R=.36;tr.moveTo(-L+.55,.08);tr.lineTo(L-.85,.08);tr.quadraticCurveTo(L-.1,.3,L-.12,.72);tr.quadraticCurveTo(L-.2,.98,L-.6,.98);tr.lineTo(-L+.45,.98);tr.quadraticCurveTo(-L-.02,.9,-L+.02,.6);tr.quadraticCurveTo(-L+.1,.2,-L+.55,.08);
  const t=new T.ExtrudeGeometry(tr,{depth:.46,bevelEnabled:false,curveSegments:5});t.translate(0,0,-.23);t.rotateY(-PI/2);m.add(t,{p:[x,0,0],uv:(v,n)=>Math.abs(n.x)>.6?px(40+((v.z*3)%2+2)*8,850):px(((v.z*120+v.y*160)%1000+1000)%1000,565+(v.x-x+.25)/.5*70)});
  const nW=tk?7:6;for(let i=0;i<nW;i++){const z=-L+.85+i*(2*L-1.75)/(nW-1);m.cyl(.36,.36,.16,14,{p:[x+s*.2,.44,z],r:[0,0,PI/2],uv:(v,n)=>Math.abs(n.x)>.5?px(80+(v.z-z)/.36*76,740+(v.y-.44)/.36*76):px(20,750)})}
  m.box(.07,tk?.5:.34,L*1.72,{p:[x+s*.27,tk?1.0:1.1,-.1],uv:(v,n)=>Math.abs(n.x)>.5?px(297+v.z/L*280,(tk?400:400)+(1-(v.y-(tk?.75:.93))/(tk?.5:.34))*118):skin(v,n)});
  if(!tk){m.box(.5,.05,L*1.75,{p:[x,1.3,-.1],uv:skin});for(let i=0;i<3;i++)m.box(.3,.24,.75,{p:[s*(W-.12),1.5,-2+i*1.1],uv:skin})}
  else for(let i=0;i<3;i++)m.box(.42,.2,.8,{p:[x,1.52,-2.3+i*1.0],uv:skin});
  m.cyl(.07,.07,.09,8,{p:[s*W*.62,tk?1.18:1.32,L-(tk?.62:.95)],r:[PI/2,0,0],uv:()=>px(80,740)})}
 m.box(W*1.5,.1,.36,{p:[0,.75,L-.05],r:[-.7,0,0],uv:skin});for(const s of [-1,1])m.cyl(.16,.16,1.1,9,{p:[s*.75,1.35,-L-.12],r:[0,0,PI/2],uv:skin});
 return m.make()}
export function turret(kind){const m=new Mesh3(),tk=kind==='tank';
 if(tk){const o=[[-1.7,-.75],[-1.7,.75],[-.9,1.3],[.35,1.36],[1.45,.62],[1.55,.3],[1.55,-.3],[1.45,-.62],[.35,-1.36],[-.9,-1.3]],s=new T.Shape();o.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));const g=new T.ExtrudeGeometry(s,{depth:.5,bevelEnabled:true,bevelSize:.16,bevelThickness:.14,bevelSegments:1});g.rotateX(-PI/2);g.rotateY(-PI/2);g.translate(0,.15,0);m.add(g,{uv:(v,n)=>n.y>.3?px(812+(v.z+.05)/1.75*205,188-v.x/1.75*186):skin(v,n)});
  m.cyl(.3,.34,.16,12,{p:[-.55,.86,-.25],uv:skin}).cyl(.28,.3,.12,12,{p:[.55,.84,-.1],uv:skin}).box(1.9,.34,.55,{p:[0,.5,-2.0],uv:skin}).box(.55,.36,.5,{p:[0,.45,1.6],uv:skin});
  for(const s of [-1,1])for(let i=0;i<4;i++)m.cyl(.055,.055,.3,6,{p:[s*(1.22+i*.03),.55,.55+i*.13],r:[1.1,0,s*-.5],uv:()=>px(30,860)});
  m.cyl(.018,.026,2.2,5,{p:[-.85,1.8,-1.4],r:[-.12,0,.08],uv:()=>px(30,860)});m.box(.08,.12,.5,{p:[-.55,1.05,.05],uv:()=>px(30,860)}).cyl(.025,.025,.85,6,{p:[-.55,1.07,.6],r:[PI/2,0,0],uv:()=>px(30,860)})}
 else{const s=new T.Shape();[[-1.0,-.55],[-1.0,.55],[-.3,.85],[.45,.75],[.95,.35],[.95,-.35],[.45,-.75],[-.3,-.85]].forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));const g=new T.ExtrudeGeometry(s,{depth:.36,bevelEnabled:true,bevelSize:.1,bevelThickness:.1,bevelSegments:1});g.rotateX(-PI/2);g.rotateY(-PI/2);g.translate(0,.1,0);m.add(g,{uv:(v,n)=>n.y>.3?px(812+v.z/1.1*200,188-v.x/1.1*180):skin(v,n)});m.cyl(.22,.25,.14,10,{p:[-.35,.62,-.2],uv:skin}).box(.3,.24,.8,{p:[.95,.4,0],uv:skin}).cyl(.015,.02,1.8,5,{p:[-.6,1.4,-.7],r:[-.15,0,0],uv:()=>px(30,860)})}
 return m.make()}
export function barrel(kind){const m=new Mesh3(),tk=kind==='tank',o={r:[PI/2,0,0],uv:(v,n)=>skin(v,n)};if(tk)m.cyl(.085,.115,3.9,10,{...o,p:[0,0,2.0]}).cyl(.14,.14,.7,10,{...o,p:[0,0,2.35]}).cyl(.12,.12,.28,10,{...o,p:[0,0,3.95]});else m.cyl(.045,.06,2.3,8,{...o,p:[0,0,1.2]}).cyl(.075,.075,.3,8,{...o,p:[0,0,2.35]});return m.make()}
/* ---- trees ---- */
export function tree(k,seed=1){const m=new Mesh3();let s=seed*7919;const r=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
 const limb=(p,d,l,a,n)=>{const e=p.clone().addScaledVector(d,l),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d),g=new T.CylinderGeometry(a*.62,a,l,n>1?5:3,1,true);g.applyQuaternion(q);g.translate(...p.clone().add(e).multiplyScalar(.5).toArray());m.add(g,{role:0});if(n<=0)return;const c=n>2?3:3;for(let i=0;i<c;i++){const t=n>2&&i<2?.55+r()*.35:1,b=p.clone().lerp(e,t),az=r()*6.28,sp=.45+r()*.4,x=d.clone().add(V(Math.cos(az)*sp,.12+r()*.2,Math.sin(az)*sp)).normalize();limb(b,x,l*(.58+r()*.2),a*.56,n-1)}};
 if(k===0){limb(V(0,-.1,0),V(.03,1,.02).normalize(),2.7,.17,3)}
 if(k===1){m.cyl(.05,.19,6.8,6,{p:[0,3.3,0],role:0});const L=13;for(let i=0;i<L;i++){const y=.95+i*.48,R=1.95*Math.pow(1-i/(L+.6),.82)+.12,n=i<8?13:9,p=[],u=[],I=[];for(let j=0;j<n;j++){const a=(j+(i%2)*.5+(r()-.5)*.5)/n*PI*2,R1=R*(.72+r()*.42),w=2.5/n,dr=.18+r()*.22,b=p.length/3;p.push(0,y+.5,0,Math.cos(a-w*.5)*R1*.6,y+.13,Math.sin(a-w*.5)*R1*.6,Math.cos(a)*R1,y-dr,Math.sin(a)*R1,Math.cos(a+w*.5)*R1*.6,y+.13,Math.sin(a+w*.5)*R1*.6,Math.cos(a)*R1*.62,y+.27,Math.sin(a)*R1*.62);u.push(0,1,0,.5,.5,0,1,.5,.5,.5);I.push(b,b+4,b+1,b,b+3,b+4,b+1,b+4,b+2,b+4,b+3,b+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(I);g.computeVertexNormals();const N=g.attributes.normal;for(let q=0;q<N.count;q++){const v=V(N.getX(q)*.55+p[q*3]*.25,Math.abs(N.getY(q))+.35,N.getZ(q)*.55+p[q*3+2]*.25).normalize();N.setXYZ(q,v.x,v.y,v.z)}m.add(g,{role:1})}}
 if(k===2){let p=V(0,-.1,0),d=V(.12,1,.05).normalize();for(let i=0;i<7;i++){const e=p.clone().addScaledVector(d,.78),g=new T.CylinderGeometry(.13-i*.008,.16-i*.008,.8,6);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d));g.translate(...p.clone().add(e).multiplyScalar(.5).toArray());m.add(g,{role:0});p=e;d.add(V(.035,.02,.01)).normalize()}
  for(let i=0;i<13;i++){const a=i/13*6.28+r()*.3,L=2.1+r()*.7,up=.55-.5*(i%3)*.5;const P=[],I=[],U=[];for(let j=0;j<=5;j++){const t=j/5,x=t*L,y=up*t*1.3-t*t*1.7,w=.30*Math.sin(Math.min(1,t*1.15+.12)*PI)*(1-.2*t)+.02;P.push(x*Math.cos(a)-w*Math.sin(a),y-.09,x*Math.sin(a)+w*Math.cos(a),x*Math.cos(a),y,x*Math.sin(a),x*Math.cos(a)+w*Math.sin(a),y-.09,x*Math.sin(a)-w*Math.cos(a));U.push(t,0,t,.5,t,1);if(j<5){const b=j*3;for(const [q,z,c] of [[0,1,3],[1,4,3],[1,2,4],[2,5,4]])I.push(b+q,b+z,b+c,b+q,b+c,b+z)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);const N=[];for(let q=0;q<P.length;q+=3)N.push(Math.cos(a)*.3,.9,Math.sin(a)*.3);g.setAttribute('normal',new T.Float32BufferAttribute(N,3));m.add(g,{p:p.toArray(),role:1})}}
 if(k===3)for(let i=0;i<9;i++){const a=r()*6.28,d=V(Math.cos(a)*.8,.9+r()*.7,Math.sin(a)*.8).normalize();const l=.5+r()*.5,g=new T.CylinderGeometry(.008,.022,l,3,1,true);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d));g.translate(d.x*l/2,d.y*l/2,d.z*l/2);m.add(g,{role:0});for(let j=0;j<2;j++){const e=d.clone().add(V(r()-.5,r()*.3,r()-.5)).normalize(),h=new T.CylinderGeometry(.005,.012,l*.6,3,1,true);h.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),e));h.translate(d.x*l*.7+e.x*l*.3,d.y*l*.7+e.y*l*.3,d.z*l*.7+e.z*l*.3);m.add(h,{role:0})}}
 return m.make()}
/* ---- props ---- */
export function bag(){const g=new T.SphereGeometry(.5,8,6);const p=g.attributes.position;for(let i=0;i<p.count;i++){const f=v=>Math.sign(v)*Math.pow(Math.abs(v)*2,.62)*.5;p.setXYZ(i,f(p.getX(i))*.62,f(p.getY(i))*.26,f(p.getZ(i))*.36)}g.computeVertexNormals();return new Mesh3().add(g).make()}
export function hedgehog(){const m=new Mesh3();for(const [x,y,z] of [[.95,0,.3],[-.6,.8,.35],[.2,-.75,-.9]])m.add(new T.BoxGeometry(.12,1.75,.12),{p:[0,.55,0],r:[x,y,z],uv:(v,n)=>[.03+.02*((v.x+v.y)%1),.16]});return m.make()}
export function coil(){const m=new Mesh3(),pts=[];for(let i=0;i<=78;i++){const t=i/78,a=t*PI*2*7;pts.push(V((t-.5)*5.2,.42+Math.sin(a)*.4,Math.cos(a)*.42))}for(let i=0;i<78;i++){const a=pts[i],b=pts[i+1],d=b.clone().sub(a),l=d.length(),g=new T.CylinderGeometry(.014,.014,l,3,1,true);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));g.translate(...a.clone().add(b).multiplyScalar(.5).toArray());m.add(g)}for(const x of [-2.4,0,2.4])m.cyl(.025,.03,1.15,5,{p:[x,.5,0]});return m.make()}
export function chunk(seed){let s=seed*331;const r=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;const g=new T.IcosahedronGeometry(.5,0),p=g.attributes.position,h=new Map();for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join();if(!h.has(k))h.set(k,.6+r()*.6);const f=h.get(k);p.setXYZ(i,p.getX(i)*f,p.getY(i)*f*.7,p.getZ(i)*f)}g.computeVertexNormals();return new Mesh3().add(g).make()}
export function drone(){const m=new Mesh3();m.box(.34,.12,.5,{role:3});for(const x of [-1,1])for(const z of [-1,1])m.box(.05,.04,.55,{p:[x*.24,.03,z*.24],r:[0,x*z*.78,0],role:3}).cyl(.24,.24,.012,12,{p:[x*.42,.1,z*.42],role:3});m.cyl(.07,.07,.36,7,{p:[0,-.12,.05],r:[PI/2,0,0],role:4});return m.make()}
export function jet(){const m=new Mesh3();m.add(loft([[3.6,.05,.05],[2.2,.32,.3],[0,.55,.45],[-2.6,.5,.42],[-3.4,.36,.34]],10),{r:[PI/2,0,0]});const w=new T.Shape();w.moveTo(0,1.2);w.lineTo(3.2,-1.5);w.lineTo(3.2,-2);w.lineTo(0,-1.7);const g=new T.ExtrudeGeometry(w,{depth:.09,bevelEnabled:false});g.rotateX(PI/2);const h=g.clone();h.scale(-1,1,1);const I=h.index;m.add(g,{p:[.3,0,0]});if(!I){const p=h.attributes.position,n=h.attributes.normal;for(let i=0;i<p.count;i+=3){for(const a of [p,n]){const x=[a.getX(i+1),a.getY(i+1),a.getZ(i+1)];a.setXYZ(i+1,a.getX(i+2),a.getY(i+2),a.getZ(i+2));a.setXYZ(i+2,...x)}}}m.add(h,{p:[-.3,0,0]});for(const s of [-1,1])m.box(.07,1.0,1.0,{p:[s*.42,.75,-2.7],r:[-.4,0,s*-.25]}).box(1.3,.07,.8,{p:[s*1.0,0,-3.1]});m.ball(.3,8,6,{p:[0,.35,1.5],s:[.8,.8,2.4]});return m.make()}
/* ---- supply truck, helicopters, cars and yard props ---- */
const wheel=(m,x,y,z,r,w)=>m.cyl(r,r,w,12,{p:[x,y,z],r:[0,0,PI/2],uv:(v,n)=>Math.abs(n.x)>.5?px(80+(v.z-z)/r*70,740+(v.y-y)/r*70):px(20,750)});
export function truck(){const m=new Mesh3(),u={uv:skin},gl={uv:()=>px(26,752)};m.box(2.1,.28,6.6,{...u,p:[0,.95,0]});m.box(2.2,1.0,1.5,{...u,p:[0,1.6,2.45]}).box(2.1,.85,1.1,{...u,p:[0,2.42,2.2],r:[-.05,0,0]});m.box(1.8,.5,.06,{...gl,p:[0,2.45,2.79],r:[-.14,0,0]});for(const s of [-1,1])m.box(.05,.48,.7,{...gl,p:[s*1.07,2.45,2.25]}).cyl(.12,.12,.08,8,{p:[s*.8,1.45,3.22],r:[PI/2,0,0],uv:()=>px(80,740)});m.box(2.1,.3,.2,{...u,p:[0,.95,3.3]});
 const c=new T.CylinderGeometry(1.18,1.18,4.1,12,1,false,0,PI);c.rotateZ(PI/2);c.rotateY(PI/2);m.add(c,{p:[0,1.75,-1.05],s:[1,1.02,1],uv:(v,n)=>skin(v,n)});m.box(2.3,.75,4.1,{...u,p:[0,1.45,-1.05]});for(let i=0;i<4;i++){const h=new T.TorusGeometry(1.2,.035,4,10,PI);m.add(h,{p:[0,1.75,-2.9+i*1.23],uv:()=>px(26,752)})}
 for(const s of [-1,1])for(const z of [2.25,-1.0,-2.3])wheel(m,s*.98,.52,z,.52,.36);return m.make()}
export function copterBody(k){const m=new Mesh3(),u={uv:skin},gl={uv:()=>px(26,752)};
 if(k==='heli'){m.add(loft([[3.3,.12,.16,0,-.18],[2.5,.42,.5,0,-.05],[1.2,.62,.85,0,.05],[-.6,.66,.88,0,.08],[-2.2,.4,.5,0,.28],[-5.6,.16,.2,0,.5]],10),{r:[PI/2,0,0],uv:skin});m.ball(.5,10,8,{p:[0,.62,1.75],s:[.86,.78,1.75],...gl}).ball(.5,10,8,{p:[0,1.0,.65],s:[.86,.75,1.5],...gl});m.box(4.4,.1,.7,{...u,p:[0,.05,-.2]});for(const s of [-1,1]){m.cyl(.24,.24,1.4,9,{p:[s*1.35,-.2,.05],r:[PI/2,0,0],uv:skin}).cyl(.24,.24,1.4,9,{p:[s*2.05,-.2,.05],r:[PI/2,0,0],uv:skin});m.cyl(.32,.34,1.5,9,{p:[s*.72,.75,-.7],r:[PI/2,0,0],uv:skin});m.box(.08,.8,.08,{...gl,p:[s*.8,-.75,.9],r:[0,0,s*.35]});wheel(m,s*.98,-1.12,.9,.26,.2)}m.cyl(.05,.05,1.3,6,{p:[0,-.72,2.35],r:[PI/2,0,0],...gl});m.box(1.7,.08,.6,{...u,p:[0,.55,-5.0]})}
 else{m.add(loft([[3.6,.3,.35,0,.1],[3.0,.8,.75,0,.08],[1.6,1.05,1.0,0,.0],[-1.6,1.05,1.0,0,0],[-2.8,.6,.6,0,-.35],[-6.8,.2,.24,0,-.7]],10),{r:[PI/2,0,0],uv:skin});m.box(1.7,.62,.9,{...gl,p:[0,.32,2.95],r:[-.55,0,0]});for(const s of [-1,1]){m.box(.05,1.15,1.7,{...gl,p:[s*1.04,.0,.2]});m.cyl(.36,.38,2.0,9,{p:[s*.55,1.12,-.5],r:[PI/2,0,0],uv:skin});m.box(.1,.6,.1,{...gl,p:[s*1.1,-1.0,1.4],r:[0,0,s*.3]});wheel(m,s*1.25,-1.32,1.4,.3,.22);m.cyl(.03,.03,.9,5,{p:[s*1.35,-.2,1.25],r:[PI/2,s*.5,0],...gl})}wheel(m,0,-.65,-5.9,.22,.16);m.box(2.3,.08,.6,{...u,p:[0,1.0,-6.4]})}
 m.cyl(.09,.12,.7,7,{p:[0,1.35,0],...gl});const f=new T.Shape();f.moveTo(0,0);f.lineTo(1.3,0);f.lineTo(.4,1.9);f.lineTo(-.1,1.9);const g=new T.ExtrudeGeometry(f,{depth:.12,bevelEnabled:false});g.rotateY(PI/2);m.add(g,{p:[-.06,.5,k==='heli'?-5.0:-6.1],uv:skin});return m.make()}
export function rotor(L=5.4,n=4){const m=new Mesh3();for(let i=0;i<n;i++){const a=i/n*PI*2;m.box(.2,.03,L,{p:[Math.sin(a)*L/2,0,Math.cos(a)*L/2],r:[0,a,0]})}m.cyl(.18,.18,.16,8);return m.make()}
/* role 0 paint, 1 glass and rubber, 2 snow on top */
export function car(){
 const m=new Mesh3(),shell=(profile,w,role)=>{
  const path=new T.Shape();profile.forEach(([z,y],i)=>i?path.lineTo(z,y):path.moveTo(z,y));
  const part=new T.ExtrudeGeometry(path,{depth:w,bevelEnabled:true,bevelSize:.032,bevelThickness:.025,bevelSegments:2});
  part.translate(0,0,-w/2);part.rotateY(-Math.PI/2);m.add(part,{role});
 };
 shell([[-2.04,.37],[-2.02,.85],[-1.4,.96],[.78,.93],[1.93,.83],[2.06,.63],[2.01,.37]],1.69,0);
 shell([[-1.49,.95],[-.96,1.42],[.36,1.41],[1.01,.93]],1.49,6);
 m.box(1.57,.065,1.37,{p:[0,1.473,-.30],role:2});
 m.box(1.58,.042,1.00,{p:[0,.906,1.45],r:[.09,0,0],role:2});
 for(const s of [-1,1]){
  const x=.78*s;
  for(const [z,rot,len] of [[-1.22,.84,.78],[-.32,.07,.55],[.69,-.92,.84]])m.box(.07,len,.07,{p:[x,1.19,z],r:[rot,0,0]});
  m.box(.047,.05,2.5,{p:[x,.968,-.24],role:3});
  m.box(.21,.12,.17,{p:[s*.918,1.05,.67],role:1});
  for(const z of [-.99,-.22,.87])m.box(.018,.44,.013,{p:[s*.877,.67,z],role:1});
  for(const z of [-.82,-.04])m.box(.025,.037,.16,{p:[s*.886,.826,z],role:3});
  for(const z of [-1.31,1.29]){
   const r=[0,0,PI/2];m.cyl(.349,.349,.217,15,{p:[s*.802,.35,z],r,role:1});
   m.cyl(.211,.211,.039,12,{p:[s*.906,.35,z],r,role:3});
   m.cyl(.145,.145,.042,10,{p:[s*.916,.35,z],r,role:1});
   for(let i=0;i<3;i++)m.box(.024,.364,.039,{p:[s*.938,.35,z],r:[i*PI/3,0,0],role:3});
  }
  m.box(1.78,.155,.14,{p:[0,.41,s*2.014],role:1});
  m.box(.35,.13,.089,{p:[s*.634,.714,2.014],role:4});
  m.box(.39,.17,.086,{p:[s*.587,.72,-2.043],role:5});
 }
 m.box(.90,.25,.10,{p:[0,.656,2.034],role:1});
 for(let j=0;j<3;j++)m.box(.82,.019,.03,{p:[0,.583+j*.075,2.096],role:3});
 m.box(.46,.115,.029,{p:[0,.606,-2.074],role:3});
 return m.make()
}
export function crates(){const m=new Mesh3();for(const [x,y,z,s,a] of [[0,.42,0,.84,.1],[.92,.36,.15,.72,.5],[-.1,1.12,.05,.6,.7]]){m.box(s,s,s,{p:[x,y,z],r:[0,a,0]});for(const e of [-.42,.42])m.box(s*1.05,s*.12,s*1.05,{p:[x,y+e*s,z],r:[0,a,0]})}return m.make()}
export function stones(){const m=new Mesh3();let s=77;const r=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;for(let y=0;y<3;y++){let x=-1.5;while(x<1.45){const w=Math.min(.32+r()*.34,1.52-x);m.add(new T.BoxGeometry(w-.03,.27,.4+r()*.09),{p:[x+w/2,.14+y*.28,(r()-.5)*.05],r:[(r()-.5)*.07,(r()-.5)*.1,(r()-.5)*.05]});x+=w}}return m.make()}
export function heavyGun(){const m=new Mesh3();for(const a of [.5,PI-.5,-PI/2])m.cyl(.025,.03,1.0,5,{p:[Math.cos(a)*.3,.42,Math.sin(a)*.3],r:[Math.sin(a)*-.62,0,Math.cos(a)*.62]});m.box(.13,.2,.7,{p:[0,.98,-.1]}).cyl(.028,.028,1.0,7,{p:[0,1.0,.72],r:[PI/2,0,0]}).cyl(.05,.05,.3,7,{p:[0,1.0,.45],r:[PI/2,0,0]}).box(.24,.2,.2,{p:[.18,.92,-.05]}).box(.62,.5,.03,{p:[0,1.0,.3]});return m.make()}
/* flat pieces of frosted twigs around a bare tree make a full crown */
export function crown(k,seed,full){let s=seed*7919;const r=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;const m=new Mesh3();const n=k?(full?11:6):full?38:17;for(let i=0;i<n;i++){const a=i*2.4,t=(i+.5)/n,R=k?.35:1.45*Math.sqrt(Math.max(.12,1-Math.abs(t*2-.9)*.85)),y=k?.45+r()*.35:2.15+t*3.1,w=k?1.15:1.9+r()*.75;const g=new T.PlaneGeometry(w,w*.86);const N=g.attributes.normal;for(let q=0;q<4;q++){const v=V(Math.cos(a)*.55,.75,Math.sin(a)*.55).normalize();N.setXYZ(q,v.x,v.y,v.z)}const e=new T.Matrix4().compose(V(Math.cos(a)*R,y,Math.sin(a)*R),new T.Quaternion().setFromEuler(new T.Euler((r()-.5)*1.1,a+PI/2+(r()-.5)*1.2,(r()-.5)*.9)),V(1,1,1));const h=g.clone();h.applyMatrix4(e);const M=h.attributes.normal;for(let q=0;q<4;q++)M.setXYZ(q,N.getX(q),N.getY(q),N.getZ(q));m.add(h)}return m.make()}
