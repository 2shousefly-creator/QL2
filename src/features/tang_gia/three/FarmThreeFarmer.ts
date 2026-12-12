import * as THREE from 'three';
import type { FarmTask, FarmWorkerState } from '../farmWorkerTypes';
import { getFarmerIdlePose, workerPositionAt } from '../farmWorldLayout';
import { gridPointToWorld } from './FarmThreeCoords';
import { lerpAngle } from './FarmThreeMotionKit';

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

  private readonly toolSickle: THREE.Group;
  private readonly toolCan: THREE.Group;
  private readonly toolFan: THREE.Group;
  private readonly lanternGroup: THREE.Group;
  private readonly lanternLight: THREE.PointLight;

  private readonly particles: ClipParticle[] = [];
  private particleCooldown = 0;

  private readonly visualPos = new THREE.Vector2();
  private posInitialized = false;
  private yaw = 0;
  private readonly disposableGeos: THREE.BufferGeometry[] = [];
  private readonly disposableMats: THREE.Material[] = [];

  constructor() {
    const skinMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf4c59e, roughness: 0.62 }));
    const cheekMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.6 }));
    const eyeMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 }));
    const tunicMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x4b7038, roughness: 0.78 }));
    const scarfMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72 }));
    const beltMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 }));
    const pantsMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x2c3b2c, roughness: 0.86 }));
    const hatMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xdfbd73, roughness: 0.82 }));
    const hatBandMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 }));
    const steelMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.35, metalness: 0.6 }));
    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.85 }));

    this.group.add(this.hipGroup);

    const legGeo = this.trackGeo(new THREE.CapsuleGeometry(0.068, 0.28, 4, 8));
    const bootGeo = this.trackGeo(new THREE.BoxGeometry(0.12, 0.08, 0.18));
    const lLegMesh = new THREE.Mesh(legGeo, pantsMat);
    lLegMesh.position.y = -0.18;
    lLegMesh.castShadow = true;
    const lBoot = new THREE.Mesh(bootGeo, beltMat);
    lBoot.position.set(0, -0.34, 0.03);
    this.leftLeg.position.set(-0.09, 0.42, 0);
    this.leftLeg.add(lLegMesh, lBoot);

    const rLegMesh = new THREE.Mesh(legGeo, pantsMat);
    rLegMesh.position.y = -0.18;
    rLegMesh.castShadow = true;
    const rBoot = new THREE.Mesh(bootGeo, beltMat);
    rBoot.position.set(0, -0.34, 0.03);
    this.rightLeg.position.set(0.09, 0.42, 0);
    this.rightLeg.add(rLegMesh, rBoot);
    this.hipGroup.add(this.leftLeg, this.rightLeg);

    this.torso.position.set(0, 0.42, 0);
    const chest = new THREE.Mesh(this.trackGeo(new THREE.CapsuleGeometry(0.145, 0.28, 6, 10)), tunicMat);
    chest.position.y = 0.2;
    chest.castShadow = true;
    const belt = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 12)), beltMat);
    belt.position.y = 0.08;
    const scarf = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.11, 0.03, 6, 12)), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.4;
    this.torso.add(chest, belt, scarf);
    this.hipGroup.add(this.torso);

    this.headGroup.position.set(0, 0.44, 0);
    const head = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.135, 14, 12)), skinMat);
    head.position.y = 0.1;
    head.castShadow = true;
    for (const sx of [-0.048, 0.048]) {
      const eye = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.017, 6, 6)), eyeMat);
      eye.position.set(sx, 0.11, 0.125);
      const cheek = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.022, 6, 6)), cheekMat);
      cheek.position.set(sx * 1.45, 0.075, 0.115);
      head.add(eye, cheek);
    }
    const hat = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.33, 0.18, 18)), hatMat);
    hat.position.y = 0.23;
    hat.castShadow = true;
    const band = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.155, 0.165, 0.035, 14)), hatBandMat);
    band.position.y = 0.17;
    this.headGroup.add(head, hat, band);
    this.torso.add(this.headGroup);

    const armGeo = this.trackGeo(new THREE.CapsuleGeometry(0.048, 0.24, 4, 8));
    const handGeo = this.trackGeo(new THREE.SphereGeometry(0.048, 8, 8));
    const lArmMesh = new THREE.Mesh(armGeo, tunicMat);
    lArmMesh.position.y = -0.14;
    lArmMesh.castShadow = true;
    const lHand = new THREE.Mesh(handGeo, skinMat);
    lHand.position.y = -0.28;
    this.leftArm.position.set(-0.2, 0.34, 0);
    this.leftArm.add(lArmMesh, lHand);

    const rArmMesh = new THREE.Mesh(armGeo, tunicMat);
    rArmMesh.position.y = -0.14;
    rArmMesh.castShadow = true;
    const rHand = new THREE.Mesh(handGeo, skinMat);
    rHand.position.y = -0.28;
    this.rightArm.position.set(0.2, 0.34, 0);
    this.rightArm.add(rArmMesh, rHand);
    this.torso.add(this.leftArm, this.rightArm);

    this.toolSickle = new THREE.Group();
    this.toolSickle.position.set(0, -0.28, 0.08);
    const handle = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.02, 0.022, 0.24, 6)), woodMat);
    handle.rotation.x = Math.PI / 2;
    const blade = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.125, 0.018, 6, 12, Math.PI * 0.85)), steelMat);
    blade.position.set(0.06, 0, 0.14);
    blade.rotation.x = Math.PI / 2;
    this.toolSickle.add(handle, blade);
    this.rightArm.add(this.toolSickle);

    this.toolCan = new THREE.Group();
    this.toolCan.position.set(0, -0.28, 0.1);
    const canBody = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.09, 0.1, 0.2, 10)),
      this.trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.42 }))
    );
    const spout = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.018, 0.03, 0.18, 6)), steelMat);
    spout.position.set(0, 0.05, 0.13);
    spout.rotation.x = 0.85;
    this.toolCan.add(canBody, spout);
    this.rightArm.add(this.toolCan);

    this.toolFan = new THREE.Group();
    this.toolFan.position.set(0, -0.26, 0.1);
    const fanBlade = new THREE.Mesh(this.trackGeo(new THREE.CircleGeometry(0.14, 12)), hatMat);
    fanBlade.rotation.y = Math.PI / 2;
    this.toolFan.add(fanBlade);
    this.rightArm.add(this.toolFan);

    this.lanternGroup = new THREE.Group();
    this.lanternGroup.position.set(0, -0.32, 0.08);
    const bulb = new THREE.Mesh(
      this.trackGeo(new THREE.SphereGeometry(0.068, 8, 8)),
      this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: new THREE.Color(0xfbbf24),
          emissiveIntensity: 2.0,
        })
      )
    );
    this.lanternLight = new THREE.PointLight(0xffb84d, 2.4, 7.5, 1.5);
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

  private spawnChoreParticle(colorHex: number, origin: THREE.Vector3, gravity = 4.8) {
    const geo = this.trackGeo(new THREE.DodecahedronGeometry(0.048, 0));
    const mat = this.trackMat(new THREE.MeshBasicMaterial({ color: colorHex }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(origin);
    this.group.parent?.add(mesh);
    const ang = Math.random() * Math.PI * 2;
    this.particles.push({
      mesh,
      vel: new THREE.Vector3(Math.cos(ang) * 0.9, gravity > 0 ? 1.3 : 0.2, Math.sin(ang) * 0.9),
      life: 0,
      maxLife: 0.72,
    });
  }

  greeting=false;
  update(
    worker: FarmWorkerState | undefined,
    isNight: boolean,
    dt: number,
    nowMs: number,
    reducedMotion: boolean
  ) {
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
      this.posInitialized = false;
      this.group.visible = false;
      this.currentLabel = '';
      return;
    }

    this.group.visible = true;
    this.lanternGroup.visible = isNight;
    this.lanternLight.intensity = isNight ? 2.4 : 0;

    const nowSec = nowMs * 0.001;
    this.toolSickle.visible = false;
    this.toolCan.visible = false;
    this.toolFan.visible = false;

    // Resolve desired logic target & station info without ever teleporting the 3D mesh
    let goalX = 0;
    let goalZ = 0;
    let lookX: number | null = null;
    let lookZ: number | null = null;
    let pathWalking = false;
    let baseLabel = '';
    let idleKind: ReturnType<typeof getFarmerIdlePose>['kind'] | null = null;
    let activeTask: FarmTask | null = null;

    if (worker.action) {
      const wp = gridPointToWorld(workerPositionAt(worker, nowMs));
      goalX = wp.x;
      goalZ = wp.z;
      pathWalking = nowMs < worker.action.arrivedAt;
      activeTask = worker.action.task;
      baseLabel = TASK_LABELS[activeTask] ?? 'Đang làm việc';
    } else {
      const idle = getFarmerIdlePose(worker, nowMs);
      const wp = gridPointToWorld(idle.position);
      const look = gridPointToWorld(idle.facing);
      goalX = wp.x;
      goalZ = wp.z;
      lookX = look.x;
      lookZ = look.z;
      pathWalking = idle.walking;
      idleKind = idle.kind;
      baseLabel = idle.label;
    }

    if (!this.posInitialized) {
      this.visualPos.set(goalX, goalZ);
      this.posInitialized = true;
    }

    // Smooth continuous walking toward target position (prevents sudden snaps on state transitions)
    const dx = goalX - this.visualPos.x;
    const dz = goalZ - this.visualPos.y;
    const dist = Math.hypot(dx, dz);
    let arrivingWalk = false;

    if (reducedMotion) {
      this.visualPos.set(goalX, goalZ);
    } else if (dist > 0.14) {
      arrivingWalk = true;
      const moveSpeed = dist > 4.0 ? 4.4 : dist > 1.5 ? 3.2 : 2.4;
      const step = Math.min(dist, moveSpeed * dt);
      this.visualPos.x += (dx / dist) * step;
      this.visualPos.y += (dz / dist) * step;
      this.yaw = lerpAngle(this.yaw, Math.atan2(dx, dz), dt * 11);
    } else {
      const settle = Math.min(1, dt * 14);
      this.visualPos.x += dx * settle;
      this.visualPos.y += dz * settle;
      if (pathWalking && dist > 0.004) {
        this.yaw = lerpAngle(this.yaw, Math.atan2(dx, dz), dt * 12);
      } else if (!pathWalking && lookX !== null && lookZ !== null) {
        const targetYaw = Math.atan2(lookX - this.visualPos.x, lookZ - this.visualPos.y);
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8.5);
      }
    }

    const wx = this.visualPos.x;
    const wz = this.visualPos.y;
    this.group.position.set(wx, 0, wz);
    this.group.rotation.y = this.yaw;

    const isMoving = !reducedMotion && (arrivingWalk || pathWalking);
    if (arrivingWalk) {
      this.currentLabel = baseLabel.startsWith('Đi ') ? baseLabel : `Đi ${baseLabel.toLowerCase()}`;
    } else if (pathWalking && worker.action === null) {
      this.currentLabel = `Đi ${baseLabel.toLowerCase()}`;
    } else {
      this.currentLabel = baseLabel;
    }

    if (activeTask === 'water') this.toolCan.visible = true;
    else if (activeTask === 'harvest') this.toolSickle.visible = true;

    // Target pose variables blended smoothly each frame so transitions never snap
    let targetHipY = 0;
    let targetTorsoX = 0;
    let targetHeadX = 0;
    let targetHeadY = 0;
    let targetLLegX = 0;
    let targetRLegX = 0;
    let targetLArmX = 0;
    let targetRArmX = 0;
    let targetRArmY = 0;
    let targetRArmZ = 0;

    if (isMoving) {
      const s = nowSec * (activeTask ? 10 : 8.6);
      targetHipY = Math.abs(Math.sin(s)) * 0.034;
      targetLLegX = Math.sin(s) * 0.54;
      targetRLegX = -Math.sin(s) * 0.54;
      targetLArmX = -Math.sin(s) * 0.44;
      targetRArmX = Math.sin(s) * 0.44;
    } else if (activeTask) {
      if (!reducedMotion) {
        targetTorsoX = 0.24;
        targetRArmX = -0.78 + Math.sin(nowSec * 6.2) * 0.35;
        this.particleCooldown -= dt;
        if (activeTask === 'water' && this.particleCooldown <= 0) {
          this.particleCooldown = 0.28;
          this.spawnChoreParticle(0x38bdf8, new THREE.Vector3(wx, 0.72, wz));
        }
      }
    } else if (idleKind) {
      this.particleCooldown -= dt;
      switch (idleKind) {
        case 'cut_grass':
          this.toolSickle.visible = true;
          targetTorsoX = 0.32;
          targetRArmX = -0.88;
          targetRArmY = Math.sin(nowSec * 5.6) * 0.68;
          targetLArmX = -0.35;
          if (!reducedMotion && this.particleCooldown <= 0) {
            this.particleCooldown = 0.42;
            this.spawnChoreParticle(0x65a30d, new THREE.Vector3(wx, 0.26, wz));
          }
          break;

        case 'prune_tree':
          this.toolSickle.visible = true;
          targetHeadX = -0.26;
          targetRArmX = -1.65 + Math.sin(nowSec * 6.0) * 0.3;
          targetLArmX = -0.9;
          if (!reducedMotion && this.particleCooldown <= 0) {
            this.particleCooldown = 0.55;
            this.spawnChoreParticle(0x4ade80, new THREE.Vector3(wx, 1.38, wz));
          }
          break;

        case 'rest_breeze':
          this.toolFan.visible = true;
          targetHipY = -0.18;
          targetLLegX = -Math.PI * 0.42;
          targetRLegX = -Math.PI * 0.42;
          targetTorsoX = -0.08 + Math.sin(nowSec * 1.4) * 0.03;
          targetRArmX = -0.86;
          targetRArmZ = -0.25 + Math.sin(nowSec * 4.8) * 0.3;
          targetHeadY = Math.sin(nowSec * 0.9) * 0.22;
          if (!reducedMotion && this.particleCooldown <= 0) {
            this.particleCooldown = 0.75;
            this.spawnChoreParticle(0xbae6fd, new THREE.Vector3(wx, 0.85, wz), 0);
          }
          break;

        case 'tend_flowers':
          targetHipY = -0.14;
          targetLLegX = -0.5;
          targetRLegX = -0.2;
          targetTorsoX = 0.38;
          targetRArmX = -0.95 + Math.sin(nowSec * 4.0) * 0.24;
          targetLArmX = -0.85;
          break;

        case 'check_well':
          targetTorsoX = 0.14;
          targetRArmX = -0.92 + Math.sin(nowSec * 3.4) * 0.26;
          targetLArmX = -0.6;
          break;
      }
    }

    if(this.greeting&&!isMoving&&!activeTask&&!pathWalking&&idleKind!=='rest_breeze'){
      targetHipY=-.18;targetTorsoX=.44;targetHeadX=.24;targetRArmX=-.84+(reducedMotion?0:.24*Math.sin(nowSec*4));
    }
    if(!isMoving&&!pathWalking&&(activeTask==='plant'||activeTask==='harvest'||activeTask==='fertilize')){
      targetHipY=-.12;targetTorsoX=.46;targetLLegX=-.24;targetRLegX=-.23;
    }
    // Smooth pose interpolation
    const blend = reducedMotion ? 1 : Math.min(1, dt * 12);
    this.hipGroup.position.y += (targetHipY - this.hipGroup.position.y) * blend;
    this.torso.rotation.x += (targetTorsoX - this.torso.rotation.x) * blend;
    this.headGroup.rotation.x += (targetHeadX - this.headGroup.rotation.x) * blend;
    this.headGroup.rotation.y += (targetHeadY - this.headGroup.rotation.y) * blend;
    this.leftLeg.rotation.x += (targetLLegX - this.leftLeg.rotation.x) * blend;
    this.rightLeg.rotation.x += (targetRLegX - this.rightLeg.rotation.x) * blend;
    this.leftArm.rotation.x += (targetLArmX - this.leftArm.rotation.x) * blend;
    this.rightArm.rotation.x += (targetRArmX - this.rightArm.rotation.x) * blend;
    this.rightArm.rotation.y += (targetRArmY - this.rightArm.rotation.y) * blend;
    this.rightArm.rotation.z += (targetRArmZ - this.rightArm.rotation.z) * blend;

    this.worldPos.set(this.group.position.x, 1.5, this.group.position.z);
  }

  dispose() {
    for (const g of this.disposableGeos) g.dispose();
    for (const m of this.disposableMats) m.dispose();
  }
}
