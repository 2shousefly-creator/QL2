"""Heimdall, the six-wheeled fortress carrier with a flame projector."""
from federation import *

if __name__ == '__main__':
    group('body')
    box(0, .34, 0, .86, .26, 1.78, dark, .03)
    # One-piece ceramic hull, wedge nose and high shoulders.
    solid([(s * x, y, z) for s in both for x, y, z in ((.42, .3, .96), (.46, .26, -.94), (.62, .52, .86), (.68, .54, -.98), (.5, .84, .34), (.54, .88, -.9), (.36, .56, 1.04), (.5, .86, -.98))], white, .03)
    solid([(s * x, y, z) for s in both for x, y, z in ((.34, .83, .44), (.42, .665, .8), (.34, .87, .4), (.42, .7, .82))], glass, .008)
    box(0, .775, .62, .035, .02, .42, white, pitch=.42)
    for s in both:
        for z in (-.68, 0, .66):
            cyl((s * .5, .275, z), (s * .8, .275, z), .275, rubber, n=16, bevel=.04)
            cyl((s * .78, .275, z), (s * .815, .275, z), .165, white, .13, n=10)
            cyl((s * .81, .275, z), (s * .83, .275, z), .055, blue, n=8)
            for k in range(10):
                a = k * TAU / 10
                box(s * .65, .275 + .27 * math.cos(a), z + .27 * math.sin(a), .29, .03, .055, rubber, pitch=a)
        # Angled skirt above the wheels with a cobalt band.
        solid([(s * x, y, z) for x, y in ((.6, .56), (.83, .5), (.82, .58), (.62, .78)) for z in (-1.0, .84)] + [(s * .56, .52, 1.0), (s * .72, .5, 1.0)], white, .02)
        solid([(s * x, y, z) for x, y in ((.835, .515), (.845, .515), (.828, .575), (.84, .575)) for z in (-.95, .8)], blue)
        for z in (-.5, .1):
            solid([(s * x, y, z + d) for x, y in ((.79, .615), (.68, .73), (.8, .63), (.69, .75)) for d in (-.2, .2)], blue if z > 0 else graphite, .006)
        box(s * .5, .6, .985, .2, .055, .04, lamp, .01)
        box(s * .5, .52, 1.0, .22, .07, .04, dark, .01)
        box(s * .56, .62, -1.0, .16, .07, .03, ember)
        cyl((s * .4, .92, -.9), (s * .4, .98, -.55), .07, dark, n=9)
        wire([(s * .3, .46, 1.0), (s * .3, .4, 1.06)], .025, steel, 5)
    box(0, .57, -1.0, .56, .44, .05, white, .02)
    box(0, .6, -1.03, .42, .3, .02, graphite, .008)
    box(0, .9, -.72, .52, .035, .3, dark, .008)
    for i in range(5):
        box(0, .92, -.84 + i * .06, .46, .02, .028, steel, pitch=.5)
    cyl((0, .86, -.06), (0, .92, -.06), .42, dark, n=20)

    group('part')
    # Low faceted turret: twin guns outside, flame projector in the middle.
    octa(0, -.08, .42, .44, .16, .92, 1.1, white, .8, .02)
    solid([(s * x, y, z) for s in both for x, y, z in ((.18, .94, .42), (.28, .94, .3), (.16, 1.1, .3), (.22, 1.08, .2))], graphite, .012)
    for s in both:
        solid([(s * x, y, z) for x, y, z in ((.4, .95, .24), (.5, .97, .2), (.5, .97, -.34), (.38, .95, -.38), (.36, 1.1, .12), (.44, 1.1, .1), (.44, 1.1, -.3), (.34, 1.1, -.32))], blue, .012)
        box(s * .24, .985, .42, .1, .1, .24, dark, .012)
        cyl((s * .24, .99, .52), (s * .24, .995, .92), .026, steel, n=8)
        cyl((s * .24, .995, .88), (s * .24, .996, 1.0), .042, dark, n=8)
        cyl((s * .26, 1.02, -.44), (s * .26, 1.02, -.6), .085, yellow, n=10, bevel=.015)
    cyl((0, .97, .36), (0, .97, .66), .065, graphite, n=10)
    cyl((0, .97, .64), (0, .97, .76), .085, dark, .07, n=10)
    cyl((0, .97, .755), (0, .97, .768), .055, ember, n=10)
    # Watchman's eye: a tall sensor drum, which gives Heimdall its name.
    cyl((-.12, 1.1, -.2), (-.12, 1.2, -.2), .15, graphite, .13, n=14)
    cyl((-.12, 1.2, -.2), (-.12, 1.32, -.2), .135, white, n=14, bevel=.015)
    cyl((-.12, 1.235, -.2), (-.12, 1.285, -.2), .139, cyan, n=14)
    cyl((-.12, 1.32, -.2), (-.12, 1.35, -.2), .09, blue, .06, n=12)
    cyl((.17, 1.1, -.12), (.17, 1.13, -.12), .11, white, n=12, bevel=.01)
    cyl((.17, 1.13, -.12), (.17, 1.14, -.12), .07, graphite, n=10)
    cyl((.32, 1.05, -.36), (.34, 1.75, -.44), .009, dark, .004, n=4)
    models = bake('ld-heimdall', 1024)
    portrait('ld-heimdall', models, yaw=.62, pitch=.4)
