import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Flag,
  FlaskConical,
  HelpCircle,
  Keyboard,
  Layers,
  Microscope,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import type { ExamQuestion, LabCaseStudy } from '../types';
import { playSound } from '../utils/sound';
import { GizmoMascot, type MascotMood } from './GizmoMascot';

export interface MockExamViewProps {
  questions: ExamQuestion[];
  caseStudies: LabCaseStudy[];
  bestScore: number | null;
  soundEnabled: boolean;
  onCompleteExam: (scorePct: number, xpEarned: number) => void;
  onStudyDeck: (deckId: string) => void;
}

type ExamTab = 'mcq' | 'cases';
type ExamScope = 'all' | 'Carbohydrates' | 'Lipids';
type FeedbackMode = 'practice' | 'strict';
type TimerMode = 'off' | 'stopwatch' | 'countdown';
type ReviewFilter = 'all' | 'missed' | 'correct';

interface DeckMeta {
  title: string;
  section: 'Carbohydrates' | 'Lipids' | 'Lab';
}

const DECK_META: Record<string, DeckMeta> = {
  'carb-structure': { title: 'Structure & Stereochemistry', section: 'Carbohydrates' },
  'carb-hydrolysis': { title: 'Isolation & Hydrolysis', section: 'Carbohydrates' },
  'carb-tests': { title: 'Qualitative Carbohydrate Tests', section: 'Carbohydrates' },
  'carb-reactions': { title: 'Reaction Chemistry & Mechanisms', section: 'Carbohydrates' },
  'lipid-fa': { title: 'Fatty Acids & Physical Properties', section: 'Lipids' },
  'lipid-classes': { title: 'Major Lipid Classes', section: 'Lipids' },
  'lipid-tlc': { title: 'Extraction & TLC Chromatography', section: 'Lipids' },
  'lipid-tests': { title: 'Qualitative Lipid Assays', section: 'Lipids' },
  'lab-unknowns': { title: 'Lab Unknowns & Synthesis', section: 'Lab' },
};

const CHOICE_LETTERS = ['A', 'B', 'C', 'D'] as const;

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function fireCelebrationConfetti() {
  try {
    confetti({
      particleCount: 75,
      spread: 70,
      origin: { y: 0.62 },
    });
  } catch {
    // Ignore confetti errors in non-DOM environments
  }
}

function getLabValueStyle(value: string): string {
  if (value.includes('(+)')) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
  }
  if (value.includes('(−)') || value.includes('(-)')) {
    if (value.includes('*')) {
      return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
    }
    return 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700';
  }
  return 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30';
}

