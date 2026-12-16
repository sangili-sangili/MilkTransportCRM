import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const STYLES = {
  success: {
    wrap: 'bg-[var(--bg-surface)] border-emerald-500/40 text-[var(--text-primary)]',
    icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />,
    badge: 'text-emerald-700 dark:text-emerald-300',
  },
  error: {
    wrap: 'bg-[var(--bg-surface)] border-rose-500/45 text-[var(--text-primary)]',
    icon: <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />,
    badge: 'text-rose-700 dark:text-rose-300',
  },
  warning: {
    wrap: 'bg-[var(--bg-surface)] border-amber-500/45 text-[var(--text-primary)]',
    icon: <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />,
    badge: 'text-amber-700 dark:text-amber-300',
  },
  info: {
    wrap: 'bg-[var(--bg-surface)] border-sky-500/40 text-[var(--text-primary)]',
    icon: <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />,
    badge: 'text-sky-700 dark:text-sky-300',
  },
};

export function Toaster() {
  const { toasts, dismiss } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      aria-live="polite"
      role="region"
      aria-label="Notifications"
    >
      {toasts.map((t) => {
        const style = STYLES[t.type] || STYLES.info;
        return (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-2.5 p-3.5 rounded-2xl border shadow-lg backdrop-blur-sm ${style.wrap}`}
          >
            {style.icon}
            <div className="flex-1 min-w-0 text-xs">
              {t.title && <div className={`font-bold ${style.badge}`}>{t.title}</div>}
              <div className="text-[var(--text-secondary)] mt-0.5 break-words">{t.message}</div>
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer shrink-0"
              aria-label="Close notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
