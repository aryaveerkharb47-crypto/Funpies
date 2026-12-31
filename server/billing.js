import express from 'express';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { accountsOn, getPlans, HttpError, openCheckouts, overview, requireAccount, rpc } from './accounts.js';

const { RAZORPAY_KEY_ID: keyId, RAZORPAY_KEY_SECRET: keySecret, RAZORPAY_WEBHOOK_SECRET: webhookSecret } = process.env;
const API = process.env.RAZORPAY_API_URL || 'https://api.razorpay.com/v1';

/** Payments need accounts, both keys and the webhook secret, because renewals only arrive by webhook. */
const complete = !!(accountsOn && keyId && keySecret && webhookSecret);
/** Razorpay marks its keys, so test and live can never be confused. */
export const testMode = !!keyId?.startsWith('rzp_test_');
/** Real money needs a second, deliberate step: live keys do nothing until PAYMENTS_LIVE_APPROVED is "yes". */
const approved = testMode || (!!keyId?.startsWith('rzp_live_') && process.env.PAYMENTS_LIVE_APPROVED === 'yes');
export const paymentsOn = complete && approved;
export const paymentsState = paymentsOn ? (testMode ? 'test' : 'live') : complete ? 'live keys are waiting for approval' : false;
if (complete && !approved) console.warn('Payments are off: these are not test keys, and PAYMENTS_LIVE_APPROVED is not "yes".');
if (!complete && (keyId || keySecret || webhookSecret)) console.warn('Payments are off: Supabase, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET are all needed.');

