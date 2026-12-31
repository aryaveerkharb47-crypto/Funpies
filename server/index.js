import express from 'express';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { adoptGuest, db, q, insertRecipe, normalise } from './db.js';
import { accountsOn, attachAccount, getPlans, HttpError, overview, publicAuthConfig, requireAccount, rpc } from './accounts.js';
import { admin } from './admin.js';
import { billing, catchUp, paymentsOn, razorpayWebhook } from './billing.js';
import { collections, findDish } from './data/collections.js';
import { DEFAULT_PLANS, PERSONAL, rankOf } from '../shared/plans.js';
import { aiReady, AiError, generateChat, generateFood, generatePlan } from './ai.js';
import { findPhoto, findPhotos } from './photos.js';
import { ChatRequest, CommentRequest, FoodRequest, PlanRequest, PlanSave, ProfileRequest } from './schemas.js';

const PROD = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 5173;
const DAILY = Number(process.env.AI_DAILY_LIMIT) || 200;
const HOURLY = Number(process.env.AI_HOURLY_PER_VISITOR) || 20;
const CHAT_DAILY = Number(process.env.CHAT_DAILY_LIMIT) || 600;
const CHAT_HOURLY = Number(process.env.CHAT_HOURLY_PER_VISITOR) || 40;

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', 1);
app.use((_, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
  next();
});
app.post('/api/webhooks/razorpay', ...razorpayWebhook); // needs the untouched body, so it comes first
app.use('/api', express.json({ limit: '40kb' }), attachAccount);

/* ---------- visitors: their account when logged in, otherwise a private random cookie ---------- */

const accountUser = (id) => {
  q('INSERT OR IGNORE INTO users VALUES (?, NULL, ?)').run(id, Date.now());
  return q('SELECT id, name FROM users WHERE id = ?').get(id);
};
const readUser = (req) => (req.account ? accountUser(req.account.id) : readGuest(req));
const readGuest = (req) => {
  const id = /(?:^|; )fp_uid=([0-9a-f-]{36})/.exec(req.headers.cookie ?? '')?.[1];
  return (id && q('SELECT id, name FROM users WHERE id = ?').get(id)) || null;
};
const ensureUser = (req, res) => {
  const known = readUser(req);
  if (known) return known;
  const id = randomUUID();
  q('INSERT INTO users VALUES (?, NULL, ?)').run(id, Date.now());
  res.cookie('fp_uid', id, { httpOnly: true, sameSite: 'lax', secure: PROD && req.secure, maxAge: 400 * 864e5, path: '/' });
  return { id, name: null };
};

/* ---------- small in-memory rate limiter ---------- */

const hits = new Map();
const limited = (key, max, windowMs) => {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) return true;
  hits.set(key, [...list, now]);
  return false;
};
setInterval(() => { for (const [k, v] of hits) if (Date.now() - v.at(-1) > 3600_000) hits.delete(k); }, 600_000).unref();
const writeLimit = (req, res, next) =>
  limited(`w:${req.ip}`, 60, 60_000) ? res.status(429).json({ message: 'Slow down a little and try again in a minute.' }) : next();

/* ---------- recipes ---------- */

const COUNTS = `
  (SELECT COUNT(*) FROM likes l WHERE l.recipe_id = r.id) AS likes,
  (SELECT COUNT(*) FROM comments c WHERE c.recipe_id = r.id) AS comments,
  EXISTS (SELECT 1 FROM likes l WHERE l.recipe_id = r.id AND l.user_id = $uid) AS liked,
  EXISTS (SELECT 1 FROM saves s WHERE s.recipe_id = r.id AND s.user_id = $uid) AS saved`;

const social = (r) => ({ likes: r.likes, comments: r.comments, liked: !!r.liked, saved: !!r.saved });
const card = (r) => {
  const f = JSON.parse(r.data);
  return {
    slug: r.slug, source: r.source, kind: r.kind, name: r.name, photo: JSON.parse(r.photo), createdAt: r.created_at, ...social(r),
    tagline: f.tagline, cuisine: f.cuisine, difficulty: f.difficulty, diets: f.diets,
    minutes: f.prepMinutes + f.cookMinutes, calories: f.nutrition.calories, protein: f.nutrition.protein,
  };
};
const getRecipe = (slug, uid) => q(`SELECT r.*, ${COUNTS} FROM recipes r WHERE r.slug = $slug`).get({ slug, uid: uid ?? '' });
const full = (r) => ({ slug: r.slug, source: r.source, photo: JSON.parse(r.photo), food: JSON.parse(r.data), ...social(r) });

