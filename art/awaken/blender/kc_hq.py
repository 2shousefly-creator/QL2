"""Kháng Chiến headquarters: a dug-in concrete bunker under a radar tower.

The radar is the `part` group and spins about the origin, so the tower is
centred there. Groups tier2..tier5 are bolted on as the HQ is upgraded.
"""
from yard import *

if __name__ == '__main__':
    group('body')
    solid([(s * x, y, z) for s in both for x, z in ((2.93, -2.4), (2.4, -2.93), (2.93, 2.4), (2.4, 2.93)) for y in (0, .1)], slab, .03)
    # Battered ground floor with buttresses and a recessed blast door.
    solid([(s * 2.35, .08, z) for s in both for z in (-2.35, 1.6)] + [(s * 2.05, 1.5, z) for s in both for z in (-2.1, 1.3)], concrete, .05)
    solid([(s * 2.14, 1.47, z) for s in both for z in (-2.2, 1.4)] + [(s * 2.14, 1.66, z) for s in both for z in (-2.2, 1.4)], concrete, .03)
    for s in both:
        for z in (-1.7, -.55, .6):
            solid([(s * x, y, z + d) for d in (-.14, .14) for x, y in ((2.2, .08), (2.66, .08), (2.08, 1.42), (2.18, 1.42))], concrete, .025)
        solid([(s * x, y, z) for x in (.82, 1.2) for y, z in ((.08, 1.5), (.08, 2.32), (1.5, 1.35), (1.42, 1.72))], concrete, .03)
        box(s * 1.62, .95, 1.55, .46, .13, .1, hole, pitch=-.2)
        box(s * 1.62, 1.045, 1.6, .56, .05, .16, concrete, .01)
        floodlight(s * 1.0, 1.62, 1.72)
    box(0, .72, 1.5, 1.66, 1.3, .2, hole)
    for s in both:
        box(s * .41, .69, 1.62, .79, 1.2, .1, panels, .02)
        box(s * .41, .69, 1.68, .55, .12, .04, steel, .01)
    box(0, 1.52, 1.58, 2.5, .2, .42, red, .03)
    box(0, 1.35, 1.75, 1.7, .08, .05, hazard)
    solid([(s * .85, y, z) for s in both for y, z in ((.08, 1.65), (.2, 1.7), (.09, 2.75))], asphalt, .01)
    for i in range(5):
        box(0, .1, 2.0 + i * .19, 1.55, .035, .07, hazard)
    # Armoured operations deck.
    solid([(s * 1.62, 1.62, z) for s in both for z in (-1.75, .95)] + [(s * 1.42, 2.62, z) for s in both for z in (-1.55, .7)], panels, .045)
    for i in range(5):
        box(-1.04 + i * .52, 2.18, .855, .42, .3, .05, window, pitch=-.24)
    box(0, 2.4, .82, 2.75, .06, .16, plain, .01, pitch=-.24)
    box(0, 1.96, .92, 2.75, .05, .08, plain, .01)
    for s in both:
        for i in range(3):
            box(s * 1.545, 2.18, -1.1 + i * .62, .05, .3, .44, window, roll=s * .2)
        box(s * 1.62, 1.78, -.4, .1, .22, 1.7, red, .02)
    box(0, 2.66, -.42, 3.0, .1, 2.42, concrete, .02)
    railing([(-1.42, 2.7, .7), (-1.42, 2.7, -1.55), (1.42, 2.7, -1.55), (1.42, 2.7, .7)])
    # Tower: glazed command post and a red crown.
    solid([(s * .92, 2.7, z) for s in both for z in (-.92, .86)] + [(s * .82, 3.3, z) for s in both for z in (-.82, .76)], concrete, .03)
    solid([(s * .84, 3.28, z) for s in both for z in (-.84, .78)] + [(s * 1.06, 3.74, z) for s in both for z in (-1.06, 1.0)], window)
    for k in range(4):
        with placed(yaw=k * math.pi / 2, z=0):
            for i in (-1, -.33, .33, 1):
                solid([(x + i * (.8 if y < 3.5 else 1.0), y, zz) for x in (-.035, .035) for y, zz in ((3.28, .8), (3.28, .86), (3.74, 1.0), (3.74, 1.08))], plain)
    solid([(s * a, y, t * b) for s in both for t in both for a, b, y in ((1.14, 1.14, 3.74), (1.14, 1.14, 3.86), (.95, .95, 3.95))], red, .03)
    cyl((0, 3.9, 0), (0, 4.2, 0), .34, steel, .22, n=14)
    # Standing seams, a hatch and a vent keep the red roof from reading flat.
    for i in (-2, -1, 1, 2):
        box(i * .36, 3.955, 0, .035, .03, 1.86, red)
    box(-.6, 3.99, -.5, .36, .07, .36, steel, .015)
    box(.62, 4.02, -.42, .3, .14, .42, plain, .015)
    for i in range(4):
        box(.62, 4.1, -.56 + i * .09, .24, .015, .04, dark)
    for s in both:
        floodlight(s * .8, 3.98, 1.0, s * .3)
    # Roof plant, comms, rear mast and conduits, visible from both sides.
    fan(-1.02, 2.7, -.95, .2)
    dish(1.08, 3.1, -.98, .42, yaw=.7, pitch=.75)
    box(1.78, 1.76, -1.5, .5, .22, .8, plain, .02)
    fan(1.78, 1.86, -1.68, .15)
    box(-1.8, 1.8, -1.35, .42, .3, .9, plain, .02)
    for x, h in ((-1.86, 4.4), (1.92, 3.7)):
        cyl((x, 1.6, -1.95), (x, h, -1.95), .028, dark, .012, n=6)
        for k in range(3):
            box(x, h - .2 - k * .34, -1.95, .42 - k * .06, .02, .02, steel)
    ladder(.62, -2.18, .1, 1.66)
    box(-.7, .62, -2.36, .74, 1.1, .1, panels, .02, pitch=.17)
    for s in both:
        wire([(s * 1.5, .1, -2.42), (s * 1.42, 1.0, -2.3), (s * 1.36, 1.7, -2.16), (s * 1.3, 1.72, -1.7)], .04, dark, 6)
    # Yard clutter: sandbagged approach, generator, fuel and a camouflage net.
    sandbags([(-2.7, 1.55), (-2.62, 2.55), (-1.35, 2.62)], 3, seed=4)
    sandbags([(1.35, 2.62), (2.62, 2.55), (2.7, 1.55)], 3, seed=9)
    crate(-1.95, .1, 2.02, .52, .36, .38, .12)
    crate(-1.9, .46, 2.0, .36, .26, .3, -.2, canvas)
    for i, m in enumerate((red, plain, rust)):
        barrel(1.72 + (i % 2) * .3, .1, 1.94 + (i // 2) * .3, m)
    banner(-1.62, 1.42, 1.62, .5, .74)
    group('part')
    # Lattice radar with a counterweight.
    cyl((0, 4.18, 0), (0, 4.42, 0), .15, dark, n=12)
    box(0, 4.46, 0, .5, .12, .3, steel, .02)
    cloth_sheet([[(1.12 * t, 4.92 + v * .4, .18 - .3 * (1 - t * t)) for t in np.linspace(-1, 1, 9)] for v in (-1, 0, 1)], panels_plain, (0, 0, -.05))
    for t in np.linspace(-1, 1, 7):
        z = .2 - .3 * (1 - t * t)
        box(1.12 * t, 4.92, z, .035, .84, .035, dark)
    for v in (-1, 0, 1):
        wire([(1.12 * t, 4.92 + v * .4, .2 - .3 * (1 - t * t)) for t in np.linspace(-1, 1, 7)], .022, dark, 4)
    wire([(0, 4.5, .05), (0, 4.62, .55)], .028, steel, 5)
    box(0, 4.66, .58, .16, .12, .1, red, .01)
    for s in both:
        wire([(s * .16, 4.5, -.05), (s * .6, 4.8, -.02)], .026, steel, 5)
    box(0, 4.52, -.34, .34, .22, .24, red, .02)

    group('tier2')
    # Bolt-on armour, roof bags and a second generator.
    for s in both:
        solid([(s * x, y, z) for x, y in ((2.5, .1), (2.72, .1), (2.24, 1.5), (2.4, 1.5)) for z in (.95, 1.75)], panels, .02)
        solid([(s * x, y, z) for x, y in ((2.5, .1), (2.72, .1), (2.24, 1.5), (2.4, 1.5)) for z in (-1.35, -.95)], panels, .02)
        with placed(0, 1.66, 0):
            sandbags([(s * 1.98, 1.26), (s * 1.98, .1)], 2, .85, seed=2)
    group('tier3')
    # Tall lattice relay mast at the rear.
    for a, b in ((-.17, -.17), (.17, -.17), (.17, .17), (-.17, .17)):
        cyl((-2.35 + a, .1, -2.4 + b), (-2.35 + a * .35, 4.9, -2.4 + b * .35), .026, steel, n=4)
    for k in range(9):
        y = .4 + k * .5
        q = .17 * (1 - .65 * y / 4.9)
        for t in both:
            wire([(-2.35 - q, y, -2.4 + t * q), (-2.35 + q, y + .4, -2.4 + t * q)], .013, steel, 4)
            wire([(-2.35 + t * q, y, -2.4 - q), (-2.35 + t * q, y + .4, -2.4 + q)], .013, steel, 4)
    dish(-2.35, 4.2, -2.15, .36, yaw=-.4, pitch=.15)
    dish(-2.12, 3.45, -2.4, .28, yaw=1.2, pitch=.15)
    box(-2.35, 5.0, -2.4, .1, .16, .1, KC.amber())
    group('tier4')
    # Four corner bastions with firing slits.
    for s in both:
        for z in (-2.35, 2.3):
            cyl((s * 2.42, .08, z), (s * 2.42, 2.15, z), .5, concrete, .43, n=12, bevel=.03)
            cyl((s * 2.42, 2.12, z), (s * 2.42, 2.3, z), .52, panels, n=12, bevel=.02)
            cyl((s * 2.42, 1.72, z), (s * 2.42, 1.86, z), .452, hole, n=12)
            cyl((s * 2.42, 2.3, z), (s * 2.42, 2.36, z), .36, red, .3, n=12)
    group('tier5')
    # Steel crown on the tower, long banners and a forest of aerials.
    for s in both:
        for t in both:
            solid([(s * x, y, t * z) for x, z in ((1.02, 1.02), (1.3, .7), (.7, 1.3), (1.2, 1.2)) for y in (3.1, 4.25)], panels, .03)
            box(s * 1.06, 4.32, t * 1.06, .2, .16, .2, lamp)
        banner(s * .52, 3.2, 1.02, .56, 1.3)
        cyl((s * .72, 3.9, -.72), (s * .78, 5.9, -.8), .02, dark, .008, n=5)
        solid([(s * x, y, z) for x in (1.45, 1.75) for y, z in ((1.6, -1.7), (1.6, .9), (2.75, -1.5), (2.75, .65))], panels, .03)
    models = bake('kc-hq', 1024)
    portrait('kc-hq', models, yaw=.55, pitch=.55)
