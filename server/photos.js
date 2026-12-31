import { q } from './db.js';
import { lookupMany } from './wikimedia.js';

const MONTH = 30 * 24 * 3600_000;

const stored = (title) => {
  const row = q('SELECT data, fetched_at FROM photos WHERE title = ?').get(title);
  return row && { photo: JSON.parse(row.data), fresh: Date.now() - row.fetched_at < MONTH };
};

/** Photos for several foods, by title. Each title is looked up once a month at most. */
export async function findPhotos(titles) {
  const wanted = [...new Set(titles.filter(Boolean))], missing = wanted.filter((t) => !stored(t)?.fresh);
  if (missing.length) {
    try {
      const found = await lookupMany(missing);
      for (const t of missing) q('INSERT OR REPLACE INTO photos VALUES (?, ?, ?)').run(t, JSON.stringify(found.get(t) ?? null), Date.now());
    } catch { /* Wikipedia is busy or offline: use what we have and try again next time */ }
  }
  return new Map(wanted.map((t) => [t, stored(t)?.photo ?? null]));
}

export const findPhoto = async (title) => (title ? (await findPhotos([title])).get(title) : null);
