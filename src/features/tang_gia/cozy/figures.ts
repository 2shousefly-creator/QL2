import * as T from 'three';
import { RANK_STEPS } from '../../../game/rankBuilder';
import { RANK_FAMILIES } from '../../../game/rankFamilies';
import { breeds, skinColors, type Look } from './companions';

export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const o = new T.Group();
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
// One geometry per primitive, shared across the entire meadow. Independent kit for the portrait.
export class Kit {
  geo = {
    oval: new T.SphereGeometry(1, 16, 12),
    box: new T.BoxGeometry(1, 1, 1),
    cone: new T.ConeGeometry(1, 1, 16),
    tube: new T.CylinderGeometry(1, 1, 1, 20),
    ring: new T.TorusGeometry(1, 0.13, 6, 28),
    rock: new T.IcosahedronGeometry(1, 1),
  };
  mats = new Map<number, T.MeshStandardMaterial>();
  shape(
    p: T.Object3D,
    k: keyof Kit['geo'],
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    if (!this.mats.has(c)) this.mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.84 }));
    const o = new T.Mesh(this.geo[k], this.mats.get(c)!);
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.receiveShadow = true;
    o.castShadow = w + h + d > 0.23;
    p.add(o);
    return o;
  }
  oval = (p: T.Object3D, c: number, x: number, y: number, z: number, w: number, h: number, d: number) =>
    this.shape(p, 'oval', c, x, y, z, w, h, d);
  box = (p: T.Object3D, c: number, x: number, y: number, z: number, w: number, h: number, d: number) =>
    this.shape(p, 'box', c, x, y, z, w, h, d);
  // Batch rigid detail at its own pivot, retaining moving joints separately.
  batch(p: T.Group) {
    for (const g of Object.values(this.geo)) {
      const parts = p.children.filter(
        (m): m is T.Mesh<T.BufferGeometry, T.MeshStandardMaterial> =>
          m instanceof T.Mesh && m.geometry === g && !(m instanceof T.InstancedMesh),
      );
      if (parts.length < 3) continue;
      const inst = new T.InstancedMesh(g, this.mats.get(0xffffff) ?? this.white(), parts.length);
      parts.forEach((m, i) => {
        m.updateMatrix();
        inst.setMatrixAt(i, m.matrix);
        inst.setColorAt(i, m.material.color);
        p.remove(m);
      });
      inst.castShadow = parts.some((m) => m.castShadow);
      inst.receiveShadow = true;
      p.add(inst);
    }
  }
  white() {
    const m = new T.MeshStandardMaterial({ roughness: 0.84 });
    this.mats.set(0xffffff, m);
    return m;
  }
  dispose() {
    Object.values(this.geo).forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
  }
}
export function release(root: T.Object3D) {
  root.traverse((o) => {
    if (o instanceof T.InstancedMesh) o.dispose();
  });
  root.removeFromParent();
}
const umber = 0x38251d,
  cream = 0xfff3d5,
  gold = 0xffc349,
  red = 0xdc493d;
