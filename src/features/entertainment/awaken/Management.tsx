import React, { useState } from 'react';
import { ArrowLeft, ChevronRight, ChevronsUp, Lock, Minus, Plus, Star, Wrench } from 'lucide-react';
import { BUILDINGS, SPECS, TROOPS, type Kind } from './arsenal';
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

function RankChart({ data }: { data: Career }) {
  const rank = rankOf(data.stars), next = RANKS[rank.index + 1];
  return <div className="aw-ranks">
    <aside>
      <div className="aw-caption">QUÂN HÀM · {rank.index + 1}/{RANKS.length}</div>
      <h2>{rank.name}</h2>
      <b>★ {data.stars} sao · Máy {difficulty(rank.index).label}</b>
      <p>{next ? 'Cần thêm ' + (next.stars - data.stars) + ' sao để lên ' + next.name + '.' : 'Đã đạt quân hàm cao nhất.'}</p>
      <p>Thắng một trận nhận 2 sao. Chiếm ít nhất một trạm và giữ sở chỉ huy còn từ 60% máu trở lên, mỗi mục tiêu thêm 1 sao khi thắng.</p>
      <p>Mỗi sao cho 2 điểm nghiên cứu. Mỗi lần thăng bậc thêm 2 điểm và tăng giới hạn tổng nâng cấp của từng loại. Sau mỗi 5 bậc, giới hạn từng chỉ số tăng 1.</p>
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
  const [kind, select] = useState<Kind>('rifle');
  const list: readonly Kind[] = tab === 'troops' ? TROOPS : BUILDINGS;
  const levels = data.upgrades[kind] ?? {};
  const rank = rankOf(data.stars), spec = profile(kind, levels);
  const spent = spentLevels(levels), remaining = credits(data);
  const changeTab = (value: Tab) => {
    if (value === tab) return;
    if (value !== 'rank') select(value === 'troops' ? 'rifle' : 'hq');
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
        {list.map(k => <button key={k} onClick={() => select(k)} aria-pressed={kind === k}>
          <Portrait kind={k} /><span>{SPECS[k].name}<small>{spentLevels(data.upgrades[k] ?? {})} / {rank.total} cấp</small></span>
          <ChevronRight size={16} />
        </button>)}
      </aside>
      <div className="aw-sheet" key={kind}>
        <div className="aw-file">
          <Portrait kind={kind} />
          <div>
            <span className="aw-caption">{rank.name} · {spent}/{rank.total} cấp</span>
            <h2>{spec.name}</h2>
            <b>{ability(spec)}</b>
            <p>{spec.role}</p>
            {spec.cost > 0 && <small>{spec.cost} tiếp tế · {spec.seconds} giây cơ bản</small>}
          </div>
        </div>
        <div className="aw-tech-title">
          <strong>Nâng cấp chỉ số</strong>
          <span>Trần cấp {rank.cap} · Nút trừ hoàn đủ điểm</span>
        </div>
        {statsOf(kind).map(stat => {
          const lv = levels[stat] ?? 0, cost = price(lv);
          const next = profile(kind, { ...levels, [stat]: lv + 1 });
          const blocked = lv >= rank.cap || spent >= rank.total;
          const [name, unit] = labels[stat];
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
          Nâng cấp được lưu ngay và áp dụng từ trận kế tiếp. Các chỉ số chưa tính nâng cấp tạm thời trong trận.
          Giáp hiện giảm {(spec.armor * 100 / (100 + spec.armor)).toFixed(1).replace('.', ',')}% sát thương nhận vào.
        </p>
      </div>
    </div>}
  </section>;
}
