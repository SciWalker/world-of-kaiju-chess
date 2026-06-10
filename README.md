# World of Kaiju Chess

Local-first Three.js chess game with King Kong, Godzilla, and Capybara themes.

## Run

From the project folder:

```sh
npm install
npm run dev
```

Open the Vite URL shown in the terminal, usually:

```text
http://127.0.0.1:5173/
```

## Run In VS Code

Open the project in VS Code:

```sh
code /Users/wenweiwong/Projects/games/world-of-kaiju
```

Then use the VS Code terminal:

1. Open `View > Terminal`.
2. Run `npm install`.
3. Run `npm run dev`.
4. Click the Vite URL shown in the terminal.

## LAN Multiplayer

For local-network multiplayer, run the WebSocket server in another terminal:

```sh
npm run server
```

Then run Vite on the LAN:

```sh
npm run dev:lan
```

Open the Vite LAN URL from two browsers/devices on the same network.

In VS Code, use a split terminal:

- Terminal 1: `npm run server`
- Terminal 2: `npm run dev:lan`

## Firebase Setup

This project uses Firebase for authentication and subscription management.

Before installing the Stripe extension, enable Firebase Authentication once in the Firebase Console:

```text
https://console.firebase.google.com/project/world-of-kaiju-chess-2026/authentication/users
```

Enable the Email/Password sign-in provider. The app uses email registration and email/password login.

### 1. Create a Firebase Project

```sh
npx -y firebase-tools@latest login
npx -y firebase-tools@latest projects:create <your-project-id> --display-name "<Your Display Name>"
```

### 2. Create a Web App

```sh
npx -y firebase-tools@latest apps:create WEB "<App Name>" --project <your-project-id>
```

### 3. Get the SDK Config

```sh
npx -y firebase-tools@latest apps:sdkconfig WEB <APP_ID> --project <your-project-id>
```

### 4. Configure Environment Variables

Create a `.env.local` file in the project root (this file is gitignored):

```env
VITE_FIREBASE_API_KEY=<your-api-key>
VITE_FIREBASE_AUTH_DOMAIN=<your-project-id>.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=<your-project-id>
VITE_FIREBASE_STORAGE_BUCKET=<your-project-id>.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=<your-sender-id>
VITE_FIREBASE_APP_ID=<your-app-id>
VITE_FIREBASE_MEASUREMENT_ID=
VITE_STRIPE_PRICE_ID=<your-stripe-price-id>
```

See [docs/firebase-setup.md](docs/firebase-setup.md) for more details.

## Subscription Model

Free users can play up to **10 full moves** (20 half-moves) per game. Subscribed users ($5/month) get unlimited gameplay.

- A warning is displayed in the Game panel for unsubscribed users.
- When the move limit is reached, a paywall overlay blocks further play.
- Users can **Sign Up** or **Log In** via Google, then subscribe through Stripe Checkout.
- Subscription status is synced from Stripe to Firestore via the Firebase Stripe payments extension.

Current test-mode Stripe product:

```text
Product: World of Kaiju Chess
Price: price_1TcwH2E6woLWOq8PJ2YtDeJ8
Amount: $5/month
Mode: test
```

See [docs/stripe-setup.md](docs/stripe-setup.md) for Firebase extension setup and current blockers.

Important extension choice:

```text
Use:   invertase/firestore-stripe-payments@0.3.12
Avoid: stripe/firestore-stripe-payments@0.3.4
```

The old Stripe-owned `stripe/firestore-stripe-payments@0.3.4` extension deploys Node.js 14 Cloud Functions. Node.js 14 is deprecated/decommissioned for Firebase Functions deployments, so the extension can get stuck in `DEPLOYING` with no functions created. Use the maintained Invertase extension for new projects.

To install the Firebase Stripe extension with the project defaults, run:

```sh
./scripts/install-firebase-stripe-extension.sh
```

The script deploys the extension configuration from `firebase.json` and `extensions/firestore-stripe-payments.env`. Stripe API and webhook secrets are referenced from Google Cloud Secret Manager and are not stored in the repo.

Recommended Firebase Stripe extension answers:

```text
Extension: invertase/firestore-stripe-payments@0.3.12
Cloud Functions location: asia-southeast2 / Jakarta
Products and pricing plans collection: products
Customer details and subscriptions collection: customers
Stripe configuration collection: configuration
Sync new users to Stripe customers and Cloud Firestore: Do not sync
Automatically delete Stripe customer objects: Do not delete
Store Stripe API key secret in: Google Cloud Secret Manager
Stripe API key: rk_test_... preferred, sk_test_... accepted for test setup
Minimum instances for createCheckoutSession function: 0
Configure advanced parameters: No
Enable Events / Eventarc events: No
```

Use `0` minimum instances for low-cost testing. Use `1` only if checkout creation feels too slow and you accept the extra always-on billing cost.
Use `No` for advanced parameters and events unless you need custom backend handlers later.

Current test webhook:

```text
Endpoint ID: we_1TfGCLE6woLWOq8PqPsta9Lg
Mode: test
Status: enabled
Function region: asia-southeast2
```

## Stripe CLI

Use the Stripe CLI to test checkout and subscription webhooks locally before deploying.

### 1. Install Or Run Stripe CLI

macOS with Homebrew:

```sh
brew install stripe/stripe-cli/stripe
```

Or run it without installing:

```sh
npx -y stripe-cli --version
```

### 2. Log In

```sh
stripe login
```

This opens a browser so you can connect the CLI to your Stripe account.

### 3. Listen For Webhooks

When a local webhook endpoint exists, forward Stripe events to it:

```sh
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

The CLI prints a webhook signing secret like:

```text
whsec_...
```

Add that value to `.env.local`:

```env
STRIPE_WEBHOOK_SECRET=whsec_your_local_secret
```

### 4. Trigger Test Events

Use test events to verify the webhook handler:

```sh
stripe trigger checkout.session.completed
stripe trigger customer.subscription.updated
stripe trigger customer.subscription.deleted
```

### 5. Useful Environment Variables

These are server-side values and must not be exposed in browser code:

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_ID=price_...
```

Only publishable keys may be used client-side:

```env
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

## Build & Deploy

For normal frontend code changes:

1. Change frontend code.
2. Build:

```sh
npm run build
```

3. Deploy only Hosting:

```sh
npx firebase-tools deploy --only hosting --project world-of-kaiju-chess-2026
```

Most app updates are just:

```sh
npm run build
npx firebase-tools deploy --only hosting --project world-of-kaiju-chess-2026
```

If you change Firestore security rules:

```sh
npx firebase-tools deploy --only firestore:rules --project world-of-kaiju-chess-2026
```

If you change extension config in `extensions/firestore-stripe-payments.env` or `firebase.json`, deploy extensions:

```sh
npx firebase-tools deploy --only extensions --project world-of-kaiju-chess-2026
```

The site is available at:

```text
https://world-of-kaiju-chess-2026.web.app
```
