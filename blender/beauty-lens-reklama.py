# Beauty Lens — 15 s Shorts reklama (1080x1920, 30 fps), shisha 3D. Blender 4.2 LTS, glasskit.
# 0-2.8  HOOK: zardob shishasi + "WHAT'S INSIDE?"
# 2.8-6.2 SKAN: shisha linza halqasi yorliqni kattalashtiradi, moviy nur o'tadi — "SCAN THE LABEL"
# 6.2-10.8 NATIJA: 3 ta shisha karta (holatlar ilovaning ingredient-db.json bazasidan) — "EU & U.S. RULES"
# 10.8-15 LOGO: o'sha halqa brend belgisiga aylanadi — "Beauty Lens" + tugma
# Sinov: «Blender 3D» workflow, rejim=sinov (12 kadr). To'liq: rejim=toliq.
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy  # noqa: E402
import glasskit as gk  # noqa: E402

FPS = 30
SECONDS = 15
FONT = os.path.join(HERE, "fonts", "Poppins-Bold.ttf")
MAGENTA, VIOLET, BLUE, CYAN = "#ED4BDA", "#8C42FF", "#2765FF", "#19D9FF"
AMBER, PINK = "#FFB547", "#FF4F8B"
CHIPS = [("Phenoxyethanol", "EU: approved preservative", CYAN),
         ("Retinol", "EU: restricted", AMBER),
         ("Formaldehyde", "EU: banned", PINK)]
SINOV = "1,30,50,75,90,112,125,155,180,200,245,265,310,330,350,430"

a = gk.args()
if a.stills:
    a.stills = SINOV
sc = gk.scene_setup("shorts", fps=FPS, seconds=SECONDS, samples=a.samples)
sc.render.use_persistent_data = True
sc.cycles.sample_clamp_indirect = 4
sc.cycles.adaptive_threshold = 0.04
sc.cycles.max_bounces = sc.cycles.transmission_bounces = 8
sc.cycles.glossy_bounces = 4
sc.cycles.denoising_prefilter = "FAST"
gk.world_dark((0.004, 0.005, 0.016))


# ------------------------------------------------------------ yordamchilar
def glow(color, strength, rough=0.3):
    """matn va belgilar uchun: o'zi yorug', lekin yuzasi yaltiroq"""
    m = bpy.data.materials.new("glow")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    c = (*gk._hex(color), 1)
    b.inputs["Base Color"].default_value = c
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = 0.6
    b.inputs["Emission Color"].default_value = c
    b.inputs["Emission Strength"].default_value = strength
    return m


