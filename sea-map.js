/* The living sea floor map: real sonar relief, depths and coast in three small files that ship with the app,
   so it works from the first day with no signal. Everything is drawn by the phone's graphics chip.
   Relief and depths: GMRT 4.5.1 (Ryan et al. 2009, CC BY 4.0) and GEBCO. Coast: GSHHG. Not for navigation. */
(() => {
  'use strict';
  const BOX = { w: -85.6, e: -84.1, s: 8.9, n: 10.3 }, V = 1, R = Math.PI / 180, my = la => (1 - Math.asinh(Math.tan(la * R)) / Math.PI) / 2, mx = lo => (lo + 180) / 360, X0 = mx(BOX.w), X1 = mx(BOX.e), Y0 = my(BOX.n), Y1 = my(BOX.s);
  const S = { dep: null, known: null, w: 912, h: 864, rel: null, coast: null, task: null, ok: false, BOX };
  const img = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); const b = await r.blob(); if ('createImageBitmap' in window) try { return await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch (_) {} const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); return i; };
  const bytes = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(i, 0, 0); return k.getImageData(0, 0, c.width, c.height).data; };
  // Adapted GMRT 4.5.1, Ryan et al. (2009), CC BY 4.0. https://www.gmrt.org/services/gridserverinfo.php
  // Regional topo and topo-mask, resampled at ~60 m intervals. Spacing is not accuracy.
  // Use the existing coastal grid near shore and outside valid data. Bit 15 marks
  // contiguous survey coverage. Remaining bits are depth in quarter metres.
  async function detail() {
    if (!('DecompressionStream' in window)) return;
    S.supported();
    if (S.maxTex && S.maxTex < 2736) return;
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch('pacific.bin?v=1', { signal:ctl.signal });
      if (!r.ok) return;
      let buf = await r.arrayBuffer();
      if (new DataView(buf).getUint16(0) === 0x1f8b)
        buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      const h0 = new DataView(buf), w = h0.getUint16(4,true), h = h0.getUint16(6,true);
      if (h0.getUint32(0) !== 0x4b573031 || w!==2736 || h!==2592 || buf.byteLength!==8+w*h*2) return;
      const a = new Uint16Array(buf,8), dep = new Float32Array(w*h), known = new Uint8Array(w*h);
      for (let y=0,i=0;y<h;y++) {
        let z=0;
        for (let x=0;x<w;x++,i++) {
          z=(z+a[i])&65535;
          dep[i]=(z&32767)*.25;
          known[i]=(z&32768)?255:0;
        }
      }
      return { w, h, dep, known, fine:true };
    } catch (_) { /* Keep the smaller grid available on legacy phones and offline. */ }
    finally { clearTimeout(timer); }
  }
  S.load = () => S.task ||= (async () => {
    const [d, c, hi] = await Promise.all([img('sea/depth.png?v=' + V), img('sea/coast.png?v=' + V), detail()]), p = bytes(d), q = bytes(c), n = d.width * d.height; S.w = d.width; S.h = d.height; S.dep = new Float32Array(n); S.known = new Uint8Array(n); for (let i = 0, j = 0; i < n; i++, j += 4) { S.dep[i] = (p[j] * 256 + p[j + 1]) / 2; S.known[i] = p[j + 2]; }
    S.cw = c.width; S.ch = c.height; S.coast = new Uint8Array(c.width * c.height); for (let i = 0, j = 0; i < S.coast.length; i++, j += 4) S.coast[i] = q[j]; if (hi) Object.assign(S,hi); S.ok = true; return S;
  })().catch(e => { S.task = null; throw e; });
  S.relief = () => S.rtask ||= img('sea/relief.webp?v=' + V).catch(e => { S.rtask = null; throw e; });
  const bil = (a, w, h, u, v) => { const x = Math.min(w - 1.001, Math.max(0, u * w - .5)), y = Math.min(h - 1.001, Math.max(0, v * h - .5)), i = x | 0, j = y | 0, f = x - i, g = y - j, k = j * w + i; return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + w] * (1 - f) + a[k + w + 1] * f) * g; };
  // {d: metres of water (0 = land), known: 0..1 measured with sonar, shore: metres to the coast}
  S.at = (lat, lon) => { if (!S.ok) return null; const u = (mx(lon) - X0) / (X1 - X0), v = (my(lat) - Y0) / (Y1 - Y0); if (u < 0 || v < 0 || u > 1 || v > 1) return null; const shore = (bil(S.coast, S.cw, S.ch, u, v) - 128) * 8; return { d: shore <= 0 ? 0 : Math.max(.5, bil(S.dep, S.w, S.h, u, v)), known: bil(S.known, S.w, S.h, u, v) / 255, shore }; };
  S.uv = (lat, lon) => [(mx(lon) - X0) / (X1 - X0), (my(lat) - Y0) / (Y1 - Y0)];
  S.ll = (u, v) => [Math.atan(Math.sinh(Math.PI * (1 - 2 * (Y0 + v * (Y1 - Y0))))) / R, (X0 + u * (X1 - X0)) * 360 - 180];

  // Shapes that stand out in the ship sonar (about 60 m per dot). kind: wall, canyon, rise, mount
  S.places = [
    { id: 'wall', k: 'wall', lat: 9.441, lon: -84.758, d: 140, to: 500, en: 'The big wall', es: 'La gran pared' },
    { id: 'wall2', k: 'wall', lat: 9.386, lon: -84.756, d: 160, to: 550, en: 'The big wall, south end', es: 'La gran pared, lado sur' },
    { id: 'rise', k: 'rise', lat: 9.6375, lon: -85.0457, d: 41, en: 'Possible shoal near Cabo Blanco', es: 'Posible bajo cerca de Cabo Blanco' },
    { id: 'can1', k: 'canyon', lat: 9.278, lon: -84.482, d: 184, en: 'Canyon south of Jacó', es: 'Cañón al sur de Jacó' },
    { id: 'can2', k: 'canyon', lat: 9.2365, lon: -84.655, d: 189, en: 'Gullies south of Herradura', es: 'Zanjones al sur de Herradura' },
    { id: 'can3', k: 'canyon', lat: 9.295, lon: -84.388, d: 187, en: 'Canyon off Quepos', es: 'Cañón frente a Quepos' },
    { id: 'can4', k: 'canyon', lat: 9.487, lon: -85.092, d: 189, en: 'Step off Cabo Blanco', es: 'Escalón frente a Cabo Blanco' },
    { id: 'can5', k: 'canyon', lat: 9.5456, lon: -85.2875, d: 189, en: 'Gullies off Malpaís', es: 'Zanjones frente a Malpaís' },
    { id: 'can6', k: 'canyon', lat: 9.7293, lon: -85.5337, d: 188, en: 'Gullies off Sámara', es: 'Zanjones frente a Sámara' },
    { id: 'mt1', k: 'mount', lat: 9.282, lon: -85.27, d: 492, rise: 505, en: 'Underwater mountain, Cabo Blanco', es: 'Montaña submarina, Cabo Blanco' },
    { id: 'mt2', k: 'mount', lat: 8.973, lon: -84.644, d: 1119, rise: 581, en: 'Underwater mountain, south', es: 'Montaña submarina del sur' },
    { id: 'mt3', k: 'mount', lat: 9.063, lon: -85.482, d: 2005, rise: 778, en: 'Deep underwater mountain', es: 'Montaña submarina profunda' }
  ];
  // slope in degrees over about 500 m
  S.slope = (lat, lon) => { const k = .0023, a = S.at(lat + k, lon), b = S.at(lat - k, lon), c = S.at(lat, lon + k), e = S.at(lat, lon - k); if (!a || !b || !c || !e || !a.d || !b.d || !c.d || !e.d) return null; return Math.atan(Math.hypot(a.d - b.d, c.d - e.d) / 511) / R; };
  // depths of one 256 x 256 map piece, for the depth colours over the satellite photo
  S.tile = (z, x, y) => { if (!S.ok) return null; const n = 2 ** z, g = new Float32Array(65536); for (let j = 0; j < 256; j++) { const v = ((y + (j + .5) / 256) / n - Y0) / (Y1 - Y0); for (let i = 0; i < 256; i++) { const u = ((x + (i + .5) / 256) / n - X0) / (X1 - X0); let e = 5; if (u > 0 && v > 0 && u < 1 && v < 1) { const c = (bil(S.coast, S.cw, S.ch, u, v) - 128) * 8; if (c > 0) e = -Math.max(.6, bil(S.dep, S.w, S.h, u, v)); } g[j * 256 + i] = e; } } return g; };

  const VS = '#version 300 es\nin vec2 p;out vec2 s;void main(){s=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  // noise and water colours, shared with the 3D view
  const COMMON = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec3 ramp(float d){vec3 c=mix(vec3(.64,.94,.88),vec3(.36,.86,.84),smoothstep(0.,7.,d));c=mix(c,vec3(.15,.74,.80),smoothstep(5.,20.,d));c=mix(c,vec3(.06,.56,.74),smoothstep(18.,55.,d));c=mix(c,vec3(.045,.41,.65),smoothstep(50.,130.,d));c=mix(c,vec3(.035,.28,.53),smoothstep(125.,320.,d));c=mix(c,vec3(.03,.19,.41),smoothstep(300.,1000.,d));c=mix(c,vec3(.026,.115,.29),smoothstep(900.,2200.,d));return mix(c,vec3(.02,.06,.18),smoothstep(2100.,3700.,d));}
