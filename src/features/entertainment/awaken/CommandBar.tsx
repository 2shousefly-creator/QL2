import React from 'react';
import {
  ArrowUpCircle, Building2, Check, Flag, Hammer, Info, Lock,
  Hand, Package, Scan, Shield, Undo2, Users, Wrench, X, Zap,
} from 'lucide-react';
import { cellText, ROSTER, SPECS, TROOPS, HQ_CAP, nameOf, type Faction, type Base, type Kind, type Unit } from './arsenal';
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

const construction = [
  ['Hậu cần',['yard','mine']],
  ['Sản xuất',['barracks','factory','special','airfield','runway']],
  ['Phòng thủ',['tower','bunker','sam']],
  ['Siêu vũ khí',['super']],
] as const;
const divisions = ['Bộ binh','Xe quân sự','Xe đặc biệt','Không quân'];

function Catalog({ cmd }: {cmd: Commander}) {
  const {b} = cmd;
  const [tab,setTab] = React.useState(0);
  const build = cmd.menu === 'build', faction = b.factions[0];
  const title = build ? 'Xây dựng' : 'Gọi quân';
  const tabs = build ? construction.map(row=>row[0]) : divisions;
  const kinds: readonly Kind[] = build ? construction[tab][1] : ROSTER[faction].slice(tab*3,tab*3+3);
  return <section className="aw-picker aw-panel" aria-label={title}>
    <header>
      <strong>{build ? <Hammer /> : <Users />}{title}</strong>
      <nav aria-label="Phân loại">
        {tabs.map((text,i) => <button key={text} aria-pressed={tab===i} onClick={()=>setTab(i)}>{text}</button>)}
      </nav>
      <button aria-label="Đóng" onClick={()=>cmd.cancel()}><X /></button>
    </header>
    <div className="aw-options" data-count={kinds.length}>
      {kinds.map(k => {
        const spec = SPECS[k], owned = b.count(0,k);
        const producer = build ? undefined : cmd.producer(k as Unit);
        const seconds = build ? Math.ceil(b.buildTime(0,k)) :
          Math.ceil(spec.seconds*100/(producer?.spec.production ?? 100));
        const lock = build ? (b.hqs[0].tier < spec.hq ? 'Cần HQ ' + spec.hq :
          owned >= spec.limit! ? 'Đã đạt giới hạn' :
          spec.qs && b.reserved(0) + spec.qs > b.cap(0) ? 'Cần 25 QS trống' :
          b.armies[0].cash < spec.cost ? 'Thiếu tiếp tế' : '') : b.trainError(0,k as Unit,producer);
        const queued = b.actors.reduce((n,a)=>n+(a.side ? 0 : a.queue.filter(job=>job===k).length),0);
        return <button key={k} className="aw-choice" disabled={!!lock}
          onClick={()=>build ? cmd.plan(k as Base) : cmd.train(k as Unit)}>
          <Portrait kind={k} faction={faction} />
          <span className="aw-option-copy">
            <b>{nameOf(k,faction)}</b>
            <small>{lock ? <><Lock size={11} /> {lock}</> : build ?
              spec.size + '×' + spec.size + ' ô · ' + owned + '/' + spec.limit :
              spec.role}</small>
          </span>
          <span className="aw-option-price">
            <Cost amount={spec.cost} />
            <span>{seconds}s</span>
            {spec.qs > 0 && <span>{spec.qs} QS</span>}
            {!build && <b>{queued ? '+' + queued + ' chờ' : '×' + owned}</b>}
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

function UnitInfo({ a, cmd }: { a: Actor; cmd: Commander }) {
  const [expanded,setExpanded] = React.useState(false);
  const { b } = cmd, s = a.spec, upgrade = upgradeOf(a);
  const active = a.build || a.upgrading;
  const total = a.build ? a.buildTime : upgrade?.[1] ?? 1;
  const armor = +markedArmor(a,b.time).toFixed(1);
  const air = s.group === 4;
  const status = active ? (a.build ? 'Đang xây' : 'Nâng cấp ' + (a.tier + 1)) + ' · ' + Math.ceil(active) + 's' :
    a.kind === 'hq' ? b.cap(a.side) + ' QS' + (upgrade ? ' → ' + (HQ_CAP[a.tier] + b.rankBonus) + ' QS' : '') :
    s.income ? '+' + s.income + '/phút' :
    s.heal ? '+' + s.heal + ' HP/s' :
    a.kind === 'super' ? (a.cooldown ? 'Nạp · ' + Math.ceil(a.cooldown) + 's' : 'Sẵn sàng') :
    s.production ? (a.queue.length ? 'Đang sản xuất' : 'Sẵn sàng') :
    air ? (a.ammo ? a.ammo + '/4 đạn' : a.landed ? 'Nạp đạn' : b.capacity(a.side) ? 'Về sân bay' : 'Cần Sân Bay') :
    a.hidden ? a.seen ? 'Bị phát hiện' : 'Ẩn mình' : s.speed && a.hold ? 'Giữ chốt' :
    s.mobile ? 'Bắn khi di chuyển' : s.speed ? 'Dừng để bắn' : 'Tầm bắn ' + cellText(s.range) + ' ô';
  return <section className="aw-info aw-panel">
    {expanded && <div className="aw-details">
      <span>Giáp <b>{armor}</b></span>
      <span>Tầm nhìn <b>{cellText(s.sight)} ô</b></span>
      {!!s.zone && <span>Vùng xây <b>{cellText(s.zone)} ô</b></span>}
      {!!s.income && <span>Thu <b>+{s.income}/phút</b></span>}
      {!!s.heal && <span>Hồi <b>{s.heal} HP/s · {cellText(s.repairRange)} ô</b></span>}
      {a.kind === 'runway' && !a.side && <span>Tiêm kích <b>{b.fighters(0)}/{b.capacity(0)}</b></span>}
      {!!s.production && <span>Giảm thời gian <b>{statText(s,'production')}%</b></span>}
      {s.gun && <>
        <span>Hỏa lực <b>{s.damage}/phát</b></span>
        {a.kind === 'super' ? <span>Vùng nổ <b>{cellText(s.splash)} ô</b></span> :
          <span>Tầm bắn <b>{cellText(rangeOf(a))} ô · {statText(s,'cycle')}/phút</b></span>}
      </>}
      {!!s.speed && <span>Tốc độ <b>{statText(s,'speed')} ô/phút</b></span>}
    </div>}
    <div className="aw-info-line">
      <button className="aw-unit-id" aria-expanded={expanded} aria-label={'Chi tiết ' + s.name}
        onClick={()=>setExpanded(!expanded)}>
        <Portrait kind={a.kind} faction={a.faction} />
        <span>
          <strong>{a.side ? 'Địch · ' : ''}{s.name}{s.upgrades && ' · Cấp ' + a.tier}</strong>
          <small>{Math.ceil(a.hp)} / {s.hp} HP</small>
          <progress value={a.hp} max={s.hp} />
        </span>
        <Info size={15}/>
      </button>
      {(!a.queue.length || a.side === 1) && <div className="aw-current"><b>{status}</b>
        {!!active && <progress value={total-active} max={total} />}
      </div>}
      {a.queue.length>0 && !a.side && <div className="aw-lineup">
        {a.queue.map((k,i) => <div key={i} title={SPECS[k].name}>
          <Portrait kind={k} />
          <progress max={SPECS[k].seconds} value={i ? 0 : Math.min(a.production,SPECS[k].seconds)} />
        </div>)}
        <span>{Math.ceil(productionLeft(a))}s<br/>{a.queue.length}/5</span>
        <button onClick={()=>{ b.cancel(a); cmd.refresh(); }} aria-label="Hủy đơn cuối và hoàn tiếp tế"><Undo2 size={15}/></button>
      </div>}
      <button className="aw-dismiss" aria-label="Bỏ chọn" onClick={()=>cmd.cancel()}><X size={17}/></button>
    </div>
  </section>;
}

function BaseActions({ a, cmd }: { a: Actor; cmd: Commander }) {
  const { b } = cmd;
  const options = ROSTER[a.faction].filter(k => SPECS[k].producer === a.kind);
  const s = a.spec;
  const upgrade = upgradeOf(a);
  const needed = a.kind === 'hq' ? 0 : requiredHQ(a);
  const locked = needed > b.hqs[a.side].tier;
  const action = (result: string, done: string) => { b.notify(result || done); cmd.refresh(); };
  return <>
    <UnitInfo key={a.id} a={a} cmd={cmd} />
    {!a.side && ready(a) && <div className="aw-strip aw-panel aw-base-strip">
      {!a.upgrading && options.map(k => <button key={k} className="aw-train" data-locked={!!b.trainError(0,k,a) || undefined} onClick={() => cmd.train(k, a)}>
        <Portrait kind={k}/><span>{SPECS[k].name}</span>
        {SPECS[k].tier > a.tier ? <small>Cấp {SPECS[k].tier}</small> : <Cost amount={SPECS[k].cost} />}
      </button>)}
      {ready(a) && !!options.length && <button aria-pressed={cmd.mode === 'rally'} onClick={() => cmd.setMode('rally')}><Flag />Tập kết</button>}
      {upgrade && !a.upgrading && <button className="aw-upgrade" disabled={locked || b.armies[0].cash < upgrade[0]}
        onClick={() => action(b.upgrade(a), 'Đang nâng cấp ' + s.name)}>
        <ArrowUpCircle /><span>{locked ? 'Cần HQ ' + needed : 'Nâng ' + (a.tier + 1) + ' · ' + upgrade[1] + 's'}</span>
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
    {group ? <div className="aw-overline aw-panel">
      <strong>{selected.length} quân</strong>
      {types.map(k => <button key={k} title={SPECS[k].name} aria-label={'Chọn ' + SPECS[k].name}
        onClick={()=>cmd.select(selected.filter(a=>a.kind===k))}>
        <Portrait kind={k}/>{selected.filter(a=>a.kind===k).length}
      </button>)}
    </div> : <UnitInfo key={a.id} a={a} cmd={cmd} />}
    <div className="aw-strip aw-panel">
      <SkillButton cmd={cmd} />
      <button aria-pressed={cmd.mode === 'rush'} onClick={() => cmd.setMode('rush')}><Zap />Đi thẳng</button>
      <button aria-pressed={selected.every(a => a.hold)} onClick={() => cmd.stop()}><Hand />{selected.every(a => a.hold) ? 'Truy kích' : 'Dừng'}</button>
      <button onClick={() => cmd.all()}><Users />Tất cả</button>
      <button aria-pressed={cmd.mode === 'box'} onClick={() => cmd.setMode('box')}><Scan />Khoanh</button>
      {group && <button onClick={() => cmd.cancel()}><X />Bỏ chọn</button>}
    </div>
  </>;
}

export function CommandBar({ cmd }: { cmd: Commander }) {
  const { placement, b } = cmd;
  if (cmd.menu) return <Catalog key={cmd.menu} cmd={cmd} />;
  if (cmd.mode === 'skill' && cmd.caster) return <div className="aw-placement aw-panel">
    <div><strong>{skillName(cmd.caster)}</strong><p>Chọn điểm trên chiến trường hoặc bản đồ nhỏ</p></div>
    <button className="aw-confirm" disabled={!cmd.aimPoint} onClick={() => cmd.activate()}><Zap />Khai hỏa</button>
    <button onClick={() => cmd.cancel()}><X />Hủy</button>
  </div>;
  if (placement) {
    const err = placement.point ? b.siteError(0, placement.kind, placement.point) : 'Chạm đất chọn vị trí';
    return <div className="aw-placement aw-panel">
      <div><strong>{nameOf(placement.kind,b.factions[0])}  · {SPECS[placement.kind].size}×{SPECS[placement.kind].size} <Cost amount={SPECS[placement.kind].cost} /></strong>
        <p>{err || 'Chạm bản đồ để đổi vị trí'}</p></div>
      <button className="aw-confirm" disabled={!!err} onClick={() => cmd.confirm()}><Check />Xây</button>
      <button onClick={() => cmd.cancel()}><X />Hủy</button>
    </div>;
  }
  return <div className="aw-dock">
    {cmd.inspection ? <UnitInfo key={cmd.inspection.id} a={cmd.inspection} cmd={cmd} /> : cmd.base ? <BaseActions a={cmd.base} cmd={cmd} /> : cmd.army ? <Squad cmd={cmd} /> :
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
