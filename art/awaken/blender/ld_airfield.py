"""Air works after the picture the player gave: a round hub at the rear with the
control tower rising out of it, and two runways that part from there.

Laid out in metres of the game, see kc_airfield.py. The middle of each runway
goes through x = 2.45 + .05 z, mirrored, with a lane 1.04 m to either side. The jets
park on the lanes in a row right in front of the hangars, at z = -.65.
"""
from federation import *

K = 1 / .861
runway = material('runway', 0x2b3642, .85, blocks=1.2, dust=.3, grime=.35, noise_scale=1.6, reach=.6)
LEAN = .05
mid = lambda z: 2.45 + LEAN * z


def disc(x, z, r, y0, y1, mat, n=32, bevel=0):
    cyl((x, y0, z), (x, y1, z), r, mat, n=n, bevel=bevel)


def strip(s, a0, a1, z0, z1, y0, y1, mat, bevel=0):
    """A band along one runway, `a` metres off its middle, outwards positive."""
    return solid([(s * (mid(z) + a), y, z) for a in (a0, a1) for z in (z0, z1) for y in (y0, y1)], mat, bevel)


if __name__ == '__main__':
    with placed(scale=K):
        group('body')
        octa(0, 0, 5.08, 5.08, .75, 0, .1, deck, 1, .03)
        # The hub: a ring wall round a lift that brings the aircraft up.
        hz = -3.62
        disc(0, hz, 1.42, .08, .3, frame, 40, .02)
        rows = []
        for r, y in ((1.36, .28), (1.3, 1.12), (1.22, 1.3), (.98, 1.3), (.94, 1.18), (.92, .4)):
            rows.append([(r * math.cos(TAU * i / 40), y, hz + r * math.sin(TAU * i / 40)) for i in range(40)])
        surface(rows, shell, caps=False)
        disc(0, hz, .95, .38, .44, hole, 36)
        disc(0, hz, .72, .43, .47, navy, 36)
        for k in range(24):
            a, b = k * TAU / 24, (k + .55) * TAU / 24
            solid([(q * math.cos(t), y, hz + q * math.sin(t)) for q in (1.02, 1.12) for t in (a, b) for y in (1.295, 1.32)], yellow if k % 2 else cyan)
        for k in range(8):
            a = k * TAU / 8 + .39
            with placed(1.32 * math.cos(a), 0, hz + 1.32 * math.sin(a), yaw=math.pi / 2 - a):
                box(0, .7, 0, .34, .7, .1, trim if k % 2 else frame, .02)
        # Wings of the hub: two workshops with sloping roofs, a mouth for each lane.
        for s in both:
            solid([(s * x, y, z) for x, y, z in ((.72, .08, -4.85), (.42, .08, -2.3), (4.5, .08, -2.3), (4.5, .08, -4.85), (.8, 1.34, -4.8), (.5, 1.34, -2.42), (4.38, .96, -2.42), (4.38, .96, -4.8))], shell, .03)
            for a, b in ((1.1, 2.3), (2.62, 3.95)):
                roof = lambda x: 1.34 - (x - .5) * .098
                solid([(s * x, roof(x) + d, z) for x in (a, b) for z in (-4.5, -2.75) for d in (-.02, .04)], pane, .01)
                for i in range(3):
                    box(s * (a + b) / 2, roof((a + b) / 2) + .05, -4.2 + i * .62, b - a + .1, .05, .07, trim, .01, roll=-s * .098)
            for x in (mid(-2.3) - 1, mid(-2.3) + 1):
                box(s * x, .46, -2.3, 1.78, .7, .06, hole)
                for t in both:
                    box(s * x + t * .92, .46, -2.27, .07, .74, .08, cyan)
                box(s * x, .87, -2.25, 1.92, .1, .12, trim, .015)
            box(s * mid(-2.0), .115, -2.03, 3.9, .02, .24, hazard)
            # Stores, tanks and an exhaust on the flanks.
            octa(s * 4.78, -4.3, .22, .46, .08, .08, .8, frame, .96, .02)
            octa(s * 4.78, -4.3, .2, .43, .07, .78, .9, trim, .94, .012)
        fan(4.78, .9, -4.3, .15)
        canister(-4.78, .1, -3.4, .16, .62)
        canister(-4.78, .1, -2.95, .16, .62, trim)
        canister(4.78, .1, -3.4, .16, .62, trim)
        canister(4.78, .1, -2.95, .16, .62)
        # The control tower stands on the lift of the hub.
        tz = hz
        solid([(s * a * w, y, tz + t * a) for s in both for t in both for a, y, w in ((.66, .4, 1), (.46, .7, 1), (.32, 2.2, 1))], shell, .03)
        for s in both:
            solid([(s * x, y, tz + z) for x, y in ((.5, .5), (.3, 2.4), (.16, 2.4), (.24, .5)) for z in (-.12, .12)], graphite, .015)
            box(s * .2, 1.5, tz + .42, .05, .9, .04, cyan, pitch=-.1)
        cyl((0, 2.15, tz), (0, 2.45, tz), .36, frame, .7, n=16)
        cyl((0, 2.44, tz), (0, 2.78, tz), .68, pane, .78, n=16)
        cyl((0, 2.77, tz), (0, 2.9, tz), .86, trim, .82, n=16, bevel=.02)
        cyl((0, 2.89, tz), (0, 3.02, tz), .74, shell, .5, n=16)
        disc(0, tz, .34, 3.0, 3.06, hole, 18)
        cyl((.5, 2.9, tz - .3), (.52, 3.8, tz - .32), .018, graphite, .008, n=5)
        # A hexagon of light for helicopters on the ground before the hub.
        hexa = lambda q, y: [(q * math.sin(k * TAU / 6), y, .55 + q * math.cos(k * TAU / 6)) for k in range(6)]
        solid(hexa(1.62, .09) + hexa(1.62, .115), navy, .005)
        for k in range(6):
            a, b = k * TAU / 6, (k + 1) * TAU / 6
            solid([(q * math.sin(t), y, .55 + q * math.cos(t)) for q in (1.36, 1.46) for t in (a + .05, b - .05) for y in (.11, .12)], cyan if k % 2 else white)

        group('tier2')
        for s in both:
            # The deck on its beams, grey shoulders and lit edges.
            strip(s, -2.12, 2.12, -2.12, 5.04, .1, .19, frame, .012)
            strip(s, -1.98, 1.98, -2.08, 5.0, .18, .205, runway)
            for a in (-2.05, 2.05):
                strip(s, a - .06, a + .06, -2.1, 5.02, .185, .24, shell)
                strip(s, a - .018, a + .018, -2.0, 4.9, .235, .25, cyan)
            strip(s, -2.1, 2.1, 4.86, 5.05, .19, .25, trim, .01)
            # A lit line between the lanes.
            for z in np.arange(-1.8, 4.6, .62):
                strip(s, -.022, .022, z, z + .4, .2, .212, cyan)
            for i in range(8):
                a = -1.75 + i * .47
                solid([(s * (mid(z) + a + b), y, z) for b, z in ((-.12, 4.46), (.06, 4.46), (.2, 4.78), (.02, 4.78)) for y in (.2, .213)], yellow)
            for a, z in ((-1.04, -.65), (1.04, -.65)):
                lane = lambda w: mid(w) + a
                # Chevrons point the way out of each lane.
                for i in range(2):
                    w = 3.72 + i * .36
                    for t in both:
                        solid([(s * (lane(w) + t * q), y, w + b) for q, b in ((0, .2), (0, .08), (.4, -.04), (.4, -.16)) for y in (.2, .212)], white)
                # Where the jet comes to rest: brackets of light at its corners.
                for t in both:
                    for e in both:
                        x, w = lane(z) + t * .84, z + e * 1.18
                        solid([(s * (x + d), y, w + b) for d in (-.025, .025) for b in (0, -e * .42) for y in (.2, .213)], yellow)
                        solid([(s * (x + d), y, w + b) for d in (0, -t * .3) for b in (-.025, .025) for y in (.2, .213)], yellow)
            # Slim blast fins along the outer edge.
            for i in range(5):
                z = -1.35 + i * 1.3
                x = mid(z) + 2.28
                if x < 5:
                    solid([(s * (x + d), y, z + b) for d, y, b in ((0, .1, -.5), (0, .1, .5), (.1, .1, -.5), (.1, .1, .5), (.05, .62, -.42), (.05, .62, .3), (.12, .62, -.42), (.12, .62, .3))], shell, .015)
                    solid([(s * (x + d), y, z + b) for d in (.03, .135) for y in (.6, .66) for b in (-.43, .31)], trim)
        # Missiles on a rack and a beacon where the runways part.
        for i in range(3):
            cyl((-.13 + i * .13, .2, -1.2), (-.13 + i * .13, .2, -.6), .045, white, n=9)
            cyl((-.13 + i * .13, .2, -.6), (-.13 + i * .13, .2, -.44), .045, blue, .01, n=9)
        octa(0, 3.9, .3, .3, .1, .08, .34, frame, .9, .02)
        cyl((0, .34, 3.9), (0, .95, 3.9), .07, shell, .04, n=10)
        cyl((0, .95, 3.9), (0, 1.06, 3.9), .07, cyan, .05, n=10)

        group('tier3')
        # Long-range sensor on the tower, fins round the hub, corner emitters.
        with placed(0, 3.42, tz, pitch=-.4):
            cloth_sheet([[(.46 * t * math.cos(TAU * i / 16), .46 * t * math.sin(TAU * i / 16), .17 * t * t) for i in range(17)] for t in (.02, .5, 1)], shell, (0, 0, -.03))
            cyl((0, 0, 0), (0, 0, .32), .018, graphite, n=5)
            ball(0, 0, .34, .04, .04, .04, cyan, 8, 5)
        cyl((0, 3.0, tz), (0, 3.4, tz), .07, graphite, n=8)
        for s in both:
            for t in both:
                a = math.pi / 2 + s * .62 if t > 0 else -math.pi / 2 + s * .62
                x, z = 1.3 * math.cos(a), hz + 1.3 * math.sin(a)
                solid([(x + d, y, z + e) for d in (-.05, .05) for y, e in ((1.1, -.3), (1.1, .3), (2.1, -.36), (2.1, -.08))], shell, .015)
                solid([(x + d, y, z + e) for d in (-.06, .06) for y, e in ((1.8, -.35), (1.8, -.02), (2.11, -.37), (2.11, -.07))], trim)
            pylon(s * 4.92, 4.8, 1.3, .3)
            pylon(s * 4.8, -2.5, 1.5, .36)
    models = bake('ld-airfield', 1024)
    portrait('ld-airfield', models, yaw=.5, pitch=.62)
