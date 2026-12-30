"""Armour, drives and sensors of the Liên Đoàn machines.

Folded planes, ceramic white over graphite, cobalt fields and thin lines of
light. Nothing is tied on: every part sits flush or under a cover.
"""
from forge import *

# White ceramic, unless a model names another tone in `state` before it imports
# this file: hull, its underside, its flanks, fittings, their flanks.
TONES = {
    'white': (0xb7c3ce, 0x27456f, 0x9fc0ea, 0x76838f, 0xb0c8e6),
    'azure': (0x2f6fc9, 0x123463, 0x6fa4ee, 0x9fb2c6, 0xb0c8e6),
    'night': (0x333e4b, 0x18222f, 0x4b617c, 0x56626f, 0x7d93ad),
    'storm': (0x6c8098, 0x1f3553, 0x8fabcb, 0x8795a3, 0xb0c8e6),
}
tone_ = TONES[state.get('tone', 'white')]
hull_ = material('ceramic', tone_[0], .42, wear=.28, bare=0x8f989d, dust=.14, dust_top=.8, grime=.3, edge=.009, noise_scale=6, plates=(.44, .012), under=(tone_[1], .47), flank=tone_[2])
grey = material('grey', tone_[3], .46, wear=.35, bare=0xd0d6d9, dust=.16, grime=.35, edge=.009, noise_scale=7, plates=(.34, .01), flank=tone_[4])
cobalt = material('cobalt', 0x155ccf, .4, wear=.3, bare=0xbfd0e2, dust=.12, grime=.25, edge=.009, noise_scale=7, plates=(.27, .01))
graphite = material('graphite', 0x242e39, .5, wear=.4, bare=0x7f8a92, dust=.2, grime=.3, edge=.008, plates=(.19, .009))
carbon = material('carbon', 0x171c22, .62, wear=.3, bare=0x59626a, dust=.25, edge=.008)
steel = material('steel', 0x7b8893, .3, wear=.5, bare=0xd9dfe2, dust=.12, grime=.35, edge=.008)
tyre = material('tyre', 0x23272b, .9, dust=.45, dust_top=.7)
band = material('band', 0x2a3138, .7, wear=.6, bare=0x8c969d, dust=.4, dust_top=.7, grime=.4, edge=.007)
visor = material('visor', 0x0d2c40, .08, dust=.03, grime=.4, noise_scale=1.4)
glow = material('glow', 0x6fe6ff, .3, glow=True)
blue = material('blueglow', 0x3a8dff, .3, glow=True)
amber = material('amber', 0xffa937, .3, glow=True)
hot = material('hot', 0xff7a2a, .4, glow=True)
hole = material('hole', 0x0c0f12, .9)
hazard = material('hazard', 0xf2b01e, .5, wear=.35, dust=.12, edge=.008, noise_scale=8)
stripe = material('stripe', 0xf2b01e, .5, wear=.35, dust=.12, stripes=(0x20242a, .1), noise_scale=8)


def turned(x, y, z, profile, mat, n=18, side=1, cap=True):
    rows = [[(x + side * d, y + r * math.cos(TAU * i / n), z + r * math.sin(TAU * i / n)) for i in range(n)] for d, r in profile]
    return surface(rows, mat, caps=cap)


def around(x, y, z, r, n, draw, phase=0):
    for i in range(n):
        a = phase + TAU * i / n
        draw(x, y + r * math.cos(a), z + r * math.sin(a), a)


def slab(sections, mat, bevel=.012):
    """Convex body symmetric about the middle from (half width, y, z) corners."""
    return solid([(s * a, y, z) for s in both for a, y, z in sections], mat, bevel)


def pair(sections, mat, bevel=.008):
    """The same convex block on both sides from (x, y, z) corners."""
    for s in both:
        solid([(s * a, y, z) for a, y, z in sections], mat, bevel)


def seam(points, mat=None, r=.012, sides=True):
    """Thin line of light or shadow laid along a hull."""
    for s in both if sides else (1,):
        wire([(s * x, y, z) for x, y, z in points], r, mat or glow, 4)


