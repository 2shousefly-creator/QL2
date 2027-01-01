import type { Impact } from './battle';
import { Ambience, type LandName, type Source } from './ambience';
import type { Debris } from './litter';

// Length, pitch, level, noise, how fast the noise is damped (low = deep
// rumble) and how quickly the sound fades.
const sounds = {
  burst: [.15, 180, .41, .66, .34, 5.4],
  sniper: [.6, 150, .72, .5, .24, 6.5],
  hush: [.09, 240, .13, .7, .5, 6],
  gun: [.55, 96, .82, .42, .16, 5.4],
  heavy: [.95, 62, 1, .42, .09, 4.8],
  blast: [1.2, 74, 1, .3, .064, 5.2],
  boom: [2.2, 46, 1, .42, .034, 4.4],
  // The end of a base: a long roll that shakes the speakers.
  doom: [7, 30, 1, 1, .016, 3.1],
  thud: [.42, 64, .6, .3, .3, 5.4],
  engine: [.75, 210, .34, .62, .2, 3.6],
  // Wood that splinters, stone that bursts and a wall that comes down.
  crack: [.62, 118, .5, .95, .4, 4.2],
  rubble: [2.1, 41, .95, .95, .07, 3],
  splash: [.95, 58, .5, .62, .3, 4.2],
  zap: [.3, 1240, .3, .3, .5, 6],
  // The whine of a laser and the hum of microwaves.
  laser: [.42, 1720, .13, .1, .5, 2.2],
  hum: [.5, 94, .42, .16, .3, 2],
  // A small charge that throws something clear.
  pop: [.3, 128, .5, .6, .3, 6.5],
  ping: [.12, 752, .28, 0, .34, 5.4],
  // One note of a trumpet call.
  horn: [1.5, 262, .4, 0, .3, 3.4],
  // Two wails of an air raid siren.
  siren: [2.8, 470, .34, 0, .3, .7],
} as const;
type Sound = keyof typeof sounds;
const LARGE: readonly Sound[] = ['blast','boom','heavy','doom','rubble'];

