import {lanes,ridges} from './detail.js?v=10';
// The ground: a patchwork of fields, roads, a river you can wade in places, and craters with real depth.
import {T,patch,rep,NOISE,FRAME,Pool} from './kit.js?v=10';
import {Mesh3} from './models.js?v=10';
import {W,H,clamp,hyp,rng,ix,segD} from './world.js?v=10';
import {meadowMask} from './flora.js?v=10';
const PI=Math.PI,HW=.95;export const E=110;
/* ripe, cut, sown, bare: what grows on each kind of field in each season */
const CROP={summer:['vec3(.92,1.02,.80)','vec3(.165,.124,.088)','vec3(.375,.285,.130)','vec3(.150,.170,.066)','vec3(.150,.190,.066)'],autumn:['vec3(1.12,.94,.70)','vec3(.195,.152,.115)','vec3(.36,.285,.160)','vec3(.170,.132,.082)','vec3(.165,.175,.078)'],winter:['vec3(1.)','vec3(.20,.165,.135)','vec3(.55,.47,.34)','vec3(.30,.24,.18)','vec3(.36,.42,.28)'],desert:['vec3(1.)','vec3(.62,.46,.29)','vec3(.72,.60,.36)','vec3(.6,.5,.3)','vec3(.52,.50,.26)']};
export function ground(v){const A=v.A,w=v.w,bio=w.cfg.biome,D=w.desert,snow=bio==='winter',r=rng(w.cfg.seed+77);const K=Math.min(8,Math.max(2,Math.floor((v.q>1?4096:v.q?3072:2048)/W))),cv=document.createElement('canvas');cv.width=W*K;cv.height=H*K;const c=cv.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,cv.width,cv.height);c.scale(K,K);c.lineCap=c.lineJoin='round';
 const line=(c,p,off,wd,col)=>{c.strokeStyle=col;c.lineWidth=wd;c.beginPath();p.forEach((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],L=hyp(b[0]-a[0],b[1]-a[1])||1;const x=q[0]-(b[1]-a[1])/L*off,z=q[1]+(b[0]-a[0])/L*off;i?c.lineTo(x,z):c.moveTo(x,z)});c.stroke()};
 c.globalCompositeOperation='lighter';
 for(const p of w.roads){const a=p.k==='a';if(!a){for(let k=0;k<4;k++)line(c,p,0,4.6-k*.9,'rgba(18,22,0,1)');for(const o of [-1.05,1.05]){line(c,p,o,1.0,'rgba(40,0,0,1)');line(c,p,o,.6,'rgba(46,0,60,1)');line(c,p,o,.3,'rgba(20,0,60,1)')}}else for(const o of [-3.4,3.4])for(let k=0;k<3;k++)line(c,p,o,2.2-k*.6,'rgba(34,0,'+(k?14:0)+',1)')}
 const KA=W*H/16640;for(let i=0;i<13*KA;i++){const p=[];let x=r()*W,z=r()*H,a=r()*6.3;for(let k=0;k<13;k++){p.push([x,z]);a+=(r()-.5)*.5;x+=Math.cos(a)*7;z+=Math.sin(a)*7}for(const o of [-1.1,1.1])line(c,p,o,.5,'rgba(22,0,62,1)')}
 if(snow||D)for(let i=0;i<80*KA;i++){let x=r()*W,z=r()*H,a=r()*6.3;for(let k=0;k<44;k++){a+=(r()-.5)*.24;x+=Math.cos(a)*.62;z+=Math.sin(a)*.62;c.fillStyle='rgba(62,0,85,1)';const s=k%2?.17:-.17;c.beginPath();c.ellipse(x-Math.sin(a)*s,z+Math.cos(a)*s,.2,.1,a,0,7);c.fill()}}
 const spot=(x,z,R,a,k=.35)=>{const g=c.createRadialGradient(x,z,R*k,x,z,R);g.addColorStop(0,'rgba('+a+',0,0,1)');g.addColorStop(1,'rgba(0,0,0,1)');c.fillStyle=g;c.fillRect(x-R,z-R,R*2,R*2)};
 for(const b of w.blds)spot(b.x+b.a/2,b.z+b.b/2,Math.max(b.a,b.b)*.95,snow?110:86);for(const h of w.hq)spot(h.x,h.z,w.cfg.size==='s'?14:26,140,.2);for(const p of w.points)spot(p.x,p.z,10,90);
 // where the lines have been for months nothing grows
 for(let i=0;i<w.segs.length;i++){const s=w.segs[i];if(r()<.7)spot((s[0]+s[2])/2+(r()-.5)*6,(s[1]+s[3])/2+(r()-.5)*6,7+r()*7,58)}for(let i=0;i<16*KA;i++)spot(W*(.3+r()*.4),r()*H,8+r()*13,44);
 lanes(c,w.roads,line);const sp=new T.CanvasTexture(cv);sp.anisotropy=8;sp.flipY=false;v.splat=sp;sp.onUpdate=()=>{sp.onUpdate=null;setTimeout(()=>{cv.width=cv.height=1},0)};
 // a wider, coarser sheet that also covers the country around: paved road, dirt road, dark contact
 const X=W+E*2,Z=H+E*2,k2=Math.min(3,2040/X),c2=document.createElement('canvas');c2.width=X*k2|0;c2.height=Z*k2|0;const d=c2.getContext('2d');d.fillStyle='#000';d.fillRect(0,0,c2.width,c2.height);d.scale(k2,k2);d.translate(E,E);d.lineCap=d.lineJoin='round';d.globalCompositeOperation='lighter';
 const ext=p=>{const a=p[0],b=p[1],e=p.at(-1),f=p.at(-2),n=(p,q)=>{const L=hyp(p[0]-q[0],p[1]-q[1])||1;return[p[0]+(p[0]-q[0])/L*130,p[1]+(p[1]-q[1])/L*130]};return[n(a,b),...p,n(e,f)]};for(const p of w.roads){const q=ext(p);if(p.k==='a'){line(d,q,0,6.0,'rgb(255,0,0)')}else line(d,q,0,3.6,'rgb(0,150,0)')}
 for(const b of w.blds){d.save();d.filter='blur('+(1.1*k2)+'px)';d.fillStyle='rgb(0,0,200)';d.fillRect(b.x-.7,b.z-.7,b.a+1.4,b.b+1.4);d.restore()}for(const t of w.trees)if(t.k<3){d.fillStyle='rgba(0,0,'+(t.k===1?95:60)+',1)';d.beginPath();d.arc(t.x,t.z,t.k===1?1.9:1.5,0,7);d.fill()}
 const s2=new T.CanvasTexture(c2);s2.flipY=false;s2.anisotropy=4;
 // field map: kind, direction of the rows, shade. Read without blending so borders stay sharp
 const fx=X>>1,fz=Z>>1,fd=new Uint8Array(fx*fz*4);for(const f of w.fields){const x0=Math.max(0,(f.x+E)>>1),x1=Math.min(fx,(f.x+f.a+E)>>1),z0=Math.max(0,(f.z+E)>>1),z1=Math.min(fz,(f.z+f.b+E)>>1);for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++){const i=(x+z*fx)*4;fd[i]=f.t*40+20;fd[i+1]=clamp((f.an+.2)/2.2*255,0,255);fd[i+2]=f.s*255;fd[i+3]=255}}
 // no crops inside a village
 {const q=(x0,z0,x1,z1,R)=>{for(let z=Math.max(0,(z0-R+E)>>1);z<Math.min(fz,(z1+R+E)/2);z++)for(let x=Math.max(0,(x0-R+E)>>1);x<Math.min(fx,(x1+R+E)/2);x++){const X=x*2-E,Z=z*2-E,d=hyp(X-clamp(X,x0,x1),Z-clamp(Z,z0,z1));if(d<R){const i=(x+z*fx)*4;fd[i]=20;fd[i+2]=120}}};for(const b of w.blds)q(b.x,b.z,b.x+b.a,b.z+b.b,9);for(const p of w.points)q(p.x,p.z,p.x,p.z,18);for(const p of w.round)q(p[1],p[2],p[1],p[2],9);for(const h of w.hq)q(h.x,h.z,h.x,h.z,w.cfg.size==='s'?14:26)}
 const ft=new T.DataTexture(fd,fx,fz);ft.magFilter=ft.minFilter=T.NearestFilter;ft.needsUpdate=true;
 // distance to the river
 const rd=new Uint8Array(fx*fz);rd.fill(255);if(w.river){const R=ext(w.river);v.rext=R;for(let i=1;i<R.length;i++){const [a,b]=R[i-1],[e,f]=R[i];for(let z=Math.max(0,(Math.min(b,f)-16+E)>>1);z<Math.min(fz,(Math.max(b,f)+18+E)/2);z++)for(let x=Math.max(0,(Math.min(a,e)-16+E)>>1);x<Math.min(fx,(Math.max(a,e)+18+E)/2);x++){const q=segD(x*2+1-E,z*2+1-E,a,b,e,f)*16;const j=x+z*fx;if(q<rd[j])rd[j]=q}}}
 // how far it is to the edge of the field, so that crops thin out into grass instead of stopping at a line
 const id=i=>fd[i*4]<60?0:fd[i*4]*65536+fd[i*4+1]*256+fd[i*4+2],bd=new Float32Array(fx*fz).fill(9);for(let z=0;z<fz;z++)for(let x=0;x<fx;x++){const i=x+z*fx,a=id(i);if(!a||(x&&id(i-1)!==a)||(x<fx-1&&id(i+1)!==a)||(z&&id(i-fx)!==a)||(z<fz-1&&id(i+fx)!==a))bd[i]=0}
 for(let z=0;z<fz;z++)for(let x=0;x<fx;x++){const i=x+z*fx;if(x)bd[i]=Math.min(bd[i],bd[i-1]+1);if(z){bd[i]=Math.min(bd[i],bd[i-fx]+1);if(x)bd[i]=Math.min(bd[i],bd[i-fx-1]+1.41);if(x<fx-1)bd[i]=Math.min(bd[i],bd[i-fx+1]+1.41)}}for(let z=fz-1;z>=0;z--)for(let x=fx-1;x>=0;x--){const i=x+z*fx;if(x<fx-1)bd[i]=Math.min(bd[i],bd[i+1]+1);if(z<fz-1){bd[i]=Math.min(bd[i],bd[i+fx]+1);if(x)bd[i]=Math.min(bd[i],bd[i+fx-1]+1.41);if(x<fx-1)bd[i]=Math.min(bd[i],bd[i+fx+1]+1.41)}}
 const rb=new Uint8Array(fx*fz*2);for(let i=0;i<fx*fz;i++){rb[i*2]=rd[i];rb[i*2+1]=Math.min(255,bd[i]*2*16)}const rt=new T.DataTexture(rb,fx,fz,T.RGFormat);rt.magFilter=rt.minFilter=T.LinearFilter;rt.unpackAlignment=1;rt.needsUpdate=true;if(v.q>0)meadowMask(v,fd,fx,E,rd);Object.assign(v.u,{rdf:{value:rt},ext:{value:new T.Vector4(E,E,X,Z)}});
 const C=CROP[bio]||CROP.winter,base=D?[A.sand,A.sandN]:snow?[A.snow,A.snowN]:[A.grass,A.grassN];
 const M=patch(new T.MeshStandardMaterial({map:base[0],normalMap:base[1],roughness:.96}),'land'+bio,s=>{Object.assign(s.uniforms,v.u,{splat:{value:sp},sp2:{value:s2},fld:{value:ft},mud:{value:D?A.mud:A.earth},mudN:{value:D?A.mudN:A.earthN},asp:{value:A.asphalt}});
  s.vertexShader=rep(rep(s.vertexShader,'#include <common>','#include <common>\nvarying vec2 vW;'),'#include <begin_vertex>','#include <begin_vertex>\nvW=position.xz;');
  let f=s.fragmentShader;f=rep(f,'#include <common>','#include <common>\nvarying vec2 vW;uniform sampler2D sdf,splat,mud,mudN,sp2,fld,rdf,asp;uniform vec2 wh;uniform vec4 ext;uniform float time;float mudK,rowK,wetK;vec2 rowD;float rowS;'+NOISE);
  f=rep(f,'#include <map_fragment>',`vec2 wu=vW/wh;bool inside=wu.x>0.&&wu.y>0.&&wu.x<1.&&wu.y<1.;vec2 eu=(vW+ext.xy)/ext.zw;float td=inside?texture2D(sdf,wu).r*4.:4.;float n1=vn(vW*1.7),n2=vn(vW*.23+9.),n4=vn(vW*4.);if(td<${HW.toFixed(2)}+(n4-.5)*.14)discard;
   float rv=texture2D(rdf,eu).r*15.94+(n1-.5)*1.1+(n2-.5)*.9;if(rv<5.3)discard;
   vec3 sp=inside?texture2D(splat,wu).rgb:vec3(0.);vec3 s2=texture2D(sp2,eu).rgb;
   // two sizes of the same surface, mixed by slow noise, so no pattern repeats
   vec2 uv2=mat2(.8,-.6,.6,.8)*vMapUv*.41+.37;float bl=smoothstep(.36,.64,vn(vW*.13+3.));vec3 base=mix(texture2D(map,vMapUv).rgb,texture2D(map,uv2).rgb,bl);vec3 md=mix(texture2D(mud,vMapUv*2.).rgb,texture2D(mud,uv2*1.7).rgb,bl);
   ${bio==='autumn'?'{float l=dot(base,vec3(.4,.45,.15));base=mix(base,l*vec3(1.35,1.06,.66),.72);}':D?'base=mix(vec3(dot(base,vec3(.35,.5,.15))),base,.80)*vec3(.93,.92,.95);':bio==='summer'?'base=pow(base,vec3(.86))*vec3(1.12,1.16,1.10);':''}
   // which field, which way its rows run
   vec2 jt=vec2(vn(vW*.9)-.5,vn(vW*.9+40.)-.5)*1.2;vec4 F=texture2D(fld,(vW+ext.xy+jt)/ext.zw);float ty=floor(F.r*255./40.);float an=F.g*2.2-.2,sh=F.b;vec2 dr=vec2(cos(an),sin(an));float fb=texture2D(rdf,eu).g*15.94+(n1-.5)*2.6+(n2-.5)*3.4+(n4-.5)*1.1;
   float q=dot(vW,vec2(-dr.y,dr.x)),fr=ty==1.?1.35:ty==3.?.645:ty==2.?2.22:1.25,ph=(q+(vn(vW*.35)-.5)*.10)*fr;float aa=1.-smoothstep(.20,.55,fwidth(ph));float row=.5-.5*cos(ph*6.2832);float wear=clamp(sp.r*1.7+s2.r+s2.g+s2.b*.8,0.,1.);float on=smoothstep(1.0,4.2,fb)*(1.-wear)*step(.5,ty);rowK=on*aa*(ty==1.?.75:.22);rowD=vec2(-dr.y,dr.x);rowS=sin(ph*6.2832);
   vec3 crop=ty==1.?${C[1]}:ty==2.?${C[2]}:ty==3.?${C[3]}:${C[4]};float br=.86+.28*sh;
   ${snow?`// snow lies in the furrows and leaves the ridges bare
   float bare=(ty==1.?.60:ty==2.?.34:ty==3.?.38:.30)*(.35+1.1*vn(vW*.09+sh*30.));float ridge=mix(.5,row,aa);float k=on*smoothstep(1.-bare,1.-bare*.30,ridge*.44+n1*.30+n4*.34);base=mix(base,crop*(.8+.5*n4),k*.80);`
    :D?`base=mix(base,crop*(.8+.4*n4),on*(.30+.16*row*aa)*.6);`
    :`{float tx=dot(base,vec3(.4,.45,.15))*3.4;float gap=mix(.55,row,aa);float big=vn(vW*.055+sh*20.);vec3 cc=crop*br*(.86+.28*big)*(.78+.44*n4);
     if(ty==1.)cc*=(.80+.30*gap)*(.55+.95*dot(md,vec3(1.6)));else{cc*=mix(1.,tx,.55);cc=mix(mix(cc,vec3(.20,.16,.11),.55),cc,smoothstep(.10,.55,gap+(n1-.5)*.7));}
     // the sprayer leaves two wheel lines every so often
     float tr=abs(fract(q/18.)-.5)*18.;cc*=1.-.24*step(1.,ty-.5)*(1.-smoothstep(.12,.42,abs(tr-.9)+n4*.12))*aa;base=mix(base,cc,on*.90);}`}
   float mk=max(sp.r*1.5,smoothstep(3.0,.95,td+(n1-.5)*1.7+(n2-.5)*1.2));mk=max(mk,s2.g*1.1);mk=max(mk,smoothstep(8.2,5.4,rv)*.9);
   float patchy=smoothstep(.58,.82,n2*.7+n1*.3);mk=max(mk,patchy*${D?'.16':snow?'.34':bio==='autumn'?'.62':'.40'}*(ty<.5?1.:.35));mk=${snow?'.94*':''}smoothstep(.25,.8,mk*.85+(vn(vW*7.)-.5)*.42+(dot(md,vec3(.33))-.18)*.35);
   vec3 col=mix(base,${D?'mix(base,vec3(.62,.47,.31),.62)':snow?'mix(base,vec3(.72,.73,.76),.6)':'mix(base,vec3(.42,.35,.26)*(.7+.6*n4),.7)'},clamp(sp.g*2.4,0.,1.)*${snow?'1.':'.8'});${D?'md=mix(md*vec3(1.9,1.5,1.12)+.05,base*.78,.45);':snow?'md*=2.0;':'md*=vec3(1.5,1.42,1.32);'}
   // puddles where wheels have gone deep
   wetK=${bio==='autumn'?'smoothstep(.60,.72,vn(vW*.55+17.)*.62+sp.b*.30+sp.r*.22)*mk*(1.-s2.r)':bio==='summer'?'smoothstep(.74,.84,vn(vW*.55+17.)*.62+sp.b*.30+sp.r*.18)*mk*(1.-s2.r)':'0.'};
   col=mix(col,md,mk);col*=1.-sp.b*${D?'.22':snow?'.42':'.34'}*(1.-s2.r);
   // paved road with worn edges, dirt dragged across, faded paint
   float ak=smoothstep(.36,.62,s2.r+(n1-.5)*.30+(n4-.5)*.22);if(ak>0.){vec3 as=mix(texture2D(asp,vW/5.).rgb,texture2D(asp,(mat2(.6,-.8,.8,.6)*vW)/9.3+.2).rgb,.42)*${D?'vec3(1.5,1.35,1.15)':'vec3(1.32,1.30,1.28)'};float dt=smoothstep(.40,.72,vn(vW*.45+5.)*.62+sp.r*.5+n4*.16);as=mix(as,${snow?'vec3(.70,.73,.79)*(.8+.3*n4)':'md*1.15'},dt*${snow?'.72':'.6'});float tyre=clamp(sp.b*1.4,0.,1.);
   as*=1.-.26*tyre;
   float paint=smoothstep(.19,.72,sp.g)*smoothstep(.08,.34,n4*.64+n1*.36)*(1.-dt*.81);
   as=mix(as,vec3(.69,.62,.46)*(.72+.48*n4),paint*${snow?'.33':'.73'});
   ${v.light==='storm'&&!snow&&!D?'wetK=max(wetK,ak*(.38+.45*smoothstep(.31,.61,n2*.6+tyre*.32+n1*.17)));':''}
   col=mix(col,as,ak);mk*=1.-ak;rowK*=1.-ak;}mudK=mk;
   col*=1.-s2.b*(inside?.42:.0);float lip=smoothstep(1.5,.95,td);col*=1.-lip*.38;col=mix(col,col*vec3(.55,.5,.44),smoothstep(6.6,5.3,rv)*.8);
   col=mix(col,${D?'vec3(.10,.08,.06)':'vec3(.043,.051,.057)'},wetK*.82);
   // Undulating patches of straw and green, with slow-moving cloud shadows.
   float macro=vn(vW*.039+2.)*.68+vn(vW*.15)*.32;
   col*=mix(vec3(.87,.93,.90),vec3(1.17,1.09,.96),smoothstep(.20,.83,macro));
   ${v.light!=='night'&&v.q>0?`vec2 flow=vW*.021+vec2(.016,.006)*time;
   float cloud=smoothstep(.32,.74,vn(flow)*.74+vn(flow*2.7+9.)*.26);
   col*=mix(vec3(1.07,1.05,1.),vec3(.72,.79,.89),cloud);`:''}
   if(!inside){float o=max(max(-vW.x,vW.x-wh.x),max(-vW.y,vW.y-wh.y));col*=1.-.30*smoothstep(0.,5.,o);}diffuseColor.rgb*=col;`);
  f=rep(f,'#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.07,wetK);');
  f=rep(f,'#include <normal_fragment_maps>','#include <normal_fragment_maps>\nvec3 mn=texture2D(mudN,vMapUv*2.).xyz*2.-1.;mn.xy*=1.0;normal=normalize(mix(normal,normalize(tbn*mn),mudK));normal=normalize(normal+(viewMatrix*vec4(rowD.x,0.,rowD.y,0.)).xyz*rowS*rowK*(1.-mudK)*'+(snow?'.38':'.30')+');normal=normalize(mix(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),wetK*.95));');
  f=rep(f,'#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=skyc*wetK*(.16+.11*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.));');f=rep(f,'uniform vec4 ext;','uniform vec4 ext;uniform vec3 skyc;');s.fragmentShader=f});
 M.normalScale.set(...(snow?[.8,.8]:D?[.75,.75]:[.55,.55]));const g=new T.PlaneGeometry(X,Z,Math.ceil(X/4),Math.ceil(Z/4));g.rotateX(-PI/2);g.translate(W/2,0,H/2);ridges(g,v.rext,D);const P=g.attributes.position,U=g.attributes.uv,sc=snow||D?14:7.5;for(let i=0;i<P.count;i++)U.setXY(i,P.getX(i)/sc,P.getZ(i)/sc);const m=new T.Mesh(g,M);m.receiveShadow=true;v.s.add(m);v.gm=m;if(w.river)water(v)}
