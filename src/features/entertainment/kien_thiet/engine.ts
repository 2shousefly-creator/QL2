import { clamp, deckSizes, difficulty, rules as r, type DeckSize } from './config';
import { balanceOf, contact, deckMass, exposure, jointLoads, type Layer } from './structure';

export type Grade = keyof typeof r.points;
export function classify(offset: number, boosted = false, lower = r.width, upper = r.width): Grade {
  const distance = Math.abs(offset);
  const span = Math.min(lower, upper);
  if (distance <= span * (boosted ? r.boostPerfect : r.perfect)) return 'Perfect';
  if (distance <= span * r.great) return 'Great';
  const { overlap } = contact(lower, upper, offset);
  // Allow for rounding when two edges meet exactly at a grade threshold.
  const ratio = overlap / span + Number.EPSILON;
  if (ratio >= r.goodOverlap) return 'Good';
  return ratio >= r.dangerOverlap ? 'Dangerous' : 'Miss';
}

export function newStats() {
  return {
    score: 0,
    floors: 0,
    perfects: 0,
    combo: 0,
    bestCombo: 0,
    lives: r.lives,
    energy: 0,
    boost: 0,
    spotless: 0,
    seconds: 0,
    attempts: 0,
  };
}
export type Stats = ReturnType<typeof newStats>;

export function scoreDrop(s: Stats, grade: Grade) {
  if (s.lives <= 0) return 0;
  s.attempts++;
  if (grade === 'Miss') s.lives--;
  else s.floors++;
  if (s.lives === r.lives) s.spotless = s.floors;
  const perfect = grade === 'Perfect';
  if (perfect) s.perfects++;
  s.combo = perfect ? s.combo + 1 : 0;
  s.bestCombo = Math.max(s.bestCombo, s.combo);
  const points = perfect
    ? Math.min(r.perfectCap, r.points.Perfect + (s.combo - 1) * r.comboStep)
    : r.points[grade];
  const earned = points * (s.boost ? r.boostMultiplier : 1);
  s.score += earned;
  if (s.boost) s.boost--;
  else {
    s.energy = Math.min(r.capacity, s.energy + r.charge[grade]);
    if (s.energy === r.capacity) {
      s.boost = r.boostDrops;
      s.energy = 0;
    }
  }
  return earned;
}

export type Impact = {
  grade: Grade;
  points: number;
  activated: boolean;
  dx: number;
  record: boolean;
  kind: number;
  size: DeckSize;
};
export type Phase = 'swing' | 'fall' | 'settle' | 'collapse' | 'over';

