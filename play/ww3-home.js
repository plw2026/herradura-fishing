// Single paint on entry or resize. Only the sparks move. All targets are native buttons.
const paper='#f4f2e9', fire='#ffb549', dark='#101618', pale='#d2d9d8';
const paths={
  player:'M3 4L12 8L21 4V8L12 12L3 8Z M3 12L12 16L21 12V16L12 20L3 16Z',
  sound:'M3 9H7L12 5V19L7 15H3Z M16 8Q20 12 16 16 M19 5Q26 12 19 19',
  mute:'M3 9H7L12 5V19L7 15H3Z M16 9L22 15M16 15L22 9',
  full:'M3 9V4H9 M15 4H21V9 M21 15V20H15 M9 20H3V15',
  settings:'M3 6H13 M17 6H21 M3 12H7 M11 12H21 M3 18H12 M16 18H21 M17 6A2 2 0 1 1 13 6A2 2 0 1 1 17 6 M11 12A2 2 0 1 1 7 12A2 2 0 1 1 11 12 M16 18A2 2 0 1 1 12 18A2 2 0 1 1 16 18',
  leave:'M11 4H4V20H11 M9 12H21 M16 7L21 12L16 17',
  net:'M4 19V17Q4 14 7 14H12Q15 14 15 17V19 M13 8A3.5 3.5 0 1 1 6 8A3.5 3.5 0 1 1 13 8 M16 5Q21 8 16 11 M18 14Q21 14 21 18V19',
  play:'M5 2L21 12L5 22Z', more:'M5 5L12 12L5 19 M12 5L19 12L12 19',
  ways:'M3 3H10V10H3Z M14 3H21V10H14Z M3 14H10V21H3Z M14 14H21V21H14Z',
  army:'M12 2L21 5V12Q20 19 12 22Q4 19 3 12V5Z M8 10L12 12L16 10 M8 14L12 16L16 14',
  guide:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  mission:'M12 1V7M12 17V23M1 12H7M17 12H23 M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12 M12 11.8V12.2',
  right:'M9 5L16 12L9 19'
};
// A cut-steel two-line wordmark. Shapes stay identical on phones without condensed fonts.
const letter={
 W:'M0 0H21L26 62L32 0H49L55 62L60 0H81L67 100H46L40.5 51L35 100H14Z',
 O:'M10 0H53L63 10V90L53 100H10L0 90V10Z M22 19V81H41V19Z',
 R:'M0 0H53L63 10V49L53 58L67 100H42L31 62H23V100H0Z M23 19V43H40V19Z',
 L:'M0 0H23V80H52V100H0Z',
 D:'M0 0H52L64 12V88L52 100H0Z M23 19V81H41V19Z',
 A:'M16 0H51L68 100H45L43 82H24L22 100H0Z M27 63H40L33.5 17Z',
 I:'M0 0H24V100H0Z'
};
function logo(c,x,y,w){
 c.save();c.translate(x,y);c.scale(w/347,w/347);
 const mask=new Path2D();
 for(const [k,ox,oy] of [['W',0,0],['O',87,0],['R',157,0],['L',230,0],['D',283,0],['W',0,108],['A',86,108],['R',161,108],['I',253,108],['I',288,108],['I',323,108]]){
   const p=new Path2D(letter[k]);c.save();c.translate(ox,oy);
   const g=c.createLinearGradient(0,0,0,100);
   g.addColorStop(0,k==='I'?'#ffca64':'#fffdf2');g.addColorStop(1,k==='I'?'#ff971d':'#d6d7d2');
   c.fillStyle=g;c.fill(p,'evenodd');c.restore();
   mask.addPath(p,{a:1,b:0,c:0,d:1,e:ox,f:oy});
 }
 c.clip(mask,'evenodd');
 let z=724;const r=()=>((z=Math.imul(z,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<3100;i++){
   c.fillStyle=i%6?'rgba(19,23,25,.26)':'rgba(22,24,28,.6)';
   c.fillRect(347*r(),208*r(),.16+r()**4*2.2,.14+r()*.64);
 }
 for(let i=0;i<35;i++){
   const a=r()*347,b=r()*208;c.strokeStyle='#13171755';c.lineWidth=.15+r()*.48;
   c.beginPath();c.moveTo(a,b);c.lineTo(a+r()*15,b-r()*5);c.stroke();
 }
 c.restore();
}
function type(c,t,x,y,size,width,color=paper,align='left',font='Bar, Impact, sans-serif'){
 c.save();c.font='700 '+size+'px '+font;c.textAlign=align;c.textBaseline='middle';
 c.fillStyle=color;c.fillText(t,x,y,width);c.restore()
}
function icon(c,k,x,y,s,color=paper){
 c.save();c.translate(x-s/2,y-s/2);c.scale(s/24,s/24);const p=new Path2D(paths[k]);
 c.fillStyle=c.strokeStyle=color;c.lineWidth=1.85;c.lineCap='round';c.lineJoin='round';
 if(k==='play'||k==='player')c.fill(p);else c.stroke(p);c.restore()
}
function card(c,x,y,w,h,fill,stroke,notch=0){
 c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h-notch);c.lineTo(x+w-notch,y+h);c.lineTo(x,y+h);c.closePath();
 c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}
}
function wash(c,x,y,w,h,vertical,stops){
 const g=c.createLinearGradient(x,y,x+(vertical?0:w),y+(vertical?h:0));
 for(const [p,col] of stops)g.addColorStop(p,col);
 c.fillStyle=g;c.fillRect(x,y,w,h)
}
function cover(c,img,x,y,w,h,u,v){
 if(!img?.width)return;
 const z=Math.max(w/img.width,h/img.height),sw=w/z,sh=h/z;
 c.drawImage(img,(img.width-sw)*u,(img.height-sh)*v,sw,sh,x,y,w,h)
}
export function homeModel({tr,es,player,rank,saved,mission,number,savedTitle,embed,wide,sound,build}){
 const order=mission?tr('MISSION ','MISIÓN ')+String(number).padStart(2,'0')+'   /   '+mission.toUpperCase():tr('CAMPAIGN COMPLETE','CAMPAÑA COMPLETA');
 return {
   name:player||tr('Set callsign','Elige tu apodo'),rank,profile:player?'career':'name',
   tools:[...(embed?[['leave',tr('Exit','Salir')]]:[]),['lang',es?'EN':'ES'],[sound?'sound':'mute',sound?tr('Mute','Silenciar'):tr('Enable sound','Activar sonido')],...(wide?[['full',tr('Full screen','Pantalla completa')]]:[]),['settings',tr('Graphics','Gráficos')]],
   caption:saved?savedTitle?tr('SAVED   /   ','GUARDADA   /   ')+savedTitle.toUpperCase():tr('SAVED BATTLE','BATALLA GUARDADA'):order,
   primary:saved?savedTitle?tr('CONTINUE CAMPAIGN','CONTINUAR CAMPAÑA'):tr('CONTINUE BATTLE','CONTINUAR BATALLA'):mission?tr('START CAMPAIGN','INICIAR CAMPAÑA'):tr('CHOOSE MISSION','ELEGIR MISIÓN'),
   action:saved||mission?'bigplay':'story',
   mission:saved&&mission?order:null, net:tr('MULTIPLAYER','MULTIJUGADOR'),ways:tr('GAME MODES','MODOS DE JUEGO'),
   army:tr('MY ARMY','MI EJÉRCITO'),guide:tr('HOW TO PLAY','CÓMO JUGAR'),setup:tr('SETTINGS','AJUSTES'),
   foot:build?'World War III  ·  '+tr('Preview build ','Versión de prueba ')+build:'',
   sky:tr('DRONE WARS','GUERRA DE DRONES'),hint:tr('Solo or with a friend','Solo o con un amigo'),
   lang:es?'English':'Español',label:tr('World War III main menu','Menú principal de World War III')
 }
}
// Distances are CSS pixels. The same rectangles position the native keyboard and touch targets.
export function paintHome(c,w,h,m,art={},safe={}){
 const targets=[], add=(a,label,x,y,width,height,v)=>targets.push({a,label,x,y,width,height,v});
 const port=w<h*1.04,short=!port&&h<550, compact=port&&h<690;
 const left=Math.max(safe.left||0,12,w*.055),right=Math.max(safe.right||0,12,w*.045);
 const top=Math.max(safe.top||0,Math.round(Math.max(8,h*(short?.022:.039))));
 const bottom=h-Math.max(safe.bottom||0,Math.max(9,h*(short?.025:.048)));
 const usable=w-left-right, unit=port?Math.min(1,usable/355):Math.min(1.16,h/830,usable/970);
 const skin='#0b1219cc',edge='#b4c8cf50',mid='#080e14';
 const bh=port?Math.min(h,Math.max(h*.60,w*.85)):h;targets.bh=bh;
 c.clearRect(0,0,w,h);c.fillStyle=mid;
 if(art.layer){if(bh<h)c.fillRect(0,bh-1,w,h-bh+1)}else{c.fillRect(0,0,w,h);cover(c,art.hero,0,0,w,bh,port?.89:.72,.18)}
 if(port){
   wash(c,0,0,w,bh,true,[[0,'#0003'],[.38,'#07101500'],[.64,'#080e144a'],[1,mid]]);
   wash(c,0,0,w,bh,false,[[0,'#060b1354'],[.67,'#060b1300']]);
 }else{
   wash(c,0,0,w,h,false,[[0,'#070e15b8'],[.31,'#050d1660'],[.57,'#060c1200']]);
 }
 wash(c,0,0,w,h,true,[[0,'#080e156c'],[.145,'#09101700'],[.61,'#09101700'],[1,port?'#050a10a0':'#050a10cd']]);
 const hit=44,gap=w<470?1:7;
 let tx=w-right;
 for(const [k,t] of m.tools.slice().reverse()){
   if(k==='full'&&usable<(hit+gap)*m.tools.length+48)continue;
   tx-=hit;
   card(c,tx+2,top+2,40,40,'#081119b3','#d1e0e234',4);
   if(k==='lang')type(c,t,tx+22,top+22,18,30,paper,'center');
   else icon(c,k,tx+22,top+22,21);
   add('ww-'+k,k==='lang'?m.lang:t,tx,top,44,44);tx-=gap
 }
 const pw=Math.min(tx-left-4,port?174:225);
 if(pw>=44){
   const slim=pw<99;
   card(c,left,top+1,39,42,'#101820b5','#ffc9797a',7);icon(c,'player',left+19,top+22,26,fire);
   if(!slim){
    type(c,m.name,left+50,top+12,20,pw-51);
    type(c,m.rank.toUpperCase(),left+50,top+33,14,pw-51,fire);
   }
   add(m.profile,m.name+' · '+m.rank,left,top,pw,44)
 }
 const bw=port?Math.min(usable,500):Math.min(usable*.52,Math.max(295,Math.min(w*.365,h*.6,540)));
 const x=port?(w-bw)/2:left, ph=short?46:compact?50:Math.round(60+unit*12);
 const sh=short?44:compact?44:Math.round(46+unit*10);
 const gy=short?6:10, under=44,skyH=short?54:compact?55:Math.round(61+unit*13);
 const skyW=port?bw:Math.min(320,bw*.90,usable-bw-20);
 const sy=bottom-skyH, sx=port?x:w-right-skyW;
 const navBottom=port?sy-(compact?5:13):bottom;
 const footY=navBottom-under;
 const gapFooter=short?6:port?(compact?5:10):Math.min(65,Math.max(18,.065*h));
 const sideMission=short&&h<440;
 const more=m.mission&&!sideMission?44:0;
 const secY=footY-gapFooter-sh-more;
 const mainY=secY-gy-ph;
 const captionY=mainY-(short?16:22);
 const available=captionY-(short?20:port?32:43)-top-51;
 const lw=Math.max(32,Math.min(bw*(port?(h<615?.50:.82):1),available*347/208,(port?.27:.34)*h*347/208));
 const ly=captionY-(short?18:port?30:42)-lw*208/347;
 if(lw>100)logo(c,x,ly,lw);
 else type(c,'WORLD WAR III',x,Math.max(top+57,captionY-27),23,bw);
 icon(c,'mission',x+9,captionY,17,fire);
 type(c,m.caption,x+27,captionY+1,short?14:port?16:18,bw-28,pale);
 const g=c.createLinearGradient(x,mainY,x+bw,mainY+ph);
 g.addColorStop(0,'#ffcd70');g.addColorStop(1,'#ffa52e');
 card(c,x,mainY,bw,ph,g,'#ffd695',short?9:14);
 icon(c,'play',x+ph*.51,mainY+ph/2,ph*.39,dark);
 type(c,m.primary,x+ph*.98,mainY+ph*.5,ph*.464,bw-ph*1.75,dark);
 icon(c,'more',x+bw-ph*.47,mainY+ph/2,ph*.38,dark);
 add(m.action,m.primary+' · '+m.caption,x,mainY,bw,ph);
 const sw=(bw-gy)/2;
 for(const [j,k] of ['net','ways'].entries()){
   const px=x+(sw+gy)*j;
   card(c,px,secY,sw,sh,skin,edge,6);
   const small=sw<154;const offset=small?16:sw*.135;
   icon(c,k,px+offset,secY+sh/2,small?16:21,fire);
   type(c,m[k],px+offset+(small?15:20),secY+sh*.5,short?16:Math.min(23,sw*.115),sw-offset-(small?23:30));
   add(k,m[k],px,secY,sw,sh)
 }
 if(m.mission){
   const mx=sideMission?sx:x,my=sideMission?sy-50:secY+sh,mw=sideMission?skyW:bw;
   if(sideMission)card(c,mx,my,mw,44,skin,edge);
   type(c,m.mission,mx+(sideMission?10:4),my+22,16,mw-36,paper);
   icon(c,'right',mx+mw-12,my+22,18,fire);
   add('nextlv',m.mission,mx,my,mw,44)
 }
 const foot=[['army','army'],['guide','guide'],['ww-setup','settings','setup']],fw=Math.min(bw/foot.length,175);
 for(const [i,[a,k,t]] of foot.entries()){
   const px=x+i*fw;
   icon(c,k,px+10,footY+22,19,pale);
   type(c,m[t||k],px+28,footY+22,short||fw<125?15:18,fw-34,paper);
   add(a,m[t||k],px,footY,fw,44)
 }
 if(m.foot&&h-bottom>=20)type(c,m.foot,port?w/2:x,(bottom+h)/2,11,port?usable:bw,'#93a4a8',port?'center':'left','system-ui, sans-serif');
 card(c,sx,sy,skyW,skyH,'#111a21ed','#9ab0c756',0);
 const pic=Math.min(skyW*.32,skyH*1.4);
 cover(c,art.drone,sx+1,sy+1,pic,skyH-2,.5,.45);
 targets.clip={x:sx+1,y:sy+1,w:pic,h:skyH-2};
 wash(c,sx+1,sy+1,pic,skyH-2,false,[[0,'#0c121500'],[.64,'#0d171c33'],[1,'#111a21']]);
 c.fillStyle=fire;c.fillRect(sx,sy,3,skyH);
 const dx=sx+pic+9;
 type(c,m.sky,dx,sy+skyH*.35,Math.min(23,skyH*.32),skyW-pic-40);
 type(c,m.hint,dx,sy+skyH*.69,Math.min(13,skyH*.21),skyW-pic-40,pale,'left','system-ui, sans-serif');
 icon(c,'right',sx+skyW-18,sy+skyH*.5,18,fire);
 add('wayin',m.sky+' · '+m.hint,sx,sy,skyW,skyH,'sky');
 return targets
}

