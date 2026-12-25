"""Jet base: two hardstands at x +-1.55 along z, blast walls, flight hut.

Jets park over the painted boxes, so nothing tall stands there.
"""
from yard import *

apron = material('apron', 0x8b8374, .93, blocks=1.1, dust=.55, grime=.45, noise_scale=1.7, reach=.8)
line = material('line', 0xd9d3bd, .8, dust=.3, wear=.5, bare=0x7a746a)

if __name__ == '__main__':
    group('body')
    solid([(s * x, y, t * z) for s in both for t in both for x, z in ((4.42, 3.8), (3.8, 4.42)) for y in (0, .1)], apron, .03)
    for s in both:
        x = s * 1.6
        box(x, .12, .1, 2.55, .06, 8.2, asphalt, .01)
        # Edge lines, dashes, threshold bars and nose-wheel stops.
        for t in both:
            box(x + t * 1.14, .155, .1, .06, .012, 7.9, line)
        for i in range(7):
            box(x, .155, -2.9 + i * .92, .07, .012, .46, line)
        for i in range(6):
            box(x - .75 + i * .3, .155, 3.7, .14, .012, .7, line)
        for t in both:
            solid([(x + t * a, y, z) for a, z in ((.04, -3.2), (.04, -3.38), (.5, -3.62), (.5, -3.8)) for y in (.15, .162)], red)
        for i in range(8):
            for t in both:
                cyl((x + t * 1.32, .1, -3.6 + i * 1.03), (x + t * 1.32, .2, -3.6 + i * 1.03), .05, KC.amber() if i % 2 else lamp, .03, n=8)
        # Jet blast deflector.
        solid([(x + t * 1.1, y, z) for t in both for y, z in ((.1, -4.3), (.1, -4.1), (.72, -4.38), (.72, -4.3))], hazard, .01)
        for i in range(4):
            box(x - .8 + i * .53, .36, -4.33, .06, .5, .16, steel)
        # Revetment wall on the outer edge: concrete tees and sandbags.
        for i in range(5):
            z = -3.0 + i * 1.35
            solid([(s * (3.62 + a), y, z + d) for d in (-.6, .6) for a, y in ((-.3, .1), (.3, .1), (-.06, .3), (.06, .3))], concrete, .02)
            box(s * 3.62, .72, z, .14, .95, 1.22, concrete, .02)
        box(s * 3.62, 1.21, -.3, .18, .05, 6.7, red, .01)
        for z in (-3.4, 3.1):
            cyl((s * 4.1, .1, z), (s * 4.1, 1.7, z), .035, steel, n=6)
            box(s * 4.1, 1.72, z, .1, .06, .1, dark)
            floodlight(s * 4.02, 1.68, z, -s * 1.2)
    # Centre island: flight hut at the rear, fuel cells and arming gear.
    box(0, .14, .1, .62, .1, 7.6, concrete, .015)
    solid([(s * x, y, z) for s in both for x, y in ((.38, .1), (.33, 1.15)) for z in (-3.9, -2.6)], panels, .03)
    solid([(s * x, y, z) for s in both for x, y in ((.33, 1.13), (.42, 1.5)) for z in (-3.75, -2.7)], window)
    solid([(s * x, y, z) for s in both for x, y, z in ((.5, 1.5, -3.95), (.5, 1.5, -2.5), (.5, 1.6, -3.95), (.5, 1.6, -2.5), (.3, 1.72, -3.7), (.3, 1.72, -2.75))], red, .02)
    cyl((0, 1.7, -3.5), (.02, 2.7, -3.55), .02, dark, .008, n=5)
    dish(0, 2.0, -3.0, .24, yaw=.4, pitch=.5)
    for i in range(2):
        cyl((0, .42, -1.9 + i * .95), (0, .42, -1.15 + i * .95), .22, panels_plain, n=14, bevel=.03)
        cyl((0, .42, -1.56 + i * .95), (0, .42, -1.5 + i * .95), .23, red, n=14)
    wire([(0, .3, .1), (.0, .22, .5), (.3, .2, .75), (.62, .19, .7)], .03, dark, 6)
    box(0, .34, .75, .3, .34, .3, yellow, .02)
    for i in range(3):
        cyl((-.18 + i * .18, .29, 1.15), (-.18 + i * .18, .29, 1.95), .065, canvas, n=9)
        cyl((-.18 + i * .18, .29, 1.95), (-.18 + i * .18, .29, 2.12), .065, red, .01, n=9)
    box(0, .2, 1.55, .54, .05, .9, yellow, .01)
    crate(0, .19, 2.65, .4, .3, .5, .1)
    barrel(.0, .19, 3.2, red, .32, .12)
    cyl((0, .19, 3.75), (0, 1.35, 3.75), .025, steel, n=6)
    cyl((0, 1.3, 3.75), (.46, 1.24, 3.86), .12, red, .055, n=10)
    models = bake('kc-runway', 1024)
    portrait('kc-runway', models, yaw=.5, pitch=.65)
