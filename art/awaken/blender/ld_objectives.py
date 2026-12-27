"""What a mission of the Kháng Chiến is about on the other side: works of the
Liên Đoàn that have to fall, and a field hospital that must not.

    python ld_objectives.py lab --out=<folder>
"""
from federation import *

green = material('aid', 0x1d8a45, .5, grime=.2, dust=.1)
linen = material('linen', 0xcdd6dc, .6, grime=.2, dust=.1)


def ground(half, mat=None):
    octa(0, 0, half, half, .55, 0, .1, mat or deck, 1, .02)


def strip(x, y, z, w, yaw=0, h=.05, mat=None):
    with placed(x, y, z, yaw):
        box(0, 0, 0, w, h, .03, mat or cyan)


def dome(x, y, z, r, h, mat, n=20, rows=6, cut=0):
    ball(x, y, z, r, h, r, mat, n, rows, cut)


def cross(x, y, z, r, yaw=0, pitch=0, roll=0):
    with placed(x, y, z, yaw, pitch=pitch, roll=roll):
        box(0, 0, 0, r * 2, r * 2, .05, green, .01)
        box(0, 0, .035, r * 1.3, r * .4, .02, linen)
        for s in both:
            box(0, s * r * .425, .035, r * .4, r * .45, .02, linen)


def lab():
    """Research centre: a glass dome over a ring of white wings."""
    ground(2.93)
    octa(0, -.2, 2.05, 2.05, .8, .1, .55, frame, 1, .02)
    octa(0, -.2, 1.95, 1.95, .75, .55, 1.15, shell, .93, .02)
    cyl((0, 1.1, -.2), (0, 1.4, -.2), 1.32, trim, 1.24, n=26)
    ball(0, 1.38, -.2, 1.2, 1.05, 1.2, pane, 26, 9)
    for i in range(6):
        a = math.pi * i / 6
        wire([(1.22 * math.cos(a) * math.cos(t), 1.38 + 1.07 * math.sin(t), -.2 + 1.22 * math.sin(a) * math.cos(t)) for t in (math.pi * k / 12 for k in range(13))], .03, white, 5)
    cyl((0, 2.38, -.2), (0, 2.56, -.2), .26, trim, .16, n=12)
    ball(0, 2.62, -.2, .12, .12, .12, cyan, 9, 6)
    for a in range(4):
        with placed(0, 0, -.2, yaw=a * math.pi / 2):
            solid([(s * w, y, z) for s in both for w, y, z in ((.45, .1, 1.7), (.45, .1, 2.45), (.38, .95, 1.7), (.34, .85, 2.3))], shell if a else white, .02)
            strip(0, .72, 2.36, .5)
            box(0, .93, 2.0, .3, .04, .5, trim)
    box(0, .42, 2.3, .46, .62, .08, graphite, .01)
    box(0, .42, 2.35, .34, .5, .03, pane)
    for s in both:
        canister(s * 2.35, .1, 1.95, .28, 1.25, shell if s > 0 else None)
        wire([(s * 2.35, 1.35, 1.95), (s * 2.2, 1.6, 1.6), (s * 1.6, 1.3, .9)], .05, graphite, 6)
        fan(s * 2.25, .1, -2.25, .34)
    cargo(-1.45, .1, 2.45, .6, .4, .4, .15)
    # Emitter arms bend over the glass.
    for s in both:
        solid([(s * x, y, -.2 + z) for x, y in ((1.75, .9), (1.95, .9), (1.6, 2.2), (1.42, 2.1)) for z in (-.1, .1)], frame, .015)
        cyl((s * 1.5, 2.15, -.2), (s * 1.18, 2.02, -.2), .09, trim, .04, n=9)
        ball(s * 1.16, 2.01, -.2, .06, .06, .06, cyan, 8, 5)


