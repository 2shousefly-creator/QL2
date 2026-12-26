"""Salamander, the missile carrier: eight great wheels, two cabs and a pair of
thermonuclear missiles longer than the truck is wide."""
from kc_fleet import *

rocket = material('rocket', 0xd8d3c0, .5, wear=.55, dust=.15, grime=.35, edge=.01, noise_scale=8)
warning = material('warning', 0xf0b321, .5, wear=.4, dust=.1, stripes=(0x1c1a18, .14), noise_scale=8)


def tyre(x, y, z, r):
    turned(x, y, z, [(-.14, r * .55), (-.15, r * .8), (-.12, r * .96), (0, r), (.12, r * .96), (.15, r * .8), (.13, r * .55)], rubber, 22)
    turned(x, y, z, [(.05, .001), (.05, r * .3), (.1, r * .45), (.12, r * .58), (.08, r * .58)], plain, 16)
    around(x, y, z, r * .98, 16, lambda px, py, pz, a: box(px, py, pz, .28, .045, .05, rubber, .005, pitch=a))
    cyl((x + .04, y, z), (x + .15, y, z), r * .22, red, n=10)


wheels(.8, .27, [1.12, .52, -.5, -1.1], .27, tyre, steer=.5)
bone('body')
solid([(s * a, y, z) for s in both for a, y, z in ((.6, .32, 1.4), (.6, .32, -1.4), (.62, .72, 1.45), (.62, .72, -1.5), (.62, .44, 1.6))], paint, .02)
# Deck with wheel arches between stowage lockers.
box(0, .76, -.3, 1.94, .09, 2.5, paint, .015)
for s in both:
    box(s * .86, .52, 0, .24, .36, .42, plain, .02)
    box(s * .985, .52, 0, .012, .26, .32, dark)
    for z in (.82, -.8, .22, -.22, -1.4):
        box(s * .86, .66, z, .24, .16, .05, dark, .008)
    for i in range(7):
        box(s * .982, .765, -1.42 + i * .37, .012, .07, .14, red if i % 2 else yellow)
    # One cab on each corner, so the missiles can lie between them.
    solid([(s * a, y, z) for a, y, z in ((.36, .62, 1.72), (.98, .62, 1.66), (.36, .62, .86), (.98, .62, .86), (.36, .98, 1.74), (.98, .98, 1.68), (.38, 1.42, 1.5), (.92, 1.42, 1.46), (.38, 1.44, .86), (.92, 1.44, .86))], paint, .035)
    solid([(s * a, y, z) for a, y, z in ((.42, 1.04, 1.725), (.94, 1.04, 1.675), (.43, 1.35, 1.56), (.9, 1.35, 1.52), (.42, 1.04, 1.745), (.94, 1.04, 1.695), (.43, 1.35, 1.58), (.9, 1.35, 1.54))], glass, .004)
    solid([(s * a, y, z) for a, y, z in ((.975, 1.02, 1.55), (.93, 1.35, 1.42), (.975, 1.02, 1.05), (.93, 1.35, 1.05), (.993, 1.02, 1.55), (.948, 1.35, 1.42), (.993, 1.02, 1.05), (.948, 1.35, 1.05))], glass, .004)
    box(s * .68, .84, 1.715, .5, .05, .02, red)
    headlight(s * .56, .72, 1.72, .06)
    headlight(s * .8, .72, 1.7, .06)
    hatch(s * .65, 1.44, 1.12, .13)
    fueldrum(s * .86, .94, -.05, .7, .1, 'z', plain)
    jerrycan(s * .86, .9, .56)
    # Slotted steel over the glass, plates down the flank, a jaw of teeth.
    for i in range(4):
        box(s * .68, 1.1 + i * .072, 1.745 - i * .036, .56, .028, .025, dark, .004)
    solid([(s * a, y, z) for a, y, z in ((.99, .66, 1.6), (.99, .66, .9), (.985, .98, 1.55), (.985, .98, .92), (1.03, .68, 1.56), (1.03, .68, .94), (1.02, .95, 1.5), (1.02, .95, .97))], green, .012)
    for i in range(4):
        x = s * (.44 + i * .16)
        solid([(x + q * .06, y, z) for q, y, z in ((-1, .58, 1.76), (1, .58, 1.76), (0, .4, 1.84), (-1, .58, 1.8), (1, .58, 1.8), (0, .41, 1.86))], rocket, .004)
    for i in range(4):
        z = -1.24 + i * .32
        solid([(s * (x + d), y, z + q) for d in (0, .03) for x, y, q in ((1.0, .8, -.14), (1.0, .8, .14), (1.05, .5, -.14), (1.05, .5, .14))], red if i == 2 else paint if i % 2 else plain, .006)
