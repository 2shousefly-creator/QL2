"""Titan works: an open assembly frame with a half-built Atlas inside."""
from federation import *
from ld_factory import robot

if __name__ == '__main__':
    group('body')
    octa(0, 0, 4.42, 4.42, .62, 0, .1, deck, 1, .03)
    # Two flank blocks and a rear block enclose the assembly dais.
    for s in both:
        x = s * 2.75
        octa(x, -1.0, 1.0, 2.75, .36, .08, .42, frame, 1, .03)
        octa(x, -1.0, .95, 2.7, .34, .4, 1.6, shell, .98, .02)
        octa(x, -1.0, .92, 2.66, .33, 1.58, 2.0, pane, 1)
        octa(x, -1.0, .98, 2.72, .35, 1.98, 2.16, trim, 1, .02)
        octa(x, -1.0, .96, 2.7, .35, 2.14, 2.62, shell, .8, .03)
        for i in range(6):
            box(x + s * .95, 1.2, -3.1 + i * .84, .1, 1.7, .14, shell, .015)
        for i in range(3):
            box(x, 2.66, -2.5 + i * 1.2, .9, .07, .6, pane, .015)
            box(x, 2.63, -2.5 + i * 1.2, 1.0, .06, .7, trim, .01)
        fan(x, 2.6, .9, .4)
        box(x - s * .95, 1.25, -.7, .04, .08, 3.6, cyan)
        # Front bays with cyan portals.
        octa(x, 1.95, .8, .3, .12, .08, 1.9, shell, .96, .025)
        box(x, .72, 2.26, 1.0, 1.2, .06, hole)
        for t in both:
            box(x + t * .58, .75, 2.28, .07, 1.2, .05, cyan)
        box(x, 1.5, 2.27, 1.3, .16, .1, trim, .015)
        for i in range(3):
            box(x, 1.24 - i * .13, 2.3, .98, .11, .04, steel if i % 2 else shell, .008)
        # Gantry pillars that carry the bridge crane.
        for z in (-3.0, 1.15):
            solid([(s * a, y, z + q * t) for q in both for a, y, t in ((1.55, .1, .24), (1.95, .1, .24), (1.5, 4.0, .13), (1.78, 4.0, .13))], shell, .03)
            box(s * 1.6, 2.5, z + .22, .1, 2.2, .03, cyan, pitch=-.03)
        box(s * 1.64, 4.1, -.92, .24, .2, 4.8, trim, .02)
    box(0, 1.35, -3.75, 3.6, 2.5, .8, frame, .05)
    octa(0, -3.72, 1.9, .55, .18, 2.55, 2.85, shell, .92, .03)
    for i in range(5):
        box(-1.3 + i * .65, 1.5, -4.17, .42, .9, .04, pane if i % 2 else trim, .01)
        box(-1.3 + i * .65, 1.7, -3.33, .4, .5, .04, cyan if i % 2 == 0 else pane)
    # Bridge crane carrying the walker's torso.
    for d in (-.32, .32):
        box(0, 4.3, -.95 + d, 3.5, .22, .18, yellow, .02)
    box(0, 4.5, -.95, .8, .26, .9, shell, .04)
    box(0, 4.65, -.95, .4, .05, .5, trim, .012)
    for s in both:
        cyl((s * .3, 3.4, -.95), (s * .3, 4.3, -.95), .022, dark, n=4)
    # The unfinished Atlas on its dais.
    octa(0, -.95, 1.25, 1.25, .38, .08, .34, frame, .94, .03)
    for k in range(4):
        with placed(0, 0, -.95, yaw=k * math.pi / 2):
            box(0, .35, 1.06, 1.2, .02, .06, cyan)
    with placed(0, .34, -.95):
        for s in both:
            solid([(s * .45 + t * a, y, z) for t in both for a, y, z in ((.24, 0, .42), (.24, 0, -.4), (.15, .24, .12), (.15, .24, -.2))], raw, .02)
            solid([(s * .45 + t * a, y, z) for t in both for a, y, z in ((.16, .2, .12), (.16, .2, -.12), (.2, .7, .3), (.2, .7, .0))], white if s < 0 else raw, .02)
            cyl((s * .45 - .2, .74, .16), (s * .45 + .2, .74, .16), .15, dark, n=12)
            solid([(s * .45 + t * a, y, z) for t in both for a, y, z in ((.16, .78, .3), (.16, .78, .06), (.18, 1.3, .16), (.18, 1.3, -.18))], raw, .02)
            box(s * .45, 1.0, .29, .2, .3, .04, blue if s < 0 else raw, .01, pitch=-.2)
        box(0, 1.4, 0, 1.1, .3, .6, graphite, .04)
        solid([(s * a, y, z) for s in both for a, y, z in ((.36, 1.62, .34), (.4, 1.62, -.4), (.58, 1.98, .52), (.6, 2.0, -.55), (.48, 2.5, .4), (.5, 2.5, -.5))], raw, .04)
        cyl((0, 2.0, .5), (0, 2.0, .6), .19, graphite, n=16)
        cyl((0, 2.0, .6), (0, 2.0, .62), .11, ember, n=14)
        solid([(-a, y, z) for a, y, z in ((.62, 2.1, .4), (1.12, 2.05, .3), (.64, 2.1, -.45), (1.12, 2.05, -.4), (.7, 2.48, .25), (1.04, 2.42, .2), (.7, 2.5, -.32), (1.04, 2.42, -.28))], white, .04)
        cyl((.58, 2.12, 0), (.84, 2.12, 0), .17, dark, n=12)
    robot(-1.0, 1.25, 2.6, 1.0)
    robot(1.0, 1.25, -2.6, 1.0)
    # Rollout lane with chevrons, spare arm, reactors and cargo.
    box(0, .12, 2.75, 2.5, .04, 3.0, frame)
    for s in both:
        box(s * 1.26, .145, 2.75, .1, .03, 3.0, hazard)
        for i in range(3):
            solid([(s * a, y, 2.2 + i * .62 + z) for a, z in ((0, .24), (0, .1), (.6, -.12), (.6, -.26)) for y in (.14, .155)], cyan)
    with placed(2.75, .1, 3.35, yaw=.2):
        for z in (-.35, .35):
            box(0, .12, z, .7, .22, .12, frame, .015)
        solid([(s * a, y, z) for s in both for a, y, z in ((.24, .24, .5), (.26, .24, -.5), (.22, .68, .4), (.24, .7, -.4))], white, .03)
        for k in range(6):
            a = k * TAU / 6
            cyl((.09 * math.cos(a), .46 + .09 * math.sin(a), .5), (.09 * math.cos(a), .46 + .09 * math.sin(a), 1.0), .035, dark, n=6)
    for i in range(3):
        canister(-3.7 + i * .5, .1, 3.7, .2, .8, trim if i == 1 else None)
    cargo(-2.4, .1, 3.0, .7, .44, .5, .1)
    cargo(-2.4, .54, 3.0, .44, .3, .36, -.1, navy)
    for s in both:
        pylon(s * 4.02, 4.0, 1.3, .66)

    group('tier2')
    # Upper assembly ring around the crane.
    for s in both:
        octa(s * 2.75, -1.9, .72, .9, .24, 2.6, 3.1, pane, .96)
        octa(s * 2.75, -1.9, .8, .98, .27, 3.08, 3.26, shell, .9, .025)
        box(s * 1.64, 4.24, .9, .3, .12, .5, cyan, .01)
    group('tier3')
    # Power spires and banners.
    for s in both:
        octa(s * 1.64, -3.15, .22, .22, .07, 4.0, 5.3, shell, .6, .02)
        octa(s * 1.64, -3.15, .2, .2, .06, 4.5, 4.66, trim, 1, .01)
        ball(s * 1.64, 5.42, -3.15, .13, .15, .13, cyan, 12, 6)
        flag(s * 2.75, 2.1, 2.3, .6, .5)
    models = bake('ld-special', 1024)
    portrait('ld-special', models, yaw=.5, pitch=.55)
