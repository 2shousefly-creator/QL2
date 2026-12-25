"""Liên Đoàn vehicle works: a clean assembly hall with robot arms outside."""
from federation import *
from ld_mars import pod, hull


def robot(x, z, yaw, reach=1.0):
    """Six-axis assembly arm on a cobalt plinth."""
    with placed(x, .1, z, yaw):
        cyl((0, 0, 0), (0, .16, 0), .3, frame, .26, n=14, bevel=.02)
        cyl((0, .16, 0), (0, .36, 0), .19, trim, .17, n=12)
        box(0, .46, 0, .24, .26, .28, yellow, .03)
        solid([(s * .075, y, z) for s in both for y, z in ((.44, -.08), (.44, .1), (1.18, .1 * reach), (1.14, .3 * reach))], yellow, .02)
        cyl((-.13, 1.14, .2 * reach), (.13, 1.14, .2 * reach), .12, graphite, n=12)
        solid([(s * .06, y, z) for s in both for y, z in ((1.05, .16), (1.24, .22), (1.0, .95 * reach), (1.1, .97 * reach))], yellow, .02)
        cyl((0, 1.06, .94 * reach), (0, .84, 1.04 * reach), .055, steel, .03, n=8)
        ball(0, .83, 1.05 * reach, .05, .05, .05, cyan, 8, 5)


