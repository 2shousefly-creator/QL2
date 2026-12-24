import React, { useState } from 'react';
import { ArrowLeft, ChevronRight, ChevronsUp, Lock, Minus, Plus, Star, Wrench } from 'lucide-react';
import { BUILDINGS, FACTIONS, cells, HQ_CAP, ROSTER, SPECS, TARGETS, STATS, type Kind, type Unit, type Profile } from './arsenal';
import { Portrait } from './CommandBar';
import {
  RANKS, ability, credits, difficulty, labels, price, profile, rankOf, research, spentLevels, statsOf,
  statText, type Career,
} from './career';

type Tab = 'troops' | 'structures' | 'rank';
type Props = { data: Career; save: (data: Career) => void; close: () => void; initial: Tab; warning: boolean };

export function Grade({ data, open }: { data: Career; open: () => void }) {
  const rank = rankOf(data.stars), next = RANKS[rank.index + 1];
  return <button className="aw-grade" onClick={open}>
    <span className="aw-emblem"><ChevronsUp size={24} /></span>
    <span><b>{rank.name}</b>
      <progress max={next ? next.stars - rank.stars : 1} value={next ? data.stars - rank.stars : 1} />
    </span>
    <Star size={15} fill="currentColor" />{next ? (data.stars - rank.stars) + '/' + (next.stars - rank.stars) : data.stars}
  </button>;
}

function Compare({ kind }: { kind: Unit }) {
  const [level, setLevel] = useState(0);
  const index = ROSTER[SPECS[kind].faction!].findIndex(k => k === kind);
  const levels = Object.fromEntries(STATS.map(key => [key,level]));
  const kc = profile(ROSTER.kc[index],levels);
  const ld = profile(ROSTER.ld[index],levels);
  const rows: [string, (s: Profile) => number][] = [
    ['Máu',s=>s.hp], ['Giáp',s=>s.armor], ['Hỏa lực',s=>s.damage],
    ['Tầm bắn',s=>cells(s.range)], ['Phát/phút',s=>60/s.cycle], ['Ô/phút',s=>cells(s.speed*60)],
    ['DPS',s=>s.damage/s.cycle], ['Máu hiệu dụng',s=>s.hp*(1+s.armor/100)],
  ];
  const number = (n: number) => n.toLocaleString('vi-VN',{ maximumFractionDigits: 2 });
  return <details className="aw-compare">
    <summary>So sánh {kc.name} và {ld.name}</summary>
    <label>Cấp nghiên cứu giả định <b>{level}</b>
      <input type="range" min="0" max="10" step="1" value={level} onChange={e=>setLevel(Number(e.target.value))} />
    </label>
    <div><b>Chỉ số</b><b>{kc.name}</b><b>{ld.name}</b><b>Chênh lệch</b></div>
    {rows.map(([key,value]) => {
      const a = value(kc), b = value(ld);
      return <div key={key}><span>{key}</span><b>{number(a)}</b><b>{number(b)}</b>
        <span>{b>a ? '+' : ''}{key === 'Tầm bắn' ? number(b-a) + ' ô' : number((b/a-1)*100) + '%'}</span>
      </div>;
    })}
    <p>Chênh lệch của Liên Đoàn so với Kháng Chiến khi cùng cấp. Chưa tính kỹ năng và khắc chế. Xem thử không tốn điểm.</p>
  </details>;
}