// The top deck defines the local origin. The camera follows it after contact,
// so even a long run drifting in one direction remains playable.
export class Tower {
  stats = newStats();
  phase: Phase = 'swing';
  readonly stack: Layer[] = [
    { x: 0, kind: -1, width: r.foundationWidth, height: r.height, elevation: 0 },
  ];
  layers = this.stack.slice();
  private loads = jointLoads(this.stack);
  private roofExposure = 0;
  private pressure = 0;
  private driftSpeed = 0;
  wind = 0;
  windSway = 0;
  windTravel = 0;
  balance = balanceOf(this.loads, this.pressure);
  private pool: DeckSize[] = [];
  size = this.drawSize();
  level = difficulty(0);
  age = 0;
  angle = -Math.PI / 2;
  x = -this.level.amplitude;
  y = -(this.x ** 2) / 420;
  vx = 0;
  imbalance = 0;
  impact?: Impact;
  impactTime = -10;
  private remainder = 0;
  private startY = 0;
  private beat = 0;
  private drawSize() {
    if (!this.pool.length) this.pool = [...deckSizes];
    const index = Math.floor(Math.random() * this.pool.length);
    return this.pool.splice(index, 1)[0];
  }
  get roof() {
    return this.stack[this.stack.length - 1];
  }
  get top() {
    return this.roof.x;
  }
  get collapsed() {
    return this.balance.risk >= 1;
  }
  get unstable() {
    return this.balance.risk >= 0.7 && !this.collapsed;
  }
  get windLevel() {
    return Math.round(this.wind * 5);
  }
  get kind() {
    return this.stats.boost ? 7 : this.stats.floors % 8;
  }
  get pivotHeight() {
    const joint = this.stack[this.balance.index - 1];
    return joint ? this.roof.elevation - joint.elevation : 0;
  }
  get tilt() {
    if (!this.pivotHeight) return 0;
    const lean = this.balance.direction * this.balance.risk ** 3;
    const motion = 5 * lean + (this.imbalance * 5 + lean * 6) * Math.sin(this.stats.seconds * 3.6);
    return clamp(Math.atan2(motion, this.pivotHeight), -0.14, 0.14);
  }
  get sway() {
    const tilt = this.tilt;
    return this.windSway + (this.top - this.balance.edge) * (Math.cos(tilt) - 1) + this.pivotHeight * Math.sin(tilt);
  }
  get progress() {
    if (this.phase !== 'settle') return 1;
    const u = clamp(this.age / r.settle);
    return u * u * (3 - 2 * u);
  }
  drop() {
    if (this.phase !== 'swing') return false;
    this.phase = 'fall';
    this.age = 0;
    this.vx *= r.carry;
    this.startY = this.y;
    return true;
  }
  advance(seconds: number) {
    this.remainder += Math.max(0, seconds);
    let hit: Impact | undefined;
    while (this.remainder + 1e-10 >= r.step && this.phase !== 'over') {
      this.remainder -= r.step;
      this.stats.seconds += r.step;
      this.age += r.step;
      if (this.phase !== 'collapse' && this.stats.lives > 0 && this.loads.length) {
        this.updateWind();
        if (this.collapsed) {
          // A gust can end a run between drops. No extra attempt or checkpoint.
          this.stats.lives = 0;
          this.phase = 'collapse';
          this.age = 0;
          continue;
        }
      }
      if (this.phase === 'swing') this.swing();
      else if (this.phase === 'fall') {
        this.x += this.vx * r.step;
        this.y = this.startY + 0.5 * r.gravity * this.age ** 2;
        if (this.y >= r.dropDistance) hit = this.land();
      } else if (this.phase === 'collapse') {
        if (this.age >= r.collapseTime) this.phase = 'over';
      } else if (this.age >= (this.impact?.grade === 'Miss' ? r.missDelay : r.settle)) {
        this.phase = this.stats.lives ? 'swing' : 'over';
        this.age = 0;
        this.angle = ((this.stats.attempts % 2 ? 1 : -1) * Math.PI) / 2;
        this.swing();
      }
    }
    return hit;
  }
  private updateWind() {
    const t = this.stats.seconds;
    // Smooth reversals with shorter gusts, driven by the fixed simulation clock.
    const gust = Math.sin(0.76 * t + 0.55 * Math.sin(0.61 * t)) * (0.83 + 0.17 * Math.sin(1.97 * t));
    this.wind = gust * this.roofExposure;
    this.windTravel += this.wind * 230 * r.step;
    // Each joint already includes the local exposure of every floor above it.
    this.pressure = gust * Math.abs(gust);
    this.balance = balanceOf(this.loads, this.pressure);
    const target = r.maxWindSway * this.wind * Math.abs(this.wind);
    const acceleration = (target - this.windSway) * 18 - this.driftSpeed * 5;
    this.driftSpeed += acceleration * r.step;
    this.windSway += this.driftSpeed * r.step;
  }
  private swing() {
    const { amplitude, modulation, speed } = this.level;
    this.beat += r.step;
    const rate =
      Math.min(r.maxSpeed, speed * (1 + modulation * Math.sin(this.beat * 1.7))) *
      (this.stats.boost ? r.boostSpeed : 1);
    this.angle += rate * r.step;
    this.x = amplitude * Math.sin(this.angle);
    this.vx = amplitude * Math.cos(this.angle) * rate;
    this.y = -(this.x ** 2) / 420;
  }
  private land() {
    const dx = this.x - this.sway;
    const size = this.size;
    const lower = this.roof;
    let grade = classify(dx, this.stats.boost > 0, lower.width, size.width);
    const kind = this.kind;
    const shift = grade === 'Perfect' ? 0 : dx;
    // A deck whose own centre misses its support tips off by itself.
    if (Math.abs(shift) >= lower.width / 2) grade = 'Miss';
    if (grade !== 'Miss') {
      this.stack.push({
        ...size,
        kind,
        x: lower.x + shift,
        elevation: lower.elevation + size.height,
      });
      this.loads = jointLoads(this.stack);
      this.roofExposure = exposure(this.roof.elevation);
      this.balance = balanceOf(this.loads, this.pressure);
      // Keep the entire load path, even when the base is out of view.
      this.layers = this.stack.slice(-12);
      if (this.collapsed) {
        // The last block never settled, so it earns no points or records.
        grade = 'Miss';
      }
    }
    const points = scoreDrop(this.stats, grade);
    if (this.collapsed) this.stats.lives = 0;
    this.impact = {
      grade,
      points,
      kind,
      size,
      activated: this.stats.boost === r.boostDrops,
      dx: grade === 'Miss' ? 0 : shift,
      record: false,
    };
    this.impactTime = this.stats.seconds;
    if (grade !== 'Miss') {
      this.size = this.drawSize();
      this.imbalance = clamp(
        this.imbalance * (grade === 'Perfect' ? 0.32 : grade === 'Great' ? 0.6 : 0.9) +
          shift * deckMass(size) / lower.width,
        -1,
        1,
      );
      this.level = difficulty(this.stats.floors);
    }
    this.phase = this.collapsed ? 'collapse' : 'settle';
    this.age = 0;
    return this.impact;
  }
}
