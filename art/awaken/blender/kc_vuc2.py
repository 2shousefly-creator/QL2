"""VU-C2, the mother drone: a slender unmanned aircraft with very long wings,
a wide V for a tail and pairs of small suicide drones under the wing."""
from kc_air import *

coat = material('coat', 0x5a6a5a, .5, wear=.4, dust=.05, dust_top=.2, camo=0x3c4a40, camo_scale=1.1, grime=.35, edge=.01, noise_scale=6, plates=(.5, .007))
under = material('underside', 0x98a39f, .55, wear=.3, dust=.05, dust_top=-9, grime=.4, noise_scale=6)
drone_ = material('dronegrey', 0x707672, .6, wear=.35, dust=.08, grime=.3, edge=.008, noise_scale=9)
bone('body')
# Round nose with the satellite dish inside, then a long thin tail.
skinned([(1.96, 0, .1, .05, .05), (1.9, 0, .11, .15, .14), (1.74, 0, .14, .24, .23), (1.45, 0, .17, .285, .285), (1.1, 0, .16, .27, .27), (.6, 0, .11, .235, .22), (-.2, 0, .08, .21, .2), (-1.0, 0, .1, .19, .18), (-1.55, 0, .13, .16, .16), (-1.78, 0, .14, .1, .1)], coat, 24)
skinned([(1.4, 0, -.03, .16, .1), (.9, 0, -.06, .2, .1), (-.2, 0, -.07, .18, .09), (-1.0, 0, -.03, .13, .08)], under, 16)
skinned([(1.62, 0, .3, .1, .1), (1.4, 0, .36, .16, .12), (1.1, 0, .34, .15, .11), (.8, 0, .26, .08, .06)], drone_, 16)
# Engine intake on the back and exhaust louvres.
skinned([(-.78, 0, .3, .1, .07, 4), (-.95, 0, .3, .13, .1, 3), (-1.4, 0, .27, .1, .08)], coat, 14)
box(0, .3, -.775, .15, .09, .01, hole)
for s in both:
    grille(s * .12, .25, -1.3, .1, .24, 4)
    # Long straight wing in three thin panels with a red tip.
    P0 = [(.12, .46, .13), (.12, -.2, .13), (1.1, .36, .16), (1.1, -.16, .16), (2.3, .2, .21), (2.3, -.12, .21)]
    for a, b in ((0, 2), (2, 4)):
        solid([(s * x, y + d, z) for x, z, y in P0[a:b + 2] for d in ((-.035, .035) if x < 1 else (-.022, .022) if x < 2 else (-.01, .01))], coat, .005)
    solid([(s * x, y + d, z) for x, z, y in ((2.02, .24, .197), (2.02, -.135, .197), (2.32, .2, .212), (2.32, -.125, .212)) for d in (-.02, .02)], red, .003)
    solid([(s * (2.3 + d), y, z) for y, z, d in ((.2, .2, 0), (.2, -.12, 0), (.42, -.02, .05), (.42, -.14, .05)) for d in (d - .01, d + .01)], red, .003)
    solid([(s * x, y + d, z) for x, z, y in ((.5, -.18, .143), (.5, -.26, .143), (1.7, -.15, .184), (1.7, -.21, .184)) for d in (-.006, .008)], under, .002)
    # The two halves of the tail grow out of the body and up, 42 degrees each.
    fin = lambda pts, h, mat, r: solid([(s * (x - d * .67), y + d * .74, z) for x, y, z in pts for d in (-h, h)], mat, r)
    fin(((.07, .17, -1.16), (.07, .17, -1.66), (.76, .79, -1.5), (.76, .79, -1.79)), .017, coat, .004)
    fin(((.585, .633, -1.414), (.585, .633, -1.758), (.775, .804, -1.503), (.775, .804, -1.796)), .021, red, .003)
    fin(((.2, .287, -1.64), (.2, .287, -1.71), (.56, .61, -1.74), (.56, .61, -1.8)), .008, under, .002)
    # Three pylons a side, each with one small drone.
    for i, x in enumerate((.52, .95, 1.4)):
        y = .13 + x * .035
        box(s * x, y - .07, .1, .025, .1, .3, dark, .005)
        n = 2 * i + (s < 0)
        load(0, n, s * x, y - .2, .1)
        with placed(s * x, y - .2, .1):
            cyl((0, 0, -.3), (0, 0, .24), .046, drone_, n=12)
            ball(0, 0, .24, .046, .046, .1, dark, 12, 8)
            cyl((0, 0, .16), (0, 0, .2), .049, red, n=12)
            cyl((0, 0, -.3), (0, 0, -.35), .03, dark, .018, n=9)
            for z, l in ((.12, .3), (-.24, .26)):
                for k in range(2):
                    with placed(0, 0, z, roll=math.pi / 4 + k * math.pi / 2):
                        box(0, 0, 0, l, .008, .075, dark, .002)
            box(0, 0, -.355, .16, .014, .01, steel, yaw=0, roll=.5)
        bone('body')
        mark(0, n, s * x, y - .2, .46)
# A small fin below, badge and belly aerials.
solid([(d, y, z) for d in (-.014, .014) for y, z in ((.0, -1.2), (.0, -1.66), (-.3, -1.5), (-.3, -1.7))], coat, .004)
badge(-.62, .19, .1, .13)
badge(.62, .19, .1, .13)
for z in (.5, -.5):
    solid([(d, y, z + c) for d in (-.006, .006) for y, c in ((-.14, .05), (-.14, -.05), (-.24, -.06), (-.24, -.02))], dark)
bone('eye', (0, -.12, 1.52), 'body')
cyl((0, -.02, 1.52), (0, -.12, 1.52), .1, dark, n=18)
ball(0, -.2, 1.52, .125, .125, .125, dark, 18, 12)
cyl((0, -.19, 1.61), (0, -.19, 1.65), .056, glass, n=14)
cyl((.06, -.24, 1.6), (.06, -.24, 1.63), .026, ruby, n=10)
bone('prop0', (0, .14, -1.84), 'body')
cyl((0, .14, -1.76), (0, .14, -1.9), .075, dark, .05, n=14)
ball(0, .14, -1.9, .05, .05, .09, red, 12, 7)
for q in range(3):
    with placed(0, .14, -1.84, roll=q * TAU / 3):
        solid([(a, y, b) for a, y, b in ((-.025, .05, -.015), (.025, .05, .015), (-.035, .46, -.006), (.03, .46, .006), (-.025, .05, -.005), (.025, .05, .025), (-.035, .46, .002), (.03, .46, .014))], blade)
        box(0, .47, .003, .065, .06, .016, yellow)
bone('gear', (0, -.1, 0), 'body')
for s in both:
    cyl((s * .16, -.06, -.3), (s * .4, -.44, -.32), .022, steel, n=7)
    turned(s * .42, -.46, -.32, [(-.03, .04), (-.03, .09), (.03, .09), (.03, .04)], rubber, 14)
cyl((0, -.06, 1.12), (0, -.44, 1.16), .02, steel, n=7)
turned(0, -.46, 1.16, [(-.03, .04), (-.03, .08), (.03, .08), (.03, .04)], rubber, 14)
finish('kc-vuc2', scale=1.05)
