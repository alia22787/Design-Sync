import { Router, type IRouter, type Request, type Response } from "express";
import { generateJSON } from "../lib/gemini";
import { logger } from "../lib/logger";

const router: IRouter = Router();

// ─── Helpers ──────────────────────────────────────────────────────────────────

interface ProfileInput {
  salary?: number;
  extraIncome?: number;
  expenses?: number;
  commitments?: number;
  savings?: number;
  age?: number;
  goal?: string;
}

function profileSummary(p: ProfileInput | null | undefined): string {
  if (!p) return "لا يوجد ملف مالي — قدّم نصائح عامة.";
  const income = (p.salary ?? 0) + (p.extraIncome ?? 0);
  const goalAr =
    p.goal === "house" ? "شراء منزل" : p.goal === "car" ? "شراء سيارة" : p.goal || "غير محدد";
  return [
    `الراتب الشهري: ${(p.salary ?? 0).toLocaleString()} ر.س`,
    `الدخل الإضافي: ${(p.extraIncome ?? 0).toLocaleString()} ر.س`,
    `إجمالي الدخل: ${income.toLocaleString()} ر.س`,
    `المصروفات الشهرية: ${(p.expenses ?? 0).toLocaleString()} ر.س`,
    `الالتزامات الشهرية: ${(p.commitments ?? 0).toLocaleString()} ر.س`,
    `الادخار الشهري: ${(p.savings ?? 0).toLocaleString()} ر.س`,
    `العمر: ${p.age ?? "غير محدد"} سنة`,
    `الهدف المالي: ${goalAr}`,
  ].join("\n- ");
}

function decisionsSummary(decisions: any[] | undefined): string {
  if (!decisions?.length) return "لا توجد قرارات سابقة.";
  return decisions
    .slice(0, 10)
    .map((d: any, i: number) => {
      const risk =
        d.analysis?.riskLevel === "high"
          ? "مرتفعة"
          : d.analysis?.riskLevel === "medium"
            ? "متوسطة"
            : "منخفضة";
      return `${i + 1}. [ID: ${d.id}] "${d.decision?.title ?? d.decision?.typeName}" (${d.decision?.typeName}) — مبلغ: ${(d.decision?.amount ?? 0).toLocaleString()} ر.س | قسط شهري: ${(d.decision?.monthlyInstallment ?? 0).toLocaleString()} ر.س | مخاطرة: ${risk} | تدفق شهري بعد القرار: ${Math.round(d.analysis?.monthlyFlow ?? 0).toLocaleString()} ر.س`;
    })
    .join("\n");
}

function fail(res: Response, err: unknown, message: string) {
  logger.error({ err: String(err) }, message);
  res.status(500).json({ error: message });
}

// ─── 1. Financial Decision Analysis ──────────────────────────────────────────

router.post("/analyze", async (req: Request, res: Response) => {
  try {
    const { profile, decision } = req.body ?? {};
    if (!decision) {
      res.status(400).json({ error: "decision مطلوب" });
      return;
    }

    const income = (profile?.salary ?? 0) + (profile?.extraIncome ?? 0);
    const newCommitments = (profile?.commitments ?? 0) + (decision?.monthlyInstallment ?? 0);
    const monthlyFlow = income - (profile?.expenses ?? 0) - newCommitments;
    const debtRatio = income > 0 ? Math.round((newCommitments / income) * 100) : 0;

    const prompt = `أنت "حصيف"، مستشار مالي خبير متخصص في المالية الشخصية في السعودية.

الملف المالي للمستخدم:
- ${profileSummary(profile)}

القرار المالي المطلوب تحليله:
- النوع: ${decision.typeName ?? "قرار مالي"}
- العنوان: ${decision.title ?? "بدون عنوان"}
- المبلغ الإجمالي: ${(decision.amount ?? 0).toLocaleString()} ر.س
- الدفعة الأولى: ${(decision.downPayment ?? 0).toLocaleString()} ر.س
- القسط الشهري: ${(decision.monthlyInstallment ?? 0).toLocaleString()} ر.س
- النتيجة المرجوة: ${decision.expectedOutcome || "غير محددة"}

حسابات مرجعية (استخدمها وتحقق منها):
- التدفق النقدي الشهري بعد القرار: ${Math.round(monthlyFlow).toLocaleString()} ر.س
- نسبة الالتزامات الجديدة من الدخل: ${debtRatio}%

حلّل القرار بعمق: المزايا، العيوب، المخاطر، درجة الثقة، وأفضل إجراء موصى به.

أجب بـ JSON فقط بهذا الهيكل بالضبط (كل النصوص بالعربية):
{
  "riskLevel": "low" | "medium" | "high",
  "aiSummary": "ملخص تحليلي من 2-3 جمل يشرح تأثير القرار وأفضل إجراء",
  "confidenceScore": <رقم 0-100 يعكس ثقتك في التحليل بناءً على اكتمال البيانات>,
  "monthlyFlow": ${Math.round(monthlyFlow)},
  "savingsRate": <التغير المتوقع في معدل الادخار كنسبة مئوية، سالب إذا انخفض>,
  "goalAchievementMonths": <عدد الأشهر المتوقعة لتحقيق الهدف المالي، رقم صحيح>,
  "debtRatio": ${debtRatio},
  "positives": ["ميزة 1", "ميزة 2", "ميزة 3"],
  "risks": ["خطر أو عيب 1", "خطر أو عيب 2"],
  "recommendations": [
    {"text": "أفضل إجراء موصى به - عملي ومحدد", "icon": "star-outline"},
    {"text": "توصية عملية ثانية", "icon": "card-outline"},
    {"text": "توصية عملية ثالثة", "icon": "time-outline"}
  ]
}

ملاحظة: قيم icon المسموحة فقط: star-outline, card-outline, time-outline, pricetag-outline, trending-up-outline, wallet-outline, shield-outline, cash-outline`;

    const result = await generateJSON(prompt);
    res.json(result);
  } catch (err) {
    fail(res, err, "فشل تحليل القرار. حاول مرة أخرى.");
  }
});

