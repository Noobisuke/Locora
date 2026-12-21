# Locora feature status

Legend: **TESTED** = executed with evidence in this environment. **NOT TESTED** = code exists, needs a live database / credentials / device to verify.

## Checks run locally
- `services/api`: `npm run typecheck` ✅, `npm test` ✅ (8/8 unit tests: Razorpay signatures + email domain checks).
- `apps/web`: `npm run typecheck` ✅, `npm run build` ✅ (all routes build; 19 routes incl. wishlist, addresses, help).
- `apps/mobile`: `npm run typecheck` ✅, `npx expo-doctor` ✅ (20/20 checks), `npx expo export --platform web` ✅.
- `services/api` `npm run smoke` is an end-to-end suite that needs the API running against a development database - **NOT TESTED** here.

| Area | Feature | Status |
|---|---|---|
| Foundation | Prisma schema, seed script, env validation, health endpoint | Migrations present (init + email verification + drop product flag). Use Supabase Postgres and run `npm run db:deploy` per `docs/DEPLOYMENT.md`. |
| Auth | Register, login, /me, bcrypt, JWT, rate limit, role never from signup | Implemented; requires live DB/email to test end-to-end |
| Auth | Email verification (6-digit code, Brevo in production, dev code on screen locally) | Implemented; unverified accounts cannot log in; `BREVO_API_KEY` + `MAIL_FROM_EMAIL` required in production |
| Auth | Password reset (token logic) | Implemented; uses the same Brevo email configuration |
| Catalog | Categories, product list (search/filter/sort/paging/featured), details | Implemented; seeded catalogue uses real CC0 StockSnap photos |
| Customer | Addresses, server cart + totals, wishlist | Implemented (web + mobile where noted) |
| Orders | COD checkout, atomic stock, idempotency, per-store sub-orders, history, cancel | Implemented |
| Payments | Razorpay create/verify/webhook/idempotent/expiry | Needs your Razorpay test keys for end-to-end test |
| Payments | Signature verification functions | **TESTED** (unit tests) |
| Payments | Refunds / cancel paid online order | NOT IMPLEMENTED |
| Seller | Apply, store profile, logo upload, dashboard, product CRUD, image upload (Cloudinary), inventory, fulfillment | Implemented on web; Cloudinary keys needed for uploads |
| Admin | Stats, users, approvals, product moderation, orders, audit log, delivery assignment | Implemented on web |
| Delivery | Partner approval, assigned deliveries, status flow, COD paid on delivery | Implemented on web |
| Reviews | Verified-buyer reviews + average | Implemented |
| Website | Home (hero, categories, featured, trust strip), search/filter, product + reviews, cart, checkout, orders, account, wishlist, addresses, help, login/register/verify, seller, admin, delivery | Builds clean; responsive CSS visually checked on desktop and tablet widths |
| Mobile | Branded home (debounced search, categories, product cards), product, cart, checkout (COD), orders, profile, wishlist, addresses, login/register/verify | Typechecks + Expo web export; release build needs EAS |
| Mobile | Seller/admin/delivery screens, Razorpay, profile photo | NOT IMPLEMENTED (web only) |
| Hosting | Supabase Postgres (pooled runtime + direct migrations), API serverless entry (Vercel-ready), web env docs, mobile EAS config + web fallback for SecureStore | Configured; see `docs/DEPLOYMENT.md` |
| Other | Notifications, coupons, maps/nearby-by-distance, area selector | NOT IMPLEMENTED |

Next step: set the Supabase `DATABASE_URL` and `DIRECT_URL` in `services/api/.env`, then run `npm run db:deploy` and `npm run db:seed`. See `docs/DEPLOYMENT.md` for live hosting.
