"""Air works with two broad runways on which the fighters park.

Everything is laid out in metres of the game: the plot is 12 m wide and the
building takes up 85 % of it. The middle of each runway runs along x = +-2.45
and it carries two lanes, 1.04 m to either side. The four jets stand on them in a
row right in front of the hangars at z = -.65, noses out, each with a clear way
out of its own. `aviation.ts` knows these places. The
runways are the first upgrade, so nothing of the body stands where they come to
lie.
"""
from yard import *

K = 1 / .861
arched = material('arched', 0x7f8559, .6, ribs=('Z', .2, .5), streaks=.4, wear=.4, camo=0x958455, camo_scale=.6, dust=.35, grime=.4, noise_scale=2, reach=.7)
apron = material('apron', 0x7f7464, .94, blocks=1.1, dust=.6, grime=.5, noise_scale=1.7, reach=.8)
line = material('line', 0xd9d3bd, .8, dust=.3, wear=.5, bare=0x7a746a)
glass = KC.glass()


def vault(cx, r, z0, z1, h=.92, n=14):
    """Half-round hangar of corrugated plate with ribs, open at the front."""
    arc = lambda q, z: [(cx + q * math.cos(math.pi * i / n), .12 + q * h * math.sin(math.pi * i / n), z) for i in range(n + 1)]
    surface([arc(r, z0), arc(r, z1), arc(r - .09, z1), arc(r - .09, z0)], arched)
    for z in (z0, (z0 + z1) / 2, z1):
        for i in range(n):
            a, b = math.pi * i / n, math.pi * (i + 1) / n
            solid([(cx + q * math.cos(t), .12 + q * h * math.sin(t), z + d) for q in (r - .02, r + .07) for t in (a, b) for d in (-.07, .07)], red if z == z1 else plain)
    solid([(cx + (r - .08) * math.cos(math.pi * i / 12), .12 + (r - .08) * h * math.sin(math.pi * i / 12), z0 + .08 + d) for i in range(13) for d in (-.04, .04)], concrete)
    solid([(cx + (r - .12) * math.cos(math.pi * i / 12), .12 + (r - .12) * h * math.sin(math.pi * i / 12), z1 - .9 + d) for i in range(13) for d in (-.03, .03)], hole)
    for s in both:
        box(cx + s * r * .45, .12 + r * h * .7, z1 - .55, .34, .06, .08, warm)
        # Doors pushed aside.
        solid([(cx + s * r * x, y, z1 + d) for d in (.08, .15) for x, y in ((.72, .1), (1.02, .1), (.72, r * h * .72), (.96, r * h * .4))], panels, .012)


