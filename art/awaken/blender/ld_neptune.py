"""Neptune, the guided missile frigate. A long blade of a hull between two
outriggers carries a deck in the shape of an arrowhead: fields of launch cells
on its wings, a tower of radar faces above them, three gun houses in line. The
dark deck with its white edge tells it from every other ship of the fleet."""
from kit import state
state['clean'] = True
from ld_fleet import *
from hulls import *

keel = material('keel', 0x1f4f86, .6, wear=.2, dust=0, grime=.4, noise_scale=5)
navy = material('navy', 0x1d3a66, .62, wear=.25, bare=0x6d86a8, dust=0, grime=.35, noise_scale=6, plates=(.5, .012))
bone('body')
S = [(-4.9, .95, .97, 1.04, .15, -.1), (-3.6, 1.1, .97, 1.2, .12, -.42), (-1.5, 1.14, .97, 1.26, .1, -.52), (.8, 1.12, .97, 1.24, .1, -.52), (2.3, 1.04, 1.0, 1.16, .12, -.48),
     (3.5, .84, 1.06, .98, .14, -.4), (4.5, .48, 1.13, .64, .17, -.32), (5.3, .13, 1.2, .3, .2, -.22)]
hull(S, hull_, keel, navy, .03, foot=graphite)


def flank(z, t):
    """Point on the side of the hull, `t` of the way up from the chine."""
    for a, b in zip(S, S[1:]):
        if a[0] <= z <= b[0]:
            k = (z - a[0]) / (b[0] - a[0])
            w, y, cw, cy = (a[i] + (b[i] - a[i]) * k for i in (1, 2, 3, 4))
            return cw + (w - cw) * t, cy + (y - cy) * t


