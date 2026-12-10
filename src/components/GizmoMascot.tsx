import React from 'react';

export type MascotMood = 'happy' | 'excited' | 'thinking' | 'sad' | 'celebrate';

interface GizmoMascotProps {
  mood?: MascotMood;
  size?: number;
  className?: string;
}

export const GizmoMascot: React.FC<GizmoMascotProps> = ({
  mood = 'happy',
  size = 64,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label={`Gizmo mascot feeling ${mood}`}
    >
      {/* Cute little ears / antennae */}
      <path
        d="M22 22 C17 10, 26 7, 30 17"
        fill="#7c3aed"
        stroke="#4c1d95"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M58 22 C63 10, 54 7, 50 17"
        fill="#7c3aed"
        stroke="#4c1d95"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Antenna sparkle when excited or celebrating */}
      {(mood === 'excited' || mood === 'celebrate') && (
        <>
          <circle cx="14" cy="14" r="3" fill="#fbbf24" />
          <circle cx="66" cy="14" r="3" fill="#34d399" />
          <circle cx="40" cy="6" r="2.5" fill="#f472b6" />
        </>
      )}

      {/* Main squircle monster body */}
      <rect
        x="12"
        y="16"
        width="56"
        height="54"
        rx="22"
        fill="url(#gizmoGrad)"
        stroke="#4c1d95"
        strokeWidth="2.5"
      />

      {/* Belly highlight */}
      <ellipse cx="40" cy="56" rx="16" ry="9" fill="#c4b5fd" opacity="0.35" />

      {/* Cheeks */}
      <ellipse cx="22" cy="46" rx="4.5" ry="2.8" fill="#f472b6" opacity="0.55" />
      <ellipse cx="58" cy="46" rx="4.5" ry="2.8" fill="#f472b6" opacity="0.55" />

      {/* Eyes */}
      {mood === 'celebrate' ? (
        <>
          <path
            d="M24 38 Q29 31 34 38"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M46 38 Q51 31 56 38"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <circle cx="29" cy="37" r="6.8" fill="#ffffff" />
          <circle cx="51" cy="37" r="6.8" fill="#ffffff" />
          <circle
            cx={mood === 'thinking' ? 31 : 30}
            cy={mood === 'sad' ? 39 : mood === 'thinking' ? 35 : 37}
            r="3.4"
            fill="#1e1b4b"
          />
          <circle
            cx={mood === 'thinking' ? 53 : 52}
            cy={mood === 'sad' ? 39 : mood === 'thinking' ? 35 : 37}
            r="3.4"
            fill="#1e1b4b"
          />
          <circle cx="31.5" cy="35" r="1.3" fill="#ffffff" />
          <circle cx="53.5" cy="35" r="1.3" fill="#ffffff" />
        </>
      )}

      {/* Eyebrows for thinking / sad */}
      {mood === 'thinking' && (
        <>
          <path d="M23 28 L34 29.5" stroke="#ede9fe" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M46 29.5 L57 26.5" stroke="#ede9fe" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {mood === 'sad' && (
        <>
          <path d="M23 30 L34 27.5" stroke="#ede9fe" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M46 27.5 L57 30" stroke="#ede9fe" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}

      {/* Mouth */}
      {mood === 'happy' && (
        <path
          d="M32 49 Q40 56 48 49"
          stroke="#ffffff"
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
      )}
      {(mood === 'excited' || mood === 'celebrate') && (
        <path
          d="M30 47 Q40 59 50 47 Z"
          fill="#ffffff"
          stroke="#4c1d95"
          strokeWidth="1.5"
        />
      )}
      {mood === 'thinking' && (
        <path
          d="M34 51 Q40 49 46 51"
          stroke="#ffffff"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      {mood === 'sad' && (
        <path
          d="M33 54 Q40 48 47 54"
          stroke="#ffffff"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      )}

      <defs>
        <linearGradient id="gizmoGrad" x1="12" y1="16" x2="68" y2="70" gradientUnits="userSpaceOnUse">
          <stop stopColor="#818cf8" />
          <stop offset="0.55" stopColor="#6366f1" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
    </svg>
  );
};
