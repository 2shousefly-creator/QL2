import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Pause, Play, ShieldAlert, Swords, Timer, Zap } from 'lucide-react';
import { HEROES, ENEMIES } from './catalog';
import { heroPortrait, skillIcon } from './art';
import { bossStage, clock } from './CampaignPanels';
import BattleView from './BattleView';
import type { Battle, BattleSnapshot, CombatUnit, Stage } from './model';

export type Session = { battle:Battle; runId:string; practice:boolean; replay:boolean; stage:Stage };
type Props = {
  session:Session; reducedMotion:boolean; soundEnabled:boolean; paused:boolean;
  pause:()=>void; resume:()=>void; stop:()=>void;
  onResult:(snapshot:BattleSnapshot)=>void; controls:React.ReactNode;
};
const pct=(value:number)=>Math.min(100,Math.max(0,value))+'%';
function castState(unit:CombatUnit) {
  if (!unit.alive) return 'Đã gục';
  if (unit.statuses.includes('Đã cứu')) return 'Đã cứu';
  if (unit.statuses.includes('Choáng')) return 'Choáng';
  if (unit.energy<100) return Math.floor(unit.energy)+'/100';
  return '';
}
function CastButton({unit,cast}:{unit:CombatUnit;cast:()=>void}) {
  const hero=HEROES[unit.id], reason=castState(unit);
  return <button className={'ta-cast '+(!reason?'ta-ready':!unit.alive?'ta-out':'')} onClick={cast}
    aria-label={hero.name+' · '+hero.ultimate.name+' · '+(reason||'Sẵn sàng')+' · '+Math.ceil(unit.hp)+' máu'}
    aria-disabled={!!reason} title={hero.ultimate.text}>
    <div className="ta-cast-face">
      <img alt="" src={heroPortrait(unit.id)}/>
      <img className="ta-mini-icon" alt="" src={skillIcon(unit.id)}/>
      <small>{reason||'Tung chiêu'}</small>
    </div>
    <div className="ta-track ta-hp"><i style={{width:pct(unit.hp/unit.maxHp*100)}}/></div>
    <div className="ta-track"><i style={{width:pct(unit.energy)}}/></div>
    <span>{hero.ultimate.name}</span>
  </button>;
}
export function BattlePanel({session,reducedMotion,soundEnabled,paused,pause,resume,stop,onResult,controls}:Props) {
  const {battle,stage,replay}=session;
  const [snap,paint]=useState(()=>battle.snapshot());
  const [speed, setSpeed]=useState(1);
  const [auto,setAuto]=useState(false);
  const [exit,confirmExit]=useState(false);
  const finished=useRef(false);
  const [notice,show]=useState('');
  const noticeTimer=useRef<number|undefined>(undefined);
  const resumeRef=useRef<HTMLButtonElement>(null);
  const pauseRef=useRef<HTMLButtonElement>(null);
  const callback=useRef({pause,onResult});
  callback.current={pause,onResult};

  function cast(slot:number) {
    if (paused || finished.current || document.hidden) return;
    const unit=battle.snapshot().units.find(x=>x.side==='hero' && x.slot===slot);
    if (!unit) return;
    const reason=castState(unit);
    const ok=!reason && battle.cast(slot);
    const hero=HEROES[unit.id];
    const lack=unit.energy<100 && reason.endsWith('/100');
    show(ok?hero.ultimate.name:hero.name+': '+(lack?'Chưa đủ năng lượng':reason||'Chưa thể tung chiêu'));
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current=window.setTimeout(()=>show(''),1250);
    const next=battle.snapshot();
    if(next.phase!=='fighting') {
      finished.current=true;
      callback.current.onResult(next);
      return;
    }
    paint(next);
  }
  const castRef=useRef(cast);
  castRef.current=cast;
  useLayoutEffect(()=>()=>window.clearTimeout(noticeTimer.current),[]);
  useLayoutEffect(()=>{
    if(paused) {
      resumeRef.current?.focus({preventScroll:true});
      return;
    }
    confirmExit(false);
    pauseRef.current?.focus({preventScroll:true});
    let stopped=false, frame=0, previous=performance.now(), debt=0;
    const step=1/30;
    const suspend=()=>{
      if(stopped || finished.current)return;
      stopped=true;
      callback.current.pause();
    };
    const visibility=()=>{if(document.hidden)suspend();};
    const key=(event:KeyboardEvent)=>{
      if(event.repeat || event.metaKey || event.altKey || event.ctrlKey || !/^[1-4]$/.test(event.key))return;
      event.preventDefault();
      castRef.current(Number(event.key)-1);
    };
    function render(now:number) {
      if(stopped||finished.current)return;
      if(document.hidden){suspend();return;}
      debt+=Math.max(0,Math.min(.15,(now-previous)/1000))*speed;
      previous=now;
      if(debt>=step) {
        while(debt>=step){battle.tick(step,auto);debt-=step;}
        const next=battle.snapshot();
        if(next.phase!=='fighting') {
          finished.current=true;
          callback.current.onResult(next);
          return;
        }
        paint(next);
      }
      frame=requestAnimationFrame(render);
    }
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('blur',suspend);
    window.addEventListener('pagehide',suspend);
    window.addEventListener('keydown',key);
    visibility();
    if(!stopped)frame=requestAnimationFrame(render);
    return ()=>{
      stopped=true;
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('blur',suspend);
      window.removeEventListener('pagehide',suspend);
      window.removeEventListener('keydown',key);
    };
  },[battle,paused,auto,speed]);

  const party=snap.units.filter(x=>x.side==='hero').sort((a,b)=>a.slot-b.slot);
  const boss=snap.units.find(x=>x.side==='enemy' && ENEMIES[x.id]?.boss && x.alive);
  const isBoss=bossStage(stage);
  const warning=snap.telegraph;
  return <div className="ta-battle">
    <div className="ta-battle-play" inert={paused}>
      <div className="ta-hud">
        <button className="ta-icon" ref={pauseRef} aria-label="Tạm dừng" onClick={pause}><Pause/></button>
        <div><strong>{stage.title}</strong><small><Timer/>{clock(snap.elapsed)} · Đợt {snap.wave}/{snap.waveCount}</small></div>
        {session.practice&&<span className="ta-practice">Tập</span>}
        {replay?<><button className="ta-icon" aria-pressed={auto} aria-label="Tự dùng chiêu chủ lực" onClick={()=>setAuto(!auto)}>Tự dùng</button>
          <button className="ta-icon" aria-pressed={speed===2} aria-label="Tốc độ gấp đôi" onClick={()=>setSpeed(speed===2?1:2)}>{speed}×</button></>
          :<span className="ta-eyebrow">{session.practice?'':'Lần đầu'}</span>}
      </div>
      <div className="ta-field">
        <BattleView snapshot={snap} region={stage.region} boss={isBoss} reducedMotion={reducedMotion} soundEnabled={soundEnabled} paused={paused}/>
        {boss&&<div className="ta-boss"><span>{ENEMIES[boss.id].name}</span><small>{Math.ceil(boss.hp/boss.maxHp*100)}%</small>
          <div className="ta-track"><i style={{width:pct(boss.hp/boss.maxHp*100)}}/></div>
        </div>}
      </div>
      <div className="ta-action-bar">
        {warning?<div className="ta-alert" data-can-stop={warning.interruptible}>
          <div className="ta-row" role="status">
            <strong>{warning.icon} {warning.title}</strong>
            <span>{warning.interruptible?'Có thể ngắt':'Không thể ngắt'}</span>
          </div>
          <div className="ta-track"><i style={{width:pct(warning.progress*100)}}/></div>
        </div>:<div className="ta-quiet" role="status"><Zap/>{notice||'Chạm chân dung sáng để tung chủ lực.'}</div>}
        <div className="ta-cards">{party.map(u=><CastButton key={u.uid} unit={u} cast={()=>cast(u.slot)}/>)}</div>
      </div>
    </div>
    {paused&&<div className="ta-veil"><section className="ta-sheet" role="dialog" aria-modal="true" aria-label="Tạm dừng">
      <div className="ta-eyebrow">{stage.title} · {clock(snap.elapsed)}</div>
      <h2>{exit?'Rời trận?':'Tạm dừng'}</h2>
      {exit?<><p>Đội sẽ trở về màn xếp đội. Trận chưa kết thúc nên không có phần thưởng.</p>
        <button className="ta-cta" onClick={()=>confirmExit(false)}><Swords/>Ở lại</button>
        <button onClick={stop}><ArrowLeft/>Rời trận</button></>
        :<>
          <p><ShieldAlert/>{stage.intro}</p>
          <button className="ta-cta" ref={resumeRef} onClick={resume}><Play/>Tiếp tục</button>
          {controls}
          <details><summary>Chiêu chủ lực của đội</summary>{party.map(u=><p key={u.id}><b>{HEROES[u.id].ultimate.name}:</b> {HEROES[u.id].ultimate.text}</p>)}</details>
          <button onClick={()=>confirmExit(true)}><ArrowLeft/>Rời trận</button>
        </>}
    </section></div>}
  </div>;
}
