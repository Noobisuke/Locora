# Deploying Locora (web + API + mobile)

Locora is live at:

| Part | URL / host |
|---|---|
| Website | https://mylocora.vercel.app |
| API | https://mylocoraapi.vercel.app/api |
| API health check | https://mylocoraapi.vercel.app/api/health |
| Database | Supabase Postgres |
| Images | Cloudinary (optional for seller uploads); seeded catalogue uses real CC0 stock photos from StockSnap.io (hotlinked from their CDN) |
| Email (verification codes) | Brevo (**required in production** or signup returns 503) |

Deployables:

| Part | Folder | Recommended host | Notes |
|---|---|---|---|
| API (Express + Prisma) | `services/api` | **Vercel** (single serverless function) or Render/Railway/Fly | Vercel-ready: `src/index.ts` exports the Express app and skips `app.listen` when `VERCEL` is set |
| Website (Next.js) | `apps/web` | **Vercel** | Static/client-rendered pages; needs `NEXT_PUBLIC_API_URL` at build time |
| Mobile (Expo) | `apps/mobile` | **EAS Build** (Android/iOS) + optional static web export | Needs `EXPO_PUBLIC_API_URL` at build time |

Do not commit `.env` / `.env.local` files. The repo's root `.gitignore` ignores them.

---

## 0. Database on Supabase (do this first)

1. Create a project at https://supabase.com and pick the region closest to your users (for India, Mumbai `ap-south-1`).
2. Open **Project Settings -> Database -> Connection string** and copy both URLs:
   - **Transaction pooler** (port `6543`): this is `DATABASE_URL`. Append `?pgbouncer=true&connection_limit=1` if it is not already there. Prisma uses this fast pooled connection from serverless functions.
   - **Session pooler** (port `5432`) or the direct connection: this is `DIRECT_URL`. Prisma migrations use it. If the direct connection is IPv6-only on your network, use the Session pooler URL.
   - Copy the exact host shown in your dashboard. If the password has special characters, URL-encode them (for example `@` becomes `%40`).
3. Put both URLs in `services/api/.env` (local) and in the Vercel API project's environment variables (production).
4. Apply the migrations from `services/api`:

```bash
cd services/api
npm install
npm run db:deploy
```

Fresh database: `npm run db:deploy` applies all migrations in order. The migrations are:
- `20261028131626_init` - all core tables.
- `20261031000000_email_verification` - adds `User.emailVerifiedAt` and the `EmailOtp` table. It is idempotent (`IF NOT EXISTS`) and grandfathers existing accounts by setting `emailVerifiedAt = createdAt`.
- `20261101000000_drop_product_flag` - drops the unused legacy product flag column.

5. Optional initial data (catalogue + first admin): set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `services/api/.env`, then run `npm run db:seed` from your machine. Set `NODE_ENV=development` while seeding because the script refuses to run when `NODE_ENV=production`. The script creates 6 categories, the `Locora Store` store account with 48 products, and the admin account if configured. It prints a generated store password once if `SEED_STORE_PASSWORD` is not set. After seeding, remove `SEED_ADMIN_PASSWORD` from production and use a strong `SEED_STORE_PASSWORD` (or change the seeded store password via your own env).

Moving existing data from another Postgres host to Supabase: either run the seed above on a fresh Supabase project, or export/import with `pg_dump` / `pg_restore` using the Supabase `DIRECT_URL`, then run `npm run db:deploy`.

**Never share your database URL** (it contains your password).

---

## 1. API on Vercel

1. In Vercel, **Add New -> Project**, import the repository, and set **Root Directory** to `services/api`.
2. Framework Preset should be detected as **Express**. Leave Build Command / Output Directory at their defaults. Vercel builds the function from `src/index.ts` and runs `npm install` (which triggers `prisma generate` via `postinstall`). `package.json` declares `"type": "commonjs"` and the Prisma generator includes `rhel-openssl-3.0.x`.
3. Add Environment Variables (Production) to the API project (`mylocoraapi`):

| Variable | Value / notes |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Supabase **Transaction pooler** URL (port 6543) with `?pgbouncer=true&connection_limit=1` |
| `DIRECT_URL` | Supabase **Session pooler** / direct URL (port 5432), required by the Prisma schema |
| `JWT_SECRET` | NEW long random string, 32+ chars |
| `JWT_EXPIRES_IN` | `7d` (optional) |
| `CORS_ORIGINS` | `https://mylocora.vercel.app` - comma-separated exact origins. Wildcards such as `https://*.vercel.app` are supported for preview deployments. |
| `WEB_URL` | `https://mylocora.vercel.app` (used in password-reset emails) |
| `BREVO_API_KEY` | Brevo API key - **required** in production for signup verification emails |
| `MAIL_FROM_EMAIL` | Verified sender address in Brevo |
| `MAIL_FROM_NAME` | `Locora` |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Required for seller image uploads in production (upload endpoint returns 503 without them) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` | Only when online payments go live |

4. Deploy, then open https://mylocoraapi.vercel.app/api/health -> `{"status":"ok","database":"up"}`.
5. Make sure `https://mylocora.vercel.app` is in `CORS_ORIGINS`; otherwise the browser blocks requests.

### How the Vercel/serverless differences are handled
- `src/index.ts` calls `app.listen()` and starts the expiry timer **only when `VERCEL` is not set** (local/Render/Railway).
- On Vercel, `src/app.ts` runs the unpaid-order expiry job opportunistically (at most once per 5 minutes per instance) before order/cart/product requests.
- Webhooks (`POST /api/payments/razorpay/webhook`) are registered before `express.json()` so the raw body is preserved for signature checks.
- `app.set("trust proxy", 1)` is enabled in production so rate limiting sees real client IPs.

