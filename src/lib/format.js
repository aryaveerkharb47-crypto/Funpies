const FRACTIONS = [[.25, '¼'], [.33, '⅓'], [.5, '½'], [.67, '⅔'], [.75, '¾']];

/** 1.5 becomes "1½". Large amounts are rounded to sensible kitchen numbers. */
export function amount(n) {
  if (n == null) return '';
  if (n >= 100) return String(Math.round(n / 5) * 5);
  if (n >= 10) return String(Math.round(n));
  const whole = Math.floor(n), rest = n - whole;
  if (rest < .08) return String(whole || +n.toFixed(2));
  if (rest > .92) return String(whole + 1);
  const mark = FRACTIONS.reduce((a, b) => (Math.abs(b[0] - rest) < Math.abs(a[0] - rest) ? b : a))[1];
  return (whole || '') + mark;
}
export const minutes = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
export const rupees = (paise) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(paise / 100);
export const day = (t) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(t));
export const isRtl = (text) => /^[^A-Za-z]*[\u0590-\u08FF]/.test(text ?? '');
export const ago = (t) => {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'Just now';
  for (const [unit, size] of [['day', 86400], ['hour', 3600], ['minute', 60]])
    if (s >= size) return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(-Math.floor(s / size), unit);
};
/** Asks the photo host for a suitable size. Wikimedia only offers fixed widths. */
export const sized = (url, width) => {
  if (url?.startsWith('https://images.unsplash.com')) return `${url}?w=${width}&q=70&auto=format&fit=crop`;
  return width <= 640 ? url?.replace('/960px-', '/500px-') : url;
};
/** Lower case for use inside a sentence, keeping names such as "vitamin C". */
export const inline = (label) => label[0].toLowerCase() + label.slice(1);
export const generateLink = (q, extra = {}) => `/generate?${new URLSearchParams({ q, ...extra })}`;
/** Loose word match used by the on-page search boxes. */
export const matches = (text, query) => query.toLowerCase().split(/\s+/).filter(Boolean).every((w) => text.toLowerCase().includes(w.replace(/s$/, '')));
