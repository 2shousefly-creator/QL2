import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, BookOpen, Bomb, ChevronsRight, ChevronsUp, Clock3, Crosshair, Eye, Factory, FlaskConical, Gauge, Heart, Lock, Medal, Minus, Plus, RotateCcw, Scan,
  Shield, ShieldHalf, Swords, Target, Timer, TrendingUp, Users, Wrench, Zap,
} from 'lucide-react';
import { BUILDINGS, CHARGES, FACTIONS, HQ_CAP, HQ_RESERVE, ROSTER, baysOf, drawOf, limitsOf, SPECS, TARGETS, arsenalOf, rivalOf, cells, cellText, shortOf, viewDegrees, type Base, type Faction, type Kind, type Profile, type Weapon } from './arsenal';
import {
  RANKS, capOf, classOf, credits, dps, gains, hqIncome, labels, milestones, moduleOf, nextCap, price, profile, rankOf, research, spentLevels, spentPoints,
  statText, statsOf, topLevel, tracksOf, withLevels, type Career, type Gain, type Levels, type Stat, type Track,
} from './career';
import { Force, Ingot } from './icons';
import { Insignia } from './Insignia';
import { Factions } from './Lobby';
import { Portrait } from './Portrait';
import { CLASSES, CLASS_NAMES as grades, Climb } from './Promotion';
import type { Showroom } from './showroom';

export type Tab = 'troops' | 'structures' | 'rank';
type Props = { data: Career; save: (data: Career) => void; close: () => void; initial: Tab; warning: boolean };

const tabs = [['troops','Binh chủng',Users],['structures','Công trình',Factory],['rank','Quân hàm',ChevronsUp]] as const;
// Held upright the screen has room for one page of facts at a time.
const pages = [['tune','Nâng cấp',TrendingUp],['stats','Chỉ số',Heart],['arms','Vũ khí',Swords],['notes','Đặc điểm',BookOpen]] as const;
type Page = typeof pages[number][0];
const icons: Record<Stat, typeof Heart> = {
  hp: Heart, armor: Shield, damage: Swords, range: Crosshair, cycle: Gauge, sight: Eye, speed: ChevronsRight, splash: Bomb, power: Zap,
  production: Timer, income: TrendingUp, zone: Scan, heal: Wrench,
};
const emblems: Record<Track, typeof Heart> = { hp: ShieldHalf, damage: Swords, range: Target, production: Timer, income: TrendingUp, zone: Scan, heal: Wrench, cycle: Gauge, power: Zap };
const nf = (n: number) => n.toLocaleString('vi-VN',{maximumFractionDigits:1});

function RankChart({ data }: { data: Career }) {
  const rank = rankOf(data.stars), next = RANKS[rank.index+1], here = useRef<HTMLDivElement>(null);
  // The ladder opens at the rank the player has.
  useEffect(() => { const row = here.current, list = row?.parentElement; if (row && list) list.scrollTop = row.offsetTop-list.offsetTop-list.clientHeight*.4; },[]);
  return <div className="aw-ranks">
    <aside>
      <Insignia rank={rank} size={112}/>
      <h2>{rank.name}</h2>
      <Climb rank={rank} stars={data.stars}/>
      <p>{next ? <>Còn <b>{next.stars-data.stars} sao</b> để lên <b>{next.name}</b></> : 'Quân hàm cao nhất'}</p>
      <ul>
        <li><Medal size={16}/>{data.stars} sao</li>
        <li><Force size={16}/>+{3*rank.index} quân số</li>
        {CLASSES.map((k,i) => <li key={k}><FlaskConical size={16}/>{grades[i]}: tối đa cấp {capOf(k,rank.index)}/{topLevel(k)}</li>)}
      </ul>
    </aside>
    <div className="aw-ladder">
      <div><span/><span>Quân hàm</span><span title="Số sao cần có"><Medal size={13}/></span>{['I','II','III'].map((n,i) => <span key={n} title={'Trần nâng cấp, đơn vị ' + grades[i].toLowerCase()}><FlaskConical size={13}/>{n}</span>)}</div>
      {RANKS.map(r => <div key={r.index} ref={rank === r ? here : undefined} data-done={r.index < rank.index || undefined} aria-current={rank === r ? 'step' : undefined}>
        <Insignia rank={r} size={30}/><strong>{r.name}</strong><span>{r.stars || '—'}</span>
        {CLASSES.map(k => <span key={k}>{capOf(k,r.index)}</span>)}
      </div>)}
    </div>
  </div>;
}

