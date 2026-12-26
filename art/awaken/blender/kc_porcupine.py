"""Porcupine, the air defence truck: a farm lorry with four finned missiles on
an open launcher that swings round and tips up at the sky.

The missiles are `round0` to `round3` from left to right and ride on `gun`,
which turns about its trunnions at y 1.3, z -.56."""
from kc_fleet import *

plank = material('plank', 0x8d6f49, .9, planks=('Z', .16), dust=.3, grime=.55, noise_scale=6)


def tyre(x, y, z, r):
    turned(x, y, z, [(-.1, r * .6), (-.11, r * .8), (-.09, r * .95), (0, r), (.09, r * .95), (.11, r * .8), (.1, r * .6)], rubber, 20)
    turned(x, y, z, [(.04, .001), (.04, r * .3), (.075, r * .42), (.085, r * .62), (.06, r * .62)], plain, 14)
    around(x, y, z, r * .97, 14, lambda px, py, pz, a: box(px, py, pz, .2, .035, .045, rubber, .004, pitch=a))
    cyl((x + .03, y, z), (x + .11, y, z), r * .2, dark, n=9)


wheels(.6, .235, [.76], .235, tyre, steer=.8)
wheels(.6, .235, [-.62], .235, tyre, 2)
bone('body')
for s in both:
    box(s * .28, .4, -.05, .1, .12, 2.0, dark, .01)
for z in (.76, -.62):
    cyl((-.54, .25, z), (.54, .25, z), .045, dark, n=8)
    ball(0, .25, z, .11, .1, .11, dark, 10, 7)
# Stub bonnet with a slatted nose and round wings.
solid([(s * a, y, z) for s in both for a, y, z in ((.28, .44, 1.06), (.36, .44, .46), (.28, .78, 1.03), (.38, .84, .46), (.22, .86, .98), (.3, .92, .46))], paint, .03)
for i in range(6):
    box(-.18 + i * .072, .63, 1.065, .032, .28, .03, dark, .006)
box(0, .42, 1.13, 1.16, .11, .07, dark, .015)
box(0, .42, 1.17, .44, .055, .02, red)
for s in both:
    surface([[(x, .28 + r * math.sin(a), .76 + r * 1.1 * math.cos(a)) for x in (s * .4, s * .76)] + [(x, .28 + (r - .035) * math.sin(a), .76 + (r - .035) * 1.1 * math.cos(a)) for x in (s * .76, s * .4)] for r in (.33,) for a in (math.pi * j / 9 * .98 + .03 for j in range(10))], paint)
    headlight(s * .48, .66, 1.02, .06)
    solid([(s * x, y, z) for x in (.56, .74) for y, z in ((.62, -.98), (.62, -.24), (.56, -1.0), (.56, -.2), (.66, -.86), (.66, -.36))], plain, .014)
# Open cab behind a folding windscreen, a wheel and two seats.
solid([(s * a, y, z) for s in both for a, y, z in ((.62, .46, .46), (.62, .46, -.02), (.62, .84, .46), (.62, .8, -.02), (.6, .88, .38))], paint, .025)
box(0, .86, .16, .92, .03, .36, hole, .004)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.04, .9, .42), (.54, .9, .42), (.05, 1.14, .35), (.52, 1.14, .35), (.04, .9, .435), (.54, .9, .435), (.05, 1.14, .365), (.52, 1.14, .365))], glass, .004)
    for x in (.03, .56):
        cyl((s * x, .88, .43), (s * x, 1.16, .35), .016, dark, n=6)
    box(s * .28, .94, .06, .26, .2, .05, canvas, .015)
    box(s * .635, .68, .2, .02, .03, .1, steel)
cyl((-.56, 1.155, .352), (.56, 1.155, .352), .016, dark, n=6)
crewman(.27, .98, .16, arms=((-.04, -.16), (-.04, -.16)))
redstar(0, .925, .72, .11, pitch=.12)
# Short timber bed with sandbags for the crew.
box(0, .54, -.6, 1.3, .07, 1.0, plank, .01)
for s in both:
    box(s * .66, .66, -.6, .04, .2, 1.0, plank, .008)
    for z in (-1.02, -.6, -.18):
        box(s * .685, .63, z, .028, .29, .06, dark, .006)
    for i in range(3):
        with placed(s * .6, .79, -.28 - i * .26, yaw=.06 * (i % 3 - 1), roll=s * .1):
            ball(0, 0, 0, .085, .055, .13, canvas, 9, 6)
box(0, .66, -1.1, 1.3, .2, .04, plank, .008)
redstar(0, .66, -1.125, .085, pitch=-math.pi / 2)
jerrycan(.72, .6, .0)
jerrycan(-.72, .6, .0)
pennant(0, -.5, .47, 1.1, .85)
# Steadying feet for the launcher.
bone('jack0', (.7, .42, -.96), 'body', k=.2)
for s in both:
    cyl((s * .7, .2, -.96), (s * .7, .56, -.96), .03, steel, n=8)
    cyl((s * .7, .16, -.96), (s * .7, .2, -.96), .085, dark, n=12)

HUB, Z = 1.3, -.56
bone('turret', (0, .57, Z))
cyl((0, .57, Z), (0, .65, Z), .42, dark, n=24)
cyl((0, .65, Z), (0, .7, Z), .36, plain, .33, n=20)
around_flat(0, .655, Z, .385, 10, lambda a, b, c, t: cyl((a, b, c), (a, b + .02, c), .014, steel, n=6))
for s in both:
    # Welded yoke with lightening holes.
    solid([(s * a, y, z) for a in (.235, .285) for y, z in ((.68, -.86), (.68, -.26), (1.38, -.66), (1.38, -.46), (1.12, -.72), (1.12, -.4))], green, .014)
    for y, r in ((.82, .062), (1.0, .046)):
        cyl((s * .284, y, Z), (s * .292, y, Z), r, hole, n=12)
    cyl((s * .22, HUB, Z), (s * .32, HUB, Z), .085, dark, n=14)
    # Rams that push the launcher up.
    cyl((s * .15, .72, -.3), (s * .15, 1.0, -.36), .035, dark, n=8)
    cyl((s * .15, 1.0, -.36), (s * .15, 1.24, -.41), .02, steel, n=8)