// Render the transients once. Every weapon reuses the buffers and only needs
// a short source node, gain and stereo panner when it fires within the view.
export class AudioBus {
  enabled = false;
  private ctx?: AudioContext;
  private master?: GainNode;
  private buffers = new Map<Sound, AudioBuffer>();
  private next = new Map<Sound, number>();
  private voices = 0;
  private ambience?: Ambience;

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
          const [seconds, hz, level, noise, damping, fade] = sounds[name];
          const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
          const data = buffer.getChannelData(0);
          let phase = 0, rumble = 0;
          for (let i = 0; i < data.length; i++) {
            const t = i / data.length, s = i / ctx.sampleRate;
            const hiss = Math.random() * 2 - 1;
            rumble += (hiss - rumble) * damping;
            phase += Math.PI * 2 * hz * (name === 'ping' ? (t > .46 ? 1.49 : 1) : name === 'horn' ? 1+.004*Math.sin(s*34)*Math.min(1,s*3) : name === 'siren' ? .62+.5*Math.sin(Math.PI*((s*.72)%1))**.7 : name === 'laser' ? 1+.02*Math.sin(s*260) : name === 'hum' ? 1+.1*Math.sin(s*120) : .47 + 1.46 * Math.exp(-28 * t)) / ctx.sampleRate;
            const tone = name === 'horn' || name === 'siren' ? (Math.sin(phase)+.62*Math.sin(phase*2)+.44*Math.sin(phase*3)+.2*Math.sin(phase*4))*.42*Math.min(1,s*22) : (name === 'zap' || name === 'hum' ? Math.sign(Math.sin(phase + 5*Math.sin(s*900))) * .5 : Math.sin(phase)) * (LARGE.includes(name) ? .45 : .66);
            const crack = hiss * Math.exp(-s * 48);
            data[i] = level * Math.min(1, s * 560) * Math.exp(-fade * t) *
              (tone + noise * (rumble * (damping < .05 ? 11 : 6) + crack * 2));
          }
          this.buffers.set(name, buffer);
        }
      }
      this.master!.gain.value = .32;
      void this.ctx.resume().catch(() => {});
    } catch { this.enabled = false; }
  }

  // The land and the engines, for as long as somebody asks for them.
  surround(land: LandName, sources: Source[]) {
    if (!this.enabled || !this.ctx || !this.master) return;
    (this.ambience ??= new Ambience(this.ctx,this.master)).tend(land,sources);
  }

  private play(name: Sound, pan: number, volume = 1, pitch = 0, wait = 0) {
    const ctx = this.ctx, buffer = this.buffers.get(name);
    if (!this.enabled || !ctx || !buffer || !this.master || ctx.state !== 'running' ||
        this.voices >= (LARGE.includes(name) ? 18 : 13) || !pitch && (this.next.get(name) ?? 0) > ctx.currentTime) return;
    this.next.set(name, ctx.currentTime + (name === 'boom' ? .22 : name === 'blast' ? .11 : .057));
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = pitch || .88 + Math.random() * .23;
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = Math.max(-1, Math.min(1, pan));
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(stereo).connect(this.master);
    this.voices++;
    source.onended = () => { this.voices--; source.disconnect(); gain.disconnect(); stereo.disconnect(); };
    source.start(ctx.currentTime+wait);
  }

  ping() { this.play('ping', 0); }
  // Three notes upwards and the chord above them, for a promotion.
  honour() {
    this.play('thud',0,.8);
    [[1,0],[1.26,.16],[1.498,.32],[1,.52],[1.26,.52],[2,.52]].forEach(([pitch,wait]) => this.play('horn',(pitch-1.4)*.5,wait > .5 ? .62 : .8,pitch,wait));
  }
  // Something that stood in the way has come down.
  crash(kind: string, large: boolean, pan: number) {
    this.play(kind === 'tree' || !large ? 'crack' : 'rubble',pan,large ? 1.3 : .8);
    if (large) this.play('thud',pan,.9);
  }
  // Somebody breaks through a fence, a shell sets straw alight.
  smash(of: Debris, by: 0 | 1 | 2, pan: number) {
    const loud = by ? 1 : .5;
    if (of === 'rail' || of === 'planks') this.play('crack',pan,.5*loud,1.25+Math.random()*.3);
    else if (of === 'pole') { this.play('crack',pan,.9,.8); this.play('thud',pan,.6,0,.8); }
    else if (of === 'stones' || of === 'sacks') this.play('rubble',pan,.55);
    else if (of === 'drums') this.play('blast',pan,.6,1.2);
    else if (of === 'hay') this.play('crack',pan,.22,.6);
  }
  combat(e: Impact, pan: number) {
    const {gun} = e, light = gun === 'burst';
    if (e.type !== 'built' && e.type !== 'tag') this.ambience?.hush(light ? .5 : e.type === 'shot' && gun !== 'howitzer' && gun !== 'naval' ? .75 : 1);
    switch (e.type) {
      case 'built': this.ping(); return;
      // The engine of a ballistic missile takes hold, and one is about to land.
      case 'ignite': this.play('doom',pan,.62,1.7); this.play('boom',pan,.7,.8); for (let i=0;i<4;i++) this.play('engine',pan,1.7-i*.3,.5,i*.7); return;
      case 'alarm': this.play('siren',pan*.4,.9,1); return;
      case 'zap': this.play(e.kind === 'burke' ? 'heavy' : 'pop',pan,.6); this.play('blast',pan,.45); return;
      case 'era': this.play('blast',pan,.8); return;
      case 'smoke': case 'flare': this.play('pop',pan); this.play('engine',pan,.5); return;
      case 'emp': this.play('zap',pan,1.6); this.play('boom',pan,.7); return;
      case 'spark': this.play('zap',pan,.5); return;
      // Two quick notes: somebody has been marked.
      case 'tag': this.play('ping',pan,.7,1.7); this.play('ping',pan,.7,2.2,.09); return;
      case 'ground':
        if (e.wet && !light) this.play('splash',pan);
        else this.play(light || gun === 'pulse' ? 'burst' : 'thud',pan,light ? .5 : 1);
        return;
      case 'ruin': this.play(e.wreck?.spec.group === 0 ? 'thud' : e.size > 2 || e.wreck?.spec.size ? 'boom' : 'blast',pan); return;
      case 'shot': {
        // Compressed gas throws it out.
        if (gun === 'ballistic') { this.play('heavy',pan,.9,.8); this.play('engine',pan,1.6,.42); this.play('pop',pan,1); return; }
        if (gun === 'nuke') { this.play('doom',pan*.5,.8); this.play('engine',pan,2.4); return; }
        if (gun === 'laser' || gun === 'beam') { this.play(gun === 'beam' ? 'hum' : 'laser',pan); return; }
        if (gun === 'pulse') { this.play('zap',pan,.8); this.play('heavy',pan,1.1); return; }
        const sound: Sound = light ? e.kind === 'sapper' || e.kind === 'seal' ? 'hush' : e.kind === 'tower' && e.round?.source.faction === 'kc' ? 'sniper' : 'burst' :
          gun === 'howitzer' || gun === 'naval' ? 'heavy' : gun === 'cannon' ? 'gun' : gun === 'bomb' ? 'hush' : 'engine';
        this.play(sound,pan,gun === 'cruise' || e.kind === 'himars' ? 1.6 : 1);
        return;
      }
    }
    if (!e.size) return;
    if (light) { this.play('thud',pan,.4); return; }
    if (gun === 'ballistic') {
      // The crack, the blow that is felt more than heard, what goes off in its
      // turn, and everything that comes down again.
      this.play('boom',pan,2,.62); this.play('blast',pan,1.5,.7); this.play('doom',pan*.4,1.9,1.15,.03); this.play('heavy',pan,1.5,.55,.05);
      if (!e.wet) for (let i=0;i<3;i++) this.play('blast',pan,.8-i*.16,.8+i*.12,.3+i*.21);
      this.play(e.wet ? 'splash' : 'rubble',pan,1.4,.75,.42); this.play(e.wet ? 'splash' : 'rubble',pan,.9,.6,1.15);
      return;
    }
    this.play(gun === 'mine' || gun === 'nuke' || gun === 'orbital' || gun === 'bomb' ? 'boom' : gun === 'torpedo' ? 'splash' : 'blast',pan);
    if (gun === 'mine' && e.wet) this.play('splash',pan,1.6);
    if (gun === 'torpedo') this.play('blast',pan,.8);
    if (gun === 'nuke' || gun === 'orbital') { this.play('doom',pan*.3,1.9); this.play('heavy',pan,1.3); }
  }

  suspend() { void this.ctx?.suspend().catch(() => {}); }
  dispose() {
    this.enabled = false;
    void this.ctx?.close().catch(() => {});
    this.ctx = undefined;
    this.ambience = undefined;
    this.buffers.clear();
    this.next.clear();
  }
}
