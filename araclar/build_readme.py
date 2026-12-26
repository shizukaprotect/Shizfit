#!/usr/bin/env python3
"""README görsellerini (kapak, bölüm şeritleri, vitrin, ekranlar, hareketli resim) uygulamanın kendi 3D motoruyla üretir.
Gerekenler: playwright, pillow. Çalıştır: python3 araclar/build_readme.py [kapak serit vitrin gif ekran site paylas]"""
import base64
import datetime
import io
import json
import pathlib
import subprocess
import sys
import tempfile

from PIL import Image

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from build_shizu import kes, renk
from build_widget import kiyafet
from playwright.sync_api import sync_playwright

KOK = pathlib.Path(__file__).resolve().parent.parent
HEDEF = KOK / "docs/assets/readme"
TMP = pathlib.Path(tempfile.mkdtemp())
YAZI = base64.b64encode((KOK / "web/dmsans.woff").read_bytes()).decode()
STIL = f"""<meta charset="utf-8"><style>@font-face{{font-family:DM;font-weight:100 1000;src:url(data:font/woff;base64,{YAZI})}}
*{{box-sizing:border-box;margin:0}}body{{background:#0b0d12;color:#f0f2f7;font-family:DM}}.m{{font-family:"DejaVu Sans Mono",monospace}}
.k{{background:#0b0d12f0;border:2px solid #4a4480;border-radius:40px}}.s{{color:#98a1b2}}.l{{color:#b3aaff}}.g{{color:#3ddc97}}.b{{color:#ff7d8d}}</style>"""
MOR = "radial-gradient(90% 90% at 50% 40%,#5a4db0,#2a2456 62%,#17142f)"

CIZ = """a => { const c = document.getElementById('c'); if (c.width !== a.w || c.height !== a.h) { c.width = a.w; c.height = a.h; }
  window.s = window.s || new Sahne(c); const h = H[a.id] || {}, k = h.kare;
  const db = h.d ? { tip: a.tip || h.d, ax: h.ax } : a.db || null, q = a.poz ? F(a.poz) : sample(a.yanlis ? yanlisKare(a.id) : k, a.t);
  s.ciz(q, { cam: { ...(a.bakis ? bakisCam(a.id) : h.cam), ...(a.cam || {}) }, tm: 1.96, mus: a.mus || h.mus || {}, sapka: h.sapka, db, mat: a.mat, giy: KIYAFET[a.giy || 0], odak: a.odak, yan: a.yan, yakin: a.odak ? 1 : 0 });
  return c.toDataURL(); }"""


class Studyo:
    def __init__(self, p):
        self.b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        sayfa = TMP / "m.html"
        sayfa.write_text('<meta charset="utf-8"><canvas id="c" width="10" height="10"></canvas>' + "".join(
            f"<script>{(KOK / 'web' / f).read_text(encoding='utf-8')}</script>"
            for f in ("model.js", "engine.js", "hareketler.js", "dambel.js", "yanlis.js")), encoding="utf-8")
        self.g = self.b.new_page()
        self.g.goto(sayfa.as_uri())
        self.g.evaluate("(async () => { window.s = new Sahne(document.getElementById('c')); await s.hazir; })()")

    def shizu(self, w, h, **a):
        return self.g.evaluate(CIZ, {"w": w, "h": h, **a})

    def resim(self, html, w, h, ad, kalite=90):
        f = TMP / "r.html"
        f.write_text(STIL + html, encoding="utf-8")
        g = self.b.new_page(viewport={"width": w, "height": h})
        g.goto(f.as_uri())
        g.evaluate("document.fonts.ready")
        g.wait_for_timeout(250)
        i = Image.open(io.BytesIO(g.screenshot())).convert("RGB")
        g.close()
        if ad.endswith(".jpg"):
            i.save(HEDEF / ad, quality=kalite, optimize=True, progressive=True)
        else:
            i.quantize(64).save(HEDEF / ad, optimize=True)
        print(ad, i.size, (HEDEF / ad).stat().st_size)


def cizim(i=0, giy=0):
    """maskotun kendi resmi, saydam arka planlı"""
    f = io.BytesIO()
    renk(kes(i), kiyafet()[giy]).save(f, "PNG")
    return "data:image/png;base64," + base64.b64encode(f.getvalue()).decode()


