import React, { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { INITIAL_CARDS, INITIAL_DECKS, INITIAL_FOLDERS } from './data';
import type { CardProgress, Deck, Flashcard, StudyMode } from './types';
import { scheduleCard, type ReviewGrade } from './utils/srs';
import { Sidebar } from './components/Sidebar';
import { DeckDetailView } from './components/DeckDetailView';
import { StudySession } from './components/StudySession';
import { MagicImportView } from './components/MagicImportView';

const STORAGE_KEYS = {
  decks: 'gizmo_biochem_decks_v1',
  cards: 'gizmo_biochem_cards_v1',
  progress: 'gizmo_biochem_progress_v1',
  darkMode: 'gizmo_biochem_dark_v2',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface ActiveStudy {
  title: string;
  mode: StudyMode;
  cards: Flashcard[];
}

export default function App() {
  const [folders] = useState(INITIAL_FOLDERS);
  const [decks, setDecks] = useState<Deck[]>(() => {
    const saved = loadJson<Deck[] | null>(STORAGE_KEYS.decks, null);
    if (!saved || saved.length === 0) return INITIAL_DECKS;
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

  const [darkMode, setDarkMode] = useState<boolean>(() =>
    loadJson<boolean>(STORAGE_KEYS.darkMode, false)
  );

  const [view, setView] = useState<'decks' | 'import'>('decks');
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [studySession, setStudySession] = useState<ActiveStudy | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    localStorage.setItem(STORAGE_KEYS.darkMode, JSON.stringify(darkMode));
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const handleRecordReview = (cardId: string, grade: ReviewGrade) => {
    setProgress((prev) => ({
      ...prev,
      [cardId]: scheduleCard(prev[cardId], cardId, grade),
    }));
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

  const handleResetDeckProgress = (deckId: string) => {
    const ids = new Set(cards.filter((c) => c.deckId === deckId).map((c) => c.id));
    setProgress((prev) => {
      const next = { ...prev };
      for (const id of ids) delete next[id];
      return next;
    });
  };

  return (
    <div className="flex min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Sidebar
        folders={folders}
        decks={decks}
        cards={cards}
        progress={progress}
        selectedDeckId={selectedDeckId}
        view={view}
        darkMode={darkMode}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectAll={() => {
          setStudySession(null);
          setView('decks');
          setSelectedDeckId(null);
        }}
        onSelectDeck={(deckId) => {
          setStudySession(null);
          setView('decks');
          setSelectedDeckId(deckId);
        }}
        onSelectImport={() => {
          setStudySession(null);
          setView('import');
        }}
        onToggleDark={() => setDarkMode((d) => !d)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Minimal mobile-only header */}
        <header className="flex items-center justify-between border-b border-zinc-200/80 bg-white px-4 py-3 dark:border-zinc-800/80 dark:bg-zinc-950 lg:hidden">
          <button
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="rounded-lg p-1 text-zinc-600 dark:text-zinc-300"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-semibold tracking-tight">gizmo</span>
          <div className="w-7" />
        </header>

        <main className="flex-1 px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
          {studySession ? (
            <StudySession
              title={studySession.title}
              mode={studySession.mode}
              cards={studySession.cards}
              allCards={cards}
              progress={progress}
              onChangeMode={(newMode) =>
                setStudySession((prev) => (prev ? { ...prev, mode: newMode } : null))
              }
              onRecordReview={handleRecordReview}
              onToggleStar={handleToggleStar}
              onExit={() => setStudySession(null)}
            />
          ) : view === 'import' ? (
            <MagicImportView
              folders={folders}
              decks={decks}
              cards={cards}
              onCreateDeckWithCards={(deck, newCards, startNow) => {
                setDecks((prev) => [deck, ...prev]);
                setCards((prev) => [...newCards, ...prev]);
                if (startNow && newCards.length > 0) {
                  setStudySession({ title: deck.title, mode: 'flashcards', cards: newCards });
                } else {
                  setView('decks');
                  setSelectedDeckId(deck.id);
                }
              }}
              onImportJsonBackup={(impDecks, impCards) => {
                setDecks((prev) => {
                  const ids = new Set(prev.map((d) => d.id));
                  return [...prev, ...impDecks.filter((d) => !ids.has(d.id))];
                });
                setCards((prev) => {
                  const ids = new Set(prev.map((c) => c.id));
                  return [...prev, ...impCards.filter((c) => !ids.has(c.id))];
                });
                setView('decks');
              }}
            />
          ) : (
            <DeckDetailView
              folders={folders}
              decks={decks}
              cards={cards}
              progress={progress}
              selectedDeckId={selectedDeckId}
              onSelectDeck={setSelectedDeckId}
              onStartStudy={(title, mode, pool) => {
                if (pool.length === 0) return;
                setStudySession({ title, mode, cards: pool });
              }}
              onAddCard={(card) => setCards((prev) => [card, ...prev])}
              onUpdateCard={(updated) =>
                setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
              }
              onDeleteCard={(cardId) =>
                setCards((prev) => prev.filter((c) => c.id !== cardId))
              }
              onToggleStar={handleToggleStar}
              onResetDeckProgress={handleResetDeckProgress}
            />
          )}
        </main>
      </div>
    </div>
  );
}