// Moving pictures behind the menu: the key art, then shots taken from our own game. [file, focus across in portrait, focus down, focus across in landscape]
const SLIDES=[['ww3-dawn.webp?v=1',.89,.18,.72],['hero.webp?v=1',.5,.5,.5],['way/war_conq.webp?v=4',.5,.45,.5],['way/war_tdm.webp?v=4',.55,.5,.5],['way/war_surv.webp?v=4',.5,.45,.5]];
let unmount;
export function unmountHome(){unmount?.();unmount=null}
export function mountHome(host,model){
 const active=document.activeElement?.dataset?.a;
 unmountHome();
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),art={},buttons=new Map();
 canvas.setAttribute('aria-hidden','true');
 host.classList.add('ww3-home');
 host.setAttribute('role','navigation');host.setAttribute('aria-label',model.label);
 host._h=null;
 const bg=document.createElement('div');bg.className='ww3-bg';bg.setAttribute('aria-hidden','true');art.layer=true;
 const slides=SLIDES.map(([src,pu,v,lu],i)=>{const im=new Image();im.alt='';im.decoding='async';im._f=[pu,v,lu];im._src=src;if(!i){im.src=src;im.className='on'}bg.append(im);return im});
 host.replaceChildren(bg,canvas);
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;let cur=0,swap=0;
 const later=setTimeout(()=>{if(!still)for(const im of slides)if(!im.src)im.src=im._src},1800);
 const turn=setInterval(()=>{
   if(still||document.hidden)return;const nx=(cur+1)%slides.length,a=slides[cur],b=slides[nx];
   if(!b.complete||!b.naturalWidth)return;
   a.classList.replace('on','was');b.classList.add('on');cur=nx;clearTimeout(swap);swap=setTimeout(()=>a.classList.remove('was'),1800)
 },7000);
 for(let i=0;i<5;i++){
   const dot=document.createElement('i');dot.style.setProperty('--i',i);dot.setAttribute('aria-hidden','true');host.append(dot)
 }
 let frame=0,disposed=false;
 // drone camera clips recorded from the game play one after another in the drone picture
 const reel=['d1','d2','d3','d4'],vid=document.createElement('video');let ri=Math.random()*4|0;Object.assign(vid,{muted:true,playsInline:true,preload:'metadata',tabIndex:-1});vid.setAttribute('aria-hidden','true');vid.setAttribute('playsinline','');vid.className='dclip';Object.assign(vid.style,{position:'absolute',objectFit:'cover',pointerEvents:'none',opacity:'0',transition:'opacity .5s',WebkitMaskImage:'linear-gradient(90deg,#000 62%,transparent)',maskImage:'linear-gradient(90deg,#000 62%,transparent)'});
 const roll=()=>{vid.src='film/'+reel[ri%4]+'.mp4?v=1';ri++;vid.play().then(()=>vid.style.opacity='1',()=>{})};vid.addEventListener('ended',roll);vid.addEventListener('error',()=>{if(ri<12)roll()});
 const dcalm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const clip=r=>{if(!r||dcalm){vid.hidden=true;return}vid.hidden=false;Object.assign(vid.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});if(!vid.isConnected){host.insertBefore(vid,canvas.nextSibling);roll()}};
 const draw=()=>{
   frame=0;
   const w=host.clientWidth,h=host.clientHeight;
   if(disposed||!w||!h)return;
   const css=getComputedStyle(host),safe={};
   for(const k of ['Top','Bottom','Left','Right'])safe[k.toLowerCase()]=parseFloat(css['padding'+k])||0;
   const rh=Math.max(h,(w<h*1.04?465:295)+safe.top+safe.bottom);
   const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(4000000/(w*rh)));
   const width=Math.round(w*ratio),height=Math.round(rh*ratio);
   if(canvas.width!==width)canvas.width=width;
   if(canvas.height!==height)canvas.height=height;
   canvas.style.width=w+'px';canvas.style.height=rh+'px';
   ctx.setTransform(width/w,0,0,height/rh,0,0);
   const list=paintHome(ctx,w,rh,model,art,safe),port=w<rh*1.04;
   bg.style.height=list.bh+'px';
   for(const im of slides)im.style.objectPosition=im.style.transformOrigin=(im._f[port?0:2]*100)+'% '+(im._f[1]*100)+'%';
   for(const b of list){
     let e=buttons.get(b.a);
     if(!e){
       e=document.createElement('button');e.type='button';e.dataset.a=b.a;
       if(b.v)e.dataset.v=b.v;
       e.title=b.label;e.setAttribute('aria-label',b.label);e.textContent=b.label;
       buttons.set(b.a,e);host.append(e)
     }
     Object.assign(e.style,{left:b.x+'px',top:b.y+'px',width:b.width+'px',height:b.height+'px'})
   }
   for(const [a,b] of buttons)if(!list.some(t=>t.a===a)){b.remove();buttons.delete(a)}
   clip(list.clip);
 };
 const schedule=()=>{if(!disposed&&!frame)frame=requestAnimationFrame(draw)};
 const ro=new ResizeObserver(schedule);ro.observe(host);
 document.fonts?.load('700 22px Bar').then(schedule,()=>{});
 for(const [k,url] of [['drone','way/war_sky.webp?v=4']]){
   const img=art[k]=new Image();img.onload=schedule;img.src=url
 }
 draw();
 if(active)buttons.get(active)?.focus({preventScroll:true});
 unmount=()=>{
   disposed=true;vid.removeEventListener('ended',roll);vid.pause();vid.removeAttribute('src');vid.load();ro.disconnect();cancelAnimationFrame(frame);clearTimeout(later);clearTimeout(swap);clearInterval(turn);
   for(const img of Object.values(art))if(img instanceof Image)img.onload=null;
   host.replaceChildren();host.classList.remove('ww3-home');
   host.removeAttribute('role');host.removeAttribute('aria-label');
   canvas.width=canvas.height=0
 }
}
export function graphicsMenu(tr,value,override,build){
 const names=[['auto',tr('Automatic','Automático'),tr('Let this device choose','El dispositivo decide')],
   ['0',tr('Low','Bajo'),tr('Smoother on older phones','Más fluido en teléfonos antiguos')],
   ['1',tr('Medium','Medio'),tr('Balanced detail and speed','Equilibrio entre detalle y velocidad')],
   ['2',tr('High','Alto'),tr('Most detail on faster devices','Más detalle en equipos potentes')]];
 const valid=q=>/^[012]$/.test(q);
 const current=valid(override)?override:valid(value)?value:'auto';
 return '<h2>'+tr('Graphics','Gráficos')+'</h2><small>World War III · '+tr('Build ','Versión ')+build+'</small><p>'+ (valid(override)?tr('The link sets the quality. Open it without q to choose here.','El enlace fija la calidad. Ábrelo sin q para elegir aquí.'):tr('Applies to the next battle.','Se aplica a la próxima batalla.'))+'</p><div class="ww3-options">'+
 names.map(([v,name,help])=>'<button data-a="ww-quality" data-v="'+v+'" aria-pressed="'+(current===v)+'" '+(valid(override)?'disabled':'')+'><b>'+name+'</b><small>'+help+'</small></button>').join('')+'</div><button data-a="close">'+tr('Back','Volver')+'</button>'
}

