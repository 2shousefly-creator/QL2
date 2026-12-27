"""Neptune, the guided missile frigate. Sides that lean inwards, a bow that
cuts below the waves, a tower of radar faces, and missiles wherever there is
room: in the deck, on the roof and on a launcher of their own."""
from kit import state
state['clean'] = True
from ld_fleet import *
from hulls import *

keel = material('keel', 0x1f4f86, .6, wear=.2, dust=0, grime=.4, noise_scale=5)
deckm = material('deck', 0x5f6b77, .7, wear=.25, dust=0, grime=.4, noise_scale=6, plates=(.42, .012))
bone('body')
S = [(-4.3, .84, .84, 1.0, .14, -.06), (-3.4, 1.0, .84, 1.2, .12, -.34), (-2.0, 1.11, .84, 1.31, .1, -.44), (-.4, 1.13, .84, 1.34, .1, -.46), (1.1, 1.04, .86, 1.26, .1, -.46),
     (2.3, .78, .9, 1.0, .12, -.42), (3.2, .44, .95, .64, .14, -.34), (3.9, .13, 1.0, .3, .16, -.24)]
hull(S, hull_, keel, deckm, .07, foot=graphite)


def flank(z, t):
    """Point on the side of the hull, `t` of the way up from the chine."""
    for a, b in zip(S, S[1:]):
        if a[0] <= z <= b[0]:
            k = (z - a[0]) / (b[0] - a[0])
            w, y, cw, cy = (a[i] + (b[i] - a[i]) * k for i in (1, 2, 3, 4))
            return cw + (w - cw) * t, cy + (y - cy) * t


def plate(s, z0, z1, t0, t1, mat, lift=.016, cut=.0):
    """Flush panel on the side, its lower corners cut."""
    solid([(s * (flank(z, t)[0] + o), flank(z, t)[1] + o * .2, z) for z, t in ((z0, t1), (z1, t1), (z0 + cut, t0), (z1 - cut, t0), (z0, t0 + (t1 - t0) * .4), (z1, t0 + (t1 - t0) * .4)) for o in (0, lift)], mat, .004)


def array(x, y, z, yaw, pitch, r):
    """Fixed radar face in a dark frame with two lines of light."""
    with placed(x, y, z, yaw=yaw, pitch=pitch):
        cyl((0, 0, -.04), (0, 0, .035), r * 1.12, graphite, r * 1.04, n=8)
        cyl((0, 0, .033), (0, 0, .045), r * .92, cobalt, n=8)
        for k in (.4, .8):
            surface([[(r * q * math.sin(TAU * i / 8), r * q * math.cos(TAU * i / 8), .045 + d) for i in range(8)] for q, d in ((k, 0), (k + .06, 0), (k + .06, .006), (k, .006), (k, 0))], glow, caps=False)


def trident(put, k, mat, lift=.012):
    """Three prongs on a bar. `put` maps flat coordinates onto a face."""
    def bar(points):
        solid([put(a * k, b * k, h) for a, b in points for h in (0, lift)], mat)
    bar([(-.11, -1), (.11, -1), (.11, .1), (-.11, .1)])
    bar([(-.72, -.12), (.72, -.12), (.72, .12), (-.72, .12)])
    bar([(-.11, .1), (.11, .1), (.11, .75), (-.11, .75)])
    bar([(-.26, .62), (.26, .62), (0, 1.15)])
    for s in both:
        bar([(s * .72, .0), (s * .5, .0), (s * .72, .62), (s * .5, .62)])
        bar([(s * .84, .5), (s * .36, .5), (s * .66, 1.0)])


