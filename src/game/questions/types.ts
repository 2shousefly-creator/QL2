export type ExamGroup = "militaryHistory" | "defense" | "duty" | "vietnam" | "science" | "general";
export type Difficulty = "easy" | "medium" | "hard";

export type QuestionItem = {
  id: string;
  question: string;
  answers: [string, string, string, string];
  correctAnswerIndex: number; // 0, 1, 2, or 3
  category?: string;
};

export type ExamItem = QuestionItem & {
  category: string;
  group: ExamGroup;
  level: Difficulty;
  topic: string;
  exercise?: string;
  explanation: string;
  rank?: number;
};
