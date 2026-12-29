"""Orbital uplink: a star lance held over a reactor well by four horns.

`part` is the lance. It turns about the origin while the strike itself arrives
from orbit, and its dish folds up (`petal0` to `petal5`) before it sinks into
the well. `iris0` to `iris5` shut the well, modelled closed, and `coil0` and
`coil1` are the rings that float and spin over it while the charge is made.
"""
from forge import *
from federation import *

bone('body')
octa(0, 0, 4.42, 4.42, .7, 0, .1, deck, 1, .03)
# Open well built from segments, with glowing inner coils.
for k in range(12):
    a, b = (k - .5) * TAU / 12, (k + .5) * TAU / 12
    seg = lambda rows, m, bev=0: solid([(r * math.sin(t), y, r * math.cos(t)) for t in (a, b) for r, y in rows], m, bev)
    seg(((3.3, .08), (3.0, .6), (1.1, .08), (1.1, .6)), frame, .02)
    seg(((2.75, .58), (2.35, 1.1), (1.1, .58), (1.1, 1.1)), shell, .025)
    seg(((2.3, 1.09), (2.2, 1.2), (1.08, 1.09), (1.08, 1.2)), trim if k % 3 else shell, .01)
    seg(((1.28, 1.19), (1.22, 1.34), (1.0, 1.19), (1.0, 1.34)), graphite, .01)
    seg(((1.03, .7), (1.03, .82), (.99, .7), (.99, .82)), cyan)
    seg(((1.03, 1.0), (1.03, 1.08), (.99, 1.0), (.99, 1.08)), cyan)
cyl((0, .5, 0), (0, .56, 0), 1.08, hole, n=28)
cyl((0, .55, 0), (0, .575, 0), .7, cyan, n=24)
# Four accelerator horns curve in over the well.
for k in range(4):
    with placed(yaw=k * math.pi / 2 + math.pi / 4):
        octa(0, 2.9, .5, .62, .18, .08, .9, shell, .85, .035)
        path = [(2.95, .85, .34), (3.0, 1.7, .3), (2.8, 2.5, .25), (2.35, 3.2, .19), (1.75, 3.7, .12)]
        for (z0, y0, r0), (z1, y1, r1) in zip(path, path[1:]):
            solid([(s * r0 * .7, y0, z0 + t * r0) for s in both for t in both] + [(s * r1 * .7, y1, z1 + t * r1) for s in both for t in both], white, .02)
        for (z0, y0, r0), (z1, y1, r1) in zip(path[:-1], path[1:]):
            cyl((0, y0 + .1, z0 - r0 * .98), (0, y1 - .04, z1 - r1 * .98), .035, cyan, n=6)
        for z, y, r in path[1:4]:
            box(0, y, z, r * 1.7, .12, r * 2.2, trim, .015)
        ball(0, 3.74, 1.64, .11, .11, .11, cyan, 12, 6)
        box(0, .55, 3.5, .5, .12, .04, cyan, pitch=-.1)
    with placed(yaw=k * math.pi / 2):
        box(0, .88, 2.62, 1.1, .26, .1, hole, pitch=-.65)
        box(0, .88, 2.66, .8, .06, .05, cyan, pitch=-.65)
# Power banks and control block outside the ring.
octa(0, 3.75, 1.0, .45, .15, .08, .8, shell, .95, .025)
octa(0, 3.75, .95, .4, .13, .78, 1.06, pane, 1)
octa(0, 3.75, 1.05, .5, .17, 1.04, 1.2, trim, .9, .02)
for s in both:
    for i in range(3):
        canister(s * 3.8, .1, -.6 + i * .6, .24, 1.0 if i != 1 else 1.25, trim if i == 1 else None)
    wire([(s * 3.8, .9, 0), (s * 3.4, 1.0, 0), (s * 3.0, .6, 0)], .08, graphite, 7)
    cargo(s * 1.6, .1, 3.9, .5, .36, .44, .1 * s)
octa(0, -3.75, 1.2, .4, .14, .08, 1.3, frame, .95, .03)
for i in range(5):
    box(-.8 + i * .4, .8, -4.16, .24, .6, .04, cyan if i % 2 else trim)
fan(-.5, 1.28, -3.75, .26)
fan(.5, 1.28, -3.75, .26)

# Six blades of an iris over the well, each with a hinge on the rim. Shut they
# leave thin gaps that the light from below shines through.
for k in range(6):
    m = (k + .5) * TAU / 6
    at = lambda r, q: (r * math.sin(m + q), r * math.cos(m + q))
    bone(f'iris{k}', (1.27 * math.sin(m), 1.4, 1.27 * math.cos(m)), 'body')
    rows = ((1.2, .44, 1.34, 1.43), (.72, .46, 1.4, 1.5), (.1, .3, 1.46, 1.56))
    for (r0, q0, a0, b0), (r1, q1, a1, b1) in zip(rows, rows[1:]):
        solid([(x, y, z) for r, q, a, b in ((r0, q0, a0, b0), (r1, q1, a1, b1)) for d in (-q, q) for x, z in (at(r, d),) for y in (a, b)], shell if r0 > 1 else trim, .012)
    x0, z0, x1, z1 = *at(1.05, 0), *at(.3, 0)
    cyl((x0, 1.47, z0), (x1, 1.565, z1), .022, cyan, n=6)
    x0, z0, x1, z1 = *at(1.27, -.2), *at(1.27, .2)
    cyl((x0, 1.4, z0), (x1, 1.4, z1), .06, graphite, n=10)

