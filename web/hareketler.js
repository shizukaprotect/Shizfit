/* Hareket kitaplığı: duruş kareleri + Türkçe anlatım */
"use strict";
const F = fill, X = Object.assign;
/* temel duruşlar */
const SIRT = { p: [0, .15], a: 180, h: 168, fR: [.48, .07, .11], tR: [0, 1], hR: [.02, .06, .31], eR: [.1, -.3, 1] };
/* köprü: omuz, kalça ve diz tek çizgi */
const KPR = X({}, SIRT, { fR: [.41, .07, .11] }), KPU = X({}, KPR, { p: [-.025, .294], a: 200.5, h: 168 });
const MASA = { p: [0, .15], a: 180, h: 168, fR: [.36, .53, .10], tR: [.35, 0], hR: [.02, .06, .31], eR: [.1, -.3, 1] };
const DORT = { p: [0, .44], a: 11, h: 11, fR: [-.36, .155, .10], tR: [0, 0], hR: [.41, .06, .21], eR: [-1, .2, .2] };
const YUZ = { p: [0, .15], a: 1, h: 12, fR: [-.70, .11, .09], tR: [1, 0] };

/* eller kulak arkasında, dirsekler açık: elin yeri başın o anki duruşundan bulunur */
const ense = o => { const q = fill(o), J = Sahne.prototype.iskelet(q), A = V.add, X = V.mul; for (const [s, g] of [["R", 1], ["L", -1]]) { q["h" + s] = A(A(A(J.hd, X(J.Sh, .185 * g)), X(J.Fh, .015)), X(J.H, -.03)); q["e" + s] = A(X(J.Sh, g), A(X(J.H, .5), X(J.Fh, -.25))); } q.mR = q.mL = 5; return q; };

/* karelerden döngü: [an, duruş] */
const tek = (...f) => f.map(([t, o]) => [t, F(o)]);
/* bir sağ bir sol tekrar */
const cift = (dur, ...f) => { const a = tek(...f); return a.concat(a.slice(1).map(([t, q]) => [t + dur, mirror(q)])); };
const nefesli = (o, d) => { const a = F(o), b = F(X({}, o, d)); return [[0, a], [2, b], [4, a]]; };

/* tur: "tekrar" | "sure" ; baz/adim: 1. seviye değeri ve seviye başına artış ; set: seviyelere göre
   tpd: döngü başına tekrar ; yonlu: setler sağ-sol dönüşümlü */
