"""AH-64E Apache: a narrow faceted gunship with two seats in steps under flat
glass, a nose full of sensors, a chain gun and eight Hellfires."""
from kit import state
state['clean'] = True
from ld_fleet import *

night = material('nightgrey', 0x566472, .5, wear=.3, bare=0x9aa7b2, dust=0, grime=.35, edge=.009, noise_scale=6, plates=(.36, .008))
blade = material('rotorblade', 0x20262c, .7, wear=.3, dust=0, grime=.3)
bone('body')
# Slim forward fuselage in flat planes.
slab([(.1, -.2, 1.98), (.13, .04, 1.96), (.19, -.26, 1.5), (.24, .02, 1.45), (.2, .16, 1.4), (.24, -.28, .6), (.27, .1, .6), (.24, .34, .5), (.24, -.26, -.3), (.27, .2, -.3), (.22, .42, -.2)], night, .014)
slab([(.24, -.24, .1), (.26, .24, .1), (.2, .44, .3), (.22, -.12, -.9), (.23, .24, -.9), (.17, .42, -.8), (.13, .04, -1.35), (.14, .28, -1.35), (.1, .38, -1.3)], night, .014)
slab([(.13, .06, -1.3), (.135, .28, -1.3), (.09, .37, -1.3), (.055, .22, -2.75), (.06, .34, -2.75), (.04, .4, -2.75)], night, .01)
# Tail fin, stabiliser, and the canted rotor shaped like an X on the left.
solid([(d, y, z) for d in (-.035, .035) for y, z in ((.24, -2.5), (.24, -2.95), (1.16, -2.98), (1.16, -3.22), (.5, -2.72))], night, .008)
solid([(d, y, z) for d in (-.04, .04) for y, z in ((.76, -2.82), (.74, -3.075), (.98, -2.9), (.96, -3.15))], cobalt, .003)
for s in both:
    solid([(s * x, y, z) for x, y, z in ((.04, .27, -2.62), (.04, .31, -2.62), (.04, .27, -2.95), (.04, .31, -2.95), (.72, .28, -2.7), (.72, .3, -2.7), (.72, .28, -2.95), (.72, .3, -2.95))], night, .005)
    solid([(s * x, y, z) for x, y, z in ((.56, .27, -2.67), (.56, .31, -2.67), (.56, .27, -2.965), (.56, .31, -2.965), (.73, .27, -2.69), (.73, .31, -2.69), (.73, .27, -2.965), (.73, .31, -2.965))], hull_, .003)
# Cockpit: gunner in front, pilot half a metre above, flat panes in frames.
slab([(.13, .1, 1.7), (.15, .1, 1.05), (.1, .33, 1.38), (.12, .36, 1.04), (.05, .14, 1.78)], visor, .006)
slab([(.15, .24, 1.06), (.17, .24, .38), (.12, .6, .78), (.13, .62, .4), (.1, .36, 1.1)], visor, .006)
for s in both:
    for pts in ([(.135, .1, 1.7), (.105, .335, 1.38), (.125, .365, 1.04)], [(.155, .1, 1.06), (.125, .365, 1.04), (.16, .26, 1.04)], [(.125, .365, 1.06), (.125, .605, .78), (.135, .625, .4)], [(.175, .24, .4), (.135, .625, .4)], [(.165, .24, .74), (.125, .605, .76)], [(.145, .1, 1.38), (.11, .335, 1.36)]):
        wire([(s * x, y, z) for x, y, z in pts], .014, night, 5)
    solid([(s * a, y, z) for a, y, z in ((.25, -.02, 1.3), (.28, .08, .7), (.262, .1, 1.3), (.27, .2, .7), (.262, -.02, 1.3), (.292, .08, .7), (.274, .1, 1.3), (.284, .2, .7))], cobalt, .003)
    # Electronics cheeks along the nose, flat and long.
    slab_ = [(s * a, y, z) for a, y, z in ((.2, -.3, 1.38), (.33, -.28, 1.2), (.33, -.28, -.1), (.2, -.32, -.1), (.2, -.06, 1.38), (.31, -.08, 1.2), (.31, -.08, -.1), (.2, -.06, -.1))]
    solid(slab_, grey, .014)
    box(s * .325, -.18, .5, .012, .02, .9, glow, .002, roll=s * .1)
