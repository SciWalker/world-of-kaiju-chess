# Stripe Subscription Setup

The app uses the Firebase "Run Payments with Stripe" extension pattern:

1. The user signs in with Firebase Auth.
2. The frontend writes a checkout session request to Firestore.
3. The Firebase Stripe extension creates the Stripe Checkout URL.
4. The extension syncs subscription state back into Firestore.
5. The app reads Firestore subscription status to unlock unlimited play.

## Current Stripe Test Product

Created in Stripe test mode:

```text
Product: World of Kaiju Chess
Product ID: prod_UcAXEC728W2J82
Price ID: price_1TcwH2E6woLWOq8PJ2YtDeJ8
Amount: $5/month
Mode: test
```

This price is configured in `.env.local` as:

```env
VITE_STRIPE_PRICE_ID=price_1TcwH2E6woLWOq8PJ2YtDeJ8
```

## Required Firebase Setup

The Firebase project currently needs these services enabled before checkout can work:

1. Firebase Authentication
2. Cloud Firestore
3. Firebase Extensions
4. Blaze billing plan, required by the Stripe extension because it deploys Cloud Functions and uses Secret Manager

Enable Firebase Authentication in the console before deploying the extension:

```text
https://console.firebase.google.com/project/world-of-kaiju-chess-2026/authentication/users
```

Firebase project:

```text
world-of-kaiju-chess-2026
```

## Install Firebase Stripe Extension

Extension:

```text
invertase/firestore-stripe-payments
```

Do not use `stripe/firestore-stripe-payments@0.3.4` for new projects. That older Stripe-owned extension deploys Node.js 14 Cloud Functions, and current Firebase Functions deployments no longer support Node.js 14. It can get stuck in `DEPLOYING` with zero functions created.

Recommended configuration:

```text
Products and pricing plans collection: products
Customer details and subscriptions collection: customers
Stripe configuration collection: configuration
Sync new users: Do not sync
Auto-delete Stripe customers: Do not auto delete
Minimum checkout function instances: 0
Configure advanced parameters: No
Enable Events / Eventarc events: No
```

Use `0` minimum checkout instances for low-cost testing. Use `1` only if the checkout session creation cold start is a real problem and you accept the extra billing cost.
Use `No` for advanced parameters and events unless you need custom backend handlers later.

Run the helper script to install the extension with those defaults:

```sh
./scripts/install-firebase-stripe-extension.sh
```

The script prompts for a Stripe test API key and does not save it in the repo. Prefer a restricted key beginning with `rk_test_`; a test secret key beginning with `sk_test_` also works for initial setup because Firebase stores it in Google Cloud Secret Manager.

The extension requires a Stripe restricted key. Create it in the Stripe Dashboard with:

- Write access:
  - Customers
  - Checkout Sessions
  - Customer Portal
- Read access:
  - Subscriptions
  - Prices

Do not put this restricted key in frontend code or `VITE_` variables.

## Local Checks

List Stripe products:

```sh
stripe products list --limit 10
```

List Stripe prices:

```sh
stripe prices list --limit 10 --expand data.product
```

Check Firebase extensions:

```sh
npx -y firebase-tools@latest ext:list --project world-of-kaiju-chess-2026
```

Check Firestore:

```sh
npx -y firebase-tools@latest firestore:databases:list --project world-of-kaiju-chess-2026
```

## Firestore Status

Cloud Firestore has been created for `world-of-kaiju-chess-2026` in `asia-southeast1`.

The project includes `firestore.rules` for the Firebase Stripe extension collections.

Deploy rules:

```sh
npx -y firebase-tools@latest deploy --only firestore:rules --project world-of-kaiju-chess-2026
```
