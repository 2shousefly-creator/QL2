import { farmClock, farmCountdown } from "../farmClock";
import React from "react";
import { Clock, Sparkles, X } from "lucide-react";
import {
  CanonicalWeatherSlot,
  moisturePerFarmHour,
  getWeatherMoistureDescription,
  getWeatherPresentation,
  SEASON_METADATA,
} from "../weatherEngine";
import { AppModal, ModalButton, OverlayBody, OverlayHeader } from "../../../components/overlay/AppOverlay";

interface WeatherModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSlot: CanonicalWeatherSlot;
}

export const WeatherModal: React.FC<WeatherModalProps> = ({
  isOpen,
  onClose,
  currentSlot,
}) => {
  if (!isOpen) return null;

  const season = SEASON_METADATA[currentSlot.season];
  const weather = getWeatherPresentation(currentSlot.weather, currentSlot.season);
  const moistureRate = moisturePerFarmHour(
    currentSlot.season,
    currentSlot.phase,
    currentSlot.weather
  );

  return (
    <AppModal theme="farm" archetype="info"
      onClose={onClose}
      closeOnBackdrop
      labelledBy="weather-modal-title"
    >
        <OverlayHeader className="flex items-start justify-between">
          <div>
            <h2 id="weather-modal-title" className="modal-title">Mùa & Thời Tiết</h2>
            <p className="modal-copy">Giờ Tăng Gia ×2 · {farmClock(currentSlot.endMs - currentSlot.remainingMs)}</p>
          </div>
          <ModalButton variant="icon"
            onClick={onClose}
            aria-label="Đóng thông tin thời tiết"
          >
            <X className="h-4 w-4" />
          </ModalButton>
        </OverlayHeader>

        <OverlayBody>

        <div className={`space-y-2 rounded-2xl border border-slate-700 bg-gradient-to-br ${weather.bgClass} p-4`}>
          <div className="text-sm font-semibold">{season.icon} {season.name}</div>
          <div className="text-sm font-bold">
            {currentSlot.phase === "day" ? "☀️ Ban ngày" : "🌙 Ban đêm"}
          </div>
          <div className="text-sm font-bold">{weather.icon} {weather.name}</div>
          <div className="text-xs font-semibold text-[var(--modal-text)]">
            {getWeatherMoistureDescription(
              currentSlot.season,
              currentSlot.phase,
              currentSlot.weather
            )}
          </div>
          <div className="flex items-center justify-between border-t border-slate-700/60 pt-2 text-xs text-[var(--modal-muted)]">
            <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> Đổi thời tiết sau</span>
            <span className="font-mono font-bold text-[var(--modal-reward)]">
              {farmCountdown(currentSlot.remainingMs)}
            </span>
          </div>
        </div>

        <div className="space-y-2 rounded-2xl border border-slate-700 bg-slate-800/60 p-3 text-xs text-[var(--modal-text)]">
          <div className="font-semibold text-[var(--modal-reward)]">Tác động hiện tại</div>
          <p>{weather.fullDesc}</p>
          <p className="font-semibold text-[var(--modal-info)]">
            Độ ẩm đất: {moistureRate > 0 ? "+" : ""}{moistureRate}/giờ
          </p>
        </div>

        <div className="flex items-start gap-2 rounded-2xl border border-amber-600/30 bg-amber-950/30 p-3 text-xs text-[var(--modal-reward)]">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--modal-reward)]" />
          <span>Ngày bắt đầu lúc 06:00, đêm lúc 18:00. Mỗi 12 giờ Tăng Gia bằng 6 giờ thực. Mỗi mùa kéo dài 14 ngày Tăng Gia, kể cả khi bạn rời game.</span>
        </div>
        </OverlayBody>
    </AppModal>
  );
};