// A figure that lights up for a moment when research changes it.
function Figure({ children }: { children: string }) {
  const first = useRef(children);
  return <b key={children} className={children === first.current ? undefined : 'aw-grown'}>{children}</b>;
}

type Bench = { kind: Kind; faction: Faction; spec: Profile; levels: Levels; rank: number; track: Track; pick: (t: Track) => void; points: number };

// The model on its ring of light, with a lit wire from every module to it.
function Workbench({ kind, faction, spec, levels, rank, track, pick, points }: Bench) {
  const canvas = useRef<HTMLCanvasElement>(null), room = useRef<Showroom | null>(null), stage = useRef<HTMLDivElement>(null);
  const wires = useRef<(SVGPolylineElement | null)[]>([]), dots = useRef<(SVGCircleElement | null)[]>([]);
  const [failed,setFailed] = useState(false);
  const tracks = tracksOf(kind), latest = useRef({ kind, faction, spec, tracks });
  latest.current = { kind, faction, spec, tracks };
  useEffect(() => {
    let gone = false;
    void import('./showroom').then(({ Showroom }) => {
      if (gone || !canvas.current) return;
      const show = room.current = new Showroom(canvas.current,!!canvas.current.closest('[data-reduced]'));
      // The tiles stand on both sides of the model, or in a row below it.
      show.aside = () => {
        const tile = stage.current?.querySelector<HTMLElement>('[data-spot]');
        return !tile || tile.offsetTop >= canvas.current!.offsetHeight-2 ? 12 : tile.offsetWidth+18;
      };
      // Each wire ends just off the outline, so that nothing covers the model.
      show.onPose = ({x,y,reach}) => {
        const box = stage.current, low = canvas.current?.offsetHeight ?? 0;
        if (!box) return;
        latest.current.tracks.forEach((_,i) => {
          const tile = box.querySelector<HTMLElement>(`[data-spot="${i}"]`), wire = wires.current[i], dot = dots.current[i];
          if (!tile || !wire || !dot) return;
          const below = tile.offsetTop >= low-2, mid = tile.offsetLeft+tile.offsetWidth/2, left = mid < box.offsetWidth/2;
          const sx = below ? mid : left ? tile.offsetLeft+tile.offsetWidth : tile.offsetLeft, sy = below ? tile.offsetTop : tile.offsetTop+tile.offsetHeight/2;
          const bx = below ? sx : sx+(left ? 8 : -8), by = below ? sy-6 : sy, angle = Math.atan2(by-y,bx-x);
          const far = Math.min(reach(angle)+12,Math.hypot(by-y,bx-x)), px = (x+Math.cos(angle)*far).toFixed(1), py = (y+Math.sin(angle)*far).toFixed(1);
          wire.setAttribute('points',`${sx},${sy} ${bx},${by} ${px},${py}`);
          dot.setAttribute('cx',px);
          dot.setAttribute('cy',py);
        });
      };
      show.start();
      const now = latest.current;
      show.show(now.kind,now.faction,now.spec).catch(() => setFailed(true));
    }).catch(() => setFailed(true));
    return () => { gone = true; room.current?.dispose(); room.current = null; };
  }, []);
  useEffect(() => { room.current?.show(kind,faction,spec).catch(() => setFailed(true)); }, [kind,faction,spec]);
  const grip = useRef<number | null>(null);
  const cap = capOf(kind,rank);
  return <div className="aw-stage" ref={stage}>
    {failed && <div className="aw-stand-in"><Portrait kind={kind} faction={faction} bare/></div>}
    <canvas ref={canvas} role="img" aria-label={'Mô hình ' + spec.name}
      onPointerDown={e => { grip.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); room.current?.hold(true); }}
      onPointerMove={e => { if (grip.current == null) return; room.current?.drag(e.clientX-grip.current); grip.current = e.clientX; }}
      onPointerUp={() => { grip.current = null; room.current?.hold(false); }} onPointerCancel={() => { grip.current = null; room.current?.hold(false); }}/>
    <svg className="aw-wires" aria-hidden="true">{tracks.map((t,i) => <g key={t} data-lit={t === track || undefined}>
      <polyline ref={e => { wires.current[i] = e; }}/><circle r="3.4" ref={e => { dots.current[i] = e; }}/></g>)}</svg>
    {tracks.map((t,i) => {
      const { name } = moduleOf(kind,t), level = levels[t] ?? 0, Icon = emblems[t], shut = level >= cap, cost = price(level);
      return <button key={t} className="aw-module" data-spot={i} aria-pressed={t === track} data-shut={shut || undefined}
        aria-label={`${name}, cấp ${level} trên ${topLevel(kind)}`} onClick={() => pick(t)}>
        <Icon/><b>{level}</b><span>{name}</span>
        <i data-poor={!shut && points < cost || undefined}>{level >= topLevel(kind) ? 'MAX' : shut ? <Lock/> : <><FlaskConical/>{cost}</>}</i>
      </button>;
    })}
  </div>;
}

