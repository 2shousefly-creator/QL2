import { useEffect } from 'react';
import type { BattleEvent, Effect, RegionId } from './model';

// Three original pentatonic scores and procedural combat cues. No network,
// autoplay, sample packs or shared AudioContext state with the other games.
export type TranAiScore = 'camp' | 'battle' | 'boss' | 'silent';
const tunes = {
  camp:   { step:.34, notes:[62,69,74,0,76,74,69,0,65,72,77,76,74,69,0,0, 62,65,69,72,74,0,76,79,77,76,74,69,65,0,0,0], bass:[38,41,36,33] },
  battle: { step:.25, notes:[62,65,69,72,0,69,74,0,72,74,77,76,74,72,69,0, 67,69,72,74,77,0,76,74,72,69,65,67,69,0,62,0], bass:[38,36,34,33] },
  boss:   { step:.21, notes:[50,0,57,62,65,0,62,57,53,60,65,68,69,0,65,62, 57,0,65,69,72,69,67,65,64,0,57,60,62,57,50,0], bass:[38,34,31,33] },
};
const motifs:Record<Effect,number[]> = {
  guard:[48,55,60], protect:[55,60,67], resist:[50,57,65,69], share:[55,50,43],
  interrupt:[69,62,50], break:[57,52,45], slash:[67,76,62], mark:[74,81,74],
  pull:[64,57,53,50], volley:[69,64,67,62], chain:[79,71,82,74], snipe:[76,88,64],
  burn:[45,57,64,50], cleanse:[72,76,79,84], heal:[67,72,76], haste:[60,62,65,69], rescue:[62,69,77,81],
};
const warnings:Record<RegionId,number[]> = {
  gate:[43,43,36], forest:[74,77,73], harbor:[57,50,52], ash:[50,56,62],
};
const hz=(key:number)=>440*Math.pow(2,(key-69)/12);

