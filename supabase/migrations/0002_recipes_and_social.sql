-- FUNPIES recipes, likes, comments, saves, meal plans, chats and limits.
-- Run after 0001, in the Supabase SQL editor. It only adds: no existing table, policy or row is changed.
-- Safe to run again.
--
-- As in 0001, browsers cannot read or write any of this directly. The FUNPIES server calls the functions below.

begin;

-- Stop, and change nothing, if a table with one of these names already belongs to something else.
do $$ declare t record;
begin
  for t in select * from (values ('recipes', 'cache_key'), ('recipe_likes', 'recipe_id'), ('recipe_saves', 'recipe_id'), ('recipe_comments', 'author_name'), ('meal_plans', 'data'),
    ('buzo_chats', 'turns'), ('food_photos', 'fetched_at'), ('daily_usage', 'count'), ('rate_limits', 'started_at'), ('ai_jobs', 'job_key')) v(name, col) loop
    if to_regclass('public.' || t.name) is not null
      and not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t.name and column_name = t.col) then
      raise exception 'A different table called "%" already exists. Nothing was changed.', t.name;
    end if;
  end loop;
end $$;

-- json, not jsonb, keeps the order in which a recipe was written.
create table if not exists public.recipes (
  id bigint generated always as identity primary key,
  slug text not null unique,
  source text not null check (source in ('kitchen', 'ai')),
  kind text not null,
  name text not null,
  data json not null,
  photo json,
  cache_key text not null unique,
  listed boolean not null default true,       -- personalised recipes stay off the public list
  created_at timestamptz not null default now()
);
create index if not exists recipes_by_time on public.recipes (created_at desc, id) where listed;

