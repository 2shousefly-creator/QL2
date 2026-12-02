import * as THREE from 'three';
import type { SeasonType } from '../farmTypes';
import type { FarmThreeTextures } from './FarmThreeTextures';

type HouseStyle = {
  wallHex: number;
  roofHex: number;
  trimHex: number;
  isCafe?: boolean;
  hasChimney?: boolean;
  scale?: number;
};

type VillageTreeRef = {
  group: THREE.Group;
  canopyMat: THREE.MeshStandardMaterial;
  kind: 'broadleaf' | 'blossom_pink' | 'blossom_gold' | 'conifer';
  phase: number;
};

type ChimneySmoke = {
  mesh: THREE.Mesh;
  origin: THREE.Vector3;
  phase: number;
};

type PedestrianAgent = {
  group: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  umbrella: THREE.Group;
  waypoints: THREE.Vector2[];
  segIdx: number;
  segProgress: number;
  dir: 1 | -1;
  speed: number;
  pauseTimer: number;
  walkCycle: number;
  seed: number;
};

const SEASON_BROADLEAF_COLORS: Record<SeasonType, number> = {
  spring: 0x6fd058,
  summer: 0x4db546,
  autumn: 0xe68d2e,
  winter: 0x6a9682,
};

export class FarmThreeVillage {
  readonly group = new THREE.Group();

  private readonly disposableGeos: THREE.BufferGeometry[] = [];
  private readonly disposableMats: THREE.Material[] = [];

  private readonly nightWindowMats: THREE.MeshStandardMaterial[] = [];
  private readonly villageLampLights: { light: THREE.PointLight; maxIntensity: number }[] = [];
  private readonly villageLightPoolMats: THREE.MeshBasicMaterial[] = [];
  private readonly trees: VillageTreeRef[] = [];
  private readonly smokes: ChimneySmoke[] = [];
  private readonly pedestrians: PedestrianAgent[] = [];

  constructor(private readonly textures: FarmThreeTextures) {
    this.buildVillageRoadsAndWalkways();
    this.buildWestFootbridge();
    this.buildVillageHouses();
    this.buildVillageTreesAndHedges();
    this.buildPedestrians();
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.disposableGeos.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.disposableMats.push(m);
    return m;
  }

