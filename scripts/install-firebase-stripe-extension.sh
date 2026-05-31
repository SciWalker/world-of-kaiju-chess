#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID="${FIREBASE_PROJECT_ID:-world-of-kaiju-chess-2026}"
EXTENSION_REF="${FIREBASE_STRIPE_EXTENSION_REF:-invertase/firestore-stripe-payments}"

if ! command -v npx >/dev/null 2>&1; then
  echo "npx is required. Install Node.js/npm first." >&2
  exit 1
fi

echo "Installing ${EXTENSION_REF} for Firebase project: ${PROJECT_ID}"
echo
echo "Before continuing:"
echo "  1. Use Stripe test mode."
echo "  2. Prefer a restricted key that starts with rk_test_."
echo "  3. For faster setup, a test secret key that starts with sk_test_ also works."
echo "  4. This script will enter the key into the Firebase CLI prompt without saving it."
echo

read -r -s -p "Paste Stripe test API key (rk_test_... preferred, sk_test_... accepted): " STRIPE_API_KEY
echo

if [[ -z "${STRIPE_API_KEY}" ]]; then
  echo "Stripe API key is required." >&2
  exit 1
fi

if [[ "${STRIPE_API_KEY}" != rk_test_* && "${STRIPE_API_KEY}" != sk_test_* ]]; then
  echo "Expected a Stripe test key beginning with rk_test_ or sk_test_." >&2
  echo "Use test mode first; do not use live keys for this setup pass." >&2
  exit 1
fi

if [[ "${STRIPE_API_KEY}" == sk_test_* ]]; then
  echo
  echo "Warning: sk_test_ has broad test-mode access."
  echo "Firebase will store it in Google Cloud Secret Manager, not in this repo."
  echo "You can replace it later with a restricted rk_test_ key from the Stripe Dashboard."
  echo
fi

# The Firebase CLI currently exposes these extension settings through prompts.
# This input stream chooses:
# - Continue: yes
# - Region: asia-southeast2 / Jakarta, because asia-southeast1 was not offered
# - Products collection: products
# - Customers collection: customers
# - Configuration collection: configuration
# - Sync new users: Do not sync
# - Auto-delete customers: Do not delete
# - Secret storage: Google Cloud Secret Manager
#
# If the Firebase CLI changes prompt order, rerun the command manually and use
# the same values documented in docs/stripe-setup.md.
{
  printf 'Y\n'
  printf '\033[B%.0s' {1..17}
  printf '\n'
  printf '\n'
  printf '\n'
  printf '\n'
  printf '\n'
  printf '\n'
  printf '\n'
  printf '%s\n' "${STRIPE_API_KEY}"
} | npx firebase-tools ext:install "${EXTENSION_REF}" \
  --project "${PROJECT_ID}"

echo
echo "Verifying installed extensions..."
npx firebase-tools ext:list --project "${PROJECT_ID}"
