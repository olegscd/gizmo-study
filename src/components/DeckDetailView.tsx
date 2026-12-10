import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Brain,
  Download,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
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
  onStartStudy: (deckId: string, mode: StudyMode, filteredCards?: Flashcard[]) => void;
  onAddCard: (card: Flashcard) => void;
  onUpdateCard: (card: Flashcard) => void;
  onDeleteCard: (cardId: string) => void;
  onToggleStar: (cardId: string) => void;
  onResetDeckProgress: (deckId: string) => void;
}

const LEVEL_BADGE: Record<string, { label: string; cls: string }> = {
  new: { label: 'New', cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  learning: {
    label: 'Learning',
    cls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  },
  review: {
    label: 'Review',
    cls: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300',
  },
  mastered: {
    label: 'Mastered',
    cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
};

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
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'due' | 'starred' | 'mastered'>('all');
  const [editingCard, setEditingCard] = useState<Flashcard | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Add/Edit Form state
  const [formPrompt, setFormPrompt] = useState('');
  const [formAnswer, setFormAnswer] = useState('');
  const [formCloze, setFormCloze] = useState('');
  const [formTutor, setFormTutor] = useState('');
  const [formTrap, setFormTrap] = useState('');

  const selectedDeck = decks.find((d) => d.id === selectedDeckId) ?? null;

  const deckCards = useMemo(() => {
    if (!selectedDeck) return [];
    return cards.filter((c) => c.deckId === selectedDeck.id);
  }, [cards, selectedDeck]);

  const filteredCards = useMemo(() => {
    const q = search.toLowerCase().trim();
    return deckCards.filter((c) => {
      const prog = progress[c.id];
      if (filter === 'due' && !isCardDue(prog)) return false;
      if (filter === 'starred' && !c.starred) return false;
      if (filter === 'mastered' && prog?.level !== 'mastered') return false;
      if (
        q &&
        !c.prompt.toLowerCase().includes(q) &&
        !c.answer.toLowerCase().includes(q) &&
        !c.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [deckCards, progress, filter, search]);

  const openEditor = (card?: Flashcard) => {
    if (card) {
      setEditingCard(card);
      setFormPrompt(card.prompt);
      setFormAnswer(card.answer);
      setFormCloze(card.clozeText);
      setFormTutor(card.tutorExplanation);
      setFormTrap(card.examTrap ?? '');
    } else {
      setEditingCard(null);
      setFormPrompt('');
      setFormAnswer('');
      setFormCloze('');
      setFormTutor('');
      setFormTrap('');
    }
    setShowAddModal(true);
  };

  const handleSaveCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeck || !formPrompt.trim() || !formAnswer.trim()) return;

    const cloze = formCloze.trim() || `${formPrompt.replace(/==/g, '')} → {{${formAnswer.trim()}}}`;
    const otherAnswers = deckCards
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
        tutorExplanation: formTutor.trim() || formAnswer.trim(),
        examTrap: formTrap.trim() || undefined,
      });
    } else {
      const newCard: Flashcard = {
        id: `card-${Date.now()}`,
        deckId: selectedDeck.id,
        prompt: formPrompt.trim(),
        answer: formAnswer.trim(),
        clozeText: cloze,
        choices: [formAnswer.trim(), distractors[0], distractors[1], distractors[2]],
        correctChoiceIndex: 0,
        tutorExplanation: formTutor.trim() || `Key concept: ${formAnswer.trim()}`,
        examTrap: formTrap.trim() || undefined,
        tags: ['Custom'],
      };
      onAddCard(newCard);
    }
    setShowAddModal(false);
  };

  const handleExportDeck = () => {
    if (!selectedDeck) return;
    const blob = new Blob(
      [JSON.stringify({ deck: selectedDeck, cards: deckCards }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedDeck.id}.gizmo.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ALL DECKS CATALOG VIEW
  if (!selectedDeck) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 pb-20 lg:pb-8">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            My Decks Library
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Browse every topic folder, inspect cards, or jump straight into Memorise, Cloze Blitz, or Match Rush.
          </p>
        </div>

        {folders.map((folder) => {
          const fDecks = decks.filter((d) => d.folderId === folder.id);
          if (fDecks.length === 0) return null;
          return (
            <div key={folder.id} className="space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900 dark:text-white">
                <span>{folder.icon}</span>
                <span>{folder.name}</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {fDecks.length} decks
                </span>
              </h2>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {fDecks.map((deck) => {
                  const dCards = cards.filter((c) => c.deckId === deck.id);
                  const due = dCards.filter((c) => isCardDue(progress[c.id])).length;
                  return (
                    <div
                      key={deck.id}
                      onClick={() => onSelectDeck(deck.id)}
                      className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-2xl">{deck.icon}</span>
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-extrabold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                          {dCards.length} cards · {due} due
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-extrabold text-slate-900 dark:text-white">
                        {deck.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {deck.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // SINGLE DECK DETAIL VIEW
  const dueCount = deckCards.filter((c) => isCardDue(progress[c.id])).length;
  const starredCount = deckCards.filter((c) => c.starred).length;

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-20 lg:pb-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={() => onSelectDeck(null)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>All Decks</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => openEditor()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-extrabold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-300"
          >
            <Plus className="h-4 w-4" />
            <span>Add Card</span>
          </button>
          <button
            onClick={handleExportDeck}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          >
            <Download className="h-4 w-4" />
            <span>Export</span>
          </button>
          <button
            onClick={() => onResetDeckProgress(selectedDeck.id)}
            title="Reset SRS progress for this deck"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Deck Hero & 5-Mode Launcher */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-3xl dark:bg-indigo-500/20">
            {selectedDeck.icon}
          </span>
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
              {selectedDeck.title}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {selectedDeck.description}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          <button
            onClick={() => onStartStudy(selectedDeck.id, 'memorise')}
            className="btn-3d flex items-center justify-center gap-1.5 rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 px-3 py-3 text-xs font-extrabold text-white hover:bg-indigo-500"
          >
            <Brain className="h-4 w-4" />
            <span>Memorise</span>
          </button>
          <button
            onClick={() => onStartStudy(selectedDeck.id, 'flashcards')}
            className="btn-3d rounded-2xl border-b-4 border-violet-800 bg-violet-600 px-3 py-3 text-xs font-extrabold text-white hover:bg-violet-500"
          >
            🃏 Flashcards
          </button>
          <button
            onClick={() => onStartStudy(selectedDeck.id, 'cloze')}
            className="btn-3d rounded-2xl border-b-4 border-cyan-700 bg-cyan-600 px-3 py-3 text-xs font-extrabold text-white hover:bg-cyan-500"
          >
            🧩 Cloze Blitz
          </button>
          <button
            onClick={() => onStartStudy(selectedDeck.id, 'quiz')}
            className="btn-3d rounded-2xl border-b-4 border-amber-700 bg-amber-500 px-3 py-3 text-xs font-extrabold text-white hover:bg-amber-400"
          >
            🎯 Quiz Mode
          </button>
          <button
            onClick={() => onStartStudy(selectedDeck.id, 'match')}
            className="btn-3d col-span-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-3 py-3 text-xs font-extrabold text-white hover:bg-emerald-400 sm:col-span-1"
          >
            ⚡ Match Rush
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: `All (${deckCards.length})` },
              { id: 'due', label: `Due (${dueCount})` },
              { id: 'starred', label: `Starred (${starredCount})` },
              { id: 'mastered', label: 'Mastered' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                filter === f.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cards..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-xs font-semibold text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-white sm:w-64"
          />
        </div>
      </div>

      {/* Card List */}
      <div className="space-y-3">
        {filteredCards.map((card) => {
          const prog = progress[card.id];
          const lvl = LEVEL_BADGE[prog?.level ?? 'new'];
          return (
            <div
              key={card.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase ${lvl.cls}`}>
                      {lvl.label}
                    </span>
                    {card.tags.map((t) => (
                      <span
                        key={t}
                        className="text-[11px] font-semibold text-slate-400 dark:text-slate-500"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    <HighlightedText text={card.prompt} />
                  </div>
                  <div className="text-sm font-extrabold text-indigo-700 dark:text-indigo-400">
                    → {card.answer}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {card.tutorExplanation}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    onClick={() => onToggleStar(card.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Star
                      className={`h-4 w-4 ${card.starred ? 'fill-amber-400 text-amber-400' : ''}`}
                    />
                  </button>
                  <button
                    onClick={() => openEditor(card)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => onDeleteCard(card.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {filteredCards.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm font-semibold text-slate-500 dark:border-slate-700 dark:text-slate-400">
            No flashcards match this filter yet.
          </div>
        )}
      </div>

      {/* Add/Edit Card Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveCard}
            className="animate-pop-in w-full max-w-lg space-y-4 rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-slate-900 dark:text-white">
                {editingCard ? 'Edit Flashcard' : 'Create New Flashcard'}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                  Prompt (wrap key terms in ==term== to highlight)
                </label>
                <textarea
                  required
                  rows={2}
                  value={formPrompt}
                  onChange={(e) => setFormPrompt(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  placeholder="e.g., What bond links ==galactose== and glucose in lactose?"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                  Answer
                </label>
                <input
                  required
                  value={formAnswer}
                  onChange={(e) => setFormAnswer(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  placeholder="e.g., β(1→4) glycosidic bond"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                  Cloze Sentence (wrap blank in {'{{answer}}'})
                </label>
                <input
                  value={formCloze}
                  onChange={(e) => setFormCloze(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  placeholder="e.g., Lactose links D-galactose and D-glucose via a {{β(1→4)}} bond."
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                  Gizmo Tutor Explanation
                </label>
                <textarea
                  rows={2}
                  value={formTutor}
                  onChange={(e) => setFormTutor(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                  Exam Trap (Optional)
                </label>
                <input
                  value={formTrap}
                  onChange={(e) => setFormTrap(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-3d rounded-xl border-b-4 border-indigo-800 bg-indigo-600 px-5 py-2 text-xs font-extrabold text-white hover:bg-indigo-500"
              >
                Save Flashcard
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
