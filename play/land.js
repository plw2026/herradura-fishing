import {shallows,riverLight,waveHeight} from './war-scenery.js?v=p81';
// The ground: a patchwork of fields, roads, a river you can wade in places, and craters with real depth.
import {T,patch,rep,NOISE,FRAME,Pool,WV} from './kit.js?v=p81';
import {Mesh3} from './models.js?v=p81';
import {DIGV,DIGVB,DIGF,digCut,digCol} from './dig.js?v=p81';
import {W,H,clamp,hyp,rng,ix,segD} from './world.js?v=p81';
const PI=Math.PI,HW=.95;export const E=110;
/* ripe, cut, sown, bare: what grows on each kind of field in each season */
const CROP={summer:['vec3(.92,1.02,.80)','vec3(.24,.185,.135)','vec3(.56,.42,.19)','vec3(.36,.43,.13)','vec3(.26,.40,.12)'],autumn:['vec3(1.12,.94,.70)','vec3(.225,.175,.135)','vec3(.56,.44,.25)','vec3(.25,.19,.12)','vec3(.27,.33,.13)'],winter:['vec3(1.)','vec3(.20,.165,.135)','vec3(.55,.47,.34)','vec3(.30,.24,.18)','vec3(.36,.42,.28)'],desert:['vec3(1.)','vec3(.62,.46,.29)','vec3(.72,.60,.36)','vec3(.6,.5,.3)','vec3(.52,.50,.26)']};
export function ground(v){const A=v.A,w=v.w,bio=w.cfg.biome,D=w.desert,snow=bio==='winter',r=rng(w.cfg.seed+77);const K=Math.min(8,Math.floor(2040/W)),cv=document.createElement('canvas');cv.width=W*K;cv.height=H*K;const c=cv.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,cv.width,cv.height);c.scale(K,K);c.lineCap=c.lineJoin='round';
 const line=(c,p,off,wd,col)=>{c.strokeStyle=col;c.lineWidth=wd;c.beginPath();p.forEach((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],L=hyp(b[0]-a[0],b[1]-a[1])||1;const x=q[0]-(b[1]-a[1])/L*off,z=q[1]+(b[0]-a[0])/L*off;i?c.lineTo(x,z):c.moveTo(x,z)});c.stroke()};
 c.globalCompositeOperation='lighter';
 for(const p of w.roads){const a=p.k==='a';if(!a){for(let k=0;k<4;k++)line(c,p,0,4.6-k*.9,'rgba(18,22,0,1)');for(const o of [-1.05,1.05]){line(c,p,o,1.0,'rgba(40,0,0,1)');line(c,p,o,.6,'rgba(46,0,60,1)');line(c,p,o,.3,'rgba(20,0,60,1)')}}else for(const o of [-3.4,3.4])for(let k=0;k<3;k++)line(c,p,o,2.2-k*.6,'rgba(34,0,'+(k?14:0)+',1)')}
 const KA=W*H/16640;for(let i=0;i<13*KA;i++){const p=[];let x=r()*W,z=r()*H,a=r()*6.3;for(let k=0;k<13;k++){p.push([x,z]);a+=(r()-.5)*.5;x+=Math.cos(a)*7;z+=Math.sin(a)*7}for(const o of [-1.1,1.1])line(c,p,o,.5,'rgba(22,0,62,1)')}
 if(snow||D)for(let i=0;i<80*KA;i++){let x=r()*W,z=r()*H,a=r()*6.3;for(let k=0;k<44;k++){a+=(r()-.5)*.24;x+=Math.cos(a)*.62;z+=Math.sin(a)*.62;c.fillStyle='rgba(62,0,85,1)';const s=k%2?.17:-.17;c.beginPath();c.ellipse(x-Math.sin(a)*s,z+Math.cos(a)*s,.2,.1,a,0,7);c.fill()}}
 const spot=(x,z,R,a,k=.35)=>{const g=c.createRadialGradient(x,z,R*k,x,z,R);g.addColorStop(0,'rgba('+a+',0,0,1)');g.addColorStop(1,'rgba(0,0,0,1)');c.fillStyle=g;c.fillRect(x-R,z-R,R*2,R*2)};
 for(const b of w.blds)spot(b.x+b.a/2,b.z+b.b/2,Math.max(b.a,b.b)*.95,snow?110:86);for(const h of w.hq)spot(h.x,h.z,w.cfg.size==='s'?14:26,140,.2);for(const p of w.points)spot(p.x,p.z,10,90);
 // where the lines have been for months nothing grows
 for(let i=0;i<w.segs.length;i++){const s=w.segs[i];if(r()<.7)spot((s[0]+s[2])/2+(r()-.5)*6,(s[1]+s[3])/2+(r()-.5)*6,7+r()*7,58)}for(let i=0;i<16*KA;i++)spot(W*(.3+r()*.4),r()*H,8+r()*13,44);
 const sp=new T.CanvasTexture(cv);sp.anisotropy=8;sp.flipY=false;v.splat=sp;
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
 const rt=new T.DataTexture(rd,fx,fz,T.RedFormat);rt.magFilter=rt.minFilter=T.LinearFilter;rt.unpackAlignment=1;rt.needsUpdate=true;Object.assign(v.u,{rdf:{value:rt},ext:{value:new T.Vector4(E,E,X,Z)}});
 v.gu={splat:{value:sp},sp2:{value:s2},fld:{value:ft}};
 const C=CROP[bio]||CROP.winter,base=D?[A.sand,A.sandN]:snow?[A.snow,A.snowN]:[A.grass,A.grassN];
 const NV=WV&&!v.hood,ST=NV&&v.light==='storm'&&!snow,TDN=NV?treeMap(w,X,Z):null;
 const M=patch(new T.MeshStandardMaterial({map:base[0],normalMap:base[1],roughness:.96}),'land'+bio+(NV?'w'+ST+(v.q>0):''),s=>{Object.assign(s.uniforms,v.u,{splat:{value:sp},sp2:{value:s2},fld:{value:ft},mud:{value:D?A.mud:A.earth},mudN:{value:D?A.mudN:A.earthN},asp:{value:A.asphalt}});if(TDN)s.uniforms.tdn={value:TDN};
  s.vertexShader=rep(rep(s.vertexShader,'#include <common>','#include <common>\nvarying vec2 vW;'+(NV?DIGV:'')),'#include <begin_vertex>','#include <begin_vertex>\nvW=position.xz;'+(NV?DIGVB:''));
  let f=s.fragmentShader;f=rep(f,'#include <common>','#include <common>\n'+(NV?DIGF:'')+'float detL=4.,detA=.8,detB=.8;varying vec2 vW;uniform sampler2D sdf,splat,mud,mudN,sp2,fld,rdf,asp;uniform vec2 wh;uniform vec4 ext;float mudK,rowK,wetK;vec2 rowD;float rowS;'+NOISE+(NV?NVG:''));
  f=rep(f,'#include <map_fragment>',`vec2 wu=vW/wh;bool inside=wu.x>0.&&wu.y>0.&&wu.x<1.&&wu.y<1.;vec2 eu=(vW+ext.xy)/ext.zw;float td=inside?texture2D(sdf,wu).r*4.:4.;float n1=vn(vW*1.7),n2=vn(vW*.23+9.),n4=vn(vW*4.);if(td<${HW.toFixed(2)}+(n4-.5)*.14)discard;${NV?digCut:''}
   float rv=texture2D(rdf,eu).r*15.94+(n1-.5)*1.1+(n2-.5)*.9;if(rv<5.3)discard;
   vec3 sp=inside?texture2D(splat,wu).rgb:vec3(0.);vec3 s2=texture2D(sp2,eu).rgb;
   // two sizes of the same surface, mixed by slow noise, so no pattern repeats
   vec2 uv2=mat2(.8,-.6,.6,.8)*vMapUv*.41+.37;float bl=smoothstep(.36,.64,vn(vW*.13+3.));vec3 base=mix(texture2D(map,vMapUv).rgb,texture2D(map,uv2).rgb,bl);vec3 md=mix(texture2D(mud,vMapUv*2.).rgb,texture2D(mud,uv2*1.7).rgb,bl);
   ${bio==='autumn'?'{float l=dot(base,vec3(.4,.45,.15));base=mix(base,l*vec3(1.35,1.06,.66),.72);}':bio==='summer'?'base=pow(base,vec3(.86))*vec3(1.12,1.16,1.10);':''}
   // which field, which way its rows run
   vec2 jt=vec2(vn(vW*.9)-.5,vn(vW*.9+40.)-.5)*1.6;vec4 F=texture2D(fld,(vW+ext.xy+jt)/ext.zw);float ty=floor(F.r*255./40.);float an=F.g*2.2-.2,sh=F.b;vec2 dr=vec2(cos(an),sin(an));float edge=0.;{vec2 w0=vW+ext.xy+jt;float e=0.;for(int k=0;k<4;k++){vec2 o=k==0?vec2(1.5,0.):k==1?vec2(0.,1.5):k==2?vec2(-1.5,0.):vec2(0.,-1.5);vec4 a=texture2D(fld,(w0+o)/ext.zw);e+=step(.004,abs(a.b-F.b)+abs(a.r-F.r));}edge=e<.5?0.:smoothstep(.10,.62,e*.22+(vn(vW*2.6)-.5)*.75);}
   float q=dot(vW,vec2(-dr.y,dr.x)),fr=ty==1.?1.30:ty==3.?1.18:1.7,ph=(q+(vn(vW*.35)-.5)*.35)*fr;float aa=1.-smoothstep(.22,.62,fwidth(ph));float row=.5+.5*cos(ph*6.2832);float wear=clamp(sp.r*1.7+s2.r+s2.g+s2.b*.8,0.,1.);float on=(1.-edge)*(1.-wear)*step(.5,ty);rowK=on*aa*(.55+.6*vn(vW*.5+9.))*(ty==1.?.62:ty==2.?.4:.65);rowD=vec2(-dr.y,dr.x);rowS=sin(ph*6.2832);
   vec3 crop=ty==1.?${C[1]}:ty==2.?${C[2]}:ty==3.?${C[3]}:${C[4]};float br=.80+.4*sh;
   ${snow?`// snow lies in the furrows and leaves the ridges bare
   float bare=(ty==1.?.72:ty==2.?.40:ty==3.?.46:.34)*(.55+.9*vn(vW*.09+sh*30.));float ridge=mix(.5,row,aa);float k=on*smoothstep(1.-bare,1.-bare*.35,ridge*.62+n1*.22+n4*.30);base=mix(base,crop*(.7+.5*n4),k*.92);`
    :D?`base=mix(base,crop*(.75+.5*n4),on*(.35+.3*row*aa)*.7);`
    :`{float tx=dot(base,vec3(.4,.45,.15))*3.1;vec3 cc=crop*br*mix(tx,1.,.42)*(.84+.32*n4);float gap=mix(.5,row,aa);if(ty==1.)cc=crop*br*(.80+.30*clamp(gap+(n1-.5)*.7,0.,1.))*(.7+.75*dot(md,vec3(1.6)));else if(ty==2.)cc*=.86+.22*gap;else cc=mix(mix(vec3(.19,.16,.11),cc,.30)*(.8+.5*n4),cc,smoothstep(.10,.66,gap+(n1-.5)*.75+(n4-.5)*.45));
     // the sprayer leaves two wheel lines every so often
     float tr=abs(fract(q/16.)-.5)*16.;cc*=1.-.34*step(1.,ty-.5)*(1.-smoothstep(.16,.34,abs(tr-.9)))*aa;base=mix(base,cc,on);}`}
   base*=1.-edge*(1.-wear)*${snow?'.10':'.24'};
   float mk=max(sp.r*1.5,smoothstep(3.0,.95,td+(n1-.5)*1.7+(n2-.5)*1.2));mk=max(mk,s2.g*1.1);mk=max(mk,smoothstep(8.2,5.4,rv)*.9);
   float patchy=smoothstep(.58,.82,n2*.7+n1*.3);mk=max(mk,patchy*${D?'.16':snow?'.34':bio==='autumn'?'.62':'.40'}*(ty<.5?1.:.35));mk=${snow?'.94*':''}smoothstep(.25,.8,mk*.85+(vn(vW*7.)-.5)*.42+(dot(md,vec3(.33))-.18)*.35);
   vec3 col=mix(base,${D?'mix(base,vec3(.62,.47,.31),.62)':snow?'mix(base,vec3(.72,.73,.76),.6)':'mix(base,vec3(.42,.35,.26)*(.7+.6*n4),.7)'},clamp(sp.g*2.4,0.,1.)*${snow?'1.':'.8'});${D?'md=mix(md*vec3(2.05,1.45,.92)+.04,base*.80,.62);':snow?'md*=2.0;':'md*=vec3(1.5,1.42,1.32);'}
   // puddles where wheels have gone deep
   wetK=${bio==='autumn'?'smoothstep(.60,.72,vn(vW*.55+17.)*.62+sp.b*.30+sp.r*.22)*mk*(1.-s2.r)':bio==='summer'?'smoothstep(.74,.84,vn(vW*.55+17.)*.62+sp.b*.30+sp.r*.18)*mk*(1.-s2.r)':'0.'};
   col=mix(col,md,mk);col*=1.-sp.b*${D?'.22':snow?'.42':'.34'}*(1.-s2.r);
   // paved road with worn edges, dirt dragged across, faded paint
   float ak=smoothstep(.36,.62,s2.r+(n1-.5)*.30+(n4-.5)*.22);if(ak>0.){vec3 as=mix(texture2D(asp,vW/5.).rgb,texture2D(asp,(mat2(.6,-.8,.8,.6)*vW)/9.3+.2).rgb,.42)*${D?'vec3(1.5,1.35,1.15)':'vec3(1.32,1.30,1.28)'};float dt=smoothstep(.40,.72,vn(vW*.45+5.)*.62+sp.r*.5+n4*.16);as=mix(as,${snow?'vec3(.70,.73,.79)*(.8+.3*n4)':'md*1.15'},dt*${snow?'.72':'.6'});col=mix(col,as,ak);mk*=1.-ak;rowK*=1.-ak;}mudK=mk;detL=ak>.5?5.:4.;detA=ak>.5?.62:mix(.35,.9,mk)*(1.-wetK);detB=ak>.5?.45:mix(.35,.85,mk)*(1.-wetK);
   ${NV?nvGround(D,snow,ST,v.q>0,bio==='autumn'):''}${NV?digCol(D,snow,ST):''}
   col*=1.-s2.b*(inside?.42:.0);float lip=smoothstep(1.5,.95,td);col*=1.-lip*.38;col=mix(col,col*vec3(.55,.5,.44),smoothstep(6.6,5.3,rv)*.8);
   col=mix(col,${D?'vec3(.10,.08,.06)':'vec3(.055,.06,.062)'},wetK*.82);
   col*=.90+.20*vn(vW*.031+2.)*.6+.10*vn(vW*.11);if(!inside){float o=max(max(-vW.x,vW.x-wh.x),max(-vW.y,vW.y-wh.y));col*=1.-.30*smoothstep(0.,5.,o);}diffuseColor.rgb*=col;`);
  f=rep(f,'#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor'+(NV?'*nvR':'')+',.07,wetK);');
  f=rep(f,'#include <normal_fragment_maps>','#include <normal_fragment_maps>\nvec3 mn=texture2D(mudN,vMapUv*2.).xyz*2.-1.;mn.xy*=1.0;normal=normalize(mix(normal,normalize(tbn*mn),mudK));normal=normalize(normal+(viewMatrix*vec4(rowD.x,0.,rowD.y,0.)).xyz*rowS*rowK*(1.-mudK)*'+(snow?'.38':'.30')+');normal=normalize(mix(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),wetK*.95));'+(NV?'normal=normalize(normal+(viewMatrix*vec4(nvT.x,0.,nvT.y,0.)).xyz*(1.-wetK));':''));
  f=rep(f,'#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=skyc*wetK*.34;');f=rep(f,'uniform vec4 ext;','uniform vec4 ext;uniform vec3 skyc;');s.fragmentShader=f});
 M.defines={...M.defines,DET:'detL',DETA:'detA',DETB:'detB',DETS:'.55',GROUND:''};M.normalScale.set(...(snow?[.8,.8]:D?[.75,.75]:[.55,.55]));const g=new T.PlaneGeometry(X,Z,1,1);g.rotateX(-PI/2);g.translate(W/2,0,H/2);const P=g.attributes.position,U=g.attributes.uv,sc=snow||D?14:7.5;for(let i=0;i<P.count;i++)U.setXY(i,P.getX(i)/sc,P.getZ(i)/sc);const m=new T.Mesh(g,M);m.receiveShadow=true;v.s.add(m);v.gm=m;if(w.river)water(v)}
