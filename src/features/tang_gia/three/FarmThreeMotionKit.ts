/**
 * Shared spring-damper physics, smooth angle interpolation, and coherent wind field
 * for crisp, lively Three.js Tăng Gia animations.
 */

export class SpringScalar {
  value: number;
  velocity = 0;
  target: number;
  stiffness: number;
  damping: number;

  constructor(initial = 1, stiffness = 210, damping = 14) {
    this.value = initial;
    this.target = initial;
    this.stiffness = stiffness;
    this.damping = damping;
  }

  impulse(v: number) {
    this.velocity += v;
  }

  step(dt: number): number {
    const safeDt = Math.min(0.05, Math.max(0.0005, dt));
    const force = (this.target - this.value) * this.stiffness;
    this.velocity = (this.velocity + force * safeDt) * Math.max(0, 1 - this.damping * safeDt);
    this.value += this.velocity * safeDt;
    return this.value;
  }
}

export function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(1, Math.max(0, alpha));
}

export function windWave(nowSec: number, x: number, z: number, strength = 1): number {
  const primary = Math.sin(nowSec * 1.9 + x * 0.48 + z * 0.34);
  const gust = Math.sin(nowSec * 0.72 + x * 0.18 - z * 0.22) * 0.5;
  return (primary + gust) * 0.032 * strength;
}
