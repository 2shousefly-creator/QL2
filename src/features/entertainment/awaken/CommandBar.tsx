import React from 'react';
import {
  ArrowUpCircle, Ban, Building2, Check, Clock3, Flag, Hammer, Info, Lock,
  Hand, Package, Scan, Shield, Undo2, Users, Wrench, X, Zap,
} from 'lucide-react';
import { cellText, dist2, JET_ENERGY, ROSTER, SPECS, TROOPS, HQ_CAP, STRIKE_WARNING, nameOf, type Faction, type Base, type Kind } from './arsenal';
import { canCease } from './aviation';
import { portraitStyle } from './portraits';
import { zoneText } from './construction';
import { hqIncome, missileStats, statText } from './career';
import { skillName, rangeOf, domeActive } from './combat';
import { ready, productionLeft, requiredHQ, upgradeOf, repairWait, REPAIR_COST, sightOf, seenBy, type Actor } from './battle';
import type { Commander } from './commander';

export function Portrait({ kind, faction = 'kc', neutral = false }: { kind: Kind; faction?: Faction; neutral?:boolean }) {
  return <span className="aw-portrait" role="img" aria-label={nameOf(kind,faction)} style={portraitStyle(kind,faction,neutral)} />;
}

function Cost({ amount }: { amount: number }) {
  return <span className="aw-cost"><Package size={12} />{amount}</span>;
}

const construction = [
  ['Hậu cần',['yard']],
  ['Sản xuất',['barracks','factory','special','airfield','runway']],
  ['Phòng thủ',['tower','bunker','sam']],
  ['Siêu vũ khí',['super']],
] as const;
const divisions = ['Bộ binh','Xe quân sự','Xe đặc biệt','Không quân'];

function BuildingTiles({ cmd, kinds }: {cmd: Commander; kinds: readonly Base[]}) {
  const {b} = cmd;
  return <div className="aw-foundations">
    {kinds.map(k => {
      const s = SPECS[k], name = nameOf(k,b.factions[0]);
      const lock = b.buildError(0,k);
      const duration = Math.ceil(b.buildTime(0,k));
      return <button key={k} className="aw-foundation" disabled={!!lock} title={lock || name}
        aria-label={`${name}, ${s.size} nhân ${s.size} ô, ${s.cost} tiếp tế, ${duration} giây. ${lock}`}
        onClick={()=>cmd.plan(k)}>
        <Portrait kind={k} faction={b.factions[0]} />
        <span className="aw-size">{s.size}×{s.size}</span>
        <span className="aw-owned">{b.count(0,k)}/{s.limit}</span>
        {lock && <span className="aw-block"><Lock size={11}/>{lock}</span>}
        <b>{name}</b>
        <span className="aw-fee"><Cost amount={s.cost} /><Clock3 size={11}/>{duration}s</span>
      </button>;
    })}
  </div>;
}

function Catalog({ cmd }: {cmd: Commander}) {
  const {b} = cmd;
  const build = cmd.menu === 'build', faction = b.factions[0];
  const title = build ? 'Xây dựng' : 'Gọi quân';
  const tabs = build ? construction.map(row=>row[0]) : divisions;
  const [tab,setTab] = React.useState(() => {
    const saved = build ? cmd.buildTab : cmd.trainTab;
    return tabs[saved] ? saved : 0;
  });
  const troops = ROSTER[faction].slice(tab*3,tab*3+3);
  return <section className="aw-picker aw-panel" aria-label={title}>
    <header>
      <strong>{build ? <Hammer /> : <Users />}{title}</strong>
      <nav aria-label="Phân loại">
        {tabs.map((text,i) => <button key={text} aria-pressed={tab===i} onClick={()=>{ setTab(i); cmd.rememberTab(i); }}>{text}</button>)}
      </nav>
      <button aria-label="Đóng" onClick={()=>cmd.cancel()}><X /></button>
    </header>
    {build ? <BuildingTiles cmd={cmd} kinds={construction[tab][1]}/> :
      <div className="aw-options">
        {troops.map(k => {
          const spec = SPECS[k], producer = cmd.producer(k);
          const seconds = Math.ceil(spec.seconds*100/(producer?.spec.production ?? 100));
          const lock = b.trainError(0,k,producer);
          const queued = b.actors.reduce((n,a)=>n+(a.side ? 0 : a.queue.filter(job=>job===k).length),0);
          return <button key={k} className="aw-choice" disabled={!!lock} onClick={()=>cmd.train(k)}>
            <Portrait kind={k} faction={faction} />
            <span className="aw-option-copy">
              <b>{spec.name}</b>
              <small>{lock ? <><Lock size={11} /> {lock}</> : spec.limit ? spec.role + ' · Tối đa ' + spec.limit : spec.role}</small>
            </span>
            <span className="aw-option-price">
              <Cost amount={spec.cost} />
              <span>{seconds}s</span><span>{spec.qs} QS</span>
              <b>{queued ? '+' + queued + ' chờ' : '×' + b.count(0,k)}</b>
            </span>
          </button>;
        })}
      </div>}
  </section>;
}