async function razorpay(path, body) {
  const res = await fetch(`${API}${path}`, {
    method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(20_000), body: body && JSON.stringify(body),
    headers: { Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`, 'Content-Type': 'application/json' },
  }).catch((err) => ({ ok: false, status: 0, json: async () => ({ error: { description: err.message } }) }));
  const data = await res.json().catch(() => ({}));
  if (res.ok) return data;
  console.error(`Razorpay ${path} failed (${res.status}):`, data.error?.description);
  throw new HttpError(502, 'payments_unavailable', 'The payment service did not respond as expected. Please try again in a minute.');
}

const matches = (text, secret, given) => {
  const want = Buffer.from(createHmac('sha256', secret).update(text).digest('hex')), got = Buffer.from(String(given ?? ''));
  return want.length === got.length && timingSafeEqual(want, got);
};
const time = (seconds) => (seconds ? new Date(seconds * 1000).toISOString() : null);

/** Looks up a payment at Razorpay and stores what Razorpay says, never what a browser says. */
async function savePayment(id, subscriptionId) {
  const p = await razorpay(`/payments/${encodeURIComponent(id)}`);
  subscriptionId ??= p.invoice_id ? (await razorpay(`/invoices/${encodeURIComponent(p.invoice_id)}`)).subscription_id : null;
  // Other payments on the same Razorpay account are none of our business.
  if (!subscriptionId || !(await rpc('find_subscription', { p_razorpay_id: subscriptionId }))) return;
  const refunded = p.status === 'refunded' || (p.amount_refunded ?? 0) >= p.amount;
  await rpc('record_payment', {
    p_payment_id: p.id, p_subscription: subscriptionId, p_amount: p.amount, p_currency: p.currency, p_status: refunded ? 'refunded' : p.status,
    p_method: p.method ?? null, p_error: p.error_description ?? null, p_paid_at: time(p.created_at),
  });
  if (refunded) await rpc('end_access', { p_razorpay_id: subscriptionId });
}

/** Brings one subscription in line with Razorpay. Safe to run any number of times. */
export async function syncSubscription(id) {
  const known = await rpc('find_subscription', { p_razorpay_id: id });
  if (!known) return null; // not one of ours
  const s = await razorpay(`/subscriptions/${encodeURIComponent(id)}`);
  const state = await rpc('sync_subscription', { p_razorpay_id: id, p_status: s.status, p_paid_count: s.paid_count ?? 0, p_start: time(s.current_start), p_end: time(s.current_end), p_cancelling: null });
  // Moving up a plan: the smaller subscription stops now, so nobody pays for two.
  for (const lower of await rpc('lower_subscriptions', { p_razorpay_id: id })) {
    await cancelAt(lower, false);
    await rpc('end_access', { p_razorpay_id: lower });
  }
  return state;
}

async function cancelAt(id, atPeriodEnd) {
  const s = await razorpay(`/subscriptions/${encodeURIComponent(id)}`);
  if (['cancelled', 'completed', 'expired'].includes(s.status)) return s;
  return razorpay(`/subscriptions/${encodeURIComponent(id)}/cancel`, { cancel_at_cycle_end: atPeriodEnd && s.status === 'active' && s.remaining_count > 0 });
}
export async function cancelSubscription(id, atPeriodEnd = true) {
  const s = await cancelAt(id, atPeriodEnd);
  await rpc('sync_subscription', { p_razorpay_id: id, p_status: s.status, p_paid_count: 0, p_start: null, p_end: null, p_cancelling: true });
}

const checked = new Map();
/** Confirms a plan at Razorpay has the price we show. Used by the owner page and before each checkout. */
export async function checkRazorpayPlan(razorpayPlanId, price) {
  if (checked.get(razorpayPlanId) === price) return;
  const p = await razorpay(`/plans/${encodeURIComponent(razorpayPlanId)}`);
  if (p.item?.amount !== price || p.item?.currency !== 'INR' || p.period !== 'monthly' || p.interval !== 1)
    throw new HttpError(409, 'plan_mismatch', `That Razorpay plan is not a monthly plan for ₹${price / 100}.`);
  checked.set(razorpayPlanId, price);
}

/** Test cards are public knowledge, so in Test Mode only the owner can check out. Everyone else would get a free plan. */
const requireBuyer = async (req, _res, next) =>
  next(!testMode || (await rpc('is_owner', { p_user: req.account.id })) ? undefined : new HttpError(503, 'payments_off', 'Paid plans are not open yet.'));
const requirePayments = (_req, _res, next) => next(paymentsOn ? undefined : new HttpError(503, 'payments_off', 'Paid plans are not open yet.'));

export const billing = express.Router();
billing.use(requireAccount, requirePayments);

billing.post('/subscribe', requireBuyer, async (req, res) => {
  const plan = (await getPlans()).find((p) => p.id === req.body?.plan && p.price > 0);
  if (!plan) throw new HttpError(400, 'bad_plan', 'Please choose Plus or Pro.');
  if (!plan.onSale || !plan.razorpayPlanId) throw new HttpError(503, 'payments_off', `${plan.name} is not on sale yet.`);
  // An earlier checkout may have been paid after its page was closed. Ask Razorpay before opening another.
  const earlier = await settle(req.account.id);
  const me = await overview(req.account.id);
  if (!me || me.suspended) throw new HttpError(403, 'suspended', 'This account is paused. Please contact support.');
  if (me.usage.rank >= plan.rank) throw new HttpError(409, 'already_subscribed', `You already have ${me.usage.planName}.${me.subscription?.cancelling ? ' You can subscribe again once it ends.' : ''}`);
  if (earlier.some((s) => s.status !== 'created')) throw new HttpError(409, 'payment_processing', 'Your last payment is still being confirmed. Your plan switches on by itself, so please do not pay again.');
  await checkRazorpayPlan(plan.razorpayPlanId, plan.price);

  let id = await rpc('open_checkout', { p_user: req.account.id, p_plan: plan.id });
  if (!id) {
    ({ id } = await razorpay('/subscriptions', {
      plan_id: plan.razorpayPlanId, total_count: 60, customer_notify: true, expire_by: Math.floor(Date.now() / 1000) + 24 * 3600, notes: { funpies_user: req.account.id, funpies_plan: plan.id },
    }));
    await rpc('start_subscription', { p_user: req.account.id, p_plan: plan.id, p_razorpay_id: id });
  }
  res.json({ keyId, subscriptionId: id, planName: plan.name, price: plan.price, prefill: { name: me.name, email: me.email ?? '', contact: me.phone ? `+${me.phone.replace(/^\+/, '')}` : '' } });
});

/** Asks Razorpay about every unfinished checkout, and returns the ones that are still unfinished. */
async function settle(user) {
  for (const s of await openCheckouts(user)) {
    try {
      // Paid while nobody was looking: add the payment to the history now. The webhook may still bring it again, which changes nothing.
      if ((await syncSubscription(s.id))?.paidUntil) for (const i of (await razorpay(`/invoices?subscription_id=${encodeURIComponent(s.id)}`)).items ?? []) if (i.payment_id) await savePayment(i.payment_id, s.id);
    } catch (err) { console.error('Checkout check failed:', err.message); } // one lost checkout must not block the rest
  }
  return openCheckouts(user);
}
/** For a page that was refreshed or closed before it heard back. The answer comes from Razorpay, never from the browser. */
billing.post('/check', async (req, res) => {
  const open = await settle(req.account.id);
  res.json({ processing: open.some((s) => s.status !== 'created'), account: await overview(req.account.id) });
});

billing.post('/verify', async (req, res) => {
  const { subscriptionId, paymentId, signature } = req.body ?? {};
  const ours = typeof subscriptionId === 'string' && (await rpc('find_subscription', { p_razorpay_id: subscriptionId }));
  if (!ours || ours.userId !== req.account.id) throw new HttpError(404, 'not_found', 'We could not find that subscription.');
  if (!matches(`${paymentId}|${subscriptionId}`, keySecret, signature)) throw new HttpError(400, 'bad_signature', 'This payment could not be verified. If money left your account, it will show up here shortly.');
  await savePayment(paymentId, subscriptionId);
  await syncSubscription(subscriptionId);
  const account = await overview(req.account.id);
  res.json({ active: account.usage.plan === ours.plan, account }); // active is false while the bank is still confirming
});

billing.post('/cancel', async (req, res) => {
  const { subscription: s } = await overview(req.account.id);
  if (!s || s.cancelling) throw new HttpError(409, 'nothing_to_cancel', 'There is no active subscription to cancel.');
  await cancelSubscription(s.id);
  res.json(await overview(req.account.id));
});

const lastCheck = new Map();
/** A renewal whose webhook went missing is picked up when its owner next visits. */
export async function catchUp(account) {
  const s = account?.subscription;
  if (!paymentsOn || !s || s.cancelling || new Date(s.paidUntil) > new Date() || !['active', 'pending'].includes(s.status)) return account;
  if (Date.now() - (lastCheck.get(s.id) ?? 0) < 5 * 60_000) return account;
  lastCheck.set(s.id, Date.now());
  await syncSubscription(s.id).catch((err) => console.error('Renewal check failed:', err.message));
  return overview(account.id);
}

/** Razorpay calls this. The signature covers the raw bytes, so it runs before any JSON parsing. */
export const razorpayWebhook = [express.raw({ type: '*/*', limit: '1mb' }), async (req, res) => {
  if (!paymentsOn) return res.status(503).end();
  if (!Buffer.isBuffer(req.body) || !matches(req.body, webhookSecret, req.get('x-razorpay-signature'))) return res.status(400).json({ message: 'Bad signature' });
  const event = JSON.parse(req.body.toString('utf8')), eventId = req.get('x-razorpay-event-id');
  if (!eventId) return res.status(400).json({ message: 'Missing event id' });
  if (!(await rpc('begin_webhook', { p_event_id: eventId, p_type: event.event, p_payload: event }))) return res.json({ repeated: true });
  try {
    // The message only says where to look. The facts are read back from Razorpay.
    const subscriptionId = event.payload?.subscription?.entity?.id ?? null, paymentId = event.payload?.payment?.entity?.id;
    if (paymentId) await savePayment(paymentId, subscriptionId ?? undefined);
    if (subscriptionId) await syncSubscription(subscriptionId);
    await rpc('end_webhook', { p_event_id: eventId });
    res.json({ ok: true });
  } catch (err) {
    await rpc('end_webhook', { p_event_id: eventId, p_error: err.message }).catch(() => {});
    res.status(500).json({ message: 'Will retry' }); // Razorpay sends it again
  }
}];
