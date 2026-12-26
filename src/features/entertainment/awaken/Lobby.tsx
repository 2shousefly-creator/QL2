import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen, Check, ChevronLeft, ChevronRight, ChevronsUp, Crosshair, Lock, Medal, Mountain, Plane, Play, Scale, ShieldHalf, Ship, Snowflake, Star, Sun, Trees, Wheat, X as Close, Zap,
} from 'lucide-react';
import { FACTIONS, X, Z, timer } from './arsenal';
import { GOAL_NAMES, STYLES, fieldOf, goalText, journeyOf, medalText, missionOf, naval, type MissionPlan, type Style } from './campaign';
import { medalCount, rankOf, RANKS, unlocked, type Career } from './career';
import { BIOMES, type Biome } from './fields';
import { GoalIcon } from './icons';
import { radarTerrain } from './indicators';
import { Landscape } from './landscape';
import type { Saved } from './snapshot';

// Two taps for anything that cannot be undone. The first one lapses.
export function useSure() {
  const [sure,setSure] = useState(false);
  useEffect(() => {
    if (!sure) return;
    const id = window.setTimeout(() => setSure(false),3000);
    return () => window.clearTimeout(id);
  }, [sure]);
  return [sure,() => setSure(true)] as const;
}

const climates: Record<Biome, typeof Trees> = { jungle: Trees, desert: Sun, snow: Snowflake, plains: Wheat };
const styles: Record<Style, typeof Zap> = { steady: Scale, rush: Zap, turtle: ShieldHalf, air: Plane };

export function Medals({ bits, size = 16 }: { bits: number; size?: number }) {
  return <span className="aw-medals" role="img" aria-label={medalCount(bits) + ' trên 3 huy chương'}>
    {[1,2,4].map(bit => <Medal key={bit} size={size} data-won={bits & bit ? true : undefined}/>)}
  </span>;
}

export function Grade({ data, open }: { data: Career; open: () => void }) {
  const rank = rankOf(data.stars), next = RANKS[rank.index+1];
  return <button className="aw-grade" onClick={open} aria-label={'Quân hàm ' + rank.name}>
    <span className="aw-emblem"><ChevronsUp size={22}/></span>
    <span><b>{rank.name}</b><progress max={RANKS.length-1} value={rank.index}/></span>
    <small>{rank.index+1}/{RANKS.length}</small>{!next && <Star size={14} fill="currentColor"/>}
  </button>;
}

// The real layout of the battlefield, drawn by the same code as the radar.
function Preview({ plan }: { plan: MissionPlan }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    const ctx = canvas.current!.getContext('2d')!;
    ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
    const id = window.setTimeout(() => {
      if (!live) return;
      const field = fieldOf(plan), scale = ctx.canvas.width/(2*X), {type} = plan.goal;
      ctx.setTransform(1,0,0,1,0,0);
      ctx.drawImage(radarTerrain(new Landscape(field,1)),0,0,ctx.canvas.width,ctx.canvas.height);
      ctx.setTransform(scale,0,0,scale,ctx.canvas.width/2,ctx.canvas.height/2);
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#10181d';
      const spot = (x: number, z: number, color: string, r: number, square = false) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        if (square) ctx.rect(x-r,z-r,2*r,2*r); else ctx.arc(x,z,r,0,Math.PI*2);
        ctx.fill();
        ctx.stroke();
      };
      for (const s of field.sites) spot(s.x,s.z,type === 'storm' ? '#ff7a6b' : '#ffd06e',4.6);
      for (const c of field.camps) spot(c.x,c.z,'#ff7a6b',3.6);
      if (type === 'supply') for (const c of field.crates) spot(c.x,c.z,'#ffb347',2.6,true);
      if (field.exit) spot(field.exit.x,field.exit.z,'#63e6a5',6);
      spot(field.homes[0].x,field.homes[0].z,'#63c8ff',5.6,true);
      if (type === 'raze' || type === 'hunt' || type === 'hold' || type === 'supply') spot(field.homes[1].x,field.homes[1].z,'#ff5b4a',5.6,true);
    },60);
    return () => { live = false; window.clearTimeout(id); };
  }, [plan]);
  return <canvas ref={canvas} className="aw-preview" width={X*3} height={Z*3} aria-hidden="true"/>;
}