function RankChart({ data }: { data: Career }) {
  const rank = rankOf(data.stars), next = RANKS[rank.index + 1];
  return <div className="aw-ranks">
    <aside>
      <div className="aw-caption">QUÂN HÀM · {rank.index + 1}/{RANKS.length}</div>
      <h2>{rank.name}</h2>
      <b>★ {data.stars} sao · Máy {difficulty(rank.index).label}</b>
      <p>{next ? 'Cần thêm ' + (next.stars - data.stars) + ' sao để lên ' + next.name + '.' : 'Đã đạt quân hàm cao nhất.'}</p>
      <p>Thắng một trận nhận 2 sao. Chiếm ít nhất một trạm và giữ sở chỉ huy còn từ 60% máu trở lên, mỗi mục tiêu thêm 1 sao khi thắng.</p>
      <p>Quân số mỗi trận bằng giới hạn HQ cộng 3 QS mỗi lần thăng bậc. Hiện tại bạn có thêm {3 * rank.index} QS.</p>
      <p>Mỗi sao cho 2 điểm nghiên cứu. Mỗi lần thăng bậc thêm 2 điểm và tăng giới hạn tổng nâng cấp của từng loại. Sau mỗi 5 bậc, giới hạn từng chỉ số tăng 1, tối đa 10.</p>
      <p>Đối thủ sẽ tập hợp lực lượng nhanh hơn, điều thêm quân và nâng công nghệ theo quân hàm của bạn.</p>
    </aside>
    <div className="aw-chart">
      <div className="aw-chart-row"><span>Bậc</span><span>Quân hàm</span><span>Tổng ★</span><span>Mỗi chỉ số</span><span>Mỗi loại</span></div>
      {RANKS.map(r => <div className="aw-chart-row" key={r.index} aria-current={rank === r ? 'step' : undefined}>
        <span>{r.index + 1}</span><strong>{r.name}</strong><span>{r.stars}</span><span>{r.cap}</span><span>{r.total}</span>
      </div>)}
    </div>
  </div>;
}

