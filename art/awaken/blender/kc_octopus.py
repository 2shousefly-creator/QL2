"""Octopus, the wolf among the fishing boats. Painted boards, nets and a false
wheelhouse hide a missile gunboat; when they drop, the warship stands up."""
from kc_fleet import *
from hulls import *

white = material('white', 0xeee9da, .55, wear=.5, dust=.1, edge=.008)
steelgrey = material('hullgrey', 0x59655f, .6, wear=.8, bare=0x9aa39c, dust=.05, grime=.5, noise_scale=7, edge=.014)
plankw = material('plank', 0x4f8f8c, .8, wear=.8, bare=0xa88a62, dust=.25, grime=.55, noise_scale=7, edge=.016)
sail = material('sail', 0xb4532f, .92, dust=.2, grime=.5, noise_scale=6)
bone('body')
# The true hull: camouflaged steel with a raked bow and a knuckle.
S = [(-2.4, .7, .74, .56, .1, -.1), (-1.8, .86, .68, .7, .06, -.26), (-1.0, .96, .62, .8, .04, -.32), (0, .97, .6, .82, .05, -.34),
     (.9, .9, .66, .7, .08, -.32), (1.6, .68, .78, .44, .16, -.24), (2.2, .36, .94, .16, .3, -.04), (2.7, .04, 1.1, .015, .62, .3)]
hull(S, paint, red, steelgrey, .1, foot=dark)
for s in both:
    wire([(s * (w + .012), y, z) for z, w, y, *_ in S], .03, dark, 6)
    # Pennant number and firing slits along the side.
    for i in range(4):
        z = -1.5 + i * .36
        with placed(s * (.93 if i else .885), .42, z, roll=s * .24):
            box(0, 0, 0, .05, .14, .2, dark, .01)
    # Shark grin at the bow.
    for i in range(6):
        z = 1.5 + i * .16
        w = .6 - i * .095
        solid([(s * (w + d), .47 + i * .035 + h, z + q) for d in (0, .035) for h, q in ((.07, -.06), (.07, .06), (-.08, 0))], white, .003)
    with placed(s * .42, .82, 2.05, yaw=s * .52, roll=s * 1.15):
        cyl((0, 0, 0), (0, .018, 0), .1, white, n=16)
        cyl((0, .016, 0), (0, .03, 0), .055, ruby, n=14)
    # Smoke mortars and life rail.
    dischargers(s * .62, .72, 1.05, s, 4, .034)
    rail([(s * .8, .6, -2.2), (s * .9, .56, -1.5), (s * .92, .56, -1.1)], .16, steel, .01)
    cyl((s * .42, .3, -2.4), (s * .42, .3, -2.5), .1, dark, n=14)
    cyl((s * .42, .3, -2.495), (s * .42, .3, -2.505), .07, amber, n=12)
grille(0, .62, -2.12, .7, .4, 6)
for i, s in enumerate(both):
    bone(f'prop{i}', (s * .32, -.2, -2.38), 'body')
    cyl((s * .32, -.2, -2.2), (s * .32, -.2, -2.46), .035, steel, n=8)
    for q in range(4):
        with placed(s * .32, -.2, -2.41, roll=q * math.pi / 2):
            box(0, .09, 0, .08, .15, .012, steel, yaw=.5)
bone('body')
for s in both:
    solid([(s * .32 + a * .022, y, z) for a in both for y, z in ((.2, -2.42), (-.3, -2.46), (.2, -2.52), (-.3, -2.62))], red)
# Well of the launcher, plated round.
for s in both:
    box(s * .6, .58, .0, .07, .14, 1.36, dark, .01)
for z in (-.68, .68):
    box(0, .58, z, 1.24, .14, .07, dark, .01)
box(0, .5, 0, 1.12, .02, 1.3, hole)

# The bridge: an armoured citadel that rises out of the stern.
bone('bridge', (0, .55, -1.46), 'body')
solid([(s * a, y, z) for s in both for a, y, z in ((.62, .55, -.86), (.66, .55, -1.98), (.5, 1.28, -1.02), (.52, 1.28, -1.86), (.62, .95, -.9))], paint, .03)
solid([(s * a, y, z) for s in both for a, y, z in ((.44, 1.28, -1.08), (.46, 1.28, -1.7), (.38, 1.6, -1.16), (.4, 1.6, -1.62))], steelgrey, .025)
for i in range(5):
    box(-.28 + i * .14, 1.45, -1.105, .1, .1, .02, glass, .004, pitch=-.24)
