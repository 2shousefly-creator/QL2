"""Armadillo, the light tank. Layered shell plates give the turret its name."""
from kit import *

paint, plain, red, steel, dark = KC.paint(), KC.plain(), KC.red(), KC.steel(), KC.dark()
rubber, canvas, glass, lamp, wood = KC.rubber(), KC.canvas(), KC.glass(), KC.lamp(), KC.wood()
both = (-1, 1)


def tracks(half, length, width, wheels, links, y=.0):
    """Running gear for one tracked chassis. Returns nothing, adds to body."""
    top, r = .47, .125
    loop = [(.035, -length * .7), (.035, length * .7), (.16, length * .93), (.31, length), (.44, length * .93),
            (.47, length * .78), (.47, -length * .78), (.44, -length * .94), (.31, -length), (.16, -length * .93)]
    pts = [Vector((b, a, 0)) for a, b in loop]
    lens = [(pts[(i + 1) % len(pts)] - pts[i]).length for i in range(len(pts))]
    total = sum(lens)
    for s in both:
        x = s * half
        for i in range(wheels):
            z = -length * .66 + i * length * 1.32 / (wheels - 1)
            cyl((x - s * width * .4, .175, z), (x + s * width * .42, .175, z), r, rubber, n=12)
            cyl((x + s * width * .4, .175, z), (x + s * width * .52, .175, z), r * .62, plain, r * .42, n=10)
        for z in (-length * .9, length * .9):
            cyl((x - s * width * .4, .31, z), (x + s * width * .5, .31, z), .13, dark, n=9)
            cyl((x + s * width * .48, .31, z), (x + s * width * .56, .31, z), .07, plain, n=8)
        for k in range(links):
            d, i = total * k / links, 0
            while d > lens[i]:
                d -= lens[i]
                i += 1
            t = (pts[(i + 1) % len(pts)] - pts[i]).normalized()
            c = pts[i] + t * d
            box(x, c.y, c.x, width, .045, total / links * .74, rubber if k % 2 else dark, pitch=-math.atan2(t.y, t.x))


