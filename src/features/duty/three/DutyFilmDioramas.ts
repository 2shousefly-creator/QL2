import * as THREE from "three";
import type { DutyFilmSpec } from "../dutyFilmCatalog";
import { DutyCharacterRig, type DutyPoseKind, type DutyCharacterProp } from "./DutyCharacterRig";
import type { DutyThreeTextures } from "./DutyThreeTextures";
import { getPeerUniformFamily } from "./DutyUniformSync";

export type SlideAsset = {
  obj: THREE.Object3D;
  restPos: THREE.Vector3;
  slideOffset: THREE.Vector3;
  staggerIndex: number;
};

export type DutyDioramaInstance = {
  root: THREE.Group;
  assets: SlideAsset[];
  characters: DutyCharacterRig[];
  cameraPos: THREE.Vector3;
  cameraTarget: THREE.Vector3;
  bgColor: number;
  fogColor: number;
  ambientColor: number;
  ambientIntensity: number;
  keyColor: number;
  keyIntensity: number;
  update(nowSec: number, dt: number, reducedMotion: boolean): void;
  dispose(): void;
};

const SLIDE_DIRECTIONS: readonly THREE.Vector3[] = [
  new THREE.Vector3(0, -3.0, 0),
  new THREE.Vector3(0, 4.0, -2.4),
  new THREE.Vector3(-4.6, 0.8, 0),
  new THREE.Vector3(4.6, 0.8, 0),
  new THREE.Vector3(0, 3.4, 2.0),
  new THREE.Vector3(3.4, 2.0, -3.0),
];

class DioramaBuilder {
  readonly root = new THREE.Group();
  readonly assets: SlideAsset[] = [];
  readonly characters: DutyCharacterRig[] = [];
  private readonly geos: THREE.BufferGeometry[] = [];
  private readonly mats: THREE.Material[] = [];
  private readonly animHooks: Array<(nowSec: number, dt: number, reducedMotion: boolean) => void> = [];
  private staggerCursor = 0;

  constructor(private readonly textures: DutyThreeTextures) {}

  geo<T extends THREE.BufferGeometry>(g: T): T {
    this.geos.push(g);
    return g;
  }

  mat<T extends THREE.Material>(m: T): T {
    this.mats.push(m);
    return m;
  }

  onUpdate(fn: (nowSec: number, dt: number, reducedMotion: boolean) => void) {
    this.animHooks.push(fn);
  }

  addAsset(obj: THREE.Object3D, dirPreset: number | THREE.Vector3, explicitStagger?: number) {
    const restPos = obj.position.clone();
    const slideOffset =
      typeof dirPreset === "number"
        ? SLIDE_DIRECTIONS[Math.abs(dirPreset) % SLIDE_DIRECTIONS.length].clone()
        : dirPreset.clone();
    const staggerIndex = explicitStagger ?? this.staggerCursor++;
    this.root.add(obj);
    this.assets.push({ obj, restPos, slideOffset, staggerIndex });
    return obj;
  }

  addCharacter(
    x: number,
    y: number,
    z: number,
    yaw: number,
    familyId: string,
    pose: DutyPoseKind,
    prop: DutyCharacterProp = "none",
    wearCap = false,
    isProtagonist = false,
    phaseOffset = 0,
    dirPreset = 4
  ): DutyCharacterRig {
    const rig = new DutyCharacterRig({
      familyId,
      pose,
      prop,
      wearCap,
      isProtagonist,
      phaseOffset,
    });
    rig.group.position.set(x, y, z);
    rig.group.rotation.y = yaw;
    this.characters.push(rig);
    this.addAsset(rig.group, dirPreset);
    return rig;
  }

