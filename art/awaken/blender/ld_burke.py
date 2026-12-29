"""Arleigh Burke: a tall flared bow, a stepped block with four Aegis faces, a
mast that rakes aft, two broad stacks and launch cells flush with the deck."""
from kit import state
state['clean'] = True
from ld_fleet import *
from hulls import *

navy = material('navygrey', 0x93a1ae, .48, wear=.2, bare=0xc9d2d9, dust=0, grime=.4, edge=.008, noise_scale=6, plates=(.48, .008))
keel = material('keel', 0x1f4f86, .6, wear=.2, dust=0, grime=.4, noise_scale=5)
deckm = material('deck', 0x5f6c78, .7, wear=.25, dust=0, grime=.4, noise_scale=6, plates=(.42, .012))
bone('body')
S = [(-3.4, .5, .54, .46, .08, -.1), (-2.6, .56, .54, .52, .06, -.32), (-1.0, .6, .56, .53, .05, -.38), (.6, .6, .6, .48, .06, -.38),
     (1.7, .54, .72, .32, .1, -.34), (2.5, .4, .86, .17, .2, -.26), (3.1, .19, 1.0, .05, .4, -.02), (3.45, .02, 1.08, .006, .72, .4)]
hull(S, navy, keel, deckm, .035, foot=graphite)


def flank(z, t):
    for a, b in zip(S, S[1:]):
        if a[0] <= z <= b[0]:
            k = (z - a[0]) / (b[0] - a[0])
            w, y, cw, cy = (a[i] + (b[i] - a[i]) * k for i in (1, 2, 3, 4))
            return cw + (w - cw) * t, cy + (y - cy) * t


for s in both:
    wire([(s * (flank(z, .86)[0] + .008), flank(z, .86)[1], z) for z in (-3.3, -2.6, -1.0, .6, 1.7, 2.5, 3.05)], .012, hull_, 4)
    wire([(s * (flank(z, .74)[0] + .008), flank(z, .74)[1], z) for z in (-3.3, -2.6, -1.0, .6, 1.7, 2.5, 3.05)], .013, cobalt, 4)
    number(lambda a, b, h: (s * (flank(2.36 - s * a, .56 + b * 1.4)[0] + .012 + h), flank(2.36 - s * a, .56 + b * 1.4)[1], 2.36 - s * a), '51', .26, hull_)
    solid([(s * (flank(z, t)[0] + o), flank(z, t)[1], z) for z in (2.78, 2.92) for t in (.56, .74) for o in (0, .02)], graphite, .004)
    rail([(s * .48, .55, -3.36), (s * .54, .55, -2.4)], .1, steel, .008)
    rail([(s * .5, .74, 1.86), (s * .38, .88, 2.52), (s * .18, 1.01, 3.08)], .1, steel, .008)
    bone('prop0' if s < 0 else 'prop1', (s * .26, -.2, -3.3), 'body')
    cyl((s * .26, -.2, -3.18), (s * .26, -.2, -3.36), .045, steel, .028, n=10)
    for q in range(5):
        with placed(s * .26, -.2, -3.31, roll=q * TAU / 5):
            box(0, .085, 0, .065, .12, .012, steel, yaw=.5)
    bone('body')
    solid([(s * .26 + d, y, z) for d in (-.016, .016) for y, z in ((.06, -3.2), (.06, -3.38), (-.32, -3.28), (-.32, -3.4))], graphite)
solid([(s * a, y, z) for s in both for a, y, z in ((.02, .9, 2.46), (.4, .84, 2.26), (.02, .99, 2.43), (.38, .93, 2.24), (.02, .9, 2.42), (.4, .84, 2.22))], navy, .005)
# Launch cells let into the foredeck and the after deck.
CELLS = []
slab([(.3, .66, 1.5), (.3, .64, .98), (.29, .715, 1.49), (.29, .7, .99)], navy, .008)
for i in range(4):
    for j in range(3):
        x, z = -.21 + i * .14, 1.4 - j * .155
        y = .716 - (1.49 - z) * .03
        box(x, y, z, .12, .012, .135, grey if (i + j) % 2 else hull_, .003)
        box(x, y + .008, z + .05, .07, .006, .012, cobalt)
        CELLS.append((x, y, z))
