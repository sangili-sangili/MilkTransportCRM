import React from 'react';

export function MorningPastureBanner({ className = '' }) {
  return (
    <svg
      viewBox="0 0 800 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="skyWash" x1="0" y1="0" x2="800" y2="180" gradientUnits="userSpaceOnUse">
          <stop stopColor="#26532D" />
          <stop offset="0.6" stopColor="#2F6937" />
          <stop offset="1" stopColor="#42834A" />
        </linearGradient>
        <radialGradient id="sunGlow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(680 48) rotate(90) scale(75)">
          <stop stopColor="#F8DE7E" stopOpacity="0.45" />
          <stop offset="1" stopColor="#F8DE7E" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="180" fill="url(#skyWash)" />
      <circle cx="680" cy="48" r="75" fill="url(#sunGlow)" />
      <circle cx="680" cy="48" r="22" fill="#FBE599" opacity="0.85" />
      <path
        d="M0 132C120 96 240 112 360 128C480 144 620 100 800 122V180H0V132Z"
        fill="#1B3720"
        opacity="0.45"
      />
      <path
        d="M0 150C170 125 320 154 500 138C640 125 730 145 800 140V180H0V150Z"
        fill="#1B3720"
        opacity="0.7"
      />
    </svg>
  );
}

export function LeafWatermark({ className = 'w-24 h-24 opacity-10' }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <path
        d="M84 16C48 18 22 42 18 78C54 74 78 50 84 16Z"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M18 78C36 60 54 42 84 16" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M40 56H60M50 46V66" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
    </svg>
  );
}

export function KpiLeafArt({ className = 'w-16 h-16' }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      <path d="M66 14C38 16 18 35 15 64C44 61 62 42 66 14Z" fill="#52B788" fillOpacity="0.42" />
      <path d="M15 64C30 49 46 33 66 14" stroke="#2D6A4F" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.55" />
      <path d="M35 45L48 44M42 36L54 35" stroke="#2D6A4F" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.4" />
    </svg>
  );
}

export function KpiMilkCanArt({ className = 'w-16 h-16' }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      <rect x="26" y="24" width="28" height="40" rx="5" fill="#2D6A4F" fillOpacity="0.16" stroke="#2D6A4F" strokeOpacity="0.35" strokeWidth="2" />
      <path d="M30 24L33 15H47L50 24" stroke="#2D6A4F" strokeOpacity="0.4" strokeWidth="2" />
      <rect x="31" y="12" width="18" height="4" rx="2" fill="#2D6A4F" fillOpacity="0.35" />
      <circle cx="52" cy="56" r="8" fill="#52B788" fillOpacity="0.85" />
      <path d="M48.5 56L51 58.5L55.5 53.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function KpiFeedWedgeArt({ className = 'w-16 h-16' }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      <path d="M16 42L56 20L64 36V58H16V42Z" fill="#D97736" fillOpacity="0.24" stroke="#D97736" strokeOpacity="0.45" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="34" cy="48" r="3" fill="#D97736" fillOpacity="0.45" />
      <circle cx="48" cy="44" r="4" fill="#D97736" fillOpacity="0.35" />
      <circle cx="54" cy="52" r="2.5" fill="#D97736" fillOpacity="0.45" />
    </svg>
  );
}

export function KpiCowArt({ className = 'w-16 h-16' }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      <path
        d="M20 42C20 34 26 30 34 30H54C60 30 64 34 65 40L69 38L68 46L63 48V62H57V50H35V62H29V49C24 48 20 46 20 42Z"
        fill="#2D6A4F"
        fillOpacity="0.22"
        stroke="#2D6A4F"
        strokeOpacity="0.4"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="42" cy="39" r="3.5" fill="#2D6A4F" fillOpacity="0.35" />
      <circle cx="52" cy="42" r="2.5" fill="#2D6A4F" fillOpacity="0.35" />
    </svg>
  );
}

export function KpiInflowArt({ className = 'w-16 h-16' }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      <circle cx="48" cy="36" r="24" fill="#52B788" fillOpacity="0.14" />
      <path d="M24 44L38 30L46 37L62 20" stroke="#2D6A4F" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M53 20H62V29" stroke="#2D6A4F" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22 54H54C57 54 60 56 60 59H28C24 59 22 57 22 54Z" fill="#52B788" fillOpacity="0.55" />
    </svg>
  );
}

export function KpiOutflowArt({ className = 'w-16 h-16' }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      <circle cx="48" cy="36" r="24" fill="#D97736" fillOpacity="0.12" />
      <rect x="34" y="22" width="22" height="34" rx="4" fill="#D97736" fillOpacity="0.22" stroke="#D97736" strokeOpacity="0.5" strokeWidth="2" />
      <path d="M36 22L41 14H49L54 22" stroke="#D97736" strokeOpacity="0.5" strokeWidth="2" />
      <circle cx="54" cy="48" r="8" fill="#D97736" fillOpacity="0.9" />
      <path d="M54 44V52M50.5 48.5L54 52L57.5 48.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function KpiCashArt({ className = 'w-16 h-16' }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      <path d="M22 26L46 14" stroke="#52B788" strokeOpacity="0.35" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="24" y="34" width="38" height="22" rx="4" transform="rotate(-8 24 34)" fill="#52B788" fillOpacity="0.25" stroke="#2D6A4F" strokeOpacity="0.45" strokeWidth="2" />
      <rect x="28" y="38" width="38" height="22" rx="4" fill="#52B788" fillOpacity="0.45" stroke="#2D6A4F" strokeOpacity="0.55" strokeWidth="2" />
      <circle cx="47" cy="49" r="5" fill="#FBF8F1" fillOpacity="0.85" />
    </svg>
  );
}

export function KpiFeedSackArt({ className = 'w-16 h-16' }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      <circle cx="46" cy="40" r="24" fill="#D97736" fillOpacity="0.12" />
      <path d="M32 24C32 21 36 18 44 18C52 18 56 21 56 24L53 29H35L32 24Z" fill="#D97736" fillOpacity="0.35" />
      <path d="M35 29H53L59 54C60 59 56 62 44 62C32 62 28 59 29 54L35 29Z" fill="#E8C99B" fillOpacity="0.7" stroke="#A86F1C" strokeOpacity="0.5" strokeWidth="2" />
      <path d="M40 44C42 40 46 40 48 44C46 48 42 48 40 44Z" fill="#52B788" fillOpacity="0.75" />
    </svg>
  );
}
