import React from 'react';
import {
  ArrowUpCircle, Building2, Check, Crosshair, Flag, Hammer,
  Hand, Package, Scan, Shield, Undo2, Users, Wrench, X, Zap,
} from 'lucide-react';
import { BUILDINGS, SPECS, TROOPS, type Base, type Kind, type Unit } from './arsenal';
import { portraitStyle } from './portraits';
import { statText } from './career';
import { ready, productionLeft, upgradeCost, type Actor } from './battle';
import type { Commander } from './commander';

export function Portrait({ kind }: { kind: Kind }) {
  return <span className="aw-portrait" role="img" aria-label={SPECS[kind].name} style={portraitStyle(kind)} />;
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
        const producer = build ? undefined : cmd.producer(k as Unit);
        const seconds = producer ? Math.ceil(spec.seconds * 100 / producer.spec.production) : spec.seconds;
        const locked = !build && !producer;
        const full = build && owned >= spec.limit!;
        const queued = b.actors.reduce((n, a) => n + (a.side ? 0 : a.queue.filter(job => job === k).length), 0);
        return <button className="aw-card" key={k} data-locked={locked || full || undefined}
          onClick={() => build ? cmd.plan(k as Base) : cmd.train(k as Unit)}
          disabled={!!full || (build && b.armies[0].cash < spec.cost)}>
          <span className="aw-unit"><Portrait kind={k} /><b>{spec.name}{build && <em> · {spec.size}×{spec.size}</em>}</b></span>
          <small>{locked ? 'Cần ' + SPECS[spec.producer!].name : spec.role}</small>
          <span className="aw-meta"><Cost amount={spec.cost} />{seconds}s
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
  const job = a.queue[0], s = a.spec;
  const cost = upgradeCost(a);
  const strength = (s.damage * (1 + .15 * b.armies[a.side].level)).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
  const action = (result: string, done: string) => { b.notify(result || done); cmd.refresh(); };
  return <>
    <div className="aw-building aw-panel">
      <Portrait kind={a.kind} />
      <div className="aw-ident">
        <strong>{a.side ? 'Địch · ' : ''}{s.name} · Cấp {a.tier}</strong>
        <span>{Math.ceil(a.hp)} / {s.hp} HP</span>
        <progress value={a.hp} max={s.hp} />
      </div>
      <div className="aw-vitals">
        <span>Giáp <b>{s.armor}</b></span><span>Nhìn <b>{s.sight} ô</b></span>
        {s.zone > 0 && <span>Xây <b>{s.zone} ô</b></span>}
        {s.heal > 0 && <span>Hồi <b>{s.heal} HP/s · {s.repairRange} ô</b></span>}
        {s.income > 0 && <span>Thu <b>+{s.income}/s</b></span>}
        {a.kind === 'hq' && <span>Quân <b>{b.cap(a.side)} · +{b.armies[a.side].level * 15}% lực</b></span>}
        {s.production > 0 && <span>Sản xuất <b>{s.production}%</b></span>}
        {s.gun && <span>Đất + không <b>{strength}/phát · {s.range} ô · {statText(s, 'cycle')}/phút</b></span>}
      </div>
      {a.build > 0 && <b>Đang xây · {Math.ceil(a.build)}s</b>}
      {!!job && !a.side && <div className="aw-lineup">
        {a.queue.map((k, i) => <div key={i} title={SPECS[k].name}>
          <Portrait kind={k} />
          <progress max={SPECS[k].seconds} value={i ? 0 : Math.min(a.production, SPECS[k].seconds)} />
        </div>)}
        <span>{Math.ceil(productionLeft(a))}s<br />{a.queue.length}/5</span>
        <button onClick={() => { b.cancel(a); cmd.refresh(); }} aria-label="Hủy đơn cuối và hoàn tiếp tế"><Undo2 size={15} />Hủy cuối</button>
      </div>}
      <button className="aw-icon" aria-label="Bỏ chọn" onClick={() => cmd.cancel()}><X /></button>
    </div>
    {!a.side && <div className="aw-strip aw-panel aw-base-strip">
      {ready(a) && options.map(k => <button key={k} className="aw-train" onClick={() => cmd.train(k, a)}>
        <Portrait kind={k} /><span>{SPECS[k].name}</span><Cost amount={SPECS[k].cost} />
      </button>)}
      {ready(a) && !!options.length && <button aria-pressed={cmd.mode === 'rally'} onClick={() => cmd.setMode('rally')}><Flag />Tập kết</button>}
      {ready(a) && a.tier < 3 && <button title="Tăng máu, giáp, tầm nhìn và hiệu suất" disabled={b.armies[0].cash < cost}
        onClick={() => action(b.upgrade(a), s.name + ' lên cấp ' + a.tier)}>
        <ArrowUpCircle /><span>Nâng cấp {a.tier + 1}</span><Cost amount={cost} /></button>}
      {ready(a) && a.hp < a.spec.hp && <button onClick={() => action(b.repair(a), 'Đã sửa chữa')}>
        <Wrench /><span>Sửa chữa</span><Cost amount={Math.ceil((a.spec.hp - a.hp) * .16)} /></button>}
      {!options.length && <button onClick={() => cmd.setMenu('build')}><Hammer />Xây dựng</button>}
      {!options.length && <button onClick={() => cmd.setMenu('train')}><Users />Gọi quân</button>}
      {a.kind === 'hq' && <button aria-pressed={cmd.mode === 'global'} onClick={() => cmd.setMode('global')}><Flag />Tập kết tất cả</button>}
    </div>}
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
        <Portrait kind={k} />{selected.filter(a => a.kind === k).length}
      </button>) : <><b>{Math.ceil(a.hp)} HP</b><span>Giáp {a.spec.armor} · Nhìn {a.spec.sight} · Bắn {a.spec.range} ô · {a.hold ? 'Giữ chốt' : 'Tự truy kích'}</span></>}
    </div>
    <div className="aw-strip aw-panel">
      <button className="aw-attack" onClick={() => cmd.assault()}><Crosshair />Đánh HQ</button>
      <button aria-pressed={cmd.mode === 'rush'} onClick={() => cmd.setMode('rush')}><Zap />Di chuyển</button>
      <button aria-pressed={selected.every(a => a.hold)} onClick={() => cmd.stop()}><Hand />{selected.every(a => a.hold) ? 'Truy kích' : 'Dừng'}</button>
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
        <button aria-pressed={cmd.mode === 'global'} onClick={() => cmd.setMode('global')}><Flag />Tập kết tất cả</button>
        <button onClick={() => cmd.home()}><Building2 />Căn cứ</button>
      </div>}
  </div>;
}
