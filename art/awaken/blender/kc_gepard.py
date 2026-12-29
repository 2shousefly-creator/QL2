"""Gepard 3.9, the guided missile frigate: a long slim hull, one block of
sloping superstructure under the dome of its radar, a rapid gun on the bow,
the Palma mount behind it and eight missile tubes amidships that look ahead."""
from kc_fleet import *
from hulls import *

grey_ = material('warship', 0x5c676b, .5, wear=.35, dust=0, grime=.45, edge=.01, noise_scale=6, plates=(.42, .008), under=(0x39454b, .3))
pale = material('upper', 0x77858a, .5, wear=.3, dust=0, grime=.4, edge=.01, noise_scale=6, plates=(.36, .008))
deckm = material('deck', 0x4d3a33, .8, wear=.25, dust=0, grime=.45, noise_scale=6, plates=(.42, .01))
keel = material('keel', 0x8a1f16, .6, wear=.3, dust=0, grime=.45, noise_scale=5)
dome = material('dome', 0xc9cdc6, .5, wear=.2, dust=0, grime=.3, noise_scale=6)
bone('body')
S = [(-3.0, .52, .5, .44, .06, -.1), (-2.2, .6, .5, .52, .04, -.3), (-.8, .66, .52, .56, .04, -.36), (.4, .64, .58, .5, .06, -.36),
     (1.4, .53, .68, .33, .12, -.32), (2.2, .34, .8, .16, .22, -.22), (2.8, .13, .92, .035, .42, .0), (3.12, .015, 1.0, .004, .7, .4)]
hull(S, grey_, keel, deckm, .04, foot=dark)


def flank(z, t):
    for a, b in zip(S, S[1:]):
        if a[0] <= z <= b[0]:
            k = (z - a[0]) / (b[0] - a[0])
            w, y, cw, cy = (a[i] + (b[i] - a[i]) * k for i in (1, 2, 3, 4))
            return cw + (w - cw) * t, cy + (y - cy) * t


for s in both:
    # A red stripe leans across the bow, the number behind it.
    solid([(s * (flank(z, t)[0] + o), flank(z, t)[1], z) for z, t in ((1.62, .3), (1.86, .3), (1.86, .96), (2.1, .96)) for o in (0, .014)], red, .003)
    solid([(s * (flank(z, t)[0] + o), flank(z, t)[1], z) for z, t in ((1.94, .3), (2.0, .3), (2.18, .96), (2.24, .96)) for o in (0, .014)], cream, .003)
    number(lambda a, b, h: (s * (flank(1.16 - s * a, .66 + b * 1.6)[0] + .012 + h), flank(1.16 - s * a, .66 + b * 1.6)[1], 1.16 - s * a), '011', .22, cream)
    solid([(s * (flank(z, t)[0] + o), flank(z, t)[1], z) for z in (-2.9, -2.1) for t in (.6, .72) for o in (0, .012)], red, .003)
    for z in (-1.6, -1.2, -.8, -.4, .0, .4):
        cyl((s * flank(z, .62)[0], flank(z, .62)[1], z), (s * (flank(z, .62)[0] + .012), flank(z, .62)[1], z), .028, glass, n=10)
    solid([(s * (flank(z, t)[0] + o), flank(z, t)[1], z) for z, t in ((2.5, .5), (2.62, .5), (2.5, .74), (2.62, .74)) for o in (0, .03)], dark, .004)
    rail([(s * .5, .5, -2.96), (s * .57, .5, -2.3), (s * .6, .51, -1.7)], .11, steel, .008)
    rail([(s * .5, .69, 1.5), (s * .33, .8, 2.2), (s * .13, .92, 2.78)], .11, steel, .008)
    bone('prop0' if s < 0 else 'prop1', (s * .28, -.2, -2.98), 'body')
    cyl((s * .28, -.2, -2.86), (s * .28, -.2, -3.04), .045, steel, .028, n=10)
    for q in range(5):
        with placed(s * .28, -.2, -2.99, roll=q * TAU / 5):
            box(0, .085, 0, .065, .12, .012, yellow, yaw=.5)
    bone('body')
    solid([(s * .28 + d, y, z) for d in (-.016, .016) for y, z in ((.08, -2.9), (.08, -3.06), (-.3, -2.98), (-.3, -3.08))], dark)
