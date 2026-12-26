"""Liên Đoàn palette and props: ceramic white shells, cobalt trim, cyan light."""
from kit import *

both = (-1, 1)
white = material('white', 0x9fadb9, .42, wear=.55, bare=0x737a82, dust=.3, dust_top=.75, grime=.22, noise_scale=4, flank=0xb4cbe6)
blue = material('blue', 0x1a5cc4, .38, wear=.5, bare=0xa9b4bd, dust=.18, grime=.2)
navy = material('navy', 0x1f3a60, .5, wear=.5, bare=0x9aa6b0, dust=.3, grime=.3)
graphite = material('graphite', 0x333d48, .5, wear=.5, bare=0x9aa1a8, dust=.3, grime=.3)
steel = material('alloy', 0x76828d, .36, wear=.5, bare=0xc4c9cc, dust=.25)
dark = material('black', 0x20262d, .55, wear=.35, dust=.3)
rubber = material('tyre', 0x303236, .92, dust=.7, dust_top=.7)
glass = material('visor', 0x174a66, .1, dust=.05, grime=.45, noise_scale=1.4)
cyan = material('cyan', 0x86f0ff, .3, glow=True)
lamp = material('headlamp', 0xeefbff, .3, glow=True)
ember = material('ember', 0xff8a3c, .4, glow=True)
yellow = material('crane', 0xe0a62f, .55, wear=.6, dust=.25)
# Buildings carry panel seams at the scale of the construction grid.
shell = material('shell', 0x98a6b3, .5, blocks=.74, wear=.5, bare=0x7b828a, streaks=.28, dust=.3, grime=.25, noise_scale=2, edge=.03, reach=.7, occlusion=1.15, flank=0xb4cbe6)
trim = material('trim', 0x1c5fc6, .42, blocks=.98, wear=.5, bare=0xa9b4bd, streaks=.25, dust=.2, grime=.25, noise_scale=2, edge=.03, reach=.7)
frame = material('frame', 0x3b4856, .55, blocks=.74, wear=.5, bare=0x9aa1a8, streaks=.3, dust=.35, grime=.3, noise_scale=2, edge=.03, reach=.7)
deck = material('deck', 0x68737d, .9, blocks=1.47, dust=.6, grime=.35, noise_scale=1.6, reach=.7, occlusion=1.0)
pane = material('pane', 0x1d5677, .1, blocks=.37, dust=.08, grime=.45, noise_scale=1.1, reach=.35)
hazard = material('chevron', 0xe0a72e, .7, stripes=(0x2b2c2d, .34), dust=.35, wear=.4)
hole = material('void', 0x14191e, .9, dust=.08, reach=.9)
raw = material('raw', 0x828d97, .4, wear=.3, grime=.5, dust=.15)


def octa(x, z, w, d, cut, y0, y1, mat, top=1.0, bevel=0):
    """Chamfered block of half extents w and d, tapered towards the top."""
    points = []
    for y, k in ((y0, 1), (y1, top)):
        for s in both:
            for t in both:
                points += [(x + s * w * k, y, z + t * (d * k - cut)), (x + s * (w * k - cut), y, z + t * d * k)]
    return solid(points, mat, bevel)


def fan(x, y, z, r, blades=6):
    cyl((x, y, z), (x, y + r * .34, z), r * 1.14, frame, r * 1.06, n=18, bevel=.03)
    cyl((x, y + r * .3, z), (x, y + r * .36, z), r * .94, hole, n=18)
    for k in range(blades):
        with placed(x, y + r * .4, z, yaw=k * TAU / blades):
            box(r * .5, 0, 0, r * .82, .02, r * .3, steel, pitch=.35)
    cyl((x, y + r * .34, z), (x, y + r * .52, z), r * .2, trim, r * .12, n=10)
    for a in range(3):
        box(x, y + r * .5, z, r * 1.98, .03, .05, graphite, yaw=a * math.pi / 3)


def pylon(x, z, h, size=1.0):
    """Shield emitter that stands at every corner of a Liên Đoàn base."""
    octa(x, z, .3 * size, .3 * size, .09, .08, h * .42, shell, .82, .02)
    octa(x, z, .25 * size, .25 * size, .08, h * .42, h * .82, frame, .86, .015)
    octa(x, z, .29 * size, .29 * size, .09, h * .82, h * .94, trim, .8, .015)
    cyl((x, h * .94, z), (x, h * 1.02, z), .1 * size, cyan, .06 * size, n=8)
    for s in both:
        box(x + s * .21 * size, h * .62, z, .03, h * .26, .07, cyan)
        box(x, h * .62, z + s * .21 * size, .07, h * .26, .03, cyan)


def canister(x, y, z, r, h, mat=None):
    cyl((x, y, z), (x, y + h, z), r, mat or shell, n=14, bevel=r * .16)
    for t in (.24, .72):
        cyl((x, y + h * t, z), (x, y + h * t + .05, z), r * 1.05, trim, n=14)
    cyl((x, y + h, z), (x, y + h + .06, z), r * .42, graphite, n=8)


def cargo(x, y, z, w, h, d, yaw=0, mat=None):
    with placed(x, y, z, yaw):
        box(0, h / 2, 0, w, h, d, mat or frame, .025)
        for s in both:
            box(s * w * .3, h / 2, 0, w * .09, h * 1.05, d * 1.04, steel, .008)
        box(0, h * .62, d / 2 + .008, w * .28, h * .16, .02, cyan)


def flag(x, y, z, w, h):
    """Hanging banner with a plain white chevron."""
    cloth_sheet([[(x + w * (s - .5), y - h * t, z + .03 * math.sin(s * 7 + t * 2)) for s in (0, .25, .5, .75, 1)] for t in (0, .25, .5, .75, 1)], blue, (0, 0, -.03))
    cyl((x - w * .55, y + .01, z), (x + w * .55, y + .01, z), .022, dark, n=5)
    for s in both:
        solid([(x + s * a, y - h * b, z + c) for a, b in ((0, .34), (0, .5), (w * .3, .56), (w * .3, .72)) for c in (.045, .055)], white)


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


def robot(x, z, yaw, reach=1.0):
    """Six-axis assembly arm on a cobalt plinth."""
    with placed(x, .1, z, yaw):
        cyl((0, 0, 0), (0, .16, 0), .3, frame, .26, n=14, bevel=.02)
        cyl((0, .16, 0), (0, .36, 0), .19, trim, .17, n=12)
        box(0, .46, 0, .24, .26, .28, yellow, .03)
        solid([(s * .075, y, z) for s in both for y, z in ((.44, -.08), (.44, .1), (1.18, .1 * reach), (1.14, .3 * reach))], yellow, .02)
        cyl((-.13, 1.14, .2 * reach), (.13, 1.14, .2 * reach), .12, graphite, n=12)
        solid([(s * .06, y, z) for s in both for y, z in ((1.05, .16), (1.24, .22), (1.0, .95 * reach), (1.1, .97 * reach))], yellow, .02)
        cyl((0, 1.06, .94 * reach), (0, .84, 1.04 * reach), .055, steel, .03, n=8)
        ball(0, .83, 1.05 * reach, .05, .05, .05, cyan, 8, 5)
