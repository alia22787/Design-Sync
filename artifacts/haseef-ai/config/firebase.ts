import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, initializeAuth } from 'firebase/auth';
import { initializeFirestore, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY!,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN!,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID!,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET!,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID!,
};

// Track whether this module run is the first (app creation) or a hot-reload.
// initializeAuth must only be called once; subsequent calls must use getAuth.
const isFirstInit = getApps().length === 0;
const app = isFirstInit ? initializeApp(firebaseConfig) : getApp();

// ── Auth ──────────────────────────────────────────────────────────────────────
// • Native (iOS/Android): persist sessions in AsyncStorage via
//   getReactNativePersistence so users stay logged in across app restarts.
// • Web: getAuth uses the browser's localStorage by default — correct behaviour.
// • Hot-reload (isFirstInit === false): auth is already initialised, so just
//   call getAuth which returns the existing instance without throwing.

function buildAuth() {
  if (!isFirstInit) {
    return getAuth(app);
  }
  if (Platform.OS !== 'web') {
    try {
      // getReactNativePersistence is exported from firebase/auth on native
      // bundles but resolves to undefined in the web build.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { getReactNativePersistence } = require('firebase/auth') as typeof import('firebase/auth');
      if (typeof getReactNativePersistence === 'function') {
        return initializeAuth(app, {
          persistence: getReactNativePersistence(AsyncStorage),
        });
      }
    } catch (_) {
      // Fall through to default
    }
  }
  // Web or native fallback
  return getAuth(app);
}

export const auth = buildAuth();

// ── Firestore ─────────────────────────────────────────────────────────────────
// experimentalForceLongPolling is required on React Native where WebSocket
// connections to Firestore don't work reliably. On web it's unnecessary.
export const db = isFirstInit
  ? initializeFirestore(app, {
      experimentalForceLongPolling: Platform.OS !== 'web',
    })
  : getFirestore(app);

// ── Storage ───────────────────────────────────────────────────────────────────
export const storage = getStorage(app);

export default app;
