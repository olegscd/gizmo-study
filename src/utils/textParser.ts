import type { Flashcard } from '../types';

/** Normalize biochemical answers for forgiving typed cloze matching */
export function normalizeAnswer(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/α/g, 'alpha')
    .replace(/β/g, 'beta')
    .replace(/ω/g, 'omega')
    .replace(/δ|Δ/g, 'delta')
    .replace(/→|->/g, 'to')
    .replace(/↔|<->/g, 'to')
    .replace(/₀/g, '0')
    .replace(/₁/g, '1')
    .replace(/₂/g, '2')
    .replace(/₃/g, '3')
    .replace(/₄/g, '4')
    .replace(/₅/g, '5')
    .replace(/₆/g, '6')
    .replace(/²⁺|\^2\+/g, '2+')
    .replace(/³⁺|\^3\+/g, '3+')
    .replace(/[–—-]/g, ' ')
    .replace(/[()[\].,;:'"`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export function isCloseMatch(userInput: string, expected: string): boolean {
  const a = normalizeAnswer(userInput);
  const b = normalizeAnswer(expected);
  if (!a || !b) return false;
  if (a === b) return true;
  // Allow slight typo on longer biochemical terms
  const maxDist = b.length >= 10 ? 2 : b.length >= 6 ? 1 : 0;
  return levenshtein(a, b) <= maxDist;
}

export interface ClozeSegment {
  type: 'text' | 'blank';
  content: string;
  blankIndex?: number;
}

export function parseCloze(clozeText: string): {
  segments: ClozeSegment[];
  blanks: string[];
} {
  const segments: ClozeSegment[] = [];
  const blanks: string[] = [];
  const regex = /\{\{([^}]+)\}\}/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(clozeText)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', content: clozeText.slice(lastIndex, match.index) });
    }
    const blankVal = match[1].trim();
    segments.push({ type: 'blank', content: blankVal, blankIndex: blanks.length });
    blanks.push(blankVal);
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < clozeText.length) {
    segments.push({ type: 'text', content: clozeText.slice(lastIndex) });
  }

  return { segments, blanks };
}

/**
 * Gizmo Magic Import Parser:
 * Supports:
 * 1) Cloze notes with {{blank}}
 * 2) "Term :: Definition" or "Term - Definition" or "Term: Definition"
 * 3) "Q: ... / A: ..." pairs
 * 4) Tab-separated (Anki / Quizlet copy-paste)
 * 5) Raw study bullet notes -> auto-extracts bolded or key phrases into Cloze & Q&A cards
 */
export function magicImportNotes(rawText: string, deckId: string): Flashcard[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const pairs: Array<{ prompt: string; answer: string; clozeText: string; explanation: string }> = [];

  for (let i = 0; i < lines.length; i++) {
    const clean = lines[i].replace(/^[-•*]\s+/, '').trim();

    // Pattern 1: Q: ... followed by A: ...
    if (/^Q[:.)]\s*/i.test(clean) && i + 1 < lines.length && /^A[:.)]\s*/i.test(lines[i + 1])) {
      const q = clean.replace(/^Q[:.)]\s*/i, '').trim();
      const a = lines[i + 1].replace(/^A[:.)]\s*/i, '').trim();
      pairs.push({
        prompt: q,
        answer: a,
        clozeText: `${q} → {{${a}}}`,
        explanation: `Imported from your Q&A notes: ${a}`,
      });
      i++;
      continue;
    }

    // Pattern 2: Cloze syntax already present {{...}}
    if (/\{\{[^}]+\}\}/.test(clean)) {
      const { blanks } = parseCloze(clean);
      const ans = blanks[0] || clean;
      const prompt = clean.replace(/\{\{([^}]+)\}\}/g, '_____');
      pairs.push({
        prompt: `Fill in the blank: ${prompt}`,
        answer: ans,
        clozeText: clean,
        explanation: clean.replace(/\{\{([^}]+)\}\}/g, '$1'),
      });
      continue;
    }

    // Pattern 3: Tab-separated or "::" separated
    if (clean.includes('\t') || clean.includes('::')) {
      const [left, ...rest] = clean.includes('\t') ? clean.split('\t') : clean.split('::');
      const term = left.trim();
      const def = rest.join(' ').trim();
      if (term && def) {
        pairs.push({
          prompt: `What describes ==${term}==?`,
          answer: def,
          clozeText: `==${term}==: {{${def}}}`,
          explanation: `${term} — ${def}`,
        });
        continue;
      }
    }

    // Pattern 4: "Term: Definition" or "Term — Definition"
    const colonMatch = clean.match(/^([^:—–-]{2,60}?)\s*(?::|—|–| - )\s+(.{6,})$/);
    if (colonMatch) {
      const term = colonMatch[1].replace(/\*\*/g, '').trim();
      const def = colonMatch[2].replace(/\*\*/g, '').trim();
      pairs.push({
        prompt: `What is the role or definition of ==${term}==?`,
        answer: def,
        clozeText: `{{${term}}} — ${def}`,
        explanation: `${term}: ${def}`,
      });
      continue;
    }

    // Pattern 5: Free sentence — pick bolded phrase **...** or longest technical phrase for Cloze!
    const boldMatch = clean.match(/\*\*([^*]{3,50})\*\*/);
    if (boldMatch) {
      const target = boldMatch[1].trim();
      const stripped = clean.replace(/\*\*/g, '');
      pairs.push({
        prompt: stripped.replace(target, '_____'),
        answer: target,
        clozeText: stripped.replace(target, `{{${target}}}`),
        explanation: stripped,
      });
    } else if (clean.split(/\s+/).length >= 5) {
      const words = clean.split(/\s+/);
      const candidate = words
        .map((w) => w.replace(/[.,;:!?()]/g, ''))
        .filter((w) => w.length >= 6)
        .sort((a, b) => b.length - a.length)[0];
      if (candidate) {
        pairs.push({
          prompt: clean.replace(candidate, '_____'),
          answer: candidate,
          clozeText: clean.replace(candidate, `{{${candidate}}}`),
          explanation: clean,
        });
      }
    }
  }

  const allAnswers = pairs.map((p) => p.answer);
  const fallbackDistractors = [
    'Acid hydrolysis',
    'Hydrophobic interaction',
    'Enzymatic cleavage',
    'Polar head group',
    'Covalent cross-linking',
  ];

  return pairs.map((p, idx) => {
    const distractors: string[] = [];
    for (const candidate of allAnswers) {
      if (candidate !== p.answer && !distractors.includes(candidate)) {
        distractors.push(candidate);
      }
      if (distractors.length === 3) break;
    }
    for (const fb of fallbackDistractors) {
      if (distractors.length === 3) break;
      if (fb !== p.answer && !distractors.includes(fb)) distractors.push(fb);
    }

    const choices = [p.answer, ...distractors.slice(0, 3)] as [string, string, string, string];
    // Deterministic shuffle so correct choice isn't always index 0
    const shift = idx % 4;
    const rotated = [
      choices[(0 + shift) % 4],
      choices[(1 + shift) % 4],
      choices[(2 + shift) % 4],
      choices[(3 + shift) % 4],
    ] as [string, string, string, string];
    const correctChoiceIndex = rotated.indexOf(p.answer);

    return {
      id: `custom-${Date.now()}-${idx}`,
      deckId,
      prompt: p.prompt,
      answer: p.answer,
      clozeText: p.clozeText,
      choices: rotated,
      correctChoiceIndex,
      tutorExplanation: p.explanation,
      tags: ['Magic Import'],
    };
  });
}