def wheels(x, y, zs, r, draw, first=0, steer=0):
    n = len(zs)
    names = [f'w{first + i}' for i in range(2 * n)]
    for i, name in enumerate(names):
        k = None
        if steer and i % n == 0:
            k = steer
        elif steer and n > 3 and i % n == 1:
            k = steer * .6
        twin(name, (x if i < n else -x, y, zs[i % n]), 'root', r, k)
    moves = [(shift(z=zs[i] - zs[0]), {names[0]: names[i]}) for i in range(1, n)]
    moves += [(shift(z=zs[i] - zs[0]) @ MIRROR, {names[0]: names[n + i]}) for i in range(n)]
    with copied(*moves):
        bone(names[0])
        draw(x, y, zs[0], r)


def airless(width=.16, spokes=9):
    """Wheel without a tyre tube: a tread on curved spokes, a disc and a lit ring."""
    def draw(x, y, z, r):
        w = width / 2
        turned(x, y, z, [(-w, r * .84), (-w, r * .96), (-w * .8, r), (w * .8, r), (w, r * .96), (w, r * .84)], tyre, 22)
        for q in both:
            around(x + q * w * .5, y, z, r * .99, 13, lambda a, b, c, t: box(a, b, c, w * .85, .026, .05, tyre, pitch=t), 0 if q > 0 else .24)
        for i in range(spokes):
            a = TAU * i / spokes
            p = [(x + w * .45, y + r * k * math.cos(a + d), z + r * k * math.sin(a + d)) for k, d in ((.4, 0), (.64, .2), (.88, .22))]
            wire(p, r * .07, steel, 4)
        turned(x, y, z, [(-w * .9, .004), (-w * .9, r * .6), (w * .5, r * .55), (w * .95, r * .46), (w * 1.1, r * .3), (w * 1.1, .004)], grey, 14)
        turned(x, y, z, [(w * 1.02, r * .4), (w * 1.12, r * .4), (w * 1.12, r * .33), (w * 1.02, r * .33)], glow, 14, cap=False)
        around(x + w * 1.08, y, z, r * .18, 5, lambda a, b, c, t: cyl((a, b, c), (a + .015, b, c), .012, graphite, n=5))
    return draw


def disc(width=.13):
    """Closed road wheel of the band tracks."""
    def draw(x, y, z, r):
        w = width / 2
        turned(x, y, z, [(-w, .004), (-w, r * .96), (-w * .8, r), (w * .8, r), (w, r * .96), (w, r * .82), (w * .7, r * .78), (w * .9, r * .4), (w * 1.2, r * .3), (w * 1.2, .004)], graphite, 18)
        turned(x, y, z, [(w * .74, r * .7), (w * 1.02, r * .66), (w * 1.1, r * .46), (w * .9, r * .44)], hull_, 18, cap=False)
        around(x + w * .95, y, z, r * .56, 3, lambda a, b, c, t: box(a, b, c, w * .5, r * .32, r * .12, cobalt, pitch=t))
        turned(x, y, z, [(w * 1.16, r * .2), (w * 1.28, r * .18), (w * 1.28, .004)], glow, 10)
    return draw


def hubdrive(width=.14, teeth=11):
    def draw(x, y, z, r):
        w = width / 2
        turned(x, y, z, [(-w, .004), (-w, r * .8), (w, r * .8), (w, r * .5), (w * 1.3, r * .4), (w * 1.3, .004)], graphite, 16)
        around(x, y, z, r * .88, teeth, lambda a, b, c, t: box(a, b, c, width * .7, r * .2, r * .18, steel, pitch=t))
        turned(x, y, z, [(w * .98, r * .7), (w * 1.1, r * .68), (w * 1.1, r * .58), (w * .98, r * .56)], cobalt, 16, cap=False)
    return draw


