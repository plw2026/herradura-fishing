/* Arena equipment: six original designs, each with its own shot, impact and light. Forward = -Z, metres, origin at the trigger. */
import * as T from './vendor/three.module.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, R = Math.random;
/* mode: bolt = instant, orb/rocket = flying, flame = stream, shards = fan, beam = rail */
export const BLASTERS = {
  spark:  { name: ['Spark', 'Rayo'], tag: ['Sidearm · fast single shots', 'Pistola · disparos rápidos'], mode: 'bolt', damage: 17, rate: .24, mag: 14, reload: .9, spread: .006, pellets: 1, auto: false, range: 60, recoil: .013, color: 0x6fd8ff, css: '#6fd8ff', stats: [3, 4, 4] },
  plasma: { name: ['Plasma', 'Plasma'], tag: ['Carbine · automatic', 'Carabina · automática'], mode: 'orb', speed: 62, damage: 10, rate: .115, mag: 30, reload: 1.3, spread: .014, pellets: 1, auto: true, range: 80, recoil: .008, color: 0x4dff9a, css: '#4dff9a', stats: [3, 5, 4] },
  dragon: { name: ['Dragon', 'Dragón'], tag: ['Breathes fire up close', 'Lanza fuego de cerca'], mode: 'flame', damage: 5, rate: .07, mag: 60, reload: 1.6, spread: .05, pellets: 1, auto: true, range: 11, recoil: .003, color: 0xff7a22, css: '#ff8a3c', stats: [5, 5, 1] },
  ice:    { name: ['Blizzard', 'Ventisca'], tag: ['Shotgun · freezing burst', 'Escopeta · ráfaga de hielo'], mode: 'shards', damage: 9, rate: .72, mag: 6, reload: 1.5, spread: .075, pellets: 7, auto: false, range: 26, recoil: .035, color: 0x9fe8ff, css: '#a9ecff', stats: [5, 2, 2] },
  nova:   { name: ['Nova', 'Nova'], tag: ['Rifle · precision zoom', 'Rifle · mira de precisión'], mode: 'beam', damage: 62, rate: 1.15, mag: 4, reload: 1.8, spread: .001, pellets: 1, auto: false, range: 140, recoil: .045, zoom: 26, color: 0xc77dff, css: '#cf8dff', stats: [5, 1, 5] },
  comet:  { name: ['Comet', 'Cometa'], tag: ['Star rocket with a big blast', 'Cohete estrella con explosión'], mode: 'rocket', speed: 27, damage: 70, splash: 4.4, rate: 1.05, mag: 3, reload: 1.9, spread: .002, pellets: 1, auto: false, range: 90, recoil: .05, color: 0xffcf3a, css: '#ffd75a', stats: [5, 1, 3] }
};
export const BLASTER_KEYS = Object.keys(BLASTERS);
export const GUN = { spark: { sight: .068, len: .27, hold: .05, stock: 0 }, plasma: { sight: .098, len: .43, hold: .235, stock: -.16 }, dragon: { sight: .096, len: .42, hold: .225, stock: -.14 }, ice: { sight: .102, len: .44, hold: .24, stock: -.16 }, nova: { sight: .115, len: .66, hold: .25, stock: -.18 }, comet: { sight: .125, len: .44, hold: .22, stock: -.1 } };

