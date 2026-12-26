import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  Anchor, Ban, Check, ChevronDown, ChevronUp, Crosshair, EyeOff, Factory, Footprints, House, Hourglass, Lock, Menu, Plus, Radiation, Scan, Shield,
  ShieldHalf, Swords, TrendingUp, Users, Wrench, X, Zap,
} from 'lucide-react';
import {
  JET_ENERGY, ROSTER, SPECS, TROOPS, X as MAP_X, Z as MAP_Z, cellText, clamp, nameOf, timer, type Base, type Point,
} from './arsenal';
import { canCease } from './aviation';
import { productionLeft, ready, repairWait, REPAIR_COST, requiredHQ, upgradeOf, type Actor } from './battle';
import { goalText } from './campaign';
import { hqIncome } from './career';
import { rangeOf, skillName } from './combat';
import type { Commander } from './commander';
import { Charge, Crane, Dial, Dozer, Force, GoalIcon, Ingot, Rally, Rise, Uplift } from './icons';
import { useSure } from './Lobby';
import { Portrait } from './Portrait';
import { progressOf } from './rules';
import { COS, SIN } from './view';

type Props = { cmd: Commander };
const brief = (n: number) => Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
const gauge = (part: number) => ({ '--part': clamp(part,0,1) }) as React.CSSProperties;

export function Stats({ cmd }: Props) {
  const {b} = cmd, team = b.armies[0], goal = progressOf(b), base = !!b.hqs[0];
  const used = b.reserved(0), cap = b.cap(0);
  return <div className="aw-stats">
    {base && <span title="Tiếp tế"><Ingot/>{Math.floor(team.cash)}</span>}
    {base && <span className="aw-gain" title="Thu nhập mỗi phút"><TrendingUp size={15}/>{team.income}</span>}
    {base ? <span data-full={used >= cap || undefined} title="Quân số"><Force/>{used}/{cap}</span> :
      <span title="Đơn vị"><Force/>{b.actors.filter(a => !a.side && a.spec.speed).length}</span>}
    <span title="Thời gian"><Dial/>{timer(b.time)}</span>
    <button className="aw-goal" style={gauge(goal.part)} data-urgent={goal.urgent || undefined} title={goalText(b.goal)}
      aria-label={'Mục tiêu: ' + goalText(b.goal)} onClick={() => cmd.tour()}>
      <GoalIcon type={b.goal.type} size={18}/>{goal.value && <b>{goal.value}</b>}{goal.foe && <em>{goal.foe}</em>}
    </button>
  </div>;
}

export const RadarPanel = React.forwardRef<HTMLCanvasElement, Props & { alarm: boolean; menu: () => void; children: React.ReactNode }>(
  function RadarPanel({ cmd, alarm, menu, children }, ref) {
    const [wide,setWide] = useState(false);
    return <div className="aw-radar" data-wide={wide || undefined}>
      <div className="aw-radar-row">
        <div className={alarm ? 'aw-map aw-alarm' : 'aw-map'}>
          <canvas width={MAP_X*4} height={MAP_Z*4} ref={ref} aria-label="Bản đồ nhỏ"/>
        </div>
        <button className="aw-tile" aria-label="Menu" onClick={menu}><Menu/></button>
      </div>
      <div className="aw-radar-row">
        <button className="aw-tile aw-unfold" aria-label={wide ? 'Thu nhỏ bản đồ' : 'Mở rộng bản đồ'} aria-pressed={wide}
          onClick={() => setWide(!wide)}>{wide ? <ChevronUp/> : <ChevronDown/>}</button>
        <button className="aw-tile aw-unfold" aria-label="Về căn cứ" onClick={() => cmd.home()}><House/></button>
      </div>
      {!wide && children}
    </div>;
  });

