"""Skeleton, limbs, hands and faces shared by all infantry.

The figure stands with its arms held away from the body, so cloth and kit are
shaded without a weapon in the way. The game poses it. Weapons are modelled on
their own, well in front, around the trigger grip.
"""
from forge import *

WAIST, NECK, SHOULDER = (0, .88, 0), (0, 1.265, .005), (.185, 1.195, -.005)
A = .72  # how far the arms hang from the body
ELBOW = (SHOULDER[0] + .255 * math.sin(A), SHOULDER[1] - .255 * math.cos(A), -.005)
WRIST = (ELBOW[0] + .24 * math.sin(A), ELBOW[1] - .24 * math.cos(A), -.005)
HIP, KNEE, ANKLE = (.088, .76, 0), (.1, .425, 0), (.105, .09, 0)
GUN = (0, .95, 1.05)

skin = material('skin', 0xa9714c, .62, grime=.22, dust=.1, occlusion=1.1, reach=.12, noise_scale=9)
hair = material('hair', 0x1d1815, .8, dust=0)
eye = material('eye', 0x0d0d0d, .25, dust=0)


def skeleton(grip_left, grip_right, extra=()):
    twin('hips', (0, .76, 0))
    twin('chest', WAIST, 'hips')
    twin('head', NECK, 'chest')
    for s, side in ((1, 'L'), (-1, 'R')):
        for name, at, parent in (('up', SHOULDER, 'chest'), ('fo', ELBOW, 'up' + side), ('ha', WRIST, 'fo' + side),
                                 ('th', HIP, 'hips'), ('sh', KNEE, 'th' + side), ('ft', ANKLE, 'sh' + side)):
            twin(name + side, (s * at[0], at[1], at[2]), parent)
    twin('weapon', GUN)
    for name, p in (('gripL', grip_left), ('gripR', grip_right)):
        twin(name, tuple(a + b for a, b in zip(GUN, p)), 'weapon')
    for name, at, parent in extra:
        twin(name, at, parent)


def tube(a, b, stations, mat, n=10, seed=0, crease=0.0, phase=0):
    """Limb of cloth from a to b. Stations are (t, radius[, forward]) and may
    run past either end to round off the joint."""
    a, b = Vector(a), Vector(b)
    axis = (b - a).normalized()
    front = Vector((0, 0, 1))
    front = (front - axis * front.dot(axis)).normalized()
    across = axis.cross(front)
    rng = np.random.default_rng(seed + 11)
    rows = []
    for i, s in enumerate(stations):
        t, r = s[:2]
        c = a.lerp(b, t) + front * (s[2] if len(s) > 2 else 0)
        row = []
        for j in range(n):
            q = TAU * j / n + phase
            k = r * (1 + crease * (rng.random() - .5) * 2)
            row.append(tuple(c + across * math.cos(q) * k + front * math.sin(q) * k))
        rows.append(row)
    return surface(rows, mat)


def legs(cloth, boot, sole, pad=None, thick=1.0, seed=3, gaiter=None):
    with mirrored():
        bone('thL')
        tube(HIP, KNEE, [(-.2, .04 * thick), (-.1, .074 * thick), (.12, .086 * thick), (.35, .083 * thick, .004), (.6, .074 * thick, .006),
                         (.8, .069 * thick), (.95, .065 * thick), (1.05, .058 * thick), (1.14, .036 * thick)], cloth, 10, seed, .055)
        # Cargo pocket on the outside of the thigh.
        box(HIP[0] + .078 * thick, .6, -.005, .03, .12, .095, cloth, .01, roll=.04)
        box(HIP[0] + .086 * thick, .65, -.005, .028, .03, .1, cloth, .006, roll=.04)
        bone('shL')
        tube(KNEE, ANKLE, [(-.13, .034 * thick), (-.06, .055 * thick, .004), (.04, .063 * thick, .006), (.2, .064 * thick, -.004), (.38, .066 * thick, -.012),
                           (.52, .062 * thick, -.009), (.58, .058 * thick, -.005)], cloth, 10, seed + 1, .06)
        tube(KNEE, ANKLE, [(.55, .052 * thick, -.004), (.57, .058 * thick, -.004), (.63, .056 * thick, -.004), (.8, .05 * thick, 0), (1.02, .05 * thick, .003), (1.12, .035, .003)], gaiter or boot, 10)
        for t in (.66, .76, .86):
            c = Vector(KNEE).lerp(Vector(ANKLE), t)
            box(c.x, c.y, c.z + .049 * thick, .045, .012, .012, sole)
        if pad:
            solid([(KNEE[0] + s * a, KNEE[1] + y, z) for s in both for a, y, z in ((.034, .062, .058), (.047, .01, .058), (.03, -.055, .056), (.022, .045, .084), (.028, .0, .092), (.018, -.04, .08))], pad, .006)
        bone('ftL')
        foot(boot, sole)


