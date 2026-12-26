"""Powered suits and arms of the Liên Đoàn infantry."""
from trooper import *

suit = material('suit', 0x39434f, .85, grime=.3, dust=.25, dust_top=.4, noise_scale=22, occlusion=1.3, reach=.1, ribs=('Z', .021, .3))
knit = material('knit', 0x2c343e, .9, grime=.3, dust=.25, dust_top=.4, noise_scale=22, reach=.1)
plate = material('plate', 0xc6cccd, .38, wear=.6, bare=0x6e7780, dust=.22, dust_top=.4, grime=.16, edge=.006, noise_scale=12, occlusion=1.25, reach=.1)
cobalt = material('cobalt', 0x2264c0, .36, wear=.5, bare=0xb7c1c8, dust=.12, dust_top=.4, grime=.14, edge=.006, noise_scale=12, reach=.1)
frame_ = material('exo', 0x59636d, .4, wear=.6, bare=0xb2bac0, dust=.2, edge=.006, noise_scale=16, reach=.08)
black = material('polymer', 0x22272d, .55, wear=.4, bare=0x7e868d, dust=.12, edge=.006, reach=.06, noise_scale=18)
visor = material('visorglass', 0x0d5f7d, .08, dust=0, grime=.4, noise_scale=6)
glowline = material('glowline', 0x7ff0ff, .3, glow=True)
amberline = material('amberline', 0xff9a34, .3, glow=True)
tyresole = material('tyresole', 0x1a1d21, .9, dust=.45, dust_top=.1)
hazard = material('hazard', 0xf08a24, .45, wear=.55, bare=0xb7b0a4, dust=.15, dust_top=.4, grime=.2, edge=.006, noise_scale=12, reach=.1)
hole = material('bore', 0x0e0f10, .9, dust=0)
F = math.pi / 2


def exolegs(main=plate, accent=cobalt, thick=1.08):
    legs(knit, black, tyresole, thick=thick)
    with mirrored():
        bone('thL')
        armour(HIP, KNEE, [(.04, .09), (.12, .095), (.55, .088), (.72, .078)], -.35, 2.35, main, .016)
        armour(HIP, KNEE, [(.1, .112), (.3, .11)], .1, 1.0, accent, .008, 4)
        cyl((HIP[0] + .1, HIP[1] - .01, -.012), (HIP[0] + .135, HIP[1] - .01, -.012), .036, frame_, n=12, bevel=.006)
        cyl((HIP[0] + .122, HIP[1] - .02, -.015), (KNEE[0] + .1, KNEE[1] + .02, -.01), .014, frame_, n=7)
        cyl((KNEE[0] + .078, KNEE[1], 0), (KNEE[0] + .112, KNEE[1], 0), .035, frame_, n=12, bevel=.006)
        cyl((KNEE[0] + .11, KNEE[1], 0), (KNEE[0] + .115, KNEE[1], 0), .016, glowline, n=10)
        bone('shL')
        solid([(KNEE[0] + s * a, KNEE[1] + y, z) for s in both for a, y, z in ((.04, .07, .06), (.055, .0, .06), (.04, -.07, .062), (.026, .055, .092), (.034, .0, .104), (.02, -.05, .09))], main, .008)
        armour(KNEE, ANKLE, [(.2, .066), (.3, .072), (.6, .064), (.86, .054)], -.2, 3.34, main, .015)
        armour(KNEE, ANKLE, [(.32, .088), (.7, .078)], 1.2, 1.94, accent, .007, 3)
        cyl((KNEE[0] + .1, KNEE[1] - .01, -.004), (ANKLE[0] + .075, ANKLE[1] + .04, 0), .011, frame_, n=7)
        bone('ftL')
        loft([(-.066, ANKLE[0], .075, .04, .04), (-.02, ANKLE[0], .078, .05, .056), (.05, ANKLE[0], .064, .052, .042), (.11, ANKLE[0], .048, .054, .028), (.16, ANKLE[0], .04, .045, .02)], main, 10, 3)
        cyl((ANKLE[0] + .045, ANKLE[1], 0), (ANKLE[0] + .072, ANKLE[1], 0), .028, frame_, n=10, bevel=.005)


def exoarms(main=plate, accent=cobalt, thick=1.12, pad=1.0):
    arms(knit, black, cuff=black, thick=thick)
    with mirrored():
        bone('upL')
        # Layered pauldron.
        armour(SHOULDER, ELBOW, [(-.36, .03 * pad), (-.24, .085 * pad), (.0, .096 * pad), (.28, .09 * pad)], -1.7, 3.3, main, .016, 9)
        armour(SHOULDER, ELBOW, [(-.1, .114 * pad), (.2, .108 * pad)], -.75, .75, accent, .008, 5)
        armour(SHOULDER, ELBOW, [(.3, .076), (.62, .07)], -1.2, 2.2, main, .014)
        bone('foL')
        cyl((ELBOW[0] + .02, ELBOW[1] + .02, -.07), (ELBOW[0] + .02, ELBOW[1] + .02, .055), .034, frame_, n=10, bevel=.005)
        armour(ELBOW, WRIST, [(.16, .062), (.3, .07), (.72, .058), (.86, .05)], -1.5, 2.6, main, .014)
        armour(ELBOW, WRIST, [(.34, .086), (.66, .076)], -.5, .5, accent, .007, 3)
        armour(ELBOW, WRIST, [(.72, .076), (.76, .075)], -.7, .7, glowline, .004, 4, bevel=0)


