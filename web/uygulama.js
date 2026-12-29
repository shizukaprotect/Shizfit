"use strict";
{
const $ = (s, k = document) => k.querySelector(s), $$ = (s, k = document) => [...k.querySelectorAll(s)];
/* ---------- Android köprüsü ---------- */
const APK = /ShizfitApp/.test(navigator.userAgent);
const N = (c, v = "") => { if (!APK) return ""; try { return prompt("shizfit:" + c + "|" + v, "") || ""; } catch (e) { return ""; } };

/* ---------- Kayıt ---------- */
const GUN = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
const DUZEN = {
  3: ["tum", "top", "tum", "top", "tum", "top", "top"], 4: ["ust", "alt", "top", "ust", "alt", "top", "top"],
  5: ["itis", "cekis", "bacak", "top", "ust", "alt", "top"], 6: ["itis", "cekis", "bacak", "ust", "alt", "kond", "top"]
};
const YAG = { 3: ["tum", "top", "kond", "top", "tum", "top", "top"], 4: ["ust", "alt", "top", "tum", "kond", "top", "top"], 5: ["itis", "cekis", "bacak", "top", "tum", "kond", "top"], 6: DUZEN[6] };
const bas = () => ({ v: 2, log: [], hafta: DUZEN[5].map(t => ({ on: 1, t: "19:00", tema: t })), ov: {}, tOz: {}, ex: {}, testler: [], ses: 1, dinK: 1, hazir: 0,
  p: { hedef: "kas", prog: "genel", bol: [], dam: [{ kg: 5, ad: 1 }], test: { P: 10, S: 20, K: 30, O: 10, R: 12, kg: 5 }, bel: 0, gun: 5, sure: 45 } });
N("dil", DIL);
let S = bas();
try {
  const r = (APK && N("load")) || localStorage.getItem("fistik100");
  if (r) { const e = JSON.parse(r); if (e.v === 2) S = Object.assign(bas(), e); else if (e.hafta) e.hafta.forEach((h, i) => S.hafta[i].t = h.t); }
} catch (e) {}
/* birleşik bölge günleri kayıttan okununca yeniden kurulur; tanınmayan gün dinlenmeye döner */
function temalar(v) {
  v.hafta.forEach(h => { if (!temaKur(h.tema)) h.tema = "top"; if (h.l && !Array.isArray(h.l)) delete h.l; if (h.l) { h.l = h.l.filter(x => x && Object.prototype.hasOwnProperty.call(H, x.id)).map(x => ({ id: x.id, s: Math.min(8, Math.max(1, Math.round(+x.s) || 3)) })); if (!h.l.length) delete h.l; } });
  v.log.forEach(x => temaKur(x.t)); for (const k in v.ov) temaKur(v.ov[k].tema); for (const k in v.tOz) temaKur(k); if (v.yarim) temaKur(v.yarim.tema);
  v.p.bol = Array.isArray(v.p.bol) ? BOL.filter(b => v.p.bol.includes(b)) : []; if (!["genel", "bolge", "kendi"].includes(v.p.prog) || (v.p.prog === "bolge" && !v.p.bol.length)) v.p.prog = "genel";
}
temalar(S);
const sakla = () => { const j = JSON.stringify(S); try { localStorage.setItem("fistik100", j); } catch (e) {} N("save", j); };
const kaydet = () => { sakla(); kur(); };
/* ---------- Yedek ---------- */
const yedekMetni = () => { const { yarim, ...veri } = S; return JSON.stringify({ shizfit: 1, tarih: bugun(), veri }); };
/* yedek dosyası dışarıdan gelir: yalnızca sayı, mantıksal değer ve kısa düz yazı kabul edilir, bilinmeyen hareket atılır */
function yedekOku(m) {
  const duz = (o, d = 0) => {
    if (d > 8) throw 0; if (o === null || typeof o === "boolean") return o;
    if (typeof o === "number") { if (!isFinite(o)) throw 0; return o; }
    if (typeof o === "string") { if (!/^[\w:.-]{0,24}$/.test(o)) throw 0; return o; }
    if (Array.isArray(o)) { if (o.length > 500) throw 0; return o.map(x => duz(x, d + 1)); }
    const r = {}; for (const k of Object.keys(o)) { if (!/^\w{1,24}$/.test(k) || k === "__proto__") throw 0; r[k] = duz(o[k], d + 1); } return r;
  };
  try {
    if (m.length > 2e6) return null; const e = JSON.parse(m), v = duz(e.shizfit === 1 && e.veri), t = temaKur, h = x => x && x.id in H;
    if (v.v !== 2 || !Array.isArray(v.log) || v.log.length > 100 || !Array.isArray(v.hafta) || v.hafta.length !== 7 || !v.hafta.every(x => t(x.tema) && /^\d\d:\d\d$/.test(x.t)) || !v.p || !Array.isArray(v.p.dam) || !v.p.test) return null;
    if (!v.log.every(x => t(x.t) && /^\d{4}-\d\d-\d\d$/.test(x.d))) return null;
    for (const x of v.log) x.l = (x.l || []).filter(h); for (const k in v.ex || {}) if (!(k in H)) delete v.ex[k];
    for (const k in v.ov || {}) { if (!t(v.ov[k].tema)) delete v.ov[k]; else v.ov[k].l = v.ov[k].l.filter(h); } for (const k in v.tOz || {}) { if (!t(k)) delete v.tOz[k]; else v.tOz[k] = v.tOz[k].filter(h); }
    const y = Object.assign(bas(), v); temalar(y); return y;
  } catch (x) { return null; }
}
window.onYedek = m => {
  const v = yedekOku(m); if (!v) return bilgi("Bu dosya geçerli bir Shizfit yedeği değil.");
  soru("Yedek geri yüklensin mi?", `Yedekte ${v.log.length} tamamlanan gün var. Telefondaki kayıtların yerine geçer.`, "Geri yükle", () => { S = v; S.hazir = 1; kaydet(); sekme = "bugun"; kapa(); bilgi("Yedek geri yüklendi."); });
};
window.onYedekOldu = ok => { if (ok) { S.yedekT = bugun(); kaydet(); if (sekme === "hafta" && !yig.length) ciz(); } bilgi(ok ? "Yedek kaydedildi." : "Yedek kaydedilemedi."); };
const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const bugun = () => iso(new Date()), hg = d => (d.getDay() + 6) % 7;
const temaN = (n, t) => TESTGUN.includes(n) ? "test" : t;
const kur = () => {
  const n = S.log.length + 1, son = S.log.length ? S.log[S.log.length - 1].d : "";
  N("sched", [S.hafta.map(h => h.on && S.hazir && n <= 100 ? (+h.t.slice(0, 2)) * 60 + +h.t.slice(3, 5) : -1).join(";"), n, S.hafta.map(h => TEMA[temaN(n, h.tema)].ad).join(";"), son, KIYAFET.indexOf(giysi())].join("|"));
};
/* yarım kalan antrenman: aynı güne aitse ve üstünden 18 saat geçmediyse geçerlidir */
const yarim = () => { const y = S.yarim; return y && y.n === S.log.length + 1 && !bugunBitti() && Date.now() - y.z < 648e5 && y.yap && y.ad ? y : null; };
const bugunBitti = () => S.log.some(l => l.d === bugun());
const sinir = (v, a, b) => Math.min(b, Math.max(a, v)), kgY = k => String(k).replace(".", ",") + " kg";

/* ---------- Program motoru ---------- */
const evre = n => EVRE.findIndex(e => n <= e.s), haftaN = n => Math.ceil(n / 7), hafif = n => haftaN(n) % 4 === 0 && n <= 84;
/* uzun aradan dönüş: 14 gün ve üstü aradan sonraki ilk antrenman, 28 gün ve üstünde ilk üç antrenman hafif geçer.
   Sıradaki gün için aranın kaç gün olduğunu verir, dönüş günü değilse 0. */
const araGun = (a, b) => Math.round((new Date(b + "T12:00") - new Date(a + "T12:00")) / 864e5);
function donus(n) {
  if (n !== S.log.length + 1) return 0; const D = [...S.log.map(l => l.d), bugun()];
  for (let i = 0; i < 3 && D.length - i > 1; i++) { const f = araGun(D[D.length - i - 2], D[D.length - i - 1]); if (f >= (i ? 28 : 14)) return f; }
  return 0;
}
const rahat = n => hafif(n) || donus(n) > 0;
const damlar = () => S.p.dam.filter(d => d.kg > 0).sort((a, b) => a.kg - b.kg);
/* hareket için hangi dambeller, tek kol mu? */
function mod(id) {
  const h = H[id], D = damlar(); if (!h.d) return { var: 1, kgs: [] };
  const c = D.filter(d => d.ad >= 2).map(d => d.kg), t = D.map(d => d.kg);
  if (h.d !== "cift") return { var: t.length > 0, kgs: t };
  if (c.length) return { var: 1, kgs: c, cift: 1 };
  if (h.tekTasi) return { var: 1, kgs: t, tasi: t.length > 0 };
  return { var: t.length > 0 && !h.ciftSart, kgs: t, kol: 1 };
}
const yon = id => !!(H[id].yonlu || mod(id).kol);
function uygun(id, n) {
  const h = H[id], T = S.p.test, sv = (T.P >= 20 && T.S >= 30 ? 2 : T.P < 8 || T.S < 15 ? 0 : 1) + [0, 1, 1, 2][evre(n)];
  return mod(id).var && !yasakli(id, n) && !(h.bel && S.p.bel >= h.bel) && h.sv <= sv && !(h.ref[0] === "P" && id !== "dizsinav" && T.P < 6);
}
/* ---------- Ağrıtan hareketler ----------
   S.yasak: kalıcı çıkarılanlar { hareket: bölge }, S.yasakG: yalnızca bir gün için { n, L } */
const yasakli = (id, n) => !!((S.yasak && S.yasak[id]) || (S.yasakG && S.yasakG.n === n && S.yasakG.L[id]));
const BOLGE = [["omuz", "Omuz"], ["bilek", "Dirsek, bilek"], ["bel", "Bel"], ["diz", "Diz"], ["baska", "Başka"]];
/* bölgeyi zorlayan hareketler: o bölge ağrıdığında yerine bunlar gelmez */
const ZORLAR = {
  omuz: "sinav dizsinav elmas pike fly omuzpres onekaldir yanacis tersacis pullover renegade yanplank plank dagci omuzdokun thruster burpee yerpres tricepsust swing jack kobra superman kuskopek duvarmelek genissinav sikipres arnold ykaldiris ustriceps onsquat tersplank ayi plankjack boks tirtil asagikopek yanbacak",
  bilek: "sinav dizsinav elmas pike tricepsust kickback curl hammer renegade dagci omuzdokun burpee kobra kedi kuskopek yerpres omuzpres thruster genissinav sikipres arnold ustriceps onsquat tersplank ayi plankjack boks tirtil asagikopek esektepme yangin",
  bel: "ciftrow tersacis kickback rdl tekrdl swing burpee rustwist bacakkaldir bisiklet tersmekik superman renegade ziplama hollow thruster goblet kobra gunaydin onsquat vup oturkalk makas tekne tirtil plankjack oneuzan patenci tersplank ustriceps yanlunge",
  diz: "squat goblet sumo lunge split thruster burpee ziplama jack yuksekdiz cocuk kalcafleks tekrdl swing onsquat yanlunge capraz duvaroturus patenci onbacak kelebek esektepme yangin ayi"
};
const zorlar = (id, b) => !!ZORLAR[b] && ZORLAR[b].split(" ").includes(id);
const YUMUSAK = ["pelvik", "topuk", "kopru", "kedi", "donus", "dizgogus", "arkabacak"];
/* x yerine aynı işi gören, listede olmayan, ağrıyan bölgeyi zorlamayan hareket; yoksa null */
function yerine(x, var_, n, b) {
  if (x.test) return null;
  const id = x.id, esn = x.isin || x.mob, P = Object.values(PAT).filter(p => p.includes(id)).flat(), G = Object.keys(H).filter(k => H[k].grup === H[id].grup && !["Esneme", "Bel rahatlatma"].includes(H[k].grup));
  const y = (esn ? YUMUSAK : [...P, ...G, "kopru", "olubocek", "topuk", "march", "tekkolrow", "hammer", "plank"]).find(k => k !== id && !var_.has(k) && !yasakli(k, n) && !zorlar(k, b) && (esn ? mod(k).var : uygun(k, n)) && (!x.sn || !H[k].yonlu || esn));
  if (!y) return null; const sr = H[y].tur === "sure";
  if (x.mob) return { ...x, id: y, m: sr ? 30 : 10 }; if (x.isin) return { ...x, id: y, sn: 0, m: sr ? 30 : 8 }; if (x.sn) return { ...x, id: y, kg: ex(y).kg };
  return { ...kalem(y, n, x.s), ...(x.art && !sr ? { art: 1 } : {}) };
}
function ayikla(l, n) {
  if (!l.some(x => yasakli(x.id, n))) return l; const v = new Set(l.map(x => x.id)), G = (S.yasakG && S.yasakG.n === n && S.yasakG.L) || {};
  return l.map(x => { if (!yasakli(x.id, n)) return x; const y = yerine(x, v, n, G[x.id] || (S.yasak || {})[x.id]); if (y) v.add(y.id); return y; }).filter(Boolean);
}
/* ilk hedef: testlerden hesaplanır, sonra ilerlet() günceller */
function ex(id) {
  if (S.ex[id]) { const k = mod(id).kgs; if (k.length && !k.includes(S.ex[id].kg)) S.ex[id].kg = k[k.length - 1]; if (!k.length) S.ex[id].kg = 0; return S.ex[id]; }
  const h = H[id], [ref, kat] = h.ref, T = S.p.test, [lo, hi] = h.ar, K = mod(id).kgs; let kg = K.length ? K[K.length - 1] : 0, r;
  if (ref === "O" || ref === "R") {
    const e1 = T.kg * (1 + T[ref] / 30) * kat, f = k => 30 * (e1 / k - 1) * .8;
    kg = [...K].reverse().find(k => f(k) >= lo) || K[0]; r = f(kg);
  } else r = T[ref] * kat + (id === "dizsinav" ? 4 : 0);
  r = sinir(Math.round(r), Math.min(lo, 5), hi); if (h.tpd === 2) r = Math.round(r / 2) * 2; if (h.tur === "sure") r = Math.max(10, Math.round(r / 5) * 5);
  return S.ex[id] = { kg, r, tp: 0, h: [] };
}
function kalem(id, n, s) { const e = ex(id), h = H[id]; let m = e.r; if (rahat(n)) { m = Math.max(4, Math.round(m * .7)); if (h.tpd === 2) m = Math.round(m / 2) * 2; if (h.tur === "sure") m = Math.max(10, Math.round(m / 5) * 5); } return { id, s, m, kg: e.kg }; }
/* kalıptan hareket seç: güçlüsü varsa basitini kullanma */
const BASIT = new Set(["squat", "kopru", "dizsinav", "superman"]);
function aday(p, n, gor) {
  // bu kalıptan ağrı yüzünden çıkarılan varsa, aynı bölgeyi zorlayanlar da seçilmez
  const G = (S.yasakG && S.yasakG.n === n && S.yasakG.L) || {}, B = PAT[p].map(id => (S.yasak || {})[id] || G[id]).filter(Boolean);
  const c = PAT[p].filter(id => uygun(id, n) && !gor.has(id) && !B.some(b => zorlar(id, b))), z = c.filter(id => !BASIT.has(id)); return z.length ? z : c;
}
function setN(n) { let s = [3, 3, 4, 4][evre(n)] + (S.p.hedef === "guc" && evre(n) ? 1 : 0) - (S.p.sure <= 20 ? 1 : 0) - (rahat(n) ? 1 : 0); return Math.max(2, s); }
const plan = (n, tema, g) => ayikla(planHam(n, tema, g), n);
function planHam(n, tema, g = 0, ozel = 1) {
  const o = ozel && S.ov[n]; if (o && o.tema === tema) return o.l.map(x => ({ ...x }));
  if (tema === "test") { const T = S.p.test, l = [T.P < 6 ? "dizsinav" : "sinav"]; if (damlar().length) l.push("tekkolrow", "omuzpres"); l.push("squat", "plank"); return l.map(id => ({ id, s: 1, m: 0, kg: H[id].d ? T.kg : 0, test: 1 })); }
  if (tema === "top") { const L = ["kedi", "kalcafleks", "arkabacak", "donus", "kuskopek", "onbacak", "dizgogus", "kelebek", "kobra", "duvarmelek", "asagikopek", "oneuzan", "pelvik"].filter(id => !(H[id].bel && S.p.bel >= H[id].bel)), k = n * 4; return ["kedi", ...[1, 2, 3, 4].map(i => L[1 + (k + i) % (L.length - 1)]), "cocuk"].map(id => ({ id, s: 1, m: H[id].tur === "sure" ? 30 : 10, kg: 0, mob: 1 })); }
  const ev = evre(n), gor = new Set(), l = [], hf = S.hafta[g], oz = ozel && ((hf && hf.tema === tema && hf.l) || S.tOz[tema]);
  /* ilk iki ana hareket evre boyunca aynı kalır, yardımcılar iki haftada bir değişir */
  const blok = Math.floor((n - 1) / 14);
  if (tema === "kond") {
    TEMA.kond.s.forEach((p, i) => { const c = aday(p, n, gor); if (!c.length || l.length >= (S.p.sure <= 20 ? 4 : 5)) return; const id = c[(ev + i + blok) % c.length]; gor.add(id); l.push({ id, s: [3, 3, 4, 5][ev] - (rahat(n) || S.p.sure <= 20 ? 1 : 0), m: [30, 35, 40, 45][ev], kg: ex(id).kg, sn: 1 }); });
    return l;
  }
  if (oz) oz.forEach(x => { if (H[x.id] && mod(x.id).var) l.push(kalem(x.id, n, Math.max(1, x.s - (rahat(n) ? 1 : 0)))); });
  else {
    const kac = S.hafta.slice(0, g).filter(h => h.on && h.tema === tema).length;
    const koy1 = (p, i) => { const c = aday(p, n, gor); if (!c.length) return; const id = c[(i < 2 ? ev + kac : blok + kac) % c.length]; gor.add(id); l.push(kalem(id, n, i < 3 ? setN(n) : Math.min(3, setN(n)))); };
    TEMA[tema].s.forEach(koy1); const bl = bolgeler(tema).length; // bölge gününe başka bölge karışmaz: az hareket varsa yakın kalıplarla dörde tamamlanır
    for (const p of bl ? TEMA[tema].ek || [] : ["yit2", "squat", "kA", "kC", "bel", "tekb"]) if (l.length < (bl ? 4 : 5)) koy1(p, l.length);
    // süreye sığdır
    for (let i = l.length - 1; i >= 0 && dk(l, n) > S.p.sure * 1.08; i--) l[i].s = Math.max(2, l[i].s - 1);
    while (l.length > 3 && dk(l, n) > S.p.sure * 1.08) l.pop();
  }
  if (ev && !rahat(n)) l.slice(0, ev === 3 ? 3 : 1).forEach(x => { if (H[x.id].tur !== "sure") x.art = 1; });
  return l;
}
/* ---------- Rekorlar: ayrıca saklanmaz, kayıtlardan çıkarılır ---------- */
function rekorlar() {
  const R = {};
  S.log.forEach((L, i) => L.l.forEach(x => x.r.forEach((r, j) => { const kg = x.k ? x.k[j] : x.kg, e = R[x.id]; if (r > 0 && (!e || kg > e.kg || (kg === e.kg && r > e.r))) R[x.id] = { id: x.id, kg, r, n: i + 1 }; })));
  return R;
}
/* ilk yapılış rekor sayılmaz; daha ağır kiloda en az 5 tekrar ister */
const rekorMu = (e, kg, r) => !!e && (kg > e.kg ? r >= 5 : kg === e.kg && r > e.r);
const rekY = x => (x.kg ? kgY(x.kg) + " × " : "") + x.r + (H[x.id].tur === "sure" ? " sn" : x.kg ? "" : " tekrar");
const guc = l => l.length > 0 && !l[0].mob && !l[0].test;
function isinma(n) { return ayikla([{ id: S.p.bel ? (n % 2 ? "yuksekdiz" : "boks") : n % 2 ? "jack" : "boks", s: 1, m: 40, isin: 1, sn: 1 }, { id: "kedi", s: 1, m: 8, isin: 1 }, n % 3 || S.p.bel ? { id: "squat", s: 1, m: 10, isin: 1 } : { id: "tirtil", s: 1, m: 5, isin: 1 }].map((x, i) => S.p.bel === 2 && !i ? { id: "pelvik", s: 1, m: 10, isin: 1 } : x), n); }
/* listeyi adımlara çevir */
function uret(A) {
  const ek = (x, s, ters) => { const h = H[x.id], d = x.isin || x.mob ? 6 : x.sn ? 20 : Math.round(h.din * S.dinK * (S.p.hedef === "guc" ? 1.25 : S.p.hedef === "yag" ? .75 : 1) / 5) * 5; A.push({ ...x, si: s, top: x.s, ters, din: d, yon: !x.test && !x.isin && yon(x.id), ana: !x.isin && !x.mob && !x.sn, son: x.art && s === x.s - 1 }); };
  const set = (x, s) => { if (!x.test && yon(x.id)) { if (x.sn) ek(x, s, s % 2 === 1); else { ek(x, s, false); A[A.length - 1].din = x.mob ? 6 : 15; ek(x, s, true); } } else ek(x, s, false); };
  return { ek, set };
}
function adimlar(l, n, opt = {}) {
  const A = [], { ek, set } = uret(A);
  if (guc(l)) isinma(n).slice(0, opt.kisa ? 2 : 3).forEach(x => ek(x, 0, false));
  // art arda set: bu düzeye gelen hareket, sıradaki hareketle dinlenmeden dönüşümlü yapılır
  const es = i => l[i] && !l[i].sn && !l[i].mob && !l[i].test && tpA({ ...l[i], ana: 1 }) === 5 && l[i + 1] && H[l[i + 1].id].tur !== "sure";
  if (l.length && l[0].sn) for (let s = 0; s < l[0].s; s++) l.forEach(x => s < x.s && set(x, s)); else for (let i = 0; i < l.length; i++) {
    if (!es(i)) { for (let s = 0; s < l[i].s; s++) set(l[i], s); continue; }
    const x = l[i], y = l[++i]; for (let s = 0; s < Math.max(x.s, y.s); s++) { if (s < x.s) { set(x, s); if (s < y.s) Object.assign(A[A.length - 1], { din: 10, ard: 1 }); } if (s < y.s) set(y, s); }
  }
  if (guc(l) && !opt.kisa) ayikla([{ id: "cocuk", s: 1, m: 30, isin: 1 }], n).forEach(x => ek(x, 0, false));
  if (opt.din) A.forEach(a => { if (a.din > 20 && !a.ard) a.din = Math.max(20, Math.round(a.din * opt.din / 5) * 5); });
  return A;
}
const tpA = x => x.ana && !x.test && H[x.id].tur !== "sure" ? (S.ex[x.id] || {}).tp || 0 : 0;
const hiz = x => x.ana && !x.test && H[x.id].tur !== "sure" ? [1, .85, .7, .85, .85, .85][tpA(x)] : 1;
const adimSn = a => (H[a.id].tur === "sure" || a.sn ? a.m || 45 : (a.m || 15) * tekrarS(a.id, tpA(a)) / hiz(a)) + a.din + 4;
const dk = (l, n, opt) => Math.max(1, Math.round(adimlar(l, n, opt).reduce((t, a) => t + adimSn(a), 0) / 60));
/* listeyi verilen dakikaya uydur. Kısaltırken önce son hareketlerin setleri, sonra dinlenme, sonra son hareketler azalır;
   ana hareketler ve ısınma kalır. Uzatırken set eklenir. */
function sigdir(l0, n, T) {
  let l = l0.map(x => ({ ...x })); const opt = {}, uz = () => dk(l, n, opt) > T, kis = mn => { for (let t = 0; t < 6 && uz(); t++) for (let i = l.length - 1; i >= 0 && uz(); i--) if (l[i].s > mn) l[i].s--; };
  const at = mn => { while (l.length > mn && uz()) l.pop(); };
  if (!l.length || l[0].test) return { l, opt, dk: l.length ? dk(l, n) : 0 };
  if (l[0].mob) {
    at(3); if (uz()) l.forEach(x => x.m = H[x.id].tur === "sure" ? 20 : 6); at(2);
    for (let i = 0; i < 40 && !uz(); i++) { const y = l.map(x => ({ ...x, m: x.m + (H[x.id].tur === "sure" ? 10 : 2) })), e = l; if (y.some(x => x.m > (H[x.id].tur === "sure" ? 90 : 20))) break; l = y; if (uz()) { l = e; break; } }
  } else if (l[0].sn) {
    const tur = s => l.forEach(x => x.s = s); let s = l[0].s; while (s > 2 && uz()) tur(--s); at(3); if (uz()) opt.kisa = 1; if (uz()) tur(1); at(2);
    while (l[0].s < 8) { tur(l[0].s + 1); if (uz()) { tur(l[0].s - 1); break; } }
  } else {
    kis(2); if (uz()) opt.din = .75; at(3); if (uz()) opt.kisa = 1; at(2); kis(1); at(1);
    for (let t = 0; t < 4; t++) for (const x of l) if (x.s < 5) { x.s++; if (uz()) x.s--; }
  }
  return { l, opt, dk: dk(l, n, opt) };
}
/* set sonuçlarına göre sıradaki hedef */
function ilerlet(id, reps, hedef, zor, n) {
  const e = ex(id), h = H[id], [lo, hi] = h.ar, mn = Math.min(...reps), sure = h.tur === "sure", ad = sure ? 5 : h.tpd === 2 ? 2 : 1, es = { ...e }; e.h.push([n, e.kg, mn, ...(rahat(n) ? [1] : [])]); if (e.h.length > 40) e.h.splice(1, 1);
  if (rahat(n)) return "";
  // ağırlık fazla geldi: hafif günler sayılmadan iki antrenman üst üste alt sınırın çok altında kalınca bir önceki dambele inilir
  const alt = mod(id).kgs.filter(k => k < e.kg).pop(), son = e.h.filter(x => !x[3]).slice(-2);
  if (alt && son.length === 2 && son.every(x => x[1] === e.kg && x[2] < lo * .8)) {
    e.kg = alt; e.tp = 0; e.r = Math.round((lo + hi) / 2); if (h.tpd === 2) e.r = Math.round(e.r / 2) * 2;
    return `${kgY(es.kg)} ağır geldi, ${kgY(alt)}, ${e.r}${sure ? " sn" : " tekrar"}`;
  }
  if (mn >= hedef) { if (zor < 2) e.r = Math.max(e.r, hedef) + ad * (zor === 0 ? 2 : 1); }
  else if (mn < hedef * .8) e.r = Math.max(sure ? 10 : 4, Math.round((mn + hedef) / 2));
  if (h.tpd === 2) e.r = Math.round(e.r / 2) * 2;
  const b = sure ? " sn" : " tekrar";
  if (e.r > hi) {
    const k = mod(id).kgs.find(k => k > e.kg);
    if (k) { e.kg = k; e.r = lo; e.tp = 0; return `${kgY(es.kg)} yerine ${kgY(k)}, ${lo}${b}`; }
    if (!sure && e.tp < tpMax(id)) { e.tp++; e.r = e.tp > 3 ? lo : Math.round((lo + hi) / 2); if (h.tpd === 2) e.r = Math.round(e.r / 2) * 2; return `${e.r}${b}, ${tempoY(id, e.tp)}`; }
    e.r = hi; return h.d ? "Bu ağırlığın tavanındasın. Daha ağır dambel zamanı." : `Tavan: ${hi}${b}`;
  }
  return e.r === es.r ? `Aynı kalıyor: ${e.r}${b}` : `${es.r} yerine ${e.r}${b}`;
}
function takvim() {
  const o = {}, d = new Date(); d.setHours(12, 0, 0, 0); if (bugunBitti()) d.setDate(d.getDate() + 1);
  let n = S.log.length + 1; const var_ = S.hafta.some(h => h.on);
  for (let i = 0; i < 1500 && n <= 100; i++) { const g = hg(d); if (S.hafta[g].on || !var_) { o[n] = { d: new Date(d), g, tema: temaN(n, S.hafta[g].tema) }; n++; } d.setDate(d.getDate() + 1); }
  return o;
}
const seri = () => { let k = 0, d = new Date(); d.setHours(12); const v = new Set(S.log.map(l => l.d)); if (!v.has(iso(d))) d.setDate(d.getDate() - 1);
  for (let i = 0; i < 400; i++) { if (v.has(iso(d))) k++; else if (S.hafta[hg(d)].on) break; d.setDate(d.getDate() - 1); } return k; };
const miktar = x => x.test ? "En fazla" : `${x.s} × ${x.m}${H[x.id].tur === "sure" || x.sn ? " sn" : ""}${x.art ? "+" : ""}`;
const altY = x => [x.kg ? kgY(x.kg) + (mod(x.id).cift ? " × 2" : "") : "", yon(x.id) && !x.test ? "her taraf" : "", x.kg || !H[x.id].d ? "" : "", !x.test && !x.sn && !x.mob && S.ex[x.id] && S.ex[x.id].tp ? tempoY(x.id, S.ex[x.id].tp) : ""].filter(Boolean).join(" · ") || H[x.id].kas[0];

/* ---------- Simgeler ---------- */
const I = (p, w = 24) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ik = {
  ev: I('<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>'), prog: I('<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>'),
  har: I('<path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10"/>'), saat: I('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M5 3 2.5 5.500M19 3l2.500 2.500"/>'),
  x: I('<path d="M6 6l12 12M18 6 6 18"/>'), oyn: I('<path d="M8 5v14l11-7z" fill="currentColor"/>'), dur: I('<path d="M8 5v14M16 5v14" stroke-width="4"/>'),
  ileri: I('<path d="M6 5v14l9-7zM18 5v14"/>'), geri: I('<path d="M18 5v14l-9-7zM6 5v14"/>'), ses: I('<path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>'), sus: I('<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>'),
  yukari: I('<path d="M12 19V5M6 11l6-6 6 6"/>'), tik: I('<path d="m5 13 4 4L19 7"/>'),
  sil: I('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>'), art: I('<path d="M12 5v14M5 12h14"/>'), degis: I('<path d="M4 8h13l-3-3M20 16H7l3 3"/>'), graf: I('<path d="M5 20V11M12 20V4M19 20v-6"/>')
};

$("#nav").setAttribute("aria-label", "Bölümler");
/* ---------- Sahne yönetimi ---------- */
const cv = document.createElement("canvas"); cv.setAttribute("role", "img");
let sahne = null, glNeden = "";
const glAc = () => { try { sahne = new Sahne(cv); glNeden = ""; } catch (e) { sahne = null; glNeden = String(e.message || e).slice(0, 80); } };
glAc();
/* telefon belleği azalınca 3D bağlantısını koparabilir: geri gelene kadar resimli Shizu görünür */
cv.addEventListener("webglcontextlost", e => { e.preventDefault(); sahne = null; resimli(); });
cv.addEventListener("webglcontextrestored", () => { glAc(); resimli(); });
function resimli() {
  if (!slot || (gos && gos.kay)) return; $$(".resimli", slot).forEach(x => x.remove()); const b = $("#bakis"); if (b) b.hidden = !sahne; if (sahne) return;
  const r = gos && gos.id && kucuk[gos.id];
  slot.insertAdjacentHTML("beforeend", `<div class="resimli"${glNeden ? ` title="${glNeden.replace(/["<>&]/g, "")}"` : ""}><img src="${r || SHIZU[0]}" alt="Shizu"><span>3D açılamadı, resimli gösterim</span></div>`);
}
/* kıyafet: 7, 30 ve 100. günde yenisi açılır; program baştan başlasa da açık kalır */
let dene = -1;
const enGun = () => Math.max(S.log.length, S.gunRek || 0), acikG = i => enGun() >= KIYAFET[i].g;
const giysi = () => KIYAFET[dene >= 0 ? dene : acikG(S.giy || 0) ? S.giy || 0 : 0];
let slot = null, gos = null, saatT = 0;
/* duran Shizu: maskotun kendi resmi. Yana kaydırınca dört yönü döner; diğer kıyafetlerde kırmızı, mor ve siyah kumaşın rengi değişir */
const duran = document.createElement("canvas"), duranR = {}; duran.className = "duran"; duran.setAttribute("role", "img"); duran.setAttribute("aria-label", "Maskot Shizu"); duran.style.touchAction = "pan-y";
let duranY = 0, duranNo = 0, dTut = null;
function boya(p, w, h, k) {
  const ara = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    if (!p[i + 3]) continue; const r = p[i], g = p[i + 1], b = p[i + 2], l = r * .3 + g * .5 + b * .2;
    const sap = y < 90 ? ara(r - Math.max(g, b), 26, 70) : 0, mor = y > 128 ? ara(b - g, 60, 105) : 0, bant = w > 300 && y > 380 && (x < 92 || x > w - 92), si = y >= 150 && y < 401 && !bant ? 1 - ara(l, 34, 90) : 0;
    for (let j = 0; j < 3; j++) { let c = p[i + j]; c += (k.f[j] * 255 * (.8 + 4.5 * l / 255) - c) * si; c += (k.v[j] * 255 * (.3 + .85 * b / 255) - c) * mor; c += (k.s[j] * 255 * (.25 + 1.1 * r / 255) - c) * sap; p[i + j] = c; }
  }
}
function duranCiz() {
  const k = giysi(), y = duranY, ad = k.g + "-" + y, no = ++duranNo, koyR = c => { if (no !== duranNo) return; duran.width = c.width; duran.height = c.height; duran.getContext("2d").drawImage(c, 0, 0); };
  if (duranR[ad]) return koyR(duranR[ad]);
  const im = new Image(); im.onload = () => {
    const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }); c.width = im.width; c.height = im.height; x.drawImage(im, 0, 0);
    if (k.d) { const d = x.getImageData(0, 0, c.width, c.height); boya(d.data, c.width, c.height, k); x.putImageData(d, 0, 0); } duranR[ad] = c; koyR(c);
  }; im.src = SHIZU[y];
}
duran.addEventListener("pointerdown", e => { dTut = e.clientX; duran.setPointerCapture(e.pointerId); });
duran.addEventListener("pointermove", e => { if (dTut === null || Math.abs(e.clientX - dTut) < 46) return; duranY = (duranY + (e.clientX < dTut ? 1 : 3)) % 4; dTut = e.clientX; duranCiz(); });
for (const t of ["pointerup", "pointercancel"]) duran.addEventListener(t, () => dTut = null);
const BOSCAM = { yaw: 64, pitch: 4, t: [0, 1.06, 0], h: 1.62, w: 1.3 };
const KUTCAM = { yaw: 66, pitch: 6, t: [0, .95, 0], h: 2.6, w: 1.6 };
function koy(el, g) {
  slot = el; gos = g; if (!el) return; if (g.kay) { cv.remove(); el.append(duran); duranCiz(); return; }
  el.append(cv); cv.style.touchAction = g.kay ? "pan-y" : "none"; cv.setAttribute("aria-label", g.id ? "Shizu " + H[g.id].ad + " hareketini gösteriyor" : "Maskot Shizu"); if (sahne) { sahne.uy = sahne.up = 0; } boyut(); resimli();
}
/* 3D kalitesi. S.g3: 0 otomatik, 1 yüksek, 2 hafif. Otomatikte önce çözünürlük düşer, yetmezse hafif kipe geçilir */
let yavas = 0;
const hafif3 = () => S.g3 === 2 || (!S.g3 && yavas > 1);
function boyut() { if (!slot) return; const r = slot.getBoundingClientRect(), d = hafif3() ? Math.min(1, devicePixelRatio || 1) : yavas && !S.g3 ? 1 : Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d); if (w && h && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; } }
new ResizeObserver(boyut).observe($("#app"));
let tut = null;
cv.addEventListener("pointerdown", e => { tut = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
cv.addEventListener("pointermove", e => { if (!tut || !sahne) return; sahne.uy -= (e.clientX - tut[0]) * .5; if (!gos.kay) sahne.up += (e.clientY - tut[1]) * .3; tut = [e.clientX, e.clientY]; });
for (const t of ["pointerup", "pointercancel"]) cv.addEventListener(t, () => tut = null);
let dtBirik = 0, once = 0, hizO = .016, olcum = 0, atla = 0;
function dongu(z) {
  requestAnimationFrame(dongu);
  const ham = Math.min(1, (z - once) / 1000 || 0), dt = Math.min(.1, ham); once = z; saatT += dt;
  if (slot && !document.hidden) { hizO += (ham - hizO) * .05; if (++olcum > 40 && hizO > .045 && yavas < 2) { yavas++; olcum = 0; hizO = .016; boyut(); } } // zayıf telefonda çözünürlüğü düşür
  if (oyun) oyunAdim(ham); // gos'u günceller
  if (!sahne || !gos || gos.kay || !slot || !slot.isConnected || !cv.width) return;
  sahne.hafif = hafif3(); if (sahne.hafif && gos.id && !gos.elle) gos.t = (gos.t || 0) + dt;
  if (sahne.hafif && ham < .025 && (atla ^= 1)) { dtBirik += dt; return; } // hafif kip: saniyede yaklaşık 30 kare
  boyut();
  if (gos.id && !oyun && !gos.bak && saatT - notZ > 5) { notZ = saatT; notCiz(gos.id, ++notI); }
  if (gos.id) {
    const h = H[gos.id], yy = gos.bak && YANLIS[gos.id] ? gos.bak : 0; if (gos.t === undefined) gos.t = 0; if (!gos.elle && !sahne.hafif) gos.t += dt;
    let q = sample(h.kare, zaman(gos.id, gos.tp || 0, gos.t)); const M = mod(gos.id); if (M.kol && h.bos) q = { ...q, ...h.bos }; if (gos.ters) q = mirror(q);
    let c = oyun ? { ...h.cam, h: h.cam.h * 1.22, w: h.cam.w * 1.04, yaw: gos.ters ? 180 - h.cam.yaw : h.cam.yaw, t: [h.cam.t[0], h.cam.t[1] + h.cam.h * .07, h.cam.t[2]] } : h.cam;
    if (gos.odakS && oyun && saatT > gos.odakS) gos.odak = "";
    gos.yakin = (gos.yakin || 0) + ((gos.odak ? 1 : 0) - (gos.yakin || 0)) * Math.min(1, (dt + dtBirik) * 5); dtBirik = 0; if (gos.odak) { gos.sonOdak = gos.odak; gos.sonYan = gos.yan; }
    const yn = gos.sonYan && gos.ters ? (gos.sonYan === "R" ? "L" : "R") : gos.sonYan;
    if (yy) c = { ...bakisCam(gos.id), yaw: gos.ters ? 180 - bakisCam(gos.id).yaw : bakisCam(gos.id).yaw };
    const ciz1 = (q, e) => sahne.ciz(q, { ...e, odak: gos.sonOdak, yan: yn, yakin: yy ? 0 : gos.yakin, cam: c, giy: giysi(), tm: saatT, mus: h.mus, sapka: h.sapka, ters: gos.ters, db: h.d && M.kgs.length ? { tip: M.kol || M.tasi ? "tek" : h.d, ax: h.ax } : null });
    if (!yy) ciz1(q); else {
      let z = sample(yanlisKare(gos.id), zaman(gos.id, 0, gos.t)); if (M.kol && h.bos) z = { ...z, ...h.bos };
      if (yy === 1) ciz1(z); else { ciz1(q, { vp: [0, .5] }); ciz1(z, { vp: [.5, .5] }); }
    }
  } else {
    const k = gos.kutla ? KUTLA : BOS, son = k[k.length - 1][0];
    sahne.ciz(sample(k, saatT % son), { cam: gos.kutla ? KUTCAM : BOSCAM, giy: giysi(), tm: saatT, mus: {} });
  }
}
/* gösterimin üstündeki notlar: püf noktaları ve sık hata sırayla görünür */
const notlar = id => [...H[id].puf.map((m, i) => [`Püf noktası ${i + 1}/${H[id].puf.length}`, m]), ["Sık yapılan hata", H[id].hata, 1]];
let notI = 0, notZ = 0;
function notCiz(id, i) { const e = slot && $(".notu", slot), n = notlar(id)[i % notlar(id).length]; if (e) { e.className = "notu" + (n[2] ? " hatali" : ""); e.innerHTML = `<b>${n[0]}</b>${n[1]}`; } }
/* v: 0 doğru, 1 yanlış, 2 yan yana */
function bakCiz(v) {
  gos.bak = v; if (!slot) return; $$(".rz", slot).forEach(x => x.remove());
  slot.insertAdjacentHTML("beforeend", (v === 2 ? '<div class="rz dg">✓ Doğru</div>' : "") + (v ? `<div class="rz yl${v === 2 ? " sag2" : ""}">✕ Yanlış</div>` : ""));
  if (v) notCiz(gos.id, H[gos.id].puf.length);
}
/* küçük resimler: derlemede aynı 3D motorla üretilir (KUCUK) */
const kucuk = typeof KUCUK === "undefined" ? {} : KUCUK;
const img = id => `<img class="kucuk" alt="" src="${kucuk[id] || "data:image/gif;base64,R0lGODlhAQABAAAAACw="}">`;

/* ---------- Ses ---------- */
function de(t) {
  if (!S.ses) return;
  if (APK) return void N("say", t);
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "tr-TR"; speechSynthesis.speak(u); } catch (e) {}
}
const sus = () => { if (APK) N("hush"); else try { speechSynthesis.cancel(); } catch (e) {} };
const titre = ms => { if (APK) N("vib", ms); else try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
let bz; const bilgi = t => { const b = $("#bilgi"); b.textContent = t; b.hidden = false; clearTimeout(bz); bz = setTimeout(() => b.hidden = true, 3200); };

/* ---------- Sayfalar ---------- */
let tumRek = 0, sekme = "bugun", filtre = "Tümü";
const NAV = [["bugun", "Bugün", ik.ev], ["program", "Program", ik.prog], ["hareket", "Hareket", ik.har], ["gelisim", "Gelişim", ik.graf], ["hafta", "Ayarlar", ik.saat]];
function ciz(basa) {
  $("#nav").innerHTML = NAV.map(([k, a, i]) => `<button id="n-${k}" data-git="${k}" ${k === sekme ? 'aria-current="page"' : ""}>${i}${a}</button>`).join("");
  const un = S.log.length + 1; $("#ust").innerHTML = `<span><img src="${IKON}" alt="">${{ bugun: "Shizfit", program: "Program", hareket: "Hareketler", gelisim: "Gelişim", hafta: "Ayarlar" }[sekme]}</span><span class="hap">${un > 100 ? "100 / 100" : bugunBitti() ? "Bugün tamam" : "Gün " + un}</span>`;
  const s = $("#sayfa"), y = s.scrollTop; slot = null; s.innerHTML = SAYFA[sekme](); s.scrollTop = basa ? 0 : y;
  if (sekme === "bugun") koy($("#hero"), { kay: 1 });
}
const tarih = d => d.toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
const anah = (ac, ad, k, v = 1) => `<button class="an" role="switch" aria-checked="${!!ac}" aria-label="${ad}" data-${k}="${v}"><i></i></button>`;
const secim = (k, L, v) => `<div class="sec">${L.map(([d, a]) => `<button data-${k}="${d}" aria-pressed="${String(d) === String(v)}">${a}</button>`).join("")}</div>`;
const gr = ["Tümü", "Göğüs", "Sırt", "Omuz", "Kol", "Bacak ve kalça", "Karın", "Karın çukuru", "Bel gücü", "Bel rahatlatma", "Kondisyon", "Esneme"];
const SAYFA = {
  bugun() {
    const n = S.log.length + 1, g = hg(new Date()), h = S.hafta[g], bit = bugunBitti(), s = seri();
    if (n > 100) return `<div class="kart1"><div class="sahne hero" id="hero"></div><div class="pad"><h1>Makine oldun</h1><p style="margin:6px 0 16px">100 günün hepsi tamam. Gelişim bölümünde ilk gününle bugününü karşılaştır. Yeni programda hedeflerin kaldığı yerden devam eder.</p><button class="btn" data-sifirla="1">Yeni 100 güne başla</button></div></div>`;
    const sira = takvim()[n], b = !bit && h.on, tema = sira.tema, l = plan(n, tema, sira.g), e = EVRE[evre(n)];
    return `<div class="kart1"><div class="sahne hero" id="hero">${s ? `<div class="seri">${s} gün üst üste</div>` : ""}</div>
    <div class="pad"><h1>${bit ? "Bugün tamam" : b ? "Gün " + n : "Boş gün"}</h1><p class="alt" style="font-size:16px;margin:3px 0 14px">${b ? TEMA[tema].ad : `Sırada gün ${n}, ${GUN[sira.g]}: ${TEMA[tema].ad}`}</p>
    <div class="bar" role="img" aria-label="${S.log.length} gün tamamlandı"><i style="width:${S.log.length}%"></i></div>
    <p class="alt" style="margin:8px 0 14px">${S.log.length} / 100 gün · ${e.ad} evresi, hafta ${haftaN(n)}${hafif(n) ? " (hafif)" : ""} · ${dk(l, n)} dk</p>
    ${donus(n) && guc(l) ? `<div class="kutu" style="margin-bottom:14px"><b>Aradan döndün</b><br><span class="alt">Son ara ${donus(n)} gün sürdü. Bugün daha az set ve tekrar var, hedeflerin değişmez.</span></div>` : ""}
    ${yarim() ? `<div class="kutu" style="margin-bottom:12px"><b>Yarım kalan antrenman.</b> ${yarim().k} / ${yarim().top} adım yapıldı, sırada ${H[yarim().sira].ad}.<button class="btn" style="margin-top:10px" data-surdur="1">${ik.oyn}Kaldığın yerden devam et</button></div>` : ""}<div class="ikili"><button class="btn ${b && !yarim() ? "" : "iki"}" id="basla" data-basla="${n}" data-tema="${tema}" data-g="${sira.g}">${ik.oyn}${yarim() ? "Baştan başla" : b ? "Antrenmana başla" : "Sıradaki günü şimdi yap"}</button>${tema === "test" ? "" : `<button class="btn iki" data-ayarla="${n}" data-tema="${tema}" data-g="${sira.g}">Antrenmanı ayarla</button>`}</div></div></div>
    <div class="basl"><h2 class="et">${b ? "Bugünün hareketleri" : "Sıradaki günün hareketleri"}</h2>${tema === "test" ? "" : `<button class="lnk" data-gun="${n}">Düzenle</button>`}</div>
    <div class="kart1">${l.map(x => `<button class="satir" data-har="${x.id}">${img(x.id)}<span><b>${H[x.id].ad}</b><span class="alt">${altY(x)}</span></span><span class="sag">${miktar(x)}</span></button>`).join("")}
    ${guc(l) || tema === "test" ? `<p class="alt" style="padding:12px 16px;background:var(--well);border-top:1px solid var(--line)">${tema === "test" ? "Her hareketten bir set, formun bozulana kadar. Sonuçlar hedeflerini yeniler." : `Başta 3 dakika ısınma, sonda soğuma var.${l[0].sn ? ` Hareketler sırayla yapılır, ${l[0].s} tur.` : ""}${l.some(x => x.art) ? " + işaretli son sette formun bozulana kadar devam et." : ""}`}</p>` : ""}</div>`;
  },
  program() {
    const tk = takvim(), n = S.log.length + 1; let o = `<div class="kart1 pad"><h2>${{ genel: "Tüm vücut programı", bolge: "Bölge programı", kendi: "Kendi programın" }[S.p.prog]}</h2><p class="alt" style="margin:3px 0 14px">${S.p.prog === "bolge" ? S.p.bol.map(b => TEMA[b].kisa).join(", ") : S.p.prog === "kendi" ? "Hangi gün neyi çalışacağını sen seçtin." : "Bütün vücut dengeli çalışır."}</p><div class="ikili"><button class="btn iki" data-haftam="1">Haftamı düzenle</button><button class="btn iki" data-bolsec="1">Programı değiştir</button></div></div><p class="alt" style="margin:0 2px">Her satır bir hafta. Her 4. hafta hafiftir, vücut o hafta toparlanır. Güne dokunup düzenleyebilirsin.</p>`;
    for (const e of EVRE) {
      o += `<section class="evre kart1 pad"><header><h2>${e.ad}</h2><span class="alt">${e.not} · ${e.b}–${e.s}</span></header><div class="gunler">`;
      for (let i = e.b; i <= e.s; i++) { const L = S.log[i - 1], t = L ? L.t : tk[i].tema; o += `<button class="gun ${L ? "bitti" : i === n ? "simdi" : t === "test" ? "test" : hafif(i) || t === "top" ? "hafif" : ""}" data-gun="${i}" aria-label="Gün ${i}, ${TEMA[t].ad}${L ? ", tamamlandı" : ""}"><b>${i}</b><span>${TEMA[t].kisa}</span></button>`; }
      o += "</div></section>";
    }
    return o;
  },
  hareket() {
    const L = Object.keys(H).filter(k => filtre === "Tümü" || H[k].grup === filtre);
    return `<p class="alt" style="margin:0 2px">${Object.keys(H).length} hareket. Pembe yanan yer, o harekette çalışan kas.</p>
    <div class="cipler">${gr.map(g => `<button class="cip" data-fil="${g}" aria-pressed="${g === filtre}">${grupAd(g)}</button>`).join("")}</div>
    ${(filtre === "Tümü" ? gr.slice(1) : [filtre]).map(g => `${filtre === "Tümü" ? `<h2 class="et" style="margin:22px 2px 10px">${grupAd(g)}</h2>` : ""}<div class="kartlar">${L.filter(k => H[k].grup === g).map(k => `<button class="kart" data-har="${k}">${img(k).replace("kucuk", "")}<b>${H[k].ad}</b><span>${H[k].kas.slice(0, 2).join(", ")}${mod(k).var ? "" : " · dambel gerekir"}</span></button>`).join("")}</div>`).join("")}`;
  },
  gelisim() {
    const L = S.log, kg = L.reduce((t, x) => t + (x.v || 0), 0), st = L.reduce((t, x) => t + (x.c || 0), 0), hf = {}; L.forEach((x, i) => { const w = haftaN(i + 1); hf[w] = (hf[w] || 0) + (x.v || 0); });
    const mx = Math.max(1, ...Object.values(hf)), T = [{ n: 0, ...(S.ilk || S.p.test) }, ...S.testler], a = T[0], z = T[T.length - 1], E = Object.keys(S.ex).filter(k => S.ex[k].h.length), bin = v => Math.round(v).toLocaleString("tr-TR");
    return `<div class="rakam"><div><b>${L.length}</b><span>gün</span></div><div><b>${bin(st)}</b><span>set</span></div><div><b>${bin(kg)}</b><span>kg toplam</span></div></div>
    <button class="kart1 satir" data-dolap="1" style="border-bottom:1px solid var(--line)">${giyR(giysi())}<span><b>Dolap</b><span class="alt">${(k => k ? `Sıradaki kıyafete ${k.g - enGun()} gün` : "Bütün kıyafetler açık")(KIYAFET.find(k => k.g > enGun()))}</span></span><span class="sag">Aç</span></button>
    <div class="basl"><h2 class="et">Test sonuçların</h2></div><div class="kart1 cizgi" style="padding:4px 18px">
    ${[["P", "Şınav", ""], ["S", "Çömelme", ""], ["R", `Tek kol çekiş`, ""], ["O", `Tek kol omuz presi`, ""], ["K", "Plank", " sn"]].filter(x => damlar().length || !"RO".includes(x[0])).map(([k, ad, b]) => `<div class="yan2"><span>${ad}</span><b>${T.length > 1 ? `${a[k]} → ${z[k]}${b}` : z[k] + b}</b></div>`).join("")}
    ${T.length > 1 ? "" : `<div class="yan2"><span class="alt">İlk test günü 29, sonra 57 ve 100</span></div>`}</div><div class="basl"><h2 class="et">Haftalık kaldırılan ağırlık</h2></div><div class="kart1 pad">${kg ? Object.keys(hf).slice(-8).map(w => `<div class="cubuk"><span>Hafta ${w}</span><div class="bar"><i style="width:${hf[w] / mx * 100}%"></i></div><span>${bin(hf[w])} kg</span></div>`).join("") : `<p class="alt">İlk dambelli antrenmandan sonra burada görünecek.</p>`}
    </div><div class="basl"><h2 class="et">Rekorların</h2></div><div class="kart1">${(() => { const Y = Object.values(rekorlar()).sort((a, b) => b.n - a.n); return Y.length ? Y.slice(0, tumRek ? 99 : 5).map(x => `<button class="satir" data-har="${x.id}">${img(x.id)}<span><b>${H[x.id].ad}</b><span class="alt">Gün ${x.n}</span></span><span class="sag">${rekY(x)}</span></button>`).join("") + (Y.length > 5 && !tumRek ? `<button class="btn cizgili" style="box-shadow:none" data-tumrek="1">Hepsini göster (${Y.length})</button>` : "") : `<p class="alt pad">İlk setlerin başlangıç sayılır, sonra geçtiğin her değer rekor olur.</p>`; })()}</div><div class="basl"><h2 class="et">Hareket hareket</h2></div><div class="kart1">${E.length ? E.map(k => { const h = S.ex[k].h, f = h[0], s = h[h.length - 1], b = H[k].tur === "sure" ? " sn" : "", y = x => (x[1] ? kgY(x[1]) + " × " : "") + x[2] + b; return `<button class="satir" data-har="${k}">${img(k)}<span><b>${H[k].ad}</b><span class="alt">İlk: ${y(f)}</span></span><span class="sag">${y(s)}</span></button>`; }).join("") : `<p class="alt pad">Set kayıtların burada birikecek.</p>`}</div>`;
  },
  hafta() {
    const izin = APK ? N("status") : "", p = S.p;
    return `<div class="kart1"><button class="satir" data-prof="1"><span><b>Dambellerin ve seviyen</b><span class="alt">${damlar().map(d => kgY(d.kg) + (d.ad > 1 ? " çift" : " tek")).join(", ") || "Dambel yok"} · şınav ${p.test.P} · ${p.sure} dk</span></span><span class="sag">Değiştir</span></button></div>
    <div class="basl"><h2 class="et">Haftam ve hatırlatma</h2></div>
    ${APK ? (izin === "denied" ? `<div class="uyari"><b>Bildirim izni kapalı.</b> Hatırlatma gelmesi için izin ver.<button class="btn" style="margin-top:10px" data-izin="1">Bildirimlere izin ver</button></div>` : "") : `<div class="uyari">Bu web önizlemesi hatırlatma gönderemez. Günlük bildirim Android uygulamasında çalışır.</div>`}
    <div class="kart1">${S.hafta.map((h, i) => `<div class="hgun ${h.on ? "" : "kapali"}">${anah(h.on, GUN[i], "ac", i)}<span class="ad">${GUN[i]}</span>${h.on ? `<input type="time" id="saat${i}" data-saat="${i}" value="${h.t}" aria-label="${GUN[i]} saati">` : `<span class="alt">Boş gün</span>`}${h.on ? `<span></span><button class="temab" data-gsec="${i}">${gunOzet(h)}</button>` : ""}</div>`).join("")}</div>
    <button class="btn cizgili" data-esit="1">İlk açık günün saatini hepsine uygula</button>
    <div class="basl"><h2 class="et">Antrenman</h2></div><div class="kart1 pad"><div class="ayar"><div>Sesli sayım</div>${anah(S.ses, "Sesli sayım", "sesac")}</div>${APK ? `<div class="ayar"><div>Dinlenme bitince titret<br><span class="alt">Ekran kapalıyken de çalışır</span></div>${anah(S.dinU !== 0, "Dinlenme bitince titret", "dinu")}</div>` : ""}
    ${(d => d ? `<div class="ayar"><div>Health Connect'e ekle<br><span class="alt">Biten antrenmanı telefonun ortak sağlık kaydına yazar. Hiçbir şey okumaz.</span></div>${anah(S.saglik && d === "acik", "Health Connect'e ekle", "saglik")}</div>` : "")(APK ? N("saglikdurum") : "")}
    <h3 style="margin:6px 0 9px">Dinlenme süreleri</h3>${secim("dink", [[.75, "Kısa"], [1, "Normal"], [1.3, "Uzun"]], S.dinK)}
    <h3 style="margin:16px 0 4px">3D kalitesi</h3><p class="alt" style="margin-bottom:9px">Görüntü takılıyor ya da telefon ısınıyorsa Hafif seç.</p>${secim("g3", [[0, "Otomatik"], [1, "Yüksek"], [2, "Hafif"]], S.g3 || 0)}</div>
    ${Object.keys(S.yasak || {}).length ? `<div class="basl"><h2 class="et">Ağrı nedeniyle çıkarılanlar</h2></div><div class="kart1">${Object.keys(S.yasak).filter(k => H[k]).map(k => `<button class="satir" data-yasakkal="${k}">${img(k)}<span><b>${H[k].ad}</b><span class="alt">${(BOLGE.find(b => b[0] === S.yasak[k] && b[0] !== "baska") || ["", ""])[1]}</span></span><span class="sag">Geri ekle</span></button>`).join("")}</div>` : ""}
    <div class="basl"><h2 class="et">Dil / Language</h2></div>${secim("dil", [["tr", "Türkçe"], ["en", "English"]], DIL)}
    <div class="basl"><h2 class="et">Yedek</h2></div><div class="kart1 pad"><p class="alt" style="margin-bottom:12px">Kayıtların yalnızca bu telefonda. Uygulamayı silmeden ya da telefon değiştirmeden önce yedek al.${S.yedekT ? ` Son yedek: ${tarih(new Date(S.yedekT + "T12:00"))}.` : ""}</p>
    <button class="btn iki" data-yedek="1">Yedeği dosyaya kaydet</button><button class="btn cizgili" style="margin-top:10px" data-yukle="1">Yedekten geri yükle</button></div>
    ${APK ? `<button class="btn cizgili" data-widget="1">Ana ekrana widget ekle</button><button class="btn cizgili" data-dene="1">Deneme bildirimi gönder</button>` : ""}<button class="btn cizgili" data-guv="1">Güvenlik notları</button>
    ${S.log.length ? `<button class="btn cizgili" data-gerial="1">Son tamamlanan günü geri al</button><button class="btn cizgili kotu" data-sifirla="1">Programı baştan başlat</button>` : ""}
    <p class="alt" style="margin:0 2px">Kod: GPL-3.0, garanti verilmez. Shizu karakteri © 2026 shizukaprotect. Yazı tipi: DM Sans, SIL Open Font License. Uygulama internete bağlanmaz, kayıtların telefonda kalır.</p>`;
  }
};

/* ---------- Yapraklar ---------- */
const yig = [];
function ac(html, sonra) { yig.push({ html, sonra }); yCiz(); }
function yCiz() {
  const k = $("#katman"), y = yig[yig.length - 1];
  if (!y) { k.innerHTML = ""; if (!oyun) { slot = null; if (sekme === "bugun") koy($("#hero"), { kay: 1 }); } return; }
  k.innerHTML = `<div class="ortu"><div class="yaprak" role="dialog" aria-modal="true">${typeof y.html === "function" ? y.html() : y.html}</div></div>`;
  slot = null; if (y.sonra) y.sonra(k);
}
const kapa = () => { dene = -1; yig.pop(); yCiz(); if (!yig.length && !oyun) ciz(); };
const yTaze = () => { const s = $(".yaprak"), t = s ? s.scrollTop : 0; yCiz(); const z = $(".yaprak"); if (z) { z.style.animation = "none"; z.scrollTop = t; } };
const kbtn = `<button class="kapat" data-kapat="1" aria-label="Kapat">${ik.x}</button>`;
const lis = (a, t = "ul") => `<${t}>${a.map(x => `<li>${x}</li>`).join("")}</${t}>`;
function hareketAc(id) {
  ac(() => { const h = H[id], M = mod(id), e = M.var ? ex(id) : null;
    return `<div class="sahne">${kbtn}</div>${YANLIS[id] ? `<div class="bakis" id="bakis">${[["0", "Doğru"], ["1", "Yanlış"], ["2", "Yan yana"]].map(([k, a]) => `<button data-bak="${k}" aria-pressed="${k === "0"}">${a}</button>`).join("")}</div>` : ""}<div class="ic" style="padding-top:18px;padding-bottom:28px"><h1>${h.ad}</h1><p class="alt">${h.en ? h.en + " · " : ""}parmağınla çevirerek her yönden bak</p><div class="kaslar">${h.kas.map(k => `<span>${k}</span>`).join("")}</div>
  ${e ? `<div class="blok"><div class="yan2"><span><b>Set hedefin</b><br><span class="alt">${h.tur === "sure" ? "saniye" : tempoY(id, e.tp)}</span></span><div class="say"><button data-hr="${id},-1" aria-label="Azalt">−</button><output>${e.r}</output><button data-hr="${id},1" aria-label="Artır">+</button></div></div>${M.kgs.length ? `<div class="yan2" style="flex-wrap:wrap"><span><b>Ağırlık</b></span>${secim("hk", M.kgs.map(k => [id + "," + k, kgY(k)]), id + "," + e.kg)}</div>` : ""}</div>` : `<div class="blok uyari">Bu hareket için ${h.ciftSart ? "bir çift" : "en az bir"} dambel gerekiyor.</div>`}
  ${e && h.tur !== "sure" && zorY(id) ? `<div class="blok"><h3>${M.kgs.length ? kgY(e.kg) + " hafif gelirse" : "Kolay gelirse"}</h3><p class="alt" style="margin:4px 0 10px">Tekrar sınırına gelince program sıradaki basamağa kendisi geçer. İstersen şimdi seç, Shizu yukarıda gösterir.</p>${secim("htp", [0, 1, 2, 3, 4, 5].map(t => [id + "," + t, tempoY(id, t).replace(/^./, c => c.toLocaleUpperCase("tr"))]), id + "," + e.tp)}<p style="margin-top:12px">${["Dambeli iki saniyede indir.", "İnişi üç saniyeye çıkar.", "Dört saniyede in, uçta bir an dur.", altta(id) ? "En alt noktada iki saniye kıpırdamadan bekle, sonra kalk." : "En üst noktada iki saniye sıkarak bekle, sonra indir.", altta(id) ? "En alttan yarıya kadar çık, tekrar in, sonra tam kalk. Bu bir tekrar sayılır." : "Üstten yarıya kadar in, tekrar kaldır, sonra tam indir. Bu bir tekrar sayılır.", "Bu hareketi bitirince dinlenmeden sıradaki harekete geç, sonra dinlen."][e.tp]}</p></div>` : ""}
  <div class="blok"><h3>Neye iyi gelir?</h3><p>${h.iyi}</p></div><div class="blok"><h3>Nasıl yapılır?</h3>${lis(h.adim_, "ol")}</div>
  <div class="blok puf"><h3>Püf noktaları</h3><ul>${h.puf.map((m, i) => YAKIN[id][i] ? `<li><button class="yakinb" data-yakin="${i}" aria-pressed="false">${m}<span>Yakından gör</span></button></li>` : `<li>${m}</li>`).join("")}</ul></div><div class="blok hatablok"><h3>Sık yapılan hata</h3><p>${h.hata}</p>${YANLIS[id] ? `<button class="lnk" data-bakgit="1">Yan yana göster</button>` : ""}</div>${h.dikkat ? `<div class="blok uyari"><b>Dikkat:</b> ${h.dikkat}</div>` : ""}${yasakli(id, S.log.length + 1) ? `<div class="blok kutu"><b>Ağrı nedeniyle çıkarıldı${S.yasak && S.yasak[id] ? "" : " (sadece bugün)"}.</b><button class="btn iki" style="margin-top:10px" data-yasakkal="${id}">Programa geri ekle</button></div>` : S.log.length < 100 ? `<button class="btn cizgili" style="margin-top:22px" data-agri="${id}">Bu hareket ağrıttı</button>` : ""}</div>`; },
    k => { koy($(".sahne", k), { id, tp: (S.ex[id] || {}).tp || 0 }); slot.insertAdjacentHTML("beforeend", '<p class="notu"></p>'); notI = 0; notZ = saatT; notCiz(id, 0); });
}
let duz = null;
const patOf = id => Object.values(PAT).filter(p => p.includes(id)).flat();
function gunAc(n) {
  const L = S.log[n - 1];
  if (L) return ac(`<div class="yb"><div><h1>Gün ${n}</h1><p class="alt">${TEMA[L.t].ad} · ${tarih(new Date(L.d + "T12:00"))}</p></div>${kbtn}</div><div class="ic" style="padding-bottom:28px"><p style="margin:0 2px 12px">${L.c} set${L.v ? `, toplam ${Math.round(L.v).toLocaleString("tr-TR")} kg` : ""}.</p><div class="kart1">${L.l.map(x => `<div class="satir">${img(x.id)}<span><b>${H[x.id].ad}</b><span class="alt">${x.kg ? kgY(x.kg) : ""}</span></span><span class="sag" style="white-space:normal">${x.r.join(", ") || "tamam"}</span></div>`).join("")}</div></div>`);
  const t = takvim()[n], bg = n === S.log.length + 1 && !bugunBitti() && S.hafta[hg(new Date())].on;
  duz = { n, tema: t.tema, g: t.g, l: plan(n, t.tema, t.g) }; const oku = t.tema === "test";
  ac(() => `<div class="yb"><div><h1>Gün ${n}</h1><p class="alt">${TEMA[duz.tema].ad} · ${GUN[t.g]}, ${tarih(t.d)} · ${dk(duz.l, n)} dakika${hafif(n) ? " · hafif hafta" : ""}</p></div>${kbtn}</div>
  <div class="ic" style="padding-bottom:28px"><div class="kart1">${oku ? duz.l.map(x => `<button class="satir" data-har="${x.id}">${img(x.id)}<b>${H[x.id].ad}</b><span class="sag">En fazla</span></button>`).join("") : duz.l.map((x, i) => `<div class="duzen"><div class="ust"><button data-har="${x.id}" aria-label="${H[x.id].ad} hareketini izle">${img(x.id)}</button><b>${H[x.id].ad}<br><span class="alt" style="font-weight:400">${altY(x)}</span></b><button class="yuv" data-degis="${i}" aria-label="Başka hareketle değiştir">${ik.degis}</button><button class="yuv" data-sil="${i}" aria-label="Çıkar">${ik.sil}</button></div>
  <div class="altt"><div class="say"><button data-d="${i},s,-1" aria-label="Seti azalt">−</button><output>${x.s}<small>${x.sn ? "tur" : "set"}</small></output><button data-d="${i},s,1" aria-label="Seti artır">+</button></div><div class="say"><button data-d="${i},m,-1" aria-label="Azalt">−</button><output>${x.m}<small>${H[x.id].tur === "sure" || x.sn ? "sn" : "tekrar"}</small></output><button data-d="${i},m,1" aria-label="Artır">+</button></div></div></div>`).join("") || "<p style='padding:20px 16px'>Bu günde hareket yok. Aşağıdan ekle.</p>"}</div>
  ${oku ? "" : `<button class="btn iki" style="margin-top:16px" data-ekle="1">${ik.art}Hareket ekle</button>`}
  ${bg && duz.l.length ? `<button class="btn" style="margin-top:10px" data-basla="${n}" data-tema="${duz.tema}" data-g="${t.g}">${ik.oyn}Bu günü başlat</button>` : ""}
  ${oku || ["top", "kond"].includes(duz.tema) ? "" : `<button class="btn cizgili" style="margin-top:10px" data-hepsi="1">Bu listeyi tüm “${temaAd(duz.tema)}” günlerine uygula</button>`}${oku ? "" : `<button class="btn cizgili" style="margin-top:10px" data-varsay="1">Önerilen programa dön</button>`}</div>`);
}
const duzKay = () => { S.ov[duz.n] = { tema: duz.tema, l: duz.l }; kaydet(); };
const yeniK = id => { const a = duz.l[0]; return a && a.sn ? { id, s: a.s, m: a.m, kg: ex(id).kg, sn: 1 } : duz.tema === "top" ? { id, s: 1, m: H[id].tur === "sure" ? 30 : 10, kg: 0, mob: 1 } : kalem(id, duz.n, 3); };
const hSec = (b, L, k) => ac(`<div class="yb"><h1>${b}</h1>${kbtn}</div><div class="ic" style="padding-bottom:24px"><div class="kart1">${L.map(id => `<button class="satir" data-${k}="${id}">${img(id)}<span><b>${H[id].ad}</b><span class="alt">${grupAd(H[id].grup)} · ${H[id].kas[0]}</span></span><span class="sag">${ik.art}</span></button>`).join("") || "<p class='pad'>Uygun başka hareket yok.</p>"}</div></div>`);
const GUVEN = `<h2>Önce doktora danış</h2><p style="margin-top:6px">Aşağıdakilerden biri varsa egzersize başlama:</p>${lis(["Bacakta güç kaybı, uyuşma ya da ayağın takılması", "İdrar veya dışkı kontrolünde değişiklik, kasık çevresinde uyuşma (acil servise git)", "Düşme veya kaza sonrası başlayan ağrı", "Ateş, sebepsiz kilo kaybı, gece uyandıran ağrı", "Hamilelik, yeni ameliyat, bilinen fıtık veya kemik erimesi"])}<h2 style="margin-top:18px">Çalışırken</h2>${lis(["Hafif zorlanma normal. Keskin ya da bacağa yayılan ağrıda dur.", "Nefesini tutma.", "Karın hareketleri kası güçlendirir, tek başına bölgesel yağ yakmaz."])}<p class="alt" style="margin-top:14px">Bu uygulama genel bilgi verir, tanı veya tedavi yerine geçmez.</p>`;
/* ---------- Kendi programı: haftanın her gününe bölge, istenirse hareket seçilir ----------
   Kurulum sırasında sih.h, sonrasında doğrudan S.hafta düzenlenir */
let gs = null, pf = "";
const temaAd = t => TEMA[t].cok ? TEMA[t].ad : TEMA[t].kisa, HF = () => sih ? sih.h : S.hafta, gucT = t => !["top", "kond"].includes(t);
const gunOzet = h => h.on ? TEMA[h.tema].ad + (h.l ? ` · ${h.l.length} hareket` : "") : "Boş gün";
function haftaHtml() {
  const h = HF(), u = ustUste(h);
  return `<div class="kart1" style="margin-top:12px">${h.map((x, i) => `<button class="satir gunb" data-gsec="${i}"><span><b>${GUN[i]}</b><span class="alt">${gunOzet(x)}</span></span><span class="sag">Değiştir</span></button>`).join("")}</div>${u ? `<div class="uyari" style="margin-top:12px"><b>${TEMA[u].kisa} iki gün üst üste.</b> Kasın toparlanması için araya bir gün koy.</div>` : ""}`;
}
const haftaAc = () => ac(() => `<div class="yb"><div><h1>Haftam</h1><p class="alt">Güne dokun, o gün neyi çalışacağını seç.</p></div>${kbtn}</div><div class="ic" style="padding-bottom:28px">${haftaHtml()}</div>`);
const gunNo = () => Math.min(100, S.log.length + 1);
const oneri = i => ayikla(planHam(gunNo(), S.hafta[i].tema, i, 0), gunNo());
function gunSecHtml() {
  const i = gs, h = HF()[i], R = h.on ? bolgeler(h.tema) : [], l = h.l, guclu = !sih && h.on && gucT(h.tema), o = guclu ? l || oneri(i) : [], n = gunNo();
  return `<div class="yb"><div><h1>${GUN[i]}</h1><p class="alt">${gunOzet(h)}${o.length ? ` · yaklaşık ${dk(planHam(TESTGUN.includes(n) ? n + 1 : n, h.tema, i, l ? 1 : 0), n)} dk` : ""}</p></div>${kbtn}</div><div class="ic" style="padding-bottom:28px">
  <h3 style="margin-bottom:4px">Hangi bölge?</h3><p class="alt" style="margin-bottom:10px">Bir güne en fazla üç bölge.</p><div class="sec uclu">${BOL.map(b => `<button data-gb="${b}" aria-pressed="${R.includes(b)}">${TEMA[b].kisa}</button>`).join("")}</div>
  <h3 style="margin:20px 0 10px">Ya da hazır bir gün</h3><div class="sec">${["tum", "ust", "alt", "itis", "cekis", "kond", "top"].map(t => `<button data-gt="${t}" aria-pressed="${!!h.on && h.tema === t}">${["itis", "cekis"].includes(t) ? TEMA[t].kisa : TEMA[t].ad}</button>`).join("")}<button data-gt="bos" aria-pressed="${!h.on}">Boş gün</button></div>
  ${guclu ? `<div class="basl" style="margin:22px 2px 6px"><h2 class="et">${l ? "Senin seçtiğin hareketler" : "Programın seçtiği hareketler"}</h2></div><div class="kart1">${l ? l.map((x, j) => `<div class="duzen"><div class="ust" style="margin:0"><button data-har="${x.id}" aria-label="${H[x.id].ad} hareketini izle">${img(x.id)}</button><b>${H[x.id].ad}${mod(x.id).var ? "" : `<br><span class="alt" style="font-weight:400">dambel gerekir</span>`}</b>${j ? `<button class="yuv" data-gyuk="${j}" aria-label="Yukarı taşı">${ik.yukari}</button>` : ""}<button class="yuv" data-gsil="${j}" aria-label="Çıkar">${ik.sil}</button></div><div class="altt" style="margin-top:8px"><div class="say"><button data-gset="${j},-1" aria-label="Seti azalt">−</button><output>${x.s}<small>set</small></output><button data-gset="${j},1" aria-label="Seti artır">+</button></div></div></div>`).join("") : o.map(x => `<button class="satir" data-har="${x.id}">${img(x.id)}<span><b>${H[x.id].ad}</b><span class="alt">${H[x.id].kas[0]}</span></span><span class="sag">${x.s} set</span></button>`).join("")}</div>
  ${l ? `<button class="btn iki" style="margin-top:14px" data-gekle="1">${ik.art}Hareket ekle</button><button class="btn cizgili" style="margin-top:10px" data-gpro="1">Hareketleri program seçsin</button>` : `<button class="btn iki" style="margin-top:14px" data-gkendi="1">Hareketleri kendim seçeyim</button>`}<p class="alt" style="margin:12px 2px 0">Tekrar ve kilo hedeflerini program yazmaya devam eder.</p>` : sih && h.on && gucT(h.tema) ? `<p class="alt" style="margin:18px 2px 0">Hareketleri program seçer. İstersen kurulumdan sonra Program bölümünden kendin seçersin.</p>` : ""}
  <button class="btn" style="margin-top:20px" data-kapat="1">Tamam</button></div>`;
}
/* o güne ait tek seferlik düzenlemeler, yeni seçimi gölgelemesin diye silinir */
function gunKay() { if (!sih) { S.p.prog = "kendi"; const tk = takvim(); for (const n in S.ov) if (tk[n] && tk[n].g === gs) delete S.ov[n]; kaydet(); } yTaze(); }
const secHtml = () => { const l = S.hafta[gs].l || [], L = Object.keys(H).filter(k => (pf === gr[0] || H[k].grup === pf) && mod(k).var && !(H[k].bel && S.p.bel >= H[k].bel) && !(S.yasak || {})[k]);
  return `<div class="yb"><div><h1>Hareket ekle</h1><p class="alt">${l.length} hareket seçili</p></div>${kbtn}</div><div class="ic" style="padding-bottom:20px"><div class="cipler" style="margin-bottom:14px">${gr.map(g => `<button class="cip" data-pf="${g}" aria-pressed="${g === pf}">${grupAd(g)}</button>`).join("")}</div>
  <div class="kart1">${L.map(k => `<button class="satir" data-pk="${k}" aria-pressed="${l.some(x => x.id === k)}">${img(k)}<span><b>${H[k].ad}</b><span class="alt">${H[k].kas[0]}</span></span><span class="sag">${l.some(x => x.id === k) ? ik.tik : ik.art}</span></button>`).join("") || "<p class='pad'>Uygun hareket yok.</p>"}</div><div class="altbas"><button class="btn" data-kapat="1">Tamam</button></div></div>`; };
/* kurulum soruları */
let sih = null;
const HEDEF = [["kas", "Kas yapmak"], ["guc", "Güçlenmek"], ["yag", "Yağ yakmak"]];
function sihirbaz(ilk) {
  const ornek = ["gogus", "sirt", "bacak", "top", "omuz", "kol_karin", "top"]; ornek.forEach(temaKur);
  sih = { a: 0, bas: 0, ilk, saat: S.hafta[0].t, p: JSON.parse(JSON.stringify(S.p)), h: S.p.prog === "kendi" || !ilk ? JSON.parse(JSON.stringify(S.hafta)) : S.hafta.map((h, i) => ({ t: h.t, tema: ornek[i], on: i < 6 ? 1 : 0 })) };
  yig.length = 0; ac(sihCiz, k => { const s = $(".sahne", k); if (s) koy(s, { kay: 1 }); });
}
const adimS = (k, v, b = "") => `<div class="say" style="flex:none"><button data-sih="${k},-1" aria-label="Azalt">−</button><output>${v}${b}</output><button data-sih="${k},1" aria-label="Artır">+</button></div>`;
function sihCiz() {
  const { a, p } = sih, T = p.test, D = p.dam, son = a === 5, az = !D.length && p.bol.some(b => ["sirt", "omuz", "kol"].includes(b));
  const G = [
    () => `<div class="sahne" style="height:270px;margin:-18px -16px 18px"></div><h1>Ben Shizu. 100 günde makine oluyoruz.</h1><p style="margin:8px 0 6px">Önce seni tanıyayım. Programı cevaplarına göre yazacağım.</p><div class="soru"><h3>Ana hedefin ne?</h3>${secim("shedef", HEDEF, p.hedef)}</div>`,
    () => `<h1>Evde hangi dambeller var?</h1><p class="alt" style="margin:8px 0">Her ağırlığı ayrı satıra yaz. Aynı kilodan iki tane varsa “Çift” seç.</p>${D.map((d, i) => `<div class="soru"><div class="yan2"><span><b>Dambel ${i + 1}</b></span>${adimS("kg" + i, String(d.kg).replace(".", ","), " kg")}<button class="yuv" data-dsil="${i}" aria-label="Sil">${ik.sil}</button></div>${secim("dad", [[i + ",1", "Tek"], [i + ",2", "Çift"]], i + "," + d.ad)}</div>`).join("") || `<p style="padding:16px 0">Dambel yok. Program vücut ağırlığıyla kurulacak.</p>`}<button class="btn iki" style="margin-top:14px" data-dekle="1">${ik.art}Dambel ekle</button>`,
    () => `<h1>Şu an kaç tekrar yapabiliyorsun?</h1><p class="alt" style="margin:8px 0">Formun bozulmadan tek sette en fazla. Bilmiyorsan şimdi dene ya da tahmin et, program sonradan kendini düzeltir.</p>
      <div class="soru">${[["P", "Şınav", ""], ["S", "Çömelme", ""], ["K", "Plank", " sn"]].map(([k, ad, b]) => `<div class="yan2"><span><b>${ad}</b></span>${adimS(k, T[k], b)}</div>`).join("")}</div>
      ${D.length ? `<div class="soru"><h3>Dambelle, tek kolla</h3>${D.length > 1 ? `<p class="alt">Hangi kiloyla?</p>${secim("tkg", D.map(d => [d.kg, kgY(d.kg)]), T.kg)}` : `<p class="alt">${kgY(D[0].kg)} ile kaç tekrar?</p>`}<div class="yan2"><span><b>Omuz presi</b></span>${adimS("O", T.O)}</div><div class="yan2"><span><b>Tek kol çekiş</b></span>${adimS("R", T.R)}</div></div>` : ""}`,
    () => `<h1>Belin nasıl?</h1><div class="soru">${secim("sbel", [[0, "Ağrım yok"], [1, "Ara sıra"], [2, "Sık sık"]], p.bel)}<p class="alt" style="margin:12px 0 0">${["Tüm hareketler açık.", "Swing, dönmeli ve sıçramalı hareketler çıkarılır.", "Bele yük bindiren hareketler çıkarılır, yerine destekli olanlar gelir."][p.bel]}</p></div><div class="uyari guv" style="margin-top:12px">${GUVEN}</div>`,
    () => `<h1>Neyi çalışmak istiyorsun?</h1><div class="soru">${secim("sprog", [["genel", "Tüm vücut"], ["bolge", "Seçtiğim bölgeler"], ["kendi", "Kendi programım"]], p.prog)}<p class="alt" style="margin:12px 0 0">${{ genel: "Program bütün vücudu dengeli çalıştırır. Kararsızsan bunu seç.", bolge: "Yalnızca seçtiğin bölgeler çalışır. Program onları haftaya dağıtır.", kendi: "Hangi gün neyi çalışacağını sen seçersin. Örnek: bir gün kol, bir gün karın, bir gün bacak." }[p.prog]}</p></div>${p.prog === "bolge" ? `<div class="soru"><h3>Hangi bölgeler?</h3><div class="sec uclu">${BOL.map(b => `<button data-sbol="${b}" aria-pressed="${p.bol.includes(b)}">${TEMA[b].kisa}</button>`).join("")}</div>${p.bol.length === 1 ? `<p class="alt" style="margin:12px 0 0">Tek bölge haftada en çok üç gün gelir, kas arada dinlenir. Uzun vadede başka bölge de eklemen dengeyi korur.</p>` : ""}${az ? `<p class="alt" style="margin:12px 0 0">Dambel olmadan sırt, omuz ve kol için az hareket var. Kalan yer gövde hareketleriyle dolar.</p>` : ""}</div>` : ""}`,
    () => `<h1>Programını kuralım</h1>${p.prog === "kendi" ? `<p class="alt" style="margin:8px 0 0">Güne dokun, o gün neyi çalışacağını seç.</p>${haftaHtml()}` : `<div class="soru"><h3>Haftada kaç gün ağırlık?</h3><p class="alt">Kalan günlerde kısa esneme var.</p>${secim("sgun", [3, 4, 5, 6].map(x => [x, x + " gün"]), p.gun)}${p.prog === "bolge" ? `<div class="cizgi" style="margin-top:12px">${bolgeHafta(p.bol, p.gun).map((t, i) => `<div class="yan2"><span>${i + 1}. gün</span><b>${t === "top" ? TEMA.top.ad : temaAd(t)}</b></div>`).join("")}</div>` : ""}</div>`}<div class="soru"><h3>Bir antrenman ne kadar sürsün?</h3>${secim("ssure", [20, 30, 45, 60].map(x => [x, x + " dk"]), p.sure)}</div><div class="soru yan2"><span><b>Hatırlatma saati</b></span><input type="time" id="ssaat" value="${sih.saat}" aria-label="Hatırlatma saati"></div>`
  ];
  return `<div class="ic guvs" style="padding-top:18px;padding-bottom:20px">${G[a]()}<div style="padding-top:20px"><div class="adimlar" role="img" aria-label="Adım ${a + 1} / 6">${[0, 1, 2, 3, 4, 5].map(i => `<i class="${i <= a ? "d" : ""}"></i>`).join("")}</div><button class="btn" data-sile="1">${son ? "Programımı oluştur" : a === 3 ? "Okudum, devam" : "Devam"}</button>${a || !sih.ilk ? `<button class="btn cizgili" style="margin-top:10px" data-sgeri="1">${a > sih.bas ? "Geri" : "Vazgeç"}</button>` : ""}</div></div>`;
}
function sihBitir() {
  const p = sih.p, yeniH = sih.ilk || p.gun !== S.p.gun || p.hedef !== S.p.hedef || p.prog !== S.p.prog || (p.prog === "bolge" && p.bol.join() !== S.p.bol.join()); if (p.dam.length && !p.dam.some(d => d.kg === p.test.kg)) p.test.kg = p.dam[0].kg;
  const degisti = JSON.stringify(p.test) !== JSON.stringify(S.p.test) || JSON.stringify(p.dam) !== JSON.stringify(S.p.dam);
  S.p = p; if (sih.ilk) S.ilk = { ...p.test };
  if (degisti) for (const k in S.ex) if (!S.ex[k].h.length) delete S.ex[k];
  if (p.prog === "kendi") S.hafta = sih.h;
  else if (yeniH) (p.prog === "bolge" ? bolgeHafta(p.bol, p.gun) : (p.hedef === "yag" ? YAG : DUZEN)[p.gun]).forEach((t, i) => { const h = S.hafta[(hg(new Date()) + (bugunBitti() ? 1 : 0) + i) % 7]; Object.assign(h, { on: 1, tema: t }); delete h.l; });
  S.hafta.forEach(h => { if (sih.ilk || sih.saat !== sih.saat0) h.t = sih.saat; }); S.ov = {};
  const ilk = !S.hazir; S.hazir = 1; kaydet(); if (ilk) N("perm"); sih = null; sekme = "bugun"; yig.length = 0; yCiz(); ciz(true); bilgi("Programın hazır.");
}

/* ---------- Antrenman ---------- */
let oyun = null;
let ay = null;
const ayarOn = () => {
  const r = ay.r = sigdir(plan(ay.n, ay.tema, ay.g), ay.n, ay.dk), f = r.dk - ay.dk;
  return `<div class="basl" style="margin:0 2px 6px"><h2 class="et">${r.l.length} hareket, yaklaşık ${r.dk} dk</h2></div>${f > 1 ? `<p class="alt" style="margin:0 2px 8px">Bu gün en kısa ${r.dk} dakikaya iniyor.</p>` : f < -4 ? `<p class="alt" style="margin:0 2px 8px">Bu liste en fazla ${r.dk} dakikaya uzuyor.</p>` : ""}<div class="kart1">${r.l.map(x => `<div class="satir">${img(x.id)}<span><b>${H[x.id].ad}</b><span class="alt">${altY(x)}</span></span><span class="sag">${miktar(x)}</span></div>`).join("")}</div>${r.opt.kisa ? `<p class="alt" style="margin:8px 2px 0">Isınma kısaltıldı, soğuma çıkarıldı.</p>` : ""}`;
};
function ayarAc(n, tema, g) {
  if (!plan(n, tema, g).length) return bilgi("Önce bu güne hareket ekle.");
  ay = { n, tema, g, dk: sinir(S.ayarDk || S.p.sure, 5, 120) };
  ac(() => `<div class="yb"><div><h1>Antrenmanı ayarla</h1><p class="alt">Gün ${n} · ${TEMA[tema].ad}</p></div>${kbtn}</div><div class="ic" style="padding-bottom:20px">
  <div class="yan2" style="margin-bottom:14px"><label for="aydk"><b>Kaç dakikan var?</b></label><div class="say" style="flex:none"><button data-ayd="-5" aria-label="5 dakika azalt">−</button><input id="aydk" type="number" inputmode="numeric" min="5" max="120" value="${ay.dk}"><button data-ayd="5" aria-label="5 dakika artır">+</button></div></div>
  <div id="ayon">${ayarOn()}</div><div class="altbas"><button class="btn" data-aybas="1">${ik.oyn}Başlat</button></div></div>`);
}
const ayarYaz = (v, kutu) => { ay.dk = sinir(Math.round(v) || 5, 5, 120); if (kutu) $("#aydk").value = ay.dk; $("#ayon").innerHTML = ayarOn(); };
function oyunBas(n, tema, g, y, kisa) {
  const l = kisa ? kisa.l : y ? y.l : plan(n, tema, g); if (!l.length) return bilgi("Önce bu güne hareket ekle.");
  yig.length = 0; $("#katman").innerHTML = `<div id="oyna"><div class="ilerle"><i></i></div><div class="sahne"><div class="usts"><button class="yuv" data-cik="1" aria-label="Antrenmanı bitir">${ik.x}</button><div class="etk"><h2 id="oad"></h2><div class="alt" id="oalt"></div></div><button class="yuv" data-oses="1" aria-label="Sesi aç kapat">${S.ses ? ik.ses : ik.sus}</button></div></div>
  <div class="panel"><div class="dev" id="osay"></div><div class="setler" id="oset"></div><button class="ipucu" id="oip" data-yakin="0" disabled></button><p class="ohata" id="ohata"></p><button class="agrib" data-agri="1">Bu hareket ağrıttı</button><div id="okay"></div><div class="kum"><button class="yan" data-ogeri="1" aria-label="Önceki">${ik.geri}</button><button class="yan" id="odur" data-odur="1" aria-label="Duraklat"></button><button class="btn" id="oana" data-oana="1"></button><button class="yan" data-oileri="1" aria-label="Seti atla">${ik.ileri}</button></div></div></div>`;
  oyun = { n, tema, l, ad: y ? y.ad : adimlar(l, n, kisa && kisa.opt), k: 0, faz: "hazir", t: 0, r: 0, dur: false, son: -1, yap: 0, kay: {}, rek: rekorlar(), kutlanan: {}, sur: y && +y.sur || 0, an: Date.now() };
  if (y) Object.assign(oyun, { k: y.k, kay: y.kay, yap: y.yap });
  N("awake", 1); fazGir(y && y.kayit ? "kayit" : "hazir");
}
/* antrenmanın süresi: uzun aralar (yarım bırakıp sonra dönmek gibi) sayılmaz */
const surEkle = o => { const z = Date.now(); o.sur += sinir(z - o.an, 0, 3e5); o.an = z; };
/* her adımda yazılır: uygulama kapansa da kalınan set kaybolmaz */
function yarimYaz() {
  const o = oyun; surEkle(o);
  S.yarim = { n: o.n, z: Date.now(), tema: o.tema, l: o.l, ad: o.ad, k: o.k, kay: o.kay, yap: o.yap, kayit: o.faz === "kayit" ? 1 : 0, top: o.ad.length, sira: o.ad[o.k].id, sur: o.sur }; sakla();
}
const A = () => oyun.ad[oyun.k], sureli = a => H[a.id].tur === "sure" || a.sn, acik = a => a.test || a.son;
const TARAF = a => a.yon ? (a.ters ? "sol" : "sağ") : "";
function fazGir(f) {
  const o = oyun, a = A(), h = H[a.id], onc = o.ad[o.k - 1], yeniH = !onc || onc.id !== a.id; o.faz = f; if ($("#rozet")) $("#rozet").remove(); if (f !== "dinlen" && f !== "kayit") o.kut = null; o.t = 0; o.r = 0; o.son = -1;
  o.uz = f === "hazir" ? (yeniH ? 10 : 4) : f === "dinlen" ? onc.din : f === "kayit" ? 1e9 : a.m;
  if (o.kut) { koy($("#oyna .sahne"), { kutla: 1 }); $("#oyna .sahne").insertAdjacentHTML("beforeend", `<div class="rozet" id="rozet"><b>Yeni rekor</b><span>${H[o.kut.id].ad}: ${rekY(o.kut)}</span></div>`); }
  else if (!gos || gos.id !== a.id || gos.ters !== a.ters || slot !== $("#oyna .sahne")) koy($("#oyna .sahne"), { id: a.id, ters: a.ters, t: 0 });
  const yy = f === "hazir" && yeniH && YANLIS[a.id] && !o.kut && sahne ? 2 : 0; if (!gos.kutla) { if (!$(".notu", slot)) slot.insertAdjacentHTML("beforeend", '<p class="notu"></p>'); bakCiz(yy); $(".notu", slot).hidden = !yeniH || f !== "hazir"; if (!yy) notCiz(a.id, h.puf.length); }
  $("#ohata").textContent = f === "calis" || (f === "hazir" && !yeniH) ? "Sık hata: " + h.hata : "";
  gos.tp = tpA(a); gos.odak = ""; gos.elle = f === "calis"; if (f === "calis") gos.t = 0; dinBildir();
  $("#oad").textContent = h.ad;
  $("#oalt").textContent = [a.isin ? (o.k < 4 ? "Isınma" : "Soğuma") : a.test ? "Test" : a.sn ? `Tur ${a.si + 1} / ${a.top}` : `Set ${a.si + 1} / ${a.top}`, a.kg ? kgY(a.kg) : "", TARAF(a) && TARAF(a) + " taraf"].filter(Boolean).join(" · ");
  $("#oset").innerHTML = a.top > 1 ? Array.from({ length: a.top }, (_, i) => `<i class="${i < a.si ? "d" : i === a.si ? "s" : ""}"></i>`).join("") : "";
  $(".ilerle i").style.width = o.k / o.ad.length * 100 + "%";
  const tp = a.ana && !a.test && !sureli(a) && S.ex[a.id] && S.ex[a.id].tp ? tempoY(a.id, S.ex[a.id].tp).replace(/^./, c => c.toLocaleUpperCase("tr")) + ". " : "";
  $("#oip").textContent = f === "kayit" ? "Son setini kaydet." : f === "dinlen" ? (onc.ard ? "Art arda set: dinlenmeden " + h.ad + "." : yeniH ? "Sırada: " + h.ad : TARAF(a) && a.ters ? "Şimdi sol taraf." : "Aynı hareketin sıradaki seti.") : f === "hazir" && yeniH ? h.adim_[0] : acik(a) ? "Formun bozulana kadar devam et, sonra “Seti bitirdim”e bas." : tp + h.puf[a.si % h.puf.length];
  if (f === "hazir") de(yeniH ? `${h.ad}. ${a.kg ? String(a.kg).replace(".", ",") + " kilo. " : ""}${acik(a) ? "Yapabildiğin kadar." : a.m + (sureli(a) ? " saniye." : " tekrar.")} ${h.ses}.` : a.yon ? (a.ters ? "Sol taraf" : "Sağ taraf") : `Set ${a.si + 1}`);
  if (o.kut) { de(`Yeni rekor! ${H[o.kut.id].ad}, ${o.kut.r}${H[o.kut.id].tur === "sure" ? " saniye" : " tekrar"}.`); titre(400); } else if (f === "dinlen" && onc.din > 10) de("Dinlen.");
  if (f === "hazir" && onc && onc.din > 10 && o.dinBit) titre(250); o.dinBit = f === "dinlen"; if (f === "calis") { titre(80); de("Başla"); }
  // o anki püf noktası: dokununca kamera ekleme yaklaşır
  const pi = a.si % h.puf.length, oy = !acik(a) && (f === "calis" || (f === "hazir" && !yeniH)) && YAKIN[a.id][pi]; $("#oip").dataset.yakin = pi; $("#oip").disabled = !oy; $("#oip").setAttribute("aria-pressed", "false");
  if (f === "hazir" && oy) yakinAc(a.id, pi, 3.2);
  kayitCiz(); dugme(); sayac(true); yarimYaz();
}
const yakinAc = (id, i, sn) => { gos.odak = YAKIN[id][i]; gos.yan = (YAKINYAN[id] || [])[i] || ""; gos.odakS = sn ? saatT + sn : 0; };
/* dinlenme süresi telefona da bildirilir: ekran kapanırsa sayımı alarm sürdürür */
const dinBildir = () => { const o = oyun, d = o && o.faz === "dinlen" && !o.dur; N("dinlen", d && S.dinU !== 0 ? Math.round(Date.now() + (o.uz - o.t) * 1000) + "|Sırada: " + H[A().id].ad : "0|"); };
/* biten setin kaydı: tekrar, kilo, zorluk */
function kayitCiz() {
  const o = oyun, k = o.faz === "kayit" ? o.k : o.faz === "dinlen" ? o.k - 1 : -1, x = o.kay[k], e = $("#okay"); o.kk = k;
  $("#oset").hidden = $("#osay").hidden = false;
  if (!x) return void (e.innerHTML = ""); const a = o.ad[k], K = mod(a.id).kgs;
  $("#oset").hidden = true; if (o.faz === "kayit") $("#osay").hidden = true;
  e.innerHTML = `<div class="kayit"><div class="yan2"><span><b>${sureli(a) ? "Kaç saniye?" : "Kaç tekrar yaptın?"}</b></span><div class="say" style="flex:none"><button data-kr="-1" aria-label="Azalt">−</button><output>${x.r}</output><button data-kr="1" aria-label="Artır">+</button></div></div>${K.length > 1 && !a.test ? `<div class="yan2"><span><b>Kilo</b></span>${secim("kk", K.map(v => [v, kgY(v)]), x.kg)}</div>` : ""}${a.test ? "" : secim("kz", [[0, "Kolaydı"], [1, "Tam ayar"], [2, "Zorlandım"]], x.z)}</div>`;
}
const dugme = () => { const o = oyun, d = $("#odur"); d.innerHTML = o.dur ? ik.oyn : ik.dur; d.setAttribute("aria-label", o.dur ? "Devam et" : "Duraklat"); $("#oana").innerHTML = o.dur ? "Devam et" : { hazir: "Hemen başla", calis: "Seti bitirdim", dinlen: "Sıradaki set", kayit: "Kaydet ve bitir" }[o.faz]; };
function sayac(z) {
  const o = oyun, a = A(); let s;
  if (o.faz === "kayit") s = ""; else if (o.faz !== "calis") s = `${Math.max(0, Math.ceil(o.uz - o.t))}<small> ${o.faz === "hazir" ? "hazırlan" : "dinlen"}</small>`;
  else if (sureli(a)) s = `${acik(a) ? Math.floor(o.t) : Math.max(0, Math.ceil(a.m - o.t))}<small> sn</small>`;
  else s = `${o.r}<small>${a.test ? " tekrar" : " / " + a.m + (a.son ? "+" : "")}</small>`;
  const e = $("#osay"); if (z || e.dataset.v !== s) { e.dataset.v = s; e.innerHTML = s; if (o.faz === "calis" && !z && !sureli(a)) { e.classList.remove("vur"); void e.offsetWidth; e.classList.add("vur"); } }
}
function oyunAdim(dt) {
  const o = oyun; if (!o || o.bitti || o.dur) { if (o && o.dur && gos) gos.elle = true; return; }
  const a = A(), h = H[a.id]; o.t += dt;
  if (o.faz === "calis") {
    gos.t = o.t * hiz(a);
    if (sureli(a)) {
      const k = Math.ceil(a.m - o.t);
      if (acik(a)) { const v = Math.floor(o.t / 15); if (v !== o.son) { o.son = v; if (v > 0) de(v * 15 + " saniye"); } }
      else { if (k !== o.son) { o.son = k; if (k === Math.round(a.m / 2) && a.m >= 16) de("Yarısı bitti"); else if (k <= 3 && k > 0) de(String(k)); } if (o.t >= a.m) return setBitti(); }
    } else {
      const r = Math.floor(gos.t / tekrarS(a.id, tpA(a)) + 1e-6);
      if (r !== o.r) { o.r = r; if (acik(a) || r < a.m) de(!acik(a) && r === a.m - 1 ? r + ", son bir" : String(r)); }
      if (!acik(a) && r >= a.m) return setBitti();
    }
  } else {
    if (o.kut && o.t > 4.5) { o.kut = null; if ($("#rozet")) $("#rozet").remove(); koy($("#oyna .sahne"), { id: a.id, ters: a.ters, t: 0 }); bakCiz(0); }
    gos.elle = false; const k = Math.ceil(o.uz - o.t); if (k !== o.son) { o.son = k; if (o.faz === "dinlen" && k === 10 && o.uz > 25) de("Son on saniye"); }
    if (o.t >= o.uz) return fazGir(o.faz === "dinlen" ? "hazir" : "calis");
  }
  sayac();
}
function setBitti() {
  titre(160); const o = oyun, a = A(), v = sureli(a) ? (acik(a) ? Math.floor(o.t) : Math.min(a.m, Math.floor(o.t + .5))) : acik(a) ? o.r : o.t > a.m * tekrarS(a.id, tpA(a)) / hiz(a) * .45 ? a.m : o.r; if (v < 1) return bilgi("Önce en az bir tekrar yap ya da seti atla.");
  o.yap++; if (a.ana) { const on = [...Array(o.k).keys()].reverse().map(i => o.ad[i].id === a.id && o.kay[i]).find(Boolean); o.kay[o.k] = { r: v, kg: a.kg, z: on ? on.z : 1 }; if (!o.kutlanan[a.id] && rekorMu(o.rek[a.id], a.kg, v)) { o.kutlanan[a.id] = 1; o.kut = { id: a.id, kg: a.kg, r: v }; } }
  if (o.k >= o.ad.length - 1) return a.ana ? fazGir("kayit") : oyunBitti(); o.k++; fazGir("dinlen");
}
function git(y) { const o = oyun; o.dur = false; if (y > 0) { if (o.faz === "kayit" || o.k >= o.ad.length - 1) return oyunBitti(); o.k++; } else if (o.t < 3 || o.faz !== "calis") o.k = Math.max(0, o.k - 1); fazGir("hazir"); }
function oyunBitti() {
  const o = oyun; if (!o.yap) { oyunCik(); return bilgi("Hiç set tamamlanmadığı için gün işaretlenmedi."); }
  o.bitti = 1; o.kut = null; N("awake", 0); const G = {}, not = []; let v = 0, L = [];
  for (const k in o.kay) { const a = o.ad[k], x = o.kay[k]; (G[a.id] = G[a.id] || { id: a.id, r: [], k: [], kg: x.kg, z: x.z, m: a.m, top: 0, test: a.test }); const q = G[a.id]; q.r.push(x.r); q.k.push(x.kg); q.kg = x.kg; q.z = x.z; v += x.r * x.kg * (mod(a.id).cift && !a.test ? 2 : 1) * (sureli(a) ? 0 : 1); }
  if (S.log.length + 1 === o.n) {
    if (o.tema === "test") {
      const T = { ...S.p.test }; for (const id in G) { const r = G[id].r[0]; if (id === "sinav") T.P = r; if (id === "dizsinav") T.P = Math.round(r * .6); if (id === "squat") T.S = r; if (id === "plank") T.K = r; if (id === "tekkolrow") T.R = r; if (id === "omuzpres") T.O = r; }
      const e = S.p.test; [["P", "Şınav"], ["R", "Tek kol çekiş"], ["O", "Omuz presi"], ["S", "Çömelme"], ["K", "Plank"]].forEach(([k, ad]) => { if (T[k] !== e[k]) not.push([ad, `${e[k]} → ${T[k]}`]); }); S.p.test = T; S.testler.push({ n: o.n, d: bugun(), ...T });
      for (const k in S.ex) { const e2 = S.ex[k], hh = e2.h; delete S.ex[k]; const y = ex(k); y.h = hh; if (hh.length) Object.assign(y, { kg: Math.max(y.kg, e2.kg), r: e2.kg === y.kg ? Math.max(y.r, e2.r) : y.r, tp: e2.tp }); }
    } else for (const id in G) { if (yasakli(id, o.n)) continue; const q = G[id]; ex(id).kg = q.kg; const t = ilerlet(id, q.r, q.m, q.z, o.n); if (t) not.push([H[id].ad, t]); }
    L = Object.values(G).map(q => ({ id: q.id, r: q.r, kg: q.kg, ...(q.k.some(k => k !== q.kg) ? { k: q.k } : {}) })); if (!L.length) L = o.l.map(x => ({ id: x.id, r: [], kg: 0 }));
    S.log.push({ d: bugun(), t: o.tema, l: L, v, c: o.yap }); delete S.ov[o.n]; surEkle(o);
    if (S.saglik) { const son = Date.now(); N("saglik", JSON.stringify({ id: `shizfit-${bugun()}-${o.n}`, ad: `Shizfit, gün ${o.n}`, bas: son - Math.max(6e4, Math.round(o.sur)), son })); }
  }
  delete S.yarim; kaydet();
  const yg = KIYAFET.findIndex(k => k.g && k.g === S.log.length && k.g > (S.gunRek || 0)); if (yg > 0) dene = yg;
  const Y = Object.values(rekorlar()).filter(x => x.n === o.n && rekorMu(o.rek[x.id], x.kg, x.r));
  de(Y.length ? `Makine gibi! ${Y.length} yeni rekor.` : "Makine gibi! Antrenman tamam."); titre(300);
  $("#katman").innerHTML = `<div id="oyna" style="overflow-y:auto"><div class="sahne" style="flex:0 0 38vh"></div><div class="panel" style="text-align:start;padding-top:20px"><h1>Gün ${o.n} tamam</h1><div class="rakam" style="margin:14px 0 18px"><div><b>${o.yap}</b><span>set</span></div><div><b>${Math.round(v).toLocaleString("tr-TR")}</b><span>kg toplam</span></div><div><b>${100 - o.n}</b><span>gün kaldı</span></div></div>${yg > 0 ? `<div class="kutu" id="yenig" style="margin-bottom:20px"><b>Yeni kıyafet açıldı: ${KIYAFET[yg].ad}</b><br><span class="alt">${KIYAFET[yg].g} günü tamamladın. Shizu üstünde deniyor.</span><button class="btn iki" style="margin-top:10px" data-giy="${yg}">Shizu bunu giysin</button></div>` : ""}${Y.length ? `<h2>Yeni rekorların</h2>${Y.map(x => `<div class="yan2" style="border-bottom:1px solid var(--line)"><span><b>${H[x.id].ad}</b><br><span class="alt">Önceki: ${rekY(o.rek[x.id])}</span></span><b class="iyi">${rekY(x)}</b></div>`).join("")}<div style="height:20px"></div>` : ""}${not.length ? `<h2>${o.tema === "test" ? "Değişimin" : "Bir dahaki hedefin"}</h2>${not.map(([a, t]) => `<div class="yan2" style="border-bottom:1px solid var(--line)"><span><b>${a}</b></span><span class="alt" style="text-align:end">${t}</span></div>`).join("")}` : ""}<button class="btn" style="margin-top:20px" data-son="1">Tamam</button></div></div>`;
  koy($("#oyna .sahne"), { kutla: 1 });
}
/* dolap: kıyafetler Shizu'nun üstünde denenir */
const rgb = c => `rgb(${c.map(v => Math.round(Math.pow(v, .8) * 255)).join(",")})`;
const giyR = k => `<svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true"><path d="M13 22c0-9 5-13 11-13s10 5 10 12z" fill="${rgb(k.s)}"/><path d="M33 20c5 0 9 1.500 10 3-4 .8-8 .8-12-.6z" fill="${rgb(k.s)}"/><path d="M12 27l7-2c2 3 7 3 9 0l7 2 4 8-5 2-1-2v9H14v-9l-1 2-5-2z" fill="${rgb(k.f)}" stroke="${rgb(k.v)}" stroke-width="1.500"/></svg>`;
function dolapAc() {
  dene = acikG(S.giy || 0) ? S.giy || 0 : 0;
  ac(() => { const k = KIYAFET[dene], a = acikG(dene), g = dene === (S.giy || 0); return `<div class="sahne">${kbtn}</div><div class="ic" style="padding-top:18px;padding-bottom:26px"><h1>Dolap</h1><p class="alt" style="margin:2px 0 14px">Yeni şapka ve forma 7, 30 ve 100. günde açılır.</p>
  <div class="dolap">${KIYAFET.map((x, i) => `<button data-dene2="${i}" aria-pressed="${i === dene}">${giyR(x)}<span><b>${x.ad}</b><span class="alt">${acikG(i) ? (i === (S.giy || 0) ? "Üstünde" : "Açık") : x.g + ". gün"}</span></span></button>`).join("")}</div>
  <button class="btn" style="margin-top:14px" data-giy="${dene}" ${!a || g ? "disabled" : ""}>${!a ? `${k.g - enGun()} gün sonra açılır` : g ? "Shizu bunu giyiyor" : "Giy"}</button></div>`; }, e => koy($(".sahne", e), { kay: 1 }));
}
/* ağrı penceresi: antrenmanda da hareket sayfasında da aynı */
let agr = null;
const agriHtml = () => {
  const { id, b, n } = agr, o = oyun && !oyun.bitti ? oyun : null, l = o ? o.ad.slice(o.k) : plan(n, takvim()[n].tema, takvim()[n].g), x = l.find(a => a.id === id), y = x && yerine(x, new Set((o ? o.ad : l).map(a => a.id)), n, b);
  return `<div class="ic" style="padding-top:22px;padding-bottom:22px"><h2>${H[id].ad} ağrıttı</h2><p class="alt" style="margin:6px 0 14px;font-size:15px">Kas yanması normaldir. Keskin, uyuşturan ya da kola, bacağa yayılan ağrıda antrenmanı bırak ve doktora danış.</p>
  <h3 style="margin-bottom:9px">Neresi ağrıdı?</h3>${secim("agb", BOLGE, b)}
  <div class="kutu" style="margin:14px 0">${x ? (y ? `<div class="yan2" style="gap:12px"><span class="alt">Yerine</span><b style="flex:1">${H[y.id].ad}</b>${img(y.id)}</div>` : "Yerine uygun hareket yok, bu antrenmandan çıkarılır.") : "Bugün bu hareketten kalan set yok."}</div>
  <h3 style="margin-bottom:9px">Sadece bugün mü, bundan sonra da mı?</h3><button class="btn" data-agu="0">Sadece bugün çıkar</button><button class="btn iki" style="margin-top:10px" data-agu="1">Bundan sonra da çıkar</button>
  ${o ? `<button class="btn cizgili kotu" style="margin-top:10px" data-agbirak="1">Antrenmanı bırak</button>` : ""}<button class="btn cizgili" style="margin-top:10px" data-agk="1">Vazgeç</button></div>`;
};
function agriCiz() {
  if (!oyun) return yTaze(); const e = $("#agri"); if (e) return void ($(".yaprak", e).innerHTML = agriHtml());
  const d = document.createElement("div"); d.className = "ortu"; d.id = "agri"; d.innerHTML = `<div class="yaprak" role="dialog" aria-modal="true">${agriHtml()}</div>`; $("#oyna").append(d);
}
/* kalan setleri yerine gelen harekete çevir; yapılmış setlere dokunma */
function agriUygula(kalici) {
  const { id, b, n } = agr, o = oyun; agr = null;
  const kalan = o ? o.ad.slice(o.k) : [], bu = kalan.filter(a => a.id === id), ana = bu.find(a => !a.isin) || bu[0], y = ana && yerine(ana, new Set(o.ad.map(a => a.id)), n, b);
  if (kalici) (S.yasak = S.yasak || {})[id] = b; else { if (!S.yasakG || S.yasakG.n !== n) S.yasakG = { n, L: {} }; S.yasakG.L[id] = b; }
  if (!o) { kaydet(); kapa(); return bilgi(kalici ? "Programdan çıkarıldı. Ayarlar'dan geri ekleyebilirsin." : "Sadece bugün için çıkarıldı."); }
  $("#agri").remove(); o.dur = false;
  if (bu.length) {
    const si = [...new Set(bu.map(a => a.si))], yeni = []; let sira = 0;
    if (y) { const u = uret(yeni), x = { ...y, s: ana.sn ? ana.top : si.length, yon: undefined }; if (ana.isin) u.ek(x, 0, false); else if (!ana.sn) for (let s = 0; s < x.s; s++) u.set(x, s); else si.forEach(s => u.set(x, s)); }
    const ilk = kalan.indexOf(bu[0]), son = []; kalan.forEach((a, i) => { if (a.id !== id) son.push(a); else if (ana.sn && !ana.isin) { const z = yeni[sira++]; if (z) son.push(z); } else if (i === ilk) son.push(...yeni); });
    o.ad = [...o.ad.slice(0, o.k), ...son]; o.l = o.l.map(x => x.id === id && !o.ad.slice(0, o.k).some(a => a.id === id) ? (y ? { ...x, id: y.id, m: y.m, kg: y.kg } : null) : x).filter(Boolean);
  }
  kaydet(); bilgi(y ? `Yerine ${H[y.id].ad} geldi.` : "Hareket çıkarıldı.");
  if (o.k >= o.ad.length) return o.yap ? oyunBitti() : oyunCik(); fazGir(o.faz === "kayit" ? "kayit" : "hazir");
}
function oyunCik() { N("awake", 0); N("dinlen", "0|"); sus(); oyun = null; dene = -1; $("#katman").innerHTML = ""; ciz(true); }
const soru = (b, m, e, f) => ac(`<div class="ic" style="padding-top:20px;padding-bottom:20px"><h2>${b}</h2><p style="margin:8px 0 18px">${m}</p><button class="btn" id="evet">${e}</button><button class="btn cizgili" style="margin-top:10px" data-kapat="1">Vazgeç</button></div>`, () => $("#evet").onclick = f);
function cikSor() { if (oyun.bitti) return oyunCik(); oyun.dur = true; dugme(); sus(); dinBildir();
  const d = document.createElement("div"); d.className = "ortu"; d.id = "ciksor"; d.innerHTML = `<div class="yaprak"><div class="ic" style="padding-top:24px;padding-bottom:24px"><h2>Antrenmandan çıkılsın mı?</h2><p style="margin:8px 0 18px">${oyun.yap ? "Setlerin saklanır, bugün kaldığın yerden devam edebilirsin." : "Henüz tamamlanan set yok."}</p><button class="btn" data-odevam="1">Devam et</button><button class="btn cizgili" style="margin-top:10px" data-ocik="1">${oyun.yap ? "Çık, sonra devam ederim" : "Çık"}</button>${oyun.yap ? `<button class="btn cizgili kotu" style="margin-top:10px" data-osil="1">Kaydı sil ve çık</button>` : ""}</div></div>`; $("#oyna").append(d); }

/* ---------- Olaylar ---------- */
const E = {
  git: v => { sekme = v; ciz(true); }, gun: v => gunAc(+v), har: v => hareketAc(v), kapat: kapa,
  fil: v => { filtre = v; ciz(); const c = $(`.cip[aria-pressed=true]`); if (c) c.scrollIntoView({ inline: "center", block: "nearest" }); },
  ac: v => { const h = S.hafta[v]; if (h.on && S.hafta.filter(x => x.on).length === 1) return bilgi("En az bir gün açık kalmalı."); h.on = h.on ? 0 : 1; kaydet(); ciz(); },
  esit: () => { const t = S.hafta.find(h => h.on).t; S.hafta.forEach(h => h.t = t); kaydet(); ciz(); bilgi("Tüm günler " + t + " oldu."); },
  sesac: () => { S.ses = S.ses ? 0 : 1; kaydet(); ciz(); }, g3: v => { S.g3 = +v; yavas = olcum = 0; hizO = .016; kaydet(); ciz(); }, dink: v => { S.dinK = +v; kaydet(); ciz(); }, prof: () => { sihirbaz(0); sih.saat0 = sih.saat; },
  dene: () => { N("test"); bilgi("Bildirim gönderildi. Görünmüyorsa izinleri kontrol et."); }, izin: () => N("perm"),
  guv: () => ac(`<div class="yb"><h1>Güvenlik</h1>${kbtn}</div><div class="ic guv" style="padding-top:14px;padding-bottom:28px">${GUVEN}</div>`),
  yedek: () => {
    const m = yedekMetni(), ad = `shizfit-yedek-${bugun()}.json`; if (APK) return N("yedek", ad + "|" + m);
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([m], { type: "application/json" })); a.download = ad; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); window.onYedekOldu(true);
  },
  yukle: () => { if (APK) return N("yukle"); const i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json"; i.onchange = () => i.files[0] && i.files[0].text().then(window.onYedek); i.click(); },
  gerial: () => soru("Son gün geri alınsın mı?", `Gün ${S.log.length} yeniden yapılacak olarak işaretlenir.`, "Geri al", () => { S.log.pop(); kaydet(); kapa(); }),
  sifirla: () => soru("Program baştan başlasın mı?", "Tamamlanan günler silinir. Kilo ve tekrar hedeflerin, saatlerin kalır.", "Baştan başla", () => { S.gunRek = enGun(); S.log = []; S.ov = {}; delete S.yarim; kaydet(); sekme = "bugun"; kapa(); }),
  d: v => { const [i, k, y] = v.split(","), x = duz.l[i], h = H[x.id], sn = h.tur === "sure" || x.sn, a = k === "s" ? 1 : sn ? 5 : h.tpd === 2 ? 2 : 1; x[k] = sinir(x[k] + a * y, k === "s" ? 1 : sn ? 5 : a, k === "s" ? 8 : 180); duzKay(); yTaze(); },
  sil: i => { duz.l.splice(i, 1); duzKay(); yTaze(); },
  degis: i => { duz.i = +i; const id = duz.l[i].id, v = new Set(duz.l.map(x => x.id)), p = [...new Set([...patOf(id), ...Object.keys(H).filter(k => H[k].grup === H[id].grup)])]; hSec("Yerine ne gelsin?", p.filter(k => !v.has(k) && mod(k).var && !(H[k].bel && S.p.bel >= H[k].bel)), "sdeg"); },
  sdeg: k => { const e = duz.l[duz.i], y = yeniK(k); y.s = e.s; duz.l[duz.i] = y; duzKay(); kapa(); },
  ekle: () => hSec("Hareket ekle", Object.keys(H).filter(k => mod(k).var && !duz.l.some(x => x.id === k)), "sekl"),
  sekl: k => { duz.l.push(yeniK(k)); duzKay(); kapa(); },
  hepsi: () => { S.tOz[duz.tema] = duz.l.map(x => ({ id: x.id, s: x.s })); S.hafta.forEach(h => { if (h.tema === duz.tema) delete h.l; }); delete S.ov[duz.n]; kaydet(); bilgi(`Tüm ${temaAd(duz.tema)} günleri güncellendi.`); },
  varsay: () => { delete S.ov[duz.n]; delete S.tOz[duz.tema]; delete S.hafta[duz.g].l; duz.l = plan(duz.n, duz.tema, duz.g); kaydet(); yTaze(); },
  hr: v => { const [id, y] = v.split(","), h = H[id], a = h.tur === "sure" ? 5 : h.tpd === 2 ? 2 : 1; ex(id).r = sinir(ex(id).r + a * y, a, h.tur === "sure" ? 180 : 60); kaydet(); yTaze(); },
  htp: v => { const [id, t] = v.split(","); ex(id).tp = +t; kaydet(); yTaze(); },
  hk: v => { const [id, k] = v.split(","); ex(id).kg = +k; kaydet(); yTaze(); },
  shedef: v => { sih.p.hedef = v; yTaze(); }, sbel: v => { sih.p.bel = +v; yTaze(); }, sgun: v => { sih.p.gun = +v; yTaze(); }, sprog: v => { sih.p.prog = v; yTaze(); },
  sbol: v => { const B = sih.p.bol; sih.p.bol = BOL.filter(b => b === v ? !B.includes(b) : B.includes(b)); yTaze(); },
  haftam: () => haftaAc(), bolsec: () => { E.prof(); sih.a = sih.bas = 4; yCiz(); },
  gsec: v => { gs = +v; ac(gunSecHtml); },
  gb: v => { const h = HF()[gs], R = h.on ? bolgeler(h.tema) : [], Y = BOL.filter(b => b === v ? !R.includes(b) : R.includes(b)); if (Y.length > 3) return bilgi("Bir güne en fazla üç bölge sığar."); const k = Y.length ? Y.join("_") : "top"; temaKur(k); Object.assign(h, { on: 1, tema: k }); delete h.l; gunKay(); },
  gt: v => { const w = HF(), h = w[gs]; if (v === "bos") { if (h.on && w.filter(x => x.on).length === 1) return bilgi("En az bir gün açık kalmalı."); h.on = 0; } else Object.assign(h, { on: 1, tema: v }); delete h.l; gunKay(); },
  gkendi: () => { S.hafta[gs].l = oneri(gs).map(x => ({ id: x.id, s: x.s })); gunKay(); }, gpro: () => { delete S.hafta[gs].l; gunKay(); },
  gset: v => { const [j, y] = v.split(","), x = S.hafta[gs].l[j]; x.s = sinir(x.s + +y, 1, 8); gunKay(); }, gyuk: j => { const l = S.hafta[gs].l; l.splice(j - 1, 0, l.splice(j, 1)[0]); gunKay(); },
  gsil: j => { const l = S.hafta[gs].l; if (l.length === 1) return bilgi("En az bir hareket kalmalı."); l.splice(j, 1); gunKay(); },
  gekle: () => { const b = bolgeler(S.hafta[gs].tema)[0]; pf = b ? TEMA[b].grup : gr[0]; ac(secHtml); }, pf: v => { pf = v; yTaze(); const c = $(".yaprak .cip[aria-pressed=true]"); if (c) c.scrollIntoView({ inline: "center", block: "nearest" }); },
  pk: v => { const l = S.hafta[gs].l, j = l.findIndex(x => x.id === v); if (j < 0) { if (l.length >= 12) return bilgi("Bir güne en fazla 12 hareket sığar."); l.push({ id: v, s: 3 }); } else if (l.length === 1) return bilgi("En az bir hareket kalmalı."); else l.splice(j, 1); gunKay(); }, ssure: v => { sih.p.sure = +v; yTaze(); }, tkg: v => { sih.p.test.kg = +v; yTaze(); },
  dad: v => { const [i, a] = v.split(","); sih.p.dam[i].ad = +a; yTaze(); }, dsil: i => { sih.p.dam.splice(i, 1); yTaze(); },
  dekle: () => { const D = sih.p.dam; D.push({ kg: D.length ? Math.max(...D.map(d => d.kg)) + 2.5 : 5, ad: 1 }); yTaze(); },
  sih: v => { const [k, y] = v.split(","); if (k.startsWith("kg")) { const d = sih.p.dam[k.slice(2)], e = d.kg; d.kg = sinir(d.kg + (d.kg + (y < 0 ? -.1 : 0) < 10 ? .5 : 1) * y, .5, 60); if (sih.p.test.kg === e) sih.p.test.kg = d.kg; } else sih.p.test[k] = sinir(sih.p.test[k] + (k === "K" ? 5 : 1) * y, k === "K" ? 5 : 0, k === "K" ? 300 : 150); yTaze(); },
  sile: () => { if (sih.a === 1 && sih.p.dam.length && !sih.p.dam.some(d => d.kg === sih.p.test.kg)) sih.p.test.kg = sih.p.dam[0].kg; if (sih.a === 5) return sihBitir(); if (sih.a === 4 && sih.p.prog === "bolge" && !sih.p.bol.length) return bilgi("En az bir bölge seç."); sih.a++; yCiz(); }, sgeri: () => { if (sih.a > sih.bas) { sih.a--; yCiz(); } else { sih = null; kapa(); } },
  basla: (v, e) => oyunBas(+v, e.dataset.tema, +e.dataset.g),
  ayarla: (v, e) => ayarAc(+v, e.dataset.tema, +e.dataset.g), ayd: v => ayarYaz(ay.dk + +v, 1),
  aybas: () => { const k = $("#aydk").value; ayarYaz(+k, 1); S.ayarDk = ay.dk; const { n, tema, g, r } = ay; ay = null; oyunBas(n, tema, g, null, r); },
  bak: (v, e) => { gos.odak = ""; $$("[data-yakin]").forEach(b => b.setAttribute("aria-pressed", "false")); $$("#bakis button").forEach(b => b.setAttribute("aria-pressed", b === e)); bakCiz(+v); },
  widget: () => { if (!N("widget")) bilgi("Ana ekranda boş yere basılı tut, Widget'lar içinden Shizfit'i seç."); },
  dil: v => { if (v === DIL) return; try { localStorage.setItem("dil", v); } catch (e) {} N("dil", v); location.reload(); },
  dolap: () => dolapAc(), dene2: v => { dene = +v; yTaze(); }, giy: v => { S.giy = +v; kaydet(); if (oyun) { dene = -1; const b = $("#yenig"); if (b) b.innerHTML = "<b>Shizu yeni kıyafetini giydi.</b>"; return; } yTaze(); bilgi(KIYAFET[v].ad + " giyildi."); },
  bakgit: () => { E.bak("2", $("#bakis [data-bak='2']")); $(".yaprak").scrollTo({ top: 0, behavior: "smooth" }); },
  yakin: (v, e) => {
    if (!oyun && gos.bak) E.bak("0", $("#bakis button"));
    const ac = e.getAttribute("aria-pressed") !== "true"; $$("[data-yakin]").forEach(b => b.setAttribute("aria-pressed", "false")); e.setAttribute("aria-pressed", ac);
    if (!ac) gos.odak = ""; else yakinAc(oyun ? A().id : gos.id, +v, oyun ? 6 : 0);
    if (!oyun && ac) $(".yaprak").scrollTo({ top: 0, behavior: "smooth" });
  },
  agri: v => {
    const o = oyun, id = o ? (o.faz === "kayit" ? A() : o.faz === "dinlen" && o.k ? o.ad[o.k - 1] : A()).id : v; agr = { id, b: "baska", n: S.log.length + 1 };
    if (o) { o.dur = true; o.kut = null; dugme(); sus(); dinBildir(); agriCiz(); } else ac(agriHtml);
  },
  agb: v => { agr.b = v; agriCiz(); }, agu: v => agriUygula(+v), agbirak: () => { $("#agri").remove(); if (oyun.yap) oyunBitti(); else oyunCik(); }, agk: () => { agr = null; if (!oyun) return kapa(); $("#agri").remove(); oyun.dur = false; gos.elle = oyun.faz === "calis"; dugme(); dinBildir(); },
  yasakkal: id => { if (S.yasak) delete S.yasak[id]; if (S.yasakG) delete S.yasakG.L[id]; kaydet(); if (yig.length) yTaze(); else ciz(); bilgi(H[id].ad + " geri eklendi."); },
  tumrek: () => { tumRek = 1; ciz(); },
  saglik: () => {
    const d = N("saglikdurum"); if (S.saglik && d === "acik") S.saglik = 0; else if (d === "acik") S.saglik = 1; else return void N("saglikizin");
    kaydet(); ciz();
  },
  dinu: () => { S.dinU = S.dinU === 0 ? 1 : 0; kaydet(); ciz(); },
  oana: () => { const o = oyun; if (o.dur) return E.odur(); if (o.faz === "hazir") fazGir("calis"); else if (o.faz === "calis") setBitti(); else if (o.faz === "dinlen") fazGir("hazir"); else oyunBitti(); },
  kr: y => { const x = oyun.kay[oyun.kk], a = oyun.ad[oyun.kk]; x.r = Math.max(0, x.r + (sureli(a) ? 5 : 1) * y); kayitCiz(); yarimYaz(); }, kz: v => { oyun.kay[oyun.kk].z = +v; kayitCiz(); yarimYaz(); },
  kk: v => { const x = oyun.kay[oyun.kk], id = oyun.ad[oyun.kk].id; x.kg = +v; oyun.ad.forEach((a, i) => { if (i > oyun.kk && a.id === id) a.kg = +v; }); kayitCiz(); yarimYaz(); },
  cik: cikSor, ocik: oyunCik, osil: () => { delete S.yarim; kaydet(); oyunCik(); }, surdur: () => { const y = yarim(); y && oyunBas(y.n, y.tema, 0, y); }, son: oyunCik, odevam: () => { $("#ciksor").remove(); oyun.dur = false; dinBildir(); gos.elle = oyun.faz === "calis"; dugme(); },
  odur: () => { oyun.dur = !oyun.dur; if (oyun.dur) sus(); dugme(); dinBildir(); }, oileri: () => git(1), ogeri: () => git(-1),
  oses: (v, e) => { S.ses = S.ses ? 0 : 1; if (!S.ses) sus(); kaydet(); e.innerHTML = S.ses ? ik.ses : ik.sus; }
};
$("#app").addEventListener("click", e => {
  if (e.target.classList.contains("ortu") && yig.length && (!sih || yig.length > 1)) return kapa();
  const b = e.target.closest("button"); if (!b) return;
  for (const k in b.dataset) if (E[k] && k !== "tema" && k !== "g") { E[k](b.dataset[k], b); break; }
});
$("#app").addEventListener("input", e => { if (e.target.id === "aydk" && +e.target.value >= 5) ayarYaz(+e.target.value); });
$("#app").addEventListener("change", e => {
  const t = e.target; if (t.id === "aydk") return ayarYaz(+t.value, 1); if (t.id === "ssaat") { if (t.value) sih.saat = t.value; return; } if (t.dataset.saat && t.value) { S.hafta[t.dataset.saat].t = t.value; kaydet(); if (APK) bilgi(GUN[t.dataset.saat] + " " + t.value + " için hatırlatma kuruldu."); }
});
window.onGeri = () => { if (oyun) { if ($("#agri")) E.agk(); else if ($("#ciksor")) E.odevam(); else cikSor(); } else if (sih && yig.length < 2) { if (sih.a || !sih.ilk) E.sgeri(); else N("exit"); } else if (yig.length) kapa(); else if (sekme !== "bugun") E.git("bugun"); else N("exit"); };
window.onSaglikIzin = v => { if (v) { S.saglik = 1; kaydet(); } else bilgi("İzin verilmedi. Telefonun ayarlarında Health Connect'ten açabilirsin."); if (sekme === "hafta" && !oyun && !yig.length) ciz(); };
window.onSaglik = v => bilgi(v ? "Antrenman Health Connect'e eklendi." : "Antrenman Health Connect'e eklenemedi.");
window.onIzin = () => { if (sekme === "hafta" && !oyun && !yig.length) ciz(); };
let gunu = bugun(), gizli = 0;
document.addEventListener("visibilitychange", () => {
  const o = oyun, din = o && !o.bitti && !o.dur && o.faz === "dinlen"; // dinlenme ekran kapalıyken de sürer
  if (document.hidden) { if (din) gizli = Date.now(); else if (o && !o.bitti && !o.dur) { o.dur = true; dugme(); sus(); } }
  else if (gizli) { if (din) { o.t += (Date.now() - gizli) / 1000; sayac(); } gizli = 0; }
  else if (gunu !== bugun()) { gunu = bugun(); if (!oyun && !yig.length) ciz(); } });

ciz(); if (!S.hazir) sihirbaz(1); else kur();
requestAnimationFrame(dongu);
}