app.get('/api/recipes', (req, res) => {
  const rows = q(`SELECT r.*, ${COUNTS} FROM recipes r WHERE r.kind != 'not_food' AND r.listed = 1 ORDER BY r.created_at DESC, r.id LIMIT 300`)
    .all({ uid: readUser(req)?.id ?? '' });
  res.json(rows.map(card));
});
app.get('/api/saved', (req, res) => {
  const uid = readUser(req)?.id ?? '';
  res.json(q(`SELECT r.*, ${COUNTS} FROM recipes r JOIN saves v ON v.recipe_id = r.id AND v.user_id = $uid ORDER BY v.created_at DESC`).all({ uid }).map(card));
});

app.param('slug', (req, res, next, slug) => {
  req.recipe = getRecipe(slug, readUser(req)?.id);
  req.recipe ? next() : res.status(404).json({ message: 'We could not find that recipe.' });
});
app.get('/api/recipes/:slug', (req, res) => res.json(full(req.recipe)));

const toggle = (table, extra) => (req, res) => {
  const user = ensureUser(req, res);
  const removed = q(`DELETE FROM ${table} WHERE recipe_id = ? AND user_id = ?`).run(req.recipe.id, user.id).changes;
  if (!removed) q(`INSERT INTO ${table} (recipe_id, user_id${extra ? ', created_at' : ''}) VALUES (?, ?${extra ? ', ?' : ''})`)
    .run(...[req.recipe.id, user.id, ...(extra ? [Date.now()] : [])]);
  res.json(social(getRecipe(req.recipe.slug, user.id)));
};
app.post('/api/recipes/:slug/like', writeLimit, toggle('likes', false));
app.post('/api/recipes/:slug/save', writeLimit, toggle('saves', true));

app.get('/api/recipes/:slug/comments', (req, res) => {
  const user = readUser(req);
  const rows = q(`SELECT c.id, c.body, c.created_at AS createdAt, u.name, c.user_id FROM comments c
    JOIN users u ON u.id = c.user_id WHERE c.recipe_id = ? ORDER BY c.created_at DESC LIMIT 200`).all(req.recipe.id);
  // user_id is the visitor's private cookie value, so it must never be sent out.
  res.json({ me: user?.name ?? '', comments: rows.map(({ user_id, ...c }) => ({ ...c, mine: user_id === user?.id })) });
});
app.post('/api/recipes/:slug/comments', writeLimit, (req, res) => {
  const input = CommentRequest.safeParse(req.body);
  if (!input.success) return res.status(400).json({ message: 'Please add your name and a comment of up to 600 characters.' });
  const user = ensureUser(req, res);
  if (limited(`c:${user.id}`, 5, 60_000)) return res.status(429).json({ message: 'That is a lot of comments. Try again in a minute.' });
  q('UPDATE users SET name = ? WHERE id = ?').run(input.data.name, user.id);
  const { lastInsertRowid } = q('INSERT INTO comments (recipe_id, user_id, body, created_at) VALUES (?, ?, ?, ?)')
    .run(req.recipe.id, user.id, input.data.body, Date.now());
  res.status(201).json({ id: Number(lastInsertRowid), name: input.data.name, body: input.data.body, createdAt: Date.now(), mine: true });
});
app.delete('/api/comments/:id', writeLimit, (req, res) => {
  const gone = q('DELETE FROM comments WHERE id = ? AND user_id = ?').run(Number(req.params.id) || 0, readUser(req)?.id ?? '').changes;
  res.status(gone ? 204 : 404).end();
});

/* ---------- accounts and plans ---------- */