/* ---------- models ---------- */
/* Original competition models, built along -Z. Static parts are batched by finish. */
export function createGun(type){
 if (!GUN[type])type='plasma';
 const G=GUN[type],B=BLASTERS[type],L=G.len, pistol=type==='spark', scope=type==='nova', pump=type==='ice', tube=type==='comet', heavy=type==='dragon';
 const g=new T.Group(),slide=new T.Group(),mag=new T.Group(),muzzle=new T.Object3D();
 g.add(slide,mag,muzzle);
 const dark=0x18202b,grip=0x252b32,steel=0x667483,edge=0xb1bfcc,
   finish={spark:0x505967,plasma:0x827862,dragon:0x743e32,ice:0x495967,nova:0x54624a,comet:0x8a7347}[type];
 const y=pistol?.032:tube?.055:.041;
 const parts=new Map();
 function add(parent,geo,c,x,h,z,k=0){
   const part=geo.index?geo.toNonIndexed():geo;
   part.translate(x,h,-z);
   const col=new T.Color(c),a=new Float32Array(part.attributes.position.count*3);
   for(let i=0;i<a.length;i+=3)col.toArray(a,i);
   part.setAttribute('color',new T.BufferAttribute(a,3));
   if(!parts.has(parent))parts.set(parent,[[],[],[]]);parts.get(parent)[k].push(part);
 }
 const block=(c,z,h,d,b,w,x=0,tilt=0,p=g,k=0)=>add(p,new T.BoxGeometry(w,b,d).rotateX(tilt),c,x,h,z,k);
 const pipe=(c,z,h,d,r,r2=r,x=0,p=g,k=1)=>add(p,new T.CylinderGeometry(r2,r,d,16).rotateX(-Math.PI/2),c,x,h,z,k);
 const dot=(c,z,h,x,r,p=g,k=1)=>add(p,new T.CylinderGeometry(r,r,.003,8).rotateZ(1.571),c,x,h,z,k);
 const glow=(z,h,d,b,w,x=0,p=g)=>block(B.color,z,h,d,b,w,x,0,p,2);
 // Rubberized handle and beveled receiver.
 block(grip,-.025,-.045,.047,.12,.039,0,.255);block(dark,-.04,-.102,.053,.013,.045,0,.25,mag);
 for(let j=0;j<7;j++)block(0x10151d,-.016-j*.003,-.013-j*.012,.05,.004,.041,0,.255);
 block(dark,.033,-.037,.071,.006,.015);block(dark,.067,-.016,.007,.048,.015,0,-.18);block(steel,.025,-.013,.006,.03,.008,0,.25);
 const bodyEnd=pistol?.19:.16;
 block(dark,bodyEnd/2-.025,.009,bodyEnd+.05,.031,pistol?.041:.059);
 const upper=pistol?slide:g,w=pistol?.044:.063;
 block(finish,bodyEnd/2-.026,y,bodyEnd+.055,.038,w,0,0,upper,1);
 block(steel,bodyEnd/2-.026,y+.021,bodyEnd+.049,.006,w-.008,0,0,upper,1);
 for(const s of [-1,1]){
   for(let i=0;i<8;i++)block(dark,-.044+i*.008,y,.004,.031,.003,s*w*.5,.16,upper);
   for(const z of [.03,.14])dot(edge,z,.011,s*w*.51,.0045);
   block(dark,.083,y,.071,.021,.003,s*w*.506,0,upper);
   block(steel,.073,y,.045,.015,.004,s*w*.52,0,slide,1);
   glow(.126,y,.009,.019,.002,s*w*.522,upper);
 }
 if(pistol){
   pipe(steel,.214,y,.104,.012);pipe(dark,.226,y,.063,.018);
   for(const z of [.209,.22,.231,.242])pipe(steel,z,y,.003,.0185);
   for(const s of [-1,1]){block(dark,-.036,.061,.019,.012,.01,s*.014,0,slide);glow(-.046,.062,.002,.004,.005,s*.014,slide)}
   block(dark,.174,.063,.017,.016,.009,0,0,slide);glow(.165,.068,.003,.006,.005,0,slide);
 }else{
   // Shoulder pad, adjustable cheek rest, ribbed magazine.
   pipe(dark,G.stock/2,y,-G.stock,.021);
   block(grip,G.stock+.042,.033,.094,.053,.05);
   block(finish,G.stock+.047,.059,.102,.013,.053);
   block(dark,G.stock,-.001,.023,.131,.053,0,.04);
   block(steel,G.stock+.049,-.028,.106,.014,.033,0,.48);
   for(let j=0;j<8;j++)block(0x10141c,G.stock-.011,-.053+.014*j,.005,.005,.05);
   const size=pump?.044:scope?.068:heavy?.112:.13;
   if(!tube){
     block(dark,.111,-.012,.071,.037,.052);
     block(grip,.119,-size*.5-.015,.061,size,.043,0,-.13,mag);
     block(dark,.127,-size-.012,.07,.013,.05,0,-.13,mag);
     for(const s of [-1,1])for(let j=0;j<3;j++)block(steel,.101+j*.018,-size*.5-.02,.004,size*.68,.002,s*.022,-.13,mag);
   }
   if(tube){
     pipe(finish,.17,y,.49,.058,.056);
     for(const z of [-.07,.04,.27,.39])pipe(dark,z,y,.026,.062);
     pipe(steel,.412,y,.04,.064,.069);pipe(0x080b10,.433,y,.004,.057);
     for(const s of [-1,1])glow(.23,y,.067,.005,.003,s*.058);
     block(dark,.085,.116,.084,.011,.03);
   }else{
     pipe(steel,(.14+L)/2,y,L-.14,.014);
     pipe(dark,L-.03,y,.063,scope?.021:.019);
     for(let j=1;j<4;j++)pipe(steel,L-.014*j,y,.005,.0205);
     if(pump)pipe(dark,.267,.007,.257,.016);
     const front=scope?.39:.34;
     block(pump?0x713f2a:finish,(front+.159)/2,.03,front-.159,.059,.059,0,0,pump?slide:g);
     for(let j=0;j<10;j++){
       const z=.168+j*(front-.17)/10;
       for(const s of [-1,1]){
         block(dark,z,.043,.011,.012,.004,s*.0295,0,pump?slide:g);
         block(grip,z,.009,.009,.032,.005,s*.03,0,pump?slide:g);
       }
     }
     if(heavy){
       for(const s of [-1,1])pipe(dark,.351,.022,.137,.014,.014,s*.022);
       block(steel,.193,.072,.202,.012,.055);
     }
     block(dark,.125,.068,.345,.009,.033);
     for(let j=0;j<25;j++)block(steel,-.038+j*.0135,.075,.008,.006,.035,0,0,g,1);
   }
   if(scope){
     for(const z of [.014,.133])block(dark,z,.09,.024,.049,.033);
     pipe(dark,.095,G.sight,.28,.021);
     pipe(grip,.216,G.sight,.055,.021,.034);pipe(steel,.251,G.sight,.024,.034);
     pipe(dark,-.041,G.sight,.074,.031);
     for(const z of [-.071,-.064,-.057,-.05])pipe(steel,z,G.sight,.003,.0316);
     pipe(0x333465,-.079,G.sight,.003,.025);pipe(B.color,-.081,G.sight,.002,.019,.019,0,g,2);
     block(grip,.075,.142,.036,.029,.033);
   }else{
     const h=tube?.146:.103,z=heavy?.085:.039;
     for(const s of [-1,1])block(dark,z,h,.035,.052,.009,s*.025);
     block(dark,z,h+.024,.035,.008,.051);
     block(steel,z,h-.023,.041,.006,.058);
     glow(z,h,.004,.004,.004);
     for(const s of [-1,1])glow(z-.019,h-.018,.003,.003,.009,s*.017);
   }
 }
 pipe(0x06090f,L+.002,y,.003,tube?.05:.012);
 const core=[];
 for(const [parent,finishes] of parts)finishes.forEach((list,i)=>{
   if(!list.length)return;
   const m=i===2?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,metalness:i?.66:.22,roughness:i?.33:.59});
   const o=new T.Mesh(mergeGeometries(list),m);o.castShadow=o.receiveShadow=i!==2;parent.add(o);if(i===2)core.push(o);
 });
 g.userData.slide=slide;
 const muzzleY=y,spin=[];
  muzzle.position.set(0,muzzleY,-G.len);
  const two = type === 'spark'; core.forEach(c => { c.userData.base = c.material.color.clone(); });
  Object.assign(g.userData, { type, muzzle, core, spin, magazine: mag, sightY: G.sight, baseMag: mag ? mag.position.clone() : null, heat: 0, handR: { p: V(.01, -.03, .046), f: V(-.12, -.32, -1), n: V(-1, -.05, .1) }, handL: two ? { p: V(-.02, -.046, .046), f: V(.35, -.3, -1), n: V(1, .1, 0) } : { p: V(-.022, type === 'comet' ? .0 : -.022, -G.hold), f: V(.42, .25, -1), n: V(.8, .85, .1) } });
  return g;
}
/** Glow breathing and a hot pulse after each shot. */
export function animateGun(g, t, dt) { const U = g.userData;
  U.slide.position.z=(U.type==='ice'?.065:U.type==='spark'?.031:.019)*Math.min(1,U.kick||0);
  U.kick=(U.kick||0)*Math.exp(-dt*23);
  U.magazine.position.y=-.145*(U.drop||0);
  U.heat = Math.max(0, (U.heat || 0) - dt * 5); U.core.forEach((c, i) => { c.material.color.copy(c.userData.base).multiplyScalar(.75 + .3 * Math.sin(t * 5 - i * .9) + U.heat * 1.6); }); }

