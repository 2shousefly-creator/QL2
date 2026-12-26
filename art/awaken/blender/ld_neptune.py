"""Neptune, the battleship: three gun houses and a citadel of light."""
from kit import state
state['clean'] = True
from ld_fleet import *
from hulls import *

keel = material('keel', 0x1f4f86, .6, wear=.2, dust=0, grime=.4, noise_scale=5)
deckm = material('deck', 0x6f7c88, .7, wear=.25, dust=0, grime=.4, noise_scale=6, plates=(.42, .012))
bone('body')
S = [(-4.2, .62, .82, .5, .1, -.1), (-3.5, .98, .78, .86, .06, -.34), (-2.2, 1.24, .74, 1.14, .04, -.42), (-.4, 1.38, .74, 1.28, .04, -.44), (1.1, 1.24, .78, 1.1, .05, -.44),
     (2.3, .92, .88, .7, .08, -.4), (3.3, .5, 1.0, .3, .16, -.3), (4.05, .12, 1.12, .05, .3, -.1), (4.34, .02, 1.16, .01, .5, .2)]
hull(S, hull_, keel, deckm, .07, foot=graphite)
for s in both:
    wire([(s * (cw + (w - cw) * .34 + .012), cy + (y - cy) * .34, z) for z, w, y, cw, cy, ky in S[:-1]], .02, glow, 4)
    # Armour belt in sloped plates.
    for i in range(6):
        z = -2.1 + i * .58
        solid([(s * x, y, z + d) for x, y, d in ((1.36 - abs(z + .3) * .07, .62, -.27), (1.36 - abs(z + .3) * .07, .62, .27), (1.34 - abs(z + .3) * .08, .26, -.24), (1.34 - abs(z + .3) * .08, .26, .24), (1.41 - abs(z + .3) * .07, .6, -.26), (1.41 - abs(z + .3) * .07, .6, .26), (1.4 - abs(z + .3) * .08, .28, -.23), (1.4 - abs(z + .3) * .08, .28, .23))], cobalt if i in (1, 4) else grey, .01)
    rail([(s * .56, .8, -4.1), (s * .92, .76, -3.5), (s * 1.12, .73, -2.8)], .14, steel)
    rail([(s * .82, .86, 2.5), (s * .5, .98, 3.2), (s * .16, 1.1, 3.95)], .14, steel)
    lightbar(s * .3, .84, 3.5, .14, yaw=s * 1.15)
    for i, x in enumerate((.3, .72)):
        n = (0 if s < 0 else 2) + i
        bone(f'prop{n}', (s * x, -.22, -3.96 + i * .4), 'body')
        cyl((s * x, -.22, -3.86 + i * .4), (s * x, -.22, -4.02 + i * .4), .06, steel, .03, n=10)
        for q in range(5):
            with placed(s * x, -.22, -3.96 + i * .4, roll=q * TAU / 5):
                box(0, .1, 0, .08, .15, .014, steel, yaw=.5)
        bone('body')
    solid([(s * .3 + d, y, z) for d in (-.025, .025) for y, z in ((.1, -4.05), (.1, -4.25), (-.4, -4.1), (-.4, -4.24))], graphite)
    # Anchor and hawse.
    cyl((s * .24, .82, 3.62), (s * .2, .82, 3.66), .07, graphite, n=12)
