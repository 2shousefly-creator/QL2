"""Shared modelling, baking and export helpers for the Awaken unit models.

Everything is authored in game axes: x to the right, y up, z towards the
muzzle. Each model is a few rigid groups (body, part, leg, tier2..tier5) that
share one texture. RGB holds the painted albedo with occlusion and wear, and
alpha holds roughness, so a unit costs a single texture on the phone.
"""
import math, os, sys
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector

TAU = math.tau
both = (-1, 1)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
FAST = '--fast' in sys.argv
OUT = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--out=')), '/tmp/awaken-models')
os.makedirs(OUT, exist_ok=True)

groups = {}
state = {'group': 'body', 'matrix': Matrix.Identity(4)}
mats = {}


def P(x, y, z):
    return Vector((x, -z, y))


def group(name):
    state['group'] = name
    groups.setdefault(name, [])


class placed:
    """Move, turn and scale everything modelled inside the block."""
    def __init__(self, x=0, y=0, z=0, yaw=0, scale=1, pitch=0, roll=0):
        self.m = (Matrix.Translation(P(x, y, z)) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(pitch, 4, 'X')
                  @ Matrix.Rotation(roll, 4, 'Y') @ Matrix.Scale(scale, 4))

    def __enter__(self):
        self.saved = state['matrix']
        state['matrix'] = self.saved @ self.m

    def __exit__(self, *_):
        state['matrix'] = self.saved


# ---------------------------------------------------------------- materials
def linear(hexa):
    out = []
    for s in (16, 8, 0):
        c = ((hexa >> s) & 255) / 255
        out.append(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)
    return tuple(out)


