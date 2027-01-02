# 2 gen 2027: i posti delle sezioni. Mercato al neon (Negozio) e caveau (Carte)
from nuove import *
import scene as SC
def tenda(m,x,y,z,ry,w,c1,c2,n=7):
    """tenda a strisce sopra un banco, inclinata verso la strada"""
    c,s=math.cos(ry),math.sin(ry)
    for i in range(n):
        u=-w/2+(i+.5)*w/n; o=m.scatola(0,0,0,w/n*.98,.06,1.5,m.pbr(c1 if i%2 else c2,.5,.1,em=c1 if i%2 else c2,forza=.9)); o.location=G(x+u*c+.55*s,y,z-u*s+.55*c); o.rotation_euler=(.42,0,ry)
        m.scatola(x+u*c+1.25*s,y-.58,z-u*s+1.25*c,w/n*.86,.28,.04,m.pbr(c1 if i%2 else c2,.5,.1,em=c1 if i%2 else c2,forza=1.2),ry)
def bustina(m,x,y,z,ry,k,col,f=3):
    c,s=math.cos(ry),math.sin(ry); m.scatola(x,y,z,.62*k,.9*k,.09*k,m.pbr(col,.22,.75,em=col,forza=.35),ry); m.scatola(x+.05*k*s,y+.76*k,z+.05*k*c,.62*k,.06*k,.03,m.luce(col,f),ry); m.scatola(x+.05*k*s,y+.08*k,z+.05*k*c,.62*k,.05*k,.03,m.luce(col,f),ry)
    o=m.cilindro(0,0,0,.17*k,.03,m.luce('#ffffff',f*.9),6); o.rotation_euler=(math.pi/2,0,ry); o.location=G(x+.055*k*s,y+.45*k,z+.055*k*c)
