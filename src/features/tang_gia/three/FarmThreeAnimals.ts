import * as THREE from 'three';
import type { AnimalTypeId } from '../farmTypes';
import type { MobileAnimal } from '../mobile/mobileTypes';
import { PEN_PADDOCK_WORLD } from './FarmThreeCoords';

type SpeciesVisualSpec = {
  bodyColor: number;
  wingColor: number;
  beakColor: number;
  accentColor: number;
  bodyScale: [number, number, number];
  neckHeight: number;
  legHeight: number;
  hasComb: boolean;
  hasFanTail: boolean;
  fanColor?: number;
};

const SPECIES_SPECS: Record<AnimalTypeId, SpeciesVisualSpec> = {
  chicken: {
    bodyColor: 0xf6ebd2,
    wingColor: 0xe3ce9e,
    beakColor: 0xf59e0b,
    accentColor: 0xdc2626,
    bodyScale: [1.0, 0.92, 1.22],
    neckHeight: 0.12,
    legHeight: 0.16,
    hasComb: true,
    hasFanTail: false,
  },
  duck: {
    bodyColor: 0xffffff,
    wingColor: 0xe5e7eb,
    beakColor: 0xf97316,
    accentColor: 0x16a34a,
    bodyScale: [0.95, 0.85, 1.32],
    neckHeight: 0.18,
    legHeight: 0.12,
    hasComb: false,
    hasFanTail: false,
  },
  quail: {
    bodyColor: 0x9c724c,
    wingColor: 0x734e2c,
    beakColor: 0x374151,
    accentColor: 0xd97706,
    bodyScale: [0.76, 0.72, 0.92],
    neckHeight: 0.08,
    legHeight: 0.11,
    hasComb: false,
    hasFanTail: false,
  },
  goose: {
    bodyColor: 0xfafaf9,
    wingColor: 0xe7e5e4,
    beakColor: 0xf97316,
    accentColor: 0xf59e0b,
    bodyScale: [1.05, 0.9, 1.4],
    neckHeight: 0.36,
    legHeight: 0.2,
    hasComb: false,
    hasFanTail: false,
  },
  muscovy_duck: {
    bodyColor: 0x26292e,
    wingColor: 0xf3f4f6,
    beakColor: 0xef4444,
    accentColor: 0xdc2626,
    bodyScale: [1.05, 0.88, 1.4],
    neckHeight: 0.18,
    legHeight: 0.14,
    hasComb: true,
    hasFanTail: false,
  },
  turkey: {
    bodyColor: 0x5c3a21,
    wingColor: 0x3b2413,
    beakColor: 0xf59e0b,
    accentColor: 0xef4444,
    bodyScale: [1.22, 1.1, 1.3],
    neckHeight: 0.24,
    legHeight: 0.22,
    hasComb: true,
    hasFanTail: true,
    fanColor: 0x78350f,
  },
  guinea_fowl: {
    bodyColor: 0x475569,
    wingColor: 0x94a3b8,
    beakColor: 0xf97316,
    accentColor: 0x38bdf8,
    bodyScale: [0.95, 0.92, 1.15],
    neckHeight: 0.18,
    legHeight: 0.17,
    hasComb: false,
    hasFanTail: false,
  },
  pheasant: {
    bodyColor: 0xb45309,
    wingColor: 0xd97706,
    beakColor: 0xfbbf24,
    accentColor: 0x059669,
    bodyScale: [0.92, 0.86, 1.28],
    neckHeight: 0.22,
    legHeight: 0.19,
    hasComb: true,
    hasFanTail: false,
  },
  peafowl: {
    bodyColor: 0x1d4ed8,
    wingColor: 0x0284c7,
    beakColor: 0xe5e7eb,
    accentColor: 0xfacc15,
    bodyScale: [1.0, 0.9, 1.32],
    neckHeight: 0.34,
    legHeight: 0.22,
    hasComb: false,
    hasFanTail: true,
    fanColor: 0x10b981,
  },
  ostrich: {
    bodyColor: 0x1f2937,
    wingColor: 0xf3f4f6,
    beakColor: 0xf59e0b,
    accentColor: 0xfda4af,
    bodyScale: [1.2, 1.15, 1.4],
    neckHeight: 0.62,
    legHeight: 0.45,
    hasComb: false,
    hasFanTail: false,
  },
};

type AnimalAgent = {
  id: string;
  species: AnimalTypeId;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  selectionRing: THREE.Mesh;
  eggBadge: THREE.Mesh;
  pos: THREE.Vector2;
  target: THREE.Vector2;
  yaw: number;
  speed: number;
  waitTimer: number;
  peckTimer: number;
  seed: number;
};

