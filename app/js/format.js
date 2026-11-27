// HearthLedger formatting helpers — money, dates, percents, safe HTML.
// All display text is produced here so currency and date rules live in
// one place. No network, no locale surprises: plain, explicit formats.

const CURRENCY_SYMBOLS = { USD: '$', EUR: '€', GBP: '£' };

function currencySymbol(settings) {
  return CURRENCY_SYMBOLS[settings.currency] || '$';
}

// $1,234.56 — always two decimals, thousands separated.
function money(amount, settings) {
  const symbol = currencySymbol(settings);
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  const whole = Math.floor(abs).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const cents = Math.round((abs - Math.floor(abs)) * 100).toString().padStart(2, '0');
  return sign + symbol + whole + '.' + cents;
}

// $1.2k — compact form for chart labels.
function moneyShort(amount, settings) {
  const symbol = currencySymbol(settings);
  const abs = Math.abs(amount);
  if (abs >= 1000) return symbol + (amount / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
  return symbol + String(Math.round(amount));
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// '2026-11' -> 'November 2026'
function monthLabel(ym) {
  const parts = ym.split('-');
  return MONTH_NAMES[Number(parts[1]) - 1] + ' ' + parts[0];
}

// '2026-11' -> 'Nov 26'
function monthShort(ym) {
  return MONTH_SHORT[Number(ym.split('-')[1]) - 1] + ' ' + ym.split('-')[0].slice(2);
}

// '2026-11' -> 'Nov' (bare month name, for navigation buttons)
function monthNameShort(ym) {
  return MONTH_SHORT[Number(ym.split('-')[1]) - 1];
}

// '2026-11-04' -> 'Nov 4, 2026'
function dateLabel(iso) {
  const parts = iso.split('-');
  return MONTH_SHORT[Number(parts[1]) - 1] + ' ' + Number(parts[2]) + ', ' + parts[0];
}

function pct(value, decimals) {
  return (value * 100).toFixed(decimals === undefined ? 0 : decimals) + '%';
}

// Escape text before it is interpolated into HTML.
function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
