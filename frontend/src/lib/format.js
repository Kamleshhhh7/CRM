export function makeMoney({ currencyCode = 'INR', currencySymbol = '₹' } = {}) {
  const fmt = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (n) => `${currencySymbol}${fmt.format(Number(n ?? 0))}`;
}

export const money = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(Number(n ?? 0));

export const num = (n) => new Intl.NumberFormat('en-IN').format(Number(n ?? 0));
