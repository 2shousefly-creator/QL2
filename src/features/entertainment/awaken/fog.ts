import { FOG_W as W, FOG_H as H, LIT, type Recon } from './recon';
import { paintCanvas } from './mesh';

// Separable binomial blur. Extend the outermost sample at the map edges.
function filter(src: Uint8Array, i: number, step: number, pos: number, end: number) {
  if (pos >= 3 && pos < end-3)
    return src[i]*20 + (src[i-step]+src[i+step])*15 +
      (src[i-step*2]+src[i+step*2])*6 + src[i-step*3]+src[i+step*3];
  const sample = (d: number) => src[i + step*Math.max(-pos,Math.min(end-1-pos,d))];
  return src[i]*20 + (sample(-1)+sample(1))*15 + (sample(-2)+sample(2))*6 + sample(-3)+sample(3);
}

function ramp(start: number) {
  return Uint8Array.from({length:4097}, (_,i) => {
    const t = Math.max(0,(i/4096-start)/(1-start));
    return Math.round(255*t*t*(3-2*t));
  });
}
const explored = ramp(.35), light = ramp(.05);

// The simulation always reads the exact Recon mask. Only the two display
// layers are feathered. RG stores the previous image and BA the next one.
export class FogFade {
  readonly pixels = new Uint8Array(W*H*4);
  readonly mix = { value: 1 };
  private previous = new Uint8Array(W*H);
  private input = new Uint8Array(W*H);
  private row = new Uint8Array(W*H);
  private version = -1;
  private since = 0;
  private ctx = paintCanvas(W,H);
  private image = this.ctx.createImageData(W,H);
  private lastMix = -1;

  private blur(mask: Uint8Array, channel: number, weights: Uint8Array) {
    const {input,row,pixels} = this;
    for (let i=0;i<mask.length;i++) input[i] = Number(channel === 2 ? mask[i] !== 0 : mask[i] === LIT);
    for (let y=0,i=0;y<H;y++) for (let x=0;x<W;x++,i++)
      row[i] = filter(input,i,1,x,W);
    for (let y=0,i=0;y<H;y++) for (let x=0;x<W;x++,i++)
      pixels[i*4+channel] = weights[filter(row,i,W,y,H)];
  }

  update(map: Recon, now: number) {
    const t = Math.min(1,Math.max(0,(now-this.since)/.2));
    const amount = this.mix.value = t*t*(3-2*t);
    if (this.version === map.version) return false;
    // Recon refreshes periodically even if no scout has moved. Let any
    // running fade finish without re-blurring or uploading the same map.
    if (this.version >= 0) {
      let i = 0;
      while (i < map.mask.length && map.mask[i] === this.previous[i]) i++;
      if (i === map.mask.length) {
        this.version = map.version;
        return false;
      }
    }
    this.previous.set(map.mask);
    // A casualty can change vision partway through a transition. Start the
    // new fade from the interpolated image, not the previous destination.
    const p = this.pixels;
    for (let j=0;j<p.length;j+=4) {
      p[j] += Math.round((p[j+2]-p[j])*amount);
      p[j+1] += Math.round((p[j+3]-p[j+1])*amount);
    }
    this.blur(map.mask,2,explored);
    this.blur(map.mask,3,light);
    if (this.version < 0) {
      for (let j=0;j<p.length;j+=4) { p[j]=p[j+2]; p[j+1]=p[j+3]; }
    }
    this.version = map.version;
    this.mix.value = 0;
    this.since = now;
    this.lastMix = -1;
    return true;
  }

  radar() {
    const p = this.pixels, data = this.image.data, t = this.mix.value;
    if (this.lastMix !== t) {
      for (let j=0;j<p.length;j+=4) {
        const known = p[j]+(p[j+2]-p[j])*t;
        const lit = p[j+1]+(p[j+3]-p[j+1])*t;
        data[j+3] = 255 - known*(.46+.54*lit/255);
      }
      this.ctx.putImageData(this.image,0,0);
      this.lastMix = t;
    }
    return this.ctx.canvas;
  }
}
