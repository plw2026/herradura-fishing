// Shapes of the heavy things: a tracked howitzer and twin cannons with a radar dish.
import {T} from './kit.js?v=p19';
import {Mesh3} from './models.js?v=p19';
const PI=Math.PI,px=(x,y)=>[x/1024,1-y/1024],skin=(v,n)=>px(620+((v.x*70+v.y*41+90)%380+380)%380,860+((v.z*22+v.y*17+70)%150+150)%150),dark=()=>px(30,860);
const u={uv:skin},d={uv:dark};
const slab=(m,pts,w,h,y,o={})=>{const s=new T.Shape();pts.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:1});g.rotateX(-PI/2);g.rotateY(-PI/2);g.translate(0,y,0);m.add(g,{...u,...o})};
export function turretX(k){const m=new Mesh3();
 if(k==='spg'){slab(m,[[-1.9,-1.35],[-1.9,1.35],[.5,1.35],[1.35,.95],[1.35,-.95],[.5,-1.35]],0,1.25,.08);m.box(2.1,.75,.5,{...u,p:[0,.75,-2.2]}).cyl(.32,.36,.2,12,{...u,p:[-.65,1.5,-.2]}).cyl(.28,.3,.14,12,{...u,p:[.6,1.46,-.5]});m.box(.9,.7,.5,{...u,p:[0,.72,1.4]});for(const s of [-1,1]){m.box(.08,.5,1.3,{...u,p:[s*1.46,.7,-.6]});for(let i=0;i<4;i++)m.cyl(.055,.055,.28,6,{...d,p:[s*1.2,1.25,.55+i*.12],r:[1.1,0,s*-.5]});m.box(.06,.06,1.2,{...d,p:[s*1.38,1.38,-1.0]})}m.cyl(.018,.026,2.4,5,{...d,p:[-1.0,2.4,-1.5],r:[-.12,0,.08]}).box(.08,.12,.5,{...d,p:[-.65,1.7,.05]}).cyl(.025,.025,.8,6,{...d,p:[-.65,1.72,.55],r:[PI/2,0,0]})}
 else{slab(m,[[-1.2,-.62],[-1.2,.62],[.4,.62],[1.0,.35],[1.0,-.35],[.4,-.62]],0,.85,.08);m.cyl(.26,.3,.14,10,{...u,p:[-.2,1.05,-.2]});
  for(const s of [-1,1])m.box(.42,.5,1.5,{...u,p:[s*.92,.55,.1]}).box(.3,.3,.5,{...u,p:[s*.92,.2,-.3]});
  // the dish that looks for them, and the small one that follows
  m.cyl(.07,.09,.7,7,{...d,p:[0,1.35,-1.1]});m.box(1.7,.62,.10,{...u,p:[0,1.95,-1.1],r:[-.18,0,0]});for(let i=-3;i<=3;i++)m.box(.035,.62,.05,{...d,p:[i*.24,1.95,-1.03],r:[-.18,0,0]});m.cyl(.36,.12,.18,14,{...u,p:[0,.72,1.1],r:[PI/2,0,0]}).cyl(.03,.03,.4,5,{...d,p:[0,.72,1.3],r:[PI/2,0,0]})}
 return m.make()}
export function barrelX(k){const m=new Mesh3(),o={r:[PI/2,0,0],...u};if(k==='spg')m.cyl(.11,.15,4.6,12,{...o,p:[0,0,2.3]}).cyl(.17,.17,.5,12,{...o,p:[0,0,2.6]}).cyl(.2,.2,.42,12,{...o,p:[0,0,4.65]}).box(.46,.12,.3,{...u,p:[0,0,4.6]}).cyl(.2,.24,1.0,12,{...o,p:[0,0,.5]});
 else for(const s of [-1,1]){m.cyl(.05,.075,2.3,8,{...o,p:[s*.92,0,1.3]}).cyl(.085,.085,.3,8,{...o,p:[s*.92,0,2.45]}).cyl(.1,.1,.5,8,{...o,p:[s*.92,0,.35]})}return m.make()}
