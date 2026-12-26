"""Owl, the marksman: a cape of leaves and rags over a long scoped rifle."""
from kc_troops import *

rag = material('rag', 0x76803f, .98, camo=0x9a8d55, camo2=0x4f5a2b, camo_scale=11, grime=.4, dust=.15, reach=.1, occlusion=1.4, noise_scale=20)
skeleton((.03, -.02, .24), (-.02, -.05, -.085))
torso(cloth)
arms(cloth, leather, cuff=web)
legs(cloth, leather, sole, gaiter=web)
head()
boonie(mat=rag)
bone('head')
# Face cloth below the eyes.
surface([[(w * math.cos(TAU * i / 14), y, d * math.sin(TAU * i / 14) + z) for i in range(14)] for y, w, d, z in ((1.262, .058, .056, .01), (1.3, .064, .084, .012), (1.35, .068, .094, .004), (1.4, .071, .099, .0), (1.402, .062, .088, .0))], scarf, caps=False)
rng = np.random.default_rng(2)


def tatters(name, ring, length, n, mats_, seed, sway=.35):
    """Strips of cloth and grass that hang from a line of points."""
    bone(name)
    g = np.random.default_rng(seed)
    for i in range(n):
        t = i / n * (len(ring) - 1)
        k = int(t)
        a, b = Vector(ring[k]), Vector(ring[min(k + 1, len(ring) - 1)])
        p = a.lerp(b, t - k)
        out = Vector((p.x, 0, p.z + .01)).normalized()
        side = out.cross(Vector((0, 1, 0))) * g.uniform(.014, .024)
        d = Vector((0, -1, 0)) + out * g.uniform(.05, sway) + side * g.uniform(-9, 9)
        l = length * g.uniform(.65, 1.2)
        m, e = p + d * l * .5 + out * .012, p + d * l
        solid([tuple(v) for v in (p + side, p - side, m + side * 1.1, m - side * 1.1, e, m + out * .008)], mats_[int(g.integers(len(mats_)))])