// ─── 2. Future Simulation ─────────────────────────────────────────────────────

router.post("/simulate", async (req: Request, res: Response) => {
  try {
    const { profile, decision, analysis } = req.body ?? {};
    const income = (profile?.salary ?? 0) + (profile?.extraIncome ?? 0);
    const baseFlow = income - (profile?.expenses ?? 0) - (profile?.commitments ?? 0);

    const prompt = `أنت "حصيف"، مستشار مالي خبير. أنشئ 3 سيناريوهات مستقبلية واقعية (12 شهراً) لهذا الوضع المالي.

الملف المالي:
- ${profileSummary(profile)}

${decision ? `القرار قيد الدراسة:
- النوع: ${decision.typeName}
- المبلغ: ${(decision.amount ?? 0).toLocaleString()} ر.س
- القسط الشهري: ${(decision.monthlyInstallment ?? 0).toLocaleString()} ر.س
- الدفعة الأولى: ${(decision.downPayment ?? 0).toLocaleString()} ر.س` : "لا يوجد قرار محدد — قم بمحاكاة الوضع المالي العام."}

${analysis ? `نتيجة التحليل السابق: مخاطرة ${analysis.riskLevel} | تدفق شهري: ${Math.round(analysis.monthlyFlow ?? 0).toLocaleString()} ر.س` : ""}

التدفق النقدي الحالي (قبل القرار): ${Math.round(baseFlow).toLocaleString()} ر.س شهرياً

أنشئ 3 سيناريوهات: أفضل حالة، الحالة المتوقعة، أسوأ حالة. مجموع الاحتمالات يجب أن يساوي 100.

أجب بـ JSON فقط (كل النصوص بالعربية):
{
  "scenarios": [
    {
      "type": "best",
      "label": "أفضل حالة",
      "description": "وصف واقعي موجز لهذا السيناريو وما يتطلبه",
      "probability": <احتمال 0-100>,
      "monthlySavings": <الادخار الشهري المتوقع بالريال>,
      "totalSavings12m": <إجمالي المدخرات المتراكمة بعد 12 شهر بالريال>,
      "riskLabel": "منخفض",
      "insights": ["أثر مالي محدد 1", "أثر مالي محدد 2"]
    },
    {
      "type": "expected",
      "label": "الحالة المتوقعة",
      "description": "...",
      "probability": <احتمال>,
      "monthlySavings": <رقم>,
      "totalSavings12m": <رقم>,
      "riskLabel": "متوسط",
      "insights": ["...", "..."]
    },
    {
      "type": "worst",
      "label": "أسوأ حالة",
      "description": "...",
      "probability": <احتمال>,
      "monthlySavings": <رقم>,
      "totalSavings12m": <رقم>,
      "riskLabel": "مرتفع",
      "insights": ["...", "..."]
    }
  ],
  "recommendation": "توصية شاملة من 2-3 جمل بناءً على السيناريوهات، تشرح الأثر المالي عبر الزمن وأفضل مسار",
  "recommendedScenario": "best" | "expected" | "worst"
}`;

    const result = await generateJSON(prompt);
    res.json(result);
  } catch (err) {
    fail(res, err, "فشل إنشاء السيناريوهات. حاول مرة أخرى.");
  }
});

// ─── 3. Dashboard Intelligence ────────────────────────────────────────────────

