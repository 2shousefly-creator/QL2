"""JLTV, the scout truck: a tall muscular four-wheeler with raked split
glass, a 30 mm gun on the roof and a small radar mast behind it."""
import forge
forge.state['tone'] = 'azure'
from ld_fleet import *

wheels(.52, .285, [.8, -.74], .285, offroad(.21), steer=1)
bone('body')
# Frame, axles and long-travel arms.
slab([(.3, .3, 1.05), (.3, .3, -1.05), (.34, .5, 1.12), (.34, .5, -1.12)], graphite, .02)
for z in (.8, -.74):
    cyl((-.42, .285, z), (.42, .285, z), .045, graphite, n=9)
    for s in both:
        cyl((s * .33, .56, z + .12), (s * .4, .26, z + .06), .03, steel, n=8)
# Bonnet: square nose, vertical grille, power dome.
slab([(.36, .5, 1.24), (.36, .84, 1.2), (.37, .92, .62), (.38, .5, .5), (.33, .88, 1.12)], hull_, .02)
slab([(.15, .87, 1.13), (.2, .92, .6), (.13, .915, 1.08), (.17, .965, .6)], sand, .012)
box(0, .7, 1.235, .56, .24, .03, carbon, .01)
for i in range(8):
    box(-.21 + i * .06, .7, 1.255, .026, .21, .025, grey, .004)
box(0, .845, 1.235, .3, .035, .03, cobalt, .006)
# Bumper with tow hooks and winch.
slab([(.44, .36, 1.27), (.5, .42, 1.2), (.44, .52, 1.32), (.5, .52, 1.22), (.44, .36, 1.14), (.5, .5, 1.12)], graphite, .016)
for s in both:
    surface([[((s * .27 + r * math.sin(q)) , .43 + r * math.cos(q), 1.33 + d) for q in (TAU * i / 10 for i in range(10))] for r, d in ((.045, 0), (.045, .025), (.024, .025), (.024, 0), (.045, 0))], hazard, caps=False)
    lamps(.355, .72, 1.215, s, .25, .036)
    # Fenders: flat topped arches, blue line along them.
    for z0, m in ((.8, hull_), (-.74, hull_)):
        solid([(s * x, y, z0 + d) for x, y, d in ((.36, .6, -.38), (.36, .6, .38), (.36, .7, -.26), (.36, .7, .3), (.64, .6, -.36), (.64, .6, .36), (.64, .68, -.24), (.64, .68, .27), (.64, .5, .42), (.64, .5, -.42), (.36, .5, .42), (.36, .5, -.42))], m, .014)
        box(s * .648, .635, z0, .01, .024, .44, blue)
    mirror_(.62, .93, .52, s)
    # Side steps.
    box(s * .5, .33, .04, .12, .03, .62, graphite, .008)
# Cabin: tall, slab sided, leaning in above the belt line.
slab([(.44, .5, .52), (.44, .5, -.52), (.5, .62, .52), (.5, .62, -.52), (.5, .92, .56), (.5, .92, -.54), (.39, 1.33, .14), (.4, 1.35, -.48), (.37, 1.36, .08)], hull_, .02)
for s in both:
    # Two deep-raked panes, armoured frames, two doors a side.
    solid([(s * a, y, z) for a, y, z in ((.03, .955, .565), (.43, .955, .565), (.03, 1.27, .225), (.35, 1.27, .225), (.03, .965, .585), (.43, .965, .585), (.03, 1.28, .245), (.35, 1.28, .245))], visor, .004)
    for z0, z1, zt0, zt1 in ((.46, .04, .14, .04), (-.04, -.44, -.04, -.42)):
        solid([(s * a, y, z) for a, y, z in ((.492, .95, z0), (.492, .95, z1), (.414, 1.24, zt0), (.414, 1.24, zt1), (.51, .955, z0), (.51, .955, z1), (.43, 1.245, zt0), (.43, 1.245, zt1))], visor, .004)
        solid([(s * a, y, z) for a in (.498, .525) for y, z in ((.6, z0 + .02), (.6, z1 - .02), (.9, z0 + .02), (.9, z1 - .02))], sand if z0 > 0 else hull_, .01)
        box(s * .534, .84, z1 + .07, .016, .03, .1, graphite)
    solid([(s * a, y, z) for a in (.526, .534) for y, z in ((.74, .46), (.74, -.44), (.78, .46), (.78, -.44))], cobalt, .002)
    number_ = None