export function Management({ data, save, close, initial, warning }: Props) {
  const [tab, setTab] = useState<Tab>(initial);
  const roster = ROSTER[data.faction];
  const [kind, select] = useState<Kind>(roster[0]);
  const list: readonly Kind[] = tab === 'troops' ? roster : BUILDINGS;
  const levels = data.upgrades[kind] ?? {};
  const rank = rankOf(data.stars), spec = profile(kind, levels, data.faction);
  const spent = spentLevels(levels), remaining = credits(data);
  const changeTab = (value: Tab) => {
    if (value === tab) return;
    if (value !== 'rank') select(value === 'troops' ? roster[0] : 'hq');
    setTab(value);
  };
  return <section className="aw-management" role="dialog" aria-modal="true" aria-label="Quản lý lực lượng">
    <header className="aw-tools">
      <button onClick={close}><ArrowLeft size={19} />Sảnh</button>
      <nav>
        {([['troops', 'Binh chủng'], ['structures', 'Công trình'], ['rank', 'Quân hàm']] as const).map(([id, label]) =>
          <button key={id} aria-pressed={tab === id} onClick={() => changeTab(id)}>{label}</button>)}
      </nav>
      <span className="aw-points"><Wrench size={16} />{remaining} điểm</span>
    </header>
    {warning && <p className="aw-warning">Không lưu được trên thiết bị. Thay đổi chỉ có hiệu lực trong phiên này.</p>}
    {tab === 'rank' ? <RankChart data={data} /> : <div className="aw-research">
      <aside key={tab} className="aw-roster">
        <button className="aw-switch" onClick={() => {
          const faction = data.faction === 'kc' ? 'ld' : 'kc';
          if (tab === 'troops') select(ROSTER[faction][roster.findIndex(k => k === kind)] ?? ROSTER[faction][0]);
          save({...data, faction});
        }}>⇄ {FACTIONS[data.faction]}</button>
        {list.map(k => <button key={k} onClick={() => select(k)} aria-pressed={kind === k}>
          <Portrait kind={k} faction={data.faction} /><span>{k === 'super' ? profile(k,{},data.faction).name : SPECS[k].name}<small>{spentLevels(data.upgrades[k] ?? {})} / {rank.total} cấp</small></span>
          <ChevronRight size={16} />
        </button>)}
      </aside>
      <div className="aw-sheet" key={kind}>
        <div className="aw-file">
          <Portrait kind={kind} faction={data.faction} />
          <div>
            <span className="aw-caption">{rank.name} · {spent}/{rank.total} cấp</span>
            <h2>{spec.name}</h2>
            {spec.speed > 0 && <strong>{spec.role} · </strong>}
            <b>{ability(spec)}</b>
            <p>{spec.detail}{spec.air && (spec.group === 4 || spec.tier === 1) && ' Nhận thêm 20% sát thương từ phòng không chuyên dụng.'}
              {kind === 'runway' && ' Mỗi cấp sửa chữa cũng tăng 6% tốc độ nạp đạn.'}</p>
            {spec.cost > 0 && <small>{spec.cost} tiếp tế · {spec.seconds} giây cơ bản{spec.qs > 0 && ` · ${spec.qs} QS`}</small>}
          </div>
        </div>
        {!!spec.speed && <Compare kind={kind as Unit} />}
        {spec.upgrades && <div className="aw-upgrades">
          {kind === 'hq' && <span>Cấp 1 · 20 QS</span>}
          {spec.upgrades.map(([cost,seconds], i) => <span key={i}>Cấp {i+2} · {cost} TN · {seconds}s · {kind === 'hq' ?
            HQ_CAP[i+1] + ' QS' : 'HQ ' + (spec.hq + i + 1)}</span>)}
        </div>}
        {spec.gun && <div className="aw-matchups" aria-label="Hệ số sát thương theo mục tiêu">
          {TARGETS.map((group,i) => <span key={group}>{group}
            <b data-factor={spec.factors[i] >= 100 ? 'strong' : 'weak'}>{spec.factors[i] ? spec.factors[i] + '%' : '—'}</b>
          </span>)}
        </div>}
        <div className="aw-tech-title">
          <strong>Nâng cấp chỉ số</strong>
          <span>Trần cấp {rank.cap} · Nút trừ hoàn đủ điểm</span>
        </div>
        {statsOf(kind).map(stat => {
          const lv = levels[stat] ?? 0, cost = price(lv);
          const next = profile(kind, { ...levels, [stat]: lv + 1 },data.faction);
          const blocked = lv >= rank.cap || spent >= rank.total;
          const [name, unit] = stat === 'cycle' && kind === 'super' ? ['Thời gian nạp','giây'] : labels[stat];
          return <div className="aw-stat" key={stat}>
            <span>{name}<small>Cấp {lv}/{rank.cap}</small></span>
            <span><b>{statText(spec, stat)}</b>{!blocked && <em> → {statText(next, stat)}</em>}<small>{unit}</small></span>
            <button disabled={!lv} onClick={() => save(research(data, kind, stat, -1))}
              aria-label={'Hoàn điểm ' + name}><Minus size={15} /></button>
            <button disabled={blocked || remaining < cost} onClick={() => save(research(data, kind, stat, 1))}
              aria-label={'Nâng ' + name + ' tốn ' + cost + ' điểm'}>
              {blocked ? <><Lock size={13} />Trần</> : <><Plus size={14} />{cost} đ</>}
            </button>
          </div>;
        })}
        <p className="aw-fine">
          {spent >= rank.total && rank.index < RANKS.length - 1 ? 'Hãy thăng bậc hoặc hoàn điểm để đổi hướng nghiên cứu. ' : ''}
          {spec.damage > 0 && <>DPS cơ bản {(spec.damage/spec.cycle).toLocaleString('vi-VN',{maximumFractionDigits:1})} · </>}
          Máu hiệu dụng {Math.round(spec.hp*(1+spec.armor/100))}. Nâng cấp áp dụng từ trận kế tiếp.
          Giáp hiện giảm {(spec.armor * 100 / (100 + spec.armor)).toFixed(1).replace('.', ',')}% sát thương nhận vào.
        </p>
        {spent > 0 && <button className="aw-refund" onClick={() => save({...data,upgrades:{...data.upgrades,[kind]:{}}})}>
          Hoàn toàn bộ điểm của {spec.name}</button>}
      </div>
    </div>}
  </section>;
}
