import React from 'react';
import {
  ArrowUpCircle, Building2, Check, Crosshair, Factory, Flag, Fuel, Hammer,
  Hand, Landmark, Package, PlaneLanding, Radar, Scan, Shield, Tent, Undo2, Users, Wrench, X, Zap,
} from 'lucide-react';
import { BUILDINGS, SPECS, TROOPS, UPGRADE, type Base, type Kind, type Unit } from './arsenal';
import { ready, type Actor } from './battle';
import type { Commander } from './commander';

const icons = { hq: Landmark, tower: Radar, barracks: Tent, mine: Fuel, factory: Factory, airfield: PlaneLanding };
const profiles: Record<Unit, string> = {
  rifle: 'M16 10a4 4 0 1 1 8 0v3h-8zm-3 5h11l4 4h6v-2h11v3h-8v3H25l-3-2v6l5 6-2 5-7-8-4 8H9l5-12v-6h-4z',
  rpg: 'M15 9a4 4 0 1 1 8 0v3h-8zM3 13h29l4-2 10 4-10 4-4-2H3zm11 5h10l2 5 6-4 2 4-10 6-3-2 7 11h-6l-5-7-3 7H8l6-13z',
  scout: 'M4 19h7l5-7h11l6 7 9 2 2 7H3zm5 10a5 5 0 1 0 10 0zm20 0a5 5 0 1 0 10 0zM18 8h16v2H18z',
  tank: 'M3 24h40l-5 8H9zM5 19l6-4h19l6 3 8 1v4H4zm7-5 4-6h11l4 3h16v3zm5-7V5h6v2z',
  guns: 'M3 25h39l-5 7H9zM4 18l5-5h16l8 6h8v5H4zm17-6L43 3l2 3-21 10zM8 8h9v4H8z',
  aa: 'M4 24h40l-6 8H10zm2-5h6l4-6h11l6 6h9v4H6zM20 12 36 1l2 2-14 11zm8 1L44 3l2 3-16 10zM8 6h9v5H8z',
  heli: 'M3 12l5 5 10 1 5-5h10l9 5 4 6-6 3H21l-6-6-12-1zM8 8h36v2H28v3h-4v-3H8zm15 19h3v3h10v-3h3v3h5v2H16v-2h7zM1 10h3v12H1z',
  drone: 'M22 4h4l3 10 16 7v4l-16-2v5l6 5v3l-11-2-11 2v-3l6-5v-5L3 25v-4l16-7z',
};

export function Insignia({ kind }: { kind: Kind }) {
  if (kind in icons) {
    const Icon = icons[kind as Base];
    return <Icon size={24} strokeWidth={1.8} />;
  }
  return <svg aria-hidden="true" viewBox="0 0 48 40" fill="currentColor" width="32" height="26"><path d={profiles[kind as Unit]} /></svg>;
}

function Cost({ amount }: { amount: number }) {
  return <span className="aw-cost"><Package size={12} />{amount}</span>;
}

function Catalog({ cmd }: { cmd: Commander }) {
  const { b } = cmd;
  const build = cmd.menu === 'build';
  const kinds = build ? BUILDINGS.slice(1) : TROOPS;
  return <section className="aw-catalog aw-panel" aria-label={build ? 'Xây dựng' : 'Sản xuất quân'}>
    <div className="aw-row">
      <h3>{build ? 'Xây dựng' : 'Điều động quân'}</h3>
      <span>{build ? 'Chọn công trình rồi đặt trên bản đồ' : 'Chạm để thêm vào hàng chờ'}</span>
      <button aria-label="Đóng" onClick={() => cmd.cancel()}><X size={20} /></button>
    </div>
    <div className="aw-grid">
      {kinds.map(k => {
        const spec = SPECS[k];
        const owned = b.count(0, k);
        const locked = spec.producer && !b.actors.some(a => !a.side && ready(a) && a.kind === spec.producer);
        const full = build && owned >= spec.limit!;
        const queued = b.actors.reduce((n, a) => n + (a.side ? 0 : a.queue.filter(job => job === k).length), 0);
        return <button className="aw-card" key={k} data-locked={locked || full || undefined}
          onClick={() => build ? cmd.plan(k as Base) : cmd.train(k as Unit)}
          disabled={!!full || (build && b.armies[0].cash < spec.cost)}>
          <span className="aw-unit"><Insignia kind={k} /><b>{spec.name}</b></span>
          <small>{locked ? 'Cần ' + SPECS[spec.producer!].name : spec.role}</small>
          <span className="aw-meta"><Cost amount={spec.cost} />{spec.seconds}s
            <strong>{build ? owned + '/' + spec.limit : queued ? '+' + queued + ' chờ' : '×' + owned}</strong>
          </span>
        </button>;
      })}
    </div>
  </section>;
}

