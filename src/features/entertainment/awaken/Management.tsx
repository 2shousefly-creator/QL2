import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, BookOpen, Bomb, ChevronsRight, ChevronsUp, Clock3, Crosshair, Eye, Factory, FlaskConical, Gauge, Heart, Lock, Minus, Plus, RotateCcw, Scan,
  Shield, ShieldHalf, Swords, Target, Timer, TrendingUp, Users, Wrench,
} from 'lucide-react';
import { BUILDINGS, FACTIONS, HQ_CAP, ROSTER, SPECS, TARGETS, cells, cellText, nameOf, type Faction, type Kind, type Profile } from './arsenal';
import { LENGTH } from './campaign';
import {
  RANKS, capOf, classOf, credits, dps, gains, hqIncome, labels, missileStats, moduleOf, nextCap, price, profile, rankOf, research, spentLevels, spentPoints,
  statText, statsOf, topLevel, tracksOf, volleyOf, withLevels, type Career, type Levels, type Stat, type Track,
} from './career';
import { Force, Ingot } from './icons';
import { Factions } from './Lobby';
import { Portrait } from './Portrait';
import type { Anchor, Showroom } from './showroom';

export type Tab = 'troops' | 'structures' | 'rank';
type Props = { data: Career; save: (data: Career) => void; close: () => void; initial: Tab; warning: boolean };

const tabs = [['troops','Binh chủng',Users],['structures','Công trình',Factory],['rank','Quân hàm',ChevronsUp]] as const;
// Held upright the screen has room for one page of facts at a time.
const pages = [['tune','Nâng cấp',TrendingUp],['stats','Chỉ số',Heart],['arms','Vũ khí',Swords],['notes','Đặc điểm',BookOpen]] as const;
type Page = typeof pages[number][0];
const icons: Record<Stat, typeof Heart> = {
  hp: Heart, armor: Shield, damage: Swords, range: Crosshair, cycle: Gauge, sight: Eye, speed: ChevronsRight, splash: Bomb,
  production: Timer, income: TrendingUp, zone: Scan, heal: Wrench,
};
const emblems: Record<Track, typeof Heart> = { hp: ShieldHalf, damage: Swords, range: Target, production: Timer, income: TrendingUp, zone: Scan, heal: Wrench, cycle: Gauge };
const anchors: Record<Track, Anchor> = { hp: 'body', damage: 'weapon', range: 'top', production: 'top', income: 'top', zone: 'top', heal: 'top', cycle: 'top' };
const grades = ['Cấp thấp','Cấp trung','Cấp cao'];
const nf = (n: number) => n.toLocaleString('vi-VN',{maximumFractionDigits:1});

