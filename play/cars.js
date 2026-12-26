// Cars with real bodies: every one is drawn from its side line, its shoulders and its glass, with cut wheel arches, lamps that follow the corners, and rims.
import * as T from '../vendor/three.module.js';
import {Mesh3,rbox,coarse} from './models.js?v=p21';
const PI=Math.PI,mix=(a,b,t)=>a+(b-a)*t,cl=(v,a,b)=>v<a?a:v>b?b:v,ss=t=>t*t*(3-2*t);
/* a smooth line through a few points */
const line=l=>{const p=l.slice().sort((a,b)=>a[0]-b[0]);return z=>{if(z<=p[0][0])return p[0][1];for(let i=1;i<p.length;i++)if(z<=p[i][0]){const a=p[i-1],b=p[i],t=(z-a[0])/(b[0]-a[0]||1);return mix(a[1],b[1],ss(t))}return p.at(-1)[1]}};
/* roles: 0 paint 1 glass 2 black trim 3 chrome and rims 4 head lamp 5 tail lamp 6 tyre 7 second colour 8 plate 9 dark inside */
const S={
 sedan:{L:4.72,W:1.86,belt:.93,hood:.90,cowl:.97,deck:1.00,roof:1.45,nose:.74,tail:.90,ws:[.98,.20],rw:[-.98,-1.74],wb:[1.44,-1.36],R:.335,top:.665,b:[.44,.47],c:.80},
 coupe:{L:4.62,W:1.90,belt:.90,hood:.90,cowl:.95,deck:.98,roof:1.33,nose:.72,tail:.92,ws:[.66,-.12],rw:[-.92,-1.80],wb:[1.42,-1.34],R:.355,top:.64,b:[.62,.63],c:.80,stripe:1,rear:.06},
 suv:{L:4.86,W:1.96,belt:1.10,hood:1.10,cowl:1.16,deck:1.12,roof:1.78,nose:.92,tail:1.06,ws:[1.02,.42],rw:[-2.10,-2.30],wb:[1.45,-1.42],R:.385,top:.74,b:[.335,.36],b2:[.70,.725],c:.94,clear:.27,rails:1},
 hatch:{L:4.02,W:1.76,belt:.95,hood:.94,cowl:1.00,deck:.98,roof:1.49,nose:.76,tail:.94,ws:[.92,.24],rw:[-1.44,-1.86],wb:[1.24,-1.24],R:.315,top:.69,b:[.46,.49],c:.85},
 pickup:{L:5.45,W:1.98,belt:1.10,hood:1.12,cowl:1.17,deck:1.12,roof:1.80,nose:.94,tail:1.08,ws:[.96,.42],rw:[-.66,-.80],wb:[1.70,-1.66],R:.395,top:.73,b:[.52,.555],c:.95,clear:.30,bed:[-.98,-2.60,.74]},
 van:{L:5.05,W:1.98,belt:1.14,hood:1.08,cowl:1.18,deck:1.14,roof:2.06,nose:.90,tail:1.10,ws:[1.72,1.10],rw:[-2.36,-2.44],wb:[1.62,-1.50],R:.345,top:.84,b:[.255,.275],c:.275,solid:1,clear:.23},
 classic:{L:5.32,W:1.98,belt:.91,hood:.94,cowl:.97,deck:.95,roof:1.36,nose:.86,tail:.90,ws:[.74,.22],rw:[-.86,-1.42],wb:[1.58,-1.40],R:.33,top:.70,b:[.55,.56],c:.84,clear:.15,old:1},
 lada:{L:4.12,W:1.62,belt:.93,hood:.92,cowl:.97,deck:.96,roof:1.44,nose:.80,tail:.88,ws:[.76,.34],rw:[-.88,-1.24],wb:[1.24,-1.18],R:.295,top:.74,b:[.45,.48],c:.88,clear:.17,old:1}};
