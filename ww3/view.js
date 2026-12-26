import {W,H,hqs,forts,dist,clamp,health,alive,underCover,visible} from './sim.js';
export const colors=['#58d8ff','#ff795f','#fff2cf'];
const badge=['#04445e','#8b2b1a','#3f392d'],tau=2*Math.PI;
const coal='#182123';
const plates=new Image(),troops=new Image();
plates.src='armor.webp';troops.src='units.webp';
const pieces=new Map();
function asset(sheet,r,x,y,w,h,heading=0,shadow=0){
 if(!sheet.naturalWidth)return false;
 const id=(sheet===plates?'p':'u')+r[0];
 if(!pieces.has(id)){
  const chip=mk();chip.width=Math.ceil(r[2]*.45);chip.height=Math.ceil(r[3]*.45);
  const context=chip.getContext('2d');context.imageSmoothingQuality='high';context.drawImage(sheet,...r,0,0,chip.width,chip.height);pieces.set(id,chip)
 }
 c.save();c.translate(x,y);c.rotate(heading);
 if(shadow){c.shadowColor='#0e0d0bce';c.shadowOffsetX=shadow*.7;c.shadowOffsetY=shadow;c.shadowBlur=shadow*.6}
 c.drawImage(pieces.get(id),-w/2,-h/2,w,h);c.restore();return true;
}
const texture=new Image();texture.src='grass.webp';
const mk=()=>document.createElement('canvas');
const base=mk(),fog=mk(),vapor=mk();base.width=W*1.5;base.height=H*1.5;fog.width=480;fog.height=300;
let c,baked=false;
const poly=(a,k,s=null,w=1)=>{c.beginPath();for(let p of a)c.lineTo(p[0],p[1]);c.closePath();if(k){c.fillStyle=k;c.fill()}if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke()}};
function line(x,y,a,b,k,w=1){c.strokeStyle=k;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
function disk(x,y,r,k,s,w=1,scale=1){c.beginPath();c.ellipse(x,y,r,r*scale,0,0,tau);if(k){c.fillStyle=k;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function rect(x,y,w,h,k,r=0){c.fillStyle=k;if(!r)c.fillRect(x,y,w,h);else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}}
function label(x,y,s,size,k='white',weight=700){c.textAlign='center';c.textBaseline='middle';c.font=weight+' '+size+'px system-ui,sans-serif';c.fillStyle=k;c.fillText(s,x,y)}
function grad(x,y,r,k){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,k);g.addColorStop(1,'#151d1500');disk(x,y,r,g)}
function sandbags(x,y,n,a=0){
 c.save();c.translate(x,y);c.rotate(a);
 for(let i=0;i<n;i++){
  const v=(i%2)*1.15;rect(i*9-1,v,10,6,'#3c3228',1.8);
  rect(i*9,v-1,8,5,i%3?'#998364':'#776c51',1.8);
  rect(i*9+.7,v-.9,6.7,1.7,'#cfba8d',1)
 }c.restore()
}
function house(x,y,w,h,i){
 if(asset(plates,[638,657,575,534],x,y,w*1.12,h*1.21,i%2?.04:-.045,8))return;
 c.save();c.translate(x-w/2,y-h/2);const dy=18;
 rect(4,6,w+13,h+3,'#201d187a');
 rect(0,h-dy,w,dy,'#595443');rect(0,h-2,w,2,'#252623');
 for(let j=4;j<w-6;j+=14){rect(j,h-dy+5,8,6,'#282f30');rect(j,h-dy+6,7,1,'#afb7ab')}
 rect(w/2-5,h-12,11,12,'#2b3131');
 rect(-2,-dy-1,w+4,h+2,'#373d39');
 rect(-2,-dy,w+4,h/2,i%3===0?'#947055':'#828174');rect(-2,-dy+h/2,w+4,h/2,i%3===0?'#79543c':'#575e58');
 for(let j=0;j<w;j+=3)rect(j,-dy,1.4,h,'#231a171e');
 rect(-2,-dy+h/2,w+4,2,'#bab294');rect(-2,-dy+h-1,w+4,2,'#30362f');
 rect(8,-dy+6,10,6,'#373c39');rect(7,-dy+4,9,5,'#c2bcaa');
 c.restore();sandbags(x-w/2-4,y+h/2+7,4)
}
function trench(x,y){
 if(troops.naturalWidth){
  asset(troops,[743,590,367,647],x-2,y-33,45,78,-.12,3);
  asset(troops,[743,590,367,647],x+1,y+29,45,78,.07,3);return
 }
 c.save();c.translate(x,y);const p=[-7,-2,-8,0,-4,6,1,5];
 for(const [w,color] of [[43,'#41362545'],[35,'#876744'],[26,'#62472f'],[21,'#282822'],[12,'#483729']]){
  c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';c.lineWidth=w;c.beginPath();p.forEach((v,i)=>c.lineTo(v,i*18-62));c.stroke();
 }
 for(let i=0;i<7;i++){
  const yy=i*18-62,v=p[i];
  for(let j=0;j<18;j+=5)line(v-6,yy+j,v+6,yy+j,'#736044',2);
  sandbags(v-13,yy,2,1.57);sandbags(v+16,yy+1,2,1.57);
 }c.restore()
}
function tower(x,y,s,i){
 const k=colors[s]||colors[2];c.save();c.translate(x,y);
 poly([[-8,1],[10,8],[35,20],[40,20],[8,-4]],'#161b1645');
 rect(-11,-5,22,12,'#3d3d37',2);rect(-11,-8,22,10,'#a49a78',2);
 for(const e of [-1,1]){
  line(8*e,0,e*2,-45,'#242d2c',3);line(8*e-.6,0,e*2-.6,-45,'#b6c0af',.9);
  for(let j=0;j<5;j++)line((8-j)*e,-9*j,-(7-j)*e,-9*j-9,'#4c5250',1.1)
 }
 line(0,-35,0,-65,coal,2.5);disk(0,-65,2.4,k);
 if(i){poly([[1,-59],[17,-55+Math.sin(i)*2],[25,-58],[25,-43],[15,-41],[1,-45]],k,coal,.7);rect(3,-57,2,10,coal)}
 else{disk(0,-43,10,'#6c706b','#262d2c',2,.7);disk(0,-45,9,'#babbb0',null,1,.7);line(-6,-47,6,-45,'#656861',1.5)}
 c.restore()
}
function bakeVapor(){
 // Fractal soft-edged cloud shared by smoke, exhaust and shell impacts.
 vapor.width=vapor.height=192;
 const ctx=vapor.getContext('2d');
 let n=459;const noise=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
 for(let i=0;i<850;i++){
  const a=noise()*tau,d=Math.pow(noise(),.58)*76,x=96+Math.cos(a)*d,y=96+Math.sin(a)*d;
  const r=6+noise()*14,l=Math.round(135+noise()*70+(100-y)*.36);
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'rgba('+l+','+l+','+(l-4)+','+(.56-d/180)+')');g.addColorStop(1,'rgba(135,138,131,0)');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
}
bakeVapor();
function scenery(){
 c=base.getContext('2d');c.setTransform(1.5,0,0,1.5,0,0);c.fillStyle='#657341';c.fillRect(0,0,W,H);
 if(texture.naturalWidth){c.filter='saturate(92%) brightness(99%)';c.drawImage(texture,0,0,W,H);c.filter='none';baked=true}
 rect(0,0,W,H,'#0923281f');
 let r=3844;const rand=()=>((r=Math.imul(1664525,r)+1013904223>>>0)/4294967296);
 for(let i=0;i<800;i++){const x=rand()*W,y=rand()*H;disk(x,y,rand()*1.3+.5,rand()>.5?'#d6c58d72':'#31281860',null,1,.68)}
 for(let [x,y] of [[524,436],[616,544],[1113,425],[884,612],[429,736],[1156,719],[1015,119],[650,853],[727,358],[1085,784],[1012,545]]){
  let z=10+rand()*21;grad(x,y,z*1.7,'#1c1c17bc');grad(x,y,z*.92,'#191a16bd');
  for(let j=0;j<32;j++){let a=rand()*tau;disk(x+Math.sin(a)*z*.73,y+Math.cos(a)*z*.56,rand()*3.3,'#463f30bf')}
 }
 forts.forEach((f,i)=>house(...f,i));
 for(const [x,y,n,a] of [[675,225,6,.13],[857,235,6,-.14],[713,405,4,.6],[872,514,4,.6],[709,747,5,-.3],[846,749,5,.28],[290,343,7,-.18],[1280,351,7,.21]])sandbags(x,y,n,a);
 for(let s=0;s<2;s++){
  const {x,y}=hqs[s];disk(x,y,65,'#12151738','#c3b99a80',3,.83);disk(x,y,58,null,'#eee3c395',1.2,.83);
  if(asset(plates,[42,589,554,611],x,y,116,121,0,8)){sandbags(x-28,y+60,8);continue}
  rect(x-31,y-13,62,37,'#302d25');rect(x-31,y-8,62,29,'#555747');
  rect(x-33,y-29,66,36,'#303d36');rect(x-31,y-27,62,32,'#777b63');
  for(let i=0;i<6;i++){rect(x-29+i*10,y-27,2,32,'#414a3d');rect(x-24+i*10,y-27,1,32,'#969d80')}
  rect(x-11,y+8,22,15,'#202b29');rect(x-27,y+9,11,5,colors[s]);
  sandbags(x-36,y+36,8);tower(x+(s?35:-35),y-8,s,0);
 }
}
texture.onload=plates.onload=troops.onload=()=>{baked=false};
function gradientFog(g){
 const prev=c;c=fog.getContext('2d');c.globalCompositeOperation='source-over';rect(0,0,480,300,'#0e191f');
 c.globalCompositeOperation='destination-out';
 for(const u of [...g.army.filter(u=>!u.side),...g.drones.filter(d=>!d.side),hqs[0]]){
  const r=u.age?116:102,x=u.x*.3,y=u.y*.3;
  let a=c.createRadialGradient(x,y,r*.44,x,y,r);
  a.addColorStop(0,'black');a.addColorStop(1,'transparent');disk(x,y,r,a)
 }
 c=prev;c.globalAlpha=.305;c.drawImage(fog,0,0,W,H);c.globalAlpha=1
}
// Model coordinates are projected down onto the terrain. Turret and hull turn separately.
function basis(x,y,a){
 const dx=Math.cos(a),dy=Math.sin(a);
 return (f,l,z=0)=>[x+f*dx-l*dy,y+(f*dy+l*dx)*.88-z*.8];
}
function box(p,F,L,Z,w,d,h,top,lite,shadow){
 const v=[[F-w/2,L-d/2],[F+w/2,L-d/2],[F+w/2,L+d/2],[F-w/2,L+d/2]];
 const low=v.map(([x,y])=>p(x,y,Z)),hi=v.map(([x,y])=>p(x,y,Z+h));
 for(let i=0;i<4;i++){const j=(i+1)%4;if(low[j][0]<low[i][0])poly([low[i],low[j],hi[j],hi[i]],low[i][1]<low[j][1]?lite:shadow,coal,.6)}
 poly(hi,top,'#222d29',.75);
}
function tank(u){
 const p=basis(u.x,u.y,u.face),q=basis(u.x,u.y,u.aim),k=colors[u.side],t=u.side?'#99775b':'#768168';
 if(plates.naturalWidth){
   const recoil=u.men[0].fire>0?u.men[0].fire*11:0;
   const x=u.x,y=u.y;
   c.save();c.translate(x,y);c.rotate(u.face);
   rect(-33,-17,71,39,'#1518138a',5);
   asset(plates,[9,168,605,343],0,0,76,43,0,4);
   for(let j=-32;j<34;j+=5){
    const f=j+u.walk%5;
    for(let k of [-1,1])line(f,k*16,f,k*20,'#14150f80',1.4)
   }
   c.restore();
   c.save();c.translate(x,y-3);c.rotate(u.aim);
   line(13,3,52-recoil,3,'#181a1694',5);
   line(13,0,52-recoil,0,'#161912',5);
   line(14,-.5,51-recoil,-.5,'#77735d',3);
   line(19,-1.5,49-recoil,-1.5,'#b3ab8c',.65);
   rect(49-recoil,-2.5,5,5,'#33342b');
   asset(plates,[678,49,509,507],-1,-2,42,42,0,3);
   if(recoil>1){grad(56,0,23,'#ffc966d9');disk(56,0,4,'#fff6bf')}
   c.restore();return
 }
 disk(u.x+6,u.y+6,35,'#171c1dc4',null,1,.54);
 for(let i of [-1,1]){
  box(p,0,i*16,0,59,10,10,'#384039','#393a33','#171e1b');
  for(let j=0;j<10;j++)line(...p(j*5.5-27+u.walk%5.5,i*12,10),...p(j*5.5-27+u.walk%5.5,i*20,10),'#141916',1.7);
 }
 box(p,0,0,4,55,32,12,t,'#3f4a41','#292f2c');
 for(let i=0;i<6;i++)line(...p(-26+i*1.8,-10,16),...p(-26+i*1.8,10,16),'#2d332f',1.3);
 for(let i of [-1,1]){line(...p(13,i*13,17),...p(25,i*13,17),k,2.8);disk(...p(26,i*11,17),1.7,'#f7db9a')}
 box(q,-1,0,16,32,24,7,t,'#4e5345','#303731');
 box(q,-5,-1,23,19,17,3,'#596151','#313731',coal);
 disk(...q(-6,2,27),5.7,t,coal,1.3,.82);line(...q(-11,-9,26),...q(5,-9,26),k,2);
 const r=u.men[0].fire>0?5:0;
 line(...q(8,0,21),...q(44-r,0,21),'#1a211e',6);line(...q(8,0,23),...q(44-r,0,23),'#868573',2.6);
 box(q,44-r,0,19,7,5,5,'#4a5048',coal,coal);
 if(r)disk(...q(50,0,21),6,'#ffd97c');
 line(...q(-14,-8,23),...q(-15,-8,42),coal,1);
}
function walkDust(u,i){return Math.abs(Math.sin(u.walk*.11+i))*6}
function soldier(u,i,x,y,t,cover){
 const m=u.men[i],side=u.side,k=colors[side],kit=side?'#93694d':'#69765b',light=side?'#e2a87a':'#a6b48a';
 let step=u.move?Math.sin(u.walk*.25+i*2):0,bob=u.move?Math.abs(step)*2:Math.sin(t*2+i)*.4;
 const z=cover?6:0,h=17+bob-z,p=basis(x,y,u.move?u.face:u.aim),q=basis(x,y,u.aim);
 c.lineCap='round';disk(x+3,y+1,8,'#1c21169f',null,1,.54);
 if(m.hp<=0){
  if(!m.down)return;
  asset(troops,[side?657:43,77,555,460],x,y,25,20.8,1.97+i*1.9);
  
  line(x-3,y-13,x+3,y-13,'#f5faf8',2);line(x,y-16,x,y-10,'#f5faf8',2);return;
 }
 for(let s of [-1,1]){
  const a=p(-s*step*6,s*3,1),b=p(s*step*3+1,s*2.8,6-z*.4),e=p(0,s*2,10-z*.7);
  line(...a,...b,'#17211b',4.4);line(...b,...e,'#414a39',4.8);disk(...a,2,'#141b17')
 }
 if(troops.naturalWidth){
   const a=u.aim+(u.move?.055*step:.015*Math.sin(t+i));
   const b=cover?3:0,fire=m.fire>.12;
   c.save();c.translate(x,y-6-bob+b);c.rotate(a);
   asset(troops,[side?657:43,77,555,460],2-(fire?1:0),-1,27,22.4,0,2);
   if(u.kind==='medic'){rect(-7,-3,5,1.45,'#f8f4e3');rect(-5,-5,1.45,5,'#f8f4e3')}
   if(fire){grad(16,0,7,'#ff9b36dc');disk(16,0,1.6,'#fff2b8')}
   if(u.move&&!cover){
    c.globalAlpha=.22;
    c.drawImage(vapor,-23-walkDust(u,i),-5,16,12);
   }
   c.restore();return
 }
 disk(...q(0,0,h-3),6.8,'#273029',null,1,1.17);
 box(q,-4,0,h-9,6,10,11,kit,'#383d35','#252d24');
 for(let j of [-1,1]){
  const a=q(0,j*5.2,h),b=q(5,j*5.7,h-4),d=q(j===1?7:11,2,h-1);
  line(...a,...b,kit,4.6);line(...b,...d,'#353e30',3.5);disk(...a,2.25,k);
 }
 line(...q(0,3,h),...q(18,2,h+1),coal,2.4);line(...q(5,3,h+1),...q(11,3,h+1),'#838377',1);
 if(m.fire>.14)disk(...q(20,2,h+1),2.7,'#ffde83');
 disk(...q(2,0,h+3),4.7,'#886c51','#1c2824',1);
 disk(...q(1,0,h+6),5.15,kit,coal,1,.87);
 line(...q(-2,-3,h+7),...q(2,-2,h+8),light,1.65);
 if(u.kind==='medic'){const [x1,y1]=q(1,0,h+7);line(x1-3,y1,x1+3,y1,'white',1.8);line(x1,y1-3,x1,y1+3,'white',1.8)}
}
function copter(d,t){
 const x=d.x,y=d.y-58+Math.sin(t*4)*3;
 disk(x+17,d.y+4,19,'#1922177a',null,1,.54);
 if(troops.naturalWidth){
  const a=Math.atan2(d.ty-y,d.tx-x)-Math.PI/2;
  c.save();c.translate(x,y);c.rotate(a);
  asset(troops,[38,618,601,592],0,0,50,49);
  for(let i of [-1,1])for(let j of [-1,1]){
   let r=t*34+i;
   disk(i*15,j*14.5,12,'#d9dcd329','#1318194a',1.2);
   line(i*15+11*Math.cos(r),j*14.5+11*Math.sin(r),i*15-11*Math.cos(r),j*14.5-11*Math.sin(r),'#151b1e99',2.2);
  }
  disk(0,5,2,colors[d.side]);c.restore();return
 }
 for(let i of [-1,1])for(let j of [-1,1]){
  let a=x+i*13,b=y+j*9,r=t*30+i;
  line(x,y,a,b,'#161c1e',3);disk(a,b,9,'#f0f7f459','#1d2a2f',.75,.61);line(a-8*Math.cos(r),b-4*Math.sin(r),a+8*Math.cos(r),b+4*Math.sin(r),coal,1.8);disk(a,b,2,coal)
 }
 rect(x-5,y-7,10,15,coal,3);rect(x-3,y-5,6,8,colors[d.side],1);disk(x,y+6,3,'white',coal,1)
}
const spots=[[-21,4],[1,-1],[23,6],[-12,25],[15,28]];
function team(u,g,chosen){
 const k=colors[u.side],cover=underCover(g,u);
 if(chosen||cover)disk(u.x,u.y+5,40,chosen?'#55dff52a':'#ffdd8330',chosen?k:'#f0df89',2.6,.83);
 if(u.move&&u.kind==='tank'){
  for(let i=0;i<5;i++)grad(u.x-Math.cos(u.face)*(24+i*5),u.y-Math.sin(u.face)*(24+i*5),13+i*2,'#cdac783e')
 }
 if(u.kind==='tank')tank(u);
 else for(let i=0;i<u.men.length;i++){
  let m=u.men[i];if(!m.hp&&!m.down)continue;
  const [a,b]=spots[i],w=u.move?Math.sin(u.walk*.067+i*4.9)*3.5:0;
  const anchor=m.hp<=0&&m.fallen?m.fallen:u;
  const tuck=cover?.56:1,drift=u.move?Math.sin(u.walk*.045+i*1.3)*3:0;
  soldier(u,i,anchor.x+a*(u.side?-1:1)*tuck+w,anchor.y+(b-9)*(cover?1.6:1)+drift,g.t,cover);
 }
 if(u.build>0){rect(u.x-26,u.y+35,52,6,coal);rect(u.x-25,u.y+36,50*(1-u.build/(u.kind==='engineer'?1.75:3)),4,'#ffd56a')}
}
function effect(e){
 const {x,y,tx,ty,kind,age:a}=e;
 if(['shot','shell','missile'].includes(kind)){
  const big=kind!=='shot',n=big?1:e.count;
  for(let j=0;j<n;j++){
   const p=(a-j*.035)/(big?.22:.12);
   const ox=x+(big?0:spots[j][0]),oy=y+(kind==='missile'?-53:big?-16:spots[j][1]-22),dx=tx-ox+(!big?spots[j][0]*.7:0),dy=ty-oy+(!big?spots[j][1]*.6:0);
   if(p<0||p>1.4)continue;
   if(p<1){
    const t=Math.max(0,p-(big?.34:.15));line(ox+dx*t,oy+dy*t,ox+dx*p,oy+dy*p,big?'#ffd583':'#fff0b5',big?3:1.55);
    if(big)line(ox,oy,ox+dx*t,oy+dy*t,'#ffeeca70',3);
   }else disk(ox+dx,oy+dy,big?12:3,'#ffd26c');
  }
  if(big&&a>.21)effect({kind:'boom',x:tx,y:ty,age:a-.21});return;
 }
 if(kind==='boom'){
  if(a<.27){grad(x,y,54,'#ff8836ea');disk(x,y,25*(1-a/.27),'#fff8c1')}
  for(let i=0;i<11;i++){
   let f=a*.9+.08;
   c.globalAlpha=clamp(.84-a*.72,0,1);grad(x+Math.cos(i*4)*24*f,y+Math.sin(i*4)*18*f-a*30,13+29*f,a<.19?'#fe8c39':i%2?'#3a362f':'#857862')
  }c.globalAlpha=1;
 }else if(kind==='ping'||kind==='aid'||kind==='deploy'){
  c.globalAlpha=Math.max(0,1-a*1.5);
  disk(x,y,9+40*a,null,kind==='aid'?'#90ed9d':'#f8f6d1',3,.75);
  if(kind==='aid')label(x,y-24-a*30,'+',28,'#9cffac');c.globalAlpha=1;
 }
}
export class View{
 constructor(map,mini){
  this.map=map;this.mini=mini;this.zoom=1;this.focus={x:W/2,y:H/2};this.target=null;this.fx=[];this.tracks=[];this.resize();
 }
 resize(){
  this.w=this.map.clientWidth||innerWidth;this.h=this.map.clientHeight||innerHeight;
  const dpr=Math.min(window.devicePixelRatio||1,2,2380/this.w);
  this.map.width=Math.round(this.w*dpr);this.map.height=Math.round(this.h*dpr);this.px=dpr;
  this.min=Math.max(this.w/W,this.h/H,this.h<=620&&this.w>this.h?.8:.64);this.bounds();
 }
 bounds(){
  this.zoom=clamp(this.zoom,1,3.6);this.scale=this.min*this.zoom;
  const xr=this.w/(2*this.scale),yr=this.h/(2*this.scale);
  this.focus.x=clamp(this.focus.x,xr,W-xr);this.focus.y=clamp(this.focus.y,yr,H-yr);
 }
 look(p,immediate=false){this.target={x:p.x,y:p.y};if(immediate){this.focus={...this.target};this.target=null;this.bounds()}}
 sector(p){return {x:p.x+83,y:p.y-12}}
 pos(x,y){return {x:(x-this.w/2)/this.scale+this.focus.x,y:(y-this.h/2)/this.scale+this.focus.y}}
 pan(dx,dy){this.target=null;this.focus.x-=dx/this.scale;this.focus.y-=dy/this.scale;this.bounds()}
 magnify(r,x=this.w/2,y=this.h/2){
  const p=this.pos(x,y);this.zoom*=r;this.bounds();const q=this.pos(x,y);this.target=null;this.focus.x+=p.x-q.x;this.focus.y+=p.y-q.y;this.bounds()
 }
 emit(e){
  if(e.kind==='track'){this.tracks.push({...e,age:0});if(this.tracks.length>210)this.tracks.shift();return}
  this.fx.push({...e,age:0})
 }
 draw(g,selection,dt,frameDt,aim){
  if(!baked)scenery();
  if(this.target){
   let f=1-Math.exp(-11*frameDt);this.focus.x+=(this.target.x-this.focus.x)*f;this.focus.y+=(this.target.y-this.focus.y)*f;
   if(dist(this.focus,this.target)<1)this.target=null;
  }
  this.bounds();const sc=this.scale,d=this.px,unit=clamp(1/sc,.66,2.2);
  c=this.map.getContext('2d');c.setTransform(sc*d,0,0,sc*d,(this.w/2-this.focus.x*sc)*d,(this.h/2-this.focus.y*sc)*d);
  c.lineCap='round';c.lineJoin='round';c.drawImage(base,0,0,W,H);
  const list=g.army.filter(u=>visible(g,u)).map(u=>{
   const last=this.previous?.get(u.id);
   if(!last||dt<=0)return u;
   const f=this.fraction||0;
   return {...u,x:last.x+(u.x-last.x)*f,y:last.y+(u.y-last.y)*f,face:last.face+(u.face-last.face)*f,aim:last.aim+(u.aim-last.aim)*f,walk:last.walk+(u.walk-last.walk)*f}
  }).sort((a,b)=>a.y-b.y);
  for(const m of this.tracks){
   const p=basis(m.x,m.y,m.a);c.globalAlpha=.26*(1-m.age/10);
   for(let k of [-1,1])line(...p(-25,17*k),...p(-34,17*k),'#282116',6);m.age+=dt
  }
  c.globalAlpha=1;this.tracks=this.tracks.filter(m=>m.age<10);
  for(let p of g.scars){disk(p.x,p.y,33,'#332c23c7',null,1,.7);for(let i=0;i<6;i++)grad(p.x+Math.sin(i*8+g.t)*7+i*3,p.y-i*12,26,'#2f2b25ae')}
  for(let t of g.trench)trench(t.x,t.y);
  if(g.mode==='control')for(let p of g.points){
   const k=colors[p.own]||colors[2];
   disk(p.x,p.y,88,k+'21',k+'d0',2*unit,.92);c.setLineDash([5,6]);disk(p.x,p.y,80,null,k,1,.92);c.setLineDash([]);
   tower(p.x-37,p.y-17,p.own,g.t*3+.1)
  }
  gradientFog(g);
  for(let u of list)if(selection.includes(u.id)&&u.path.length){
   let p=u;c.setLineDash([10*unit,5*unit]);c.lineDashOffset=-g.t*16;
   for(let a of u.path){line(p.x,p.y,a.x,a.y,'#10212dc7',4*unit);line(p.x,p.y,a.x,a.y,'#a4edff',2*unit);p=a}
   c.setLineDash([]);c.lineDashOffset=0;disk(p.x,p.y,10*unit,'#67e6ff3a',colors[0],2*unit);
  }
  if(g.mode==='raid'){
   const to=g.raider?hqs[0]:g.intel;disk(to.x,to.y,g.raider?103:54,'#ffc04833','#ffdb75',2.5*unit,.83);
   if(!g.raider){rect(to.x-12,to.y-8,24,16,'#302819',2);rect(to.x-9,to.y-6,18,11,'#ffbd3f',2)}
  }
  for(const d of g.drones){
   disk(d.tx,d.ty,152,colors[d.side]+'14',colors[d.side],1.5*unit,.94);
   if(d.age<3.1)disk(d.tx,d.ty,150-42*d.age,null,colors[d.side],2.6*unit,.94)
  }
  for(let u of list)team(u,g,selection.includes(u.id));
  for(let e of this.fx){effect(e);e.age+=dt}
  this.fx=this.fx.filter(e=>e.age<(e.kind==='shot'?.34:1.32));
  for(let m of g.smoke){
   c.globalAlpha=.85*Math.min(1,m.life/2);
   for(let j=0;j<12;j++){
    c.save();const a=j*2.4+g.t*.2;
    c.translate(m.x+Math.sin(a)*52+(8-m.life)*2,m.y+Math.cos(a)*44+2*j-15);
    c.rotate(a*1.4);c.drawImage(vapor,-60,-60,128,128);c.restore()
   }
   c.globalAlpha=1
  }
  for(let d of g.drones)copter(d,g.t);
  const tag=(p,s,k,w=56,off=-65)=>{c.save();c.translate(p.x,p.y+off);c.scale(unit,unit);rect(-w/2,-12,w,23,'#0c181ee8',3);label(0,0,s,12,k);c.restore()};
  for(let side=0;side<2;side++)tag(hqs[side],'HQ',colors[side],41,-84);
  const badges=[];
  for(let u of list.slice().sort((a,b)=>Number(selection.includes(b.id))-Number(selection.includes(a.id)))){
   const selected=selection.includes(u.id),k=colors[u.side];
   let by=u.y-36;
   const crowded=list.some(v=>v!==u&&dist(u,v)*sc<48);
   if(crowded&&!selected){
    const k=colors[u.side],w=22*unit;
    rect(u.x-w*.5-1,by-3,w+2,5*unit,'#0d161deb',1);
    rect(u.x-w*.5,by-2,health(u)*w,3*unit,k);continue
   }
   for(let j=0;j<5&&badges.some(b=>Math.abs(u.x-b.x)*sc<51&&Math.abs(by-b.y)*sc<24);j++)by-=25*unit;
   badges.push({x:u.x,y:by});
   c.save();c.translate(u.x,by);c.scale(unit,unit);const text=u.side?(u.kind==='tank'?'◆':'× '+alive(u)):u.name.toUpperCase();
   const w=u.side?31:text.length*7.7+12;
   rect(-w/2,-21,w,19,selected?k:badge[u.side],3);
   label(0,-11.5,text,11.5,selected?'#0b262d':'#fff');
   rect(-w/2,-2,w,4,'#121817');rect(-w/2,-2,w*health(u),3,health(u)<.3?'#ff9d4e':k);
   if(underCover(g,u))rect(-w/2-5,-20,3,21,'#ffe5a7');
   c.restore()
  }
  if(g.mode==='control')for(let p of g.points){
   const k=p.fight?'#ffca4a':colors[p.own]||colors[2];
   c.save();const pos=this.sector(p);c.translate(pos.x,pos.y);c.scale(unit,unit);poly([[-20,0],[0,-20],[20,0],[0,20]],badge[p.own]||'#252b28',k,2.1);
   label(0,0,p.tag,16,k);if(p.fight)label(28,1,'!',20,'#ffda77');
   if(p.bar>0){rect(-23,23,46,5,coal,1);rect(-23,23,p.bar*46,5,colors[p.claim],1)}c.restore()
  }
  else tag(g.raider?{x:g.intel.x-44*unit,y:g.intel.y}:g.intel,g.raider?'★':'◆','#ffcf54',29,g.raider?-36-10*unit:-55);
  if(aim){const r=aim.type==='drone'?152:90;disk(aim.x,aim.y,r,'#ffca4b1f','#ffdf95',1.7*unit,.94)}
  c=this.mini.getContext('2d');c.setTransform(.2,0,0,.2,0,0);c.drawImage(base,0,0,W,H);rect(0,0,W,H,'#111f29a1');
  for(const a of list)disk(a.x,a.y,selection.includes(a.id)?37:26,colors[a.side],selection.includes(a.id)?'white':coal,7);
  if(g.mode==='control')for(const p of g.points)label(p.x,p.y,p.tag,122,colors[p.own]||'white');
  else disk(g.intel.x,g.intel.y,45,'#ffcc46');
  c.strokeStyle='#eef7ee';c.lineWidth=10;c.strokeRect(this.focus.x-this.w/2/sc,this.focus.y-this.h/2/sc,this.w/sc,this.h/sc);
 }
}
