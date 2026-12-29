"""Sapper: black from head to foot, painted face behind a half mask, a broad
red headband, a pale satchel charge between the shoulders and a silenced
submachine gun."""
from kc_troops import *

dark_ = material('nightcloth', 0x1c2022, .95, camo=0x101213, camo2=0x2a2d2b, camo_scale=11, grime=.35, dust=.12, dust_top=.3, noise_scale=16, occlusion=1.5, reach=.14)
blackweb = material('blackweb', 0x202325, .9, grime=.3, dust=.12, noise_scale=20, occlusion=1.4, reach=.08)
gun = material('gunblack', 0x1d1f21, .5, wear=.45, bare=0x74797c, dust=.08, edge=.005, reach=.06, noise_scale=20)
paint_ = material('facepaint', 0x55452c, .75, camo=0x262c1f, camo_scale=20, grime=.3, dust=0, reach=.1)
block = material('explosive', 0xe0c07c, .8, grime=.35, dust=.1, edge=.006, reach=.08)
skeleton((.026, -.03, .16), (-.02, -.055, -.075), [('mine', (0, .06, .5), 'root')])
torso(dark_, wide=.98)
arms(dark_, blackweb, cuff=signal)
legs(dark_, blackweb, sole, gaiter=blackweb, pad=blackweb, thick=.96)
head(paint_)
bone('head')
# Half mask from the nose down, a close helmet without a brim.
surface([[(w * math.cos(TAU * i / 16), y, d * math.sin(TAU * i / 16) + z) for i in range(16)] for y, w, d, z in ((1.255, .058, .056, .01), (1.3, .062, .082, .012), (1.34, .066, .096, .006), (1.385, .069, .1, .002), (1.392, .062, .09, .0))], blackweb, caps=False)
rows = []
for h, w, d in ((-.03, .076, .094), (-.028, .08, .099), (.02, .081, .1), (.06, .073, .091), (.092, .053, .068), (.11, .03, .038), (.115, .003, .004)):
    rows.append([(w * math.cos(q), 1.44 + h + (.035 * max(0, math.sin(q)) ** 2 if h < 0 else 0), d * math.sin(q) - .01) for q in (TAU * i / 18 for i in range(18))])
surface([[(x * .86, yy + .004, z * .86) for x, yy, z in rows[0]], *rows], blackweb)
# Broad red headband, its long ends flying behind.
surface([[(w * math.cos(TAU * i / 18), 1.44 + h + .012 * math.sin(TAU * i / 18), d * math.sin(TAU * i / 18) - .01) for i in range(18)] for h, w, d in ((-.012, .08, .099), (-.011, .089, .108), (.036, .087, .106), (.037, .078, .097))], signal, caps=False)
ball(0, 1.44, -.12, .022, .022, .018, signal, 8, 6)
for s, k in ((1, 1), (-1, .8)):
    strap([((s * .008, 1.44, -.125), (0, .3, -1)), ((s * .03, 1.42, -.19), (0, 1, -.2)), ((s * .05, 1.35, -.25 * k), (0, .6, -1)), ((s * .075, 1.27, -.27 * k), (0, .5, -1))], .036, signal, .005)
for s in both:
    ball(s * .088, 1.415, -.004, .018, .032, .026, gun, 9, 6)
wire([(.088, 1.4, .01), (.075, 1.35, .085), (.03, 1.335, .105)], .004, gun, 4)
bone('chest')
# Red piping on the collar, a light harness with the knife upside down.
surface([[(w * math.cos(TAU * i / 14), y, d * math.sin(TAU * i / 14) + .006) for i in range(14)] for y, w, d in ((1.222, .085, .075), (1.238, .083, .074), (1.24, .072, .062))], signal, caps=False)
harness(blackweb)
box(0, 1.0, .108, .2, .1, .028, blackweb, .01)
knife(.085, 1.13, .118, mat=blackweb)
for x in (-.05, .02):
    with placed(x, .985, .13, x):
        box(0, 0, 0, .04, .12, .032, blackweb, .006)
        box(0, .055, 0, .03, .04, .022, gun, .003)
