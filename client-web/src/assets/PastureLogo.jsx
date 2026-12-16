import React from 'react';

export function PastureLogo({ className = 'w-9 h-9', showText = false, lightText = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="MilkTransportCRM Logo"
      >
        <rect width="48" height="48" rx="14" fill="url(#pastureGrad)" />
        {/* Rolling morning hills */}
        <path
          d="M4 33C11 26 20 26 27 31C33 35 40 34 44 30V41C44 42.6569 42.6569 44 41 44H7C5.34315 44 4 42.6569 4 41V33Z"
          fill="#26532D"
          opacity="0.7"
        />
        <path
          d="M4 37C12 31 24 31 32 36C37 39 41 38 44 36V41C44 42.6569 42.6569 44 41 44H7C5.34315 44 4 42.6569 4 41V37Z"
          fill="#1B3720"
        />
        {/* Rising sun */}
        <circle cx="34" cy="14" r="5" fill="#F6D365" />
        {/* Milk drop / Leaf emblem */}
        <path
          d="M21 10C21 10 13 19.5 13 24.5C13 28.9183 16.5817 32.5 21 32.5C25.4183 32.5 29 28.9183 29 24.5C29 19.5 21 10 21 10Z"
          fill="#FDFCF7"
        />
        <path
          d="M21 15.5C19 19.5 18 22.5 19.5 26.5C20.2 28.3 22 29 23.5 28.2"
          stroke="#42834A"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <defs>
          <linearGradient id="pastureGrad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop stopColor="#42834A" />
            <stop offset="1" stopColor="#26532D" />
          </linearGradient>
        </defs>
      </svg>
      {showText && (
        <div className="leading-tight">
          <div className={`font-bold text-base tracking-tight ${lightText ? 'text-white' : 'text-[var(--text-primary)]'}`}>
            MilkTransport
            <span className={lightText ? 'text-[#9bc59f]' : 'text-[var(--accent-primary)]'}>CRM</span>
          </div>
          <div className={`text-[10px] font-medium uppercase tracking-wider ${lightText ? 'text-[#9bc59f]/80' : 'text-[var(--text-muted)]'}`}>
            Pasture to Dairy
          </div>
        </div>
      )}
    </div>
  );
}