box(0, .345, 1.21, .012, .012, .34, night, pitch=.1)
box(0, .61, .59, .012, .012, .38, night)
# Two engines in boxes at the shoulders with their suppressors.
for s in both:
    solid([(s * a, y, z) for a, y, z in ((.2, .3, .42), (.46, .32, .38), (.2, .58, .36), (.42, .58, .32), (.2, .26, -.62), (.46, .28, -.6), (.2, .54, -.62), (.42, .54, -.6))], night, .018)
    solid([(s * a, y, z) for a, y, z in ((.24, .35, .43), (.42, .36, .4), (.25, .54, .378), (.39, .54, .348), (.24, .35, .41), (.42, .36, .38), (.25, .54, .358), (.39, .54, .328))], hole)
    solid([(s * a, y, z) for a, y, z in ((.24, .3, -.6), (.42, .3, -.58), (.24, .52, -.6), (.4, .52, -.58), (.3, .34, -.98), (.46, .34, -.96), (.3, .48, -.98), (.44, .48, -.96))], graphite, .012)
    solid([(s * a, y, z) for a, y, z in ((.32, .36, -.975), (.44, .36, -.957), (.32, .46, -.975), (.425, .46, -.957), (.32, .36, -.985), (.44, .36, -.967), (.32, .46, -.985), (.425, .46, -.967))], hot)
    solid([(s * a, y, z) for a, y, z in ((.462, .38, .2), (.462, .38, -.42), (.442, .52, .18), (.442, .52, -.42), (.474, .38, .2), (.474, .38, -.42), (.454, .52, .18), (.454, .52, -.42))], cobalt, .003)
    # Stub wing with two racks of four missiles.
    solid([(s * x, y, z) for x, y, z in ((.22, -.02, .34), (.22, .06, .34), (.22, -.02, -.24), (.22, .06, -.24), (1.2, -.02, .2), (1.2, .03, .2), (1.2, -.02, -.2), (1.2, .03, -.2))], night, .008)
    solid([(s * x, y, z) for x, y, z in ((1.0, -.03, .24), (1.0, .055, .24), (1.0, -.03, -.225), (1.0, .055, -.225), (1.12, -.03, .222), (1.12, .05, .222), (1.12, -.03, -.215), (1.12, .05, -.215))], hull_, .003)
    lens(s * 1.21, .005, .1, .02, glow if s > 0 else hot)
slab([(.16, .4, .3), (.2, .4, -.8), (.12, .7, .16), (.14, .68, -.6), (.1, .5, .42)], night, .016)
cyl((0, .62, -.12), (0, .92, -.12), .06, graphite, n=12)
vent(0, .69, -.42, .22, .26, 4)
emblem(0, .455, -.98, .1, pitch=-.06)
aerial(0, 0, .36, -1.9, .4)
bone('eye', (0, -.08, 1.96), 'body')
# TADS drum below, night eye above it.
cyl((-.17, -.1, 2.0), (.17, -.1, 2.0), .13, graphite, n=18, bevel=.012)
box(0, -.1, 2.02, .06, .24, .22, night, .01)
for s in both:
    cyl((s * .1, -.09, 2.1), (s * .1, -.09, 2.14), .055, visor if s > 0 else glow, n=14)
    cyl((s * .1, -.17, 2.08), (s * .1, -.17, 2.11), .025, visor, n=10)
box(0, .08, 1.99, .15, .12, .16, graphite, .014)
cyl((0, .085, 2.06), (0, .085, 2.09), .04, visor, n=12)
bone('gun', (0, 0, .05), 'body')
# Four Hellfires a side: two racks of two.
for s in both:
    for x in (.66, 1.0):
        bone('body')
        box(s * x, -.07, .02, .05, .12, .5, graphite, .006)
        box(s * x, -.15, .0, .035, .2, .62, graphite, .006)
i = 0
for x, y in ((1.065, -.24), (.595, -.24), (1.065, -.11), (.595, -.11)):
    for s in both:
        load(0, i, s * x, y, .02)
        with placed(0, 0, 0):
            cyl((s * x, y, -.36), (s * x, y, .32), .044, carbon, n=12)
            ball(s * x, y, .32, .044, .044, .05, visor, 12, 7)
            cyl((s * x, y, .22), (s * x, y, .25), .046, amber, n=12)
            cyl((s * x, y, -.05), (s * x, y, -.02), .046, cobalt, n=12)
            for k in range(2):
                with placed(s * x, y, 0, roll=math.pi / 4 + k * math.pi / 2):
                    box(0, 0, -.28, .17, .007, .1, graphite, .002)
                    box(0, 0, .12, .11, .007, .05, graphite, .002)
        bone('body')
        mark(0, i, s * x, y, .4)
        i += 1