# The satchel charge rides high between the shoulders, sticks taped together.
box(0, 1.08, -.13, .27, .3, .05, blackweb, .016)
with placed(0, 1.09, -.2, pitch=-.08):
    for i in range(4):
        for j in range(2):
            cyl((-.093 + i * .062, -.125, .028 - j * .056), (-.093 + i * .062, .125, .028 - j * .056), .03, block, n=10, bevel=.004)
    for y in (-.075, .075):
        box(0, y, 0, .262, .028, .132, gun, .008)
    box(0, 0, -.066, .1, .07, .026, gun, .006)
    box(0, .008, -.081, .06, .028, .005, signal)
    wire([(.04, .03, -.075), (.08, .15, -.03), (.03, .16, .03), (-.03, .13, .028)], .006, signal, 5)
bone('hips')
waistbelt(blackweb, gunmetal)
for s in both:
    pouch(s * .13, .82, .03, .055, .08, .045, blackweb, yaw=s * 1.4)
# The charge: a taped block with a clock, behind the hips.
with placed(0, .845, -.15, pitch=.1):
    for x in (-.052, 0, .052):
        box(x, 0, 0, .046, .15, .055, block, .006)
    for y in (-.045, .045):
        box(0, y, 0, .164, .022, .062, gun, .003)
    box(0, 0, -.034, .06, .044, .014, gun, .003)
    box(0, .004, -.042, .036, .016, .004, signal)
    wire([(.02, .02, -.036), (.05, .07, -.04), (.07, .02, -.034)], .004, signal, 4)
bone('mine')
with placed(0, .055, .5):
    for x in (-.075, 0, .075):
        box(x, 0, 0, .068, .08, .21, block, .008)
    for z in (-.06, .06):
        box(0, 0, z, .235, .09, .03, gun, .004)
    box(0, .05, 0, .09, .03, .07, gun, .005)
    box(0, .067, 0, .056, .006, .026, signal)
    wire([(.03, .06, .02), (.07, .1, .05), (.08, .045, .08)], .005, signal, 4)
bone('weapon')
with placed(*GUN, scale=1.12):
    solid([(a * .018, y, z) for a in both for y, z in ((.008, -.1), (.062, -.1), (.07, -.08), (.07, .13), (.06, .15), (.01, .15))], gun, .005)
    for i in range(6):
        box(0, .077, -.04 + i * .029, .018, .008, .016, gun)
    solid([(a * .013, y, z) for a in both for y, z in ((.012, -.03), (.012, .012), (-.075, -.05), (-.075, -.014))], gun, .005)
    solid([(a * .012, y, z) for a in both for y, z in ((.012, .055), (.012, .095), (-.14, .062), (-.14, .094))], gun, .004)
    solid([(a * .012, y, z) for a in both for y, z in ((.01, .125), (.01, .15), (-.06, .13), (-.06, .15))], gun, .005)
    for y in (.055, .02):
        box(0, y, -.17, .012, .012, .15, gunmetal)
    box(0, .025, -.25, .026, .1, .014, gun, .004)
    # Silencer as long as the gun.
    cyl((0, .04, .14), (0, .04, .18), .012, gunmetal, n=9)
    cyl((0, .04, .17), (0, .04, .42), .024, gun, n=14, bevel=.005)
    for z in (.2, .38):
        cyl((0, .04, z), (0, .04, z + .008), .0255, gunmetal, n=14)
    cyl((0, .04, .419), (0, .04, .422), .009, hole, n=8)
    box(0, .102, .02, .026, .03, .05, gun, .004)
    cyl((0, .104, .046), (0, .104, .049), .01, signal, n=9)
    wire([(.014, .02, -.24), (.05, -.05, -.1), (.05, -.05, .1), (.02, .02, .15)], .005, blackweb, 4)
finish('kc-sapper', 768)