/* ---- ?warVisuals=1, WAR only: a river the colour of a real one, the sky in it greyed and greened a little ---- */
const RMUTE='{float l=dot(totalEmissiveRadiance,vec3(.33));totalEmissiveRadiance=mix(vec3(l),totalEmissiveRadiance,.25)*vec3(.80,.86,.80);float dl=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.062,.042)*(dl/.07),.6);}';
/* ---- ?warVisuals=1, WAR only: roads and ground ---- */
// how much forest stands over each metre: soft circles around every tree, over the land and the country around it
function treeMap(w,X,Z){const k=Math.min(1,1024/X),c=document.createElement('canvas');c.width=X*k|0;c.height=Z*k|0;const d=c.getContext('2d');d.fillStyle='#000';d.fillRect(0,0,c.width,c.height);d.scale(k,k);d.translate(E,E);d.globalCompositeOperation='lighter';
 for(const t of w.trees){if(!Number.isFinite(t.x+t.z))continue;const R=t.k===1?4.5:5.5,g=d.createRadialGradient(t.x,t.z,0,t.x,t.z,R);g.addColorStop(0,'rgba(80,0,0,1)');g.addColorStop(1,'rgba(0,0,0,1)');d.fillStyle=g;d.fillRect(t.x-R,t.z-R,R*2,R*2)}
 const t=new T.CanvasTexture(c);t.flipY=false;return t}
