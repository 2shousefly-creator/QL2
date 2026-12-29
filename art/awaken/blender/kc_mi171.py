"""Mi-171, the armed transport helicopter: a fat glazed nose, two engines
ahead of the mast, five broad blades and rocket pods on outriggers."""
from kc_air import *

coat = material('coat', 0x4a5f33, .55, wear=.5, dust=.1, dust_top=.3, camo=0x6b4c2c, camo2=0x27301f, camo_scale=1.5, grime=.4, edge=.012, noise_scale=6, plates=(.42, .008))
bone('body')
# Round fuselage from the bulbous nose to the clamshell doors.
skinned([(1.98, 0, -.06, .1, .1), (1.93, 0, -.06, .25, .25), (1.8, 0, -.04, .37, .36), (1.55, 0, 0, .45, .45), (1.2, 0, .02, .48, .49), (.2, 0, .02, .48, .5), (-.6, 0, .03, .48, .49), (-.95, 0, .09, .42, .42), (-1.3, 0, .2, .28, .29), (-1.5, 0, .27, .2, .2)], coat, 24)
skinned([(-1.36, 0, .28, .2, .19), (-1.9, 0, .33, .145, .14), (-2.6, 0, .39, .1, .1), (-2.78, 0, .41, .085, .09)], coat, 16)
skinned([(1.62, 0, -.3, .24, .1), (1.2, 0, -.36, .34, .13), (0, 0, -.37, .36, .13), (-.6, 0, -.33, .34, .13), (-1.0, 0, -.16, .2, .1)], belly, 16)
# The glazed cockpit: a band of panes round the nose, chin windows below.
skinned([(1.95, 0, .1, .1, .08), (1.86, 0, .13, .27, .17), (1.7, 0, .17, .375, .22), (1.5, 0, .2, .43, .24), (1.34, 0, .21, .445, .24)], glass, 24)
for z, w, y, h in ((1.87, .27, .13, .175), (1.69, .385, .17, .225), (1.5, .44, .2, .25), (1.34, .455, .21, .25)):
    wire([(w * math.cos(q), y + h * math.sin(q), z) for q in (math.pi * (i / 14) for i in range(15))], .013, coat, 5)
for x in (-.3, -.14, .0, .14, .3):
    k = 1 - (x / .5) ** 2
    wire([(x * .55, .13 + .1 * k, 1.955 - abs(x) * .22), (x * 1.0, .22 + .12 * k, 1.8 - abs(x) * .25), (x * 1.12, .3 + .14 * k, 1.56 - abs(x) * .1), (x * 1.12, .32 + .14 * k, 1.35)], .011, coat, 5)
for s in both:
    ball(s * .2, -.2, 1.78, .13, .1, .13, glass, 12, 7)
    ball(s * .34, .0, 1.72, .075, .06, .05, lamp, 10, 6)
    # Round portholes along the cabin.
    for z in (.14, -.18, -.5):
        cyl((s * .455, .13, z), (s * .487, .135, z), .085, dark, n=16)
        cyl((s * .47, .13, z), (s * .491, .136, z), .066, glass, n=16)
    # Engines with dust filters like bulging eyes, exhausts to the side.
    skinned([(1.12, s * .2, .64, .13, .13), (.92, s * .2, .64, .165, .155), (.2, s * .21, .64, .17, .165), (-.3, s * .2, .6, .14, .14)], coat, 16)
    ball(s * .2, .64, 1.12, .125, .125, .15, dark, 14, 9)
    for i in range(3):
        cyl((s * .2, .64, 1.0 + i * .05), (s * .2, .64, 1.012 + i * .05), .14 - i * .01, steel, n=16)
    cyl((s * .3, .62, .3), (s * .47, .66, .18), .09, dark, .1, n=14)
    cyl((s * .468, .659, .182), (s * .474, .661, .177), .078, hole, n=14)
    # Outriggers carry two rocket pods a side.
    solid([(s * a, y, z) for a, y, z in ((.42, -.06, .42), (.42, .0, .4), (1.2, -.12, .32), (1.2, -.08, .3), (.42, -.06, .02), (.42, .0, .02), (1.2, -.12, .1), (1.2, -.08, .1))], coat, .008)
    wire([(s * .4, -.32, .22), (s * .92, -.12, .22)], .022, steel, 6)
    for x in (.74, 1.12):
        box(s * x, -.14, .2, .04, .1, .34, dark, .006)
        rocketpod(s * x, -.27, -.06, .12, .54, plain)
        for q in (.0, .4):
            cyl((s * x, -.27, q), (s * x, -.27, q + .025), .126, dark, n=14)
    # Red belt round the tail and the outer pods.
    cyl((s * 1.12, -.27, .22), (s * 1.12, -.27, .3), .125, red, n=14)