const H = {
  vakum: {
    ad: "Karın vakumu", en: "Stomach vacuum", grup: "Karın çukuru", tur: "tekrar", baz: 5, adim: 1, set: [2, 2, 3, 3, 3], dur: 9,
    kare: (() => { const s = { hR: [.06, .84, .21], eR: [-.4, 0, 1], a: 87, mR: 6 }; return tek([0, X({}, s, { y: -.15 })], [2.2, X({}, s, { y: -.25, a: 90 })], [4.2, X({}, s, { y: 1, a: 85 })], [7.2, X({}, s, { y: 1, a: 85 })], [9, X({}, s, { y: -.15 })]); })(),
    cam: { yaw: 52, pitch: 6, t: [0, .87, 0], h: 2.15, w: 1.2 }, mus: { derin: 1, alt: .45 },
    kas: ["Derin karın (transversus)", "Karın çukuru"],
    iyi: "Karnı içeriden saran derin kası çalıştırır. Karın çukurunu toparlamaya ve beli destekleyen korse etkisine yardımcı olur.",
    adim_: ["Dik dur, ellerini beline koy.", "Burnundan nefes al, karnın genişlesin.", "Ağzından tüm nefesi boşalt.", "Göbeğini omurgana doğru çek, 3 saniye tut, bırak."],
    puf: ["Göğsünü şişirme, sadece göbek içeri gitsin.", "Omuzların gevşek kalsın.", "Aç karnına yapmak daha rahattır."],
    hata: "Nefesi zorla uzun tutmak. Başın dönerse hemen bırak.", dikkat: "Hamilelikte ve kontrolsüz tansiyonda yapma.", ses: "Nefesi boşalt, göbeği içeri çek"
  },
  pelvik: {
    ad: "Pelvik tilt", en: "Pelvic tilt", grup: "Bel rahatlatma", tur: "tekrar", baz: 8, adim: 1, set: [2, 2, 2, 3, 3], dur: 5,
    kare: tek([0, X({}, SIRT, { b: .10 })], [1.7, X({}, SIRT, { b: -.05, y: .6, p: [.01, .165], a: 182 })], [3.5, X({}, SIRT, { b: -.05, y: .6, p: [.01, .165], a: 182 })], [5, X({}, SIRT, { b: .10 })]),
    cam: { yaw: 14, pitch: 10, t: [-.12, .24, 0], h: .95, w: 1.75 }, mus: { alt: 1, derin: .7, bel: .5 },
    kas: ["Alt karın", "Derin karın", "Bel"],
    iyi: "Bel çukurunu nazikçe hareket ettirir. Sabah tutukluğunda ve uzun oturma sonrası beli gevşetmeye yardımcı olur.",
    adim_: ["Sırtüstü uzan, dizlerini bük.", "Nefes verirken bel boşluğunu mindere bastır.", "2 saniye tut.", "Nefes alırken yavaşça bırak."],
    puf: ["Hareketi kalçayı kaldırarak değil, karnı kasarak yap.", "Belinle minder arasındaki boşluğu kapatmayı düşün.", "Çenen ve omuzların gevşek kalsın."],
    hata: "Ayaklarla itip kalçayı havaya kaldırmak.", dikkat: "", ses: "Belini mindere bastır"
  },
  kedi: {
    ad: "Kedi deve", en: "Cat-cow", grup: "Bel rahatlatma", tur: "tekrar", baz: 8, adim: 1, set: [2, 2, 2, 2, 2], dur: 6,
    kare: tek([0, X({}, DORT, { b: .15, h: 72 })], [2.6, X({}, DORT, { b: -.20, h: -42, y: .6 })], [3.2, X({}, DORT, { b: -.20, h: -42, y: .6 })], [5.6, X({}, DORT, { b: .15, h: 72 })], [6, X({}, DORT, { b: .15, h: 72 })]),
    cam: { yaw: 22, pitch: 12, t: [.12, .38, 0], h: 1.1, w: 1.55 }, mus: { bel: 1, sirt: .8, derin: .4 },
    kas: ["Bel", "Sırt", "Derin karın"],
    iyi: "Omurgayı baştan sona hareket ettirir. Bel ve sırt sertliğinde rahatlama sağlayabilir, ısınma için idealdir.",
    adim_: ["Eller omuz, dizler kalça altında dört ayak dur.", "Nefes verirken sırtını kedi gibi yuvarla.", "Nefes alırken göğsünü öne aç, karnını yavaşça sarkıt.", "Nefesinle aynı ritimde devam et."],
    puf: ["Hareketi kuyruk sokumundan başlat.", "Ağrısız aralıkta kal, sonuna kadar zorlama.", "Dirseklerini kilitleme."],
    hata: "Hareketi hızlı yapmak ve boynu sertçe geriye atmak.", dikkat: "", ses: "Sırtını yuvarla, sonra aç"
  },
  kuskopek: {
    ad: "Kuş köpek", en: "Bird dog", grup: "Kalça ve bel", tur: "tekrar", baz: 8, adim: 2, set: [2, 2, 3, 3, 3], dur: 10, tpd: 2,
    kare: cift(5, [0, DORT], [1.5, X({}, fill(DORT), { hR: [.955, .57, .20], eR: [0, -1, .3], fL: [-.71, .50, -.09], tL: [.35, 0] })], [3.5, X({}, fill(DORT), { hR: [.955, .57, .20], eR: [0, -1, .3], fL: [-.71, .50, -.09], tL: [.35, 0] })], [5, DORT]),
    cam: { yaw: 24, pitch: 13, t: [.10, .38, 0], h: 1.15, w: 2.05 }, mus: { bel: 1, kalca: .9, derin: .6, sirt: .4 },
    kas: ["Bel", "Kalça", "Derin karın"],
    iyi: "Beli bükmeden güçlendirir. Bel ağrısı programlarında en sık yer alan denge ve dayanıklılık hareketlerindendir.",
    adim_: ["Dört ayak dur, karnını hafifçe sık.", "Karşı kol ve bacağı aynı anda uzat.", "2 saniye dengede kal.", "Yavaşça topla, diğer tarafa geç."],
    puf: ["Belinde bir bardak su var gibi düşün, dökme.", "Bacağı yukarı değil, geriye uzat.", "Bakışın yerde, boynun uzun."],
    hata: "Bacağı fazla kaldırıp beli çukurlaştırmak.", dikkat: "", ses: "Karşı kol ve bacağı uzat"
  },
  olubocek: {
    ad: "Ölü böcek", en: "Dead bug", grup: "Karın çukuru", tur: "tekrar", baz: 6, adim: 2, set: [2, 2, 3, 3, 3], dur: 9, tpd: 2,
    kare: (() => { const s = fill(X({}, MASA, { hR: [-.42, .672, .19], eR: [1, 0, .4], y: .3 })), u = X({}, s, { hR: [-.945, .23, .21], eR: [0, 1, .4], fL: [.705, .23, -.09], tL: [.2, 0] }); return cift(4.5, [0, s], [1.9, u], [2.6, u], [4.5, s]); })(),
    cam: { yaw: 16, pitch: 12, t: [-.10, .33, 0], h: 1.05, w: 2.05 }, mus: { derin: 1, alt: .8, ust: .4 },
    kas: ["Derin karın", "Alt karın"],
    iyi: "Kol ve bacak hareket ederken beli sabit tutmayı öğretir. Karın çukurunu ve alt karnı bele yük bindirmeden çalıştırır.",
    adim_: ["Sırtüstü yat, kollar tavana, dizler 90 derece.", "Belini mindere yapıştır.", "Nefes verirken karşı kol ve bacağı uzat.", "Topla, diğer tarafa geç."],
    puf: ["Belin minderden ayrılıyorsa bacağı daha yukarıda tut.", "Ne kadar yavaş, o kadar etkili.", "Uzatırken nefes ver."],
    hata: "Belin kavislenip minderden kalkması.", dikkat: "", ses: "Belin minderde, karşı kol bacak uzasın"
  },
  kopru: {
    ad: "Köprü", en: "Glute bridge", grup: "Kalça ve bel", tur: "tekrar", baz: 10, adim: 2, set: [2, 3, 3, 3, 3], dur: 5,
    kare: tek([0, KPR], [1.6, KPU], [3.2, KPU], [5, KPR]),
    cam: { yaw: 20, pitch: 10, t: [-.12, .28, 0], h: 1.0, w: 1.75 }, mus: { kalca: 1, arka: .8, bel: .6 },
    kas: ["Kalça", "Arka bacak", "Bel"],
    iyi: "Uzun oturmayla zayıflayan kalçayı uyandırır. Güçlü kalça, belin taşıdığı yükü azaltmaya yardımcı olur.",
    adim_: ["Sırtüstü uzan, dizler bükük, ayaklar kalça genişliğinde.", "Topuklarından iterek kalçanı kaldır.", "Üstte kalçanı sık, 2 saniye tut.", "Omur omur aşağı in."],
    puf: ["Omuz, kalça, diz tek çizgi olsun.", "Yük topuklarda, dizler dışa açılmasın.", "Üstte kaburgalarını aşağıda tut."],
    hata: "Kalçayı çok yükseltip beli bükmek.", dikkat: "", ses: "Kalçanı kaldır ve sık"
  },
  plank: {
    ad: "Plank", en: "Forearm plank", grup: "Karın kası", tur: "sure", baz: 15, adim: 8, set: [2, 3, 3, 3, 3], dur: 4,
    kare: nefesli({ p: [.007, .267], a: 8.6, h: 2, fR: [-.70, .16, .09], tR: [0, 0], hR: [.66, .06, .20], eR: [-1, -1, .1], y: .3 }, { y: .45 }),
    cam: { yaw: 28, pitch: 12, t: [.0, .24, 0], h: 1.0, w: 1.95 }, mus: { ust: 1, derin: 1, alt: .7, omuz: .4 },
    kas: ["Tüm karın", "Derin karın", "Omuz"],
    iyi: "Karın duvarını bütün olarak çalıştırır. Gövde dayanıklılığını artırarak beli korumaya yardımcı olur.",
    adim_: ["Dirsekler omuzların tam altında olsun.", "Ayak parmaklarında yüksel, gövden düz çizgi.", "Kalçanı ve karnını sık.", "Süre boyunca sakin nefes al."],
    puf: ["Dirsekleri ayaklarına doğru çekiyormuş gibi yap.", "Zorlanırsan dizlerini yere koy.", "Kısa ve düzgün, uzun ve bozuktan iyidir."],
    hata: "Kalçanın düşmesi. Bel sızlıyorsa seti bitir.", dikkat: "", ses: "Gövden düz, nefes almaya devam"
  },
  yanplank: {
    ad: "Yan plank", en: "Side plank", grup: "Yan karın", tur: "sure", baz: 10, adim: 6, set: [2, 2, 4, 4, 4], dur: 4, yonlu: 1,
    kare: nefesli({ p: [.02, .385], a: 18, h: 15, rp: -90, rc: -90, fL: [-.66, .10, .02], fR: [-.665, .222, -.01], tL: [0, 0], tR: [0, 0], kL: [0, 0, 1], kR: [0, 0, 1], hL: [.42, .06, .26], eL: [0, -1, -1], hR: [.09, .57, .10], eR: [.3, 1, -.2], mR: 6, mL: 0 }, { p: [.02, .397], a: 17 }),
    cam: { yaw: 8, pitch: 10, t: [.0, .36, 0], h: 1.1, w: 1.95 }, mus: { yan: 1, derin: .6, kalca: .5 },
    kas: ["Yan karın (oblik)", "Derin karın", "Kalça yanı"],
    iyi: "Beli yanlardan destekleyen kasları çalıştırır. Bel çevresini sıkılaştırır ve tek taraflı yüklenmelere hazırlar.",
    adim_: ["Yan yat, dirseğin omzunun altında.", "Kalçanı kaldır, baştan ayağa düz çizgi ol.", "Süre boyunca tut.", "Sonraki sette taraf değiştir."],
    puf: ["Zor geliyorsa dizlerini büküp diz üstünde yap.", "Kalçan öne arkaya dönmesin.", "Alttaki omzunu kulağından uzak tut."],
    hata: "Kalçanın mindere doğru sarkması.", dikkat: "Omuz ağrın varsa atla.", ses: "Kalçan yukarıda kalsın"
  },
  mcgill: {
    ad: "McGill mekiği", en: "McGill curl-up", grup: "Karın kası", tur: "tekrar", baz: 6, adim: 2, set: [2, 2, 4, 4, 4], dur: 6, yonlu: 1,
    kare: (() => { const s = X({}, SIRT, { fL: [.71, .08, -.10], tL: [.1, 0], hR: [-.10, .05, .09], eR: [-.2, -.1, 1] }), u = X({}, s, { a: 167, b: -.05, h: 157, y: .3 }); return tek([0, s], [1.4, u], [4.4, u], [6, s]); })(),
    cam: { yaw: 18, pitch: 12, t: [-.05, .24, 0], h: .95, w: 1.9 }, mus: { ust: 1, derin: .5 },
    kas: ["Üst karın", "Derin karın"],
    iyi: "Klasik mekiğin bele daha az yük bindiren hali. Omurga araştırmacısı Stuart McGill'in üç temel hareketinden biridir.",
    adim_: ["Sırtüstü yat, bir diz bükük, diğeri düz.", "Ellerini bel boşluğunun altına koy.", "Baş ve omuzları birkaç santim kaldır.", "3 saniye tut, yavaşça bırak."],
    puf: ["Belinin doğal çukuru bozulmasın.", "Sonraki sette bacakları değiştir.", "Başın ve göğsün tek parça gibi kalksın."],
    hata: "Boynu öne çekmek ve çok yükselmek.", dikkat: "", ses: "Omuzlar hafifçe yukarı, tut"
  },
  dizgogus: {
    ad: "Tek diz göğse", en: "Knee to chest", grup: "Bel rahatlatma", tur: "sure", baz: 20, adim: 2, set: [2, 2, 2, 2, 2], dur: 4, yonlu: 1,
    kare: nefesli(X({}, SIRT, { fR: [.14, .50, .10], tR: [.3, 0], fL: [.71, .08, -.10], tL: [.1, 0], hR: [-.14, .47, .17], hL: [-.14, .47, .03], eR: [.2, .2, 1], eL: [.2, .2, -1], mR: 4 }), { fR: [.08, .52, .10], hR: [-.20, .47, .17], hL: [-.20, .47, .03] }),
    cam: { yaw: 18, pitch: 12, t: [-.05, .30, 0], h: .95, w: 1.9 }, mus: { bel: 1, kalca: .7 },
    kas: ["Bel", "Kalça"],
    iyi: "Bel ve kalça arkasını nazikçe esnetir. Eğilince rahatlayan bel tutukluğunda iyi gelebilir.",
    adim_: ["Sırtüstü uzan.", "Bir dizini iki elinle göğsüne çek.", "Diğer bacak uzun ve gevşek kalsın.", "Sonraki sette bacak değiştir."],
    puf: ["Her nefes verişte bir tık daha yaklaştır.", "Dizinden değil, uyluğunun arkasından da tutabilirsin.", "Başın minderde kalsın."],
    hata: "Zıplatarak çekmek.", dikkat: "Öne eğilmek ağrını bacağa yayıyorsa atla.", ses: "Dizini göğsüne çek, nefes ver"
  },
  cocuk: {
    ad: "Çocuk pozu", en: "Child's pose", grup: "Bel rahatlatma", tur: "sure", baz: 25, adim: 4, set: [2, 2, 2, 2, 2], dur: 4,
    kare: nefesli({ p: [-.22, .29], a: -9, b: -.13, h: -2, fR: [-.30, .11, .12], tR: [1, 0], kR: [1, -.35, .15], hR: [.64, .06, .20], eR: [0, 1, .5] }, { b: -.16, p: [-.235, .285] }),
    cam: { yaw: 28, pitch: 14, t: [.10, .22, 0], h: .9, w: 1.55 }, mus: { bel: 1, sirt: .7 },
    kas: ["Bel", "Sırt", "Kalça"],
    iyi: "Bel ve sırt kaslarını dinlendirir. Güçlendirme hareketlerinden sonra rahatlamak için birebirdir.",
    adim_: ["Dizlerin üzerinde otur.", "Kalçanı topuklarına yaklaştır.", "Kollarını öne uzat, alnını indir.", "Beline doğru derin nefes al."],
    puf: ["Kalça ile topuk arasına yastık koyabilirsin.", "Dizleri açmak karna yer açar.", "Omuzlarını bırak."],
    hata: "Kalçayı zorla topuklara bastırmak.", dikkat: "Diz ağrın varsa atla.", ses: "Gevşe, beline nefes al"
  },
  kobra: {
    ad: "Kobra", en: "Prone press-up", grup: "Bel rahatlatma", tur: "tekrar", baz: 6, adim: 1, set: [2, 2, 2, 2, 2], dur: 6,
    kare: (() => { const s = X({}, YUZ, { hR: [.30, .05, .27], eR: [-1, .8, .3] }), u = X({}, s, { a: 33, b: .13, h: 70 }); return tek([0, s], [2.2, u], [3.8, u], [6, s]); })(),
    cam: { yaw: 24, pitch: 11, t: [.06, .34, 0], h: 1.15, w: 2.0 }, mus: { bel: 1, sirt: .5 },
    kas: ["Bel", "Sırt"],
    iyi: "Uzun oturmanın tersine beli geriye açar. Ayakta durunca rahatlayan bel ağrılarında iyi gelebilir.",
    adim_: ["Yüzüstü yat, eller omuz hizasında.", "Kalçan yerde kalarak göğsünü kaldır.", "Üstte bir nefes al.", "Yavaşça in."],
    puf: ["İlk tekrarlarda alçak kal, sonra yüksel.", "Kollar iter, bel gevşek kalır.", "Omuzlar kulaklardan uzak."],
    hata: "Kalçayı minderden kaldırmak.", dikkat: "Ağrı bacağa yayılıyorsa hemen bırak.", ses: "Göğsünü kaldır, kalçan yerde"
  },
  superman: {
    ad: "Superman", en: "Prone extension", grup: "Kalça ve bel", tur: "tekrar", baz: 6, adim: 2, set: [2, 2, 2, 3, 3], dur: 5,
    kare: (() => { const s = X({}, YUZ, { hR: [.94, .10, .20], eR: [0, -1, .6] }), u = X({}, s, { a: 9, b: .10, h: 18, hR: [.94, .37, .20], fR: [-.69, .29, .09] }); return tek([0, s], [1.4, u], [3.2, u], [5, s]); })(),
    cam: { yaw: 24, pitch: 13, t: [.08, .22, 0], h: 1.0, w: 2.05 }, mus: { bel: 1, kalca: .8, sirt: .7 },
    kas: ["Bel", "Kalça", "Sırt"],
    iyi: "Omurga boyunca uzanan kasları güçlendirir. Kambur duruşa karşı sırtı destekler.",
    adim_: ["Yüzüstü uzan, kollar önde.", "Kol ve bacaklarını birkaç santim kaldır.", "2 saniye tut.", "Yumuşakça indir."],
    puf: ["Yükselmeyi değil, uzamayı düşün.", "Bakışın minderde kalsın.", "Zorsa sadece karşı kol ve bacak kaldır."],
    hata: "Ani ve çok yüksek kaldırmak.", dikkat: "Geriye eğilince belin ağrıyorsa atla.", ses: "Uzayarak kaldır"
  },
  topuk: {
    ad: "Topuk dokunuşu", en: "Toe taps", grup: "Karın çukuru", tur: "tekrar", baz: 10, adim: 2, set: [2, 2, 3, 3, 3], dur: 6, tpd: 2,
    kare: (() => { const s = fill(X({}, MASA, { y: .3 })), u = X({}, s, { fR: [.43, .08, .10], tR: [.2, .4], y: .6 }); return cift(3, [0, s], [1.3, u], [1.6, u], [3, s]); })(),
    cam: { yaw: 16, pitch: 12, t: [-.12, .30, 0], h: 1.0, w: 1.75 }, mus: { alt: 1, derin: .8 },
    kas: ["Alt karın", "Derin karın"],
    iyi: "Alt karnı bele yük bindirmeden çalıştırır. Ölü böcek hareketine hazırlık için idealdir.",
    adim_: ["Sırtüstü yat, dizler 90 derece havada.", "Belini mindere bastır.", "Bir ayağını yavaşça indir, yere dokun.", "Kaldır, diğer ayağa geç."],
    puf: ["Diz açısını bozma, hareket kalçadan gelsin.", "Dokunurken nefes ver.", "Ayağını yere bırakma, sadece dokun."],
    hata: "Ayağı hızla düşürmek.", dikkat: "", ses: "Yavaşça indir, dokun, kaldır"
  },
  hollow: {
    ad: "Hollow tutuş", en: "Hollow hold", grup: "Karın çukuru", tur: "sure", baz: 10, adim: 5, set: [2, 2, 3, 3, 3], dur: 4, zor: 2, kolay: "topuk",
    kare: nefesli({ p: [0, .145], a: 164, b: -.07, h: 152, fR: [.695, .295, .08], tR: [.7, 0], hR: [-.86, .43, .20], eR: [0, -.6, 1], y: .5, mR: 8 }, { a: 163, fR: [.70, .28, .08], y: .7 }),
    cam: { yaw: 18, pitch: 12, t: [-.10, .28, 0], h: 1.0, w: 2.25 }, mus: { derin: 1, alt: 1, ust: .8 },
    kas: ["Derin karın", "Alt karın", "Üst karın"],
    iyi: "Karın çukurunu en yoğun çalıştıran tutuşlardan biri. Tüm ön gövdeyi tek parça kasmayı öğretir.",
    adim_: ["Sırtüstü yat, belini mindere bastır.", "Omuzlarını ve bacaklarını kaldır.", "Kollarını başının üzerinden kulak hizasında uzat.", "Süre boyunca tut."],
    puf: ["Belin kalkıyorsa bacakları yükselt, kolları yana al veya dizleri bük.", "Çenen ile göğsün arasında bir yumruk boşluk olsun.", "Kısa kısa nefes al."],
    hata: "Belin minderden kopması.", dikkat: "Belin ağrıyorsa topuk dokunuşu yap.", ses: "Belin minderde, karnını sık"
  },
  dagci: {
    ad: "Yavaş dağcı", en: "Slow mountain climber", grup: "Karın kası", tur: "tekrar", baz: 10, adim: 3, set: [2, 2, 3, 3, 3], dur: 4, tpd: 2, zor: 1, kolay: "plank",
    kare: (() => { const s = fill({ p: [.024, .409], a: 19.5, h: 14, fR: [-.65, .17, .09], tR: [0, 0], hR: [.42, .05, .22], eR: [-1, .1, .3], y: .2 }), u = X({}, s, { fR: [-.08, .23, .10], y: .5, b: -.02 }); return cift(2, [0, s], [.9, u], [1.1, u], [2, s]); })(),
    cam: { yaw: 28, pitch: 12, t: [-.02, .34, 0], h: 1.1, w: 1.95 }, mus: { alt: 1, derin: .8, yan: .5, omuz: .4 },
    kas: ["Alt karın", "Derin karın", "Omuz"],
    iyi: "Karın ve kalça önünü birlikte çalıştırır, nabzı hafifçe yükseltir.",
    adim_: ["Eller omuz altında yüksek plank dur.", "Bir dizini göğsüne çek.", "Kontrollü geri uzat.", "Diğer dizle devam et."],
    puf: ["Hız değil kontrol önemli.", "Kalçan zıplamasın.", "Avuçlarınla yeri it."],
    hata: "Kalçayı yukarı dikmek.", dikkat: "Bilek ağrın varsa plank yap.", ses: "Dizini göğsüne çek"
  },
  tersmekik: {
    ad: "Ters mekik", en: "Reverse crunch", grup: "Karın kası", tur: "tekrar", baz: 8, adim: 2, set: [2, 2, 3, 3, 3], dur: 4.5, zor: 1, kolay: "topuk",
    kare: (() => { const s = X({}, MASA, { y: .2 }), u = X({}, MASA, { p: [-.03, .25], a: 194, b: -.07, h: 166, fR: [.05, .66, .10], kR: [-1, .35, 0], y: .5 }); return tek([0, s], [1.5, u], [2.1, u], [4.5, s]); })(),
    cam: { yaw: 16, pitch: 12, t: [-.12, .33, 0], h: 1.05, w: 1.75 }, mus: { alt: 1, ust: .4, derin: .4 },
    kas: ["Alt karın"],
    iyi: "Boynu yormadan alt karnı hedefler.",
    adim_: ["Sırtüstü yat, dizler 90 derece.", "Nefes verirken dizlerini göğsüne getir.", "Kuyruk sokumunu minderden hafifçe ayır.", "3 saniyede geri in."],
    puf: ["Bacak savurma, karnınla kıvrıl.", "İnişi yavaşlat, asıl iş orada.", "Avuçların mindere baskı yapsın."],
    hata: "Hız alarak sallanmak.", dikkat: "Öne eğilince belin ağrıyorsa topuk dokunuşu yap.", ses: "Dizler göğse, yavaş in"
  },
  squat: {
    ad: "Çömelme", en: "Squat", grup: "Kalça ve bel", tur: "tekrar", baz: 8, adim: 2, set: [2, 2, 3, 3, 3], dur: 4.5,
    kare: (() => { const s = { hR: [.40, 1.02, .13], eR: [0, -1, .5], fR: [0, .07, .14], h: 90 }, u = X({}, s, { p: [-.24, .45], a: 63, h: 80, hR: [.44, .82, .13] }); return tek([0, s], [1.9, u], [2.5, u], [4.5, s]); })(),
    cam: { yaw: 42, pitch: 8, t: [.05, .85, 0], h: 2.2, w: 1.4 }, mus: { on: 1, kalca: 1, bel: .4 },
    kas: ["Ön bacak", "Kalça", "Bel"],
    iyi: "Yerden yük kaldırmayı bacaklarla yapmayı öğretir. Güçlü bacaklar günlük hayatta beli korur.",
    adim_: ["Ayaklar omuz genişliğinde dur.", "Sandalyeye oturur gibi kalçanı geriye gönder.", "Göğsün açık, topuklar yerde in.", "Topuklarından iterek kalk."],
    puf: ["Dizler ayak uçlarıyla aynı yöne baksın.", "Arkana sandalye koyup dokunarak çalışabilirsin.", "İnerken nefes al, kalkarken ver."],
    hata: "Topukların kalkması ve sırtın yuvarlanması.", dikkat: "Diz ağrında yarım in.", ses: "Kalçanı geriye gönder"
  },
  kalcafleks: {
    ad: "Kalça önü germe", en: "Hip flexor stretch", grup: "Esneme", tur: "sure", baz: 20, adim: 2, set: [2, 2, 2, 2, 2], dur: 4, yonlu: 1,
    kare: nefesli({ p: [.07, .43], a: 91, h: 90, fL: [.42, .07, -.10], tL: [0, 1], fR: [-.38, .11, .10], tR: [1, 0], hL: [.36, .52, -.12], hR: [.34, .52, .00], eR: [-.4, -.6, 1], mR: 7 }, { p: [.13, .415], a: 92 }),
    cam: { yaw: 30, pitch: 9, t: [.02, .70, 0], h: 1.75, w: 1.4 }, mus: { on: 1, alt: .3, tek: 1 },
    kas: ["Kalça önü (iliopsoas)", "Ön bacak"],
    iyi: "Oturmayla kısalan kalça önünü açar. Leğen kemiğini öne çeken gerginliği azaltarak bele iyi gelebilir.",
    adim_: ["Bir dizin yerde, diğer ayağın önde olsun.", "Gövdeni dik tut, arka kalçanı sık.", "Kalçanı hafifçe öne kaydır.", "Sonraki sette taraf değiştir."],
    puf: ["Germeyi arka bacağın kasığında hisset.", "Dizinin altına havlu koy.", "Belini kavislendirme."],
    hata: "Gövdeyi öne yatırmak.", dikkat: "", ses: "Kalçan öne, gövden dik"
  },
  donus: {
    ad: "Yatarak bel dönüşü", en: "Lying knee rotation", grup: "Esneme", tur: "tekrar", baz: 8, adim: 1, set: [2, 2, 2, 2, 2], dur: 8, tpd: 2,
    kare: (() => { const s = X({}, SIRT, { hR: [-.42, .07, .71], eR: [-1, .1, 0], fR: [.46, .07, .07] }), u = X({}, s, { rp: 48, p: [0, .165], fR: [.44, .16, -.02], fL: [.44, .07, -.16], tR: [.1, .7], tL: [.1, .7] }); return cift(4, [0, s], [1.6, u], [2.4, u], [4, s]); })(),
    cam: { yaw: 32, pitch: 30, t: [-.10, .16, 0], h: 1.15, w: 1.75 }, mus: { yan: 1, bel: .9 },
    kas: ["Bel", "Yan karın"],
    iyi: "Beli yerçekimi olmadan nazikçe döndürür. Akşam sertliğini azaltmaya yardımcı olur.",
    adim_: ["Sırtüstü yat, dizler bükük ve bitişik.", "Kollarını yana aç.", "Dizlerini birlikte bir yana bırak.", "Ortaya dön, diğer yana geç."],
    puf: ["Omuzların minderde kalsın.", "Rahat olduğun yere kadar in.", "Dizler birbirinden ayrılmasın."],
    hata: "Dizleri yere kadar zorlamak.", dikkat: "", ses: "Dizlerini yana bırak"
  },
  arkabacak: {
    ad: "Arka bacak germe", en: "Hamstring stretch", grup: "Esneme", tur: "sure", baz: 20, adim: 2, set: [2, 2, 2, 2, 2], dur: 4, yonlu: 1,
    kare: nefesli(X({}, SIRT, { fL: [.48, .07, -.11], tL: [0, 1], fR: [-.09, .835, .09], tR: [0, 0], kL: [0, 1, 0], hR: [-.05, .39, .19], hL: [-.04, .375, .0], eR: [.2, -.2, 1], eL: [.2, -.2, -1], mR: 4 }), { fR: [-.13, .825, .09], hR: [-.06, .39, .19], hL: [-.05, .375, .0] }),
    cam: { yaw: 18, pitch: 10, t: [-.12, .44, 0], h: 1.2, w: 1.75 }, mus: { arka: 1, tek: 1 },
    kas: ["Arka bacak"],
    iyi: "Gergin arka bacak leğen kemiğini aşağı çeker. Esnetmek öne eğilirken belin payını azaltmaya yardımcı olur.",
    adim_: ["Sırtüstü yat, bir diz bükük.", "Diğer bacağını tavana uzat.", "Uyluğunun arkasından iki elinle tut.", "Sonraki sette bacak değiştir."],
    puf: ["Diz hafif bükük kalabilir.", "Havlu ya da kemer kullanabilirsin.", "Germe ayakta değil, uyluk arkasında olsun."],
    hata: "Dizi kilitleyip zorlamak.", dikkat: "Bacağa elektrik gibi ağrı yayılırsa bırak.", ses: "Bacağını tavana uzat"
  },
  duvarmelek: {
    ad: "Duvar meleği", en: "Wall angel", grup: "Esneme", tur: "tekrar", baz: 8, adim: 1, set: [2, 2, 2, 2, 2], dur: 5,
    kare: (() => { const s = { dv: 1, p: [-.035, .755], a: 90, h: 90, y: .4, fR: [.045, .07, .11] }, w = X({}, s, { hR: [-.125, 1.40, .49], eR: [-.1, -.7, 1] }), u = X({}, s, { hR: [-.125, 1.655, .36], eR: [-.1, 0, 1] }); return tek([0, w], [2.2, u], [2.7, u], [4.7, w], [5, w]); })(),
    cam: { yaw: 58, pitch: 7, t: [0, .95, 0], h: 2.25, w: 1.7 }, mus: { sirt: 1, omuz: .7, derin: .3 },
    kas: ["Kürek arası", "Omuz", "Üst sırt"],
    iyi: "Omuzları ve kürek kemiklerini duvarın yardımıyla kontrollü hareket ettirir. Uzun süre ekran başında oturduktan sonra göğsü açmak için uygundur.",
    adim_: ["Sırtını duvara yasla, ayakların bir küçük adım önde.", "Dirseklerini omuz hizasında bük, bileklerini duvara daya.", "Bileklerin duvardan kalkmadan kollarını yukarı kaydır.", "Yavaşça başlangıca indir."],
    puf: ["Bileklerin duvardan ayrılıyorsa daha az yüksel.", "Belin duvardan uzaklaşmasın, karnını hafif sık.", "Omuzlarını kulaklarına çekme."],
    hata: "Kollar yükselirken beli çukurlaştırıp bilekleri duvardan kaldırmak.", dikkat: "Omuzda sıkışma ya da ağrı olursa hareketi küçült veya bırak.", ses: "Bileklerin duvarda, yukarı kaydır"
  }
};
const LK = { hL: [.02, .60, -.27], eL: [-1, 0, -.3] };
const BOS = tek([0, { ...LK, hR: [.02, .60, .27] }], [1, { ...LK, hR: [.30, 1.32, .36], eR: [0, -1, .6] }], [1.35, { ...LK, hR: [.26, 1.34, .52], eR: [0, -1, .6] }], [1.7, { ...LK, hR: [.30, 1.32, .30], eR: [0, -1, .6] }], [2.05, { ...LK, hR: [.26, 1.34, .52], eR: [0, -1, .6] }], [2.4, { ...LK, hR: [.30, 1.32, .32], eR: [0, -1, .6] }], [3.4, { ...LK, hR: [.02, .60, .27] }], [4.6, { ...LK, hR: [.03, .61, .28], p: [0, .772] }], [6, { ...LK, hR: [.02, .60, .27] }]);
const KUTLA = tek([0, { hR: [.12, 1.55, .34], eR: [0, 0, 1] }], [.35, { p: [0, .66], hR: [.10, 1.36, .40], eR: [0, 0, 1] }], [.7, { p: [0, .98], fR: [-.03, .27, .13], tR: [.4, 0], hR: [.10, 1.80, .32], eR: [0, 0, 1] }], [1.05, { p: [0, .68], hR: [.10, 1.40, .40], eR: [0, 0, 1] }], [1.4, { hR: [.12, 1.55, .34], eR: [0, 0, 1] }]);