function BaseActions({ a, cmd }: { a: Actor; cmd: Commander }) {
  const { b } = cmd;
  const options = TROOPS.filter(k => SPECS[k].producer === a.kind);
  const job = a.queue[0];
  const action = (result: string, done: string) => { b.notify(result || done); cmd.refresh(); };
  return <>
    <div className="aw-overline aw-panel">
      <strong>{a.spec.name}</strong>
      <span>{Math.ceil(a.hp)} / {a.spec.hp} HP</span>
      {a.build > 0 ? <b>Còn {Math.ceil(a.build)}s</b> : job ?
        <><b>{SPECS[job].name} • {Math.ceil(SPECS[job].seconds - a.production)}s • {a.queue.length}/5</b>
          <button onClick={() => { b.cancel(a); cmd.refresh(); }} aria-label="Hủy đơn cuối và hoàn tiếp tế"><Undo2 size={16} />Hủy cuối</button></> :
        <span>{a.kind === 'hq' && b.armies[0].level ? 'Hỏa lực +15%' : a.spec.role}</span>}
    </div>
    <div className="aw-strip aw-panel">
      {ready(a) && options.map(k => <button key={k} className="aw-train" onClick={() => cmd.train(k, a)}>
        <Insignia kind={k} /><span>{SPECS[k].name}</span><Cost amount={SPECS[k].cost} />
      </button>)}
      {ready(a) && !!options.length && <button aria-pressed={cmd.mode === 'rally'} onClick={() => cmd.setMode('rally')}><Flag />Tập kết</button>}
      {a.kind === 'hq' && !b.armies[0].level && <button className="aw-wide" onClick={() => action(b.upgrade(0), 'Hỏa lực +15% • Quân số +6')}>
        <ArrowUpCircle /><span>+15% sát thương · +6 chỗ</span><Cost amount={UPGRADE} /></button>}
      {ready(a) && a.hp < a.spec.hp && <button onClick={() => action(b.repair(a), 'Đã sửa chữa')}>
        <Wrench /><span>Sửa chữa</span><Cost amount={Math.ceil((a.spec.hp - a.hp) * .16)} /></button>}
      {!options.length && <button onClick={() => cmd.setMenu('build')}><Hammer />Xây dựng</button>}
      {!options.length && <button onClick={() => cmd.setMenu('train')}><Users />Gọi quân</button>}
      <button aria-label="Bỏ chọn" onClick={() => cmd.cancel()}><X />Đóng</button>
    </div>
  </>;
}

function Squad({ cmd }: { cmd: Commander }) {
  const { selected } = cmd;
  const group = selected.length > 1;
  const a = selected[0];
  const types = TROOPS.filter(k => selected.some(unit => unit.kind === k));
  return <>
    <div className="aw-overline aw-panel">
      <strong>{group ? selected.length + ' quân' : a.spec.name}</strong>
      {group ? types.map(k => <button key={k} title={SPECS[k].name}
        onClick={() => cmd.select(selected.filter(a => a.kind === k))}>
        <Insignia kind={k} />{selected.filter(a => a.kind === k).length}
      </button>) : <><b>{Math.ceil(a.hp)} HP</b><span>{a.spec.role}</span></>}
    </div>
    <div className="aw-strip aw-panel">
      <button className="aw-attack" onClick={() => cmd.assault()}><Crosshair />Đánh HQ</button>
      <button aria-pressed={cmd.mode === 'rush'} onClick={() => cmd.setMode('rush')}><Zap />Di chuyển</button>
      <button onClick={() => cmd.stop()}><Hand />Dừng</button>
      <button onClick={() => cmd.all()}><Users />Tất cả</button>
      <button aria-pressed={cmd.mode === 'box'} onClick={() => cmd.setMode('box')}><Scan />Khoanh</button>
      <button onClick={() => cmd.cancel()}><X />Bỏ chọn</button>
    </div>
  </>;
}

export function CommandBar({ cmd }: { cmd: Commander }) {
  const { placement, b } = cmd;
  if (cmd.menu) return <Catalog cmd={cmd} />;
  if (placement) {
    const err = placement.point ? b.siteError(0, placement.kind, placement.point) : 'Chạm đất chọn vị trí';
    return <div className="aw-placement aw-panel">
      <div><strong>{SPECS[placement.kind].name} <Cost amount={SPECS[placement.kind].cost} /></strong>
        <p>{err || 'Chạm bản đồ để đổi vị trí'}</p></div>
      <button className="aw-confirm" disabled={!!err} onClick={() => cmd.confirm()}><Check />Xây</button>
      <button onClick={() => cmd.cancel()}><X />Hủy</button>
    </div>;
  }
  return <div className="aw-dock">
    {cmd.base ? <BaseActions a={cmd.base} cmd={cmd} /> : cmd.army ? <Squad cmd={cmd} /> :
      <div className="aw-strip aw-panel">
        <button onClick={() => cmd.setMenu('build')}><Hammer />Xây dựng</button>
        <button onClick={() => cmd.setMenu('train')}><Shield />Gọi quân</button>
        <button onClick={() => cmd.all()}><Users />Tất cả</button>
        <button aria-pressed={cmd.mode === 'box'} onClick={() => cmd.setMode('box')}><Scan />Khoanh</button>
        <button onClick={() => cmd.home()}><Building2 />Căn cứ</button>
      </div>}
  </div>;
}
