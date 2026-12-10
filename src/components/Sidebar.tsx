import React from 'react';
import {
  BookOpen,
  ClipboardCheck,
  Home,
  Sparkles,
  Trophy,
  FolderOpen,
} from 'lucide-react';
import type { Deck, Folder, NavTab, CardProgress, Flashcard } from '../types';
import { isCardDue } from '../utils/srs';
import { GizmoMascot } from './GizmoMascot';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  folders: Folder[];
  decks: Deck[];
  cards: Flashcard[];
  progress: Record<string, CardProgress>;
  selectedDeckId: string | null;
  onSelectDeck: (deckId: string) => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'decks', label: 'My Decks', icon: BookOpen },
  { id: 'import', label: 'Magic Import', icon: Sparkles },
  { id: 'exam', label: 'Mock Exam', icon: ClipboardCheck },
  { id: 'leagues', label: 'Leagues & Stats', icon: Trophy },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  folders,
  decks,
  cards,
  progress,
  selectedDeckId,
  onSelectDeck,
}) => {
  const getDueCount = (deckId: string) =>
    cards.filter((c) => c.deckId === deckId && isCardDue(progress[c.id])).length;

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-950 lg:flex">
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-5 py-4">
          <GizmoMascot mood="happy" size={40} className="shrink-0" />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                Gizmo
              </span>
              <span className="rounded-md bg-indigo-100 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                Biochem
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Active Recall & SRS
            </p>
          </div>
        </div>

        {/* Main Nav */}
        <nav className="space-y-1 px-3">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id && (id !== 'decks' || !selectedDeckId);
            return (
              <button
                key={id}
                onClick={() => onSelectTab(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 shadow-xs ring-1 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Deck Tree */}
        <div className="mt-5 flex-1 overflow-y-auto border-t border-slate-100 px-3 pt-4 pb-6 dark:border-slate-800/80">
          <div className="mb-2 flex items-center gap-1.5 px-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            <FolderOpen className="h-3.5 w-3.5" />
            <span>Study Folders</span>
          </div>

          <div className="space-y-4">
            {folders.map((folder) => {
              const folderDecks = decks.filter((d) => d.folderId === folder.id);
              if (folderDecks.length === 0) return null;
              return (
                <div key={folder.id}>
                  <div className="mb-1 flex items-center gap-1.5 px-2 text-xs font-extrabold text-slate-700 dark:text-slate-300">
                    <span>{folder.icon}</span>
                    <span className="truncate">{folder.name}</span>
                  </div>
                  <div className="space-y-0.5 pl-1">
                    {folderDecks.map((deck) => {
                      const due = getDueCount(deck.id);
                      const isSel = activeTab === 'decks' && selectedDeckId === deck.id;
                      return (
                        <button
                          key={deck.id}
                          onClick={() => onSelectDeck(deck.id)}
                          className={`group flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                            isSel
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span className="text-sm">{deck.icon}</span>
                            <span className="truncate">{deck.title}</span>
                          </span>
                          {due > 0 && (
                            <span
                              className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                                isSel
                                  ? 'bg-white/20 text-white'
                                  : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                              }`}
                            >
                              {due}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 px-2 py-1.5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95 lg:hidden">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => onSelectTab(id)}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-bold transition ${
                active
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
