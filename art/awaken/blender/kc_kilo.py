"""Kilo 636, the attack submarine: a fat drop of a hull under black rubber
tiles, a slab of a sail with masts that rise out of it, a cross of rudders and
a screw with seven blades."""
from kc_fleet import *
from hulls import *

tiles = material('tiles', 0x2b2e30, .78, wear=.25, bare=0x55585a, dust=0, grime=.5, noise_scale=5, edge=.008, plates=(.15, .008), dust_top=-9)
sailm = material('sail', 0x303437, .7, wear=.3, bare=0x5a5d5f, dust=0, grime=.45, noise_scale=6, edge=.01, plates=(.3, .008))
belly_ = material('bellyred', 0x741d15, .65, wear=.35, dust=0, grime=.5, noise_scale=5)
bone('body')
loft([(3.0, 0, .02, .1, .1), (2.94, 0, .02, .26, .24), (2.76, 0, .02, .42, .38), (2.4, 0, .02, .56, .47), (1.8, 0, .02, .63, .52), (.4, 0, .02, .64, .53), (-.8, 0, .02, .61, .5), (-1.6, 0, .03, .48, .41), (-2.3, 0, .05, .28, .25), (-2.8, 0, .06, .11, .11), (-2.95, 0, .06, .07, .07)], tiles, 30)
loft([(2.55, 0, -.14, .4, .3), (1.8, 0, -.18, .54, .34), (.4, 0, -.19, .56, .35), (-.8, 0, -.18, .53, .33), (-1.7, 0, -.12, .38, .28)], belly_, 26)
# Flat casing over the pressure hull with its slots.
slab([(.2, .4, 2.5), (.26, .52, 2.1), (.28, .57, 1.2), (.28, .57, -1.0), (.2, .47, -1.8), (.08, .3, -2.4), (.34, .44, 1.2), (.34, .44, -1.0)], tiles, .02)
for s in both:
    for i in range(20):
        z = 1.9 - i * .17
        if abs(z - .9) > .1:
            box(s * .3, .5, z, .05, .02, .09, hole, roll=-s * .5)
    # Six tubes in the round bow, three a side, with a rim about each.
    for x, y in ((.13, .17), (.2, .0), (.13, -.17)):
        q = Vector((s * x, y, 2.9))
        cyl(tuple(q), (s * x, y, 2.985 - (x * x + y * y) * .9), .068, dark, n=14)
        cyl((s * x, y, 2.984 - (x * x + y * y) * .9), (s * x, y, 2.988 - (x * x + y * y) * .9), .05, hole, n=12)
    # Planes near the bow and across the stern.
    solid([(s * x, y, z) for x, y, z in ((.56, .24, 1.96), (.56, .3, 1.96), (.56, .24, 1.62), (.56, .3, 1.62), (.95, .25, 1.88), (.95, .285, 1.88), (.95, .25, 1.66), (.95, .285, 1.66))], tiles, .008)
    solid([(s * x, y, z) for x, y, z in ((.1, .04, -2.3), (.1, .1, -2.3), (.1, .04, -2.74), (.1, .1, -2.74), (.66, .05, -2.44), (.66, .09, -2.44), (.66, .05, -2.76), (.66, .09, -2.76))], tiles, .008)
    solid([(s * x, y, z) for x, y, z in ((.52, .042, -2.395), (.52, .098, -2.395), (.52, .042, -2.765), (.52, .098, -2.765), (.67, .046, -2.43), (.67, .094, -2.43), (.67, .046, -2.765), (.67, .094, -2.765))], red, .004)
solid([(a * .032, y, z) for a in both for y, z in ((.1, -2.2), (.1, -2.72), (.62, -2.42), (.62, -2.74))], tiles, .008)
solid([(a * .036, y, z) for a in both for y, z in ((.5, -2.36), (.5, -2.735), (.63, -2.41), (.63, -2.745))], red, .004)
solid([(a * .032, y, z) for a in both for y, z in ((-.04, -2.25), (-.04, -2.72), (-.5, -2.44), (-.5, -2.74))], tiles, .008)
# The sail: long, slab-sided and square on top, set well forward.
rows = []
for y, w, f, b in ((.5, .19, 1.38, .0), (.6, .175, 1.32, .02), (1.06, .155, 1.22, .06), (1.1, .14, 1.18, .1)):
    rows.append([(w * abs(math.cos(q)) ** .45 * math.copysign(1, math.cos(q)), y, (f + b) / 2 + (f - b) / 2 * math.copysign(abs(math.sin(q)) ** .8, math.sin(q))) for q in (TAU * i / 26 for i in range(26))])
