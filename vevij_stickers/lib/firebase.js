// lib/firebase.js — Firebase Auth only (no Firestore in Stickers target, DEC-009)
import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let app = null;
let auth = null;
let db = null;
try {
  app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
  auth = getAuth(app);
  db = getFirestore(app); // templates live in settings/templates (DEC-013)
} catch (e) {
  // Missing/invalid env config: pages guard on `auth` and show a config message
  // instead of crashing the whole app at import time.
  console.error("Firebase init failed (check .env.local):", e);
}

export const isFirebaseConfigured = Boolean(auth && firebaseConfig.apiKey);
export { auth, db };

export const registerWithEmail = (email, password) =>
  auth ? createUserWithEmailAndPassword(auth, email, password) : Promise.reject(new Error("Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* values to .env.local."));
export const loginWithEmail = (email, password) =>
  auth ? signInWithEmailAndPassword(auth, email, password) : Promise.reject(new Error("Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* values to .env.local."));
export const logout = () => (auth ? signOut(auth) : Promise.resolve());
export const updateUserProfile = (user, displayName) =>
  user && displayName ? updateProfile(user, { displayName }) : Promise.resolve();