// Tap a slot to call its squad. While troops are selected every slot also
// offers a plus that stores them there.
export function Squads({ cmd }: Props) {
  const slots = cmd.groups.map(group => {
    const on = cmd.army && group.length > 0 && group.length === cmd.selected.length && group.every(a => cmd.selected.includes(a));
    return { group, on, spare: cmd.army && !on && group.length > 0 };
  });
  return <div className="aw-squads" role="group" aria-label="Nhóm quân" data-keep={slots.some(s => s.spare) || undefined}>
    {slots.map(({group,on,spare},i) => {
      const lead = group[0];
      return <div key={i}>
        {spare && <button className="aw-tile aw-keep" aria-label={'Lưu quân đang chọn vào nhóm ' + (i+1)}
          onClick={() => cmd.saveGroup(i)}><Plus/></button>}
        <button className="aw-tile" disabled={!lead && !cmd.army} aria-pressed={on}
          aria-label={lead ? `Nhóm ${i+1}, ${group.length} quân` : 'Lưu nhóm ' + (i+1)} onClick={() => cmd.callGroup(i)}>
          <i>{i+1}</i>
          {lead ? <><Portrait kind={lead.kind} faction={lead.faction}/><b>{group.length}</b></> : cmd.army ? <Plus/> : <Users/>}
        </button>
      </div>;
    })}
  </div>;
}

// Always in reach, so orders can be followed from anywhere on the map.
function Orders({ cmd }: Props) {
  const orders = cmd.orders, first = orders[0], kind = first?.queue[0];
  const total = orders.reduce((n,a) => n+a.queue.length,0);
  return <button className="aw-tile aw-orders" data-busy={!!first || undefined}
    aria-label={first ? `${total} quân đang chờ. Tới nhà sản xuất` : 'Tới nhà sản xuất'} onClick={() => cmd.nextWorkshop()}>
    {first && kind ? <>
      <Portrait kind={kind} faction={first.faction}/><b>{total}</b>
      <small>{brief(Math.ceil(productionLeft(first)))}</small>
      <progress max={SPECS[kind].seconds} value={Math.min(first.production,SPECS[kind].seconds)}/>
    </> : <Factory/>}
  </button>;
}

const shelves = [
  { name: 'Kinh tế và nhà quân', icon: Factory, kinds: ['yard','barracks','factory','special','airfield','runway'] },
  { name: 'Hải quân', icon: Anchor, kinds: ['shipyard','bastion'] },
  { name: 'Phòng thủ', icon: ShieldHalf, kinds: ['tower','bunker','sam'] },
  { name: 'Siêu vũ khí', icon: Radiation, kinds: ['super'] },
] as const satisfies readonly { name: string; icon: unknown; kinds: readonly Base[] }[];

// Turns a full sentence into the two or three characters that fit a card.
const short = (error: string) => /^Cần HQ/.test(error) ? error.slice(4) : /QS trống/.test(error) ? error.slice(4,-6) : '';

function BuildTray({ cmd }: Props) {
  const {b} = cmd, faction = b.factions[0];
  // Ships only make sense where there is a coast.
  const open = shelves.filter(s => b.field.sea || s.name !== 'Hải quân');
  const [at,setTab] = useState(cmd.buildTab), tab = Math.min(at,open.length-1);
  return <section className="aw-tray" aria-label="Xây dựng">
    <nav>{open.map(({name,icon:Icon},i) => <button key={name} aria-label={name} title={name} aria-pressed={tab === i}
      onClick={() => { setTab(i); cmd.buildTab = i; }}><Icon/></button>)}</nav>
    <div className="aw-shelf" key={tab}>
      {open[tab].kinds.map(k => {
        const {cost,limit} = SPECS[k], lock = b.buildError(0,k), have = b.count(0,k), name = nameOf(k,faction);
        const poor = lock === 'Thiếu tiếp tế', full = have >= limit!;
        return <button key={k} className="aw-card" aria-disabled={!!lock} title={lock || name}
          aria-label={`${name}, ${cost} tiếp tế, đã xây ${have} trên ${limit}. ${lock}`}
          onClick={() => { if (lock) { b.notify(lock); cmd.refresh(); } else cmd.plan(k); }}>
          <span className="aw-count" data-full={full || undefined}>{have}/{limit}</span>
          <Portrait kind={k} faction={faction} bare/>
          {lock && !poor && !full && <span className="aw-lock">{short(lock) ? <><Lock/>{short(lock)}</> : <Hourglass/>}</span>}
          <b>{name}</b>
          <span className="aw-price" data-poor={poor || undefined}><Ingot size={14}/>{cost}</span>
        </button>;
      })}
    </div>
  </section>;
}

