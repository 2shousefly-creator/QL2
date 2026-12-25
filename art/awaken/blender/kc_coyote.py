"""Coyote, the four-wheeled scout. Open gun ring with a crewman on top."""
from kit import *
import kc_lynx

paint, plain, red, steel, dark = KC.paint(), KC.plain(), KC.red(), KC.steel(), KC.dark()
rubber, canvas, glass, lamp, yellow = KC.rubber(), KC.canvas(), KC.glass(), KC.lamp(), KC.yellow()
both = (-1, 1)

if __name__ == '__main__':
    group('body')
    box(0, .36, 0, .82, .2, 1.72, dark, .02)
    # Lower tub, bonnet, armoured cab and cargo bed.
    solid([(s * .5, y, z) for s in both for y, z in ((.4, -.93), (.4, .9), (.64, .93), (.66, -.95))], paint, .02)
    solid([(s * .47, .62, z) for s in both for z in (.3, .93)] + [(s * .42, .76, .84) for s in both] + [(s * .46, .82, .3) for s in both], paint, .025)
    box(0, .8, .6, .3, .035, .34, dark, pitch=.11)
    solid([(s * .56, .5, z) for s in both for z in (-.34, .36)] + [(s * .57, .8, z) for s in both for z in (-.36, .38)] +
          [(s * .44, 1.1, -.3) for s in both] + [(s * .44, 1.1, .14) for s in both], paint, .025)
    for s in both:
        panel([(s * .035, .83, .372), (s * .47, .83, .372), (s * .39, 1.06, .185), (s * .035, 1.06, .185)], glass, .03)
        panel([(s * .575, .81, -.02), (s * .575, .81, .3), (s * .475, 1.05, .12), (s * .475, 1.05, -.02)], glass, .03)
        panel([(s * .575, .81, -.3), (s * .575, .81, -.08), (s * .475, 1.05, -.08), (s * .475, 1.05, -.27)], glass, .03)
        box(s * .578, .64, .14, .035, .24, .38, red, .01, roll=-s * .03)
        box(s * .578, .64, -.21, .035, .24, .27, plain, .01, roll=-s * .03)
        # Fat tyres under flared arches.
        for z in (-.6, .58):
            cyl((s * .43, .285, z), (s * .72, .285, z), .285, rubber, n=16, bevel=.045)
            cyl((s * .7, .285, z), (s * .735, .285, z), .15, plain, .11, n=10)
            for k in range(12):
                a = k * TAU / 12
                box(s * .575, .285 + .282 * math.cos(a), z + .282 * math.sin(a), .26, .03, .05, rubber, pitch=a)
            arch = [(.62 if abs(t) < 2 else .5, z + t * .185) for t in (-2, -1, 1, 2)]
            for (h0, z0), (h1, z1) in zip(arch, arch[1:]):
                panel([(s * .44, h0, z0), (s * .74, h0 - .02, z0), (s * .74, h1 - .02, z1), (s * .44, h1, z1)], plain, .03)
        cyl((s * .34, .59, .92), (s * .34, .59, .965), .068, dark, n=12)
        cyl((s * .34, .59, .96), (s * .34, .59, .972), .052, lamp, n=12)
        box(s * .4, .58, -.955, .1, .07, .02, red)
        box(s * .4, .74, -.66, .15, .2, .42, plain if s > 0 else canvas, .02)
        wire([(s * .56, .84, .4), (s * .68, .9, .43)], .012, dark, 4)
        box(s * .7, .93, .43, .06, .1, .025, dark)
    # Bull bar, grille, winch, roof lights, spare wheel and jerrycans.
    for i in range(5):
        box(-.16 + i * .08, .58, .938, .035, .15, .02, dark)
    for y in (.43, .56, .68):
        cyl((-.36, y, 1.0), (.36, y, 1.0), .02, steel, n=6)
    for s in both:
        wire([(s * .3, .4, .93), (s * .3, .42, 1.0), (s * .3, .72, 1.0), (s * .3, .74, .9)], .022, steel, 6)
    for i in range(4):
        cyl((-.27 + i * .18, 1.14, .1), (-.27 + i * .18, 1.14, .16), .045, dark, n=8)
        cyl((-.27 + i * .18, 1.14, .155), (-.27 + i * .18, 1.14, .168), .034, lamp, n=8)
    with placed(0, .62, -.985, pitch=0):
        cyl((0, 0, .06), (0, 0, -.1), .25, rubber, n=16, bevel=.04)
        cyl((0, 0, -.09), (0, 0, -.12), .13, plain, .09, n=10)
    for i in range(2):
        box(-.09 + i * .18, .8, -.62, .14, .27, .2, red if i else plain, .02)
    cyl((-.42, .85, -.86), (-.45, 1.85, -.98), .009, dark, .004, n=4)

    group('part')
    cyl((0, 1.09, -.08), (0, 1.15, -.08), .3, dark, n=18)
    cyl((0, 1.15, -.08), (0, 1.17, -.08), .27, steel, n=18)
    with placed(0, .33, -.2, scale=.94):
        kc_lynx.organic([((0, .86, .02), (0, .94, .03), .12, .15), ((-.12, .955, .03), (.12, .955, .03), .085, .085)], kc_lynx.cloth, .024, 200)
        for s in both:
            kc_lynx.organic([((s * .21, .95, .03), (s * .2, .87, .2), .06, .05), ((s * .2, .87, .2), (s * .07, .92, .37), .05, .04)], kc_lynx.cloth, .02, 130)
        ball(0, 1.16, .04, .09, .11, .1, kc_lynx.skin, 10, 6)
        ball(0, 1.085, .07, .1, .07, .09, kc_lynx.scarf, 10, 5)
        ball(0, 1.185, .025, .128, .13, .145, kc_lynx.helmet, 12, 6, -.12)
        box(0, 1.22, .15, .13, .05, .04, kc_lynx.glass, .012, pitch=-.4)
    # Heavy machine gun behind an angled two-piece shield.
    for s in both:
        panel([(s * .055, 1.17, .28), (s * .3, 1.17, .2), (s * .27, 1.42, .16), (s * .055, 1.45, .23)], red if s < 0 else plain, .025)
    box(0, 1.22, .12, .06, .14, .09, dark, .01)
    box(0, 1.3, .16, .075, .095, .34, dark, .012)
    cyl((0, 1.305, .32), (0, 1.31, .62), .032, steel, n=9)
    cyl((0, 1.31, .6), (0, 1.315, .84), .016, dark, n=7)
    cyl((0, 1.315, .82), (0, 1.315, .9), .028, dark, n=8)
    box(.095, 1.27, .16, .1, .12, .16, canvas, .012)
    models = bake('kc-coyote', 1024)
    portrait('kc-coyote', models, yaw=.62, pitch=.38)
