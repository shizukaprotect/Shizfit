"use strict";
/* Uygulama, sayfanın dilinde açılır. Geniş ekranda telefonun içinde, küçük ekranda tam sayfa çalışır. */
document.querySelectorAll("[data-uygulama]").forEach(a => a.addEventListener("click", e => {
  try { localStorage.setItem("dil", document.documentElement.lang); } catch (x) {}
  const t = document.getElementById("telefon");
  if (a.dataset.uygulama !== "icinde" || !matchMedia("(min-width: 821px)").matches || e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  const f = document.createElement("iframe"); f.src = a.href; f.title = "Shizfit"; t.replaceChildren(f); f.focus();
}));