/* a river below its banks: slope, water that moves, fords and bridges */
function water(v){const w=v.w,snow=w.cfg.biome==='winter',R=v.rext,A=v.A,p=[],n=[],u=[],I=[];const side=(s)=>{let l=0;const k0=p.length/3;for(let i=0;i<R.length;i++){const a=R[Math.max(0,i-1)],b=R[Math.min(R.length-1,i+1)],L=hyp(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/L*s,nz=(b[0]-a[0])/L*s;if(i)l+=hyp(R[i][0]-R[i-1][0],R[i][1]-R[i-1][1]);for(const [o,y] of [[6.6,.02],[5.5,-.18],[4.0,-.95],[.0,-1.5]]){p.push(R[i][0]+nx*o,y,R[i][1]+nz*o);n.push(-nx*.5,.85,-nz*.5);u.push(l/6,o/6)}if(i)for(let q=0;q<3;q++){const c=k0+(i-1)*4+q,e=c+4;I.push(...(s>0?[c,e,c+1,c+1,e,e+1]:[c,c+1,e,c+1,e+1,e]))}}};side(1);side(-1);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(I);const bank=new T.Mesh(g,new T.MeshStandardMaterial({map:A.earth,normalMap:A.earthN,roughness:1,color:snow?0xd8d0c8:0xbfae98,side:T.DoubleSide}));bank.receiveShadow=true;v.s.add(bank);
 const wg=new T.PlaneGeometry(W+E*2,H+E*2);wg.rotateX(-PI/2);wg.translate(W/2,-.4,H/2);
 const wm=patch(new T.MeshStandardMaterial({color:0xffffff,roughness:snow?.35:.2,metalness:0,transparent:true}),'water'+snow,s=>{Object.assign(s.uniforms,v.u);s.vertexShader=rep(rep(s.vertexShader,'#include <common>','#include <common>\nvarying vec2 vW;'),'#include <begin_vertex>','#include <begin_vertex>\nvW=position.xz;');let f=s.fragmentShader;
  f=rep(f,'#include <common>','#include <common>\nvarying vec2 vW;uniform sampler2D rdf;uniform vec4 ext;uniform float time;uniform vec3 skyc;uniform vec3 sunDir;uniform float zk;float ice;'+NOISE+'float wv(vec2 p){return vn(p*1.1+vec2(time*.55,time*.10))*.5+vn(p*2.7-vec2(time*.30,-time*.42))*.3+vn(p*6.3+vec2(time*.9,time*.2))*.2;}');
  f=rep(f,'#include <map_fragment>',`float rv=texture2D(rdf,(vW+ext.xy)/ext.zw).r*15.94;if(rv>6.4)discard;float dp=smoothstep(5.2,1.5,rv);ice=0.;vec3 V0=normalize(vViewPosition);${snow?`float cr=vn(vW*.55)*.6+vn(vW*1.9)*.4;cr=cr*.8+vn(vW*6.)*.2;ice=smoothstep(.24,.36,cr+smoothstep(.6,4.2,rv)*.42);float sw=smoothstep(.22,.62,vn(vW*.8+7.)*.55+vn(vW*3.)*.28+vn(vW*11.)*.17);vec3 ic=mix(vec3(.36,.45,.50),vec3(.80,.85,.92),sw);ic*=1.-.35*(1.-smoothstep(.0,.05,abs(vn(vW*1.3+20.)-.5)));diffuseColor.rgb=mix(vec3(.035,.048,.050),ic,ice);diffuseColor.a=1.;`:`vec3 deep=${w.cfg.biome==='autumn'?'vec3(.040,.064,.059)':'vec3(.015,.062,.074)'};diffuseColor.rgb=mix(vec3(.126,.155,.11),deep,dp);diffuseColor.a=mix(.62,.94,dp);float fo=smoothstep(.55,.9,vn(vW*3.4+vec2(time*.4,0.)))*smoothstep(3.9,5.0,rv);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.55,.50),fo*.68);
    float rip=vn(vW*vec2(1.6,6.)+vec2(time*.65,time*.13));
    float foam=1.-smoothstep(.03,.27,abs(rv-4.52+.46*(rip-.5)+.11*sin(time*2.3+vW.x)));
    diffuseColor.rgb+=vec3(.42,.48,.44)*foam*rip;`}`);
  f=rep(f,'#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{float e=.09,a=wv(vW),b=wv(vW+vec2(e,0.)),c=wv(vW+vec2(0.,e));vec3 k=normalize(vec3((a-b)*2.0*zk,1.,(a-c)*2.0*zk));k=mix(k,vec3(0.,1.,0.),ice*.9);normal=normalize((viewMatrix*vec4(k,0.)).xyz);}');
  f=rep(f,'#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.2);vec3 ref=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);float sparkle=pow(max(dot(ref,sunDir),0.),86.);float shore=smoothstep(2.4,5.2,rv);vec3 reflection=skyc*mix(vec3(.76,.93,1.),vec3(.21,.32,.24),shore)*(.105+.68*fr);totalEmissiveRadiance+=(reflection+vec3(1.,.86,.61)*sparkle*1.5*length(skyc))*(1.-ice);diffuseColor.a=max(diffuseColor.a,fr);}');s.fragmentShader=f});
 const wa=new T.Mesh(wg,wm);wa.receiveShadow=true;wa.renderOrder=0;v.s.add(wa);
 // fords: a gravel bar just under the surface with stones on it
 const r=rng(w.cfg.seed+15),st=new T.DodecahedronGeometry(1,0),sm=v.mPlain(snow?0x9a9d9f:0x77706a),pool=new Pool(st,sm,400,{cast:true,cull:2});for(const f of w.fords||[]){const c=Math.cos(f.a),e=Math.sin(f.a);const bar=new T.Mesh(new T.BoxGeometry(f.l*2,.5,f.w*2-1.4),new T.MeshStandardMaterial({map:A.earth,roughness:1,color:0xd9c9ae}));bar.position.set(f.x,-.92,f.z);bar.rotation.y=-f.a;bar.receiveShadow=true;v.s.add(bar);for(let i=0;i<46;i++){const a=(r()-.5)*f.l*2,b=(r()<.5?-1:1)*(f.w-.6-r()*r()*2),s=.16+r()*r()*.5;pool.add(f.x+a*c-b*e,-.50+r()*.12,f.z+a*e+b*c,r()*6,s*1.3,s*.8,s)}}v.s.add(pool.m);
 for(const b of w.bridges){const m=new Mesh3(),L=b.l,Q=b.w,road=b.k==='a',G=new T.Group();if(road){m.box(L*2+1.2,.42,Q*2+.5,{p:[0,-.21,0]});for(const s of [-1,1]){m.box(L*2+1.2,.24,.62,{p:[0,.10,s*(Q-.1)]});for(let i=-5;i<=5;i++)m.box(.14,.82,.14,{p:[i*L/5.2,.6,s*(Q+.02)]});m.box(L*2,.09,.11,{p:[0,.98,s*(Q+.02)]}).box(L*2,.07,.08,{p:[0,.62,s*(Q+.02)]})}for(const x of [-L*.42,L*.42]){m.box(.8,1.5,Q*2-.6,{p:[x,-1.0,0]});m.box(1.2,.3,Q*2+.2,{p:[x,-.5,0]})}}else{for(let i=0;i<L*6.6;i++)m.box(.27,.1,Q*2-.3+(i%3)*.16,{p:[-L+.15+i*.303,-.05,(i%2)*.05],r:[0,(i%5-2)*.008,0]});for(const s of [-2.2,0,2.2])m.box(L*2,.26,.24,{p:[0,-.24,s]});for(const s of [-1,1]){for(let i=-3;i<=3;i++)m.box(.13,1.0,.13,{p:[i*L/3.2,.45,s*(Q-.25)]});m.box(L*2,.1,.08,{p:[0,.88,s*(Q-.25)]})}for(const x of [-L*.5,0,L*.5])for(const s of [-1.8,1.8])m.cyl(.15,.18,1.6,7,{p:[x,-.95,s]})}
  const e=new T.Mesh(m.make(),road?new T.MeshStandardMaterial({color:0x8f8c86,roughness:.95}):v.mPlain(0x5f4c38));e.castShadow=e.receiveShadow=true;G.add(e);if(road){const t=A.asphalt.clone();t.repeat.set(L/2.4,Q/2.4);t.needsUpdate=true;const k=new T.Mesh(new T.PlaneGeometry(L*2+1.2,Q*2-.9).rotateX(-PI/2),new T.MeshStandardMaterial({map:t,roughness:.95,color:0xffffff}));k.position.y=.012;k.receiveShadow=true;G.add(k)}G.position.set(b.x,.03,b.z);G.rotation.y=-b.a;// Continue the worn lane across the raised bridge deck.
  if(road){
   const paint=new Mesh3(),y=.054;
   for(const sign of [-1,1])paint.box(L*2+.9,.006,.099,{p:[0,y,sign*(Q-.58)]});
   for(let x=-L+1.55;x<L-1.25;x+=7.4)paint.box(2.8,.006,.15,{p:[x,y,0]});
   const strip=new T.Mesh(paint.make(),new T.MeshStandardMaterial({color:0xb8b09b,roughness:.87,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
   strip.receiveShadow=true;G.add(strip);
  }
  v.s.add(G)}}
/* craters: a bowl you can see into, thrown earth around it */
export function craterMat(v){return patch(new T.MeshStandardMaterial({map:v.A.crater,normalMap:v.A.craterN,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-8,color:v.w.desert?0xffe0b4:0xffffff}),'crat'+v.w.desert,s=>{Object.assign(s.uniforms,v.u);s.vertexShader=rep(rep(s.vertexShader,'#include <common>','#include <common>\nattribute float ci;varying vec2 vW;varying float vCi;'),'#include <begin_vertex>','#include <begin_vertex>\nvCi=ci;vW=(instanceMatrix*vec4(position,1.)).xz;');
  let f=s.fragmentShader;f=rep(f,'#include <common>','#include <common>\nvarying vec2 vW;varying float vCi;uniform sampler2D sdf;uniform vec2 wh;vec2 cuv;'+FRAME);
  f=rep(f,'#include <map_fragment>',`if(texture2D(sdf,vW/wh).r*4.<${HW})discard;float cc=floor(vCi+.5);vec2 o0=vec2(mod(cc,2.),1.-floor(cc/2.+.01));vec2 q=vMapUv;{mat3 tb=tfr(-vViewPosition,normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),vMapUv);vec3 vd=normalize(vViewPosition)*tb;vec2 px=vd.xy/max(abs(vd.z),.4)*.34;for(int i=0;i<5;i++){float h=texture2D(normalMap,(o0+clamp(q,.004,.996))/2.).a;q=mix(q,vMapUv-px*(.62-h),.7);}}cuv=(o0+clamp(q,.004,.996))/2.;diffuseColor*=texture2D(map,cuv);diffuseColor.rgb*=${v.w.desert?'vec3(2.0,1.65,1.25)':'vec3(1.35,1.32,1.28)'};`);
  f=rep(f,'#include <normal_fragment_maps>','vec3 mn=texture2D(normalMap,cuv).xyz*2.-1.;mn.xy*=1.25;normal=normalize(tbn*mn);');s.fragmentShader=f})}