`; S.glsl = COMMON;
  const FS = `#version 300 es
precision highp float;precision highp sampler2D;in vec2 s;out vec4 o;
uniform sampler2D D,C,L,K;uniform vec4 B;uniform vec2 px;uniform float t,z,lines,show,sat,steep;uniform vec2 cur;
#define DW float(textureSize(D,0).x)
#define DH float(textureSize(D,0).y)
float cub(sampler2D q,vec2 uv,vec2 n){vec2 x=uv*n-.5,f=fract(x);x-=f;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),g=w1+w2,h=w2/g;vec2 a=(x-.5)/n,b=(x+.5+h)/n,c=(x+2.5)/n;
 float r=texture(q,vec2(a.x,b.y)).r*w0.x*g.y+texture(q,vec2(b.x,b.y)).r*g.x*g.y+texture(q,vec2(c.x,b.y)).r*w3.x*g.y+texture(q,vec2(b.x,a.y)).r*g.x*w0.y+texture(q,vec2(b.x,c.y)).r*g.x*w3.y;float k=g.x*g.y+w0.x*g.y+w3.x*g.y+g.x*w0.y+g.x*w3.y;return r/k;}
${COMMON}// moving water: height of a little swell travelling with the wind and the tide
float sw(vec2 p,float T){float a=0.;a+=sin(dot(p,vec2(.72,.69))*1.7+T*1.25+ns(p*.35)*4.);a+=.7*sin(dot(p,vec2(-.35,.94))*2.6+T*1.7+ns(p*.5+9.)*4.);a+=.45*sin(dot(p,vec2(.95,-.3))*4.3-T*2.1+ns(p*.8+3.)*3.);return a*.46;}
float rg(vec2 q){return 1.-abs(2.*ns(q)-1.);}
float net(vec2 p,float T){vec2 w=vec2(ns(p*.55+T*.12),ns(p*.55+7.-T*.1))*2.2;float a=rg(p*.9+w+T*.10),b=rg(p*.95-w.yx+vec2(5.3,1.7)-T*.13);return pow(min(a,b)*.55+a*b*.55,5.);}
float ln(float d,float L,float w){float f=max(fwidth(d),1e-5);return 1.-smoothstep(w-.6,w+.6,abs(d-L)/f);}
void main(){vec2 uv=B.xy+vec2(s.x,1.-s.y)*B.zw;if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.){vec2 e=clamp(uv,0.,1.);float q=length((uv-e)/B.zw);o=vec4(mix(vec3(.02,.07,.17),vec3(.012,.03,.07),min(1.,q*3.)),1.);return;}
 float c=(cub(C,uv,vec2(1368.,1296.))*255.-128.)*8.,aa=max(fwidth(c),.01),wt=smoothstep(-aa*.7,aa*.7,c);
 float d=max(cub(D,uv,vec2(DW,DH)),.4),kn=texture(K,uv).r;float r=(texture(L,uv).r-.502)*2.;
 vec2 e=vec2(1.2/DW,1.2/DH);float gx=texture(D,uv+vec2(e.x,0.)).r-texture(D,uv-vec2(e.x,0.)).r,gy=texture(D,uv+vec2(0.,e.y)).r-texture(D,uv-vec2(0.,e.y)).r;float hs=clamp((gx+gy)*-.0032*(DW/912.)*(1.+30./(20.+d)),-.32,.32);
 vec3 col=ramp(d);float sh=r*(d>150.?1.1:.75)+hs;col*=1.+sh*1.15;col+=max(sh,0.)*vec3(.10,.14,.15)*(1.-smoothstep(1500.,3500.,d)*.4);col-=max(-sh,0.)*vec3(.0,.02,.05);
 // water that moves, always the same size on the screen
 float zi=floor(z),zf=z-zi;vec2 wp=uv*vec2(1.,.9466)*exp2(zi-9.)*62.;vec2 dr=cur*t*.05;float T=t*.9;
 float a0=sw(wp+dr,T),a1=sw(wp*2.+dr,T),a=mix(a0,a1,smoothstep(.35,.9,zf));vec2 g=vec2(dFdx(a),dFdy(a))*px.y*.012;float sp=pow(clamp(1.-length(g-vec2(.42,.36))*.95,0.,1.),7.);
 float cloud=ns(wp*.09+t*.02)*.6+ns(wp*.21-t*.015)*.4;col*=.955+.09*cloud;col+=vec3(.62,.86,.92)*sp*(.05+.10*(1.-smoothstep(0.,400.,d)));col*=1.+.030*a;
 // light nets on shallow sand
 float cu=(1.-smoothstep(3.,24.,d))*smoothstep(10.5,13.,z);if(cu>.01){float k=mix(net(wp*.75,T),net(wp*1.5,T),smoothstep(.35,.9,zf));col+=vec3(.62,.86,.80)*k*.21*cu;}
 // steep ground
 if(steep>.5){float sl=length(vec2(gx,gy))/(440.*912./DW),m=smoothstep(.045,.13,sl)*wt*smoothstep(12.,30.,d)*(1.-smoothstep(700.,1200.,d));col=mix(col,vec3(1.,.42,.33),m*.55);}
 // contour lines
 if(lines>.5){float w=.55*px.x,m=0.,M=0.;m=max(m,ln(d,200.,w*1.7));M=m;m=max(m,ln(d,1000.,w*1.5));m=max(m,ln(d,100.,w));m=max(m,ln(d,50.,w));m=max(m,ln(d,500.,w));m=max(m,ln(d,2000.,w));if(z>9.6){m=max(m,ln(d,20.,w));m=max(m,ln(d,30.,w)*.8);m=max(m,ln(d,75.,w)*.7);m=max(m,ln(d,150.,w)*.8);m=max(m,ln(d,300.,w)*.8);m=max(m,ln(d,750.,w)*.7);m=max(m,ln(d,1500.,w)*.7);}if(z>11.6){m=max(m,ln(d,10.,w));m=max(m,ln(d,15.,w)*.6);m=max(m,ln(d,5.,w)*.8);m=max(m,ln(d,40.,w)*.6);m=max(m,ln(d,60.,w)*.6);}if(z>12.7&&kn>.9){float gap=d<100.?2.:(d<250.?5.:(d<800.?20.:50.));m=max(m,ln(d,floor(d/gap+.5)*gap,w*.8)*.54*(1.-smoothstep(.18,.45,fwidth(d)/gap)));}float al=(.27+.23*max(kn,.35))*m;col=mix(col,vec3(.86,.97,1.),al);col=mix(col,vec3(1.,.84,.42),M*.62);}
 if(show>.5){float hx=step(.5,fract((gl_FragCoord.x+gl_FragCoord.y)/(9.*px.x)));float un=1.-smoothstep(.2,.6,kn);vec3 gr=vec3(dot(col,vec3(.3,.5,.2)));col=mix(col,mix(gr*vec3(1.05,.95,.85),col,.35)*(.78+.09*hx),un*.48);col+=vec3(.05,.22,.16)*smoothstep(.4,.8,kn)*.55;}
 // shore: wet sand, foam that comes and goes
 float fo=ns(wp*3.+t*.12),br=.5+.5*sin(t*.8+ns(wp*.8)*6.);float wd=max(24.+34.*br,aa*(1.2+1.3*br));float foam=(1.-smoothstep(wd*.25,wd,c))*smoothstep(.25,.75,fo+.25);col=mix(col,vec3(.96,1.,.98),foam*.72*step(0.,c)*(1.-sat*smoothstep(12.6,13.4,z)));
 vec3 ld=mix(vec3(.10,.235,.155),vec3(.23,.42,.25),clamp(.5+r*1.1,0.,1.));ld=mix(ld,vec3(.40,.43,.27),smoothstep(.25,.95,r)*.6);ld*=.86+r*.75;ld=mix(ld,vec3(.90,.80,.58),(1.-smoothstep(aa*.4,max(42.,aa*1.6),-c))*.85);
 float ph=sat*smoothstep(12.2,13.1,z),al=mix(1.,wt*mix(1.,.12+.88*smoothstep(0.,230.,c),smoothstep(12.8,13.6,z)),ph);col=mix(ld,col,wt);float vg=length(s-.5);col*=1.-vg*vg*.24;o=vec4(col*al,al);}`;

  S.supported = () => { if (S._sup === undefined) { const c = document.createElement('canvas'); const gl = c.getContext('webgl2'); S._sup=!!gl; S.maxTex=gl?.getParameter(gl.MAX_TEXTURE_SIZE); } return S._sup; };
  if (window.L) S.Layer = L.Layer.extend({
    options: { lines: true, measured: false, steep: false },
    initialize(o) { L.setOptions(this, o); },
    onAdd(map) {
      this._map = map; const pane = map.getPane('sea') || (() => { const p = map.createPane('sea'); p.style.zIndex = 245; p.style.pointerEvents = 'none'; return p; })(); const c = this.c = L.DomUtil.create('canvas', 'kwSea leaflet-zoom-animated', pane); c.style.pointerEvents = 'none'; const gl = this.gl = c.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'default' }); if (!gl) return;
      c.addEventListener('webglcontextlost', e => { e.preventDefault(); this.pr = null; }); c.addEventListener('webglcontextrestored', () => this.build()); this.pr=null; this.t0 = performance.now(); this.size(); const loop = n => { this.raf = requestAnimationFrame(loop); if (document.hidden || window.KWTrips?.active() || !c.offsetParent || this.zooming) return; if(!this.pr){if(!this.gl||this.gl.isContextLost())return;this.build();this.size();} if (n - (this.last || 0) < (this.slow ? 66 : n - (this.touched || 0) < 25e3 ? 32 : 60)) return; this.last = n; this.draw(); }; this.raf = requestAnimationFrame(loop);
    },
    onRemove() { cancelAnimationFrame(this.raf); this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); L.DomUtil.remove(this.c); this.gl = null; },
    getEvents() { return { move: this.reset, resize: this.size, viewreset: this.reset, zoom: this.reset, zoomanim: this.anim, zoomend: this.after }; },
    build() { const gl = this.gl, sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error('sea map', gl.getShaderInfoLog(o)); return o; }, p = this.pr = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); this.u = {}; for (const n of ['D', 'C', 'L', 'K', 'B', 'px', 't', 'z', 'lines', 'show', 'sat', 'steep', 'cur']) this.u[n] = gl.getUniformLocation(p, n); const tx = (i, f) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of ['TEXTURE_WRAP_S', 'TEXTURE_WRAP_T']) gl.texParameteri(gl.TEXTURE_2D, gl[k], gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); f(); }; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); const T = gl.TEXTURE_2D; tx(0, () => gl.texImage2D(T, 0, gl.R16F, S.w, S.h, 0, gl.RED, gl.FLOAT, S.dep)); tx(1, () => gl.texImage2D(T, 0, gl.R8, S.cw, S.ch, 0, gl.RED, gl.UNSIGNED_BYTE, S.coast)); tx(2, () => gl.texImage2D(T, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([128]))); tx(3, () => gl.texImage2D(T, 0, gl.R8, S.w, S.h, 0, gl.RED, gl.UNSIGNED_BYTE, S.known)); ['D', 'C', 'L', 'K'].forEach((n, i) => gl.uniform1i(this.u[n], i)); S.relief().then(i => { if (this.gl !== gl || gl.isContextLost()) return; gl.activeTexture(gl.TEXTURE2); const max = gl.getParameter(gl.MAX_TEXTURE_SIZE); let q = i; if (i.width > max) { q = document.createElement('canvas'); q.width = max; q.height = Math.round(max * i.height / i.width); q.getContext('2d').drawImage(i, 0, 0, q.width, q.height); } gl.texImage2D(T, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, q); gl.generateMipmap(T); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); this.full = true; this.draw(); }).catch(() => {}); },
    size() { if (!this.gl) return; const s = this._map.getSize(), r = this.dpr = Math.min(devicePixelRatio || 1, this.slow ? 1 : 1.75); this.c.width = Math.max(1, Math.round(s.x * r)); this.c.height = Math.max(1, Math.round(s.y * r)); this.c.style.width = s.x + 'px'; this.c.style.height = s.y + 'px'; this.reset(); },
    reset() { if (!this.gl || this.zooming) return; this.touched = performance.now(); const m = this._map; L.DomUtil.setPosition(this.c, m.containerPointToLayerPoint([0, 0])); this.draw(); },
    anim(e) { const m = this._map, k = m.getZoomScale(e.zoom, m.getZoom()), tl = m.containerPointToLatLng([0, 0]); this.zooming = 1; L.DomUtil.setTransform(this.c, m._latLngToNewLayerPoint(tl, e.zoom, e.center), k); },
    after() { this.zooming = 0; this.reset(); },
    draw() {
      const gl = this.gl, m = this._map;
      if (!gl || !this.pr || !m || document.hidden || window.KWTrips?.active() || document.getElementById('kwDive')) return; const n0 = performance.now(), z = m.getZoom(), sz = m.getSize(), W = 256 * Math.pow(2, z), tl = m.project(m.containerPointToLatLng([0, 0]), z), U = this.u; gl.viewport(0, 0, this.c.width, this.c.height); gl.uniform4f(U.B, (tl.x / W - X0) / (X1 - X0), (tl.y / W - Y0) / (Y1 - Y0), sz.x / W / (X1 - X0), sz.y / W / (Y1 - Y0)); gl.uniform2f(U.px, this.dpr, this.c.height); gl.uniform1f(U.t, (n0 - this.t0) / 1000 % 3600); gl.uniform1f(U.z, z); gl.uniform1f(U.lines, this.options.lines ? 1 : 0); gl.uniform1f(U.show, this.options.measured ? 1 : 0); gl.uniform1f(U.steep, this.options.steep ? 1 : 0); this.photo = (this.photo || 0) + ((this.photoOn ? 1 : 0) - (this.photo || 0)) * .12; gl.uniform1f(U.sat, this.photo); const q = this.current || [0, 0]; gl.uniform2f(U.cur, q[0], q[1]); gl.drawArrays(gl.TRIANGLES, 0, 3);
      // a phone that struggles gets fewer dots and fewer pictures per second
      this.n = (this.n || 0) + 1; if (this.n === 30 || this.n === 90 || this.n === 200) { const p = new Uint8Array(4), a = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); if (performance.now() - a > 34 && !this.slow) { this.slow = 1; this.size(); } }
    },
    set(o) { Object.assign(this.options, o); this.draw(); return this; }
  });
  // small numbers on the depth lines, placed again each time the map stops moving
  if (window.L) S.Numbers = L.LayerGroup.extend({
    onAdd(m) { L.LayerGroup.prototype.onAdd.call(this, m); m.on('moveend resize fhunits', this.put, this); this.put(); }, onRemove(m) { m.off('moveend resize fhunits', this.put, this); this.clearLayers(); L.LayerGroup.prototype.onRemove.call(this, m); },
    put() {
      const m = this._map; if (!m || !S.ok) return; this.clearLayers(); if(window.KWTrips?.active())return;const z = m.getZoom(), sz = m.getSize(), LV = z > 11.6 ? [5, 10, 15, 20, 30, 40, 50, 60, 75, 100, 150, 200, 300, 500, 1000] : z > 9.6 ? [20, 50, 100, 200, 500, 1000, 2000] : [50, 200, 1000, 2000], put = []; if (z < 8.6) return;
      for (let cx = 40; cx < sz.x - 30; cx += 78) { let p = null; for (let y = 50; y < sz.y - 90; y += 7) { const q = m.containerPointToLatLng([cx, y]), a = S.at(q.lat, q.lng); if (!a || !a.d) { p = null; continue; } if (p !== null) for (const l of LV) if ((p < l) !== (a.d < l)) { if (put.every(o => Math.hypot(o[0] - cx, o[1] - y) > (o[2] === l ? 170 : 62))) { put.push([cx, y, l]); this.addLayer(L.marker(q, { interactive: false, keyboard: false, zIndexOffset: -900, icon: L.divIcon({ className: 'seaNo' + (l === 200 ? ' edge' : ''), html: window.SeaUI?.depthVal ? SeaUI.depthVal(l,SeaUI.feet()) : l+' m', iconSize: [58, 18] }) })); } break; } p = a.d; } }
    }
  });
  window.KWSea = S;
})();
