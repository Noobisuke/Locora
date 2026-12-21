# Locora mobile (Expo)

Expo Router app for iOS, Android and web. The dependencies are aligned with the current Expo SDK and `npx expo-doctor` passes 20/20.

The app uses the live Locora API at `https://mylocoraapi.vercel.app/api`, so it works on any network without a LAN IP or local API server.

## Run locally

```powershell
cd apps\mobile
copy .env.example .env          # already points at https://mylocoraapi.vercel.app/api
npm install
npx expo start
```

Open the QR code with **Expo Go** (Android/iOS). The phone only needs internet access.

## Screens

Login, register, email verification, home (search, categories, product grid), product details (gallery, quantity, cart, wishlist), cart, checkout (address + COD), orders list/detail/cancel, profile, wishlist and addresses.

Not in the mobile app yet: seller/admin/delivery screens, online (Razorpay) payment and profile photo upload. Those are available on the website at https://mylocora.vercel.app.

## Hosting

Release builds use EAS (`eas.json` is included). Every build profile sets `EXPO_PUBLIC_API_URL=https://mylocoraapi.vercel.app/api`. See `docs/DEPLOYMENT.md` for the full steps.