def material(name, color, rough=.8, wear=0, bare=0x8d877a, dust=.4, dust_top=1.0, camo=None, camo_scale=1.6, camo2=None,
             grime=.35, ribs=None, planks=None, blocks=None, streaks=0, stripes=None, occlusion=1.3, reach=.5,
             noise_scale=5, edge=.02, glow=False, plates=None, depth=.4, under=None, flank=None):
    if name in mats:
        return mats[name]
    # A thin film of earth. More of it would wash the paint out.
    dust = 0 if state.get('clean') else dust * .55
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    nodes.clear()
    out = nodes.new('ShaderNodeOutputMaterial')
    emit = nodes.new('ShaderNodeEmission')
    links.new(emit.outputs[0], out.inputs[0])

    def rgb(c):
        n = nodes.new('ShaderNodeRGB')
        n.outputs[0].default_value = (*(linear(c) if isinstance(c, int) else c), 1)
        return n.outputs[0]

    def plug(value, socket):
        if isinstance(value, (int, float)):
            socket.default_value = value
        else:
            links.new(value, socket)

    def mix(f, a, b, blend='MIX'):
        n = nodes.new('ShaderNodeMix')
        n.data_type, n.blend_type = 'RGBA', blend
        plug(f, n.inputs[0])
        links.new(a, n.inputs[6])
        links.new(b, n.inputs[7])
        return n.outputs[2]

    def ramp(v, a, b, lo=0, hi=1):
        n = nodes.new('ShaderNodeMapRange')
        n.interpolation_type = 'SMOOTHSTEP'
        links.new(v, n.inputs[0])
        for i, x in ((1, a), (2, b), (3, lo), (4, hi)):
            n.inputs[i].default_value = x
        return n.outputs[0]

    def calc(op, a, b=0.0):
        n = nodes.new('ShaderNodeMath')
        n.operation = op
        plug(a, n.inputs[0])
        plug(b, n.inputs[1])
        return n.outputs[0]

    def scaled(color, by, plus=0):
        n = nodes.new('ShaderNodeVectorMath')
        n.operation = 'SCALE'
        links.new(color, n.inputs[0])
        plug(by, n.inputs['Scale'])
        if not plus:
            return n.outputs[0]
        m = nodes.new('ShaderNodeVectorMath')
        m.operation = 'ADD'
        links.new(n.outputs[0], m.inputs[0])
        m.inputs[1].default_value = (plus,) * 3
        return m.outputs[0]

    geo = nodes.new('ShaderNodeNewGeometry')
    axes = nodes.new('ShaderNodeSeparateXYZ')
    links.new(geo.outputs['Position'], axes.inputs[0])
    facing = nodes.new('ShaderNodeSeparateXYZ')
    links.new(geo.outputs['Normal'], facing.inputs[0])

    def noise(scale, detail=4, stretch=None):
        t = nodes.new('ShaderNodeTexNoise')
        t.inputs['Scale'].default_value = scale
        t.inputs['Detail'].default_value = detail
        source = geo.outputs['Position']
        if stretch:
            v = nodes.new('ShaderNodeVectorMath')
            v.operation = 'MULTIPLY'
            links.new(source, v.inputs[0])
            v.inputs[1].default_value = stretch
            source = v.outputs[0]
        links.new(source, t.inputs['Vector'])
        return t.outputs[0]

    base = linear(color) if isinstance(color, int) else color
    c = rgb(base)
    r = rough
    if not glow:
        dark = rgb(tuple(v * .5 for v in base))
        light = rgb(tuple(min(1, v * 1.35) for v in base))
        if camo is not None:
            c = mix(ramp(noise(camo_scale, 1.5), .5, .535), c, rgb(camo))
            if camo2 is not None:
                c = mix(ramp(noise(camo_scale * 1.24, 1.2, (1.1, .9, 1.3)), .555, .58), c, rgb(camo2))
        c = mix(calc('MULTIPLY', ramp(noise(noise_scale), .5, .8), grime), c, light)
        c = mix(calc('MULTIPLY', ramp(noise(noise_scale * .7), .45, .75), grime), c, dark)
        if ribs:
            axis, pitch, depth = ribs
            wave = calc('SINE', calc('MULTIPLY', axes.outputs['XYZ'.index(axis)], TAU / pitch))
            c = mix(ramp(wave, -.9, .6, depth, 0), c, dark)
            c = mix(ramp(wave, .55, 1, 0, depth * .55), c, light)
        if planks:
            axis, pitch = planks
            cell = calc('FRACT', calc('DIVIDE', axes.outputs['XYZ'.index(axis)], pitch))
            groove = calc('MULTIPLY', ramp(cell, 0, .09), ramp(cell, 1, .91))
            c = mix(ramp(groove, 0, 1, .8, 0), c, rgb(tuple(v * .22 for v in base)))
            row = calc('FLOOR', calc('DIVIDE', axes.outputs['XYZ'.index(axis)], pitch))
            tone = calc('FRACT', calc('MULTIPLY', calc('SINE', calc('MULTIPLY', row, 12.9898)), 43758.5453))
            c = mix(calc('MULTIPLY', tone, .45), c, dark)
        if blocks:
            for axis in 'XYZ':
                cell = calc('FRACT', calc('DIVIDE', axes.outputs['XYZ'.index(axis)], blocks))
                line = calc('MULTIPLY', ramp(cell, 0, .022), ramp(cell, 1, .978))
                flat = ramp(calc('ABSOLUTE', facing.outputs['XYZ'.index(axis)]), .5, .8)
                c = mix(calc('MULTIPLY', ramp(line, 0, 1, .62, 0), calc('SUBTRACT', 1.0, flat)), c, rgb(tuple(v * .3 for v in base)))
        if plates:
            # Fine joints between fitted plates, each a hair lighter or darker.
            size, gap = plates
            seed = 0.0
            joint = 0.0
            row = 0.0
            for k in (2, 1, 0):
                along = calc('ADD', calc('DIVIDE', axes.outputs[k], size * (1, 1.45, .8)[k]), (.5, .27, .39)[k])
                # Courses are staggered like brickwork.
                along = calc('ADD', along, calc('MULTIPLY', row, .37))
                row = calc('ADD', row, calc('FLOOR', along))
                cell = calc('ABSOLUTE', calc('SUBTRACT', calc('FRACT', along), .5))
                flat = ramp(calc('ABSOLUTE', facing.outputs[k]), .74, .8)
                near = ramp(cell, .5 - gap / size * .9, .5 - gap / size * .4)
                joint = calc('MAXIMUM', joint, calc('MULTIPLY', near, calc('SUBTRACT', 1.0, flat)))
                seed = calc('ADD', seed, calc('MULTIPLY', calc('MULTIPLY', calc('FLOOR', along), calc('SUBTRACT', 1.0, flat)), (12.99, 78.23, 37.72)[k]))
            tone = calc('FRACT', calc('MULTIPLY', calc('SINE', seed), 43758.5453))
            c = mix(calc('MULTIPLY', tone, .2), c, dark)
            c = mix(calc('MULTIPLY', joint, .5), c, rgb(tuple(v * .16 for v in base)))
        if stripes:
            other, pitch = stripes
            d = calc('ADD', axes.outputs[0], calc('ADD', axes.outputs[1], axes.outputs[2]))
            cell = calc('FRACT', calc('DIVIDE', d, pitch))
            c = mix(ramp(cell, .48, .52), c, rgb(other))
        if streaks:
            run = ramp(noise(3.2, 3, (3.4, 3.4, .22)), .5, .78)
            side = ramp(calc('ABSOLUTE', facing.outputs[2]), .7, .3)
            c = mix(calc('MULTIPLY', calc('MULTIPLY', run, side), streaks), c, rgb(tuple(v * .38 for v in base)))
        if wear:
            bevel = nodes.new('ShaderNodeBevel')
            bevel.samples = 6
            bevel.inputs[0].default_value = edge
            dot = nodes.new('ShaderNodeVectorMath')
            dot.operation = 'DOT_PRODUCT'
            links.new(bevel.outputs[0], dot.inputs[0])
            links.new(geo.outputs['Normal'], dot.inputs[1])
            line = ramp(calc('SUBTRACT', 1.0, dot.outputs['Value']), .015, .12)
            # Corners catch the light in the colour of the paint. Only some
            # spots are chipped down to what lies beneath.
            c = mix(calc('MULTIPLY', line, min(1, wear * 1.1)), c, scaled(c, 1.9, .012))
            rub = calc('MULTIPLY', calc('MULTIPLY', line, ramp(noise(8), .5, .62)), wear)
            c = mix(rub, c, rgb(bare))
            r = calc('SUBTRACT', rough, calc('MULTIPLY', rub, rough * .5))
        if dust:
            low = ramp(axes.outputs[2], dust_top, .02)
            film = calc('MULTIPLY', calc('MULTIPLY', low, ramp(noise(3.5), .2, .68)), dust)
            top = calc('MULTIPLY', calc('MULTIPLY', ramp(facing.outputs[2], .6, 1), ramp(noise(2.6), .46, .72)), dust * .45)
            film = calc('MAXIMUM', film, top)
            c = mix(film, c, rgb(0x86623f))
            r = calc('MAXIMUM', r, calc('MULTIPLY', film, .95))
        if flank:
            # Steep faces in a deeper tone than the decks.
            c = mix(ramp(facing.outputs[2], .62, .3), c, mix(1.0, c, rgb(flank), 'MULTIPLY'))
        if under and not state.get('clean'):
            # The lower hull wears a second colour up to a clean line.
            tint, line = under
            c = mix(ramp(axes.outputs[2], line + .012, line - .012), c, rgb(tint))
        # Painted light: open sky above, shade below and close to the ground.
        c = scaled(c, ramp(facing.outputs[2], -.75, .95, 1 - depth, 1 + depth * .3))
        if not state.get('clean'):
            c = scaled(c, ramp(axes.outputs[2], -.05, .75, 1 - depth * .7, 1))
        ao = nodes.new('ShaderNodeAmbientOcclusion')
        ao.samples = 6 if FAST else 16
        ao.inputs['Distance'].default_value = reach
        shade = calc('MAXIMUM', calc('POWER', ao.outputs['AO'], occlusion), .1)
        both = nodes.new('ShaderNodeCombineColor')
        for i in range(3):
            links.new(shade, both.inputs[i])
        c = mix(1.0, c, both.outputs[0], 'MULTIPLY')
    rough_emit = nodes.new('ShaderNodeEmission')
    if isinstance(r, (int, float)):
        rough_emit.inputs[0].default_value = (r, r, r, 1)
    else:
        links.new(r, rough_emit.inputs[0])
    links.new(c, emit.inputs[0])
    m['emit'], m['rough'] = emit.name, rough_emit.name
    mats[name] = m
    return m


