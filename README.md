# Gizmo — Gamified Spaced Repetition & Active Recall (Carbohydrates & Lipids Edition)

A full-featured, client-side **Gizmo.ai clone** built with **React, TypeScript, Vite, and Tailwind CSS** and pre-loaded with **102 biochemistry flashcards**, **30 Mock Exam questions**, and **2 Interactive Lab Unknown Diagnostic Case Studies** covering 100% of the *Carbohydrates & Lipids* study rationale.

## Features (Everything Gizmo)

- **🧠 Adaptive Memorise Mode (SRS):** Cycles intelligently between Cloze fill-in-the-blank, Multiple Choice, and 3D Active Recall Flip cards. Missed cards automatically re-queue within the same session until recalled, and SM-2 spaced repetition intervals (`Again / Hard / Good / Easy`) persist in `localStorage`.
- **🃏 3D Flashcards with Keyword Highlighting:** Gizmo-style inline `==highlighted==` key terms, smooth 3D flip animation, keyboard shortcuts (`Space`, `1–4`, `Enter`), card starring, and inline editing.
- **🧩 Cloze Blitz:** Dual-mode fill-in-the-blank drills—choose **Word Bank Tiles** for rapid tapping or **Type Mode** with biochemistry-aware fuzzy matching (e.g., `alpha(1->4)` matches `α(1→4)`, `Cu2O` matches `Cu₂O`).
- **🎯 Rapid Quiz Mode & ⚡ Match Rush:** Combo XP multipliers (`2x`, `3x`), Hearts system (with free refill & Unlimited Practice toggle), and a timed Match Pairs speed board with personal-best tracking.
- **💡 Built-in Gizmo Chemistry Tutor:** Every card includes step-by-step mechanistic reasoning and common **Exam Trap** warnings.
- **✨ Magic Import Studio:** Paste raw study notes, `Term :: Definition`, `Q:/A:`, `{{cloze}}`, Markdown bullets, or Anki/Quizlet TSVs to auto-generate flashcards and Cloze decks on the fly—plus JSON & Anki TSV backup/export.
- **📋 Interactive Mock Exam & Lab Case Studies:** Timed 30-question Carbohydrates & Lipids Mock Exam + interactive **Six Carbohydrate Unknowns (A–F)** and **Four Lipid Fractions (W–Z)** lab diagnosis tables with instant grading and weak-topic SRS routing.
- **🏆 Weekly Leagues & Analytics:** Live XP level ladder, streak counter, 14-day study chart, SRS mastery breakdown, weakest-cards drill, dark/light mode, and synthesized Web Audio sound effects.

## Local Development

```bash
npm install
npm run dev
```

## Production Build & GitHub Pages Deployment

```bash
npm run build
```

Pushes to `main` automatically build and deploy `./dist` via `.github/workflows/deploy.yml` to GitHub Pages.
