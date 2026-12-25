/* Herradura Bay. Static scenery is painted once per light change.
   The horizon follows the local ephemeris, the boat floats at the modelled tide. */
(() => {
'use strict';
const mix = (a,b,f) => a.map((v,i)=>v+(b[i]-v)*f);
const css = (a,o=1) => 'rgba('+a.map(Math.round).join(',')+','+o+')';
const ss = (a,b,x) => {const f=Math.max(0,Math.min(1,(x-a)/(b-a)));return f*f*(3-2*f)};
const PI = Math.PI, sin=Math.sin, cos=Math.cos;
const stops=[
 [-16,[5,13,37],[22,53,104],[77,148,187],[12,110,146],[2,19,39],[6,22,44]],
 [-6,[20,30,75],[90,74,145],[248,135,106],[37,109,137],[4,28,55],[19,30,61]],
 [1,[25,52,97],[203,98,102],[255,208,127],[41,144,149],[4,46,70],[34,50,75]],
 [9,[12,82,137],[112,176,199],[255,218,161],[30,173,179],[4,54,82],[17,77,93]],
 [34,[10,92,154],[73,178,213],[192,237,237],[23,198,196],[4,59,93],[15,94,94]],
 [90,[8,85,148],[63,169,217],[191,238,243],[22,190,193],[4,59,93],[15,94,101]]
];
function pal(h){
 let n=1;while(n<stops.length-1&&stops[n][0]<h)n++;
 const a=stops[n-1],b=stops[n],r=ss(a[0],b[0],h);
 return a.slice(1).map((v,i)=>mix(v,b[i+1],r));
}
const paths=new Map();
let cur=null,raf=0;
function stop(){
 cancelAnimationFrame(raf);
 if(cur){cur.observer?.disconnect();cur.sight?.disconnect();cur.cancel();cur=null;}
}
function start(cv){
 stop();if(!cv)return;
 let c=cv.getContext('2d'); if(!c)return;
 const S=cur={cv},bg=document.createElement('canvas'),motion=matchMedia('(prefers-reduced-motion: reduce)');
 let w=0,h=0,scale=1,last=-100,baseTime=-1,update=0,visible=true;
 let sky,mid,edge,sea,deep,land,sun,moon,night,hy,wl,lx,light;
 const grad=(y0,y1,...cs)=>{const g=c.createLinearGradient(0,y0,0,y1);cs.forEach((v,i)=>g.addColorStop(i/(cs.length-1),v));return g};
 const rect=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b)};
 const disc=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()};
 function path(d,fill,line,width=1){
   let p=paths.get(d);if(!p){p=new Path2D(d);paths.set(d,p)}
   if(fill){c.fillStyle=fill;c.fill(p)}if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(p)}
 }
 function glow(x,y,rx,ry,rgb,a){
   c.save();c.translate(x,y);c.scale(rx,ry);
   const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,css(rgb,a));g.addColorStop(.4,css(rgb,a*.38));g.addColorStop(1,css(rgb,0));
   rect(-1,-1,2,2,g);c.restore();
 }
 let seed;
 function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 function scene(){
  const t=S.when??Date.now();sun=sunAlt(t);moon=moonAlt(t);
  [sky,mid,edge,sea,deep,land]=pal(sun);
  night=ss(-1,-12,sun);
  const tide=Math.max(0,Math.min(1,(tideAt(t)+.3)/3.5));
  hy=h*.443;wl=h*(.565-.045*tide);
  const lunar=sun<-3,alt=lunar?moon:sun,rise=(lunar?moonAlt:sunAlt)(t+600000)>alt;
  const a=Math.max(0,Math.min(1,alt/(lunar?80:62)));
  lx=w*(.5+(rise?1:-1)*(.37-.33*a));
  const ly=hy-(hy-Math.min(hy*.65,Math.max(90,h*.245)))*sin(a*PI/2);
  const rad=Math.min(25,Math.max(13,h*.044)),warm=1-ss(4,26,sun);
  light=lunar?[189,236,255]:mix([255,255,245],[255,210,127],warm);
  c=bg.getContext('2d');c.setTransform(scale,0,0,scale,0,0);seed=1751;
  rect(0,0,w,h,grad(0,hy,css(sky),css(mid),css(edge)));
  glow(lx,hy,w*.57,hy*.93,light,.28);
  if(night>.02){
   // Faint band of stars and a few brighter points.
   for(let n=0;n<Math.floor(w*.58);n++){
    const x=rand()*w,y=rand()*hy*.88,r=rand()**5+.23;
    disc(x,y,r,css([223,244,255],night*(.16+rand()*.75)*(1-y/hy*.76)));
    if(r>1.14){glow(x,y,6,6,[122,207,255],.36);rect(x-.26,y-3,.52,6,'#edfaff6e')}
   }
  }
  if(alt>-3){
   const r=rad*(lunar?.86:1.02);
   glow(lx,ly,r*7,r*6,light,.42);glow(lx,ly,r*2.1,r*2.1,light,.64);
   disc(lx,ly,r,lunar?'#4e7195':'#fffae4');
   if(lunar){
    const phase=moonAge(t)/29.53058885,sign=phase<.5?1:-1;
    c.save();c.translate(lx,ly);c.scale(sign,1);
    c.beginPath();c.arc(0,0,r,-PI/2,PI/2);
    for(let n=0;n<=60;n++){const v=PI/2-n*PI/60;c.lineTo(r*cos(v)*cos(phase*PI*2),r*sin(v))}
    c.fillStyle='#fff5d9';c.fill();c.clip();
    for(let n=0;n<32;n++)disc((rand()-.5)*r*2,(rand()-.5)*r*2,rand()*r*.24,'#ae95641c');c.restore();
   }
  }
  // Layered altocumulus and headlands. Small, broken silhouettes along the tree line.
  for(let i=0;i<21;i++){
   const cx=rand()*w,cy=hy*(.44+rand()*.54),width=w*(.04+rand()*.2);
   if(Math.abs(cx-lx)<width+rad&&Math.abs(cy-ly)<30)continue;
   c.fillStyle=css(mix(light,mid,night*.73),.05+rand()*.1);
   c.beginPath();c.moveTo(cx-width,cy);c.bezierCurveTo(cx-width*.48,cy-2,cx-width*.2,cy-rand()*15,cx+width*.37,cy-3);c.lineTo(cx+width,cy+1);c.closePath();c.fill();
  }
  for(let j=0;j<4;j++){
   c.beginPath();c.moveTo(0,hy+2);
   for(let x=0;x<w+2;x+=1.4){
    const u=x/w,b=4.2*j;
    const ridge=Math.max(0,.82-1.9*u-.15*j,2.45*u-1.19-.21*j);
    const noise=1+.17*sin(18*u+b)+.1*sin(37*u+b)+.04*sin(89*u+2*b)+rand()*(.02+j*.015);
    c.lineTo(x,hy+1-h*ridge*(.17-.015*j)*noise);
   }
   c.lineTo(w,hy+2);c.closePath();c.fillStyle=css(mix(land,edge,[.46,.28,.11,.015][j]));c.fill();
  }
  if(night>.1)for(let j=0;j<56;j++){
   const x=j<14?rand()*.17*w:w*(1-rand()*.26),y=hy-1-rand()*Math.max(0,Math.abs(x/w-.5)-.25)*h*.1;
   glow(x,y,6,4,[255,175,80],.48*night);disc(x,y,.4+rand()*.75,css([255,220,155],night*.96));
  }
  rect(0,hy,w,h-hy,grad(hy,wl+4,css(mix(edge,sea,.48)),css(mix(mid,deep,.42)),css(sea)));
  glow(lx,hy,w*.22,h*.13,light,.44);
  for(let i=0;i<w*1.12;i++){
   const x=rand()*w,y=rand();rect(x,hy+y*(wl-hy),2+rand()*(3+y*32),.5+y*.42,css(rand()<.46?light:deep,.07+rand()*.28));
  }
  rect(0,0,w,hy*.89,grad(0,hy*.89,'#02112592','#02132a36','#00163000'));
  c=cv.getContext('2d');update=performance.now();
 }
 // Sportfisher, in hull coordinates. The waterline clips the keel as it pitches.
 function boat(x,y,s,t){
  c.save();c.translate(x,y);c.scale(s,s);c.rotate(.014*sin(t*1.35)-.013);c.lineJoin=c.lineCap='round';
  const metal=grad(-60,5,'#fcffff','#dce8ed','#85a6ba','#395875'),shade='#102b43',brass='#fac775',rail='#deeff6';
  path('M-98 -25L-90 -47 M-94 -23L-74 -60 M-71 -28L-113 -81 M-64 -26L-100 -87 M-51 -28L-84 -70',null,rail,.82);
  path('M-112 -81Q-124 -53 -145 1 M-101 -87Q-111 -56 -128 -3',null,'#d2f5ff88',.48);
  path('M-51 -61L-101 -107 M-32 -69L-57 -112 M-25 -74V-106 M-22 -75L-19 -98 M-6 -64L-2 -92',null,'#e8f3f9',1);
  path('M-26 -83v-8h4v8 M-43 -82h37v2h-37z','#e8f5fa');
  path('M-35 -78Q-34 -88 -27 -88Q-20 -87 -19 -78Z','#effaff');
  path('M-59 -74Q-36 -80 -5 -76L6 -72L-58 -70Z',metal,rail,.6);
  path('M-55 -70H2L-4 -67H-54Z',shade);
  path('M-50 -69L-47 -49M-9 -68L0 -50 M-26 -69L-25 -51',null,rail,1.8);
  path('M-58 -52H-5L-1 -64Q7 -62 16 -51L10 -45H-58Z',metal);
  path('M-44 -55L-43 -63H-39Q-34 -65 -33 -56 M-21 -54L-18 -61H-11L-12 -55Z',shade);
  path('M-74 -20L-56 -50L13 -49L51 -25Z',metal,rail,.8);
  const glass=grad(-49,-26,'#163048','#081d35','#297196');
  path('M-67 -23L-53 -46H-34L-42 -26Z M-39 -26L-31 -46H-1L6 -30Z M9 -30L2 -46H13L40 -29Z',glass);
  path('M-36 -29L-30 -44H-6L-26 -40Z M8 -44H12L34 -31Z','#6ba5c97a');
  if(night>.08){
   c.globalAlpha=night;
   path('M-63 -27L-53 -44H-37L-43 -29Z M-37 -29L-30 -44H-24L-26 -30Z',grad(-44,-27,'#ffe6aa','#ee8d2e'));
   glow(-48,-35,34,18,[255,180,85],.35);c.globalAlpha=1;
  }
  path('M-88 -17V-34H-66L-55 -47 M24 -31L53 -43L111 -48L103 -34 M57 -43V-30 M83 -45V-31',null,rail,1);
  path('M-114 -21Q-30 -20 116 -36Q103 -11 62 2L-102 8Z',grad(-31,2,'#f4ffff','#bcd2e2','#769aba','#37597c'),rail,.9);
  path('M-113 -21Q-37 -19 116 -36L112 -30Q14 -15 -111 -16Z','#fcffff');
  path('M-112 -17Q-35 -16 112 -31 M-110 -12Q-10 -12 108 -26',null,shade,1.1);
  path('M-107 -4Q6 -2 97 -16L73 0L-101 9Z','#0a314b');
  path('M-108 -6Q12 -4 98 -18',null,brass,1.8);
  path('M-114 -22L-58 -22 M-58 -50L14 -50',null,'#fce6b2',2);
  for(let i=0;i<4;i++)disc(29+i*13,-17-i*1.65,1.78,shade);
  path('M-79 -15H-44L-47 -12H-78Z','#193a52');path('M-25 -100L-39 -97L-25 -93Z','#ff7659');
  for(const [a,b,col] of [[-25,-105,[255,239,197]],[-52,-69,[255,202,121]],[14,-49,[76,255,191]],[-98,-22,[255,213,148]],[99,-35,[242,255,255]]]){
   glow(a,b,11,11,col,.25+night*.65);disc(a,b,1.65,css(col));
  }
  c.restore();
 }
 // Pelagic fish. Hinged tail beats and small pectoral strokes at different depths.
 function fish(x,y,s,t,d,dorado){
  c.save();c.translate(x,y);c.scale(d*s,s);c.rotate(sin(t*.58)*.069-.055);
  c.save();c.translate(-33,0);c.scale(.8+.19*sin(t*2),1);c.rotate(.1*cos(t*2));
  path('M4 -2Q-7 -4 -23 -21Q-19 -8 -11 0Q-23 14 -24 19Q-9 6 4 2Z',grad(-20,20,'#ffed8f','#edaa24','#ffe6a0','#e89728'));
  c.restore();
  path(dorado?'M-32 -1Q-22 -10 14 -20Q24 -21 34 -10L-1 -5Z':'M-31 0L-19 -6L-24 -14L-11 -9L4 -10L-2 -23Q9 -18 16 -9Z',dorado?'#106091':'#4394ad','#97f2e1',.7);
  path('M-25 4L-26 12L-7 7L4 16L12 7Z','#e4b342');
  const color=dorado?grad(-14,11,'#008ebb','#35d4be','#c2e74c','#ffe06e','#fffae2'):grad(-13,12,'#184880','#2c91ae','#8fddd9','#f5e9af','#bacce8');
  path(dorado?'M-38 0Q-5 -11 23 -13Q35 -14 39 -3L44 0Q29 18 -9 8Q-20 4 -38 1Z':'M-38 -1C-15 -4 6 -24 43 -1Q21 18 -10 8L-38 1Z',color);
  path('M-29 0Q4 -5 24 -4 M23 -6Q20 3 26 7 M32 4L41 1',null,'#183f5980',.9);
  if(dorado){for(let i=0;i<18;i++)disc(21-i*2.34,(-6+sin(53*i)*5)*(1-i/27)+2,.94-i*.018,'#007997')}
  else for(let i=0;i<5;i++){const a=i*3;pathFin(-30+a,-3-a*.25)}
  path('M20 0Q11 6 1 5L12 0Z','#126789');disc(33,-3,2.48,'#fff6c1');disc(33,-3,1.57,'#031934');
  c.restore();
 }
 function pathFin(x,y){c.beginPath();c.moveTo(x,y);c.lineTo(x-1,y-2);c.lineTo(x+3,y);c.fillStyle='#ffc34f';c.fill()}
 const wave=(x,t)=>sin(x*.024+t*1.15)*2.85+sin(x*.052-t*.96)*1.25+sin(x*.136+t)*.33;
 function draw(t){
  c.drawImage(bg,0,0,w,h);seed=1345;
  const compact=w<600, bx=w*(compact?.57:.61)+4*sin(t*.19);
  const size=Math.min(w/492,h/367,1.45)*(compact?1.04:1);
  const by=wl+wave(bx,t);
  for(let i=0;i<120;i++){
   const v=rand(),x=lx+(rand()-.5)*(.05+v*.25)*w+sin(t*1.1+i)*7;
   rect(x,hy+v*(wl-hy),rand()*(5+v*21),.9+rand(),css(light,.18+.4*rand()+sin(t+i)*.16));
  }
  if(sun>-4){
   for(let n=0;n<5;n++){
    c.save();c.translate(((t*8+n*19)%(w+110))-43,hy*.69+n*3+sin(t*.74+n)*5);
    c.scale(.56+n*.075,.72+.32*sin(t*3+n));path('M-8 -3Q-4 -4 0 0Q3 -4 7 -3',null,css(land,.72),1.45);c.restore();
   }
  }
  boat(bx,by+1,size,t);
  for(let i=0;i<85;i++){
   const v=rand(),x=bx-(123+v*130)*size+rand()*25;
   rect(x,wl+wave(x,t)-rand()*4,1+rand()*11,.9,css(light,.52*(1-v)));
  }
  c.save();c.beginPath();c.moveTo(0,h);
  for(let x=0;x<=w+4;x+=4)c.lineTo(x,wl+wave(x,t));
  c.lineTo(w,h);c.closePath();c.clip();
  rect(0,wl-6,w,h-wl+6,grad(wl,h,css(mix(sea,[36,237,213],.32)),css(mix(deep,sea,.36)),css(deep),'#02101f'));
  glow(lx,wl,w*.36,h*.35,[82,243,224],.3);
  for(let i=0;i<30;i++){
   const x=rand()*w,d=(x-lx)*.29+25*sin(t*.3+i),f=rand()*w*.13;
   c.fillStyle=grad(wl,h*.95,css([146,255,245],.025+rand()*.112),'#81f4ee00');
   c.beginPath();c.moveTo(x,wl-5);c.lineTo(x+f*.4,wl-5);c.lineTo(x+d+f*1.5,h);c.lineTo(x+d,h);c.fill();
  }
  glow(bx,wl,154*size,32,deep,.96);
  for(let i=0;i<150;i++){
   const x=rand()*w;
   rect(x,wl+wave(x,t)+rand()**2*15,rand()*19,.45+rand()*.9,css([170,255,250],rand()*.33));
  }
  const depth=h-wl,base=cv.closest?.('.hs')?Math.min(depth*.63,Math.max(60,depth-94)):depth*.74;
  for(let n=0;n<22;n++){
   const x=(w+90)-((n*29+t*11)%(w+175)),y=wl+base*(.36+(n%5)*.089)+sin(t+n)*5;
   c.save();c.translate(x,y);c.scale(.54+(n%4)*.16,.5+(n%4)*.15);c.rotate(.07*sin(n+t));
   path('M-10 0Q0 -6 8 -1L14 -4L13 0L14 4L8 1Q0 6 -10 0','#052e48a8');c.restore();
  }
  for(let i=0;i<Math.round(w/2.9);i++){
   const x=rand()*w+sin(t*.4+i)*4,y=h-((rand()*depth+t*(2+rand()*6))%depth);
   disc(x,y,.26+rand()*.97,css([189,255,248],rand()*.48));
  }
  const unit=Math.min(w/380,base/90,1.4);
  for(const [u,v,s,n] of [[.68,.39,.57,3],[.46,.85,.74,6],[.19,.53,1,1],[.82,.87,.48,8]]){
   const phase=t*.22+n;
   const track=w+162*unit;
   const px=((u*w+81*unit+t*Math.min(11,w/47))%track)-81*unit;
   fish(px,wl+base*v+sin(phase*3)*5,unit*s,2.4*t+n,1,n===1||n===3);
  }
  for(let i=0;i<14;i++){
   const y=(i*9+13*t)%(depth*.8);c.strokeStyle='#bafff948';c.lineWidth=.69;c.beginPath();c.arc(w*.125+sin(t+i*1.3)*5+i*.76,h-y-31,1+(i%4)*.6,0,2*PI);c.stroke();
  }
  c.restore();
  c.beginPath();for(let x=0;x<=w+3;x+=3)c.lineTo(x,wl+wave(x,t));c.strokeStyle='#b6fff8bc';c.lineWidth=1.3;c.stroke();
 }
 function paint(n){
  if(S!==cur||!cv.isConnected){if(S===cur)stop();return}
  if(document.hidden||!visible||!cv.offsetParent)return;
  const b=cv.getBoundingClientRect(),r=Math.min(2,devicePixelRatio||1,Math.sqrt(2300000/(b.width*b.height)));
  if(!b.width||!b.height)return;
  if(w!==b.width||h!==b.height||scale!==r){
   w=b.width;h=b.height;scale=r;
   cv.width=bg.width=Math.round(w*r);cv.height=bg.height=Math.round(h*r);c.setTransform(r,0,0,r,0,0);update=0;
  }
  if(!update||n-update>30000||S.when!=null)scene();
  if(baseTime<0)baseTime=n;
  draw(S.time??(motion.matches?3:(n-baseTime)*.001));
 }
 function frame(n){
  if(S!==cur)return;
  if(n-last>=40){last=n;paint(n)}
  if(!motion.matches&&visible&&!document.hidden&&S===cur)raf=requestAnimationFrame(frame);
 }
 const refresh=()=>{if(S!==cur)return;cancelAnimationFrame(raf);last=-100;raf=requestAnimationFrame(frame)};
 const timer=setInterval(()=>{if(motion.matches&&visible&&!document.hidden)refresh()},60000);
 document.addEventListener('visibilitychange',refresh);motion.addEventListener?.('change',refresh);
 S.cancel=()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh);motion.removeEventListener?.('change',refresh)};
 if(window.ResizeObserver){S.observer=new ResizeObserver(refresh);S.observer.observe(cv)}
 if(window.IntersectionObserver){S.sight=new IntersectionObserver(e=>{visible=e[0].isIntersecting;refresh()});S.sight.observe(cv)}
 S.test=(when,t=3)=>{S.when=when;S.time=t;paint(performance.now())};refresh();
}
window.KWScene={start,stop,pal,get cur(){return cur}};
})();
