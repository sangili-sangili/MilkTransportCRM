/**
 * Format numeric amounts into Indian Rupee (or configured currency) display strings.
 */
export function formatCurrency(amount, { currency = 'INR', locale = 'en-IN', decimals = 2 } = {}) {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return '₹0.00';

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

export function formatCompactCurrency(amount, locale = 'en-IN') {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return '₹0';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'INR',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(num);
}

export function formatLiters(liters, decimals = 1) {
  const num = Number(liters ?? 0);
  if (Number.isNaN(num)) return '0.0 L';
  return `${num.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} L`;
}
