"""Apollo, the rocket battery: ten cells in one armoured block between
folding legs."""
from ld_fleet import *

bandtrack(.86, .36, [.94, .56, .18, -.2, -.58, -.96, -1.1][:6], .165, (1.28, .33, .125), (-1.36, .34, .14), 53)
bone('body')
slab([(.64, .22, 1.14), (.64, .22, -1.34), (.64, .44, 1.48), (.64, .78, .6), (.64, .78, -1.34), (.64, .5, -1.5)], graphite, .015)
slab([(1.04, .58, .98), (.62, .5, 1.52), (.98, .8, .5), (.5, .84, .74), (.98, .82, -1.3), (1.06, .6, -1.34), (.72, .6, 1.32)], hull_, .02)
for s in both:
    for i in range(5):
        z = -1.12 + i * .52
        solid([(s * x, y, c) for x, y, c in ((1.055, .63, z - .25), (1.055, .63, z + .25), (1.12, .47, z - .25), (1.12, .47, z + .25), (1.08, .22, z - .2), (1.08, .22, z + .2), (1.04, .24, z - .22), (1.04, .24, z + .22))], (cobalt if i in (1,) else hull_ if i % 2 == 0 else grey), .01)
    wire([(s * 1.06, .665, 1.08), (s * 1.065, .675, -1.24)], .013, glow, 4)
    lightbar(s * .74, .62, 1.36, .22, yaw=s * .55)
    box(s * .6, .6, -1.49, .3, .1, .05, graphite, .008)
    box(s * .6, .6, -1.515, .22, .05, .02, hot, .004)
    solid([(s * a, y, z) for a, y, z in ((.12, .845, .75), (.4, .845, .72), (.1, .62, 1.33), (.42, .62, 1.3), (.12, .86, .76), (.4, .86, .73), (.1, .635, 1.35), (.42, .635, 1.32))], cobalt, .004)
    for i in range(3):
        box(s * (.18 + i * .1), .855, .62, .07, .03, .03, visor, .004)
    panels([(s * .76, .83, .2, .24, .4, 0, 0, 0), (s * .76, .835, -1.0, .24, .3, 0, 0, 0)])
box(0, .68, 1.18, .05, .02, .3, graphite)
cyl((0, .82, -.32), (0, .9, -.32), .7, graphite, n=28)
# Outriggers fold down before a salvo.
bone('jack0', (.86, .74, -1.4), 'body', k=.34)
for s in both:
    solid([(s * a, y, z) for a in (.74, .98) for y, z in ((.8, -1.32), (.8, -1.52), (.66, -1.34), (.66, -1.56))], hull_, .01)
    cyl((s * .86, .62, -1.46), (s * .86, .74, -1.46), .07, steel, n=12)
    cyl((s * .86, .5, -1.46), (s * .86, .64, -1.46), .05, steel, n=12)
    solid([(s * .86 + q * a, y, -1.46 + p * a) for q in both for p in both for a, y in ((.09, .5), (.14, .44))], graphite, .008)
    box(s * .86, .81, -1.42, .16, .015, .14, stripe)

bone('turret', (0, .88, -.32))
# Low cradle with two arms that lift the block.
slab([(.62, .9, .34), (.7, .9, .0), (.7, .9, -.86), (.5, 1.06, .26), (.6, 1.1, -.8), (.72, 1.0, -.4)], hull_, .02)
for s in both:
    solid([(s * a, y, z) for a in (.76, .88) for y, z in ((.94, -.5), (.94, -1.06), (1.3, -.86), (1.3, -1.06), (1.12, -.6))], graphite, .012)
    solid([(s * a, y, z) for a in (.875, .895) for y, z in ((.98, -.6), (.98, -1.0), (1.22, -.88), (1.22, -1.0))], cobalt, .004)
    cyl((s * .84, 1.02, -.3), (s * .84, 1.24, -.04), .035, steel, n=9)
    wire([(s * .725, 1.0, -.02), (s * .725, 1.0, -.84)], .012, glow, 4)
    tubes(s * .6, 1.05, .18, s, 3, .7)
aerial(0, -.62, 1.08, -.72, .9, 'turret')
aerial(1, .62, 1.08, -.72, .75, 'turret')
bone('gun', (0, 1.18, -.98), 'turret')
cyl((-.88, 1.18, -.98), (.88, 1.18, -.98), .07, steel, n=14)
# The block: a chamfered shell, coloured spine, blast vents behind.
solid([(s * a, y, z) for s in both for a, y in ((.72, 1.14), (.8, 1.24), (.8, 1.6), (.7, 1.72)) for z in (-1.1, .44)], hull_, .02)
solid([(s * a, y, z) for s in both for a, y in ((.76, 1.12), (.84, 1.23), (.84, 1.62), (.72, 1.76)) for z in (.3, .5)], grey, .012)
solid([(s * a, y, z) for s in both for a, y in ((.76, 1.12), (.84, 1.23), (.84, 1.62), (.72, 1.76)) for z in (-.62, -.42)], grey, .012)
box(0, 1.735, -.1, .42, .03, .62, cobalt, .006)
emblem(0, 1.752, -.14, .13)
for s in both:
    solid([(s * a, y, z) for a in (.8, .816) for y, z in ((1.3, -.3), (1.3, .12), (1.54, -.36), (1.54, .2))], cobalt, .004)
    wire([(s * .85, 1.42, .3), (s * .85, 1.42, .5)], .014, glow, 4)
    panels([(s * .46, 1.728, .02, .26, .3, 0, 0, 0), (s * .46, 1.728, -.86, .3, .28, 0, 0, 0)])
box(0, 1.43, -1.11, 1.4, .44, .03, carbon, .008)
solid([(s * a, y, z) for s in both for a, y in ((.68, 1.19), (.75, 1.27), (.75, 1.58), (.67, 1.67)) for z in (.49, .512)], graphite, .006)
n = 0
for r in range(2):
    for i in range(5):
        x, y = (i - 2) * .27, 1.3 + r * .25
        ring_ = [[(x + k * math.cos(TAU * q / 6 + TAU / 12), y + k * math.sin(TAU * q / 6 + TAU / 12), .505 + d) for q in range(6)] for k, d in ((.118, 0), (.126, .022), (.108, .03), (.1, .0))]
        bone('gun')
        surface(ring_, steel, caps=False)
        cyl((x, y, .508), (x, y, .514), .1, hole, n=12)
        bone(f'round{n}', (x, y, .4), 'gun')
        cyl((x, y, .3), (x, y, .53), .07, hull_, n=12)
        cyl((x, y, .53), (x, y, .7), .07, hot if (i + r) % 2 else amber, .012, n=12)
        n += 1
finish('ld-apollo')
