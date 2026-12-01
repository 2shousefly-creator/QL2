import * as THREE from "three";

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

function makeTex(c: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export class DutyThreeTextures {
  readonly woodFloor: THREE.CanvasTexture;
  readonly woodTable: THREE.CanvasTexture;
  readonly tacticalMap: THREE.CanvasTexture;
  readonly chalkboard: THREE.CanvasTexture;
  readonly concreteGround: THREE.CanvasTexture;
  readonly trailDirt: THREE.CanvasTexture;
  readonly steelCrate: THREE.CanvasTexture;
  readonly militaryFlag: THREE.CanvasTexture;
  readonly sandbag: THREE.CanvasTexture;

  constructor() {
    this.woodFloor = this.buildWoodFloor();
    this.woodTable = this.buildWoodTable();
    this.tacticalMap = this.buildTacticalMap();
    this.chalkboard = this.buildChalkboard();
    this.concreteGround = this.buildConcrete();
    this.trailDirt = this.buildTrailDirt();
    this.steelCrate = this.buildSteelCrate();
    this.militaryFlag = this.buildMilitaryFlag();
    this.sandbag = this.buildSandbag();
  }

  private buildWoodFloor(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(512, 512);
    ctx.fillStyle = "#6e472b";
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 128) {
        const ox = (y / 64) % 2 === 0 ? 0 : 64;
        ctx.fillStyle = (x + y) % 128 === 0 ? "#7c5132" : "#623d23";
        ctx.fillRect((x + ox) % 512, y, 126, 62);
      }
    }
    return makeTex(c, 3, 3);
  }

  private buildWoodTable(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = "#5c3317";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "rgba(40, 18, 6, 0.35)";
    ctx.lineWidth = 2;
    for (let y = 8; y < 256; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(90, y - 5, 170, y + 5, 256, y);
      ctx.stroke();
    }
    return makeTex(c, 1, 1);
  }

  private buildTacticalMap(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(512, 320);
    ctx.fillStyle = "#22372c";
    ctx.fillRect(0, 0, 512, 320);

    // Topographic contours & coordinate grid
    ctx.strokeStyle = "rgba(134, 239, 172, 0.16)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= 512; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 320);
      ctx.stroke();
    }
    for (let y = 0; y <= 320; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Terrain contour rings
    ctx.strokeStyle = "rgba(217, 179, 108, 0.55)";
    ctx.lineWidth = 2;
    for (const r of [46, 82, 118]) {
      ctx.beginPath();
      ctx.ellipse(170, 150, r * 1.25, r * 0.72, 0.25, 0, Math.PI * 2);
      ctx.stroke();
    }

    // River blue line
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(20, 260);
    ctx.bezierCurveTo(160, 220, 290, 95, 490, 65);
    ctx.stroke();

    // Tactical arrows
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(85, 210);
    ctx.lineTo(255, 130);
    ctx.lineTo(360, 165);
    ctx.stroke();

    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(365, 168, 22, 0, Math.PI * 2);
    ctx.stroke();

    return makeTex(c, 1, 1);
  }

  private buildChalkboard(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(512, 256);
    ctx.fillStyle = "#18392b";
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = "rgba(241, 245, 249, 0.78)";
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 150, 90);
    ctx.beginPath();
    ctx.moveTo(210, 44);
    ctx.lineTo(465, 44);
    ctx.moveTo(210, 78);
    ctx.lineTo(420, 78);
    ctx.moveTo(210, 112);
    ctx.lineTo(450, 112);
    ctx.moveTo(40, 175);
    ctx.lineTo(240, 175);
    ctx.lineTo(310, 145);
    ctx.stroke();

    ctx.strokeStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(99, 69, 26, 0, Math.PI * 2);
    ctx.stroke();

    return makeTex(c, 1, 1);
  }

  private buildConcrete(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(512, 512);
    ctx.fillStyle = "#6c737c";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.09)";
      ctx.fillRect((i * 89) % 512, (i * 151) % 512, 4, 4);
    }
    ctx.strokeStyle = "rgba(30, 41, 59, 0.28)";
    ctx.lineWidth = 3;
    for (let p = 0; p < 512; p += 128) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
    return makeTex(c, 4, 4);
  }

  private buildTrailDirt(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(512, 512);
    ctx.fillStyle = "#4d6b38";
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = "#8a6d4b";
    ctx.fillRect(156, 0, 200, 512);
    for (let i = 0; i < 480; i++) {
      const x = 160 + ((i * 73) % 192);
      const y = (i * 139) % 512;
      ctx.fillStyle = i % 2 === 0 ? "#9c7e58" : "#735839";
      ctx.beginPath();
      ctx.arc(x, y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    return makeTex(c, 1, 4);
  }

  private buildSteelCrate(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = "#455a37";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#2b3922";
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 240);
    ctx.fillStyle = "#facc15";
    ctx.fillRect(36, 114, 184, 12);
    ctx.fillRect(36, 134, 120, 8);
    return makeTex(c, 1, 1);
  }

  private buildMilitaryFlag(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 170);
    ctx.fillStyle = "#b91c1c";
    ctx.fillRect(0, 0, 256, 170);

    // Centered crisp 5-point gold star
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    const cx = 128;
    const cy = 85;
    const outerR = 38;
    const innerR = 15;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = cx + Math.cos(ang) * r;
      const y = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    return makeTex(c, 1, 1);
  }

  private buildSandbag(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 128);
    ctx.fillStyle = "#b59d73";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "rgba(92, 74, 44, 0.25)";
    ctx.lineWidth = 2;
    for (let x = 0; x < 256; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 128);
      ctx.stroke();
    }
    for (let y = 0; y < 128; y += 12) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    return makeTex(c, 1, 1);
  }

  dispose() {
    this.woodFloor.dispose();
    this.woodTable.dispose();
    this.tacticalMap.dispose();
    this.chalkboard.dispose();
    this.concreteGround.dispose();
    this.trailDirt.dispose();
    this.steelCrate.dispose();
    this.militaryFlag.dispose();
    this.sandbag.dispose();
  }
}
