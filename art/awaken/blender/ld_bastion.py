"""Sea bastion of the Liên Đoàn: a white column standing on a lit float, with
torpedo pods circling its foot and a missile citadel as its head."""
from kit import state
state['clean'] = True
from ld_fleet import *

bone('body')


def ring8(r, y, cut=.42):
    """Square with cut corners."""
    c = r * cut
    return [(x, y, z) for x, z in ((r, -r + c), (r, r - c), (r - c, r), (-r + c, r), (-r, r - c), (-r, -r + c), (-r + c, -r), (r - c, -r))]


def tier(rows, mat, bevel=.02):
    return solid([p for r, y in rows for p in ring8(r, y)], mat, bevel)


tier([(2.3, -.5), (2.7, .06), (2.7, .16)], graphite, .03)
surface([ring8(2.71, .1), ring8(2.75, .11), ring8(2.75, .19), ring8(2.71, .2)], glow, caps=False)
tier([(2.74, .2), (2.66, .36), (2.2, .46)], hull_, .03)
for i in range(4):
    with placed(0, 0, 0, yaw=i * math.pi / 2):
        # Mooring cleats, guide lights and cobalt corner plates.
        solid([(q * .62, y, z) for q in both for y, z in ((.42, 2.36), (.42, 1.9), (.5, 1.94), (.47, 2.3))], cobalt, .008)
        for x in (-1.2, 1.2):
            cyl((x, .4, 2.3), (x, .58, 2.3), .07, graphite, .1, n=10)
            box(x, .6, 2.3, .1, .03, .1, blue)
    with placed(0, 0, 0, yaw=i * math.pi / 2 + math.pi / 4):
        solid([(q * a, y, z) for q in both for a, y, z in ((.34, .36, 2.86), (.34, .4, 2.3), (.24, .74, 2.6), (.24, .74, 2.3))], hull_, .02)
        box(0, .6, 2.76, .3, .06, .02, hot)
# The column: fluted, waisted, with light running down its edges.
tier([(1.25, .42), (1.05, .66)], graphite, .02)
tier([(.98, .6), (.78, 1.3), (.8, 1.9), (1.12, 2.2)], hull_, .03)
for i in range(4):
    with placed(0, 0, 0, yaw=i * math.pi / 2):
        solid([(q * a, y, z) for q in both for a, y, z in ((.3, .74, .97), (.24, 1.3, .8), (.24, 1.86, .82), (.3, .74, .95), (.24, 1.3, .77), (.24, 1.86, .78))], cobalt, .006)
        wire([(-.34, .74, .965), (-.28, 1.3, .8), (-.28, 1.88, .82)], .016, glow, 4)
        wire([(.34, .74, .965), (.28, 1.3, .8), (.28, 1.88, .82)], .016, glow, 4)
    with placed(0, 0, 0, yaw=i * math.pi / 2 + math.pi / 4):
        vent(0, 1.2, .9, .2, .3, 4, pitch=-1.4)
tier([(1.2, 2.2), (1.24, 2.3), (1.0, 2.36)], graphite, .02)
surface([ring8(1.242, 2.23), ring8(1.262, 2.235), ring8(1.262, 2.275), ring8(1.242, 2.28)], glow, caps=False)
emblem(0, .475, -1.6, .26)

# Two torpedo pods on a carriage round the foot.
bone('ring', (0, .5, 0), 'body')
cyl((0, .46, 0), (0, .6, 0), 1.42, graphite, 1.36, n=30)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((1.05, .56, -.5), (1.9, .56, -.5), (1.05, .56, .5), (1.9, .56, .5), (1.1, .78, -.4), (1.8, .78, -.4), (1.1, .78, .4), (1.8, .78, .4))], graphite, .02)
    solid([(s * 1.58 + q * a, y, z) for q in both for a, y, z in ((.26, .66, -1.25), (.36, .84, -1.3), (.36, 1.02, -1.3), (.24, 1.18, -1.2), (.26, .66, 1.2), (.36, .84, 1.36), (.36, 1.02, 1.36), (.24, 1.18, 1.1))], hull_, .025)
    solid([(s * (1.58 + d), y, z) for d in (.355, .372) for y, z in ((.86, -.9), (.86, .5), (1.01, -.8), (1.01, .7))], cobalt, .005)
    wire([(s * 1.95, .82, -1.2), (s * 1.95, .82, 1.26)], .013, glow, 4)
    box(s * 1.58, .93, 1.37, .62, .34, .02, graphite, .006)
    for q in both:
        x = s * 1.58 + q * .16
        cyl((x, .93, 1.36), (x, .93, 1.4), .14, steel, n=16)
        cyl((x, .93, 1.38), (x, .93, 1.405), .115, hole, n=16)
        ball(x, .93, 1.36, .095, .095, .14, blue, 12, 8)
    vent(s * 1.58, 1.18, -.6, .3, .5, 5)

# Missile citadel: two blocks of three cells either side of a sensor head.
bone('part', (0, 2.36, 0), 'body')
cyl((0, 2.32, 0), (0, 2.42, 0), .8, graphite, n=24)
slab([(.4, 2.42, .56), (.46, 2.42, -.6), (.28, 2.9, .3), (.32, 2.96, -.5), (.44, 2.6, .46)], hull_, .025)
solid([(s * a, y, z) for s in both for a, y, z in ((.3, 2.52, .57), (.22, 2.82, .38), (.3, 2.53, .59), (.22, 2.835, .4))], visor, .004)
bone('dish', (0, 2.96, -.12), 'part')
cyl((0, 2.92, -.12), (0, 3.08, -.12), .08, graphite, n=12)
slab([(.34, 3.08, -.02), (.34, 3.44, -.1), (.28, 3.08, -.2), (.28, 3.42, -.22)], hull_, .012)
slab([(.29, 3.12, -.005), (.29, 3.4, -.075), (.29, 3.12, .005), (.29, 3.4, -.06)], visor, .003)
for i in range(4):
    box(0, 3.16 + i * .065, .006 - i * .016, .52, .012, .012, glow, pitch=.22)
aerial(0, .22, 2.94, -.5, .6, 'part')
bone('gun', (0, 2.72, -.1), 'part')
cyl((-.7, 2.72, -.1), (.7, 2.72, -.1), .07, graphite, n=12)
n = 0
for s in both:
    bone('gun')
    solid([(s * .74 + q * a, y, z) for q in both for a, y, z in ((.2, 2.36, -.7), (.26, 2.52, -.74), (.26, 2.96, -.74), (.18, 3.1, -.68), (.2, 2.36, .56), (.26, 2.52, .62), (.26, 2.96, .62), (.18, 3.1, .54))], hull_, .02)
    solid([(s * (.74 + d), y, z) for d in (.255, .272) for y, z in ((2.58, -.5), (2.58, .3), (2.88, -.4), (2.88, .4))], cobalt, .005)
    box(s * .74, 2.73, .62, .42, .62, .02, graphite, .008)
    for r in range(3):
        y = 2.54 + r * .195
        cyl((s * .74, y, .62), (s * .74, y, .645), .088, hole, n=16)
        bone(f'round{n}', (s * .74, y, .4), 'gun')
        cyl((s * .74, y, .3), (s * .74, y, .68), .064, hull_, n=12)
        cyl((s * .74, y, .68), (s * .74, y, .9), .064, amber if r % 2 else blue, .012, n=12)
        bone('gun')
        n += 1
finish('ld-bastion')