def pad(pitch, width):
    """Rubber band segment with a chevron, quiet and smooth."""
    box(0, 0, 0, width, .026, pitch * .96, band)
    for s in both:
        solid([(s * a, y, z) for a, z in ((.0, .3), (.0, .08), (width * .47, -.02), (width * .47, -.24)) for y in (-.012, -.036) for z in (z * pitch,)], band)
    solid([(a * .014, 0, z) for a in both for z in (-.02, .02)] + [(0, .055, 0)], band)


def bandtrack(x, width, zs, r, front, back, links=44, low=.036, returns=()):
    n = len(zs)
    wheels(x, low + .014 + r, zs, r, disc(width * .66))
    wheels(x, back[1], [back[0]], back[2], hubdrive(width * .7), 2 * n)
    wheels(x, front[1], [front[0]], front[2], disc(width * .6), 2 * n + 2)
    path = []
    for i in range(8):
        a = .5 + (math.pi - .5) * i / 7
        path.append((front[0] + (front[2] + .016) * math.sin(a), front[1] - (front[2] + .016) * math.cos(a)))
    for i in range(8):
        a = math.pi + (math.pi - .5) * i / 7
        path.append((back[0] + (back[2] + .016) * math.sin(a), back[1] - (back[2] + .016) * math.cos(a)))
    path += [(min(zs) - r * .3, low), (0, low), (max(zs) + r * .3, low)]
    with mirrored():
        belt(1, x, path, width, links, pad)


# ---------------------------------------------------------------- fittings
def lightbar(x, y, z, w, yaw=0, mat=None, h=.022):
    with placed(x, y, z, yaw):
        box(0, 0, 0, w + .03, h + .02, .03, graphite, .004)
        box(0, 0, .012, w, h, .02, mat or glow, .003)


def lens(x, y, z, r=.05, mat=None, yaw=0, pitch=0):
    with placed(x, y, z, yaw, pitch=pitch):
        cyl((0, 0, -.03), (0, 0, .02), r * 1.35, graphite, r * 1.2, n=14)
        cyl((0, 0, .018), (0, 0, .024), r, mat or visor, n=14)
        cyl((0, 0, .022), (0, 0, .028), r * .4, glow, n=9)


def optic(x, y, z, s=1.0, yaw=0):
    """Commander's sight: a slim head with two lenses."""
    with placed(x, y, z, yaw, s):
        cyl((0, 0, 0), (0, .05, 0), .09, graphite, .075, n=14)
        solid([(q * a, h, d) for q in both for a, h, d in ((.08, .05, -.08), (.08, .05, .08), (.06, .17, -.07), (.065, .17, .06), (.075, .09, .1))], hull_, .012)
        for q in both:
            cyl((q * .034, .115, .07), (q * .034, .112, .1), .024, visor, n=10)
        box(0, .176, -.02, .05, .012, .06, cobalt)


def hatch(x, y, z, r=.12, mat=None):
    cyl((x, y, z), (x, y + .025, z), r, mat or grey, r * .94, n=8)
    cyl((x, y + .025, z), (x, y + .035, z), r * .74, hull_, r * .7, n=8)
    box(x, y + .042, z, r * .8, .012, .02, graphite)


def vent(x, y, z, w, d, n=5, yaw=0, pitch=0, mat=None):
    with placed(x, y, z, yaw, pitch=pitch):
        box(0, 0, 0, w, .02, d, carbon, .004)
        for i in range(n):
            box(0, .012, -d / 2 + (i + .5) * d / n, w * .92, .012, d / n * .45, mat or grey, pitch=-.4)


def tubes(x, y, z, side, n=3, yaw=.7):
    """Countermeasure block, flush and square."""
    with placed(x, y, z, side * yaw, pitch=-.45):
        box(0, 0, 0, .05 * n + .02, .07, .1, graphite, .008)
        for i in range(n):
            cyl(((i - (n - 1) / 2) * .05, .004, .045), ((i - (n - 1) / 2) * .05, .004, .054), .018, hole, n=7)


def panels(spots, mat=None):
    """Thin raised plates: (x, y, z, w, d, yaw, pitch, roll)."""
    for x, y, z, w, d, yaw, pitch, roll in spots:
        box(x, y, z, w, .012, d, mat or grey, .004, yaw=yaw, pitch=pitch, roll=roll)


