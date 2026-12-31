-- FUNPIES accounts, plans, usage limits and billing.
-- Run once in the Supabase SQL editor, or with `supabase db push`.
--
-- Rule of the house: browsers never write here. They can only read their own rows.
-- Every change goes through the FUNPIES server, which calls the functions below with the secret key.

create table public.plans (
  id text primary key check (id in ('free', 'plus', 'pro')),
  name text not null,
  rank int not null unique,
  price_paise int not null check (price_paise >= 0),
  generations int not null check (generations > 0),
  period text not null check (period in ('day', 'month')),
  razorpay_plan_id text unique,
  on_sale boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.plans (id, name, rank, price_paise, generations, period) values
  ('free', 'Free', 0, 0, 4, 'day'),
  ('plus', 'Funpies Plus', 1, 14900, 50, 'month'),
  ('pro', 'Funpies Pro', 2, 29900, 150, 'month');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (length(display_name) <= 40),
  avatar_url text,
  email text,
  phone text,
  language text not null default 'en' check (length(language) <= 12),
  diet text not null default '' check (length(diet) <= 40),
  avoid text not null default '' check (length(avoid) <= 120),
  suspended boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('owner')),
  created_at timestamptz not null default now()
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  plan_id text not null references public.plans (id),
  razorpay_subscription_id text not null unique,
  status text not null default 'created',
  paid_count int not null default 0,
  period_start timestamptz,            -- both are set only after a verified payment
  paid_until timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index subscriptions_by_user on public.subscriptions (user_id, paid_until desc);

create table public.usage_counters (
  user_id uuid not null references auth.users (id) on delete cascade,
  period_key text not null,
  used int not null check (used >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, period_key)
);

create table public.recipe_generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('recipe', 'meal_plan')),
  query text not null,
  options jsonb not null default '{}',
  plan_id text not null references public.plans (id),
  period_key text not null,
  status text not null default 'running' check (status in ('running', 'succeeded', 'failed')),
  title text,
  slug text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index generations_by_user on public.recipe_generations (user_id, created_at desc);
create index generations_by_time on public.recipe_generations (created_at);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  razorpay_payment_id text not null unique,   -- the same payment can never be recorded twice
  amount_paise int not null,
  currency text not null,
  status text not null check (status in ('created', 'authorized', 'failed', 'captured', 'refunded')),
  method text,
  error text,
  paid_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index payments_by_user on public.payments (user_id, paid_at desc);
create index payments_by_time on public.payments (paid_at desc);

create table public.webhook_events (
  event_id text primary key,                  -- Razorpay's own id, so repeats are ignored
  type text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error text
);

create table public.admin_log (
  id bigint generated always as identity primary key,
  admin_id uuid references auth.users (id) on delete set null,
  action text not null,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);

------------------------------------------------------------------ new accounts

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, avatar_url, email, phone)
  values (new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, ''), '@', 1), ''), 40),
    new.raw_user_meta_data ->> 'avatar_url', new.email, new.phone)
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create function public.handle_user_contact_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = new.email, phone = new.phone where id = new.id;
  return new;
end $$;
create trigger on_auth_user_updated after update of email, phone on auth.users for each row execute function public.handle_user_contact_change();

-- People who signed up before this file was run.
insert into public.profiles (id, display_name, email, phone)
select id, left(split_part(coalesce(email, ''), '@', 1), 40), email, phone from auth.users on conflict do nothing;

------------------------------------------------------------------ plans and limits

/* The plan a person is on right now, and the counting period they are in.
   Paid access needs a verified payment. A renewal gets two days to arrive. */
create function public.entitlement(p_user uuid)
returns table (plan_id text, plan_name text, rank int, generations int, period text, period_key text, resets_at timestamptz, subscription_id uuid)
language sql stable set search_path = '' as $$
  select * from ((select p.id, p.name, p.rank, p.generations, p.period,
      'sub:' || s.id || ':' || extract(epoch from s.period_start)::bigint, s.paid_until, s.id
    from public.subscriptions s join public.plans p on p.id = s.plan_id
    where s.user_id = p_user and s.paid_until is not null
      and (s.paid_until > now() or (s.status in ('active', 'pending') and not s.cancel_at_period_end and s.paid_until > now() - interval '2 days'))
    order by p.rank desc, s.paid_until desc limit 1)
  union all
  (select p.id, p.name, p.rank, p.generations, p.period,
      'day:' || to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD'),
      (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '1 day') at time zone 'Asia/Kolkata', null::uuid
    from public.plans p where p.id = 'free')) as options order by 3 desc limit 1
