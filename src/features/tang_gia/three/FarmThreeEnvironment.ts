import * as THREE from 'three';
import { FARM_ANCHORS, FARM_PEN } from '../farmWorldLayout';
import type { FarmUpgradesState, SeasonType } from '../farmTypes';
import { FARM_THREE_BOUNDS, gridToWorld, TILE_SIZE, type FarmThreeHitTarget } from './FarmThreeCoords';
import type { FarmThreeTextures } from './FarmThreeTextures';
import { FarmThreeVillage } from './FarmThreeVillage';

const SEASON_GROUND_TINTS: Record<SeasonType, number> = {
  spring: 0xf7ffef,
  summer: 0xffffff,
  autumn: 0xf5dfac,
  winter: 0xdeefe9,
};

const SEASON_FOLIAGE_TINTS: Record<SeasonType, number> = {
  spring: 0x6fd058,
  summer: 0x4bb846,
  autumn: 0xe38c2d,
  winter: 0x6a9682,
};

function tagHit(obj: THREE.Object3D, hit: FarmThreeHitTarget) {
  obj.userData.hitTarget = hit;
  obj.traverse((child) => {
    child.userData.hitTarget = hit;
  });
}

type ButterflyAgent = {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  center: THREE.Vector2;
  radius: number;
  speed: number;
  phase: number;
};

type SoaringBird = {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  radius: number;
  speed: number;
  phase: number;
  altitude: number;
};

type VehicleAgent = {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  headlightMats: THREE.MeshStandardMaterial[];
  taillightMats: THREE.MeshStandardMaterial[];
  axis: 'x' | 'z';
  fixedCoord: number;
  dir: 1 | -1;
  pos: number;
  minBound: number;
  maxBound: number;
  speed: number;
  waitTimer: number;
  minWait: number;
  maxWait: number;
  seed: number;
};

export class FarmThreeEnvironment {
  readonly group = new THREE.Group();
  readonly troughHudWorldPos: THREE.Vector3;

  private readonly meadowMat: THREE.MeshStandardMaterial;
  private readonly grassMat: THREE.MeshStandardMaterial;
  private readonly flowerMat: THREE.MeshStandardMaterial;
  private readonly grassUniforms = { uTime: { value: 0 }, uWind: { value: 0.9 } };
  private riverWaterMat?: THREE.MeshStandardMaterial;
  private readonly riverFoamMats: THREE.MeshBasicMaterial[] = [];

  private readonly treeCanopies: {
    mat: THREE.MeshStandardMaterial;
    isConifer: boolean;
  }[] = [];
  private readonly treeGroups: { group: THREE.Group; phase: number }[] = [];

  private readonly feedPileMesh: THREE.Mesh;
  private readonly lanternGlowMats: THREE.MeshStandardMaterial[] = [];
  private readonly lanternLights: { light: THREE.PointLight; maxIntensity: number }[] = [];
  private readonly lightPoolMats: THREE.MeshBasicMaterial[] = [];

  // Animated environment props & wildlife & vehicles
  private weatherVaneGroup?: THREE.Group;
  private wellBucketGroup?: THREE.Group;
  private readonly butterflies: ButterflyAgent[] = [];
  private readonly soaringBirds: SoaringBird[] = [];
  private readonly vehicles: VehicleAgent[] = [];

  private readonly disposableGeos: THREE.BufferGeometry[] = [];
  private readonly disposableMats: THREE.Material[] = [];
  private readonly village: FarmThreeVillage;

  constructor(private readonly textures: FarmThreeTextures) {
    // 1. Sculpted terrain meadow + river channel on top edge + flat village yards & road corridors
    const terrainGeo = new THREE.PlaneGeometry(96, 96, 68, 68);
    terrainGeo.rotateX(-Math.PI / 2);
    const pos = terrainGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);

      // Smooth recessed river channel along top/north edge (z in [-18.8, -12.1])
      const inRiverBand = vz >= -18.8 && vz <= -12.1;
      const inSouthRoadAndVillage = vz >= 11.4 && vz <= 26.2 && Math.abs(vx) <= 24.5;
      const inEastRoadAndVillage = vx >= 14.4 && vx <= 27.5 && vz >= -12.1 && vz <= 16.5;
      const inWestRoadAndVillage = vx >= -26.5 && vx <= -14.2 && vz >= -12.1 && vz <= 16.5;
      const inNorthVillage = vz >= -27.2 && vz <= -18.8 && Math.abs(vx) <= 22.0;

      if (inRiverBand) {
        const t = (vz - (-15.45)) / 3.35; // -1..1 across river
        const depth = Math.max(0, 1 - t * t);
        pos.setY(i, -0.92 * depth);
        continue;
      }

      if (inSouthRoadAndVillage || inEastRoadAndVillage || inWestRoadAndVillage || inNorthVillage) {
        pos.setY(i, 0);
        continue;
      }

