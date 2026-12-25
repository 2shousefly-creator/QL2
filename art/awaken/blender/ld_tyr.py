"""Tyr, the anti-armour trooper: twin nova tubes over armoured shoulders."""
from ld_ares import *

if __name__ == '__main__':
    group('body')
    torso(pack=False)
    # Both fists close around the control grips below the tubes.
    for s in both:
        organic([((s * .23, .95, .02), (s * .34, .82, .14), .07, .062), ((s * .34, .82, .14), (s * .3, 1.02, .3), .06, .05)], suit, .018, 170)
        ball(s * .3, 1.055, .31, .058, .06, .06, graphite, 8, 5)
        # Launcher tube: ceramic sleeve, cobalt band, lit muzzle.
        x, y = s * .3, 1.18
        box(x, y - .1, -.02, .1, .1, .3, graphite, .02)
        cyl((x, y, -.5), (x, y, .5), .1, plate, n=14, bevel=.012)
        cyl((x, y, -.58), (x, y, -.46), .125, graphite, .1, n=14)
        cyl((x, y, -.59), (x, y, -.575), .09, ember, n=12)
        cyl((x, y, .42), (x, y, .62), .125, graphite, n=14, bevel=.01)
        cyl((x, y, .6), (x, y, .63), .092, cyan, .08, n=12)
        for z in (-.26, .22):
            cyl((x, y, z - .045), (x, y, z + .045), .108, crest, n=14)
        for i in range(3):
            box(x, y + .1, -.1 + i * .09, .1, .03, .045, graphite, .006)
        box(x + s * .1, y, .1, .02, .035, .26, cyan)
    # Reactor spine that feeds the tubes.
    solid([(s * x, y, z) for s in both for x, y, z in ((.17, .72, -.15), (.2, 1.02, -.15), (.13, .72, -.34), (.17, 1.0, -.36), (.12, 1.1, -.2))], graphite, .018)
    cyl((0, .8, -.36), (0, 1.02, -.36), .07, cyan, n=12)
    for y in (.8, .91, 1.02):
        cyl((0, y - .015, -.36), (0, y + .015, -.36), .082, plate, n=12)
    for s in both:
        wire([(s * .1, 1.0, -.32), (s * .22, 1.08, -.42), (s * .3, 1.12, -.36)], .022, gun, 6)
    cyl((.12, 1.27, -.02), (.12, 1.4, -.02), .008, gun, n=5)
    box(.115, 1.21, .12, .05, .05, .1, gun, .01)
    cyl((.115, 1.21, .17), (.115, 1.21, .18), .02, cyan, n=8)
    legs()
    finish('ld-tyr', yaw=.6)
