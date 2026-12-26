// The violence of it: turrets that fly off, fire that jets from a hatch, columns of black smoke, flares, a gunship worth fearing.
import {T} from './kit.js?v=p25';
import {Mesh3,loft,rbox} from './models.js?v=p25';
import {clamp,hyp} from './world.js?v=p25';
const PI=Math.PI,R=Math.random,px=(x,y)=>[x/1024,1-y/1024],skin=(v,n)=>px(620+((v.x*70+v.y*41+90)%380+380)%380,860+((v.z*22+v.y*17+70)%150+150)%150),dk=()=>px(30,860),gl=()=>px(26,752);
/* a tube along z through rings [z, half width, half height, height] */
const tube=(m,l,uv,seg=14)=>m.add(loft(l.map(([z,a,b,y=0,x=0])=>[z,a,b,x,-y]),seg),{r:[PI/2,0,0],uv});
/* two men in a stepped cockpit, stub wings full of rockets, a cannon under the nose */
export function gunship(){const m=new Mesh3(),b=(x,y,z,p,r,uv=skin,c=.2)=>m.add(rbox(x,y,z,c),{p,r:r||[0,0,0],uv,o:'YXZ'});
 tube(m,[[4.55,.10,.09,-.42],[4.3,.30,.26,-.38],[3.7,.50,.44,-.24],[2.7,.62,.66,-.02],[1.5,.72,.84,.16],[.2,.76,.90,.22],[-1.0,.74,.84,.26],[-2.0,.56,.60,.40],[-2.8,.34,.38,.62],[-4.4,.22,.26,.84],[-5.7,.13,.18,1.0]],skin,18);
 for(const [z,y,a,c,l] of [[3.05,.36,.40,.42,.72],[1.75,.84,.44,.44,.78]]){m.ball(1,16,10,{p:[0,y,z],s:[a,c,l],uv:gl});for(const q of [-.34,.05,.42])m.add(new T.TorusGeometry(1.012,.045,5,18,PI),{p:[0,y,z+q*l],s:[a*Math.sqrt(1-q*q),c*Math.sqrt(1-q*q),.6],uv:skin});b(.05,.05,l*1.86,[0,y+c*.98,z],null,skin)}
 for(const s of [-1,1]){tube(m,[[1.30,.18,.18,1.02,s*.44],[1.05,.29,.29,1.02,s*.44],[-.6,.30,.31,1.02,s*.44],[-1.35,.20,.22,.98,s*.46]],skin,12);m.ball(.21,10,8,{p:[s*.44,1.02,1.34],uv:dk});b(.26,.24,.46,[s*.70,1.00,-1.0],[0,s*.55,0],dk);b(.30,.20,.42,[s*.98,.98,-1.34],[0,s*.6,.0],dk);
  b(1.95,.085,.84,[s*1.62,.08,-.05],[0,0,s*-.16]);b(.06,.30,.70,[s*1.25,-.10,-.02]);b(.06,.30,.70,[s*2.05,-.24,-.02]);
  for(const [x,y] of [[1.25,-.36],[2.05,-.50]]){m.cyl(.215,.215,1.25,14,{p:[s*x,y,.05],r:[PI/2,0,0],uv:skin}).cyl(.13,.215,.20,14,{p:[s*x,y,-.67],r:[-PI/2,0,0],uv:dk}).cyl(.195,.195,.03,14,{p:[s*x,y,.685],r:[PI/2,0,0],uv:dk});for(let i=0;i<7;i++){const a=i*PI/3;m.cyl(.045,.045,.05,7,{p:[s*x+(i?Math.cos(a)*.125:0),y+(i?Math.sin(a)*.125:0),.70],r:[PI/2,0,0],uv:gl})}}
  for(let i=0;i<4;i++)m.cyl(.055,.055,1.15,8,{p:[s*(2.52+(i%2)*.13),-.23-(i>>1)*.13,.12],r:[PI/2,0,0],uv:dk});b(.05,.34,.10,[s*2.58,-.16,.1]);
  b(1.05,.05,.42,[s*.62,1.05,-5.15],[0,s*-.12,0]);m.cyl(.05,.06,.72,8,{p:[s*.62,-.72,1.55],r:[0,0,s*.35],uv:dk}).cyl(.21,.21,.16,14,{p:[s*.80,-1.02,1.55],r:[0,0,PI/2],uv:dk});
  b(.14,.24,.34,[s*.40,.86,-2.3],null,dk);b(.02,.5,1.1,[s*.735,.05,.9],null,skin);b(.16,.13,.42,[s*.62,-.28,2.6],null,dk)}
 b(.11,1.45,.80,[0,1.62,-5.65],[-.52,0,0]);b(.09,.42,.55,[0,.68,-5.35],[.4,0,0]);m.cyl(.04,.05,.5,7,{p:[0,.45,-5.35],r:[.3,0,0],uv:dk}).cyl(.13,.13,.10,10,{p:[0,.24,-5.42],r:[0,0,PI/2],uv:dk});
 m.cyl(.16,.30,.52,12,{p:[0,1.42,0],uv:dk}).cyl(.34,.34,.13,14,{p:[0,1.70,0],uv:dk}).ball(.20,10,7,{p:[0,1.80,0],uv:dk});b(.52,.30,1.7,[0,1.20,-.05]);
 m.ball(.25,12,9,{p:[0,-.72,3.35],uv:dk}).cyl(.045,.055,1.35,9,{p:[.0,-.80,4.05],r:[PI/2-.05,0,0],uv:dk}).cyl(.075,.075,.16,9,{p:[0,-.835,4.66],r:[PI/2-.05,0,0],uv:dk});m.ball(.19,12,9,{p:[0,-.34,4.36],uv:gl});m.cyl(.012,.02,.95,5,{p:[.22,-.22,4.85],r:[PI/2,0,0],uv:dk});
 for(let i=0;i<4;i++)m.cyl(.006,.006,.55,4,{p:[-.12+i*.08,.86,-3.2-i*.4],r:[-.6,0,0],uv:dk});return m.make()}