$$;

create function public.usage_now(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('plan', e.plan_id, 'planName', e.plan_name, 'rank', e.rank, 'limit', e.generations, 'period', e.period,
    'used', least(coalesce(c.used, 0), e.generations), 'remaining', greatest(e.generations - coalesce(c.used, 0), 0), 'resetsAt', e.resets_at)
  from public.entitlement(p_user) e
  left join public.usage_counters c on c.user_id = p_user and c.period_key = e.period_key
$$;

/* Marks a generation as finished. A failed one is given back, once. */
create function public.finish_generation(p_id uuid, p_ok boolean, p_title text default null, p_slug text default null) returns boolean
language plpgsql set search_path = '' as $$
declare g public.recipe_generations;
begin
  update public.recipe_generations
    set status = case when p_ok then 'succeeded' else 'failed' end, title = p_title, slug = p_slug, finished_at = now()
    where id = p_id and status = 'running' returning * into g;
  if g.id is null then return false; end if;
  if not p_ok then
    update public.usage_counters set used = greatest(used - 1, 0), updated_at = now() where user_id = g.user_id and period_key = g.period_key;
  end if;
  return true;
end $$;

/* Takes one generation, or says why not. The lock puts simultaneous requests
   from one person in a queue, so the limit cannot be passed by asking in parallel. */
create function public.reserve_generation(p_user uuid, p_kind text, p_query text, p_options jsonb default '{}') returns jsonb
language plpgsql set search_path = '' as $$
declare e record; n int; new_id uuid; stale uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  if not exists (select 1 from public.profiles where id = p_user and not suspended) then
    return jsonb_build_object('ok', false, 'reason', 'suspended');
  end if;
  -- Anything still "running" after ten minutes was cut off by a restart: give it back.
  for stale in select id from public.recipe_generations where user_id = p_user and status = 'running' and created_at < now() - interval '10 minutes' loop
    perform public.finish_generation(stale, false);
  end loop;
  if (select count(*) from public.recipe_generations where user_id = p_user and status = 'running') >= 2 then
    return jsonb_build_object('ok', false, 'reason', 'busy', 'usage', public.usage_now(p_user));
  end if;
  select * into e from public.entitlement(p_user);
  insert into public.usage_counters as c (user_id, period_key, used) values (p_user, e.period_key, 1)
    on conflict (user_id, period_key) do update set used = c.used + 1, updated_at = now() where c.used < e.generations
    returning used into n;
  if n is null then
    return jsonb_build_object('ok', false, 'reason', 'limit_reached', 'usage', public.usage_now(p_user));
  end if;
  insert into public.recipe_generations (user_id, kind, query, options, plan_id, period_key)
    values (p_user, p_kind, left(p_query, 200), p_options, e.plan_id, e.period_key) returning id into new_id;
  return jsonb_build_object('ok', true, 'id', new_id, 'usage', public.usage_now(p_user));
end $$;

------------------------------------------------------------------ account pages

create function public.account_overview(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id, 'name', p.display_name, 'avatar', p.avatar_url, 'email', p.email, 'phone', p.phone, 'language', p.language, 'diet', p.diet, 'avoid', p.avoid,
    'suspended', p.suspended, 'since', p.created_at, 'role', (select role from public.user_roles r where r.user_id = p.id),
    'usage', public.usage_now(p.id),
    'subscription', (select jsonb_build_object('id', s.razorpay_subscription_id, 'plan', s.plan_id, 'status', s.status, 'paidUntil', s.paid_until, 'cancelling', s.cancel_at_period_end)
      from public.subscriptions s join public.plans pl on pl.id = s.plan_id
      where s.user_id = p.id and s.paid_until > now() - interval '30 days' order by (s.paid_until > now()) desc, pl.rank desc, s.paid_until desc limit 1))
  from public.profiles p where p.id = p_user
$$;

create function public.update_profile(p_user uuid, p_changes jsonb) returns jsonb
language plpgsql set search_path = '' as $$
begin
  update public.profiles set
    display_name = coalesce(p_changes ->> 'name', display_name), language = coalesce(p_changes ->> 'language', language),
    diet = coalesce(p_changes ->> 'diet', diet), avoid = coalesce(p_changes ->> 'avoid', avoid) where id = p_user;
  return public.account_overview(p_user);
end $$;

create function public.account_history(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'generations', coalesce((select jsonb_agg(g) from (select id, kind, query, title, slug, status, created_at as "createdAt" from public.recipe_generations where user_id = p_user order by created_at desc limit 50) g), '[]'),
    'payments', coalesce((select jsonb_agg(y) from (select x.razorpay_payment_id as id, x.amount_paise as amount, x.currency, x.status, x.method, x.paid_at as "paidAt", s.plan_id as plan
      from public.payments x left join public.subscriptions s on s.id = x.subscription_id where x.user_id = p_user order by x.paid_at desc limit 50) y), '[]'))
$$;

create function public.list_plans() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'rank', rank, 'price', price_paise, 'generations', generations, 'period', period, 'razorpayPlanId', razorpay_plan_id, 'onSale', on_sale) order by rank) from public.plans
$$;