surface(rows, sailm)
rows = []
for y, k in ((.955, 1.012), (.96, 1.03), (1.005, 1.03), (1.01, 1.012)):
    w, f, b = .16 * k, 1.242 + .012 * k - .012, .052
    rows.append([(w * abs(math.cos(q)) ** .45 * math.copysign(1, math.cos(q)), y, (f + b) / 2 + (f - b) / 2 * k * math.copysign(abs(math.sin(q)) ** .8, math.sin(q))) for q in (TAU * i / 26 for i in range(26))])
surface(rows, red, caps=False)
for s in both:
    number(lambda a, b, h: (s * (.17 + h - b * .03), .78 + b, .72 - s * a), '636', .2, cream, .012)
    for i in range(4):
        box(s * .13, 1.02, 1.16 - i * .07, .06, .04, .045, glass, .003, yaw=s * .25)
box(0, 1.1, .96, .15, .014, .22, hole)
crewman(0, 1.12, .98, arms=((.05, -.15), (.05, -.15)))
badge(0, .572, -.3, .13, ring_=False)
hatch(0, .57, 1.72, .1, tiles)
hatch(0, .57, -.72, .1, tiles)
rail([(.12, .57, 1.5), (.12, .56, 1.9), (.1, .5, 2.3)], .12, steel, .007)
rail([(-.12, .57, 1.5), (-.12, .56, 1.9), (-.1, .5, 2.3)], .12, steel, .007)
wire([(0, 1.08, 1.22), (0, .42, 2.5)], .006, dark, 4)
# Four launch cells for Kalibr behind the sail.
CELLS = [(x, z) for z in (-.12, -.44) for x in (.1, -.1)]
box(0, .585, -.28, .46, .03, .72, sailm, .01)
for x, z in CELLS:
    cyl((x, .59, z), (x, .608, z), .092, steel, n=18, bevel=.005)
    cyl((x, .608, z), (x, .611, z), .07, hole, n=18)
    cyl((x, .56, z), (x, .612, z), .05, red, .02, n=12)
for i, (x, z) in enumerate(CELLS):
    out = 1 if x > 0 else -1
    bone('lid%d' % i, (x + out * .09, .618, z), 'body')
    cyl((x, .61, z), (x, .634, z), .082, tiles, .074, n=18, bevel=.005)
    box(x + out * .085, .622, z, .03, .022, .07, steel, .003)
    bone('body')
    mark(1, i, x, .66, z, aim=(0, 1, 0))
for i, (x, y) in enumerate(((.13, .17), (-.13, .17), (.2, 0), (-.2, 0))):
    mark(0, i, x, y - .1, 3.08)
bone('mast', (0, 1.1, .5), 'body')
cyl((.03, .8, .62), (.03, 1.5, .62), .02, steel, n=8)
box(.03, 1.52, .63, .045, .07, .07, dark, .008)
cyl((.03, 1.525, .662), (.03, 1.525, .672), .02, glass, n=8)
cyl((-.04, .8, .46), (-.04, 1.4, .46), .026, dark, n=8)
box(-.04, 1.43, .46, .22, .055, .03, steel, .006)
cyl((.03, .8, .3), (.03, 1.34, .3), .034, dark, n=10)
ball(.03, 1.36, .3, .042, .05, .042, plain, 10, 6)
cyl((-.03, .8, .18), (-.03, 1.7, .16), .008, dark, .004, n=5)
bone('prop0', (0, .06, -2.98), 'body')
cyl((0, .06, -2.93), (0, .06, -3.1), .07, steel, .025, n=12)
for q in range(7):
    with placed(0, .06, -3.0, roll=q * TAU / 7):
        solid([(a, y, b) for a, y, b in ((-.03, .05, -.02), (.03, .05, .02), (.03, .33, -.04), (.12, .29, .02), (-.028, .05, -.012), (.032, .05, .028), (.032, .33, -.032), (.122, .29, .028))], yellow)
finish('kc-kilo', scale=1.06)
