"""Scorpion, the anti-tank soldier. The launcher and its spare rounds arch
over the back like a sting."""
from kc_lynx import *

tube = material('tube', 0x6f7647, .6, wear=.6, dust=.2, reach=.12, edge=.008)
warhead = material('warhead', 0xd23a24, .5, wear=.4, dust=.05, reach=.1, edge=.007)
brass = material('brass', 0xd0a247, .4, wear=.5, dust=.05, reach=.1)

if __name__ == '__main__':
    group('body')
    scout(rifle=False, arms=False, aerial=False)
    # Right arm holds the grip, left hand steadies the front of the tube.
    organic([((-.215, .955, .02), (-.3, .85, .16), .068, .056), ((-.3, .85, .16), (-.2, .98, .34), .054, .044)], cloth, .015, 260)
    organic([((.215, .955, .02), (.24, .82, .2), .068, .056), ((.24, .82, .2), (-.08, 1.0, .5), .054, .042)], cloth, .015, 260)
    ball(-.19, 1.0, .36, .05, .05, .05, boot, 8, 5)
    ball(-.1, 1.02, .52, .048, .046, .055, boot, 8, 5)
    # Recoilless launcher with a loaded over-calibre round.
    x, y = -.18, 1.11
    cyl((x, y, -.58), (x, y, .5), .068, tube, n=14)
    cyl((x, y, -.74), (x, y, -.56), .105, tube, .07, n=14)
    cyl((x, y, -.75), (x, y, -.735), .085, boot, n=12)
    for z in (-.36, -.02, .4):
        cyl((x, y, z - .02), (x, y, z + .02), .078, gun, n=14)
    cyl((x, y, .5), (x, y, .56), .058, brass, .1, n=14)
    cyl((x, y, .56), (x, y, .66), .1, warhead, n=14)
    cyl((x, y, .66), (x, y, .86), .1, warhead, .022, n=14)
    cyl((x, y, .86), (x, y, .92), .022, brass, .01, n=8)
    box(x, y - .11, .3, .036, .14, .06, gun, .008, pitch=-.2)
    box(x, y - .1, .06, .04, .1, .16, webbing, .014)
    box(x - .1, y + .05, .22, .06, .09, .2, gun, .012)
    cyl((x - .1, y + .06, .32), (x - .1, y + .06, .33), .032, glass, n=9)
    # Spare rounds stand in an open rack behind the shoulders.
    for i, dx in enumerate((-.08, .06, .19)):
        lean = .1 + i * .07
        with placed(dx, .92, -.33, pitch=lean, roll=-(i - 1) * .16):
            cyl((0, -.1, 0), (0, .3, 0), .042, tube, n=9)
            cyl((0, .3, 0), (0, .36, 0), .07, warhead, n=10)
            cyl((0, .36, 0), (0, .52, 0), .07, warhead, .012, n=10)
    box(.05, .9, -.3, .36, .06, .16, webbing, .014)
    legs()
    finish('kc-scorpion', yaw=.62)