// hash from the noise picture, and the distance to the nearest crack between cells
const NVG=`uniform sampler2D tdn;vec2 nvT=vec2(0.);float nvR=1.,nvW=0.;vec2 hh2(vec2 i){return vec2(texture2D(nz,(i+.5)/256.).r,texture2D(nz,(i+vec2(97.5,41.5))/256.).r);}
float crk(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 o=g+hh2(i+g)*.8+.1-f;float d=dot(o,o);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}`;
function nvGround(D,snow,ST,hi,AU){const SK=snow?'.35':'1.',G=D?'vec3(.40,.32,.22)':snow?'vec3(.34,.34,.35)':'vec3(.20,.19,.17)';return `{float far=smoothstep(25.,130.,length(vViewPosition));
   // gravel: the loose stuff at road edges and in holes
   vec3 gv=mix(${G},${G}*1.35,step(.55,vn(vW*13.)))*(.8+.35*vn(vW*29.));
   // soft edge: asphalt crumbles into a gravel shoulder, and the edge has bites taken out of it
   float a0=s2.r+(n1-.5)*.30+(n4-.5)*.22;float shd=smoothstep(.14,.34,a0)*(1.-ak);col=mix(col,gv,shd*.62*${SK});
   float bite=smoothstep(.56,.72,vn(vW*1.4+11.))*ak*smoothstep(.95,.55,ak);col=mix(col,gv*.85,bite*.85);
   if(ak>.03){
    // long cracks, and the fine web of cracks where the wheels go
    float c1=crk(vW*.42+vec2(vn(vW*.8),vn(vW*.8+7.))*.7);float wd=fwidth(vW.x)*.42*1.3+.02;float cr=(1.-smoothstep(0.,wd,c1))*smoothstep(.36,.58,vn(vW*.15+23.));
    ${hi?'float c2=crk(vW*1.9);cr=max(cr,(1.-smoothstep(0.,wd*3.6,c2))*smoothstep(.60,.78,vn(vW*.32+41.))*.75);':''}
    cr*=ak*(1.-bite)*(1.-far*.7);col*=1.-cr*.6;nvR*=1.+cr*.1;
    // patched repairs, darker and smoother
    vec2 pq=vW/vec2(3.4,2.3),pf=fract(pq);vec2 ph=hh2(floor(pq)+300.);float pt=step(.84,ph.x)*step(.1,pf.x)*step(pf.x,.9)*step(.14,pf.y)*step(pf.y,.86)*ak;col=mix(col,col*vec3(.60,.61,.64),pt*.9);
    // potholes with gravel in the bottom
    vec2 pi=floor(vW/4.5);vec2 po=hh2(pi+600.);if(po.x>.88){vec2 cc=(pi+.25+hh2(pi+700.)*.5)*4.5;vec2 dd=vW-cc;float rr=.3+po.y*.45;float d=length(dd)/rr+(n4-.5)*.4;float hole=smoothstep(1.,.78,d)*ak;col=mix(col,gv*.5,hole);col*=1.-.35*smoothstep(1.25,1.,d)*(1.-hole)*ak;nvT+=normalize(dd+1e-4)*smoothstep(1.15,.85,d)*smoothstep(.6,.9,d)*.7*ak;nvW=max(nvW,hole);}
   }else if(!${snow?'true':'false'}||mk>.5){
    // stones lying on the earth, each with a dark line where it sits
    vec2 sp1=vW*1.5;vec2 sh=hh2(floor(sp1)+900.);if(sh.x>mix(.975,.84,mk)){vec2 sf=fract(sp1)-.5-(hh2(floor(sp1)+950.)-.5)*.36;float r=.09+sh.y*.13;vec2 rr=sf/r;float d=length(rr*vec2(1.,1.35))+(vn(vW*9.)-.5)*.25;float sk=smoothstep(1.,.82,d)*(1.-far)*(1.-ak);
     col*=1.-.42*smoothstep(1.45,1.,d)*(1.-sk)*(1.-far);col=mix(col,mix(${G}*.75,${G}*1.2,sh.y)*(.7+.35*vn(vW*21.))*mix(.6,1.,mk)*clamp(.95-dot(rr,vec2(.45,.45))*.4,.6,1.2),sk);nvT+=rr*.85*sk;}
   }
   // tracks: tread bars across the ruts, mud pushed up at their sides, water at the bottom
   if(inside&&sp.b>.03){vec2 e=vec2(.3)/wh;float bx=texture2D(splat,wu+vec2(e.x,0.)).b-texture2D(splat,wu-vec2(e.x,0.)).b,bz=texture2D(splat,wu+vec2(0.,e.y)).b-texture2D(splat,wu-vec2(0.,e.y)).b;vec2 gr=vec2(bx,bz)*6.;float gl=length(gr);vec2 al=gl>.02?vec2(-gr.y,gr.x)/gl:vec2(1.,0.);
    float bd=smoothstep(.04,.2,sp.b)*(1.-ak);float tread=smoothstep(.15,.85,.5+.5*cos(dot(vW,al)*19.))*bd*(1.-far);col*=1.-.26*tread*(.35+.65*mk);col=mix(col,md*1.3,smoothstep(.25,.9,gl)*.42*(1.-ak)*(1.-far*.5));col*=1.-.2*bd;nvT+=-gr*.18*(1.-ak)+al*tread*.0;nvW=max(nvW,smoothstep(.12,.3,sp.b)*(1.-ak));}
   // the forest floor: dark humus, dry leaves and moss under the trees, darker where the crowns close
   {float fo=smoothstep(.12,.62,texture2D(tdn,eu).r+(n2-.5)*.18)*(1.-ak)*${snow?'.35':'1.'};if(fo>0.){float lv=vn(mat2(.8,-.6,.6,.8)*vW*5.1+3.)*.6+vn(mat2(.28,.96,-.96,.28)*vW*12.7+11.)*.4,lm=vn(mat2(.8,-.6,.6,.8)*vW*1.1+17.);vec3 lit=mix(${D?'vec3(.32,.24,.15)':'vec3(.075,.055,.038)'},${D?'vec3(.45,.34,.21)':AU?'vec3(.36,.19,.07)':'vec3(.24,.16,.08)'},smoothstep(.3,.78,lv));lit=mix(lit,${D?'lit':'vec3(.085,.12,.045)'},smoothstep(.62,.8,lm)*.8);col=mix(col,lit*(.85+.3*n4),fo*.88);col*=1.-.22*fo*smoothstep(.3,.9,texture2D(tdn,eu).r);rowK*=1.-fo;mudK*=1.-fo*.6;nvT+=vec2(lv-.5,vn(vW*6.3+9.)-.5)*.35*fo;}}
   // wet banks near the water
   {float sw=smoothstep(8.2,5.5,rv+(n1-.5)*.8)*(1.-ak);col*=1.-.3*sw;nvR*=1.-.5*sw;wetK=max(wetK,smoothstep(.62,.72,vn(vW*.45+9.))*sw*.75);}
   // burnt patches: black, with grey ash
   float bn=smoothstep(.75,.84,vn(vW*.034+31.)*.62+vn(vW*.21+3.)*.26+sp.r*.22+(n4-.5)*.16)*(1.-ak*.85)*${SK};if(bn>0.){vec3 ch=mix(vec3(.04,.036,.032),vec3(.15,.145,.135),smoothstep(.6,.86,vn(vW*5.1+5.)))*(.85+.3*n4);col=mix(col,ch,bn*.86);rowK*=1.-bn;mudK*=1.-bn*.5;}
   ${ST?`// storm: everything wet and darker, water standing in ruts, holes and low ground
   {float pd=smoothstep(.62,.72,vn(vW*.2+5.)*.55+vn(vW*.85)*.2+nvW*.5+mk*.12)*(1.-.75*smoothstep(.3,.9,mk)*(1.-nvW));wetK=max(wetK,pd*.92);col*=1.-.18*mk;nvR*=.5;col*=mix(.80,.66,ak);}`:''}
   // big slow changes of colour, so the land does not repeat from high up
   float m1=vn(vW*.011+7.),m2=vn(vW*.027+19.);col*=mix(vec3(1.),(.84+.32*m1)*mix(vec3(1.05,1.,.90),vec3(.93,.98,1.06),m2),.3+.7*far);}`}
