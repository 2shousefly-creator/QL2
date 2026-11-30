import * as THREE from 'three';
import type { CropId } from '../farmTypes';
import { plotWorldPoint } from '../farmWorldLayout';
import type { MobilePlot } from '../mobile/mobileTypes';
import type { FarmVisualEvent } from '../pixi/farmPixiTypes';
import { gridPointToWorld } from './FarmThreeCoords';
import { SpringScalar, windWave } from './FarmThreeMotionKit';
import type { FarmThreeTextures } from './FarmThreeTextures';

const QUALITY_RING_COLORS: Record<string, number> = {
  tot: 0x34d399,
  hiem: 0xc084fc,
  hoan_my: 0xfbbf24,
};

type PlotSlot3D = {
  index: number;
  wx: number;
  wz: number;
  root: THREE.Group;
  soilMesh: THREE.Mesh;
  soilMat: THREE.MeshStandardMaterial;
  furrowGroup: THREE.Group;
  lockStake: THREE.Group;
  cropAnchor: THREE.Group;
  currentCropKey: string;
  selectionRing: THREE.Mesh;
  qualityRing: THREE.Mesh;
  pestOrbs: THREE.Mesh[];
  fertSparkles: THREE.Mesh[];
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

  private readonly disposableGeos: THREE.BufferGeometry[] = [];
  private readonly disposableMats: THREE.Material[] = [];

  private readonly matStem = new THREE.MeshStandardMaterial({ color: 0x4b9336, roughness: 0.78 });
  private readonly matLeafLight = new THREE.MeshStandardMaterial({ color: 0x6ac44d, roughness: 0.72 });
  private readonly matLeafDark = new THREE.MeshStandardMaterial({ color: 0x2f7532, roughness: 0.78 });
  private readonly matTrunk = new THREE.MeshStandardMaterial({ color: 0x734a28, roughness: 0.9 });
  private readonly matDarkPit = new THREE.MeshStandardMaterial({ color: 0x28160b, roughness: 0.96 });
  private readonly matSoilClod = new THREE.MeshStandardMaterial({ color: 0x4e301a, roughness: 0.95 });
  private readonly matBlossomWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
  private readonly matBlossomYellow = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.45 });
  private readonly matBlossomPink = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.45 });
  private readonly matWoodBorder: THREE.MeshStandardMaterial;
  private readonly matWoodCorner: THREE.MeshStandardMaterial;
  private readonly matPestOrb = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: new THREE.Color(0x991b1b),
    emissiveIntensity: 0.6,
  });
  private readonly matFertSparkle = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: new THREE.Color(0xfacc15),
    emissiveIntensity: 0.9,
  });

  constructor(private readonly textures: FarmThreeTextures) {
    this.matWoodBorder = new THREE.MeshStandardMaterial({
      map: textures.wood,
      color: 0x9e6a3d,
      roughness: 0.85,
    });
    this.matWoodCorner = new THREE.MeshStandardMaterial({
      color: 0x6b4323,
      roughness: 0.88,
    });
    this.disposableMats.push(
      this.matStem,
      this.matLeafLight,
      this.matLeafDark,
      this.matTrunk,
      this.matDarkPit,
      this.matSoilClod,
      this.matBlossomWhite,
      this.matBlossomYellow,
      this.matBlossomPink,
      this.matWoodBorder,
      this.matWoodCorner,
      this.matPestOrb,
      this.matFertSparkle
    );

    const frameGeo = this.trackGeo(new THREE.BoxGeometry(1.78, 0.16, 1.78));
    const cornerPostGeo = this.trackGeo(new THREE.BoxGeometry(0.15, 0.25, 0.15));
    const soilGeo = this.trackGeo(new THREE.BoxGeometry(1.56, 0.18, 1.56));
    const furrowGeo = this.trackGeo(new THREE.CapsuleGeometry(0.068, 1.24, 4, 8));
    furrowGeo.rotateZ(Math.PI / 2);
    const ringGeo = this.trackGeo(new THREE.RingGeometry(0.84, 0.97, 32));
    ringGeo.rotateX(-Math.PI / 2);
    const qRingGeo = this.trackGeo(new THREE.RingGeometry(0.68, 0.78, 32));
    qRingGeo.rotateX(-Math.PI / 2);
    const orbGeo = this.trackGeo(new THREE.OctahedronGeometry(0.078, 0));

    for (let i = 0; i < 24; i++) {
      const wp = gridPointToWorld(plotWorldPoint(i));
      const root = new THREE.Group();
      root.position.set(wp.x, 0, wp.z);

      const frame = new THREE.Mesh(frameGeo, this.matWoodBorder);
      frame.position.y = 0.085;
      frame.castShadow = true;
      frame.receiveShadow = true;
      frame.userData.hitTarget = { type: 'plot', index: i };
      root.add(frame);

      for (const cx of [-0.84, 0.84]) {
        for (const cz of [-0.84, 0.84]) {
          const cp = new THREE.Mesh(cornerPostGeo, this.matWoodCorner);
          cp.position.set(cx, 0.125, cz);
          cp.castShadow = true;
          cp.userData.hitTarget = { type: 'plot', index: i };
          root.add(cp);
        }
      }

      const soilMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.soilNormal,
          emissive: new THREE.Color(0x4a2f15),
          emissiveIntensity: 0,
          roughness: 0.92,
        })
      );
      const soilMesh = new THREE.Mesh(soilGeo, soilMat);
      soilMesh.position.y = 0.11;
      soilMesh.receiveShadow = true;
      soilMesh.userData.hitTarget = { type: 'plot', index: i };
      root.add(soilMesh);

      // 3D sculpted soil furrow ridges on each unlocked bed
      const furrowGroup = new THREE.Group();
      furrowGroup.position.y = 0.195;
      for (const fz of [-0.46, -0.16, 0.16, 0.46]) {
        const ridge = new THREE.Mesh(furrowGeo, soilMat);
        ridge.position.set(0, 0, fz);
        ridge.receiveShadow = true;
        ridge.userData.hitTarget = { type: 'plot', index: i };
        furrowGroup.add(ridge);
      }
      root.add(furrowGroup);

      const lockStake = new THREE.Group();
      const post = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 0.55, 8)), this.matTrunk);
      post.position.y = 0.35;
      const sign = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.45, 0.25, 0.06)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0xc2935c, roughness: 0.85 }))
      );
      sign.position.set(0, 0.52, 0.05);
      lockStake.add(post, sign);
      lockStake.userData.hitTarget = { type: 'plot', index: i };
      root.add(lockStake);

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
      selectionRing.position.y = 0.255;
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
      qualityRing.position.y = 0.242;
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

      const fertSparkles: THREE.Mesh[] = [];
      for (let s = 0; s < 2; s++) {
        const sp = new THREE.Mesh(orbGeo, this.matFertSparkle);
        sp.scale.setScalar(0.75);
        sp.visible = false;
        root.add(sp);
        fertSparkles.push(sp);
      }

      this.group.add(root);
      this.slots.push({
        index: i,
        wx: wp.x,
        wz: wp.z,
        root,
        soilMesh,
        soilMat,
        furrowGroup,
        lockStake,
        cropAnchor,
        currentCropKey: '',
        selectionRing,
        qualityRing,
        pestOrbs,
        fertSparkles,
        popSpring: new SpringScalar(1, 220, 13),
        phase: i * 0.43,
      });
    }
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

  /**
   * Stage 'seeded': Recessed central planting hollow (sunken dark earth pit + rim of loose dug clods)
   * with 1 recognizable 3D seed emerging cleanly per CropId.
   */
  private buildSeededHollow(cropId: CropId): THREE.Group {
    const g = new THREE.Group();

    // Recessed soil pit floor & loose dug earth rim
    const pitRim = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.28, 0.068, 8, 18)), this.matSoilClod);
    pitRim.rotation.x = Math.PI / 2;
    pitRim.position.y = 0.035;
    pitRim.receiveShadow = true;
    g.add(pitRim);

    const pitCenter = new THREE.Mesh(this.trackGeo(new THREE.CircleGeometry(0.25, 16)), this.matDarkPit);
    pitCenter.rotation.x = -Math.PI / 2;
    pitCenter.position.y = 0.015;
    g.add(pitCenter);

    for (let c = 0; c < 6; c++) {
      const ang = (c / 6) * Math.PI * 2 + 0.3;
      const clod = new THREE.Mesh(this.trackGeo(new THREE.DodecahedronGeometry(0.055, 0)), this.matSoilClod);
      clod.position.set(Math.cos(ang) * 0.32, 0.04, Math.sin(ang) * 0.32);
      g.add(clod);
    }

    const makeSeedMat = (hex: number, rough = 0.45) =>
      this.trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: rough }));

    // 1 unique emerging 3D seed per CropId sitting inside & rising out of the pit
    const seedMesh = new THREE.Group();
    seedMesh.position.y = 0.07;

    switch (cropId) {
      case 'carrot': {
        const body = new THREE.Mesh(this.trackGeo(new THREE.CapsuleGeometry(0.045, 0.14, 4, 8)), makeSeedMat(0xd6a468));
        body.rotation.z = -0.35;
        const tip = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.025, 0.08, 6)), this.matLeafLight);
        tip.position.set(0.05, 0.1, 0);
        seedMesh.add(body, tip);
        break;
      }
      case 'cabbage': {
        const orb = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.082, 12, 10)), makeSeedMat(0x5c2c16, 0.28));
        seedMesh.add(orb);
        break;
      }
      case 'potato': {
        const tuber = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.115, 12, 10)), makeSeedMat(0xc99c62, 0.8));
        tuber.scale.set(1.3, 0.82, 0.95);
        tuber.rotation.y = 0.4;
        const eye1 = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.022, 0.06, 6)), this.matLeafLight);
        eye1.position.set(0.06, 0.09, 0.03);
        const eye2 = eye1.clone();
        eye2.position.set(-0.05, 0.08, -0.02);
        seedMesh.add(tuber, eye1, eye2);
        break;
      }
      case 'tomato': {
        const flat = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.08, 10, 8)), makeSeedMat(0xfde68a, 0.55));
        flat.scale.set(1.0, 0.35, 1.35);
        flat.rotation.x = 0.65;
        seedMesh.add(flat);
        break;
      }
      case 'strawberry': {
        const heart = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.075, 0.13, 10)), makeSeedMat(0xe11d48, 0.38));
        heart.rotation.z = 0.25;
        seedMesh.add(heart);
        break;
      }
      case 'corn': {
        const kernel = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.095, 0.14, 0.065)), makeSeedMat(0xfacc15, 0.32));
        kernel.rotation.z = -0.15;
        const germ = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.06, 0.05, 0.07)), makeSeedMat(0xfef9c3));
        germ.position.y = -0.04;
        seedMesh.add(kernel, germ);
        break;
      }
      case 'pumpkin': {
        const flat = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.11, 12, 8)), makeSeedMat(0xfef3c7, 0.48));
        flat.scale.set(0.82, 0.32, 1.45);
        flat.rotation.x = 0.55;
        seedMesh.add(flat);
        break;
      }
      case 'watermelon': {
        const tear = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.09, 10, 8)), makeSeedMat(0x1f2937, 0.25));
        tear.scale.set(0.78, 0.32, 1.35);
        tear.rotation.x = 0.6;
        seedMesh.add(tear);
        break;
      }
      case 'pineapple': {
        for (let l = 0; l < 5; l++) {
          const ang = (l / 5) * Math.PI * 2;
          const slip = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.036, 0.19, 6)), this.matLeafLight);
          slip.position.set(Math.cos(ang) * 0.05, 0.06, Math.sin(ang) * 0.05);
          slip.rotation.set(Math.sin(ang) * 0.4, 0, -Math.cos(ang) * 0.4);
          seedMesh.add(slip);
        }
        break;
      }
      case 'banana': {
        const corm = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.11, 10, 8)), makeSeedMat(0x6b4423, 0.85));
        const shoot = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.04, 0.14, 8)), this.matLeafLight);
        shoot.position.y = 0.11;
        seedMesh.add(corm, shoot);
        break;
      }
      case 'orange': {
        const pip = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.062, 0.13, 10)), makeSeedMat(0xfef9c3, 0.35));
        pip.rotation.z = -0.3;
        seedMesh.add(pip);
        break;
      }
      case 'mango': {
        const pit = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.13, 12, 10)), makeSeedMat(0xd6b078, 0.82));
        pit.scale.set(0.85, 0.42, 1.55);
        pit.rotation.x = 0.45;
        seedMesh.add(pit);
        break;
      }
      case 'apple': {
        const pip = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.055, 0.125, 10)), makeSeedMat(0x5c2d16, 0.25));
        pip.rotation.z = 0.22;
        seedMesh.add(pip);
        break;
      }
      case 'pear': {
        const pip = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.048, 0.14, 10)), makeSeedMat(0x3b1f10, 0.28));
        pip.rotation.z = -0.22;
        seedMesh.add(pip);
        break;
      }
      case 'grape': {
        const orb = new THREE.Mesh(this.trackGeo(new THREE.DodecahedronGeometry(0.078, 1)), makeSeedMat(0x7c4a26, 0.65));
        orb.scale.set(0.85, 1.25, 0.85);
        seedMesh.add(orb);
        break;
      }
      case 'dragon_fruit': {
        // Lúa — unhusked golden paddy grain (hạt thóc)
        const grain = new THREE.Mesh(this.trackGeo(new THREE.CapsuleGeometry(0.042, 0.14, 4, 8)), makeSeedMat(0xf59e0b, 0.45));
        grain.rotation.z = 0.4;
        const awn = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 4)), makeSeedMat(0xfde047));
        awn.position.set(-0.08, 0.09, 0);
        awn.rotation.z = 0.4;
        seedMesh.add(grain, awn);
        break;
      }
      case 'avocado': {
        const pit = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.135, 14, 12)), makeSeedMat(0x7c4523, 0.35));
        pit.scale.set(1, 1.15, 1);
        const cleft = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.018, 0.22, 0.04)), makeSeedMat(0x45220e));
        cleft.position.y = 0.06;
        seedMesh.add(pit, cleft);
        break;
      }
      case 'durian': {
        const pit = new THREE.Mesh(this.trackGeo(new THREE.CapsuleGeometry(0.085, 0.1, 6, 10)), makeSeedMat(0x6b2f16, 0.28));
        pit.rotation.z = 0.3;
        seedMesh.add(pit);
        break;
      }
      case 'mangosteen': {
        const pit = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.095, 12, 10)), makeSeedMat(0x581c87, 0.42));
        pit.scale.set(1.15, 0.85, 0.9);
        seedMesh.add(pit);
        break;
      }
    }

    g.add(seedMesh);
    return g;
  }

  private buildCropMesh(cropId: CropId, stage: MobilePlot['artStage'], plotIndex: number): THREE.Group {
    if (stage === 'seeded') {
      const seeded = this.buildSeededHollow(cropId);
      this.tagGroup(seeded, plotIndex);
      return seeded;
    }

    const g = new THREE.Group();
    const makeFruitMat = (hex: number) =>
      this.trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.34 }));

    if (stage === 'sprout') {
      for (const [ox, oz] of [
        [-0.22, -0.18],
        [0.22, -0.16],
        [-0.18, 0.22],
        [0.22, 0.2],
      ]) {
        const stalk = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.025, 0.032, 0.22, 6)), this.matStem);
        stalk.position.set(ox, 0.11, oz);
        const l1 = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.085, 8, 6)), this.matLeafLight);
        l1.scale.set(1.3, 0.45, 0.8);
        l1.position.set(ox - 0.06, 0.22, oz);
        const l2 = l1.clone();
        l2.position.set(ox + 0.06, 0.22, oz);
        g.add(stalk, l1, l2);
      }
      this.tagGroup(g, plotIndex);
      return g;
    }

    const maturityScale = stage === 'young' ? 0.58 : stage === 'growing' ? 0.78 : stage === 'mature' ? 0.96 : 1.08;
    const isBlossomStage = stage === 'young';
    const isFruitVisible = stage === 'growing' || stage === 'mature' || stage === 'ready';

    switch (cropId) {
      case 'carrot': {
        const carrotMat = makeFruitMat(0xf97316);
        for (const [x, z] of [
          [-0.28, -0.26],
          [0.28, -0.26],
          [-0.28, 0.26],
          [0.28, 0.26],
        ]) {
          if (isFruitVisible) {
            const shoulder = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.115, 0.26, 12)), carrotMat);
            shoulder.rotation.x = Math.PI;
            shoulder.position.set(x, 0.09, z);
            g.add(shoulder);
          }
          for (let b = 0; b < 4; b++) {
            const frond = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.068, 0.38, 6)), this.matLeafLight);
            frond.position.set(x + (b - 1.5) * 0.035, 0.27, z);
            frond.rotation.z = (b - 1.5) * 0.28;
            frond.castShadow = true;
            g.add(frond);
          }
        }
        break;
      }

      case 'cabbage': {
        const innerMat = makeFruitMat(0xa3e635);
        for (const [ox, oz] of [
          [-0.28, -0.24],
          [0.28, 0.24],
          [-0.25, 0.25],
          [0.25, -0.25],
        ]) {
          const head = new THREE.Mesh(this.trackGeo(new THREE.IcosahedronGeometry(0.2, 2)), innerMat);
          head.position.set(ox, 0.16, oz);
          head.castShadow = true;
          g.add(head);
          for (let l = 0; l < 4; l++) {
            const leaf = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.165, 8, 6)), this.matLeafLight);
            const ang = (l * Math.PI) / 2;
            leaf.scale.set(1.25, 0.36, 0.95);
            leaf.position.set(ox + Math.cos(ang) * 0.14, 0.1, oz + Math.sin(ang) * 0.14);
            leaf.rotation.y = -ang;
            g.add(leaf);
          }
        }
        break;
      }

      case 'potato': {
        const tuberMat = makeFruitMat(0xd6a66c);
        for (const [ox, oz] of [
          [-0.25, -0.22],
          [0.25, 0.22],
          [0.05, -0.05],
        ]) {
          const bush = new THREE.Mesh(this.trackGeo(new THREE.IcosahedronGeometry(0.24, 1)), this.matLeafDark);
          bush.position.set(ox, 0.24, oz);
          bush.castShadow = true;
          g.add(bush);
          if (isBlossomStage) {
            const fl = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.055, 6, 6)), this.matBlossomWhite);
            fl.position.set(ox, 0.46, oz);
            g.add(fl);
          }
          if (isFruitVisible) {
            const spud = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.11, 8, 6)), tuberMat);
            spud.scale.set(1.3, 0.85, 0.95);
            spud.position.set(ox + 0.15, 0.06, oz + 0.14);
            g.add(spud);
          }
        }
        break;
      }

      case 'tomato': {
        const fruitMat = makeFruitMat(0xef4444);
        for (const [ox, oz] of [
          [-0.26, -0.22],
          [0.26, 0.2],
        ]) {
          const stake = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.86, 6)), this.matTrunk);
          stake.position.set(ox, 0.43, oz);
          stake.castShadow = true;
          const bush = new THREE.Mesh(this.trackGeo(new THREE.IcosahedronGeometry(0.28, 1)), this.matLeafDark);
          bush.position.set(ox, 0.42, oz);
          bush.castShadow = true;
          g.add(stake, bush);
          if (isBlossomStage) {
            const fl = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.05, 6, 6)), this.matBlossomYellow);
            fl.position.set(ox + 0.2, 0.48, oz);
            g.add(fl);
          }
          if (isFruitVisible) {
            for (let k = 0; k < 4; k++) {
              const ang = (k * Math.PI) / 2 + 0.3;
              const orb = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.088, 10, 8)), fruitMat);
              orb.position.set(ox + Math.cos(ang) * 0.24, 0.32 + (k % 2) * 0.18, oz + Math.sin(ang) * 0.24);
              g.add(orb);
            }
          }
        }
        break;
      }

      case 'strawberry': {
        const berryMat = makeFruitMat(0xe11d48);
        for (const [ox, oz] of [
          [-0.28, -0.24],
          [0.28, -0.2],
          [-0.22, 0.26],
          [0.24, 0.25],
        ]) {
          const clump = new THREE.Mesh(this.trackGeo(new THREE.IcosahedronGeometry(0.2, 1)), this.matLeafLight);
          clump.scale.set(1.2, 0.75, 1.2);
          clump.position.set(ox, 0.15, oz);
          g.add(clump);
          if (isBlossomStage) {
            const fl = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.045, 6, 6)), this.matBlossomWhite);
            fl.position.set(ox + 0.12, 0.22, oz + 0.12);
            g.add(fl);
          }
          if (isFruitVisible) {
            for (let b = 0; b < 3; b++) {
              const ang = b * 2.1;
              const berry = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.058, 0.11, 8)), berryMat);
              berry.rotation.x = Math.PI;
              berry.position.set(ox + Math.cos(ang) * 0.18, 0.14, oz + Math.sin(ang) * 0.18);
              g.add(berry);
            }
          }
        }
        break;
      }

      case 'corn': {
        const cobMat = makeFruitMat(0xfacc15);
        for (const [ox, oz] of [
          [-0.28, -0.25],
          [0.28, -0.22],
          [-0.22, 0.28],
          [0.26, 0.24],
        ]) {
          const stalk = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.04, 0.06, 0.96, 8)), this.matStem);
          stalk.position.set(ox, 0.48, oz);
          stalk.castShadow = true;
          g.add(stalk);
          const tassel = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.08, 0.22, 6)), cobMat);
          tassel.position.set(ox, 1.02, oz);
          g.add(tassel);
          if (isFruitVisible) {
            const cob = new THREE.Mesh(this.trackGeo(new THREE.CapsuleGeometry(0.055, 0.14, 4, 8)), cobMat);
            cob.position.set(ox + 0.08, 0.56, oz);
            cob.rotation.z = -0.38;
            g.add(cob);
          }
        }
        break;
      }

      case 'pumpkin': {
        const pumpMat = makeFruitMat(0xea580c);
        for (const [ox, oz, r] of [
          [-0.24, -0.18, 0.25],
          [0.26, 0.2, 0.27],
        ]) {
          const leaf = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.22, 8, 6)), this.matLeafDark);
          leaf.scale.set(1.5, 0.25, 1.3);
          leaf.position.set(ox - 0.12, 0.08, oz + 0.1);
          g.add(leaf);
          if (isBlossomStage) {
            const fl = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.075, 8, 6)), this.matBlossomYellow);
            fl.position.set(ox, 0.14, oz);
            g.add(fl);
          }
          if (isFruitVisible) {
            const fruit = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(r, 12, 10)), pumpMat);
            fruit.scale.set(1.15, 0.78, 1.15);
            fruit.position.set(ox, r * 0.75, oz);
            fruit.castShadow = true;
            const peduncle = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.03, 0.05, 0.14, 6)), this.matTrunk);
            peduncle.position.set(ox, r * 1.48, oz);
            g.add(fruit, peduncle);
          }
        }
        break;
      }

      case 'watermelon': {
        const melonMat = makeFruitMat(0x166534);
        const stripeMat = makeFruitMat(0x84cc16);
        for (const [ox, oz] of [
          [-0.24, -0.16],
          [0.26, 0.2],
        ]) {
          const leaf = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.2, 8, 6)), this.matLeafLight);
          leaf.scale.set(1.4, 0.24, 1.2);
          leaf.position.set(ox - 0.14, 0.08, oz);
          g.add(leaf);
          if (isFruitVisible) {
            const fruit = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.24, 14, 10)), melonMat);
            fruit.scale.set(1.28, 0.92, 1.0);
            fruit.position.set(ox, 0.22, oz);
            fruit.castShadow = true;
            const band = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.22, 0.02, 6, 12)), stripeMat);
            band.position.set(ox, 0.22, oz);
            band.rotation.y = 0.5;
            g.add(fruit, band);
          }
        }
        break;
      }

      case 'pineapple': {
        const pineMat = makeFruitMat(0xd97706);
        for (const [ox, oz] of [
          [-0.25, -0.22],
          [0.25, 0.22],
        ]) {
          if (isFruitVisible) {
            const body = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.34, 10)), pineMat);
            body.position.set(ox, 0.2, oz);
            body.castShadow = true;
            g.add(body);
          }
          const crown = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.19, 0.34, 7)), this.matLeafLight);
          crown.position.set(ox, isFruitVisible ? 0.5 : 0.22, oz);
          g.add(crown);
        }
        break;
      }

      case 'dragon_fruit': {
        // Lúa (Golden Rice sheaves)
        const riceMat = makeFruitMat(isFruitVisible ? 0xf59e0b : 0x65a30d);
        for (let r = -1; r <= 1; r++) {
          for (let c = -1; c <= 1; c++) {
            const ox = r * 0.32;
            const oz = c * 0.32;
            const stalk = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.05, 0.08, 0.55, 6)), this.matStem);
            stalk.position.set(ox, 0.27, oz);
            const head = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.11, 8, 6)), riceMat);
            head.scale.set(0.85, 1.45, 0.85);
            head.position.set(ox + 0.04, 0.58, oz);
            head.rotation.z = -0.35;
            g.add(stalk, head);
          }
        }
        break;
      }

      case 'grape': {
        const grapeMat = makeFruitMat(0x7e22ce);
        for (const ox of [-0.45, 0.45]) {
          const p = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6)), this.matTrunk);
          p.position.set(ox, 0.45, 0);
          g.add(p);
        }
        const bar = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.05, 0.07, 0.72)), this.matLeafDark);
        bar.position.y = 0.88;
        bar.castShadow = true;
        g.add(bar);
        if (isFruitVisible) {
          for (const bx of [-0.25, 0, 0.25]) {
            const cluster = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.09, 0.22, 8)), grapeMat);
            cluster.rotation.x = Math.PI;
            cluster.position.set(bx, 0.68, 0);
            g.add(cluster);
          }
        }
        break;
      }

      case 'banana': {
        const banMat = makeFruitMat(0xfacc15);
        const trunk = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.09, 0.14, 0.95, 8)), this.matStem);
        trunk.position.y = 0.47;
        trunk.castShadow = true;
        g.add(trunk);
        for (let a = 0; a < 5; a++) {
          const ang = (a * Math.PI * 2) / 5;
          const palm = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.65, 0.04, 0.22)), this.matLeafLight);
          palm.position.set(Math.cos(ang) * 0.34, 0.92, Math.sin(ang) * 0.34);
          palm.rotation.set(0, -ang, -0.28);
          palm.castShadow = true;
          g.add(palm);
        }
        if (isFruitVisible) {
          for (let b = 0; b < 3; b++) {
            const ang = b * 2.1;
            const bunch = new THREE.Mesh(this.trackGeo(new THREE.CapsuleGeometry(0.06, 0.16, 4, 6)), banMat);
            bunch.position.set(Math.cos(ang) * 0.16, 0.74, Math.sin(ang) * 0.16);
            g.add(bunch);
          }
        }
        break;
      }

      case 'orange': {
        const orangeMat = makeFruitMat(0xf97316);
        const trunk = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.075, 0.12, 0.58, 8)), this.matTrunk);
        trunk.position.y = 0.29;
        trunk.castShadow = true;
        const canopy = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.45, 14, 10)), this.matLeafDark);
        canopy.position.y = 0.78;
        canopy.castShadow = true;
        g.add(trunk, canopy);
        for (let f = 0; f < 5; f++) {
          const ang = (f * Math.PI * 2) / 5;
          const orb = new THREE.Mesh(
            this.trackGeo(new THREE.SphereGeometry(isBlossomStage ? 0.05 : 0.09, 8, 8)),
            isBlossomStage ? this.matBlossomWhite : orangeMat
          );
          orb.position.set(Math.cos(ang) * 0.4, 0.74 + (f % 2) * 0.14, Math.sin(ang) * 0.4);
          g.add(orb);
        }
        break;
      }

      case 'mango': {
        const mangoMat = makeFruitMat(0xfbbf24);
        const trunk = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.085, 0.13, 0.68, 8)), this.matTrunk);
        trunk.position.y = 0.34;
        trunk.castShadow = true;
        const canopy = new THREE.Mesh(this.trackGeo(new THREE.IcosahedronGeometry(0.48, 2)), this.matLeafLight);
        canopy.scale.set(1.2, 0.85, 1.2);
        canopy.position.y = 0.86;
        canopy.castShadow = true;
        g.add(trunk, canopy);
        if (isFruitVisible) {
          for (let f = 0; f < 4; f++) {
            const ang = (f * Math.PI) / 2;
            const orb = new THREE.Mesh(this.trackGeo(new THREE.CapsuleGeometry(0.06, 0.1, 4, 8)), mangoMat);
            orb.position.set(Math.cos(ang) * 0.38, 0.64, Math.sin(ang) * 0.38);
            g.add(orb);
          }
        }
        break;
      }

      case 'apple': {
        const appleMat = makeFruitMat(0xdc2626);
        const trunk = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.08, 0.125, 0.64, 8)), this.matTrunk);
        trunk.position.y = 0.32;
        trunk.castShadow = true;
        const canopy = new THREE.Mesh(this.trackGeo(new THREE.IcosahedronGeometry(0.46, 2)), this.matLeafDark);
        canopy.position.y = 0.82;
        canopy.castShadow = true;
        g.add(trunk, canopy);
        for (let f = 0; f < 5; f++) {
          const ang = (f * Math.PI * 2) / 5;
          const orb = new THREE.Mesh(
            this.trackGeo(new THREE.SphereGeometry(isBlossomStage ? 0.055 : 0.085, 8, 8)),
            isBlossomStage ? this.matBlossomPink : appleMat
          );
          orb.position.set(Math.cos(ang) * 0.39, 0.76 + (f % 2) * 0.16, Math.sin(ang) * 0.39);
          g.add(orb);
        }
        break;
      }

      case 'pear': {
        const pearMat = makeFruitMat(0xbef264);
        const trunk = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.07, 0.11, 0.66, 8)), this.matTrunk);
        trunk.position.y = 0.33;
        trunk.castShadow = true;
        const canopy = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.42, 0.82, 12)), this.matLeafLight);
        canopy.position.y = 0.92;
        canopy.castShadow = true;
        g.add(trunk, canopy);
        if (isFruitVisible) {
          for (let f = 0; f < 4; f++) {
            const ang = (f * Math.PI) / 2 + 0.4;
            const pear = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.072, 0.15, 8)), pearMat);
            pear.position.set(Math.cos(ang) * 0.32, 0.7, Math.sin(ang) * 0.32);
            g.add(pear);
          }
        }
        break;
      }

      case 'avocado': {
        const avoMat = makeFruitMat(0x365314);
        const trunk = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.085, 0.135, 0.66, 8)), this.matTrunk);
        trunk.position.y = 0.33;
        trunk.castShadow = true;
        const canopy = new THREE.Mesh(this.trackGeo(new THREE.IcosahedronGeometry(0.48, 2)), this.matLeafDark);
        canopy.position.y = 0.86;
        canopy.castShadow = true;
        g.add(trunk, canopy);
        if (isFruitVisible) {
          for (let f = 0; f < 4; f++) {
            const ang = (f * Math.PI) / 2;
            const orb = new THREE.Mesh(this.trackGeo(new THREE.CapsuleGeometry(0.065, 0.08, 4, 8)), avoMat);
            orb.position.set(Math.cos(ang) * 0.4, 0.72, Math.sin(ang) * 0.4);
            g.add(orb);
          }
        }
        break;
      }

      case 'durian': {
        const durMat = makeFruitMat(0x84cc16);
        const trunk = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.09, 0.15, 0.76, 8)), this.matTrunk);
        trunk.position.y = 0.38;
        trunk.castShadow = true;
        const canopy = new THREE.Mesh(this.trackGeo(new THREE.IcosahedronGeometry(0.46, 2)), this.matLeafDark);
        canopy.scale.set(1.25, 0.75, 1.25);
        canopy.position.y = 0.96;
        canopy.castShadow = true;
        g.add(trunk, canopy);
        if (isFruitVisible) {
          for (let f = 0; f < 3; f++) {
            const ang = (f * Math.PI * 2) / 3;
            const spikeFruit = new THREE.Mesh(this.trackGeo(new THREE.IcosahedronGeometry(0.125, 0)), durMat);
            spikeFruit.position.set(Math.cos(ang) * 0.34, 0.62, Math.sin(ang) * 0.34);
            g.add(spikeFruit);
          }
        }
        break;
      }

      case 'mangosteen': {
        const mangMat = makeFruitMat(0x6b21a8);
        const trunk = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.08, 0.13, 0.65, 8)), this.matTrunk);
        trunk.position.y = 0.32;
        trunk.castShadow = true;
        const canopy = new THREE.Mesh(this.trackGeo(new THREE.IcosahedronGeometry(0.46, 2)), this.matLeafDark);
        canopy.position.y = 0.84;
        canopy.castShadow = true;
        g.add(trunk, canopy);
        if (isFruitVisible) {
          for (let f = 0; f < 5; f++) {
            const ang = (f * Math.PI * 2) / 5;
            const fx = Math.cos(ang) * 0.38;
            const fz = Math.sin(ang) * 0.38;
            const fy = 0.76 + (f % 2) * 0.16;
            const fruit = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.088, 10, 8)), mangMat);
            fruit.position.set(fx, fy, fz);
            const calyx = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 5)), this.matLeafLight);
            calyx.position.set(fx, fy + 0.085, fz);
            g.add(fruit, calyx);
          }
        }
        break;
      }
    }

    g.scale.setScalar(maturityScale);
    this.tagGroup(g, plotIndex);
    return g;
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
            : kind === 'fertilize'
              ? 0xfef08a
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

      if (data.status === 'locked') {
        slot.lockStake.visible = true;
        slot.furrowGroup.visible = false;
        slot.soilMat.map = this.textures.grass;
        slot.soilMat.color.setHex(0x88997f);
        slot.soilMat.roughness = 0.92;
        slot.soilMat.emissiveIntensity = nightMix * 0.08;
      } else {
        slot.lockStake.visible = false;
        // Hide straight ridges when showing the central seeded planting hollow so pit sits cleanly
        slot.furrowGroup.visible = !(data.status === 'growing' && data.artStage === 'seeded');
        slot.soilMat.color.setHex(0xffffff);
        slot.soilMat.map =
          data.moisture < 20
            ? this.textures.soilDry
            : data.moisture >= 75
              ? this.textures.soilWet
              : this.textures.soilNormal;
        slot.soilMat.roughness = data.moisture >= 75 ? 0.52 : data.moisture < 20 ? 0.96 : 0.88;
        // Warm lantern light bounce on soil beds at night so every plot & seed is clearly visible
        slot.soilMat.emissiveIntensity = nightMix * 0.3;
      }

      const cropKey = data.cropId ? `${data.cropId}:${data.artStage}:${data.status}` : 'empty';
      if (slot.currentCropKey !== cropKey) {
        slot.currentCropKey = cropKey;
        this.clearCropAnchor(slot.cropAnchor);
        if (data.cropId && (data.status === 'growing' || data.status === 'ready')) {
          slot.cropAnchor.add(this.buildCropMesh(data.cropId, data.artStage, i));
          slot.popSpring.value = 0.45;
          slot.popSpring.impulse(3.5);
        }
      }

      if (slot.cropAnchor.children.length > 0) {
        const springY = reducedMotion ? 1 : Math.max(0.5, slot.popSpring.step(dt));
        const invXZ = 1 / Math.sqrt(Math.max(0.5, springY));
        const readyBob =
          !reducedMotion && data.status === 'ready' ? Math.sin(nowSec * 3.5 + slot.phase) * 0.045 : 0;

        slot.cropAnchor.scale.set(invXZ, springY + readyBob, invXZ);

        const isSeedHollow = data.artStage === 'seeded';
        if (!reducedMotion && !isSeedHollow) {
          const wv = windWave(nowSec, slot.wx, slot.wz, windStrength);
          slot.cropAnchor.rotation.z = wv;
          slot.cropAnchor.rotation.x = wv * 0.55;
        } else {
          slot.cropAnchor.rotation.set(0, 0, 0);
        }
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

      slot.fertSparkles.forEach((sp, idx) => {
        sp.visible = Boolean(data.fertilizer && data.status === 'growing');
        if (sp.visible) {
          const ang = -nowSec * 2.0 + idx * Math.PI;
          sp.position.set(
            Math.cos(ang) * 0.35,
            0.35 + ((nowSec * 0.6 + idx * 0.5) % 0.48),
            Math.sin(ang) * 0.35
          );
        }
      });
    }
  }

  dispose() {
    for (const g of this.disposableGeos) g.dispose();
    for (const m of this.disposableMats) m.dispose();
  }
}
