"""Construction yard: a printing cradle under a hovering drone gantry.

`part` is the drone ring. It spins about the origin and bobs in game.
"""
from federation import *


def drone(x, y, z, yaw):
    with placed(x, y, z, yaw):
        octa(0, 0, .24, .2, .08, -.07, .09, shell, .84, .015)
        box(0, .1, 0, .2, .03, .2, trim, .01)
        box(0, .0, .21, .16, .05, .02, cyan)
        for s in both:
            for t in both:
                cyl((s * .16, .02, t * .13), (s * .4, .05, t * .34), .025, graphite, n=6)
                cyl((s * .4, .03, t * .34), (s * .4, .1, t * .34), .19, graphite, n=16)
                cyl((s * .4, .095, t * .34), (s * .4, .11, t * .34), .165, hole, n=16)
                box(s * .4, .12, t * .34, .3, .012, .05, steel, yaw=s * t * .7)
                cyl((s * .4, .02, t * .34), (s * .4, .035, t * .34), .13, cyan, n=12)
        cyl((0, -.3, 0), (0, -.06, 0), .035, graphite, n=6)
        for s in both:
            wire([(0, -.28, 0), (s * .14, -.36, 0), (s * .1, -.5, 0)], .02, steel, 5)


if __name__ == '__main__':
    group('body')
    octa(0, 0, 2.93, 2.93, .5, 0, .1, deck, 1, .03)
    # Print bed with a half-grown structure and light rails.
    octa(0, 0, 1.35, 1.35, .4, .08, .3, frame, .96, .03)
    octa(0, 0, 1.12, 1.12, .34, .29, .36, hole, 1)
    for k in range(4):
        with placed(yaw=k * math.pi / 2):
            box(0, .335, 1.18, 1.5, .03, .06, cyan)
            box(0, .335, .55, 1.0, .03, .03, trim)
    octa(0, 0, .62, .62, .18, .34, .8, raw, .98, .015)
    octa(0, 0, .5, .5, .15, .78, 1.02, pane, .95)
    for s in both:
        for t in both:
            box(s * .5, 1.08, t * .5, .08, .5, .08, raw, .01)
    box(0, 1.03, 0, .3, .02, .3, ember)
    # Four printing arms on corner rails.
    for k in range(4):
        with placed(yaw=k * math.pi / 2 + math.pi / 4):
            octa(0, 1.98, .24, .24, .08, .08, .7, shell, .86, .02)
            octa(0, 1.98, .22, .22, .07, .68, .86, trim, .9, .015)
            solid([(s * .08, y, z) for s in both for y, z in ((.8, 1.86), (.82, 2.08), (1.92, 1.98), (1.9, 1.78))], yellow, .02)
            cyl((-.13, 1.86, 1.88), (.13, 1.86, 1.88), .13, graphite, n=14)
            solid([(s * .06, y, z) for s in both for y, z in ((1.78, 1.86), (1.96, 1.84), (1.36, .8), (1.45, .78))], shell, .015)
            cyl((0, 1.4, .8), (0, 1.12, .66), .06, graphite, .025, n=8)
            ball(0, 1.1, .65, .045, .045, .045, ember, 8, 5)
            box(0, .5, 2.2, .1, .24, .03, cyan, pitch=-.08)
    # Feed stock, reels and a control desk between the arms.
    for i in range(3):
        canister(-2.45, .1, -.55 + i * .55, .2, .95 if i != 1 else 1.15, trim if i == 1 else None)
    wire([(-2.45, .95, .0), (-2.0, 1.05, 0), (-1.6, .5, 0), (-1.36, .25, 0)], .05, graphite, 7)
    for i in range(2):
        with placed(2.4, .42, -.42 + i * .84):
            cyl((-.22, 0, 0), (.22, 0, 0), .24, ember if i else white, n=16)
            for s in both:
                cyl((s * .22, 0, 0), (s * .27, 0, 0), .33, frame, n=16)
    octa(0, -2.42, .75, .34, .12, .08, .9, shell, .94, .025)
    octa(0, -2.42, .7, .3, .1, .88, 1.16, pane, 1)
    octa(0, -2.42, .8, .4, .13, 1.14, 1.3, trim, .88, .02)
    cargo(-.75, .1, 2.42, .5, .34, .36, .06)
    cargo(-.1, .1, 2.5, .4, .28, .34, -.12, navy)
    for i in range(4):
        box(.75, .14 + i * .055, 2.45, .62, .04, .42, raw if i % 2 else steel, .006, yaw=.05 * i)
    for i in range(4):
        cyl((1.4 + i * .14, .17, 2.1), (1.4 + i * .14, .17, 2.75), .06, white, n=9)
    pylon(-2.5, -2.5, 1.2, .55)
    pylon(2.5, -2.5, 1.2, .55)

    group('part')
    # Hovering gantry ring and three carrier drones with cargo.
    for k in range(3):
        a0 = k * TAU / 3
        rows = []
        for a in np.linspace(a0 + .12, a0 + TAU / 3 - .12, 9):
            u, v = math.sin(a), math.cos(a)
            rows.append([(u * 1.05, 2.9, v * 1.05), (u * 1.3, 2.86, v * 1.3), (u * 1.32, 2.98, v * 1.32), (u * 1.05, 3.02, v * 1.05)])
        surface(rows, shell, closed=True)
        with placed(yaw=a0 + TAU / 6):
            box(0, 2.995, 1.18, .5, .03, .08, cyan)
            box(0, 2.93, .62, .12, .08, .9, frame, .015)
            solid([(s * .1, y, z) for s in both for y, z in ((2.86, 1.28), (3.04, 1.28), (2.94, 1.6))], trim, .012)
        with placed(yaw=a0):
            drone(0, 3.34, 1.7, 0)
            box(0, 2.72, 1.7, .4, .2, .3, (raw, navy, ember)[k], .02)
    cyl((0, 2.84, 0), (0, 3.06, 0), .34, shell, .26, n=18, bevel=.02)
    cyl((0, 3.05, 0), (0, 3.12, 0), .16, cyan, n=14)
    cyl((0, 2.62, 0), (0, 2.85, 0), .1, graphite, .2, n=14)
    cyl((0, 2.56, 0), (0, 2.63, 0), .05, ember, .09, n=10)
    models = bake('ld-yard', 1024)
    portrait('ld-yard', models, yaw=.5, pitch=.5)