def mercato():
    m=Mondo('#2a1250',.017,12,seme=27,massimo=.95); m.cielo('#2a1658',.4); R=m.r; cia='#35d6ff'; mag='#ff2e9a'; oro='#ffb82e'; vio='#9b5bff'; ver='#37e6a0'; alto=P()=='mercato_alto'; X=3.9 if alto else 7.4
    bu=m.pbr('#1b1e38',.3,.7,bump=.03); sc=m.pbr('#0e1022',.35,.6); ch=m.pbr('#39406a',.25,.85); leg=m.pbr('#3a2440',.5,.2)
    m.esagoni(40,1.5,m.pbr('#191c36',.10,.45,varia=.07,coat=1),m.pbr('#0e1024',.04,.6,coat=1),0,.12,.06,.008,.3,forma=lambda x,z:abs(x)<X+6 and -48<z<9)
    m.scatola(0,-.3,-20,40,.16,60,m.luce(vio,.5)); [m.scatola(s*(X-1.7),.0,-20,.07,.03,56,m.luce(cia if s<0 else mag,7)) for s in(-1,1)]
    cols=[(mag,'#ffe9f6'),(cia,'#eafcff'),(oro,'#fff3d0'),(vio,'#f0e6ff'),(ver,'#e6fff4')]
    for s in(-1,1):
        for i in range(9):
            z=3.2-i*4.6; a,b=cols[(i*2+(s>0)*3)%5]; ry=-s*math.pi/2; x=s*X
            m.scatola(x+s*.9,0,z,2.6,1.0,3.7,bu,0,.06); m.scatola(x-s*.43,.86,z,.06,.07,3.6,m.luce(a,11)); m.scatola(x-s*.43,.10,z,.05,.04,3.6,m.luce(a,6)); m.scatola(x+s*.9,1.0,z,2.7,.10,3.8,ch,0,.03)
            # mercanzia: bustine in piedi sul banco e sugli scaffali dietro
            for q in range(4): bustina(m,x+s*.25,1.1,z-1.3+q*.87,ry,1.05,R.choice([mag,cia,oro,vio,ver]),4)
            m.scatola(x+s*2.3,0,z,.5,4.7,4.3,sc)
            for h in(1.55,2.75):
                m.scatola(x+s*1.9,h,z,.5,.07,3.8,ch); m.scatola(x+s*1.66,h-.05,z,.04,.04,3.8,m.luce(a,8))
                for q in range(5): bustina(m,x+s*1.85,h+.08,z-1.5+q*.75,ry,.95,R.choice([mag,cia,oro,vio,ver]),3)
            for zz in(-1.95,1.95): m.cilindro(x-s*.35,0,z+zz,.06,3.8,ch,12)
            tenda(m,x+s*.35,4.0,z,ry,4.2,a,b); m.area(x+s*.5,3.5,z,1.4,3.2,a,150,(x-s*1.5,0,z))
            # insegna sporgente
            if i%2==(s>0): olo(m,x+s*1.9,4.75,z,3.9,1.7,a,ry,['CARTE','NOI','24H','BUSTINE','RARE'][(i+(s>0)*2)%5],.72 if i%5!=3 else .6,False)
            else:
                xx,yy=x-s*.2,5.4; m.scatola(x+s*1.2,yy,z,2.8,.08,.08,ch); o=m.cilindro(0,0,0,.78,.12,sc,6,rot=0,liscio=False); o.rotation_euler=(math.pi/2,0,0); o.location=G(xx,yy-.1,z); o=m.anello(0,0,0,.70,.80,.05,m.luce(a,14),0,360,6); o.rotation_euler=(math.pi/2,0,0); o.location=G(xx,yy-.1,z+.10); m.testo('N',xx,yy-.1,z+.12,.8,m.luce('#ffffff',5))
            fm=m.finestre('#141634',['#ffcf8a','#ff8ad0','#7fd8ff','#e6ecff'],1.3,.42,.5,.30,seme=i+(s>0)*10); m.scatola(s*(X+4.6),0,z,4.2,R.uniform(9,17),4.5,fm)
    # fili di lanterne tra i due lati
    for i in range(10):
        z=1.5-i*3.9; n=9; c=[oro,mag,cia,oro,vio][i%5]
        for q in range(n):
            u=-1+2*q/(n-1); x=u*(X-.2); y=5.7-1.1*(1-u*u)+(.5 if i%2 else 0); o=m._ogg(m._sfera(),m.luce(c if q%2 else oro,10),(x,y,z),sc=(.13,.13,.17)); m.scatola(x,y+.16,z,.10,.05,.10,sc)
            if q<n-1:
                u2=-1+2*(q+1)/(n-1); x2=u2*(X-.2); y2=5.7-1.1*(1-u2*u2)+(.5 if i%2 else 0); p=Vector((x,y+.2,z)); d=Vector((x2,y2+.2,z))-p; o=m.cilindro(0,0,0,.012,d.length,sc,6); o.location=G(*(p+d/2)); o.rotation_euler=Vector(G(*d)).to_track_quat('Z','Y').to_euler()
    # in fondo: portale del mercato e citta'
    zf=-43; 
    for s in(-1,1): m.scatola(s*(X-.4),0,zf,1.1,9,1.1,bu,0,.1); m.scatola(s*(X-.4),.3,zf+.58,.16,8.4,.05,m.luce(mag,13))
    m.scatola(0,8.6,zf,2*X+.6,1.2,1.3,bu,0,.1); olo(m,0,7.0,zf+.9,2*X-1.6,2.7,cia,0,'MERCATO',1.1 if alto else 1.9,False)
    citta(m,['#ffcf8a','#7fd8ff','#ff8ad0','#e6ecff'],[oro,cia,mag,vio],n=70,z0=-60,base=-6,altezza=(14,34),libero=6,accese=.4,forza=3,muro='#15163a')
    m._ogg(m._sfera(),m.luce('#ffb9e6',1.1,False),(0,26,-150),sc=(17,)*3); stelle(m,160,(20,90),-170); navette(m,8,[oro,cia],[(-6,6),(7.5,12),(-40,-12)])
    for i in range(70): q=R.uniform(.008,.022); m._ogg(m._sfera(),m.luce(R.choice([oro,mag,cia]),16),(R.uniform(-X,X),R.uniform(.4,6),R.uniform(-28,3)),sc=(q,)*3)
    for z in(0,-9,-20,-32): m.punto(0,5,z,'#b58cff',420,1.0)
    m.area(0,7,7,8,4,'#c8b8ff',420,(0,1,-4))
    return m,dict(esp=1.05,bagl=.5,sat=1.12,vign=.4)
