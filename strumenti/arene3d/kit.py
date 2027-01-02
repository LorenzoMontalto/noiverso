# Attrezzi comuni per le arene di Noiverso. Mondo di gioco: x destra, y su, z verso chi guarda -> Blender (x, -z, y)
import bpy, math, random, sys, os
from mathutils import Vector
G=lambda x,y,z:(x,-z,y)
def hx(c,k=1.0):
    c=c.lstrip('#'); v=[int(c[i:i+2],16)/255 for i in(0,2,4)]; return [((a/12.92) if a<=.04045 else ((a+.055)/1.055)**2.4)*k for a in v]+[1]
class Mondo:
    def __init__(s,nebbia='#101826',densita=.02,inizio=10,seme=1,massimo=.97):
        bpy.ops.wm.read_factory_settings(use_empty=True); s.sc=bpy.context.scene; s.neb=hx(nebbia); s.den=densita; s.ini=inizio; s.mx=massimo; s.r=random.Random(seme); s.cache={}; s.mesh={}
        w=bpy.data.worlds.new('w'); s.sc.world=w; w.use_nodes=True; s.w=w
    def cielo(s,col,forza=1):
        b=s.w.node_tree.nodes.get('Background') or s.w.node_tree.nodes.new('ShaderNodeBackground')
        o=next((n for n in s.w.node_tree.nodes if n.type=='OUTPUT_WORLD'),None) or s.w.node_tree.nodes.new('ShaderNodeOutputWorld'); s.w.node_tree.links.new(b.outputs[0],o.inputs[0]); b.inputs[0].default_value=hx(col); b.inputs[1].default_value=forza; return b
    # ---- materiali: ogni materiale sfuma nella nebbia con la distanza
    def _mat(s,nome):
        m=bpy.data.materials.new(nome); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); return m,t
    def _fine(s,t,sh,nebbia=True):
        N=t.nodes; L=t.links; o=N.new('ShaderNodeOutputMaterial')
        if not nebbia or s.den<=0: L.new(sh,o.inputs[0]); return
        c=N.new('ShaderNodeCameraData'); a=N.new('ShaderNodeMath'); a.operation='SUBTRACT'; L.new(c.outputs['View Distance'],a.inputs[0]); a.inputs[1].default_value=s.ini
        b=N.new('ShaderNodeMath'); b.operation='MAXIMUM'; L.new(a.outputs[0],b.inputs[0]); b.inputs[1].default_value=0
        d=N.new('ShaderNodeMath'); d.operation='MULTIPLY'; L.new(b.outputs[0],d.inputs[0]); d.inputs[1].default_value=-s.den
        e=N.new('ShaderNodeMath'); e.operation='EXPONENT'; L.new(d.outputs[0],e.inputs[0]); f=N.new('ShaderNodeMath'); f.operation='SUBTRACT'; f.inputs[0].default_value=1; L.new(e.outputs[0],f.inputs[1])
        g=N.new('ShaderNodeMath'); g.operation='MINIMUM'; L.new(f.outputs[0],g.inputs[0]); g.inputs[1].default_value=s.mx
        em=N.new('ShaderNodeEmission'); em.inputs[0].default_value=s.neb; mx=N.new('ShaderNodeMixShader'); L.new(g.outputs[0],mx.inputs[0]); L.new(sh,mx.inputs[1]); L.new(em.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],o.inputs[0])
    def pbr(s,col,rug=.5,met=0,em=None,forza=0,bump=0,scala=4,varia=0,nome='p',coat=0,nebbia=True):
        k=('pbr',col,rug,met,em,forza,bump,scala,varia,coat,nebbia)
        if k in s.cache: return s.cache[k]
        m,t=s._mat(nome); N=t.nodes; L=t.links; p=N.new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value=hx(col); p.inputs['Roughness'].default_value=rug; p.inputs['Metallic'].default_value=met
        if coat: p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.05
        if em: p.inputs['Emission Color'].default_value=hx(em); p.inputs['Emission Strength'].default_value=forza
        if bump or varia:
            tc=N.new('ShaderNodeTexCoord'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scala; n.inputs['Detail'].default_value=8; L.new(tc.outputs['Object'],n.inputs['Vector'])
            if bump: b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=bump; b.inputs['Distance'].default_value=.1; L.new(n.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal'])
            if varia: r=N.new('ShaderNodeMapRange'); r.inputs[3].default_value=max(0.02,rug-varia); r.inputs[4].default_value=min(1,rug+varia); r.inputs[1].default_value=.35; r.inputs[2].default_value=.65; L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],p.inputs['Roughness'])
        s._fine(t,p.outputs[0],nebbia); s.cache[k]=m; return m
    def luce(s,col,forza=8,nebbia=True):
        k=('luce',col,forza,nebbia)
        if k in s.cache: return s.cache[k]
        m,t=s._mat('luce'); e=t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=hx(col); e.inputs[1].default_value=forza; s._fine(t,e.outputs[0],nebbia); s.cache[k]=m; return m
    def finestre(s,base,colori,forza=3,cx=.5,cy=.42,accese=.45,seme=0,rug=.25):
        """facciata: griglia di finestre, alcune accese con colori e intensita' diversi"""
        k=('fin',base,tuple(colori),forza,cx,cy,accese,seme)
        if k in s.cache: return s.cache[k]
        m,t=s._mat('fin'); N=t.nodes; L=t.links
        def M(op,a,b=None,c=None):
            n=N.new('ShaderNodeMath'); n.operation=op
            for i,v in enumerate((a,b,c)):
                if v is None: continue
                if isinstance(v,(int,float)): n.inputs[i].default_value=v
                else: L.new(v,n.inputs[i])
            return n.outputs[0]
        g=N.new('ShaderNodeNewGeometry'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],sp.inputs[0]); nn=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['True Normal'],nn.inputs[0])
        ax=M('ABSOLUTE',nn.outputs[0]); lato=M('GREATER_THAN',ax,.5); u=M('ADD',M('MULTIPLY',sp.outputs[1],lato),M('MULTIPLY',sp.outputs[0],M('SUBTRACT',1,lato))); v=sp.outputs[2]
        uu=M('DIVIDE',u,cx); vv=M('DIVIDE',v,cy); fu=M('FRACT',uu); fv=M('FRACT',vv); iu=M('FLOOR',uu); iv=M('FLOOR',vv)
        dentro=M('MULTIPLY',M('MULTIPLY',M('GREATER_THAN',fu,.16),M('LESS_THAN',fu,.84)),M('MULTIPLY',M('GREATER_THAN',fv,.22),M('LESS_THAN',fv,.80)))
        oi=N.new('ShaderNodeObjectInfo'); co=N.new('ShaderNodeCombineXYZ'); L.new(iu,co.inputs[0]); L.new(iv,co.inputs[1]); L.new(M('ADD',M('MULTIPLY',oi.outputs['Random'],91.7),M('MULTIPLY',lato,13.3)),co.inputs[2])
        wn=N.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions='3D'; L.new(co.outputs[0],wn.inputs['Vector']); on=M('LESS_THAN',wn.outputs['Value'],accese)
        c2=N.new('ShaderNodeCombineXYZ'); L.new(M('FLOOR',M('DIVIDE',iu,3)),c2.inputs[0]); L.new(iv,c2.inputs[1]); L.new(M('MULTIPLY',oi.outputs['Random'],37),c2.inputs[2]); w2=N.new('ShaderNodeTexWhiteNoise'); w2.noise_dimensions='3D'; L.new(c2.outputs[0],w2.inputs['Vector'])
        cr=N.new('ShaderNodeValToRGB'); cr.color_ramp.interpolation='CONSTANT'
        for i,c in enumerate(colori):
            e=cr.color_ramp.elements[0] if i==0 else cr.color_ramp.elements.new(i/len(colori)); e.color=hx(c)
        cr.color_ramp.elements[-1].color=cr.color_ramp.elements[-1].color; L.new(w2.outputs['Value'],cr.inputs[0])
        verticale=M('LESS_THAN',M('ABSOLUTE',nn.outputs[2]),.5); f=M('MULTIPLY',M('MULTIPLY',M('MULTIPLY',dentro,on),verticale),M('MULTIPLY',M('ADD',.25,wn.outputs['Value']),forza*2))
        p=N.new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value=hx(base); p.inputs['Roughness'].default_value=rug; p.inputs['Metallic'].default_value=.55; L.new(cr.outputs[0],p.inputs['Emission Color']); L.new(f,p.inputs['Emission Strength'])
        s._fine(t,p.outputs[0]); s.cache[k]=m; return m
    # ---- oggetti
    def _ogg(s,me,mat,pos,rot=(0,0,0),sc=(1,1,1)):
        o=bpy.data.objects.new('o',me); s.sc.collection.objects.link(o); o.location=G(*pos); o.rotation_euler=rot; o.scale=sc
        if mat is not None:
            if not me.materials: me.materials.append(mat)
            o.material_slots[0].link='OBJECT'; o.material_slots[0].material=mat
        return o
    def scatola(s,x,y,z,w,h,d,mat,ry=0,smusso=0):
        """centro in x,z; y = base"""
        k=('box',round(smusso/max(.001,min(w,h,d)),3)) if smusso else 'box'
        if smusso:
            bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=(w,d,h); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); b=o.modifiers.new('b','BEVEL'); b.width=smusso; b.segments=3; o.location=G(x,y+h/2,z); o.rotation_euler=(0,0,ry); o.data.materials.append(mat); 
            for p in o.data.polygons: p.use_smooth=False
            return o
        if k not in s.mesh:
            v=[(a,b,c) for a in(-.5,.5) for b in(-.5,.5) for c in(-.5,.5)]; me=bpy.data.meshes.new('box'); me.from_pydata(v,[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]); s.mesh[k]=me
        return s._ogg(s.mesh[k],mat,(x,y+h/2,z),(0,0,ry),(w,d,h))
    def cilindro(s,x,y,z,r,h,mat,lati=48,r2=None,rot=0,smusso=0,liscio=True):
        bpy.ops.mesh.primitive_cone_add(vertices=lati,radius1=r,radius2=r if r2 is None else r2,depth=h,location=G(x,y+h/2,z),rotation=(0,0,rot)); o=bpy.context.object; o.data.materials.append(mat)
        if smusso: b=o.modifiers.new('b','BEVEL'); b.width=smusso; b.segments=3; b.limit_method='ANGLE'
        if liscio and lati>12:
            for p in o.data.polygons: p.use_smooth=len(p.vertices)==4
        return o
    def toro(s,x,y,z,R,r,mat,rot=(0,0,0),lati=128):
        bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=lati,minor_segments=12,location=G(x,y,z),rotation=rot); o=bpy.context.object; o.data.materials.append(mat)
        for p in o.data.polygons: p.use_smooth=True
        return o
    def anello(s,x,y,z,r1,r2,h,mat,da=0,a=360,lati=128):
        """corona piatta (o un arco) spessa h"""
        n=max(3,int(lati*(a-da)/360)); V=[];Fc=[]
        for i in range(n+1):
            t=math.radians(da+(a-da)*i/n); c,q=math.cos(t),math.sin(t)
            V+=[(r1*c,r1*q,0),(r2*c,r2*q,0),(r1*c,r1*q,h),(r2*c,r2*q,h)]
        for i in range(n):
            k=i*4; Fc+=[(k+2,k+3,k+7,k+6),(k+1,k+5,k+7,k+3),(k,k+2,k+6,k+4),(k,k+4,k+5,k+1)]
        if a-da<360: Fc+=[(0,1,3,2),(n*4,n*4+2,n*4+3,n*4+1)]
        me=bpy.data.meshes.new('an'); me.from_pydata(V,[],Fc); return s._ogg(me,mat,(x,y,z))
    def esagoni(s,R,passo,mat,mat2=None,y=0,h=.12,fessura=.05,scarto=.012,quota=.0,forma=None):
        """pavimento di piastre esagonali smussate fino a raggio R; alcune (quota) in mat2"""
        a=passo/2; ca=a-fessura/2; V=[];Fc=[];Mi=[]
        def pez(cx,cz,dy,mi):
            b=len(V); rr=ca/math.cos(math.pi/6); sm=.035
            for ry,yy in((rr,-h),(rr,-sm),(rr-sm,0)):
                for i in range(6): t=math.pi/6+i*math.pi/3; V.append((cx+ry*math.cos(t),-(cz)+ry*math.sin(t),y+dy+yy))
            for k in(0,1):
                for i in range(6): j=(i+1)%6; Fc.append((b+k*6+i,b+k*6+j,b+k*6+6+j,b+k*6+6+i)); Mi.append(mi)
            Fc.append(tuple(b+12+i for i in range(6))); Mi.append(mi)
        n=int(R/passo)+3
        for q in range(-n,n+1):
            for t in range(-n*2,n*2+1):
                cx=passo*(q+(t%2)/2); cz=t*passo*math.sqrt(3)/2
                if (forma(cx,cz) if forma else math.hypot(cx,cz)<R): pez(cx,cz,s.r.uniform(-scarto,scarto),1 if s.r.random()<quota else 0)
        me=bpy.data.meshes.new('esa'); me.from_pydata(V,[],Fc); me.materials.append(mat); me.materials.append(mat2 or mat)
        for p,m in zip(me.polygons,Mi): p.material_index=m
        o=bpy.data.objects.new('esa',me); s.sc.collection.objects.link(o); return o
    def testo(s,t,x,y,z,dim,mat,ry=0,rx=math.pi/2,spess=.03,centro=True):
        c=bpy.data.curves.new('t','FONT'); c.body=t; c.size=dim; c.extrude=spess; c.font=s.font(); c.align_x='CENTER' if centro else 'LEFT'; c.align_y='CENTER'; o=bpy.data.objects.new('t',c); s.sc.collection.objects.link(o); o.location=G(x,y,z); o.rotation_euler=(rx,0,ry); c.materials.append(mat); return o
    def font(s):
        f=getattr(s,'_f',None)
        if not f: f=s._f=bpy.data.fonts.load('/home/claude/arene/bungee.ttf')
        return f
    def area(s,x,y,z,w,h,col,watt,verso=(0,0,0),rifl=False):
        l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=w; l.size_y=h; l.color=hx(col)[:3]; l.energy=watt; o=bpy.data.objects.new('a',l); s.sc.collection.objects.link(o); o.location=G(x,y,z); d=Vector(G(*verso))-o.location; o.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; o.visible_glossy=rifl; return o
    def punto(s,x,y,z,col,watt,r=.3):
        l=bpy.data.lights.new('p','POINT'); l.color=hx(col)[:3]; l.energy=watt; l.shadow_soft_size=r; o=bpy.data.objects.new('p',l); s.sc.collection.objects.link(o); o.location=G(x,y,z); o.visible_camera=False; return o
    def faro(s,x,y,z,verso,col,watt,ang=30,r=.2):
        l=bpy.data.lights.new('f','SPOT'); l.color=hx(col)[:3]; l.energy=watt; l.spot_size=math.radians(ang); l.spot_blend=.5; l.shadow_soft_size=r; o=bpy.data.objects.new('f',l); s.sc.collection.objects.link(o); o.location=G(x,y,z); d=Vector(G(*verso))-o.location; o.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); return o
    def sole(s,verso,col,forza,ang=2):
        l=bpy.data.lights.new('s','SUN'); l.color=hx(col)[:3]; l.energy=forza; l.angle=math.radians(ang); o=bpy.data.objects.new('s',l); s.sc.collection.objects.link(o); o.rotation_euler=Vector(G(*verso)).to_track_quat('-Z','Y').to_euler(); return o
    def fascio(s,x,y,z,verso,lung,r1,r2,col,forza):
        """raggio di luce visibile: cono trasparente che svanisce"""
        m,t=s._mat('fascio'); N=t.nodes; L=t.links; e=N.new('ShaderNodeEmission'); e.inputs[0].default_value=hx(col); tr=N.new('ShaderNodeBsdfTransparent'); ad=N.new('ShaderNodeAddShader'); tc=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],sp.inputs[0])
        r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=lung/2; r.inputs[2].default_value=-lung/2; r.inputs[3].default_value=1; r.inputs[4].default_value=0; L.new(sp.outputs[2],r.inputs[0]); lw=N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.5; i=N.new('ShaderNodeMath'); i.operation='SUBTRACT'; i.inputs[0].default_value=1; L.new(lw.outputs['Facing'],i.inputs[1]); pw=N.new('ShaderNodeMath'); pw.operation='POWER'; L.new(i.outputs[0],pw.inputs[0]); pw.inputs[1].default_value=2.2
        a=N.new('ShaderNodeMath'); a.operation='MULTIPLY'; L.new(r.outputs[0],a.inputs[0]); L.new(pw.outputs[0],a.inputs[1]); b=N.new('ShaderNodeMath'); b.operation='MULTIPLY'; L.new(a.outputs[0],b.inputs[0]); b.inputs[1].default_value=forza; L.new(b.outputs[0],e.inputs[1]); L.new(e.outputs[0],ad.inputs[0]); L.new(tr.outputs[0],ad.inputs[1]); o=N.new('ShaderNodeOutputMaterial'); L.new(ad.outputs[0],o.inputs[0])
        d=(Vector(G(*verso))-Vector(G(x,y,z))).normalized(); c=Vector(G(x,y,z))+d*lung/2; bpy.ops.mesh.primitive_cone_add(vertices=48,radius1=r2,radius2=r1,depth=lung,end_fill_type='NOTHING',location=c,rotation=d.to_track_quat('-Z','Y').to_euler()); ob=bpy.context.object; ob.data.materials.append(m)
        for p in ob.data.polygons: p.use_smooth=True
        ob.visible_shadow=False; ob.visible_diffuse=False; return ob
    def torre(s,x,z,w,d,base,cima,mat,neon=None,forza=10,dettagli=True):
        """grattacielo: corpo, arretramenti, spigoli al neon, antenne"""
        R=s.r; h=cima-base; s.scatola(x,base,z,w,h*.78,d,mat); k1=R.uniform(.6,.85); s.scatola(x,base+h*.78,z,w*k1,h*.15,d*k1,mat); k2=k1*R.uniform(.5,.8); s.scatola(x,base+h*.93,z,w*k2,h*.07,d*k2,mat); buio=s.pbr('#0b0d14',.4,.7)
        s.scatola(x,base+h*.78,z,w*1.04,.12,d*1.04,buio)
        if neon:
            n=s.luce(neon,forza); t=R.random()
            if t<.45: 
                for a in(-1,1): s.scatola(x+a*w/2,base,z+d/2,.07,h*.78,.07,n)
            elif t<.75: 
                for q in range(R.randint(1,4)): s.scatola(x,base+h*(.76-q*.05),z,w*1.05,.07,d*1.05,n)
            else: s.scatola(x+R.uniform(-.3,.3)*w,base+h*.3,z+d/2+.03,.12,h*.45,.06,n)
        if dettagli:
            for q in range(R.randint(1,3)): s.cilindro(x+R.uniform(-.2,.2)*w,cima,z+R.uniform(-.2,.2)*d,.03,R.uniform(.5,2),buio,6)
            if R.random()<.5: s._ogg(s._sfera(),s.luce('#ff3040',25),(x,cima+.6,z),sc=(.07,.07,.07))
    def _sfera(s):
        if 'sf' not in s.mesh: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1); o=bpy.context.object; s.mesh['sf']=o.data; bpy.data.objects.remove(o)
        return s.mesh['sf']
    def _box(s):
        if 'box' not in s.mesh: o=s.scatola(0,-999,0,.01,.01,.01,s.pbr('#000000'))
        return s.mesh['box']
    # ---- riprese
    def ripresa(s,vista,larg,file,campioni=64,extra=1.0):
        """vista: 'largo' o 'alto' (telefono), le stesse telecamere della battaglia, un po' piu' ampie"""
        P=VISTE[vista] if isinstance(vista,str) else vista; c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); s.sc.collection.objects.link(o); o.location=G(*P['pos']); d=Vector(G(*P['guarda']))-o.location; o.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); c.sensor_fit='VERTICAL'; c.angle=math.radians(P['fov']); c.clip_end=2000; s.sc.camera=o
        r=s.sc.render; r.engine='CYCLES'; r.resolution_x=larg; r.resolution_y=round(larg/P['asp']); r.resolution_percentage=100; y=s.sc.cycles; y.samples=campioni; y.use_adaptive_sampling=True; y.adaptive_threshold=.03; y.use_denoising=True; y.denoiser='OPENIMAGEDENOISE'; y.max_bounces=5; y.diffuse_bounces=2; y.glossy_bounces=3; y.transmission_bounces=3; y.transparent_max_bounces=16; y.caustics_reflective=False; y.caustics_refractive=False; y.sample_clamp_indirect=6; y.device='CPU'
        r.image_settings.file_format='OPEN_EXR'; r.image_settings.color_depth='16'; r.filepath=file; r.use_persistent_data=True; s.sc.view_settings.view_transform='Raw'; bpy.ops.render.render(write_still=True)
# le telecamere: stessi numeri di scena3d.js (elev, dist), con il campo un po' piu' largo per lasciare gioco ai movimenti
def _v(elev,dist,fov,asp): return dict(pos=(0,.2+dist*math.sin(elev),dist*math.cos(elev)),guarda=(0,.2,0),fov=fov,asp=asp)
VISTE={'largo':_v(.36,9.4,44,2.0),'alto':_v(.56,12.8,46,.62)}
VISTE['casa_largo']=dict(pos=(0,2.35,9.6),guarda=(0,2.05,0),fov=40,asp=1.9)
VISTE['casa_alto']=dict(pos=(0,2.7,12.2),guarda=(0,2.25,0),fov=50,asp=.56)
