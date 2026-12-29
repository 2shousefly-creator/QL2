"""Cloth, kit and small arms of the Kháng Chiến infantry."""
from trooper import *

cloth = material('fatigue', 0x66753c, .95, camo=0x7a5530, camo2=0x2b3021, camo_scale=9, grime=.4, dust=.32, dust_top=.5, noise_scale=16, occlusion=1.5, reach=.14)
drab = material('drab', 0x5b5c33, .95, grime=.45, dust=.3, dust_top=.5, noise_scale=16, occlusion=1.5, reach=.14)
web = material('web', 0xb0874d, .95, grime=.45, dust=.15, noise_scale=20, occlusion=1.5, reach=.08)
sack = material('sack', 0x64573a, .95, grime=.5, dust=.2, noise_scale=16, occlusion=1.5, reach=.12)
leather = material('leather', 0x4a3323, .6, grime=.4, dust=.35, dust_top=.35, wear=.3, bare=0x8d6b4c, edge=.006, reach=.08)
sole = material('sole', 0x1f1b18, .9, dust=.5, dust_top=.1)
scarf = material('scarf', 0xd42c1a, .95, grime=.3, dust=.05, noise_scale=20, reach=.08)
check = material('check', 0xd42c1a, .95, grime=.25, dust=.05, stripes=(0xe9dcc4, .052), noise_scale=20, reach=.08)
gunmetal = material('gunmetal', 0x33363a, .4, wear=.7, bare=0x9aa0a2, dust=.12, edge=.006, reach=.06, noise_scale=20)
furniture = material('furniture', 0x94501f, .55, wear=.5, bare=0xc9905a, dust=.12, grime=.5, edge=.006, reach=.06, noise_scale=18)
olive = material('olive', 0x4f5a2e, .6, wear=.6, bare=0x9b9b84, dust=.2, edge=.006, reach=.08, noise_scale=14)
gilt = material('gilt', 0xf2c230, .5, dust=0, reach=.05)
signal = material('signal', 0xd42c1a, .5, wear=.3, dust=.1, edge=.006, reach=.08)
leaf = material('leaf', 0x5d8a34, .8, dust=.05, reach=.06, occlusion=1.1, noise_scale=20)
dry = material('dryleaf', 0x93a04c, .85, dust=.05, reach=.06, occlusion=1.1, noise_scale=20)


def capbadge(x, y, z, r, mat=None, pitch=0, yaw=0):
    with placed(x, y, z, yaw, pitch=pitch):
        crest(lambda u, v, k: (u, v, .002 + k), r, mat or gilt, None, .006, False)


def pith(y=1.44, band=None, mat=None):
    """The cork sun helmet of the army: a high egg-shaped crown over a short
    stiff brim that slopes down all round, longer in front and behind."""
    bone('head')
    n = 24
    ring = lambda h, w, d, dip=0.0: [(w * math.cos(q), y + h - dip * abs(math.sin(q)) ** 1.5 + .007 * math.sin(q), d * math.sin(q) - .006) for q in (TAU * i / n for i in range(n))]
    crown = ((.03, .096, .12), (.036, .0925, .1155), (.062, .0915, .1145), (.09, .087, .108), (.115, .077, .095), (.136, .06, .074), (.15, .037, .046), (.156, .014, .018), (.157, .003, .004))
    brim = ((-.022, .127, .162, .012), (-.017, .1305, .1665, .012), (-.008, .126, .16, .01), (.012, .11, .138, .004))
    surface([ring(-.006, .094, .118), ring(-.02, .122, .157, .012), *(ring(*r) for r in brim), *(ring(*r) for r in crown)], mat or drab)
    # Leather binding along the edge, the folded cloth band and the vent on top.
    surface([ring(*r) for r in ((-.0235, .1265, .1615, .012), (-.0215, .1325, .1685, .012), (-.0155, .1325, .1685, .012), (-.0135, .1285, .1635, .012))], leather, caps=False)
    surface([ring(*r) for r in ((.03, .096, .12), (.031, .1, .1245), (.054, .098, .122), (.056, .092, .115))], band or leather, caps=False)
    cyl((0, y + .15, -.006), (0, y + .161, -.006), .012, mat or drab, .009, n=10)
    with placed(0, y + .08, .106, pitch=-.2):
        cyl((0, 0, 0), (0, 0, .008), .022, signal, n=12)
        capbadge(0, 0, .006, .0175)