------------------------------------------------------------------ billing

create function public.start_subscription(p_user uuid, p_plan text, p_razorpay_id text) returns void
language sql set search_path = '' as $$
  insert into public.subscriptions (user_id, plan_id, razorpay_subscription_id) values (p_user, p_plan, p_razorpay_id)
$$;

/* An unpaid checkout from the last day that can be reused, so retrying does not create extra subscriptions. */
create function public.open_checkout(p_user uuid, p_plan text) returns text
language sql stable set search_path = '' as $$
  select razorpay_subscription_id from public.subscriptions
  where user_id = p_user and plan_id = p_plan and status = 'created' and created_at > now() - interval '20 hours' order by created_at desc limit 1
$$;

create function public.find_subscription(p_razorpay_id text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('userId', user_id, 'plan', plan_id, 'status', status, 'paidCount', paid_count, 'paidUntil', paid_until, 'cancelling', cancel_at_period_end)
  from public.subscriptions where razorpay_subscription_id = p_razorpay_id
$$;

/* Copies what Razorpay reports. Paid time only moves forward when a new payment has been counted,
   so repeated, late or out-of-order messages change nothing. */
create function public.sync_subscription(p_razorpay_id text, p_status text, p_paid_count int, p_start timestamptz, p_end timestamptz, p_cancelling boolean default null) returns jsonb
language plpgsql set search_path = '' as $$
begin
  update public.subscriptions set
    period_start = case when p_paid_count > paid_count and p_end is not null then p_start else period_start end,
    paid_until = case when p_paid_count > paid_count and p_end is not null then p_end else paid_until end,
    paid_count = greatest(paid_count, p_paid_count),
    status = p_status,
    cancel_at_period_end = coalesce(p_cancelling, cancel_at_period_end) or p_status = 'cancelled',
    updated_at = now()
  where razorpay_subscription_id = p_razorpay_id;
  return public.find_subscription(p_razorpay_id);
end $$;

/* Ends paid access now: used after a full refund, or when a higher plan takes over. */
create function public.end_access(p_razorpay_id text) returns void
language sql set search_path = '' as $$
  update public.subscriptions set paid_until = least(paid_until, now()), cancel_at_period_end = true, updated_at = now() where razorpay_subscription_id = p_razorpay_id
$$;

create function public.lower_subscriptions(p_razorpay_id text) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(o.razorpay_subscription_id), '[]')
  from public.subscriptions s join public.plans sp on sp.id = s.plan_id
  join public.subscriptions o on o.user_id = s.user_id and o.id <> s.id and o.paid_until > now()
  join public.plans op on op.id = o.plan_id and op.rank < sp.rank
  where s.razorpay_subscription_id = p_razorpay_id and s.paid_until > now()
$$;