def diamond(x, y, z, yaw, pitch, r):
    """Radar face standing on its corner, with two lines of light."""
    with placed(x, y, z, yaw=yaw, pitch=pitch):
        cyl((0, 0, -.05), (0, 0, .035), r * 1.14, graphite, r * 1.05, n=4)
        cyl((0, 0, .033), (0, 0, .046), r * .93, cobalt, n=4)
        for k in (.38, .76):
            surface([[(r * q * math.sin(TAU * i / 4), r * q * math.cos(TAU * i / 4), .046 + d) for i in range(4)] for q, d in ((k, 0), (k + .08, 0), (k + .08, .006), (k, .006), (k, 0))], glow, caps=False)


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
solid([(s * a, y, z) for s in both for a, y, z in ((.13, 1.2, 5.3), (.248, .5, 5.3), (.012, 1.18, 5.62), (.012, .48, 6.02))], hull_, .01)
solid([(s * a, y, z) for s in both for a, y, z in ((.248, .502, 5.3), (.3, .2, 5.3), (.013, .48, 6.02), (.013, .18, 6.16))], graphite)
solid([(s * a, y, z) for s in both for a, y, z in ((.3, .2, 5.3), (.02, -.22, 5.3), (.013, .18, 6.16), (.013, -.08, 6.04))], keel)
solid([(s * a, y, z) for s in both for a, y, z in ((.02, 1.19, 5.44), (.026, .9, 5.72), (.032, .5, 5.95), (.012, 1.21, 5.65), (.012, .88, 5.84), (.012, .48, 6.06))], cobalt, .004)
W, SPAN = 1.95, 2.28
for s in both:
    # Outriggers, sharp in front and cut off square behind.
    def pod(rows, mat, bevel=0):
        solid([(s * (W + q * a), y, z) for q in both for a, y, z in rows], mat, bevel)
    pod([(.26, .78, -4.72), (.3, .78, -3.0), (.3, .78, -.5), (.2, .78, .75), (.02, .78, 1.5), (.29, .36, -4.74), (.335, .36, -3.0), (.335, .36, -.5), (.23, .36, .85), (.012, .36, 1.86)], hull_, .012)
    pod([(.29, .365, -4.74), (.335, .365, -3.0), (.335, .365, -.5), (.23, .365, .85), (.012, .365, 1.86), (.31, .13, -4.72), (.36, .13, -3.0), (.36, .13, -.5), (.24, .13, .9), (.012, .13, 1.98)], graphite)
    pod([(.31, .13, -4.72), (.36, .13, -3.0), (.36, .13, -.5), (.24, .13, .9), (.012, .13, 1.98), (.02, -.3, -4.5), (.02, -.36, -.5), (.012, -.1, 1.7)], keel)
    wire([(s * (W + a), .5, z) for a, z in ((.29, -4.7), (.33, -3.0), (.33, -.5), (.235, .8), (.02, 1.77))], .02, glow, 4)
    # The wing: a white rim around the dark deck.
    solid([(s * x, y, z) for x, y, z in ((1.0, .7, 2.5), (SPAN - .06, .7, .36), (SPAN - .06, .7, -4.62), (1.0, .7, -4.8), (1.0, .985, 2.62), (SPAN, .985, .42), (SPAN, .985, -4.66), (1.0, .985, -4.84), (1.0, .85, 2.72), (SPAN + .06, .85, .44), (SPAN + .06, .85, -4.7), (1.0, .85, -4.9))], hull_, .014)
    solid([(s * x, y, z) for x, y, z in ((1.0, .97, 2.38), (SPAN - .12, .97, .36), (SPAN - .12, .97, -4.54), (1.0, .97, -4.72), (1.0, 1.0, 2.38), (SPAN - .12, 1.0, .36), (SPAN - .12, 1.0, -4.54), (1.0, 1.0, -4.72))], navy, .004)
    # Its leading edge glows.
    wire([(s * 1.06, .86, 2.66), (s * (SPAN + .065), .86, .45), (s * (SPAN + .065), .86, -4.7)], .022, glow, 4)
    for a, b in ((.3, -.75), (-1.0, -2.05), (-2.3, -3.35)):
        solid([(s * (SPAN + o), y, z) for z in (a, b) for y, o in ((.9, .03), (.9, .055), (.79, .05), (.79, .075))], cobalt, .003)
    # Doors and the trident on the outer side of the outrigger.
    for a, b, mat in ((-.4, -1.1, grey), (-1.2, -1.9, cobalt), (-2.0, -2.7, grey)):
        solid([(s * (W + x + o), y, z) for z in (a, b) for y, x in ((.7, .305), (.44, .328)) for o in (0, .018)], mat, .003)
    trident(lambda a, b, h: (s * (W + .305 + .012 + h - b * .08), .575 + b, -3.65 - s * a), .15, cobalt)
    # Bow: the number, the anchor and the light line.
    wire([(s * (flank(z, .3)[0] + .012), flank(z, .3)[1], z) for z in (2.75, 3.5, 4.5, 5.28)] + [(s * .032, .5, 6.0)], .02, glow, 4)
    number(lambda a, b, h: (s * (flank(4.02 - s * a, .7 + b * 1.15)[0] + .012 + h), flank(4.02 - s * a, .7 + b * 1.15)[1], 4.02 - s * a), '314', .42, cobalt)
    solid([(s * (flank(z, t)[0] + o), flank(z, t)[1], z) for z in (4.92, 5.12) for t in (.5, .72) for o in (0, .022)], graphite, .004)
    # White rim of the foredeck.
    wire([(s * (flank(z, 1)[0] - .02), flank(z, 1)[1] + .01, z) for z in (2.5, 3.5, 4.5, 5.28)], .032, hull_, 6)
    rail([(s * .74, 1.09, 3.75), (s * .44, 1.14, 4.55), (s * .13, 1.2, 5.26)], .14, steel)
    rail([(s * .3, .98, -4.84), (s * .9, .98, -4.84)], .15, steel)
    rail([(s * 1.2, .98, -4.8), (s * 2.2, .98, -4.68)], .15, steel)
    lightbar(s * .42, 1.16, 4.6, .16, yaw=s * 1.15)
    for i, x in enumerate((.34, .8)):
        n = (0 if s < 0 else 2) + i
        bone(f'prop{n}', (s * x, -.24, -4.7 + i * .3), 'body')
        cyl((s * x, -.24, -4.6 + i * .3), (s * x, -.24, -4.78 + i * .3), .07, steel, .035, n=10)
        for q in range(5):
            with placed(s * x, -.24, -4.7 + i * .3, roll=q * TAU / 5):
                box(0, .11, 0, .09, .17, .016, steel, yaw=.5)
        bone('body')
    solid([(s * .34 + d, y, z) for d in (-.028, .028) for y, z in ((.1, -4.8), (.1, -5.0), (-.42, -4.84), (-.42, -4.98))], graphite)
    # The fields of launch cells fill the wings.
    cells(s * 1.68, .995, -.98, 4, 9, .205, hull_, cobalt, graphite, glow)
    # A landing pad on either wing, further aft.
    surface([[(s * 1.66 + q * math.sin(TAU * i / 24), 1.0 + d, -3.86 + q * math.cos(TAU * i / 24)) for i in range(24)] for q, d in ((.43, 0), (.49, 0), (.49, .007), (.43, .007), (.43, 0))], glow, caps=False)
    for q in both:
        box(s * 1.66 + q * .15, 1.004, -3.86, .07, .01, .5, hull_)
    box(s * 1.66, 1.004, -3.86, .3, .01, .07, hull_)
    # Four anti-ship missiles in their canisters, pointing over the side.
    with placed(s * 1.62, .98, -2.72, yaw=s * math.pi / 2):
        for z in (-.26, .2):
            solid([(a, y, z + d) for a in (-.22, .22) for y, d in ((0, -.06), (0, .06), (.09 + (z + .26) * .5, -.05), (.09 + (z + .26) * .5, .05))], graphite, .006)
        for i in both:
            for j in (0, 1):
                a = Vector((i * .11, .18 + j * .21, -.4 + j * -.06))
                b = a + Vector((0, .37, .8))
                f = lambda t: tuple(a + (b - a) * t)
                cyl(f(0), f(1), .098, hull_, n=8)
                cyl(f(.94), f(1.03), .108, cobalt, n=8)
                cyl(f(1.028), f(1.034), .078, hole, n=8)
                cyl(f(-.03), f(.05), .108, graphite, n=8)
                cyl(f(.46), f(.52), .107, graphite, n=8)
    # Close-in guns on the shoulders of the wings.
    cyl((s * 1.52, .98, .86), (s * 1.52, 1.12, .86), .3, hull_, .25, n=8)
    ciws(s * 1.52, 1.11, .86, s * .35, 1.25, hull_, graphite, steel, glow)
