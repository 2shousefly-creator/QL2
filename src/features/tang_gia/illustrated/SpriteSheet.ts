import { Brush, paper, TAU } from './brush';
import { companion, person, type Motion } from './characters';
import { fowl, type Bird } from './flock';
import { plants } from './produce';
import type { Look } from '../cozy/companions';
import type { MobilePlot } from '../mobile/mobileTypes';

// A single bounded runtime sheet. 160 cells at 1.5x, ~19 MiB, including gutters.
// Entries are generated only for poses actually seen, and shared across instances.
// The logical origin is the ground contact point, independent of clip or facing.
const cols = 10,
  rows = 16,
  resolution = 1.5;
const w = 128,
  h = 106,
  ox = 64,
  oy = 74,
  sw = w * resolution,
  sh = h * resolution;
type Painter = (b: Brush, phase: number) => void;

export class SpriteSheet {
  private sheet?: Brush;
  private cells = new Map<string, number>();
  private direct = false;
  private wind = 0;

  begin(compact: boolean, pixelsPerUnit: number, navigating: boolean, wind = 0) {
    this.wind = wind;
    // Reuse the sheet throughout a gesture. Restore vector detail on close-ups at rest.
    this.direct = compact || (!navigating && pixelsPerUnit > 2.1);
  }

  private draw(b: Brush, pose: string, cycles: number, frames: number, paint: Painter) {
    const frame = Math.floor((cycles - Math.floor(cycles)) * frames);
    const phase = (frame * TAU) / frames;
    if (this.direct) return paint(b, phase);
    const key = pose + ':' + frame;
    const sheet = (this.sheet ??= paper(cols * sw, rows * sh));
    const c = sheet.c;
    let index = this.cells.get(key);
    const fresh = index === undefined;
    if (index === undefined) {
      if (this.cells.size < cols * rows) index = this.cells.size;
      else {
        const oldest = this.cells.keys().next().value!;
        index = this.cells.get(oldest)!;
        this.cells.delete(oldest);
      }
    } else this.cells.delete(key);
    this.cells.set(key, index);
    const x = (index % cols) * sw,
      y = Math.floor(index / cols) * sh;
    if (fresh) {
      c.save();
      c.clearRect(x, y, sw, sh);
      c.beginPath();
      c.rect(x + 1, y + 1, sw - 2, sh - 2);
      c.clip();
      c.translate(x + ox * resolution, y + oy * resolution);
      c.scale(resolution, resolution);
      paint(sheet, phase);
      c.restore();
    }
    b.c.drawImage(c.canvas, x, y, sw, sh, -ox, -oy, w, h);
  }

  crops(b: Brush, plot: MobilePlot, t: number, rain: boolean) {
    if (!plot.cropId) return;
    const stage = Math.round((plot.growth ?? 0) * 180);
    const pose = ['crop', plot.cropId, plot.status, stage, plot.index % 3, rain].join('/');
    // One cached pose per plot, bent continuously around its roots: smooth at any
    // frame rate and never repainted for the sake of animation.
    const beat = t * (1.5 + this.wind) - (plot.index % 4) * 0.55 + Math.floor(plot.index / 4) * 0.3;
    const lean = t ? Math.sin(beat) * (0.018 + this.wind * 0.045) + this.wind * 0.025 : 0;
    b.c.save();
    b.c.transform(1, 0, -lean, 1 + Math.sin(beat * 2) * 0.008, 0, 0);
    this.draw(b, pose, 0, 1, (sheet, phase) => plants(sheet, plot, phase, rain));
    b.c.restore();
  }

  private breathe(b: Brush, t: number, still: boolean, paint: () => void) {
    const k = still ? Math.sin(t * 2.4) * 0.014 : 0;
    b.at(0, 0, paint, 1 - k * 0.6, 1 + k);
  }

  bird(b: Brush, f: Bird, t: number, selected: boolean, lift: number) {
    const a = f.animal;
    const action = a.dead ? 'dead' : f.walking ? 'walk' : f.peck ? 'peck' : 'idle';
    const cycle = (t + f.seed) * (f.walking ? (a.weak ? 0.8 : 1.65) : f.peck ? 1.25 : 0.4);
    b.shade(0, 1, 19 * f.size, 6 * f.size);
    if (selected) b.oval(0, 0, 24 * f.size, 9 * f.size, null, '#fff5a5', 2.5);
    b.at(
      0,
      -lift * 9,
      () => {
        this.breathe(b, t + f.seed, !a.dead && !f.walking, () =>
          this.draw(b, 'bird/' + a.species + '/' + action, cycle, a.dead ? 1 : f.walking ? 24 : 40, (sheet, phase) =>
            fowl(sheet, a.species, action, phase),
          ),
        );
      },
      f.dir * f.size,
      f.size,
    );
    if (a.weak && !a.dead) b.text(0, -43 * f.size, '!', 14, '#fff6cf', '#b14e38');
    if (a.storedEggs && !a.dead) b.oval(-15 * f.dir, 1, 4, 5.2, '#fff9dc', '#aa774c', 1.2);
  }

  actor(b: Brush, look: Look, rank: number, rain: boolean, t: number, m: Motion, worker = false) {
    const facing = Math.round((m.angle * 16) / TAU);
    const pace = m.speed > 2.5 ? 2 : m.speed > 0 ? 1 : 0;
    const working = [
      'plant',
      'feed',
      'harvest',
      'water',
      'fertilize',
      'pest',
      'stroke',
      'rub',
      'throw',
      'wave',
    ].includes(m.pose);
    const cycle = (t + (worker ? 0.47 : 0)) * (pace === 2 ? 2.25 : pace ? 1.55 : working ? 0.92 : 0.38);
    const pose = [worker ? 'worker' : 'owner', JSON.stringify(look), rank, rain, m.pose, pace, facing].join('/');
    this.breathe(b, t, !pace && !working, () =>
      this.draw(b, pose, cycle, pace ? 24 : working ? 32 : 48, (sheet, phase) =>
        person(sheet, look, rank, rain, phase, { ...m, angle: (facing * TAU) / 16 }, worker),
      ),
    );
  }

  pet(b: Brush, id: number, gear: number, season: string, t: number, m: Motion) {
    const facing = Math.round((m.angle * 16) / TAU);
    const moving = m.speed > 0;
    const cycles = (t + id * 0.43) * (moving ? 1.85 : m.pose === 'roll' ? 0.55 : m.happy ? 0.86 : 0.48);
    const pose = ['pet', id, gear, season, m.pose, m.happy, moving, facing].join('/');
    this.breathe(b, t + id, !moving, () =>
      this.draw(b, pose, cycles, moving ? 24 : 40, (sheet, phase) =>
        companion(sheet, id, gear, season, phase, { ...m, angle: (facing * TAU) / 16 }),
      ),
    );
  }

  dispose() {
    this.cells.clear();
    if (this.sheet) this.sheet.c.canvas.width = 0;
    this.sheet = undefined;
  }
}
