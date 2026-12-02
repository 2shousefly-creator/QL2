import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function makeTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export class FarmThreeTextures {
  readonly grass: THREE.CanvasTexture;
  readonly cobble: THREE.CanvasTexture;
  readonly soilNormal: THREE.CanvasTexture;
  readonly soilWet: THREE.CanvasTexture;
  readonly soilDry: THREE.CanvasTexture;
  readonly soilBump: THREE.CanvasTexture;
  readonly straw: THREE.CanvasTexture;
  readonly wood: THREE.CanvasTexture;
  readonly roofTile: THREE.CanvasTexture;
  readonly barnSiding: THREE.CanvasTexture;
  readonly feedGrain: THREE.CanvasTexture;
  readonly lightPool: THREE.CanvasTexture;
  readonly riverWater: THREE.CanvasTexture;
  readonly asphaltRoad: THREE.CanvasTexture;

  constructor() {
    this.grass = this.buildGrassTexture();
    this.cobble = this.buildCobbleTexture();
    this.soilNormal = this.buildSoilTexture('#6b4427', '#4a2c16', '#8a5c39', false);
    this.soilWet = this.buildSoilTexture('#3d2312', '#261408', '#54321c', false);
    this.soilDry = this.buildSoilTexture('#b2895b', '#8a643b', '#c9a171', true);
    this.soilBump = this.buildSoilBumpTexture();
    this.straw = this.buildStrawTexture();
    this.wood = this.buildWoodTexture();
    this.roofTile = this.buildRoofTileTexture();
    this.barnSiding = this.buildBarnSidingTexture();
    this.feedGrain = this.buildFeedGrainTexture();
    this.lightPool = this.buildLightPoolTexture();
    this.riverWater = this.buildRiverWaterTexture();
    this.asphaltRoad = this.buildAsphaltRoadTexture();
  }

  private buildGrassTexture(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(512, 512);
    ctx.fillStyle = '#67b847';
    ctx.fillRect(0, 0, 512, 512);

    // Cheerful sunlit meadow variation
    for (let i = 0; i < 110; i++) {
      const x = (i * 107) % 512;
      const y = (i * 193) % 512;
      const r = 24 + (i % 6) * 12;
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(158, 232, 106, 0.28)'
          : i % 3 === 1
            ? 'rgba(66, 134, 46, 0.2)'
            : 'rgba(130, 212, 88, 0.24)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine painted grass blades + clover + white/yellow daisy dots
    for (let i = 0; i < 880; i++) {
      const x = (i * 137 + 19) % 512;
      const y = (i * 89 + 37) % 512;
      ctx.strokeStyle = i % 3 === 0 ? '#98e267' : i % 3 === 1 ? '#529b39' : '#aef07e';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x, y + 9);
      ctx.lineTo(x - 3, y);
      ctx.moveTo(x + 3, y + 9);
      ctx.lineTo(x + 5, y - 1);
      ctx.stroke();

      if (i % 16 === 0) {
        ctx.fillStyle = i % 32 === 0 ? 'rgba(255, 252, 224, 0.65)' : 'rgba(254, 240, 138, 0.55)';
        ctx.beginPath();
        ctx.arc(x + 4, y + 2, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return makeTex(c, 16, 16);
  }

  private buildCobbleTexture(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(512, 512);
    ctx.fillStyle = '#7f7768';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle moss tint in stone joints
    for (let i = 0; i < 64; i++) {
      ctx.fillStyle = 'rgba(94, 146, 70, 0.22)';
      ctx.beginPath();
      ctx.arc((i * 83) % 512, (i * 149) % 512, 16 + (i % 4) * 6, 0, Math.PI * 2);
      ctx.fill();
    }

    const cols = 6;
    const rows = 6;
    const w = 512 / cols;
    const h = 512 / rows;
    const stoneColors = ['#dfd3be', '#d3c5ad', '#eae0cd', '#c7b89f', '#d8cab4'];

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (w * 0.5);
      for (let col = -1; col <= cols; col++) {
        const idx = Math.abs(r * 7 + col * 3);
        const x = col * w + offset + 5;
        const y = r * h + 5;
        const sw = w - 10;
        const sh = h - 10;

        ctx.fillStyle = stoneColors[idx % stoneColors.length];
        ctx.beginPath();
        ctx.roundRect(x, y, sw, sh, 16);
        ctx.fill();

        // Top highlight bevel + bottom shadow edge
        ctx.strokeStyle = 'rgba(255, 252, 240, 0.36)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        ctx.fillRect(x + 6, y + sh - 7, sw - 12, 4);
      }
    }
    return makeTex(c, 1, 1);
  }

  private buildSoilTexture(base: string, dark: string, light: string, cracked: boolean): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(512, 512);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    // 5 rich tilled garden furrows with soft ridge highlights
    for (let i = 0; i < 5; i++) {
      const y = 32 + i * 96;
      const g = ctx.createLinearGradient(0, y - 24, 0, y + 54);
      g.addColorStop(0, dark);
      g.addColorStop(0.45, light);
      g.addColorStop(0.7, base);
      g.addColorStop(1, dark);
      ctx.fillStyle = g;
      ctx.fillRect(0, y - 24, 512, 78);
    }

    // Rich organic soil crumbs & tiny humus flecks
    for (let i = 0; i < 620; i++) {
      const x = (i * 97 + 23) % 512;
      const y = (i * 163 + 11) % 512;
      ctx.fillStyle = i % 3 === 0 ? dark : i % 3 === 1 ? light : 'rgba(214, 180, 140, 0.35)';
      ctx.beginPath();
      ctx.arc(x, y, 2.2 + (i % 4) * 1.35, 0, Math.PI * 2);
      ctx.fill();
    }

    if (cracked) {
      ctx.strokeStyle = 'rgba(54, 34, 18, 0.52)';
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 28; i++) {
        const sx = (i * 89) % 450 + 30;
        const sy = (i * 127) % 450 + 30;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 28, sy + 14);
        ctx.lineTo(sx + 48, sy - 6);
        ctx.stroke();
      }
    }
    return makeTex(c, 1, 1);
  }

  private buildSoilBumpTexture(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(512, 512);
    ctx.fillStyle = '#707070';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 5; i++) {
      const y = 32 + i * 96;
      const g = ctx.createLinearGradient(0, y - 24, 0, y + 54);
      g.addColorStop(0, '#363636');
      g.addColorStop(0.45, '#d8d8d8');
      g.addColorStop(0.75, '#969696');
      g.addColorStop(1, '#363636');
      ctx.fillStyle = g;
      ctx.fillRect(0, y - 24, 512, 78);
    }

    for (let i = 0; i < 580; i++) {
      const x = (i * 97 + 23) % 512;
      const y = (i * 163 + 11) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(245,245,245,0.45)' : 'rgba(30,30,30,0.4)';
      ctx.beginPath();
      ctx.arc(x, y, 2.5 + (i % 4) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  private buildStrawTexture(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(512, 512);
    ctx.fillStyle = '#c4a25e';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 620; i++) {
      const x = (i * 73) % 512;
      const y = (i * 139) % 512;
      const angle = ((i * 37) % 314) / 100;
      ctx.strokeStyle = i % 3 === 0 ? '#e3c47d' : i % 3 === 1 ? '#aa8844' : '#f1d693';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * 20, y + Math.sin(angle) * 20);
      ctx.stroke();
    }
    return makeTex(c, 4, 4);
  }

  private buildWoodTexture(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(512, 512);
    ctx.fillStyle = '#b87c47';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      ctx.fillStyle = y % 128 === 0 ? '#a86e3b' : '#c78a52';
      ctx.fillRect(0, y, 512, 60);
      ctx.fillStyle = '#6c421f';
      ctx.fillRect(0, y + 60, 512, 4);

      // Subtle wood grain & knots
      ctx.strokeStyle = 'rgba(92, 52, 24, 0.24)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y + 22);
      ctx.bezierCurveTo(170, y + 14, 340, y + 32, 512, y + 20);
      ctx.stroke();
    }
    return makeTex(c, 1, 1);
  }

  private buildRoofTileTexture(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(512, 512);
    ctx.fillStyle = '#d45238';
    ctx.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 12; row++) {
      const y = row * (512 / 12);
      const h = 512 / 12;
      for (let col = -1; col < 12; col++) {
        const w = 512 / 10;
        const x = col * w + ((row % 2) * w * 0.5);
        ctx.fillStyle = (row + col) % 2 === 0 ? '#e36449' : '#c1462e';
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, w - 4, h - 2, 10);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 232, 210, 0.24)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    return makeTex(c, 2, 2);
  }

  private buildBarnSidingTexture(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = '#cc4030';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = x % 64 === 0 ? '#d94a39' : '#be392a';
      ctx.fillRect(x, 0, 29, 256);
      ctx.fillStyle = '#7e2217';
      ctx.fillRect(x + 29, 0, 3, 256);
    }
    return makeTex(c, 2, 1);
  }

  private buildFeedGrainTexture(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const x = (i * 59) % 256;
      const y = (i * 103) % 256;
      ctx.fillStyle = i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#ca8a04' : '#f59e0b';
      ctx.beginPath();
      ctx.ellipse(x, y, 4.5, 2.8, i, 0, Math.PI * 2);
      ctx.fill();
    }
    return makeTex(c, 2, 1);
  }

  private buildLightPoolTexture(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 256);
    const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255, 214, 130, 0.92)');
    grad.addColorStop(0.35, 'rgba(255, 184, 77, 0.48)');
    grad.addColorStop(0.7, 'rgba(255, 158, 48, 0.14)');
    grad.addColorStop(1, 'rgba(255, 140, 30, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private buildRiverWaterTexture(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(512, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#278fb3');
    grad.addColorStop(0.25, '#38b6da');
    grad.addColorStop(0.5, '#48cceb');
    grad.addColorStop(0.75, '#38b6da');
    grad.addColorStop(1, '#278fb3');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Flowing water current ribbons & bright foam streaks
    for (let i = 0; i < 65; i++) {
      const x = (i * 93) % 512;
      const y = 14 + ((i * 47) % 228);
      const len = 36 + (i % 5) * 18;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(224, 247, 255, 0.42)' : 'rgba(125, 226, 250, 0.28)';
      ctx.lineWidth = i % 4 === 0 ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + len * 0.35, y - 5, x + len * 0.7, y + 5, x + len, y);
      ctx.stroke();
    }

    return makeTex(c, 12, 1);
  }

  private buildAsphaltRoadTexture(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(512, 256);
    ctx.fillStyle = '#3b424c';
    ctx.fillRect(0, 0, 512, 256);

    // Fine aggregate road grain
    for (let i = 0; i < 520; i++) {
      const x = (i * 89) % 512;
      const y = (i * 151) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(x, y, 3, 2);
    }

    // Crisp outer edge lines
    ctx.fillStyle = 'rgba(241, 245, 249, 0.78)';
    ctx.fillRect(0, 14, 512, 7);
    ctx.fillRect(0, 235, 512, 7);

    // Dashed yellow center divider
    ctx.fillStyle = '#facc15';
    for (let x = 16; x < 512; x += 96) {
      ctx.fillRect(x, 124, 54, 8);
    }

    return makeTex(c, 18, 1);
  }

  dispose() {
    this.grass.dispose();
    this.cobble.dispose();
    this.soilNormal.dispose();
    this.soilWet.dispose();
    this.soilDry.dispose();
    this.soilBump.dispose();
    this.straw.dispose();
    this.wood.dispose();
    this.roofTile.dispose();
    this.barnSiding.dispose();
    this.feedGrain.dispose();
    this.lightPool.dispose();
    this.riverWater.dispose();
    this.asphaltRoad.dispose();
  }
}