/* Statuses only move forward: a late "failed" can never undo a captured payment. */
create function public.record_payment(p_payment_id text, p_subscription text, p_amount int, p_currency text, p_status text, p_method text, p_error text, p_paid_at timestamptz) returns void
language sql set search_path = '' as $$
  insert into public.payments as x (razorpay_payment_id, subscription_id, user_id, amount_paise, currency, status, method, error, paid_at)
  select p_payment_id, s.id, s.user_id, p_amount, p_currency, p_status, p_method, p_error, p_paid_at
  from (select 1) one left join public.subscriptions s on s.razorpay_subscription_id = p_subscription
  on conflict (razorpay_payment_id) do update set
    status = excluded.status, method = coalesce(excluded.method, x.method), error = excluded.error,
    user_id = coalesce(x.user_id, excluded.user_id), subscription_id = coalesce(x.subscription_id, excluded.subscription_id)
  where array_position(array['created', 'failed', 'authorized', 'captured', 'refunded'], excluded.status) >= array_position(array['created', 'failed', 'authorized', 'captured', 'refunded'], x.status)
$$;

/* True when this event still needs handling. */
create function public.begin_webhook(p_event_id text, p_type text, p_payload jsonb) returns boolean
language plpgsql set search_path = '' as $$
begin
  insert into public.webhook_events (event_id, type, payload) values (p_event_id, p_type, p_payload) on conflict (event_id) do nothing;
  return exists (select 1 from public.webhook_events where event_id = p_event_id and processed_at is null);
end $$;
create function public.end_webhook(p_event_id text, p_error text default null) returns void
language sql set search_path = '' as $$
  update public.webhook_events set processed_at = case when p_error is null then now() end, error = left(p_error, 500) where event_id = p_event_id
$$;

------------------------------------------------------------------ owner dashboard (the server checks the role first)

create function public.is_owner(p_user uuid) returns boolean
language sql stable set search_path = '' as $$ select exists (select 1 from public.user_roles where user_id = p_user and role = 'owner') $$;

create function public.admin_overview() returns jsonb
language sql stable set search_path = '' as $$
  with ist as (select (now() at time zone 'Asia/Kolkata')::date as today),
  people as (select p.id, (select e.plan_id from public.entitlement(p.id) e) as plan from public.profiles p),
  days as (select generate_series(today - 29, today, interval '1 day')::date as day from ist),
  gen as (select (created_at at time zone 'Asia/Kolkata')::date as day, count(*) as n from public.recipe_generations where status = 'succeeded' and created_at > now() - interval '62 days' group by 1),
  paid as (select (paid_at at time zone 'Asia/Kolkata')::date as day, amount_paise from public.payments where status = 'captured')
  select jsonb_build_object(
    'users', (select count(*) from people),
    'newUsers', (select count(*) from public.profiles where created_at > now() - interval '30 days'),
    'byPlan', (select jsonb_object_agg(pl.id, (select count(*) from people where plan = pl.id)) from public.plans pl),
    'generations', (select count(*) from public.recipe_generations where status = 'succeeded'),
    'generationsToday', coalesce((select n from gen, ist where day = today), 0),
    'generationsMonth', coalesce((select sum(n) from gen, ist where day >= date_trunc('month', today)), 0),
    'activeSubscriptions', (select count(*) from public.subscriptions where status in ('active', 'pending') and paid_until > now()),
    'revenue', coalesce((select sum(amount_paise) from paid), 0),
    'revenueMonth', coalesce((select sum(amount_paise) from paid, ist where day >= date_trunc('month', today)), 0),
    'failedPayments', (select count(*) from public.payments where status = 'failed' and paid_at > now() - interval '30 days'),
    'stuckWebhooks', (select count(*) from public.webhook_events where processed_at is null),
    'daily', (select jsonb_agg(jsonb_build_object('day', d.day, 'generations', coalesce(g.n, 0), 'revenue', coalesce((select sum(amount_paise) from paid where day = d.day), 0)) order by d.day) from days d left join gen g on g.day = d.day))
$$;

create function public.admin_users(p_search text default '', p_offset int default 0) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(u), '[]') from (
    select p.id, p.display_name as name, p.email, p.phone, p.suspended, p.created_at as "since", public.usage_now(p.id) as usage,
      public.is_owner(p.id) as owner, (select count(*) from public.recipe_generations g where g.user_id = p.id and g.status = 'succeeded') as generations
    from public.profiles p
    where p_search = '' or strpos(lower(concat_ws(' ', p.display_name, p.email, p.phone)), lower(p_search)) > 0
    order by p.created_at desc limit 50 offset greatest(p_offset, 0)) u
$$;