S.cop={...S.sedan,W:1.92,nose:.78,cop:1};S.taxi={...S.sedan,taxi:1};
export const TYPES=Object.keys(S);
const memo={};
/* fine: 1 for a computer, 0 for a phone; wheels: false leaves them off so they can turn */
export function car(type='sedan',fine=1,wheels=true){const key=type+fine+wheels;if(memo[key])return memo[key];return memo[key]=fine?body(type,1,wheels):coarse(()=>body(type,0,wheels))}
function body(type,fine,wheels){const s=S[type]||S.sedan,m=new Mesh3(),F=s.L/2,B=-s.L/2,w=s.W/2,cr=s.clear??.19,Ra=s.R+(s.clear>.25?.095:.07),ol=!!s.old;
 const hw=line([[F,w*(ol?.93:.80)],[F-.07,w*(ol?.96:.885)],[F-.30,w*(ol?.985:.955)],[F-.95,w],[0,w],[B+.8,w*.995],[B+.25,w*(ol?.98:.955)],[B+.05,w*(ol?.96:.90)],[B,w*(ol?.93:.84)]]);
 const top=line([[F,s.nose-(ol?.05:.14)],[F-.05,s.nose-.03],[F-.18,s.nose+(ol?.03:.02)],[F-.55,mix(s.nose,s.hood,ol?.8:.62)],[s.ws[0]+.35,s.hood],[s.ws[0]-.02,s.cowl],[(s.ws[0]+s.rw[1])/2,s.belt+.03],[s.rw[1]+.02,s.deck],[B+.22,mix(s.deck,s.tail,.5)],[B+.05,s.tail],[B,s.tail-.07]]);
 const bot=line([[F,cr+.10],[F-.2,cr+.015],[F-.7,cr],[B+.7,cr],[B+.2,cr+.05],[B,cr+.15]]);
 const zs=new Set(fine?[F,F-.02,F-.05,F-.10,F-.18,F-.30,F-.45,B,B+.03,B+.08,B+.16,B+.30,B+.5]:[F,F-.05,F-.18,F-.45,B,B+.08,B+.25,B+.5]);const n=fine?12:4;for(let i=1;i<n;i++)zs.add(mix(B+.5,F-.45,i/n));const k=fine?9:5;for(const c of s.wb){for(let i=0;i<=k;i++)zs.add(c+Math.cos(PI*i/k)*Ra);zs.add(c+Ra+.004);zs.add(c-Ra-.004)}if(s.bed)for(const b of s.bed.slice(0,2)){zs.add(b+.002);zs.add(b-.002)}
 const Z=[...zs].filter(z=>z<=F&&z>=B).sort((a,b)=>a-b),arch=z=>{for(const c of s.wb){const d=Math.abs(z-c);if(d<Ra)return s.R+Math.sqrt(Ra*Ra-d*d)}return 0},inBed=z=>s.bed&&z<s.bed[0]&&z>s.bed[1];
 /* half a slice through the body, from under the car to the middle of the top */
 const ring=z=>{const h=hw(z),y1=top(z),y0=bot(z),a=arch(z),g=Math.max(y0,a),bl=Math.min(y1,s.belt+(y1>s.belt?0:0)),cre=y0+(bl-y0)*.60,Y=y=>Math.max(y,a),q=a?Math.min(1,(a-s.R)/Ra*3+.0):0,fl=a?.012:0;
  const sh=ol?.985:.965,yi=inBed(z)?s.bed[2]:y1;return[[0,y0+(a?.02:0)],[a?h-.27:h*.80,Y(y0)],[h*.965+fl,Y(y0+.012)],[h*.992+fl,Y(y0+.10)],[h+fl,Y(mix(y0,bl,.36))],[h*(ol?1:.985)+fl*.6,Y(cre)],[h*(ol?1:.992),Y(bl-.085)],[h*sh,bl-.012],[h*(sh-.035),Math.max(bl,y1-.004)],[h*(inBed(z)?.86:.60),yi+(inBed(z)?0:.018)],[0,yi+(inBed(z)?0:.028)]]};
 const strip=(rows,role,flip)=>{const p=[],I=[],u=[],a=rows[0].length;for(const r of rows)for(const q of r){p.push(...q);u.push(.5,.5)}for(let i=0;i<rows.length-1;i++)for(let j=0;j<a-1;j++){const b=i*a+j,c=b+a;if(flip)I.push(b,c,b+1,b+1,c,c+1);else I.push(b,b+1,c,b+1,c+1,c)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(I);g.computeVertexNormals();m.add(g,{role})};
 const R=Z.map(ring);for(const e of [1,-1])for(const [a,b,role] of [[0,2,2],[2,7,0],[7,10,0]])strip(Z.map((z,i)=>R[i].slice(a,b+1).map(([x,y])=>[x*e,y,z])),role,e<0);
 // nose and tail closed
 for(const [z,q,e] of [[F,R.at(-1),1],[B,R[0],-1]]){const l=[...q.slice(1),...q.slice(1,-1).reverse().map(([x,y])=>[-x,y])],p=[0,(q[2][1]+q.at(-1)[1])/2,z],I=[];for(const [x,y] of l)p.push(x,y,z);for(let i=1;i<=l.length;i++){const j=i%l.length+1;if(e>0)I.push(0,i,j);else I.push(0,j,i)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Array(p.length/3*2).fill(.5),2));g.setIndex(I);g.computeVertexNormals();m.add(g,{role:0})}
 // the cabin
 const cz=t=>t,side=(u,t)=>{const zb=mix(s.ws[0],s.rw[1],u),zt=mix(s.ws[1],s.rw[0],u),z=mix(zb,zt,t),xb=hw(zb)*(ol?.945:.925),xt=w*s.top;return[mix(xb,xt,t)+Math.sin(t*PI)*.028,mix(top(zb)-.012,s.roof-.055-.035*Math.pow(Math.abs(u-.42)*1.7,2.2),t),z]};
 const N=fine?6:2,panel=(u0,u1,t0,t1,role,off=0,nu=2,nt=N)=>{for(const e of [1,-1]){const rows=[];for(let i=0;i<=nu;i++){const r=[];for(let j=0;j<=nt;j++){const q=side(mix(u0,u1,i/nu),mix(t0,t1,j/nt));r.push([(q[0]+off)*e,q[1],q[2]])}rows.push(r)}strip(rows,role,e>0)}};
 const gl=s.solid?s.b[0]:s.c;panel(.035,s.b[0],.05,.93,1,0,3);if(!s.solid)panel(s.b[1],s.b2?s.b2[0]:gl,.05,.93,1,0,3);if(s.b2)panel(s.b2[1],gl,.05,.93,1,0,3);panel(0,.035,0,1,0,.004,1);panel(s.b[0],s.b[1],0,1,s.solid?0:2,.004,1);if(s.b2)panel(s.b2[0],s.b2[1],0,1,2,.004,1);panel(gl,1,0,1,0,.003,4);panel(.0,gl,.93,1,0,.002,5,1);panel(.0,gl,0,.05,2,.004,5,1);
 const screen=(u,b,role,dz)=>{const rows=[],a=fine?8:5;for(let i=0;i<=a;i++){const x=mix(-1,1,i/a),r=[];for(let j=0;j<=N;j++){const t=j/N,q=side(u,t);r.push([q[0]*x,q[1]+(1-x*x)*.030*t+.004,q[2]+dz*(1-x*x)*b*(1-t*.35)])}rows.push(r)}strip(rows,role,dz>0)};screen(0,ol?.05:.13,1,1);if(s.solid)screen(1,.02,0,-1);else screen(1,ol?.05:.10,1,-1);
 {const rows=[],a=fine?8:5,c=fine?7:4;for(let i=0;i<=c;i++){const r=[];for(let j=0;j<=a;j++){const x=mix(-1,1,j/a),q=side(i/c,1);r.push([q[0]*x,q[1]+(1-x*x*x*x)*.045,q[2]+(1-x*x)*(i===0?.085*(ol?.5:1):i===c?-.06:0)])}rows.push(r)}strip(rows,0,false)}
 // a piece of the body's own skin, lifted a hair: lamps, doors, seams, trim
 const skin=(z0,z1,y0,y1,role,off=.006,nz=4)=>{if(!fine)nz=Math.min(nz,2);const ny=fine?3:1;const at=(z,y)=>{const r=ring(z),h=r;for(let i=2;i<h.length-1;i++){const a=h[i],b=h[i+1];if(y>=a[1]&&y<=b[1]&&b[1]>a[1]){const t=(y-a[1])/(b[1]-a[1]);return mix(a[0],b[0],t)}}return h[7][0]};for(const e of [1,-1]){const rows=[];for(let i=0;i<=nz;i++){const z=mix(z0,z1,i/nz),r=[];for(let j=0;j<=ny;j++){const y=mix(typeof y0==='function'?y0(z):y0,typeof y1==='function'?y1(z):y1,j/ny);r.push([(at(z,y)+off)*e,y,z])}rows.push(r)}strip(rows,role,e<0)}};
 const bx=(x,y,z,p,role,r)=>m.add(rbox(x,y,z,.2),{p,r,role}),b2=(x,y,z,p,role,r)=>{for(const e of [1,-1])m.add(rbox(x,y,z,.2),{p:[p[0]*e,p[1],p[2]],r:r?[r[0],r[1]*e,r[2]*e]:undefined,role})};
 const seam=(z,h)=>skin(z-.006,z+.006,bot(z)+.03,s.belt-.02,2,.003,1),zA=s.ws[0]-.10,zB=mix(s.ws[0],s.rw[1],s.b[0])-.02,zC=s.solid?null:type==='coupe'||type==='classic'||type==='pickup'?null:mix(s.ws[0],s.rw[1],s.c)+.22;
 if(fine){seam(zA);seam(zB);if(zC&&Math.abs(zC-s.wb[1])>Ra*.6)seam(Math.max(zC,s.wb[1]+Ra+.02))}
 if(!ol)skin(s.wb[1]+Ra+.03,s.wb[0]-Ra-.03,cr+.012,cr+.095,2,.010,5);
 for(const z of [mix(zA,zB,.80),zC?zC+.28:null])if(z!==null)b2(.02,.026,.15,[hw(z)+.004,s.belt-.13,z],ol?3:0);
 b2(.10,.10,.17,[w+.045,s.belt+.10,s.ws[0]-.30],ol?3:0,[0,.12,0]);b2(.085,.075,.012,[w+.045,s.belt+.10,s.ws[0]-.392],1,[0,.12,0]);b2(.08,.03,.05,[w-.03,s.belt+.045,s.ws[0]-.27],2);
 // front
 const yl=s.nose-.115,fw=hw(F);
 if(ol){const x=fw-.24;bx(fw*1.40,.17,.03,[0,yl+.02,F+.004],2);for(let i=0;i<5;i++)bx(fw*1.36,.012,.02,[0,yl-.045+i*.033,F+.02],3);for(const d of type==='classic'?[0,.19]:[0])for(const e of [1,-1])m.cyl(.083,.083,.05,14,{p:[(fw-.12-d)*e,yl+.02,F+.018],r:[PI/2,0,0],role:3}).cyl(.066,.066,.056,14,{p:[(fw-.12-d)*e,yl+.02,F+.024],r:[PI/2,0,0],role:4});for(const [z,r] of [[F+.06,0],[B-.06,0]]){bx(s.W*.97,.115,.10,[0,cr+.30,z],3);b2(.05,.10,.30,[w*.965,cr+.30,z-Math.sign(z)*.18],3)}b2(.10,.13,.03,[hw(B)-.13,s.tail-.20,B-.006],5);b2(.10,.05,.03,[hw(B)-.24,s.tail-.20,B-.006],8);skin(B+.4,F-.4,s.belt-.22,s.belt-.20,3,.008,8)}
 else{const big=s.clear>.25;
  bx(fw*(big?1.05:.92),big?.26:.13,.035,[0,yl-(big?.09:.0),F+.002],2);for(let i=0;i<(big?4:3);i++)bx(fw*(big?1.0:.88),.012,.022,[0,yl-(big?.17:.035)+i*(big?.055:.035),F+.02],3);bx(.11,.05,.018,[0,yl-(big?.09:0),F+.032],3);
  bx(fw*1.30,.13,.04,[0,cr+.20,F-.004],2);bx(fw*1.56,.05,.10,[0,cr+.10,F-.035],2);b2(.13,.055,.03,[fw-.17,cr+.21,F+.008],4);
  b2(.30,.095,.05,[fw-.155,yl+.02,F-.022],4,[0,.20,0]);skin(F-.34,F-.035,z=>yl-.025+(F-z)*.10,z=>yl+.065+(F-z)*.12,4,.008,4);
  const yt=s.tail-.13;if(s.solid||big||type==='hatch'){b2(.09,big||s.solid?.36:.24,.05,[hw(B)-.05,yt-.06,B+.004],5);skin(B+.03,B+.13,yt-.20,yt+.10,5,.008,2)}else{b2(.42,.115,.045,[hw(B)-.235,yt,B-.004],5);skin(B+.03,B+.26,yt-.06,yt+.055,5,.008,3);b2(.09,.05,.05,[hw(B)-.34,yt,B-.008],8)}
  bx(fw*1.45,.11,.05,[0,cr+.14,B+.005],2);b2(.09,.05,.12,[w*.58,cr+.09,B-.01],3);bx(hw(B)*1.2,.03,.03,[0,yt+.085,B-.004],type==='sedan'||type==='coupe'?0:2)}
 bx(.34,.105,.014,[0,ol?cr+.44:cr+.36,B-(ol?.02:.012)],8);if(type!=='classic')bx(.34,.085,.012,[0,cr+(ol?.30:.215),F+(ol?.115:.022)],8);
 for(const x of [-.33,.12]){const q=side(0,.05);bx(.56,.014,.02,[x,q[1]+.03,s.ws[0]+.055],2,[0,.10,.05])}
 if(s.stripe)for(const x of [-.17,.17]){for(const [z0,z1] of [[s.ws[0]+.06,F-.06],[B+.05,s.rw[1]-.05]]){const rows=[];for(let i=0;i<=7;i++){const z=mix(z0,z1,i/7);rows.push([-.085,.085].map(d=>[x+d,top(z)+.034,z]))}strip(rows,7,true)}}
 if(s.rails)b2(.035,.04,2.1,[w*s.top-.04,s.roof+.02,(s.ws[1]+s.rw[0])/2],3);if(s.bed){bx(s.W*.80,.06,.05,[0,s.belt+.03,s.bed[1]-.05],0);bx(s.W*.74,.45,.04,[0,s.belt-.18,s.bed[0]+.03],2)}
 if(type==='suv'){const g=m;b2(.02,.10,.02,[.2,s.roof+.05,-1.6],2)}
 if(s.cop){skin(zB-.98,zA+.0,cr+.10,s.belt-.03,7,fine?.0085:.02,8);b2(.05,.42,.05,[.30,cr+.34,F+.12],2);bx(.72,.05,.05,[0,cr+.52,F+.12],2);bx(.72,.05,.05,[0,cr+.26,F+.12],2);m.cyl(.045,.055,.10,10,{p:[-w+.02,s.belt+.14,s.ws[0]-.05],r:[PI/2,0,0],role:3});m.cyl(.004,.006,.55,4,{p:[.35,s.deck+.27,B+.5],r:[-.2,0,0],role:2})}
 if(s.taxi){bx(.62,.17,.20,[0,s.roof+.075,-.30],8);skin(B+.9,F-.9,s.belt-.28,s.belt-.19,2,fine?.0085:.018,10)}
 if(wheels)for(const z of s.wb)for(const e of [1,-1])wheel(m,s,[(w-.125)*e,s.R,z],e,fine);
 return m.make()}
