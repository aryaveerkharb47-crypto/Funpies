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

```bash
npm run build
npm start
```

Use a host that runs Node and has a permanent disk, because recipes, likes, comments, saves and meal plans live in `data/funpies.db` (change the folder with `DATA_DIR`). Set `ANTHROPIC_API_KEY` in the host's secret settings, and `TRUST_PROXY=1` if the host puts a proxy in front.

## Where things are

| Folder | Contents |
| --- | --- |
| `server/` | API routes, database, AI prompts (including Buzo's personality in `ai.js`) and schemas, starter recipes |
| `server/accounts.js`, `billing.js`, `admin.js` | Logins, Razorpay and the owner dashboard |
| `supabase/migrations/` | Database tables, limits and access rules |
| `shared/` | Diets, meals, fruit and vegetable data used by both sides |
| `src/pages/` | One file per page |
| `src/components/` | Logo, layout, recipe view, charts, likes, comments, sharing |
| `src/components/buzo/` | Buzo's chat, pop-up, homepage section and signature |
| `src/three/` | The 3D food on the homepage, and Buzo herself (`Buzo.jsx`) |
| `src/styles.css` | Colours, type and shared styles |

Guests are recognised by a private cookie. When they log in, their saves, likes, comments, plans and chat move into their account.
