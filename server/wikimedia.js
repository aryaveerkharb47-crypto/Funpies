/** Finds freely licensed food photos through Wikipedia, with their credits. Two requests for any number of titles up to 50. */
const HEADERS = { 'User-Agent': 'recipe-website/1.0', Accept: 'application/json' };

const getJson = async (host, params) => {
  const url = `https://${host}/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', formatversion: 2, ...params })}`;
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`photo lookup ${res.status}`);
  return (await res.json()).query ?? {};
};
const plain = (html = '') => html.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();
const spaced = (s) => s.replace(/_/g, ' ');

export async function lookupMany(titles) {
  const { pages = [], redirects = [], normalized = [] } = await getJson('en.wikipedia.org', {
    titles: titles.join('|'), redirects: 1, prop: 'pageimages', piprop: 'name|thumbnail', pilimit: 50, pithumbsize: 960,
  });
  const follow = (t) => { for (const list of [normalized, redirects]) t = list.find((r) => r.from === t)?.to ?? t; return t; };
  const usable = pages.filter((p) => p.thumbnail && !/\.(svg|gif)$/i.test(p.pageimage));
  if (!usable.length) return new Map();
  const files = (await getJson('commons.wikimedia.org', {
    titles: usable.map((p) => `File:${p.pageimage}`).join('|'), prop: 'imageinfo', iiprop: 'extmetadata|url', iiextmetadatafilter: 'Artist|LicenseShortName',
  })).pages ?? [];

  const result = new Map();
  for (const title of titles) {
    const page = usable.find((p) => p.title === follow(title));
    const info = page && files.find((f) => spaced(f.title) === spaced(`File:${page.pageimage}`))?.imageinfo?.[0];
    if (!info) continue; // no photo, or not on Commons and so not certainly free to use
    result.set(title, {
      url: page.thumbnail.source.split('?')[0], link: info.descriptionurl,
      credit: `${plain(info.extmetadata?.Artist?.value).slice(0, 60) || 'Unknown'}, ${plain(info.extmetadata?.LicenseShortName?.value) || 'Wikimedia Commons'}`,
    });
  }
  return result;
}
