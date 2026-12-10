import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Shuffle, Star } from 'lucide-react';
import type { CardProgress, Flashcard, StudyMode } from '../types';
import { formatIntervalLabel, type ReviewGrade } from '../utils/srs';
import { isCloseMatch, parseCloze } from '../utils/textParser';
import { HighlightedText } from './HighlightedText';

interface StudySessionProps {
  title: string;
  mode: StudyMode;
  cards: Flashcard[];
  allCards: Flashcard[];
  progress: Record<string, CardProgress>;
  onChangeMode: (mode: StudyMode) => void;
  onRecordReview: (cardId: string, grade: ReviewGrade) => void;
  onToggleStar: (cardId: string) => void;
  onExit: () => void;
}

type CardFormat = 'flip' | 'cloze' | 'mcq';

const MODES: Array<{ id: StudyMode; label: string }> = [
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'memorise', label: 'Memorise' },
  { id: 'cloze', label: 'Cloze' },
  { id: 'quiz', label: 'Quiz' },
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const StudySession: React.FC<StudySessionProps> = ({
  title,
  mode,
  cards,
  allCards,
  progress,
  onChangeMode,
  onRecordReview,
  onToggleStar,
  onExit,
}) => {
  const [queue, setQueue] = useState<Flashcard[]>(() => cards);
  const [doneIds, setDoneIds] = useState<Set<string>>(() => new Set());
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [isComplete, setIsComplete] = useState(false);

  const [flipped, setFlipped] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [clozeInput, setClozeInput] = useState('');
  const [clozeStyle, setClozeStyle] = useState<'tiles' | 'type'>('tiles');
  const [answerState, setAnswerState] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showExplanation, setShowExplanation] = useState(false);
  const [turnIndex, setTurnIndex] = useState(0);

  useEffect(() => {
    setQueue(cards);
    setDoneIds(new Set());
    setCorrectCount(0);
    setWrongCount(0);
    setIsComplete(false);
    setFlipped(false);
    setSelectedChoice(null);
    setClozeInput('');
    setAnswerState('idle');
    setShowExplanation(false);
    setTurnIndex(0);
  }, [mode, cards]);

  const currentCard = queue[0];

  const activeFormat: CardFormat = useMemo(() => {
    if (mode === 'flashcards') return 'flip';
    if (mode === 'cloze') return 'cloze';
    if (mode === 'quiz') return 'mcq';
    if (!currentCard) return 'flip';
    const reps = progress[currentCard.id]?.repetitions ?? 0;
    if (reps === 0) return turnIndex % 2 === 0 ? 'mcq' : 'cloze';
    return turnIndex % 3 === 0 ? 'flip' : turnIndex % 3 === 1 ? 'cloze' : 'mcq';
  }, [mode, currentCard, progress, turnIndex]);

  const clozeParsed = useMemo(() => {
    if (!currentCard) return { segments: [], blanks: [] };
    return parseCloze(currentCard.clozeText);
  }, [currentCard]);

  const clozeWordBank = useMemo(() => {
    if (!currentCard) return [];
    const target = clozeParsed.blanks[0] || currentCard.answer;
    const pool = new Set<string>([target]);
    for (const ch of currentCard.choices) {
      if (pool.size >= 4) break;
      if (ch.length <= 44 && !isCloseMatch(ch, target)) pool.add(ch);
    }
    const peers = shuffleArray(
      allCards.filter((c) => c.deckId === currentCard.deckId && c.id !== currentCard.id)
    );
    for (const peer of peers) {
      if (pool.size >= 4) break;
      const peerBlank = parseCloze(peer.clozeText).blanks[0] || peer.answer;
      if (peerBlank.length <= 44 && !isCloseMatch(peerBlank, target)) pool.add(peerBlank);
    }
    return shuffleArray(Array.from(pool));
  }, [currentCard, clozeParsed, allCards]);

  const advance = (wasCorrect: boolean, grade: ReviewGrade) => {
    if (!currentCard) return;
    onRecordReview(currentCard.id, grade);

    if (wasCorrect) {
      setCorrectCount((c) => c + 1);
      const nextDone = new Set(doneIds);
      nextDone.add(currentCard.id);
      setDoneIds(nextDone);

      const rest = queue.slice(1);
      if (rest.length === 0) {
        setIsComplete(true);
      } else {
        setQueue(rest);
      }
    } else {
      setWrongCount((w) => w + 1);
      const rest = queue.slice(1);
      const insertAt = Math.min(2, rest.length);
      rest.splice(insertAt, 0, currentCard);
      setQueue(rest);
    }

    setFlipped(false);
    setSelectedChoice(null);
    setClozeInput('');
    setAnswerState('idle');
    setShowExplanation(false);
    setTurnIndex((t) => t + 1);
  };

  const handleSelectMcq = (idx: number) => {
    if (!currentCard || answerState !== 'idle') return;
    setSelectedChoice(idx);
    const ok = idx === currentCard.correctChoiceIndex;
    setAnswerState(ok ? 'correct' : 'wrong');
    if (!ok) setShowExplanation(true);
  };

  const handleSubmitCloze = (value: string) => {
    if (!currentCard || answerState !== 'idle') return;
    const expected = clozeParsed.blanks[0] || currentCard.answer;
    setClozeInput(value);
    const ok = isCloseMatch(value, expected);
    setAnswerState(ok ? 'correct' : 'wrong');
    if (!ok) setShowExplanation(true);
  };

  const handleContinue = () => {
    if (answerState === 'correct') advance(true, 'good');
    else if (answerState === 'wrong') advance(false, 'again');
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isComplete) return;
      const target = e.target as HTMLElement | null;
      const inInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if (e.key === 'Enter' && answerState !== 'idle') {
        e.preventDefault();
        handleContinue();
        return;
      }
      if (inInput) return;

      if (activeFormat === 'flip') {
        if (e.code === 'Space') {
          e.preventDefault();
          setFlipped((f) => !f);
        } else if (flipped) {
          if (e.key === '1') advance(false, 'again');
          if (e.key === '2') advance(true, 'hard');
          if (e.key === '3') advance(true, 'good');
          if (e.key === '4') advance(true, 'easy');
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

  const pct = cards.length > 0 ? Math.min(100, Math.round((doneIds.size / cards.length) * 100)) : 0;

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-12">
      {/* Minimal Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onExit}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{title}</span>
        </button>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-zinc-200 bg-white p-0.5 dark:border-zinc-800 dark:bg-zinc-900">
            {MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => onChangeMode(m.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  mode === m.id
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Hairline Progress Bar */}
      {!isComplete && (
        <div className="space-y-2">
          <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-zinc-900 transition-all duration-300 dark:bg-zinc-100"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-zinc-400 dark:text-zinc-500">
            <span className="tabular-nums">
              {doneIds.size} / {cards.length}
            </span>
            <div className="flex items-center gap-2">
              {activeFormat === 'cloze' && (
                <button
                  onClick={() => setClozeStyle((s) => (s === 'tiles' ? 'type' : 'tiles'))}
                  className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  {clozeStyle === 'tiles' ? 'Switch to typing' : 'Switch to tiles'}
                </button>
              )}
              <button
                onClick={() => setQueue((q) => shuffleArray(q))}
                title="Shuffle remaining"
                aria-label="Shuffle remaining"
                className="p-1 text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200"
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>
              {currentCard && (
                <button
                  onClick={() => onToggleStar(currentCard.id)}
                  title="Star card"
                  aria-label="Star card"
                  className="p-1 text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200"
                >
                  <Star
                    className={`h-3.5 w-3.5 ${
                      currentCard.starred
                        ? 'fill-zinc-900 text-zinc-900 dark:fill-zinc-100 dark:text-zinc-100'
                        : ''
                    }`}
                  />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Session Complete */}
      {isComplete && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
          <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
            Session complete
          </h2>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            {cards.length} cards reviewed ·{' '}
            {correctCount + wrongCount > 0
              ? Math.round((correctCount / (correctCount + wrongCount)) * 100)
              : 100}
            % accuracy
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              onClick={() => {
                setQueue(shuffleArray(cards));
                setDoneIds(new Set());
                setCorrectCount(0);
                setWrongCount(0);
                setIsComplete(false);
              }}
              className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              Study again
            </button>
            <button
              onClick={onExit}
              className="rounded-xl border border-zinc-200 px-5 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              Back to decks
            </button>
          </div>
        </div>
      )}

      {/* Active Card Stage */}
      {!isComplete && currentCard && (
        <div className="space-y-4">
          {/* FORMAT 1: 3D FLIP FLASHCARD */}
          {activeFormat === 'flip' && (
            <div className="space-y-4">
              <div
                onClick={() => setFlipped((f) => !f)}
                className="perspective-1200 cursor-pointer select-none"
              >
                <div
                  className={`preserve-3d relative min-h-[320px] w-full transition-transform duration-500 ${
                    flipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Front */}
                  <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-8 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900/70">
                    <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                      Question
                    </div>
                    <div className="my-6 text-center text-lg font-medium leading-relaxed text-zinc-900 dark:text-zinc-100 sm:text-xl">
                      <HighlightedText text={currentCard.prompt} />
                    </div>
                    <div className="text-center text-xs text-zinc-400">
                      Click card or press Space to reveal
                    </div>
                  </div>

                  {/* Back */}
                  <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between overflow-y-auto rounded-2xl border border-zinc-300 bg-white p-8 shadow-2xs dark:border-zinc-700 dark:bg-zinc-900">
                    <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                      Answer
                    </div>
                    <div className="my-4 text-center text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                      {currentCard.answer}
                    </div>
                    <div className="space-y-2 border-t border-zinc-100 pt-4 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                      <p>{currentCard.tutorExplanation}</p>
                      {currentCard.examTrap && (
                        <p className="text-zinc-500 dark:text-zinc-400">
                          <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                            Note:
                          </span>{' '}
                          {currentCard.examTrap}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {flipped ? (
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { grade: 'again', label: 'Again', key: '1', ok: false },
                      { grade: 'hard', label: 'Hard', key: '2', ok: true },
                      { grade: 'good', label: 'Good', key: '3', ok: true },
                      { grade: 'easy', label: 'Easy', key: '4', ok: true },
                    ] as const
                  ).map((b) => (
                    <button
                      key={b.grade}
                      onClick={() => advance(b.ok, b.grade)}
                      className="flex flex-col items-center rounded-xl border border-zinc-200 bg-white px-2 py-2.5 text-zinc-900 transition hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-600"
                    >
                      <span className="text-sm font-medium">{b.label}</span>
                      <span className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">
                        {formatIntervalLabel(progress[currentCard.id], currentCard.id, b.grade)}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <button
                  onClick={() => setFlipped(true)}
                  className="w-full rounded-xl bg-zinc-900 py-3 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  Show answer
                </button>
              )}
            </div>
          )}

          {/* FORMAT 2: MULTIPLE CHOICE */}
          {activeFormat === 'mcq' && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/70 sm:p-8">
              <div className="mb-6 text-base font-medium leading-relaxed text-zinc-900 dark:text-zinc-100 sm:text-lg">
                <HighlightedText text={currentCard.prompt} />
              </div>

              <div className="space-y-2">
                {currentCard.choices.map((choice, idx) => {
                  const isCorrect = idx === currentCard.correctChoiceIndex;
                  const isChosen = selectedChoice === idx;
                  let cls =
                    'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-600';
                  if (answerState !== 'idle') {
                    if (isCorrect) {
                      cls =
                        'border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-200';
                    } else if (isChosen) {
                      cls =
                        'border-red-500 bg-red-50 text-red-950 dark:border-red-500 dark:bg-red-950/50 dark:text-red-200';
                    } else {
                      cls =
                        'border-zinc-200/60 text-zinc-400 opacity-50 dark:border-zinc-800 dark:text-zinc-600';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      disabled={answerState !== 'idle'}
                      onClick={() => handleSelectMcq(idx)}
                      className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${cls}`}
                    >
                      <span className="mt-0.5 text-xs font-medium text-zinc-400 tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="leading-snug">{choice}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* FORMAT 3: CLOZE */}
          {activeFormat === 'cloze' && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/70 sm:p-8">
              <div className="text-base leading-loose text-zinc-900 dark:text-zinc-100 sm:text-lg">
                {clozeParsed.segments.map((seg, idx) => {
                  if (seg.type === 'text') {
                    return <HighlightedText key={idx} text={seg.content} />;
                  }
                  const filled =
                    answerState !== 'idle'
                      ? seg.content
                      : clozeInput || '________';
                  return (
                    <span
                      key={idx}
                      className={`mx-1 inline-block rounded-md border px-2 py-0.5 font-medium ${
                        answerState === 'correct'
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200'
                          : answerState === 'wrong'
                            ? 'border-red-500 bg-red-50 text-red-900 dark:border-red-500 dark:bg-red-950/60 dark:text-red-200'
                            : 'border-dashed border-zinc-400 bg-zinc-50 text-zinc-700 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200'
                      }`}
                    >
                      {filled}
                    </span>
                  );
                })}
              </div>

              {answerState === 'idle' && clozeStyle === 'tiles' && (
                <div className="mt-6 flex flex-wrap gap-2">
                  {clozeWordBank.map((tile, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSubmitCloze(tile)}
                      className="rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm font-medium text-zinc-800 transition hover:border-zinc-400 hover:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-zinc-500"
                    >
                      {tile}
                    </button>
                  ))}
                </div>
              )}

              {answerState === 'idle' && clozeStyle === 'type' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (clozeInput.trim()) handleSubmitCloze(clozeInput.trim());
                  }}
                  className="mt-6 flex gap-2"
                >
                  <input
                    type="text"
                    autoFocus
                    value={clozeInput}
                    onChange={(e) => setClozeInput(e.target.value)}
                    placeholder="Type answer..."
                    className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                  >
                    Check
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Clean Feedback Bar (MCQ & Cloze) */}
          {activeFormat !== 'flip' && answerState !== 'idle' && (
            <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm">
                  <span
                    className={`font-semibold ${
                      answerState === 'correct'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {answerState === 'correct' ? 'Correct' : 'Incorrect'}
                  </span>
                  {answerState === 'wrong' && (
                    <span className="ml-2 text-zinc-600 dark:text-zinc-400">
                      Answer:{' '}
                      <strong className="text-zinc-900 dark:text-zinc-100">
                        {activeFormat === 'cloze'
                          ? clozeParsed.blanks[0] || currentCard.answer
                          : currentCard.choices[currentCard.correctChoiceIndex]}
                      </strong>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowExplanation((s) => !s)}
                    className="rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  >
                    {showExplanation ? 'Hide note' : 'Explanation'}
                  </button>
                  <button
                    onClick={handleContinue}
                    className="rounded-xl bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                  >
                    Continue
                  </button>
                </div>
              </div>

              {showExplanation && (
                <div className="space-y-1.5 border-t border-zinc-100 pt-3 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                  <p>{currentCard.tutorExplanation}</p>
                  {currentCard.examTrap && (
                    <p>
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                        Watch out:
                      </span>{' '}
                      {currentCard.examTrap}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Subtle keyboard hint */}
          <div className="hidden text-center text-[11px] text-zinc-400 sm:block">
            {activeFormat === 'flip'
              ? 'Space to flip · 1–4 to rate'
              : '1–4 to answer · Enter to continue'}
          </div>
        </div>
      )}
    </div>
  );
};