# Kháng Chiến palette. Oxide red broken up by umber and black, drab green for
# what is bolted on, and scarlet, cream and gold where the eye should land.
OXIDE, UMBER, SOOT = 0x982e1e, 0x4b3a24, 0x2c2521
class KC:
    paint = staticmethod(lambda: material('paint', OXIDE, .58, wear=.7, dust=.4, camo=UMBER, camo2=SOOT))
    plain = staticmethod(lambda: material('plain', 0x555432, .62, wear=.7, dust=.35))
    red = staticmethod(lambda: material('red', 0xc92c1a, .48, wear=.5, dust=.15, grime=.25))
    steel = staticmethod(lambda: material('steel', 0x5f6365, .4, wear=.7, bare=0xc2beb2, dust=.25))
    dark = staticmethod(lambda: material('dark', 0x2b2d2f, .5, wear=.55, bare=0x8d8b84, dust=.3))
    rubber = staticmethod(lambda: material('rubber', 0x262422, .92, dust=.6, dust_top=.8))
    canvas = staticmethod(lambda: material('canvas', 0x7b6a45, .95, dust=.2, grime=.5))
    glass = staticmethod(lambda: material('glass', 0x1d3f4a, .1, dust=.06, grime=.5, noise_scale=1.4))
    lamp = staticmethod(lambda: material('lamp', 0xfff0c4, .3, glow=True))
    amber = staticmethod(lambda: material('amber', 0xffa52e, .4, glow=True))
    yellow = staticmethod(lambda: material('yellow', 0xdc9a1f, .55, wear=.6, dust=.25))
    wood = staticmethod(lambda: material('wood', 0x7a5532, .9, dust=.25, grime=.6))
    bag = staticmethod(lambda: material('bag', 0x9a845a, .97, dust=.25, grime=.55, occlusion=1.7, reach=.3))