// One figure of research: what it is, how much it grows, from what to what.
function Chip({ gain, at }: { key?: string; gain: Gain; at?: number }) {
  const Icon = icons[gain.stat];
  return <span data-prize={gain.prize || undefined} data-later={at || undefined}><Icon/>{at && <em>Cấp {at}</em>}{gain.label}<b>{gain.plus}</b>
    {!at && <small>{gain.was} → {gain.now}</small>}</span>;
}

// The chosen module: how far it can go and what the next level would add.
const none: Levels = {};
function Tuner({ data, kind, track, save }: { data: Career; kind: Kind; track: Track; save: (c: Career) => void }) {
  const { faction } = data, levels = data.upgrades[faction][kind] ?? none, level = levels[track] ?? 0, rank = rankOf(data.stars).index;
  const cap = capOf(kind,rank), top = topLevel(kind), points = credits(data), { name } = moduleOf(kind,track);
  const shut = level >= cap, cost = price(level), opens = level < top ? nextCap(kind,rank) : null;
  // A finished module sums up all it has brought.
  const done = level >= top, added = useMemo(() => done ? gains(kind,levels,track,faction,0,top) : gains(kind,levels,track,faction), [kind,levels,track,faction,done,top]);
  const prizes = useMemo(() => milestones(kind,levels,track,faction), [kind,levels,track,faction]);
  const later = done || added.some(g => g.prize) ? undefined : prizes.find(p => p.at > level+1);
  const max = useMemo(() => research(data,kind,track,99), [data,kind,track]);
  const gain = (max.upgrades[faction][kind]?.[track] ?? 0)-level;
  return <div className="aw-tuner">
    <div className="aw-tuner-head">
      <strong>{name}</strong>
      <span>Cấp <b>{level}</b>/{top}</span>
    </div>
    <div className="aw-levels" role="img" aria-label={`Cấp ${level}, trần hiện tại ${cap}, cao nhất ${top}`} style={{ gridTemplateColumns: `repeat(${top},1fr)` }}>
      {Array.from({length:top},(_,i) => {
        const prize = prizes.find(p => p.at === i+1)?.prize, Prize = prize && icons[prize.stat];
        return <i key={i} data-on={i < level || undefined} data-shut={i >= cap || undefined} title={prize && `Cấp ${i+1}: ${prize.label} ${prize.plus}`}>
          {Prize && <Prize/>}</i>;
      })}
    </div>
    <div className="aw-gains" data-done={done || undefined}>
      {shut && !done && <span className="aw-shut"><Lock/>{opens ? opens.name : 'Đã tới trần'}</span>}
      {added.map(gain => <Chip key={gain.label} gain={gain}/>)}
      {later && <Chip gain={later.prize} at={later.at}/>}
    </div>
    <div className="aw-tuner-keys">
      <button disabled={!level} aria-label={'Hoàn một cấp ' + name} onClick={() => save(research(data,kind,track,-1))}><Minus/></button>
      <button className="aw-buy" disabled={shut || points < cost} aria-label={shut ? name + ' đã tới trần' : `Nâng ${name}, ${cost} điểm`}
        onClick={() => save(research(data,kind,track,1))}>{shut ? <Lock/> : <><Plus/><FlaskConical/>{cost}</>}</button>
      <button className="aw-most" disabled={gain < 2} aria-label={`Nâng ${name} thêm ${gain} cấp`} onClick={() => save(max)}>MAX{gain > 1 && <small>+{gain}</small>}</button>
    </div>
  </div>;
}