def exotorso(main=plate, accent=cobalt, wide=1.12, deep=1.08):
    torso(suit, knit, wide, deep, 420)
    bone('hips')
    waistbelt(black, frame_, .87, .118, 1.16)
    solid([(s * a, y, z) for s in both for a, y, z in ((.05, .85, .118), (.045, .74, .112), (.02, .69, .1), (.042, .85, .134), (.034, .74, .13), (.012, .7, .114))], main, .006)
    for s in both:
        solid([(s * a, y, z) for a, y, z in ((.09, .86, .098), (.155, .86, .03), (.1, .76, .1), (.165, .76, .03), (.1, .86, .112), (.17, .86, .035), (.108, .765, .114), (.178, .765, .035))], main, .005)
        solid([(s * a, y, z) for a, y, z in ((.06, .86, -.115), (.15, .86, -.06), (.065, .765, -.12), (.155, .765, -.065), (.062, .86, -.13), (.165, .86, -.07), (.068, .77, -.136), (.17, .77, -.075))], main, .005)
        pouch(s * .185, .815, -.012, .05, .09, .07, black, yaw=0)
    bone('chest')
    # Breastplate in two halves with a lit seam, segmented belly, back shell.
    bottom, top = (0, .9, 0), (0, 1.26, 0)
    for s in both:
        q = (.12, F - .07) if s > 0 else (F + .07, math.pi - .12)
        armour(bottom, top, [(.4, .108, .0), (.5, .124, .006), (.72, .124, .012), (.88, .108, .002), (.96, .09, -.012)], *q, main, .02, 5, wide * 1.13, deep * .98)
        with placed(s * .098, 1.155, .126, yaw=s * .42, pitch=-.12):
            box(0, 0, 0, .085, .035, .012, accent, .004)
    armour(bottom, top, [(.5, .128, .006), (.86, .112, .004)], F - .05, F + .05, glowline, .008, 1, wide * 1.1, deep * .98, 0)
    for i, t in enumerate((.02, .14, .26)):
        armour(bottom, top, [(t, .105 + i * .004), (t + .1, .108 + i * .004)], .35, math.pi - .35, frame_ if i % 2 else main, .013, 6, wide * 1.04, deep, .003)
    armour(bottom, top, [(.1, .1), (.4, .112), (.75, .114, .01), (.94, .09, .012)], math.pi + .3, TAU - .3, main, .018, 7, wide * 1.15, deep)
    armour(bottom, top, [(.98, .09, -.01), (1.05, .078, -.004)], 0, TAU * .999, black, .012, 14, wide, deep)
    for s in both:
        cyl((s * .15, 1.24, -.03), (s * .15, 1.235, .035), .022, frame_, n=8)


def exohelmet(main=plate, accent=cobalt, slit=visor, crest=True):
    """Closed helmet: a rounded shell, wide wrap-around visor and jaw guard."""
    bone('head')
    cyl((0, 1.2, -.008), (0, 1.32, .002), .055, knit, .056, n=10)
    y = 1.4
    rows = []
    for h, w, front, back in ((-.105, .05, .07, .045), (-.085, .07, .1, .075), (-.04, .087, .112, .1), (.01, .094, .108, .112), (.06, .093, .108, .116), (.1, .078, .09, .1), (.132, .046, .052, .062), (.142, .006, .006, .01)):
        rows.append([(w * math.copysign(abs(math.cos(q)) ** .86, math.cos(q)), y + h, (front if math.sin(q) > 0 else back) * math.sin(q)) for q in (TAU * i / 18 for i in range(18))])
    surface(rows, main)
    armour((0, y - .03, 0), (0, y + .062, 0), [(0, .094, .012), (.12, .1, .014), (.85, .1, .014), (1, .094, .008)], .12, math.pi - .12, slit, .009, 12, .94, 1.08, .003)
    armour((0, y - .035, 0), (0, y - .04, 0), [(0, .1, .013), (1, .1, .013)], .5, math.pi - .5, glowline, .007, 10, .94, 1.08, 0)
    solid([(s * a, y + h, z) for s in both for a, h, z in ((.05, -.045, .1), (.036, -.105, .088), (.034, -.05, .134), (.022, -.1, .118))], black, .006)
    for i in range(3):
        box(0, y - .062 - i * .014, .13 - i * .004, .036, .006, .012, frame_)
    for s in both:
        cyl((s * .085, y, -.012), (s * .11, y, -.012), .036, accent, .03, n=12, bevel=.005)
        cyl((s * .108, y, -.012), (s * .114, y, -.012), .016, frame_, n=10)
    if crest:
        solid([(s * a, y + h, z) for s in both for a, h, z in ((.02, .09, .09), (.018, .145, .03), (.018, .14, -.05), (.014, .165, -.01), (.012, .118, .082))], accent, .004)
    cyl((-.1, y + .02, -.04), (-.112, y + .17, -.055), .005, black, .003, n=5)


def powerpack(main=plate, accent=cobalt, h=.3, w=.25, d=.12):
    bone('chest')
    box(0, 1.08, -.115 - d / 2, w, h, d, main, .025, top=.86)
    box(0, 1.08, -.115 - d, w * .56, h * .74, .03, black, .008)
    for i in range(4):
        box(0, 1.0 + i * .045, -.13 - d, w * .44, .014, .016, frame_)
    box(0, 1.21, -.13 - d, w * .4, .018, .014, glowline)
    for s in both:
        cyl((s * w * .42, .95, -.12 - d * .5), (s * w * .42, 1.2, -.12 - d * .5), .036, accent, n=10, bevel=.008)
        cyl((s * w * .42, 1.2, -.12 - d * .5), (s * w * .42, 1.235, -.12 - d * .5), .018, black, n=8)