# Two accelerator rings that rest on the rim until they are switched on.
for i, (r, y, w) in enumerate(((1.62, 1.36, .1), (2.02, 1.27, .08))):
    bone(f'coil{i}', (0, y, 0), 'body')
    for k in range(24):
        a, b = k * TAU / 24, (k + 1) * TAU / 24
        solid([(q * math.sin(t), y + d, q * math.cos(t)) for t in (a, b) for q, d in ((r - w, -.05), (r - w, .05), (r + w, -.05), (r + w, .05))], white if k % 6 < 4 else blue, .008)
    surface([[(q * math.cos(TAU * n / 48), y + d, q * math.sin(TAU * n / 48)) for n in range(48)] for q, d in ((r + w * .6, .045), (r + w * .6, .062), (r - w * .2, .062), (r - w * .2, .045))][::-1], cyan, caps=False)
    for k in range(3 + i):
        with placed(yaw=k * TAU / (3 + i) + .2 * i):
            box(0, y, r, .34, .2, w * 3.2, graphite, .03)
            box(0, y + .105, r, .2, .02, w * 1.8, cyan)

bone('part', (0, 0, 0))
# A transmitter mast: a lattice of three legs, rings that focus the beam
# and an open dish of six petals around the emitter.
cyl((0, .98, 0), (0, 1.35, 0), .62, graphite, .5, n=24)
cyl((0, 1.34, 0), (0, 1.42, 0), .54, blue, n=24)
for k in range(3):
    t = k * TAU / 3
    a, c = (.42 * math.sin(t), 1.35, .42 * math.cos(t)), (.16 * math.sin(t), 3.0, .16 * math.cos(t))
    cyl(a, c, .055, white, .04, n=8)
    for i in range(5):
        # Zigzag braces between neighbouring legs.
        u, v = i / 5, (i + 1) / 5
        n = t + TAU / 3
        p = lambda q, w: (( .42 - .26 * w) * math.sin(q), 1.35 + 1.65 * w, (.42 - .26 * w) * math.cos(q))
        cyl(p(t if i % 2 else n, u), p(n if i % 2 else t, v), .02, frame, n=5)
cyl((0, 1.4, 0), (0, 3.05, 0), .075, cyan, .05, n=12)
for y, r in ((1.72, .54), (2.12, .47), (2.5, .4)):
    surface([[(k * math.cos(TAU * i / 28), y + d, k * math.sin(TAU * i / 28)) for i in range(28)] for k, d in ((r, -.05), (r + .07, -.03), (r + .07, .03), (r, .05), (r - .03, 0), (r, -.05))], shell, caps=False)
    surface([[(k * math.cos(TAU * i / 28), y + d, k * math.sin(TAU * i / 28)) for i in range(28)] for k, d in ((r + .065, -.014), (r + .085, -.012), (r + .085, .012), (r + .065, .014))], cyan, caps=False)
    for k in range(3):
        t = k * TAU / 3
        cyl((r * math.sin(t), y, r * math.cos(t)), (.2 * math.sin(t), y, .2 * math.cos(t)), .022, frame, n=5)
cyl((0, 2.95, 0), (0, 3.12, 0), .2, graphite, .3, n=20)
# Shallow open dish, looking straight up. Its petals fold about the hub.
for k in range(6):
    t0, t1 = k * TAU / 6 + .05, (k + 1) * TAU / 6 - .05
    m = (t0 + t1) / 2
    bone(f'petal{k}', (.26 * math.sin(m), 3.1, .26 * math.cos(m)), 'part')
    for (r0, y0), (r1, y1) in (((.24, 3.1), (.55, 3.2)), ((.55, 3.2), (.86, 3.4)), ((.86, 3.4), (1.08, 3.66))):
        solid([(r * math.sin(t), y + d, r * math.cos(t)) for t in (t0, m, t1) for r, y in ((r0, y0), (r1, y1)) for d in (0, -.05)], shell if r0 < .8 else trim, .006)
    cyl((.3 * math.sin(m), 3.14, .3 * math.cos(m)), (1.0 * math.sin(m), 3.6, 1.0 * math.cos(m)), .016, cyan, n=5)
bone('part')
for k in range(6):
    m = (k + .5) * TAU / 6
    cyl((.3 * math.sin(m), 3.08, .3 * math.cos(m)), (.2 * math.sin(m), 2.75, .2 * math.cos(m)), .03, frame, n=6)
# Emitter needle standing out of the dish.
cyl((0, 3.1, 0), (0, 3.95, 0), .085, white, .05, n=12)
for y, r in ((3.35, .15), (3.55, .125), (3.75, .1)):
    cyl((0, y, 0), (0, y + .06, 0), r, blue, n=16)
cyl((0, 3.95, 0), (0, 4.5, 0), .024, steel, .012, n=8)
ball(0, 4.0, 0, .11, .11, .11, cyan, 14, 8)
ball(0, 4.52, 0, .045, .045, .045, cyan, 10, 6)
finish('ld-super')