# The bow leans back from a foot that runs under the waves.
solid([(s * a, y, z) for s in both for a, y, z in ((.13, 1.0, 3.9), (.252, .395, 3.9), (.012, .98, 4.3), (.012, .4, 4.72))], hull_, .01)
solid([(s * a, y, z) for s in both for a, y, z in ((.252, .396, 3.9), (.3, .16, 3.9), (.013, .4, 4.72), (.013, .14, 4.88))], graphite)
solid([(s * a, y, z) for s in both for a, y, z in ((.3, .16, 3.9), (.02, -.24, 3.9), (.013, .14, 4.88), (.013, -.1, 4.76))], keel)
solid([(s * a, y, z) for s in both for a, y, z in ((.02, .99, 4.12), (.024, .74, 4.44), (.03, .42, 4.66), (.012, 1.01, 4.33), (.012, .72, 4.54), (.012, .4, 4.76))], cobalt, .004)
for s in both:
    wire([(s * (flank(z, .3)[0] + .012), flank(z, .3)[1], z) for z in (-4.26, -3.4, -2.0, -.4, 1.1, 2.3, 3.2, 3.88)] + [(s * .03, .41, 4.7)], .019, glow, 4)
    number(lambda a, b, h: (s * (flank(3.18 - s * a, .68 + b * 1.4)[0] + .012 + h), flank(3.18 - s * a, .68 + b * 1.4)[1], 3.18 - s * a), '314', .34, cobalt)
    trident(lambda a, b, h: (s * (flank(-3.75 - s * a, .68 + b * 1.2)[0] + .012 + h), flank(-3.75 - s * a, .68 + b * 1.2)[1], -3.75 - s * a), .2, cobalt)
    # Doors of the boats, armour over the magazines, cobalt between them.
    plate(s, -.95, -.05, .42, .94, cobalt, .02, .1)
    plate(s, -1.75, -1.05, .42, .94, grey, .02, .08)
    plate(s, .05, .75, .42, .94, grey, .02, .08)
    for i in range(3):
        plate(s, -3.12 + i * .44, -2.72 + i * .44, .4, .96, hull_, .045, .05)
        plate(s, .95 + i * .42, 1.33 + i * .42, .4, .96, hull_, .045, .05)
    box(s * (flank(-.5, .68)[0] + .03), flank(-.5, .68)[1], -.5, .012, .03, .5, glow, roll=s * .28)
    solid([(s * (flank(z, t)[0] + o), flank(z, t)[1], z) for z in (3.62, 3.78) for t in (.5, .72) for o in (0, .02)], graphite, .004)
    rail([(s * .8, .84, -4.24), (s * .97, .84, -3.45)], .14, steel)
    rail([(s * .72, .91, 2.42), (s * .42, .95, 3.2), (s * .13, 1.0, 3.86)], .13, steel)
    lightbar(s * .38, .97, 3.36, .14, yaw=s * 1.15)
    for i, x in enumerate((.32, .76)):
        n = (0 if s < 0 else 2) + i
        bone(f'prop{n}', (s * x, -.22, -4.1 + i * .4), 'body')
        cyl((s * x, -.22, -4.0 + i * .4), (s * x, -.22, -4.16 + i * .4), .06, steel, .03, n=10)
        for q in range(5):
            with placed(s * x, -.22, -4.1 + i * .4, roll=q * TAU / 5):
                box(0, .1, 0, .08, .15, .014, steel, yaw=.5)
        bone('body')
    solid([(s * .32 + d, y, z) for d in (-.025, .025) for y, z in ((.1, -4.2), (.1, -4.4), (-.4, -4.24), (-.4, -4.38))], graphite)
    # Cells beside the second gun house and along the edges of the deck aft.
    cells(s * .84, .785, .92, 2, 4, .155, hull_, cobalt, graphite, glow)
    cells(s * .9, .77, -2.58, 1, 7, .19, hull_, cobalt, graphite, glow)
