// The camera's film: light that glows, soft contrast, colour of the hour. Falls back to the plain picture on old phones.
import * as T from '../vendor/three.module.js';
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const GRADE={ // exposure, bloom threshold, bloom amount, saturation, contrast, shadows, highlights, vignette
 day:[1.09,1.8,.43,.94,1.09,[.90,1.01,1.09],[1.055,1.015,.955],.26],dusk:[1.14,1.68,.57,.93,1.07,[.85,.98,1.16],[1.06,1.0,.93],.3],night:[1.42,1.20,.65,.85,1.05,[.92,.98,1.1],[1.05,1.02,.95],.36],storm:[1.04,1.65,.52,.79,1.09,[.96,.99,1.04],[1.0,1.0,1.0],.32]};
export class Post{
 constructor(R,light,desert,quality){this.R=R;this.on=true;const g=GRADE[light]||GRADE.day;this.s=new T.Scene();this.c=new T.OrthographicCamera(-1,1,1,-1,0,1);this.q=new T.Mesh(new T.PlaneGeometry(2,2),null);this.q.frustumCulled=false;this.s.add(this.q);
  const o={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false};this.main=new T.WebGLRenderTarget(4,4,{...o,depthBuffer:true,samples:4,depthTexture:quality>1?new T.DepthTexture(4,4):null});this.b=[0,1,2,3].map(()=>new T.WebGLRenderTarget(4,4,o));
  const mk=(f,u,x={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 u;uniform sampler2D t;uniform vec2 px;'+f,uniforms:{t:{value:null},px:{value:new T.Vector2()},...u},depthTest:false,depthWrite:false,toneMapped:false,...x});
  this.bright=mk('uniform float th;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);vec3 s=min(texture2D(t,u+o*px).rgb,vec3(24.));float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(th,th*1.7,l)/(1.+l*.12);}gl_FragColor=vec4(c*.25,1.);}',{th:{value:g[1]*(desert&&light==='day'?1.15:1)}});
  this.down=mk('void main(){vec3 c=texture2D(t,u).rgb*4.;c+=texture2D(t,u+px*vec2(1.,1.)).rgb+texture2D(t,u+px*vec2(-1.,1.)).rgb+texture2D(t,u+px*vec2(1.,-1.)).rgb+texture2D(t,u-px).rgb;gl_FragColor=vec4(c/8.,1.);}',{});
  this.up=mk('void main(){vec3 c=vec3(0.);c+=texture2D(t,u+px*vec2(-2.,0.)).rgb+texture2D(t,u+px*vec2(2.,0.)).rgb+texture2D(t,u+px*vec2(0.,2.)).rgb+texture2D(t,u+px*vec2(0.,-2.)).rgb;c+=2.*(texture2D(t,u+px*vec2(1.,1.)).rgb+texture2D(t,u+px*vec2(-1.,1.)).rgb+texture2D(t,u+px*vec2(1.,-1.)).rgb+texture2D(t,u-px).rgb);gl_FragColor=vec4(c/12.,1.);}',{},{blending:T.AdditiveBlending,transparent:true});
  this.end=mk(`uniform sampler2D bl;uniform float ex,ba,sa,co,vi,tm,hit;uniform vec3 sh,hi;
   vec3 rrt(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
   vec3 aces(vec3 c){const mat3 A=mat3(vec3(.59719,.07600,.02840),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777));const mat3 B=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602));return clamp(B*rrt(A*(c*ex/.6)),0.,1.);}
   // Limit sharpening around highlights. Pair opposite depth samples to cancel flat slopes.
   ${quality>1?`uniform sampler2D sceneZ;uniform vec2 rangeZ;
   float eye(vec2 uv){
    float z=texture2D(sceneZ,uv).r;
    return rangeZ.x/(1.-z*(1.-rangeZ.x/rangeZ.y));
   }
   float occlusion(vec2 o,float center){
    vec2 delta=(center-vec2(eye(u+o),eye(u-o)))/center;
    vec2 rise=clamp(delta*155.,-1.,1.)*(1.-smoothstep(.022,.061,abs(delta)));
    return max(0.,rise.x+rise.y-.115);
   }
   float ambient(){
    float z=eye(u);vec2 r=px*clamp(1./(px.y*z),2.,9.);
    float shade=occlusion(r*vec2(.46,0.),z)+occlusion(r*vec2(0.,.46),z)
     +occlusion(r*vec2(.78,.78),z)+occlusion(r*vec2(.78,-.78),z);
    return 1.-min(.36,shade*.095);
   }`:'float ambient(){return 1.;}'}
   void main(){
    vec3 center=texture2D(t,u).rgb;
    vec3 avg=.25*(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb
     +texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb);
    vec3 c=(center+clamp((center-avg)*.29,-.105*center,.12*center))*ambient()+texture2D(bl,u).rgb*ba;c=aces(max(c,0.));c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
   float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sa);c*=mix(sh,hi,smoothstep(.1,.85,l));c=(c-.5)*co+.5;
   // Soft film toe retains detail inside deep shadows.
   c+=vec3(.043,.059,.071)*(1.-smoothstep(.015,.40,l));vec2 q=u-.5;float v=1.-vi*smoothstep(.12,.62,dot(q,q)*1.5);c*=v;c=mix(c,vec3(c.r*.9+.12,c.g*.4,c.b*.36),hit*smoothstep(.1,.5,dot(q,q)));
   float n=fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9898,78.233)))*43758.5453);c+=(n-.5)*.011;gl_FragColor=vec4(c,1.);}`,{sceneZ:{value:this.main.depthTexture},rangeZ:{value:new T.Vector2()},bl:{value:null},ex:{value:g[0]},ba:{value:g[2]},sa:{value:g[3]},co:{value:g[4]},vi:{value:g[7]},sh:{value:new T.Vector3(...g[5])},hi:{value:new T.Vector3(...g[6])},tm:{value:0},hit:{value:0}})}
 size(w,h,d){const W=Math.max(8,Math.round(w*d)),H=Math.max(8,Math.round(h*d));this.main.setSize(W,H);let a=W>>2,b=H>>2;for(const t of this.b){t.setSize(Math.max(2,a),Math.max(2,b));a>>=1;b>>=1}}
 pass(m,src,dst){m.uniforms.t.value=src.texture;m.uniforms.px.value.set(1/src.width,1/src.height);this.q.material=m;this.R.setRenderTarget(dst);this.R.render(this.s,this.c)}
 render(scene,cam,time){const R=this.R,ac=R.autoClear;R.setRenderTarget(this.main);if(!this.n){const g=R.getContext();if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){R.setRenderTarget(null);return false}}R.render(scene,cam);const si=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;const calls=R.info.render.calls,tri=R.info.render.triangles;this.pass(this.bright,this.main,this.b[0]);for(let i=1;i<4;i++)this.pass(this.down,this.b[i-1],this.b[i]);R.autoClear=false;for(let i=3;i>0;i--)this.pass(this.up,this.b[i],this.b[i-1]);R.autoClear=ac;this.end.uniforms.rangeZ.value.set(cam.near,cam.far);this.end.uniforms.bl.value=this.b[0].texture;this.end.uniforms.tm.value=time%7;this.pass(this.end,this.main,null);R.shadowMap.autoUpdate=si;this.calls=calls;this.tri=tri;
  // a phone that cannot do this kind of picture shows pure black: notice it in the first frames and step back
  if((this.n=(this.n||0)+1)===3){const g=R.getContext(),p=new Uint8Array(4);let lit=0;for(const [x,y] of [[.5,.5],[.3,.4],[.7,.6],[.4,.7],[.6,.3]]){g.readPixels(g.drawingBufferWidth*x|0,g.drawingBufferHeight*y|0,1,1,g.RGBA,g.UNSIGNED_BYTE,p);lit+=p[0]+p[1]+p[2]}if(!lit)return false}return true}
 dispose(){this.main.dispose();for(const t of this.b)t.dispose();for(const m of [this.bright,this.down,this.up,this.end])m.dispose()}}
