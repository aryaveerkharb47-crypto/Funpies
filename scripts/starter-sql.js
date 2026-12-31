// Writes the starter recipes as SQL, from server/data/recipes.js. It does not connect to anything.
//   npm run starter-sql
import { writeFileSync } from 'node:fs';
import { starters } from '../server/starters.js';

const quote = (v) => `'${String(v).replaceAll("'", "''")}'`;
const rows = starters.map((s) => `(${quote(s.slug)}, 'kitchen', ${quote(s.food.kind)}, ${quote(s.food.name)}, ${quote(JSON.stringify(s.food))}, ${s.photo ? quote(JSON.stringify(s.photo)) : 'null'}, ${quote(s.key)})`);
writeFileSync('supabase/migrations/0003_starter_recipes.sql', `-- The ${rows.length} FUNPIES starter recipes. Made by scripts/starter-sql.js, so edit server/data/recipes.js instead.
-- Run after 0002. Safe to run again: recipes that are already there are left as they are.
insert into public.recipes (slug, source, kind, name, data, photo, cache_key) values
${rows.join(',\n')}
on conflict do nothing;
`);
console.log(`${rows.length} recipes written to supabase/migrations/0003_starter_recipes.sql`);
