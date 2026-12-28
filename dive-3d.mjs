/* Bathymetric relief from the same georeferenced depth and coast grid as the 2D fishing map. */
import * as T from './vendor/three.module.js';
const S = window.KWSea, tr = (en, es) => document.documentElement.lang === 'es' ? es : en, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SIZE = 10, SPAN = [.5,1,4,20,73].map(h=>[null,h,h*2+' km',h*2+' km']);
const ui=window.SeaUI;
const distKm=(a,b)=>Math.hypot((a.lon-b.lon)*109.6,(a.lat-b.lat)*111.2);
const units = d=>esc(ui.depthVal(d,ui.feet()));
let V = null;
const hex = c => new T.Color(c).convertLinearToSRGB(); // colours exactly as written, without the library's conversion
function backdrop() { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const k = c.getContext('2d'), g = k.createLinearGradient(0, 0, 0, 256); for (const [o, v] of [[0,'#03121c'],[.30,'#123641'],[.52,'#154551'],[1,'#041924']]) g.addColorStop(o, v); k.fillStyle = g; k.fillRect(0, 0, 4, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; return t; }
const IC = { x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7c2.300 0 2.300 1.800 4.500 1.800S9.800 7 12 7s2.300 1.800 4.500 1.800S18.800 7 21 7M12 11v9M8 16l4 4 4-4"/></svg>', up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5c2.300 0 2.300 1.800 4.500 1.800S9.800 5 12 5s2.300 1.800 4.500 1.800S18.800 5 21 5M12 20v-9M8 15l4-4 4 4"/></svg>' };

function tex(data, w, h, type, img) { const t = img ? new T.Texture(img) : new T.DataTexture(data, w, h, T.RedFormat, type); if (img) t.flipY = false; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.minFilter = img ? T.LinearMipmapLinearFilter : T.LinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = !!img; t.colorSpace = T.NoColorSpace; t.unpackAlignment = 1; t.needsUpdate = true; return t; }

class View {
  constructor(box, lat, lon) {
    this.box = box; this.lat = lat; this.lon = lon;this.frame=window.KWTrips?.surveyFrame(); this.t = 0; this.keys = new Map(); this.yaw = 0; this.trueScale = false; this.pitch = .72; this.dist = 15; this.goal = null; this.focus = new T.Vector3(); this.idle = 0; this.sunk = 0;
    const r = this.r = new T.WebGLRenderer({ canvas: box.querySelector('canvas'), antialias: true, alpha: false, powerPreference: 'default' }); r.setPixelRatio(Math.min(devicePixelRatio || 1, 2,Math.sqrt(1800000/(innerWidth*innerHeight)))); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping;
    this.s = new T.Scene(); this.c = new T.PerspectiveCamera(38, 1, .03, 120); this.air = backdrop(); this.deepC = new T.Color(); this.s.background = this.air;
    this.u = { limits:{value:new T.Vector2(0,1)}, gap:{value:1}, D: { value: null }, C: { value: tex(S.coast, S.cw, S.ch, T.UnsignedByteType) }, L: { value: tex(new Uint8Array([128]), 1, 1, T.UnsignedByteType) }, t: { value: 0 }, sun: { value: new T.Vector3(-.5, .74, -.45).normalize() }, eye: { value: new T.Vector3() }, under: { value: 0 }, vs: { value: 1 }, fogC: { value: hex('#0d5f80') }, lines: { value: 1 } };
    // There is no need to upload the full regional depth texture for a
    // local inspection. Vertex heights come directly from the shared grid.
    Object.assign(this.u,{halfHeight:{value:-1},radius:{value:0},mark:{value:new T.Vector2()},depthBand:{value:12},regional:{value:0},traffic:{value:new T.Vector4()},spanXY:{value:new T.Vector4()}});
    this.u.sun.value.set(-.56,.62,-.49).normalize();
    this.u.fogC.value=hex('#0a3b4b');
    this.mats(); this.world = new T.Group(); this.s.add(this.world); this.dust(); this.input(); this.size(); this.ro = new ResizeObserver(() => this.size()); this.ro.observe(box);
  }
  mats() {
    const U = this.u, V0 = 'varying vec2 vU;varying vec3 vP,vN;void main(){vU=uv;vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
    const fog = 'vec3 haze(vec3 c){float f=distance(vP,eye);return mix(c,fogC,under*(1.-exp(-f*.20)));}';
    this.land=new T.ShaderMaterial({uniforms:U,vertexShader:'attribute float ao; varying float vAO;'+V0.replace('vU=uv;','vU=uv;vAO=ao;'),fragmentShader:`
precision highp float;
varying vec2 vU; varying vec3 vP,vN;
varying float vAO;
uniform sampler2D C;
uniform float under,vs,lines,gap,datum,halfHeight,radius,depthBand,regional;
uniform vec2 limits,mark;
uniform vec3 sun,eye,fogC;
uniform vec4 traffic;
uniform vec4 spanXY;
float stroke(float x,float w){ return 1.-smoothstep(max(0.,w-.55),w+.55,abs(x)/max(.0001,fwidth(x))); }
float grain(vec2 p){vec3 s=fract(vec3(p.xyx)*.1031); s+=dot(s,s.yzx+33.33); return fract((s.x+s.y)*s.z);}
void main(){
 float coast=(texture2D(C,vU).r*255.-128.)*8.;
 float d=max(0.,-vP.y/vs);
 float a=clamp((d-limits.x)/max(1.,limits.y-limits.x),0.,1.);
 vec3 n=normalize(vN);
 // Warm bathymetric highlights, cool shadow. Only actual grid samples
 // change the geometry. Ambient occlusion is calculated on the grid.
 vec3 col=mix(vec3(.84,.76,.584),vec3(.34,.605,.59),smoothstep(.06,.39,a));
 col=mix(col,vec3(.105,.318,.38),smoothstep(.32,.72,a));
 col=mix(col,vec3(.036,.116,.18),smoothstep(.67,1.,a));
 vec3 land=mix(vec3(.14,.306,.247),vec3(.55,.59,.413),1.-smoothstep(0.,190.,abs(coast)));
 col=mix(land,col,smoothstep(-4.,6.,coast));
 float lit=dot(n,sun), bounce=dot(n,normalize(vec3(.65,.19,.76)));
 col*=.34+max(0.,lit)*.87+vec3(.045,.125,.17)*max(0.,bounce);
 col*=clamp(1.-vAO*.76,.38,1.18);
 float slope=1.-clamp(n.y,.0,1.);
 col+=vec3(.15,.16,.135)*smoothstep(.08,.58,slope)*max(.0,lit);
 float rim=pow(1.-abs(dot(n,normalize(eye-vP))),3.);
 col+=vec3(.055,.092,.106)*rim;
 // Meter contours. Fade dense contours at distance, avoid banding on flats.
 float dominant=gap*5.;
 float major=stroke(d-floor(d/dominant+.5)*dominant,.66);
 float minor=stroke(d-floor(d/gap+.5)*gap,.41);
 float canShow=step(.0007,fwidth(d))*(1.-smoothstep(.15,.5,fwidth(d)/gap))*step(.1,d);
 col=mix(col,vec3(.76,.9,.88),canShow*max(major*.35,minor*.16)*lines*(1.-under*.8));
 if(halfHeight>0.){
   float focus=1.-smoothstep(radius*.86,radius,distance(vP.xz,mark));
   float edge=stroke(d-halfHeight,1.15)*step(.0007,fwidth(d));
   col=mix(col,vec3(.99,.80,.46),focus*edge*.94*(1.-under));
 }
 if(regional>.5){
   vec2 pt=spanXY.xy+vP.xz*spanXY.zw;
   vec2 along=traffic.zw-traffic.xy;
   float progress=dot(pt-traffic.xy,along)/dot(along,along);
   float lane=length(pt-(traffic.xy+progress*along));
   if(progress>=0.&&progress<=1.&&lane<2.78){
     float border=stroke(lane-2.77,1.)+stroke(lane-.926,.8);
     col=mix(col,vec3(.98,.51,.65),min(.72,(lane<.926?.35:.15)+border*.45));
   }
 }
 col+=vec3((grain(gl_FragCoord.xy)-.5)*.017);
 float fog=1.-exp(-max(0.,distance(eye,vP)-depthBand)*.125);
 col=mix(col,vec3(.036,.153,.200),fog*.92);
 col=mix(col,fogC,under*(1.-exp(-distance(eye,vP)*.15)));
 gl_FragColor=vec4(col,1.);
}
`});
    this.side = new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, vertexShader: V0, fragmentShader: 'precision highp float;varying vec2 vU;varying vec3 vP,vN;uniform float t,under;uniform vec3 sun,eye,fogC;' + S.glsl + fog + 'void main(){float y=vU.y;vec3 c=mix(vec3(.09,.27,.34),vec3(.023,.082,.15),y);c=mix(vec3(.85,.74,.52),c,smoothstep(0.,.025,y));gl_FragColor=vec4(haze(c),1.);}' });
    this.wall = new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, transparent: true, depthWrite: false, vertexShader: V0, fragmentShader: 'precision highp float;varying vec2 vU;varying vec3 vP,vN;uniform float t,under;uniform vec3 eye;void main(){float y=vU.y;vec3 c=mix(vec3(.38,.86,.90),vec3(.03,.22,.48),smoothstep(0.,1.6,y));float e=smoothstep(.03,.0,y);gl_FragColor=vec4(c+e*.35,mix(.34,.60,smoothstep(0.,1.4,y))*(1.-under));}' });
    this.water = new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, transparent: true, depthWrite: false, vertexShader: V0, fragmentShader: 'precision highp float;varying vec2 vU;varying vec3 vP,vN;uniform sampler2D C;uniform float t,under;uniform vec3 sun,eye,fogC;' + S.glsl + fog + `
float w(vec2 p){return sin(dot(p,vec2(2.6,2.3))+t*1.3+ns(p*1.2)*4.)*.5+sin(dot(p,vec2(-1.8,4.4))+t*1.8+ns(p*1.7)*4.)*.34+sin(dot(p,vec2(7.4,-2.9))-t*2.3+ns(p*2.6)*3.)*.2;}
void main(){float c=(texture2D(C,vU).r*255.-128.)*8.;if(c<0.)discard;vec2 p=vP.xz*1.5;float e=.05,h=w(p);vec3 n=normalize(vec3(h-w(p+vec2(e,0.)),e*9.,h-w(p+vec2(0.,e))));vec3 v=normalize(eye-vP);if(v.y<0.)n=-n;float f=pow(1.-max(dot(n,v),0.),3.);vec3 rf=reflect(-v,n);float sp=pow(max(dot(rf,sun),0.),240.);
 vec3 sky=mix(vec3(.45,.78,.90),vec3(.80,.94,.98),max(rf.y,0.));vec3 col=mix(vec3(.16,.70,.80),sky,.12+f*.75)+sp*vec3(.7,.68,.6);float fo=(1.-smoothstep(10.,90.+50.*sin(t*.9+ns(p)*6.),c))*smoothstep(.3,.7,ns(p*9.+t*.3)+.25);col=mix(col,vec3(1.),fo*.7);float a=.13+f*.42+sp*.35+fo*.5+.05*h;
 if(under>.5){col=mix(vec3(.25,.75,.85),vec3(.85,1.,1.),smoothstep(.2,.9,h*.5+.5));a=.75;}gl_FragColor=vec4(haze(col),clamp(a,0.,.95));}` });
  }
  /* the block: bottom, cut sides and water */
  build(k) {
    this.span=k;this.idle=0;this.peak=ui.peakAt(this.lat,this.lon);
    const F=this.frame,wide=k===3&&F&&distKm(F.home,F.dest)<113;
    const centre=wide?{lat:(F.home.lat+F.dest.lat)/2,lon:(F.home.lon+F.dest.lon)/2}:k===4&&F?F.home:{lat:this.lat,lon:this.lon};
    const half=wide?Math.max(5,distKm(F.home,F.dest)*.72):SPAN[k][1];
    const N=[76,104,160,254,284][k],cz=Math.cos(centre.lat*Math.PI/180),dLa=half/111.2,dLo=half/(111.32*cz),B=S.BOX;
    const la0=Math.min(B.n-dLa,Math.max(B.s+dLa,centre.lat)),lo0=Math.min(B.e-dLo,Math.max(B.w+dLo,centre.lon));
    this.la0=la0;this.lo0=lo0;this.dLa=dLa;this.dLo=dLo;
    const n1 = N + 1, dep = new Float32Array(n1 * n1), sh = new Float32Array(n1 * n1), uv = new Float32Array(n1 * n1 * 2); let mx = 0, mn = Infinity; for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) { const la = la0 + dLa * (1 - 2 * j / N), lo = lo0 + dLo * (2 * i / N - 1), q = S.at(la, lo) || { d: 0, shore: 0 }, o = j * n1 + i, w = S.uv(la, lo); dep[o] = q.d; sh[o] = q.shore; uv[o * 2] = w[0]; uv[o * 2 + 1] = w[1]; if (q.d > mx) mx = q.d; if(q.d>0&&q.d<mn)mn=q.d; }
    // A summit is a measured feature of the grid, never a synthetic rock model.

    if(!Number.isFinite(mn))mn=0;
    mx=Math.max(mx,mn+1);
    let low=mn,high=mx;
    if(this.peak&&k<2){
      low=Math.max(mn,this.peak.top-this.peak.rise*.12);
      high=Math.min(mx,this.peak.rim+this.peak.rise*.62);
    }else if(k>=2){
      const a=Array.from(dep).filter(x=>x>0).sort((a,b)=>a-b);
      if(a.length>10){low=a[Math.floor(a.length*.013)];high=Math.max(low+3,a[Math.floor(a.length*.93)]);}
    }
    const step=[1,2,5,10,20,50,100,200,500,1000].find(s=>s>=(high-low)/14)||1000;
    this.u.limits.value.set(low,Math.max(low+1,high));this.u.gap.value=step;
    this.box.querySelector('.dvKey').innerHTML='<span>'+units(low)+'</span><i></i><span>'+units(high)+'</span>';
    const real=SIZE/(half*2000);
    const extra=this.peak&&k<2?Math.min(10,1.10/Math.max(.001,this.peak.rise*real)):Math.min(24,2.6/(Math.max(2,high-low)*real));
    const ex=Math.max(1,Math.min(extra,11/(mx*real)));
    this.ex=this.trueScale?1:Math.round(ex*2)/2;
    const vs=real*this.ex;this.vs=this.u.vs.value=vs;this.floor=-mx*vs-.55;
    const Y = o => dep[o] > 0 ? -dep[o] * vs : .005; this.world.children.slice().forEach(m => { this.world.remove(m); m.traverse(o => { o.geometry?.dispose(); if(o.isInstancedMesh)o.dispose(); }); }); this.labels = []; this.box.querySelector('.dvLabels').innerHTML = '';
    const p = new Float32Array(n1 * n1 * 3); for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) { const o = j * n1 + i; p[o * 3] = (i / N - .5) * SIZE; p[o * 3 + 1] = Y(o); p[o * 3 + 2] = (j / N - .5) * SIZE; } const ix = new Uint32Array(N * N * 6); for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * n1 + i, b = a + 1, c = a + n1, d = c + 1; ix[q++] = a; ix[q++] = c; ix[q++] = b; ix[q++] = b; ix[q++] = c; ix[q++] = d; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(ix, 1)); g.computeVertexNormals();     // Multi-scale self shading from sampled neighbouring depths.
    const ao=new Float32Array(n1*n1),weight=vs/(SIZE/N);
    for(let j=1;j<N;j++)for(let i=1;i<N;i++){
     const o=i+j*n1;if(!dep[o])continue;
     let shade=0;
     for(let k=1;k<=16;k*=4){
       const l=Math.min(i,k),r=Math.min(N-i,k),t=Math.min(j,k)*n1,b=Math.min(N-j,k)*n1;
       const mean=(dep[o-l]+dep[o+r]+dep[o-t]+dep[o+b])*.25;
       shade+=Math.max(-.3,Math.min(.65,(dep[o]-mean)*weight/k));
     }
     ao[o]=shade*.57;
    }
    g.setAttribute('ao',new T.BufferAttribute(ao,1));
    const u=this.u,pk=this.peak;
    const px=this.xyz(this.lat,this.lon);
    u.mark.value.set(px[0],px[2]);
    u.radius.value=pk?Math.min(3.8,pk.radius*.93*real):0;
    u.halfHeight.value=pk&&window.KWTrips?.shape(pk)?.ring.length&&half<=4?(pk.top+pk.rim)*.5:-1;
    u.regional.value=k>=3?1:0;
    const vlat=111.2,vlon=109.6;
    u.spanXY.value.set((lo0+84.8)*vlon,(la0-9.75)*vlat,dLo*vlon/5,-dLa*vlat/5);
    const lanes=this.frame?.lanes;
    if(lanes){
      const p=(a,b,d)=>((lanes[a][1]+lanes[b][1])*.5+84.8)*vlon;
      const q=(a,b)=>((lanes[a][0]+lanes[b][0])*.5-9.75)*vlat;
      u.traffic.value.set(p(4,7),q(4,7),p(5,6),q(5,6));
    }

    this.surface=new T.Mesh(g,this.land);this.world.add(this.surface); this.p = p; this.N = N;
    const strip = (top, bot, mat, order, skip) => { const P = [], U = [], Q = [], M = []; for (const e of [0, 1, 2, 3]) { const nx = [0, 1, 0, -1][e], nz = [1, 0, -1, 0][e]; for (let i = 0; i <= N; i++) { const o = e === 0 ? N * n1 + i : e === 1 ? (N - i) * n1 + N : e === 2 ? N - i : i * n1, x = p[o * 3], z = p[o * 3 + 2], y = p[o * 3 + 1], a = top(y), b = bot(y), n = P.length / 3; P.push(x, a, z, x, b, z); Q.push(nx, 0, nz, nx, 0, nz); U.push(0, mat === this.wall ? 0 : 0, 0, mat === this.wall ? a - b : 1); if (i && !(skip && skip(y) && skip(P[n * 3 - 2]))) M.push(n - 2, n - 1, n, n, n - 1, n + 1); } } const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(P, 3)); h.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); h.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); h.setIndex(M); const m = new T.Mesh(h, mat); m.renderOrder = order; this.world.add(m); };
    strip(y => y, () => this.floor, this.side, 0); strip(() => 0, y => Math.min(0, y), this.wall, 2);
    const w = new T.PlaneGeometry(SIZE, SIZE); w.rotateX(-Math.PI / 2); const a = S.uv(la0 + dLa, lo0 - dLo), b = S.uv(la0 - dLa, lo0 + dLo), wu = w.attributes.uv; for (let i = 0; i < 4; i++) wu.setXY(i, wu.getX(i) > .5 ? b[0] : a[0], wu.getY(i) > .5 ? a[1] : b[1]); const wm = new T.Mesh(w, this.water); wm.renderOrder = 3; this.world.add(wm);
    this.goalD=this.goalP=null;this.marks(half);
    if(this.sunk)this.dive(true);
    else{
     this.dist=this.far();this.pitch=k>=3?1.14:k===2?.85:.63;
     this.goalF=new T.Vector3(0,this.low(),0);this.focus.copy(this.goalF);
    }
    this.layout();
    const scale = this.ex===1 ? tr('True scale 1:1','Escala real 1:1') : tr('Vertical relief ×','Relieve vertical ×')+this.ex;
    this.box.querySelector('.dvScale').textContent=scale;
    this.box.querySelector('.dvReal').textContent=this.trueScale?tr('Boost relief','Ampliar relieve'):tr('True scale','Escala real');
    this.box.querySelector('.dvReal').setAttribute('aria-pressed',String(this.trueScale));
    const surveyed=S.at(this.lat,this.lon)?.known>.95;
    this.box.querySelector('.dvEx').textContent=tr('Modeled bottom · No live sonar','Relieve estimado · Sin sonar en vivo');
    this.box.querySelectorAll('[data-span]').forEach(b => b.classList.toggle('on', +b.dataset.span === k));
  }
  xyz(la, lo) { const x = (lo - this.lo0) / this.dLo / 2 * SIZE, z = -(la - this.la0) / this.dLa / 2 * SIZE, q = S.at(la, lo); return [x, q && q.d ? -q.d * this.vs : .05, z]; }
  inside(la, lo) { return Math.abs(la - this.la0) < this.dLa * .97 && Math.abs(lo - this.lo0) < this.dLo * .97; }
  ground(x, z) { const N = this.N, i = Math.min(N, Math.max(0, Math.round((x / SIZE + .5) * N))), j = Math.min(N, Math.max(0, Math.round((z / SIZE + .5) * N))); return this.p[(j * (N + 1) + i) * 3 + 1]; }
  label(html, pos, cls, prio) { const e = document.createElement('div'); e.className = 'dvL ' + (cls || ''); e.innerHTML = html; this.box.querySelector('.dvLabels').appendChild(e); this.labels.push({ e, p: new T.Vector3(...pos), prio: prio || 0 }); }
  marks(half) {
    const lam=c=>this['m'+c] ||= new T.MeshBasicMaterial({color:hex(c)});
    const point=(x,y,z,c,sz)=>{
      const dot=new T.Mesh(new T.SphereGeometry(sz,12,8),lam(c));
      dot.position.set(x,y,z);this.world.add(dot);return dot;
    };
    this.lineM=this.dotM=this.boat=null;
    const [x,y,z]=this.xyz(this.lat,this.lon),pk=this.peak,wide=this.span>=3;
    if(this.inside(this.lat,this.lon)){
      this.dotM=point(x,y+.018,z,'#ffe1a6',.052);
      const latlon=atBoat(this.lat,this.lon);
      this.label((wide&&pk?esc(ui.peakName(pk))+' · ':'')+(latlon?'GPS · ':'')+'≈'+units(pk?.top||S.at(this.lat,this.lon).d),[x,y,z],'pt',12);
      if(pk&&!wide){
        const sh=window.KWTrips?.shape(pk);
        if(sh?.width&&half<2){
          const dy=-sh.lim*this.vs+.007;
          const rate=SIZE/(half*2000);
          const va=new T.Vector3(x-rate*sh.left,dy,z),vb=new T.Vector3(x+rate*sh.right,dy,z);
          for(const v of [va,vb])point(v.x,v.y,v.z,'#ffe8aa',.026);
        }
      }
    }
    const important=new Set(this.frame?.pk.map(q=>q.no)||[]);
    if(S.fine)for(const p of ui.peaks){
      if(!this.inside(p.lat,p.lon)||pk?.no===p.no)continue;
      const at=this.xyz(p.lat,p.lon);
      point(at[0],at[1]+.018,at[2],'#ffe1a9',wide?.043:.037);
      if(wide&&!important.has(p.no)&&this.span!==4)continue;
      const tag=esc(ui.peakName(p))+' · ↑'+units(p.rise);
      this.label(tag,at,'summit',important.has(p.no)?10:6);
      const l=this.labels.at(-1);l.action=()=>this.pick(p);
    }
    if(wide&&this.frame){
      for(const f of [this.frame.home,this.frame.dest])if(this.inside(f.lat,f.lon)){
        const v=this.xyz(f.lat,f.lon);
        point(...v,'#bafff2',.065);
        this.label(esc(f.id==='i10'?'Isla Tortuga':f.n||tr('Island','Isla')),v,'place',11);
      }
    }
    // Coast symbols are position references. Keep their geometry distinct
    // from measured relief. Saved marks retain the owner's labels.
    const rows=[...ui.marks().filter(f=>f.mine),...(this.frame?.rocks||ui.marks().filter(f=>!f.area&&!f.mine))];
    const inView=rows.filter(p=>this.inside(p.lat,p.lon));
    for(const mine of [true,false]){
      const list=inView.filter(f=>!!f.mine===mine);if(!list.length)continue;
      const inst=new T.InstancedMesh(new T.SphereGeometry(1,8,6),lam(mine?'#75e5cd':'#fe9a79'),list.length);
      const o=new T.Object3D();
      list.forEach((f,i)=>{
        const at=this.xyz(f.lat,f.lon);at[1]+=.024;
        o.position.set(...at);o.scale.setScalar(wide?.027:.04);o.updateMatrix();inst.setMatrixAt(i,o.matrix);
        if(mine||!wide&&f.n&&(!f.poly||half<1.2))this.label(esc(f.n||ui.nameOf(f)),at,'rock',mine?8:3);
      });
      this.world.add(inst);
    }
    if(!wide)for(const a of [-.55,0,.55])for(const b of [-.52,0,.52]){
      if(!a&&!b)continue;
      const la=this.la0+a*this.dLa,lo=this.lo0+b*this.dLo,dep=S.at(la,lo)?.d;
      if(dep)this.label(units(dep),this.xyz(la,lo),'snd',1);
    }
    const f=ui.flowAt({lat:this.lat,lon:this.lon});
    if(!wide&&f?.d!=null&&!f.old){
      const vector=new T.Group();
      const shaft=new T.Mesh(new T.CylinderGeometry(.015,.015,.41,8),lam('#77ffd2'));
      const tip=new T.Mesh(new T.ConeGeometry(.06,.14,10),lam('#77ffd2'));
      shaft.rotation.x=tip.rotation.x=-Math.PI/2;shaft.position.z=-.4;tip.position.z=-.68;
      vector.add(shaft,tip);vector.position.set(x,.08,z);vector.rotation.y=-f.d*Math.PI/180;
      this.world.add(vector);this.vector=vector;
    }else this.vector=null;
  }
  pick(p){
    this.box.classList.remove('broad');
    this.lat=p.lat;this.lon=p.lon;this.yaw=.25;this.dive(false);
    this.build((p.radius||0)>750?1:0);updateDive(this.box,p.lat,p.lon);
  }
  probe(e){
    const rect=this.r.domElement.getBoundingClientRect();
    const x=e.clientX-rect.left,y=e.clientY-rect.top;
    const ray=new T.Raycaster();
    for(const l of this.labels)if(l.action&&l.e.style.opacity==='1'){
      const r=l.e.getBoundingClientRect();
      if(e.clientX>r.left-5&&e.clientX<r.right+5&&e.clientY>r.top-7&&e.clientY<r.bottom+7){l.action();return;}
    }
    ray.setFromCamera(new T.Vector2(2*x/rect.width-1,1-2*y/rect.height),this.c);
    const hit=ray.intersectObject(this.surface,false)[0];
    if(!hit)return;
    const p=hit.point;
    const lat=this.la0-p.z*this.dLa/5,lon=this.lo0+p.x*this.dLo/5;
    const q=S.at(lat,lon);
    if(!q?.d)return;
    const prev=this.labels.find(l=>l.test);if(prev){prev.e.remove();this.labels.splice(this.labels.indexOf(prev),1);}
    this.label('≈'+units(q.d)+' ›',this.xyz(lat,lon),'measured',15);
    const l=this.labels.at(-1);l.test=true;l.action=()=>this.pick({lat,lon});this.idle=0;
  }
  dust() { const n = 260, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = (Math.sin(i * 78.233) * 43758.5453 % 1) * 5; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); this.du = new T.Points(g, new T.PointsMaterial({ color: hex('#d5f6ff'), size: .018, transparent: true, opacity: .55, depthWrite: false })); this.du.visible = false; this.s.add(this.du); }
  dive(on) { this.sunk = on ? 1 : 0;  const b = this.box.querySelector('.dvDive'); b.innerHTML = on ? IC.up + tr('Go up', 'Subir') : IC.down + tr('Dive', 'Bucear'); const [x, y, z] = this.xyz(this.lat, this.lon); if (on) { this.goalF = new T.Vector3(x, Math.min(y + .22, -.12), z); this.goalD = 1.7; this.goalP = .2; } else { this.goalF = new T.Vector3(x * .25, this.low(), z * .25); this.goalD = this.far(); this.goalP = .66; } this.idle = 0; }
  input() {
    const el = this.r.domElement, P = this.keys; let last=null,origin=null; el.style.touchAction = 'none';
    this.on = { pointerdown: e => { origin=P.size===0?[e.clientX,e.clientY]:null;P.set(e.pointerId, [e.clientX, e.clientY]); try { el.setPointerCapture(e.pointerId); } catch (_) {} last = null; this.idle = 0; }, pointerup: e => {P.delete(e.pointerId);last=null;if(origin&&Math.hypot(e.clientX-origin[0],e.clientY-origin[1])<6)this.probe(e);origin=null;}, pointercancel: e => { P.delete(e.pointerId); last = null; }, wheel: e => { e.preventDefault(); this.zoom(Math.exp(e.deltaY * .0012)); },
      pointermove: e => { if(origin&&Math.hypot(e.clientX-origin[0],e.clientY-origin[1])>7)origin=null;const o = P.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; P.set(e.pointerId, [e.clientX, e.clientY]); this.idle = 0; if (P.size === 1) { this.yaw -= dx * .0062; this.pitch = Math.max(this.sunk ? -.25 : .12, Math.min(1.45, this.pitch + dy * .005)); this.goalP = null; } else { const v = [...P.values()], d = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]), m = [(v[0][0] + v[1][0]) / 2, (v[0][1] + v[1][1]) / 2]; if (last) { this.zoom(last[0] / Math.max(10, d)); const k = this.dist * .0016, a = m[0] - last[1], b = m[1] - last[2], c = Math.cos(this.yaw), s = Math.sin(this.yaw); this.goalF.x = Math.max(-5, Math.min(5, this.goalF.x - (a * c + b * s) * k)); this.goalF.z = Math.max(-5, Math.min(5, this.goalF.z - (-a * s + b * c) * k)); } last = [d, ...m]; } } };
    for (const k in this.on) el.addEventListener(k, this.on[k], { passive: false });
  }
  low(){
    if(this.span>=3)return -Math.min(1.6,this.u.limits.value.y*this.vs*.26);
    const dep=S.at(this.lat,this.lon)?.d||0;
    return -(dep+(this.peak?this.peak.rise*.36:0))*this.vs;
  }
  far(){
    const ratio=this.H/this.W;
    return this.span>=3?Math.max(15,ratio*11):Math.max(8.2,ratio*(this.peak?5.35:6.2));
  }
  zoom(f) { this.dist = Math.max(this.sunk ? .9 : 3, Math.min(Math.max(36,this.far()*1.35), this.dist * f)); this.goalD = null; this.idle = 0; }
  size() { const w = this.box.clientWidth, h = this.box.clientHeight; if (!w || !h) return; this.r.setSize(w, h, false); this.c.aspect = w / h; this.c.fov = w < h ? 46 : 38; this.c.updateProjectionMatrix(); const change=this.W&&((this.W<this.H)!==(w<h));this.W = w; this.H = h;if(change&&!this.sunk)this.dist=this.far();this.layout();this.idle=0; }
  step(dt) {
    this.t += dt; this.idle += dt; const e = 1 - Math.exp(-dt * 2.6); if (this.goalD) this.dist += (this.goalD - this.dist) * e; if (this.goalP != null) this.pitch += (this.goalP - this.pitch) * e; if (this.goalF) this.focus.lerp(this.goalF, e); 
    const c = this.c, cp = Math.cos(this.pitch); c.position.set(this.focus.x + Math.sin(this.yaw) * cp * this.dist, this.focus.y + Math.sin(this.pitch) * this.dist, this.focus.z + Math.cos(this.yaw) * cp * this.dist); const inB = Math.abs(c.position.x) < 5 && Math.abs(c.position.z) < 5; if (inB) { const g = this.ground(c.position.x, c.position.z) + .12; if (c.position.y < g) c.position.y = g; } if (this.sunk && this.dist < 5 && c.position.y > -.05 && this.focus.y < -.1) c.position.y = -.05; c.lookAt(this.focus);
    const un = inB && c.position.y < 0 ? 1 : 0; this.u.under.value += (un - this.u.under.value) * Math.min(1, dt * 7); this.u.eye.value.copy(c.position); this.u.t.value = this.t; this.s.background = this.u.under.value > .5 ? this.deepC.copy(this.u.fogC.value) : this.air; this.du.visible = un > 0; if (un) { this.du.position.copy(c.position); this.du.rotation.y = this.t * .02; }
    const bs = Math.min(1, Math.max(.05, this.dist / 17)); if (this.lineM) { this.lineM.scale.set(bs, 1, bs); this.dotM.scale.setScalar(bs); }
    if (this.boat) { this.boat.visible=atBoat(this.lat,this.lon);this.boat.scale.setScalar(.40 * bs); this.boat.position.y = .02 + Math.sin(this.t * 1.4) * .012; this.boat.rotation.set(Math.sin(this.t * 1.1) * .06, .6, Math.sin(this.t * 1.5) * .05); }
  }
  draw() { this.u.depthBand.value=this.dist-1.5;if(this.vector)this.vector.visible=this.water.visible;this.r.render(this.s,this.c); this.tags(); this.box.querySelector('.dvN i').style.transform='rotate('+this.yaw+'rad)'; }
  tags(){
    const v=new T.Vector3(),put=[];
    const wTop=this.topLimit||135,wBot=this.H-(this.botLimit||220);
    let small=0;
    for(const l of this.labels.sort((a,b)=>b.prio-a.prio)){
      v.copy(l.p).project(this.c);
      const px=(v.x*.5+.5)*this.W,py=(-v.y*.5+.5)*this.H;
      const pin=l.prio>=6;
      let x=px,y=py-(pin?35:2);
      let ok=v.z>-1&&v.z<1&&px>8&&px<this.W-8&&py>wTop-15&&py<wBot+4;
      if(l.prio===1&&small>=3)ok=false;
      if(this.u.under.value>.5&&this.c.position.distanceTo(l.p)>5)ok=false;
      if(ok){
        l.w ||= l.e.offsetWidth;const w=l.w/2+4;
        x=Math.max(w+3,Math.min(this.W-w-3,x));const valid=yy=>yy>wTop&&yy<wBot&&!put.some(p=>Math.abs(p[0]-x)<p[2]+w&&Math.abs(p[1]-yy)<33);
        if(!valid(y)&&pin&&valid(py+36)){y=py+36;l.e.classList.add('below');}
        else if(valid(y))l.e.classList.remove('below');
        else ok=false;
        if(ok){
          if(l.prio===1)small++;
          put.push([x,y,w]);l.e.style.setProperty('--pinX',(px-x)+'px');
          l.e.style.transform='translate3d('+(x-l.w/2).toFixed(1)+'px,'+(y-13).toFixed(1)+'px,0)';
        }
      }
      l.e.style.opacity=ok?'1':'0';
    }
  }
  layout(){
    const top=this.box.querySelector('.dvTop'),bottom=this.box.querySelector('.dvBot');
    this.topLimit=top.offsetHeight-6;this.botLimit=bottom.offsetHeight-5;
    const shift=this.H>540?(this.topLimit-this.botLimit)/2:0;
    this.c.setViewOffset(this.W,this.H,0,-shift,this.W,this.H);
  }
  start(){
    let last=performance.now();
    const f=n=>{
      if(this.dead)return;
      this.raf=requestAnimationFrame(f);
      const moving=this.keys.size||this.idle<1.35||this.water.visible||this.sunk;
      if(document.hidden||!moving||n-last<26)return;
      const dt=Math.min(.06,(n-last)/1000);last=n;
      this.step(dt);this.draw();
    };
    this.raf=requestAnimationFrame(f);
  }
  kill() { this.dead = 1; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.s.traverse(o => { o.geometry?.dispose(); if(o.isInstancedMesh)o.dispose(); }); for (const k of ['D', 'C', 'L']) this.u[k].value?.dispose(); [this.land, this.side, this.wall, this.water, ...Object.keys(this).filter(k=>k.startsWith('m#')).map(k=>this[k]), this.du.material].forEach(m => m?.dispose()); this.r.dispose(); this.r.forceContextLoss(); }
}
const atBoat=(lat,lon)=>{
  const f=window.KWMap.fix;
  return !!f && Math.hypot((lat-f.lat)*111200,(lon-f.lon)*109800)<5;
};
function updateDive(b,lat,lon){
  const p=ui.peakAt(lat,lon),q=S.at(lat,lon),f=ui.flowAt({lat,lon});
  b.querySelector('.tpShip').textContent=window.KWTrips?.caution({lat,lon})||'';
  b.querySelector('.dvTop small').textContent=p?ui.peakName(p)+tr(' · Depth at top',' · Hasta la cima'):
    atBoat(lat,lon)?tr('GPS snapshot · estimate','GPS al abrir · estimado'):tr('Selected depth · map','Profundidad elegida · mapa');
  b.querySelector('.dvTop b').textContent='≈'+ui.dual(q.d);
  b.querySelector('.dvFlow').textContent=f?.d!=null?(f.old?tr('Older forecast','Pronóstico anterior'):tr('Surface flow','Corriente superficial'))+' · '+f.v.toFixed(1)+' kn · '+ui.shortDir(f.d):'';
  const strip=b.querySelector('.dvRises');
  const info=b.querySelector('.dvProfile');
  info.innerHTML=p&&window.KWTrips?window.KWTrips.profile(p):'';
  b.querySelector('.dvHint').textContent=p&&window.KWTrips?window.KWTrips.geomNote(p):tr('Tap the bottom to check depth. Drag to rotate.','Toque el fondo para medir. Arrastre para girar.');
  V.layout();
  strip.hidden=!S.fine;
  if(!S.fine)return;
  const here={lat,lon};
  const localPeaks=V.frame?.pk||[];
  V.tour=localPeaks.length>1&&localPeaks.some(r=>r.no===p?.no)?localPeaks:ui.nearPeaks(here,ui.peaks);
  const index=V.tour.findIndex(f=>f.no===p?.no);
  const next=ui.nearPeaks(here,[V.tour[(index+1)%V.tour.length]])[0];
  const fit=strip.querySelector('.dvSpot'),go=strip.querySelector('.dvNext');
  fit.innerHTML='<b>'+tr('Map','Mapa')+' ›</b><span>'+tr('Details','Detalles')+'</span>';
  go.innerHTML='<b>'+tr('Next','Siguiente')+' ›</b><span>'+esc(ui.peakName(next))+' · '+units(next.top)+'</span>';
  fit.onclick=()=>{
    close();
    if(window.KWTrips)window.KWTrips.from3D(p||{...here,kind:'pick',icon:'pin',id:'pick',n:tr('Map point','Punto del mapa')});else if(p)ui.openPeak(p);else ui.peakList(here);
  };
  go.onclick=()=>V.pick(next);
  V.layout();
}
export async function open(lat, lon) {
  await S.load(); if (V) close(); const b = document.createElement('div'); b.id = 'kwDive'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', tr('The sea in 3D', 'El mar en 3D'));
  const q=S.at(lat,lon); if(!q?.d)throw Error('Missing water depth');
  const labels=SPAN.map((s,i)=>'<button data-span="'+i+'">'+(i===3&&window.KWTrips?tr('Trip','Viaje'):i===4?tr('Region','Región'):s[2])+'</button>').join('');
  b.innerHTML = '<canvas></canvas><div class="dvLabels"></div><div class="dvTop"><div><small>'+tr('Selected depth · map','Profundidad elegida · mapa')+'</small><b>≈'+esc(ui.dual(q.d))+'</b><div class="dvScale"></div>'+
  '<span class="dvFlow"></span><div class="dvKey"></div><div class="tpShip"></div></div><button class="dvN" aria-label="'+tr('North up','Ver al norte')+'"><i>↑</i>N</button><button class="dvX" aria-label="'+tr('Close', 'Cerrar')+'">'+IC.x+'</button></div>'+
  '<div class="dvBot"><div class="dvPanel"><div class="dvProfile"></div><div class="dvHint"></div>'+
  '<div class="dvRow"><div class="dvSpan">'+labels+'</div></div>'+
  '<div class="dvRises"><button class="dvSpot"></button><button class="dvNext"></button><button class="dvViews">'+tr('Options','Ajustes')+' <i>⌃</i></button></div>'+
  '<div class="dvRow dvMore" hidden><button class="dvReal"></button><button class="dvWater">'+tr('Show water','Ver agua')+'</button><button class="dvDive"></button></div>'+
  '<p class="dvEx"></p></div></div>';
  document.body.appendChild(b);
  try{
    V=new View(b,lat,lon);V.dive(false);V.water.visible=V.wall.visible=false;
    const pk=ui.peakAt(lat,lon);
    V.yaw=pk ? .32 : .12;
    V.build(pk?(pk.radius>750?1:0):q.d>450?2:q.d>115?1:0);updateDive(b,lat,lon);V.start();
  }catch(e){if(V)V.kill();V=null;b.remove();throw e;}
  history.pushState?.({ dive: 1 }, ''); addEventListener('popstate', back);
  const more=b.querySelector('.dvMore'),views=b.querySelector('.dvViews');
  views.onclick=()=>{more.hidden=!more.hidden;views.querySelector('i').textContent=more.hidden?'⌃':'⌄';V.box.classList.toggle('settings',!more.hidden);V.layout();V.idle=0;};
  if(!S.fine){more.hidden=false;V.layout();}
  b.querySelector('.dvReal').onclick=()=>{V.trueScale=!V.trueScale;V.build(V.span);refreshScope();};
  b.querySelector('.dvN').onclick=()=>{V.yaw=0;V.dive(false);};
  b.querySelector('.dvWater').onclick=e=>{V.idle=0;V.water.visible=V.wall.visible=!V.water.visible;e.currentTarget.textContent=V.water.visible?tr('Hide water','Ocultar agua'):tr('Show water','Ver agua');};
  b.querySelector('.dvX').onclick = () => { close(); }; b.querySelector('.dvDive').onclick = () => V.dive(!V.sunk); const refreshScope=()=>{
    const broad=V.span>=3;
    b.classList.toggle('broad',broad);
    if(broad){
      b.querySelector('.dvTop small').textContent=tr('Regional view · map estimates','Vista general · estimaciones');
      b.querySelector('.dvTop b').textContent=V.span===3&&V.frame?('Los Sueños → '+(V.frame.dest.id==='i10'?'Isla Tortuga':V.frame.dest.n||tr('Island','Isla'))):tr('Regional relief','Relieve regional');
      b.querySelector('.tpShip').textContent=tr('Pink · shipping lanes. Verify on your chart.','Rosado · carriles de buques. Revise la carta.');
      b.querySelector('.dvFlow').textContent='';
      b.querySelector('.dvHint').textContent=tr('Tap a rise label for a closer look.','Toque el nombre de un bajo para acercarse.');
      V.yaw=0;
    }else updateDive(b,V.lat,V.lon);
    V.layout();V.idle=0;
  };
  b.querySelectorAll('[data-span]').forEach(x => x.onclick = () => {V.sunk=0;V.dive(false);V.build(+x.dataset.span);refreshScope();}); addEventListener('keydown', esc2); setTimeout(() => b.querySelector('.dvTip')?.classList.add('gone'), 6000); return V;
}
const back = () => close(true), esc2 = e => { if (e.key === 'Escape') close(); };
export function close(popped) { if (!V) return; const v = V; V = null; v.kill(); v.box.remove(); removeEventListener('popstate', back); removeEventListener('keydown', esc2); if (!popped && history.state?.dive) history.back(); }
export const view = () => V;
