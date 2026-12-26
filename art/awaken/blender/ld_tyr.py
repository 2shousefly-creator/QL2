"""Tyr, the tank hunter: a trim suit, one long launcher on the right shoulder
and a broad shield plate on the left."""
from ld_troops import *

skeleton((.05, -.085, .16), (-.03, -.085, -.075), [('round', (0, .95, 1.35), 'weapon')])
exotorso(wide=1.04, deep=1.02)
exoarms(thick=1.02, pad=.84)
exolegs(thick=1.0)
exohelmet(crest=False)
bone('head')
# One big optic across the visor and a low ridge over the shell.
cyl((-.034, 1.412, .1), (-.034, 1.412, .15), .037, black, .033, n=16, bevel=.005)
cyl((-.034, 1.412, .149), (-.034, 1.412, .153), .025, glowline, n=14)
solid([(s * a, y, z) for s in both for a, y, z in ((.026, 1.49, .085), (.024, 1.552, .02), (.022, 1.552, -.06), (.022, 1.47, -.125))], cobalt, .006)
bone('chest')
# A flat air pack that never rises above the shoulders.
solid([(s * a, y, z) for s in both for a, y, z in ((.1, .95, -.12), (.1, 1.17, -.12), (.085, .97, -.185), (.075, 1.14, -.18))], plate, .012)
box(0, 1.05, -.186, .09, .1, .012, black, .004)
box(0, 1.125, -.183, .08, .012, .012, glowline)
bone('upL')
armour(SHOULDER, ELBOW, [(-.42, .05), (-.26, .112), (.05, .13), (.5, .122), (.72, .1)], -1.15, 1.15, plate, .018, 8)
armour(SHOULDER, ELBOW, [(-.12, .146), (.42, .141)], -.62, .62, cobalt, .007, 5)
armour(SHOULDER, ELBOW, [(.52, .137), (.57, .136)], -.8, .8, glowline, .005, 5, bevel=0)

bone('weapon')
with placed(*GUN):
    y = .052
    # A single slender tube: white shroud, dark muzzle, flared exhaust.
    cyl((0, y, -.34), (0, y, .43), .047, plate, n=18, bevel=.004)
    cyl((0, y, .4), (0, y, .52), .054, black, .06, n=18, bevel=.006)
    cyl((0, y, .519), (0, y, .523), .05, hole, n=18)
    cyl((0, y, -.34), (0, y, -.4), .044, black, .036, n=16)
    cyl((0, y, -.4), (0, y, -.49), .036, black, .064, n=16)
    cyl((0, y, -.489), (0, y, -.493), .055, hole, n=16)
    for z, w in ((-.22, .07), (.2, .1)):
        cyl((0, y, z - w / 2), (0, y, z + w / 2), .0505, cobalt, n=18, bevel=.003)
    cyl((0, y, .29), (0, y, .305), .051, glowline, n=18)
    # Shoulder rest, sight on the inner side, two grips.
    solid([(a * .03, h, z) for a in both for h, z in ((.012, -.14), (.012, .02), (-.02, -.12), (-.02, -.02))], black, .008)
    box(.058, y + .052, .07, .045, .055, .12, black, .01)
    cyl((.058, y + .054, .13), (.058, y + .054, .136), .018, visor, n=10)
    box(.03, y + .035, .07, .03, .02, .05, frame_, .004)
    solid([(a * .013, h, z) for a in both for h, z in ((.012, -.03), (.012, .01), (-.095, -.045), (-.095, -.008))], black, .005)
    solid([(a * .013, h, z) for a in both for h, z in ((.012, .14), (.012, .175), (-.09, .14), (-.09, .172))], black, .005)
bone('round')
with placed(*GUN):
    cyl((0, .052, .47), (0, .052, .55), .036, plate, .034, n=14)
    cyl((0, .052, .55), (0, .052, .63), .034, cobalt, .005, n=14)
finish('ld-tyr', 768)