if __name__ == '__main__':
    with placed(scale=K):
        group('body')
        solid([(s * x, y, t * z) for s in both for t in both for x, z in ((5.08, 4.4), (4.4, 5.08)) for y in (0, .1)], apron, .03)
        # Two hangars, each as wide as its runway.
        for s in both:
            vault(s * 2.45, 2.06, -4.85, -2.35, .74, 18)
            box(s * 2.45, .115, -2.14, 3.7, .02, .28, hazard)
            floodlight(s * 1.5, 1.6, -2.2)
            floodlight(s * 3.4, 1.6, -2.2)
        # The control tower rises behind them.
        ty = -4.2
        solid([(s * x, y, ty + t * x) for s in both for t in both for x, y in ((.5, .1), (.44, 2.7))], concrete, .03)
        for i in range(3):
            box(0, 1.5 + i * .42, ty + .47 - i * .01, .26, .18, .06, warm if i == 1 else window)
        box(0, 2.74, ty, 1.4, .1, 1.4, concrete, .025)
        railing([(-.66, 2.79, ty + .66), (.66, 2.79, ty + .66), (.66, 2.79, ty - .66)], .2, .36)
        solid([(s * x, y, ty + t * x) for s in both for t in both for x, y in ((.4, 2.78), (.54, 3.28))], window)
        for s in both:
            for t in both:
                solid([(s * (x + d), y, ty + t * (x + d)) for d in (0, .04) for x, y in ((.39, 2.78), (.53, 3.28))] + [(s * (x - .06), y, ty + t * (x + .02)) for x, y in ((.4, 2.78), (.54, 3.28))], plain)
        solid([(s * x, y, ty + t * x) for s in both for t in both for x, y in ((.7, 3.28), (.7, 3.37), (.5, 3.48))], red, .02)
        cyl((.3, 3.45, ty - .2), (.32, 4.5, ty - .24), .018, dark, .008, n=5)
        dish(-.2, 3.74, ty - .1, .24, yaw=.5, pitch=.5)
        # A lean-to with stacks on one flank of the hangars, tanks on the other.
        solid([(x, y, z) for x, y in ((4.55, .08), (4.98, .08), (4.98, .95), (4.55, 1.1)) for z in (-4.8, -2.5)], concrete, .02)
        for z, h in ((-4.45, 2.5), (-4.0, 2.1)):
            cyl((4.76, .9, z), (4.76, h, z), .13, rust if h < 2.4 else steel, .11, n=12)
            for y in (h - .4, h - .1):
                cyl((4.76, y, z), (4.76, y + .08, z), .155, red, n=12)
            cyl((4.76, h - .02, z), (4.76, h + .01, z), .09, hole, n=10)
        fan(4.76, 1.08, -3.1, .16)
        for i in range(4):
            cyl((-4.76, .1, -4.5 + i * .6), (-4.76, 1.0, -4.5 + i * .6), .2, plain if i % 2 else red, n=14, bevel=.03)
            cyl((-4.76, .6, -4.5 + i * .6), (-4.76, .66, -4.5 + i * .6), .212, steel, n=14)
        # A round pad for helicopters on the open ground in front.
        cyl((0, .09, 1.5), (0, .112, 1.5), 2.0, asphalt, n=36)
        for k in range(32):
            a, b = k * TAU / 32, (k + 1) * TAU / 32
            solid([(q * math.sin(t), y, 1.5 + q * math.cos(t)) for q in (1.66, 1.8) for t in (a, b) for y in (.11, .118)], yellow)
        for s in both:
            box(s * .46, .114, 1.5, .2, .01, 1.7, line)
        box(0, .114, 1.5, .8, .01, .22, line)

        group('tier2')
        for s in both:
            x = s * 2.45
            box(x, .15, 1.45, 4.2, .1, 7.1, asphalt, .012)
            for t in both:
                box(x + t * 1.98, .204, 1.45, .06, .01, 6.9, line)
                # Lamps along both edges.
                for i in range(8):
                    cyl((x + t * 2.06, .19, -1.7 + i * .93), (x + t * 2.06, .27, -1.7 + i * .93), .042, KC.amber() if i % 2 else lamp, .025, n=8)
            # The line between the two lanes, and the threshold at the open end.
            for i in range(9):
                box(x, .204, -1.65 + i * .7, .06, .01, .4, line)
            for i in range(11):
                box(x - 1.65 + i * .33, .204, 4.6, .16, .01, .58, line)
            for t, z in ((-1, -.65), (1, -.65)):
                lane = x + s * t * 1.04
                # Chevrons point the way out of each lane.
                for i in range(2):
                    for q in both:
                        solid([(lane + q * a, y, 3.98 - i * .3 + b) for a, b in ((0, .12), (0, -.02), (.36, -.1), (.36, -.24)) for y in (.2, .21)], yellow)
                # Where the jet comes to rest: a T for the nose wheel, a corner behind each wing.
                box(lane, .204, z + .1, .05, .01, 1.5, yellow)
                box(lane, .204, z + .87, .62, .01, .06, yellow)
                for q in both:
                    box(lane + q * .74, .204, z - 1.12, .32, .01, .05, yellow)
                    box(lane + q * .88, .204, z - .94, .05, .01, .4, yellow)
            # A low blast wall along the outer edge.
            for i in range(5):
                z = -1.45 + i * 1.3
                box(s * 4.88, .36, z, .16, .52, 1.12, concrete, .02, top=.8)
                box(s * 4.88, .64, z, .18, .05, 1.14, red if i % 2 == 0 else plain, .01)
        # A bowser and a dolly of rockets wait between the runways.
        with placed(0, .1, -1.05):
            box(0, .22, 0, .4, .1, 1.3, dark, .02)
            cyl((0, .46, -.58), (0, .46, .2), .22, panels_plain, n=16, bevel=.025)
            cyl((0, .46, -.22), (0, .46, -.16), .23, red, n=16)
            solid([(s * .2, y, z) for s in both for y, z in ((.22, .28), (.22, .7), (.5, .68), (.68, .54), (.68, .28))], paint, .02)
            panel([(-.17, .5, .685), (.17, .5, .685), (.155, .65, .56), (-.155, .65, .56)], glass, .02)
            for s in both:
                for z in (-.42, .46):
                    cyl((s * .14, .13, z), (s * .24, .13, z), .13, rubber, n=12, bevel=.02)
        with placed(0, .1, 1.05):
            box(0, .18, 0, .42, .05, .9, yellow, .01)
            for s in both:
                for z in (-.28, .28):
                    cyl((s * .18, .09, z), (s * .24, .09, z), .09, rubber, n=10)
            for i in range(3):
                x = -.14 + i * .14
                cyl((x, .26, -.45), (x, .26, .3), .055, canvas, n=9)
                cyl((x, .26, .3), (x, .26, .48), .055, red, .01, n=9)
        cyl((0, .1, 4.7), (0, 1.5, 4.7), .025, steel, n=6)
        cyl((0, 1.44, 4.7), (.5, 1.36, 4.8), .13, red, .055, n=10)
        for i in range(3):
            barrel(0, .1, 2.2 + i * .34, red if i % 2 else plain, .32, .12)
        with placed(0, .1, 0):
            sandbags([(-.24, 3.75), (.24, 3.75)], 2, .9, seed=5)

        group('tier3')
        # A radar on the roof, masts with lights, nets over the flanks.
        for s in both:
            a, b = s * 5.0, s * 4.2
            canopy(((a, 1.3, -2.6), (b, 1.95, -2.75), (b, 1.95, -4.4), (a, 1.3, -4.6)), .12, 6)
            cyl((s * 4.9, .1, 4.86), (s * 4.9, 2.5, 4.86), .05, steel, .035, n=8)
            box(s * 4.8, 2.5, 4.78, .6, .08, .08, dark, .01, yaw=s * .78)
            for t in both:
                floodlight(s * 4.8 + t * .17, 2.4, 4.78 - s * t * .17, math.pi - s * .78)
            banner(s * .28, 2.68, ty + .74, .22, .8)
            solid([(s * 2.45 + x, y, -3.6 + z) for x, y in ((-.55, 1.58), (.55, 1.58), (.42, 1.86), (-.42, 1.86)) for z in (-.45, .45)], panels, .02)
        cyl((2.45, 1.84, -3.6), (2.45, 2.12, -3.6), .08, dark, n=10)
        cloth_sheet([[(2.45 + .8 * t, 2.36 + v * .24, -3.68 + .16 * t * t) for t in np.linspace(-1, 1, 9)] for v in (-1, 0, 1)], panels_plain, (0, 0, -.05))
        for t in np.linspace(-1, 1, 6):
            box(2.45 + .8 * t, 2.36, -3.75 + .16 * t * t, .025, .5, .025, dark)
        fan(-2.45, 1.84, -3.6, .22)
    models = bake('kc-airfield', 1024)
    portrait('kc-airfield', models, yaw=.5, pitch=.62)
