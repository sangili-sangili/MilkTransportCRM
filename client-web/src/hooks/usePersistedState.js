import { useCallback, useEffect, useState } from 'react';

function readStoredValue(storageKey, defaultValue) {
  if (!storageKey) {
    return typeof defaultValue === 'function' ? defaultValue() : defaultValue;
  }
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw !== null) {
      return JSON.parse(raw);
    }
  } catch {
    // ignore malformed JSON
  }
  return typeof defaultValue === 'function' ? defaultValue() : defaultValue;
}

/**
 * State hook persisted in localStorage so filters survive page refreshes
 * and only reset when explicitly cleared via the returned reset helper or setter.
 */
export function usePersistedState(storageKey, defaultValue) {
  const [value, setValue] = useState(() => readStoredValue(storageKey, defaultValue));

  useEffect(() => {
    if (!storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      // ignore quota errors
    }
  }, [storageKey, value]);

  const resetValue = useCallback(() => {
    const next = typeof defaultValue === 'function' ? defaultValue() : defaultValue;
    setValue(next);
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
    }
  }, [storageKey, defaultValue]);

  return [value, setValue, resetValue];
}
