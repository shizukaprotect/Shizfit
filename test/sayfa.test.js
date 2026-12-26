"use strict";
/* Üretilen sayfadaki bütün betikler sözdizimi olarak geçerli mi ve iki dil de tam mı?
   Çalıştır: node test/sayfa.test.js */
const fs = require("fs"), path = require("path"), vm = require("vm"), KOK = path.join(__dirname, "..");
const s = fs.readFileSync(path.join(KOK, "app/src/main/assets/index.html"), "utf8"), B = [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x => x[1]);
let hata = 0; const kotu = m => { hata++; console.log("SORUN", m); };
B.forEach((b, i) => { try { new vm.Script(b); } catch (e) { kotu(`betik ${i}: ${e.message}`); } });
const oku = f => fs.readFileSync(path.join(KOK, "web", f), "utf8").replace(/^"use strict";/, "");
const H = d => JSON.parse(vm.runInNewContext(["dil.js", "engine.js", "hareketler.js", "dambel.js", "yanlis.js", "en.js"].map(oku).join("\n") + ";JSON.stringify([H, YAKIN, Object.keys(EN)])", { Math, Object, JSON, console, navigator: { language: d }, document: { documentElement: {} } }));
const [T, Y, E] = H("tr"), [G] = H("en");
for (const id in T) {
  for (const k of ["ad", "iyi", "hata", "ses"]) if (!G[id][k]) kotu(`${id}.${k} İngilizcede boş`);
  for (const k of ["kas", "adim_", "puf"]) if (G[id][k].length !== T[id][k].length || G[id][k].some(x => !x)) kotu(`${id}.${k} sayısı farklı`);
  if (!!T[id].dikkat !== !!G[id].dikkat) kotu(`${id}.dikkat bir dilde eksik`);
  if (/[ığşöçİĞŞÖÇüÜ]/.test(JSON.stringify([G[id].ad, G[id].iyi, G[id].adim_, G[id].puf, G[id].hata, G[id].dikkat, G[id].ses, G[id].kas]))) kotu(`${id} İngilizcesinde Türkçe harf`);
  if (!Y[id] || Y[id].length !== T[id].puf.length) kotu(`${id} yakın plan eşlemesi eksik`);
}
E.filter(k => !T[k]).forEach(k => kotu(`${k} fazladan`));
console.log(`${B.length} betik, ${Object.keys(T).length} hareket iki dilde denetlendi, ${hata} sorun`); process.exit(hata ? 1 : 0);