  addFloorBase(w: number, d: number, mat: THREE.Material, rimColor = 0x334155) {
    const base = new THREE.Group();
    const slab = new THREE.Mesh(this.geo(new THREE.BoxGeometry(w, 0.22, d)), mat);
    slab.position.y = -0.11;
    slab.receiveShadow = true;
    const plinth = new THREE.Mesh(
      this.geo(new THREE.BoxGeometry(w + 0.24, 0.14, d + 0.24)),
      this.mat(new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.85 }))
    );
    plinth.position.y = -0.25;
    plinth.receiveShadow = true;
    base.add(slab, plinth);
    this.addAsset(base, 0, 0);
    return base;
  }

  addFloorRug(w: number, d: number, color: number, borderColor: number) {
    const rug = new THREE.Group();
    const borderMat = this.mat(
      new THREE.MeshStandardMaterial({
        color: borderColor,
        roughness: 0.92,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const fillMat = this.mat(
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.94,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    const outer = new THREE.Mesh(this.geo(new THREE.BoxGeometry(w, 0.014, d)), borderMat);
    outer.position.y = 0.008;
    outer.receiveShadow = true;
    const inner = new THREE.Mesh(this.geo(new THREE.BoxGeometry(w - 0.28, 0.014, d - 0.28)), fillMat);
    inner.position.y = 0.015;
    inner.receiveShadow = true;
    rug.add(outer, inner);
    this.addAsset(rug, 0);
    return rug;
  }

  addCornerWalls(
    w: number,
    d: number,
    wallMat: THREE.Material,
    trimMat: THREE.Material,
    withWindow = true
  ) {
    const h = 3.0;
    const backWall = new THREE.Group();
    backWall.position.set(0, h * 0.5, -d * 0.5 + 0.1);
    const bMesh = new THREE.Mesh(this.geo(new THREE.BoxGeometry(w, h, 0.18)), wallMat);
    bMesh.receiveShadow = true;
    const bTrim = new THREE.Mesh(this.geo(new THREE.BoxGeometry(w, 0.78, 0.21)), trimMat);
    bTrim.position.y = -h * 0.5 + 0.39;
    const crown = new THREE.Mesh(this.geo(new THREE.BoxGeometry(w + 0.06, 0.1, 0.24)), trimMat);
    crown.position.y = h * 0.5 - 0.05;
    backWall.add(bMesh, bTrim, crown);
    this.addAsset(backWall, 1);

    const sideWall = new THREE.Group();
    sideWall.position.set(-w * 0.5 + 0.1, h * 0.5, 0);
    const sMesh = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.18, h, d)), wallMat);
    sMesh.receiveShadow = true;
    const sTrim = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.21, 0.78, d)), trimMat);
    sTrim.position.y = -h * 0.5 + 0.39;
    sideWall.add(sMesh, sTrim);

    if (withWindow) {
      const winFrame = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.22, 1.15, 1.65)), trimMat);
      winFrame.position.set(0.02, 0.22, -0.2);
      const glass = new THREE.Mesh(
        this.geo(new THREE.BoxGeometry(0.235, 0.96, 1.46)),
        this.mat(
          new THREE.MeshStandardMaterial({
            color: 0xbae6fd,
            emissive: new THREE.Color(0x7dd3fc),
            emissiveIntensity: 0.48,
            roughness: 0.2,
          })
        )
      );
      glass.position.set(0.025, 0.22, -0.2);
      const mullion = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.245, 0.98, 0.05)), trimMat);
      mullion.position.set(0.028, 0.22, -0.2);
      sideWall.add(winFrame, glass, mullion);
    }
    this.addAsset(sideWall, 2);
  }

  addEmblemPlaque(x: number, y: number, z: number, dirPreset = 1) {
    const pg = new THREE.Group();
    pg.position.set(x, y, z);
    const disc = new THREE.Mesh(
      this.geo(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 18)).rotateX(Math.PI / 2),
      this.mat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.5 }))
    );
    const rim = new THREE.Mesh(
      this.geo(new THREE.TorusGeometry(0.27, 0.03, 8, 20)),
      this.mat(new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.28 }))
    );
    const star = new THREE.Mesh(
      this.geo(new THREE.OctahedronGeometry(0.11, 0)),
      this.mat(new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.7, roughness: 0.22 }))
    );
    star.scale.set(1, 1, 0.35);
    star.position.z = 0.03;
    pg.add(disc, rim, star);
    this.addAsset(pg, dirPreset);
    return pg;
  }

  addPendantLamp(x: number, y: number, z: number, dirPreset = 1) {
    const lg = new THREE.Group();
    lg.position.set(x, y, z);
    const cord = new THREE.Mesh(
      this.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.55, 6)),
      this.mat(new THREE.MeshStandardMaterial({ color: 0x1e293b }))
    );
    cord.position.y = 0.275;
    const shade = new THREE.Mesh(
      this.geo(new THREE.ConeGeometry(0.24, 0.18, 12, 1, true)),
      this.mat(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.45, side: THREE.DoubleSide }))
    );
    const bulb = new THREE.Mesh(
      this.geo(new THREE.SphereGeometry(0.075, 10, 8)),
      this.mat(
        new THREE.MeshStandardMaterial({
          color: 0xfef9c3,
          emissive: new THREE.Color(0xfbbf24),
          emissiveIntensity: 1.4,
        })
      )
    );
    bulb.position.y = -0.05;
    lg.add(cord, shade, bulb);
    this.addAsset(lg, dirPreset);
    return lg;
  }

  addCornerPlant(x: number, z: number, dirPreset = 3) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    const pot = new THREE.Mesh(
      this.geo(new THREE.CylinderGeometry(0.2, 0.14, 0.34, 12)),
      this.mat(new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.8 }))
    );
    pot.position.y = 0.17;
    pot.castShadow = true;
    const leafMat = this.mat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 }));
    pg.add(pot);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(this.geo(new THREE.ConeGeometry(0.11, 0.55, 6)), leafMat);
      leaf.position.set(Math.cos(ang) * 0.14, 0.48, Math.sin(ang) * 0.14);
      leaf.rotation.z = -Math.cos(ang) * 0.55;
      leaf.rotation.x = Math.sin(ang) * 0.55;
      pg.add(leaf);
    }
    this.addAsset(pg, dirPreset);
    return pg;
  }

  addStandingFlag(x: number, z: number, height = 2.6, dirPreset = 2) {
    const fg = new THREE.Group();
    fg.position.set(x, 0, z);
    const poleMat = this.mat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.28 }));
    const goldMat = this.mat(new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25 }));
    const plinth = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 12)), goldMat);
    plinth.position.y = 0.07;
    const pole = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(0.032, 0.036, height, 10)), poleMat);
    pole.position.y = height * 0.5;
    pole.castShadow = true;
    const finial = new THREE.Mesh(this.geo(new THREE.SphereGeometry(0.06, 10, 10)), goldMat);
    finial.position.y = height + 0.04;

    const flagGeo = this.geo(new THREE.PlaneGeometry(0.88, 0.58, 10, 4));
    flagGeo.translate(0.44, 0, 0);
    const flagMat = this.mat(
      new THREE.MeshStandardMaterial({
        map: this.textures.militaryFlag,
        side: THREE.DoubleSide,
        roughness: 0.62,
      })
    );
    const banner = new THREE.Mesh(flagGeo, flagMat);
    banner.position.set(0.02, height - 0.34, 0);
    banner.castShadow = true;
    fg.add(plinth, pole, finial, banner);
    this.addAsset(fg, dirPreset);

    this.onUpdate((nowSec, _dt, reducedMotion) => {
      if (!reducedMotion) {
        banner.rotation.y = Math.sin(nowSec * 3.1 + x) * 0.18;
      }
    });
    return fg;
  }

  addPineTree(x: number, z: number, scale = 1, dirPreset = 2) {
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);
    const trunk = new THREE.Mesh(
      this.geo(new THREE.CylinderGeometry(0.1 * scale, 0.16 * scale, 0.9 * scale, 8)),
      this.mat(new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 }))
    );
    trunk.position.y = 0.45 * scale;
    trunk.castShadow = true;
    const leafMat = this.mat(new THREE.MeshStandardMaterial({ color: 0x2e6f40, roughness: 0.82 }));
    tg.add(trunk);
    for (let t = 0; t < 3; t++) {
      const cone = new THREE.Mesh(
        this.geo(new THREE.ConeGeometry((0.68 - t * 0.15) * scale, (0.85 - t * 0.1) * scale, 10)),
        leafMat
      );
      cone.position.y = (1.0 + t * 0.46) * scale;
      cone.castShadow = true;
      tg.add(cone);
    }
    this.addAsset(tg, dirPreset);
    this.onUpdate((nowSec, _dt, reducedMotion) => {
      if (!reducedMotion) {
        tg.rotation.z = Math.sin(nowSec * 1.4 + x) * 0.024;
      }
    });
    return tg;
  }

  addCommandJeep(x: number, z: number, rotY: number, dirPreset = 3) {
    const jg = new THREE.Group();
    jg.position.set(x, 0, z);
    jg.rotation.y = rotY;
    const oliveMat = this.mat(new THREE.MeshStandardMaterial({ color: 0x3f5732, roughness: 0.62 }));
    const canvasMat = this.mat(new THREE.MeshStandardMaterial({ color: 0x5c6945, roughness: 0.84 }));
    const tireMat = this.mat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 }));
    const glassMat = this.mat(new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.15, metalness: 0.35 }));
    const wheelGeo = this.geo(new THREE.CylinderGeometry(0.25, 0.25, 0.18, 12)).rotateZ(Math.PI / 2);

    for (const wx of [-0.56, 0.56]) {
      for (const wz of [-0.72, 0.72]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.25, wz);
        w.castShadow = true;
        jg.add(w);
      }
    }
    const hull = new THREE.Mesh(this.geo(new THREE.BoxGeometry(1.12, 0.44, 2.25)), oliveMat);
    hull.position.y = 0.48;
    hull.castShadow = true;
    const cabin = new THREE.Mesh(this.geo(new THREE.BoxGeometry(1.06, 0.52, 1.25)), canvasMat);
    cabin.position.set(0, 0.95, -0.35);
    cabin.castShadow = true;
    const ws = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.96, 0.36, 0.06)), glassMat);
    ws.position.set(0, 0.9, 0.34);
    ws.rotation.x = -0.2;
    jg.add(hull, cabin, ws);
    this.addAsset(jg, dirPreset);
    return jg;
  }

  addChair(x: number, z: number, rotY: number, dirPreset = 3) {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);
    cg.rotation.y = rotY;
    const woodMat = this.mat(new THREE.MeshStandardMaterial({ color: 0x5c361c, roughness: 0.78 }));
    const padMat = this.mat(new THREE.MeshStandardMaterial({ color: 0x25402e, roughness: 0.85 }));
    const seat = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.46, 0.06, 0.44)), padMat);
    seat.position.y = 0.44;
    seat.castShadow = true;
    const back = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.46, 0.48, 0.06)), padMat);
    back.position.set(0, 0.7, -0.19);
    back.castShadow = true;
    cg.add(seat, back);
    for (const lx of [-0.18, 0.18]) {
      for (const lz of [-0.18, 0.18]) {
        const leg = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(0.025, 0.022, 0.44, 6)), woodMat);
        leg.position.set(lx, 0.22, lz);
        cg.add(leg);
      }
    }
    this.addAsset(cg, dirPreset);
    return cg;
  }

  buildInstance(config: {
    cameraPos: THREE.Vector3;
    cameraTarget: THREE.Vector3;
    bgColor: number;
    fogColor: number;
    ambientColor?: number;
    ambientIntensity?: number;
    keyColor?: number;
    keyIntensity?: number;
  }): DutyDioramaInstance {
    const anims = this.animHooks;
    const chars = this.characters;
    const geos = this.geos;
    const mats = this.mats;

    return {
      root: this.root,
      assets: this.assets,
      characters: chars,
      cameraPos: config.cameraPos,
      cameraTarget: config.cameraTarget,
      bgColor: config.bgColor,
      fogColor: config.fogColor,
      ambientColor: config.ambientColor ?? 0xdbeafe,
      ambientIntensity: config.ambientIntensity ?? 1.0,
      keyColor: config.keyColor ?? 0xfff3db,
      keyIntensity: config.keyIntensity ?? 2.0,
      update(nowSec: number, dt: number, reducedMotion: boolean) {
        for (const ch of chars) ch.update(nowSec, dt, reducedMotion);
        for (const fn of anims) fn(nowSec, dt, reducedMotion);
      },
      dispose() {
        for (const ch of chars) ch.dispose();
        for (const g of geos) g.dispose();
        for (const m of mats) m.dispose();
      },
    };
  }
}

