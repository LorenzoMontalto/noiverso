# 2 gen 2027: il simbolo, la scritta e le gemme di Noiverso nello stile «Reattore» (vetro scuro, bordo acceso, angoli tagliati)
# uso: python3 segni.py <simbolo|icona|scritta|costo|potenza|spento> <lato px> <campioni>
import bpy, sys, math
from mathutils import Vector
CHE, PX, CAMP = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])

# le lettere: alte 100, asta 26, sempre con l'angolo in alto a sinistra e quello in basso a destra tagliati, come i tasti
LETTERE = {
    'N': (92, [[(12, 0), (32, 0), (66, 56), (66, 0), (92, 0), (92, 88), (80, 100), (60, 100), (26, 44), (26, 100), (0, 100), (0, 12)]]),
    'O': (92, [[(14, 0), (92, 0), (92, 86), (78, 100), (0, 100), (0, 14)], [(33, 25), (66, 25), (66, 68), (59, 75), (26, 75), (26, 32)]]),
    'I': (26, [[(9, 0), (26, 0), (26, 91), (17, 100), (0, 100), (0, 9)]]),
    'V': (98, [[(0, 0), (28, 0), (49, 64), (70, 0), (98, 0), (65, 100), (33, 100)]]),
    'E': (80, [[(14, 0), (80, 0), (80, 23), (26, 23), (26, 39), (72, 39), (72, 61), (26, 61), (26, 77), (80, 77), (80, 88), (68, 100), (0, 100), (0, 14)]]),
    'R': (90, [[(14, 0), (90, 0), (90, 52), (79, 64), (91, 100), (63, 100), (52, 67), (26, 67), (26, 100), (0, 100), (0, 14)], [(26, 23), (64, 23), (64, 38), (58, 44), (26, 44)]]),
    'S': (84, [[(14, 0), (84, 0), (84, 23), (26, 23), (26, 39), (84, 39), (84, 86), (70, 100), (0, 100), (0, 77), (58, 77), (58, 61), (0, 61), (0, 14)]]),
}
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
def lin(h):
    h = h.lstrip('#'); f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)