/* s: hareket kalıpları (PAT) */
const TEMA = {
  itis: { ad: "İtiş: göğüs, omuz, triceps", kisa: "İtiş", s: ["yit1", "dit", "yit2", "yan", "tri", "kA"] },
  cekis: { ad: "Çekiş: sırt, arka omuz, biceps", kisa: "Çekiş", s: ["row1", "row2", "arka", "bi", "bel", "kB"] },
  bacak: { ad: "Bacak ve kalça", kisa: "Bacak", grup: "Bacak ve kalça", s: ["squat", "hinge", "tekb", "kalca", "baldir", "kB"] },
  ust: { ad: "Üst vücut", kisa: "Üst", s: ["row1", "yit1", "dit", "arka", "bi", "tri"] },
  alt: { ad: "Alt vücut ve karın", kisa: "Alt", s: ["hinge", "tekb", "squat", "kalca", "kA", "kC"] },
  tum: { ad: "Tüm vücut güç", kisa: "Tüm", s: ["squat", "yit1", "row1", "hinge", "dit", "kA"] },
  kond: { ad: "Kondisyon devresi", kisa: "Kond.", s: ["pat", "nab", "yit1", "tekb", "kC", "row1"] },
  gogus: { ad: "Göğüs", kisa: "Göğüs", grup: "Göğüs", s: ["yit1", "yit2", "yit1", "yit2"], ek: ["tri", "kA", "kC"] },
  sirt: { ad: "Sırt", kisa: "Sırt", grup: "Sırt", s: ["row1", "row2", "row1", "arka", "bel"], ek: ["row2", "bel", "kA", "derin"] },
  omuz: { ad: "Omuz", kisa: "Omuz", grup: "Omuz", s: ["dit", "yan", "arka", "onk"], ek: ["dit", "yit1", "kA", "bel"] },
  kol: { ad: "Kol: biceps ve triceps", kisa: "Kol", grup: "Kol", s: ["bi", "tri", "bi", "tri", "tri"], ek: ["yit1", "yit2", "kA", "kC"] },
  karin: { ad: "Karın ve bel", kisa: "Karın", grup: "Karın", s: ["kA", "kB", "bel", "kC", "derin", "kalca"] },
  top: { ad: "Toparlanma ve esneme", kisa: "Esne", s: [] },
  test: { ad: "Test günü", kisa: "Test", s: [], gizli: 1 }
};
const PAT = {
  yit1: ["yerpres", "sinav", "genissinav", "dizsinav"], yit2: ["fly", "sikipres", "sinav", "elmas", "genissinav", "dizsinav"], dit: ["omuzpres", "arnold", "pike"], yan: ["yanacis"], onk: ["onekaldir"], tri: ["tricepsust", "ustriceps", "kickback", "elmas"],
  row1: ["tekkolrow", "ciftrow"], row2: ["pullover", "renegade", "ciftrow", "superman"], arka: ["tersacis", "ykaldiris", "superman"], bi: ["curl", "hammer"],
  squat: ["goblet", "onsquat", "sumo", "duvaroturus", "squat"], hinge: ["rdl", "gunaydin", "tekrdl", "kalcaitis", "kopru"], tekb: ["split", "yanlunge", "lunge", "capraz", "tekkopru", "squat"], kalca: ["kalcaitis", "yangin", "tekkopru", "esektepme", "yanbacak", "kopru"], baldir: ["baldir"],
  kA: ["plank", "tekne", "olubocek", "makas", "hollow", "vup", "bacakkaldir"], kB: ["march", "yanplank", "ayi", "omuzdokun", "rustwist"], kC: ["mcgill", "oturkalk", "tersmekik", "bisiklet", "dagci"], bel: ["kuskopek", "tersplank", "superman"], derin: ["vakum", "topuk", "ayi", "olubocek"],
  pat: ["thruster", "patenci", "swing", "burpee", "ziplama", "squat"], nab: ["jack", "boks", "plankjack", "yuksekdiz", "dagci"]
};
const EVRE = [{ ad: "Temel", b: 1, s: 28, not: "Teknik ve alışma" }, { ad: "Kas", b: 29, s: 56, not: "Hacim artıyor" }, { ad: "Güç", b: 57, s: 84, not: "Yavaş iniş, zor varyasyon" }, { ad: "Makine", b: 85, s: 100, not: "Son setler sınırda" }];
const TESTGUN = [29, 57, 100];
const TEMPO = ["2 sn iniş", "3 sn iniş", "4 sn iniş, 1 sn bekle"];
