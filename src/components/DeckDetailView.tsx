import React, { useMemo, useState } from 'react';
import { Plus, RotateCcw, Search, Star, Trash2, X } from 'lucide-react';
import type { CardProgress, Deck, Flashcard, Folder, StudyMode } from '../types';
import { isCardDue } from '../utils/srs';
import { HighlightedText } from './HighlightedText';

interface DeckDetailViewProps {
  folders: Folder[];
  decks: Deck[];
  cards: Flashcard[];
  progress: Record<string, CardProgress>;
  selectedDeckId: string | null;
  onSelectDeck: (deckId: string | null) => void;
  onStartStudy: (title: string, mode: StudyMode, pool: Flashcard[]) => void;
  onAddCard: (card: Flashcard) => void;
  onUpdateCard: (card: Flashcard) => void;
  onDeleteCard: (cardId: string) => void;
  onToggleStar: (cardId: string) => void;
  onResetDeckProgress: (deckId: string) => void;
}

const MODES: Array<{ id: StudyMode; label: string }> = [
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'memorise', label: 'Memorise' },
  { id: 'cloze', label: 'Cloze' },
  { id: 'quiz', label: 'Quiz' },
];

export const DeckDetailView: React.FC<DeckDetailViewProps> = ({
  folders,
  decks,
  cards,
  progress,
  selectedDeckId,
  onSelectDeck,
  onStartStudy,
  onAddCard,
  onUpdateCard,
  onDeleteCard,
  onToggleStar,
  onResetDeckProgress,
}) => {
  const [selectedMode, setSelectedMode] = useState<StudyMode>('flashcards');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'due' | 'starred' | 'mastered'>('all');
  const [editingCard, setEditingCard] = useState<Flashcard | null>(null);
  const [showModal, setShowModal] = useState(false);

  const [formPrompt, setFormPrompt] = useState('');
  const [formAnswer, setFormAnswer] = useState('');
  const [formCloze, setFormCloze] = useState('');
  const [formExplanation, setFormExplanation] = useState('');

  const selectedDeck = decks.find((d) => d.id === selectedDeckId) ?? null;

  const activePool = useMemo(() => {
    return selectedDeck ? cards.filter((c) => c.deckId === selectedDeck.id) : cards;
  }, [cards, selectedDeck]);

  const duePool = useMemo(
    () => activePool.filter((c) => isCardDue(progress[c.id])),
    [activePool, progress]
  );

  const masteredCount = useMemo(
    () =>
      activePool.filter(
        (c) => progress[c.id]?.level === 'mastered' || progress[c.id]?.level === 'review'
      ).length,
    [activePool, progress]
  );

  const masteryPct =
    activePool.length > 0 ? Math.round((masteredCount / activePool.length) * 100) : 0;

  const filteredCards = useMemo(() => {
    const q = search.toLowerCase().trim();
    return activePool.filter((c) => {
      const prog = progress[c.id];
      if (filter === 'due' && !isCardDue(prog)) return false;
      if (filter === 'starred' && !c.starred) return false;
      if (filter === 'mastered' && prog?.level !== 'mastered') return false;
      if (
        q &&
        !c.prompt.toLowerCase().includes(q) &&
        !c.answer.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activePool, progress, filter, search]);

  const openEditor = (card?: Flashcard) => {
    if (card) {
      setEditingCard(card);
      setFormPrompt(card.prompt);
      setFormAnswer(card.answer);
      setFormCloze(card.clozeText);
      setFormExplanation(card.tutorExplanation);
    } else {
      setEditingCard(null);
      setFormPrompt('');
      setFormAnswer('');
      setFormCloze('');
      setFormExplanation('');
    }
    setShowModal(true);
  };

  const handleSaveCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formPrompt.trim() || !formAnswer.trim()) return;
    const targetDeckId = selectedDeck?.id ?? decks[0]?.id ?? 'carb-structure';
    const cloze =
      formCloze.trim() || `${formPrompt.replace(/==/g, '')} → {{${formAnswer.trim()}}}`;

    const otherAnswers = activePool
      .filter((c) => c.id !== editingCard?.id && c.answer !== formAnswer.trim())
      .map((c) => c.answer);
    const distractors = [
      otherAnswers[0] || 'Non-reducing linkage',
      otherAnswers[1] || 'Hydrophobic interaction',
      otherAnswers[2] || 'Acidic dehydration',
    ];

    if (editingCard) {
      const updatedChoices = [...editingCard.choices] as [string, string, string, string];
      updatedChoices[editingCard.correctChoiceIndex] = formAnswer.trim();
      onUpdateCard({
        ...editingCard,
        prompt: formPrompt.trim(),
        answer: formAnswer.trim(),
        clozeText: cloze,
        choices: updatedChoices,
        tutorExplanation: formExplanation.trim() || formAnswer.trim(),
      });
    } else {
      onAddCard({
        id: `card-${Date.now()}`,
        deckId: targetDeckId,
        prompt: formPrompt.trim(),
        answer: formAnswer.trim(),
        clozeText: cloze,
        choices: [formAnswer.trim(), distractors[0], distractors[1], distractors[2]],
        correctChoiceIndex: 0,
        tutorExplanation: formExplanation.trim() || formAnswer.trim(),
        tags: [],
      });
    }
    setShowModal(false);
  };

  const handleLaunchStudy = (onlyDue = false) => {
    const base = onlyDue && duePool.length > 0 ? duePool : activePool;
    const title = selectedDeck ? selectedDeck.title : 'All Flashcards';
    onStartStudy(title, selectedMode, base);
  };

  // ALL DECKS OVERVIEW
  if (!selectedDeck) {
    return (
      <div className="mx-auto max-w-4xl space-y-10 pb-12">
        {/* Clean Header */}
        <header className="space-y-5 border-b border-zinc-200/80 pb-8 dark:border-zinc-800/80">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-3xl">
              Carbohydrates &amp; Lipids
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {cards.length} flashcards · {duePool.length} due for review · {masteryPct}% mastered
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => handleLaunchStudy(true)}
              className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              Study due ({Math.min(20, duePool.length || cards.length)})
            </button>

            <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setSelectedMode(m.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    selectedMode === m.id
                      ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                      : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Clean Deck Rows Grouped by Topic */}
        <div className="space-y-9">
          {folders.map((folder) => {
            const folderDecks = decks.filter((d) => d.folderId === folder.id);
            if (folderDecks.length === 0) return null;
            return (
              <section key={folder.id} className="space-y-3">
                <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                  {folder.name}
                </h2>
                <div className="divide-y divide-zinc-200/80 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white dark:divide-zinc-800/80 dark:border-zinc-800/80 dark:bg-zinc-900/50">
                  {folderDecks.map((deck) => {
                    const dCards = cards.filter((c) => c.deckId === deck.id);
                    const dDue = dCards.filter((c) => isCardDue(progress[c.id])).length;
                    const dMastered = dCards.filter(
                      (c) =>
                        progress[c.id]?.level === 'mastered' ||
                        progress[c.id]?.level === 'review'
                    ).length;
                    const pct =
                      dCards.length > 0 ? Math.round((dMastered / dCards.length) * 100) : 0;

                    return (
                      <div
                        key={deck.id}
                        className="flex flex-col justify-between gap-4 px-5 py-4 transition hover:bg-zinc-50/80 dark:hover:bg-zinc-900 sm:flex-row sm:items-center"
                      >
                        <button
                          onClick={() => onSelectDeck(deck.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            {deck.title}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                            {deck.description}
                          </p>
                        </button>

                        <div className="flex shrink-0 items-center gap-4">
                          <div className="hidden w-24 sm:block">
                            <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                              <div
                                className="h-full rounded-full bg-zinc-900 transition-all dark:bg-zinc-200"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <span className="w-20 text-right text-xs text-zinc-400 tabular-nums dark:text-zinc-500">
                            {dDue}/{dCards.length} due
                          </span>

                          <button
                            onClick={() => onStartStudy(deck.title, selectedMode, dCards)}
                            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 transition hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-500"
                          >
                            Study
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  // SINGLE DECK VIEW
  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      {/* Deck Header */}
      <header className="space-y-4 border-b border-zinc-200/80 pb-6 dark:border-zinc-800/80">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              {selectedDeck.title}
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {activePool.length} cards · {duePool.length} due · {masteryPct}% mastered
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => openEditor()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New card</span>
            </button>
            <button
              onClick={() => onResetDeckProgress(selectedDeck.id)}
              title="Reset deck review progress"
              aria-label="Reset deck progress"
              className="rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-500 transition hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Mode selector + Start */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => handleLaunchStudy(false)}
            className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Start {MODES.find((m) => m.id === selectedMode)?.label}
          </button>

          <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
            {MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => setSelectedMode(m.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  selectedMode === m.id
                    ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Quiet Filter & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: `All (${activePool.length})` },
              { id: 'due', label: `Due (${duePool.length})` },
              { id: 'starred', label: 'Starred' },
              { id: 'mastered', label: 'Mastered' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                filter === f.id
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter cards..."
            className="w-full rounded-lg border border-zinc-200 bg-white py-1.5 pr-3 pl-8 text-xs text-zinc-900 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-600 sm:w-56"
          />
        </div>
      </div>

      {/* Minimal Card List */}
      <div className="divide-y divide-zinc-200/80 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white dark:divide-zinc-800/80 dark:border-zinc-800/80 dark:bg-zinc-900/50">
        {filteredCards.map((card) => (
          <div
            key={card.id}
            className="group flex items-start justify-between gap-4 px-5 py-4"
          >
            <div
              onClick={() => openEditor(card)}
              className="min-w-0 flex-1 cursor-pointer space-y-1"
            >
              <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                <HighlightedText text={card.prompt} />
              </div>
              <div className="text-sm text-zinc-600 dark:text-zinc-400">
                {card.answer}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                onClick={() => onToggleStar(card.id)}
                aria-label="Star card"
                className="rounded-md p-1.5 text-zinc-400 transition hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <Star
                  className={`h-3.5 w-3.5 ${
                    card.starred ? 'fill-zinc-900 text-zinc-900 dark:fill-zinc-100 dark:text-zinc-100' : ''
                  }`}
                />
              </button>
              <button
                onClick={() => onDeleteCard(card.id)}
                aria-label="Delete card"
                className="rounded-md p-1.5 text-zinc-400 opacity-0 transition group-hover:opacity-100 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}

        {filteredCards.length === 0 && (
          <div className="px-5 py-10 text-center text-sm text-zinc-400">
            No flashcards match this filter.
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
          <form
            onSubmit={handleSaveCard}
            className="w-full max-w-lg space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                {editingCard ? 'Edit card' : 'New card'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Front (wrap highlighted terms in ==term==)
                </label>
                <textarea
                  required
                  rows={2}
                  value={formPrompt}
                  onChange={(e) => setFormPrompt(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 text-sm outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Back
                </label>
                <input
                  required
                  value={formAnswer}
                  onChange={(e) => setFormAnswer(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-sm outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Cloze sentence (optional, wrap blank in {'{{answer}}'})
                </label>
                <input
                  value={formCloze}
                  onChange={(e) => setFormCloze(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-sm outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Explanation (optional)
                </label>
                <textarea
                  rows={2}
                  value={formExplanation}
                  onChange={(e) => setFormExplanation(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 text-sm outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg border border-zinc-200 px-3.5 py-1.5 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:text-zinc-400"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-zinc-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
