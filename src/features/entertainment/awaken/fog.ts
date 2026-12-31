import { FOG_W as W, FOG_H as H, type Recon } from './recon';
import { paintCanvas } from './mesh';

function ramp(start: number) {
  return Uint8Array.from({length:4097}, (_,i) => {
    const t = Math.max(0,(i/4096-start)/(1-start));
    return Math.round(255*t*t*(3-2*t));
  });
}
const explored = ramp(.35), light = ramp(.05);

// The picture is worked on in tiles. A sample tells on the image as far as three
// samples away, so never further than the next tile.
const TILE = 8, ACROSS = W/TILE, DOWN = H/TILE;

// The simulation always reads the exact Recon mask. Only the two display
// layers are feathered. RG stores the previous image and BA the next one.
// The map is looked at again several times a second and little of it changes
// each time, so only the tiles that did are gone over.
export class FogFade {
  readonly pixels = new Uint8Array(W*H*4);
  readonly mix = { value: 1 };
  private previous = new Uint8Array(W*H);
  private before = new Uint32Array(this.previous.buffer);
  // Blurred from left to right: what is known in the low byte, what is lit in
  // the high one.
  private row = new Uint16Array(W*H);
  private version = -1;
  private since = 0;
  private ctx = paintCanvas(W,H);
  private image = this.ctx.createImageData(W,H);
  private lastMix = -1;
  // Tiles where the map has changed, those to blur in either direction, those
  // whose two images differ, and those the radar has not finished with.
  private changed = new Uint8Array(ACROSS*DOWN);
  private wide = new Uint8Array(ACROSS*DOWN);
  private fresh = new Uint8Array(ACROSS*DOWN);
  private apart = new Uint8Array(ACROSS*DOWN);
  private behind = new Uint8Array(ACROSS*DOWN);

  // Marks the tiles that differ from the last map and takes the new one over.
  private compare(map: Recon) {
    const {changed,before} = this, {words} = map, all = this.version < 0;
    let any = all;
    changed.fill(all ? 1 : 0);
    for (let y=0,i=0;y<H;y++) {
      const tiles = (y/TILE|0)*ACROSS;
      for (let x=0;x<W/4;x++,i++) if (words[i] !== before[i]) {
        changed[tiles+(x>>1)] = 1;
        any = true;
        before[i] = words[i];
      }
    }
    return any;
  }

  // Separable binomial blur. The outermost sample extends beyond the map edge.
  private blur() {
    const {changed,wide,fresh,previous:map,row,pixels} = this;
    for (let v=0,i=0;v<DOWN;v++) for (let u=0;u<ACROSS;u++,i++)
      wide[i] = changed[i] | (u ? changed[i-1] : 0) | (u < ACROSS-1 ? changed[i+1] : 0);
    for (let v=0,i=0;v<DOWN;v++) for (let u=0;u<ACROSS;u++,i++)
      fresh[i] = wide[i] | (v ? wide[i-ACROSS] : 0) | (v < DOWN-1 ? wide[i+ACROSS] : 0);
    // Any sample that is not dark has the second bit set, and only LIT the top one.
    const at = (i: number) => (map[i]>>1&1) | (map[i]>>7)<<8;
    for (let v=0,i=0;v<DOWN;v++) for (let u=0;u<ACROSS;u++,i++) if (wide[i]) {
      const from = u*TILE, inner = u > 0 && u < ACROSS-1;
      for (let y=v*TILE;y<(v+1)*TILE;y++) {
        const line = y*W;
        for (let x=from;x<from+TILE;x++) {
          const n = line+x;
          row[n] = inner ? at(n)*20+(at(n-1)+at(n+1))*15+(at(n-2)+at(n+2))*6+at(n-3)+at(n+3) :
            at(n)*20+(at(line+Math.max(0,x-1))+at(line+Math.min(W-1,x+1)))*15+(at(line+Math.max(0,x-2))+at(line+Math.min(W-1,x+2)))*6+at(line+Math.max(0,x-3))+at(line+Math.min(W-1,x+3));
        }
      }
    }
    for (let v=0,i=0;v<DOWN;v++) for (let u=0;u<ACROSS;u++,i++) if (fresh[i]) for (let y=v*TILE;y<(v+1)*TILE;y++) {
      const a = Math.max(0,y-1)*W, b = Math.min(H-1,y+1)*W, c = Math.max(0,y-2)*W, d = Math.min(H-1,y+2)*W, e = Math.max(0,y-3)*W, f = Math.min(H-1,y+3)*W, line = y*W;
      for (let x=u*TILE;x<(u+1)*TILE;x++) {
        const n = line+x, m = row[n], o = row[a+x], p = row[b+x], q = row[c+x], r = row[d+x], s = row[e+x], t = row[f+x];
        pixels[n*4+2] = explored[(m&255)*20+((o&255)+(p&255))*15+((q&255)+(r&255))*6+(s&255)+(t&255)];
        pixels[n*4+3] = light[(m>>8)*20+((o>>8)+(p>>8))*15+((q>>8)+(r>>8))*6+(s>>8)+(t>>8)];
      }
    }
  }