# ---------------------------------------------------------------- geometry
def add(mesh, mat, bevel=0, segments=1):
    obj = bpy.data.objects.new('piece', mesh)
    scene.collection.objects.link(obj)
    mesh.materials.append(mat)
    obj.matrix_world = state['matrix']
    if bevel:
        mod = obj.modifiers.new('bevel', 'BEVEL')
        mod.width, mod.segments = bevel, segments
        mod.limit_method, mod.angle_limit = 'ANGLE', math.radians(35)
    groups.setdefault(state['group'], []).append(obj)
    return obj


def solid(points, mat, bevel=0, segments=1):
    mesh = bpy.data.meshes.new('solid')
    bm = bmesh.new()
    verts = [bm.verts.new(P(*p)) for p in points]
    bmesh.ops.convex_hull(bm, input=verts)
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context='VERTS')
    bmesh.ops.dissolve_limit(bm, angle_limit=.02, verts=bm.verts, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    return add(mesh, mat, bevel, segments)


def box(x, y, z, w, h, d, mat, bevel=0, yaw=0, pitch=0, roll=0, top=1, topz=None):
    """Centred block. `top` tapers the upper face, `topz` tapers its depth."""
    topz = top if topz is None else topz
    turn = Matrix.Rotation(yaw, 3, 'Y') @ Matrix.Rotation(pitch, 3, 'X') @ Matrix.Rotation(roll, 3, 'Z')
    points = []
    for a in (-1, 1):
        for b in (-1, 1):
            for c in (-1, 1):
                v = turn @ Vector((a * w / 2 * (top if b > 0 else 1), b * h / 2, c * d / 2 * (topz if b > 0 else 1)))
                points.append((x + v.x, y + v.y, z + v.z))
    return solid(points, mat, bevel)


def ring(center, axis, radius, n, phase=0):
    axis = axis.normalized()
    u = axis.orthogonal().normalized()
    w = axis.cross(u)
    return [tuple(center + (u * math.cos(TAU * i / n + phase) + w * math.sin(TAU * i / n + phase)) * radius) for i in range(n)]


def cyl(a, b, radius, mat, end=None, n=12, bevel=0):
    a, b = Vector(a), Vector(b)
    end = radius if end is None else end
    return solid(ring(a, b - a, radius, n) + ring(b, b - a, max(end, 1e-4), n), mat, bevel)


def surface(rows, mat, closed=True, caps=True, bevel=0):
    """Skin a list of rings with equal point counts."""
    mesh = bpy.data.meshes.new('surface')
    bm = bmesh.new()
    grid = [[bm.verts.new(P(*p)) for p in row] for row in rows]
    n = len(rows[0])
    for i in range(len(grid) - 1):
        for j in range(n if closed else n - 1):
            k = (j + 1) % n
            bm.faces.new((grid[i][j], grid[i][k], grid[i + 1][k], grid[i + 1][j]))
    if caps and closed:
        bm.faces.new(grid[0])
        bm.faces.new(grid[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    return add(mesh, mat, bevel)


def cloth_sheet(rows, mat, offset):
    """Thin closed shell from an open grid, thickened by a fixed offset."""
    o = Vector(offset)
    return surface([[*row, *(tuple(Vector(p) + o) for p in reversed(row))] for row in rows], mat)


def crest(put, r, mat, core=None, lift=.014, fine=True):
    """The badge of the rebels: the flame of an oil lamp in the shape of a drop
    of water, standing on two waves of the river. `put` maps right, up and out
    to a place in the model."""
    def plate(points, low, high, m):
        solid([put(u * r, v * r, k) for u, v in points for k in (low, high)], m)
    def drop(cx, cy, k, n):
        # A round belly drawn up into a tip that leans with the wind.
        return [(cx + .1 * k, cy + 1.02 * k)] + [(cx + .43 * k * math.cos(a), cy + .43 * k * math.sin(a)) for a in np.linspace(-math.pi - .42, .42, n)]
    plate(drop(0, .1, .96, 11 if fine else 8), .001, lift, mat)
    if core:
        plate(drop(.01, .02, .46, 9 if fine else 6), lift * .9, lift * 1.25, core)
    n = 8 if fine else 4
    for half, y, t in ((.98, -.5, .1), (.62, -.82, .1)):
        line = [(-half + 2 * half * i / n, y + .085 * math.sin(TAU * (i / n * (1.5 if half > .7 else 1)) + math.pi / 2)) for i in range(n + 1)]
        for (a, b), (c, d) in zip(line, line[1:]):
            plate([(a, b - t), (a, b + t), (c, d - t), (c, d + t)], .001, lift, mat)


def ensign(at, field, edge, offset, badge, hang=False, tail=.26, size=.34, cols=8):
    """The rebels' flag: a swallowtail with a pale river bank along both edges
    and their badge on it. `at` maps the way along the flag and the way across
    it to a place in the model."""
    o = Vector(offset)
    cut = lambda v: 1 - tail * (1 - abs(2 * v - 1))
    for m, rows in ((edge, (0, .14)), (field, (.14, .32, .5, .68, .86)), (edge, (.86, 1))):
        cloth_sheet([[tuple(at(t * cut(v), v)) for t in np.linspace(0, 1, cols)] for v in rows], m, offset)
    long, wide = (Vector(at(.7, .5)) - Vector(at(0, .5))).length / .7, (Vector(at(.3, 1)) - Vector(at(.3, 0))).length
    r, middle, normal = size * min(wide, long * .8), (1 - tail) * .5 + .02, o.normalized()
    for out in both:
        def put(u, v, k):
            t, q = (middle - v / long, .5 + u / wide) if hang else (middle + u / long, .5 - v / wide)
            return tuple(Vector(at(t, q)) + normal * (o.length + k if out > 0 else -k))
        crest(put, r, badge, field, max(.006, r * .1), r > .1)


def loft(sections, mat, n=16, power=2.4):
    """Fuselage from (z, x, y, half width, half height[, power]) stations."""
    rows = []
    for s in sections:
        z, x, y, w, h = s[:5]
        e = 2 / (s[5] if len(s) > 5 else power)
        row = []
        for i in range(n):
            t = TAU * i / n
            c, q = math.cos(t), math.sin(t)
            row.append((x + w * math.copysign(abs(c) ** e, c), y + h * math.copysign(abs(q) ** e, q), z))
        rows.append(row)
    return surface(rows, mat)


def ball(x, y, z, w, h, d, mat, n=12, rows=7, cut=0):
    """Ellipsoid, optionally only the part above `cut` (-1..1)."""
    profile = []
    start = math.asin(max(-1, min(1, cut))) if cut else -math.pi / 2
    for i in range(rows):
        t = start + (math.pi / 2 - start) * i / (rows - 1)
        r = max(math.cos(t), 1e-3)
        profile.append([(x + w * r * math.cos(TAU * j / n), y + h * math.sin(t), z + d * r * math.sin(TAU * j / n)) for j in range(n)])
    return surface(profile, mat)


def wire(points, radius, mat, n=5):
    points = [Vector(p) for p in points]
    rows = []
    for i, p in enumerate(points):
        axis = points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]
        axis.normalize()
        side = axis.cross(Vector((0, 1, 0)))
        side = side.normalized() if side.length > 1e-3 else Vector((1, 0, 0))
        up = side.cross(axis)
        rows.append([tuple(p + (side * math.cos(TAU * j / n) + up * math.sin(TAU * j / n)) * radius) for j in range(n)])
    return surface(rows, mat)


def panel(points, mat, thick=.02):
    """Thin sheet between four corners given in order."""
    a, b, c, d = (Vector(p) for p in points)
    normal = (b - a).cross(d - a).normalized() * thick / 2
    return solid([tuple(p + s * normal) for p in (a, b, c, d) for s in (-1, 1)], mat)


def sandbag(x, y, z, yaw=0, size=1.0, mat=None):
    e, n = .42, .5
    rows = []
    for t, k in ((-1, .28), (-.8, .8), (-.3, 1), (.3, 1), (.8, .8), (1, .28)):
        rows.append([(t * .21 * size, .075 * size * k * math.copysign(abs(math.sin(q)) ** .7, math.sin(q)),
                      .115 * size * k * math.copysign(abs(math.cos(q)) ** .7, math.cos(q))) for q in (TAU * i / 7 for i in range(7))])
    with placed(x, y, z, yaw):
        return surface(rows, mat or KC.bag())


def sandbags(path, courses, size=1.0, seed=3):
    """Stack staggered courses of bags along a polyline of (x, z) points."""
    rng = np.random.default_rng(seed)
    step = .39 * size
    for k in range(courses):
        left = step * (.5 if k % 2 == 0 else 0)
        for (x0, z0), (x1, z1) in zip(path, path[1:]):
            length = math.hypot(x1 - x0, z1 - z0)
            yaw = -math.atan2(z1 - z0, x1 - x0)
            d = left
            while d < length:
                t = d / length
                sandbag(x0 + (x1 - x0) * t, .075 * size + k * .128 * size, z0 + (z1 - z0) * t,
                        yaw + rng.uniform(-.09, .09), size * rng.uniform(.95, 1.05))
                d += step


def organic(blobs, mat, voxel=.022, faces=900, smooth=6):
    """Fuse capsules (a, b, ra, rb) into one soft cloth surface."""
    pieces = []
    for a, b, ra, rb in blobs:
        a, b = P(*a), P(*b)
        for i in range(9):
            t = i / 8
            r = ra + (rb - ra) * t
            bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=r, location=a.lerp(b, t))
            pieces.append(bpy.context.object)
    bpy.ops.object.select_all(action='DESELECT')
    for p in pieces:
        p.select_set(True)
    bpy.context.view_layer.objects.active = pieces[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    mod = obj.modifiers.new('fuse', 'REMESH')
    mod.mode, mod.voxel_size = 'VOXEL', voxel
    mod = obj.modifiers.new('relax', 'SMOOTH')
    mod.iterations, mod.factor = smooth, .5
    bpy.ops.object.convert(target='MESH')
    obj = bpy.context.object
    count = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    mod = obj.modifiers.new('reduce', 'DECIMATE')
    mod.ratio = min(1, faces / count)
    bpy.ops.object.convert(target='MESH')
    obj = bpy.context.object
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    obj.matrix_world = state['matrix']
    groups.setdefault(state['group'], []).append(obj)
    return obj


def stretch(name, x, y, z):
    """Scale one group about its origin. Small figures need heroic bulk."""
    m = Matrix.Diagonal((x, z, y, 1))
    for obj in groups[name]:
        obj.matrix_world = m @ obj.matrix_world


# ---------------------------------------------------------------- output
def pad(image, reach=10):
    """Grow painted texels outwards so filtering never picks up a seam."""
    color, full = image[..., :3].copy(), image[..., 3] > 0
    mean = color[full].mean(axis=0)
    for _ in range(reach):
        total, count = np.zeros_like(color), np.zeros(full.shape, np.float32)
        for axis, step in ((0, 1), (0, -1), (1, 1), (1, -1)):
            near = np.roll(full, step, axis)
            total += np.roll(color, step, axis) * near[..., None]
            count += near
        grow = ~full & (count > 0)
        color[grow] = total[grow] / count[grow][:, None]
        full |= grow
    color[~full] = mean
    return color


def bake(name, size=1024, sharp=42):
    if FAST:
        size //= 2
    joined = {}
    for key, pieces in groups.items():
        if not pieces:
            continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in pieces:
            o.select_set(True)
        bpy.context.view_layer.objects.active = pieces[0]
        bpy.ops.object.convert(target='MESH')
        bpy.ops.object.join()
        obj = bpy.context.object
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        obj.name = obj.data.name = key
        # The underside rests on the ground and would only waste texture.
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        if key != 'leg':
            hidden = [f for f in bm.faces if f.normal.z < -.9 and max(v.co.z for v in f.verts) < .06]
            bmesh.ops.delete(bm, geom=hidden, context='FACES')
        bm.to_mesh(obj.data)
        bm.free()
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(sharp))
        joined[key] = obj
    total = 0
    for key, obj in joined.items():
        n = sum(len(p.vertices) - 2 for p in obj.data.polygons)
        total += n
        print(f'{name}.{key}: {n} tris')
    print(f'{name}: {total} tris')
    objs = list(joined.values())
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0, area_weight=.2)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0032, shape_method='CONCAVE')
    bpy.ops.object.mode_set(mode='OBJECT')
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 3 if FAST else 8
    # Blender pads one object at a time and would paint over its neighbours,
    # so padding is added below once every group is in the image.
    scene.render.bake.margin = 0
    scene.render.bake.use_clear = False
    layers = []
    for layer in ('emit', 'rough'):
        img = bpy.data.images.new(layer, size, size, alpha=True, float_buffer=layer == 'rough')
        img.generated_color = (0, 0, 0, 0)
        if layer == 'rough':
            img.colorspace_settings.name = 'Non-Color'
        for m in mats.values():
            nodes, links = m.node_tree.nodes, m.node_tree.links
            out = next(n for n in nodes if n.type == 'OUTPUT_MATERIAL')
            links.new(nodes[m[layer]].outputs[0], out.inputs[0])
            tex = nodes.new('ShaderNodeTexImage')
            tex.image = img
            nodes.active = tex
        # Upgrades are baked after the buildings they attach to, otherwise the
        # first tier would carry the shade of towers it does not have yet.
        stages = [[k for k in joined if not k.startswith('tier')], *([k] for k in sorted(joined) if k.startswith('tier'))]
        for i, stage in enumerate(stages):
            seen = {k for s in stages[:i + 1] for k in s}
            for key, obj in joined.items():
                obj.hide_render = key not in seen
                obj.select_set(key in stage)
            bpy.context.view_layer.objects.active = joined[stage[0]]
            bpy.ops.object.bake(type='EMIT', use_clear=False)
        for obj in joined.values():
            obj.hide_render = False
        layers.append(np.array(img.pixels[:], dtype=np.float32).reshape(size, size, 4))
    print(f'{name}: atlas {(layers[0][..., 3] > 0).mean():.0%} used')
    albedo, rough = (pad(layer) for layer in layers)
    # The colour bake holds display values. Save it untouched next to the
    # roughness, because an alpha channel must not premultiply the paint.
    final = bpy.data.materials.new(name)
    final.use_nodes = True
    pixels = np.concatenate([albedo[..., :3], np.ones((size, size, 1), np.float32)], axis=2)
    paint = bpy.data.images.new(name, size, size)
    paint.pixels.foreach_set(pixels.ravel())
    paint.update()
    from PIL import Image
    rgba = np.concatenate([np.clip(albedo[..., :3], 0, 1), np.clip(rough[..., :1], .06, 1)], axis=2)[::-1]
    Image.fromarray((rgba * 255 + .5).astype(np.uint8), 'RGBA').save(f'{OUT}/{name}.png')
    nodes, links = final.node_tree.nodes, final.node_tree.links
    bsdf = nodes['Principled BSDF']
    tex = nodes.new('ShaderNodeTexImage')
    tex.image = paint
    links.new(tex.outputs[0], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = .65
    bsdf.inputs['Metallic'].default_value = .05
    for o in objs:
        o.data.materials.clear()
        o.data.materials.append(final)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb', export_format='GLB', use_selection=True,
                              export_image_format='NONE', export_materials='EXPORT')
    return joined