slab([(.02, 1.06, 4.28), (.5, 1.06, 4.0), (.02, 1.24, 4.24), (.47, 1.22, 3.97), (.02, 1.06, 4.19), (.5, 1.06, 3.92)], hull_, .006)
# First storey: an armoured wedge between the fields of cells.
slab([(.72, .95, .7), (1.14, .95, .34), (1.14, .95, -1.1), (.9, .95, -1.4), (.56, 1.72, .36), (.92, 1.72, .08), (.92, 1.72, -1.0), (.72, 1.72, -1.24)], hull_, .024)
# Bridge storey, a band of glass around it, and its brow.
slab([(.48, 1.7, .3), (.8, 1.7, .02), (.78, 1.7, -.6), (.58, 1.7, -.82), (.4, 2.32, .18), (.68, 2.32, -.04), (.66, 2.32, -.56), (.5, 2.32, -.72)], hull_, .018)
slab([(.45, 2.0, .265), (.755, 2.0, -.005), (.745, 2.0, -.36), (.425, 2.2, .235), (.72, 2.2, -.03), (.71, 2.2, -.36)], visor, .003)
slab([(.46, 2.28, .26), (.77, 2.28, -.01), (.72, 2.28, -.6), (.54, 2.28, -.76), (.38, 2.45, .18), (.65, 2.45, -.04), (.63, 2.45, -.56), (.46, 2.45, -.68)], cobalt, .014)
# Tower of the arrays, all of one piece and far above everything else.
slab([(.4, 2.42, .12), (.58, 2.42, -.06), (.58, 2.42, -.46), (.4, 2.42, -.64), (.18, 3.9, -.14), (.26, 3.9, -.2), (.26, 3.9, -.36), (.18, 3.9, -.42)], hull_, .018)
diamond(0, 2.98, .04, 0, -.17, .36)
diamond(0, 3.02, -.55, math.pi, -.145, .32)
for s in both:
    diamond(s * .475, 2.96, -.27, s * math.pi / 2, -.21, .34)
    wire([(s * .575, 1.738, .375), (s * .935, 1.738, .09), (s * .935, 1.738, -1.0), (s * .735, 1.738, -1.255)], .018, glow, 4)
    solid([(s * a, y, z) for a, y, z in ((1.09, 1.1, .1), (.98, 1.5, .02), (1.09, 1.1, -.3), (.98, 1.5, -.3), (1.11, 1.105, .1), (1.0, 1.505, .02), (1.11, 1.105, -.3), (1.0, 1.505, -.3))], cobalt, .004)
    for i in range(5):
        solid([(s * a, y + i * .085, z) for a, y in ((1.08 - i * .023, 1.12), (1.066 - i * .023, 1.17), (1.098 - i * .023, 1.12), (1.084 - i * .023, 1.17)) for z in (-.5, -.98)], graphite, .003)
    # Wings of the bridge.
    solid([(s * a, y, z) for a, y, z in ((.56, 2.28, .04), (1.24, 2.3, -.1), (.56, 2.28, -.42), (1.24, 2.3, -.36), (.56, 2.4, .02), (1.2, 2.38, -.12), (.56, 2.4, -.4), (1.2, 2.38, -.34))], hull_, .012)
    solid([(s * a, y, z) for a, y, z in ((1.19, 2.36, -.11), (1.19, 2.36, -.35), (1.22, 2.5, -.11), (1.22, 2.5, -.35), (1.22, 2.36, -.1), (1.22, 2.36, -.36), (1.25, 2.5, -.1), (1.25, 2.5, -.36))], cobalt, .003)
    solid([(s * a, y, z) for a, y, z in ((.7, 1.9, -.16), (.74, 1.9, -.32), (1.12, 2.3, -.16), (1.12, 2.3, -.3), (.76, 2.3, -.16), (.76, 2.3, -.3))], graphite, .008)
    cyl((s * .98, 2.38, -.22), (s * .98, 2.54, -.22), .045, grey, n=8)
    ball(s * .98, 2.62, -.22, .115, .115, .115, hull_, 14, 8)
    # Stacks lean out on either side of the launcher.
    solid([(s * a, y, z) for a, y, z in ((.5, 1.7, -.7), (.94, 1.7, -.72), (.56, 1.7, -1.22), (.94, 1.7, -1.1), (.62, 2.24, -.86), (1.0, 2.2, -.86), (.62, 2.18, -1.28), (1.0, 2.15, -1.24))], hull_, .016)
    solid([(s * a, y, z) for a, y, z in ((.61, 2.16, -.85), (1.01, 2.12, -.85), (.61, 2.1, -1.28), (1.01, 2.07, -1.25), (.66, 2.4, -.94), (.99, 2.36, -.94), (.66, 2.33, -1.31), (.99, 2.3, -1.28))], graphite, .014)
    for i in range(3):
        box(s * .826, 2.385 - i * .02, -1.0 - i * .115, .23, .014, .06, hot, pitch=.17, roll=s * -.1)
    aerial(0 if s < 0 else 1, s * .56, 2.45, -.62, 1.2)
    # Two yards with domes and lights.
    for y, w, r in ((3.5, .92, .1), (3.76, .62, .0)):
        solid([(s * a, h, z) for a, h, z in ((.18, y, -.2), (.18, y + .1, -.2), (.18, y, -.36), (.18, y + .1, -.36), (w, y + .13, -.24), (w, y + .17, -.24), (w, y + .13, -.32), (w, y + .17, -.32))], graphite, .006)
        box(s * w, y + .19, -.28, .055, .07, .06, amber if s > 0 else blue)
        if r:
            cyl((s * .64, y + .12, -.28), (s * .64, y + .19, -.28), .045, steel, n=8)
            ball(s * .64, y + .27, -.28, r, r, r, hull_, 14, 8)
