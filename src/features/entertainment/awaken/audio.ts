import type { Impact } from './battle';

const sounds = {
  burst: [.15, 180, .41, .66],
  gun: [.38, 102, .78, .32],
  blast: [1.14, 77, 1, .24],
  thud: [.42, 64, .6, .3],
  engine: [.45, 235, .36, .38],
  ping: [.12, 752, .28, 0],
} as const;
type Sound = keyof typeof sounds;

// Render the transients once. Every weapon reuses the buffers and only needs
// a short source node, gain and stereo panner when it fires within the view.
export class AudioBus {
  enabled = false;
  private ctx?: AudioContext;
  private master?: GainNode;
  private buffers = new Map<Sound, AudioBuffer>();
  private next = new Map<Sound, number>();
  private voices = 0;

  unlock(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      if (this.master) this.master.gain.value = 0;
      return;
    }
    try {
      if (!this.ctx) {
        const ctx = this.ctx = new AudioContext();
        const master = this.master = ctx.createGain();
        master.connect(ctx.destination);
        for (const name of Object.keys(sounds) as Sound[]) {
          const [seconds, hz, level, noise] = sounds[name];
          const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
          const data = buffer.getChannelData(0);
          let phase = 0, rumble = 0;
          for (let i = 0; i < data.length; i++) {
            const t = i / data.length, s = i / ctx.sampleRate;
            const hiss = Math.random() * 2 - 1;
            rumble += (hiss - rumble) * (name === 'blast' ? .064 : .34);
            phase += Math.PI * 2 * hz * (name === 'ping' ? (t > .46 ? 1.49 : 1) : .47 + 1.46 * Math.exp(-28 * t)) / ctx.sampleRate;
            const tone = Math.sin(phase) * (name === 'blast' ? .45 : .66);
            const crack = hiss * Math.exp(-s * 48);
            data[i] = level * Math.min(1, s * 560) * Math.exp(-5.4 * t) *
              (tone + noise * (rumble * 6 + crack * 2));
          }
          this.buffers.set(name, buffer);
        }
      }
      this.master!.gain.value = .32;
      void this.ctx.resume().catch(() => {});
    } catch { this.enabled = false; }
  }

  private play(name: Sound, pan: number) {
    const ctx = this.ctx, buffer = this.buffers.get(name);
    if (!this.enabled || !ctx || !buffer || !this.master || ctx.state !== 'running' ||
        this.voices >= 12 || (this.next.get(name) ?? 0) > ctx.currentTime) return;
    this.next.set(name, ctx.currentTime + (name === 'blast' ? .13 : .057));
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = .88 + Math.random() * .23;
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = Math.max(-1, Math.min(1, pan));
    source.connect(stereo).connect(this.master);
    this.voices++;
    source.onended = () => { this.voices--; source.disconnect(); stereo.disconnect(); };
    source.start();
  }

  ping() { this.play('ping', 0); }
  combat(e: Impact, pan: number) {
    if (e.type === 'ground') { this.play(e.gun === 'burst' || e.gun === 'pulse' || e.gun === 'sniper' ? 'burst' : 'thud', pan); return; }
    if (e.type === 'built') this.ping();
    else if (e.type === 'ruin') this.play('blast', pan);
    else if (e.type === 'shot') this.play(e.gun === 'burst' ? 'burst' : e.gun === 'rocket' ? 'engine' : 'gun', pan);
    else if (e.size) this.play('blast', pan);
  }

  suspend() { void this.ctx?.suspend().catch(() => {}); }
  dispose() {
    this.enabled = false;
    void this.ctx?.close().catch(() => {});
    this.ctx = undefined;
    this.buffers.clear();
    this.next.clear();
  }
}
