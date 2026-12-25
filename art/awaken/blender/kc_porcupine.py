"""Porcupine, the anti-aircraft carrier: a back full of guided quills."""
from convoy import *

if __name__ == '__main__':
    group('body')
    with placed(scale=1.04):
        tracks(.68, 1.12, .28, 5, 40)
    solid([(s * .54, .24, z) for s in both for z in (-1.02, .9)] + [(s * .54, .5, 1.14) for s in both] +
          [(s * .56, .84, .8) for s in both] + [(s * .56, .92, .3) for s in both] + [(s * .56, .78, -1.08) for s in both] + [(s * .54, .5, -1.14) for s in both], paint, .03)
    for s in both:
        solid([(s * a, y, z) for a in (.54, .87) for y, z in ((.55, -1.16), (.64, -1.16), (.55, .94), (.64, .86), (.42, 1.17), (.47, 1.17))], paint, .012)
        headlight(s * .42, .66, 1.02)
        panel([(s * .08, .72, 1.0), (s * .44, .72, 1.0), (s * .4, .86, .82), (s * .08, .86, .82)], glass, .03)
        box(s * .7, .7, -.1, .28, .16, .5, plain, .018)
        box(s * .7, .7, -.72, .28, .16, .56, canvas if s > 0 else plain, .03)
    skirts(.875, -1.05, 1.04, 5, .45, .28, marked=(1,))
    grille(0, .8, -.86, .7, .34, 5)
    drum(-.42, .92, -1.1, .84, .1)
    for i in range(4):
        box(-.33 + i * .22, .54, 1.12, .19, .13, .06, plain if i % 2 else dark, .01, pitch=.25)

    group('part')
    cyl((0, .84, -.05), (0, .98, -.05), .56, dark, n=22)
    solid([(s * x, y, z) for s in both for x, y, z in ((.32, .96, .5), (.5, .96, .24), (.5, .96, -.52), (.36, .96, -.66), (.26, 1.36, .28), (.36, 1.42, .08), (.36, 1.42, -.42), (.3, 1.38, -.54))], paint, .03)
    box(0, 1.2, .43, .3, .16, .06, glass, .01, pitch=-.45)
    # Two rotary racks of six rounds, canted up like raised quills.
    for s in both:
        cyl((s * .34, 1.3, -.1), (s * .56, 1.3, -.1), .15, dark, n=12)
        with placed(s * .78, 1.34, -.12, pitch=-.56):
            box(0, 0, -.06, .5, .4, 1.06, plain, .03)
            box(s * .262, 0, -.06, .03, .3, .72, red, .008)
            box(0, 0, .47, .56, .46, .1, dark, .02)
            box(0, 0, -.58, .56, .46, .1, dark, .02)
            for i in (-1, 0, 1):
                for j in both:
                    x, y = i * .155, j * .1
                    cyl((x, y, .5), (x, y, .56), .072, steel, n=10)
                    cyl((x, y, .55), (x, y, .74), .055, canvas, n=9)
                    cyl((x, y, .74), (x, y, .92), .055, red, .008, n=9)
                    cyl((x, y, -.63), (x, y, -.68), .06, hole, n=8)
    # Fixed quills down the spine double as a chaff rack.
    for k in range(3):
        for i in range(5):
            cyl((-.2 + i * .1, 1.4, -.1 - k * .16), (-.28 + i * .14, 1.66 + (.06 if k == 1 else 0), -.24 - k * .2), .02, steel, .005, n=6)
    # Search radar on a rear mast.
    cyl((0, 1.38, -.56), (0, 1.86, -.6), .05, dark, n=8)
    with placed(0, 2.0, -.58, pitch=-.16):
        cloth_sheet([[(.52 * t, v * .17, -.12 + .12 * t * t) for t in np.linspace(-1, 1, 7)] for v in (-1, 0, 1)], plain, (0, 0, -.035))
        for t in np.linspace(-1, 1, 5):
            box(.5 * t, 0, -.1 + .12 * t * t, .022, .36, .025, dark)
        wire([(0, -.15, -.12), (0, -.05, .22)], .018, steel, 5)
        box(0, -.04, .24, .1, .07, .06, red, .01)
    hatch(-.02, 1.4, .12, .12)
    aerial(.3, 1.4, -.5, .7)
    models = bake('kc-porcupine', 1024)
    portrait('kc-porcupine', models, yaw=.62, pitch=.42)