# The long range radar turns on top of the tower.
slab([(.19, 3.88, -.12), (.28, 3.88, -.19), (.28, 3.88, -.37), (.19, 3.88, -.44), (.16, 4.0, -.16), (.23, 4.0, -.22), (.23, 4.0, -.34), (.16, 4.0, -.4)], graphite, .01)
bone('dish', (0, 4.04, -.28), 'body')
cyl((0, 3.98, -.28), (0, 4.16, -.28), .11, steel, .08, n=12)
slab([(.24, 4.1, -.2), (.24, 4.1, -.4), (.14, 4.24, -.22), (.14, 4.24, -.4)], hull_, .01)
slab([(.84, 4.18, -.12), (.92, 4.37, -.13), (.8, 4.56, -.2), (.78, 4.18, -.24), (.86, 4.37, -.26), (.74, 4.54, -.31)], graphite, .014)
slab([(.77, 4.22, -.11), (.84, 4.37, -.118), (.74, 4.52, -.18), (.77, 4.22, -.13), (.84, 4.37, -.14), (.74, 4.52, -.2)], cobalt, .003)
for y, z in ((4.29, -.11), (4.37, -.116), (4.45, -.146)):
    box(0, y, z, 1.5, .015, .015, glow)
bone('body')
# Pedestal of the launcher, high enough to look over everything but the tower.
Z, Y, L = -1.86, 2.36, 1.35
slab([(.5, .95, -1.3), (.56, .95, -2.3), (.4, 2.3, -1.44), (.4, 2.3, -2.24)], hull_, .018)
box(0, 1.6, -2.262, .44, .5, .02, cobalt, .003, pitch=.045)
cyl((0, 2.26, Z), (0, Y, Z), .6, graphite, n=28)
surface([[(k * math.sin(TAU * i / 28), Y + d, Z + k * math.cos(TAU * i / 28)) for i in range(28)] for k, d in ((.52, 0), (.57, 0), (.57, .01), (.52, .01), (.52, 0))], glow, caps=False)
bone('ring', (0, Y, Z), 'body')
cyl((0, Y, Z), (0, Y + .11, Z), .48, grey, .43, n=26)
u, v = lambda h: Y + h * L, lambda d: Z + d * L
for s in both:
    solid([(s * a * L, u(y), v(d)) for a, y, d in ((.09, .07, -.2), (.09, .07, .2), (.09, .5, -.08), (.09, .5, .1), (.14, .07, -.18), (.14, .07, .18), (.14, .48, -.07), (.14, .48, .09))], hull_, .01)