# The aimer sits low on the left, behind a plate and a big optical sight.
box(-.44, .78, -.62, .2, .03, .22, dark, .008)
box(-.44, .7, -.62, .05, .14, .05, dark)
box(-.44, .9, -.73, .2, .2, .03, canvas, .012)
crewman(-.44, .93, -.62, arms=((.05, -.2), (.05, -.2)))
solid([(-a, y, z) for a, y, z in ((.32, .74, -.26), (.6, .74, -.36), (.32, 1.14, -.3), (.58, 1.08, -.4), (.32, .74, -.235), (.6, .74, -.335), (.32, 1.14, -.275), (.58, 1.08, -.375))], paint, .008)
box(-.455, .88, -.292, .2, .045, .018, red, yaw=-.33)
# Control box, cables and batteries on the other side.
box(.45, .82, -.58, .2, .26, .36, plain, .014)
box(.556, .86, -.58, .012, .1, .2, dark)
for i in range(3):
    ball(.565, .86, -.65 + i * .07, .018, .018, .018, (ruby, amber, lamp)[i], 7, 5)
wire([(.45, .95, -.5), (.44, 1.08, -.46), (.34, 1.16, -.5), (.3, HUB, -.52)], .014, dark, 5)
wire([(.4, .95, -.64), (.4, 1.1, -.68), (.33, 1.2, -.62), (.3, HUB, -.6)], .012, red, 5)
# A home-made radar bowl on a mast behind the rails, always turning.
cyl((0, .7, -.92), (0, 1.0, -1.0), .03, dark, n=8)
cyl((0, 1.0, -1.0), (0, 1.62, -1.0), .024, steel, n=8)
bone('dish', (0, 1.62, -1.0), 'turret')
cyl((0, 1.6, -1.0), (0, 1.7, -1.0), .036, dark, n=9)
with placed(0, 1.82, -.97, pitch=-.16):
    bowl = [(.2 * q, .05 * q * q) for q in (.02, .3, .55, .8, 1)]
    surface([[(r * math.sin(TAU * i / 18) * 1.15, r * math.cos(TAU * i / 18), d) for i in range(18)] for r, d in bowl] +
            [[(r * math.sin(TAU * i / 18) * 1.15, r * math.cos(TAU * i / 18), d - .014) for i in range(18)] for r, d in bowl[::-1]], cream, caps=False)
    surface([[(r * math.sin(TAU * i / 18) * 1.15, r * math.cos(TAU * i / 18), d) for i in range(18)] for r, d in ((.194, .05), (.206, .044), (.21, .058), (.196, .062))], red, caps=False)
    for k in range(3):
        a = TAU * k / 3
        cyl((.19 * 1.15 * math.sin(a), .19 * math.cos(a), .05), (0, 0, .2), .007, dark, n=4)
    ball(0, 0, .2, .026, .026, .03, dark, 8, 6)
    box(0, -.02, -.05, .1, .12, .08, dark, .01)

bone('gun', (0, HUB, Z), 'turret')
cyl((-.52, HUB, Z), (.52, HUB, Z), .05, dark, n=12)
box(0, HUB, Z + .02, .34, .12, .24, green, .014)
RAILS = (-.43, -.145, .145, .43)
for z in (-.8, -.28, .06):
    box(0, HUB + .035, z, 1.0, .05, .055, dark, .008)
for s in both:
    solid([(s * a, HUB + y, z) for a in (.27, .3) for y, z in ((-.04, -.6), (-.04, -.4), (.03, -.84), (.03, .1))], plain, .008)
    box(s * .5, HUB + .035, -.36, .03, .07, .96, yellow, .006)
n = 0
for x in RAILS:
    y = HUB + .205
    bone('gun')
    box(x, HUB + .078, -.32, .055, .04, 1.12, steel, .006)
    for z in (-.78, -.3, .12):
        box(x, HUB + .105, z, .1, .025, .05, dark, .004)
    box(x, HUB + .13, -.875, .1, .13, .03, dark, .006)
    bone(f'round{n}', (x, y, -.3), 'gun')
    cyl((x, y, -.86), (x, y, .42), .076, cream, n=16, bevel=.006)
    cyl((x, y, .14), (x, y, .22), .0785, red, n=16)
    cyl((x, y, -.56), (x, y, -.53), .0785, dark, n=16)
    cyl((x, y, .42), (x, y, .6), .076, red, .045, n=16)
    cyl((x, y, .6), (x, y, .74), .045, red, .008, n=16)
    cyl((x, y, -.93), (x, y, -.86), .056, dark, .064, n=14)
    cyl((x, y, -.934), (x, y, -.928), .044, hole, n=12)
    for k in range(4):
        with placed(x, y, 0, roll=math.pi / 4 + k * math.pi / 2):
            solid([(d, a, z) for d in (-.008, .008) for a, z in ((.07, -.86), (.185, -.88), (.185, -.72), (.07, -.52))], red if k % 2 else plain)
            solid([(d, a, z) for d in (-.006, .006) for a, z in ((.07, .26), (.145, .24), (.145, .31), (.07, .4))], plain)
    n += 1
finish('kc-porcupine')
