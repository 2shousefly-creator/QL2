"""Shipyard of the Kháng Chiến: a tin shed on the quay, a timber slipway with
a boat still in ribs, and a derrick on the pier."""
from yard import *

plank = material('plank', 0x93714a, .9, planks=('X', .26), dust=.3, grime=.6, noise_scale=5)
deckw = material('deckw', 0x87694a, .9, planks=('Z', .24), dust=.3, grime=.6, noise_scale=5)
teal = material('teal', 0x92301f, .8, wear=.8, bare=0xa88a62, dust=.25, grime=.55, noise_scale=7, edge=.016)
rope = material('rope', 0xb89a62, .95, dust=.2, grime=.5, noise_scale=14)
cream = material('cream', 0xe6dcc0, .6, wear=.4, dust=.15, edge=.01)
star = material('star', 0xf4c534, .5, dust=.05, reach=.1)
weed = material('weed', 0x55603a, .95, grime=.7, dust=0)


def pier(x0, x1, z0, z1):
    box((x0 + x1) / 2, .3, (z0 + z1) / 2, x1 - x0, .1, z1 - z0, deckw)
    for x in (x0 + .1, x1 - .1):
        box(x, .22, (z0 + z1) / 2, .14, .12, z1 - z0, wood, .01)
        n = 5
        for i in range(n):
            z = z0 + .15 + (z1 - z0 - .3) * i / (n - 1)
            cyl((x, -.35, z), (x, .62 if i % 2 == 0 else .3, z), .1, wood, .09, n=9)
            cyl((x, -.1, z), (x, .1, z), .108, weed, n=9)
            if i % 2 == 0:
                cyl((x, .47, z), (x, .55, z), .112, rope, n=9)


def boat(z, y, tilt):
    """Hull on the stocks: planked behind, bare ribs in front."""
    with placed(0, y, z, pitch=tilt):
        S = [(-1.75, .52, .72, .4, .22, .08), (-1.0, .62, .7, .5, .2, .03), (-.2, .66, .72, .5, .2, .02), (.6, .56, .78, .4, .24, .04), (1.2, .36, .88, .2, .32, .1), (1.75, .05, 1.02, .03, .5, .25)]
        for (z0, w0, y0, c0, d0, k0), (z1, w1, y1, c1, d1, k1) in zip(S[:3], S[1:3]):
            for s in both:
                for m, a, b in ((teal, ((w0, y0), (c0, d0)), ((w1, y1), (c1, d1))), (red, ((c0, d0), (.02, k0)), ((c1, d1), (.02, k1)))):
                    solid([(s * (x + t), h, q) for q, e in ((z0, a), (z1, b)) for x, h in e for t in (0, -.03)], m)
        solid([(s * x, h, S[0][0] + t) for s in both for x, h in ((.52, .72), (.4, .22), (.02, .08)) for t in (0, .03)], teal)
        wire([(0, k + .01, q) for q, *_, k in S] + [(0, 1.02, 1.8)], .05, wood, 6)
        for i in range(8):
            q = -.2 + i * .25
            j = next(n for n in range(len(S) - 1) if S[n][0] <= q <= S[n + 1][0] + 1e-6)
            t = (q - S[j][0]) / (S[j + 1][0] - S[j][0])
            z_, w, h, c, d, k = (a + (b - a) * t for a, b in zip(S[j], S[j + 1]))
            wire([(-w, h, q), (-c, d, q), (0, k, q), (c, d, q), (w, h, q)], .03, wood, 5)
        for s in both:
            wire([(s * w, h, q) for q, w, h, *_ in S], .03, wood, 5)
            for q in (-1.2, -.2, .8):
                cyl((s * 1.0, -.1, q), (s * .6, .55, q), .04, wood, n=6)
        for q in (-1.3, -.7, -.1):
            box(0, .6, q, 1.05, .04, .2, plank)


def tyrefender(x, y, z, s):
    with placed(x, y, z, roll=math.pi / 2):
        surface([[(r * math.sin(TAU * j / 14), h, r * math.cos(TAU * j / 14)) for j in range(14)] for r, h in ((.1, -.05), (.17, -.055), (.2, 0), (.17, .055), (.1, .05), (.09, 0), (.1, -.05))], rubber, caps=False)