app.get('/api/config', async (_req, res) => {
  const plans = accountsOn ? await getPlans().catch(() => DEFAULT_PLANS) : DEFAULT_PLANS;
  res.json({
    auth: await publicAuthConfig(), accounts: accountsOn,
    plans: plans.map(({ razorpayPlanId, ...p }) => ({ ...p, buyable: !!(paymentsOn && p.onSale && p.price && razorpayPlanId) })),
  });
});
app.get('/api/me', requireAccount, async (req, res) => {
  const account = await overview(req.account.id);
  if (!account) throw new HttpError(401, 'session_expired', 'Your session has ended. Please log in again.');
  const guest = readGuest(req);
  if (guest) { accountUser(account.id); adoptGuest(guest.id, account.id); res.clearCookie('fp_uid', { path: '/' }); }
  if (account.name) q('UPDATE users SET name = COALESCE(name, ?) WHERE id = ?').run(account.name.slice(0, 30), accountUser(account.id).id);
  res.json(await catchUp(account));
});
app.put('/api/me', requireAccount, writeLimit, async (req, res) => {
  const input = ProfileRequest.safeParse(req.body);
  if (!input.success) throw new HttpError(400, 'bad_input', 'Please add a name of up to 40 characters.');
  res.json(await rpc('update_profile', { p_user: req.account.id, p_changes: input.data }));
});
app.get('/api/me/history', requireAccount, async (req, res) => res.json(await rpc('account_history', { p_user: req.account.id })));
app.use('/api/billing', writeLimit, billing);
app.use('/api/admin', admin);

/** Premium collections: everyone sees the covers, Plus and Pro see the dishes. */
app.get('/api/collections', async (req, res) => {
  const open = req.account && (await rpc('usage_now', { p_user: req.account.id })).rank >= 1;
  res.json(collections.map(({ dishes, ...c }) => ({ ...c, count: dishes.length, dishes: open ? dishes.map(({ brief, ...d }) => d) : null })));
});

/* ---------- AI ---------- */

app.get('/api/ai/status', async (_, res) => res.json({ ready: await aiReady() }));

const today = () => new Date().toISOString().slice(0, 10);

const jobs = new Map(); // generations being written right now, by person and request
const LIMIT_REASONS = {
  limit_reached: [402, 'You have used every recipe generation in your plan for now.'],
  busy: [429, 'Two recipes are already cooking. Please wait for one to finish.'],
  suspended: [403, 'This account is paused. Please contact support.'],
};

/**
 * Runs one counted generation for a logged-in person.
 * The database takes the generation before the AI starts, and gives it back if the AI fails.
 * It keeps going if the browser leaves, so the recipe lands in their history. Asking for the
 * same thing again while it is being written (a refresh, a double click) joins it and costs nothing.
 */
