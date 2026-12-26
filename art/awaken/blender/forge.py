"""Rigged models: every moving part is a bone and shares one mesh.

Parts are modelled where they sit at rest. `bone()` names the part that the
following pieces belong to, with the pivot it turns about. Anything built in a
`copied` block is baked once and stamped out again for its twins, so wheels,
track links and the two sides of a hull can be drawn with fine texture.
"""
import json
from kit import *
import kit

PREVIEW = '--preview' in sys.argv
rig = [{'name': 'root', 'parent': -1, 'at': [0, 0, 0]}]
stamps = []
order = []
both = (-1, 1)
SLOTS, LINK = 64, .6


def bone(name, at=(0, 0, 0), parent='root', r=None, k=None):
    if not any(b['name'] == name for b in rig):
        b = {'name': name, 'parent': next(i for i, q in enumerate(rig) if q['name'] == parent), 'at': [round(v, 4) for v in at]}
        if r is not None:
            b['r'] = round(r, 4)
        if k is not None:
            b['k'] = k
        rig.append(b)
    group(name)


def index(name):
    return next(i for i, q in enumerate(rig) if q['name'] == name)


def pieces():
    return [o for k in groups for o in groups[k]]


MIRROR = Matrix.Scale(-1, 4, Vector((1, 0, 0)))


def shift(x=0, y=0, z=0):
    return Matrix.Translation(P(x, y, z))


class copied:
    """Stamp everything built in the block again under each (matrix, names, delta)."""
    def __init__(self, *moves):
        self.moves = [(m, {}, None) if isinstance(m, Matrix) else (*m, None)[:3] for m in moves]

    def __enter__(self):
        self.old, self.done = {o.name for o in pieces()}, len(stamps)
        return self

    def __exit__(self, *_):
        fresh = [(o.name, Matrix.Identity(4), bone_of(o), tuple(o.get('delta', (0, 0)))) for o in pieces() if o.name not in self.old]
        fresh += stamps[self.done:]
        for matrix, names, delta in self.moves:
            for name, m, b, d in fresh:
                stamps.append((name, matrix @ m, names.get(b, b), delta or d))


def bone_of(obj):
    return next(k for k in groups if obj in groups[k])


def mirrored(**names):
    """Twin on the other side. Names ending in L move to the bone ending in R."""
    table = {b['name']: b['name'][:-1] + 'R' for b in rig if b['name'].endswith('L')}
    return copied((MIRROR, {**{a + 'L': a + 'R' for a in ('belt', 'th', 'sh', 'ft', 'up', 'fo', 'ha', 'side', 'bay', 'arm', 'spin', 'lid')}, **table, **names}))


def twin(name, at, parent='root', r=None, k=None):
    """Declare the bone of a twin without switching to it."""
    now = state['group']
    bone(name, at, parent, r, k)
    state['group'] = now


# ---------------------------------------------------------------- running gear
def belt(side, x, path, width, links, shoe):
    """Endless track along a closed (z, y) path. `shoe(pitch, width)` models one link."""
    name = 'beltL' if side > 0 else 'beltR'
    n = len(path)
    pts = [Vector((q[0], q[1])) for q in path]
    lens = [(pts[(i + 1) % n] - pts[i]).length for i in range(n)]
    total, step = sum(lens), sum(lens) / links

    def at(d):
        d %= total
        i = 0
        while d > lens[i]:
            d -= lens[i]
            i = (i + 1) % n
        t = (pts[(i + 1) % n] - pts[i]).normalized()
        return pts[i] + t * d, t
    # Turn each link along the chord to its neighbours so corners stay round.
    spots = [at(i * step) for i in range(links)]
    turns = []
    for i in range(links):
        a, b = at((i - .5) * step)[0], at((i + .5) * step)[0]
        turns.append(math.atan2(b.y - a.y, b.x - a.x))
    for title in ('beltL', 'beltR'):
        twin(title, (0, 0, 0), 'root', step)
    group(name)

    def matrix(i):
        c = spots[i][0]
        return Matrix.Translation(P(x, c.y, c.x)) @ Matrix.Rotation(turns[i], 4, 'X').inverted()

    def delta(i):
        a, b = spots[i][0], spots[(i + 1) % links][0]
        return (b.y - a.y, b.x - a.x)
    moves = []
    base = matrix(0)
    for i in range(1, links):
        moves.append((matrix(i) @ base.inverted(), {}, delta(i)))
    with copied(*moves):
        saved = state['matrix']
        state['matrix'] = base
        before = {o.name for o in pieces()}
        shoe(step, width)
        for o in pieces():
            if o.name not in before:
                o['delta'] = delta(0)
        state['matrix'] = saved


