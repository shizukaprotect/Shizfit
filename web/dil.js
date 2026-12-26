"use strict";
/* Dil: elle seçilmediyse telefonun dili Türkçe ise Türkçe, değilse İngilizce */
const DIL = (() => { try { const d = localStorage.getItem("dil"); if (d === "tr" || d === "en") return d; } catch (e) {} return /^tr/i.test(navigator.language || "tr") ? "tr" : "en"; })();
document.documentElement.lang = DIL;
