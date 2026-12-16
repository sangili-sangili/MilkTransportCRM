import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export function SortableTh({
  label,
  sortKey,
  sortConfig,
  onSort,
  align = 'left',
  sortable = true,
  className = '',
  children,
}) {
  const isSorted = sortable && sortKey && sortConfig?.key === sortKey;
  const direction = isSorted ? sortConfig.direction : null;

  const Icon =
    direction === 'asc' ? ArrowUp : direction === 'desc' ? ArrowDown : ArrowUpDown;

  return (
    <th
      className={`${align === 'right' ? 'text-right' : 'text-left'} whitespace-nowrap ${className}`}
    >
      {sortable && sortKey ? (
        <button
          type="button"
          onClick={() => onSort(sortKey)}
          className={`inline-flex items-center gap-1 group cursor-pointer select-none transition-colors hover:text-[var(--text-primary)] ${
            align === 'right' ? 'justify-end' : ''
          } ${isSorted ? 'text-[var(--accent-primary)] font-bold' : ''}`}
          title={`Sort by ${typeof label === 'string' ? label : sortKey}`}
        >
          {children || <span>{label}</span>}
          <Icon
            className={`w-3 h-3 shrink-0 transition-opacity ${
              isSorted ? 'opacity-100 text-[var(--accent-primary)]' : 'opacity-45 group-hover:opacity-90'
            }`}
          />
        </button>
      ) : (
        children || <span>{label}</span>
      )}
    </th>
  );
}