// craters: a scorched middle and a ring of thrown earth with clods
const CRIM=`{float r=length(vMapUv-.5)*2.;float sc=smoothstep(.42,.08,r+(vn(vW*1.7)-.5)*.3);diffuseColor.rgb*=mix(vec3(1.),vec3(.4,.38,.36),sc*.75);float cl=smoothstep(.52,.68,vn(vW*5.2));float ej=smoothstep(.42,.66,r)*smoothstep(1.,.8,r);diffuseColor.rgb*=1.-ej*.38*cl;float ring=smoothstep(.6,.8,r)*smoothstep(1.,.86,r)*(.45+.55*vn(vW*2.3));diffuseColor.a=max(diffuseColor.a,ring*(.25+.4*cl));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.13,.10),ring*(1.-diffuseColor.a*.5)*.5);}`;
/* a river below its banks: slope, water that moves, fords and bridges */
function water(v){const w=v.w,snow=w.cfg.biome==='winter',R=v.rext,A=v.A,p=[],n=[],u=[],I=[];const side=(s)=>{let l=0;const k0=p.length/3;for(let i=0;i<R.length;i++){const a=R[Math.max(0,i-1)],b=R[Math.min(R.length-1,i+1)],L=hyp(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/L*s,nz=(b[0]-a[0])/L*s;if(i)l+=hyp(R[i][0]-R[i-1][0],R[i][1]-R[i-1][1]);for(const [o,y] of [[6.6,.02],[5.5,-.18],[4.0,-.95],[.0,-1.5]]){p.push(R[i][0]+nx*o,y,R[i][1]+nz*o);n.push(-nx*.5,.85,-nz*.5);u.push(l/6,o/6)}if(i)for(let q=0;q<3;q++){const c=k0+(i-1)*4+q,e=c+4;I.push(...(s>0?[c,e,c+1,c+1,e,e+1]:[c,c+1,e,c+1,e+1,e]))}}};side(1);side(-1);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(I);const bank=new T.Mesh(g,new T.MeshStandardMaterial({map:A.earth,normalMap:A.earthN,roughness:1,color:snow?0xd8d0c8:0xbfae98,side:T.DoubleSide}));bank.receiveShadow=true;v.s.add(bank);
 const wg=new T.PlaneGeometry(W+E*2,H+E*2);wg.rotateX(-PI/2);wg.translate(W/2,-.4,H/2);
 const flowing=WV&&!v.hood&&!snow,storm=v.light==='storm';
 const wm=patch(new T.MeshStandardMaterial({color:0xffffff,roughness:snow?.35:flowing?(storm?.24:.155):.2,metalness:0,transparent:true}),'water'+snow+(flowing?'current'+v.q+storm:''),s=>{Object.assign(s.uniforms,v.u);s.vertexShader=rep(rep(s.vertexShader,'#include <common>','#include <common>\nvarying vec2 vW;'),'#include <begin_vertex>','#include <begin_vertex>\nvW=position.xz;');let f=s.fragmentShader;
  f=rep(f,'#include <common>','#include <common>\nvarying vec2 vW;uniform sampler2D rdf;uniform vec4 ext;uniform float time;uniform vec3 skyc;uniform float zk;float ice;'+NOISE+(flowing?waveHeight:'float wv(vec2 p){return vn(p*1.1+vec2(time*.55,time*.10))*.5+vn(p*2.7-vec2(time*.30,-time*.42))*.3+vn(p*6.3+vec2(time*.9,time*.2))*.2;}'));
  f=rep(f,'#include <map_fragment>',`float rv=texture2D(rdf,(vW+ext.xy)/ext.zw).r*15.94;if(rv>6.4)discard;float dp=smoothstep(5.2,1.5,rv);ice=0.;vec3 V0=normalize(vViewPosition);${snow?`float cr=vn(vW*.55)*.6+vn(vW*1.9)*.4;cr=cr*.8+vn(vW*6.)*.2;ice=smoothstep(.24,.36,cr+smoothstep(.6,4.2,rv)*.42);float sw=smoothstep(.22,.62,vn(vW*.8+7.)*.55+vn(vW*3.)*.28+vn(vW*11.)*.17);vec3 ic=mix(vec3(.36,.45,.50),vec3(.80,.85,.92),sw);ic*=1.-.35*(1.-smoothstep(.0,.05,abs(vn(vW*1.3+20.)-.5)));diffuseColor.rgb=mix(vec3(.035,.048,.050),ic,ice);diffuseColor.a=1.;`:flowing?shallows(w.cfg.biome==='autumn',storm,v.q>0):`vec3 deep=${w.cfg.biome==='autumn'?'vec3(.060,.056,.036)':'vec3(.046,.054,.030)'};diffuseColor.rgb=mix(vec3(.15,.125,.075),deep,dp);diffuseColor.a=mix(.62,.94,dp);float fo=smoothstep(.55,.9,vn(vW*3.4+vec2(time*.4,0.)))*smoothstep(3.9,5.0,rv);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.55,.50),fo*.5);`}`);
  f=rep(f,'#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{float e=.09,a=wv(vW),b=wv(vW+vec2(e,0.)),c=wv(vW+vec2(0.,e));vec3 k=normalize(vec3((a-b)*2.0*zk,1.,(a-c)*2.0*zk));k=mix(k,vec3(0.,1.,0.),ice*.9);normal=normalize((viewMatrix*vec4(k,0.)).xyz);}');
  f=rep(f,'#include <emissivemap_fragment>',flowing?'#include <emissivemap_fragment>\n'+riverLight+RMUTE:'#include <emissivemap_fragment>\n{float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.2);totalEmissiveRadiance+=skyc*vec3(1.,.98,.86)*(.012+.52*fr)*(1.-ice);diffuseColor.a=max(diffuseColor.a,fr);}');s.fragmentShader=f});
 const wa=new T.Mesh(wg,wm);wa.receiveShadow=true;wa.renderOrder=0;v.s.add(wa);
 // fords: a gravel bar just under the surface with stones on it
 const r=rng(w.cfg.seed+15),st=new T.DodecahedronGeometry(1,0),sm=v.mPlain(snow?0x9a9d9f:0x77706a),pool=new Pool(st,sm,260,{cast:true});for(const f of w.fords||[]){const c=Math.cos(f.a),e=Math.sin(f.a);const bar=new T.Mesh(new T.BoxGeometry(f.l*2,.5,f.w*2-1.4),new T.MeshStandardMaterial({map:A.earth,roughness:1,color:0xd9c9ae}));bar.position.set(f.x,-.92,f.z);bar.rotation.y=-f.a;bar.receiveShadow=true;v.s.add(bar);for(let i=0;i<46;i++){const a=(r()-.5)*f.l*2,b=(r()<.5?-1:1)*(f.w-.6-r()*r()*2),s=.16+r()*r()*.5;pool.add(f.x+a*c-b*e,-.50+r()*.12,f.z+a*e+b*c,r()*6,s*1.3,s*.8,s)}}v.s.add(pool.m);
 for(const b of w.bridges){const m=new Mesh3(),L=b.l,Q=b.w,road=b.k==='a',G=new T.Group();if(road){m.box(L*2+1.2,.42,Q*2+.5,{p:[0,-.21,0]});for(const s of [-1,1]){m.box(L*2+1.2,.24,.62,{p:[0,.10,s*(Q-.1)]});for(let i=-5;i<=5;i++)m.box(.14,.82,.14,{p:[i*L/5.2,.6,s*(Q+.02)]});m.box(L*2,.09,.11,{p:[0,.98,s*(Q+.02)]}).box(L*2,.07,.08,{p:[0,.62,s*(Q+.02)]})}for(const x of [-L*.42,L*.42]){m.box(.8,1.5,Q*2-.6,{p:[x,-1.0,0]});m.box(1.2,.3,Q*2+.2,{p:[x,-.5,0]})}}else{for(let i=0;i<L*3.3;i++)m.box(.27,.1,Q*2-.3+(i%3)*.16,{p:[-L+.15+i*.303,-.05,(i%2)*.05],r:[0,(i%5-2)*.008,0]});for(const s of [-2.2,0,2.2])m.box(L*2,.26,.24,{p:[0,-.24,s]});for(const s of [-1,1]){for(let i=-3;i<=3;i++)m.box(.13,1.0,.13,{p:[i*L/3.2,.45,s*(Q-.25)]});m.box(L*2,.1,.08,{p:[0,.88,s*(Q-.25)]})}for(const x of [-L*.5,0,L*.5])for(const s of [-1.8,1.8])m.cyl(.15,.18,1.6,7,{p:[x,-.95,s]})}
  const e=new T.Mesh(m.make(),road?new T.MeshStandardMaterial({color:0x8f8c86,roughness:.95}):v.mPlain(0x5f4c38));e.castShadow=e.receiveShadow=true;G.add(e);if(road){const t=A.asphalt.clone();t.repeat.set(L/2.4,Q/2.4);t.needsUpdate=true;const k=new T.Mesh(new T.PlaneGeometry(L*2+1.2,Q*2-.9).rotateX(-PI/2),new T.MeshStandardMaterial({map:t,roughness:.95,color:0xffffff}));k.position.y=.012;k.receiveShadow=true;G.add(k)}G.position.set(b.x,.03,b.z);G.rotation.y=-b.a;v.s.add(G)}}
