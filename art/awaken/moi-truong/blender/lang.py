"""Nhà cửa làng quê, nháp cho báo cáo: nhà ngói ba gian, nhà tranh, cổng làng.
Không cờ, không sao, không chữ."""
import sys, random
sys.path.insert(0, '/home/user/QL2/art/awaken/blender')
from yard import *

lime = material('lime', 0xc4b081, .95, streaks=.75, dust=.3, grime=.7, noise_scale=1.4, wear=.45, bare=0xa5654a, edge=.05, reach=.8, occlusion=1.3)
brick = material('brickold', 0xa8583c, .95, blocks=.24, dust=.35, grime=.65, noise_scale=3, reach=.6, occlusion=1.3)
yardbrick = material('yardbrick', 0xa96a4c, .95, blocks=.3, dust=.6, grime=.5, noise_scale=1.8, reach=.6)
tile_ = material('tileroof', 0x8c4228, .88, ribs=('X', .17, .7), dust=.1, grime=.95, noise_scale=1.7, reach=.45, camo=0x6a3422, camo_scale=1.7, camo2=0x5d5a34)
ridge = material('ridge', 0xab9e84, .94, streaks=.6, grime=.8, noise_scale=3)
post = material('lim', 0x5a3a24, .8, dust=.2, grime=.7, noise_scale=5)
plank = material('plank', 0x7b4f2e, .85, ribs=('X', .22, .4), dust=.2, grime=.7, noise_scale=3, streaks=.4)
straw = material('straw', 0x9c8450, .98, ribs=('X', .06, .9), dust=.1, grime=.95, noise_scale=5, camo=0x74643c, camo_scale=1.9, streaks=.8)
freshstraw = material('freshstraw', 0xb89c58, .98, ribs=('X', .06, .6), grime=.5, noise_scale=4)
mudwall = material('mudwall', 0xa98558, .96, ribs=('X', .2, .18), dust=.3, grime=.8, noise_scale=2, streaks=.4, wear=.3, bare=0xc9a874)
bamboo = material('bamboo', 0xb99f58, .7, dust=.15, grime=.55, noise_scale=5)
paddygrain = material('grain', 0xd9ab3c, .97, grime=.35, noise_scale=7)
jar = material('jar', 0x6e3f26, .45, grime=.5, noise_scale=3, streaks=.3)
moss = material('moss', 0x5d6a34, .97, grime=.7, noise_scale=6)
stone_ = material('stoneold', 0x9c9687, .95, blocks=.5, dust=.35, grime=.7, noise_scale=2.6, reach=.7)
water_ = material('jarwater', 0x1e2c2a, .1)
roll = random.Random(11)
jit = lambda s: (roll.random() - .5) * s


def chum(x, z, h=.62, r=.3):
    for a, b, ra, rb in ((0, .25, .66, .96), (.25, .6, .96, 1), (.6, .88, 1, .74), (.88, 1, .74, .82)):
        cyl((x, h * a, z), (x, h * b, z), r * ra, jar, r * rb, n=14)
    cyl((x, h * .97, z), (x, h * 1.005, z), r * .7, water_, n=12)


def slope(y, length, s, pitch, run, courses, mat, thick=.07, lap=.05, rag=0):
    for j in range(courses):
        u = (j + .5) / courses * run
        box(jit(rag), y - u * math.sin(pitch) + .03, s * u * math.cos(pitch), length + jit(rag), thick, run / courses + lap, mat, .008, pitch=s * (pitch - .07))


