import { clamp } from './arsenal';

// What can be heard when nobody fires: the land itself, and the engines of
// whatever moves near the middle of the screen. Everything is worked out here
// and repeats after a few seconds, so there is not a single file to load.

// Enough for sounds that are meant to be faint.
export const RATE = 22050;
const TAU = Math.PI*2, noise = () => Math.random()*2-1;

// A filter that lets through what lies around one pitch, sharper with a higher
// `q`. `low` is what lies below it.
class Band {
  low = 0;
  band = 0;
  step(input: number, hz: number, q: number) {
    const f = 2*Math.sin(Math.PI*Math.min(hz,RATE/6)/RATE);
    this.low += f*this.band;
    this.band += f*(input-this.low-this.band/q);
    return this.band/q;
  }
}
// The end runs over into the beginning, so that the repeat is not heard.
function endless(seconds: number, sound: (t: number, i: number) => number) {
  const n = Math.round(seconds*RATE), over = Math.round(Math.min(.5,seconds*.2)*RATE), out = new Float32Array(n);
  for (let i=-over;i<n;i++) {
    const v = sound(i/RATE,i);
    if (i < 0) out[n+i] = v*Math.sqrt(1+i/over);
    else if (i < n-over) out[i] = v;
    else out[i] = v*Math.sqrt((n-i)/over)+out[i];
  }
  return out;
}
const once = (seconds: number, sound: (t: number, part: number) => number) => {
  const n = Math.round(seconds*RATE);
  return Float32Array.from({ length:n },(_,i) => sound(i/RATE,i/n));
};
// A swell that comes back after `turns` within the whole.
const swell = (t: number, seconds: number, turns: number, at = 0) => .5+.5*Math.sin(TAU*(t*turns/seconds+at));

function wind(seconds: number, hz: number, howl: number) {
  const air = new Band(), pipe = new Band(), reed = new Band();
  return endless(seconds,t => {
    const gust = .35+.4*swell(t,seconds,2)+.25*swell(t,seconds,5,.3), n = noise();
    air.step(n,hz*(.6+.8*gust),.7);
    const tone = pipe.step(n,290+230*swell(t,seconds,3,.1)+90*swell(t,seconds,7),22)+.6*reed.step(n,610+260*swell(t,seconds,4,.6),26);
    return air.low*gust*.62+tone*howl*gust*gust*3.4;
  });
}
function surf(seconds: number) {
  const body = new Band(), foam = new Band();
  return endless(seconds,t => {
    const n = noise(), a = swell(t,seconds,2)**3, b = swell(t,seconds,3,.4)**4;
    body.step(n,420+700*a,.7);
    return body.low*(.16+.5*a+.3*b)+foam.step(n,2600,1.2)*(.05+.5*b+.3*a)*.5;
  });
}
// Two choirs of cicadas that swell in turn over leaves in the wind.
function cicadas(seconds: number) {
  const near = new Band(), far = new Band(), air = new Band();
  return endless(seconds,t => {
    const n = noise();
    air.step(n,700,.7);
    return air.low*.1*(.6+.4*swell(t,seconds,2))+near.step(n,3300,9)*(.55+.45*Math.sin(TAU*46*t))*swell(t,seconds,3)**2*1.5+far.step(n,3650,12)*(.6+.4*Math.sin(TAU*61*t))*(.3+.7*swell(t,seconds,2,.55))*.9;
  });
}
// Hardly any wind, and crickets in the grass.
function meadow(seconds: number) {
  const air = new Band();
  return endless(seconds,t => {
    const gust = .4+.4*swell(t,seconds,2)+.2*swell(t,seconds,5,.4), u = t/.62, k = Math.floor(u), f = (u-k)*.62, pulse = Math.floor(f/.045), g = f-pulse*.045;
    air.step(noise(),620*(.6+.8*gust),.7);
    const chirp = pulse < 4 && g < .026 && (k%8+8)%8 < 6 ? Math.sin(TAU*3480*t)*Math.sin(Math.PI*g/.026)**2 : 0;
    return air.low*gust*.42+chirp*.045*(.4+.6*swell(t,seconds,1,.2));
  });
}