def tinted(color, rough, trans, emit=0.0):
    m, b = gk.material("colored", color=color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Transmission Weight"].default_value = trans
    b.inputs["Emission Color"].default_value = (*gk._hex(color), 1)
    b.inputs["Emission Strength"].default_value = emit
    return m


def text(body, mat, size, loc=(0, 0, 0), parent=None, depth=0.06, bevel=0.008, align="CENTER"):
    o = gk.glass_text(body, mat, size=size, depth=depth, bevel=bevel, font_path=FONT, loc=loc, parent=parent)
    o.data.align_x = align
    o.data.offset = -bevel          # qirra harfni semirtirmasin
    o.data.space_character = 1.04
    return o


def lathe(name, profile, mat, parent, seg=96):
    """profil [(r, z), ...] ni Z o'qi atrofida aylantiradi"""
    vs, fs, n = [], [], len(profile)
    for i in range(seg):
        an = 2 * math.pi * i / seg
        vs += [(r * math.cos(an), r * math.sin(an), z) for r, z in profile]
    for i in range(seg):
        j = (i + 1) % seg
        fs += [(i * n + k, j * n + k, j * n + k + 1, i * n + k + 1) for k in range(n - 1)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(vs, [], fs)
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    o.parent = parent
    return o


def arc(cx, cz, r, a0, a1, n=8):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
             cz + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def rrect(name, w, h, t, r, mat, loc=(0, 0, 0), parent=None, bevel=0.03):
    """burchagi yumaloq shisha plita, old tomoni kameraga (−Y)"""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    cu.extrude = max(0.001, t / 2 - bevel)
    cu.bevel_depth = bevel
    cu.bevel_resolution = 4
    x, y = w / 2 - r, h / 2 - r
    q = r - bevel
    pts = arc(x, y, q, 0, 90, 12) + arc(-x, y, q, 90, 180, 12) + arc(-x, -y, q, 180, 270, 12) + arc(x, -y, q, 270, 360, 12)
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for p, (px, py) in zip(sp.points, pts):
        p.co = (px, py, 0, 1)
    sp.use_cyclic_u = True
    cu.materials.append(mat)
    o = bpy.data.objects.new(name, cu)
    sc.collection.objects.link(o)
    o.location = loc
    o.rotation_euler[0] = math.pi / 2
    o.parent = parent
    return o


def torus(name, R, r, mat, parent=None, loc=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=128, minor_segments=24,
                                     location=loc, rotation=(math.pi / 2, 0, 0))
    o = bpy.context.object
    o.name = name
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.materials.append(mat)
    o.parent = parent
    return o


def curved_text(body, mat, size, z, R, parent):
    """yozuvni shisha yorlig'i egriligiga o'raydi"""
    cu = bpy.data.curves.new("lbl", "FONT")
    cu.body = body
    cu.size = size
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.font = bpy.data.fonts.load(FONT, check_existing=True)
    tmp = bpy.data.objects.new("lbl", cu)
    sc.collection.objects.link(tmp)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    for v in me.vertices:
        x, y = v.co.x, v.co.y
        v.co = (R * math.sin(x / R), -R * math.cos(x / R), z + y)
    me.materials.clear()
    me.materials.append(mat)
    o = bpy.data.objects.new("lbl", me)
    sc.collection.objects.link(o)
    o.parent = parent
    return o


# ------------------------------------------------------------ fon: brend rangidagi yumshoq nur (shisha shu bilan "ko'rinadi")
def backdrop():
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 5, 0), rotation=(math.pi / 2, 0, 0))
    o = bpy.context.object
    o.scale = (16, 20, 1)
    m = bpy.data.materials.new("fon")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N = nt.nodes.new
    geo = N("ShaderNodeNewGeometry")
    out = N("ShaderNodeOutputMaterial")
    add = None
    for (cx, cz, R, col, st) in [(-1.5, 1.8, 5.2, MAGENTA, 0.5), (1.7, -1.4, 5.6, BLUE, 0.5), (0.2, 0.3, 4.4, VIOLET, 0.5)]:
        d = N("ShaderNodeVectorMath")
        d.operation = "DISTANCE"
        d.inputs[1].default_value = (cx, 5, cz)
        nt.links.new(geo.outputs["Position"], d.inputs[0])
        r = N("ShaderNodeMapRange")
        r.interpolation_type = "SMOOTHERSTEP"
        r.inputs["From Min"].default_value = 0
        r.inputs["From Max"].default_value = R
        r.inputs["To Min"].default_value = st
        r.inputs["To Max"].default_value = 0
        nt.links.new(d.outputs["Value"], r.inputs["Value"])
        e = N("ShaderNodeEmission")
        e.inputs["Color"].default_value = (*gk._hex(col), 1)
        nt.links.new(r.outputs["Result"], e.inputs["Strength"])
        if add is None:
            add = e
        else:
            s = N("ShaderNodeAddShader")
            nt.links.new(add.outputs[0], s.inputs[0])
            nt.links.new(e.outputs[0], s.inputs[1])
            add = s
    nt.links.new(add.outputs[0], out.inputs["Surface"])
    o.data.materials.append(m)
    return o


backdrop()

white = glow("#FFFFFF", 1.0)
accent = glow("#F03CD8", 1.0)
cyan = glow(CYAN, 1.1)
clear, _ = gk.material("crystal")
rimglass = tinted("#E03CCB", 0.03, 0.97, 0.05)
card = tinted("#4A5FC0", 0.16, 0.85, 0.03)
liquid = tinted("#F0509A", 0.03, 0.85, 0.22)
chrome, cb = gk.material("metal_glass")
cb.inputs["Metallic"].default_value = 1.0
cb.inputs["Transmission Weight"].default_value = 0.0
cb.inputs["Base Color"].default_value = (0.85, 0.62, 0.72, 1)
cap = tinted("#2A1C52", 0.25, 0.0)
paper = glow("#F7ECF4", 0.22, 0.5)
ink = glow("#1B1033", 0.0, 0.6)