# ---------------------------------------------------------------- output
def merge():
    """One object of every piece, each vertex knowing its bone and its piece."""
    everything = pieces()
    for i, o in enumerate(everything):
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        if o.modifiers:
            bpy.ops.object.convert(target='MESH')
        n = len(o.data.vertices)
        d = o.get('delta', (0, 0))
        for name, value in (('bone', index(bone_of(o))), ('piece', i), ('dy', d[0]), ('dz', d[1])):
            o.data.attributes.new(name, 'FLOAT', 'POINT').data.foreach_set('value', np.full(n, value, np.float32))
    ids = {o.name: i for i, o in enumerate(everything)}
    bpy.ops.object.select_all(action='DESELECT')
    for o in everything:
        o.select_set(True)
    bpy.context.view_layer.objects.active = everything[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return obj, ids


def stamp(obj, ids):
    """Add the twins, which reuse the texture of the piece they copy."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    key = {n: bm.verts.layers.float[n] for n in ('bone', 'piece', 'dy', 'dz')}
    faces = {}
    for f in bm.faces:
        faces.setdefault(int(f.verts[0][key['piece']] + .5), []).append(f)
    for name, matrix, target, (dy, dz) in stamps:
        source = faces.get(ids[name], [])
        geom = list({v for f in source for v in f.verts}) + list({e for f in source for e in f.edges}) + source
        out = bmesh.ops.duplicate(bm, geom=geom)['geom']
        verts = [g for g in out if isinstance(g, bmesh.types.BMVert)]
        bmesh.ops.transform(bm, matrix=matrix, verts=verts)
        b = index(target)
        for v in verts:
            v[key['bone']], v[key['dy']], v[key['dz']] = b, dy, dz
        if matrix.determinant() < 0:
            bmesh.ops.reverse_faces(bm, faces=[g for g in out if isinstance(g, bmesh.types.BMFace)])
    bm.to_mesh(obj.data)
    bm.free()


def grow(obj, k):
    """Enlarge the finished model with its pivots, wheels and strokes."""
    if k == 1:
        return
    obj.data.transform(Matrix.Scale(k, 4))
    for b in rig:
        b['at'] = [round(v * k, 4) for v in b['at']]
        if 'r' in b:
            b['r'] = round(b['r'] * k, 4)
        if 'k' in b and b['name'][:4] in ('barr', 'jack'):
            b['k'] = round(b['k'] * k, 4)


def finish(name, size=1024, sharp=40, scale=1):
    if PREVIEW:
        return preview(name, scale)
    if FAST:
        size //= 2
    obj, ids = merge()
    obj.name = obj.data.name = name
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(sharp))
    if obj.modifiers:
        bpy.ops.object.convert(target='MESH')
        obj = bpy.context.object
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0, area_weight=.2)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0032, shape_method='CONCAVE')
    bpy.ops.object.mode_set(mode='OBJECT')
    # Twins stand in the scene while it is baked, so they cast their shade.
    shade = obj.copy()
    shade.data = obj.data.copy()
    scene.collection.objects.link(shade)
    stamp(shade, ids)
    bm = bmesh.new()
    bm.from_mesh(shade.data)
    n = len(obj.data.polygons)
    bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=bm.faces[:n], context='FACES')
    bm.to_mesh(shade.data)
    bm.free()
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 3 if FAST else 8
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
        bpy.ops.object.bake(type='EMIT', use_clear=False)
        layers.append(np.array(img.pixels[:], dtype=np.float32).reshape(size, size, 4))
    used = (layers[0][..., 3] > 0).mean()
    albedo, rough = (pad(layer) for layer in layers)
    from PIL import Image
    rgba = np.concatenate([np.clip(albedo[..., :3], 0, 1), np.clip(rough[..., :1], .06, 1)], axis=2)[::-1]
    Image.fromarray((rgba * 255 + .5).astype(np.uint8), 'RGBA').save(f'{OUT}/{name}.png')
    bpy.data.objects.remove(shade)
    stamp(obj, ids)
    mesh = obj.data
    points = {n: np.empty(len(mesh.vertices), np.float32) for n in ('bone', 'dy', 'dz')}
    for n, a in points.items():
        mesh.attributes[n].data.foreach_get('value', a)
    corner = np.empty(len(mesh.loops), np.int32)
    mesh.loops.foreach_get('vertex_index', corner)
    while len(mesh.uv_layers) > 1:
        mesh.uv_layers.remove(mesh.uv_layers[-1])
    for title, u, v in (('bone', (points['bone'] + .5) / SLOTS, None), ('belt', .5 + points['dy'] * scale / LINK, .5 + points['dz'] * scale / LINK)):
        uv = np.zeros((len(corner), 2), np.float32)
        uv[:, 0] = u[corner]
        if v is not None:
            uv[:, 1] = v[corner]
        mesh.uv_layers.new(name=title).data.foreach_set('uv', uv.ravel())
    for n in ('bone', 'piece', 'dy', 'dz'):
        mesh.attributes.remove(mesh.attributes[n])
    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    grow(obj, scale)
    print(f'{name}: {tris} tris, {len(rig)} bones, atlas {used:.0%}')
    final = bpy.data.materials.new(name)
    final.use_nodes = True
    mesh.materials.clear()
    mesh.materials.append(final)
    obj['rig'] = json.dumps(rig, separators=(',', ':'))
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb', export_format='GLB', use_selection=True, export_extras=True,
                              export_image_format='NONE', export_materials='EXPORT')


def preview(name, scale=1):
    """Quick studio pictures from three sides, without baking."""
    for m in mats.values():
        nodes, links = m.node_tree.nodes, m.node_tree.links
        out = next(n for n in nodes if n.type == 'OUTPUT_MATERIAL')
        emit, rough = nodes[m['emit']], nodes[m['rough']]
        bsdf = nodes.new('ShaderNodeBsdfPrincipled')
        if m.get('lit'):
            continue
        links.new(emit.inputs[0].links[0].from_socket, bsdf.inputs['Base Color'])
        if rough.inputs[0].links:
            links.new(rough.inputs[0].links[0].from_socket, bsdf.inputs['Roughness'])
        links.new(bsdf.outputs[0], out.inputs[0])
    obj, ids = merge()
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    stamp(obj, ids)
    print(f'{name}: {sum(len(p.vertices) - 2 for p in obj.data.polygons)} tris, {len(rig)} bones')
    grow(obj, scale)
    if os.environ.get('POSE'):
        exec(os.environ['POSE'])
    corners = np.empty(len(obj.data.vertices) * 3, np.float32)
    obj.data.vertices.foreach_get('co', corners)
    corners = corners.reshape(-1, 3)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 10
    scene.cycles.use_denoising = False
    for energy, color, vec, angle in ((4.2, (1, .9, .76), (-.75, -.7, 1.05), .05), (1.4, (.5, .68, 1), (.9, .8, .7), .3)):
        light = bpy.data.objects.new('light', bpy.data.lights.new('light', 'SUN'))
        light.data.energy, light.data.color, light.data.angle = energy, color, angle
        light.rotation_euler = Vector(vec).to_track_quat('Z', 'Y').to_euler()
        scene.collection.objects.link(light)
    world = bpy.data.worlds.new('w')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (.5, .52, .56, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = .7
    scene.world = world
    scene.view_settings.view_transform = 'Standard'
    size = int(os.environ.get('SIZE', 420))
    scene.render.resolution_x = scene.render.resolution_y = size
    from PIL import Image
    shots = []
    for yaw, pitch in ((.62, .4), (2.6, .5), (.9, .95)):
        aim = Matrix.Rotation(yaw, 3, 'Z') @ Matrix.Rotation(math.pi / 2 - pitch, 3, 'X')
        right, up, back = aim.col[0], aim.col[1], aim.col[2]
        xs, ys = corners @ np.array(right), corners @ np.array(up)
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
        cam.data.type = 'ORTHO'
        cam.data.ortho_scale = max(np.ptp(xs), np.ptp(ys)) * 1.05
        cam.matrix_world = Matrix.Translation(right * float(xs.max() + xs.min()) / 2 + up * float(ys.max() + ys.min()) / 2 + back * 60) @ aim.to_4x4()
        scene.collection.objects.link(cam)
        scene.camera = cam
        path = f'{OUT}/{name}-view{len(shots)}.png'
        scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
        shots.append(Image.open(path).convert('RGB'))
    sheet = Image.new('RGB', (size * 3, size))
    for i, s in enumerate(shots):
        sheet.paste(s, (i * size, 0))
    sheet.save(f'{OUT}/{name}-preview.png')
