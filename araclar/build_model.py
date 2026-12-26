#!/usr/bin/env python3
"""tasarim/shizu.png'den iskeletli 3B Shizu üretir: tasarim/shizu.glb ve uygulamanın kullandığı sade kopyası web/model.js
En ön görünümden, derinlik yan görünümden, renk dört görünümün hepsinden gelir. Gerekenler: opencv, numpy, pillow."""
import base64
import io
import json
import pathlib
import struct

import cv2
import numpy as np
from PIL import Image

import ayakkabi as AY
from build_shizu import BOY, KAYNAK, YER, kes

KOK = pathlib.Path(__file__).resolve().parent.parent
OX, OA, OZ, OZ3, OY, OLCEK = 215., 854., 535., 1193., 867., 1.80 / 856  # sayfadaki orta çizgiler, 1.80 m boy
S = 2  # doku büyütme
TEN = np.array([1.0, .985, 1.015], np.float32)  # fok beyazı


def beyaz(l):
    """resimdeki kürkün parlaklığını fok beyazına çeker; kas gölgeleri kalır"""
    return np.clip(226 - (196 - l) * .70, 100, 236)



# ---------- görünümler: kenardaki mor ışık ve zemin dokuya karışmasın ----------
def gorunum():
    o = []
    for i in range(4):
        k = np.array(kes(i, ham=True))
        m = (k[..., 3] > 200).astype(np.uint8)
        m[:3] = 0
        ic = cv2.erode(m, np.ones((3, 3), np.uint8), iterations=2)
        _, l = cv2.distanceTransformWithLabels(1 - ic, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        harita = np.zeros((l.max() + 1, 3), np.uint8)
        harita[l[ic > 0]] = k[..., :3][ic > 0]
        r = np.where(ic[..., None] > 0, k[..., :3], harita[l])
        b = cv2.copyMakeBorder(r, 0, 0, 60, 60, cv2.BORDER_REPLICATE)
        o.append((b.astype(np.float32), YER[i][0] - 60))
    for i, (x0, x1, y0, y1) in ((0, (158, 288, 190, 272)), (2, (782, 930, 163, 270))):  # göğüs ve sırt yazısı temiz logodan yeniden basılır
        b, a = o[i]
        m = np.zeros(b.shape[:2], np.uint8)
        m[y0:y1, x0 - a:x1 - a] = (cv2.dilate((b.max(-1) > 62).astype(np.uint8), np.ones((5, 5)))[y0:y1, x0 - a:x1 - a]) * 255
        o[i] = (cv2.inpaint(np.clip(b, 0, 255).astype(np.uint8), m, 4, cv2.INPAINT_TELEA).astype(np.float32), a)
    # yan görünümde elin örttüğü şort: altındaki satırlarla kapatılır
    for i in (1, 3):
        b, _ = o[i]
        o.append((b.copy(), o[i][1]))
        c = o[-1][0]
        se = (493, 540) if i == 1 else (1186, 1214)
        for y in range(385, 562):  # şeridin dışı düz siyah: logo zaten ön görünümden geliyor
            for d in (b, c):
                g = d[y] @ np.array([.3, .5, .2], np.float32)
                sx = np.arange(d.shape[1]) + o[i][1]
                if d is c:
                    d[y] = np.where(((sx > se[0]) & (sx < se[1]))[:, None], d[y], np.array([.95, .85, 1.25], np.float32) * np.minimum(g, 13)[:, None])
        b = c.copy()
        for y in range(385, 497):
            c[y] = b[497 + (497 - y) % 56 if (497 - y) // 56 % 2 == 0 else 553 - (497 - y) % 56]
    # baş: gözlük ve kulaklık ayrı parça, altlarına kürk doldurulur (6 ön, 7 sağ, 8 sol)
    for i, kutular in ((0, [(168, 262, 56, 94), (198, 238, 74, 118)]), (1, [(572, 607, 58, 97), (492, 556, 48, 114), (596, 640, 80, 106), (584, 607, 104, 122)]), (3, [(1119, 1158, 58, 97), (1160, 1226, 48, 114), (1084, 1132, 80, 106), (1119, 1146, 104, 122)])):
        b, a = o[i]
        m = np.zeros(b.shape[:2], np.uint8)
        for x0, x1, y0, y1 in kutular:
            m[y0:y1, x0 - a:x1 - a] = 255
        burun = np.zeros_like(m)
        nx = (206, 230) if i == 0 else (603, 640) if i == 1 else (1080, 1125)
        burun[78 if i == 0 else 84:104, nx[0] - a:nx[1] - a] = 1
        if i:
            m[62:73, (550 if i == 1 else 1150) - a:(580 if i == 1 else 1166) - a] = 0  # gözlük sapı kalsın
        c = cv2.inpaint(np.clip(b, 0, 255).astype(np.uint8), m, 5, cv2.INPAINT_TELEA).astype(np.float32)
        w = np.zeros(m.shape, np.float32)  # resmin gölgesi yüzeye leke olarak yapışmasın: burun ve ağız dışında ışık eşitlenir
        w[60:176] = 1
        if i == 0:
            pass
        dolu = np.where(w > 0, c.mean(-1), 175).astype(np.float32)
        kaz = np.clip(176 / np.maximum(40, cv2.GaussianBlur(dolu, (0, 0), 7)), .9, 2.2)
        w = cv2.GaussianBlur(w, (0, 0), 4)[..., None]
        o.append((np.clip(c * (1 + (kaz[..., None] - 1) * .85 * w), 0, 226), a))
    return o


LOGO = np.array(Image.open(KAYNAK).convert("RGB").crop((1088, 950, 1284, 1110))).astype(np.float32)


def damga(o, s, t, maske, koyu=False):
    """resimdeki temiz logoyu basar. s, t: logonun içinde -1..1; koyu: beyaz kumaşa siyah yazı"""
    h, w = LOGO.shape[:2]
    c = cv2.remap(LOGO, ((s + 1) / 2 * w).astype(np.float32), ((t + 1) / 2 * h).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    a = np.clip((c.max(-1) - 60) / 90, 0, 1) * maske * (np.abs(s) < .99) * (np.abs(t) < .99)
    if koyu:
        mor = (c[..., 2] - c[..., 1] > 70)[..., None]
        c = np.where(mor, np.array([92, 40, 190], np.float32), np.array([24, 21, 32], np.float32))
    return o * (1 - a[..., None]) + c * a[..., None]


def al(g, x, y):
    b, a = g
    return cv2.remap(b, (x - a).astype(np.float32), np.clip(y, 0, BOY - 14).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


# ---------- parçalar: y, ön görünümde sol-sağ, yan görünümde arka-ön ----------
KOL = [(169, 100, 120, 494, 518), (173, 88, 127, 482, 532), (180, 75, 131, 471, 545), (191, 65, 133, 461, 556), (206, 59, 133, 455, 561), (225, 57, 132, 453, 560), (242, 53, 127, 455, 553),
       (254, 48, 123, 458, 549), (270, 46, 121, 459, 549), (290, 45, 119, 462, 549), (308, 40, 112, 468, 547), (322, 37, 105, 472, 546), (345, 32, 101, 477, 551), (368, 32, 97, 487, 553), (386, 34, 86, 501, 556),
       (391, 34, 84, 507, 560), (400, 34, 84, 512, 567), (420, 35, 83, 521, 575), (436, 36, 84, 532, 578), (441, 40, 84, 535, 580), (450, 40, 86, 535, 588), (462, 39, 86, 536, 591), (474, 40, 84, 537, 590), (483, 43, 80, 540, 588), (488, 50, 74, 547, 581)]
BACAK = [(394, 150, 205, 495, 590), (406, 134, 213, 482, 604), (420, 125, 216, 475, 612), (460, 112, 217, 474, 618), (490, 103, 216, 477, 619), (530, 95, 207, 475, 612), (556, 92, 204, 474, 606), (564, 95, 202, 476, 602),
         (566, 104, 190, 487, 592), (590, 106, 186, 489, 582), (616, 107, 172, 487, 561), (640, 96, 172, 473, 551), (660, 90, 174, 464, 546), (680, 90, 174, 465, 541), (700, 97, 166, 471, 535), (713, 98, 157, 475, 531),
         (715, 95, 157, 474, 533), (745, 99, 150, 479, 531), (764, 97, 148, 479, 531), (790, 99, 147, 481, 531), (810, 100, 146, 481, 531), (822, 106, 140, 488, 524)]
GOVDE = [(139, 172, 258, 484, 530), (146, 154, 276, 470, 550), (153, 137, 293, 463, 556), (160, 119, 311, 458, 562), (167, 102, 328, 454, 568), (180, 94, 336, 448, 580), (200, 95, 335, 443, 602), (220, 100, 330, 442, 618), (250, 111, 319, 444, 622), (268, 119, 311, 447, 621),
         (288, 126, 304, 453, 616), (310, 134, 296, 461, 610), (340, 146, 286, 469, 610), (365, 143, 288, 474, 610), (380, 136, 294, 479, 609), (397, 131, 303, 482, 611), (403, 136, 298, 485, 606), (425, 134, 296, 484, 607), (450, 130, 300, 484, 609),
         (475, 128, 302, 480, 612), (495, 158, 272, 496, 600), (505, 190, 240, 525, 575)]
BAS = [(20, 200, 230, 525, 551), (28, 188, 242, 510, 566), (42, 178, 252, 497, 580), (58, 174, 257, 490, 588), (75, 173, 258, 489, 590), (90, 172, 259, 488, 589), (105, 172, 259, 488, 584), (120, 172, 258, 487, 575), (135, 171, 260, 485, 571), (150, 169, 262, 481, 569), (165, 170, 260, 478, 571), (190, 176, 254, 482, 566)]
BURUN = [(64, 214, 216, 545, 560), (70, 199, 231, 530, 588), (77, 192, 238, 530, 603), (86, 189, 241, 530, 611), (97, 188, 242, 530, 613), (108, 190, 240, 530, 610), (118, 194, 236, 530, 602), (127, 200, 230, 530, 589), (135, 208, 222, 535, 570), (139, 214, 216, 545, 555)]
UC = [(80.5, 209, 221, 594, 608), (82, 206, 224, 592, 613), (86, 205, 225, 591, 616.5), (90, 207, 223, 592, 616.5), (93.5, 211, 219, 594, 614), (95.5, 213.5, 216.5, 598, 609)]
SAPKA = [(17, 207, 224, 528, 548), (19, 198, 233, 518, 558), (24, 189, 242, 508, 568), (33, 180, 251, 498, 579), (45, 174, 258, 491, 587), (58, 171, 262, 487, 590), (67, 171, 262, 486, 590), (71, 173, 260, 488, 586)]


def ara(T, y):
    """tek yönlü kübik ara değer (basamaklar taşma yapmaz)"""
    T = np.array(T, float)
    h, d = np.diff(T[:, 0]), np.diff(T[:, 1:], axis=0) / np.diff(T[:, 0])[:, None]
    m = np.vstack([d[:1], np.where(d[1:] * d[:-1] > 0, 2 * d[1:] * d[:-1] / np.where(d[1:] + d[:-1] == 0, 1, d[1:] + d[:-1]), 0), d[-1:]])
    i = np.clip(np.searchsorted(T[:, 0], y, "right") - 1, 0, len(h) - 1)
    t = ((y - T[i, 0]) / h[i])[:, None]
    H = h[i][:, None]
    return (2 * t**3 - 3 * t**2 + 1) * T[i, 1:] + (t**3 - 2 * t**2 + t) * H * m[i] + (-2 * t**3 + 3 * t**2) * T[i + 1, 1:] + (t**3 - t**2) * H * m[i + 1]


SADE = 1  # büyüdükçe örgü seyrekleşir (uygulama)
KESKIN = (565, 714)


def duzgun(T, y, sig):
    """ara() sonucu, boyuna yumuşatılmış; keskin satırların iki yanı birbirine karışmaz"""
    if not sig:
        return ara(T, y)
    g = np.arange(T[0][0], T[-1][0] + .25, .5)
    A, o = ara(T, g), []
    kes_ = [k for k in KESKIN if T is BACAK]
    bol = lambda v: np.searchsorted(kes_, v) if kes_ else np.zeros(len(v), int)
    for i in range(A.shape[1]):
        c = np.zeros(len(g))
        for b in np.unique(bol(g)):
            m = np.nonzero(bol(g) == b)[0]
            q = np.pad(A[m, i], 60, mode="reflect", reflect_type="odd")
            w = np.exp(-(np.arange(-40, 41) * .5) ** 2 / (2 * sig * sig))
            c[m] = np.convolve(q, w / w.sum(), "same")[60:-60]
        o.append(np.interp(y, g, c))
    return np.stack(o, 1)



def tup(T, n, us, satir, sig=5):
    """yatay kesitlerden boru. Dönen: konum (satır, n+1, 3) sayfa biriminde x (orta 0), y, z"""
    n, satir = int(n / SADE) // 2 * 2, int(satir / SADE)
    kes_ = [k + d for k in KESKIN for d in (-1, 1)] if T is BACAK else []
    y = np.unique(np.concatenate([np.linspace(T[0][0], T[-1][0], satir), T[0][0] + np.array([1.5, 4]) if sig else [], T[-1][0] - np.array([1.5, 4]) if sig else [], kes_]))
    a = duzgun(T, y, sig)
    f = np.linspace(0, 2 * np.pi, n + 1)
    c, s = np.cos(f), np.sin(f)
    k = lambda v: np.sign(v) * np.abs(v) ** (2 / us)
    x = ((a[:, 0] + a[:, 1]) / 2 - OX)[:, None] + (a[:, 1] - a[:, 0])[:, None] / 2 * -k(s)
    z = ((a[:, 2] + a[:, 3]) / 2 - OZ)[:, None] + (a[:, 3] - a[:, 2])[:, None] / 2 * -k(c)
    return kapat(np.dstack([x, np.repeat(y[:, None], n + 1, 1), z]))


def kapat(P):
    """iki ucu ortada birleşen satırla kapatır"""
    m = lambda s: np.repeat(s[:-1].mean(0)[None, None], P.shape[1], 1)
    return np.vstack([m(P[0]), P, m(P[-1])])


def ayna(P):
    Q = P[:, ::-1].copy()
    Q[..., 0] *= -1
    return Q


def bas_yuzey():
    """kafa ile burun tek yüzey: her yükseklikte iki kesitin yumuşak birleşimi"""
    n, y = int(72 / SADE) // 2 * 2, np.unique(np.concatenate([np.linspace(BAS[0][0], 62, int(8 / SADE)), np.linspace(66, 136, int(34 / SADE)), np.linspace(140, BAS[-1][0], int(12 / SADE))]))
    a, b = duzgun(BAS, y, 3), duzgun(BURUN, np.clip(y, 64, 139), 3)
    u = np.linspace(-1, 1, n + 1)
    f = np.pi * (u - .32 * np.sin(np.pi * u) / np.pi * 1.0)[::-1]  # önde daha sık; dikiş arkada
    c, k = np.cos(f), np.sin(f)
    zm = (a[:, 2] + a[:, 3]) / 2

    def uzak(t, us):
        rx, rz, z0 = (t[:, 1] - t[:, 0])[:, None] / 2, (t[:, 3] - t[:, 2])[:, None] / 2, ((t[:, 2] + t[:, 3]) / 2 - zm)[:, None]
        ic, dis = np.zeros((len(y), n + 1)), np.full((len(y), n + 1), 140.)
        for _ in range(26):
            o = (ic + dis) / 2
            icte = np.abs(o * k / rx) ** us + np.abs((o * c - z0) / rz) ** us < 1
            ic, dis = np.where(icte, o, ic), np.where(icte, dis, o)
        return ic
    r1, r2 = uzak(a, 2.2), uzak(b, 2.1)
    r2 = np.where(((y > 64) & (y < 139))[:, None], r2, 0)
    h = np.maximum(0, 9 - np.abs(r1 - r2)) / 9
    r0 = np.maximum(r1, r2) + h * h * 9 / 4
    return kapat(np.dstack([((a[:, 0] + a[:, 1]) / 2 - OX)[:, None] + r0 * k, np.repeat(y[:, None], n + 1, 1), (zm - OZ)[:, None] + r0 * c]))


def tup_yol(yol, yari, n=10, m=16, kapali=False):
    """parmak: noktalardan geçen yuvarlak uçlu boru"""
    n, m = max(8, int(n * 1.6 / SADE) // 2 * 2), max(9, int(m * 1.3 / SADE))
    yol = np.array(yol, float)
    b = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(yol, axis=0), axis=1))])
    t = np.linspace(0, b[-1], 80)
    q = np.stack([np.interp(t, b, yol[:, i]) for i in range(3)], 1)
    for _ in range(2):
        q[1:-1] = cv2.blur(np.pad(q, ((6, 6), (0, 0)), mode="edge").astype(np.float64), (1, 5))[6:-6][1:-1]
    u = np.concatenate([[0, .012, .04], np.linspace(.09, .91, m), [.96, .988, 1]]) * 79
    p = np.stack([np.interp(u, np.arange(80), q[:, i]) for i in range(3)], 1)
    d = np.gradient(p, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    e = np.cross(d, np.eye(3)[np.abs(d).max(0).argmin()])  # yola en dik eksen
    e /= np.linalg.norm(e, axis=1, keepdims=True)
    w = np.cross(d, e)
    ra = np.interp(u, np.linspace(0, 79, len(yari)), yari) * np.concatenate([[.25, .55, .85], np.ones(m), [.85, .55, .25]])
    if kapali:  # halka: iki uç aynı yerde birleşir
        ra = np.interp(u, np.linspace(0, 79, len(yari)), yari)
    f = np.linspace(0, 2 * np.pi, n + 1)
    return kapat(p[:, None] + ra[:, None, None] * (np.cos(f)[None, :, None] * e[:, None] + np.sin(f)[None, :, None] * w[:, None]))


def parmaklar():
    """insan eli. Önce yumruk (dört parmak, başparmak), sonra yere basan açık el ve saran el; ölçüler elin ortasına göre"""
    o, cx, cy, cz = [], 63 - OX, 466, 563 - OZ
    # z yeri, boy, kalınlık: işaret, orta, yüzük, serçe
    P4 = ((20.5, .95, .97), (6.6, 1.05, 1.0), (-7.4, 1.0, .96), (-20.2, .86, .83))
    kal = [7.0, 7.9, 7.5, 7.6, 8.5, 7.4, 7.2, 7.8, 7.0, 6.2]  # boğumlarda kalın, arada ince
    for dz, k, e in P4:
        yol = [(-13, -2), (-15.5, 15), (-10, 23.5 * k), (3, 26 * k), (15, 25 * k), (22, 16 * k), (23, 6), (20, -3), (13, -7), (8, -7)]
        o.append(tup_yol([(cx + a, cy + b, cz + dz * (1 - .012 * j)) for j, (a, b) in enumerate(yol)], [q * e for q in kal]))
    o.append(tup_yol([(cx + a, cy + b, cz + d) for a, b, d in ((-3, -20, 10), (6, -15, 18), (17, -8, 24), (26, 0, 23), (31, 7, 16), (33, 12, 8), (33, 15, 1))], [9, 10.5, 9.4, 8.4, 8.8, 7.6, 6.4]))
    q = np.linspace(-1, 1, 9)  # avucun içi: kapalı yumrukta boşluk görünmesin
    o.append(tup_yol([(cx + 2, cy + 7, cz + 25 * v) for v in q], 15.5 * np.sqrt(1 - .45 * q**2)))
    for i, (dz, k, e) in enumerate(P4):
        L, ac = 41 * k, (1 - i) * .10 + .03  # parmaklar hafifçe yelpaze açılır
        yol = [(-4, 6), (4, 14), (11, 20), (16, 20 + L * .30), (18, 20 + L * .52), (18.5, 20 + L * .78), (19, 20 + L)]
        o.append(tup_yol([(cx + a, cy + b, cz + dz * .98 + max(0, b - 14) * ac) for a, b in yol], [q * e for q in (7, 8.6, 8.2, 7.4, 7.9, 7.0, 6.0)]))
    o.append(tup_yol([(cx + a, cy + b, cz + d) for a, b, d in ((2, -20, 12), (9, -12, 23), (14, -2, 33), (17, 8, 40), (18, 18, 45))], [9, 10, 8.6, 8.2, 6.6]))
    for dz, k, e in P4:  # saran el: parmaklar bir şeyin çevresinde yarı kapalı
        L = 44 * k
        yol = [(-4, 6), (3, 14), (7, 21), (9, 21 + L * .30), (13, 21 + L * .52), (21, 21 + L * .70), (32, 21 + L * .78)]
        o.append(tup_yol([(cx + a, cy + b, cz + dz + max(0, b - 14) * .02 * np.sign(dz)) for a, b in yol], [q * e for q in (7, 8.6, 8.2, 7.6, 8.0, 7.2, 6.0)]))
    o.append(tup_yol([(cx + a, cy + b, cz + d) for a, b, d in ((2, -20, 12), (9, -12, 23), (17, -3, 32), (27, 4, 37), (37, 10, 38))], [9, 10, 8.6, 8.2, 6.6]))
    return o


def don(P, der, mx, mz):
    c, s = np.cos(np.radians(der)), np.sin(np.radians(der))
    x, z = P[..., 0] - mx, P[..., 2] - mz
    Q = P.copy()
    Q[..., 0], Q[..., 2] = mx + c * x + s * z, mz - s * x + c * z
    return Q


def kulak():
    """kulaklık kapağı: x ekseni boyunca dönen kesit"""
    prof = [(-69, 0), (-69, 14), (-68, 19), (-65, 22), (-60, 23.5), (-52, 24), (-50, 22.5), (-48, 22.5), (-40, 22), (-36, 18)]
    f = np.linspace(0, 2 * np.pi, int(32 / SADE) + 1)
    return np.array([[(x, 82 + r * 1.02 * np.cos(q), -12 + r * np.sin(q)) for q in f] for x, r in prof], float)


def bant():
    """kulaklığın baş bandı"""
    P = []
    for q in np.linspace(np.pi * 1.02, -.02 * np.pi, int(40 / SADE) + 1):
        cx, cy = 58.5 * np.cos(q), 66 - 51 * np.sin(q)
        nx, ny = np.cos(q), -np.sin(q)
        z0, en = -13 + 14 * max(0, np.sin(q)), 7 + 6 * max(0, np.sin(q))
        kesit = [(-3.6, -1), (3.0, -1), (4, -.6), (4, .6), (3.0, 1), (-3.6, 1), (-3.6, -1)]
        P.append([(cx + nx * u, cy + ny * u, z0 + en * v) for u, v in kesit])
    return np.array(P, float)


YAKA = (55, 51, -8)  # üstten bakınca yakanın yarı eni, yarı boyu ve ortası


def yaka():
    """tişörtün mor yakası: boynu saran yassı halka"""
    m = int(72 / SADE)
    q = np.linspace(0, 2 * np.pi, m + 1)
    x, z = YAKA[0] * np.sin(q), YAKA[2] + YAKA[1] * np.cos(q)
    y = np.linspace(GOVDE[0][0], 200, 500)  # yaka, gövde yüzeyinin o noktadaki yüksekliğinde durur
    a = duzgun(GOVDE, y, 5)
    xm, zm, rx, rz = (a[:, 0] + a[:, 1]) / 2 - OX, (a[:, 2] + a[:, 3]) / 2 - OZ, (a[:, 1] - a[:, 0]) / 2, (a[:, 3] - a[:, 2]) / 2
    yy = np.array([y[np.argmax(np.abs((u - xm) / rx) ** 2.5 + np.abs((w - zm) / rz) ** 2.5 < 1)] for u, w in zip(x, z)])
    w = np.array([1, 3, 5, 6, 5, 3, 1.])
    yy = np.convolve(np.concatenate([yy[-7:-1], yy, yy[1:7]]), w / w.sum(), "same")[6:-6]
    M = np.stack([x, yy, z], 1)
    P = []
    for k in range(m + 1):
        t = M[(k + 1) % m] - M[(k - 1) % m]
        t /= np.linalg.norm(t)
        dik = np.array([np.sin(q[k]), -.9, np.cos(q[k])])  # yüzeyden dışa
        dik -= t * (dik @ t)
        dik /= np.linalg.norm(dik)
        bo = np.cross(t, dik)
        P.append([M[k] + dik * a + bo * b for a, b in ((-3, -3.6), (1.2, -3.9), (2.4, -2), (2.4, 2), (1.2, 3.9), (-3, 3.6), (-3, -3.6))])
    return np.array(P, float)


def cam(yon):
    """gözlük camı: kalın çerçeveli, köşeleri yuvarlak dikdörtgen"""
    m = int(40 / SADE) // 2 * 2
    f = np.linspace(0, 2 * np.pi, m + 1)
    k = lambda v: np.sign(v) * np.abs(v) ** (2 / 5.5)
    P = []
    for o, z in ((0, 1.2), (.45, 1.2), (.78, 1.0), (.80, 2.6), (.90, 3.0), (1.0, 2.0), (1.0, -3.2), (0, -3.2)):
        x, y = 16.6 * o * k(np.sin(f)), 10.2 * o * k(np.cos(f))
        x = x * (1 - .05 * y / 10)
        x0, z0 = x + 18.6, z + 68 - .011 * (x + 18.6) ** 2
        P.append(np.stack([yon * x0, 72.5 + y, z0], 1))
    return np.array(P)


def siper():
    """şapka siperi: üst, kenar ve alt yüz"""
    P = []
    for v in (0, .35, .7, .93, 1.0, .93, .6, 0):
        alt = len(P) >= 5
        satir = []
        for q in np.linspace(-1, 1, int(24 / SADE) + 1):
            x = 46.5 * np.sin(q * 1.35) / np.sin(1.35)
            z0 = 14 + 38 * np.cos(q * 1.35)
            uz = 40 * np.cos(q * np.pi / 2) ** .55
            z = z0 + uz * v
            uc = np.cos(q * np.pi / 2) ** .4  # yanlarda şapkaya karışır
            y = 55 + 8 * v**1.4 * uc + 4.5 * (x / 46.5) ** 2 + (3.0 * uc if alt else 0) + (1.4 * uc if len(P) == 4 else 0)
            satir.append((x, y, z))
        P.append(satir)
    return np.array(P, float)


def parcalar():
    kol, bacak = tup(KOL, 40, 2.15, 80), tup(BACAK, 44, 2.25, 90)
    yer = lambda P: don(P + [0, 0, 0], -15, 0, 0) + [118 - OX, 0, 0]
    ay = [("saya", AY.saya(int(52 / SADE) // 2 * 2, int(52 / SADE))), ("taban", AY.taban(int(40 / SADE) // 2 * 2, int(52 / SADE)))] + AY.ekler(tup_yol)
    KA = {"saya": (512, 760, 300, 104), "taban": (512, 866, 300, 100), "halka": (816, 812, 96, 40), "ilmek": (816, 856, 60, 40)}
    ayaklar = []
    for ad, P in ay:
        P = kapat(P) if ad in ("saya", "taban") else P
        kutu = KA.get(ad, (816, 900, 96, 56))
        for y in "RL":
            ayaklar.append((ad + y, yer(P) if y == "R" else ayna(yer(P)), kutu, y + " ayak", {"ayakkabi": (ad, P if y == "R" else ayna(P))}))
    kl, pr = kulak(), parmaklar()
    PK = [(768, 680, 84, 60)] * 4 + [(860, 680, 84, 60), (948, 680, 70, 60)] + [(768, 744, 84, 60)] * 4 + [(860, 744, 84, 60)] + [(768, 744, 84, 60)] * 4 + [(860, 744, 84, 60)]
    #      ad, konum, doku kutusu (x, y, en, boy), kemik, seçenek
    return [("govde", tup(GOVDE, 64, 2.5, 84), (0, 0, 640, 364), "govde", {"yan": 0}),
            ("bacakR", bacak, (0, 364, 384, 396), "R bacak", {"sort": 1}), ("bacakL", ayna(bacak), (384, 364, 384, 396), "L bacak", {"sort": 1}),
            ("kolR", kol, (0, 760, 256, 336), "R kol", {"kol": 1}), ("kolL", ayna(kol), (256, 760, 256, 336), "L kol", {"kol": 1}),
            *ayaklar,
            ("bas", bas_yuzey(), (640, 0, 384, 232), "bas", {"kafa": 1}), ("sapka", tup(SAPKA, 44, 2.15, 22, 0), (640, 294, 328, 68), "bas", {"sapka": 1}),
            ("uc", tup(UC, 28, 2.2, 14, 1), (964, 234, 60, 24), "bas", {"renk": "burun"}),
            ("camR", cam(-1), (516, 972, 120, 56), "bas", {"renk": "cam"}), ("camL", cam(1), (640, 972, 120, 56), "bas", {"renk": "cam"}),
            ("sapR", tup_yol([(-36, 68, 53), (-43, 67.5, 34), (-46, 68, 8)], [2.6, 2.4, 2.2]), (764, 972, 40, 40), "bas", {"renk": "cerceve"}), ("sapL", tup_yol([(36, 68, 53), (43, 67.5, 34), (46, 68, 8)], [2.6, 2.4, 2.2]), (764, 972, 40, 40), "bas", {"renk": "cerceve"}),
            ("kopru", tup_yol([(-7, 68.5, 71), (0, 67.8, 74), (7, 68.5, 71)], [3.2, 3.0, 3.2]), (764, 972, 40, 40), "bas", {"renk": "cerceve"}), ("yaka", yaka(), (516, 1036, 300, 40), "govde", {"renk": "yaka"}),
            ("siper", siper(), (768, 364, 200, 90), "bas", {"siper": 1}),
            ("kulakR", kl, (768, 454, 128, 80), "bas", {"yuz": 1}), ("kulakL", ayna(kl), (768, 534, 128, 80), "bas", {"yuz": 1}), ("bant", bant(), (768, 614, 160, 60), "bas", {"bant": 1})] + [(f"parmak{i}{y}", P if y == "R" else ayna(P), PK[i], y + " kol", {"parmak": (.44, .74) if i < 4 else (.52,) if i == 4 else () if i == 5 else (.60,) if i in (10, 15) else (.50, .74)}) for i, P in enumerate(pr) for y in "RL"]


def normal(P):
    """ızgara yüzeyinin dışa bakan normali (y aşağı doğru)"""
    v = np.gradient(P, axis=0)
    ka = np.linalg.norm(P[:, 0] - P[:, -1], axis=1).max() < 1e-6
    if ka:
        G = np.concatenate([P[:, -2:-1], P, P[:, 1:2]], 1)
        u = (G[:, 2:] - G[:, :-2]) / 2
    else:
        u = np.gradient(P, axis=1)
    n = np.cross(u, v)
    n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-9
    return n


def yonelt(P, ad):
    """normal dışa baksın: merkezden uzaklaşma yönüyle denetlenir"""
    n = normal(P)
    if ad == "siper":
        return n if n[1, n.shape[1] // 2, 1] < 0 else -n
    m = P.mean(1, keepdims=True)
    n = n if np.sum((P - m) * n) > 0 else -n
    if ad not in ("bant", "kulakR", "kulakL", "yaka") and ad[:3] != "cam":  # kapak ucu düz yukarı ve aşağı bakar
        n[0], n[-1] = (0, -1, 0), (0, 1, 0)
    return n


def duz(renk, p, n, v, r):
    """resimden değil, düz renkten boyanan parçalar"""
    is_ = np.clip(.62 - .38 * n[..., 1:2], .3, 1)
    if renk == "burun":
        o = np.array([24, 21, 29], np.float32) * (.8 + .5 * is_)
        return o + np.exp(-((p[..., 0] / 6) ** 2 + ((p[..., 1] - 83) / 2.2) ** 2))[..., None] * 62
    if renk == "cam":
        ic = (v < 2.15)[..., None]
        yan = np.exp(-(((np.abs(p[..., 0]) - 18 + (p[..., 1] - 72) * .8) / 5) ** 2))[..., None]
        return np.where(ic, np.array([13, 11, 20], np.float32) + yan * np.array([30, 24, 52], np.float32), np.array([21, 19, 26], np.float32) * (.7 + .7 * is_))
    if renk == "yaka":
        return np.array([112, 66, 226], np.float32) * (.72 + .36 * is_)
    return np.array([20, 18, 25], np.float32) * (.7 + .7 * is_)


def boya(P, N, kutu, sec, G):
    """parçanın dokusu: her noktaya, baktığı yöndeki görünümün rengi"""
    w, h = kutu[2] * S, kutu[3] * S
    r, c = P.shape[:2]
    u, v = (np.clip(((np.arange(m * S) + .5) / S - 2.5) / (m - 5), 0, 1) * (q - 1) for m, q in ((kutu[2], c), (kutu[3], r)))
    v, u = np.meshgrid(v, u, indexing="ij")
    i, j = np.minimum(v.astype(int), r - 2), np.minimum(u.astype(int), c - 2)
    fv, fu = (v - i)[..., None], (u - j)[..., None]

    def ucgen(A):  # ekran kartı üçgenin içinde düz ara değer alır, boya da aynısını yapar
        a, b, d, e = A[i, j], A[i, j + 1], A[i + 1, j], A[i + 1, j + 1]
        return np.where(fu + fv <= 1, a + fu * (b - a) + fv * (d - a), e + (1 - fu) * (d - e) + (1 - fv) * (b - e))
    p, n = ucgen(P), ucgen(N)
    n = n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9)
    if "ayakkabi" in sec:
        return np.clip(AY.renk(sec["ayakkabi"][0], ucgen(sec["ayakkabi"][1]), n), 0, 255).astype(np.uint8)
    if "renk" in sec:
        return np.clip(duz(sec["renk"], p, n, v, r), 0, 255).astype(np.uint8)
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    if sec.get("yan", 1) == 0:  # gövdenin yanında kolun rengi alınmasın
        ks = np.interp(y, [140, 236, 246, 300, 320, 400, 430, 505], [103, 100, 89, 84, 76, 78, 84, 80])
        x = np.clip(x, -ks, ks)
    on, arka = al(G[0], x + OX, y), al(G[2], OA - x, y)
    a, b = (4, 5) if sec.get("sort") else (1, 3)
    y1 = y
    sag, sol = al(G[a], z + OZ, y1), al(G[b], OZ3 - z, y1)
    if sec.get("sapka"):
        t = np.clip((y - 42.5) / 2, 0, 1)[..., None]  # tacın altı düz kumaş
        on = on * (1 - t) + np.array([196, 14, 30], np.float32) * (1 - .16 * (np.abs(x[..., None]) / 46) ** 2) * t
    if sec.get("yuz"):
        sol = al(G[3], OZ3 - z - 10, y)
    if sec.get("kafa"):
        on, sag, sol = al(G[6], x + OX, y), al(G[7], z + OZ, y), al(G[8], OZ3 - z, y)
    if sec.get("kol"):  # yumruğun ucu: parmak altındaki gölge ve kenar rengi taşmasın
        yk = np.minimum(y, 482)
        ac = lambda c: np.where(((y > 450) & (c.max(-1) < 135))[..., None], c * .35 + np.array([112, 103, 122], np.float32), c)
        on, arka, sag = ac(al(G[0], x + OX, yk)), ac(al(G[2], OA - x, yk)), ac(al(G[1], z + OZ, yk))
    if sec.get("kol"):  # iki yan görünümde kol aynı yerde değil: doku sağdan, bilekliğin yazısı kendi yanından
        sol = np.where(((y > 388) & (y < 440))[..., None], al(G[3], OZ3 - z + 16.5, y), sag)
    if sec.get("sort"):  # yan şerit dikişin üstünde, önden de görünür
        zs = np.where(y < 562, z - 15, z)
        sag, sol = al(G[4], zs + OZ, y), al(G[5], OZ3 - zs, y)
    if sec.get("sort"):  # çorabın yazısı ayakkabının üstünde kalsın
        yc = np.where(y > 717, np.minimum(722 + (y - 717) * 1.18, 763), y)
        sag, sol = np.where((y > 700)[..., None], al(G[4], z + OZ, yc), sag), np.where((y > 700)[..., None], al(G[5], OZ3 - z, yc), sol)
    if sec.get("goz"):
        on, sag, sol = (al(g, q, 68 + (y - 63) * .75) for g, q in ((G[0], x + OX), (G[1], z + OZ), (G[3], OZ3 - z)))
    gri = lambda c, u: np.minimum(c @ np.array([.3, .5, .2], np.float32), u)[..., None] * np.array([.97, .90, 1.2], np.float32)
    if sec.get("kol"):  # bilekliğin logosu dışta tek; tişört kolunda kenar ışığı yok
        q = ((y > 386) & (y < 441))[..., None]
        on, arka = (np.where(q & ((y > 391) & (y < 433))[..., None], gri(c, 15), c) for c in (on, arka))
        ic = ((x > 0) == (n[..., 0] < 0))[..., None]
        sag, sol = (np.where(q & ic, gri(c, 15), c) for c in (sag, sol))
    if sec.get("sort"):
        q, ic = ((y > 716) & (y < 762))[..., None], ((x > 0) == (n[..., 0] < 0))[..., None]
        ak = lambda c: np.array([214, 206, 224], np.float32) * (1 + .025 * np.sin(z * 1.7 + x * 1.7))[..., None]
        on, arka = (np.where(q, ak(c), c) for c in (on, arka))
        sag, sol = (np.where(q & ic, ak(c), np.where((y < 562)[..., None] & ic, gri(c, 13), c)) for c in (sag, sol))
    k = 7 if sec.get('kafa') else 14  # yüksek: iki görünüm dar bir şeritte birleşir, kaslar çift görünmez
    nh = np.sqrt(n[..., 0] ** 2 + n[..., 2] ** 2) + 1e-6
    n = np.dstack([n[..., 0] / nh, n[..., 1], n[..., 2] / nh])
    wo, wa = np.maximum(0, n[..., 2]) ** k, np.maximum(0, -n[..., 2]) ** k
    ws, wl = np.maximum(0, -n[..., 0]) ** k, np.maximum(0, n[..., 0]) ** k
    if sec.get("yan", 1) == 0:
        ws, wl = ws * 0, wl * 0
        wo, wa = np.maximum(1e-4, n[..., 2] + .02) ** 2, np.maximum(1e-4, -n[..., 2] - .02) ** 2
    if sec.get("sort"):  # şortun logosu yana taşmasın diye önden gelen renk önde tutulur
        wo = wo * np.where(y < 556, .6, 1)
    if sec.get("on"):
        wo, wa, ws, wl = wo * 0 + 1, wa * 0, ws * 0, wl * 0
    wo = wo + 1e-4
    t = wo + wa + ws + wl
    o = (on * wo[..., None] + arka * wa[..., None] + sag * ws[..., None] + sol * wl[..., None]) / t[..., None]
    if sec.get("kol"):
        q = np.clip((236 - y) / 5, 0, 1)[..., None]
        o = o * (1 - q) + gri(o, 26) * q
    if sec.get("yan", 1) == 0:
        q = (np.clip((np.abs(n[..., 0]) - .55) * 5, 0, 1) * np.clip((np.abs(x) - 62) / 6, 0, 1))[..., None]
        q = np.maximum(q, (np.clip((185 - y) / 8, 0, 1) * np.clip((np.abs(x) - 57) / 4, 0, 1))[..., None])
        o = o * (1 - q) + gri(o, 20) * q
    if sec.get("siper"):
        d = np.array([206, 20, 34], np.float32) * (1.02 - .30 * (np.abs(x) / 46) ** 2)[..., None]
        ds = v / (r - 1) * 7
        d = d * np.where((np.abs((ds * 2.2) % 1 - .5) < .07) & (ds < 3.4), .86, 1)[..., None]  # dikiş sıraları
        o = np.where((ds < 4.4)[..., None], d, np.array([92, 8, 20], np.float32))
    ten = ((y > 272) | ((y > 250) & (o[..., 2] - o[..., 1] < 62) & (o.max(-1) > 120))) & ((y < 386) | (y > 442)) if sec.get("kol") else (y > 569) & (y < 717) if sec.get("sort") else (y > 60) & ((y < 131) | ((o[..., 2] - o[..., 1] < 64) & (o.max(-1) > 110))) if sec.get("kafa") else None
    if ten is not None:  # kürkte resimdeki mor kenar ışığı kalmasın
        g = beyaz(o @ np.array([.34, .46, .20], np.float32))[..., None] * TEN
        q = cv2.GaussianBlur(ten.astype(np.float32), (0, 0), 1.2)[..., None]
        o = o * (1 - q) + g * q
    if sec.get("kol"):
        q = np.clip((y - 483) / 6, 0, 1)[..., None]
        o = o * (1 - q) + beyaz(np.float32(192)) * TEN * q
    lum = o @ np.array([.3, .5, .2], np.float32)
    if sec.get("kol") or sec.get("sort") or sec.get("yan", 1) == 0:  # siyah kumaş her parçada aynı tonda
        q = np.clip((58 - lum) / 14, 0, 1)[..., None]
        o = o * (1 - q) + (lum[..., None] * 1.12 + 1) * np.array([1.02, .90, 1.16], np.float32) * q
    if sec.get("yan", 1) == 0:  # yaka içinde görünen boyun
        q = (np.clip((o.max(-1) - 95) / 25, 0, 1) * np.clip((62 - (o[..., 2] - o[..., 1])) / 14, 0, 1) * (y < 182) * (np.abs(x) < 58))[..., None]
        o = o * (1 - q) + beyaz(lum)[..., None] * TEN * q
        o = damga(o, (x - 8) / 60.5, (y - 231) / 49.5, n[..., 2] > .05)
        o = damga(o, -(x + 2.5) / 68.5, (y - 217) / 56, n[..., 2] < -.05)
    dis = np.sign(np.mean(x))
    if sec.get("kol"):  # bileklik: düz siyah, dışında tek logo
        q = np.clip(np.minimum(y - 389, 438 - y) / 1.2, 0, 1)[..., None]
        o = o * (1 - q) + np.array([19, 16, 24], np.float32) * (1 + .5 * (np.abs(y - 413.5) > 21)[..., None]) * q
        ac = np.arctan2(z - 10, dis * x - 156)  # yazı bileğin çevresine sarılır, öne doğru döner
        o = damga(o, -dis * (ac - .62) * 26 / 21, (y - 413.5) / 17.5, np.abs(ac - .62) < 1.2)
    if sec.get("sort"):
        q = np.clip((y - 713.6) / .8, 0, 1)[..., None]
        o = o * (1 - q) + np.array([228, 225, 231], np.float32) * (1 + .03 * np.sin(z * 1.7 + x * 1.7))[..., None] * q
        ac = np.arctan2(z + 30, dis * x - 90)
        o = damga(o, -dis * (ac - .62) * 27 / 20, (y - 732) / 15.2, np.abs(ac - .62) < 1.2, True)
        if dis > 0:
            q = (np.clip(np.minimum(y - 486, 553 - y) / 3, 0, 1) * np.clip((x - 38) / 4, 0, 1) * (n[..., 2] > 0))[..., None]
            q = q * (np.abs(n[..., 0]) < .93)[..., None]
            o = o * (1 - q) + np.minimum(cv2.GaussianBlur(lum, (0, 0), 6), 13)[..., None] * np.array([1.0, .95, 1.12], np.float32) * q
            o = damga(o, (x - 72) / 29, (y - 520) / 24, n[..., 2] > .1)
    if sec.get("parmak"):
        ku = al(G[0], 52 + 24 * np.abs(u / (c - 1) * 2 - 1), 296 + 60 * v / (r - 1))
        ku = ku @ np.array([.34, .46, .20], np.float32)
        ku = (ku - cv2.GaussianBlur(ku, (0, 0), 9)) * 1.0 + 218
        o = ku[..., None] * TEN * (1.02 - .34 * np.clip(np.abs(n[..., 2]), 0, 1) ** 3)[..., None]
        for yer in sec["parmak"]:  # boğum kıvrımları
            o = o * (1 - .22 * np.exp(-((v / (r - 1) - yer) / .013) ** 2) - .12 * np.exp(-((v / (r - 1) - yer - .035) / .011) ** 2))[..., None]
    if sec.get("kafa"):  # yüz: resmin kürk dokusu, düz ışık; ağız çizgisi yüzeye çizilir
        l = o @ np.array([.34, .46, .20], np.float32)
        kur = l - cv2.GaussianBlur(l, (0, 0), 9)
        yz = 227 + np.clip(kur, -18, 10) * 1.35 - 30 * np.clip(n[..., 1], 0, 1) ** 1.5 - 20 * np.exp(-((y - 85) / 4) ** 2) * (n[..., 2] > .3) * (np.abs(x) > 9)
        on_ = np.clip(n[..., 2] * 1.6, 0, 1)
        yz = yz - 44 * np.exp(-((y - 131 + (np.abs(x) / 40) ** 2 * 7) / 5.5) ** 2) * on_ * np.clip((52 - np.abs(x)) / 14, 0, 1)  # çene altı gölgesi
        bo = np.hypot(x / 25, (y - 101) / 19)  # burun çevresinin yuvarlağı
        yz = yz - 17 * np.exp(-((bo - 1.06) / .13) ** 2) * on_ * np.clip((y - 88) / 12, 0, 1)
        q = np.clip(np.minimum((y - 50) / 6, (146 - y) / 12), 0, 1)[..., None]
        o = o * (1 - q) + yz[..., None] * TEN * q
        ax = np.abs(x)
        agiz = np.minimum(np.abs(y - (104 + 3.7 * np.sin(np.pi * np.minimum(ax, 20) / 19))) + np.maximum(0, ax - 18.5) * 1.2, np.where((y > 94) & (y < 105), ax * 1.1, 99))
        a = np.clip(1.75 - agiz, 0, 1)[..., None] * (n[..., 2:3] > -.1)
        o = o * (1 - a) + np.array([26, 22, 32], np.float32) * a
    if sec.get("yan", 1) == 0:  # resimdeki yaka silinir, yerinde 3B yaka var
        ic = np.clip((1 - np.hypot(x / YAKA[0], (z - YAKA[2]) / YAKA[1])) * 40 + .5, 0, 1)[..., None] * (y < 190)[..., None]
        mor = np.clip((o[..., 2] - o[..., 1] - 26) / 24, 0, 1)[..., None] * (y < 186)[..., None]
        o = np.where(ic > .5, np.array([214, 210, 217], np.float32), o * (1 - mor) + np.array([19, 17, 22], np.float32) * mor)
    if sec.get("yuz"):  # kapağın dış yüzü yandan, yanağı düz mor
        yk = cv2.remap(np.array(Image.open(KAYNAK).convert("RGB")).astype(np.float32), (362 + (z + 12) * 1.8).astype(np.float32), (1021 + (y - 82) * 1.78).astype(np.float32), cv2.INTER_CUBIC)
        yz = yk  # yakın plandaki kulaklık, daha keskin
        o = np.where((v < 3.6)[..., None], yz, np.array([104, 62, 205], np.float32) * (.78 + .30 * np.clip(-n[..., 1:2], -.6, 1)))
        o = np.where((v > 5)[..., None], np.array([34, 28, 58], np.float32), o)
    if sec.get("bant"):
        ub = np.abs(np.linspace(-1, 1, h))[:, None, None]
        o = np.where(ub < .52, np.array([40, 30, 84], np.float32), np.array([100, 58, 200], np.float32)) * (.85 + .35 * np.clip(-n[..., 1:2], 0, 1))
        o = np.broadcast_to(o, p.shape)
    if sec.get("sapka"):  # resimde bandın kapattığı kumaş temizlenir; şapka ters dönünce altından mor iz çıkmasın
        o = np.clip(o, 0, 255).astype(np.uint8)
        r_, g_, b_ = (o[..., i].astype(int) for i in range(3))
        iz = ((b_ - g_ > 26) & (b_ > r_ * .42) & (r_ < 215)) | (r_ < 70) | ((r_ - g_ < 90) & (z > -20))
        iz &= ~((np.abs(x) < 33) & (z > 20))
        iz = cv2.dilate(iz.astype(np.uint8), np.ones((9, 9), np.uint8))
        return cv2.inpaint(o, iz, 7, cv2.INPAINT_TELEA)
    return np.clip(o, 0, 255).astype(np.uint8)


# ---------- iskelet: sayfa biriminde x, y, z ----------
R = lambda x, y, z: (x - OX, y, z - OZ)
KEMIK = [("kalca", -1, (0, 438, 2)), ("bel", 0, (0, 317, -8)), ("gogus", 1, (0, 196, -18)), ("boyun", 2, (0, 165, -14)), ("kafa", 3, (0, 75, 0))]
for yan, i in (("R", 1), ("L", -1)):
    t = len(KEMIK)
    f = lambda p: (i * p[0], p[1], p[2])
    KEMIK += [(yan + " omuz", 2, f(R(97, 196, 509))), (yan + " dirsek", t, f(R(71, 326, 508))), (yan + " bilek", t + 1, f(R(60, 432, 552))),
              (yan + " kalca", 0, f(R(162, 438, 540))), (yan + " diz", t + 3, f(R(147, 612, 527))), (yan + " ayak", t + 4, f(R(121, 830, 503)))]
AD = [k[0] for k in KEMIK]


# uygulamanın kemikleri: gövde 5, her yanda 13. "Y" ara eklemdir, iki komşusunun ortasında durur; "alt" burulmayı kasın boyuna yayar
YAN = ["omuzY", "omuz", "kolalt", "dirsekY", "onkol", "onkolalt", "bilek", "kalcaY", "kalca", "uylukalt", "dizY", "diz", "ayak"]
WAD = AD[:5] + [f"{y} {k}" for y in "RL" for k in YAN] + ["R parmak", "L parmak"]


def agirlik_web(P, tur):
    """insan eklemi gibi: her köşe, eklem boyunca sıralı kemiklerin yumuşak karışımı"""
    x, y = P[..., 0], P[..., 1]
    g = lambda v, m, e: (lambda t: t * t * (3 - 2 * t))(np.clip((v - (m - e)) / (2 * e), 0, 1))
    w = np.zeros(y.shape + (len(WAD),), np.float32)

    def zincir(adlar, sinir):
        kalan = np.ones_like(y)
        for ad, (m, e) in zip(adlar, sinir + [(9999, 1)]):
            t = g(y, m, e)
            w[..., WAD.index(ad)] += kalan * (1 - t)
            kalan = kalan * t
    if tur == "bas":
        zincir(["kafa", "boyun"], [(152, 24)])
    elif tur == "govde":
        zincir(["gogus", "bel", "kalca"], [(258, 70), (385, 50)])
        q = .6 * g(np.abs(x), 92, 18) * g(y, 172, 14) * (1 - g(y, 262, 34))  # göğüs ve kanat kası kola doğru uzar
        w *= (1 - q)[..., None]
        for y_, i in (("R", -1), ("L", 1)):
            w[..., WAD.index(y_ + " omuzY")] += q * (x * i > 0)
        q = .85 * g(y, 462, 34)  # kasık ve popo altı bacakla birlikte döner: öne eğilince şorttan dışarı çıkmaz
        w *= (1 - q)[..., None]
        for y_, i in (("R", -1), ("L", 1)):
            w[..., WAD.index(y_ + " kalcaY")] += q * g(x * i, 0, 26)
    else:
        yan, tur = tur.split()
        if tur == "ayak":
            d = 1 if yan == "R" else -1  # parmak kökünden ilerisi parmak kemiğine bağlı: topuk kalkınca ayakkabı buradan kıvrılır
            t = g((x + 94 * d) * -np.sin(np.radians(17)) * d + (P[..., 2] + 32) * np.cos(np.radians(17)), 66, 15)
            w[..., WAD.index(yan + " ayak")], w[..., WAD.index(yan + " parmak")] = 1 - t, t
        elif tur == "kol":
            zincir(["gogus"] + [yan + " " + k for k in YAN[:7]], [(186, 20), (222, 30), (270, 32), (308, 15), (343, 15), (385, 34), (433, 9)])
        else:
            zincir(["kalca"] + [yan + " " + k for k in YAN[7:]], [(443, 30), (490, 34), (544, 28), (592, 17), (632, 17), (790, 26)])
    J = np.argsort(-w, -1)[..., :4]
    W = np.take_along_axis(w, J, -1)
    return J.astype(np.uint8), W / W.sum(-1, keepdims=True)


def agirlik(P, tur):
    """nokta başına kemik ağırlıkları: (…, 4) numara ve (…, 4) ağırlık"""
    y = P[..., 1]
    g = lambda m, e: (lambda t: t * t * (3 - 2 * t))(np.clip((y - (m - e)) / (2 * e), 0, 1))
    J, W = np.zeros(y.shape + (4,), np.uint8), np.zeros(y.shape + (4,), np.float32)

    def koy(L):
        for s, (ad, w) in enumerate(L):
            J[..., s], W[..., s] = AD.index(ad), w
    if tur == "bas":
        q = g(152, 24)
        koy([("kafa", 1 - q), ("boyun", q)])
    elif tur == "govde":
        a, b = g(258, 70), g(385, 50)
        koy([("gogus", 1 - a), ("bel", a * (1 - b)), ("kalca", a * b)])
    else:
        yan, tur = tur.split()
        if tur == "ayak":
            koy([(yan + " ayak", y * 0 + 1)])
        elif tur == "kol":
            a, b = g(326, 30), g(436, 10)
            koy([(yan + " omuz", 1 - a), (yan + " dirsek", a * (1 - b)), (yan + " bilek", a * b)])
        else:
            a, b = g(612, 34), g(790, 26)
            koy([(yan + " kalca", 1 - a), (yan + " diz", a * (1 - b)), (yan + " ayak", a * b)])
    return J, W


def kur():
    G = gorunum()
    atlas = np.zeros((1100 * S, 1024 * S, 3), np.uint8)
    V, NN, UV, JJ, WW, IX, bas = [], [], [], [], [], [], 0
    parca = []
    for ad, P, kutu, tur, sec in parcalar():
        if SADE == 1 and ad[:6] == "parmak" and int(ad[6:-1]) > 5:
            continue  # GLB dosyasında yalnız yumruk var
        N = yonelt(P, ad)
        x, y, w, h = kutu
        d = boya(P, N, kutu, sec, G)
        atlas[y * S:(y + h) * S, x * S:(x + w) * S] = d
        r, c = P.shape[:2]
        q = P * [1, -1, 1] + [0, OY, 0]
        V.append((q * OLCEK).reshape(-1, 3))
        NN.append((N * [1, -1, 1]).reshape(-1, 3))
        vv, uu = np.meshgrid(np.linspace(0, 1, r), np.linspace(0, 1, c), indexing="ij")
        UV.append(np.dstack([(x + 2.5 + uu * (w - 5)) / 1024, (y + 2.5 + vv * (h - 5)) / 1100]).reshape(-1, 2))
        J, W = (agirlik if SADE == 1 else agirlik_web)(P, tur)
        JJ.append(J.reshape(-1, 4))
        WW.append(W.reshape(-1, 4))
        i, j = np.meshgrid(np.arange(r - 1), np.arange(c - 1), indexing="ij")
        a = (i * c + j).ravel()
        U = np.stack([a, a + 1, a + c, a + 1, a + c + 1, a + c], 1).reshape(-1, 3)
        A, B, C = V[-1][U[:, 0]], V[-1][U[:, 1]], V[-1][U[:, 2]]
        yn = np.cross(B - A, C - A)
        ters = np.sum(yn * NN[-1][U].mean(1), 1) < 0
        U[ters] = U[ters][:, ::-1]
        U = U[np.linalg.norm(yn, axis=1) > 1e-12]
        parca.append((ad, r, c))
        IX.append(U + bas)
        bas += r * c
    return [np.vstack(z).astype(np.float32) for z in (V, NN, UV)] + [np.vstack(JJ), np.vstack(WW), np.vstack(IX), atlas, parca]


def glb(dosya, V, N, UV, J, W, IX, atlas):
    f = io.BytesIO()
    Image.fromarray(atlas).save(f, "PNG")
    dunya = np.array([k[2] for k in KEMIK], float) * [1, -1, 1] + [0, OY, 0]
    dunya *= OLCEK
    ters = np.tile(np.eye(4, dtype=np.float32), (len(KEMIK), 1, 1))
    ters[:, 3, :3] = -dunya
    W = W / W.sum(1, keepdims=True)
    parca = [(V, 5126, "VEC3", 34962), (N / np.maximum(1e-9, np.linalg.norm(N, axis=1, keepdims=True)).astype(np.float32), 5126, "VEC3", 34962), (UV, 5126, "VEC2", 34962), (J, 5121, "VEC4", 34962), (W.astype(np.float32), 5126, "VEC4", 34962),
             (IX.astype(np.uint16).ravel(), 5123, "SCALAR", 34963), (ters, 5126, "MAT4", None)]
    ikili, gor, eri = b"", [], []
    for a, tip, sekil, hedef in parca:
        b = np.ascontiguousarray(a).tobytes()
        gor.append({"buffer": 0, "byteOffset": len(ikili), "byteLength": len(b), **({"target": hedef} if hedef else {})})
        e = {"bufferView": len(gor) - 1, "componentType": tip, "count": len(a), "type": sekil}
        if not eri:
            e["min"], e["max"] = a.min(0).tolist(), a.max(0).tolist()
        eri.append(e)
        ikili += b + b"\0" * (-len(b) % 4)
    b = f.getvalue()
    gor.append({"buffer": 0, "byteOffset": len(ikili), "byteLength": len(b)})
    ikili += b + b"\0" * (-len(b) % 4)
    dugum = [{"name": "Shizu", "mesh": 0, "skin": 0}]
    for i, (ad, ust, _) in enumerate(KEMIK):
        yer = dunya[i] - (dunya[ust] if ust >= 0 else 0)
        c = [j + 1 for j, k in enumerate(KEMIK) if k[1] == i]
        dugum.append({"name": ad, "translation": yer.tolist(), **({"children": c} if c else {})})
    j = {"asset": {"version": "2.0", "generator": "Shizfit build_model.py"}, "scene": 0, "scenes": [{"nodes": [0, 1]}], "nodes": dugum,
         "meshes": [{"name": "Shizu", "primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2, "JOINTS_0": 3, "WEIGHTS_0": 4}, "indices": 5, "material": 0}]}],
         "skins": [{"joints": list(range(1, len(KEMIK) + 1)), "inverseBindMatrices": 6, "skeleton": 1}],
         "materials": [{"name": "Shizu", "doubleSided": True, "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": .85}}],
         "textures": [{"source": 0, "sampler": 0}], "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}], "images": [{"bufferView": len(gor) - 1, "mimeType": "image/png"}],
         "accessors": eri, "bufferViews": gor, "buffers": [{"byteLength": len(ikili)}]}
    m = json.dumps(j, separators=(",", ":")).encode()
    m += b" " * (-len(m) % 4)
    dosya.write_bytes(struct.pack("<4sII", b"glTF", 2, 28 + len(m) + len(ikili)) + struct.pack("<I4s", len(m), b"JSON") + m + struct.pack("<I4s", len(ikili), b"BIN\0") + ikili)


BOLGE = {"yaka": 3, "sapka": 1, "siper": 1, "govde": 2, "kolR": 2, "kolL": 2, "bacakR": 3, "bacakL": 3, **{k + y: 3 for k in ("saya", "taban", "halka", "ilmek", *(f"bagcik{i}" for i in range(5))) for y in "RL"}}


def web(V, N, UV, J, W, atlas, parca):
    """uygulamanın modeli: köşe başına 24 bayt. Konum sayfa biriminin 16'da biri, y yukarı doğru"""
    n = len(V)
    d = np.zeros(n, dtype=[("p", "<i2", 4), ("n", "i1", 4), ("u", "<u2", 2), ("j", "u1", 4), ("w", "u1", 4)])
    d["p"][:, :3] = np.round(V / OLCEK * 16)
    d["p"][:, 3] = np.concatenate([np.full(r * c, BOLGE.get(ad, 0) if ad[:6] != "parmak" else (5 if int(ad[6:-1]) < 6 else 7 if int(ad[6:-1]) < 11 else 9) + (ad[-1] == "L")) for ad, r, c in parca])
    d["n"][:, :3] = np.round(N * 127)
    d["u"] = np.round(UV * 65535)
    d["j"] = J
    d["w"] = np.round(W * 255)
    f = io.BytesIO()
    Image.fromarray(atlas).resize((2048, 2048), Image.LANCZOS).save(f, "WEBP", quality=80, method=6)
    kemik = [[round(k[2][0], 1), round(OY - k[2][1], 1), round(k[2][2], 1)] for k in KEMIK]
    b = lambda x: base64.b64encode(x).decode()
    (KOK / "web/model.js").write_text('/* 3B Shizu: araclar/build_model.py üretir, elle değiştirme */\n"use strict";\nconst MODEL = {\n' +
        f"  kemik: {json.dumps(kemik)},\n  parca: {json.dumps([[r, c] for _, r, c in parca])},\n" + f'  veri: "{b(d.tobytes())}",\n  doku: "data:image/webp;base64,{b(f.getvalue())}"\n}};\n', encoding="utf-8", newline="\n")
    print("model.js: nokta", n, "boyut", (KOK / "web/model.js").stat().st_size // 1024, "KB, doku", len(f.getvalue()) // 1024, "KB")


if __name__ == "__main__":
    V, N, UV, J, W, IX, atlas, parca = kur()
    glb(KOK / "tasarim/shizu.glb", V, N, UV, J, W, IX, atlas)
    print("nokta", len(V), "üçgen", len(IX), "dosya", (KOK / "tasarim/shizu.glb").stat().st_size // 1024, "KB")
    SADE = 1.45
    V, N, UV, J, W, IX, atlas2, parca = kur()
    web(V, N, UV, J, W, atlas2, parca)