function Bar({ label, value, share }: { label: string; value: string; share: number }) {
  return <div className="aw-bar"><span>{label}</span><i><u style={{ width: Math.max(4,Math.min(100,share*100)) + '%' }}/></i><Figure>{value}</Figure></div>;
}

// One card for each weapon: what it does and what it can be fired at.
const force = (n: number) => Math.log10(Math.max(4,n)/4)/2.8;
const pierces = (n: number) => Math.round(n*100) + '%';
// A launcher of ballistic missiles has no gun, but its missile is a weapon.
const armsOf = (s: Profile): readonly Weapon[] => s.launcher ? [s] : arsenalOf(s);
function Armament({ weapon: w, strategic, launcher }: { weapon: Weapon; strategic: boolean; launcher?: Profile['launcher'] }) {
  const rate = w.cycle ? 60/w.cycle : 0;
  return <section className="aw-weapon">
    <h3>{w.weapon}</h3>
    <Bar label={w.rounds > 1 ? `Hỏa lực loạt ${w.rounds}` : 'Hỏa lực'} value={nf(w.damage >= 100 ? Math.round(w.damage) : w.damage)} share={force(w.damage)}/>
    {launcher ? <>
      <Bar label="Tầm bắn (ô)" value={cellText(w.range)} share={cells(w.range)/32}/>
      <Bar label="Dựng ống phóng (giây)" value={nf(launcher.erect)} share={launcher.erect/6}/>
      <Bar label="Nạp lại (giây)" value={nf(w.cycle)} share={w.cycle/60}/></> :
    strategic ? <Bar label="Nạp đạn (giây)" value={nf(w.cycle)} share={w.cycle/200}/> : <>
      <Bar label="Tầm bắn (ô)" value={cellText(w.range)} share={cells(w.range)/14}/>
      <Bar label={w.rounds > 1 ? 'Loạt/phút' : 'Phát/phút'} value={nf(rate)} share={Math.log10(Math.max(4,rate)/4)/2.35}/></>}
    {w.pierce > 0 && <Bar label="Xuyên giáp" value={pierces(w.pierce)} share={w.pierce}/>}
    <Bar label="Nổ lan (ô)" value={cellText(w.splash)} share={cells(w.splash)/(strategic ? 8 : launcher ? 4 : 3)}/>
    <p className="aw-targets" aria-label="Bắn được">{TARGETS.map((group,i) => <span key={group} data-off={!w.hits[i] || undefined}>{group}</span>)}</p>
  </section>;
}

