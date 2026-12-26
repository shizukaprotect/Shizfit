#!/usr/bin/env python3
"""web/ içindeki parçaları tek sayfada birleştirir: app/src/main/assets/index.html

Kullanım: python3 araclar/build_web.py          (telefon sayfası, dışarıya kapalı)
          python3 araclar/build_web.py --web DOSYA  (tarayıcı önizlemesi)
"""
import base64
import pathlib
import re
import sys

KOK = pathlib.Path(__file__).resolve().parent.parent
WEB = KOK / "web"
CSP = ("default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; "
       "font-src data:; base-uri 'none'; form-action 'none'")
PARCA = {"MODEL": "model.js", "ENGINE": "engine.js", "HAREKETLER": "hareketler.js", "DAMBEL": "dambel.js", "DIL": "dil.js", "YANLIS": "yanlis.js", "EN": "en.js", "KUCUK": "kucuk.js", "SHIZU": "shizu.js",
         "UYGULAMA": "uygulama.js"}


def ingilizce(kaynak):
    """uygulama.js'in İngilizce kopyası: web/en.txt sözlüğü uzun metinden kısaya uygulanır."""
    satir = [x for x in (WEB / "en.txt").read_text(encoding="utf-8").split("\n") if x and not x.startswith("# ")]
    sozluk = [x.split(" => ", 1) for x in satir]
    kaynak = re.sub(r"^\s*(//.*|/\*(?:[^*]|\*(?!/))*\*/)\n", "", kaynak, flags=re.M)
    for tr, en in sorted(sozluk, key=lambda x: -len(x[0])):
        assert tr in kaynak, f"en.txt: uygulama.js içinde yok: {tr}"
        kaynak = kaynak.replace(tr, en)
    kalan = re.sub(r"\s//.*", "", kaynak).replace("Türkçe", "")
    for grup in re.findall(r"const gr = \[.*?\]|\[\"Esneme\".*?\]|filtre = \"Tümü\"|filtre === \"Tümü\"", kalan):
        kalan = kalan.replace(grup, "")
    kotu = [x.strip()[:160] for x in re.findall(r".{0,60}[ığşöçİĞŞÖÇüÜ].{0,60}", kalan)]
    assert not kotu, "İngilizceye çevrilmemiş metin: " + " | ".join(kotu[:12])
    return kaynak


def kur(telefon=True):
    oku = lambda ad: (WEB / ad).read_text(encoding="utf-8")
    yazi = base64.b64encode((WEB / "dmsans.woff").read_bytes()).decode()
    sayfa = oku("index.src.html").replace("/*FONT*/", '@font-face{font-family:"DM Sans";font-weight:100 1000;'
                                          f'src:url(data:font/woff;base64,{yazi}) format("woff")}}')
    for ad, dosya in PARCA.items():
        isaret = f"/*{ad}*/"
        assert sayfa.count(isaret) == 1, isaret
        metin = oku(dosya)
        if ad == "UYGULAMA":
            assert metin.startswith('"use strict";\n{\n')
            govde = metin[len('"use strict";\n'):]
            metin = f'"use strict";\nif (DIL === "tr") {govde}</script>\n<script>\n"use strict";\nif (DIL === "en") {ingilizce(govde)}'
        sayfa = sayfa.replace(isaret, metin)
    if telefon:
        bas = '<meta charset="utf-8">'
        assert sayfa.count(bas) == 1
        sayfa = sayfa.replace(bas, f'{bas}\n<meta http-equiv="Content-Security-Policy" content="{CSP}">')
    return sayfa


if __name__ == "__main__":
    web = len(sys.argv) == 3 and sys.argv[1] == "--web"
    hedef = pathlib.Path(sys.argv[2]) if web else KOK / "app/src/main/assets/index.html"
    hedef.parent.mkdir(parents=True, exist_ok=True)
    hedef.write_text(kur(not web), encoding="utf-8", newline="\n")
    print(hedef, hedef.stat().st_size)