function RankChart({ data }: { data: Career }) {
  const rank = rankOf(data.stars), next = RANKS[rank.index+1];
  // One unit of each class shows how far that class can be researched.
  const classes: Kind[] = ['lynx','scorpion','owl'];
  return <div className="aw-ranks">
    <aside>
      <span className="aw-emblem"><ChevronsUp size={44}/></span>
      <h2>{rank.name}</h2>
      <progress max={RANKS.length-1} value={rank.index}/>
      <p>{next ? <>Thắng màn {rank.index+1} để lên <b>{next.name}</b></> : 'Quân hàm cao nhất'}</p>
      <ul>
        <li><Force size={16}/>+{3*rank.index} quân số</li>
        {classes.map((k,i) => <li key={k}><FlaskConical size={16}/>{grades[i]}: tối đa cấp {capOf(k,rank.index)}/{topLevel(k)}</li>)}
      </ul>
    </aside>
    <div className="aw-ladder">
      <div><span>#</span><span>Quân hàm</span><span title="Màn cần thắng">Màn</span>{['I','II','III'].map((n,i) => <span key={n} title={'Trần nâng cấp, đơn vị ' + grades[i].toLowerCase()}><FlaskConical size={13}/>{n}</span>)}</div>
      {RANKS.map(r => <div key={r.index} data-done={r.index < rank.index || undefined} aria-current={rank === r ? 'step' : undefined}>
        <span>{r.index+1}</span><strong>{r.name}</strong><span>{r.index ? Math.ceil((r.index-.5)*LENGTH/(RANKS.length-1)) : '—'}</span>
        {classes.map(k => <span key={k}>{capOf(k,r.index)}</span>)}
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

// The model on its ring of light, with a lit wire from every module to the
// part of the machine it improves.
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
      show.onPose = pins => {
        const box = stage.current?.getBoundingClientRect();
        if (!box) return;
        latest.current.tracks.forEach((t,i) => {
          const tile = stage.current!.querySelector<HTMLElement>(`[data-spot="${i}"]`), wire = wires.current[i], dot = dots.current[i];
          if (!tile || !wire || !dot) return;
          const r = tile.getBoundingClientRect(), pin = pins[anchors[t]], left = r.left+r.width/2 < box.left+box.width/2;
          const x = (left ? r.right : r.left)-box.left, y = r.top+r.height/2-box.top, bend = x+(left ? 1 : -1)*Math.min(26,Math.abs(pin.x-x)*.35);
          wire.setAttribute('points',`${x},${y} ${bend},${y} ${pin.x.toFixed(1)},${pin.y.toFixed(1)}`);
          dot.setAttribute('cx',pin.x.toFixed(1));
          dot.setAttribute('cy',pin.y.toFixed(1));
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

// The chosen module: how far it can go and what the next level would add.
const none: Levels = {};
function Tuner({ data, kind, track, save }: { data: Career; kind: Kind; track: Track; save: (c: Career) => void }) {
  const { faction } = data, levels = data.upgrades[faction][kind] ?? none, level = levels[track] ?? 0, rank = rankOf(data.stars).index;
  const cap = capOf(kind,rank), top = topLevel(kind), points = credits(data), { name, bonus } = moduleOf(kind,track);
  const shut = level >= cap, cost = price(level), opens = level < top ? nextCap(kind,rank) : null;
  const added = useMemo(() => shut ? [] : gains(kind,levels,track,faction), [kind,levels,track,faction,shut]);
  const max = useMemo(() => research(data,kind,track,99), [data,kind,track]);
  const gain = (max.upgrades[faction][kind]?.[track] ?? 0)-level;
  return <div className="aw-tuner">
    <div className="aw-tuner-head">
      <strong>{name}</strong>
      <span>Cấp <b>{level}</b>/{top}</span>
    </div>
    <div className="aw-levels" role="img" aria-label={`Cấp ${level}, trần hiện tại ${cap}, cao nhất ${top}`} style={{ gridTemplateColumns: `repeat(${top},1fr)` }}>
      {Array.from({length:top},(_,i) => {
        const prize = bonus.find(([at]) => at === i+1), Prize = prize && icons[prize[1]];
        return <i key={i} data-on={i < level || undefined} data-shut={i >= cap || undefined} title={prize && `Cấp ${prize[0]}: ${labels[prize[1]][0]} +${Math.round(prize[2]*100)}%`}>
          {Prize && <Prize/>}</i>;
      })}
    </div>
    <div className="aw-gains">
      {added.map(({ stat, plus, prize }) => {
        const Icon = icons[stat], [label,unit] = stat === 'cycle' && kind === 'super' ? ['Nạp đạn','giây'] : labels[stat];
        return <span key={stat} data-prize={prize || undefined} title={label + ', ' + unit}><Icon/>{label}<b>{plus}</b></span>;
      })}
      {shut && level < top && <span className="aw-shut"><Lock/>{opens ? opens.name : 'Đã tới trần'}</span>}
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

// Everything there is to know about a unit as it stands now.
function Dossier({ kind, faction, spec, base }: { kind: Kind; faction: Faction; spec: Profile; base: Profile }) {
  const shown = statsOf(kind).filter(s => !['damage','range','cycle','splash'].includes(s));
  const rounds = volleyOf(kind), armed = !!spec.gun, rapid = spec.cycle ? 60/spec.cycle : 0;
  const rows: [string, React.ReactNode][] = [];
  if (spec.producer) rows.push(['Chế tạo tại',SPECS[spec.producer].name + (spec.tier > 1 ? ' cấp ' + spec.tier : '')]);
  if (kind !== 'hq') rows.push(['Yêu cầu','HQ cấp ' + spec.hq]);
  if (spec.speed) rows.push(['Vừa đi vừa bắn',spec.mobile ? 'Có' : 'Phải dừng lại']);
  if (spec.brace) rows.push([kind === 'octopus' ? 'Đổi thành tàu chiến' : 'Vào thế bắn',nf(spec.brace) + ' giây']);
  if (spec.detect) rows.push(['Phát hiện quân ẩn',cellText(spec.detect) + ' ô']);
  if (spec.front) rows.push(['Giáp trước giảm',Math.round(spec.front*100) + '%']);
  if (spec.limit) rows.push([spec.size ? 'Số lượng tối đa' : 'Giới hạn',spec.limit]);
  if (spec.repairRange) rows.push(['Tầm sửa chữa',cellText(spec.repairRange) + ' ô']);
  if (spec.size) rows.push(['Diện tích',`${spec.size}×${spec.size} ô`]);
  if (spec.upgrades) rows.push(['Nâng cấp',spec.upgrades.map(([cost,seconds],i) => `Cấp ${i+2}: ${cost}, ${seconds}s`).join(' · ')]);
  if (kind === 'hq') rows.push(['Quân số theo cấp',HQ_CAP.join(' / ')],['Tiếp tế theo cấp',HQ_CAP.map((_,i) => hqIncome(spec,i+1)).join(' / ')]);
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
    {armed && <section className="aw-weapon">
      <h3>{spec.weapon}</h3>
      <Bar label={rounds > 1 ? `Hỏa lực ×${rounds}` : 'Hỏa lực'} value={statText(spec,'damage')} share={Math.log10(Math.max(10,spec.damage*rounds)/10)/2.4}/>
      {kind === 'super' ? <Bar label="Nạp đạn (giây)" value={nf(spec.cycle)} share={spec.cycle/200}/> : <>
        <Bar label="Tầm bắn (ô)" value={statText(spec,'range')} share={cells(spec.range)/13}/>
        <Bar label="Phát/phút" value={nf(rapid)} share={Math.log10(Math.max(4,rapid)/4)/1.7}/></>}
      <Bar label="Nổ lan (ô)" value={statText(spec,'splash')} share={cells(spec.splash)/(kind === 'super' ? 8 : 3)}/>
      {kind !== 'super' && <Bar label="DPS" value={nf(Math.round(dps(kind,spec)))} share={dps(kind,spec)/420}/>}
    </section>}
    {spec.airDefense && <section className="aw-weapon"><h3>Tên lửa phòng không</h3>
      <Bar label="Hỏa lực" value={nf(Math.round(spec.damage*spec.airDefense.power*spec.factors[4]/100))} share={Math.log10(Math.max(10,spec.damage*spec.airDefense.power*spec.factors[4]/100)/10)/2.4}/>
      <Bar label="Tầm bắn (ô)" value={cellText(spec.airDefense.range)} share={cells(spec.airDefense.range)/13}/>
      <Bar label="Phát/phút" value={missileStats(spec).split(' · ')[1].split('/')[0]} share={.5}/></section>}
    {spec.tubes && <section className="aw-weapon"><h3>Ngư lôi</h3>
      <Bar label="Hỏa lực" value={nf(Math.round(spec.damage*spec.tubes.power))} share={Math.log10(Math.max(10,spec.damage*spec.tubes.power)/10)/2.4}/>
      <Bar label="Tầm bắn (ô)" value={cellText(spec.tubes.range)} share={cells(spec.tubes.range)/13}/>
      <Bar label="Phát/phút" value={missileStats(spec).split(' · ')[1].split('/')[0]} share={.3}/></section>}
    {spec.cruise && <section className="aw-weapon"><h3>Tên lửa phóng đứng</h3>
      <Bar label="Hỏa lực" value={nf(Math.round(spec.damage*spec.cruise.power))} share={Math.log10(Math.max(10,spec.damage*spec.cruise.power)/10)/2.4}/>
      <Bar label="Tầm bắn (ô)" value={cellText(spec.cruise.range)} share={cells(spec.cruise.range)/13}/>
      <Bar label="Phát/phút" value={missileStats(spec).split(' · ')[1].split('/')[0]} share={.3}/></section>}
    {armed && <div className="aw-matchups" aria-label="Hiệu quả theo mục tiêu">
      {TARGETS.map((group,i) => { const share = Math.max(spec.factors[i],spec.cruise?.factors[i] ?? 0); return <span key={group} data-level={!share ? 'none' : share >= 80 ? 'strong' : share >= 50 ? 'fair' : 'weak'}>
        <small>{group}</small><b>{share ? share+'%' : '—'}</b></span>; })}
    </div>}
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
  const spent = spentPoints(levels ?? {}), leaves = pages.filter(([id]) => id !== 'arms' || spec.gun || spec.airDefense || spec.cruise || spec.tubes);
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
            <Portrait kind={k} faction={faction} bare/><span>{nameOf(k,faction)}</span>{used > 0 && <i title="Tổng cấp nghiên cứu">{used}</i>}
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