box(0, u(.16), v(-.12), .24, .22, .24, graphite, .014)
bone('rack', (0, u(.38), Z), 'ring')
cyl((-.24 * L, u(.38), Z), (.24 * L, u(.38), Z), .09, steel, n=14)
for s in both:
    # A bank of nine cells in an armoured box with a chamfered shell.
    solid([((s * .41 + q * x) * L, u(y), v(d)) for q in both for d in (-.48, .46) for x, y in ((.26, .22), (.26, .54), (.2, .14), (.2, .62))], hull_, .014)
    solid([((s * .41 + q * x) * L, u(y), v(d)) for q in both for d in (.4, .5) for x, y in ((.282, .21), (.282, .55), (.215, .115), (.215, .645))], graphite, .01)
    box(s * .41 * L, u(.38), v(-.49), .4 * L, .36 * L, .035, graphite, .006)
    box(s * .673 * L, u(.38), v(-.04), .014, .13, .66 * L, cobalt, .003)
    box(s * .41 * L, u(.624), v(-.04), .2 * L, .014, .64 * L, cobalt, .003)
    for q in both:
        wire([((s * .41 + q * .23) * L, u(.592), v(-.46)), ((s * .41 + q * .23) * L, u(.592), v(.4))], .012, glow, 4)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            x, y = (s * .41 + i * .145) * L, u(.38 + j * .14)
            cyl((x, y, v(.495)), (x, y, v(.515)), .061 * L, steel, n=12)
            cyl((x, y, v(.514)), (x, y, v(.517)), .052 * L, hole, n=12)
            cyl((x, y, v(.46)), (x, y, v(.54)), .036 * L, hull_, .006, n=9)