skinned([(-1.74, 0, .315, .167, .162), (-2.02, 0, .34, .14, .138)], red, 16)
skinned([(-1.76, 0, .4, .02, .09), (-1.98, 0, .42, .02, .07)], red, 6)
# Doghouse behind the engines, oil cooler fan and the mast.
skinned([(.78, 0, .68, .1, .1), (.5, 0, .74, .16, .14), (0, 0, .76, .17, .14), (-.5, 0, .66, .15, .13), (-1.1, 0, .5, .05, .06)], coat, 16)
cyl((0, .74, .84), (0, .75, .93), .11, dark, .1, n=16)
cyl((0, .7505, .925), (0, .7515, .935), .085, hole, n=16)
grille(0, .885, -.06, .22, .3, 5)
# Doors: the right one is shut, the left one slides back for the troops.
solid([(-a, y, z) for a, y in ((.478, -.22), (.5, .02), (.478, .3), (.49, -.22), (.514, .02), (.49, .3)) for z in (.42, .92)], plain, .006)
solid([(a, y, z) for a, y in ((.45, -.24), (.478, .02), (.45, .32), (.47, -.24), (.489, .02), (.47, .32)) for z in (.4, .94)], hole)
bone('door', (.5, .04, .67), 'body')
solid([(a, y, z) for a, y in ((.482, -.24), (.502, .02), (.482, .32), (.496, -.24), (.52, .02), (.496, .32)) for z in (.4, .94)], plain, .006)
box(.52, .08, .76, .01, .17, .17, glass, .01)
box(.524, -.04, .48, .012, .03, .09, dark)
bone('body')
wire([(.51, .335, .98), (.51, .335, -.2)], .012, dark, 5)
# Tail pylon, stabiliser and skid.
solid([(s * a, y, z) for s in both for a, y, z in ((.045, .36, -2.46), (.045, .42, -2.92), (.022, 1.12, -2.92), (.022, 1.12, -3.12))], coat, .01)
solid([(s * a, y, z) for s in both for a, y, z in ((.04, .78, -2.7), (.04, .78, -3.02), (.03, .96, -2.81), (.03, .96, -3.075))], red, .005)
wing([(.05, -2.36, .39, 1), (.05, -2.62, .39, 1), (.72, -2.42, .4, .6), (.72, -2.6, .4, .6)], .04, coat)
cyl((0, .33, -2.55), (0, .06, -2.75), .016, dark, n=6)
for s in both:
    with placed(s * .15, .36, -1.5, roll=s * 1.4):
        badge(0, 0, 0, .1)
aerial(0, .0, .9, -.4, .5, 'body')
wire([(0, .5, -.9), (0, .62, -2.5)], .006, dark, 4)
bone('gear', (0, -.4, 0), 'body')
for s in both:
    cyl((s * .34, -.3, -.42), (s * .62, -.66, -.44), .032, steel, n=8)
    cyl((s * .4, -.02, -.4), (s * .62, -.62, -.44), .024, steel, n=7)
    turned(s * .68, -.68, -.44, [(-.055, .07), (-.06, .13), (.06, .13), (.055, .07)], rubber, 16)
    turned(s * .68, -.68, -.44, [(-.05, .004), (-.05, .075), (.05, .075), (.05, .004)], plain, 12)
    turned(s * .05, -.7, 1.4, [(-.035, .05), (-.035, .1), (.035, .1), (.035, .05)], rubber, 14)
cyl((0, -.38, 1.36), (0, -.7, 1.4), .03, steel, n=8)
# Heavy machine gun in each doorway.
for side, s in (('', 1), ('R', -1)):
    bone(f'ring1{side}', (s * .5, -.16, .67), 'body')
    cyl((s * .5, -.3, .67), (s * .5, -.16, .67), .03, dark, n=8)
    bone(f'tilt1{side}', (s * .5, -.12, .67), f'ring1{side}')
    with placed(s * .5, -.12, .67):
        box(0, 0, .02, .07, .085, .3, dark, .01)
        box(.08, -.02, .02, .08, .11, .15, green, .01)
        cyl((0, .005, .16), (0, .005, .66), .017, dark, n=8)
        for i in range(5):
            cyl((0, .005, .19 + i * .045), (0, .005, .205 + i * .045), .031, dark, n=9)
        cyl((0, .005, .65), (0, .005, .72), .025, dark, .018, n=9)
    mark(1, 0 if s > 0 else 1, s * .5, -.115, 1.4)
bone('body')
for i, (x, q) in enumerate(((.74, .05), (-.74, .05), (1.12, -.05), (-1.12, -.05))):
    mark(0, i, x, -.27 + q, .5)
mainrotor('rotor0', 0, .98, .1, 2.12, 5, .11, hub=.13)
bone('rotor1', (.1, 1.08, -3.0), 'body', k=1)
cyl((.0, 1.08, -3.0), (.13, 1.08, -3.0), .034, steel, n=8)
for i in range(3):
    a = i * TAU / 3
    o, w = Vector((0, math.cos(a), math.sin(a))), Vector((0, -math.sin(a), math.cos(a))) * .045
    c = Vector((.12, 1.08, -3.0))
    solid([tuple(c + o * d + w * t + Vector((h, 0, 0))) for d in (.06, .48) for t in both for h in (-.007, .007)], blade)
    solid([tuple(c + o * d + w * t + Vector((h, 0, 0))) for d in (.48, .56) for t in both for h in (-.007, .007)], red)
finish('kc-mi171', scale=.9)
