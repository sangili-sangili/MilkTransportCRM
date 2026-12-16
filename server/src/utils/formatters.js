const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function toNumber(val, fallback = 0) {
  if (val === null || val === undefined || val === '') return fallback;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function roundMoney(val) {
  return Math.round((toNumber(val, 0) + Number.EPSILON) * 100) / 100;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function getDayShort(dateStr) {
  const dt = new Date(`${String(dateStr).slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(dt.getTime()) ? '' : DAY_NAMES[dt.getUTCDay()];
}

function formatMonthLabel(monthKey) {
  const [year, month] = String(monthKey || '').split('-');
  const idx = Number(month) - 1;
  if (!year || idx < 0 || idx > 11) return monthKey || '';
  return `${MONTH_NAMES[idx]} ${year}`;
}

function getInitials(name = '') {
  return String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'MT';
}

function enumLabel(value, mapping, fallback = '') {
  return mapping[value] || fallback || value;
}

module.exports = {
  toNumber,
  roundMoney,
  todayISO,
  getDayShort,
  formatMonthLabel,
  getInitials,
  enumLabel,
};
