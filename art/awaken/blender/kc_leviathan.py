"""Leviathan, the armoured airship: a ribbed, patched envelope over a gun
gondola, driven by small propellers on outriggers."""
from kc_air import *

skinm = material('envelope', 0x9c9462, .8, wear=.0, dust=.12, dust_top=-9, camo=0x6c7743, camo2=0x5d4a35, camo_scale=1.25, grime=.45, noise_scale=4, occlusion=1.2, reach=.6)
bone('body')
Y = 1.05
stations = [(2.2, .02, .02), (2.14, .2, .16), (1.95, .46, .37), (1.6, .74, .58), (1.1, .97, .75), (.5, 1.09, .84), (-.1, 1.1, .85), (-.7, 1.0, .78), (-1.25, .8, .62), (-1.7, .54, .43), (-2.0, .28, .24), (-2.1, .06, .06)]
skinned([(z, 0, Y, w, h, 2.05) for z, w, h in stations], skinm, 28)
# Ribs and stringers show through the cloth, with armour plates on the back.
for z, w, h in stations[2:-2]:
    wire([(w * 1.008 * math.cos(q), Y + h * 1.008 * math.sin(q), z) for q in (TAU * i / 24 for i in range(25))], .015, plain, 4)
for j in range(8):
    q = TAU * (j + .5) / 8
    wire([(w * 1.005 * math.cos(q), Y + h * 1.005 * math.sin(q), z) for z, w, h in stations[1:-1]], .011, plain, 4)
rows = []
for z, w, h in stations[4:8]:
    rows.append([(w * 1.02 * math.cos(q), Y + h * 1.025 * math.sin(q), z) for q in (math.pi * (.3 + .4 * i / 8) for i in range(9))])
cloth_sheet(rows, green, (0, -.03, 0))
for i, (z0, z1) in enumerate(((.95, .6), (.55, .2), (-.2, -.55), (-.6, -.95))):
    for s in both:
        q = .95
        w, h = 1.05 - abs(z0 + z1) * .04, .81 - abs(z0 + z1) * .03
        with placed(s * w * math.cos(q), Y + h * math.sin(q), (z0 + z1) / 2, roll=-s * (math.pi / 2 - q) * .78):
            box(0, .02, 0, .3, .03, .32, red if i == 1 else plain, .008)
            for a in both:
                for b in both:
                    cyl((a * .12, .035, b * .13), (a * .12, .045, b * .13), .012, dark, n=5)
redstar(0, Y + .878, .2, .27)
# Red stripe around the nose, mooring cone.
skinned([(1.99, 0, Y, .425, .345, 2.05), (1.8, 0, Y, .608, .488, 2.05), (1.8, 0, Y, .6, .48, 2.05)], red, 28)
cyl((0, Y, 2.16), (0, Y, 2.32), .07, dark, .03, n=10)
# A shark's face: eyes, gills and two rows of teeth around the nose.
ivory = material('ivory', 0xeee6cc, .6, wear=.3, dust=.05, edge=.008)
hull_at = lambda z: next(((w0 + (w1 - w0) * (z0 - z) / (z0 - z1), h0 + (h1 - h0) * (z0 - z) / (z0 - z1)) for (z0, w0, h0), (z1, w1, h1) in zip(stations, stations[1:]) if z1 <= z <= z0))
def on(q, z, k=1.0):
    w, h = hull_at(z)
    return Vector((w * k * math.cos(q), Y + h * k * math.sin(q), z))
for s in both:
    for i in range(8):
        # The mouth runs back from under the nose.
        t = i / 7
        z = 1.94 - t * .82
        q = -math.pi / 2 + s * (.18 + t * .95)
        for up, m in ((.15, 1), (-.15, -1)):
            a, b = on(q + s * up, z + .055, 1.015), on(q + s * up, z - .055, 1.015)
            solid([tuple(v) for v in (a, b, on(q + s * up * .16, z, 1.05), on(q + s * up, z + .055, 1.045), on(q + s * up, z - .055, 1.045))], ivory, .003)
        if i < 7:
            c, d = on(q, z, 1.012), on(q + s * .135, z - .117, 1.012)
            wire([tuple(c), tuple(d)], .05, hole, 5)
    e = on(math.pi / 2 - s * 1.02, 1.42, 1.0)
    ball(e.x, e.y, e.z, .07, .1, .16, ivory, 12, 8)
    ball(e.x + s * .035, e.y + .012, e.z + .035, .05, .06, .075, ruby, 10, 7)
    for i in range(4):
        q0 = math.pi / 2 - s * 1.25
        wire([tuple(on(q0 - s * (d - .3) , .98 - i * .12 - abs(d - .3) * .12, 1.012)) for d in (0, .15, .3, .45, .6)], .024, hole, 5)
    # Horned armour along the shoulder of the envelope.
    for i in range(6):
        p = on(math.pi / 2 - s * .62, 1.2 - i * .36, 1.0)
        o = Vector((p.x, p.y - Y, 0)).normalized()
        cyl(tuple(p), tuple(p + o * .2 + Vector((0, 0, -.07))), .065, red if i % 2 else steel, .008, n=6)