export function Goals({ plan, bits }: { plan: MissionPlan; bits: number }) {
  return <ul className="aw-goals">{medalText(plan).map((text,i) => <li key={text} data-won={bits >> i & 1 ? true : undefined}><Medal size={16}/>{text}</li>)}</ul>;
}

// The story as far as the player has come.
function Chronicle({ data, close }: { data: Career; close: () => void }) {
  const {name,prologue,chapters} = journeyOf(data.faction), medals = data.medals[data.faction], open = unlocked(data);
  return <div className="aw-shade"><section className="aw-dialog aw-chronicle" role="dialog" aria-modal="true" aria-label="Câu chuyện">
    <small>{FACTIONS[data.faction]}</small><h2>{name}</h2>
    <div tabIndex={0}>
      <p>{prologue}</p>
      {chapters.filter(c => c.missions[0].index <= open).map(c => <article key={c.index}>
        <h3><small>Chương {c.index+1}</small>{c.name}</h3><p>{c.intro}</p>
        {c.missions.filter(m => (medals[m.index] ?? 0) & 1).map(m => <p key={m.index} className="aw-past"><Check size={15}/><span><b>{m.name}.</b> {m.outcome}</span></p>)}
      </article>)}
    </div>
    <button className="aw-primary" onClick={close}>Đóng</button>
  </section></div>;
}

type Props = { data: Career; saved: Saved | null; start: (mission: number) => void; resume: () => void; discard: () => void; focus?: number; pick: (plan: MissionPlan) => void };

