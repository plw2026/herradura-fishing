// Dug ground, ?warVisuals=1 and WAR only: shell holes with real depth, raised torn rims, thrown clods, scorched middles,
// water standing in them in storms, old churned ground near the front and spoil heaped along the trenches.
// Looks only: cover, paths, rules and online play are untouched. The holes are drawn with the ground's own material,
// so fields, roads and grass carry on into them without a seam.
import {T,Pool} from './kit.js?v=p89';
import {W,H,clamp,rng,hyp,ix} from './world.js?v=p89';
const HW=.95,CS=16,PI=Math.PI;
// pieces of the ground shader (land.js uses them only with the switch on)
export const DIGV='attribute vec4 dg;varying vec4 vDg;varying float vDh;',DIGVB='vDg=vec4(dg.xyz,dg.w-position.y);vDh=position.y;';
export const DIGF='uniform sampler2D cdf;varying vec4 vDg;varying float vDh;';
// the flat ground opens over a hole; the dug patches step aside where they are flat, so the flat ground shows instead
export const digCut='if(vDg.x<.5){if(inside&&texture2D(cdf,wu).r>.5)discard;}else if(abs(vDh)<.012&&texture2D(cdf,wu).r<.5)discard;';
export function digCol(D,snow,storm){return `
   // dug ground: fresh earth thrown out in clumps, darker and damper lower down, scorched middles, water standing in storms
   if(vDg.x>.5){float hh=vDh,fr=clamp(vDg.z,0.,1.),sc=vDg.y,wd=vDg.w;float cl=vn(vW*3.1+11.)*.6+vn(vW*9.3)*.4;
    vec3 soil=md*${D?'vec3(.95,.92,.88)':snow?'vec3(.55,.50,.46)':'vec3(.80,.74,.68)'}*(.74+.5*cl);
    float fk=smoothstep(.12,.5,fr+(cl-.5)*.6)*min(1.,fr*2.2);col=mix(col,soil,fk);
    float dp=clamp(-hh,0.,1.6);col*=mix(1.,1.14,smoothstep(.12,.55,dp)*fk);col*=mix(1.,.66,smoothstep(.45,1.3,dp));
    float sk=sc*smoothstep(.3,.75,cl+sc*.45);col=mix(col,vec3(.03,.028,.026)+col*.22,sk*.8);
    float ash=sc*smoothstep(.62,.8,vn(vW*5.7+3.));col=mix(col,vec3(.16,.155,.15),ash*.3);
    mudK=max(mudK,fk*.85);rowK*=1.-fk;
    ${storm?'vec3 dq=vec3(vW.x,vDh,vW.y);vec3 wn=normalize(cross(dFdx(dq),dFdy(dq)));wetK*=mix(.12,1.,smoothstep(.8,.95,abs(wn.y)));float pw=smoothstep(-.01,.04,wd+(vn(vW*1.7)-.5)*.05);wetK=max(wetK,pw*(.36+.1*vn(vW*.9+5.)));col=mix(col,vec3(.04,.034,.026)*(.8+.4*vn(vW*2.3)),pw*.9);':D?'':'col*=1.-.3*smoothstep(-.03,.09,wd);'}}`}