/* tyre with shoulders, a dish, spokes and a brake disc behind them */
function wheel(m,s,p,e,fine){const R=s.R,W=.225,r=R*.69,n=fine?20:10,tr=new T.LatheGeometry([[r,-W*.46],[R*.90,-W*.5],[R*.985,-W*.40],[R,-W*.2],[R,W*.2],[R*.985,W*.40],[R*.90,W*.5],[r,W*.46]].map(q=>new T.Vector2(...q)),n);m.add(tr,{p,r:[0,0,-PI/2],role:6});if(s.old)m.add(new T.RingGeometry(r*1.05,R*.84,n),{p:[p[0]+e*W*.508,p[1],p[2]],r:[0,e*PI/2,0],role:8});
 const x=o=>p[0]+e*o;m.cyl(r,r,.02,n,{p:[x(W*.05),p[1],p[2]],r:[0,0,PI/2],role:9});m.add(new T.LatheGeometry([[r*1.03,W*.47],[r*.98,W*.50],[r*.90,W*.40],[r*.88,0]].map(q=>new T.Vector2(...q)),n),{p,r:[0,0,-PI/2*e],role:3});const k=s.old?9:s.clear>.25?6:5;if(fine)for(let i=0;i<k;i++){const a=i/k*PI*2+.2;for(const d of s.old?[0]:[-.11,.11])m.add(rbox(.03,r*.86,s.old?.018:.032,.2),{p:[x(W*.36),p[1]+Math.cos(a+d)*r*.50,p[2]+Math.sin(a+d)*r*.50],r:[a+d*.4,0,0],role:3})}else m.cyl(r*.78,r*.78,.02,10,{p:[x(W*.36),p[1],p[2]],r:[0,0,PI/2],role:3});m.cyl(r*.20,r*.23,.06,10,{p:[x(W*.40),p[1],p[2]],r:[0,0,PI/2],role:3})}