# ------------------------------------------------------------ zardob shishasi
bottle = gk.empty("Bottle")
R = 0.86
outer = [(0, -1.35)] + arc(R - 0.16, -1.19, 0.16, -90, 0) + arc(R - 0.3, 0.72, 0.3, 0, 90) + [(0.3, 1.02), (0.3, 1.2)]
inner = [(0.24, 1.2), (0.24, 0.96)] + arc(R - 0.33, 0.68, 0.24, 90, 0) + arc(R - 0.22, -1.1, 0.13, 0, -90) + [(0, -1.23)]
lathe("Glass", outer + inner, clear, bottle)
rl = R - 0.105
lathe("Liquid", [(0, -1.215)] + arc(rl - 0.12, -1.095, 0.12, -90, 0) + [(rl, 0.42), (0, 0.42)], liquid, bottle)
lathe("Collar", [(0, 1.06), (0.36, 1.06), (0.38, 1.08), (0.38, 1.36), (0.36, 1.38), (0, 1.38)], chrome, bottle)
lathe("Bulb", [(0.0, 1.38), (0.25, 1.38), (0.25, 1.5)] + arc(0.0, 1.88, 0.22, 0, 90, 10), cap, bottle)
lathe("Pipette", [(0, -0.75), (0.035, -0.72), (0.07, -0.5), (0.07, 1.06)], clear, bottle, seg=32)
# egri yorliq
RL, half = R + 0.008, math.radians(58)
n = 48
lv = [(RL * math.sin(-half + 2 * half * i / n), -RL * math.cos(-half + 2 * half * i / n), z) for i in range(n + 1) for z in (-1.02, 0.5)]
me = bpy.data.meshes.new("Label")
me.from_pydata(lv, [], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)])
for p in me.polygons:
    p.use_smooth = True
me.materials.append(paper)
lab = bpy.data.objects.new("Label", me)
sc.collection.objects.link(lab)
lab.parent = bottle
RT = RL + 0.006
curved_text("GLOW SERUM", ink, 0.17, 0.3, RT, bottle)
for i, row in enumerate(["INGREDIENTS:", "AQUA, GLYCERIN,", "NIACINAMIDE,", "PHENOXYETHANOL,", "RETINOL, PARFUM,", "FORMALDEHYDE"]):
    curved_text(row, ink, 0.115, 0.03 - i * 0.165, RT, bottle)

# ------------------------------------------------------------ linza (keyin — brend belgisi)
lens = gk.empty("Lens")
torus("LensRing", 1.0, 0.1, rimglass, lens)
torus("LensNeon", 0.875, 0.022, accent, lens, (0, -0.05, 0))
glass_disc = gk.blob("LensGlass", (0.87, 0.24, 0.87), clear, parent=lens)
dot = gk.blob("Dot", (0.34, 0.2, 0.34), white, parent=lens)
beam = gk.empty("Beam")
rrect("BeamBar", 2.3, 0.035, 0.03, 0.017, cyan, parent=beam, bevel=0.008)

# ------------------------------------------------------------ matnlar
FAR = (500, 0, 0)
hook = gk.empty("Hook")
text("WHAT'S", white, 1.16, (0, 0, 0.5), hook, 0.16, 0.018)
text("INSIDE?", accent, 1.22, (0, 0, -0.5), hook, 0.16, 0.018)
scan_t = gk.empty("ScanText")
text("SCAN", white, 1.2, (0, 0, 0.5), scan_t, 0.16, 0.018)
text("THE LABEL", cyan, 0.9, (0, 0, -0.42), scan_t, 0.16, 0.018)
rule_t = gk.empty("RuleText")
text("CHECKED AGAINST", white, 0.54, (0, 0, 0.42), rule_t, 0.12, 0.01)
text("EU & U.S. RULES", accent, 0.62, (0, 0, -0.24), rule_t, 0.12, 0.01)

chips = []
for name, status, col in CHIPS:
    c = gk.empty("Chip")
    rrect("ChipGlass", 3.15, 0.92, 0.16, 0.3, card, parent=c)
    m = glow(col, 1.1)
    gk.blob("ChipDot", (0.15, 0.08, 0.15), m, (-1.22, -0.14, 0), parent=c)
    text(name, white, 0.38, (-0.95, -0.12, 0.16), c, 0.03, 0.004, "LEFT")
    text(status, m, 0.225, (-0.95, -0.12, -0.22), c, 0.02, 0.003, "LEFT")
    chips.append(c)

name_t = gk.empty("Name")
text("Beauty Lens", white, 0.86, (0, 0, 0), name_t, 0.14, 0.014)
cta = gk.empty("CTA")
rrect("CtaGlass", 3.2, 0.84, 0.2, 0.41, rimglass, parent=cta, bevel=0.05)
text("Scan before you buy", white, 0.37, (0, -0.16, 0), cta, 0.04, 0.005)

