"""The commandos' fast boat: a knife of a hull with a deep V, a low wheelhouse
with raked glass and a flat stern deck with mines on rails."""
from kc_fleet import *
from hulls import *

side_ = material('side', 0x3d4a50, .55, wear=.5, dust=.05, camo=0x1f2a33, camo2=0x59645e, camo_scale=1.5, grime=.4, edge=.01, noise_scale=6)
deckm = material('deck', 0x33393a, .85, wear=.4, dust=.1, grime=.5, noise_scale=8, plates=(.4, .008))
keel = material('keel', 0x7a2018, .6, wear=.4, dust=0, grime=.5, noise_scale=6)
bone('body')
S = [(-1.72, .52, .3, .45, .02, -.14), (-1.1, .56, .3, .47, .02, -.18), (-.4, .58, .33, .46, .04, -.22), (.3, .55, .38, .4, .07, -.24),
     (.95, .44, .45, .27, .14, -.22), (1.45, .25, .53, .12, .25, -.12), (1.86, .03, .62, .01, .44, .12)]
hull(S, side_, keel, deckm, .04, foot=dark)


def flank(z, t):
    for a, b in zip(S, S[1:]):
        if a[0] <= z <= b[0]:
            k = (z - a[0]) / (b[0] - a[0])
            w, y, cw, cy = (a[i] + (b[i] - a[i]) * k for i in (1, 2, 3, 4))
            return cw + (w - cw) * t, cy + (y - cy) * t


for s in both:
    # Rubber fender and slashes of red on both bows.
    wire([(s * (w + .015), y - .01, z) for z, w, y, *_ in S], .026, rubber, 6)
    for z0 in (.72, 1.0, 1.28):
        solid([(s * (flank(z, t)[0] + o), flank(z, t)[1], z) for z, t in ((z0, .3), (z0 + .16, .3), (z0 + .1, .9), (z0 + .26, .9)) for o in (0, .012)], red, .002)
    wire([(s * (flank(z, .3)[0] + .01), flank(z, .3)[1] - .02, z) for z in (-1.6, -.9, -.2, .5, 1.1)], .014, dark, 4)
    number(lambda a, b, h: (s * (flank(-.5 - s * a, .62 + b * 2)[0] + .012 + h), flank(-.5 - s * a, .62 + b * 2)[1], -.5 - s * a), '38', .16, cream)
    # Foredeck cleats, side deck rails, tie-down rings.
    cyl((s * .3, .5, 1.1), (s * .3, .56, 1.1), .025, steel, n=8)
    rail([(s * .47, .32, -1.66), (s * .52, .32, -1.2), (s * .53, .33, -.72)], .12, steel, .009)
    ringbuoy(s * .565, .42, -.82, .09, cream, red, roll=math.pi / 2)
# Bow ramp hatch and an anchor winch.
solid([(s * a, y, z) for s in both for a, y, z in ((.24, .48, .86), (.14, .53, 1.36), (.24, .505, .86), (.14, .555, 1.36))], plain, .006)
box(0, .56, 1.44, .12, .06, .1, dark, .01)
for y in (.52, .54):
    pass
# Low wheelhouse: raked glass that leans back, and a long cabin behind it.
slab([(.44, .36, .62), (.48, .34, -.5), (.4, .66, .34), (.44, .68, -.46), (.34, .72, .12), (.38, .74, -.44)], side_, .018)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.03, .5, .535), (.36, .49, .515), (.03, .665, .35), (.34, .655, .335), (.03, .505, .555), (.36, .495, .535), (.03, .675, .37), (.34, .665, .355))], glass, .003)
    solid([(s * a, y, z) for a, y, z in ((.452, .5, .4), (.422, .64, .28), (.462, .5, .02), (.432, .64, .02), (.468, .5, .4), (.438, .64, .28), (.478, .5, .02), (.448, .64, .02))], glass, .003)
    solid([(s * a, y, z) for a, y, z in ((.466, .5, -.06), (.436, .64, -.06), (.47, .5, -.4), (.444, .64, -.4), (.48, .5, -.06), (.45, .64, -.06), (.486, .5, -.4), (.458, .64, -.4))], dark, .003)
    solid([(s * a, y, z) for a, y, z in ((.468, .42, .5), (.488, .4, -.46), (.462, .46, .5), (.48, .45, -.46), (.48, .42, .5), (.5, .4, -.46), (.474, .46, .5), (.492, .45, -.46))], red, .003)
    wire([(s * .3, .75, .06), (s * .33, .79, .02), (s * .35, .79, -.4), (s * .35, .75, -.43)], .011, steel, 5)
