"""T-90S, the main battle tank: low and wide, a welded turret under a wedge of
reactive bricks and two red eyes that dazzle guided missiles."""
from kc_fleet import *

WHEELS = [.98, .6, .22, -.16, -.54, -.92]
runninggear(.78, .3, WHEELS, .185, (1.36, .4, .15), (-1.3, .4, .165), 58, low=.03, returns=([.62, -.06, -.7], .52, .05))
bone('body')
# Hull tub, glacis and engine deck.
slab([(.6, .22, 1.06), (.6, .22, -1.26), (.6, .46, 1.5), (.62, .7, .94), (.62, .72, -1.36), (.6, .4, -1.46), (.6, .6, -1.46)], paint, .02)
slab([(.62, .64, .96), (.94, .64, .98), (.94, .71, .9), (.62, .74, .86), (.62, .66, -1.38), (.94, .66, -1.36), (.94, .72, -1.3), (.62, .75, -1.32)], paint, .014)
mudguard(.6, .95, .63, -1.32, 1.06, nose=.34, drop=.16)
bricks([(x, .565 + .088 * r, 1.33 - .19 * r, 0, .43) for r in range(3) for x in (-.44, -.22, 0, .22, .44)], size=(.2, .05, .17))
box(0, .5, 1.475, 1.0, .1, .035, dark, .01)
for s in both:
    # Rubber skirts carry square plates in front and hang free behind.
    for i in range(3):
        z = .84 - i * .36
        solid([(s * a, y, z + d) for a, y in ((.955, .7), (1.0, .7), (1.012, .34), (.97, .34)) for d in (-.17, .17)], paint if i % 2 else plain, .008)
        for d in (-.1, .1):
            for h in (.6, .44):
                cyl((s * 1.0, h, z + d), (s * 1.02, h, z + d), .014, steel, n=6)
    for i in range(4):
        z = -.24 - i * .3
        solid([(s * a, y, z + d) for a, y in ((.955, .7), (.975, .7), (.985, .42), (.965, .42)) for d in (-.145, .145)], rubber, .006)
    # A red band runs along the top of the skirts.
    solid([(s * a, y, z) for a in (.96, 1.0) for y in (.69, .735) for z in (.98, -1.3)], red, .005)
    headlight(s * .52, .68, 1.12, .05)
    solid([(s * a, y, z) for a in (.44, .5) for y, z in ((.38, 1.46), (.5, 1.49), (.46, 1.56), (.36, 1.54))], dark, .006)
    # External drums on brackets over the stern.
    fueldrum(s * .34, .8, -1.56, .6, .135)
    for q in (.14, .54):
        solid([(s * q + d, y, z) for d in (-.015, .015) for y, z in ((.6, -1.44), (.68, -1.44), (.7, -1.66), (.65, -1.66))], dark)
    box(s * .78, .78, -.6, .3, .1, .62, plain, .016)
    box(s * .78, .78, .12, .3, .1, .5, plain, .016)
    for z in (-.8, -.4, -.02, .26):
        box(s * .935, .79, z, .012, .05, .035, dark)
    box(s * .52, .6, -1.47, .1, .06, .02, ruby, .004)
log(0, .56, -1.52, 1.24, .07)
grille(0, .755, -.86, .9, .5, 8)
box(0, .755, -1.22, .86, .025, .12, dark, .006)
cable([(-.56, .77, .78), (-.6, .79, .3), (-.58, .8, -.5), (-.48, .8, -1.2)])
cable([(.56, .77, .78), (.6, .79, .3), (.58, .8, -.5), (.48, .8, -1.2)])
hatch(0, .735, .72, .13)
solid([(s * a, y, z) for s in both for a, y, z in ((.94, .52, -.9), (.99, .52, -.9), (.94, .62, -.9), (.99, .62, -.9), (.94, .52, -1.16), (.99, .52, -1.16), (.94, .62, -1.16), (.99, .62, -1.16))][:0] or [(.0, .3, 1.2), (.01, .3, 1.2), (.0, .31, 1.2), (.0, .3, 1.21)], dark)
cyl((0, .73, .06), (0, .8, .06), .6, dark, n=30)

