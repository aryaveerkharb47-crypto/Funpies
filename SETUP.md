# Opening accounts and payments

The site runs without any of this. Each part switches itself on when its values are in `.env` and the site is restarted.
Never paste a secret into a chat, an email or a file other than `.env`.

## 1. Buzo (AI)

`ANTHROPIC_API_KEY` from https://platform.claude.com. See the README.

## 2. Accounts (Supabase)

1. Create a project at https://supabase.com. Choose a region close to your users, such as Mumbai.
2. Open **SQL Editor** and run the files in `supabase/migrations/` in order, each in a new query: `0001_accounts_and_billing.sql` (once only), `0002_recipes_and_social.sql`, then `0003_starter_recipes.sql`. The last two are safe to repeat.
3. From **Project Settings > API Keys**, fill in `.env`:
   - `SUPABASE_URL`: the project URL
   - `SUPABASE_PUBLISHABLE_KEY`: starts with `sb_publishable_`
   - `SUPABASE_SECRET_KEY`: starts with `sb_secret_`. Server only.
4. In **Authentication > URL Configuration**, set the Site URL to your address and add these redirect URLs: `http://localhost:5173/**` and `https://your-domain/**`.
5. Restart the site. Email login works now.

Before launch, set up your own email sender under **Authentication > Emails > SMTP**. Supabase's built-in one is only meant for testing and sends very few emails.

Other login methods appear on the login page by themselves once they are enabled under **Authentication > Sign In / Providers**:

| Method | What it needs |
| --- | --- |
| Google | An OAuth client from Google Cloud Console |
| Apple | A paid Apple Developer account, a Services ID and a key. The Apple secret expires and must be renewed every six months |
| Phone code and phone password | Enable the Phone provider and add an SMS provider such as Twilio or MessageBird. Messages cost money, and India requires DLT registration for SMS |

### Make yourself the owner

1. Sign up on your own site, with your own password or login method. Confirm the email, or enter the phone code.
2. In the project folder run:

```bash
npm run make-owner -- you@example.com
```

A phone number works too. Your dashboard now shows an **Owner dashboard** button. Add `--remove` to take access away.

Keep **Confirm email** switched on (Authentication > Sign In / Providers > Email), so nobody can register your address before you do. Google and Apple verify email addresses themselves.

## 3. Payments (Razorpay)

FUNPIES sells monthly plans with Razorpay **Subscriptions**. No database change is needed. Start in **Test Mode**: no real money moves, and only the owner's account can check out, because Razorpay's test cards are public.

1. In the Razorpay dashboard, switch to **Test Mode**.
2. In **Subscriptions > Plans**, create two plans that repeat every 1 month: Funpies Plus at ₹149 and Funpies Pro at ₹299. Copy both plan IDs. If Subscriptions is missing, ask Razorpay to enable it for the account.
3. In **Account & Settings > API Keys**, create a test key. Put it in the host's settings as `RAZORPAY_KEY_ID` (starts with `rzp_test_`) and `RAZORPAY_KEY_SECRET`.
4. In **Webhooks**, add `https://your-domain/api/webhooks/razorpay`. Make up a long random secret and use the same one as `RAZORPAY_WEBHOOK_SECRET`. Tick all `subscription.*` events, `payment.captured`, `payment.failed` and `refund.processed`.
5. Redeploy. `/api/health` should say `"payments":"test"`.
6. Log in as the owner. In **Owner dashboard > Plans**, paste the two plan IDs. Each is checked against the price before it is saved.
7. Buy a plan from the pricing page with a card from Razorpay's test card list. On the test bank page, a code of 4 to 10 digits succeeds and a shorter one fails.

### Real payments

Only the Razorpay account holder should decide this. Before it: publish your terms, privacy, refund and contact pages, and move to a Vercel plan that allows commercial use.

1. Cancel any test subscriptions in the Razorpay dashboard while it is still in Test Mode. A test plan on the owner's account then ends on its paid date.
2. In Razorpay's **Live Mode**, repeat steps 2 to 4 with live plans, live keys and a live webhook. Test and live never share plans, keys or webhooks.
3. Add `PAYMENTS_LIVE_APPROVED` with the value `yes`. Without it, live keys do nothing.
4. Redeploy, then paste the live plan IDs into **Owner dashboard > Plans**.

To stop new sales at once, remove `PAYMENTS_LIVE_APPROVED` and redeploy. Existing subscriptions are managed in the Razorpay dashboard.

## 4. Going live on Vercel

1. Run any new files in `supabase/migrations/` **before** pushing code that needs them.
2. In Vercel, import the GitHub repository. `vercel.json` already sets the framework, build and output, so leave those boxes alone. The root directory is blank.
3. Add the values from `.env` under **Settings > Environment Variables**. Mark every secret as Sensitive. `TRUST_PROXY`, `PORT` and `NODE_ENV` are not needed on Vercel.
4. Under **Settings > Functions**, choose the region closest to your Supabase project. Then redeploy, because changed settings only reach new deployments.
5. Open `https://your-domain/api/health`. It should say `"accounts":true` and `"database":"ready"`. `ai` and `payments` turn true once their keys are in place.
6. In Supabase, **Authentication > URL Configuration**, set the Site URL to your live address and add `https://your-domain/**` to the redirect URLs. Keep the localhost one.

- Vercel's free Hobby plan is for personal, non-commercial use. Move to a paid plan before charging anyone. Free Supabase projects pause after about a week without activity.
- Preview deployments use the same database as the live site if you give them the same Supabase values. Limit the values to Production, or use a second Supabase project for previews.
- Razorpay asks for public pages with your terms, privacy policy, refund and cancellation policy, and contact details. These need your real business details, so they are not included.
- The Razorpay webhook address is `https://your-domain/api/webhooks/razorpay`. Payments stay off until all three Razorpay values are set and both plan IDs are saved in the owner dashboard.

## How limits are enforced

- The database takes a generation before the AI starts, under a lock for that person, and returns it if the AI fails.
- Free counts per day in Indian time. Plus and Pro count per paid month.
- A plan starts only after Razorpay confirms a captured payment, through its API. Browser messages and screenshots are never trusted.
- Browsers can only read their own rows. Every change goes through the server.
