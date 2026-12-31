import express from 'express';
import { z } from 'zod';
import { getPlans, HttpError, requireAccount, rpc } from './accounts.js';
import { cancelSubscription, checkRazorpayPlan, paymentsOn, paymentsState, syncSubscription } from './billing.js';

/** Owner-only. The role is read from the database on every request, and outsiders get a plain 404. */
export const admin = express.Router();
admin.use(requireAccount, async (req, _res, next) => {
  if (!(await rpc('is_owner', { p_user: req.account.id }))) throw new HttpError(404, 'not_found', 'Not found');
  next();
});
const read = (schema, value) => { const r = schema.safeParse(value); if (!r.success) throw new HttpError(400, 'bad_input', 'Please check the values and try again.'); return r.data; };

admin.get('/overview', async (_req, res) => res.json({ ...(await rpc('admin_overview')), paymentsOn, paymentsState }));
admin.get('/users', async (req, res) => {
  const { search, offset } = read(z.object({ search: z.string().trim().max(80).default(''), offset: z.coerce.number().int().min(0).default(0) }), req.query);
  res.json(await rpc('admin_users', { p_search: search, p_offset: offset }));
});
admin.post('/users/:id/suspend', async (req, res) => {
  const done = await rpc('admin_suspend', { p_admin: req.account.id, p_user: read(z.uuid(), req.params.id), p_suspended: read(z.boolean(), req.body?.suspended) });
  if (!done) throw new HttpError(409, 'refused', 'Owner accounts cannot be paused.');
  res.json({ ok: true });
});
admin.get('/billing', async (_req, res) => res.json(await rpc('admin_billing')));
admin.post('/subscriptions/:id/:action', async (req, res) => {
  const id = read(z.string().regex(/^sub_\w+$/), req.params.id), action = read(z.enum(['refresh', 'cancel', 'cancel-now']), req.params.action);
  if (!paymentsOn) throw new HttpError(503, 'payments_off', 'Payments are not set up yet.');
  action === 'refresh' ? await syncSubscription(id) : await cancelSubscription(id, action === 'cancel');
  await rpc('admin_note', { p_admin: req.account.id, p_action: `subscription ${action}`, p_detail: { id } });
  res.json(await rpc('admin_billing'));
});
admin.get('/plans', async (_req, res) => res.json(await getPlans(true)));
admin.put('/plans/:id', async (req, res) => {
  const plan = (await getPlans(true)).find((p) => p.id === req.params.id);
  if (!plan) throw new HttpError(404, 'not_found', 'Not found');
  const input = read(z.object({ generations: z.number().int().min(1).max(10_000), onSale: z.boolean(), razorpayPlanId: z.string().trim().regex(/^(plan_\w+)?$/).default('') }), req.body);
  if (input.razorpayPlanId) {
    if (!paymentsOn) throw new HttpError(503, 'payments_off', 'Add the Razorpay keys first, so the plan can be checked.');
    await checkRazorpayPlan(input.razorpayPlanId, plan.price);
  }
  await rpc('admin_update_plan', { p_admin: req.account.id, p_plan: plan.id, p_generations: input.generations, p_on_sale: input.onSale, p_razorpay_plan_id: input.razorpayPlanId });
  res.json(await getPlans(true));
});
