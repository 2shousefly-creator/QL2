"""Seraphim, the sky fortress: an armoured wing held up by two giant fans."""
from kit import state
state['clean'] = True
from ld_fleet import *

bone('body')
# One broad wing: spear nose, swept leading edge, notched tail. The fans turn
# in wells cut through it.
FANS = ((1.46, -.36, .82),)
OUT = [(.12, 2.02), (.6, 1.3), (1.42, .86), (2.28, .46), (2.72, -.5), (2.62, -1.16), (2.1, -1.56), (1.2, -1.52), (.82, -1.98), (.34, -1.78)]


WELLS = [(a, b, r + .06) for a, b, r in FANS]


def height(x, z):
    # Thick at the root, thin at the tip.
    return max(.07, .3 - .1 * x) * (1 if z < .9 else max(.5, 1 - (z - .9) * .5))


def sheet(side, sign, mat, y0=.16):
    bm = bmesh.new()
    outline = [(0, OUT[0][1] + .06)] + OUT + [(0, -1.72)]
    loops = [outline] + [[(a + r * math.cos(TAU * i / 40), b + r * math.sin(TAU * i / 40)) for i in range(40)] for a, b, r in WELLS]
    edges = []
    for loop in loops:
        vs = [bm.verts.new((x, z, 0)) for x, z in loop]
        edges += [bm.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
    bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=edges)
    for _ in range(2):
        long = [e for e in bm.edges if e.calc_length() > .55]
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=False)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    for v in bm.verts:
        x, z = v.co.x, v.co.y
        rim = v.is_boundary and not any(abs(math.hypot(x - a, z - b) - r) < .02 for a, b, r in WELLS) and (x > .01 or z > 1.9 or z < -1.6)
        h = 0 if rim else height(x, z) * (.62 if sign > 0 else .5)
        v.co = P(side * x, y0 + sign * h, z)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    lead = max(bm.faces, key=lambda f: f.calc_area())
    if lead.normal.z * sign < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new('sheet')
    bm.to_mesh(mesh)
    bm.free()
    add(mesh, mat)


for s in both:
    sheet(s, 1, hull_)
    sheet(s, -1, graphite)
    wire([(s * x, .16, z) for x, z in OUT], .02, graphite, 5)
    wire([(s * x * 1.004, .185, z) for x, z in OUT[1:4]], .013, glow, 4)
    # Cobalt tips and trailing flaps.
    solid([(s * x, y, z) for x, y, z in ((2.44, .175, .1), (2.7, .165, -.5), (2.6, .165, -1.14), (2.4, .19, -1.24), (2.44, .235, .08), (2.7, .185, -.5), (2.6, .185, -1.14), (2.4, .235, -1.22))], cobalt, .004)
    for x, z, w in ((1.66, -1.46, .5), (.6, -1.74, .36)):
        box(s * x, .19, z, w, .05, .16, grey, .008, yaw=-s * (.12 if x > 1 else -.2))
    # Struts and lights over the wells.
    for a, b, r in FANS:
        surface([[(s * (a + k * math.cos(TAU * i / 40)), .16 + d, b + k * math.sin(TAU * i / 40)) for i in range(40)] for k, d in ((r + .0, -.17), (r + .1, -.12), (r + .1, .17), (r + .05, .2), (r, .16), (r, -.17))], grey, caps=False)
        surface([[(s * (a + k * math.cos(TAU * i / 40)), .16 + d, b + k * math.sin(TAU * i / 40)) for i in range(40)] for k, d in ((r + .1, .15), (r + .125, .165), (r + .1, .2), (r + .075, .19), (r + .1, .15))], glow, caps=False)
    # Fin and engine block at the stern.
    solid([(s * (x + d), y, z) for d in (-.02, .02) for x, y, z in ((.5, .3, -1.1), (.5, .28, -1.72), (.7, .86, -1.62), (.7, .84, -1.96))], hull_, .008)
    solid([(s * (x + d), y, z) for d in (-.027, .027) for x, y, z in ((.62, .64, -1.44), (.62, .62, -1.88), (.703, .86, -1.62), (.703, .84, -1.96))], cobalt, .006)
    box(s * .17, .16, -1.74, .24, .16, .12, graphite, .012)
    box(s * .17, .16, -1.805, .18, .09, .02, blue)