for n, k in enumerate((0, 3, 5, 6, 9, 11)):
    mark(1, n, CELLS[k][0], CELLS[k][1] + .05, CELLS[k][2], aim=(0, 1, 0))
# Superstructure in steps.
slab([(.4, .58, .92), (.56, .58, .6), (.58, .58, -.5), (.32, .98, .78), (.47, .98, .5), (.49, .98, -.46)], navy, .014)
slab([(.3, .96, .72), (.45, .96, .48), (.46, .96, -.12), (.24, 1.3, .62), (.38, 1.3, .4), (.39, 1.3, -.08)], navy, .012)
for s in both:
    # Aegis: two octagons look ahead, two look astern.
    for x, y, z, yaw, r in ((.485, .8, .66, .75, .17), (.4, 1.12, -.12, 2.5, .14)):
        with placed(s * x, y, z, yaw=s * yaw, pitch=-.2):
            cyl((0, 0, -.03), (0, 0, .026), r, graphite, n=8)
            cyl((0, 0, .025), (0, 0, .036), r * .88, hull_, n=8)
            cyl((0, 0, .035), (0, 0, .042), r * .2, glow, n=8)
    # Bridge glass, wings, doors.
    solid([(s * a, y, z) for a, y, z in ((.02, 1.15, .678), (.26, 1.15, .672), (.02, 1.24, .652), (.25, 1.24, .644), (.02, 1.15, .694), (.27, 1.15, .688), (.02, 1.24, .668), (.258, 1.24, .66))], visor, .002)
    solid([(s * a, y, z) for a, y, z in ((.285, 1.15, .655), (.415, 1.15, .455), (.272, 1.24, .626), (.4, 1.24, .43), (.3, 1.15, .667), (.43, 1.15, .463), (.286, 1.24, .638), (.415, 1.24, .438))], visor, .002)
    solid([(s * a, y, z) for a, y, z in ((.38, .99, .4), (.58, 1.0, .36), (.38, .99, .14), (.58, 1.0, .16), (.38, 1.03, .4), (.58, 1.04, .36), (.38, 1.03, .14), (.58, 1.04, .16))], navy, .005)
    solid([(s * a, y, z) for a, y, z in ((.545, .68, .1), (.555, .68, -.4), (.515, .88, .1), (.525, .88, -.4), (.56, .68, .1), (.57, .68, -.4), (.53, .88, .1), (.54, .88, -.4))], cobalt, .002)
    tubes(s * .46, 1.05, .06, s, 3, 1.4)
box(0, 1.31, .3, .5, .02, .5, grey, .006)
emblem(0, 1.322, .34, .12)
# Mast leans aft, yards and a rotating array.
slab([(.09, 1.3, .16), (.11, 1.3, -.06), (.035, 2.14, -.2), (.04, 2.14, -.3)], navy, .01)
for y, w, z in ((1.62, .72, -.02), (1.84, .5, -.1), (2.0, .3, -.16)):
    box(0, y, z, w, .026, .045, graphite, .005)
    for s in both:
        cyl((s * w * .46, y, z), (s * w * .46, y + .09, z), .014, steel, n=6)
        box(s * w * .28, y + .03, z, .04, .05, .04, hull_, .005)
for s in both:
    aerial(0 if s > 0 else 1, s * .36, 1.3, .0, .8)
bone('dish', (0, 2.18, -.25), 'body')
cyl((0, 2.12, -.25), (0, 2.2, -.25), .04, steel, n=10)
slab([(.25, 2.2, -.21), (.25, 2.31, -.22), (.2, 2.19, -.29), (.2, 2.3, -.29)], hull_, .008)
box(0, 2.255, -.206, .44, .07, .01, glow, .002)
bone('body')
# Two stacks with cut corners.
for z, k in ((-.62, 1.0), (-1.42, .94)):
    slab([(.32 * k, .56, z + .34), (.42 * k, .56, z + .16), (.42 * k, .56, z - .3), (.2 * k, 1.28 * k, z + .1), (.27 * k, 1.28 * k, z + .02), (.27 * k, 1.24 * k, z - .28), (.24 * k, 1.22 * k, z - .32)], navy, .014)
    slab([(.2 * k, 1.27 * k, z + .08), (.25 * k, 1.27 * k, z + .0), (.25 * k, 1.23 * k, z - .28), (.18 * k, 1.36 * k, z + .02), (.21 * k, 1.36 * k, z - .02), (.21 * k, 1.32 * k, z - .28)], graphite, .008)
    for s in both:
        for q in (-.04, -.18):
            cyl((s * .09, 1.32 * k, z + q), (s * .09, 1.4 * k, z + q - .02), .045, carbon, n=10)
            cyl((s * .09, 1.399 * k, z + q - .02), (s * .09, 1.404 * k, z + q - .02), .032, hot, n=10)
        solid([(s * a * k, y * k, c) for a, y, c in ((.37, .76, z + .02), (.375, .76, z - .24), (.31, 1.02, z + .0), (.315, 1.02, z - .24), (.386, .76, z + .02), (.391, .76, z - .24), (.326, 1.025, z + .0), (.331, 1.025, z - .24))], cobalt, .002)
