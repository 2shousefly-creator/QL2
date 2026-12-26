"""Tyr, the heavy: a boxed twin launcher steadied by an outer frame."""
from ld_troops import *

skeleton((.05, -.085, .16), (-.03, -.085, -.075), [('round', (0, .95, 1.35), 'weapon')])
exotorso(wide=1.2, deep=1.14)
exoarms(thick=1.2, pad=1.16)
exolegs(thick=1.16)
exohelmet(crest=False)
bone('head')
# Rangefinder over the right eye.
box(-.075, 1.475, .075, .05, .05, .1, black, .01)
cyl((-.075, 1.475, .124), (-.075, 1.475, .13), .019, glowline, n=10)
powerpack(h=.34, w=.3, d=.14)
bone('chest')
# Lifting frame that carries the launcher over the right shoulder.
for s in both:
    cyl((s * .17, 1.02, -.2), (s * .2, 1.3, -.17), .02, frame_, n=8)
    ball(s * .2, 1.3, -.17, .032, .032, .032, cobalt, 9, 6)
bone('weapon')
with placed(*GUN):
    solid([(a * .075, y, z) for a in both for y, z in ((.0, -.3), (.12, -.3), (.135, -.24), (.135, .36), (.115, .42), (.0, .42), (-.012, .36), (-.012, -.24))], plate, .012)
    for a in both:
        solid([(a * x, y, z) for x in (.078, .086) for y, z in ((.03, -.2), (.095, -.2), (.1, .28), (.03, .34))], cobalt, .004)
        cyl((a * .037, .06, .41), (a * .037, .06, .45), .037, black, .034, n=12)
        cyl((a * .037, .06, .449), (a * .037, .06, .452), .028, hole, n=12)
        cyl((a * .037, .06, -.29), (a * .037, .06, -.36), .034, black, .044, n=12)
        cyl((a * .037, .06, -.358), (a * .037, .06, -.361), .034, hole, n=12)
    box(0, .142, .05, .02, .014, .36, black)
    box(-.03, .18, .08, .045, .06, .16, black, .01)
    cyl((-.03, .182, .16), (-.03, .182, .166), .02, visor, n=10)
    box(0, .138, .36, .06, .008, .03, glowline)
    solid([(a * .015, y, z) for a in both for y, z in ((-.01, -.02), (-.01, .02), (-.095, -.035), (-.095, .002))], black, .005)
    solid([(a * .015, y, z) for a in both for y, z in ((-.01, .14), (-.01, .18), (-.09, .14), (-.09, .175))], black, .005)
bone('round')
with placed(*GUN):
    for a in both:
        cyl((a * .037, .06, .42), (a * .037, .06, .47), .025, plate, .02, n=10)
        cyl((a * .037, .06, .47), (a * .037, .06, .505), .02, glowline, .006, n=10)
finish('ld-tyr', 768)