machinegun(.65, 1.66, 1.14, 1.0, shield=True)
machinegun(-.65, 1.66, 1.14, 1.0, shield=True)
box(0, .5, 1.68, 1.9, .16, .1, dark, .015)
box(0, .6, 1.72, .5, .07, .03, red)
grille(0, .815, .62, .62, .4, 6)
redstar(0, .83, 1.2, .14)
pennant(0, -.88, 1.42, .92, 1.0)
for i in range(3):
    cyl((-.3 + i * .3, .84, .32), (-.3 + i * .3, 1.0, .3), .045, dark, n=9)
bone('jack0', (.86, .6, -1.42), 'body', k=.26)
for s in both:
    cyl((s * .84, .32, -1.5), (s * .84, .8, -1.5), .055, steel, n=10)
    cyl((s * .84, .27, -1.5), (s * .84, .33, -1.5), .15, dark, n=16)
bone('body')
for s in both:
    box(s * .84, .66, -1.48, .18, .34, .16, plain, .015)

bone('turret', (0, .82, -.6))
cyl((0, .8, -.6), (0, .88, -.6), .62, dark, n=26)
box(0, .95, -.66, 1.1, .12, 1.1, plain, .02)
for s in both:
    solid([(s * a, y, z) for a in (.03, .1) for y, z in ((.98, -1.3), (1.3, -1.24), (1.3, -1.02), (.98, -.5))], dark, .01)
bone('gun', (0, 1.2, -1.16), 'turret')
# Launch cradle: rails, ring clamps and a blast plate behind.
for s in both:
    box(s * .4, 1.17, -.22, .2, .1, 2.1, green, .015)
    for z in (-.95, -.2, .5):
        solid([(s * .4 + q * a, y, z + d) for q in both for a, y in ((.24, 1.2), (.32, 1.42), (.27, 1.42), (.17, 1.22)) for d in (-.045, .045)], dark, .005)
    solid([(s * .4 + q * a, y, z) for q in both for a, y, z in ((.29, 1.06, -1.4), (.29, 1.84, -1.48), (.29, 1.06, -1.44), (.29, 1.84, -1.52))], dark, .012)
box(0, 1.17, -.7, .9, .08, .2, dark, .012)
box(0, 1.17, .4, .9, .08, .14, dark, .012)


def trefoil(x, y, z, r, side):
    with placed(x, y, z, roll=side * math.pi / 2):
        cyl((0, 0, 0), (0, .006, 0), r * 1.25, star, n=18)
        for i in range(3):
            a = TAU * i / 3
            solid([(k * r * math.sin(a + d), h, k * r * math.cos(a + d)) for k, d in ((.3, -.52), (.3, .52), (1, -.52), (1, 0), (1, .52)) for h in (.006, .012)], hole)
        cyl((0, .006, 0), (0, .012, 0), r * .18, hole, n=9)


for i, s in enumerate(both):
    x, y, r = s * .4, 1.5, .255
    bone(f'round{i}', (x, y, -1.2), 'gun')
    cyl((x, y, -1.36), (x, y, -1.22), r * .7, dark, r * .92, n=20)
    cyl((x, y, -1.22), (x, y, .5), r, rocket, n=26)
    cyl((x, y, -.92), (x, y, -.84), r * 1.03, red, n=26)
    cyl((x, y, .0), (x, y, .18), r * 1.02, warning, n=26)
    cyl((x, y, .5), (x, y, .68), r, red, r * 1.12, n=26)
    cyl((x, y, .68), (x, y, .98), r * 1.12, red, r * .98, n=26)
    cyl((x, y, .98), (x, y, 1.34), r * .98, red, r * .42, n=26)
    cyl((x, y, 1.34), (x, y, 1.5), r * .42, dark, .008, n=18)
    cyl((x, y, -1.366), (x, y, -1.358), r * .58, amber, n=18)
    for q in range(4):
        a = math.pi / 4 + q * math.pi / 2
        o = Vector((math.cos(a), math.sin(a), 0))
        w = Vector((-math.sin(a), math.cos(a), 0)) * .015
        c = Vector((x, y, 0))
        solid([tuple(c + o * f + w * t + Vector((0, 0, z))) for f, z in ((r * .9, -1.26), (.4, -1.34), (.4, -1.12), (r * .9, -.7)) for t in both], red, .003)
        solid([tuple(c + o * f + w * t + Vector((0, 0, z))) for f, z in ((r * .95, .34), (.36, .3), (.36, .38), (r * .95, .5)) for t in both], dark)
    trefoil(x + s * r * 1.005, y, -.4, .12, s)
    # Eyes and a grin on the warheads.
    for q in both:
        o = Vector((q * math.cos(.5), math.sin(.5), 0)) * r * 1.06
        ball(x + o.x, y + o.y, .84, .05, .05, .07, star, 9, 6)
        ball(x + o.x * 1.12, y + o.y * 1.12, .87, .024, .024, .034, hole, 7, 5)
finish('kc-salamander', scale=1.16)
