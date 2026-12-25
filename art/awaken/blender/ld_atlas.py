"""Atlas, the war walker. Parts: hips (body), torso (part), leg and one gun
barrel (tubes), which the game mirrors and recoils."""
from federation import *

if __name__ == '__main__':
    group('body')
    # Pelvis with lit hip sockets.
    solid([(s * x, y, z) for s in both for x, y, z in ((.42, 1.16, .34), (.42, 1.16, -.34), (.56, 1.4, .4), (.56, 1.4, -.44), (.36, 1.62, .3), (.36, 1.62, -.34))], graphite, .03)
    solid([(s * x, y, z) for s in both for x, y, z in ((.16, 1.06, .42), (.24, 1.42, .5), (.14, 1.1, .5), (.2, 1.46, .56))], white, .02)
    solid([(s * x, y, z) for s in both for x, y, z in ((.08, 1.16, .5), (.12, 1.4, .56), (.07, 1.18, .54), (.11, 1.42, .59))], blue)
    for s in both:
        cyl((s * .3, 1.33, 0), (s * .66, 1.33, 0), .2, dark, n=16)
        cyl((s * .52, 1.33, 0), (s * .62, 1.33, 0), .235, blue, n=16, bevel=.02)
    cyl((0, 1.58, 0), (0, 1.76, 0), .4, dark, n=20)
    box(0, 1.34, -.46, .5, .22, .1, graphite, .02)

    group('leg')
    # Pivot at the hip: thigh forward, shin back, broad clawed foot.
    cyl((-.17, 0, 0), (.17, 0, 0), .23, graphite, n=16, bevel=.02)
    solid([(s * x, y, z) for s in both for x, y, z in ((.18, .1, .16), (.18, .1, -.2), (.17, -.5, .34), (.17, -.5, .06), (.2, -.2, .3))], white, .03)
    solid([(s * x, y, z) for s in both for x, y, z in ((.12, .02, .24), (.12, -.38, .37), (.1, 0, .29), (.1, -.36, .41))], blue, .012)
    cyl((-.2, -.52, .16), (.2, -.52, .16), .16, dark, n=14)
    for s in both:
        cyl((s * .2, -.52, .16), (s * .225, -.52, .16), .08, cyan, n=10)
        cyl((s * .13, -.14, -.22), (s * .13, -.86, -.24), .042, steel, n=8)
        cyl((s * .13, -.12, -.22), (s * .13, -.5, -.23), .065, dark, n=8)
    solid([(s * x, y, z) for s in both for x, y, z in ((.16, -.54, .28), (.17, -.54, .0), (.2, -.78, .22), (.2, -.78, -.12), (.14, -1.04, .1), (.14, -1.04, -.14))], white, .03)
    box(0, -.74, .2, .16, .28, .06, graphite, .015, pitch=-.2)
    cyl((-.16, -1.04, -.02), (.16, -1.04, -.02), .12, dark, n=12)
    solid([(s * x, y, z) for s in both for x, y, z in ((.24, -1.24, .34), (.24, -1.24, -.36), (.16, -1.02, .1), (.16, -1.02, -.2), (.22, -1.13, .32))], white, .025)
    for i in (-1, 0, 1):
        solid([(i * .16 + s * .065, y, z) for s in both for y, z in ((-1.25, .28), (-1.1, .3), (-1.25, .56), (-1.18, .5))], graphite, .01)
    for s in both:
        solid([(s * x, y, z) for x in (.05, .17) for y, z in ((-1.25, -.32), (-1.12, -.3), (-1.25, -.54), (-1.2, -.5))], graphite, .01)

    group('part')
    # Barrel chest with a round reactor, raked cockpit and heavy collar.
    solid([(s * x, y, z) for s in both for x, y, z in ((.36, 1.7, .36), (.42, 1.7, -.42), (.6, 2.0, .56), (.62, 2.1, -.6), (.5, 2.5, .44), (.54, 2.54, -.56), (.3, 1.74, .46))], white, .04)
    solid([(s * x, y, z) for s in both for x, y, z in ((.26, 1.78, .5), (.4, 2.0, .6), (.32, 2.24, .6), (.22, 1.8, .56), (.34, 2.0, .66), (.28, 2.22, .65))], graphite, .015)
    cyl((0, 2.02, .6), (0, 2.02, .7), .19, blue, .17, n=18, bevel=.012)
    cyl((0, 2.02, .69), (0, 2.02, .715), .12, cyan, .1, n=16)
    for i in range(3):
        box(0, 1.78 - i * .07, .47 - i * .035, .36 - i * .04, .045, .06, steel, .008)
    solid([(s * x, y, z) for s in both for x, y, z in ((.28, 2.46, .5), (.36, 2.46, -.2), (.2, 2.86, .22), (.24, 2.88, -.14), (.22, 2.6, .52))], white, .03)
    solid([(s * x, y, z) for s in both for x, y, z in ((.22, 2.52, .53), (.17, 2.76, .36), (.23, 2.54, .55), (.17, 2.78, .37))], glass, .01)
    box(0, 2.6, .53, .32, .035, .03, cyan, pitch=-.6)
    box(0, 2.89, .02, .16, .05, .34, blue, .012)
    for s in both:
        solid([(s * x, y, z) for x, y, z in ((.36, 2.52, .42), (.52, 2.5, .2), (.36, 2.7, .3), (.5, 2.66, .12), (.54, 2.5, -.4), (.42, 2.7, -.36))], blue, .02)
        # Shoulder yoke, layered pauldron and gun housing.
        cyl((s * .5, 2.12, -.02), (s * .8, 2.12, -.02), .19, dark, n=14)
        solid([(s * x, y, z) for x, y, z in ((.68, 2.16, .44), (1.2, 2.1, .36), (.7, 2.16, -.5), (1.2, 2.1, -.44), (.74, 2.56, .3), (1.12, 2.5, .22), (.76, 2.58, -.38), (1.12, 2.5, -.32), (1.27, 2.26, -.04))], white, .04)
        solid([(s * x, y, z) for x, y, z in ((.78, 2.575, .24), (1.08, 2.525, .18), (.8, 2.595, -.32), (1.08, 2.525, -.27), (.8, 2.61, .2), (1.06, 2.555, .15), (.82, 2.62, -.29), (1.06, 2.555, -.24))], blue, .01)
        box(s * 1.235, 2.28, -.04, .03, .07, .34, cyan, roll=s * .3)
        solid([(s * .96 + t * x, y, z) for t in both for x, y, z in ((.21, 1.62, .72), (.24, 1.62, -.4), (.25, 1.9, .84), (.27, 2.0, -.52), (.21, 2.12, .66), (.24, 2.2, -.42))], graphite, .025)
        solid([(s * x, y, z) for x, y, z in ((1.2, 1.68, .5), (1.27, 1.7, .4), (1.27, 1.7, -.3), (1.2, 2.04, .5), (1.25, 2.02, .4), (1.27, 2.06, -.3), (1.2, 1.68, -.38))], white, .015)
        box(s * .96, 1.6, .1, .26, .12, .5, steel, .02)
        # Ammo feed, exhausts and the vertical self-defence cells.
        wire([(s * .74, 1.7, -.3), (s * .6, 1.66, -.5), (s * .44, 1.86, -.62)], .07, dark, 8)
        octa(s * .52, -.78, .27, .3, .07, 2.02, 2.8, white, .98, .02)
        box(s * .795, 2.42, -.78, .03, .3, .36, blue, .01)
        octa(s * .52, -.78, .24, .27, .06, 2.78, 2.86, graphite, 1, .01)
        for i in both:
            cyl((s * .52 + i * .105, 2.84, -.68), (s * .52 + i * .105, 2.94, -.68), .07, cyan, .02, n=10)
            cyl((s * .52 + i * .105, 2.84, -.88), (s * .52 + i * .105, 2.94, -.88), .07, cyan, .02, n=10)
        cyl((s * .2, 2.36, -.6), (s * .22, 2.56, -.78), .08, dark, .09, n=10)
        cyl((s * .221, 2.565, -.785), (s * .223, 2.58, -.8), .065, ember, n=10)
    box(0, 2.12, -.62, .5, .5, .16, graphite, .03)
    box(0, 2.16, -.71, .16, .3, .02, cyan)

    group('tubes')
    # One rotary cannon around its own axis.
    y = 1.89
    cyl((0, y, .76), (0, y, .92), .17, steel, n=16)
    for k in range(6):
        a = k * TAU / 6
        cyl((.09 * math.cos(a), y + .09 * math.sin(a), .88), (.09 * math.cos(a), y + .09 * math.sin(a), 1.62), .036, dark, n=8)
    cyl((0, y, .9), (0, y, 1.56), .04, steel, n=8)
    for z in (1.12, 1.5):
        cyl((0, y, z), (0, y, z + .08), .145, blue if z < 1.3 else graphite, n=16)
    models = bake('ld-atlas', 1024)
    portrait('ld-atlas', models, place=[('leg', -.57, 1.33, 0), ('leg', .57, 1.33, 0), ('tubes', -.96, 0, 0), ('tubes', .96, 0, 0)], yaw=.55, pitch=.28)
