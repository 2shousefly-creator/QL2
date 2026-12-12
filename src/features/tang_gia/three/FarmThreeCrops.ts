import * as THREE from 'three';
import type { CropId } from '../farmTypes';
import { plotWorldPoint } from '../farmWorldLayout';
import type { MobilePlot } from '../mobile/mobileTypes';
import type { FarmVisualEvent } from '../pixi/farmPixiTypes';
import { gridPointToWorld } from './FarmThreeCoords';
import {
  CropMeshAssetPool,
  type CropMorphStage,
  buildCropStageMesh,
  resolveCropContinuousScale,
  resolveCropMorphStage,
} from './FarmThreeCropMeshes';
import { SpringScalar, windWave } from './FarmThreeMotionKit';
import type { FarmThreeTextures } from './FarmThreeTextures';

const QUALITY_RING_COLORS: Record<string, number> = {
  tot: 0x34d399,
  hiem: 0xc084fc,
  hoan_my: 0xfbbf24,
};

const FERTILIZER_PALETTES = {
  nutrition: [0xf5f0dc, 0x4ade80, 0x92400e, 0xd9f99d],
  growth: [0xfbbf24, 0x38bdf8, 0xf8fafc, 0x7dd3fc],
  premium: [0xfacc15, 0x2dd4bf, 0xd8b4fe, 0xfffbeb],
} as const;

const GRANULES_PER_PLOT = 32;
const CLODS_PER_PLOT = 15;

function getSculptedSoilHeight(lx: number, lz: number): number {
  const nx = lx / 0.78;
  const nz = lz / 0.78;
  const edgeFade = Math.max(0, 1 - Math.pow(Math.max(Math.abs(nx), Math.abs(nz)), 4));
  const ridgeWave = (Math.cos(nz * Math.PI * 5) * 0.5 + 0.5) * 0.055;
  const crown = Math.max(0, 1 - (nx * nx + nz * nz) * 0.55) * 0.024;
  const micro = Math.sin(lx * 13.7 + lz * 9.3) * 0.007;
  return (ridgeWave + crown + micro) * edgeFade;
}

