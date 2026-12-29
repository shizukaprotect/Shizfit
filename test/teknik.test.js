"use strict";
/* Hareketlerin tekniği: eklem açıları, antrenörlük kaynaklarında yazan ölçülerle karşılaştırılır.
   Çalıştır: node test/teknik.test.js */
const fs = require("fs"), path = require("path"), vm = require("vm");
const oku = f => fs.readFileSync(path.join(__dirname, "..", "web", f), "utf8").replace(/^"use strict";/m, "");
const OLC = `
const Z = Object.create(Sahne.prototype), dg = x => x * 180 / Math.PI, A = (a, b) => dg(Math.acos(Math.max(-1, Math.min(1, V.dot(V.norm(a), V.norm(b)))))), eg = v => dg(Math.asin(V.norm(v)[1])), HATA = []; let say = 0;
const olc = (id, i) => { const q = H[id].kare[i][1], J = Z.iskelet(q), t = {}; for (const s of ["R", "L"]) { const a = J["a" + s], l = J["l" + s], u = V.sub(a.k, a.a), f = V.sub(a.b, a.k), th = V.sub(l.k, l.a), sh = V.sub(l.b, l.k), T = V.sub(J.C, J.P);
  t[s] = { dirsek: 180 - A(u, f), acik: A(u, V.mul(T, -1)), ust: eg(u), on: eg(f), diz: 180 - A(th, sh), kalca: A(th, T), uyluk: eg(th), baldir: eg(sh), diz_y: l.k[1], ayak_y: l.b[1], el: a.b }; } t.govde = eg(V.sub(J.C, J.P)); t.J = J; return t; };
// [hareket, kare, yan, ölçü, en az, en çok]; açılar derece, 180 = tam düz eklem
const KURAL = [
  ["yerpres", 0, "R", "acik", 38, 58], ["yerpres", 0, "R", "on", 78, 90], ["yerpres", 1, "R", "dirsek", 160, 180],
  ["omuzpres", 0, "R", "on", 75, 90], ["omuzpres", 1, "R", "dirsek", 155, 180], ["thruster", 3, "R", "dirsek", 145, 180],
  ["yanacis", 1, "R", "ust", -15, 5], ["onekaldir", 1, "R", "ust", -20, 5], ["onekaldir", 0, "R", "dirsek", 140, 178], ["onekaldir", 1, "R", "dirsek", 140, 178], ["tersacis", 1, "R", "dirsek", 135, 175], ["tersacis", 1, "R", "ust", -10, 25],
  ["sinav", 1, "R", "acik", 35, 60], ["dizsinav", 1, "R", "acik", 35, 60], ["elmas", 1, "R", "acik", 0, 30],
  ["sinav", 0, "R", "kalca", 168, 180], ["sinav", 1, "R", "kalca", 165, 180], ["sinav", 0, "R", "diz", 160, 180], ["dizsinav", 0, "R", "kalca", 170, 180], ["dizsinav", 1, "R", "kalca", 165, 180],
  ["plank", 0, "R", "kalca", 168, 180], ["plank", 0, "R", "ust", -90, -80], ["renegade", 0, "R", "kalca", 165, 180], ["renegade", 1, "R", "ust", 5, 60],
  ["kickback", 0, "R", "dirsek", 80, 100], ["kickback", 1, "R", "dirsek", 160, 180], ["kickback", 1, "R", "ust", -20, 15], ["tricepsust", 0, "R", "ust", 70, 90], ["tricepsust", 1, "R", "ust", 65, 90],
  ["curl", 0, "R", "dirsek", 165, 180], ["curl", 1, "R", "ust", -90, -70], ["hammer", 1, "R", "ust", -90, -70],
  ["squat", 1, "R", "uyluk", -20, 8], ["goblet", 1, "R", "uyluk", -20, 8], ["sumo", 1, "R", "uyluk", -25, 8], ["thruster", 1, "R", "uyluk", -20, 8],
  ["lunge", 1, "L", "diz", 78, 102], ["lunge", 1, "R", "diz", 78, 102], ["lunge", 1, "L", "baldir", -90, -72], ["split", 1, "L", "diz", 78, 102], ["split", 1, "R", "diz", 78, 102],
  ["rdl", 1, "R", "baldir", -90, -78], ["rdl", 1, "R", "diz", 145, 172], ["rdl", 1, "R", "dirsek", 145, 180], ["tekrdl", 1, "R", "kalca", 160, 180], ["tekrdl", 1, "R", "diz", 155, 180], ["tekrdl", 1, "L", "diz", 145, 172],
  ["baldir", 1, "R", "diz", 158, 180], ["kopru", 1, "R", "kalca", 172, 180], ["kopru", 1, "R", "diz", 80, 105], ["kalcaitis", 1, "R", "kalca", 172, 180], ["tekkopru", 1, "L", "kalca", 165, 180], ["tekkopru", 1, "L", "diz", 160, 180],
  ["olubocek", 0, "R", "kalca", 85, 95], ["olubocek", 0, "R", "diz", 85, 100], ["olubocek", 0, "R", "ust", 78, 90], ["topuk", 0, "R", "diz", 85, 100], ["bacakkaldir", 0, "R", "kalca", 80, 95], ["bacakkaldir", 0, "R", "diz", 160, 180], ["bacakkaldir", 1, "R", "diz", 160, 180], ["bacakkaldir", 1, "R", "ayak_y", .1, .3],
  ["hollow", 0, "R", "diz", 160, 180], ["hollow", 0, "R", "ayak_y", .15, .32], ["rustwist", 0, "R", "diz", 75, 110], ["yuksekdiz", 1, "R", "uyluk", -12, 10], ["march", 1, "L", "uyluk", -12, 10],
  ["duvarmelek", 0, "R", "dirsek", 80, 110], ["duvarmelek", 0, "R", "ust", -20, 10], ["duvarmelek", 1, "R", "dirsek", 115, 180],
  ["pullover", 0, "R", "dirsek", 135, 175], ["pullover", 1, "R", "dirsek", 135, 175], ["fly", 0, "R", "dirsek", 135, 170], ["fly", 1, "R", "dirsek", 135, 170], ["pike", 0, "R", "kalca", 60, 100], ["swing", 1, "R", "dirsek", 145, 180]
];
for (const [id, i, s, k, a, b] of KURAL) { say++; const v = olc(id, i)[s][k]; if (v < a || v > b) HATA.push(id + " kare " + i + " " + s + " " + k + " = " + v.toFixed(2) + ", beklenen " + a + " - " + b); }
const bak = (ad, ok, v) => { say++; if (!ok) HATA.push(ad + " = " + v); };
let g = Math.abs(olc("rustwist", 0).govde); bak("rustwist gövde eğimi 45 derece", g > 42 && g < 56, g);
g = Math.abs(olc("tersacis", 1).govde); bak("tersacis gövde yere yakın paralel", g < 28, g);
g = Math.abs(olc("fly", 0).R.dirsek - olc("fly", 1).R.dirsek); bak("fly dirsek açısı sabit", g < 12, g);
for (const [id, i] of [["sinav", 0], ["renegade", 0], ["dagci", 0], ["omuzdokun", 0], ["dizsinav", 0]]) { const t = olc(id, i), d = Math.abs(t.R.el[0] - t.J.C[0]); bak(id + " eller omuz altında", d < .1, d); }
for (const id of ["rustwist", "bisiklet"]) { const q = H[id].kare[1][1], J = Z.iskelet(q), m = V.mix(J.aR.b, J.aL.b, .5); if (id === "rustwist") bak("rustwist dambel göğsün döndüğü yanda", m[2] * V.cross(V.norm(V.sub(J.C, J.M)), J.S1)[2] > 0, m[2]); else bak("bisiklet karşı dirsek ve diz", (q.rc > 0) === (J.lL.k[0] < J.lR.k[0]), q.rc); }
for (const i of [0, 1, 2]) { const t = olc("duvarmelek", i), d = t.R.el[0] - DUVAR; bak("duvarmelek bilek duvarda", d > .03 && d < .075, d); }
{ const t = olc("ziplama", 1); bak("ziplama kollar yukarı", t.R.el[1] > t.J.C[1], t.R.el[1]); }
{ const t = olc("pike", 1), u = V.add(t.J.hd, V.mul(t.J.H, .1)); bak("pike baş ellerin önünde", u[0] > t.R.el[0], u[0]); }
globalThis.SONUC = { HATA, say };`;
const o = { console, Math }; o.globalThis = o;
vm.runInNewContext(["engine.js", "hareketler.js", "dambel.js"].map(oku).join("\n") + OLC, o);
o.SONUC.HATA.forEach(h => console.error(h)); console.log(`${o.SONUC.say} teknik ölçüsü denetlendi, ${o.SONUC.HATA.length} sorun`); process.exit(o.SONUC.HATA.length ? 1 : 0);
