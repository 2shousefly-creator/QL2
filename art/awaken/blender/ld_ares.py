"""Ares, the line infantry: a sealed suit and a compact pulse rifle."""
from ld_troops import *

skeleton((.03, -.02, .2), (-.02, -.05, -.085))
exotorso()
exoarms()
exolegs()
exohelmet()
powerpack()
bone('weapon')
with placed(*GUN, scale=1.1):
    # Bullpup: the magazine sits behind the grip.
    solid([(a * .021, y, z) for a in both for y, z in ((.0, -.28), (.075, -.29), (.082, -.05), (.07, .2), (.014, .2), (.004, -.05))], plate, .006)
    solid([(a * .025, y, z) for a in both for y, z in ((.03, -.2), (.06, -.2), (.055, .13), (.034, .13))], cobalt, .004)
    solid([(a * .015, y, z) for a in both for y, z in ((.01, -.03), (.01, .015), (-.075, -.045), (-.075, -.01))], black, .005)
    box(0, -.045, -.15, .026, .1, .055, black, .005, pitch=.12)
    box(0, .035, .27, .04, .05, .15, black, .008)
    box(0, .062, .27, .012, .008, .14, glowline)
    cyl((0, .036, .34), (0, .036, .48), .013, frame_, n=9)
    box(0, .036, .5, .032, .034, .06, black, .006)
    cyl((0, .036, .529), (0, .036, .532), .009, glowline, n=8)
    box(0, .1, .0, .03, .036, .13, black, .008)
    cyl((0, .104, .065), (0, .104, .07), .013, visor, n=9)
    box(0, .02, -.292, .038, .1, .02, black, .006)
finish('ld-ares', 768)
