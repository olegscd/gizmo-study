export type MasteryLevel = 'new' | 'learning' | 'review' | 'mastered';

export type StudyMode = 'flashcards' | 'memorise' | 'cloze' | 'quiz';

export type AccentColor = 'indigo' | 'violet' | 'emerald' | 'amber' | 'rose' | 'cyan' | 'teal';

export interface Flashcard {
  id: string;
  deckId: string;
  /** Prompt text; wrap highlighted terms in ==term== for subtle inline emphasis */
  prompt: string;
  /** Concise canonical answer */
  answer: string;
  /** Cloze sentence containing {{target}} deletion(s) */
  clozeText: string;
  /** Four curated plausible options */
  choices: [string, string, string, string];
  /** Index 0-3 of correct choice */
  correctChoiceIndex: number;
  /** Step-by-step chemical reasoning */
  tutorExplanation: string;
  /** Common exam trap or distinction */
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
