import * as THREE from "three";
import { getDutyUniformStyle, getShoulderBoardTexture } from "./DutyUniformSync";

export type DutyPoseKind =
  | "briefing_chair"
  | "briefing_listen"
  | "strategy_command"
  | "desk_review"
  | "salute_report"
  | "march_drill"
  | "inspect_walk"
  | "aim_rifle"
  | "pt_exercise"
  | "field_march_pack"
  | "fold_blanket"
  | "lecture_study"
  | "lecture_teach"
  | "workbench_clean"
  | "carry_crate"
  | "first_aid"
  | "guard_watch"
  | "garden_tend";

export type DutyCharacterProp =
  | "none"
  | "clipboard"
  | "pointer"
  | "rifle"
  | "rucksack"
  | "crate"
  | "wrench"
  | "medkit"
  | "watering_can";

export type DutyCharacterOptions = {
  familyId: string;
  pose: DutyPoseKind;
  prop?: DutyCharacterProp;
  wearCap?: boolean;
  phaseOffset?: number;
  skinTone?: number;
  hairColor?: number;
  isProtagonist?: boolean;
};

const DEFAULT_SKINS = [0xf2c29b, 0xebba92, 0xe8b48b, 0xf5caa6];
const DEFAULT_HAIRS = [0x1c1917, 0x292524, 0x332721, 0x171717];

export class DutyCharacterRig {
  readonly group = new THREE.Group();

  private readonly hipGroup = new THREE.Group();
  private readonly torsoGroup = new THREE.Group();
  private readonly headGroup = new THREE.Group();
  private readonly leftArm = new THREE.Group();
  private readonly rightArm = new THREE.Group();
  private readonly leftLeg = new THREE.Group();
  private readonly rightLeg = new THREE.Group();
  private readonly rifleGroup?: THREE.Group;

  private readonly pose: DutyPoseKind;
  private readonly phaseOffset: number;

  private readonly disposableGeos: THREE.BufferGeometry[] = [];
  private readonly disposableMats: THREE.Material[] = [];

