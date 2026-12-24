import React from 'react';
import {
  ArrowUpCircle, Building2, Check, Flag, Hammer,
  Hand, Package, Scan, Shield, Undo2, Users, Wrench, X, Zap,
} from 'lucide-react';
import { BUILDINGS, ROSTER, SPECS, TROOPS, HQ_CAP, nameOf, type Faction, type Base, type Kind, type Unit } from './arsenal';
import { portraitStyle } from './portraits';
import { statText } from './career';
import { skillName, rangeOf, markedArmor } from './combat';
import { ready, productionLeft, requiredHQ, upgradeOf, type Actor } from './battle';
import type { Commander } from './commander';

export function Portrait({ kind, faction = 'kc' }: { kind: Kind; faction?: Faction }) {
  return <span className="aw-portrait" role="img" aria-label={nameOf(kind,faction)} style={portraitStyle(kind,faction)} />;
}

function Cost({ amount }: { amount: number }) {
  return <span className="aw-cost"><Package size={12} />{amount}</span>;
}

function Catalog({ cmd }: { cmd: Commander }) {
  const { b } = cmd;
  const build = cmd.menu === 'build';
  const faction = b.factions[0];
  const kinds: readonly Kind[] = build ? BUILDINGS.slice(1) : ROSTER[faction];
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
        const seconds = producer ? Math.ceil(spec.seconds * 100 / producer.spec.production) : build ? Math.ceil(b.buildTime(0,k)) : spec.seconds;
        const lock = build ? (b.hqs[0].tier < spec.hq ? 'Cần HQ ' + spec.hq :
          spec.qs && b.reserved(0) + spec.qs > b.cap(0) ? 'Cần 25 QS trống' : '') : b.trainError(0,k as Unit,producer);
        const full = build && owned >= spec.limit!;
        const queued = b.actors.reduce((n, a) => n + (a.side ? 0 : a.queue.filter(job => job === k).length), 0);
        return <button className="aw-card" key={k} data-locked={!!lock || full || undefined}
          onClick={() => build ? cmd.plan(k as Base) : cmd.train(k as Unit)}
          disabled={!!full || (build && (!!lock || b.armies[0].cash < spec.cost))}>
          <span className="aw-unit"><Portrait kind={k} faction={faction} /><b>{nameOf(k,faction)}{build && <em> · {spec.size}×{spec.size}</em>}</b></span>
          <small>{lock || (full ? 'Đã đạt giới hạn' : spec.role)}</small>
          <span className="aw-meta"><Cost amount={spec.cost} />{seconds}s {spec.qs > 0 && <b>{spec.qs} QS</b>}
            <strong>{build ? owned + '/' + spec.limit : queued ? '+' + queued + ' chờ' : '×' + owned}</strong>
          </span>
        </button>;
      })}
    </div>
  </section>;
}

function SkillButton({cmd}: {cmd: Commander}) {
  const unit = cmd.caster ?? cmd.selected.find(a => skillName(a));
  if (!unit || !ready(unit)) return null;
  return <button className="aw-skill" disabled={!cmd.caster}
    onClick={() => cmd.setMode('skill')}><Zap /><span>{skillName(unit)}</span>
    <small>{unit.cast ? 'Đang phóng' : unit.cooldown ? Math.ceil(unit.cooldown) + 's' : 'Sẵn sàng'}</small>
  </button>;
}