// Every building that can go up a level, without a trip back to the base.
function UpgradeTray({ cmd }: Props) {
  const {b} = cmd, list = cmd.upgrades;
  return <section className="aw-tray aw-uplifts" aria-label="Nâng cấp nhanh">
    <div className="aw-shelf">
      {!list.length && <p>Mọi công trình đã đạt cấp cao nhất</p>}
      {list.map(a => {
        const [cost,seconds] = upgradeOf(a)!, lock = b.upgradeError(a), busy = a.upgrading > 0, poor = lock === 'Thiếu tiếp tế';
        return <button key={a.id} className="aw-card" data-busy={busy || undefined} aria-disabled={!busy && !!lock}
          aria-label={busy ? `${a.spec.name} đang nâng lên cấp ${a.tier+1}, còn ${Math.ceil(a.upgrading)} giây` :
            `Nâng ${a.spec.name} lên cấp ${a.tier+1}, ${cost} tiếp tế, ${seconds} giây. ${lock}`}
          onClick={() => {
            if (busy) cmd.look(a); else b.notify(b.upgrade(a) || 'Đang nâng cấp ' + a.spec.name);
            cmd.refresh();
          }}>
          <span className="aw-count">LVL {a.tier}<em>›{a.tier+1}</em></span>
          <Portrait kind={a.kind} faction={a.faction} bare/>
          {!busy && lock && !poor && <span className="aw-lock"><Lock/>{lock.slice(4)}</span>}
          <b>{a.spec.name}</b>
          {busy ? <span className="aw-price"><Dial/>{brief(Math.ceil(a.upgrading))}</span> :
            <span className="aw-price"><span data-poor={poor || undefined}><Ingot size={13}/>{cost}</span><span><Dial/>{seconds}s</span></span>}
          {busy && <progress className="aw-gold" max={seconds} value={seconds-a.upgrading}/>}
        </button>;
      })}
    </div>
  </section>;
}

// Keeps an element on its spot of the battlefield. `anchor` returns the
// screen position and `middle` the point of the element that belongs there.
function usePin(cmd: Commander, anchor: () => { x: number; y: number }, middle: (el: HTMLElement) => number) {
  const box = useRef<HTMLDivElement>(null), latest = useRef(anchor);
  latest.current = anchor;
  useLayoutEffect(() => {
    const el = box.current!;
    let w = 0, h = 0, mid = 0;
    const place = () => {
      const {x,y} = latest.current(), {width,height,upright} = cmd.view;
      // Stay clear of the bars along the top and bottom of an upright screen.
      const top = upright ? 46 : 8, bottom = upright ? 92 : 8;
      el.style.transform = `translate(${Math.round(clamp(x-w/2,8,Math.max(8,width-w-8)))}px,${Math.round(clamp(y-mid,top,Math.max(top,height-h-bottom)))}px)`;
    };
    const measure = () => { w = el.offsetWidth; h = el.offsetHeight; mid = middle(el); place(); };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    measure();
    cmd.pin = place;
    return () => { watch.disconnect(); if (cmd.pin === place) cmd.pin = null; };
  }, [cmd]);
  return box;
}

function UnitTile({ cmd, a, kind }: Props & { a: Actor; kind: typeof TROOPS[number] }) {
  const {b} = cmd, s = SPECS[kind], lock = b.trainError(0,kind,a), queued = a.queue.filter(k => k === kind).length;
  const poor = lock === 'Thiếu tiếp tế', crowded = lock === 'Không đủ quân số';
  const level = a.tier < s.tier ? 'LVL ' + s.tier : (b.hqs[0]?.tier ?? 0) < s.hq ? 'HQ ' + s.hq : '';
  return <button className="aw-unit" aria-disabled={!!lock} data-locked={!!level || undefined} title={`${s.name} · ${s.role}`}
    aria-label={`${s.name}, ${s.role}, ${s.cost} tiếp tế, ${s.qs} QS. ${lock}`} onClick={() => cmd.train(kind,a)}>
    <Portrait kind={kind} faction={a.faction} bare/>
    {queued > 0 && <span className="aw-queued">x{queued}</span>}
    {level && <span className="aw-lock"><Lock/>{level}</span>}
    <span className="aw-price" data-poor={poor || undefined}><Ingot size={12}/>{s.cost}</span>
    <span className="aw-price" data-poor={crowded || undefined}><Force size={12}/>{s.qs}</span>
  </button>;
}