export const MockExamView: React.FC<MockExamViewProps> = ({
  questions,
  caseStudies,
  bestScore,
  soundEnabled,
  onCompleteExam,
  onStudyDeck,
}) => {
  // Primary mode switcher
  const [activeTab, setActiveTab] = useState<ExamTab>('mcq');

  // MCQ Exam configuration & session state
  const [scope, setScope] = useState<ExamScope>('all');
  const [feedbackMode, setFeedbackMode] = useState<FeedbackMode>('practice');
  const [timerMode, setTimerMode] = useState<TimerMode>('off');
  const [timerRunning, setTimerRunning] = useState<boolean>(true);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [countdownSeconds, setCountdownSeconds] = useState<number>(() => questions.length * 60);

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [confirmIncomplete, setConfirmIncomplete] = useState<boolean>(false);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const [lastXpAwarded, setLastXpAwarded] = useState<number>(0);
  const [isNewBest, setIsNewBest] = useState<boolean>(false);

  // Case study interactive state (keyed by caseStudy.id)
  const [caseSelections, setCaseSelections] = useState<Record<string, Record<string, string>>>({});
  const [caseChecked, setCaseChecked] = useState<Record<string, boolean>>({});
  const [caseXpAwarded, setCaseXpAwarded] = useState<Record<string, number>>({});

  const examSubmittedRef = useRef(false);

  // Counts for scope tabs
  const carbCount = useMemo(
    () => questions.filter((q) => q.section === 'Carbohydrates').length,
    [questions]
  );
  const lipidCount = useMemo(
    () => questions.filter((q) => q.section === 'Lipids').length,
    [questions]
  );

  const filteredQuestions = useMemo(() => {
    if (scope === 'all') return questions;
    return questions.filter((q) => q.section === scope);
  }, [questions, scope]);

  const currentQuestion = filteredQuestions[currentIndex] ?? filteredQuestions[0];

  const answeredCount = useMemo(
    () => filteredQuestions.filter((q) => answers[q.id] !== undefined).length,
    [filteredQuestions, answers]
  );

  const flaggedCount = useMemo(
    () => filteredQuestions.filter((q) => flaggedIds[q.id]).length,
    [filteredQuestions, flaggedIds]
  );

  // Reset helper for MCQ exam
  const resetExam = (nextScope: ExamScope = scope, nextTimerMode: TimerMode = timerMode) => {
    const nextList =
      nextScope === 'all' ? questions : questions.filter((q) => q.section === nextScope);
    setCurrentIndex(0);
    setAnswers({});
    setFlaggedIds({});
    setSubmitted(false);
    setConfirmIncomplete(false);
    setReviewFilter('all');
    setLastXpAwarded(0);
    setIsNewBest(false);
    setElapsedSeconds(0);
    setCountdownSeconds(nextList.length * 60);
    setTimerRunning(nextTimerMode !== 'off');
    examSubmittedRef.current = false;
  };

  const handleScopeChange = (nextScope: ExamScope) => {
    if (nextScope === scope) return;
    playSound('click', soundEnabled);
    setScope(nextScope);
    resetExam(nextScope, timerMode);
  };

  const handleFeedbackModeChange = (nextMode: FeedbackMode) => {
    if (nextMode === feedbackMode) return;
    playSound('click', soundEnabled);
    setFeedbackMode(nextMode);
  };

  const handleTimerModeChange = (nextMode: TimerMode) => {
    playSound('click', soundEnabled);
    setTimerMode(nextMode);
    if (nextMode === 'countdown') {
      setCountdownSeconds(filteredQuestions.length * 60);
      setTimerRunning(true);
    } else if (nextMode === 'stopwatch') {
      setElapsedSeconds(0);
      setTimerRunning(true);
    } else {
      setTimerRunning(false);
    }
  };

  // Live exam timer tick
  useEffect(() => {
    if (activeTab !== 'mcq' || submitted || timerMode === 'off' || !timerRunning) {
      return;
    }

    const id = window.setInterval(() => {
      if (timerMode === 'stopwatch') {
        setElapsedSeconds((prev) => prev + 1);
      } else if (timerMode === 'countdown') {
        setCountdownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
      }
    }, 1000);

    return () => window.clearInterval(id);
  }, [activeTab, submitted, timerMode, timerRunning]);

  // Grade and submit MCQ exam
  const finalizeExamSubmission = () => {
    if (examSubmittedRef.current || filteredQuestions.length === 0) return;
    examSubmittedRef.current = true;

    const total = filteredQuestions.length;
    const correct = filteredQuestions.reduce(
      (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
      0
    );
    const scorePct = Math.round((correct / total) * 100);
    const xpEarned = correct * 10 + 50;

    setSubmitted(true);
    setConfirmIncomplete(false);
    setTimerRunning(false);
    setLastXpAwarded(xpEarned);
    setIsNewBest(bestScore === null || scorePct > bestScore);

    onCompleteExam(scorePct, xpEarned);

    if (scorePct >= 75) {
      playSound('complete', soundEnabled);
      fireCelebrationConfetti();
    } else if (scorePct >= 50) {
      playSound('correct', soundEnabled);
    } else {
      playSound('wrong', soundEnabled);
    }
  };

  // Auto-submit when countdown hits zero
  useEffect(() => {
    if (
      activeTab === 'mcq' &&
      !submitted &&
      timerMode === 'countdown' &&
      countdownSeconds === 0 &&
      filteredQuestions.length > 0
    ) {
      finalizeExamSubmission();
    }
  });

  const handleSelectOption = (question: ExamQuestion, optionIndex: number) => {
    if (submitted) return;
    const alreadyAnswered = answers[question.id] !== undefined;
    // In Instant Tutor Feedback mode, lock after first answer so learners commit & review
    if (feedbackMode === 'practice' && alreadyAnswered) return;

    setConfirmIncomplete(false);
    setAnswers((prev) => ({ ...prev, [question.id]: optionIndex }));

    if (feedbackMode === 'practice') {
      if (optionIndex === question.correctIndex) {
        playSound('correct', soundEnabled);
      } else {
        playSound('wrong', soundEnabled);
      }
    } else {
      playSound('click', soundEnabled);
    }
  };

  const handleToggleFlag = (questionId: string) => {
    playSound('click', soundEnabled);
    setFlaggedIds((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const handleAttemptSubmit = () => {
    if (answeredCount < filteredQuestions.length && !confirmIncomplete) {
      playSound('click', soundEnabled);
      setConfirmIncomplete(true);
      return;
    }
    finalizeExamSubmission();
  };

  const jumpToFirstUnanswered = () => {
    const idx = filteredQuestions.findIndex((q) => answers[q.id] === undefined);
    if (idx !== -1) {
      setCurrentIndex(idx);
      setConfirmIncomplete(false);
      playSound('click', soundEnabled);
    }
  };

  // Keyboard shortcuts for MCQ exam: 1-4 to pick option, ArrowLeft / ArrowRight to navigate
  useEffect(() => {
    if (activeTab !== 'mcq' || submitted || !currentQuestion) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        e.preventDefault();
        handleSelectOption(currentQuestion, Number(e.key) - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentIndex((prev) => Math.min(filteredQuestions.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentIndex((prev) => Math.max(0, prev - 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Exam results diagnostics
  const results = useMemo(() => {
    const total = filteredQuestions.length;
    let correct = 0;

    const sectionStats: Record<'Carbohydrates' | 'Lipids', { correct: number; total: number }> = {
      Carbohydrates: { correct: 0, total: 0 },
      Lipids: { correct: 0, total: 0 },
    };

    const deckMap = new Map<
      string,
      {
        deckId: string;
        title: string;
        section: string;
        correct: number;
        total: number;
        topics: Set<string>;
      }
    >();

    for (const q of filteredQuestions) {
      const isRight = answers[q.id] === q.correctIndex;
      if (isRight) correct += 1;

      sectionStats[q.section].total += 1;
      if (isRight) sectionStats[q.section].correct += 1;

      const meta = DECK_META[q.relatedDeckId] ?? {
        title: q.topic,
        section: q.section,
      };

      let entry = deckMap.get(q.relatedDeckId);
      if (!entry) {
        entry = {
          deckId: q.relatedDeckId,
          title: meta.title,
          section: meta.section,
          correct: 0,
          total: 0,
          topics: new Set<string>(),
        };
        deckMap.set(q.relatedDeckId, entry);
      }
      entry.total += 1;
      if (isRight) entry.correct += 1;
      entry.topics.add(q.topic);
    }

    const scorePct = total > 0 ? Math.round((correct / total) * 100) : 0;
    const deckDiagnostics = Array.from(deckMap.values()).map((d) => ({
      ...d,
      topicsList: Array.from(d.topics),
      pct: d.total > 0 ? Math.round((d.correct / d.total) * 100) : 0,
    }));

    return {
      total,
      correct,
      missed: total - correct,
      scorePct,
      sectionStats,
      deckDiagnostics,
    };
  }, [filteredQuestions, answers]);

  const reviewedQuestions = useMemo(() => {
    return filteredQuestions
      .map((q, idx) => ({
        question: q,
        number: idx + 1,
        selected: answers[q.id],
        isCorrect: answers[q.id] === q.correctIndex,
      }))
      .filter((item) => {
        if (reviewFilter === 'missed') return !item.isCorrect;
        if (reviewFilter === 'correct') return item.isCorrect;
        return true;
      });
  }, [filteredQuestions, answers, reviewFilter]);

  // Case study actions
  const handleCaseSelect = (studyId: string, column: string, value: string) => {
    if (caseChecked[studyId]) return;
    playSound('click', soundEnabled);
    setCaseSelections((prev) => ({
      ...prev,
      [studyId]: {
        ...(prev[studyId] ?? {}),
        [column]: value,
      },
    }));
  };

  const handleCheckCaseStudy = (study: LabCaseStudy) => {
    if (caseChecked[study.id]) return;
    const selections = caseSelections[study.id] ?? {};
    const total = study.columns.length;
    const correct = study.columns.reduce(
      (acc, col) => (selections[col] === study.answers[col] ? acc + 1 : acc),
      0
    );
    const scorePct = total > 0 ? Math.round((correct / total) * 100) : 0;
    const xpEarned = correct * 15 + (correct === total ? 25 : 0);

    setCaseChecked((prev) => ({ ...prev, [study.id]: true }));
    setCaseXpAwarded((prev) => ({ ...prev, [study.id]: xpEarned }));

    onCompleteExam(scorePct, xpEarned);

    if (correct === total) {
      playSound('complete', soundEnabled);
      fireCelebrationConfetti();
    } else if (scorePct >= 50) {
      playSound('correct', soundEnabled);
    } else {
      playSound('wrong', soundEnabled);
    }
  };

  const handleResetCaseStudy = (studyId: string) => {
    playSound('click', soundEnabled);
    setCaseSelections((prev) => ({ ...prev, [studyId]: {} }));
    setCaseChecked((prev) => ({ ...prev, [studyId]: false }));
    setCaseXpAwarded((prev) => ({ ...prev, [studyId]: 0 }));
  };

  // Mascot mood selection
  const mascotMood: MascotMood = useMemo(() => {
    if (activeTab === 'cases') {
      const anyAllRight = caseStudies.some((cs) => {
        if (!caseChecked[cs.id]) return false;
        const sel = caseSelections[cs.id] ?? {};
        return cs.columns.every((col) => sel[col] === cs.answers[col]);
      });
      return anyAllRight ? 'celebrate' : 'thinking';
    }
    if (submitted) {
      if (results.scorePct >= 75) return 'celebrate';
      if (results.scorePct >= 50) return 'happy';
      return 'sad';
    }
    return feedbackMode === 'strict' ? 'thinking' : 'excited';
  }, [activeTab, caseStudies, caseChecked, caseSelections, submitted, results.scorePct, feedbackMode]);

  const timeUsedDisplay = useMemo(() => {
    if (timerMode === 'stopwatch') return formatClock(elapsedSeconds);
    if (timerMode === 'countdown') {
      const used = Math.max(0, filteredQuestions.length * 60 - countdownSeconds);
      return formatClock(used);
    }
    return null;
  }, [timerMode, elapsedSeconds, countdownSeconds, filteredQuestions.length]);

  const ringRadius = 54;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringStrokeOffset =
    ringCircumference - (results.scorePct / 100) * ringCircumference;

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-24 lg:pb-10">
      {/* Header & Mode Switcher */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 p-6 text-white shadow-lg sm:p-7">
        <div className="pointer-events-none absolute -top-12 -right-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-emerald-400/20 blur-2xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <GizmoMascot
              mood={mascotMood}
              size={68}
              className="animate-gizmo-float shrink-0 drop-shadow-md"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-xs">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  Exam &amp; Lab Diagnostic Center
                </span>
                {bestScore !== null && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-bold text-emerald-100 ring-1 ring-emerald-300/40">
                    <Trophy className="h-3.5 w-3.5 text-amber-300" />
                    Best Score: {bestScore}%
                  </span>
                )}
              </div>
              <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
                Carbohydrates &amp; Lipids Assessment
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-indigo-100">
                Test exam readiness with {questions.length} integrated MCQs or solve quantitative &amp;
                qualitative lab unknown tables with chemical reasoning.
              </p>
            </div>
          </div>

          {/* Primary Tab Switcher */}
          <div className="inline-flex w-full flex-col gap-2 rounded-2xl bg-slate-950/25 p-1.5 backdrop-blur-xs sm:w-auto sm:flex-row">
            <button
              type="button"
              onClick={() => {
                playSound('click', soundEnabled);
                setActiveTab('mcq');
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold transition ${
                activeTab === 'mcq'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-indigo-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              <ClipboardCheck className="h-4 w-4" />
              <span>{questions.length}-Question Mock Exam</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playSound('click', soundEnabled);
                setActiveTab('cases');
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold transition ${
                activeTab === 'cases'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-indigo-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Microscope className="h-4 w-4" />
              <span>Lab Unknown Case Studies ({caseStudies.length})</span>
            </button>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* TAB 1: FULL 30-QUESTION MOCK EXAM                                     */}
      {/* ===================================================================== */}
      {activeTab === 'mcq' && (
        <>
          {!submitted ? (
            <div className="space-y-5">
              {/* Exam Setup & Live Controls Bar */}
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                  {/* Scope Filter */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mr-1 text-xs font-extrabold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                      Scope
                    </span>
                    {(
                      [
                        { id: 'all', label: `All (${questions.length})` },
                        { id: 'Carbohydrates', label: `Carbohydrates Only (${carbCount})` },
                        { id: 'Lipids', label: `Lipids Only (${lipidCount})` },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleScopeChange(item.id)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                          scope === item.id
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  {/* Tutor Mode & Timer Controls */}
                  <div className="flex flex-wrap items-center gap-3">
                    {/* Feedback Toggle */}
                    <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                      <button
                        type="button"
                        onClick={() => handleFeedbackModeChange('practice')}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                          feedbackMode === 'practice'
                            ? 'bg-white text-emerald-700 shadow-2xs dark:bg-slate-900 dark:text-emerald-300'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        <Zap className="h-3.5 w-3.5" />
                        <span>Instant Tutor Feedback</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFeedbackModeChange('strict')}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                          feedbackMode === 'strict'
                            ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-900 dark:text-indigo-300'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        <Target className="h-3.5 w-3.5" />
                        <span>Strict Exam Mode</span>
                      </button>
                    </div>

                    {/* Timer Mode Selector + Live Readout */}
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                      <button
                        type="button"
                        onClick={() => handleTimerModeChange('off')}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                          timerMode === 'off'
                            ? 'bg-white text-slate-800 shadow-2xs dark:bg-slate-900 dark:text-slate-100'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        Timer Off
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTimerModeChange('stopwatch')}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                          timerMode === 'stopwatch'
                            ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-900 dark:text-indigo-300'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>Stopwatch</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTimerModeChange('countdown')}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                          timerMode === 'countdown'
                            ? 'bg-white text-amber-700 shadow-2xs dark:bg-slate-900 dark:text-amber-300'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        <Timer className="h-3.5 w-3.5" />
                        <span>Countdown ({filteredQuestions.length}m)</span>
                      </button>

                      {timerMode !== 'off' && (
                        <div className="ml-1 flex items-center gap-1.5 border-l border-slate-200 pl-2 dark:border-slate-700">
                          <span
                            className={`font-mono text-xs font-extrabold ${
                              timerMode === 'countdown' && countdownSeconds <= 60
                                ? 'animate-pulse text-rose-600 dark:text-rose-400'
                                : 'text-slate-800 dark:text-slate-100'
                            }`}
                          >
                            {timerMode === 'stopwatch'
                              ? formatClock(elapsedSeconds)
                              : formatClock(countdownSeconds)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setTimerRunning((r) => !r)}
                            title={timerRunning ? 'Pause timer' : 'Resume timer'}
                            className="rounded-md p-1 text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700"
                          >
                            {timerRunning ? (
                              <Pause className="h-3.5 w-3.5" />
                            ) : (
                              <Play className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        playSound('click', soundEnabled);
                        resetExam(scope, timerMode);
                      }}
                      title="Reset current attempt"
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
              </section>

              {filteredQuestions.length === 0 || !currentQuestion ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                    No exam questions available for this filter.
                  </p>
                </div>
              ) : (
                <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
                  {/* Main Question Card */}
                  <div className="space-y-4">
                    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7 dark:border-slate-800 dark:bg-slate-900">
                      {/* Question Meta Header */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-xl bg-slate-900 px-3 py-1 text-xs font-black text-white dark:bg-indigo-500">
                            Q{currentIndex + 1} / {filteredQuestions.length}
                          </span>
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-bold ${
                              currentQuestion.section === 'Carbohydrates'
                                ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                                : 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300'
                            }`}
                          >
                            {currentQuestion.section}
                          </span>
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {currentQuestion.topic}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleFlag(currentQuestion.id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                            flaggedIds[currentQuestion.id]
                              ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300'
                              : 'border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Flag className="h-3.5 w-3.5" />
                          <span>{flaggedIds[currentQuestion.id] ? 'Flagged' : 'Flag'}</span>
                        </button>
                      </div>

                      {/* Question Stem */}
                      <h2 className="mt-5 whitespace-pre-line text-base leading-relaxed font-bold text-slate-900 sm:text-lg dark:text-slate-100">
                        {currentQuestion.question}
                      </h2>

                      {/* A/B/C/D Choice Buttons */}
                      <div className="mt-6 space-y-3">
                        {currentQuestion.choices.map((choice, idx) => {
                          const selectedIdx = answers[currentQuestion.id];
                          const isSelected = selectedIdx === idx;
                          const isRevealed =
                            feedbackMode === 'practice' && selectedIdx !== undefined;
                          const isCorrectChoice = idx === currentQuestion.correctIndex;

                          let containerCls =
                            'border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-500/10';
                          let badgeCls =
                            'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

                          if (isRevealed) {
                            if (isCorrectChoice) {
                              containerCls =
                                'border-emerald-500 bg-emerald-50/90 dark:border-emerald-500 dark:bg-emerald-500/15';
                              badgeCls = 'bg-emerald-600 text-white';
                            } else if (isSelected) {
                              containerCls =
                                'border-rose-400 bg-rose-50/90 animate-shake dark:border-rose-500 dark:bg-rose-500/15';
                              badgeCls = 'bg-rose-600 text-white';
                            } else {
                              containerCls =
                                'border-slate-200 bg-slate-50/60 opacity-65 dark:border-slate-800 dark:bg-slate-900/50';
                            }
                          } else if (isSelected) {
                            containerCls =
                              'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-500/15';
                            badgeCls = 'bg-indigo-600 text-white';
                          }

                          return (
                            <button
                              key={idx}
                              type="button"
                              disabled={isRevealed}
                              onClick={() => handleSelectOption(currentQuestion, idx)}
                              className={`group flex w-full items-start gap-3.5 rounded-2xl border-2 p-4 text-left transition ${containerCls} ${
                                isRevealed ? 'cursor-default' : 'cursor-pointer'
                              }`}
                            >
                              <span
                                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black transition ${badgeCls}`}
                              >
                                {CHOICE_LETTERS[idx]}
                              </span>
                              <span className="flex-1 text-sm leading-relaxed font-medium text-slate-800 dark:text-slate-100">
                                {choice}
                              </span>
                              <span className="hidden shrink-0 items-center gap-1.5 sm:flex">
                                {isRevealed && isCorrectChoice && (
                                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                                )}
                                {isRevealed && isSelected && !isCorrectChoice && (
                                  <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                                )}
                                {!isRevealed && (
                                  <kbd className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-bold text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500">
                                    {idx + 1}
                                  </kbd>
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Instant Tutor Feedback Panel (Practice Mode) */}
                      {feedbackMode === 'practice' && answers[currentQuestion.id] !== undefined && (
                        <div
                          className={`animate-pop-in mt-6 rounded-2xl border p-4 sm:p-5 ${
                            answers[currentQuestion.id] === currentQuestion.correctIndex
                              ? 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                              : 'border-rose-200 bg-rose-50/80 dark:border-rose-500/30 dark:bg-rose-500/10'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              {answers[currentQuestion.id] === currentQuestion.correctIndex ? (
                                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                              )}
                              <span
                                className={`text-sm font-extrabold ${
                                  answers[currentQuestion.id] === currentQuestion.correctIndex
                                    ? 'text-emerald-800 dark:text-emerald-200'
                                    : 'text-rose-800 dark:text-rose-200'
                                }`}
                              >
                                {answers[currentQuestion.id] === currentQuestion.correctIndex
                                  ? 'Correct! +10 XP queued'
                                  : `Incorrect — Answer is ${CHOICE_LETTERS[currentQuestion.correctIndex]}`}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onStudyDeck(currentQuestion.relatedDeckId)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 shadow-2xs ring-1 ring-slate-200 hover:bg-indigo-50 dark:bg-slate-900 dark:text-indigo-300 dark:ring-slate-700 dark:hover:bg-slate-800"
                            >
                              <BookOpen className="h-3.5 w-3.5" />
                              <span>Study Deck</span>
                            </button>
                          </div>
                          <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                            {currentQuestion.explanation}
                          </p>
                        </div>
                      )}

                      {/* Bottom Navigation */}
                      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={currentIndex === 0}
                            onClick={() => {
                              playSound('click', soundEnabled);
                              setCurrentIndex((i) => Math.max(0, i - 1));
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                          >
                            <ArrowLeft className="h-4 w-4" />
                            <span>Previous</span>
                          </button>

                          <button
                            type="button"
                            disabled={currentIndex >= filteredQuestions.length - 1}
                            onClick={() => {
                              playSound('click', soundEnabled);
                              setCurrentIndex((i) =>
                                Math.min(filteredQuestions.length - 1, i + 1)
                              );
                            }}
                            className="btn-3d inline-flex items-center gap-1.5 rounded-xl border-b-4 border-indigo-800 bg-indigo-600 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:border-slate-700 dark:disabled:bg-slate-800"
                          >
                            <span>Next</span>
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="hidden items-center gap-1.5 text-xs font-medium text-slate-400 sm:flex dark:text-slate-500">
                          <Keyboard className="h-3.5 w-3.5" />
                          <span>1–4 pick • ←/→ navigate</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Sidebar: Question Navigator Pill Grid & Submit */}
                  <aside className="space-y-4">
                    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                          Question Navigator
                        </h3>
                        <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          {answeredCount}/{filteredQuestions.length} answered
                        </span>
                      </div>

                      {/* Progress bar */}
                      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-300"
                          style={{
                            width: `${
                              filteredQuestions.length > 0
                                ? Math.round((answeredCount / filteredQuestions.length) * 100)
                                : 0
                            }%`,
                          }}
                        />
                      </div>

                      {/* Pill Grid */}
                      <div className="mt-4 grid grid-cols-5 gap-2">
                        {filteredQuestions.map((q, idx) => {
                          const selected = answers[q.id];
                          const isCurrent = idx === currentIndex;
                          const isFlagged = !!flaggedIds[q.id];
                          const isPracticeGraded =
                            feedbackMode === 'practice' && selected !== undefined;

                          let pillCls =
                            'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700';

                          if (isPracticeGraded) {
                            pillCls =
                              selected === q.correctIndex
                                ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                                : 'bg-rose-500 text-white hover:bg-rose-600';
                          } else if (selected !== undefined) {
                            pillCls = 'bg-indigo-600 text-white hover:bg-indigo-500';
                          }

                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => {
                                playSound('click', soundEnabled);
                                setCurrentIndex(idx);
                              }}
                              className={`relative flex h-9 items-center justify-center rounded-xl text-xs font-extrabold transition ${pillCls} ${
                                isCurrent
                                  ? 'ring-2 ring-indigo-500 ring-offset-2 dark:ring-indigo-400 dark:ring-offset-slate-900'
                                  : ''
                              }`}
                            >
                              {idx + 1}
                              {isFlagged && (
                                <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border border-white bg-amber-400 dark:border-slate-900" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Legend */}
                      <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1.5 border-t border-slate-100 pt-3 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <span className="h-2.5 w-2.5 rounded-full bg-slate-200 dark:bg-slate-700" />
                          Unanswered
                        </span>
                        {feedbackMode === 'practice' ? (
                          <>
                            <span className="inline-flex items-center gap-1">
                              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                              Correct
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                              Missed
                            </span>
                          </>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                            Answered
                          </span>
                        )}
                        {flaggedCount > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                            Flagged ({flaggedCount})
                          </span>
                        )}
                      </div>

                      {/* Submit Section */}
                      <div className="mt-5 space-y-2.5">
                        <button
                          type="button"
                          onClick={handleAttemptSubmit}
                          className="btn-3d flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-400"
                        >
                          <Award className="h-4 w-4" />
                          <span>
                            Submit Exam ({answeredCount}/{filteredQuestions.length})
                          </span>
                        </button>

                        {confirmIncomplete && answeredCount < filteredQuestions.length && (
                          <div className="animate-pop-in rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs dark:border-amber-500/30 dark:bg-amber-500/10">
                            <div className="flex items-start gap-2 font-bold text-amber-800 dark:text-amber-200">
                              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                              <span>
                                {filteredQuestions.length - answeredCount} question(s) still
                                unanswered. Click Submit again to grade now, or jump to them.
                              </span>
                            </div>
                            <div className="mt-2.5 flex gap-2">
                              <button
                                type="button"
                                onClick={jumpToFirstUnanswered}
                                className="flex-1 rounded-lg bg-white px-2.5 py-1.5 font-bold text-amber-800 ring-1 ring-amber-300 hover:bg-amber-100 dark:bg-slate-900 dark:text-amber-300 dark:ring-amber-500/40"
                              >
                                Next Unanswered
                              </button>
                              <button
                                type="button"
                                onClick={finalizeExamSubmission}
                                className="flex-1 rounded-lg bg-amber-600 px-2.5 py-1.5 font-bold text-white hover:bg-amber-500"
                              >
                                Submit Anyway
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </aside>
                </div>
              )}
            </div>
          ) : (
            /* ================================================================= */
            /* RESULTS & TOPIC DIAGNOSTICS SCREEN                                */
            /* ================================================================= */
            <div className="animate-pop-in space-y-6">
              {/* Big Score Summary Card */}
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
                  <div className="flex flex-col items-center gap-5 sm:flex-row">
                    {/* Circular Progress Ring */}
                    <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
                      <svg className="h-32 w-32 -rotate-90" viewBox="0 0 128 128">
                        <circle
                          cx="64"
                          cy="64"
                          r={ringRadius}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="10"
                          className="text-slate-100 dark:text-slate-800"
                        />
                        <circle
                          cx="64"
                          cy="64"
                          r={ringRadius}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="10"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={ringStrokeOffset}
                          className={
                            results.scorePct >= 75
                              ? 'text-emerald-500 transition-all duration-700'
                              : results.scorePct >= 50
                              ? 'text-amber-500 transition-all duration-700'
                              : 'text-rose-500 transition-all duration-700'
                          }
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-3xl font-black text-slate-900 dark:text-white">
                          {results.scorePct}%
                        </span>
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          {results.correct}/{results.total}
                        </span>
                      </div>
                    </div>

                    <div className="text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                          <Zap className="h-3.5 w-3.5" />+{lastXpAwarded} XP Earned
                        </span>
                        {isNewBest && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                            <Trophy className="h-3.5 w-3.5" />
                            New Best Score!
                          </span>
                        )}
                        {timeUsedDisplay && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            <Clock className="h-3.5 w-3.5" />
                            {timeUsedDisplay}
                          </span>
                        )}
                      </div>

                      <h2 className="mt-2.5 text-2xl font-black text-slate-900 dark:text-white">
                        {results.scorePct >= 90
                          ? 'Biochemistry Mastery!'
                          : results.scorePct >= 75
                          ? 'Strong Exam Readiness!'
                          : results.scorePct >= 50
                          ? 'Solid Foundation — Target Weak Decks'
                          : 'Keep Drilling the Mechanisms!'}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                        {results.correct} correct ({results.correct * 10} XP) + 50 XP exam
                        completion bonus. Review weak topics below and jump straight into Memorise
                        mode.
                      </p>
                    </div>
                  </div>

                  <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row md:flex-col">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click', soundEnabled);
                        resetExam(scope, timerMode);
                      }}
                      className="btn-3d inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 px-5 py-3 text-sm font-extrabold text-white hover:bg-indigo-500"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Retake Exam</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click', soundEnabled);
                        setActiveTab('cases');
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Microscope className="h-4 w-4" />
                      <span>Try Lab Case Studies</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Carbohydrates vs Lipids Breakdown */}
              <section className="grid gap-4 sm:grid-cols-2">
                {(['Carbohydrates', 'Lipids'] as const).map((sec) => {
                  const data = results.sectionStats[sec];
                  if (data.total === 0) return null;
                  const pct = Math.round((data.correct / data.total) * 100);
                  const isCarbs = sec === 'Carbohydrates';
                  return (
                    <div
                      key={sec}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl text-base ${
                              isCarbs
                                ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                                : 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300'
                            }`}
                          >
                            {isCarbs ? '🧪' : '🫧'}
                          </span>
                          <div>
                            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                              {sec}
                            </h3>
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                              {data.correct} of {data.total} correct
                            </p>
                          </div>
                        </div>
                        <span
                          className={`text-xl font-black ${
                            pct >= 80
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : pct >= 60
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {pct}%
                        </span>
                      </div>
                      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isCarbs ? 'bg-indigo-500' : 'bg-violet-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </section>

              {/* Topic / Deck Diagnostics with One-Click Memorise Weak Topic */}
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Layers className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      Deck &amp; Topic Diagnostics
                    </h3>
                  </div>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Decks below 80% are flagged for targeted review
                  </span>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {results.deckDiagnostics.map((deck) => {
                    const isWeak = deck.pct < 80;
                    return (
                      <div
                        key={deck.deckId}
                        className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 ${
                          isWeak
                            ? 'border-amber-200 bg-amber-50/60 dark:border-amber-500/30 dark:bg-amber-500/10'
                            : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/50'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                                {deck.section}
                              </span>
                              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                                {deck.title}
                              </h4>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold ${
                                isWeak
                                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                              }`}
                            >
                              {deck.correct}/{deck.total} ({deck.pct}%)
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                            Topics: {deck.topicsList.join(' • ')}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-1">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-white dark:bg-slate-900">
                            <div
                              className={`h-full rounded-full ${
                                isWeak ? 'bg-amber-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${deck.pct}%` }}
                            />
                          </div>
                          {isWeak ? (
                            <button
                              type="button"
                              onClick={() => onStudyDeck(deck.deckId)}
                              className="btn-3d inline-flex shrink-0 items-center gap-1.5 rounded-xl border-b-2 border-indigo-800 bg-indigo-600 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-indigo-500"
                            >
                              <Zap className="h-3.5 w-3.5" />
                              <span>Memorise Weak Topic</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onStudyDeck(deck.deckId)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                              <BookOpen className="h-3.5 w-3.5" />
                              <span>Review</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Question-by-Question Review List */}
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Question Review
                  </h3>
                  <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                    {(
                      [
                        { id: 'all', label: `All (${results.total})` },
                        { id: 'missed', label: `Missed Only (${results.missed})` },
                        { id: 'correct', label: `Correct (${results.correct})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setReviewFilter(tab.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                          reviewFilter === tab.id
                            ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-900 dark:text-indigo-300'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {reviewedQuestions.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                      {reviewFilter === 'missed'
                        ? 'Zero missed questions — flawless run!'
                        : 'No questions match this filter.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {reviewedQuestions.map(({ question, number, selected, isCorrect }) => (
                      <article
                        key={question.id}
                        className={`rounded-2xl border bg-white p-5 shadow-2xs dark:bg-slate-900 ${
                          isCorrect
                            ? 'border-emerald-200 dark:border-emerald-500/30'
                            : 'border-rose-200 dark:border-rose-500/30'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                                isCorrect
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                                  : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                              }`}
                            >
                              {isCorrect ? (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5" />
                              )}
                              Q{number} • {isCorrect ? 'Correct' : selected === undefined ? 'Skipped' : 'Missed'}
                            </span>
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                              {question.section} — {question.topic}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onStudyDeck(question.relatedDeckId)}
                            className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>Practice Deck</span>
                          </button>
                        </div>

                        <p className="mt-3 whitespace-pre-line text-sm font-bold text-slate-900 dark:text-slate-100">
                          {question.question}
                        </p>

                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          <div
                            className={`rounded-xl border px-3 py-2 text-xs ${
                              isCorrect
                                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
                                : 'border-rose-200 bg-rose-50/70 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
                            }`}
                          >
                            <span className="font-extrabold">Your Answer: </span>
                            {selected !== undefined
                              ? `${CHOICE_LETTERS[selected]}. ${question.choices[selected]}`
                              : 'No answer selected'}
                          </div>
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                            <span className="font-extrabold">Correct Answer: </span>
                            {CHOICE_LETTERS[question.correctIndex]}.{' '}
                            {question.choices[question.correctIndex]}
                          </div>
                        </div>

                        <div className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            Explanation:{' '}
                          </span>
                          {question.explanation}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: INTERACTIVE LAB UNKNOWN CASE STUDIES                           */}
      {/* ===================================================================== */}
      {activeTab === 'cases' && (
        <div className="space-y-8">
          {caseStudies.map((study, studyIndex) => {
            const selections = caseSelections[study.id] ?? {};
            const isChecked = !!caseChecked[study.id];
            const assignedCount = study.columns.filter((col) => Boolean(selections[col])).length;
            const allAssigned = assignedCount === study.columns.length;
            const correctCount = study.columns.reduce(
              (acc, col) => (selections[col] === study.answers[col] ? acc + 1 : acc),
              0
            );
            const caseScorePct =
              study.columns.length > 0
                ? Math.round((correctCount / study.columns.length) * 100)
                : 0;

            // Detect duplicate assignments before grading to give a friendly hint
            const valueFrequency = new Map<string, number>();
            for (const col of study.columns) {
              const val = selections[col];
              if (val) valueFrequency.set(val, (valueFrequency.get(val) ?? 0) + 1);
            }

            return (
              <section
                key={study.id}
                className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                {/* Case Study Header */}
                <div className="border-b border-slate-200 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                        <FlaskConical className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                            Lab Diagnostic #{studyIndex + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                            {study.subtitle}
                          </span>
                        </div>
                        <h2 className="mt-1 text-xl font-black text-slate-900 dark:text-white">
                          {study.title}
                        </h2>
                        <p className="mt-1.5 max-w-4xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                          {study.description}
                        </p>
                      </div>
                    </div>

                    {isChecked && (
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
                            caseScorePct === 100
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                              : caseScorePct >= 50
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                          }`}
                        >
                          <Trophy className="h-3.5 w-3.5" />
                          {correctCount}/{study.columns.length} ({caseScorePct}%)
                        </span>
                        {(caseXpAwarded[study.id] ?? 0) > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-3 py-1.5 text-xs font-extrabold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                            <Zap className="h-3.5 w-3.5" />+{caseXpAwarded[study.id]} XP
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Styled Laboratory Assay Data Table */}
                <div className="p-6">
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full min-w-[680px] border-collapse text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-slate-100/90 dark:bg-slate-800">
                          <th className="sticky left-0 z-10 border-b border-slate-200 bg-slate-100 px-4 py-3 font-extrabold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
                            Diagnostic Test / Assay
                          </th>
                          {study.columns.map((col) => (
                            <th
                              key={col}
                              className="border-b border-slate-200 px-3.5 py-3 text-center font-extrabold text-slate-800 dark:border-slate-700 dark:text-slate-100"
                            >
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {study.rows.map((row, rowIdx) => (
                          <tr
                            key={row.test}
                            className={
                              rowIdx % 2 === 0
                                ? 'bg-white dark:bg-slate-900'
                                : 'bg-slate-50/50 dark:bg-slate-900/60'
                            }
                          >
                            <td className="sticky left-0 z-10 border-r border-slate-100 bg-inherit px-4 py-3 font-bold text-slate-800 dark:border-slate-800 dark:text-slate-200">
                              {row.test}
                            </td>
                            {row.values.map((val, colIdx) => (
                              <td key={colIdx} className="px-2.5 py-2.5 text-center">
                                <span
                                  className={`inline-block rounded-lg border px-2 py-1 text-xs font-semibold ${getLabValueStyle(
                                    val
                                  )}`}
                                >
                                  {val}
                                </span>
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {study.note && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                      <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      <span>{study.note}</span>
                    </div>
                  )}

                  {/* Unknown / Fraction Dropdown Assignment Grid */}
                  <div className="mt-6">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        Assign Each Unknown&apos;s Identity
                      </h3>
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        {assignedCount}/{study.columns.length} assigned
                      </span>
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                      {study.columns.map((col) => {
                        const selectedValue = selections[col] ?? '';
                        const expectedValue = study.answers[col];
                        const isCorrect = selectedValue === expectedValue;
                        const isDuplicate =
                          !isChecked &&
                          Boolean(selectedValue) &&
                          (valueFrequency.get(selectedValue) ?? 0) > 1;

                        let cardCls =
                          'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40';
                        if (isChecked) {
                          cardCls = isCorrect
                            ? 'border-emerald-400 bg-emerald-50/80 dark:border-emerald-500/60 dark:bg-emerald-500/10'
                            : 'border-rose-400 bg-rose-50/80 dark:border-rose-500/60 dark:bg-rose-500/10';
                        } else if (isDuplicate) {
                          cardCls =
                            'border-amber-300 bg-amber-50/60 dark:border-amber-500/40 dark:bg-amber-500/10';
                        }

                        return (
                          <div
                            key={col}
                            className={`rounded-2xl border p-4 transition ${cardCls}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <label
                                htmlFor={`${study.id}-${col}`}
                                className="text-sm font-extrabold text-slate-900 dark:text-white"
                              >
                                {col}
                              </label>
                              {isChecked ? (
                                isCorrect ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-extrabold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Correct
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-extrabold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                                    <XCircle className="h-3.5 w-3.5" />
                                    Incorrect
                                  </span>
                                )
                              ) : isDuplicate ? (
                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                                  Duplicate pick
                                </span>
                              ) : null}
                            </div>

                            <select
                              id={`${study.id}-${col}`}
                              value={selectedValue}
                              disabled={isChecked}
                              onChange={(e) => handleCaseSelect(study.id, col, e.target.value)}
                              className="mt-2.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-85 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                            >
                              <option value="">-- Select identity --</option>
                              {study.options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>

                            {/* Per-unknown grading & full chemical reasoning */}
                            {isChecked && (
                              <div className="animate-pop-in mt-3 space-y-1.5 text-xs">
                                {!isCorrect && (
                                  <p className="font-extrabold text-emerald-700 dark:text-emerald-300">
                                    Correct Identity: {expectedValue}
                                  </p>
                                )}
                                <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                                  {study.explanations[col]}
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Case Study Footer Actions */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {!isChecked ? (
                        <button
                          type="button"
                          disabled={!allAssigned}
                          onClick={() => handleCheckCaseStudy(study)}
                          className="btn-3d inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-400 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:border-slate-700 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
                        >
                          <ClipboardCheck className="h-4 w-4" />
                          <span>Check Lab Diagnosis</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleResetCaseStudy(study.id)}
                          className="btn-3d inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-indigo-500"
                        >
                          <RotateCcw className="h-4 w-4" />
                          <span>Reset &amp; Retry Case</span>
                        </button>
                      )}

                      {!isChecked && assignedCount > 0 && (
                        <button
                          type="button"
                          onClick={() => handleResetCaseStudy(study.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Clear Selections</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onStudyDeck('lab-unknowns')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Memorise Lab Unknowns Deck</span>
                    </button>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