def radar():
    """Early warning: one great dish that never stops turning."""
    ground(2.93)
    octa(0, 0, 1.75, 1.75, .6, .1, .8, shell, .9, .03)
    octa(0, 0, 1.2, 1.2, .42, .8, 1.35, frame, .85, .02)
    cyl((0, 1.35, 0), (0, 1.6, 0), .72, trim, .6, n=20)
    for a in range(4):
        with placed(0, 0, 0, yaw=a * math.pi / 2):
            strip(0, .5, 1.7, 1.2)
            box(0, .28, 1.72, .7, .22, .06, graphite, .01)
        with placed(0, 0, 0, yaw=(a + .5) * math.pi / 2):
            solid([(s * .16, y, z) for s in both for y, z in ((.1, 1.5), (.1, 2.5), (.9, 1.45), (.3, 2.45))], frame, .02)
    octa(-2.2, 2.1, .5, .45, .12, .1, .95, white, .92, .02)
    strip(-2.2, .65, 2.53, .5)
    fan(2.2, .1, 2.15, .38)
    cargo(2.3, .1, -2.2, .5, .4, .6, .1)
    canister(-2.3, .1, -2.2, .26, 1.0)
    group('part')
    cyl((0, 1.6, 0), (0, 1.8, 0), .55, graphite, n=18)
    for s in both:
        solid([(s * x, y, z) for x in (.38, .52) for y, z in ((1.75, -.4), (1.75, .4), (2.9, -.25), (2.9, .05))], frame, .02)
    cyl((-.55, 2.75, -.1), (.55, 2.75, -.1), .14, steel, n=12)
    with placed(0, 2.85, .05, pitch=-.42):
        rows = []
        R = 1.75
        for t in (.02, .3, .6, .85, 1.0):
            rows.append([(R * 1.2 * t * math.cos(TAU * i / 28), R * .86 * t * math.sin(TAU * i / 28), .62 * t * t) for i in range(28)])
        rows += [[(p[0] * .985, p[1] * .985, p[2] - .06) for p in row] for row in reversed(rows)]
        surface(rows, white)
        for t, m in ((1.0, trim), (.55, graphite)):
            wire([(R * 1.2 * t * math.cos(TAU * i / 28), R * .86 * t * math.sin(TAU * i / 28), .62 * t * t + .02) for i in range(29)], .045 if t == 1 else .018, m, 5)
        for i in range(6):
            a = TAU * i / 6
            wire([(R * 1.2 * t * math.cos(a), R * .86 * t * math.sin(a), .62 * t * t - .1) for t in (.1, .5, .95)], .04, frame, 4)
        for i in range(3):
            a = TAU * i / 3 + .5
            cyl((R * .8 * math.cos(a), R * .6 * math.sin(a), .3), (0, 0, 1.45), .025, graphite, n=5)
        cyl((0, 0, 1.35), (0, 0, 1.62), .13, trim, .08, n=10)
        ball(0, 0, 1.64, .07, .07, .07, cyan, 8, 5)
        box(0, -.1, -.42, .9, .6, .5, frame, .04)


def depot():
    """Fuel farm: three spheres on legs, a pump house and lit pipes."""
    ground(2.93)
    for x, z, r in ((-1.45, -1.35, 1.0), (1.35, -1.45, 1.0), (1.5, 1.15, .82)):
        y = r + .55
        ball(x, y, z, r, r, r, white, 24, 14)
        cyl((x, y - .1, z), (x, y + .1, z), r * 1.02, trim, n=26)
        cyl((x, y + r * .96, z), (x, y + r + .12, z), .18, graphite, n=10)
        for i in range(6):
            a = TAU * i / 6
            cyl((x + r * 1.02 * math.sin(a), .1, z + r * 1.02 * math.cos(a)), (x + r * .97 * math.sin(a), y, z + r * .97 * math.cos(a)), .055, steel, n=6)
        cyl((x, .1, z), (x, .22, z), r * 1.1, frame, n=22)
        for i in range(3):
            a = TAU * i / 3 + .6
            strip(x + r * 1.045 * math.sin(a), y, z + r * 1.045 * math.cos(a), .36, a, .06, ember)
    octa(-1.5, 1.35, .8, .7, .2, .1, 1.05, shell, .92, .02)
    box(-1.5, 1.1, 1.35, .9, .08, .7, trim, .01)
    box(-1.5, .5, 2.06, .5, .7, .05, graphite)
    strip(-1.5, .95, 2.03, .8)
    fan(-1.5, 1.12, 1.35, .26)
    for pts in ([(-1.45, .4, -.4), (-1.45, .3, .1), (-1.45, .3, .7)], [(-.5, .3, -1.35), (0, .3, -1.4), (.4, .3, -1.45)], [(-.7, .3, 1.35), (.1, .3, 1.3), (.75, .3, 1.2)], [(-.2, .3, 1.3), (-.2, .3, -1.35)]):
        wire(pts, .1, steel, 8)
    for x, z in ((-.2, .35), (-.2, -.5), (.2, 1.28)):
        cyl((x, .3, z), (x, .56, z), .05, steel, n=6)
        cyl((x, .56, z), (x, .6, z), .15, ember, n=10)
    box(0, .115, 2.45, 2.0, .02, .5, hazard)
    for x in (-2.5, 2.5):
        canister(x, .1, 2.35 if x < 0 else 2.4, .2, .7)


