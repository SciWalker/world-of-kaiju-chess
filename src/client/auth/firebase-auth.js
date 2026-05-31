import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut as firebaseSignOut
} from "firebase/auth";
import { getFirebaseAuth } from "../firebase/firebase-client.js";

let currentUser = null;

/**
 * Initializes the auth listener to keep track of the current user.
 * @param {Function} onStateChange - Callback fired when auth state changes.
 */
export async function initAuth(onStateChange) {
  const auth = await getFirebaseAuth();
  if (!auth) return;

  onAuthStateChanged(auth, (user) => {
    currentUser = user;
    if (onStateChange) {
      onStateChange(user);
    }
  });
}

/**
 * Sign in using Google Auth Provider via Popup.
 */
export async function signInWithGoogle() {
  const auth = await getFirebaseAuth();
  if (!auth) throw new Error("Firebase Auth not initialized");
  
  const provider = new GoogleAuthProvider();
  const credential = await signInWithPopup(auth, provider);
  currentUser = credential.user;
  return credential;
}

/**
 * Sign in or sign up using Email and Password.
 * @param {string} email 
 * @param {string} password 
 * @param {boolean} isSignUp - true to create a new user, false to sign in.
 */
export async function signInWithEmail(email, password, isSignUp = false) {
  const auth = await getFirebaseAuth();
  if (!auth) throw new Error("Firebase Auth not initialized");

  if (isSignUp) {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    currentUser = credential.user;
    return credential;
  }

  const credential = await signInWithEmailAndPassword(auth, email, password);
  currentUser = credential.user;
  return credential;
}

/**
 * Sign out the current user.
 */
export async function signOut() {
  const auth = await getFirebaseAuth();
  if (!auth) return;
  return firebaseSignOut(auth);
}

/**
 * Get the currently logged-in user synchronously.
 */
export function getCurrentUser() {
  return currentUser;
}
