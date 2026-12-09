import { Conversation, TopicId } from '../types/tutor';
import { MOCK_TOPICS } from '../data/mockTutor';

/** Stage numbers the student has answered correctly in one conversation. */
export function completedStageNumbers(conv: Conversation): Set<number> {
  const done = new Set<number>();
  for (const m of conv.messages) {
    if (m.role === 'tutor-stage' && m.isCorrect) done.add(m.stageNumber);
  }
  return done;
}

/** Stage the student is on now: first one not yet answered correctly. */
export function currentStageOf(conv: Conversation): number {
  if (conv.totalStages === 0) return 0;
  return Math.min(conv.totalStages, completedStageNumbers(conv).size + 1);
}

/** One chat per topic and level. Keep the first (newest) of each. */
export function dedupeConversations(list: Conversation[]): Conversation[] {
  const seen = new Set<string>();
  return list.filter((c) => {
    if (!c.topicId) return true;
    const key = `${c.topicId}|${c.level}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export interface TopicProgress {
  topicId: TopicId;
  completed: number;
  total: number;
  percent: number;
}

/** Stages completed / total stages per topic, across all chats of that topic. */
export function progressByTopic(
  conversations: Conversation[],
  totals: Record<TopicId, number>
): TopicProgress[] {
  const map = new Map<TopicId, Set<number>>();
  for (const c of conversations) {
    // Only the built-in topics have a fixed stage total to show progress against.
    if (!c.topicId || !(c.topicId in MOCK_TOPICS)) continue;
    const topicId = c.topicId as TopicId;
    const set = map.get(topicId) ?? new Set<number>();
    completedStageNumbers(c).forEach((n) => set.add(n));
    map.set(topicId, set);
  }
  const out: TopicProgress[] = [];
  map.forEach((set, topicId) => {
    const total = totals[topicId];
    out.push({
      topicId,
      completed: set.size,
      total,
      percent: Math.round((set.size / total) * 100),
    });
  });
  return out.sort((a, b) => b.percent - a.percent);
}
