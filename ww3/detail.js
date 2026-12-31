// Scenery uses its own deterministic stream. No change to collision, pathfinding or replay seeds.
import {T,Pool,patch,rep} from './kit.js?v=5';
import {W,H,rng,ix,segD} from './world.js?v=5';

// Follow both bends and junctions. Encode tire grime and paint into the existing ground atlas.
export function lanes(ctx,roads,line){
 ctx.save();
 for(const road of roads)if(road.k==='a'){
  for(const side of [-1,1]){
   for(const y of [.63,2.18])line(ctx,road,side*y,.57,'rgb(0,0,105)');
   line(ctx,road,side*2.72,.12,'rgb(0,200,0)');
  }
  ctx.setLineDash([2.9,4.5]);ctx.lineCap='butt';
  line(ctx,road,0,.17,'rgb(0,248,0)');
  ctx.setLineDash([]);
 }
 ctx.restore();
}

// Irregular silhouettes beyond the play area. Taper into the river valley.
export function ridges(geo,river,desert){
 const p=geo.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),d=Math.max(-x,-z,x-W,z-H);
  if(d<36)continue;
  let bank=1;
  if(river)for(let j=1;j<river.length;j++){
   bank=Math.min(bank,Math.max(0,(segD(x,z,...river[j-1],...river[j])-10)/24));
  }
  const h=12+5*Math.sin(x*.072+z*.043)+3*Math.sin(z*.19-x*.16)+1.2*Math.cos(z*.27+x*.47);
  p.setY(i,bank*(d-36)**1.4*.0037*h*(desert?.65:1));
 }
 geo.computeVertexNormals();
}

