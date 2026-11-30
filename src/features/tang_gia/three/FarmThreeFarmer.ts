import * as THREE from 'three';
import type { FarmTask, FarmWorkerState } from '../farmWorkerTypes';
import { getFarmerIdlePose, workerPositionAt } from '../farmWorldLayout';
import { gridPointToWorld } from './FarmThreeCoords';

const TASK_LABELS: Record<FarmTask, string> = {
  water: 'Đang tưới',
  harvest: 'Thu hoạch',
  fertilize: 'Bón phân',
  pest: 'Diệt sâu',
  plant: 'Gieo hạt',
  sell_eggs: 'Bán trứng',
  feed: 'Cho ăn',
  clean_dead: 'Dọn chuồng',
  replace_animals: 'Thả nuôi',
  restock: 'Mua vật tư',
};

type ClipParticle = {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
};

export class FarmThreeFarmer {
  readonly group = new THREE.Group();
  readonly worldPos = new THREE.Vector3();
  currentLabel = '';

  private readonly hipGroup = new THREE.Group();
  private readonly torso = new THREE.Group();
  private readonly headGroup = new THREE.Group();
  private readonly leftArm = new THREE.Group();
  private readonly rightArm = new THREE.Group();
  private readonly leftLeg = new THREE.Group();
  private readonly rightLeg = new THREE.Group();

  // Held chore/task props
  private readonly toolSickle: THREE.Group;
  private readonly toolCan: THREE.Group;
  private readonly toolFan: THREE.Group;
  private readonly lanternGroup: THREE.Group;
  private readonly lanternLight: THREE.PointLight;

  private readonly particles: ClipParticle[] = [];
  private particleCooldown = 0;

  private yaw = 0;
  private readonly disposableGeos: THREE.BufferGeometry[] = [];
  private readonly disposableMats: THREE.Material[] = [];

