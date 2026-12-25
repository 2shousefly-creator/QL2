"""Salamander, the flame tank: lizard ridge, side fuel cells, dragon muzzle."""
from convoy import *

hot = material('hot', 0xe8641e, .5, wear=.5, bare=0x9a8a78, dust=.12, grime=.35)
fire = material('fire', 0xffa030, .4, glow=True)
scorch = material('scorch', 0x3a302b, .7, wear=.6, bare=0x8f7a64, dust=.1)

if __name__ == '__main__':
    group('body')
    with placed(scale=1.08):
        tracks(.7, 1.15, .32, 6, 44)
    solid([(s * .56, .24, z) for s in both for z in (-1.08, .94)] + [(s * .54, .5, 1.24) for s in both] +
          [(s * .6, .82, .74) for s in both] + [(s * .6, .86, -1.12) for s in both] + [(s * .56, .5, -1.22) for s in both], paint, .03)
    for s in both:
        solid([(s * a, y, z) for a in (.55, .95) for y, z in ((.58, -1.26), (.68, -1.24), (.58, .98), (.68, .9), (.42, 1.26), (.48, 1.26))], paint, .014)
        headlight(s * .44, .7, 1.04)
        # Fuel cells along the flanks with glowing gauges and valve wheels.
        for z in (-.86, -.26):
            cyl((s * .79, .86, z), (s * .79, .86, z + .52), .15, hot, n=14, bevel=.03)
            for d in (.1, .42):
                cyl((s * .79, .86, z + d - .02), (s * .79, .86, z + d + .02), .158, dark, n=14)
            box(s * .935, .87, z + .26, .02, .05, .16, fire)
        wire([(s * .79, .86, .26), (s * .77, .9, .44), (s * .5, .94, .5), (s * .4, .92, .3)], .035, dark, 7)
    skirts(.965, -1.14, 1.12, 6, .48, .32, marked=(0, 5))
    # Snout: toothed armoured jaw, scorched by its own flame.
    solid([(s * x, y, z) for s in both for x, y, z in ((.5, .5, 1.2), (.38, .44, 1.46), (.5, .64, 1.08), (.34, .58, 1.42))], scorch, .015)
    for i in range(6):
        x = -.3 + i * .12
        solid([(x - .035, .47, 1.44), (x + .035, .47, 1.44), (x, .47, 1.5), (x, .32, 1.5)], canvas)
    for i in range(5):
        box(-.36 + i * .18, .76, .94, .15, .05, .22, red if i % 2 else plain, .01, pitch=.33)
    grille(0, .87, -.86, .8, .44, 6)
    for s in both:
        cyl((s * .4, .72, -1.16), (s * .4, .74, -1.36), .07, dark, n=10)

    group('part')
    cyl((0, .82, -.05), (0, .94, -.05), .54, dark, n=22)
    # Rounded saurian turret with heavy brows and lit eyes.
    solid([(s * x, y, z) for s in both for x, y, z in ((.3, .92, .7), (.56, .92, .26), (.6, .92, -.5), (.4, .92, -.76), (.2, 1.34, .5), (.4, 1.44, .06), (.42, 1.46, -.44), (.3, 1.4, -.66))], paint, .04)
    for s in both:
        solid([(s * x, y, z) for x, y, z in ((.16, 1.3, .56), (.44, 1.26, .34), (.2, 1.42, .3), (.42, 1.4, .12), (.2, 1.38, .62), (.48, 1.33, .36))], red, .015)
        box(s * .33, 1.235, .53, .17, .06, .04, fire, yaw=s * .55, pitch=-.2)
        # Pressurised cells either side of the projector.
        cyl((s * .68, 1.24, -.62), (s * .68, 1.24, .24), .185, hot, n=16, bevel=.045)
        for z in (-.46, -.19, .08):
            cyl((s * .68, 1.24, z - .025), (s * .68, 1.24, z + .025), .196, dark, n=16)
        cyl((s * .68, 1.24, .24), (s * .68, 1.24, .34), .06, steel, n=10)
        wire([(s * .68, 1.24, .32), (s * .64, 1.28, .56), (s * .34, 1.34, .7), (s * .15, 1.36, .84)], .036, brass, 8)
        box(s * .68, 1.44, -.19, .1, .03, .34, red, .01)
    # Dorsal ridge of heat fins.
    for i in range(6):
        z, h = .16 - i * .15, (.13, .19, .23, .22, .17, .11)[i]
        solid([(x, y, zz) for x in (-.02, .02) for y, zz in ((1.42, z + .06), (1.42, z - .07), (1.45 + h, z - .1))], red if i % 2 else hot)
    # Projector: insulated tube, vented jacket, flared dragon mouth and pilot.
    cyl((0, 1.33, .4), (0, 1.48, 1.12), .15, dark, .13, n=16)
    cyl((0, 1.46, 1.04), (0, 1.62, 1.8), .115, steel, .1, n=14)
    for i in range(5):
        z = 1.14 + i * .13
        cyl((0, 1.483 + i * .0275, z), (0, 1.489 + i * .0275, z + .05), .15, hot if i % 2 else scorch, n=14)
    cyl((0, 1.61, 1.76), (0, 1.69, 2.12), .1, scorch, .2, n=16)
    cyl((0, 1.685, 2.09), (0, 1.692, 2.13), .16, fire, .12, n=14)
    for k in range(6):
        a = k * TAU / 6
        solid([(.17 * math.cos(a + d), 1.68 + .17 * math.sin(a + d), 2.08) for d in (-.2, .2)] + [(.215 * math.cos(a), 1.68 + .215 * math.sin(a), 2.06), (.2 * math.cos(a), 1.715 + .2 * math.sin(a), 2.27)], brass)
    wire([(0, 1.3, 1.0), (0, 1.36, 1.5), (0, 1.48, 1.95), (0, 1.56, 2.12)], .022, brass, 6)
    hatch(.2, 1.44, -.36, .13)
    hatch(-.2, 1.44, -.36, .11, plain)
    aerial(-.34, 1.42, -.6, .75)
    models = bake('kc-salamander', 1024)
    portrait('kc-salamander', models, yaw=.62, pitch=.42)