function Around({ cmd, a }: Props & { a: Actor }) {
  const {b, view:v} = cmd, s = a.spec, done = ready(a), job = upgradeOf(a);
  const [sure,ask] = useSure();
  const pin = usePin(cmd,() => ({x:v.screenX(a.x), y:v.screenY(a.z,s.height*.42)}),
    el => { const hole = el.querySelector<HTMLElement>('.aw-hole')!; return hole.offsetTop+hole.offsetHeight/2; });
  const units = ROSTER[a.faction].filter(k => SPECS[k].producer === a.kind);
  const say = (error: string, good: string) => { b.notify(error || good); cmd.refresh(); };
  const wait = repairWait(a,b.time), needHQ = a.kind !== 'hq' && requiredHQ(a) > (b.hqs[0]?.tier ?? 0);
  const poor = !!job && b.armies[0].cash < job[0], blocked = done && !!b.upgradeError(a);
  const fire = a.kind === 'super' && done;
  return <div className="aw-around" ref={pin} style={{
    '--hole-w': clamp(2*s.radius*v.scale,76,Math.min(210,v.width-150))+'px', '--hole-h': clamp((2*s.radius*SIN+s.height*COS)*v.scale*.86,64,150)+'px',
  } as React.CSSProperties}>
    <div className="aw-plate">
      <strong>{s.name}{s.upgrades && <b>LVL {a.tier}</b>}</strong>
      {a.build > 0 ? <progress className="aw-gold" max={a.buildTime} value={a.buildTime-a.build}/> :
        a.upgrading > 0 && job ? <progress className="aw-gold" max={job[1]} value={job[1]-a.upgrading}/> :
        <progress className="aw-life" max={s.hp} value={a.hp}/>}
      {a.kind === 'hq' && done && <small><Ingot size={12}/>+{hqIncome(s,a.tier)}<Force size={12}/>{b.cap(0)}</small>}
      {(a.build > 0 || a.upgrading > 0) && <small>{brief(Math.ceil(a.build || a.upgrading))}</small>}
      {a.queue.length > 0 && <div className="aw-queue" data-paused={a.upgrading > 0 || undefined}>{[...new Set(a.queue)].map((k,i) => {
        // One picture for each kind. The cross takes back the last one ordered.
        const n = a.queue.filter(q => q === k).length;
        return <button key={k} aria-label={`Hủy 1 ${SPECS[k].name}, đang chờ ${n}`} onClick={() => { b.cancel(a,a.queue.lastIndexOf(k)); cmd.refresh(); }}>
          <Portrait kind={k} faction={a.faction}/><X/>{n > 1 && <b>x{n}</b>}
          {!i && <progress className="aw-gold" max={SPECS[k].seconds} value={Math.min(a.production,SPECS[k].seconds)}/>}
        </button>;
      })}</div>}
    </div>
    <div className="aw-side">
      {done && <button className="aw-tile" data-tone="wrench" disabled={a.hp >= s.hp || a.repairing || !!wait || b.armies[0].cash < REPAIR_COST}
        aria-label="Sửa chữa" onClick={() => say(b.repair(a),'Đang sửa chữa')}>
        <Wrench/>{a.repairing ? <small>…</small> : wait > 0 ? <small>{wait}s</small> :
          a.hp < s.hp && <small><Ingot size={11}/>{Math.ceil((s.hp-a.hp)*REPAIR_COST)}</small>}</button>}
      {done && job && !a.upgrading && <button className="aw-tile" data-tone="rise" aria-disabled={blocked}
        aria-label={`Nâng lên cấp ${a.tier+1}, ${job[0]} tiếp tế`} onClick={() => say(b.upgrade(a),'Đang nâng cấp ' + s.name)}>
        <Rise/>{needHQ ? <small><Lock/>HQ {requiredHQ(a)}</small> : <small data-poor={poor || undefined}><Ingot size={11}/>{job[0]}</small>}</button>}
    </div>
    <div className="aw-hole"/>
    <div className="aw-side">
      {a.kind !== 'hq' && <button className="aw-tile" data-tone="raze" aria-pressed={sure} aria-label={sure ? 'Xác nhận phá dỡ' : 'Phá dỡ'}
        onClick={() => sure ? cmd.demolish(a) : ask()}>
        {sure ? <Check/> : <Dozer/>}{sure && <small><Ingot size={11}/>+{b.salvage(a)}</small>}</button>}
      {done && s.production > 0 && <button className="aw-tile" data-tone="rally" aria-label="Đặt điểm tập kết" onClick={() => cmd.setMode('rally')}><Rally/></button>}
      {done && a.kind === 'hq' && <button className="aw-tile" data-tone="rally" aria-label="Đặt điểm tập kết cho mọi nhà" onClick={() => cmd.setMode('global')}><Rally/></button>}
    </div>
    {done && units.length > 0 && <div className="aw-barrack">{units.map(k => <UnitTile key={k} cmd={cmd} a={a} kind={k}/>)}</div>}
    {fire && <div className="aw-barrack"><button className="aw-fire" disabled={!!a.cooldown || !!a.cast} onClick={() => cmd.quickSkill(a)}>
      <Radiation/>{a.cast ? 'Đang phóng' : a.cooldown ? brief(Math.ceil(a.cooldown)) : 'Khai hỏa'}</button></div>}
  </div>;
}