// Use the actual meshes for both the selection panel and the in-game belt.
export function rackPhoto(renderer,type){
 const scene=new T.Scene(),gun=createGun(type),bounds=new T.Box3().setFromObject(gun),center=bounds.getCenter(V()),size=bounds.getSize(V());
 const half=Math.max(.16,size.z*.58,size.y*.91),cam=new T.OrthographicCamera(-half,half,half/1.55,-half/1.55,.01,5);
 gun.position.sub(center);scene.add(gun,new T.HemisphereLight(0xfffaff,0xb5cfee,2.05));
 const sun=new T.DirectionalLight(0xfff5df,3.1),rim=new T.DirectionalLight(BLASTERS[type].color,4);
 sun.position.set(2,3,-1);rim.position.set(-2,1,1);scene.add(sun,rim);
 cam.position.set(1,.29,.27);cam.lookAt(0,0,0);cam.rotateZ(-.105);
 const target=new T.WebGLRenderTarget(310,200,{depthBuffer:true,samples:2});target.texture.colorSpace=T.SRGBColorSpace;
 const prev=renderer.getRenderTarget(),old=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
 try{
   const pixels=new Uint8Array(310*200*4);renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,cam);renderer.setRenderTarget(prev);
   renderer.readRenderTargetPixels(target,0,0,310,200,pixels);
   const canvas=document.createElement('canvas');canvas.width=310;canvas.height=200;const c=canvas.getContext('2d'),d=c.createImageData(310,200);
   for(let y=0;y<200;y++)d.data.set(pixels.subarray(y*1240,(y+1)*1240),(199-y)*1240);
   c.putImageData(d,0,0);return canvas.toDataURL();
 }finally{
   renderer.setRenderTarget(prev);renderer.setClearColor(old,alpha);target.dispose();gun.traverse(o=>{if(o.isMesh){o.material.dispose();o.geometry.dispose()}});
 }
}