bone('gear', (0, -.2, 0), 'body')
for s in both:
    cyl((s * .2, -.2, .95), (s * .46, -.58, .8), .026, steel, n=8)
    cyl((s * .22, -.2, .66), (s * .44, -.54, .8), .018, steel, n=7)
    turned(s * .5, -.6, .8, [(-.05, .05), (-.05, .11), (.05, .11), (.05, .05)], tyre, 16)
    turned(s * .5, -.6, .8, [(-.055, .004), (-.055, .055), (.055, .055), (.055, .004)], rim, 12)
cyl((0, .22, -2.6), (0, -.04, -2.82), .018, steel, n=7)
turned(0, -.07, -2.84, [(-.03, .03), (-.03, .07), (.03, .07), (.03, .03)], tyre, 14)
# Chain gun under the gunner.
bone('ring1', (0, -.3, .98), 'body')
cyl((0, -.28, .98), (0, -.38, .98), .1, graphite, n=16)
bone('tilt1', (0, -.44, .98), 'ring1')
box(0, -.44, .96, .11, .12, .32, graphite, .014)
box(.08, -.42, .9, .07, .1, .2, grey, .01)
cyl((0, -.44, 1.1), (0, -.44, 1.86), .02, graphite, n=10)
for z in (1.14, 1.3, 1.46):
    cyl((0, -.44, z), (0, -.44, z + .03), .03, steel, n=10)
cyl((0, -.44, 1.82), (0, -.44, 1.92), .032, graphite, n=10)
mark(1, 0, 0, -.44, 1.95)
bone('rotor0', (0, .96, -.12), 'body')
cyl((0, .9, -.12), (0, 1.02, -.12), .1, graphite, .08, n=14)
# Radar dome above the mast turns with the rotor.
cyl((0, 1.02, -.12), (0, 1.1, -.12), .05, graphite, n=12)
surface([[(r * math.cos(TAU * i / 20), y, -.12 + r * math.sin(TAU * i / 20)) for i in range(20)] for r, y in ((.02, 1.08), (.2, 1.1), (.24, 1.16), (.2, 1.22), (.02, 1.24))], hull_)
surface([[(r * math.cos(TAU * i / 20), y, -.12 + r * math.sin(TAU * i / 20)) for i in range(20)] for r, y in ((.236, 1.15), (.246, 1.152), (.246, 1.17), (.236, 1.172))], cobalt, caps=False)
for i in range(4):
    a = i * TAU / 4 + .4
    o, w = Vector((math.sin(a), 0, math.cos(a))), Vector((math.cos(a), 0, -math.sin(a)))
    c = Vector((0, .965, -.12))
    solid([tuple(c + o * d + w * t + Vector((0, h, 0))) for d in (.08, .4) for t in (-.035, .035) for h in (-.016, .016)], steel, .004)
    solid([tuple(c + o * d + w * t + Vector((0, h + (t > 0) * .012, 0))) for d in (.34, 1.88) for t in (-.075, .075) for h in (-.006, .008)], blade)
    solid([tuple(c + o * d + w * t + Vector((0, h + (t > 0) * .012, 0))) for d, u in ((1.88, 1), (2.02, .5)) for t in (-.075 * u, .075 * u) for h in (-.0065, .0085)], hull_)
bone('rotor1', (.12, .92, -3.0), 'body', k=1)
cyl((.03, .92, -3.0), (.15, .92, -3.0), .034, steel, n=8)
for a, x in ((.35, .1), (.35 + math.pi, .1), (1.31, .14), (1.31 + math.pi, .14)):
    o, w = Vector((0, math.cos(a), math.sin(a))), Vector((0, -math.sin(a), math.cos(a))) * .04
    c = Vector((x, .92, -3.0))
    solid([tuple(c + o * d + w * t + Vector((h, 0, 0))) for d in (.04, .4) for t in both for h in (-.006, .006)], blade)
    solid([tuple(c + o * d + w * t + Vector((h, 0, 0))) for d in (.4, .47) for t in both for h in (-.006, .006)], hull_)
finish('ld-apache', scale=.88)
