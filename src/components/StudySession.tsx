import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  HelpCircle,
  Infinity as InfinityIcon,
  Keyboard,
  Lightbulb,
  RotateCcw,
  Shuffle,
  Sparkles,
  Star,
  Timer,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import type { CardProgress, Flashcard, StudyMode, UserStats } from '../types';
import { formatIntervalLabel, type ReviewGrade } from '../utils/srs';
import { isCloseMatch, parseCloze } from '../utils/textParser';
import { playSound } from '../utils/sound';
import { GizmoMascot, type MascotMood } from './GizmoMascot';
import { HighlightedText } from './HighlightedText';

interface StudySessionProps {
  title: string;
  mode: StudyMode;
  cards: Flashcard[];
  allCards: Flashcard[];
  progress: Record<string, CardProgress>;
  stats: UserStats;
  onChangeMode: (mode: StudyMode) => void;
  onRecordReview: (cardId: string, grade: ReviewGrade, xpDelta: number, lostHeart: boolean) => void;
  onToggleStar: (cardId: string) => void;
  onRefillHearts: () => void;
  onToggleUnlimitedHearts: () => void;
  onRecordMatchTime: (seconds: number, xpEarned: number) => void;
  onExit: () => void;
}

type MemoriseFormat = 'cloze' | 'mcq' | 'flip';

