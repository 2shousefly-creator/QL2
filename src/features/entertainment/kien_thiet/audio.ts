import { soundManager } from '../../../game/audio';
import type { Impact } from './engine';

const motifs = {
  tap: [540],
  drop: [440, 220],
  land: [120, 74],
  Miss: [290, 194, 123],
  Perfect: [659, 988],
  combo: [784, 988, 1175],
  boost: [440, 554, 659, 880, 1109],
  record: [523, 659, 784, 1047],
  over: [392, 330, 294, 196],
};
export class TowerAudio {
  private ctx?: AudioContext;
  enabled = false;
  unlock() {
    if (!this.enabled) return;
    try {
      this.ctx ??= new AudioContext();
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
    } catch {
      /* Audio may be disabled on the device. */
    }
  }
  play(key: keyof typeof motifs, pitch = 1, delay = 0) {
    const ctx = this.ctx;
    if (!ctx || !this.enabled || ctx.state !== 'running') return;
    const short = ['tap', 'drop', 'land'].includes(key);
    const duration = short ? 0.105 : 0.28;
    motifs[key].forEach((hz, i) => {
      const t = ctx.currentTime + delay + i * (short ? 0.038 : 0.081);
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.type = short || key === 'Miss' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(hz * pitch, t);
      if (short) osc.frequency.exponentialRampToValueAtTime(hz * 0.48, t + duration);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(key === 'land' ? 0.19 : 0.072, t + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain).connect(ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(t);
      osc.stop(t + duration);
    });
  }
  hit(hit: Impact, combo: number, vibrate: boolean) {
    if (vibrate) soundManager.triggerHaptic('light');
    this.play(hit.grade === 'Miss' ? 'Miss' : 'land');
    if (combo) this.play(combo > 1 ? 'combo' : 'Perfect', 2 ** (Math.min(12, combo - 1) / 12), 0.035);
    if (hit.activated) this.play('boost', 1, 0.25);
    else if (hit.record) this.play('record', 1, 0.22);
  }
  close() {
    void this.ctx?.close().catch(() => {});
    this.ctx = undefined;
  }
}