def nha_ngoi():
    group('body')
    w, d, h, back = 5.7, 2.35, 1.72, -.95
    box(0, .1, back + .18, 6.25, .24, 3.25, stone_, .03)
    # Sân gạch phơi thóc trước nhà.
    box(0, .03, 1.72, 6.3, .09, 1.66, yardbrick, .02)
    for x, rx in ((-1.5, .95), (.55, .8)):
        box(x, .085, 1.78, rx * 1.9, .03, 1.02, paddygrain, .02, yaw=jit(.06))
        for i in range(6):
            box(x + jit(.1), .105, 1.36 + i * .165, rx * 1.84, .022, .07, paddygrain, .008, yaw=jit(.02))
    box(0, .22 + h / 2, back - d / 2 + .08, w, h, .2, lime, .01)
    for s in both:
        solid([(s * (w / 2 - .1 + t), y, back + z) for t in (-.1, .1) for y, z in ((.2, -d / 2), (.2, d / 2), (.22 + h, -d / 2), (.22 + h, d / 2), (.22 + h + 1.05, -.12))], lime, .01)
        box(s * (w / 2 + .01), 1.25, back, .03, .5, .5, hole)
        for k in range(4):
            box(s * (w / 2 + .03), 1.25, back - .18 + k * .12, .03, .5, .03, post)
    # Ba gian cửa bức bàn.
    box(0, .22 + h / 2, back + d / 2 - .1, w - .2, h, .1, plank, .01)
    for g in (-1.82, 0, 1.82):
        open_ = g == 0
        box(g, .22 + .72, back + d / 2 - .03, 1.3, 1.44, .06, hole if open_ else plank, .005)
        for k in range(5 if not open_ else 2):
            x = g - .56 + k * (.28 if not open_ else 1.12)
            box(x, .22 + .72, back + d / 2 + .02, .05, 1.44, .05, post, .005)
        box(g, .22 + 1.47, back + d / 2 + .02, 1.5, .1, .08, post, .01)
    # Hiên: bốn cột gỗ trên đá tảng.
    for x in (-2.72, -.92, .92, 2.72):
        cyl((x, .2, back + d / 2 + .92), (x, .34, back + d / 2 + .92), .14, stone_, n=10)
        cyl((x, .32, back + d / 2 + .92), (x, 1.6, back + d / 2 + .92), .085, post, n=10)
    box(0, 1.6, back + d / 2 + .92, w + .1, .13, .12, post, .01)
    top = .22 + h + 1.12
    with placed(0, 0, back - .12):
        slope(top, 6.35, 1, .56, 2.62, 12, tile_, rag=.03)
        slope(top, 6.35, -1, .6, 1.62, 8, tile_, rag=.03)
        for i in range(13):
            box(-3.1 + i * .517, top + .09 + .012 * abs(i - 6), 0, .54, .17, .26, ridge, .03, roll=.012 * (i - 6))
        for s in both:
            box(s * 3.12, top + .2, 0, .2, .3, .3, ridge, .05)
            # Bờ chảy theo mép hồi.
            for k in range(7):
                u = (k + .5) / 7 * 2.5
                box(s * 3.15, top + .07 - u * math.sin(.56), u * math.cos(.56), .13, .11, .4, ridge, .02, pitch=.56)
            for k in range(4):
                u = (k + .5) / 4 * 1.55
                box(s * 3.15, top + .07 - u * math.sin(.6), -u * math.cos(.6), .13, .11, .42, ridge, .02, pitch=-.6)
    chum(2.75, 1.25); chum(2.2, 1.12, .5, .24); chum(-2.85, 1.2, .55, .27)
    cyl((2.5, .07, 2.15), (2.5, .2, 2.15), .42, bamboo, .47, n=16)
    cyl((2.5, .19, 2.15), (2.5, .21, 2.15), .4, paddygrain, n=14)
    box(-2.5, .28, .98, .9, .06, .3, post, .01)
    for s in both:
        box(-2.5 + s * .36, .16, .98, .06, .24, .26, post)


