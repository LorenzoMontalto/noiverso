# Fa le immagini 3D di costo e potenza: python3 strumenti/simboli3d/rendi.py <cartella di uscita>, poi si copiano in sorgente/arene/val-*.webp
import base64,io,json,sys
from playwright.sync_api import sync_playwright
from PIL import Image,ImageFilter,ImageChops
N={'pianeta':(40,140,255),'sole':(255,120,20),'fulmine':(40,140,255),'fiamma':(255,90,10),'cristallo':(40,140,255),'lame':(255,30,60),'spento':(120,130,170),'portale':(60,110,255),'cometa':(255,110,20)}
out={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]); g=b.new_page(viewport=dict(width=800,height=800)); g.on('pageerror',lambda e:print('ERR',e)); g.on('console',lambda m:print(m.text[:200]) if m.type=='error' else 0); g.goto('file://'+__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/scena.html'); g.wait_for_timeout(1500)
    for k,c in N.items():
        i=Image.open(io.BytesIO(base64.b64decode(g.evaluate(f"rendi('{k}')").split(',')[1]))).convert('RGBA'); bb=i.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox()
        i=i.crop(bb); w=max(i.size); q=Image.new('RGBA',(w,w)); q.paste(i,((w-i.width)//2,(w-i.height)//2)); q=q.resize((400,400),Image.LANCZOS); t=Image.new('RGBA',(460,460)); t.paste(q,(30,30)); al=t.getchannel('A')
        bordo=al.filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.GaussianBlur(2)); alone=al.filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.GaussianBlur(13)).point(lambda v:int(v*.75))
        f=Image.new('RGBA',t.size,c+(0,)); f.putalpha(alone); d=Image.new('RGBA',t.size,tuple(int(v*.10) for v in c)+(0,)); d.putalpha(bordo); r=Image.alpha_composite(Image.alpha_composite(f,d),t).resize((230,230),Image.LANCZOS); r.save(sys.argv[1]+f'/{k}.webp',quality=88,method=6); r.save(sys.argv[1]+f'/{k}.png')
        out[k]='data:image/webp;base64,'+base64.b64encode(open(sys.argv[1]+f'/{k}.webp','rb').read()).decode()
    b.close()
json.dump(out,open(sys.argv[1]+'/s.json','w')); print({k:len(v)//1024 for k,v in out.items()})
s=Image.new('RGB',(230*4+50,230*2+30),(18,22,60))
for n,k in enumerate(N): im=Image.open(sys.argv[1]+f'/{k}.png'); s.paste(im,(10+240*(n//2),10+240*(n%2)),im)
s.save(sys.argv[1]+'/foglio.png')