export class FarmThreeAnimals {
  readonly group = new THREE.Group();
  private readonly agents = new Map<string, AnimalAgent>();
  private readonly disposableGeos: THREE.BufferGeometry[] = [];
  private readonly disposableMats: THREE.Material[] = [];

  constructor() {}

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.disposableGeos.push(g);
    return g;
  }
  private trackMat<T extends THREE.Material>(m: T): T {
    this.disposableMats.push(m);
    return m;
  }

  private hashId(id: string): number {
    let h = 2166136261;
    for (let i = 0; i < id.length; i++) {
      h ^= id.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  private nextRand(agent: { seed: number }): number {
    agent.seed = (Math.imul(agent.seed, 1664525) + 1013904223) >>> 0;
    return agent.seed / 4294967296;
  }

  private isInsideObstacle(x: number, z: number): boolean {
    const b = PEN_PADDOCK_WORLD.barnBox;
    const t = PEN_PADDOCK_WORLD.troughBox;
    const inBarn = x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
    const inTrough = x >= t.minX && x <= t.maxX && z >= t.minZ && z <= t.maxZ;
    return inBarn || inTrough;
  }

  private pickValidWaypoint(agent: { seed: number }, hasFeed: boolean): THREE.Vector2 {
    // 25% chance when trough has feed to wander closer to the feed trough
    if (hasFeed && this.nextRand(agent) < 0.25) {
      const tx = PEN_PADDOCK_WORLD.troughBox.maxX + 0.45 + this.nextRand(agent) * 1.1;
      const tz = PEN_PADDOCK_WORLD.troughBox.minZ + this.nextRand(agent) * 1.9;
      if (!this.isInsideObstacle(tx, tz)) return new THREE.Vector2(tx, tz);
    }

    for (let tries = 0; tries < 12; tries++) {
      const x =
        PEN_PADDOCK_WORLD.minX +
        this.nextRand(agent) * (PEN_PADDOCK_WORLD.maxX - PEN_PADDOCK_WORLD.minX);
      const z =
        PEN_PADDOCK_WORLD.minZ +
        this.nextRand(agent) * (PEN_PADDOCK_WORLD.maxZ - PEN_PADDOCK_WORLD.minZ);
      if (!this.isInsideObstacle(x, z)) return new THREE.Vector2(x, z);
    }
    return new THREE.Vector2(
      (PEN_PADDOCK_WORLD.minX + PEN_PADDOCK_WORLD.maxX) * 0.45,
      PEN_PADDOCK_WORLD.maxZ - 1.5
    );
  }

  private buildAgent(animal: MobileAnimal): AnimalAgent {
    const spec = SPECIES_SPECS[animal.species] ?? SPECIES_SPECS.chicken;
    const seedObj = { seed: this.hashId(animal.id) || 1 };
    const startPos = this.pickValidWaypoint(seedObj, false);

    const root = new THREE.Group();
    root.position.set(startPos.x, 0, startPos.y);

    const bodyMat = this.trackMat(new THREE.MeshStandardMaterial({ color: spec.bodyColor, roughness: 0.72 }));
    const wingMat = this.trackMat(new THREE.MeshStandardMaterial({ color: spec.wingColor, roughness: 0.75 }));
    const beakMat = this.trackMat(new THREE.MeshStandardMaterial({ color: spec.beakColor, roughness: 0.55 }));
    const accMat = this.trackMat(new THREE.MeshStandardMaterial({ color: spec.accentColor, roughness: 0.6 }));
    const eyeMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 }));

    const legGeo = this.trackGeo(new THREE.CylinderGeometry(0.024, 0.02, spec.legHeight, 6));
    const leftLeg = new THREE.Mesh(legGeo, beakMat);
    leftLeg.position.set(-0.09, spec.legHeight * 0.5, 0);
    const rightLeg = new THREE.Mesh(legGeo, beakMat);
    rightLeg.position.set(0.09, spec.legHeight * 0.5, 0);
    root.add(leftLeg, rightLeg);

    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = spec.legHeight + 0.16 * spec.bodyScale[1];
    root.add(bodyGroup);

    const torso = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.22, 14, 12)), bodyMat);
    torso.scale.set(...spec.bodyScale);
    torso.castShadow = true;
    torso.receiveShadow = true;
    bodyGroup.add(torso);

    const wingGeo = this.trackGeo(new THREE.SphereGeometry(0.14, 10, 8));
    wingGeo.scale(0.38, 0.72, 1.15);
    const leftWing = new THREE.Mesh(wingGeo, wingMat);
    leftWing.position.set(-0.21 * spec.bodyScale[0], 0.02, -0.02);
    leftWing.castShadow = true;
    const rightWing = new THREE.Mesh(wingGeo, wingMat);
    rightWing.position.set(0.21 * spec.bodyScale[0], 0.02, -0.02);
    rightWing.castShadow = true;
    bodyGroup.add(leftWing, rightWing);

    // Tail or Peafowl/Turkey fan
    if (spec.hasFanTail) {
      const fanMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: spec.fanColor ?? spec.wingColor, roughness: 0.68, side: THREE.DoubleSide })
      );
      const fan = new THREE.Mesh(this.trackGeo(new THREE.CircleGeometry(0.32, 12, 0, Math.PI)), fanMat);
      fan.position.set(0, 0.18, -0.22 * spec.bodyScale[2]);
      fan.rotation.x = -0.25;
      fan.castShadow = true;
      bodyGroup.add(fan);
    } else {
      const tail = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.08, 0.22, 8)), wingMat);
      tail.position.set(0, 0.1, -0.23 * spec.bodyScale[2]);
      tail.rotation.x = -0.95;
      bodyGroup.add(tail);
    }

    // Neck & Head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.1 * spec.bodyScale[1], 0.18 * spec.bodyScale[2]);
    bodyGroup.add(headGroup);

    const neck = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.055, 0.075, spec.neckHeight + 0.06, 8)),
      bodyMat
    );
    neck.position.y = (spec.neckHeight + 0.04) * 0.5;
    headGroup.add(neck);

    const head = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.115, 12, 10)), bodyMat);
    head.position.set(0, spec.neckHeight + 0.08, 0.02);
    head.castShadow = true;
    headGroup.add(head);

    const beak = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.042, 0.11, 8)), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, spec.neckHeight + 0.06, 0.15);
    headGroup.add(beak);

    for (const ex of [-0.075, 0.075]) {
      const eye = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.02, 6, 6)), eyeMat);
      eye.position.set(ex, spec.neckHeight + 0.1, 0.09);
      headGroup.add(eye);
    }

    if (spec.hasComb) {
      const comb = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.035, 0.075, 0.11)), accMat);
      comb.position.set(0, spec.neckHeight + 0.19, 0.03);
      headGroup.add(comb);
    }

    const selectionRing = new THREE.Mesh(
      this.trackGeo(new THREE.RingGeometry(0.32, 0.4, 24)).rotateX(-Math.PI / 2),
      this.trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.92 }))
    );
    selectionRing.position.y = 0.06;
    selectionRing.visible = false;
    root.add(selectionRing);

    const eggBadge = new THREE.Mesh(
      this.trackGeo(new THREE.SphereGeometry(0.09, 10, 10)),
      this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          emissive: new THREE.Color(0xf59e0b),
          emissiveIntensity: 0.35,
          roughness: 0.35,
        })
      )
    );
    eggBadge.scale.set(1, 1.32, 1);
    eggBadge.position.set(0, spec.legHeight + 0.68, 0);
    eggBadge.visible = false;
    root.add(eggBadge);

    root.traverse((c) => {
      c.userData.hitTarget = { type: 'animal', id: animal.id };
    });

    this.group.add(root);

    const target = this.pickValidWaypoint(seedObj, false);
    return {
      id: animal.id,
      species: animal.species,
      root,
      bodyGroup,
      headGroup,
      leftWing,
      rightWing,
      leftLeg,
      rightLeg,
      selectionRing,
      eggBadge,
      pos: startPos,
      target,
      yaw: seedObj.seed % 6,
      speed: 0.55 + this.nextRand(seedObj) * 0.35,
      waitTimer: 0.8 + this.nextRand(seedObj) * 2.5,
      peckTimer: 0,
      seed: seedObj.seed,
    };
  }

  update(
    animals: readonly MobileAnimal[],
    selectedAnimalId: string | null,
    feedPercent: number,
    isNight: boolean,
    dt: number,
    nowSec: number,
    reducedMotion: boolean
  ) {
    const activeIds = new Set(animals.map((a) => a.id));
    for (const [id, agent] of this.agents) {
      if (!activeIds.has(id)) {
        this.group.remove(agent.root);
        this.agents.delete(id);
      }
    }

    const list: AnimalAgent[] = [];
    for (const animal of animals) {
      let agent = this.agents.get(animal.id);
      if (!agent || agent.species !== animal.species) {
        if (agent) this.group.remove(agent.root);
        agent = this.buildAgent(animal);
        this.agents.set(animal.id, agent);
      }
      list.push(agent);
    }

    const hasFeed = feedPercent > 5;

    for (let i = 0; i < animals.length; i++) {
      const animal = animals[i];
      const agent = list[i];

      agent.selectionRing.visible = selectedAnimalId === animal.id;
      agent.eggBadge.visible = !animal.dead && animal.storedEggs > 0;
      if (agent.eggBadge.visible && !reducedMotion) {
        agent.eggBadge.position.y = 0.88 + Math.sin(nowSec * 4.2 + i) * 0.08;
      }

      agent.root.scale.setScalar(Math.max(0.65, Math.min(1.45, animal.scale)));

      if (animal.dead) {
        agent.bodyGroup.rotation.z = Math.PI * 0.45;
        agent.bodyGroup.position.y = 0.14;
        continue;
      }
      agent.bodyGroup.rotation.z = 0;

      if (reducedMotion || isNight) {
        // Resting peacefully at night
        agent.bodyGroup.position.y = isNight ? 0.18 : 0.32;
        agent.headGroup.rotation.x = isNight ? 0.28 : 0;
        agent.leftLeg.rotation.x = 0;
        agent.rightLeg.rotation.x = 0;
        continue;
      }

      if (agent.waitTimer > 0) {
        agent.waitTimer -= dt;
        // Natural ground pecking / glancing while idle
        agent.peckTimer += dt;
        const peckWave = Math.sin(agent.peckTimer * 7.5);
        agent.headGroup.rotation.x = peckWave > 0.35 ? 0.55 : 0;
        agent.headGroup.rotation.y = Math.sin(agent.peckTimer * 1.4) * 0.25;
        agent.leftLeg.rotation.x = 0;
        agent.rightLeg.rotation.x = 0;
        agent.bodyGroup.rotation.z = 0;
        if (agent.waitTimer <= 0) {
          agent.target = this.pickValidWaypoint(agent, hasFeed);
        }
        continue;
      }

      // Compute steering vector + gentle separation from neighbor animals
      const toTarget = new THREE.Vector2().subVectors(agent.target, agent.pos);
      const dist = toTarget.length();
      if (dist < 0.24) {
        agent.waitTimer = 1.4 + this.nextRand(agent) * 3.2;
        agent.peckTimer = 0;
        continue;
      }

      const dir = toTarget.divideScalar(dist);
      for (let j = 0; j < list.length; j++) {
        if (i === j) continue;
        const other = list[j];
        const dx = agent.pos.x - other.pos.x;
        const dz = agent.pos.y - other.pos.y;
        const sepDist = Math.hypot(dx, dz);
        if (sepDist > 0.001 && sepDist < 0.72) {
          const push = (0.72 - sepDist) * 1.3;
          dir.x += (dx / sepDist) * push;
          dir.y += (dz / sepDist) * push;
        }
      }
      if (dir.lengthSq() > 0.0001) dir.normalize();

      const moveSpeed = (animal.weak ? 0.48 : 1.0) * agent.speed;
      const nextX = THREE.MathUtils.clamp(
        agent.pos.x + dir.x * moveSpeed * dt,
        PEN_PADDOCK_WORLD.minX,
        PEN_PADDOCK_WORLD.maxX
      );
      const nextZ = THREE.MathUtils.clamp(
        agent.pos.y + dir.y * moveSpeed * dt,
        PEN_PADDOCK_WORLD.minZ,
        PEN_PADDOCK_WORLD.maxZ
      );

      if (!this.isInsideObstacle(nextX, nextZ)) {
        agent.pos.set(nextX, nextZ);
      } else {
        agent.target = this.pickValidWaypoint(agent, hasFeed);
      }

      const desiredYaw = Math.atan2(dir.x, dir.y);
      let diff = desiredYaw - agent.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      agent.yaw += diff * Math.min(1, dt * 8);

      agent.root.position.set(agent.pos.x, 0, agent.pos.y);
      agent.root.rotation.y = agent.yaw;

      // Waddle & leg stride animation
      const stride = nowSec * 10 * moveSpeed + i * 1.4;
      agent.leftLeg.rotation.x = Math.sin(stride) * 0.45;
      agent.rightLeg.rotation.x = -Math.sin(stride) * 0.45;
      agent.bodyGroup.rotation.z = Math.sin(stride) * 0.07;
      agent.headGroup.rotation.x = Math.sin(stride * 2) * 0.08;
      agent.headGroup.rotation.y = 0;
    }
  }

  dispose() {
    for (const g of this.disposableGeos) g.dispose();
    for (const m of this.disposableMats) m.dispose();
  }
}
