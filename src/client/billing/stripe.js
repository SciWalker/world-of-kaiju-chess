import { 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  where, 
  getDocs 
} from "firebase/firestore";
import { getFirebaseFirestore } from "../firebase/firebase-client.js";
import { getCurrentUser } from "../auth/firebase-auth.js";

// The collection where Stripe extension syncs customers.
const CUSTOMERS_COLLECTION = 'customers';
const DEFAULT_PRICE_ID = import.meta.env.VITE_STRIPE_PRICE_ID;

/**
 * Checks if the current user has an active or trialing subscription.
 * Assumes the 'Run Payments with Stripe' Firebase Extension is syncing data.
 * @returns {Promise<boolean>} true if subscribed, false otherwise.
 */
export async function isSubscribed() {
  const user = getCurrentUser();
  if (!user) return false;

  const db = await getFirebaseFirestore();
  if (!db) return false;

  const subscriptionsRef = collection(db, CUSTOMERS_COLLECTION, user.uid, 'subscriptions');
  const q = query(subscriptionsRef, where('status', 'in', ['trialing', 'active']));
  
  try {
    const snapshot = await getDocs(q);
    return !snapshot.empty;
  } catch (error) {
    console.error("Error checking subscription status:", error);
    return false;
  }
}

/**
 * Creates a Stripe checkout session for a specific price ID.
 * The extension will populate the 'url' field which we redirect to.
 * @param {string} priceId - The Stripe Price ID.
 */
export async function startCheckout(priceId = DEFAULT_PRICE_ID) {
  const user = getCurrentUser();
  if (!user) throw new Error("User must be logged in to subscribe");
  if (!priceId) throw new Error("Missing VITE_STRIPE_PRICE_ID");

  const db = await getFirebaseFirestore();
  if (!db) throw new Error("Firestore not initialized");

  const checkoutSessionRef = collection(db, CUSTOMERS_COLLECTION, user.uid, 'checkout_sessions');
  
  const docRef = await addDoc(checkoutSessionRef, {
    price: priceId,
    success_url: window.location.origin,
    cancel_url: window.location.origin,
  });

  // Wait for the extension to write the URL
  onSnapshot(docRef, (snap) => {
    const { error, url } = snap.data() || {};
    if (error) {
      console.error(`An error occurred: ${error.message}`);
      alert(error.message); // Simple alert for basic user feedback
    }
    if (url) {
      window.location.assign(url);
    }
  });
}

/**
 * Creates a Stripe Customer Portal link for managing billing.
 * The extension will populate the 'url' field which we redirect to.
 */
export async function createPortalLink() {
  const user = getCurrentUser();
  if (!user) throw new Error("User must be logged in to manage billing");

  const db = await getFirebaseFirestore();
  if (!db) throw new Error("Firestore not initialized");

  const portalRef = collection(db, CUSTOMERS_COLLECTION, user.uid, 'createPortalLink');
  
  const docRef = await addDoc(portalRef, {
    return_url: window.location.origin,
  });

  // Wait for the extension to write the URL
  onSnapshot(docRef, (snap) => {
    const { error, url } = snap.data() || {};
    if (error) {
      console.error(`An error occurred: ${error.message}`);
      alert(error.message); // Simple alert for basic user feedback
    }
    if (url) {
      window.location.assign(url);
    }
  });
}