if __name__ == '__main__':
    group('body')
    tracks(.66, 1.06, .27, 5, 38)
    # Hull tub, sloped nose and raised engine deck.
    solid([(s * .5, .22, z) for s in both for z in (-.95, .82)] + [(s * .5, .46, 1.07) for s in both] +
          [(s * .52, .66, .5) for s in both] + [(s * .52, .7, -.98) for s in both] + [(s * .5, .5, -1.08) for s in both], paint, .025)
    for s in both:
        solid([(s * a, y, z) for a in (.5, .83) for y, z in ((.52, -1.1), (.6, -1.1), (.52, .84), (.6, .78), (.42, 1.1), (.46, 1.11))], paint, .012)
        for i in range(4):
            box(s * .835, .43, -.78 + i * .46, .035, .27, .43, red if i == 1 else plain, .008, roll=s * .06)
        cyl((s * .36, .62, .87), (s * .36, .61, .95), .055, dark, n=10)
        cyl((s * .36, .61, .945), (s * .36, .609, .965), .042, lamp, n=10)
        wire([(s * .27, .56, .96), (s * .29, .7, .95), (s * .43, .7, .95), (s * .45, .55, .96)], .012, steel, 4)
        box(s * .67, .36, -1.115, .27, .2, .02, rubber)
        box(s * .67, .68, -.46, .24, .16, .5, plain, .018)
        for z in (-.6, -.32):
            box(s * .67, .685, z, .25, .17, .03, dark)
        cyl((s * .3, .5, -1.05), (s * .3, .5, -1.16), .06, dark, n=10)
    box(.67, .655, .16, .2, .11, .42, canvas, .035)
    # A log and a tow cable, carried by every crew that expects soft sand.
    cyl((-.67, .67, .56), (-.67, .67, -.1), .06, wood, n=8)
    for z in (.4, .05):
        box(-.67, .67, z, .14, .14, .03, dark)
    for r in range(2):
        for i in range(4):
            box(-.345 + i * .23, .625 - .085 * r, .64 + .2 * r, .205, .05, .17, plain if (i + r) % 2 else paint, .01, pitch=.4)
    box(0, .695, -.72, .84, .035, .5, dark, .008)
    for i in range(6):
        box(0, .718, -.92 + i * .08, .74, .022, .035, paint, pitch=.5)
    for s in both:
        cyl((s * .22, .79, -1.06), (s * .22 + s * .34, .79, -1.06), .105, plain, n=12)
        for d in (.08, .26):
            cyl((s * (.22 + d), .79, -1.06), (s * (.24 + d), .79, -1.06), .11, dark, n=12)

    group('part')
    cyl((0, .66, -.02), (0, .76, -.02), .43, dark, n=20)
    # Four overlapping shells, each a little smaller and further back.
    shells = [((.53, .30), .30, .16, paint), ((.51, .33), .02, .2, red), ((.47, .33), -.17, .22, paint), ((.4, .29), -.38, .2, plain)]
    for (w, h), z, d, m in shells:
        rows = []
        for k, q in ((0, .9), (.25, 1), (1, .93)):
            rows.append([(w * q * math.cos(math.pi * i / 10) * (1.06 if i in (0, 10) else 1), .74 + h * q * math.sin(math.pi * i / 10) ** .72, z + d - k * (d + .2)) for i in range(11)])
        surface([[*row, (-w * .8, .72, row[0][2]), (w * .8, .72, row[0][2])] for row in rows], m)
    solid([(s * .3, .75, .5) for s in both] + [(s * .5, .75, .3) for s in both] + [(s * .24, .97, .46) for s in both] + [(s * .4, 1.0, .26) for s in both], paint, .02)
    box(0, .885, .52, .26, .2, .16, dark, .03)
    # Gun: thermal sleeve, bore evacuator and a chunky muzzle brake.
    cyl((0, .9, .56), (0, .925, 1.02), .056, plain, .05, n=12)
    cyl((0, .915, .94), (0, .925, 1.12), .076, paint, n=12)
    cyl((0, .925, 1.1), (0, .94, 1.5), .043, steel, n=10)
    cyl((0, .938, 1.46), (0, .946, 1.66), .07, dark, n=10)
    for s in both:
        for i in range(3):
            a = .55 + i * .28
            cyl((s * .47, .92, .1 - i * .05), (s * (.47 + .15 * math.sin(a)), 1.02, .1 - i * .05 + .15 * math.cos(a)), .034, dark, n=8)
        wire([(s * .38, .82, -.5), (s * .36, .82, -.76), (0, .82, -.78)], .012, steel, 4)
        wire([(s * .38, .98, -.5), (s * .36, .98, -.76), (0, .98, -.78)], .012, steel, 4)
    box(0, .88, -.66, .62, .17, .2, canvas, .05)
    # Commander's cupola with a pintle gun, loader's hatch and sight.
    cyl((.17, 1.03, -.05), (.17, 1.11, -.05), .15, paint, .135, n=14)
    cyl((.17, 1.11, -.05), (.17, 1.13, -.05), .1, steel, .085, n=12)
    for i in range(6):
        a = i * TAU / 6 + .3
        box(.17 + .137 * math.sin(a), 1.08, -.05 + .137 * math.cos(a), .06, .035, .02, glass, yaw=a)
    box(.17, 1.2, .08, .05, .06, .22, dark, .008)
    cyl((.17, 1.205, .18), (.17, 1.215, .46), .014, steel, n=6)
    box(.235, 1.19, .06, .06, .07, .09, canvas)
    cyl((-.18, 1.03, -.16), (-.18, 1.065, -.16), .115, plain, n=12)
    box(-.18, 1.03, .24, .14, .12, .15, paint, .012)
    box(-.18, 1.04, .32, .1, .065, .012, glass)
    for x, h in ((-.33, 1.72), (.35, 1.55)):
        cyl((x, .98, -.42), (x * 1.04, h, -.5), .009, dark, .004, n=4)
    models = bake('kc-armadillo', 1024)
    portrait('kc-armadillo', models, yaw=.62, pitch=.42)
