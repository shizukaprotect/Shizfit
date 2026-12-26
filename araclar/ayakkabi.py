"""Shizu'nun ayakkabısı: bu proje için sıfırdan tasarlandı, hiçbir markanın modelinden alınmadı.
Ölçüler maskot çiziminin noktası cinsinden. Yerel eksen: x yan, y aşağı (yer 867), z burun yönü."""
import numpy as np

YER = 867.0
# u (topuk 0, burun 1), yarı en, sayanın üstü, tabanın üstü, tabanın altı (yerden yükseklik)
KALIP = [(0, 10, 40, 24, 5), (.03, 20, 50, 25, 2), (.09, 26, 54, 25, 0), (.20, 28.5, 53, 23, 0), (.36, 29, 51, 20, 0), (.48, 29, 47, 18, 0), (.60, 31, 36, 17, 0), (.74, 32.5, 28, 16, .5), (.87, 28, 23.5, 15, 3), (.95, 19, 20, 14.5, 6), (1, 7, 16, 14, 9)]
Z0, BOYU = -77.0, 154.0


def kesit(u):
    from build_model import ara
    return ara(KALIP, np.clip(u, 0, 1))


def ust_nokta(u, aci, pay=0.0):
    """sayanın yüzeyinde bir nokta; aci: tepeden yana doğru (radyan)"""
    a = kesit(np.atleast_1d(u))[0]
    w, h, t = a[0] * .955 + pay, a[1] - a[2] + 3 + pay, a[2] - 3
    k = lambda v: np.sign(v) * abs(v) ** (2 / 2.25)
    return np.array([w * k(np.sin(aci)), YER - t - h * k(np.cos(aci)), Z0 + BOYU * float(np.atleast_1d(u)[0])])


def saya(n, m):
    u = np.unique(np.concatenate([np.linspace(0, .12, m // 5), np.linspace(.12, .86, m // 2), np.linspace(.86, 1, m // 4)]))
    a, f = kesit(u), np.linspace(-np.pi, np.pi, n + 1)
    us = 2 / (2.25 + 2.6 * np.clip((.47 - u) / .10, 0, 1))[:, None]  # bilek çevresi dolgun
    k = lambda v: np.sign(v) * np.abs(v) ** us
    x = a[:, :1] * .955 * k(np.sin(f))
    y = (a[:, 2:3] - 3) + np.where(np.cos(f) > 0, (a[:, 1:2] - a[:, 2:3] + 3) * np.abs(k(np.cos(f))), -4 * np.abs(np.cos(f)))
    return np.dstack([x, YER - y, np.repeat((Z0 + BOYU * u)[:, None], n + 1, 1)])


def taban(n, m):
    u = np.unique(np.concatenate([np.linspace(0, .12, m // 5), np.linspace(.12, .86, m // 2), np.linspace(.86, 1, m // 4)]))
    a, f = kesit(u), np.linspace(-np.pi, np.pi, n + 1)
    k = lambda v, p: np.sign(v) * np.abs(v) ** p
    dal = 1.6 * np.sin(u * 26)
    w = (a[:, 0] + 2.6)[:, None] + (dal[:, None] * np.abs(np.sin(f)))
    ust, alt = a[:, 2:3] + (dal[:, None] * .7), a[:, 3:4]
    x = w * k(np.sin(f), .38)
    y = (ust + alt) / 2 + (ust - alt) / 2 * k(np.cos(f), .42)
    z = Z0 - 2.5 + (BOYU + 5) * u
    return np.dstack([x, YER - y, np.repeat(z[:, None], n + 1, 1)])


def ekler(tup_yol):
    """bağcık, bilek halkası, bant ve topuk ilmeği: (ad, konum)"""
    o = []
    q = np.linspace(0, 2 * np.pi, 25)
    yk = 51  # ağzın yerden yüksekliği
    halka = [(26.2 * np.sin(t), YER - yk + 1.5 * np.cos(t) + 1.5, -29 + 28 * np.cos(t)) for t in q + np.pi]  # önde biraz alçak
    o.append(("halka", tup_yol(halka, [4.2] * 5, 10, 26, True)))
    for i, u in enumerate(np.linspace(.50, .69, 5)):
        o.append((f"bagcik{i}", tup_yol([ust_nokta(u + .012 * np.cos(t * 2), t, 1.0) for t in np.linspace(-.80, .80, 9)], [1.2, 1.9, 1.9, 1.9, 1.2], 8, 9)))
    a = kesit(np.array([.02]))[0][1]
    o.append(("ilmek", tup_yol([(0, YER - a + 18, Z0 + 1), (0, YER - a + 7, Z0 - 2.5), (0, YER - a - 3, Z0 - 1), (0, YER - a - 3, Z0 + 5)], [2.6, 2.8, 2.8, 2.4], 8, 9)))
    return o


SIYAH, BEYAZ, MOR = (np.array(v, np.float32) for v in ((30, 27, 38), (236, 233, 240), (112, 66, 226)))


def renk(ad, p, n):
    """parçanın yerel konumuna göre rengi"""
    x, y, z = p[..., 0], YER - p[..., 1], p[..., 2]
    u = (z - Z0) / BOYU
    isik = np.clip(.80 - .24 * n[..., 1], .5, 1.05)[..., None]
    yum = lambda v, a, b: np.clip((v - a) / (b - a), 0, 1)[..., None]
    if ad == "taban":
        a = kesit(u.ravel()).reshape(u.shape + (4,))
        ort = (y - a[..., 3]) / np.maximum(1, a[..., 2] - a[..., 3])
        o = np.broadcast_to(BEYAZ, p.shape).copy()
        serit = np.abs(ort - (.48 + .20 * np.sin(u * 9 + .6))) < .085
        o = np.where(serit[..., None], MOR, o)
        alt = yum(-ort, -.17, -.12)
        return (o * (1 - alt) + SIYAH * alt) * isik
    if ad == "saya":
        orgu = 1 + .10 * np.sin(z * 2.4 + np.abs(x) * .4) * np.sin(y * 2.4)
        o = SIYAH * 1.15 * orgu[..., None]
        # topuk sarması ve burun koruması
        t = yum(-(u + (y - 24) * .0052), -.27, -.262)
        o = o * (1 - t) + MOR * (.95 + .05 * orgu[..., None]) * t
        b = yum(u - (y - 14) * .012, .845, .853)
        o = o * (1 - b) + BEYAZ * b
        return o * isik
    if ad.startswith("bagcik"):
        return np.broadcast_to(BEYAZ, p.shape) * isik
    if ad == "ilmek":
        return np.broadcast_to(MOR, p.shape) * isik
    return np.broadcast_to(SIYAH * 1.3, p.shape) * isik