# Harpoon canisters between the stacks, boats at the sides.
for s in both:
    for j in range(2):
        y = .68 + j * .1
        a, b = Vector((-s * .3, y - .04, -1.02 - .09 * (s > 0))), Vector((s * .42, y + .18, -1.02 - .09 * (s > 0)))
        cyl(tuple(a), tuple(b), .045, hull_, n=10)
        cyl(tuple(b), tuple(b + (b - a).normalized() * .02), .05, cobalt, n=10)
    solid([(s * a, y, z) for a, y, z in ((.46, .72, .02), (.6, .72, -.04), (.46, .72, -.5), (.6, .72, -.48), (.5, .64, -.04), (.56, .64, -.44))], hazard, .01)
# Hangar block, close-in gun, after cells and the landing deck.
slab([(.46, .55, -1.86), (.48, .55, -2.3), (.4, .92, -1.9), (.41, .92, -2.28)], navy, .014)
for s in both:
    box(s * .21, .73, -2.3, .34, .3, .02, grey, .005)
    for i in range(4):
        box(s * .21, .63 + i * .07, -2.312, .32, .01, .008, graphite)
box(0, .9, -2.29, .8, .02, .02, glow)
ciws(0, .92, -2.04, math.pi, .66, hull_, graphite, steel, cobalt)
pad_deck(-2.84, .562, .42, hull_, glow)
# Torpedo tubes for ASROC sit in the after cells before the hangar.
box(0, .93, -1.96, .01, .001, .01, navy)
for i, x in enumerate((-.24, .24)):
    box(x, .926, -1.94, .16, .02, .09, hull_, .003)
    box(x, .938, -1.94, .1, .006, .012, cobalt)
    mark(2, i, x, .98, -1.94, aim=(0, 1, 0))
# 127 mm gun: a hexagonal house with sharp cheeks.
bone('turret', (0, .8, 1.98))
cyl((0, .74, 1.98), (0, .84, 1.98), .26, graphite, n=24)
slab([(.11, .84, 2.28), (.24, .84, 2.08), (.25, .84, 1.84), (.14, .84, 1.68), (.07, 1.02, 2.18), (.17, 1.1, 2.02), (.17, 1.1, 1.84), (.1, 1.08, 1.74)], navy, .014)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.235, .89, 2.02), (.24, .89, 1.88), (.185, 1.05, 2.0), (.187, 1.05, 1.88), (.248, .89, 2.02), (.253, .89, 1.88), (.198, 1.055, 2.0), (.2, 1.055, 1.88))], cobalt, .002)
box(0, 1.105, 1.92, .14, .014, .14, cobalt, .003)
bone('gun', (0, .97, 2.12), 'turret')
box(0, .97, 2.14, .11, .12, .12, graphite, .016)
bone('barrel0', (0, .97, 2.18), 'gun', k=.16)
cyl((0, .97, 2.16), (0, .97, 2.36), .05, hull_, .038, n=14)
cyl((0, .97, 2.35), (0, .97, 2.92), .028, graphite, .024, n=12)
cyl((0, .97, 2.88), (0, .97, 2.96), .036, graphite, n=12)
cyl((0, .97, 2.959), (0, .97, 2.962), .02, hole, n=10)
mark(0, 0, 0, .97, 2.98)
finish('ld-burke', scale=1.0)
