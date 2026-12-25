"""Owl, the sniper: a shaggy ghillie cape and a very long rifle."""
from kc_lynx import *

moss = material('moss', 0x6d7a3c, .97, camo=0x8d8450, camo_scale=7, grime=.7, noise_scale=18, dust=.1, occlusion=1.7, reach=.14)
straw = material('straw', 0xa3955c, .97, grime=.7, noise_scale=20, dust=.1, occlusion=1.6, reach=.12)
wrap = material('wrap', 0x7d7449, .95, grime=.7, noise_scale=20, dust=.05, reach=.08)

if __name__ == '__main__':
    group('body')
    scout(rifle=False, arms=False, aerial=False)
    organic([((-.215, .955, .02), (-.29, .8, .1), .072, .06), ((-.29, .8, .1), (-.19, .9, .3), .056, .046)], cloth, .015, 240)
    organic([((.215, .955, .02), (.2, .8, .24), .072, .06), ((.2, .8, .24), (-.1, .9, .56), .056, .044)], cloth, .015, 260)
    ball(-.18, .92, .32, .048, .05, .05, boot, 8, 5)
    ball(-.13, .92, .58, .048, .046, .055, boot, 8, 5)
    # Hood and shoulders vanish under rows of torn burlap.
    rng = np.random.default_rng(11)
    for (y, r, n, drop) in ((1.27, .13, 11, .15), (1.17, .17, 13, .17), (1.05, .25, 16, .2), (.93, .28, 17, .24), (.8, .27, 16, .24)):
        for i in range(n):
            a = TAU * (i + rng.uniform(-.3, .3)) / n
            if y > 1.1 and abs(math.atan2(math.sin(a), math.cos(a))) < .75:
                continue
            if y < 1.1 and abs(math.atan2(math.sin(a), math.cos(a))) < 1.0:
                continue
            q, w, d = r * rng.uniform(.94, 1.06), rng.uniform(.045, .075), drop * rng.uniform(.8, 1.25)
            u, v = math.sin(a), math.cos(a)
            flare = rng.uniform(.03, .09)
            top = (u * q * .82, y, v * q * .82 - .01)
            low = (u * (q + flare), y - d, v * (q + flare) - .01)
            solid([(top[0] + v * w * k, top[1] + j, top[2] - u * w * k) for k in both for j in (0, .025)] +
                  [(low[0] + v * w * .35 * k, low[1], low[2] - u * w * .35 * k) for k in both], moss if rng.random() < .62 else straw)
    ball(0, 1.268, -.045, .15, .125, .165, moss, 12, 6, -.05)
    for s in both:
        solid([(s * a, y, z) for a, y, z in ((.05, 1.36, .02), (.11, 1.33, .02), (.13, 1.47, -.02), (.07, 1.33, -.06))], straw)
    # Bolt-action rifle, scope and suppressor, wrapped against glint.
    x, y = -.175, .97
    box(x, y, .22, .05, .08, .4, wrap, .012)
    solid([(x + s * .022, y + h, z) for s in both for h, z in ((.03, .03), (-.1, -.2), (.03, -.2), (-.04, .03))], wrap, .008)
    box(x, y - .08, .26, .036, .1, .1, gun, .006)
    cyl((x, y + .01, .4), (x, y + .01, 1.02), .02, gun, n=9)
    for z in (.5, .66, .82):
        cyl((x, y + .01, z), (x, y + .01, z + .07), .028, wrap, n=8)
    cyl((x, y + .01, 1.0), (x, y + .01, 1.28), .037, gun, n=10)
    cyl((x, y + .095, .1), (x, y + .095, .44), .03, gun, n=10)
    for z, r in ((.06, .042), (.42, .046)):
        cyl((x, y + .095, z), (x, y + .095, z + .07), r, gun, n=10)
    cyl((x, y + .095, .49), (x, y + .095, .496), .037, glass, n=10)
    for s in both:
        cyl((x, y - .01, .78), (x + s * .1, y - .15, .84), .011, gun, n=5)
    legs()
    finish('kc-owl', yaw=.62)
