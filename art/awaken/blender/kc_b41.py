"""B41 gunner: earth-brown cloth, the long rocket launcher over the right
shoulder, three spare rounds fanned out on the back and a red-banded helmet."""
from kc_troops import *

rig = material('rig', 0x4c5433, .95, grime=.4, dust=.2, noise_scale=20, occlusion=1.5, reach=.08)
shoe = material('canvasshoe', 0x3f4a2b, .95, grime=.5, dust=.45, dust_top=.4, noise_scale=16, reach=.08)
earth = material('earthcloth', 0x9a6c36, .95, camo=0x7b532a, camo2=0xb08a4e, camo_scale=8, grime=.4, dust=.25, dust_top=.3, noise_scale=16, occlusion=1.5, reach=.14)
pot = material('helmetsteel', 0x6a4a28, .7, wear=.4, bare=0xa08a60, dust=.2, edge=.006, reach=.08, noise_scale=14)
brass = material('warhead', 0xb6a83e, .5, wear=.4, bare=0x8d8a70, dust=.08, edge=.005, reach=.06, noise_scale=16)
skeleton((.03, -.075, .15), (-.02, -.07, -.075), [('round', (0, .97, 1.48), 'weapon')])
torso(earth, wide=1.05, deep=1.04)
arms(earth, skin, cuff=earth, thick=1.05, bare=skin)
legs(earth, shoe, sole, pad=sack, thick=1.05, gaiter=shoe)
head()
steelpot(mat=pot)
bone('head')
surface([[(w * math.cos(TAU * i / 18), 1.44 + h, d * math.sin(TAU * i / 18) - .008) for i in range(18)] for h, w, d in ((.0, .088, .11), (.001, .096, .118), (.03, .091, .113), (.031, .084, .105))], signal, caps=False)
neckerchief(rig, tail=False)
armband(side=1)
armband(side=-1)
bone('chest')
harness(signal)
box(0, 1.0, .108, .22, .15, .034, rig, .012)
for x in (-.06, .06):
    pouch(x, .985, .138, .09, .13, .04, rig, yaw=x * 1.4, strap=leather)
# Pack frame with three spare rounds, warheads up and fanned out: the mark by
# which the gunner is known from far away.
box(0, 1.03, -.155, .27, .36, .08, rig, .022)
box(0, .86, -.21, .3, .05, .12, leather, .01)
for x, a in ((-.1, -.36), (0, 0), (.1, .36)):
    with placed(x, .88, -.215 - (.05 if a else .0), roll=-a, pitch=-.12):
        cyl((0, 0, 0), (0, .36, 0), .05, rig, n=12, bevel=.01)
        cyl((0, .33, 0), (0, .37, 0), .054, leather, n=12)
        for y0, y1, r0, r1, m in ((.37, .44, .026, .03, gunmetal), (.44, .52, .03, .068, brass), (.52, .6, .068, .066, brass), (.6, .635, .067, .063, signal), (.635, .81, .063, .018, brass), (.81, .84, .018, .008, gunmetal)):
            cyl((0, y0, 0), (0, y1, 0), r0, m, r1, n=12)
box(0, 1.1, -.24, .3, .03, .13, leather, .006)
bone('hips')
waistbelt(rig, gunmetal)
canteen(.14, .82, -.02, 1.7)
pouch(-.135, .815, -.03, .07, .1, .05, rig, yaw=-1.6)
pineapple(.11, .845, .06)
bone('weapon')
with placed(*GUN):
    # Long steel tube, wooden heat guard in the middle, funnel at the back.
    cyl((0, .035, -.4), (0, .035, .46), .027, gunmetal, n=14)
    cyl((0, .035, -.4), (0, .035, -.46), .027, gunmetal, .036, n=14)
    cyl((0, .035, -.46), (0, .035, -.52), .036, gunmetal, .04, n=14)
    cyl((0, .035, -.52), (0, .035, -.63), .04, gunmetal, .078, n=16)
    cyl((0, .035, -.63), (0, .035, -.632), .066, hole, n=16)
    cyl((0, .035, -.27), (0, .035, .05), .04, furniture, n=14, bevel=.007)
    for z in (-.27, .04):
        cyl((0, .035, z), (0, .035, z + .014), .042, gunmetal, n=14)
    cyl((0, .035, .43), (0, .035, .47), .032, gunmetal, n=14)
    solid([(a * .013, y, z) for a in both for y, z in ((.012, -.02), (.012, .02), (-.085, -.035), (-.085, .005))], furniture, .005)
    solid([(a * .012, y, z) for a in both for y, z in ((.012, .13), (.012, .165), (-.08, .12), (-.08, .152))], furniture, .005)
    box(0, -.005, .06, .012, .012, .1, gunmetal)
    # Optical sight on the left with its rubber eyepiece, iron sights.
    box(.034, .075, .05, .03, .06, .1, gunmetal, .006)
    cyl((.034, .11, -.02), (.034, .11, .15), .021, gunmetal, n=10)
    cyl((.034, .11, -.05), (.034, .11, -.02), .026, hole, .021, n=10)
    cyl((.034, .11, .15), (.034, .11, .154), .016, glass, n=10)
    box(0, .078, .28, .008, .05, .02, gunmetal)
    wire([(.012, .0, -.36), (.07, -.09, -.1), (.07, -.09, .16), (.012, .0, .4)], .007, signal, 4)
bone('round')
with placed(GUN[0], GUN[1] + .035, GUN[2]):
    for z0, z1, r0, r1, m in ((.42, .52, .022, .024, gunmetal), (.52, .6, .026, .074, brass), (.6, .68, .074, .072, brass), (.68, .72, .073, .069, signal), (.72, .89, .069, .02, brass), (.89, .925, .02, .008, gunmetal)):
        cyl((0, 0, z0), (0, 0, z1), r0, m, r1, n=14)
finish('kc-b41', 768)
