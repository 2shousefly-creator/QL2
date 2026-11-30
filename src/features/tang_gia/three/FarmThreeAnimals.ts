import * as THREE from 'three';
import type { AnimalTypeId } from '../farmTypes';
import type { MobileAnimal } from '../mobile/mobileTypes';
import { PEN_PADDOCK_WORLD } from './FarmThreeCoords';
import { lerpAngle, SpringScalar } from './FarmThreeMotionKit';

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

type AnimalBehaviorState = 'walk' | 'idle_look' | 'peck' | 'eat_trough' | 'wing_flap';

type AnimalAgent = {
  id: string;
  species: AnimalTypeId;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  tailGroup: THREE.Object3D;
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
  state: AnimalBehaviorState;
  stateTimer: number;
  hopSpring: SpringScalar;
  flapTimer: number;
  seed: number;
};

export class FarmThreeAnimals {
  readonly group = new THREE.Group();
  private readonly agents = new Map<string, AnimalAgent>();
  private readonly disposableGeos: THREE.BufferGeometry[] = [];
  private readonly disposableMats: THREE.Material[] = [];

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

  private isNearTrough(x: number, z: number): boolean {
    const t = PEN_PADDOCK_WORLD.troughBox;
    return x >= t.minX - 0.5 && x <= t.maxX + 1.35 && z >= t.minZ - 0.4 && z <= t.maxZ + 0.4;
  }

