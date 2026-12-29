"""Zumwalt: a hull that leans in from the water up and a bow that runs under
the waves, one smooth pyramid without a mast, and two flat houses on the
foredeck that open only when the railguns fire."""
from kit import state
state['clean'] = True
from ld_fleet import *
from hulls import *

smooth = material('stealthskin', 0x9fadba, .42, wear=.12, bare=0xcfd8df, dust=0, grime=.25, edge=.006, noise_scale=5, plates=(1.1, .006))
keel = material('keel', 0x1f4f86, .6, wear=.2, dust=0, grime=.4, noise_scale=5)
deckm = material('deck', 0x4a5866, .66, wear=.2, dust=0, grime=.35, noise_scale=6, plates=(.7, .008))
bone('body')
# z, half width at the deck, deck height, half width at the water, keel.
T = [(-4.9, .72, .92, .98, -.2), (-3.4, .78, .95, 1.1, -.5), (-.5, .78, 1.0, 1.14, -.58), (1.8, .66, 1.02, .98, -.54), (3.2, .42, .96, .7, -.46), (4.3, .16, .82, .38, -.36), (4.9, .03, .66, .16, -.26)]
for a, b in zip(T, T[1:]):
    slab([(w, y, z) for z, w, y, cw, k in (a, b)] + [(cw, .16, z) for z, w, y, cw, k in (a, b)], smooth)
    slab([(cw, .162, z) for z, w, y, cw, k in (a, b)] + [(cw * 1.004, .04, z) for z, w, y, cw, k in (a, b)], graphite)
    slab([(cw, .045, z) for z, w, y, cw, k in (a, b)] + [(cw * .3, k, z) for z, w, y, cw, k in (a, b)], keel)
    slab([(w - .03, y, z) for z, w, y, cw, k in (a, b)] + [(w - .03, y + .012, z) for z, w, y, cw, k in (a, b)], deckm)
# Ram of a bow that slopes back upwards.
slab([(.16, .16, 4.9), (.03, .66, 4.9), (.012, .16, 5.72), (.012, .3, 5.6)], smooth)
slab([(.161, .162, 4.9), (.161, .04, 4.9), (.012, .162, 5.725), (.012, .04, 5.74)], graphite)
slab([(.16, .045, 4.9), (.05, -.26, 4.9), (.012, .045, 5.74), (.012, -.14, 5.6)], keel)
side = lambda z, t: [(float(np.interp(z, [r[0] for r in T], [r[3] for r in T])) * (1 - t) + float(np.interp(z, [r[0] for r in T], [r[1] for r in T])) * t), .16 + (float(np.interp(z, [r[0] for r in T], [r[2] for r in T])) - .16) * t]
for s in both:
    # Long slits of light, a few flush doors, the number low on the bow.
    for z0, z1 in ((3.9, 2.4), (1.9, -.4), (-.9, -3.2)):
        wire([(s * (side(z, .52)[0] + .004), side(z, .52)[1], z) for z in np.linspace(z0, z1, 6)], .017, blue, 4)
    wire([(s * (side(z, .98)[0] + .002), side(z, .98)[1] + .006, z) for z in np.linspace(4.7, -4.85, 14)], .012, glow, 4)
    number(lambda a, b, h: (s * (side(3.2 - s * a, .22 + b * 1.1)[0] + .01 + h), side(3.2 - s * a, .22 + b * 1.1)[1], 3.2 - s * a), '1000', .24, cobalt)
    for z in (-1.8, -3.6):
        solid([(s * (side(z + d, t)[0] + o), side(z + d, t)[1], z + d) for d in (-.3, .3) for t in (.62, .88) for o in (0, .012)], cobalt if z > -2 else grey, .003)
    # Launch cells run along the edges of the deck.
    for z0 in (1.35, -3.1):
        for i in range(5):
            z = z0 - i * .2
            x, y = side(z, 1)
            box(s * (x - .12), y + .014, z, .13, .014, .17, smooth if i % 2 else grey, .003)
            box(s * (x - .12), y + .023, z, .08, .006, .014, glow)
    bone('prop0' if s < 0 else 'prop1', (s * .4, -.3, -4.86), 'body')
    cyl((s * .4, -.3, -4.6), (s * .4, -.3, -4.95), .06, steel, .03, n=10)
    for q in range(5):
        with placed(s * .4, -.3, -4.88, roll=q * TAU / 5):
            box(0, .12, 0, .09, .17, .014, steel, yaw=.5)
    bone('body')
# Stern: broad flight deck and a slip door.
pad_deck(-3.95, .972, .6, hull_, glow)
for x in (-.56, .56):
    for i in range(4):
        box(x, .966, -3.4 - i * .3, .03, .008, .16, hazard)
