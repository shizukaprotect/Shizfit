"use strict";
/* Uygulama, sayfanın dilinde açılır. Geniş ekranda telefonun içinde, küçük ekranda tam sayfa çalışır. */
document.querySelectorAll("[data-uygulama]").forEach(a => a.addEventListener("click", e => {
  try { localStorage.setItem("dil", document.documentElement.lang); } catch (x) {}
  const t = document.getElementById("telefon");
  if (a.dataset.uygulama !== "icinde" || !matchMedia("(min-width: 821px)").matches || e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  const f = document.createElement("iframe"); f.src = a.href; f.title = "Shizfit"; t.replaceChildren(f); f.focus();
}));
/* indirme sayısı GitHub'dan okunur; okunamazsa ya da sıfırsa satır görünmez */
fetch("https://api.github.com/repos/shizukaprotect/Shizfit/releases?per_page=100").then(r => r.ok ? r.json() : []).then(l => {
  const n = l.flatMap(s => s.assets).filter(d => d.name === "Shizfit.apk").reduce((t, d) => t + d.download_count, 0), e = document.getElementById("sayac");
  if (n > 0) { e.textContent = n.toLocaleString(document.documentElement.lang) + " " + e.dataset.ad; e.hidden = false; }
}).catch(() => {});
