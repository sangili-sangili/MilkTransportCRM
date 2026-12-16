import { useMemo, useState } from 'react';

export function usePagination(items = [], initialPageSize = 8) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, safePage, pageSize]);

  const goToPage = (page) => {
    const target = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(target);
  };

  return {
    currentPage: safePage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
    goToPage,
    hasPrev: safePage > 1,
    hasNext: safePage < totalPages,
  };
}