def foot(boot, sole):
    x = ANKLE[0]
    loft([(-.072, x, .05, .02, .03), (-.062, x, .055, .036, .044), (-.02, x, .066, .043, .056), (.03, x, .06, .043, .05), (.075, x, .046, .047, .036),
          (.12, x, .038, .049, .028), (.158, x, .032, .04, .021), (.176, x, .03, .02, .012)], boot, 10, 2.5)
    loft([(-.078, x, .012, .026, .013), (-.066, x, .012, .042, .014), (-.01, x, .011, .042, .013), (.09, x, .011, .053, .013), (.145, x, .012, .046, .013), (.184, x, .015, .02, .01)], sole, 10, 3.4)


def arms(cloth, glove, cuff=None, thick=1.0, seed=20, bare=None):
    with mirrored():
        bone('upL')
        tube(SHOULDER, ELBOW, [(-.24, .03 * thick), (-.14, .058 * thick), (.03, .067 * thick), (.25, .06 * thick), (.5, .054 * thick, .004), (.75, .05 * thick), (.95, .049 * thick), (1.05, .044 * thick), (1.15, .024 * thick)], cloth, 9, seed, .07)
        bone('foL')
        if bare:
            tube(ELBOW, WRIST, [(-.13, .028), (-.05, .04), (.1, .044), (.35, .042), (.7, .032), (1.0, .026), (1.05, .015)], bare, 9)
            tube(ELBOW, WRIST, [(-.13, .034 * thick), (-.05, .049 * thick), (.12, .053 * thick), (.22, .054 * thick), (.27, .044 * thick)], cloth, 9, seed + 2, .06)
        else:
            tube(ELBOW, WRIST, [(-.13, .026 * thick), (-.05, .046 * thick), (.1, .05 * thick), (.35, .049 * thick), (.62, .043 * thick), (.84, .037 * thick), (.9, .034 * thick), (.98, .032 * thick)], cloth, 9, seed + 3, .06)
            tube(ELBOW, WRIST, [(.88, .034 * thick), (.89, .041 * thick), (.98, .04 * thick), (1.02, .03 * thick)], cuff or glove, 9)
    bone('haR')
    fist(-1, glove)
    bone('haL')
    cradle(glove)


def fist(side, mat):
    """Closed about an upright grip that stands ahead of the wrist."""
    x, y, z = side * WRIST[0], WRIST[1], WRIST[2]
    with placed(x, y, z):
        loft([(-.02, 0, 0, .024, .028), (.02, 0, 0, .031, .04), (.055, 0, 0, .031, .044), (.075, 0, 0, .018, .034)], mat, 8, 2.8)
        for i in range(4):
            h = .03 - i * .02
            wire([(-side * .024, h, .068), (-side * .03, h, .094), (0, h - .003, .102), (side * .03, h - .002, .088), (side * .028, h, .058)], .0115, mat, 5)
        wire([(side * .006, .038, .02), (side * .026, .044, .056), (side * .014, .046, .09)], .0125, mat, 5)


