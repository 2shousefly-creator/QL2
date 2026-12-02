import * as THREE from 'three';
import type { CropId } from '../farmTypes';
import type { MobilePlot } from '../mobile/mobileTypes';

export type CropMorphStage =
  | 'seeded'
  | 'sprout'
  | 'young'
  | 'budding'
  | 'fruiting_early'
  | 'ripening'
  | 'ready';

export const CROP_MORPH_STAGES: readonly CropMorphStage[] = [
  'seeded',
  'sprout',
  'young',
  'budding',
  'fruiting_early',
  'ripening',
  'ready',
] as const;

export function resolveCropMorphStage(status: MobilePlot['status'], growth: number): CropMorphStage {
  if (status === 'ready') return 'ready';
  const g = THREE.MathUtils.clamp(growth, 0, 1);
  if (g < 0.08) return 'seeded';
  if (g < 0.24) return 'sprout';
  if (g < 0.44) return 'young';
  if (g < 0.64) return 'budding';
  if (g < 0.82) return 'fruiting_early';
  return 'ripening';
}

const STAGE_SCALE_INTERVALS: readonly {
  maxG: number;
  minG: number;
  xz0: number;
  xz1: number;
  y0: number;
  y1: number;
}[] = [
  { minG: 0.0, maxG: 0.08, xz0: 0.94, xz1: 1.08, y0: 0.92, y1: 1.12 },
  { minG: 0.08, maxG: 0.24, xz0: 0.78, xz1: 1.08, y0: 0.72, y1: 1.1 },
  { minG: 0.24, maxG: 0.44, xz0: 0.82, xz1: 1.06, y0: 0.78, y1: 1.08 },
  { minG: 0.44, maxG: 0.64, xz0: 0.86, xz1: 1.05, y0: 0.84, y1: 1.06 },
  { minG: 0.64, maxG: 0.82, xz0: 0.9, xz1: 1.04, y0: 0.88, y1: 1.05 },
  { minG: 0.82, maxG: 1.0, xz0: 0.95, xz1: 1.03, y0: 0.94, y1: 1.04 },
];

export function resolveCropContinuousScale(
  status: MobilePlot['status'],
  growth: number
): { scaleXZ: number; scaleY: number } {
  if (status === 'ready') {
    return { scaleXZ: 1.06, scaleY: 1.06 };
  }
  const g = THREE.MathUtils.clamp(growth, 0, 1);
  for (let i = 0; i < STAGE_SCALE_INTERVALS.length; i++) {
    const seg = STAGE_SCALE_INTERVALS[i];
    if (g < seg.maxG || i === STAGE_SCALE_INTERVALS.length - 1) {
      const t = THREE.MathUtils.clamp((g - seg.minG) / (seg.maxG - seg.minG), 0, 1);
      return {
        scaleXZ: THREE.MathUtils.lerp(seg.xz0, seg.xz1, t),
        scaleY: THREE.MathUtils.lerp(seg.y0, seg.y1, t),
      };
    }
  }
  return { scaleXZ: 1.03, scaleY: 1.04 };
}

type PoolGeoKey =
  | 'pitRim'
  | 'pitCenter'
  | 'clod'
  | 'sphere'
  | 'sphereLow'
  | 'ico1'
  | 'ico2'
  | 'dodeca'
  | 'coneUp'
  | 'coneDown'
  | 'stem'
  | 'trunk'
  | 'capsule'
  | 'box'
  | 'torus'
  | 'leafBlade'
  | 'ribbedPumpkin'
  | 'spikyDurian';

function buildArchedLeafBladeGeo(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(1, 1, 3, 4);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, 0.5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i); // 0..1 from petiole base to tip
    const taper = Math.sin(Math.pow(z, 0.8) * Math.PI);
    const widthCurve = Math.max(0.14, taper);
    pos.setX(i, x * widthCurve);
    const arch = Math.sin(z * Math.PI * 0.85) * 0.16 - z * z * 0.12;
    const vFold = Math.abs(x) * 0.08;
    pos.setY(i, arch + vFold);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildRibbedPumpkinGeo(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 18, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const theta = Math.atan2(z, x);
    const rHoriz = Math.hypot(x, z);
    const latWeight = Math.min(1, rHoriz * 1.15);
    const rib = 1 + 0.11 * Math.cos(8 * theta) * latWeight;
    pos.setX(i, x * rib);
    pos.setZ(i, z * rib);
    pos.setY(i, y * (1 - 0.08 * (1 - latWeight)));
  }
  geo.computeVertexNormals();
  return geo;
}

function buildSpikyDurianGeo(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const pos = geo.attributes.position;
  const spikeMap = new Map<string, number>();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
    let mult = spikeMap.get(key);
    if (mult === undefined) {
      const h = Math.abs(Math.sin(x * 19.3 + y * 37.7 + z * 53.1));
      mult = h > 0.42 ? 1.32 : 0.93;
      spikeMap.set(key, mult);
    }
    pos.setXYZ(i, x * mult, y * mult * 1.14, z * mult);
  }
  geo.computeVertexNormals();
  return geo;
}

export class CropMeshAssetPool {
  private readonly geos: Record<PoolGeoKey, THREE.BufferGeometry>;
  private readonly mats = new Map<string, THREE.MeshStandardMaterial>();

  constructor() {
    const pitRim = new THREE.TorusGeometry(0.28, 0.072, 12, 24);
    pitRim.rotateX(Math.PI / 2);
    const pitCenter = new THREE.CircleGeometry(0.25, 20);
    pitCenter.rotateX(-Math.PI / 2);

    const coneUp = new THREE.ConeGeometry(1, 1, 10);
    coneUp.translate(0, 0.5, 0);
    const coneDown = new THREE.ConeGeometry(1, 1, 10);
    coneDown.rotateX(Math.PI);
    coneDown.translate(0, -0.5, 0);

    const stem = new THREE.CylinderGeometry(0.72, 1.0, 1, 8);
    stem.translate(0, 0.5, 0);
    const trunk = new THREE.CylinderGeometry(0.6, 1.08, 1, 10);
    trunk.translate(0, 0.5, 0);

    this.geos = {
      pitRim,
      pitCenter,
      clod: new THREE.DodecahedronGeometry(1, 1),
      sphere: new THREE.SphereGeometry(1, 12, 10),
      sphereLow: new THREE.SphereGeometry(1, 8, 6),
      ico1: new THREE.IcosahedronGeometry(1, 1),
      ico2: new THREE.IcosahedronGeometry(1, 2),
      dodeca: new THREE.DodecahedronGeometry(1, 1),
      coneUp,
      coneDown,
      stem,
      trunk,
      capsule: new THREE.CapsuleGeometry(0.5, 0.7, 5, 8),
      box: new THREE.BoxGeometry(1, 1, 1),
      torus: new THREE.TorusGeometry(1, 0.14, 6, 14),
      leafBlade: buildArchedLeafBladeGeo(),
      ribbedPumpkin: buildRibbedPumpkinGeo(),
      spikyDurian: buildSpikyDurianGeo(),
    };
  }

  getGeo(key: PoolGeoKey): THREE.BufferGeometry {
    return this.geos[key];
  }

  getMat(
    hex: number,
    roughness = 0.7,
    opts?: { metalness?: number; side?: THREE.Side; emissive?: number; emissiveIntensity?: number }
  ): THREE.MeshStandardMaterial {
    const side = opts?.side ?? THREE.FrontSide;
    const metal = opts?.metalness ?? 0;
    const em = opts?.emissive ?? 0;
    const ei = opts?.emissiveIntensity ?? 0;
    const key = `${hex}_${roughness.toFixed(2)}_${metal.toFixed(2)}_${side}_${em}_${ei.toFixed(2)}`;
    let mat = this.mats.get(key);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        color: hex,
        roughness,
        metalness: metal,
        side,
        ...(em > 0 ? { emissive: new THREE.Color(em), emissiveIntensity: ei } : {}),
      });
      this.mats.set(key, mat);
    }
    return mat;
  }

  stats(): { geometries: number; materials: number } {
    return {
      geometries: Object.keys(this.geos).length,
      materials: this.mats.size,
    };
  }

  dispose() {
    for (const g of Object.values(this.geos)) g.dispose();
    for (const m of this.mats.values()) m.dispose();
    this.mats.clear();
  }
}