pad_deck(-3.74, .775, .42, hull_, glow)
slab([(.02, .9, 3.02), (.42, .9, 2.8), (.02, 1.03, 2.99), (.4, 1.01, 2.78), (.02, .9, 2.95), (.42, .9, 2.73)], hull_, .006)
# First storey grows out of the hull and leans in with it.
slab([(.72, .74, .24), (1.09, .74, -.1), (1.09, .74, -1.34), (.8, .74, -1.62), (.56, 1.36, .0), (.92, 1.36, -.24), (.92, 1.36, -1.26), (.66, 1.36, -1.5)], hull_, .022)
# Bridge storey, a band of glass around it, and its brow.
slab([(.44, 1.34, -.05), (.7, 1.34, -.28), (.68, 1.34, -.68), (.5, 1.34, -.84), (.38, 1.88, -.12), (.6, 1.88, -.31), (.58, 1.88, -.64), (.44, 1.88, -.76)], hull_, .016)
slab([(.42, 1.6, -.075), (.665, 1.6, -.29), (.655, 1.6, -.5), (.4, 1.77, -.09), (.638, 1.77, -.3), (.63, 1.77, -.5)], visor, .003)
slab([(.42, 1.84, -.07), (.68, 1.84, -.29), (.64, 1.84, -.68), (.48, 1.84, -.8), (.36, 1.98, -.12), (.58, 1.98, -.31), (.56, 1.98, -.64), (.42, 1.98, -.74)], cobalt, .012)
# Tower of the arrays, all of one piece.
slab([(.32, 1.96, -.12), (.47, 1.96, -.26), (.47, 1.96, -.54), (.32, 1.96, -.68), (.19, 3.02, -.24), (.27, 3.02, -.31), (.27, 3.02, -.47), (.19, 3.02, -.54)], hull_, .016)
array(0, 2.4, -.165, 0, -.115, .24)
array(0, 2.56, -.6, math.pi, -.13, .2)
for s in both:
    array(s * .39, 2.4, -.4, s * math.pi / 2, -.185, .24)
    wire([(s * .575, 1.376, .012), (s * .935, 1.376, -.24), (s * .935, 1.376, -1.27), (s * .675, 1.376, -1.52)], .014, glow, 4)
    # Storm doors and vents on the first storey.
    solid([(s * a, y, z) for a, y, z in ((1.045, .9, -.24), (.96, 1.24, -.3), (1.045, .9, -.6), (.96, 1.24, -.6), (1.062, .905, -.24), (.977, 1.245, -.3), (1.062, .905, -.6), (.977, 1.245, -.6))], grey, .004)
    for i in range(4):
        solid([(s * a, y + i * .075, z) for a, y in ((1.03 - i * .019, .94), (1.017 - i * .019, .985), (1.046 - i * .019, .94), (1.033 - i * .019, .985)) for z in (-.76, -1.2)], graphite, .003)
    # Four anti-ship missiles in their canisters, pointing over the side.
    with placed(s * .84, 1.36, -.6, yaw=s * math.pi / 2):
        for z in (-.2, .16):
            solid([(a, y, z + d) for a in (-.17, .17) for y, d in ((0, -.05), (0, .05), (.07 + (z + .2) * .5, -.04), (.07 + (z + .2) * .5, .04))], graphite, .006)
        for i in both:
            for j in (0, 1):
                a = Vector((i * .085, .14 + j * .165, -.3 + j * -.05))
                b = a + Vector((0, .3, .62))
                f = lambda t: tuple(a + (b - a) * t)
                cyl(f(0), f(1), .076, hull_, n=8)
                cyl(f(.94), f(1.03), .084, cobalt, n=8)
                cyl(f(1.028), f(1.034), .06, hole, n=8)
                cyl(f(-.03), f(.05), .084, graphite, n=8)
                cyl(f(.46), f(.52), .083, graphite, n=8)
    # Wings of the bridge with a close-in gun on each.
    solid([(s * a, y, z) for a, y, z in ((.5, 1.86, -.2), (1.12, 1.88, -.28), (.5, 1.86, -.6), (1.12, 1.88, -.54), (.5, 1.97, -.22), (1.08, 1.96, -.3), (.5, 1.97, -.58), (1.08, 1.96, -.52))], hull_, .012)
    solid([(s * a, y, z) for a, y, z in ((.56, 1.5, -.36), (.62, 1.5, -.5), (1.0, 1.88, -.36), (1.0, 1.88, -.46), (.62, 1.88, -.36), (.62, 1.88, -.46))], graphite, .008)
    ciws(s * .93, 1.96, -.41, s * .5, .92, hull_, graphite, steel, glow)
    # Stacks lean out on either side of the launcher.
    solid([(s * a, y, z) for a, y, z in ((.5, 1.34, -.9), (.86, 1.34, -.92), (.5, 1.34, -1.36), (.86, 1.34, -1.3), (.58, 1.82, -1.04), (.88, 1.8, -1.04), (.58, 1.78, -1.4), (.88, 1.76, -1.38))], hull_, .014)
    solid([(s * a, y, z) for a, y, z in ((.575, 1.76, -1.03), (.89, 1.74, -1.03), (.575, 1.72, -1.4), (.89, 1.7, -1.38), (.61, 1.95, -1.1), (.87, 1.93, -1.1), (.61, 1.9, -1.42), (.87, 1.88, -1.4))], graphite, .012)
    for i in range(3):
        box(s * .742, 1.94 - i * .017, -1.16 - i * .1, .2, .012, .05, hot, pitch=.16, roll=s * -.07)
    solid([(s * a, y, z) for a, y, z in ((.866, 1.42, -.98), (.876, 1.68, -1.06), (.866, 1.42, -1.26), (.876, 1.68, -1.32), (.882, 1.42, -.98), (.892, 1.68, -1.06), (.882, 1.42, -1.26), (.892, 1.68, -1.32))], cobalt, .003)
    aerial(0 if s < 0 else 1, s * .5, 1.98, -.66, 1.0)
    # Yards with domes and lights.
    solid([(s * a, y, z) for a, y, z in ((.2, 2.84, -.33), (.2, 2.92, -.33), (.2, 2.84, -.45), (.2, 2.92, -.45), (.74, 2.94, -.36), (.74, 2.98, -.36), (.74, 2.94, -.42), (.74, 2.98, -.42))], graphite, .006)
    cyl((s * .52, 2.94, -.39), (s * .52, 3.0, -.39), .04, steel, n=8)
    ball(s * .52, 3.07, -.39, .09, .09, .09, hull_, 14, 8)
    box(s * .74, 3.0, -.39, .045, .06, .05, amber if s > 0 else blue)
    box(s * .4, 2.83, -.39, .06, .09, .06, hull_, .008)
