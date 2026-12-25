"""Ares, the shock trooper: sealed power armour, arm shield and rifle."""
from federation import *

suit = material('suit', 0x3b434d, .8, grime=.4, noise_scale=14, dust=.2, dust_top=.4, occlusion=1.5, reach=.14)
plate = material('plate', 0xbac0c2, .4, wear=.6, bare=0x737a82, dust=.18, dust_top=.4, grime=.2, noise_scale=9, edge=.01, reach=.14)
crest = material('crest', 0x2668bd, .36, wear=.5, bare=0xb4bec6, dust=.08, grime=.2, noise_scale=9, edge=.01, reach=.14)
gun = material('rifle', 0x30353b, .42, wear=.7, dust=.05, reach=.08, edge=.007)

def torso(pack=True):
    organic([((-.075, .56, -.01), (.075, .56, -.01), .11, .11), ((0, .58, -.01), (0, .76, .01), .125, .13),
             ((0, .76, .01), (0, .94, .01), .13, .15), ((0, .95, .02), (0, 1.08, .03), .08, .07)], suit, .022, 340)
    # Chest, collar and abdomen plates with a lit core.
    solid([(s * x, y, z) for s in both for x, y, z in ((.12, .75, .13), (.21, .84, .13), (.2, .98, .1), (.09, 1.02, .13), (.1, .76, .19), (.15, .88, .215), (.1, .97, .185))], plate, .012)
    solid([(s * x, y, z) for s in both for x, y, z in ((.19, .8, -.12), (.2, 1.0, -.12), (.17, 1.03, .04), (.14, .78, -.17), (.15, .99, -.18))], plate, .012)
    box(0, .895, .213, .09, .035, .02, cyan)
    for s in both:
        box(s * .085, .93, .197, .035, .075, .02, crest, .004, roll=-s * .3)
        box(s * .13, .63, .05, .12, .13, .15, plate, .02, roll=s * .12)
    for i in range(2):
        box(0, .735 - i * .075, .122, .17 - i * .02, .06, .05, graphite, .01)
    box(0, .6, .12, .1, .07, .03, crest, .01)
    # Layered pauldrons.
    for s in both:
        ball(s * .27, .965, .01, .115, .115, .15, plate, 12, 6, -.25)
        solid([(s * x, y, z) for x, y in ((.2, 1.075), (.27, 1.092), (.345, 1.055), (.33, 1.03)) for z in (-.055, .075)], crest, .006)
        box(s * .3, .79, .06, .1, .13, .13, plate, .025, roll=s * .15)
    # Helmet with a wrapped visor and a blue crown ridge.
    ball(0, 1.17, .03, .125, .15, .145, plate, 14, 8)
    solid([(s * x, y, z) for s in both for x, y, z in ((.1, 1.215, .13), (.115, 1.15, .115), (.05, 1.205, .178), (.055, 1.145, .175), (.085, 1.18, .02))], glass, .006)
    box(0, 1.178, .176, .075, .014, .012, cyan)
    solid([(s * x, y, z) for s in both for x, y, z in ((.03, 1.33, -.06), (.025, 1.345, .06), (.035, 1.25, .165), (.03, 1.2, -.125), (.03, 1.24, .1))], crest, .006)
    solid([(s * x, y, z) for s in both for x, y, z in ((.05, 1.045, .16), (.085, 1.1, .1), (.06, 1.115, .165), (.07, 1.04, .08))], graphite, .008)
    for s in both:
        cyl((s * .115, 1.16, .02), (s * .145, 1.16, .02), .042, graphite, .034, n=8)
    if not pack:
        return
    # Reactor pack.
    solid([(s * x, y, z) for s in both for x, y, z in ((.15, .72, -.15), (.17, 1.06, -.15), (.11, .74, -.3), (.14, 1.03, -.32), (.12, 1.1, -.2))], graphite, .018)
    for s in both:
        cyl((s * .1, .78, -.29), (s * .1, 1.09, -.29), .058, plate, .05, n=10)
        cyl((s * .1, 1.09, -.29), (s * .1, 1.115, -.29), .036, cyan, n=8)
    box(0, .9, -.325, .05, .17, .02, crest)