/* ---------- particles: one draw call for everything ---------- */
let atlasT = null; const atlas = () => atlasT ||= (() => { const n = 128, c = document.createElement('canvas'); c.width = c.height = n * 2; const k = c.getContext('2d'); let g = k.createRadialGradient(64, 64, 0, 64, 64, 62); g.addColorStop(0, '#fff'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(0, 0, n, n); // soft
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 6 + (i * 7.3 % 27), x = 192 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, s = 15 + (i * 5.1 % 13); g = k.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(x - s, y - s, s * 2, s * 2); } // smoke
  k.save(); k.translate(64, 192); k.fillStyle = '#fff'; k.shadowColor = '#fff'; k.shadowBlur = 8; k.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.571, r = i % 2 ? 21 : 48; k.lineTo(Math.cos(a) * r, Math.sin(a) * r); } k.closePath(); k.fill(); k.restore(); // star
  k.save(); k.translate(192, 192); k.strokeStyle = '#fff'; k.lineWidth = 7; k.lineCap = 'round'; for (let i = 0; i < 6; i++) { k.rotate(Math.PI / 3); k.beginPath(); k.moveTo(0, 0); k.lineTo(0, -48); k.moveTo(0, -28); k.lineTo(13, -40); k.moveTo(0, -28); k.lineTo(-13, -40); k.stroke(); } k.restore(); // flake
  const t = new T.CanvasTexture(c); t.generateMipmaps = true; t.userData.persistent = true; return t; })();
const KIND = { soft: 0, smoke: 1, star: 2, flake: 3 };
export class Particles {
  constructor(max = 700) { this.n = max; this.i = 0; this.p = Array.from({ length: max }, () => ({ life: 0 })); const g = this.g = new T.BufferGeometry(), a = (n, s) => { const b = new T.BufferAttribute(new Float32Array(max * s), s); b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); return b; }; this.pos = a('position', 3); this.col = a('color', 4); this.dat = a('dat', 3); g.boundingSphere = new T.Sphere(V(), 1e6);
    this.m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation, uniforms: { t: { value: atlas() }, h: { value: 600 } }, vertexShader: 'attribute vec4 color;attribute vec3 dat;varying vec4 c;varying vec2 k;uniform float h;void main(){c=color;k=dat.yz;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(dat.x*projectionMatrix[1][1]*h*.5/max(.05,-m.z),900.);if(dat.x<=0.)gl_Position=vec4(2.,2.,2.,1.);}', fragmentShader: 'varying vec4 c;varying vec2 k;uniform sampler2D t;void main(){vec2 p=gl_PointCoord-.5;float s=sin(k.y),o=cos(k.y);p=vec2(o*p.x-s*p.y,s*p.x+o*p.y);if(max(abs(p.x),abs(p.y))>.5)discard;p+=.5;float a=texture2D(t,vec2((p.x+mod(k.x,2.))*.5,1.-(p.y+floor(k.x*.5+.01))*.5)).a;gl_FragColor=vec4(c.rgb*a,c.a*a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.mesh = new T.Points(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.raycast = () => {}; }
  /** o: p,v,life,size,to,color,color2,alpha,add(0..1 = glow),kind,drag,grav,spin */
  emit(o) { const q = this.p[this.i = (this.i + 1) % this.n]; q.life = q.max = o.life || .6; q.x = o.p.x; q.y = o.p.y; q.z = o.p.z; const v = o.v || { x: 0, y: 0, z: 0 }; q.vx = v.x; q.vy = v.y; q.vz = v.z; q.s = o.size || .1; q.e = o.to ?? q.s; const c = (q.c ||= new T.Color()).set(o.color ?? 0xffffff), k = o.glow || 1; c.multiplyScalar(k); (q.d ||= new T.Color()).set(o.color2 ?? o.color ?? 0xffffff).multiplyScalar(o.color2 !== undefined ? (o.glow2 ?? k) : k); q.a = o.alpha ?? 1; q.solid = 1 - (o.add ?? 1); q.kind = KIND[o.kind || 'soft']; q.drag = o.drag ?? 1.5; q.g = o.grav || 0; q.r = R() * 6.28; q.w = o.spin || 0; q.floor = o.floor; return q; }
  update(dt, h) { this.m.uniforms.h.value = h; const P = this.pos.array, C = this.col.array, D = this.dat.array; for (let i = 0; i < this.n; i++) { const q = this.p[i]; if (q.life <= 0) { D[i * 3] = 0; continue; } q.life -= dt; const u = 1 - Math.max(0, q.life) / q.max, k = Math.exp(-q.drag * dt); q.vx *= k; q.vz *= k; q.vy = q.vy * k - q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.floor !== undefined && q.y < q.floor) { q.y = q.floor; q.vy *= -.45; q.vx *= .7; q.vz *= .7; } q.r += q.w * dt; const f = q.a * Math.min(1, (1 - u) * 2.2) * Math.min(1, u * 12 + .35); P[i * 3] = q.x; P[i * 3 + 1] = q.y; P[i * 3 + 2] = q.z; C[i * 4] = lerp(q.c.r, q.d.r, u) * f; C[i * 4 + 1] = lerp(q.c.g, q.d.g, u) * f; C[i * 4 + 2] = lerp(q.c.b, q.d.b, u) * f; C[i * 4 + 3] = q.solid * f; D[i * 3] = lerp(q.s, q.e, 1 - (1 - u) * (1 - u)); D[i * 3 + 1] = q.kind; D[i * 3 + 2] = q.r; } this.pos.needsUpdate = this.col.needsUpdate = this.dat.needsUpdate = true; }
}

