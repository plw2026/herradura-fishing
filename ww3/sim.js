// World War III: Bruma operations. All distances and timings are game units.
// The fixed-step simulation is independent of the UI and fully serializable.
export const W=1600,H=1000,DT=.05,GOAL=90;
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y), clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
export const hqs=[{x:137,y:477},{x:1463,y:477}];
export const forts=[[529,311,86,49],[615,283,44,36],[1071,311,86,49],[985,283,44,36],[500,671,54,47],[566,696,48,38],[1100,671,54,47],[1034,696,48,38],[111,347,82,51],[1489,347,82,51],[112,611,61,37],[1488,611,61,37]];
export const specs={
 rifle:{count:5,hp:82,speed:76,range:166,damage:12,delay:.84,price:45},
 engineer:{count:4,hp:90,speed:71,range:156,damage:13,delay:.97,price:50},
 medic:{count:3,hp:84,speed:80,range:142,damage:9,delay:.99,price:40},
 tank:{count:1,hp:555,speed:61,range:218,damage:58,delay:2.25,price:95}
};
const orderNames=['Alpha','Bravo','Echo','Atlas','Lima','Delta','Hunter','Nova','Fox','Orbit','Vega','Kodiak','Puma','Sierra','Comet','Iris'];
export function fresh(mode='control',level=1,seed=172){
 const g={version:3,mode,level,t:0,left:mode==='raid'?210:300,seed,seq:1,army:[],cash:[110,110],pts:[0,0],kills:[0,0],saves:[0,0],calls:[0,0],droneCd:[0,0],trench:[],drones:[],smoke:[],scars:[],events:[],result:null,aiNext:2.5,aiBuy:13,aiFly:27,raider:0,intel:{x:798,y:467},raidStep:0,
 points:[{x:789,y:157},{x:798,y:467},{x:794,y:821}].map((p,i)=>({...p,tag:'ABC'[i],own:-1,claim:-1,bar:0,fight:false}))};
 for(let s=0;s<2;s++){
  const add=(k,x,y,n)=>spawn(g,s,k,s?W-x:x,y,n);
  add('rifle',345,298,0);add('rifle',340,660,1);add('engineer',291,483,2);add('tank',405,471,3);add('medic',200,548,4);
 }
 if(mode==='raid'){g.army.filter(u=>u.side===1).forEach((u,i)=>{u.x=[915,942,1085,1050,1170][i];u.y=[370,608,422,532,500][i]})}
 return g;
}
function random(g){g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0;return g.seed/4294967296}
function event(g,kind,p,more={}){g.events.push({kind,x:p.x,y:p.y,...more})}
export const alive=u=>u.men.filter(m=>m.hp>0).length;
export const health=u=>u.men.reduce((n,m)=>n+Math.max(0,m.hp),0)/(u.men.length*specs[u.kind].hp);
export const visible=(g,u,s=0)=>u.side===s || g.drones.some(d=>d.side===s&&dist(d,u)<350)||dist(hqs[s],u)<315||g.army.some(a=>a.side===s&&dist(a,u)<(a.kind==='tank'?330:295));
export const held=(g,s)=>g.points.filter(p=>p.own===s&&!p.fight).length;
function spawn(g,side,kind,x,y,number){
 const a=specs[kind],members=Array.from({length:a.count},(_,i)=>({hp:a.hp,down:0,fire:0}));
 if(number===undefined)number=orderNames.findIndex(n=>!g.army.some(u=>u.side===side&&u.name===n));
 let u={id:g.seq++,side,kind,x,y,men:members,name:orderNames[number],face:side?Math.PI:0,aim:side?Math.PI:0,path:[],target:0,shoot:.25,walk:0,move:false,build:0,repair:0,heal:0,hold:0,aiTask:-1};
 g.army.push(u);return u;
}
export function buy(g,side,kind){
 const sp=specs[kind],n=g.army.filter(a=>a.side===side).length;
 if(!sp||n>=10||g.cash[side]<sp.price)return null;
 const b=hqs[side];g.cash[side]-=sp.price;
 const u=spawn(g,side,kind,b.x+(side?-1:1)*64,b.y+(g.seq%3-1)*46);
 event(g,'deploy',u,{side});return u;
}
// Visibility graph around rectangular buildings. Every valid corner is a possible detour.
const zones=[14,30].map(pad=>forts.map(([x,y,w,h])=>({l:x-w/2-pad,r:x+w/2+pad,t:y-h/2-pad,b:y+h/2+pad})));
function intersects(a,b,r){
 let lo=0,hi=1;
 for(const [p,d,l,h] of [[a.x,b.x-a.x,r.l,r.r],[a.y,b.y-a.y,r.t,r.b]]){
   if(Math.abs(d)<.0001){if(p<=l||p>=h)return false;continue}
   const x=(l-p)/d,y=(h-p)/d;lo=Math.max(lo,Math.min(x,y));hi=Math.min(hi,Math.max(x,y));
   if(lo>=hi)return false;
 }
 return true;
}
const free=(a,b,rs)=>!rs.some(r=>intersects(a,b,r));
function legal(p,rs){
 let x=clamp(p.x,56,W-56),y=clamp(p.y,86,899);
 if(x<250||x>1335)y=clamp(y,200,743);
 if(x>1160)y=Math.min(y,833);
 for(let k=0;k<3;k++)for(let r of rs)if(x>r.l&&x<r.r&&y>r.t&&y<r.b){
  const choices=[x-r.l,r.r-x,y-r.t,r.b-y],i=choices.indexOf(Math.min(...choices));
  if(i<2)x=i?r.r+1:r.l-1;else y=i===2?r.t-1:r.b+1;
 }
 return {x,y};
}
const graphs=zones.map(rs=>{
 const nodes=rs.flatMap(r=>[r.l-1,r.r+1].flatMap(x=>[r.t-1,r.b+1].map(y=>({x,y})))).filter(p=>!rs.some(r=>p.x>r.l&&p.x<r.r&&p.y>r.t&&p.y<r.b));
 const edges=nodes.map(p=>nodes.map((q,i)=>[i,dist(p,q)]).filter(([i])=>free(p,nodes[i],rs)));
 return {nodes,edges};
});
export function route(a,p,tank){
 const i=+tank,rs=zones[i],b=legal(p,rs);
 if(free(a,b,rs))return [b];
 const {nodes,edges}=graphs[i],ds=nodes.map(q=>free(a,q,rs)?dist(a,q):Infinity),prev=nodes.map(()=>-1),done=new Set();
 let best=Infinity,end=-1;
 for(;;){
  let j=-1,n=best;for(let k=0;k<nodes.length;k++)if(!done.has(k)&&ds[k]<n){j=k;n=ds[k]}
  if(j<0)break;done.add(j);
  if(n+dist(nodes[j],b)<best&&free(nodes[j],b,rs)){best=n+dist(nodes[j],b);end=j}
  for(const [k,d] of edges[j])if(n+d<ds[k]){ds[k]=n+d;prev[k]=j}
 }
 if(end<0)return [];
 const path=[b];while(end>=0){path.unshift({...nodes[end]});end=prev[end]}return path;
}
export function order(g,u,p,append=false,target=0){
 if(!u||g.result!==null)return false;
 let start=append&&u.path.length?u.path.at(-1):u;
 const path=route(start,p,u.kind==='tank');if(!path.length)return false;
 if(!append)u.path=[];u.path.push(...path);
 u.target=target;u.hold=0;
 if(u.build>0){g.cash[u.side]+=u.cost;u.build=0}
 return true;
}
export function stop(g,u){
 if(u.build){g.cash[u.side]+=u.cost;u.build=0}
 u.path=[];u.move=false;u.target=0;u.hold=1;
}
export const underCover=(g,u)=>u.kind!=='tank'&&g.trench.some(t=>Math.abs(t.x-u.x)<33&&Math.abs(t.y-u.y)<69);
export function dig(g,u){
 if(!u||u.kind==='tank'||u.build||underCover(g,u))return false;
 const eng=u.kind==='engineer',cost=eng?8:15;
 if(g.cash[u.side]<cost)return false;
 stop(g,u);g.cash[u.side]-=cost;u.build=eng?1.75:3;u.cost=cost;return true;
}
export function drone(g,side,p){
 if(g.cash[side]<30||g.droneCd[side]>0)return false;
 g.cash[side]-=30;g.droneCd[side]=19;g.calls[side]++;
 g.drones.push({...hqs[side],side,tx:p.x,ty:p.y,age:0,fired:0});
 event(g,'launch',p,{side});return true;
}
export function smoke(g,side,p){
 if(g.cash[side]<15)return false;
 g.cash[side]-=15;g.smoke.push({x:p.x,y:p.y,life:8});event(g,'hiss',p);return true;
}
function damage(g,target,n,side){
 if(!target)return;
 // An idle squad may use an adjacent trench. A direct order or Hold always wins.
 if(n>0&&target.kind!=='tank'&&!target.path.length&&!target.hold&&!target.build&&!underCover(g,target)){
  const nearby=g.trench.find(t=>dist(t,target)<55&&!g.army.some(a=>a!==target&&dist(a,t)<35));
  if(nearby)order(g,target,nearby)
 }
 let living=target.men.filter(m=>m.hp>0);
 while(n>0&&living.length){
  let m=living[0],hit=Math.min(m.hp,n);m.hp-=hit;n-=hit;
  if(m.hp<=0){m.down=22;m.fallen={x:target.x,y:target.y};g.kills[side]++;living.shift()}
 }
 if(!living.length){
   if(g.raider===target.id){g.raider=0;g.intel={x:target.x,y:target.y};event(g,'drop',target)}
   if(target.kind==='tank'){event(g,'boom',target);g.scars.push({x:target.x,y:target.y,t:g.t})}
   g.army.splice(g.army.indexOf(target),1);event(g,'lost',target,{name:target.name,side:target.side});
 }
}
function fly(g,d,dt){
 d.age+=dt;
 let t=Math.min(1,d.age/2.6),src=hqs[d.side],a=d.age*2.4;
 const away=clamp((d.age-8)/1.75,0,1);t*=1-away;
 d.x=src.x+(d.tx-src.x)*t+Math.cos(a)*56*t;d.y=src.y+(d.ty-src.y)*t+Math.sin(a)*40*t;
 if(d.fired<3&&d.age>3.1+d.fired*1.75){
  d.fired++;
  const mark={x:d.tx,y:d.ty};
  let candidates=g.army.filter(u=>u.side!==d.side&&dist(mark,u)<152).sort((a,b)=>dist(mark,a)-dist(mark,b));
  const victim=candidates[0],at=victim||mark;
  event(g,'missile',d,{tx:at.x,ty:at.y,side:d.side});
  if(victim)damage(g,victim,victim.kind==='tank'?112:(underCover(g,victim)?42:77),d.side);
 }
}
function move(g,u,dt){
 let p=u.path[0];u.move=false;if(!p||u.build){u.throttle=0;return}
 const tar=g.army.find(t=>t.id===u.target);
 if(tar&&dist(tar,u)<specs[u.kind].range*.9&&free(u,tar,zones[0])){u.path=[];return}
 const len=dist(p,u),angle=Math.atan2(p.y-u.y,p.x-u.x);
 const dif=Math.atan2(Math.sin(angle-u.face),Math.cos(angle-u.face));
 u.face+=clamp(dif,-dt*4.8,dt*4.8);
 const throttle=u.kind==='tank'?clamp((u.throttle||0)+dt*1.45,.18,1):1;
 u.throttle=throttle;
 const step=specs[u.kind].speed*dt*throttle*(g.raider===u.id?.89:1)*(u.kind==='tank'&&Math.abs(dif)>1?.25:1);
 const f=Math.min(1,step/(len||1));u.x+=(p.x-u.x)*f;u.y+=(p.y-u.y)*f;u.walk+=step;u.move=true;
 if(len<=step+.01)u.path.shift();
 if(u.kind==='tank'&&(!u.lastTrack||dist(u,u.lastTrack)>10)){
   u.lastTrack={x:u.x,y:u.y};
   event(g,'track',u,{a:u.face});
 }
}
function heal(g,u,dt){
 if(u.kind!=='medic'||u.move)return;
 u.heal-=dt;if(u.heal>0)return;
 const close=g.army.filter(a=>a.side===u.side&&a.kind!=='tank'&&dist(u,a)<117);
 for(const a of close)for(const m of a.men)if(m.hp<=0&&m.down>0&&(!m.fallen||dist(u,m.fallen)<125&&dist(a,m.fallen)<120)){
  m.hp=specs[a.kind].hp*.62;m.down=0;m.fallen=null;g.saves[u.side]++;u.heal=3.5;event(g,'aid',a);return;
 }
 for(const a of close)for(const m of a.men)if(m.hp>0)m.hp=Math.min(specs[a.kind].hp,m.hp+3);
 u.heal=1;
}
function engage(g,u,dt){
 const sp=specs[u.kind],tank=u.kind==='tank';
 u.shoot-=dt;
 if(u.build>0)return;
 let tar=null,best=1e8;
 for(let v of g.army){
  if(v.side===u.side)continue;
  const d=dist(v,u);if(d>sp.range||!free(v,u,zones[0]))continue;
  if(d>52&&g.smoke.some(m=>dist(m,v)<90||dist(m,u)<90))continue;
  const w=d-(v.id===u.target?1000:0)-(g.raider===v.id?100:0);
  if(w<best){best=w;tar=v}
 }
 const angle=tar?Math.atan2(tar.y-u.y,tar.x-u.x):u.face;
 const dif=Math.atan2(Math.sin(angle-u.aim),Math.cos(angle-u.aim)),turn=tank?3.4:10;
 u.aim+=clamp(dif,-dt*turn,dt*turn);
 if(!tar||u.shoot>0||Math.abs(dif)>.48)return;
 u.shoot=sp.delay*(1+random(g)*.18);
 const living=alive(u),f=underCover(g,tar)?.44:1,armor=tar.kind==='tank';
 let dmg=0;
 for(let i=0;i<u.men.length;i++)if(u.men[i].hp>0){
   if(random(g)<(u.move?.54:.81)||tank)dmg+=sp.damage*(.8+random(g)*.4);
   u.men[i].fire=.11+random(g)*.21;
 }
 if(armor&&!tank)dmg*=u.kind==='engineer'?1.85:.39;
 if(tank&&!armor)dmg*=1.45;
 if(tank&&armor)dmg*=1.85;
 event(g,tank?'shell':'shot',u,{tx:tar.x,ty:tar.y,side:u.side,count:living});
 damage(g,tar,dmg*f,u.side);
}
function ai(g){
 const s=1,d=g.level,army=g.army.filter(u=>u.side===s),foes=g.army.filter(u=>!u.side&&visible(g,u,s));
 if(g.aiBuy<=g.t&&army.length<7+d){
  const k=!army.some(u=>u.kind==='tank')&&g.cash[1]>=95?'tank':(!army.some(u=>u.kind==='medic')&&army.length>=4?'medic':random(g)<.65?'rifle':'engineer');
  if(buy(g,1,k))g.aiBuy=g.t+[33,24,17][d];
 }
 if(g.aiFly<=g.t&&foes.length&&d>0){
  const victim=foes.find(a=>a.id===g.raider)||foes.find(a=>!a.move)||foes[0];
  if(drone(g,1,victim))g.aiFly=g.t+(d===2?26:45);
 }
 let i=0;const used=[0,0,0];
 for(const u of army){
  if(u.build)continue;
  const tank=u.kind==='tank',med=u.kind==='medic';
  let dest;
  if(g.mode==='raid'){
    const courier=foes.find(a=>a.id===g.raider);
    dest=courier||foes.filter(a=>dist(a,g.intel)<270)[0]||g.intel;
    if(!courier&&dist(u,dest)>340&&d===0&&i>1)continue;
    dest={x:dest.x+((i%3)*56+13)*(courier?.4:1),y:dest.y+((i%4)-1.5)*61};i++;
  }else{
   if(med){
    const wounded=army.filter(a=>a.kind!=='tank'&&a!==u).sort((a,b)=>health(a)-health(b))[0];
    if(wounded){dest={x:wounded.x+38,y:wounded.y+33};if(wounded.path.length&&health(wounded)>.8)dest=wounded.path.at(-1)}
   }
   if(!dest){
    let best=-1e6,chosen;
    for(let j=0;j<3;j++){
     const p=g.points[j],hostile=foes.filter(a=>dist(a,p)<168).length;
     const value=(p.own===1?0:150)+(p.own===0?40*d:0)+(p.fight?85:0)-dist(u,p)*.25-used[j]*185+(tank?hostile*44:0)+(u.aiTask===j?70:0)+(j===1?17:0);
     if(value>best){best=value;chosen=j}
    }
    u.aiTask=chosen;const p=g.points[chosen];
    dest={x:p.x+(tank?91:18+used[chosen]*21),y:p.y+((i++%3)-1)*27};
    if(!tank)used[chosen]++;
   }
  }
  if(dist(u,dest)>65){
   if(!u.path.length||dist(u.path.at(-1),dest)>88)order(g,u,dest);
  }else if(!u.move&&!tank&&!med&&d>0&&g.cash[1]>35&&random(g)<.44)dig(g,u);
 }
}
function objectives(g,dt){
 if(g.mode==='raid'){
  let a=g.army.find(u=>u.id===g.raider);
  if(!a){
   a=g.army.find(u=>!u.side&&u.kind!=='tank'&&dist(g.intel,u)<54);
   if(a){g.raider=a.id;g.raidStep=1;event(g,'taken',a)}
  }
  if(a){g.intel={x:a.x,y:a.y};g.pts[0]=1;if(dist(a,hqs[0])<103){g.result=0;g.pts[0]=2}}
  else g.pts[0]=0;
  if(g.left<=0&&g.result===null)g.result=1;
  return;
 }
 for(const p of g.points){
  let n=[0,0];for(const u of g.army)if(u.kind!=='tank'&&dist(u,p)<88)n[u.side]++;
  p.fight=!!(n[0]&&n[1]);if(p.fight)continue;
  const which=n[0]?0:n[1]?1:-1;
  if(which<0||which===p.own){p.bar=Math.max(0,p.bar-dt*.5);if(!p.bar)p.claim=-1;continue}
  if(p.claim!==which){p.bar=0;p.claim=which}
  p.bar+=dt/5;if(p.bar>=1-1e-6){p.bar=0;p.own=which;p.claim=-1;event(g,'capture',p,{side:which,tag:p.tag})}
 }
 for(let s=0;s<2;s++)if(held(g,s)>=2){g.pts[s]=Math.min(GOAL,g.pts[s]+dt);if(g.pts[s]>=GOAL-1e-6)g.result=s}
 if(g.left<=0&&g.result===null)g.result=Math.abs(g.pts[0]-g.pts[1])<.01?2:(g.pts[0]>g.pts[1]?0:1);
}
export function step(g,dt=DT){
 if(g.result!==null)return;
 g.t+=dt;g.left=Math.max(0,g.left-dt);
 for(let s=0;s<2;s++){g.cash[s]=Math.min(250,g.cash[s]+dt*2);g.droneCd[s]=Math.max(0,g.droneCd[s]-dt)}
 if(g.t>=g.aiNext){ai(g);g.aiNext=g.t+[6.75,4.65,3.15][g.level]}
 for(const d of g.drones)fly(g,d,dt);
 g.drones=g.drones.filter(d=>d.age<9.75);
 g.smoke=g.smoke.filter(m=>(m.life-=dt)>0);
 for(let u of g.army){
  for(let m of u.men){m.down=Math.max(0,m.down-dt);m.fire=Math.max(0,m.fire-dt)}
  if(u.build>0&&(u.build-=dt)<=0){g.trench.push({x:u.x,y:u.y});u.build=0;event(g,'dug',u,{side:u.side})}
  move(g,u,dt);heal(g,u,dt);
  if(dist(u,hqs[u.side])<125)for(const m of u.men)if(m.hp>0)m.hp=Math.min(specs[u.kind].hp,m.hp+12*dt);
 }
 let queue=g.army.slice();if(Math.floor(g.t*20)%2===1)queue.reverse();
 for(const u of queue)if(alive(u))engage(g,u,dt);
 objectives(g,dt);
 if(g.events.length>200)g.events=g.events.slice(-80);
}