  private addVillageLamp(x: number, z: number, rotY = 0, withLight = false) {
    const ironMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x2d3748, roughness: 0.5, metalness: 0.42 }));
    const plinthMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x8b9188, roughness: 0.85 }));
    const bulbMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff3c4,
        emissive: new THREE.Color(0xffb844),
        emissiveIntensity: 0,
        roughness: 0.2,
      })
    );
    this.nightWindowMats.push(bulbMat);

    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const plinth = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.15, 0.21, 0.24, 12)), plinthMat);
    plinth.position.y = 0.12;
    plinth.castShadow = true;
    const pole = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.05, 0.072, 2.35, 12)), ironMat);
    pole.position.y = 1.3;
    pole.castShadow = true;
    const arm = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.36, 0.055, 0.055)), ironMat);
    arm.position.set(0.16, 2.42, 0);
    const cap = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.17, 0.14, 12)), ironMat);
    cap.position.set(0.3, 2.43, 0);
    const bulb = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.12, 12, 10)), bulbMat);
    bulb.position.set(0.3, 2.29, 0);
    g.add(plinth, pole, arm, cap, bulb);

    if (withLight) {
      // Rely on glowing emissive bulbs + ground light-pool decals instead of extra dynamic PointLights
      // so mobile GPUs avoid 10+ dynamic point lights per fragment during pan/zoom.
    }

    const poolGeo = this.trackGeo(new THREE.PlaneGeometry(7.2, 7.2));
    poolGeo.rotateX(-Math.PI / 2);
    const poolMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        map: this.textures.lightPool,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    this.villageLightPoolMats.push(poolMat);
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(0.25, 0.088, 0);
    g.add(pool);

    this.group.add(g);
  }

  private buildVillageRoadsAndWalkways() {
    const gravelMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x9b9484,
        roughness: 0.92,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const sidewalkMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.cobble,
        roughness: 0.86,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    const asphaltMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.asphaltRoad,
        roughness: 0.86,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.82 }));

    // 1. West Village Lane (x = -16.8), split cleanly around South Road (z in [12.2, 16.2]) to prevent Z-fighting
    for (const seg of [
      { cz: 0.0, len: 24.4 },
      { cz: 21.2, len: 10.0 },
    ]) {
      const westShoulderGeo = this.trackGeo(new THREE.PlaneGeometry(seg.len, 3.9));
      westShoulderGeo.rotateX(-Math.PI / 2);
      const westShoulder = new THREE.Mesh(westShoulderGeo, gravelMat);
      westShoulder.rotation.y = Math.PI / 2;
      westShoulder.position.set(-16.8, 0.026, seg.cz);
      westShoulder.receiveShadow = true;
      this.group.add(westShoulder);

      const westRoadGeo = this.trackGeo(new THREE.PlaneGeometry(seg.len, 3.0));
      westRoadGeo.rotateX(-Math.PI / 2);
      const westRoad = new THREE.Mesh(westRoadGeo, asphaltMat);
      westRoad.rotation.y = Math.PI / 2;
      westRoad.position.set(-16.8, 0.048, seg.cz);
      westRoad.receiveShadow = true;
      this.group.add(westRoad);
    }

    // 2. North Riverside Promenade along north riverbank (z = -20.0, x in [-27, 27])
    const promGeo = this.trackGeo(new THREE.BoxGeometry(54, 0.044, 2.3));
    const prom = new THREE.Mesh(promGeo, sidewalkMat);
    prom.position.set(0, 0.022, -20.0);
    prom.receiveShadow = true;
    this.group.add(prom);

    // Riverside wooden safety railing & benches along north bank
    for (let x = -22; x <= 22; x += 2.6) {
      if (Math.abs(x - 17.1) < 2.1 || Math.abs(x - -16.8) < 1.9) continue;
      const post = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.05, 0.055, 0.62, 8)), woodMat);
      post.position.set(x, 0.31, -18.85);
      post.castShadow = true;
      this.group.add(post);
    }
    for (const seg of [
      { cx: -20.4, w: 3.4 },
      { cx: -0.2, w: 28.0 },
      { cx: 21.8, w: 5.0 },
    ]) {
      const rail = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(seg.w, 0.07, 0.07)), woodMat);
      rail.position.set(seg.cx, 0.56, -18.85);
      rail.castShadow = true;
      this.group.add(rail);
    }

    for (const bx of [-10.5, 0.5, 11.2]) {
      const bench = new THREE.Group();
      bench.position.set(bx, 0.044, -20.85);
      const seat = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.35, 0.09, 0.45)), woodMat);
      seat.position.y = 0.36;
      seat.castShadow = true;
      const back = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.35, 0.36, 0.07)), woodMat);
      back.position.set(0, 0.56, -0.18);
      bench.add(seat, back);
      for (const lx of [-0.52, 0.52]) {
        const leg = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.1, 0.34, 0.38)), woodMat);
        leg.position.set(lx, 0.17, 0);
        bench.add(leg);
      }
      this.group.add(bench);
    }

    // 3. Raised stone sidewalks split cleanly around road intersections (zero coplanar Z-fighting)
    for (const sz of [11.6, 16.8]) {
      for (const seg of [
        { cx: -23.9, w: 10.2 },
        { cx: 0.2, w: 30.0 },
        { cx: 24.0, w: 10.0 },
      ]) {
        const swGeo = this.trackGeo(new THREE.BoxGeometry(seg.w, 0.044, 1.2));
        const sw = new THREE.Mesh(swGeo, sidewalkMat);
        sw.position.set(seg.cx, 0.022, sz);
        sw.receiveShadow = true;
        this.group.add(sw);
      }
    }

    const sideWalkVertGeo = this.trackGeo(new THREE.BoxGeometry(1.1, 0.044, 23.2));
    const westWalk = new THREE.Mesh(sideWalkVertGeo, sidewalkMat);
    westWalk.position.set(-14.3, 0.022, -0.6);
    westWalk.receiveShadow = true;
    const eastWalk = new THREE.Mesh(sideWalkVertGeo, sidewalkMat);
    eastWalk.position.set(14.65, 0.022, -0.6);
    eastWalk.receiveShadow = true;
    this.group.add(westWalk, eastWalk);

    // Warm Village Street Lamps along South neighborhood, West Lane & North Promenade
    this.addVillageLamp(-11.5, 16.9, -Math.PI / 2, true);
    this.addVillageLamp(-1.5, 16.9, -Math.PI / 2, false);
    this.addVillageLamp(8.5, 16.9, -Math.PI / 2, true);
    this.addVillageLamp(-14.3, -3.5, Math.PI, false);
    this.addVillageLamp(-14.3, 6.2, Math.PI, true);
    this.addVillageLamp(-8.2, -19.2, -Math.PI / 2, true);
    this.addVillageLamp(6.5, -19.2, -Math.PI / 2, false);
    this.addVillageLamp(19.2, -1.0, 0, true);
  }

  private buildWestFootbridge() {
    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.82 }));
    const stoneMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.cobble, roughness: 0.88 }));
    const riverZ = -15.45;
    const bx = -16.8;

    const bridge = new THREE.Group();
    bridge.position.set(bx, 0, riverZ);

    // Stone abutments at both riverbanks
    for (const az of [-3.3, 3.3]) {
      const abut = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.8, 0.55, 0.9)), stoneMat);
      abut.position.set(0, 0.14, az);
      abut.castShadow = true;
      abut.receiveShadow = true;
      bridge.add(abut);
    }

    // Gently arched wooden deck planks spanning 6.4m across river
    const steps = 14;
    const span = 6.4;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps - 0.5; // -0.5..0.5
      const pz = t * span;
      const archY = Math.cos(t * Math.PI) * 0.42;
      const plank = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.45, 0.14, span / steps - 0.03)), woodMat);
      plank.position.set(0, 0.14 + archY, pz);
      plank.rotation.x = Math.sin(t * Math.PI) * 0.18;
      plank.castShadow = true;
      plank.receiveShadow = true;
      bridge.add(plank);
    }

    // Arched bridge side posts & curved handrails + lantern posts
    for (const rx of [-1.14, 1.14]) {
      for (let i = 0; i <= 6; i++) {
        const t = i / 6 - 0.5;
        const pz = t * span;
        const archY = Math.cos(t * Math.PI) * 0.42;
        const post = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 0.72, 10)), woodMat);
        post.position.set(rx, 0.5 + archY, pz);
        post.castShadow = true;
        bridge.add(post);

        if (i < 6) {
          const nextT = (i + 1) / 6 - 0.5;
          const nextPz = nextT * span;
          const nextArchY = Math.cos(nextT * Math.PI) * 0.42;
          const midY = (archY + nextArchY) * 0.5 + 0.84;
          const midZ = (pz + nextPz) * 0.5;
          const segLen = Math.hypot(nextPz - pz, nextArchY - archY);
          const rail = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.09, 0.08, segLen + 0.06)), woodMat);
          rail.position.set(rx, midY, midZ);
          rail.rotation.x = -Math.atan2(nextArchY - archY, nextPz - pz);
          rail.castShadow = true;
          bridge.add(rail);
        }
      }
    }

    this.group.add(bridge);
  }

  private buildHouse(x: number, z: number, rotY: number, style: HouseStyle) {
    const sc = style.scale ?? 1.0;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    g.scale.setScalar(sc);

    const wallMat = this.trackMat(new THREE.MeshStandardMaterial({ color: style.wallHex, roughness: 0.82 }));
    const trimMat = this.trackMat(new THREE.MeshStandardMaterial({ color: style.trimHex, roughness: 0.72 }));
    const roofMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.roofTile,
        color: style.roofHex,
        roughness: 0.74,
      })
    );
    const stoneMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.cobble, roughness: 0.9 }));
    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.82 }));
    const doorMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x6b3e20, roughness: 0.78 }));
    const windowMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: new THREE.Color(0xffbe55),
        emissiveIntensity: 0,
        roughness: 0.25,
        metalness: 0.1,
      })
    );
    this.nightWindowMats.push(windowMat);

    // 1. Stone foundation plinth + front steps
    const plinth = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.8, 0.34, 3.15)), stoneMat);
    plinth.position.y = 0.17;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    g.add(plinth);

    const step1 = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.15, 0.17, 0.55)), stoneMat);
    step1.position.set(0, 0.085, 1.8);
    step1.receiveShadow = true;
    g.add(step1);

    // 2. Main house body + corner pilasters
    const body = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.45, 2.05, 2.75)), wallMat);
    body.position.y = 1.36;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    for (const px of [-1.7, 1.7]) {
      for (const pz of [-1.35, 1.35]) {
        const pilaster = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.16, 2.08, 0.16)), trimMat);
        pilaster.position.set(px, 1.37, pz);
        g.add(pilaster);
      }
    }

    // 3. Pitched hipped/pyramidal high-poly tiled roof with overhanging eaves & ridge cap
    const roof = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(2.92, 1.55, 4)), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.14, 1.0, 0.94);
    roof.position.y = 3.12;
    roof.castShadow = true;
    roof.receiveShadow = true;
    g.add(roof);

    const eaveTrim = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.96, 0.1, 3.28)), trimMat);
    eaveTrim.position.y = 2.38;
    eaveTrim.castShadow = true;
    g.add(eaveTrim);

    const ridgeCap = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.14, 12, 10)), roofMat);
    ridgeCap.position.y = 3.9;
    g.add(ridgeCap);

    // 4. Optional brick chimney with cozy rising smoke puffs
    if (style.hasChimney) {
      const brickMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xb4533c, roughness: 0.88 }));
      const chimney = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.38, 1.25, 0.38)), brickMat);
      chimney.position.set(1.05, 3.25, -0.55);
      chimney.castShadow = true;
      const cap = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.48, 0.1, 0.48)), stoneMat);
      cap.position.set(1.05, 3.88, -0.55);
      g.add(chimney, cap);

      const smokeMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xf8fafc,
          roughness: 0.95,
          transparent: true,
          opacity: 0.52,
        })
      );
      const worldChimney = new THREE.Vector3(1.05, 4.05, -0.55).multiplyScalar(sc).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(new THREE.Vector3(x, 0, z));
      for (let s = 0; s < 3; s++) {
        const puff = new THREE.Mesh(this.trackGeo(new THREE.IcosahedronGeometry(0.14 + s * 0.04, 2)), smokeMat);
        puff.position.copy(worldChimney);
        this.group.add(puff);
        this.smokes.push({
          mesh: puff,
          origin: worldChimney.clone(),
          phase: s * 0.33 + Math.abs(x * 0.17 + z * 0.13),
        });
      }
    }

    // 5. Front porch canopy with 2 turned wooden columns
    const porchFloor = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.7, 0.3, 0.72)), stoneMat);
    porchFloor.position.set(0, 0.15, 1.72);
    g.add(porchFloor);

    for (const cx of [-0.74, 0.74]) {
      const col = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.065, 0.08, 1.55, 12)), trimMat);
      col.position.set(cx, 1.07, 1.98);
      col.castShadow = true;
      g.add(col);
    }

    const porchRoof = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.85, 0.1, 0.88)), roofMat);
    porchRoof.position.set(0, 1.88, 1.78);
    porchRoof.rotation.x = 0.18;
    porchRoof.castShadow = true;
    g.add(porchRoof);

    // 6. Front door + brass knob + framed windows + flower boxes
    const doorFrame = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.86, 1.38, 0.08)), trimMat);
    doorFrame.position.set(0, 1.04, 1.39);
    const door = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.72, 1.28, 0.1)), doorMat);
    door.position.set(0, 1.0, 1.41);
    const knob = new THREE.Mesh(
      this.trackGeo(new THREE.SphereGeometry(0.04, 8, 8)),
      this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.3 }))
    );
    knob.position.set(0.24, 1.0, 1.47);
    g.add(doorFrame, door, knob);

    const addWindow = (wx: number, wy: number, wz: number, wRotY = 0) => {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      wg.rotation.y = wRotY;
      const frame = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.68, 0.64, 0.08)), trimMat);
      const pane = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.54, 0.5, 0.1)), windowMat);
      const mullionV = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.04, 0.52, 0.11)), trimMat);
      const mullionH = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.56, 0.04, 0.11)), trimMat);
      const box = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.66, 0.14, 0.2)), woodMat);
      box.position.set(0, -0.36, 0.12);
      const bush = new THREE.Mesh(
        this.trackGeo(new THREE.IcosahedronGeometry(0.14, 1)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0x4fb848, roughness: 0.75 }))
      );
      bush.scale.set(1.8, 0.65, 0.85);
      bush.position.set(0, -0.25, 0.14);
      const fl = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(0.06, 8, 6)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 }))
      );
      fl.position.set(0.12, -0.18, 0.16);
      const fl2 = fl.clone();
      fl2.position.set(-0.14, -0.19, 0.15);
      wg.add(frame, pane, mullionV, mullionH, box, bush, fl, fl2);
      g.add(wg);
    };

    addWindow(-1.08, 1.38, 1.38, 0);
    addWindow(1.08, 1.38, 1.38, 0);
    addWindow(-1.73, 1.38, 0, -Math.PI / 2);
    addWindow(1.73, 1.38, 0, Math.PI / 2);

    // Warm porch lantern
    const porchBulbMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff3c4,
        emissive: new THREE.Color(0xffb844),
        emissiveIntensity: 0,
      })
    );
    this.nightWindowMats.push(porchBulbMat);
    const porchLantern = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.095, 10, 8)), porchBulbMat);
    porchLantern.position.set(0.45, 1.72, 1.6);
    g.add(porchLantern);

    // 7. Cozy yard picket fence & stepping stones
    const picketMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf8f3e8, roughness: 0.72 }));
    for (const fz of [2.55]) {
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.3, 0.06, 0.06)), picketMat);
        rail.position.set(side * 1.25, 0.28, fz);
        g.add(rail);
        for (let p = 0; p < 4; p++) {
          const slat = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.09, 0.48, 0.08)), picketMat);
          slat.position.set(side * (0.72 + p * 0.34), 0.25, fz);
          slat.castShadow = false;
          g.add(slat);
        }
      }
    }

    for (let s = 0; s < 3; s++) {
      const stone = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.24, 0.26, 0.05, 12)), stoneMat);
      stone.position.set((s % 2 === 0 ? -0.1 : 0.1), 0.025, 2.25 + s * 0.48);
      stone.receiveShadow = true;
      g.add(stone);
    }

    // Optional East roadside countryside cafe awning + outdoor table
    if (style.isCafe) {
      const stripeA = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.65 }));
      const stripeB = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }));
      for (let s = 0; s < 5; s++) {
        const aw = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.36, 0.07, 1.2)),
          s % 2 === 0 ? stripeA : stripeB
        );
        aw.position.set(-2.15, 1.9, -0.72 + s * 0.36);
        aw.rotation.z = 0.26;
        aw.rotation.y = Math.PI / 2;
        aw.castShadow = true;
        g.add(aw);
      }
      const tbl = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 12)), woodMat);
      tbl.position.set(-2.45, 0.56, 0.85);
      tbl.castShadow = true;
      const leg = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.05, 0.07, 0.54, 8)), woodMat);
      leg.position.set(-2.45, 0.28, 0.85);
      g.add(tbl, leg);
    }

    this.group.add(g);
  }

  private buildVillageHouses() {
    // 4 South Neighborhood Houses facing North toward Tăng Gia
    this.buildHouse(-11.2, 20.4, Math.PI, { wallHex: 0xfff5d6, roofHex: 0xd95338, trimHex: 0xffffff, hasChimney: true, scale: 1.0 });
    this.buildHouse(-3.4, 20.6, Math.PI, { wallHex: 0xffe4d6, roofHex: 0x475569, trimHex: 0xfef9c3, hasChimney: true, scale: 1.05 });
    this.buildHouse(5.2, 20.4, Math.PI, { wallHex: 0xe2f7e8, roofHex: 0xc2412d, trimHex: 0xffffff, hasChimney: false, scale: 0.96 });
    this.buildHouse(12.4, 20.6, Math.PI, { wallHex: 0xe6f2ff, roofHex: 0x3f624d, trimHex: 0xf8fafc, hasChimney: true, scale: 1.02 });

    // 2 West Village Cottages facing East toward West Lane
    this.buildHouse(-22.2, -5.0, Math.PI / 2, { wallHex: 0xfef3c7, roofHex: 0xd95338, trimHex: 0xffffff, hasChimney: true, scale: 0.98 });
    this.buildHouse(-22.2, 4.6, Math.PI / 2, { wallHex: 0xfce7f3, roofHex: 0x4b5563, trimHex: 0xffffff, hasChimney: false, scale: 1.02 });

    // 2 East Homes facing West toward East Avenue (one cozy countryside cafe)
    this.buildHouse(22.8, -4.8, -Math.PI / 2, { wallHex: 0xfffbeb, roofHex: 0xc2412d, trimHex: 0xffffff, isCafe: true, hasChimney: false, scale: 1.02 });
    this.buildHouse(22.8, 5.2, -Math.PI / 2, { wallHex: 0xecfccb, roofHex: 0x3b6e52, trimHex: 0xfef9c3, hasChimney: true, scale: 0.98 });

    // 2 North Riverside Cottages overlooking the river
    this.buildHouse(-8.0, -24.0, 0, { wallHex: 0xfef9c3, roofHex: 0xd95338, trimHex: 0xffffff, hasChimney: true, scale: 1.0 });
    this.buildHouse(6.6, -24.0, 0, { wallHex: 0xe0f2fe, roofHex: 0x475569, trimHex: 0xffffff, hasChimney: false, scale: 0.98 });
  }

  private isClearOfRoads(x: number, z: number, pad = 1.0): boolean {
    if (z >= 10.9 - pad && z <= 17.5 + pad) return false;
    if (z >= -21.25 - pad && z <= -11.9 + pad) return false;
    if (x >= -18.85 - pad && x <= -13.7 - pad && z >= -21.2 - pad && z <= 26.2 + pad) return false;
    if (x >= 14.05 - pad && x <= 19.1 + pad && z >= -22.2 - pad && z <= 26.2 + pad) return false;
    return true;
  }

  private buildVillageTreesAndHedges() {
    const trunkMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x724729, roughness: 0.88 }));

    const addVillageTree = (
      x: number,
      z: number,
      scale: number,
      kind: VillageTreeRef['kind'],
      phase: number
    ) => {
      if (!this.isClearOfRoads(x, z, 0.95)) return;
      const castOuterShadow = Math.abs(x) <= 20 && Math.abs(z) <= 20;
      const tg = new THREE.Group();
      tg.position.set(x, 0, z);

      const trunk = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.13 * scale, 0.25 * scale, 1.55 * scale, 10)),
        trunkMat
      );
      trunk.position.y = 0.76 * scale;
      trunk.castShadow = castOuterShadow;
      trunk.receiveShadow = true;
      tg.add(trunk);

      const baseHex =
        kind === 'blossom_pink'
          ? 0xf9a8d4
          : kind === 'blossom_gold'
            ? 0xfde047
            : kind === 'conifer'
              ? 0x348248
              : 0x56bc4a;
      const canopyMat = this.trackMat(new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.76 }));

      if (kind === 'conifer') {
        for (let tier = 0; tier < 4; tier++) {
          const r = (1.12 - tier * 0.2) * scale;
          const h = (1.28 - tier * 0.14) * scale;
          const cone = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(r, h, 12)), canopyMat);
          cone.position.y = (1.52 + tier * 0.65) * scale;
          cone.castShadow = castOuterShadow;
          cone.receiveShadow = true;
          tg.add(cone);
        }
      } else {
        const puffs: [number, number, number, number][] = [
          [0, 2.08, 0, 0.96],
          [-0.5, 1.76, 0.28, 0.68],
          [0.52, 1.8, -0.24, 0.72],
          [0.14, 2.44, 0.24, 0.64],
          [-0.24, 2.34, -0.32, 0.58],
          [0.42, 2.15, 0.34, 0.56],
        ];
        for (const [ox, oy, oz, r] of puffs) {
          const sphere = new THREE.Mesh(
            this.trackGeo(new THREE.IcosahedronGeometry(r * scale, 2)),
            canopyMat
          );
          sphere.position.set(ox * scale, oy * scale, oz * scale);
          sphere.castShadow = castOuterShadow;
          sphere.receiveShadow = true;
          tg.add(sphere);
        }
      }

      this.group.add(tg);
      this.trees.push({ group: tg, canopyMat, kind, phase });
    };

    const spots: [number, number, number, VillageTreeRef['kind']][] = [
      // South house yards (strictly south of z = 17.5 sidewalk)
      [-12.5, 18.8, 1.1, 'blossom_pink'],
      [-7.4, 18.8, 1.2, 'broadleaf'],
      [1.0, 18.9, 1.15, 'blossom_gold'],
      [8.9, 18.8, 1.18, 'broadleaf'],
      [14.6, 23.2, 1.1, 'conifer'],
      [-21.2, 19.0, 1.25, 'broadleaf'],
      [-8.5, 24.4, 1.32, 'conifer'],
      [1.5, 24.6, 1.28, 'broadleaf'],
      [10.2, 24.5, 1.22, 'blossom_pink'],
      [20.4, 18.6, 1.25, 'broadleaf'],
      // West lane & cottages (strictly west of x = -18.85)
      [-20.8, -10.0, 1.25, 'broadleaf'],
      [-21.5, -0.4, 1.18, 'blossom_pink'],
      [-20.8, 9.6, 1.22, 'blossom_gold'],
      [-25.4, -8.5, 1.32, 'conifer'],
      [-25.6, 1.5, 1.3, 'broadleaf'],
      [-25.2, 10.2, 1.25, 'conifer'],
      [-22.0, 20.6, 1.12, 'blossom_gold'],
      [-22.5, -21.8, 1.15, 'broadleaf'],
      // East homes & roadside (strictly east of x = 19.1)
      [21.6, -9.8, 1.2, 'blossom_gold'],
      [22.4, 0.4, 1.15, 'blossom_pink'],
      [21.5, 10.2, 1.22, 'broadleaf'],
      [26.2, -7.2, 1.35, 'conifer'],
      [26.4, 2.2, 1.3, 'broadleaf'],
      [26.0, 9.6, 1.28, 'conifer'],
      // North riverbank & cottages (strictly north of z = -21.25 promenade)
      [-12.6, -22.4, 1.22, 'blossom_pink'],
      [-3.0, -22.4, 1.24, 'broadleaf'],
      [1.8, -22.4, 1.15, 'blossom_gold'],
      [11.4, -22.4, 1.25, 'broadleaf'],
      [-20.2, -22.4, 1.28, 'conifer'],
      [14.2, -22.4, 1.18, 'blossom_pink'],
    ];

    spots.forEach(([x, z, sc, kind], i) => addVillageTree(x, z, sc, kind, i * 0.65));

    // Flowering bush clusters along lawn borders (never over sidewalks/roads)
    const hedgeMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x4fb848, roughness: 0.82 }));
    const flowerMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 }));
    for (const [bx, bz] of [
      [-12.4, 10.35],
      [-6.5, 10.35],
      [0.5, 10.35],
      [7.5, 10.35],
      [13.0, 10.35],
      [-12.6, -11.3],
      [-5.5, -22.0],
      [4.2, -22.0],
    ]) {
      if (!this.isClearOfRoads(bx, bz, 0.4)) continue;
      const bush = new THREE.Mesh(this.trackGeo(new THREE.IcosahedronGeometry(0.38, 1)), hedgeMat);
      bush.scale.set(1.5, 0.78, 1.0);
      bush.position.set(bx, 0.24, bz);
      bush.castShadow = false;
      const fl = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.08, 6, 6)), flowerMat);
      fl.position.set(bx + 0.16, 0.48, bz + 0.08);
      const fl2 = fl.clone();
      fl2.position.set(bx - 0.18, 0.45, bz - 0.06);
      this.group.add(bush, fl, fl2);
    }
  }

  private buildPedestrians() {
    const skinMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf6c7a1, roughness: 0.62 }));
    const hairMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 }));
    const hatMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.82 }));
    const shoeMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 }));
    const shaftMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 }));

    const headGeo = this.trackGeo(new THREE.SphereGeometry(0.15, 14, 12));
    const torsoGeo = this.trackGeo(new THREE.CapsuleGeometry(0.14, 0.28, 6, 12));
    const armGeo = this.trackGeo(new THREE.CapsuleGeometry(0.048, 0.24, 5, 10));
    armGeo.translate(0, -0.14, 0);
    const legGeo = this.trackGeo(new THREE.CapsuleGeometry(0.062, 0.28, 5, 10));
    legGeo.translate(0, -0.16, 0);
    const shoeGeo = this.trackGeo(new THREE.BoxGeometry(0.11, 0.07, 0.17));
    const nonLaGeo = this.trackGeo(new THREE.ConeGeometry(0.28, 0.14, 16));
    const capGeo = this.trackGeo(new THREE.SphereGeometry(0.158, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55));
    const canopyGeo = this.trackGeo(new THREE.ConeGeometry(0.46, 0.22, 16));
    const handleGeo = this.trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.64, 8));

    const specs: {
      shirt: number;
      pants: number;
      umbrella: number;
      hat: 'nonla' | 'cap' | 'none';
      speed: number;
      waypoints: [number, number][];
    }[] = [
      {
        shirt: 0x38bdf8,
        pants: 0x1e3a8a,
        umbrella: 0x0ea5e9,
        hat: 'nonla',
        speed: 1.15,
        waypoints: [
          [-13.5, 11.7],
          [13.5, 11.7],
        ],
      },
      {
        shirt: 0xf43f5e,
        pants: 0x334155,
        umbrella: 0xfb7185,
        hat: 'none',
        speed: 1.25,
        waypoints: [
          [14.0, 16.7],
          [-14.0, 16.7],
        ],
      },
      {
        shirt: 0x10b981,
        pants: 0x1e293b,
        umbrella: 0x34d399,
        hat: 'cap',
        speed: 1.08,
        waypoints: [
          [-14.3, 10.6],
          [-14.3, -10.5],
        ],
      },
      {
        shirt: 0xf59e0b,
        pants: 0x475569,
        umbrella: 0xfacc15,
        hat: 'nonla',
        speed: 1.0,
        waypoints: [
          [-16.8, -10.8],
          [-16.8, -19.8],
          [-4.0, -19.8],
        ],
      },
      {
        shirt: 0xa855f7,
        pants: 0x1e293b,
        umbrella: 0xc084fc,
        hat: 'none',
        speed: 1.18,
        waypoints: [
          [-12.0, -20.1],
          [12.5, -20.1],
        ],
      },
      {
        shirt: 0xef4444,
        pants: 0x334155,
        umbrella: 0xf87171,
        hat: 'cap',
        speed: 1.22,
        waypoints: [
          [14.65, -10.8],
          [14.65, 10.6],
        ],
      },
      {
        shirt: 0x06b6d4,
        pants: 0x1e3a8a,
        umbrella: 0x22d3ee,
        hat: 'nonla',
        speed: 1.12,
        waypoints: [
          [14.65, 16.7],
          [-3.0, 16.7],
          [-3.0, 18.8],
        ],
      },
      {
        shirt: 0xec4899,
        pants: 0x374151,
        umbrella: 0xf472b6,
        hat: 'none',
        speed: 1.05,
        waypoints: [
          [20.2, -6.0],
          [19.2, -4.8],
          [19.2, 6.2],
        ],
      },
      {
        shirt: 0x84cc16,
        pants: 0x1e293b,
        umbrella: 0xa3e635,
        hat: 'cap',
        speed: 1.28,
        waypoints: [
          [-9.5, 16.7],
          [1.5, 16.7],
          [10.2, 16.7],
        ],
      },
      {
        shirt: 0xf97316,
        pants: 0x334155,
        umbrella: 0xfb923c,
        hat: 'nonla',
        speed: 1.1,
        waypoints: [
          [-14.3, -6.0],
          [-19.4, -5.0],
          [-14.3, -2.0],
        ],
      },
    ];

    specs.forEach((spec, i) => {
      const shirtMat = this.trackMat(new THREE.MeshStandardMaterial({ color: spec.shirt, roughness: 0.72 }));
      const pantsMat = this.trackMat(new THREE.MeshStandardMaterial({ color: spec.pants, roughness: 0.8 }));
      const umbMat = this.trackMat(new THREE.MeshStandardMaterial({ color: spec.umbrella, roughness: 0.55, side: THREE.DoubleSide }));

      const root = new THREE.Group();

      const torso = new THREE.Mesh(torsoGeo, shirtMat);
      torso.position.y = 0.74;
      torso.castShadow = true;
      root.add(torso);

      const head = new THREE.Mesh(headGeo, skinMat);
      head.position.y = 1.08;
      head.castShadow = true;
      root.add(head);

      const hair = new THREE.Mesh(capGeo, hairMat);
      hair.position.y = 1.1;
      hair.rotation.x = -0.15;
      root.add(hair);

      if (spec.hat === 'nonla') {
        const nonla = new THREE.Mesh(nonLaGeo, hatMat);
        nonla.position.y = 1.22;
        nonla.castShadow = true;
        root.add(nonla);
      } else if (spec.hat === 'cap') {
        const cap = new THREE.Mesh(capGeo, shirtMat);
        cap.position.y = 1.12;
        root.add(cap);
      }

      const leftArm = new THREE.Group();
      leftArm.position.set(-0.2, 0.86, 0);
      const lArmMesh = new THREE.Mesh(armGeo, shirtMat);
      lArmMesh.castShadow = true;
      leftArm.add(lArmMesh);
      root.add(leftArm);

      const rightArm = new THREE.Group();
      rightArm.position.set(0.2, 0.86, 0);
      const rArmMesh = new THREE.Mesh(armGeo, shirtMat);
      rArmMesh.castShadow = true;
      rightArm.add(rArmMesh);
      root.add(rightArm);

      // Rain umbrella tucked on right arm, opens seamlessly when isRain === true
      const umbrella = new THREE.Group();
      umbrella.position.set(0.02, 0.24, 0.14);
      const shaft = new THREE.Mesh(handleGeo, shaftMat);
      shaft.position.y = 0.3;
      const canopy = new THREE.Mesh(canopyGeo, umbMat);
      canopy.position.y = 0.62;
      canopy.castShadow = true;
      umbrella.add(shaft, canopy);
      umbrella.visible = false;
      rightArm.add(umbrella);

      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.085, 0.48, 0);
      const lLegMesh = new THREE.Mesh(legGeo, pantsMat);
      lLegMesh.castShadow = true;
      const lShoe = new THREE.Mesh(shoeGeo, shoeMat);
      lShoe.position.set(0, -0.35, 0.03);
      leftLeg.add(lLegMesh, lShoe);
      root.add(leftLeg);

      const rightLeg = new THREE.Group();
      rightLeg.position.set(0.085, 0.48, 0);
      const rLegMesh = new THREE.Mesh(legGeo, pantsMat);
      rLegMesh.castShadow = true;
      const rShoe = new THREE.Mesh(shoeGeo, shoeMat);
      rShoe.position.set(0, -0.35, 0.03);
      rightLeg.add(rLegMesh, rShoe);
      root.add(rightLeg);

      const waypoints = spec.waypoints.map(([wx, wz]) => new THREE.Vector2(wx, wz));
      root.position.set(waypoints[0].x, 0, waypoints[0].y);
      this.group.add(root);

      this.pedestrians.push({
        group: root,
        leftArm,
        rightArm,
        leftLeg,
        rightLeg,
        umbrella,
        waypoints,
        segIdx: 0,
        segProgress: (i * 0.27) % 1,
        dir: 1,
        speed: spec.speed,
        pauseTimer: 0,
        walkCycle: i * 1.1,
        seed: i + 17,
      });
    });
  }

  update(
    season: SeasonType,
    nightMix: number,
    windStrength: number,
    dt: number,
    nowSec: number,
    reducedMotion: boolean,
    isRain: boolean
  ) {
    // 1. Sync village house windows & street lamps with day/night cycle
    const glowStrength = nightMix * (reducedMotion ? 1.8 : 1.75 + Math.sin(nowSec * 3.8) * 0.12);
    for (const mat of this.nightWindowMats) {
      mat.emissiveIntensity = glowStrength;
    }
    for (const { light, maxIntensity } of this.villageLampLights) {
      light.intensity = nightMix * maxIntensity;
    }
    for (const poolMat of this.villageLightPoolMats) {
      poolMat.opacity = nightMix * 0.45;
    }

    // 2. Seasonal canopy tint & gentle wind sway on village trees
    for (const t of this.trees) {
      if (t.kind === 'broadleaf') {
        t.canopyMat.color.setHex(SEASON_BROADLEAF_COLORS[season]);
      } else if (t.kind === 'conifer') {
        t.canopyMat.color.setHex(season === 'winter' ? 0x3f6e5f : 0x348248);
      } else if (t.kind === 'blossom_pink') {
        t.canopyMat.color.setHex(season === 'autumn' ? 0xfb923c : season === 'winter' ? 0xfbcfe8 : 0xf9a8d4);
      } else {
        t.canopyMat.color.setHex(season === 'winter' ? 0xfef08a : 0xfde047);
      }
      if (!reducedMotion) {
        t.group.rotation.z = Math.sin(nowSec * 1.2 + t.phase) * 0.022 * windStrength;
        t.group.rotation.x = Math.cos(nowSec * 0.85 + t.phase) * 0.014 * windStrength;
      }
    }

    // 3. Gentle rising cottage chimney smoke puffs
    for (const s of this.smokes) {
      s.mesh.visible = !reducedMotion && !isRain;
      if (!s.mesh.visible) continue;
      const t = (nowSec * 0.35 + s.phase) % 1;
      s.mesh.position.set(
        s.origin.x + Math.sin(t * 4 + s.phase) * 0.22 + t * 0.35 * windStrength,
        s.origin.y + t * 1.65,
        s.origin.z + Math.cos(t * 3 + s.phase) * 0.12
      );
      s.mesh.scale.setScalar(0.55 + t * 1.25);
    }

    // 4. Walking villagers along village sidewalks & footbridge
    for (const p of this.pedestrians) {
      p.umbrella.visible = isRain;
      if (reducedMotion) {
        p.leftLeg.rotation.x = 0;
        p.rightLeg.rotation.x = 0;
        p.leftArm.rotation.x = 0;
        p.rightArm.rotation.x = isRain ? -1.15 : 0;
        continue;
      }

      if (p.pauseTimer > 0) {
        p.pauseTimer -= dt;
        p.leftLeg.rotation.x *= 0.85;
        p.rightLeg.rotation.x *= 0.85;
        p.leftArm.rotation.x *= 0.85;
        p.rightArm.rotation.x = isRain ? -1.15 : p.rightArm.rotation.x * 0.85;
        continue;
      }

      const a = p.waypoints[p.segIdx];
      const nextIdx = p.segIdx + p.dir;
      const b = p.waypoints[nextIdx];
      if (!a || !b) {
        p.dir = p.dir === 1 ? -1 : 1;
        p.segIdx = THREE.MathUtils.clamp(p.segIdx, 0, p.waypoints.length - 1);
        continue;
      }

      const segLen = Math.max(0.1, a.distanceTo(b));
      p.segProgress += (p.speed * dt) / segLen;

      if (p.segProgress >= 1) {
        p.segProgress = 0;
        p.segIdx = nextIdx;
        if (p.segIdx === 0 || p.segIdx === p.waypoints.length - 1) {
          p.dir = p.dir === 1 ? -1 : 1;
          p.seed = (Math.imul(p.seed, 1664525) + 1013904223) >>> 0;
          if ((p.seed % 5) < 2) {
            p.pauseTimer = 1.6 + (p.seed % 3) * 0.8;
          }
        }
      }

      const curA = p.waypoints[p.segIdx];
      const curB = p.waypoints[p.segIdx + p.dir] ?? curA;
      const wx = THREE.MathUtils.lerp(curA.x, curB.x, p.segProgress);
      const wz = THREE.MathUtils.lerp(curA.y, curB.y, p.segProgress);

      // Gentle bridge arch elevation if crossing West Footbridge at x ≈ -16.8
      let wy = 0.044;
      if (Math.abs(wx - -16.8) < 1.3 && wz >= -18.65 && wz <= -12.25) {
        const tBridge = (wz - -15.45) / 6.4; // -0.5..0.5
        wy = 0.21 + Math.cos(tBridge * Math.PI) * 0.42;
      }

      p.walkCycle += dt * p.speed * 5.6;
      const swing = Math.sin(p.walkCycle) * 0.52;
      const bob = Math.abs(Math.cos(p.walkCycle)) * 0.038;

      p.group.position.set(wx, wy + bob, wz);
      const dx = curB.x - curA.x;
      const dz = curB.y - curA.y;
      if (Math.hypot(dx, dz) > 0.01) {
        p.group.rotation.y = Math.atan2(dx, dz);
      }

      p.leftLeg.rotation.x = swing;
      p.rightLeg.rotation.x = -swing;
      p.leftArm.rotation.x = -swing * 0.85;
      p.rightArm.rotation.x = isRain ? -1.15 : swing * 0.85;
    }
  }

  dispose() {
    for (const g of this.disposableGeos) g.dispose();
    for (const m of this.disposableMats) m.dispose();
  }
}