def reactor():
    """Solar core: a caged star between two cooling towers."""
    ground(4.4)
    for x in (-2.75, 2.75):
        rows = []
        for h, r in ((.1, 1.45), (.9, 1.22), (1.9, 1.0), (2.8, .95), (3.5, 1.05), (3.5, .93), (2.8, .84), (1.9, .88)):
            rows.append([(x + r * math.cos(TAU * i / 26), h, -2.55 + r * math.sin(TAU * i / 26)) for i in range(26)])
        surface(rows, shell)
        for h, r in ((3.15, 1.02), (.75, 1.29)):
            cyl((x, h, -2.55), (x, h + .16, -2.55), r, trim, n=26)
        cyl((x, 2.0, -2.55), (x, 2.05, -2.55), .85, cyan, n=20)
    octa(0, .5, 2.35, 2.35, .85, .1, .7, frame, 1, .03)
    octa(0, .5, 2.2, 2.2, .8, .7, 1.15, white, .9, .03)
    cyl((0, 1.1, .5), (0, 1.45, .5), 1.5, graphite, 1.35, n=28)
    cyl((0, 1.4, .5), (0, 1.47, .5), 1.2, cyan, n=28)
    ball(0, 2.55, .5, .86, .86, .86, cyan, 22, 14)
    for i in range(6):
        a = TAU * i / 6
        c, s = math.cos(a), math.sin(a)
        wire([(1.5 * k * c, y, .5 + 1.5 * k * s) for k, y in ((1.0, 1.2), (1.08, 2.0), (1.0, 2.9), (.72, 3.6), (.3, 3.95))], .13, white, 7)
        wire([(1.63 * k * c, y, .5 + 1.63 * k * s) for k, y in ((1.02, 1.5), (1.09, 2.0), (1.02, 2.85))], .05, trim, 5)
        cyl((1.5 * c, 1.1, .5 + 1.5 * s), (1.5 * c, 1.5, .5 + 1.5 * s), .24, trim, .18, n=9)
    for y, r in ((2.05, 1.5), (3.1, 1.4)):
        surface([[(k * math.cos(TAU * i / 30), y + d, .5 + k * math.sin(TAU * i / 30)) for i in range(30)] for k, d in ((r, -.07), (r + .14, -.07), (r + .14, .07), (r, .07), (r, -.07))], frame, caps=False)
    cyl((0, 3.85, .5), (0, 4.2, .5), .42, trim, .28, n=16)
    cyl((0, 4.2, .5), (0, 4.9, .5), .06, steel, .02, n=6)
    for s in both:
        for i in range(3):
            canister(s * (3.0 + i * .52), .1, 1.0 + i * .62, .24, 1.1)
        octa(s * 3.1, 3.4, .95, .7, .2, .1, .95, shell, .92, .02)
        box(s * 3.1, 1.0, 3.4, 1.1, .08, .7, trim, .01)
        strip(s * 3.1, .68, 4.1, 1.1)
        wire([(s * 2.75, .45, -1.1), (s * 2.6, .45, -.5), (s * 2.2, .45, .1)], .19, steel, 9)
        fan(s * 3.1, 1.02, 3.4, .28)
    box(0, .55, 2.95, .8, .85, .2, graphite, .02)
    box(0, .55, 3.06, .6, .7, .04, pane)
    box(0, .115, 3.75, 1.7, .02, 1.0, hazard)
    flag(-1.35, 1.7, 2.78, .7, .9)
    flag(1.35, 1.7, 2.78, .7, .9)


