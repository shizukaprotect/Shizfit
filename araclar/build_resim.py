#!/usr/bin/env python3
"""Küçük resimleri ve simgeyi uygulamanın kendi 3D motoruyla üretir. Gerekenler: playwright, pillow."""
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
import base64,io,json,os,pathlib,sys,tempfile
R=str(pathlib.Path(__file__).resolve().parent.parent)+'/'
TMP=tempfile.mkdtemp()+'/'
h="<canvas id=c width=720 height=540></canvas>"+"".join(f"<script>{open(R+'web/'+f).read()}</script>" for f in('model.js','engine.js','hareketler.js','dambel.js'))
open(TMP+'r.html','w').write('<meta charset=utf-8>'+h)
def zemin(w,h,m=1.0):
    g=Image.radial_gradient('L').resize((int(w*1.5),int(h*1.5))).crop((int(w*.25),int(h*.18),int(w*1.25),int(h*1.18)))
    return Image.composite(Image.new('RGB',(w,h),(26,23,54)),Image.new('RGB',(w,h),(86,74,166)),g)
o={}
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]);g=b.new_page();g.on("pageerror",lambda e:print(e));g.goto("file://"+TMP+"r.html",timeout=120000)
    g.evaluate("(async()=>{window.s=new Sahne(document.getElementById('c'));await s.hazir})()")
    al=lambda js:Image.open(io.BytesIO(base64.b64decode(g.evaluate(js+";document.getElementById('c').toDataURL()").split(',')[1]))).convert('RGBA')
    for k in g.evaluate("Object.keys(H)"):
        i=al("(()=>{const h=H['%s'];s.ciz(sample(h.kare,h.kare[1][0]+.01),{cam:{...h.cam,h:h.cam.h*.86,w:h.cam.w*.93},tm:1.96,mus:h.mus,sapka:h.sapka,db:h.d?{tip:h.d,ax:h.ax}:null})})()"%k)
        z=zemin(720,540).convert('RGBA');z.alpha_composite(i);f=io.BytesIO();z.convert('RGB').resize((264,198),Image.LANCZOS).save(f,'JPEG',quality=74);o[k]='data:image/jpeg;base64,'+base64.b64encode(f.getvalue()).decode()
    b.close()
# simge: maskotun kendi resmi, baş ve omuzlar
sys.path.insert(0,R+'araclar')
from build_shizu import kes
on=Image.new('RGBA',(1296,1296));_k=kes(0).crop((0,0,400,420));_k=_k.resize((int(400*2.62),int(420*2.62)),Image.LANCZOS);on.alpha_composite(_k,(648-int(200*2.62),282))
yk=Image.new('RGBA',(1296,1296));_k=kes(0).crop((60,0,342,270));_k=_k.resize((int(282*4.6),int(270*4.6)),Image.LANCZOS);yk.alpha_composite(_k,(0,100))
D=R+'app/src/main/res/drawable-xxxhdpi/';on.resize((432,432),Image.LANCZOS).save(D+'ic_on.png');zemin(432,432).save(D+'ic_zemin.png')
z=zemin(1296,1296).convert('RGBA');z.alpha_composite(yk);f=io.BytesIO();z.convert('RGB').resize((96,96),Image.LANCZOS).save(f,'JPEG',quality=85)
open(R+'web/kucuk.js','w').write('"use strict";\nconst IKON = "data:image/jpeg;base64,'+base64.b64encode(f.getvalue()).decode()+'";\nconst KUCUK = '+json.dumps(o).replace('", "','",\n"')+';\n')
print('ok',os.path.getsize(R+'web/kucuk.js'))
