import React from 'react';

interface HighlightedTextProps {
  text: string;
  className?: string;
}

/**
 * Renders Gizmo-style ==highlighted terms== as vibrant focus chips inline.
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
              className="mx-0.5 rounded-md bg-indigo-100 px-1.5 py-0.5 font-semibold text-indigo-800 dark:bg-indigo-500/25 dark:text-indigo-200"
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