def prison():
    """Holding block: barred cells inside a lit fence with a guard post."""
    ground(2.93)
    q = 2.65
    for x, z in ((-q, -q), (q, -q), (q, q), (-q, q), (0, -q), (q, 0), (-q, 0), (-.75, q), (.75, q)):
        octa(x, z, .13, .13, .04, .1, 1.55, frame, .85, .01)
        cyl((x, 1.55, z), (x, 1.66, z), .07, cyan, .05, n=8)
    for x0, z0, x1, z1 in ((-q, -q, q, -q), (q, -q, q, q), (-q, -q, -q, q), (-q, q, -.75, q), (.75, q, q, q)):
        for y in (.4, .7, 1.0, 1.3):
            wire([(x0, y, z0), (x1, y, z1)], .016, ember if y > 1.2 else steel, 4)
        n = max(2, round(math.dist((x0, z0), (x1, z1)) / .33))
        for i in range(1, n):
            cyl((x0 + (x1 - x0) * i / n, .1, z0 + (z1 - z0) * i / n), (x0 + (x1 - x0) * i / n, 1.35, z0 + (z1 - z0) * i / n), .012, steel, n=4)
    box(0, 1.45, q, 1.5, .18, .16, trim, .02)
    box(0, .7, q, 1.3, 1.1, .05, hazard, .01)
    # Two storeys of cells.
    box(-.35, .75, -1.35, 3.9, 1.2, 1.5, shell, .04)
    box(-.05, 1.75, -1.5, 3.2, .8, 1.15, white, .04)
    box(-.05, 2.2, -1.5, 3.0, .1, .95, trim, .02)
    for i in range(4):
        x = -1.85 + i * 1.0
        box(x, .7, -.59, .66, .72, .05, hole)
        for k in range(5):
            box(x - .26 + k * .13, .7, -.55, .03, .74, .04, steel)
        strip(x, 1.17, -.58, .5, 0, .05, ember if i % 2 else cyan)
        if i < 3:
            box(x + .55, 1.78, -.91, .5, .34, .04, hole)
            for k in range(4):
                box(x + .37 + k * .12, 1.78, -.88, .025, .36, .03, steel)
    # Guard post.
    octa(1.95, 1.6, .42, .42, .12, .1, 1.9, frame, .8, .02)
    octa(1.95, 1.6, .62, .62, .18, 1.9, 2.05, trim, 1, .02)
    octa(1.95, 1.6, .5, .5, .15, 2.05, 2.55, pane, 1, 0)
    octa(1.95, 1.6, .66, .66, .2, 2.55, 2.72, white, .85, .02)
    for a in (-.8, -2.3):
        with placed(1.95, 2.78, 1.6, yaw=a):
            box(0, .06, .4, .3, .18, .16, graphite, .02)
            box(0, .05, .49, .24, .12, .03, lamp)
    for z in (.6, 1.3):
        box(-1.5, .28, z, 1.1, .07, .3, steel, .01)
        for s in both:
            box(-1.5 + s * .45, .17, z, .06, .18, .28, graphite)
    cargo(.5, .1, .5, .5, .4, .4, .3)