def kapak(s):
    simge = base64.b64encode((KOK / "app/src/main/res/drawable-xxxhdpi/ic_on.png").read_bytes()).decode()
    on, ar = cizim(), cizim(2)
    for ek, d in (("", ("100 days with the dumbbells", "you have at home. Shizu shows", "every move in 3D.", "58 MOVES IN 3D", "FITS YOUR TIME", "NO INTERNET", "Biceps curl", "Set 2 / 3 · 5 kg", "Your elbow doesn't move.")),
                  ("-tr", ("Evdeki dambellerle 100 gün.", "Shizu her hareketi", "3D gösterir.", "58 HAREKET 3D", "SÜRENE UYAR", "İNTERNET İZNİ YOK", "Biceps curl", "Set 2 / 3 · 5 kg", "Dirseğin yerinden oynamasın."))):
        hap = "".join(f'<span class="m" style="font-weight:700;font-size:27px;letter-spacing:.02em;padding:15px 28px;border-radius:99px;border:2px solid {c}88;color:{c};background:#0d1016">{t}</span>' for t, c in zip(d[3:6], ("#3ddc97", "#8f82ff", "#3fc1b0")))
        s.resim(f"""<div style="position:relative;width:2000px;height:880px;overflow:hidden">
        <div style="position:absolute;inset:0;left:760px;background:radial-gradient(60% 75% at 47% 44%,#6a5bd0,#2c2660 58%,#14122a)"></div>
        <img src="{ar}" style="position:absolute;left:1180px;top:70px;height:760px;opacity:.38"><img src="{on}" style="position:absolute;left:940px;top:12px;height:884px">
        <div style="position:absolute;inset:0;background:linear-gradient(90deg,#0b0d12 42%,#0b0d1200 62%)"></div>
        <div style="position:absolute;left:80px;top:88px;width:124px;height:124px;border-radius:32px;background:{MOR};overflow:hidden"><img src="data:image/png;base64,{simge}" style="width:190px;margin:-20px 0 0 -33px"></div>
        <div style="position:absolute;left:74px;top:238px;font-weight:800;font-size:158px;letter-spacing:-.03em;line-height:1"><span style="color:#8f82ff">SHIZ</span>FIT</div>
        <div style="position:absolute;left:80px;top:428px;font-size:49px;line-height:1.46;letter-spacing:-.03em;color:#e3e6ee">{d[0]}<br>{d[1]}<br>{d[2]}</div>
        <div style="position:absolute;left:80px;top:690px;display:flex;gap:16px">{hap}</div>
        <div class="k" style="position:absolute;right:56px;bottom:64px;width:430px;padding:26px 30px;font-size:25px"><div style="display:flex;align-items:center;justify-content:space-between"><div><b style="font-size:29px">{d[6]}</b><br><span class="s">{d[7]}</span></div><b style="font-size:62px;line-height:1">12<span class="s" style="font-size:28px;font-weight:500"> / 15</span></b></div>
        <div style="display:flex;gap:10px;margin:20px 0 16px"><i style="flex:1;height:9px;border-radius:9px;background:#4a4480"></i><i style="flex:1;height:9px;border-radius:9px;background:#8f82ff"></i><i style="flex:1;height:9px;border-radius:9px;background:#282e3a"></i></div><span class="l" style="font-size:24px">{d[8]}</span></div></div>""", 2000, 880, f"hero{ek}.jpg")


SERIT = [("Screens", "TODAY · WORKOUT", "Ekranlar", "BUGÜN · ANTRENMAN"), ("Highlights", "WHAT IT DOES", "Öne çıkanlar", "NELER YAPAR"),
         ("100 days", "4 PHASES", "100 gün", "4 EVRE"), ("Install", "ANDROID 8+", "Kurulum", "ANDROID 8+"), ("Privacy", "STAYS ON YOUR PHONE", "Gizlilik", "TELEFONUNDA KALIR"),
         ("Development", "PLAIN JS · JAVA", "Geliştirme", "DÜZ JS · JAVA"), ("License", "GPL-3.0", "Lisans", "GPL-3.0")]


