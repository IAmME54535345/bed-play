import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import { get, getDatabase, ref, set, type Database } from 'firebase/database';
import type { AuthUserSummary, CloudPlayerSnapshot } from './game/account';

export const FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAhv16uLDF-j97vHl5GzXRLY5pb0h2H2-w',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'bedwars-skyfogre.firebaseapp.com',
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    'https://bedwars-skyfogre-default-rtdb.firebaseio.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'bedwars-skyfogre',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'bedwars-skyfogre.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '299823761358',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:299823761358:web:b4589c321f0bf5bcc20d9f',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-XLWT1QGXXJ',
} as const;

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedRtdb: Database | null = null;

function ensureFirebaseApp(): FirebaseApp | null {
  if (cachedApp) return cachedApp;
  try {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(FIREBASE_CONFIG);
    return cachedApp;
  } catch {
    return null;
  }
}

export function getFirebaseAuth(): Auth | null {
  if (cachedAuth) return cachedAuth;
  const app = ensureFirebaseApp();
  if (!app) return null;
  try {
    cachedAuth = getAuth(app);
    return cachedAuth;
  } catch {
    return null;
  }
}

function getFirebaseRtdb(): Database | null {
  if (cachedRtdb) return cachedRtdb;
  const app = ensureFirebaseApp();
  if (!app) return null;
  try {
    cachedRtdb = getDatabase(app);
    return cachedRtdb;
  } catch {
    return null;
  }
}

export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({
  prompt: 'select_account',
});

export function toAuthUserSummary(user: User | null): AuthUserSummary | null {
  if (!user) return null;
  return {
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || 'SkyPlayer',
    email: user.email ?? null,
    photoURL: user.photoURL ?? null,
    provider: 'google',
  };
}

export function subscribeToAuthState(
  callback: (user: AuthUserSummary | null) => void,
): () => void {
  const auth = getFirebaseAuth();
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, (firebaseUser) => {
    callback(toAuthUserSummary(firebaseUser));
  });
}

export async function signInWithGooglePopup(): Promise<AuthUserSummary> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase Authentication is not ready.');
  }
  const cred = await signInWithPopup(auth, googleAuthProvider);
  const summary = toAuthUserSummary(cred.user);
  if (!summary) {
    throw new Error('No user returned from Google Sign-In.');
  }
  return summary;
}

export async function signOutGoogleAccount(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await signOut(auth);
}

export async function loadCloudPlayerProfile(
  uid: string,
): Promise<Partial<CloudPlayerSnapshot> | null> {
  if (!uid) return null;
  const db = getFirebaseRtdb();
  if (!db) return null;
  try {
    const snap = await get(ref(db, `players/${uid}/profile`));
    if (!snap.exists()) return null;
    const val = snap.val();
    return val && typeof val === 'object' ? (val as Partial<CloudPlayerSnapshot>) : null;
  } catch {
    return null;
  }
}

export async function saveCloudPlayerProfile(
  uid: string,
  snapshot: CloudPlayerSnapshot,
): Promise<boolean> {
  if (!uid) return false;
  const db = getFirebaseRtdb();
  if (!db) return false;
  try {
    await set(ref(db, `players/${uid}/profile`), snapshot);
    return true;
  } catch {
    return false;
  }
}
