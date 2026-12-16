/**
 * Utilities for 15-day (bi-monthly) and 30-day (monthly) dairy settlement cycles.
 */

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISODate() {
  return toISODate(new Date());
}

export function formatDateShort(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return String(dateInput);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Returns the active settlement cycle window for a given date and cycleType ('15_DAY' | '30_DAY').
 */
export function getSettlementCycleWindow(referenceDate = new Date(), cycleType = '15_DAY') {
  const d = new Date(referenceDate);
  const year = d.getFullYear();
  const month = d.getMonth();
  const day = d.getDate();

  if (cycleType === '30_DAY') {
    const start = new Date(year, month, 1);
    const end = new Date(year, month + 1, 0);
    return {
      cycleType: '30_DAY',
      label: `${start.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })} (Full Month)`,
      startDate: toISODate(start),
      endDate: toISODate(end),
      daysCount: end.getDate(),
    };
  }

  // Default 15-day cycle: 1-15 and 16-end of month
  if (day <= 15) {
    const start = new Date(year, month, 1);
    const end = new Date(year, month, 15);
    return {
      cycleType: '15_DAY',
      label: `01–15 ${start.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}`,
      startDate: toISODate(start),
      endDate: toISODate(end),
      daysCount: 15,
    };
  }

  const start = new Date(year, month, 16);
  const end = new Date(year, month + 1, 0);
  return {
    cycleType: '15_DAY',
    label: `16–${end.getDate()} ${start.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}`,
    startDate: toISODate(start),
    endDate: toISODate(end),
    daysCount: end.getDate() - 15,
  };
}

/**
 * Generates the last N settlement cycles for dropdown selectors.
 */
export function getRecentCycles(cycleType = '15_DAY', count = 6, fromDate = new Date()) {
  const cycles = [];
  const cursor = new Date(fromDate);

  for (let i = 0; i < count; i += 1) {
    const windowObj = getSettlementCycleWindow(cursor, cycleType);
    cycles.push(windowObj);

    const start = new Date(windowObj.startDate);
    start.setDate(start.getDate() - 1);
    cursor.setTime(start.getTime());
  }

  return cycles;
}
