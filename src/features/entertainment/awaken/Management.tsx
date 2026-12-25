import React, { useState } from 'react';
import {
  ArrowLeft, Bomb, ChevronsUp, Clock3, Crosshair, Eye, Factory, FlaskConical, Footprints, Gauge, Heart, Info, Lock, Minus, Plus, RotateCcw, Scan,
  Shield, Swords, Timer, Users, Wrench,
} from 'lucide-react';
import { BUILDINGS, HQ_CAP, ROSTER, SPECS, TARGETS, nameOf, type Kind } from './arsenal';
import { MISSIONS } from './campaign';
import {
  RANKS, credits, hqIncome, labels, missileStats, price, profile, rankOf, research, spentLevels, statText, statsOf, withLevels, type Career, type Stat,
} from './career';
import { Force, Ingot } from './icons';
import { Factions } from './Lobby';
import { Portrait } from './Portrait';

export type Tab = 'troops' | 'structures' | 'rank';
type Props = { data: Career; save: (data: Career) => void; close: () => void; initial: Tab; warning: boolean };

const tabs = [['troops','Binh chủng',Users],['structures','Công trình',Factory],['rank','Quân hàm',ChevronsUp]] as const;
const icons: Record<Stat, typeof Heart> = {
  hp: Heart, armor: Shield, damage: Swords, range: Crosshair, cycle: Gauge, sight: Eye, speed: Footprints, splash: Bomb,
  production: Timer, income: Plus, zone: Scan, heal: Wrench,
};

function Pips({ level, cap }: { level: number; cap: number }) {
  return <span className="aw-pips" role="img" aria-label={`Cấp ${level} trên ${cap}`}>
    {Array.from({length:10},(_,i) => <i key={i} data-on={i < level || undefined} data-shut={i >= cap || undefined}/>)}
  </span>;
}

function RankChart({ data }: { data: Career }) {
  const rank = rankOf(data.stars), next = RANKS[rank.index+1];
  return <div className="aw-ranks">
    <aside>
      <span className="aw-emblem"><ChevronsUp size={44}/></span>
      <h2>{rank.name}</h2>
      <progress max={RANKS.length-1} value={rank.index}/>
      <p>{next ? <>Thắng màn {rank.index+1} để lên <b>{next.name}</b></> : 'Quân hàm cao nhất'}</p>
      <ul>
        <li><Force size={16}/>+{3*rank.index} quân số</li>
        <li><FlaskConical size={16}/>{rank.cap}/10 cấp mỗi chỉ số</li>
        <li><Users size={16}/>{rank.total} cấp mỗi loại</li>
      </ul>
    </aside>
    <div className="aw-ladder">
      <div><span>#</span><span>Quân hàm</span><span title="Màn cần thắng">Màn</span><span title="Cấp tối đa mỗi chỉ số"><FlaskConical size={14}/></span><span title="Tổng cấp mỗi loại"><Users size={14}/></span></div>
      {RANKS.map(r => <div key={r.index} data-done={r.index < rank.index || undefined} aria-current={rank === r ? 'step' : undefined}>
        <span>{r.index+1}</span><strong>{r.name}</strong><span>{r.index ? Math.min(r.index,MISSIONS.length) : '—'}</span><span>{r.cap}</span><span>{r.total}</span>
      </div>)}
    </div>
  </div>;
}

