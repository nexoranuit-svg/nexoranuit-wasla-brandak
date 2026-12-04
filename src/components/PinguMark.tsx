/** Pingu, the KPS mascot, as a small inline SVG (same drawing as in the game). */
export function PinguMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 50 60" aria-hidden className={className ?? 'size-7'}>
      <ellipse cx="17" cy="55" rx="7" ry="3" fill="#ff9f1c" />
      <ellipse cx="33" cy="55" rx="7" ry="3" fill="#ff9f1c" />
      <path d="M25 6c11 0 17 10 17 25 0 15-7 24-17 24S8 46 8 31C8 16 14 6 25 6z" fill="#1d2a44" />
      <path d="M25 18c7 0 11 7 11 16 0 10-5 17-11 17s-11-7-11-17c0-9 4-16 11-16z" fill="#fff" />
      <path d="M9 27c-5 4-6 11-4 15 3-3 5-7 6-11z" fill="#1d2a44" />
      <path d="M41 27c5 4 6 11 4 15-3-3-5-7-6-11z" fill="#1d2a44" />
      <circle cx="19.5" cy="17" r="4.2" fill="#fff" />
      <circle cx="30.5" cy="17" r="4.2" fill="#fff" />
      <circle cx="20.3" cy="17.6" r="2" fill="#1d2a44" />
      <circle cx="29.7" cy="17.6" r="2" fill="#1d2a44" />
      <path d="M21 22.5h8l-4 4.5z" fill="#ff9f1c" />
      <path d="M12 29c8 3 18 3 26 0v4c-8 3-18 3-26 0z" fill="#e63946" />
      <path d="M33 31l5 9-4 1-3-8z" fill="#e63946" />
    </svg>
  );
}