for s in both:
    for z in (-1.24, -1.46):
        box(s * .425, 1.45, z, .02, .1, .14, glass, .004)
    box(s * .6, 1.02, -1.42, .06, .34, .7, plain, .015)
    redstar(s * .632, 1.02, -1.42, .13, roll=s * math.pi / 2)
    # Quick-firing guns on the wings.
    box(s * .56, 1.32, -.96, .2, .08, .22, dark, .012)
    machinegun(s * .56, 1.52, -.86, .95, 0, shield=True)
    # Funnels raked aft.
    cyl((s * .26, 1.24, -1.78), (s * .28, 1.78, -1.98), .1, dark, .085, n=14)
    cyl((s * .272, 1.55, -1.895), (s * .275, 1.63, -1.925), .105, red, n=14)
box(0, 1.65, -1.38, .5, .08, .34, dark, .012)
cyl((0, 1.6, -1.4), (0, 2.42, -1.48), .045, steel, .025, n=9)
wire([(-.34, 2.02, -1.44), (.34, 2.02, -1.44)], .016, steel, 5)
wire([(-.22, 2.26, -1.46), (.22, 2.26, -1.46)], .014, steel, 5)
pennant(0, 0, 2.38, -1.48, .55, w=.44, parent='bridge')
bone('dish', (0, 1.8, -1.3), 'bridge')
cyl((0, 1.68, -1.3), (0, 1.86, -1.3), .04, dark, n=10)
surface([[(.44 * math.sin(a), 1.9 + h, -1.34 + .3 * (1 - math.cos(a)) + d) for h, d in ((-.1, .03), (.1, .03), (.1, -.0), (-.1, -.0))] for a in (-1.0 + 2.0 * i / 8 for i in range(9))], plain)
box(0, 1.9, -1.16, .07, .06, .05, red, .008)

# Bow gun, as heavy as a tank's.
bone('fore', (0, .7, 1.3), 'body')
cyl((0, .66, 1.3), (0, .76, 1.3), .42, dark, n=24)
solid([(s * a, y, z) for s in both for a, y, z in ((.3, .76, 1.68), (.4, .76, 1.36), (.36, .76, .92), (.2, 1.16, 1.44), (.3, 1.2, 1.24), (.28, 1.2, .98))], paint, .03)
box(.16, 1.24, 1.1, .16, .09, .18, dark, .015)
cyl((.16, 1.25, 1.19), (.16, 1.25, 1.2), .04, glass, n=10)
bone('foregun', (0, .98, 1.5), 'fore')
box(0, .98, 1.56, .44, .24, .16, dark, .02)
for i, s in enumerate(both):
    bone(f'bow{i}', (s * .12, .98, 1.56), 'foregun', k=.2)
    cyl((s * .12, .98, 1.56), (s * .12, .98, 2.4), .052, green, .046, n=12)
    cyl((s * .12, .98, 1.62), (s * .12, .98, 1.9), .07, dark, n=12)
    cyl((s * .12, .98, 2.32), (s * .12, .98, 2.46), .072, dark, n=12)
    cyl((s * .12, .98, 2.458), (s * .12, .98, 2.463), .036, hole, n=10)

# Launcher folded into the hold: eight tubes in a ring-stiffened block.
bone('turret', (0, .44, 0))
cyl((0, .42, 0), (0, .5, 0), .44, dark, n=22)
for s in both:
    solid([(s * a, y, z) for a in (.44, .52) for y, z in ((.44, -.5), (.44, .1), (.62, -.42), (.62, -.24))], dark, .01)
bone('gun', (0, .56, -.34), 'turret')
n = 0
for row in range(2):
    for i in range(4):
        x, y = -.345 + i * .23, .42 + row * .2
        cyl((x, y, -.6), (x, y, .58), .095, green if (i + row) % 2 else plain, n=14)
        cyl((x, y, .56), (x, y, .6), .104, dark, n=14)
        cyl((x, y, .6), (x, y, .604), .078, hole, n=12)
        cyl((x, y, -.62), (x, y, -.6), .08, dark, n=12)
        bone(f'round{n}', (x, y, .5), 'gun')
        cyl((x, y, .4), (x, y, .58), .062, rope, n=11)
        cyl((x, y, .58), (x, y, .78), .062, red, .01, n=11)
        bone('gun')
        n += 1
for z in (-.42, .0, .42):
    box(0, .52, z, .98, .42, .05, dark, .012)
box(0, .75, -.1, .2, .05, .7, red, .01)

