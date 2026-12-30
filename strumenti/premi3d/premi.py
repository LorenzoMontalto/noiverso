# Premi in 3D (30 dic 2026): bustine, monete, potenziatori, scrigno, cristalli, medaglia del livello, coppa.
# Serve bpy (pip install bpy) e il font Bungee. Uso: python3 premi.py <cartella di uscita> <bungee.ttf> [nomi…]
import bpy, math, sys, os, random
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont, ImageFilter
OUT, FONT = sys.argv[1], sys.argv[2]; VOGLIO = sys.argv[3:]
def lin(h, k=1): h = h.lstrip('#'); v = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]; return [(((a + .055) / 1.055) ** 2.4 if a > .04045 else a / 12.92) * k for a in v] + [1]
def pulito():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; r = s.render; r.engine = 'CYCLES'; r.film_transparent = True; r.resolution_x = r.resolution_y = 440
    c = s.cycles; c.samples = 90; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 8; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'Medium High Contrast' if False else 'None'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; n = w.node_tree.nodes; bg = n.get('Background') or n.new('ShaderNodeBackground'); bg.inputs[0].default_value = lin('#a8a4c8'); bg.inputs[1].default_value = .85
    o = next((x for x in n if x.type == 'OUTPUT_WORLD'), None) or n.new('ShaderNodeOutputWorld'); w.node_tree.links.new(bg.outputs[0], o.inputs[0])
    def area(p, e, d, col='#ffffff'): L = bpy.data.lights.new('l', 'AREA'); L.energy = e; L.size = d; L.color = lin(col)[:3]; ob = bpy.data.objects.new('l', L); ob.location = p; ob.rotation_euler = (Vector((0, 0, 0)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(ob)
    area((-3, -4, 4.5), 520, 2.6); area((4, -3, 1.5), 260, 2, '#9fd8ff'); area((1.5, 3.5, 3.5), 520, 2, '#ffb0f0'); area((0, -5, -2.5), 90, 3, '#8fa4ff'); area((-4.5, 1, 0), 220, 1.2, '#ffffff')
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.lens = 85; cam.location = (0, -8.6, .9); cam.rotation_euler = (Vector((0, 0, 0)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(cam); s.camera = cam; return s
def mat(col, met=0., rug=.35, em=None, forza=0, coat=0, img=None, trasp=0, ior=1.45):
    m = bpy.data.materials.new('m'); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF'] if 'Principled BSDF' in m.node_tree.nodes else m.node_tree.nodes.new('ShaderNodeBsdfPrincipled'); i = p.inputs; i['Base Color'].default_value = lin(col); i['Metallic'].default_value = met; i['Roughness'].default_value = rug; i['Coat Weight'].default_value = coat; i['Coat Roughness'].default_value = .06
    if trasp: i['Transmission Weight'].default_value = trasp; i['IOR'].default_value = ior
    if em: i['Emission Color'].default_value = lin(em); i['Emission Strength'].default_value = forza
    if img: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(img); m.node_tree.links.new(t.outputs[0], i['Base Color']); m.node_tree.links.new(t.outputs[0], i['Emission Color']); i['Emission Strength'].default_value = .22
    return m
def ogg(nome, v, f, m, uv=None, liscio=False):
    me = bpy.data.meshes.new(nome); me.from_pydata(v, [], f); me.materials.append(m)
    if uv: l = me.uv_layers.new(); [setattr(l.data[k], 'uv', uv[me.loops[k].vertex_index]) for k in range(len(me.loops))]
    if liscio: [setattr(p, 'use_smooth', True) for p in me.polygons]
    o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o); return o
def smussa(o, w=.03, s=3): b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = s; b.limit_method = 'ANGLE'; b.angle_limit = .5; [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
def lastra(pts, sp, m, buco=None):   # poligono (x,z) con spessore sp lungo y; buco = altro poligono con lo stesso numero di punti
    n = len(pts); v = []; f = []
    for y in (-sp / 2, sp / 2): v += [(x, y, z) for x, z in pts]
    if buco:
        for y in (-sp / 2, sp / 2): v += [(x, y, z) for x, z in buco]
        for i in range(n): j = (i + 1) % n; f += [(i, j, 2 * n + j, 2 * n + i), (n + j, n + i, 3 * n + i, 3 * n + j), (j, i, n + i, n + j), (2 * n + i, 2 * n + j, 3 * n + j, 3 * n + i)]
    else: f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [((i + 1) % n, i, n + i, n + (i + 1) % n) for i in range(n)]
    o = ogg('l', v, f, m); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False); return o
esa = lambda r, k=1.0: [(r * math.sin(i * math.pi / 3) * k, r * math.cos(i * math.pi / 3)) for i in range(6)]
def testo(t, dim, sp, m, pos=(0, 0, 0), rot=(math.pi / 2, 0, 0), smusso=.012):
    c = bpy.data.curves.new('t', 'FONT'); c.body = t; c.font = bpy.data.fonts.load(FONT); c.size = dim; c.extrude = sp; c.bevel_depth = smusso; c.bevel_resolution = 2; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.materials.append(m); o = bpy.data.objects.new('t', c); o.location = pos; o.rotation_euler = rot; bpy.context.scene.collection.objects.link(o); return o
def gruppo(l, rot, pos=(0, 0, 0), sc=1): e = bpy.data.objects.new('g', None); bpy.context.scene.collection.objects.link(e); [setattr(o, 'parent', e) for o in l]; e.rotation_euler = [math.radians(a) for a in rot]; e.location = pos; e.scale = (sc,) * 3; return e
def scatta(nome): r = bpy.context.scene.render; r.filepath = f'{OUT}/{nome}.png'; r.image_settings.color_mode = 'RGBA'; bpy.ops.render.render(write_still=True); print('fatto', nome, flush=True)

# ---------- bustine ----------
def tela(nome, c1, c2, luce, segno='N'):
    W, H = 700, 980; im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im); a, b = [[int(x.lstrip('#')[i:i+2], 16) for i in (0, 2, 4)] for x in (c1, c2)]
    for y in range(H): k = y / H; d.line([(0, y), (W, y)], fill=tuple(int(a[i] * (1 - k) + b[i] * k) for i in range(3)))
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); o = ImageDraw.Draw(ov)
    for x in range(-900, 900, 130): o.polygon([(x, H), (x + 420, 0), (x + 470, 0), (x + 50, H)], fill=(255, 255, 255, 16))
    o.polygon([(0, 640), (W, 470), (W, 700), (0, 870)], fill=(0, 0, 0, 70)); cx, cy, R = W // 2, 400, 205
    es = lambda r: [(cx + r * math.sin(i * math.pi / 3), cy - r * math.cos(i * math.pi / 3)) for i in range(6)]
    gl = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(gl).polygon(es(R + 26), fill=luce + 'ff'); ov = Image.alpha_composite(ov, gl.filter(ImageFilter.GaussianBlur(34))); o = ImageDraw.Draw(ov); o.polygon(es(R), fill=luce + 'ff'); o.polygon(es(R - 17), fill='#0a0c20ff'); o.polygon(es(R - 34), outline=luce + 'aa', width=5)
    f = ImageFont.truetype(FONT, 210); o.text((cx, cy - 6), segno, font=f, fill='#ffffff', anchor='mm', stroke_width=5, stroke_fill=luce); f = ImageFont.truetype(FONT, 92); o.text((cx, 745), 'NOIVERSO', font=f, fill='#ffffff', anchor='mm', stroke_width=7, stroke_fill='#0a0c20')
    for y in (96, 884): o.line([(0, y), (W, y)], fill=luce + 'ff', width=7)
    im = Image.alpha_composite(im.convert('RGBA'), ov).convert('RGB'); p = f'{OUT}/_tela_{nome}.png'; im.save(p); return p
def bustina(nome, c1, c2, luce, met=.35, segno='N'):
    pulito(); m = mat('#ffffff', met, .3, coat=1, img=tela(nome, c1, c2, luce, segno)); NX, NY, W, H = 46, 64, 2.0, 2.8; v = []; uv = []; f = []; r = random.Random(4)
    for lato in (-1, 1):
        for j in range(NY + 1):
            for i in range(NX + 1):
                a, b = i / NX * 2 - 1, j / NY * 2 - 1; q = max(0, 1 - abs(b) / .87); gon = .26 * (1 - abs(a) ** 3.2) * min(1, q * 2.6) ** .7; cr = .022 * math.sin(i * 2.2) if abs(b) > .89 else 0; gr = .018 * math.sin(a * 9 + b * 5) * (1 - q) * (abs(b) < .87)
                v.append((a * W / 2 * (1 - .025 * (1 - q)), lato * (gon + .012) + cr + gr, b * H / 2 + (.02 * (i % 2) if abs(b) == 1 else 0))); uv.append(((a + 1) / 2, (b + 1) / 2))
    K = (NX + 1) * (NY + 1)
    for s in (0, 1):
        for j in range(NY):
            for i in range(NX): q = s * K + j * (NX + 1) + i; t = (q, q + 1, q + NX + 2, q + NX + 1); f.append(t if s == 0 else t[::-1])
    gruppo([ogg('b', v, f, m, uv, True)], (6, 9, 27), sc=.98); scatta('bustina-' + nome)
# ---------- monete ----------
ORO = lambda: mat('#ffbe3a', 1, .24, '#ffa010', .06)
def moneta(pos, rot, m, m2, R=.62):
    n = 64; c = [(R * math.sin(i / n * 2 * math.pi), R * math.cos(i / n * 2 * math.pi)) for i in range(n)]; l = [smussa(lastra(c, .17, m), .035)]; b = [(x * .8, z * .8) for x, z in c]; l.append(smussa(lastra([(x * .86, z * .86) for x, z in c], .2, m2, b), .012)); l.append(testo('N', R * 1.5, .05, mat('#fff0b0', .9, .2), (0, -.09, 0))); return gruppo(l, rot, pos)
def monete(nome, l): pulito(); m, m2 = ORO(), mat('#ffd76a', 1, .14); [moneta(p, r, m, m2) for p, r in l]; scatta(nome)
def m_poche(): monete('monete-1', [((-.5, .25, -.35), (80, 8, 0)), ((.48, .3, -.42), (76, -12, 10)), ((.0, -.35, .28), (12, 16, -16))])
def m_medie(): monete('monete-2', [((-.62, .1, -.95 + i * .2), (90 + (i % 2) * 2, 0, i * 40)) for i in range(6)] + [((.6, .0, -.95 + i * .2), (90, (i % 2) * 2, i * 55)) for i in range(4)] + [((.1, -.75, -.35), (14, 8, -12))])
def m_tante():
    r = random.Random(3); l = []
    for k, (q, n) in enumerate([(1.25, 9), (.85, 7), (.42, 4), (0, 1)]):
        for i in range(n): a = i / n * 6.283 + k * .5; l.append(((math.sin(a) * q, math.cos(a) * q * .75, -1.05 + k * .34 + r.random() * .1), (70 + r.random() * 34, r.random() * 40 - 20, math.degrees(-a) + r.random() * 30)))
    l += [((-.45, -1.0, -.1), (8, 14, 20)), ((.62, -.95, -.35), (16, -20, -22)), ((.05, -.4, .75), (10, 10, -14))]; monete('monete-3', l)
# ---------- potenziatori ----------
def potenz():
    pulito(); oro = mat('#e8b44a', 1, .22); scuro = mat('#0c2a2a', .6, .35, coat=1); verde = mat('#2aff8a', .1, .18, '#22ff80', .55, 1)
    fr = lambda z, s: [(0, z + .62 * s), (.86 * s, z - .12 * s), (.86 * s, z - .56 * s), (0, z + .14 * s), (-.86 * s, z - .56 * s), (-.86 * s, z - .12 * s)]
    gruppo([smussa(lastra(esa(1.32), .3, oro, esa(1.08)), .05), smussa(lastra(esa(1.1), .12, scuro), .02), smussa(lastra(fr(.28, .84), .46, verde), .06), smussa(lastra(fr(-.36, .84), .4, verde), .06)], (4, -8, 24)); scatta('potenziatore')
# ---------- cristalli ----------
def frammenti():
    pulito(); m = mat('#5adcff', 0, .04, '#1aa8ff', .5, 1, trasp=.55, ior=1.5); l = []
    for x, y, h, w, t in ((0, 0, 2.3, .52, 0), (-.62, .1, 1.45, .38, 24), (.64, .05, 1.6, .4, -22), (.24, -.5, .95, .3, -10), (-.3, -.5, .8, .26, 14)):
        v = [(0, 0, h)] + [(w * math.sin(i * math.pi / 3), w * math.cos(i * math.pi / 3), h * .7) for i in range(6)] + [(w * .74 * math.sin(i * math.pi / 3), w * .74 * math.cos(i * math.pi / 3), 0) for i in range(6)]; f = [(0, 1 + (i + 1) % 6, 1 + i) for i in range(6)] + [(1 + i, 1 + (i + 1) % 6, 7 + (i + 1) % 6, 7 + i) for i in range(6)] + [tuple(range(12, 6, -1))]
        o = ogg('c', v, f, m); o.location = (x, y, -1.15); o.rotation_euler = (0, math.radians(-t), .3); l.append(o)
    gruppo(l, (4, 0, 10), (0, 0, -.02)); scatta('frammenti')
# ---------- scrigno ----------
def scrigno():
    pulito(); corpo = mat('#4a2a9a', .7, .28, coat=1); oro = mat('#ffc24a', 1, .18); luce = mat('#ffffff', 0, .3, '#ff6ae0', 5); l = []
    box = lambda x, y, z, a, b, c, m, s=.05: l.append(smussa(ogg('q', [(x + i * a / 2, y + j * b / 2, z + k * c / 2) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m), s))
    box(0, 0, -.52, 2.3, 1.5, 1.02, corpo, .07); box(0, 0, .04, 2.2, 1.4, .1, luce, .01)
    n = 14; pr = [(.76 * math.cos(math.pi * i / n), .12 + .74 * math.sin(math.pi * i / n)) for i in range(n + 1)]; v = [(x, y, z) for x in (-1.15, 1.15) for y, z in pr]; K = n + 1; l.append(smussa(ogg('cop', v, [tuple(range(K)), tuple(range(2 * K - 1, K - 1, -1))] + [((i + 1) % K, i, K + i, K + (i + 1) % K) for i in range(K)], corpo), .05))
    for x in (-.92, .92): box(x, 0, -.52, .22, 1.6, 1.1, oro, .03); v = [(x + s * .11, y * 1.06, .12 + (z - .12) * 1.07) for s in (-1, 1) for y, z in pr]; l.append(smussa(ogg('f', v, [tuple(range(K)), tuple(range(2 * K - 1, K - 1, -1))] + [((i + 1) % K, i, K + i, K + (i + 1) % K) for i in range(K)], oro), .03))
    box(0, 0, -1.0, 2.42, 1.62, .13, oro, .03); s = lastra(esa(.42), .2, oro); s.location = (0, -.8, .02); l.append(smussa(s, .04)); l.append(testo('?', .66, .04, mat('#ffffff', 0, .3, '#ffffff', 1.2), (0, -.93, .02)))
    gruppo(l, (12, 0, 26), (0, 0, .1), .98); scatta('scrigno')
# ---------- medaglia del livello: il centro è vuoto, il numero lo scrive il gioco ----------
def medaglia(nome, c1, c2, gemma):
    pulito(); a = mat(c1, 1, .2); b = mat(c2, 1, .3); g = mat(gemma, 0, .06, gemma, .9, 1); nero = mat('#0a0c20', .5, .4, coat=1); l = [smussa(lastra(esa(1.36), .42, a, esa(1.1)), .07, 4), smussa(lastra(esa(1.13), .5, b, esa(1.0)), .03), smussa(lastra(esa(1.03), .3, g, esa(.965)), .01)]
    for i in range(6): t = i * math.pi / 3; c = lastra([(0, .17), (.12, 0), (0, -.17), (-.12, 0)], .2, g); c.location = (1.23 * math.sin(t), -.2, 1.23 * math.cos(t)); c.rotation_euler = (0, t, 0); l.append(smussa(c, .03))
    for s in (-1, 1):
        for k, (h, w) in enumerate(((.62, .52), (.42, .4), (.24, .28))): y = .3 - k * .36; l.append(smussa(lastra([(s * 1.12, y + .16), (s * (1.12 + w), y + h * .9), (s * (1.12 + w * .8), y + .1), (s * 1.12, y - .14)], .16, a), .025))
    gruppo(l, (0, 0, 0), (0, 0, 0), .86); scatta('medaglia-' + nome)
# ---------- coppa ----------
def coppa(nome, c1, c2):
    pulito(); m = mat(c1, 1, .17); n = 56; pr = [(.02, -1.28), (.62, -1.28), (.62, -1.1), (.5, -1.06), (.22, -.9), (.14, -.6), (.2, -.42), (.5, -.2), (.78, .2), (.88, .72), (.92, .98), (.86, .98), (.8, .7), (.68, .25), (.02, -.1)]; v = [(r * math.cos(i / n * 6.2832), r * math.sin(i / n * 6.2832), z) for i in range(n) for r, z in pr]; P = len(pr); l = [smussa(ogg('c', v, [(i * P + k, ((i + 1) % n) * P + k, ((i + 1) % n) * P + k + 1, i * P + k + 1) for i in range(n) for k in range(P - 1)], m), .01)]
    for s in (-1, 1):
        q = [(s * (.84 + .42 * math.sin(math.pi * i / 16)), .74 - .72 * i / 16) for i in range(17)]; c = bpy.data.curves.new('m', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .075; c.bevel_resolution = 5; sp = c.splines.new('POLY'); sp.points.add(16); [setattr(sp.points[i], 'co', (q[i][0] - s * .12 * (i / 16), 0, q[i][1], 1)) for i in range(17)]; c.materials.append(m); o = bpy.data.objects.new('m', c); bpy.context.scene.collection.objects.link(o); l.append(o)
    st = lastra([((.34 if i % 2 == 0 else .15) * math.sin(i * math.pi / 5), (.34 if i % 2 == 0 else .15) * math.cos(i * math.pi / 5)) for i in range(10)], .12, mat(c2, .2, .2, c2, .4, 1)); st.location = (0, -.82, .42); st.rotation_euler = (-.2, 0, 0); l.append(smussa(st, .02)); b = mat('#1a1c3a', .4, .3, coat=1); l.append(smussa(ogg('b', [(i * .72, j * .72, k) for i in (-1, 1) for j in (-1, 1) for k in (-1.55, -1.27)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], b), .05)); gruppo(l, (6, 0, 14), (0, 0, .24), .92); scatta('coppa-' + nome)
# ---------- corona della classifica ----------
def corona():
    pulito(); m = mat('#ffc23a', 1, .16); g1 = mat('#ff2e6a', .1, .08, '#ff2e6a', .7, 1); g2 = mat('#35d6ff', .1, .08, '#35d6ff', .7, 1); n = 120; punte = 6; v = []; l = []
    for R, base in ((1.12, -.62), (1.0, -.62)):
        for i in range(n): a = i / n * 2 * math.pi; q = (i / n * punte) % 1; h = .28 + .95 * max(0, 1 - abs(q - .5) * 2.35) ** 1.15; sv = 1 + .16 * max(0, h) ; v += [(R * math.sin(a), -R * math.cos(a), base), (R * sv * math.sin(a), -R * sv * math.cos(a), h)]
    f = []; K = 2 * n
    for i in range(n): j = (i + 1) % n; f += [(2 * i, 2 * j, 2 * j + 1, 2 * i + 1), (K + 2 * j, K + 2 * i, K + 2 * i + 1, K + 2 * j + 1), (2 * i + 1, 2 * j + 1, K + 2 * j + 1, K + 2 * i + 1), (2 * j, 2 * i, K + 2 * i, K + 2 * j)]
    l.append(smussa(ogg('c', v, f, m), .02))
    for z, r in ((-.6, .1), (-.14, .06)): bpy.ops.mesh.primitive_torus_add(major_radius=1.13, minor_radius=r, major_segments=90, minor_segments=16, location=(0, 0, z)); t = bpy.context.object; t.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in t.data.polygons]; l.append(t)
    for i in range(punte):
        a = (i + .5) / punte * 2 * math.pi; bpy.ops.mesh.primitive_uv_sphere_add(radius=.14, location=(1.36 * math.sin(a), -1.36 * math.cos(a), 1.3)); t = bpy.context.object; t.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in t.data.polygons]; l.append(t)
        c = lastra([(0, .2), (.15, 0), (0, -.2), (-.15, 0)], .16, g1 if i % 2 else g2); c.location = (1.13 * math.sin(a), -1.13 * math.cos(a), -.37); c.rotation_euler = (0, 0, a); l.append(smussa(c, .04))
    gruppo(l, (17, 0, 8), (0, 0, -.28), .93); scatta('corona')
TUTTI = {
    'corona': corona,
    'bustina-normale': lambda: bustina('normale', '#ff3a5a', '#5a0a24', '#ff5a78'), 'bustina-epica': lambda: bustina('epica', '#a84aff', '#2a0a6a', '#d79aff'), 'bustina-leggendaria': lambda: bustina('leggendaria', '#ffc83a', '#a84a04', '#fff0b0', .6), 'bustina-ultra': lambda: bustina('ultra', '#2a2438', '#0a080e', '#ffd76a', .7), 'bustina-mega': lambda: bustina('mega', '#2fb4ff', '#0a2a8a', '#a8ecff'), 'bustina-serie': lambda: bustina('serie', '#3adc8a', '#0a4a5a', '#c8ffe0', .35, '?'),
    'monete-1': m_poche, 'monete-2': m_medie, 'monete-3': m_tante, 'potenziatore': potenz, 'frammenti': frammenti, 'scrigno': scrigno,
    'medaglia-argento': lambda: medaglia('argento', '#dfe8ff', '#8a96c8', '#35d6ff'), 'medaglia-oro': lambda: medaglia('oro', '#ffc84a', '#c8780a', '#ff4a7a'), 'medaglia-viola': lambda: medaglia('viola', '#c890ff', '#6a2ad0', '#7df0ff'), 'medaglia-rosso': lambda: medaglia('rosso', '#ff8a9a', '#b0143a', '#ffd76a'), 'medaglia-nero': lambda: medaglia('nero', '#5a5a78', '#ffc84a', '#ff5ae0'),
    'coppa-oro': lambda: coppa('oro', '#ffc23a', '#ff4a7a'), 'coppa-argento': lambda: coppa('argento', '#dce6ff', '#35b6ff'), 'coppa-bronzo': lambda: coppa('bronzo', '#e8925a', '#ffd76a'),
}
for k, f in TUTTI.items():
    if not VOGLIO or k in VOGLIO: f()
print('FATTO')
