import { GoogleGenAI } from "@google/genai";
import { logger } from "./logger";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  throw new Error("GEMINI_API_KEY environment variable is required");
}

export const ai = new GoogleGenAI({ apiKey });

export const GEMINI_MODEL = "gemini-3-flash-preview";

/**
 * Call Gemini with a prompt and parse the JSON response.
 * Retries up to 3 times with exponential backoff.
 */
export async function generateJSON<T>(prompt: string): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          maxOutputTokens: 8192,
          // Keep latency low — these are structured extraction tasks, not deep reasoning
          thinkingConfig: { thinkingLevel: "low" as any },
        },
      });
      const text = res.text ?? "{}";
      // Defensive: strip markdown fences if the model wraps JSON anyway
      const clean = text
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/```\s*$/i, "")
        .trim();
      return JSON.parse(clean) as T;
    } catch (err) {
      lastErr = err;
      logger.warn({ attempt, err: String(err) }, "Gemini JSON call failed");
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
      }
    }
  }
  throw lastErr;
}
