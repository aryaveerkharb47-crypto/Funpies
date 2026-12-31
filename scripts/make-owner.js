/**
 * Gives an existing, verified account access to the owner dashboard.
 *   npm run make-owner -- you@example.com
 *   npm run make-owner -- +919876543210
 *   npm run make-owner -- you@example.com --remove
 * It needs the Supabase secret key from .env, so only someone who controls the project can run it.
 */
import { createClient } from '@supabase/supabase-js';

const fail = (message) => { console.error(message); process.exit(1); };
const [who, flag] = process.argv.slice(2);
const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
if (!who) fail('Say which account: npm run make-owner -- you@example.com');
if (!url || !key) fail('Add SUPABASE_URL and SUPABASE_SECRET_KEY to .env first. See SETUP.md.');

const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const byEmail = who.includes('@');
let wanted = byEmail ? who.trim().toLowerCase() : who.replace(/\D/g, '');
if (!byEmail && wanted.length === 10) wanted = `91${wanted}`;

let user;
for (let page = 1; !user; page++) {
  const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) fail(`Supabase did not accept the request: ${error.message}`);
  user = data.users.find((u) => (byEmail ? u.email?.toLowerCase() === wanted : u.phone?.replace(/\D/g, '') === wanted));
  if (data.users.length < 1000) break;
}
if (!user) fail('No account with that email or number. Sign up on your own site first, then run this again.');

if (flag === '--remove') {
  const { error } = await sb.from('user_roles').delete().eq('user_id', user.id);
  if (error) fail(error.message);
  console.log('Owner access removed.');
} else {
  if (!(byEmail ? user.email_confirmed_at : user.phone_confirmed_at)) fail('That account is not verified yet. Open the confirmation email or enter the phone code, then run this again.');
  const { error } = await sb.from('user_roles').upsert({ user_id: user.id, role: 'owner' }, { onConflict: 'user_id' });
  if (error) fail(`${error.message}\nHas the database file in supabase/migrations been run?`);
  console.log(`Done. This account is now an owner (created ${new Date(user.created_at).toLocaleString('en-IN')}).`);
  console.log('Log in on the site and open My dashboard > Owner dashboard.');
}
