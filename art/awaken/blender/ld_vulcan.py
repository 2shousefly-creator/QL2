"""Vulcan, the plasma-fire trooper: heat tanks, ember visor, wide projector."""
from ld_ares import *

tank = material('tank', 0xe2702a, .42, wear=.5, bare=0xa89c90, dust=.1, grime=.3, reach=.12, edge=.008)
brass = material('brass', 0xc79a48, .4, wear=.4, dust=.05, reach=.1)

if __name__ == '__main__':
    group('body')
    torso(pack=False)
    organic([((-.23, .95, .02), (-.28, .78, .1), .07, .062), ((-.28, .78, .1), (-.14, .78, .32), .06, .05)], suit, .018, 170)
    organic([((.23, .95, .02), (.27, .79, .16), .07, .062), ((.27, .79, .16), (.0, .82, .5), .06, .048)], suit, .018, 170)
    ball(-.12, .78, .33, .055, .055, .06, graphite, 8, 5)
    ball(-.03, .83, .52, .055, .05, .06, graphite, 8, 5)
    # Heat apron and collar guard.
    solid([(s * x, y, z) for s in both for x, y, z in ((.1, .7, .15), (.15, .6, .1), (.07, .44, .13), (.11, .7, .19), (.16, .59, .14), (.08, .43, .165))], tank, .01)
    for s in both:
        solid([(s * x, y, z) for x, y, z in ((.13, 1.03, .13), (.22, 1.02, .0), (.12, 1.14, .1), (.19, 1.14, -.02), (.2, 1.02, -.14), (.16, 1.13, -.13))], crest, .012)
    box(0, 1.178, .184, .115, .03, .012, ember)
    # Twin fuel cells with gauges, valves and a shield plate between them.
    box(0, .9, -.24, .34, .42, .1, graphite, .02)
    for s in both:
        cyl((s * .125, .66, -.34), (s * .125, 1.14, -.34), .105, tank, n=14, bevel=.03)
        cyl((s * .125, 1.14, -.34), (s * .125, 1.21, -.34), .045, brass, n=9)
        for y in (.76, 1.0):
            cyl((s * .125, y - .02, -.34), (s * .125, y + .02, -.34), .112, gun, n=14)
        box(s * .125, .88, -.448, .04, .14, .015, ember)
        wire([(s * .125, 1.2, -.34), (s * .24, 1.17, -.24), (s * .33, .96, -.06), (s * .24, .76, .2), (-.06, .74, .42)], .026, gun, 7)
    # Projector.
    x, y = -.08, .87
    box(x, y, .3, .1, .13, .34, gun, .02)
    box(x, y + .075, .3, .06, .03, .26, crest, .006)
    cyl((x, y, .44), (x, y, .82), .058, plate, .05, n=12)
    for i in range(4):
        cyl((x, y, .5 + i * .08), (x, y, .53 + i * .08), .072, tank if i % 2 else gun, n=12)
    cyl((x, y, .8), (x, y, .98), .05, gun, .1, n=14)
    cyl((x, y, .965), (x, y, .985), .078, ember, .06, n=12)
    cyl((x, y - .08, .56), (x, y - .07, .98), .014, brass, n=6)
    legs()
    finish('ld-vulcan', yaw=.6)
