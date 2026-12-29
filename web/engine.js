/* Shizu 3D motoru: kütüphanesiz WebGL. Shizu'nun modeli model.js'te, burada iskelete bağlanıp hareket eder. */
"use strict";
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
};
const RAD = Math.PI / 180;

const DUVAR = -.175;

/* ---------- Duruşlar ---------- */
/* p: kalça (üçüncü sayı yana kayma), a: omurga açısı, b: omurga kavisi (+ geriye, - yuvarlak), h: baş açısı,
   rp/rc: kalça ve göğüs dönüşü, hR/hL: eller, fR/fL: ayak bilekleri,
   eR/eL: dirsek yönü, kR/kL: diz yönü, tR/tL: [parmak ucu, yere düz], y: karın çekme, dv: 1 ise arkada duvar durur */
const POSE = (o) => Object.assign({
  p: [0, .78], a: 90, b: 0, h: null, rp: 0, rc: 0, y: 0, ic: 0, dv: 0, mR: 0, mL: null,
  hR: [.05, .7, .27], hL: null, fR: [0, .07, .1], fL: null,
  eR: [-1, 0, .3], eL: null, kR: null, kL: null, tR: [0, 1], tL: null
}, o);
const mz = v => v && [v[0], v[1], -v[2]];
function fill(o) {
  const q = POSE(o);
  if (q.h === null) q.h = q.a;
  if (q.mL === null) q.mL = q.mR; q.hL = q.hL || mz(q.hR); q.fL = q.fL || mz(q.fR); q.eL = q.eL || mz(q.eR); q.tL = q.tL || q.tR.slice();
  const f = [Math.sin(q.a * RAD), -Math.cos(q.a * RAD), 0];
  if (q.fk) dirsekli(q);
  q.kR = q.kR || f; q.kL = q.kL || (o.kR ? mz(o.kR) : f);
  return q;
}
function mirror(q) {
  return Object.assign({}, q, q.p[2] ? { p: mz(q.p) } : 0, {
    hR: mz(q.hL), hL: mz(q.hR), fR: mz(q.fL), fL: mz(q.fR), eR: mz(q.eL), eL: mz(q.eR),
    kR: mz(q.kL), kL: mz(q.kR), tR: q.tL, tL: q.tR, rp: -q.rp, rc: -q.rc, mR: q.mL, mL: q.mR
  });
}
function lerpPose(a, b, t) {
  const o = {};
  for (const k in a) o[k] = Array.isArray(a[k]) ? (k === "p" ? [0, 1, 2].map(i => (a.p[i] || 0) * (1 - t) + (b.p[i] || 0) * t) : a[k].map((v, i) => v + (b[k][i] - v) * t)) : a[k] + (b[k] - a[k]) * t;
  return o;
}
/* omuz ve kalça noktaları: eller ve ayaklar bunların çevresinde yay çizer */
const OMUZ = .218, KALCA = .088, UKOL = .268, OKOL = .232, KOL = .25, BACAK = .36;
/* kürek kemiği: kol yukarı kalkınca omuz yükselir, öne uzanınca öne kayar */
function omuzN(C, S1, T1, F1, h, g) {
  const o = V.add(C, V.mul(S1, OMUZ * g)); if (!h) return o; const d = V.norm(V.sub(h, o)), y = Math.max(0, V.dot(d, T1)), f = Math.max(0, V.dot(d, F1));
  return V.add(o, V.add(V.add(V.mul(T1, .042 * y * y), V.mul(F1, .022 * f * f)), V.mul(S1, -.018 * y * y * g)));
}
function kok(q) {
  const T = [Math.cos(q.a * RAD), Math.sin(q.a * RAD), 0], F = [T[1], -T[0], 0], rl = (t, r) => { const c = V.cross(t, [0, 0, 1]); return V.add([0, 0, Math.cos(r * RAD)], V.mul(c, Math.sin(r * RAD))); };
  const P = [q.p[0], q.p[1], q.p[2] || 0], C = V.add(P, V.mul(T, .42)), M = V.add(V.mix(P, C, .5), V.mul(F, q.b)), S0 = rl(T, q.rp), S1 = rl(V.norm(V.sub(C, M)), q.rc);
  const T1 = V.norm(V.sub(C, M)), F1 = V.cross(T1, S1);
  return { hR: omuzN(C, S1, T1, F1, q.hR, 1), hL: omuzN(C, S1, T1, F1, q.hL, -1), fR: V.add(P, V.mul(S0, KALCA)), fL: V.add(P, V.mul(S0, -KALCA)) };
}
/* fk: [üst kol yönü, ön kol yönü]; dirsek sabit kalır, yalnızca ön kol döner */
function dirsekli(q) {
  const r = kok(q), u = V.norm(q.fk.slice(0, 3)), v = V.norm(q.fk.slice(3)), k = V.norm(V.add(u, v)), e = V.sub(u, V.mul(k, V.dot(u, k)));
  q.hR = V.add(r.hR, V.add(V.mul(u, UKOL), V.mul(v, OKOL))); q.hL = mz(q.hR); q.eR = V.len(e) > .02 ? V.norm(e) : q.eR; q.eL = mz(q.eR); return q;
}
/* sabit duran el/ayak yerinde kalır; hareket eden uzuv kökü çevresinde döner */
function arala(a, b, t) {
  const q = lerpPose(a, b, t), r = kok(q), ra = kok(a), rb = kok(b);
  if (a.fk && b.fk) {
    const x = V.norm(a.fk.slice(3)), y = V.norm(b.fk.slice(3)), w = Math.acos(Math.max(-1, Math.min(1, V.dot(x, y)))), v = w < .02 ? x : V.mul(V.add(V.mul(x, Math.sin((1 - t) * w)), V.mul(y, Math.sin(t * w))), 1 / Math.sin(w));
    q.fk = [...V.norm(a.fk.slice(0, 3)), ...v]; dirsekli(q);
  }
  for (const k of ["hR", "hL", "fR", "fL"]) {
    if (q.fk && k[0] === "h") continue;
    if (V.len(V.sub(a[k], b[k])) < 1e-6) { q[k] = a[k].slice(); continue; }
    const mx = (k[0] === "h" ? KOL : BACAK) * 1.99, va = V.sub(a[k], ra[k]), vb = V.sub(b[k], rb[k]), la = Math.min(mx, V.len(va)), lb = Math.min(mx, V.len(vb)), da = V.norm(va), db = V.norm(vb), c = Math.max(-1, Math.min(1, V.dot(da, db))), w = Math.acos(c);
    const d = w < .02 || w > 3.05 ? V.norm(V.mix(da, db, t)) : V.mul(V.add(V.mul(da, Math.sin((1 - t) * w)), V.mul(db, Math.sin(t * w))), 1 / Math.sin(w));
    q[k] = V.add(r[k], V.mul(d, la + (lb - la) * t)); q[k][1] = Math.max(q[k][1], Math.min(a[k][1], b[k][1]));
  }
  return q;
}
const ease = t => t * t * (3 - 2 * t);
function sample(frames, t) {
  let i = 0;
  while (i < frames.length - 2 && t >= frames[i + 1][0]) i++;
  const [t0, a] = frames[i], [t1, b] = frames[i + 1];
  return arala(a, b, ease(Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))));
}

