#!/usr/bin/env python3
"""github.io sitesini kurar: tanıtım sayfası (İngilizce ve Türkçe) ve tarayıcıda çalışan uygulama.
Çalıştır: python3 araclar/build_site.py KLASÖR"""
import pathlib
import re
import shutil
import sys

KOK = pathlib.Path(__file__).resolve().parent.parent
RESIM = ["shizu.gif"] + [f"app-{a}{d}.png" for a in ("bugun", "antrenman", "dogru", "ayarla", "gelisim") for d in ("", "-tr")]


ADRES = "https://shizukaprotect.github.io/Shizfit/"
# bağlantı paylaşılınca görünen başlık, açıklama ve banner: (İngilizce, Türkçe)
BASLIK = ("Shizfit: 100 days of dumbbell training", "Shizfit: dambelle 100 günlük program")
ACIKLAMA = ("Shizu shows 58 moves in 3D, right and wrong side by side. Free, no account. Try it in your browser or get the Android app.",
            "Shizu 58 hareketi 3D gösterir, doğruyu ve yanlışı yan yana. Ücretsiz, hesap istemez. Tarayıcıda dene ya da Android uygulamasını indir.")


def paylas(dil, yol):
    resim = f"{ADRES}paylas{('', '-tr')[dil]}.jpg?v=4"  # resim değişince v artırılır, siteler eskisini saklar
    og = {"type": "website", "site_name": "Shizfit", "locale": ("en_US", "tr_TR")[dil], "url": ADRES + yol, "title": BASLIK[dil], "description": ACIKLAMA[dil],
          "image": resim, "image:type": "image/jpeg", "image:width": "1200", "image:height": "630", "image:alt": ("Shizu, the mascot of Shizfit", "Shizfit'in maskotu Shizu")[dil]}
    tw = {"card": "summary_large_image", "title": BASLIK[dil], "description": ACIKLAMA[dil], "image": resim}
    return "\n".join([f'<meta property="og:{k}" content="{v}">' for k, v in og.items()] + [f'<meta name="twitter:{k}" content="{v}">' for k, v in tw.items()])


def kur(cikti):
    if cikti.exists():
        shutil.rmtree(cikti)
    for d in ("tr", "uygulama"):
        (cikti / d).mkdir(parents=True)
    kalip = (KOK / "site/index.html").read_text(encoding="utf-8")
    kalip = re.sub(r"<!-- .*? -->\n", "", kalip, count=1)
    for dil, yer in enumerate(("index.html", "tr/index.html")):
        sayfa = re.sub(r"\[\[(.*?)\|\|(.*?)\]\]", lambda m: m[dil + 1], kalip, flags=re.S)
        assert sayfa.count("<!--PAYLAS-->") == 1
        sayfa = sayfa.replace("<!--PAYLAS-->", paylas(dil, ("", "tr/")[dil]))
        (cikti / yer).write_text(sayfa, encoding="utf-8", newline="\n")
        for h in re.findall(r'(?:src|href)="([^"#:]+)"', sayfa):  # iç bağlantıların karşılığı gelmeli
            SORULACAK.append(((cikti / yer).parent / h).resolve())
    for ad in ("style.css", "site.js", "shizu.jpg", "paylas.jpg", "paylas-tr.jpg"):
        shutil.copy(KOK / "site" / ad, cikti / ad)
    for ad in RESIM:
        shutil.copy(KOK / "docs/assets/readme" / ad, cikti / ad)
    shutil.copy(KOK / "web/dmsans.woff", cikti / "dmsans.woff")
    shutil.copy(KOK / "OFL-DMSans.txt", cikti / "OFL-DMSans.txt")
    shutil.copy(KOK / "app/src/main/res/drawable-nodpi/shizu_0.png", cikti / "icon.png")
    uyg = (KOK / "app/src/main/assets/index.html").read_text(encoding="utf-8")  # APK'daki sayfa, paylaşım bilgisi eklenmiş
    assert uyg.count("<title>Shizfit</title>") == 1
    (cikti / "uygulama/index.html").write_text(uyg.replace("<title>Shizfit</title>", "<title>Shizfit</title>\n" + paylas(1, "uygulama/")), encoding="utf-8", newline="\n")
    eksik = [str(p) for p in SORULACAK if not (p / "index.html" if p.is_dir() else p).exists()]
    assert not eksik, f"bağlantının dosyası yok: {eksik}"
    print(f"{cikti}: {sum(f.stat().st_size for f in cikti.rglob('*') if f.is_file()) // 1024} KB")


SORULACAK = []
if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    kur(pathlib.Path(sys.argv[1]).resolve())