      const dx = Math.max(0, Math.abs(vx) - 24.5);
      const dz = vz < 0 ? Math.max(0, -vz - 26.8) : Math.max(0, vz - 26.2);
      const distOut = Math.hypot(dx, dz);
      if (distOut > 0.2) {
        const wave = Math.sin(vx * 0.14) * Math.cos(vz * 0.12) * 0.95 + distOut * 0.16;
        pos.setY(i, Math.min(5.4, wave));
      }
    }
    terrainGeo.computeVertexNormals();
    this.disposableGeos.push(terrainGeo);

    this.meadowMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.grass,
        color: 0xffffff,
        roughness: 0.9,
      })
    );
    const terrain = new THREE.Mesh(terrainGeo, this.meadowMat);
    terrain.receiveShadow = true;
    this.group.add(terrain);

    // 2. Pen Straw Yard Floor
    this.buildPenYard();

    // 3. Cobblestone Garden Walkways & Main Promenade
    this.buildPathways();

    // 4. Pen Fences + Gateways + Perimeter Picket Borders
    this.buildFences();

    // 5. Full Garden & Pen Wrought-Iron Night Lamp Posts
    this.buildLampPosts();

    // 6. Scenic Northern River + Outer Main Roads & Vehicles + Lively Surrounding Village
    this.buildRiver();
    this.buildOuterRoadsAndTraffic();
    this.village = new FarmThreeVillage(textures);
    this.group.add(this.village.group);

    // 7. Lush Trees, Hedges, Flowers & Farm Life Props
    this.buildTreesAndHedges();
    this.buildFarmProps();

    // 8. GPU Wind-Animated Instanced Grass Blades & Wildflowers
    const { grassMat, flowerMat } = this.buildInstancedGrassAndFlowers();
    this.grassMat = grassMat;
    this.flowerMat = flowerMat;

    // 9. High-Detail Interactive 3D Buildings
    this.buildBarn();
    this.buildWarehouse();
    this.buildStore();
    this.buildRestPavilion();
    this.buildWell();
    this.buildEggCart();

    const { feedPile, worldPos } = this.buildTrough();
    this.feedPileMesh = feedPile;
    this.troughHudWorldPos = worldPos;

    // 10. Living Butterflies & Soaring Sky Birds
    this.buildWildlife();
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.disposableGeos.push(g);
    return g;
  }
  private trackMat<T extends THREE.Material>(m: T): T {
    this.disposableMats.push(m);
    return m;
  }

  private lightPoolIdx = 0;

  private addGroundLightPool(parent: THREE.Object3D, x: number, z: number, radius = 3.8) {
    const poolGeo = this.trackGeo(new THREE.PlaneGeometry(radius * 2, radius * 2));
    poolGeo.rotateX(-Math.PI / 2);
    const poolMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        map: this.textures.lightPool,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        blending: THREE.AdditiveBlending,
      })
    );
    this.lightPoolMats.push(poolMat);
    const mesh = new THREE.Mesh(poolGeo, poolMat);
    mesh.position.set(x, 0.115 + (this.lightPoolIdx++ * 0.003), z);
    parent.add(mesh);
  }

  private addLanternCore(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    withPointLight = false,
    lightDistance = 18.5,
    maxIntensity = 16.5
  ) {
    const capMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x263240, roughness: 0.55, metalness: 0.3 }));
    const bulbMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff3c4,
        emissive: new THREE.Color(0xffb844),
        emissiveIntensity: 0,
        roughness: 0.2,
      })
    );
    this.lanternGlowMats.push(bulbMat);

    const cap = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.18, 0.14, 8)), capMat);
    cap.position.set(x, y + 0.14, z);
    parent.add(cap);

    const bulb = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.125, 10, 8)), bulbMat);
    bulb.position.set(x, y, z);
    parent.add(bulb);

    if (withPointLight) {
      const light = new THREE.PointLight(0xffcf78, 0, lightDistance, 0.85);
      light.position.set(x, y + 0.35, z);
      parent.add(light);
      this.lanternLights.push({ light, maxIntensity });
    }
  }

  private buildLampPosts() {
    const ironMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x2b333d, roughness: 0.55, metalness: 0.38 })
    );
    const stonePlinthMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x7c827b, roughness: 0.88 })
    );

    const plinthGeo = this.trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 0.24, 8));
    const poleGeo = this.trackGeo(new THREE.CylinderGeometry(0.052, 0.075, 2.38, 10));
    const armGeo = this.trackGeo(new THREE.BoxGeometry(0.36, 0.06, 0.06));

    // 12 crafted street lamp posts across Garden, Livestock Pen & Avenue.
    // 7 wide-radius physical PointLights (decay=0.85, distance=18.5, intensity=16.5) cover all 24 plots + pen brightly.
    const lampSpecs: [number, number, boolean][] = [
      [-0.45, 0.1, true],
      [8.25, 0.1, true],
      [4.0, 4.0, true],
      [4.0, 8.0, true],
      [-0.45, 12.15, true],
      [8.25, 12.15, false],
      [10.2, 6.7, true],
      [17.3, 6.7, false],
      [10.2, 13.3, false],
      [17.3, 13.3, true],
      [8.9, 5.1, false],
      [9.4, 9.8, false],
    ];

    for (const [gx, gy, hasLight] of lampSpecs) {
      const p = gridToWorld(gx, gy);
      const post = new THREE.Group();
      post.position.set(p.x, 0, p.z);

      const plinth = new THREE.Mesh(plinthGeo, stonePlinthMat);
      plinth.position.y = 0.12;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      post.add(plinth);

      const pole = new THREE.Mesh(poleGeo, ironMat);
      pole.position.y = 1.32;
      pole.castShadow = true;
      post.add(pole);

      const arm = new THREE.Mesh(armGeo, ironMat);
      arm.position.set(0.16, 2.45, 0);
      post.add(arm);

      this.addLanternCore(post, 0.3, 2.31, 0, hasLight, 18.5, 16.5);
      this.addGroundLightPool(post, 0.2, 0, 4.35);
      this.group.add(post);
    }
  }

  private buildPenYard() {
    const penW = (FARM_PEN.right - FARM_PEN.left) * TILE_SIZE;
    const penD = (FARM_PEN.bottom - FARM_PEN.top) * TILE_SIZE;
    const center = gridToWorld((FARM_PEN.left + FARM_PEN.right) / 2, (FARM_PEN.top + FARM_PEN.bottom) / 2);

    const yardGeo = this.trackGeo(new THREE.BoxGeometry(penW, 0.055, penD));
    const yardMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.straw,
        roughness: 0.95,
      })
    );
    const yard = new THREE.Mesh(yardGeo, yardMat);
    yard.position.set(center.x, 0.028, center.z);
    yard.receiveShadow = true;
    tagHit(yard, { type: 'pen' });
    this.group.add(yard);
  }

  private buildPathways() {
    const cobbleMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.cobble,
        roughness: 0.86,
      })
    );

    const addPathStrip = (x0: number, y0: number, x1: number, y1: number, widthTiles: number, yCenter: number) => {
      const a = gridToWorld(x0, y0);
      const b = gridToWorld(x1, y1);
      const len = Math.hypot(b.x - a.x, b.z - a.z) + widthTiles * TILE_SIZE * 0.65;
      const w = widthTiles * TILE_SIZE;
      const geo = this.trackGeo(new THREE.BoxGeometry(w, 0.056, len));
      const strip = new THREE.Mesh(geo, cobbleMat);
      strip.position.set((a.x + b.x) / 2, yCenter, (a.z + b.z) / 2);
      strip.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      strip.receiveShadow = true;
      this.group.add(strip);
    };

    // Stagger Y slightly between vertical and horizontal strips to prevent Z-fighting at intersections
    for (let x = 0; x <= 8; x += 2) {
      addPathStrip(x, 0, x, 12, 0.56, 0.036);
    }
    for (let y = 0; y <= 12; y += 2) {
      addPathStrip(0, y, 8.2, y, 0.52, 0.044);
    }
    addPathStrip(9.0, 0.2, 9.0, 13.6, 0.94, 0.048);
    addPathStrip(9.0, 3.8, 14.2, 3.8, 0.85, 0.04);
    addPathStrip(12.0, 0.6, 12.0, 3.8, 0.72, 0.036);
    addPathStrip(9.0, 10.0, 10.7, 10.0, 0.72, 0.04);
    addPathStrip(9.0, 13.8, 14.0, 13.8, 0.72, 0.04);
    addPathStrip(14.0, 13.3, 14.0, 14.0, 0.65, 0.036);
  }

  private buildFences() {
    const woodMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.wood,
        color: 0xb98253,
        roughness: 0.84,
      })
    );
    const darkWoodMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x673f20,
        roughness: 0.9,
      })
    );

    const postGeo = this.trackGeo(new THREE.BoxGeometry(0.14, 0.84, 0.14));
    const capGeo = this.trackGeo(new THREE.BoxGeometry(0.19, 0.08, 0.19));

    const addPost = (x: number, z: number) => {
      const p = new THREE.Mesh(postGeo, woodMat);
      p.position.set(x, 0.42, z);
      p.castShadow = true;
      p.receiveShadow = true;
      this.group.add(p);

      const cap = new THREE.Mesh(capGeo, darkWoodMat);
      cap.position.set(x, 0.86, z);
      cap.castShadow = true;
      this.group.add(cap);
    };

    const addFenceSegment = (gx0: number, gy0: number, gx1: number, gy1: number) => {
      const a = gridToWorld(gx0, gy0);
      const b = gridToWorld(gx1, gy1);
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const yaw = Math.atan2(b.x - a.x, b.z - a.z);

      addPost(a.x, a.z);
      const railGeo = this.trackGeo(new THREE.BoxGeometry(0.08, 0.1, len));
      for (const ry of [0.28, 0.58]) {
        const rail = new THREE.Mesh(railGeo, woodMat);
        rail.position.set((a.x + b.x) / 2, ry, (a.z + b.z) / 2);
        rail.rotation.y = yaw;
        rail.castShadow = true;
        rail.receiveShadow = true;
        this.group.add(rail);
      }
    };

    for (let x = FARM_PEN.left; x < FARM_PEN.right; x++) {
      addFenceSegment(x, FARM_PEN.top, x + 1, FARM_PEN.top);
      if (Math.abs(x + 0.5 - FARM_PEN.southGateX) > 0.15) {
        addFenceSegment(x, FARM_PEN.bottom, x + 1, FARM_PEN.bottom);
      }
    }
    for (let y = FARM_PEN.top; y < FARM_PEN.bottom; y++) {
      addFenceSegment(FARM_PEN.right, y, FARM_PEN.right, y + 1);
      if (Math.abs(y + 0.5 - FARM_PEN.westGateY) > 0.15) {
        addFenceSegment(FARM_PEN.left, y, FARM_PEN.left, y + 1);
      }
    }
    addPost(gridToWorld(FARM_PEN.right, FARM_PEN.top).x, gridToWorld(FARM_PEN.right, FARM_PEN.top).z);
    addPost(gridToWorld(FARM_PEN.right, FARM_PEN.bottom).x, gridToWorld(FARM_PEN.right, FARM_PEN.bottom).z);

    // Crisp white garden picket fences on west & south garden borders
    const picketMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf0e7d5, roughness: 0.74 }));
    const pRailGeo = this.trackGeo(new THREE.BoxGeometry(0.06, 0.06, 1.35));
    const slatGeo = this.trackGeo(new THREE.BoxGeometry(0.08, 0.5, 0.11));
    for (let y = 0; y < 13; y++) {
      const a = gridToWorld(-0.75, y);
      const b = gridToWorld(-0.75, y + 1);
      const rail = new THREE.Mesh(pRailGeo, picketMat);
      rail.position.set(a.x, 0.25, (a.z + b.z) / 2);
      rail.castShadow = true;
      this.group.add(rail);
      for (let s = 0; s < 3; s++) {
        const slat = new THREE.Mesh(slatGeo, picketMat);
        slat.position.set(a.x, 0.27, a.z + s * 0.44);
        slat.castShadow = true;
        this.group.add(slat);
      }
    }
  }

  private buildTreesAndHedges() {
    const trunkMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x6d4326, roughness: 0.9 }));

    const addTree = (gx: number, gy: number, scale: number, conifer: boolean, phase: number) => {
      const pos = gridToWorld(gx, gy);
      const tg = new THREE.Group();
      tg.position.set(pos.x, 0, pos.z);

      const trunk = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.14 * scale, 0.27 * scale, 1.55 * scale, 14)),
        trunkMat
      );
      trunk.position.y = 0.76 * scale;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      tg.add(trunk);

      const foliageMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: conifer ? 0x358249 : 0x5cc24c,
          roughness: 0.78,
        })
      );

      if (conifer) {
        for (let tier = 0; tier < 4; tier++) {
          const r = (1.14 - tier * 0.21) * scale;
          const h = (1.3 - tier * 0.14) * scale;
          const cone = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(r, h, 12)), foliageMat);
          cone.position.y = (1.52 + tier * 0.66) * scale;
          cone.castShadow = true;
          cone.receiveShadow = true;
          tg.add(cone);
        }
        this.treeCanopies.push({ mat: foliageMat, isConifer: true });
      } else {
        const puffs: [number, number, number, number][] = [
          [0, 2.08, 0, 0.98],
          [-0.5, 1.76, 0.28, 0.7],
          [0.52, 1.8, -0.22, 0.74],
          [0.14, 2.44, 0.26, 0.66],
          [-0.24, 2.34, -0.32, 0.6],
          [0.42, 2.15, 0.34, 0.58],
        ];
        for (const [ox, oy, oz, r] of puffs) {
          const sphere = new THREE.Mesh(
            this.trackGeo(new THREE.IcosahedronGeometry(r * scale, 2)),
            foliageMat
          );
          sphere.position.set(ox * scale, oy * scale, oz * scale);
          sphere.castShadow = true;
          sphere.receiveShadow = true;
          tg.add(sphere);
        }
        this.treeCanopies.push({ mat: foliageMat, isConifer: false });
      }

      this.group.add(tg);
      this.treeGroups.push({ group: tg, phase });
    };

    const treeSpots: [number, number, number, boolean][] = [
      [-0.85, -0.8, 1.22, false],
      [1.8, -1.3, 1.1, true],
      [5.5, -1.35, 1.28, false],
      [9.8, -1.25, 1.2, false],
      [13.8, -1.3, 1.15, true],
      [17.5, -0.5, 1.22, false],
      [17.8, 3.2, 1.18, true],
      [17.9, 5.2, 1.12, false],
      [17.9, 13.8, 1.15, true],
      [17.1, 14.3, 1.12, false],
      [12.4, 14.2, 1.05, true],
      [7.2, 14.0, 1.2, false],
      [3.0, 14.1, 1.15, true],
      [-0.8, 14.0, 1.15, false],
      [-1.0, 10.2, 1.1, true],
      [-1.1, 6.2, 1.18, false],
      [-1.0, 2.4, 1.12, true],
      [9.9, 1.8, 0.95, false],
      [13.4, -0.2, 1.05, false],
    ];
    treeSpots.forEach(([gx, gy, sc, conf], i) => addTree(gx, gy, sc, conf, i * 0.7));

    // Detailed flowerbeds at tend_flowers idle station (-0.55, 6.2)
    const hedgeMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x458b3c, roughness: 0.88 }));
    const flowerPinkMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.55 }));
    const flowerGoldMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 }));

    const flowerBedPos = gridToWorld(-0.55, 6.2);
    const bedWood = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.98, 0.24, 2.25)),
      this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.85 }))
    );
    bedWood.position.set(flowerBedPos.x, 0.12, flowerBedPos.z);
    bedWood.castShadow = true;
    bedWood.receiveShadow = true;
    this.group.add(bedWood);

    for (let f = 0; f < 10; f++) {
      const bush = new THREE.Mesh(this.trackGeo(new THREE.IcosahedronGeometry(0.21, 1)), hedgeMat);
      bush.position.set(
        flowerBedPos.x + ((f % 2) - 0.5) * 0.32,
        0.28,
        flowerBedPos.z - 0.82 + Math.floor(f / 2) * 0.4
      );
      this.group.add(bush);
      const blossom = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(0.085, 8, 6)),
        f % 2 === 0 ? flowerPinkMat : flowerGoldMat
      );
      blossom.position.set(bush.position.x, 0.45, bush.position.z);
      this.group.add(blossom);
    }
  }

  private buildFarmProps() {
    const hayMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.straw, roughness: 0.92 }));
    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.85 }));
    const barrelMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x7c4a24, roughness: 0.82 }));
    const ironMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.5 }));
    const stoneMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x868c82, roughness: 0.92 }));

    // Stacked golden hay bales outside Barn
    const baleGeo = this.trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.55, 12));
    baleGeo.rotateZ(Math.PI / 2);
    const hayPos = gridToWorld(15.2, 9.85);
    const b1 = new THREE.Mesh(baleGeo, hayMat);
    b1.position.set(hayPos.x - 0.3, 0.32, hayPos.z);
    b1.castShadow = true;
    const b2 = new THREE.Mesh(baleGeo, hayMat);
    b2.position.set(hayPos.x + 0.3, 0.32, hayPos.z);
    b2.castShadow = true;
    const b3 = new THREE.Mesh(baleGeo, hayMat);
    b3.position.set(hayPos.x, 0.84, hayPos.z);
    b3.castShadow = true;
    this.group.add(b1, b2, b3);

    // Oak rainwater barrel beside Warehouse
    const barrelPos = gridToWorld(9.9, 2.7);
    const barrel = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.28, 0.25, 0.72, 12)), barrelMat);
    barrel.position.set(barrelPos.x, 0.36, barrelPos.z);
    barrel.castShadow = true;
    const hoop = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.275, 0.025, 6, 14)), ironMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.set(barrelPos.x, 0.52, barrelPos.z);
    this.group.add(barrel, hoop);

    // Wooden farm wheelbarrow near South-East garden promenade
    const wbPos = gridToWorld(8.6, 11.4);
    const wb = new THREE.Group();
    wb.position.set(wbPos.x, 0, wbPos.z);
    wb.rotation.y = 0.55;
    const tray = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.55, 0.28, 0.72)), woodMat);
    tray.position.set(0, 0.38, 0);
    tray.castShadow = true;
    const wheel = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 12)), ironMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, 0.18, 0.42);
    const h1 = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.05, 0.05, 0.65)), woodMat);
    h1.position.set(-0.2, 0.34, -0.35);
    const h2 = h1.clone();
    h2.position.x = 0.2;
    wb.add(tray, wheel, h1, h2);
    this.group.add(wb);

    // Crossroads wooden signpost at (8.9, 6.8)
    const signPos = gridToWorld(8.9, 6.8);
    const signGroup = new THREE.Group();
    signGroup.position.set(signPos.x, 0, signPos.z);
    const signPole = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 1.35, 8)), barrelMat);
    signPole.position.y = 0.675;
    signPole.castShadow = true;
    const arm1 = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.62, 0.16, 0.05)), woodMat);
    arm1.position.set(-0.18, 1.18, 0);
    const arm2 = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.58, 0.16, 0.05)), woodMat);
    arm2.position.set(0.18, 0.96, 0.03);
    arm2.rotation.y = -0.35;
    signGroup.add(signPole, arm1, arm2);
    this.group.add(signGroup);

    // Decorative natural boulders
    for (const [gx, gy, sc] of [
      [-1.1, 13.6, 0.5],
      [17.9, 13.8, 0.55],
      [9.8, 6.1, 0.36],
    ] as const) {
      const p = gridToWorld(gx, gy);
      const rock = new THREE.Mesh(this.trackGeo(new THREE.DodecahedronGeometry(sc, 1)), stoneMat);
      rock.position.set(p.x, sc * 0.45, p.z);
      rock.scale.set(1.2, 0.72, 1.0);
      rock.castShadow = true;
      rock.receiveShadow = true;
      this.group.add(rock);
    }
  }

  private patchWindShader(mat: THREE.MeshStandardMaterial) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.grassUniforms.uTime;
      shader.uniforms.uWind = this.grassUniforms.uWind;
      shader.vertexShader =
        `uniform float uTime;\nuniform float uWind;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          #ifdef USE_INSTANCING
            vec4 wInst = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
            float bend = clamp(position.y / 0.28, 0.0, 1.0);
            float wave = sin(uTime * 2.2 + wInst.x * 0.55 + wInst.z * 0.42) * 0.095 * uWind;
            transformed.x += wave * bend * bend;
            transformed.z += wave * 0.5 * bend * bend;
          #endif
          `
        );
    };
  }

  private buildInstancedGrassAndFlowers() {
    const bladeA = new THREE.ConeGeometry(0.048, 0.3, 4);
    bladeA.translate(0, 0.15, 0);
    const bladeB = new THREE.ConeGeometry(0.042, 0.26, 4);
    bladeB.rotateZ(0.28);
    bladeB.translate(0.045, 0.13, 0.02);
    const bladeC = new THREE.ConeGeometry(0.042, 0.23, 4);
    bladeC.rotateZ(-0.26);
    bladeC.translate(-0.045, 0.115, -0.02);
    this.disposableGeos.push(bladeA, bladeB, bladeC);

    const mergedGeo = new THREE.BufferGeometry();
    const parts = [bladeA.toNonIndexed(), bladeB.toNonIndexed(), bladeC.toNonIndexed()];
    parts.forEach((g) => this.disposableGeos.push(g));
    const totalVerts = parts.reduce((s, g) => s + g.attributes.position.count, 0);
    const posArr = new Float32Array(totalVerts * 3);
    const normArr = new Float32Array(totalVerts * 3);
    let offset = 0;
    for (const part of parts) {
      posArr.set(part.attributes.position.array as Float32Array, offset);
      normArr.set(part.attributes.normal.array as Float32Array, offset);
      offset += part.attributes.position.count * 3;
    }
    mergedGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    mergedGeo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    this.disposableGeos.push(mergedGeo);

    const grassMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5eb344,
        roughness: 0.85,
      })
    );
    this.patchWindShader(grassMat);

    const candidates: { x: number; z: number; scale: number; rot: number }[] = [];
    for (let i = 0; i < 2400 && candidates.length < 980; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 19341.123;
      const rx = (s1 - Math.floor(s1)) * 2 - 1;
      const rz = (s2 - Math.floor(s2)) * 2 - 1;
      const wx = rx * 17.5;
      const wz = rz * 14.5;

      const gx = wx / TILE_SIZE + 8.5;
      const gy = wz / TILE_SIZE + 7.0;
      const inGardenRect = gx >= -0.35 && gx <= 9.5 && gy >= -0.35 && gy <= 12.6;
      const inPenRect =
        gx >= FARM_PEN.left - 0.3 &&
        gx <= FARM_PEN.right + 0.3 &&
        gy >= FARM_PEN.top - 0.3 &&
        gy <= FARM_PEN.bottom + 0.3;
      const inBuildings = gx >= 9.6 && gx <= 15.5 && gy >= -0.3 && gy <= 4.4;
      const inRiverOrPromenade = wz <= -11.75 && wz >= -21.45;
      const inSouthCorridor = wz >= 10.8 && wz <= 17.6;
      const inEastCorridor = wx >= 13.95 && wx <= 19.3;
      const inWestCorridor = wx <= -13.65 && wx >= -19.0;
      if (inGardenRect || inPenRect || inBuildings || inRiverOrPromenade || inSouthCorridor || inEastCorridor || inWestCorridor) continue;
      candidates.push({ x: wx, z: wz, scale: 0.85 + (i % 7) * 0.1, rot: (i * 1.1) % (Math.PI * 2) });
    }

    const cutSpot = gridToWorld(9.2, 13.0);
    for (let k = 0; k < 30; k++) {
      const ang = (k / 30) * Math.PI * 2;
      const rad = 0.24 + (k % 3) * 0.22;
      candidates.push({
        x: cutSpot.x + Math.cos(ang) * rad,
        z: cutSpot.z + Math.sin(ang) * rad,
        scale: 1.16,
        rot: ang,
      });
    }

    const inst = new THREE.InstancedMesh(mergedGeo, grassMat, candidates.length);
    inst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    candidates.forEach((c, i) => {
      dummy.position.set(c.x, 0, c.z);
      dummy.rotation.set(0, c.rot, 0);
      dummy.scale.setScalar(c.scale);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    this.group.add(inst);

    const flowerGeo = this.trackGeo(new THREE.DodecahedronGeometry(0.085, 0));
    flowerGeo.translate(0, 0.26, 0);
    const flowerMat = this.trackMat(new THREE.MeshStandardMaterial({ roughness: 0.6 }));
    this.patchWindShader(flowerMat);

    const flowerPalette = [0xfef08a, 0xffffff, 0xf9a8d4, 0x93c5fd];
    const flowerCount = Math.min(180, candidates.length);
    const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
    const colorTmp = new THREE.Color();
    for (let i = 0; i < flowerCount; i++) {
      const c = candidates[i * Math.floor(candidates.length / flowerCount)];
      dummy.position.set(c.x, 0, c.z);
      dummy.rotation.set(0, c.rot, 0);
      dummy.scale.setScalar(0.95);
      dummy.updateMatrix();
      flowers.setMatrixAt(i, dummy.matrix);
      flowers.setColorAt(i, colorTmp.setHex(flowerPalette[i % flowerPalette.length]));
    }
    flowers.instanceMatrix.needsUpdate = true;
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    this.group.add(flowers);

    return { grassMat, flowerMat };
  }

  private buildBarn() {
    const pos = gridToWorld(FARM_PEN.barn.x, FARM_PEN.barn.y);
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);

    const stoneMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.cobble, roughness: 0.9 }));
    const wallMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.barnSiding, roughness: 0.78 }));
    const trimMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf8f3e6, roughness: 0.7 }));
    const roofMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.roofTile, roughness: 0.76 }));
    const ironMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.6 }));

    const plinth = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.75, 0.25, 2.35)), stoneMat);
    plinth.position.y = 0.125;
    plinth.receiveShadow = true;
    g.add(plinth);

    const body = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.6, 1.85, 2.2)), wallMat);
    body.position.y = 1.15;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const roof = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(2.1, 1.2, 4)), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.65;
    roof.castShadow = true;
    g.add(roof);

    // Double doors with white X cross-bracing
    const door = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.18, 1.35, 0.1)), trimMat);
    door.position.set(-0.2, 0.92, 1.11);
    g.add(door);

    const loftGlowMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: new THREE.Color(0xffb444),
        emissiveIntensity: 0,
      })
    );
    this.lanternGlowMats.push(loftGlowMat);
    const loftWin = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.45, 0.42, 0.08)), loftGlowMat);
    loftWin.position.set(-0.2, 1.82, 1.12);
    g.add(loftWin);

    // Rotating roof weathervane
    const vaneGroup = new THREE.Group();
    vaneGroup.position.set(0, 3.25, 0);
    const mast = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 6)), ironMat);
    mast.position.y = 0.2;
    const arrow = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.55, 0.06, 0.04)), ironMat);
    arrow.position.y = 0.4;
    vaneGroup.add(mast, arrow);
    g.add(vaneGroup);
    this.weatherVaneGroup = vaneGroup;

    this.addLanternCore(g, -0.2, 1.68, 1.26, false);
    this.addGroundLightPool(g, -0.2, 1.55, 3.3);
    tagHit(g, { type: 'pen' });
    this.group.add(g);
  }

  private buildWarehouse() {
    const pos = gridToWorld(11, 2);
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);

    const stoneMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.cobble, roughness: 0.9 }));
    const wallMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.8 }));
    const roofMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x3b6e52, roughness: 0.74 }));
    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.85 }));
    const winMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: new THREE.Color(0xffb444),
        emissiveIntensity: 0,
      })
    );
    this.lanternGlowMats.push(winMat);

    const base = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.45, 0.35, 2.15)), stoneMat);
    base.position.y = 0.175;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    const body = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.25, 1.5, 1.95)), wallMat);
    body.position.y = 1.1;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const win = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.55, 0.48, 0.08)), winMat);
    win.position.set(-0.55, 1.2, 0.98);
    g.add(win);

    const roof = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.12, 1.9, 1.05, 4)), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.36;
    roof.castShadow = true;
    g.add(roof);

    const crate = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.45, 0.45, 0.45)), woodMat);
    crate.position.set(-0.75, 0.42, 1.18);
    crate.castShadow = true;
    g.add(crate);

    this.addLanternCore(g, 0.55, 1.54, 1.14, false);
    this.addGroundLightPool(g, 0.55, 1.35, 3.0);
    tagHit(g, { type: 'warehouse' });
    this.group.add(g);
  }

  private buildStore() {
    const pos = gridToWorld(14, 2);
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);

    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.82 }));
    const awningRed = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xd94e34, roughness: 0.66 }));
    const awningCream = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 }));
    const basketMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xc29356, roughness: 0.88 }));
    const orangeMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }));

    const counter = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.35, 0.9, 1.5)), woodMat);
    counter.position.y = 0.45;
    counter.castShadow = true;
    counter.receiveShadow = true;
    g.add(counter);

    for (const px of [-1.02, 1.02]) {
      for (const pz of [-0.6, 0.6]) {
        const post = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 1.88, 8)), woodMat);
        post.position.set(px, 0.94, pz);
        post.castShadow = true;
        g.add(post);
      }
    }

    for (let s = 0; s < 5; s++) {
      const strip = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.49, 0.1, 1.85)),
        s % 2 === 0 ? awningRed : awningCream
      );
      strip.position.set(-0.98 + s * 0.49, 1.92, 0.08);
      strip.rotation.x = 0.22;
      strip.castShadow = true;
      g.add(strip);
    }

    // Produce baskets on shop counter
    for (const bx of [-0.55, 0.45]) {
      const b = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.24, 0.18, 0.22, 10)), basketMat);
      b.position.set(bx, 1.0, 0.25);
      g.add(b);
      const fruit = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.14, 8, 8)), orangeMat);
      fruit.position.set(bx, 1.12, 0.25);
      g.add(fruit);
    }

    this.addLanternCore(g, 0, 1.72, 0.9, false);
    this.addGroundLightPool(g, 0, 1.2, 2.7);
    tagHit(g, { type: 'store' });
    this.group.add(g);
  }

  private buildRestPavilion() {
    const pos = gridToWorld(FARM_ANCHORS.rest.x, FARM_ANCHORS.rest.y);
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);

    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.85 }));
    const roofMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.roofTile, roughness: 0.78 }));

    const floor = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(1.48, 1.58, 0.14, 8)),
      this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.cobble, roughness: 0.9 }))
    );
    floor.position.y = 0.07;
    floor.receiveShadow = true;
    g.add(floor);

    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const post = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 1.85, 8)), woodMat);
      post.position.set(Math.cos(ang) * 1.1, 0.95, Math.sin(ang) * 1.1);
      post.castShadow = true;
      g.add(post);
    }

    const roof = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(1.8, 0.88, 8)), roofMat);
    roof.position.y = 2.24;
    roof.castShadow = true;
    g.add(roof);

    // Crafted wooden bench at rest_breeze station { x: 12.0, y: 0.35 }
    const benchWorld = gridToWorld(12.0, 0.35);
    const bench = new THREE.Group();
    bench.position.set(benchWorld.x - pos.x, 0.14, benchWorld.z - pos.z);
    const seat = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.18, 0.09, 0.44)), woodMat);
    seat.position.y = 0.34;
    seat.castShadow = true;
    bench.add(seat);
    const back = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.18, 0.38, 0.07)), woodMat);
    back.position.set(0, 0.56, -0.18);
    back.rotation.x = -0.14;
    bench.add(back);
    for (const lx of [-0.46, 0.46]) {
      const leg = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.1, 0.34, 0.36)), woodMat);
      leg.position.set(lx, 0.17, 0);
      bench.add(leg);
    }
    g.add(bench);

    this.addLanternCore(g, 0, 1.8, 0, false);
    this.addGroundLightPool(g, 0, 0, 2.8);
    tagHit(g, { type: 'worker' });
    this.group.add(g);
  }

  private buildWell() {
    const pos = gridToWorld(9, 5);
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);

    const stoneMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.cobble, roughness: 0.9 }));
    const waterMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.12, metalness: 0.15 })
    );
    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.85 }));

    const rim = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.68, 0.74, 0.66, 16, 1, true)), stoneMat);
    rim.position.y = 0.33;
    rim.castShadow = true;
    g.add(rim);

    const capRing = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.64, 0.08, 8, 18)), stoneMat);
    capRing.rotation.x = Math.PI / 2;
    capRing.position.y = 0.66;
    g.add(capRing);

    const water = new THREE.Mesh(this.trackGeo(new THREE.CircleGeometry(0.6, 16)), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.48;
    g.add(water);

    for (const sx of [-0.56, 0.56]) {
      const post = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.09, 0.98, 0.09)), woodMat);
      post.position.set(sx, 1.06, 0);
      post.castShadow = true;
      g.add(post);
    }
    const roof = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.98, 0.56, 4)), woodMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 1.74;
    roof.castShadow = true;
    g.add(roof);

    // Swinging hanging bucket inside well canopy
    const bucketGroup = new THREE.Group();
    bucketGroup.position.set(0, 1.42, 0);
    const rope = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6)),
      this.trackMat(new THREE.MeshStandardMaterial({ color: 0xd6b57c }))
    );
    rope.position.y = -0.22;
    const bucket = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.14, 0.11, 0.22, 10)), woodMat);
    bucket.position.y = -0.48;
    bucketGroup.add(rope, bucket);
    g.add(bucketGroup);
    this.wellBucketGroup = bucketGroup;

    tagHit(g, { type: 'upgrades' });
    this.group.add(g);
  }

  private buildEggCart() {
    const pos = gridToWorld(16, 6);
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);

    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.85 }));
    const basketMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xc29356, roughness: 0.9 }));
    const eggMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 }));

    const bed = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.32, 0.14, 0.92)), woodMat);
    bed.position.y = 0.42;
    bed.castShadow = true;
    g.add(bed);

    for (const wx of [-0.42, 0.42]) {
      for (const wz of [-0.52, 0.52]) {
        const wheel = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 14)), woodMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.28, wz);
        wheel.castShadow = true;
        g.add(wheel);
      }
    }

    const basket = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.32, 0.24, 0.3, 12)), basketMat);
    basket.position.set(0, 0.62, 0);
    g.add(basket);
    for (let e = 0; e < 5; e++) {
      const egg = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.085, 8, 8)), eggMat);
      egg.scale.set(1, 1.32, 1);
      egg.position.set(((e % 2) - 0.5) * 0.18, 0.78 + (e === 4 ? 0.08 : 0), (Math.floor(e / 2) - 0.5) * 0.18);
      g.add(egg);
    }

    tagHit(g, { type: 'eggs' });
    this.group.add(g);
  }

  private buildTrough(): { feedPile: THREE.Mesh; worldPos: THREE.Vector3 } {
    const pos = gridToWorld(FARM_ANCHORS.trough.x, FARM_ANCHORS.trough.y);
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);

    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, color: 0x9c6537, roughness: 0.85 }));
    const darkMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x4b2e16, roughness: 0.9 }));
    const ironMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.5 }));
    const feedMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.feedGrain, roughness: 0.84 }));

    // X-shaped wooden trestle legs
    for (const lz of [-0.62, 0.62]) {
      const legA = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.1, 0.48, 0.1)), woodMat);
      legA.position.set(-0.34, 0.22, lz);
      legA.rotation.z = -0.3;
      const legB = legA.clone();
      legB.position.x = 0.34;
      legB.rotation.z = 0.3;
      g.add(legA, legB);
    }

    const basin = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.18, 0.38, 1.68)), woodMat);
    basin.position.y = 0.34;
    basin.castShadow = true;
    basin.receiveShadow = true;
    g.add(basin);

    // Iron end reinforcement straps
    for (const sz of [-0.82, 0.82]) {
      const strap = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.22, 0.08, 0.06)), ironMat);
      strap.position.set(0, 0.45, sz);
      g.add(strap);
    }

    const inner = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.94, 0.12, 1.44)), darkMat);
    inner.position.y = 0.48;
    g.add(inner);

    const feedPile = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.88, 0.24, 1.38)), feedMat);
    feedPile.position.y = 0.56;
    feedPile.castShadow = true;
    g.add(feedPile);

    tagHit(g, { type: 'trough' });
    this.group.add(g);

    return {
      feedPile,
      worldPos: new THREE.Vector3(pos.x, 1.38, pos.z),
    };
  }

  private buildRiver() {
    const riverZ = -15.45;
    const waterGeo = this.trackGeo(new THREE.PlaneGeometry(96, 5.2));
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.riverWater,
        color: 0xffffff,
        roughness: 0.16,
        metalness: 0.16,
        transparent: true,
        opacity: 0.92,
      })
    );
    this.riverWaterMat = waterMat;
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.set(0, -0.2, riverZ);
    water.receiveShadow = true;
    this.group.add(water);

    // Gentle sandy/pebble riverbank strips along south & north edges
    const bankMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc2ab82,
        roughness: 0.95,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    for (const bz of [-12.35, -18.55]) {
      const bankGeo = this.trackGeo(new THREE.PlaneGeometry(84, 0.85));
      bankGeo.rotateX(-Math.PI / 2);
      const bank = new THREE.Mesh(bankGeo, bankMat);
      bank.position.set(0, 0.018, bz);
      bank.receiveShadow = true;
      this.group.add(bank);
    }

    // Subtle shoreline foam ribbons
    for (const fz of [-12.82, -18.08]) {
      const foamMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xe0f7ff,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
        })
      );
      this.riverFoamMats.push(foamMat);
      const foamGeo = this.trackGeo(new THREE.PlaneGeometry(84, 0.24));
      foamGeo.rotateX(-Math.PI / 2);
      const foam = new THREE.Mesh(foamGeo, foamMat);
      foam.position.set(0, -0.175, fz);
      this.group.add(foam);
    }

    // Riverbank stones, cattail reeds & floating water lilies
    const stoneMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x787d76, roughness: 0.9 }));
    const reedStemMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.85 }));
    const reedHeadMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 }));
    const lilyMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 }));

    for (let i = 0; i < 16; i++) {
      const rx = -20 + i * 2.55 + (i % 3) * 0.4;
      const rz = i % 2 === 0 ? -12.4 : -18.4;
      const sc = 0.28 + (i % 3) * 0.14;
      const rock = new THREE.Mesh(this.trackGeo(new THREE.DodecahedronGeometry(sc, 1)), stoneMat);
      rock.position.set(rx, sc * 0.32, rz);
      rock.scale.set(1.25, 0.65, 1.0);
      rock.castShadow = true;
      this.group.add(rock);

      if (i % 2 === 0) {
        for (let r = 0; r < 3; r++) {
          const stem = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.02, 0.025, 0.68, 5)), reedStemMat);
          stem.position.set(rx + 0.35 + r * 0.12, 0.32, -12.6 + r * 0.08);
          stem.rotation.z = (r - 1) * 0.12;
          this.group.add(stem);
          if (r === 1) {
            const head = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.16, 6)), reedHeadMat);
            head.position.set(stem.position.x, 0.58, stem.position.z);
            this.group.add(head);
          }
        }
      }
    }

    for (const [lx, lz] of [[-9.5, -14.2], [-3.2, -16.1], [2.4, -13.9], [7.8, -16.4], [11.6, -14.6]] as const) {
      const pad = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 12)), lilyMat);
      pad.position.set(lx, -0.17, lz);
      this.group.add(pad);
    }

    // Small wooden riverside fishing pier behind the Rest Pavilion
    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.86 }));
    const pier = new THREE.Group();
    pier.position.set(4.7, 0, -12.5);
    const deck = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.75, 0.12, 2.2)), woodMat);
    deck.position.set(0, 0.14, -0.6);
    deck.castShadow = true;
    deck.receiveShadow = true;
    pier.add(deck);
    for (const px of [-0.72, 0.72]) {
      for (const pz of [0.25, -1.45]) {
        const post = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.07, 0.08, 0.85, 8)), woodMat);
        post.position.set(px, 0.02, pz);
        pier.add(post);
      }
    }
    this.group.add(pier);

    // Timber road bridge carrying the East Road across the flowing river at x = 17.1
    const bridge = new THREE.Group();
    bridge.position.set(17.1, 0, riverZ);
    const bridgeDeck = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.3, 0.22, 6.2)), woodMat);
    bridgeDeck.position.y = 0.08;
    bridgeDeck.castShadow = true;
    bridgeDeck.receiveShadow = true;
    bridge.add(bridgeDeck);
    for (const rx of [-1.52, 1.52]) {
      const rail = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.12, 0.14, 6.2)), woodMat);
      rail.position.set(rx, 0.62, 0);
      bridge.add(rail);
      for (let pz = -2.6; pz <= 2.61; pz += 1.3) {
        const post = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.14, 0.65, 0.14)), woodMat);
        post.position.set(rx, 0.36, pz);
        post.castShadow = true;
        bridge.add(post);
      }
    }
    this.group.add(bridge);
  }

  private buildVehicleMesh(
    bodyColor: number,
    cabinColor: number,
    kind: 'military_truck' | 'farm_pickup' | 'delivery_van'
  ): {
    group: THREE.Group;
    wheels: THREE.Mesh[];
    headlightMats: THREE.MeshStandardMaterial[];
    taillightMats: THREE.MeshStandardMaterial[];
  } {
    const g = new THREE.Group();
    const wheels: THREE.Mesh[] = [];
    const headlightMats: THREE.MeshStandardMaterial[] = [];
    const taillightMats: THREE.MeshStandardMaterial[] = [];

    const bodyMat = this.trackMat(new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.55, metalness: 0.15 }));
    const cabinMat = this.trackMat(new THREE.MeshStandardMaterial({ color: cabinColor, roughness: 0.65 }));
    const glassMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.15, metalness: 0.35 }));
    const tireMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 }));
    const rimMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.5 }));
    const bumperMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6, metalness: 0.4 }));
    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.85 }));

    const hlMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: new THREE.Color(0xfef08a),
        emissiveIntensity: 0.15,
      })
    );
    const tlMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: new THREE.Color(0xdc2626),
        emissiveIntensity: 0.15,
      })
    );
    headlightMats.push(hlMat);
    taillightMats.push(tlMat);

    // Wheels (local forward = +Z)
    const wheelGeo = this.trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 12));
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = this.trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.19, 8));
    rimGeo.rotateZ(Math.PI / 2);

    const zFront = kind === 'delivery_van' ? 0.68 : 0.82;
    const zRear = kind === 'delivery_van' ? -0.68 : -0.78;
    for (const wx of [-0.52, 0.52]) {
      for (const wz of [zFront, zRear]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.24, wz);
        w.castShadow = true;
        const rim = new THREE.Mesh(rimGeo, rimMat);
        w.add(rim);
        g.add(w);
        wheels.push(w);
      }
    }

    // Chassis & Bumpers
    const chassisLen = kind === 'delivery_van' ? 2.1 : 2.45;
    const chassis = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.06, 0.22, chassisLen)), bumperMat);
    chassis.position.y = 0.34;
    chassis.castShadow = true;
    g.add(chassis);

    if (kind === 'military_truck') {
      const hood = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.98, 0.42, 0.55)), bodyMat);
      hood.position.set(0, 0.62, 0.88);
      hood.castShadow = true;
      const cab = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.02, 0.52, 0.68)), bodyMat);
      cab.position.set(0, 0.94, 0.42);
      cab.castShadow = true;
      const windshield = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.86, 0.28, 0.06)), glassMat);
      windshield.position.set(0, 0.98, 0.76);
      const tarp = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.06, 0.86, 1.28)), cabinMat);
      tarp.position.set(0, 0.88, -0.58);
      tarp.castShadow = true;
      g.add(hood, cab, windshield, tarp);
    } else if (kind === 'farm_pickup') {
      const hood = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.98, 0.36, 0.62)), bodyMat);
      hood.position.set(0, 0.6, 0.84);
      hood.castShadow = true;
      const cab = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.0, 0.48, 0.68)), cabinMat);
      cab.position.set(0, 0.88, 0.26);
      cab.castShadow = true;
      const windshield = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.86, 0.26, 0.06)), glassMat);
      windshield.position.set(0, 0.92, 0.61);
      const bed = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.02, 0.34, 1.1)), bodyMat);
      bed.position.set(0, 0.6, -0.64);
      bed.castShadow = true;
      const crate1 = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.42, 0.32, 0.42)), woodMat);
      crate1.position.set(-0.22, 0.86, -0.62);
      const crate2 = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.38, 0.28, 0.38)), woodMat);
      crate2.position.set(0.22, 0.84, -0.56);
      g.add(hood, cab, windshield, bed, crate1, crate2);
    } else {
      const vanBody = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.0, 0.82, 1.98)), bodyMat);
      vanBody.position.set(0, 0.82, -0.02);
      vanBody.castShadow = true;
      const stripe = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.03, 0.22, 1.92)), cabinMat);
      stripe.position.set(0, 0.66, -0.02);
      const windshield = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.84, 0.34, 0.06)), glassMat);
      windshield.position.set(0, 0.94, 0.97);
      g.add(vanBody, stripe, windshield);
    }

    const frontZ = chassisLen * 0.5 + 0.02;
    const backZ = -chassisLen * 0.5 - 0.02;
    const lampGeo = this.trackGeo(new THREE.BoxGeometry(0.16, 0.1, 0.06));
    for (const lx of [-0.34, 0.34]) {
      const hl = new THREE.Mesh(lampGeo, hlMat);
      hl.position.set(lx, 0.52, frontZ);
      const tl = new THREE.Mesh(lampGeo, tlMat);
      tl.position.set(lx, 0.5, backZ);
      g.add(hl, tl);
    }

    return { group: g, wheels, headlightMats, taillightMats };
  }

  private buildOuterRoadsAndTraffic() {
    const gravelMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x8d877a,
        roughness: 0.94,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const asphaltMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.asphaltRoad,
        roughness: 0.88,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );

    // 1. Wide South Main Road (x in [-48, 48], z = 14.2)
    const southShoulderGeo = this.trackGeo(new THREE.PlaneGeometry(96, 4.0));
    southShoulderGeo.rotateX(-Math.PI / 2);
    const southShoulder = new THREE.Mesh(southShoulderGeo, gravelMat);
    southShoulder.position.set(0, 0.032, 14.2);
    southShoulder.receiveShadow = true;
    this.group.add(southShoulder);

    const southRoadGeo = this.trackGeo(new THREE.PlaneGeometry(96, 3.2));
    southRoadGeo.rotateX(-Math.PI / 2);
    const southRoad = new THREE.Mesh(southRoadGeo, asphaltMat);
    southRoad.position.set(0, 0.056, 14.2);
    southRoad.receiveShadow = true;
    this.group.add(southRoad);

    // 2. East Connecting Avenue (x = 17.1), split cleanly around South Road (z in [12.2, 16.2]) to prevent Z-fighting
    for (const seg of [
      { cz: -4.9, len: 34.2 },
      { cz: 21.1, len: 9.8 },
    ]) {
      const eastShoulderGeo = this.trackGeo(new THREE.PlaneGeometry(seg.len, 3.8));
      eastShoulderGeo.rotateX(-Math.PI / 2);
      const eastShoulder = new THREE.Mesh(eastShoulderGeo, gravelMat);
      eastShoulder.rotation.y = Math.PI / 2;
      eastShoulder.position.set(17.1, 0.026, seg.cz);
      eastShoulder.receiveShadow = true;
      this.group.add(eastShoulder);

      const eastRoadGeo = this.trackGeo(new THREE.PlaneGeometry(seg.len, 3.0));
      eastRoadGeo.rotateX(-Math.PI / 2);
      const eastRoad = new THREE.Mesh(eastRoadGeo, asphaltMat);
      eastRoad.rotation.y = Math.PI / 2;
      eastRoad.position.set(17.1, 0.048, seg.cz);
      eastRoad.receiveShadow = true;
      this.group.add(eastRoad);
    }

    // Roadside white/red safety bollards along South Road
    const postMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 }));
    const tipMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 }));
    for (let x = -18; x <= 14; x += 6) {
      const bollard = new THREE.Group();
      bollard.position.set(x, 0, 12.1);
      const body = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 0.56, 8)), postMat);
      body.position.y = 0.28;
      body.castShadow = true;
      const tip = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.062, 0.062, 0.12, 8)), tipMat);
      tip.position.y = 0.5;
      bollard.add(body, tip);
      this.group.add(bollard);
    }

    // 3. Occasional passing 3D vehicles so the countryside road feels alive
    const armyTruck = this.buildVehicleMesh(0x4d6b3c, 0x6f7f50, 'military_truck');
    armyTruck.group.rotation.y = Math.PI / 2;
    this.group.add(armyTruck.group);
    this.vehicles.push({
      ...armyTruck,
      axis: 'x',
      fixedCoord: 15.05,
      dir: 1,
      pos: -14,
      minBound: -35,
      maxBound: 35,
      speed: 5.4,
      waitTimer: 1.5,
      minWait: 7,
      maxWait: 13,
      seed: 101,
    });

    const pickup = this.buildVehicleMesh(0xc24130, 0xfef3c7, 'farm_pickup');
    pickup.group.rotation.y = -Math.PI / 2;
    this.group.add(pickup.group);
    this.vehicles.push({
      ...pickup,
      axis: 'x',
      fixedCoord: 13.35,
      dir: -1,
      pos: 28,
      minBound: -35,
      maxBound: 35,
      speed: 6.2,
      waitTimer: 4.5,
      minWait: 6,
      maxWait: 12,
      seed: 202,
    });

    const van = this.buildVehicleMesh(0x2563eb, 0xf8fafc, 'delivery_van');
    van.group.rotation.y = 0;
    this.group.add(van.group);
    this.vehicles.push({
      ...van,
      axis: 'z',
      fixedCoord: 17.8,
      dir: 1,
      pos: -26,
      minBound: -26,
      maxBound: 26,
      speed: 5.8,
      waitTimer: 8.5,
      minWait: 8,
      maxWait: 15,
      seed: 303,
    });

    const westTruck = this.buildVehicleMesh(0xf59e0b, 0xfef3c7, 'farm_pickup');
    westTruck.group.rotation.y = Math.PI;
    this.group.add(westTruck.group);
    this.vehicles.push({
      ...westTruck,
      axis: 'z',
      fixedCoord: -16.8,
      dir: -1,
      pos: 25,
      minBound: -11.2,
      maxBound: 26,
      speed: 5.2,
      waitTimer: 3.0,
      minWait: 7,
      maxWait: 14,
      seed: 404,
    });
  }

  private buildWildlife() {
    const butterflyColors = [0xfde047, 0xf472b6, 0x38bdf8, 0xfb923c, 0xc084fc, 0xa3e635];
    const wingGeo = this.trackGeo(new THREE.PlaneGeometry(0.14, 0.11));
    wingGeo.translate(0.07, 0, 0);

    const gardenAnchors: [number, number][] = [
      [-0.5, 6.2],
      [2.0, 5.0],
      [6.0, 7.0],
      [4.0, 2.0],
      [4.0, 10.0],
      [11.5, 4.0],
    ];

    for (let i = 0; i < 6; i++) {
      const mat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: butterflyColors[i],
          side: THREE.DoubleSide,
        })
      );
      const group = new THREE.Group();
      const leftWing = new THREE.Mesh(wingGeo, mat);
      const rightWing = new THREE.Mesh(wingGeo, mat);
      rightWing.scale.x = -1;
      group.add(leftWing, rightWing);
      this.group.add(group);
      const c = gridToWorld(gardenAnchors[i][0], gardenAnchors[i][1]);
      this.butterflies.push({
        group,
        leftWing,
        rightWing,
        center: new THREE.Vector2(c.x, c.z),
        radius: 1.4 + (i % 3) * 0.45,
        speed: 0.7 + (i % 3) * 0.25,
        phase: i * 1.35,
      });
    }

    // Two distant circling birds high above the farm valley
    const birdMat = this.trackMat(
      new THREE.MeshBasicMaterial({ color: 0xf1f5f9, side: THREE.DoubleSide })
    );
    const bWingGeo = this.trackGeo(new THREE.PlaneGeometry(0.45, 0.14));
    bWingGeo.translate(0.22, 0, 0);
    for (let b = 0; b < 2; b++) {
      const bg = new THREE.Group();
      const lw = new THREE.Mesh(bWingGeo, birdMat);
      const rw = new THREE.Mesh(bWingGeo, birdMat);
      rw.scale.x = -1;
      bg.add(lw, rw);
      this.group.add(bg);
      this.soaringBirds.push({
        group: bg,
        leftWing: lw,
        rightWing: rw,
        radius: 13 + b * 4,
        speed: 0.24 - b * 0.04,
        phase: b * Math.PI,
        altitude: 11.5 + b * 2.2,
      });
    }
  }

  update(
    season: SeasonType,
    feedPercent: number,
    nightMix: number,
    windStrength: number,
    dt: number,
    nowSec: number,
    reducedMotion: boolean,
    isRain: boolean,
    _upgrades?: FarmUpgradesState
  ) {
    this.meadowMat.color.setHex(SEASON_GROUND_TINTS[season]);
    this.grassMat.color.setHex(SEASON_FOLIAGE_TINTS[season]);
    this.flowerMat.color.setHex(0xffffff);

    this.grassUniforms.uTime.value = reducedMotion ? 0 : nowSec;
    this.grassUniforms.uWind.value = windStrength;

    // Animated flowing river water & shoreline shimmer
    if (!reducedMotion) {
      this.textures.riverWater.offset.x = (this.textures.riverWater.offset.x + dt * 0.24) % 1;
    }
    if (this.riverWaterMat) {
      this.riverWaterMat.color.setRGB(
        THREE.MathUtils.lerp(1, 0.34, nightMix),
        THREE.MathUtils.lerp(1, 0.5, nightMix),
        THREE.MathUtils.lerp(1, 0.72, nightMix)
      );
    }
    for (const fm of this.riverFoamMats) {
      fm.opacity = THREE.MathUtils.lerp(0.36, 0.16, nightMix) + (reducedMotion ? 0 : Math.sin(nowSec * 2.4) * 0.05);
    }

    // Passing outer road traffic with night headlights + taillights
    const lightBoost = nightMix > 0.15 ? nightMix * 2.2 : 0.1;
    for (const v of this.vehicles) {
      if (reducedMotion) {
        v.group.visible = false;
        continue;
      }
      if (v.waitTimer > 0) {
        v.waitTimer -= dt;
        v.group.visible = false;
        continue;
      }
      v.group.visible = true;
      v.pos += v.dir * v.speed * dt;
      const outOfBounds = v.dir > 0 ? v.pos > v.maxBound : v.pos < v.minBound;
      if (outOfBounds) {
        v.pos = v.dir > 0 ? v.minBound : v.maxBound;
        v.seed = (Math.imul(v.seed, 1664525) + 1013904223) >>> 0;
        const r = v.seed / 4294967296;
        v.waitTimer = v.minWait + r * (v.maxWait - v.minWait);
        v.group.visible = false;
        continue;
      }

      const roadY = v.axis === 'z' && v.pos > -18.5 && v.pos < -12.3 ? 0.19 : 0.025;
      const rumble = Math.sin(nowSec * 16 + v.seed) * 0.01;
      if (v.axis === 'x') {
        v.group.position.set(v.pos, roadY + rumble, v.fixedCoord);
      } else {
        v.group.position.set(v.fixedCoord, roadY + rumble, v.pos);
      }

      const wheelSpin = v.speed * dt * 4.2;
      for (const w of v.wheels) w.rotation.x += wheelSpin;
      for (const hm of v.headlightMats) hm.emissiveIntensity = lightBoost;
      for (const tm of v.taillightMats) tm.emissiveIntensity = lightBoost * 0.85;
    }

    for (const c of this.treeCanopies) {
      if (c.isConifer) {
        c.mat.color.setHex(season === 'winter' ? 0x3f6e5f : 0x358249);
      } else {
        c.mat.color.setHex(
          season === 'spring'
            ? 0x6fd058
            : season === 'summer'
              ? 0x4bb846
              : season === 'autumn'
                ? 0xe38c2d
                : 0x6a9682
        );
      }
    }

    this.village.update(season, nightMix, windStrength, dt, nowSec, reducedMotion, isRain);

    if (!reducedMotion) {
      for (const tg of this.treeGroups) {
        tg.group.rotation.z = Math.sin(nowSec * 1.25 + tg.phase) * 0.025 * windStrength;
        tg.group.rotation.x = Math.cos(nowSec * 0.9 + tg.phase) * 0.015 * windStrength;
      }
      if (this.weatherVaneGroup) {
        this.weatherVaneGroup.rotation.y = Math.sin(nowSec * 0.45) * 0.55 + windStrength * 0.4;
      }
      if (this.wellBucketGroup) {
        this.wellBucketGroup.rotation.z = Math.sin(nowSec * 1.4) * 0.045 * windStrength;
      }
    }

    // Wildlife animation (butterflies in non-rain daytime; soaring birds always in non-rain day)
    const showButterflies = nightMix < 0.45 && !isRain && !reducedMotion;
    for (const b of this.butterflies) {
      b.group.visible = showButterflies;
      if (!showButterflies) continue;
      const t = nowSec * b.speed + b.phase;
      const nx = b.center.x + Math.sin(t) * b.radius;
      const nz = b.center.y + Math.sin(t * 2) * (b.radius * 0.55);
      const ny = 0.85 + Math.sin(t * 3.1) * 0.25;
      const dx = Math.cos(t) * b.radius * b.speed;
      const dz = Math.cos(t * 2) * b.radius * 1.1 * b.speed;
      b.group.position.set(nx, ny, nz);
      b.group.rotation.y = Math.atan2(dx, dz);
      const flap = Math.sin(nowSec * 18 + b.phase) * 0.9;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    const showBirds = nightMix < 0.5 && !isRain && !reducedMotion;
    for (const bird of this.soaringBirds) {
      bird.group.visible = showBirds;
      if (!showBirds) continue;
      const ang = nowSec * bird.speed + bird.phase;
      bird.group.position.set(
        Math.cos(ang) * bird.radius,
        bird.altitude + Math.sin(nowSec * 1.5 + bird.phase) * 0.4,
        Math.sin(ang) * bird.radius
      );
      bird.group.rotation.y = -ang;
      const wingAng = Math.sin(nowSec * 6.5 + bird.phase) * 0.45;
      bird.leftWing.rotation.z = wingAng;
      bird.rightWing.rotation.z = -wingAng;
    }

    // Trough grain mound height synced with % feed remaining
    const clampedFeed = Math.max(0, Math.min(100, feedPercent));
    if (clampedFeed <= 0.5) {
      this.feedPileMesh.visible = false;
    } else {
      this.feedPileMesh.visible = true;
      const ratio = clampedFeed / 100;
      this.feedPileMesh.scale.set(1, 0.2 + ratio * 0.95, 1);
      this.feedPileMesh.position.y = 0.48 + ratio * 0.1;
    }

    // Night warm lamp posts + building lanterns + additive ground light pools
    const glowStrength = nightMix * (reducedMotion ? 1.8 : 1.75 + Math.sin(nowSec * 4.5) * 0.14);
    for (const mat of this.lanternGlowMats) {
      mat.emissiveIntensity = glowStrength;
    }
    for (const { light, maxIntensity } of this.lanternLights) {
      light.intensity = nightMix * maxIntensity;
    }
    for (const poolMat of this.lightPoolMats) {
      poolMat.opacity = nightMix * 0.52;
    }
  }

  getBounds() {
    return FARM_THREE_BOUNDS;
  }

  dispose() {
    this.village.dispose();
    for (const g of this.disposableGeos) g.dispose();
    for (const m of this.disposableMats) m.dispose();
  }
}
