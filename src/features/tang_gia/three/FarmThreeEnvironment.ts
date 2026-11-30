import * as THREE from 'three';
import { FARM_ANCHORS, FARM_PEN } from '../farmWorldLayout';
import type { FarmUpgradesState, SeasonType } from '../farmTypes';
import { FARM_THREE_BOUNDS, gridToWorld, TILE_SIZE, type FarmThreeHitTarget } from './FarmThreeCoords';
import type { FarmThreeTextures } from './FarmThreeTextures';

const SEASON_GROUND_TINTS: Record<SeasonType, number> = {
  spring: 0xf4ffe8,
  summer: 0xffffff,
  autumn: 0xeed59d,
  winter: 0xd0e6df,
};

const SEASON_FOLIAGE_TINTS: Record<SeasonType, number> = {
  spring: 0x5ab84c,
  summer: 0x3b9637,
  autumn: 0xd98026,
  winter: 0x5b8272,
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

export class FarmThreeEnvironment {
  readonly group = new THREE.Group();
  readonly troughHudWorldPos: THREE.Vector3;

  private readonly meadowMat: THREE.MeshStandardMaterial;
  private readonly grassMat: THREE.MeshStandardMaterial;
  private readonly flowerMat: THREE.MeshStandardMaterial;
  private readonly grassUniforms = { uTime: { value: 0 }, uWind: { value: 0.9 } };

  private readonly treeCanopies: {
    mat: THREE.MeshStandardMaterial;
    isConifer: boolean;
  }[] = [];
  private readonly treeGroups: { group: THREE.Group; phase: number }[] = [];

  private readonly feedPileMesh: THREE.Mesh;
  private readonly lanternGlowMats: THREE.MeshStandardMaterial[] = [];
  private readonly lanternLights: { light: THREE.PointLight; maxIntensity: number }[] = [];
  private readonly lightPoolMats: THREE.MeshBasicMaterial[] = [];

  // Animated environment props & wildlife
  private weatherVaneGroup?: THREE.Group;
  private wellBucketGroup?: THREE.Group;
  private readonly butterflies: ButterflyAgent[] = [];
  private readonly soaringBirds: SoaringBird[] = [];

  private readonly disposableGeos: THREE.BufferGeometry[] = [];
  private readonly disposableMats: THREE.Material[] = [];

  constructor(private readonly textures: FarmThreeTextures) {
    // 1. Sculpted terrain meadow + rolling surrounding valley
    const terrainGeo = new THREE.PlaneGeometry(84, 84, 48, 48);
    terrainGeo.rotateX(-Math.PI / 2);
    const pos = terrainGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const dx = Math.max(0, Math.abs(vx) - 16);
      const dz = Math.max(0, Math.abs(vz) - 14);
      const distOut = Math.hypot(dx, dz);
      if (distOut > 0.2) {
        const wave = Math.sin(vx * 0.14) * Math.cos(vz * 0.12) * 0.95 + distOut * 0.15;
        pos.setY(i, Math.min(5.2, wave));
      }
    }
    terrainGeo.computeVertexNormals();
    this.disposableGeos.push(terrainGeo);

    this.meadowMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.grass,
        color: 0xffffff,
        roughness: 0.92,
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

    // 5. Full Garden & Pen Wrought-Iron Night Lamp Posts (Req #1)
    this.buildLampPosts();

    // 6. Lush Trees, Hedges, Flowers & Farm Life Props (Req #2)
    this.buildTreesAndHedges();
    this.buildFarmProps();

    // 7. GPU Wind-Animated Instanced Grass Blades & Wildflowers (Req #3)
    const { grassMat, flowerMat } = this.buildInstancedGrassAndFlowers();
    this.grassMat = grassMat;
    this.flowerMat = flowerMat;

    // 8. High-Detail Interactive 3D Buildings
    this.buildBarn();
    this.buildWarehouse();
    this.buildStore();
    this.buildRestPavilion();
    this.buildWell();
    this.buildEggCart();

    const { feedPile, worldPos } = this.buildTrough();
    this.feedPileMesh = feedPile;
    this.troughHudWorldPos = worldPos;

    // 9. Living Butterflies & Soaring Sky Birds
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
        this.trackGeo(new THREE.CylinderGeometry(0.14 * scale, 0.26 * scale, 1.5 * scale, 10)),
        trunkMat
      );
      trunk.position.y = 0.74 * scale;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      tg.add(trunk);

      const foliageMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: conifer ? 0x2e6f40 : 0x56a844,
          roughness: 0.8,
        })
      );

      if (conifer) {
        for (let tier = 0; tier < 3; tier++) {
          const r = (1.12 - tier * 0.24) * scale;
          const h = (1.38 - tier * 0.16) * scale;
          const cone = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(r, h, 14)), foliageMat);
          cone.position.y = (1.55 + tier * 0.78) * scale;
          cone.castShadow = true;
          cone.receiveShadow = true;
          tg.add(cone);
        }
        this.treeCanopies.push({ mat: foliageMat, isConifer: true });
      } else {
        const puffs: [number, number, number, number][] = [
          [0, 2.08, 0, 0.98],
          [-0.48, 1.76, 0.28, 0.7],
          [0.5, 1.8, -0.22, 0.74],
          [0.12, 2.42, 0.26, 0.66],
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
      [-1.5, -0.8, 1.25, false],
      [1.8, -1.5, 1.1, true],
      [5.5, -1.6, 1.3, false],
      [9.8, -1.4, 1.2, false],
      [13.8, -1.5, 1.15, true],
      [17.6, -0.5, 1.3, false],
      [18.8, 3.2, 1.25, true],
      [18.8, 7.5, 1.15, false],
      [18.8, 11.8, 1.3, true],
      [17.5, 15.0, 1.2, false],
      [12.4, 15.2, 1.05, true],
      [7.2, 14.8, 1.25, false],
      [3.0, 15.0, 1.15, true],
      [-1.5, 14.4, 1.2, false],
      [-1.8, 10.2, 1.1, true],
      [-1.8, 6.2, 1.25, false],
      [-1.8, 2.4, 1.15, true],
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
      if (inGardenRect || inPenRect || inBuildings) continue;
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

    for (const c of this.treeCanopies) {
      if (c.isConifer) {
        c.mat.color.setHex(season === 'winter' ? 0x3b6359 : 0x2c6b3d);
      } else {
        c.mat.color.setHex(
          season === 'spring'
            ? 0x62b850
            : season === 'summer'
              ? 0x3e9b39
              : season === 'autumn'
                ? 0xd97d26
                : 0x5c806e
        );
      }
    }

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
    for (const g of this.disposableGeos) g.dispose();
    for (const m of this.disposableMats) m.dispose();
  }
}
