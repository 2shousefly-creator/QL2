"""Plants, stones and cliffs for the Awaken map.

The game camera never turns and never tilts, so scenery is path traced once
from that exact angle under the game's own sun and shown on cut-out cards.
Each card also gets a top-down shadow for the painted ground. The ground
itself is three seamless tiles, photographed from the same angle.

    python nature.py --out=<folder> [--biome=desert] [--only=palm,cliff2] [--fast]

Every biome fills the same list of sprite names, so the map code can plant
any of them. A "tree1" is a kapok in the jungle and a fir in the snow.
"""
import json, math, os, sys
import bpy, bmesh
import numpy as np
from mathutils import Vector, noise

TAU = math.tau
FAST = '--fast' in sys.argv
OUT = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--out=')), '/tmp/awaken-nature')
ONLY = next((a.split('=', 1)[1].split(',') for a in sys.argv if a.startswith('--only=')), None)
BIOME = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--biome=')), 'jungle')
SNOWY, DRY = BIOME == 'snow', BIOME == 'desert'
os.makedirs(OUT, exist_ok=True)
# View direction and sunlight copied from view.ts and scene.ts.
PITCH = math.pi * .29
SIN, COS = math.sin(PITCH), math.cos(PITCH)
SUN = Vector((-46, -34, 54)).normalized()

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = .03
scene.cycles.max_bounces = 6
scene.cycles.transparent_max_bounces = 4
scene.cycles.use_denoising = False
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = .55

sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
sun.data.energy, sun.data.color, sun.data.angle = 5.2, (1, .88, .68), math.radians(1.2)
sun.rotation_euler = SUN.to_track_quat('Z', 'Y').to_euler()
scene.collection.objects.link(sun)
world = bpy.data.worlds.new('sky')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (.5, .66, .9, 1)
world.node_tree.nodes['Background'].inputs[1].default_value = .75
scene.world = world
camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
camera.data.type = 'ORTHO'
camera.data.clip_end = 400
camera.rotation_euler = (math.pi / 2 - PITCH, 0, 0)
scene.collection.objects.link(camera)
scene.camera = camera


def linear(hexa):
    c = np.array([(hexa >> s & 255) / 255 for s in (16, 8, 0)])
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


