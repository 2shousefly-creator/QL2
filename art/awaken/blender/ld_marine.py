"""Marine: pale desert cloth under a white helmet, a cobalt pack, a plate
carrier full of magazines and the new rifle with its square smart sight."""
from ld_troops import *

sand = material('sandcloth', 0xd8c69c, .95, camo=0xa98f66, camo2=0xeadfc2, camo_scale=11, grime=.25, dust=.12, dust_top=.2, noise_scale=16, occlusion=1.5, reach=.14)
shell = material('helmetwhite', 0xeef2f5, .5, wear=.3, bare=0xa9a08a, grime=.2, dust=.08, noise_scale=14, reach=.08)
bluebag = material('bluebag', 0x2a63c4, .9, grime=.3, dust=.1, noise_scale=20, occlusion=1.4, reach=.1)
skeleton((.028, -.03, .2), (-.02, -.055, -.085))
torso(sand, wide=1.08, deep=1.04)
arms(sand, kit_, cuff=kit_, thick=1.08)
legs(sand, suede, tyresole, pad=kit_, thick=1.06, gaiter=suede)
head(fair)
highcut(shell, 2, visor)
platecarrier(kit_, wide=1.05)
assaultpack(bluebag, h=.32, w=.27, d=.14)
bone('chest')
box(.1, 1.17, .125, .05, .07, .034, black, .006)
cyl((.112, 1.2, .12), (.118, 1.4, .06), .005, black, .003, n=5)
for s in (1, -1):
    shoulderpatch(side=s)
bone('hips')
waistbelt(kit_, black)
pouch(.14, .82, -.03, .07, .1, .06, kit_, yaw=1.6)
pouch(-.14, .82, -.04, .06, .1, .06, kit_, yaw=-1.6)
pouch(.06, .815, -.12, .08, .08, .05, kit_, yaw=3)
bone('thR')
box(-.17, .62, .0, .034, .15, .07, black, .008, roll=-.04)
bone('weapon')
with placed(*GUN, scale=1.14):
    # XM7: tan receiver and guard over black, side-folding stock.
    solid([(a * .018, y, z) for a in both for y, z in ((.012, -.08), (.06, -.08), (.068, -.06), (.068, .12), (.058, .15), (.012, .15))], tan_, .004)
    solid([(a * .021, y, z) for a in both for y, z in ((.016, .15), (.066, .15), (.062, .34), (.02, .34))], tan_, .005)
    for i in range(15):
        box(0, .073, -.06 + i * .028, .02, .008, .015, black)
    for s in both:
        for i in range(5):
            box(s * .0225, .042, .175 + i * .032, .006, .018, .02, black)
    solid([(a * .013, y, z) for a in both for y, z in ((.014, -.04), (.014, .004), (-.075, -.064), (-.075, -.026))], black, .005)
    solid([(a * .0135, y, z) for a in both for y, z in ((.012, .035), (.012, .095), (-.115, .06), (-.115, .118))], black, .004)
    box(0, .045, -.13, .016, .022, .12, black, .004)
    solid([(a * .016, y, z) for a in both for y, z in ((.066, -.18), (.066, -.29), (-.03, -.285), (.012, -.18), (-.03, -.26))], tan_, .006)
    # Short suppressor.
    cyl((0, .04, .33), (0, .04, .38), .012, black, n=9)
    cyl((0, .04, .37), (0, .04, .52), .0235, black, n=14, bevel=.004)
    for z in (.4, .44, .48):
        cyl((0, .04, z), (0, .04, z + .008), .025, frame_, n=14)
    cyl((0, .04, .519), (0, .04, .522), .009, hole, n=8)
    # The smart sight: a big square box with a lit lens.
    solid([(a * .031, y, z) for a in both for y, z in ((.084, -.06), (.084, .1), (.15, -.045), (.16, .02), (.156, .09))], black, .007)
    box(0, .122, .098, .046, .046, .014, frame_, .004)
    box(0, .122, .106, .036, .034, .004, glowline)
    box(0, .118, -.058, .034, .03, .012, visor, .003)
    box(.036, .12, .02, .014, .03, .06, black, .003)
    solid([(a * .012, y, z) for a in both for y, z in ((.016, .22), (.016, .25), (-.06, .235), (-.06, .262))], black, .005)
finish('ld-marine', 768)
