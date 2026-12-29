"use strict";
/* Kollar, bacaklar, gövde ve baş birbirinin içinden geçiyor mu: kapsüller arası girişim, santimetre.
   Çalıştır: node test/carpisma.test.js [tablo] */
const fs = require("fs"), path = require("path"), vm = require("vm");
const oku = f => fs.readFileSync(path.join(__dirname, "..", "web", f), "utf8").replace(/^"use strict";/m, "");
const KOD = `
{ const Z = Object.create(Sahne.prototype), A = V.add, X = V.mul; var SON = {};
/* iki doğru parçası arasındaki en kısa uzaklık */
const uzak = (p, q, r, s) => { const u = V.sub(q, p), v = V.sub(s, r), w = V.sub(p, r), a = V.dot(u, u), b = V.dot(u, v), c = V.dot(v, v), d = V.dot(u, w), e = V.dot(v, w), D = a * c - b * b, k = x => Math.max(0, Math.min(1, x)); let i = D > 1e-9 ? k((b * e - c * d) / D) : 0, j = c > 1e-9 ? k((b * i + e) / c) : 0; i = a > 1e-9 ? k((b * j - d) / a) : 0; return V.len(V.sub(A(p, X(u, i)), A(r, X(v, j)))); };
for (const id in H) { const h = H[id], k = h.kare, son = k[k.length - 1][0], E = {};
  for (let i = 0; i <= 60; i++) { const t = Math.min(son - .001, son * i / 60), q = sample(k, t), J = Z.iskelet(q), B = {};
    for (const s of ["R", "L"]) { const a = J["a" + s], l = J["l" + s], f = V.norm(V.sub(a.b, a.k)), yer = a.b[1] < .1;
      B["onkol" + s] = [V.mix(a.k, a.b, .35), a.b, .048]; B["el" + s] = yer ? [a.b, a.b, .03] : [a.b, A(a.b, X(f, .07)), .034];
      B["uyluk" + s] = [V.mix(l.a, l.k, .45), l.k, .072]; B["baldir" + s] = [V.mix(l.k, l.b, .12), l.b, .048]; B["ayak" + s] = [l.b, A(l.b, X(l.t, .10)), .034]; }
    B.gogus = [V.mix(J.M, J.C, .55), V.mix(J.M, J.C, .85), .125]; B.karin = [V.mix(J.P, J.M, .5), J.M, .105]; B.bas = [J.hd, J.hd, .135];
    const C = (x, y) => { const p = B[x], r = B[y], g = (p[2] + r[2] - uzak(p[0], p[1], r[0], r[1])) * 100, ad = x + "-" + y; if (g > 0 && (!E[ad] || g > E[ad][0])) E[ad] = [+g.toFixed(1), +t.toFixed(2)]; };
    for (const s of ["R", "L"]) { for (const o of ["gogus", "karin", "bas", "uylukR", "uylukL", "baldirR", "baldirL"]) { C("onkol" + s, o); C("el" + s, o); } const z = s === "R" ? "L" : "R"; C("ayak" + s, "baldir" + z); C("ayak" + s, "uyluk" + z); }
    C("baldirR", "baldirL"); C("uylukR", "uylukL"); C("baldirR", "uylukL"); C("baldirL", "uylukR"); C("ayakR", "ayakL"); if (!h.d || h.d !== "ort") C("elR", "elL"); }
  SON[id] = E; }
globalThis.SON = SON; }`;
const o = { console, Math }; o.globalThis = o;
vm.runInNewContext(["engine.js", "hareketler.js", "dambel.js"].map(oku).join("\n") + KOD, o);
const SINIR = 5; /* elin dize, başa ya da bacağa değdiği tutuşlar 5 cm altında kalır */ let hata = 0;
for (const id in o.SON) { const L = Object.entries(o.SON[id]).sort((a, b) => b[1][0] - a[1][0]); if (process.argv[2]) { if (L.length) console.log(id, L.slice(0, 5).map(x => x[0] + " " + x[1].join("@")).join(", ")); } else for (const [k, v] of L) if (v[0] > SINIR) { hata++; console.error(`${id} ${k} = ${v[0]} cm (an ${v[1]})`); } }
console.log(`${Object.keys(o.SON).length} harekette iç içe geçme ölçüldü, ${hata} sorun`); process.exit(hata ? 1 : 0);