# Collar of the tower and the long range radar that turns on it.
slab([(.2, 3.0, -.22), (.29, 3.0, -.3), (.29, 3.0, -.48), (.2, 3.0, -.56), (.17, 3.1, -.26), (.24, 3.1, -.32), (.24, 3.1, -.46), (.17, 3.1, -.52)], graphite, .01)
bone('dish', (0, 3.14, -.39), 'body')
cyl((0, 3.08, -.39), (0, 3.24, -.39), .09, steel, .07, n=12)
slab([(.2, 3.18, -.32), (.2, 3.18, -.5), (.12, 3.3, -.34), (.12, 3.3, -.5)], hull_, .01)
slab([(.6, 3.24, -.26), (.66, 3.4, -.27), (.58, 3.56, -.33), (.56, 3.24, -.36), (.62, 3.4, -.38), (.54, 3.54, -.42)], graphite, .012)
slab([(.55, 3.27, -.25), (.6, 3.4, -.258), (.54, 3.53, -.312), (.55, 3.27, -.27), (.6, 3.4, -.28), (.54, 3.53, -.33)], cobalt, .003)
for y, z in ((3.33, -.25), (3.4, -.256), (3.47, -.284)):
    box(0, y, z, 1.08, .012, .012, glow)
bone('body')
# Pedestal of the launcher, high enough to look over everything.
Z = -1.42
slab([(.36, 1.34, -.94), (.4, 1.34, -1.5), (.3, 1.98, -1.14), (.3, 1.98, -1.64)], hull_, .016)
box(0, 1.6, -1.562, .3, .3, .02, cobalt, .003, pitch=.2)
cyl((0, 1.93, Z), (0, 2.02, Z), .46, graphite, n=28)
surface([[(k * math.sin(TAU * i / 28), 2.02 + d, Z + k * math.cos(TAU * i / 28)) for i in range(28)] for k, d in ((.4, 0), (.44, 0), (.44, .008), (.4, .008), (.4, 0))], glow, caps=False)
bone('ring', (0, 2.02, Z), 'body')
cyl((0, 2.02, Z), (0, 2.1, Z), .36, grey, .32, n=26)
for s in both:
    solid([(s * a, y, Z + d) for a, y, d in ((.09, 2.09, -.2), (.09, 2.09, .2), (.09, 2.52, -.08), (.09, 2.52, .1), (.14, 2.09, -.18), (.14, 2.09, .18), (.14, 2.5, -.07), (.14, 2.5, .09))], hull_, .008)
box(0, 2.18, Z - .12, .18, .16, .18, graphite, .012)
bone('rack', (0, 2.4, Z), 'ring')
cyl((-.24, 2.4, Z), (.24, 2.4, Z), .07, steel, n=14)
for s in both:
    # A bank of nine cells in an armoured box with a chamfered shell.
    solid([(s * .41 + q * x, y, Z + d) for q in both for d in (-.48, .46) for x, y in ((.26, 2.24), (.26, 2.56), (.2, 2.16), (.2, 2.64))], hull_, .012)
    solid([(s * .41 + q * x, y, Z + d) for q in both for d in (.4, .5) for x, y in ((.282, 2.23), (.282, 2.57), (.215, 2.135), (.215, 2.665))], graphite, .008)
    box(s * .41, 2.4, Z - .49, .4, .36, .03, graphite, .006)
    box(s * .673, 2.4, Z - .04, .01, .1, .66, cobalt, .003)
    box(s * .41, 2.644, Z - .04, .2, .012, .64, cobalt, .003)
    for q in both:
        wire([(s * .41 + q * .23, 2.612, Z - .46), (s * .41 + q * .23, 2.612, Z + .4)], .009, glow, 4)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            x, y = s * .41 + i * .145, 2.4 + j * .14
            cyl((x, y, Z + .495), (x, y, Z + .515), .061, steel, n=12)
            cyl((x, y, Z + .514), (x, y, Z + .517), .052, hole, n=12)
            cyl((x, y, Z + .46), (x, y, Z + .54), .036, hull_, .006, n=9)