# Citadel in steps.
slab([(.86, .72, .12), (.92, .72, -1.36), (.74, 1.22, -.0), (.78, 1.22, -1.3), (.6, .74, .3)], hull_, .025)
slab([(.56, 1.2, -.06), (.6, 1.2, -1.1), (.38, 1.86, -.3), (.4, 1.86, -.86)], hull_, .02)
slab([(.42, 1.84, -.24), (.44, 1.84, -.84), (.36, 2.1, -.34), (.36, 2.1, -.8), (.46, 1.94, -.3)], grey, .015)
slab([(.18, 2.08, -.42), (.2, 2.08, -.78), (.08, 2.78, -.56), (.09, 2.78, -.72)], graphite, .015)
solid([(s * a, y, z) for s in both for a, y, z in ((.4, 1.93, -.265), (.36, 2.05, -.315), (.4, 1.935, -.245), (.36, 2.055, -.295))], visor, .003)
solid([(s * a, y, z) for s in both for a, y, z in ((.48, 1.36, -.095), (.42, 1.62, -.19), (.48, 1.365, -.07), (.42, 1.625, -.165))], visor, .004)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.455, 1.9, -.32), (.385, 2.05, -.36), (.45, 1.9, -.78), (.38, 2.05, -.76), (.47, 1.905, -.32), (.4, 2.055, -.36), (.465, 1.905, -.78), (.395, 2.055, -.76))], visor, .003)
    solid([(s * a, y, z) for a, y, z in ((.85, .84, -.16), (.79, 1.14, -.2), (.89, .84, -1.1), (.8, 1.14, -1.06), (.868, .845, -.16), (.805, 1.145, -.2), (.905, .845, -1.1), (.818, 1.145, -1.06))], cobalt, .004)
    wire([(s * .75, 1.235, .0), (s * .79, 1.235, -1.28)], .014, glow, 4)
    with placed(s * .5, 1.54, -.62, yaw=s * math.pi / 2, pitch=-.28):
        cyl((0, 0, .04), (0, 0, .08), .2, graphite, n=8)
        cyl((0, 0, .078), (0, 0, .088), .16, cobalt, n=8)
    # Side batteries of close guns.
    for z in (-.1, -.62, -1.14):
        cyl((s * 1.08, .72, z), (s * 1.08, .82, z), .13, graphite, n=14)
        solid([(s * 1.08 + q * a, y, z + d) for q in both for a, y, d in ((.09, .82, -.1), (.09, .82, .1), (.06, 1.0, -.08), (.06, .98, .06))], hull_, .012)
        for q in both:
            cyl((s * 1.12, .9, z + q * .03), (s * 1.42, .94, z + q * .03), .016, graphite, n=7)
    aerial(0 if s < 0 else 1, s * .34, 2.08, -.74, .8)
    solid([(s * (.2 + d), y, z) for d in (-.12, .12) for y, z in ((1.2, -1.02), (1.2, -1.34), (1.62, -1.1), (1.6, -1.34))], graphite, .015)
    box(s * .2, 1.62, -1.22, .18, .02, .18, hot)
# Ram bow with a cobalt crest.
solid([(s * a, y, z) for s in both for a, y, z in ((.12, 1.0, 3.8), (.1, .2, 3.7), (.02, 1.22, 4.3), (.02, .3, 4.86), (.05, .0, 4.1))], graphite, .012)
solid([(s * a, y, z) for s in both for a, y, z in ((.13, 1.06, 3.7), (.13, 1.12, 3.7), (.03, 1.24, 4.4), (.03, 1.3, 4.42))], cobalt, .006)
for s in both:
    wire([(s * .1, .86, 3.95), (s * .045, .5, 4.55)], .016, glow, 4)
    # Missile cells beside the citadel, lids lit at the seams.
    for i in range(4):
        z = -1.62 - i * .0
        for j in range(2):
            c = (s * (.3 + i * .22), .8, -1.5 - j * .22)
            if i < 3:
                box(c[0], .77, c[2], .19, .06, .19, hull_ if (i + j) % 2 else cobalt, .008)
                box(c[0], .803, c[2], .12, .01, .02, glow)
    # Wing bridges and armoured buttresses.
    solid([(s * a, y, z) for a, y, z in ((.4, 1.84, -.3), (.98, 1.8, -.36), (.4, 1.84, -.72), (.98, 1.8, -.64), (.4, 1.98, -.32), (.94, 1.95, -.38), (.4, 1.98, -.7), (.94, 1.95, -.62))], hull_, .014)
    solid([(s * a, y, z) for a, y, z in ((.94, 1.82, -.37), (1.0, 1.82, -.37), (.94, 1.93, -.4), (.985, 1.93, -.4), (.94, 1.82, -.63), (1.0, 1.82, -.63), (.94, 1.93, -.61), (.985, 1.93, -.61))], visor, .004)
    solid([(s * a, y, z) for a, y, z in ((.56, 1.22, .02), (.7, 1.22, -.06), (.56, 1.22, -1.0), (.7, 1.22, -.96), (.42, 2.0, -.42), (.48, 1.96, -.44), (.42, 2.0, -.7), (.48, 1.96, -.68))], cobalt, .01)
    # Point defence domes on the wings of the bridge.
    ball(s * .8, 2.03, -.5, .12, .12, .12, graphite, 14, 8)
    for q in both:
        cyl((s * (.8 + q * .04), 2.05, -.42), (s * (.8 + q * .04), 2.08, -.1), .018, steel, n=6)