export function petRig(k: Kit, id: number, gear = 0, season = 'spring') {
  const { coat: c, trim: b, kind } = breeds[id],
    cat = kind === 'cat',
    dog = kind === 'dog',
    bird = kind === 'bird',
    rabbit = kind === 'rabbit',
    turtle = kind === 'turtle';
  const root = new T.Group(),
    model = group(root),
    chest = group(model, 0, turtle ? 0.2 : bird ? 0.45 : id === 1 ? 0.32 : 0.42);
  const head = group(chest, 0, turtle ? 0.02 : bird ? 0.29 : 0.245, bird ? 0.05 : turtle ? 0.33 : 0.34);
  const legs: T.Group[] = [],
    ears: T.Group[] = [],
    eyes: T.Group[] = [],
    tail = group(chest, 0, 0.025, -0.32);
  const o = k.oval;
  const scale = [1, 0.85, 1.14, 1.06, 0.8, 0.86, 0.8, 0.85, 0.67, 0.72, 0.64, 0.69][id];
  model.scale.setScalar(scale);
  const r = turtle ? 0.158 : bird ? 0.236 : id === 7 ? 0.325 : cat ? 0.29 : 0.268;
  o(chest, c, 0, 0, 0, bird ? 0.206 : 0.252, turtle ? 0.136 : 0.249, bird ? 0.219 : 0.407);
  o(chest, turtle ? 0xc5d36a : bird ? b : cream, 0, -0.048, 0.133, 0.19, 0.185, 0.242);
  o(head, c, 0, 0, 0, r * 1.07, r, r * 0.965);
  if (turtle) {
    o(chest, b, 0, 0.05, -0.04, 0.315, 0.206, 0.387);
    for (let i = -1; i <= 1; i++)
      for (const j of [-1, 1])
        o(chest, 0x90a64c, j * 0.104, 0.224 - Math.abs(i) * 0.03, i * 0.16 - 0.04, 0.098, 0.04, 0.096);
  } else if (bird) {
    o(head, b, 0, 0.16, 0.08, 0.153, 0.081, 0.153);
    o(head, 0xff922f, 0, -0.03, 0.233, 0.086, 0.093, 0.093);
    for (const s of [-1, 1]) o(tail, 0x248196, s * 0.049, -0.1, 0.012, 0.064, 0.28, 0.059).rotation.x = 0.53;
  } else {
    o(head, cat || rabbit ? 0xffb2a4 : 0x241d24, 0, -0.035, cat || rabbit ? 0.27 : 0.415, 0.049, 0.036, 0.04);
    if (dog) o(head, cream, 0, -0.072, 0.268, 0.15, 0.098, 0.154);
    o(head, 0xe77870, 0, -0.156, dog ? 0.32 : 0.207, 0.05, 0.053, 0.031);
    if (id === 1 || id === 3) o(head, b, 0, 0.049, 0.208, 0.071, 0.185, 0.06);
    if (id === 6) {
      o(head, b, 0.155, 0.13, 0.026, 0.152, 0.145, 0.2);
      o(chest, 0xd87c32, -0.12, 0.086, -0.12, 0.165, 0.167, 0.217);
    }
    if (id === 2)
      for (let i = 0; i < 7; i++)
        o(chest, 0xf5c773, 0.19 * Math.cos(i), 0.145, 0.2 + 0.126 * Math.sin(i), 0.104, 0.14, 0.098);
    if (id === 4 || id === 5)
      for (let j = -1; j <= 1; j++) {
        o(head, b, j * 0.069, 0.207, 0.164, 0.024, 0.068, 0.047).rotation.x = -0.4;
        o(chest, b, 0, 0.122, j * 0.147 - 0.055, 0.227, 0.127, 0.034);
      }
    if (rabbit) o(tail, cream, 0, 0.041, -0.074, 0.115, 0.105, 0.103);
    else
      for (let i = 0; i < 6; i++) {
        const y = i * 0.083,
          z = -0.085 - 0.15 * Math.sin(i * 0.53);
        o(tail, i === 5 && dog ? cream : cat && i % 2 ? b : c, 0, y, z, id === 2 ? 0.102 : 0.067, 0.115, 0.086);
      }
  }
  for (const s of [-1, 1]) {
    const eye = group(head, r * 0.45 * s, 0.019, r * 0.87);
    eyes.push(eye);
    o(eye, id === 3 ? 0x25a7ce : 0x241f26, 0, 0, 0, r * 0.155, r * 0.19, 0.025);
    o(eye, 0xffffff, 0.009, 0.016, 0.021, 0.012, 0.014, 0.009);
    if (!turtle && !bird) {
      const ear = group(head, s * 0.177, 0.164, 0);
      ears.push(ear);
      if (rabbit || id === 2) {
        o(ear, c, 0, 0.171, 0, 0.092, 0.245, 0.07);
        o(ear, rabbit ? 0xf4aa9c : 0xc18033, 0, 0.19, 0.04, 0.057, 0.165, 0.035);
      } else {
        k.shape(ear, 'cone', id === 6 && s === 1 ? b : c, 0, 0.08, 0, 0.126, 0.29, 0.1);
        k.shape(ear, 'cone', 0xe79988, 0, 0.08, 0.046, 0.079, 0.2, 0.057);
      }
      if (cat || rabbit) {
        o(head, cream, s * 0.05, -0.069, 0.227, 0.072, 0.051, 0.05);
        if (cat)
          for (const j of [-1, 1])
            k.box(head, umber, s * 0.21, -0.078 + j * 0.026, 0.207, 0.186, 0.008, 0.008).rotation.z = s * j * 0.13;
      }
    }
    if (bird) {
      const wing = group(chest, s * 0.16, 0.11, 0);
      ears.push(wing);
      o(wing, 0x169275, 0, -0.116, 0, 0.07, 0.19, 0.142);
      o(wing, 0x2285ae, 0, -0.21, -0.09, 0.055, 0.137, 0.086);
    }
    for (const f of bird ? [0] : [-1, 1]) {
      const leg = group(chest, s * (turtle ? 0.22 : 0.136), -0.055, f * 0.203);
      legs.push(leg);
      const length = chest.position.y - 0.12;
      o(leg, c, 0, -length * 0.47, 0, bird ? 0.026 : 0.083, length * 0.64, 0.084);
      o(leg, bird ? gold : turtle ? c : cream, 0, -length, 0.017, 0.09, 0.068, rabbit ? 0.137 : 0.099);
    }
  }
  if (gear) {
    const neck = group(chest, 0, 0.126, 0.246);
    if ([1, 2, 3, 8, 9].includes(gear)) {
      o(neck, gear === 1 ? 0x209681 : red, 0, 0, 0, 0.272, 0.075, 0.21);
      if (gear === 2) k.box(neck, red, -0.148, -0.09, 0.115, 0.106, 0.235, 0.045).rotation.z = -0.46;
      if (gear === 3)
        for (const s of [-1, 1])
          o(head, red, 0.15 + s * 0.06, 0.225, 0.128, 0.07, 0.05, 0.045).rotation.z = 0.39 * s;
      if (gear === 8 || gear === 9) o(neck, gold, 0, -0.088, 0.158, 0.056, 0.062, gear === 8 ? 0.013 : 0.057);
    }
    if (gear === 4 || gear === 5) {
      const col = gear === 4 ? 0xf0be60 : 0x647e42;
      k.shape(head, 'tube', col, 0, r * 0.84, 0, r * 1.46, 0.043, r * 1.46);
      o(head, col, 0, r * 0.88, 0, r * 0.88, r * 0.57, r * 0.88);
    }
    if (gear === 6) {
      o(chest, 0xffb717, 0, 0.034, -0.055, 0.288, 0.258, 0.39);
      o(head, 0xffb717, 0, 0.056, -0.057, r * 1.12, r * 1.02, r);
    }
    if (gear === 7) {
      k.box(chest, 0xa55730, 0, 0.261, -0.086, 0.34, 0.22, 0.386);
      k.box(chest, 0xffc65d, 0, 0.382, -0.116, 0.078, 0.025, 0.35);
    }
    if (gear === 10) {
      for (let i = 0; i < 6; i++)
        o(
          head,
          ({ spring: 0xfd83a4, summer: gold, autumn: 0xf07228, winter: 0xafd9ff } as Record<string, number>)[
            season
          ] || gold,
          -0.119 + 0.059 * Math.cos(i),
          r * 0.86 + 0.056 * Math.sin(i),
          r * 0.54,
          0.049,
          0.052,
          0.038,
        );
      o(head, cream, -0.119, r * 0.86, r * 0.61, 0.04, 0.04, 0.04);
    }
  }
  k.batch(chest);
  k.batch(head);
  k.batch(tail);
  function pose(t: number, speed: number, state: string, happy: boolean) {
    const sleep = state === 'nap',
      lay = sleep || state === 'rest',
      stride = t * (speed > 1.9 ? 15 : 9) + id,
      wave = Math.sin(stride);
    const hop = rabbit && speed > 0 ? Math.abs(wave) * 0.18 : 0;
    chest.position.y =
      (turtle ? 0.2 : bird ? 0.45 : id === 1 ? 0.32 : 0.42) -
      (lay && !bird && !turtle ? 0.148 : 0) +
      hop +
      (speed > 0 ? 0.032 * Math.abs(wave) : Math.sin(t * 2) * 0.008);
    chest.rotation.z = state === 'roll' ? t * 3 : 0;
    head.rotation.x =
      state === 'sniff' || state === 'feed' || state === 'drink' || state === 'groom'
        ? 0.58 + 0.17 * Math.sin(t * 8)
        : sleep
          ? 0.36
          : happy
            ? -0.33
            : Math.sin(t * 2) * 0.064;
    head.rotation.y = Math.sin(t * 1.48 + id) * 0.23;
    head.rotation.z = happy ? 0.18 * Math.sin(t * 4) : state === 'watch' ? 0.32 : 0;
    if (turtle) head.position.z = happy ? 0.2 : 0.339;
    eyes.forEach((e) => (e.scale.y = sleep || state === 'stroke' || (t + id) % 4.4 < 0.14 ? 0.1 : 1));
    ears.forEach(
      (e, i) =>
        (e.rotation.z =
          (i ? 1 : -1) *
          (bird
            ? speed
              ? 1.3 + Math.sin(t * 23) * 0.83
              : 0.21
            : id === 9 || id === 2
              ? 2.58
              : 0.36 + 0.087 * Math.sin(t * 5 + i))),
    );
    legs.forEach(
      (l, i) =>
        (l.rotation.x = lay
          ? -1.22
          : speed
            ? wave * (i === 0 || i === 3 ? 1 : -1) * 0.67
            : state === 'groom' && i === 1
              ? -1.75
              : 0),
    );
    tail.rotation.z = sleep ? 1.14 : Math.sin(t * (happy ? 13 : 3.4)) * (happy ? 0.94 : 0.32);
    tail.rotation.x = dog ? -0.28 : cat ? -0.48 : 0;
  }
  return { root, pose };
}

