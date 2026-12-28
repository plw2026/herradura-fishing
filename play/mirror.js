// ?warVisuals=1, WAR, High only: the river shows what stands over it. The land is drawn a second time, upside down from under the water, at half size,
// and the water picks its reflection from that picture, shaken by its own ripples. Below High the river keeps its cheap sky reflection.
import {T} from './kit.js?v=p87';
const N=new T.Vector3(0,1,0),P=new T.Vector3(),C=new T.Vector3(),V=new T.Vector3(),L=new T.Vector3(),U=new T.Vector3(),R=new T.Matrix4(),plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4();
export class Mirror{
 constructor(v,y){this.v=v;this.y=y;this.cam=new T.PerspectiveCamera();this.rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
  this.u={rfl:{value:this.rt.texture},rfm:{value:new T.Matrix4()},rfo:{value:0}};this.hide=[]}
 // near the river only: points of the river within reach of what the camera sees
 near(cam){const v=this.v,R0=v.w.river;if(!R0)return false;const f=v.f,r=Math.max(60,v.zoom*2.4);for(let i=0;i<R0.length;i+=2){const p=R0[i];if(Math.abs(p[0]-f.x)<r&&Math.abs(p[1]-f.z)<r)return true}return false}
 draw(cam){const v=this.v,r=v.r,u=this.u;if(!this.near(cam)){u.rfo.value=0;return}
  cam.updateMatrixWorld();C.setFromMatrixPosition(cam.matrixWorld);P.set(C.x,this.y,C.z);if(C.y<=this.y+.05){u.rfo.value=0;return}
  const b=r.getDrawingBufferSize(V),W=Math.max(8,b.x>>1),H=Math.max(8,b.y>>1);if(this.rt.width!==W||this.rt.height!==H)this.rt.setSize(W,H);
  const m=this.cam;R.extractRotation(cam.matrixWorld);
  V.subVectors(P,C).reflect(N).negate().add(P);m.position.copy(V);
  L.set(0,0,-1).applyMatrix4(R).add(C);L.subVectors(P,L).reflect(N).negate().add(P);
  U.set(0,1,0).applyMatrix4(R).reflect(N);m.up.copy(U);m.lookAt(L);m.far=cam.far;m.near=cam.near;m.updateMatrixWorld();m.projectionMatrix.copy(cam.projectionMatrix);
  // the picture as the water will read it
  u.rfm.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
  // nothing under the water: tilt the near side of the view onto the water's face
  plane.setFromNormalAndCoplanarPoint(N,P).applyMatrix4(m.matrixWorldInverse);clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);const e=m.projectionMatrix.elements;
  q.x=(Math.sign(clip.x)+e[8])/e[0];q.y=(Math.sign(clip.y)+e[9])/e[5];q.z=-1;q.w=(1+e[10])/e[14];clip.multiplyScalar(2/clip.dot(q));e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1-.003;e[14]=clip.w;
  const vis=this.hide.map(o=>o.visible);for(const o of this.hide)o.visible=false;const su=r.shadowMap.autoUpdate,rt0=r.getRenderTarget(),ac=r.autoClear;r.shadowMap.autoUpdate=false;r.autoClear=true;
  try{r.setRenderTarget(this.rt);r.clear();r.render(v.s,m)}finally{r.setRenderTarget(rt0);r.shadowMap.autoUpdate=su;r.autoClear=ac;this.hide.forEach((o,i)=>o.visible=vis[i])}
  u.rfo.value=1}
 dispose(){this.rt.dispose()}}
