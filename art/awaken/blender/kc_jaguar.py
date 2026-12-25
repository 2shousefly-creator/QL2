"""Jaguar, the siege tank: twin long guns, brick armour and a toothed blade."""
from convoy import *

if __name__ == '__main__':
    group('body')
    with placed(scale=1.1):
        tracks(.7, 1.17, .32, 6, 44)
    solid([(s * .56, .24, z) for s in both for z in (-1.1, .96)] + [(s * .56, .52, 1.26) for s in both] +
          [(s * .58, .8, .62) for s in both] + [(s * .58, .84, -1.12) for s in both] + [(s * .56, .56, -1.26) for s in both], paint, .03)
    for s in both:
        solid([(s * a, y, z) for a in (.56, .97) for y, z in ((.58, -1.3), (.7, -1.28), (.58, 1.0), (.7, .92), (.46, 1.3), (.52, 1.3))], paint, .015)
        headlight(s * .4, .73, 1.0, .062)
        wire([(s * .3, .66, 1.12), (s * .32, .84, 1.1), (s * .48, .84, 1.1), (s * .5, .65, 1.12)], .014, steel, 4)
        for i in range(3):
            box(s * .8, .76, -.86 + i * .44, .3, .14, .4, (plain, canvas, plain)[i], .02)
        cyl((s * .38, .62, -1.22), (s * .38, .64, -1.4), .075, dark, n=10)
        box(s * .78, .4, -1.33, .32, .24, .02, rubber)
    skirts(.985, -1.2, 1.18, 6, .5, .34, marked=(1, 4))
    bricks(-.54, .54, .775, .74, 5, 3, .098, .19, .46)
    grille(-.26, .85, -.82, .46, .5)
    grille(.26, .85, -.82, .46, .5)
    # Siege blade with a row of teeth.
    solid([(s * .98, y, z) for s in both for y, z in ((.1, 1.5), (.13, 1.57), (.5, 1.42), (.5, 1.5), (.3, 1.47), (.3, 1.6))], red, .015)
    for i in range(9):
        x = -.88 + i * .22
        solid([(x + s * .05, y, z) for s in both for y, z in ((.18, 1.5), (.18, 1.6), (.3, 1.6))] + [(x, .03, 1.74)], steel)
    for s in both:
        solid([(s * a, y, z) for a in (.5, .6) for y, z in ((.3, 1.1), (.42, 1.1), (.26, 1.5), (.4, 1.5))], dark, .01)
        box(s * .7, .52, 1.46, .3, .05, .1, yellow, .01)
    for r, x in ((.07, -.2), (.07, .2)):
        cyl((x - .3, .93, -1.24), (x + .3, .93, -1.24), .115, plain, n=12)
        for d in (-.18, .18):
            cyl((x + d - .015, .93, -1.24), (x + d + .015, .93, -1.24), .121, dark, n=12)

    group('part')
    cyl((0, .8, -.05), (0, .92, -.05), .56, dark, n=22)
    # Low wedge turret, brick cheeks and rounded red ears.
    solid([(s * x, y, z) for s in both for x, y, z in ((.36, .9, .72), (.68, .9, .3), (.7, .9, -.62), (.5, .9, -.86), (.28, 1.24, .46), (.52, 1.3, .1), (.52, 1.32, -.6), (.4, 1.28, -.8))], paint, .03)
    for s in both:
        solid([(s * x, y, z) for x, y, z in ((.4, .96, .7), (.7, .96, .3), (.36, 1.16, .56), (.58, 1.18, .24), (.44, .96, .8), (.78, .96, .34), (.4, 1.18, .62), (.64, 1.2, .28))], plain, .015)
        solid([(s * x, y, z) for x, y, z in ((.7, 1.0, .1), (.78, 1.0, .06), (.78, 1.0, -.56), (.7, 1.0, -.6), (.54, 1.26, .02), (.6, 1.26, -.02), (.6, 1.27, -.5), (.54, 1.28, -.54))], red, .02)
        smoke(s * .66, 1.12, -.6, s, 4)
        # Twin guns: sleeve, evacuator and slotted brake.
        x = s * .26
        cyl((x, 1.14, .5), (x, 1.17, 1.22), .082, plain, .072, n=14)
        cyl((x, 1.165, 1.08), (x, 1.18, 1.42), .108, paint, n=14)
        cyl((x, 1.18, 1.4), (x, 1.2, 2.16), .06, steel, .055, n=12)
        cyl((x, 1.2, 2.1), (x, 1.206, 2.46), .092, dark, n=12)
        for q in (2.18, 2.3):
            box(x, 1.203, q, .2, .06, .06, hole)
        for z in (.7, .9):
            cyl((x, 1.147 + (z - .7) * .04, z), (x, 1.148 + (z - .7) * .04, z + .03), .09, red if z < .8 else dark, n=14)
    box(0, 1.13, .64, .78, .26, .24, dark, .04)
    box(0, 1.29, .5, .2, .12, .22, paint, .02)
    box(0, 1.3, .615, .13, .07, .012, glass)
    # Bustle rack with canvas, crates and a spare wheel.
    box(0, 1.06, -.98, .92, .26, .24, dark, .02)
    box(-.2, 1.2, -.98, .42, .16, .24, canvas, .05)
    box(.24, 1.19, -.98, .3, .14, .22, wood, .01)
    for s in both:
        wire([(s * .5, 1.18, -.8), (s * .5, 1.18, -1.12), (0, 1.18, -1.13)], .013, steel, 4)
    hatch(.24, 1.31, -.2, .16)
    machinegun(.24, 1.5, -.06, .46)
    hatch(-.24, 1.31, -.3, .13, plain)
    aerial(-.46, 1.28, -.68, .85)
    aerial(.46, 1.28, -.68, .7)
    models = bake('kc-jaguar', 1024)
    portrait('kc-jaguar', models, yaw=.62, pitch=.42)
