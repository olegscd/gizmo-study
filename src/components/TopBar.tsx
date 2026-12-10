import React from 'react';
import {
  Flame,
  Heart,
  Infinity as InfinityIcon,
  Moon,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { UserStats } from '../types';
import { computeLevelFromXp } from '../utils/srs';

interface TopBarProps {
  stats: UserStats;
  onToggleDark: () => void;
  onToggleSound: () => void;
  onToggleUnlimitedHearts: () => void;
  onRefillHearts: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  stats,
  onToggleDark,
  onToggleSound,
  onToggleUnlimitedHearts,
  onRefillHearts,
}) => {
  const levelInfo = computeLevelFromXp(stats.xp);
  const goalPct = Math.min(100, Math.round((stats.dailyXp / stats.dailyGoalXp) * 100));

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-slate-200/80 bg-white/90 px-4 py-2.5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90 lg:px-6">
      {/* Left: Daily Goal mini bar on desktop */}
      <div className="hidden items-center gap-3 md:flex">
        <div className="flex items-center gap-2 rounded-xl bg-indigo-50 px-3 py-1.5 dark:bg-indigo-950/60">
          <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
            Lvl {levelInfo.level} · {levelInfo.title}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Daily Goal
          </span>
          <div className="h-2.5 w-28 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
              style={{ width: `${goalPct}%` }}
            />
          </div>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {stats.dailyXp}/{stats.dailyGoalXp} XP
          </span>
        </div>
      </div>

      {/* Mobile brand */}
      <div className="flex items-center gap-2 md:hidden">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-black text-white shadow-sm">
          G
        </span>
        <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
          Gizmo
        </span>
      </div>

      {/* Right: Streak, XP, Hearts, Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2.5">
        {/* Streak */}
        <div
          title="Daily study streak"
          className="flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
        >
          <Flame className="h-4 w-4 fill-amber-500 text-amber-500" />
          <span className="text-xs font-extrabold">{stats.streakDays}</span>
        </div>

        {/* Total XP */}
        <div
          title="Total XP earned"
          className="flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
        >
          <Zap className="h-4 w-4 fill-indigo-500 text-indigo-500" />
          <span className="text-xs font-extrabold">{stats.xp.toLocaleString()} XP</span>
        </div>

        {/* Hearts */}
        <div className="flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
          <button
            onClick={stats.hearts < stats.maxHearts && !stats.unlimitedHearts ? onRefillHearts : onToggleUnlimitedHearts}
            title={
              stats.unlimitedHearts
                ? 'Unlimited Hearts active (click to toggle 5-heart challenge)'
                : stats.hearts < stats.maxHearts
                  ? 'Click to refill hearts'
                  : 'Click to toggle Unlimited Practice Hearts'
            }
            className="flex items-center gap-1 font-extrabold"
          >
            <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
            {stats.unlimitedHearts ? (
              <InfinityIcon className="h-4 w-4" />
            ) : (
              <span className="text-xs">
                {stats.hearts}/{stats.maxHearts}
              </span>
            )}
          </button>
          <button
            onClick={onToggleUnlimitedHearts}
            title="Toggle Unlimited Practice Hearts"
            className={`ml-1 hidden rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide transition sm:inline-block ${
              stats.unlimitedHearts
                ? 'bg-rose-500 text-white'
                : 'bg-white/80 text-rose-600 hover:bg-rose-100 dark:bg-slate-900 dark:text-rose-300'
            }`}
          >
            {stats.unlimitedHearts ? '∞' : '5♥'}
          </button>
        </div>

        {/* Sound toggle */}
        <button
          onClick={onToggleSound}
          title={stats.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {stats.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>

        {/* Dark mode toggle */}
        <button
          onClick={onToggleDark}
          title={stats.darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {stats.darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
};
