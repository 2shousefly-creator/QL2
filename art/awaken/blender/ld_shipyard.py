"""Liên Đoàn shipyard: a lit dock between two arms, spanned by ribs of a hall
that prints hulls."""
from federation import *


def arm(s):
    """One side of the dock with fenders and guide lights."""
    solid([(s * x, y, z) for x, z in ((2.1, -.6), (4.42, -.6), (4.42, 3.9), (3.95, 4.42), (2.5, 4.42), (2.1, 4.05)) for y in (-.35, .3)], deck, .03)
    solid([(s * x, y, z) for x in (2.06, 2.22) for y in (.1, .4) for z in (-.6, 4.0)], frame, .015)
    for i in range(7):
        box(s * 2.05, .28, -.2 + i * .62, .03, .07, .3, cyan)
    box(s * 2.35, .315, 1.7, .1, .03, 4.4, hazard)


if __name__ == '__main__':
    group('body')
    solid([(s * x, y, z) for s in both for x, z in ((4.42, -3.8), (3.8, -4.42), (4.42, -.5)) for y in (0, .3)], deck, .03)
    for s in both:
        arm(s)
    # Quay wall at the head of the dock.
    box(0, .02, -.56, 4.3, .66, .16, frame, .02)
    for i in range(6):
        box(-1.6 + i * .64, .2, -.47, .34, .07, .02, cyan)
    # Design hall behind: ceramic block, glazed band, chamfered roof.
    octa(-1.1, -2.75, 2.75, 1.35, .4, .3, .62, frame, 1, .03)
    octa(-1.1, -2.75, 2.68, 1.28, .4, .6, 1.4, shell, .99, .02)
    octa(-1.1, -2.75, 2.66, 1.26, .4, 1.38, 1.8, pane, 1)
    octa(-1.1, -2.75, 2.74, 1.34, .42, 1.78, 1.94, trim, 1, .02)
    octa(-1.1, -2.75, 2.7, 1.3, .42, 1.92, 2.3, shell, .86, .03)
    for i in range(7):
        box(-3.3 + i * .74, 1.0, -1.44, .16, 1.3, .12, shell, .02)
    for i in range(3):
        fan(-2.7 + i * 1.6, 2.28, -2.75, .44, 7)
    box(-1.1, 1.0, -1.42, 1.5, 1.1, .1, hole)
    for i in range(3):
        box(-1.6 + i * .5, 1.36, -1.36, .34, .05, .02, cyan)
    # Ribs of the covered dock with panels of glass between them.
    ribs = (.0, 1.35, 2.7)
    prof = [(2.62, .3), (2.62, 1.7), (2.1, 2.5), (1.1, 2.92), (-1.1, 2.92), (-2.1, 2.5), (-2.62, 1.7), (-2.62, .3)]
    for z in ribs:
        for (x0, y0), (x1, y1) in zip(prof, prof[1:]):
            d = Vector((x1 - x0, y1 - y0, 0))
            k = math.atan2(d.x, d.y)
            box((x0 + x1) / 2, (y0 + y1) / 2, z, .2, d.length + .16, .3, shell, .03, roll=-k)
        for s in both:
            box(s * 2.62, .95, z + .16, .06, 1.0, .02, cyan)
            box(s * 2.62, .42, z, .42, .26, .46, trim, .03)
        box(0, 2.76, z + .16, 1.6, .05, .02, cyan)
    for z0, z1 in zip(ribs, ribs[1:]):
        for s in both:
            solid([(s * x, y, z) for x, y in ((2.6, 1.78), (2.12, 2.48), (2.55, 1.76), (2.07, 2.44)) for z in (z0 + .17, z1 - .17)], pane)
            solid([(s * x, y, z) for x, y in ((2.08, 2.56), (1.16, 2.94), (2.05, 2.51), (1.14, 2.89)) for z in (z0 + .17, z1 - .17)], pane)
    # A Triton half assembled between the arms: raw frames aft, skin forward.
    with placed(0, .12, 1.3, scale=.98):
        for s in both:
            solid([(s * a, y, z) for a, y, z in ((.46, .36, 1.75), (.72, .38, .8), (.28, .36, .8), (.5, -.1, 1.3), (.6, .0, .2), (.42, .0, .2), (.72, .38, .1), (.28, .36, .1))], shell, .012)
            solid([(s * a, y, z) for a, y, z in ((.72, .36, .1), (.28, .34, .1), (.6, -.02, .1), (.42, -.02, .1), (.74, .36, -1.6), (.28, .34, -1.6), (.6, -.02, -1.6), (.42, -.02, -1.6))], raw, .012)
            for i in range(5):
                box(s * .52, .42, -1.45 + i * .34, .5, .12, .06, steel, .008)
        solid([(s * a, y, z) for s in both for a, y, z in ((.3, .36, 1.1), (.3, .46, 1.0), (.3, .36, -.1), (.3, .46, -.1))], shell, .012)
        solid([(s * a, y, z) for s in both for a, y, z in ((.44, .46, .2), (.44, .46, -.6), (.32, .84, -.05), (.34, .84, -.55))], raw, .015)
        box(0, .72, .1, .5, .16, .04, pane, pitch=-.6)
    # Printing arms ride the ribs.
    for s in both:
        for z in (.62, 2.0):
            box(s * 1.5, 2.6, z, .3, .16, .34, yellow, .02, roll=-s * .4)
            solid([(s * (1.5 - a), y, z + d) for a, y in ((0, 2.5), (.12, 2.55), (.42, 1.7), (.54, 1.74)) for d in (-.05, .05)], yellow, .012)
            cyl((s * 1.03, 1.7, z), (s * .86, 1.3, z), .05, steel, .025, n=8)
            ball(s * .85, 1.27, z, .05, .05, .05, cyan, 8, 5)
    # Control tower on the right.
    octa(3.0, -2.6, .85, 1.1, .25, .3, 1.5, shell, .94, .025)
    octa(3.0, -2.6, .6, .7, .2, 1.48, 2.5, frame, .9, .02)
    octa(3.0, -2.6, .78, .88, .24, 2.46, 2.9, pane, 1.05)
    octa(3.0, -2.6, .92, 1.02, .28, 2.88, 3.06, trim, .92, .02)
    for i in range(3):
        box(2.5 + i * .5, .95, -1.49, .3, .5, .04, pane)
    cyl((3.3, 3.05, -2.9), (3.3, 4.1, -2.9), .025, dark, .01, n=5)
    ball(3.3, 4.12, -2.9, .04, .04, .04, cyan, 7, 5)
    # Stores and bollards on the arms.
    cargo(-3.7, .3, .2, .7, .45, .55, .1)
    cargo(-3.7, .75, .2, .48, .3, .42, -.12, navy)
    cargo(-3.7, .3, 1.2, .6, .4, .8, 0, navy)
    canister(-3.3, .3, 2.2, .22, .9)
    canister(-3.8, .3, 2.2, .22, .9, trim)
    canister(3.6, .3, .1, .2, 1.1)
    canister(4.05, .3, .1, .2, 1.1)
    cargo(3.6, .3, 1.1, .7, .4, .55, .05)
    for i in range(3):
        cyl((3.3 + i * .28, .42, 1.9), (3.3 + i * .28, .42, 2.9), .1, trim if i == 1 else shell, n=12)
        cyl((3.3 + i * .28, .42, 2.9), (3.3 + i * .28, .42, 3.12), .1, ember, .02, n=12)
    for s in both:
        for z in (.6, 2.0, 3.6):
            cyl((s * 2.5, .3, z), (s * 2.5, .48, z), .07, graphite, .09, n=10)
        pylon(s * 4.0, 3.95, 1.3, .66)

    group('tier2')
    # Travelling crane over the mouth of the dock.
    for s in both:
        solid([(s * x, y, z) for x, y, z in ((2.7, .3, 3.5), (3.05, .3, 3.5), (2.7, .3, 3.9), (3.05, .3, 3.9), (2.55, 3.1, 3.6), (2.8, 3.1, 3.6), (2.55, 3.1, 3.8), (2.8, 3.1, 3.8))], shell, .02)
        box(s * 2.86, 1.6, 3.9, .06, 1.2, .03, cyan, roll=s * .09)
    box(0, 3.2, 3.7, 5.7, .26, .3, yellow, .025)
    box(.6, 3.38, 3.7, .6, .24, .5, trim, .03)
    cyl((.6, 2.1, 3.7), (.6, 3.2, 3.7), .025, dark, n=4)
    box(.6, 2.0, 3.7, .2, .2, .16, yellow, .02)
    group('tier3')
    # Radar and banners on the hall.
    octa(-1.1, -2.3, .9, .5, .16, 2.24, 2.66, pane, .97)
    octa(-1.1, -2.3, 1.0, .58, .18, 2.64, 2.8, shell, .9, .02)
    with placed(-1.1, 3.1, -2.3, pitch=-.7):
        cloth_sheet([[(.44 * t * math.cos(TAU * i / 14), .44 * t * math.sin(TAU * i / 14), .16 * t * t) for i in range(15)] for t in (.02, .5, 1)], shell, (0, 0, -.03))
        cyl((0, 0, 0), (0, 0, .3), .018, graphite, n=5)
    cyl((-1.1, 2.76, -2.3), (-1.1, 3.08, -2.3), .06, graphite, n=8)
    for s in both:
        flag(-1.1 + s * 2.0, 1.95, -1.36, .5, .62)
    models = bake('ld-shipyard', 1024)
    portrait('ld-shipyard', models, yaw=.5, pitch=.62)