# Ram on the nose.
cyl((0, Y, 2.1), (0, Y, 2.2), .15, steel, .12, n=12)
cyl((0, Y, 2.2), (0, Y, 2.62), .1, steel, .008, n=10)
# Forward dorsal flak: twin guns in an armoured tub.
cyl((0, Y + .74, .95), (0, Y + .9, .95), .26, green, .22, n=14)
for s in both:
    cyl((s * .07, Y + .94, .9), (s * .07, Y + 1.12, 1.5), .03, dark, .026, n=8)
    cyl((s * .07, Y + 1.11, 1.47), (s * .07, Y + 1.13, 1.55), .042, dark, n=9)
box(0, Y + .93, .88, .26, .16, .24, dark, .02)
# Fat bombs slung under the gondola.
for s in both:
    for z in (.45, -.35):
        cyl((s * .2, -.44, z - .2), (s * .2, -.44, z + .16), .1, green, n=12)
        cyl((s * .2, -.44, z + .16), (s * .2, -.44, z + .32), .1, red, .02, n=12)
        cyl((s * .2, -.44, z - .32), (s * .2, -.44, z - .2), .04, dark, .1, n=10)
        for a in range(4):
            with placed(s * .2, -.44, z - .3, roll=a * math.pi / 2 + .78):
                box(0, .08, 0, .012, .1, .12, dark)
# Roof post: sandbags, flak gun and a lookout.
box(0, Y + .88, -.62, .62, .06, .58, dark, .01)
for i in range(9):
    a = TAU * i / 9
    ball(.29 * math.sin(a), Y + .97, -.62 + .27 * math.cos(a), .115, .06, .075, canvas, 7, 5)
crewman(0, Y + 1.12, -.72, arms=((.08, -.2), (.08, -.2)))
machinegun(0, Y + 1.22, -.46, .8, pitch=-.3, shield=True)
# Cross of tail fins with rudders.
for a, k in ((0, 1), (math.pi / 2, 1), (-math.pi / 2, 1), (math.pi, .7)):
    o = Vector((math.sin(a), math.cos(a), 0))
    t = Vector((o.y, -o.x, 0)) * .022
    c = Vector((0, Y, 0))
    solid([tuple(c + o * r + t * q + Vector((0, 0, z))) for r, z in ((.5, -1.2), (.3 , -1.9), (.98 * k, -1.62), (.98 * k, -2.0)) for q in both], paint, .008)
    solid([tuple(c + o * r + t * 1.2 * q + Vector((0, 0, z))) for r, z in ((.3, -1.94), (.94 * k, -2.03), (.94 * k, -2.24), (.36, -2.2)) for q in both], red, .006)
# Gondola: an armoured hull with a glazed bridge.
solid([(s * a, y, z) for s in both for a, y, z in ((.3, -.18, 1.0), (.36, .3, 1.24), (.4, .34, -.9), (.36, -.2, -.86), (.2, -.32, .7), (.2, -.34, -.66), (.2, .1, -1.2), (.1, .02, 1.42), (.12, .3, 1.36))], paint, .025)
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.13, .26, 1.375), (.34, .26, 1.24), (.12, .08, 1.41), (.33, .06, 1.17), (.14, .26, 1.39), (.35, .26, 1.255), (.13, .08, 1.425), (.34, .06, 1.185))], glass, .003)
    for i in range(5):
        cyl((s * .375, .14, .8 - i * .34), (s * .41, .14, .8 - i * .34), .062, dark, n=12)
        cyl((s * .4, .14, .8 - i * .34), (s * .416, .14, .8 - i * .34), .044, glass, n=12)
    for z in (.9, .3, -.3, -.8):
        cyl((s * .36, .3, z), (s * .6, .52, z), .022, steel, n=6)
        wire([(s * .4, .1, z), (s * .8, .62, z - .1)], .008, dark, 4)
    box(s * .405, -.06, .1, .02, .12, 1.1, red, .006)
    # Swarm drones wait on hooks along the gondola.
    for i in range(3):
        c = (s * .62, .3, .92 - i * .72)
        cyl((s * .4, .36, c[2]), (s * .66, .4, c[2]), .016, steel, n=5)
        cyl((c[0], .4, c[2]), (c[0], .33, c[2]), .012, steel, n=5)
        ball(c[0], c[1] - .02, c[2], .07, .055, .14, dark, 9, 6)
        ball(c[0], c[1] - .03, c[2] + .12, .04, .04, .05, red, 8, 6)
        for a in both:
            for b in both:
                e = (c[0] + a * .14, c[1] + .02, c[2] + b * .13)
                cyl((c[0], c[1], c[2] + b * .05), e, .011, steel, n=4)
                cyl((e[0], e[1] + .012, e[2]), (e[0], e[1] + .02, e[2]), .075, plain, n=10)
                cyl((e[0], e[1] - .01, e[2]), (e[0], e[1] + .03, e[2]), .016, red, n=6)
