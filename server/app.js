import express from 'express';
import { accountsOn, attachAccount, getPlans, HttpError, overview, publicAuthConfig, requireAccount, rpc } from './accounts.js';
import { admin } from './admin.js';
import { billing, catchUp, paymentsOn, paymentsState, razorpayWebhook, testMode } from './billing.js';
import { collections, findDish } from './data/collections.js';
import { DEFAULT_PLANS, PERSONAL, rankOf } from '../shared/plans.js';
import { aiReady, AiError, generateChat, generateFood, generatePlan } from './ai.js';
import { findPhoto, findPhotos } from './photos.js';
import { ChatRequest, CommentRequest, FoodRequest, PlanRequest, PlanSave, ProfileRequest } from './schemas.js';
import { normalise } from './starters.js';
import * as store from './store.js';

const { findRecipe, getRecipe, readChat, savePlan, saveRecipe } = store;

/*
 * The FUNPIES API. server/index.js runs it on a computer or an ordinary host, and api/index.js runs it on Vercel.
 * Nothing that matters is kept in memory: on Vercel each request may reach a different copy of this server.
 */
const number = (name, fallback) => { const n = Number(process.env[name]); return Number.isFinite(n) && n > 0 ? n : fallback; };
const DAILY = number('AI_DAILY_LIMIT', 200), CHAT_DAILY = number('CHAT_DAILY_LIMIT', 600), CHAT_HOURLY = number('CHAT_HOURLY_PER_VISITOR', 40);

export const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY || process.env.VERCEL) app.set('trust proxy', 1);
app.use((_, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
  next();
});
app.use('/api', (_, res, next) => { res.set('Cache-Control', 'no-store'); next(); }); // answers can be personal, so no copy may be kept
app.post('/api/webhooks/razorpay', ...razorpayWebhook); // needs the untouched body, so it comes first
app.use('/api', express.json({ limit: '40kb' }), attachAccount);

/*
 * Logins travel in a header that only our own pages can add. There are no login cookies and no CORS headers,
 * so another website can neither act for a visitor nor read these answers.
 */
const requireLogin = (req, _res, next) =>
  next(!accountsOn ? new HttpError(503, 'accounts_off', 'This opens as soon as accounts are ready.') : !req.account ? new HttpError(401, 'login_required', 'Please log in to do this.') : undefined);
const writeLimit = async (req, res, next) => {
  if (accountsOn && !(await store.allow(`w:${req.account?.id ?? req.ip}`, 60, 60))) return res.status(429).json({ message: 'Slow down a little and try again in a minute.' });
  next();
};

/** Shows which parts are connected, for checking a new deployment. Never says anything about the keys. */
app.get('/api/health', async (_req, res) => {
  const database = accountsOn && (await rpc('find_recipe', { p_keys: ['kitchen:butter chicken'] }).then((r) => (r ? 'ready' : 'no starter recipes'), () => 'not ready'));
  res.status(database === 'ready' ? 200 : 503).json({ accounts: accountsOn, database: database || 'off', ai: await aiReady(), payments: paymentsState });
});

/* ---------- recipes ---------- */

app.get('/api/recipes', async (req, res) => res.json(await store.listRecipes(req.account?.id)));
app.get('/api/saved', async (req, res) => res.json(req.account ? await store.listSaved(req.account.id) : []));
app.get('/api/recipes/:slug', async (req, res) => {
  const recipe = await getRecipe(req.params.slug, req.account?.id);
  recipe ? res.json(recipe) : res.status(404).json({ message: 'We could not find that recipe.' });
});
app.post('/api/recipes/:slug/like', requireLogin, writeLimit, async (req, res) => res.json(await store.toggle(req.params.slug, req.account.id, 'like')));
app.post('/api/recipes/:slug/save', requireLogin, writeLimit, async (req, res) => res.json(await store.toggle(req.params.slug, req.account.id, 'save')));

