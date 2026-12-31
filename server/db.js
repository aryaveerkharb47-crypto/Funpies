import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { FoodSchema } from './schemas.js';
import { kitchenRecipes } from './data/recipes.js';

const dir = process.env.DATA_DIR || 'data';
mkdirSync(dir, { recursive: true });
export const db = new DatabaseSync(`${dir}/funpies.db`);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, name TEXT, created_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS recipes (
    id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, source TEXT NOT NULL,
    kind TEXT NOT NULL, name TEXT NOT NULL, data TEXT NOT NULL, photo TEXT,
    cache_key TEXT UNIQUE NOT NULL, created_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS likes (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    PRIMARY KEY (recipe_id, user_id));
  CREATE TABLE IF NOT EXISTS saves (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, recipe_id));
  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY, recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT NOT NULL, created_at INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS comments_by_recipe ON comments(recipe_id, created_at);
  CREATE TABLE IF NOT EXISTS plans (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    data TEXT NOT NULL, created_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS chats (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    turns TEXT NOT NULL, updated_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS photos (
    title TEXT PRIMARY KEY, data TEXT, fetched_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS ai_usage (day TEXT PRIMARY KEY, count INTEGER NOT NULL);
`);

// Personalised recipes stay off the public recipe list. Added after the first release, so older databases get the column here.
if (!db.prepare("SELECT 1 FROM pragma_table_info('recipes') WHERE name = 'listed'").get()) db.exec('ALTER TABLE recipes ADD COLUMN listed INTEGER NOT NULL DEFAULT 1');

/** Prepared statements are cached so each query is only compiled once. */
const cache = new Map();
export const q = (sql) => {
  if (!cache.has(sql)) cache.set(sql, db.prepare(sql));
  return cache.get(sql);
};

export const slugify = (s) =>
  s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'food';

export const normalise = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');

export function insertRecipe({ source, food, photo = null, cacheKey, listed = true }) {
  let slug = slugify(food.name);
  if (q('SELECT 1 FROM recipes WHERE slug = ?').get(slug)) slug += '-' + randomUUID().slice(0, 6);
  q(`INSERT INTO recipes (slug, source, kind, name, data, photo, cache_key, created_at, listed)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(cache_key) DO NOTHING`)
    .run(slug, source, food.kind, food.name, JSON.stringify(food), photo && JSON.stringify(photo), cacheKey, Date.now(), listed ? 1 : 0);
  return q('SELECT slug FROM recipes WHERE cache_key = ?').get(cacheKey).slug;
}

// Starter library. Each entry goes through the same schema as AI output.
for (const { photo, ...food } of kitchenRecipes) {
  const cacheKey = `kitchen:${normalise(food.name)}`;
  if (!q('SELECT 1 FROM recipes WHERE cache_key = ?').get(cacheKey))
    insertRecipe({ source: 'kitchen', food: FoodSchema.parse(food), photo, cacheKey });
}

/** Moves a guest's likes, saves, comments, plans and chat into the account they just logged in to. */
export function adoptGuest(guestId, accountId) {
  if (guestId === accountId) return;
  db.exec('BEGIN');
  try {
    for (const t of ['likes', 'saves', 'comments', 'plans', 'chats']) db.prepare(`UPDATE OR IGNORE ${t} SET user_id = ? WHERE user_id = ?`).run(accountId, guestId);
    db.prepare('DELETE FROM users WHERE id = ?').run(guestId);
    db.exec('COMMIT');
  } catch (err) { db.exec('ROLLBACK'); throw err; }
}