if __name__ == '__main__':
    group('body')
    octa(0, 0, 4.42, 4.42, .62, 0, .1, deck, 1, .03)
    L, R, B, F = -3.95, 1.75, -3.75, 1.5
    cx, cz = (L + R) / 2, (B + F) / 2
    w, d = (R - L) / 2, (F - B) / 2
    # Hall: dark footing, ribbed ceramic walls, glazed band, chamfered roof.
    octa(cx, cz, w + .06, d + .06, .4, .08, .46, frame, 1, .03)
    octa(cx, cz, w, d, .4, .44, 1.62, shell, .99, .02)
    octa(cx, cz, w - .03, d - .03, .4, 1.6, 2.06, pane, 1.0)
    octa(cx, cz, w + .05, d + .05, .42, 2.03, 2.2, trim, 1, .025)
    octa(cx, cz, w + .02, d + .02, .42, 2.18, 2.66, shell, .87, .03)
    for i in range(7):
        z = B + .5 + i * (F - B - 1.0) / 6
        for x, s in ((L, -1), (R, 1)):
            box(x + s * .04, 1.22, z, .12, 1.75, .16, shell, .02)
    for i in range(6):
        box(L + .75 + i * (R - L - 1.5) / 5, 1.22, B - .04, .16, 1.75, .12, shell, .02)
    # Roof plant: twin extractors, ducts, skylights and landing light rails.
    top = 2.66
    for s in both:
        fan(cx + s * 1.05, top, -2.35, .68, 7)
        box(cx + s * 1.95, top + .12, -1.1, .42, .24, 2.5, frame, .03)
        for i in range(9):
            box(cx + s * 1.95, top + .25, -2.2 + i * .27, .34, .02, .12, dark)
        for i in range(3):
            box(cx + s * .75, top + .05, -.95 + i * .52, 1.05, .08, .38, pane, .015)
            box(cx + s * .75, top + .02, -.95 + i * .52, 1.15, .06, .48, trim, .01)
        box(cx + s * 2.36, top - .13, -1.1, .05, .05, 3.6, cyan)
    box(cx, top + .07, -.95, .24, .14, 2.0, frame, .02)
    for i in range(4):
        box(cx, top + .15, -1.7 + i * .5, .12, .02, .2, cyan)
    # Chevron on the roof, readable from the overview zoom.
    for s in both:
        solid([(cx + s * a, y, z) for a, z in ((0, .98), (0, .7), (.95, .5), (.95, .22)) for y in (top - .02, top + .015)], trim)
    # Main gate, raised, with a lit bay behind it.
    gx, gw = -1.35, 2.9
    box(gx, 1.0, F - .06, gw, 1.8, .3, hole)
    for i in range(4):
        box(gx - 1.05 + i * .7, 1.42, F + .1, .42, .05, .02, cyan)
    for i in range(5):
        box(gx, 1.86 - i * .13, F + .13, gw, .115, .07, steel if i % 2 else shell, .01)
    for s in both:
        solid([(gx + s * a, y, z) for a in (gw / 2, gw / 2 + .34) for y, z in ((.08, F), (.08, F + .62), (2.1, F), (2.1, F + .34))], shell, .03)
        box(gx + s * (gw / 2 + .17), 1.0, F + .5, .09, 1.2, .03, cyan, pitch=-.135)
    solid([(gx + s * (gw / 2 + .4), y, z) for s in both for y, z in ((2.02, F), (2.02, F + .5), (2.36, F), (2.3, F + .4))], trim, .03)
    box(gx, .12, F + 1.42, gw + .1, .04, 2.7, frame)
    for s in both:
        box(gx + s * (gw / 2 + .02), .145, F + 1.42, .1, .03, 2.7, hazard)
    # Mars on the line: raw alloy hull, guards already painted.
    with placed(gx, .14, F + 1.25, scale=1.02):
        for s in both:
            for z in (-.57, .57):
                pod(s * .76, z, .5, .32, face=s)
        hull(raw)
        cyl((0, .73, -.08), (0, .78, -.08), .45, steel, n=18)
        cyl((0, .775, -.08), (0, .79, -.08), .37, hole, n=18)
        box(0, .765, -.76, .7, .03, .34, dark, .01)
        for s in both:
            solid([(s * x, y, z) for x, y, z in ((.12, .6, .9), (.44, .6, .9), (.12, .735, .56), (.44, .735, .56), (.12, .64, .92), (.44, .64, .92), (.12, .775, .58), (.44, .775, .58))], blue if s < 0 else raw, .01)
    robot(-3.25, 3.0, 1.25)
    robot(.55, 3.35, -1.75)
    # Control room with a wide window.
    octa(1.12, F + .5, .72, .52, .16, .08, .72, shell, 1, .025)
    octa(1.12, F + .5, .69, .49, .16, .7, 1.12, pane, 1)
    octa(1.12, F + .5, .78, .58, .18, 1.1, 1.3, trim, .92, .025)
    cyl((1.35, 1.3, F + .35), (1.35, 1.42, F + .35), .14, frame, n=12)
    cyl((.9, 1.3, F + .6), (.92, 1.95, F + .56), .012, dark, .005, n=4)
    # Side yard: gantry crane with a turret, coolant farm and stores.
    for z in (-2.45, .55):
        for s in both:
            solid([(3.08 + s * x, y, z + q * t) for q in both for x, y, t in ((.86, .1, .12), (1.1, .1, .12), (.84, 2.55, .07), (.98, 2.55, .07))], shell, .02)
            box(3.08 + s * 1.0, 1.3, z, .05, .9, .06, cyan)
        box(3.08, 2.66, z, 2.24, .24, .26, yellow, .025)
    for s in both:
        box(3.08 + s * .9, 2.84, -.95, .16, .16, 3.5, hazard, .01)
        box(3.08 + s * .98, .13, -.95, .18, .07, 3.9, steel)
    box(3.08, 2.98, -.55, 2.02, .2, .36, yellow, .02)
    box(3.0, 3.11, -.55, .54, .24, .5, trim, .03)
    cyl((3.0, 1.66, -.55), (3.0, 2.95, -.55), .022, dark, n=4)
    box(3.0, 1.62, -.55, .18, .16, .14, yellow, .02)
    solid([(3.0 + s * x, y, -.55 + z) for s in both for x, y, z in ((.2, 1.08, .5), (.5, 1.08, .2), (.5, 1.08, -.4), (.3, 1.08, -.66), (.14, 1.28, .36), (.32, 1.42, .02), (.3, 1.42, -.42))], raw, .025)
    cyl((3.0, 1.2, -.1), (3.0, 1.22, .75), .05, steel, n=8)
    wire([(2.68, 1.4, -.6), (3.0, 1.6, -.55), (3.32, 1.4, -.6)], .014, dark, 4)
    for i, (x, z) in enumerate(((2.55, -3.45), (3.05, -3.5), (3.55, -3.45))):
        canister(x, .1, z, .22, 1.35 if i != 1 else 1.6)
    wire([(2.55, 1.2, -3.2), (2.55, .5, -3.1), (1.9, .5, -3.1)], .05, trim, 6)
    for i in range(3):
        cargo(2.55 + i * .5, .1, -1.75, .42, .3, .6, 0, navy if i == 1 else frame)
    cargo(3.45, .1, 3.0, .8, .5, .56, .08)
    cargo(3.5, .6, 3.0, .5, .32, .42, -.15, navy)
    cargo(2.5, .1, 3.5, .56, .36, .42, -.1)
    canister(2.3, .1, 2.75, .15, .5)
    canister(2.66, .1, 2.7, .15, .5, trim)
    # Exhaust stacks and power trunk at the rear, facing the enemy's view.
    for i, h in enumerate((3.85, 3.5)):
        x = -3.25 + i * .66
        octa(x, -4.02, .2, .2, .06, .1, h, shell if i else frame, .86, .015)
        octa(x, -4.02, .21, .21, .06, h - .32, h - .1, trim, 1, .01)
        cyl((x, h, -4.02), (x, h + .03, -4.02), .12, hole, n=10)
    box(.2, .55, -4.02, 1.9, .7, .42, frame, .04)
    for i in range(5):
        box(-.5 + i * .35, .92, -4.02, .22, .05, .3, dark)
    box(.2, .6, -4.24, 1.5, .08, .02, cyan)
    for s in both:
        pylon(s * 4.02, 3.98, 1.35, .72)

    group('tier2')
    # Gate towers and a second plant deck along the left wall.
    for s in both:
        octa(gx + s * (gw / 2 + .62), F + .3, .26, .34, .08, .1, 2.85, shell, .92, .025)
        octa(gx + s * (gw / 2 + .62), F + .3, .28, .36, .09, 2.83, 3.02, trim, .9, .02)
        box(gx + s * (gw / 2 + .62), 2.3, F + .64, .22, .3, .04, cyan)
    octa(-4.14, -1.4, .24, 1.5, .08, .1, 1.5, frame, .95, .02)
    for i in range(4):
        box(-4.39, .95, -2.4 + i * .66, .03, .3, .4, cyan)
    group('tier3')
    # Roof command deck, relay dish and works banners.
    octa(cx, .55, 1.15, .52, .18, 2.6, 3.0, pane, .97)
    octa(cx, .55, 1.25, .6, .2, 2.98, 3.14, shell, .9, .025)
    for s in both:
        octa(cx + s * 1.0, .55, .09, .09, .03, 3.12, 4.0, trim, .6, .01)
        cyl((cx + s * 1.0, 4.0, .55), (cx + s * 1.0, 4.14, .55), .05, cyan, .02, n=8)
        flag(gx + s * .8, 3.04, F + .34, .56, .64)
    box(3.08, 2.98, -1.85, 2.02, .2, .36, yellow, .02)
    box(3.3, 3.11, -1.85, .54, .24, .5, shell, .03)
    with placed(cx, 3.42, .5, pitch=-.7):
        cloth_sheet([[(.42 * t * math.cos(TAU * i / 14), .42 * t * math.sin(TAU * i / 14), .16 * t * t) for i in range(15)] for t in (.02, .5, 1)], shell, (0, 0, -.03))
        cyl((0, 0, 0), (0, 0, .3), .018, graphite, n=5)
    cyl((cx, 3.1, .5), (cx, 3.4, .5), .06, graphite, n=8)
    models = bake('ld-factory', 1024)
    portrait('ld-factory', models, yaw=.5, pitch=.62)
