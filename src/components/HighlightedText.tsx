import React from 'react';

interface HighlightedTextProps {
  text: string;
  className?: string;
}

/**
 * Renders ==highlighted terms== with a clean, understated focus tint.
 */
export const HighlightedText: React.FC<HighlightedTextProps> = ({ text, className = '' }) => {
  const parts = text.split(/(==[^=]+==)/g);
  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.startsWith('==') && part.endsWith('==')) {
          const inner = part.slice(2, -2);
          return (
            <mark
              key={idx}
              className="rounded bg-zinc-200/80 px-1 py-0.5 font-semibold text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
            >
              {inner}
            </mark>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
};
