import type { CardProgress, MasteryLevel } from '../types';

export type ReviewGrade = 'again' | 'hard' | 'good' | 'easy';

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

export function createInitialProgress(cardId: string): CardProgress {
  return {
    cardId,
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    dueAt: 0,
    correctCount: 0,
    wrongCount: 0,
    lapses: 0,
    level: 'new',
  };
}

export function computeMasteryLevel(progress: CardProgress): MasteryLevel {
  if (progress.correctCount === 0 && progress.wrongCount === 0) return 'new';
  if (progress.intervalDays >= 14 && progress.repetitions >= 3) return 'mastered';
  if (progress.repetitions >= 2 && progress.intervalDays >= 3) return 'review';
  return 'learning';
}

export function scheduleCard(
  current: CardProgress | undefined,
  cardId: string,
  grade: ReviewGrade,
  now: number = Date.now()
): CardProgress {
  const prev = current ?? createInitialProgress(cardId);
  let { repetitions, intervalDays, easeFactor, correctCount, wrongCount, lapses } = prev;

  if (grade === 'again') {
    repetitions = 0;
    intervalDays = 0;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
    wrongCount += 1;
    lapses += 1;
    const updated: CardProgress = {
      cardId,
      repetitions,
      intervalDays,
      easeFactor,
      dueAt: now + 5 * MINUTE_MS,
      lastReviewedAt: now,
      correctCount,
      wrongCount,
      lapses,
      level: 'learning',
    };
    return updated;
  }

  correctCount += 1;
  const quality = grade === 'hard' ? 3 : grade === 'good' ? 4 : 5;
  easeFactor = Math.max(
    1.3,
    easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  );

  if (repetitions === 0) {
    intervalDays = grade === 'hard' ? 0.5 : grade === 'good' ? 1 : 4;
  } else if (repetitions === 1) {
    intervalDays = grade === 'hard' ? 2 : grade === 'good' ? 4 : 8;
  } else {
    const mult = grade === 'hard' ? 1.2 : grade === 'good' ? easeFactor : easeFactor * 1.3;
    intervalDays = Math.max(intervalDays + 1, Math.round(intervalDays * mult));
  }

  repetitions += 1;

  const updated: CardProgress = {
    cardId,
    repetitions,
    intervalDays,
    easeFactor: Number(easeFactor.toFixed(2)),
    dueAt: now + intervalDays * DAY_MS,
    lastReviewedAt: now,
    correctCount,
    wrongCount,
    lapses,
    level: 'learning',
  };
  updated.level = computeMasteryLevel(updated);
  return updated;
}

export function formatIntervalLabel(
  current: CardProgress | undefined,
  cardId: string,
  grade: ReviewGrade
): string {
  const simulated = scheduleCard(current, cardId, grade, 0);
  if (grade === 'again') return '5 min';
  const d = simulated.intervalDays;
  if (d < 1) return `${Math.round(d * 24)} hr`;
  if (d === 1) return '1 day';
  if (d < 30) return `${d} days`;
  const months = (d / 30).toFixed(1).replace(/\.0$/, '');
  return `${months} mo`;
}

export function isCardDue(progress: CardProgress | undefined, now: number = Date.now()): boolean {
  if (!progress) return true;
  if (progress.level === 'new') return true;
  return progress.dueAt <= now;
}

export function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeLevelFromXp(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
  title: string;
} {
  const thresholds = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200, 4000, 5000];
  const titles = [
    'Lab Novice',
    'Carbon Counter',
    'Isomer Spotter',
    'Reagent Apprentice',
    'Glycoside Tactician',
    'Lipid Navigator',
    'TLC Analyst',
    'Biochem Scholar',
    'Active Recall Master',
    'Mechanism Sage',
    'Honor Roll Biochemist',
    'Gizmo Grandmaster',
  ];

  let level = 1;
  for (let i = 0; i < thresholds.length; i++) {
    if (xp >= thresholds[i]) level = i + 1;
  }

  const base = thresholds[Math.min(level - 1, thresholds.length - 1)];
  const next =
    level < thresholds.length ? thresholds[level] : base + 1200;
  const currentLevelXp = xp - base;
  const span = next - base;
  const progressPct = Math.min(100, Math.round((currentLevelXp / span) * 100));

  return {
    level,
    currentLevelXp,
    nextLevelXp: span,
    progressPct,
    title: titles[Math.min(level - 1, titles.length - 1)],
  };
}
