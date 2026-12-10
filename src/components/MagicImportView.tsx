import React, { useMemo, useState } from 'react';
import type { Deck, Flashcard, Folder } from '../types';
import { magicImportNotes } from '../utils/textParser';

interface MagicImportViewProps {
  folders: Folder[];
  decks: Deck[];
  cards: Flashcard[];
  onCreateDeckWithCards: (deck: Deck, newCards: Flashcard[], startImmediately: boolean) => void;
  onImportJsonBackup: (decks: Deck[], cards: Flashcard[]) => void;
}

export const MagicImportView: React.FC<MagicImportViewProps> = ({
  folders,
  decks,
  cards,
  onCreateDeckWithCards,
  onImportJsonBackup,
}) => {
  const [title, setTitle] = useState('');
  const [folderId, setFolderId] = useState(folders[0]?.id ?? 'folder-carbs');
  const [rawText, setRawText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const previewCards = useMemo(() => {
    if (!rawText.trim()) return [];
    return magicImportNotes(rawText, 'preview-deck');
  }, [rawText]);

  const handleCreate = (startNow: boolean) => {
    if (!title.trim() || previewCards.length === 0) return;
    const deckId = `custom-${Date.now()}`;
    const createdCards = magicImportNotes(rawText, deckId);
    const newDeck: Deck = {
      id: deckId,
      folderId,
      title: title.trim(),
      subtitle: `${createdCards.length} imported cards`,
      icon: '',
      color: 'indigo',
      description: `Imported ${createdCards.length} flashcards`,
      isCustom: true,
    };
    onCreateDeckWithCards(newDeck, createdCards, startNow);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify({ decks, cards }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gizmo-flashcards.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      if (file.name.endsWith('.json')) {
        try {
          const parsed = JSON.parse(text) as { decks?: Deck[]; cards?: Flashcard[] };
          if (Array.isArray(parsed.decks) && Array.isArray(parsed.cards)) {
            onImportJsonBackup(parsed.decks, parsed.cards);
            setStatusMsg(`Imported ${parsed.cards.length} cards.`);
            return;
          }
        } catch {
          setStatusMsg('Could not parse JSON file.');
          return;
        }
      }
      setRawText(text);
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''));
    };
    reader.readAsText(file);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8 pb-12">
      <header className="space-y-1 border-b border-zinc-200/80 pb-5 dark:border-zinc-800/80">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Import notes
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Paste notes using <code className="font-mono text-xs">Term :: Definition</code>,{' '}
          <code className="font-mono text-xs">Q: / A:</code>, or{' '}
          <code className="font-mono text-xs">{'{{cloze}}'}</code> syntax.
        </p>
      </header>

      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Deck title"
            className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
          />
          <select
            value={folderId}
            onChange={(e) => setFolderId(e.target.value)}
            className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
          >
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <textarea
          rows={8}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder={`Amylose :: Linear α(1→4) helical starch polymer\nSucrose contains an {{α1↔2β}} glycosidic bond making it non-reducing.`}
          className="w-full rounded-xl border border-zinc-200 bg-white p-4 font-mono text-xs leading-relaxed outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs">
            <label className="cursor-pointer font-medium text-zinc-600 underline-offset-2 hover:underline dark:text-zinc-400">
              Upload .txt / .md / .json
              <input
                type="file"
                accept=".txt,.md,.tsv,.csv,.json"
                onChange={handleImportFile}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={handleExportJson}
              className="font-medium text-zinc-600 underline-offset-2 hover:underline dark:text-zinc-400"
            >
              Export JSON backup
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={!title.trim() || previewCards.length === 0}
              onClick={() => handleCreate(false)}
              className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-40 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              Save ({previewCards.length})
            </button>
            <button
              disabled={!title.trim() || previewCards.length === 0}
              onClick={() => handleCreate(true)}
              className="rounded-xl bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              Save &amp; study
            </button>
          </div>
        </div>

        {statusMsg && (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{statusMsg}</p>
        )}
      </div>

      {previewCards.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            Preview ({previewCards.length} cards)
          </div>
          <div className="divide-y divide-zinc-200/80 rounded-2xl border border-zinc-200/80 bg-white dark:divide-zinc-800/80 dark:border-zinc-800/80 dark:bg-zinc-900/50">
            {previewCards.slice(0, 8).map((c) => (
              <div key={c.id} className="px-4 py-3 text-xs">
                <div className="font-medium text-zinc-900 dark:text-zinc-100">
                  {c.prompt.replace(/==/g, '')}
                </div>
                <div className="mt-0.5 text-zinc-500 dark:text-zinc-400">{c.answer}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