def mat(nome, base, rough=.25, metal=.6, em=None, forza=0, rampa=None, coat=0, asse='X', da=-1, a=1):
    """rampa = [(pos, colore)…] lungo un asse del mondo: la luce sfuma da un capo all'altro"""
    m = bpy.data.materials.new(nome); m.use_nodes = True; n = m.node_tree; p = n.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = lin(base); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal; p.inputs['Coat Weight'].default_value = coat
    if em: p.inputs['Emission Color'].default_value = lin(em); p.inputs['Emission Strength'].default_value = forza
    if rampa:
        g = n.nodes.new('ShaderNodeNewGeometry'); s = n.nodes.new('ShaderNodeSeparateXYZ'); r = n.nodes.new('ShaderNodeMapRange'); c = n.nodes.new('ShaderNodeValToRGB')
        n.links.new(g.outputs['Position'], s.inputs[0])
        if asse == 'D':   # diagonale: dall'alto a sinistra al basso a destra
            q = n.nodes.new('ShaderNodeMath'); q.operation = 'SUBTRACT'; n.links.new(s.outputs['X'], q.inputs[0]); n.links.new(s.outputs['Y'], q.inputs[1]); usc = q.outputs[0]
        else: usc = s.outputs[asse]
        n.links.new(usc, r.inputs['Value']); r.inputs['From Min'].default_value = da; r.inputs['From Max'].default_value = a; n.links.new(r.outputs['Result'], c.inputs['Fac'])
        e = c.color_ramp.elements
        while len(e) < len(rampa): e.new(.5)
        for k, (pos, col) in enumerate(rampa): e[k].position = pos; e[k].color = lin(col)
        n.links.new(c.outputs['Color'], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = forza
    return m
def forma(anelli, z, alto, m, smusso=.02, allarga=0, sc=1, dx=0, dy=0):
    """anelli = [contorno, buchi…] con la y verso il basso; li estrude di «alto» partendo da z"""
    cu = bpy.data.curves.new('f', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = alto / 2; cu.bevel_depth = smusso; cu.bevel_resolution = 3; cu.offset = allarga
    for k, pts in enumerate(anelli):
        pts = [((x + dx) * sc, -(y + dy) * sc) for x, y in pts]; area = sum(pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1] for i in range(len(pts)))
        if (area > 0) != (k > 0): pts = pts[::-1]
        sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = True
        for q, (x, y) in zip(sp.points, pts): q.co = (x, y, 0, 1)
    o = bpy.data.objects.new('f', cu); o.location.z = z + alto / 2; cu.materials.append(m); S.collection.objects.link(o); return o
def cornice(pts, z, alto, m, dentro, **k):
    """un contorno pieno con un buco: dentro = lo stesso contorno rimpicciolito"""
    return forma([pts, dentro], z, alto, m, **k)
def esagono(r, sx=1): return [(r * sx * math.cos(math.radians(a)), r * math.sin(math.radians(a))) for a in (-90, -30, 30, 90, 150, 210)]
def tagliato(l, c, c2=0):   # quadrato con gli angoli tagliati: c in alto a sinistra e in basso a destra, c2 negli altri due
    return [(-l + c, -l), (l - c2, -l), (l, -l + c2), (l, l - c), (l - c, l), (-l + c2, l), (-l, l - c2), (-l, -l + c)]
def luce(pos, verso, dim, col, w):
    d = bpy.data.lights.new('l', 'AREA'); d.size = dim; d.color = lin(col)[:3]; d.energy = w; o = bpy.data.objects.new('l', d); o.location = pos; o.rotation_euler = (Vector(verso) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
AURORA = [(0, '#6ff0ff'), (.3, '#8a4dff'), (.68, '#d93df0'), (1, '#ff3da8')]
vetro = lambda: mat('vetro', '#17104a', .16, .35, coat=1)
def simbolo(k=1, fondo=True):
    """la N dentro l'esagono"""
    if fondo:
        forma([esagono(1.0 * k)], -.16, .16, mat('corpo', '#20175e', .22, .8, coat=1), .03)
        cornice(esagono(1.0 * k), 0, .10, mat('bordo', '#ffffff', .3, 0, rampa=AURORA, forza=1.05, asse='D', da=-1.2 * k, a=1.2 * k), esagono(.925 * k), smusso=.006)
        cornice(esagono(.915 * k), 0, .05, mat('fascia', '#2c2178', .2, .9, coat=1), esagono(.80 * k), smusso=.012)
        cornice(esagono(.765 * k), .07, .012, mat('filo', '#ffffff', .3, 0, em='#7a5cff', forza=.8), esagono(.748 * k), smusso=.002)
        forma([esagono(.80 * k)], .05, .02, mat('dentro', '#0d0930', .12, .4, rampa=[(0, '#3a1aa8'), (.5, '#140c48'), (1, '#07051c')], forza=.55, asse='Y', da=-.8 * k, a=.6 * k, coat=1), .002)
    w, a = LETTERE['N']; sc = .0098 * k
    forma(a, .07, .10, mat('n0', '#2a1a86', .25, .8, rampa=[(0, '#7a35ff'), (1, '#ff3da8')], forza=.9, asse='X', da=-.5 * k, a=.5 * k), .004, .032 * k, sc, -w / 2, -50)
    forma(a, .15, .12, mat('n1', '#3a2a90', .2, .1, rampa=[(0, '#ff7fd0'), (.34, '#d8b4ff'), (.62, '#f4ecff'), (1, '#e6fbff')], forza=.95, asse='Y', da=-.5 * k, a=.5 * k, coat=1), .012, -.004, sc, -w / 2, -50)
def icona():
    forma([tagliato(3, 0, 0)], -.6, .1, mat('sf', '#0c0828', .5, 0, rampa=[(0, '#8a1f8e'), (.38, '#3a1690'), (1, '#0d0834')], forza=.85, asse='Y', da=-1.7, a=1.5), 0)
    import random; R = random.Random(5)
    for i in range(9):   # raggi di luce che partono dal simbolo
        a = i * 40 + 12; o = forma([[(-.02, 1.25), (.02, 1.25), (.10, 3.2), (-.10, 3.2)]], -.45, .01, mat('r', '#ffffff', .5, 0, em=['#7a5cff', '#ff5ab6', '#5ff0ff'][i % 3], forza=.55), 0); o.rotation_euler.z = math.radians(a)
    simbolo(1.18)
def scritta():
    T = 'NOIVERSO'; passo = 17; larg = sum(LETTERE[c][0] for c in T) + passo * (len(T) - 1); sc = .01; x = -larg / 2; m = larg * sc / 2
    bordo = mat('b', '#ffffff', .3, 0, rampa=AURORA, forza=1.0, da=-m, a=m); corpo = mat('c', '#1c1266', .2, .85, coat=1, rampa=[(0, '#2a1aa0'), (1, '#8a1f8e')], forza=.35, da=-m, a=m)
    faccia = mat('f', '#3a2a90', .18, .1, rampa=[(0, '#ff8ad6'), (.36, '#d0a6ff'), (.62, '#f6efff'), (1, '#eafcff')], forza=.95, asse='Y', da=-.5, a=.5, coat=1)
    for c in T:
        w, a = LETTERE[c]; forma(a, -.34, .30, corpo, .02, .050, sc, x, -50); forma(a, -.04, .05, bordo, .002, .052, sc, x, -50); forma(a, .01, .05, mat('s', '#0c0730', .3, .5), .002, .032, sc, x, -50); forma(a, .05, .10, faccia, .014, -.006, sc, x, -50); x += w + passo
    return m
def noidoku():
    forma([tagliato(3, 0, 0)], -.6, .1, mat('sf', '#0c0828', .5, 0, rampa=[(0, '#8a1f8e'), (.38, '#3a1690'), (1, '#0d0834')], forza=.85, asse='Y', da=-1.7, a=1.5), 0)
    forma([tagliato(1.12, .34, .06)], -.3, .28, mat('corpo', '#20175e', .22, .8, coat=1), .03); cornice(tagliato(1.12, .34, .06), 0, .08, mat('bordo', '#ffffff', .3, 0, rampa=AURORA, forza=1.05, asse='D', da=-1.6, a=1.6), tagliato(1.045, .31, .05), smusso=.006)
    col = [('#ff3da8', '#8a0f5a'), ('#5b62ff', '#1a1a9a'), ('#5b62ff', '#1a1a9a'), ('#ff3da8', '#8a0f5a'), None, ('#4fd8ff', '#0f6a9a'), ('#ffb84a', '#9a5208'), ('#ffb84a', '#9a5208'), ('#4fd8ff', '#0f6a9a')]
    for i, c in enumerate(col):
        x, y = (i % 3 - 1) * .645, (i // 3 - 1) * .645; q = [(a + x, b + y) for a, b in tagliato(.285, .085, .02)]
        if c: forma([q], -.01, .12, mat('t%d' % i, '#08041c', .2, .2, rampa=[(0, c[1]), (1, c[0])], forza=1.0, asse='Y', da=-y - .3, a=-y + .3, coat=1), .02)
        else: forma([q], -.01, .04, mat('tc', '#0d0930', .2, .4, coat=1), .01)
    w, a = LETTERE['N']; sc = .0074
    forma(a, .05, .10, mat('n0', '#2a1a86', .25, .8, rampa=[(0, '#7a35ff'), (1, '#ff3da8')], forza=.9, asse='X', da=-.4, a=.4), .004, .03, sc, -w / 2, -50)
    forma(a, .13, .12, mat('n1', '#3a2a90', .2, .1, rampa=[(0, '#ff7fd0'), (.34, '#d8b4ff'), (.62, '#f4ecff'), (1, '#e6fbff')], forza=.95, asse='Y', da=-.4, a=.4, coat=1), .012, -.004, sc, -w / 2, -50)
def gemma(pts, r1, r2, r3, luci, dentro, rif):
    sc = lambda k: [(x * k, y * k) for x, y in pts]
    forma([pts], -.30, .28, mat('corpo', '#1a1250', .2, .85, coat=1), .05); cornice(pts, 0, .10, mat('bordo', '#ffffff', .3, 0, rampa=luci, forza=1.05, asse='D', da=-1.2, a=1.2), sc(r1), smusso=.008)
    cornice(sc(r1 - .012), 0, .05, mat('fascia', '#150e44', .2, .9, coat=1), sc(r2), smusso=.01); forma([sc(r2 + .01)], .03, .02, mat('dentro', '#08041c', .2, .2, rampa=dentro, forza=1.0, asse='Y', da=-.85, a=.85, coat=1), .004)
    # una lama di riflesso in alto
    su = lambda q: q[1] + .16 * q[0] < .02; lama = []; P = sc(r3 + .04)   # la metà alta, tagliata in diagonale
    for a, b in zip(P, P[1:] + P[:1]):
        if su(a): lama.append(a)
        if su(a) != su(b):
            fa, fb = (q[1] + .16 * q[0] - .02 for q in (a, b)); t = fa / (fa - fb); lama.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    forma([lama], .055, .005, mat('rif', rif, .25, 0, rampa=[(0, dentro[1][1]), (1, rif)], forza=.55, asse='Y', da=-.1, a=.75), 0)
def camera(w, h=None, tilt=0):
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = w; o = bpy.data.objects.new('c', c); o.location = (0, -12 * math.sin(tilt), 12 * math.cos(tilt)); o.rotation_euler = (tilt, 0, 0); S.collection.objects.link(o); S.camera = o
    S.render.resolution_x = PX; S.render.resolution_y = round(PX * (h or w) / w)
alfa = True
if CHE == 'simbolo': simbolo(); camera(2.16)
elif CHE == 'icona': icona(); camera(3.0); alfa = False
elif CHE == 'noidoku': noidoku(); camera(2.75); alfa = False
elif CHE == 'scritta': m = scritta(); camera(2 * m + .34, 1.5, math.radians(-14))
elif CHE == 'costo': gemma(esagono(1), .88, .76, .66, [(0, '#b8fbff'), (.4, '#3fd0ff'), (.75, '#4a6bff'), (1, '#8a5cff')], [(0, '#3d8cff'), (.45, '#1b3fc4'), (1, '#0c1a6a')], '#7fc4ff'); camera(2.2)
elif CHE == 'potenza': gemma(tagliato(.86, .46, .12), .88, .76, .66, [(0, '#ffd0ee'), (.35, '#ff5ab6'), (.7, '#ff2f7a'), (1, '#ff7a3d')], [(0, '#ff3d8a'), (.45, '#b0145a'), (1, '#56063a')], '#ff9ac8'); camera(2.2)
elif CHE == 'spento': gemma(tagliato(.86, .46, .12), .88, .76, .66, [(0, '#dcd8ff'), (.5, '#8a86b8'), (1, '#5a5688')], [(0, '#565280'), (.5, '#34305c'), (1, '#1a1738')], '#8d89b8'); camera(2.2)
luce((-4, 5, 6), (0, 0, 0), 5, '#c9d4ff', 130); luce((5, -3, 5), (0, 0, 0), 4, '#ff9be0', 90); luce((0, 7, 2), (0, 0, 0), 6, '#8ff0ff', 80)
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = lin('#3a2a90'); w.node_tree.nodes['Background'].inputs[1].default_value = .5
S.render.engine = 'CYCLES'; S.cycles.samples = CAMP; S.cycles.use_denoising = True; S.render.film_transparent = alfa; S.view_settings.view_transform = 'Standard'
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = f'/home/claude/arene/segno_{CHE}_{PX}.png'; bpy.ops.render.render(write_still=True)
