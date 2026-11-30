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

export class FarmThreeEnvironment {
  readonly group = new THREE.Group();
  readonly troughHudWorldPos: THREE.Vector3;

  private readonly grassMesh: THREE.InstancedMesh;
  private readonly grassBaseMatrices: THREE.Matrix4[] = [];
  private readonly grassColor = new THREE.Color(0x5eb344);
  private readonly meadowMat: THREE.MeshStandardMaterial;

  private readonly treeCanopies: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; isConifer: boolean; swayPhase: number }[] = [];
  private readonly treeGroups: { group: THREE.Group; phase: number }[] = [];

  private readonly feedPileMesh: THREE.Mesh;
  private readonly lanternGlowMats: THREE.MeshStandardMaterial[] = [];
  private readonly lanternLights: THREE.PointLight[] = [];

  private readonly disposableGeos: THREE.BufferGeometry[] = [];
  private readonly disposableMats: THREE.Material[] = [];

  constructor(private readonly textures: FarmThreeTextures) {
    // 1. Sculpted terrain meadow + rolling surrounding countryside
    const terrainGeo = new THREE.PlaneGeometry(80, 80, 44, 44);
    terrainGeo.rotateX(-Math.PI / 2);
    const pos = terrainGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const dx = Math.max(0, Math.abs(vx) - 15.5);
      const dz = Math.max(0, Math.abs(vz) - 13.5);
      const distOut = Math.hypot(dx, dz);
      if (distOut > 0.2) {
        const wave = Math.sin(vx * 0.14) * Math.cos(vz * 0.12) * 0.9 + distOut * 0.14;
        pos.setY(i, Math.min(4.8, wave));
      }
    }
    terrainGeo.computeVertexNormals();
    this.disposableGeos.push(terrainGeo);

    this.meadowMat = new THREE.MeshStandardMaterial({
      map: textures.grass,
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.0,
    });
    this.disposableMats.push(this.meadowMat);
    const terrain = new THREE.Mesh(terrainGeo, this.meadowMat);
    terrain.receiveShadow = true;
    this.group.add(terrain);

    // 2. Pen Straw Yard Floor
    this.buildPenYard();

    // 3. Cobblestone Garden Walkways & Main Promenade
    this.buildPathways();

    // 4. Pen Fences + Gateways + Perimeter Picket Borders
    this.buildFences();

    // 5. Lush Trees, Hedges & Boulders
    this.buildTreesAndHedges();

    // 6. Instanced High-Density Grass Blades & Wildflowers
    this.grassMesh = this.buildInstancedGrassAndFlowers();

    // 7. Interactive High-Poly 3D Farm Buildings & Props
    this.buildBarn();
    this.buildWarehouse();
    this.buildStore();
    this.buildRestPavilion();
    this.buildWell();
    this.buildEggCart();

    const { feedPile, worldPos } = this.buildTrough();
    this.feedPileMesh = feedPile;
    this.troughHudWorldPos = worldPos;
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.disposableGeos.push(g);
    return g;
  }
  private trackMat<T extends THREE.Material>(m: T): T {
    this.disposableMats.push(m);
    return m;
  }

  private addLantern(parent: THREE.Object3D, x: number, y: number, z: number, withLight = true) {
    const capMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 }));
    const bulbMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffe4a0,
        emissive: new THREE.Color(0xffb444),
        emissiveIntensity: 0.0,
        roughness: 0.3,
      })
    );
    this.lanternGlowMats.push(bulbMat);

    const cap = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.16, 0.12, 8)), capMat);
    cap.position.set(x, y + 0.13, z);
    parent.add(cap);

    const bulb = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.11, 10, 8)), bulbMat);
    bulb.position.set(x, y, z);
    parent.add(bulb);

    if (withLight) {
      const light = new THREE.PointLight(0xffb85c, 0, 7.5, 1.8);
      light.position.set(x, y - 0.1, z);
      parent.add(light);
      this.lanternLights.push(light);
    }
  }

  private buildPenYard() {
    const penW = (FARM_PEN.right - FARM_PEN.left) * TILE_SIZE;
    const penD = (FARM_PEN.bottom - FARM_PEN.top) * TILE_SIZE;
    const center = gridToWorld((FARM_PEN.left + FARM_PEN.right) / 2, (FARM_PEN.top + FARM_PEN.bottom) / 2);

    const yardGeo = this.trackGeo(new THREE.BoxGeometry(penW, 0.05, penD));
    const yardMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.straw,
        roughness: 0.96,
      })
    );
    const yard = new THREE.Mesh(yardGeo, yardMat);
    yard.position.set(center.x, 0.025, center.z);
    yard.receiveShadow = true;
    tagHit(yard, { type: 'pen' });
    this.group.add(yard);
  }

  private buildPathways() {
    const cobbleMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.cobble,
        roughness: 0.88,
      })
    );

    const addPathStrip = (x0: number, y0: number, x1: number, y1: number, widthTiles: number) => {
      const a = gridToWorld(x0, y0);
      const b = gridToWorld(x1, y1);
      const len = Math.hypot(b.x - a.x, b.z - a.z) + widthTiles * TILE_SIZE * 0.65;
      const w = widthTiles * TILE_SIZE;
      const geo = this.trackGeo(new THREE.BoxGeometry(w, 0.055, len));
      const strip = new THREE.Mesh(geo, cobbleMat);
      strip.position.set((a.x + b.x) / 2, 0.028, (a.z + b.z) / 2);
      strip.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      strip.receiveShadow = true;
      this.group.add(strip);
    };

    // Garden grid footpaths between crop beds (x = 0, 2, 4, 6, 8 & y = 0, 2, 4, 6, 8, 10, 12)
    for (let x = 0; x <= 8; x += 2) {
      addPathStrip(x, 0, x, 12, 0.56);
    }
    for (let y = 0; y <= 12; y += 2) {
      addPathStrip(0, y, 8.2, y, 0.52);
    }
    // Central north-south main cobblestone avenue & connectors
    addPathStrip(9.0, 0.2, 9.0, 13.6, 0.92);
    addPathStrip(9.0, 3.8, 14.2, 3.8, 0.85);
    addPathStrip(12.0, 0.6, 12.0, 3.8, 0.72);
    addPathStrip(9.0, 10.0, 10.7, 10.0, 0.72); // West pen gate path
    addPathStrip(9.0, 13.8, 14.0, 13.8, 0.72); // South pen connector
    addPathStrip(14.0, 13.3, 14.0, 14.0, 0.65); // South pen gate entrance
  }

  private buildFences() {
    const woodMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.wood,
        color: 0xb67f52,
        roughness: 0.85,
      })
    );
    const darkWoodMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x6b4323,
        roughness: 0.9,
      })
    );

    const postGeo = this.trackGeo(new THREE.BoxGeometry(0.14, 0.82, 0.14));
    const capGeo = this.trackGeo(new THREE.BoxGeometry(0.18, 0.08, 0.18));

    const addPost = (x: number, z: number) => {
      const p = new THREE.Mesh(postGeo, woodMat);
      p.position.set(x, 0.41, z);
      p.castShadow = true;
      p.receiveShadow = true;
      this.group.add(p);

      const cap = new THREE.Mesh(capGeo, darkWoodMat);
      cap.position.set(x, 0.84, z);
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
      for (const ry of [0.28, 0.56]) {
        const rail = new THREE.Mesh(railGeo, woodMat);
        rail.position.set((a.x + b.x) / 2, ry, (a.z + b.z) / 2);
        rail.rotation.y = yaw;
        rail.castShadow = true;
        rail.receiveShadow = true;
        this.group.add(rail);
      }
    };

    // Livestock pen enclosure with westGateY & southGateX openings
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

    // Pathway wooden lantern posts
    for (const [gx, gy] of [
      [8.6, 5.2],
      [9.4, 9.5],
      [9.4, 13.4],
    ] as const) {
      const p = gridToWorld(gx, gy);
      const lampPost = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 1.75, 8)), darkWoodMat);
      lampPost.position.set(p.x, 0.875, p.z);
      lampPost.castShadow = true;
      this.group.add(lampPost);
      this.addLantern(this.group, p.x, 1.75, p.z, true);
    }

    // Charming low garden perimeter picket border on west/south edges
    const picketMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.78 }));
    const pRailGeo = this.trackGeo(new THREE.BoxGeometry(0.06, 0.06, 1.35));
    const slatGeo = this.trackGeo(new THREE.BoxGeometry(0.08, 0.48, 0.11));
    for (let y = 0; y < 13; y++) {
      const a = gridToWorld(-0.7, y);
      const b = gridToWorld(-0.7, y + 1);
      const rail = new THREE.Mesh(pRailGeo, picketMat);
      rail.position.set(a.x, 0.25, (a.z + b.z) / 2);
      rail.castShadow = true;
      this.group.add(rail);
      for (let s = 0; s < 3; s++) {
        const slat = new THREE.Mesh(slatGeo, picketMat);
        slat.position.set(a.x, 0.26, a.z + s * 0.44);
        slat.castShadow = true;
        this.group.add(slat);
      }
    }
  }

  private buildTreesAndHedges() {
    const trunkMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x714729, roughness: 0.9 }));

    const addTree = (gx: number, gy: number, scale: number, conifer: boolean, phase: number) => {
      const pos = gridToWorld(gx, gy);
      const tg = new THREE.Group();
      tg.position.set(pos.x, 0, pos.z);

      const trunk = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.14 * scale, 0.24 * scale, 1.45 * scale, 10)),
        trunkMat
      );
      trunk.position.y = 0.72 * scale;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      tg.add(trunk);

      const foliageMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: conifer ? 0x2e6f40 : 0x56a844,
          roughness: 0.82,
        })
      );

      if (conifer) {
        for (let tier = 0; tier < 3; tier++) {
          const r = (1.1 - tier * 0.24) * scale;
          const h = (1.35 - tier * 0.15) * scale;
          const cone = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(r, h, 14)), foliageMat);
          cone.position.y = (1.55 + tier * 0.78) * scale;
          cone.castShadow = true;
          cone.receiveShadow = true;
          tg.add(cone);
          this.treeCanopies.push({ mesh: cone, mat: foliageMat, isConifer: true, swayPhase: phase });
        }
      } else {
        const puffs: [number, number, number, number][] = [
          [0, 2.05, 0, 0.95],
          [-0.45, 1.75, 0.25, 0.68],
          [0.48, 1.78, -0.2, 0.72],
          [0.1, 2.38, 0.25, 0.65],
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
          this.treeCanopies.push({ mesh: sphere, mat: foliageMat, isConifer: false, swayPhase: phase });
        }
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
      [9.9, 1.8, 0.95, false], // Near prune_tree idle station!
      [13.4, -0.2, 1.05, false], // Shading the Rest Pavilion!
    ];
    treeSpots.forEach(([gx, gy, sc, conf], i) => addTree(gx, gy, sc, conf, i * 0.7));

    // Decorative green hedges & stones along walkways & flowerbeds (tend_flowers station near (-0.6, 6.2))
    const hedgeMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x458b3c, roughness: 0.88 }));
    const flowerPinkMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6 }));
    const flowerGoldMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 }));

    const flowerBedPos = gridToWorld(-0.55, 6.2);
    const bedWood = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.95, 0.22, 2.2)),
      this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.85 }))
    );
    bedWood.position.set(flowerBedPos.x, 0.11, flowerBedPos.z);
    bedWood.castShadow = true;
    bedWood.receiveShadow = true;
    this.group.add(bedWood);

    for (let f = 0; f < 8; f++) {
      const bush = new THREE.Mesh(this.trackGeo(new THREE.IcosahedronGeometry(0.2, 1)), hedgeMat);
      bush.position.set(flowerBedPos.x + ((f % 2) - 0.5) * 0.28, 0.26, flowerBedPos.z - 0.7 + Math.floor(f / 2) * 0.46);
      this.group.add(bush);
      const blossom = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(0.08, 8, 6)),
        f % 2 === 0 ? flowerPinkMat : flowerGoldMat
      );
      blossom.position.set(bush.position.x, 0.42, bush.position.z);
      this.group.add(blossom);
    }

    // Corner boulders
    const stoneMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x868c82, roughness: 0.92 }));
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

  private buildInstancedGrassAndFlowers(): THREE.InstancedMesh {
    // 3-blade grass tuft geometry
    const bladeA = new THREE.ConeGeometry(0.045, 0.28, 4);
    bladeA.translate(0, 0.14, 0);
    const bladeB = new THREE.ConeGeometry(0.04, 0.24, 4);
    bladeB.rotateZ(0.28);
    bladeB.translate(0.04, 0.12, 0.02);
    const bladeC = new THREE.ConeGeometry(0.04, 0.22, 4);
    bladeC.rotateZ(-0.26);
    bladeC.translate(-0.04, 0.11, -0.02);
    this.disposableGeos.push(bladeA, bladeB, bladeC);

    // Combine 3 blades manually into one buffer geometry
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
        color: this.grassColor,
        roughness: 0.85,
      })
    );

    const candidates: { x: number; z: number; scale: number; rot: number }[] = [];
    for (let i = 0; i < 2400 && candidates.length < 950; i++) {
      // Deterministic pseudo-random spread across playable outskirts & borders
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 19341.123;
      const rx = (s1 - Math.floor(s1)) * 2 - 1;
      const rz = (s2 - Math.floor(s2)) * 2 - 1;
      const wx = rx * 17.5;
      const wz = rz * 14.5;

      // Convert back to grid to mask out plots, walkways, buildings, pen
      const gx = wx / TILE_SIZE + 8.5;
      const gy = wz / TILE_SIZE + 7.0;
      const inGardenRect = gx >= -0.35 && gx <= 9.5 && gy >= -0.35 && gy <= 12.6;
      const inPenRect = gx >= FARM_PEN.left - 0.3 && gx <= FARM_PEN.right + 0.3 && gy >= FARM_PEN.top - 0.3 && gy <= FARM_PEN.bottom + 0.3;
      const inBuildings = gx >= 9.6 && gx <= 15.5 && gy >= -0.3 && gy <= 4.4;
      if (inGardenRect || inPenRect || inBuildings) continue;
      // Keep the cut_grass idle chore patch visible and dense near (9.2, 13.0)
      candidates.push({ x: wx, z: wz, scale: 0.85 + ((i % 7) * 0.1), rot: (i * 1.1) % (Math.PI * 2) });
    }

    // Add extra grass clump near the farmer's cut_grass station
    const cutSpot = gridToWorld(9.2, 13.0);
    for (let k = 0; k < 28; k++) {
      const ang = (k / 28) * Math.PI * 2;
      const rad = 0.25 + (k % 3) * 0.22;
      candidates.push({ x: cutSpot.x + Math.cos(ang) * rad, z: cutSpot.z + Math.sin(ang) * rad, scale: 1.15, rot: ang });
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
      this.grassBaseMatrices.push(dummy.matrix.clone());
    });
    inst.instanceMatrix.needsUpdate = true;
    this.group.add(inst);

    // Colorful Wildflowers InstancedMesh
    const flowerGeo = this.trackGeo(new THREE.DodecahedronGeometry(0.08, 0));
    const flowerMat = this.trackMat(new THREE.MeshStandardMaterial({ roughness: 0.65 }));
    const flowerPalette = [0xfef08a, 0xffffff, 0xf9a8d4, 0x93c5fd];
    const flowerCount = Math.min(160, candidates.length);
    const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
    const colorTmp = new THREE.Color();
    for (let i = 0; i < flowerCount; i++) {
      const c = candidates[i * Math.floor(candidates.length / flowerCount)];
      dummy.position.set(c.x, 0.26 * c.scale, c.z);
      dummy.rotation.set(0, c.rot, 0);
      dummy.scale.setScalar(0.95);
      dummy.updateMatrix();
      flowers.setMatrixAt(i, dummy.matrix);
      flowers.setColorAt(i, colorTmp.setHex(flowerPalette[i % flowerPalette.length]));
    }
    flowers.instanceMatrix.needsUpdate = true;
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    this.group.add(flowers);

    return inst;
  }

  private buildBarn() {
    const pos = gridToWorld(FARM_PEN.barn.x, FARM_PEN.barn.y);
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);

    const wallMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xb93829, roughness: 0.8 }));
    const trimMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf8f3e6, roughness: 0.72 }));
    const roofMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.roofTile, roughness: 0.78 }));

    const body = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.6, 1.9, 2.2)), wallMat);
    body.position.y = 0.95;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const roof = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(2.05, 1.15, 4)), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.42;
    roof.castShadow = true;
    g.add(roof);

    // Double cross-braced barn doors facing paddock
    const door = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.15, 1.35, 0.1)), trimMat);
    door.position.set(-0.2, 0.68, 1.11);
    g.add(door);

    this.addLantern(g, -0.2, 1.65, 1.24, true);
    tagHit(g, { type: 'pen' });
    this.group.add(g);
  }

  private buildWarehouse() {
    const pos = gridToWorld(11, 2);
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);

    const stoneMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x78828e, roughness: 0.9 }));
    const wallMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.8 }));
    const roofMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x3b6e52, roughness: 0.75 }));
    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.85 }));

    const base = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.4, 0.35, 2.1)), stoneMat);
    base.position.y = 0.175;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    const body = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.25, 1.5, 1.95)), wallMat);
    body.position.y = 1.1;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const roof = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.1, 1.85, 1.0, 4)), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.35;
    roof.castShadow = true;
    g.add(roof);

    // Porch crates
    const crate = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.45, 0.45, 0.45)), woodMat);
    crate.position.set(-0.75, 0.42, 1.18);
    crate.castShadow = true;
    g.add(crate);

    this.addLantern(g, 0.55, 1.52, 1.12, true);
    tagHit(g, { type: 'warehouse' });
    this.group.add(g);
  }

  private buildStore() {
    const pos = gridToWorld(14, 2);
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);

    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.82 }));
    const awningRed = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xd94e34, roughness: 0.68 }));
    const awningCream = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 }));

    const counter = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.3, 0.9, 1.5)), woodMat);
    counter.position.y = 0.45;
    counter.castShadow = true;
    counter.receiveShadow = true;
    g.add(counter);

    for (const px of [-1.0, 1.0]) {
      for (const pz of [-0.6, 0.6]) {
        const post = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 1.85, 8)), woodMat);
        post.position.set(px, 0.925, pz);
        post.castShadow = true;
        g.add(post);
      }
    }

    // Striped canopy awning
    for (let s = 0; s < 5; s++) {
      const strip = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.48, 0.1, 1.8)),
        s % 2 === 0 ? awningRed : awningCream
      );
      strip.position.set(-0.96 + s * 0.48, 1.9, 0.08);
      strip.rotation.x = 0.22;
      strip.castShadow = true;
      g.add(strip);
    }

    this.addLantern(g, 0, 1.72, 0.88, true);
    tagHit(g, { type: 'store' });
    this.group.add(g);
  }

  private buildRestPavilion() {
    const pos = gridToWorld(FARM_ANCHORS.rest.x, FARM_ANCHORS.rest.y);
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);

    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.85 }));
    const roofMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4728, roughness: 0.8 }));

    // Stone floor platform
    const floor = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(1.45, 1.55, 0.14, 8)),
      this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.cobble, roughness: 0.9 }))
    );
    floor.position.y = 0.07;
    floor.receiveShadow = true;
    g.add(floor);

    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const post = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 1.8, 8)), woodMat);
      post.position.set(Math.cos(ang) * 1.1, 0.95, Math.sin(ang) * 1.1);
      post.castShadow = true;
      g.add(post);
    }

    const roof = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(1.75, 0.85, 8)), roofMat);
    roof.position.y = 2.2;
    roof.castShadow = true;
    g.add(roof);

    // Crafted wooden bench positioned cleanly at rest_breeze station { x: 12.0, y: 0.35 }
    const benchWorld = gridToWorld(12.0, 0.35);
    const bench = new THREE.Group();
    bench.position.set(benchWorld.x - pos.x, 0.14, benchWorld.z - pos.z);
    const seat = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.15, 0.09, 0.42)), woodMat);
    seat.position.y = 0.34;
    seat.castShadow = true;
    bench.add(seat);
    const back = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.15, 0.36, 0.07)), woodMat);
    back.position.set(0, 0.56, -0.18);
    back.rotation.x = -0.14;
    bench.add(back);
    for (const lx of [-0.45, 0.45]) {
      const leg = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.1, 0.34, 0.36)), woodMat);
      leg.position.set(lx, 0.17, 0);
      bench.add(leg);
    }
    g.add(bench);

    this.addLantern(g, 0, 1.78, 0, true);
    tagHit(g, { type: 'worker' });
    this.group.add(g);
  }

  private buildWell() {
    const pos = gridToWorld(9, 5);
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);

    const stoneMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.cobble, roughness: 0.9 }));
    const waterMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.1 }));
    const woodMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.85 }));

    const rim = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.66, 0.72, 0.65, 16, 1, true)), stoneMat);
    rim.position.y = 0.325;
    rim.castShadow = true;
    g.add(rim);

    const capRing = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.62, 0.08, 8, 18)), stoneMat);
    capRing.rotation.x = Math.PI / 2;
    capRing.position.y = 0.66;
    g.add(capRing);

    const water = new THREE.Mesh(this.trackGeo(new THREE.CircleGeometry(0.58, 16)), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.48;
    g.add(water);

    for (const sx of [-0.55, 0.55]) {
      const post = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.09, 0.95, 0.09)), woodMat);
      post.position.set(sx, 1.05, 0);
      post.castShadow = true;
      g.add(post);
    }
    const roof = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.95, 0.55, 4)), woodMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 1.72;
    roof.castShadow = true;
    g.add(roof);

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

    const bed = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.3, 0.14, 0.9)), woodMat);
    bed.position.y = 0.42;
    bed.castShadow = true;
    g.add(bed);

    for (const wx of [-0.4, 0.4]) {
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
    for (let e = 0; e < 4; e++) {
      const egg = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.085, 8, 8)), eggMat);
      egg.scale.set(1, 1.3, 1);
      egg.position.set(((e % 2) - 0.5) * 0.18, 0.78, (Math.floor(e / 2) - 0.5) * 0.18);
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
    const feedMat = this.trackMat(new THREE.MeshStandardMaterial({ map: this.textures.feedGrain, roughness: 0.85 }));

    // Trough wooden frame & interior basin
    const basin = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.15, 0.42, 1.65)), woodMat);
    basin.position.y = 0.28;
    basin.castShadow = true;
    basin.receiveShadow = true;
    g.add(basin);

    const inner = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.92, 0.12, 1.42)), darkMat);
    inner.position.y = 0.45;
    g.add(inner);

    // Dynamic golden feed mound inside trough
    const feedPile = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.86, 0.24, 1.35)), feedMat);
    feedPile.position.y = 0.52;
    feedPile.castShadow = true;
    g.add(feedPile);

    tagHit(g, { type: 'trough' });
    this.group.add(g);

    return {
      feedPile,
      worldPos: new THREE.Vector3(pos.x, 1.35, pos.z),
    };
  }

  update(
    season: SeasonType,
    feedPercent: number,
    nightMix: number,
    nowSec: number,
    reducedMotion: boolean,
    _upgrades?: FarmUpgradesState
  ) {
    // 1. Season grass ground + foliage colors
    this.meadowMat.color.setHex(SEASON_GROUND_TINTS[season]);
    this.grassColor.setHex(SEASON_FOLIAGE_TINTS[season]);

    for (const c of this.treeCanopies) {
      if (c.isConifer) {
        c.mat.color.setHex(season === 'winter' ? 0x3b6359 : 0x2c6b3d);
      } else {
        c.mat.color.setHex(
          season === 'spring' ? 0x62b850 : season === 'summer' ? 0x3e9b39 : season === 'autumn' ? 0xd97d26 : 0x5c806e
        );
      }
    }

    // 2. Gentle tree & grass wind sway
    if (!reducedMotion) {
      for (const tg of this.treeGroups) {
        tg.group.rotation.z = Math.sin(nowSec * 1.15 + tg.phase) * 0.025;
      }
      const dummy = new THREE.Object3D();
      const pos = new THREE.Vector3();
      const quat = new THREE.Quaternion();
      const scale = new THREE.Vector3();
      const euler = new THREE.Euler();
      // Gently animate first 240 grass tufts per frame batch or stride cleanly
      const swayCount = Math.min(320, this.grassBaseMatrices.length);
      for (let i = 0; i < swayCount; i++) {
        this.grassBaseMatrices[i].decompose(pos, quat, scale);
        euler.setFromQuaternion(quat);
        euler.x = Math.sin(nowSec * 1.9 + pos.x * 0.6 + pos.z * 0.4) * 0.14;
        dummy.position.copy(pos);
        dummy.rotation.copy(euler);
        dummy.scale.copy(scale);
        dummy.updateMatrix();
        this.grassMesh.setMatrixAt(i, dummy.matrix);
      }
      this.grassMesh.instanceMatrix.needsUpdate = true;
    }

    // 3. Trough grain mound height synced with % feed remaining
    const clampedFeed = Math.max(0, Math.min(100, feedPercent));
    if (clampedFeed <= 0.5) {
      this.feedPileMesh.visible = false;
    } else {
      this.feedPileMesh.visible = true;
      const ratio = clampedFeed / 100;
      this.feedPileMesh.scale.set(1, 0.2 + ratio * 0.95, 1);
      this.feedPileMesh.position.y = 0.44 + ratio * 0.09;
    }

    // 4. Night lanterns warmth
    const glowStrength = nightMix * (reducedMotion ? 1.5 : 1.45 + Math.sin(nowSec * 4.5) * 0.12);
    for (const mat of this.lanternGlowMats) {
      mat.emissiveIntensity = glowStrength;
    }
    for (const light of this.lanternLights) {
      light.intensity = nightMix * 2.4;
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
