import type { TrainingDifficulty, TrainingGameId } from "../../game/types";
import { TRAINING_DIFFICULTIES } from "../../game/training/trainingConfig";
import { getSignalCommandConfig } from "../../game/training/signalCommand/signalCommandConfig";
import { FORMATION_CONFIGS } from "../../game/training/formationAssembly/formationConfig";
import { EASY_RADAR_CONFIG, MEDIUM_RADAR_CONFIG, HARD_RADAR_CONFIG } from "../../game/training/radarTracking/radarTypes";
import { SHOOTING_DIFFICULTY_CONFIGS } from "../../game/training/shootingRange/shootingConfig";

const RADAR_CONFIGS = { easy: EASY_RADAR_CONFIG, medium: MEDIUM_RADAR_CONFIG, hard: HARD_RADAR_CONFIG };

type TrainingProgram = {
  color: string;
  skill: string;
  instruction: string;
  details: (difficulty: TrainingDifficulty) => string;
};

export const PROGRAMS: Record<TrainingGameId, TrainingProgram> = {
  march_rhythm: {
    color: "#ffca78",
    skill: "Cảm nhịp",
    instruction: "Chạm đúng làn khi nốt nhạc tới vạch. Giữ tay đến hết nốt dài.",
    details: (difficulty) => {
      const { laneCount, activeDurationRangeMs: [min, max] } = TRAINING_DIFFICULTIES[difficulty];
      return `${laneCount} làn · ${min / 1000}–${max / 1000} giây`;
    },
  },
  signal_command: {
    color: "#78ceff",
    skill: "Trí nhớ",
    instruction: "Ghi nhớ chuỗi tín hiệu rồi nhập lại theo yêu cầu của từng vòng.",
    details: (difficulty) => {
      const cfg = getSignalCommandConfig(difficulty);
      return `${cfg.roundCount} vòng · Bảng ${cfg.boardRows}×${cfg.boardColumns} · ${cfg.signalCount} tín hiệu`;
    },
  },
  formation_assembly: {
    color: "#b8a6ff",
    skill: "Không gian",
    instruction: "Quan sát đội hình mẫu rồi xếp từng quân về đúng vị trí.",
    details: (difficulty) => {
      const cfg = FORMATION_CONFIGS[difficulty];
      return `${cfg.roundCount} vòng · Lưới ${cfg.gridRows}×${cfg.gridColumns} · ${cfg.orientationEnabled ? "Có xoay hướng" : "Chỉ xếp vị trí"}`;
    },
  },
  radar_tracking: {
    color: "#66e6be",
    skill: "Quan sát",
    instruction: "Theo dõi các tín hiệu được đánh dấu khi chúng di chuyển, sau đó chọn lại đúng mục tiêu.",
    details: (difficulty) => {
      const { targetCounts, roundCount, occlusion } = RADAR_CONFIGS[difficulty];
      const min = Math.min(...targetCounts);
      const max = Math.max(...targetCounts);
      return `${roundCount} vòng · ${min === max ? min : `${min}–${max}`} mục tiêu${occlusion ? " · Có nhiễu" : ""}`;
    },
  },
  gomoku_infinite: {
    color: "#f8a6cf",
    skill: "Chiến thuật",
    instruction: "Đấu với máy trên bàn cờ vô hạn. Nối năm quân thành một hàng trước đối thủ.",
    details: () => "Chọn quân của bạn",
  },
  shooting_range: {
    color: "#ff9985",
    skill: "Phản xạ",
    instruction: "Ngắm vào tâm bia di động và căn thời điểm bắn để đạt đủ điểm và độ chính xác.",
    details: (difficulty) => {
      const cfg = SHOOTING_DIFFICULTY_CONFIGS[difficulty];
      return `${cfg.maxTargetsSpawned} bia · ${cfg.durationMs / 1000} giây · ${cfg.minScoreToWin} điểm · Chính xác ${Math.round(cfg.minAccuracyToWin * 100)}%`;
    },
  },
};

export const PROGRAM_IDS = Object.keys(PROGRAMS) as TrainingGameId[];
export const DIFFICULTIES = Object.values(TRAINING_DIFFICULTIES);
