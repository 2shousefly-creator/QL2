"""Airframe parts of the Kháng Chiến aircraft."""
from kc_fleet import *

belly = material('belly', 0xb7b594, .7, wear=.5, dust=.2, dust_top=-9, grime=.4, noise_scale=6)
blade = material('blade', 0x2f3234, .5, wear=.4, dust=0, grime=.3)


def skinned(sections, mat=None, n=18):
    return loft(sections, mat or paint, n)


def wing(points, thick, mat=None, bevel=.008):
    """Flat aerofoil from (x, z, y, relative thickness) corners, both sides."""
    for s in both:
        solid([(s * x, y + t * thick * k / 2, z) for x, z, y, k in points for t in (-1, 1)], mat or paint, bevel)


def rocketpod(x, y, z, r=.085, length=.42, mat=None):
    cyl((x, y, z), (x, y, z + length), r, mat or green, n=14)
    cyl((x, y, z - .08), (x, y, z), r * .6, mat or green, r, n=14)
    cyl((x, y, z + length), (x, y, z + length + .004), r * .92, dark, n=14)
    around_ring = [(0, 0)] + [(math.cos(a) * r * .58, math.sin(a) * r * .58) for a in (TAU * i / 6 for i in range(6))]
    for a, b in around_ring:
        cyl((x + a, y + b, z + length), (x + a, y + b, z + length + .008), r * .22, hole, n=6)


def missile(x, y, z, length, r, body=None, nose=None):
    cyl((x, y, z), (x, y, z + length * .8), r, body or cream, n=9)
    cyl((x, y, z + length * .8), (x, y, z + length), r, nose or red, r * .12, n=9)
    for k in range(2):
        with placed(x, y, z, roll=math.pi / 4 + k * math.pi / 2):
            box(0, 0, length * .1, r * 4.4, .008, length * .17, dark)
            box(0, 0, length * .62, r * 3.4, .008, length * .1, dark)



def mainrotor(name, x, y, z, length, blades=5, chord=.085, parent='body', hub=.1):
    here = state['group']
    bone(name, (x, y, z), parent)
    cyl((x, y - .1, z), (x, y + .04, z), hub * .5, steel, n=12)
    cyl((x, y, z), (x, y + .05, z), hub, dark, hub * .8, n=14)
    ball(x, y + .05, z, hub * .55, .05, hub * .55, red, 12, 5, .01)
    first = TAU / blades
    with copied(*[Matrix.Translation(P(x, y, z)) @ Matrix.Rotation(first * i, 4, 'Z') @ Matrix.Translation(P(x, y, z)).inverted() for i in range(1, blades)]):
        cyl((x, y + .02, z), (x, y + .02, z + length * .2), .022, steel, n=7)
        box(x, y + .02, z + length * .14, .07, .05, .1, dark, .01)
        solid([(x + a * chord, y + .02 + h - (.03 if d > .5 else 0), z + length * d) for a, h, d in ((-.35, -.008, .18), (.55, .004, .18), (-.35, .01, .18), (-.4, -.008, .9), (.6, .002, .9), (-.4, .008, .9))], blade)
        solid([(x + a * chord, y - .01 + h, z + length * d) for a, h, d in ((-.4, -.008, .9), (.6, .002, .9), (-.4, .008, .9), (-.35, -.008, 1), (.5, .002, 1), (-.35, .008, 1))], yellow)
    group(here)