async function runCounted(req, res, { kind, query, options, key, run }) {
  const jobKey = `${req.account.id}|${key}`;
  let job = jobs.get(jobKey);
  if (!job) {
    job = { text: '', listeners: new Set() };
    jobs.set(jobKey, job);
    let id;
    job.ready = (async () => {
      if (limited(`ai:${req.account.id}`, 60, 3600_000)) throw new HttpError(429, 'limit', 'That is a lot of cooking for one hour. Please take a short break.');
      if ((q('SELECT count FROM ai_usage WHERE day = ?').get(today())?.count ?? 0) >= DAILY) throw new HttpError(429, 'limit', 'Buzo is fully booked today. Please come back tomorrow. Nothing was used from your plan.');
      if (!(await aiReady())) throw new HttpError(503, 'ai_not_configured', 'Buzo is not connected yet.');
      const taken = await rpc('reserve_generation', { p_user: req.account.id, p_kind: kind, p_query: query, p_options: options });
      if (!taken.ok) throw new HttpError(LIMIT_REASONS[taken.reason][0], taken.reason, LIMIT_REASONS[taken.reason][1], { usage: taken.usage });
      id = taken.id;
      q('INSERT INTO ai_usage VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET count = count + 1').run(today());
    })();
    job.done = job.ready.then(async () => {
      try {
        const result = await run({ onText: (text) => { job.text += text; for (const tell of job.listeners) tell(text); } });
        await rpc('finish_generation', { p_id: id, p_ok: !result.notFood, p_title: result.title ?? null, p_slug: result.slug ?? null });
        return result;
      } catch (err) {
        await rpc('finish_generation', { p_id: id, p_ok: false }).catch(() => {}); // the ten-minute rule is the safety net
        throw err;
      }
    }).finally(() => jobs.delete(jobKey));
    job.done.catch(() => {});
  }
  await job.ready;
  res.set({ 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
  const send = (msg) => res.writableEnded || res.write(JSON.stringify(msg) + '\n');
  const tell = (text) => send({ type: 'text', text });
  if (job.text) tell(job.text);
  job.listeners.add(tell);
  res.on('close', () => job.listeners.delete(tell));
  try {
    const { title, ...result } = await job.done;
    send({ type: 'done', ...result, usage: await rpc('usage_now', { p_user: req.account.id }).catch(() => null) });
  } catch (err) {
    if (!(err instanceof AiError || err instanceof HttpError)) console.error(err);
    send({ type: 'error', code: err.code ?? 'failed', message: err instanceof AiError || err instanceof HttpError ? `${err.message} It did not use up a generation.` : 'Something went wrong, and it did not use up a generation. Please try again.' });
  }
  res.end();
}

/** Counted for accounts. Without Supabase the preview keeps its hourly guest limits, and only outside production. */
const generateFor = (req, res, job) => {
  if (accountsOn) {
    if (!req.account) throw new HttpError(401, 'login_required', 'Please log in to create recipes. Free accounts get 4 every day.');
    return runCounted(req, res, job);
  }
  if (PROD && !process.env.ALLOW_GUEST_AI) throw new HttpError(503, 'accounts_off', 'Recipe creation opens as soon as accounts are ready.');
  return streamAi(req, res, async (opts) => { const { title, ...result } = await job.run(opts); return result; });
};
/** Refuses options the person's plan does not include, whatever the browser sent. */
async function requirePlan(req, needed) {
  if (!needed.length) return;
  const have = !accountsOn ? 0 : req.account ? (await rpc('usage_now', { p_user: req.account.id })).rank : -1;
  if (have < 0) throw new HttpError(401, 'login_required', 'Please log in to use this.');
  const plan = needed.reduce((a, b) => (rankOf(b) > rankOf(a) ? b : a));
  if (rankOf(plan) > have) throw new HttpError(403, 'plan_required', `This is part of Funpies ${plan === 'pro' ? 'Pro' : 'Plus'}.`, { plan });
}

/** Sends newline-separated JSON: {type:"text"} pieces, then {type:"done"} or {type:"error"}. */
async function streamAi(req, res, run, { kind = 'ai', hourly = HOURLY, daily = DAILY } = {}) {
  const day = kind === 'ai' ? today() : `${kind}:${today()}`; // recipes and chat are counted apart
  if (limited(`${kind}:${req.ip}`, hourly, 3600_000))
    return res.status(429).json({ code: 'limit', message: 'Buzo needs a short break. You have reached the hourly limit, so please come back a little later.' });
  if ((q('SELECT count FROM ai_usage WHERE day = ?').get(day)?.count ?? 0) >= daily)
    return res.status(429).json({ code: 'limit', message: 'Buzo is fully booked today. Please come back tomorrow.' });
  if (!(await aiReady())) return res.status(503).json({ code: 'ai_not_configured', message: 'Buzo is not connected yet.' });

  q('INSERT INTO ai_usage VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET count = count + 1').run(day);
  const abort = new AbortController();
  res.on('close', () => abort.abort());
  res.set({ 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
  const send = (msg) => res.writableEnded || res.write(JSON.stringify(msg) + '\n');
  try {
    send({ type: 'done', ...(await run({ onText: (text) => send({ type: 'text', text }), signal: abort.signal })) });
  } catch (err) {
    if (!(err instanceof AiError)) console.error(err);
    if (err.code !== 'aborted') send({ type: 'error', code: err.code ?? 'failed', message: err instanceof AiError ? err.message : 'Something went wrong. Please try again.' });
  }
  res.end();
}

app.post('/api/ai/food', writeLimit, async (req, res) => {
  const input = FoodRequest.safeParse(req.body);
  if (!input.success) return res.status(400).json({ message: 'Type a food, dish or drink with at least 2 letters.' });
  const r = input.data;
  const extras = Object.keys(PERSONAL).filter((k) => r[k]);
  const dish = r.collection && findDish(r.collection);
  if (r.collection && !dish) throw new HttpError(404, 'not_found', 'We could not find that dish.');
  await requirePlan(req, [...extras.map((k) => PERSONAL[k].plan), ...(dish ? ['plus'] : [])]);
  if (dish) Object.assign(r, { query: dish.name, brief: dish.brief });

  const isPlain = r.servings === 4 && !r.diet && !r.avoid && !r.maxMinutes && r.mode === 'dish' && !r.focus && !extras.length && !dish && r.language === 'en';
  const more = [r.mode === 'ingredients' && 'have', r.focus, ...extras.map((k) => r[k]), dish && `col:${r.collection}`, r.language !== 'en' && `in:${r.language}`].filter(Boolean);
  const cacheKey = 'ai:' + [r.query, r.servings, r.diet, r.avoid, r.maxMinutes, ...more].map((v) => normalise(String(v))).join('|');
  const hit = q('SELECT slug FROM recipes WHERE cache_key = ?').get(cacheKey)
    ?? (isPlain && q('SELECT slug FROM recipes WHERE cache_key = ?').get(`kitchen:${normalise(r.query)}`));
  if (hit) return res.json({ slug: hit.slug }); // already written, so it costs nothing

  await generateFor(req, res, {
    kind: 'recipe', query: r.query, key: cacheKey, options: Object.fromEntries(Object.entries(r).filter(([k, v]) => v && !['query', 'brief'].includes(k))),
    run: async (opts) => {
      const food = await generateFood(r, opts);
      if (food.kind === 'not_food') return { notFood: food.tagline };
      const photo = (await findPhoto(food.wikipediaTitle)) ?? (await findPhoto(food.name));
      return { title: food.name, slug: insertRecipe({ source: 'ai', food, photo, cacheKey, listed: isPlain }) };
    },
  });
});

app.post('/api/ai/plan', writeLimit, async (req, res) => {
  const input = PlanRequest.safeParse(req.body);
  if (!input.success) return res.status(400).json({ message: 'Please choose a diet and a plan length.' });
  if (accountsOn && input.data.days === 7) await requirePlan(req, ['pro']);
  const user = ensureUser(req, res);
  await generateFor(req, res, {
    kind: 'meal_plan', query: `${input.data.diet}, ${input.data.days === 7 ? 'one week' : 'one day'}`, key: `plan:${JSON.stringify(input.data)}`, options: input.data,
    run: async (opts) => { const plan = savePlan(user.id, { source: 'ai', request: input.data, ...(await generatePlan(input.data, opts)) }); return { title: plan.title, plan }; },
  });
});

/* ---------- Buzo's chat: one private conversation per visitor, forgotten after a day ---------- */

const CHAT_LIFE = 24 * 3600_000, CHAT_MEMORY = 30;
const readChat = (uid) => {
  const row = uid && q('SELECT turns FROM chats WHERE user_id = ? AND updated_at > ?').get(uid, Date.now() - CHAT_LIFE);
  return row ? JSON.parse(row.turns) : [];
};
setInterval(() => q('DELETE FROM chats WHERE updated_at < ?').run(Date.now() - CHAT_LIFE), 3600_000).unref();

/** Adds a photo to each suggested dish, and a link when we already have its recipe. */
async function dressCards(reply) {
  const cards = reply.recipes.slice(0, 3);
  const known = cards.map(({ name }) => {
    const n = normalise(name);
    return q("SELECT slug, photo FROM recipes WHERE cache_key IN (?, ?) LIMIT 1").get(`kitchen:${n}`, `ai:${n}|4|||0`);
  });
  const photos = await findPhotos(cards.filter((_, i) => !known[i]?.photo).map((c) => c.wikipediaTitle));
  return { ...reply, recipes: cards.map((c, i) => ({ ...c, slug: known[i]?.slug ?? null, photo: (known[i] && JSON.parse(known[i].photo)) ?? photos.get(c.wikipediaTitle) ?? null })) };
}
/** What Buzo needs to know about the recipe page a visitor is on. */
const pageNotes = (slug) => {
  const row = slug && getRecipe(slug);
  if (!row) return undefined;
  const f = JSON.parse(row.data);
  return JSON.stringify({ name: f.name, servings: f.servings, diets: f.diets, allergens: f.allergens, ingredients: f.ingredients.map((g) => [g.quantity, g.unit, g.item].filter(Boolean).join(' ')), steps: f.steps.map((s) => s.detail) });
};

app.get('/api/chat', (req, res) => res.json(readChat(readUser(req)?.id).map(({ page, language, ...turn }) => turn)));
app.delete('/api/chat', writeLimit, (req, res) => {
  q('DELETE FROM chats WHERE user_id = ?').run(readUser(req)?.id ?? '');
  res.status(204).end();
});
app.post('/api/chat', writeLimit, async (req, res) => {
  const input = ChatRequest.safeParse(req.body);
  if (!input.success) return res.status(400).json({ message: 'Please write a message of up to 600 characters.' });
  const user = ensureUser(req, res), { message, recipe, language } = input.data;
  await streamAi(req, res, async (opts) => {
    const recent = readChat(user.id).slice(-CHAT_MEMORY);
    // The recipe is described once, when the visitor starts asking about it.
    const lastPage = recent.findLast((t) => t.page)?.recipe;
    const turn = { role: 'user', text: message, ...(language !== 'en' && { language }), ...(recipe && { recipe, page: recipe === lastPage ? undefined : pageNotes(recipe) }) };
    const reply = await generateChat([...recent, turn], opts);
    const answer = { role: 'assistant', reply: await dressCards(reply) };
    q('INSERT OR REPLACE INTO chats VALUES (?, ?, ?)').run(user.id, JSON.stringify([...recent, turn, answer]), Date.now());
    return { reply: answer.reply };
  }, { kind: 'chat', hourly: CHAT_HOURLY, daily: CHAT_DAILY });
});

/* ---------- saved meal plans ---------- */

const savePlan = (uid, data) => {
  const id = randomUUID();
  q('INSERT INTO plans VALUES (?, ?, ?, ?)').run(id, uid, JSON.stringify(data), Date.now());
  return { id, ...data };
};
app.get('/api/plans', (req, res) => res.json(
  q('SELECT id, data, created_at FROM plans WHERE user_id = ? ORDER BY created_at DESC LIMIT 20').all(readUser(req)?.id ?? '')
    .map((p) => ({ id: p.id, createdAt: p.created_at, ...JSON.parse(p.data) }))));
app.post('/api/plans', writeLimit, (req, res) => {
  const input = PlanSave.safeParse(req.body);
  if (!input.success) return res.status(400).json({ message: 'That plan could not be saved.' });
  res.status(201).json(savePlan(ensureUser(req, res).id, input.data));
});
app.delete('/api/plans/:id', writeLimit, (req, res) => {
  q('DELETE FROM plans WHERE id = ? AND user_id = ?').run(req.params.id, readUser(req)?.id ?? '');
  res.status(204).end();
});

app.use('/api', (_, res) => res.status(404).json({ message: 'Not found' }));
app.use('/api', (err, _req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof HttpError) return res.status(err.status).json({ code: err.code, message: err.message, ...err.extra });
  if (!err.status || err.status >= 500) console.error(err);
  res.status(err.status ?? 500).json({ message: 'Something went wrong. Please try again.' });
});

/* ---------- website ---------- */

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Gives shared recipe links a proper title, text and picture in WhatsApp, Facebook and others. */
const withPreview = (html, url) => {
  const slug = /^\/recipe\/([^/?#]+)/.exec(url)?.[1];
  let row;
  try { row = slug && getRecipe(decodeURIComponent(slug)); } catch { /* malformed address */ }
  if (!row) return html;
  const { food, photo } = full(row);
  const title = esc(`${food.name} | FUNPIES`), text = esc(food.tagline);
  return html.replace(/<title>.*?<\/title>/, () => `<title>${title}</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${text}">
    <meta property="og:type" content="article"><meta property="og:title" content="${title}"><meta property="og:description" content="${text}">
    ${photo?.url.startsWith('http') ? `<meta property="og:image" content="${esc(photo.url)}"><meta name="twitter:card" content="summary_large_image">` : ''}`);
};

const server = createServer(app);
if (PROD) {
  app.use('/assets', express.static('dist/assets', { immutable: true, maxAge: '1y' }));
  app.use(express.static('dist', { index: false }));
  const html = readFileSync('dist/index.html', 'utf8');
  app.use((req, res) => res.type('html').send(withPreview(html, req.path)));
} else {
  const { createServer: createVite } = await import('vite');
  const vite = await createVite({ appType: 'custom', server: { middlewareMode: true, hmr: { server } } });
  app.use(vite.middlewares);
  app.use(async (req, res) => {
    const html = await vite.transformIndexHtml(req.originalUrl, readFileSync('index.html', 'utf8'));
    res.type('html').send(withPreview(html, req.path));
  });
}
server.listen(PORT, () => console.log(`FUNPIES is ready at http://localhost:${PORT}`));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { db.close(); process.exit(0); });