solid([(s * a, y, z) for s in both for a, y, z in ((.62, .3, -4.94), (.5, .82, -4.94), (.62, .3, -4.965), (.5, .82, -4.965))], grey, .006)
# Deckhouse: one truncated pyramid, every face a single plane.
B = [(.52, 1.0, 1.0), (.7, 1.0, .6), (.72, 1.0, -2.2), (.6, 1.0, -2.55)]
U = [(.27, 2.18, .34), (.36, 2.2, .14), (.38, 2.2, -1.5), (.3, 2.18, -1.72)]
slab(B + U, smooth, .02)
face = lambda i, j, u, v, o: tuple(Vector(B[i]).lerp(Vector(B[j]), u).lerp(Vector(U[i]).lerp(Vector(U[j]), u), v) + o)
for s in both:
    # Windows in one dark band, arrays let into the faces, light along edges.
    def panel(i, j, u0, u1, v0, v1, mat, lift=.012):
        n = (Vector(B[j]) - Vector(B[i])).cross(Vector(U[i]) - Vector(B[i])).normalized()
        n = n if n.x > 0 or (abs(n.x) < .05 and n.z > 0) else -n
        solid([(lambda p: (s * p[0], p[1], p[2]))(face(i, j, u, v, n * h)) for u in (u0, u1) for v in (v0, v1) for h in (-.01, lift)], mat, .002)
    panel(0, 1, .06, .94, .62, .74, visor)
    panel(1, 2, .02, .36, .62, .74, visor)
    panel(0, 1, .14, .86, .22, .52, cobalt)
    panel(1, 2, .1, .3, .24, .52, cobalt)
    panel(1, 2, .62, .82, .24, .52, cobalt)
    panel(1, 2, .4, .56, .06, .4, grey)
    panel(1, 2, .04, .96, .88, .905, glow)
    panel(0, 1, .04, .96, .88, .905, glow)
    panel(1, 2, .04, .96, .03, .05, blue)
    solid([(s * a, y, z) for a, y, z in ((.02, 1.735, .588), (.375, 1.735, .588), (.02, 1.87, .505), (.35, 1.87, .505), (.02, 1.735, .606), (.38, 1.735, .606), (.02, 1.87, .523), (.355, 1.87, .523))], visor, .003)
    # Close-in guns in sunk nests on the shoulders.
box(0, 2.203, -.7, .5, .012, 1.3, deckm, .004)
emblem(0, 2.212, -.36, .2)
for z in (-1.1, -1.36):
    box(0, 2.212, z, .4, .02, .16, carbon, .006)
    box(0, 2.224, z, .32, .008, .03, hot)
box(0, 1.35, -2.42, .7, .5, .04, grey, .01, pitch=-.38)
box(0, 1.35, -2.445, .6, .012, .02, graphite, pitch=-.38)
# Two railgun houses in line. Lids hide the barrels until they fire.
for n, (z, y) in enumerate(((3.05, .97), (1.95, 1.0))):
    turret, gun = ('turret', 'gun') if n == 0 else ('turret2', 'gun2')
    bone('body')
    cyl((0, y - .02, z), (0, y + .02, z), .42, graphite, n=30)
    bone(turret, (0, y, z), 'body')
    k = .92 if n == 0 else 1
    slab([(.1 * k, y + .015, z + .56 * k), (.36 * k, y + .015, z + .2), (.36 * k, y + .015, z - .3), (.2 * k, y + .015, z - .5), (.06 * k, y + .13, z + .46 * k), (.2 * k, y + .3, z + .12), (.2 * k, y + .3, z - .26), (.12 * k, y + .27, z - .4)], smooth, .012)
    for s in both:
        solid([(s * a * k, y + b, z + c) for a, b, c in ((.335, .055, .16), (.335, .055, -.28), (.235, .24, .12), (.235, .24, -.26), (.35, .055, .16), (.35, .055, -.28), (.25, .245, .12), (.25, .245, -.26))], cobalt, .002)
        wire([(s * .37 * k, y + .022, z + .2), (s * .11 * k, y + .022, z + .57 * k)], .01, glow, 4)
    bone(gun, (0, y + .15, z + .1), turret)
    # Two flat rails with the glow between them.
    bone('barrel%d' % n, (0, y + .15, z + .12), gun, k=.2)
    for s in both:
        solid([(s * a, y + b, z + c) for a in (.02, .075) for b, c in ((.1, .1), (.2, .1), (.11, 1.2), (.19, 1.2))], hull_, .006)
        solid([(s * a, y + b, z + c) for a in (.075, .09) for b, c in ((.13, .2), (.17, .2), (.135, 1.1), (.165, 1.1))], cobalt, .002)
    solid([(q * .022, y + b, z + c) for q in both for b, c in ((.125, .14), (.175, .14), (.13, 1.17), (.17, 1.17))], glow)
    for i in range(5):
        box(0, y + .15, z + .36 + i * .18, .17, .13, .04, graphite, .004)
    mark(0, n, 0, y + .15, z + 1.24)
    bone('hood%d' % n, (0, y + .27, z - .02), turret)
    slab([(.1, y + .14, z + .5 * k), (.13, y + .31, z + .1), (.1, y + .16, z + .5 * k), (.13, y + .33, z + .1), (.12, y + .33, z - .06), (.12, y + .3, z - .06)], smooth, .006)
    box(0, y + .3, z + .16, .04, .012, .16, glow, .002, pitch=.4)
# 30 mm guns on the roof of the hangar, flat to the wind.
bone('ring1', (0, 2.2, -1.55), 'body')
cyl((0, 2.18, -1.55), (0, 2.23, -1.55), .15, graphite, n=20)
slab([(.08, 2.23, -1.36), (.13, 2.23, -1.5), (.12, 2.23, -1.7), (.05, 2.33, -1.42), (.08, 2.38, -1.54), (.07, 2.37, -1.66)], smooth, .008)
bone('tilt1', (0, 2.3, -1.45), 'ring1')
cyl((0, 2.3, -1.45), (0, 2.3, -.98), .018, graphite, n=10)
for i in range(4):
    cyl((0, 2.3, -1.34 + i * .05), (0, 2.3, -1.325 + i * .05), .027, steel, n=10)
cyl((0, 2.3, -1.0), (0, 2.3, -.94), .025, graphite, n=10)
mark(1, 0, 0, 2.3, -.92)
finish('ld-zumwalt', scale=1.04)
