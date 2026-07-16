---
name: Firebase React Native / Expo Quirks
description: Critical gotchas when using Firebase JS SDK in an Expo managed-workflow app (SDK 54, Firebase 12).
---

## getReactNativePersistence is undefined on web builds

**Rule:** Never call `initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })` unconditionally — it throws on the web platform because the export resolves to `undefined` in the web bundle.

**Why:** Firebase's `getReactNativePersistence` is only meaningful on native React Native; the web build of `firebase/auth` doesn't include it.

**How to apply:** Guard with `Platform.OS !== 'web'` AND a `typeof === 'function'` check before calling. Fall back to `getAuth(app)` on web and on failure.

## initializeAuth vs getAuth on hot reload

**Rule:** Track `isFirstInit = getApps().length === 0` before calling `initializeApp`. Use `initializeAuth` only when `isFirstInit === true`; on hot reloads (`isFirstInit === false`) use `getAuth(app)` which returns the already-initialised instance.

**Why:** `initializeAuth` throws "Auth already initialized" on subsequent calls. `getAuth` always returns the existing instance safely.

## Metro file watcher crash — firebase_tmp dirs

**Rule:** Add `config.resolver.blockList = [/.*\/firebase_tmp[^/].*/]` to `metro.config.js`.

**Why:** Firebase v12 creates `firebase_tmp_NNN/ai/dist` temp directories during postinstall that get partially cleaned up. Metro's FallbackWatcher tries to watch them and throws `ENOENT`.

## Firestore experimentalForceLongPolling

**Rule:** Only set `experimentalForceLongPolling: true` on native (`Platform.OS !== 'web'`).

**Why:** React Native's WebSocket implementation doesn't handle Firestore's persistent connections reliably. On web, standard WebSockets work fine and long-polling degrades performance.

## Duplicate Firestore init on hot reload

**Rule:** Same `isFirstInit` pattern — call `initializeFirestore` only on first init, use `getFirestore(app)` on subsequent calls.