interface MatchTile {
  id: string;
  cardId: string;
  side: 'prompt' | 'answer';
  text: string;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const MODE_LABELS: Array<{ id: StudyMode; label: string; emoji: string }> = [
  { id: 'memorise', label: 'Memorise', emoji: '🧠' },
  { id: 'flashcards', label: 'Flashcards', emoji: '🃏' },
  { id: 'quiz', label: 'Quiz', emoji: '🎯' },
  { id: 'cloze', label: 'Cloze Blitz', emoji: '🧩' },
  { id: 'match', label: 'Match Rush', emoji: '⚡' },
];

export const StudySession: React.FC<StudySessionProps> = ({
  title,
  mode,
  cards,
  allCards,
  progress,
  stats,
  onChangeMode,
  onRecordReview,
  onToggleStar,
  onRefillHearts,
  onToggleUnlimitedHearts,
  onRecordMatchTime,
  onExit,
}) => {
  // Queue of card IDs remaining in this session (Gizmo re-queues missed cards!)
  const [queue, setQueue] = useState<Flashcard[]>(() => cards);
  const [completedUniqueIds, setCompletedUniqueIds] = useState<Set<string>>(() => new Set());
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionWrong, setSessionWrong] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);
  const [isComplete, setIsComplete] = useState(false);

  // Per-card interaction state
  const [flipped, setFlipped] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [clozeInput, setClozeInput] = useState('');
  const [clozeStyle, setClozeStyle] = useState<'tiles' | 'type'>('tiles');
  const [answerState, setAnswerState] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showTutor, setShowTutor] = useState(false);
  const [shakeCard, setShakeCard] = useState(false);
  const [mascotMood, setMascotMood] = useState<MascotMood>('happy');
  const [turnIndex, setTurnIndex] = useState(0);

  // Match Rush state
  const [matchTiles, setMatchTiles] = useState<MatchTile[]>([]);
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [matchedCardIds, setMatchedCardIds] = useState<Set<string>>(() => new Set());
  const [wrongPairIds, setWrongPairIds] = useState<[string, string] | null>(null);
  const [matchElapsed, setMatchElapsed] = useState(0);
  const [matchFinished, setMatchFinished] = useState(false);

  // Reset session when mode or deck changes
  useEffect(() => {
    setQueue(cards);
    setCompletedUniqueIds(new Set());
    setSessionCorrect(0);
    setSessionWrong(0);
    setCombo(0);
    setMaxCombo(0);
    setSessionXp(0);
    setIsComplete(false);
    setFlipped(false);
    setSelectedChoice(null);
    setClozeInput('');
    setAnswerState('idle');
    setShowTutor(false);
    setMascotMood('happy');
    setTurnIndex(0);

    if (mode === 'match') {
      initMatchBoard(cards);
    }
  }, [mode, cards]);

  const initMatchBoard = (sourceCards: Flashcard[]) => {
    const sample = shuffleArray(sourceCards).slice(0, Math.min(6, sourceCards.length));
    const tiles: MatchTile[] = [];
    for (const c of sample) {
      const cleanPrompt = c.prompt.replace(/==/g, '');
      const shortPrompt = cleanPrompt.length > 95 ? cleanPrompt.slice(0, 92) + '…' : cleanPrompt;
      const shortAns = c.answer.length > 72 ? c.answer.slice(0, 69) + '…' : c.answer;
      tiles.push({ id: `${c.id}-p`, cardId: c.id, side: 'prompt', text: shortPrompt });
      tiles.push({ id: `${c.id}-a`, cardId: c.id, side: 'answer', text: shortAns });
    }
    setMatchTiles(shuffleArray(tiles));
    setSelectedTileId(null);
    setMatchedCardIds(new Set());
    setWrongPairIds(null);
    setMatchElapsed(0);
    setMatchFinished(false);
  };

  // Match stopwatch
  useEffect(() => {
    if (mode !== 'match' || matchFinished || matchTiles.length === 0) return;
    const timer = window.setInterval(() => {
      setMatchElapsed((t) => Number((t + 0.1).toFixed(1)));
    }, 100);
    return () => window.clearInterval(timer);
  }, [mode, matchFinished, matchTiles.length]);

  const currentCard: Flashcard | undefined = queue[0];

  // Decide active format in adaptive Memorise mode based on mastery + variety
  const activeFormat: MemoriseFormat = useMemo(() => {
    if (mode === 'flashcards') return 'flip';
    if (mode === 'quiz') return 'mcq';
    if (mode === 'cloze') return 'cloze';
    if (!currentCard) return 'mcq';
    const prog = progress[currentCard.id];
    const reps = prog?.repetitions ?? 0;
    if (reps === 0) return turnIndex % 2 === 0 ? 'mcq' : 'cloze';
    if (reps === 1) return turnIndex % 3 === 0 ? 'flip' : 'cloze';
    return turnIndex % 3 === 0 ? 'mcq' : turnIndex % 3 === 1 ? 'cloze' : 'flip';
  }, [mode, currentCard, progress, turnIndex]);

  // Build word bank tiles for Cloze Blitz
  const clozeParsed = useMemo(() => {
    if (!currentCard) return { segments: [], blanks: [] };
    return parseCloze(currentCard.clozeText);
  }, [currentCard]);

  const clozeWordBank = useMemo(() => {
    if (!currentCard) return [];
    const target = clozeParsed.blanks[0] || currentCard.answer;
    const pool = new Set<string>([target]);
    // Pull smart distractors from the same card's choices or other cards in deck
    for (const ch of currentCard.choices) {
      if (pool.size >= 4) break;
      if (ch.length <= 42 && !isCloseMatch(ch, target)) pool.add(ch);
    }
    const deckPeers = shuffleArray(
      allCards.filter((c) => c.deckId === currentCard.deckId && c.id !== currentCard.id)
    );
    for (const peer of deckPeers) {
      if (pool.size >= 4) break;
      const peerBlank = parseCloze(peer.clozeText).blanks[0] || peer.answer;
      if (peerBlank.length <= 42 && !isCloseMatch(peerBlank, target)) {
        pool.add(peerBlank);
      }
    }
    return shuffleArray(Array.from(pool));
  }, [currentCard, clozeParsed, allCards]);

  const outOfHearts = !stats.unlimitedHearts && stats.hearts <= 0 && mode !== 'flashcards';

  const triggerMistakeShake = () => {
    setShakeCard(true);
    window.setTimeout(() => setShakeCard(false), 380);
  };

  const advanceQueue = (wasCorrect: boolean, grade: ReviewGrade) => {
    if (!currentCard) return;
    const nextCombo = wasCorrect ? combo + 1 : 0;
    const multiplier = Math.min(3, 1 + Math.floor(nextCombo / 3));
    const earnedXp = wasCorrect ? 10 * multiplier : 2;
    const lostHeart = !wasCorrect && mode !== 'flashcards' && !stats.unlimitedHearts;

    onRecordReview(currentCard.id, grade, earnedXp, lostHeart);
    setSessionXp((x) => x + earnedXp);
    setCombo(nextCombo);
    setMaxCombo((m) => Math.max(m, nextCombo));

    if (wasCorrect) {
      setSessionCorrect((c) => c + 1);
      const nextDone = new Set(completedUniqueIds);
      nextDone.add(currentCard.id);
      setCompletedUniqueIds(nextDone);

      const remaining = queue.slice(1);
      if (remaining.length === 0) {
        setIsComplete(true);
        setMascotMood('celebrate');
        playSound('complete', stats.soundEnabled);
        confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 } });
      } else {
        setQueue(remaining);
      }
    } else {
      setSessionWrong((w) => w + 1);
      // Gizmo core mechanic: re-queue missed card 2 positions later in the session!
      const remaining = queue.slice(1);
      const insertAt = Math.min(2, remaining.length);
      remaining.splice(insertAt, 0, currentCard);
      setQueue(remaining);
    }

    setFlipped(false);
    setSelectedChoice(null);
    setClozeInput('');
    setAnswerState('idle');
    setShowTutor(false);
    setTurnIndex((t) => t + 1);
    setMascotMood('happy');
  };

  const handleSelectMcq = (idx: number) => {
    if (!currentCard || answerState !== 'idle' || outOfHearts) return;
    setSelectedChoice(idx);
    const correct = idx === currentCard.correctChoiceIndex;
    setAnswerState(correct ? 'correct' : 'wrong');
    setMascotMood(correct ? 'excited' : 'sad');
    playSound(correct ? 'correct' : 'wrong', stats.soundEnabled);
    if (!correct) {
      triggerMistakeShake();
      setShowTutor(true);
    }
  };

  const handleSubmitCloze = (submittedValue: string) => {
    if (!currentCard || answerState !== 'idle' || outOfHearts) return;
    const expected = clozeParsed.blanks[0] || currentCard.answer;
    setClozeInput(submittedValue);
    const correct = isCloseMatch(submittedValue, expected);
    setAnswerState(correct ? 'correct' : 'wrong');
    setMascotMood(correct ? 'excited' : 'sad');
    playSound(correct ? 'correct' : 'wrong', stats.soundEnabled);
    if (!correct) {
      triggerMistakeShake();
      setShowTutor(true);
    }
  };

  const handleFlipRate = (grade: ReviewGrade) => {
    const correct = grade !== 'again';
    playSound(correct ? 'correct' : 'wrong', stats.soundEnabled);
    advanceQueue(correct, grade);
  };

  const handleContinueAfterCheck = () => {
    if (answerState === 'correct') {
      advanceQueue(true, 'good');
    } else if (answerState === 'wrong') {
      advanceQueue(false, 'again');
    }
  };

  // Match Rush click handler
  const handleMatchTileClick = (tile: MatchTile) => {
    if (matchedCardIds.has(tile.cardId) || wrongPairIds) return;
    playSound('click', stats.soundEnabled);

    if (!selectedTileId) {
      setSelectedTileId(tile.id);
      return;
    }
    if (selectedTileId === tile.id) {
      setSelectedTileId(null);
      return;
    }

    const first = matchTiles.find((t) => t.id === selectedTileId);
    if (!first) return;

    if (first.cardId === tile.cardId && first.side !== tile.side) {
      const nextMatched = new Set(matchedCardIds);
      nextMatched.add(tile.cardId);
      setMatchedCardIds(nextMatched);
      setSelectedTileId(null);
      setMascotMood('excited');
      playSound('correct', stats.soundEnabled);

      const totalPairs = matchTiles.length / 2;
      if (nextMatched.size === totalPairs) {
        setMatchFinished(true);
        setMascotMood('celebrate');
        const bonusXp = Math.max(25, Math.round(70 - matchElapsed));
        onRecordMatchTime(matchElapsed, bonusXp);
        setSessionXp((x) => x + bonusXp);
        playSound('complete', stats.soundEnabled);
        confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 } });
      }
    } else {
      setWrongPairIds([first.id, tile.id]);
      setSelectedTileId(null);
      setMascotMood('sad');
      playSound('wrong', stats.soundEnabled);
      window.setTimeout(() => {
        setWrongPairIds(null);
        setMascotMood('happy');
      }, 480);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isComplete || mode === 'match' || outOfHearts) return;
      const target = e.target as HTMLElement | null;
      const inInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if (e.key === 'Enter' && answerState !== 'idle') {
        e.preventDefault();
        handleContinueAfterCheck();
        return;
      }

      if (inInput) return;

      if (activeFormat === 'flip') {
        if (e.code === 'Space') {
          e.preventDefault();
          setFlipped((f) => {
            playSound('flip', stats.soundEnabled);
            return !f;
          });
        } else if (flipped) {
          if (e.key === '1') handleFlipRate('again');
          if (e.key === '2') handleFlipRate('hard');
          if (e.key === '3') handleFlipRate('good');
          if (e.key === '4') handleFlipRate('easy');
        }
      } else if (activeFormat === 'mcq' && answerState === 'idle') {
        if (['1', '2', '3', '4'].includes(e.key)) {
          handleSelectMcq(Number(e.key) - 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const progressPct =
    cards.length > 0 ? Math.min(100, Math.round((completedUniqueIds.size / cards.length) * 100)) : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-20 lg:pb-8">
      {/* Top Study Session Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onExit}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>

        <div className="flex flex-wrap items-center gap-1.5">
          {MODE_LABELS.map((m) => (
            <button
              key={m.id}
              onClick={() => onChangeMode(m.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                mode === m.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800'
              }`}
            >
              <span className="mr-1">{m.emoji}</span>
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Session Progress Bar & Live Combo */}
      {mode !== 'match' && !isComplete && (
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center justify-between text-xs font-bold">
              <span className="truncate text-slate-700 dark:text-slate-200">{title}</span>
              <span className="text-indigo-600 dark:text-indigo-400">
                {completedUniqueIds.size} / {cards.length} mastered this run
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {combo >= 2 && (
            <div className="animate-pop-in flex items-center gap-1 rounded-xl bg-amber-100 px-2.5 py-1 text-xs font-black text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
              <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              <span>{combo}x</span>
            </div>
          )}

          <button
            onClick={() => setQueue((q) => shuffleArray(q))}
            title="Shuffle remaining queue"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <Shuffle className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Out of Hearts Modal Overlay (Gizmo style with friendly refill) */}
      {outOfHearts && !isComplete && (
        <div className="animate-pop-in rounded-3xl border-2 border-rose-200 bg-white p-8 text-center shadow-lg dark:border-rose-500/30 dark:bg-slate-900">
          <div className="mx-auto mb-3 flex justify-center">
            <GizmoMascot mood="sad" size={88} />
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">
            Out of Hearts!
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
            Mistakes are how active recall rewires memory. Refill your hearts for free or switch on{' '}
            <strong>Unlimited Practice Hearts</strong> to keep grinding without interruptions!
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={onRefillHearts}
              className="btn-3d inline-flex items-center gap-2 rounded-2xl border-b-4 border-rose-700 bg-rose-500 px-6 py-3 text-sm font-extrabold text-white hover:bg-rose-400"
            >
              <Heart className="h-4 w-4 fill-white" />
              <span>Refill 5 Hearts Free</span>
            </button>
            <button
              onClick={onToggleUnlimitedHearts}
              className="btn-3d inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 px-6 py-3 text-sm font-extrabold text-white hover:bg-indigo-500"
            >
              <InfinityIcon className="h-4 w-4" />
              <span>Enable Unlimited Hearts</span>
            </button>
          </div>
        </div>
      )}

      {/* MATCH RUSH MODE */}
      {mode === 'match' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <GizmoMascot mood={mascotMood} size={46} />
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  ⚡ Match Rush — {title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Match each biochemistry prompt with its exact chemical counterpart as fast as you can!
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 font-mono text-sm font-black text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                <Timer className="h-4 w-4" />
                <span>{matchElapsed.toFixed(1)}s</span>
              </div>
              {stats.bestMatchSeconds !== null && (
                <div className="hidden items-center gap-1 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 sm:flex">
                  <Trophy className="h-3.5 w-3.5" />
                  <span>Best: {stats.bestMatchSeconds.toFixed(1)}s</span>
                </div>
              )}
              <button
                onClick={() => initMatchBoard(cards)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {matchFinished ? (
            <div className="animate-pop-in rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm dark:border-emerald-500/30 dark:bg-slate-900">
              <div className="mx-auto mb-3 flex justify-center">
                <GizmoMascot mood="celebrate" size={90} className="animate-gizmo-float" />
              </div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                Board Cleared in {matchElapsed.toFixed(1)}s!
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Earned <strong className="text-indigo-600 dark:text-indigo-400">+{sessionXp} XP</strong> for speed & accuracy.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <button
                  onClick={() => initMatchBoard(cards)}
                  className="btn-3d rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 px-6 py-3 text-sm font-extrabold text-white hover:bg-indigo-500"
                >
                  Play New Board
                </button>
                <button
                  onClick={onExit}
                  className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Back to Decks
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {matchTiles.map((tile) => {
                const isMatched = matchedCardIds.has(tile.cardId);
                const isSelected = selectedTileId === tile.id;
                const isWrong = wrongPairIds?.includes(tile.id);

                return (
                  <button
                    key={tile.id}
                    disabled={isMatched}
                    onClick={() => handleMatchTileClick(tile)}
                    className={`min-h-[96px] rounded-2xl border-2 p-3.5 text-left text-xs font-semibold transition sm:text-sm ${
                      isMatched
                        ? 'scale-95 border-emerald-200 bg-emerald-50/40 text-emerald-700/40 opacity-35 dark:border-emerald-800 dark:bg-emerald-950/20'
                        : isWrong
                          ? 'animate-shake border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
                          : isSelected
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-950 shadow-md ring-2 ring-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-100'
                            : tile.side === 'prompt'
                              ? 'border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
                              : 'border-violet-200/80 bg-violet-50/50 text-violet-950 hover:border-violet-400 hover:shadow-xs dark:border-violet-800/60 dark:bg-violet-950/30 dark:text-violet-100'
                    }`}
                  >
                    <span
                      className={`mb-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${
                        tile.side === 'prompt'
                          ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          : 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300'
                      }`}
                    >
                      {tile.side === 'prompt' ? 'Prompt' : 'Match'}
                    </span>
                    <div className="leading-snug">{tile.text}</div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SESSION COMPLETE SCREEN (Memorise / Flashcards / Quiz / Cloze) */}
      {mode !== 'match' && isComplete && (
        <div className="animate-pop-in rounded-3xl border border-indigo-200 bg-white p-8 text-center shadow-lg dark:border-indigo-500/30 dark:bg-slate-900">
          <div className="mx-auto mb-3 flex justify-center">
            <GizmoMascot mood="celebrate" size={96} className="animate-gizmo-float" />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            Session Complete!
          </span>
          <h2 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">
            Awesome Active Recall!
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Spaced repetition intervals have been updated for all {cards.length} cards.
          </p>

          <div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-3">
            <div className="rounded-2xl bg-indigo-50 p-4 dark:bg-indigo-500/15">
              <Zap className="mx-auto h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <div className="mt-1 text-xl font-black text-indigo-900 dark:text-indigo-200">
                +{sessionXp}
              </div>
              <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">XP Earned</div>
            </div>
            <div className="rounded-2xl bg-emerald-50 p-4 dark:bg-emerald-500/15">
              <CheckCircle2 className="mx-auto h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <div className="mt-1 text-xl font-black text-emerald-900 dark:text-emerald-200">
                {sessionCorrect + sessionWrong > 0
                  ? Math.round((sessionCorrect / (sessionCorrect + sessionWrong)) * 100)
                  : 100}
                %
              </div>
              <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">Accuracy</div>
            </div>
            <div className="rounded-2xl bg-amber-50 p-4 dark:bg-amber-500/15">
              <Flame className="mx-auto h-5 w-5 text-amber-600 dark:text-amber-400" />
              <div className="mt-1 text-xl font-black text-amber-900 dark:text-amber-200">
                {maxCombo}x
              </div>
              <div className="text-[11px] font-bold text-amber-600 dark:text-amber-400">Best Streak</div>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => {
                setQueue(shuffleArray(cards));
                setCompletedUniqueIds(new Set());
                setIsComplete(false);
                setSessionCorrect(0);
                setSessionWrong(0);
                setSessionXp(0);
              }}
              className="btn-3d inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 px-6 py-3 text-sm font-extrabold text-white hover:bg-indigo-500"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Study Again</span>
            </button>
            <button
              onClick={() => onChangeMode('match')}
              className="btn-3d inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-6 py-3 text-sm font-extrabold text-white hover:bg-emerald-400"
            >
              <span>⚡ Try Match Rush</span>
            </button>
            <button
              onClick={onExit}
              className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* ACTIVE CARD STAGE (Memorise / Flashcards / Quiz / Cloze) */}
      {mode !== 'match' && !isComplete && !outOfHearts && currentCard && (
        <div className={`space-y-4 ${shakeCard ? 'animate-shake' : ''}`}>
          {/* Card Header Metadata */}
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-indigo-100 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                {activeFormat === 'cloze'
                  ? '🧩 Fill the Blank'
                  : activeFormat === 'mcq'
                    ? '🎯 Active Recall Quiz'
                    : '🃏 Flip & Rate'}
              </span>
              {currentCard.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="hidden rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400 sm:inline-block"
                >
                  #{tag}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {activeFormat === 'cloze' && (
                <div className="flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-bold dark:bg-slate-800">
                  <button
                    onClick={() => setClozeStyle('tiles')}
                    className={`rounded-md px-2 py-1 transition ${
                      clozeStyle === 'tiles'
                        ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-700 dark:text-indigo-300'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Word Bank
                  </button>
                  <button
                    onClick={() => setClozeStyle('type')}
                    className={`rounded-md px-2 py-1 transition ${
                      clozeStyle === 'type'
                        ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-700 dark:text-indigo-300'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Type
                  </button>
                </div>
              )}
              <button
                onClick={() => onToggleStar(currentCard.id)}
                title="Star card for priority review"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Star
                  className={`h-4.5 w-4.5 ${
                    currentCard.starred ? 'fill-amber-400 text-amber-400' : ''
                  }`}
                />
              </button>
            </div>
          </div>

          {/* FORMAT 1: 3D FLIP FLASHCARD */}
          {activeFormat === 'flip' && (
            <div className="space-y-4">
              <div
                onClick={() => {
                  playSound('flip', stats.soundEnabled);
                  setFlipped((f) => !f);
                }}
                className="perspective-1200 cursor-pointer select-none"
              >
                <div
                  className={`preserve-3d relative min-h-[290px] w-full transition-transform duration-500 ${
                    flipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Front */}
                  <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-3xl border-2 border-slate-200 bg-white p-7 shadow-md dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-400">
                      <span>QUESTION · CLICK OR PRESS SPACE TO FLIP</span>
                      <GizmoMascot mood="thinking" size={38} />
                    </div>
                    <div className="my-4 text-center text-lg font-bold leading-relaxed text-slate-900 dark:text-white sm:text-xl">
                      <HighlightedText text={currentCard.prompt} />
                    </div>
                    <div className="text-center text-xs font-semibold text-indigo-500 dark:text-indigo-400">
                      Tap card to reveal answer & Gizmo Tutor notes
                    </div>
                  </div>

                  {/* Back */}
                  <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between overflow-y-auto rounded-3xl border-2 border-indigo-300 bg-gradient-to-br from-indigo-50 via-white to-violet-50 p-7 shadow-md dark:border-indigo-500/40 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/40">
                    <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      <span>ANSWER</span>
                      <GizmoMascot mood="happy" size={38} />
                    </div>
                    <div className="my-3 text-center text-xl font-black text-slate-900 dark:text-white">
                      {currentCard.answer}
                    </div>
                    <div className="space-y-2 rounded-2xl bg-white/90 p-4 text-left text-xs leading-relaxed text-slate-700 ring-1 ring-indigo-100 dark:bg-slate-800/80 dark:text-slate-200 dark:ring-slate-700">
                      <div className="flex items-center gap-1.5 font-extrabold text-indigo-700 dark:text-indigo-300">
                        <Lightbulb className="h-3.5 w-3.5" />
                        <span>Gizmo Tutor Breakdown</span>
                      </div>
                      <p>{currentCard.tutorExplanation}</p>
                      {currentCard.examTrap && (
                        <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 font-semibold text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
                          ⚠️ Exam Trap: {currentCard.examTrap}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {flipped ? (
                <div className="animate-pop-in grid grid-cols-4 gap-2.5">
                  {(
                    [
                      {
                        grade: 'again',
                        label: 'Again',
                        key: '1',
                        cls: 'border-rose-700 bg-rose-500 hover:bg-rose-400',
                      },
                      {
                        grade: 'hard',
                        label: 'Hard',
                        key: '2',
                        cls: 'border-amber-700 bg-amber-500 hover:bg-amber-400',
                      },
                      {
                        grade: 'good',
                        label: 'Good',
                        key: '3',
                        cls: 'border-emerald-700 bg-emerald-500 hover:bg-emerald-400',
                      },
                      {
                        grade: 'easy',
                        label: 'Easy',
                        key: '4',
                        cls: 'border-indigo-800 bg-indigo-600 hover:bg-indigo-500',
                      },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.grade}
                      onClick={() => handleFlipRate(btn.grade)}
                      className={`btn-3d flex flex-col items-center rounded-2xl border-b-4 px-2 py-3 text-white ${btn.cls}`}
                    >
                      <span className="text-sm font-black">{btn.label}</span>
                      <span className="mt-0.5 text-[11px] font-bold opacity-90">
                        {formatIntervalLabel(progress[currentCard.id], currentCard.id, btn.grade)} · [{btn.key}]
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <button
                  onClick={() => {
                    playSound('flip', stats.soundEnabled);
                    setFlipped(true);
                  }}
                  className="btn-3d w-full rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 py-3.5 text-sm font-extrabold text-white hover:bg-indigo-500"
                >
                  Show Answer (Space)
                </button>
              )}
            </div>
          )}

          {/* FORMAT 2: MULTIPLE CHOICE (QUIZ / MEMORISE) */}
          {activeFormat === 'mcq' && (
            <div className="rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <div className="mb-4 flex items-start gap-3.5">
                <GizmoMascot mood={mascotMood} size={46} className="shrink-0" />
                <div className="text-base font-bold leading-snug text-slate-900 dark:text-white sm:text-lg">
                  <HighlightedText text={currentCard.prompt} />
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {currentCard.choices.map((choice, idx) => {
                  const isCorrectOpt = idx === currentCard.correctChoiceIndex;
                  const isChosen = selectedChoice === idx;
                  let style =
                    'border-slate-200 bg-white text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100 dark:hover:border-indigo-500';
                  if (answerState !== 'idle') {
                    if (isCorrectOpt) {
                      style =
                        'border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-100 dark:ring-emerald-500/40';
                    } else if (isChosen && !isCorrectOpt) {
                      style =
                        'border-rose-500 bg-rose-50 text-rose-950 dark:bg-rose-500/20 dark:text-rose-100';
                    } else {
                      style =
                        'border-slate-200 bg-slate-50 text-slate-400 opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      disabled={answerState !== 'idle'}
                      onClick={() => handleSelectMcq(idx)}
                      className={`btn-3d flex items-start gap-3 rounded-2xl border-2 border-b-4 p-4 text-left text-sm font-bold transition ${style}`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-black text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                        {idx + 1}
                      </span>
                      <span className="leading-snug">{choice}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* FORMAT 3: CLOZE BLITZ (FILL IN THE BLANK) */}
          {activeFormat === 'cloze' && (
            <div className="rounded-3xl border-2 border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7">
              <div className="mb-4 flex items-center gap-3">
                <GizmoMascot mood={mascotMood} size={48} className="shrink-0" />
                <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Complete the biochemical concept
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 p-5 text-base font-semibold leading-loose text-slate-900 dark:bg-slate-800/60 dark:text-slate-100 sm:text-lg">
                {clozeParsed.segments.map((seg, idx) => {
                  if (seg.type === 'text') {
                    return <HighlightedText key={idx} text={seg.content} />;
                  }
                  const filled =
                    answerState !== 'idle'
                      ? seg.content
                      : clozeInput
                        ? clozeInput
                        : '________';
                  return (
                    <span
                      key={idx}
                      className={`mx-1 inline-block rounded-xl border-2 px-3 py-0.5 font-extrabold transition ${
                        answerState === 'correct'
                          ? 'border-emerald-500 bg-emerald-100 text-emerald-900 dark:bg-emerald-500/25 dark:text-emerald-200'
                          : answerState === 'wrong'
                            ? 'border-rose-500 bg-rose-100 text-rose-900 dark:bg-rose-500/25 dark:text-rose-200'
                            : 'border-dashed border-indigo-400 bg-indigo-50 text-indigo-700 dark:border-indigo-400/70 dark:bg-indigo-500/20 dark:text-indigo-200'
                      }`}
                    >
                      {filled}
                    </span>
                  );
                })}
              </div>

              {answerState === 'idle' && clozeStyle === 'tiles' && (
                <div className="mt-5">
                  <p className="mb-2.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                    Tap the matching term:
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {clozeWordBank.map((tileText, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSubmitCloze(tileText)}
                        className="btn-3d rounded-2xl border-2 border-b-4 border-indigo-200 bg-white px-4 py-2.5 text-sm font-extrabold text-indigo-900 hover:border-indigo-400 hover:bg-indigo-50 dark:border-indigo-500/40 dark:bg-slate-800 dark:text-indigo-200 dark:hover:bg-indigo-950/60"
                      >
                        {tileText}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {answerState === 'idle' && clozeStyle === 'type' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (clozeInput.trim()) handleSubmitCloze(clozeInput.trim());
                  }}
                  className="mt-5 flex flex-col gap-2.5 sm:flex-row"
                >
                  <input
                    type="text"
                    autoFocus
                    value={clozeInput}
                    onChange={(e) => setClozeInput(e.target.value)}
                    placeholder="Type the missing term (e.g., alpha(1->4), Cu2O, ceramide)..."
                    className="flex-1 rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="submit"
                    className="btn-3d rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 px-6 py-3 text-sm font-extrabold text-white hover:bg-indigo-500"
                  >
                    Check
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSubmitCloze('__skip__')}
                    className="rounded-2xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    I don&apos;t know
                  </button>
                </form>
              )}
            </div>
          )}

          {/* FEEDBACK & GIZMO AI TUTOR DRAWER (for MCQ & Cloze) */}
          {activeFormat !== 'flip' && answerState !== 'idle' && (
            <div
              className={`animate-pop-in rounded-3xl border-2 p-5 ${
                answerState === 'correct'
                  ? 'border-emerald-300 bg-emerald-50/90 dark:border-emerald-500/40 dark:bg-emerald-950/35'
                  : 'border-rose-300 bg-rose-50/90 dark:border-rose-500/40 dark:bg-rose-950/35'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {answerState === 'correct' ? (
                    <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <XCircle className="h-6 w-6 text-rose-600 dark:text-rose-400" />
                  )}
                  <div>
                    <div
                      className={`text-base font-black ${
                        answerState === 'correct'
                          ? 'text-emerald-900 dark:text-emerald-200'
                          : 'text-rose-900 dark:text-rose-200'
                      }`}
                    >
                      {answerState === 'correct'
                        ? combo >= 2
                          ? `Spot on! ${combo + 1}x Combo Streak!`
                          : 'Correct! +10 XP'
                        : 'Not quite — we will re-test this card soon!'}
                    </div>
                    {answerState === 'wrong' && (
                      <div className="text-xs font-bold text-rose-800 dark:text-rose-300">
                        Correct answer:{' '}
                        <span className="underline">
                          {activeFormat === 'cloze'
                            ? clozeParsed.blanks[0] || currentCard.answer
                            : currentCard.choices[currentCard.correctChoiceIndex]}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowTutor((s) => !s)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-indigo-700 shadow-2xs ring-1 ring-indigo-200 hover:bg-indigo-50 dark:bg-slate-900 dark:text-indigo-300 dark:ring-indigo-500/40"
                  >
                    <HelpCircle className="h-4 w-4" />
                    <span>{showTutor ? 'Hide Tutor' : 'Gizmo Tutor'}</span>
                  </button>
                  <button
                    onClick={handleContinueAfterCheck}
                    className={`btn-3d inline-flex items-center gap-1.5 rounded-xl border-b-4 px-5 py-2.5 text-sm font-extrabold text-white ${
                      answerState === 'correct'
                        ? 'border-emerald-700 bg-emerald-600 hover:bg-emerald-500'
                        : 'border-rose-700 bg-rose-600 hover:bg-rose-500'
                    }`}
                  >
                    <span>Continue</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {showTutor && (
                <div className="mt-4 space-y-2 rounded-2xl bg-white/95 p-4 text-xs leading-relaxed text-slate-700 shadow-2xs dark:bg-slate-900/90 dark:text-slate-200">
                  <div className="flex items-center gap-1.5 font-extrabold text-indigo-700 dark:text-indigo-300">
                    <BookOpen className="h-4 w-4" />
                    <span>Why? — Gizmo Chemistry Tutor</span>
                  </div>
                  <p>{currentCard.tutorExplanation}</p>
                  {currentCard.examTrap && (
                    <div className="rounded-xl bg-amber-50 p-2.5 font-semibold text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
                      ⚠️ <strong>Exam Trap:</strong> {currentCard.examTrap}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Keyboard shortcut hint */}
          <div className="hidden items-center justify-center gap-4 text-[11px] font-medium text-slate-400 sm:flex">
            <span className="inline-flex items-center gap-1">
              <Keyboard className="h-3.5 w-3.5" /> Shortcuts:
            </span>
            {activeFormat === 'flip' ? (
              <span>
                <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono dark:bg-slate-800">Space</kbd> Flip ·{' '}
                <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono dark:bg-slate-800">1–4</kbd> Rate
              </span>
            ) : (
              <span>
                <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono dark:bg-slate-800">1–4</kbd> Choose ·{' '}
                <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono dark:bg-slate-800">Enter</kbd> Continue
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> Remaining in queue: {queue.length}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
