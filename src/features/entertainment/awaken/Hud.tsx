import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Anchor, ArrowDown, ArrowUp, Ban, Check, ChevronsDown, Crosshair, EyeOff, Factory, Footprints, House, Hourglass, Lock, Menu, Minus, PlaneLanding, Plus, Radiation, RefreshCw, RefreshCwOff, Scan, Shield, LockOpen, ShieldPlus,
  ShieldHalf, Swords, TrendingUp, UserMinus, UserPlus, Users, Wrench, X, Zap,
} from 'lucide-react';
import {
  CHARGES, HQ_CAP, HQ_RESERVE, JET_ENERGY, baysOf, drawOf, limitOf, limitsOf, CREW, LINEUP, ROSTER, SPECS, TROOPS, WARHEAD, cellText, clamp, nameOf, shortOf, timer, type Base, type Point,
  brief,
} from './arsenal';
import { canCease } from './aviation';
import { alive, demandOf, productionLeft, ready, repairWait, REPAIR_COST, requiredHQ, SETUP, supplyOf, upgradeOf, type Actor } from './battle';
import { hqIncome } from './career';
import { STURDY, loaded, rangeOf, skillName } from './combat';
import type { Commander } from './commander';
import { ARMS, figurehead, type Arm } from './callup';
import { charged, pending } from './launcher';
import { Silo } from './QuickActions';
import { Bin, Bolt, ChargeIcon, Chopper, Crane, Dial, Dozer, Enlist, Everyone, Fighter, Foot, Force, Frigate, Ingot, Lancer, Panzer, Rally, Rise, Uplift } from './icons';
import { useSure } from './Lobby';
import { Portrait, Round } from './Portrait';
import { TaskButton } from './Tasks';
import { COS, SIN } from './view';

type Props = { cmd: Commander };
const gauge = (part: number) => ({ '--part': clamp(part,0,1) }) as React.CSSProperties;

export function Stats({ cmd }: Props) {
  const {b} = cmd, team = b.armies[0], base = !!b.hqs[0];
  const used = b.reserved(0), cap = b.cap(0), power = b.energy[0];
  return <div className="aw-stats">
    {base && <span title="Tiếp tế, và thu nhập mỗi phút"><Ingot/>{Math.floor(team.cash)}<small data-fast={b.haste > 1 || undefined}>+{team.income*b.haste}</small></span>}
    {base && <span className="aw-power" data-full={power.used > power.max || undefined} title="Điện đang dùng trên điện tối đa"><Bolt/>{power.used}/{power.max}</span>}
    {base ? <span data-full={used >= cap || undefined} title="Quân số"><Force/>{used}/{cap}</span> :
      <span title="Đơn vị"><Force/>{b.actors.filter(a => !a.side && a.spec.gun && a.spec.speed).length}</span>}
    <span title="Thời gian"><Dial/>{timer(b.time)}</span>
    <TaskButton cmd={cmd}/>
  </div>;
}

// The first minute, in which everything at home goes twice as fast.
export function Support({ cmd }: Props) {
  const {b} = cmd;
  if (!b.support || !b.hqs[0]) return null;
  return <div className="aw-support" aria-live="off" style={gauge(b.support/SETUP)} title="Tiếp tế, xây dựng, nâng cấp và sản xuất nhanh gấp đôi">
    <Rise size={15}/><span>Thời Gian Hỗ Trợ Triển Khai</span><em>×2</em><b>{Math.ceil(b.support)}s</b>
  </div>;
}

// The whole battlefield squeezed into a square, so it stays small.
export const RadarPanel = React.forwardRef<HTMLCanvasElement, Props & { alarm: boolean; menu: () => void; children: React.ReactNode }>(
  function RadarPanel({ cmd, alarm, menu, children }, ref) {
    return <div className="aw-radar">
      <div className={alarm ? 'aw-map aw-alarm' : 'aw-map'}>
        <canvas width={480} height={480} ref={ref} aria-label="Bản đồ nhỏ"/>
      </div>
      <div className="aw-radar-keys">
        <button className="aw-tile" aria-label="Menu" title="Menu" onClick={menu}><Menu/></button>
        <button className="aw-tile" aria-label="Về căn cứ" title="Về căn cứ" onClick={() => cmd.home()}><House/></button>
      </div>
      {children}
    </div>;
  });

// How long a finger rests on a squad before it can be carried away.
const LIFT = 250;
type Carried = { from: number; dx: number; dy: number; over: number | 'bin' | null };

