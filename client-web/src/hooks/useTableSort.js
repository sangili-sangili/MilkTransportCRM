import { useCallback, useEffect, useState } from 'react';

function compareValues(a, b) {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;

  const numA = typeof a === 'number' ? a : Number(a);
  const numB = typeof b === 'number' ? b : Number(b);
  if (!Number.isNaN(numA) && !Number.isNaN(numB) && a !== '' && b !== '') {
    return numA - numB;
  }

  return String(a).localeCompare(String(b), undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

function readInitialSort(storageKey, initialKey, initialDirection) {
  if (storageKey) {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && 'key' in parsed && 'direction' in parsed) {
          return parsed;
        }
      }
    } catch {
      // ignore invalid JSON
    }
  }
  return {
    key: initialKey,
    direction: initialKey ? initialDirection : null,
  };
}

/**
 * Reusable 3-state table sorting hook (asc -> desc -> none) with optional localStorage persistence.
 */
export function useTableSort(initialKey = null, initialDirection = 'asc', storageKey = null) {
  const [sortConfig, setSortConfig] = useState(() =>
    readInitialSort(storageKey, initialKey, initialDirection)
  );

  useEffect(() => {
    if (!storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(sortConfig));
    } catch {
      // ignore quota errors
    }
  }, [storageKey, sortConfig]);

  const requestSort = useCallback((key) => {
    setSortConfig((prev) => {
      if (prev.key !== key) {
        return { key, direction: 'asc' };
      }
      if (prev.direction === 'asc') {
        return { key, direction: 'desc' };
      }
      return { key: null, direction: null };
    });
  }, []);

  const sortRows = useCallback(
    (rows = [], valueAccessors = {}) => {
      if (!sortConfig.key || !sortConfig.direction) return rows;
      const accessor = valueAccessors[sortConfig.key];
      const multiplier = sortConfig.direction === 'asc' ? 1 : -1;

      return [...rows].sort((rowA, rowB) => {
        const valA = typeof accessor === 'function' ? accessor(rowA) : rowA[sortConfig.key];
        const valB = typeof accessor === 'function' ? accessor(rowB) : rowB[sortConfig.key];
        return compareValues(valA, valB) * multiplier;
      });
    },
    [sortConfig]
  );

  const resetSort = useCallback(() => {
    const next = { key: null, direction: null };
    setSortConfig(next);
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
    }
  }, [storageKey]);

  return { sortConfig, requestSort, sortRows, resetSort };
}