function Site({ cmd }: Props) {
  const {b, view:v} = cmd, {kind,spec,point} = cmd.placement!;
  const error = b.siteError(0,kind,point);
  const pin = usePin(cmd,() => {
    const p: Point = cmd.placement?.point ?? point;
    return { x:v.screenX(p.x), y:v.screenY(p.z+spec.radius)+10 };
  },() => 0);
  return <div className="aw-site" ref={pin}>
    <div>
      <button className="aw-round" data-tone="no" aria-label="Hủy" onClick={() => cmd.cancel()}><X/></button>
      <button className="aw-round" data-tone="yes" aria-label={`Xây ${spec.name}`} disabled={!!error} onClick={() => cmd.confirm()}><Check/></button>
    </div>
    {error && <p>{error}</p>}
  </div>;
}

function UnitCard({ cmd, a }: Props & { a: Actor }) {
  const s = a.spec, air = s.group === 4;
  return <div className="aw-unitcard" data-side={a.side}>
    <Portrait kind={a.kind} faction={a.faction} neutral={a.side === 2}/>
    <div>
      <strong>{s.name}{s.upgrades && <b>LVL {a.tier}</b>}</strong>
      <progress className="aw-life" aria-label="Máu" value={a.hp} max={s.hp}/>
      {air && <progress className="aw-cell" aria-label="Năng lượng" value={a.energy} max={JET_ENERGY}/>}
      <small>
        {s.damage > 0 && <span title="Hỏa lực"><Swords/>{Math.round(s.damage)}</span>}
        <span title="Giáp"><Shield/>{Math.round(s.armor)}</span>
        {s.range > 0 && a.kind !== 'super' && <span title="Tầm bắn"><Crosshair/>{cellText(rangeOf(a))}</span>}
        {s.speed > 0 && <span title="Tốc độ"><Footprints/>{Math.round(s.speed*20)}</span>}
      </small>
    </div>
  </div>;
}

function Tactics({ cmd }: Props) {
  const {selected} = cmd, one = selected.length === 1;
  const ground = selected.filter(a => a.spec.group !== 4), gunners = selected.filter(a => a.noFire || canCease(a));
  const kinds = TROOPS.filter(k => selected.some(a => a.kind === k));
  return <div className="aw-tactics">
    {one ? <UnitCard cmd={cmd} a={selected[0]}/> : <div className="aw-roll">{kinds.map(k => {
      const group = selected.filter(a => a.kind === k);
      return <button key={k} title={SPECS[k].name} aria-label={`Chỉ chọn ${group.length} ${SPECS[k].name}`} onClick={() => cmd.select(group)}>
        <Portrait kind={k} faction={group[0].faction}/><b>{group.length}</b></button>;
    })}</div>}
    <div className="aw-commands">
      {!!ground.length && <button data-tone="hold" aria-pressed={ground.every(a => a.stance === 'hold')} onClick={() => cmd.stop('hold')}>
        <Shield/><span>Giữ vị trí</span></button>}
      <button data-tone="run" disabled={!gunners.length} aria-pressed={!!gunners.length && gunners.every(a => a.noFire)} onClick={() => cmd.toggleCease()}>
        <Ban/><span>Ngừng bắn</span></button>
      {!!ground.length && <button data-tone="hush" aria-pressed={ground.every(a => a.stance === 'silent')} onClick={() => cmd.stop('silent')}>
        <EyeOff/><span>Im lặng</span></button>}
    </div>
  </div>;
}

