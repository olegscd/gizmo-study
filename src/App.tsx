import React, { useEffect, useMemo, useState } from 'react';
import {
  INITIAL_CARDS,
  INITIAL_DECKS,
  INITIAL_FOLDERS,
  LAB_CASE_STUDIES,
  MOCK_EXAM_QUESTIONS,
} from './data';
import type {
  CardProgress,
  Deck,
  Flashcard,
  NavTab,
  StudyMode,
  UserStats,
} from './types';
import { getTodayKey, isCardDue, scheduleCard, type ReviewGrade } from './utils/srs';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardView } from './components/DashboardView';
import { DeckDetailView } from './components/DeckDetailView';
import { StudySession } from './components/StudySession';
import { MagicImportView } from './components/MagicImportView';
import { MockExamView } from './components/MockExamView';
import { LeaguesStatsView } from './components/LeaguesStatsView';

const STORAGE_KEYS = {
  decks: 'gizmo_biochem_decks_v1',
  cards: 'gizmo_biochem_cards_v1',
  progress: 'gizmo_biochem_progress_v1',
  stats: 'gizmo_biochem_stats_v1',
};

function createDefaultStats(): UserStats {
  const today = getTodayKey();
  return {
    xp: 120,
    dailyXp: 0,
    dailyGoalXp: 100,
    streakDays: 1,
    lastStudyDate: today,
    hearts: 5,
    maxHearts: 5,
    unlimitedHearts: false,
    totalReviews: 0,
    totalCorrect: 0,
    bestMatchSeconds: null,
    studyHistory: { [today]: 0 },
    completedExamBestScore: null,
    soundEnabled: true,
    darkMode: false,
    displayName: 'Biochem Scholar',
  };
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface ActiveStudyConfig {
  title: string;
  mode: StudyMode;
  cards: Flashcard[];
}

export default function App() {
  const [folders] = useState(INITIAL_FOLDERS);
  const [decks, setDecks] = useState<Deck[]>(() => {
    const saved = loadJson<Deck[] | null>(STORAGE_KEYS.decks, null);
    if (!saved || saved.length === 0) return INITIAL_DECKS;
    // Ensure all built-in decks exist even if saved earlier
    const savedIds = new Set(saved.map((d) => d.id));
    return [...saved, ...INITIAL_DECKS.filter((d) => !savedIds.has(d.id))];
  });

  const [cards, setCards] = useState<Flashcard[]>(() => {
    const saved = loadJson<Flashcard[] | null>(STORAGE_KEYS.cards, null);
    if (!saved || saved.length === 0) return INITIAL_CARDS;
    const savedIds = new Set(saved.map((c) => c.id));
    return [...saved, ...INITIAL_CARDS.filter((c) => !savedIds.has(c.id))];
  });

  const [progress, setProgress] = useState<Record<string, CardProgress>>(() =>
    loadJson<Record<string, CardProgress>>(STORAGE_KEYS.progress, {})
  );

  const [stats, setStats] = useState<UserStats>(() => {
    const base = createDefaultStats();
    const saved = loadJson<Partial<UserStats> | null>(STORAGE_KEYS.stats, null);
    if (!saved) return base;
    const merged: UserStats = { ...base, ...saved };
    const today = getTodayKey();
    if (merged.lastStudyDate !== today) {
      // Check if yesterday to maintain streak, else reset daily XP
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
      if (merged.lastStudyDate !== yKey && merged.dailyXp === 0) {
        merged.streakDays = 1;
      }
      merged.dailyXp = 0;
      merged.lastStudyDate = today;
    }
    return merged;
  });

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [studySession, setStudySession] = useState<ActiveStudyConfig | null>(null);

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.decks, JSON.stringify(decks));
  }, [decks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.cards, JSON.stringify(cards));
  }, [cards]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(progress));
  }, [progress]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.stats, JSON.stringify(stats));
    document.documentElement.classList.toggle('dark', stats.darkMode);
  }, [stats]);

  const awardXp = (xpDelta: number, extra?: Partial<UserStats>) => {
    const today = getTodayKey();
    setStats((prev) => {
      const prevTodayXp = prev.studyHistory[today] ?? 0;
      const isNewStudyDay = prev.lastStudyDate !== today;
      return {
        ...prev,
        ...extra,
        xp: prev.xp + xpDelta,
        dailyXp: (isNewStudyDay ? 0 : prev.dailyXp) + xpDelta,
        streakDays: isNewStudyDay ? prev.streakDays + 1 : Math.max(1, prev.streakDays),
        lastStudyDate: today,
        studyHistory: {
          ...prev.studyHistory,
          [today]: prevTodayXp + xpDelta,
        },
      };
    });
  };

  const handleRecordReview = (
    cardId: string,
    grade: ReviewGrade,
    xpDelta: number,
    lostHeart: boolean
  ) => {
    setProgress((prev) => ({
      ...prev,
      [cardId]: scheduleCard(prev[cardId], cardId, grade),
    }));

    const today = getTodayKey();
    setStats((prev) => {
      const prevTodayXp = prev.studyHistory[today] ?? 0;
      const isCorrect = grade !== 'again';
      return {
        ...prev,
        xp: prev.xp + xpDelta,
        dailyXp: prev.dailyXp + xpDelta,
        hearts: lostHeart ? Math.max(0, prev.hearts - 1) : prev.hearts,
        totalReviews: prev.totalReviews + 1,
        totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
        lastStudyDate: today,
        studyHistory: {
          ...prev.studyHistory,
          [today]: prevTodayXp + xpDelta,
        },
      };
    });
  };

  const handleStartGlobalReview = (mode: StudyMode, onlyMistakes = false) => {
    let pool: Flashcard[];
    let title: string;
    if (onlyMistakes) {
      pool = cards.filter((c) => (progress[c.id]?.wrongCount ?? 0) > 0);
      title = 'Mistakes & Weak Cards Drill';
      if (pool.length === 0) pool = cards.slice(0, 15);
    } else {
      const due = cards.filter((c) => isCardDue(progress[c.id]));
      pool = (due.length > 0 ? due : cards).slice(0, mode === 'match' ? 12 : 15);
      title = 'Daily Spaced Repetition Review';
    }
    setStudySession({ title, mode, cards: pool });
  };

  const handleStartDeckStudy = (
    deckId: string,
    mode: StudyMode,
    filteredCards?: Flashcard[]
  ) => {
    const deck = decks.find((d) => d.id === deckId);
    const pool = filteredCards ?? cards.filter((c) => c.deckId === deckId);
    if (pool.length === 0) return;
    setStudySession({
      title: deck ? `${deck.icon} ${deck.title}` : 'Study Session',
      mode,
      cards: pool,
    });
  };

  const handleToggleStar = (cardId: string) => {
    setCards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, starred: !c.starred } : c))
    );
    setStudySession((prev) =>
      prev
        ? {
            ...prev,
            cards: prev.cards.map((c) =>
              c.id === cardId ? { ...c, starred: !c.starred } : c
            ),
          }
        : null
    );
  };

  const handleAddCard = (card: Flashcard) => {
    setCards((prev) => [card, ...prev]);
  };

  const handleUpdateCard = (updated: Flashcard) => {
    setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleDeleteCard = (cardId: string) => {
    setCards((prev) => prev.filter((c) => c.id !== cardId));
  };

  const handleResetDeckProgress = (deckId: string) => {
    const ids = new Set(cards.filter((c) => c.deckId === deckId).map((c) => c.id));
    setProgress((prev) => {
      const next = { ...prev };
      for (const id of ids) delete next[id];
      return next;
    });
  };

  const handleCreateDeckWithCards = (
    newDeck: Deck,
    newCards: Flashcard[],
    startImmediately: boolean
  ) => {
    setDecks((prev) => [newDeck, ...prev]);
    setCards((prev) => [...newCards, ...prev]);
    if (startImmediately && newCards.length > 0) {
      setStudySession({
        title: `${newDeck.icon} ${newDeck.title}`,
        mode: 'memorise',
        cards: newCards,
      });
    } else {
      setSelectedDeckId(newDeck.id);
      setActiveTab('decks');
    }
  };

  const handleImportJsonBackup = (importedDecks: Deck[], importedCards: Flashcard[]) => {
    setDecks((prev) => {
      const existing = new Set(prev.map((d) => d.id));
      return [...prev, ...importedDecks.filter((d) => !existing.has(d.id))];
    });
    setCards((prev) => {
      const existing = new Set(prev.map((c) => c.id));
      return [...prev, ...importedCards.filter((c) => !existing.has(c.id))];
    });
    setActiveTab('decks');
  };

  const handleRecordMatchTime = (seconds: number, xpEarned: number) => {
    awardXp(xpEarned, {
      bestMatchSeconds:
        stats.bestMatchSeconds === null
          ? seconds
          : Math.min(stats.bestMatchSeconds, seconds),
    });
  };

  const handleCompleteExam = (scorePct: number, xpEarned: number) => {
    awardXp(xpEarned, {
      completedExamBestScore:
        stats.completedExamBestScore === null
          ? scorePct
          : Math.max(stats.completedExamBestScore, scorePct),
    });
  };

  const handleResetAllProgress = () => {
    setProgress({});
    setStats(createDefaultStats());
  };

  const handleSelectNav = (tab: NavTab) => {
    setStudySession(null);
    setActiveTab(tab);
    if (tab !== 'decks') setSelectedDeckId(null);
  };

  const handleSelectDeckFromSidebar = (deckId: string) => {
    setStudySession(null);
    setSelectedDeckId(deckId);
    setActiveTab('decks');
  };

  const activeDeckCards = useMemo(() => cards, [cards]);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelectNav}
        folders={folders}
        decks={decks}
        cards={activeDeckCards}
        progress={progress}
        selectedDeckId={selectedDeckId}
        onSelectDeck={handleSelectDeckFromSidebar}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          stats={stats}
          onToggleDark={() => setStats((s) => ({ ...s, darkMode: !s.darkMode }))}
          onToggleSound={() => setStats((s) => ({ ...s, soundEnabled: !s.soundEnabled }))}
          onToggleUnlimitedHearts={() =>
            setStats((s) => ({
              ...s,
              unlimitedHearts: !s.unlimitedHearts,
              hearts: !s.unlimitedHearts ? s.maxHearts : s.hearts,
            }))
          }
          onRefillHearts={() => setStats((s) => ({ ...s, hearts: s.maxHearts }))}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {studySession ? (
            <StudySession
              title={studySession.title}
              mode={studySession.mode}
              cards={studySession.cards}
              allCards={cards}
              progress={progress}
              stats={stats}
              onChangeMode={(newMode) =>
                setStudySession((prev) => (prev ? { ...prev, mode: newMode } : null))
              }
              onRecordReview={handleRecordReview}
              onToggleStar={handleToggleStar}
              onRefillHearts={() => setStats((s) => ({ ...s, hearts: s.maxHearts }))}
              onToggleUnlimitedHearts={() =>
                setStats((s) => ({ ...s, unlimitedHearts: !s.unlimitedHearts, hearts: s.maxHearts }))
              }
              onRecordMatchTime={handleRecordMatchTime}
              onExit={() => setStudySession(null)}
            />
          ) : activeTab === 'home' ? (
            <DashboardView
              folders={folders}
              decks={decks}
              cards={cards}
              progress={progress}
              stats={stats}
              onStartGlobalReview={handleStartGlobalReview}
              onOpenDeck={handleSelectDeckFromSidebar}
              onStartDeckStudy={handleStartDeckStudy}
              onGoToExam={() => setActiveTab('exam')}
              onGoToImport={() => setActiveTab('import')}
            />
          ) : activeTab === 'decks' ? (
            <DeckDetailView
              folders={folders}
              decks={decks}
              cards={cards}
              progress={progress}
              selectedDeckId={selectedDeckId}
              onSelectDeck={setSelectedDeckId}
              onStartStudy={handleStartDeckStudy}
              onAddCard={handleAddCard}
              onUpdateCard={handleUpdateCard}
              onDeleteCard={handleDeleteCard}
              onToggleStar={handleToggleStar}
              onResetDeckProgress={handleResetDeckProgress}
            />
          ) : activeTab === 'import' ? (
            <MagicImportView
              folders={folders}
              decks={decks}
              cards={cards}
              onCreateDeckWithCards={handleCreateDeckWithCards}
              onImportJsonBackup={handleImportJsonBackup}
            />
          ) : activeTab === 'exam' ? (
            <MockExamView
              questions={MOCK_EXAM_QUESTIONS}
              caseStudies={LAB_CASE_STUDIES}
              bestScore={stats.completedExamBestScore}
              soundEnabled={stats.soundEnabled}
              onCompleteExam={handleCompleteExam}
              onStudyDeck={(deckId) => handleStartDeckStudy(deckId, 'memorise')}
            />
          ) : (
            <LeaguesStatsView
              stats={stats}
              cards={cards}
              decks={decks}
              progress={progress}
              onUpdateDisplayName={(displayName) => setStats((s) => ({ ...s, displayName }))}
              onUpdateDailyGoal={(dailyGoalXp) => setStats((s) => ({ ...s, dailyGoalXp }))}
              onPracticeWeakCards={() => handleStartGlobalReview('memorise', true)}
              onResetAllProgress={handleResetAllProgress}
            />
          )}
        </main>
      </div>
    </div>
  );
}