def cradle(mat):
    """Palm up under a handguard that runs along z above the wrist."""
    with placed(WRIST[0], WRIST[1], WRIST[2]):
        loft([(-.02, 0, 0, .026, .026), (.015, -.004, .006, .036, .021), (.05, -.01, .012, .044, .017), (.08, -.012, .014, .036, .012)], mat, 8, 2.8)
        for i in range(4):
            z = .012 + i * .021
            wire([(-.035, .012, z), (-.06, .02, z + .002), (-.066, .046, z + .003), (-.054, .066, z + .003)], .011, mat, 5)
        wire([(.025, .012, .03), (.044, .032, .044), (.042, .062, .052)], .0125, mat, 5)


def torso(cloth, pelvis=None, wide=1.0, deep=1.0, faces=520):
    bone('hips')
    organic([((-.052 * wide, .77, 0), (.052 * wide, .77, 0), .093 * deep, .093 * deep), ((0, .83, 0), (0, .9, 0), .108 * deep, .1 * deep),
             ((-.05 * wide, .83, 0), (.05 * wide, .83, 0), .09 * deep, .09 * deep)], pelvis or cloth, .018, 300, 3)
    bone('chest')
    organic([((-.045 * wide, .9, 0), (.045 * wide, .9, 0), .088 * deep, .088 * deep), ((-.06 * wide, 1.0, .004), (.06 * wide, 1.0, .004), .096 * deep, .096 * deep),
             ((-.078 * wide, 1.1, .002), (.078 * wide, 1.1, .002), .1 * deep, .1 * deep), ((-.125 * wide, 1.185, -.01), (.125 * wide, 1.185, -.01), .062 * deep, .062 * deep),
             ((0, 1.19, -.012), (0, 1.25, -.004), .062, .05)], cloth, .018, faces, 3)


def head(mat=None, beard=False, brow=True):
    """Neck and face looking along +z. Hats and helmets go on top."""
    mat = mat or skin
    bone('head')
    cyl((0, 1.2, -.008), (0, 1.33, .004), .047, mat, .043, n=10)
    y = 1.4
    rows = []
    for h, w, front, back in ((-.105, .018, .078, .02), (-.092, .036, .088, -.004), (-.066, .05, .093, -.034), (-.035, .058, .092, -.062), (0, .063, .09, -.08),
                              (.03, .066, .092, -.088), (.06, .066, .09, -.092), (.09, .06, .078, -.086), (.115, .042, .05, -.062), (.13, .012, .01, -.02)):
        row = []
        for i in range(14):
            t = TAU * i / 14
            c, s = math.cos(t), math.sin(t)
            z = (front if s > 0 else -back) * s
            flat = .92 if s > .75 else 1
            row.append((w * math.copysign(abs(c) ** .82, c), y + h, z * flat))
        rows.append(row)
    surface(rows, mat)
    solid([(0, y + .032, .088), (-.008, y + .02, .088), (.008, y + .02, .088), (0, y - .012, .115), (-.017, y - .018, .092), (.017, y - .018, .092), (0, y - .024, .092)], mat, .003)
    for s in both:
        ball(s * .066, y + .002, -.004, .009, .026, .017, mat, 7, 5)
        ball(s * .025, y + .022, .081, .0115, .0065, .006, eye, 7, 5)
        if brow:
            box(s * .026, y + .042, .087, .032, .008, .01, hair, 0, roll=-s * .12, yaw=-s * .25)
    box(0, y - .047, .09, .036, .007, .006, material('lips', 0x7d4a38, .6, dust=0), 0)
    if beard:
        ball(0, y - .055, .035, .057, .05, .062, hair, 10, 6)


def pouch(x, y, z, w, h, d, mat, yaw=0, strap=None, flap=True):
    with placed(x, y, z, yaw):
        box(0, 0, 0, w, h, d, mat, .008)
        if flap:
            box(0, h * .3, d * .09, w * 1.06, h * .42, d * 1.02, mat, .008)
        if strap:
            box(0, h * .02, d * .56, w * .2, h * .5, .008, strap)


