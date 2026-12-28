"use strict";
/* Hedefin artışı, ağır gelen dambelden iniş ve uzun aradan dönüş. Çalıştır: node test/ilerleme.test.js */
const fs = require("fs"), path = require("path"), vm = require("vm");
const oku = f => fs.readFileSync(path.join(__dirname, "..", "web", f), "utf8").replace(/^"use strict";/m, "");
/* uygulama.js ekrana bağlıdır; buradan yalnızca kaydın başlangıcı ile program motoru alınır */
const U = oku("uygulama.js"), kes = (a, b) => { const i = U.indexOf(a), j = U.indexOf(b, i); if (i < 0 || j < 0) throw new Error("uygulama.js içinde yok: " + a); return U.slice(i, j); };
const KOD = [kes("const GUN = ", "N(\"dil\""), "let S = bas(), BUGUN = '2026-03-01'; const bugun = () => BUGUN;", kes("const sinir = ", "function takvim()"),
  "globalThis.X = { H, mod, ex, kalem, setN, ilerlet, donus, rahat, hafif, plan, S: () => S, sifir: () => (S = bas()), gun: d => (BUGUN = d) };"].join("\n");
const o = { console, Math, Date, JSON }; o.globalThis = o;
vm.runInNewContext(["engine.js", "hareketler.js", "dambel.js"].map(oku).join("\n") + "\n" + KOD, o);
const X = o.X; let hata = 0, say = 0; const bak = (ok, ad) => { say++; if (!ok) { hata++; console.log("SORUN", ad); } };
const basla = (dam, kac, son) => { X.sifir(); const S = X.S(); S.p.dam = dam.map(kg => ({ kg, ad: 2 })); for (let i = 0; i < kac; i++) S.log.push({ d: son || "2026-02-28", t: "ust", l: [] }); return S; };

for (const id in X.H) {
  const h = X.H[id], [lo, hi] = h.ar, sure = h.tur === "sure";
  basla([5, 8, 12], 0); X.gun("2026-03-01"); if (!X.mod(id).kgs.includes(8)) continue;
  const e = X.ex(id), kur = (kg, r) => Object.assign(e, { kg, r, tp: 0, h: [] }), az = Math.floor(lo * .8) - 1; if (az < 1) continue;
  kur(8, lo); X.ilerlet(id, [lo, lo], lo, 1, 1); bak(e.kg === 8 && e.r > lo, `${id}: tamamlanınca artmadı`);
  kur(8, lo); X.ilerlet(id, [lo, az], lo, 1, 1); bak(e.kg === 8, `${id}: ilk kötü günde indi`);
  X.ilerlet(id, [az], lo, 1, 2); bak(e.kg === 5 && e.r >= lo && e.r <= hi && e.tp === 0, `${id}: iki kötü günde inmedi`);
  kur(8, lo); X.ilerlet(id, [az], lo, 1, 1); X.ilerlet(id, [lo], lo, 1, 2); X.ilerlet(id, [az], lo, 1, 3); bak(e.kg === 8, `${id}: araya iyi gün girdiği hâlde indi`);
  kur(8, lo); X.ilerlet(id, [az], lo, 1, 21); X.ilerlet(id, [az], lo, 1, 22); X.ilerlet(id, [az], lo, 1, 23); bak(e.kg === 8, `${id}: hafif hafta sayıldı`);
  kur(5, lo); X.ilerlet(id, [az], lo, 1, 1); X.ilerlet(id, [az], lo, 1, 2); bak(e.kg === 5 && e.r >= (sure ? 10 : 4), `${id}: en hafif dambelin altına indi`);
  kur(8, hi); X.ilerlet(id, [hi], hi, 0, 1); bak(e.kg === 12 && e.r === lo, `${id}: ağır dambele geçmedi`);
}
const ara = (D, b) => { const S = basla([5], 0); D.forEach(d => S.log.push({ d, t: "ust", l: [] })); X.gun(b); return X.donus(D.length + 1); };
bak(ara([], "2026-03-01") === 0, "ilk gün dönüş sayıldı"); bak(ara(["2026-02-16"], "2026-03-01") === 0, "13 gün"); bak(ara(["2026-02-15"], "2026-03-01") === 14, "14 gün");
bak(ara(["2026-02-01", "2026-02-20"], "2026-02-21") === 0, "19 günlük aradan sonraki ikinci gün hafif"); bak(ara(["2026-01-01", "2026-02-01"], "2026-02-02") === 31, "31 günlük aradan sonraki ikinci gün");
bak(ara(["2026-01-01", "2026-02-01", "2026-02-02"], "2026-02-03") === 31, "üçüncü gün"); bak(ara(["2026-01-01", "2026-02-01", "2026-02-02", "2026-02-03"], "2026-02-04") === 0, "dördüncü gün");
bak(ara(["2026-03-20"], "2026-04-02") === 0, "yaz saati geçişinde 13 gün"); bak(ara(["2026-03-20"], "2026-01-01") === 0, "geri alınmış saat");
basla([5, 8], 30, "2026-02-01"); X.gun("2026-03-01"); X.ex("squat").r = 15; const once = JSON.stringify(X.ex("squat"));
bak(X.rahat(31) && !X.hafif(31) && X.kalem("squat", 31, 3).m < 15 && X.kalem("squat", 32, 3).m === 15, "dönüş günü hafiflemedi");
bak(X.ilerlet("squat", [10], 10, 1, 31) === "" && X.ex("squat").r === JSON.parse(once).r, "dönüş günü hedefi değiştirdi");
const S = X.S(); S.log.at(-1).d = "2026-02-28"; const dolu = X.plan(31, "ust", 0); S.log.at(-1).d = "2026-02-01"; const az = X.plan(31, "ust", 0), top = l => l.reduce((t, x) => t + x.s * x.m, 0);
bak(az.length && top(az) < top(dolu), "dönüş gününün planı daha az değil");
console.log(`${say} ilerleme denetimi, ${hata} sorun`); process.exit(hata ? 1 : 0);
