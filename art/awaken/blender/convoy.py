"""Fittings shared by the Kháng Chiến vehicles and aircraft."""
from kit import *
from kc_armadillo import tracks

both = (-1, 1)
paint, plain, red, steel, dark = KC.paint(), KC.plain(), KC.red(), KC.steel(), KC.dark()
rubber, canvas, glass, lamp, amber = KC.rubber(), KC.canvas(), KC.glass(), KC.lamp(), KC.amber()
yellow, wood = KC.yellow(), KC.wood()
hole = material('hole', 0x16181a, .9, dust=.12)
brass = material('brass', 0xb98a3c, .4, wear=.5, bare=0xe0bd74, dust=.2)
rust = material('rust', 0x8a5a3c, .8, grime=.6, dust=.3)


def headlight(x, y, z, r=.055):
    cyl((x, y, z), (x, y - .01, z + .08), r, dark, n=10)
    cyl((x, y - .01, z + .075), (x, y - .011, z + .095), r * .76, lamp, n=10)


def smoke(x, y, z, side, n=3, r=.034):
    """Fan of smoke dischargers on a turret cheek."""
    for i in range(n):
        a = .55 + i * .28
        cyl((x, y, z - i * .05), (x + side * .15 * math.sin(a), y + .1, z - i * .05 + .15 * math.cos(a)), r, dark, n=8)


def hatch(x, y, z, r=.13, mat=None):
    cyl((x, y, z), (x, y + .07, z), r, mat or paint, r * .92, n=14)
    cyl((x, y + .07, z), (x, y + .09, z), r * .7, steel, r * .58, n=12)
    for i in range(5):
        a = i * TAU / 5 + .3
        box(x + r * .93 * math.sin(a), y + .045, z + r * .93 * math.cos(a), .055, .032, .02, glass, yaw=a)


def machinegun(x, y, z, length=.42, yaw=0):
    with placed(x, y, z, yaw):
        box(0, 0, 0, .05, .07, .24, dark, .008)
        cyl((0, .005, .1), (0, .01, .1 + length * .55), .024, steel, n=8)
        cyl((0, .01, .1 + length * .5), (0, .012, .1 + length), .012, dark, n=6)
        cyl((0, .012, .08 + length), (0, .012, .14 + length), .022, dark, n=6)
        box(.07, -.01, -.02, .07, .08, .1, canvas)
        cyl((0, -.1, 0), (0, -.02, 0), .02, dark, n=6)


def aerial(x, y, z, h, lean=.05):
    cyl((x, y, z), (x, y + .07, z), .022, dark, n=6)
    cyl((x, y, z), (x * 1.03, y + h, z - lean), .009, dark, .004, n=4)


def grille(x, y, z, w, d, n=6):
    box(x, y, z, w, .035, d, dark, .008)
    for i in range(n):
        box(x, y + .024, z - d / 2 + (i + .5) * d / n, w * .9, .022, d / n * .45, paint, pitch=.5)


def bricks(x0, x1, y, z, n, rows, drop, back, pitch=.4, w=None):
    """Reactive armour bricks laid down a sloped plate."""
    w = w or (x1 - x0) / n
    for r in range(rows):
        for i in range(n):
            box(x0 + (i + .5) * (x1 - x0) / n, y - drop * r, z + back * r, w * .9, .055, back * .86 or .16,
                plain if (i + r) % 2 else paint, .01, pitch=pitch)


def skirts(x, z0, z1, n, y=.45, h=.3, marked=(1,)):
    step = (z1 - z0) / n
    for s in both:
        for i in range(n):
            box(s * x, y, z0 + (i + .5) * step, .035, h, step * .94, red if i in marked else plain, .008, roll=s * .06)


def drum(x, y, z, w, r, mat=None):
    cyl((x, y, z), (x + w, y, z), r, mat or plain, n=12)
    for d in (.25, .75):
        cyl((x + w * d - .012, y, z), (x + w * d + .012, y, z), r * 1.06, dark, n=12)


def missile(x, y, z, length, r, body=None, nose=None, pitch=0, yaw=0):
    """Finned round, nose at +length."""
    with placed(x, y, z, yaw=yaw, pitch=pitch):
        cyl((0, 0, 0), (0, 0, length * .78), r, body or canvas, n=9)
        cyl((0, 0, length * .78), (0, 0, length), r, nose or red, r * .12, n=9)
        for k in range(2):
            box(0, 0, length * .1, r * 3.6, .012, length * .18, dark, roll=k * math.pi / 2 + math.pi / 4)
