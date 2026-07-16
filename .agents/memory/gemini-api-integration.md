---
name: Gemini API integration quirks
description: Model availability for the user's own GEMINI_API_KEY and the api-server proxy path
---

- The user supplies their own `GEMINI_API_KEY` (declined Replit AI integration). Not all models on the ListModels endpoint actually work for this key: `gemini-2.5-flash` returns 404 ("no longer available to new users"), `gemini-flash-latest` / `gemini-3.5-flash` return 503 (overloaded), `gemini-2.0-flash` returns 429 (quota). **`gemini-3-flash-preview` works.** If AI calls start failing, re-check with `curl .../v1beta/models/<m>:generateContent?key=$GEMINI_API_KEY` before touching code.
- **Why:** consumer API keys have per-model availability that differs from the public model list; retries can't fix a 404/429.
- The api-server artifact is proxied at path **`/api`** (see `.replit-artifact/artifact.toml`), NOT `/api-server`. Correct client base: `https://$REPLIT_DEV_DOMAIN/api` (`EXPO_PUBLIC_API_URL`), routes at `/api/ai/*`. Local debug: `localhost:8080`.
- AI routes are guarded by Firebase ID token verification via jose + Google securetoken JWKS (no Admin SDK needed; audience = `EXPO_PUBLIC_FIREBASE_PROJECT_ID`) plus a per-uid in-memory rate limit. The Expo client must send `Authorization: Bearer <getIdToken()>`.
- Use `thinkingConfig: { thinkingLevel: "low" }` for structured JSON tasks — gemini-3 models otherwise think for 30-70s per request.