router.post("/dashboard", async (req: Request, res: Response) => {
  try {
    const { profile, decisions, score } = req.body ?? {};

    const prompt = `أنت "حصيف"، مستشار مالي ذكي. حلّل لوحة التحكم المالية لهذا المستخدم وقدّم ملخصاً ذكياً.

الملف المالي:
- ${profileSummary(profile)}

درجة الصحة المالية المحسوبة: ${score ?? 0}/100

آخر القرارات المالية:
${decisionsSummary(decisions)}

أجب بـ JSON فقط (كل النصوص بالعربية):
{
  "summary": "ملخص ذكي من جملتين للوضع المالي الحالي مع توجيه عملي واحد واضح",
  "healthLabel": "<تقييم مختصر: ممتاز | جيد جداً | جيد | يحتاج تحسين | حرج>",
  "insights": [
    "رؤية تحليلية محددة بالأرقام 1",
    "رؤية تحليلية محددة بالأرقام 2",
    "رؤية تحليلية محددة بالأرقام 3"
  ]
}`;

    const result = await generateJSON(prompt);
    res.json(result);
  } catch (err) {
    fail(res, err, "فشل تحميل ملخص اللوحة.");
  }
});

// ─── 4. Personalized Insights ─────────────────────────────────────────────────

router.post("/insights", async (req: Request, res: Response) => {
  try {
    const { profile, decisions } = req.body ?? {};

    const prompt = `أنت "حصيف". حلّل أنماط القرارات المالية والسلوك المالي لهذا المستخدم بدقة.

الملف المالي:
- ${profileSummary(profile)}

سجل القرارات:
${decisionsSummary(decisions)}

اكتشف: أنماط الإنفاق، فرص التحسين، والأخطاء المالية المتكررة.

أجب بـ JSON فقط (كل النصوص بالعربية):
{
  "patterns": ["نمط إنفاق أو سلوك ملاحظ 1", "نمط 2"],
  "improvements": ["اقتراح تحسين عملي 1", "اقتراح 2", "اقتراح 3"],
  "mistakes": ["خطأ مالي متكرر أو محتمل 1", "خطأ 2"]
}

إذا لم تكن هناك بيانات كافية لنمط معين، قدّم ملاحظات عامة مبنية على الملف المالي.`;

    const result = await generateJSON(prompt);
    res.json(result);
  } catch (err) {
    fail(res, err, "فشل تحميل الرؤى الشخصية.");
  }
});

// ─── 5. Smart Recommendations ─────────────────────────────────────────────────

router.post("/recommendations", async (req: Request, res: Response) => {
  try {
    const { profile, decisions } = req.body ?? {};

    const prompt = `أنت "حصيف". أنشئ توصيات مالية مخصصة وقابلة للتنفيذ لهذا المستخدم، مرتبة حسب الأثر.

الملف المالي:
- ${profileSummary(profile)}

سجل القرارات:
${decisionsSummary(decisions)}

أجب بـ JSON فقط (كل النصوص بالعربية)، 4-5 توصيات مرتبة من الأعلى أثراً إلى الأقل:
{
  "recommendations": [
    {
      "title": "عنوان قصير للتوصية",
      "description": "شرح عملي محدد بالأرقام كيف ينفذها ولماذا",
      "impact": "high" | "medium" | "low",
      "priority": <1-5 حيث 1 الأعلى أولوية>
    }
  ]
}`;

    const result = await generateJSON(prompt);
    res.json(result);
  } catch (err) {
    fail(res, err, "فشل تحميل التوصيات.");
  }
});

// ─── 6. Decision History Summary & Comparison ─────────────────────────────────

router.post("/summarize", async (req: Request, res: Response) => {
  try {
    const { profile, decisions } = req.body ?? {};
    if (!decisions?.length) {
      res.json({
        summary: "لا توجد قرارات سابقة لتلخيصها. ابدأ بتحليل قرارك المالي الأول!",
        bestDecisionId: null,
        worstDecisionId: null,
        comparison: "",
      });
      return;
    }

    const prompt = `أنت "حصيف". لخّص وقارن سجل القرارات المالية لهذا المستخدم.

الملف المالي:
- ${profileSummary(profile)}

سجل القرارات (مع المعرفات):
${decisionsSummary(decisions)}

حدد أفضل قرار وأسوأ قرار واشرح لماذا أحدهما أفضل من الآخر (التدفق النقدي، المخاطرة، التوافق مع الأهداف).

أجب بـ JSON فقط (كل النصوص بالعربية):
{
  "summary": "ملخص من 2-3 جمل لنمط قرارات المستخدم المالية وجودتها العامة",
  "bestDecisionId": "<ID القرار الأفضل من القائمة أعلاه>",
  "worstDecisionId": "<ID القرار الأسوأ، أو null إذا كان هناك قرار واحد فقط>",
  "comparison": "مقارنة تحليلية تشرح لماذا القرار الأفضل يتفوق — بالأرقام"
}`;

    const result = await generateJSON(prompt);
    res.json(result);
  } catch (err) {
    fail(res, err, "فشل تلخيص القرارات.");
  }
});

export default router;
