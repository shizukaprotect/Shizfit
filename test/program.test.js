"use strict";
/* Bölgesel program: haftaya dağıtım, birleşik günler ve kalıplar. Çalıştır: node test/program.test.js */
const fs = require("fs"), path = require("path"), vm = require("vm");
const oku = f => fs.readFileSync(path.join(__dirname, "..", "web", f), "utf8").replace(/^"use strict";/m, "");
const o = { console, Math }; o.globalThis = o;
vm.runInNewContext(["engine.js", "hareketler.js", "dambel.js"].map(oku).join("\n") + ";globalThis.X = { BOL, TEMA, PAT, H, bolgeler, temaKur, bolgeHafta, ustUste };", o);
const { BOL, TEMA, PAT, H, bolgeler, temaKur, bolgeHafta, ustUste } = o.X; let hata = 0, say = 0;
const bak = (ok, ad) => { say++; if (!ok) { hata++; console.log("SORUN", ad); } };
for (const t in TEMA) for (const p of [...TEMA[t].s, ...(TEMA[t].ek || [])]) bak(PAT[p], `${t}: ${p} kalıbı yok`);
for (const p in PAT) for (const id of PAT[p]) bak(H[id], `${p}: ${id} hareketi yok`);
for (let m = 1; m < 64; m++) for (const gun of [3, 4, 5, 6]) {
  const R = BOL.filter((_, i) => m >> i & 1), h = bolgeHafta(R, gun), ad = R.join("+") + " " + gun + " gün", G = Array.from(h, bolgeler);
  bak(h.length === 7 && h.every(t => TEMA[t]), ad + ": geçersiz gün"); bak(h[6] === "top", ad + ": son gün dinlenme değil");
  bak(R.every(b => G.some(g => g.includes(b))), ad + ": seçilen bölge eksik"); bak(G.flat().every(b => R.includes(b)), ad + ": seçilmeyen bölge var");
  bak(G.every((g, i) => !g.some(b => G[(i + 1) % 7].includes(b))), ad + ": aynı bölge üst üste"); bak(!ustUste(Array.from(h, tema => ({ on: 1, tema }))), ad + ": uyarı veriyor");
}
bak(temaKur("kol_karin") && TEMA.kol_karin.cok, "kol_karin kurulmadı"); for (const k of ["karin_kol", "kol_kol", "constructor", "__proto__", "bacak_gogus_sirt_omuz", "", null, "x"]) bak(!temaKur(k), `${k} kabul edildi`);
bak(ustUste([{ on: 1, tema: "kol" }, { on: 1, tema: "kol_karin" }, { on: 0, tema: "kol" }]) === "kol", "üst üste gün bulunmadı");
console.log(`${say} program denetimi, ${hata} sorun`); process.exit(hata ? 1 : 0);
