import type { ExamItem, Difficulty, ExamGroup } from "./questions/types";
import { RANK_FAMILIES } from "./rankFamilies";
import { questionsPart0 } from "./questions/part0_1_500";
import { questionsPart0b } from "./questions/part0b_501_1000";
import { questionsPart0c } from "./questions/part0c_1001_1500";
import { questionsPart0d } from "./questions/part0d_1501_2000";
import { questionsPart0e } from "./questions/part0e_2001_2500";
import { questionsPart0f } from "./questions/part0f_2501_2810";
import { questionsPart1 } from "./questions/part1_2811_3500";
import { questionsPart2 } from "./questions/part2_3501_4200";
import { questionsPart3 } from "./questions/part3_4201_5000";
import { questionsPart4 } from "./questions/part4_5001_5500";
import { questionsPart5 } from "./questions/part5_5501_5810";
import { questionsPart6 } from "./questions/part6_5811_6310";
import { questionsPart7 } from "./questions/part7_6311_6810";
import { questionsPart8 } from "./questions/part8_6811_7310";
import { questionsPart9 } from "./questions/part9_7311_7810";
import { questionsPart10 } from "./questions/part10_7811_8310";
import { questionsPart11 } from "./questions/part11_8311_8810";
import { questionsPart12 } from "./questions/part12_8811_9310";
import { questionsPart13 } from "./questions/part13_9311_9810";
import { questionsPart14 } from "./questions/part14_9811_10310";
import { questionsPart15 } from "./questions/part15_10311_10810";

export type { QuestionItem, ExamItem } from "./questions/types";

export function mergeQuestionParts<T extends { id: string }>(
  parts: readonly (readonly T[])[],
): T[] {
  const questionsById = new Map<string, T>();
  for (const part of parts) {
    for (const question of part) {
      // Later question parts intentionally overwrite duplicate IDs.
      questionsById.set(question.id, question);
    }
  }

  return [...questionsById.values()].sort((left, right) => {
    const leftId = Number.parseInt(left.id.replace(/^q/u, ""), 10);
    const rightId = Number.parseInt(right.id.replace(/^q/u, ""), 10);
    return leftId - rightId;
  });
}

export const QUESTION_POOL: ExamItem[] = mergeQuestionParts([
  questionsPart0,
  questionsPart0b,
  questionsPart0c,
  questionsPart0d,
  questionsPart0e,
  questionsPart0f,
  questionsPart1,
  questionsPart2,
  questionsPart3,
  questionsPart4,
  questionsPart5,
  questionsPart6,
  questionsPart7,
  questionsPart8,
  questionsPart9,
  questionsPart10,
  questionsPart11,
  questionsPart12,
  questionsPart13,
  questionsPart14,
  questionsPart15,
]);

export type ShuffledExamQuestion = {
  originalId: string;
  question: string;
  answers: string[];
  correctIndex: number;
  category: string;
  explanation: string;
  level: Difficulty;
};

export const CATEGORY_TRANSLATION_MAP: Record<string, string> = {
  ql2: "Quân ngũ QL2",
  logistics: "Hậu cần",
  formation: "Đội ngũ",
  vietnam_geography: "Địa lý Việt Nam",
  reasoning: "Suy luận",
  daily: "Kiến thức đời sống",
  language: "Tiếng Việt",
  vietnam_war_history: "Lịch sử Chiến tranh Việt Nam",
  weapons: "Vũ khí & Khí tài",
  vietnam_history: "Lịch sử Việt Nam",
  vietnam_society: "Xã hội & Đời sống Việt Nam",
  chemistry: "Hóa học",
  physics: "Vật lý",
  technology: "Công nghệ",
  biology: "Sinh học",
  artificial_intelligence: "Trí tuệ nhân tạo",
  vietnam_ancient_history: "Lịch sử Cổ đại Việt Nam",
  geography: "Địa lý",
  sports: "Thể thao",
  esports: "Thể thao điện tử",
  history: "Lịch sử",
  vietnam_literature: "Văn học Việt Nam",
  world_literature: "Văn học Thế giới",
  science: "Khoa học",
  mathematics: "Toán học",
  health: "Sức khỏe & Y tế",
  psychology: "Tâm lý học",
  economics: "Kinh tế",
  linguistics: "Ngôn ngữ học",
  food_science: "Khoa học Thực phẩm",
  engineering: "Kỹ thuật",
  agriculture: "Nông nghiệp",
  vietnam_culture: "Văn hóa Việt Nam",
  vietnam_defense_security: "Giáo dục Quốc phòng & An ninh",
  education: "Giáo dục",
  vietnam_defense: "Quốc phòng Việt Nam",
  vietnam_music: "Âm nhạc Việt Nam",
  vietnam_cinema: "Điện ảnh Việt Nam",
  hollywood: "Điện ảnh Thế giới",
  information_technology: "Công nghệ Thông tin",
};

