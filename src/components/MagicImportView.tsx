import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  FileUp,
  Layers,
  Play,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  AlertCircle,
} from 'lucide-react';
import type { AccentColor, Deck, Flashcard, Folder } from '../types';
import { magicImportNotes, parseCloze } from '../utils/textParser';
import { HighlightedText } from './HighlightedText';

interface MagicImportViewProps {
  folders: Folder[];
  decks: Deck[];
  cards: Flashcard[];
  onCreateDeckWithCards: (deck: Deck, newCards: Flashcard[], startImmediately: boolean) => void;
  onImportJsonBackup: (decks: Deck[], cards: Flashcard[]) => void;
}

const EMOJI_OPTIONS = ['🧪', '🧬', '🔬', '📘', '⚡', '🧠', '💊', '🌿'] as const;

const ACCENT_OPTIONS: Array<{
  id: AccentColor;
  label: string;
  swatch: string;
  ring: string;
}> = [
  { id: 'indigo', label: 'Indigo', swatch: 'bg-indigo-500', ring: 'ring-indigo-500' },
  { id: 'violet', label: 'Violet', swatch: 'bg-violet-500', ring: 'ring-violet-500' },
  { id: 'emerald', label: 'Emerald', swatch: 'bg-emerald-500', ring: 'ring-emerald-500' },
  { id: 'amber', label: 'Amber', swatch: 'bg-amber-500', ring: 'ring-amber-500' },
  { id: 'rose', label: 'Rose', swatch: 'bg-rose-500', ring: 'ring-rose-500' },
  { id: 'cyan', label: 'Cyan', swatch: 'bg-cyan-500', ring: 'ring-cyan-500' },
  { id: 'teal', label: 'Teal', swatch: 'bg-teal-500', ring: 'ring-teal-500' },
];

const SAMPLE_AMINO_ACIDS = `# Amino Acids & pKa Quick Notes
Glycine :: Smallest amino acid with a hydrogen side chain (achiral)
Proline :: Cyclic imino acid whose rigid ring introduces kinks in alpha-helices
Cysteine :: Thiol (-SH) side chain forms covalent disulfide bonds under oxidizing conditions
Q: Which amino acid side chain has a pKa near physiological pH (~6.0)?
A: Histidine (imidazole ring)
Q: Which three amino acids are positively charged (basic) at pH 7.4?
A: Lysine, Arginine, and Histidine
- **Aspartate and Glutamate** carry a net -1 charge at physiological pH 7.4
- **Tryptophan** absorbs UV light most strongly at 280 nm due to its indole ring`;

const SAMPLE_GLYCOLYSIS_CLOZE = `# Glycolysis Regulatory Enzymes & Stoichiometry
{{Hexokinase}} catalyzes the first committed trapping step by phosphorylating glucose to glucose-6-phosphate.
{{Phosphofructokinase-1 (PFK-1)}} is the primary rate-limiting enzyme of glycolysis and is allosterically activated by fructose-2,6-bisphosphate.
{{Pyruvate kinase}} catalyzes the final substrate-level phosphorylation step, converting PEP to pyruvate.
Glycolysis yields a net of {{2 ATP}} and {{2 NADH}} per molecule of glucose under aerobic conditions.
Under anaerobic conditions in muscle, {{lactate dehydrogenase}} regenerates NAD+ by reducing pyruvate to lactate.
Arsenate uncouples glycolysis by bypassing {{1,3-bisphosphoglycerate}} formation via glyceraldehyde-3-phosphate dehydrogenase.`;

type ImportTab = 'magic' | 'backup';