// One place for every setting the home screen offers. Each row opens or flips one thing.
export function settingsMenu(tr,{es,sound,quality,locked,full,isFull,build,blur}){
 const Q={auto:tr('Automatic','Automático'),0:tr('Low','Bajo'),1:tr('Medium','Medio'),2:tr('High','Alto'),3:tr('Ultra','Ultra')};
 const row=(a,name,value)=>'<button data-a="'+a+'"><b>'+name+'</b><small>'+value+'</small></button>';
 return '<h2>'+tr('Settings','Ajustes')+'</h2><small>World War III · '+tr('Build ','Versión ')+build+'</small><div class="ww3-options">'+
  row('ws-gfx',tr('Graphics quality','Calidad gráfica'),(Q[quality]||Q.auto)+(locked?tr(' · set by the link',' · fijada por el enlace'):''))+
  row('ws-lang',tr('Language','Idioma'),es?'Español · toca para English':'English · tap for Español')+
  row('ws-snd',tr('Sound','Sonido'),sound?tr('On','Activado'):tr('Off','Apagado'))+
  (blur!==undefined?row('ws-blur',tr('Motion blur','Desenfoque de movimiento'),(blur?tr('On','Activado'):tr('Off','Apagado'))+tr(' · drone dives, blasts · next battle',' · drones y explosiones · próxima batalla')):'')+
  (full?row('ws-full',tr('Full screen','Pantalla completa'),isFull?tr('On','Activada'):tr('Off','Apagada')):'')+
  row('ws-classic',tr('Classic game','Juego clásico'),tr('Hood or War menu, with the Hood side','Menú de Hood or War, con el lado Barrio'))+
 '</div><button data-a="close">'+tr('Back','Volver')+'</button>'
}
