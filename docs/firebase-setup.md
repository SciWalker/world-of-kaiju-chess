# Firebase Setup

This project has a Firebase client integration scaffold, but Firebase is inactive until you provide Firebase Console values in `.env.local`.

## Firebase Console Steps

1. Open the Firebase Console.
2. Create or select a Firebase project.
3. Register a Web app.
4. Copy the Firebase config values from the Web app settings.
5. Create `.env.local` from `.env.example`.
6. Fill in the `VITE_FIREBASE_*` values.
7. Restart `npm run dev`.

## Environment Variables

```sh
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=
```

`VITE_FIREBASE_MEASUREMENT_ID` is optional unless Analytics is added later.

## Current Integration

Implemented:

- Firebase app initialization.
- Lazy Firebase Auth getter.
- Lazy Firestore getter.
- Safe no-op behavior when env vars are missing.

Not implemented yet:

- Login UI.
- User profiles.
- Cloud save.
- Firestore schema.
- Security rules.

## Notes

- Firebase Web API keys are not secret, but project security still depends on Firebase Auth, Firestore rules, and Storage rules.
- Do not commit `.env.local`.
- The game still runs fully offline/local when Firebase is not configured.
