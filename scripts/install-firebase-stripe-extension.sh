#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID="${FIREBASE_PROJECT_ID:-world-of-kaiju-chess-2026}"
INSTANCE_ID="firestore-stripe-payments"
CONFIG_FILE="extensions/${INSTANCE_ID}.env"

if ! command -v npx >/dev/null 2>&1; then
  echo "npx is required. Install Node.js/npm first." >&2
  exit 1
fi

if [[ ! -f "${CONFIG_FILE}" ]]; then
  echo "Missing ${CONFIG_FILE}." >&2
  echo "Run the interactive Firebase extension setup once to create it." >&2
  exit 1
fi

if ! grep -q '^STRIPE_API_KEY=projects/.*/secrets/.*/versions/[0-9][0-9]*$' "${CONFIG_FILE}"; then
  echo "${CONFIG_FILE} must reference a Stripe key stored in Google Cloud Secret Manager." >&2
  exit 1
fi

echo "Deploying invertase/firestore-stripe-payments to ${PROJECT_ID}..."
npx firebase-tools deploy --only extensions --project "${PROJECT_ID}"

echo
echo "Verifying installed extensions..."
npx firebase-tools ext:list --project "${PROJECT_ID}"
