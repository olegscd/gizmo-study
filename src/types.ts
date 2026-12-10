export type MasteryLevel = 'new' | 'learning' | 'review' | 'mastered';

export type StudyMode = 'memorise' | 'flashcards' | 'quiz' | 'cloze' | 'match';

export type NavTab = 'home' | 'decks' | 'import' | 'exam' | 'leagues';

export type AccentColor = 'indigo' | 'violet' | 'emerald' | 'amber' | 'rose' | 'cyan' | 'teal';

export interface Flashcard {
  id: string;
  deckId: string;
  /** Prompt text; wrap highlighted terms in ==term== for Gizmo-style emphasis */
  prompt: string;
  /** Concise canonical answer */
  answer: string;
  /** Cloze sentence containing {{target}} deletion(s) */
  clozeText: string;
  /** Four curated plausible options */
  choices: [string, string, string, string];
  /** Index 0-3 of correct choice */
  correctChoiceIndex: number;
  /** Gizmo Tutor step-by-step mechanistic breakdown */
  tutorExplanation: string;
  /** Common exam trap or comparison warning */
  examTrap?: string;
  tags: string[];
  starred?: boolean;
}

export interface CardProgress {
  cardId: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueAt: number;
  lastReviewedAt?: number;
  correctCount: number;
  wrongCount: number;
  lapses: number;
  level: MasteryLevel;
}

export interface Deck {
  id: string;
  folderId: string;
  title: string;
  subtitle: string;
  icon: string;
  color: AccentColor;
  description: string;
  isCustom?: boolean;
}

export interface Folder {
  id: string;
  name: string;
  icon: string;
  color: AccentColor;
  description: string;
}

export interface UserStats {
  xp: number;
  dailyXp: number;
  dailyGoalXp: number;
  streakDays: number;
  lastStudyDate: string;
  hearts: number;
  maxHearts: number;
  unlimitedHearts: boolean;
  totalReviews: number;
  totalCorrect: number;
  bestMatchSeconds: number | null;
  studyHistory: Record<string, number>;
  completedExamBestScore: number | null;
  soundEnabled: boolean;
  darkMode: boolean;
  displayName: string;
}

export interface ExamQuestion {
  id: string;
  section: 'Carbohydrates' | 'Lipids';
  topic: string;
  question: string;
  choices: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  relatedDeckId: string;
}

export interface LabCaseRow {
  test: string;
  values: string[];
}

export interface LabCaseStudy {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  columns: string[];
  rows: LabCaseRow[];
  options: string[];
  answers: Record<string, string>;
  explanations: Record<string, string>;
  note?: string;
}
