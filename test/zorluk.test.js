"use strict";
/* Zorlaştırma yöntemlerinde hareket akıcı mı: zaman eğrisi sıçramamalı, başladığı yerde bitmeli.
   Çalıştır: node test/zorluk.test.js */
const fs = require("fs"), path = require("path"), vm = require("vm");
const oku = f => fs.readFileSync(path.join(__dirname, "..", "web", f), "utf8").replace(/^"use strict";/, "");
const KOD = `const C=[];for(const id in H){const D=H[id].kare[H[id].kare.length-1][0],m=tpMax(id),y=[];for(let tp=0;tp<=m;tp++){
 const S=tekrarS(id,tp)*(H[id].tpd||1),N=2000,d=S/N;let o=zaman(id,tp,0),b=0,enc=o,hiz=0;
 for(let i=1;i<N;i++){const z=zaman(id,tp,i*d);hiz=Math.max(hiz,Math.min(Math.abs(z-o),D-Math.abs(z-o))/d);if(z<-1e-9||z>D+1e-9)b=1;enc=Math.max(enc,z);o=z}
 if(b||hiz>1.7||enc<D*.99||zaman(id,tp,0)>1e-9)y.push([tp,+hiz.toFixed(2),+enc.toFixed(2)])}
 C.push([id,m,m>2?tempoY(id,3):"",y])}JSON.stringify(C)`;
const C = JSON.parse(vm.runInNewContext(["engine.js", "hareketler.js", "dambel.js"].map(oku).join("\n") + "\n" + KOD, { Math, Object, console }));
const kotu = C.filter(c => c[3].length);
if (process.argv[2]) C.filter(c => c[1] > 2).forEach(c => console.log(c[0], c[2]));
kotu.forEach(c => console.log("SORUN", c[0], JSON.stringify(c[3])));
console.log(`${C.filter(c => c[1] > 2).length} harekette zorlaştırma ölçüldü, ${kotu.length} sorun`);
process.exit(kotu.length ? 1 : 0);