  update(map: Recon, now: number) {
    const t = Math.min(1,Math.max(0,(now-this.since)/.2));
    const amount = this.mix.value = t*t*(3-2*t);
    if (this.version === map.version) return false;
    // Recon refreshes periodically even if no scout has moved. Let any
    // running fade finish without re-blurring or uploading the same map.
    if (!this.compare(map)) {
      this.version = map.version;
      return false;
    }
    // A casualty can change vision partway through a transition. Start the
    // new fade from the interpolated image, not the previous destination.
    const {pixels:p,apart,fresh,behind} = this;
    this.each(apart,j => {
      p[j] += Math.round((p[j+2]-p[j])*amount);
      p[j+1] += Math.round((p[j+3]-p[j+1])*amount);
    });
    if (amount === 1) apart.fill(0);
    this.blur();
    for (let i=0;i<apart.length;i++) if (fresh[i]) apart[i] = behind[i] = 1;
    if (this.version < 0) {
      for (let j=0;j<p.length;j+=4) { p[j]=p[j+2]; p[j+1]=p[j+3]; }
    }
    this.version = map.version;
    this.mix.value = 0;
    this.since = now;
    this.lastMix = -1;
    return true;
  }

  // Goes over every pixel of the tiles that are marked.
  private each(tiles: Uint8Array, visit: (at: number) => void) {
    for (let v=0,i=0;v<DOWN;v++) for (let u=0;u<ACROSS;u++,i++) if (tiles[i])
      for (let y=v*TILE;y<(v+1)*TILE;y++) for (let x=u*TILE,j=(y*W+x)*4;x<(u+1)*TILE;x++,j+=4) visit(j);
  }

  radar() {
    const p = this.pixels, data = this.image.data, t = this.mix.value, {apart,behind} = this;
    if (this.lastMix !== t) {
      let left = ACROSS, right = -1, top = DOWN, bottom = -1;
      for (let v=0,i=0;v<DOWN;v++) for (let u=0;u<ACROSS;u++,i++) if (behind[i]) {
        left = Math.min(left,u); right = Math.max(right,u);
        top = Math.min(top,v); bottom = v;
      }
      this.each(behind,j => {
        const known = p[j]+(p[j+2]-p[j])*t;
        const lit = p[j+1]+(p[j+3]-p[j+1])*t;
        data[j+3] = 255 - known*(.46+.54*lit/255);
      });
      if (right >= 0) this.ctx.putImageData(this.image,0,0,left*TILE,top*TILE,(right-left+1)*TILE,(bottom-top+1)*TILE);
      // One whose two images are the same now has got its last look.
      for (let i=0;i<behind.length;i++) if (t === 1 || !apart[i]) behind[i] = 0;
      this.lastMix = t;
    }
    return this.ctx.canvas;
  }
}
