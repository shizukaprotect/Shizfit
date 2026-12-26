"use strict";
/* Modelin derisi iskelete insan eklemi gibi uyuyor mu: komşu iki kemik arasındaki burulma ve ani dönme ölçülür.
   Çalıştır: node test/deri.test.js */
const fs = require("fs"), path = require("path"), vm = require("vm");
const oku = f => fs.readFileSync(path.join(__dirname, "..", "web", f), "utf8").replace(/^"use strict";/m, "");
const OLC = `
{ const Z = Object.create(Sahne.prototype), dg = x => x * 180 / Math.PI, R = {}, HIZ = {}, B = MODEL.kemik;
const YAN = ["omuzY", "omuz", "kolalt", "dirsekY", "onkol", "onkolalt", "bilek", "kalcaY", "kalca", "uylukalt", "dizY", "diz", "ayak"];
const AD = ["kalça", "bel", "göğüs", "boyun", "kafa", ...YAN.map(k => "sağ " + k), ...YAN.map(k => "sol " + k)];
// komşu kemik ve modeldeki uzun eksen
const cift = []; for (const n of [0, 1]) { const k = 5 + n * 13, b = 5 + n * 6, d = i => V.norm(V.sub(B[i + 1], B[i]));
  cift.push([2, k, d(b)], [k, k + 1, d(b)], [k + 1, k + 2, d(b)], [k + 4, k + 5, d(b + 1)], [k + 5, k + 6, d(b + 1)], [0, k + 7, d(b + 3)], [k + 7, k + 8, d(b + 3)], [k + 8, k + 9, d(b + 3)]); }
const M = (K, i, v) => V.norm([0, 1, 2].map(r => K[(i * 3 + r) * 4] * v[0] + K[(i * 3 + r) * 4 + 1] * v[1] + K[(i * 3 + r) * 4 + 2] * v[2]));
const bur = (K, p, i, d) => { const a = M(K, p, d), b = M(K, i, d), e = V.norm(V.cross(d, Math.abs(d[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), ea = M(K, p, e), eb = M(K, i, e), c = V.dot(a, b), x = V.cross(a, b), r = V.add(V.add(V.mul(ea, c), V.cross(x, ea)), V.mul(x, V.dot(x, ea) / (1.000001 + c))); return dg(Math.atan2(V.dot(V.cross(r, eb), b), V.dot(r, eb))); };
for (const id in H) { const h = H[id], k = h.kare, son = k[k.length - 1][0], N = 150; let on = null;
  for (let f = 0; f <= N; f++) { const t = Math.min(son - .001, son * f / N), J = Z.iskelet(sample(k, t)); Z.kaslar(J); const K = Z.kemikler(J, h.d ? { tip: h.d, ax: h.ax } : null, false);
    for (const x of K) if (!isFinite(x)) throw new Error(id + ": sayı bozuk");
    for (const [p, i, d] of cift) { const w = Math.abs(bur(K, p, i, d)), a = AD[p] + " > " + AD[i]; if (!R[a] || w > R[a][0]) R[a] = [Math.round(w), id, +t.toFixed(2)]; if (w > 62) (R._ = R._ || {})[id + " " + a] = Math.round(w); }
    const ds = AD.map((_, i) => [M(K, i, [0, 1, 0]), M(K, i, [0, 0, 1]), M(K, i, [1, 0, 0])]);
    if (on) ds.forEach((q, i) => { const v = Math.max(...q.map((x, c) => dg(Math.acos(Math.min(1, V.dot(x, on[i][c])))))) * N / son; if (v > 1500) HIZ[id + " " + AD[i]] = Math.max(HIZ[id + " " + AD[i]] || 0, Math.round(v)); });
    on = ds; } }
// iki elle tutulan dambel: iki avuç da dambele değmeli, avuç içi dambele bakmalı
const EL = {}; for (const id in H) { const h = H[id]; if (h.d !== "ort") continue; const k = h.kare, son = k[k.length - 1][0];
  for (let f = 0; f <= 60; f++) { const J = Z.iskelet(sample(k, Math.min(son - .001, son * f / 60))), [c, e] = Z.dambelYer(J, { tip: h.d, ax: h.ax })[0];
    for (const s of ["R", "L"]) { const t = Z.el(J, s); if (!t) { EL[id + " " + s] = "tutuş yok"; continue; }
      const av = V.add(V.add(J["a" + s].b, V.mul(t.D, .064)), V.mul(t.n, .032)), v = V.sub(av, c), y = V.dot(v, e), r = V.len(V.sub(v, V.mul(e, y))), uz = Math.hypot(Math.max(0, Math.abs(y) - .126), Math.max(0, r - .062));
      if (uz > .02 || V.dot(t.n, V.sub(c, J["a" + s].b)) < 0) EL[id + " " + s] = +uz.toFixed(3); } } }
globalThis.SONUC = { R, HIZ, EL }; }`;
const o = { console, Math, atob: s => Buffer.from(s, "base64").toString("binary") }; o.globalThis = o;
vm.runInNewContext(["model.js", "engine.js", "hareketler.js", "dambel.js"].map(oku).join("\n") + OLC, o);
const { R, HIZ, EL } = o.SONUC, kotu = R._ || {}; delete R._;
if (process.argv[2]) for (const a in R) console.log(a, R[a].join(" "));
for (const k in kotu) console.error("burulma:", k, kotu[k]); for (const k in HIZ) console.error("ani dönme:", k, HIZ[k]); for (const k in EL) console.error("el dambele değmiyor:", k, EL[k]);
const n = Object.keys(kotu).length + Object.keys(HIZ).length + Object.keys(EL).length; console.log(`deri ve eklem uyumu ölçüldü, ${n} sorun`); process.exit(n ? 1 : 0);