export class Fury{
 constructor(v){this.v=v;this.jets=[];this.toss=[];this.fl=[];this.t0=0;this.hz=0}
 /* ammunition burning inside: fire out of the hatches, sparks, a second bang */
 cook(x,z,big){const v=this.v;if(v.w.cfg.biome==='hood'&&!big)return;this.jets.push({x,z,y:big?1.6:1.2,t:big?2.6+R()*1.6:1.1,k:big?1:.55,w:.12,b:big&&R()<.7?.7+R():9});if(this.jets.length>7)this.jets.shift()}
 /* the turret goes up on its own and comes down beside the hull */
 turret(U,G){const p=U.position.clone(),r=U.rotation.clone();this.toss.push({U,G,p,r,t:0,l:1.75+R()*.3,h:7+R()*3.5,s:(R()<.5?-1:1)*(5+R()*5)});U.position.set(0,1.3,0)}
 flare(x,y,z,vx,vz,n=4){for(let i=0;i<n;i++){const a=(i%2?1:-1)*(.9+R()*.7),b=Math.atan2(vx,vz)+PI+a,s=6+R()*4;this.fl.push({x,y:y-.6,z,vx:Math.sin(b)*s+vx*.3,vz:Math.cos(b)*s+vz*.3,vy:1.5+R()*2,t:-i*.09,l:2.1+R()*.7})}if(this.fl.length>40)this.fl.splice(0,this.fl.length-40)}
 tick(dt,time){const v=this.v,q=v.q,S=v.sh.smoke,full=S.l.length/S.n,D=v.w.desert;
  this.jets=this.jets.filter(j=>{j.t-=dt;j.w-=dt;j.b-=dt;if(j.b<0){j.b=99;v.gl(j.x,j.y+.5,j.z,8*j.k,.12);v.spark(j.x,j.y+.6,j.z,22,9);v.shakeT=Math.min(1,v.shakeT+.12);v.p('fire',j.x,j.y+.6,j.z,3.4,.6,{f0:0,f1:14})}if(j.w<0){j.w=.035;const k=j.k*clamp(j.t*1.6,.3,1);v.p('fire',j.x+(R()-.5)*.4,j.y+.2,j.z+(R()-.5)*.4,.8*k,.42+R()*.18,{g:2.4*k,vy:15*k+R()*5,vx:(R()-.5)*1.4,vz:(R()-.5)*1.4,f0:3,f1:24,c:[1.5,1.15,.8]});if(R()<.55)v.spark(j.x,j.y+.8,j.z,2,7*k);if(R()<.35&&full<.8)v.p('smoke',j.x,j.y+3+R()*3,j.z,1.4,3.6,{g:2.6,vy:4,vx:1+R(),a:.8,c:[.10,.09,.085]});if(R()<.4)v.gl(j.x,j.y+1,j.z,3.4*k,.05)}return j.t>0});
  this.toss=this.toss.filter(o=>{o.t+=dt;const k=Math.min(1,o.t/o.l),U=o.U;U.position.set(o.p.x*k,1.3+(o.p.y-1.3)*k+Math.sin(k*PI)*o.h*(1-k*.25),o.p.z*k);U.rotation.set(o.r.x*k+(1-k)*o.s*o.t*.55,o.r.y*k+o.s*(1-k)*o.t*.3,o.r.z*k+(1-k)*o.s*o.t*.4);const w=o.w||=new T.Vector3();U.getWorldPosition(w);if(k<.9&&R()<.7){v.p('fire',w.x,w.y,w.z,.9,.35,{f0:4,f1:22});if(full<.8)v.p('smoke',w.x,w.y,w.z,.8,1.9,{g:1.6,a:.7,c:[.12,.11,.10]})}if(k>=1){U.rotation.copy(o.r);U.position.copy(o.p);v.spark(w.x,.4,w.z,14,5);for(let i=0;i<9;i++){const a=i*.7;v.p('smoke',w.x+Math.cos(a),.3,w.z+Math.sin(a),.8,1.6,{g:1.9,vx:Math.cos(a)*4,vz:Math.sin(a)*4,vy:.4,a:.5,c:v.dust})}v.shakeT=Math.min(1,v.shakeT+.2);return false}return true});
  this.fl=this.fl.filter(f=>{f.t+=dt;if(f.t<0)return true;f.vy-=5.5*dt;f.vx*=1-dt*.9;f.vz*=1-dt*.9;f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;if(f.y<.2){f.y=.2;f.vy=0}f.n=(f.n||0)-dt;if(f.n<0){f.n=.045;v.gl(f.x,f.y,f.z,1.5+R()*.5,.07);v.p('fire',f.x,f.y,f.z,.34,.2,{f0:0,f1:8,c:[2.4,1.9,1.5]});if(full<.85)v.p('smoke',f.x,f.y,f.z,.30,1.3,{g:1.1,vy:.25,a:.34,c:[.93,.93,.95]})}return f.t<f.l});
  // what burns sends up a column you can see from the other end of the map; wind bends it
  if((this.t0-=dt)<0){this.t0=q>1?.16:.26;const l=v.fires.filter(f=>f.k>=.8&&f.t>4&&!f.keep&&!f.barrel);if(l.length&&full<.72){const f=l[(this.i=(this.i||0)+1)%l.length];v.p('smoke',f.x+(R()-.5),f.y+2.2,f.z+(R()-.5),1.5*f.k,7.5+R()*2.5,{g:3.4,vx:1.5+R()*.8,vz:.6+R()*.5,vy:2.7+R()*1.1,a:.72,c:[.085,.08,.078],vr:(R()-.5)*.25});if(v.zoom<60&&R()<.6)v.p('fire',f.x+(R()-.5)*1.2,f.y+1+R(),f.z+(R()-.5)*1.2,.07,1.5+R(),{vy:2.4+R()*2,vx:1+R(),vz:(R()-.5)*2,f0:0,f1:4,c:[3,1.6,.6]})}}
  // the air is never clean here
  if((this.hz-=dt)<0&&q>0){this.hz=v.hood?2.4:1.15;if(full<.55){const a=R()*6.3,d=R()*Math.min(70,v.zoom*1.2+8),s=6+R()*5;v.p('smoke',v.f.x+Math.cos(a)*d,1.6+R()*1.5,v.f.z+Math.sin(a)*d,s,10+R()*5,{g:.7,vx:.9+R()*.5,vz:.35,vy:.05,a:v.hood?.05:v.light==='storm'?.17:D?.12:.10,c:v.hood?[.5,.52,.6]:D?[1,.86,.66]:[.80,.79,.77],vr:.03})}}}}