# Breakwater, capstans and chain on the bow.
slab([(.02, .8, 2.12), (.36, .75, 1.92), (.02, .89, 2.09), (.34, .85, 1.9), (.02, .8, 2.08), (.36, .75, 1.88)], pale, .005)
for s in both:
    cyl((s * .1, .84, 2.36), (s * .1, .92, 2.36), .035, steel, .028, n=10)
# Superstructure in one sloped block with the bridge on top.
slab([(.44, .56, .98), (.58, .54, .66), (.6, .52, -.36), (.52, .52, -.5), (.34, .98, .74), (.46, .98, .56), (.48, .98, -.34), (.42, .98, -.44)], pale, .014)
slab([(.3, .96, .66), (.43, .96, .5), (.44, .96, -.06), (.34, .96, -.16), (.24, 1.24, .5), (.35, 1.24, .4), (.36, 1.24, -.06), (.28, 1.24, -.12)], pale, .012)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.02, 1.1, .61), (.27, 1.1, .6), (.02, 1.19, .555), (.245, 1.19, .545), (.02, 1.1, .625), (.27, 1.1, .615), (.02, 1.19, .57), (.245, 1.19, .56))], glass, .002)
    solid([(s * a, y, z) for a, y, z in ((.29, 1.1, .585), (.4, 1.1, .47), (.262, 1.19, .53), (.375, 1.19, .425), (.3, 1.1, .6), (.415, 1.1, .48), (.272, 1.19, .545), (.39, 1.19, .435))], glass, .002)
    solid([(s * a, y, z) for a, y, z in ((.5, .72, .62), (.545, .72, -.34), (.47, .84, .58), (.515, .84, -.34), (.525, .72, .62), (.565, .72, -.34), (.495, .84, .58), (.535, .84, -.34))], red, .003)
    # Bridge wings, lifeboat canisters, decoy launchers.
    solid([(s * a, y, z) for a, y, z in ((.36, 1.0, .4), (.56, 1.01, .36), (.36, 1.0, .1), (.56, 1.01, .1), (.36, 1.04, .4), (.56, 1.05, .36), (.36, 1.04, .1), (.56, 1.05, .1))], pale, .005)
    for z in (-.1, -.26):
        cyl((s * .5, 1.02, z - .06), (s * .5, 1.02, z + .06), .05, dome, n=10, bevel=.008)
    with placed(s * .42, 1.3, -.02, yaw=s * .8):
        box(0, 0, 0, .12, .09, .12, dark, .01)
        for q in (-.03, .03):
            cyl((q, .01, .06), (q, .01, .068), .02, hole, n=8)
# The dome of the main radar on its tower, a raked mast before it.
slab([(.2, 1.22, .28), (.22, 1.22, -.1), (.13, 1.62, .16), (.14, 1.62, -.06)], pale, .01)
ball(0, 1.8, .05, .24, .25, .24, dome, 22, 14)
cyl((0, 1.6, .05), (0, 1.66, .05), .19, dark, n=20)
surface([[(r * math.cos(TAU * i / 22), 1.72 + h, .05 + r * math.sin(TAU * i / 22)) for i in range(22)] for r, h in ((.232, -.02), (.24, -.018), (.245, .018), (.238, .02))], red, caps=False)
cyl((0, 2.04, .05), (0, 2.2, .05), .012, steel, n=6)
solid([(s * a, y, z) for s in both for a, y, z in ((.09, .98, -.28), (.09, .98, -.44), (.03, 1.9, -.42), (.03, 1.9, -.5))], pale, .008)
for y, w in ((1.4, .5), (1.62, .38), (1.8, .26)):
    box(0, y, -.42, w, .02, .03, steel, .004)
    for s in both:
        cyl((s * w * .46, y, -.42), (s * w * .46, y + .08, -.42), .012, dark, n=6)
bone('dish', (0, 1.92, -.46), 'body')
cyl((0, 1.88, -.46), (0, 1.94, -.46), .035, dark, n=10)
box(0, 2.0, -.46, .5, .12, .03, dark, .006)
for i in range(5):
    box(-.2 + i * .1, 2.0, -.44, .012, .12, .02, steel)
