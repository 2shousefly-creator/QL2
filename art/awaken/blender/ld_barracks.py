"""Barracks: an armour bay with drop pods and a lit training floor."""
from federation import *


def exopod(x, z, yaw, open_=True):
    """Upright armour pod with a suit silhouette inside."""
    with placed(x, .1, z, yaw):
        octa(0, 0, .34, .3, .1, 0, .14, frame, 1, .015)
        solid([(s * a, y, zz) for s in both for a, y, zz in ((.3, .12, -.24), (.3, 1.2, -.24), (.2, 1.42, -.2), (.3, .12, -.08), (.3, 1.2, -.08), (.2, 1.42, -.08))], shell, .02)
        box(0, .72, -.06, .46, 1.0, .03, hole)
        for s in both:
            solid([(s * a, y, zz) for a, zz in ((.26, -.08), (.32, .2), (.36, .18), (.32, -.1)) for y in (.12, 1.24)], shell, .012)
            box(s * .24, .72, -.03, .03, .9, .02, cyan)
        ball(0, 1.0, 0, .1, .12, .1, white, 10, 6)
        box(0, 1.0, .09, .1, .03, .02, cyan)
        solid([(s * a, y, zz) for s in both for a, y in ((.12, .5), (.2, .84)) for zz in (-.06, .08)], white, .02)
        for s in both:
            box(s * .08, .34, 0, .1, .4, .1, graphite, .02)


