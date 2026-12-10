import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Check,
  Crown,
  Edit3,
  Flame,
  RotateCcw,
  Shield,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import type { CardProgress, Deck, Flashcard, UserStats } from '../types';
import { computeLevelFromXp } from '../utils/srs';
import { HighlightedText } from './HighlightedText';

interface LeaguesStatsViewProps {
  stats: UserStats;
  cards: Flashcard[];
  decks: Deck[];
  progress: Record<string, CardProgress>;
  onUpdateDisplayName: (name: string) => void;
  onUpdateDailyGoal: (xp: number) => void;
  onPracticeWeakCards: () => void;
  onResetAllProgress: () => void;
}

interface LeagueTier {
  name: 'Bronze' | 'Silver' | 'Gold' | 'Sapphire' | 'Obsidian' | 'Gizmo Legend';
  minXp: number;
  maxXp: number;
  badge: string;
  gradient: string;
  textAccent: string;
}

const LEAGUE_TIERS: LeagueTier[] = [
  {
    name: 'Bronze',
    minXp: 0,
    maxXp: 250,
    badge: '🥉',
    gradient: 'from-amber-700 to-orange-600',
    textAccent: 'text-amber-700 dark:text-amber-300',
  },
  {
    name: 'Silver',
    minXp: 250,
    maxXp: 600,
    badge: '🥈',
    gradient: 'from-slate-500 to-slate-700',
    textAccent: 'text-slate-600 dark:text-slate-300',
  },
  {
    name: 'Gold',
    minXp: 600,
    maxXp: 1200,
    badge: '🥇',
    gradient: 'from-yellow-500 to-amber-600',
    textAccent: 'text-amber-600 dark:text-amber-300',
  },
  {
    name: 'Sapphire',
    minXp: 1200,
    maxXp: 2000,
    badge: '💎',
    gradient: 'from-blue-600 to-indigo-600',
    textAccent: 'text-blue-600 dark:text-blue-300',
  },
  {
    name: 'Obsidian',
    minXp: 2000,
    maxXp: 3200,
    badge: '🔮',
    gradient: 'from-violet-700 to-purple-900',
    textAccent: 'text-violet-600 dark:text-violet-300',
  },
  {
    name: 'Gizmo Legend',
    minXp: 3200,
    maxXp: 5000,
    badge: '👑',
    gradient: 'from-indigo-600 via-violet-600 to-fuchsia-600',
    textAccent: 'text-fuchsia-600 dark:text-fuchsia-300',
  },
];

const RIVAL_PROFILES = [
  { id: 'r1', name: 'Dr. Pyruvate', avatar: '🧬', factor: 0.94 },
  { id: 'r2', name: 'HemeQueen', avatar: '🩸', factor: 0.84 },
  { id: 'r3', name: 'AldolaseAce', avatar: '🧪', factor: 0.74 },
  { id: 'r4', name: 'LipidRaft', avatar: '🫧', factor: 0.63 },
  { id: 'r5', name: 'ZwitterionZoe', avatar: '⚡', factor: 0.52 },
  { id: 'r6', name: 'GlycoGuru', avatar: '🍯', factor: 0.41 },
  { id: 'r7', name: 'ChiralCharlie', avatar: '🔬', factor: 0.30 },
  { id: 'r8', name: 'MicelleMaya', avatar: '💊', factor: 0.19 },
  { id: 'r9', name: 'AnomerAlex', avatar: '📘', factor: 0.09 },
];

const DAILY_GOAL_OPTIONS = [50, 100, 150, 250] as const;

function getLeagueTier(xp: number): LeagueTier {
  if (xp < 250) return LEAGUE_TIERS[0];
  if (xp < 600) return LEAGUE_TIERS[1];
  if (xp < 1200) return LEAGUE_TIERS[2];
  if (xp < 2000) return LEAGUE_TIERS[3];
  if (xp < 3200) return LEAGUE_TIERS[4];
  return LEAGUE_TIERS[5];
}

function formatDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const LeaguesStatsView: React.FC<LeaguesStatsViewProps> = ({
  stats,
  cards,
  decks,
  progress,
  onUpdateDisplayName,
  onUpdateDailyGoal,
  onPracticeWeakCards,
  onResetAllProgress,
}) => {
  const [nameInput, setNameInput] = useState(stats.displayName);
  const [editingName, setEditingName] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setNameInput(stats.displayName);
  }, [stats.displayName]);

  useEffect(() => {
    if (!confirmReset) return;
    const timer = window.setTimeout(() => setConfirmReset(false), 4500);
    return () => window.clearTimeout(timer);
  }, [confirmReset]);

  const currentTier = useMemo(() => getLeagueTier(stats.xp), [stats.xp]);
  const levelInfo = useMemo(() => computeLevelFromXp(stats.xp), [stats.xp]);

  // Build 10-student weekly league ladder seeded around current tier
  const leagueStandings = useMemo(() => {
    const span = currentTier.maxXp - currentTier.minXp;
    const ceiling =
      currentTier.name === 'Gizmo Legend'
        ? Math.max(currentTier.maxXp, stats.xp + 250)
        : currentTier.maxXp;
    const effectiveSpan = ceiling - currentTier.minXp;

    const rivals = RIVAL_PROFILES.map((r) => ({
      id: r.id,
      name: r.name,
      avatar: r.avatar,
      xp: Math.round(currentTier.minXp + effectiveSpan * r.factor),
      isUser: false,
    }));

    const userRow = {
      id: 'current-user',
      name: stats.displayName.trim() || 'Biochem Student',
      avatar: '🎓',
      xp: stats.xp,
      isUser: true,
    };

    const all = [...rivals, userRow].sort((a, b) => {
      if (b.xp !== a.xp) return b.xp - a.xp;
      return a.isUser ? -1 : 1;
    });

    return {
      rows: all,
      tierProgressPct:
        currentTier.name === 'Gizmo Legend'
          ? 100
          : Math.min(100, Math.max(0, Math.round(((stats.xp - currentTier.minXp) / span) * 100))),
    };
  }, [currentTier, stats.displayName, stats.xp]);

  const userRank = leagueStandings.rows.findIndex((r) => r.isUser) + 1;

  // SRS Mastery Distribution across all cards
  const masteryCounts = useMemo(() => {
    const counts = { mastered: 0, review: 0, learning: 0, new: 0 };
    for (const card of cards) {
      const level = progress[card.id]?.level ?? 'new';
      counts[level] += 1;
    }
    return counts;
  }, [cards, progress]);

  const totalCardsCount = cards.length;
  const pct = (count: number) =>
    totalCardsCount > 0 ? Math.round((count / totalCardsCount) * 100) : 0;

  // 14-day study activity bar chart data
  const activity14Days = useMemo(() => {
    const days: Array<{ key: string; label: string; shortDay: string; xp: number; isToday: boolean }> = [];
    const today = new Date();
    for (let offset = 13; offset >= 0; offset--) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const key = formatDateKey(d);
      const xp = stats.studyHistory[key] ?? (offset === 0 ? stats.dailyXp : 0);
      days.push({
        key,
        label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        shortDay: d.toLocaleDateString(undefined, { weekday: 'narrow' }),
        xp,
        isToday: offset === 0,
      });
    }
    return days;
  }, [stats.dailyXp, stats.studyHistory]);

  const maxChartXp = useMemo(() => {
    const highestDay = Math.max(...activity14Days.map((d) => d.xp), 0);
    return Math.max(stats.dailyGoalXp * 1.25, highestDay, 60);
  }, [activity14Days, stats.dailyGoalXp]);

  // Weakest cards diagnostic (top 8 by wrongCount)
  const deckTitleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of decks) map.set(d.id, `${d.icon} ${d.title}`);
    return map;
  }, [decks]);

  const weakestCards = useMemo(() => {
    return cards
      .map((card) => ({
        card,
        wrongCount: progress[card.id]?.wrongCount ?? 0,
        lapses: progress[card.id]?.lapses ?? 0,
        deckLabel: deckTitleById.get(card.deckId) ?? 'Biochemistry Deck',
      }))
      .filter((item) => item.wrongCount > 0)
      .sort((a, b) => b.wrongCount - a.wrongCount || b.lapses - a.lapses)
      .slice(0, 8);
  }, [cards, deckTitleById, progress]);

  const handleSaveName = () => {
    const trimmed = nameInput.trim();
    if (trimmed) {
      onUpdateDisplayName(trimmed);
    } else {
      setNameInput(stats.displayName);
    }
    setEditingName(false);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-20 lg:pb-8">
      {/* Top Tier Hero */}
      <section
        className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${currentTier.gradient} p-6 text-white shadow-lg sm:p-8`}
      >
        <div className="pointer-events-none absolute -top-12 -right-12 h-52 w-52 rounded-full bg-white/15 blur-2xl" />
        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-4xl shadow-inner backdrop-blur-xs">
              {currentTier.badge}
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-xs">
                <Trophy className="h-3.5 w-3.5 text-amber-200" />
                <span>{currentTier.name} League • Rank #{userRank}</span>
              </div>
              <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
                {stats.displayName}&apos;s Leagues &amp; Mastery Stats
              </h1>
              <p className="mt-1 text-sm text-white/85">
                Level {levelInfo.level} ({levelInfo.title}) • <strong>{stats.xp} Total XP</strong> •{' '}
                {stats.streakDays}-day streak
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-2xl bg-white/15 px-3.5 py-2.5 text-center backdrop-blur-xs">
              <div className="flex items-center justify-center gap-1 text-xs font-bold text-white/80">
                <Zap className="h-3.5 w-3.5 text-amber-200" />
                XP
              </div>
              <div className="mt-0.5 text-lg font-black">{stats.xp}</div>
            </div>
            <div className="rounded-2xl bg-white/15 px-3.5 py-2.5 text-center backdrop-blur-xs">
              <div className="flex items-center justify-center gap-1 text-xs font-bold text-white/80">
                <Flame className="h-3.5 w-3.5 text-orange-200" />
                Streak
              </div>
              <div className="mt-0.5 text-lg font-black">{stats.streakDays}d</div>
            </div>
            <div className="rounded-2xl bg-white/15 px-3.5 py-2.5 text-center backdrop-blur-xs">
              <div className="flex items-center justify-center gap-1 text-xs font-bold text-white/80">
                <Award className="h-3.5 w-3.5 text-emerald-200" />
                Accuracy
              </div>
              <div className="mt-0.5 text-lg font-black">
                {stats.totalReviews > 0
                  ? `${Math.round((stats.totalCorrect / stats.totalReviews) * 100)}%`
                  : '100%'}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Weekly League Ladder */}
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-amber-500" />
                <h2 className="text-lg font-black text-slate-900 dark:text-white">
                  Weekly {currentTier.name} League
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Top 3 earn Promotion Zone honors • Earn XP in Memorise, Quiz &amp; Exam Prep
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              {LEAGUE_TIERS.map((tier) => (
                <span
                  key={tier.name}
                  title={`${tier.name} (${tier.minXp}+ XP)`}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-sm transition ${
                    tier.name === currentTier.name
                      ? 'bg-indigo-100 ring-2 ring-indigo-500 dark:bg-indigo-500/25'
                      : 'bg-slate-100 opacity-50 dark:bg-slate-800'
                  }`}
                >
                  {tier.badge}
                </span>
              ))}
            </div>
          </div>

          {/* Tier Progress */}
          {currentTier.name !== 'Gizmo Legend' && (
            <div className="mt-4 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className={currentTier.textAccent}>{currentTier.name} Tier Progress</span>
                <span className="text-slate-500 dark:text-slate-400">
                  {stats.xp} / {currentTier.maxXp} XP to next league
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                  style={{ width: `${leagueStandings.tierProgressPct}%` }}
                />
              </div>
            </div>
          )}

          {/* 10-Student Leaderboard */}
          <div className="mt-4 space-y-2">
            {leagueStandings.rows.map((entry, idx) => {
              const rank = idx + 1;
              const isTop3 = rank <= 3;
              const isPromotion = rank <= 5 && rank > 3;

              return (
                <div
                  key={entry.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition ${
                    entry.isUser
                      ? 'border-indigo-400 bg-indigo-50/90 shadow-xs ring-1 ring-indigo-400/50 dark:border-indigo-500 dark:bg-indigo-950/90 dark:ring-indigo-500/40'
                      : isTop3
                        ? 'border-amber-200/80 bg-amber-50/40 dark:border-amber-500/30 dark:bg-amber-950/35'
                        : 'border-slate-200/80 bg-white dark:border-slate-700/80 dark:bg-slate-800/75'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
                        rank === 1
                          ? 'bg-amber-400 text-amber-950'
                          : rank === 2
                            ? 'bg-slate-300 text-slate-800'
                            : rank === 3
                              ? 'bg-orange-300 text-orange-950'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {rank}
                    </span>

                    <span className="text-lg">{entry.avatar}</span>

                    {entry.isUser ? (
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        {editingName ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={nameInput}
                              onChange={(e) => setNameInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveName();
                                if (e.key === 'Escape') {
                                  setNameInput(stats.displayName);
                                  setEditingName(false);
                                }
                              }}
                              maxLength={28}
                              autoFocus
                              aria-label="Edit display name"
                              className="w-36 rounded-xl border border-indigo-400 bg-white px-2.5 py-1 text-xs font-bold text-slate-900 focus:outline-none dark:bg-slate-800 dark:text-white sm:w-44"
                            />
                            <button
                              type="button"
                              onClick={handleSaveName}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white hover:bg-indigo-500"
                              title="Save name"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 truncate">
                            <span className="truncate text-sm font-black text-indigo-950 dark:text-white">
                              {entry.name}
                            </span>
                            <span className="rounded-md bg-indigo-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                              YOU
                            </span>
                            <button
                              type="button"
                              onClick={() => setEditingName(true)}
                              className="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11px] font-bold text-indigo-600 hover:bg-indigo-100 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
                              title="Edit display name"
                            >
                              <Edit3 className="h-3 w-3" />
                              Edit
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="truncate text-sm font-bold text-slate-700 dark:text-slate-200">
                        {entry.name}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {isTop3 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                        <Sparkles className="h-2.5 w-2.5" />
                        Top 3
                      </span>
                    )}
                    {isPromotion && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                        <TrendingUp className="h-2.5 w-2.5" />
                        Promotion Zone
                      </span>
                    )}
                    <span className="min-w-[64px] text-right text-xs font-black text-slate-800 dark:text-slate-100">
                      {entry.xp} XP
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Column: SRS Mastery + 14-Day Activity */}
        <div className="space-y-6 lg:col-span-5">
          {/* SRS Mastery Distribution Bar */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-emerald-500" />
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  SRS Mastery Distribution
                </h2>
              </div>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {totalCardsCount} cards
              </span>
            </div>

            {/* Stacked Horizontal Bar */}
            <div className="mt-4 flex h-4 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              {masteryCounts.mastered > 0 && (
                <div
                  className="bg-emerald-500 transition-all duration-500"
                  style={{ width: `${(masteryCounts.mastered / totalCardsCount) * 100}%` }}
                  title={`Mastered: ${masteryCounts.mastered}`}
                />
              )}
              {masteryCounts.review > 0 && (
                <div
                  className="bg-indigo-500 transition-all duration-500"
                  style={{ width: `${(masteryCounts.review / totalCardsCount) * 100}%` }}
                  title={`Review: ${masteryCounts.review}`}
                />
              )}
              {masteryCounts.learning > 0 && (
                <div
                  className="bg-amber-400 transition-all duration-500"
                  style={{ width: `${(masteryCounts.learning / totalCardsCount) * 100}%` }}
                  title={`Learning: ${masteryCounts.learning}`}
                />
              )}
              {masteryCounts.new > 0 && (
                <div
                  className="bg-slate-400 dark:bg-slate-600 transition-all duration-500"
                  style={{ width: `${(masteryCounts.new / totalCardsCount) * 100}%` }}
                  title={`New: ${masteryCounts.new}`}
                />
              )}
            </div>

            {/* Legend */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="flex items-center justify-between rounded-2xl bg-emerald-50 px-3 py-2 dark:bg-emerald-500/10">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                    Mastered
                  </span>
                </div>
                <span className="text-xs font-black text-emerald-700 dark:text-emerald-300">
                  {masteryCounts.mastered} ({pct(masteryCounts.mastered)}%)
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-indigo-50 px-3 py-2 dark:bg-indigo-500/10">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
                  <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                    Review
                  </span>
                </div>
                <span className="text-xs font-black text-indigo-700 dark:text-indigo-300">
                  {masteryCounts.review} ({pct(masteryCounts.review)}%)
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-amber-50 px-3 py-2 dark:bg-amber-500/10">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                    Learning
                  </span>
                </div>
                <span className="text-xs font-black text-amber-700 dark:text-amber-300">
                  {masteryCounts.learning} ({pct(masteryCounts.learning)}%)
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-slate-100 px-3 py-2 dark:bg-slate-800">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-400 dark:bg-slate-500" />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    New
                  </span>
                </div>
                <span className="text-xs font-black text-slate-600 dark:text-slate-300">
                  {masteryCounts.new} ({pct(masteryCounts.new)}%)
                </span>
              </div>
            </div>
          </section>

          {/* 14-Day Study Activity Bar Chart */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-indigo-500" />
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  14-Day Study Activity
                </h2>
              </div>

              <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                {DAILY_GOAL_OPTIONS.map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => onUpdateDailyGoal(goal)}
                    className={`rounded-lg px-2 py-1 text-[11px] font-extrabold transition ${
                      stats.dailyGoalXp === goal
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {goal} XP
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Daily goal: <strong className="text-indigo-600 dark:text-indigo-300">{stats.dailyGoalXp} XP</strong> • Today:{' '}
              <strong>{stats.dailyXp} XP</strong>
            </p>

            {/* Pure CSS/Tailwind Responsive Bar Chart */}
            <div className="mt-7">
              <div className="relative h-36">
                {/* Goal dashed line aligned directly with bar percentage height */}
                <div
                  className="pointer-events-none absolute right-0 left-0 z-10 border-t-2 border-dashed border-emerald-500/70"
                  style={{
                    bottom: `${Math.min(96, Math.round((stats.dailyGoalXp / maxChartXp) * 100))}%`,
                  }}
                >
                  <span className="absolute -top-4 right-0 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-700 dark:text-emerald-300">
                    Goal {stats.dailyGoalXp}
                  </span>
                </div>

                <div className="flex h-full items-end gap-1.5">
                  {activity14Days.map((day) => {
                    const heightPct = Math.max(
                      4,
                      Math.min(100, Math.round((day.xp / maxChartXp) * 100))
                    );
                    const hitGoal = day.xp >= stats.dailyGoalXp;

                    return (
                      <div
                        key={day.key}
                        className="flex h-full flex-1 items-end justify-center"
                        title={`${day.label}: ${day.xp} XP`}
                      >
                        <div
                          className={`w-full max-w-[18px] rounded-t-lg transition-all duration-300 ${
                            hitGoal
                              ? 'bg-gradient-to-t from-emerald-500 to-teal-400'
                              : day.xp > 0
                                ? 'bg-gradient-to-t from-indigo-600 to-violet-400'
                                : 'bg-slate-200 dark:bg-slate-800'
                          } ${day.isToday ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-900' : ''}`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-1.5 flex gap-1.5">
                {activity14Days.map((day) => (
                  <span
                    key={`${day.key}-label`}
                    className={`flex-1 text-center text-[10px] font-bold ${
                      day.isToday
                        ? 'text-indigo-600 dark:text-indigo-300'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {day.shortDay}
                  </span>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Row: Weakest Cards Diagnostic + Reset Progress */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-rose-500" />
              <h2 className="text-lg font-black text-slate-900 dark:text-white">
                Weakest Cards Diagnostic
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Top 8 cards with the most misses — drill them with Gizmo Tutor to turn weak spots into mastered concepts.
            </p>
          </div>

          <button
            type="button"
            onClick={onPracticeWeakCards}
            disabled={weakestCards.length === 0}
            className="btn-3d inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border-b-4 border-rose-700 bg-rose-500 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-rose-400 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:border-slate-700 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
          >
            <Target className="h-4 w-4" />
            Drill Weakest Cards
          </button>
        </div>

        {weakestCards.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300">
              <Check className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-bold text-slate-800 dark:text-slate-100">
              No weak cards flagged yet!
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
              Any card you miss during Memorise, Flashcards, Cloze, or Quiz sessions will automatically appear here for targeted review.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {weakestCards.map(({ card, wrongCount, deckLabel }) => (
              <div
                key={card.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
                    {deckLabel}
                  </div>
                  <div className="mt-1 line-clamp-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                    <HighlightedText text={card.prompt} />
                  </div>
                  <div className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Answer: {card.answer}
                  </div>
                </div>
                <span className="shrink-0 rounded-xl bg-rose-100 px-2.5 py-1 text-xs font-black text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                  {wrongCount} {wrongCount === 1 ? 'miss' : 'misses'}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Inline Two-Click Reset Progress Control */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Want a fresh start? Resetting clears XP, streak history, and card SRS intervals.
          </p>

          <div className="flex items-center gap-2">
            {confirmReset ? (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetAllProgress();
                  }}
                  className="btn-3d inline-flex items-center gap-1.5 rounded-xl border-b-4 border-rose-800 bg-rose-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-rose-500"
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Confirm Reset?
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-extrabold text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Progress
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
