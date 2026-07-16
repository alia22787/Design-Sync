/**
 * AI service — typed client for the Gemini-backed API server.
 * The Gemini API key lives server-side; the app only talks to our API.
 */
import { Profile, DecisionData, AnalysisResult } from '@/context/AppContext';
import { StoredDecision } from '@/services/firestore.service';
import { auth } from '@/config/firebase';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? '';

async function authHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) throw new Error('يجب تسجيل الدخول أولاً');
  const token = await user.getIdToken();
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Scenario {
  type: 'best' | 'expected' | 'worst';
  label: string;
  description: string;
  probability: number;
  monthlySavings: number;
  totalSavings12m: number;
  riskLabel: string;
  insights: string[];
}

export interface SimulationResult {
  scenarios: Scenario[];
  recommendation: string;
  recommendedScenario: 'best' | 'expected' | 'worst';
}

export interface DashboardInsights {
  summary: string;
  healthLabel: string;
  insights: string[];
}

export interface AIRecommendation {
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  priority: number;
}

export interface InsightsResult {
  patterns: string[];
  improvements: string[];
  mistakes: string[];
}

export interface SummaryResult {
  summary: string;
  bestDecisionId: string | null;
  worstDecisionId: string | null;
  comparison: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Strip Firestore Timestamp objects etc. down to plain JSON-safe decisions. */
function serializeDecisions(decisions: StoredDecision[]) {
  return decisions.slice(0, 10).map(d => ({
    id: d.id,
    decision: d.decision,
    analysis: d.analysis,
  }));
}

async function post<T>(path: string, body: unknown, timeoutMs = 45000): Promise<T> {
  if (!API_URL) throw new Error('API URL not configured');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      let msg = 'فشل الاتصال بالخادم';
      try { msg = (await res.json())?.error ?? msg; } catch {}
      throw new Error(msg);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

// ─── API functions ────────────────────────────────────────────────────────────

export function analyzeDecisionAI(
  decision: DecisionData,
  profile: Profile | null,
): Promise<AnalysisResult & { confidenceScore?: number }> {
  return post('/ai/analyze', { decision, profile });
}

export function getSimulation(
  profile: Profile | null,
  decision: DecisionData | null,
  analysis: AnalysisResult | null,
): Promise<SimulationResult> {
  return post('/ai/simulate', { profile, decision, analysis });
}

export function getDashboardInsights(
  profile: Profile | null,
  decisions: StoredDecision[],
  score: number,
): Promise<DashboardInsights> {
  return post('/ai/dashboard', { profile, decisions: serializeDecisions(decisions), score });
}

export function getRecommendations(
  profile: Profile | null,
  decisions: StoredDecision[],
): Promise<{ recommendations: AIRecommendation[] }> {
  return post('/ai/recommendations', { profile, decisions: serializeDecisions(decisions) });
}

export function getInsights(
  profile: Profile | null,
  decisions: StoredDecision[],
): Promise<InsightsResult> {
  return post('/ai/insights', { profile, decisions: serializeDecisions(decisions) });
}

export function summarizeDecisions(
  profile: Profile | null,
  decisions: StoredDecision[],
): Promise<SummaryResult> {
  return post('/ai/summarize', { profile, decisions: serializeDecisions(decisions) });
}

// ─── Chat streaming (SSE over fetch) ──────────────────────────────────────────

export interface ChatHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Stream a chat response. Calls onChunk for each text piece.
 * Resolves with the full response text when done.
 */
export async function streamChat(
  messages: ChatHistoryMessage[],
  profile: Profile | null,
  onChunk: (text: string) => void,
): Promise<string> {
  if (!API_URL) throw new Error('API URL not configured');
  const res = await fetch(`${API_URL}/ai/chat`, {
    method: 'POST',
    headers: { ...(await authHeaders()), Accept: 'text/event-stream' },
    body: JSON.stringify({ messages, profile }),
  });

  if (!res.ok) {
    let msg = 'فشل الاتصال بحصيف. حاول مرة أخرى.';
    try { msg = (await res.json())?.error ?? msg; } catch {}
    throw new Error(msg);
  }

  let full = '';

  const processBuffer = (buffer: string): string => {
    const events = buffer.split('\n\n');
    const rest = events.pop() ?? '';
    for (const evt of events) {
      const line = evt.split('\n').find(l => l.startsWith('data: '));
      if (!line) continue;
      try {
        const data = JSON.parse(line.slice(6));
        if (data.content) {
          full += data.content;
          onChunk(data.content);
        }
        if (data.error) throw new Error(data.error);
      } catch (e) {
        if (e instanceof Error && e.message && !(e instanceof SyntaxError)) throw e;
      }
    }
    return rest;
  };

  // React Native fetch may not expose res.body as a stream; fall back to full text.
  const body: ReadableStream<Uint8Array> | null = (res as any).body ?? null;
  if (body && typeof body.getReader === 'function') {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      buffer = processBuffer(buffer);
    }
    processBuffer(buffer + '\n\n');
  } else {
    const text = await res.text();
    processBuffer(text + '\n\n');
  }

  if (!full.trim()) throw new Error('لم يصل رد من حصيف. حاول مرة أخرى.');
  return full;
}
