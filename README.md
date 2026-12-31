# FUNPIES

AI recipes, food discovery and meal planning. React, Tailwind CSS, Framer Motion and Three.js in front; Express, SQLite and the Claude API behind.

## Run it

Needs Node 24 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. Everything except Buzo and the other AI features works straight away.

## Connect Buzo, the AI chef

1. Create an API key at https://platform.claude.com (usage is billed to that account).
2. Copy `.env.example` to `.env` and paste the key after `ANTHROPIC_API_KEY=`.
3. Restart the site.

On your own computer you can sign in with `ant auth login` instead of using a key (ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart).

The key stays on the server and is never sent to browsers. `.env` is ignored by git.
Each finished recipe is stored, so the same search is only paid for once. `.env.example` lists the daily and hourly limits and the model setting.
Buzo's chat keeps one conversation per visitor for 24 hours, then deletes it. Chat messages and recipes have separate limits.
The default model, Claude Opus 5.6, requires 30-day data retention at Anthropic.

## Accounts, plans and payments

[SETUP.md](SETUP.md) explains Supabase, Google and Apple login, phone codes, Razorpay and the owner dashboard, step by step.

## Put it online

FUNPIES runs on Vercel, and every push to `main` on GitHub deploys it. [SETUP.md](SETUP.md) has the steps. `vercel.json` holds the build settings.
It also runs on any ordinary Node host: `npm run build`, then `npm start`. Everything people create is kept in Supabase, so the host needs no disk.

Without the Supabase values, the site is a read-only preview of the starter recipes.

## Where things are

| Folder | Contents |
| --- | --- |
| `server/` | API routes (`app.js`), storage (`store.js`), AI prompts (including Buzo's personality in `ai.js`) and schemas, starter recipes |
| `server/accounts.js`, `billing.js`, `admin.js` | Logins, Razorpay and the owner dashboard |
| `api/index.js`, `vercel.json` | How Vercel runs the API |
| `supabase/migrations/` | Database tables, limits and access rules |
| `shared/` | Diets, meals, fruit and vegetable data used by both sides |
| `src/pages/` | One file per page |
| `src/components/` | Logo, layout, recipe view, charts, likes, comments, sharing |
| `src/components/buzo/` | Buzo's chat, pop-up, homepage section and signature |
| `src/three/` | The 3D food on the homepage, and Buzo herself (`Buzo.jsx`) |
| `src/styles.css` | Colours, type and shared styles |

Likes, comments, saves, meal plans and chat belong to an account, and are deleted with it.
