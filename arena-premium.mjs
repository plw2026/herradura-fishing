/* Kike World Arena — premium renderer kit (sky, light, materials, fighters, weapons, scenery, post).
   Pure presentation: match rules, damage, collision and networking stay in enzo-mathias.js. */
import * as T from './vendor/three.module.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { clone as cloneSkinned } from './vendor/SkeletonUtils.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const SUN = V(-45, 34, 30).normalize();
export { T as THREE };

/* ---------- tileable noise + PBR surfaces ---------- */
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function vnoise(x, y, p, s) { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), m = n => ((n % p) + p) % p; return lerp(lerp(hash(m(xi), m(yi), s), hash(m(xi + 1), m(yi), s), a), lerp(hash(m(xi), m(yi + 1), s), hash(m(xi + 1), m(yi + 1), s), a), b); }
function fbm(u, v, p, oct, s) { let a = .5, r = 0, n = 0; for (let i = 0; i < oct; i++) { r += a * vnoise(u * p, v * p, p, s + i); n += a; a *= .5; p *= 2; } return r / n; }
const SZ = 256;
// each returns [height 0..1, brightness multiplier]
const KIND = {
  stucco: { tile: 3, bump: 1.5, f: (u, v) => { const n = fbm(u, v, 24, 3, 1), l = fbm(u, v, 3, 3, 9); return [n, .9 + l * .16 + (n - .5) * .08]; } },
  concrete: { tile: 3, bump: 1.6, f: (u, v) => { const n = fbm(u, v, 16, 4, 2), l = fbm(u, v, 3, 4, 5), seam = Math.min(u, 1 - u, v, 1 - v) < .006 ? 1 : 0, hx = Math.abs((u * 2 % 1) - .5) , hy = Math.abs((v * 2 % 1) - .5), hole = Math.hypot(hx - .32, hy - .32) < .022 ? 1 : 0; return [n * .5 + .5 - seam * .7 - hole * .8, (.78 + l * .36) * (1 - seam * .35) * (1 - hole * .45)]; } },
  asphalt: { tile: 3, bump: 2.2, f: (u, v) => { const n = fbm(u, v, 64, 2, 3), l = fbm(u, v, 3, 3, 7), c = Math.abs(fbm(u, v, 5, 4, 33) - .5) < .006 ? 1 : 0; return [n - c * .5, (.74 + n * .4 + l * .2) * (1 - c * .3)]; } },
  paver: { tile: 2.4, bump: 2.6, f: (u, v) => { const R = 6, r = Math.floor(v * R), uu = u * 3 + (r % 2) * .5, c = Math.floor(uu) % 3, fu = uu % 1, fv = v * R % 1, e = Math.min(fu * 2, (1 - fu) * 2, fv, 1 - fv), g = e < .045 ? 0 : 1, n = fbm(u, v, 24, 3, 4); return [g * (.75 + n * .25), g ? .84 + hash(c, r, 5) * .24 + (n - .5) * .16 : .48]; } },
  wood: { tile: 2, bump: 1.8, f: (u, v) => { const P = 8, i = Math.floor(u * P), f = u * P % 1, gap = f < .05 || f > .95 ? 1 : 0, n = fbm(u, v * .125, 64, 2, 11 + i) * .6 + fbm(u, v, 4, 3, i) * .4; return [gap ? 0 : .7 + n * .3, gap ? .32 : .72 + n * .4 + hash(i, 1, 2) * .16]; } },
  metal: { tile: 3, bump: .7, f: (u, v) => { const n = fbm(u, v, 48, 2, 6), l = fbm(u, v, 4, 4, 8), r = l > .66 ? (l - .66) * 2.4 : 0; return [n * .3 + .5 - r, .95 + (n - .5) * .08 - r * .8]; } },
  corrugated: { tile: 1.6, bump: 5, f: (u, v) => { const w = clamp(Math.sin(u * Math.PI * 12) * 1.8, -1, 1) * .5 + .5, l = fbm(u, v, 4, 4, 8), r = l > .62 ? (l - .62) * 2.6 : 0; return [w, .8 + w * .2 - r]; } },
  sand: { tile: 5, bump: 1.6, f: (u, v) => { const l = fbm(u, v, 4, 4, 21), n = fbm(u, v, 64, 2, 22), w = Math.sin((v * 14 + l * 3) * Math.PI * 2) * .5 + .5; return [w * .35 + n * .4, .88 + l * .16 + n * .1]; } },
  grass: { tile: 6, bump: 2.4, f: (u, v) => { const n = fbm(u, v, 48, 3, 31), l = fbm(u, v, 3, 4, 32); return [n, .5 + n * .6 + l * .36]; } },
  roof: { tile: 2, bump: 4, f: (u, v) => { const r = Math.floor(v * 6), a = Math.sin((u * 8 + (r % 2) * .5) * Math.PI) ** 2, f = v * 6 % 1; return [a * .6 + f * .4, .62 + f * .3 + hash(Math.floor(u * 8), r, 4) * .22]; } }
};
const texCache = {};
function surfaceMaps(kind) {
  if (texCache[kind]) return texCache[kind];
  const K = KIND[kind], N = SZ, h = new Float32Array(N * N), col = new Uint8Array(N * N * 4), nor = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [a, b] = K.f(x / N, y / N), i = y * N + x; h[i] = a; const c = clamp(b, 0, 1.2) / 1.2 * 255; col[i * 4] = col[i * 4 + 1] = col[i * 4 + 2] = c; col[i * 4 + 3] = 255; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = (h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) * K.bump, dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * K.bump, l = 1 / Math.hypot(dx, dy, 1); nor[i * 4] = (-dx * l * .5 + .5) * 255; nor[i * 4 + 1] = (-dy * l * .5 + .5) * 255; nor[i * 4 + 2] = (l * .5 + .5) * 255; nor[i * 4 + 3] = 255; }
  const mk = d => { const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.userData.persistent = true; t.needsUpdate = true; return t; };
  return texCache[kind] = { map: mk(col), normalMap: mk(nor) };
}
export function surface(kind, color, rough = .85, metal = 0) {
  const k = { wall: 'stucco' }[kind] || (KIND[kind] ? kind : 'concrete'), c = new T.Color(color).multiplyScalar(1.2), m = new T.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, ...surfaceMaps(k) });
  m.userData.tile = KIND[k].tile; return m;
}
/** World-scaled UVs so textures never stretch over long walls. */
export function boxUV(g, w, h, d, tile = 3) { const u = g.attributes.uv, s = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let i = f * 4; i < f * 4 + 4; i++) u.setXY(i, u.getX(i) * s[f][0] / tile, u.getY(i) * s[f][1] / tile); return g; }
const planeUV = (g, w, h, tile) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / tile, u.getY(i) * h / tile); return g; };
const std = (color, roughness = .6, metalness = .1, o = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...o });
const glow = (color, k = 3) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k), toneMapped: true });