def serit(s):
    for n, (e, e2, t, t2) in enumerate(SERIT, 1):
        for ek, a, b in (("", e, e2), ("-tr", t.replace("i", "İ"), t2)):
            s.resim(f'<div style="height:128px;display:flex;align-items:center;padding:0 28px;gap:30px"><b class="m" style="font-size:38px;color:#8f82ff">{n:02d}</b><b style="font-size:54px;letter-spacing:-.01em;flex:1">{a.upper()}</b><span class="m s" style="font-size:29px;letter-spacing:.04em">{b}</span></div>', 1760, 128, f"h-{n:02d}{ek}.png")


def vitrin(s):
    say = lambda **a: s.shizu(980, 452, **a)
    d1 = s.shizu(490, 452, id="squat", t=2.1, bakis=1, cam={"h": 1.75, "w": 1.35, "t": [-.02, .70, 0]})
    d2 = s.shizu(490, 452, id="squat", t=2.1, bakis=1, yanlis=1, cam={"h": 1.75, "w": 1.35, "t": [-.02, .70, 0]})
    y = say(id="goblet", t=1.8, odak="diz", mat=True)
    g = [cizim(0, i) for i in (1, 2, 3)]
    im = lambda u, st="": f'<img src="{u}" style="position:absolute;{st}">'
    rz = lambda t, k, st: f'<b class="{k}" style="position:absolute;{st};background:#0b0d12dd;border-radius:99px;padding:10px 24px;font-size:28px">{t}</b>'
    for ek, M in (("", [("NO GUESSING", "Right and wrong", "Shizu shows the common mistake next to the right form.", "✓ Right", "✕ Wrong"),
                        ("TAP A TIP", "Up close", "The camera moves to the joint the tip talks about.", "Knees point the same way as your toes."),
                        ("YOUR TIME", "Adjust workout", "Say how many minutes you have, the day fits itself to it.", "How many minutes do you have?", "4 moves, about 20 min", "Start"),
                        ("DAYS 7, 30, 100", "Earn the outfit", "A new cap and jersey for every milestone.")]),
                  ("-tr", [("TAHMİN YOK", "Doğru ve yanlış", "Shizu sık yapılan hatayı doğru formun yanında gösterir.", "✓ Doğru", "✕ Yanlış"),
                           ("İPUCUNA DOKUN", "Yakın plan", "Kamera, ipucunun anlattığı ekleme yaklaşır.", "Dizler ayak ucuyla aynı yöne."),
                           ("SENİN SÜREN", "Antrenmanı ayarla", "Kaç dakikan olduğunu yaz, gün ona göre kurulsun.", "Kaç dakikan var?", "4 hareket, yaklaşık 20 dk", "Başlat"),
                           ("7, 30, 100. GÜN", "Kıyafeti kazan", "Her eşikte Shizu'ya yeni şapka ve forma.")])):
        a = M[2]
        ust = [im(d1, "left:0;top:0") + im(d2, "left:490px;top:0") + '<i style="position:absolute;left:489px;top:0;bottom:0;width:2px;background:#ffffff22"></i>' + rz(M[0][3], "g", "left:30px;top:28px") + rz(M[0][4], "b", "left:520px;top:28px"),
               im(y, "left:0;top:0") + f'<div style="position:absolute;left:0;right:0;bottom:0;padding:60px 30px 26px;text-align:center;font-size:29px;font-weight:600;background:linear-gradient(transparent,#0b0d12e0)">{M[1][3]}</div>',
               f'<div class="k" style="position:absolute;left:150px;right:150px;top:70px;padding:34px 38px;border-radius:44px"><div style="display:flex;align-items:center;justify-content:space-between;font-size:31px"><b>{a[3]}</b><span style="display:flex;gap:14px;align-items:center"><i style="width:58px;height:58px;border:2px solid #4a4480;border-radius:17px;display:grid;place-items:center;font-style:normal">−</i><b style="font-size:42px" class="l">20</b><i style="width:58px;height:58px;border:2px solid #4a4480;border-radius:17px;display:grid;place-items:center;font-style:normal">+</i></span></div><div class="s" style="font-size:27px;margin:20px 0 24px">{a[4]}</div><div style="background:#8f82ff;color:#0d0b1e;border-radius:26px;text-align:center;font-weight:700;font-size:33px;padding:21px">{a[5]}</div></div>',
               "".join(im(u, f"left:{62 + i * 300}px;top:22px;width:262px") for i, u in enumerate(g))]
        zemin = [MOR, "linear-gradient(160deg,#20265c,#2f6285)", "linear-gradient(150deg,#7463b8,#b48aa6)", "linear-gradient(150deg,#2b2550,#6a5bd0)"]
        kart = "".join(f'<div style="position:absolute;left:{(i % 2) * 1016}px;top:{(i // 2) * 816}px;width:984px;height:784px;border:2px solid #282e3a;border-radius:46px;overflow:hidden;background:#161a22"><div style="position:relative;height:452px;overflow:hidden;background:{zemin[i]}">{ust[i]}</div><div style="padding:30px 44px"><div class="m" style="font-size:29px;color:#8f82ff;letter-spacing:.05em">{k[0]}</div><div style="font-weight:700;font-size:64px;letter-spacing:-.045em;margin:4px 0 14px">{k[1]}</div><div class="s" style="font-size:40px;letter-spacing:-.03em;line-height:1.25">{k[2]}</div></div></div>' for i, k in enumerate(M))
        s.resim(f'<div style="position:relative;width:2000px;height:1600px">{kart}</div>', 2000, 1600, f"highlights{ek}.jpg", 88)