  constructor() {
    const skinMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf4c59e, roughness: 0.65 }));
    const tunicMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x4b7038, roughness: 0.8 }));
    const pantsMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x2c3b2c, roughness: 0.86 }));
    const hatMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xdfbd73, roughness: 0.82 }));
    const hatBandMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 }));
    const steelMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.35, metalness: 0.6 }));
    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.85 }));

    this.group.add(this.hipGroup);

    // Legs
    const legGeo = this.trackGeo(new THREE.CapsuleGeometry(0.065, 0.28, 4, 8));
    const lLegMesh = new THREE.Mesh(legGeo, pantsMat);
    lLegMesh.position.y = -0.18;
    lLegMesh.castShadow = true;
    this.leftLeg.position.set(-0.09, 0.42, 0);
    this.leftLeg.add(lLegMesh);

    const rLegMesh = new THREE.Mesh(legGeo, pantsMat);
    rLegMesh.position.y = -0.18;
    rLegMesh.castShadow = true;
    this.rightLeg.position.set(0.09, 0.42, 0);
    this.rightLeg.add(rLegMesh);
    this.hipGroup.add(this.leftLeg, this.rightLeg);

    // Torso & Head
    this.torso.position.set(0, 0.42, 0);
    const chest = new THREE.Mesh(this.trackGeo(new THREE.CapsuleGeometry(0.14, 0.28, 6, 10)), tunicMat);
    chest.position.y = 0.2;
    chest.castShadow = true;
    this.torso.add(chest);
    this.hipGroup.add(this.torso);

    this.headGroup.position.set(0, 0.44, 0);
    const head = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.13, 12, 10)), skinMat);
    head.position.y = 0.1;
    head.castShadow = true;
    const hat = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.32, 0.17, 16)), hatMat);
    hat.position.y = 0.23;
    hat.castShadow = true;
    const band = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.15, 0.16, 0.035, 14)), hatBandMat);
    band.position.y = 0.17;
    this.headGroup.add(head, hat, band);
    this.torso.add(this.headGroup);

    // Arms
    const armGeo = this.trackGeo(new THREE.CapsuleGeometry(0.048, 0.24, 4, 8));
    const lArmMesh = new THREE.Mesh(armGeo, tunicMat);
    lArmMesh.position.y = -0.14;
    lArmMesh.castShadow = true;
    this.leftArm.position.set(-0.2, 0.34, 0);
    this.leftArm.add(lArmMesh);

    const rArmMesh = new THREE.Mesh(armGeo, tunicMat);
    rArmMesh.position.y = -0.14;
    rArmMesh.castShadow = true;
    this.rightArm.position.set(0.2, 0.34, 0);
    this.rightArm.add(rArmMesh);
    this.torso.add(this.leftArm, this.rightArm);

    // Hand Tools on Right Arm
    this.toolSickle = new THREE.Group();
    this.toolSickle.position.set(0, -0.28, 0.08);
    const handle = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.02, 0.022, 0.24, 6)), woodMat);
    handle.rotation.x = Math.PI / 2;
    const blade = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.12, 0.018, 6, 10, Math.PI * 0.85)), steelMat);
    blade.position.set(0.06, 0, 0.14);
    blade.rotation.x = Math.PI / 2;
    this.toolSickle.add(handle, blade);
    this.rightArm.add(this.toolSickle);

    this.toolCan = new THREE.Group();
    this.toolCan.position.set(0, -0.28, 0.1);
    const canBody = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.09, 0.1, 0.2, 10)),
      this.trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 }))
    );
    const spout = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.018, 0.03, 0.18, 6)), steelMat);
    spout.position.set(0, 0.05, 0.13);
    spout.rotation.x = 0.85;
    this.toolCan.add(canBody, spout);
    this.rightArm.add(this.toolCan);

    this.toolFan = new THREE.Group();
    this.toolFan.position.set(0, -0.26, 0.1);
    const fanBlade = new THREE.Mesh(this.trackGeo(new THREE.CircleGeometry(0.13, 10)), hatMat);
    fanBlade.rotation.y = Math.PI / 2;
    this.toolFan.add(fanBlade);
    this.rightArm.add(this.toolFan);

    // Night Lantern on Left Arm
    this.lanternGroup = new THREE.Group();
    this.lanternGroup.position.set(0, -0.32, 0.08);
    const bulb = new THREE.Mesh(
      this.trackGeo(new THREE.SphereGeometry(0.065, 8, 8)),
      this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: new THREE.Color(0xfbbf24),
          emissiveIntensity: 1.8,
        })
      )
    );
    this.lanternLight = new THREE.PointLight(0xffb84d, 2.2, 5.8, 1.8);
    this.lanternGroup.add(bulb, this.lanternLight);
    this.leftArm.add(this.lanternGroup);

    this.group.traverse((c) => {
      c.userData.hitTarget = { type: 'worker' };
    });
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.disposableGeos.push(g);
    return g;
  }
  private trackMat<T extends THREE.Material>(m: T): T {
    this.disposableMats.push(m);
    return m;
  }

  private spawnChoreParticle(colorHex: number, origin: THREE.Vector3) {
    const geo = this.trackGeo(new THREE.DodecahedronGeometry(0.045, 0));
    const mat = this.trackMat(new THREE.MeshBasicMaterial({ color: colorHex }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(origin);
    this.group.parent?.add(mesh);
    const ang = Math.random() * Math.PI * 2;
    this.particles.push({
      mesh,
      vel: new THREE.Vector3(Math.cos(ang) * 0.9, 1.2 + Math.random() * 0.8, Math.sin(ang) * 0.9),
      life: 0,
      maxLife: 0.65,
    });
  }

  update(
    worker: FarmWorkerState | undefined,
    isNight: boolean,
    dt: number,
    nowMs: number,
    reducedMotion: boolean
  ) {
    // Update chore particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.mesh.parent?.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 4.8 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.scale.setScalar(Math.max(0.01, 1 - p.life / p.maxLife));
    }

    if (!worker || worker.status !== 'employed') {
      this.group.visible = false;
      this.currentLabel = '';
      return;
    }

    this.group.visible = true;
    this.lanternGroup.visible = isNight;
    this.lanternLight.intensity = isNight ? 2.1 : 0;

    const nowSec = nowMs * 0.001;
    this.toolSickle.visible = false;
    this.toolCan.visible = false;
    this.toolFan.visible = false;

    this.hipGroup.position.set(0, 0, 0);
    this.torso.rotation.set(0, 0, 0);
    this.leftLeg.rotation.set(0, 0, 0);
    this.rightLeg.rotation.set(0, 0, 0);
    this.leftArm.rotation.set(0, 0, 0);
    this.rightArm.rotation.set(0, 0, 0);
    this.headGroup.rotation.set(0, 0, 0);

    if (worker.action) {
      const posGrid = workerPositionAt(worker, nowMs);
      const wp = gridPointToWorld(posGrid);
      const dx = wp.x - this.group.position.x;
      const dz = wp.z - this.group.position.z;
      const walking = Math.hypot(dx, dz) > 0.01 || nowMs < worker.action.arrivedAt;

      if (Math.hypot(dx, dz) > 0.002) {
        this.yaw = Math.atan2(dx, dz);
      }
      this.group.position.set(wp.x, 0, wp.z);
      this.group.rotation.y = this.yaw;
      this.currentLabel = TASK_LABELS[worker.action.task] ?? 'Đang làm việc';

      if (worker.action.task === 'water') this.toolCan.visible = true;
      else if (worker.action.task === 'harvest') this.toolSickle.visible = true;

      if (!reducedMotion && walking) {
        const s = nowSec * 9.5;
        this.leftLeg.rotation.x = Math.sin(s) * 0.55;
        this.rightLeg.rotation.x = -Math.sin(s) * 0.55;
        this.leftArm.rotation.x = -Math.sin(s) * 0.45;
        this.rightArm.rotation.x = Math.sin(s) * 0.45;
      } else if (!reducedMotion) {
        this.torso.rotation.x = 0.22;
        this.rightArm.rotation.x = -0.75 + Math.sin(nowSec * 6) * 0.35;
      }
    } else {
      const idle = getFarmerIdlePose(worker, nowMs);
      const wp = gridPointToWorld(idle.position);
      const look = gridPointToWorld(idle.facing);
      this.group.position.set(wp.x, 0, wp.z);
      this.currentLabel = idle.walking ? `Đi ${idle.label.toLowerCase()}` : idle.label;

      const targetYaw = Math.atan2(look.x - wp.x, look.z - wp.z);
      this.yaw += (targetYaw - this.yaw) * Math.min(1, dt * 8);
      this.group.rotation.y = this.yaw;

      if (idle.walking && !reducedMotion) {
        const s = nowSec * 8;
        this.leftLeg.rotation.x = Math.sin(s) * 0.5;
        this.rightLeg.rotation.x = -Math.sin(s) * 0.5;
        this.leftArm.rotation.x = -Math.sin(s) * 0.4;
        this.rightArm.rotation.x = Math.sin(s) * 0.4;
      } else {
        this.particleCooldown -= dt;
        switch (idle.kind) {
          case 'cut_grass':
            this.toolSickle.visible = true;
            this.torso.rotation.x = 0.32;
            this.rightArm.rotation.x = -0.85;
            this.rightArm.rotation.y = Math.sin(nowSec * 5.2) * 0.65;
            this.leftArm.rotation.x = -0.35;
            if (!reducedMotion && this.particleCooldown <= 0) {
              this.particleCooldown = 0.45;
              this.spawnChoreParticle(0x65a30d, new THREE.Vector3(wp.x, 0.25, wp.z));
            }
            break;

          case 'prune_tree':
            this.toolSickle.visible = true;
            this.headGroup.rotation.x = -0.25;
            this.rightArm.rotation.x = -1.65 + Math.sin(nowSec * 5.8) * 0.28;
            this.leftArm.rotation.x = -0.9;
            if (!reducedMotion && this.particleCooldown <= 0) {
              this.particleCooldown = 0.6;
              this.spawnChoreParticle(0x4ade80, new THREE.Vector3(wp.x, 1.35, wp.z));
            }
            break;

          case 'rest_breeze':
            // Sit comfortably on wooden bench at Rest Pavilion gently fanning
            this.toolFan.visible = true;
            this.hipGroup.position.y = -0.18;
            this.leftLeg.rotation.x = -Math.PI * 0.42;
            this.rightLeg.rotation.x = -Math.PI * 0.42;
            this.torso.rotation.x = -0.08;
            this.rightArm.rotation.x = -0.85;
            this.rightArm.rotation.z = -0.25 + Math.sin(nowSec * 4.5) * 0.28;
            this.headGroup.rotation.y = Math.sin(nowSec * 0.9) * 0.2;
            break;

          case 'tend_flowers':
            this.hipGroup.position.y = -0.14;
            this.leftLeg.rotation.x = -0.5;
            this.rightLeg.rotation.x = -0.2;
            this.torso.rotation.x = 0.38;
            this.rightArm.rotation.x = -0.95 + Math.sin(nowSec * 3.8) * 0.22;
            this.leftArm.rotation.x = -0.85;
            break;

          case 'check_well':
            this.torso.rotation.x = 0.12;
            this.rightArm.rotation.x = -0.9 + Math.sin(nowSec * 3.2) * 0.25;
            this.leftArm.rotation.x = -0.6;
            break;
        }
      }
    }

    this.worldPos.set(this.group.position.x, 1.48, this.group.position.z);
  }

  dispose() {
    for (const g of this.disposableGeos) g.dispose();
    for (const m of this.disposableMats) m.dispose();
  }
}