def caveau():
    m=Mondo('#101c50',.018,12,seme=33,massimo=.95); m.cielo('#141c48',.3); R=m.r; cia='#35d6ff'; vio='#9b6bff'; oro='#ffc247'; mag='#ff3da8'; alto=P()=='caveau_alto'; X,H=(3.9,9.5) if alto else (7.6,6.6)
    bu=m.pbr('#232a4c',.26,.88,bump=.03); sc=m.pbr('#0c1022',.3,.75); ch=m.pbr('#4a5484',.22,.92); om=m.pbr('#d79a35',.22,1)
    m.esagoni(40,1.3,m.pbr('#1a2146',.09,.5,varia=.06,coat=1),m.pbr('#0e1330',.04,.65,coat=1),0,.12,.05,.006,.3,forma=lambda x,z:abs(x)<X+.6 and -34<z<9)
    m.scatola(0,-.3,-14,24,.16,46,m.luce(cia,.55)); m.scatola(0,.005,-14,1.9,.012,44,m.pbr('#10163a',.05,.6,coat=1)); [m.scatola(s*.98,.01,-14,.05,.03,44,m.luce(oro,7)) for s in(-1,1)]
    rar=[('#c9d6ff',3),('#35b6ff',4),('#a45bff',5),(oro,6),(mag,5)]
    for s in(-1,1):
        m.scatola(s*(X+1.0),0,-14,1.0,H,44,sc)
        for i in range(8):
            z=3.5-i*4.4; m.scatola(s*(X+.1),0,z+2.2,1.3,H,.55,bu,0,.08); m.scatola(s*(X-.57),.3,z+2.2,.05,H-.6,.10,m.luce(cia if i%2 else vio,10))
            for r in range(5 if alto else 3):
                y=.55+r*1.85; m.scatola(s*(X+.25),y-.16,z,.9,.08,3.6,ch); m.scatola(s*(X-.22),y-.15,z,.04,.05,3.6,m.luce(cia,7))
                for q in range(3):
                    c,f=R.choice(rar); zz=z-1.15+q*1.15; m.scatola(s*(X+.35),y,zz,.10,1.38,.94,m.pbr(c,.2,.5,em=c,forza=.30)); m.scatola(s*(X+.29),y+.10,zz,.04,1.18,.76,m.pbr('#11163a',.12,.5,coat=1,em=c,forza=.10))
                    for dy,dz,hh,ww in((0,0,.05,.94),(1.33,0,.05,.94),(0,-.45,1.38,.05),(0,.45,1.38,.05)): m.scatola(s*(X+.27),y+dy,zz+dz,.06,hh,ww,m.luce(c,f))
                    o=m.cilindro(0,0,0,.20,.03,m.luce(c,f*.8),6,liscio=False); o.rotation_euler=(0,math.pi/2,0); o.location=G(s*(X+.25),y+.69,zz)
            # costole del soffitto
            m.scatola(0,H-.1,z+2.2,2*X+1.5,.7,.6,bu,0,.08); m.scatola(0,H-.16,z+2.52,2*X-.4,.05,.05,m.luce(vio if i%2 else cia,9))
    m.scatola(0,H+.5,-14,2*X+3,.4,44,sc); [m.scatola(s*X*.42,H-.05,-14,.10,.06,42,m.luce('#dfe8ff',5)) for s in(-1,1)]
    # la porta del caveau, socchiusa sulla luce
    zp,yp,r=-30,(H*.5 if not alto else 4.9),(2.75 if not alto else 3.1); m.scatola(0,0,zp-1.4,2*X+3,H+1,1,bu)
    m.cilindro(0,0,0,r*1.02,.4,m.luce('#bfe6ff',3.5,False),96); o=bpy.context.object; o.rotation_euler=(math.pi/2,0,0); o.location=G(0,yp,zp-.7)
    for RR,q,mt in((r+.35,.34,ch),(r+.02,.07,m.luce(cia,18)),(r+.78,.07,m.luce(oro,14)),(r+1.05,.16,bu)): m.toro(0,yp,zp,RR,q,mt,(math.pi/2,0,0))
    for k in range(16): a=math.radians(k*22.5+11); o=m.scatola(0,0,0,.62,.36,.6,om if k%2 else ch,0,.05); o.location=G((r+.38)*math.cos(a),yp+(r+.38)*math.sin(a),zp+.25); o.rotation_euler=(0,-a,0)
    o=m.cilindro(0,0,0,r*.80,.5,bu,96,smusso=.08); o.rotation_euler=(math.pi/2,0,0); o.location=G(0,yp,zp+.3)
    for RR,q,mt in((r*.70,.05,m.luce(vio,14)),(r*.46,.12,om),(r*.34,.04,m.luce(oro,16))): m.toro(0,yp,zp+.6,RR,q,mt,(math.pi/2,0,0))
    for k in range(6): a=math.radians(k*60+30); o=m.scatola(0,0,0,r*.5,.13,.13,om,0,.03); o.location=G(r*.55*math.cos(a),yp+r*.55*math.sin(a),zp+.68); o.rotation_euler=(0,-a,0)
    m.testo('N',0,yp,zp+.72,r*.5,m.luce('#ffffff',7))
    # pedana con una carta sospesa davanti alla porta
    m.cilindro(0,0,-20,1.9,.35,bu,6,1.7,math.pi/6,liscio=False); m.anello(0,.3,-20,1.6,1.68,.08,m.luce(oro,16),30,390,6)
    for i in range(90): q=R.uniform(.008,.022); m._ogg(m._sfera(),m.luce(R.choice([oro,cia,'#ffffff']),15),(R.uniform(-X,X),R.uniform(.3,H-.8),R.uniform(-26,3)),sc=(q,)*3)
    for z in(1,-8,-17,-25): m.punto(0,H-1.4,z,'#93a4ff',340,1.0)
    m.punto(0,yp,zp+4,'#ffd9a0',900,1.5); m.area(0,H-.8,6,8,3,'#b8c4ff',260,(0,1,-4))
    return m,dict(esp=1.05,bagl=.5,sat=1.12,vign=.4)
for n,y,fa in(('mercato',2.7,62),('caveau',2.9,62)):
    SC.VISTE[n+'_largo']=dict(pos=(0,y,8.4),guarda=(0,y+.35,0),fov=46,asp=1.9); SC.VISTE[n+'_alto']=dict(pos=(0,3.0,8.6),guarda=(0,3.9,0),fov=fa,asp=.56)
SC.SCENE.update(mercato=mercato,caveau=caveau)