# ------------------------------------------------------------ yorug'lik, kamera, zarralar, porlash
target = gk.empty("Target")
cam = gk.camera(target, lens=50, loc=(0, -11, 0.4))
gk.studio(target, "cool", accent=MAGENTA)
bpy.data.objects["RimR"].data.color = gk._hex(CYAN)
sweep, sd = gk.light_sweep(target)
for o in sc.objects:
    if o.type == "LIGHT":
        o.visible_camera = False
_, dust = gk.particles(34, color="#C9B8FF", spread=(4, 3, 9), size=0.014)

sc.use_nodes = True
ct = sc.node_tree
ct.nodes.clear()
rl_n, gl, co = (ct.nodes.new(x) for x in ("CompositorNodeRLayers", "CompositorNodeGlare", "CompositorNodeComposite"))
try:
    gl.glare_type = "BLOOM"
except TypeError:
    gl.glare_type = "FOG_GLOW"
gl.quality = "MEDIUM"
gl.threshold = 1.0
gl.size = 7
gl.mix = -0.92
ct.links.new(rl_n.outputs["Image"], gl.inputs["Image"])
ct.links.new(gl.outputs["Image"], co.inputs["Image"])


# ------------------------------------------------------------ harakat
def show(o, t, t0, t1, loc, base=1.0, dur=0.45, rise=0.5):
    """t0 da kattalashib chiqadi, t1 da kichrayib ketadi"""
    k = gk.ease_out(gk.window(t, t0, t0 + dur))
    q = gk.ease(gk.window(t, t1 - 0.3, t1))
    if k <= 0 or q >= 1:
        o.location, o.scale = FAR, (1, 1, 1)
        return
    s = base * (0.55 + 0.45 * k) * (1 - 0.95 * q)
    # yengil sakrash
    s *= 1 + 0.07 * math.sin(math.pi * gk.window(t, t0 + dur * 0.6, t0 + dur * 1.5))
    o.location = (loc[0], loc[1], loc[2] - rise * (1 - k))
    o.scale = (s, s, s)


def mix(p, q, k):
    return tuple(x + (y - x) * k for x, y in zip(p, q))


# rakurslar: (boshlanish, tugash, boshi, oxiri); holat = (burchak°, balandlik, masofa, nishon x, nishon z)
RAKURS = [
    (0.0, 1.6, (24, -1.7, 10.9, 0, 0.35), (9, -0.8, 10.6, 0, 0.35)),       # pastdan, qahramon kadr
    (1.6, 2.8, (-36, 0.9, 5.6, 0, -0.35), (-16, 0.3, 5.0, 0, -0.7)),       # yaqindan: shisha va yorliq
    (2.8, 3.9, (-16, 0.8, 11.0, 0, 0.3), (-5, 0.4, 10.8, 0, 0.3)),         # umumiy
    (3.9, 5.5, (14, 0.7, 6.6, 0, -0.35), (-7, 0.2, 5.9, 0, -1.0)),         # linza orqali yaqin
    (5.5, 6.2, (-7, 0.4, 10.9, 0, 0.3), (-3, 0.4, 10.9, 0, 0.3)),
    (6.2, 8.4, (-25, 1.7, 11.2, 0, 0.35), (-12, 1.0, 10.8, 0, 0.35)),      # yuqoridan yonlama
    (8.4, 10.6, (21, -1.3, 10.6, 0, 0.45), (7, -0.5, 10.5, 0, 0.4)),       # pastdan yonlama
    (10.6, 12.5, (34, -1.8, 7.6, 0, 1.0), (0, 0.2, 11.0, 0, 0.25)),        # logo atrofida aylanib chiqish
    (12.5, 15.1, (0, 0.2, 11.0, 0, 0.25), (-6, 0.3, 10.4, 0, 0.25)),
]


def rakurs(t):
    for t0, t1, p, q in RAKURS:
        if t < t1 - 1e-6:
            break
    k = gk.window(t, t0, t1)
    k = gk.ease_out(k) if t0 == 10.6 else k
    az, h, d, tx, tz = mix(p, q, k)
    az = math.radians(az)
    target.location = (tx, 0, tz)
    cam.location = (tx + d * math.sin(az), -d * math.cos(az), tz + h)


