"""Porcupine, the flak truck: a farm lorry with four quick guns bristling from
its bed."""
from kc_fleet import *

plank = material('plank', 0x8d6f49, .9, planks=('Z', .16), dust=.3, grime=.55, noise_scale=6)


def tyre(x, y, z, r):
    turned(x, y, z, [(-.1, r * .6), (-.11, r * .8), (-.09, r * .95), (0, r), (.09, r * .95), (.11, r * .8), (.1, r * .6)], rubber, 20)
    turned(x, y, z, [(.04, .001), (.04, r * .3), (.075, r * .42), (.085, r * .62), (.06, r * .62)], plain, 14)
    around(x, y, z, r * .97, 14, lambda px, py, pz, a: box(px, py, pz, .2, .035, .045, rubber, .004, pitch=a))
    cyl((x + .03, y, z), (x + .11, y, z), r * .2, dark, n=9)


wheels(.72, .24, [1.0], .24, tyre, steer=.6)
wheels(.72, .24, [-.52, -1.04], .24, tyre, 2)
bone('body')
for s in both:
    box(s * .3, .42, -.05, .12, .13, 2.75, dark, .01)
for z in (1.0, -.52, -1.04):
    cyl((-.66, .25, z), (.66, .25, z), .05, dark, n=8)
    ball(0, .25, z, .12, .11, .12, dark, 10, 7)
# Long bonnet with a slatted nose and round wings.
solid([(s * a, y, z) for s in both for a, y, z in ((.3, .46, 1.36), (.38, .46, .5), (.3, .86, 1.33), (.4, .92, .5), (.24, .95, 1.28), (.33, 1.01, .5))], paint, .03)
for i in range(6):
    box(-.2 + i * .08, .68, 1.365, .035, .32, .03, dark, .006)
box(0, .43, 1.45, 1.35, .13, .08, dark, .015)
box(0, .43, 1.495, .5, .06, .02, red)
for s in both:
    surface([[(x, .3 + r * math.sin(a), 1.0 + r * 1.14 * math.cos(a)) for x in (s * .46, s * .9)] + [(x, .3 + (r - .035) * math.sin(a), 1.0 + (r - .035) * 1.14 * math.cos(a)) for x in (s * .9, s * .46)] for r in (.34,) for a in (math.pi * j / 9 * .98 + .03 for j in range(10))], paint)
    headlight(s * .56, .72, 1.3, .07)
    box(s * .82, .46, .36, .2, .04, .5, dark, .008)
    vent_ = [(s * .385, .8 - k * .06, .62 + j * .1) for j in range(5) for k in range(2)]
    for q in vent_:
        box(*q, .02, .02, .07, dark)
# Cab with a flat split windscreen.
solid([(s * a, y, z) for s in both for a, y, z in ((.72, .5, .52), (.72, .5, -.02), (.72, .92, .5), (.66, 1.32, .4), (.66, 1.34, -.02))], paint, .03)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.05, .98, .5), (.6, .98, .5), (.06, 1.26, .425), (.57, 1.26, .425), (.05, .98, .52), (.6, .98, .52), (.06, 1.26, .445), (.57, 1.26, .445))], glass, .004)
    solid([(s * a, y, z) for a, y, z in ((.715, .96, .42), (.675, 1.25, .36), (.715, .96, .08), (.675, 1.25, .08), (.735, .96, .42), (.695, 1.25, .36), (.735, .96, .08), (.695, 1.25, .08))], glass, .004)
    box(s * .735, .82, .16, .02, .03, .1, steel)
redstar(s * .0, 1.345, .2, .12)
box(0, 1.36, .02, 1.0, .05, .05, dark, .01)
# Timber bed on sleepers with sandbags for the crew.
box(0, .56, -.74, 1.62, .08, 1.42, plank, .01)
for s in both:
    box(s * .82, .7, -.74, .045, .24, 1.42, plank, .008)
    for z in (-1.38, -.74, -.1):
        box(s * .85, .66, z, .03, .34, .07, dark, .006)
    box(s * .6, .62, -1.46, .3, .12, .04, dark, .008)
    for i in range(5):
        with placed(s * .7, .86, -.24 - i * .25, yaw=.06 * (i % 3 - 1), roll=s * .1):
            ball(0, 0, 0, .1, .065, .14, canvas, 9, 6)
box(0, .7, -1.46, 1.62, .22, .045, plank, .008)
redstar(0, .7, -1.487, .1, pitch=-math.pi / 2)
box(0, .7, -.05, 1.62, .24, .045, plank, .008)
fueldrum(.0, .42, -1.42, .6, .09)
log(-.78, .5, .12, .6, .06, 'z')
pennant(0, -.6, 1.34, .04, .8)
# Steadying feet for the guns.
bone('jack0', (.9, .45, -1.3), 'body', k=.2)
for s in both:
    cyl((s * .9, .2, -1.3), (s * .9, .62, -1.3), .035, steel, n=8)
    cyl((s * .9, .16, -1.3), (s * .9, .2, -1.3), .1, dark, n=12)

bone('turret', (0, .6, -.74))
cyl((0, .6, -.74), (0, .68, -.74), .5, dark, n=24)
for s in both:
    solid([(s * a, y, z) for a in (.2, .3) for y, z in ((.68, -1.05), (.68, -.4), (1.36, -.86), (1.36, -.62))], green, .015)
    # Seats for two gunners outside the cradle.
    box(s * .48, .92, -1.0, .2, .04, .2, dark, .01)
    box(s * .48, 1.04, -1.1, .2, .24, .03, canvas, .01)
    crewman(s * .48, 1.06, -.98, arms=((-.02, -.24), (-.02, -.24)))
    # Folded shield plates like a porcupine's bristling neck.
    solid([(s * a, y, z) for a, y, z in ((.3, .86, -.36), (.78, .84, -.52), (.3, 1.62, -.44), (.7, 1.5, -.58), (.3, .86, -.33), (.78, .84, -.49), (.3, 1.62, -.41), (.7, 1.5, -.55))], paint, .008)
    box(s * .5, .98, -.405, .3, .05, .02, red, yaw=s * .3)
bone('gun', (0, 1.36, -.74), 'turret')
cyl((-.42, 1.36, -.74), (.42, 1.36, -.74), .06, dark, n=12)
box(0, 1.36, -.66, .34, .34, .4, dark, .02)
box(0, 1.6, -.78, .12, .12, .2, dark, .01)
cyl((0, 1.62, -.68), (0, 1.62, -.665), .045, glass, n=12)
i = 0
for h in (.13, -.13):
    for s in both:
        bone('gun')
        cyl((s * .36, 1.36 + h * 1.5, -.86), (s * .56, 1.36 + h * 1.5, -.86), .13, plain, n=16, bevel=.012)
        bone(f'barrel{i}', (s * .25, 1.36 + h, -.5), 'gun', k=.16)
        x, y = s * .25, 1.36 + h
        box(x, y, -.66, .13, .15, .62, green, .015)
        cyl((x, y, -.36), (x, y, .1), .048, dark, .044, n=11)
        for q in range(5):
            cyl((x, y, -.3 + q * .075), (x, y, -.27 + q * .075), .06, dark, n=11)
        cyl((x, y, .1), (x, y, .92), .03, dark, n=9)
        cyl((x, y, .9), (x, y, 1.08), .034, dark, .066, n=12)
        cyl((x, y, 1.079), (x, y, 1.083), .05, hole, n=10)
        i += 1
finish('kc-porcupine')
