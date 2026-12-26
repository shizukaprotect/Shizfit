#!/usr/bin/env python3
"""Maskot resminin dört yönü için çorap ve ayakkabıyı 3B modelden çizer: tasarim/ayak_0..3.png
Sonra build_shizu.py çalıştırılır. Gerekenler: playwright (chromium), opencv, numpy, pillow."""
import base64
import io
import json

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

import build_model as M
from build_shizu import BOY, CORAP, KOK, YER

B = 4  # büyük çizilip küçültülür
# görünüm: açı, x eksenindeki yer (sayfada), bacak başına (işaret, kayma, parlaklık); uzaktaki bacak önce
GORUS = [(0, M.OX, [(-1, 1, 1), (1, -8, 1)]), (90, M.OZ, [(1, 21, .84), (-1, 0, 1)]), (180, M.OA, [(1, 9, 1), (-1, -2, 1)]), (-90, M.OZ3, [(-1, -10, .84), (1, 0, 1)])]
JS = """async v=>{const c=document.createElement('canvas');c.width=v.w;c.height=v.h;const g=c.getContext('webgl',{preserveDrawingBuffer:true,antialias:true,premultipliedAlpha:false}),sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);return x},p=g.createProgram();
g.attachShader(p,sh(g.VERTEX_SHADER,'attribute vec3 p,n;attribute vec2 u;varying vec3 N;varying vec2 U;void main(){U=u;N=n;gl_Position=vec4(p,1.);}'));
g.attachShader(p,sh(g.FRAGMENT_SHADER,'precision highp float;varying vec3 N;varying vec2 U;uniform sampler2D t;uniform float k;void main(){vec3 n=normalize(N);float d=max(0.,dot(n,normalize(vec3(-.3,.7,.6))));vec3 c=texture2D(t,U).rgb*(.66+.34*d)+vec3(.42,.24,.95)*.55*pow(1.-abs(n.z),3.5);gl_FragColor=vec4(c*k,1.);}'));g.linkProgram(p);g.useProgram(p);
const im=new Image();im.src=v.doku;await im.decode();g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,im);for(const k of[10240,10241])g.texParameteri(g.TEXTURE_2D,k,g.LINEAR);for(const k of[10242,10243])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);
g.enable(g.DEPTH_TEST);g.viewport(0,0,v.w,v.h);g.clearColor(0,0,0,0);g.clear(16640);for(const b of v.bacak){g.clear(256);g.uniform1f(g.getUniformLocation(p,'k'),b.k);[['p',b.p,3],['n',b.n,3],['u',b.u,2]].forEach(([a,d,s])=>{const l=g.getAttribLocation(p,a);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array(d),g.STATIC_DRAW);g.enableVertexAttribArray(l);g.vertexAttribPointer(l,s,g.FLOAT,false,0,0)});g.drawArrays(g.TRIANGLES,0,b.p.length/3)}return c.toDataURL()}"""

if __name__ == "__main__":
    V, N, UV, _, _, IX, atlas, _ = M.kur()
    P = V / M.OLCEK
    f = io.BytesIO()
    Image.fromarray(atlas).save(f, "PNG")
    doku = "data:image/png;base64," + base64.b64encode(f.getvalue()).decode()
    ust = M.OY - CORAP + 14
    T = IX[(P[IX][..., 1].max(1) < ust)]
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        g = b.new_page()
        for i, (aci, orta, bacaklar) in enumerate(GORUS):
            x0, x1 = YER[i]
            w, h = x1 - x0, BOY
            c, s = np.cos(np.radians(aci)), np.sin(np.radians(aci))
            L = []
            for yon, kay, k in bacaklar:
                t = T[(P[T][..., 0].mean(1) * yon > 0)].ravel()
                q, n = P[t], N[t]
                don = lambda v: np.stack([c * v[:, 0] + s * v[:, 2], v[:, 1], -s * v[:, 0] + c * v[:, 2]], 1)
                q, n = don(q), don(n)
                e = np.stack([(q[:, 0] + orta + kay - x0) / w * 2 - 1, 1 - (M.OY - q[:, 1]) / h * 2, -q[:, 2] / 400], 1)
                L.append({"p": np.round(e, 5).ravel().tolist(), "n": np.round(n, 3).ravel().tolist(), "u": np.round(UV[t], 5).ravel().tolist(), "k": k})
            r = g.evaluate(JS, {"w": w * B, "h": h * B, "doku": doku, "bacak": L})
            a = Image.open(io.BytesIO(base64.b64decode(r.split(",")[1]))).convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")
            a = np.array(a)
            a[:CORAP, :, 3] = 0
            Image.fromarray(a).save(KOK / f"tasarim/ayak_{i}.png")
        b.close()