// Lights up while the player marks spots. A second touch puts it out.
function Sapper({ cmd }: Props) {
  const {sappers} = cmd, on = cmd.mode === 'mine', carried = sappers.reduce((n,a) => n+a.mines,0), left = cmd.minesLeft;
  return <button className="aw-mine" aria-pressed={on} disabled={!carried} onClick={() => cmd.toggleMines()}
    aria-label={on ? `Hủy đặt mìn. Còn ${left} quả` : `Đặt mìn. Còn ${left} quả`} title={on ? 'Hủy đặt mìn' : 'Đặt mìn'}>
    <Charge size={40}/><b>{left}</b>
  </button>;
}

function Aim({ cmd }: Props) {
  return <div className="aw-tactics aw-aim">
    <strong><Zap/>{skillName(cmd.caster!)}</strong>
    <button className="aw-fire" disabled={!cmd.aimPoint} onClick={() => cmd.activate()}><Crosshair/>{cmd.aimPoint ? 'Khai hỏa' : 'Chọn mục tiêu'}</button>
  </div>;
}

export function Controls({ cmd }: Props) {
  const {b,mode} = cmd, own = cmd.base && !cmd.inspection ? cmd.base : null;
  const aiming = mode === 'skill' && cmd.caster, busy = !!cmd.placement || !!mode && mode !== 'mine';
  const dirty = !!cmd.selected.length || !!cmd.menu || !!mode || !!cmd.placement;
  return <>
    {own && !busy && !cmd.menu && <Around key={own.id} cmd={cmd} a={own}/>}
    {cmd.placement && <Site key={cmd.placement.kind} cmd={cmd}/>}
    {cmd.menu === 'build' ? <BuildTray cmd={cmd}/> : cmd.menu && <UpgradeTray cmd={cmd}/>}
    {!cmd.menu && !cmd.placement && (aiming ? <Aim cmd={cmd}/> : cmd.inspection ? <div className="aw-tactics"><UnitCard cmd={cmd} a={cmd.inspection}/></div> :
      cmd.army && !busy && <Tactics cmd={cmd}/>)}
    {cmd.army && !cmd.placement && !cmd.menu && cmd.sappers.length > 0 && <Sapper cmd={cmd}/>}
    {b.hqs[0] && <div className="aw-corner">
      <Orders cmd={cmd}/>
      <button className="aw-tile aw-uplift" aria-label="Nâng cấp nhanh" title="Nâng cấp nhanh" aria-pressed={cmd.menu === 'upgrade'}
        data-ready={cmd.upgrades.some(a => !b.upgradeError(a)) || undefined} onClick={() => cmd.toggle('upgrade')}><Uplift/></button>
      <button className="aw-tile aw-crane" aria-label="Xây dựng" aria-pressed={cmd.menu === 'build'} onClick={() => cmd.toggle('build')}><Crane/></button>
    </div>}
    <div className="aw-tools-right">
      <button className="aw-tile" aria-label="Chọn toàn quân" title="Chọn toàn quân" onClick={() => cmd.all()}><Users/></button>
      <button className="aw-tile" aria-label="Khoanh vùng chọn" title="Khoanh vùng" aria-pressed={mode === 'box'} onClick={() => cmd.setMode('box')}><Scan/></button>
      <button className="aw-tile aw-clear" aria-label="Bỏ chọn" disabled={!dirty} onClick={() => cmd.cancel()}><X/></button>
    </div>
  </>;
}
