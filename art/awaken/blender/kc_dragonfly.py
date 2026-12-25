"""Dragonfly, the attack helicopter. Twin canopy bubbles read as insect eyes."""
from kit import *

paint, plain, red, steel, dark = KC.paint(), KC.plain(), KC.red(), KC.steel(), KC.dark()
rubber, glass, lamp, yellow = KC.rubber(), KC.glass(), KC.lamp(), KC.yellow()
belly = material('belly', 0x9a8c66, .6, wear=.5, dust=.1)
both = (-1, 1)

if __name__ == '__main__':
    group('body')
    # Slim fuselage flowing into the tail boom.
    loft([(1.62, 0, .5, .05, .05), (1.52, 0, .5, .15, .13), (1.25, 0, .52, .24, .21), (.85, 0, .57, .29, .29), (.3, 0, .64, .33, .38),
          (-.35, 0, .69, .33, .4), (-.75, 0, .74, .26, .32), (-1.1, 0, .82, .15, .19), (-1.7, 0, .9, .1, .13), (-2.35, 0, .98, .07, .1)], paint, 16, 2.6)
    loft([(1.3, 0, .36, .12, .06), (.9, 0, .33, .2, .08), (0, 0, .33, .24, .09), (-.6, 0, .4, .18, .08), (-.9, 0, .52, .1, .05)], belly, 10, 2.4)
    # Tandem glazed cockpits with painted frames.
    loft([(1.36, 0, .62, .06, .05), (1.24, 0, .67, .19, .13), (1.02, 0, .72, .235, .19), (.82, 0, .76, .2, .2), (.72, 0, .78, .13, .15)], glass, 14, 2.1)
    loft([(.76, 0, .86, .08, .08), (.68, 0, .89, .2, .15), (.46, 0, .92, .245, .2), (.24, 0, .93, .2, .2), (.12, 0, .93, .12, .14)], glass, 14, 2.1)
    for z, y, w, h in ((1.03, .72, .243, .2), (.46, .92, .253, .21), (.74, .84, .19, .2)):
        rows = [[(w * math.cos(math.pi * i / 10), y + h * math.sin(math.pi * i / 10), z + d) for i in range(11)] for d in (-.02, .02)]
        surface(rows, plain, closed=False, caps=False)
    # Engines, intakes and hot exhausts either side of the mast.
    for s in both:
        loft([(.32, s * .26, 1.0, .1, .1), (.24, s * .27, 1.0, .15, .15), (-.2, s * .28, 1.0, .155, .16), (-.62, s * .27, .98, .12, .12), (-.76, s * .29, .98, .09, .09)], plain, 12, 2.6)
        cyl((s * .265, 1.0, .315), (s * .265, 1.0, .335), .085, dark, n=12)
        cyl((s * .29, .98, -.74), (s * .35, 1.0, -.9), .085, dark, .1, n=10)
        # Stub wings carry a rocket pod and paired missiles.
        solid([(s * x, y, z) for x, y, z in ((.28, .66, .22), (.28, .72, .22), (.28, .66, -.32), (.28, .72, -.32), (1.24, .57, .08), (1.24, .61, .08), (1.24, .57, -.26), (1.24, .61, -.26))], paint, .012)
        solid([(s * x, y, z) for x in (.86, 1.02) for y, z in ((.655, .15), (.675, .15), (.65, -.29), (.675, -.29))], red)
        cyl((s * .74, .44, .46), (s * .74, .44, -.36), .125, plain, n=14, bevel=.012)
        cyl((s * .74, .44, .455), (s * .74, .44, .475), .1, dark, n=14)
        for k in range(6):
            a = k * TAU / 6
            cyl((s * .74 + .062 * math.cos(a), .44 + .062 * math.sin(a), .47), (s * .74 + .062 * math.cos(a), .44 + .062 * math.sin(a), .5), .02, yellow, .006, n=6)
        box(s * .74, .6, 0, .06, .1, .3, dark)
        box(s * 1.13, .53, -.06, .2, .05, .3, dark, .01)
        for q in both:
            x = s * 1.13 + q * .075
            cyl((x, .45, .38), (x, .45, -.4), .045, belly, n=8)
            cyl((x, .45, .38), (x, .45, .5), .045, red, .012, n=8)
            box(x, .45, -.35, .15, .012, .1, dark)
            box(x, .45, -.35, .012, .15, .1, dark)
        box(s * 1.25, .59, -.09, .03, .06, .14, KC.lamp() if s > 0 else KC.amber())
        # Fixed main gear.
        wire([(s * .22, .42, .3), (s * .42, .2, .34)], .032, steel, 6)
        cyl((s * .4, .13, .34), (s * .49, .13, .34), .13, rubber, n=12, bevel=.02)
        solid([(s * .02, 1.0, -1.98), (s * .02, 1.02, -2.2), (s * .62, .98, -2.08), (s * .62, .99, -2.24), (s * .02, 1.03, -1.98), (s * .62, 1.0, -2.08)], paint)
        box(s * .6, .99, -2.16, .03, .2, .2, red, .006)
    cyl((-.03, .62, -2.2), (.03, .62, -2.2), .07, rubber, n=10)
    wire([(0, .9, -2.1), (0, .64, -2.2)], .022, steel, 5)
    # Doghouse fairing below the hub, swept fin and tail rotor.
    loft([(.3, 0, 1.06, .1, .08), (.1, 0, 1.12, .17, .14), (-.35, 0, 1.12, .16, .14), (-.8, 0, .98, .06, .08)], paint, 12, 2.4)
    solid([(x, y, z) for x in (-.03, .03) for y, z in ((.95, -2.0), (.95, -2.4), (1.58, -2.42), (1.58, -2.62))], paint, .01)
    solid([(x, y, z) for x in (-.036, .036) for y, z in ((1.3, -2.22), (1.3, -2.52), (1.48, -2.35), (1.48, -2.59))], red)
    cyl((.03, 1.34, -2.42), (.11, 1.34, -2.42), .04, steel, n=8)
    for k in range(4):
        a = k * TAU / 4 + .5
        box(.1, 1.34 + .22 * math.sin(a), -2.42 + .22 * math.cos(a), .02, .07, .42, dark, pitch=-a)
    # Sensor ball and the chin gun.
    ball(0, .43, 1.42, .1, .1, .1, dark, 10, 6)
    box(0, .43, 1.51, .08, .05, .03, glass)
    ball(0, .28, 1.02, .11, .1, .13, dark, 10, 6)
    cyl((0, .25, 1.05), (0, .23, 1.62), .025, steel, n=8)
    cyl((0, .23, 1.58), (0, .228, 1.68), .036, dark, n=8)

    group('part')
    cyl((0, 1.18, 0), (0, 1.46, 0), .05, steel, n=8)
    cyl((0, 1.4, 0), (0, 1.5, 0), .13, dark, .1, n=12)
    ball(0, 1.5, 0, .1, .06, .1, red, 10, 4, .01)
    for k in range(5):
        with placed(yaw=k * TAU / 5):
            box(.2, 1.46, 0, .22, .045, .07, steel, .008)
            solid([(x, 1.46 + y - max(0, x - 1.6) * .05, z) for x, y, z in ((.28, 0, -.07), (.28, .025, 0), (.28, 0, .07), (2.28, 0, -.085), (2.28, .018, 0), (2.28, 0, .055))], dark)
            solid([(x, 1.43 + y, z) for x, y, z in ((2.26, 0, -.09), (2.26, .024, 0), (2.26, 0, .06), (2.48, 0, -.075), (2.48, .016, 0), (2.48, 0, .03))], yellow)
    models = bake('kc-dragonfly', 1024)
    portrait('kc-dragonfly', models, yaw=.7, pitch=.4, fill=.98)
