# Locora - E-Commerce App for Local Users
*Everything Around You, Your City, Your Store.*

**Status:** API, website and mobile app all type-check; the website builds for production; the API unit tests pass. Use `npm run smoke` against a development database after setup to check the full order flow.

Docs: [docs/STATUS.md](docs/STATUS.md) · [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) · [docs/API.md](docs/API.md) · docs/ER_DIAGRAM.md · docs/LIMITATIONS_AND_CREDENTIALS.md · docs/UI_SPEC.md

## Live deployment

| Part | URL |
|---|---|
| Website | https://mylocora.vercel.app |
| API | https://mylocoraapi.vercel.app/api |
| API health check | https://mylocoraapi.vercel.app/api/health |
| Database | Supabase Postgres (transaction pooler for queries, session pooler for migrations) |

The website and mobile app point at the live API out of the box:
- Website: `NEXT_PUBLIC_API_URL=https://mylocoraapi.vercel.app/api` (also the built-in fallback in `apps/web/src/lib/api.ts`)
- Mobile: `EXPO_PUBLIC_API_URL=https://mylocoraapi.vercel.app/api` in `apps/mobile/.env` and every profile in `apps/mobile/eas.json`
- API: `CORS_ORIGINS=https://mylocora.vercel.app` and `WEB_URL=https://mylocora.vercel.app`

## Quick start (Windows 11 / macOS / Linux)

**You need:** Node.js 20+ (22 LTS recommended) and a PostgreSQL database. Supabase is recommended (free hosted Postgres, see "Database setup with Supabase" below); local PostgreSQL also works.

Run the parts in **separate terminals**.

### 1. API (port 4000)
```powershell
cd services\api
copy .env.example .env          # macOS/Linux: cp .env.example .env
```
Edit `.env`:
- Set `DATABASE_URL` and `DIRECT_URL` to your Supabase (or local PostgreSQL) URLs.
- Set `JWT_SECRET` to any random string of 32+ characters.
- Optionally set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` to create an admin account during seeding.
- Leave `BREVO_API_KEY` / `MAIL_FROM_EMAIL` empty locally: the verify screen will show the 6-digit code on screen. In production they are required so codes are emailed.

```powershell
npm install                     # also runs `prisma generate` automatically
npm run db:deploy               # applies the tables to your database
npm run db:seed                 # categories, admin (if configured), store and catalogue
npm run dev
```
Check your local API at `http://localhost:4000/api/health` -> `{"status":"ok","database":"up"}`.
The live API is at `https://mylocoraapi.vercel.app/api/health`.

### 2. Website (port 3000)
```powershell
cd apps\web
copy .env.example .env.local    # macOS/Linux: cp .env.example .env.local (already points at the live API)
npm install
npm run dev
```
Open `http://localhost:3000` for local development, or use the live site at https://mylocora.vercel.app.

### 3. Mobile app (optional)
```powershell
cd apps\mobile
copy .env.example .env          # already points at the live API
npm install
npx expo start
```
Scan the QR code with **Expo Go** on Android/iOS. The app uses the live HTTPS API, so the phone and PC do not need to be on the same Wi-Fi and no LAN IP is needed.

### Accounts created by the seed
| Role | Email | Password |
|---|---|---|
| Admin | `SEED_ADMIN_EMAIL` in `.env` | `SEED_ADMIN_PASSWORD` in `.env` |
| Store | `SEED_STORE_EMAIL` (default `store@locora.shop`) | `SEED_STORE_PASSWORD` in `.env`, or the random password printed on first seed |
| Customer | register on the website | - |

Customer signup requires email verification: the account receives a 6-digit code, and login only succeeds after the code is entered.

### Checks
- `cd services/api && npm test` - Razorpay + email-check unit tests
- `npm run typecheck` in `services/api`, `apps/web`, `apps/mobile`
- `cd apps/web && npm run build` - production build
- `cd apps/mobile && npx expo-doctor` - Expo config/dependency health check
- `cd services/api && npm run smoke` - end-to-end API test (local API must be running; development database only; needs `SEED_ADMIN_*` in `.env`)

### Common problems
- **"Invalid environment configuration"** on API start: `.env` is missing, `JWT_SECRET` is under 32 characters, or `DATABASE_URL` is empty.
- **Prisma says `DIRECT_URL` / environment variable not found**: set both `DATABASE_URL` and `DIRECT_URL` in `.env` (local Postgres: use the same URL for both).
- **Prisma cannot connect to Supabase**: copy the **Transaction pooler** URL (port 6543, with `?pgbouncer=true&connection_limit=1`) for `DATABASE_URL` and the **Session pooler** URL (port 5432) for `DIRECT_URL`. URL-encode special characters in the password (for example `@` -> `%40`).
- **Website says "Cannot reach the server"**: open https://mylocoraapi.vercel.app/api/health. Set `NEXT_PUBLIC_API_URL=https://mylocoraapi.vercel.app/api` in the Vercel web project and redeploy (the value is baked into the browser bundle). The API's `CORS_ORIGINS` must include `https://mylocora.vercel.app`.
- **Signup returns 503 / "email service is not configured" on live**: set `BREVO_API_KEY` and `MAIL_FROM_EMAIL` in the Vercel API environment and redeploy. `MAIL_FROM_EMAIL` must be a verified sender in Brevo.
- **No verification email received**: check spam, confirm the Brevo sender is verified, and check the API logs for a Brevo error.
- **Mobile app cannot reach the API**: open https://mylocoraapi.vercel.app/api/health in the phone browser. Make sure the phone has internet access. If the API domain ever changes, update `EXPO_PUBLIC_API_URL` in `apps/mobile/.env` and `apps/mobile/eas.json`, then restart Expo with cache cleared.
- **Old database missing `emailVerifiedAt`/`EmailOtp`**: run `npm run db:deploy` (see docs/DEPLOYMENT.md section 0).
- **Seller approved but menu not updated**: open the Become a Seller page once (the role refreshes) or reload.