export class Dig{
 constructor(v){this.v=v;this.w=v.w;this.c=v.q>1?1/3:.5;this.n=CS/this.c|0;this.ch=new Map();this.dirty=new Set();this.cl=null;this.r=rng(v.w.cfg.seed*7+3);
  const k=this.k=(W*2<=2560&&H*2<=2560)?2:1;this.tw=W*k;this.th=H*k;this.hd=new Uint8Array(this.tw*this.th);
  const t=this.tex=new T.DataTexture(this.hd,this.tw,this.th,T.RedFormat);t.magFilter=t.minFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;v.u.cdf={value:t};this.tl=0;this.td=0}
 /* the ground plane gets the same attribute, set to 'not dug', so one material draws both */
 init(){const g=this.v.gm?.geometry;if(!g||g.attributes.dg)return;g.setAttribute('dg',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*4),4));
  const P=g.attributes.position,U=g.attributes.uv;this.sc=Math.abs(U.getX(1)-U.getX(0))>1e-6?(P.getX(1)-P.getX(0))/(U.getX(1)-U.getX(0)):7.5;
  const cg=new T.IcosahedronGeometry(1,0),D=this.w.desert,S=this.v.snow;const cm=new T.MeshStandardMaterial({map:this.v.A.earth||this.v.A.mud,roughness:1,color:D?0xd9b98a:S?0x6a5a4a:0x8a735c});
  this.cl=new Pool(cg,cm,this.v.q>0?1600:700,{cast:this.v.q>0});this.v.s.add(this.cl.m)}
 key(cx,cz){return cx+cz*8192}
 get(cx,cz,make){const k=this.key(cx,cz);let c=this.ch.get(k);if(!c&&make){const N=this.n+1;c={cx,cz,h:new Float32Array(N*N),s:new Float32Array(N*N),f:new Float32Array(N*N),l:new Float32Array(N*N).fill(-9),y:new Float32Array(N*N),m:null};this.ch.set(k,c)}return c}
 // walk every grid point within a box, making the patches it needs; fn(c,index,x,z)
 each(x0,z0,x1,z1,fn){x0=Math.max(0,x0);z0=Math.max(0,z0);x1=Math.min(W,x1);z1=Math.min(H,z1);if(x1<=x0||z1<=z0)return;const N=this.n+1,c0=this.c;
  for(let cz=Math.floor(z0/CS);cz*CS<=z1;cz++)for(let cx=Math.floor(x0/CS);cx*CS<=x1;cx++){const c=this.get(cx,cz,true);let hit=0;
   const i0=clamp(Math.ceil((x0-cx*CS)/c0),0,this.n),i1=clamp(Math.floor((x1-cx*CS)/c0),0,this.n),j0=clamp(Math.ceil((z0-cz*CS)/c0),0,this.n),j1=clamp(Math.floor((z1-cz*CS)/c0),0,this.n);
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){fn(c,i+j*N,cx*CS+i*c0,cz*CS+j*c0);hit=1}if(hit)this.dirty.add(c)}}
 tdAt(x,z){const w=this.w;return w.td[clamp(x*2|0,0,W*2-1)+clamp(z*2|0,0,H*2-1)*W*2]}
 hash(x,z){let s=Math.imul((x*4|0)^0x9e37,0x85ebca6b)^Math.imul((z*4|0)+0x6d2b,0xc2b2ae35);s^=s>>>13;s=Math.imul(s,0x27d4eb2f);return((s^s>>>15)>>>0)/4294967296}
 hole(x,z,R,lob){const k=this.k,tw=this.tw,th=this.th,e=R*1.25;for(let j=Math.max(0,(z-e)*k|0);j<Math.min(th,(z+e)*k+1);j++)for(let i=Math.max(0,(x-e)*k|0);i<Math.min(tw,(x+e)*k+1);i++){const px=(i+.5)/k-x,pz=(j+.5)/k-z,d=hyp(px,pz),L=R*lob(Math.atan2(pz,px));const val=clamp(.5+(L-d)*k*.5,0,1)*255|0;const q=i+j*tw;if(val>this.hd[q])this.hd[q]=val}this.td=1}
 /* a shell hole: r is the hole's radius in metres. old ones are shallower, softer and grassed over */
 crater(x,z,r,old=false,R=this.r){if(this.w.wet[ix(x,z)])return;const Dp=Math.min(1.15,.42*r)*(old?.42:1)*(.85+.3*R()),Hr=Math.min(.42,.15*r)*(old?.48:1)*(.8+.4*R()),rs=old?.34:.2;
  const p1=R()*6.3,p2=R()*6.3,p3=R()*6.3,a1=.07+R()*.06,a2=.05+R()*.05,K=6+(R()*6|0),pk=R()*6.3,lob=a=>1+a1*Math.sin(2*a+p1)+a2*Math.sin(3*a+p2)+.03*Math.sin(5*a+p3);
  const st=a=>{const s=.5+.5*Math.sin(a*K+pk+Math.sin(a*3+p2)*.8);return s*s*s};const E=r*(old?1.9:2.6)*1.12;let hc=0;
  this.each(x-E,z-E,x+E,z+E,(c,q,px,pz)=>{const dx=px-x,dz=pz-z,d=hyp(dx,dz),a=Math.atan2(dz,dx),L=r*lob(a),u=d/L;if(u>(old?1.9:2.6))return;
   const B=u<1?-Dp*Math.pow(1-u*u,1.15)*(1+.12*(this.hash(px,pz)-.5)):0;
   let Rm=Hr*Math.exp(-(((u-1.06)/rs)**2));if(!old){Rm+=u>1.05?Hr*.5*Math.exp(-(u-1.2)/.5)*st(a)*Math.min(1,(2.6-u)/.6):0;Rm+=(this.hash(px+3,pz)-.5)*Hr*.5*Math.exp(-(((u-1.15)/.45)**2))}
   c.h[q]=Rm+Math.min(c.h[q],B);if(d<this.c*.8)hc=c.h[q];
   if(!old){c.s[q]=Math.max(c.s[q],.95*Math.exp(-((u/.78)**2)));c.f[q]=Math.max(c.f[q],u<1.12?1:Math.max(0,(2.5-u)/1.4)*(.3+.7*st(a)))}else c.f[q]=Math.max(c.f[q],u<.95?.3*(1-u*u):0)});
  const lev=Math.min(-.04,(hc||-Dp)+Dp*.3);this.each(x-r,z-r,x+r,z+r,(c,q,px,pz)=>{if(hyp(px-x,pz-z)<r*.95)c.l[q]=Math.max(c.l[q],lev)});
  this.hole(x,z,r*1.05,lob);
  if(!old&&this.cl){const n=Math.min(40,8+r*9|0);for(let i=0;i<n;i++){let a=R()*6.3;for(let k=0;k<3&&st(a)<.35;k++)a=R()*6.3;const u=1.02+R()*R()*1.4,px=x+Math.cos(a)*r*lob(a)*u,pz=z+Math.sin(a)*r*lob(a)*u;if(this.tdAt(px,pz)<HW+.3)continue;const s=(.035+.11*R()*R())*Math.min(1.7,.45+r*.4);this.cl.add(px,0,pz,R()*6.3,s*(1+R()*.6),s*(.55+R()*.35),s,R()*6.3,R()*6.3);(this.cq||=[]).push([this.cl.n-1,px,pz,s])}}}
 /* earth thrown up beside a trench when it was dug: a higher bank on one side, a lower one on the other */
 spoil(a,b,c,e,R){const L=hyp(c-a,e-b)||1,dx=(c-a)/L,dz=(e-b)/L,hi=.30+R()*.12,lo=.16+R()*.1,fs=R()<.5?1:-1,O=HW+1.3,E=O+2.4;
  this.each(Math.min(a,c)-E,Math.min(b,e)-E,Math.max(a,c)+E,Math.max(b,e)+E,(ch,q,px,pz)=>{const rx=px-a,rz=pz-b,t=clamp(rx*dx+rz*dz,0,L),ox=rx-dx*t,oz=rz-dz*t,d=hyp(ox,oz);if(d>E)return;const sd=(ox*-dz+oz*dx)>0?1:-1,Hs=sd===fs?hi:lo;
   const n=this.hash(px,pz),w2=.7+.25*Math.sin(t*.9+n),Rm=Hs*Math.exp(-(((d-O)/w2)**2))*(.82+.36*n)*(.8+.2*Math.sin(t*2.3+sd));if(Rm<.004)return;
   ch.h[q]=ch.h[q]>=0?Math.max(ch.h[q],Rm):ch.h[q]+Rm;ch.f[q]=Math.max(ch.f[q],Math.min(1,Rm/Hs)*.62)})}
 /* the ground the armies have shelled for weeks: old, grassed-over holes on both sides of the lines */
 churn(a,b,c,e,i){const R=rng(this.w.cfg.seed*31+i*977+5),L=hyp(c-a,e-b)||1,dx=(c-a)/L,dz=(e-b)/L,n=Math.round(L/(this.v.q>0?3.4:6));
  for(let k=0;k<n;k++){const t=R()*L,s=R()<.5?-1:1,o=s*(HW+3.5+R()*R()*15),x=a+dx*t-dz*o,z=b+dz*t+dx*o,r=.75+1.7*R()*R();if(x<2||z<2||x>W-2||z>H-2)continue;if(this.tdAt(x,z)<HW+r*1.15+.4||this.w.wet[ix(x,z)]||this.w.block?.[ix(x,z)])continue;this.crater(x,z,r,true,R)}}
 /* soldiers and vehicles stand on it: the height of the dug ground at a point */
 y(x,z){if(x<0||z<0||x>W||z>H||!this.ch.size)return 0;const c0=this.c,gi=x/c0,gj=z/c0,i=Math.floor(gi),j=Math.floor(gj),fx=gi-i,fz=gj-j;
  const g=(i,j)=>{const cx=Math.floor(i/this.n),cz=Math.floor(j/this.n),c=this.ch.get(this.key(cx,cz));return c?c.y[(i-cx*this.n)+(j-cz*this.n)*(this.n+1)]:0};
  return (g(i,j)*(1-fx)+g(i+1,j)*fx)*(1-fz)+(g(i,j+1)*(1-fx)+g(i+1,j+1)*fx)*fz}
 settle(...ms){for(const m of ms){if(!m)continue;const a=m.instanceMatrix.array,b=new Float32Array(m.count);for(let i=0;i<m.count;i++)b[i]=a[i*16+13];(this.st||=[]).push([m,b])}}
 remask(){for(const c of this.ch.values())this.dirty.add(c)}
 tick(dt){if(this.td&&(this.tl-=dt)<=0){this.tex.needsUpdate=true;this.td=0;this.tl=.3}
  if(!this.dirty.size)return;const N=this.n+1,c0=this.c,list=[...this.dirty];this.dirty.clear();
  for(const c of list){for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=i+j*N,x=c.cx*CS+i*c0,z=c.cz*CS+j*c0,td=this.tdAt(x,z),m=clamp((td-HW-.12)/.6,0,1);c.y[q]=c.h[q]*m*m*(3-2*m)}}
  const yAt=(gi,gj)=>{const cx=Math.floor(gi/this.n),cz=Math.floor(gj/this.n),c=this.ch.get(this.key(cx,cz));return c?c.y[(gi-cx*this.n)+(gj-cz*this.n)*N]:0};
  for(const c of list){let G=c.m?.geometry;if(!G){G=new T.BufferGeometry();const P=new Float32Array(N*N*3),U=new Float32Array(N*N*2),I=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=i+j*N,x=c.cx*CS+i*c0,z=c.cz*CS+j*c0;P[q*3]=x;P[q*3+2]=z;U[q*2]=x/this.sc;U[q*2+1]=z/this.sc}
    for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){const a=i+j*N;I.push(a,a+N,a+1,a+1,a+N,a+N+1)}G.setIndex(I);G.setAttribute('position',new T.BufferAttribute(P,3));G.setAttribute('uv',new T.BufferAttribute(U,2));G.setAttribute('normal',new T.BufferAttribute(new Float32Array(N*N*3),3));G.setAttribute('dg',new T.BufferAttribute(new Float32Array(N*N*4),4));
    G.boundingSphere=new T.Sphere(new T.Vector3(c.cx*CS+CS/2,0,c.cz*CS+CS/2),CS*.75);c.m=new T.Mesh(G,this.v.gm.material);c.m.receiveShadow=true;c.m.castShadow=this.v.q>1;this.v.s.add(c.m)}
   const P=G.attributes.position.array,Nm=G.attributes.normal.array,A=G.attributes.dg.array,gi0=c.cx*this.n,gj0=c.cz*this.n;
   for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=i+j*N,y=c.y[q];P[q*3+1]=y;const hx=yAt(gi0+i+1,gj0+j)-yAt(gi0+i-1,gj0+j),hz=yAt(gi0+i,gj0+j+1)-yAt(gi0+i,gj0+j-1),nx=-hx/(2*c0),nz=-hz/(2*c0),l=Math.hypot(nx,1,nz);Nm[q*3]=nx/l;Nm[q*3+1]=1/l;Nm[q*3+2]=nz/l;A[q*4]=1;A[q*4+1]=c.s[q];A[q*4+2]=c.f[q];A[q*4+3]=c.l[q]}
   G.attributes.position.needsUpdate=G.attributes.normal.needsUpdate=G.attributes.dg.needsUpdate=true}
  if(this.st)for(const [m,b] of this.st){const a=m.instanceMatrix.array;for(let i=0;i<b.length;i++)a[i*16+13]=b[i]+this.y(a[i*16+12],a[i*16+14]);m.instanceMatrix.needsUpdate=true}
  if(this.cq){for(const [i,x,z,s] of this.cq){const y=this.y(x,z);if(this.cl.n-1-i<this.cl.max){const o=this.cl.o;this.cl.m.getMatrixAt(i%this.cl.max,o.matrix);o.matrix.decompose(o.position,o.quaternion,o.scale);o.position.y=y+s*.22;o.updateMatrix();this.cl.m.setMatrixAt(i%this.cl.max,o.matrix);this.cl.m.instanceMatrix.needsUpdate=true}}this.cq=null}}}
