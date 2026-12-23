import { ChevronRight, ChevronsUp, Settings2 } from "lucide-react";
import type { GameState } from "../game/types";
import { getPlayerRank } from "../game/selectors";
import { Avatar } from "./Avatar";
import "../styles/player-header.css";

type PlayerHeaderProps = {
  state: GameState;
  onProfile: () => void;
};

export function PlayerHeader({ state, onProfile }: PlayerHeaderProps) {
  const rank = getPlayerRank(state);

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
          <span className="player-profile-link">
            <Settings2 size={16} aria-hidden="true" /> Hồ sơ <ChevronRight size={15} aria-hidden="true" />
          </span>
        </button>
      </div>
    </header>
  );
}