// Engines. `beat` explosions or blades a second; the repeat holds a whole
// number of them.
function diesel(seconds: number, beat: number, clatter: number, tyres: number) {
  const block = new Band(), metal = new Band(), road = new Band(), steps = clatter ? 13 : 0;
  const links = Array.from({ length:Math.round(steps*seconds) },() => .35+Math.random()*.65);
  return endless(seconds,t => {
    const n = noise(), f = ((t*beat)%1+1)%1, fire = Math.exp(-f*5);
    let tone = 0;
    for (let k=1;k<9;k++) tone += Math.sin(TAU*beat*k*t+k*k)/k**.7;
    block.step(tone*.22+n*fire*.75,360,1.1);
    let out = block.low*.9;
    if (steps) {
      const u = t*steps, k = Math.floor(u), ring = Math.exp(-(u-k)*6);
      out += metal.step(n*ring*links[((k%links.length)+links.length)%links.length],1750,2.4)*clatter;
    }
    if (tyres) out += road.step(n,900,.8)*tyres;
    return out;
  });
}
// The blades beat the air, and the turbine sings above them.
function rotor(seconds: number, beat: number) {
  const thump = new Band(), hiss = new Band();
  return endless(seconds,t => {
    const f = ((t*beat)%1+1)%1, n = noise(), slap = Math.exp(-f*7)*Math.min(1,f*40);
    thump.step(n*slap*1.6+Math.sin(TAU*beat*8*t)*slap*.7,330,1.3);
    return thump.low*1.1+hiss.step(n,2100,1.4)*(.16+.4*slap)+Math.sin(TAU*1380*t)*.012;
  });
}
function screws(seconds: number) {
  const hull = new Band(), wash = new Band();
  return endless(seconds,t => {
    const n = noise();
    let tone = 0;
    for (let k=1;k<7;k++) tone += Math.sin(TAU*32*k*t+k*2.1)/k**.5;
    hull.step(tone*.3+n*.3,300,1);
    return hull.low*.8+wash.step(n,760,.7)*(.35+.3*swell(t,seconds,2));
  });
}

// Voices. A pitch that glides through the given points, rich in overtones, as
// it comes out of a throat and from far away.
function voice(seconds: number, path: readonly (readonly [time: number, hz: number, loud: number])[], throat: number, breath: number, dull: number) {
  const mouth = new Band(), air = new Band(), out = new Float32Array(Math.round((seconds+.35)*RATE));
  let phase = 0;
  for (let i=0;i<seconds*RATE;i++) {
    const t = i/RATE, k = Math.max(1,path.findIndex(p => p[0] >= t)), [t0,h0,l0] = path[k-1], [t1,h1,l1] = path[k] ?? path[path.length-1];
    const u = clamp((t-t0)/Math.max(.001,t1-t0),0,1), hz = h0+(h1-h0)*u;
    phase += hz/RATE;
    const raw = ((phase%1)*2-1)*(1-breath)+noise()*breath, v = (mouth.step(raw,throat,2.2)*1.6+raw*.12)*(l0+(l1-l0)*u);
    air.step(v,dull,.7);
    // What comes back from the edge of the village.
    out[i] += air.low;
    out[i+Math.round(.21*RATE)] += air.low*.24;
    if (i+Math.round(.34*RATE) < out.length) out[i+Math.round(.34*RATE)] += air.low*.12;
  }
  return out;
}

