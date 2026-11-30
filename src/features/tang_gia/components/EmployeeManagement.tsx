import React, { useState } from 'react';
import { AppModal, ModalButton, OverlayBody, OverlayFooter, OverlayHeader } from '../../../components/overlay/AppOverlay';
import type { GameState, RankStep } from '../../../game/types';
import type { FarmAssignment } from '../farmWorkerTypes';
import { createFarmWorker, FARM_DAILY_WAGE, FARM_DAY_MS, FARM_TASKS } from '../farmWorkerConfig';
import { createFullAutoFarmAssignment, farmWorkerDailyWage } from '../farmWorkerEngine';
import { ANIMAL_CATALOG, CROP_CATALOG, FEED_CATALOG, FERTILIZER_CATALOG } from '../farmCatalog';
import { rankAtLeast, getAnimalCapacity } from '../farmEngine';
import { isXpBarFull } from '../../../game/xpProgression';
import { mobileCountdown } from '../mobile/FarmMobileAdapter';

export function EmployeeManagement({ state, rank, now, onClose, onConfirm, onLocate }: {
  state: GameState; rank: RankStep; now: number; onClose(): void; onConfirm(a: FarmAssignment): void; onLocate(follow: boolean): void;
}) {
  const [tab, setTab] = useState<'manage' | 'history'>('manage');
  const farm = state.farm!, worker = farm.worker ?? createFarmWorker(now);
  const [reserve, setReserve] = useState<number>(() =>
    worker.status === 'employed' && worker.assignment.restock.confirmed
      ? worker.assignment.restock.reserve
      : FARM_DAILY_WAGE
  );

  const daily = FARM_DAILY_WAGE;
  const currentDaily = farmWorkerDailyWage(worker.assignment);
  const accrued = worker.wageUnits / FARM_DAY_MS + (worker.status === 'employed' ? Math.max(0, Math.min(now, worker.nextPayrollAt) - worker.wageUpdatedAt) * currentDaily / FARM_DAY_MS : 0);
  const projected = worker.status === 'employed' ? accrued + Math.max(0, worker.nextPayrollAt - now) * daily / FARM_DAY_MS : daily;
  const eligible = rankAtLeast(rank, { familyId: 'junior_1', tier: 1 });
  const taskName = FARM_TASKS.find(x => x.id === worker.action?.task)?.name;
  const status = worker.status === 'departed'
    ? 'Đã nghỉ'
    : worker.status === 'unhired'
      ? 'Chưa tuyển'
      : worker.action
        ? now < worker.action.arrivedAt ? 'Đang di chuyển' : 'Đang làm việc'
        : worker.blocked.length ? 'Đang chờ điều kiện' : 'Tự động tuần vườn';
  const number = (value: number) => value.toLocaleString('vi-VN', { maximumFractionDigits: 2 });

  const bestCrop = [...CROP_CATALOG].reverse().find(x => rankAtLeast(rank, x.requiredRank));
  const bestFert = [...FERTILIZER_CATALOG].reverse().find(x => rankAtLeast(rank, x.requiredRank));
  const bestFeed = [...FEED_CATALOG].reverse().find(x => rankAtLeast(rank, x.requiredRank));
  const bestAnimal = [...ANIMAL_CATALOG].reverse().find(x => rankAtLeast(rank, x.requiredRank));
  const animalCapacity = getAnimalCapacity(rank);

  return (
    <AppModal theme="farm" archetype="transaction" onClose={onClose} closeOnBackdrop labelledBy="farm-employee-title">
      <OverlayHeader>
        <h2 id="farm-employee-title" className="text-xl font-bold">Nông Dân Tăng Gia</h2>
        <p>{status}{taskName ? ` · ${taskName} · ${worker.action?.target} · ${mobileCountdown(worker.action!.endsAt - now)}` : ''}</p>
      </OverlayHeader>

      <nav className="farm-employee-tabs" aria-label="Quản lý nông dân">
        {([['manage', 'Quản lý'], ['history', 'Thu chi']] as const).map(([id, label]) => (
          <button type="button" key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>
        ))}
      </nav>

      <OverlayBody>
        <div className="farm-employee space-y-3 text-sm">
          {!eligible && <p className="text-amber-300">Mở khóa tại Thiếu Úy.</p>}

          <details open className="rounded-xl border border-slate-600 p-3 space-y-2">
            <summary className="farm-wage-summary">Lương cố định {daily} vàng/ngày · Ví {number(farm.gold)} vàng</summary>
            <p>Ví Tăng Gia: <strong>{number(farm.gold)} vàng</strong> · Mức lương: <strong>{daily} vàng/24h</strong> (giữ nguyên kể từ ngày thuê)</p>
            <p>Lương đã tích lũy: {number(accrued)} vàng · Dự kiến kỳ này: {number(projected)} vàng</p>
            {worker.status === 'employed'
              ? <p>Kỳ trả lương kế tiếp: {new Date(worker.nextPayrollAt).toLocaleString('vi-VN')} · còn {mobileCountdown(worker.nextPayrollAt - now)}</p>
              : <p>Không trừ vàng khi tuyển. Kỳ lương đầu tiên đến hạn đúng 24 giờ sau lúc thuê.</p>}
            {worker.status === 'departed' && (
              <p className="text-rose-300">Đã nghỉ lúc {new Date(worker.departedAt!).toLocaleString('vi-VN')} do thiếu {worker.unpaidGold} vàng. Không truy thu khi tuyển lại.</p>
            )}
            <div className="flex gap-2">
              <ModalButton onClick={() => onLocate(false)}>Đến vị trí</ModalButton>
              <ModalButton onClick={() => onLocate(true)}>Theo dõi</ModalButton>
            </div>
          </details>

          {farm.gold < projected && (
            <p className="text-amber-300">Ví hiện tại thiếu khoảng {number(projected - farm.gold)} vàng cho kỳ lương sắp tới.</p>
          )}
          {isXpBarFull(state) && (
            <p className="text-amber-300">Thu hoạch &amp; bán trứng tạm dừng do EXP đã đầy — nông dân vẫn chăm vườn, tưới tiêu và nuôi chuồng.</p>
          )}

          {tab === 'manage' && (
            <>
              <fieldset className="space-y-2">
                <legend className="font-bold">Tự động toàn diện Tăng Gia</legend>
                <p className="text-slate-300 leading-relaxed">
                  Nông dân tự động thực hiện toàn bộ công việc để phát triển kinh tế: tự mua hạt giống, phân bón, thức ăn và vật nuôi tốt nhất theo quân hàm cao nhất; gieo trồng lần lượt từng ô đất; tưới nước, diệt sâu, bón phân, thu hoạch, chăm chuồng và bán trứng.
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="rounded-lg bg-slate-800/80 p-2">
                    <span className="text-slate-400 block">Giống ưu tiên</span>
                    <strong className="text-emerald-300">{bestCrop?.name ?? 'Chưa mở'}</strong>
                  </div>
                  <div className="rounded-lg bg-slate-800/80 p-2">
                    <span className="text-slate-400 block">Phân bón ưu tiên</span>
                    <strong className="text-sky-300">{bestFert?.name ?? 'Chưa mở'}</strong>
                  </div>
                  <div className="rounded-lg bg-slate-800/80 p-2">
                    <span className="text-slate-400 block">Thức ăn chuồng</span>
                    <strong className="text-amber-300">{bestFeed?.name ?? 'Cơ bản'}</strong>
                  </div>
                  <div className="rounded-lg bg-slate-800/80 p-2">
                    <span className="text-slate-400 block">Vật nuôi ({animalCapacity} ô)</span>
                    <strong className="text-yellow-200">{bestAnimal?.name ?? 'Gà'}</strong>
                  </div>
                </div>
              </fieldset>

              <fieldset className="space-y-2">
                <legend className="font-bold">Bảo vệ tiền lương</legend>
                <label className="block">
                  Giữ lại tối thiểu khi tự mua vật tư (vàng)
                  <input
                    type="number"
                    min="0"
                    value={reserve}
                    onChange={e => setReserve(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                  />
                </label>
                <ModalButton onClick={() => setReserve(Math.ceil(projected))}>
                  Đề xuất giữ {Math.ceil(projected)} vàng cho kỳ lương
                </ModalButton>
              </fieldset>
            </>
          )}

          {worker.blocked.length > 0 && (
            <section>
              <h3 className="font-bold">Ghi chú vận hành</h3>
              {worker.blocked.map(reason => <p className="text-amber-200" key={reason}>{reason}</p>)}
            </section>
          )}

          {tab === 'history' && (
            <>
              {worker.offlineSummary && (
                <section className="rounded-xl bg-slate-800 p-3">
                  <h3 className="font-bold">Trong lúc vắng mặt</h3>
                  <p>{worker.offlineSummary.actions} việc · +{number(worker.offlineSummary.gold)} vàng · +{number(worker.offlineSummary.xp)} EXP thực nhận</p>
                  <p>Vật tư: {number(worker.offlineSummary.supplies)} vàng · Lương: {number(worker.offlineSummary.wages)} vàng</p>
                </section>
              )}
              <section>
                <h3 className="font-bold">Tổng kết</h3>
                <p>{worker.totals.actions} việc · thu {number(worker.totals.gold)} vàng · {number(worker.totals.xp)} EXP thực nhận</p>
                <p>Đã chi {number(worker.totals.wages)} vàng lương và {number(worker.totals.supplies)} vàng vật tư.</p>
              </section>
              <details>
                <summary className="min-h-11 cursor-pointer">Lịch sử thu chi gần nhất</summary>
                {[...worker.log].reverse().map((entry, i) => (
                  <p className="py-1 border-b border-slate-700" key={`${entry.at}-${i}`}>
                    {new Date(entry.at).toLocaleString('vi-VN')} · {entry.message}
                  </p>
                ))}
              </details>
            </>
          )}
        </div>
      </OverlayBody>

      <OverlayFooter>
        <ModalButton onClick={onClose}>Đóng</ModalButton>
        <ModalButton disabled={!eligible} onClick={() => onConfirm(createFullAutoFarmAssignment(reserve))}>
          {worker.status === 'employed' ? 'Lưu cài đặt' : `Thuê Nông Dân (${daily} vàng/ngày)`}
        </ModalButton>
      </OverlayFooter>
    </AppModal>
  );
}
