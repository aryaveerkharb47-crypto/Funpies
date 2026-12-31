/** Languages Buzo can write in. Names come from the browser, so each one appears in its own script too. */
const CODES = 'en hi bgc bn te mr ta ur gu kn ml or pa as mai sa sat ks ne sd kok doi mni brx bho af am ar az be bg bs ca ceb cs cy da de el eo es et eu fa fi fil fr fy ga gd gl ha haw he hr ht hu hy id ig is it ja jv ka kk km ko ku ky la lb lo lt lv mg mi mk mn ms mt my nb nl nn ny oc om pl ps pt pt-BR qu rm ro ru rw si sk sl sm sn so sq sr st su sv sw tg th ti tk tn tr ts tt ug uk uz vi wo xh yi yo zh-Hans zh-Hant zu';
const RTL = new Set(['ar', 'fa', 'he', 'ks', 'ps', 'sd', 'ug', 'ur', 'yi']);
// Browsers have no name for some languages, so those are written here.
const NAMES = { bgc: ['Haryanvi', 'हरियाणवी'] };
const cap = (s) => s[0].toLocaleUpperCase() + s.slice(1);
const nameIn = (code, locale) => { try { return new Intl.DisplayNames([locale], { type: 'language', fallback: 'none' }).of(code); } catch { return undefined; } };

export const languages = CODES.split(' ').map((code) => {
  const name = NAMES[code]?.[0] ?? nameIn(code, 'en') ?? code;
  return { code, name, native: NAMES[code]?.[1] ?? cap(nameIn(code, code) ?? name), rtl: RTL.has(code) };
});
export const isLanguage = (code) => languages.some((l) => l.code === code);
export const languageName = (code) => languages.find((l) => l.code === code)?.name ?? 'English';