def strap(points, width, mat, thick=.012):
    """Flat webbing laid along points. Each point is (x, y, z, outward normal)."""
    rows = []
    for i, (p, normal) in enumerate(points):
        p, o = Vector(p), Vector(normal).normalized()
        a, b = Vector(points[max(i - 1, 0)][0]), Vector(points[min(i + 1, len(points) - 1)][0])
        side = (b - a).cross(o).normalized() * width / 2
        rows.append([tuple(p - side), tuple(p + side), tuple(p + side + o * thick), tuple(p - side + o * thick)])
    return surface(rows, mat)


def harness(mat, deep=1.0, wide=1.0):
    """Shoulder straps from the belt over the shoulders and down the back."""
    for s in both:
        x = s * .085 * wide
        strap([((x * .8, .9, .098 * deep), (0, 0, 1)), ((x, 1.02, .104 * deep), (0, 0, 1)), ((x, 1.12, .103 * deep), (0, .15, 1)), ((x, 1.2, .062 * deep), (0, .8, .7)),
               ((x, 1.232, .0), (0, 1, 0)), ((x, 1.2, -.066 * deep), (0, .8, -.7)), ((x, 1.1, -.104 * deep), (0, .1, -1)), ((x * .6, .9, -.09 * deep), (0, 0, -1))], .036, mat)


def waistbelt(mat, buckle, y=.875, r=.112, wide=1.12):
    rows = []
    for h, k in ((-.02, 1), (.02, 1), (.02, .9), (-.02, .9)):
        rows.append([(r * wide * k * math.cos(TAU * i / 16), y + h, r * k * .97 * math.sin(TAU * i / 16)) for i in range(16)])
    surface([*rows, rows[0]], mat, caps=False)
    box(0, y, r * .99, .05, .036, .014, buckle, .004)


def leaves(cx, cy, cz, spots, mat, size=.07, seed=5):
    """Sprigs pushed under a net or a strap. Spots are (x, y, z) from the centre."""
    rng = np.random.default_rng(seed)
    for p in spots:
        o = Vector(p).normalized()
        for _ in range(3):
            d = (o + Vector(rng.normal(0, .55, 3))).normalized()
            w = d.cross(Vector(rng.normal(0, 1, 3))).normalized() * size * .24
            a = Vector((cx, cy, cz)) + Vector(p)
            tip, mid = a + d * size * rng.uniform(.8, 1.35), a + d * size * .5
            up = d.cross(w).normalized() * .004
            solid([tuple(v) for v in (a, mid + w, mid - w, tip, mid + up * 2, a + up)], mat)


def armour(a, b, stations, q0, q1, mat, thick=.014, n=6, wide=1.0, deep=1.0, bevel=.004):
    """Curved plate around the line from a to b. Angles run from the outer
    side (0) over the front (a quarter turn) to the inner side (a half turn)."""
    a, b = Vector(a), Vector(b)
    axis = (b - a).normalized()
    front = Vector((0, 0, 1))
    front = (front - axis * front.dot(axis)).normalized()
    across = Vector((1, 0, 0))
    across = (across - axis * across.dot(axis)).normalized()
    rows = []
    for s in stations:
        t, r = s[:2]
        c = a.lerp(b, t) + front * (s[2] if len(s) > 2 else 0)
        k0, k1 = (q0, q1) if len(s) < 5 else s[3:5]
        ring = lambda q, r: tuple(c + across * math.cos(q) * r * wide + front * math.sin(q) * r * deep)
        qs = [k0 + (k1 - k0) * i / n for i in range(n + 1)]
        rows.append([ring(q, r + thick) for q in qs] + [ring(q, r) for q in reversed(qs)])
    return surface(rows, mat, bevel=bevel)
