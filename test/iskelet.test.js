"use strict";
/* Her hareketi insan iskeletinin sınırlarıyla ölçer: eklem açıları, burkulma, zemine girme, denge, dambel yolu.
   Çalıştır: node test/iskelet.test.js */
const fs = require("fs"), path = require("path"), vm = require("vm");
const oku = f => fs.readFileSync(path.join(__dirname, "..", "web", f), "utf8").replace(/^"use strict";/, "");
const DENETIM = `
const Z=Object.create(Sahne.prototype),dg=x=>x*180/Math.PI,ac=(a,b)=>dg(Math.acos(Math.max(-1,Math.min(1,V.dot(V.norm(a),V.norm(b))))));
const O={};
for(const id in H){const k=H[id].kare,son=k[k.length-1][0],w={};const nt=(a,v,t)=>{if(!w[a]||Math.abs(v)>Math.abs(w[a][0]))w[a]=[Math.round(v),+t.toFixed(2)]};let on=null;const N=120;
 for(let i=0;i<=N;i++){const t=Math.min(son-.001,son*i/N),q=sample(k,t),J=Z.iskelet(q),T=V.norm(V.sub(J.M,J.P)),F=V.cross(T,J.S0),T1=V.norm(V.sub(J.C,J.M)),F1=V.cross(T1,J.S1);const cur={};
  for(const[s,g]of[['R',1],['L',-1]]){const l=J['l'+s],a=J['a'+s],th=V.sub(l.k,l.a),sh=V.sub(l.b,l.k),ua=V.sub(a.k,a.a),fa=V.sub(a.b,a.k);
   const diz=ac(th,sh);if(diz>150)nt('diz'+s,diz,t);
   if(l.bilek>60||l.bilek<-34)nt('bilek'+s,l.bilek,t);
   const td=V.norm(th),kal=dg(Math.atan2(V.dot(td,F),-V.dot(td,T)));if(kal>128||kal<-28)nt('kalca'+s,kal,t);
   const ab=dg(Math.asin(Math.max(-1,Math.min(1,V.dot(td,J.S0)*g))));if(ab>50||ab<-28)nt('kalcaYan'+s,ab,t);
   // diz geriye: baldır uyluğun arkasında kalmalı
   if(diz>12){const on1=V.dot(V.cross(th,sh),V.mul(J.S0,1))/ (V.len(th)*V.len(sh)*Math.sin(diz/57.3));if(on1>.35)nt('dizTers'+s,on1*100,t);const yn=Math.abs(on1);if(diz>25&&yn<.55)nt('dizEksen'+s,dg(Math.acos(yn)),t)}
   const dir=ac(ua,fa);if(dir>150)nt('dirsek'+s,dir,t);
   const u=V.norm(ua),geri=dg(Math.atan2(-V.dot(u,F1),-V.dot(u,T1)));if(V.dot(u,T1)<.2&&geri>65&&Math.abs(V.dot(u,J.S1))<.5)nt('omuzGeri'+s,geri,t);
   const ic=V.dot(u,J.S1)*g;if(ic<-.5)nt('omuzIc'+s,dg(Math.asin(ic)),t);
   // dirsek kıvrımı yönü: ön kol, üst kolun arkasına bükülemez
   if(dir>20){const fd=V.norm(fa),ax=V.norm(V.cross(u,fd));cur['x'+s]=ax}
   cur['f'+s]=l.t;cur['k'+s]=V.norm(V.sub(l.f,V.mul(td,V.dot(l.f,td))));cur['e'+s]=V.norm(V.sub(a.f,V.mul(u,V.dot(a.f,u))));
   const dz=V.norm(V.sub(l.f,V.mul(V.norm(sh),V.dot(l.f,V.norm(sh)))));const y=ac([l.t[0],0,l.t[2]],[dz[0],0,dz[2]]);if(q['t'+s][1]>.9&&y>25)nt('ayakYon'+s,y,t);
   const taban=l.b[1]-.071;if(q['t'+s][1]>.9&&Math.abs(l.b[1]-.07)<.02&&Math.abs(l.t[1])>.12)nt('tabanEgik'+s,dg(Math.asin(l.t[1])),t);
   if(l.b[1]-.05-Math.max(0,-l.t[1])*.11<-.035)nt('ayakYer'+s,(l.b[1]-.05-Math.max(0,-l.t[1])*.11)*1000,t);
   if(!['jack','yuksekdiz','burpee','march','ziplama'].includes(id)&&l.b[1]-.057>.03&&q['t'+s][1]>.9)nt('ayakHava'+s,(l.b[1]-.057)*1000,t);
  }
  if(on){const dt=son/N;for(const x in cur)if(on[x]){const v=ac(cur[x],on[x])/dt;if(v>420&&H[id].dur>1.3||v>1100)nt('burkulma_'+x,v,t)}}on=cur}
 if(Object.keys(w).length)O[id]=w}
function denet(){const O={};
for(const id in H){const h=H[id],k=h.kare,son=k[k.length-1][0],w={};const nt=(a,v,t)=>{if(!w[a]||Math.abs(v)>Math.abs(w[a][0]))w[a]=[+v.toFixed(3),+t.toFixed(2)]};
 const sabit={};for(const x of['hR','hL','fR','fL'])sabit[x]=k.every(f=>V.len(V.sub(f[1][x],k[0][1][x]))<1e-6);
 let el0=null;
 for(let i=0;i<=80;i++){const t=Math.min(son-.001,son*i/80),q=sample(k,t),J=Z.iskelet(q),K=Z.kaslar(J);
  for(const[a,b,ra,rb]of[...K.G,...K.D,...K.Y]){const m=Math.min(a[1]-ra,b[1]-rb);if(m<-.045)nt('yer',m,t)}
  for(const s of['R','L']){const e=V.len(V.sub(q['h'+s],J['a'+s].b)),f=V.len(V.sub(q['f'+s],J['l'+s].b));if(e>.02)nt('el'+s,e,t);if(f>.02)nt('ayak'+s,f,t);
   if(J['l'+s].k[1]<.045)nt('diz'+s,J['l'+s].k[1],t);if(J['a'+s].k[1]<.035)nt('dirsek'+s,J['a'+s].k[1],t);}
  {const yn=h.sapka?-1:1,uc=V.add(J.hd,V.add(V.mul(J.Fh,.28*yn),V.mul(J.H,.06)));if(uc[1]<0)nt('siperlik',uc[1],t)}
  const ayakta=q.fR[1]<.12&&q.fL[1]<.16&&q.hR[1]>.16&&q.hL[1]>.16&&q.p[1]>.3&&Math.abs(q.rp)<10;
  const mid=(a,b,w)=>[(a[0]+b[0])/2,w];let L=[mid(J.P,J.C,.45),[J.hd[0],.08]];for(const s of['R','L']){const l=J['l'+s],a=J['a'+s];L.push(mid(l.a,l.k,.10),mid(l.k,l.b,.06),mid(a.a,a.k,.03),mid(a.k,a.b,.025))}
  if(h.d)L.push([(J.aR.b[0]+J.aL.b[0])/2,.10]);
  const cx=L.reduce((s,x)=>s+x[0]*x[1],0)/L.reduce((s,x)=>s+x[1],0);
  if(ayakta&&!['kalcafleks','kalcaitis','pullover','duvaroturus'].includes(id)){const x0=Math.min(q.fR[0],q.fL[0])-.06,x1=Math.max(q.fR[0],q.fL[0])+.13;if(cx<x0)nt('denge-',cx-x0,t);if(cx>x1)nt('denge+',cx-x1,t);}
  if(['curl','hammer','kickback','tricepsust'].includes(id)){if(!el0)el0=J.aR.k;const d=V.len(V.sub(J.aR.k,el0));if(d>.03)nt('dirsekkayma',d,t)}
  if(h.d){for(const[c,e]of Z.dambelYer(J,{tip:h.d,ax:h.ax})){for(const g of[1,-1]){const u=V.add(c,V.mul(e,.09*g));if(u[1]-.062<-.02)nt('dbyer',u[1]-.062,t);let m=9;const G=K.G.filter((x,i)=>1);[...K.G.slice(0,21),...K.B,...K.D].forEach(([a,b,ra,rb])=>{const pa=V.sub(u,a),ba=V.sub(b,a),hh=Math.max(0,Math.min(1,V.dot(pa,ba)/Math.max(V.dot(ba,ba),1e-6)));m=Math.min(m,V.len(V.sub(pa,V.mul(ba,hh)))-ra-(rb-ra)*hh)});if(m-.05<-.05)nt('dbgovde',m-.05,t)}}}
  if(['plank','sinav','dagci','elmas','omuzdokun','renegade'].includes(id)&&i%80==0||id=='sinav'){const a=V.mix(q.fR,q.fL,.5),b=J.C;/* kalça çizgiden sapma */const u=[J.P[0]-a[0],J.P[1]-a[1]],v=[b[0]-a[0],b[1]-a[1]],n=Math.hypot(...v),d=(u[1]*v[0]-u[0]*v[1])/n;if(Math.abs(d)>.05)nt('duzcizgi',d,t)}
 }
 if(Object.keys(w).length)O[id]=w}return O}
globalThis.SONUC = { eklem: O, temas: denet(), sayi: Object.keys(H).length };
`;
const ortam = { console, Math }; ortam.globalThis = ortam;
vm.runInNewContext(["engine.js", "hareketler.js", "dambel.js"].map(oku).join("\n") + DENETIM, ortam);
/* bilinen, gözle bakılıp kabul edilen küçük sapmalar */
const KABUL = {
  dizgogus: ["kalcaR"], donus: ["ayakHavaR", "ayakHavaL"], pike: ["kalcaR", "kalcaL"], rustwist: ["omuzIcL", "omuzIcR"],
  burpee: ["burkulma_xR", "burkulma_eR", "burkulma_xL", "burkulma_eL", "denge+"], yanplank: ["ayakL"], dagci: ["dizR", "dizL"]
};
let hata = 0;
for (const [ad, S] of [["eklem", ortam.SONUC.eklem], ["temas", ortam.SONUC.temas]]) for (const id in S) for (const k in S[id]) if (!(KABUL[id] || []).includes(k)) { hata++; console.error(`${ad}: ${id} ${k} = ${S[id][k][0]} (an ${S[id][k][1]})`); }
console.log(`${ortam.SONUC.sayi} hareket ölçüldü, ${hata} yeni sorun`);
process.exit(hata ? 1 : 0);
