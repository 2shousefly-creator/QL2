"""Steam power station: boiler house, tall stack, cooling tower, turbine hall."""
from yard import *

brick = material('brick', 0x8a4a34, .9, blocks=.5, streaks=.4, dust=.45, grime=.5, noise_scale=2.2, reach=.7)
tower = material('tower', 0xa79b86, .92, ribs=('X', .22, .25), streaks=.55, dust=.35, grime=.4, noise_scale=1.8, reach=.8)
coal = material('coal', 0x1d1c1c, .96, dust=.3, noise_scale=6, reach=.5)

if __name__ == '__main__':
    group('body')
    solid([(s * x, y, t * z) for s in both for t in both for x, z in ((2.94, 2.5), (2.5, 2.94)) for y in (0, .1)], slab, .02)

    # Turbine hall on the right under a pitched red roof with a glazed ridge.
    x0, x1, z0, z1 = .15, 2.6, -2.55, .75
    solid([(x, y, z) for x in (x0, x1) for y in (.08, 1.35) for z in (z0, z1)], brick, .02)
    mid = (x0 + x1) / 2
    for s in both:
        solid([(mid + s * a, y, z) for a, y in ((.16, 2.0), (.16, 2.08), (1.36, 1.3), (1.36, 1.38)) for z in (z0 - .1, z1 + .1)], roofing, .01)
    solid([(mid + s * .2, y, z) for s in both for y in (1.95, 2.24) for z in (z0 + .35, z1 - .35)], window)
    box(mid, 2.28, (z0 + z1) / 2, .56, .07, z1 - z0 - .5, red, .012)
    solid([(mid + a, y, z1 + d) for a, y in ((-1.2, 1.3), (1.2, 1.3), (0, 2.0)) for d in (-.06, .03)], brick)
    box(mid, .62, z1 + .02, 1.0, 1.0, .08, hole)
    for i in range(5):
        box(mid, .2 + i * .19, z1 + .06, .96, .15, .04, plain, .008)
    box(mid, 1.2, z1 + .12, 1.2, .08, .24, red, .012)
    for s in both:
        box(mid + s * .88, .85, z1 + .03, .3, .5, .05, warm)
    for i in range(4):
        box(x1 + .02, .85, z0 + .5 + i * .72, .05, .55, .42, warm if i % 2 else window)
        box(x1 + .03, .55, z0 + .5 + i * .72, .08, .05, .5, concrete)

    # Boiler house at the rear, in riveted plate, with the pipes in the open.
    solid([(x, y, z) for x, y in ((-1.35, .08), (.2, .08), (.12, 2.7), (-1.27, 2.7)) for z in (-2.6, -1.05)], panels, .03)
    box(-.58, 2.76, -1.83, 1.66, .12, 1.74, red, .02)
    railing([(-1.35, 2.82, -1.03), (.18, 2.82, -1.03), (.18, 2.82, -2.6)], .24, .4)
    fan(-.2, 2.82, -2.1, .24)
    box(-.95, 2.95, -1.5, .46, .26, .46, plain, .02)
    for i in range(3):
        box(-.95 + i * .37, 1.95, -1.0, .22, .3, .05, warm)
    for i, m in enumerate((rust, steel, rust)):
        x = -1.02 + i * .3
        cyl((x, .3, -.9), (x, 1.6, -.9), .07, m, n=10)
        cyl((x, 1.6, -.9), (x, 1.6, -1.1), .07, m, n=10)
        cyl((x, .92, -.9), (x, 1.0, -.9), .1, yellow, n=10)
    ladder(.0, -.99, .1, 2.7)

    # The stack.
    cyl((-2.05, .08, -2.05), (-2.05, .7, -2.05), .5, brick, .44, n=16, bevel=.02)
    cyl((-2.05, .7, -2.05), (-2.05, 5.3, -2.05), .34, concrete, .2, n=18)
    for y, r in ((3.3, .272), (4.1, .247), (4.9, .222)):
        cyl((-2.05, y, -2.05), (-2.05, y + .36, -2.05), r, red, r - .012, n=18)
    cyl((-2.05, 5.28, -2.05), (-2.05, 5.38, -2.05), .24, dark, n=16)
    cyl((-2.05, 5.375, -2.05), (-2.05, 5.39, -2.05), .17, hole, n=14)
    cyl((-1.75, 1.7, -2.0), (-1.2, 1.7, -1.95), .17, rust, n=12)
    for y in (2.6, 4.6):
        box(-2.05, y, -1.72 - (y - 2.6) * .025, .1, .1, .06, KC.amber())

    # Cooling tower: a waisted shell on slanted legs, dark water below.
    cx, cz = -1.62, 1.15
    prof = [(.34, 1.14), (.75, .98), (1.2, .85), (1.65, .8), (2.05, .82), (2.4, .88)]
    rows = [[(cx + r * math.cos(TAU * i / 28), y, cz + r * math.sin(TAU * i / 28)) for i in range(28)] for y, r in prof]
    rows += [[(cx + (r - .07) * math.cos(TAU * i / 28), y, cz + (r - .07) * math.sin(TAU * i / 28)) for i in range(28)] for y, r in reversed(prof)]
    surface(rows + [rows[0]], tower, caps=False)
    cyl((cx, 1.55, cz), (cx, 1.6, cz), .73, hole, n=24)
    cyl((cx, 2.36, cz), (cx, 2.44, cz), .91, concrete, .91, n=28)
    cyl((cx, 2.3, cz), (cx, 2.45, cz), .8, hole, .8, n=24)
    cyl((cx, .08, cz), (cx, .22, cz), 1.24, concrete, n=28, bevel=.02)
    cyl((cx, .2, cz), (cx, .235, cz), 1.12, window, n=28)
    for k in range(14):
        a, b = k * TAU / 14, (k + .5) * TAU / 14
        for t in (a - .11, a + .11):
            wire([(cx + 1.16 * math.cos(t), .2, cz + 1.16 * math.sin(t)), (cx + 1.12 * math.cos(b), .4, cz + 1.12 * math.sin(b))], .028, concrete, 4)
    # Mains from there to the hall.
    for i in range(2):
        z = .95 + i * .3
        wire([(-.52, .3, z), (.3, .3, z), (.55, .3, .95), (.55, .5, .78)], .09, rust if i else steel, 8)
        box(-.1, .16, z, .12, .16, .2, concrete)

    # Switch yard in the front right corner.
    box(1.55, .13, 2.0, 2.3, .06, 1.4, asphalt, .01)
    for i in range(2):
        x = 1.0 + i * 1.05
        box(x, .52, 1.9, .62, .66, .5, plain, .03)
        for k in range(5):
            box(x - .24 + k * .12, .52, 2.2, .04, .56, .12, dark)
        for k in range(3):
            cyl((x - .2 + k * .2, .85, 1.9), (x - .2 + k * .2, 1.12, 1.9), .045, panels_plain, .03, n=8)
            cyl((x - .2 + k * .2, 1.12, 1.9), (x - .2 + k * .2, 1.17, 1.9), .025, yellow, n=6)
    for x in (.5, 2.62):
        cyl((x, .1, 1.45), (x, 1.75, 1.45), .035, steel, n=6)
    box(1.56, 1.72, 1.45, 2.3, .06, .06, steel)
    for k in range(3):
        for i in range(2):
            wire([(.8 + i * 1.05 + k * .2, 1.17, 1.9), (.8 + i * 1.05 + k * .2, 1.55, 1.66), (.8 + i * 1.05 + k * .2, 1.7, 1.45)], .012, dark, 3)
    railing([(.4, .12, 2.72), (2.72, .12, 2.72), (2.72, .12, 1.2)], .3, .58)
    # Coal for the boilers, with a shovel load on the way up.
    ball(-.2, .1, .2, .62, .34, .5, coal, 12, 6)
    crate(-.25, .1, 2.45, .5, .34, .4, .15)
    barrel(.05, .1, 2.6, red, .34, .13)
    sandbags([(-2.75, 2.55), (-1.6, 2.72)], 2, seed=6)
    models = bake('kc-power', 1024)
    portrait('kc-power', models, yaw=.5, pitch=.5)