turn = lambda y, w, d, a0, a1, n=12, z=0: [(w * math.cos(a0 + (a1 - a0) * i / n), y, z + d * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
tatters('head', turn(1.455, .135, .145, -.2, TAU - .2 - 2.2), .13, 20, (rag, leaf, dry, web), 5)
tatters('head', turn(1.52, .08, .09, 0, TAU), .1, 12, (rag, leaf, dry), 7, .7)
bone('chest')
# Cape over the shoulders, open at the front.
rows = []
for y, w, d, z in ((1.262, .07, .062, -.004), (1.245, .13, .1, -.012), (1.205, .235, .12, -.02), (1.12, .245, .135, -.035), (1.0, .235, .15, -.05), (.86, .22, .165, -.06)):
    row = [(w * math.cos(q), y + .012 * math.sin(q * 7), z + d * math.sin(q) * (1 + .06 * math.sin(q * 9))) for q in (math.pi * (.82 + 1.36 * i / 14) for i in range(15))]
    rows.append(row)
cloth_sheet(rows, rag, (0, .012, -.012))
tatters('chest', turn(1.22, .235, .125, math.pi * .8, math.pi * 2.2, 14, -.02), .19, 22, (rag, dry, leaf, web), 11)
tatters('chest', turn(1.08, .245, .15, math.pi * .85, math.pi * 2.15, 14, -.045), .2, 20, (rag, leaf, dry), 13)
tatters('chest', turn(.92, .225, .165, math.pi * .85, math.pi * 2.15, 14, -.055), .2, 18, (rag, leaf, dry), 17)
harness(leather)
for x in (-.07, .0, .07):
    pouch(x, .97, .115, .058, .09, .036, web, yaw=x * 1.6, strap=leather)
for s in both:
    bone('upL' if s > 0 else 'upR')
    a, b = Vector((s * SHOULDER[0], SHOULDER[1], SHOULDER[2])), Vector((s * ELBOW[0], ELBOW[1], ELBOW[2]))
    for i in range(7):
        q = i * .9
        p = a.lerp(b, .12 + .1 * i) + Vector((s * .03 * math.cos(q), .045, .045 * math.sin(q)))
        w = Vector((0, 0, .016))
        tip = p + Vector((s * .05, -.11, .02 * math.sin(q * 3)))
        solid([tuple(v) for v in (p + w, p - w, tip, p + Vector((s * .012, .004, 0)))], (rag, leaf, dry)[i % 3])
bone('hips')
waistbelt(leather, gunmetal)
canteen(-.13, .82, -.05, 1.3)
box(.128, .79, -.02, .03, .17, .045, leather, .008)
cyl((.128, .87, -.02), (.128, .93, -.02), .013, furniture, n=7)
# Radio pack under the cape with a whip aerial, and spare rounds as long as a hand.
bone('chest')
box(0, 1.05, -.2, .2, .24, .1, leather, .02)
cyl((-.08, 1.16, -.2), (-.1, 1.72, -.3), .006, gunmetal, .003, n=4)
bedroll_ = cyl((-.15, 1.2, -.22), (.15, 1.2, -.22), .05, rag, n=9, bevel=.012)
for i in range(5):
    cyl((-.09 + i * .042, 1.0 + i * .035, .118), (-.075 + i * .042, 1.075 + i * .035, .11), .0125, star, .004, n=7)
bone('weapon')
with placed(*GUN, scale=1.12):
    # Skeleton stock with a cheek rest, long barrel, scope and folding legs.
    solid([(a * .016, y, z) for a in both for y, z in ((.008, -.07), (.05, -.07), (.056, -.04), (.056, .14), (.008, .16))], gunmetal, .004)
    solid([(a * .012, y, z) for a in both for y, z in ((.012, -.03), (.012, .006), (-.07, -.05), (-.07, -.018))], furniture, .005)
    solid([(a * .013, y, z) for a in both for y, z in ((.05, -.07), (.026, -.07), (.045, -.37), (.02, -.37))], furniture, .005)
    solid([(a * .012, y, z) for a in both for y, z in ((.0, -.07), (-.06, -.36), (-.085, -.37), (-.02, -.07))], furniture, .005)
    box(0, -.02, -.375, .028, .15, .02, leather, .006)
    box(0, .062, -.22, .034, .02, .12, leather, .006)
    box(0, -.03, .075, .022, .08, .07, gunmetal, .004, pitch=.1)
    for z in (.2, .3):
        box(0, .03, z, .036, .042, .095, furniture, .008)
    cyl((0, .034, .16), (0, .034, .96), .0165, gunmetal, .013, n=9)
    for i in range(6):
        cyl((0, .034, .3 + i * .045), (0, .034, .318 + i * .045), .023, gunmetal, n=9)
    for z in (.44, .56):
        box(0, .034, z, .026, .026, .05, rag, .006)
    # Muzzle brake with two chambers.
    for q in range(2):
        solid([(a * w, .034 + b * h, z + q * .065) for a in both for b in both for w, h, z in ((.034, .016, .95), (.018, .022, .95), (.03, .014, .99), (.016, .02, .99))], gunmetal, .003)
    cyl((0, .034, .94), (0, .034, 1.07), .019, gunmetal, n=9)
    cyl((0, .034, 1.069), (0, .034, 1.073), .011, hole, n=8)
    box(0, .034, .1, .05, .066, .22, gunmetal, .008)
    box(0, .08, .03, .016, .03, .1, gunmetal)
    cyl((0, .116, -.1), (0, .116, .17), .021, gunmetal, n=10)
    cyl((0, .116, .12), (0, .116, .24), .026, gunmetal, .037, n=12)
    cyl((0, .116, .238), (0, .116, .243), .032, glass, n=12)
    cyl((0, .116, -.1), (0, .116, -.16), .024, gunmetal, .029, n=12)
    box(0, .13, .03, .018, .024, .022, gunmetal)
    for s in both:
        cyl((0, .02, .38), (s * .1, -.19, .42), .007, gunmetal, n=6)
        box(s * .1, -.192, .42, .02, .01, .03, gunmetal)
    for i in range(5):
        p = Vector((.012 * (-1) ** i, .05, .33 + i * .07))
        solid([tuple(p), tuple(p + Vector((.03 * (-1) ** i, -.07, .03))), tuple(p + Vector((0, -.02, .04))), tuple(p + Vector((.012, .01, .01)))], (leaf, dry, rag)[i % 3])
finish('kc-owl', 768)