box(0, 2.5, -.62, .7, .035, .06, graphite, .006)
for s in both:
    box(s * .34, 2.52, -.62, .035, .035, .045, amber if s > 0 else blue)
emblem(0, .735, -3.2, .3)
bone('dish', (0, 2.84, -.64), 'body')
cyl((0, 2.76, -.64), (0, 2.86, -.64), .05, steel, n=10)
slab([(.42, 2.86, -.6), (.42, 3.0, -.6), (.34, 2.86, -.69), (.34, 2.98, -.7)], hull_, .008)
box(0, 2.93, -.59, .74, .07, .012, glow)
bone('body')
# Three houses with two heavy guns each; the last one looks astern.
for i, (z, y, d) in enumerate(((2.05, .84, 1), (.72, 1.16, 1), (-2.1, .72, -1))):
    bone('body')
    cyl((0, y - .5, z), (0, y + .02, z), .56, grey, n=26)
    here = bone(f'turret{i}', (0, y, z), 'body', k=0 if d > 0 else round(math.pi, 5))
    f = lambda q: z + d * q
    slab([(.36, y + .02, f(.62)), (.6, y + .02, f(.18)), (.58, y + .02, f(-.58)), (.3, y + .34, f(.4)), (.48, y + .42, f(.1)), (.46, y + .42, f(-.5)), (.64, y + .2, f(.14)), (.6, y + .2, f(-.62))], hull_, .02)
    solid([(q * a, h, f(c)) for q in both for a, h, c in ((.3, y + .435, .14), (.28, y + .435, -.36), (.3, y + .42, .14), (.28, y + .42, -.36))], cobalt, .004)
    for q in both:
        wire([(q * .655, y + .21, f(.12)), (q * .615, y + .21, f(-.6))], .013, glow, 4)
        box(q * .66, y + .32, f(-.2), .16, .08, .1, graphite, .01)
        box(q * .74, y + .32, f(-.2), .02, .06, .07, visor)
    hatch(-.18, y + .43, f(-.1), .09)
    bone(f'gun{i}', (0, y + .24, f(.42)), f'turret{i}')
    for n, q in enumerate(both):
        # The left gun of a house stays its left gun when it looks astern.
        x = q * .24 * d
        bone(f'gun{i}')
        solid([(x + p * a, h, f(c)) for p in both for a, h, c in ((.12, y + .12, .36), (.12, y + .38, .26), (.08, y + .16, .74), (.08, y + .32, .72))], graphite, .012)
        bone(f'barrel{2 * i + n}', (x, y + .24, f(.6)), f'gun{i}', k=.36 * d)
        cyl((x, y + .24, f(.6)), (x, y + .24, f(1.04)), .1, hull_, .088, n=8)
        cyl((x, y + .24, f(1.0)), (x, y + .24, f(1.7)), .066, graphite, .058, n=14)
        for t in (1.0, 1.24):
            cyl((x, y + .24, f(t)), (x, y + .24, f(t + .05)), .082, cobalt, n=14)
        for t in (1.12, 1.36, 1.46):
            cyl((x, y + .24, f(t)), (x, y + .24, f(t + .035)), .078, blue, n=12)
        cyl((x, y + .24, f(1.6)), (x, y + .24, f(1.74)), .092, graphite, n=8)
        cyl((x, y + .24, f(1.738)), (x, y + .24, f(1.742)), .055, hole, n=12)
finish('ld-neptune', scale=1.05)