/* ---------- Örgüler ---------- */
function gridMesh(n, m, f) {
  const d = [], ix = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) d.push(...f(i / n, j / m));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = i * (m + 1) + j, b = a + m + 1;
    ix.push(a, b, a + 1, b, b + 1, a + 1);
  }
  return { d, ix };
}

const VS = `
precision highp float; precision highp int; attribute vec4 q; uniform mat4 uV; uniform int k; uniform float uSh; uniform vec3 uL,A,B; uniform vec2 R;
varying vec3 n,w;
void main(){
  vec3 p;
  if(k==4){ // silindir (dambel)
    vec3 ax=normalize(B-A); vec3 h=abs(ax.y)<.9?vec3(0,1,0):vec3(1,0,0); vec3 u=normalize(cross(h,ax)),v=cross(ax,u);
    p=mix(A,B,q.w)+(u*q.x+v*q.z)*R.x; n=abs(q.y)>.5?ax*q.y:u*q.x+v*q.z;
  } else { p=q.xyz; n=k==5?vec3(q.w,0,0):vec3(0,q.w,0); } // mat, duvar
  if(uSh>.5){ p-=uL*(p.y-.004)/uL.y; }
  w=p; gl_Position=uV*vec4(p,1.);
}`;
const FS = `
precision highp float; precision highp int;
uniform int k; uniform float uSh,uSB; uniform vec3 uL,uE,c1,c2; varying vec3 n,w;
void main(){
  if(uSh>1.5&&w.x<${DUVAR}) discard; // duvarın arkasına gölge düşmez
  if(uSh>.5){ float d=length(w.xz); gl_FragColor=vec4(.01,.01,.04,.42*(1.-smoothstep(1.1,2.2,d))); return; }
  vec3 N=normalize(n),c=c1;
  if(k==3){ vec2 q=abs(w.xz); c=mix(c1,c2,clamp(smoothstep(.44,.443,q.y)+smoothstep(1.20,1.203,q.x),0.,1.)); }
  if(k==5){ vec2 q=abs(w.zy-vec2(0.,.96)); c=mix(c1,c2,clamp(smoothstep(.70,.703,q.x)+smoothstep(.945,.948,q.y),0.,1.)); }
  float d=smoothstep(-.35,1.,dot(N,uL)); vec3 vd=normalize(uE-w); float rim=pow(1.-max(dot(N,vd),0.),3.);
  vec3 col=c*(mix(vec3(.50,.46,.66),vec3(.88,.88,.98),N.y*.5+.5)*.62+vec3(1.,.96,.88)*d*.62);
  col+=vec3(.56,.51,1.)*rim*.32*(k==3||k==5?0.:1.)+pow(max(dot(N,normalize(uL+vd)),0.),40.)*.16*uSB;
  gl_FragColor=vec4(col,1.);
}`;

const COL = {
  demir: [.17, .18, .23], celik: [.74, .76, .82], kirmizi: [.56, .51, 1], gumus: [.72, .73, .78], mat: [.17, .15, .30], mat2: [.56, .51, 1], duvar: [.25, .22, .42], duvar2: [.32, .29, .52]
};

/* ---------- Shizu ----------
   Her köşe en çok dört kemiğe bağlıdır; kemik matrisleri iskeletten gelir (kemikler). */
const MVS = `precision highp float;
attribute vec4 p,j,e; attribute vec3 m; attribute vec2 u; uniform mat4 uV; uniform vec4 K[99]; uniform float uSh,uSap; uniform vec2 uAc; uniform vec3 uL;
varying vec3 n,w,b; varying vec2 t; varying float z;
void main(){
  vec3 q=p.xyz/16.,s=m; z=p.w; b=q; t=u;
  if(uSap>.5&&z>.5&&z<1.5){ q.x=-q.x; q.z=6.-q.z; s.xz=-s.xz; } // yüz yere yakınsa şapka ters döner
  vec4 A=vec4(0.),B=vec4(0.),C=vec4(0.);
  for(int i=0;i<4;i++){ float a=e[i]; if(a>0.){ int k=int(j[i]*3.+.5); A+=K[k]*a; B+=K[k+1]*a; C+=K[k+2]*a; } }
  vec4 h=vec4(q,1.); vec3 g=vec3(dot(A,h),dot(B,h),dot(C,h)); n=vec3(dot(A.xyz,s),dot(B.xyz,s),dot(C.xyz,s));
  if(uSh>.5) g-=uL*(g.y-.004)/uL.y;
  w=g; gl_Position=uV*vec4(g,1.);
  if(z>4.5){ float s=mod(z,2.)<.5?uAc.y:uAc.x; if(abs(floor((z-4.5)/2.)-s)>.5) gl_Position=vec4(2.,2.,2.,1.); } // 5-6 yumruk, 7-8 açık el, 9-10 saran el (sağ, sol)
}`;
const MFS = `precision highp float; precision highp int;
varying vec3 n,w,b; varying vec2 t; varying float z; uniform sampler2D D; uniform float uSh,uG; uniform vec3 uL,uE,uS,uF,uR; uniform int uDs; uniform vec4 MA[14],MB[14];
void main(){
  if(uSh>1.5&&w.x<${DUVAR}) discard; // duvarın arkasına gölge düşmez
  if(uSh>.5){ float d=length(w.xz); gl_FragColor=vec4(.01,.01,.04,.42*(1.-smoothstep(1.1,2.2,d))); return; }
  vec3 N=normalize(n),c=texture2D(D,t).rgb; float i=dot(c,vec3(.3,.5,.2));
  if(uDs>0){ // diğer kıyafetler: resimdeki kırmızı, siyah ve mor kumaşın rengi değişir
    if(z>.5&&z<1.5) c=mix(c,uS*(.25+1.1*c.r),smoothstep(.10,.28,c.r-max(c.g,c.b)));
    else if(z>.5){
      float mor=smoothstep(.22,.42,c.b-c.g); vec3 y=uR*(.30+.85*c.b);
      if(z<2.5&&(b.y>590.||(abs(b.x)<100.&&b.y>467.))){ vec3 f=uF*(.80+4.5*i); float x=abs(b.x);
        if(uDs==1) f=mix(f,uR*.92,step(abs(b.y-586.),6.)*step(x,100.));
        if(uDs==2) f=mix(f,uR*.92,step(abs(b.y-490.),7.)+step(abs(b.y-506.),2.));
        if(uDs==3) f=mix(f,uR*.92,step(abs(b.y-634.),3.)*step(100.,x)+step(abs(b.y-645.),2.)*step(100.,x));
        c=mix(f,c,smoothstep(.14,.36,i)); }
      c=mix(c,y,mor);
    }
  }
  float hot=0.;
  if(z<4.5&&!(z>1.5&&z<2.5&&b.y<470.&&abs(b.x)>110.)) for(int k=0;k<14;k++){ if(MB[k].w>0.){ vec3 pa=w-MA[k].xyz,ba=MB[k].xyz-MA[k].xyz; float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.); hot=max(hot,MB[k].w*(1.-smoothstep(MA[k].w*.62,MA[k].w*1.12,length(pa-ba*h)))); } }
  c=mix(c,vec3(.92,.20,.24)*(.22+.86*i),hot*(.62+.14*uG)); // çalışan kas: doku altında kalır, kumaşta ve kürkte aynı kırmızı
  float d=smoothstep(-.45,1.,dot(N,uL)); vec3 vd=normalize(uE-w); float rim=pow(1.-max(dot(N,vd),0.),3.);
  vec3 col=c*(mix(vec3(.72,.71,.76),vec3(.90,.90,.93),N.y*.5+.5)+vec3(.20,.195,.18)*d); // resmin kendi gölgesi dokuda; sahne ışığı yalnız hafifçe eklenir
  col+=(c+.05)*vec3(.80,.78,1.)*rim*.35;
  gl_FragColor=vec4(col,1.);
}`;

