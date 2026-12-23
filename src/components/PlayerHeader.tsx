import { ChevronRight, ChevronsUp, Zap } from "lucide-react";
import type { GameState } from "../game/types";
import { ensureEnergyState, getEnergyVisuals, isEnergyActive } from "../game/energyEngine";
import { getPlayerRank } from "../game/selectors";
import { Avatar } from "./Avatar";
import "../styles/player-header.css";

type PlayerHeaderProps = {
  state: GameState;
  onProfile: () => void;
};

export function PlayerHeader({ state, onProfile }: PlayerHeaderProps) {
  const rank = getPlayerRank(state);
  const active = isEnergyActive(state, state.time.currentEarningMode);
  const percent = Math.max(0, Math.min(100, ensureEnergyState(state).percent));
  const energy = getEnergyVisuals(percent, active);

  return (
    <header data-app-hud className="player-header">
      <div className="player-header__inner">
        <button type="button" className="player-identity" onClick={onProfile}
          aria-label={`Mở hồ sơ và cài đặt của ${state.player.displayName}, ${rank.displayName}`}>
          <span className="player-portrait"><Avatar seed={state.player.avatarSeed} size={42} /></span>
          <span className="player-names">
            <strong>{state.player.displayName}</strong>
            <span><ChevronsUp size={15} aria-hidden="true" />{rank.displayName}</span>
          </span>
          <ChevronRight size={16} aria-hidden="true" />
        </button>

        <div className="player-energy" title={active ? energy.label : "Tạm dừng tăng tốc XP"}>
          <div className="player-energy__values">
            <span className={energy.textColor}>
              <Zap size={15} fill="currentColor" aria-hidden="true" />
              <span className="player-energy__label">Năng lượng</span>
              {Math.round(percent)}%
            </span>
            <strong>{active ? `XP ×${energy.multiplier}` : "Tạm dừng"}</strong>
          </div>
          <div className="player-energy__meter" role="meter" aria-label="Năng lượng"
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)}>
            <div className={energy.bgColor} style={{ width: `${percent}%` }} />
          </div>
        </div>
      </div>
    </header>
  );
}