export function Management({ data, save, close, initial, warning }: Props) {
  const [tab, setTab] = useState<Tab>(initial);
  const [about, setAbout] = useState(false);
  const [slots, setSlots] = useState({ troops: 0, structures: 0 });
  const faction = data.faction, list: readonly Kind[] = tab === 'structures' ? BUILDINGS : ROSTER[faction];
  const slot = tab === 'structures' ? slots.structures : slots.troops, kind = list[slot];
  const levels = data.upgrades[faction][kind] ?? {}, rank = rankOf(data.stars), spec = profile(kind,levels,faction);
  const spent = spentLevels(levels), remaining = credits(data);
  const full = spent >= rank.total;
  return <section className="aw-management" role="dialog" aria-modal="true" aria-label="Quản lý lực lượng">
    <header>
      <button className="aw-tile" aria-label="Về sảnh" onClick={close}><ArrowLeft/></button>
      <nav>{tabs.map(([id,label,Icon]) => <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}><Icon/><span>{label}</span></button>)}</nav>
      <Factions data={data} save={save}/>
      <span className="aw-points" title="Điểm nghiên cứu"><FlaskConical/>{remaining}</span>
    </header>
    {warning && <p className="aw-warning">Thiết bị không cho phép lưu. Thay đổi chỉ giữ trong phiên này.</p>}
    {tab === 'rank' ? <RankChart data={data}/> : <div className="aw-research">
      <div className="aw-roster" key={tab}>
        {list.map((k,i) => {
          const used = spentLevels(data.upgrades[faction][k] ?? {});
          return <button key={k} aria-pressed={kind === k} onClick={() => setSlots({...slots,[tab]:i})}>
            <Portrait kind={k} faction={faction}/><span>{nameOf(k,faction)}</span>{used > 0 && <i>{used}</i>}
          </button>;
        })}
      </div>
      <div className="aw-sheet" key={faction+kind}>
        <div className="aw-file">
          <Portrait kind={kind} faction={faction}/>
          <div>
            <h2>{spec.name}</h2>
            <p>{spec.role}</p>
            <div className="aw-chips">
              {spec.cost > 0 && <span><Ingot size={14}/>{spec.cost}</span>}
              {spec.qs > 0 && <span><Force size={14}/>{spec.qs}</span>}
              {spec.seconds > 0 && <span><Clock3/>{spec.seconds}s</span>}
              {kind !== 'hq' && <span>HQ {spec.hq}</span>}
              {spec.producer && <span>{SPECS[spec.producer].name} LVL {spec.tier}</span>}
              {spec.airDefense && <span title="Tên lửa phòng không">SAM {missileStats(spec)}</span>}
              {spec.damage > 0 && kind !== 'super' && <span title="Sát thương mỗi giây, chưa trừ giáp">DPS {Math.round(spec.damage/spec.cycle*(kind === 'jaguar' ? 2 : 1))}</span>}
              <button aria-label="Mô tả" aria-expanded={about} onClick={() => setAbout(!about)}><Info/></button>
            </div>
          </div>
        </div>
        {about && <p className="aw-about">{spec.detail}</p>}
        {spec.gun && <div className="aw-matchups" aria-label="Hệ số sát thương theo mục tiêu">
          {TARGETS.map((group,i) => <span key={group} data-level={!spec.factors[i] ? 'none' : spec.factors[i] >= 100 ? 'strong' : 'weak'}>
            <b>{spec.factors[i] ? spec.factors[i]+'%' : '—'}</b>{group}</span>)}
        </div>}
        {spec.upgrades && <div className="aw-tiers">
          {kind === 'hq' && <span><b>LVL 1</b><Force size={12}/>{HQ_CAP[0]}<Ingot size={12}/>+{hqIncome(spec,1)}</span>}
          {spec.upgrades.map(([cost,seconds],i) => <span key={i}><b>LVL {i+2}</b><Ingot size={12}/>{cost}<Clock3 size={12}/>{seconds}s
            {kind === 'hq' && <><Force size={12}/>{HQ_CAP[i+1]}</>}</span>)}
        </div>}
        <div className="aw-budget"><FlaskConical/><progress max={rank.total} value={spent}/><b>{spent}/{rank.total}</b>
          <button className="aw-tile" aria-label={'Hoàn toàn bộ điểm của ' + spec.name} disabled={!spent} onClick={() => save(withLevels(data,kind,{}))}><RotateCcw/></button></div>
        {statsOf(kind).map(stat => {
          const lv = levels[stat] ?? 0, cost = price(lv), Icon = icons[stat];
          const next = profile(kind,{...levels,[stat]:lv+1},faction), shut = lv >= rank.cap || full;
          const [label,unit] = stat === 'cycle' && kind === 'super' ? ['Nạp đạn','giây'] : labels[stat];
          return <div className="aw-stat" key={stat}>
            <Icon size={20}/>
            <span className="aw-stat-name">{label}<Pips level={lv} cap={rank.cap}/></span>
            <span className="aw-stat-value" title={unit}><b>{statText(spec,stat)}</b>{!shut && <em>{statText(next,stat)}</em>}</span>
            <button disabled={!lv} aria-label={'Hoàn điểm ' + label} onClick={() => save(research(data,kind,stat,-1))}><Minus/></button>
            <button className="aw-buy" disabled={shut || remaining < cost} aria-label={shut ? label + ' đã tới trần' : `Nâng ${label}, ${cost} điểm`}
              onClick={() => save(research(data,kind,stat,1))}>{shut ? <Lock/> : <><Plus/>{cost}</>}</button>
          </div>;
        })}
      </div>
    </div>}
  </section>;
}