const sounds = {
  wind:() => wind(11,520,.16),
  howl:() => wind(13,430,1),
  surf:() => surf(12),
  cicadas:() => cicadas(11),
  meadow:() => meadow(11.16),
  track:() => diesel(2,26,1.5,.05),
  wheel:() => diesel(1.5,38,0,.34),
  rotor:() => rotor(2,11),
  ship:() => screws(3),
  chirp:() => once(.13,(t,p) => Math.sin(TAU*(2900*t+900*Math.sin(p*5)*.02+1900*t*t))*Math.sin(Math.PI*p)**1.4*.5),
  trill:() => once(.5,(t,p) => Math.sin(TAU*(2350*t+Math.sin(TAU*17*t)*3.1))*Math.sin(Math.PI*p)*.42),
  cock:() => voice(2.1,[[0,430,0],[.05,520,.7],[.2,560,.5],[.25,610,0],[.3,640,.8],[.47,700,.7],[.52,720,0],[.58,760,.8],[.72,880,.9],[.9,930,1],[1.35,900,.95],[1.75,760,.6],[2.1,520,0]],1500,.07,2600),
  dog:() => voice(.95,[[0,260,0],[.02,390,1],[.09,470,.9],[.17,270,0],[.4,260,0],[.42,400,.9],[.49,480,.8],[.58,270,0],[.62,260,0],[.64,380,.7],[.71,440,.6],[.8,250,0],[.95,250,0]],980,.24,1500),
  frog:() => once(.62,(t,p) => { const f = (t*27)%1; return (Math.sin(TAU*720*t)+.7*Math.sin(TAU*1180*t))*Math.exp(-f*6)*Math.min(1,f*16)*Math.sin(Math.PI*Math.min(1,p*1.15))*.4; }),
} as const;
type Name = keyof typeof sounds;
export const synthesize = (name: Name) => sounds[name]();
export const NAMES = Object.keys(sounds) as Name[];

export type Engine = 'track' | 'wheel' | 'rotor' | 'ship';
// Where it is between the left and the right edge, and how loud from there.
export type Source = { id: number; kind: Engine; pan: number; loud: number; pitch: number };
// The sound of a land never stops. Now and then one of its animals calls: how
// loud that is, and how many calls there are at most.
type Land = { bed: Name; level: number; calls: readonly (readonly [Name, number, number])[] };
export const LANDS = {
  jungle:{ bed:'cicadas', level:.15, calls:[['chirp',.13,5],['trill',.11,2],['chirp',.1,4]] },
  que:{ bed:'meadow', level:.34, calls:[['cock',.22,1],['dog',.2,1],['frog',.16,4],['chirp',.1,4]] },
  plains:{ bed:'meadow', level:.34, calls:[['chirp',.11,5],['trill',.1,2],['dog',.12,1],['cock',.12,1]] },
  desert:{ bed:'wind', level:.34, calls:[] },
  snow:{ bed:'howl', level:.3, calls:[] },
  sea:{ bed:'surf', level:.3, calls:[] },
} as const satisfies Record<string, Land>;
export type LandName = keyof typeof LANDS;

// No more engines than this at once.
const MOST = 4;
const LEVEL: Record<Engine, number> = { track:.3, wheel:.26, rotor:.3, ship:.3 };

type Voice = { source: AudioBufferSourceNode; gain: GainNode; pan: StereoPannerNode };
const TIRED = .9;

export class Ambience {
  private readonly buffers = new Map<Name, AudioBuffer>();
  private readonly out: GainNode;
  private readonly duck: GainNode;
  private land: { name: LandName; gain: GainNode; source: AudioBufferSourceNode } | null = null;
  private readonly engines = new Map<number, Voice>();
  private call = 0;
  private next = 0;

  constructor(private ctx: AudioContext, target: AudioNode) {
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.duck = ctx.createGain();
    this.out.connect(this.duck).connect(target);
  }