// Everything there is to know about a unit as it stands now.
function Dossier({ kind, faction, spec, base }: { kind: Kind; faction: Faction; spec: Profile; base: Profile }) {
  const shown = statsOf(kind).filter(s => !['damage','range','cycle','splash'].includes(s));
  const guns = armsOf(spec), work = CHARGES[kind];
  const rows: [string, React.ReactNode][] = [];
  if (spec.producer) rows.push(['Chế tạo tại',SPECS[spec.producer].name + (spec.tier > 1 ? ' cấp ' + spec.tier : '')]);
  if (kind !== 'hq') rows.push(['Yêu cầu','HQ cấp ' + spec.hq]);
  if (spec.speed) rows.push(['Góc nhìn',viewDegrees(kind) + '°'],['Vừa đi vừa bắn',spec.mobile ? 'Có' : 'Phải dừng lại']);
  if (spec.brace) rows.push(['Vào thế bắn',nf(spec.brace+spec.lock) + ' giây']);
  if (spec.launcher) rows.push(['Vào thế bắn',nf(spec.launcher.erect) + ' giây'],['Hạ ống phóng',nf(spec.launcher.erect) + ' giây'],
    ['Tên lửa bay',`${nf(spec.launcher.quick)} giây ở 10 ô, ${nf(spec.launcher.long)} giây ở ${nf(spec.launcher.span)} ô`]);
  const {aura,tags,wave,surge} = spec, part = (n: number) => nf(n*100) + '%';
  if (aura) rows.push(['Bán kính hào quang',cellText(spec.range) + ' ô'],['Đồng đội trong hào quang',`Chịu ít hơn ${part(aura.guard)} sát thương, hỏa lực +${part(aura.fury)}`]);
  if (tags) rows.push(['Drone đánh dấu',`${tags.count} mục tiêu, mỗi mục tiêu chịu thêm ${part(tags.extra)} sát thương`],['Dấu tồn tại, hồi chiêu',`${nf(tags.hold)} giây, ${nf(tags.pause)} giây`]);
  if (wave) rows.push(['Trúng sóng điện từ',`Tốc độ bắn −${part(wave.slow)}, giáp −${part(wave.strip)} trong ${nf(wave.hold)} giây`]);
  if (surge) rows.push(['Nhiễu điện từ',`Choáng ${nf(surge.stun)} giây, mỗi ${nf(surge.every)} giây một lần`]);
  if (spec.swim) rows.push(['Tốc độ trên nước',Math.round(spec.swim*100) + '%']);
  if (guns.length > 1) rows.push(['DPS mọi vũ khí',nf(Math.round(dps(spec)))]);
  else if (guns.length && kind !== 'super') rows.push(['DPS',nf(Math.round(dps(spec)))]);
  if (spec.detect) rows.push(['Phát hiện quân ẩn',cellText(spec.detect) + ' ô']);
  if (spec.front) rows.push(['Giáp trước giảm',Math.round(spec.front*100) + '%']);
  if (spec.infrared) rows.push(['Quét hồng ngoại',cellText(spec.sight*spec.infrared) + ' ô']);
  const rival = rivalOf(kind);
  if (spec.limit) rows.push(['Giới hạn',rival ? `${spec.limit}, và không có cùng lúc với ${shortOf(rival,faction)}` : spec.limit]);
  const limits = spec.size && kind !== 'hq' ? limitsOf(kind as Base) : null;
  if (limits) rows.push(['Tối đa theo cấp HQ',limits.map(n => Number.isFinite(n) ? n : '∞').join(' / ')]);
  if (drawOf(kind)) rows.push([spec.upgrades ? 'Điện cần theo cấp' : 'Điện cần',Array.from({ length:(spec.upgrades?.length ?? 0)+1 },(_,i) => drawOf(kind,i+1)).join(' / ')]);
  if (spec.repairRange) rows.push(['Tầm sửa chữa',cellText(spec.repairRange) + ' ô']);
  if (spec.size) rows.push(['Diện tích',`${spec.size}×${spec.size} ô`]);
  if (spec.upgrades) rows.push(['Nâng cấp',spec.upgrades.map(([cost,seconds],i) => `Cấp ${i+2}: ${cost}, ${seconds}s`).join(' · ')]);
  if (kind === 'hq') rows.push(['Quân số theo cấp',HQ_CAP.join(' / ')],['Tiếp tế theo cấp',HQ_CAP.map((_,i) => hqIncome(spec,i+1)).join(' / ')],
    ['Điện dự trữ theo cấp',HQ_RESERVE.map(n => n+spec.power-HQ_RESERVE[0]).join(' / ')]);
  if (kind === 'airfield') rows.push(['Chỗ đỗ tiêm kích theo cấp',[1,2,3].map(baysOf).join(' / ')]);
  return <div className="aw-dossier">
    <div className="aw-figures">
      {shown.map(s => {
        const Icon = icons[s], now = statText(spec,s), was = statText(base,s);
        return <span key={s} data-stat={s} data-more={now !== was || undefined} title={labels[s][0] + ', ' + labels[s][1]}><Icon/><Figure>{now}</Figure><small>{labels[s][0]}</small></span>;
      })}
      {spec.cost > 0 && <span data-stat="cost"><Ingot size={20}/><b>{spec.cost}</b><small>Giá</small></span>}
      {spec.seconds > 0 && <span data-stat="time"><Clock3/><b>{spec.seconds}s</b><small>Thời gian</small></span>}
      {spec.qs > 0 && <span data-stat="force"><Force size={20}/><b>{spec.qs}</b><small>Quân số</small></span>}
    </div>
    {guns.map(w => <Armament key={w.weapon} weapon={w} strategic={kind === 'super'} launcher={spec.launcher}/>)}
    {work && <section className="aw-weapon"><h3>{work.name} ×{work.count}</h3>
      <Bar label="Hỏa lực" value={nf(Math.round(work.damage*spec.damage/base.damage))} share={force(work.damage)}/>
      <Bar label="Xuyên giáp" value={pierces(work.pierce)} share={work.pierce}/>
      <Bar label="Nổ lan (ô)" value={cellText(work.radius)} share={cells(work.radius)/3}/>
      <Bar label="Nạp lại (giây)" value={nf(work.every)} share={work.every/30}/></section>}
    {spec.traits.map(([name,text]) => <p className="aw-trait" key={name}><b>{name}</b>{text}</p>)}
    {rows.length > 0 && <dl>{rows.map(([k,v]) => <React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}</dl>}
    <p className="aw-about">{spec.detail}</p>
    <small className="aw-footnote">{FACTIONS[faction]} · {grades[classOf(kind)-1]}</small>
  </div>;
}

export function Management({ data, save, close, initial, warning }: Props) {
  const [tab,setTab] = useState<Tab>(initial);
  const [slots,setSlots] = useState({ troops: 0, structures: 0 });
  const [chosen,setTrack] = useState<Track>('hp');
  const [leaf,setPage] = useState<Page>('tune');
  const faction = data.faction, list: readonly Kind[] = tab === 'structures' ? BUILDINGS : ROSTER[faction];
  const slot = tab === 'structures' ? slots.structures : slots.troops, kind = list[slot];
  const levels = data.upgrades[faction][kind], rank = rankOf(data.stars).index, tracks = tracksOf(kind);
  const track = tracks.includes(chosen) ? chosen : tracks[tracks.length-1];
  const spec = useMemo(() => profile(kind,levels,faction), [kind,levels,faction]);
  const rack = useRef<HTMLDivElement>(null);
  useEffect(() => { rack.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [kind]);
  const spent = spentPoints(levels ?? {}), leaves = pages.filter(([id]) => id !== 'arms' || armsOf(spec).length);
  const page = leaves.some(([id]) => id === leaf) ? leaf : 'tune';
  return <section className="aw-management" role="dialog" aria-modal="true" aria-label="Quản lý lực lượng">
    <header>
      <button className="aw-tile" aria-label="Về sảnh" onClick={close}><ArrowLeft/></button>
      <nav>{tabs.map(([id,label,Icon]) => <button key={id} aria-pressed={tab === id} aria-label={label} onClick={() => setTab(id)}><Icon/><span>{label}</span></button>)}</nav>
      <Factions data={data} save={save}/>
      <span className="aw-points" title="Điểm nghiên cứu"><FlaskConical/>{credits(data)}</span>
    </header>
    {warning && <p className="aw-warning">Thiết bị không cho phép lưu. Thay đổi chỉ giữ trong phiên này.</p>}
    {tab === 'rank' ? <RankChart data={data}/> : <div className="aw-lab" data-page={page}>
      <div className="aw-rack" key={tab} ref={rack}>
        {list.map((k,i) => {
          const used = spentLevels(data.upgrades[faction][k] ?? {});
          return <button key={k} aria-pressed={kind === k} onClick={() => setSlots({...slots,[tab]:i})}>
            <Portrait kind={k} faction={faction} bare/><span>{shortOf(k,faction)}</span>{used > 0 && <i title="Tổng cấp nghiên cứu">{used}</i>}
          </button>;
        })}
      </div>
      <div className="aw-bench">
        <div className="aw-nameplate">
          {spent > 0 && <button className="aw-refund" aria-label={`Hoàn ${spent} điểm của ${spec.name}`} onClick={() => save(withLevels(data,kind,{}))}><RotateCcw/>{spent}</button>}
          <h2>{spec.name}</h2><p>{spec.size ? 'Công trình' : spec.role}</p>
        </div>
        <Workbench {...{ kind, faction, spec, rank, track }} levels={levels ?? {}} pick={t => { setTrack(t); setPage('tune'); }} points={credits(data)}/>
        <nav className="aw-pages" aria-label="Thông tin đơn vị">{leaves.map(([id,label,Icon]) =>
          <button key={id} aria-pressed={id === page} onClick={() => setPage(id)}><Icon/>{label}</button>)}</nav>
        <Tuner {...{ data, kind, track, save }}/>
      </div>
      <Dossier key={faction+kind} {...{ kind, faction, spec }} base={profile(kind,{},faction)}/>
    </div>}
  </section>;
}