def aerial(n, x, y, z, h, parent='body', mat=None):
    here = state['group']
    bone(f'aerial{n}', (x, y, z), parent)
    cyl((x, y - .02, z), (x, y + .07, z), .018, graphite, .012, n=6)
    cyl((x, y + .06, z), (x, y + h, z - h * .12), .006, graphite, .003, n=4)
    ball(x, y + h, z - h * .12, .013, .013, .013, mat or glow, 6, 4)
    group(here)


def emblem(x, y, z, r, yaw=0, pitch=0, roll=0):
    """Shield of the Federation: a chevron over a ring."""
    with placed(x, y, z, yaw, pitch=pitch, roll=roll):
        surface([[(k * math.sin(TAU * i / 20), h, k * math.cos(TAU * i / 20)) for i in range(20)] for k, h in ((r * .82, 0), (r, 0), (r, .007), (r * .82, .007), (r * .82, 0))], cobalt, caps=False)
        for d in (.0, -.38):
            for s in both:
                solid([(s * a * r, h, (b + d) * r) for a, b in ((0, .52), (0, .24), (.5, .06), (.5, -.2)) for h in (0, .009)], cobalt)


def nacelle(sections, mat=None, n=16, power=2.6):
    return loft(sections, mat or hull_, n, power)


def fan(name, x, y, z, r, parent='body', blades=6, tilt=0, mat=None):
    """Ducted fan lying flat: a rotor bone in the middle of a fixed ring."""
    here = state['group']
    bone(name, (x, y, z), parent)
    cyl((x, y - .03, z), (x, y + .04, z), r * .2, graphite, r * .12, n=12)
    with copied(*[Matrix.Translation(P(x, y, z)) @ Matrix.Rotation(TAU / blades * i, 4, 'Z') @ Matrix.Translation(P(x, y, z)).inverted() for i in range(1, blades)]):
        solid([(x + a, y + h, z + d) for a, h, d in ((-.05 * r / .4, -.012, r * .16), (.05 * r / .4, .012, r * .16), (-.1 * r / .4, -.02, r * .94), (.07 * r / .4, .02, r * .94), (-.05 * r / .4, -.004, r * .16), (.05 * r / .4, .02, r * .16), (-.1 * r / .4, -.012, r * .94), (.07 * r / .4, .028, r * .94))], mat or grey)
    group(here)


def shroud(x, y, z, r, h=.12, mat=None, inner=None, n=24, thick=.06, lit=True):
    surface([[(x + k * math.sin(TAU * i / n), y + d, z + k * math.cos(TAU * i / n)) for i in range(n)] for k, d in ((r, -h * .5), (r + thick * .8, -h * .42), (r + thick, 0), (r + thick * .6, h * .5), (r, h * .42), (r, -h * .5))], mat or hull_, caps=False)
    if lit:
        surface([[(x + k * math.sin(TAU * i / n), y + d, z + k * math.cos(TAU * i / n)) for i in range(n)] for k, d in ((r + thick * .96, -h * .16), (r + thick * 1.06, -h * .14), (r + thick * 1.06, .0), (r + thick * .96, .02))], glow, caps=False)


def barrel(name, x, y, z, length, r, k=.24, parent='gun', square=True, mat=None, coil=0):
    """Main gun in a faceted thermal sleeve."""
    here = state['group']
    bone(name, (x, y, z), parent, k=k)
    m = mat or hull_
    n = 8 if square else 14
    cyl((x, y, z - .08), (x, y, z + length * .34), r * 1.5, m, r * 1.35, n=n)
    cyl((x, y, z + length * .34), (x, y, z + length * .88), r, graphite, r * .95, n=14)
    cyl((x, y, z + length * .5), (x, y, z + length * .66), r * 1.45, m, n=n)
    for t in (.33, .49, .66):
        cyl((x, y, z + length * t), (x, y, z + length * t + .02), r * 1.52, cobalt, n=n)
    for i in range(coil):
        t = z + length * (.7 + .05 * i)
        cyl((x, y, t), (x, y, t + .024), r * 1.24, blue, n=14)
    e = z + length
    solid([(x + q * a, y + p * b, c) for q in both for p in both for a, b, c in ((r * 1.7, r * .9, e - .14), (r * .9, r * 1.4, e - .14), (r * 1.7, r * .9, e), (r * .9, r * 1.4, e))], graphite, .008)
    for q in both:
        box(x + q * r * 1.5, y, e - .07, r * .6, r * 1.1, .05, hole)
    cyl((x, y, e), (x, y, e + .003), r * .8, hole, n=12)
    group(here)