create table if not exists public.recipe_likes (
  recipe_id bigint not null references public.recipes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (recipe_id, user_id)
);
create table if not exists public.recipe_saves (
  user_id uuid not null references auth.users (id) on delete cascade,
  recipe_id bigint not null references public.recipes (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);
create table if not exists public.recipe_comments (
  id bigint generated always as identity primary key,
  recipe_id bigint not null references public.recipes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  author_name text not null check (length(author_name) between 1 and 30),
  body text not null check (length(body) between 1 and 600),
  created_at timestamptz not null default now()
);
create index if not exists comments_by_recipe on public.recipe_comments (recipe_id, created_at desc);
create index if not exists comments_by_user on public.recipe_comments (user_id, created_at desc);

create table if not exists public.meal_plans (  -- public.plans holds the subscription plans
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  data json not null,
  created_at timestamptz not null default now()
);
create index if not exists meal_plans_by_user on public.meal_plans (user_id, created_at desc);

create table if not exists public.buzo_chats (  -- forgotten after a day
  user_id uuid primary key references auth.users (id) on delete cascade,
  turns json not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.food_photos (title text primary key, data json, fetched_at timestamptz not null default now());
create table if not exists public.daily_usage (day text primary key, count int not null check (count >= 0));
create table if not exists public.rate_limits (key text primary key, started_at timestamptz not null default now(), hits int not null);
create table if not exists public.ai_jobs (     -- one row per person and request, so a refresh joins instead of paying twice
  id uuid not null default gen_random_uuid() unique,
  user_id uuid not null references auth.users (id) on delete cascade,
  job_key text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  result json,
  error json,
  primary key (user_id, job_key)
);

------------------------------------------------------------------ recipes

create or replace function public.recipe_social(p_recipe bigint, p_user uuid) returns json
language sql stable set search_path = '' as $$
  select json_build_object(
    'likes', (select count(*) from public.recipe_likes where recipe_id = p_recipe), 'comments', (select count(*) from public.recipe_comments where recipe_id = p_recipe),
    'liked', exists (select 1 from public.recipe_likes where recipe_id = p_recipe and user_id = p_user), 'saved', exists (select 1 from public.recipe_saves where recipe_id = p_recipe and user_id = p_user))
$$;

/* The small version of a recipe, for lists. */
create or replace function public.recipe_card(r public.recipes, p_user uuid) returns json
language sql stable set search_path = '' as $$
  select json_build_object('slug', r.slug, 'source', r.source, 'kind', r.kind, 'name', r.name, 'photo', r.photo, 'createdAt', floor(extract(epoch from r.created_at) * 1000)::bigint,
    'social', public.recipe_social(r.id, p_user), 'tagline', r.data -> 'tagline', 'cuisine', r.data -> 'cuisine', 'difficulty', r.data -> 'difficulty', 'diets', r.data -> 'diets',
    'minutes', (r.data ->> 'prepMinutes')::numeric + (r.data ->> 'cookMinutes')::numeric, 'calories', r.data -> 'nutrition' -> 'calories', 'protein', r.data -> 'nutrition' -> 'protein')
$$;
create or replace function public.list_recipes(p_user uuid default null) returns json
language sql stable set search_path = '' as $$
  select coalesce(json_agg(public.recipe_card(r, p_user) order by r.created_at desc, r.id), '[]')
  from (select * from public.recipes where listed and kind <> 'not_food' order by created_at desc, id limit 300) r
$$;
create or replace function public.list_saved(p_user uuid) returns json
language sql stable set search_path = '' as $$
  select coalesce(json_agg(public.recipe_card(r, p_user) order by s.created_at desc), '[]') from public.recipe_saves s join public.recipes r on r.id = s.recipe_id where s.user_id = p_user
$$;
create or replace function public.get_recipe(p_slug text, p_user uuid default null) returns json
language sql stable set search_path = '' as $$
  select json_build_object('slug', slug, 'source', source, 'photo', photo, 'food', data, 'social', public.recipe_social(id, p_user)) from public.recipes where slug = p_slug
$$;
/* The first recipe that matches one of the keys, in the order given. */
create or replace function public.find_recipe(p_keys json) returns json
language sql stable set search_path = '' as $$
  select json_build_object('slug', r.slug, 'photo', r.photo) from json_array_elements_text(p_keys) with ordinality k(key, n) join public.recipes r on r.cache_key = k.key order by k.n limit 1
$$;
/* Keeps the first copy when two people ask for the same new dish at once. */
create or replace function public.save_recipe(p_slug text, p_source text, p_food json, p_photo json, p_key text, p_listed boolean) returns text
language plpgsql set search_path = '' as $$
declare try_slug text := p_slug; found_slug text;
begin
  for i in 1..5 loop
    begin
      insert into public.recipes (slug, source, kind, name, data, photo, cache_key, listed)
        values (try_slug, p_source, p_food ->> 'kind', p_food ->> 'name', p_food, p_photo, p_key, p_listed) on conflict (cache_key) do nothing;
      select slug into found_slug from public.recipes where cache_key = p_key;
      return found_slug;
    exception when unique_violation then try_slug := p_slug || '-' || substr(md5(gen_random_uuid()::text), 1, 6);
    end;
  end loop;
  raise exception 'Could not find a free address for this recipe';
end $$;

------------------------------------------------------------------ likes, saves and comments

create or replace function public.toggle_recipe(p_slug text, p_user uuid, p_what text) returns json
language plpgsql set search_path = '' as $$
declare rid bigint; gone int;
begin
  select id into rid from public.recipes where slug = p_slug;
  if rid is null then return null; end if;
  if p_what = 'like' then
    delete from public.recipe_likes where recipe_id = rid and user_id = p_user; get diagnostics gone = row_count;
    if gone = 0 then insert into public.recipe_likes (recipe_id, user_id) values (rid, p_user) on conflict do nothing; end if;
  elsif p_what = 'save' then
    delete from public.recipe_saves where recipe_id = rid and user_id = p_user; get diagnostics gone = row_count;
    if gone = 0 then insert into public.recipe_saves (recipe_id, user_id) values (rid, p_user) on conflict do nothing; end if;
  else raise exception 'Unknown action';
  end if;
  return public.recipe_social(rid, p_user);
end $$;

/* Never returns who wrote a comment, only their chosen name and whether it is yours. */
create or replace function public.list_comments(p_slug text, p_user uuid default null) returns json
language sql stable set search_path = '' as $$
  select json_build_object(
    'me', coalesce((select author_name from public.recipe_comments where user_id = p_user order by created_at desc limit 1), (select left(display_name, 30) from public.profiles where id = p_user), ''),
    'comments', coalesce((select json_agg(json_build_object('id', c.id, 'body', c.body, 'name', c.author_name, 'createdAt', floor(extract(epoch from c.created_at) * 1000)::bigint, 'mine', c.user_id is not distinct from p_user) order by c.created_at desc, c.id desc)
      from (select * from public.recipe_comments where recipe_id = r.id order by created_at desc, id desc limit 200) c), '[]'))
  from public.recipes r where r.slug = p_slug
$$;
create or replace function public.add_comment(p_slug text, p_user uuid, p_name text, p_body text) returns json
language plpgsql set search_path = '' as $$
declare rid bigint; c public.recipe_comments;
begin
  select id into rid from public.recipes where slug = p_slug;
  if rid is null then return null; end if;
  if not exists (select 1 from public.profiles where id = p_user and not suspended) then return json_build_object('refused', true); end if;
  update public.recipe_comments set author_name = p_name where user_id = p_user and author_name <> p_name;  -- a person has one name everywhere
  insert into public.recipe_comments (recipe_id, user_id, author_name, body) values (rid, p_user, p_name, p_body) returning * into c;
  return json_build_object('id', c.id, 'name', c.author_name, 'body', c.body, 'createdAt', floor(extract(epoch from c.created_at) * 1000)::bigint, 'mine', true);
end $$;
create or replace function public.delete_comment(p_id bigint, p_user uuid) returns boolean
language plpgsql set search_path = '' as $$
begin delete from public.recipe_comments where id = p_id and user_id = p_user; return found; end $$;

------------------------------------------------------------------ meal plans and Buzo's chat

create or replace function public.save_meal_plan(p_user uuid, p_data json) returns uuid
language sql set search_path = '' as $$ insert into public.meal_plans (user_id, data) values (p_user, p_data) returning id $$;
create or replace function public.list_meal_plans(p_user uuid) returns json
language sql stable set search_path = '' as $$
  select coalesce(json_agg(json_build_object('id', id, 'createdAt', floor(extract(epoch from created_at) * 1000)::bigint, 'data', data) order by created_at desc), '[]')
  from (select * from public.meal_plans where user_id = p_user order by created_at desc limit 20) m
$$;
create or replace function public.delete_meal_plan(p_id uuid, p_user uuid) returns boolean
language plpgsql set search_path = '' as $$
begin delete from public.meal_plans where id = p_id and user_id = p_user; return found; end $$;

create or replace function public.read_chat(p_user uuid) returns json
language sql stable set search_path = '' as $$ select coalesce((select turns from public.buzo_chats where user_id = p_user and updated_at > now() - interval '24 hours'), '[]') $$;
create or replace function public.write_chat(p_user uuid, p_turns json) returns void
language plpgsql set search_path = '' as $$
begin
  insert into public.buzo_chats (user_id, turns) values (p_user, p_turns) on conflict (user_id) do update set turns = excluded.turns, updated_at = now();
  delete from public.buzo_chats where updated_at < now() - interval '24 hours';
end $$;
create or replace function public.clear_chat(p_user uuid) returns void
language sql set search_path = '' as $$ delete from public.buzo_chats where user_id = p_user $$;

------------------------------------------------------------------ photos

create or replace function public.get_photos(p_titles json) returns json
language sql stable set search_path = '' as $$
  select coalesce(json_agg(json_build_object('title', title, 'photo', data, 'fresh', fetched_at > now() - interval '30 days')), '[]') from public.food_photos where title in (select json_array_elements_text(p_titles))
$$;
create or replace function public.put_photos(p_rows json) returns void
language sql set search_path = '' as $$
  insert into public.food_photos (title, data) select distinct on (x ->> 'title') x ->> 'title', x -> 'photo' from json_array_elements(p_rows) x
  on conflict (title) do update set data = excluded.data, fetched_at = now()
$$;

------------------------------------------------------------------ limits, shared by every copy of the server

/* Counts one try. True while the person is within p_max tries per p_seconds. */
create or replace function public.allow_hit(p_key text, p_max int, p_seconds int) returns boolean
language plpgsql set search_path = '' as $$
declare n int;
begin
  insert into public.rate_limits as r (key, hits) values (p_key, 1) on conflict (key) do update set
    hits = case when r.started_at < now() - make_interval(secs => p_seconds) then 1 else least(r.hits + 1, 1000000) end,
    started_at = case when r.started_at < now() - make_interval(secs => p_seconds) then now() else r.started_at end
  returning hits into n;
  if random() < .01 then delete from public.rate_limits where started_at < now() - interval '2 hours'; end if;
  return n <= p_max;
end $$;

/* Takes one from today's allowance for the whole site. False when it is used up. */
create or replace function public.take_daily(p_day text, p_max int) returns boolean
language plpgsql set search_path = '' as $$
declare n int;
begin
  if p_max < 1 then return false; end if;
  insert into public.daily_usage as d (day, count) values (p_day, 1) on conflict (day) do update set count = d.count + 1 where d.count < p_max returning count into n;
  return n is not null;
end $$;

/* Starts a piece of AI work, or finds the same one already being written. After six minutes it counts as lost. */
create or replace function public.start_ai_job(p_user uuid, p_key text) returns json
language plpgsql set search_path = '' as $$
declare new_id uuid := gen_random_uuid(); got uuid;
begin
  delete from public.ai_jobs where started_at < now() - interval '1 day';
  insert into public.ai_jobs as j (id, user_id, job_key) values (new_id, p_user, p_key) on conflict (user_id, job_key) do update
    set id = new_id, started_at = now(), finished_at = null, result = null, error = null where j.finished_at is not null or j.started_at < now() - interval '6 minutes'
  returning id into got;
  if got is not null then return json_build_object('mine', true, 'id', got); end if;
  return (select json_build_object('mine', false, 'id', id) from public.ai_jobs where user_id = p_user and job_key = p_key);
end $$;
create or replace function public.finish_ai_job(p_id uuid, p_result json default null, p_error json default null) returns void
language sql set search_path = '' as $$ update public.ai_jobs set finished_at = now(), result = p_result, error = p_error where id = p_id $$;
create or replace function public.read_ai_job(p_id uuid) returns json
language sql stable set search_path = '' as $$
  select json_build_object('state', case when error is not null then 'failed' when finished_at is not null then 'done' when started_at < now() - interval '6 minutes' then 'lost' else 'running' end, 'result', result, 'error', error)
  from public.ai_jobs where id = p_id
$$;

------------------------------------------------------------------ permissions

do $$ declare t text; f regprocedure;
begin
  foreach t in array array['recipes', 'recipe_likes', 'recipe_saves', 'recipe_comments', 'meal_plans', 'buzo_chats', 'food_photos', 'daily_usage', 'rate_limits', 'ai_jobs'] loop
    execute format('alter table public.%I enable row level security', t);   -- and no policies: browsers can read nothing
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in (
    'recipe_social', 'recipe_card', 'list_recipes', 'list_saved', 'get_recipe', 'find_recipe', 'save_recipe', 'toggle_recipe', 'list_comments', 'add_comment', 'delete_comment',
    'save_meal_plan', 'list_meal_plans', 'delete_meal_plan', 'read_chat', 'write_chat', 'clear_chat', 'get_photos', 'put_photos', 'allow_hit', 'take_daily', 'start_ai_job', 'finish_ai_job', 'read_ai_job') loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

commit;
notify pgrst, 'reload schema';
