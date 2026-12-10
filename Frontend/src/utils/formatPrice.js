export function formatUsd(amount, forceDecimals) {
  const hasCents = Math.abs(amount * 100 - Math.round(amount) * 100) > 0.001;
  return '$' + (forceDecimals || hasCents ? amount.toFixed(2) : String(Math.round(amount)));
}

export function formatKhr(amount, rate) {
  return '៛' + (Math.round((amount * rate) / 100) * 100).toLocaleString('en-US');
}

export function formatPrice(amount, currency, rate, forceDecimals) {
  return currency === 'KHR' ? formatKhr(amount, rate) : formatUsd(amount, forceDecimals);
}
