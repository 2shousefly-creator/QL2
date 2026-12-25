"""Zeus, the rail tank: a split-rail lightning gun over four track pods."""
from federation import *
from ld_mars import pod

if __name__ == '__main__':
    group('body')
    for s in both:
        for z in (-.68, .68):
            pod(s * .9, z, .6, .4, face=s)
        solid([(s * a, y, z) for a in (.66, .96) for y, z in ((.3, -.16), (.3, .16), (.56, -.16), (.56, .16))], graphite, .02)
        box(s * .975, .43, 0, .02, .12, .14, cyan)
        headlamp = s * .36
        cyl((headlamp, .6, 1.2), (headlamp, .595, 1.28), .062, dark, n=10)
        cyl((headlamp, .596, 1.27), (headlamp, .595, 1.285), .048, lamp, n=10)
        solid([(s * x, y, z) for x, y, z in ((.12, .66, 1.1), (.52, .66, 1.1), (.12, .84, .66), (.52, .84, .66), (.12, .7, 1.12), (.52, .7, 1.12), (.12, .88, .68), (.52, .88, .68))], blue, .01)
        for i in range(2):
            cyl((s * (.3 + i * .2), .6, -1.2), (s * (.3 + i * .2), .6, -1.32), .08, dark, n=12)
            cyl((s * (.3 + i * .2), .6, -1.31), (s * (.3 + i * .2), .6, -1.325), .058, cyan, n=12)
        solid([(s * a, y, z) for a, y, z in ((.62, .76, .5), (.74, .7, .5), (.62, .9, .3), (.72, .86, .3), (.62, .9, -.9), (.72, .86, -.9), (.62, .7, -1.12), (.74, .66, -1.12))], white, .015)
    solid([(s * x, y, z) for s in both for x, y, z in ((.62, .24, 1.0), (.64, .24, -1.08), (.7, .56, 1.28), (.72, .56, -1.24), (.62, .82, .6), (.62, .86, -1.1), (.52, .84, .5))], white, .03)
    box(0, .78, .84, .24, .05, .42, graphite, .01, pitch=.38)
    box(0, .87, -.9, .9, .04, .42, dark, .01)
    for i in range(7):
        box(0, .895, -1.07 + i * .057, .8, .024, .028, steel, pitch=.5)
    cyl((0, .8, -.06), (0, .9, -.06), .6, dark, n=22)

    group('part')
    octa(0, -.1, .62, .62, .22, .88, .98, graphite, 1.0, .01)
    # Long wedge turret with split cheeks and a reactor bustle.
    solid([(s * x, y, z) for s in both for x, y, z in ((.3, .94, .66), (.7, .94, .26), (.74, .96, -.56), (.48, .96, -.92), (.24, 1.24, .44), (.46, 1.36, .04), (.5, 1.4, -.5), (.36, 1.36, -.8))], white, .03)
    for s in both:
        solid([(s * x, y, z) for x, y, z in ((.24, .98, .74), (.56, .98, .44), (.18, 1.22, .52), (.42, 1.28, .28), (.24, 1.0, .8), (.6, 1.0, .48), (.18, 1.26, .56), (.44, 1.32, .3))], white, .014)
        solid([(s * x, y, z) for x, y, z in ((.66, 1.0, .22), (.76, 1.02, .14), (.79, 1.02, -.5), (.7, 1.02, -.6), (.5, 1.32, .02), (.57, 1.31, -.02), (.6, 1.33, -.44), (.52, 1.36, -.5))], blue, .014)
        for i in range(3):
            cyl((s * .62, 1.16, -.6 - i * .1), (s * .73, 1.26, -.55 - i * .1), .042, dark, n=8)
        # Coil towers either side of the breech.
        cyl((s * .33, 1.34, -.42), (s * .33, 1.6, -.42), .1, graphite, .085, n=12)
        for i in range(3):
            cyl((s * .33, 1.42 + i * .06, -.42), (s * .33, 1.45 + i * .06, -.42), .125, blue, n=12)
        ball(s * .33, 1.64, -.42, .085, .08, .085, cyan, 12, 6)
    # Split rails: two ceramic beams around a line of light.
    y = 1.33
    box(0, y - .02, .52, .5, .36, .5, graphite, .04)
    box(0, y + .17, .5, .3, .05, .36, blue, .012)
    for s in both:
        solid([(s * x, y + h, z) for x in (.06, .17) for h, z in ((-.12, .7), (.12, .7), (-.1, 1.7), (.1, 1.7), (-.065, 2.44), (.08, 2.44))], white, .014)
        solid([(s * x, y + h, z) for x in (.165, .185) for h, z in ((-.03, .9), (.05, .9), (-.02, 2.2), (.045, 2.2))], blue)
        for z in (1.05, 1.45, 1.85):
            box(s * .115, y, z, .17, .29 - (z - 1) * .05, .09, graphite, .012)
    for i in range(9):
        box(0, y, .86 + i * .175, .1, .08, .1, cyan, .01)
    for z in (1.05, 1.45, 1.85, 2.3):
        box(0, y - .1, z, .2, .05, .07, graphite)
    box(0, 1.16, -.98, .84, .28, .2, graphite, .03)
    for i in range(4):
        box(-.3 + i * .2, 1.18, -1.09, .13, .14, .02, cyan)
    # Commander's cupola, sight and mast.
    cyl((0, 1.38, -.12), (0, 1.46, -.12), .17, white, n=16, bevel=.015)
    cyl((0, 1.46, -.12), (0, 1.48, -.12), .11, blue, n=14)
    box(.02, 1.5, .1, .18, .13, .16, graphite, .02)
    box(.02, 1.51, .185, .12, .06, .015, cyan)
    cyl((-.42, 1.36, -.76), (-.45, 2.2, -.86), .011, dark, .005, n=4)
    models = bake('ld-zeus', 1024)
    portrait('ld-zeus', models, yaw=.62, pitch=.42)