box(0, 1.3, .22, .06, .05, .05, graphite, .006, pitch=.75)
wire([(0, .95, .57), (0, 1.28, .23)], .02, hull_, 5)
# Load bed: spare wheel, cases under a low armoured box.
slab([(.48, .56, -.56), (.48, .56, -1.14), (.48, .92, -.56), (.48, .88, -1.14)], hull_, .018)
slab([(.42, .9, -.58), (.42, .87, -1.1), (.38, 1.06, -.62), (.38, 1.0, -1.06)], grey, .016)
for s in both:
    box(s * .487, .74, -.86, .014, .22, .4, sand, .008)
    lightbar(s * .38, .66, -1.155, .1, yaw=math.pi, mat=hot)
box(0, .72, -1.17, .5, .26, .05, graphite, .012)
vent(0, 1.035, -.86, .5, .26, 4, pitch=-.13)
emblem(0, .985, .82, .1, pitch=.07)
emblem(-.24, 1.365, -.36, .085)
hatch(.22, 1.35, -.34, .11)
aerial(0, .36, 1.34, -.5, .7)
aerial(1, -.42, 1.0, -.66, .9)
# Slim mast with a flat rotating radar behind the roof.
cyl((0, 1.0, -.72), (0, 1.62, -.72), .035, graphite, .026, n=10)
for s in both:
    cyl((s * .16, 1.02, -.66), (0, 1.36, -.72), .012, steel, n=6)
bone('dish', (0, 1.64, -.72), 'body')
cyl((0, 1.6, -.72), (0, 1.66, -.72), .05, graphite, n=12)
slab([(.17, 1.67, -.69), (.17, 1.9, -.71), (.17, 1.67, -.76), (.17, 1.9, -.75)], hull_, .01)
box(0, 1.785, -.692, .28, .17, .008, cobalt, .002)
for i in range(4):
    box(-.09 + i * .06, 1.785, -.686, .012, .15, .006, glow)
bone('body')
cyl((0, 1.34, -.14), (0, 1.39, -.14), .2, graphite, n=20)
bone('turret', (0, 1.39, -.14))
cyl((0, 1.38, -.14), (0, 1.43, -.14), .17, steel, n=20)
slab([(.09, 1.42, .02), (.13, 1.42, -.3), (.07, 1.66, -.02), (.1, 1.68, -.28), (.1, 1.52, .06)], hull_, .012)
box(0, 1.69, -.16, .09, .016, .18, cobalt, .003)
# Sensor box beside the gun: camera, laser and a little flat radar.
solid([(.15 + a, y, z) for a in (0, .15) for y, z in ((1.46, -.24), (1.46, .04), (1.66, -.22), (1.66, .0))], grey, .012)
cyl((.225, 1.585, .015), (.225, 1.58, .05), .046, graphite, n=14)
cyl((.225, 1.58, .049), (.225, 1.58, .054), .036, glow, n=14)
box(.225, 1.5, .03, .09, .04, .03, visor, .004)
bone('gun', (-.02, 1.56, -.02), 'turret')
solid([(-.17 + a * .055, y, z) for a in both for y, z in ((1.49, -.32), (1.49, .12), (1.63, -.3), (1.63, .08))], graphite, .012)
box(-.27, 1.54, -.16, .09, .18, .24, hull_, .014)
box(-.27, 1.54, -.036, .06, .1, .01, cobalt, .002)
box(-.06, 1.56, -.04, .14, .07, .1, graphite, .01)
bone('barrel0', (-.17, 1.565, .1), 'gun', k=.14)
cyl((-.17, 1.565, .06), (-.17, 1.565, .3), .042, graphite, .036, n=14)
cyl((-.17, 1.565, .28), (-.17, 1.565, 1.0), .021, graphite, .019, n=12)
for i in range(9):
    cyl((-.17, 1.565, .32 + i * .035), (-.17, 1.565, .336 + i * .035), .029, steel, n=12)
cyl((-.17, 1.565, .98), (-.17, 1.565, 1.09), .034, graphite, n=12, bevel=.004)
for q in both:
    box(-.17 + q * .03, 1.565, 1.035, .014, .03, .05, hole)
cyl((-.17, 1.565, 1.089), (-.17, 1.565, 1.092), .018, hole, n=10)
mark(0, 0, -.17, 1.565, 1.11)
finish('ld-jltv', scale=.96)
