// On the theatre map most of the country is out of sight at any moment. The scenery is already cut into many small crowds
// (a street of houses, a stand of trees); here each crowd that stays put gets a sphere around it, so the camera skips the crowds
// it cannot see and everything past the far edge of the view. Crowds that keep moving (men, smoke, sparks) are left alone.
import {T} from './kit.js?v=p87';
export class Cull{
 constructor(v){this.v=v;this.seen=new Map();this.next=0;this.ms=0;this.t0=performance.now()}
 /* a sphere around every placed item of the crowd, whatever is drawn at the moment */
 fit(m){const a=m.instanceMatrix.array,n=m.instanceMatrix.count,g=m.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const gs=g.boundingSphere;if(!gs||!(gs.radius>=0))return false;
  let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9,sc=0,k=0;for(let i=0;i<n;i++){const o=i*16,x=a[o+12],y=a[o+13],z=a[o+14];if(x===0&&y===0&&z===0)continue;k++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;const s=Math.max(a[o]*a[o]+a[o+1]*a[o+1]+a[o+2]*a[o+2],a[o+4]*a[o+4]+a[o+5]*a[o+5]+a[o+6]*a[o+6],a[o+8]*a[o+8]+a[o+9]*a[o+9]+a[o+10]*a[o+10]);if(s>sc)sc=s}
  if(!k)return false;const c=new T.Vector3((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),r=Math.hypot(x1-x0,y1-y0,z1-z0)/2+(gs.center.length()+gs.radius)*Math.sqrt(sc)+1;
  m.boundingSphere=new T.Sphere(c,r);return r<700}
 /* past the far edge of the fog a crowd is the colour of the fog anyway: put it on a layer the camera does not draw */
 hide(){const c=this.v.cam,F=this.v.s.fog;if(!F||!this.list)return;const L=F.far+12,p=c.position;for(const m of this.list){const e=this.seen.get(m);if(!e||!e.on)continue;const s=m.boundingSphere,far=Math.hypot(s.center.x-p.x,s.center.y-p.y,s.center.z-p.z)-s.radius>L;if(far&&!e.hid){e.hid=1;e.mask=m.layers.mask;m.layers.set(31)}else if(!far&&e.hid){e.hid=0;m.layers.mask=e.mask}}}
 tick(){const t=performance.now();if(t>(this.nh||0)){this.nh=t+400;this.hide()}if(t<this.next)return;this.next=t+1500;const early=t-this.t0<6000;
  if(!this.list||t>this.relist){this.relist=t+9000;this.list=[];this.v.s.traverse(m=>{if(m.isInstancedMesh)this.list.push(m)})}
  this.list.forEach(m=>{let e=this.seen.get(m);const ver=m.instanceMatrix.version;
   if(!e){this.seen.set(m,{ver,moves:0,on:false});return}
   if(ver!==e.ver){e.ver=ver;e.moves++;if(e.on&&e.moves>6){m.frustumCulled=false;e.on=false;e.gone=1}else if(e.on&&!this.fit(m)){m.frustumCulled=false;e.on=false}if(!e.on&&e.hid){e.hid=0;m.layers.mask=e.mask}return}
   if(e.on||e.gone||early||e.moves>2||m.instanceMatrix.usage===T.DynamicDrawUsage||m.skeleton)return;
   if(m.instanceMatrix.count<4||!this.fit(m))return;m.frustumCulled=true;e.on=true});
  this.ms=performance.now()-t}
 /* for the test page */
 stats(){let a=0,b=0,h=0;for(const [,e] of this.seen){a++;if(e.on)b++;if(e.hid)h++}return{crowds:a,boxed:b,fogged:h,ms:+this.ms.toFixed(1)}}}