if __name__ == '__main__':
    group('body')
    # Stone quay with a notch for the slipway, two timber piers over water.
    solid([(s * x, y, z) for s in both for x, z in ((4.42, -3.8), (3.8, -4.42), (4.42, -.5)) for y in (0, .3)], slab, .03)
    for s in both:
        solid([(s * x, y, z) for x in (1.32, 4.42) for z in (-.55, .4) for y in (-.3, .3)], concrete, .02)
        box(s * 2.87, .33, .36, 3.1, .08, .14, hazard, .01)
        pier(*sorted((s * 1.95, s * 4.4)), .4, 4.4)
        for z in (.9, 2.1, 3.3):
            tyrefender(s * 1.88, .2, z, s)
        # Slip rails run down under the water.
        solid([(s * x, y, z) for x in (.42, .6) for y, z in ((.3, -1.2), (.42, -1.2), (-.2, 3.4), (-.08, 3.4))], steel, .01)
    solid([(s * 1.3, y, z) for s in both for y, z in ((.28, -.6), (-.3, 3.0), (-.34, 3.0), (.0, -.6))], concrete)
    for i in range(9):
        z = -.9 + i * .42
        box(0, .27 - (z + 1.2) * .108, z, 1.7, .08, .14, wood, .01, pitch=.108)
    boat(1.05, .12, .108)
    # Workshop with a round tin roof and open doors.
    L, R, B, F = -4.0, 1.3, -4.0, -1.35
    cx, w = (L + R) / 2, (R - L) / 2
    box(cx, .95, (B + F) / 2, R - L, 1.35, F - B, sheet)
    roof = [[(cx + (w + .12) * math.cos(math.pi * i / 14), 1.58 + 1.0 * math.sin(math.pi * i / 14), z) for i in range(15)] + [(cx, 1.55, z)] for z in (B - .12, F + .14)]
    surface(roof, roofing)
    for z in (F + .12, (B + F) / 2, B - .1):
        wire([(cx + (w + .15) * math.cos(math.pi * i / 14), 1.58 + 1.03 * math.sin(math.pi * i / 14), z) for i in range(15)], .05, plain, 5)
    box(cx, .98, F + .01, 3.1, 1.3, .1, hole)
    for i in range(3):
        box(cx - 1.0 + i * 1.0, 1.4, F + .07, .5, .1, .02, warm)
    for s in both:
        box(cx + s * 1.95, .98, F + .1, .8, 1.36, .07, plain, .01)
        box(cx + s * 1.95, .98, F + .145, .1, 1.3, .02, steel, roll=.5 * s)
        floodlight(cx + s * 1.62, 1.92, F + .25)
    box(cx, 1.76, F + .1, 3.4, .16, .2, red, .02)
    cyl((cx, 2.12, F + .16), (cx, 2.12, F + .19), .3, cream, n=20)
    for i in range(5):
        a = TAU * i / 5
        solid([(cx + r * math.sin(a + t), 2.12 + r * math.cos(a + t), F + z) for z in (.18, .215) for t, r in ((0, .28), (TAU / 10, .11), (-TAU / 10, .11), (math.pi, .02))], red)
    for i in range(3):
        fan(-3.0 + i * 1.65, 2.42 if i == 1 else 2.28, -2.7, .2)
    # Boiler and chimney behind.
    cyl((2.1, .3, -3.4), (2.1, 1.55, -3.4), .55, rust, n=16, bevel=.06)
    for y in (.6, 1.2):
        cyl((2.1, y, -3.4), (2.1, y + .08, -3.4), .57, dark, n=16)
    cyl((2.1, 1.5, -3.4), (2.1, 3.7, -3.4), .16, steel, .13, n=12)
    cyl((2.1, 3.5, -3.4), (2.1, 3.62, -3.4), .175, red, n=12)
    wire([(1.6, 1.1, -3.2), (1.3, 1.1, -3.0)], .06, steel, 6)
    # Derrick on the right pier with an engine on the hook.
    x, z = 3.3, 1.5
    box(x, .45, z, .9, .2, .9, steel, .02)
    cyl((x, .55, z), (x, .75, z), .36, dark, n=18)
    box(x + .1, 1.05, z - .1, .7, .6, .8, yellow, .03)
    box(x - .02, 1.15, z + .31, .4, .3, .03, window)
    box(x + .1, 1.0, z - .62, .6, .4, .3, dark, .03)
    tip = (x - 2.35, 3.7, z + .3)
    feet = [(x - .1, 1.3, z - .15), (x - .1, 1.3, z + .25), (x + .1, 1.45, z + .05)]
    for f in feet:
        wire([f, tip], .035, yellow, 5)
    for i in range(1, 8):
        t = i / 8
        p = [tuple(a + (b - a) * t for a, b in zip(f, tip)) for f in feet]
        q = [tuple(a + (b - a) * min(1, t + .1) for a, b in zip(f, tip)) for f in feet]
        for a in range(3):
            wire([p[a], q[(a + 1) % 3]], .018, yellow, 4)
    cyl((x + .3, 1.35, z - .1), (x + .15, 2.7, z - .05), .04, yellow, n=6)
    wire([(x + .15, 2.7, z - .05), tip], .014, dark, 4)
    wire([(x + .15, 2.7, z - .05), (x + .4, 1.2, z - .6)], .014, dark, 4)
    wire([tip, (tip[0], 2.35, tip[2])], .014, dark, 4)
    box(tip[0], 2.3, tip[2], .1, .16, .1, red, .02)
    box(tip[0], 1.98, tip[2], .34, .3, .5, steel, .03)
    cyl((tip[0], 2.0, tip[2] - .3), (tip[0], 2.0, tip[2] + .34), .12, rust, n=12)
    for s in both:
        wire([(tip[0] + s * .16, 2.12, tip[2]), (tip[0], 2.25, tip[2])], .012, dark, 4)
    # Left pier: nets on racks, buoys, torpedoes on a trolley.
    for i in range(3):
        px = -4.2 + i * .0
        cyl((-4.15, .35, 1.0 + i * 1.1), (-4.15, 1.35, 1.0 + i * 1.1), .035, wood, n=6)
    cloth_sheet([[(-4.15 + .05 * math.sin(k * 2 + j), 1.3 - .75 * j / 5 - .12 * math.sin(math.pi * (k % 4) / 4), 1.0 + 2.2 * k / 10) for k in range(11)] for j in range(6)], net, (.02, 0, 0))
    for i in range(6):
        ball(-4.02, .55 + .1 * (i % 2), 1.1 + i * .38, .07, .07, .07, red if i % 2 else yellow, 9, 6)
    for i in range(2):
        cyl((-2.9 + i * .42, .62, 1.1), (-2.9 + i * .42, .62, 2.5), .13, plain, n=14)
        cyl((-2.9 + i * .42, .62, 2.5), (-2.9 + i * .42, .62, 2.82), .13, red, .05, n=14)
        cyl((-2.9 + i * .42, .62, .92), (-2.9 + i * .42, .62, 1.1), .05, dark, .13, n=12)
        for k in range(2):
            with placed(-2.9 + i * .42, .62, .98, roll=k * math.pi / 2 + math.pi / 4):
                box(0, 0, 0, .36, .014, .13, steel)
    for z in (1.4, 2.2):
        box(-2.69, .46, z, .95, .08, .1, wood, .01)
        for s in both:
            cyl((-2.69 + s * .4, .42, z - .04), (-2.69 + s * .4, .42, z + .04), .07, rubber, n=10)
    # Stores on the quay.
    for i, m in enumerate((red, plain, rust, plain, red)):
        barrel(3.0 + (i % 3) * .32, .3, -1.4 - (i // 3) * .33, m)
    crate(3.9, .3, -2.4, .7, .5, .6, .1)
    crate(3.85, .8, -2.4, .5, .3, .42, -.2, canvas)
    crate(2.95, .3, -2.35, .6, .36, .46, -.1)
    for i in range(5):
        cyl((2.2 + (i % 3) * .2, .4 + (i // 3) * .17, -1.9), (2.2 + (i % 3) * .2, .4 + (i // 3) * .17, -.75), .09, wood, n=8)
    crate(3.9, .35, 3.7, .6, .4, .5, .2)
    barrel(2.4, .35, 3.9, red)
    barrel(2.7, .35, 3.7, plain)
    sandbags([(-4.15, -.1), (-2.7, -.1)], 3, seed=4)
    sandbags([(4.15, -.1), (3.1, -.1)], 3, seed=9)
    for s in both:
        cyl((s * 4.2, .3, 4.2), (s * 4.2, 1.5, 4.2), .04, wood, n=6)
        box(s * 4.2, 1.55, 4.2, .16, .18, .16, dark, .02)
        ball(s * 4.2, 1.55, 4.2, .1, .08, .1, lamp if s < 0 else red, 8, 6)
    railing([(-4.35, .35, 4.3), (-2.05, .35, 4.3)], .32)
    canopy([(1.6, 1.9, -1.2), (2.9, 2.0, -1.2), (2.9, 1.75, -.0), (1.6, 1.65, .0)], .22)
    for px, pz in ((1.6, .0), (2.9, .0), (2.9, -1.2)):
        cyl((px, .3, pz), (px, 1.95 if pz < -.5 else 1.72, pz), .035, wood, n=6)

    group('tier2')
    # Second derrick mast over the slip and a lookout on the shed.
    for s in both:
        cyl((s * 1.62, .3, -.35), (s * 1.62, 3.0, -.35), .085, yellow, n=8)
        wire([(s * 1.62, 2.2, -.35), (s * .9, 2.98, -.35)], .05, yellow, 5)
        box(s * 1.62, .4, -.35, .34, .2, .34, dark, .02)
    box(0, 3.06, -.35, 3.6, .2, .24, yellow, .02)
    box(.4, 3.2, -.35, .5, .22, .4, red, .03)
    cyl((.4, 1.7, -.35), (.4, 3.1, -.35), .02, dark, n=4)
    box(.4, 1.64, -.35, .14, .16, .12, dark, .02)
    group('tier3')
    # Watchtower at the corner, flags along the ridge.
    for sx in both:
        for sz in both:
            cyl((-3.55 + sx * .5, .3, -.75 + sz * .4), (-3.55 + sx * .38, 3.1, -.75 + sz * .32), .055, wood, n=6)
    for y in (1.1, 2.1):
        for sz in both:
            wire([(-4.0, y, -.75 + sz * .38), (-3.1, y + .8, -.75 + sz * .36)], .03, wood, 4)
    box(-3.55, 3.14, -.75, 1.15, .08, 1.0, deckw, .01)
    for s in both:
        box(-3.55 + s * .54, 3.36, -.75, .05, .36, .98, wood)
        box(-3.55, 3.36, -.75 + s * .47, 1.1, .36, .05, wood)
        for q in both:
            cyl((-3.55 + s * .5, 3.1, -.75 + q * .43), (-3.55 + s * .5, 4.0, -.75 + q * .43), .03, wood, n=5)
    solid([(-3.55 + s * .72, 3.98, -.75 + q * .65) for s in both for q in both] + [(-3.55, 4.42, -.75)], roofing)
    banner(-1.35 - 1.1, 2.5, F + .28, .55, .8)
    banner(-1.35 + 1.1, 2.5, F + .28, .55, .8)
    cyl((-1.35, 2.5, -2.6), (-1.35, 4.5, -2.6), .035, dark, .015, n=6)
    cloth_sheet([[(-1.35 + .02 * math.sin(t * 9), 4.45 - .6 * k, -2.6 + .95 * t) for t in (0, .25, .5, .75, 1)] for k in (0, .5, 1)], red, (.012, 0, 0))
    models = bake('kc-shipyard', 1024)
    portrait('kc-shipyard', models, yaw=.5, pitch=.62)