# Eye of the launcher between the banks.
cyl((0, 2.54, Z - .06), (0, 2.54, Z + .12), .1, graphite, .13, n=16)
cyl((0, 2.54, Z + .118), (0, 2.54, Z + .126), .11, cobalt, n=16)
cyl((0, 2.54, Z + .124), (0, 2.54, Z + .134), .04, glow, n=12)
bone('body')
# Three faceted houses with two long guns each; the last one looks astern.
for i, (z, y, d) in enumerate(((2.2, .9, 1), (.86, 1.24, 1), (-2.45, .8, -1))):
    bone('body')
    f = lambda q: z + d * q
    if i == 1:
        slab([(.44, .76, z + .62), (.64, .76, z + .3), (.64, .76, z - .5), (.38, y, z + .5), (.56, y, z + .24), (.56, y, z - .5)], hull_, .014)
        for q in both:
            wire([(q * .4, y - .06, z + .535), (q * .585, y - .06, z + .25), (q * .585, y - .06, z - .5)], .012, glow, 4)
    cyl((0, y - .16, z), (0, y + .03, z), .56, graphite, n=28)
    bone(f'turret{i}', (0, y, z), 'body', k=0 if d > 0 else round(math.pi, 5))
    slab([(.2, y + .03, f(.74)), (.6, y + .03, f(.3)), (.62, y + .03, f(-.5)), (.38, y + .03, f(-.74)), (.24, y + .15, f(.8)), (.7, y + .15, f(.28)), (.72, y + .15, f(-.52)), (.42, y + .15, f(-.8)),
          (.14, y + .4, f(.34)), (.4, y + .5, f(.06)), (.42, y + .5, f(-.38)), (.26, y + .46, f(-.58))], hull_, .016)
    for q in both:
        # Cobalt cheeks and the line where the facets meet.
        solid([(q * a, h, f(c)) for a, h, c in ((.68, y + .19, .22), (.7, y + .19, -.44), (.49, y + .42, .08), (.5, y + .42, -.34), (.7, y + .2, .22), (.72, y + .2, -.44), (.51, y + .43, .08), (.52, y + .43, -.34))], cobalt, .003)
        wire([(q * .25, y + .15, f(.815)), (q * .715, y + .15, f(.285)), (q * .735, y + .15, f(-.52))], .012, glow, 4)
    solid([(q * a, h, f(c)) for q in both for a, h, c in ((.33, y + .515, .02), (.34, y + .515, -.34), (.33, y + .49, .02), (.34, y + .49, -.34))], grey, .004)
    trident(lambda a, b, h: (a * d, y + .515 + h, f(-.17 + b)), .17, cobalt, .008)
    vent(0, y + .485, f(-.47), .34, .1, 3)
    bone(f'gun{i}', (0, y + .26, f(.42)), f'turret{i}')
    for n, q in enumerate(both):
        # The left gun of a house stays its left gun when it looks astern.
        x = q * .24 * d
        bone(f'gun{i}')
        solid([(x + p * a, h, f(c)) for p in both for a, h, c in ((.13, y + .13, .42), (.13, y + .4, .26), (.08, y + .16, .92), (.08, y + .36, .9))], graphite, .01)
        bone(f'barrel{2 * i + n}', (x, y + .26, f(.6)), f'gun{i}', k=.36 * d)
        cyl((x, y + .26, f(.8)), (x, y + .26, f(1.24)), .1, hull_, .086, n=8)
        cyl((x, y + .26, f(1.2)), (x, y + .26, f(1.82)), .06, graphite, .052, n=14)
        cyl((x, y + .26, f(1.02)), (x, y + .26, f(1.12)), .108, cobalt, .104, n=8)
        for t in (1.28, 1.36, 1.44):
            cyl((x, y + .26, f(t)), (x, y + .26, f(t + .035)), .08, blue, n=12)
        cyl((x, y + .26, f(1.68)), (x, y + .26, f(1.84)), .084, graphite, n=8)
        cyl((x, y + .26, f(1.838)), (x, y + .26, f(1.842)), .046, hole, n=10)
finish('ld-neptune', scale=1.12)