// Four numbered slots. An empty one stores the troops at hand, a full one
// calls its squad. Its plus takes in more, and after a short press it can be
// carried onto another slot, to trade places, or into the bin. While one waits
// for more, a touch on another sends all of that one over.
export function Squads({ cmd }: Props) {
  const box = useRef<HTMLDivElement>(null), bin = useRef<HTMLDivElement>(null);
  const press = useRef<{ i: number; id: number; x: number; y: number; since: number; timer: number; up: boolean; lift: () => void } | null>(null);
  // The click that follows a carried squad does not call it as well.
  const spent = useRef(false);
  const [held,setHeld] = useState<Carried | null>(null), [traded,setTraded] = useState({ n:0, slots:[] as number[] });
  const carried = held && cmd.groups[held.from].length ? held : null;
  useEffect(() => () => { if (press.current) window.clearTimeout(press.current.timer); },[]);

  const down = (e: React.PointerEvent<HTMLButtonElement>, i: number) => {
    spent.current = false;
    if (press.current || e.button || !cmd.groups[i].length) return;
    const el = e.currentTarget, id = e.pointerId;
    const lift = () => {
      if (!press.current || press.current.up) return;
      press.current.up = spent.current = true;
      try { el.setPointerCapture(id); } catch { /* The finger is already gone. */ }
      setHeld({ from:i, dx:0, dy:0, over:null });
    };
    press.current = { i, id, x:e.clientX, y:e.clientY, since:e.timeStamp, timer:window.setTimeout(lift,LIFT), up:false, lift };
  };
  // What lies under the finger: another slot, the bin or nothing.
  const under = (x: number, y: number, from: number): Carried['over'] => {
    const can = bin.current?.getBoundingClientRect();
    if (can && Math.hypot(x-can.left-can.width/2,y-can.top-can.height/2) < can.width*.5+16) return 'bin';
    const i = [...box.current!.querySelectorAll<HTMLElement>('[data-slot]')].findIndex(el => {
      const r = el.getBoundingClientRect();
      return x > r.left-7 && x < r.right+7 && y > r.top-3 && y < r.bottom+3;
    });
    return i < 0 || i === from ? null : i;
  };
  const move = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX-p.x, dy = e.clientY-p.y;
    // The clock of the finger counts, also when a busy frame holds up the timer.
    if (!p.up && e.timeStamp-p.since >= LIFT) { window.clearTimeout(p.timer); p.lift(); }
    if (p.up) setHeld({ from:p.i, dx, dy, over:under(e.clientX,e.clientY,p.i) });
    else if (Math.hypot(dx,dy) > 12) { window.clearTimeout(p.timer); press.current = null; }
  };
  const up = (e: React.PointerEvent, dropped: boolean) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    window.clearTimeout(p.timer);
    press.current = null;
    setHeld(null);
    if (!p.up || !dropped || !cmd.groups[p.i].length) return;
    const over = under(e.clientX,e.clientY,p.i);
    if (over === 'bin') cmd.dropGroup(p.i);
    else if (over != null) {
      cmd.swapGroups(p.i,over);
      setTraded(t => ({ n:t.n+1, slots:[p.i,over] }));
    }
  };

  return <div className="aw-squads" role="group" aria-label="Nhóm quân" ref={box} data-carry={carried ? '' : undefined} onContextMenu={e => e.preventDefault()}>
    {cmd.groups.map((group,i) => {
      const lead = figurehead(group), on = cmd.army && !!lead && group.length === cmd.selected.length && group.every(a => cmd.selected.includes(a));
      const mine = carried?.from === i, aimed = carried?.over === i, wait = cmd.filling === i, joins = cmd.filling != null && !wait && !!lead;
      const Way = i > (cmd.filling ?? 0) ? ArrowUp : ArrowDown;
      return <div key={i} data-slot data-wait={wait || undefined} data-joins={joins || undefined} data-aimed={aimed || undefined} data-held={mine || undefined} data-gone={mine && carried.over === 'bin' || undefined}>
        <button key={traded.slots.includes(i) ? traded.n : 0} className="aw-tile" data-landed={traded.slots.includes(i) || undefined} data-empty={!lead || undefined} aria-pressed={on}
          style={mine ? { translate:`${carried.dx}px ${carried.dy}px` } : undefined}
          aria-label={joins ? `Gộp cả nhóm ${i+1} vào nhóm ${cmd.filling!+1}` : lead ? `Nhóm ${i+1}, ${group.length} đơn vị. Chạm để chọn, chạm lần nữa để tới nơi` : 'Lưu quân đang chọn vào nhóm ' + (i+1)}
          onPointerDown={e => down(e,i)} onPointerMove={move} onPointerUp={e => up(e,true)} onPointerCancel={e => up(e,false)}
          onClick={() => { if (spent.current) spent.current = false; else cmd.callGroup(i); }}>
          <i>{i+1}</i>
          {lead && <><Portrait kind={lead.kind} faction={lead.faction}/><b key={group.length}>{group.length}</b></>}
          {!lead && cmd.army && cmd.filling == null && <Plus/>}
        </button>
        {joins && <button className="aw-keep" data-up={i > cmd.filling! || undefined} aria-label={`Gộp cả nhóm ${i+1} vào nhóm ${cmd.filling!+1}`} onClick={() => cmd.callGroup(i)}><Way/></button>}
        {lead && !mine && !joins && <button className="aw-keep" aria-pressed={wait} title="Thêm đơn vị vào nhóm"
          aria-label={wait ? `Hủy thêm đơn vị vào nhóm ${i+1}` : `Thêm đơn vị vào nhóm ${i+1}`} onClick={() => cmd.expandGroup(i)}><Plus/></button>}
      </div>;
    })}
    {carried && <div className="aw-bin" ref={bin} data-open={carried.over === 'bin' || undefined} aria-hidden="true"><Bin/><small>{carried.over === 'bin' ? 'Thả để xóa' : 'Xóa nhóm'}</small></div>}
  </div>;
}

// Opens the list of troops, and shows how the orders are coming along.
function Train({ cmd }: Props) {
  const orders = cmd.orders, first = orders[0], kind = first?.queue[0];
  const total = orders.reduce((n,a) => n+a.queue.length,0);
  return <button className="aw-tile aw-train" data-busy={!!first || undefined} aria-pressed={cmd.menu === 'train'} title="Đào tạo"
    aria-label={first ? `Đào tạo, ${total} quân đang chờ` : 'Đào tạo'} onClick={() => cmd.toggle('train')}>
    <Enlist/><span className="aw-name">Đào tạo</span>
    {first && kind && <>
      <b>{total}</b><small className="aw-work">{brief(productionLeft(first))}</small>
      <progress className="aw-work" max={SPECS[kind].seconds} value={Math.min(first.production,SPECS[kind].seconds)}/>
    </>}
  </button>;
}