if __name__ == '__main__':
    group('body')
    octa(0, 0, 2.93, 2.93, .5, 0, .1, deck, 1, .03)
    cx, cz, w, d = -.5, -1.0, 2.15, 1.6
    octa(cx, cz, w + .05, d + .05, .5, .08, .36, frame, 1, .02)
    octa(cx, cz, w, d, .5, .34, .95, shell, .985, .02)
    octa(cx, cz, w - .05, d - .05, .48, .93, 1.22, pane, 1)
    octa(cx, cz, w + .04, d + .04, .5, 1.2, 1.36, trim, 1, .02)
    octa(cx, cz, w, d, .5, 1.34, 1.72, shell, .82, .03)
    for i in range(6):
        box(cx - 1.5 + i * .6, .82, cz + d, .09, .9, .1, shell, .012)
        box(cx - 1.5 + i * .6, .82, cz - d, .09, .9, .1, shell, .012)
    for s in both:
        for i in range(4):
            box(cx + s * w, .82, cz - .9 + i * .6, .1, .9, .09, shell, .012)
        # Raised shoulder ribs over the roof.
        solid([(cx + s * (1.05 + a), y, cz + z) for a in (-.1, .1) for y, z in ((1.3, d + .06), (1.44, d + .08), (1.85, 1.1), (1.92, 1.05), (1.85, -1.1), (1.92, -1.05), (1.3, -d - .06), (1.44, -d - .08))], trim, .02)
        for i in range(3):
            box(cx + s * .55, 1.77, cz - .7 + i * .6, .62, .07, .38, pane, .012)
    # Entrance bay with twin doors, helmet crest and light strips.
    gz = cz + d
    for s in both:
        solid([(cx + s * a, y, z) for a in (.62, .92) for y, z in ((.08, gz), (.08, gz + .55), (1.36, gz), (1.36, gz + .28))], shell, .025)
        box(cx + s * .77, .72, gz + .43, .08, .8, .03, cyan, pitch=-.2)
        box(cx + s * .31, .62, gz + .08, .56, 1.02, .06, frame, .015)
        solid([(cx + s * a, y, gz + z) for a, y in ((.04, .5), (.04, .68), (.4, .78), (.4, .94)) for z in (.11, .125)], trim)
    solid([(cx + s * a, y, z) for s in both for a, y, z in ((1.0, 1.3, gz), (1.0, 1.3, gz + .5), (.86, 1.55, gz), (.86, 1.5, gz + .38))], trim, .025)
    solid([(cx + s * a, y, gz + .3) for s in both for a, y in ((.3, 1.5), (.36, 1.8), (.2, 1.98), (.1, 1.5))] + [(cx + s * a, y, gz + .16) for s in both for a, y in ((.3, 1.5), (.36, 1.8), (.2, 1.98))], shell, .02)
    solid([(cx + s * a, y, gz + z) for s in both for a, y in ((.24, 1.66), (.25, 1.77), (.05, 1.62), (.05, 1.74)) for z in (.3, .325)], cyan)
    box(cx, .12, gz + .9, 1.5, .04, .9, frame)
    # Training floor: hexagonal light mat with sparring targets.
    solid([(1.35 + 1.15 * math.sin(k * TAU / 6 + .52), y, 1.75 + 1.02 * math.cos(k * TAU / 6 + .52)) for k in range(6) for y in (.1, .17)], frame, .012)
    for k in range(6):
        a, b = k * TAU / 6 + .52, (k + 1) * TAU / 6 + .52
        solid([(1.35 + r * 1.12 * math.sin(t), y, 1.75 + r * math.cos(t)) for r in (.78, .86) for t in (a, b) for y in (.165, .182)], cyan)
    for x, z in ((1.0, 1.5), (1.75, 1.95)):
        cyl((x, .17, z), (x, .5, z), .035, graphite, n=8)
        solid([(x + s * a, y, z + d2) for s in both for a, y in ((.1, .5), (.17, .86), (.08, 1.0)) for d2 in (-.03, .03)], navy, .012)
        cyl((x, .78, z + .03), (x, .78, z + .045), .06, ember, n=10)
    for i in range(3):
        exopod(2.36, -2.2 + i * .82, .85)
    # Drop pod standing on its legs.
    octa(-2.1, 1.85, .4, .4, .13, .38, 1.15, shell, .7, .03)
    octa(-2.1, 1.85, .3, .3, .1, 1.14, 1.32, trim, .7, .015)
    octa(-2.1, 1.85, .34, .34, .11, .2, .4, graphite, 1.12, .015)
    cyl((-2.1, .12, 1.85), (-2.1, .22, 1.85), .2, ember, .16, n=14)
    for k in range(4):
        with placed(-2.1, 0, 1.85, yaw=k * TAU / 4 + TAU / 8):
            wire([(0, .5, .36), (0, .42, .6), (0, .12, .66)], .035, graphite, 6)
            cyl((0, .1, .66), (0, .13, .66), .1, graphite, n=10)
        with placed(-2.1, 0, 1.85, yaw=k * TAU / 4):
            box(0, .78, .37, .26, .4, .03, cyan if k == 0 else trim, .008, pitch=-.13)
    cargo(-1.2, .1, 2.45, .5, .32, .36, .1)
    cargo(-.6, .1, 2.6, .36, .26, .3, -.2, navy)
    canister(.1, .1, 2.62, .12, .4)
    # Roof plant and rear equipment.
    fan(cx, 1.7, cz - .75, .26)
    box(cx, .7, cz - d - .12, 1.2, .7, .22, frame, .03)
    box(cx, .8, cz - d - .24, .9, .07, .02, cyan)
    pylon(-2.5, 2.55, 1.0, .5)
    pylon(2.5, 2.55, 1.0, .5)

    group('tier2')
    # Second armoury deck behind the crest.
    octa(cx, cz - .1, .95, .85, .26, 1.62, 1.78, frame, 1, .015)
    octa(cx, cz - .1, .88, .78, .24, 1.76, 2.12, pane, .96)
    octa(cx, cz - .1, .96, .86, .27, 2.1, 2.28, shell, .88, .025)
    fan(cx, 2.26, cz - .1, .3)
    group('tier3')
    # Guidance masts and unit flags.
    for s in both:
        octa(cx + s * 1.9, cz - 1.25, .13, .13, .04, 1.3, 2.9, shell, .55, .012)
        cyl((cx + s * 1.9, 2.9, cz - 1.25), (cx + s * 1.9, 3.05, cz - 1.25), .06, cyan, .02, n=8)
        for k in range(2):
            octa(cx + s * 1.9, cz - 1.25, .15, .15, .05, 1.9 + k * .4, 2.0 + k * .4, trim, 1, .01)
        flag(cx + s * 1.35, 1.32, gz + .1, .44, .72)
        solid([(cx + s * a, y, z) for a in (1.8, 2.24) for y, z in ((.08, gz - .3), (.08, gz + .26), (1.5, gz - .3), (1.4, gz))], shell, .03)
    models = bake('ld-barracks', 1024)
    portrait('ld-barracks', models, yaw=.5, pitch=.55)
