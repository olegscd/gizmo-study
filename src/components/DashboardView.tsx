import React from 'react';
import {
  Brain,
  ClipboardCheck,
  Flame,
  Layers,
  Play,
  Sparkles,
  Target,
  Zap,
  AlertCircle,
  FileDown,
} from 'lucide-react';
import type { CardProgress, Deck, Flashcard, Folder, StudyMode, UserStats } from '../types';
import { computeLevelFromXp, isCardDue } from '../utils/srs';
import { GizmoMascot } from './GizmoMascot';

interface DashboardViewProps {
  folders: Folder[];
  decks: Deck[];
  cards: Flashcard[];
  progress: Record<string, CardProgress>;
  stats: UserStats;
  onStartGlobalReview: (mode: StudyMode, onlyMistakes?: boolean) => void;
  onOpenDeck: (deckId: string) => void;
  onStartDeckStudy: (deckId: string, mode: StudyMode) => void;
  onGoToExam: () => void;
  onGoToImport: () => void;
}

const COLOR_BADGES: Record<string, string> = {
  indigo: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
  violet: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
  emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  amber: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  rose: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  cyan: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300',
  teal: 'bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300',
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  folders,
  decks,
  cards,
  progress,
  stats,
  onStartGlobalReview,
  onOpenDeck,
  onStartDeckStudy,
  onGoToExam,
  onGoToImport,
}) => {
  const dueCards = cards.filter((c) => isCardDue(progress[c.id]));
  const masteredCards = cards.filter((c) => progress[c.id]?.level === 'mastered');
  const learningCards = cards.filter(
    (c) => progress[c.id]?.level === 'learning' || progress[c.id]?.level === 'review'
  );
  const weakCards = cards.filter((c) => (progress[c.id]?.wrongCount ?? 0) > 0);
  const accuracy =
    stats.totalReviews > 0
      ? Math.round((stats.totalCorrect / stats.totalReviews) * 100)
      : 100;
  const levelInfo = computeLevelFromXp(stats.xp);
  const masteryPct = cards.length > 0 ? Math.round((masteredCards.length / cards.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-20 lg:pb-8">
      {/* Gizmo Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -top-12 -right-12 h-52 w-52 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-44 w-44 rounded-full bg-emerald-400/20 blur-2xl" />

        <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-start gap-4">
            <GizmoMascot
              mood={stats.dailyXp >= stats.dailyGoalXp ? 'celebrate' : 'excited'}
              size={76}
              className="animate-gizmo-float shrink-0 drop-shadow-md"
            />
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                <span>Carbohydrates & Lipids Study Rationale Ready</span>
              </div>
              <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
                Ready to memorise, {stats.displayName}?
              </h1>
              <p className="mt-1 max-w-xl text-sm text-indigo-100">
                You have <strong className="text-white">{dueCards.length} cards due</strong> across{' '}
                {decks.length} biochemistry decks. Memorise mode adapts between Cloze blanks,
                multiple choice, and active recall with spaced repetition.
              </p>
            </div>
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
            <button
              onClick={() => onStartGlobalReview('memorise')}
              className="btn-3d inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-6 py-3.5 text-sm font-extrabold text-white shadow-md hover:bg-emerald-400"
            >
              <Brain className="h-5 w-5" />
              <span>Memorise Due ({Math.min(15, dueCards.length || cards.length)})</span>
            </button>
            <button
              onClick={onGoToExam}
              className="btn-3d inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 border-indigo-900 bg-white/15 px-5 py-3.5 text-sm font-extrabold text-white backdrop-blur-xs hover:bg-white/25"
            >
              <ClipboardCheck className="h-5 w-5" />
              <span>Mock Exam</span>
            </button>
          </div>
        </div>

        {/* Printable PDF quick links */}
        <div className="relative mt-5 flex flex-wrap items-center gap-2 border-t border-white/15 pt-4 text-xs">
          <span className="font-bold text-indigo-100">Printable Packet:</span>
          <a
            href="./pdfs/Mock_Exam_Carbohydrates_and_Lipids.pdf"
            download
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 font-bold text-white transition hover:bg-white/25"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Mock Exam PDF (12 pp.)</span>
          </a>
          <a
            href="./pdfs/Answer_Key_Carbohydrates_and_Lipids.pdf"
            download
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 font-bold text-white transition hover:bg-white/25"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Answer Key PDF (9 pp.)</span>
          </a>
        </div>
      </section>

      {/* Quick Gamification Stats Row */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Deck Mastery
            </span>
            <Target className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-1.5 text-2xl font-black text-slate-900 dark:text-white">
            {masteryPct}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {masteredCards.length} mastered · {learningCards.length} in progress
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Recall Accuracy
            </span>
            <Zap className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-1.5 text-2xl font-black text-slate-900 dark:text-white">
            {accuracy}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {stats.totalReviews} total reviews logged
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Current Level
            </span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-1.5 text-2xl font-black text-slate-900 dark:text-white">
            Lvl {levelInfo.level}
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-amber-500"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Total Flashcards
            </span>
            <Layers className="h-4 w-4 text-violet-500" />
          </div>
          <div className="mt-1.5 text-2xl font-black text-slate-900 dark:text-white">
            {cards.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Across {decks.length} topic decks
          </div>
        </div>
      </section>

      {/* Quick Study Modes Strip */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <button
          onClick={() => onStartGlobalReview('cloze')}
          className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-xl dark:bg-indigo-500/20">
            🧩
          </span>
          <div>
            <div className="text-sm font-extrabold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
              Cloze Blitz
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Fill-in-the-blank keyword recall
            </div>
          </div>
        </button>

        <button
          onClick={() => onStartGlobalReview('match')}
          className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-emerald-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500/50"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-xl dark:bg-emerald-500/20">
            ⚡
          </span>
          <div>
            <div className="text-sm font-extrabold text-slate-900 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
              Match Rush
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Timed term-to-chemistry sprint
            </div>
          </div>
        </button>

        <button
          onClick={() => onStartGlobalReview('quiz', weakCards.length > 0)}
          className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-rose-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-rose-500/50"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-xl dark:bg-rose-500/20">
            {weakCards.length > 0 ? <AlertCircle className="h-5 w-5 text-rose-600" /> : '🎯'}
          </span>
          <div>
            <div className="text-sm font-extrabold text-slate-900 group-hover:text-rose-600 dark:text-white dark:group-hover:text-rose-400">
              {weakCards.length > 0 ? `Review Mistakes (${weakCards.length})` : 'Rapid Quiz Mode'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {weakCards.length > 0
                ? 'Target cards you missed before'
                : 'Combo-multiplier MCQ drill'}
            </div>
          </div>
        </button>

        <button
          onClick={onGoToImport}
          className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-violet-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-violet-500/50"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-xl dark:bg-violet-500/20">
            ✨
          </span>
          <div>
            <div className="text-sm font-extrabold text-slate-900 group-hover:text-violet-600 dark:text-white dark:group-hover:text-violet-400">
              Magic Import
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Turn pasted notes into decks
            </div>
          </div>
        </button>
      </section>

      {/* Decks Grouped by Study Folder */}
      {folders.map((folder) => {
        const folderDecks = decks.filter((d) => d.folderId === folder.id);
        if (folderDecks.length === 0) return null;
        return (
          <section key={folder.id} className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">{folder.icon}</span>
                <div>
                  <h2 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
                    {folder.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{folder.description}</p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {folderDecks.map((deck) => {
                const deckCards = cards.filter((c) => c.deckId === deck.id);
                const deckDue = deckCards.filter((c) => isCardDue(progress[c.id])).length;
                const deckMastered = deckCards.filter(
                  (c) => progress[c.id]?.level === 'mastered' || progress[c.id]?.level === 'review'
                ).length;
                const pct =
                  deckCards.length > 0 ? Math.round((deckMastered / deckCards.length) * 100) : 0;

                return (
                  <div
                    key={deck.id}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`inline-flex h-10 w-10 items-center justify-center rounded-xl text-xl ${
                            COLOR_BADGES[deck.color] || COLOR_BADGES.indigo
                          }`}
                        >
                          {deck.icon}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {deckCards.length} cards · {deckDue} due
                        </span>
                      </div>

                      <button
                        onClick={() => onOpenDeck(deck.id)}
                        className="mt-3 block text-left"
                      >
                        <h3 className="text-base font-extrabold text-slate-900 transition group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                          {deck.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                          {deck.description}
                        </p>
                      </button>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div>
                        <div className="mb-1 flex justify-between text-[11px] font-bold">
                          <span className="text-slate-500 dark:text-slate-400">Mastery</span>
                          <span className="text-indigo-600 dark:text-indigo-400">{pct}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => onStartDeckStudy(deck.id, 'memorise')}
                          className="btn-3d flex flex-1 items-center justify-center gap-1.5 rounded-xl border-b-3 border-indigo-800 bg-indigo-600 px-3 py-2 text-xs font-extrabold text-white hover:bg-indigo-500"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Memorise</span>
                        </button>
                        <button
                          onClick={() => onOpenDeck(deck.id)}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                        >
                          Browse
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
};
