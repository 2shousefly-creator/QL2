import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen, Check, ChevronLeft, ChevronRight, Crosshair, Lock, Medal, MessageCircle, Mountain, Plane, Play, Scale, ShieldHalf, Ship, Snowflake, Sun, Trees, Wheat, X as Close, Zap,
} from 'lucide-react';
import { FACTIONS, SPECS, X, Z, timer } from './arsenal';
import { GOAL_NAMES, STYLES, fieldOf, goalText, journeyOf, missionOf, naval, type MissionPlan, type Style } from './campaign';
import { medalText } from './feats';
import { medalCount, rankOf, RANKS, unlocked, type Career } from './career';
import { Dialogue } from './Dialogue';
import { BIOMES, type Biome } from './fields';
import { GoalIcon } from './icons';
import { radarTerrain } from './indicators';
import { Landscape } from './landscape';
import { LESSONS } from './lessons';
import { Insignia } from './Insignia';
import { Climb } from './Promotion';
import { Portrait } from './Portrait';
import type { Saved } from './snapshot';
import { loadTalk, type Line } from './story';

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

const climates: Record<Biome, typeof Trees> = { jungle: Trees, desert: Sun, snow: Snowflake, plains: Wheat, que: Wheat };
const styles: Record<Style, typeof Zap> = { steady: Scale, rush: Zap, turtle: ShieldHalf, air: Plane };

export function Medals({ bits, size = 16 }: { bits: number; size?: number }) {
  return <span className="aw-medals" role="img" aria-label={medalCount(bits) + ' trên 3 huy chương'}>
    {[1,2,4].map(bit => <Medal key={bit} size={size} data-won={bits & bit ? true : undefined}/>)}
  </span>;
}

export function Grade({ data, open }: { data: Career; open: () => void }) {
  const rank = rankOf(data.stars), next = RANKS[rank.index+1];
  return <button className="aw-grade" onClick={open} aria-label={'Quân hàm ' + rank.name}>
    <Insignia rank={rank} size={38}/>
    <span><b>{rank.name}</b><Climb rank={rank} stars={data.stars}/></span>
    <small><Medal size={13}/>{data.stars}{next && '/'+next.stars}</small>
  </button>;
}

// The lie of the land, drawn by the same code as the radar. Where anybody has
// dug in is for the player to find out.
function Preview({ plan }: { plan: MissionPlan }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    const ctx = canvas.current!.getContext('2d')!;
    ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
    const id = window.setTimeout(() => {
      if (!live) return;
      const field = fieldOf(plan);
      ctx.setTransform(1,0,0,1,0,0);
      ctx.drawImage(radarTerrain(new Landscape(field,1),false),0,0,ctx.canvas.width,ctx.canvas.height);
    },60);
    return () => { live = false; window.clearTimeout(id); };
  }, [plan]);
  return <canvas ref={canvas} className="aw-preview" width={X*3} height={Z*3} aria-hidden="true"/>;
}

export function Goals({ plan, bits }: { plan: MissionPlan; bits: number }) {
  return <ul className="aw-goals">{medalText(plan).map((text,i) => <li key={text} data-won={bits >> i & 1 ? true : undefined}><Medal size={16}/>{text}</li>)}</ul>;
}

// The story as far as the player has come. What was said can be heard again.
function Chronicle({ data, reduced, close }: { data: Career; reduced: boolean; close: () => void }) {
  const [scene,setScene] = useState<Line[]>();
  const hear = (mission: number) => void loadTalk(data.faction,mission,rankOf(data.stars)).then(talk => { if (talk) setScene([...talk.opening,...talk.closing]); });
  const {name,prologue,chapters} = journeyOf(data.faction), medals = data.medals[data.faction], open = unlocked(data);
  return <div className="aw-shade"><section className="aw-dialog aw-chronicle" role="dialog" aria-modal="true" aria-label="Câu chuyện">
    <small>{FACTIONS[data.faction]}</small><h2>{name}</h2>
    <div tabIndex={0}>
      <p>{prologue}</p>
      {chapters.filter(c => c.missions[0].index <= open).map(c => <article key={c.index}>
        <h3><small>Chương {c.index+1}</small>{c.name}</h3><p>{c.intro}</p>
        {c.missions.filter(m => (medals[m.index] ?? 0) & 1).map(m => <p key={m.index} className="aw-past"><button aria-label={'Xem lại hội thoại màn '+m.name} onClick={() => hear(m.index)}><MessageCircle size={17}/></button><span><b>{m.name}.</b> {m.outcome}</span></p>)}
      </article>)}
    </div>
    <button className="aw-primary" onClick={close}>Đóng</button>
  </section>{scene && <Dialogue rank={rankOf(data.stars)} lines={scene} faction={data.faction} reduced={reduced} done={() => setScene(undefined)}/>}</div>;
}

type Props = { data: Career; reduced: boolean; saved: Saved | null; start: (mission: number) => void; resume: () => void; discard: () => void; focus?: number; pick: (plan: MissionPlan) => void };

export function Campaign({ data, reduced, saved, start, resume, discard, focus, pick }: Props) {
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
      <button className="aw-lore" onClick={() => setReading(true)}><BookOpen size={17}/><span>{chapter.intro}</span></button>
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
        {plan.star && <div className="aw-stars">
          {plan.star.map(k => <p key={k} className="aw-star"><Portrait kind={k} faction={data.faction} bare/><span><b>{SPECS[k].short}</b><em>{LESSONS[k].word}</em></span></p>)}
        </div>}
        <Goals plan={plan} bits={bits}/>
      </div>
      <button className="aw-primary" onClick={() => old ? setAsking(true) : start(index)}><Crosshair/>{bits & 1 ? 'Đánh lại' : 'Vào trận'}</button>
    </section>
    {reading && <Chronicle data={data} reduced={reduced} close={() => setReading(false)}/>}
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