def nha_tranh():
    group('body')
    w, d, h, zc = 4.5, 1.95, 1.3, -.3
    box(0, .07, 0, 5.2, .14, 2.85, mudwall, .05)
    for s in both:
        box(0, .12 + h / 2, zc + s * (d / 2 - .06), w, h, .11, mudwall, .01)
        solid([(s * (w / 2 - .06 + t), y, zc + z) for t in (-.06, .06) for y, z in ((.1, -d / 2 + .05), (.1, d / 2 - .05), (.12 + h, -d / 2 + .05), (.12 + h, d / 2 - .05), (.12 + h + .7, 0))], mudwall, .01)
    for x in (-2.2, -.75, .75, 2.2):
        cyl((x, .1, zc + d / 2 + .02), (x, .2 + h, zc + d / 2 + .02), .05, bamboo, n=7)
        cyl((x, .1, 1.18), (x, 1.12, 1.18), .05, bamboo, n=7)
    cyl((-2.45, 1.12, 1.18), (2.45, 1.12, 1.18), .045, bamboo, n=7)
    box(0, .12 + .55, zc + d / 2 + .005, .85, 1.1, .04, hole)
    box(.75, .7, zc + d / 2 + .1, .62, 1.05, .05, bamboo, .01, yaw=.5)
    box(-1.5, .85, zc + d / 2 + .01, .7, .42, .04, hole)
    box(-1.5, 1.1, zc + d / 2 + .24, .78, .04, .46, straw, .01, pitch=.5)
    top = .12 + h + 1.02
    with placed(0, 0, zc):
        # Mái rạ: từng bó chồng nhau, mép xơ.
        for s, pitch, run, rows in ((1, .68, 2.25, 9), (-1, .72, 1.8, 7)):
            for j in range(rows):
                u = (rows - j - .5) / rows * run
                for i in range(15):
                    x = -2.52 + i * .36 + jit(.1)
                    box(x, top - u * math.sin(pitch) + .05 + jit(.05), s * u * math.cos(pitch), .4 + roll.random() * .1, .15, run / rows + .2 + jit(.14), straw if roll.random() > .07 else freshstraw, .03, pitch=s * (pitch - .1 + jit(.06)), yaw=jit(.1))
        for i in range(16):
            box(-2.6 + i * .347, top + .07 + jit(.03), 0, .4, .2, .5 + jit(.12), straw, .07, yaw=jit(.16), roll=jit(.05))
        for s in both:
            for x in (-1.9, -.6, .7, 1.95):
                cyl((x, top + .14, 0), (x + jit(.1), top - .85, s * 1.3), .028, bamboo, n=5)
        for s in both:
            cyl((-2.62, top - .42, s * .62), (2.62, top - .42, s * .62), .03, bamboo, n=5)
    chum(2.25, 1.0, .5, .24); chum(-2.35, .95, .46, .22)
    for i in range(6):
        for j in range(2):
            cyl((-1.9 + i * .13 + jit(.03), .2 + j * .12, .92), (-1.9 + i * .13 + jit(.03), .2 + j * .12, 1.34), .055, wood, n=7)


def cong_lang():
    """Cổng làng: một vòm cuốn, mái ngói, hai bức tường rêu thấp."""
    group('body')
    box(0, .08, 0, 7.5, .18, .9, stone_, .03)
    for s in both:
        box(s * 1.05, 1.15, 0, .72, 2.2, .86, lime, .03)
        box(s * 1.05, .3, 0, .82, .45, .94, stone_, .03)
        box(s * 1.05, 2.3, 0, .84, .12, .96, ridge, .02)
        box(s * 2.62, .68, 0, 2.3, 1.2, .34, brick, .02)
        box(s * 2.62, 1.33, 0, 2.42, .14, .46, ridge, .02)
        box(s * 3.68, .85, 0, .44, 1.6, .5, lime, .03)
        box(s * 3.68, 1.72, 0, .56, .12, .62, ridge, .02)
        ball(s * 3.68, 1.9, 0, .2, .2, .2, ridge, 10, 7)
        for _ in range(5):
            ball(s * (1.7 + roll.random() * 1.9), 1.385, jit(.16), .14 + roll.random() * .16, .035, .12, moss, 8, 4)
    # Vòm cuốn.
    for k in range(9):
        a = math.pi * (k + .5) / 9
        box(math.cos(a) * .74, 1.5 + math.sin(a) * .62, 0, .3, .3, .8, brick, .02, roll=a - math.pi / 2)
    box(0, 2.42, 0, 2.5, .5, .78, lime, .02)
    box(0, 2.42, .4, 1.5, .28, .03, ridge, .01)
    for s in both:
        slope(3.34, 3.1, s, .55, .98, 5, tile_, .06)
    for i in range(7):
        box(-1.38 + i * .46, 3.42 + .02 * abs(i - 3), 0, .48, .14, .2, ridge, .02)
    for s in both:
        ball(s * 1.55, 3.55, 0, .13, .22, .13, ridge, 8, 6)
        solid([(s * x, y, z) for x, y in ((1.42, 2.66), (1.42, 3.2), (1.1, 2.66)) for z in (-.4, .4)], lime, .01)


if __name__ == '__main__':
    for name, build in (('house', nha_ngoi), ('shed', nha_tranh), ('wall', cong_lang)):
        if name in sys.argv:
            roll.seed(len(name) * 7)
            build()
            portrait('ruin-' + name, bake('ruin-' + name, 1024), yaw=.35, pitch=.9)