export function formatCategoryName(category?: string): string {
  if (!category) return "Kiến thức chung";
  const trimmed = category.trim();
  if (CATEGORY_TRANSLATION_MAP[trimmed]) {
    return CATEGORY_TRANSLATION_MAP[trimmed];
  }
  return trimmed;
}

function shuffle<T>(items: T[], random: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function present(q: ExamItem, random: () => number): ShuffledExamQuestion {
  const order = shuffle([0, 1, 2, 3], random);
  return {
    originalId: q.id,
    question: q.question,
    category: formatCategoryName(q.category),
    level: q.level,
    explanation: q.explanation,
    answers: order.map(i => q.answers[i]),
    correctIndex: order.indexOf(q.correctAnswerIndex),
  };
}

// Free draws for callers that need an arbitrary number of questions.
export function getRandomQuestionsForExam(count = 20, random = Math.random): ShuffledExamQuestion[] {
  const size = Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0;
  return shuffle([...QUESTION_POOL], random).slice(0, size).map(q => present(q, random));
}

const slots: ExamGroup[] = [
  "militaryHistory", "militaryHistory", "defense", "defense", "duty",
  "vietnam", "vietnam", "science", "science", "general",
];
export const EXAM_SIZE = slots.length;
export const PASS_MARK = 8;

const quotas: Record<string, [number, number, number]> = {
  enlisted: [7, 3, 0],
  nco: [5, 4, 1],
  junior_officer: [4, 4, 2],
  field_officer: [3, 5, 2],
  general: [2, 5, 3],
  endgame: [1, 5, 4],
};

const byId = new Map(QUESTION_POOL.map(q => [q.id, q]));
const groups = new Map<ExamGroup, ExamItem[]>();
for (const q of QUESTION_POOL) {
  const bucket = groups.get(q.group);
  if (bucket) bucket.push(q);
  else groups.set(q.group, [q]);
}

export function generateExamQuestions(
  targetRank: number, recentIds: readonly string[] = [], random = Math.random,
): ShuffledExamQuestion[] {
  const [easy, medium, hard] = quotas[RANK_FAMILIES[targetRank]?.category] ?? quotas.enlisted;
  const levels = shuffle<Difficulty>([
    ...Array(easy).fill("easy"), ...Array(medium).fill("medium"), ...Array(hard).fill("hard"),
  ], random);
  const recent = new Set(recentIds.slice(-100));
  const previous = [...recent].map(id => byId.get(id));
  const recentTopics = new Set(previous.map(q => q?.topic));
  const recentPrompts = new Set(previous.map(q => q?.question));
  const lastExercises = new Set(previous.slice(-20).map(q => q?.exercise));
  const topics = new Set<string>();
  const categories = new Set<string>();
  const prompts = new Set<string>();
  const exercises = new Set<string>();

  // Choose a topic before choosing a variant. A drill with many numerical
  // variants should have no more weight than a single history question.
  const selected = slots.map((group, i) => {
    const options = new Map<string, ExamItem[]>();
    let best = -1;
    for (const q of groups.get(group)!) {
      if (topics.has(q.topic) || prompts.has(q.question) || recent.has(q.id)) continue;
      // Keep the quota first, then avoid another example of the same drill.
      // A different level is only used if a future edit empties a bucket.
      const score = (q.level === levels[i] ? 128 : 0)
        + (q.exercise && exercises.has(q.exercise) ? 0 : 64)
        + (recentTopics.has(q.topic) ? 0 : 32)
        + (recentPrompts.has(q.question) ? 0 : 16)
        + (q.rank === targetRank ? 8 : q.rank !== undefined && q.rank <= targetRank ? 6 : 0)
        + (categories.has(q.category) ? 0 : 4)
        + (q.exercise && lastExercises.has(q.exercise) ? 0 : 2);
      if (score < best) continue;
      if (score > best) {
        options.clear();
        best = score;
      }
      const variants = options.get(q.topic);
      if (variants) variants.push(q);
      else options.set(q.topic, [q]);
    }
    const variants = [...options.values()][Math.floor(random() * options.size)];
    const pick = variants[Math.floor(random() * variants.length)];
    topics.add(pick.topic);
    prompts.add(pick.question);
    if (pick.exercise) exercises.add(pick.exercise);
    categories.add(pick.category);
    return present(pick, random);
  });
  return shuffle(selected, random);
}