export class Detail {
 constructor(view){
  this.v=view;
  const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
   vertexShader:`varying vec2 local;
    void main(){local=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 local;
    void main(){float r=dot(local,local);gl_FragColor=vec4(.009,.009,.012,.58*(1.-smoothstep(.02,1.,r)));}`
  });
  this.shadows=new Pool(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),material,384,{recv:false});
  view.s.add(this.shadows.m);
  if(view.q>0)this.margin();
 }
 begin(){
  const p=this.shadows;
  p.m.count=p.n=0;
  if(this.grass)this.grass.visible=this.v.zoom<100&&this.v.pd>=1;
 }
 shadow(x,y,z,angle,width,length){
  if(y<-.02||this.shadows.n>=this.shadows.max)return;
  this.shadows.add(x,.027,z,angle,width,1,length);
 }
 margin(){
  const v=this.v,w=v.w,random=rng(w.cfg.seed+461);
  const stone=new Pool(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({
   color:v.snow?0xabaea9:w.desert?0x937859:0x776e5e,roughness:.99,flatShading:true
  }),900);
  const posts=new Pool(new T.BoxGeometry(.13,.85,.12),new T.MeshStandardMaterial({roughness:.84}),170,{cast:true});
  const color=new T.Color(),patches=[];
  function free(x,z){
   return !onDeck(w,x,z)&&x>1&&x<W-1&&z>1&&z<H-1&&!w.block[ix(x,z)]&&!w.wet[ix(x,z)]&&w.td[(x*2|0)+(z*2|0)*W*2]>1.5;
  }
  for(const path of w.roads){
   let next=6;
   for(let j=1;j<path.length;j++){
    const [x,z]=path[j-1],dx=path[j][0]-x,dz=path[j][1]-z,L=Math.hypot(dx,dz);
    if(!L)continue;
    for(let m=0;m<L;m+=.72){
     const sign=random()<.5?-1:1,k=sign*((path.k==='a'?3:2.1)+random()*.88);
     const a=x+(dx*m-dz*k)/L,b=z+(dz*m+dx*k)/L;
     if(!free(a,b))continue;
     if(random()<.68)patches.push([a,b]);
     if(stone.n<(v.q>1?560:260)&&random()<.39){
      const r=.045+.145*random()**2;
      const i=stone.add(a,.009,b,random()*6,r*1.5,r*.68,r,.18);
      stone.m.setColorAt(i,color.setScalar(.48+random()*.74));
     }
    }
    if(path.k!=='a')continue;
    for(;next<L;next+=19)for(const sign of [-1,1]){
     const a=x+(dx*next-sign*dz*3.6)/L,b=z+(dz*next+sign*dx*3.6)/L;
     if(!free(a,b)||posts.n+3>posts.max||w.roads.some(q=>q!==path&&q.some((pt,i)=>i&&segD(a,b,...q[i-1],...pt)<5)))continue;
     for(const [y,h,c] of [[.33,.78,0xb3b3a5],[.71,.14,0x222826],[.80,.09,sign>0?0xd16d36:0xe5e3c0]]){
      const i=posts.add(a,y,b,-Math.atan2(dz,dx),1,h,1);
      posts.m.setColorAt(i,color.setHex(c));
     }
    }
    next-=L;
   }
  }
  v.s.add(stone.m,posts.m);
  // Curved blades with shaded roots and wind gusts, batched as one draw.
  for(const t of w.trees)for(let i=0;i<3;i++){
   const a=t.x+(random()-.5)*3,b=t.z+(random()-.5)*3;
   if(free(a,b))patches.push([a,b]);
  }
  const pos=[],cols=[],idx=[];
  const palette=v.snow?[0x897b65,0xb9ad99]:w.desert?[0x957848,0xc2a368]:
    v.bio==='autumn'?[0x786130,0xa98c4e]:[0x576132,0x97a65c];
  const tip=new T.Color(palette[1]);
  for(let j=0;j<Math.min(v.q>1?1250:650,patches.length);j++){
   const [x,z]=patches[Math.floor(j*patches.length/Math.min(v.q>1?1250:650,patches.length))];
   color.setHex(palette[0]).lerp(tip,random());
   const scale=.18+random()*.37;
   for(let i=0;i<(v.q>1?10:7);i++){
    const angle=random()*6.28,c=Math.cos(angle),s=Math.sin(angle),d=random()*.34;
    const h=scale*(.5+random()*.7),lean=h*(.14+random()*.75);
    const start=pos.length/3;
    for(const [y,width,light] of [[0,-.019,.26],[0,.019,.26],[.62,-.012,.87],[.62,.012,.87],[1,0,1.48]]){
     const r=d+lean*y*y;
     pos.push(x+c*r-s*width,y*h-.012,z+s*r+c*width);
     cols.push(color.r*light,color.g*light,color.b*light);
    }
    idx.push(start,start+1,start+2,start+1,start+3,start+2,start+2,start+3,start+4);
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  g.setIndex(idx);
  const mat=patch(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'verge',s=>{
   Object.assign(s.uniforms,v.u);
   s.vertexShader='uniform float time,zk;uniform vec2 wh;uniform sampler2D sdf;\n'+s.vertexShader;
   s.vertexShader=rep(s.vertexShader,'#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);');
   s.vertexShader=rep(s.vertexShader,'#include <begin_vertex>',`#include <begin_vertex>
    float gust=sin(time*1.9+position.x*.72+position.z*.37)+.42*sin(time*4.1+position.z*2.);
    transformed.xz+=vec2(.36,.11)*position.y*position.y*(gust+.65);
    transformed.y*=smoothstep(.38,.74,zk)*smoothstep(.25,.39,texture2D(sdf,position.xz/wh).r);`);
   s.fragmentShader=rep(s.fragmentShader,'#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
  });
  this.grass=new T.Mesh(g,mat);this.grass.receiveShadow=true;v.s.add(this.grass);
 }
}

// Combine fittings with the original hull/turret. One material and no extra draw calls.
// Keep moving parts with their parent so recoil and turret rotation still work.
import {Mesh3} from './models.js?v=5';
export function dressArmor(parts,kind,side){
 const tank=kind==='tank',east=side==='ru',h=new Mesh3().add(parts[0]),t=new Mesh3().add(parts[1]);
 const plate={uv:v=>[(802+v.x*68+v.y*11)/1024,(88+v.z*18)/1024]};
 const steel={uv:()=>[.035,.165]},rubber={uv:()=>[.02,.268]};
 const L=tank?(east?3.25:3.45):3.2;
 const y=east?1.24:tank?1.42:1.72;
 const half=tank?(east?1.72:1.75):1.5;
 for(const s of [-1,1]){
  // Segmented skirts, hinges, hubs, tread pads and corner fittings.
  const x=half*s;
  for(let i=0;i<9;i++){
   const z=(i-4)*L*.18;
   h.box(.12,.31,L*.172,{...plate,p:[x+s*(east&&tank?.23:.09),east?.97:1.12,z],r:[0,0,s*.1]});
   h.box(.085,.07,.17,{...steel,p:[x+s*(east&&tank?.30:.16),east?1.07:1.22,z]});
  }
  for(let i=0;i<26;i++){
   h.box(.51,.095,.157,{...steel,p:[x-s*.24,.084,(i-12.5)*L*.065]});
  }
  for(let j=0;j<(tank?7:6);j++){
   const z=-L+.85+j*(2*L-1.75)/(tank?6:5);
   h.cyl(.138,.138,.08,9,{...plate,p:[x+s*.059,.445,z],r:[0,0,Math.PI/2]});
  }
  for(let i=0;i<6;i++)h.box(.61,.054,.039,{...rubber,p:[.63*s,y+.071,-L+.65+i*.107]});
  if(!tank)continue;
  // Split side plates and spaced stowage baskets.
  if(!east)for(let j=0;j<5;j++){
   const z=.29-j*.295;
   t.box(.22,.39,.277,{...plate,p:[1.34*s,.49,z],r:[0,0,s*.27]});
   t.box(.08,.075,.095,{...steel,p:[1.447*s,.49,z]});
  }
  for(let j=0;j<4;j++)t.box(.04,.41,.04,{...steel,p:[1.28*s,.43,-1.1-j*.32]});
  for(const height of [.29,.59])t.box(.042,.052,1.04,{...steel,p:[1.28*s,height,-1.58]});
  t.box(.51,.061,1.08,{...plate,p:[1.05*s,.23,-1.57]});
  // Rolled canvas and two straps in each rack.
  const roll={r:[Math.PI/2,0,0]};
  t.cyl(.208,.203,.84,10,{...plate,...roll,p:[1.065*s,.48,-1.58]});
  for(const z of [-1.31,-1.84])t.cyl(.217,.215,.07,10,{...rubber,...roll,p:[1.065*s,.48,z]});
 }
 if(tank&&!east){
  for(const x of [-.55,.55]){
   t.add(new T.TorusGeometry(.277,.025,5,14),{...steel,p:[x,.933,x<0?-.25:-.1],r:[1.57,0,0]});
   for(const dx of [-.085,.085])t.box(.035,.089,.038,{...steel,p:[x+dx,.97,-.19]});
   t.box(.206,.03,.041,{...steel,p:[x,1.02,-.19]});
  }
  t.box(.4,.31,.37,{...plate,p:[.88,.91,.31]});
  t.box(.27,.16,.067,{...rubber,p:[.88,.93,.5]});
  t.box(.49,.044,.48,{...plate,p:[.88,1.08,.32]});
 }
 return [h.make(),t.make(),parts[2]];
}
export function onRoad(w,x,z){
 return onDeck(w,x,z)||w.roads.some(path=>path.some((v,i)=>i&&segD(x,z,...path[i-1],...v)<(path.k==='a'?3.25:1.85)));
}

export function onDeck(w,x,z){
 return w.bridges.some(b=>{
  const dx=x-b.x,dz=z-b.z,c=Math.cos(b.a),s=Math.sin(b.a);
  return Math.abs(dx*c+dz*s)<b.l+.82&&Math.abs(dz*c-dx*s)<b.w+.24;
 });
}
