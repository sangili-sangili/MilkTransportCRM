import React from 'react';

const TONE_CLASSES = {
  success: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  warning: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/25',
  danger: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25',
  info: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25',
  pasture: 'bg-[var(--color-pasture-100)] text-[var(--color-pasture-700)] dark:bg-[var(--color-pasture-900)]/60 dark:text-[var(--color-pasture-200)] border-[var(--color-pasture-300)]/40',
  neutral: 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
};

export function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium rounded-full border ${
        TONE_CLASSES[tone] || TONE_CLASSES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}