def pose(f):
    t = (f - 1) / FPS
    W, E = gk.window, gk.ease

    # 1-kadr muqova: hook allaqachon joyida
    show(hook, t, -1.0, 2.85, (0, -0.6, 2.42))
    show(scan_t, t, 2.8, 6.2, (0, -0.6, 2.42))
    show(rule_t, t, 6.2, 10.7, (0, -0.6, 2.55))

    # shisha: sekin buriladi, skanda yorliq to'g'ri qaraydi, natijada orqaga chekinadi
    k3 = E(W(t, 6.0, 6.9))
    out = E(W(t, 10.5, 11.1))
    if out >= 1:
        bottle.location, bottle.scale = FAR, (1, 1, 1)
    else:
        # oxirida linza ichiga tortiladi
        bottle.location = mix((0, 2.2 * k3, -0.72 + 0.1 * k3 + gk.float_z(t, 0.05, 4)), (0, 0.9, 1.35), out)
        s = (1.1 - 0.02 * k3) * (1 - 0.97 * out)
        bottle.scale = (s, s, s)
    ang = -0.85 + 0.85 * E(W(t, 0.0, 3.0)) + 0.5 * E(W(t, 6.0, 10.5)) + 6.28 * gk.ease(W(t, 10.3, 11.1)) * 0.5
    bottle.rotation_euler = (0, 0, ang)

    # linza: yondan kiradi -> yorliq ustida pastga yuradi -> natijada kadrdan chiqadi -> logoga aylanadi
    if t < 2.7 or 6.75 <= t < 10.4:
        lens.location, lens.scale, lens.rotation_euler = FAR, (1, 1, 1), (0, 0, 0)
    elif t < 6.75:
        kin = gk.ease_out(W(t, 2.7, 3.5))
        down = E(W(t, 3.5, 5.9))
        kout = E(W(t, 6.05, 6.75))
        p = mix((4.2, -2.0, 0.9), (0, -1.75, -0.1 - 1.1 * down), kin)
        lens.location = mix(p, (-4.4, -2.0, -0.6), kout)
        lens.scale = (1, 1, 1)
        lens.rotation_euler = (0, 0, 0.7 * (1 - kin) - 0.7 * kout)
    else:
        k = gk.ease_out(W(t, 10.4, 11.5))
        s = 0.25 + 0.95 * k
        lens.location = (0, -0.4, 1.35 + gk.float_z(t, 0.04, 4))
        lens.scale = (s, s, s)
        lens.rotation_euler = (0, 0, 2 * math.pi * (1 - k) + 0.22 * math.sin((t - 11.7) * 1.3) * W(t, 11.7, 12.2))
    dk = gk.ease_out(W(t, 11.4, 11.9)) * gk.pulse(t, 11.7, 0.4)
    dot.scale = (0.34 * dk, 0.2 * dk, 0.34 * dk) if dk > 0.01 else (0.001,) * 3
    dot.location = (0, -0.34, 0) if dk > 0.01 else (0, 0, 0)

    if 3.5 < t < 6.0:
        b = 0.5 - 0.5 * math.cos((t - 3.5) / 2.5 * 4 * math.pi)
        g = min(W(t, 3.5, 3.7), 1 - W(t, 5.8, 6.0))
        beam.location = (0, -1.25, 0.0 - 1.75 * b)
        beam.scale = (max(0.02, g), 1, 1)
    else:
        beam.location, beam.scale = FAR, (1, 1, 1)

    # kartalar navbat bilan ikki tomondan
    for i, c in enumerate(chips):
        t0 = 6.7 + i * 0.55
        k = gk.ease_out(W(t, t0, t0 + 0.6))
        q = E(W(t, 10.25 + i * 0.1, 10.75 + i * 0.1))
        if k <= 0 or q >= 1:
            c.location, c.rotation_euler = FAR, (0, 0, 0)
            continue
        side = -1 if i % 2 else 1
        c.location = (side * (5 * (1 - k) - 5 * q), -0.9, 1.0 - i * 1.15 + gk.float_z(t + i, 0.03, 3.2))
        c.rotation_euler = (0, 0, side * 0.6 * (1 - k) + 0.07 * math.sin(t * 1.4 + i))

    show(name_t, t, 11.5, 99, (0, -0.6, -0.45))
    show(cta, t, 12.2, 99, (0, -0.6, -1.6), base=gk.pulse(t, 13.2, 0.5) * gk.pulse(t, 14.1, 0.5))

    gk.sweep_at(sweep, sd, t, 0.4 if t < 5 else 7.6 if t < 11 else 12.4, 1.5, 1300)
    rakurs(t)
    gk.float_particles(dust, t)


gk.bake(pose,
        objs_loc=(hook, scan_t, rule_t, bottle, lens, dot, beam, name_t, cta, cam, target, sweep, *chips, *dust),
        objs_rot=(bottle, lens, *chips),
        objs_scale=(hook, scan_t, rule_t, bottle, lens, dot, beam, name_t, cta),
        lights=(sd,))
gk.render(a)
