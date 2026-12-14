import React, { useState } from 'react';
import {
  AppModal,
  ModalButton,
  OverlayBody,
  OverlayFooter,
  OverlayHeader,
} from '../../../components/overlay/AppOverlay';
import type { GameState, RankStep } from '../../../game/types';
import type { FarmAssignment } from '../farmWorkerTypes';
import { createFarmWorker, FARM_DAILY_WAGE, FARM_DAY_MS, FARM_TASKS } from '../farmWorkerConfig';
import { createFullAutoFarmAssignment, farmWorkerDailyWage } from '../farmWorkerEngine';
import { ANIMAL_CATALOG, CROP_CATALOG, FEED_CATALOG, FERTILIZER_CATALOG } from '../farmCatalog';
import { rankAtLeast, getAnimalCapacity } from '../farmEngine';
import { isXpBarFull } from '../../../game/xpProgression';
import { farmCountdown } from '../farmClock';
import { Stamp } from '../illustrated/Stamp';
import { X, MapPin, Footprints, ClipboardList, BookOpen } from 'lucide-react';
import './farm-market.css';

const localDate = (at: number) =>
  new Date(at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour12: false });

export function EmployeeManagement({
  state,
  rank,
  now,
  onClose,
  onConfirm,
  onLocate,
}: {
  state: GameState;
  rank: RankStep;
  now: number;
  onClose(): void;
  onConfirm(a: FarmAssignment): void;
  onLocate(follow: boolean): void;
}) {
  const [tab, setTab] = useState<'manage' | 'history'>('manage');
  const farm = state.farm!,
    worker = farm.worker ?? createFarmWorker(now);
  const [reserve, setReserve] = useState<number>(() =>
    worker.status === 'employed' && worker.assignment.restock.confirmed
      ? worker.assignment.restock.reserve
      : FARM_DAILY_WAGE,
  );

  const daily = FARM_DAILY_WAGE;
  const currentDaily = farmWorkerDailyWage(worker.assignment);
  const accrued =
    worker.wageUnits / FARM_DAY_MS +
    (worker.status === 'employed'
      ? (Math.max(0, Math.min(now, worker.nextPayrollAt) - worker.wageUpdatedAt) * currentDaily) / FARM_DAY_MS
      : 0);
  const projected =
    worker.status === 'employed'
      ? accrued + (Math.max(0, worker.nextPayrollAt - now) * daily) / FARM_DAY_MS
      : daily;
  const eligible = rankAtLeast(rank, { familyId: 'junior_1', tier: 1 });
  const taskName = FARM_TASKS.find((x) => x.id === worker.action?.task)?.name;
  const status =
    worker.status === 'departed'
      ? 'Đã nghỉ'
      : worker.status === 'unhired'
        ? 'Chưa tuyển'
        : worker.action
          ? now < worker.action.arrivedAt
            ? 'Đang di chuyển'
            : 'Đang làm việc'
          : worker.blocked.length
            ? 'Đang chờ điều kiện'
            : 'Tự động tuần vườn';
  const number = (value: number) => value.toLocaleString('vi-VN', { maximumFractionDigits: 2 });

  const bestCrop = [...CROP_CATALOG].reverse().find((x) => rankAtLeast(rank, x.requiredRank));
  const bestFert = [...FERTILIZER_CATALOG].reverse().find((x) => rankAtLeast(rank, x.requiredRank));
  const bestFeed = [...FEED_CATALOG].reverse().find((x) => rankAtLeast(rank, x.requiredRank));
  const bestAnimal = [...ANIMAL_CATALOG].reverse().find((x) => rankAtLeast(rank, x.requiredRank));
  const animalCapacity = getAnimalCapacity(rank);

  return (
    <AppModal
      theme="farm"
      archetype="transaction"
      inheritCommandArt={false}
      overlayClassName="farm-market farm-staff"
      onClose={onClose}
      closeOnBackdrop
      labelledBy="farm-employee-title"
    >
      <OverlayHeader className="flex items-center">
        <div className="modal-status-icon">
          <Stamp subject={{ kind: 'portrait' }} className="farm-market-art" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="farm-employee-title" className="modal-title">
            Nông dân
          </h2>
          <p className="modal-copy">
            {status}
            {taskName &&
              worker.action &&
              ` · ${taskName} · ${worker.action.target} · ${farmCountdown(worker.action.endsAt - now)}`}
          </p>
        </div>
        <ModalButton variant="icon" onClick={onClose} aria-label="Đóng quản lý nông dân">
          <X size={18} />
        </ModalButton>
      </OverlayHeader>

      <nav className="farm-employee-tabs" aria-label="Quản lý nông dân">
        {(
          [
            ['manage', 'Quản lý'],
            ['history', 'Thu chi'],
          ] as const
        ).map(([id, label]) => (
          <button type="button" key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
            {id === 'manage' ? <ClipboardList size={16} /> : <BookOpen size={16} />} {label}
          </button>
        ))}
      </nav>

      <OverlayBody key={tab}>
        <div className="farm-employee space-y-3 text-sm">
          {!eligible && <p className="text-amber-300">Mở khóa tại Thiếu Úy.</p>}

          <section className="farm-payroll">
            <div className="farm-ledger">
              <div>
                <span>Ví Tăng Gia</span>
                <strong>{number(farm.gold)} vàng</strong>
              </div>
              <div>
                <span>Lương mỗi ngày</span>
                <strong>{number(daily)} vàng</strong>
              </div>
            </div>
            {worker.status === 'employed' ? (
              <>
                <p>
                  Kỳ lương tới sau <strong>{farmCountdown(worker.nextPayrollAt - now)}</strong> ·{' '}
                  {localDate(worker.nextPayrollAt)}
                </p>
                <progress
                  aria-label="Tiến độ kỳ lương"
                  max={FARM_DAY_MS}
                  value={Math.max(0, FARM_DAY_MS - (worker.nextPayrollAt - now))}
                />
                <p>
                  Đã tích lũy {number(accrued)} vàng · Dự kiến trả {number(projected)} vàng
                </p>
                <div className="farm-locate">
                  <ModalButton onClick={() => onLocate(false)}>
                    <MapPin size={16} />
                    Đến vị trí
                  </ModalButton>
                  <ModalButton onClick={() => onLocate(true)}>
                    <Footprints size={16} />
                    Theo dõi
                  </ModalButton>
                </div>
              </>
            ) : (
              <p>Kỳ lương đầu tiên đến hạn 24 giờ sau khi thuê. Bạn chưa cần trả ngay.</p>
            )}
            {worker.status === 'departed' && (
              <p className="text-rose-300">
                Đã nghỉ lúc {localDate(worker.departedAt!)} do thiếu {worker.unpaidGold} vàng. Không truy thu khi
                tuyển lại.
              </p>
            )}
          </section>

          {farm.gold < projected && (
            <p className="text-amber-300">
              Ví hiện tại thiếu khoảng {number(projected - farm.gold)} vàng cho kỳ lương sắp tới.
            </p>
          )}
          {isXpBarFull(state) && (
            <p className="text-amber-300">
              Thu hoạch &amp; bán trứng tạm dừng do EXP đã đầy — nông dân vẫn chăm vườn, tưới tiêu và nuôi chuồng.
            </p>
          )}

          {tab === 'manage' && (
            <>
              <fieldset className="space-y-2">
                <legend>Vật tư ưu tiên</legend>
                <p className="text-slate-300 leading-relaxed">
                  Nông dân chọn vật tư tốt nhất theo quân hàm, chăm vườn, nuôi gia cầm, thu hoạch và bán trứng.
                </p>
                <div className="farm-supplies grid grid-cols-2 gap-2 pt-1">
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
                    inputMode="numeric"
                    min="0"
                    value={reserve}
                    onChange={(e) => setReserve(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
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
              {worker.blocked.map((reason) => (
                <p className="text-amber-200" key={reason}>
                  {reason}
                </p>
              ))}
            </section>
          )}

          {tab === 'history' && (
            <>
              {worker.offlineSummary && (
                <section className="rounded-xl bg-slate-800 p-3">
                  <h3 className="font-bold">Trong lúc vắng mặt</h3>
                  <p>
                    {worker.offlineSummary.actions} việc · +{number(worker.offlineSummary.gold)} vàng · +
                    {number(worker.offlineSummary.xp)} EXP thực nhận
                  </p>
                  <p>
                    Vật tư: {number(worker.offlineSummary.supplies)} vàng · Lương:{' '}
                    {number(worker.offlineSummary.wages)} vàng
                  </p>
                </section>
              )}
              <section>
                <h3 className="font-bold">Tổng kết</h3>
                <p>
                  {worker.totals.actions} việc · thu {number(worker.totals.gold)} vàng · {number(worker.totals.xp)}{' '}
                  EXP thực nhận
                </p>
                <p>
                  Đã chi {number(worker.totals.wages)} vàng lương và {number(worker.totals.supplies)} vàng vật tư.
                </p>
              </section>
              <details>
                <summary className="min-h-11 cursor-pointer">Lịch sử thu chi gần nhất</summary>
                {[...worker.log].reverse().map((entry, i) => (
                  <p className="py-1 border-b border-slate-700" key={`${entry.at}-${i}`}>
                    {localDate(entry.at)} · {entry.message}
                  </p>
                ))}
              </details>
            </>
          )}
        </div>
      </OverlayBody>

      <OverlayFooter>
        <ModalButton onClick={onClose}>Đóng</ModalButton>
        {tab === 'manage' && (
          <ModalButton
            variant="primary"
            disabled={!eligible}
            onClick={() => onConfirm(createFullAutoFarmAssignment(reserve))}
          >
            {worker.status === 'employed' ? 'Lưu cài đặt' : `Thuê Nông Dân (${daily} vàng/ngày)`}
          </ModalButton>
        )}
      </OverlayFooter>
    </AppModal>
  );
}