/* craters: a bowl you can see into, thrown earth around it */
export function craterMat(v){return patch(new T.MeshStandardMaterial({map:v.A.crater,normalMap:v.A.craterN,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-8,color:v.w.desert?0xffe0b4:0xffffff}),'crat'+v.w.desert+(WV&&!v.hood?'w':''),s=>{const NV=WV&&!v.hood;Object.assign(s.uniforms,v.u);s.vertexShader=rep(rep(s.vertexShader,'#include <common>','#include <common>\nattribute float ci;varying vec2 vW;varying float vCi;'),'#include <begin_vertex>','#include <begin_vertex>\nvCi=ci;vW=(instanceMatrix*vec4(position,1.)).xz;');
  let f=s.fragmentShader;f=rep(f,'#include <common>','#include <common>\nvarying vec2 vW;varying float vCi;uniform sampler2D sdf;uniform vec2 wh;vec2 cuv;'+FRAME+(NV?NOISE:''));
  f=rep(f,'#include <map_fragment>',`if(texture2D(sdf,vW/wh).r*4.<${HW})discard;float cc=floor(vCi+.5);vec2 o0=vec2(mod(cc,2.),1.-floor(cc/2.+.01));vec2 q=vMapUv;{mat3 tb=tfr(-vViewPosition,normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),vMapUv);vec3 vd=normalize(vViewPosition)*tb;vec2 px=vd.xy/max(abs(vd.z),.4)*.34;for(int i=0;i<5;i++){float h=texture2D(normalMap,(o0+clamp(q,.004,.996))/2.).a;q=mix(q,vMapUv-px*(.62-h),.7);}}cuv=(o0+clamp(q,.004,.996))/2.;diffuseColor*=texture2D(map,cuv);diffuseColor.rgb${v.w.desert?'=mix(vec3(.60,.42,.24),vec3(1.0,.78,.50),smoothstep(.02,.30,dot(diffuseColor.rgb,vec3(.4))))*(.35+.65*smoothstep(.0,.14,dot(diffuseColor.rgb,vec3(.4))))':'*='}${v.w.desert?'':'vec3(1.35,1.32,1.28)'};${NV?CRIM:''}`);
  f=rep(f,'#include <normal_fragment_maps>','vec3 mn=texture2D(normalMap,cuv).xyz*2.-1.;mn.xy*=1.25;normal=normalize(tbn*mn);');s.fragmentShader=f})}