export const MagicImportView: React.FC<MagicImportViewProps> = ({
  folders,
  decks,
  cards,
  onCreateDeckWithCards,
  onImportJsonBackup,
}) => {
  const [activeTab, setActiveTab] = useState<ImportTab>('magic');

  // Magic Note Import state
  const [deckTitle, setDeckTitle] = useState('');
  const [folderId, setFolderId] = useState<string>(folders[0]?.id ?? 'carbs');
  const [icon, setIcon] = useState<string>('🧪');
  const [color, setColor] = useState<AccentColor>('indigo');
  const [rawText, setRawText] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Backup Tab state
  const [backupFeedback, setBackupFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const noteFileInputRef = useRef<HTMLInputElement | null>(null);
  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);

  const previewDeckId = useMemo(
    () => `custom-deck-${deckTitle.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'preview'}`,
    [deckTitle]
  );

  const parsedCards = useMemo(() => {
    if (!rawText.trim()) return [];
    return magicImportNotes(rawText, previewDeckId);
  }, [rawText, previewDeckId]);

  const handleLoadSample = (sampleTitle: string, sampleBody: string, sampleEmoji: string, sampleColor: AccentColor) => {
    setRawText(sampleBody);
    if (!deckTitle.trim() || deckTitle.startsWith('Sample:')) {
      setDeckTitle(sampleTitle);
    }
    setIcon(sampleEmoji);
    setColor(sampleColor);
    setStatusMessage(null);
  };

  const handleNoteFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setRawText(content);
      if (!deckTitle.trim()) {
        const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        if (cleanName) setDeckTitle(cleanName);
      }
      setStatusMessage({
        type: 'success',
        text: `Loaded "${file.name}" (${content.split(/\r?\n/).length} lines).`,
      });
    };
    reader.onerror = () => {
      setStatusMessage({ type: 'error', text: 'Could not read the selected file.' });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCreateDeck = (startImmediately: boolean) => {
    const trimmedTitle = deckTitle.trim();
    if (!trimmedTitle) {
      setStatusMessage({ type: 'error', text: 'Please enter a deck title before saving.' });
      return;
    }
    if (parsedCards.length === 0) {
      setStatusMessage({
        type: 'error',
        text: 'No flashcards detected yet. Paste notes or click one of the sample buttons.',
      });
      return;
    }

    const uniqueId = `deck-${Date.now()}`;
    const finalCards = magicImportNotes(rawText, uniqueId).map((card, index) => ({
      ...card,
      id: `card-${Date.now()}-${index}`,
      deckId: uniqueId,
    }));

    const newDeck: Deck = {
      id: uniqueId,
      folderId: folderId || folders[0]?.id || 'carbs',
      title: trimmedTitle,
      subtitle: `${finalCards.length} Magic Imported cards`,
      icon,
      color,
      description: `Created with Magic Import (${finalCards.length} auto-parsed Cloze & Q&A cards).`,
      isCustom: true,
    };

    onCreateDeckWithCards(newDeck, finalCards, startImmediately);

    if (!startImmediately) {
      setStatusMessage({
        type: 'success',
        text: `Saved "${trimmedTitle}" with ${finalCards.length} cards!`,
      });
      setDeckTitle('');
      setRawText('');
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'gizmo-study',
      decks,
      cards,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gizmo-biochem-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupFeedback({
      type: 'success',
      text: `Exported ${decks.length} decks and ${cards.length} cards to JSON.`,
    });
  };

  const handleExportAnkiTsv = () => {
    const deckMap = new Map(decks.map((d) => [d.id, d.title]));
    const escapeField = (val: string) => val.replace(/\t/g, ' ').replace(/\r?\n/g, '<br>');
    const rows = cards.map((c) => {
      const deckName = deckMap.get(c.deckId) ?? c.deckId;
      const front = escapeField(c.prompt.replace(/==([^=]+)==/g, '$1'));
      const back = escapeField(`${c.answer}<br><br>${c.tutorExplanation}`);
      const tags = [...c.tags, deckName.replace(/\s+/g, '_')].join(' ');
      return `${front}\t${back}\t${escapeField(c.clozeText)}\t${tags}`;
    });
    const blob = new Blob([rows.join('\n')], { type: 'text/tab-separated-values;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gizmo-anki-export-${new Date().toISOString().slice(0, 10)}.tsv`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupFeedback({
      type: 'success',
      text: `Exported ${cards.length} flashcards as an Anki-ready TSV file.`,
    });
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = typeof reader.result === 'string' ? reader.result : '';
        const parsed = JSON.parse(raw) as { decks?: unknown; cards?: unknown };
        if (!Array.isArray(parsed.decks) || !Array.isArray(parsed.cards)) {
          setBackupFeedback({
            type: 'error',
            text: 'Invalid backup JSON: expected "decks" and "cards" arrays.',
          });
          return;
        }
        const validDecks = parsed.decks.filter(
          (d): d is Deck =>
            Boolean(d) && typeof d === 'object' && typeof (d as Deck).id === 'string' && typeof (d as Deck).title === 'string'
        );
        const validCards = parsed.cards.filter(
          (c): c is Flashcard =>
            Boolean(c) &&
            typeof c === 'object' &&
            typeof (c as Flashcard).id === 'string' &&
            typeof (c as Flashcard).deckId === 'string' &&
            typeof (c as Flashcard).prompt === 'string' &&
            typeof (c as Flashcard).answer === 'string'
        );
        if (validDecks.length === 0 && validCards.length === 0) {
          setBackupFeedback({
            type: 'error',
            text: 'No valid decks or cards were found in this JSON file.',
          });
          return;
        }
        onImportJsonBackup(validDecks, validCards);
        setBackupFeedback({
          type: 'success',
          text: `Restored & merged ${validDecks.length} decks and ${validCards.length} cards.`,
        });
      } catch {
        setBackupFeedback({
          type: 'error',
          text: 'Could not parse JSON file. Ensure it is a valid Gizmo backup.',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-20 lg:pb-8">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-700 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -top-10 -right-10 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>Gizmo Magic Import</span>
            </div>
            <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
              Turn messy lecture notes into Cloze &amp; Quiz decks
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-indigo-100">
              Paste raw bullet points, <code className="rounded bg-white/15 px-1.5 py-0.5 text-xs">Term :: Definition</code>,{' '}
              <code className="rounded bg-white/15 px-1.5 py-0.5 text-xs">Q: / A:</code>,{' '}
              <code className="rounded bg-white/15 px-1.5 py-0.5 text-xs">{'{{cloze}}'}</code> sentences, or Anki TSV rows.
            </p>
          </div>

          {/* Tab Switcher */}
          <div className="inline-flex shrink-0 rounded-2xl bg-black/20 p-1.5 backdrop-blur-xs">
            <button
              type="button"
              onClick={() => setActiveTab('magic')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                activeTab === 'magic'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-indigo-100 hover:text-white'
              }`}
            >
              <Wand2 className="h-4 w-4" />
              Magic Note Import
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('backup')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                activeTab === 'backup'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-indigo-100 hover:text-white'
              }`}
            >
              <Layers className="h-4 w-4" />
              JSON / Anki Backup
            </button>
          </div>
        </div>
      </section>

      {activeTab === 'magic' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Deck Settings & Note Input */}
          <div className="space-y-5 lg:col-span-7">
            {/* Deck Configuration Card */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                1. Deck Details
              </h2>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Deck Title
                  </label>
                  <input
                    type="text"
                    value={deckTitle}
                    onChange={(e) => setDeckTitle(e.target.value)}
                    placeholder="e.g., Amino Acids & pKa Exam Cram"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Folder
                  </label>
                  <select
                    value={folderId}
                    onChange={(e) => setFolderId(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {folders.map((folder) => (
                      <option key={folder.id} value={folder.id}>
                        {folder.icon} {folder.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Accent Color
                  </label>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {ACCENT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setColor(opt.id)}
                        title={opt.label}
                        aria-label={`Select ${opt.label} accent`}
                        className={`h-7 w-7 rounded-full ${opt.swatch} transition ${
                          color === opt.id
                            ? `scale-110 ring-2 ${opt.ring} ring-offset-2 dark:ring-offset-slate-900`
                            : 'opacity-75 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Deck Icon
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {EMOJI_OPTIONS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setIcon(emoji)}
                        className={`flex h-10 w-10 items-center justify-center rounded-xl border text-lg transition ${
                          icon === emoji
                            ? 'border-indigo-500 bg-indigo-50 shadow-xs ring-2 ring-indigo-500/25 dark:border-indigo-400 dark:bg-indigo-500/20'
                            : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700'
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Raw Notes Editor Card */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  2. Paste Notes or Upload File
                </h2>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={noteFileInputRef}
                    type="file"
                    accept=".txt,.md,.tsv,.csv"
                    onChange={handleNoteFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => noteFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <FileUp className="h-3.5 w-3.5 text-indigo-500" />
                    Upload .txt / .md / .tsv
                  </button>
                  {rawText && (
                    <button
                      type="button"
                      onClick={() => {
                        setRawText('');
                        setStatusMessage(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Quick Sample Fill Buttons */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-400 dark:text-slate-500">
                  Try Sample Notes:
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleLoadSample(
                      'Sample: Amino Acids & pKa',
                      SAMPLE_AMINO_ACIDS,
                      '🧬',
                      'violet'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700 transition hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-300 dark:hover:bg-violet-500/25"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Sample: Amino Acids &amp; pKa
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleLoadSample(
                      'Sample: Glycolysis Cloze Notes',
                      SAMPLE_GLYCOLYSIS_CLOZE,
                      '⚡',
                      'emerald'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Sample: Glycolysis Cloze Notes
                </button>
              </div>

              <textarea
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value);
                  if (statusMessage) setStatusMessage(null);
                }}
                rows={11}
                placeholder={`Paste any study format here:\n• Term :: Definition\n• Q: Question?\n  A: Answer\n• Enzymes lower {{activation energy}} without altering ΔG.\n• - **Aldose** has a terminal aldehyde group\n• Anki / Quizlet tab-separated lines`}
                className="mt-3 w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
              />

              {statusMessage && (
                <div
                  className={`mt-3 flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold ${
                    statusMessage.type === 'success'
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                  }`}
                >
                  {statusMessage.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{statusMessage.text}</span>
                </div>
              )}

              {/* Tactile 3D CTA Buttons */}
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => handleCreateDeck(false)}
                  disabled={parsedCards.length === 0}
                  className="btn-3d inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-indigo-500 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-300 disabled:text-slate-500 dark:disabled:border-slate-700 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
                >
                  <FileText className="h-4 w-4" />
                  Save Deck ({parsedCards.length})
                </button>
                <button
                  type="button"
                  onClick={() => handleCreateDeck(true)}
                  disabled={parsedCards.length === 0}
                  className="btn-3d inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-400 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-300 disabled:text-slate-500 dark:disabled:border-slate-700 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Save &amp; Memorise Now
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Live Real-time Preview Panel */}
          <div className="lg:col-span-5">
            <div className="sticky top-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{icon}</span>
                  <div>
                    <h2 className="text-sm font-black text-slate-900 dark:text-white">
                      Live Magic Preview
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Auto-generates Cloze &amp; Q&amp;A cards
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-extrabold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                  {parsedCards.length} {parsedCards.length === 1 ? 'card' : 'cards'}
                </span>
              </div>

              {parsedCards.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-300">
                    <Wand2 className="h-7 w-7" />
                  </div>
                  <p className="mt-3 text-sm font-bold text-slate-700 dark:text-slate-200">
                    Waiting for your notes
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                    Start typing on the left or click a sample button to see real-time Cloze deletions and Q&amp;A flashcards appear here.
                  </p>
                </div>
              ) : (
                <div className="mt-4 max-h-[600px] space-y-3 overflow-y-auto pr-1">
                  {parsedCards.map((card, idx) => {
                    const { segments } = parseCloze(card.clozeText);
                    return (
                      <div
                        key={card.id}
                        className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:border-indigo-500/50"
                      >
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 dark:text-slate-500">
                          <span>CARD #{idx + 1}</span>
                          <span className="rounded-md bg-violet-100 px-1.5 py-0.5 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                            Q&amp;A + Cloze
                          </span>
                        </div>

                        {/* Q&A Preview */}
                        <div className="mt-2">
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                            <HighlightedText text={card.prompt} />
                          </div>
                          <div className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            → {card.answer}
                          </div>
                        </div>

                        {/* Highlighted Cloze Preview */}
                        <div className="mt-2.5 rounded-xl border border-indigo-100 bg-white px-3 py-2 text-xs leading-relaxed text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                          <span className="mr-1.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-500">
                            Cloze:
                          </span>
                          {segments.map((seg, sIdx) =>
                            seg.type === 'blank' ? (
                              <span
                                key={sIdx}
                                className="mx-0.5 inline-block rounded-md border border-indigo-300 bg-indigo-100 px-1.5 py-0.5 font-bold text-indigo-800 dark:border-indigo-500/40 dark:bg-indigo-500/25 dark:text-indigo-200"
                              >
                                {seg.content}
                              </span>
                            ) : (
                              <HighlightedText key={sIdx} text={seg.content} />
                            )
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* JSON / Anki Backup Tab */
        <div className="grid gap-6 md:grid-cols-2">
          {/* Export Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
              <Download className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-black text-slate-900 dark:text-white">
              Export Decks &amp; Flashcards
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Download all <strong>{decks.length} decks</strong> and{' '}
              <strong>{cards.length} flashcards</strong> as a full JSON backup or an Anki-compatible TSV file.
            </p>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={handleExportJson}
                className="btn-3d inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-indigo-500"
              >
                <Download className="h-4 w-4" />
                Download Full Backup (.json)
              </button>
              <button
                type="button"
                onClick={handleExportAnkiTsv}
                className="btn-3d inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 border-slate-300 bg-slate-100 px-5 py-3 text-sm font-extrabold text-slate-800 shadow-xs hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <FileText className="h-4 w-4 text-emerald-500" />
                Export for Anki (.tsv)
              </button>
            </div>
          </div>

          {/* Import / Restore JSON Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300">
              <Upload className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-black text-slate-900 dark:text-white">
              Restore / Merge JSON Backup
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Upload a previously exported <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">.json</code> backup file to merge custom decks and cards into your library without overwriting built-in biochemistry decks.
            </p>

            <input
              ref={jsonFileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportJsonFile}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => jsonFileInputRef.current?.click()}
              className="mt-6 flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center transition hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-indigo-500 dark:hover:bg-indigo-500/10"
            >
              <Upload className="h-8 w-8 text-indigo-500" />
              <span className="mt-2 text-sm font-extrabold text-slate-800 dark:text-slate-100">
                Choose a .json backup file
              </span>
              <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Decks &amp; cards will be validated and merged automatically
              </span>
            </button>

            {backupFeedback && (
              <div
                className={`mt-4 flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold ${
                  backupFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                }`}
              >
                {backupFeedback.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{backupFeedback.text}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