for s in both:
    # Second layer of feathered plates over the wing root.
    for i in range(4):
        x, z = .62 + i * .1, 1.02 - i * .06
        solid([(s * a, y, c) for a, y, c in ((.36 + i * .06, .36 - i * .03, .98 - i * .3), (.62 + i * .04, .3 - i * .02, .84 - i * .3), (.36 + i * .06, .36 - i * .015, .58 - i * .3), (.6 + i * .04, .29 - i * .01, .5 - i * .3), (.36 + i * .06, .41 - i * .03, .95 - i * .3), (.6 + i * .04, .345 - i * .02, .8 - i * .3), (.36 + i * .06, .41 - i * .015, .6 - i * .3), (.58 + i * .04, .335 - i * .01, .52 - i * .3))], cobalt if i == 1 else hull_ if i % 2 else grey, .008)
    # Canards beside the nose, swept forward like blades.
    solid([(s * a, y, z) for a, y, z in ((.3, .2, 1.62), (.3, .28, 1.62), (.34, .2, 1.2), (.34, .28, 1.2), (.98, .3, 1.86), (.98, .325, 1.86), (.92, .3, 1.62), (.92, .325, 1.62))], hull_, .008)
    solid([(s * a, y, z) for a, y, z in ((.74, .27, 1.77), (.74, .318, 1.77), (.72, .27, 1.5), (.72, .318, 1.5), (1.0, .3, 1.875), (1.0, .331, 1.875), (.93, .3, 1.61), (.93, .331, 1.61))], cobalt, .004)
    # Siege lances on the wing tips.
    cyl((s * 2.72, .17, -1.3), (s * 2.72, .17, .25), .13, hull_, .11, n=10, bevel=.012)
    cyl((s * 2.72, .17, .25), (s * 2.72, .17, 1.0), .055, graphite, .05, n=10)
    for i in range(3):
        cyl((s * 2.72, .17, .36 + i * .18), (s * 2.72, .17, .42 + i * .18), .085, blue if i % 2 else cobalt, n=10)
    cyl((s * 2.72, .17, .96), (s * 2.72, .17, 1.06), .075, graphite, n=10)
    cyl((s * 2.72, .17, -1.36), (s * 2.72, .17, -1.3), .09, hot, .12, n=12)
    solid([(s * (2.72 + d), y, z) for d in (-.018, .018) for y, z in ((.28, -.6), (.28, -1.26), (.78, -1.2), (.78, -1.42))], cobalt, .006)
    solid([(s * (2.72 + d), y, z) for d in (-.018, .018) for y, z in ((.06, -.6), (.06, -1.26), (-.24, -1.2), (-.24, -1.36))], hull_, .006)
    # Reactors at the stern, three nozzles a side.
    for i in range(2):
        x = .86 + i * .3
        cyl((s * x, .2, -1.2 + i * .1), (s * x, .2, -1.78 + i * .18), .15, graphite, .13, n=14)
        cyl((s * x, .2, -1.78 + i * .18), (s * x, .2, -1.8 + i * .18), .105, blue, n=14)
        cyl((s * x, .2, -1.3 + i * .1), (s * x, .2, -1.36 + i * .1), .165, cobalt, n=14)
# Armoured spine and bridge set back on it.
slab([(.16, .3, 1.7), (.44, .28, 1.0), (.26, .42, 1.1), (.46, .32, -1.0), (.3, .6, .4), (.32, .58, -1.0), (.3, .3, -1.6), (.2, .4, -1.5)], hull_, .02)
slab([(.26, .56, .34), (.32, .56, -.7), (.18, .76, .1), (.22, .8, -.62), (.3, .62, .2)], hull_, .02)
solid([(s * a, y, z) for s in both for a, y, z in ((.23, .6, .31), (.165, .74, .13), (.23, .61, .33), (.165, .755, .145))], visor, .004)
solid([(s * a, y, z) for s in both for a, y, z in ((.13, .345, 1.62), (.24, .455, .98), (.13, .36, 1.62), (.24, .47, .98), (.24, .6, .46), (.24, .615, .46))], cobalt, .005)
emblem(0, .818, -.4, .14, pitch=-.06)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.275, .62, .18), (.2, .755, .04), (.315, .62, -.5), (.23, .775, -.5), (.29, .625, .18), (.215, .76, .04), (.33, .625, -.5), (.245, .78, -.5))], visor, .003)
    vent(s * .16, .6, -.94, .2, .28, 4)