function UpgradeMenu({ cmd }: { cmd: Commander }) {
  const { b } = cmd;
  const buildings = b.actors.filter(a => !a.side && ready(a) && upgradeOf(a))
    .sort((a,c)=> Number(!!b.upgradeError(a))-Number(!!b.upgradeError(c)) || a.id-c.id);
  return <section className="aw-picker aw-panel aw-renovate" aria-label="Nâng cấp công trình">
    <header>
      <strong><ArrowUpCircle/>Nâng cấp</strong>
      <Cost amount={Math.floor(b.armies[0].cash)}/>
      <button aria-label="Đóng" onClick={()=>cmd.cancel()}><X/></button>
    </header>
    <div className="aw-structures">
      {!buildings.length && <p>Các công trình đã hoàn thành đều đạt cấp tối đa.</p>}
      {buildings.map(a => {
        const [cost,seconds] = upgradeOf(a)!;
        const error = b.upgradeError(a);
        const number = b.actors.filter(u=>u.kind===a.kind && !u.side && u.id<=a.id).length;
        const name = a.spec.name + (b.count(0,a.kind) > 1 ? ' #' + number : '');
        const reason = a.upgrading ? 'Còn '+Math.ceil(a.upgrading)+'s' : a.queue.length ? 'Đang sản xuất' :
          error === 'Thiếu tiếp tế' ? 'Thiếu '+Math.ceil(cost-b.armies[0].cash) : error;
        return <div key={a.id} className="aw-structure">
          <Portrait kind={a.kind} faction={a.faction}/>
          <span><strong>{name}</strong>
            <small>Cấp {a.tier} → {a.tier+1} · {seconds}s</small>
            {!!a.upgrading && <progress max={seconds} value={seconds-a.upgrading}/>}
          </span>
          <button disabled={!!error} aria-label={'Nâng cấp '+name+', '+cost+' tiếp tế. '+reason}
            onClick={()=>{
              const result = b.upgrade(a);
              b.notify(result || 'Đang nâng cấp '+name);
              cmd.refresh();
            }}>
            <b>{reason || 'Nâng cấp'}</b>
            {!a.upgrading && <Cost amount={cost}/>}
          </button>
        </div>;
      })}
    </div>
  </section>;
}

function Upgrades({cmd}: {cmd: Commander}) {
  return <button onClick={()=>cmd.setMenu('upgrade')}><ArrowUpCircle/>Nâng cấp</button>;
}

function SkillButton({cmd}: {cmd: Commander}) {
  const unit = cmd.caster ?? cmd.selected.find(a => a.stance !== 'silent' && skillName(a));
  if (!unit || !ready(unit)) return null;
  return <button className="aw-skill" disabled={!cmd.caster}
    onClick={() => cmd.setMode('skill')}><Zap /><span>{skillName(unit)}</span>
    <small>{unit.noFire ? 'Ngừng bắn' : unit.skillPoint ? 'Tiếp cận' : unit.cast ? 'Đang phóng' : unit.cooldown ? Math.ceil(unit.cooldown) + 's' : 'Sẵn sàng'}</small>
  </button>;
}