# ---- The disguise. Side boards with tyres, a tarred heap over the bow gun,
# a cream wheelhouse, a mast with nets and a hatch full of fish.
for s, side in ((1, 'L'), (-1, 'R')):
    bone('board' + side, (s * .97, .1, 0), 'body')
    B = [q for q in S if q[0] < 2.4]
    out = lambda t, q: (s * (q[3] + (q[1] - q[3]) * t + .045), q[4] + (q[2] - q[4]) * t, q[0])
    skin_open([[out(t, q) for t in (.2, .5, .8, 1.06)] for q in B], plankw)
    skin_open([[(out(t, q)[0] + s * .012, out(t, q)[1], out(t, q)[2]) for t in (.72, .86)] for q in B], cream)
    wire([(s * (q[1] + .05), q[2] + .02, q[0]) for q in B], .034, wood, 6)
    for z in (-1.35, -.5, .35):
        with placed(s * 1.0, .4, z, roll=s * (math.pi / 2 - .16)):
            surface([[(r * math.sin(TAU * j / 14), h, r * math.cos(TAU * j / 14)) for j in range(14)] for r, h in ((.08, -.035), (.14, -.04), (.165, 0), (.14, .04), (.08, .035), (.075, 0), (.08, -.035))], rubber, caps=False)
bone('mask0', (0, .55, -1.46), 'body')
solid([(s * a, y, z) for s in both for a, y, z in ((.58, .55, -.84), (.62, .55, -2.0), (.56, 1.3, -.88), (.58, 1.34, -1.98))], cream, .02)
solid([(s * a, y, z) for s in both for a, y, z in ((.68, 1.3, -.74), (.7, 1.35, -2.1), (.68, 1.35, -.74), (.7, 1.4, -2.1), (.0, 1.46, -1.45))], red, .012)
for x in (-.36, 0, .36):
    solid([(x + a * .14, y, z) for a in both for y, z in ((1.0, -.845), (1.22, -.855), (1.0, -.88), (1.22, -.89))], glass, .004)
for s in both:
    for z in (-1.2, -1.6):
        box(s * .59, 1.1, z, .03, .2, .26, glass, .004)
    box(s * .6, .74, -1.45, .03, .08, .9, plankw, .004)
    ringbuoy(s * .63, .86, -1.02, .12, cream, red, roll=math.pi / 2)
cyl((.3, 1.4, -1.75), (.3, 1.78, -1.78), .08, dark, .07, n=12)
tarpaulin(-.28, 1.44, -1.6, .4, .2, .44, canvas, 3)
bone('mask1', (0, .62, 1.3), 'body')
tarpaulin(0, .62, 1.3, .86, .66, 1.1, tarp, 5)
g = np.random.default_rng(4)
for i in range(8):
    ball(g.uniform(-.34, .34), 1.2 + .05 * (i % 2), 1.25 + g.uniform(-.3, .3), .14, .07, .12, tarp, 7, 5)
for i in range(8):
    a = i * .8
    ball(.42 * math.cos(a), .9 + .1 * (i % 3), 1.3 + .5 * math.sin(a), .05, .05, .05, amber if i % 3 == 0 else red, 8, 6)
bone('mask2', (0, .62, .78), 'body')
cyl((0, .55, .78), (0, 2.2, .74), .04, wood, .024, n=8)
cyl((0, 1.45, .76), (-.5, 1.7, -.4), .022, wood, n=6)
wire([(0, 2.12, .74), (-.5, 1.7, -.4)], .008, rope, 4)
wire([(0, 2.12, .74), (0, 1.5, -.8)], .009, rope, 4)
cloth_sheet([[(.02 + .02 * math.sin(j * 2 + i), 2.0 - (.3 + .16 * i / 2) * j / 4, .7 - i * .34) for j in range(5)] for i in range(4)], sail, (.012, 0, 0))
# The false hatch, piled with the day's catch.
bone('cover', (0, .66, -.68), 'body')
box(0, .665, .0, 1.24, .05, 1.36, wood, .008)
for i in range(6):
    box(0, .692, -.55 + i * .22, 1.22, .012, .012, dark)
fish = material('fish', 0x9fb6bd, .4, dust=0, grime=.3)
for x, z, y in ((-.28, .3, .69), (.28, -.28, .69), (.24, .28, .69)):
    crate(x, y, z, .38, .12, .34, g.uniform(-.15, .15))
    for i in range(6):
        a = g.uniform(0, 6.3)
        with placed(x + g.uniform(-.1, .1), y + .13, z + g.uniform(-.1, .1), yaw=a):
            ball(0, 0, 0, .028, .024, .085, fish, 6, 5)
            solid([(0, -.012, -.07), (0, .012, -.07), (-.03, 0, -.12), (.03, 0, -.12)], fish)
tarpaulin(-.27, .69, -.28, .4, .2, .42, tarp, 8)


finish('kc-octopus', scale=1.06)