def boonie(y=1.45, mat=None):
    bone('head')
    rows = []
    for h, w, d, droop in ((-.012, .15, .16, .03), (-.004, .152, .162, .03), (.012, .09, .108, .006), (.055, .084, .1, 0), (.088, .076, .092, 0), (.1, .05, .062, 0), (.102, .004, .004, 0)):
        rows.append([(w * math.cos(q), y + h - droop * abs(math.cos(q)) ** 2, d * math.sin(q) - .004) for q in (TAU * i / 18 for i in range(18))])
    surface([[(x * .62, yy + .012, z * .62) for x, yy, z in rows[0]], *rows], mat or cloth)
    surface([[(w * math.cos(TAU * i / 18), y + h, d * math.sin(TAU * i / 18) - .004) for i in range(18)] for h, w, d in ((.012, .088, .106), (.014, .094, .112), (.032, .092, .11), (.034, .086, .104))], web, caps=False)


def steelpot(y=1.44, mat=None):
    """Rounded steel helmet with a flared rim and a net over it."""
    bone('head')
    rows = []
    for h, w, d in ((-.052, .094, .118), (-.05, .098, .122), (-.02, .09, .113), (.02, .087, .108), (.06, .078, .097), (.092, .057, .072), (.11, .03, .038), (.115, .003, .004)):
        rows.append([(w * math.cos(q), y + h + (.03 * max(0, math.sin(q)) ** 2 if h < 0 else 0), d * math.sin(q) - .008) for q in (TAU * i / 18 for i in range(18))])
    surface([[(x * .86, yy + .004, z * .86) for x, yy, z in rows[0]], *rows], mat or olive)
    for s in both:
        strap([((s * .07, 1.42, .012), (s, 0, 0)), ((s * .064, 1.36, .034), (s, 0, .3)), ((s * .03, 1.3, .062), (s * .5, -.4, .6)), ((0, 1.29, .07), (0, -.7, .7))], .016, leather, .005)


def neckerchief(mat=None, tail=True):
    bone('chest')
    rows = []
    for h, w, d, f in ((1.195, .085, .075, .02), (1.215, .098, .09, .022), (1.245, .092, .086, .018), (1.268, .072, .07, .012), (1.275, .058, .058, .01)):
        rows.append([(w * math.cos(q), h + .012 * math.sin(3 * q), d * math.sin(q) + f * .4) for q in (TAU * i / 14 for i in range(14))])
    surface(rows, mat or check, caps=False)
    solid([(-.075, 1.215, .075), (.075, 1.215, .075), (-.04, 1.17, .112), (.045, 1.165, .112), (.004, 1.085, .117), (0, 1.2, .098), (0, 1.09, .108)], mat or check, .004)
    if tail:
        solid([(.05, 1.2, .078), (.09, 1.2, .066), (.1, 1.06, .112), (.062, 1.05, .118), (.075, 1.2, .09), (.08, 1.055, .121)], mat or check, .003)


def rucksack(mat=None, roll=True, h=.27, w=.22, d=.12, y=1.06):
    m = mat or sack
    bone('chest')
    box(0, y, -.1 - d / 2, w, h, d, m, .03, top=.88)
    box(0, y + h * .36, -.1 - d * .53, w * .98, h * .3, d * 1.12, m, .025)
    for s in both:
        box(s * w * .52, y - h * .16, -.1 - d * .5, .05, h * .46, d * .7, m, .014)
        box(s * w * .24, y - .01, -.1 - d * 1.08, .02, h * .86, .01, web)
    box(0, y - h * .18, -.1 - d * 1.04, w * .56, h * .36, .035, m, .012)
    if roll:
        cyl((-w * .62, y + h * .62, -.1 - d * .45), (w * .62, y + h * .62, -.1 - d * .45), .046, drab, n=10, bevel=.008)
        for s in both:
            cyl((s * w * .3 - .01, y + h * .62, -.1 - d * .45), (s * w * .3 + .01, y + h * .62, -.1 - d * .45), .049, leather, n=10)


