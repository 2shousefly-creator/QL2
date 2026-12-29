"""Rifleman: green and brown camouflage, a green cork sun helmet with
a sprig of leaves, a chest rig and the short black STV-380 rifle."""
from kc_troops import *

rig = material('rig', 0x4c5433, .95, grime=.4, dust=.2, noise_scale=20, occlusion=1.5, reach=.08)
shoe = material('canvasshoe', 0x3f4a2b, .95, grime=.5, dust=.45, dust_top=.4, noise_scale=16, reach=.08)
field = material('fieldcloth', 0x7d9440, .95, camo=0x5f6b2c, camo2=0x94813f, camo_scale=8, grime=.35, dust=.2, dust_top=.3, noise_scale=16, occlusion=1.5, reach=.14)
cork = material('helmetcloth', 0x7f8d45, .92, grime=.35, dust=.08, noise_scale=16, occlusion=1.4, reach=.08)
hatband = material('hatband', 0x3f4a26, .95, grime=.3, dust=.1, noise_scale=20, occlusion=1.4, reach=.05)
gun = material('gunblack', 0x1d1f21, .48, wear=.5, bare=0x74797c, dust=.1, edge=.005, reach=.06, noise_scale=20)
skeleton((.028, -.035, .2), (-.02, -.055, -.085))
torso(field)
arms(field, skin, bare=skin)
legs(field, shoe, sole, gaiter=shoe)
head()
pith(band=hatband, mat=cork)
leaves(0, 1.47, -.006, [(.075, .045, -.075), (-.05, .05, -.1)], leaf, .06, 4)
bone('chest')
# Shemagh, armoured vest and three magazines on the chest.
neckerchief(scarf, tail=False)
harness(rig)
box(0, 1.03, .112, .215, .2, .03, rig, .012)
box(0, 1.05, -.112, .225, .24, .028, rig, .012)
for i, x in enumerate((-.074, 0, .074)):
    with placed(x, .975, .14, x * 1.6):
        box(0, 0, 0, .062, .13, .042, rig, .008)
        for h in (.0, .035):
            box(0, h + .035, 0, .05, .05, .03, gun, .004)
        box(0, -.005, .024, .012, .1, .006, leather)
for s in both:
    pouch(s * .137, .98, .08, .045, .09, .055, rig, yaw=s * .9)
box(-.062, 1.12, .134, .055, .06, .03, gun, .005)
cyl((-.078, 1.14, .134), (-.078, 1.24, .125), .005, gun, .003, n=5)
rucksack(rig, h=.25, w=.2, d=.1)
leaves(0, 1.1, -.16, [(.09, .12, -.03), (-.1, .1, -.02), (.02, .13, -.05)], leaf, .1, 14)
armband(side=1)
armband(side=-1)
bone('hips')
waistbelt(rig, gilt)
canteen(-.135, .82, -.04, 1.35)
pouch(.13, .815, -.05, .07, .09, .045, rig, yaw=1.7)
pineapple(.115, .845, .055)
pineapple(-.115, .845, .055)
box(-.06, .8, -.125, .05, .16, .03, leather, .008)
bone('weapon')
with placed(*GUN, scale=1.12):
    # Receiver with a rail from end to end, polymer guard with side rails.
    solid([(a * .018, y, z) for a in both for y, z in ((.01, -.075), (.058, -.075), (.068, -.055), (.068, .11), (.056, .165), (.012, .165))], gun, .004)
    for i in range(13):
        box(0, .076, -.05 + i * .029, .02, .009, .016, gun)
    solid([(a * .014, y, z) for a in both for y, z in ((.015, -.035), (.015, .01), (-.075, -.06), (-.075, -.022))], gun, .005)
    # Folding stock: two struts and a butt pad.
    for y in (.052, .012):
        box(0, y, -.17, .014, .014, .19, gun, .002, pitch=0)
    solid([(a * .015, y, z) for a in both for y, z in ((.066, -.25), (.066, -.275), (-.045, -.262), (-.045, -.29))], gun, .004)
    for i in range(5):
        with placed(0, -.012 - i * .036, .092 + i * i * .0052, pitch=.1 + i * .15):
            box(0, 0, 0, .025, .046, .056 - i * .002, gun, .003)
    solid([(a * .021, y, z) for a in both for y, z in ((.014, .165), (.066, .165), (.062, .325), (.018, .325))], gun, .005)
    for s in both:
        for i in range(5):
            box(s * .023, .04, .185 + i * .029, .008, .02, .016, gunmetal)
    cyl((0, .038, .32), (0, .038, .42), .0095, gun, n=8)
    box(0, .062, .345, .016, .036, .022, gun, .003)
    cyl((0, .038, .41), (0, .038, .47), .0145, gun, n=9)
    for i in range(3):
        cyl((0, .038, .422 + i * .015), (0, .038, .427 + i * .015), .0155, gunmetal, n=9)
    cyl((0, .038, .469), (0, .038, .472), .007, hole, n=7)
    # Red dot sight and a strip of red cloth on the sling.
    box(0, .1, .02, .03, .034, .05, gun, .005)
    cyl((0, .102, .046), (0, .102, .049), .011, signal, n=9)
    wire([(.015, .02, -.24), (.05, -.05, -.1), (.055, -.06, .12), (.022, .02, .28)], .006, rig, 4)
finish('kc-rifleman', 768)
