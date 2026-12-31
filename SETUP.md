# Opening accounts and payments

The site runs without any of this. Each part switches itself on when its values are in `.env` and the site is restarted.
Never paste a secret into a chat, an email or a file other than `.env`.

## 1. Buzo (AI)

`ANTHROPIC_API_KEY` from https://platform.claude.com. See the README.

## 2. Accounts (Supabase)

1. Create a project at https://supabase.com. Choose a region close to your users, such as Mumbai.
2. Open **SQL Editor**, paste all of `supabase/migrations/0001_accounts_and_billing.sql`, and run it once.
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

Do all of this in **Test Mode** first, then repeat it in Live Mode with the live keys.

1. Create an account at https://razorpay.com, complete KYC, and ask for **Subscriptions** to be enabled. UPI Autopay, cards and net banking mandates are switched on by Razorpay for each account.
2. In **Subscriptions > Plans**, create two monthly plans: Funpies Plus at ₹149 and Funpies Pro at ₹299. Copy both plan IDs.
3. In **Account & Settings > API Keys**, create a key. Fill in `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
4. In **Account & Settings > Webhooks**, add `https://your-domain/api/webhooks/razorpay`. Make up a long random secret and use the same one as `RAZORPAY_WEBHOOK_SECRET`. Tick all `subscription.*` events, `payment.captured`, `payment.failed` and `refund.processed`.
5. Restart the site. In **Owner dashboard > Plans**, paste the two plan IDs. They are checked against the price before they are saved.

Razorpay cannot reach `localhost`. To test webhooks on your computer, use a tunnel such as `cloudflared` or `ngrok`, or test on a staging site.

## 4. Going live

- Host on a service that runs Node 24 or newer with HTTPS and a permanent disk for `data/`. Put every secret in the host's secret settings.
- `npm run build`, then `npm start`. Set `TRUST_PROXY=1` if the host uses a proxy.
- Razorpay asks for public pages with your terms, privacy policy, refund and cancellation policy, and contact details. These need your real business details, so they are not included.
- On a live site, recipe creation stays closed until accounts work. This prevents unlimited use of your AI key by mistake.

## How limits are enforced

- The database takes a generation before the AI starts, under a lock for that person, and returns it if the AI fails.
- Free counts per day in Indian time. Plus and Pro count per paid month.
- A plan starts only after Razorpay confirms a captured payment, through its API. Browser messages and screenshots are never trusted.
- Browsers can only read their own rows. Every change goes through the server.
