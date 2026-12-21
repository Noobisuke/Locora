# Known limitations and credentials

- No automated refunds. Paid online orders cannot be cancelled by customers; refund manually in the Razorpay dashboard. A payment arriving after auto-cancel is logged as `PAID_BUT_ORDER_CANCELLED` for manual refund.
- Razorpay is not available in the mobile app (needs a development build and `react-native-razorpay`); web checkout only.
- Password reset: token logic and email sending are implemented through Brevo, but there are no web/mobile reset-password pages yet.
- Not implemented: notifications, profile photo upload, coupons/discount codes, seller/admin/delivery screens in the mobile app, real-time order tracking, maps/route optimisation, distance-based "nearby stores" (home shows recent and featured products; no geolocation filtering), location/area selector.
- Delivery fee is a flat rule (Rs 40, free from Rs 499) in `src/lib/pricing.ts`; no per-store fees or taxes/GST invoices.
- Auth token is kept in browser localStorage (XSS risk); production should use httpOnly cookies. No refresh tokens, no 2FA. Email verification with a 6-digit code is implemented.
- Admin creation is a seed step only (set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`). The seeded catalogue uses real CC0 stock photos from StockSnap.io; seller image uploads use Cloudinary when configured.
- Production rate limiting uses `trust proxy` when `NODE_ENV=production`. No CSRF protection is needed for bearer tokens, but revisit if you move to cookies.
- No automated UI tests or linter yet; run `npm run typecheck` in api, web and mobile, and `npm test` in api.
- **Security:** MVP-level controls only (hashing, validation, role/ownership checks, rate limits, signature checks). It has NOT had a professional security review or penetration test; get one before taking real payments.

# Accounts and credentials YOU must create
| Need | Where | Goes in |
|---|---|---|
| Supabase project (PostgreSQL) | supabase.com | `services/api/.env` `DATABASE_URL` + `DIRECT_URL`, and Vercel env |
| JWT secret | generate a long random string yourself | `.env` `JWT_SECRET` |
| Cloudinary (image storage) | cloudinary.com (free tier) | `.env` `CLOUDINARY_*` |
| Razorpay test keys, then live after KYC | razorpay.com | `.env` `RAZORPAY_*` (backend only) |
| Brevo API key + verified sender (verification and reset emails) | brevo.com | `.env` `BREVO_API_KEY` + `MAIL_FROM_EMAIL` (required in production) |
| Hosting accounts | Vercel / Expo EAS | deployment |
| Google Play Developer account | play.google.com/console | publishing the app |
| Domain name | any registrar | DNS |
| Privacy policy, terms, support contact | you / a lawyer | website + store listings |