def clinic():
    """Aid station: two inflated wards about a lit module."""
    ground(2.93)
    for x in (-1.75, 1.75):
        rows = []
        for i in range(11):
            z = -2.45 + i * .44
            k = 1 if i % 2 else .94
            rows.append([(x + .95 * k * math.cos(math.pi * j / 10), .1 + 1.25 * k * math.sin(math.pi * j / 10), z) for j in range(11)])
        surface(rows, linen, closed=False, caps=False)
        for z in (-2.45, 1.95):
            solid([(x + .9 * math.cos(math.pi * j / 10), .1 + 1.18 * math.sin(math.pi * j / 10), z + d) for j in range(11) for d in (0, .04)], shell)
        box(x, .6, 1.99, .6, .95, .06, graphite, .01)
        box(x, .6, 2.03, .48, .82, .03, pane)
        for s in both:
            cross(x + s * .62, .98, -.25, .3, yaw=s * math.pi / 2, pitch=-.62)
        for z in (-1.6, .9):
            strip(x, 1.4, z, .5)
    octa(0, -1.1, .78, 1.3, .2, .1, 1.35, white, .94, .03)
    octa(0, -1.1, .7, 1.15, .2, 1.35, 1.5, trim, .94, .02)
    fan(0, 1.5, -1.5, .3)
    strip(0, 1.1, .21, .9)
    cross(0, 1.95, -.4, .42, pitch=-.2)
    cyl((0, 1.45, -.5), (0, 1.9, -.45), .05, graphite, n=7)
    box(0, .55, .2, .55, .8, .06, graphite, .01)
    for x, z, yaw in ((-.45, 1.35, .2), (.55, 2.0, -.15)):
        with placed(x, .1, z, yaw):
            box(0, .3, 0, .5, .06, 1.05, linen, .02)
            box(0, .36, -.36, .34, .07, .22, white, .02)
            for s in both:
                cyl((s * .2, .0, -.35), (s * .2, .28, -.35), .025, steel, n=5)
                cyl((s * .2, .0, .35), (s * .2, .28, .35), .025, steel, n=5)
    cargo(-2.4, .1, 2.45, .5, .36, .4, .1, white)
    cargo(2.4, .1, 2.45, .5, .36, .4, -.1, white)


def ward():
    """Shield projector: turning rings about a column of light."""
    ground(2.93)
    octa(0, 0, 1.75, 1.75, .6, .1, .6, frame, .92, .03)
    octa(0, 0, 1.4, 1.4, .5, .6, 1.0, shell, .88, .03)
    cyl((0, 1.0, 0), (0, 1.25, 0), .85, trim, .7, n=20)
    cyl((0, 1.2, 0), (0, 4.4, 0), .16, cyan, .1, n=12)
    for a in range(4):
        with placed(0, 0, 0, yaw=(a + .5) * math.pi / 2):
            solid([(s * w, y, z) for s in both for w, y, z in ((.26, .1, 1.45), (.26, .1, 2.6), (.2, 1.0, 1.75), (.16, 1.05, 2.3))], shell, .03)
            solid([(s * w, y, z) for s in both for w, y, z in ((.13, 1.0, 1.85), (.13, 1.0, 2.2), (.1, 3.3, 1.75), (.07, 3.3, 1.95))], frame, .02)
            solid([(s * w, y, z) for s in both for w, y, z in ((.11, 3.25, 1.7), (.11, 3.3, 2.0), (.06, 4.3, .95), (.06, 4.4, 1.1))], white, .02)
            cyl((0, 4.32, 1.02), (0, 4.4, .6), .09, trim, .04, n=8)
            ball(0, 4.41, .56, .07, .07, .07, cyan, 8, 5)
            box(0, 2.1, 2.09, .05, 1.8, .04, cyan)
    for s in both:
        canister(s * 2.45, .1, 0, .24, .8)
        canister(0, .1, s * 2.45, .24, .8)
    group('part')
    for y, r, t in ((1.9, 1.12, .3), (2.75, 1.28, -.22), (3.55, 1.05, .16)):
        with placed(0, y, 0, roll=t):
            surface([[(k * math.cos(TAU * i / 32), d, k * math.sin(TAU * i / 32)) for i in range(32)] for k, d in ((r - .1, -.07), (r + .08, -.1), (r + .08, .1), (r - .1, .07), (r - .1, -.07))], white if y != 2.75 else trim, caps=False)
            surface([[(k * math.cos(TAU * i / 32), d, k * math.sin(TAU * i / 32)) for i in range(32)] for k, d in ((r + .07, -.03), (r + .1, -.03), (r + .1, .03), (r + .07, .03), (r + .07, -.03))], cyan, caps=False)
            for i in range(3):
                a = TAU * i / 3
                box((r + .06) * math.cos(a), 0, (r + .06) * math.sin(a), .16, .26, .34, graphite, .02, yaw=-a)
    ball(0, 4.5, 0, .3, .3, .3, cyan, 14, 9)


if __name__ == '__main__':
    for kind in (lab, radar, depot, reactor, prison, clinic, ward):
        if kind.__name__ in sys.argv:
            group('body')
            kind()
            models = bake('ld-' + kind.__name__, 1024)
            portrait('ld-' + kind.__name__, models, yaw=.5, pitch=.5)
