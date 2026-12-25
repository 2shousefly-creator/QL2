"""Barracks: twin arched huts around a drill yard."""
from yard import *


def hut(cx, z0, z1, r, y0=.1):
    """Quonset hut along z with brick end walls."""
    n = 14
    shell = [[(cx + r * math.cos(math.pi * i / n), y0 + .28 + r * .92 * math.sin(math.pi * i / n), z) for i in range(n + 1)] for z in (z0, z1)]
    inner = [[(cx + (r - .05) * math.cos(math.pi * i / n), y0 + .28 + (r - .05) * .92 * math.sin(math.pi * i / n), z) for i in range(n + 1)] for z in (z1, z0)]
    surface(shell + inner, arched)
    m = 7
    for k in range(m + 1):
        z = z0 + (z1 - z0) * k / m
        for i in range(n):
            a, b = math.pi * i / n, math.pi * (i + 1) / n
            solid([(cx + q * math.cos(t), y0 + .28 + q * .92 * math.sin(t), z + d) for q in (r, r + .035) for t in (a, b) for d in (-.03, .03)], red if k in (0, m) else plain)
    for z, s in ((z0 + .06, -1), (z1 - .06, 1)):
        solid([(cx + (r - .06) * math.cos(math.pi * i / 10), y0 + .28 + (r - .06) * .9 * math.sin(math.pi * i / 10), z + d) for i in range(11) for d in (-.04, .04)] +
              [(cx + t * (r - .06), y0, z + d) for t in both for d in (-.04, .04)], concrete)
    box(cx, y0 + .14, (z0 + z1) / 2, r * 2 + .1, .28, z1 - z0, concrete, .02)


arched = material('arched', 0x7f8559, .6, ribs=('Z', .16, .5), streaks=.4, wear=.4, camo=0x958455, camo_scale=.9, dust=.35, grime=.4, noise_scale=2, reach=.6)

if __name__ == '__main__':
    group('body')
    solid([(s * x, y, z) for s in both for x, z in ((2.93, -2.4), (2.4, -2.93), (2.93, 2.4), (2.4, 2.93)) for y in (0, .1)], slab, .03)
    hut(-1.55, -2.55, .75, 1.08)
    hut(.95, -2.55, .15, 1.08)
    # Front doors with hoods, lamps and lit portholes.
    for cx, z in ((-1.55, .75), (.95, .15)):
        box(cx, .62, z - .01, .72, 1.02, .08, hole)
        for s in both:
            box(cx + s * .19, .6, z + .04, .34, .96, .05, panels, .012)
            box(cx + s * .66, .72, z + .02, .28, .26, .06, warm, .01)
            box(cx + s * .66, .72, z + .045, .32, .035, .04, plain)
            box(cx + s * .66, .72, z + .045, .035, .3, .04, plain)
        solid([(cx + s * .5, y, zz) for s in both for y, zz in ((1.2, z), (1.27, z), (1.13, z + .42), (1.17, z + .42))], red, .01)
        floodlight(cx, 1.42, z + .08)
        box(cx, .16, z + .3, .9, .06, .5, concrete, .01)
    # Drill yard: painted square, duckboards, flagpole, obstacle wall.
    box(1.1, .11, 1.55, 3.1, .03, 2.3, asphalt)
    for x in (-.32, 2.52):
        box(x, .13, 1.55, .05, .015, 2.1, panels_plain)
    for i in range(4):
        box(1.1, .13, .68 + i * .56, 2.7, .015, .04, panels_plain)
    cyl((2.62, .1, .55), (2.62, 3.5, .55), .035, steel, .02, n=8)
    ball(2.62, 3.53, .55, .05, .05, .05, yellow, 8, 5)
    cloth_sheet([[(2.62 - .92 * t, 3.4 - h * .6 - .05 * math.sin(t * 5), .55 + .09 * math.sin(t * 6 + h)) for t in np.linspace(0, 1, 7)] for h in (0, .5, 1)], red, (0, 0, -.03))
    # Sandbag rifle pit, targets and bunks of crates.
    sandbags([(-2.75, 1.5), (-2.7, 2.65), (-1.2, 2.7)], 3, seed=3)
    sandbags([(1.6, 2.72), (2.68, 2.66), (2.74, 1.7)], 2, seed=8)
    for i in range(2):
        with placed(-.75 + i * .5, .1, 2.45, yaw=.15 * (i * 2 - 1)):
            for s in both:
                cyl((s * .13, 0, 0), (s * .13, .3, 0), .016, wood, n=4)
            box(0, .5, 0, .38, .46, .03, canvas, .008)
            cyl((0, .5, .015), (0, .5, .025), .13, red, n=14)
            cyl((0, .5, .025), (0, .5, .032), .055, canvas, n=12)
    crate(-2.2, .1, 1.35, .5, .34, .36, .1)
    crate(-2.15, .44, 1.33, .34, .24, .26, -.25, canvas)
    crate(-1.65, .1, 1.45, .36, .28, .34, -.2)
    barrel(2.45, .1, -.35, red)
    barrel(2.42, .1, -.02, plain)
    # Water tower and stove pipes behind the huts.
    for s in both:
        for t in both:
            cyl((2.45 + s * .26, .1, -2.35 + t * .26), (2.45 + s * .2, 1.9, -2.35 + t * .2), .03, steel, n=5)
    cyl((2.45, 1.88, -2.35), (2.45, 2.5, -2.35), .38, rust, n=16, bevel=.02)
    cyl((2.45, 2.5, -2.35), (2.45, 2.72, -2.35), .41, plain, .04, n=16)
    for x, z in ((-2.0, -1.9), (.5, -1.9)):
        cyl((x, 1.0, z), (x, 1.9, z), .06, dark, n=8)
        cyl((x, 1.9, z), (x, 1.98, z), .1, steel, .03, n=8)
    ladder(-.3, -2.68, .1, 1.1)

    group('tier2')
    # Upper guard post bridging the two huts.
    box(-.3, 1.42, -1.55, 1.15, .1, 1.3, wood, .02)
    solid([(-.3 + s * x, y, -1.55 + z) for s in both for x, y in ((.5, 1.47), (.44, 2.05)) for z in (-.55, .55)], panels, .02)
    for s in both:
        box(-.3 + s * .24, 1.85, -.985, .3, .16, .05, window)
        box(-.3 + s * .485, 1.85, -1.55, .05, .16, .6, window, roll=s * .1)
    solid([(-.3 + s * .62, 2.05, -1.55 + z) for s in both for z in (-.7, .7)] + [(-.3 + s * .5, 2.17, -1.55 + z) for s in both for z in (-.55, .55)], red, .02)
    for s in both:
        cyl((-.3 + s * .5, .1, -.95), (-.3 + s * .5, 1.42, -.95), .04, wood, n=6)
    floodlight(-.3, 2.24, -1.0)
    group('tier3')
    # Radio mast, dish and unit banners on the hut fronts.
    dish(-.3, 2.7, -1.75, .36, yaw=.5, pitch=.5)
    for i in range(3):
        cyl((-.7 + i * .12, 2.15, -2.0), (-.72 + i * .12, 3.5 - i * .35, -2.05), .014, dark, .006, n=5)
    banner(-2.42, 1.42, .84, .42, .74)
    banner(-.68, 1.42, .84, .42, .74)
    with placed(0, .1, 0):
        sandbags([(-2.72, -2.4), (-2.74, .4)], 3, seed=12)
        sandbags([(2.72, -1.7), (2.74, -.6)], 3, seed=15)
    models = bake('kc-barracks', 1024)
    portrait('kc-barracks', models, yaw=.5, pitch=.55)
