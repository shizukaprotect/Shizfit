"use strict";
/* 100 günlük program kitaplığı kullanıyor mu: her hareket uygun bir kişide çıkmalı, aynı gün iki kez çıkmamalı.
   Çalıştır: node test/kapsam.test.js */
const fs = require("fs"), path = require("path"), vm = require("vm");
const oku = f => fs.readFileSync(path.join(__dirname, "..", "web", f), "utf8").replace(/^"use strict";/m, "");
const U = oku("uygulama.js"), kes = (a, b) => { const i = U.indexOf(a), j = U.indexOf(b, i); if (i < 0 || j < 0) throw new Error("uygulama.js içinde yok: " + a); return U.slice(i, j); };
const KOD = [kes("const GUN = ", "N(\"dil\""), "let S = bas(); const bugun = () => '2026-03-01';", kes("const sinir = ", "function takvim()"), "globalThis.X = { H, DUZEN, YAG, plan, isinma, S: () => S, sifir: () => (S = bas()) };"].join("\n");
const o = { console, Math, Date, JSON }; o.globalThis = o;
vm.runInNewContext(["engine.js", "hareketler.js", "dambel.js"].map(oku).join("\n") + "\n" + KOD, o);
const X = o.X, HEP = {}; let hata = 0, say = 0; const bak = (ok, ad) => { say++; if (!ok) { hata++; console.log("SORUN", ad); } };
const KISI = [["orta, çift dambel", [[5, 2], [8, 2]], 12, 25, 0], ["ileri, çift dambel", [[8, 2], [12, 2]], 30, 45, 0], ["tek dambel", [[8, 1]], 12, 25, 0], ["dambelsiz", [], 15, 30, 0], ["yeni başlayan", [[3, 2]], 4, 12, 0], ["beli hassas", [[5, 2]], 12, 25, 2]];
for (const [ad, dam, P, Sq, bel] of KISI) for (const D of [X.DUZEN, X.YAG]) for (const gun of [3, 4, 5, 6]) {
  X.sifir(); const S = X.S(); S.p.dam = dam.map(([kg, a]) => ({ kg, ad: a })); Object.assign(S.p.test, { P, S: Sq }); S.p.bel = bel; S.p.sure = 45;
  S.hafta = D[gun].map((tema, i) => ({ ...S.hafta[i], on: tema !== "top" ? 1 : 0, tema })); const G = new Set();
  for (let n = 1; n <= 100; n++) { const g = (n - 1) % 7, tema = D[gun][g], l = X.plan(n, tema, g);
    for (const x of [...l, ...X.isinma(n)]) { G.add(x.id); (HEP[x.id] = HEP[x.id] || new Set()).add(ad); bak(!(X.H[x.id].bel && bel >= X.H[x.id].bel), `${ad}: gün ${n} ${x.id} bele uygun değil`); }
    bak(l.length >= 3 && new Set(l.map(x => x.id)).size === l.length, `${ad} ${gun} gün: gün ${n} ${tema} tekrar ya da eksik`); }
  if (process.argv[2]) console.log(ad, gun, D === X.YAG ? "yağ" : "kas", G.size, "hareket");
}
/* bölge günleri */
X.sifir(); { const S = X.S(); S.p.dam = [{ kg: 8, ad: 2 }]; Object.assign(S.p.test, { P: 15, S: 30 }); S.p.sure = 45; for (const tema of ["gogus", "sirt", "omuz", "kol", "karin", "bacak"]) for (let n = 1; n <= 100; n++) { const l = X.plan(n, tema, 0); l.forEach(x => (HEP[x.id] = HEP[x.id] || new Set()).add(tema)); bak(l.length >= 3 && new Set(l.map(x => x.id)).size === l.length, `${tema} günü ${n} tekrar ya da eksik`); } }
for (const id in X.H) bak(HEP[id], `${id} hiçbir programda çıkmıyor`);
console.log(`${say} kapsam denetimi, ${hata} sorun`); process.exit(hata ? 1 : 0);