bone('body')
aerial(0, .3, 1.24, -.1, .8, 'body')
pennant(1, 0, 1.86, -.52, .5, .3)
# Funnel amidships and hangar-less stern with its landing deck.
slab([(.24, .52, -1.34), (.27, .52, -1.86), (.17, .98, -1.44), (.19, .98, -1.84)], pale, .014)
for s in both:
    cyl((s * .08, .96, -1.64), (s * .08, 1.04, -1.68), .06, dark, n=12)
    cyl((s * .08, 1.039, -1.68), (s * .08, 1.043, -1.681), .048, hole, n=12)
    solid([(s * a, y, z) for a, y, z in ((.235, .74, -1.42), (.255, .74, -1.82), (.21, .86, -1.45), (.23, .86, -1.82), (.25, .74, -1.42), (.27, .74, -1.82), (.225, .86, -1.45), (.245, .86, -1.82))], red, .003)
    box(s * .44, .6, -1.7, .12, .14, .3, pale, .01)
cylinder_pad = pad_deck(-2.46, .475, .4, cream, cream)
badge(0, 1.245, .16, .1, ring_=False)
# Kh-35 tubes in two banks of four, tipped up and looking ahead past the mast.
for i, s in enumerate((1, -1)):
    for j in range(4):
        x, y = .27 + (j % 2) * .135, .6 + (j // 2) * .135
        a, b = Vector((s * x, y, -1.34)), Vector((s * (x + .07), y + .42, -.42))
        o = (b - a).normalized()
        cyl(tuple(a), tuple(b), .058, plain, n=14)
        for t in (.08, .34, .66, .9):
            c = a.lerp(b, t)
            cyl(tuple(c - o * .014), tuple(c + o * .014), .066, dark, n=14)
        cyl(tuple(b), tuple(b + o * .02), .064, red, .05, n=14)
        cyl(tuple(b + o * .018), tuple(b + o * .022), .046, hole, n=12)
        mark(0, 2 * j + i, *(b + o * .03), aim=o)
    for z, h in ((-1.2, .58), (-.62, .82)):
        solid([(s * a, y, z + d) for a in (.2, .5) for y in (.5, h) for d in (-.03, .03)], dark, .006)
    solid([(s * a, y, z) for a in (.18, .24, .49, .52) for y, z in ((.5, -1.34), (.5, -.5), (.54, -1.34), (.54, -.5))], plain, .006)
# 76 mm gun in its faceted cupola.
bone('ring1', (0, .74, 1.5), 'body')
cyl((0, .66, 1.5), (0, .76, 1.5), .24, dark, n=24)
slab([(.14, .76, 1.74), (.21, .76, 1.56), (.21, .76, 1.32), (.13, .76, 1.22), (.09, 1.04, 1.62), (.14, 1.06, 1.5), (.14, 1.06, 1.32), (.09, 1.04, 1.26)], pale, .014)
box(0, 1.065, 1.4, .16, .012, .16, red, .003)
bone('tilt1', (0, .92, 1.62), 'ring1')
box(0, .92, 1.64, .1, .12, .1, dark, .016)
bone('pipe1-0', (0, .92, 1.68), 'tilt1', k=.14)
cyl((0, .92, 1.66), (0, .92, 1.84), .045, plain, .036, n=14)
cyl((0, .92, 1.84), (0, .92, 2.3), .026, dark, .023, n=12)
cyl((0, .92, 2.27), (0, .92, 2.34), .034, dark, n=12)
cyl((0, .92, 2.339), (0, .92, 2.342), .018, hole, n=10)
mark(1, 0, 0, .92, 2.35)
# Palma: two six-barrelled cannons and a ball of optics between missiles.
bone('ring2', (0, .98, .84), 'body')
cyl((0, .8, .84), (0, .98, .84), .17, pale, .15, n=20)
cyl((0, .97, .84), (0, 1.02, .84), .15, dark, n=20)
box(0, 1.06, .82, .16, .1, .18, pale, .014)
bone('tilt2', (0, 1.14, .84), 'ring2')
ball(0, 1.2, .84, .085, .09, .085, dome, 16, 10)
cyl((0, 1.2, .91), (0, 1.2, .935), .045, glass, n=12)
for i, s in enumerate((1, -1)):
    box(s * .15, 1.12, .8, .1, .13, .2, pale, .012)
    box(s * .15, 1.19, .8, .105, .014, .16, red, .003)
    for q in range(6):
        a = TAU * q / 6
        cyl((s * .15 + .026 * math.cos(a), 1.12 + .026 * math.sin(a), .88), (s * .15 + .026 * math.cos(a), 1.12 + .026 * math.sin(a), 1.12), .009, dark, n=6)
    for z in (.94, 1.06):
        cyl((s * .15, 1.12, z), (s * .15, 1.12, z + .02), .042, dark, n=12)
    mark(2, i, s * .15, 1.12, 1.13)
finish('kc-gepard', scale=1.04)
