// A second lens for the same simulation. Only friendly units can be followed.
import {T} from './kit.js?v=10';
import {clamp} from './world.js?v=10';

function sky(v){
 const m=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{panorama:{value:null},sun:v.u.sunDir,air:v.u.skyc,ready:{value:0}},
  vertexShader:`varying vec3 rd;
   void main(){rd=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 rd;uniform sampler2D panorama;uniform vec3 sun,air;uniform float ready;
   void main(){
    vec3 d=normalize(rd);
    float az=atan(d.x*sun.z-d.z*sun.x,d.x*sun.x+d.z*sun.z);
    float y=asin(clamp(d.y,-1.,1.));
    vec2 uv=vec2(.5+.49*sin(az),.115+y*1.23);
    vec3 c=texture2D(panorama,clamp(uv,.001,.999)).rgb;
    float l=dot(c,vec3(.299,.587,.114));
    ${v.light==='night'?'c=vec3(.045,.085,.17)*l;':v.light==='storm'?'c=mix(c,vec3(l),.86)*vec3(.59,.68,.77);':v.light==='day'?'c=mix(c,vec3(l),.45)*vec3(.91,1.07,1.22)+vec3(.075,.104,.15);':'c*=vec3(1.62,1.02,.67);'}
    vec3 horizon=mix(air,c,ready*smoothstep(-.085,.046,y));
    gl_FragColor=vec4(horizon,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const dome=new T.Mesh(new T.SphereGeometry(470,42,22),m);
 dome.frustumCulled=false;dome.renderOrder=9;
 const tex=new T.TextureLoader().load(new URL('skyline.webp?v=8',import.meta.url).href,t=>{
  t.colorSpace=T.SRGBColorSpace;
  m.uniforms.panorama.value=t;m.uniforms.ready.value=1;
 });
 
 v.s.add(dome);dome.userData.sky=tex;return dome;
}

export function follow(v,ids){
 const g=v.g;
 const active=m=>m.s===v.side&&m.st==='ok'&&m.b<0&&!(m.air>0);
 const armor=g.veh.find(o=>o.s===v.side&&ids.has(o.id)&&o.hp>0);
 const actor=armor||g.men.find(m=>active(m)&&ids.has(m.q))||g.men.find(active)||g.veh.find(o=>o.s===v.side&&o.hp>0);
 if(!actor)return false;
 const tank=!!actor.kind,sign=v.side?-1:1;
 v.dome??=sky(v);v.dome.visible=true;
 v.shot={id:actor.id,tank,angle:(actor.f??sign*Math.PI/2)-.42,raise:.0,
  range:tank?9.6:4.55,x:actor.x,z:actor.z,y:0,save:[v.zoom,v.zt,v.yaw,v.f.x,v.f.z]};
 v.goal=v.glide=v.pv=null;
 v.zoom=v.zt=16;
 return true;
}
export function release(v){
 if(!v?.shot)return;
 [v.zoom,v.zt,v.yaw,v.f.x,v.f.z]=v.shot.save;v.shot=null;v.dome.visible=false;v.ring.m.visible=true;
 v.place();
}
export function track(v,dt){
 const s=v.shot,g=v.g;
 const subject=(s.tank?g.veh:g.men).find(m=>m.s===v.side&&m.id===s.id);
 if(!subject||subject.hp<=0||(!s.tank&&(subject.st!=='ok'||subject.b>=0||subject.air>0)))return false;
 const p=(s.tank?v.vr:v.mv).get(s.id)||subject;
 const k=1-Math.exp(-dt*13);
 s.x+=(p.x-s.x)*k;s.z+=(p.z-s.z)*k;s.y+=((p.y??p.y0??0)-s.y)*k;
 v.f.x=s.x;v.f.z=s.z;v.yaw=s.angle;v.ring.m.visible=false;
 return true;
}
export function lens(v,shake){
 const s=v.shot,c=v.cam;
 const dx=Math.sin(s.angle),dz=Math.cos(s.angle),dist=s.range;
 const shoulder=s.tank?.45:.32;
 const x=s.x-dx*dist+dz*shoulder,z=s.z-dz*dist-dx*shoulder;
 const eye=(s.tank?2.85:1.84)+s.raise+Math.max(-.56,s.y);
 let lift=0;
 for(const b of v.w.blds){
  if(b.hp<=0)continue;
  if(x>b.x-.65&&x<b.x+b.a+.65&&z>b.z-.65&&z<b.z+b.b+.65)lift=Math.max(lift,b.h+2.6-eye);
 }
 // Keep the lens above nearby parked vehicles.
 for(const p of v.w.props)if(p.on&&p.t==='car'&&Math.hypot(x-p.x,z-p.z)<2.45)lift=Math.max(lift,2.25-eye);
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const j=reduced?0:Math.min(.075,shake*.13);
 c.position.set(x+j*Math.sin(v.time*71),Math.max(1.1,eye+lift)+j*Math.cos(v.time*63),z);
 c.fov=v.vw<v.vh?52:39;c.near=.13;
 c.lookAt(s.x+dx*1.3,Math.max(.05,s.y+(s.tank?1.25:1.15)),s.z+dz*1.3);
 c.updateProjectionMatrix();c.updateMatrixWorld();
 v.dome.position.copy(c.position);
 v.s.fog.near=4;v.s.fog.far=v.light==='storm'?56:v.light==='night'?80:103;
 v.u.foc.value.set(s.x,s.y+1.2,s.z,s.tank?3.3:1.85);
}
