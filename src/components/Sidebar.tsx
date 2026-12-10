import React from 'react';
import { Moon, Plus, Sun, X } from 'lucide-react';
import type { CardProgress, Deck, Flashcard, Folder } from '../types';
import { isCardDue } from '../utils/srs';

interface SidebarProps {
  folders: Folder[];
  decks: Deck[];
  cards: Flashcard[];
  progress: Record<string, CardProgress>;
  selectedDeckId: string | null;
  view: 'decks' | 'import';
  darkMode: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectAll: () => void;
  onSelectDeck: (deckId: string) => void;
  onSelectImport: () => void;
  onToggleDark: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  folders,
  decks,
  cards,
  progress,
  selectedDeckId,
  view,
  darkMode,
  mobileOpen,
  onCloseMobile,
  onSelectAll,
  onSelectDeck,
  onSelectImport,
  onToggleDark,
}) => {
  const totalDue = cards.filter((c) => isCardDue(progress[c.id])).length;
  const getDueCount = (deckId: string) =>
    cards.filter((c) => c.deckId === deckId && isCardDue(progress[c.id])).length;

  const content = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-zinc-950">
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Minimal wordmark */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4">
          <button
            onClick={() => {
              onSelectAll();
              onCloseMobile();
            }}
            className="text-left text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
          >
            gizmo
          </button>
          <button
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="rounded-lg p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* All Flashcards item */}
        <div className="px-3">
          <button
            onClick={() => {
              onSelectAll();
              onCloseMobile();
            }}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm transition ${
              view === 'decks' && selectedDeckId === null
                ? 'bg-zinc-900 font-medium text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900'
            }`}
          >
            <span>All Flashcards</span>
            <span
              className={`text-xs tabular-nums ${
                view === 'decks' && selectedDeckId === null
                  ? 'text-zinc-300 dark:text-zinc-600'
                  : 'text-zinc-400 dark:text-zinc-500'
              }`}
            >
              {totalDue}
            </span>
          </button>
        </div>

        {/* Deck list by folder */}
        <nav className="mt-5 flex-1 space-y-5 overflow-y-auto px-3 pb-4">
          {folders.map((folder) => {
            const folderDecks = decks.filter((d) => d.folderId === folder.id);
            if (folderDecks.length === 0) return null;
            return (
              <div key={folder.id}>
                <div className="mb-1.5 px-2.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                  {folder.name}
                </div>
                <div className="space-y-0.5">
                  {folderDecks.map((deck) => {
                    const due = getDueCount(deck.id);
                    const active = view === 'decks' && selectedDeckId === deck.id;
                    return (
                      <button
                        key={deck.id}
                        onClick={() => {
                          onSelectDeck(deck.id);
                          onCloseMobile();
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition ${
                          active
                            ? 'bg-zinc-900 font-medium text-white dark:bg-zinc-100 dark:text-zinc-900'
                            : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'
                        }`}
                      >
                        <span className="truncate">{deck.title}</span>
                        <span
                          className={`shrink-0 text-xs tabular-nums ${
                            active
                              ? 'text-zinc-300 dark:text-zinc-600'
                              : 'text-zinc-400 dark:text-zinc-600'
                          }`}
                        >
                          {due}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Footer actions: Import + Theme */}
      <div className="flex items-center justify-between gap-2 border-t border-zinc-200/80 px-3 py-3 dark:border-zinc-800/80">
        <button
          onClick={() => {
            onSelectImport();
            onCloseMobile();
          }}
          className={`flex flex-1 items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
            view === 'import'
              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
              : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900'
          }`}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Import notes</span>
        </button>

        <button
          onClick={onToggleDark}
          title={darkMode ? 'Light mode' : 'Dark mode'}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-zinc-200/80 dark:border-zinc-800/80 lg:block">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 h-full w-64 border-r border-zinc-200 dark:border-zinc-800">
            {content}
          </aside>
        </div>
      )}
    </>
  );
};
