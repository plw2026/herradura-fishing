/* Bathymetric relief from the same georeferenced depth and coast grid as the 2D fishing map. */
import * as T from './vendor/three.module.js';
const S = window.KWSea, tr = (en, es) => document.documentElement.lang === 'es' ? es : en, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SIZE = 10, SPAN = [1,4,20,62].map(h=>[null,h,h*2+' km',h*2+' km']);
const ui = window.SeaUI;
const units = d=>esc(ui.depthVal(d,ui.feet()));
let V = null;
const hex = c => new T.Color(c).convertLinearToSRGB(); // colours exactly as written, without the library's conversion
function backdrop() { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const k = c.getContext('2d'), g = k.createLinearGradient(0, 0, 0, 256); for (const [o, v] of [[0, '#0a2c4a'], [.38, '#15587c'], [.55, '#0f466a'], [1, '#041424']]) g.addColorStop(o, v); k.fillStyle = g; k.fillRect(0, 0, 4, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; return t; }
const IC = { x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7c2.300 0 2.300 1.800 4.500 1.800S9.800 7 12 7s2.300 1.800 4.500 1.800S18.800 7 21 7M12 11v9M8 16l4 4 4-4"/></svg>', up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5c2.300 0 2.300 1.800 4.500 1.800S9.800 5 12 5s2.300 1.800 4.500 1.800S18.800 5 21 5M12 20v-9M8 15l4-4 4 4"/></svg>' };

function tex(data, w, h, type, img) { const t = img ? new T.Texture(img) : new T.DataTexture(data, w, h, T.RedFormat, type); if (img) t.flipY = false; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.minFilter = img ? T.LinearMipmapLinearFilter : T.LinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = !!img; t.colorSpace = T.NoColorSpace; t.unpackAlignment = 1; t.needsUpdate = true; return t; }

class View {
  constructor(box, lat, lon) {
    this.box = box; this.lat = lat; this.lon = lon; this.t = 0; this.keys = new Map(); this.yaw = 0; this.trueScale = false; this.pitch = .72; this.dist = 15; this.goal = null; this.focus = new T.Vector3(); this.idle = 0; this.sunk = 0;
    const r = this.r = new T.WebGLRenderer({ canvas: box.querySelector('canvas'), antialias: true, alpha: false, powerPreference: 'default' }); r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping;
    this.s = new T.Scene(); this.c = new T.PerspectiveCamera(38, 1, .03, 120); this.air = backdrop(); this.deepC = new T.Color(); this.s.background = this.air;
    this.u = { limits:{value:new T.Vector2(0,1)}, gap:{value:1}, D: { value: null }, C: { value: tex(S.coast, S.cw, S.ch, T.UnsignedByteType) }, L: { value: tex(new Uint8Array([128]), 1, 1, T.UnsignedByteType) }, t: { value: 0 }, sun: { value: new T.Vector3(-.5, .74, -.45).normalize() }, eye: { value: new T.Vector3() }, under: { value: 0 }, vs: { value: 1 }, fogC: { value: hex('#0d5f80') }, lines: { value: 1 } };
    const half = new Uint16Array(S.dep.length); for (let i = 0; i < half.length; i++) half[i] = T.DataUtils.toHalfFloat(S.dep[i]); this.u.D.value = tex(half, S.w, S.h, T.HalfFloatType);
    S.relief().then(i => { if (this.dead) return; this.u.L.value.dispose(); this.u.L.value = tex(null, 0, 0, null, i); }).catch(() => {});
    this.mats(); this.world = new T.Group(); this.s.add(this.world); this.dust(); this.input(); this.size(); this.ro = new ResizeObserver(() => this.size()); this.ro.observe(box);
  }
  mats() {
    const U = this.u, V0 = 'varying vec2 vU;varying vec3 vP,vN;void main(){vU=uv;vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
    const fog = 'vec3 haze(vec3 c){float f=distance(vP,eye);return mix(c,fogC,under*(1.-exp(-f*.20)));}';
    this.land = new T.ShaderMaterial({ uniforms: U, vertexShader: V0, fragmentShader: 'precision highp float;varying vec2 vU;varying vec3 vP,vN;uniform sampler2D D,C,L;uniform float t,under,vs,lines,gap;uniform vec2 limits;uniform vec3 sun,eye,fogC;' + S.glsl + fog + `
float rg(vec2 q){return 1.-abs(2.*ns(q)-1.);}
float ln(float d,float l,float w){return 1.-smoothstep(w-.6,w+.6,abs(d-l)/max(fwidth(d),1e-5));}
void main(){float c=(texture2D(C,vU).r*255.-128.)*8.,d=max(-vP.y/vs,0.),r=(texture2D(L,vU).r-.502)*2.;vec3 n=normalize(vN);float li=.52+.62*max(dot(n,sun),0.);
 // A local depth ramp reveals broad rises even in deep water. Fine contour
 // spacing changes with the depth range. Geometry is sampled from the map.
 float a=clamp((d-limits.x)/max(1.,limits.y-limits.x),0.,1.);
 vec3 col=mix(vec3(1.,.81,.42),vec3(.35,.93,.78),smoothstep(.0,.26,a));
 col=mix(col,vec3(.03,.55,.71),smoothstep(.22,.57,a));
 col=mix(col,vec3(.018,.135,.31),smoothstep(.53,1.,a));
 col*=.38+.78*max(dot(n,sun),0.)+.09*max(-n.z,0.);
 col*=clamp(1.+r*.28,.7,1.25);
 float iso=ln(d,floor(d/gap+.5)*gap,.58)*(1.-smoothstep(.22,.55,fwidth(d)/gap));
 col=mix(col,vec3(.77,1.,.97),iso*.32*lines*(1.-under*.55));
 float k=min(rg(vP.xz*4.+vec2(ns(vP.xz*2.+t*.2),t*.12)),rg(vP.xz*4.3-vec2(t*.1,ns(vP.zx*2.-t*.18))));col+=vec3(.6,.85,.8)*pow(k,6.)*(1.-smoothstep(4.,90.,d))*.22*under*step(0.,c);
 float m=0.;m=max(m,ln(d,20.,.55));m=max(m,ln(d,50.,.55));m=max(m,ln(d,100.,.55));m=max(m,ln(d,500.,.6));m=max(m,ln(d,1000.,.6));col=mix(col,vec3(.9,.98,1.),m*.34*lines);col=mix(col,vec3(1.,.84,.42),ln(d,200.,.9)*.75*lines);
 vec3 ld=mix(vec3(.13,.28,.17),vec3(.30,.47,.28),clamp(.5+r,0.,1.))*(.72+.5*max(dot(n,sun),0.))*(1.+r*.5);ld=mix(ld,vec3(.93,.84,.63),1.-smoothstep(15.,150.,-c));col=mix(ld,col,smoothstep(-6.,6.,c));gl_FragColor=vec4(haze(col),1.);}` });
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
    this.span = k; const half = SPAN[k][1], N = innerWidth < 500 ? 190 : 230, cz = Math.cos(this.lat * Math.PI / 180), dLa = half / 111.2, dLo = half / (111.32 * cz), B = S.BOX, la0 = Math.min(B.n - dLa, Math.max(B.s + dLa, this.lat)), lo0 = Math.min(B.e - dLo, Math.max(B.w + dLo, this.lon)); this.la0 = la0; this.lo0 = lo0; this.dLa = dLa; this.dLo = dLo;
    const n1 = N + 1, dep = new Float32Array(n1 * n1), sh = new Float32Array(n1 * n1), uv = new Float32Array(n1 * n1 * 2); let mx = 0, mn = Infinity; for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) { const la = la0 + dLa * (1 - 2 * j / N), lo = lo0 + dLo * (2 * i / N - 1), q = S.at(la, lo) || { d: 0, shore: 0 }, o = j * n1 + i, w = S.uv(la, lo); dep[o] = q.d; sh[o] = q.shore; uv[o * 2] = w[0]; uv[o * 2 + 1] = w[1]; if (q.d > mx) mx = q.d; if(q.d>0&&q.d<mn)mn=q.d; }
    // A summit is a measured feature of the grid, never a synthetic rock model.
    this.peak=ui.peakAt(this.lat,this.lon);
    if(!Number.isFinite(mn))mn=0;
    mx=Math.max(mx,mn+1);
    const step=[1,2,5,10,20,50,100,200,500,1000].find(s=>s>=(mx-mn)/14)||1000;
    this.u.limits.value.set(mn,mx);this.u.gap.value=step;
    this.box.querySelector('.dvKey').innerHTML='<span>'+units(mn)+'</span><i></i><span>'+units(mx)+'</span>';
    const real = SIZE / (half * 2000), ex = Math.min(28, Math.max(1, (this.peak?4.75:3.4) / (mx * real))); this.ex = this.trueScale ? 1 : ex >= 10 ? Math.round(ex) : Math.round(ex * 2) / 2; const vs = real * this.ex; this.vs = this.u.vs.value = vs; this.floor = -mx * vs - .55;
    const Y = o => dep[o] > 0 ? -dep[o] * vs : .005; this.world.children.slice().forEach(m => { this.world.remove(m); m.traverse(o => { o.geometry?.dispose(); if(o.isInstancedMesh)o.dispose(); }); }); this.labels = []; this.box.querySelector('.dvLabels').innerHTML = '';
    const p = new Float32Array(n1 * n1 * 3); for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) { const o = j * n1 + i; p[o * 3] = (i / N - .5) * SIZE; p[o * 3 + 1] = Y(o); p[o * 3 + 2] = (j / N - .5) * SIZE; } const ix = new Uint32Array(N * N * 6); for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * n1 + i, b = a + 1, c = a + n1, d = c + 1; ix[q++] = a; ix[q++] = c; ix[q++] = b; ix[q++] = b; ix[q++] = c; ix[q++] = d; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(ix, 1)); g.computeVertexNormals(); this.world.add(new T.Mesh(g, this.land)); this.p = p; this.N = N;
    const strip = (top, bot, mat, order, skip) => { const P = [], U = [], Q = [], M = []; for (const e of [0, 1, 2, 3]) { const nx = [0, 1, 0, -1][e], nz = [1, 0, -1, 0][e]; for (let i = 0; i <= N; i++) { const o = e === 0 ? N * n1 + i : e === 1 ? (N - i) * n1 + N : e === 2 ? N - i : i * n1, x = p[o * 3], z = p[o * 3 + 2], y = p[o * 3 + 1], a = top(y), b = bot(y), n = P.length / 3; P.push(x, a, z, x, b, z); Q.push(nx, 0, nz, nx, 0, nz); U.push(0, mat === this.wall ? 0 : 0, 0, mat === this.wall ? a - b : 1); if (i && !(skip && skip(y) && skip(P[n * 3 - 2]))) M.push(n - 2, n - 1, n, n, n - 1, n + 1); } } const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(P, 3)); h.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); h.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); h.setIndex(M); const m = new T.Mesh(h, mat); m.renderOrder = order; this.world.add(m); };
    strip(y => y, () => this.floor, this.side, 0); strip(() => 0, y => Math.min(0, y), this.wall, 2);
    const w = new T.PlaneGeometry(SIZE, SIZE); w.rotateX(-Math.PI / 2); const a = S.uv(la0 + dLa, lo0 - dLo), b = S.uv(la0 - dLa, lo0 + dLo), wu = w.attributes.uv; for (let i = 0; i < 4; i++) wu.setXY(i, wu.getX(i) > .5 ? b[0] : a[0], wu.getY(i) > .5 ? a[1] : b[1]); const wm = new T.Mesh(w, this.water); wm.renderOrder = 3; this.world.add(wm);
    this.goalD = this.goalP = null; this.marks(half); this.focus.set(...this.xyz(this.lat, this.lon)); this.focus.y = Math.max(this.focus.y * .5, -1); this.goalF = this.focus.clone(); if (this.sunk) this.dive(true); else { this.dist = this.far(); this.pitch = this.peak ? .6 : .76; this.goalF.set(this.focus.x * .25, this.low(), this.focus.z * .25); this.focus.copy(this.goalF); }
    const scale = this.ex===1 ? tr('True scale 1:1','Escala real 1:1') : tr('Vertical relief ×','Relieve vertical ×')+this.ex;
    this.box.querySelector('.dvScale').textContent=scale;
    this.box.querySelector('.dvReal').textContent=this.trueScale?tr('Boost relief','Ampliar relieve'):tr('True scale','Escala real');
    this.box.querySelector('.dvReal').setAttribute('aria-pressed',String(this.trueScale));
    const surveyed=S.at(this.lat,this.lon)?.known>.95;
    this.box.querySelector('.dvEx').textContent=(surveyed?tr('Survey grid','Malla de sondeos'):tr('Estimated grid','Malla estimada'))+(S.fine&&surveyed?' ~60 m':'')+tr(' · No live sonar. Verify on board.',' · Sin sonar en vivo. Verifique a bordo.');
    this.box.querySelectorAll('[data-span]').forEach(b => b.classList.toggle('on', +b.dataset.span === k));
  }
  xyz(la, lo) { const x = (lo - this.lo0) / this.dLo / 2 * SIZE, z = -(la - this.la0) / this.dLa / 2 * SIZE, q = S.at(la, lo); return [x, q && q.d ? -q.d * this.vs : .05, z]; }
  inside(la, lo) { return Math.abs(la - this.la0) < this.dLa * .97 && Math.abs(lo - this.lo0) < this.dLo * .97; }
  ground(x, z) { const N = this.N, i = Math.min(N, Math.max(0, Math.round((x / SIZE + .5) * N))), j = Math.min(N, Math.max(0, Math.round((z / SIZE + .5) * N))); return this.p[(j * (N + 1) + i) * 3 + 1]; }
  label(html, pos, cls, prio) { const e = document.createElement('div'); e.className = 'dvL ' + (cls || ''); e.innerHTML = html; this.box.querySelector('.dvLabels').appendChild(e); this.labels.push({ e, p: new T.Vector3(...pos), prio: prio || 0 }); }
  marks(half) {
    const lam = c => this['m' + c] ||= new T.MeshBasicMaterial({ color: hex(c) });
    // Show the boat only at a current GPS fix. Use a sounding line at any other selection.
    const [x, y, z] = this.xyz(this.lat, this.lon), boat = new T.Group(), hull = new T.Shape(); hull.moveTo(-.5, 0); hull.lineTo(.42, 0); hull.quadraticCurveTo(.62, .1, .74, .26); hull.lineTo(-.55, .22); hull.closePath(); const hg = new T.ExtrudeGeometry(hull, { depth: .3, bevelEnabled: true, bevelSize: .03, bevelThickness: .05, bevelSegments: 2 }); hg.translate(0, 0, -.15); const add = (g, c, px, py, pz) => { const m = new T.Mesh(g, lam(c)); m.position.set(px || 0, py || 0, pz || 0); boat.add(m); return m; }; add(hg, '#f7f3ea'); add(new T.BoxGeometry(.4, .2, .24), '#d8e9ee', -.08, .32); add(new T.BoxGeometry(.5, .04, .32), '#f4c95d', -.08, .45); add(new T.BoxGeometry(1.1, .05, .33), '#c0392b', .03, .06); boat.position.set(x, .02, z); this.boat = boat;
    if (y < -.005) { this.world.add(boat);
      boat.visible=atBoat(this.lat,this.lon);
      if(!boat.visible){
        const halo=new T.Mesh(new T.TorusGeometry(.12,.02,8,36),lam('#ffdb7f'));
        halo.rotation.x=Math.PI/2;halo.position.set(x,0,z);this.world.add(halo);
      }
      const ge = new T.CylinderGeometry(.014, .014, -y, 6), li = this.lineM = new T.Mesh(ge, lam('#ffe08a')); li.position.set(x, y / 2, z); this.world.add(li); const d = this.dotM = new T.Mesh(new T.SphereGeometry(.075, 14, 10), lam('#ffd05a')); d.position.set(x, y, z); this.world.add(d); this.label('<b>' + '≈' + units(S.at(this.lat, this.lon).d) + '</b>', [x, y, z], 'pt', 9); }
    if(S.fine&&window.KWMap.opts.peaks)for(const p of ui.peaks){
      if(!this.inside(p.lat,p.lon)||this.peak?.no===p.no)continue;
      const [a,b,c]=this.xyz(p.lat,p.lon);
      const dot=new T.Mesh(new T.SphereGeometry(half<5 ? .056 : .034,9,6),lam('#ffdb7f'));
      dot.position.set(a,b+.015,c);this.world.add(dot);
      this.label('↑ '+units(p.rise),[a,b+.09,c],'summit',6);
    }
    for (const p of S.places) if (this.inside(p.lat, p.lon) && Math.hypot((p.lat-this.lat)/this.dLa,(p.lon-this.lon)/this.dLo)>.05) { const q = this.xyz(p.lat, p.lon); this.label(esc(tr(p.en, p.es)), [q[0], q[1] + .12, q[2]], p.k, 5); }
    if (half < 40) for (const [n, la, lo] of window.KWMap.PLACES) if (this.inside(la, lo)) { const q = this.xyz(la, lo); this.label(esc(n.replace(' ≈', '')), [q[0], .3, q[2]], 'town', 4); }
    // Keep positions separate, including very close marks. No invented shapes, fish or rock heights.
    const points=ui.marks().filter(f=>!f.area && this.inside(f.lat,f.lon));
    for(const [kind,col] of [['mine','#4affc0'],['coral','#ff897b'],['other','#ffd283']]){
      const list=points.filter(f=>(f.mine?'mine':ui.category(f)==='coral'?'coral':'other')===kind);
      if(!list.length)continue;
      const inst=new T.InstancedMesh(new T.SphereGeometry(1,10,7),lam(col),list.length),o=new T.Object3D();
      list.forEach((f,i)=>{
        const [lx,ly,lz]=this.xyz(f.lat,f.lon);
        const scale=(f.mine?.093:.063)*(half>10?.67:1);
        o.position.set(lx,ly+.022,lz);o.scale.setScalar(scale);o.updateMatrix();inst.setMatrixAt(i,o.matrix);
        if(f.mine||f.n||half<=4)this.label(esc(ui.nameOf(f)),[lx,ly+.09,lz],kind==='other'?'rock':kind,f.mine?8:3);
      });
      this.world.add(inst);
    }
    for(const a of [-.68,0,.68])for(const b of [-.67,0,.67]){
      if(!a&&!b)continue;
      const la=this.la0+a*this.dLa,lo=this.lo0+b*this.dLo,dep=S.at(la,lo)?.d;
      if(dep)this.label(units(dep),this.xyz(la,lo),'snd',2);
    }
    const f=ui.flowAt({lat:this.lat,lon:this.lon});
    if(f?.d!=null){
      const dir=-f.d*Math.PI/180;
      const vector=new T.Group();
      const shaft=new T.Mesh(new T.CylinderGeometry(.026,.026,.72,8),lam('#77ffd2'));
      const tip=new T.Mesh(new T.ConeGeometry(.115,.25,10),lam('#77ffd2'));
      shaft.rotation.x=tip.rotation.x=-Math.PI/2;
      shaft.position.z=-.61;tip.position.z=-1.055;
      vector.add(shaft,tip);vector.position.set(x,.14,z);vector.rotation.y=dir;this.world.add(vector);
    }
  }
  dust() { const n = 260, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = (Math.sin(i * 78.233) * 43758.5453 % 1) * 5; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); this.du = new T.Points(g, new T.PointsMaterial({ color: hex('#d5f6ff'), size: .018, transparent: true, opacity: .55, depthWrite: false })); this.du.visible = false; this.s.add(this.du); }
  dive(on) { this.sunk = on ? 1 : 0;  const b = this.box.querySelector('.dvDive'); b.innerHTML = on ? IC.up + tr('Go up', 'Subir') : IC.down + tr('Dive', 'Bucear'); const [x, y, z] = this.xyz(this.lat, this.lon); if (on) { this.goalF = new T.Vector3(x, Math.min(y + .22, -.12), z); this.goalD = 1.7; this.goalP = .2; } else { this.goalF = new T.Vector3(x * .25, this.low(), z * .25); this.goalD = this.far(); this.goalP = .66; } this.idle = 0; }
  input() {
    const el = this.r.domElement, P = this.keys; let last = null; el.style.touchAction = 'none';
    this.on = { pointerdown: e => { P.set(e.pointerId, [e.clientX, e.clientY]); try { el.setPointerCapture(e.pointerId); } catch (_) {} last = null; this.idle = 0; }, pointerup: e => { P.delete(e.pointerId); last = null; }, pointercancel: e => { P.delete(e.pointerId); last = null; }, wheel: e => { e.preventDefault(); this.zoom(Math.exp(e.deltaY * .0012)); },
      pointermove: e => { const o = P.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; P.set(e.pointerId, [e.clientX, e.clientY]); this.idle = 0; if (P.size === 1) { this.yaw -= dx * .0062; this.pitch = Math.max(this.sunk ? -.25 : .12, Math.min(1.45, this.pitch + dy * .005)); this.goalP = null; } else { const v = [...P.values()], d = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]), m = [(v[0][0] + v[1][0]) / 2, (v[0][1] + v[1][1]) / 2]; if (last) { this.zoom(last[0] / Math.max(10, d)); const k = this.dist * .0016, a = m[0] - last[1], b = m[1] - last[2], c = Math.cos(this.yaw), s = Math.sin(this.yaw); this.goalF.x = Math.max(-5, Math.min(5, this.goalF.x - (a * c + b * s) * k)); this.goalF.z = Math.max(-5, Math.min(5, this.goalF.z - (-a * s + b * c) * k)); } last = [d, ...m]; } } };
    for (const k in this.on) el.addEventListener(k, this.on[k], { passive: false });
  }
  low() { return this.peak?this.xyz(this.lat,this.lon)[1]-.57:this.floor*.68; }
  far() { return Math.max(this.W<this.H?15:19,(this.peak?7.4:9.4)*this.H/this.W,Math.abs(this.floor)*1.85); }
  zoom(f) { this.dist = Math.max(this.sunk ? .9 : 3, Math.min(Math.max(36,this.far()*1.35), this.dist * f)); this.goalD = null; this.idle = 0; }
  size() { const w = this.box.clientWidth, h = this.box.clientHeight; if (!w || !h) return; this.r.setSize(w, h, false); this.c.aspect = w / h; this.c.fov = w < h ? 46 : 38; this.c.updateProjectionMatrix(); const change=this.W&&((this.W<this.H)!==(w<h));this.W = w; this.H = h;if(change&&!this.sunk)this.dist=this.far(); }
  step(dt) {
    this.t += dt; this.idle += dt; const e = 1 - Math.exp(-dt * 2.6); if (this.goalD) this.dist += (this.goalD - this.dist) * e; if (this.goalP != null) this.pitch += (this.goalP - this.pitch) * e; if (this.goalF) this.focus.lerp(this.goalF, e); 
    const c = this.c, cp = Math.cos(this.pitch); c.position.set(this.focus.x + Math.sin(this.yaw) * cp * this.dist, this.focus.y + Math.sin(this.pitch) * this.dist, this.focus.z + Math.cos(this.yaw) * cp * this.dist); const inB = Math.abs(c.position.x) < 5 && Math.abs(c.position.z) < 5; if (inB) { const g = this.ground(c.position.x, c.position.z) + .12; if (c.position.y < g) c.position.y = g; } if (this.sunk && this.dist < 5 && c.position.y > -.05 && this.focus.y < -.1) c.position.y = -.05; c.lookAt(this.focus);
    const un = inB && c.position.y < 0 ? 1 : 0; this.u.under.value += (un - this.u.under.value) * Math.min(1, dt * 7); this.u.eye.value.copy(c.position); this.u.t.value = this.t; this.s.background = this.u.under.value > .5 ? this.deepC.copy(this.u.fogC.value) : this.air; this.du.visible = un > 0; if (un) { this.du.position.copy(c.position); this.du.rotation.y = this.t * .02; }
    const bs = Math.min(1, Math.max(.05, this.dist / 17)); if (this.lineM) { this.lineM.scale.set(bs, 1, bs); this.dotM.scale.setScalar(bs); }
    if (this.boat) { this.boat.visible=atBoat(this.lat,this.lon);this.boat.scale.setScalar(.40 * bs); this.boat.position.y = .02 + Math.sin(this.t * 1.4) * .012; this.boat.rotation.set(Math.sin(this.t * 1.1) * .06, .6, Math.sin(this.t * 1.5) * .05); }
  }
  draw() { this.r.render(this.s, this.c); this.tags(); this.box.querySelector('.dvN i').style.transform='rotate('+this.yaw+'rad)'; }
  tags() { const v = new T.Vector3(), put = []; for (const l of this.labels.sort((a, b) => b.prio - a.prio)) { v.copy(l.p).project(this.c); let x = (v.x * .5 + .5) * this.W, y = (-v.y * .5 + .5) * this.H + (l.e.classList.contains('pt')?(this.peak&&!this.sunk&&!this.trueScale?-45:23):-16), ok = v.z > -1 && v.z < 1 && x > 20 && x < this.W - 20 && y > (this.H>540?142:94) && y < this.H - (this.H>540?206:100); l.w ||= l.e.offsetWidth; const w = l.w / 2 + 5; x = Math.max(w + 4, Math.min(this.W - w - 4, x)); if (ok && put.some(p => Math.abs(p[0] - x) < p[2] + w && Math.abs(p[1] - y) < 27)) ok = false; if (ok && this.u.under.value > .5 && this.c.position.distanceTo(l.p) > 5) ok = false; l.e.style.opacity = ok ? 1 : 0; if (ok) { put.push([x, y, w]); l.e.style.transform = 'translate(' + (x - l.w / 2).toFixed(1) + 'px,' + (y - 13).toFixed(1) + 'px)'; } } }
  start() { let last = performance.now(); const f = n => { if (this.dead) return; this.raf = requestAnimationFrame(f); if (document.hidden || n - last < 30) return; const dt = Math.min(.06, (n - last) / 1000); last = n; this.step(dt); this.draw(); }; this.raf = requestAnimationFrame(f); }
  kill() { this.dead = 1; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.s.traverse(o => { o.geometry?.dispose(); if(o.isInstancedMesh)o.dispose(); }); for (const k of ['D', 'C', 'L']) this.u[k].value.dispose(); [this.land, this.side, this.wall, this.water, ...Object.keys(this).filter(k=>k.startsWith('m#')).map(k=>this[k]), this.du.material].forEach(m => m?.dispose()); this.r.dispose(); this.r.forceContextLoss(); }
}
const atBoat=(lat,lon)=>{
  const f=window.KWMap.fix;
  return !!f && Math.hypot((lat-f.lat)*111200,(lon-f.lon)*109800)<5;
};
function updateDive(b,lat,lon){
  const p=ui.peakAt(lat,lon),q=S.at(lat,lon),f=ui.flowAt({lat,lon});
  b.querySelector('.tpShip').textContent=window.KWTrips?.caution({lat,lon})||'';
  b.querySelector('.dvTop small').textContent=p?ui.peakName(p)+tr(' · Depth at top',' · Hasta la cima'):
    atBoat(lat,lon)?tr('At GPS · map estimate','En GPS · mapa estimado'):tr('Selected depth · map','Profundidad elegida · mapa');
  b.querySelector('.dvTop b').textContent='≈'+ui.dual(q.d);
  b.querySelector('.dvFlow').textContent=f?.d!=null?(f.old?tr('Older forecast','Pronóstico anterior'):tr('Surface flow','Corriente superficial'))+' · '+f.v.toFixed(1)+' kn · '+ui.shortDir(f.d):'';
  const strip=b.querySelector('.dvRises');
  strip.hidden=!S.fine;
  if(!S.fine)return;
  const here={lat,lon};
  V.tour ||=ui.nearPeaks(here,p?.top>200?ui.peaks:ui.peaks.filter(f=>f.top<=200));
  const index=V.tour.findIndex(f=>f.no===p?.no);
  const next=ui.nearPeaks(here,[V.tour[(index+1)%V.tour.length]])[0];
  const fit=strip.querySelector('.dvSpot'),go=strip.querySelector('.dvNext');
  fit.innerHTML=p?'<b>↑ '+units(p.rise)+' '+tr('rise','de altura')+'</b><span>'+tr('Nearby bottom ≈','Alrededor ≈')+units(p.rim)+' · '+tr('Map','Mapa')+' ›</span>':
    '<b>'+tr('Nearby rises','Bajos cerca')+'</b><span>'+tr('See list','Ver lista')+' ›</span>';
  go.innerHTML='<b>'+tr('Next rise','Siguiente')+' ›</b><span>'+next.km.toFixed(1)+' km '+ui.shortDir(next.dir)+' · '+units(next.top)+'</span>';
  fit.onclick=()=>{
    close();
    if(p&&window.KWTrips)window.KWTrips.from3D(p);else if(p)ui.openPeak(p);else ui.peakList(here);
  };
  go.onclick=()=>{
    V.lat=next.lat;V.lon=next.lon;V.dive(false);V.yaw=.32;
    V.build(next.radius>900?1:0);updateDive(b,next.lat,next.lon);
  };
}
export async function open(lat, lon) {
  await S.load(); if (V) close(); const b = document.createElement('div'); b.id = 'kwDive'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', tr('The sea in 3D', 'El mar en 3D'));
  const q=S.at(lat,lon); if(!q?.d)throw Error('Missing water depth');
  const labels=SPAN.map((s,i)=>'<button data-span="'+i+'">'+s[2]+'</button>').join('');
  b.innerHTML = '<canvas></canvas><div class="dvLabels"></div><div class="dvTop"><div><small>'+tr('Selected depth · map','Profundidad elegida · mapa')+'</small><b>≈'+esc(ui.dual(q.d))+'</b><div class="dvScale"></div>'+
  '<span class="dvFlow"></span><div class="dvKey"></div><div class="tpShip"></div></div><button class="dvN" aria-label="'+tr('North up','Ver al norte')+'"><i>↑</i>N</button><button class="dvX" aria-label="'+tr('Close', 'Cerrar')+'">'+IC.x+'</button></div>'+
  '<div class="dvBot"><p class="dvTip">'+tr('Drag to turn. Pinch to zoom.','Arrastre para girar. Pellizque para acercar.')+'</p><div class="dvRises"><button class="dvSpot"></button><button class="dvNext"></button></div><div class="dvRow"><div class="dvSpan">'+labels+'</div></div><div class="dvRow"><button class="dvReal"></button><button class="dvWater">'+tr('Show water','Ver agua')+'</button><button class="dvDive"></button></div><p class="dvEx"></p></div>';
  document.body.appendChild(b);
  try{
    V=new View(b,lat,lon);V.dive(false);V.water.visible=V.wall.visible=false;
    const pk=ui.peakAt(lat,lon);
    V.yaw=pk ? .32 : .12;
    V.build(pk?(pk.radius>900?1:0):q.d>450?2:q.d>115?1:0);updateDive(b,lat,lon);V.start();
  }catch(e){if(V)V.kill();V=null;b.remove();throw e;}
  history.pushState?.({ dive: 1 }, ''); addEventListener('popstate', back);
  b.querySelector('.dvReal').onclick=()=>{V.trueScale=!V.trueScale;V.build(V.span);};
  b.querySelector('.dvN').onclick=()=>{V.yaw=0;V.dive(false);};
  b.querySelector('.dvWater').onclick=e=>{V.water.visible=V.wall.visible=!V.water.visible;e.currentTarget.textContent=V.water.visible?tr('Hide water','Ocultar agua'):tr('Show water','Ver agua');};
  b.querySelector('.dvX').onclick = () => { close(); }; b.querySelector('.dvDive').onclick = () => V.dive(!V.sunk); b.querySelectorAll('[data-span]').forEach(x => x.onclick = () => V.build(+x.dataset.span)); addEventListener('keydown', esc2); setTimeout(() => b.querySelector('.dvTip')?.classList.add('gone'), 6000); return V;
}
const back = () => close(true), esc2 = e => { if (e.key === 'Escape') close(); };
export function close(popped) { if (!V) return; const v = V; V = null; v.kill(); v.box.remove(); removeEventListener('popstate', back); removeEventListener('keydown', esc2); if (!popped && history.state?.dive) history.back(); }
export const view = () => V;
