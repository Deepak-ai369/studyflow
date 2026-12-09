import { Conversation, TopicId } from '../types/tutor';
import { MOCK_TOPICS } from '../data/mockTutor';
import { completedStageNumbers, currentStageOf } from './progress';

export interface DayLog {
  stages: number;
  seconds: number;
}

export interface DailyState {
  days: Record<string, DayLog>;
  goal: number;
}

export const DAILY_STORAGE_KEY = 'studyflow_daily_v1';
export const FOCUS_MINUTES = 25;
const DEFAULT_GOAL = 3;

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar day, e.g. 2026-12-09. */
export function dayKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function emptyLog(): DayLog {
  return { stages: 0, seconds: 0 };
}

export function loadDaily(seedStages: number): DailyState {
  try {
    const raw = localStorage.getItem(DAILY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DailyState;
      if (parsed && parsed.days && typeof parsed.days === 'object') {
        return { days: parsed.days, goal: parsed.goal || DEFAULT_GOAL };
      }
    }
  } catch {
    // ignore storage errors, fall through to a fresh state
  }
  const days: Record<string, DayLog> = {};
  days[dayKey()] = { stages: seedStages, seconds: 0 };
  return { days, goal: DEFAULT_GOAL };
}

export function saveDaily(state: DailyState) {
  try {
    localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function todayLog(state: DailyState): DayLog {
  return state.days[dayKey()] ?? emptyLog();
}

export function addStage(state: DailyState): DailyState {
  const key = dayKey();
  const cur = state.days[key] ?? emptyLog();
  return { ...state, days: { ...state.days, [key]: { ...cur, stages: cur.stages + 1 } } };
}

export function addSeconds(state: DailyState, n: number): DailyState {
  const key = dayKey();
  const cur = state.days[key] ?? emptyLog();
  return { ...state, days: { ...state.days, [key]: { ...cur, seconds: cur.seconds + n } } };
}

/** A day counts for the streak once a stage is done or a minute is studied. */
export function isActive(log?: DayLog): boolean {
  return !!log && (log.stages > 0 || log.seconds >= 60);
}

export function streakOf(state: DailyState): number {
  let streak = 0;
  const d = new Date();
  if (!isActive(state.days[dayKey(d)])) d.setDate(d.getDate() - 1);
  while (isActive(state.days[dayKey(d)])) {
    streak += 1;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export interface WeekDay {
  key: string;
  label: string;
  active: boolean;
  isToday: boolean;
}

export function lastWeek(state: DailyState): WeekDay[] {
  const labels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const out: WeekDay[] = [];
  const d = new Date();
  d.setDate(d.getDate() - 6);
  for (let i = 0; i < 7; i += 1) {
    const key = dayKey(d);
    out.push({
      key,
      label: labels[d.getDay()],
      active: isActive(state.days[key]),
      isToday: key === dayKey(),
    });
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  return `${pad(Math.floor(safe / 60))}:${pad(safe % 60)}`;
}

export function formatMinutes(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  if (mins < 1) return `${totalSeconds}s`;
  return `${mins} min`;
}

export interface PlanItem {
  topicId: TopicId;
  topicTitle: string;
  stageNumber: number;
  stageTitle: string;
  conversationId: string | null;
}

const TOPIC_ORDER: TopicId[] = [
  'python-loops',
  'recursion',
  'machine-learning-basics',
  'how-http-works',
];

/** Today's plan: the next unfinished stage of each topic, up to the daily goal. */
export function buildDailyPlan(conversations: Conversation[], goal: number): PlanItem[] {
  const items: PlanItem[] = [];
  for (const topicId of TOPIC_ORDER) {
    const topic = MOCK_TOPICS[topicId];
    const conv = conversations.find((c) => c.topicId === topicId) ?? null;
    const done = conv ? completedStageNumbers(conv) : new Set<number>();
    if (done.size >= topic.stages.length) continue;
    const stageNumber = conv ? currentStageOf(conv) : 1;
    const stage = topic.stages[stageNumber - 1];
    if (!stage) continue;
    items.push({
      topicId,
      topicTitle: topic.title,
      stageNumber,
      stageTitle: stage.title,
      conversationId: conv?.id ?? null,
    });
  }
  return items.slice(0, Math.max(1, goal));
}