# Eye of the launcher between the banks.
cyl((0, u(.52), v(-.06)), (0, u(.52), v(.12)), .13, graphite, .17, n=16)
cyl((0, u(.52), v(.118)), (0, u(.52), v(.126)), .145, cobalt, n=16)
cyl((0, u(.52), v(.124)), (0, u(.52), v(.134)), .054, glow, n=12)
bone('body')
# Three faceted houses with two long guns each; the last one looks astern.
K = 1.2
for i, (z, y, d) in enumerate(((3.2, 1.1, 1), (1.62, 1.62, 1), (-3.3, 1.02, -1))):
    bone('body')
    f = lambda q: z + d * q * K
    g = lambda h: y + h * K
    if i == 1:
        slab([(.56, .96, z + .8), (.84, .96, z + .42), (.84, .96, z - .7), (.48, y - .02, z + .62), (.7, y - .02, z + .3), (.7, y - .02, z - .7)], hull_, .018)
        for q in both:
            wire([(q * .5, y - .08, z + .66), (q * .73, y - .08, z + .32), (q * .73, y - .08, z - .7)], .016, glow, 4)
    cyl((0, y - .18, z), (0, g(.03), z), .56 * K, graphite, n=28)
    bone(f'turret{i}', (0, y, z), 'body', k=0 if d > 0 else round(math.pi, 5))
    slab([(a * K, g(h), f(c)) for a, h, c in ((.2, .03, .74), (.6, .03, .3), (.62, .03, -.5), (.38, .03, -.74), (.24, .15, .8), (.7, .15, .28), (.72, .15, -.52), (.42, .15, -.8),
          (.14, .4, .34), (.4, .5, .06), (.42, .5, -.38), (.26, .46, -.58))], hull_, .018)
    for q in both:
        # Cobalt cheeks and the line where the facets meet.
        solid([(q * a * K, g(h), f(c)) for a, h, c in ((.68, .19, .22), (.7, .19, -.44), (.49, .42, .08), (.5, .42, -.34), (.7, .2, .22), (.72, .2, -.44), (.51, .43, .08), (.52, .43, -.34))], cobalt, .003)
        wire([(q * a * K, g(.15), f(c)) for a, c in ((.25, .815), (.715, .285), (.735, -.52))], .014, glow, 4)
    solid([(q * a * K, g(h), f(c)) for q in both for a, h, c in ((.33, .515, .02), (.34, .515, -.34), (.33, .49, .02), (.34, .49, -.34))], navy, .004)
    trident(lambda a, b, h: (a * d, g(.515) + h, f(-.17) + d * b), .2, hull_, .01)
    vent(0, g(.485), f(-.47), .4, .12, 3)
    bone(f'gun{i}', (0, g(.26), f(.42)), f'turret{i}')
    for n, q in enumerate(both):
        # The left gun of a house stays its left gun when it looks astern.
        x = q * .24 * d
        bone(f'gun{i}')
        solid([((x + p * a) * K, g(h), f(c)) for p in both for a, h, c in ((.13, .13, .42), (.13, .4, .26), (.08, .16, .92), (.08, .36, .9))], graphite, .01)
        bone(f'barrel{2 * i + n}', (x * K, g(.26), f(.6)), f'gun{i}', k=.42 * d)
        cyl((x * K, g(.26), f(.8)), (x * K, g(.26), f(1.24)), .1 * K, hull_, .086 * K, n=8)
        cyl((x * K, g(.26), f(1.2)), (x * K, g(.26), f(1.82)), .06 * K, graphite, .052 * K, n=14)
        cyl((x * K, g(.26), f(1.02)), (x * K, g(.26), f(1.12)), .108 * K, cobalt, .104 * K, n=8)
        for t in (1.28, 1.36, 1.44):
            cyl((x * K, g(.26), f(t)), (x * K, g(.26), f(t + .035)), .08 * K, blue, n=12)
        cyl((x * K, g(.26), f(1.68)), (x * K, g(.26), f(1.84)), .084 * K, graphite, n=8)
        cyl((x * K, g(.26), f(1.838)), (x * K, g(.26), f(1.842)), .046 * K, hole, n=10)
finish('ld-neptune')