function addPart(
  parent: THREE.Object3D,
  pool: CropMeshAssetPool,
  geoKey: PoolGeoKey,
  mat: THREE.MeshStandardMaterial,
  pos: [number, number, number],
  scale: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
  castShadow = false
): THREE.Mesh {
  const m = new THREE.Mesh(pool.getGeo(geoKey), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  if (rot[0] !== 0 || rot[1] !== 0 || rot[2] !== 0) {
    m.rotation.set(rot[0], rot[1], rot[2]);
  }
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function stageIndex(stage: CropMorphStage): number {
  return CROP_MORPH_STAGES.indexOf(stage);
}

// Color helpers kept cohesive across botanical stages
const C = {
  soilClod: 0x57361e,
  darkPit: 0x2b170b,
  stemYoung: 0x76d654,
  stem: 0x4ca638,
  trunk: 0x7a4d29,
  trunkDark: 0x5c371c,
  leafSpring: 0x84e058,
  leafLight: 0x68cc48,
  leafMid: 0x48a83c,
  leafDark: 0x2f7d36,
  leafBronze: 0xb86d35,
  flowerWhite: 0xffffff,
  flowerCream: 0xfef3c7,
  flowerYellow: 0xfde047,
  flowerPink: 0xf9a8d4,
  flowerRose: 0xfb7185,
  flowerLavender: 0xe9d5ff,
};

function buildSeededStage(pool: CropMeshAssetPool, cropId: CropId): THREE.Group {
  const g = new THREE.Group();
  const clodMat = pool.getMat(C.soilClod, 0.92);
  const pitMat = pool.getMat(C.darkPit, 0.96);

  addPart(g, pool, 'pitRim', clodMat, [0, 0.035, 0], [1, 1, 1]);
  addPart(g, pool, 'pitCenter', pitMat, [0, 0.015, 0], [1, 1, 1]);

  for (let c = 0; c < 10; c++) {
    const ang = (c / 10) * Math.PI * 2 + 0.3;
    const sc = 0.045 + (c % 3) * 0.008;
    addPart(g, pool, 'clod', clodMat, [Math.cos(ang) * 0.32, 0.04, Math.sin(ang) * 0.32], [sc, sc * 0.85, sc]);
  }

  const seedGroup = new THREE.Group();
  seedGroup.position.y = 0.07;
  const leafTipMat = pool.getMat(C.leafSpring, 0.62);

  switch (cropId) {
    case 'carrot': {
      addPart(seedGroup, pool, 'capsule', pool.getMat(0xd6a468, 0.45), [0, 0, 0], [0.09, 0.14, 0.09], [0, 0, -0.35]);
      addPart(seedGroup, pool, 'coneUp', leafTipMat, [0.05, 0.07, 0], [0.025, 0.08, 0.025]);
      break;
    }
    case 'cabbage': {
      addPart(seedGroup, pool, 'sphere', pool.getMat(0x5c2c16, 0.28), [0, 0.02, 0], [0.085, 0.085, 0.085]);
      break;
    }
    case 'potato': {
      addPart(seedGroup, pool, 'sphere', pool.getMat(0xc99c62, 0.8), [0, 0, 0], [0.15, 0.095, 0.11], [0, 0.4, 0]);
      addPart(seedGroup, pool, 'coneUp', leafTipMat, [0.06, 0.07, 0.03], [0.022, 0.065, 0.022]);
      addPart(seedGroup, pool, 'coneUp', leafTipMat, [-0.05, 0.06, -0.02], [0.02, 0.055, 0.02]);
      break;
    }
    case 'tomato': {
      addPart(seedGroup, pool, 'sphere', pool.getMat(0xfde68a, 0.55), [0, 0.02, 0], [0.08, 0.032, 0.11], [0.65, 0, 0]);
      break;
    }
    case 'strawberry': {
      addPart(seedGroup, pool, 'coneUp', pool.getMat(0xe11d48, 0.38), [0, -0.02, 0], [0.078, 0.135, 0.078], [0, 0, 0.25]);
      break;
    }
    case 'corn': {
      addPart(seedGroup, pool, 'box', pool.getMat(0xfacc15, 0.32), [0, 0.02, 0], [0.095, 0.14, 0.065], [0, 0, -0.15]);
      addPart(seedGroup, pool, 'box', pool.getMat(0xfef9c3, 0.45), [0, -0.03, 0], [0.06, 0.05, 0.07]);
      break;
    }
    case 'pumpkin': {
      addPart(seedGroup, pool, 'sphere', pool.getMat(0xfef3c7, 0.48), [0, 0.02, 0], [0.09, 0.035, 0.16], [0.55, 0, 0]);
      break;
    }
    case 'watermelon': {
      addPart(seedGroup, pool, 'sphere', pool.getMat(0x1f2937, 0.25), [0, 0.02, 0], [0.07, 0.03, 0.125], [0.6, 0, 0]);
      break;
    }
    case 'pineapple': {
      for (let l = 0; l < 5; l++) {
        const ang = (l / 5) * Math.PI * 2;
        addPart(
          seedGroup,
          pool,
          'coneUp',
          leafTipMat,
          [Math.cos(ang) * 0.045, -0.02, Math.sin(ang) * 0.045],
          [0.036, 0.2, 0.036],
          [Math.sin(ang) * 0.42, 0, -Math.cos(ang) * 0.42]
        );
      }
      break;
    }
    case 'banana': {
      addPart(seedGroup, pool, 'sphere', pool.getMat(0x6b4423, 0.85), [0, 0, 0], [0.11, 0.1, 0.11]);
      addPart(seedGroup, pool, 'coneUp', leafTipMat, [0, 0.06, 0], [0.042, 0.16, 0.042]);
      break;
    }
    case 'orange': {
      addPart(seedGroup, pool, 'coneUp', pool.getMat(0xfef9c3, 0.35), [0, -0.03, 0], [0.065, 0.14, 0.065], [0, 0, -0.3]);
      break;
    }
    case 'mango': {
      addPart(seedGroup, pool, 'sphere', pool.getMat(0xd6b078, 0.82), [0, 0.02, 0], [0.11, 0.055, 0.2], [0.45, 0, 0]);
      break;
    }
    case 'apple': {
      addPart(seedGroup, pool, 'coneUp', pool.getMat(0x5c2d16, 0.25), [0, -0.03, 0], [0.058, 0.135, 0.058], [0, 0, 0.22]);
      break;
    }
    case 'pear': {
      addPart(seedGroup, pool, 'coneUp', pool.getMat(0x3b1f10, 0.28), [0, -0.03, 0], [0.05, 0.145, 0.05], [0, 0, -0.22]);
      break;
    }
    case 'grape': {
      addPart(seedGroup, pool, 'dodeca', pool.getMat(0x7c4a26, 0.65), [0, 0.02, 0], [0.068, 0.1, 0.068]);
      break;
    }
    case 'dragon_fruit': {
      addPart(seedGroup, pool, 'capsule', pool.getMat(0xf59e0b, 0.45), [0, 0.01, 0], [0.085, 0.135, 0.085], [0, 0, 0.4]);
      addPart(seedGroup, pool, 'stem', pool.getMat(0xfde047, 0.45), [-0.06, 0.04, 0], [0.008, 0.14, 0.008], [0, 0, 0.4]);
      break;
    }
    case 'avocado': {
      addPart(seedGroup, pool, 'sphere', pool.getMat(0x7c4523, 0.35), [0, 0.02, 0], [0.135, 0.155, 0.135]);
      addPart(seedGroup, pool, 'box', pool.getMat(0x45220e, 0.7), [0, 0.07, 0], [0.018, 0.2, 0.04]);
      break;
    }
    case 'durian': {
      addPart(seedGroup, pool, 'capsule', pool.getMat(0x6b2f16, 0.28), [0, 0.02, 0], [0.15, 0.13, 0.15], [0, 0, 0.3]);
      break;
    }
    case 'mangosteen': {
      addPart(seedGroup, pool, 'sphere', pool.getMat(0x581c87, 0.42), [0, 0.01, 0], [0.11, 0.082, 0.088]);
      break;
    }
  }

  g.add(seedGroup);
  return g;
}

// =========================================================================
// PER-CROP BOTANICAL BUILDERS (stages: sprout .. ready)
// =========================================================================

function buildCarrot(pool: CropMeshAssetPool, stage: CropMorphStage, g: THREE.Group) {
  const si = stageIndex(stage);
  const leafMat = pool.getMat(C.leafLight, 0.66, { side: THREE.DoubleSide });
  const darkLeafMat = pool.getMat(C.leafMid, 0.7, { side: THREE.DoubleSide });
  const spots: [number, number][] = [
    [-0.28, -0.25],
    [0.28, -0.25],
    [-0.28, 0.25],
    [0.28, 0.25],
  ];

  if (stage === 'sprout') {
    for (const [x, z] of spots) {
      addPart(g, pool, 'stem', pool.getMat(C.stemYoung, 0.65), [x, 0, z], [0.014, 0.14, 0.014]);
      for (const side of [-1, 1]) {
        addPart(
          g,
          pool,
          'leafBlade',
          leafMat,
          [x, 0.13, z],
          [0.065, 0.5, 0.16],
          [-0.28, side * 1.15, 0]
        );
      }
    }
    return;
  }

  const frondCount = si === 2 ? 4 : si === 3 ? 6 : 7;
  const frondLen = si === 2 ? 0.24 : si === 3 ? 0.36 : si === 4 ? 0.42 : 0.48;
  const shoulderHex = stage === 'fruiting_early' ? 0xfdba74 : stage === 'ripening' ? 0xfb923c : 0xea580c;
  const shoulderMat = pool.getMat(shoulderHex, 0.34);

  for (let pIdx = 0; pIdx < spots.length; pIdx++) {
    const [x, z] = spots[pIdx];
    if (si >= 4) {
      const shR = stage === 'fruiting_early' ? 0.085 : stage === 'ripening' ? 0.12 : 0.155;
      const shH = stage === 'fruiting_early' ? 0.1 : stage === 'ripening' ? 0.16 : 0.22;
      addPart(g, pool, 'coneDown', shoulderMat, [x, shH * 0.55, z], [shR, shH, shR], [0, 0, 0], true);
      addPart(g, pool, 'sphere', shoulderMat, [x, shH * 0.55, z], [shR * 0.96, shR * 0.36, shR * 0.96], [0, 0, 0], true);
    } else if (stage === 'budding') {
      // Pale emerging root crown collar
      addPart(g, pool, 'sphereLow', pool.getMat(0xe5e7eb, 0.7), [x, 0.03, z], [0.065, 0.04, 0.065]);
    }

    const crownY = si >= 4 ? (stage === 'fruiting_early' ? 0.08 : 0.12) : 0.02;
    for (let b = 0; b < frondCount; b++) {
      const yaw = (b / frondCount) * Math.PI * 2 + pIdx * 0.4;
      const pitch = -0.55 - (b % 2) * 0.28;
      addPart(
        g,
        pool,
        'leafBlade',
        b % 2 === 0 ? leafMat : darkLeafMat,
        [x, crownY, z],
        [0.09 + si * 0.008, 0.85, frondLen],
        [pitch, yaw, 0],
        si >= 3
      );
    }
  }
}

function buildCabbage(pool: CropMeshAssetPool, stage: CropMorphStage, g: THREE.Group) {
  const si = stageIndex(stage);
  const outerMat = pool.getMat(C.leafMid, 0.65, { side: THREE.DoubleSide });
  const innerMat = pool.getMat(si >= 5 ? 0xbef264 : C.leafSpring, 0.42, { side: THREE.DoubleSide });
  const spots: [number, number][] = [
    [-0.31, -0.28],
    [0.31, 0.28],
    [-0.29, 0.29],
    [0.29, -0.29],
  ];

  if (stage === 'sprout') {
    for (const [ox, oz] of spots) {
      addPart(g, pool, 'stem', pool.getMat(C.stemYoung, 0.7), [ox, 0, oz], [0.02, 0.09, 0.02]);
      addPart(g, pool, 'sphereLow', innerMat, [ox - 0.055, 0.09, oz], [0.075, 0.025, 0.06]);
      addPart(g, pool, 'sphereLow', innerMat, [ox + 0.055, 0.09, oz], [0.075, 0.025, 0.06]);
    }
    return;
  }

  for (let idx = 0; idx < spots.length; idx++) {
    const [ox, oz] = spots[idx];
    const outerCount = si === 2 ? 5 : 6;
    const outerLen = si === 2 ? 0.22 : si === 3 ? 0.28 : 0.34;
    const outerPitch = si === 2 ? -0.18 : si === 3 ? -0.45 : -0.35;

    for (let l = 0; l < outerCount; l++) {
      const yaw = (l / outerCount) * Math.PI * 2 + idx * 0.3;
      addPart(
        g,
        pool,
        'leafBlade',
        outerMat,
        [ox, 0.03, oz],
        [0.19, 1.1, outerLen],
        [outerPitch, yaw, 0],
        si >= 3
      );
    }

    if (si === 3) {
      // Upright cupping middle leaves
      for (let l = 0; l < 4; l++) {
        const yaw = (l / 4) * Math.PI * 2 + 0.4;
        addPart(g, pool, 'leafBlade', innerMat, [ox, 0.06, oz], [0.16, 1.2, 0.22], [-0.95, yaw, 0], true);
      }
    } else if (si >= 4) {
      const headR = si === 4 ? 0.14 : si === 5 ? 0.19 : 0.24;
      addPart(g, pool, 'ico2', innerMat, [ox, headR * 0.92, oz], [headR, headR * 0.92, headR], [0, idx, 0], true);
      // Cupping wrapper leaves hugging the cabbage head
      for (let w = 0; w < 4; w++) {
        const ang = (w / 4) * Math.PI * 2 + 0.35;
        addPart(
          g,
          pool,
          'leafBlade',
          pool.getMat(0x65c94d, 0.56, { side: THREE.DoubleSide }),
          [ox + Math.cos(ang) * (headR * 0.35), 0.04, oz + Math.sin(ang) * (headR * 0.35)],
          [headR * 1.15, 1.2, headR * 1.45],
          [-1.08, -ang + Math.PI / 2, 0]
        );
      }
    }
  }
}

function buildPotato(pool: CropMeshAssetPool, stage: CropMorphStage, g: THREE.Group) {
  const si = stageIndex(stage);
  const mounds: [number, number][] = [
    [-0.28, -0.24],
    [0.28, 0.24],
    [0.02, -0.02],
  ];
  const hillMat = pool.getMat(0x52341d, 0.94);
  const shootMat = pool.getMat(0x6bc94a, 0.68);
  const bushMat = pool.getMat(si === 5 ? 0x619e3c : C.leafDark, 0.74);
  const tuberMat = pool.getMat(stage === 'fruiting_early' ? 0xe7c697 : 0xd4a05e, 0.65);

  if (stage === 'sprout') {
    for (const [ox, oz] of mounds) {
      addPart(g, pool, 'sphereLow', hillMat, [ox, 0.01, oz], [0.16, 0.06, 0.16]);
      for (let s = 0; s < 2; s++) {
        const sx = ox + (s - 0.5) * 0.08;
        addPart(g, pool, 'stem', pool.getMat(0x5b6b2f, 0.75), [sx, 0.05, oz], [0.018, 0.12, 0.018]);
        addPart(g, pool, 'sphereLow', shootMat, [sx, 0.17, oz], [0.055, 0.025, 0.04]);
      }
    }
    return;
  }

  for (let mIdx = 0; mIdx < mounds.length; mIdx++) {
    const [ox, oz] = mounds[mIdx];
    const moundR = 0.2 + si * 0.015;
    addPart(g, pool, 'sphereLow', hillMat, [ox, 0.015, oz], [moundR, 0.085, moundR]);

    const foliageR = si === 2 ? 0.16 : si === 3 ? 0.24 : si === 4 ? 0.26 : si === 5 ? 0.25 : 0.23;
    const stemCount = si === 2 ? 2 : 3;
    for (let st = 0; st < stemCount; st++) {
      const ang = (st / stemCount) * Math.PI * 2 + mIdx;
      const fx = ox + Math.cos(ang) * (si === 2 ? 0.06 : 0.09);
      const fz = oz + Math.sin(ang) * (si === 2 ? 0.06 : 0.09);
      addPart(g, pool, 'stem', pool.getMat(C.stem, 0.76), [ox, 0.05, oz], [0.022, 0.18 + si * 0.02, 0.022], [Math.sin(ang) * 0.35, 0, -Math.cos(ang) * 0.35]);
      addPart(g, pool, 'ico1', st === 0 ? bushMat : pool.getMat(C.leafMid, 0.72), [fx, 0.16 + si * 0.025, fz], [foliageR, foliageR * 0.78, foliageR], [0, st, 0], true);
    }

    if (stage === 'budding') {
      const flMat = pool.getMat(C.flowerLavender, 0.45);
      addPart(g, pool, 'sphereLow', flMat, [ox + 0.08, 0.38, oz - 0.05], [0.052, 0.028, 0.052]);
      addPart(g, pool, 'sphereLow', pool.getMat(C.flowerYellow, 0.4), [ox + 0.08, 0.395, oz - 0.05], [0.02, 0.02, 0.02]);
      addPart(g, pool, 'sphereLow', flMat, [ox - 0.07, 0.35, oz + 0.08], [0.048, 0.026, 0.048]);
    }

    if (si >= 4) {
      const spudCount = si === 4 ? 2 : si === 5 ? 3 : 4;
      const spudSc = si === 4 ? 0.068 : si === 5 ? 0.092 : 0.115;
      for (let sp = 0; sp < spudCount; sp++) {
        const ang = (sp / spudCount) * Math.PI * 2 + 0.4 + mIdx;
        addPart(
          g,
          pool,
          'sphere',
          tuberMat,
          [ox + Math.cos(ang) * 0.19, 0.065, oz + Math.sin(ang) * 0.19],
          [spudSc * 1.25, spudSc * 0.8, spudSc * 0.92],
          [0.2, ang, 0],
          si >= 5
        );
      }
    }
  }
}

function buildTomato(pool: CropMeshAssetPool, stage: CropMorphStage, g: THREE.Group) {
  const si = stageIndex(stage);
  const spots: [number, number][] = [
    [-0.28, -0.22],
    [0.28, 0.22],
  ];
  const stemMat = pool.getMat(C.stem, 0.7);
  const bushMat = pool.getMat(C.leafDark, 0.72);
  const leafLightMat = pool.getMat(C.leafMid, 0.68);
  const trunkMat = pool.getMat(C.trunk, 0.85);

  if (stage === 'sprout') {
    for (const [ox, oz] of spots) {
      addPart(g, pool, 'stem', stemMat, [ox, 0, oz], [0.018, 0.22, 0.018]);
      for (let k = 0; k < 3; k++) {
        const yaw = (k / 3) * Math.PI * 2;
        addPart(
          g,
          pool,
          'leafBlade',
          pool.getMat(C.leafSpring, 0.65, { side: THREE.DoubleSide }),
          [ox, 0.18, oz],
          [0.08, 0.7, 0.18],
          [-0.25, yaw, 0]
        );
      }
    }
    return;
  }

  for (let pIdx = 0; pIdx < spots.length; pIdx++) {
    const [ox, oz] = spots[pIdx];
    const stakeH = si === 2 ? 0.65 : si === 3 ? 0.86 : 0.94;
    addPart(g, pool, 'stem', trunkMat, [ox, 0, oz], [0.03, stakeH, 0.03], [0, 0, 0], true);
    if (si >= 3) {
      // Crossbar tie on stake
      addPart(g, pool, 'box', trunkMat, [ox, stakeH * 0.68, oz], [0.24, 0.025, 0.025]);
    }

    const puffScale = si === 2 ? 0.18 : si === 3 ? 0.25 : si === 4 ? 0.29 : 0.31;
    addPart(g, pool, 'ico1', bushMat, [ox, 0.28 + si * 0.04, oz], [puffScale, puffScale * 0.95, puffScale], [0, pIdx, 0], true);
    if (si >= 3) {
      addPart(g, pool, 'ico1', leafLightMat, [ox + 0.06, 0.52 + si * 0.03, oz - 0.04], [puffScale * 0.82, puffScale * 0.8, puffScale * 0.82], [0, pIdx + 1, 0], true);
    }

    if (stage === 'budding') {
      const flMat = pool.getMat(C.flowerYellow, 0.42);
      for (let k = 0; k < 4; k++) {
        const ang = (k / 4) * Math.PI * 2 + 0.4;
        addPart(g, pool, 'sphereLow', flMat, [ox + Math.cos(ang) * 0.23, 0.36 + (k % 2) * 0.18, oz + Math.sin(ang) * 0.23], [0.045, 0.025, 0.045]);
      }
    }

    if (si >= 4) {
      const fHex = stage === 'fruiting_early' ? 0x65a30d : stage === 'ripening' ? 0xf97316 : 0xdc2626;
      const fR = stage === 'fruiting_early' ? 0.058 : stage === 'ripening' ? 0.08 : 0.098;
      const fMat = pool.getMat(fHex, 0.28);
      const count = si >= 5 ? 5 : 4;
      for (let k = 0; k < count; k++) {
        const ang = (k / count) * Math.PI * 2 + pIdx * 0.5;
        const fy = 0.28 + (k % 3) * 0.16;
        const fx = ox + Math.cos(ang) * 0.24;
        const fz = oz + Math.sin(ang) * 0.24;
        addPart(g, pool, 'sphere', fMat, [fx, fy, fz], [fR, fR * 0.92, fR], [0, 0, 0], si >= 5);
        addPart(g, pool, 'coneUp', leafLightMat, [fx, fy + fR * 0.85, fz], [fR * 0.4, fR * 0.35, fR * 0.4]);
      }
    }
  }
}

function buildStrawberry(pool: CropMeshAssetPool, stage: CropMorphStage, g: THREE.Group) {
  const si = stageIndex(stage);
  const clumps: [number, number][] = [
    [-0.3, -0.25],
    [0.3, -0.22],
    [-0.24, 0.28],
    [0.26, 0.26],
  ];
  const leafMat = pool.getMat(C.leafLight, 0.65);

  if (stage === 'sprout') {
    for (const [ox, oz] of clumps) {
      addPart(g, pool, 'stem', pool.getMat(C.stemYoung, 0.68), [ox, 0, oz], [0.016, 0.065, 0.016]);
      for (let l = 0; l < 3; l++) {
        const ang = (l / 3) * Math.PI * 2;
        addPart(
          g,
          pool,
          'sphereLow',
          pool.getMat(C.leafSpring, 0.62),
          [ox + Math.cos(ang) * 0.058, 0.068, oz + Math.sin(ang) * 0.058],
          [0.058, 0.032, 0.046],
          [0, -ang, 0.12]
        );
      }
    }
    return;
  }

  for (let idx = 0; idx < clumps.length; idx++) {
    const [ox, oz] = clumps[idx];
    const clumpR = si === 2 ? 0.14 : si === 3 ? 0.19 : 0.22;
    addPart(g, pool, 'ico1', leafMat, [ox, clumpR * 0.68, oz], [clumpR * 1.2, clumpR * 0.75, clumpR * 1.2], [0, idx, 0], si >= 3);

    if (stage === 'budding') {
      for (let f = 0; f < 3; f++) {
        const ang = (f / 3) * Math.PI * 2 + idx;
        const fx = ox + Math.cos(ang) * 0.17;
        const fz = oz + Math.sin(ang) * 0.17;
        addPart(g, pool, 'sphereLow', pool.getMat(C.flowerWhite, 0.4), [fx, 0.21, fz], [0.046, 0.02, 0.046]);
        addPart(g, pool, 'sphereLow', pool.getMat(C.flowerYellow, 0.35), [fx, 0.225, fz], [0.02, 0.018, 0.02]);
      }
    }

    if (si >= 4) {
      const berryHex = stage === 'fruiting_early' ? 0xd9f99d : stage === 'ripening' ? 0xfb7185 : 0xe11d48;
      const berryMat = pool.getMat(berryHex, 0.3);
      const bScale = si === 4 ? 0.045 : si === 5 ? 0.062 : 0.078;
      const bCount = si === 6 ? 4 : 3;
      for (let b = 0; b < bCount; b++) {
        const ang = (b / bCount) * Math.PI * 2 + idx * 0.6;
        const bx = ox + Math.cos(ang) * 0.21;
        const bz = oz + Math.sin(ang) * 0.21;
        addPart(g, pool, 'coneDown', berryMat, [bx, 0.15, bz], [bScale, bScale * 1.65, bScale], [0, 0, 0], si >= 5);
        addPart(g, pool, 'sphereLow', leafMat, [bx, 0.155, bz], [bScale * 0.72, bScale * 0.24, bScale * 0.72]);
      }
    }
  }
}

function buildCorn(pool: CropMeshAssetPool, stage: CropMorphStage, g: THREE.Group) {
  const si = stageIndex(stage);
  const spots: [number, number][] = [
    [-0.3, -0.26],
    [0.3, -0.24],
    [-0.24, 0.3],
    [0.28, 0.26],
  ];
  const bladeMat = pool.getMat(C.leafLight, 0.65, { side: THREE.DoubleSide });
  const stalkMat = pool.getMat(C.stem, 0.72);

  if (stage === 'sprout') {
    for (let i = 0; i < spots.length; i++) {
      const [ox, oz] = spots[i];
      addPart(g, pool, 'stem', pool.getMat(C.leafSpring, 0.64), [ox, 0, oz], [0.022, 0.24, 0.022]);
      addPart(g, pool, 'leafBlade', bladeMat, [ox, 0.14, oz], [0.06, 0.6, 0.22], [-0.4, i * 1.4, 0]);
      addPart(g, pool, 'leafBlade', bladeMat, [ox, 0.18, oz], [0.055, 0.6, 0.2], [-0.55, i * 1.4 + Math.PI, 0]);
    }
    return;
  }

  const stalkH = si === 2 ? 0.56 : si === 3 ? 0.84 : si === 4 ? 0.96 : 1.04;
  const bladeLen = si === 2 ? 0.34 : si === 3 ? 0.44 : 0.48;
  const tasselHex = si === 3 ? 0xd9f99d : 0xd4a448;
  const cobMat = pool.getMat(stage === 'fruiting_early' ? 0x84cc16 : stage === 'ripening' ? 0xfde047 : 0xfacc15, 0.32);

  for (let i = 0; i < spots.length; i++) {
    const [ox, oz] = spots[i];
    addPart(g, pool, 'stem', stalkMat, [ox, 0, oz], [0.048, stalkH, 0.048], [0, 0, 0], true);

    const leafRows = si === 2 ? 4 : 6;
    for (let l = 0; l < leafRows; l++) {
      const yaw = l * 2.1 + i * 0.8;
      const ly = 0.2 + l * (stalkH * 0.12);
      addPart(g, pool, 'leafBlade', bladeMat, [ox, ly, oz], [0.1, 0.7, bladeLen], [-0.25, yaw, 0], si >= 3);
    }

    if (si >= 3) {
      // Tassel at top
      addPart(g, pool, 'coneUp', pool.getMat(tasselHex, 0.55), [ox, stalkH - 0.02, oz], [0.065, 0.22, 0.065]);
    }

    if (si >= 4) {
      const cobScale = si === 4 ? 0.72 : si === 5 ? 0.94 : 1.15;
      addPart(
        g,
        pool,
        'capsule',
        cobMat,
        [ox + 0.085, stalkH * 0.56, oz],
        [0.095 * cobScale, 0.16 * cobScale, 0.095 * cobScale],
        [0, 0, -0.4],
        si >= 5
      );
      if (si === 4) {
        addPart(g, pool, 'stem', pool.getMat(0xfef3c7, 0.5), [ox + 0.11, stalkH * 0.65, oz], [0.015, 0.09, 0.015], [0, 0, -0.5]);
      }
      if (si >= 5) {
        addPart(
          g,
          pool,
          'capsule',
          cobMat,
          [ox - 0.08, stalkH * 0.46, oz + 0.03],
          [0.088 * cobScale, 0.145 * cobScale, 0.088 * cobScale],
          [0, 0, 0.38]
        );
      }
    }
  }
}

function buildPumpkin(pool: CropMeshAssetPool, stage: CropMorphStage, g: THREE.Group) {
  const si = stageIndex(stage);
  const leafMat = pool.getMat(C.leafDark, 0.72);
  const vineMat = pool.getMat(C.stem, 0.78);
  const spots: [number, number][] = [
    [-0.28, -0.22],
    [0.28, 0.22],
  ];

  if (stage === 'sprout') {
    for (const [ox, oz] of spots) {
      addPart(g, pool, 'stem', vineMat, [ox, 0, oz], [0.024, 0.11, 0.024]);
      addPart(g, pool, 'sphereLow', pool.getMat(C.leafSpring, 0.62), [ox - 0.075, 0.1, oz], [0.095, 0.03, 0.07]);
      addPart(g, pool, 'sphereLow', pool.getMat(C.leafSpring, 0.62), [ox + 0.075, 0.1, oz], [0.095, 0.03, 0.07]);
    }
    return;
  }

  for (let i = 0; i < spots.length; i++) {
    const [ox, oz] = spots[i];
    // Trailing vine arms + broad ground leaves
    const leafCount = si === 2 ? 3 : si === 3 ? 5 : 6;
    for (let l = 0; l < leafCount; l++) {
      const ang = (l / leafCount) * Math.PI * 2 + i * 0.7;
      const dist = 0.24 + (l % 2) * 0.12;
      const lx = THREE.MathUtils.clamp(ox + Math.cos(ang) * dist, -0.62, 0.62);
      const lz = THREE.MathUtils.clamp(oz + Math.sin(ang) * dist, -0.62, 0.62);
      const lr = si === 2 ? 0.15 : 0.2;
      addPart(g, pool, 'sphereLow', leafMat, [lx, 0.08 + (l % 2) * 0.04, lz], [lr * 1.3, 0.045, lr * 1.15], [0, ang, 0], si >= 3);
    }

    if (stage === 'budding') {
      const flMat = pool.getMat(C.flowerYellow, 0.38);
      addPart(g, pool, 'coneDown', flMat, [ox, 0.18, oz], [0.09, 0.13, 0.09], [0.25, i, 0]);
      addPart(g, pool, 'coneDown', flMat, [ox - 0.15, 0.15, oz + 0.12], [0.075, 0.11, 0.075], [-0.2, 0.5, 0.2]);
    }

    if (si >= 4) {
      const pHex = stage === 'fruiting_early' ? 0x15803d : stage === 'ripening' ? 0xf59e0b : 0xea580c;
      const pR = stage === 'fruiting_early' ? 0.15 : stage === 'ripening' ? 0.22 : 0.29;
      addPart(g, pool, 'ribbedPumpkin', pool.getMat(pHex, 0.42), [ox, pR * 0.78, oz], [pR * 1.14, pR * 0.82, pR * 1.14], [0, i * 0.6, 0], true);
      addPart(g, pool, 'stem', pool.getMat(C.trunk, 0.85), [ox, pR * 1.5, oz], [0.036, 0.12, 0.036], [0.2, 0, 0.22]);
    }
  }
}

function buildWatermelon(pool: CropMeshAssetPool, stage: CropMorphStage, g: THREE.Group) {
  const si = stageIndex(stage);
  const leafMat = pool.getMat(C.leafLight, 0.68);
  const darkLeafMat = pool.getMat(C.leafMid, 0.72);
  const spots: [number, number][] = [
    [-0.27, -0.2],
    [0.27, 0.22],
  ];

  if (stage === 'sprout') {
    for (const [ox, oz] of spots) {
      addPart(g, pool, 'stem', pool.getMat(C.stemYoung, 0.66), [ox, 0, oz], [0.02, 0.11, 0.02]);
      addPart(g, pool, 'sphereLow', leafMat, [ox - 0.07, 0.1, oz], [0.085, 0.028, 0.055], [0, 0.3, 0]);
      addPart(g, pool, 'sphereLow', leafMat, [ox + 0.07, 0.1, oz], [0.085, 0.028, 0.055], [0, -0.3, 0]);
    }
    return;
  }

  for (let i = 0; i < spots.length; i++) {
    const [ox, oz] = spots[i];
    const leafCount = si === 2 ? 4 : 6;
    for (let l = 0; l < leafCount; l++) {
      const ang = (l / leafCount) * Math.PI * 2 + i * 0.9;
      const dist = 0.22 + (l % 2) * 0.13;
      const lx = THREE.MathUtils.clamp(ox + Math.cos(ang) * dist, -0.62, 0.62);
      const lz = THREE.MathUtils.clamp(oz + Math.sin(ang) * dist, -0.62, 0.62);
      const lr = si === 2 ? 0.13 : 0.175;
      addPart(g, pool, 'sphereLow', l % 2 === 0 ? leafMat : darkLeafMat, [lx, 0.065 + (l % 2) * 0.03, lz], [lr * 1.35, 0.038, lr], [0, ang, 0]);
    }

    if (stage === 'budding') {
      const flMat = pool.getMat(C.flowerYellow, 0.4);
      addPart(g, pool, 'sphereLow', flMat, [ox + 0.1, 0.12, oz + 0.08], [0.065, 0.025, 0.065]);
      addPart(g, pool, 'sphereLow', flMat, [ox - 0.12, 0.12, oz - 0.06], [0.06, 0.025, 0.06]);
    }

    if (si >= 4) {
      const mHex = stage === 'fruiting_early' ? 0x65a30d : stage === 'ripening' ? 0x15803d : 0x14532d;
      const sHex = stage === 'fruiting_early' ? 0x4d7c0f : 0xa3e635;
      const mR = stage === 'fruiting_early' ? 0.14 : stage === 'ripening' ? 0.21 : 0.27;
      addPart(g, pool, 'sphere', pool.getMat(mHex, 0.34), [ox, mR * 0.88, oz], [mR * 1.28, mR * 0.92, mR], [0, i * 0.5, 0], true);
      if (si >= 5) {
        for (const offset of [-0.09, 0.09]) {
          addPart(g, pool, 'torus', pool.getMat(sHex, 0.45), [ox, mR * 0.88, oz + offset * 0.4], [mR * 0.95, mR * 0.88, 0.09], [0, Math.PI / 2 + offset, 0]);
        }
      }
    }
  }
}

function buildPineapple(pool: CropMeshAssetPool, stage: CropMorphStage, g: THREE.Group) {
  const si = stageIndex(stage);
  const leafMat = pool.getMat(C.leafLight, 0.62, { side: THREE.DoubleSide });
  const darkLeafMat = pool.getMat(C.leafMid, 0.65, { side: THREE.DoubleSide });
  const spots: [number, number][] = [
    [-0.27, -0.24],
    [0.27, 0.24],
  ];

  const bladeCount = si === 1 ? 6 : si === 2 ? 10 : 12;
  const bladeLen = si === 1 ? 0.2 : si === 2 ? 0.36 : si === 3 ? 0.44 : 0.48;

  for (let i = 0; i < spots.length; i++) {
    const [ox, oz] = spots[i];
    for (let l = 0; l < bladeCount; l++) {
      const yaw = (l / bladeCount) * Math.PI * 2 + i * 0.4;
      const pitch = si === 1 ? -0.75 : -0.32 - (l % 3) * 0.22;
      addPart(
        g,
        pool,
        'leafBlade',
        l % 2 === 0 ? leafMat : darkLeafMat,
        [ox, 0.04, oz],
        [0.085, 0.8, bladeLen],
        [pitch, yaw, 0],
        si >= 3
      );
    }

    if (stage === 'budding') {
      // Iconic spiky crimson pineapple inflorescence bract
      addPart(g, pool, 'coneUp', pool.getMat(0xe11d48, 0.45), [ox, 0.14, oz], [0.095, 0.24, 0.095], [0, 0, 0], true);
      addPart(g, pool, 'coneUp', leafMat, [ox, 0.34, oz], [0.06, 0.14, 0.06]);
    }

    if (si >= 4) {
      const fHex = stage === 'fruiting_early' ? 0x4d7c0f : stage === 'ripening' ? 0xca8a04 : 0xd97706;
      const fR = stage === 'fruiting_early' ? 0.11 : stage === 'ripening' ? 0.15 : 0.185;
      const fH = stage === 'fruiting_early' ? 0.22 : stage === 'ripening' ? 0.3 : 0.38;
      addPart(g, pool, 'dodeca', pool.getMat(fHex, 0.46), [ox, fH * 0.62, oz], [fR, fH * 0.56, fR], [0, i, 0], true);

      // Crown leaves atop fruit
      const crownY = fH * 1.12;
      for (let c = 0; c < 6; c++) {
        const yaw = (c / 6) * Math.PI * 2;
        addPart(g, pool, 'leafBlade', leafMat, [ox, crownY, oz], [0.065, 0.7, 0.18 + si * 0.015], [-0.65, yaw, 0]);
      }
    }
  }
}

function buildRice(pool: CropMeshAssetPool, stage: CropMorphStage, g: THREE.Group) {
  const si = stageIndex(stage);
  const stalkHex = si >= 5 ? 0x84cc16 : si === 1 ? 0x86efac : 0x4ade80;
  const stalkMat = pool.getMat(stalkHex, 0.68, { side: THREE.DoubleSide });
  const headHex =
    stage === 'budding'
      ? 0xbef264
      : stage === 'fruiting_early'
        ? 0xa3e635
        : stage === 'ripening'
          ? 0xfacc15
          : 0xf59e0b;
  const headMat = pool.getMat(headHex, 0.48);

  for (let r = -1; r <= 1; r++) {
    for (let c = -1; c <= 1; c++) {
      const ox = r * 0.34;
      const oz = c * 0.34;

      if (stage === 'sprout') {
        for (let b = 0; b < 3; b++) {
          const ang = (b / 3) * Math.PI * 2 + r;
          addPart(g, pool, 'leafBlade', stalkMat, [ox, 0.01, oz], [0.032, 0.4, 0.19], [-1.05, ang, 0]);
        }
        continue;
      }

      if (stage === 'young') {
        for (let b = 0; b < 5; b++) {
          const ang = (b / 5) * Math.PI * 2 + c;
          addPart(g, pool, 'leafBlade', stalkMat, [ox, 0.02, oz], [0.048, 0.6, 0.34], [-0.88 - (b % 2) * 0.25, ang, 0], true);
        }
        continue;
      }

      const stalkH = si === 3 ? 0.5 : 0.58;
      addPart(g, pool, 'stem', stalkMat, [ox, 0, oz], [0.068, stalkH, 0.068], [0, 0, 0], true);

      const tilt = stage === 'budding' ? -0.1 : stage === 'fruiting_early' ? -0.28 : stage === 'ripening' ? -0.52 : -0.72;
      const headLen = stage === 'budding' ? 0.14 : stage === 'fruiting_early' ? 0.2 : 0.24;
      const headR = stage === 'budding' ? 0.055 : stage === 'fruiting_early' ? 0.08 : 0.11;
      addPart(
        g,
        pool,
        'capsule',
        headMat,
        [ox + Math.abs(tilt) * 0.09, stalkH + 0.04, oz],
        [headR, headLen, headR],
        [0, 0, tilt],
        si >= 4
      );
    }
  }
}

function buildGrape(pool: CropMeshAssetPool, stage: CropMorphStage, g: THREE.Group) {
  const si = stageIndex(stage);
  const trunkMat = pool.getMat(C.trunk, 0.85);
  const leafDarkMat = pool.getMat(C.leafDark, 0.72);
  const leafLightMat = pool.getMat(C.leafLight, 0.66);

  if (stage === 'sprout') {
    for (const ox of [-0.45, 0.45]) {
      addPart(g, pool, 'stem', trunkMat, [ox, 0, 0], [0.032, 0.36, 0.032]);
      addPart(g, pool, 'stem', pool.getMat(C.stemYoung, 0.68), [ox, 0.04, 0.03], [0.018, 0.24, 0.018], [0.15, 0, 0]);
      addPart(g, pool, 'sphereLow', leafLightMat, [ox, 0.28, 0.05], [0.075, 0.04, 0.065]);
    }
    return;
  }

  // Trellis posts
  const postH = si === 2 ? 0.72 : 0.92;
  for (const ox of [-0.46, 0.46]) {
    addPart(g, pool, 'stem', trunkMat, [ox, 0, 0], [0.042, postH, 0.042], [0, 0, 0], true);
  }
  addPart(g, pool, 'box', trunkMat, [0, postH, 0], [1.04, 0.055, 0.14], [0, 0, 0], true);

  if (stage === 'young') {
    for (const ox of [-0.46, 0.46]) {
      for (let k = 0; k < 3; k++) {
        addPart(g, pool, 'ico1', leafLightMat, [ox, 0.26 + k * 0.18, (k % 2 === 0 ? 1 : -1) * 0.08], [0.13, 0.11, 0.13]);
      }
    }
    return;
  }

  // Full overhead trellis canopy
  addPart(g, pool, 'box', leafDarkMat, [0, 0.91, 0], [1.08, 0.09, 0.74], [0, 0, 0], true);
  for (let p = -1; p <= 1; p++) {
    addPart(g, pool, 'ico1', leafLightMat, [p * 0.34, 0.96, (p % 2) * 0.12], [0.22, 0.12, 0.26], [0, p, 0], true);
  }

  if (stage === 'budding') {
    const flMat = pool.getMat(0xd9f99d, 0.5);
    for (const bx of [-0.28, 0, 0.28]) {
      addPart(g, pool, 'coneDown', flMat, [bx, 0.86, 0.05], [0.045, 0.14, 0.045]);
    }
  }

  if (si >= 4) {
    const gHex = stage === 'fruiting_early' ? 0x84cc16 : stage === 'ripening' ? 0x9333ea : 0x6b21a8;
    const grapeMat = pool.getMat(gHex, 0.26);
    const sc = stage === 'fruiting_early' ? 0.68 : stage === 'ripening' ? 0.9 : 1.12;
    for (const bx of [-0.28, 0, 0.28]) {
      addPart(g, pool, 'coneDown', grapeMat, [bx, 0.87, 0], [0.09 * sc, 0.23 * sc, 0.09 * sc], [0, 0, 0], si >= 5);
      if (si >= 5) {
        addPart(g, pool, 'sphereLow', grapeMat, [bx - 0.035, 0.78, 0.03], [0.045 * sc, 0.045 * sc, 0.045 * sc]);
        addPart(g, pool, 'sphereLow', grapeMat, [bx + 0.035, 0.74, -0.02], [0.042 * sc, 0.042 * sc, 0.042 * sc]);
      }
    }
  }
}

function buildBanana(pool: CropMeshAssetPool, stage: CropMorphStage, g: THREE.Group) {
  const si = stageIndex(stage);
  const stemMat = pool.getMat(C.stem, 0.7);
  const paddleMat = pool.getMat(C.leafLight, 0.58, { side: THREE.DoubleSide });

  if (stage === 'sprout') {
    addPart(g, pool, 'coneUp', pool.getMat(C.leafSpring, 0.55), [0, 0, 0], [0.075, 0.34, 0.075]);
    addPart(g, pool, 'leafBlade', paddleMat, [0, 0.18, 0], [0.13, 0.5, 0.24], [-0.95, 0.4, 0]);
    return;
  }

  const trunkH = si === 2 ? 0.5 : si === 3 ? 0.82 : 0.96;
  const trunkR = si === 2 ? 0.075 : 0.12;
  addPart(g, pool, 'trunk', stemMat, [0, 0, 0], [trunkR, trunkH, trunkR], [0, 0, 0], true);

  const leafCount = si === 2 ? 4 : 6;
  const leafLen = si === 2 ? 0.4 : si === 3 ? 0.58 : 0.68;
  for (let a = 0; a < leafCount; a++) {
    const yaw = (a / leafCount) * Math.PI * 2;
    addPart(
      g,
      pool,
      'leafBlade',
      paddleMat,
      [0, trunkH - 0.04, 0],
      [0.24, 0.85, leafLen],
      [-0.22 - (a % 2) * 0.16, yaw, 0],
      true
    );
  }

  if (si >= 3) {
    // Hanging banana stalk + maroon bell heart (bắp chuối)
    addPart(g, pool, 'coneDown', pool.getMat(0x881337, 0.45), [0.16, trunkH - (si >= 4 ? 0.36 : 0.18), 0], [0.075, 0.16, 0.075]);
  }

  if (si >= 4) {
    const bHex = stage === 'fruiting_early' ? 0x65a30d : stage === 'ripening' ? 0xd9f99d : 0xfacc15;
    const bMat = pool.getMat(bHex, 0.36);
    const hands = stage === 'fruiting_early' ? 2 : stage === 'ripening' ? 3 : 4;
    for (let h = 0; h < hands; h++) {
      const ang = h * 1.6;
      addPart(
        g,
        pool,
        'capsule',
        bMat,
        [0.14 + Math.cos(ang) * 0.04, trunkH - 0.12 - h * 0.08, Math.sin(ang) * 0.06],
        [0.085, 0.11, 0.085],
        [0.2, ang, -0.3],
        si >= 5
      );
    }
  }
}

type OrchardSpec = {
  sproutFlushHex: number;
  leafHex: number;
  leafAltHex: number;
  conicalCrown?: boolean;
  broadCrown?: boolean;
  blossomHex: number;
  cauliflory?: boolean;
  unripeHex: number;
  midHex: number;
  ripeHex: number;
  fruitShape: 'sphere' | 'teardrop' | 'pear' | 'durian' | 'mangosteen';
};

const ORCHARD_SPECS: Record<'orange' | 'mango' | 'apple' | 'pear' | 'avocado' | 'durian' | 'mangosteen', OrchardSpec> = {
  orange: {
    sproutFlushHex: 0x6ee755,
    leafHex: 0x2e7d32,
    leafAltHex: 0x43a047,
    blossomHex: 0xffffff,
    unripeHex: 0x4d7c0f,
    midHex: 0xfacc15,
    ripeHex: 0xf97316,
    fruitShape: 'sphere',
  },
  mango: {
    sproutFlushHex: 0xc2713e, // reddish-bronze young mango flush
    leafHex: 0x4ea83b,
    leafAltHex: 0x65c24a,
    broadCrown: true,
    blossomHex: 0xfef3c7,
    unripeHex: 0x65a30d,
    midHex: 0xeab308,
    ripeHex: 0xf59e0b,
    fruitShape: 'teardrop',
  },
  apple: {
    sproutFlushHex: 0x76d654,
    leafHex: 0x3b8c3e,
    leafAltHex: 0x55ad4a,
    blossomHex: 0xf9a8d4,
    unripeHex: 0x84cc16,
    midHex: 0xf97316,
    ripeHex: 0xdc2626,
    fruitShape: 'sphere',
  },
  pear: {
    sproutFlushHex: 0x84e058,
    leafHex: 0x56b543,
    leafAltHex: 0x73cc54,
    conicalCrown: true,
    blossomHex: 0xffffff,
    unripeHex: 0x4d7c0f,
    midHex: 0xa3e635,
    ripeHex: 0xd9f99d,
    fruitShape: 'pear',
  },
  avocado: {
    sproutFlushHex: 0xb86d35,
    leafHex: 0x2b6e33,
    leafAltHex: 0x3f8a42,
    blossomHex: 0xd9f99d,
    unripeHex: 0x65a30d,
    midHex: 0x4d7c0f,
    ripeHex: 0x365314,
    fruitShape: 'teardrop',
  },
  durian: {
    sproutFlushHex: 0x7bc248,
    leafHex: 0x2f6b31,
    leafAltHex: 0x45853f,
    broadCrown: true,
    blossomHex: 0xfef9c3,
    cauliflory: true,
    unripeHex: 0x4d7c0f,
    midHex: 0x84cc16,
    ripeHex: 0xa3b82c,
    fruitShape: 'durian',
  },
  mangosteen: {
    sproutFlushHex: 0x4ec449,
    leafHex: 0x22682e,
    leafAltHex: 0x33873e,
    blossomHex: 0xfb7185,
    unripeHex: 0x65a30d,
    midHex: 0xb91c1c,
    ripeHex: 0x6b21a8,
    fruitShape: 'mangosteen',
  },
};

function buildOrchardTree(
  pool: CropMeshAssetPool,
  spec: OrchardSpec,
  stage: CropMorphStage,
  g: THREE.Group
) {
  const si = stageIndex(stage);
  const trunkMat = pool.getMat(C.trunk, 0.86);

  if (stage === 'sprout') {
    addPart(g, pool, 'trunk', trunkMat, [0, 0, 0], [0.032, 0.28, 0.032]);
    const flushMat = pool.getMat(spec.sproutFlushHex, 0.56, { side: THREE.DoubleSide });
    for (let l = 0; l < 4; l++) {
      const yaw = (l / 4) * Math.PI * 2 + 0.3;
      addPart(g, pool, 'leafBlade', flushMat, [0, 0.24 + (l % 2) * 0.04, 0], [0.085, 0.7, 0.19], [-0.48, yaw, 0]);
    }
    return;
  }

  const trunkH = si === 2 ? 0.38 : si === 3 ? 0.54 : 0.66;
  const trunkR = si === 2 ? 0.055 : si === 3 ? 0.08 : 0.1;
  addPart(g, pool, 'trunk', trunkMat, [0, 0, 0], [trunkR, trunkH, trunkR], [0, 0, 0], true);

  // Forked woody branches visible from stage 2 upward
  for (const ang of [0.3, 2.4, 4.5]) {
    addPart(
      g,
      pool,
      'stem',
      trunkMat,
      [0, trunkH * 0.65, 0],
      [trunkR * 0.45, trunkH * 0.42, trunkR * 0.45],
      [Math.sin(ang) * 0.55, 0, -Math.cos(ang) * 0.55]
    );
  }

  const leafMatA = pool.getMat(spec.leafHex, 0.74);
  const leafMatB = pool.getMat(spec.leafAltHex, 0.72);
  const crownScale = si === 2 ? 0.56 : si === 3 ? 0.78 : si === 4 ? 0.9 : si === 5 ? 0.98 : 1.06;
  const crownBaseY = trunkH + 0.16 * crownScale;

  if (spec.conicalCrown) {
    addPart(g, pool, 'coneUp', leafMatA, [0, trunkH - 0.06, 0], [0.4 * crownScale, 0.76 * crownScale, 0.4 * crownScale], [0, 0, 0], true);
    if (si >= 3) {
      addPart(g, pool, 'ico1', leafMatB, [0.14 * crownScale, crownBaseY + 0.1, 0.12 * crownScale], [0.22 * crownScale, 0.2 * crownScale, 0.22 * crownScale]);
      addPart(g, pool, 'ico1', leafMatB, [-0.14 * crownScale, crownBaseY + 0.05, -0.1 * crownScale], [0.2 * crownScale, 0.18 * crownScale, 0.2 * crownScale]);
    }
  } else {
    const spreadY = spec.broadCrown ? 0.78 : 0.94;
    const spreadXZ = spec.broadCrown ? 1.18 : 1.0;
    if (si === 2) {
      // Young sapling: 3 open airy mini-puffs
      for (let p = 0; p < 3; p++) {
        const ang = (p / 3) * Math.PI * 2;
        addPart(g, pool, 'ico1', p % 2 === 0 ? leafMatA : leafMatB, [Math.cos(ang) * 0.14, crownBaseY + 0.05, Math.sin(ang) * 0.14], [0.19, 0.17, 0.19], [0, p, 0], true);
      }
    } else {
      addPart(g, pool, 'ico2', leafMatA, [0, crownBaseY + 0.08, 0], [0.38 * crownScale * spreadXZ, 0.34 * crownScale * spreadY, 0.38 * crownScale * spreadXZ], [0, 0, 0], true);
      const puffs: [number, number, number, number][] = [
        [0.24, 0.02, 0.18, 0.24],
        [-0.24, 0.04, -0.16, 0.24],
        [-0.18, 0.14, 0.22, 0.22],
        [0.18, 0.16, -0.2, 0.21],
      ];
      for (let p = 0; p < puffs.length; p++) {
        const [px, py, pz, pr] = puffs[p];
        addPart(
          g,
          pool,
          'ico1',
          p % 2 === 0 ? leafMatB : leafMatA,
          [px * crownScale * spreadXZ, crownBaseY + py * crownScale, pz * crownScale * spreadXZ],
          [pr * crownScale, pr * crownScale * spreadY, pr * crownScale],
          [0, p, 0],
          true
        );
      }
    }
  }

  if (stage === 'budding') {
    const flMat = pool.getMat(spec.blossomHex, 0.42);
    const count = spec.cauliflory ? 5 : 6;
    for (let f = 0; f < count; f++) {
      const ang = (f / count) * Math.PI * 2;
      const dist = spec.cauliflory ? 0.14 : 0.34 * crownScale;
      const fy = spec.cauliflory ? trunkH * 0.72 + (f % 2) * 0.09 : crownBaseY + 0.06 + (f % 2) * 0.14;
      addPart(g, pool, 'sphereLow', flMat, [Math.cos(ang) * dist, fy, Math.sin(ang) * dist], [0.052, 0.042, 0.052]);
    }
    return;
  }

  if (si >= 4) {
    const fHex = stage === 'fruiting_early' ? spec.unripeHex : stage === 'ripening' ? spec.midHex : spec.ripeHex;
    const fMat = pool.getMat(fHex, spec.fruitShape === 'durian' ? 0.62 : 0.28);
    const fCount = spec.fruitShape === 'durian' ? (si === 6 ? 4 : 3) : si === 4 ? 4 : si === 5 ? 5 : 6;
    const fSize = si === 4 ? 0.65 : si === 5 ? 0.88 : 1.08;

    for (let f = 0; f < fCount; f++) {
      const ang = (f / fCount) * Math.PI * 2 + 0.3;
      const dist = spec.cauliflory ? 0.22 : (spec.conicalCrown ? 0.28 : 0.37) * crownScale;
      const fy = spec.cauliflory ? trunkH * 0.78 - (f % 2) * 0.06 : crownBaseY - 0.04 + (f % 2) * 0.15;
      const fx = Math.cos(ang) * dist;
      const fz = Math.sin(ang) * dist;

      if (spec.fruitShape === 'teardrop') {
        addPart(g, pool, 'capsule', fMat, [fx, fy, fz], [0.088 * fSize, 0.088 * fSize, 0.088 * fSize], [0, ang, 0.14], si >= 5);
      } else if (spec.fruitShape === 'pear') {
        addPart(g, pool, 'coneUp', fMat, [fx, fy - 0.05, fz], [0.068 * fSize, 0.14 * fSize, 0.068 * fSize], [0, 0, 0], si >= 5);
      } else if (spec.fruitShape === 'durian') {
        addPart(g, pool, 'spikyDurian', fMat, [fx, fy - 0.04, fz], [0.095 * fSize, 0.095 * fSize, 0.095 * fSize], [0, ang, 0], si >= 5);
      } else if (spec.fruitShape === 'mangosteen') {
        addPart(g, pool, 'sphere', fMat, [fx, fy, fz], [0.078 * fSize, 0.072 * fSize, 0.078 * fSize], [0, 0, 0], si >= 5);
        addPart(g, pool, 'coneUp', pool.getMat(C.leafSpring, 0.55), [fx, fy + 0.055 * fSize, fz], [0.046 * fSize, 0.03 * fSize, 0.046 * fSize]);
      } else {
        addPart(g, pool, 'sphere', fMat, [fx, fy, fz], [0.08 * fSize, 0.08 * fSize, 0.08 * fSize], [0, 0, 0], si >= 5);
      }
    }
  }
}

export function buildCropStageMesh(
  pool: CropMeshAssetPool,
  cropId: CropId,
  stage: CropMorphStage
): THREE.Group {
  if (stage === 'seeded') {
    return buildSeededStage(pool, cropId);
  }

  const g = new THREE.Group();
  switch (cropId) {
    case 'carrot':
      buildCarrot(pool, stage, g);
      break;
    case 'cabbage':
      buildCabbage(pool, stage, g);
      break;
    case 'potato':
      buildPotato(pool, stage, g);
      break;
    case 'tomato':
      buildTomato(pool, stage, g);
      break;
    case 'strawberry':
      buildStrawberry(pool, stage, g);
      break;
    case 'corn':
      buildCorn(pool, stage, g);
      break;
    case 'pumpkin':
      buildPumpkin(pool, stage, g);
      break;
    case 'watermelon':
      buildWatermelon(pool, stage, g);
      break;
    case 'pineapple':
      buildPineapple(pool, stage, g);
      break;
    case 'dragon_fruit':
      buildRice(pool, stage, g);
      break;
    case 'grape':
      buildGrape(pool, stage, g);
      break;
    case 'banana':
      buildBanana(pool, stage, g);
      break;
    case 'orange':
    case 'mango':
    case 'apple':
    case 'pear':
    case 'avocado':
    case 'durian':
    case 'mangosteen':
      buildOrchardTree(pool, ORCHARD_SPECS[cropId], stage, g);
      break;
  }

  return g;
}
