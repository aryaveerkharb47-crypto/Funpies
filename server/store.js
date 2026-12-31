import { createHash } from 'node:crypto';
import { accountsOn, HttpError, rpc } from './accounts.js';
import { slugify, starters } from './starters.js';

/*
 * Recipes, likes, comments, saves, meal plans, chats and limits, kept in Supabase.
 * The matching database functions are in supabase/migrations/0002_recipes_and_social.sql.
 * Without Supabase the site is a read-only preview of the starter recipes.
 */
const nothing = { likes: 0, comments: 0, liked: false, saved: false };
const flat = ({ social, ...rest }) => ({ ...rest, ...social });
const starterCard = ({ slug, photo, food: f }) => ({
  slug, source: 'kitchen', kind: f.kind, name: f.name, photo, createdAt: 0, ...nothing, tagline: f.tagline, cuisine: f.cuisine, difficulty: f.difficulty, diets: f.diets,
  minutes: f.prepMinutes + f.cookMinutes, calories: f.nutrition.calories, protein: f.nutrition.protein,
});
const missing = () => new HttpError(404, 'not_found', 'We could not find that recipe.');
const found = (value) => { if (value == null) throw missing(); return value; };

export async function listRecipes(user) { return accountsOn ? (await rpc('list_recipes', { p_user: user ?? null })).map(flat) : starters.map(starterCard); }
export async function getRecipe(slug, user) {
  if (accountsOn) { const r = await rpc('get_recipe', { p_slug: slug, p_user: user ?? null }); return r && flat(r); }
  const s = starters.find((x) => x.slug === slug);
  return s ? { slug, source: 'kitchen', photo: s.photo, food: s.food, ...nothing } : null;
}
export const listSaved = async (user) => (await rpc('list_saved', { p_user: user })).map(flat);
export const findRecipe = (keys) => rpc('find_recipe', { p_keys: keys });
export const saveRecipe = ({ food, photo, key, listed }) => rpc('save_recipe', { p_slug: slugify(food.name), p_source: 'ai', p_food: food, p_photo: photo ?? null, p_key: key, p_listed: listed });

export const toggle = async (slug, user, what) => found(await rpc('toggle_recipe', { p_slug: slug, p_user: user, p_what: what }));
export const listComments = async (slug, user) => (accountsOn ? found(await rpc('list_comments', { p_slug: slug, p_user: user ?? null })) : { me: '', comments: [] });
export async function addComment(slug, user, { name, body }) {
  const c = found(await rpc('add_comment', { p_slug: slug, p_user: user, p_name: name, p_body: body }));
  if (c.refused) throw new HttpError(403, 'suspended', 'This account is paused. Please contact support.');
  return c;
}
export const deleteComment = (id, user) => rpc('delete_comment', { p_id: id, p_user: user });

export const savePlan = async (user, data) => ({ id: await rpc('save_meal_plan', { p_user: user, p_data: data }), ...data });
export const listPlans = async (user) => (await rpc('list_meal_plans', { p_user: user })).map(({ data, ...p }) => ({ ...p, ...data }));
export const deletePlan = (id, user) => rpc('delete_meal_plan', { p_id: id, p_user: user });

export const readChat = (user) => rpc('read_chat', { p_user: user });
export const writeChat = (user, turns) => rpc('write_chat', { p_user: user, p_turns: turns });
export const clearChat = (user) => rpc('clear_chat', { p_user: user });

export const getPhotos = (titles) => rpc('get_photos', { p_titles: titles });
export const putPhotos = (rows) => rpc('put_photos', { p_rows: rows });

/** Counts a try against a limit that every copy of the server shares. Keys are scrambled, so addresses are never stored. */
export const allow = (key, max, seconds) => rpc('allow_hit', { p_key: createHash('sha256').update(`${process.env.SUPABASE_SECRET_KEY}|${key}`).digest('base64url'), p_max: max, p_seconds: seconds });
export const takeDaily = (day, max) => rpc('take_daily', { p_day: day, p_max: max });

export const startJob = (user, key) => rpc('start_ai_job', { p_user: user, p_key: createHash('sha256').update(key).digest('base64url') });
export const finishJob = (id, outcome) => rpc('finish_ai_job', { p_id: id, ...(outcome.error ? { p_error: outcome.error } : { p_result: outcome.result }) });
export const readJob = (id) => rpc('read_ai_job', { p_id: id });