class Score {
  private audio?:AudioContext;
  private step=0;
  private beat=0;
  private timer?:number;
  private volume?:GainNode;
  private voices=new Set<OscillatorNode>();
  private previous=new Map<string,number>();
  mode:TranAiScore='silent';
  unlock=()=>{
    if (this.mode==='silent' || document.hidden) return;
    try {
      const AudioCtor = window.AudioContext ??
        (window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
      if (!AudioCtor) return;
      if(!this.audio){
        const ctx = this.audio = new AudioCtor();
        this.volume = ctx.createGain();
        this.volume.gain.value=.37;
        this.volume.connect(ctx.destination);
        this.beat=ctx.currentTime;
        this.timer=window.setInterval(this.update,90);
      }
      if(this.audio.state!=='running') void this.audio.resume().catch(()=>{});
    } catch { /* Audio availability is never a condition for starting play. */ }
  };
  private tone(note:number, level:number, duration:number, type:OscillatorType='sine', delay=0, fall=1){
    const ctx=this.audio; if(!ctx||!this.volume||ctx.state!=='running'||this.voices.size>=26||document.hidden||this.mode==='silent')return;
    const now=ctx.currentTime+delay;
    const osc=ctx.createOscillator(), gain=ctx.createGain(), freq=hz(note);
    osc.type=type;osc.frequency.setValueAtTime(freq,now);
    if(fall!==1)osc.frequency.exponentialRampToValueAtTime(freq*fall,now+duration);
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.linearRampToValueAtTime(level,now+.008);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    osc.connect(gain); gain.connect(this.volume);
    this.voices.add(osc);
    osc.onended=()=>{this.voices.delete(osc);osc.disconnect();gain.disconnect();};
    osc.start(now);osc.stop(now+duration+.01);
  }
  private update=()=>{
    const ctx=this.audio, mode=this.mode;
    if(!ctx||ctx.state!=='running'||mode==='silent'||document.hidden||ctx.currentTime+.11<this.beat)return;
    const bar=tunes[mode], i=this.step, note=bar.notes[i];
    const delay=Math.max(0,this.beat-ctx.currentTime);
    if(note) this.tone(note,.046,bar.step*2.8,'triangle',delay);
    if(i%4===0){
      const base=bar.bass[Math.floor(i/8)];
      this.tone(base,.060,bar.step*5,'sine',delay);
      this.tone(base+19,.025,bar.step*3,'sine',delay+.05);
    }
    if(mode!=='camp'&&i%(mode==='boss'?2:4)===0)this.tone(49,.065,.18,'sine',delay,.27);
    this.beat=Math.max(ctx.currentTime,this.beat)+bar.step;
    this.step=(i+1)%bar.notes.length;
  };
  setMode(mode:TranAiScore){
    if (mode===this.mode) return;
    this.mode=mode;
    this.step=0;this.beat=this.audio?.currentTime??0;
    if(mode==='silent')this.stop();
  }
  private stop(){
    for(const voice of this.voices){try{voice.stop()}catch{/* already ended */}}
    this.voices.clear();
    this.previous.clear();
  }
  protect=()=>{if(document.hidden) this.stop();};
  tap=(e:Event)=>{
    if(!(e.target instanceof Element)||!e.target.closest('button,[role="button"]'))return;
    this.unlock();
    this.tone(80,.041,.065,'sine',0,.8);
  };
  private ready(tag:string,interval:number){
    const now=performance.now();
    if (now-(this.previous.get(tag)??-Infinity)<interval)return false;
    this.previous.set(tag,now); return true;
  }
  telegraph(region:RegionId){
    if (!this.ready('telegraph',400)) return;
    warnings[region].forEach((key,i)=>this.tone(key,.125,.42,'triangle',i*.11,.85));
  }
  result(won:boolean){
    (won?[62,65,69,74,81]:[60,57,53,50]).forEach((key,i)=>this.tone(key,.12,.63,'triangle',i*.11));
  }
  event(event:BattleEvent){
    if(!this.ready(event.kind,event.kind==='cast'?100:160))return;
    switch(event.kind){
      case 'cast': (motifs[event.effect??'slash']??motifs.slash).forEach((key,i)=>this.tone(key,.083,.28,'triangle',i*.048));break;
      case 'damage': this.tone(event.effect==='burn'?43:event.effect==='chain'?85:55,.083,.085,'triangle',0,.44); break;
      case 'interrupt': this.tone(80,.11,.31,'triangle',0,.52); this.tone(46,.16,.25,'sine');break;
      case 'heal':this.tone(74,.048,.21);this.tone(81,.041,.19,'sine',.065);break;
      case 'shield':this.tone(60,.067,.31,'sine',0,1.4);break;
      case 'wave':this.tone(48,.09,.48,'triangle');this.tone(55,.073,.41,'triangle',.12);break;
      case 'status':this.tone(65,.035,.18,'sine',0,.7);break;
    }
  }
  close(){
    this.setMode('silent');
    window.clearInterval(this.timer);
    if(this.audio)void this.audio.close().catch(()=>{});
    this.audio=undefined;
    this.volume=undefined;
  }
}
let current:Score|undefined;
export function useTranAiSound(enabled:boolean,mode:TranAiScore){
  useEffect(()=>{
    if(!enabled)return;
    const score=new Score();
    current=score;
    window.addEventListener('pointerdown',score.unlock,true);
    window.addEventListener('click',score.tap,true);
    document.addEventListener('visibilitychange',score.protect);
    return ()=>{
      if(current===score)current=undefined;
      score.close();
      window.removeEventListener('pointerdown',score.unlock,true);
      window.removeEventListener('click',score.tap,true);
      document.removeEventListener('visibilitychange',score.protect);
    };
  },[enabled]);
  useEffect(()=>{ if(enabled)current?.setMode(mode); },[enabled,mode]);
}
export const soundForEvent=(event:BattleEvent)=>current?.event(event);
export const soundForWarning=(region:RegionId)=>current?.telegraph(region);
export const soundForResult=(won:boolean)=>current?.result(won);