def gif(s):
    """Üç hareket yan yana, kesintisiz döngü."""
    L, N, W, Y = [("goblet", 3.6), ("curl", 3.2), ("omuzpres", 3.2)], 32, 240, 250
    zemin = Image.new("RGB", (W * 3, Y), (30, 26, 62))
    parla = Image.radial_gradient("L").resize((W * 3 + 200, Y + 260)).crop((100, 100, W * 3 + 100, Y + 100))
    zemin = Image.composite(zemin, Image.new("RGB", (W * 3, Y), (88, 76, 172)), parla)
    kare = []
    for i in range(N):
        z = zemin.copy()
        for j, (id_, d) in enumerate(L):
            u = s.shizu(W * 2, Y * 2, id=id_, t=(i / N) * d, tip="ort" if id_ == "goblet" else "cift", mat=False, cam={"h": 2.12, "w": 1.5, "t": [.02, .96, 0]})
            r = Image.open(io.BytesIO(base64.b64decode(u.split(",")[1]))).convert("RGBA").resize((W, Y), Image.LANCZOS)
            z.paste(r, (W * j, 0), r)
        kare.append(z)
    palet = kare[N // 2].quantize(230, method=Image.Quantize.MAXCOVERAGE, kmeans=4)
    kare = [k.quantize(palette=palet, dither=Image.Dither.FLOYDSTEINBERG) for k in kare]
    kare[0].save(HEDEF / "shizu.gif", save_all=True, append_images=kare[1:], duration=100, loop=0, optimize=True)
    print("shizu.gif", kare[0].size, (HEDEF / "shizu.gif").stat().st_size)


def site(s):
    """github.io sitesinin kapağı"""
    u = cizim()
    s.resim(f'<div style="width:1200px;height:1200px;background:radial-gradient(60% 60% at 50% 42%,#6a5bd0,#2c2660 60%,#0c0d12);text-align:center"><img src="{u}" style="height:1130px;margin-top:40px"></div>', 1200, 1200, "../../../site/shizu.jpg", 88)


def paylas(s):
    """bağlantı paylaşılınca görünen banner"""
    u, ar = cizim(), cizim(2)
    for ek, a, b, h in (("", "100 days with the dumbbells", "you have at home.", ("58 MOVES IN 3D", "FREE", "ANDROID + WEB")),
                        ("-tr", "Evdeki dambellerle", "100 günlük program.", ("58 HAREKET 3D", "ÜCRETSİZ", "ANDROID + WEB"))):
        hap = "".join(f'<span class="m" style="font-weight:700;font-size:20px;padding:11px 20px;border-radius:99px;border:2px solid {c}88;color:{c};background:#0d1016">{t}</span>' for t, c in zip(h, ("#3ddc97", "#8f82ff", "#3fc1b0")))
        s.resim(f"""<div style="position:relative;width:1200px;height:630px;overflow:hidden">
        <div style="position:absolute;inset:0;left:420px;background:radial-gradient(62% 80% at 56% 46%,#6a5bd0,#2c2660 60%,#14122a)"></div>
        <img src="{ar}" style="position:absolute;left:890px;top:46px;height:550px;opacity:.38"><img src="{u}" style="position:absolute;left:690px;top:12px;height:634px"><div style="position:absolute;inset:0;background:linear-gradient(90deg,#0b0d12 40%,#0b0d1200 64%)"></div>
        <div style="position:absolute;left:64px;top:140px;font-weight:800;font-size:132px;letter-spacing:-.03em;line-height:1"><span style="color:#8f82ff">SHIZ</span>FIT</div>
        <div style="position:absolute;left:68px;top:300px;font-size:42px;line-height:1.36;letter-spacing:-.02em;color:#e3e6ee">{a}<br>{b}</div>
        <div style="position:absolute;left:66px;top:468px;display:flex;gap:12px">{hap}</div></div>""", 1200, 630, f"../../../site/paylas{ek}.jpg", 88)


def ekran(s):
    sayfa = TMP / "web.html"
    subprocess.run([sys.executable, str(KOK / "araclar/build_web.py"), "--web", str(sayfa)], check=True, stdout=subprocess.DEVNULL)
    bugun = datetime.date.today()
    tema = ["itis", "cekis", "bacak", "top", "ust", "alt", "top"]
    log = [{"d": str(bugun - datetime.timedelta(days=17 - i)), "t": tema[i % 7], "c": 14 + i % 5, "v": 420 + 35 * i,
            "l": [{"id": "sinav", "r": [8 + i // 3, 8], "kg": 0}, {"id": "omuzpres", "r": [9 + i // 4, 9], "kg": 5}, {"id": "tekkolrow", "r": [11 + i // 3, 11], "kg": 5}, {"id": "goblet", "r": [12 + i // 3, 12], "kg": 5}]} for i in range(17)]
    durum = {"v": 2, "log": log, "hafta": [{"on": 1, "t": "19:00", "tema": "itis"}] * 7, "ov": {}, "tOz": {}, "ex": {}, "testler": [], "ses": 1, "dinK": 1, "hazir": 1, "g3": 1, "giy": 0,
             "p": {"hedef": "kas", "dam": [{"kg": 5, "ad": 1}], "test": {"P": 14, "S": 25, "K": 45, "O": 12, "R": 14, "kg": 5}, "bel": 0, "gun": 5, "sure": 45}}
    for ek, dil in (("", "en"), ("-tr", "tr")):
        c = s.b.new_context(viewport={"width": 390, "height": 800}, device_scale_factor=2, locale=dil)
        g = c.new_page()
        g.add_init_script(f"localStorage.setItem('dil',{json.dumps(dil)});if(!localStorage.getItem('fistik100'))localStorage.setItem('fistik100',{json.dumps(json.dumps(durum))})")
        g.goto(sayfa.as_uri())
        bas = lambda q: g.evaluate("q=>document.querySelector(q).click()", q)

        def cek(ad, ms=1500):
            g.wait_for_timeout(ms)
            i = Image.open(io.BytesIO(g.screenshot())).convert("RGB")
            i.quantize(palette=i.quantize(256, method=Image.Quantize.MAXCOVERAGE, kmeans=3), dither=Image.Dither.FLOYDSTEINBERG).save(HEDEF / f"app-{ad}{ek}.png", optimize=True)
            print(f"app-{ad}{ek}.png", (HEDEF / f"app-{ad}{ek}.png").stat().st_size)
        cek("bugun")
        bas("#n-hareket"); cek("hareketler", 400)
        bas("#n-gelisim"); cek("gelisim", 400)
        bas("#n-hareket"); bas("[data-har=rdl]"); bas('[data-bak="2"]'); cek("dogru", 2600)
        bas(".yaprak [data-kapat]"); bas("#n-bugun"); bas("[data-ayarla]"); g.fill("#aydk", "20"); g.evaluate("document.activeElement.blur()"); cek("ayarla", 500)
        bas("[data-aybas]")
        for _ in range(4):
            bas("[data-oileri]")
        bas("#oana"); g.wait_for_function("parseInt(document.querySelector('#osay').textContent)>=2", timeout=60000); cek("antrenman", 100)
        c.close()


if __name__ == "__main__":
    HEDEF.mkdir(parents=True, exist_ok=True)
    istenen = sys.argv[1:] or ["kapak", "serit", "vitrin", "gif", "ekran", "site", "paylas"]
    with sync_playwright() as p:
        st = Studyo(p)
        for ad in istenen:
            {"kapak": kapak, "serit": serit, "vitrin": vitrin, "gif": gif, "ekran": ekran, "site": site, "paylas": paylas}[ad](st)
