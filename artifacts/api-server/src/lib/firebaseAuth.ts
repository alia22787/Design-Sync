import type { Request, Response, NextFunction } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { logger } from "./logger";

/**
 * Verifies Firebase ID tokens without the Admin SDK by checking the JWT
 * signature against Google's public securetoken JWKS, plus issuer/audience.
 */
const PROJECT_ID = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;

const JWKS = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);

export interface AuthedRequest extends Request {
  uid?: string;
}

export async function requireFirebaseAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!PROJECT_ID) {
      logger.error("EXPO_PUBLIC_FIREBASE_PROJECT_ID is not set; cannot verify tokens");
      res.status(500).json({ error: "خطأ في إعدادات الخادم" });
      return;
    }
    const header = req.headers.authorization ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) {
      res.status(401).json({ error: "يجب تسجيل الدخول أولاً" });
      return;
    }
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `https://securetoken.google.com/${PROJECT_ID}`,
      audience: PROJECT_ID,
    });
    if (!payload.sub) {
      res.status(401).json({ error: "جلسة غير صالحة" });
      return;
    }
    req.uid = payload.sub;
    next();
  } catch (err) {
    logger.warn({ err: String(err) }, "Firebase token verification failed");
    res.status(401).json({ error: "انتهت الجلسة — سجّل الدخول مرة أخرى" });
  }
}

// ─── Simple in-memory rate limiter (per uid) ─────────────────────────────────

const WINDOW_MS = 60_000;
const MAX_REQ_PER_WINDOW = 20;
const hits = new Map<string, { count: number; windowStart: number }>();

export function rateLimit(req: AuthedRequest, res: Response, next: NextFunction): void {
  const key = req.uid ?? req.ip ?? "anon";
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || now - entry.windowStart > WINDOW_MS) {
    hits.set(key, { count: 1, windowStart: now });
    next();
    return;
  }
  entry.count += 1;
  if (entry.count > MAX_REQ_PER_WINDOW) {
    res.status(429).json({ error: "طلبات كثيرة — انتظر قليلاً ثم حاول مرة أخرى" });
    return;
  }
  next();
}