def arms():
    organic([((-.23, .95, .02), (-.27, .77, .08), .066, .058), ((-.27, .77, .08), (-.12, .8, .31), .056, .046)], suit, .018, 170)
    organic([((.23, .95, .02), (.28, .79, .12), .066, .058), ((.28, .79, .12), (.2, .82, .34), .056, .046)], suit, .018, 170)


def legs():
    group('leg')
    organic([((0, .01, 0), (0, -.22, .045), .092, .07), ((0, -.22, .045), (0, -.46, -.01), .066, .056)], suit, .018, 240)
    solid([(s * .07, y, z) for s in both for y, z in ((-.02, .085), (-.18, .12), (-.03, .11), (-.17, .14))], plate, .014)
    for s in both:
        solid([(s * a, y, z) for a in (.075, .1) for y, z in ((-.01, -.05), (-.01, .06), (-.17, -.03), (-.17, .08))], plate, .01)
    box(0, -.215, .118, .105, .085, .05, crest, .02)
    solid([(s * a, y, z) for s in both for a, y, z in ((.062, -.27, .07), (.075, -.45, .04), (.045, -.27, .115), (.05, -.45, .095), (.08, -.36, -.03))], plate, .012)
    solid([(s * a, y, z) for s in both for a, y, z in ((.065, -.45, -.09), (.07, -.55, -.1), (.075, -.55, .15), (.055, -.5, .15), (.06, -.44, .04))], graphite, .012)


def finish(name, yaw=.55):
    stretch('body', 1.36, 1.1, 1.36)
    stretch('leg', 1.36, 1, 1.36)
    models = bake(name, 512, 50)
    portrait(name, models, place=[('leg', -.12, .57, .02), ('leg', .12, .57, .02)], yaw=yaw, pitch=.2)


if __name__ == '__main__':
    group('body')
    torso()
    arms()
    # Forearm shield, tilted out so its face catches the sun.
    with placed(.31, .87, .33, yaw=.72, pitch=-.1, scale=.86):
        rows = []
        for y, w in ((-.3, .1), (-.2, .17), (.12, .19), (.25, .13)):
            rows.append([(w * t, y, .07 * (1 - t * t)) for t in (-1, -.5, 0, .5, 1)])
        cloth_sheet(rows, plate, (0, 0, -.035))
        for s in both:
            solid([(s * a, b, c) for a, b in ((0, -.16), (0, -.07), (.15, .0), (.15, .09)) for c in (.03 if a else .072, .05 if a else .088)], crest)
        box(0, .165, .07, .13, .03, .02, cyan)
    # Rifle with a grenade launcher slung below.
    x, y = -.07, .885
    box(x, y, .27, .062, .1, .3, gun, .01)
    box(x, y + .062, .27, .035, .03, .26, crest, .005)
    box(x, y - .02, .05, .05, .11, .16, plate, .015)
    box(x, y - .1, .3, .04, .12, .07, gun, .008, pitch=.2)
    box(x, y + .008, .5, .066, .075, .2, plate, .012)
    cyl((x, y + .01, .58), (x, y + .01, .8), .02, gun, n=8)
    cyl((x, y + .01, .76), (x, y + .01, .86), .034, gun, n=8)
    cyl((x, y - .062, .42), (x, y - .062, .68), .034, steel, n=9)
    cyl((x, y - .062, .675), (x, y - .062, .682), .024, hole, n=9)
    box(x, y + .1, .22, .04, .05, .12, gun, .008)
    box(x, y + .1, .282, .028, .03, .01, cyan)
    legs()
    finish('ld-ares')
