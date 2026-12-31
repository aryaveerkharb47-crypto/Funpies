import { getPhotos, putPhotos } from './store.js';
import { lookupMany } from './wikimedia.js';

/** Photos for several foods, by title. Each title is looked up once a month at most. */
export async function findPhotos(titles) {
  const wanted = [...new Set(titles.filter(Boolean))];
  if (!wanted.length) return new Map();
  // A photo is a nice extra: if anything here fails, the recipe goes on without one.
  const known = new Map((await getPhotos(wanted).catch(() => [])).map((p) => [p.title, p]));
  const photos = new Map(wanted.map((t) => [t, known.get(t)?.photo ?? null])), missing = wanted.filter((t) => !known.get(t)?.fresh);
  if (missing.length) {
    try {
      const found = await lookupMany(missing);
      for (const t of missing) photos.set(t, found.get(t) ?? null);
      await putPhotos(missing.map((title) => ({ title, photo: photos.get(title) })));
    } catch { /* Wikipedia is busy or offline: use what we have and try again next time */ }
  }
  return photos;
}

export const findPhoto = async (title) => (title ? (await findPhotos([title])).get(title) : null);
