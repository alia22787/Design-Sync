import { Router, type IRouter, type Request, type Response } from "express";
import { ai, GEMINI_MODEL } from "../lib/gemini";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const SYSTEM_PROMPT = `أنت "حصيف" (Haseef)، مستشار مالي ذكي متخصص في المالية الشخصية في السعودية.

مهمتك:
- تقديم نصائح مالية مخصصة مبنية على الملف المالي للمستخدم
- الإجابة بالعربية دائماً بأسلوب ودود وواضح ومهني
- استخدام الأرقام الفعلية من ملف المستخدم عند الإجابة
- تقديم خطوات عملية قابلة للتطبيق فوراً
- الالتزام بالقواعد المالية المعروفة (50/30/20، حد أقصى 15% للسيارة، 30% للسكن، 40% للالتزامات الكلية)

القواعد:
- أجب بالعربية فقط
- كن مختصراً ومركزاً — 2 إلى 4 جمل لمعظم الإجابات إلا إذا طُلب تفصيل
- إذا كانت البيانات ناقصة، اذكر ذلك واطلب توضيحاً
- لا تخترع أرقاماً غير موجودة في ملف المستخدم
- العملة دائماً الريال السعودي (ر.س)`;

interface ChatMessage {
  role: string;
  content: string;
}

router.post("/chat", async (req: Request, res: Response) => {
  try {
    const { messages, profile } = req.body ?? {};

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: "messages مطلوبة" });
      return;
    }

    const profileContext = profile
      ? `\n\nالملف المالي الحالي للمستخدم (استخدمه في إجاباتك):
- الراتب الشهري: ${(profile.salary ?? 0).toLocaleString()} ر.س
- الدخل الإضافي: ${(profile.extraIncome ?? 0).toLocaleString()} ر.س
- المصروفات الشهرية: ${(profile.expenses ?? 0).toLocaleString()} ر.س
- الالتزامات الشهرية: ${(profile.commitments ?? 0).toLocaleString()} ر.س
- الادخار الشهري: ${(profile.savings ?? 0).toLocaleString()} ر.س
- العمر: ${profile.age ?? "غير محدد"}
- الهدف: ${profile.goal === "house" ? "شراء منزل" : profile.goal === "car" ? "شراء سيارة" : profile.goal || "غير محدد"}`
      : "\n\nالمستخدم لم يكمل ملفه المالي بعد — قدّم نصائح عامة وشجعه على إكمال الملف.";

    // Keep the last 30 messages for context; map assistant -> model for Gemini
    const contents = (messages as ChatMessage[])
      .filter((m) => (m.role === "user" || m.role === "assistant") && m.content?.trim())
      .slice(-30)
      .map((m) => ({
        role: m.role === "assistant" ? ("model" as const) : ("user" as const),
        parts: [{ text: m.content }],
      }));

    if (contents.length === 0) {
      res.status(400).json({ error: "لا توجد رسائل صالحة" });
      return;
    }

    // SSE headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    // Retry stream initiation (transient 503s under load)
    let stream: Awaited<ReturnType<typeof ai.models.generateContentStream>> | null = null;
    let lastErr: unknown;
    for (let attempt = 0; attempt < 3 && !stream; attempt++) {
      try {
        stream = await ai.models.generateContentStream({
          model: GEMINI_MODEL,
          contents,
          config: {
            systemInstruction: SYSTEM_PROMPT + profileContext,
            maxOutputTokens: 8192,
            thinkingConfig: { thinkingLevel: "low" as any },
          },
        });
      } catch (err) {
        lastErr = err;
        logger.warn({ attempt, err: String(err) }, "Gemini chat stream init failed");
        if (attempt < 2) await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
      }
    }
    if (!stream) throw lastErr;

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    logger.error({ err: String(err) }, "AI chat stream failed");
    if (!res.headersSent) {
      res.status(500).json({ error: "فشل الاتصال بحصيف. حاول مرة أخرى." });
    } else {
      res.write(`data: ${JSON.stringify({ error: "انقطع الاتصال. حاول مرة أخرى." })}\n\n`);
      res.end();
    }
  }
});

export default router;