/* ---------- shots, impacts and explosions ---------- */
const addMat = (color, k = 2.5, o = {}) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, ...o });
export class Fx {
  /** root: where effects live; quality 0..1 thins the particles */
  constructor(root, quality = 1) { this.root = root; this.q = quality; this.live = []; this.pt = new Particles(quality < .5 ? 320 : quality < 1 ? 520 : 800); root.add(this.pt.mesh); this.t = 0; this.light = new T.PointLight(0xffffff, 0, 14, 1.7); root.add(this.light); this.lk = 0; }
  flash(p, color, k = 20) { this.light.position.copy(p); this.light.color.set(color); this.lk = Math.max(this.lk, k); }
  add(mesh, life, tick, end) { mesh.traverse?.(o => { o.raycast = () => {}; o.frustumCulled = false; }); this.root.add(mesh); const e = { mesh, life, max: life, tick, end }; this.live.push(e); return e; }
  n(k) { return Math.max(1, Math.round(k * this.q)); }
  kill(e) { e.mesh.parent?.remove(e.mesh); e.mesh.traverse(o => { if (o.isMesh && !o.userData.keep) { o.geometry.dispose(); o.material.dispose(); } }); }
  update(dt, h = 600) { this.t += dt; for (let i = this.live.length - 1; i >= 0; i--) { const e = this.live[i]; e.life -= dt; if (e.dead || e.life <= 0) { if (!e.dead) e.end?.(e); this.kill(e); this.live.splice(this.live.indexOf(e), 1); continue; } e.tick?.(e, dt, 1 - e.life / e.max); } this.lk *= Math.exp(-13 * dt); this.light.intensity = this.lk < .05 ? 0 : this.lk; this.pt.update(dt, h); }
  clear() { this.live.forEach(e => this.kill(e)); this.live = []; this.pt.p.forEach(q => q.life = 0); this.lk = 0; }
  ribbon(pts, w) { const n = pts.length, P = new Float32Array(n * 12), I = []; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], d = b.clone().sub(a).normalize(), s = V(0, 1, 0).cross(d); if (s.lengthSq() < 1e-4) s.set(1, 0, 0); s.normalize(); const u = d.clone().cross(s), k = typeof w === 'function' ? w(i / (n - 1)) : w, p = pts[i]; [s, u].forEach((q, j) => { const o = i * 12 + j * 6; P[o] = p.x + q.x * k; P[o + 1] = p.y + q.y * k; P[o + 2] = p.z + q.z * k; P[o + 3] = p.x - q.x * k; P[o + 4] = p.y - q.y * k; P[o + 5] = p.z - q.z * k; }); if (i < n - 1) for (let j = 0; j < 2; j++) { const v = i * 4 + j * 2; I.push(v, v + 1, v + 4, v + 1, v + 5, v + 4); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(I); return g; }
  bolt(a, b, color = 0x2f9dff) { color = 0x2f9dff; // forked lightning that re-strikes
    const g = new T.Group(), L = a.distanceTo(b), mk = () => { const make = (p, q, amp, w, k) => { const n = Math.max(5, Math.min(22, Math.round(p.distanceTo(q) * 1.6))), pts = []; for (let i = 0; i <= n; i++) { const t = i / n, e = Math.sin(Math.PI * Math.min(1, t * 1.15)); pts.push(p.clone().lerp(q, t).add(V((R() - .5) * amp * e, (R() - .5) * amp * e, (R() - .5) * amp * e))); } g.add(new T.Mesh(this.ribbon(pts, w), addMat(color, k)), new T.Mesh(this.ribbon(pts, w * .36), addMat(0xd8f1ff, k * 1.1))); return pts; }; const m = make(a, b, Math.min(.9, .16 + L * .03), .02, 1.7); for (let i = 0; i < (this.q < .5 ? 1 : 3); i++) { const s = m[Math.floor(m.length * (.25 + R() * .6))]; make(s, s.clone().add(V((R() - .5) * 1.5, (R() - .3) * 1.2, (R() - .5) * 1.5)), .22, .007, 1.5); } }; mk(); let k = 0;
    this.add(g, .22, (e, dt, u) => { const s = Math.floor(u * 3.99); if (s !== k) { k = s; g.children.slice().forEach(c => { c.geometry.dispose(); c.material.dispose(); g.remove(c); }); mk(); } g.children.forEach(c => c.material.opacity = 1 - u * u); }); this.flash(a, color, 14);
  }
  hitSpark(p, n) { for (let i = 0; i < this.n(16); i++) this.pt.emit({ p, v: V((R() - .5) * 6, R() * 5 - .5, (R() - .5) * 6), life: .25 + R() * .3, size: .05, to: .005, color: 0x9fe6ff, glow: 3, grav: 9, drag: 2 }); this.pt.emit({ p, life: .16, size: .7, to: 1.1, color: 0x2f9dff, glow: 2 }); this.flash(p, 0x6fd8ff, 18); }
  orb(a, dir, speed, max, color = 0x4dff9a, done) { color = 0x18f06a; const g = new T.Group(), c = new T.Mesh(new T.SphereGeometry(.05, 12, 10), addMat(0xffffff, 2.6)), h = new T.Mesh(new T.SphereGeometry(.085, 12, 10), addMat(color, 1.7, { opacity: .7 })), tl = new T.Mesh(new T.ConeGeometry(.055, .9, 10, 1, true), addMat(color, 1.4, { opacity: .55 })); tl.rotation.x = Math.PI / 2; tl.position.z = .45; g.add(c, h, tl); g.position.copy(a); g.lookAt(a.clone().sub(dir)); g.rotateY(Math.PI); let gone = 0, acc = 0; const vel = dir.clone().multiplyScalar(speed); return this.add(g, max / speed + .02, (e, dt) => { const s = speed * dt; gone += s; g.position.addScaledVector(dir, s); acc += dt; const k = 1 + Math.sin(this.t * 60) * .12; h.scale.setScalar(k); if (acc > .02 && this.q > .4) { acc = 0; this.pt.emit({ p: g.position, v: V((R() - .5) * .6, (R() - .5) * .6, (R() - .5) * .6), life: .28, size: .09, to: .01, color, glow: 1.8 }); } }, () => done?.(g.position)); }
  hitOrb(p, color = 0x4dff9a) { color = 0x18f06a; const r = new T.Mesh(new T.RingGeometry(.55, .72, 32), addMat(color, 2)); r.position.copy(p); r.lookAt(p.clone().add(V(R() - .5, R() * .4, R() - .5).add(this.eye ? this.eye.clone().sub(p).normalize().multiplyScalar(2) : V(0, 0, 1)))); this.add(r, .28, (e, dt, u) => { r.scale.setScalar(.12 + u * .75); r.material.opacity = 1 - u; }); for (let i = 0; i < this.n(11); i++) this.pt.emit({ p, v: V((R() - .5) * 5, R() * 3.6, (R() - .5) * 5), life: .35 + R() * .3, size: .085, to: .02, color, color2: 0x0f8f5a, glow: 2, grav: 8, drag: 1.4 }); this.pt.emit({ p, life: .2, size: .5, to: .9, color, glow: 1.6 }); this.flash(p, color, 11); }
  flame(a, dir, len = 9) { const u = V(0, 1, 0).cross(dir).normalize(), w = dir.clone().cross(u); for (let i = 0; i < this.n(7); i++) { const s = 13 + R() * 6, v = dir.clone().multiplyScalar(s).addScaledVector(u, (R() - .5) * 3.4).addScaledVector(w, (R() - .5) * 3.2 + .6), l = len / s * (.65 + R() * .45); this.pt.emit({ p: a.clone().addScaledVector(dir, R() * .35), v, life: l, size: .1, to: .95 + R() * .7, color: i % 3 ? 0xff9a1f : 0xffd860, color2: 0xb01c02, glow: 1.15, glow2: .7, alpha: .5, drag: 1.1, grav: -2.2, spin: (R() - .5) * 7, kind: 'smoke' }); } if (R() < .5) this.pt.emit({ p: a.clone().addScaledVector(dir, len * .7), v: dir.clone().multiplyScalar(3).add(V(0, 1.6, 0)), life: .9, size: .5, to: 1.4, color: 0x4a4038, add: 0, alpha: .2, kind: 'smoke' }); this.flash(a.clone().addScaledVector(dir, 1.2), 0xff8a2a, 12 + R() * 6); }
  hitFlame(p) { for (let i = 0; i < this.n(4); i++) this.pt.emit({ p, v: V((R() - .5) * 2.4, 1 + R() * 2.6, (R() - .5) * 2.4), life: .35 + R() * .35, size: .3, to: .06, color: 0xffb13a, color2: 0xd92a08, glow: 2.2, grav: -3, kind: 'smoke' }); }
  shard(a, b) { const L = a.distanceTo(b), d = b.clone().sub(a).normalize(), m = new T.Mesh(new T.OctahedronGeometry(1, 0), new T.MeshPhysicalMaterial({ color: 0xd9f8ff, emissive: 0x57c6ff, emissiveIntensity: 1.1, roughness: .1, transparent: true, opacity: .92, flatShading: true })); m.scale.set(.028, .028, .16); m.lookAt(d); m.position.copy(a); const tl = new T.Mesh(this.ribbon([V(), d.clone().multiplyScalar(-1.1)], t => .02 * (1 - t)), addMat(0x9fe8ff, 1.5, { opacity: .7 })), g = new T.Group(); g.add(m, tl); tl.position.copy(a); const sp = 78, life = Math.max(.03, L / sp); this.add(g, life, (e, dt) => { m.position.addScaledVector(d, sp * dt); tl.position.copy(m.position); m.rotateZ(dt * 16); }, () => this.hitIce(b, .45)); }
  hitIce(p, k = 1) { for (let i = 0; i < this.n(7 * k + 3); i++) this.pt.emit({ p, v: V((R() - .5) * 4.4, R() * 3.6, (R() - .5) * 4.4), life: .5 + R() * .5, size: .1, to: .03, color: 0xe6fbff, color2: 0x57c6ff, glow: 1.5, grav: 6, spin: 6, kind: i % 2 ? 'flake' : 'soft' }); this.pt.emit({ p, v: V(0, .5, 0), life: .8, size: .4 * k + .15, to: 1.3 * k + .3, color: 0xe9faff, add: .25, alpha: .4, kind: 'smoke' }); this.flash(p, 0x8fe0ff, 7 * k); }
  beam(a, b, color = 0xc77dff) { color = 0x9a3dff; const d = b.clone().sub(a), L = d.length(); d.normalize(); const g = new T.Group(), u = V(0, 1, 0).cross(d).normalize(), w = d.clone().cross(u), core = new T.Mesh(this.ribbon([a, b], .032), addMat(0xffffff, 3)), halo = new T.Mesh(this.ribbon([a, b], .1), addMat(color, 1.6, { opacity: .6 })); g.add(core, halo); const T2 = Math.min(26, L * .8), pts = []; const N = Math.min(260, Math.round(T2 * 9)); for (let i = 0; i <= N; i++) { const s = i / N, r = .11 + .04 * Math.sin(s * 9); pts.push(a.clone().addScaledVector(d, s * L).addScaledVector(u, Math.cos(s * T2 * 6.283) * r).addScaledVector(w, Math.sin(s * T2 * 6.283) * r)); } const hx = new T.Mesh(this.ribbon(pts, .012), addMat(color, 2.4)); g.add(hx); this.add(g, .55, (e, dt, t) => { core.material.opacity = Math.max(0, 1 - t * 3.2); halo.material.opacity = Math.max(0, .6 - t * 1.5); hx.material.opacity = 1 - t; }); for (let i = 0; i < this.n(16); i++) { const s = R(); this.pt.emit({ p: a.clone().addScaledVector(d, s * Math.min(L, 24)), v: V((R() - .5) * 1.1, (R() - .5) * 1.1, (R() - .5) * 1.1), life: .5 + R() * .5, size: .09, to: .01, color, glow: 2.2, kind: 'star', spin: 4 }); } this.flash(a, color, 26); }
  hitBeam(p, color = 0xc77dff) { color = 0x9a3dff; this.wave(p, color, 1.5, .36); for (let i = 0; i < this.n(20); i++) this.pt.emit({ p, v: V((R() - .5) * 9, R() * 6 - 1, (R() - .5) * 9), life: .4 + R() * .4, size: .11, to: .01, color, color2: 0xff7de0, glow: 2.4, grav: 5, drag: 2.4, kind: i % 3 ? 'soft' : 'star', spin: 5 }); this.flash(p, color, 26); }
  wave(p, color, size, life) { const r = new T.Mesh(new T.RingGeometry(.93, 1, 56), addMat(color, 1.8)); r.position.copy(p); if (this.eye) r.lookAt(this.eye); this.add(r, life, (e, dt, u) => { r.scale.setScalar(.1 + size * (1 - (1 - u) ** 2)); r.material.opacity = (1 - u) ** 1.5; }); }
  rocket(a, dir, speed, max, done) { const g = new T.Group(), pl = c => new T.MeshPhysicalMaterial({ color: c, roughness: .3, clearcoat: .8 }), body = new T.Mesh(new T.LatheGeometry([[0, -.12], [.03, -.11], [.036, -.02], [.034, .05], [.02, .1], [0, .13]].map(p => new T.Vector2(...p)), 16).rotateX(Math.PI / 2), pl(0xf2453a)), nose = new T.Mesh(new T.SphereGeometry(.024, 12, 10), pl(0xffffff)); nose.position.z = .1; g.add(body, nose); for (let i = 0; i < 4; i++) { const f = new T.Mesh(new T.BoxGeometry(.006, .055, .06), pl(0xffc62b)), h = new T.Group(); f.position.set(0, .045, -.085); h.add(f); h.rotation.z = i * Math.PI / 2; g.add(h); } const fl = new T.Mesh(new T.SphereGeometry(.06, 10, 8), addMat(0xffb03a, 3)); fl.position.z = -.16; fl.scale.z = 1.8; g.add(fl); g.position.copy(a); g.lookAt(a.clone().add(dir)); return this.add(g, max / speed, (e, dt) => { g.position.addScaledVector(dir, speed * dt); g.rotateZ(dt * 7); fl.scale.set(.8 + R() * .5, .8 + R() * .5, 1.5 + R()); const b = g.position.clone().addScaledVector(dir, -.2); for (let i = 0; i < this.n(2); i++) this.pt.emit({ p: b, v: V((R() - .5) * .7, (R() - .5) * .7 + .2, (R() - .5) * .7), life: .7 + R() * .3, size: .13, to: .5, color: i ? 0xffc04a : 0xf3eee4, color2: 0x8a8580, glow: i ? 1.8 : 1, glow2: .6, add: i ? .8 : .1, alpha: i ? .7 : .45, kind: 'smoke' }); if (R() < .5) this.pt.emit({ p: b, v: V((R() - .5) * 1.6, (R() - .5) * 1.6, (R() - .5) * 1.6), life: .6, size: .1, to: .02, color: 0xffe37a, glow: 1.8, kind: 'star', spin: 8 }); this.flash(b, 0xffa53a, 9); }, () => done?.(g.position)); }
  boom(p, s = 1) { this.wave(p, 0xffd06a, 4.4 * s, .5); this.wave(p, 0xffffff, 2.2 * s, .28); for (let i = 0; i < this.n(26); i++) { const a = R() * 6.283, e = R() * 1.4 - .25, v = V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar((3 + R() * 7) * s); this.pt.emit({ p, v, life: .45 + R() * .5, size: .4 * s, to: 1.5 * s, color: i % 4 ? 0xff9320 : 0xffd95a, color2: 0xa82806, glow: 1.9, glow2: .5, drag: 4.5, grav: -1.5, kind: 'smoke', spin: (R() - .5) * 5 }); } for (let i = 0; i < this.n(22); i++) this.pt.emit({ p, v: V((R() - .5) * 13 * s, R() * 10 * s, (R() - .5) * 13 * s), life: .9 + R() * .8, size: .17 * s, to: .05, color: [0xffe27a, 0xff7ad1, 0x6fd8ff, 0x8dff9a][i % 4], glow: 1.7, grav: 11, drag: .9, kind: 'star', spin: 9 }); for (let i = 0; i < this.n(8); i++) this.pt.emit({ p, v: V((R() - .5) * 3, 1 + R() * 2, (R() - .5) * 3), life: 1.5 + R() * .7, size: .7 * s, to: 2.4 * s, color: 0x7a726a, add: 0, alpha: .32, drag: 2, kind: 'smoke' }); this.flash(p, 0xffb43a, 70 * s); }
  stars(p, k = 1) { for (let i = 0; i < this.n(18 * k); i++) this.pt.emit({ p, v: V((R() - .5) * 6, 1.5 + R() * 4.5, (R() - .5) * 6), life: .8 + R() * .7, size: .2, to: .05, color: [0xffe27a, 0xffffff, 0xffb02a][i % 3], glow: 1.6, grav: 9, drag: 1, kind: 'star', spin: 8 }); }
  muzzle(p, dir, type) { const c = 0xffbd66;
    this.pt.emit({p,v:dir.clone().multiplyScalar(1.75).add(V(0,.43,0)),life:.31,size:.067,to:.36,alpha:.22,add:0,color:0xa6a69d,kind:'smoke'});
    if(type==='dragon' && R()<.65)return; this.pt.emit({ p, life: .056, size: type === 'spark' ? .21 : .33, to: .16, color: c, glow: 3 }); this.pt.emit({ p, life: .06, size: .2, to: .08, color: 0xffffff, glow: 4 }); const n = { ice: 9, comet: 9, nova: 8 }[type] || 3; for (let i = 0; i < this.n(n); i++) this.pt.emit({ p, v: dir.clone().multiplyScalar(2 + R() * 4).add(V((R() - .5) * 2.4, (R() - .5) * 2.4, (R() - .5) * 2.4)), life: .25 + R() * .25, size: type === 'comet' ? .22 : .07, to: type === 'comet' ? .6 : .02, color: type === 'comet' ? 0xe9e2d6 : c, glow: type === 'comet' ? .8 : 2, add: type === 'comet' ? .1 : 1, alpha: type === 'comet' ? .5 : 1, kind: type === 'comet' ? 'smoke' : type === 'ice' ? 'flake' : 'soft' }); this.flash(p, c, type === 'nova' || type === 'comet' ? 22 : 9); }
  trace(from,end){
    const length=from.distanceTo(end);
    if(length<.01)return;
    const streak=new T.Mesh(new T.CylinderGeometry(.004,.011,length,5),addMat(0xffd389,2));
    streak.position.lerpVectors(from,end,.5);
    streak.quaternion.setFromUnitVectors(V(0,1,0),end.clone().sub(from).normalize());
    this.add(streak,.065,(_,dt,u)=>{streak.material.opacity=.82*(1-u)});
  }
  /** Whole shot, visual only. dirs: unit vectors; ends: where each one stops (or null = max range). */
  shoot(type, from, dirs, ends, hits = []) { const B = BLASTERS[type]; if (!B) return; this.muzzle(from, dirs[0], type); dirs.forEach((d, i) => { const e = ends[i] || from.clone().addScaledVector(d, B.range), solid = hits[i] !== false; switch (B.mode) { case 'bolt': this.trace(from,e); if (solid) this.hitSpark(e); break; case 'flame': this.flame(from, d, Math.min(B.range, from.distanceTo(e))); if (solid) this.hitFlame(e); break; case 'shards': this.shard(from, e); break; case 'beam': this.beam(from, e, B.color); if (solid) this.hitBeam(e, B.color); break; } }); }
}