  private pickValidWaypoint(agent: { seed: number }, hasFeed: boolean): THREE.Vector2 {
    if (hasFeed && this.nextRand(agent) < 0.28) {
      const tx = PEN_PADDOCK_WORLD.troughBox.maxX + 0.42 + this.nextRand(agent) * 0.9;
      const tz = PEN_PADDOCK_WORLD.troughBox.minZ + this.nextRand(agent) * 1.75;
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

  triggerTapJoy(animalId: string) {
    const agent = this.agents.get(animalId);
    if (agent) {
      agent.hopSpring.impulse(4.8);
      agent.flapTimer = 0.75;
    }
  }

  private buildAgent(animal: MobileAnimal): AnimalAgent {
    const spec = SPECIES_SPECS[animal.species] ?? SPECIES_SPECS.chicken;
    const seedObj = { seed: this.hashId(animal.id) || 1 };
    const startPos = this.pickValidWaypoint(seedObj, false);

    const root = new THREE.Group();
    root.position.set(startPos.x, 0, startPos.y);

    const bodyMat = this.trackMat(new THREE.MeshStandardMaterial({ color: spec.bodyColor, roughness: 0.7 }));
    const wingMat = this.trackMat(new THREE.MeshStandardMaterial({ color: spec.wingColor, roughness: 0.72 }));
    const beakMat = this.trackMat(new THREE.MeshStandardMaterial({ color: spec.beakColor, roughness: 0.5 }));
    const accMat = this.trackMat(new THREE.MeshStandardMaterial({ color: spec.accentColor, roughness: 0.55 }));
    const whiteMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));
    const pupilMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 }));

    const legGeo = this.trackGeo(new THREE.CylinderGeometry(0.025, 0.02, spec.legHeight, 6));
    const footGeo = this.trackGeo(new THREE.BoxGeometry(0.06, 0.02, 0.09));
    const leftLeg = new THREE.Mesh(legGeo, beakMat);
    leftLeg.position.set(-0.09, spec.legHeight * 0.5, 0);
    const lFoot = new THREE.Mesh(footGeo, beakMat);
    lFoot.position.set(0, -spec.legHeight * 0.45, 0.025);
    leftLeg.add(lFoot);

    const rightLeg = new THREE.Mesh(legGeo, beakMat);
    rightLeg.position.set(0.09, spec.legHeight * 0.5, 0);
    const rFoot = new THREE.Mesh(footGeo, beakMat);
    rFoot.position.set(0, -spec.legHeight * 0.45, 0.025);
    rightLeg.add(rFoot);
    root.add(leftLeg, rightLeg);

    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = spec.legHeight + 0.16 * spec.bodyScale[1];
    root.add(bodyGroup);

    const torso = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.22, 16, 12)), bodyMat);
    torso.scale.set(...spec.bodyScale);
    torso.castShadow = true;
    torso.receiveShadow = true;
    bodyGroup.add(torso);

    const wingGeo = this.trackGeo(new THREE.SphereGeometry(0.145, 10, 8));
    wingGeo.scale(0.38, 0.72, 1.18);
    const leftWing = new THREE.Mesh(wingGeo, wingMat);
    leftWing.position.set(-0.21 * spec.bodyScale[0], 0.02, -0.02);
    leftWing.castShadow = true;
    const rightWing = new THREE.Mesh(wingGeo, wingMat);
    rightWing.position.set(0.21 * spec.bodyScale[0], 0.02, -0.02);
    rightWing.castShadow = true;
    bodyGroup.add(leftWing, rightWing);

    // Expressive tail or Peafowl/Turkey fan
    let tailGroup: THREE.Object3D;
    if (spec.hasFanTail) {
      const fanG = new THREE.Group();
      const fanMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: spec.fanColor ?? spec.wingColor,
          roughness: 0.65,
          side: THREE.DoubleSide,
        })
      );
      const fan = new THREE.Mesh(this.trackGeo(new THREE.CircleGeometry(0.34, 14, 0, Math.PI)), fanMat);
      fan.rotation.x = -0.25;
      fan.castShadow = true;
      fanG.add(fan);
      if (animal.species === 'peafowl') {
        for (let t = 0; t < 5; t++) {
          const ang = 0.35 + (t / 4) * (Math.PI - 0.7);
          const spot = new THREE.Mesh(this.trackGeo(new THREE.CircleGeometry(0.036, 8)), accMat);
          spot.position.set(Math.cos(ang) * 0.25, Math.sin(ang) * 0.25, 0.02);
          fanG.add(spot);
        }
      }
      fanG.position.set(0, 0.18, -0.22 * spec.bodyScale[2]);
      bodyGroup.add(fanG);
      tailGroup = fanG;
    } else {
      const tail = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.085, 0.24, 8)), wingMat);
      tail.position.set(0, 0.1, -0.23 * spec.bodyScale[2]);
      tail.rotation.x = -0.95;
      bodyGroup.add(tail);
      tailGroup = tail;
    }

    // Neck & Expressive Head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.1 * spec.bodyScale[1], 0.18 * spec.bodyScale[2]);
    bodyGroup.add(headGroup);

    const neck = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.055, 0.075, spec.neckHeight + 0.06, 8)),
      bodyMat
    );
    neck.position.y = (spec.neckHeight + 0.04) * 0.5;
    headGroup.add(neck);

    const head = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.118, 12, 10)), bodyMat);
    head.position.set(0, spec.neckHeight + 0.08, 0.02);
    head.castShadow = true;
    headGroup.add(head);

    const beak = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.044, 0.115, 8)), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, spec.neckHeight + 0.06, 0.155);
    headGroup.add(beak);

    // Expressive eyes (white sclera + pupil)
    for (const ex of [-0.074, 0.074]) {
      const sclera = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.025, 6, 6)), whiteMat);
      sclera.position.set(ex, spec.neckHeight + 0.1, 0.086);
      const pupil = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.015, 6, 6)), pupilMat);
      pupil.position.set(ex * 1.06, spec.neckHeight + 0.1, 0.105);
      headGroup.add(sclera, pupil);
    }

    if (spec.hasComb) {
      const comb = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.036, 0.08, 0.12)), accMat);
      comb.position.set(0, spec.neckHeight + 0.195, 0.03);
      const wattle = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.032, 6, 6)), accMat);
      wattle.position.set(0, spec.neckHeight + 0.01, 0.11);
      headGroup.add(comb, wattle);
    }

    const selectionRing = new THREE.Mesh(
      this.trackGeo(new THREE.RingGeometry(0.32, 0.41, 28)).rotateX(-Math.PI / 2),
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
          emissiveIntensity: 0.4,
          roughness: 0.35,
        })
      )
    );
    eggBadge.scale.set(1, 1.32, 1);
    eggBadge.position.set(0, spec.legHeight + 0.7, 0);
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
      tailGroup,
      leftWing,
      rightWing,
      leftLeg,
      rightLeg,
      selectionRing,
      eggBadge,
      pos: startPos,
      target,
      yaw: seedObj.seed % 6,
      speed: 0.58 + this.nextRand(seedObj) * 0.34,
      state: 'walk',
      stateTimer: 1.5 + this.nextRand(seedObj) * 2.5,
      hopSpring: new SpringScalar(0, 220, 14),
      flapTimer: 0,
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
      const spec = SPECIES_SPECS[animal.species] ?? SPECIES_SPECS.chicken;
      const baseBodyY = spec.legHeight + 0.16 * spec.bodyScale[1];

      agent.selectionRing.visible = selectedAnimalId === animal.id;
      agent.eggBadge.visible = !animal.dead && animal.storedEggs > 0;
      if (agent.eggBadge.visible && !reducedMotion) {
        agent.eggBadge.position.y = 0.9 + Math.sin(nowSec * 4.2 + i) * 0.08;
      }

      agent.root.scale.setScalar(Math.max(0.65, Math.min(1.45, animal.scale)));

      if (animal.dead) {
        agent.bodyGroup.rotation.z = Math.PI * 0.45;
        agent.bodyGroup.position.y = 0.14;
        continue;
      }
      agent.bodyGroup.rotation.z = 0;

      // Tap joy hop spring & wing flutter
      const hopY = reducedMotion ? 0 : Math.max(0, agent.hopSpring.step(dt) * 0.16);
      if (agent.flapTimer > 0) {
        agent.flapTimer = Math.max(0, agent.flapTimer - dt);
        const flap = Math.sin(nowSec * 28) * 0.85;
        agent.leftWing.rotation.z = -0.35 + flap;
        agent.rightWing.rotation.z = 0.35 - flap;
      } else {
        agent.leftWing.rotation.z *= Math.max(0, 1 - dt * 10);
        agent.rightWing.rotation.z *= Math.max(0, 1 - dt * 10);
      }

      if (reducedMotion || isNight) {
        // Peaceful sleeping / calm breathing at night
        const breath = isNight && !reducedMotion ? 1 + Math.sin(nowSec * 1.8 + i) * 0.035 : 1;
        agent.bodyGroup.position.y = (isNight ? 0.17 : baseBodyY) + hopY;
        agent.bodyGroup.scale.set(breath, 2 - breath, breath);
        agent.headGroup.rotation.x = isNight ? 0.32 : 0;
        agent.leftLeg.rotation.x = 0;
        agent.rightLeg.rotation.x = 0;
        continue;
      }
      agent.bodyGroup.scale.set(1, 1, 1);

      agent.stateTimer -= dt;

      if (agent.state === 'walk') {
        const toTarget = new THREE.Vector2().subVectors(agent.target, agent.pos);
        const dist = toTarget.length();
        if (dist < 0.24 || agent.stateTimer <= 0) {
          const nearTrough = hasFeed && this.isNearTrough(agent.pos.x, agent.pos.y);
          const roll = this.nextRand(agent);
          agent.state = nearTrough && roll < 0.65
            ? 'eat_trough'
            : roll < 0.5
              ? 'peck'
              : roll < 0.82
                ? 'idle_look'
                : 'wing_flap';
          agent.stateTimer = agent.state === 'wing_flap' ? 1.1 : 1.8 + this.nextRand(agent) * 2.4;
          if (agent.state === 'wing_flap') agent.flapTimer = 1.0;
          continue;
        }

        const dir = toTarget.divideScalar(dist);
        for (let j = 0; j < list.length; j++) {
          if (i === j) continue;
          const other = list[j];
          const dx = agent.pos.x - other.pos.x;
          const dz = agent.pos.y - other.pos.y;
          const sepDist = Math.hypot(dx, dz);
          if (sepDist > 0.001 && sepDist < 0.74) {
            const push = (0.74 - sepDist) * 1.35;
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
        agent.yaw = lerpAngle(agent.yaw, desiredYaw, dt * 8.5);
        agent.root.position.set(agent.pos.x, 0, agent.pos.y);
        agent.root.rotation.y = agent.yaw;

        const stride = nowSec * 10.5 * moveSpeed + i * 1.4;
        agent.leftLeg.rotation.x = Math.sin(stride) * 0.48;
        agent.rightLeg.rotation.x = -Math.sin(stride) * 0.48;
        agent.bodyGroup.position.y = baseBodyY + Math.abs(Math.sin(stride)) * 0.028 + hopY;
        agent.bodyGroup.rotation.z = Math.sin(stride) * 0.075;
        agent.headGroup.rotation.x = Math.sin(stride * 2) * 0.09;
        agent.headGroup.rotation.y = 0;
        agent.tailGroup.rotation.z = Math.cos(stride) * 0.08;
      } else {
        agent.root.position.set(agent.pos.x, 0, agent.pos.y);
        agent.leftLeg.rotation.x *= Math.max(0, 1 - dt * 10);
        agent.rightLeg.rotation.x *= Math.max(0, 1 - dt * 10);
        agent.bodyGroup.position.y = baseBodyY + hopY;

        if (agent.state === 'eat_trough') {
          const troughX = (PEN_PADDOCK_WORLD.troughBox.minX + PEN_PADDOCK_WORLD.troughBox.maxX) * 0.5;
          const troughZ = (PEN_PADDOCK_WORLD.troughBox.minZ + PEN_PADDOCK_WORLD.troughBox.maxZ) * 0.5;
          agent.yaw = lerpAngle(agent.yaw, Math.atan2(troughX - agent.pos.x, troughZ - agent.pos.y), dt * 6);
          agent.root.rotation.y = agent.yaw;
          const dip = Math.max(0, Math.sin(nowSec * 9.0 + i));
          agent.headGroup.rotation.x = dip * 0.65;
          agent.bodyGroup.rotation.x = dip * 0.16;
        } else if (agent.state === 'peck') {
          const peck = Math.sin(nowSec * 10.0 + i) > 0.35 ? 0.62 : 0;
          agent.headGroup.rotation.x = peck;
          agent.bodyGroup.rotation.x = peck * 0.12;
        } else {
          // idle_look or wing_flap
          agent.bodyGroup.rotation.x *= Math.max(0, 1 - dt * 8);
          agent.headGroup.rotation.x = 0;
          agent.headGroup.rotation.y = Math.sin(nowSec * 2.2 + i) * 0.35;
        }

        if (agent.stateTimer <= 0) {
          agent.bodyGroup.rotation.x = 0;
          agent.state = 'walk';
          agent.target = this.pickValidWaypoint(agent, hasFeed);
          agent.stateTimer = 4 + this.nextRand(agent) * 4;
        }
      }
    }
  }

  dispose() {
    for (const g of this.disposableGeos) g.dispose();
    for (const m of this.disposableMats) m.dispose();
  }
}