export function wheelOf(type,fine=1){const key='w'+type+fine;if(memo[key])return memo[key];const f=()=>{const m=new Mesh3();wheel(m,S[type],[0,0,0],1,fine);return m.make()};return memo[key]=fine?f():coarse(f)}
export const spec=t=>S[t]||S.sedan;
/* what shines: the sky, a warm horizon and lamps, blurred the way polished paint shows them */
export function shine(r,light){const p=new T.PMREMGenerator(r),s=new T.Scene(),C={day:[[.42,.58,.86],[1.15,1.10,1.0],[.16,.15,.13],1.5],dusk:[[.20,.20,.42],[1.7,.80,.42],[.10,.07,.07],2.2],night:[[.012,.018,.05],[.11,.085,.10],[.010,.010,.013],7],storm:[[.30,.34,.38],[.55,.58,.60],[.09,.09,.09],.6]}[light]||[[.4,.55,.8],[1,1,1],[.15,.14,.12],1.2];
 s.add(new T.Mesh(new T.SphereGeometry(20,32,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{a:{value:new T.Vector3(...C[0])},b:{value:new T.Vector3(...C[1])},c:{value:new T.Vector3(...C[2])}},vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;uniform vec3 a,b,c;void main(){float y=normalize(d).y;vec3 k=mix(b,a,smoothstep(.0,.55,y));k=mix(c,k,smoothstep(-.03,.03,y));gl_FragColor=vec4(k,1.);}'})));
 const lm=(x,y,z,w,h,c,q)=>{const e=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(...c).multiplyScalar(q),side:T.DoubleSide}));e.position.set(x,y,z);e.lookAt(0,0,0);s.add(e)};const n=light==='night'?[1,.62,.30]:light==='dusk'?[1,.62,.36]:[1,.97,.9];for(let i=0;i<7;i++){const a=i*.9+.3;lm(Math.sin(a)*11,5.5+(i%3)*2.2,Math.cos(a)*11,light==='day'?2.6:1.5,light==='day'?1.0:.8,n,C[3])}if(light==='night'){lm(9,3,-6,3,1.1,[.3,.7,1],3);lm(-8,2.6,7,3,1.1,[1,.25,.3],3)}if(light==='day')lm(4,13,3,3.4,3.4,[1,.97,.9],14);
 const t=p.fromScene(s,.012,.1,60);p.dispose();return t.texture}
