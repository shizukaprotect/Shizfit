/* Sık yapılan hatanın 3D gösterimi. Her satır, doğru karelerin üstüne yazılan bozuk duruştur; metni H[id].hata'dadır.
   (q, i): i. kare; dönen alanlar duruşun yerine geçer. Tek yan verilirse öteki yan ayna olur. */
"use strict";
const uc = (a, b) => (q, i) => (i === 1 || i === 2 ? b : a);
const kalkan = q => q.hR[1] > .3 || q.hL[1] > .3;
const YANLIS = {
  squat: uc({}, { a: 46, b: -.12, h: 58, fR: [.02, .135, .14], tR: [.5, 0], hR: [.52, .70, .13] }),
  goblet: uc({}, { a: 48, b: -.10, h: 62, fR: [.02, .135, .16], tR: [.5, 0], hR: [.26, .68, .094] }),
  sumo: uc({}, { ic: -.42 }),
  rdl: uc({}, { a: 12, b: -.15, h: -14, hR: [.17, .34, .22] }),
  ciftrow: uc({ b: -.15, h: 2 }, { b: -.14, h: 2 }),
  tekkolrow: uc({}, { rc: 38, hR: [.02, .84, .30] }),
  omuzpres: uc({ b: .06, a: 94 }, { b: .15, a: 103, h: 108, hR: [-.10, 1.70, .25] }),
  curl: uc({}, { a: 107, b: .09, h: 104, p: [.06, .775] }),
  hammer: uc({ b: -.11, h: 66, a: 84 }, { b: -.12, h: 60, a: 82 }),
  yanacis: uc({ a: 78, h: 74 }, { a: 105, b: .08, h: 102, hR: [-.02, 1.24, .66] }),
  sinav: uc({ p: [.0, .29], a: 38, b: .13, h: 40 }, { p: [.02, .21], a: 36, b: .13, h: 38 }),
  dizsinav: uc({}, { p: [-.02, .335], a: 27, h: -24 }),
  elmas: uc({}, { eR: [-.2, .45, 1.8] }),
  pike: uc({}, { p: [-.02, .47], a: -4, h: 4 }),
  fly: uc({}, { hR: [-.42, .36, .42], eR: [0, -.6, 1] }),
  plank: () => ({ p: [0, .165], a: 24, b: .10, h: 26 }),
  yanplank: () => ({ p: [.02, .235], a: 41, h: 36 }),
  dagci: () => ({ p: [-.06, .63], a: -11, h: -4 }),
  kopru: uc({}, { p: [-.03, .375], a: 213, b: .13 }),
  kalcaitis: uc({}, { p: [-.03, .375], a: 213, b: .13, hR: [-.09, .555, .158] }),
  tekkopru: uc({ rp: 14 }, { rp: 34, p: [-.02, .27] }),
  superman: uc({}, { a: 27, b: .17, h: 62, hR: [.86, .66, .20], fR: [-.66, .40, .09] }),
  genissinav: uc({ p: [.0, .29], a: 32, b: .13, h: 36 }, { p: [.02, .18], a: 14, b: .10, h: 26 }),
  onsquat: uc({}, { a: 44, b: -.10, h: 56, hR: [.22, .72, .23], eR: [.2, -1, .3] }),
  gunaydin: uc({}, { a: 30, b: -.15, h: 0, hR: [.27, .70, .094] }),
  tersplank: () => ({ p: [.02, .22], a: 145, b: -.05, h: 130 }),
  ayi: () => ({ p: [-.06, .60], a: -11, h: -4 }),
  duvarmelek: uc({}, { a: 97, b: .09, h: 96, p: [-.02, .76], hR: [.10, 1.66, .33] }),
  kobra: uc({}, { p: [.02, .30], a: 27, b: .10, h: 60 }),
  kuskopek: q => { const s = q.fR[1] > .3 ? "R" : q.fL[1] > .3 ? "L" : ""; return s ? { b: .15, h: 40, ["f" + s]: [-.64, .74, q["f" + s][2]] } : {}; },
  olubocek: q => q.fR[1] < .4 || q.fL[1] < .4 ? { b: .20, p: [0, .165] } : {},
  hollow: () => ({ b: .15, p: [0, .155] }),
  bacakkaldir: uc({}, { b: .21, p: [0, .165] }),
  pullover: uc({}, { b: .21, p: [0, .165] }),
  mcgill: uc({}, { a: 140, b: -.10, h: 96 }),
  bisiklet: q => { const { hR, hL, eR, eL } = ense({ ...q, h: 104, a: 158 }); return { h: 104, a: 158, hR, hL, eR, eL }; },
  rustwist: q => Math.abs(q.rc) > 5 ? { rc: 0, hR: [.10, .46, q.rc > 0 ? .02 : .296], hL: [.10, .46, q.rc > 0 ? -.296 : -.02] } : {},
  omuzdokun: q => kalkan(q) ? { rp: q.hR[1] > .3 ? 40 : -40, p: [0, .44] } : {},
  renegade: q => kalkan(q) ? { rp: q.hR[1] > .3 ? 44 : -44, rc: q.hR[1] > .3 ? 36 : -36, p: [0, .43] } : {},
  onekaldir: uc({}, { a: 104, b: .09, h: 101, p: [.05, .775], hR: [.36, 1.36, .19] }),
  tersacis: uc({}, { a: 66, h: 62, p: [-.08, .76], hR: [.02, 1.18, .67] }),
  kickback: (q, i) => ({ fk: undefined, ...(i === 1 || i === 2 ? {} : { hR: [.26, .47, .24], eR: [-1, .3, .2] }) }),
  swing: (q, i) => i === 1 || i === 2 ? { hR: [.30, 1.42, .094], eR: [.4, -1, .8] } : { p: [-.16, .50], a: 70, h: 80, hR: [.17, .50, .094] },
  kalcafleks: () => ({ a: 58, h: 56 }),
  ziplama: (q, i) => i >= 2 ? { p: [0, .785], a: 90, h: 90, hR: [.05, .74, .29] } : {}
};
/* bozuk kareler, istenince bir kez hesaplanır */
const yanlisKare = id => yanlisKare[id] || (yanlisKare[id] = H[id].kare.map(([t, q], i) => {
  const y = YANLIS[id](q, i), o = { ...q, ...y }; for (const k of ["h", "e", "f", "t"]) if (y[k + "R"] && !y[k + "L"]) { const a = k + "L"; if (H[id].yonlu || Math.abs(q[k + "R"][0] - q[a][0]) > .05) continue; o[a] = k === "t" ? y[k + "R"].slice() : mz(y[k + "R"]); }
  if ("fk" in y && !y.fk) delete o.fk; return [t, o];
}));
/* hatanın en iyi göründüğü açı; yan yana bakışta iki tarafta da kullanılır */
const BAKIS = {
  duvarmelek: { yaw: 24, w: 1.1 }, omuzpres: { yaw: 14, w: .9 }, curl: { yaw: 14, w: .9 }, hammer: { yaw: 14, w: .9 }, yanacis: { yaw: 34, w: 1.35 }, onekaldir: { yaw: 14, w: 1.1 }, tersacis: { yaw: 34, w: 1.3 }, goblet: { yaw: 22 }, squat: { yaw: 22 },
  olubocek: { yaw: 4, pitch: 3, t: [.12, .28, 0], h: .72, w: 1.0 }, hollow: { yaw: 4, pitch: 3, t: [.0, .28, 0], h: .72, w: 1.0 }, bacakkaldir: { yaw: 4, pitch: 3, t: [-.05, .34, 0], h: .8, w: 1.1 }, pullover: { yaw: 4, pitch: 3, t: [-.18, .32, 0], h: .75, w: 1.05 },
  kopru: { yaw: 8, w: 1.25 }, kalcaitis: { yaw: 8, w: 1.25, t: [-.10, .34, 0] }, plank: { yaw: 12, w: 1.95 }, sinav: { yaw: 14, w: 1.95 }, rustwist: { yaw: 78, w: .95 },
  omuzdokun: { yaw: -62, pitch: 14, w: 1.1 }, renegade: { yaw: -62, pitch: 14, w: 1.1 }, tekkopru: { yaw: 74, pitch: 12, w: 1.0, t: [0, .34, 0] }
};
const bakisCam = id => ({ ...H[id].cam, ...BAKIS[id] });
