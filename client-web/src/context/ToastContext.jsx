import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const lastShownRef = useRef({ key: '', time: 0 });

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    ({ type = 'info', title = '', message, duration = 4000 }) => {
      const msgText = String(message || '').trim();
      if (!msgText) return null;

      const dedupeKey = `${type}:${msgText}`;
      const now = Date.now();
      if (lastShownRef.current.key === dedupeKey && now - lastShownRef.current.time < 700) {
        return null;
      }
      lastShownRef.current = { key: dedupeKey, time: now };

      const id = `toast-${now}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-4), { id, type, title, message: msgText }]);

      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
      return id;
    },
    [dismiss]
  );

  useEffect(() => {
    const onGlobalToast = (event) => {
      if (event?.detail) {
        show(event.detail);
      }
    };
    window.addEventListener('api:toast', onGlobalToast);
    return () => window.removeEventListener('api:toast', onGlobalToast);
  }, [show]);

  const api = useMemo(
    () => ({
      toasts,
      show,
      dismiss,
      success: (message, title = 'Success') => show({ type: 'success', title, message }),
      error: (message, title = 'Error') => show({ type: 'error', title, message, duration: 5000 }),
      warning: (message, title = 'Warning') => show({ type: 'warning', title, message }),
      info: (message, title = 'Info') => show({ type: 'info', title, message }),
    }),
    [toasts, show, dismiss]
  );

  return <ToastContext.Provider value={api}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside a ToastProvider');
  }
  return ctx;
}