export function heroRig(k: Kit, look: Look, rank: number, rain: boolean) {
  const root = new T.Group(),
    hip = group(root, 0, 0.61),
    torso = group(hip),
    head = group(torso, 0, 0.721);
  const skin = skinColors[look.skin],
    outfit = look.autoRain && rain ? 4 : look.outfit;
  const top = [0x4b693d, 0x49805b, 0xfff6dd, 0xb1774b, 0xe2a635, 0x527aa6][outfit],
    bottom = outfit === 5 ? 0x3c5c79 : 0x304833;
  const o = k.oval,
    limbs: T.Group[] = [],
    eyes: T.Group[] = [];
  o(torso, top, 0, 0.24, 0, look.sex ? 0.222 : 0.25, 0.323, 0.162);
  k.shape(torso, 'tube', bottom, 0, 0.026, 0, 0.205, 0.14, 0.151);
  o(torso, skin, 0, 0.513, 0, 0.099, 0.115, 0.088);
  o(head, skin, 0, 0, 0, 0.243, 0.257, 0.233);
  o(head, umber, 0, 0.094, -0.037, 0.26, 0.214, 0.235);
  for (let j = -2; j <= 2; j++)
    o(
      head,
      umber,
      j * 0.083,
      0.166 + (look.hair === 1 ? j * 0.028 : 0),
      0.13 - Math.abs(j) * 0.024,
      0.085,
      0.088,
      0.079,
    );
  if (look.hair > 1)
    o(head, umber, 0, look.hair === 3 ? 0.219 : -0.061, -0.233, 0.135, look.hair === 3 ? 0.124 : 0.26, 0.132);
  o(head, 0xe69476, 0, -0.046, 0.224, 0.027, 0.02, 0.018);
  const smile = k.shape(head, 'ring', 0x8a4238, 0, -0.097, 0.208, 0.047, 0.022, 0.018);
  smile.scale.y = look.face === 2 ? 0.008 : 0.023;
  for (const side of [-1, 1]) {
    o(head, skin, side * 0.229, -0.031, 0, 0.051, 0.068, 0.038);
    o(head, 0xf49077, side * 0.137, -0.065, 0.18, 0.043, 0.017, 0.014);
    const eye = group(head, 0.093 * side, 0.008, 0.217);
    eyes.push(eye);
    o(eye, umber, 0, 0, 0, 0.021, look.face === 1 ? 0.037 : 0.029, 0.012);
    o(eye, 0xffffff, 0.005, 0.009, 0.012, 0.006, 0.007, 0.006);
    k.box(head, umber, side * 0.099, 0.067, 0.21, 0.054, 0.012, 0.014).rotation.z =
      side * (look.face === 2 ? 0.21 : -0.1);
    const arm = group(torso, side * 0.208, 0.403),
      leg = group(hip, side * 0.099, 0);
    limbs.push(arm, leg);
    o(arm, skin, 0, -0.201, 0, 0.068, 0.232, 0.069);
    if (outfit !== 2) o(arm, top, 0, -0.094, 0, 0.086, outfit === 4 || outfit === 0 ? 0.226 : 0.126, 0.089);
    o(arm, skin, 0, -0.431, 0, 0.069, 0.082, 0.064);
    o(leg, outfit === 2 ? skin : bottom, 0, -0.269, 0, 0.088, 0.304, 0.095);
    if (outfit === 2) k.shape(leg, 'tube', bottom, 0, -0.122, 0, 0.101, 0.26, 0.107);
    if (outfit === 3) k.shape(leg, 'tube', umber, 0, -0.422, 0, 0.103, 0.239, 0.112);
    o(leg, 0x302a26, 0, -0.54, 0.044, 0.094, 0.071, 0.15);
  }
  if (outfit === 0) {
    const badge = RANK_FAMILIES.find((family) => family.id === RANK_STEPS[rank]?.familyId)?.badge;
    k.box(torso, 0x9c2822, -0.11, 0.34, 0.143, 0.12, 0.09, 0.026);
    const n = Math.min(5, badge?.symbolCount ?? 1);
    for (let i = 0; i < n; i++)
      o(torso, gold, -0.11 + (i - (n - 1) / 2) * 0.023, 0.34, 0.161, 0.011, 0.014, 0.009);
    k.box(torso, 0x362f26, 0, 0.095, 0, 0.425, 0.066, 0.278);
    k.box(torso, gold, 0, 0.095, 0.15, 0.066, 0.049, 0.015);
  }
  const hat = outfit === 4 ? 2 : look.hat;
  if (hat) {
    const col = hat === 3 ? 0xf6cb83 : outfit === 4 ? top : 0x51663b;
    if (hat === 3) k.shape(head, 'cone', col, 0, 0.326, 0, 0.443, 0.323, 0.443);
    else {
      k.shape(head, 'tube', col, 0, 0.155, 0, hat === 1 ? 0.317 : 0.361, 0.046, hat === 1 ? 0.325 : 0.356);
      o(head, col, 0, 0.177, 0, 0.287, 0.207, 0.283);
      k.shape(head, 'tube', 0x364832, 0, 0.214, 0, 0.285, 0.05, 0.285);
      if (hat === 1) o(head, red, 0, 0.25, 0.277, 0.047, 0.048, 0.017);
    }
  }
  const cup = group(limbs[0], 0, -0.43, 0.055),
    book = group(torso, 0, 0.247, 0.38);
  k.shape(cup, 'tube', cream, 0, 0, 0, 0.061, 0.13, 0.061);
  o(cup, 0x956a38, 0, 0.067, 0, 0.05, 0.005, 0.05);
  for (const s of [-1, 1]) k.box(book, cream, s * 0.109, 0, 0, 0.223, 0.041, 0.309).rotation.z = s * 0.18;
  k.batch(torso);
  k.batch(head);
  function pose(t: number, speed: number, state: string) {
    const running = speed > 2.3,
      w = Math.sin(t * (running ? 12 : 8)),
      slow = Math.sin(t * 2.3);
    const bend = ['stroke', 'feed', 'rope', 'carrot', 'leaf', 'tunnel', 'wand'].includes(state);
    const seated = ['tea', 'read', 'sit'].includes(state),
      lie = state === 'nap',
      hold = state === 'cuddle';
    cup.visible = state === 'tea';
    book.visible = state === 'read';
    hip.position.y =
      (lie ? 0.701 : bend ? 0.397 : seated ? 0.52 : 0.61) + (speed ? Math.abs(w) * 0.055 : slow * 0.007);
    hip.rotation.x = lie ? -1.39 : 0;
    torso.rotation.x = bend ? 0.43 : running ? 0.18 : seated ? -0.08 : 0.018 * slow;
    head.rotation.x = bend ? 0.34 : hold || book.visible ? 0.21 : state === 'gaze' ? -0.19 : 0.047 * slow;
    head.rotation.y = Math.sin(t * 1.45) * 0.12;
    eyes.forEach((e) => (e.scale.y = lie || t % 4 < 0.119 ? 0.08 : 1));
    limbs.forEach((m, i) => {
      const s = i < 2 ? -1 : 1,
        arm = i % 2 === 0;
      m.rotation.x = arm
        ? speed
          ? s * w * 0.61
          : bend
            ? -1 + 0.21 * Math.sin(t * 6)
            : hold || book.visible
              ? -1.33
              : cup.visible && i === 0
                ? -1.51 + slow * 0.42
                : state === 'wave' || state === 'call' || state === 'stretch' || state === 'throw'
                  ? i === 0 || state === 'stretch'
                    ? -2.33 + slow * 0.4
                    : 0
                  : lie
                    ? -1.77
                    : 0
        : speed
          ? -s * w * (running ? 0.88 : 0.55)
          : seated
            ? -1.38
            : bend
              ? -0.81
              : lie
                ? 0.21
                : 0;
      m.rotation.z = arm ? (state === 'stretch' ? s * 0.53 : hold ? -s * 0.2 : s * 0.11) : 0;
    });
  }
  return { root, pose };
}