function UnitInfo({ a, cmd }: { a: Actor; cmd: Commander }) {
  const [expanded,setExpanded] = React.useState(false);
  const { b } = cmd, s = a.spec, upgrade = upgradeOf(a);
  const active = a.build || a.upgrading;
  const total = a.build ? a.buildTime : upgrade?.[1] ?? 1;
  const armor = s.armor;
  const air = s.group === 4;
  const status = a.side === 2 ? 'Phòng thủ cứ điểm' : a.repairing ? 'Đang sửa' : active ? (a.build ? 'Đang xây' : 'Nâng cấp ' + (a.tier + 1)) + ' · ' + Math.ceil(active) + 's' :
    a.kind === 'hq' ? '+' + hqIncome(s,a.tier) + '/phút' :
    s.income ? '+' + s.income + '/phút' :
    a.kind === 'yard' ? 'Vùng xây ' + zoneText(s.zone) :
    s.heal ? '+' + s.heal + ' HP/s' :
    a.kind === 'super' ? (a.cooldown ? 'Nạp · ' + Math.ceil(a.cooldown) + 's' : 'Sẵn sàng') :
    a.skillPoint ? 'Đang tiếp cận' : a.noFire ? 'Ngừng bắn' :
    air ? (a.landed ? a.returning ? 'Đang nạp' : 'Sẵn sàng' : a.returning ? 'Về sân bay' : 'Đang bay') :
    a.stance === 'hold' ? 'Giữ vị trí' : a.stance === 'silent' ? 'Im lặng' :
    a.hidden && !a.side ? seenBy(a,1) ? 'Bị phát hiện' : 'Ẩn mình' :
    s.speed || !s.range ? '' : 'Tầm bắn ' + cellText(s.range) + ' ô';
  return <section className="aw-info aw-panel">
    {expanded && <div className="aw-details">
      <span>Giáp <b>{armor}</b></span>
      <span>Tầm nhìn <b>{cellText(sightOf(a))} ô</b></span>
      {a.kind === 'atlas' ? <span>Vòm Bảo Hộ <b>{domeActive(a,b.time) ? cellText(s.detect) + ' ô' : 'Đang tắt'}</b></span> :
        !!s.detect && <span>Phát hiện <b>{cellText(s.detect)} ô</b></span>}
      {b.covered(a) && <span>Vòm Bảo Hộ <b>−20% sát thương nhận</b></span>}
      {a.kind === 'salamander' && <span>Bản Năng Sinh Tồn <b>{a.boost > b.time ? 'Đang hồi máu' :
        a.boostReady > b.time ? Math.ceil(a.boostReady-b.time) + 's' : 'Sẵn sàng'}</b></span>}
      {!!s.zone && <span>Vùng xây <b>{zoneText(s.zone)}</b></span>}
      {a.kind === 'hq' && <span>Quân số <b>{b.cap(a.side)}{upgrade && ' → ' + (HQ_CAP[a.tier] + b.rankBonus)} QS</b></span>}
      {!!s.heal && <span>Hồi <b>{s.heal} HP/s · {cellText(s.repairRange)} ô</b></span>}
      {a.kind === 'runway' && !a.side && <span>Tiêm kích <b>{b.fighters(0)}/{b.capacity(0)}</b></span>}
      {!!s.production && <span>Giảm thời gian <b>{statText(s,'production')}%</b></span>}
      {s.gun && <>
        <span>Hỏa lực <b>{s.damage}{air ? '/loạt · 6 quả' : a.kind === 'apollo' ? '/loạt · 10 quả' : '/phát'}</b></span>
        {a.kind === 'super' ? <span>Vùng nổ <b>{cellText(s.splash)} ô</b></span> :
          <span className={s.airDefense ? 'aw-gun-range' : undefined}>{s.airDefense ? 'Súng' : 'Tầm bắn'} <b>{cellText(rangeOf(a))} ô · {a.kind === 'jaguar' && !a.moving ? (120/s.cycle).toLocaleString('vi-VN',{maximumFractionDigits:2}) : statText(s,'cycle')}/phút</b></span>}
      </>}
      {s.airDefense && <span className="aw-aa-range">Tên lửa phòng không <b>{missileStats(s)}</b></span>}
      {!!s.splash && a.kind !== 'super' && <span>Bán kính nổ <b>{cellText(s.splash)} ô</b></span>}
      {!!s.speed && <span>Tốc độ <b>{statText(s,'speed')} ô/phút</b></span>}
    </div>}
    <div className="aw-info-line">
      <button className="aw-unit-id" aria-expanded={expanded} aria-label={'Chi tiết ' + s.name}
        onClick={()=>setExpanded(!expanded)}>
        <Portrait kind={a.kind} faction={a.faction} neutral={a.side === 2} />
        <span>
          <strong>{a.side === 2 ? 'Trung lập · ' : a.side ? 'Địch · ' : ''}{s.name}{s.upgrades && ' · Cấp ' + a.tier}</strong>
          <small>{Math.ceil(a.hp)} / {s.hp} HP{air && <b className="aw-charge"><Zap size={10}/>{Math.floor(a.energy)}</b>}</small>
          <progress aria-label="Máu" value={a.hp} max={s.hp} />
          {air && <progress className="aw-battery" aria-label="Năng lượng" value={a.energy} max={JET_ENERGY}/>}
        </span>
        <Info size={15}/>
      </button>
      {status && (!a.queue.length || !!a.side) && <div className="aw-current"><b>{status}</b>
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

function TrainingTiles({ a, cmd }: { a: Actor; cmd: Commander }) {
  const { b } = cmd;
  const options = ROSTER[a.faction].filter(k => {
    const s = SPECS[k];
    return s.producer === a.kind && s.tier <= a.tier && s.hq <= b.hqs[a.side].tier;
  });
  return <>{options.map(k => {
    const s = SPECS[k], lock = b.trainError(0,k,a);
    const missing = Math.max(0,s.cost-Math.floor(b.armies[0].cash));
    const queued = a.queue.filter(job=>job===k).length;
    const duration = Math.ceil(s.seconds*100/a.spec.production);
    const reason = lock === 'Thiếu tiếp tế' ? 'Thiếu ' + missing : lock;
    return <button className="aw-enlist" key={k} onClick={()=>cmd.train(k,a)}
      disabled={!!lock} title={lock || s.role}
      aria-label={`Đào tạo ${s.name}, ${s.cost} tiếp tế, ${duration} giây, ${s.qs} QS. ${reason}`}>
      <Portrait kind={k} faction={a.faction}/>
      {queued > 0 && <span className="aw-queued">×{queued}</span>}
      {lock && <span className="aw-block">{lock === 'Thiếu tiếp tế' && <Package size={11}/>}{reason}</span>}
      <b>{s.name}</b>
      <span className="aw-fee"><Cost amount={s.cost}/><Clock3 size={11}/>{duration}s</span>
    </button>;
  })}</>;
}

function BaseActions({ a, cmd }: { a: Actor; cmd: Commander }) {
  const { b } = cmd;
  const production = a.spec.production > 0;
  const s = a.spec;
  const upgrade = upgradeOf(a);
  const needed = a.kind === 'hq' ? 0 : requiredHQ(a);
  const locked = needed > b.hqs[a.side].tier;
  const wait = repairWait(a,b.time);
  const action = (result: string, done: string) => { b.notify(result || done); cmd.refresh(); };
  return <>
    <UnitInfo key={a.id} a={a} cmd={cmd} />
    {!a.side && ready(a) && <div className="aw-strip aw-panel aw-base-strip" data-production={production || undefined}>
      {production && <TrainingTiles a={a} cmd={cmd}/>}
      {production && <button aria-pressed={cmd.mode === 'rally'} onClick={() => cmd.setMode('rally')}><Flag />Tập kết</button>}
      {upgrade && !a.upgrading && <button className="aw-upgrade" disabled={!!b.upgradeError(a)} title={b.upgradeError(a) || 'Nâng cấp'}
        onClick={() => action(b.upgrade(a), 'Đang nâng cấp ' + s.name)}>
        <ArrowUpCircle /><span>{locked ? 'Cần HQ ' + needed : 'Nâng ' + (a.tier + 1) + ' · ' + upgrade[1] + 's'}</span>
        <Cost amount={upgrade[0]} /></button>}
      {a.kind === 'super' && <SkillButton cmd={cmd} />}
      {a.hp < s.hp && <button className="aw-repair" disabled={!!wait || a.repairing || b.armies[0].cash < REPAIR_COST}
        onClick={() => action(b.repair(a), 'Đang sửa chữa • +15% máu/giây')}>
        {wait ? <Lock/> : <Wrench/>}
        <span>{wait ? 'Sửa sau ' + wait + 's' : a.repairing ? 'Đang sửa' : 'Sửa chữa'}</span>
        {a.repairing ? <small>+15%/giây</small> : <Cost amount={Math.ceil((s.hp-a.hp)*REPAIR_COST)}/>}
      </button>}
      {!production && <button onClick={() => cmd.setMenu('build')}><Hammer />Xây dựng</button>}
      {!production && <button onClick={() => cmd.setMenu('train')}><Users />Gọi quân</button>}
      {a.kind === 'hq' && <button aria-pressed={cmd.mode === 'global'} onClick={() => cmd.setMode('global')}><Flag />Tập kết tất cả</button>}
    </div>}
  </>;
}

function Squad({ cmd }: { cmd: Commander }) {
  const { selected } = cmd;
  const group = selected.length > 1;
  const a = selected[0];
  const groundAndHeli = selected.filter(a => a.spec.group !== 4);
  const candidates = selected.filter(a => a.noFire || canCease(a));
  const types = TROOPS.filter(k => selected.some(unit => unit.kind === k));
  return <>
    {group ? <div className="aw-overline aw-panel">
      <strong>{selected.length} quân</strong>
      {types.map(k => <button key={k} title={SPECS[k].name} aria-label={'Chọn ' + SPECS[k].name}
        onClick={()=>cmd.select(selected.filter(a=>a.kind===k))}>
        <Portrait kind={k}/>{selected.filter(a=>a.kind===k).length}
      </button>)}
    </div> : <UnitInfo key={a.id} a={a} cmd={cmd} />}
    <div className="aw-strip aw-panel aw-squad">
      <SkillButton cmd={cmd} />
      <button className="aw-cease" disabled={!candidates.length} aria-pressed={!!candidates.length && candidates.every(a=>a.noFire)}
        onClick={()=>cmd.toggleCease()}><Ban />Ngừng bắn</button>
      {!!groundAndHeli.length && <>
        <button aria-pressed={groundAndHeli.every(a => a.stance === 'hold')} onClick={() => cmd.stop('hold')}><Hand />Giữ vị trí</button>
        <button aria-pressed={groundAndHeli.every(a => a.stance === 'silent')} onClick={() => cmd.stop('silent')}><Shield />Im lặng</button>
      </>}
      <Upgrades cmd={cmd}/>
      <button onClick={() => cmd.all()}><Users />Tất cả</button>
      <button aria-pressed={cmd.mode === 'box'} onClick={() => cmd.setMode('box')}><Scan />Khoanh</button>
      {group && <button onClick={() => cmd.cancel()}><X />Bỏ chọn</button>}
    </div>
  </>;
}

export function CommandBar({ cmd }: { cmd: Commander }) {
  const { placement, b } = cmd;
  if (cmd.menu === 'upgrade') return <UpgradeMenu cmd={cmd}/>;
  if (cmd.menu) return <Catalog key={cmd.menu} cmd={cmd} />;
  if (cmd.mode === 'skill' && cmd.caster) return <div className="aw-placement aw-panel">
    <div><strong>{skillName(cmd.caster)}</strong><p>{cmd.caster.kind === 'super' ? 'Chọn vùng đã khám phá · Cảnh báo ' + STRIKE_WARNING + ' giây' : cmd.aimPoint && dist2(cmd.aimPoint,cmd.caster)>cmd.caster.spec.range**2 ? 'Sẽ tự bay vào tầm rồi khai hỏa' : 'Chọn điểm trên chiến trường hoặc bản đồ nhỏ'}</p></div>
    <button className="aw-confirm" disabled={!cmd.aimPoint} onClick={() => cmd.activate()}><Zap />Khai hỏa</button>
    <button onClick={() => cmd.cancel()}><X />Hủy</button>
  </div>;
  if (placement) {
    const {kind,spec,point} = placement;
    const err = b.siteError(0,kind,point);
    const gain = !err && spec.zone ? b.grid.addedCells(point,spec.zone) : 0;
    return <div className="aw-placement aw-panel">
      <div><strong>{spec.name} · {spec.size}×{spec.size} <Cost amount={spec.cost} /></strong>
        <p>{err ? <span className="aw-error">{err}</span> : spec.zone ?
          <>Vùng xây {zoneText(spec.zone)} · <b className="aw-extension">{gain ? '+' + gain + ' ô mới' : '0 ô mới · Kéo ra rìa'}</b></> :
          'Chạm đất hoặc giữ và kéo để đổi vị trí'}</p></div>
      <button className="aw-confirm" disabled={!!err} onClick={() => cmd.confirm()}><Check />Xây</button>
      <button onClick={() => cmd.cancel()}><X />Hủy</button>
    </div>;
  }
  return <div className="aw-dock">
    {cmd.inspection ? <UnitInfo key={cmd.inspection.id} a={cmd.inspection} cmd={cmd} /> : cmd.base ? <BaseActions a={cmd.base} cmd={cmd} /> : cmd.army ? <Squad cmd={cmd} /> :
      <div className="aw-strip aw-panel">
        <button onClick={() => cmd.setMenu('build')}><Hammer />Xây dựng</button>
        <button onClick={() => cmd.setMenu('train')}><Shield />Gọi quân</button>
        <Upgrades cmd={cmd}/>
        <button onClick={() => cmd.all()}><Users />Tất cả</button>
        <button aria-pressed={cmd.mode === 'box'} onClick={() => cmd.setMode('box')}><Scan />Khoanh</button>
        <button aria-pressed={cmd.mode === 'global'} onClick={() => cmd.setMode('global')}><Flag />Tập kết tất cả</button>
        <button onClick={() => cmd.home()}><Building2 />Căn cứ</button>
      </div>}
  </div>;
}