bone('turret', (0, .8, .06))
# Welded turret: broad cheeks, tapering to a low bustle.
slab([(.3, .8, .72), (.64, .8, .36), (.68, .8, -.24), (.46, .8, -.62), (.3, 1.06, .62), (.6, 1.08, .3), (.62, 1.08, -.26), (.42, 1.06, -.6), (.2, 1.13, .24), (.42, 1.14, -.1), (.34, 1.13, -.46)], paint, .02)
# The wedge: two rows of angled reactive plates on each cheek, brought
# together in front of the gun like an arrowhead.
for s in both:
    for i, (x, z, yaw) in enumerate(((.33, .83, .42), (.52, .7, .62), (.69, .52, .84), (.79, .29, 1.15))):
        with placed(s * x, .985, z, s * yaw):
            solid([(a * .115, y, d) for a in both for y, d in ((-.13, .03), (-.12, -.1), (.02, .1), (.13, -.05), (.12, -.12))], paint if i % 2 else plain, .01)
            for a in both:
                cyl((a * .07, -.03, .07), (a * .07, -.035, .085), .012, steel, n=5)
    bricks([(s * (.24 + .19 * i), 1.135 - .008 * i, .5 - .13 * i, s * .45, .12) for i in range(3)], size=(.17, .045, .15))
    bricks([(s * .665, 1.02, .08 - i * .18, 0, 0) for i in range(3)], size=(.1, .13, .16))
    # Red eyes: infrared lamps beside the gun, unmistakable from afar.
    box(s * .245, 1.03, .82, .17, .17, .13, dark, .014)
    box(s * .245, 1.03, .888, .135, .135, .02, ruby, .008)
    for q in (-.045, 0, .045):
        box(s * .245 + q, 1.03, .9, .008, .14, .006, dark)
    box(s * .245, 1.13, .82, .19, .022, .16, plain, .005)
    # Smoke tubes on the flank and bins round the back.
    dischargers(s * .66, .93, -.14, s, 4)
    dischargers(s * .62, 1.04, -.2, s, 3, .026)
    solid([(s * a, y, z) for a, y, z in ((.62, .84, -.24), (.76, .84, -.3), (.5, .84, -.72), (.64, .84, -.68), (.6, 1.05, -.26), (.74, 1.05, -.31), (.48, 1.05, -.7), (.62, 1.05, -.67))], plain, .016)
    solid([(s * a, y, z) for a, y, z in ((.745, .9, -.3), (.765, .9, -.31), (.65, .9, -.665), (.665, .9, -.67), (.74, 1.0, -.31), (.76, 1.0, -.315), (.645, 1.0, -.66), (.66, 1.0, -.665))], red, .004)
box(0, .93, -.72, .74, .2, .16, plain, .02)
cyl((-.42, 1.0, -.86), (.42, 1.0, -.86), .07, green, n=14, bevel=.012)
for x in (-.26, .26):
    cyl((x - .012, 1.0, -.86), (x + .012, 1.0, -.86), .075, dark, n=14)
bedroll(0, 1.09, -.74, .6, .05)
hatch(-.24, 1.115, -.06, .13)
hatch(.22, 1.13, -.1, .15)
box(-.26, 1.18, .26, .16, .12, .18, dark, .014)
cyl((-.26, 1.19, .35), (-.26, 1.19, .362), .044, glass, n=12)
box(.0, 1.17, .16, .12, .1, .13, plain, .012)
box(.0, 1.18, .235, .08, .05, .012, glass)
cyl((.02, 1.12, -.42), (.02, 1.38, -.42), .016, dark, n=6)
ball(.02, 1.39, -.42, .03, .04, .03, plain, 8, 6)
badge(0, 1.147, -.26, .1)
net([(.4, 1.14, -.4), (-.44, 1.12, -.34), (.1, 1.06, -.78), (-.36, 1.02, -.8), (.5, 1.1, .16)], 3, .14)
aerial(0, -.34, 1.08, -.56, 1.0, 'turret')
pennant(1, .38, 1.08, -.54, 1.0, parent='turret')
# Remote 12.7 mm gun on the commander's cupola.
bone('ring1', (.22, 1.2, -.1), 'turret')
cyl((.22, 1.19, -.1), (.22, 1.24, -.1), .12, dark, .1, n=16)
box(.31, 1.3, -.12, .05, .14, .14, plain, .01)
bone('tilt1', (.22, 1.34, -.08), 'ring1')
box(.22, 1.34, -.08, .075, .09, .34, dark, .01)
box(.13, 1.33, -.08, .1, .12, .16, green, .01)
cyl((.22, 1.345, .08), (.22, 1.345, .56), .018, dark, n=8)
for i in range(4):
    cyl((.22, 1.345, .12 + i * .045), (.22, 1.345, .135 + i * .045), .032, dark, n=9)
cyl((.22, 1.345, .55), (.22, 1.345, .62), .026, dark, .02, n=9)
mark(1, 0, .22, 1.345, .63)

bone('gun', (0, .98, .6), 'turret')
box(0, .98, .66, .32, .28, .22, dark, .036)
box(0, 1.12, .64, .35, .045, .22, canvas, .016)
# The gun: sleeved in four lengths, the evacuator two thirds of the way out.
bone('barrel0', (0, .98, .74), 'gun', k=.42)
r, z0, z1 = .087, .72, 3.02
cyl((0, .98, z0), (0, .98, z1), r, green, r * .93, n=18)
for a, b in ((.74, 1.12), (1.16, 1.54), (1.58, 1.98), (2.42, 2.86)):
    cyl((0, .98, a), (0, .98, b), r * 1.26, plain, n=16, bevel=.008)
    for q in (a + .015, b - .03):
        cyl((0, .98, q), (0, .98, q + .02), r * 1.36, dark, n=16)
cyl((0, .98, 2.02), (0, .98, 2.07), r * 1.1, green, r * 1.72, n=18)
cyl((0, .98, 2.07), (0, .98, 2.32), r * 1.72, green, n=18)
cyl((0, .98, 2.32), (0, .98, 2.38), r * 1.72, green, r * 1.1, n=18)
cyl((0, .98, 2.16), (0, .98, 2.23), r * 1.78, red, n=18)
cyl((0, .98, z1 - .1), (0, .98, z1), r * 1.2, dark, n=16)
cyl((0, .98, z1), (0, .98, z1 + .004), r * .74, hole, n=14)
box(0, 1.1, z1 - .06, .036, .05, .07, dark, .004)
mark(0, 0, 0, .98, z1 + .01)
finish('kc-t90', scale=1.16)