i = 0
for a, b, r in FANS:
    for s in both:
        bone(f'duct{i}', (s * a, .12, b), 'body', k=.12)
        for q in range(4):
            t = math.pi / 4 + q * math.pi / 2
            cyl((s * a, .06, b), (s * a + r * math.sin(t), .06, b + r * math.cos(t)), .034, graphite, n=6)
        cyl((s * a, -.06, b), (s * a, .12, b), .16, graphite, .22, n=16)
        cyl((s * a, .2, b), (s * a, .3, b), .13, cobalt, .05, n=16)
        fan(f'rotor{i}', s * a, .17, b, r * .97, f'duct{i}', 11, mat=graphite)
        i += 1
# Chin turret, broadside guns and bomb doors.
bone('gun', (0, -.12, 1.2), 'body')
ball(0, -.1, 1.2, .22, .18, .24, graphite, 14, 8)
slab([(.2, -.14, 1.34), (.2, -.04, 1.4), (.14, -.24, 1.3), (.22, -.1, 1.1), (.14, .02, 1.3)], hull_, .012)
for i, s in enumerate(both):
    bone(f'barrel{i}', (s * .12, -.12, 1.36), 'gun', k=.14)
    cyl((s * .12, -.12, 1.3), (s * .12, -.12, 2.0), .055, graphite, n=10)
    cyl((s * .12, -.12, 1.5), (s * .12, -.12, 1.68), .08, hull_, n=8)
    cyl((s * .12, -.12, 1.94), (s * .12, -.12, 2.1), .08, graphite, n=10)
for s, side in ((1, 'L'), (-1, 'R')):
    bone('side' + side, (s * .46, -.12, -.5), 'body')
    ball(s * .46, -.12, -.5, .17, .16, .17, graphite, 14, 8)
    solid([(s * .46 + q * a, y - .08, z - .4) for q in both for a, y, z in ((.13, -.1, -.1), (.13, .06, -.1), (.1, -.1, .12), (.1, .04, .1))], hull_, .01)
    bone('barrel2' if s > 0 else 'barrel3', (s * .46, -.12, -.35), 'side' + side, k=.12)
    for d in (-.05, .05):
        cyl((s * .46 + d, -.12, -.35), (s * .46 + d, -.12, .12), .022, graphite, n=8)
        cyl((s * .46 + d, -.12, .08), (s * .46 + d, -.12, .16), .032, steel, n=8)
bone('bayL', (.2, -.03, -1.0), 'body')
box(.1, -.035, -1.0, .2, .016, .7, grey, .005)
bone('bayR', (-.2, -.03, -1.0), 'body')
box(-.1, -.035, -1.0, .2, .016, .7, grey, .005)
aerial(0, .2, .78, -.8, .5)
aerial(1, -.2, .78, -.8, .4)
bone('dish', (0, .8, -.3), 'body')
cyl((0, .74, -.3), (0, .84, -.3), .04, graphite, n=9)
slab([(.2, .84, -.28), (.2, .92, -.3), (.16, .84, -.33), (.16, .91, -.35)], hull_, .008)
bone('body')
for s in both:
    # Rocket cells in the leading edge.
    for q in range(3):
        x, z = s * (.86 + q * .2), 1.2 - q * .107
        cyl((x, .12, z - .3), (x, .12, z), .062, graphite, n=12)
        cyl((x, .12, z - .02), (x, .12, z + .07), .046, amber, .012, n=11)
finish('ld-seraphim', scale=1.1)
