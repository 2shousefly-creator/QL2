"""Lynx, the scout rifleman: shemagh, radio pack and a suppressed carbine.

The leg group hangs from the hip. The game draws it twice and swings it.
"""
from kit import *

cloth = material('cloth', 0x8a9058, .95, camo=0x626b42, camo_scale=9, grime=.35, noise_scale=16, dust=.2, dust_top=.5, occlusion=1.5, reach=.16)
trousers = material('trousers', 0xa3915f, .95, camo=0x6a6440, camo_scale=9, grime=.4, noise_scale=16, dust=.2, occlusion=1.5, reach=.16)
webbing = material('webbing', 0xb59d69, .95, grime=.5, noise_scale=14, dust=.15, occlusion=1.5, reach=.12)
skin = material('skin', 0xb57f58, .7, grime=.15, dust=0, occlusion=1.5, reach=.1)
scarf = material('scarf', 0xc23324, .95, grime=.45, noise_scale=22, dust=.05, occlusion=1.6, reach=.1)
helmet = material('helmet', 0x949a62, .7, wear=.5, camo=0x6f764b, camo_scale=8, dust=.2, reach=.12, edge=.01)
boot = material('boot', 0x4a3a2c, .85, dust=.3, dust_top=.3, reach=.1)
gun = material('gun', 0x2e3134, .42, wear=.7, dust=.05, reach=.08, edge=.007)
glass = material('goggle', 0x2c5a64, .1, dust=0, grime=.2)
both = (-1, 1)


def scout(rifle=True, arms=True, aerial=True):
    # Forward lean, bent knees and both hands on the weapon.
    organic([((-.075, .56, -.01), (.075, .56, -.01), .105, .105), ((0, .58, -.01), (0, .74, .01), .125, .115),
             ((0, .74, .01), (0, .93, .02), .12, .15), ((-.13, .955, .02), (.13, .955, .02), .085, .085)], cloth, .02, 520)
    if arms:
        organic([((-.215, .955, .02), (-.255, .775, .07), .066, .054), ((-.255, .775, .07), (-.12, .8, .3), .052, .042)], cloth, .015, 260)
        organic([((.215, .955, .02), (.235, .79, .17), .066, .054), ((.235, .79, .17), (.04, .85, .5), .052, .042)], cloth, .015, 260)
        ball(-.1, .81, .33, .044, .05, .05, boot, 8, 5)
        ball(.02, .85, .53, .044, .044, .055, boot, 8, 5)
    # Plate carrier with magazines, a drop pouch and shoulder straps.
    solid([(s * w, y, z) for s in both for w, y, z in ((.125, .72, .125), (.13, .93, .14), (.115, .72, .165), (.12, .92, .185),
                                                       (.125, .72, -.11), (.13, .95, -.12))], webbing, .02)
    for i in (-1, 0, 1):
        box(i * .08, .765, .178, .066, .12, .05, webbing, .01)
    for s in both:
        box(s * .1, .985, .03, .055, .03, .24, webbing, .008)
        box(s * .16, .62, .04, .07, .11, .1, webbing, .014)
        ball(s * .222, .975, .02, .085, .06, .1, scarf, 10, 5, -.2)
    box(0, .6, .115, .1, .05, .03, boot)
    # Radio pack, bed roll and whip aerial.
    box(0, .87, -.215, .27, .3, .17, webbing, .035, pitch=-.06)
    box(0, .8, -.315, .19, .14, .06, webbing, .02)
    cyl((-.17, 1.055, -.2), (.17, 1.055, -.2), .07, scarf, n=10, bevel=.012)
    for s in both:
        cyl((s * .1, 1.055, -.2), (s * .125, 1.055, -.2), .075, boot, n=10)
    if aerial:
        cyl((-.12, .98, -.27), (-.13, 1.62, -.33), .008, gun, .004, n=4)
    # Head: wrapped scarf, goggles and a covered helmet.
    cyl((0, .98, .02), (0, 1.09, .03), .062, skin, n=8)
    organic([((-.08, 1.03, .03), (.08, 1.03, .03), .068, .068), ((0, 1.035, .06), (0, 1.0, .1), .075, .045),
             ((.05, 1.04, -.03), (.07, .93, -.12), .05, .03)], scarf, .014, 260)
    ball(0, 1.17, .03, .092, .115, .105, skin, 12, 8)
    ball(0, 1.12, .075, .078, .062, .062, scarf, 10, 6)
    ball(0, 1.195, .015, .132, .135, .15, helmet, 14, 7, -.12)
    solid([(s * .1, 1.215, .14) for s in both] + [(s * .075, 1.2, .185) for s in both] + [(s * .1, 1.235, .12) for s in both], helmet, .004)
    cyl((0, 1.215, .012), (0, 1.252, .012), .142, scarf, .136, n=14)
    # A signal stripe over the crown shows the army from the air.
    surface([[(x, 1.195 + .143 * math.sin(a), .015 - .158 * math.cos(a)) for a in (.25 + i * .33 for i in range(9))] for x in (-.034, .034)], scarf, closed=False, caps=False)
    box(0, 1.262, .125, .13, .055, .05, glass, .014, pitch=-.5)
    for s in both:
        ball(s * .126, 1.15, .02, .028, .045, .042, gun, 8, 5)
    if not rifle:
        return
    # Carbine: receiver, stock, magazine, optic, grip and suppressor.
    x, y = -.045, .885
    box(x, y, .29, .045, .075, .27, gun, .008)
    box(x, y - .012, .075, .038, .085, .17, webbing, .012)
    box(x, y - .095, .345, .032, .13, .055, gun, .006, pitch=.22)
    box(x, y - .06, .225, .034, .08, .04, gun, .005, pitch=-.3)
    box(x, y + .006, .52, .052, .056, .22, webbing, .008)
    cyl((x, y + .008, .62), (x, y + .008, .76), .014, gun, n=8)
    cyl((x, y + .008, .75), (x, y + .008, .95), .027, gun, n=10)
    cyl((x, y + .075, .24), (x, y + .075, .37), .028, gun, n=10)
    cyl((x, y + .075, .37), (x, y + .075, .376), .022, glass, n=10)
    box(x, y + .045, .3, .02, .03, .08, gun)


def legs():
    group('leg')
    organic([((0, .01, 0), (0, -.22, .055), .098, .072), ((0, -.22, .055), (0, -.44, -.015), .07, .052)], trousers, .016, 420)
    box(0, -.215, .118, .1, .1, .04, webbing, .02)
    organic([((0, -.42, -.02), (0, -.5, -.005), .058, .055), ((0, -.505, -.02), (0, -.512, .105), .05, .042)], boot, .014, 220)
    box(0, -.54, .035, .092, .03, .215, boot, .008)


def finish(name, yaw=.55):
    stretch('body', 1.34, 1.1, 1.34)
    stretch('leg', 1.3, 1, 1.3)
    models = bake(name, 512, 60)
    portrait(name, models, place=[('leg', -.105, .57, .02), ('leg', .105, .57, .02)], yaw=yaw, pitch=.2)


if __name__ == '__main__':
    group('body')
    scout()
    legs()
    finish('kc-lynx')
