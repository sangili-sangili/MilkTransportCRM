import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react';
import { useDebounce, usePagination, usePersistedState, useTableSort } from '../../hooks';
import { SortableTh } from './SortableTh';

const NON_SORTABLE_KEYS = new Set(['actions', 'action', 'slip']);

export function DataTable({
  columns = [],
  data = [],
  searchable = true,
  searchPlaceholder = 'Search records...',
  pageSize = 8,
  emptyMessage = 'No matching records found.',
  onRowClick,
  toolbarRight,
  storageKey,
  onResetExtra,
  hasExtraActiveFilters = false,
  showResetButton = true,
}) {
  const resolvedKey =
    storageKey ||
    (typeof window !== 'undefined' ? `mtcrm_dt_${window.location.pathname}` : null);

  const [query, setQuery, resetQuery] = usePersistedState(
    resolvedKey ? `${resolvedKey}_query` : null,
    ''
  );
  const debouncedQuery = useDebounce(query, 200);
  const { sortConfig, requestSort, sortRows, resetSort } = useTableSort(
    null,
    'asc',
    resolvedKey ? `${resolvedKey}_sort` : null
  );

  const filteredData = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return data;
    return data.filter((row) =>
      columns.some((col) => {
        const val = typeof col.accessor === 'function' ? col.accessor(row) : row[col.key];
        return String(val ?? '').toLowerCase().includes(q);
      })
    );
  }, [data, columns, debouncedQuery]);

  const accessors = useMemo(() => {
    const map = {};
    columns.forEach((col) => {
      if (!col.key) return;
      if (typeof col.sortValue === 'function') {
        map[col.key] = col.sortValue;
      } else if (typeof col.accessor === 'function') {
        map[col.key] = col.accessor;
      }
    });
    return map;
  }, [columns]);

  const sortedData = useMemo(
    () => sortRows(filteredData, accessors),
    [filteredData, sortRows, accessors]
  );

  const {
    currentPage,
    totalPages,
    totalItems,
    paginatedItems,
    goToPage,
    hasPrev,
    hasNext,
  } = usePagination(sortedData, pageSize);

  const handleSort = (key) => {
    requestSort(key);
    goToPage(1);
  };

  const hasAnyFilter = Boolean(query.trim()) || Boolean(sortConfig.key) || hasExtraActiveFilters;

  const handleResetAll = () => {
    resetQuery();
    resetSort();
    goToPage(1);
    onResetExtra?.();
  };

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl overflow-hidden shadow-xs">
      {(searchable || toolbarRight || showResetButton) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50">
          {searchable ? (
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  goToPage(1);
                }}
                placeholder={searchPlaceholder}
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/30"
              />
            </div>
          ) : (
            <div />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {toolbarRight}
            {showResetButton && (
              <button
                type="button"
                onClick={handleResetAll}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  hasAnyFilter
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]'
                }`}
                title="Reset all table filters & sorting"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60">
              {columns.map((col) => {
                const canSort =
                  col.sortable !== undefined
                    ? col.sortable
                    : Boolean(col.key) && !NON_SORTABLE_KEYS.has(col.key);
                return (
                  <SortableTh
                    key={col.key || col.header}
                    label={col.header}
                    sortKey={col.key}
                    sortConfig={sortConfig}
                    onSort={handleSort}
                    align={col.align}
                    sortable={canSort}
                    className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                  />
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {paginatedItems.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              paginatedItems.map((row, idx) => (
                <tr
                  key={row.id || idx}
                  onClick={() => onRowClick?.(row)}
                  className={`transition-colors ${
                    onRowClick ? 'cursor-pointer hover:bg-[var(--bg-surface-muted)]/70' : 'hover:bg-[var(--bg-surface-muted)]/40'
                  }`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key || col.header}
                      className={`px-4 py-3 text-sm text-[var(--text-primary)] whitespace-nowrap ${
                        col.align === 'right' ? 'text-right' : ''
                      }`}
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalItems > 0 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
          <span>
            Showing <strong className="text-[var(--text-primary)]">{paginatedItems.length}</strong> of{' '}
            <strong className="text-[var(--text-primary)]">{totalItems}</strong> entries
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => goToPage(currentPage - 1)}
              disabled={!hasPrev}
              className="p-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40 hover:bg-[var(--bg-surface-muted)] cursor-pointer disabled:cursor-not-allowed"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-medium">
              Page {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => goToPage(currentPage + 1)}
              disabled={!hasNext}
              className="p-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40 hover:bg-[var(--bg-surface-muted)] cursor-pointer disabled:cursor-not-allowed"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