box(0, .64, .44, .02, .02, .22, dark, pitch=.85)
hatch(-.2, .73, -.2, .1, plain)
badge(.18, .742, -.26, .085)
# Mast with radar bar, lamps and aerials.
for s in both:
    cyl((s * .22, .72, -.42), (s * .1, 1.02, -.5), .016, steel, n=6)
box(0, 1.02, -.5, .3, .025, .08, dark, .006)
cyl((.1, 1.03, -.5), (.1, 1.1, -.5), .05, cream, .045, n=14)
cyl((-.1, 1.03, -.5), (-.1, 1.15, -.5), .012, dark, n=6)
ball(-.1, 1.16, -.5, .02, .02, .02, ruby, 8, 5)
bone('dish', (0, 1.06, -.46), 'body')
cyl((0, 1.03, -.46), (0, 1.07, -.46), .025, dark, n=8)
box(0, 1.085, -.46, .34, .035, .04, cream, .008)
bone('body')
aerial(0, -.3, .74, -.44, .8, 'body')
pennant(1, .3, .74, -.44, .85, .26)
# Mines ride two rails to the stern and roll off the edge.
for s in both:
    for d in (-.1, .1):
        box(s * .22 + d, .32, -1.2, .02, .03, 1.02, steel)
    for z in (-1.6, -1.2, -.82):
        box(s * .22, .305, z, .26, .02, .04, dark)
for i, (x, z) in enumerate(((.22, -1.42), (-.22, -1.42), (.22, -1.0), (-.22, -1.0))):
    bone(f'charge{i}', (x, .44, z), 'body')
    ball(x, .45, z, .115, .115, .115, dark, 14, 9)
    cyl((x, .33, z), (x, .37, z), .07, plain, n=12)
    surface([[(x + r * math.cos(TAU * j / 14), .45 + h, z + r * math.sin(TAU * j / 14)) for j in range(14)] for r, h in ((.113, -.02), (.12, -.018), (.12, .018), (.113, .02))], red, caps=False)
    for o in ((0, 1, 0), (.75, .55, .3), (-.75, .55, .3), (.3, .55, -.75), (-.3, .55, -.75), (0, .5, .85)):
        o = Vector(o).normalized()
        c = Vector((x, .45, z))
        cyl(tuple(c + o * .1), tuple(c + o * .15), .014, steel, n=6)
bone('body')
box(0, .34, -1.72, .9, .06, .04, dark, .008)
# Twin water jets.
for i, s in enumerate(both):
    cyl((s * .22, .06, -1.68), (s * .22, .06, -1.84), .1, dark, n=16, bevel=.01)
    cyl((s * .22, .06, -1.838), (s * .22, .06, -1.844), .078, hole, n=14)
    for q in both:
        box(s * .22 + q * .1, .06, -1.88, .012, .16, .12, steel)
    box(s * .42, .24, -1.73, .08, .04, .02, ruby, .004)
# Heavy machine gun on the roof of the wheelhouse.
bone('turret', (0, .73, .02))
cyl((0, .72, .02), (0, .78, .02), .15, dark, .13, n=20)
cyl((0, .77, .02), (0, .88, .02), .05, plain, n=12)
for q in both:
    solid([(q * a, y, z) for a in (.055, .08) for y, z in ((.86, -.05), (.86, .08), (1.0, -.03), (1.0, .06))], plain, .006)
bone('gun', (0, .98, .02), 'turret')
box(0, .98, .02, .085, .1, .36, dark, .012)
box(0, 1.04, -.02, .06, .03, .24, steel, .006)
box(.12, .96, .04, .12, .13, .18, green, .012)
box(-.1, .99, .06, .07, .1, .16, plain, .012)
cyl((-.1, 1.0, .14), (-.1, 1.0, .15), .028, glass, n=10)
for q in both:
    solid([(q * a, y, z) for a, y, z in ((.05, .86, .2), (.25, .88, .15), (.24, 1.08, .13), (.05, 1.13, .16), (.05, .86, .215), (.25, .88, .165), (.24, 1.08, .145), (.05, 1.13, .175))], side_, .004)
bone('barrel0', (0, .985, .2), 'gun', k=.08)
cyl((0, .985, .16), (0, .985, .78), .021, dark, .018, n=10)
for i in range(6):
    cyl((0, .985, .22 + i * .045), (0, .985, .236 + i * .045), .036, dark, n=10)
cyl((0, .985, .77), (0, .985, .86), .024, dark, .036, n=11)
cyl((0, .985, .859), (0, .985, .862), .026, hole, n=10)
mark(0, 0, 0, .985, .87)
finish('kc-cb90', scale=1)