  // One new sound at a time, or the first picture would have to wait for all.
  private ready(name: Name) {
    const known = this.buffers.get(name);
    if (known) return known;
    const data = synthesize(name), buffer = this.ctx.createBuffer(1,data.length,RATE);
    buffer.getChannelData(0).set(data);
    this.buffers.set(name,buffer);
    return buffer;
  }
  private play(buffer: AudioBuffer, target: AudioNode, loop: boolean) {
    const source = this.ctx.createBufferSource(), gain = this.ctx.createGain(), pan = this.ctx.createStereoPanner();
    source.buffer = buffer;
    source.loop = loop;
    source.connect(gain).connect(pan).connect(target);
    source.onended = () => { source.disconnect(); gain.disconnect(); pan.disconnect(); };
    return { source, gain, pan };
  }

  // A shot is fired or something goes off: everything here steps back.
  hush(strength: number) {
    const {ctx:{currentTime:now},duck:{gain}} = this;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(Math.min(gain.value,1-.72*clamp(strength,0,1)),now,.04);
    gain.setTargetAtTime(1,now+.5,1.1);
  }

  // Called for as long as the battle goes on, a few times a second. Once it
  // stops being called all of this fades away by itself.
  tend(name: LandName, sources: Source[]) {
    const {ctx,engines,out} = this, now = ctx.currentTime;
    if (ctx.state !== 'running' || now < this.next) return;
    this.next = now+.2;
    out.gain.cancelScheduledValues(now);
    out.gain.setTargetAtTime(1,now,.5);
    out.gain.setTargetAtTime(0,now+TIRED,.25);

    const land = LANDS[name];
    if (this.land?.name !== name) {
      this.land?.source.stop();
      const {source,gain} = this.play(this.ready(land.bed),out,true);
      gain.gain.value = land.level;
      source.start(now,Math.random()*3);
      this.land = { name, gain, source };
      this.call = now+4+Math.random()*5;
      return;
    }
    if (land.calls.length && now > this.call) {
      this.call = now+6+Math.random()*9;
      const [voice,loud,most] = land.calls[Math.floor(Math.random()*land.calls.length)], buffer = this.ready(voice);
      const side = Math.random()*1.7-.85, pitch = .88+Math.random()*.24, far = .45+Math.random()*.55;
      for (let i=0,at=now+.05,n=1+Math.floor(Math.random()*most);i<n;i++) {
        const {source,gain,pan} = this.play(buffer,out,false);
        pan.pan.value = side;
        gain.gain.value = loud*far*(.7+Math.random()*.3);
        source.playbackRate.value = pitch*(voice === 'chirp' ? .85+Math.random()*.35 : .97+Math.random()*.06);
        source.start(at);
        at += buffer.duration*(voice === 'chirp' ? .9+Math.random()*1.4 : 1.05+Math.random()*.6);
      }
      return;
    }

    // Whoever is heard already keeps its voice unless another one is clearly
    // louder, or they would take turns all the time.
    const best = sources.sort((p,q) => q.loud*(engines.has(q.id) ? 1.25 : 1)-p.loud*(engines.has(p.id) ? 1.25 : 1)).slice(0,MOST);
    for (const [id,v] of engines) if (!best.some(s => s.id === id)) {
      v.gain.gain.setTargetAtTime(0,now,.2);
      v.source.stop(now+1.2);
      engines.delete(id);
    }
    for (const s of best) {
      let v = engines.get(s.id);
      if (!v) {
        // One that is still fading out counts as well.
        v = this.play(this.ready(s.kind),out,true);
        v.gain.gain.value = 0;
        v.pan.pan.value = clamp(s.pan,-1,1);
        v.source.playbackRate.value = s.pitch;
        v.source.start(now,Math.random()*1.2);
        engines.set(s.id,v);
      }
      // Four of them together are not four times as loud.
      v.gain.gain.setTargetAtTime(LEVEL[s.kind]*s.loud/Math.sqrt(Math.max(1,best.length*.6)),now,.18);
      v.pan.pan.setTargetAtTime(clamp(s.pan,-1,1)*.8,now,.2);
      v.source.playbackRate.setTargetAtTime(s.pitch,now,.25);
    }
  }
}