# ----------------------------------------------------- standard road vehicles
sand = material('sand', 0xc3bda9, .5, wear=.3, bare=0x8f989d, dust=.2, dust_top=.8, grime=.35, edge=.009, noise_scale=6, plates=(.44, .01), under=(0x6f6a5c, .4))
rim = material('rim', 0x8d979f, .5, wear=.3, dust=.3, grime=.4, edge=.008)


def offroad(width=.18, lugs=16, mat=None):
    """Tall military tyre with staggered lugs on a bolted steel rim."""
    def draw(x, y, z, r):
        w = width / 2
        turned(x, y, z, [(-w * .8, r * .56), (-w, r * .7), (-w, r * .9), (-w * .82, r * .965), (w * .82, r * .965), (w, r * .9), (w, r * .7), (w * .8, r * .56)], tyre, 22)
        for q in both:
            around(x + q * w * .55, y, z, r * .965, lugs, lambda a, b, c, t: box(a, b, c, w * .86, r * .07, r * .17, tyre, pitch=t, yaw=0), 0 if q > 0 else math.pi / lugs)
            around(x + q * w * .98, y, z, r * .88, lugs, lambda a, b, c, t: box(a, b, c, w * .16, r * .11, r * .13, tyre, pitch=t), 0 if q > 0 else math.pi / lugs)
        turned(x, y, z, [(-w * .8, .004), (-w * .8, r * .58), (w * .8, r * .58), (w * .86, r * .53), (w * .5, r * .48), (w * .55, r * .3), (w * .95, r * .26), (w * .95, .004)], mat or rim, 18)
        turned(x, y, z, [(w * .93, r * .17), (w * 1.05, r * .15), (w * 1.05, .004)], cobalt, 10)
        around(x + w * .6, y, z, r * .4, 8, lambda a, b, c, t: cyl((a, b, c), (a + w * .16, b, c), r * .035, graphite, n=6))
    return draw


def mirror_(x, y, z, side, h=.13):
    """Wing mirror on a bent arm."""
    wire([(side * (x - .12), y - .04, z - .03), (side * x, y, z + .02), (side * x, y + h, z + .02)], .009, graphite, 4)
    box(side * x, y + h * .5, z + .02, .05, h, .03, graphite, .006)


def lamps(x, y, z, side, yaw=.0, r=.04):
    with placed(side * x, y, z, side * yaw):
        box(0, 0, 0, r * 4.4, r * 2.6, .04, graphite, .008)
        cyl((-r, 0, .015), (-r, 0, .028), r * .85, glow, n=12)
        box(r * 1.15, 0, .02, r * 1.3, r * 1.2, .014, amber, .003)


def machinegun(x, y, z, length=.6, mat=None, box_=True):
    """Heavy machine gun that points along the part."""
    with placed(x, y, z):
        box(0, 0, .0, .06, .075, .26, graphite, .008)
        cyl((0, .01, .12), (0, .01, length), .016, graphite, n=8)
        for i in range(5):
            cyl((0, .01, .15 + i * .04), (0, .01, .165 + i * .04), .028, carbon, n=9)
        cyl((0, .01, length - .02), (0, .01, length + .05), .024, graphite, .018, n=9)
        if box_:
            box(.075, -.01, .02, .07, .1, .14, mat or hull_, .01)