/* ---------- sky, baked once, also lights the world ---------- */
const FS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), quadScene = new T.Scene(), quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; quadScene.add(quad);
function blit(r, material, target) { quad.material = material; const a = r.getRenderTarget(), s = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(target); r.render(quadScene, quadCam); r.setRenderTarget(a); r.shadowMap.autoUpdate = s; }
const skyCache = {};
function bakeSky(r, kind) {
  if (skyCache[kind]) return skyCache[kind];
  const rt = new T.WebGLRenderTarget(2048, 1024, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping });
  const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { sun: { value: SUN }, night: { value: kind === 'studio' ? 1 : 0 } }, vertexShader: FS, fragmentShader: `
    varying vec2 vUv;uniform vec3 sun;uniform float night;
    float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fb(vec3 p){float a=.5,r=0.;for(int i=0;i<6;i++){r+=a*n(p);p=p*2.03+7.1;a*=.5;}return r;}
    void main(){float ph=(vUv.x-.5)*6.2831853,th=(vUv.y-.5)*3.14159265;vec3 d=vec3(cos(th)*cos(ph),sin(th),cos(th)*sin(ph));float y=max(d.y,0.),s=max(dot(d,sun),0.);vec3 c;
      if(night>.5){c=mix(vec3(.012,.02,.035),vec3(.004,.007,.014),y);float a=smoothstep(.55,.95,d.y);c+=vec3(1.6,1.8,2.1)*a*.7;c+=vec3(.1,.75,1.3)*smoothstep(.2,1.,dot(d,normalize(vec3(-1.,.25,.2))))*1.8;c+=vec3(1.3,.32,.18)*smoothstep(.2,1.,dot(d,normalize(vec3(1.,.25,.2))))*1.8;}
      else{c=mix(vec3(1.05,.72,.46),vec3(.42,.66,.88),smoothstep(0.,.2,y));c=mix(c,vec3(.075,.24,.56),smoothstep(.1,.75,y));c+=vec3(1.,.5,.2)*pow(s,5.)*.45*(1.-y);
        if(d.y>.015){vec2 q=d.xz/(d.y+.12);float w=fb(vec3(q*1.15,1.3)),e=fb(vec3(q*1.15+sun.xz*.22,1.3));float k=smoothstep(.47,.74,w)*smoothstep(.015,.14,d.y);vec3 cl=mix(vec3(.52,.55,.68),vec3(1.5,1.22,.98),clamp(.5+(w-e)*4.5,0.,1.));cl+=vec3(1.2,.7,.3)*pow(s,8.)*.7;c=mix(c,cl,k*.88);float ci=fb(vec3(q*vec2(.5,2.6),9.));c+=vec3(.3,.25,.22)*smoothstep(.5,.85,ci)*.4*smoothstep(.1,.4,d.y);}
        c+=vec3(1.,.82,.55)*(pow(s,60.)*.9+pow(s,900.)*7.+smoothstep(.99955,.9998,s)*45.);
        c=mix(c,vec3(.32,.42,.36)*.6,smoothstep(0.,-.12,d.y));}
      gl_FragColor=vec4(c,1.);}` });
  blit(r, m, rt); m.dispose(); rt.texture.mapping = T.EquirectangularReflectionMapping; rt.texture.userData.persistent = true;
  // Clamp the sun disc before filtering so reflections do not sparkle with fireflies.
  const pm = new T.PMREMGenerator(r), env = pm.fromEquirectangular(rt.texture).texture; pm.dispose(); env.userData.persistent = true;
  return skyCache[kind] = { tex: rt.texture, env };
}
export function applySky(renderer, scene, kind) {
  const s = bakeSky(renderer, kind); scene.environment = s.env;
  if (kind === 'studio') { scene.environmentIntensity = .75; return; }
  scene.environmentIntensity = .62;
  const m = new T.Mesh(new T.SphereGeometry(420, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: true, uniforms: { t: { value: s.tex } }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: 'varying vec3 d;uniform sampler2D t;void main(){vec3 n=normalize(d);vec2 u=vec2(atan(n.z,n.x)*.15915494+.5,asin(clamp(n.y,-1.,1.))*.31830989+.5);gl_FragColor=vec4(textureLod(t,u,0.).rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  m.frustumCulled = false; m.renderOrder = -100; scene.add(m);
}

/* ---------- post: HDR, bloom, filmic grade ---------- */
export class Post {
  constructor(r) { this.r = r; this.hurt = 0; this.w = 0; this.bloom = .2;
    const s = (f, u) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: FS, fragmentShader: 'varying vec2 vUv;' + f, uniforms: u });
    this.down = s('uniform sampler2D t;uniform vec2 p;uniform float first;void main(){vec3 c=texture2D(t,vUv).rgb*4.;c+=texture2D(t,vUv+p).rgb+texture2D(t,vUv-p).rgb+texture2D(t,vUv+vec2(p.x,-p.y)).rgb+texture2D(t,vUv+vec2(-p.x,p.y)).rgb;c*=.125;if(first>.5){c=min(c,vec3(12.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(.95,2.2,l);}gl_FragColor=vec4(c,1.);}', { t: { value: null }, p: { value: new T.Vector2() }, first: { value: 0 } });
    this.up = s('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=(texture2D(t,vUv+p).rgb+texture2D(t,vUv-p).rgb+texture2D(t,vUv+vec2(p.x,-p.y)).rgb+texture2D(t,vUv+vec2(-p.x,p.y)).rgb)*.166;c+=(texture2D(t,vUv+vec2(p.x*2.,0.)).rgb+texture2D(t,vUv-vec2(p.x*2.,0.)).rgb+texture2D(t,vUv+vec2(0.,p.y*2.)).rgb+texture2D(t,vUv-vec2(0.,p.y*2.)).rgb)*.084;gl_FragColor=vec4(c,1.);}', { t: { value: null }, p: { value: new T.Vector2() } }); this.up.blending = T.AdditiveBlending; this.up.transparent = true;
    this.out = s(`uniform sampler2D t,b;uniform float time,hurt,exposure,kb;uniform vec2 p;
      vec3 aces(vec3 v){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=A*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);return clamp(B*v,0.,1.);}
      void main(){vec2 q=vUv-.5;float r=dot(q,q);vec2 ca=q*r*.003;vec3 c=vec3(texture2D(t,vUv+ca).r,texture2D(t,vUv).g,texture2D(t,vUv-ca).b);
        vec3 bl=(texture2D(t,vUv+vec2(p.x,0.)).rgb+texture2D(t,vUv-vec2(p.x,0.)).rgb+texture2D(t,vUv+vec2(0.,p.y)).rgb+texture2D(t,vUv-vec2(0.,p.y)).rgb)*.25;c=max(c+clamp(c-bl,-.08,.08)*.35,0.);
        c+=texture2D(b,vUv).rgb*kb;c=aces(c*exposure);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.12);c=mix(c*vec3(.95,1.,1.07),c*vec3(1.04,1.005,.95),smoothstep(.15,.8,l));c*=1.-smoothstep(.16,.62,r)*.42;c=mix(c,vec3(l*.9,l*.12,l*.1),hurt*smoothstep(.05,.5,r)*.8);
        c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(vUv+fract(time),vec2(12.9898,78.233)))*43758.545)-.5)*.014;gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b: { value: null }, time: { value: 0 }, hurt: { value: 0 }, exposure: { value: 1 }, kb: { value: .2 }, p: { value: new T.Vector2() } });
  }
  size(w, h, samples) { if (this.w === w && this.h === h && this.s === samples) return; this.free(); this.w = w; this.h = h; this.s = samples; const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }; this.main = new T.WebGLRenderTarget(w, h, { ...o, samples }); this.mips = []; for (let i = 0, a = w, b = h; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(new T.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })); } }
  free() { this.main?.dispose(); this.mips?.forEach(m => m.dispose()); this.w = 0; }
  render(scene, camera, time, samples, exposure) {
    const r = this.r, v = r.getDrawingBufferSize(new T.Vector2()); this.size(v.x, v.y, samples); const ac = r.autoClear; r.setRenderTarget(this.main); r.render(scene, camera); r.setRenderTarget(null);
    let src = this.main; this.mips.forEach((m, i) => { const u = this.down.uniforms; u.t.value = src.texture; u.p.value.set(1 / src.width, 1 / src.height); u.first.value = i ? 0 : 1; blit(r, this.down, m); src = m; });
    r.autoClear = false; for (let i = 4; i > 0; i--) { const u = this.up.uniforms; u.t.value = this.mips[i].texture; u.p.value.set(.75 / this.mips[i].width, .75 / this.mips[i].height); blit(r, this.up, this.mips[i - 1]); } r.autoClear = ac;
    const u = this.out.uniforms; u.t.value = this.main.texture; u.b.value = this.mips[0].texture; u.time.value = time % 10; u.hurt.value = this.hurt; u.kb.value = this.bloom; u.exposure.value = exposure; u.p.value.set(1 / v.x, 1 / v.y); blit(r, this.out, null);
  }
}

/* ---------- weapons: bevelled silhouettes, forward = -Z, metres, origin at the trigger ---------- */
function ext(pts, width, material, parent, bevel = .004, holes = []) { const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))); holes.forEach(h => s.holes.push(new T.Path(h.map(p => new T.Vector2(p[0], p[1]))))); const g = new T.ExtrudeGeometry(s, { depth: Math.max(.001, width - bevel * 2), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -width / 2 + bevel); g.rotateY(Math.PI / 2); const m = new T.Mesh(g, material); parent.add(m); return m; }
const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
export const GUN = {
  rifle: { sight: .112, len: .62, hold: .34, stock: -.27 }, smg: { sight: .105, len: .4, hold: .24, stock: -.2 }, pistol: { sight: .058, len: .2, hold: .035, stock: 0 }, shotgun: { sight: .066, len: .7, hold: .36, stock: -.3 }, sniper: { sight: .108, len: .95, hold: .34, stock: -.31 }
};
let gunMats = null;
export function createGun(type, accentColor) {
  const G = GUN[type], g = new T.Group();
  gunMats ||= { body: () => std(0x59636c, .5, .5, { normalMap: surfaceMaps('metal').normalMap }), poly: () => std(0x2b3035, .7, .08), steel: () => std(0x8c959c, .26, .95), dark: () => std(0x1b1f23, .4, .7) };
  const body = gunMats.body(), poly = gunMats.poly(), steel = gunMats.steel(), dark = gunMats.dark(), paint = std(accentColor, .32, .35), led = glow(accentColor, 2.4);
  const E = (p, w, m, b, h) => ext(p, w, m, g, b, h), tube = (r, a, b, y, m, r2 = r, seg = 18) => { const c = new T.Mesh(new T.CylinderGeometry(r2, r, b - a, seg), m); c.rotation.x = -Math.PI / 2; c.position.set(0, y, -(a + b) / 2); g.add(c); return c; };
  const rail = (a, b, y) => { E(rect(a, y, b, y + .006), .021, dark, .001); const geo = []; for (let x = a + .006; x < b; x += .012) { const q = new T.BoxGeometry(.023, .005, .0062); q.translate(0, y + .009, -x); geo.push(q); } g.add(new T.Mesh(mergeGeometries(geo), dark)); };
  const slots = (a, b, y, w, n, h = .012) => { const geo = []; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const q = new T.CapsuleGeometry(h / 2, (b - a) / n * .45, 3, 8); q.rotateX(Math.PI / 2); q.scale(.25, 1, 1); q.translate(s * w / 2, y, -(a + (i + .5) * (b - a) / n)); geo.push(q); } g.add(new T.Mesh(mergeGeometries(geo), dark)); };
  const guard = (a, b) => { E([[a, -.012], [a + .004, -.044], [a + .016, -.052], [b - .008, -.052], [b, -.04], [b, -.012]], .012, poly, .002, [[[a + .007, -.012], [a + .01, -.04], [a + .018, -.045], [b - .011, -.045], [b - .007, -.038], [b - .007, -.012]]]); E([[.018, -.008], [.026, -.008], [.024, -.024], [.03, -.038], [.024, -.037], [.017, -.024]], .007, steel, .001); };
  const grip = (x = 0) => E([[x + .01, -.004], [x - .012, -.05], [x - .036, -.112], [x - .072, -.108], [x - .058, -.05], [x - .046, -.004]], .031, poly, .007);
  const holo = (x, y) => { E(rect(x - .035, y, x + .035, y + .012), .034, dark, .003); const f = E([[x + .012, y + .01], [x + .012, y + .058], [x + .026, y + .058], [x + .03, y + .01]], .046, dark, .003); f.visible = false; for (const s of [-1, 1]) { const p = E([[x - .012, y + .01], [x - .004, y + .054], [x + .026, y + .054], [x + .032, y + .01]], .004, dark, .001); p.position.x = s * .022; } E(rect(x - .003, y + .051, x + .026, y + .055), .046, dark, .001); const gl = new T.Mesh(new T.PlaneGeometry(.04, .042), new T.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: .1, roughness: .05, metalness: .2, depthWrite: false })); gl.position.set(0, y + .032, -(x + .012)); g.add(gl); const tx = cv('reticle', 64, k => { k.strokeStyle = k.fillStyle = '#fff'; k.lineWidth = 3; k.beginPath(); k.arc(32, 32, 21, 0, 7); k.stroke(); k.beginPath(); k.arc(32, 32, 3, 0, 7); k.fill(); }); const re = new T.Mesh(new T.PlaneGeometry(.022, .022), new T.MeshBasicMaterial({ map: tx, color: new T.Color(4, .35, .25), transparent: true, blending: T.AdditiveBlending, depthWrite: false })); re.position.set(0, G.sight, -(x + .0125)); re.renderOrder = 5; g.add(re); };
  let mag, bolt, pump, magX = .09;
  if (type === 'rifle') {
    E([[-.055, -.01], [-.055, .028], [.2, .028], [.2, -.004], [.13, -.018], [.062, -.018], [.05, -.01]], .038, body, .004); E([[-.06, .026], [-.06, .058], [-.045, .066], [.2, .066], [.21, .058], [.21, .026]], .042, body, .006);
    E([[.21, .008], [.21, .062], [.43, .06], [.44, .05], [.44, .02], [.43, .01]], .044, poly, .008); slots(.225, .43, .037, .046, 5); rail(-.05, .43, .066); E(rect(.22, .004, .4, .0085), .02, dark, .001);
    tube(.0085, .44, .56, .04, steel); tube(.0125, .555, .62, .04, dark, .0115); slots(.57, .612, .04, .025, 2, .006); tube(.014, -.15, -.055, .042, dark);
    E([[-.14, .062], [-.14, .012], [-.19, -.004], [-.262, -.056], [-.274, -.054], [-.274, .066], [-.26, .07]], .036, poly, .007, [[[-.18, .03], [-.2, .012], [-.245, -.018], [-.248, .036]]]); E(rect(-.284, -.056, -.274, .07), .036, dark, .004);
    grip(); guard(-.002, .062); holo(.06, .078); mag = E([[.07, 0], [.122, 0], [.134, -.07], [.158, -.15], [.106, -.166], [.084, -.08]], .024, poly, .004); magX = .096;
    bolt = E(rect(.06, .04, .115, .054), .0445, steel, .001); E(rect(.12, .034, .195, .0385), .0435, led, .0005); E([[-.04, .004], [-.04, .02], [.0, .02], [.012, .004]], .0405, paint, .001); E(rect(.23, .052, .3, .058), .0455, paint, .001);
  } else if (type === 'smg') {
    E([[-.07, -.01], [-.07, .05], [-.055, .06], [.19, .06], [.2, .05], [.2, -.002], [.12, -.014], [.05, -.012]], .044, body, .007); E([[.2, .006], [.2, .056], [.3, .054], [.31, .044], [.31, .014], [.3, .008]], .04, poly, .008); slots(.21, .3, .032, .042, 3); rail(-.05, .19, .06);
    tube(.015, .3, .4, .033, dark, .014); tube(.008, .4, .405, .033, steel); for (const s of [-1, 1]) { const q = E(rect(-.2, .036, -.06, .042), .005, steel, .001); q.position.x = s * .02; } E([[-.214, .05], [-.214, -.05], [-.2, -.05], [-.198, .05]], .044, poly, .005);
    grip(); guard(-.002, .058); holo(.06, .071); mag = E([[.066, 0], [.1, 0], [.108, -.09], [.12, -.18], [.086, -.184], [.074, -.09]], .022, dark, .003); magX = .084; bolt = E(rect(.06, .036, .11, .048), .0465, steel, .001); E(rect(.115, .03, .185, .0345), .0455, led, .0005); E(rect(-.055, .008, .0, .02), .0455, paint, .001);
  } else if (type === 'pistol') {
    E([[-.05, .012], [-.05, .036], [-.044, .042], [.145, .042], [.152, .034], [.152, .012]], .027, steel, .004); const se = []; for (let i = 0; i < 7; i++) { const q = new T.BoxGeometry(.0285, .022, .0022); q.translate(0, .027, .042 - i * .005); se.push(q); } g.add(new T.Mesh(mergeGeometries(se), dark)); E([[-.045, -.008], [-.045, .012], [.148, .012], [.144, -.002], [.05, -.008]], .025, poly, .003); tube(.006, .15, .164, .028, dark); E([[.075, -.02], [.075, -.004], [.13, -.004], [.13, -.016]], .018, dark, .003); tube(.005, .13, .134, -.011, led);
    grip(-.004); guard(-.004, .05); bolt = E(rect(.03, .028, .07, .038), .0285, dark, .001); E(rect(.075, .021, .135, .0245), .0282, led, .0005); for (const s of [-1, 1]) { const q = E(rect(-.042, .042, -.034, .058), .005, dark, .001); q.position.x = s * .006; } E(rect(.136, .042, .143, .058), .003, led, .0005); mag = E([[-.05, -.09], [-.012, -.09], [-.02, -.12], [-.074, -.116]], .026, dark, .003); magX = -.04;
  } else if (type === 'shotgun') {
    E([[-.06, -.01], [-.07, .02], [-.05, .052], [.19, .052], [.2, .044], [.2, -.004], [.06, -.012]], .04, body, .006); tube(.0115, .2, .7, .04, steel); tube(.0125, .2, .6, .012, dark); E(rect(.58, .0, .595, .05), .026, dark, .003); rail(-.04, .18, .052);
    pump = tube(.022, .28, .44, .014, poly, .022, 10); const ri = []; for (let i = 0; i < 7; i++) { const q = new T.TorusGeometry(.0222, .0018, 5, 10); q.rotateX(Math.PI / 2); q.translate(0, -.06 + i * .02, 0); ri.push(q); } pump.add(new T.Mesh(mergeGeometries(ri), dark));
    E([[-.055, .034], [-.052, -.006], [-.1, -.03], [-.29, -.068], [-.302, -.066], [-.302, .036], [-.29, .042]], .036, std(0x4b2b17, .5, .02, { normalMap: surfaceMaps('wood').normalMap }), .009); E(rect(-.314, -.068, -.302, .042), .036, dark, .004); grip(-.006); guard(-.002, .06);
    bolt = E(rect(.07, .024, .14, .04), .0425, steel, .001); E(rect(.02, .006, .05, .018), .0425, paint, .001); E(rect(.145, .014, .19, .018), .0425, led, .0005); const sh = []; for (let i = 0; i < 4; i++) { const q = new T.CylinderGeometry(.0095, .0095, .05, 10); q.translate(-.032, .02, -(.04 + i * .024)); sh.push(q); } g.add(new T.Mesh(mergeGeometries(sh), paint)); const bead = new T.Mesh(new T.SphereGeometry(.0045, 8, 8), led); bead.position.set(0, .0605, -.69); g.add(bead); E(rect(.02, .062, .028, .066), .02, dark, .001); mag = pump; magX = .3;
  } else {
    E([[-.06, -.012], [-.06, .04], [-.045, .052], [.24, .05], [.25, .04], [.25, .004], [.13, -.016]], .042, body, .006); E([[.25, .006], [.25, .044], [.5, .038], [.5, .014]], .036, poly, .007); slots(.27, .49, .026, .038, 6, .009); tube(.0135, .5, .84, .034, steel, .0105); tube(.0175, .84, .95, .034, dark, .0165); slots(.85, .94, .034, .035, 3, .007); rail(-.04, .22, .05);
    E([[-.05, .034], [-.05, -.006], [-.1, -.012], [-.17, -.014], [-.2, -.05], [-.3, -.062], [-.312, -.058], [-.312, .046], [-.3, .05], [-.13, .05]], .038, poly, .008, [[[-.12, .012], [-.17, .006], [-.2, -.022], [-.16, -.0], [-.12, .002]]]); E(rect(-.324, -.06, -.312, .05), .036, dark, .004); E([[-.26, .05], [-.26, .064], [-.12, .064], [-.11, .05]], .03, poly, .005);
    grip(); guard(-.002, .06); tube(.0165, -.03, .2, G.sight, dark); tube(.0165, .2, .25, G.sight, dark, .026); tube(.026, .25, .3, G.sight, dark, .026); tube(.021, -.08, -.03, G.sight, dark, .0165); for (const x of [.03, .15]) E(rect(x, .056, x + .022, G.sight), .03, dark, .003); const kn = tube(.012, .08, .104, G.sight + .022, dark); kn.rotation.x = 0; for (const [z, r] of [[-.3005, .0235], [.0805, .019]]) { const l = new T.Mesh(new T.CircleGeometry(r, 24), new T.MeshStandardMaterial({ color: 0x3a1a66, roughness: .03, metalness: 1, emissive: accentColor, emissiveIntensity: .12 })); l.position.set(0, G.sight, z); if (z < 0) l.rotation.y = Math.PI; g.add(l); }
    mag = E([[.08, 0], [.15, 0], [.154, -.066], [.086, -.07]], .028, dark, .004); magX = .115; bolt = new T.Mesh(new T.CapsuleGeometry(.0055, .045, 4, 8), steel); bolt.position.set(.044, .02, -.04); bolt.rotation.z = .9; g.add(bolt); E(rect(.16, .02, .235, .0245), .0435, led, .0005); for (const s of [-1, 1]) { const l = new T.Mesh(new T.CylinderGeometry(.005, .004, .2, 8), dark); l.position.set(s * .024, .006, -.4); l.rotation.x = Math.PI / 2 - .05; g.add(l); }
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const muzzle = new T.Object3D(); muzzle.position.set(0, type === 'pistol' ? .028 : type === 'smg' ? .033 : .038, -G.len); g.add(muzzle);
  // Hand sockets: position, finger direction, palm normal (weapon space).
  const two = type === 'pistol';
  Object.assign(g.userData, { type, muzzle, magazine: mag, bolt, pump, sightY: G.sight, magX, baseMagY: mag.position.y,
    handR: { p: V(.012, -.032, .05), f: V(-.12, -.32, -1), n: V(-1, -.05, .1) }, handL: two ? { p: V(-.022, -.05, .048), f: V(.35, -.3, -1), n: V(1, .1, 0) } : { p: V(-.03, type === 'shotgun' ? -.022 : -.018, -G.hold + .06), f: V(.42, .12, -1), n: V(.75, 1, .1) } });
  return g;
}

/* ---------- fighters: motion-captured body, procedural aim, two-bone hand IK ---------- */
let rig = null;
export async function loadFighter() {
  if (rig) return rig;
  const url = new URL('./arena/fighter.glb', import.meta.url).href; let g, err;
  for (let i = 0; i < 3 && !g; i++) try { g = await new GLTFLoader().loadAsync(url); } catch (e) { err = e; await new Promise(r => setTimeout(r, 1200)); }
  if (!g) throw err;
  g.scene.traverse(o => { o.name = o.name.replace(/^mixamorig:?/, ''); });
  g.animations.forEach(a => { a.tracks.forEach(t => { t.name = t.name.replace(/mixamorig:?/, ''); }); a.tracks = a.tracks.filter(t => !/Thumb|Index|Middle|Ring|Pinky/.test(t.name)); });
  g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.geometry) o.geometry.userData.persistent = true; }); const wrap = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI), rest = {}, curl = {};
  for (const s of ['Left', 'Right']) { const q = g.scene.getObjectByName(s + 'Hand').getWorldQuaternion(new T.Quaternion()); rest[s] = wrap.clone().multiply(q); const sx = s === 'Left' ? 1 : -1, axis = V(sx, 0, 0).cross(V(0, -1, 0)).applyQuaternion(wrap.clone().invert()); g.scene.traverse(b => { const m = b.name.match(new RegExp('^' + s + 'Hand(Thumb|Index|Middle|Ring|Pinky)([123])')); if (m) { const a = axis.clone(); if (m[1] === 'Thumb') a.set(.85, sx * .5, 0).applyQuaternion(wrap.clone().invert()).normalize(); curl[b.name] = { q: b.quaternion.clone(), axis: a.applyQuaternion(b.getWorldQuaternion(new T.Quaternion()).invert()), k: m[1] === 'Thumb' ? .5 : m[2] === '1' ? .75 : 1.05 }; } }); }
  return rig = { scene: g.scene, clips: Object.fromEntries(g.animations.map(a => [a.name, a])), rest, curl, skins: {} };
}
const TEAM = { Enzo: { armor: [205, 222, 238], accent: [22, 150, 255], suit: [24, 38, 62], glow: 0x22c4ff }, Mathias: { armor: [188, 56, 42], accent: [255, 206, 74], suit: [38, 34, 40], glow: 0xff7a3c } };
export const teamGlow = n => TEAM[n]?.glow || TEAM.Enzo.glow;
function teamSkin(name) {
  if (rig.skins[name]) return rig.skins[name]; const src = rig.scene.getObjectByName('vanguard_Mesh').material, im = src.map.image, N = im.width, c = document.createElement('canvas'); c.width = c.height = N; const k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(im, 0, 0, N, N); const d = k.getImageData(0, 0, N, N), p = d.data, orm = new Uint8Array(N * N * 4), P = TEAM[name] || TEAM.Enzo;
  for (let i = 0; i < p.length; i += 4) { const r = p[i], g = p[i + 1], b = p[i + 2], mx = Math.max(r, g, b); let ro = .85, me = 0;
    if (mx > 6) { if (r > g * 1.75 && r > 70) { const l = r / 175; p[i] = clamp(P.accent[0] * l, 0, 255); p[i + 1] = clamp(P.accent[1] * l, 0, 255); p[i + 2] = clamp(P.accent[2] * l, 0, 255); ro = .3; me = .2; }
      else if (r > 84 && r > b * 1.22) { const l = (r * .5 + g * .5) / 188, w = clamp((l - .45) * 3, 0, 1); p[i] = clamp(P.armor[0] * l, 0, 255); p[i + 1] = clamp(P.armor[1] * l, 0, 255); p[i + 2] = clamp(P.armor[2] * l, 0, 255); ro = lerp(.55, .3, w); me = lerp(.7, .28, w); }
      else if (b > r * 1.1) { const l = mx / 110; p[i] = clamp(96 * l, 0, 255); p[i + 1] = clamp(106 * l, 0, 255); p[i + 2] = clamp(118 * l, 0, 255); ro = .3; me = .92; }
      else { const l = mx / 62; p[i] = clamp(P.suit[0] * l, 0, 255); p[i + 1] = clamp(P.suit[1] * l, 0, 255); p[i + 2] = clamp(P.suit[2] * l, 0, 255); } }
    orm[i] = 255; orm[i + 1] = ro * 255; orm[i + 2] = me * 255; orm[i + 3] = 255; }
  k.putImageData(d, 0, 0); const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.flipY = false; map.anisotropy = 8; const om = new T.DataTexture(orm, N, N); om.magFilter = T.LinearFilter; om.minFilter = T.LinearMipmapLinearFilter; om.generateMipmaps = true; om.needsUpdate = true; src.normalMap.userData.persistent = map.userData.persistent = om.userData.persistent = true;
  return rig.skins[name] = { map, om, normal: src.normalMap };
}
function dressBody(root, name) { const s = teamSkin(name), body = new T.MeshStandardMaterial({ map: s.map, normalMap: s.normal, roughnessMap: s.om, metalnessMap: s.om, roughness: 1, metalness: 1 }), visor = new T.MeshStandardMaterial({ color: 0x05080c, roughness: .08, metalness: .9, emissive: teamGlow(name), emissiveIntensity: .2 }); root.traverse(o => { if (o.isSkinnedMesh) { o.material = o.name.includes('visor') ? visor : body; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.raycast = () => {}; } }); }
const qa = new T.Quaternion(), qb = new T.Quaternion(), qc = new T.Quaternion(), m4 = new T.Matrix4(), m5 = new T.Matrix4();
function setWorldQ(b, q) { b.parent.getWorldQuaternion(qc).invert(); b.quaternion.copy(qc.multiply(q)); b.updateMatrixWorld(true); }
function swing(b, from, to) { qa.setFromUnitVectors(from.normalize(), to.normalize()); b.getWorldQuaternion(qb); setWorldQ(b, qa.multiply(qb)); }
const wp = o => o.getWorldPosition(new T.Vector3());
function handQ(side, f, n, base) { // map rest basis (fingers, palm) to the requested one
  const sx = side === 'Left' ? 1 : -1, F = f.clone().normalize(), N = n.clone().addScaledVector(F, -n.dot(F)).normalize(); m4.makeBasis(V(sx, 0, 0), V(0, -1, 0), V(sx, 0, 0).cross(V(0, -1, 0))); m5.makeBasis(F, N, F.clone().cross(N)); m5.multiply(m4.transpose()); return new T.Quaternion().setFromRotationMatrix(m5).multiply(rig.rest[side]);
}
function reach(B, side, p, q, pole) {
  const u = B[side + 'Arm'], l = B[side + 'ForeArm'], h = B[side + 'Hand'], A = wp(u), b = wp(l), c = wp(h), x = A.distanceTo(b), y = b.distanceTo(c), dir = p.clone().sub(A), d = clamp(dir.length(), Math.abs(x - y) + .01, x + y - .002); dir.normalize(); const ca = clamp((x * x + d * d - y * y) / (2 * x * d), -1, 1), pp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(), e = A.clone().addScaledVector(dir, x * ca).addScaledVector(pp, x * Math.sqrt(1 - ca * ca));
  swing(u, b.sub(A), e.sub(A)); const b2 = wp(l); swing(l, wp(h).sub(b2), p.clone().sub(b2)); setWorldQ(h, q);
}
const bonesOf = r => { const B = {}; r.traverse(o => { if (o.isBone) B[o.name] = o; }); return B; };
function curlHands(B, amount = 1) { for (const n in rig.curl) if (B[n]) { const c = rig.curl[n]; B[n].quaternion.copy(c.q).multiply(qa.setFromAxisAngle(c.axis, c.k * amount * (/RightHandIndex/.test(n) ? .55 : 1))); } }
function socket(gun, side) { const s = gun.userData['hand' + side[0]], q = gun.getWorldQuaternion(new T.Quaternion()); return { p: gun.localToWorld(s.p.clone()), f: s.f.clone().applyQuaternion(q), n: s.n.clone().applyQuaternion(q) }; }
function grab(B, side, gun, pole, override) { const s = socket(gun, side); if (override) s.p.copy(override); const back = s.f.clone().normalize(); reach(B, side, s.p.addScaledVector(back, -.085), handQ(side, s.f, s.n), pole); }

export function createFighter(name, gun) {
  const g = new T.Group(), holder = new T.Group(), model = cloneSkinned(rig.scene); g.name = name; holder.rotation.y = Math.PI; holder.add(model); g.add(holder); dressBody(model, name); g.add(gun);
  const mx = new T.AnimationMixer(model), act = {}; for (const n of ['Idle', 'Walk', 'Run']) { act[n] = mx.clipAction(rig.clips[n]); act[n].play(); act[n].setEffectiveWeight(n === 'Idle' ? 1 : 0); }
  const B = bonesOf(model); curlHands(B);
  // Simple invisible capsules keep hit detection exact and cheap; the detailed skin is never ray-tested.
  const hm = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); for (const [r, h, y, z] of [[.17, .04, 1.68, .03], [.29, .34, 1.2, 0], [.23, .42, .5, 0]]) { const h2 = new T.Mesh(new T.CapsuleGeometry(r, h, 3, 8), hm); h2.position.set(0, y, z); h2.userData.fighter = name; h2.userData.hitbox = true; g.add(h2); }
  const halo = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), new T.MeshBasicMaterial({ map: softTex(), color: 0, transparent: true, opacity: .55, depthWrite: false })); halo.rotation.x = -Math.PI / 2; halo.position.y = .035; halo.renderOrder = 1; g.add(halo);
  g.userData = { character: name, fighter: name, parts: { gun, body: holder }, P: { mx, act, B, holder, model, halo, phase: Math.random(), last: null, vel: V(), prev: null, hip: 0, aim: 0, kick: 0, down: 0, seed: Math.random() * 9 }, motion: { pitch: 0, aim: 1, down: false, victory: false } };
  animateFighter(g, 0); return g;
}
export function animateFighter(g, t) {
  const S = g.userData.P, M = g.userData.motion; if (!S) return; const dt = S.last === null ? 0 : clamp(t - S.last, 0, .1); S.last = t; const { act, B, holder } = S, gun = g.userData.parts.gun;
  if (S.prev && dt > 0) { const v = g.position.clone().sub(S.prev); v.y = 0; if (v.length() < 2) S.vel.lerp(v.divideScalar(dt), 1 - Math.exp(-10 * dt)); else S.vel.set(0, 0, 0); } (S.prev ||= V()).copy(g.position);
  const spd = S.vel.length(), yaw = g.rotation.y, lz = S.vel.x * Math.sin(yaw) + S.vel.z * Math.cos(yaw), lx = S.vel.x * Math.cos(yaw) - S.vel.z * Math.sin(yaw), back = lz < -.35 * spd;
  let hip = spd > .3 ? Math.atan2(back ? -lx : lx, Math.abs(lz)) : 0; S.hip = damp(S.hip, clamp(hip, -1.25, 1.25), 9, dt);
  const mv = clamp(spd / 1.1, 0, 1), run = clamp((spd - 1.9) / 1.9, 0, 1), stride = lerp(1.55, 3.3, run); S.phase = (((S.phase + dt * spd / stride * (back ? -1 : 1)) % 1) + 1) % 1;
  act.Idle.setEffectiveWeight(1 - mv); act.Walk.setEffectiveWeight(mv * (1 - run)); act.Run.setEffectiveWeight(mv * run); act.Idle.time = (t + S.seed) % rig.clips.Idle.duration; act.Walk.time = S.phase * rig.clips.Walk.duration; act.Run.time = S.phase * rig.clips.Run.duration; S.mx.update(0);
  S.down = damp(S.down, M.down ? 1 : 0, M.down ? 5 : 30, dt); const D = S.down, crouch = M.crouch ? 1 : 0; S.cr = damp(S.cr || 0, crouch, 10, dt); const lean = clamp(-lx * .012, -.09, .09);
  holder.rotation.set(-D * 1.45, Math.PI + S.hip, lean, 'YXZ'); holder.position.set(0, D * .16 - S.cr * .42, -D * .1); S.halo.material.opacity = .55 * (1 - D * .4);
  if (S.cr > .02 && D < .5) for (const s of ['Left', 'Right']) { B[s + 'UpLeg'].rotateX(-S.cr * 1.05); B[s + 'Leg'].rotateX(-S.cr * -1.75); B[s + 'Foot'].rotateX(-S.cr * .7); }
  g.updateMatrixWorld(true); const gq = g.getWorldQuaternion(new T.Quaternion()), rx = V(1, 0, 0).applyQuaternion(gq), up = V(0, 1, 0).applyQuaternion(gq), fw = V(0, 0, 1).applyQuaternion(gq);
  const turn = (b, ax, a) => { b.getWorldQuaternion(qb); setWorldQ(b, qa.setFromAxisAngle(ax, a).multiply(qb)); };
  if (M.victory) { S.kick = 0; const w = Math.sin(t * 4) * .5 + .5; gun.visible = true; gun.position.set(-.34, .98, .1); gun.rotation.set(1.05, Math.PI - .15, 0); curlHands(B, 1); g.updateMatrixWorld(true); reach(B, 'Left', g.localToWorld(V(.34, 1.98 + w * .1, .06)), handQ('Left', V(0, 1, .1).applyQuaternion(gq), V(0, 0, 1).applyQuaternion(gq)), V(.6, -.6, -.4).applyQuaternion(gq)); grab(B, 'Right', gun, V(-.7, -.5, -.5).applyQuaternion(gq)); turn(B.Head, rx, -.16); return; }
  S.aim = damp(S.aim, M.aim, 7, dt || .016); S.kick = damp(S.kick, 0, 16, dt); const pitch = M.pitch * S.aim, A = S.aim;
  if (D < .05) { turn(B.Spine, up, -S.hip * .6 - .16 * A); turn(B.Spine1, up, -S.hip * .4 - .12 * A); turn(B.Spine1, rx, -pitch * .4 + .06 * A); turn(B.Spine2, rx, -pitch * .35); turn(B.Neck, up, .16 * A); turn(B.Head, up, .1 * A); turn(B.Head, rx, -pitch * .2 + .04); }
  // Weapon rides the right shoulder pocket: low-ready when relaxed, eye line when engaged.
  const sh = g.worldToLocal(wp(B.RightArm)), breath = Math.sin(t * 1.7 + S.seed) * .004, type = gun.userData.type, pis = type === 'pistol', st = GUN[type].stock; const px = lerp(-.1, sh.x * .52, A), py = lerp(sh.y - .3, sh.y + .03, A) + breath, pz = lerp(sh.z + .34, sh.z + (pis ? .44 : .06 - st), A) - S.kick * .05;
  gun.position.set(px, py + Math.sin(pitch) * .22, pz - Math.abs(Math.sin(pitch)) * .04); gun.rotation.set(lerp(-.62, 0, A) + pitch + S.kick * .05, Math.PI + lerp(.62, 0, A), 0, 'YXZ'); if (D > .02) { gun.position.y = lerp(gun.position.y, .1, D); gun.position.z += D * .5; gun.rotation.z = D * 1.4; }
  gun.updateMatrixWorld(true); if (D < .3) { grab(B, 'Right', gun, rx.clone().multiplyScalar(-.55).addScaledVector(up, -1).addScaledVector(fw, -.3)); grab(B, 'Left', gun, rx.clone().multiplyScalar(.45).addScaledVector(up, -1)); }
}

/* first-person arms cut from the same body so sleeves and gloves match the fighter */
export function viewPatch(material, U) { material.onBeforeCompile = s => { s.uniforms.uVM = U; s.vertexShader = 'uniform float uVM;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.xy*=uVM;gl_Position.z=mix(-gl_Position.w,gl_Position.z,.06);'); }; material.customProgramCacheKey = () => 'vm'; return material; }
export function createArms(name) {
  const out = { group: new T.Group() };
  for (const side of ['Left', 'Right']) { const model = cloneSkinned(rig.scene), h = new T.Group(); h.rotation.y = Math.PI; h.add(model); const w = new T.Group(); w.rotation.y = Math.PI; w.add(h); out.group.add(w); dressBody(model, name); model.traverse(o => { if (!o.isSkinnedMesh) return; o.material.color.set(0x9aa6b2); if (o.name.includes('visor')) { o.visible = false; return; } const done = (rig.armGeo ||= {})[side + o.name]; if (done) { o.geometry = done; return; } const G = o.geometry, si = G.attributes.skinIndex, sw = G.attributes.skinWeight, ok = o.skeleton.bones.map(b => b.name.startsWith(side) && /Arm|Hand/.test(b.name)), dom = i => { let k = 0, m = -1; for (let j = 0; j < 4; j++) { const x = sw.getComponent(i, j); if (x > m) { m = x; k = si.getComponent(i, j); } } return ok[k]; }; const ix = G.index, keep = []; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (dom(a) && dom(b) && dom(c)) keep.push(a, b, c); } const n = new T.BufferGeometry(); for (const k in G.attributes) n.setAttribute(k, G.attributes[k]); n.setIndex(keep); n.userData.persistent = true; rig.armGeo[side + o.name] = n; o.geometry = n; }); const B = bonesOf(model); curlHands(B); out[side] = { w, B }; }
  return out;
}
const SHO = { Left: V(-.2, -.4, -.12), Right: V(.27, -.36, .06) };
export function poseArms(arms, gun, rigGroup, leftOverride) {
  rigGroup.updateWorldMatrix(true, true); const q = rigGroup.getWorldQuaternion(new T.Quaternion());
  for (const side of ['Left', 'Right']) { const { w, B } = arms[side]; w.position.set(0, 0, 0); w.updateMatrixWorld(true); const at = rigGroup.worldToLocal(wp(B[side + 'Arm'])); w.position.copy(SHO[side]).sub(at); w.updateMatrixWorld(true); grab(B, side, gun, (side === 'Left' ? V(-.8, -1, .1) : V(.8, -1, .2)).applyQuaternion(q), side === 'Left' ? leftOverride : null); }
}

/* ---------- textures for effects ---------- */
const fxTex = {}; function cv(k, n, f) { return fxTex[k] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.userData.persistent = true; return t; })(); }
export const softTex = () => cv('soft', 64, (k, n) => { const g = k.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(0, 0, n, n); });
const flashTex = () => cv('flash', 128, (k, n) => { k.translate(64, 64); for (let i = 0; i < 9; i++) { k.save(); k.rotate(i * .7 + hash(i, 1, 1)); const l = 28 + hash(i, 2, 1) * 34, g = k.createLinearGradient(0, 0, l, 0); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,190,90,0)'); k.fillStyle = g; k.beginPath(); k.moveTo(0, -8); k.lineTo(l, 0); k.lineTo(0, 8); k.fill(); k.restore(); } const g = k.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,210,140,0)'); k.fillStyle = g; k.fillRect(-64, -64, n, n); });
const smokeTex = () => cv('smoke', 128, (k, n) => { const d = k.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - 64, y - 64) / 64, a = clamp((1 - r) * 1.7, 0, 1) * clamp(fbm(x / n, y / n, 5, 4, 77) * 2 - .55, 0, 1), i = (y * n + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = a * 255; } k.putImageData(d, 0, 0); });
const holeTex = () => cv('hole', 64, k => { const g = k.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, 'rgba(4,4,5,1)'); g.addColorStop(.2, 'rgba(10,9,8,.95)'); g.addColorStop(.34, 'rgba(70,62,54,.6)'); g.addColorStop(1, 'rgba(40,34,30,0)'); k.fillStyle = g; k.fillRect(0, 0, 64, 64); });
const add = o => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, ...o });
export function muzzleFlash() { const g = new T.Group(), m = add({ map: flashTex(), color: new T.Color(5, 3.2, 1.5), side: T.DoubleSide }); const a = new T.Mesh(new T.PlaneGeometry(.24, .24), m); g.add(a); for (const r of [0, Math.PI / 2]) { const b = new T.Mesh(new T.PlaneGeometry(.34, .11), m); b.rotation.set(0, Math.PI / 2, 0); b.rotateX(r); b.position.z = -.11; g.add(b); } return g; }
const boxG = new T.BoxGeometry(1, 1, 1), sparkM = {}, planeG = new T.PlaneGeometry(1, 1);
export const FX = {
  tracer(a, b, color) { const l = a.distanceTo(b), m = new T.Mesh(boxG, add({ color: new T.Color(color).multiplyScalar(5), opacity: .85 })); m.position.copy(a).lerp(b, .5); m.lookAt(b); m.scale.set(.012, .012, l); return m; },
  spark(color) { const m = new T.Mesh(boxG, sparkM[color] ||= add({ color: new T.Color(color).multiplyScalar(4) })); const s = .008 + Math.random() * .012; m.scale.set(s, s, s * 5); return m; },
  puff(color, size, opacity = .5) { const s = new T.Sprite(new T.SpriteMaterial({ map: smokeTex(), color, transparent: true, opacity, depthWrite: false, rotation: Math.random() * 6 })); s.scale.setScalar(size); s.raycast = () => {}; return s; },
  hole(hit) { const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld), m = new T.Mesh(planeG, new T.MeshBasicMaterial({ map: holeTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.position.copy(hit.point).addScaledVector(n, .008); m.lookAt(hit.point.clone().add(n)); m.rotateZ(Math.random() * 6); m.scale.setScalar(.09 + Math.random() * .05); return m; }
};

/* ---------- world dressing ---------- */
const bakeMerge = (list, material, parent, shadow = true) => { if (!list.length) return null; const m = new T.Mesh(mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g)), material); m.castShadow = shadow; m.receiveShadow = true; m.raycast = () => {}; parent.add(m); return m; };
const bx = (w, h, d, x, y, z, tile = 3, ry = 0) => { const g = boxUV(new T.BoxGeometry(w, h, d), w, h, d, tile); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
const timeU = { value: 0 }, camU = { value: V() };
export const tick = (t, cam) => { timeU.value = t; if (cam) camU.value.copy(cam); };

function water(w, d, { deep, shallow, shore = 0, waves = 1, seg = 1 }) {
  return new T.Mesh(new T.PlaneGeometry(w, d, seg, seg), new T.ShaderMaterial({ transparent: false, uniforms: { t: timeU, n: { value: surfaceMaps('sand').normalMap }, sky: { value: null }, sun: { value: SUN }, deep: { value: new T.Color(deep) }, sh: { value: new T.Color(shallow) }, shore: { value: shore }, k: { value: waves } }, vertexShader: `varying vec3 w;uniform float t,k;void main(){vec4 p=modelMatrix*vec4(position,1.);if(k>1.){p.y+=sin(p.x*.09+t*.8)*.12+sin(p.z*.16-t*1.1)*.14;}w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`, fragmentShader: `varying vec3 w;uniform float t,shore,k;uniform sampler2D n;uniform vec3 sun,deep,sh;
    vec3 N(vec2 p){vec2 a=texture2D(n,p*.11+t*vec2(.013,.019)).xy-.5,b=texture2D(n,p.yx*.17-t*vec2(.017,.011)).xy-.5,c=texture2D(n,p*.027+t*.006).xy-.5;return normalize(vec3((a+b+c*1.3)*.5*k,1.)).xzy;}
    void main(){vec3 v=normalize(cameraPosition-w);float dist=length(cameraPosition-w);vec3 q=N(w.xz);q=normalize(mix(q,vec3(0.,1.,0.),clamp(dist/260.,0.,.8)));float f=.03+.97*pow(1.-max(dot(q,v),0.),5.);vec3 r=reflect(-v,q);float y=max(r.y,0.);vec3 s=mix(vec3(1.,.72,.5),vec3(.36,.6,.86),smoothstep(0.,.25,y));s=mix(s,vec3(.09,.26,.56),smoothstep(.2,.8,y));float sd=max(dot(r,sun),0.);
      vec3 c=mix(sh,deep,shore>0.?smoothstep(0.,38.,w.z-shore):.35);float ca=pow(abs(sin(w.x*2.1+q.x*9.+t)*sin(w.z*2.3+q.z*9.-t*.8)),6.);if(shore<=0.)c+=sh*ca*.5;c=mix(c,s,f*.85);c+=vec3(1.,.78,.48)*(pow(sd,220.)*6.+pow(sd,24.)*.22);
      if(shore>0.){float e=w.z-shore+sin(w.x*.35+t*.5)*.7+q.x*3.;float fo=smoothstep(1.8,.2,abs(e-1.6-sin(t*.55)*1.2))+smoothstep(.55,.95,sin(e*.55-t*.9)*.5+.5)*smoothstep(26.,4.,e)*step(.02,q.x+.1)*.45;c=mix(c,vec3(1.,.97,.93),clamp(fo,0.,1.)*.75);}
      float fg=1.-exp(-pow(dist*.0021,2.));c=mix(c,vec3(.86,.72,.62),fg);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
}
function windMat(material, amp, key) { material.onBeforeCompile = s => { s.uniforms.uT = timeU; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    {vec3 o=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;float k=${amp};transformed.x+=sin(uT*1.3+o.x+position.y*.4)*k*uv.y;transformed.y+=sin(uT*2.1+o.z+position.x*1.7+position.z)*k*.7*uv.y;transformed.z+=cos(uT*1.1+o.z+position.y*.3)*k*uv.y;}`); }; material.customProgramCacheKey = () => 'wind' + key; return material; }
let palmGeo = null;
function palmParts() { // leaflets as real geometry: reads as a palm from any angle
  if (palmGeo) return palmGeo; const variants = [];
  for (let v = 0; v < 3; v++) { const H = 5.6 + v * .7, bend = .7 + v * .45, axis = t => V(bend * t * t, H * t, .12 * Math.sin(t * 3)), tr = new T.TubeGeometry(new T.CatmullRomCurve3([0, .25, .5, .75, 1].map(axis)), 20, 1, 9), p = tr.attributes.position, uv = tr.attributes.uv; for (let i = 0; i < p.count; i++) { const t = uv.getX(i), c = axis(t), ring = 1 + .1 * Math.sin(t * 95), r = lerp(.21, .115, t) * ring + (t < .06 ? .1 * (1 - t / .06) : 0); const d = V().fromBufferAttribute(p, i).sub(c); d.normalize().multiplyScalar(r).add(c); p.setXYZ(i, d.x, d.y, d.z); uv.setXY(i, uv.getY(i), 0); } tr.computeVertexNormals();
    const pos = [], us = [], top = axis(1), N = 15; for (let f = 0; f < N; f++) { const a = f / N * Math.PI * 2 + (f % 3) * .13 + v, lift = [.75, .3, -.12][f % 3], L = 2.7 + hash(f, v, 3) * .6, dir = V(Math.cos(a), 0, Math.sin(a)), side = V(-dir.z, 0, dir.x), at = t => top.clone().addScaledVector(dir, L * t * (1 - .12 * t)).add(V(0, L * (lift * t - (.62 + lift * .5) * t * t), 0)); const K = 30; for (let i = 1; i < K; i++) { const t = i / K, c = at(t), n = at(t + .03).sub(c).normalize(), w = Math.sin(Math.PI * Math.pow(t, .62)) * .82 + .06; for (const s of [-1, 1]) { const tip = c.clone().addScaledVector(side, s * w).addScaledVector(n, w * .55).add(V(0, -w * .5, 0)), q = c.clone().addScaledVector(n, .1); pos.push(c.x, c.y, c.z, q.x, q.y, q.z, tip.x, tip.y, tip.z); us.push(0, t, 0, t, 1, Math.min(1, t + .25)); } } }
    const lf = new T.BufferGeometry(); lf.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); lf.setAttribute('uv', new T.Float32BufferAttribute(us, 2)); lf.computeVertexNormals(); const nn = lf.attributes.normal; for (let i = 0; i < nn.count; i++) { if (nn.getY(i) < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i)); nn.setY(i, nn.getY(i) + .5); } lf.normalizeNormals(); const co = []; for (let i = 0; i < 5; i++) { const s = new T.SphereGeometry(.12, 10, 8); s.translate(top.x + Math.cos(i * 1.3) * .19, top.y - .16, top.z + Math.sin(i * 1.3) * .19); co.push(s); } variants.push({ tr, lf, co: mergeGeometries(co) }); }
  return palmGeo = variants;
}
export function makePalms(list, parent) { const bark = surface('stucco', 0xa08a70, .95), leaf = windMat(std(0x67a944, .5, 0, { side: T.DoubleSide, emissive: 0x2c5a14, emissiveIntensity: .3 }), .07, 'p'), nut = std(0x5a3c22, .7, 0), dummy = new T.Object3D(); palmParts().forEach((v, i) => { const L = list.filter((_, j) => j % 3 === i); if (!L.length) return; for (const [g, m] of [[v.tr, bark], [v.lf, leaf], [v.co, nut]]) { const im = new T.InstancedMesh(g, m, L.length); L.forEach(([x, z, s], j) => { dummy.position.set(x, 0, z); dummy.rotation.y = x * 7 + z; dummy.scale.setScalar(s); dummy.updateMatrix(); im.setMatrixAt(j, dummy.matrix); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.raycast = () => {}; parent.add(im); } }); }

function grass(parent, mask, q) { const n = { Low: 0, Medium: 5000, High: 15000, Ultra: 24000 }[q] ?? 5000; if (!n) return; const R = 34, pos = [], uv = [], blades = 4; for (let b = 0; b < blades; b++) { const a = b * 1.7, dx = Math.cos(a) * .1, dz = Math.sin(a) * .1, h = .16 + hash(b, 3, 3) * .12, lx = Math.cos(a * 2.3) * .09, lz = Math.sin(a * 2.3) * .09, wx = Math.sin(a) * .012, wz = -Math.cos(a) * .012; const P = [[dx - wx, 0, dz - wz, 0], [dx + wx, 0, dz + wz, 0], [dx + lx * .4 - wx * .7, h * .6, dz + lz * .4 - wz * .7, .6], [dx + lx * .4 + wx * .7, h * .6, dz + lz * .4 + wz * .7, .6], [dx + lx, h, dz + lz, 1]]; for (const i of [0, 1, 2, 2, 1, 3, 2, 3, 4]) { pos.push(P[i][0], P[i][1], P[i][2]); uv.push(0, P[i][3]); } }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); const o = new Float32Array(n * 4); for (let i = 0; i < n; i++) { o[i * 4] = Math.random() * R; o[i * 4 + 1] = Math.random() * R; o[i * 4 + 2] = Math.random() * 6.28; o[i * 4 + 3] = .7 + Math.random() * .75; } g.setAttribute('o', new T.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
  const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: timeU, cam: camU, mask: { value: mask } }, vertexShader: `attribute vec4 o;uniform float t;uniform vec3 cam;uniform sampler2D mask;varying float h,v,d;void main(){vec2 p=mod(o.xy-cam.xz,${R}.)-${R / 2}.+cam.xz;float r=distance(p,cam.xz);float k=texture2D(mask,vec2(p.x/112.+.5,p.y/100.+.5)).r;float s=o.w*step(.6,k)*smoothstep(${R / 2}.,${R / 2 - 5}.,r)*step(.55,r);float a=o.z;vec3 q=position*s;q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz*1.35;float w=sin(t*1.7+p.x*.35+p.y*.22)+sin(t*3.1+p.x*1.3)*.35;q.x+=w*uv.y*uv.y*.045;q.z+=w*uv.y*uv.y*.025;h=uv.y;v=fract(o.w*7.3);vec4 mv=viewMatrix*vec4(p.x+q.x,q.y,p.y+q.z,1.);d=-mv.z;gl_Position=projectionMatrix*mv;}`, fragmentShader: `varying float h,v,d;void main(){vec3 c=mix(vec3(.045,.13,.03),mix(vec3(.24,.46,.09),vec3(.5,.55,.16),v*.6),h);gl_FragColor=vec4(c*1.15,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); m.frustumCulled = false; m.raycast = () => {}; parent.add(m); }

export function makeCar(color, parent) {
  const g = new T.Group(); parent.add(g); const paint = new T.MeshPhysicalMaterial({ color, roughness: .32, metalness: .55, clearcoat: 1, clearcoatRoughness: .06 }), glass = new T.MeshStandardMaterial({ color: 0x0a1218, roughness: .04, metalness: .85 }), trim = std(0x0d0f11, .7, .1), chrome = std(0xd8dde2, .15, 1), rub = std(0x0e0f10, .92, 0);
  const wheelX = [-1.2, 1.22], arch = x => { const a = []; for (let i = 0; i <= 10; i++) { const t = Math.PI * i / 10; a.push([x - Math.cos(t) * .44, .4 + Math.sin(t) * .42]); } return a; };
  const body = ext([[-1.98, .42], ...[[-1.64, .4]], ...arch(-1.2), ...[[-.76, .3], [.78, .3]], ...arch(1.22), [1.95, .4], [2.02, .5], [2.03, .78], [1.95, .93], [.95, 1.08], [-1.9, 1.1], [-2.02, .95]], 1.78, paint, g, .07); const cab = ext([[-1.88, 1.08], [-1.66, 1.62], [-1.45, 1.68], [.1, 1.68], [.3, 1.62], [1.02, 1.08]], 1.5, paint, g, .07);
  ext([[-1.72, 1.13], [-1.55, 1.56], [-.62, 1.58], [-.62, 1.13]], 1.655, glass, g, .004); ext([[-.54, 1.13], [-.54, 1.58], [.14, 1.58], [.3, 1.52], [.78, 1.13]], 1.655, glass, g, .004);
  const ws = new T.Mesh(new T.PlaneGeometry(1.36, .78), glass); ws.position.set(.725, 1.37, 0); ws.rotation.set(0, Math.PI / 2, 0); ws.rotateX(-.92); g.add(ws); const rw = new T.Mesh(new T.PlaneGeometry(1.34, .44), glass); rw.position.set(-1.86, 1.36, 0); rw.rotation.set(0, -Math.PI / 2, 0); rw.rotateX(-.38); g.add(rw);
  for (const s of [-1, 1]) { ext(rect(-1.5, 1.72, .1, 1.755), .04, trim, g, .008).position.z = s * .6; const mir = new T.Mesh(new T.CapsuleGeometry(.07, .12, 4, 10), paint); mir.rotation.x = Math.PI / 2; mir.position.set(.72, 1.14, s * 1); g.add(mir); for (const x of [-.55, .5]) { const h = new T.Mesh(new T.BoxGeometry(.17, .025, .03), chrome); h.position.set(x - .1, .97, s * .905); g.add(h); } const hl = new T.Mesh(new T.BoxGeometry(.06, .11, .36), glow(0xfff0d0, 2.2)); hl.position.set(2.055, .78, s * .62); g.add(hl); const tl = new T.Mesh(new T.BoxGeometry(.06, .1, .4), glow(0xff1a10, 1.6)); tl.position.set(-2.05, .9, s * .62); g.add(tl); for (const x of wheelX) { const W = new T.Group(); W.position.set(x, .4, s * .8); W.rotation.x = Math.PI / 2; g.add(W); const ty = new T.Mesh(new T.TorusGeometry(.29, .11, 12, 28), rub); ty.rotation.x = Math.PI / 2; ty.scale.z = 1.25; W.add(ty); const rm = new T.Mesh(new T.CylinderGeometry(.24, .24, .2, 24), trim); W.add(rm); const sp = []; for (let i = 0; i < 5; i++) { const q = new T.BoxGeometry(.055, .21, .23); q.translate(0, 0, .11); q.rotateY(i * Math.PI * .4); sp.push(q); } W.add(new T.Mesh(mergeGeometries(sp), chrome)); } }
  for (const m of g.children) if (m.geometry?.type === 'ExtrudeGeometry' && m.position.z === 0) m.rotation.y = -Math.PI / 2; for (const m of g.children) if (m.geometry?.type === 'ExtrudeGeometry' && m.position.z !== 0) m.rotation.y = -Math.PI / 2;
  const gr = new T.Mesh(new T.BoxGeometry(.05, .16, .8), trim); gr.position.set(2.06, .74, 0); g.add(gr); const bp = new T.Mesh(new T.BoxGeometry(.12, .16, 1.7), trim); bp.position.set(2.02, .48, 0); g.add(bp); const bp2 = bp.clone(); bp2.position.x = -2.02; g.add(bp2); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return { group: g, body };
}

export function buildScenery({ world, scene, boxes, quality, solid }) {
  const lo = quality === 'Low', geo = { pave: [], curb: [], asphalt: [], line: [], stucco: [], stucco2: [], stucco3: [], roof: [], dark: [], win: [], lit: [], wood: [], cap: [], pole: [] };
  const flat = (w, d, x, y, z, tile) => { const g = planeUV(new T.PlaneGeometry(w, d), w, d, tile); g.rotateX(-Math.PI / 2); g.translate(x, y, z); return g; };
  // Ground and beach
  const ground = new T.Mesh(planeUV(new T.PlaneGeometry(112, 100), 112, 100, 6), surface('grass', 0x6f9038, .97)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; world.add(ground);
  const beach = new T.Mesh(planeUV(new T.PlaneGeometry(130, 26, 1, 1), 130, 26, 5), surface('sand', 0xe2c998, .95)); beach.rotation.x = -Math.PI / 2; beach.position.set(0, .012, 45); beach.receiveShadow = true; world.add(beach); const slope = new T.Mesh(planeUV(new T.PlaneGeometry(400, 14), 400, 14, 5), surface('sand', 0xc9ae7c, .7)); slope.rotation.x = -Math.PI / 2 + .07; slope.position.set(0, -.42, 63); world.add(slope);
  // The street: asphalt, lane dashes, crossings, kerbs, sidewalks; plus the palm avenue and promenade.
  geo.asphalt.push(flat(110, 6.4, 0, .02, -37, 3)); for (let x = -53; x < 54; x += 4) geo.line.push(flat(2, .13, x, .028, -37, 3)); for (const x of [-20, 6.5]) for (let i = 0; i < 7; i++) geo.line.push(flat(2.6, .42, x, .029, -39.6 + i * .86, 3)); for (const z of [-34.05, -39.95]) geo.line.push(flat(108, .09, 0, .028, z, 3));
  for (const z of [-33.7, -40.3]) geo.curb.push(bx(110, .14, .22, 0, .07, z)); geo.pave.push(flat(110, 2.4, 0, .07, -41.6, 2.4), flat(110, 1.5, 0, .07, -32.85, 2.4));
  geo.pave.push(flat(5.4, 62, 6.5, .034, -1.2, 2.4), flat(68, 3.6, 0, .032, -4.2, 2.4)); for (const x of [3.7, 9.3]) { geo.curb.push(bx(.16, .1, 25.4, x, .05, -19.2), bx(.16, .1, 32, x, .05, 13.7)); }
  geo.floor = [flat(6.1, 18, -39, .03, 5, 3), flat(9.6, 9.6, -5, .034, 7, 3), flat(20, 16, 23, .03, -16, 3)];
  // Perimeter: stucco wall with cap, hedge and a town behind the street.
  for (const [w, d, x, z] of [[112, .5, 0, -48.95], [.5, 98, -54.9, 0], [.5, 98, 54.9, 0]]) { geo.stucco.push(bx(w, 3, d, x, 1.2, z)); geo.cap.push(bx(w + .2, .14, d + .3, x, 2.76, z)); }
  const rnd = (i, s) => hash(i, s, 91), cols = ['stucco', 'stucco2', 'stucco3'];
  const house = (x, z, w, d, h, i, face) => { const c = cols[i % 3]; geo[c].push(bx(w, h, d, x, h / 2, z)); if (i % 2) { const r = new T.CylinderGeometry(.01, Math.SQRT1_2, 1, 4, 1); r.rotateY(Math.PI / 4); r.scale(w * 1.1, 2.2, d * 1.1); r.translate(x, h + 1.1, z); boxProject(r, 2); geo.roof.push(r); } else { geo.cap.push(bx(w + .4, .3, d + .4, x, h + .1, z)); geo.dark.push(bx(1.6, 1, 1.4, x + w * .2, h + .7, z)); } const fl = Math.floor(h / 3.1), n = Math.floor((face ? d : w) / 2.4); for (let f = 0; f < fl; f++) for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * 2.4, y = 1.8 + f * 3.1, on = rnd(i * 31 + f * 7 + k, 4) > .62; const W = face ? bx(.12, 1.5, 1.2, x + face * w / 2, y, z + o) : bx(1.2, 1.5, .12, x + o, y, z + d / 2); (on ? geo.lit : geo.win).push(W); geo.cap.push(face ? bx(.3, .1, 1.5, x + face * (w / 2 + .1), y - .82, z + o) : bx(1.5, .1, .3, x + o, y - .82, z + d / 2 + .1)); if (f && k % 3 === 1 && !face) { geo.cap.push(bx(2, .12, 1, x + o, y - .95, z + d / 2 + .5)); geo.dark.push(bx(2, .05, .05, x + o, y - .1, z + d / 2 + .98)); for (let j = 0; j < 8; j++) geo.dark.push(bx(.03, .85, .03, x + o - .95 + j * .27, y - .5, z + d / 2 + .98)); } } };
  let px = -58, i = 0; while (px < 60) { const w = 7 + rnd(i, 1) * 6, h = 6.4 + Math.floor(rnd(i, 2) * 3) * 3.1; house(px + w / 2, -57 - rnd(i, 3) * 2, w, 9, h, i, 0); px += w + .6; i++; }
  for (const s of [-1, 1]) for (let z = -40; z < 26; z += 13 + rnd(i, 6) * 5) { house(s * (63 + rnd(i, 7) * 4), z, 9, 9, 6.4 + Math.floor(rnd(i, 2) * 2) * 3.1, i++, -s); }
  // Street lamps
  const heads = []; for (let x = -48; x <= 48; x += 16) { const p = new T.CylinderGeometry(.05, .085, 5, 10); p.translate(x, 2.5, -41.4); geo.pole.push(p, bx(.07, .07, 1.5, x, 4.95, -40.7), bx(.34, .3, .34, x, .15, -41.4)); heads.push(bx(.26, .06, .62, x, 4.9, -40.1)); } for (const z of [-24, 14, 26]) for (const x of [3.2, 9.8]) { const p = new T.CylinderGeometry(.035, .05, 3, 8); p.translate(x, 1.5, z); geo.pole.push(p); const s = new T.SphereGeometry(.17, 14, 10); s.translate(x, 3.1, z); heads.push(s); }
  // Building trim: warm light coves, slatted canopy, roof edges.
  const cove = [bx(19.6, .05, .06, -25, 3.28, -6.72), bx(5.6, .06, .06, 16, 4.7, -7.72), bx(7.6, .06, .06, 29, 4.7, -7.72), bx(9.6, .05, .05, -5, 2.7, 1.66), bx(.06, .05, 11.6, 35.02, 2.02, -4), bx(15.6, .04, .05, 25, .5, 28.02)];
  for (let k = 0; k < 26; k++) geo.wood.push(bx(.1, .16, 2.6, -34.4 + k * .76, 3.52, -5.6, 2)); geo.dark.push(bx(20, .12, .12, -25, 3.4, -4.4)); for (const x of [-34.7, -28.4, -21, -15.3]) geo.dark.push(bx(.12, 3.4, .12, x, 1.7, -4.4)); geo.cap.push(bx(20.8, .3, .3, -25, 3.72, -6.9), bx(20.8, .3, .3, -25, 3.72, -23.1), bx(.3, .3, 16, -35.3, 3.72, -15), bx(.3, .3, 16, -14.7, 3.72, -15)); geo.dark.push(bx(20.6, .4, .3, 23, 5.2, -7.8), bx(20.6, .4, .3, 23, 5.2, -24.2), bx(.3, .4, 16.6, 12.8, 5.2, -16), bx(.3, .4, 16.6, 33.2, 5.2, -16));
  geo.wood.push(bx(14.6, .06, 1.6, 25, .09, 27.3, 2), bx(14.6, .06, 1.6, 25, .09, 36.7, 2)); for (let k = 0; k < 4; k++) { const x = 19.6 + k * 3.6; geo.cap.push(bx(.75, .1, 1.7, x, .36, 38.6), bx(.75, .7, .1, x, .62, 39.5)); geo.wood.push(bx(.7, .22, 1.6, x, .2, 38.6, 2)); }
  const M = { floor: surface('concrete', 0x9a9c98, .55, .1), pave: surface('paver', 0xc9b79c, .82), curb: surface('concrete', 0xc4c4bc, .8), asphalt: surface('asphalt', 0x3a3d42, .88), line: std(0xf4e6bd, .7, 0), stucco: surface('stucco', 0xf2e4cb, .9), stucco2: surface('stucco', 0xe9a184, .9), stucco3: surface('stucco', 0x9fc6c4, .9), roof: surface('roof', 0xb4573a, .8), dark: std(0x1c2226, .5, .6), win: std(0x16242e, .06, .85), lit: glow(0xffc071, .95), wood: surface('wood', 0x9b6a3f, .7), cap: surface('concrete', 0xf6f0e2, .75), pole: std(0x1a2024, .45, .7) };
  for (const k in geo) bakeMerge(geo[k], M[k], world, !['pave', 'floor', 'asphalt', 'line', 'lit', 'win'].includes(k)); bakeMerge(cove, glow(0xffb464, 3), world, false); bakeMerge(heads, glow(0xffdca6, 3.2), world, false);
  // Hedges and bougainvillea along the walls and the villa
  const leafG = []; const bush = (x, y, z, w, h, d, n) => { for (let j = 0; j < n; j++) { const s = .1 + Math.random() * .11, g = new T.PlaneGeometry(s, s * 1.5); g.rotateX(Math.random() * 6); g.rotateY(Math.random() * 6); g.rotateZ(Math.random() * 6); const e = Math.random() * 3 | 0; let a = Math.random() - .5, b = Math.random(), c = Math.random() - .5; if (e === 0) a = Math.sign(a) * .5; if (e === 1) b = 1; if (e === 2) c = Math.sign(c) * .5; g.translate(x + a * w, y + b * h, z + c * d); leafG.push(g); } }; const dn = lo ? .25 : quality === 'Medium' ? .5 : 1, hedge = [];
  for (const [x, z, w, d] of [[-25, -24.3, 19, .9], [-46, -47.9, 14, .9], [-24, -47.9, 16, .9], [22, -47.9, 24, .9], [-54, -10, .9, 22], [54, 8, .9, 20], [-54, 26, .9, 14], [23, -25.3, 18, .9]]) { hedge.push(bx(w - .1, .92, d - .1, x, .46, z)); bush(x, .06, z, w, 1, d, Math.round((w + d) * 60 * dn)); }
  bakeMerge(hedge, std(0x16300f, 1, 0), world); bakeMerge(leafG, std(0x4a8a30, .7, 0, { side: T.DoubleSide, emissive: 0x12300a, emissiveIntensity: .3 }), world); const pet = []; for (const [x, y, z, w, h, d] of [[-33, 2.6, -4.3, 3.6, .9, .7], [-17, 2.6, -4.3, 3, .8, .7], [-40, 1.5, -48.5, 8, 1.4, .3], [30, 1.6, -48.5, 9, 1.3, .3], [-54.5, 1.6, -30, .3, 1.3, 8], [54.5, 1.5, -20, .3, 1.4, 8]]) for (let j = 0; j < 230 * dn; j++) { const s = .07 + Math.random() * .06, g = new T.PlaneGeometry(s, s); g.rotateX(Math.random() * 6); g.rotateY(Math.random() * 6); g.translate(x + (Math.random() - .5) * w, y + (Math.random() - .4) * h * (.5 + Math.random()), z + (Math.random() - .5) * d); pet.push(g); } bakeMerge(pet, std(0xe22c7c, .6, 0, { side: T.DoubleSide, emissive: 0x6a0c36, emissiveIntensity: .35 }), world);
  // Mountains
  for (const [r, h, c, s] of [[118, 24, 0x4f8a3e, 1], [170, 44, 0x4a8560, 2], [235, 70, 0x5c8fa6, 3]]) { const seg = 120, g = new T.PlaneGeometry(1, 1, seg, 10), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const u = p.getX(k) + .5, v = p.getY(k) + .5, a = Math.PI * (1 - .16) * u + Math.PI * 1.08, edge = Math.pow(Math.sin(Math.PI * u), .45), n = fbm(u, .3, 8, 5, 40 + s), y = h * edge * (.35 + n * .95) * v, rr = r + (1 - v) * -26 + (fbm(u, v, 24, 3, 50 + s) - .5) * 16; p.setXYZ(k, Math.cos(a) * rr, y - 3 + (fbm(u, v, 32, 3, 9) - .5) * 5 * v, Math.sin(a) * rr * .95); } g.computeVertexNormals(); const m = new T.Mesh(g, std(c, 1, 0, { side: T.DoubleSide, map: surfaceMaps('grass').map })); planeUV(g, 300, 40, 9); m.raycast = () => {}; world.add(m); }
  // Ocean, pool, canal, sailboats
  const sea = water(900, 420, { deep: 0x04385c, shallow: 0x1fa8ac, shore: 58, waves: 1.6, seg: 60 }); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -.55, 266); world.add(sea); const pool = water(14, 7, { deep: 0x0a86a8, shallow: 0x3fd8e0, waves: .5 }); pool.rotation.x = -Math.PI / 2; pool.position.set(25, .1, 32); world.add(pool); const canal = water(80, 5, { deep: 0x0b5c6e, shallow: 0x2aa3a4, waves: .6 }); canal.rotation.x = -Math.PI / 2; canal.position.set(-23, .045, 35); world.add(canal);
  for (const [x, z, s] of [[-60, 150, 1], [35, 190, 1.4], [110, 140, 1.1]]) { const b = new T.Group(); b.position.set(x, -.2, z); b.scale.setScalar(s * 1.6); b.rotation.y = x; const hl = ext([[-3, .9], [-2.4, 0], [2.2, 0], [3.4, 1]], 1.4, std(0xf4f1ea, .4, 0), b, .15); hl.raycast = () => {}; const sail = new T.Shape([new T.Vector2(0, 1.4), new T.Vector2(2.6, 1.5), new T.Vector2(.1, 8)]), sm = new T.Mesh(new T.ShapeGeometry(sail), std(0xfff8ec, .8, 0, { side: T.DoubleSide, emissive: 0x554433, emissiveIntensity: .4 })); sm.rotation.y = Math.PI / 2; b.add(sm); world.add(b); }
  // Palms (thin solid trunks along the avenue)
  const palms = [[-48, 30, 1.2], [-46, -30.5, 1.1], [46, -31, 1.1], [48, 36, 1], [-14, 40, .9], [9, 42, 1.1], [37, -30, .9], [-48, 18, 1], [50, 9, 1], [-52, 42, 1.2], [30, 43, 1], [-30, 43.5, 1.1], [52, -44, 1.1], [-52, -44, 1.2]], av = [[3.1, -28, .95], [9.9, -28, 1], [3.1, -20, 1.05], [9.9, -20, .95], [3.1, -10.5, 1], [9.9, -10.5, 1.05], [9.9, 18, 1], [3.1, 22, .95]]; for (let x = -40; x <= 40; x += 16) palms.push([x, -42.2, .95 + rnd(x + 99, 5) * .2]); for (const s of [-1, 1]) for (let z = -36; z < 40; z += 19) palms.push([s * (58.5), z, 1.2]); makePalms([...palms, ...av], world); av.forEach(p => solid?.(p[0], p[1], .3, 3));
  // Contact shadows + grass mask share the footprints
  const cM = document.createElement('canvas'); cM.width = 448; cM.height = 400; const k = cM.getContext('2d'); k.fillStyle = '#fff'; k.fillRect(0, 0, 448, 400); k.fillStyle = '#000'; const R = (x0, z0, x1, z1, m = .12) => k.fillRect((x0 - m + 56) * 4, 400 - (z1 + m + 50) * 4, (x1 - x0 + 2 * m) * 4, (z1 - z0 + 2 * m) * 4); R(-56, -50, 56, -32); R(3.6, -33, 9.4, 30); R(-34, -6, 34, -2.4); R(-56, 31.4, 56, 50); R(14, 26, 36, 42); R(-35, -24, -15, -4); R(13, -24, 33, -8); R(-10, 2, 0, 12); R(-44, -4, -34, 14); R(35, -10, 47, 6); const ao = []; for (const b of boxes) { const { min: a, max: c } = b; if (a.y < .3) { R(a.x, a.z, c.x, c.z); if (c.x - a.x < 40 && c.z - a.z < 40) { const w = c.x - a.x + 1.1, d = c.z - a.z + 1.1, g = new T.PlaneGeometry(w, d, 3, 3), p = g.attributes.position, u = g.attributes.uv, f = (v, s) => Math.abs(v) < s / 2 - .01 ? Math.sign(v) * (s / 2 - .55) : v; for (let j = 0; j < p.count; j++) { const x = f(p.getX(j), w), y = f(p.getY(j), d); p.setXY(j, x, y); u.setXY(j, Math.abs(x) > w / 2 - .1 || Math.abs(y) > d / 2 - .1 ? 0 : .5, .5); } g.rotateX(-Math.PI / 2); g.translate((a.x + c.x) / 2, .04, (a.z + c.z) / 2); ao.push(g); } } }
  const am = bakeMerge(ao, new T.MeshBasicMaterial({ map: softTex(), color: 0, transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), world, false); if (am) { am.receiveShadow = false; am.renderOrder = 1; }
  const mask = new T.CanvasTexture(cM); mask.minFilter = T.LinearFilter; mask.generateMipmaps = false; grass(world, mask, quality); return ground;
}
function boxProject(g, tile) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (Math.abs(n.getX(i)) > Math.abs(n.getZ(i)) ? p.getZ(i) : p.getX(i)) / tile, p.getY(i) / tile); }

/** Head-and-shoulders picture of the real 3D fighter for the scoreboard and menus. */
export function portrait(renderer, post, name) {
  const w = 240, h = 280, sc = new T.Scene(), cam = new T.PerspectiveCamera(24, w / h, .1, 20), f = createFighter(name, createGun('rifle', teamGlow(name))), rgb = teamGlow(name); sc.background = new T.Color(name === 'Enzo' ? 0x0b2a48 : 0x3a1410); sc.environment = bakeSky(renderer, 'studio').env; f.userData.parts.gun.visible = false; f.rotation.y = name === 'Enzo' ? -.35 : .35; sc.add(f);
  const k = new T.DirectionalLight(0xffffff, 3); k.position.set(1.5, 2.6, 3); const e = new T.PointLight(rgb, 14, 6); e.position.set(name === 'Enzo' ? -1 : 1, 2, -.8); sc.add(k, e); cam.position.set(0, 1.62, 1.75); cam.lookAt(0, 1.55, 0);
  const a = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4 }), b = new T.WebGLRenderTarget(w, h), blank = new T.DataTexture(new Uint8Array(4), 1, 1), old = renderer.getRenderTarget(); blank.needsUpdate = true; renderer.setRenderTarget(a); renderer.render(sc, cam); renderer.setRenderTarget(old);
  const u = post.out.uniforms; u.t.value = a.texture; u.b.value = blank; u.hurt.value = 0; u.exposure.value = 1.15; u.p.value.set(1 / w, 1 / h); blit(renderer, post.out, b); const px = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(b, 0, 0, w, h, px); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), d = x.createImageData(w, h); for (let y = 0; y < h; y++) d.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); x.putImageData(d, 0, 0); a.dispose(); b.dispose(); blank.dispose(); return c.toDataURL('image/jpeg', .9);
}
