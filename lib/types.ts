export type Child = {
  id: string;
  name: string;
  age: number;
  createdAt: string;
};

export type MemoryKind =
  | "parent_observation"
  | "child_reasoning"
  | "growth_signal"
  | "preference";

export type MemoryItem = {
  id?: string;
  content: string;
  kind: MemoryKind;
  dimension: string;
  storyId?: string;
  createdAt?: string;
  score?: number;
};

export type ParentQuestion = {
  id: string;
  question: string;
  whyAsking: string;
  options: string[];
};

export type ParentAnswer = { question: string; answer: string };

export type Scene = { text: string; illustrationPrompt: string };

export type QuizOption = { id: string; text: string; signal: string };

export type QuizQuestion = {
  id: string;
  question: string;
  dimension: string;
  whyThisQuestion: string;
  options: QuizOption[];
};

export type QuizResponse = {
  questionId: string;
  selected: string[];
  why: string;
};

export type Story = {
  id: string;
  childId: string;
  idea: string;
  parentAnswers: ParentAnswer[];
  title: string;
  lesson: string;
  artStyle: string;
  personalizationNotes: string[];
  memoriesUsed: MemoryItem[];
  scenes: Scene[];
  quiz: QuizQuestion[];
  responses?: QuizResponse[];
  kidFeedback?: string;
  parentSummary?: string;
  memoriesWritten: MemoryItem[];
  createdAt: string;
  completedAt?: string;
};

export type GeneratedStory = Pick<
  Story,
  "title" | "lesson" | "artStyle" | "personalizationNotes" | "scenes" | "quiz"
>;

export type ExtractionResult = {
  memories: MemoryItem[];
  kidFeedback?: string;
  parentSummary?: string;
};