/* kıyafetler: şapka, forma, şerit rengi ve forma deseni; g: açıldığı gün */
const KIYAFET = [
  { ad: "Klasik", g: 0, s: [.80, .07, .13], f: [.075, .070, .095], v: [.44, .24, .90], d: 0 },
  { ad: "İlk hafta", g: 7, s: [.055, .30, .235], f: [.075, .185, .165], v: [.20, .80, .55], d: 1 },
  { ad: "Demir", g: 30, s: [.075, .075, .095], f: [.085, .085, .105], v: [.86, .10, .15], d: 2 },
  { ad: "Makine", g: 100, s: [.80, .52, .10], f: [.185, .13, .42], v: [.95, .68, .20], d: 3 }
];
class Sahne {
  constructor(canvas) {
    this.cv = canvas;
    // önce tam ayar, telefon kabul etmezse kenar yumuşatmasız ve sade ayar
    const ac = x => canvas.getContext("webgl", { alpha: true, stencil: true, premultipliedAlpha: false, ...x }), gl = this.gl = ac({ antialias: true, preserveDrawingBuffer: true }) || ac({ antialias: false, preserveDrawingBuffer: true }) || ac({ antialias: false, powerPreference: "low-power" });
    if (!gl) throw new Error("webgl yok"); if (gl.isContextLost()) throw new Error("bağlantı koptu");
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const p = this.pr = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(p, 0, "q"); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    gl.useProgram(p); this.u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); this.u[a.name] = gl.getUniformLocation(p, a.name); }
    this.mesh = { 3: this.buf(this.matMesh()), 4: this.buf(this.silMesh()), 5: this.buf(this.duvarMesh()) };
    this.modelKur(sh); gl.useProgram(p);
    this.hafif = false;
    this.yaw = 30; this.pitch = 12; this.uy = 0; this.up = 0; this.zoom = 1;
    gl.clearColor(0, 0, 0, 0);
  }
  /* modeli ve dokusunu ekran kartına yükler. Doku hazır olunca this.hazir çözülür */
  modelKur(sh) {
    const gl = this.gl, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, MVS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, MFS));
    ["p", "m", "u", "j", "e"].forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (const a of ["uV", "K", "uSh", "uSap", "uAc", "uL", "D", "uG", "uE", "uS", "uF", "uR", "uDs", "MA", "MB"]) u[a] = gl.getUniformLocation(p, a);
    const ham = atob(MODEL.veri), d = new Uint8Array(ham.length); for (let i = 0; i < d.length; i++) d[i] = ham.charCodeAt(i);
    const ix = []; let o = 0; for (const [r, c] of MODEL.parca) { for (let i = 0; i < r - 1; i++) for (let j = 0; j < c - 1; j++) { const a = o + i * c + j; ix.push(a, a + 1, a + c, a + 1, a + c + 1, a + c); } o += r * c; }
    const b = gl.createBuffer(), e = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    this.md = { p, u, b, e, n: ix.length, t: null };
    this.hazir = new Promise((tamam, olmadi) => { const im = new Image(); im.onerror = () => olmadi(new Error("doku açılmadı")); im.onload = () => {
      if (gl.isContextLost()) return tamam(); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const an = gl.getExtension("EXT_texture_filter_anisotropic"); if (an) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); this.md.t = t; tamam(); }; im.src = MODEL.doku; }); this.hazir.catch(() => {});
  }
  /* iskelete göre kemik matrisleri. Sıra build_model.py'deki WAD ile aynı: gövde 5, her yanda 13.
     Omuz, dirsek, kalça ve dizde ara eklem vardır: yarım bükülür, deri içe göçmez.
     Kolun ve uyluğun kendi ekseninde dönmesi eklemde sıfırdan başlar, kasın boyuna yayılır. */
  /* elin duruşu: { D: parmak yönü, n: avucun baktığı yön }. Kipler (duruştaki mR, mL):
     1 dik dambelin üst başını alttan avuçlar, 2 dambelin başını yukarıdan tutar, 3 dambelin iki ucundan tutar,
     4 bacağı sarar, 5 kulak arkası, 6 belde, 7 dizin üstünde, 8 açık el, avuç içeri */
  el(J, s) {
    const m = J["m" + s]; if (!m || m === 9) return null;
    const g = s === "R" ? 1 : -1, a = J["a" + s], X = V.mul, A = V.add, N = V.norm, dik = (e, d) => N(V.sub(e, X(d, V.dot(e, d)))), f = N(V.sub(a.b, a.k));
    if (m < 4) {
      const o = N(A(f, N(V.sub(J["a" + (g > 0 ? "L" : "R")].b, J["a" + (g > 0 ? "L" : "R")].k)))), ic = N(V.sub(J.aL.b, J.aR.b));
      if (m === 3) { const u = X(ic, g); return { D: dik(f, u), n: u }; }
      const e = m === 1 ? dik([0, 1, 0], ic) : dik(o, ic); return { D: e, n: X(ic, g) };
    }
    if (m === 4 || m === 7) {
      let y = null; for (const l of [J.lR, J.lL]) for (const [p, q] of [[l.a, l.k], [l.k, l.b]]) { const v = V.sub(q, p), t = Math.max(0, Math.min(1, V.dot(V.sub(a.b, p), v) / V.dot(v, v))), c = A(p, X(v, t)), d = V.len(V.sub(c, a.b)); if (!y || d < y.d) y = { d, c, e: N(v) }; }
      const n = N(V.sub(y.c, a.b)); if (m === 7) return { D: dik(f, n), n };
      let D = N(V.cross(n, y.e)); if (V.dot(D, f) < 0) D = X(D, -1); D = N(A(D, X(n, .55))); return { D, n: dik(n, D) };
    }
    if (m === 5) { const D = N(A(A(X(J.Fh, -.75), X(J.Sh, -.55 * g)), X(J.H, .35))); return { D, n: dik(X(J.Sh, -g), D) }; }
    if (m === 6) { const T = N(V.sub(J.M, J.P)), F = V.cross(T, J.S0), D = N(A(A(X(F, .8), X(T, -.45)), X(J.S0, -.25 * g))); return { D, n: dik(X(J.S0, -g), D) }; }
    return { D: f, n: dik(X(J.S1, -g), f) };
  }
  kemikler(J, db, ters) {
    const O = .0019, B = MODEL.kemik, K = new Float32Array(396), { P, M, C, S0, S1, H, Fh } = J, A = V.add, X = V.mul, N = V.norm, Y = [0, 1, 0], Z = [0, 0, 1];
    const dik = (e, d) => N(V.sub(e, X(d, V.dot(e, d))));
    // [d, e]: modeldeki eksenler, [D, E]: sahnedeki; o: modeldeki eklem noktası, yer: sahnedeki
    const koy = (i, [d, e], [D, E], o, yer, uz = 1) => { const u = V.cross(d, e), U = V.cross(D, E), t = o[1] === undefined ? B[o] : o; for (let r = 0; r < 3; r++) { let k = yer[r]; for (let c = 0; c < 3; c++) { const m = O * (D[r] * uz * d[c] + E[r] * e[c] + U[r] * u[c]); K[(i * 3 + r) * 4 + c] = m; k -= m * t[c]; } K[(i * 3 + r) * 4 + 3] = k; } };
    const don = (v, k, w) => { const c = Math.cos(w), s = Math.sin(w); return A(A(X(v, c), X(V.cross(k, v), s)), X(k, V.dot(k, v) * (1 - c))); };
    const tasi = (e, a, b) => { const x = V.cross(a, b), c = V.dot(a, b); return dik(A(A(X(e, c), V.cross(x, e)), X(x, V.dot(x, e) / Math.max(.02, 1 + c))), b); }; // a'yı b'ye götüren en kısa dönme
    const aci = (a, b, k) => Math.atan2(V.dot(V.cross(a, b), k), V.dot(a, b));
    const T0 = N(V.sub(M, P)), T1 = N(V.sub(C, M)), T2 = N(A(T0, T1)), F0 = V.cross(T0, S0), F1 = V.cross(T1, S1), F2 = dik(A(F0, F1), T2), gv = .42 / (O * (B[2][1] - B[0][1])), D0 = [Y, Z];
    koy(0, D0, [T0, F0], 0, P, gv); koy(1, D0, [T2, F2], 1, V.mix(V.mix(P, C, .5), M, .5), gv); koy(2, D0, [T1, F1], 2, C, gv); koy(3, D0, [T1, F1], 2, C, gv); koy(4, D0, [H, Fh], 4, A(C, X(H, .232)));
    this.acik = [J.mR === 9 ? 0 : 2, J.mL === 9 ? 0 : 2]; /* 9: boş yumruk */ const sap = {}; if (db && db.tip !== "ort") { const y = this.dambelYer(J, db, ters); (db.tip === "cift" ? ["R", "L"] : [ters ? "L" : "R"]).forEach((s, i) => sap[s] = y[i][1]); }
    [["R", 1], ["L", -1]].forEach(([s, g], n) => {
      const b = 5 + n * 6, k0 = 5 + n * 13;
      // iki parçalı uzuv. T, S, F: bağlı olduğu gövdenin eksenleri; yan: ara duruşun dışa eğimi
      const uzuv = (j, k, on, [T, S, F], bas, orta, son, yon, yan) => {
        const d1 = N(V.sub(B[j + 1], B[j])), e1 = dik(on, d1), u = V.cross(d1, e1), d2 = N(V.sub(B[j + 2], B[j + 1])), e2 = N(V.cross(u, d2)), gv2 = v => A(A(X(S, -v[0]), X(T, v[1])), X(F, v[2]));
        const D1 = N(V.sub(orta, bas)), E1 = dik(yon, D1), U = V.cross(D1, E1), D2 = N(V.sub(son, orta)), E2 = N(V.cross(U, D2)), z1 = V.len(V.sub(orta, bas)) / (O * V.len(V.sub(B[j + 1], B[j]))), z2 = V.len(V.sub(son, orta)) / (O * V.len(V.sub(B[j + 2], B[j + 1])));
        const r0 = gv2(d1), kat = Math.max(0, -V.dot(r0, D1)), Dh = N(A(A(r0, D1), A(X(S, g * yan * (1 + kat * 5)), X(F, yan * kat * 2)))), Eh = tasi(gv2(e1), r0, Dh), Es = tasi(Eh, Dh, D1), w = aci(Es, E1, D1); // w: uzvun kendi ekseninde toplam dönmesi
        koy(k, [d1, e1], [Dh, don(Eh, Dh, w * .2)], j, bas); koy(k + 1, [d1, e1], [D1, don(Es, D1, w * .6)], j, bas, z1); koy(k + 2, [d1, e1], [D1, E1], j, bas, z1);
        const dh = N(A(d1, d2)), Dy = N(A(D1, D2)); koy(k + 3, [dh, N(V.cross(u, dh))], [Dy, N(V.cross(U, Dy))], j + 1, orta); return { d2, e2, D2, E2, z2 };
      };
      const a = J["a" + s], l = J["l" + s], k = uzuv(b, k0, [0, 0, -1], [T1, S1, F1], a.a, a.k, a.b, a.f, .12); let D = k.D2, E = k.E2, yer = a.b;
      const eld = this.el(J, s); if (sap[s]) this.acik[n] = 0;
      if (eld) { D = eld.D; E = V.cross(X(eld.n, g), D); this.acik[n] = J["m" + s] === 5 || J["m" + s] === 8 ? 1 : 2; }
      else if (sap[s]) { const w = V.sub(sap[s], X(k.D2, V.dot(sap[s], k.D2))); if (V.len(w) > .3) E = V.dot(w, E) < 0 ? N(X(w, -1)) : N(w); } // yumruk dambelin sapına döner
      else { // yere basan avuç: el yere yaklaşırken bilek yumuşakça yatar
        const e = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, sirt = F1[1] > .5, q = e((.30 - a.b[1]) / .22) * (sirt ? e((.45 - Math.abs(k.D2[1])) / .3) : e((-k.D2[1] - .05) / .45));
        if (q > 0) { const Dy = sirt ? N([k.D2[0], 0, k.D2[2]]) : N([T1[0] >= 0 ? 1 : -1, 0, .12 * g]), Ey = V.cross([0, -g, 0], Dy); D = N(V.mix(D, Dy, q)); E = tasi(E, k.D2, D); E = don(E, D, aci(E, dik(Ey, D), D) * q); yer = [a.b[0], Math.max(a.b[1], .052 * q), a.b[2]]; if (q > .5) this.acik[n] = 1; }
      }
      const w = aci(k.E2, dik(E, k.D2), k.D2); // ön kolun dönmesi dirsekten bileğe doğru artar
      koy(k0 + 4, [k.d2, k.e2], [k.D2, don(k.E2, k.D2, w * .15)], b + 1, a.k, k.z2); koy(k0 + 5, [k.d2, k.e2], [k.D2, don(k.E2, k.D2, w * .6)], b + 1, a.k, k.z2); koy(k0 + 6, [k.d2, k.e2], [D, E], b + 2, yer);
      const m = uzuv(b + 3, k0 + 7, Z, [T0, S0, F0], l.a, l.k, l.b, l.f, 0); koy(k0 + 11, [m.d2, m.e2], [m.D2, m.E2], b + 4, l.k, m.z2);
      const c = 17 * RAD; const md = [-Math.sin(c) * g, 0, Math.cos(c)]; koy(k0 + 12, [md, Y], [l.t, l.up], b + 5, l.b);
      // topuk kalkınca ayak, parmak kökünden kıvrılır; parmaklar yerde düz kalır
      const pk = A(l.b, A(X(l.t, O * 64), X(l.up, -O * 20))), yk = Math.max(0, Math.min(1, (.12 - pk[1]) / .06)), pw = l.t[1] < 0 ? Math.max(0, Math.min(58 * RAD, Math.atan2(-l.t[1], Math.max(.05, l.up[1])))) * yk : 0;
      koy(31 + n, [md, Y], [A(X(l.t, Math.cos(pw)), X(l.up, Math.sin(pw))), A(X(l.up, Math.cos(pw)), X(l.t, -Math.sin(pw)))], A(B[b + 5], [md[0] * 64, -20, md[2] * 64]), pk);
    });
    return K;
  }
  model(K, o, Y, golge) {
    const gl = this.gl, { p, u, b, e, n, t } = this.md; if (!t) return; const g = o.giy || KIYAFET[0];
    gl.useProgram(p); this.cur = -1; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e);
    [[4, gl.SHORT, false, 0], [3, gl.BYTE, true, 8], [2, gl.UNSIGNED_SHORT, true, 12], [4, gl.UNSIGNED_BYTE, false, 16], [4, gl.UNSIGNED_BYTE, true, 20]].forEach(([s, tip, nr, yer], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, tip, nr, 24, yer); });
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u.D, 0); gl.uniform4fv(u.K, K); gl.uniformMatrix4fv(u.uV, false, this.VM); gl.uniform3fv(u.uL, this.LV); gl.uniform3fv(u.uE, this.EV);
    gl.uniform1f(u.uSh, golge || 0); gl.uniform1f(u.uSap, o.sapka ? 1 : 0); gl.uniform2fv(u.uAc, this.acik); gl.uniform1f(u.uG, .5 + .5 * Math.sin(o.tm * 4)); gl.uniform3fv(u.uS, g.s); gl.uniform3fv(u.uF, g.f); gl.uniform3fv(u.uR, g.v); gl.uniform1i(u.uDs, g.d);
    const x = [], y = []; for (let i = 0; i < 14; i++) { const q = Y[i]; x.push(...(q ? [...q[0], q[2]] : [0, 0, 0, 1])); y.push(...(q ? [...q[1], q[3]] : [0, 0, 0, 0])); } gl.uniform4fv(u.MA, x); gl.uniform4fv(u.MB, y);
    gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0); for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i); gl.useProgram(this.pr);
  }
  matMesh() {
    const d = [], ix = [], hw = 1.22, hd = .46, r = .1, N = 32, P = [];
    for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); P.push([Math.sign(c) * (hw - r) + c * r, Math.sign(s) * (hd - r) + s * r]); }
    d.push(0, 0, 0, 1); P.forEach(q => d.push(q[0], 0, q[1], 1)); P.forEach(q => d.push(q[0], -.03, q[1], .1));
    for (let i = 0; i < N; i++) { const a = 1 + i, b = 1 + (i + 1) % N; ix.push(0, a, b, a, a + N, b, b, a + N, b + N); }
    return { d, ix };
  }
  /* sırtın yaslandığı duvar: x = DUVAR düzleminde, köşeleri yuvarlak ince levha */
  duvarMesh() {
    const d = [], ix = [], hz = .72, hy = .965, r = .1, N = 32, P = [];
    for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); P.push([Math.sign(c) * (hz - r) + c * r, .96 + Math.sign(s) * (hy - r) + s * r]); }
    d.push(DUVAR, .96, 0, 1); P.forEach(q => d.push(DUVAR, q[1], q[0], 1)); P.forEach(q => d.push(DUVAR - .035, q[1], q[0], .1));
    for (let i = 0; i < N; i++) { const a = 1 + i, b = 1 + (i + 1) % N; ix.push(0, a, b, a, a + N, b, b, a + N, b + N); }
    return { d, ix };
  }
  silMesh() {
    const d = [], ix = [], N = 20;
    for (let i = 0; i <= N; i++) { const a = i / N * 2 * Math.PI, c = Math.cos(a), z = Math.sin(a); d.push(c, 0, z, 0, c, 0, z, 1, c, -1, z, 0, c, 1, z, 1); }
    d.push(0, -1, 0, 0, 0, 1, 0, 1); const o = (N + 1) * 4;
    for (let i = 0; i < N; i++) { const a = i * 4, b = a + 4; ix.push(a, a + 1, b, b, a + 1, b + 1, o, a + 2, b + 2, o + 1, a + 3, b + 3); }
    return { d, ix };
  }
  sil(a, b, r, c) { this.draw(4, (gl, u) => { gl.uniform3fv(u.A, a); gl.uniform3fv(u.B, b); gl.uniform2f(u.R, r, r); gl.uniform3fv(u.c1, c); gl.uniform1f(u.uSB, 2.5); }); }
  dambel(c, ax) {
    const at = t => V.add(c, V.mul(ax, t));
    this.sil(at(-.06), at(.06), .015, COL.celik);
    for (const s of [1, -1]) { this.sil(at(.055 * s), at(.10 * s), .062, COL.demir); this.sil(at(.10 * s), at(.122 * s), .048, COL.demir); this.sil(at(.122 * s), at(.126 * s), .026, COL.kirmizi); }
  }
  buf(m) {
    const gl = this.gl, b = gl.createBuffer(), e = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.d), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.ix), gl.STATIC_DRAW);
    return { b, e, n: m.ix.length };
  }
  draw(k, set) {
    const gl = this.gl, m = this.mesh[k], u = this.u;
    if (this.cur !== k) { gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.e); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.uniform1i(u.k, k); this.cur = k; }
    set(gl, u); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
  }
  iskelet(q) {
    const T = [Math.cos(q.a * RAD), Math.sin(q.a * RAD), 0], F = [T[1], -T[0], 0], z = [0, 0, 1];
    const roll = (t, r) => V.add(V.mul(z, Math.cos(r * RAD)), V.mul(V.cross(t, z), Math.sin(r * RAD)));
    const P = [q.p[0], q.p[1], q.p[2] || 0], C = V.add(P, V.mul(T, .42)), M = V.add(V.mix(P, C, .5), V.mul(F, q.b));
    const S0 = roll(T, q.rp), S1 = roll(V.norm(V.sub(C, M)), q.rc);
    const H = [Math.cos(q.h * RAD), Math.sin(q.h * RAD), 0], hd = V.add(C, V.mul(H, .292));
    const Sh = roll(H, q.rc), Fh = V.cross(H, Sh);
    const ik = (root, tgt, l1, l2, pole) => {
      let d = V.sub(tgt, root), L = V.len(d); const mx = (l1 + l2) * .995;
      d = V.norm(d); if (L > mx) { L = mx; } if (L < .08) L = .08;
      const end = V.add(root, V.mul(d, L)), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
      let pr = V.sub(pole, V.mul(d, V.dot(pole, d))); if (V.len(pr) < .01) pr = [0, 1, 0]; pr = V.norm(pr);
      return { a: root, k: V.add(V.add(root, V.mul(d, x)), V.mul(pr, y)), b: end, f: pr };
    };
    const T1 = V.norm(V.sub(C, M)), F1 = V.cross(T1, S1);
    const J = { P, C, M, S0, S1, H, hd, Sh, Fh, F, mR: Math.round(q.mR || 0), mL: Math.round(q.mL || 0) };
    for (const [s, g] of [["R", 1], ["L", -1]]) {
      J["a" + s] = ik(omuzN(C, S1, T1, F1, q["h" + s], g), q["h" + s], UKOL, OKOL, q["e" + s]);
      // diz yönü leğen kemiğinden gelir: diz her duruşta yalnızca öne bükülür; dis = uyluğun dışa dönüşü
      const kk = V.add(P, V.mul(S0, KALCA * g)), dis = Math.max(0, Math.min(1, q["k" + s][2] * g)), kd = V.norm(V.sub(q["f" + s], kk)), kp = V.add(V.norm(V.cross(S0, kd)), V.mul(S0, g * (q.ic || dis) * .85));
      const l = J["l" + s] = ik(kk, q["f" + s], BACAK, BACAK, kp);
      const d = V.norm(V.sub(l.b, l.k)), perp = V.norm(V.sub(l.f, V.mul(d, V.dot(l.f, d))));
      // ayak bileği menteşesi: nötr 90 derece; en çok 58 derece parmak ucu, 32 derece yukarı çekme
      const [pt, duz] = q["t" + s], don = w => V.add(V.mul(perp, Math.cos(w)), V.mul(d, Math.sin(w))), sx = V.norm([S0[0], 0, S0[2]]), az = V.norm(V.add(V.cross(sx, [0, -1, 0]), V.mul(sx, g * dis * .8)));
      let w = Math.max(0, Math.min(1, pt)) * 58 * RAD; if (duz > 0) { const h = Math.atan2(V.dot(az, d), Math.max(.05, V.dot(az, perp))); w += (h - w) * duz; }
      l.bilek = w / RAD; l.t = don(Math.max(-32 * RAD, Math.min(58 * RAD, w)));
      // bacak yana açıkken ayak bileği en çok 12 derece dışa döner, taban yere düz basar
      if (duz > .9) { const e = Math.asin(l.t[1]), y = Math.sin(Math.sign(e) * Math.max(0, Math.abs(e) - 12 * RAD)), c = Math.hypot(l.t[0], l.t[2]) || 1, k = Math.sqrt(1 - y * y) / c; l.t = [l.t[0] * k, y, l.t[2] * k]; }
      l.d = d;
    }
    return J;
  }
  /* iskeletten kas kapsülleri: [a, b, ra, rb]. Çizilmez; çalışan kasın yeri ve test bunlardan hesaplanır */
  kaslar(J, db, ters) {
    const { P, M, C, S0, S1, H, hd, Fh, Sh } = J, A = V.add, X = V.mul, mx = V.mix;
    const T0 = V.norm(V.sub(M, P)), T1 = V.norm(V.sub(C, M)), F0 = V.cross(T0, S0), F1 = V.cross(T1, S1);
    const cer = s => { const c = Math.max(0, Math.min(1, s)), t = V.norm(mx(T0, T1, c)), S = V.norm(mx(S0, S1, c)); return { p: A(mx(mx(P, M, c), mx(M, C, c), c), X(t, (s - c) * .42)), t, S, f: V.cross(t, S) }; };
    const at = (s, f, x, t = 0) => { const e = cer(s); return A(A(A(e.p, X(e.f, f)), X(e.S, x)), X(e.t, t)); };
    const yat = (s, x, r) => [at(s, 0, -x), at(s, 0, x), r, r], G = [], B = [], D = [], Y = [], pc = [];
    // gövde: karın, bel, göğüs kafesi (sonraki 1 = tişörtün altında, çizilmez)
    const gz = c => { c[4] = 1; return c; };
    G.push(gz(yat(.06, .070, .108)), gz(yat(.32, .070, .106)), gz(yat(.62, .088, .114)), gz(yat(.90, .120, .096)));
    for (const g of [1, -1]) {
      G.push(gz([at(.775, .066, .060 * g), at(.885, .050, .168 * g), .082, .072])); // büyük göğüs kası
      G.push(gz([at(.22, .012, .128 * g), at(.50, .020, .140 * g), .046, .050])); // yan karın
      G.push(gz([at(.38, -.022, .105 * g), at(.80, -.046, .176 * g), .066, .086])); // kanat
      G.push([A(A(C, X(H, .105)), X(S1, .040 * g)), at(1.03, -.012, .185 * g), .078, .060]); // trapez
      for (const q of [.20, .335, .47]) G.push(gz([at(q, .082, .036 * g), at(q, .076, .054 * g), .034, .032])); // düz karın
    }
    G.push([A(C, X(H, .075)), A(hd, X(H, -.07)), .098, .120], [A(hd, X(H, -.05)), A(hd, X(H, .045)), .148, .142], [A(A(hd, X(Fh, .075)), X(H, -.040)), A(A(hd, X(Fh, .122)), X(H, -.042)), .092, .074]);
    const eld = {}; if (db) { const y = this.dambelYer(J, db, ters); if (db.tip === "ort") eld.R = eld.L = 0; else (db.tip === "cift" ? ["R", "L"] : [ters ? "L" : "R"]).forEach((q, i) => eld[q] = y[i]); }
    const T = [], kh = [];
    for (const [s, g] of [["R", 1], ["L", -1]]) {
      const a = J["a" + s], ud = V.norm(V.sub(a.k, a.a)), el = V.norm(V.sub(a.f, X(ud, V.dot(a.f, ud)))), us = V.cross(ud, el), fd = V.norm(V.sub(a.b, a.k)), y = (t, e, z = 0) => A(A(mx(a.a, a.k, t), X(el, e)), X(us, z));
      const kol = [[A(a.a, X(S1, -.012 * g)), y(.34, 0), .106, .076], [a.a, y(.98, 0), .070, .056], [y(.42, -.040), y(.78, -.030), .064, .050], [y(.30, .040), y(.72, .028), .064, .048]]; G.push(...kol);
      G.push([y(.96, .004), mx(a.k, a.b, .30), .058, .072], [mx(a.k, a.b, .30), a.b, .072, .043]);
      if (eld[s]) { const [c, e] = eld[s]; G.push([A(c, X(e, -.026)), A(c, X(e, .026)), .049, .049], [A(a.b, X(fd, -.01)), c, .046, .046]); } // sapı kavrayan yumruk
      else { // el ve başparmak; yere basan avuç düz yatar
        const yer = a.b[1] < .1 && fd[1] < -.35, e = yer ? V.norm([T1[0] >= 0 ? 1 : -1, 0, .12 * g]) : fd, b = yer ? A(a.b, [0, -.006, 0]) : a.b, bp = yer ? [0, 0, -.050 * g] : X(el, -.050);
        G.push([b, A(b, X(e, yer ? .075 : .062)), yer ? .044 : .049, yer ? .036 : .042], [A(b, X(e, .004)), A(A(b, X(e, .040)), bp), .026, .020]);
      }
      const kes = y(.50, 0); kh.push(kes, ud); T.push(...[[kol[0][0], kol[0][1], .114, .092], [a.a, y(.62, 0), .088, .088], [y(.42, -.040), y(.62, -.034), .072, .070], [y(.30, .040), y(.62, .032), .072, .068]].map(c => { c[5] = 1; return c; }));
      const l = J["l" + s], td = V.norm(V.sub(l.k, l.a)), fr = V.norm(V.sub(l.f, X(td, V.dot(l.f, td)))), up = V.norm(V.sub(X(l.d, -1), X(l.t, -V.dot(l.d, l.t)))), cf = V.norm(V.sub(l.f, X(l.d, V.dot(l.f, l.d))));
      const ta = A(l.b, X(up, -.022)), h = mx(l.a, l.k, .84), yan = V.cross(l.t, up); l.fr = fr; l.cf = cf; l.up = up; l.yan = yan; pc.push(h, td);
      Y.push([A(ta, X(l.t, -.022)), A(ta, X(l.t, .060)), .047, .046], [A(ta, X(l.t, .060)), A(A(ta, X(l.t, .100)), X(up, -.010)), .045, .038], [A(ta, X(l.t, -.026)), A(A(l.b, X(l.d, -.030)), X(l.t, -.006)), .044, .047]);
      B.push([at(-.06, -.052, .070 * g), at(-.10, -.052, .072 * g), .098, .096], [l.a, mx(l.a, l.k, 1.05), .122, .112], [A(mx(l.a, l.k, .28), X(fr, .036)), A(mx(l.a, l.k, .95), X(fr, .014)), .104, .104]);
      D.push([mx(l.a, l.k, .3), l.k, .104, .070], [A(mx(l.a, l.k, .32), X(fr, .044)), A(mx(l.a, l.k, .80), X(fr, .030)), .088, .062], [A(mx(l.a, l.k, .78), X(V.cross(td, fr), -.030 * g)), A(A(l.k, X(td, -.045)), X(V.cross(td, fr), -.034 * g)), .054, .042], [A(l.k, X(td, -.01)), l.b, .068, .043], [A(mx(l.k, l.b, .14), X(cf, -.036)), A(mx(l.k, l.b, .44), X(cf, -.030)), .070, .050], [A(l.k, X(fr, .018)), A(l.k, X(l.d, .035)), .052, .046]);
    }
    B.push(yat(-.05, .056, .120), yat(.06, .066, .116));
    const sis = c => [c[0], c[1], c[2] + .009, c[3] + .009]; T.unshift(...G.slice(0, 18).map(sis), yat(-.05, .074, .152), yat(.12, .078, .130), [A(C, X(H, .02)), A(C, X(H, .17)), .112, .122]);
    const yD = V.norm(A(X(T1, .90), X(F1, .34)));
    kh.push(A(A(C, X(H, .088)), X(F1, .026)), yD, at(-.075, 0, 0), X(T0, -1));
    return { G, B, D, Y, T, kh, pc, at, F1, T1 };
  }
  /* çalışan kaslar: ışık yuvaları */
  yuvalar(J, k, m, ters) {
    const o = [], X = V.mul, A = V.add, mx = V.mix, g = x => m[x] || 0, e = (a, b, r, v) => { if (v) o.push([a, b, r, v]); };
    const at = k.at;
    e(at(.68, .10, 0), at(.55, .10, 0), .105, g("ust")); e(at(.12, .10, 0), at(.30, .10, 0), .105, g("alt")); e(at(.40, .10, -.06), at(.40, .10, .06), .080, g("derin")); e(at(.22, -.10, 0), at(.42, -.10, 0), .115, g("bel"));
    for (const [s, d] of [["R", 1], ["L", -1]]) {
      const a = J["a" + s], l = J["l" + s], tk = m.tek && s === (ters ? "R" : "L") ? 0 : 1, ud = V.norm(V.sub(a.k, a.a)), el = V.norm(V.sub(a.f, X(ud, V.dot(a.f, ud))));
      e(at(.80, .11, .055 * d), at(.90, .09, .135 * d), .105, g("gogus")); e(at(.44, -.04, .165 * d), at(.84, -.085, .165 * d), .135, g("sirt")); e(at(.30, .03, .150 * d), at(.50, .03, .165 * d), .085, g("yan"));
      e(A(a.a, X(ud, -.01)), mx(a.a, a.k, .22), .112, g("omuz")); e(A(mx(a.a, a.k, .45), X(el, -.055)), A(mx(a.a, a.k, .72), X(el, -.05)), .070, g("biceps")); e(A(mx(a.a, a.k, .35), X(el, .055)), A(mx(a.a, a.k, .70), X(el, .05)), .070, g("triceps"));
      e(at(-.06, -.10, .075 * d), at(-.10, -.10, .075 * d), .120, tk * g("kalca"));
      e(A(mx(l.a, l.k, .25), X(l.fr, .075)), A(mx(l.a, l.k, .80), X(l.fr, .065)), .105, tk * g("on")); e(A(mx(l.a, l.k, .28), X(l.fr, -.075)), A(mx(l.a, l.k, .85), X(l.fr, -.06)), .105, tk * g("arka")); e(A(mx(l.k, l.b, .15), X(l.cf, -.055)), A(mx(l.k, l.b, .50), X(l.cf, -.05)), .085, g("baldir"));
    }
    return o.sort((a, b) => b[3] - a[3]).slice(0, 14);
  }
  dambelYer(J, h, ters) {
    const z = [0, 0, 1], ek = a => { const f = V.norm(V.sub(a.b, a.k)); return h.ax === "x" ? [1, 0, 0] : h.ax === "y" ? [0, 1, 0] : h.ax === "on" ? V.norm(V.cross(f, z)) : h.ax === "kol" ? f : z; };
    if (h.tip === "ort") {
      const c = V.mix(J.aR.b, J.aL.b, .5), m = J.mR, t = this.el(J, "R");
      if (m === 3) return [[V.add(c, V.mul(t.D, .06)), t.n]];
      if (m) return [[V.add(c, V.mul(t.D, m === 1 ? .018 : .182)), t.D]];
      const e = ek(J.aR); return [[h.ax === "kol" ? V.add(c, V.mul(e, .09)) : c, e]];
    }
    return (h.tip === "cift" ? ["R", "L"] : [ters ? "L" : "R"]).map(s => { const a = J["a" + s]; const c = V.add(a.b, V.mul(V.norm(V.sub(a.b, a.k)), .052)); c[1] = Math.max(c[1], .05); return [c, ek(a)]; });
  }
  /* yakın plan: eklemin yeri ve kadrajın boyu. Kameraya yakın taraftaki eklem seçilir */
  odakYer(J, ad, yaw, yan) {
    const g = yan || (Math.cos(yaw) >= 0 ? "R" : "L"), l = J["l" + g], a = J["a" + g], mx = V.mix;
    return { diz: [l.k, .78], ayak: [V.add(l.b, V.mul(l.t, .05)), .62], bel: [mx(J.P, J.M, .8), .84], karin: [mx(J.P, J.M, 1.1), .84], kalca: [J.P, .86], sirt: [mx(J.M, J.C, .7), .88], gogus: [mx(J.M, J.C, .8), .84], omuz: [a.a, .74], dirsek: [a.k, .70], bilek: [a.b, .60], bas: [J.hd, .78] }[ad];
  }
  /* o.vp: [sol, genişlik] oranı; yan yana iki gösterimde ekranın yarısı */
  ciz(q, o) {
    const gl = this.gl, u = this.u, vp = o.vp || [0, 1], W = Math.round(this.cv.width * vp[1]), H = this.cv.height;
    gl.viewport(Math.round(this.cv.width * vp[0]), 0, W, H); if (!vp[0]) gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); this.cur = -1;
    const J = this.iskelet(q); let cam = o.cam;
    if (o.odak && o.yakin > .001) { const y = this.odakYer(J, o.odak, (cam.yaw + this.uy) * RAD, o.yan); if (y) cam = { ...cam, t: V.mix(cam.t, y[0], o.yakin), h: cam.h + (y[1] - cam.h) * o.yakin, w: cam.w + (y[1] * .9 - cam.w) * o.yakin }; }
    const yaw = (cam.yaw + this.uy) * RAD, pt = Math.max(2, Math.min(80, cam.pitch + this.up)) * RAD;
    const asp = W / H, fov = 26 * RAD, need = Math.max(cam.h, cam.w / asp), dist = need / (2 * Math.tan(fov / 2)) + .3;
    const tg = cam.t, E = V.add(tg, V.mul([Math.sin(yaw) * Math.cos(pt), Math.sin(pt), Math.cos(yaw) * Math.cos(pt)], dist));
    const f = V.norm(V.sub(tg, E)), s = V.norm(V.cross(f, [0, 1, 0])), up = V.cross(s, f);
    const n = .1, fa = 30, c = 1 / Math.tan(fov / 2);
    const P = [c / asp, c, (fa + n) / (n - fa), 2 * fa * n / (n - fa)];
    const ve = [s, up, V.mul(f, -1)], tr = ve.map(a => -V.dot(a, E));
    const M = [];
    for (let i = 0; i < 3; i++) { const vx = ve[0][i], vy = ve[1][i], vz = ve[2][i]; M.push(P[0] * vx, P[1] * vy, P[2] * vz, -vz); }
    M.push(P[0] * tr[0], P[1] * tr[1], P[2] * tr[2] + P[3], -tr[2]);
    const L = V.norm([.35, 1, .45]);
    gl.uniformMatrix4fv(u.uV, false, new Float32Array(M)); gl.uniform3fv(u.uL, L); gl.uniform3fv(u.uE, E);
    gl.uniform1f(u.uSh, 0);
    if (o.mat !== false) this.draw(3, (gl, u) => { gl.uniform3fv(u.c1, COL.mat); gl.uniform3fv(u.c2, COL.mat2); gl.uniform1f(u.uSB, 0); });
    if (q.dv > .5) this.draw(5, (gl, u) => { gl.uniform3fv(u.c1, COL.duvar); gl.uniform3fv(u.c2, COL.duvar2); gl.uniform1f(u.uSB, 0); });
    const Y = this.yuvalar(J, this.kaslar(J, o.db, o.ters), o.mus || {}, o.ters), K = this.kemikler(J, o.db, o.ters), db = o.db ? this.dambelYer(J, o.db, o.ters) : []; this.VM = new Float32Array(M); this.LV = L; this.EV = E;
    // gölge
    gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const g = q.dv > .5 ? 2 : 1; this.model(K, o, [], g); gl.uniform1f(u.uSh, g); for (const d of db) this.dambel(...d);
    gl.uniform1f(u.uSh, 0); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST);
    this.model(K, o, Y); for (const d of db) this.dambel(...d);
  }
}