export function buildDutyDiorama(
  spec: DutyFilmSpec,
  textures: DutyThreeTextures
): DutyDioramaInstance {
  const b = new DioramaBuilder(textures);
  const heroFam = spec.familyId;
  const peerFam = getPeerUniformFamily(heroFam, "peer");
  const subFam = getPeerUniformFamily(heroFam, "subordinate");
  const supFam = getPeerUniformFamily(heroFam, "superior");
  const trooperFam = spec.isOfficer ? "enlisted_2" : subFam;

  const wallColor =
    spec.venueScale === "supreme"
      ? 0x262b38
      : spec.venueScale === "division" || spec.venueScale === "regiment"
        ? 0xd6d3c9
        : 0xcbd5c0;
  const wallMat = b.mat(new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.86 }));
  const wainscotMat = b.mat(new THREE.MeshStandardMaterial({ color: 0x5c361c, roughness: 0.76 }));
  const tableMat = b.mat(new THREE.MeshStandardMaterial({ map: textures.woodTable, roughness: 0.52 }));
  const woodFloorMat = b.mat(new THREE.MeshStandardMaterial({ map: textures.woodFloor, roughness: 0.72 }));
  const concreteMat = b.mat(new THREE.MeshStandardMaterial({ map: textures.concreteGround, roughness: 0.9 }));
  const grassMat = b.mat(new THREE.MeshStandardMaterial({ color: 0x4f8a3c, roughness: 0.9 }));
  const trailMat = b.mat(new THREE.MeshStandardMaterial({ map: textures.trailDirt, roughness: 0.92 }));
  const crateMat = b.mat(new THREE.MeshStandardMaterial({ map: textures.steelCrate, roughness: 0.74 }));
  const goldMat = b.mat(new THREE.MeshStandardMaterial({ color: 0xe6bf55, metalness: 0.65, roughness: 0.28 }));
  const steelMat = b.mat(new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.52, roughness: 0.44 }));
  const paperMat = b.mat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }));

  switch (spec.sceneId) {
    // 1. PHÒNG HỌP GIAO BAN
    case "briefing_room": {
      b.addFloorBase(7.8, 5.8, woodFloorMat, 0x3b2618);
      b.addFloorRug(4.9, 2.7, 0x7f1d1d, 0xfacc15);
      b.addCornerWalls(7.8, 5.8, wallMat, wainscotMat, true);
      b.addEmblemPlaque(-2.15, 2.15, -2.74, 1);
      b.addPendantLamp(-1.2, 2.95, 0.2, 1);
      b.addPendantLamp(1.2, 2.95, 0.2, 1);
      b.addCornerPlant(3.2, -2.2, 3);

      const boardGroup = new THREE.Group();
      boardGroup.position.set(0.35, 1.72, -2.73);
      const frame = new THREE.Mesh(b.geo(new THREE.BoxGeometry(2.75, 1.48, 0.08)), wainscotMat);
      const mapFace = new THREE.Mesh(
        b.geo(new THREE.PlaneGeometry(2.55, 1.28)),
        b.mat(new THREE.MeshStandardMaterial({ map: textures.tacticalMap, roughness: 0.5 }))
      );
      mapFace.position.z = 0.045;
      boardGroup.add(frame, mapFace);
      b.addAsset(boardGroup, 1);

      b.addStandingFlag(-2.95, -2.15, 2.6, 2);

      const table = new THREE.Group();
      table.position.set(0, 0, 0.25);
      const top = new THREE.Mesh(b.geo(new THREE.BoxGeometry(4.3, 0.1, 1.68)), tableMat);
      top.position.y = 0.74;
      top.castShadow = true;
      top.receiveShadow = true;
      const feltInlay = new THREE.Mesh(
        b.geo(new THREE.BoxGeometry(3.4, 0.012, 0.95)),
        b.mat(new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.88 }))
      );
      feltInlay.position.y = 0.796;
      table.add(top, feltInlay);
      for (const lx of [-1.7, 1.7]) {
        const leg = new THREE.Mesh(b.geo(new THREE.BoxGeometry(0.18, 0.72, 1.1)), wainscotMat);
        leg.position.set(lx, 0.36, 0);
        leg.castShadow = true;
        table.add(leg);
      }
      for (const px of [-1.25, -0.25, 0.85]) {
        const folder = new THREE.Mesh(b.geo(new THREE.BoxGeometry(0.3, 0.024, 0.4)), paperMat);
        folder.position.set(px, 0.815, -0.35);
        folder.rotation.y = px * 0.14;
        const mic = new THREE.Mesh(b.geo(new THREE.CylinderGeometry(0.014, 0.025, 0.18, 6)), steelMat);
        mic.position.set(px + 0.18, 0.89, -0.18);
        const cup = new THREE.Mesh(b.geo(new THREE.CylinderGeometry(0.036, 0.03, 0.09, 8)), paperMat);
        cup.position.set(px - 0.22, 0.85, -0.2);
        table.add(folder, mic, cup);
      }
      const centerpiece = new THREE.Mesh(b.geo(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 12)), goldMat);
      centerpiece.position.set(0, 0.86, 0);
      table.add(centerpiece);
      b.addAsset(table, 4);

      const isLeader = spec.protagonistRole === "leader" || spec.isSeniorCommand;
      b.addChair(0, -0.84, 0, 2);
      b.addCharacter(
        0,
        0,
        -0.82,
        0,
        isLeader ? heroFam : supFam,
        "briefing_chair",
        "clipboard",
        false,
        isLeader,
        0.2,
        2
      );

      b.addChair(-1.4, 1.28, Math.PI, 2);
      b.addCharacter(-1.4, 0, 1.26, Math.PI, peerFam, "briefing_listen", "clipboard", false, false, 1.1, 2);

      b.addChair(1.4, 1.28, Math.PI, 3);
      b.addCharacter(
        1.4,
        0,
        1.26,
        Math.PI,
        isLeader ? subFam : heroFam,
        isLeader ? "briefing_listen" : "briefing_chair",
        "none",
        false,
        !isLeader,
        2.0,
        3
      );

      b.addChair(-2.38, 0.25, Math.PI * 0.5, 2);
      b.addCharacter(-2.34, 0, 0.25, Math.PI * 0.5, subFam, "briefing_listen", "none", false, false, 2.7, 2);

      return b.buildInstance({
        cameraPos: new THREE.Vector3(0.45, 4.1, 6.2),
        cameraTarget: new THREE.Vector3(0, 0.85, -0.2),
        bgColor: 0x161d29,
        fogColor: 0x161d29,
        ambientIntensity: 1.08,
        keyIntensity: 2.05,
      });
    }

    // 2. SỞ CHỈ HUY · SA BÀN
    case "war_room_strategy": {
      b.addFloorBase(7.8, 5.8, b.mat(new THREE.MeshStandardMaterial({ color: 0x262e3d, roughness: 0.7 })), 0x111827);
      b.addCornerWalls(
        7.8,
        5.8,
        b.mat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })),
        steelMat,
        false
      );
      b.addEmblemPlaque(-2.5, 2.25, -2.74, 1);

      const screenGroup = new THREE.Group();
      screenGroup.position.set(0.2, 1.72, -2.74);
      const bezel = new THREE.Mesh(b.geo(new THREE.BoxGeometry(4.0, 1.62, 0.08)), steelMat);
      const screen = new THREE.Mesh(
        b.geo(new THREE.PlaneGeometry(3.8, 1.44)),
        b.mat(
          new THREE.MeshStandardMaterial({
            map: textures.tacticalMap,
            emissive: new THREE.Color(0x0ea5e9),
            emissiveIntensity: 0.42,
          })
        )
      );
      screen.position.z = 0.05;
      screenGroup.add(bezel, screen);
      b.addAsset(screenGroup, 1);

      b.addStandingFlag(2.95, -2.05, 2.6, 3);

      // 3D Tactical Sand Table with illuminated sector ring & radar sweep
      const sandTable = new THREE.Group();
      sandTable.position.set(0, 0, 0.22);
      const baseBox = new THREE.Mesh(b.geo(new THREE.BoxGeometry(3.3, 0.76, 2.15)), steelMat);
      baseBox.position.y = 0.38;
      baseBox.castShadow = true;
      const tray = new THREE.Mesh(
        b.geo(new THREE.BoxGeometry(3.0, 0.08, 1.85)),
        b.mat(new THREE.MeshStandardMaterial({ map: textures.tacticalMap, roughness: 0.55 }))
      );
      tray.position.y = 0.79;
      const ridge = new THREE.Mesh(
        b.geo(new THREE.ConeGeometry(0.45, 0.36, 8)),
        b.mat(new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.85 }))
      );
      ridge.position.set(-0.65, 0.96, -0.25);
      const holoRing = new THREE.Mesh(
        b.geo(new THREE.TorusGeometry(0.48, 0.015, 6, 28)).rotateX(Math.PI / 2),
        b.mat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 }))
      );
      holoRing.position.set(0.45, 0.86, 0.15);
      const pin2 = new THREE.Mesh(
        b.geo(new THREE.OctahedronGeometry(0.11, 0)),
        b.mat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: new THREE.Color(0xf59e0b), emissiveIntensity: 0.85 }))
      );
      pin2.position.set(0.45, 1.0, 0.15);
      sandTable.add(baseBox, tray, ridge, holoRing, pin2);
      b.addAsset(sandTable, 4);

      b.onUpdate((nowSec, _dt, reducedMotion) => {
        if (!reducedMotion) {
          pin2.rotation.y = nowSec * 1.8;
          pin2.position.y = 1.0 + Math.sin(nowSec * 3.0) * 0.04;
          holoRing.scale.setScalar(0.92 + Math.sin(nowSec * 2.5) * 0.08);
        }
      });

      const isCmd = spec.protagonistRole !== "reporter" || spec.isSeniorCommand;
      b.addCharacter(
        -0.35,
        0,
        -1.08,
        0.18,
        isCmd ? heroFam : supFam,
        "strategy_command",
        "pointer",
        false,
        isCmd,
        0.1,
        2
      );
      b.addCharacter(
        1.65,
        0,
        0.35,
        -Math.PI * 0.55,
        isCmd ? subFam : heroFam,
        isCmd ? "salute_report" : "strategy_command",
        "clipboard",
        false,
        !isCmd,
        1.4,
        3
      );
      b.addCharacter(-1.75, 0, 0.3, Math.PI * 0.5, peerFam, "inspect_walk", "clipboard", false, false, 2.3, 2);

      return b.buildInstance({
        cameraPos: new THREE.Vector3(0.3, 4.2, 6.0),
        cameraTarget: new THREE.Vector3(0, 0.85, 0),
        bgColor: 0x0f172a,
        fogColor: 0x0f172a,
        ambientColor: 0x93c5fd,
        ambientIntensity: 0.98,
        keyColor: 0xfef3c7,
        keyIntensity: 2.1,
      });
    }

    // 3. BÀN THAM MƯU & BÁO CÁO
    case "report_desk": {
      b.addFloorBase(7.4, 5.4, woodFloorMat, 0x3b2618);
      b.addFloorRug(4.0, 3.0, 0x1e3a5f, 0xd4af37);
      b.addCornerWalls(7.4, 5.4, wallMat, wainscotMat, true);
      b.addEmblemPlaque(0, 2.15, -2.54, 1);
      b.addPendantLamp(0, 2.85, -0.35, 1);
      b.addCornerPlant(-3.0, 1.8, 2);

      const bookshelf = new THREE.Group();
      bookshelf.position.set(-2.2, 0, -2.2);
      const shelfBox = new THREE.Mesh(b.geo(new THREE.BoxGeometry(1.35, 2.15, 0.45)), wainscotMat);
      shelfBox.position.y = 1.075;
      shelfBox.castShadow = true;
      const binder1 = new THREE.Mesh(b.geo(new THREE.BoxGeometry(0.18, 0.28, 0.3)), b.mat(new THREE.MeshStandardMaterial({ color: 0xb91c1c })));
      binder1.position.set(-0.3, 1.55, 0.12);
      const binder2 = new THREE.Mesh(b.geo(new THREE.BoxGeometry(0.18, 0.28, 0.3)), b.mat(new THREE.MeshStandardMaterial({ color: 0x15803d })));
      binder2.position.set(-0.08, 1.55, 0.12);
      bookshelf.add(shelfBox, binder1, binder2);
      b.addAsset(bookshelf, 2);
      b.addStandingFlag(2.55, -2.0, 2.55, 3);

      const desk = new THREE.Group();
      desk.position.set(0, 0, -0.35);
      const deskTop = new THREE.Mesh(b.geo(new THREE.BoxGeometry(2.5, 0.1, 1.2)), tableMat);
      deskTop.position.y = 0.76;
      deskTop.castShadow = true;
      const body = new THREE.Mesh(b.geo(new THREE.BoxGeometry(2.3, 0.72, 1.0)), wainscotMat);
      body.position.y = 0.36;
      const stack = new THREE.Mesh(b.geo(new THREE.BoxGeometry(0.34, 0.08, 0.42)), paperMat);
      stack.position.set(-0.55, 0.85, 0.12);
      const phone = new THREE.Mesh(b.geo(new THREE.BoxGeometry(0.2, 0.1, 0.22)), steelMat);
      phone.position.set(0.45, 0.86, 0.15);
      const lampStem = new THREE.Mesh(b.geo(new THREE.CylinderGeometry(0.03, 0.06, 0.35, 8)), goldMat);
      lampStem.position.set(0.85, 0.96, -0.2);
      const lampShade = new THREE.Mesh(
        b.geo(new THREE.ConeGeometry(0.16, 0.14, 10)),
        b.mat(new THREE.MeshStandardMaterial({ color: 0x15803d, emissive: new THREE.Color(0x22c55e), emissiveIntensity: 0.32 }))
      );
      lampShade.position.set(0.85, 1.14, -0.2);
      desk.add(deskTop, body, stack, phone, lampStem, lampShade);
      b.addAsset(desk, 4);

      const heroAtDesk = spec.protagonistRole === "leader" || spec.protagonistRole === "inspector";
      b.addChair(0, -1.2, 0, 2);
      b.addCharacter(
        0,
        0,
        -1.18,
        0,
        heroAtDesk ? heroFam : supFam,
        "desk_review",
        "none",
        false,
        heroAtDesk,
        0.1,
        2
      );
      b.addCharacter(
        0.2,
        0,
        1.18,
        Math.PI,
        heroAtDesk ? subFam : heroFam,
        "salute_report",
        "clipboard",
        false,
        !heroAtDesk,
        0.8,
        3
      );

      return b.buildInstance({
        cameraPos: new THREE.Vector3(2.0, 3.6, 5.5),
        cameraTarget: new THREE.Vector3(0, 0.85, -0.1),
        bgColor: 0x1a1c26,
        fogColor: 0x1a1c26,
        ambientIntensity: 1.05,
        keyIntensity: 2.05,
      });
    }

    // 4. SÂN ĐIỀU LỆNH ĐỘI NGŨ
    case "parade_drill": {
      b.addFloorBase(8.2, 6.2, concreteMat, 0x334155);
      const curb = new THREE.Mesh(
        b.geo(new THREE.BoxGeometry(8.2, 0.25, 0.35)),
        b.mat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.8 }))
      );
      curb.position.set(0, 0.125, -2.85);
      b.addAsset(curb, 1);

      // Ceremonial regimental backdrop arch / podium
      const facade = new THREE.Mesh(b.geo(new THREE.BoxGeometry(4.6, 1.9, 0.35)), wallMat);
      facade.position.set(0, 0.95, -2.6);
      facade.castShadow = true;
      b.addAsset(facade, 1);
      b.addEmblemPlaque(0, 1.45, -2.38, 1);

      b.addStandingFlag(-3.0, -2.35, 3.1, 2);
      b.addPineTree(3.25, -2.35, 1.05, 3);

      const isLead = spec.isOfficer || spec.protagonistRole === "leader" || spec.protagonistRole === "inspector";
      b.addCharacter(
        isLead ? 0 : -0.9,
        0,
        isLead ? 1.45 : 0.0,
        isLead ? -Math.PI * 0.15 : 0,
        heroFam,
        isLead ? "inspect_walk" : "march_drill",
        isLead ? "clipboard" : "none",
        true,
        true,
        0,
        4
      );
      const squadCoords: [number, number][] = [
        [-1.35, -0.6],
        [0, -0.6],
        [1.35, -0.6],
        [0.9, 0.55],
      ];
      squadCoords.forEach(([sx, sz], idx) => {
        if (!isLead && idx === 3) return;
        b.addCharacter(sx, 0, sz, 0, idx === 0 && !isLead ? peerFam : trooperFam, "march_drill", "none", true, false, 0, idx % 2 === 0 ? 2 : 3);
      });

      return b.buildInstance({
        cameraPos: new THREE.Vector3(2.4, 3.6, 6.4),
        cameraTarget: new THREE.Vector3(0, 0.85, 0.1),
        bgColor: 0x1e3547,
        fogColor: 0x1e3547,
        ambientColor: 0xe0f2fe,
        ambientIntensity: 1.15,
        keyColor: 0xfff7ed,
        keyIntensity: 2.2,
      });
    }

    // 5. THAO TRƯỜNG BẮN TẬP
    case "firing_range": {
      b.addFloorBase(8.2, 6.0, grassMat, 0x3b4d2b);
      const berm = new THREE.Mesh(
        b.geo(new THREE.BoxGeometry(8.2, 1.45, 1.1)),
        b.mat(new THREE.MeshStandardMaterial({ color: 0x785536, roughness: 0.95 }))
      );
      berm.position.set(0, 0.725, -2.45);
      berm.castShadow = true;
      b.addAsset(berm, 1);

      const targets: THREE.Group[] = [];
      for (const tx of [-1.8, 0, 1.8]) {
        const tg = new THREE.Group();
        tg.position.set(tx, 0, -1.75);
        const post = new THREE.Mesh(b.geo(new THREE.BoxGeometry(0.08, 0.7, 0.08)), wainscotMat);
        post.position.y = 0.35;
        const board = new THREE.Mesh(b.geo(new THREE.BoxGeometry(0.55, 0.72, 0.05)), paperMat);
        board.position.y = 0.95;
        const ring = new THREE.Mesh(
          b.geo(new THREE.CircleGeometry(0.18, 16)),
          b.mat(new THREE.MeshBasicMaterial({ color: 0xdc2626 }))
        );
        ring.position.set(0, 0.98, 0.03);
        tg.add(post, board, ring);
        b.addAsset(tg, 1);
        targets.push(tg);
      }

      const bagWall = new THREE.Mesh(
        b.geo(new THREE.BoxGeometry(5.6, 0.42, 0.58)),
        b.mat(new THREE.MeshStandardMaterial({ map: textures.sandbag, roughness: 0.92 }))
      );
      bagWall.position.set(0, 0.21, 0.55);
      bagWall.castShadow = true;
      b.addAsset(bagWall, 4);

      b.onUpdate((nowSec, _dt, reducedMotion) => {
        if (!reducedMotion) {
          targets.forEach((tg, idx) => {
            tg.rotation.x = Math.sin(nowSec * 3.2 + idx * 1.4) > 0.92 ? -0.14 : 0;
          });
        }
      });

      const isSupervisor = spec.isOfficer || spec.protagonistRole === "inspector" || spec.protagonistRole === "leader";
      b.addCharacter(
        isSupervisor ? 2.1 : 0,
        0,
        1.35,
        isSupervisor ? -Math.PI * 0.75 : Math.PI,
        heroFam,
        isSupervisor ? "inspect_walk" : "aim_rifle",
        isSupervisor ? "clipboard" : "rifle",
        true,
        true,
        0,
        4
      );
      b.addCharacter(-1.45, 0, 1.35, Math.PI, trooperFam, "aim_rifle", "rifle", true, false, 0.5, 2);
      if (isSupervisor) {
        b.addCharacter(0, 0, 1.35, Math.PI, trooperFam, "aim_rifle", "rifle", true, false, 1.2, 3);
      }

      return b.buildInstance({
        cameraPos: new THREE.Vector3(2.8, 3.8, 6.2),
        cameraTarget: new THREE.Vector3(0, 0.85, -0.2),
        bgColor: 0x1e362f,
        fogColor: 0x1e362f,
        ambientIntensity: 1.15,
        keyIntensity: 2.2,
      });
    }

    // 6. BÃI RÈN LUYỆN THỂ LỰC
    case "physical_training": {
      b.addFloorBase(8.0, 5.8, grassMat, 0x3b4d2b);
      b.addPineTree(-3.2, -2.1, 1.1, 2);
      b.addPineTree(3.2, -2.0, 1.0, 3);

      const rig = new THREE.Group();
      rig.position.set(0, 0, -1.8);
      for (const px of [-1.2, 1.2]) {
        const post = new THREE.Mesh(b.geo(new THREE.CylinderGeometry(0.055, 0.055, 2.2, 8)), steelMat);
        post.position.set(px, 1.1, 0);
        post.castShadow = true;
        rig.add(post);
      }
      const bar = new THREE.Mesh(b.geo(new THREE.CylinderGeometry(0.035, 0.035, 2.5, 8)), steelMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.y = 2.12;
      rig.add(bar);
      b.addAsset(rig, 1);

      b.addCharacter(0, 0, 0.85, 0, heroFam, spec.isOfficer ? "inspect_walk" : "pt_exercise", spec.isOfficer ? "clipboard" : "none", spec.isOfficer, true, 0, 4);
      b.addCharacter(-1.4, 0, -0.1, 0, trooperFam, "pt_exercise", "none", false, false, 0.1, 2);
      b.addCharacter(1.4, 0, -0.1, 0, trooperFam, "pt_exercise", "none", false, false, 0.1, 3);

      return b.buildInstance({
        cameraPos: new THREE.Vector3(1.8, 3.6, 6.0),
        cameraTarget: new THREE.Vector3(0, 0.9, 0.1),
        bgColor: 0x19342d,
        fogColor: 0x19342d,
        ambientIntensity: 1.15,
        keyIntensity: 2.2,
      });
    }

    // 7. ĐƯỜNG HÀNH QUÂN DÃ NGOẠI
    case "field_march": {
      b.addFloorBase(7.8, 6.2, trailMat, 0x3f4f2f);
      const scrollTrees: THREE.Group[] = [];
      for (const [tx, tz, sc] of [
        [-2.7, -2.0, 1.05],
        [-2.9, 1.0, 0.9],
        [2.7, -1.2, 1.15],
        [2.9, 1.8, 0.95],
      ] as const) {
        const tg = b.addPineTree(tx, tz, sc, tx < 0 ? 2 : 3);
        scrollTrees.push(tg);
      }

      b.onUpdate((_nowSec, dt, reducedMotion) => {
        if (!reducedMotion) {
          textures.trailDirt.offset.y = (textures.trailDirt.offset.y - dt * 0.75 + 1) % 1;
          for (const t of scrollTrees) {
            t.position.z += dt * 1.9;
            if (t.position.z > 2.8) t.position.z = -2.8;
          }
        }
      });

      b.addCharacter(0, 0, 0.8, 0, heroFam, "field_march_pack", spec.isOfficer ? "clipboard" : "rucksack", true, true, 0, 4);
      b.addCharacter(-0.9, 0, -0.5, 0, peerFam, "field_march_pack", "rucksack", true, false, 1.2, 2);
      b.addCharacter(0.85, 0, -1.3, 0, trooperFam, "field_march_pack", "rucksack", true, false, 2.4, 3);

      return b.buildInstance({
        cameraPos: new THREE.Vector3(2.8, 3.3, 5.4),
        cameraTarget: new THREE.Vector3(0, 0.85, 0),
        bgColor: 0x183024,
        fogColor: 0x183024,
        ambientIntensity: 1.1,
        keyIntensity: 2.1,
      });
    }

    // 8. NỘI VỤ DOANH TRẠI (Officers inspect; Enlisted fold blankets)
    case "barracks_interior": {
      b.addFloorBase(7.6, 5.6, woodFloorMat, 0x3b2618);
      b.addCornerWalls(7.6, 5.6, wallMat, wainscotMat, true);
      b.addPendantLamp(0, 2.85, -0.3, 1);

      const blanketMat = b.mat(new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.9 }));
      for (const bx of [-2.0, 2.0]) {
        const bunk = new THREE.Group();
        bunk.position.set(bx, 0, -1.2);
        for (const px of [-0.6, 0.6]) {
          for (const pz of [-0.95, 0.95]) {
            const post = new THREE.Mesh(b.geo(new THREE.CylinderGeometry(0.035, 0.035, 1.9, 8)), steelMat);
            post.position.set(px, 0.95, pz);
            bunk.add(post);
          }
        }
        for (const by of [0.46, 1.38]) {
          const bed = new THREE.Mesh(b.geo(new THREE.BoxGeometry(1.22, 0.1, 1.9)), paperMat);
          bed.position.y = by;
          bed.castShadow = true;
          const blanket = new THREE.Mesh(b.geo(new THREE.BoxGeometry(0.54, 0.24, 0.62)), blanketMat);
          blanket.position.set(0, by + 0.16, -0.42);
          blanket.castShadow = true;
          bunk.add(bed, blanket);
        }
        b.addAsset(bunk, bx < 0 ? 2 : 3);
      }

      const isInspector = spec.isOfficer || spec.protagonistRole === "inspector" || spec.protagonistRole === "leader";
      b.addCharacter(
        isInspector ? 0 : -0.85,
        0,
        isInspector ? 0.55 : -0.3,
        isInspector ? 0.35 : -Math.PI * 0.45,
        heroFam,
        isInspector ? "inspect_walk" : "fold_blanket",
        isInspector ? "clipboard" : "none",
        isInspector,
        true,
        0,
        4
      );
      b.addCharacter(0.9, 0, -0.3, Math.PI * 0.45, trooperFam, "fold_blanket", "none", false, false, 1.3, 3);

      return b.buildInstance({
        cameraPos: new THREE.Vector3(0.5, 3.8, 5.8),
        cameraTarget: new THREE.Vector3(0, 0.85, -0.4),
        bgColor: 0x1a222b,
        fogColor: 0x1a222b,
        ambientIntensity: 1.05,
        keyIntensity: 2.0,
      });
    }

    // 9. GIẢNG ĐƯỜNG CHÍNH TRỊ · QUÂN SỰ
    case "classroom_study": {
      b.addFloorBase(7.6, 5.6, woodFloorMat, 0x3b2618);
      b.addCornerWalls(7.6, 5.6, wallMat, wainscotMat, true);
      b.addPendantLamp(0, 2.85, 0.2, 1);

      const boardGroup = new THREE.Group();
      boardGroup.position.set(0.2, 1.72, -2.54);
      const boardFrame = new THREE.Mesh(b.geo(new THREE.BoxGeometry(3.2, 1.45, 0.08)), wainscotMat);
      const boardFace = new THREE.Mesh(
        b.geo(new THREE.PlaneGeometry(3.0, 1.28)),
        b.mat(new THREE.MeshStandardMaterial({ map: textures.chalkboard, roughness: 0.78 }))
      );
      boardFace.position.z = 0.045;
      boardGroup.add(boardFrame, boardFace);
      b.addAsset(boardGroup, 1);

      const podium = new THREE.Mesh(b.geo(new THREE.BoxGeometry(0.75, 1.02, 0.55)), wainscotMat);
      podium.position.set(1.65, 0.51, -1.65);
      podium.castShadow = true;
      b.addAsset(podium, 3);

      for (const [dx, dz] of [
        [-1.3, 0.25],
        [0.8, 0.25],
        [-1.3, 1.45],
      ] as const) {
        const dMesh = new THREE.Mesh(b.geo(new THREE.BoxGeometry(1.3, 0.7, 0.55)), tableMat);
        dMesh.position.set(dx, 0.35, dz);
        dMesh.castShadow = true;
        b.addAsset(dMesh, dx < 0 ? 2 : 3);
      }

      const heroTeaches = spec.isOfficer || spec.protagonistRole === "leader" || spec.protagonistRole === "inspector";
      b.addCharacter(
        0.55,
        0,
        -1.5,
        0.1,
        heroTeaches ? heroFam : supFam,
        "lecture_teach",
        "pointer",
        false,
        heroTeaches,
        0.1,
        2
      );
      b.addCharacter(
        -1.3,
        0,
        0.78,
        Math.PI,
        heroTeaches ? trooperFam : heroFam,
        "lecture_study",
        "none",
        false,
        !heroTeaches,
        0.9,
        4
      );
      b.addCharacter(0.8, 0, 0.78, Math.PI, peerFam, "lecture_study", "none", false, false, 1.9, 3);

      return b.buildInstance({
        cameraPos: new THREE.Vector3(-0.5, 3.9, 5.9),
        cameraTarget: new THREE.Vector3(0, 0.9, -0.3),
        bgColor: 0x162226,
        fogColor: 0x162226,
        ambientIntensity: 1.05,
        keyIntensity: 2.0,
      });
    }

    // 10. KHU BẢO QUẢN TRANG BỊ (Officers inspect; Troops maintain gear)
    case "armory_equipment": {
      b.addFloorBase(7.6, 5.4, concreteMat, 0x1e293b);
      b.addCornerWalls(7.6, 5.4, wallMat, steelMat, true);
      b.addPendantLamp(0.2, 2.85, -0.4, 1);

      const rack = new THREE.Mesh(b.geo(new THREE.BoxGeometry(1.8, 1.5, 0.4)), wainscotMat);
      rack.position.set(-1.9, 0.75, -1.9);
      rack.castShadow = true;
      b.addAsset(rack, 2);

      const bench = new THREE.Group();
      bench.position.set(0.3, 0, -0.5);
      const bTop = new THREE.Mesh(b.geo(new THREE.BoxGeometry(2.6, 0.12, 0.9)), steelMat);
      bTop.position.y = 0.78;
      bTop.castShadow = true;
      const crateProp = new THREE.Mesh(b.geo(new THREE.BoxGeometry(0.45, 0.22, 0.35)), crateMat);
      crateProp.position.set(-0.6, 0.95, 0);
      bench.add(bTop, crateProp);
      b.addAsset(bench, 4);

      if (spec.isOfficer) {
        b.addCharacter(-0.9, 0, 0.65, 0.45, heroFam, "inspect_walk", "clipboard", true, true, 0, 4);
        b.addCharacter(0.2, 0, -1.2, 0, trooperFam, "workbench_clean", "wrench", false, false, 0.6, 2);
        b.addCharacter(1.25, 0, -1.2, -0.35, trooperFam, "workbench_clean", "none", false, false, 1.6, 3);
      } else {
        b.addCharacter(0.15, 0, -1.2, 0, heroFam, "workbench_clean", "wrench", false, true, 0, 4);
        b.addCharacter(1.25, 0, -1.2, -0.35, trooperFam, "workbench_clean", "none", false, false, 1.6, 3);
      }

      return b.buildInstance({
        cameraPos: new THREE.Vector3(1.5, 3.6, 5.6),
        cameraTarget: new THREE.Vector3(0.2, 0.85, -0.4),
        bgColor: 0x17202b,
        fogColor: 0x17202b,
        ambientIntensity: 1.05,
        keyIntensity: 2.0,
      });
    }

    // 11. KHO HẬU CẦN & BẢO ĐẢM (Officers inspect inventory; Enlisted move crates)
    case "logistics_supply": {
      b.addFloorBase(7.8, 5.8, concreteMat, 0x334155);
      for (const [cx, cy, cz] of [
        [-2.2, 0.45, -1.5],
        [-2.2, 1.35, -1.5],
        [-1.1, 0.45, -1.5],
        [2.2, 0.45, -1.2],
      ] as const) {
        const crate = new THREE.Mesh(b.geo(new THREE.BoxGeometry(0.9, 0.9, 0.9)), crateMat);
        crate.position.set(cx, cy, cz);
        crate.castShadow = true;
        b.addAsset(crate, cx < 0 ? 2 : 3);
      }

      const heroDirects = spec.isOfficer || spec.protagonistRole !== "member";
      b.addCharacter(
        -0.4,
        0,
        0.65,
        0.25,
        heroFam,
        heroDirects ? "inspect_walk" : "carry_crate",
        heroDirects ? "clipboard" : "crate",
        true,
        true,
        0,
        4
      );
      b.addCharacter(1.15, 0, 0.15, -0.4, trooperFam, "carry_crate", "crate", true, false, 1.2, 3);

      return b.buildInstance({
        cameraPos: new THREE.Vector3(2.0, 3.7, 5.9),
        cameraTarget: new THREE.Vector3(0, 0.85, -0.2),
        bgColor: 0x1a2621,
        fogColor: 0x1a2621,
        ambientIntensity: 1.1,
        keyIntensity: 2.1,
      });
    }

    // 12. TRẠM QUÂN Y & SƠ CỨU
    case "first_aid_clinic": {
      b.addFloorBase(7.6, 5.4, concreteMat, 0x334155);
      b.addCornerWalls(7.6, 5.4, paperMat, steelMat, true);

      const crossMat = b.mat(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      const cross = new THREE.Group();
      cross.position.set(0, 1.85, -2.52);
      cross.add(
        new THREE.Mesh(b.geo(new THREE.BoxGeometry(0.6, 0.18, 0.04)), crossMat),
        new THREE.Mesh(b.geo(new THREE.BoxGeometry(0.18, 0.6, 0.04)), crossMat)
      );
      b.addAsset(cross, 1);

      const cot = new THREE.Group();
      cot.position.set(0, 0, -0.4);
      const mattress = new THREE.Mesh(b.geo(new THREE.BoxGeometry(2.0, 0.18, 0.95)), paperMat);
      mattress.position.y = 0.56;
      mattress.castShadow = true;
      const frame = new THREE.Mesh(b.geo(new THREE.BoxGeometry(2.08, 0.45, 0.98)), steelMat);
      frame.position.y = 0.24;
      cot.add(frame, mattress);
      b.addAsset(cot, 4);

      b.addCharacter(-0.3, 0, 0.45, Math.PI, heroFam, "first_aid", "medkit", false, true, 0, 4);
      b.addCharacter(0.95, 0, 0.45, Math.PI * 0.85, peerFam, "inspect_walk", "clipboard", false, false, 1.1, 3);

      return b.buildInstance({
        cameraPos: new THREE.Vector3(1.5, 3.6, 5.6),
        cameraTarget: new THREE.Vector3(0, 0.85, -0.3),
        bgColor: 0x16252c,
        fogColor: 0x16252c,
        ambientIntensity: 1.15,
        keyIntensity: 2.0,
      });
    }

    // 13. VỌNG GÁC & TRỰC BAN (Enlisted stands post; Junior Officer inspects post with clipboard)
    case "guard_duty": {
      b.addFloorBase(7.8, 5.8, concreteMat, 0x262e3d);
      const booth = new THREE.Group();
      booth.position.set(-1.9, 0, -1.2);
      const body = new THREE.Mesh(b.geo(new THREE.BoxGeometry(1.45, 2.2, 1.45)), wallMat);
      body.position.y = 1.1;
      body.castShadow = true;
      const win = new THREE.Mesh(
        b.geo(new THREE.BoxGeometry(0.8, 0.65, 0.08)),
        b.mat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: new THREE.Color(0xfbbf24), emissiveIntensity: 0.45 }))
      );
      win.position.set(0, 1.45, 0.72);
      const roof = new THREE.Mesh(
        b.geo(new THREE.ConeGeometry(1.25, 0.7, 4)),
        b.mat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.72 }))
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 2.55;
      booth.add(body, win, roof);
      b.addAsset(booth, 2);

      const gate = new THREE.Group();
      gate.position.set(-0.7, 0.88, 0.2);
      const arm = new THREE.Mesh(b.geo(new THREE.CylinderGeometry(0.045, 0.045, 3.2, 8)), paperMat);
      arm.rotation.z = Math.PI / 2;
      arm.position.x = 1.6;
      gate.add(arm);
      b.addAsset(gate, 3);

      b.addStandingFlag(2.5, -1.8, 2.7, 3);

      if (spec.isOfficer) {
        // Enlisted sentry stands watch; Officer hero inspects the guard post
        b.addCharacter(-0.6, 0, 0.9, 0.2, "enlisted_2", "salute_report", "rifle", true, false, 0.3, 2);
        b.addCharacter(0.85, 0, 1.05, -0.55, heroFam, "inspect_walk", "clipboard", true, true, 0, 4);
      } else {
        b.addCharacter(0.35, 0, 0.9, 0.1, heroFam, "guard_watch", "rifle", true, true, 0, 4);
      }

      return b.buildInstance({
        cameraPos: new THREE.Vector3(2.2, 3.5, 5.9),
        cameraTarget: new THREE.Vector3(0, 0.9, -0.2),
        bgColor: 0x121b2b,
        fogColor: 0x121b2b,
        ambientIntensity: 1.05,
        keyIntensity: 2.0,
      });
    }

    // 14. KHU TĂNG GIA SẢN XUẤT
    case "farm_production": {
      b.addFloorBase(7.8, 5.8, grassMat, 0x3b4d2b);
      const soilMat = b.mat(new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.92 }));
      const leafMat = b.mat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.72 }));
      for (const bz of [-1.2, 0.6]) {
        const bed = new THREE.Group();
        bed.position.set(-0.6, 0, bz);
        const dirt = new THREE.Mesh(b.geo(new THREE.BoxGeometry(3.2, 0.16, 1.05)), soilMat);
        dirt.position.y = 0.08;
        dirt.receiveShadow = true;
        bed.add(dirt);
        for (let x = -1.2; x <= 1.21; x += 0.6) {
          const plant = new THREE.Mesh(b.geo(new THREE.IcosahedronGeometry(0.18, 1)), leafMat);
          plant.position.set(x, 0.26, 0);
          plant.castShadow = true;
          bed.add(plant);
        }
        b.addAsset(bed, bz < 0 ? 1 : 4);
      }
      b.addPineTree(2.8, -1.8, 1.05, 3);

      b.addCharacter(-0.6, 0, 1.45, Math.PI, heroFam, spec.isOfficer ? "inspect_walk" : "garden_tend", spec.isOfficer ? "clipboard" : "watering_can", spec.isOfficer, true, 0, 4);
      b.addCharacter(1.5, 0, -0.35, -Math.PI * 0.5, trooperFam, "garden_tend", "watering_can", false, false, 1.4, 3);

      return b.buildInstance({
        cameraPos: new THREE.Vector3(2.2, 3.6, 5.9),
        cameraTarget: new THREE.Vector3(0, 0.75, 0),
        bgColor: 0x1c3528,
        fogColor: 0x1c3528,
        ambientIntensity: 1.15,
        keyIntensity: 2.2,
      });
    }

    // 15. KIỂM TRA THỰC ĐỊA ĐƠN VỊ (featuring 3D Military Command Jeep)
    case "field_inspection":
    default: {
      b.addFloorBase(8.0, 6.0, concreteMat, 0x334155);
      b.addStandingFlag(-2.85, -2.15, 2.85, 2);
      b.addPineTree(3.0, -2.15, 1.05, 3);
      b.addCommandJeep(1.9, -0.75, -0.45, 3);

      b.addCharacter(-0.65, 0, 0.85, 0.35, heroFam, "inspect_walk", "clipboard", true, true, 0, 4);
      b.addCharacter(0.85, 0, 0.65, -0.75, subFam, "salute_report", "none", true, false, 0.5, 3);
      b.addCharacter(-1.65, 0, -0.5, 0.3, trooperFam, "salute_report", "none", true, false, 1.3, 2);

      return b.buildInstance({
        cameraPos: new THREE.Vector3(2.2, 3.6, 6.1),
        cameraTarget: new THREE.Vector3(0.1, 0.85, -0.1),
        bgColor: 0x182b38,
        fogColor: 0x182b38,
        ambientIntensity: 1.12,
        keyIntensity: 2.15,
      });
    }
  }
}