  constructor(options: DutyCharacterOptions) {
    this.pose = options.pose;
    this.phaseOffset = options.phaseOffset ?? 0;

    const style = getDutyUniformStyle(options.familyId);
    const isOfficer =
      style.familyId.startsWith("junior_") ||
      style.familyId.startsWith("field_") ||
      style.familyId.startsWith("general_") ||
      style.familyId.startsWith("endgame_");
    const isGeneralOrSupreme =
      style.familyId.startsWith("general_") || style.familyId.startsWith("endgame_");

    const seedIdx = Math.abs(Math.round((options.phaseOffset ?? 0) * 10)) % DEFAULT_SKINS.length;
    const skinHex = options.skinTone ?? DEFAULT_SKINS[seedIdx];
    const hairHex = options.hairColor ?? DEFAULT_HAIRS[seedIdx];

    const skinMat = this.mat(new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.58 }));
    const cheekMat = this.mat(new THREE.MeshStandardMaterial({ color: 0xf4a09c, roughness: 0.65 }));
    const hairMat = this.mat(new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.85 }));
    const whiteMat = this.mat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }));
    const eyeMat = this.mat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 }));
    const jacketMat = this.mat(new THREE.MeshStandardMaterial({ color: style.jacketColor, roughness: 0.64 }));
    const trouserMat = this.mat(new THREE.MeshStandardMaterial({ color: style.trouserColor, roughness: 0.78 }));
    const collarMat = this.mat(new THREE.MeshStandardMaterial({ color: style.collarColor, roughness: 0.58 }));
    const btnMat = this.mat(
      new THREE.MeshStandardMaterial({ color: style.buttonColor, roughness: 0.3, metalness: 0.68 })
    );
    const trimMat = this.mat(
      new THREE.MeshStandardMaterial({
        color: style.trimColor ?? style.jacketColor,
        roughness: 0.32,
        metalness: style.trimColor ? 0.58 : 0.1,
      })
    );
    const bootMat = this.mat(new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.45, metalness: 0.2 }));
    const beltMat = this.mat(new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.62 }));

    this.group.add(this.hipGroup);

    // Articulated high-poly legs, trouser seam/stripe, combat dress shoes
    const thighGeo = this.geo(new THREE.CapsuleGeometry(0.072, 0.36, 6, 12));
    const bootGeo = this.geo(new THREE.BoxGeometry(0.125, 0.095, 0.215));
    const bootCapGeo = this.geo(new THREE.SphereGeometry(0.062, 10, 8));
    const stripeGeo = this.geo(new THREE.BoxGeometry(0.018, 0.42, 0.032));

    for (const [legGroup, sx] of [
      [this.leftLeg, 0.095],
      [this.rightLeg, -0.095],
    ] as const) {
      legGroup.position.set(sx, 0.52, 0);
      const legMesh = new THREE.Mesh(thighGeo, trouserMat);
      legMesh.position.y = -0.22;
      legMesh.castShadow = true;
      legMesh.receiveShadow = true;
      legGroup.add(legMesh);

      if (style.trouserStripe && style.trimColor) {
        const stripe = new THREE.Mesh(stripeGeo, trimMat);
        stripe.position.set(sx > 0 ? 0.07 : -0.07, -0.22, 0);
        legGroup.add(stripe);
      }

      const boot = new THREE.Mesh(bootGeo, bootMat);
      boot.position.set(0, -0.45, 0.035);
      boot.castShadow = true;
      const toeCap = new THREE.Mesh(bootCapGeo, bootMat);
      toeCap.scale.set(1, 0.72, 1.15);
      toeCap.position.set(0, -0.455, 0.12);
      legGroup.add(boot, toeCap);
      this.hipGroup.add(legGroup);
    }

    // Heroic tailored tunic torso (clean non-coplanar Z depths so buttons/pockets never flicker)
    this.torsoGroup.position.set(0, 0.52, 0);
    this.hipGroup.add(this.torsoGroup);

    const chest = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.39, 0.46, 0.22)), jacketMat);
    chest.position.y = 0.25;
    chest.castShadow = true;
    chest.receiveShadow = true;
    this.torsoGroup.add(chest);

    const shouldersBar = new THREE.Mesh(this.geo(new THREE.CapsuleGeometry(0.096, 0.34, 6, 12)), jacketMat);
    shouldersBar.rotation.z = Math.PI / 2;
    shouldersBar.position.set(0, 0.43, 0);
    shouldersBar.castShadow = true;
    this.torsoGroup.add(shouldersBar);

    // Tailored lower tunic skirt below waist belt
    const tunicSkirt = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.405, 0.14, 0.232)), jacketMat);
    tunicSkirt.position.y = 0.015;
    tunicSkirt.castShadow = true;
    this.torsoGroup.add(tunicSkirt);

    // Dress belt + brass buckle
    const belt = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.415, 0.052, 0.242)), beltMat);
    belt.position.y = 0.088;
    const buckle = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.08, 0.058, 0.025)), btnMat);
    buckle.position.set(0, 0.088, 0.125);
    this.torsoGroup.add(belt, buckle);

    // Placket + gold ceremonial piping + embossed buttons (stepped Z to prevent coplanar Z-fighting)
    const placket = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.036, 0.42, 0.014)), jacketMat);
    placket.position.set(0, 0.24, 0.115);
    this.torsoGroup.add(placket);

    if (style.goldPiping && style.trimColor) {
      const piping = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.014, 0.44, 0.012)), trimMat);
      piping.position.set(0.015, 0.24, 0.122);
      this.torsoGroup.add(piping);
    }

    const buttonGeo = this.geo(new THREE.CylinderGeometry(0.019, 0.019, 0.014, 12));
    buttonGeo.rotateX(Math.PI / 2);
    for (let b = 0; b < 4; b++) {
      const btn = new THREE.Mesh(buttonGeo, btnMat);
      btn.position.set(0, 0.135 + b * 0.092, 0.132);
      this.torsoGroup.add(btn);
    }

    // Miniature Officer Medal Ribbon Bar on Left Chest (+X)
    if (isOfficer) {
      const rackBacking = new THREE.Mesh(
        this.geo(new THREE.BoxGeometry(0.11, 0.036, 0.012)),
        this.mat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }))
      );
      rackBacking.position.set(0.11, 0.365, 0.117);
      this.torsoGroup.add(rackBacking);

      const ribbonColors = [0xdc2626, 0xfacc15, 0x2563eb];
      ribbonColors.forEach((col, rIdx) => {
        const bar = new THREE.Mesh(
          this.geo(new THREE.BoxGeometry(0.032, 0.024, 0.008)),
          this.mat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }))
        );
        bar.position.set(0.075 + rIdx * 0.034, 0.365, 0.124);
        this.torsoGroup.add(bar);
      });
    }

    // Ceremonial gold shoulder cord (aiguillette) for Generals & Supreme Command
    if (isGeneralOrSupreme && style.trimColor) {
      const cord = new THREE.Mesh(this.geo(new THREE.TorusGeometry(0.075, 0.012, 8, 16)), trimMat);
      cord.position.set(-0.12, 0.36, 0.118);
      cord.rotation.y = 0.25;
      this.torsoGroup.add(cord);
    }

    // Chest / Hip Flap Pockets matching Quân Phục art
    if (style.chestPockets) {
      const pGeo = this.geo(new THREE.BoxGeometry(0.11, 0.105, 0.016));
      for (const px of [-0.11, 0.11]) {
        const pocket = new THREE.Mesh(pGeo, jacketMat);
        pocket.position.set(px, 0.295, 0.118);
        const pBtn = new THREE.Mesh(buttonGeo, btnMat);
        pBtn.scale.setScalar(0.75);
        pBtn.position.set(px, 0.32, 0.13);
        this.torsoGroup.add(pocket, pBtn);
      }
    }
    if (style.hipPockets) {
      const hGeo = this.geo(new THREE.BoxGeometry(0.12, 0.06, 0.016));
      for (const px of [-0.11, 0.11]) {
        const pocket = new THREE.Mesh(hGeo, jacketMat);
        pocket.position.set(px, 0.035, 0.12);
        const pBtn = new THREE.Mesh(buttonGeo, btnMat);
        pBtn.scale.setScalar(0.75);
        pBtn.position.set(px, 0.042, 0.132);
        this.torsoGroup.add(pocket, pBtn);
      }
    }

    // Authentic Military Collar
    if (style.collarStyle === "stand") {
      const collar = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(0.095, 0.104, 0.088, 16)), collarMat);
      collar.position.set(0, 0.51, 0.01);
      this.torsoGroup.add(collar);

      if (style.trimColor) {
        const cTrim = new THREE.Mesh(this.geo(new THREE.TorusGeometry(0.097, 0.009, 8, 18)), trimMat);
        cTrim.rotation.x = Math.PI / 2;
        cTrim.position.set(0, 0.552, 0.01);
        this.torsoGroup.add(cTrim);
      }
      if (style.laurelCollar) {
        const leafGeo = this.geo(new THREE.BoxGeometry(0.042, 0.017, 0.012));
        for (const lx of [-0.048, 0.048]) {
          const laurel = new THREE.Mesh(leafGeo, trimMat);
          laurel.position.set(lx, 0.515, 0.1);
          laurel.rotation.z = lx > 0 ? 0.38 : -0.38;
          this.torsoGroup.add(laurel);
        }
      }
    } else {
      for (const lx of [-0.055, 0.055]) {
        const lapel = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.082, 0.065, 0.024)), collarMat);
        lapel.position.set(lx, 0.49, 0.088);
        lapel.rotation.z = lx > 0 ? -0.38 : 0.38;
        lapel.rotation.y = lx > 0 ? 0.25 : -0.25;
        this.torsoGroup.add(lapel);
      }
    }

    // Proud 3D Shoulder Boards Synced directly to Quân Phục (/assets/uniforms/shoulder-boards/<familyId>.png)
    const shoulderTex = getShoulderBoardTexture(style.familyId);
    const backingMat = this.mat(
      new THREE.MeshStandardMaterial({ color: style.shoulderBackingColor, roughness: 0.68 })
    );
    const shoulderTopMat = this.mat(
      new THREE.MeshStandardMaterial({
        map: shoulderTex,
        transparent: true,
        alphaTest: 0.2,
        roughness: 0.38,
        metalness: 0.22,
      })
    );

    const backingGeo = this.geo(new THREE.BoxGeometry(0.16, 0.02, 0.07));
    const leftBoardGroup = new THREE.Group();
    leftBoardGroup.position.set(0.188, 0.514, 0);
    leftBoardGroup.rotation.z = -0.18;
    const lBacking = new THREE.Mesh(backingGeo, backingMat);
    const lFaceGeo = this.geo(new THREE.PlaneGeometry(0.162, 0.07));
    lFaceGeo.rotateX(-Math.PI / 2);
    lFaceGeo.rotateY(Math.PI);
    const lFace = new THREE.Mesh(lFaceGeo, shoulderTopMat);
    lFace.position.y = 0.012;
    leftBoardGroup.add(lBacking, lFace);

    const rightBoardGroup = new THREE.Group();
    rightBoardGroup.position.set(-0.188, 0.514, 0);
    rightBoardGroup.rotation.z = 0.18;
    const rBacking = new THREE.Mesh(backingGeo, backingMat);
    const rFaceGeo = this.geo(new THREE.PlaneGeometry(0.162, 0.07));
    rFaceGeo.rotateX(-Math.PI / 2);
    const rFace = new THREE.Mesh(rFaceGeo, shoulderTopMat);
    rFace.position.y = 0.012;
    rightBoardGroup.add(rBacking, rFace);

    this.torsoGroup.add(leftBoardGroup, rightBoardGroup);

    // Hero protagonist golden ground ring (hover-free Y offset at 0.016)
    if (options.isProtagonist) {
      const halo = new THREE.Mesh(
        this.geo(new THREE.RingGeometry(0.32, 0.39, 32)).rotateX(-Math.PI / 2),
        this.mat(
          new THREE.MeshBasicMaterial({
            color: style.trimColor ?? 0xfacc15,
            transparent: true,
            opacity: 0.5,
          })
        )
      );
      halo.position.y = 0.018;
      this.group.add(halo);
    }

    // Neck & High-Poly Expressive Head (ears, nose, eyebrows, sclera/pupils, cheeks, hair, cap)
    this.headGroup.position.set(0, 0.55, 0);
    this.torsoGroup.add(this.headGroup);

    const neck = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(0.06, 0.068, 0.09, 12)), skinMat);
    neck.position.y = 0.03;
    const head = new THREE.Mesh(this.geo(new THREE.SphereGeometry(0.136, 18, 16)), skinMat);
    head.position.y = 0.15;
    head.castShadow = true;
    const nose = new THREE.Mesh(this.geo(new THREE.ConeGeometry(0.02, 0.044, 6)), skinMat);
    nose.rotation.x = Math.PI * 0.4;
    nose.position.set(0, 0.142, 0.136);
    this.headGroup.add(neck, head, nose);

    for (const ex of [-0.048, 0.048]) {
      const sclera = new THREE.Mesh(this.geo(new THREE.SphereGeometry(0.021, 8, 8)), whiteMat);
      sclera.position.set(ex, 0.16, 0.118);
      const pupil = new THREE.Mesh(this.geo(new THREE.SphereGeometry(0.013, 8, 8)), eyeMat);
      pupil.position.set(ex * 1.02, 0.16, 0.132);
      const brow = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.042, 0.01, 0.012)), hairMat);
      brow.position.set(ex, 0.19, 0.125);
      const cheek = new THREE.Mesh(this.geo(new THREE.SphereGeometry(0.022, 6, 6)), cheekMat);
      cheek.position.set(ex * 1.48, 0.122, 0.112);
      const ear = new THREE.Mesh(this.geo(new THREE.SphereGeometry(0.026, 8, 8)), skinMat);
      ear.scale.set(0.55, 1.0, 0.7);
      ear.position.set(ex > 0 ? 0.132 : -0.132, 0.15, 0);
      this.headGroup.add(sclera, pupil, brow, cheek, ear);
    }

    const hairCap = new THREE.Mesh(
      this.geo(new THREE.SphereGeometry(0.143, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      hairMat
    );
    hairCap.position.set(0, 0.162, -0.012);
    this.headGroup.add(hairCap);

    if (options.wearCap) {
      const capMat = this.mat(new THREE.MeshStandardMaterial({ color: style.capColor, roughness: 0.56 }));
      const visorMat = this.mat(new THREE.MeshStandardMaterial({ color: style.capVisorColor, roughness: 0.3 }));
      const crown = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(0.172, 0.14, 0.08, 18)), capMat);
      crown.position.set(0, 0.275, -0.01);
      crown.castShadow = true;
      const band = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(0.143, 0.143, 0.034, 18)), trimMat);
      band.position.set(0, 0.232, 0);
      const cord = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.19, 6)), trimMat);
      cord.rotation.z = Math.PI / 2;
      cord.position.set(0, 0.222, 0.132);
      const visor = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.185, 0.018, 0.115)), visorMat);
      visor.position.set(0, 0.218, 0.13);
      visor.rotation.x = 0.16;
      const capStar = new THREE.Mesh(this.geo(new THREE.OctahedronGeometry(0.025, 0)), btnMat);
      capStar.position.set(0, 0.28, 0.152);
      this.headGroup.add(crown, band, cord, visor, capStar);
    }

    // Articulated Sleeves + Officer Metallic Cuff Rings + Hands
    const armGeo = this.geo(new THREE.CapsuleGeometry(0.052, 0.28, 6, 10));
    const cuffGeo = this.geo(new THREE.CylinderGeometry(0.055, 0.055, 0.022, 12));
    const handGeo = this.geo(new THREE.SphereGeometry(0.05, 8, 8));

    for (const [armGroup, sx] of [
      [this.leftArm, 0.244],
      [this.rightArm, -0.244],
    ] as const) {
      armGroup.position.set(sx, 0.41, 0);
      const sleeve = new THREE.Mesh(armGeo, jacketMat);
      sleeve.position.y = -0.17;
      sleeve.castShadow = true;
      const hand = new THREE.Mesh(handGeo, skinMat);
      hand.position.y = -0.34;
      armGroup.add(sleeve, hand);
      if (isOfficer && style.trimColor) {
        const cuff = new THREE.Mesh(cuffGeo, trimMat);
        cuff.position.y = -0.285;
        armGroup.add(cuff);
      }
      this.torsoGroup.add(armGroup);
    }

    const propKind = options.prop ?? "none";
    const woodMat = this.mat(new THREE.MeshStandardMaterial({ color: 0x7c4a24, roughness: 0.78 }));
    const metalMat = this.mat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.72 }));
    const paperMat = this.mat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }));

    if (propKind === "clipboard") {
      const board = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.18, 0.018, 0.24)), woodMat);
      board.position.set(0, -0.34, 0.12);
      const sheet = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.15, 0.024, 0.2)), paperMat);
      sheet.position.set(0, -0.335, 0.12);
      this.leftArm.add(board, sheet);
    } else if (propKind === "pointer") {
      const stick = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(0.01, 0.014, 0.56, 6)), woodMat);
      stick.rotation.x = Math.PI / 2;
      stick.position.set(0, -0.34, 0.26);
      this.rightArm.add(stick);
    } else if (propKind === "rifle") {
      const rg = new THREE.Group();
      rg.position.set(-0.04, -0.3, 0.16);
      const stock = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.045, 0.09, 0.42)), woodMat);
      const barrel = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.62, 8)), metalMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.03, 0.26);
      rg.add(stock, barrel);
      this.rightArm.add(rg);
      this.rifleGroup = rg;
    } else if (propKind === "rucksack") {
      const packMat = this.mat(new THREE.MeshStandardMaterial({ color: 0x3d5230, roughness: 0.88 }));
      const pack = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.32, 0.38, 0.18)), packMat);
      pack.position.set(0, 0.27, -0.19);
      pack.castShadow = true;
      const roll = new THREE.Mesh(this.geo(new THREE.CylinderGeometry(0.065, 0.065, 0.34, 10)), beltMat);
      roll.rotation.z = Math.PI / 2;
      roll.position.set(0, 0.49, -0.19);
      this.torsoGroup.add(pack, roll);
    } else if (propKind === "crate") {
      const crate = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.34, 0.24, 0.28)), woodMat);
      crate.position.set(0, 0.18, 0.28);
      crate.castShadow = true;
      this.torsoGroup.add(crate);
    } else if (propKind === "wrench") {
      const wrench = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.025, 0.025, 0.26)), metalMat);
      wrench.position.set(0, -0.34, 0.11);
      this.rightArm.add(wrench);
    } else if (propKind === "medkit") {
      const kit = new THREE.Mesh(this.geo(new THREE.BoxGeometry(0.18, 0.14, 0.08)), paperMat);
      kit.position.set(0, -0.38, 0.04);
      const cross = new THREE.Mesh(
        this.geo(new THREE.BoxGeometry(0.07, 0.024, 0.085)),
        this.mat(new THREE.MeshBasicMaterial({ color: 0xef4444 }))
      );
      cross.position.copy(kit.position);
      this.rightArm.add(kit, cross);
    } else if (propKind === "watering_can") {
      const can = new THREE.Mesh(
        this.geo(new THREE.CylinderGeometry(0.085, 0.095, 0.18, 10)),
        this.mat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 }))
      );
      can.position.set(0, -0.38, 0.06);
      this.rightArm.add(can);
    }

    this.update(0, 0.016, true);
  }

  private geo<T extends THREE.BufferGeometry>(g: T): T {
    this.disposableGeos.push(g);
    return g;
  }

  private mat<T extends THREE.Material>(m: T): T {
    this.disposableMats.push(m);
    return m;
  }

  update(nowSec: number, dt: number, reducedMotion: boolean) {
    const t = reducedMotion ? 0 : nowSec + this.phaseOffset;

    let hipY = 0;
    let torsoX = 0;
    let torsoY = 0;
    let headX = 0;
    let headY = 0;
    let lLegX = 0;
    let rLegX = 0;
    let lArmX = 0;
    let lArmZ = 0;
    let rArmX = 0;
    let rArmZ = 0;

    switch (this.pose) {
      case "briefing_chair": {
        hipY = -0.22;
        lLegX = -Math.PI * 0.44;
        rLegX = -Math.PI * 0.44;
        torsoX = 0.08 + Math.sin(t * 1.4) * 0.03;
        headY = Math.sin(t * 0.9) * 0.26;
        headX = 0.05;
        lArmX = -0.68;
        rArmX = -0.82 + Math.sin(t * 2.6) * 0.22;
        rArmZ = 0.14;
        break;
      }
      case "briefing_listen": {
        hipY = -0.22;
        lLegX = -Math.PI * 0.44;
        rLegX = -Math.PI * 0.44;
        torsoX = 0.1;
        headX = Math.sin(t * 1.8) * 0.08;
        headY = Math.sin(t * 0.7) * 0.18;
        lArmX = -0.72;
        rArmX = -0.72 + Math.sin(t * 1.5) * 0.06;
        break;
      }
      case "strategy_command": {
        torsoX = 0.22;
        headX = 0.24;
        headY = Math.sin(t * 1.2) * 0.22;
        lArmX = -0.58;
        rArmX = -1.15 + Math.sin(t * 2.4) * 0.26;
        rArmZ = 0.15 + Math.cos(t * 1.8) * 0.14;
        break;
      }
      case "desk_review": {
        hipY = -0.22;
        lLegX = -Math.PI * 0.44;
        rLegX = -Math.PI * 0.44;
        torsoX = 0.18;
        headX = 0.28 + Math.sin(t * 2.0) * 0.05;
        lArmX = -0.82;
        rArmX = -0.88 + Math.sin(t * 4.2) * 0.12;
        break;
      }
      case "salute_report": {
        const saluteCycle = Math.sin(t * 0.95);
        torsoX = 0.02;
        headY = Math.sin(t * 0.7) * 0.08;
        lArmX = -0.52;
        if (saluteCycle > -0.2) {
          rArmX = -2.25;
          rArmZ = -0.42;
        } else {
          rArmX = -0.15;
          rArmZ = 0;
        }
        break;
      }
      case "march_drill": {
        const s = t * 5.6;
        hipY = Math.abs(Math.sin(s)) * 0.04;
        lLegX = Math.sin(s) * 0.62;
        rLegX = -Math.sin(s) * 0.62;
        lArmX = -Math.sin(s) * 0.56;
        rArmX = Math.sin(s) * 0.56;
        torsoY = Math.sin(s) * 0.06;
        break;
      }
      case "inspect_walk": {
        const s = t * 3.4;
        hipY = Math.abs(Math.sin(s)) * 0.025;
        lLegX = Math.sin(s) * 0.36;
        rLegX = -Math.sin(s) * 0.36;
        lArmX = -0.55;
        rArmX = Math.sin(s) * 0.24 - 0.12;
        headY = Math.sin(t * 1.4) * 0.3;
        break;
      }
      case "aim_rifle": {
        torsoY = 0.35;
        torsoX = 0.12;
        headY = -0.25;
        headX = 0.08;
        lLegX = -0.18;
        rLegX = 0.22;
        rArmX = -1.35 + (Math.sin(t * 3.2) > 0.92 ? -0.14 : 0);
        lArmX = -1.25;
        lArmZ = 0.42;
        if (this.rifleGroup) {
          this.rifleGroup.rotation.x = Math.sin(t * 3.2) > 0.92 ? -0.12 : 0;
        }
        break;
      }
      case "pt_exercise": {
        const cycle = Math.sin(t * 4.4);
        hipY = Math.max(0, cycle) * 0.1;
        lLegX = cycle * 0.16;
        rLegX = -cycle * 0.16;
        lArmX = -1.4 - cycle * 0.95;
        lArmZ = 0.38 + cycle * 0.25;
        rArmX = -1.4 - cycle * 0.95;
        rArmZ = -0.38 - cycle * 0.25;
        break;
      }
      case "field_march_pack": {
        const s = t * 5.0;
        hipY = Math.abs(Math.sin(s)) * 0.038;
        torsoX = 0.14;
        lLegX = Math.sin(s) * 0.56;
        rLegX = -Math.sin(s) * 0.56;
        lArmX = -Math.sin(s) * 0.45;
        rArmX = Math.sin(s) * 0.45;
        headY = Math.sin(t * 0.9) * 0.18;
        break;
      }
      case "fold_blanket": {
        torsoX = 0.34;
        headX = 0.32;
        const f = Math.sin(t * 4.0);
        lArmX = -0.95 + f * 0.28;
        rArmX = -0.95 - f * 0.28;
        lArmZ = 0.22;
        rArmZ = -0.22;
        break;
      }
      case "lecture_study": {
        hipY = -0.22;
        lLegX = -Math.PI * 0.44;
        rLegX = -Math.PI * 0.44;
        torsoX = 0.14;
        headX = 0.12 + Math.sin(t * 1.5) * 0.1;
        lArmX = -0.78;
        rArmX = -0.84 + Math.sin(t * 3.8) * 0.12;
        break;
      }
      case "lecture_teach": {
        torsoY = Math.sin(t * 1.1) * 0.18;
        headY = Math.sin(t * 1.5) * 0.28;
        lArmX = -0.5;
        rArmX = -1.1 + Math.sin(t * 3.0) * 0.34;
        rArmZ = 0.22;
        break;
      }
      case "workbench_clean": {
        torsoX = 0.26;
        headX = 0.3;
        lArmX = -0.82;
        rArmX = -0.92 + Math.sin(t * 6.0) * 0.24;
        break;
      }
      case "carry_crate": {
        const s = t * 4.2;
        hipY = Math.abs(Math.sin(s)) * 0.03;
        lLegX = Math.sin(s) * 0.42;
        rLegX = -Math.sin(s) * 0.42;
        lArmX = -1.05;
        rArmX = -1.05;
        lArmZ = 0.18;
        rArmZ = -0.18;
        break;
      }
      case "first_aid": {
        torsoX = 0.38;
        headX = 0.28;
        lArmX = -1.02 + Math.sin(t * 3.5) * 0.15;
        rArmX = -1.02 - Math.sin(t * 3.5) * 0.15;
        break;
      }
      case "guard_watch": {
        headY = Math.sin(t * 0.75) * 0.45;
        rArmX = -0.78;
        lArmX = 0.06;
        break;
      }
      case "garden_tend": {
        torsoX = 0.28;
        headX = 0.22;
        lArmX = -0.25;
        rArmX = -0.85 + Math.sin(t * 3.8) * 0.28;
        break;
      }
    }

    const blend = reducedMotion ? 1 : Math.min(1, dt * 10);
    this.hipGroup.position.y += (hipY - this.hipGroup.position.y) * blend;
    this.torsoGroup.rotation.x += (torsoX - this.torsoGroup.rotation.x) * blend;
    this.torsoGroup.rotation.y += (torsoY - this.torsoGroup.rotation.y) * blend;
    this.headGroup.rotation.x += (headX - this.headGroup.rotation.x) * blend;
    this.headGroup.rotation.y += (headY - this.headGroup.rotation.y) * blend;
    this.leftLeg.rotation.x += (lLegX - this.leftLeg.rotation.x) * blend;
    this.rightLeg.rotation.x += (rLegX - this.rightLeg.rotation.x) * blend;
    this.leftArm.rotation.x += (lArmX - this.leftArm.rotation.x) * blend;
    this.leftArm.rotation.z += (lArmZ - this.leftArm.rotation.z) * blend;
    this.rightArm.rotation.x += (rArmX - this.rightArm.rotation.x) * blend;
    this.rightArm.rotation.z += (rArmZ - this.rightArm.rotation.z) * blend;
  }

  dispose() {
    for (const g of this.disposableGeos) g.dispose();
    for (const m of this.disposableMats) m.dispose();
  }
}
