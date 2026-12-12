class SoundManager {
  private ctx: AudioContext | null = null;
  private enabled: boolean = true;
  private waterNoise:AudioBuffer|null=null;
  private waterVoices=new Set<AudioBufferSourceNode>();

  private metalVoices=new Set<OscillatorNode>();
  public stopMetal(){for(const voice of this.metalVoices){try{voice.stop();}catch{}}this.metalVoices.clear();}
  public playMetal(kind:'guard'|'slash'|'recall'|'heavy'|'summon'|'volley'|'mark'|'reunion',rate=1){
    if(!this.enabled)return;this.initCtx();const ctx=this.ctx;if(!ctx||this.metalVoices.size>=6)return;
    const speed=Math.max(1,Math.min(2,rate)),now=ctx.currentTime,duration=(kind==='summon'?.22:kind==='volley'?.13:kind==='reunion'?.18:kind==='heavy'?.12:.085)/speed,base=kind==='guard'?1250:kind==='slash'?2100:kind==='recall'?1650:kind==='summon'?620:kind==='volley'?1850:kind==='mark'?2900:kind==='reunion'?1400:520;
    for(const partial of [1,2.76]){const voice=ctx.createOscillator(),gain=ctx.createGain();voice.type='sine';voice.frequency.setValueAtTime(base*partial,now);voice.frequency.exponentialRampToValueAtTime(base*partial*.65,now+duration);gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(.035/partial,now+.003/speed);if(kind==='volley')for(let pulse=1;pulse<5;pulse++){gain.gain.setValueAtTime(.009/partial,now+pulse*.018/speed);gain.gain.linearRampToValueAtTime(.026/partial,now+(pulse*.018+.003)/speed);}gain.gain.exponentialRampToValueAtTime(.001,now+duration);voice.connect(gain);gain.connect(ctx.destination);this.metalVoices.add(voice);voice.onended=()=>{this.metalVoices.delete(voice);voice.disconnect();gain.disconnect();};voice.start();voice.stop(now+duration);}
  }
  public stopWater() {
    for(const voice of this.waterVoices){try{voice.stop();}catch{}}
    this.waterVoices.clear();
  }

  public playWater(kind:'shot'|'impact'|'slash'|'pull'|'burst'|'body'|'heal',phase=0,rate=1) {
    if(!this.enabled)return;
    this.initCtx();const ctx=this.ctx;if(!ctx||this.waterVoices.size>=8)return;
    try {
      if(!this.waterNoise){this.waterNoise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.15),ctx.sampleRate);const data=this.waterNoise.getChannelData(0);
        // Audio-only deterministic noise; never consumes combat randomness.
        let seed=0x21a7;for(let i=0;i<data.length;i++){seed=(seed*1664525+1013904223)>>>0;data[i]=(seed/4294967296*2-1)*.7;}}
      const voice=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();voice.buffer=this.waterNoise;
      const speed=Math.max(1,Math.min(2,rate)),now=ctx.currentTime,duration=(kind==='shot'?.055:kind==='impact'?.075:.12)/speed;voice.playbackRate.value=speed;
      const frequency=kind==='body'?170:kind==='pull'?250+phase*1300:kind==='heal'?1250:kind==='burst'?450:kind==='slash'?2200:1800;
      filter.type='bandpass';filter.Q.value=kind==='body'?2.5:.65;filter.frequency.setValueAtTime(frequency,now);
      filter.frequency.exponentialRampToValueAtTime(kind==='pull'?frequency*1.12:Math.max(90,frequency*.35),now+duration);
      gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(kind==='body'?.025:kind==='pull'?.04:kind==='burst'?.12:.07,now+.008/speed);gain.gain.exponentialRampToValueAtTime(.001,now+duration);
      voice.connect(filter);filter.connect(gain);gain.connect(ctx.destination);this.waterVoices.add(voice);
      voice.onended=()=>{this.waterVoices.delete(voice);voice.disconnect();filter.disconnect();gain.disconnect();};voice.start();voice.stop(now+duration);
    }catch{}
  }

  constructor() {
    // Lazy init audio context on user interaction
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if(!enabled){this.stopWater();this.stopMetal();}
  }

  public toggleMute(): boolean {
    this.enabled = !this.enabled;
    if(!this.enabled){this.stopWater();this.stopMetal();}
    return this.enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public playError() {
    this.playSignalError();
  }

  public playSuccess() {
    this.playFormationSuccess();
  }

  private initCtx() {
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  public playClick() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(600, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.05);

      gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.05);
    } catch {}
  }

  public playBubblePop() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(400, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.08);

      gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.08);
    } catch {}
  }

  public playXpFull() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);

        gain.gain.setValueAtTime(0.15, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.25);

        osc.connect(gain);
        gain.connect(this.ctx!.destination);

        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.25);
      });
    } catch {}
  }

  public playChallengeStart() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.3);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.35);
    } catch {}
  }

  public playChallengeReset() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.25);

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.25);
    } catch {}
  }

  public playPromotionFanfare() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const fanfare = [
        { freq: 440, time: 0, duration: 0.15 },
        { freq: 554.37, time: 0.15, duration: 0.15 },
        { freq: 659.25, time: 0.3, duration: 0.15 },
        { freq: 880, time: 0.45, duration: 0.5 },
      ];

      fanfare.forEach((note) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(note.freq, now + note.time);

        gain.gain.setValueAtTime(0.2, now + note.time);
        gain.gain.exponentialRampToValueAtTime(0.001, now + note.time + note.duration);

        osc.connect(gain);
        gain.connect(this.ctx!.destination);

        osc.start(now + note.time);
        osc.stop(now + note.time + note.duration);
      });
    } catch {}
  }

  public playRhythmHit(type: "perfect" | "good" | "miss") {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      if (type === "perfect") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(1320, now + 0.06);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      } else if (type === "good") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.05);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      } else {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.08);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      }

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.08);
    } catch {}
  }

  public playMetronomeBeat(isAccent: boolean = false) {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      const freq = isAccent ? 1200 : 800;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(isAccent ? 0.15 : 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.03);
    } catch {}
  }

  public playSignalTone(tileIndex: number, totalTiles: number = 9) {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const frequencies = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99]; // C4, D4, E4, G4, A4, C5, D5, E5, G5
      const freq = frequencies[tileIndex % frequencies.length] || 440;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.15);
    } catch {}
  }

  public playSignalError() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.2);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.2);
    } catch {}
  }

  public playPiecePick() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(450, now);
      osc.frequency.exponentialRampToValueAtTime(650, now + 0.05);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.05);
    } catch {}
  }

  public playPiecePlace() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.06);

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.06);
    } catch {}
  }

  public playPieceRotate() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(700, now);
      osc.frequency.exponentialRampToValueAtTime(850, now + 0.04);

      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.04);
    } catch {}
  }

  public playFormationSuccess() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
      notes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);

        gain.gain.setValueAtTime(0.15, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.2);

        osc.connect(gain);
        gain.connect(this.ctx!.destination);

        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.2);
      });
    } catch {}
  }

  public playGunshot() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      // Low punch oscillator
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.12);

      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.14);
    } catch {}
  }

  public playTargetHit() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(987.77, now); // B5
      osc.frequency.exponentialRampToValueAtTime(1318.51, now + 0.1); // E6

      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.12);
    } catch {}
  }

  public playTargetMiss() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.08);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.08);
    } catch {}
  }

  public playFarmPlant() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(380, now + 0.07);

      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch {}
  }

  public playFarmWater() {
    if (!this.enabled) return;
    this.initCtx();
    const ctx = this.ctx;
    if (!ctx) return;

    try {
      if (!this.waterNoise) {
        this.waterNoise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.18), ctx.sampleRate);
        const data = this.waterNoise.getChannelData(0);
        let seed = 0x21a7;
        for (let i = 0; i < data.length; i++) {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          data[i] = ((seed / 4294967296) * 2 - 1) * 0.7;
        }
      }
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      src.buffer = this.waterNoise;
      filter.type = "bandpass";
      filter.Q.value = 1.4;
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(520, now + 0.16);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.18);
    } catch {}
  }

  public playFarmCare() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      [587.33, 880].forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.055);
        gain.gain.setValueAtTime(0.1, now + idx * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.14);
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.14);
      });
    } catch {}
  }

  public playFarmHarvest(isPerfect = false) {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const notes = isPerfect ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = isPerfect ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);
        gain.gain.setValueAtTime(0.12, now + idx * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.2);
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(now + idx * 0.05);
        osc.stop(now + idx * 0.05 + 0.2);
      });
    } catch {}
  }

  public playFarmCoin() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      [987.77, 1318.51].forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.055);
        gain.gain.setValueAtTime(0.13, now + idx * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.18);
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.18);
      });
    } catch {}
  }

  public playFarmUpgrade() {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      [440, 554.37, 659.25, 880].forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.065);
        gain.gain.setValueAtTime(0.14, now + idx * 0.065);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.24);
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(now + idx * 0.065);
        osc.stop(now + idx * 0.065 + 0.24);
      });
    } catch {}
  }

  // Use the same audio context and mute switch as the farm.
  private playPetNotes(notes: number[][], timbre: OscillatorType) {
    if (!this.enabled) return;
    this.initCtx();
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const [offset, from, peak, end, duration] of notes) {
      const start = now + offset;
      const voice = ctx.createOscillator();
      const envelope = ctx.createGain();
      voice.type = timbre;
      voice.frequency.setValueAtTime(from, start);
      voice.frequency.exponentialRampToValueAtTime(peak, start + duration * .38);
      voice.frequency.exponentialRampToValueAtTime(end, start + duration);
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(.054, start + .018);
      envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
      voice.connect(envelope).connect(ctx.destination);
      voice.start(start);
      voice.stop(start + duration);
    }
  }

  public playPetWhistle() {
    this.playPetNotes([[0, 840, 1110, 1270, .19], [.16, 1240, 1470, 908, .29]], "sine");
  }

  public playPetGreeting(kind: string) {
    if (kind === "dog") this.playPetNotes([[0, 270, 470, 135, .21], [.21, 365, 520, 202, .14]], "triangle");
    else if (kind === "cat") this.playPetNotes([[0, 472, 780, 340, .46]], "triangle");
    else if (kind === "bird") this.playPetNotes([[0, 1220, 1830, 1560, .14], [.11, 1700, 1840, 1040, .19]], "sine");
    else this.playPetNotes([[0, 440, 550, 720, .16], [.12, 660, 880, 920, .22]], "sine");
  }

  public playFarmAnimal(species?: string) {
    if (!this.enabled) return;
    this.initCtx();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const base =
        species === "duck" || species === "muscovy_duck" ? 330 :
        species === "goose" || species === "turkey" || species === "ostrich" ? 260 :
        species === "quail" || species === "pheasant" ? 760 : 540;
      [0, 0.07].forEach((offset, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(base * (idx === 0 ? 1 : 1.18), now + offset);
        osc.frequency.exponentialRampToValueAtTime(base * 0.88, now + offset + 0.05);
        gain.gain.setValueAtTime(0.08, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.06);
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.06);
      });
    } catch {}
  }

  public triggerHaptic(type: "light" | "medium" | "heavy" = "light") {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        if (type === "light") navigator.vibrate(15);
        else if (type === "medium") navigator.vibrate(35);
        else if (type === "heavy") navigator.vibrate([40, 30, 60]);
      } catch {}
    }
  }
}

export const soundManager = new SoundManager();