solid([(s * a, y, z) for s in both for a, y, z in ((.09, .27, 1.38), (.09, .07, 1.43), (.09, .27, 1.395), (.09, .07, 1.445))], glass, .003)
for s in both:
    fueldrum(s * .24, -.3, -.98, .34, .08, 'z')
net([(.55, 1.72, .75), (-.5, 1.76, .5), (.35, 1.86, -.25), (-.6, 1.66, -.4), (.5, 1.7, -.95), (-.2, 1.9, .55), (.2, 1.72, 1.15)], 5, .26, 5)
pennant(0, 0, Y + .66, -1.35, .95, .42)
# Doors of the bomb hold.
bone('bayL', (.18, -.345, 0), 'body')
box(.09, -.345, 0, .18, .02, .8, dark, .005)
bone('bayR', (-.18, -.345, 0), 'body')
box(-.09, -.345, 0, .18, .02, .8, dark, .005)
# Broadside guns on sponsons.
for s, side in ((1, 'L'), (-1, 'R')):
    bone('body')
    cyl((s * .4, .02, .1), (s * .62, .02, .1), .14, plain, .12, n=14)
    bone('side' + side, (s * .62, .02, .1), 'body')
    ball(s * .62, .02, .1, .15, .15, .15, green, 14, 8)
    bone('barrel2' if s > 0 else 'barrel3', (s * .62, .02, .18), 'side' + side, k=.12)
    for d in (-.05, .05):
        cyl((s * .62 + d, .02, .18), (s * .62 + d, .02, .72), .022, dark, n=8)
        cyl((s * .62 + d, .02, .7), (s * .62 + d, .02, .8), .032, dark, n=9)
bone('gun', (0, -.24, .98), 'body')
ball(0, -.25, .98, .16, .13, .16, dark, 12, 7)
for i, s in enumerate(both):
    bone(f'barrel{i}', (s * .07, -.26, 1.02), 'gun', k=.12)
    cyl((s * .07, -.26, 1.02), (s * .07, -.26, 1.56), .026, dark, n=8)
    cyl((s * .07, -.26, 1.54), (s * .07, -.26, 1.66), .036, dark, n=9)
# Four motors on outriggers push it along.
i = 0
for z, x in ((.55, 1.42), (-.95, 1.3)):
    for s in both:
        bone('body')
        c = (s * x, .5, z)
        cyl((s * .4, .22, z), (s * (x - .1), .47, z), .035, steel, n=7)
        cyl((s * .95, .8, z), (s * (x - .05), .56, z), .025, steel, n=6)
        skinned([(z + .32, c[0], .5, .05, .05), (z + .24, c[0], .5, .115, .115), (z - .1, c[0], .5, .13, .13), (z - .3, c[0], .5, .07, .07)], green, 14)
        cyl((c[0], .5, z + .33), (c[0], .5, z + .3), .08, dark, n=12)
        turned_ring = [[(c[0] + r * math.cos(TAU * j / 20), .5 + r * math.sin(TAU * j / 20), z - .36 + d) for j in range(20)] for r, d in ((.37, -.06), (.4, -.05), (.4, .05), (.37, .06), (.36, 0), (.37, -.06))]
        surface(turned_ring, red if z > 0 else plain, caps=False)
        for q in range(3):
            a = TAU * q / 3 + .5
            cyl((c[0], .5, z - .3), (c[0] + .37 * math.cos(a), .5 + .37 * math.sin(a), z - .36), .012, dark, n=5)
        bone(f'prop{i}', (c[0], .5, z - .36), 'body')
        ball(c[0], .5, z - .37, .045, .045, .07, dark, 9, 6)
        for q in range(4):
            with placed(c[0], .5, z - .36, roll=q * math.pi / 2):
                box(0, .19, 0, .075, .32, .012, wood, .002, yaw=.45)
        i += 1
finish('kc-leviathan', scale=1.1)