function BaseActions({ a, cmd }: { a: Actor; cmd: Commander }) {
  const { b } = cmd;
  const options = ROSTER[a.faction].filter(k => SPECS[k].producer === a.kind);
  const job = a.queue[0], s = a.spec;
  const upgrade = upgradeOf(a);
  const needed = a.kind === 'hq' ? 0 : requiredHQ(a);
  const locked = needed > b.hqs[a.side].tier;
  const action = (result: string, done: string) => { b.notify(result || done); cmd.refresh(); };
  return <>
    <div className="aw-building aw-panel">
      <Portrait kind={a.kind} faction={a.faction} />
      <div className="aw-ident">
        <strong>{a.side ? 'Địch · ' : ''}{s.name}{s.upgrades && ' · Cấp ' + a.tier}</strong>
        <span>{Math.ceil(a.hp)} / {s.hp} HP</span>
        <progress value={a.hp} max={s.hp} />
      </div>
      <div className="aw-vitals">
        <span>Giáp <b>{+markedArmor(a,b.time).toFixed(1)}</b></span><span>Nhìn <b>{s.sight} ô</b></span>
        {s.zone > 0 && <span>Xây <b>{s.zone} ô</b></span>}
        {s.heal > 0 && <span>Hồi <b>{s.heal} HP/s · {s.repairRange} ô</b></span>}
        {s.income > 0 && <span>Thu <b>+{s.income}/phút</b></span>}
        {a.kind === 'hq' && <span>QS <b>{b.cap(a.side)}{upgrade && ' → ' + (HQ_CAP[a.tier] + b.rankBonus)}</b></span>}
        {a.kind === 'runway' && !a.side && <span>Tiêm kích <b>{b.fighters(0)}/{b.capacity(0)}</b></span>}
        {s.production > 0 && <span>Giảm thời gian <b>{statText(s,'production')}%</b></span>}
        {s.gun && <span>{a.kind === 'super' ? 'Toàn bản đồ' : s.factors[4] ? 'Đất + không' : 'Mặt đất'}
          <b> {s.damage}/phát · {a.kind === 'super' ? s.splash + ' ô nổ' : s.range + ' ô · ' + statText(s,'cycle') + '/phút'}</b></span>}
      </div>
      {a.build > 0 && <b>Đang xây · {Math.ceil(a.build)}s</b>}
      {a.upgrading > 0 && upgrade && <span>Đang nâng cấp {a.tier + 1} · {Math.ceil(a.upgrading)}s
        <progress value={upgrade[1]-a.upgrading} max={upgrade[1]} /></span>}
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
      {ready(a) && options.map(k => <button key={k} className="aw-train" data-locked={!!b.trainError(0,k,a) || undefined} onClick={() => cmd.train(k, a)}>
        <Portrait kind={k} /><span>{SPECS[k].name}</span>
        {SPECS[k].tier > a.tier ? <small>Cấp {SPECS[k].tier}</small> : <Cost amount={SPECS[k].cost} />}
      </button>)}
      {ready(a) && !!options.length && <button aria-pressed={cmd.mode === 'rally'} onClick={() => cmd.setMode('rally')}><Flag />Tập kết</button>}
      {ready(a) && upgrade && !a.upgrading && <button disabled={locked || b.armies[0].cash < upgrade[0]}
        onClick={() => action(b.upgrade(a), 'Đang nâng cấp ' + s.name)}>
        <ArrowUpCircle /><span>{locked ? 'Cần HQ ' + needed : 'Cấp ' + (a.tier + 1) + ' · ' + upgrade[1] + 's'}</span>
        <Cost amount={upgrade[0]} /></button>}
      {a.kind === 'super' && <SkillButton cmd={cmd} />}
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
      </button>) : <><b>{Math.ceil(a.hp)} HP</b><span>Giáp {+markedArmor(a,cmd.b.time).toFixed(1)} · Nhìn {a.spec.sight} · Bắn {rangeOf(a)} ô · {a.spec.group === 4 ?
        a.ammo ? a.ammo + '/4 đạn' : a.landed ? 'Nạp đạn' : cmd.b.capacity(0) ? 'Về sân bay' : 'Cần Sân Bay' : a.hidden ? a.seen ? 'Bị phát hiện' : 'Ẩn mình' : a.hold ? 'Giữ chốt' : 'Tự truy kích'}</span></>}
    </div>
    <div className="aw-strip aw-panel">
      <SkillButton cmd={cmd} />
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
  if (cmd.mode === 'skill' && cmd.caster) return <div className="aw-placement aw-panel">
    <div><strong>{skillName(cmd.caster)}</strong><p>Chọn điểm trên chiến trường hoặc bản đồ nhỏ</p></div>
    <button className="aw-confirm" disabled={!cmd.aimPoint} onClick={() => cmd.activate()}><Zap />Khai hỏa</button>
    <button onClick={() => cmd.cancel()}><X />Hủy</button>
  </div>;
  if (placement) {
    const err = placement.point ? b.siteError(0, placement.kind, placement.point) : 'Chạm đất chọn vị trí';
    return <div className="aw-placement aw-panel">
      <div><strong>{nameOf(placement.kind,b.factions[0])} <Cost amount={SPECS[placement.kind].cost} /></strong>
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
