const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  return Number.isInteger(num)
    ? inrWholeFormatter.format(num)
    : inrDecimalFormatter.format(num);
}

export function getDiscountPercent(price, originalPrice) {
  const p = Number(price);
  const orig = Number(originalPrice);
  if (!Number.isFinite(p) || !Number.isFinite(orig) || orig <= p || orig <= 0) {
    return 0;
  }
  return Math.round(((orig - p) / orig) * 100);
}
