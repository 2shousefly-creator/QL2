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
  readonly straw: THREE.CanvasTexture;
  readonly wood: THREE.CanvasTexture;
  readonly roofTile: THREE.CanvasTexture;
  readonly feedGrain: THREE.CanvasTexture;

  constructor() {
    this.grass = this.buildGrassTexture();
    this.cobble = this.buildCobbleTexture();
    this.soilNormal = this.buildSoilTexture('#5e3b22', '#462a17', '#754d30', false);
    this.soilWet = this.buildSoilTexture('#3b2313', '#27160b', '#4d301d', false);
    this.soilDry = this.buildSoilTexture('#9c774d', '#7b5834', '#b48d61', true);
    this.straw = this.buildStrawTexture();
    this.wood = this.buildWoodTexture();
    this.roofTile = this.buildRoofTileTexture();
    this.feedGrain = this.buildFeedGrainTexture();
  }

  private buildGrassTexture(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = '#5c9d42';
    ctx.fillRect(0, 0, 256, 256);

    // Soft dappled meadow patches
    for (let i = 0; i < 42; i++) {
      const x = ((i * 73) % 256);
      const y = ((i * 137) % 256);
      const r = 18 + (i % 5) * 8;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 198, 78, 0.25)' : 'rgba(63, 121, 45, 0.22)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp painted grass tufts
    for (let i = 0; i < 320; i++) {
      const x = ((i * 97 + 13) % 256);
      const y = ((i * 53 + 29) % 256);
      ctx.strokeStyle = i % 3 === 0 ? '#7ec856' : i % 3 === 1 ? '#4d8a37' : '#96d869';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y + 6);
      ctx.lineTo(x - 2, y);
      ctx.moveTo(x + 2, y + 6);
      ctx.lineTo(x + 3, y - 1);
      ctx.stroke();
    }
    return makeTex(c, 16, 16);
  }

  private buildCobbleTexture(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = '#8b8070';
    ctx.fillRect(0, 0, 256, 256);

    const cols = 4;
    const rows = 4;
    const w = 256 / cols;
    const h = 256 / rows;
    const stoneColors = ['#cbbba4', '#bfb098', '#d4c6b0', '#b5a48c'];

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (w * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * w + offset + 4;
        const y = r * h + 4;
        ctx.fillStyle = stoneColors[(r * 3 + col + 4) % stoneColors.length];
        ctx.beginPath();
        ctx.roundRect(x, y, w - 8, h - 8, 12);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 250, 240, 0.28)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    return makeTex(c, 1, 1);
  }

  private buildSoilTexture(base: string, dark: string, light: string, cracked: boolean): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);

    // Tilled garden furrows
    for (let y = 14; y < 256; y += 36) {
      ctx.fillStyle = dark;
      ctx.fillRect(0, y, 256, 11);
      ctx.fillStyle = light;
      ctx.fillRect(0, y + 11, 256, 7);
    }

    // Soil clods
    for (let i = 0; i < 120; i++) {
      const x = (i * 67 + 19) % 256;
      const y = (i * 113 + 7) % 256;
      ctx.fillStyle = i % 2 === 0 ? dark : light;
      ctx.beginPath();
      ctx.arc(x, y, 2.2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }

    if (cracked) {
      ctx.strokeStyle = 'rgba(54, 34, 18, 0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 16; i++) {
        const sx = (i * 59) % 220 + 18;
        const sy = (i * 83) % 220 + 18;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 18, sy + 9);
        ctx.lineTo(sx + 32, sy - 4);
        ctx.stroke();
      }
    }
    return makeTex(c, 1, 1);
  }

  private buildStrawTexture(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = '#c5a562';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 240; i++) {
      const x = (i * 47) % 256;
      const y = (i * 89) % 256;
      const angle = ((i * 37) % 314) / 100;
      ctx.strokeStyle = i % 2 === 0 ? '#dfc07b' : '#a88743';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * 14, y + Math.sin(angle) * 14);
      ctx.stroke();
    }
    return makeTex(c, 4, 4);
  }

  private buildWoodTexture(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = '#9c683d';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? '#8c5a32' : '#ab7548';
      ctx.fillRect(0, y, 256, 30);
      ctx.fillStyle = '#5e391b';
      ctx.fillRect(0, y + 30, 256, 2);
    }
    return makeTex(c, 1, 1);
  }

  private buildRoofTileTexture(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = '#b94832';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 8; row++) {
      const y = row * 32;
      for (let col = 0; col < 8; col++) {
        const x = col * 32 + ((row % 2) * 16);
        ctx.fillStyle = (row + col) % 2 === 0 ? '#cc573f' : '#a83d29';
        ctx.beginPath();
        ctx.roundRect(x - 14, y + 2, 28, 28, 6);
        ctx.fill();
      }
    }
    return makeTex(c, 2, 2);
  }

  private buildFeedGrainTexture(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(128, 128);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 200; i++) {
      const x = (i * 37) % 128;
      const y = (i * 71) % 128;
      ctx.fillStyle = i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#ca8a04' : '#f59e0b';
      ctx.beginPath();
      ctx.ellipse(x, y, 3, 2, i, 0, Math.PI * 2);
      ctx.fill();
    }
    return makeTex(c, 2, 1);
  }

  dispose() {
    this.grass.dispose();
    this.cobble.dispose();
    this.soilNormal.dispose();
    this.soilWet.dispose();
    this.soilDry.dispose();
    this.straw.dispose();
    this.wood.dispose();
    this.roofTile.dispose();
    this.feedGrain.dispose();
  }
}
