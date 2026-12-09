/** Talks to the StudyFlow server routes. The model key lives on the server, never here. */

export interface AiPlanStage {
  stageNumber: number;
  title: string;
  shortLabel: string;
}

export interface AiPlan {
  intro: string;
  stages: AiPlanStage[];
}

export interface AiCheckQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AiStage {
  title: string;
  explanation: string;
  codeExample?: string;
  checkQuestion: AiCheckQuestion;
}

export interface PriorMistake {
  stageTitle: string;
  prompt: string;
  chosen: string;
  correct: string;
}

let cachedHealth: boolean | null = null;

/** Is a model configured on the server? Cached after the first answer. */
export async function aiAvailable(): Promise<boolean> {
  if (cachedHealth !== null) return cachedHealth;
  try {
    const res = await fetch('/api/tutor/health', { headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as { ai?: boolean };
    cachedHealth = Boolean(data.ai);
  } catch {
    cachedHealth = false;
  }
  return cachedHealth;
}

async function post<T>(route: string, body: unknown, timeoutMs = 45000): Promise<T | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(route, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export function generatePlan(topic: string, level: string, days?: number, language?: 'en' | 'hi') {
  return post<AiPlan>('/api/tutor/plan', { topic, level, days, language });
}

export function generateStage(args: {
  topic: string;
  level: string;
  stageNumber: number;
  totalStages: number;
  stageTitle?: string;
  days?: number;
  language?: 'en' | 'hi';
  priorMistakes?: PriorMistake[];
}) {
  return post<AiStage>('/api/tutor/stage', args);
}

/** Teach the same stage again, more simply, in the same chat. */
export function generateReteach(args: {
  topic: string;
  level: string;
  stageTitle: string;
  explanation: string;
  question?: string;
  language?: 'en' | 'hi';
  attempt?: number;
}) {
  return post<{ explanation: string; example?: string }>('/api/tutor/reteach', args);
}

export function generateFeedback(args: {
  topic: string;
  stageTitle: string;
  prompt: string;
  options: string[];
  chosen: number;
  correctIndex: number;
  language?: 'en' | 'hi';
}) {
  return post<{ feedback: string }>('/api/tutor/feedback', args);
}
