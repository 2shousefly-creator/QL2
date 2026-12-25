"""Mars, the assault tank: four track pods under a faceted ceramic turret."""
from federation import *


def pod(x, z, half=.5, width=.3, y=.0, face=1):
    """One independent track unit."""
    loop = [(.03, -half * .72), (.03, half * .72), (.2, half), (.42, half * .7), (.42, -half * .7), (.2, -half)]
    pts = [Vector((b, a, 0)) for a, b in loop]
    lens = [(pts[(i + 1) % 6] - pts[i]).length for i in range(6)]
    total, links = sum(lens), 18
    for q in (-.27, .27):
        cyl((x - width * .4, .2, z + q * half * 1.6), (x + width * .4, .2, z + q * half * 1.6), .15, dark, n=11)
        cyl((x + face * width * .4, .2, z + q * half * 1.6), (x + face * width * .5, .2, z + q * half * 1.6), .09, white, .07, n=9)
    for k in range(links):
        d, i = total * k / links, 0
        while d > lens[i]:
            d -= lens[i]
            i += 1
        t = (pts[(i + 1) % 6] - pts[i]).normalized()
        c = pts[i] + t * d
        box(x, c.y, c.x + z, width, .05, total / links * .76, rubber if k % 2 else dark, pitch=-math.atan2(t.y, t.x))
    # Guard wraps the top run and carries a cobalt recognition stripe.
    solid([(x + s * width * a, b, z + c) for s in both for a, b, c in ((.56, .42, -half * .98), (.56, .42, half * .98), (.42, .6, -half * .74), (.42, .6, half * .74), (.56, .34, -half * 1.02), (.56, .34, half * 1.02))], white, .015)
    box(x, .605, z, width * .46, .02, half * 1.2, blue, .005)


def hull(paint_mat):
    solid([(s * x, y, z) for s in both for x, y, z in ((.5, .24, .84), (.52, .24, -.9), (.56, .5, 1.08), (.6, .5, -1.08), (.5, .72, .5), (.52, .76, -.95), (.44, .74, .4))], paint_mat, .025)


if __name__ == '__main__':
    group('body')
    for s in both:
        for z in (-.57, .57):
            pod(s * .76, z, .5, .32, face=s)
        box(s * .74, .42, 0, .22, .22, .16, graphite, .02)
        box(s * .86, .44, 0, .02, .1, .09, cyan)
        cyl((s * .3, .56, 1.0), (s * .3, .555, 1.07), .055, dark, n=10)
        cyl((s * .3, .556, 1.06), (s * .3, .555, 1.075), .042, lamp, n=10)
        solid([(s * x, y, z) for x, y, z in ((.12, .6, .9), (.44, .6, .9), (.12, .735, .56), (.44, .735, .56), (.12, .64, .92), (.44, .64, .92), (.12, .775, .58), (.44, .775, .58))], blue, .01)
        cyl((s * .34, .52, -1.04), (s * .34, .52, -1.13), .07, dark, n=10)
        cyl((s * .34, .52, -1.12), (s * .34, .52, -1.135), .05, ember, n=10)
    hull(white)
    box(0, .7, .72, .2, .05, .3, graphite, .01, pitch=.36)
    box(0, .77, -.76, .74, .035, .36, dark, .008)
    for i in range(6):
        box(0, .79, -.9 + i * .056, .66, .022, .028, steel, pitch=.5)
    cyl((0, .7, -.08), (0, .78, -.08), .46, dark, n=20)

    group('part')
    # Faceted shell, sloped on every side, over a graphite collar.
    octa(0, -.12, .5, .52, .18, .76, .84, graphite, 1.0, .01)
    solid([(s * x, y, z) for s in both for x, y, z in ((.24, .82, .54), (.54, .82, .22), (.56, .84, -.42), (.36, .84, -.72), (.17, 1.0, .4), (.34, 1.08, .06), (.36, 1.1, -.36), (.26, 1.08, -.58))], white, .025)
    for s in both:
        solid([(s * x, y, z) for x, y, z in ((.5, .86, .2), (.575, .87, .14), (.59, .87, -.38), (.52, .87, -.44), (.38, 1.06, .02), (.43, 1.05, .02), (.44, 1.06, -.32), (.38, 1.08, -.34))], blue, .012)
        solid([(s * x, y, z) for x, y, z in ((.18, .86, .56), (.4, .86, .37), (.12, 1.0, .41), (.28, 1.02, .26), (.18, .88, .6), (.42, .88, .4), (.12, 1.03, .43), (.29, 1.05, .28))], white, .012)
        for i in range(2):
            cyl((s * .47, .98, -.46 - i * .1), (s * .56, 1.06, -.42 - i * .1), .036, dark, n=8)
    solid([(s * x, y, z) for s in both for x, y, z in ((.1, .84, .52), (.1, 1.0, .42), (.085, .85, .72), (.085, .98, .68))], graphite, .015)
    # Squared recoil sleeve and a heavy double-baffle brake.
    box(0, .915, .86, .13, .13, .34, white, .02)
    box(0, .985, .86, .06, .02, .28, blue)
    cyl((0, .918, 1.0), (0, .93, 1.44), .05, steel, .046, n=12)
    box(0, .933, 1.5, .17, .13, .17, graphite, .022)
    for q in (-.035, .035):
        box(0, .933, 1.5 + q, .18, .075, .03, hole)
    cyl((0, .933, 1.57), (0, .934, 1.63), .056, graphite, n=10)
    box(0, .95, -.74, .56, .16, .14, graphite, .025)
    box(0, .95, -.815, .34, .06, .02, cyan)
    # Commander's sight, hatch and a remote gun.
    cyl((.17, 1.07, -.2), (.17, 1.13, -.2), .13, white, n=14, bevel=.012)
    cyl((.17, 1.13, -.2), (.17, 1.145, -.2), .085, blue, n=12)
    box(-.17, 1.13, -.06, .14, .13, .16, graphite, .018)
    box(-.17, 1.145, .025, .1, .06, .015, cyan)
    box(-.17, 1.2, -.36, .08, .09, .2, dark, .012)
    cyl((-.17, 1.215, -.27), (-.17, 1.22, .06), .016, steel, n=6)
    cyl((-.17, 1.08, -.36), (-.17, 1.17, -.36), .07, white, .05, n=10)
    cyl((.32, 1.05, -.56), (.34, 1.7, -.64), .009, dark, .004, n=4)
    models = bake('ld-mars', 1024)
    portrait('ld-mars', models, yaw=.62, pitch=.42)