export function Campaign({ data, saved, start, resume, discard, focus, pick }: Props) {
  const {chapters,missions} = journeyOf(data.faction), medals = data.medals[data.faction], open = unlocked(data);
  const [index,setIndex] = useState(focus ?? open);
  const [page,setPage] = useState(missions[index].chapter);
  const [asking,setAsking] = useState(false);
  const [reading,setReading] = useState(false);
  const [sure,ask] = useSure();
  const plan = missions[index], chapter = chapters[page];
  const bits = medals[index] ?? 0, Climate = climates[plan.biome], Foe = styles[plan.style];
  const earned = useMemo(() => chapter.missions.reduce((n,m) => n+medalCount(medals[m.index]),0), [chapter,medals]);
  useEffect(() => pick(plan), [plan,pick]);
  const turn = (step: number) => {
    const next = chapters[page+step];
    if (!next || !step) return;
    setPage(page+step);
    const first = next.missions[0].index;
    if (first <= open) setIndex(Math.min(open,next.missions[next.missions.length-1].index));
  };
  const old = saved && missionOf(saved.battle.setup);
  return <div className="aw-campaign">
    <section className="aw-journey">
      {old && <div className="aw-saved">
        <button className="aw-resume" onClick={resume}><Play fill="currentColor"/><span><b>Tiếp tục trận</b><small>Màn {old.index+1} · {old.name} · {timer(Number(saved.battle.battle.time) || 0)}</small></span></button>
        <button data-sure={sure || undefined} aria-label={sure ? 'Xác nhận bỏ trận đang lưu' : 'Bỏ trận đang lưu'}
          onClick={() => sure ? discard() : ask()}>{sure ? <Check/> : <Close/>}</button>
      </div>}
      <header>
        <button aria-label="Chương trước" disabled={!page} onClick={() => turn(-1)}><ChevronLeft/></button>
        <div><small>Chương {page+1}/{chapters.length}</small><h2>{chapter.name}</h2></div>
        <span className="aw-tally"><Medal size={15}/>{earned}/{chapter.missions.length*3}</span>
        <button aria-label="Chương sau" disabled={page === chapters.length-1} onClick={() => turn(1)}><ChevronRight/></button>
      </header>
      <div className="aw-chapters" role="group" aria-label="Chọn chương">
        {chapters.map((c,i) => {
          const won = c.missions.filter(m => medals[m.index] & 1).length;
          return <button key={i} aria-label={`Chương ${i+1}, ${c.name}, đã qua ${won} trên ${c.missions.length} màn`} aria-pressed={i === page} data-done={won === c.missions.length || undefined}
            data-shut={c.missions[0].index > open || undefined} onClick={() => turn(i-page)}><i style={{ width: won/c.missions.length*100 + '%' }}/></button>;
        })}
      </div>
      <button className="aw-lore" onClick={() => setReading(true)}><BookOpen size={17}/>{chapter.intro}</button>
      <div className="aw-path" style={{ '--passed': chapter.missions.filter(m => medals[m.index] & 1).length } as React.CSSProperties}>
        {chapter.missions.map(m => {
          const locked = m.index > open, got = medals[m.index] ?? 0;
          return <button key={m.index} disabled={locked} aria-pressed={m.index === index} data-now={m.index === open && !(got & 1) || undefined} data-done={got & 1 ? true : undefined}
            aria-label={`Màn ${m.index+1}, ${m.name}, ${GOAL_NAMES[m.goal.type]}${naval(m) ? ', đánh biển' : ''}${locked ? ', chưa mở' : got & 1 ? ', đã vượt qua' : ''}`} onClick={() => setIndex(m.index)}>
            <span className="aw-node">{locked ? <Lock size={18}/> : <GoalIcon type={m.goal.type} size={24}/>}<i>{m.index+1}</i>
              {naval(m) && <em title="Đánh biển"><Ship size={14}/></em>}{got & 1 ? <u><Check size={17}/></u> : null}</span>
            <Medals bits={got} size={12}/>
          </button>;
        })}
      </div>
    </section>
    <section className="aw-briefing" key={index} data-done={bits & 1 ? true : undefined}>
      <div className="aw-chart-frame"><Preview plan={plan}/>
        <span><Climate size={13}/>{BIOMES[plan.biome]}</span><span title={'Chỉ huy địch: ' + STYLES[plan.style].name}><Foe size={13}/>{STYLES[plan.style].name}</span>
        {bits & 1 ? <strong className="aw-stamp"><Check size={16}/>Đã vượt qua</strong> : null}
      </div>
      <div className="aw-order">
        <small>Màn {index+1}</small>
        <h3>{plan.name}</h3>
        <p className="aw-tale">{plan.brief}</p>
        <p><GoalIcon type={plan.goal.type} size={18}/>{goalText(plan.goal)}</p>
        <Goals plan={plan} bits={bits}/>
      </div>
      <button className="aw-primary" onClick={() => old ? setAsking(true) : start(index)}><Crosshair/>{bits & 1 ? 'Đánh lại' : 'Vào trận'}</button>
    </section>
    {reading && <Chronicle data={data} close={() => setReading(false)}/>}
    {asking && old && <div className="aw-shade"><section className="aw-dialog" role="dialog" aria-modal="true" aria-label="Có trận đang lưu">
      <h2>Bỏ trận đang lưu?</h2>
      <p>Màn {old.index+1} · {old.name}</p>
      <button className="aw-primary" onClick={() => { setAsking(false); resume(); }}><Play fill="currentColor"/>Tiếp tục trận cũ</button>
      <button className="aw-second" onClick={() => { setAsking(false); start(index); }}>Chơi màn mới</button>
      <button className="aw-link" onClick={() => setAsking(false)}>Đóng</button>
    </section></div>}
  </div>;
}

export function Factions({ data, save }: { data: Career; save: (data: Career) => void }) {
  return <div className="aw-factions" role="group" aria-label="Chọn phe">
    {(['kc','ld'] as const).map(f => <button key={f} data-army={f} aria-pressed={data.faction === f} onClick={() => save({...data,faction:f})}>
      {f === 'kc' ? <Mountain size={17}/> : <ShieldHalf size={17}/>}{FACTIONS[f]}</button>)}
  </div>;
}