def portrait(name, joined, place=(), yaw=.6, pitch=.42, hide=(), fill=1.06, size=320):
    """Studio render for the roster cards. `place` is (group, x, y, z)."""
    placed_groups = {g for g, *_ in place}
    for key, obj in joined.items():
        obj.hide_render = key in hide or key in placed_groups or key.startswith('tier')
    for g, x, y, z in place:
        copy = joined[g].copy()
        copy.location = P(x, y, z)
        copy.hide_render = False
        scene.collection.objects.link(copy)
        joined[f'{g}-{x}'] = copy
    corners = []
    bpy.context.view_layer.update()
    for obj in joined.values():
        if not obj.hide_render:
            corners += [obj.matrix_world @ v.co for v in obj.data.vertices]
    aim = Matrix.Rotation(yaw, 3, 'Z') @ Matrix.Rotation(math.pi / 2 - pitch, 3, 'X')
    right, up, back = aim.col[0], aim.col[1], aim.col[2]
    xs, ys = [c.dot(right) for c in corners], [c.dot(up) for c in corners]
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = max(max(xs) - min(xs), max(ys) - min(ys)) * fill
    cam.matrix_world = Matrix.Translation(right * (max(xs) + min(xs)) / 2 + up * (max(ys) + min(ys)) / 2 + back * 60) @ aim.to_4x4()
    scene.collection.objects.link(cam)
    scene.camera = cam
    for energy, color, vec, angle in ((4.2, (1, .86, .68), (-.75, -.7, 1.05), .02), (1.5, (.5, .68, 1), (.9, .8, .7), .3)):
        light = bpy.data.objects.new('light', bpy.data.lights.new('light', 'SUN'))
        light.data.energy, light.data.color, light.data.angle = energy, color, angle
        light.rotation_euler = (aim @ Vector((vec[0], -vec[1], vec[2]))).to_track_quat('Z', 'Y').to_euler() if False else Vector(vec).to_track_quat('Z', 'Y').to_euler()
        scene.collection.objects.link(light)
    world = bpy.data.worlds.new('w')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (.62, .6, .62, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = .55
    scene.world = world
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.cycles.samples = 12 if FAST else 48
    scene.cycles.use_denoising = False
    scene.view_settings.view_transform = 'Standard'
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.filepath = f'{OUT}/{name}-portrait.png'
    bpy.ops.render.render(write_still=True)
