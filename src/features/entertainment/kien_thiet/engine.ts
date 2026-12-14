import { clamp, difficulty, rules as r } from './config';

export type Grade = keyof typeof r.points;
export function classify(offset: number, boosted = false): Grade {
  const distance = Math.abs(offset);
  if (distance <= r.width * (boosted ? r.boostPerfect : r.perfect)) return 'Perfect';
  if (distance <= r.width * r.great) return 'Great';
  if (distance <= r.width * (1 - r.goodOverlap)) return 'Good';
  return distance <= r.width * (1 - r.dangerOverlap) ? 'Dangerous' : 'Miss';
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
};
export type Layer = { x: number; kind: number };
export type Phase = 'swing' | 'fall' | 'settle' | 'over';

// The top deck defines the local origin. The camera follows it after contact,
// so even a long run drifting in one direction remains playable.
export class Tower {
  stats = newStats();
  phase: Phase = 'swing';
  layers: Layer[] = [{ x: 0, kind: -1 }];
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
  get top() {
    return this.layers[this.layers.length - 1].x;
  }
  get kind() {
    return this.stats.boost ? 7 : this.stats.floors % 8;
  }
  get sway() {
    return this.imbalance * Math.sin(this.stats.seconds * 3.6) * 5;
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
      if (this.phase === 'swing') this.swing();
      else if (this.phase === 'fall') {
        this.x += this.vx * r.step;
        this.y = this.startY + 0.5 * r.gravity * this.age ** 2;
        if (this.y >= r.dropDistance) hit = this.land();
      } else if (this.age >= (this.impact?.grade === 'Miss' ? r.missDelay : r.settle)) {
        this.phase = this.stats.lives ? 'swing' : 'over';
        this.age = 0;
        this.angle = ((this.stats.attempts % 2 ? 1 : -1) * Math.PI) / 2;
        this.swing();
      }
    }
    return hit;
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
    const grade = classify(dx, this.stats.boost > 0);
    const kind = this.kind;
    const points = scoreDrop(this.stats, grade);
    this.impact = {
      grade,
      points,
      kind,
      activated: this.stats.boost === r.boostDrops,
      dx: grade === 'Miss' || grade === 'Perfect' ? 0 : dx,
      record: false,
    };
    this.impactTime = this.stats.seconds;
    if (grade !== 'Miss') {
      this.layers.push({ x: this.top + this.impact.dx, kind });
      if (this.layers.length > 12) this.layers.shift();
      this.imbalance = clamp(
        this.imbalance * (grade === 'Perfect' ? 0.32 : grade === 'Great' ? 0.6 : 0.9) +
          this.impact.dx / r.width,
        -1,
        1,
      );
      this.level = difficulty(this.stats.floors);
    }
    this.phase = 'settle';
    this.age = 0;
    return this.impact;
  }
}
