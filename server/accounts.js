import { createClient } from '@supabase/supabase-js';

const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: publicKey, SUPABASE_SECRET_KEY: secretKey } = process.env;

/** True once all three Supabase values are in .env. Without them the site runs as a guest-only preview. */
export const accountsOn = !!(url && publicKey && secretKey);
if (!accountsOn && (url || publicKey || secretKey)) console.warn('Accounts are off: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY are all needed.');
if (publicKey && publicKey === secretKey) throw new Error('SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY must be different keys.');
if (publicKey?.startsWith('sb_secret_')) throw new Error('SUPABASE_PUBLISHABLE_KEY holds a secret key. It is sent to browsers, so use the publishable key.');

const sb = accountsOn ? createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }) : null;

/** An error whose message is safe to show, with the status and code the browser needs. */
export class HttpError extends Error {
  constructor(status, code, message, extra = {}) { super(message); Object.assign(this, { status, code, extra }); }
}

/** Calls one of the database functions from supabase/migrations. */
export async function rpc(name, args = {}) {
  const { data, error } = await sb.rpc(name, args);
  if (error) {
    console.error(`Database function ${name} failed:`, error.message);
    throw new HttpError(503, 'accounts_unavailable', 'Accounts are not responding right now. Please try again in a minute.');
  }
  return data;
}

/** Checkouts from the last two days that have not led to a paid month yet, newest first. */
export async function openCheckouts(user) {
  const { data, error } = await sb.from('subscriptions').select('razorpay_subscription_id, plan_id, status')
    .eq('user_id', user).is('paid_until', null).in('status', ['created', 'authenticated', 'active', 'pending'])
    .gt('created_at', new Date(Date.now() - 48 * 3600_000).toISOString()).order('created_at', { ascending: false }).limit(5);
  if (error) { console.error('Reading checkouts failed:', error.message); throw new HttpError(503, 'accounts_unavailable', 'Accounts are not responding right now. Please try again in a minute.'); }
  return data.map((s) => ({ id: s.razorpay_subscription_id, plan: s.plan_id, status: s.status }));
}

/** Works out who is asking from the access token. The signature is checked, never just decoded. */
export async function attachAccount(req, _res, next) {
  const token = accountsOn && /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1];
  if (!token) return next();
  const { data, error } = await sb.auth.getClaims(token).catch((err) => ({ error: err }));
  if (error || !data?.claims?.sub || data.claims.is_anonymous) return next(new HttpError(401, 'session_expired', 'Your session has ended. Please log in again.'));
  req.account = { id: data.claims.sub };
  next();
}
export const requireAccount = (req, _res, next) =>
  next(!accountsOn ? new HttpError(503, 'accounts_off', 'Accounts are not open yet.') : !req.account ? new HttpError(401, 'login_required', 'Please log in to continue.') : undefined);

let options = { until: 0, value: null };
/** Asks Supabase which sign-in methods are switched on, so the site only offers ones that work. */
async function signInOptions() {
  if (Date.now() < options.until) return options.value;
  try {
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: publicKey }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const { external = {}, disable_signup: closed } = await res.json();
    options = { until: Date.now() + 5 * 60_000, value: { email: !!external.email, phone: !!external.phone, google: !!external.google, apple: !!external.apple, signUp: !closed } };
  } catch (err) {
    console.error('Could not read Supabase sign-in settings:', err.message);
    options = { until: Date.now() + 15_000, value: options.value };
  }
  return options.value;
}
/** Safe for browsers: the publishable key is designed to be public. */
export async function publicAuthConfig() {
  const methods = accountsOn && (await signInOptions());
  return methods ? { url, key: publicKey, methods } : null;
}

let plans = { until: 0, value: null };
export async function getPlans(fresh = false) {
  if (fresh || Date.now() > plans.until) plans = { until: Date.now() + 60_000, value: await rpc('list_plans') };
  return plans.value;
}
export const overview = (id) => rpc('account_overview', { p_user: id });
