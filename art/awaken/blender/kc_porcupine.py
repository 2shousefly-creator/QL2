"""Porcupine, the flak truck: a farm lorry with four quick guns bristling from
its bed."""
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
pennant(0, -.56, .8, -.1, .95)
# Steadying feet for the guns.
bone('jack0', (.7, .42, -.96), 'body', k=.2)
for s in both:
    cyl((s * .7, .2, -.96), (s * .7, .56, -.96), .03, steel, n=8)
    cyl((s * .7, .16, -.96), (s * .7, .2, -.96), .085, dark, n=12)

bone('turret', (0, .57, -.56))
cyl((0, .57, -.56), (0, .64, -.56), .38, dark, n=22)
for s in both:
    solid([(s * a, y, z) for a in (.16, .24) for y, z in ((.64, -.8), (.64, -.3), (1.2, -.66), (1.2, -.46))], green, .015)
    # Folded shield plates like a porcupine's bristling neck.
    solid([(s * a, y, z) for a, y, z in ((.24, .8, -.24), (.56, .78, -.36), (.24, 1.42, -.3), (.5, 1.34, -.42), (.24, .8, -.215), (.56, .78, -.335), (.24, 1.42, -.275), (.5, 1.34, -.395))], paint, .008)
    box(s * .4, .9, -.275, .22, .045, .02, red, yaw=s * .3)
    cyl((s * .2, .72, -.9), (s * .2, .92, -.9), .03, dark, n=7)
# A single gunner sits between the guns.
box(0, .86, -.92, .24, .04, .2, dark, .01)
box(0, .98, -1.02, .22, .22, .03, canvas, .01)
crewman(0, 1.0, -.92, arms=((.04, -.24), (.04, -.24)))
bone('gun', (0, 1.2, -.56), 'turret')
cyl((-.34, 1.2, -.56), (.34, 1.2, -.56), .05, dark, n=12)
box(0, 1.2, -.48, .24, .28, .32, dark, .02)
cyl((0, 1.4, -.52), (0, 1.4, -.505), .06, glass, n=12)
wire([(.075 * math.sin(TAU * q / 12), 1.4 + .075 * math.cos(TAU * q / 12), -.51) for q in range(13)], .009, dark, 4)
i = 0
for h in (.105, -.105):
    for s in both:
        bone('gun')
        cyl((s * .29, 1.2 + h * 1.5, -.66), (s * .45, 1.2 + h * 1.5, -.66), .105, plain, n=16, bevel=.012)
        bone(f'barrel{i}', (s * .2, 1.2 + h, -.36), 'gun', k=.14)
        x, y = s * .2, 1.2 + h
        box(x, y, -.5, .105, .125, .5, green, .015)
        cyl((x, y, -.26), (x, y, .12), .04, dark, .037, n=11)
        for q in range(5):
            cyl((x, y, -.2 + q * .062), (x, y, -.175 + q * .062), .05, dark, n=11)
        cyl((x, y, .12), (x, y, .76), .026, dark, n=9)
        cyl((x, y, .74), (x, y, .9), .029, dark, .056, n=12)
        cyl((x, y, .899), (x, y, .903), .043, hole, n=10)
        i += 1
finish('kc-porcupine')