def canteen(x, y, z, yaw=0):
    with placed(x, y, z, yaw):
        loft([(-.022, 0, 0, .02, .03), (-.018, 0, 0, .038, .052), (.018, 0, 0, .038, .052), (.022, 0, 0, .02, .03)], olive, 10, 2.6)
        cyl((0, .05, 0), (0, .068, 0), .014, leather, n=7)
        box(0, 0, 0, .084, .012, .05, web)


def pineapple(x, y, z):
    ball(x, y, z, .022, .029, .022, olive, 8, 6)
    cyl((x, y + .024, z), (x, y + .044, z), .009, gunmetal, n=6)
    box(x + .012, y + .024, z, .006, .036, .009, gunmetal)


def kalashnikov(s=1.12):
    """Curved magazine, wooden furniture, slab-sided receiver."""
    bone('weapon')
    with placed(*GUN, scale=s):
        solid([(a * .017, y, z) for a in both for y, z in ((.012, -.07), (.056, -.07), (.066, -.05), (.066, .1), (.05, .16), (.012, .16))], gunmetal, .004)
        box(0, .068, .02, .026, .012, .13, gunmetal, .004)
        solid([(a * .013, y, z) for a in both for y, z in ((.015, -.03), (.015, .012), (-.07, -.052), (-.07, -.016))], furniture, .005)
        solid([(a * .014, y, z) for a in both for y, z in ((.05, -.07), (.012, -.07), (.03, -.3), (-.07, -.31), (.02, -.12))], furniture, .006)
        box(0, -.02, -.312, .03, .1, .01, gunmetal, .003)
        for i in range(5):
            a = .1 + i * .15
            with placed(0, -.012 - i * .036, .092 + i * i * .0052, pitch=a):
                box(0, 0, 0, .024, .046, .054 - i * .002, gunmetal, .003)
        box(0, .03, .235, .036, .036, .15, furniture, .008)
        box(0, .062, .245, .024, .022, .13, furniture, .006)
        cyl((0, .036, .16), (0, .036, .5), .0095, gunmetal, n=8)
        cyl((0, .062, .3), (0, .06, .38), .008, gunmetal, n=7)
        box(0, .055, .375, .02, .036, .026, gunmetal, .003)
        solid([(a * .008, y, z) for a in both for y, z in ((.03, .43), (.085, .447), (.085, .456), (.03, .47))], gunmetal)
        box(0, .078, .165, .02, .016, .04, gunmetal, .003)
        cyl((0, .036, .49), (0, .036, .53), .013, gunmetal, .011, n=8)
        cyl((0, .036, .528), (0, .036, .532), .007, hole, n=7)
        solid([(a * .006, y, z) for a in both for y, z in ((.012, .02), (-.012, .024), (-.012, .056), (.012, .06))], gunmetal)
        # Sling.
        wire([(.014, .02, -.24), (.05, -.05, -.1), (.055, -.06, .12), (.02, .01, .3)], .006, web, 4)


hole = material('bore', 0x0e0f10, .9, dust=0)
glass = material('lens', 0x2b5f74, .1, dust=0, grime=.3)


def armband(mat=None, side=1, t=.42, width=.2):
    """Red cloth tied round the upper arm, its two ends hanging loose."""
    bone('upL' if side > 0 else 'upR')
    a, b = Vector((side * SHOULDER[0], *SHOULDER[1:])), Vector((side * ELBOW[0], *ELBOW[1:]))
    tube(a, b, [(t - width / 2, .05), (t - width / 2 + .01, .068), (t, .07), (t + width / 2 - .01, .066), (t + width / 2, .048)], mat or signal, 10)
    c = a.lerp(b, t)
    solid([(c.x + side * .05, c.y + .04, -.03), (c.x + side * .062, c.y + .03, -.035), (c.x + side * .075, c.y - .07, -.1), (c.x + side * .1, c.y - .05, -.095), (c.x + side * .08, c.y - .04, -.07)], mat or signal, .003)


def knife(x, y, z, yaw=0, up=False, mat=None):
    """Combat knife in its sheath, handle down when it hangs on the chest."""
    with placed(x, y, z, yaw, roll=0 if up else math.pi):
        box(0, -.045, 0, .026, .12, .014, mat or leather, .004)
        box(0, .018, 0, .042, .01, .016, gunmetal, .002)
        cyl((0, .022, 0), (0, .085, 0), .011, gunmetal, n=8)
        cyl((0, .083, 0), (0, .095, 0), .014, gunmetal, n=8)
