import { getApp, getApps, initializeApp } from "firebase/app";
import { getFirebaseConfig, hasFirebaseConfig } from "./config.js";

let firebaseApp = null;
let firebaseAuth = null;
let firestore = null;
let functions = null;

export function initializeFirebaseClient() {
  if (firebaseApp) {
    return firebaseApp;
  }

  const config = getFirebaseConfig();
  if (!hasFirebaseConfig(config)) {
    return null;
  }

  firebaseApp = getApps().length > 0 ? getApp() : initializeApp(config);
  return firebaseApp;
}

export async function getFirebaseAuth() {
  const app = initializeFirebaseClient();
  if (!app) {
    return null;
  }

  const { getAuth } = await import("firebase/auth");
  firebaseAuth ||= getAuth(app);
  return firebaseAuth;
}

export async function getFirebaseFirestore() {
  const app = initializeFirebaseClient();
  if (!app) {
    return null;
  }

  const { getFirestore } = await import("firebase/firestore");
  firestore ||= getFirestore(app);
  return firestore;
}

export async function getFirebaseFunctions() {
  const app = initializeFirebaseClient();
  if (!app) {
    return null;
  }

  const { getFunctions } = await import("firebase/functions");
  functions ||= getFunctions(app, "asia-southeast2");
  return functions;
}

export function isFirebaseEnabled() {
  return Boolean(initializeFirebaseClient());
}