## Notes
- Money is stored in **paise** (integers). Roles are never accepted from signup requests.
- The seed refuses to run when `NODE_ENV=production`. Configure `SEED_ADMIN_*` only for the initial admin setup, then remove those variables from production.
- Login token is stored in localStorage (web) / SecureStore (native, localStorage fallback on mobile web) (MVP); use httpOnly cookies before production.
- Product photos in the seed are real CC0 stock photos from StockSnap.io (hotlinked from their CDN; internet access needed to display them).
- Production API: `npm run build` then `npm start`, or deploy to Vercel (Express entry auto-detected) - see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Live hosting (quick version)
Full instructions and environment variables are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- **Database:** Supabase project with pooled `DATABASE_URL` and session `DIRECT_URL`. Run `npm run db:deploy` and seed before going live.
- **API:** Vercel project for `services/api` (Root Directory `services/api`, preset Express). Required environment variables: `NODE_ENV=production`, `DATABASE_URL`, `DIRECT_URL`, a new `JWT_SECRET`, `CORS_ORIGINS=https://mylocora.vercel.app`, `WEB_URL=https://mylocora.vercel.app`, `BREVO_API_KEY`, `MAIL_FROM_EMAIL`, `MAIL_FROM_NAME=Locora`.
- **Website:** Vercel project for `apps/web` (Root Directory `apps/web`) with `NEXT_PUBLIC_API_URL=https://mylocoraapi.vercel.app/api`, then redeploy after changing it. Live at https://mylocora.vercel.app.
- **Mobile:** EAS (`apps/mobile/eas.json` already sets `EXPO_PUBLIC_API_URL=https://mylocoraapi.vercel.app/api`). `npx expo export --platform web` also produces a static web build in `apps/mobile/dist`.

## Database setup with Supabase
1. Create a free account at https://supabase.com and create a project in the region nearest your users.
2. Open **Project Settings -> Database -> Connection string** and select the **ORM / Prisma** tab (or copy the individual pooler URLs).
3. Put the connection strings in `services/api/.env`:
   - `DATABASE_URL`: the **Transaction pooler** URL (port `6543`). Make sure it ends with `?pgbouncer=true&connection_limit=1` for Prisma.
   - `DIRECT_URL`: the **Session pooler** URL (port `5432`), used by Prisma migrations.
   If your password contains special characters, URL-encode them. Use the exact host shown in your Supabase dashboard.
4. Run:
   ```powershell
   cd services\api
   npm run db:deploy
   npm run db:seed
   npm run dev
   ```
5. For the live API on Vercel, add the same `DATABASE_URL` and `DIRECT_URL` to the project's environment variables.

Use a separate Supabase project (or separate schema) for development and production. Never commit `.env` or share your database password.

## Fixing local PostgreSQL that "is not running"
- Press Win+R, type `services.msc`, find **postgresql-x64-16** (number may differ), right-click -> **Start**; set Startup type to Automatic.
- Open pgAdmin: if it cannot connect, the service is stopped or the port is not 5432.
- Wrong password: the `.env` password must be the one you set during installation. Special characters (@ : / #) in the password must be URL-encoded (e.g. `@` -> `%40`).

## Razorpay test mode (needs YOUR account)
1. Sign up at https://razorpay.com, open Dashboard -> switch to **Test Mode** -> Account & Settings -> API Keys -> Generate Test Key.
2. Put in `services/api/.env`: `RAZORPAY_KEY_ID=rzp_test_...` and `RAZORPAY_KEY_SECRET=...` then restart the API. (Secret goes ONLY in the backend.)
3. Webhook (needs a public URL; use a tunnel such as ngrok while developing): Dashboard -> Webhooks -> add `https://mylocoraapi.vercel.app/api/payments/razorpay/webhook` for production,
   events `payment.captured`, `order.paid`, `refund.processed`, set a secret, and put it in `RAZORPAY_WEBHOOK_SECRET`.
4. Test with Razorpay's official test cards/UPI from https://razorpay.com/docs/payments/payments/test-card-upi-details/ . No real money moves in test mode.
5. Run the unit tests: `cd services/api && npm test`.
Do NOT switch to Live keys until KYC/merchant activation is complete and you have tested the full flow including webhooks and refunds.

## Automatic end-to-end check (recommended after setup)
With the API running and seeded (use a DEVELOPMENT database only):
```powershell
cd services\api
npm run smoke
```
It registers users, verifies email, browses, orders, cancels, applies as seller, approves via admin, creates a product, races 5 buyers for 1 unit,
runs fulfillment and delivery, and prints PASS/FAIL per check.