### Deploying the API on Render / Railway / Fly instead
- Build command: `npm run build`; start command: `npm start`; health check: `/api/health`.
- Set the same environment variables as above.

---

## 2. Email verification (Brevo)

New signups receive a 6-digit code by email and **cannot log in until they verify it**. Login with an unverified account sends a fresh code and returns `EMAIL_NOT_VERIFIED`.

1. Create a free Brevo account at https://www.brevo.com.
2. Verify a sender address under **Senders, Domains & Dedicated IPs -> Senders** (or authenticate your domain). Use that address as `MAIL_FROM_EMAIL`.
3. Create an API key under **SMTP & API -> API keys**.
4. Add `BREVO_API_KEY`, `MAIL_FROM_EMAIL` and `MAIL_FROM_NAME` to the Vercel API environment and redeploy.
5. Test on https://mylocora.vercel.app: register a new email, check the inbox and spam folder for the code (valid for 10 minutes), try logging in before verifying (it must be refused with "Please verify your email to continue"), then enter the code and confirm login works.

Local development without Brevo keys: the verify screen shows the code on screen instead of emailing it. In production, missing email configuration makes signup return 503 instead of silently creating an unverified account.

---

## 3. Website on Vercel

1. **Add New -> Project**, same repository, **Root Directory** = `apps/web`.
2. Framework Preset: **Next.js** (auto-detected). Build: `npm run build`.
3. Environment Variables (Production) for the web project:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://mylocoraapi.vercel.app/api` |

> `NEXT_PUBLIC_*` values are baked into the browser bundle. After changing one, redeploy. Trailing slashes are normalised automatically. The code fallback in `apps/web/src/lib/api.ts` also uses `https://mylocoraapi.vercel.app/api`.

4. Deploy and open https://mylocora.vercel.app. Test: browse products, register (email verification code), add to cart, place an order.
5. For Vercel preview deployments, either add `https://*.vercel.app` to the API's `CORS_ORIGINS` or add each preview origin.

---

## 4. Mobile app (Expo + EAS)

### Prerequisites
- `npm install -g eas-cli` (or use `npx eas-cli@latest`), an Expo account, and an Apple/Google developer account for store releases.
- Before publishing, change `ios.bundleIdentifier` and `android.package` in `apps/mobile/app.json` from the default `com.locora.app` to an identifier you own (they must be unique on the stores).

### Configure the API URL
The API URL is bundled at build time. All EAS profiles in `apps/mobile/eas.json` already set:

```env
EXPO_PUBLIC_API_URL=https://mylocoraapi.vercel.app/api
```

- `apps/mobile/.env` also points at `https://mylocoraapi.vercel.app/api` for Expo Go and local dev.
- If the API domain changes, update `apps/mobile/.env`, every profile in `apps/mobile/eas.json`, and the fallback in `apps/mobile/lib/api.ts`, then rebuild.
- Never use `http://192.168.x.x`, `10.0.2.2` or `localhost` for release builds; those only work on your LAN/emulator.
- Mobile apps are not subject to browser CORS, but iOS/Android release builds require HTTPS.

### Build
```bash
cd apps/mobile
npm install
eas login
eas init                 # links the project and writes extra.eas.projectId
eas build --platform android --profile preview      # installable APK
eas build --platform android --profile production   # AAB for Google Play
eas build --platform ios --profile production       # needs an Apple Developer account
```
Submit with `eas submit`.

### Mobile as a web app (optional)
The mobile app also runs in the browser (SecureStore falls back to `localStorage` on web):

```bash
cd apps/mobile
npx expo export --platform web     # writes ./dist
```
Deploy the `dist/` folder to any static host (Vercel/Netlify/Cloudflare Pages). Remember `EXPO_PUBLIC_API_URL` is baked into the export, and the API's `CORS_ORIGINS` must include that host.

---

## 5. Payments (Razorpay)
1. Complete merchant onboarding/KYC first.
2. Test everything in **Test Mode**: `RAZORPAY_KEY_ID=rzp_test_...`, `RAZORPAY_KEY_SECRET`, and a webhook pointing to `https://mylocoraapi.vercel.app/api/payments/razorpay/webhook` for `payment.captured`, `order.paid`, `refund.processed` with `RAZORPAY_WEBHOOK_SECRET`.
3. Only then switch to Live keys and make one small real payment + refund.

---

## 6. Go-live checklist
- [ ] `npm run typecheck` and `npm test` pass in `services/api`; `npm run typecheck` + `npm run build` pass in `apps/web`; `npm run typecheck` + `npx expo-doctor` pass in `apps/mobile`.
- [ ] Supabase `DATABASE_URL` and `DIRECT_URL` set on Vercel; `npm run db:deploy` applied all migrations.
- [ ] Vercel web project has `NEXT_PUBLIC_API_URL=https://mylocoraapi.vercel.app/api` and was redeployed after setting it.
- [ ] Vercel API project has `CORS_ORIGINS=https://mylocora.vercel.app` and `WEB_URL=https://mylocora.vercel.app`.
- [ ] Initial admin created with a strong password; `SEED_ADMIN_PASSWORD` is not left in production.
- [ ] Rotate every secret that was ever committed or shared (including any `JWT_SECRET` / database passwords in `.env` files).
- [ ] Brevo sender verified and signup -> email code -> verify -> login works on https://mylocora.vercel.app.
- [ ] HTTPS on web and API; https://mylocoraapi.vercel.app/api/health monitored.
- [ ] Privacy Policy, Terms of Service, refund/cancellation policy, and support contact published (required by Razorpay and app stores).
- [ ] Dependency audit (`npm audit`) reviewed.