const shelves = [
  { name: 'Kinh tế và nhà quân', icon: Factory, kinds: ['power','yard','barracks','factory','special','airfield'] },
  { name: 'Hải quân', icon: Anchor, kinds: ['shipyard','bastion'] },
  { name: 'Phòng thủ', icon: ShieldHalf, kinds: ['tower','bunker','sam'] },
  { name: 'Siêu vũ khí', icon: Radiation, kinds: ['super'] },
] as const satisfies readonly { name: string; icon: unknown; kinds: readonly Base[] }[];

// Turns a full sentence into the two or three characters that fit a card.
const short = (error: string) => /^Cần HQ/.test(error) ? error.slice(4) : /QS trống/.test(error) ? error.slice(4,-6) : '';

// Cards in full rows. Whatever does not fit is one flick further down, never
// half a card at the edge.
function Shelf({ count, children }: { count: number; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null), [more,setMore] = useState(false);
  const look = () => { const el = box.current; if (el) setMore(el.scrollHeight-el.scrollTop-el.clientHeight > 12); };
  useLayoutEffect(() => {
    const watch = new ResizeObserver(look);
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);
  useLayoutEffect(look,[count]);
  return <div className="aw-shelf" style={{ '--n': Math.max(count,1) } as React.CSSProperties}>
    <div className="aw-cards" ref={box} onScroll={look}>{children}</div>
    {more && <button className="aw-more" aria-label="Xem thêm" onClick={() => box.current?.scrollBy({ top:box.current.clientHeight, behavior:'smooth' })}><ChevronsDown/></button>}
  </div>;
}

function BuildTray({ cmd }: Props) {
  const {b} = cmd, faction = b.factions[0], level = b.hqs[0]?.tier ?? 1;
  // Ships only make sense where there is a coast.
  const open = shelves.filter(s => b.field.sea || s.name !== 'Hải quân');
  const [at,setTab] = useState(cmd.buildTab), tab = Math.min(at,open.length-1);
  return <section className="aw-tray" aria-label="Xây dựng">
    <nav>{open.map(({name,icon:Icon},i) => <button key={name} aria-label={name} title={name} aria-pressed={tab === i}
      onClick={() => { setTab(i); cmd.buildTab = i; }}><Icon/></button>)}</nav>
    <Shelf key={tab} count={open[tab].kinds.length}>
      {open[tab].kinds.map(k => {
        const {cost} = SPECS[k], limit = limitOf(k,level), lock = b.buildError(0,k), have = b.count(0,k), name = nameOf(k,faction), draw = drawOf(k);
        const poor = b.armies[0].cash < cost, dim = k !== 'power' && b.lacks(0,draw) > 0, full = have >= limit, open = Number.isFinite(limit);
        // The level of the headquarters that allows for one more.
        const next = full ? (limitsOf(k) ?? []).findIndex(n => n > have)+1 : 0, wants = Math.max(next,SPECS[k].hq > level ? SPECS[k].hq : 0);
        // Nobody needs to know the limit of what has to wait for a better one.
        const tally = wants ? have || '' : have+'/'+(open ? limit : '∞');
        return <button key={k} className="aw-card" aria-disabled={!!lock} title={lock || name}
          aria-label={`${name}, ${cost} tiếp tế, ${k === 'power' ? `phát ${b.blueprint(k).power} điện` : `cần ${draw} điện`}, đã xây ${have}${wants ? '' : open ? ' trên ' + limit : ', không giới hạn'}. ${lock}`}
          onClick={() => { if (lock) { b.notify(lock); cmd.refresh(); } else cmd.plan(k); }}>
          {tally !== '' && <span className="aw-count" data-full={full || undefined}>{tally}</span>}
          <Portrait kind={k} faction={faction} bare/>
          {wants > 0 ? <span className="aw-lock"><Lock/>HQ {wants}</span> : !full && short(lock) && <span className="aw-lock"><Lock/>{short(lock)}</span>}
          <b>{name}</b>
          <span className="aw-price"><span data-poor={poor || undefined}><Ingot size={14}/>{cost}</span>
            {k === 'power' ? <span data-gain><Bolt size={14}/>+{b.blueprint(k).power}</span> : draw > 0 && <span data-poor={dim || undefined}><Bolt size={14}/>{draw}</span>}
            <span className="aw-secs aw-work"><Dial size={14}/>{brief(Math.round(b.buildTime(0,k)))}</span></span>
        </button>;
      })}
    </Shelf>
  </section>;
}

// What the next level of a building is good for: one line for what only this
// one brings, and one that is the same for all of them.
function Gains({ cmd, a }: Props & { a: Actor }) {
  const kind = ROSTER[cmd.b.factions[0]].find(k => SPECS[k].producer === a.kind && SPECS[k].tier === a.tier+1);
  return <span className="aw-yield">
    {a.kind === 'hq' ? <span><i title="Thu nhập mỗi phút"><TrendingUp/><b>+{hqIncome(a.spec,a.tier+1)-hqIncome(a.spec,a.tier)}</b></i>
      <i title="Quân số tối đa"><Force size={14}/><b>+{HQ_CAP[a.tier]-HQ_CAP[a.tier-1]}</b></i>
      <i title="Điện dự trữ"><Bolt size={14}/><b>+{HQ_RESERVE[a.tier]-HQ_RESERVE[a.tier-1]}</b></i></span> :
      <span>{kind && <><i title="Mở khóa">{SPECS[kind].short.length > 10 ? <LockOpen/> : 'Mở khóa'}</i><i title={SPECS[kind].name}><Portrait kind={kind} faction={a.faction} bare/><b>{SPECS[kind].short}</b></i></>}</span>}
    {a.kind === 'airfield' && !baysOf(a.tier) ? <span><i><PlaneLanding/>Chỗ đỗ</i><b>+{baysOf(a.tier+1)} tiêm kích</b></span> : null}
    <span><i><ShieldPlus/>Máu, giáp</i><b>+{STURDY*100}%</b></span>
  </span>;
}

// Every building that can go up a level, without a trip back to the base.
function UpgradeTray({ cmd }: Props) {
  const {b} = cmd, now = cmd.upgrades;
  // Cards keep the place they had when the list was opened, whatever the
  // cash does meanwhile. Nothing slides away from under a finger.
  const [seats] = useState(() => new Map<number,number>());
  for (const a of now) if (!seats.has(a.id)) seats.set(a.id,seats.size);
  const list = now.sort((a,b) => seats.get(a.id)!-seats.get(b.id)!);
  return <section className="aw-tray aw-uplifts" aria-label="Nâng cấp nhanh">
    <Shelf count={list.length}>
      {!list.length && <p>Mọi công trình đã đạt cấp cao nhất</p>}
      {list.map(a => {
        const [cost,seconds] = upgradeOf(a)!, lock = b.upgradeError(a), busy = a.upgrading > 0, more = drawOf(a.kind,a.tier+1)-drawOf(a.kind,a.tier);
        const poor = b.armies[0].cash < cost, dim = more > 0 && b.lacks(0,more) > 0, lean = lock === 'Thiếu tiếp tế' || lock === 'Thiếu điện';
        const state = busy ? 'busy' : !lock ? 'ready' : lean ? 'poor' : 'shut';
        return <button key={a.id} className="aw-lift" data-state={state} aria-disabled={!busy && !!lock}
          aria-label={busy ? `${a.spec.name} đang nâng lên cấp ${a.tier+1}, còn ${Math.ceil(a.upgrading)} giây` :
            `Nâng ${a.spec.name} từ cấp ${a.tier} lên cấp ${a.tier+1}, ${cost} tiếp tế${more ? `, thêm ${more} điện` : ''}, ${Math.ceil(seconds)} giây. ${lock}`}
          onClick={() => {
            if (busy) cmd.look(a); else b.notify(b.upgrade(a) || 'Đang nâng cấp ' + a.spec.name);
            cmd.refresh();
          }}>
          <span className="aw-lift-head"><Portrait kind={a.kind} faction={a.faction} bare/><span>
            <b>{a.spec.name}</b>
            <span className="aw-step">Cấp<i>{a.tier}</i><svg viewBox="0 0 30 16" aria-hidden="true"><path d="m3 2 6 6-6 6M12 2l6 6-6 6M21 2l6 6-6 6"/></svg><em>{a.tier+1}</em></span>
          </span></span>
          <Gains cmd={cmd} a={a}/>
          <span className="aw-lift-foot">
            {busy ? <><progress className="aw-gold aw-work" max={seconds} value={seconds-a.upgrading}/><span className="aw-work"><Dial/>Còn {brief(a.upgrading)}</span></> :
              state === 'shut' ? <span><Lock/>{lock}</span> :
              <><span data-poor={poor || undefined}><Ingot size={14}/>{cost}</span>{more > 0 && <span data-poor={dim || undefined}><Bolt size={14}/>+{more}</span>}<span className="aw-work"><Dial/>{brief(seconds)}</span></>}
          </span>
        </button>;
      })}
    </Shelf>
  </section>;
}

// Every kind of troop some workshop can turn out. An order goes to the one
// that will have it done first.
function TrainTray({ cmd }: Props) {
  const {b} = cmd, list = cmd.trainees, faction = b.factions[0], lines = cmd.orders, {silo} = cmd;
  const loading = !!silo && silo.armed && silo.cooldown > 0, bar = silo ? b.armError(silo) : '', title = WARHEAD.name[faction];
  return <section className="aw-tray aw-muster" aria-label="Đào tạo">
    {(lines.length > 0 || loading) && <div className="aw-lines">{lines.map(a => {
      const k = a.queue[0], {seconds} = SPECS[k];
      return <button key={a.id} className="aw-job" data-paused={a.upgrading > 0 || a.dark || undefined} aria-label={`Tới ${a.spec.name}, đang đào tạo ${SPECS[k].name}, ${a.queue.length} quân trong hàng`}
        onClick={() => { cmd.select([a]); cmd.look(a); }}>
        <Portrait kind={k} faction={a.faction}/><b>{a.queue.length}</b><small className="aw-work">{brief(productionLeft(a))}</small>
        <progress className="aw-gold aw-work" max={seconds} value={Math.min(a.production,seconds)}/>
      </button>;
    })}
      {loading && <button aria-label={`Tới ${silo.spec.name}, đang nạp ${title}`} onClick={() => { cmd.select([silo]); cmd.look(silo); }}>
        <Round faction={faction}/><b>1</b><small>{brief(silo.cooldown)}</small>
        <progress className="aw-gold" max={silo.spec.cycle} value={silo.spec.cycle-silo.cooldown}/>
      </button>}</div>}
    <Shelf count={list.length+Number(!!silo)}>
      {!list.length && !silo && <p>Hãy xây nhà sản xuất quân trước</p>}
      {list.map(k => {
        const s = SPECS[k], shop = cmd.workshopFor(k), lock = shop ? b.trainError(0,k,shop) : 'Cần nhà sản xuất';
        const queued = lines.reduce((n,a) => n+a.queue.filter(q => q === k).length,0);
        const poor = lock === 'Thiếu tiếp tế', crowded = lock === 'Không đủ quân số', dark = lock === 'Thiếu điện', bays = /chỗ đỗ/.test(lock);
        return <div className="aw-seat" key={k}>
          <button className="aw-card" aria-disabled={!!lock} title={`${s.name} · ${s.role}`}
            aria-label={`Đào tạo ${s.name}, ${s.role}, ${s.cost} tiếp tế, ${s.qs} QS. ${lock}`} onClick={() => cmd.enlist(k)}>
            <Portrait kind={k} faction={faction} bare/>
            {lock && !poor && !crowded && <span className="aw-lock">{dark ? <><Bolt size={13}/>{lock}</> : bays ? 'Hết chỗ đỗ' : /^Đã/.test(lock) ? lock : <Hourglass/>}</span>}
            <b>{s.short}</b>
            <span className="aw-price"><span data-poor={poor || undefined}><Ingot size={13}/>{s.cost}</span><span data-poor={crowded || undefined}><Force size={13}/>{s.qs}</span></span>
          </button>
          {queued > 0 && <button className="aw-minus" aria-label={`Hủy 1 ${s.name}, đang chờ ${queued}`} onClick={() => cmd.dismiss(k)}><Minus/>x{queued}</button>}
        </div>;
      })}
      {silo && <div className="aw-seat">
        <button className="aw-card aw-warhead" aria-disabled={!!bar} title={title}
          aria-label={`Nạp ${title}, ${WARHEAD.cost} tiếp tế, ${WARHEAD.qs} QS. ${bar}`} onClick={() => cmd.arm()}>
          <Round faction={faction} bare/>
          {silo.armed && !loading && <span className="aw-lock">{silo.cast ? 'Đang phóng' : 'Sẵn sàng'}</span>}
          <b>{title}</b>
          <span className="aw-price"><span data-poor={bar === 'Thiếu tiếp tế' || undefined}><Ingot size={13}/>{WARHEAD.cost}</span><span data-poor={bar === 'Không đủ quân số' || undefined}><Force size={13}/>{WARHEAD.qs}</span></span>
        </button>
        {loading && <button className="aw-minus" aria-label={`Hủy nạp ${title}, hoàn ${WARHEAD.cost} tiếp tế và ${WARHEAD.qs} QS`} onClick={() => cmd.unload()}><Minus/>x1</button>}
      </div>}
    </Shelf>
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
      const left = Math.round(clamp(x-w/2,8,Math.max(8,width-w-8)));
      el.style.setProperty('--at',left+(el.querySelector<HTMLElement>('.aw-barrack')?.offsetLeft ?? 0)+'px');
      el.style.transform = `translate(${left}px,${Math.round(clamp(y-mid,top,Math.max(top,height-h-bottom)))}px)`;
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

// The shot of a superweapon is ordered like a unit.
function WarheadTile({ cmd, a }: Props & { a: Actor }) {
  const lock = cmd.b.armError(a), poor = lock === 'Thiếu tiếp tế', crowded = lock === 'Không đủ quân số', name = WARHEAD.name[a.faction];
  return <button className="aw-unit aw-warhead" aria-disabled={!!lock} title={name}
    aria-label={`Nạp ${name}, ${WARHEAD.cost} tiếp tế, ${WARHEAD.qs} QS. ${lock}`} onClick={() => cmd.arm()}>
    <Round faction={a.faction} bare/>
    <span className="aw-price" data-poor={poor || undefined}><Ingot size={12}/>{WARHEAD.cost}</span>
    <span className="aw-price" data-poor={crowded || undefined}><Force size={12}/>{WARHEAD.qs}</span>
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
  const more = job ? drawOf(a.kind,a.tier+1)-drawOf(a.kind,a.tier) : 0, supply = supplyOf(a), draw = demandOf(a);
  const poor = !!job && b.armies[0].cash < job[0], blocked = done && !!b.upgradeError(a);
  const silo = a.kind === 'super' && done;
  return <div className="aw-around" ref={pin} style={{
    '--hole-w': clamp(2*s.radius*v.scale,76,Math.min(210,v.width-150))+'px', '--hole-h': clamp((2*s.radius*SIN+s.height*COS)*v.scale*.86,64,150)+'px',
  } as React.CSSProperties}>
    <div className="aw-plate">
      <strong>{s.name}{s.upgrades && <b>LVL {a.tier}</b>}</strong>
      <progress className="aw-life" aria-label="Máu" max={s.hp} value={a.hp}/>
      {a.build > 0 ? <progress className="aw-gold aw-work" aria-label="Tiến độ" max={a.buildTime} value={a.buildTime-a.build}/> :
        a.upgrading > 0 && job && <progress className="aw-gold aw-work" aria-label="Tiến độ" max={job[1]} value={job[1]-a.upgrading}/>}
      {a.kind === 'hq' && done && <small><Ingot size={12}/>+{hqIncome(s,a.tier)}<Force size={12}/>{b.cap(0)}<Bolt size={12}/>+{supply}</small>}
      {a.dark ? <small className="aw-dark"><Bolt size={12}/>Thiếu điện</small> : a.kind === 'power' ? <small><Bolt size={12}/>+{s.power}</small> : draw > 0 && done && !a.upgrading && <small><Bolt size={12}/>{draw}</small>}
      {(a.build > 0 || a.upgrading > 0) && <small className="aw-work">{brief(a.build || a.upgrading)}</small>}
      {a.armed && a.cooldown > 0 && !a.side && <div className="aw-queue"><button aria-label={`Hủy nạp ${WARHEAD.name[a.faction]}, hoàn ${WARHEAD.cost} tiếp tế và ${WARHEAD.qs} QS`}
        onClick={() => cmd.unload(a)}>
        <Round faction={a.faction}/><X/><progress className="aw-gold" max={s.cycle} value={s.cycle-a.cooldown}/></button><small>{brief(a.cooldown)}</small></div>}
      {a.queue.length > 0 && <div className="aw-queue" data-paused={a.upgrading > 0 || undefined}>{[...new Set(a.queue)].map((k,i) => {
        // One picture for each kind. The cross takes back the last one ordered.
        const n = a.queue.filter(q => q === k).length;
        return <button key={k} aria-label={`Hủy 1 ${SPECS[k].name}, đang chờ ${n}`} onClick={() => { b.cancel(a,a.queue.lastIndexOf(k)); cmd.refresh(); }}>
          <Portrait kind={k} faction={a.faction}/><X/>{n > 1 && <b>x{n}</b>}
          {!i && <progress className="aw-gold aw-work" max={SPECS[k].seconds} value={Math.min(a.production,SPECS[k].seconds)}/>}
        </button>;
      })}</div>}
    </div>
    <div className="aw-side">
      {done && <button className="aw-tile" data-tone="wrench" disabled={a.hp >= s.hp || a.repairing || !!wait || b.armies[0].cash < REPAIR_COST}
        aria-label="Sửa chữa" onClick={() => say(b.repair(a),'Đang sửa chữa')}>
        <Wrench/>{a.repairing ? <small>…</small> : wait > 0 ? <small>{brief(wait)}</small> :
          a.hp < s.hp && <small><Ingot size={11}/>{Math.ceil((s.hp-a.hp)*REPAIR_COST)}</small>}</button>}
      {done && job && !a.upgrading && <button className="aw-tile" data-tone="rise" aria-disabled={blocked}
        aria-label={`Nâng lên cấp ${a.tier+1}, ${job[0]} tiếp tế${more ? `, thêm ${more} điện` : ''}`} onClick={() => say(b.upgrade(a),'Đang nâng cấp ' + s.name)}>
        <Rise/>{needHQ ? <small><Lock/>HQ {requiredHQ(a)}</small> : <small data-poor={poor || undefined}><Ingot size={11}/>{job[0]}</small>}
        {!needHQ && more > 0 && <small className="aw-more-power" data-poor={b.lacks(0,more) > 0 || undefined}><Bolt size={11}/>+{more}</small>}</button>}
    </div>
    <div className="aw-hole"/>
    <div className="aw-side">
      {a.kind !== 'hq' && !b.task?.marks.includes(a) && <button className="aw-tile" data-tone="raze" aria-pressed={sure} aria-label={sure ? 'Xác nhận phá dỡ' : 'Phá dỡ'}
        onClick={() => sure ? cmd.demolish(a) : ask()}>
        {sure ? <Check/> : <Dozer/>}{sure && <small><Ingot size={11}/>+{b.salvage(a)}</small>}</button>}
      {done && s.production > 0 && <button className="aw-tile" data-tone="rally" aria-label="Đặt điểm tập kết" onClick={() => cmd.setMode('rally')}><Rally/></button>}
      {done && a.kind === 'hq' && <button className="aw-tile" data-tone="rally" aria-label="Đặt điểm tập kết cho mọi nhà" onClick={() => cmd.setMode('global')}><Rally/></button>}
    </div>
    {done && units.length > 0 && <div className="aw-barrack">{units.map(k => <UnitTile key={k} cmd={cmd} a={a} kind={k}/>)}</div>}
    {silo && !b.loading(a) && <div className="aw-barrack">{a.cast || loaded(a) ? <button className="aw-fire" disabled={!!a.cast} onClick={() => cmd.quickSkill(a)}>
      <Radiation/>{a.cast ? 'Đang phóng' : 'Khai hỏa'}</button> : <WarheadTile cmd={cmd} a={a}/>}</div>}
  </div>;
}

function Site({ cmd }: Props) {
  const {b, view:v} = cmd, {kind,spec,point} = cmd.placement!;
  const error = b.siteError(0,kind,point), idle = !error && kind !== 'power' && b.lacks(0,drawOf(kind)) > 0;
  const pin = usePin(cmd,() => {
    const p: Point = cmd.placement?.point ?? point;
    return { x:v.screenX(p.x), y:v.screenY(p.z+spec.radius)+10 };
  },() => 0);
  return <div className="aw-site" ref={pin}>
    <div>
      <button className="aw-round" data-tone="no" aria-label="Hủy" onClick={() => cmd.cancel()}><X/></button>
      <button className="aw-round" data-tone="yes" aria-label={`Xây ${spec.name}`} disabled={!!error} onClick={() => cmd.confirm()}><Check/></button>
    </div>
    {error ? <p>{error}</p> : idle && <p data-note>Thiếu điện • Đặt trước, đủ điện sẽ tự xây</p>}
  </div>;
}

function UnitCard({ cmd, a }: Props & { a: Actor }) {
  const s = a.spec, air = s.group === 4;
  return <div className="aw-unitcard" data-side={a.side}>
    <Portrait kind={a.kind} faction={a.faction} neutral={a.side === 2}/>
    <div>
      <strong title={s.name}>{shortOf(a.kind,a.faction)}{s.upgrades && <b>LVL {a.tier}</b>}</strong>
      <progress className="aw-life" aria-label="Máu" value={a.hp} max={s.hp}/>
      {air && <progress className="aw-cell" aria-label="Năng lượng" value={a.energy} max={JET_ENERGY}/>}
      <small>
        {s.damage > 0 && <span title="Hỏa lực"><Swords/>{s.damage < 100 ? s.damage.toLocaleString('vi-VN',{ maximumFractionDigits:1 }) : Math.round(s.damage)}</span>}
        <span title="Giáp"><Shield/>{Math.round(s.armor)}</span>
        {s.range > 0 && a.kind !== 'super' && <span title="Tầm bắn"><Crosshair/>{cellText(rangeOf(a))}</span>}
        {s.speed > 0 && <span title="Tốc độ"><Footprints/>{Math.round(s.speed*20)}</span>}
      </small>
    </div>
  </div>;
}

// Lets go of whatever is at hand. It always closes the bar at the bottom.
const Quit = ({ cmd, label }: Props & { label: string }) =>
  <button className="aw-quit" aria-label={label} title={label} onClick={() => cmd.cancel()}><X/><span>{label}</span></button>;

function Tactics({ cmd }: Props) {
  const {selected} = cmd, one = selected.length === 1;
  const ground = selected.filter(a => a.spec.group !== 4), gunners = selected.filter(a => a.noFire || canCease(a));
  const truck = selected.find(a => a.spec.launcher && !a.side), rising = !!truck && pending(truck);
  const kinds = [...LINEUP.kc,...LINEUP.ld,...CREW].filter(k => selected.some(a => a.kind === k)), aboard = cmd.ferries.reduce((n,a) => n+a.cargo.length,0);
  return <div className="aw-tactics">
    {one ? <UnitCard cmd={cmd} a={selected[0]}/> : <div className="aw-roll">{kinds.map(k => {
      const group = selected.filter(a => a.kind === k);
      return <button key={k} title={SPECS[k].name} aria-label={`Chỉ chọn ${group.length} ${SPECS[k].name}`} onClick={() => cmd.select(group)}>
        <Portrait kind={k} faction={group[0].faction}/><b>{group.length}</b></button>;
    })}</div>}
    <div className="aw-commands">
      {truck && <button data-tone="skill" className="aw-launch" disabled={truck.noFire || !charged(truck)} onClick={() => rising ? cmd.callOff(truck) : cmd.quickSkill(truck)}>
        <Silo faction={truck.faction}/><span>{rising ? 'Hủy phóng' : truck.cooldown ? 'Nạp ' + Math.ceil(truck.cooldown) + 's' : 'Phóng'}</span></button>}
      {!!ground.length && <button data-tone="hold" aria-pressed={cmd.under('hold')} onClick={() => cmd.stop('hold')}>
        <Shield/><span>Giữ vị trí</span></button>}
      <button data-tone="run" disabled={!gunners.length} aria-pressed={!!gunners.length && gunners.every(a => a.noFire)} onClick={() => cmd.toggleCease()}>
        <Ban/><span>Ngừng bắn</span></button>
      {!!ground.length && <button data-tone="hush" aria-pressed={cmd.under('silent')} onClick={() => cmd.stop('silent')}>
        <EyeOff/><span>Im lặng</span></button>}
      {cmd.patrollers.length > 0 && <button data-tone="tour" onClick={() => cmd.planRound()}>
        <RefreshCw/><span>Tuần tra</span></button>}
      {cmd.aloft.length > 0 && <button data-tone="dock" onClick={() => cmd.recall()}>
        <PlaneLanding/><span>Quay về xưởng</span></button>}
      {cmd.ferries.length > 0 && <button data-tone="lift" aria-label={aboard ? `Thả ${aboard} lính` : 'Đón tối đa 3 lính gần nhất'} onClick={() => cmd.ferry()}>
        {aboard ? <UserMinus/> : <UserPlus/>}<span>{aboard ? `Thả quân ×${aboard}` : 'Đón quân'}</span></button>}
      <Quit cmd={cmd} label="Bỏ chọn"/>
    </div>
  </div>;
}

// Lights up while the player marks spots. A second touch puts it out.
function Sapper({ cmd }: Props) {
  const {sappers} = cmd, on = cmd.mode === 'mine', carried = sappers.reduce((n,a) => n+a.mines,0), left = cmd.minesLeft;
  const {kind} = sappers[0], {name} = CHARGES[kind]!, label = on ? 'Hủy đặt ' + name : 'Đặt ' + name;
  return <button className="aw-mine" aria-pressed={on} disabled={!carried} onClick={() => cmd.toggleMines()} aria-label={`${label}. Còn ${left}`} title={label}>
    <ChargeIcon kind={kind} size={40}/><b>{left}</b>
  </button>;
}

function Aim({ cmd }: Props) {
  const foul = !!cmd.strike?.foul;
  return <div className="aw-tactics aw-aim">
    <strong data-foul={foul || undefined}><Zap/>{foul ? 'Trúng cả quân ta!' : skillName(cmd.caster!)}</strong>
    <button className="aw-fire" disabled={!cmd.aimPoint} onClick={() => cmd.activate()}><Crosshair/>{cmd.aimPoint ? 'Khai hỏa' : 'Chọn mục tiêu'}</button>
    <div className="aw-commands"><Quit cmd={cmd} label="Hủy"/></div>
  </div>;
}

// With nobody selected the whole force is one touch away, arm by arm.
const badges: Record<Arm, typeof Foot> = { foot:Foot, armor:Panzer, elite:Lancer, heli:Chopper, jet:Fighter, ship:Frigate };
export const ArmIcon = ({ arm, size }: { arm: Arm; size?: number }) => { const Icon = badges[arm]; return <Icon size={size}/>; };
const CALLS = ARMS.filter(s => s.groups.length);
// Held upright, an arm turns up once the player has had some of it, and then it
// keeps its place, so that nothing moves away from under a finger.
const met = new WeakMap<Commander, Set<Arm>>();
// How many there are without those on their rounds.
const Spared = ({ cmd }: Props) => <b className="aw-spared"><RefreshCwOff/>{cmd.selected.length}</b>;
function CallBar({ cmd }: Props) {
  const count = cmd.muster, {all} = count, {spares} = cmd, had = met.get(cmd) ?? new Set<Arm>();
  met.set(cmd,had);
  for (const {arm} of CALLS) if (count[arm]) had.add(arm);
  return <div className="aw-tactics aw-callbar" data-many={had.size > 3 || undefined} role="group" aria-label="Chọn nhanh">
    <button data-tone="all" disabled={!all} aria-label={`Chọn tất cả, ${all} quân`} onClick={e => cmd.all(undefined,e.timeStamp)}><Everyone/><span>Tất Cả</span>{spares === 'all' ? <Spared cmd={cmd}/> : <b>{all}</b>}</button>
    {CALLS.map(({arm,name}) => <button key={arm} data-tone={arm} data-new={!had.has(arm) || undefined} disabled={!count[arm]} aria-label={`Chọn ${name}, ${count[arm]} quân`} onClick={e => cmd.all(arm,e.timeStamp)}>
      <ArmIcon arm={arm}/><span>{name}</span>{spares === arm ? <Spared cmd={cmd}/> : count[arm] > 0 && <b>{count[arm]}</b>}</button>)}
    {cmd.gathers && <button data-tone="gather" aria-label="Đặt điểm tập kết cho toàn bộ đơn vị mới" onClick={() => cmd.setMode('global')}><Rally size={27}/><span>Tập Kết Toàn Bộ</span></button>}
  </div>;
}

// One tile for each fighter that waits on its stand. Tap those that should
// fly, then the place or the target.
function Hangar({ cmd }: Props) {
  const {jets} = cmd;
  if (!jets.length) return null;
  return <div className="aw-hangar" role="group" aria-label="Tiêm kích sẵn sàng">
    {jets.map((a,i) => <button key={a.id} className="aw-tile" aria-pressed={cmd.selected.includes(a)}
      aria-label={`${a.spec.name} ${i+1} sẵn sàng cất cánh`} title={a.spec.name} onClick={() => cmd.pickJet(a)}>
      <Portrait kind={a.kind} faction={a.faction}/><i>{i+1}</i>
    </button>)}
  </div>;
}

// Buildings on their way to the next level, wherever the camera is. A touch
// goes there.
// The way round the edge of an icon, from twelve o'clock on and back to it.
const RIM = 'M21 1.5H32.5A8 8 0 0 1 40.5 9.5V40.5A8 8 0 0 1 32.5 48.5H9.5A8 8 0 0 1 1.5 40.5V9.5A8 8 0 0 1 9.5 1.5Z';
export function Projects({ cmd }: Props) {
  const list = cmd.b.actors.filter(a => !a.side && alive(a) && a.upgrading > 0).sort((p,q) => p.upgrading-q.upgrading);
  if (!list.length) return null;
  return <div className="aw-projects" role="group" aria-label="Công trình đang nâng cấp">{list.slice(0,6).map(a => {
    const [,seconds] = upgradeOf(a)!, part = 1-a.upgrading/seconds;
    return <button key={a.id} data-dark={a.dark || undefined} aria-label={`${a.spec.name} đang nâng lên cấp ${a.tier+1}, còn ${Math.ceil(a.upgrading)} giây`} title={a.spec.name}
      onClick={() => cmd.look(a)}>
      <span><Portrait kind={a.kind} faction={a.faction} bare/></span>
      <svg className="aw-rim" viewBox="0 0 42 50" aria-hidden="true"><path d={RIM}/><path d={RIM} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1-part}/></svg>
      <b className="aw-work">{a.dark ? <Bolt size={13}/> : <i>{a.tier+1}</i>}{brief(a.upgrading)}</b>
    </button>;
  })}{list.length > 6 && <em>+{list.length-6}</em>}</div>;
}

export function Controls({ cmd }: Props) {
  const {b,mode} = cmd, own = cmd.base && !cmd.inspection ? cmd.base : null;
  const total = cmd.muster.all, aiming = mode === 'skill' && cmd.caster, busy = !!cmd.placement || !!mode && mode !== 'mine';
  return <>
    {own && !busy && !cmd.menu && <Around key={own.id} cmd={cmd} a={own}/>}
    {cmd.placement && <Site key={cmd.placement.kind} cmd={cmd}/>}
    {cmd.menu === 'build' ? <BuildTray cmd={cmd}/> : cmd.menu === 'train' ? <TrainTray cmd={cmd}/> : cmd.menu && <UpgradeTray cmd={cmd}/>}
    {!cmd.menu && !cmd.placement && (aiming ? <Aim cmd={cmd}/> : cmd.inspection ? <div className="aw-tactics"><UnitCard cmd={cmd} a={cmd.inspection}/><div className="aw-commands"><Quit cmd={cmd} label="Đóng"/></div></div> :
      busy ? <div className="aw-tactics"><div className="aw-commands"><Quit cmd={cmd} label="Hủy"/></div></div> : cmd.army && !cmd.barStays ? <Tactics cmd={cmd}/> : (!cmd.selected.length || cmd.barStays) && !mode && <CallBar cmd={cmd}/>)}
    {!cmd.placement && !cmd.menu && <div className="aw-flank">
      <Hangar cmd={cmd}/>
      {cmd.army && cmd.sappers.length > 0 && <Sapper cmd={cmd}/>}
    </div>}
    {b.hqs[0] && <div className="aw-corner">
      <Train cmd={cmd}/>
      <button className="aw-tile aw-uplift" aria-label="Nâng cấp nhanh" title="Nâng cấp nhanh" aria-pressed={cmd.menu === 'upgrade'}
        data-ready={cmd.upgrades.some(a => !b.upgradeError(a)) || undefined} onClick={() => cmd.toggle('upgrade')}><Uplift/><span className="aw-name">Nâng cấp</span></button>
      <button className="aw-tile aw-crane" aria-label="Xây dựng" aria-pressed={cmd.menu === 'build'} onClick={() => cmd.toggle('build')}><Crane/><span className="aw-name">Xây dựng</span></button>
    </div>}
    <div className="aw-tools-right">
      <button className="aw-tile" aria-label="Chọn toàn quân" title="Chọn toàn quân" onClick={e => cmd.all(undefined,e.timeStamp)}><Users/><span className="aw-name">Tất Cả</span>{cmd.spares === 'all' ? <Spared cmd={cmd}/> : total > 0 && <b>{total}</b>}</button>
      <button className="aw-tile" aria-label="Khoanh vùng chọn" title="Khoanh vùng" aria-pressed={mode === 'box'} onClick={() => cmd.setMode('box')}><Scan/><span className="aw-name">Khoanh vùng</span></button>
    </div>
  </>;
}