function seededPlotRand(plotIndex: number, step: number): number {
  const s = Math.sin((plotIndex + 1) * 127.1 + step * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

type PlotSlot3D = {
  index: number;
  wx: number;
  wz: number;
  root: THREE.Group;
  soilBaseMesh: THREE.Mesh;
  soilSculptedMesh: THREE.Mesh;
  soilFlatMesh: THREE.Mesh;
  soilMat: THREE.MeshStandardMaterial;
  lockStake: THREE.Group;
  markerStake: THREE.Group;
  cropAnchor: THREE.Group;
  currentCropKey: string;
  currentCropId: CropId | null;
  currentMorphStage: CropMorphStage | '';
  displayGrowth: number;
  selectionRing: THREE.Mesh;
  qualityRing: THREE.Mesh;
  pestOrbs: THREE.Mesh[];
  fertGranuleMesh: THREE.InstancedMesh;
  lastFertKey: string;
  isSeededLayout: boolean;
  wasLocked: boolean;
  popSpring: SpringScalar;
  phase: number;
};

type BurstParticle = {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
};

export class FarmThreeCrops {
  readonly group = new THREE.Group();
  private readonly slots: PlotSlot3D[] = [];
  private readonly seenEvents = new Set<string>();
  private readonly bursts: BurstParticle[] = [];
  private readonly clodInstanced: THREE.InstancedMesh;
  private readonly clodDummy = new THREE.Object3D();
  private readonly granuleDummy = new THREE.Object3D();
  private readonly granuleColorTmp = new THREE.Color();
  private readonly cropPool = new CropMeshAssetPool();

  private readonly disposableGeos: THREE.BufferGeometry[] = [];
  private readonly disposableMats: THREE.Material[] = [];

  private readonly matTrunk = new THREE.MeshStandardMaterial({ color: 0x82542e, roughness: 0.88 });
  private readonly matSoilClod = new THREE.MeshStandardMaterial({ color: 0x57361e, roughness: 0.92 });
  private readonly matWoodBorder: THREE.MeshStandardMaterial;
  private readonly matWoodCorner: THREE.MeshStandardMaterial;
  private readonly matIronBracket: THREE.MeshStandardMaterial;
  private readonly matGranule: THREE.MeshStandardMaterial;
  private readonly matPestOrb = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: new THREE.Color(0x991b1b),
    emissiveIntensity: 0.6,
  });

  constructor(private readonly textures: FarmThreeTextures) {
    this.matWoodBorder = new THREE.MeshStandardMaterial({
      map: textures.wood,
      color: 0xb9824f,
      roughness: 0.8,
    });
    this.matWoodCorner = new THREE.MeshStandardMaterial({
      color: 0x7e4f2a,
      roughness: 0.84,
    });
    this.matIronBracket = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.42,
      metalness: 0.55,
    });
    this.matGranule = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.52,
      metalness: 0.06,
    });
    this.disposableMats.push(
      this.matTrunk,
      this.matSoilClod,
      this.matWoodBorder,
      this.matWoodCorner,
      this.matIronBracket,
      this.matGranule,
      this.matPestOrb
    );

    // Artisan beveled timber bed geometries shared across all 24 plots
    const sidePlankXGeo = this.trackGeo(new THREE.BoxGeometry(1.82, 0.21, 0.12));
    const sidePlankZGeo = this.trackGeo(new THREE.BoxGeometry(0.12, 0.21, 1.82));
    const lipRailXGeo = this.trackGeo(new THREE.BoxGeometry(1.86, 0.055, 0.16));
    const lipRailZGeo = this.trackGeo(new THREE.BoxGeometry(0.16, 0.055, 1.86));
    const cornerPostGeo = this.trackGeo(new THREE.BoxGeometry(0.18, 0.28, 0.18));
    const cornerCapGeo = this.trackGeo(new THREE.ConeGeometry(0.13, 0.075, 4));
    cornerCapGeo.rotateY(Math.PI / 4);
    const bracketXGeo = this.trackGeo(new THREE.BoxGeometry(0.22, 0.09, 0.2));
    const bracketZGeo = this.trackGeo(new THREE.BoxGeometry(0.2, 0.09, 0.22));

    // Base soil block + high-resolution sculpted soil bed (26x26 subdivisions) + flat seeded bed
    const soilBaseGeo = this.trackGeo(new THREE.BoxGeometry(1.58, 0.15, 1.58));
    const soilSculptedGeo = this.trackGeo(new THREE.PlaneGeometry(1.56, 1.56, 26, 26));
    soilSculptedGeo.rotateX(-Math.PI / 2);
    const soilPos = soilSculptedGeo.attributes.position;
    for (let v = 0; v < soilPos.count; v++) {
      const lx = soilPos.getX(v);
      const lz = soilPos.getZ(v);
      soilPos.setY(v, getSculptedSoilHeight(lx, lz));
    }
    soilSculptedGeo.computeVertexNormals();

    const soilFlatGeo = this.trackGeo(new THREE.PlaneGeometry(1.56, 1.56, 8, 8));
    soilFlatGeo.rotateX(-Math.PI / 2);

    const ringGeo = this.trackGeo(new THREE.RingGeometry(0.87, 1.0, 36));
    ringGeo.rotateX(-Math.PI / 2);
    const qRingGeo = this.trackGeo(new THREE.RingGeometry(0.7, 0.8, 36));
    qRingGeo.rotateX(-Math.PI / 2);
    const orbGeo = this.trackGeo(new THREE.OctahedronGeometry(0.078, 1));
    const granuleGeo = this.trackGeo(new THREE.DodecahedronGeometry(0.031, 1));

    // Shared lock-stake & marker-stake geometries
    const lockPostGeo = this.trackGeo(new THREE.CylinderGeometry(0.052, 0.068, 0.58, 12));
    const lockSignGeo = this.trackGeo(new THREE.BoxGeometry(0.48, 0.27, 0.065));
    const lockTrimGeo = this.trackGeo(new THREE.BoxGeometry(0.52, 0.05, 0.08));
    const lockArchGeo = this.trackGeo(new THREE.TorusGeometry(0.048, 0.015, 8, 14, Math.PI));
    const lockSignMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xd1a26a, roughness: 0.82 }));
    const lockBrassMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.65 }));

    const markerPostGeo = this.trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.34, 8));
    const markerPlateGeo = this.trackGeo(new THREE.BoxGeometry(0.18, 0.11, 0.024));
    const markerMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 }));

    // Shared instanced soil clods & outer border grass tufts (very high detail at minimal draw calls)
    const clodGeo = this.trackGeo(new THREE.DodecahedronGeometry(0.036, 1));
    this.clodInstanced = new THREE.InstancedMesh(clodGeo, this.matSoilClod, 24 * CLODS_PER_PLOT);
    this.clodInstanced.castShadow = false;
    this.clodInstanced.receiveShadow = true;
    this.group.add(this.clodInstanced);

    const tuftGeo = this.trackGeo(new THREE.ConeGeometry(0.065, 0.19, 6));
    tuftGeo.translate(0, 0.09, 0);
    const tuftMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x62ba46, roughness: 0.8 }));
    const cornerTufts = new THREE.InstancedMesh(tuftGeo, tuftMat, 24 * 8);
    const tuftDummy = new THREE.Object3D();

    const dummy = new THREE.Object3D();

    for (let i = 0; i < 24; i++) {
      const wp = gridPointToWorld(plotWorldPoint(i));
      const root = new THREE.Group();
      root.position.set(wp.x, 0, wp.z);

      // 4 Timber Planks + Top Chamfered Lip Rails
      for (const sz of [-0.85, 0.85]) {
        const plank = new THREE.Mesh(sidePlankXGeo, this.matWoodBorder);
        plank.position.set(0, 0.105, sz);
        plank.castShadow = true;
        plank.receiveShadow = true;
        plank.userData.hitTarget = { type: 'plot', index: i };
        root.add(plank);

        const lip = new THREE.Mesh(lipRailXGeo, this.matWoodCorner);
        lip.position.set(0, 0.22, sz);
        lip.castShadow = true;
        lip.receiveShadow = true;
        lip.userData.hitTarget = { type: 'plot', index: i };
        root.add(lip);
      }
      for (const sx of [-0.85, 0.85]) {
        const plank = new THREE.Mesh(sidePlankZGeo, this.matWoodBorder);
        plank.position.set(sx, 0.105, 0);
        plank.castShadow = true;
        plank.receiveShadow = true;
        plank.userData.hitTarget = { type: 'plot', index: i };
        root.add(plank);

        const lip = new THREE.Mesh(lipRailZGeo, this.matWoodCorner);
        lip.position.set(sx, 0.22, 0);
        lip.castShadow = true;
        lip.receiveShadow = true;
        lip.userData.hitTarget = { type: 'plot', index: i };
        root.add(lip);
      }

      // 4 Carved Corner Posts + Pyramid Caps + Metallic L-Brackets
      for (const cx of [-0.86, 0.86]) {
        for (const cz of [-0.86, 0.86]) {
          const cp = new THREE.Mesh(cornerPostGeo, this.matWoodCorner);
          cp.position.set(cx, 0.14, cz);
          cp.castShadow = true;
          cp.receiveShadow = true;
          cp.userData.hitTarget = { type: 'plot', index: i };
          root.add(cp);

          const cap = new THREE.Mesh(cornerCapGeo, this.matWoodBorder);
          cap.position.set(cx, 0.315, cz);
          cap.castShadow = true;
          cap.userData.hitTarget = { type: 'plot', index: i };
          root.add(cap);

          const bx = new THREE.Mesh(bracketXGeo, this.matIronBracket);
          bx.position.set(cx - Math.sign(cx) * 0.04, 0.11, cz);
          bx.userData.hitTarget = { type: 'plot', index: i };
          const bz = new THREE.Mesh(bracketZGeo, this.matIronBracket);
          bz.position.set(cx, 0.11, cz - Math.sign(cz) * 0.04);
          bz.userData.hitTarget = { type: 'plot', index: i };
          root.add(bx, bz);
        }
      }

      // Outer border grass tufts around frame base
      for (let t = 0; t < 8; t++) {
        const ang = (t / 8) * Math.PI * 2 + 0.35;
        const rad = 1.02 + seededPlotRand(i, t + 90) * 0.14;
        tuftDummy.position.set(wp.x + Math.cos(ang) * rad, 0, wp.z + Math.sin(ang) * rad);
        tuftDummy.rotation.set(
          (seededPlotRand(i, t + 110) - 0.5) * 0.24,
          ang,
          (seededPlotRand(i, t + 130) - 0.5) * 0.24
        );
        tuftDummy.scale.setScalar(0.75 + seededPlotRand(i, t + 150) * 0.45);
        tuftDummy.updateMatrix();
        cornerTufts.setMatrixAt(i * 8 + t, tuftDummy.matrix);
      }

      const soilMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.soilNormal,
          bumpMap: textures.soilBump,
          bumpScale: 0.045,
          emissive: new THREE.Color(0x4a2f15),
          emissiveIntensity: 0,
          roughness: 0.9,
        })
      );

      const soilBaseMesh = new THREE.Mesh(soilBaseGeo, soilMat);
      soilBaseMesh.position.y = 0.065;
      soilBaseMesh.receiveShadow = true;
      soilBaseMesh.userData.hitTarget = { type: 'plot', index: i };
      root.add(soilBaseMesh);

      const soilSculptedMesh = new THREE.Mesh(soilSculptedGeo, soilMat);
      soilSculptedMesh.position.y = 0.152;
      soilSculptedMesh.castShadow = true;
      soilSculptedMesh.receiveShadow = true;
      soilSculptedMesh.userData.hitTarget = { type: 'plot', index: i };
      root.add(soilSculptedMesh);

      const soilFlatMesh = new THREE.Mesh(soilFlatGeo, soilMat);
      soilFlatMesh.position.y = 0.195;
      soilFlatMesh.receiveShadow = true;
      soilFlatMesh.visible = false;
      soilFlatMesh.userData.hitTarget = { type: 'plot', index: i };
      root.add(soilFlatMesh);

      // Populate organic soil clods on the sculpted bed
      for (let c = 0; c < CLODS_PER_PLOT; c++) {
        const lx = (seededPlotRand(i, c * 3) * 2 - 1) * 0.62;
        const lz = (seededPlotRand(i, c * 3 + 1) * 2 - 1) * 0.62;
        const ly = 0.15 + getSculptedSoilHeight(lx, lz) + 0.012;
        this.clodDummy.position.set(wp.x + lx, ly, wp.z + lz);
        this.clodDummy.rotation.set(c * 0.7, c * 1.1, c * 0.4);
        this.clodDummy.scale.set(
          0.7 + seededPlotRand(i, c * 3 + 2) * 0.65,
          0.5 + seededPlotRand(i, c * 5 + 2) * 0.4,
          0.7 + seededPlotRand(i, c * 7 + 2) * 0.65
        );
        this.clodDummy.updateMatrix();
        this.clodInstanced.setMatrixAt(i * CLODS_PER_PLOT + c, this.clodDummy.matrix);
      }

      // Stationary 3D fertilizer granules placed directly on soil surface
      const fertGranuleMesh = new THREE.InstancedMesh(granuleGeo, this.matGranule, GRANULES_PER_PLOT);
      fertGranuleMesh.castShadow = false;
      fertGranuleMesh.receiveShadow = true;
      fertGranuleMesh.visible = false;
      for (let gIdx = 0; gIdx < GRANULES_PER_PLOT; gIdx++) {
        const ang = (gIdx / GRANULES_PER_PLOT) * Math.PI * 2 + seededPlotRand(i, gIdx + 200) * 0.5;
        const rad = 0.34 + seededPlotRand(i, gIdx + 240) * 0.34;
        const gx = THREE.MathUtils.clamp(Math.cos(ang) * rad, -0.65, 0.65);
        const gz = THREE.MathUtils.clamp(Math.sin(ang) * rad, -0.65, 0.65);
        const gy = 0.15 + getSculptedSoilHeight(gx, gz) + 0.014;
        dummy.position.set(gx, gy, gz);
        dummy.rotation.set(gIdx * 0.9, gIdx * 1.3, gIdx * 0.5);
        const sc = 0.78 + seededPlotRand(i, gIdx + 280) * 0.55;
        dummy.scale.set(sc, sc * 0.72, sc);
        dummy.updateMatrix();
        fertGranuleMesh.setMatrixAt(gIdx, dummy.matrix);
        fertGranuleMesh.setColorAt(gIdx, new THREE.Color(0xf5f0dc));
      }
      fertGranuleMesh.instanceMatrix.needsUpdate = true;
      if (fertGranuleMesh.instanceColor) fertGranuleMesh.instanceColor.needsUpdate = true;
      fertGranuleMesh.userData.hitTarget = { type: 'plot', index: i };
      root.add(fertGranuleMesh);

      // Lock stake with placard & brass lock
      const lockStake = new THREE.Group();
      const post = new THREE.Mesh(lockPostGeo, this.matTrunk);
      post.position.y = 0.36;
      post.castShadow = true;
      const sign = new THREE.Mesh(lockSignGeo, lockSignMat);
      sign.position.set(0, 0.54, 0.055);
      sign.castShadow = true;
      const trim = new THREE.Mesh(lockTrimGeo, this.matWoodCorner);
      trim.position.set(0, 0.68, 0.055);
      const arch = new THREE.Mesh(lockArchGeo, lockBrassMat);
      arch.position.set(0, 0.56, 0.095);
      lockStake.add(post, sign, trim, arch);
      lockStake.userData.hitTarget = { type: 'plot', index: i };
      root.add(lockStake);

      // Miniature wooden plant label stake in front-right soil corner
      const markerStake = new THREE.Group();
      markerStake.position.set(0.56, 0.17, 0.56);
      markerStake.rotation.y = -0.4;
      const mPost = new THREE.Mesh(markerPostGeo, this.matTrunk);
      mPost.position.y = 0.14;
      const mPlate = new THREE.Mesh(markerPlateGeo, markerMat);
      mPlate.position.set(0, 0.29, 0.01);
      mPlate.rotation.x = -0.38;
      markerStake.add(mPost, mPlate);
      markerStake.visible = false;
      markerStake.userData.hitTarget = { type: 'plot', index: i };
      root.add(markerStake);

      const selectionRing = new THREE.Mesh(
        ringGeo,
        this.trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xfacc15,
            transparent: true,
            opacity: 0.92,
          })
        )
      );
      selectionRing.position.y = 0.258;
      selectionRing.visible = false;
      root.add(selectionRing);

      const qualityRing = new THREE.Mesh(
        qRingGeo,
        this.trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xfbbf24,
            transparent: true,
            opacity: 0.72,
          })
        )
      );
      qualityRing.position.y = 0.244;
      qualityRing.visible = false;
      root.add(qualityRing);

      const cropAnchor = new THREE.Group();
      cropAnchor.position.y = 0.21;
      cropAnchor.userData.hitTarget = { type: 'plot', index: i };
      root.add(cropAnchor);

      const pestOrbs: THREE.Mesh[] = [];
      for (let p = 0; p < 3; p++) {
        const orb = new THREE.Mesh(orbGeo, this.matPestOrb);
        orb.visible = false;
        root.add(orb);
        pestOrbs.push(orb);
      }

      this.group.add(root);
      this.slots.push({
        index: i,
        wx: wp.x,
        wz: wp.z,
        root,
        soilBaseMesh,
        soilSculptedMesh,
        soilFlatMesh,
        soilMat,
        lockStake,
        markerStake,
        cropAnchor,
        currentCropKey: '',
        currentCropId: null,
        currentMorphStage: '',
        displayGrowth: 0,
        selectionRing,
        qualityRing,
        pestOrbs,
        fertGranuleMesh,
        lastFertKey: '',
        isSeededLayout: false,
        wasLocked: false,
        popSpring: new SpringScalar(1, 220, 13),
        phase: i * 0.43,
      });
    }

    cornerTufts.instanceMatrix.needsUpdate = true;
    this.group.add(cornerTufts);
    this.clodInstanced.instanceMatrix.needsUpdate = true;
  }

  triggerTapBounce(plotIndex: number) {
    const slot = this.slots[plotIndex];
    if (slot) {
      slot.popSpring.impulse(3.2);
    }
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.disposableGeos.push(g);
    return g;
  }
  private trackMat<T extends THREE.Material>(m: T): T {
    this.disposableMats.push(m);
    return m;
  }

  private tagGroup(group: THREE.Group, plotIndex: number) {
    group.userData.hitTarget = { type: 'plot', index: plotIndex };
    group.traverse((child) => {
      child.userData.hitTarget = { type: 'plot', index: plotIndex };
    });
  }

  private clearCropAnchor(anchor: THREE.Group) {
    while (anchor.children.length > 0) {
      anchor.remove(anchor.children[0]);
    }
  }

  private spawnBurst(plotIndex: number, kind: FarmVisualEvent['kind']) {
    if (kind === 'fertilize') return;
    const wp = gridPointToWorld(plotWorldPoint(plotIndex));
    const slot = this.slots[plotIndex];
    if (slot) slot.popSpring.impulse(4.2);

    const color =
      kind === 'water'
        ? 0x38bdf8
        : kind === 'harvest'
          ? 0xfacc15
          : kind === 'pest'
            ? 0x4ade80
            : 0xa16207;
    const mat = this.trackMat(new THREE.MeshBasicMaterial({ color }));
    const geo = this.trackGeo(new THREE.SphereGeometry(0.065, 6, 6));

    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(wp.x, 0.5, wp.z);
      const ang = (i / 14) * Math.PI * 2;
      const spd = 1.0 + (i % 4) * 0.42;
      this.group.add(m);
      this.bursts.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(ang) * spd, 2.4 + (i % 3) * 0.75, Math.sin(ang) * spd),
        life: 0,
        maxLife: 0.85,
      });
    }
  }

  update(
    plots: readonly MobilePlot[],
    selectedPlot: number | null,
    events: readonly FarmVisualEvent[],
    windStrength: number,
    nightMix: number,
    dt: number,
    nowSec: number,
    reducedMotion: boolean
  ) {
    for (const ev of events) {
      if (ev.plotIndex >= 0 && !this.seenEvents.has(ev.id)) {
        this.seenEvents.add(ev.id);
        this.spawnBurst(ev.plotIndex, ev.kind);
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.group.remove(b.mesh);
        this.bursts.splice(i, 1);
        continue;
      }
      b.vel.y -= 6.5 * dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      b.mesh.scale.setScalar(Math.max(0.01, 1 - b.life / b.maxLife));
    }

    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i];
      const data = plots[i];
      if (!data) continue;

      slot.selectionRing.visible = selectedPlot === i;
      if (slot.selectionRing.visible && !reducedMotion) {
        const s = 1 + Math.sin(nowSec * 5) * 0.04;
        slot.selectionRing.scale.set(s, s, 1);
      }

      const isLocked = data.status === 'locked';
      const targetGrowth = data.status === 'ready' ? 1 : THREE.MathUtils.clamp(data.growth ?? 0, 0, 1);
      const morphStage: CropMorphStage | '' =
        data.cropId && (data.status === 'growing' || data.status === 'ready')
          ? resolveCropMorphStage(data.status, targetGrowth)
          : '';
      const isSeeded = data.status === 'growing' && morphStage === 'seeded';

      if (isLocked) {
        slot.lockStake.visible = true;
        slot.markerStake.visible = false;
        slot.soilSculptedMesh.visible = false;
        slot.soilFlatMesh.visible = true;
        slot.soilMat.map = this.textures.grass;
        slot.soilMat.bumpScale = 0.012;
        slot.soilMat.color.setHex(0x9cb38e);
        slot.soilMat.roughness = 0.92;
        slot.soilMat.emissiveIntensity = nightMix * 0.08;
      } else {
        slot.lockStake.visible = false;
        slot.markerStake.visible = data.status === 'growing' || data.status === 'ready';
        slot.soilSculptedMesh.visible = !isSeeded;
        slot.soilFlatMesh.visible = isSeeded;
        slot.soilMat.color.setHex(0xffffff);
        slot.soilMat.map =
          data.moisture < 20
            ? this.textures.soilDry
            : data.moisture >= 75
              ? this.textures.soilWet
              : this.textures.soilNormal;
        slot.soilMat.bumpScale = data.moisture < 20 ? 0.055 : 0.045;
        slot.soilMat.roughness = data.moisture >= 75 ? 0.5 : data.moisture < 20 ? 0.95 : 0.86;
        // Warm lantern light bounce on soil beds at night so every plot & seed is clearly visible
        slot.soilMat.emissiveIntensity = nightMix * 0.3;
      }

      if (slot.wasLocked !== isLocked) {
        slot.wasLocked = isLocked;
        for (let c = 0; c < CLODS_PER_PLOT; c++) {
          const lx = (seededPlotRand(i, c * 3) * 2 - 1) * 0.62;
          const lz = (seededPlotRand(i, c * 3 + 1) * 2 - 1) * 0.62;
          const ly = 0.15 + getSculptedSoilHeight(lx, lz) + 0.012;
          this.clodDummy.position.set(slot.wx + lx, ly, slot.wz + lz);
          this.clodDummy.rotation.set(c * 0.7, c * 1.1, c * 0.4);
          if (isLocked) {
            this.clodDummy.scale.setScalar(0);
          } else {
            this.clodDummy.scale.set(
              0.7 + seededPlotRand(i, c * 3 + 2) * 0.65,
              0.5 + seededPlotRand(i, c * 5 + 2) * 0.4,
              0.7 + seededPlotRand(i, c * 7 + 2) * 0.65
            );
          }
          this.clodDummy.updateMatrix();
          this.clodInstanced.setMatrixAt(i * CLODS_PER_PLOT + c, this.clodDummy.matrix);
        }
        this.clodInstanced.instanceMatrix.needsUpdate = true;
      }

      const cropKey = data.cropId && morphStage ? `${data.cropId}:${morphStage}` : 'empty';
      if (slot.currentCropKey !== cropKey) {
        const sameCropAdvance =
          slot.currentCropId === data.cropId && slot.currentMorphStage !== '' && morphStage !== '';
        slot.currentCropKey = cropKey;
        slot.currentCropId = data.cropId;
        slot.currentMorphStage = morphStage;
        this.clearCropAnchor(slot.cropAnchor);
        if (data.cropId && morphStage) {
          const mesh = buildCropStageMesh(this.cropPool, data.cropId, morphStage);
          this.tagGroup(mesh, i);
          slot.cropAnchor.add(mesh);
          if (sameCropAdvance) {
            slot.popSpring.value = 0.84;
            slot.popSpring.impulse(2.1);
          } else {
            slot.displayGrowth = targetGrowth;
            slot.popSpring.value = 0.55;
            slot.popSpring.impulse(3.2);
          }
        } else {
          slot.displayGrowth = 0;
        }
      }

      if (slot.cropAnchor.children.length > 0) {
        slot.displayGrowth = reducedMotion
          ? targetGrowth
          : THREE.MathUtils.lerp(slot.displayGrowth, targetGrowth, 1 - Math.exp(-6 * dt));
        const { scaleXZ, scaleY } = resolveCropContinuousScale(data.status, slot.displayGrowth);
        const springY = reducedMotion ? 1 : Math.max(0.5, slot.popSpring.step(dt));
        const invXZ = 1 / Math.sqrt(Math.max(0.5, springY));
        const readyBob =
          !reducedMotion && data.status === 'ready' ? Math.sin(nowSec * 3.5 + slot.phase) * 0.045 : 0;

        slot.cropAnchor.scale.set(scaleXZ * invXZ, scaleY * springY + readyBob, scaleXZ * invXZ);

        const isSeedHollow = morphStage === 'seeded';
        if (!reducedMotion && !isSeedHollow) {
          const wv = windWave(nowSec, slot.wx, slot.wz, windStrength);
          slot.cropAnchor.rotation.z = wv;
          slot.cropAnchor.rotation.x = wv * (0.38 + slot.displayGrowth * 0.17);
        } else {
          slot.cropAnchor.rotation.set(0, 0, 0);
        }
        // Fixed per plot so a crop keeps its orientation between stages.
        slot.cropAnchor.rotation.y = isSeedHollow ? 0 : Math.sin(slot.phase * 7.7) * 0.12;
      }

      if (data.status === 'ready' && data.quality && QUALITY_RING_COLORS[data.quality]) {
        slot.qualityRing.visible = true;
        const mat = slot.qualityRing.material as THREE.MeshBasicMaterial;
        mat.color.setHex(QUALITY_RING_COLORS[data.quality]);
        mat.opacity = reducedMotion ? 0.72 : 0.55 + Math.sin(nowSec * 4 + slot.phase) * 0.25;
      } else {
        slot.qualityRing.visible = false;
      }

      slot.pestOrbs.forEach((orb, idx) => {
        orb.visible = Boolean(data.pest);
        if (orb.visible) {
          const ang = nowSec * 3.1 + idx * 2.1 + slot.phase;
          orb.position.set(
            Math.cos(ang) * 0.44,
            0.62 + Math.sin(ang * 2.4) * 0.16,
            Math.sin(ang) * 0.44
          );
        }
      });

      // Stationary 3D fertilizer granules resting directly on the plot soil surface
      const hasFert = Boolean(data.fertilizer && (data.status === 'growing' || data.status === 'ready'));
      slot.fertGranuleMesh.visible = hasFert;
      if (hasFert) {
        const rawFertId = data.fertilizerId ?? data.lastFertilizerId ?? '';
        const fertKind: keyof typeof FERTILIZER_PALETTES = rawFertId.includes('premium')
          ? 'premium'
          : rawFertId.includes('growth')
            ? 'growth'
            : 'nutrition';
        const palette = FERTILIZER_PALETTES[fertKind];

        if (slot.lastFertKey !== fertKind) {
          slot.lastFertKey = fertKind;
          for (let gIdx = 0; gIdx < GRANULES_PER_PLOT; gIdx++) {
            slot.fertGranuleMesh.setColorAt(
              gIdx,
              this.granuleColorTmp.setHex(palette[gIdx % palette.length])
            );
          }
          if (slot.fertGranuleMesh.instanceColor) {
            slot.fertGranuleMesh.instanceColor.needsUpdate = true;
          }
        }

        if (slot.isSeededLayout !== isSeeded) {
          slot.isSeededLayout = isSeeded;
          for (let gIdx = 0; gIdx < GRANULES_PER_PLOT; gIdx++) {
            const ang = (gIdx / GRANULES_PER_PLOT) * Math.PI * 2 + seededPlotRand(i, gIdx + 200) * 0.5;
            const rad = 0.34 + seededPlotRand(i, gIdx + 240) * 0.34;
            const gx = THREE.MathUtils.clamp(Math.cos(ang) * rad, -0.65, 0.65);
            const gz = THREE.MathUtils.clamp(Math.sin(ang) * rad, -0.65, 0.65);
            const gy = isSeeded ? 0.195 + 0.014 : 0.15 + getSculptedSoilHeight(gx, gz) + 0.014;
            this.granuleDummy.position.set(gx, gy, gz);
            this.granuleDummy.rotation.set(gIdx * 0.9, gIdx * 1.3, gIdx * 0.5);
            const sc = 0.78 + seededPlotRand(i, gIdx + 280) * 0.55;
            this.granuleDummy.scale.set(sc, sc * 0.72, sc);
            this.granuleDummy.updateMatrix();
            slot.fertGranuleMesh.setMatrixAt(gIdx, this.granuleDummy.matrix);
          }
          slot.fertGranuleMesh.instanceMatrix.needsUpdate = true;
        }
      }
    }
  }

  dispose() {
    this.cropPool.dispose();
    for (const g of this.disposableGeos) g.dispose();
    for (const m of this.disposableMats) m.dispose();
  }
}