create function public.admin_billing() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'subscriptions', coalesce((select jsonb_agg(s) from (select x.razorpay_subscription_id as id, x.plan_id as plan, x.status, x.paid_until as "paidUntil", x.cancel_at_period_end as cancelling, p.display_name as name, p.email, p.phone
      from public.subscriptions x left join public.profiles p on p.id = x.user_id where x.status <> 'created' order by x.updated_at desc limit 100) s), '[]'),
    'payments', coalesce((select jsonb_agg(y) from (select x.razorpay_payment_id as id, x.amount_paise as amount, x.currency, x.status, x.method, x.error, x.paid_at as "paidAt", p.display_name as name, p.email, p.phone
      from public.payments x left join public.profiles p on p.id = x.user_id order by x.paid_at desc limit 100) y), '[]'))
$$;

create function public.admin_suspend(p_admin uuid, p_user uuid, p_suspended boolean) returns boolean
language plpgsql set search_path = '' as $$
begin
  if public.is_owner(p_user) then return false; end if;
  update public.profiles set suspended = p_suspended where id = p_user;
  if not found then return false; end if;
  insert into public.admin_log (admin_id, action, detail) values (p_admin, case when p_suspended then 'suspend' else 'restore' end, jsonb_build_object('user', p_user));
  return true;
end $$;

create function public.admin_update_plan(p_admin uuid, p_plan text, p_generations int, p_on_sale boolean, p_razorpay_plan_id text) returns jsonb
language plpgsql set search_path = '' as $$
begin
  update public.plans set generations = p_generations, on_sale = p_on_sale, razorpay_plan_id = nullif(p_razorpay_plan_id, ''), updated_at = now() where id = p_plan;
  insert into public.admin_log (admin_id, action, detail) values (p_admin, 'plan', jsonb_build_object('plan', p_plan, 'generations', p_generations, 'onSale', p_on_sale, 'razorpayPlanId', p_razorpay_plan_id));
  return public.list_plans();
end $$;

create function public.admin_note(p_admin uuid, p_action text, p_detail jsonb) returns void
language sql set search_path = '' as $$ insert into public.admin_log (admin_id, action, detail) values (p_admin, p_action, p_detail) $$;

------------------------------------------------------------------ permissions

alter table public.plans enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.usage_counters enable row level security;
alter table public.recipe_generations enable row level security;
alter table public.payments enable row level security;
alter table public.webhook_events enable row level security;
alter table public.admin_log enable row level security;

revoke all on public.plans, public.profiles, public.user_roles, public.subscriptions, public.usage_counters,
  public.recipe_generations, public.payments, public.webhook_events, public.admin_log from anon, authenticated;
grant select on public.profiles, public.user_roles, public.subscriptions, public.usage_counters, public.recipe_generations, public.payments to authenticated;
grant select (id, name, rank, price_paise, generations, period, on_sale) on public.plans to anon, authenticated;
grant all on public.plans, public.profiles, public.user_roles, public.subscriptions, public.usage_counters,
  public.recipe_generations, public.payments, public.webhook_events, public.admin_log to service_role;

create policy "anyone can see plans" on public.plans for select to anon, authenticated using (true);
create policy "own profile" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "own role" on public.user_roles for select to authenticated using ((select auth.uid()) = user_id);
create policy "own subscriptions" on public.subscriptions for select to authenticated using ((select auth.uid()) = user_id);
create policy "own usage" on public.usage_counters for select to authenticated using ((select auth.uid()) = user_id);
create policy "own generations" on public.recipe_generations for select to authenticated using ((select auth.uid()) = user_id);
create policy "own payments" on public.payments for select to authenticated using ((select auth.uid()) = user_id);
-- webhook_events and admin_log have no policies, so browsers can read nothing there.

-- None of the functions above may be called from a browser.
do $$ declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in (
    'handle_new_user', 'handle_user_contact_change', 'entitlement', 'usage_now', 'finish_generation', 'reserve_generation', 'account_overview', 'update_profile', 'account_history',
    'list_plans', 'start_subscription', 'open_checkout', 'find_subscription', 'sync_subscription', 'end_access', 'lower_subscriptions', 'record_payment', 'begin_webhook', 'end_webhook',
    'is_owner', 'admin_overview', 'admin_users', 'admin_billing', 'admin_suspend', 'admin_update_plan', 'admin_note') loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