# ---------------------------------------------------------------- materials
def leaf_material(name='leaf', gloss=.55, through=.38):
    """Painted leaf that lets the sun through, coloured per vertex."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    out, mix = n.new('ShaderNodeOutputMaterial'), n.new('ShaderNodeMixShader')
    body, glow = n.new('ShaderNodeBsdfPrincipled'), n.new('ShaderNodeBsdfTranslucent')
    paint = n.new('ShaderNodeAttribute')
    paint.attribute_name = 'tint'
    warm = n.new('ShaderNodeMix')
    warm.data_type, warm.blend_type = 'RGBA', 'MULTIPLY'
    warm.inputs[0].default_value = 1
    warm.inputs[7].default_value = (1.5, 1.45, .45, 1)
    l.new(paint.outputs[0], warm.inputs[6])
    l.new(paint.outputs[0], body.inputs['Base Color'])
    l.new(warm.outputs[2], glow.inputs[0])
    body.inputs['Roughness'].default_value = gloss
    body.inputs['Specular IOR Level'].default_value = .22
    mix.inputs[0].default_value = through
    l.new(body.outputs[0], mix.inputs[1])
    l.new(glow.outputs[0], mix.inputs[2])
    l.new(mix.outputs[0], out.inputs[0])
    return m


def solid_material(name, dark, light, scale=6, rough=.9, stretch=(1, 1, 1), bump=.4):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    body = n['Principled BSDF']
    place, wave, ramp, relief = (n.new(k) for k in ('ShaderNodeTexCoord', 'ShaderNodeTexNoise', 'ShaderNodeValToRGB', 'ShaderNodeBump'))
    move = n.new('ShaderNodeMapping')
    move.inputs['Scale'].default_value = stretch
    l.new(place.outputs['Object'], move.inputs[0])
    l.new(move.outputs[0], wave.inputs['Vector'])
    wave.inputs['Scale'].default_value, wave.inputs['Detail'].default_value = scale, 8
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = .32, .7
    ramp.color_ramp.elements[0].color = (*linear(dark), 1)
    ramp.color_ramp.elements[1].color = (*linear(light), 1)
    l.new(wave.outputs[0], ramp.inputs[0])
    l.new(ramp.outputs[0], body.inputs['Base Color'])
    l.new(wave.outputs[0], relief.inputs['Height'])
    relief.inputs['Strength'].default_value = bump
    relief.inputs['Distance'].default_value = .08
    l.new(relief.outputs[0], body.inputs['Normal'])
    body.inputs['Roughness'].default_value = rough
    return m


bark = lambda: solid_material('bark', 0x4b3b2c, 0x9b8364, 9, stretch=(1, 1, 3))
wood = lambda: solid_material('wood', 0x3f3126, 0x8a7053, 7, stretch=(2.5, 2.5, .6))


# ---------------------------------------------------------------- geometry
def mesh(name, verts, faces, mat, tint=None):
    """Build an object from arrays. `tint` is one linear colour per vertex."""
    data = bpy.data.meshes.new(name)
    verts, faces = np.asarray(verts, np.float32), np.asarray(faces, np.int32)
    data.vertices.add(len(verts))
    data.vertices.foreach_set('co', verts.ravel())
    k = faces.shape[1]
    data.loops.add(faces.size)
    data.loops.foreach_set('vertex_index', faces.ravel())
    data.polygons.add(len(faces))
    data.polygons.foreach_set('loop_start', np.arange(0, faces.size, k, dtype=np.int32))
    data.update(calc_edges=True)
    data.validate()
    if tint is not None:
        layer = data.attributes.new('tint', 'FLOAT_COLOR', 'POINT')
        layer.data.foreach_set('color', np.concatenate([tint, np.ones((len(tint), 1))], 1).astype(np.float32).ravel())
    data.shade_smooth()
    data.materials.append(mat)
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    return obj


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def blades(p, d, side, length, width, droop, color, seg=4, fold=.25, shape='leaf', tip=1.0, twist=None):
    """Many folded leaves at once. Every argument is an array over leaves."""
    n = len(p)
    length, width, droop = (np.broadcast_to(np.asarray(v, float), n)[:, None] for v in (length, width, droop))
    up = np.cross(side, d)
    up *= np.where(up[:, 2:] < 0, -1, 1)
    rows = []
    for i in range(seg + 1):
        t = i / seg
        w = {'leaf': math.sin(math.pi * min(1, t * .93 + .07)) ** .8, 'grass': (1 - t) ** .7, 'strap': min(1, t * 7 + .35) * min(1, (1.02 - t) * 4)}[shape]
        c = p + d * length * t
        c = c + np.array([0, 0, -1]) * droop * length * t * t
        rows.append(np.stack([c - side * width * w + up * fold * width * w, c, c + side * width * w + up * fold * width * w], 1))
    v = np.stack(rows, 1).reshape(n, -1, 3)
    m = v.shape[1]
    quads = []
    for i in range(seg):
        for j in range(2):
            a = i * 3 + j
            quads.append((a, a + 1, a + 4, a + 3))
    faces = (np.array(quads)[None] + (np.arange(n) * m)[:, None, None]).reshape(-1, 4)
    shade = np.linspace(.8, 1.12 * tip, seg + 1)[None, :, None, None] * np.array([1, .86, 1])[None, None, :, None]
    tint = (np.asarray(color)[:, None, None, :] * shade).reshape(-1, 3)
    return v.reshape(-1, 3), faces, np.clip(tint, 0, 1)


def join(parts):
    v, f, c, k = [], [], [], 0
    for a, b, t in parts:
        v.append(a), f.append(b + k), c.append(t)
        k += len(a)
    return np.concatenate(v), np.concatenate(f), np.concatenate(c)


def tube(points, radii, mat, sides=9, name='tube'):
    points, rows = np.asarray(points, float), []
    for i, p in enumerate(points):
        axis = unit(points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)])
        u = unit(np.cross(axis, [.31, .95, .02]))
        w = np.cross(axis, u)
        a = np.arange(sides) * TAU / sides
        rows.append(p + (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w) * radii[i])
    faces = [(i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j)
             for i in range(len(points) - 1) for j in range(sides)]
    return mesh(name, np.concatenate(rows), faces, mat)


def palette(rng, n, colors, spread=.16):
    """Pick from a few leaf colours and jitter each pick slightly."""
    c = np.array([linear(h) for h in colors])[rng.integers(0, len(colors), n)]
    c = c * rng.uniform(1 - spread, 1 + spread, (n, 1))
    c[:, 0] *= rng.uniform(.86, 1.2, n)
    return c


JUNGLE = (0x4f7030, 0x5d7f34, 0x6f8f3a, 0x476a2f)
SUNLIT = (0x7f9a3c, 0x93a645, 0x6f8f3a, 0xa3ad4e)


# ---------------------------------------------------------------- plants
def fronds(rng, crown, count, length, colors, up=78, down=-34, pairs=42, leaflet=.52, width=.034, droop=.62, fold=.35, stalk=.12):
    """A whorl of feather leaves. Older leaves sit lower and hang further."""
    parts, stems = [], []
    for i in range(count):
        age = (i + .5) / count
        a = i * 2.39996 + rng.uniform(-.2, .2)
        rise = math.radians(up + (down - up) * age ** .9 + rng.uniform(-7, 7))
        out = np.array([math.cos(a), math.sin(a), 0])
        d = out * math.cos(rise) + np.array([0, 0, math.sin(rise)])
        L = length * rng.uniform(.85, 1.1) * (.72 + .28 * math.sin(math.pi * min(1, age + .25)))
        sag = droop * (.5 + .7 * age)
        t = np.linspace(stalk, 1, pairs)
        rib = crown + d * (L * t)[:, None] + np.array([0, 0, -1]) * (sag * L * t * t)[:, None]
        run = unit(d + np.array([0, 0, -1]) * (2 * sag * t)[:, None])
        side = unit(np.cross(run, [0, 0, 1]))
        lift = np.cross(side, run)
        size = leaflet * L / length * np.sin(np.pi * np.clip(t * .88 + .1, 0, 1)) ** .75
        shade = np.array([linear(colors[int(rng.integers(0, len(colors)))])]) * rng.uniform(.85, 1.15)
        if age > .9 and rng.random() < .6:
            shade = linear(0x9a7c42)[None] * rng.uniform(.8, 1.1)
        for s in (-1, 1):
            dirs = unit(side * s + run * (.55 + .5 * t[:, None]) + lift * fold + rng.normal(0, .07, (pairs, 3)))
            across = unit(np.cross(dirs, lift + rng.normal(0, .2, (pairs, 3))))
            parts.append(blades(rib, dirs, across, size * rng.uniform(.88, 1.1, pairs), width, .38, shade * rng.uniform(.88, 1.12, (pairs, 1)), 3, .2))
        stems.append((np.concatenate([[crown], rib]), L))
    v, f, c = join(parts)
    mesh('fronds', v, f, leaf_material('palm', .5, .3), c)
    rib_mat = solid_material('rib', 0x6d7a35, 0x9da24c, 4)
    for line, L in stems:
        tube(line[::4], np.linspace(.035, .008, len(line[::4])), rib_mat, 5, 'rib')


def palm(seed, height, spread, lean):
    rng = np.random.default_rng(seed)
    a = rng.uniform(0, TAU)
    t = np.linspace(0, 1, 22)
    line = np.stack([lean * t ** 1.8 * math.cos(a), lean * t ** 1.8 * math.sin(a), height * t], 1)
    r = .105 - .035 * t + .06 * np.exp(-t * 12) + .008 * (np.arange(22) % 2)
    tube(line, r, bark(), 11, 'trunk')
    top = line[-1]
    fronds(rng, top, 21, spread, (0x5f8236, 0x6e8f3b, 0x54762f, 0x86a041))
    for i in range(5):
        b = rng.uniform(0, TAU)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=.09, location=top + np.array([math.cos(b) * .13, math.sin(b) * .13, -.1]))
        bpy.context.object.data.materials.append(solid_material('nut', 0x6b5a2e, 0x8f8a3f, 5))


def areca(seed, size):
    """Several slim stems from one root, feathery and light."""
    rng = np.random.default_rng(seed)
    for i in range(4):
        a, d = i * 1.7 + rng.uniform(-.3, .3), rng.uniform(.08, .26) * size
        base = np.array([d * math.cos(a), d * math.sin(a), 0])
        top = base * 2.2 + np.array([0, 0, rng.uniform(.5, 1.15) * size])
        tube(np.linspace(base, top, 7), np.linspace(.045, .03, 7) * size, solid_material('cane', 0x8a8a4a, 0xb4ab62, 5), 7)
        fronds(rng, top, 8, 1.25 * size, (0x7d9a3d, 0x92a848, 0x6b8c38), 80, 8, 26, .42 * size, .03 * size, .5)


def fern(seed, size, colors=(0x5f8536, 0x7a9b40, 0x4d7430)):
    rng = np.random.default_rng(seed)
    fronds(rng, np.array([0, 0, .06]), 17, size, colors, 72, 6, 34, .27 * size, .03 * size, .55, .15, .05)


def banana(seed, size):
    rng = np.random.default_rng(seed)
    top = np.array([rng.uniform(-.1, .1), rng.uniform(-.1, .1), .75 * size])
    tube(np.linspace([0, 0, 0], top, 6), np.linspace(.11, .07, 6) * size, solid_material('stem', 0x6f7f3a, 0xa7a75a, 4), 9)
    parts = []
    for i in range(10):
        age, a = (i + .5) / 10, i * 2.4 + rng.uniform(-.2, .2)
        rise = math.radians(82 - 70 * age)
        d = np.array([math.cos(a) * math.cos(rise), math.sin(a) * math.cos(rise), math.sin(rise)])
        side = unit(np.cross(d, [0, 0, 1]))
        # Wind tears the blade into strips along its veins.
        L, n, sag = 1.45 * size * rng.uniform(.85, 1.1), 26, .5 + .35 * age
        t = np.linspace(.1, 1, n)
        rib = top + d * (L * t)[:, None] + np.array([0, 0, -1]) * (sag * L * t * t)[:, None]
        run = unit(d + np.array([0, 0, -1]) * (2 * sag * t)[:, None])
        w = .3 * size * np.sin(np.pi * np.clip(t * .9 + .06, 0, 1)) ** .6
        shade = linear((0x7f9f3e, 0x93ad48, 0x6a9038)[i % 3])[None] * rng.uniform(.88, 1.12)
        for s in (-1, 1):
            tear = np.cumsum(rng.normal(0, .05, n))[:, None]
            dirs = unit(side * s + run * .35 + np.array([0, 0, -1]) * (.18 + np.abs(tear)))
            parts.append(blades(rib, dirs, run, w * 1.02, L / n * .62, .25, np.repeat(shade, n, 0), 4, .02, 'strap'))
        tube(np.concatenate([[top], rib[::3]]), np.linspace(.03, .008, len(rib[::3]) + 1) * size, solid_material('rib', 0x6d7a35, 0x9da24c, 4), 5)
    v, f, c = join(parts)
    mesh('banana', v, f, leaf_material('broad', .45, .42), c)


def puffs(rng, blobs, density, leaf, colors, gloss='canopy', cap=0.0, slim=.27, core=.56, mottle=.12):
    """Cover ellipsoid clumps in individual leaves that face outwards.

    `cap` buries the upward side of each clump in snow.
    """
    parts = []
    for (c, r) in blobs:
        c, r = np.array(c, float), np.array(r, float)
        area = 4 * math.pi * ((r[0] * r[1]) ** 1.6 / 3 + (r[0] * r[2]) ** 1.6 / 3 + (r[1] * r[2]) ** 1.6 / 3) ** (1 / 1.6)
        n = int(area * density * 11 / leaf ** 2)
        q = unit(rng.normal(0, 1, (n, 3)))
        q = q[q[:, 2] > -.55]
        n = len(q)
        depth = rng.uniform(.62, 1.06, (n, 1)) ** .7
        # Broken noise keeps the outline from reading as a ball.
        lump = 1 + .13 * np.sin(q[:, :1] * 5 + c[0] * 3) + .11 * np.sin(q[:, 1:2] * 6 + c[1] * 5 + 1) + .08 * np.sin(q[:, 2:] * 9)
        p = c + q * r * depth * lump
        out = unit(q / r)
        d = unit(np.cross(out, rng.normal(0, 1, (n, 3))) + out * rng.uniform(.0, .8, (n, 1)) + np.array([0, 0, -.25]))
        side = unit(np.cross(d, out + rng.normal(0, .35, (n, 3))))
        tone = palette(rng, n, colors) * (.3 + .75 * np.clip(depth, .6, 1.1) ** 2) * rng.uniform(1 - mottle, 1 + mottle)
        broad = leaf * slim
        if cap:
            white = rng.random(n) < np.clip((q[:, 2] + .12) * 2.1, 0, 1) * cap
            tone[white] = linear(0xe9eff6) * rng.uniform(.86, 1.04, (int(white.sum()), 1))
            broad = np.where(white, leaf * .42, broad)
        parts.append(blades(p, d, side, leaf * rng.uniform(.7, 1.35, n), broad, .35, tone, 2, .22))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=9, radius=1, location=c)
        heart = bpy.context.object
        heart.scale = r * core
        heart.data.materials.append(solid_material('gloom', 0x1c2a13, 0x2c3d1b, 5))
    v, f, c = join(parts)
    mesh('leaves', v, f, leaf_material(gloss), c)


def tree(seed, height, spread, colors, leaf=.1, clumps=17, dense=.62):
    rng = np.random.default_rng(seed)
    blobs, fork = [], height * .42
    bend = rng.uniform(-.2, .2, 2)
    trunk = np.array([[0, 0, 0], [bend[0] * .3, bend[1] * .3, fork * .5], [bend[0], bend[1], fork]])
    tube(trunk, [.17, .115, .1], bark(), 9)
    for i in range(clumps):
        a = i * 2.39996 + rng.uniform(-.25, .25)
        d = spread * math.sqrt((i + .3) / clumps) * .74
        z = height * (1 - .42 * (d / spread) ** 1.5) - rng.uniform(.1, .62) * spread * .42
        c = np.array([bend[0] + d * math.cos(a), bend[1] + d * math.sin(a), max(z, fork + .15)])
        size = spread * rng.uniform(.24, .38)
        blobs.append((c, (size, size * rng.uniform(.8, 1), size * .56)))
        tube([trunk[-1], (trunk[-1] + c) / 2 + [0, 0, .1], c], [.07, .045, .02], bark(), 6)
    puffs(rng, blobs, dense, leaf, colors)
    for i in range(5):
        a = i * 1.26 + .3
        tube([[0, 0, .2], [.18 * math.cos(a), .18 * math.sin(a), .06], [.42 * math.cos(a), .42 * math.sin(a), -.04]], [.09, .06, .015], bark(), 6)


# ---------------------------------------------------------------- old giants
def limb(rng, base, to, r, mat, bow=.18, thin=.4, sides=9):
    """A thick crooked branch, returned as a line for whatever hangs on it."""
    base, to = np.asarray(base, float), np.asarray(to, float)
    L = np.linalg.norm(to - base)
    t = np.linspace(0, 1, 8)[:, None]
    line = base + (to - base) * t + np.sin(np.pi * t) * rng.normal(0, bow * .5, 3) * L + np.array([0, 0, 1]) * np.sin(np.pi * t) * bow * L
    line[1:-1] += rng.normal(0, .03 * L, (6, 3))
    tube(line, r * (1 - (1 - thin) * t[:, 0] ** .8), mat, sides, 'limb')
    return line


def roots(rng, reach, r, count, mat, rise=.7):
    """Buttresses that swell out of the trunk and dive into the earth. They
    stay thick to the end, so the ground swallows them instead of their tips
    lying on it."""
    for i in range(count):
        a = i * TAU / count + rng.uniform(-.25, .25)
        out, L = np.array([math.cos(a), math.sin(a), 0]), reach * rng.uniform(.5, .78)
        side = np.array([-out[1], out[0], 0]) * rng.uniform(-.3, .3)
        t = np.linspace(0, 1, 9)[:, None]
        line = out * L * t + side * L * t ** 2 + np.array([0, 0, 1]) * (rise * .85 * (1 - t) ** 2.8 - (r * 1.15) * t ** 1.5)
        tube(line, r * (1 - .42 * t[:, 0]), mat, 10, 'root')
    foot(np.random.default_rng(count * 7 + 1), reach * .72)


# What grows at the foot of an old tree in each climate.
FOOT = {'jungle': (0x5d7030, 0x4f6129, 0x6b7d35, 0x46562a), 'plains': (0x7f9440, 0x6f843a, 0x8f9c4c, 0x66783a), 'desert': (0xc4ab68, 0xa8905a, 0x9a9458), 'snow': (0xa8966a, 0xc0b088)}.get(BIOME, (0x5d7030, 0x4f6129, 0x6b7d35, 0x46562a))


def foot(rng, reach):
    """Grass that has closed over the roots, or the drift the wind has left."""
    if SNOWY:
        n, k = 72, 12
        r, a = np.linspace(0, 1, k)[:, None], np.arange(n)[None] * TAU / n
        wide = reach * (1.12 + .1 * np.sin(2 * a + 1) + .06 * np.sin(5 * a))
        z = reach * .34 * (1 - r ** 2) ** 1.6 - .02
        v = np.stack([r * wide * np.cos(a), r * wide * np.sin(a), np.broadcast_to(z, (k, n))], -1).reshape(-1, 3)
        f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(k - 1) for j in range(n)]
        mesh('drift', v, f, solid_material('drift', 0xe6edf5, 0xf4f7fb, 4, bump=.05))
    # Tufts close in on the bark and thin out from there.
    spots, each = (16, 14) if SNOWY else (22, 20) if DRY else (64, 30)
    a = np.arange(spots) * 2.39996 + rng.normal(0, .3, spots)
    d = reach * (.62 + .72 * rng.random(spots) ** 1.5) * (1 + .14 * np.sin(3 * a + reach * 9))
    k = np.repeat(np.arange(spots), each)
    n = len(k)
    p = np.stack([d[k] * np.cos(a[k]), d[k] * np.sin(a[k]), np.zeros(n)], 1) + rng.normal(0, .055, (n, 3)) * [1, 1, 0]
    up = unit(rng.normal(0, .42, (n, 3)) * [1, 1, .2] + [0, 0, 1])
    side = unit(np.cross(up, rng.normal(0, 1, (n, 3))))
    tall = (.2 + .2 * rng.random(spots) * np.clip(1.8 - d / reach, .3, 1))[k] * rng.uniform(.6, 1.1, n)
    v, f, c = blades(p, up, side, tall, .03, .45, palette(rng, n, FOOT), 5, .1, 'grass', 1.15)
    mesh('foot', v, f, leaf_material('grass', .5, .45), c)


def crown(rng, limbs_, reach, count, size, flat, low, high):
    """Clumps of leaves spread over the ends of the great limbs."""
    blobs = []
    for line in limbs_:
        for k in range(count):
            at = line[-1] if not k else line[int(rng.integers(4, 8))]
            a, d = rng.uniform(0, TAU), (0 if not k else rng.uniform(.35, 1)) * reach
            s = size * rng.uniform(.78, 1.2)
            z = np.clip(at[2] + rng.uniform(-.2, .5) * reach * .6, low, high)
            blobs.append((np.array([at[0] + d * math.cos(a), at[1] + d * math.sin(a), z]), (s, s * rng.uniform(.85, 1), s * flat)))
    return blobs


def banyan(seed, height, spread, colors, leaf=.13, hang=24):
    """Many fused stems under one vast roof, with roots let down from it."""
    rng, mat = np.random.default_rng(seed), solid_material('old', 0x4a3d30, 0x9c8a70, 7, stretch=(1, 1, 3.5))
    fork = height * .4
    for i in range(9):
        a, r = i * TAU / 9, rng.uniform(.2, .34)
        t = np.linspace(0, 1, 7)[:, None]
        twist = a + 1.1 * t[:, 0]
        line = np.stack([np.cos(twist), np.sin(twist), np.zeros(7)], 1) * (.46 - .2 * t) + np.array([0, 0, fork]) * t
        tube(line, r * (1.15 - .4 * t[:, 0]), mat, 9, 'stem')
    roots(rng, 1.5, .24, 11, mat, .75)
    lines = []
    for i in range(9):
        a, d = i * 2.39996, spread * (.42 + .42 * ((i * .618) % 1))
        lines.append(limb(rng, [.2 * math.cos(a), .2 * math.sin(a), fork * .9], [d * math.cos(a), d * math.sin(a), height * rng.uniform(.62, .78)], .23, mat, .12))
    for i in range(hang):
        line = lines[int(rng.integers(0, 9))]
        p = line[int(rng.integers(3, 8))] + rng.normal(0, .14, 3) * [1, 1, 0]
        foot = np.array([p[0] + rng.uniform(-.12, .12), p[1] + rng.uniform(-.12, .12), -.05])
        if rng.random() < .35:
            foot[2] = p[2] * rng.uniform(.25, .6)
        tube([p, (p + foot) / 2 + rng.normal(0, .05, 3), foot], [.045, .032, .05 if foot[2] < 0 else .012], mat, 6, 'aerial')
    blobs = crown(rng, lines, spread * .4, 6, spread * .165, .56, height * .6, height * .9)
    for i in range(9):
        a, d = i * 2.39996, spread * .34 * math.sqrt((i + .3) / 9)
        blobs.append((np.array([d * math.cos(a), d * math.sin(a), height * rng.uniform(.88, 1)]), (spread * .18, spread * .18, spread * .12)))
    puffs(rng, blobs, .55, leaf, colors, mottle=.3)


def emergent(seed, height, spread, colors, leaf=.12):
    """A pale column on plank buttresses with its crown above all others."""
    rng, mat = np.random.default_rng(seed), solid_material('pale', 0x5d5142, 0xa89a82, 6, stretch=(1, 1, 3))
    lean, fork = rng.uniform(-.3, .3, 2), height * .62
    t = np.linspace(0, 1, 9)[:, None]
    trunk = np.concatenate([lean * t ** 1.6, fork * t], 1)
    tube(trunk, .3 - .13 * t[:, 0] + .1 * np.exp(-t[:, 0] * 9), mat, 12, 'trunk')
    roots(rng, .95, .2, 7, mat, 1.7)
    top, lines = trunk[-1], []
    for i in range(11):
        a, d = i * 2.39996 + .4, spread * math.sqrt((i + .5) / 11) * .82
        lines.append(limb(rng, top - [0, 0, rng.uniform(0, .9)], [top[0] + d * math.cos(a), top[1] + d * math.sin(a), height * (.97 - .16 * (d / spread) ** 2) - rng.uniform(0, .5)], .12, mat, .08))
    puffs(rng, crown(rng, lines, spread * .3, 5, spread * .175, .5, fork + .5, height), .55, leaf, colors, mottle=.3)


def oldtree(seed, height, spread, colors, leaf=.11, girth=.4, boughs=8, tone=(0x463a2d, 0x937d61)):
    """A gnarled giant of the open country, broader than it is tall."""
    rng, mat = np.random.default_rng(seed), solid_material('gnarl', *tone, 8, stretch=(1, 1, 3), bump=.7)
    fork, bend = height * .36, rng.uniform(-.22, .22, 2)
    t = np.linspace(0, 1, 8)[:, None]
    trunk = np.concatenate([bend * np.sin(t * 2.2), fork * t], 1)
    tube(trunk, girth * (1.08 - .3 * np.sin(np.pi * t[:, 0]) + .35 * np.exp(-t[:, 0] * 7)), mat, 13, 'trunk')
    roots(rng, girth * 3.4, girth * .5, 8, mat, girth * 1.3)
    lines = []
    for i in range(boughs):
        a, d = i * TAU / boughs + rng.uniform(-.25, .25), spread * rng.uniform(.5, .84)
        top = height * rng.uniform(.6, .86)
        line = limb(rng, trunk[-1] - [0, 0, rng.uniform(0, .3)], [d * math.cos(a), d * math.sin(a), top], girth * .55, mat, .16)
        lines.append(line)
        for _ in range(2):
            at, b = line[int(rng.integers(3, 6))], a + rng.uniform(-.9, .9)
            lines.append(limb(rng, at, at + [spread * .3 * math.cos(b), spread * .3 * math.sin(b), height * rng.uniform(.08, .24)], girth * .26, mat, .1, .3, 7))
    blobs = crown(rng, lines, spread * .28, 3, spread * .15, .62, height * .56, height * .93)
    for i in range(9):
        a, d = i * 2.39996 + .5, spread * .36 * math.sqrt((i + .3) / 9)
        blobs.append((np.array([d * math.cos(a), d * math.sin(a), height * rng.uniform(.84, .98)]), (spread * .17, spread * .17, spread * .12)))
    puffs(rng, blobs, .55, leaf, colors, mottle=.3)


def column(seed, height, spread, colors, leaf=.1):
    """A poplar: one tall flame of leaves."""
    rng = np.random.default_rng(seed)
    tube([[0, 0, 0], [.03, 0, height * .4], [0, .02, height * .9]], [.2, .13, .03], bark(), 10)
    roots(rng, .6, .1, 6, bark(), .3)
    blobs = []
    for i in range(46):
        s = (i + .4) / 46
        a, w = i * 2.39996, spread * (math.sin(math.pi * (.13 + .83 * s) ** .8) ** .8)
        d = w * .62 * (.45 + .55 * rng.random())
        blobs.append((np.array([d * math.cos(a), d * math.sin(a), height * (.14 + .84 * s)]), (w * .34 + .06, w * .34 + .06, w * .58 + .16)))
    puffs(rng, blobs, .55, leaf, colors, mottle=.26)


def baobab(seed, height, spread, colors, leaf=.09):
    """A swollen trunk that holds a year of rain under a thin crown."""
    rng, mat = np.random.default_rng(seed), solid_material('baobab', 0x7d654d, 0xc3a585, 5, stretch=(1, 1, .5), bump=.5)
    fork = height * .62
    t = np.linspace(0, 1, 12)[:, None]
    trunk = np.concatenate([np.array([[.12, -.06]]) * np.sin(3 * t), fork * t], 1)
    girth = height * .115 * (1 + .22 * np.sin(np.pi * t[:, 0] * .9) - .42 * t[:, 0] ** 3 + .16 * np.exp(-t[:, 0] * 14))
    tube(trunk, girth, mat, 18, 'trunk')
    roots(np.random.default_rng(seed), girth[0] * 2.3, girth[0] * .36, 9, mat, girth[0] * .8)
    lines = []
    for i in range(9):
        a, d = i * 2.39996, spread * (.35 + .5 * ((i * .618) % 1))
        base = trunk[-1] + np.array([math.cos(a), math.sin(a), 0]) * girth[-1] * .55 - [0, 0, .25]
        line = limb(rng, base, [d * math.cos(a), d * math.sin(a), height * rng.uniform(.78, .97)], height * .036, mat, .1, .32)
        lines.append(line)
        for _ in range(3):
            at, b = line[int(rng.integers(3, 8))], a + rng.uniform(-1.2, 1.2)
            lines.append(limb(rng, at, at + [spread * .24 * math.cos(b), spread * .24 * math.sin(b), rng.uniform(.1, .5)], height * .016, mat, .06, .3, 6))
    blobs = [(line[-1] + rng.normal(0, .12, 3), (s, s, s * .5)) for line in lines for s in (spread * rng.uniform(.1, .16),)]
    puffs(rng, blobs, .5, leaf, colors, 'canopy', 0, .3, .5, .24)


def clump(*parts):
    """Several plants on one root, each built and then moved aside."""
    for build, x, y in parts:
        old = set(scene.objects)
        build()
        for o in set(scene.objects) - old:
            o.location = o.location + Vector((x, y, 0))
    bpy.context.view_layer.update()


def shrub(seed, size, leaf, colors, clumps=5, dense=.55):
    rng = np.random.default_rng(seed)
    blobs = []
    for i in range(clumps):
        a, d = i * 2.4, size * math.sqrt(i / clumps) * .8
        s = size * rng.uniform(.3, .5)
        blobs.append(((d * math.cos(a), d * math.sin(a), s * .62), (s, s, s * .78)))
    puffs(rng, blobs, dense, leaf, colors, 'shrub', .42 if SNOWY else 0)


def grass(seed, count, height, radius, colors, seeds=0):
    rng = np.random.default_rng(seed)
    a, d = rng.uniform(0, TAU, count), radius * np.sqrt(rng.random(count))
    p = np.stack([d * np.cos(a), d * np.sin(a), np.zeros(count)], 1)
    lean = np.stack([np.cos(a), np.sin(a), np.zeros(count)], 1) * (.25 + d / radius * .55)[:, None]
    up = unit(lean + rng.normal(0, .14, (count, 3)) + [0, 0, 1])
    side = unit(np.cross(up, rng.normal(0, 1, (count, 3))))
    v, f, c = blades(p, up, side, height * rng.uniform(.55, 1.1, count), .017 + .012 * height, .42, palette(rng, count, colors), 5, .1, 'grass', 1.25)
    mesh('grass', v, f, leaf_material('grass', .5, .45), c)
    for i in range(seeds):
        q = p[i] * .8
        tip = q + np.array([rng.uniform(-.12, .12), rng.uniform(-.12, .12), height * rng.uniform(1, 1.25)])
        tube([q, (q + tip) / 2, tip], [.01, .009, .008], solid_material('cane', 0x8a8a4a, 0xb4ab62, 5), 4)
        tube([tip - [0, 0, .16], tip - [0, 0, .08], tip], [.02, .032, .015], solid_material('cattail', 0x5d3f26, 0x8a6238, 8), 7)


def flowers(seed, hue):
    grass(seed, 60, .24, .26, (0x5f8236, 0x7a953f))
    rng = np.random.default_rng(seed)
    n = 16
    a, d = rng.uniform(0, TAU, n), .27 * np.sqrt(rng.random(n))
    c = np.stack([d * np.cos(a), d * np.sin(a), rng.uniform(.17, .3, n)], 1)
    parts = []
    for k in range(5):
        b = a + k * TAU / 5
        out = np.stack([np.cos(b), np.sin(b), np.full(n, .35)], 1)
        out = unit(out)
        parts.append(blades(c, out, unit(np.cross(out, [0, 0, 1])), .075, .026, .3, np.repeat(linear(hue)[None], n, 0), 2, .1))
    v, f, t = join(parts)
    mesh('petals', v, f, leaf_material('petal', .6, .3), t)


# ---------------------------------------------------------------- cold and dry country
def conifer(seed, height, spread, colors=(0x2f4a35, 0x3a573f, 0x27402f), tiers=10, snow=.62, girth=.11):
    """Fir built from drooping whorls of needled branches under fresh snow."""
    rng = np.random.default_rng(seed)
    tube([[0, 0, 0], [0, 0, height * .5], [0, 0, height * .97]], [girth, girth * .68, .015], bark(), 9)
    needles, drifts = [], []
    for i in range(tiers):
        t = (i + .35) / tiers
        z, reach = height * (.14 + .82 * t), spread * (1 - t) ** .85 + .07
        n = max(4, round(11 * (1 - .55 * t)))
        for k in range(n):
            a = k * TAU / n + i * 1.3 + rng.uniform(-.16, .16)
            out, L = np.array([math.cos(a), math.sin(a), 0]), reach * rng.uniform(.82, 1.12)
            m = max(8, round(L * 26))
            s = np.linspace(.04, 1, m)[:, None]
            rib = np.array([0, 0, z]) + out * L * s + np.array([0, 0, 1]) * L * (.1 * s - .5 * s ** 2)
            run = unit(out + np.array([0, 0, 1]) * (.1 - 1.0 * s))
            side = unit(np.cross(run, [0, 0, 1]))
            lift = np.cross(side, run)
            size = (.1 + .3 * L) * np.sin(np.pi * np.clip(s[:, 0] * .8 + .2, 0, 1)) ** .6
            for sign in (-1, 1):
                for tilt in (-.5, -.05, .4):
                    d = unit(side * sign + run * rng.uniform(.5, .95, (m, 1)) + lift * tilt + rng.normal(0, .1, (m, 3)))
                    tone = palette(rng, m, colors, .2) * (.62 + .5 * s) * (1 if tilt > -.4 else .6)
                    needles.append(blades(rib, d, unit(np.cross(d, lift + rng.normal(0, .3, (m, 3)))), size * rng.uniform(.75, 1.15, m), .02, .3, tone, 2, .1))
            # Snow settles in clumps along the shoulder of each branch.
            keep = rng.random(m) < snow * (.55 + .6 * s[:, 0])
            if keep.any():
                q = rib[keep] + lift[keep] * .035 + rng.normal(0, .012, (int(keep.sum()), 3))
                j = len(q)
                for sign in (-1, 1):
                    d = unit(side[keep] * sign + run[keep] * rng.uniform(.2, .8, (j, 1)) + rng.normal(0, .12, (j, 3)))
                    drifts.append(blades(q, d, unit(np.cross(d, lift[keep])), size[keep] * rng.uniform(.4, .8, j), .05 + .03 * L, .3, np.repeat(linear(0xe6edf5)[None], j, 0) * rng.uniform(.9, 1.04, (j, 1)), 3, .35, 'strap', .9))
    v, f, c = join(needles)
    mesh('needles', v, f, leaf_material('needle', .6, .15), c)
    v, f, c = join(drifts)
    mesh('drifts', v, f, leaf_material('drift', .8, .2), c)


def limbs(seed, height, reach, mat, start=.3, depth=3, thick=.055, frost=False):
    """Bare branching wood."""
    rng = np.random.default_rng(seed)

    def grow(base, d, length, r, level):
        mid = base + d * length * .5 + rng.normal(0, .04 * length, 3)
        end = base + d * length + [0, 0, .06 * length]
        tube([base, mid, end], [r, r * .78, r * .55], mat, 7 if level else 9)
        if frost:
            tube([base + [0, 0, r * .5], mid + [0, 0, r * .55], end + [0, 0, r * .4]], [r * .72, r * .62, r * .42], solid_material('frost', 0xd9e2ec, 0xf4f8fc, 5), 6)
        if level >= depth:
            return
        for k in range(3 if level else 5):
            turn = rng.uniform(0, TAU) if level else k * TAU / 5
            q = unit(d * .75 + np.array([math.cos(turn), math.sin(turn), rng.uniform(-.05, .5)]) * .75)
            at = base + d * length * (rng.uniform(.45, 1) if level else start + (1 - start) * (k + 1) / 5)
            grow(at, q, length * rng.uniform(.5, .68) * (reach if not level else 1), r * .56, level + 1)
    grow(np.zeros(3), np.array([0, 0, 1.0]), height, thick, 0)


def acacia(seed, height, spread, colors, count=13, leaf=.075, girth=1, dense=.3, core=.3):
    """Flat umbrella crown on a forked trunk."""
    rng = np.random.default_rng(seed)
    blobs, fork = [], np.array([rng.uniform(-.15, .15), 0, height * .4])
    tube([[0, 0, 0], fork * [.4, 1, .5], fork], np.array([.13, .1, .09]) * girth, bark(), 9)
    if girth > 2:
        roots(np.random.default_rng(seed), .13 * girth * 2.6, .13 * girth * .42, 7, bark(), .13 * girth)
    for i in range(count):
        a, d = i * 2.39996 + rng.uniform(-.3, .3), spread * math.sqrt((i + .4) / count) * .85
        c = np.array([fork[0] + d * math.cos(a), d * math.sin(a), height * rng.uniform(.88, 1.0) - .12 * d])
        r = spread * rng.uniform(.22, .33) * math.sqrt(13 / count)
        blobs.append((c, (r, r, r * .36)))
        tube([fork, (fork + c) / 2 + [0, 0, -.1], c], np.array([.055, .035, .015]) * girth, bark(), 6)
    puffs(rng, blobs, dense, leaf, colors, 'canopy', 0, .3, core, .12 if count == 13 else .26)


def cactus(seed, height, arms):
    """Ribbed columns with pale spines along each rib."""
    rng = np.random.default_rng(seed)
    skin = leaf_material('cactus', .6, 0)

    def column(line, r):
        line, sides, rows, tints = np.asarray(line, float), 48, [], []
        n = len(line)
        for i, p in enumerate(line):
            axis = unit(line[min(i + 1, n - 1)] - line[max(i - 1, 0)])
            u = unit(np.cross(axis, [.31, .95, .02]))
            w, a, t = np.cross(axis, u), np.arange(sides) * TAU / sides, i / (n - 1)
            rib = np.cos(a * 12)
            size = r * min(1, math.sqrt(max(0, 1 - ((t - .86) / .14) ** 2)) if t > .86 else 1) * (.9 + .1 * min(1, t * 6))
            rows.append(p + (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w) * (size * (1 + .1 * rib))[:, None])
            lit = np.clip(rib, 0, 1)[:, None] ** 6
            tints.append((linear(0x4b6638) * (1 - lit) + linear(0xb9b783) * lit) * rng.uniform(.94, 1.06))
        faces = [(i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j) for i in range(n - 1) for j in range(sides)]
        mesh('cactus', np.concatenate(rows), faces, skin, np.concatenate(tints))

    column(np.linspace([0, 0, -.05], [.04, 0, height], 28), .17)
    for i in range(arms):
        a, z = i * 2.6 + rng.uniform(-.3, .3), height * rng.uniform(.3, .5)
        out = np.array([math.cos(a), math.sin(a) * .6, 0])
        top = height * rng.uniform(.62, .86)
        bend = [out * .1 + [0, 0, z], out * .3 + [0, 0, z + .02], out * .42 + [0, 0, z + .14]]
        column(bend + [out * .45 + [0, 0, q] for q in np.linspace(z + .3, top, 12)], .115)


def agave(seed, size, colors, count=34, thick=.085):
    rng = np.random.default_rng(seed)
    age = (np.arange(count) + .5) / count
    a, rise = np.arange(count) * 2.39996, np.radians(80 - 66 * age)
    d = np.stack([np.cos(a) * np.cos(rise), np.sin(a) * np.cos(rise), np.sin(rise)], 1)
    side = unit(np.cross(d, [0, 0, 1]))
    v, f, c = blades(np.repeat([[0, 0, .04]], count, 0), d, side, size * rng.uniform(.8, 1.1, count) * (.7 + .3 * age), thick * size, .12, palette(rng, count, colors, .1), 6, .45, 'leaf', 1.3)
    mesh('agave', v, f, leaf_material('agave', .5, .1), c)


def pears(seed, size):
    """Prickly pear: flat pads that grow out of one another."""
    rng = np.random.default_rng(seed)
    skin = solid_material('pear', 0x4d6a38, 0x7b9150, 6, .7)

    def pad(base, a, tilt, r, level):
        c = base + np.array([math.cos(a) * math.sin(tilt), math.sin(a) * math.sin(tilt), math.cos(tilt)]) * r * .85
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=1, location=c)
        o = bpy.context.object
        o.scale, o.rotation_euler = (r * .78, r * .2, r), (0, tilt * math.cos(a), a + rng.uniform(.6, 2.4))
        o.data.materials.append(skin)
        o.data.shade_smooth()
        if level < 2:
            for _ in range(2):
                pad(c + [0, 0, r * .55], rng.uniform(0, TAU), rng.uniform(.25, .8), r * rng.uniform(.68, .86), level + 1)
    for i in range(4):
        b = i * 1.7
        pad(np.array([math.cos(b) * size * .28, math.sin(b) * size * .28, 0]), b, .4, size * .3, 0)


# ---------------------------------------------------------------- stone
def rock_material(name, dark, mid, light, moss=.55, top=0x5a6b2c, floor=0x5d4a2e, strata=1.0, moss_from=.62, cover=(0x35451c, None, 0x808a3c), rust=0x8a6238):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    body = n['Principled BSDF']
    geo, coord = n.new('ShaderNodeNewGeometry'), n.new('ShaderNodeTexCoord')
    split, face = n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeSeparateXYZ')
    l.new(coord.outputs['Object'], split.inputs[0])
    l.new(geo.outputs['Normal'], face.inputs[0])

    def noise(scale, detail=8, rough=.6, stretch=None):
        t = n.new('ShaderNodeTexNoise')
        t.inputs['Scale'].default_value, t.inputs['Detail'].default_value, t.inputs['Roughness'].default_value = scale, detail, rough
        src = coord.outputs['Object']
        if stretch:
            k = n.new('ShaderNodeMapping')
            k.inputs['Scale'].default_value = stretch
            l.new(src, k.inputs[0])
            src = k.outputs[0]
        l.new(src, t.inputs['Vector'])
        return t.outputs[0]

    def ramp(v, stops):
        r = n.new('ShaderNodeValToRGB')
        e = r.color_ramp.elements
        while len(e) < len(stops):
            e.new(.5)
        for q, (at, c) in zip(e, stops):
            q.position, q.color = at, (*((c,) * 3 if isinstance(c, (int, float)) and c <= 1 else linear(c)), 1)
        l.new(v, r.inputs[0])
        return r.outputs[0]

    def math_(op, a, b=0.0):
        k = n.new('ShaderNodeMath')
        k.operation = op
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)):
                k.inputs[i].default_value = v
            else:
                l.new(v, k.inputs[i])
        return k.outputs[0]

    def mix(f, a, b, blend='MIX'):
        k = n.new('ShaderNodeMix')
        k.data_type, k.blend_type = 'RGBA', blend
        for i, v in ((0, f), (6, a), (7, b)):
            if isinstance(v, (int, float)) and i == 0:
                k.inputs[i].default_value = v
            elif isinstance(v, int):
                k.inputs[i].default_value = (*linear(v), 1)
            else:
                l.new(v, k.inputs[i])
        return k.outputs[2]

    base = ramp(noise(.7, 10, .62), [(.3, dark), (.5, mid), (.7, light)])
    bands = noise(1.5, 6, .6, (.35, .35, 3.2))
    base = mix(.55 * strata, base, ramp(bands, [(.35, .42), (.5, .62), (.62, .95)]), 'OVERLAY')
    base = mix(.5, base, ramp(noise(9, 6, .7), [(.32, .3), (.6, .62)]), 'OVERLAY')
    # Rust stains, then dark weathering in every crevice.
    base = mix(math_('MULTIPLY', ramp(noise(1.1, 5), [(.52, 0.0), (.68, 1.0)]), .32), base, rust)
    edge = ramp(geo.outputs['Pointiness'], [(.44, .22), (.5, .56), (.56, .92)])
    base = mix(.8, base, edge, 'OVERLAY')
    damp = n.new('ShaderNodeAmbientOcclusion')
    damp.samples = 8
    damp.inputs['Distance'].default_value = .9
    base = mix(.75, base, ramp(damp.outputs['AO'], [(.25, .2), (.8, 1.0)]), 'MULTIPLY')
    # Soil dust climbs from the ground and moss settles on anything flat.
    rise = math_('ADD', split.outputs[2], math_('MULTIPLY', noise(1.7), -.9))
    base = mix(math_('MULTIPLY', ramp(rise, [(0.0, 1.0), (.55, 0.0)]), .6), base, floor)
    flat = math_('ADD', face.outputs[2], math_('MULTIPLY', math_('SUBTRACT', noise(1.6, 9, .7), .5), .9))
    spread = math_('MULTIPLY', ramp(flat, [(moss_from, 0.0), (min(.99, moss_from + .16), 1.0)]), moss)
    base = mix(spread, base, ramp(noise(7, 7, .7), [(.32, cover[0]), (.5, cover[1] or top), (.68, cover[2])]))
    l.new(base, body.inputs['Base Color'])
    body.inputs['Roughness'].default_value = .88
    body.inputs['Specular IOR Level'].default_value = .25
    relief = n.new('ShaderNodeBump')
    relief.inputs['Strength'].default_value, relief.inputs['Distance'].default_value = .85, .1
    l.new(math_('ADD', noise(7, 10, .68), math_('MULTIPLY', noise(26, 6, .7), .35)), relief.inputs['Height'])
    l.new(relief.outputs[0], body.inputs['Normal'])
    return m


def chunks(rng, radius, height, count, slim=.34, crown=.35):
    """Overlapping split columns, tallest near the middle."""
    pieces = []
    for i in range(count):
        a = i * 2.39996 + rng.uniform(-.3, .3)
        d = radius * .86 * math.sqrt((i + .2) / count)
        fall = 1 - (d / radius) ** 2.1 * (1 - crown)
        h = height * fall * rng.uniform(.72, 1.08)
        w = radius * slim * rng.uniform(.75, 1.25) * (1.15 - .35 * d / radius)
        n = 18
        q = rng.uniform(-1, 1, (n, 3))
        q[:, :2] = unit(q[:, :2]) * rng.uniform(.72, 1, (n, 1))
        q *= [w, w * rng.uniform(.6, 1), 1]
        top = q[:, 2] > 0
        q[:, 2] = np.where(top, h * rng.uniform(.86, 1, n), -.5)
        q[top, :2] *= rng.uniform(.55, .9)
        turn = rng.uniform(0, TAU)
        rot = np.array([[math.cos(turn), -math.sin(turn)], [math.sin(turn), math.cos(turn)]])
        q[:, :2] = q[:, :2] @ rot.T
        lean = np.array([math.cos(a), math.sin(a)]) * -.12 * h * d / radius
        q[top, :2] += lean + rng.normal(0, .05, 2) * h
        q[:, :2] += [d * math.cos(a), d * math.sin(a)]
        pieces.append(q)
    # What has come down lies round the foot, so no block ends in a point.
    n = 90
    a, r = rng.uniform(0, TAU, n), radius * (.78 + .16 * np.sin(np.arange(n) * .7)) * rng.uniform(.86, 1.04, n)
    rim = np.stack([np.cos(a) * r, np.sin(a) * r, np.full(n, -.3)], 1)
    dome = np.stack([np.cos(a) * r * .8, np.sin(a) * r * .8, np.full(n, height * .09)], 1)
    pieces.append(np.concatenate([rim, rim * [1, 1, 0] + [0, 0, .02], dome]))
    return pieces


def fracture(obj, rng, radius, rough):
    """Split the surface into blocks along Voronoi joints and bedding planes."""
    data, shift = obj.data, Vector(rng.uniform(-40, 40, 3))
    n = len(data.vertices)
    co, nor = np.empty(n * 3), np.empty(n * 3)
    data.vertices.foreach_get('co', co)
    data.vertices.foreach_get('normal', nor)
    co, nor = co.reshape(-1, 3), nor.reshape(-1, 3)
    move = np.empty(n)
    octaves = [(radius * .3, .058, .036), (radius * .12, .026, .02)]
    for i in range(n):
        x, y, z = co[i]
        p = Vector((x, y, z)) + shift
        warp = noise.noise_vector(p * (1.4 / radius ** .5)) * .22 * radius ** .5
        total = 0
        for size, step, crack in octaves:
            q = p + warp
            near, spots = noise.voronoi(Vector((q.x / size, q.y / size, q.z / size * .5)))
            total += radius * step * noise.cell(spots[0] * 7.3) - radius * crack * math.exp(-(near[1] - near[0]) / .07)
        # Harder beds stick out as thin ledges round the whole formation.
        bed = (z + .3 * noise.noise(p * .5)) / (radius * .19)
        total += radius * .028 * (abs((bed % 1) - .5) * 2) ** .6 * (1 - abs(nor[i, 2]))
        total += .05 * noise.ridged_multi_fractal(p * 2.6, 1, 2.1, 5, 1, 2) * radius ** .3
        move[i] = (total - radius * .05) * rough
    co += nor * move[:, None]
    data.vertices.foreach_set('co', co.ravel())
    data.update()


def stone(seed, radius, height, count, voxel, mat, rough=1.0, slim=.34, crown=.35, squash=1.0):
    """Fuse the columns into one body and break its surface."""
    rng = np.random.default_rng(seed)
    bm = bmesh.new()
    for q in chunks(rng, radius, height, count, slim, crown):
        verts = [bm.verts.new((x, y * squash, z)) for x, y, z in q]
        got = bmesh.ops.convex_hull(bm, input=verts)
        bmesh.ops.delete(bm, geom=[v for v in verts if not v.link_faces], context='VERTS')
    data = bpy.data.meshes.new('stone')
    bm.to_mesh(data)
    bm.free()
    obj = bpy.data.objects.new('stone', data)
    scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    mod = obj.modifiers.new('fuse', 'REMESH')
    mod.mode, mod.voxel_size = 'VOXEL', voxel * (2 if FAST else 1)

    bpy.ops.object.convert(target='MESH')
    obj = bpy.context.object
    fracture(obj, rng, radius, rough)
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    obj.data.shade_smooth()
    return obj


def ledge_plants(obj, seed, count, low):
    """Root grass tufts and small bushes on the flat tops of a cliff."""
    rng = np.random.default_rng(seed)
    if SNOWY:
        return
    data = obj.data
    n = len(data.polygons)
    normal, centre = np.empty(n * 3), np.empty(n * 3)
    data.polygons.foreach_get('normal', normal)
    data.polygons.foreach_get('center', centre)
    normal, centre = normal.reshape(-1, 3), centre.reshape(-1, 3)
    good = np.nonzero((normal[:, 2] > .8) & (centre[:, 2] > low))[0]
    if not len(good):
        return
    pick = centre[rng.choice(good, count * 26)]
    k = len(pick)
    up = unit(rng.normal(0, .34, (k, 3)) + [0, 0, 1])
    tufts = {'desert': (0xb59a5a, 0x9c8347, 0xc7b074), 'plains': (0x7d9440, 0xa3a24d, 0x67823a)}.get(BIOME, (0x6f8436, 0x8f9a45, 0x57702f, 0xa39c50))
    v, f, c = blades(pick - [0, 0, .02], up, unit(np.cross(up, rng.normal(0, 1, (k, 3)))), rng.uniform(.14, .36, k), .02, .5, palette(rng, k, tufts), 4, .1, 'grass')
    mesh('ledge', v, f, leaf_material('grass', .5, .45), c)
    blobs = []
    for q in centre[rng.choice(good, count)]:
        s = rng.uniform(.14, .3) * (1.7 if rng.random() < .2 else 1)
        blobs.append((q + [0, 0, s * .25], (s, s, s * .66)))
    puffs(rng, blobs[::4] if DRY else blobs, .5, .075, (0x8b8a55, 0x77804a) if DRY else JUNGLE + SUNLIT[:1], 'shrub')
    if BIOME != 'jungle':
        return
    # Creepers hang over the edges.
    drop = centre[rng.choice(good, count * 5)]
    k = len(drop)
    out = unit(drop * [1, 1, 0] + rng.normal(0, .8, (k, 3)) * [1, 1, 0] + [0, -.6, 0])
    v, f, c = blades(drop + out * .1, unit(out + [0, 0, .25]), unit(np.cross(out, [0, 0, 1.])), rng.uniform(.3, .75, k), .05, 1.5, palette(rng, k, JUNGLE), 6, .15, 'strap')
    mesh('creeper', v, f, leaf_material('shrub'), c)


STONE = {
    'jungle': dict(dark=0x3f3930, mid=0x6f6555, light=0x9c8f77),
    'plains': dict(dark=0x4a4740, mid=0x7d786c, light=0xaaa593),
    'desert': dict(dark=0x7a4a2e, mid=0xb0774a, light=0xd9ab74, floor=0xb68a58, rust=0x9a4f2c),
    'snow': dict(dark=0x2f3640, mid=0x59626d, light=0x8d97a1, floor=0xd5dde6, rust=0x6d6a62, cover=(0xcfdae6, 0xe8eef5, 0xf7fafd), moss_from=.76),
}.get(BIOME, (0x5d7030, 0x4f6129, 0x6b7d35, 0x46562a))


def lichen(amount):
    """Moss in the wet, bare rock in the desert and deep snow in the north."""
    return 1.0 if SNOWY else 0.0 if DRY else amount


def cliff(seed, radius, height, count, squash=1.0, slim=.32, crown=.42):
    obj = stone(seed, radius, height, count, (.042 if BIOME == 'jungle' else .055) * radius / 4, rock_material('cliff', **STONE, moss=lichen(.85)), slim=slim, crown=crown, squash=squash)
    ledge_plants(obj, seed, 60, height * .3)


def outcrop(seed, radius, height, count):
    obj = stone(seed, radius, height, count, .026, rock_material('outcrop', **STONE, moss=lichen(.7)), .7, .62, .2)
    ledge_plants(obj, seed, 24, height * .2)


def boulder(seed, size, count=3):
    """One squat body, widest where it sits in the soil, and the pieces that split off it."""
    rng = np.random.default_rng(seed + 100)
    bm = bmesh.new()
    parts = [(0, 0, size * .86, size * rng.uniform(.62, .8))]
    for i in range(count - 1):
        a, r = rng.uniform(0, TAU), size * rng.uniform(.28, .46)
        parts.append((math.cos(a) * (size * .8 + r * .25), math.sin(a) * (size * .8 + r * .25), r, r * rng.uniform(.6, .9)))
    for x, y, r, h in parts:
        n = 46
        q = unit(rng.normal(0, 1, (n, 3)))
        q[:, 2] = np.abs(q[:, 2])
        # A few flat faces, where it came away from the cliff.
        for _ in range(5):
            d = unit(rng.normal(0, 1, 3) * [1, 1, .6] + [0, 0, .25])
            over = np.maximum(q @ d - rng.uniform(.66, .86), 0)
            q -= over[:, None] * d
        turn = rng.uniform(0, TAU)
        rot = np.array([[math.cos(turn), -math.sin(turn)], [math.sin(turn), math.cos(turn)]])
        q[:, :2] = (q[:, :2] * [1, rng.uniform(.68, .9)]) @ rot.T
        low = q * [1.04, 1.04, 0] + [0, 0, -.35]
        q = np.concatenate([q, low]) * [r, r, h] + [x, y, 0]
        verts = [bm.verts.new(v) for v in q]
        got = bmesh.ops.convex_hull(bm, input=verts)
        bmesh.ops.delete(bm, geom=[v for v in verts if not v.link_faces], context='VERTS')
    data = bpy.data.meshes.new('stone')
    bm.to_mesh(data); bm.free()
    obj = bpy.data.objects.new('stone', data)
    scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    mod = obj.modifiers.new('fuse', 'REMESH')
    mod.mode, mod.voxel_size = 'VOXEL', .014 * (2 if FAST else 1)
    bpy.ops.object.convert(target='MESH')
    obj = bpy.context.object
    fracture(obj, rng, size, .34)
    obj.data.materials.clear()
    obj.data.materials.append(rock_material('boulder', **STONE, moss=lichen(.5), strata=.35))
    obj.data.shade_smooth()


def pebbles(seed):
    rng = np.random.default_rng(seed)
    mat = rock_material('pebble', **STONE, moss=lichen(.2) * .6, strata=.2)
    for i in range(7):
        a, d = i * 2.4, .1 * math.sqrt(i) * 1.4
        s = rng.uniform(.05, .14)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=s, location=(d * math.cos(a), d * math.sin(a), s * .35))
        o = bpy.context.object
        o.scale = (1, rng.uniform(.7, 1), rng.uniform(.55, .8))
        o.rotation_euler = (0, 0, rng.uniform(0, 6))
        o.data.materials.append(mat)


def log(seed):
    rng = np.random.default_rng(seed)
    line = np.array([[-.95, -.1, .15], [-.4, .03, .17], [.2, .02, .165], [.9, .16, .14]])
    tube(line, [.17, .155, .15, .125], wood(), 14)
    tube([[.2, .02, .2], [.42, -.2, .42]], [.05, .025], wood(), 7)
    n = 260
    p = line[0] + (line[-1] - line[0]) * rng.random((n, 1)) + np.stack([np.zeros(n), rng.normal(0, .07, n), np.full(n, .13)], 1)
    up = unit(rng.normal(0, .5, (n, 3)) + [0, 0, .7])
    v, f, c = blades(p, up, unit(np.cross(up, rng.normal(0, 1, (n, 3)))), .07, .03, .4, palette(rng, n, (0x5f7a30, 0x7d9340)), 2, .1)
    if BIOME in ('jungle', 'plains'):
        mesh('moss', v, f, leaf_material('grass', .5, .45), c)
        fern(seed + 1, .42)
    elif SNOWY:
        tube(line + [0, 0, .1], [.12, .13, .12, .08], solid_material('frost', 0xd9e2ec, 0xf4f8fc, 5), 12)


# ---------------------------------------------------------------- output
def shadow(name, reach):
    """Shade cast on level ground, for painting into the map."""
    size = math.ceil(2 * reach * 24)
    plane = bpy.data.meshes.new('ground')
    plane.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)])
    ground = bpy.data.objects.new('ground', plane)
    ground.is_shadow_catcher = True
    scene.collection.objects.link(ground)
    shown = [o for o in scene.objects if o.type == 'MESH' and o != ground]
    for o in shown:
        o.visible_camera = False
    scene.render.resolution_x = scene.render.resolution_y = size
    camera.data.ortho_scale = 2 * reach
    camera.location, camera.rotation_euler = (0, 0, 90), (0, 0, 0)
    # Bounced light only softens a shadow, so skip it here.
    scene.cycles.samples, scene.cycles.max_bounces = 14, 0
    scene.render.filepath = f'{OUT}/{name}-shade.png'
    bpy.ops.render.render(write_still=True)
    scene.cycles.max_bounces = 6
    camera.rotation_euler = (math.pi / 2 - PITCH, 0, 0)
    for o in shown:
        o.visible_camera = True
    bpy.data.objects.remove(ground, do_unlink=True)


def capture(name, base, samples):
    """Render everything visible, cropped, and note where the root sits."""
    lo, hi, top = np.array([1e9, 1e9]), np.array([-1e9, -1e9]), 0
    for o in scene.objects:
        if o.type != 'MESH' or o.hide_render:
            continue
        co = np.empty(len(o.data.vertices) * 3)
        o.data.vertices.foreach_get('co', co)
        w = np.array(o.matrix_world)
        co = co.reshape(-1, 3) @ w[:3, :3].T + w[:3, 3]
        co = co[co[:, 2] > -.03]
        top = max(top, float(co[:, 2].max()))
        s = np.stack([co[:, 0], co[:, 1] * SIN + co[:, 2] * COS], 1)
        lo, hi = np.minimum(lo, s.min(0)), np.maximum(hi, s.max(0))
    # Final renders are denser than the atlas and get reduced when packed.
    fold = 1 if FAST else 1.5
    density = base * fold
    pad = 3 / density
    lo, hi = lo - pad, hi + pad
    w, h = (math.ceil(v * density) for v in hi - lo)
    scene.render.resolution_x, scene.render.resolution_y = w, h
    camera.data.ortho_scale = max(w, h) / density
    mid = (lo + np.array([w, h]) / density / 2)
    right, up, back = Vector((1, 0, 0)), Vector((0, SIN, COS)), Vector((0, -COS, SIN))
    camera.location = right * mid[0] + up * mid[1] + back * 90
    # Nothing below the ground line may show through.
    hide = bpy.data.meshes.new('floor')
    hide.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)])
    floor = bpy.data.objects.new('floor', hide)
    floor.is_holdout = True
    earth = bpy.data.materials.new('earth')
    earth.use_nodes = True
    earth.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.12, .13, .05, 1)
    hide.materials.append(earth)
    scene.collection.objects.link(floor)
    scene.cycles.samples = 24 if FAST else samples
    scene.render.filepath = f'{OUT}/{name}.png'
    bpy.ops.render.render(write_still=True)
    info = {'name': name, 'fold': fold, 'top': top, 'x0': float(lo[0]), 'y0': float(lo[1]), 'w': w / density, 'h': h / density}
    json.dump(info, open(f'{OUT}/{name}.json', 'w'))
    print(f'{name}: {w}x{h}', flush=True)
    bpy.data.objects.remove(floor, do_unlink=True)
    shadow(name, math.ceil(max(abs(lo[0]), hi[0]) + top * 1.1 + .3))


TILE = 8


def wrap(p, extra=.7):
    """Repeat everything near an edge so the tile meets itself seamlessly."""
    keep = [np.arange(len(p))]
    out = [p]
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            if i or j:
                q = p + [i * TILE, j * TILE, 0]
                k = np.nonzero((np.abs(q[:, :2] - TILE / 2) < TILE / 2 + extra).all(1))[0]
                keep.append(k), out.append(q[k])
    return np.concatenate(out), np.concatenate(keep)


def swell(x, y, seed, octaves=(1, 2, 3, 5, 8)):
    """Smooth noise that repeats every tile."""
    rng, total = np.random.default_rng(seed), 0
    for f in octaves:
        for _ in range(4):
            i, j = rng.integers(-f, f + 1, 2)
            total = total + np.sin(TAU * (i * x + j * y) / TILE + rng.uniform(0, TAU)) / f ** .8
    return total / 3


def soil(dark, light, bump, seed, snow=0.0, grain=.16):
    """Earth relief as real geometry, so it lights and repeats exactly.

    `snow` is the share of the tile buried under soft drifts and `grain` the
    finest roughness. Seen from the height of the game camera strong grain
    turns into dark pits, so it stays faint.
    """
    n = 900 if not FAST else 420
    g = np.linspace(-.5, TILE + .5, n)
    x, y = np.meshgrid(g, g, indexing='ij')
    z = swell(x, y, seed) * bump + swell(x, y, seed + 1, (6, 9, 14, 21)) * bump * .55 + swell(x, y, seed + 2, (34, 55, 80)) * bump * grain
    tone = np.clip(.5 + swell(x, y, seed + 3) * .28 + swell(x, y, seed + 4, (13, 21, 34)) * (.1 + grain * .5) + z / bump * .12, 0, 1)
    tint = linear(dark) + (linear(light) - linear(dark)) * tone.reshape(-1, 1)
    if snow:
        lie = swell(x, y, seed + 6, (2, 3, 5, 8)) + .14 * swell(x, y, seed + 7, (8, 13, 21)) - .6 * z / bump * .2
        deep = np.clip((lie - np.quantile(lie, 1 - snow)) * 1.1 + .5, 0, 1)
        deep = deep * deep * (3 - 2 * deep)
        z = z * (1 - .75 * deep) + bump * 1.6 * deep
        white = linear(0xdfe8f1) * (.93 + .06 * swell(x, y, seed + 8).reshape(-1, 1))
        tint = tint + (white - tint) * deep.reshape(-1, 1)
    k = np.arange((n - 1) ** 2).reshape(n - 1, n - 1)
    k = (k + k // (n - 1)).ravel()
    m = leaf_material('soil', .95, 0)
    mesh('soil', np.stack([x, y, z - bump], -1).reshape(-1, 3), np.stack([k, k + n, k + n + 1, k + 1], 1), m, tint)


def turf(seed, count, size, colors, patch=0.0, dry=0.0, width=.0075):
    rng = np.random.default_rng(seed)
    p = np.concatenate([rng.uniform(0, TILE, (count, 2)), np.zeros((count, 1))], 1)
    lush = swell(p[:, 0], p[:, 1], seed + 5)
    keep = lush > np.quantile(lush, patch) if patch else np.ones(count, bool)
    p, lush = p[keep], lush[keep]
    n = len(p)
    up = unit(rng.normal(0, .55, (n, 3)) * [1, 1, .2] + [0, 0, 1])
    side = unit(np.cross(up, rng.normal(0, 1, (n, 3))))
    c = palette(rng, n, colors, .2) * (1 + .16 * lush[:, None])
    old = rng.random(n) < dry
    c[old] = palette(rng, int(old.sum()), (0xa79a58, 0x8c7f42, 0xb8a86a))
    h = size * rng.uniform(.5, 1.25, n) * (1 + .22 * lush)
    q, k = wrap(p)
    v, f, t = blades(q, up[k], side[k], h[k], width, .7, c[k], 2, .1, 'grass', 1.25)
    mesh('turf', v, f, leaf_material('grass', .6, .4), t)


def litter(seed, count, size, colors, flat=.25, shape=.3):
    """Small leaves lying about: clover in the grass, dead leaves in the wood."""
    rng = np.random.default_rng(seed)
    p = np.concatenate([rng.uniform(0, TILE, (count, 2)), rng.uniform(.0, .05, (count, 1))], 1)
    a = rng.uniform(0, TAU, count)
    d = unit(np.stack([np.cos(a), np.sin(a), rng.normal(.1, flat, count)], 1))
    side = unit(np.cross(d, unit(rng.normal(0, flat, (count, 3)) + [0, 0, 1])))
    c, s = palette(rng, count, colors, .25), size * rng.uniform(.6, 1.3, count)
    q, k = wrap(p)
    v, f, t = blades(q, d[k], side[k], s[k], size * shape, .2, c[k], 3, .2)
    mesh('litter', v, f, leaf_material('dead', .7, .15), t)


def gravel(seed, count, lo, hi, colors):
    rng = np.random.default_rng(seed)
    p = np.concatenate([rng.uniform(0, TILE, (count, 2)), np.zeros((count, 1))], 1)
    size = lo + (hi - lo) * rng.random(count) ** 3
    c = palette(rng, count, colors, .18)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
    ball = np.array([v.co for v in bm.verts])
    tri = np.array([[v.index for v in f.verts] for f in bm.faces])
    bm.free()
    q, k = wrap(p)
    m = len(ball)
    shape = ball[None] * (1 + rng.normal(0, .12, (count, m, 1))) * rng.uniform(.6, 1, (count, 1, 3)) * [1, 1, .7]
    v = q[:, None] + shape[k] * size[k][:, None, None]
    f = tri[None] + (np.arange(len(q)) * m)[:, None, None]
    mesh('gravel', v.reshape(-1, 3), f.reshape(-1, 3), leaf_material('stone', .85, 0), np.repeat(c[k], m, 0))


def ripples(dark, light, height, seed):
    """Wind-combed sand. Every wave repeats across the tile."""
    n = 900 if not FAST else 420
    g = np.linspace(-.5, TILE + .5, n)
    x, y = np.meshgrid(g, g, indexing='ij')
    phase = TAU * (2 * x + 11 * y) / TILE + 1.7 * swell(x, y, seed, (1, 2, 3))
    fade = np.clip(.5 + .62 * swell(x, y, seed + 1, (1, 2, 3)), .04, 1)
    z = height * fade * (np.sin(phase) + .28 * np.sin(2 * phase + .7)) 
    tone = np.clip(.52 + .24 * swell(x, y, seed + 3) + .07 * swell(x, y, seed + 4, (21, 34, 55)) + .1 * np.sin(phase), 0, 1)
    tint = linear(dark) + (linear(light) - linear(dark)) * tone.reshape(-1, 1)
    k = np.arange((n - 1) ** 2).reshape(n - 1, n - 1)
    k = (k + k // (n - 1)).ravel()
    mesh('sand', np.stack([x, y, z - height], -1).reshape(-1, 3), np.stack([k, k + n, k + n + 1, k + 1], 1), leaf_material('soil', .95, 0), tint)


def field():
    # Broad overlapping blades over earth of nearly the same tone. Thin blades
    # over a dark floor shrink to salt and pepper in the game.
    few = 26000 if FAST else 120000
    if DRY:
        ripples(0xc49a64, 0xdcb77f, .02, 3)
    elif SNOWY:
        soil(0xcdd9e6, 0xe9f0f7, .06, 3, grain=.04)
    elif BIOME == 'plains':
        soil(0x6f7a3a, 0x838c45, .03, 3, grain=.05)
        # Cropped short. Long blades stand up like stubble from high above.
        turf(1, few * 2, .075, (0x7f9440, 0x86984a, 0x7b9340), 0, .03, .013)
        turf(7, few // 4, .1, (0x8f9c4c, 0x86984a), .5, .06, .014)
    else:
        soil(0x4d5c2a, 0x5c6b31, .03, 3, grain=.05)
        turf(1, few * 2, .075, (0x5d7030, 0x647634, 0x596c2f), 0, .02, .013)
        turf(7, few // 4, .1, (0x6b7d35, 0x6f8238), .55, .03, .014)


def track():
    if DRY:
        soil(0xa07245, 0xcb9b65, .075, 11, grain=.1)
    elif SNOWY:
        soil(0x7f776d, 0xa0988e, .07, 11, .4, grain=.1)
    else:
        plains = BIOME == 'plains'
        soil(0x927146 if plains else 0x7d6240, 0xbf9e68 if plains else 0xaa8b5f, .075, 11, grain=.1)


def grove():
    if DRY:
        soil(0x9c7548, 0xc39763, .08, 21, grain=.1)
    elif SNOWY:
        soil(0x7b7265, 0x958b7c, .06, 21, .72)
    else:
        plains = BIOME == 'plains'
        soil(0x5c4527 if plains else 0x43331e, 0x74592f if plains else 0x584427, .05, 21)
        litter(3, 15000, .2, (0x8a6a34, 0x94723a, 0x7b5f2f, 0x7f7437) if plains else (0x654c2a, 0x6f552e, 0x594325, 0x5f5630), .16, .36)
        turf(22, 8000 if FAST else 26000, .19, (0x74873d, 0x6b8038) if plains else (0x4d6130, 0x55692f), .5, .1, .018)


# Even light keeps the hollows between blades and clods from going black.
EVEN = 2.6, 1.55


def capture_tile(name, build, pixels=1024):
    build()
    sun.data.energy, world.node_tree.nodes['Background'].inputs[1].default_value = EVEN
    # The floor squeezes this image back by the same tilt.
    w, h = pixels, round(pixels * SIN)
    scene.render.resolution_x, scene.render.resolution_y = w, h
    camera.data.ortho_scale = TILE
    camera.location = Vector((TILE / 2, TILE / 2, 0)) + Vector((0, -COS, SIN)) * 60
    scene.cycles.samples = 24 if FAST else 36
    scene.render.filepath = f'{OUT}/{name}.png'
    bpy.ops.render.render(write_still=True)
    print(f'{name}: {w}x{h}', flush=True)


TILES = {'tile-field': field, 'tile-track': track, 'tile-grove': grove}


def clear():
    for o in list(scene.objects):
        if o not in (sun, camera):
            bpy.data.objects.remove(o, do_unlink=True)
    for group in (bpy.data.meshes, bpy.data.materials, bpy.data.textures):
        for d in list(group):
            group.remove(d)


ITEMS = {
    'palm0': (lambda: palm(3, 2.5, 1.95, .5), 96), 'palm1': (lambda: palm(8, 3.0, 2.1, .85), 96), 'palm2': (lambda: palm(15, 1.7, 1.8, .25), 96),
    'areca0': (lambda: areca(4, 1.0), 96), 'areca1': (lambda: areca(9, 1.25), 96),
    'banana0': (lambda: banana(2, 1.0), 96), 'banana1': (lambda: banana(7, 1.2), 96),
    'tree0': (lambda: tree(1, 2.9, 1.75, JUNGLE, .1, 17), 96), 'tree1': (lambda: tree(5, 3.3, 1.95, JUNGLE + SUNLIT[:2], .125, 19), 96),
    'tree2': (lambda: tree(11, 2.5, 1.5, SUNLIT, .095, 15), 96), 'tree3': (lambda: tree(19, 2.7, 1.65, (0x3f6130, 0x4d7434, 0x5b823a), .15, 15), 96),
    'shrub0': (lambda: shrub(2, .78, .1, JUNGLE, 8), 96), 'shrub1': (lambda: shrub(6, .95, .17, JUNGLE + SUNLIT[:1], 8), 96), 'shrub2': (lambda: shrub(12, .6, .085, SUNLIT, 7), 96),
    'fern0': (lambda: fern(1, .8), 96), 'fern1': (lambda: fern(5, 1.05, (0x7a9b40, 0x93ad48, 0x64893a)), 96),
    'grass0': (lambda: grass(1, 150, .42, .24, (0x7b8f3c, 0x93a048, 0x64803a)), 96), 'grass1': (lambda: grass(2, 220, .62, .32, (0x8a9640, 0xa9a653, 0x6f8638)), 96),
    'grass2': (lambda: grass(3, 90, .3, .2, (0x6f8a39, 0x88a044)), 96), 'reed0': (lambda: grass(4, 150, 1.05, .34, (0x6f8a3c, 0x8a9c48, 0xa7a35a), 9), 96),
    'flower0': (lambda: flowers(3, 0xe9d9a0), 96), 'flower1': (lambda: flowers(4, 0xd9772f), 96),
    'boulder0': (lambda: boulder(2, .55), 96), 'boulder1': (lambda: boulder(7, .8, 4), 96), 'boulder2': (lambda: boulder(13, .38, 2), 96),
    'pebble0': (lambda: pebbles(1), 96), 'pebble1': (lambda: pebbles(6), 96), 'log0': (lambda: log(1), 96),
    'cliff0': (lambda: cliff(1, 4.4, 4.6, 30), 70), 'cliff1': (lambda: cliff(4, 4.4, 5.6, 26, slim=.36, crown=.3), 70), 'cliff2': (lambda: cliff(9, 4.4, 3.9, 34, slim=.3, crown=.55), 70),
    'cliff3': (lambda: cliff(23, 4.4, 5.0, 22, slim=.4, crown=.36), 70),
    'outcrop0': (lambda: outcrop(3, 2.0, 1.9, 13), 70), 'outcrop1': (lambda: outcrop(8, 2.0, 2.4, 11), 70), 'outcrop2': (lambda: outcrop(14, 2.0, 1.6, 15), 70),
}

OAK, GOLD = (0x5f7f35, 0x6f8f3c, 0x54742f), (0xb58a34, 0xc79d3f, 0x9a7a30)
SAGE, STRAW = (0x8a8f62, 0x9ca074, 0x777d50), (0xc4ab68, 0xb09654, 0xd6c083)
frosty = lambda: solid_material('birch', 0x8f8a82, 0xd9d6d0, 5, stretch=(1, 1, 4))
dead = lambda: solid_material('dead', 0x6a5238, 0xb5976c, 6, stretch=(2, 2, .8))
ITEMS.update({
    'desert': {
        'palm0': (lambda: palm(3, 2.6, 1.6, .4), 96), 'palm1': (lambda: palm(8, 3.2, 1.7, .7), 96), 'palm2': (lambda: palm(15, 1.8, 1.5, .2), 96),
        'areca0': (lambda: cactus(4, 1.9, 2), 96), 'areca1': (lambda: cactus(9, 2.4, 3), 96),
        'banana0': (lambda: agave(2, 1.0, (0x7f9a78, 0x91a784, 0x6d8a68)), 96), 'banana1': (lambda: pears(7, 1.15), 96),
        'tree0': (lambda: acacia(1, 2.5, 1.7, SAGE + (0x7e8c46,)), 96), 'tree1': (lambda: acacia(5, 2.9, 1.95, (0x7e8c46, 0x909a50, 0x6d7c3d)), 96),
        'tree2': (lambda: limbs(11, 1.35, 1.0, dead(), .35, 3, .1), 96), 'tree3': (lambda: acacia(19, 2.2, 1.5, SAGE), 96),
        'shrub0': (lambda: shrub(2, .62, .07, SAGE, 7, .34), 96), 'shrub1': (lambda: shrub(6, .78, .08, (0x8c9358, 0xa3a566, 0x757f48), 7, .34), 96),
        'shrub2': (lambda: limbs(12, .5, 1.4, dead(), .1, 2, .035), 96),
        'fern0': (lambda: agave(1, .6, (0x8aa07a, 0x9fb08a)), 96), 'fern1': (lambda: agave(5, .78, (0x9aa35f, 0xb0b374, 0x7f8f55), 44, .05), 96),
        'grass0': (lambda: grass(1, 110, .38, .22, STRAW), 96), 'grass1': (lambda: grass(2, 160, .56, .28, STRAW), 96), 'grass2': (lambda: grass(3, 60, .26, .18, STRAW), 96),
        'reed0': (lambda: grass(4, 130, .95, .32, (0x8f9a50, 0xb0a75e, 0x7d8a45), 7), 96),
        'flower0': (lambda: pears(3, .5), 96), 'flower1': (lambda: agave(4, .34, (0xb0a36a, 0x98905a)), 96),
    },
    'snow': {
        'palm0': (lambda: conifer(3, 3.9, 1.15), 96), 'palm1': (lambda: conifer(8, 4.4, 1.3, tiers=10), 96), 'palm2': (lambda: conifer(15, 2.9, 1.0, tiers=8), 96),
        'areca0': (lambda: limbs(4, 1.5, .85, frosty(), .35, 3, .075, True), 96), 'areca1': (lambda: limbs(9, 1.9, .8, frosty(), .4, 3, .085, True), 96),
        'banana0': (lambda: conifer(2, 1.5, .72, tiers=6), 96), 'banana1': (lambda: conifer(7, 1.9, .85, tiers=6), 96),
        'tree0': (lambda: conifer(1, 3.5, 1.3), 96), 'tree1': (lambda: conifer(5, 3.9, 1.5, tiers=10), 96),
        'tree2': (lambda: conifer(11, 3.0, 1.2, tiers=8), 96), 'tree3': (lambda: conifer(19, 3.3, 1.35, (0x3b5240, 0x446049, 0x31483a)), 96),
        'shrub0': (lambda: shrub(2, .7, .09, (0x3b4f36, 0x4a5d3e), 7), 96), 'shrub1': (lambda: shrub(6, .85, .1, (0x33492f, 0x455a3b), 7), 96),
        'shrub2': (lambda: limbs(12, .5, 1.3, dead(), .1, 2, .035, True), 96),
        'fern0': (lambda: limbs(1, .42, 1.5, dead(), .1, 2, .03, True), 96), 'fern1': (lambda: conifer(5, .85, .5, tiers=5), 96),
        'grass0': (lambda: grass(1, 60, .34, .22, (0xa8966a, 0xc0b088)), 96), 'grass1': (lambda: grass(2, 90, .5, .28, (0xa8966a, 0xc0b088)), 96),
        'grass2': (lambda: grass(3, 36, .24, .18, (0xb5a57c, 0xcabd9a)), 96), 'reed0': (lambda: grass(4, 110, .9, .32, (0xa39468, 0xc0b083), 8), 96),
        'flower0': (lambda: boulder(3, .24, 2), 96), 'flower1': (lambda: grass(4, 26, .2, .16, (0xa8966a, 0xc9bb95)), 96),
    },
    'plains': {
        'palm0': (lambda: tree(3, 3.9, .8, OAK, .1, 13), 96), 'palm1': (lambda: tree(8, 4.4, .9, OAK, .1, 14), 96), 'palm2': (lambda: tree(15, 3.2, .75, GOLD, .1, 12), 96),
        'areca0': (lambda: tree(4, 1.9, .8, SUNLIT, .085, 9), 96), 'areca1': (lambda: tree(9, 2.3, 1.0, GOLD, .085, 10), 96),
        'banana0': (lambda: shrub(2, 1.0, .1, OAK, 9), 96), 'banana1': (lambda: shrub(7, 1.15, .1, OAK + SUNLIT[:1], 9), 96),
        'tree0': (lambda: tree(1, 2.9, 1.8, OAK, .11, 17), 96), 'tree1': (lambda: tree(5, 3.3, 2.0, OAK + SUNLIT[:1], .12, 19), 96),
        'tree2': (lambda: tree(11, 2.6, 1.55, SUNLIT, .1, 15), 96), 'tree3': (lambda: tree(19, 2.8, 1.65, GOLD + OAK[:1], .11, 15), 96),
        'shrub0': (lambda: shrub(2, .78, .09, OAK, 8), 96), 'shrub1': (lambda: shrub(6, .9, .1, SUNLIT, 8), 96), 'shrub2': (lambda: shrub(12, .6, .08, GOLD, 7), 96),
        'fern0': (lambda: grass(11, 260, .62, .42, (0xb7a552, 0xcbb768, 0x9a9548), 0), 96), 'fern1': (lambda: grass(15, 340, .8, .5, (0xc0ab58, 0xd4c078, 0xa09a4c), 12), 96),
        'grass0': (lambda: grass(1, 150, .42, .24, (0x92a048, 0xb0a755, 0x7a9040)), 96), 'grass1': (lambda: grass(2, 220, .62, .32, (0xa9a653, 0xc4b566, 0x8a9a48)), 96),
        'grass2': (lambda: grass(3, 90, .3, .2, (0x8a9f44, 0xa3a94f)), 96), 'reed0': (lambda: grass(4, 150, 1.05, .34, (0x7f933f, 0xa09c4c, 0xb8ad62), 9), 96),
        'flower0': (lambda: flowers(3, 0xe8c33f), 96), 'flower1': (lambda: flowers(4, 0xc9484a), 96),
    },
}.get(BIOME, {}))
if BIOME != 'jungle':
    # Drier rock breaks into broader, lower tables.
    ITEMS.update({
        'cliff0': (lambda: cliff(1, 4.4, 4.2, 22, slim=.4, crown=.62) if DRY else cliff(31, 4.4, 5.6, 24, slim=.36, crown=.24), 70),
        'cliff1': (lambda: cliff(4, 4.4, 5.0, 18, slim=.44, crown=.7) if DRY else cliff(34, 4.4, 6.0, 22, slim=.38, crown=.2), 70),
        'cliff2': (lambda: cliff(9, 4.4, 3.5, 24, slim=.38, crown=.78) if DRY else cliff(39, 4.4, 4.2, 28, slim=.32, crown=.4), 70),
        'cliff3': (lambda: cliff(23, 4.4, 4.6, 16, slim=.46, crown=.6) if DRY else cliff(43, 4.4, 5.2, 20, slim=.4, crown=.3), 70),
    })

# Giants stand alone or rise out of a wood. They are drawn a little coarser.
BRONZE = (0xa8812f, 0x8f7a30, 0xba9440, 0x7a7433)
ITEMS.update({
    'jungle': {
        'elder0': (lambda: banyan(3, 5.0, 4.1, JUNGLE + SUNLIT[:1]), 64),
        'elder1': (lambda: emergent(6, 7.4, 3.1, JUNGLE + SUNLIT[:2]), 64),
        'elder2': (lambda: oldtree(9, 5.4, 3.3, (0x3f6130, 0x4d7434, 0x5b823a, 0x6f8f3a), .13, .42), 64),
    },
    'plains': {
        'elder0': (lambda: oldtree(4, 5.0, 3.9, OAK + SUNLIT[:1], .11, .46, 9), 64),
        'elder1': (lambda: clump((lambda: column(5, 7.2, 1.15, OAK), 0, 0), (lambda: column(8, 6.0, .95, OAK + SUNLIT[:1]), 1.35, .5)), 64),
        'elder2': (lambda: oldtree(12, 5.4, 3.3, BRONZE, .11, .4), 64),
    },
    'desert': {
        'elder0': (lambda: baobab(3, 6.4, 3.0, (0x7e8c46, 0x8a9552, 0x6d7c3d)), 64),
        'elder1': (lambda: acacia(27, 5.2, 3.6, (0x7e8c46, 0x909a50, 0x6d7c3d, 0x8a8f62), 24, .1, 2.4, .5, .5), 64),
        'elder2': (lambda: clump((lambda: palm(31, 5.6, 1.9, .7), 0, 0), (lambda: palm(36, 4.6, 1.7, .9), .55, .3), (lambda: palm(41, 3.4, 1.6, 1.0), -.4, .2), (lambda: foot(np.random.default_rng(5), .55), .05, .1)), 64),
    },
    'snow': {
        'elder0': (lambda: conifer(31, 7.8, 2.35, tiers=17, girth=.27), 64),
        'elder1': (lambda: conifer(35, 6.6, 2.0, (0x35503d, 0x426048, 0x2c4636), 15, .5, .24), 64),
        'elder2': (lambda: clump((lambda: limbs(17, 3.1, 1.05, frosty(), .32, 4, .3, True), 0, 0), (lambda: foot(np.random.default_rng(5), .62), 0, 0)), 64),
    },
}.get(BIOME, {}))

ITEMS.update({
    'cliff0': (lambda: cliff(51, 4.4, 4.8, 11, slim=.58, crown=.2), 70), 'cliff1': (lambda: cliff(54, 4.4, 5.8, 9, slim=.62, crown=.16), 70),
    'cliff2': (lambda: cliff(59, 4.4, 3.9, 13, slim=.54, crown=.34), 70), 'cliff3': (lambda: cliff(63, 4.4, 5.2, 10, slim=.6, crown=.22), 70),
    'outcrop0': (lambda: outcrop(53, 2.0, 1.9, 6), 70), 'outcrop1': (lambda: outcrop(58, 2.0, 2.3, 5), 70), 'outcrop2': (lambda: outcrop(64, 2.0, 1.5, 7), 70),
})


# ---------------------------------------------------------------- miền quê
def tre(seed, culms, height, spread, colors=(0x6f8a34, 0x86a040, 0x5c7a2e, 0x9aa84a)):
    """Bụi tre: thân mọc sát gốc, ngọn cong ra ngoài, lá nhỏ rủ từng chùm."""
    rng = np.random.default_rng(seed)
    parts = []
    for i in range(culms):
        a, d = i * 2.4 + rng.uniform(-.3, .3), .62 * spread * .55 * math.sqrt((i + .5) / culms)
        base = np.array([d * math.cos(a), d * math.sin(a), 0])
        out = np.array([math.cos(a + rng.uniform(-.5, .5)), math.sin(a + rng.uniform(-.5, .5)), 0]) * rng.uniform(.45, 1) * spread * (.35 + .65 * d / (.34 * spread))
        h = height * rng.uniform(.72, 1.08)
        t = np.linspace(0, 1, 16)[:, None]
        line = base + out * t ** 2.3 + np.array([0, 0, h]) * (t - .22 * t ** 3.2)
        r = (.05 - .036 * t[:, 0]) * (1 + .1 * (np.arange(16) % 2))
        tube(line, r, solid_material('culm', 0x7d8a3a, 0xb9b45c, 9, .5, stretch=(1, 1, 3)), 6, 'culm')
        for k in range(5, 16):
            n = 20 + k * 2
            p = line[k] + rng.normal(0, .17 + .012 * k, (n, 3)) * [1, 1, .6]
            dd = unit(rng.normal(0, .55, (n, 3)) + unit(out + 1e-6) * .7 + [0, 0, -.55])
            side = unit(np.cross(dd, rng.normal(0, 1, (n, 3))))
            parts.append(blades(p, dd, side, rng.uniform(.2, .36, n), .03, .5, palette(rng, n, colors) * rng.uniform(.75, 1.15, (n, 1)), 3, .1, 'strap'))
    v, f, c = join(parts)
    mesh('tre', v, f, leaf_material('bambooleaf', .5, .45), c)


def cau(seed, height):
    """Cây cau: một thân thẳng, mảnh, ngọn nhỏ."""
    rng = np.random.default_rng(seed)
    a = rng.uniform(0, TAU)
    t = np.linspace(0, 1, 26)
    line = np.stack([.16 * t ** 2 * math.cos(a), .16 * t ** 2 * math.sin(a), height * t], 1)
    tube(line, .062 - .012 * t + .03 * np.exp(-t * 16) + .006 * (np.arange(26) % 2), solid_material('cauwood', 0x6f6a58, 0xb0aa94, 4, .8, stretch=(1, 1, 7)), 9, 'trunk')
    top = line[-1]
    tube([top, top + [0, 0, .32]], [.07, .05], solid_material('sheath', 0x7d9a44, 0xa3b85a, 4), 9)
    fronds(rng, top + np.array([0, 0, .3]), 11, .98, (0x5f8236, 0x7a973f, 0x54762f), 70, -28, 30, .36, .034, .7)


def dua(seed, height, spread, lean):
    """Cây dừa: thân cong, tàu lá dài, chùm quả ở nách lá."""
    palm(seed, height, spread, lean)


def buichuoi(seed, plants, size):
    """Bụi chuối: cây mẹ giữa, cây con quanh gốc, lá khô rủ xuống."""
    rng = np.random.default_rng(seed)
    parts = [(lambda: banana(seed, size), 0, 0)]
    for i in range(plants - 1):
        a, d, s = i * 2.2 + rng.uniform(0, 1), rng.uniform(.5, .95) * size, size * rng.uniform(.5, .88)
        parts.append((lambda s=s, i=i: banana(seed * 7 + i, s), d * math.cos(a), d * math.sin(a)))
    clump(*parts)


def khoai(seed, size):
    """Bụi khoai môn: lá to hình tim, mọc gần ao."""
    rng = np.random.default_rng(seed)
    n = 26
    a, d = rng.uniform(0, TAU, n), rng.uniform(.1, .5, n) * size
    h = rng.uniform(.25, .7, n) * size
    p = np.stack([d * np.cos(a), d * np.sin(a), h], 1)
    dd = unit(np.stack([np.cos(a), np.sin(a), rng.uniform(-.7, -.1, n)], 1))
    side = unit(np.cross(dd, [0, 0, 1]))
    v, f, c = blades(p, dd, side, rng.uniform(.34, .55, n) * size, .24 * size, .35, palette(rng, n, (0x55803a, 0x6b9444, 0x4a7034)), 5, .12)
    mesh('khoai', v, f, leaf_material('broad', .4, .4), c)
    for q in p:
        tube([q * [.3, .3, 0], q * [.7, .7, .7], q], [.02, .016, .012], solid_material('rib', 0x6d7a35, 0x9da24c, 4), 5)


def phuong(seed):
    """Cây phượng: tán xòe ô, hoa đỏ."""
    oldtree(seed, 4.4, 3.5, (0x5d7f34, 0x6f8f3a, 0xc4472b, 0xd65a30), .1, .36, 9)


MANGO = (0x3a5a2c, 0x476a30, 0x557a36)
if BIOME == 'que':
    ITEMS.update({
        'palm0': (lambda: dua(3, 3.9, 1.75, .9), 96), 'palm1': (lambda: dua(8, 4.6, 1.85, 1.35), 96), 'palm2': (lambda: dua(15, 2.9, 1.65, .45), 96),
        'areca0': (lambda: cau(4, 3.6), 96), 'areca1': (lambda: clump((lambda: cau(9, 4.1), 0, 0), (lambda: cau(10, 3.3), .55, .25)), 96),
        'banana0': (lambda: buichuoi(2, 4, 1.0), 96), 'banana1': (lambda: buichuoi(7, 6, 1.15), 96),
        'tree0': (lambda: tre(1, 30, 3.9, 1.7), 96), 'tree1': (lambda: tree(5, 3.0, 2.0, MANGO + JUNGLE[:1], .14, 19), 96),
        'tree2': (lambda: tre(11, 18, 3.0, 1.25), 96), 'tree3': (lambda: tree(19, 2.6, 1.7, MANGO, .16, 15), 96),
        'shrub1': (lambda: khoai(6, 1.1), 96), 'fern1': (lambda: khoai(9, .8), 96),
        'flower1': (lambda: flowers(4, 0xc8452f), 96),
        'elder1': (lambda: phuong(6), 64), 'elder2': (lambda: clump((lambda: dua(31, 5.4, 2.0, 1.2), 0, 0), (lambda: dua(36, 4.5, 1.9, 1.0), .7, .3), (lambda: dua(41, 3.6, 1.8, .9), -.5, .35)), 64),
    })


# Lúa nhìn từ góc máy quay: hàng cấy thẳng, so le, lá mềm ngả theo gió.
def lua(seed, gap, height, colors, blades_, floor, seeds=0):
    rng = np.random.default_rng(seed)
    soil(*floor, .02, seed, grain=.03)
    n = round(TILE / gap)
    gx, gy = np.meshgrid((np.arange(n) + .5) * TILE / n, (np.arange(n) + .5) * TILE / n, indexing='ij')
    root = np.stack([gx.ravel(), gy.ravel()], 1) + rng.normal(0, gap * .07, (n * n, 2))
    lush = swell(root[:, 0], root[:, 1], seed + 5)
    k0 = np.repeat(np.arange(n * n), blades_)
    m = len(k0)
    a = rng.uniform(0, TAU, m)
    p = np.concatenate([root[k0] + np.stack([np.cos(a), np.sin(a)], 1) * gap * .12, np.zeros((m, 1))], 1)
    up = unit(np.stack([np.cos(a) * .42 + .16, np.sin(a) * .42 - .05, np.ones(m)], 1) + rng.normal(0, .12, (m, 3)))
    side = unit(np.cross(up, rng.normal(0, 1, (m, 3))))
    c = palette(rng, m, colors, .16) * (1 + .18 * lush[k0][:, None])
    h = height * rng.uniform(.7, 1.15, m) * (1 + .14 * lush[k0])
    q, k = wrap(p)
    v, f, t = blades(q, up[k], side[k], h[k], .016, .8, c[k], 4, .1, 'grass', 1.2)
    mesh('lua', v, f, leaf_material('grass', .55, .45), t)


TILES.update({
    'tile-luaxanh': lambda: lua(1, .2, .34, (0x6f9a2e, 0x7faa36, 0x8cb43e), 15, (0x3c4a22, 0x4a5a28)),
    'tile-luachin': lambda: lua(2, .2, .38, (0xc2a03a, 0xd0b04a, 0xa8963a), 16, (0x6a5a2a, 0x7c6a34)),
    'tile-luanon': lambda: lua(3, .34, .22, (0x8cb43e, 0x9cc24a, 0x7aa636), 9, (0x5c5138, 0x6e6044)),
})


if __name__ == '__main__':
    for name, (build, density) in ITEMS.items():
        if ONLY and not any(name.startswith(o) for o in ONLY):
            continue
        clear()
        build()
        capture(name, density, 44)
    for name, build in TILES.items():
        if ONLY and not any(name.startswith(o) for o in ONLY):
            continue
        clear()
        capture_tile(name, build, 512 if FAST else 1152)