app.get('/api/recipes/:slug/comments', async (req, res) => res.json(await store.listComments(req.params.slug, req.account?.id)));
app.post('/api/recipes/:slug/comments', requireLogin, writeLimit, async (req, res) => {
  const input = CommentRequest.safeParse(req.body);
  if (!input.success) return res.status(400).json({ message: 'Please add your name and a comment of up to 600 characters.' });
  if (!(await store.allow(`c:${req.account.id}`, 5, 60))) return res.status(429).json({ message: 'That is a lot of comments. Try again in a minute.' });
  res.status(201).json(await store.addComment(req.params.slug, req.account.id, input.data));
});
app.delete('/api/comments/:id', requireLogin, writeLimit, async (req, res) => {
  const id = Number(req.params.id);
  res.status(Number.isSafeInteger(id) && id > 0 && (await store.deleteComment(id, req.account.id)) ? 204 : 404).end();
});

/* ---------- accounts and plans ---------- */

app.get('/api/config', async (_req, res) => {
  const plans = accountsOn ? await getPlans().catch(() => DEFAULT_PLANS) : DEFAULT_PLANS;
  res.json({
    auth: await publicAuthConfig(), accounts: accountsOn,
    plans: plans.map(({ razorpayPlanId, ...p }) => {
      const ready = !!(paymentsOn && p.onSale && p.price && razorpayPlanId);
      return { ...p, buyable: ready && !testMode, testable: ready && testMode };
    }),
  });
});
app.get('/api/me', requireAccount, async (req, res) => {
  const account = await overview(req.account.id);
  if (!account) throw new HttpError(401, 'session_expired', 'Your session has ended. Please log in again.');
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
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const LIMIT_REASONS = {
  limit_reached: [402, 'You have used every recipe generation in your plan for now.'],
  busy: [429, 'Two recipes are already cooking. Please wait for one to finish.'],
  suspended: [403, 'This account is paused. Please contact support.'],
};

const say = (err) => (err instanceof AiError || err instanceof HttpError ? `${err.message} It did not use up a generation.` : 'Something went wrong, and it did not use up a generation. Please try again.');

/**
 * Runs one counted generation for a logged-in person.
 * The database takes the generation before the AI starts, and gives it back if the AI fails.
 * It keeps going if the browser leaves, so the recipe lands in their history. Asking for the
 * same thing again while it is being written (a refresh, a double click) waits for that one and costs nothing.
 */
async function runCounted(req, res, { kind, query, options, key, run }) {
  const user = req.account.id;
  if (!(await store.allow(`ai:${user}`, 60, 3600))) throw new HttpError(429, 'limit', 'That is a lot of cooking for one hour. Please take a short break.');
  if (!(await aiReady())) throw new HttpError(503, 'ai_not_configured', 'Buzo is not connected yet.');
  const job = await store.startJob(user, key);
  let id;
  if (job.mine) {
    try {
      const taken = await rpc('reserve_generation', { p_user: user, p_kind: kind, p_query: query, p_options: options });
      if (!taken.ok) throw new HttpError(LIMIT_REASONS[taken.reason][0], taken.reason, LIMIT_REASONS[taken.reason][1], { usage: taken.usage });
      id = taken.id;
      if (!(await store.takeDaily(today(), DAILY))) throw new HttpError(429, 'limit', 'Buzo is fully booked today. Please come back tomorrow. Nothing was used from your plan.');
    } catch (err) {
      if (id) await rpc('finish_generation', { p_id: id, p_ok: false }).catch(() => {});
      await store.finishJob(job.id, { error: { code: err.code ?? 'failed', message: say(err) } }).catch(() => {});
      throw err;
    }
  }
  res.set({ 'Content-Type': 'application/x-ndjson', 'X-Accel-Buffering': 'no' });
  res.flushHeaders();
  const send = (msg) => { if (!res.writableEnded && !res.destroyed) res.write(JSON.stringify(msg) + '\n'); };
  try {
    const result = job.mine ? await cook() : await follow(job.id);
    send({ type: 'done', ...result, usage: await rpc('usage_now', { p_user: user }).catch(() => null) });
  } catch (err) {
    if (!(err instanceof AiError || err instanceof HttpError)) console.error(err);
    send({ type: 'error', code: err.code ?? 'failed', message: err.final ? err.message : say(err) });
  }
  res.end();

  async function cook() {
    try {
      const { title, ...result } = await run({ onText: (text) => send({ type: 'text', text }) });
      await rpc('finish_generation', { p_id: id, p_ok: !result.notFood, p_title: title ?? null, p_slug: result.slug ?? null });
      await store.finishJob(job.id, { result }).catch(() => {}); // the work is saved either way
      return result;
    } catch (err) {
      await rpc('finish_generation', { p_id: id, p_ok: false }).catch(() => {}); // the ten-minute rule is the safety net
      await store.finishJob(job.id, { error: { code: err.code ?? 'failed', message: say(err) } }).catch(() => {});
      throw err;
    }
  }
}
/** Waits for a generation that another request is already writing. */
async function follow(id) {
  for (let i = 0; i < 135; i++) {
    const job = await store.readJob(id);
    if (job?.state === 'done') return job.result;
    if (job?.state === 'failed') throw Object.assign(new HttpError(502, job.error.code, job.error.message), { final: true });
    if (job?.state !== 'running') break;
    await wait(2000);
  }
  throw new HttpError(504, 'cut', 'This is taking longer than usual. Please try again in a minute.');
}

/** Refuses options the person's plan does not include, whatever the browser sent. */
async function requirePlan(req, needed) {
  if (!needed.length) return;
  const have = !accountsOn ? 0 : req.account ? (await rpc('usage_now', { p_user: req.account.id })).rank : -1;
  if (have < 0) throw new HttpError(401, 'login_required', 'Please log in to use this.');
  const plan = needed.reduce((a, b) => (rankOf(b) > rankOf(a) ? b : a));
  if (rankOf(plan) > have) throw new HttpError(403, 'plan_required', `This is part of Funpies ${plan === 'pro' ? 'Pro' : 'Plus'}.`, { plan });
}

app.post('/api/ai/food', requireLogin, writeLimit, async (req, res) => {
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
  const hit = accountsOn && (await findRecipe([cacheKey, ...(isPlain ? [`kitchen:${normalise(r.query)}`] : [])]));
  if (hit) return res.json({ slug: hit.slug }); // already written, so it costs nothing

  await runCounted(req, res, {
    kind: 'recipe', query: r.query, key: cacheKey, options: Object.fromEntries(Object.entries(r).filter(([k, v]) => v && !['query', 'brief'].includes(k))),
    run: async (opts) => {
      const food = await generateFood(r, opts);
      if (food.kind === 'not_food') return { notFood: food.tagline };
      const photo = (await findPhoto(food.wikipediaTitle)) ?? (await findPhoto(food.name));
      return { title: food.name, slug: await saveRecipe({ food, photo, key: cacheKey, listed: isPlain }) };
    },
  });
});

app.post('/api/ai/plan', requireLogin, writeLimit, async (req, res) => {
  const input = PlanRequest.safeParse(req.body);
  if (!input.success) return res.status(400).json({ message: 'Please choose a diet and a plan length.' });
  if (input.data.days === 7) await requirePlan(req, ['pro']);
  await runCounted(req, res, {
    kind: 'meal_plan', query: `${input.data.diet}, ${input.data.days === 7 ? 'one week' : 'one day'}`, key: `plan:${JSON.stringify(input.data)}`, options: input.data,
    run: async (opts) => { const plan = await savePlan(req.account.id, { source: 'ai', request: input.data, ...(await generatePlan(input.data, opts)) }); return { title: plan.title, plan }; },
  });
});

/* ---------- Buzo's chat: one private conversation per person, forgotten after a day ---------- */

const CHAT_MEMORY = 30;

/** Adds a photo to each suggested dish, and a link when we already have its recipe. */
async function dressCards(reply) {
  const cards = reply.recipes.slice(0, 3);
  const known = await Promise.all(cards.map(({ name }) => { const n = normalise(name); return findRecipe([`kitchen:${n}`, `ai:${n}|4|||0`]); }));
  const photos = await findPhotos(cards.filter((_, i) => !known[i]?.photo).map((c) => c.wikipediaTitle));
  return { ...reply, recipes: cards.map((c, i) => ({ ...c, slug: known[i]?.slug ?? null, photo: known[i]?.photo ?? photos.get(c.wikipediaTitle) ?? null })) };
}
/** What Buzo needs to know about the recipe page a visitor is on. */
async function pageNotes(slug) {
  const f = (await getRecipe(slug))?.food;
  return f && JSON.stringify({ name: f.name, servings: f.servings, diets: f.diets, allergens: f.allergens, ingredients: f.ingredients.map((g) => [g.quantity, g.unit, g.item].filter(Boolean).join(' ')), steps: f.steps.map((s) => s.detail) });
}

app.get('/api/chat', async (req, res) => res.json(req.account ? (await readChat(req.account.id)).map(({ page, language, ...turn }) => turn) : []));
app.delete('/api/chat', requireLogin, writeLimit, async (req, res) => { await store.clearChat(req.account.id); res.status(204).end(); });
app.post('/api/chat', requireLogin, writeLimit, async (req, res) => {
  const input = ChatRequest.safeParse(req.body);
  if (!input.success) return res.status(400).json({ message: 'Please write a message of up to 600 characters.' });
  const user = req.account.id, { message, recipe, language } = input.data;
  if (!(await store.allow(`chat:${user}`, CHAT_HOURLY, 3600))) return res.status(429).json({ code: 'limit', message: 'Buzo needs a short break. You have reached the hourly limit, so please come back a little later.' });
  if (!(await aiReady())) return res.status(503).json({ code: 'ai_not_configured', message: 'Buzo is not connected yet.' });
  if (!(await store.takeDaily(`chat:${today()}`, CHAT_DAILY))) return res.status(429).json({ code: 'limit', message: 'Buzo is fully booked today. Please come back tomorrow.' });

  const abort = new AbortController();
  res.on('close', () => abort.abort());
  res.set({ 'Content-Type': 'application/x-ndjson', 'X-Accel-Buffering': 'no' });
  const send = (msg) => { if (!res.writableEnded && !res.destroyed) res.write(JSON.stringify(msg) + '\n'); };
  try {
    const recent = (await readChat(user)).slice(-CHAT_MEMORY);
    // The recipe is described once, when the visitor starts asking about it.
    const lastPage = recent.findLast((t) => t.page)?.recipe;
    const turn = { role: 'user', text: message, ...(language !== 'en' && { language }), ...(recipe && { recipe, page: recipe === lastPage ? undefined : await pageNotes(recipe) }) };
    const reply = await dressCards(await generateChat([...recent, turn], { onText: (text) => send({ type: 'text', text }), signal: abort.signal }));
    await store.writeChat(user, [...recent, turn, { role: 'assistant', reply }]);
    send({ type: 'done', reply });
  } catch (err) {
    if (!(err instanceof AiError)) console.error(err);
    if (err.code !== 'aborted') send({ type: 'error', code: err.code ?? 'failed', message: err instanceof AiError ? err.message : 'Something went wrong. Please try again.' });
  }
  res.end();
});

/* ---------- saved meal plans ---------- */

app.get('/api/plans', async (req, res) => res.json(req.account ? await store.listPlans(req.account.id) : []));
app.post('/api/plans', requireLogin, writeLimit, async (req, res) => {
  const input = PlanSave.safeParse(req.body);
  if (!input.success) return res.status(400).json({ message: 'That plan could not be saved.' });
  res.status(201).json(await savePlan(req.account.id, input.data));
});
app.delete('/api/plans/:id', requireLogin, writeLimit, async (req, res) => {
  if (/^[0-9a-f-]{36}$/i.test(req.params.id)) await store.deletePlan(req.params.id, req.account.id);
  res.status(204).end();
});

app.use('/api', (_, res) => res.status(404).json({ message: 'Not found' }));
app.use('/api', (err, _req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof HttpError) return res.status(err.status).json({ code: err.code, message: err.message, ...err.extra });
  if (!err.status || err.status >= 500) console.error(err);
  res.status(err.status ?? 500).json({ message: 'Something went wrong. Please try again.' });
});

/* ---------- shared links ---------- */

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Gives shared recipe links a proper title, text and picture in WhatsApp, Facebook and others. */
export async function withPreview(html, url) {
  let slug;
  try { slug = decodeURIComponent(/^\/recipe\/([^/?#]+)/.exec(url)?.[1] ?? ''); } catch { /* malformed address */ }
  const recipe = slug && (await getRecipe(slug).catch(() => null));
  if (!recipe) return html;
  const { food, photo } = recipe, title = esc(`${food.name} | FUNPIES`), text = esc(food.tagline);
  return html.replace(/<title>.*?<\/title>/, () => `<title>${title}</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${text}">
    <meta property="og:type" content="article"><meta property="og:title" content="${title}"><meta property="og:description" content="${text}">
    ${photo?.url.startsWith('http') ? `<meta property="og:image" content="${esc(photo.url)}"><meta name="twitter:card" content="summary_large_image">` : ''}`);
}
