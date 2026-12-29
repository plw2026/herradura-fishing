// Metres, seconds. Only the host advances the ball in an online match.
export const X=13,Z=8,G=3.48,H=3.95,B=.94,DT=1/100,DURATION=90,MAX=3;
export const names=['Enzo','Mathias','Camila','Amanda','Snyder','Sofi','Nico','Kiara','Leo'];
export const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const mix=(a,b,k)=>a+(b-a)*k;
const angle=t=>Math.atan2(Math.sin(t),Math.cos(t));
const dir=i=>i%2?-1:1;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function createGame(cfg){
 const kids=[...cfg.ids];
 if(cfg.squad)for(let j=0;j<2;j++)kids.push(names.findIndex((_,i)=>!kids.includes(i)));
 const riders=kids.map((id,i)=>({id,i,team:i%2,auto:i>=2||i===1&&cfg.mode==='solo',goals:0,shots:0,saves:0}));
 const game={riders,score:[0,0],time:DURATION,phase:'kickoff',delay:2.6,ot:false,goal:-1,scorer:-1,hard:cfg.hard,seq:0,elapsed:0,stage:0,last:-1};
 reset(game);
 return game;
}
function reset(g){
 g.ball={x:0,z:0,y:B,vx:0,vz:0,vy:0,rx:0,rz:0,hot:0};
 g.riders.forEach((p,i)=>Object.assign(p,{x:-dir(i)*(i>1?9.4:6.3),z:i>1?dir(i)*2.6:-dir(i)*.22,
  vx:0,vz:0,face:dir(i)*Math.PI/2,lean:0,boost:0,charge:1,hit:0,impact:0,brain:0,cmd:{},down:false,turn:0}));
 g.last=-1;g.quiet=0;g.stage++;g.kicktime=0;
}
export function bot(g,p){
 const b=g.ball,s=dir(p.i),d=dist(p,b),support=p.i>1;
 const leader=g.riders[p.team],team=g.riders[p.team+2];
 const shield=support&&((b.x*s>-4&&dist(leader,b)<d+3)||b.x*s>3.5);
 const watch=team&&!support&&b.x*s<-5&&dist(team,b)+1<d;
 const hard=g.hard&&!support;
 let x=b.x+clamp(b.vx*.13,-1.9,1.9),z=b.z+clamp(b.vz*.13,-1.9,1.9);
 const ahead=(x-p.x)*s;
 if(shield){x=s*Math.min(-3,b.x*s-6);z=clamp(b.z*.76,-4.4,4.4)}
 else if(watch){x=-s*2;z=b.z>0?-2:2}
 else if(ahead<-.6&&b.x*s>-10.4){
  x-=s*2.45;
  if(Math.abs(p.z-b.z)<1.75||Math.abs(p.x-b.x)>1.3)z+=b.z>0?-2.24:2.24;
 }else if(d>3.5){x-=s*1.24;z+=.1*b.z}
 const dx=clamp(x,-X+.9,X-.9)-p.x,dz=clamp(z,-Z+.82,Z-.82)-p.z;
 const len=Math.max(1.1,Math.hypot(dx,dz)),k=hard?.88:support?.66:.56;
 return {x:dx/len*k,z:dz/len*k,boost:!!(hard&&p.charge>=1&&ahead>1.3&&d<4.7&&Math.abs(dz)<1.7&&g.kicktime>1.65)};
}
// Aim help for people: steering toward the ball bends the line a little so the rider arrives behind it, facing the other goal.
export function steerHelp(g,p,x,z){
 const v=Math.hypot(x,z);if(v<.3)return [x,z];
 const b=g.ball,s=dir(p.i),dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz)||1;
 if(d>7||(x*dx+z*dz)/(v*d)<.55||dx*s<-.4)return [x,z];
 const gx=X*s-b.x,gz=clamp(b.z*.21,-1.7,1.7)-b.z,gl=Math.hypot(gx,gz)||1;
 const tx=b.x-gx/gl*(B+1.05)-p.x,tz=b.z-gz/gl*(B+1.05)-p.z,tl=Math.hypot(tx,tz)||1;
 const w=.55*clamp((d-1.4)/2.2,0,1)*clamp((7-d)/2.5,0,1);
 const nx=mix(x/v,tx/tl,w),nz=mix(z/v,tz/tl,w),nl=Math.hypot(nx,nz)||1;
 return [nx/nl*v,nz/nl*v];
}
function move(g,p,cmd,dt,emit){
 if(p.auto){
  p.brain-=dt;
  if(p.brain<=0){p.cmd=bot(g,p);p.brain=g.hard?.13:.29}
  cmd=p.cmd;
 }
 let {x=0,z=0,boost=false}=cmd||{};
 const mag=Math.max(1,Math.hypot(x,z));x/=mag;z/=mag;
 if(!p.auto&&!p.boost)[x,z]=steerHelp(g,p,x,z);
 p.charge=Math.min(1,p.charge+dt/2.65);
 p.hit=Math.max(0,p.hit-dt);p.impact=Math.max(0,p.impact-dt*4.8);
 p.boost=Math.max(0,p.boost-dt);
 if(boost&&!p.down&&p.charge>=.999){
  const dx=g.ball.x-p.x,dz=g.ball.z-p.z,d=Math.hypot(dx,dz)||1;
  if(Math.hypot(x,z)<.18||(d<4.3&&(x*dx+z*dz)/d>.44)){x=dx/d;z=dz/d}
  const l=Math.hypot(x,z)||1;p.bx=x/l;p.bz=z/l;
  p.charge=0;p.boost=.38;emit('boost',p.i);
 }
 p.down=boost;
 if(p.boost){x=p.bx;z=p.bz}
 const speed=p.boost?16.5:8.85;
 const v=Math.hypot(x,z);
 const target=Math.atan2(x,z);
 const diff=v>.04?angle(target-p.face):0;
 const rotation=clamp(diff,-dt*10,dt*10);
 p.face=angle(p.face+rotation);
 p.lean=mix(p.lean,clamp(-diff*.87,-.49,.49),dt*10);
 const k=1-Math.exp(-dt*(p.boost?23:v>.05?8.4:7));
 p.vx=mix(p.vx,x*speed,k);p.vz=mix(p.vz,z*speed,k);
 p.x+=p.vx*dt;p.z+=p.vz*dt;
}
function bounds(p){
 const u=X-.72,v=Z-.72;
 if(Math.abs(p.x)>u){p.x=clamp(p.x,-u,u);p.vx*=-.2}
 if(Math.abs(p.z)>v){p.z=clamp(p.z,-v,v);p.vz*=-.2}
}
function bikeCollision(p,q){
 let dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);
 if(d>1.66)return;
 if(d<.001){d=1;dx=0;dz=1}
 const nx=dx/d,nz=dz/d,fix=(1.66-d)*.5;
 p.x+=nx*fix;p.z+=nz*fix;q.x-=nx*fix;q.z-=nz*fix;
 const dv=Math.min(0,(p.vx-q.vx)*nx+(p.vz-q.vz)*nz)*.58;
 p.vx-=nx*dv;p.vz-=nz*dv;q.vx+=nx*dv;q.vz+=nz*dv;
}
function kick(g,p,emit){
 const b=g.ball,d=dist(p,b)||.0001;
 if(d>B+1.18||b.y>2.42)return;
 const dx=(b.x-p.x)/d,dz=(b.z-p.z)/d;
 const reach=.77+B+.36*Math.abs(dx*Math.sin(p.face)+dz*Math.cos(p.face));
 if(d>=reach)return;
 const towards=p.vx*dx+p.vz*dz;
 const v=towards-b.vx*dx-b.vz*dz;
 const s=dir(p.i);
 const pinned=(Math.abs(b.z)>Z-B-.22&&dz*b.z>0)||(Math.abs(b.x)>X-B-.22&&dx*b.x>0);
 const correction=(reach-d)*(pinned?.14:.85);
 b.x+=dx*correction;b.z+=dz*correction;
 p.x-=dx*(reach-d-correction);p.z-=dz*(reach-d-correction);
 if(p.hit||v<.18&&towards<.4)return;
 if(Math.hypot(p.vx,p.vz)<1.05&&!p.boost){
  b.vx+=1.44*v*dx;b.vz+=1.44*v*dz;p.hit=.12;p.impact=.74;
  emit('wall');return;
 }
 const save=s*b.x<-8&&s*b.vx<-3;
 if(save)p.saves++;
 const force=!!p.boost&&dx*s>-.5;
 let ax=dx,az=dz;
 // Help a rider lining up a forward strike. Side hits and bank shots keep their own angles.
 if(dx*s>.10&&towards>1.1){
  const tx=X*s-b.x,tz=clamp(b.z*.21,-1.7,1.7)-b.z,range=Math.hypot(tx,tz)||1;
  const assist=force?.84:p.auto?(g.hard?.61:.33):.78;
  ax=mix(dx,tx/range,assist);az=mix(dz,tz/range,assist);
 }
 if(p.auto&&ax*s<-.3&&b.x*s<0){ax=-s*.19;az=b.z>0?1:-1}
 if(pinned&&Math.abs(b.z)>Z-B-.22){ax=Math.abs(ax)<.4?s*.82:ax;az=-Math.sign(b.z)*.62}
 if(pinned&&Math.abs(b.x)>X-B-.22&&Math.abs(b.z)>G-B){az=-Math.sign(b.z)*.85;ax=-Math.sign(b.x)*.38}
 const norm=Math.hypot(ax,az)||1,power=force?21.7:clamp(3.6+Math.max(0,towards)*1.39+v*.15,5,17);
 b.vx=ax/norm*power;b.vz=az/norm*power;b.vy=force?5.35:Math.min(3.4,power*.17);
 b.hot=force?.87:.3;p.impact=1;p.hit=.22;p.shots++;p.boost=0;
 p.vx*=.59;p.vz*=.59;
 g.last=p.i;g.quiet=0;emit(save?'save':force?'smash':'hit',p.i);
}
function score(g,side,emit){
 g.score[side]++;g.goal=side;
 g.scorer=g.riders[g.last]?.team===side?g.last:-1;
 if(g.scorer>=0)g.riders[g.scorer].goals++;
 g.phase='goal';g.delay=3.35;g.seq++;emit('goal',side);
}
function ballStep(g,dt,emit){
 const b=g.ball;
 b.hot=Math.max(0,b.hot-dt);b.vy-=17*dt;b.y+=b.vy*dt;
 if(b.y<B){b.y=B;b.vy=b.vy<-.99?-b.vy*.47:0}
 let friction=Math.exp(-(b.y>B+.01?.15:.68)*dt);
 b.vx*=friction;b.vz*=friction;
 b.x+=b.vx*dt;b.z+=b.vz*dt;b.rx+=b.vz/B*dt;b.rz-=b.vx/B*dt;
 if(Math.abs(b.z)>Z-B){b.z=Math.sign(b.z)*(Z-B);b.vz=-Math.sign(b.z)*Math.abs(b.vz)*.8;if(Math.abs(b.vz)>2)emit('wall')}
 if(Math.abs(b.x)>X-B-.17){
  const sign=b.x>0?1:-1,side=sign>0?0:1;
  // The post and bar contacts are resolved before the goal-line test.
  for(const post of [-G,G]){
   const dx=b.x-sign*X,dz=b.z-post,d=Math.hypot(dx,dz);
   if(d<B+.1&&d>.0001){
    const nx=dx/d,nz=dz/d,incoming=b.vx*nx+b.vz*nz;
    b.x+=nx*(B+.1-d);b.z+=nz*(B+.1-d);
    if(incoming<0){b.vx-=1.83*incoming*nx;b.vz-=1.83*incoming*nz;emit('post')}
   }
  }
  if(Math.abs(b.z)>=G||b.y+B>=H){
   b.x=sign*(X-B);b.vx=-sign*Math.abs(b.vx)*.82;emit('wall');
  }else if(b.x*sign>=X+B){score(g,side,emit);return}
  else if(b.x*sign>X+.03&&b.vx*sign<1.6)b.vx=sign*1.6;
 }
 const r=1.66,dx=Math.max(0,Math.abs(b.x)-(X-B-r)),dz=Math.max(0,Math.abs(b.z)-(Z-B-r));
 if(dx>0&&dz>0&&Math.hypot(dx,dz)>r){
  const d=Math.hypot(dx,dz),nx=dx/d*Math.sign(b.x),nz=dz/d*Math.sign(b.z),v=Math.max(0,b.vx*nx+b.vz*nz);
  b.x-=nx*(d-r);b.z-=nz*(d-r);b.vx-=nx*v*1.8;b.vz-=nz*v*1.8;
 }
 g.quiet=Math.hypot(b.vx,b.vz)<.8?g.quiet+dt:0;
 if(g.quiet>3.3&&g.last>=0){b.vx=-Math.sign(b.x||1)*2.6;b.vz=-Math.sign(b.z||1)*3.55;b.vy=4.6;g.quiet=0;emit('bounce')}
}
export function advance(g,inputs,emit=()=>{}){
 if(g.phase==='over')return;
 g.elapsed+=DT;
 if(g.phase==='kickoff'||g.phase==='goal'){
  g.delay=Math.max(0,g.delay-DT);
  if(g.delay>0)return;
  if(g.phase==='goal'){
   if(!g.ot&&g.time<=0&&g.score[0]===g.score[1]){g.ot=true;g.goal=-1;g.delay=2.35;g.phase='kickoff';reset(g);emit('overtime');return}
   if(g.ot||g.score[g.goal]>=MAX||g.time<=0){if(!g.time&&g.score[0]!==g.score[1])g.goal=Number(g.score[1]>g.score[0]);g.phase='over';emit('end',g.goal);return}
   reset(g);g.delay=1.7;g.phase='kickoff';g.goal=-1;return;
  }
  g.phase='live';emit('go');return;
 }
 g.kicktime+=DT;
 g.time=Math.max(0,g.time-DT);
 for(const p of g.riders)move(g,p,inputs[p.i],DT,emit);
 for(let j=0;j<g.riders.length;j++){
  const p=g.riders[j];for(let i=j+1;i<g.riders.length;i++)bikeCollision(p,g.riders[i]);
 }
 for(const p of g.riders)bounds(p);
 const list=g.riders;
 // Alternate contact priority when players reach the ball at the same instant.
 for(let i=0;i<list.length;i++){const p=list[(i+(Math.round(g.elapsed/DT)%list.length))%list.length];kick(g,p,emit);bounds(p)}
 ballStep(g,DT,emit);
 if(!g.time&&!g.ot&&g.phase==='live'){
  if(g.score[0]===g.score[1]){g.ot=true;g.delay=2.35;g.phase='kickoff';reset(g);emit('overtime')}
  else {g.phase='over';g.goal=Number(g.score[1]>g.score[0]);emit('end',g.goal)}
 }
}
export function frame(g){
 const b=g.ball;
 return {ball:[b.x,b.y,b.z,b.rx,b.rz,b.hot],r:g.riders.map(p=>[p.x,p.z,p.face,p.lean,p.boost,p.charge,p.impact,Math.hypot(p.vx,p.vz)]),last:g.last};
}
export function blendFrame(a,b,t){
 if(!a||a.r.length!==b.r.length)return b;
 return {last:b.last,ball:b.ball.map((v,i)=>mix(a.ball[i],v,t)),r:b.r.map((p,j)=>p.map((v,i)=>i===2?a.r[j][i]+angle(v-a.r[j][i])*t:mix(a.r[j][i],v,t)))};
}
