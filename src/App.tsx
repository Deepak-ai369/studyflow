import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, PanelLeft } from 'lucide-react';
import { ChatInputArea } from './components/ChatInputArea';
import { MessageList } from './components/MessageList';
import { Sidebar } from './components/Sidebar';
import {
  AVAILABLE_TOPICS_LIST,
  MOCK_TOPICS,
  buildCompletionMessage,
  buildDemoOnlyMessage,
  buildPlanMessage,
  buildStageMessage,
  createSeedConversations,
  matchTopic,
} from './data/mockTutor';
import {
  ChatMessage,
  Conversation,
  SkillLevel,
  TopicId,
} from './types/tutor';
import {
  currentStageOf,
  dedupeConversations,
  progressByTopic,
} from './utils/progress';
import { TodayView } from './components/TodayView';
import {
  AiStage,
  PriorMistake,
  aiAvailable,
  generateFeedback,
  generatePlan,
  generateReteach,
  generateStage,
} from './lib/tutorApi';
import { detectLanguage, simplerFromText } from './utils/language';
import {
  DailyState,
  FOCUS_MINUTES,
  PlanItem,
  addSeconds,
  addStage,
  buildDailyPlan,
  formatClock,
  lastWeek,
  loadDaily,
  saveDaily,
  streakOf,
  todayLog,
} from './utils/daily';

const STORAGE_KEY = 'studyflow_conversations_v2';
const SEED_FIX_KEY = 'studyflow_seed_answers_cleared_v1';

const isBuiltinTopic = (id: string | null): id is TopicId => !!id && id in MOCK_TOPICS;

/** Old builds shipped a sample chat already marked correct. Clear that once. */
function clearUnearnedSeedAnswers(list: Conversation[]): Conversation[] {
  return list.map((conv) => {
    if (!conv.id.startsWith('seed-')) return conv;
    return {
      ...conv,
      messages: conv.messages.map((m) =>
        m.role === 'tutor-stage' && typeof m.selectedOptionIndex === 'number' && !m.generated
          ? { ...m, selectedOptionIndex: undefined, isCorrect: undefined, feedback: undefined }
          : m
      ),
    };
  });
}

function loadInitialConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Conversation[];
      if (Array.isArray(parsed)) {
        let list = dedupeConversations(parsed);
        if (!localStorage.getItem(SEED_FIX_KEY)) {
          list = clearUnearnedSeedAnswers(list);
          localStorage.setItem(SEED_FIX_KEY, '1');
        }
        return list;
      }
    }
  } catch {
    // Ignore storage errors and fall back to seeded sample conversations
  }
  return createSeedConversations();
}

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>(
    loadInitialConversations
  );
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    null
  );
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  const [view, setView] = useState<'chat' | 'today'>('chat');
  const [daily, setDaily] = useState<DailyState>(() =>
    loadDaily(
      conversations.reduce(
        (n, c) =>
          n + c.messages.filter((m) => m.role === 'tutor-stage' && m.isCorrect).length,
        0
      )
    )
  );
  const [focusLeft, setFocusLeft] = useState<number>(FOCUS_MINUTES * 60);
  const [focusRunning, setFocusRunning] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [aiReady, setAiReady] = useState<boolean>(false);

  useEffect(() => {
    let alive = true;
    aiAvailable().then((ok) => {
      if (alive) setAiReady(ok);
    });
    return () => {
      alive = false;
    };
  }, []);

  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    } catch {
      // Ignore storage quota errors
    }
  }, [conversations]);

  useEffect(() => {
    saveDaily(daily);
  }, [daily]);

  // Focus timer: one tick a second, and each tick counts toward today's study time.
  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      setFocusLeft((left) => {
        if (left <= 1) {
          setFocusRunning(false);
          return 0;
        }
        return left - 1;
      });
      setDaily((d) => addSeconds(d, 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning]);

  const streak = useMemo(() => streakOf(daily), [daily]);
  const week = useMemo(() => lastWeek(daily), [daily]);
  const today = todayLog(daily);
  const plan = useMemo(
    () => buildDailyPlan(conversations, daily.goal),
    [conversations, daily.goal]
  );

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  // "Your progress": stages completed / total stages, per topic
  const progress = useMemo(
    () =>
      progressByTopic(conversations, {
        'python-loops': MOCK_TOPICS['python-loops'].stages.length,
        recursion: MOCK_TOPICS['recursion'].stages.length,
        'machine-learning-basics': MOCK_TOPICS['machine-learning-basics'].stages.length,
        'how-http-works': MOCK_TOPICS['how-http-works'].stages.length,
      }),
    [conversations]
  );

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      if (scrollAreaRef.current) {
        scrollAreaRef.current.scrollTo({
          top: scrollAreaRef.current.scrollHeight,
          behavior: 'smooth',
        });
      }
    });
  };

  const handleNewChat = () => {
    setView('chat');
    setActiveConversationId(null);
  };

  const appendMessage = (convId: string, msg: ChatMessage) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId ? { ...c, updatedAt: Date.now(), messages: [...c.messages, msg] } : c
      )
    );
  };

  const aiStageMessage = (
    topicKey: string,
    stageNumber: number,
    stage: AiStage
  ): ChatMessage => ({
    id: `stage-${stageNumber}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    role: 'tutor-stage',
    topicId: topicKey,
    stageNumber,
    stageTitle: stage.title,
    explanation: stage.explanation,
    codeExample: stage.codeExample,
    checkQuestion: stage.checkQuestion,
    generated: true,
  });

  /** Wrong answers from earlier stages, so the tutor can pick them up. */
  const collectMistakes = (conv: Conversation, beforeStage: number): PriorMistake[] =>
    conv.messages
      .filter(
        (m): m is Extract<ChatMessage, { role: 'tutor-stage' }> =>
          m.role === 'tutor-stage' &&
          m.stageNumber < beforeStage &&
          ((m.wrongPicks?.length ?? 0) > 0 ||
            (typeof m.selectedOptionIndex === 'number' && m.isCorrect === false))
      )
      .map((m) => {
        const pick =
          m.wrongPicks && m.wrongPicks.length
            ? m.wrongPicks[m.wrongPicks.length - 1]
            : (m.selectedOptionIndex as number);
        return {
          stageTitle: m.stageTitle,
          prompt: m.checkQuestion.prompt,
          chosen: m.checkQuestion.options[pick] ?? '',
          correct: m.checkQuestion.options[m.checkQuestion.correctIndex] ?? '',
        };
      });

  /** A stage opens only once the stage before it has had its check question answered. */
  const stageUnlocked = (conv: Conversation, stageNumber: number): boolean => {
    if (stageNumber <= 1) return true;
    const prev = conv.messages.find(
      (m) => m.role === 'tutor-stage' && m.stageNumber === stageNumber - 1
    );
    return (
      !!prev &&
      prev.role === 'tutor-stage' &&
      (typeof prev.selectedOptionIndex === 'number' || (prev.wrongPicks?.length ?? 0) > 0)
    );
  };

  const highestUnlockedStage = (conv: Conversation): number => {
    let n = 1;
    while (n < conv.totalStages && stageUnlocked(conv, n + 1)) n += 1;
    return n;
  };

  /** Next stage of a model-generated chat: ask the server, then append it. */
  const openAiStage = async (conv: Conversation, stageNumber: number) => {
    const planMsg = conv.messages.find((m) => m.role === 'tutor-plan');
    const stageTitle =
      planMsg && planMsg.role === 'tutor-plan'
        ? planMsg.stages.find((s) => s.stageNumber === stageNumber)?.title
        : undefined;
    setBusy(true);
    try {
      const stage = await generateStage({
        topic: conv.topicTitle ?? conv.title,
        level: conv.level,
        stageNumber,
        totalStages: conv.totalStages,
        stageTitle,
        days: conv.days,
        language: conv.language,
        priorMistakes: collectMistakes(conv, stageNumber),
      });
      if (!stage) throw new Error('no stage');
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conv.id
            ? {
                ...c,
                currentStageNumber: Math.max(c.currentStageNumber, stageNumber),
                updatedAt: Date.now(),
                messages: [...c.messages, aiStageMessage(String(c.topicId), stageNumber, stage)],
              }
            : c
        )
      );
      scrollToBottom();
    } catch {
      // The stage chips stay available, so the student can try again.
    } finally {
      setBusy(false);
    }
  };

  /** A topic outside the built-in set: the model writes the plan and the first stage. */
  const createAiConversation = async (
    rawTopicText: string,
    level: SkillLevel,
    days?: number
  ) => {
    const ready = await aiAvailable();
    if (!ready) {
      // No key on the server: keep the original demo behaviour.
      const demoId = `conv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const demoConv: Conversation = {
        id: demoId,
        title: rawTopicText.length > 36 ? `${rawTopicText.slice(0, 36)}…` : rawTopicText,
        topicId: null,
        level,
        days,
        currentStageNumber: 0,
        totalStages: 0,
        updatedAt: Date.now(),
        messages: [
          { id: `u-${Date.now()}`, role: 'student', text: rawTopicText, level, days },
          buildDemoOnlyMessage(rawTopicText),
        ],
      };
      setConversations((prev) => [demoConv, ...prev]);
      setActiveConversationId(demoId);
      setView('chat');
      scrollToBottom();
      return;
    }

    const language = detectLanguage(rawTopicText);
    const key = `ai:${rawTopicText.trim().toLowerCase()}`;
    const existing = conversations.find((c) => c.topicId === key && c.level === level);
    if (existing) {
      setActiveConversationId(existing.id);
      setView('chat');
      scrollToBottom();
      return;
    }

    const id = `conv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const studentMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'student',
      text: rawTopicText,
      level,
      days,
    };
    const conv: Conversation = {
      id,
      title: rawTopicText.length > 36 ? `${rawTopicText.slice(0, 36)}…` : rawTopicText,
      topicId: key,
      topicTitle: rawTopicText,
      level,
      days,
      language,
      currentStageNumber: 1,
      totalStages: 4,
      updatedAt: Date.now(),
      messages: [studentMsg],
      generated: true,
    };

    setConversations((prev) => [conv, ...prev]);
    setActiveConversationId(id);
    setView('chat');
    setBusy(true);

    try {
      const plan = await generatePlan(rawTopicText, level, days, language);
      if (!plan || !plan.stages?.length) throw new Error('no plan');
      const planMsg: ChatMessage = {
        id: `plan-${Date.now()}`,
        role: 'tutor-plan',
        topicId: key,
        topicTitle: rawTopicText,
        intro: plan.intro,
        stages: plan.stages,
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                totalStages: plan.stages.length,
                updatedAt: Date.now(),
                messages: [...c.messages, planMsg],
              }
            : c
        )
      );

      const stage = await generateStage({
        topic: rawTopicText,
        level,
        stageNumber: 1,
        totalStages: plan.stages.length,
        stageTitle: plan.stages[0]?.title,
        days,
        language,
      });
      if (!stage) throw new Error('no stage');
      appendMessage(id, aiStageMessage(key, 1, stage));
      scrollToBottom();
    } catch {
      appendMessage(id, {
        id: `ai-failed-${Date.now()}`,
        role: 'tutor-demo-only',
        requestedTopic: rawTopicText,
        message:
          'The AI tutor did not answer just now, so this chat has no lesson yet. Send the topic again in a moment, or pick one of the built-in topics below.',
        suggestedTopics: AVAILABLE_TOPICS_LIST.map(({ id: tid, title }) => ({ id: tid, title })),
      });
    } finally {
      setBusy(false);
    }
  };

  const createConversationForTopic = async (
    rawTopicText: string,
    level: SkillLevel,
    days?: number,
    explicitTopicId?: TopicId
  ) => {
    // With a model on the server, only an exact built-in topic name uses the
    // hand-written lesson. Everything else is a real question for the model.
    const ready = explicitTopicId ? true : await aiAvailable();
    const matchedTopicId =
      explicitTopicId ?? matchTopic(rawTopicText, ready ? 'strict' : 'loose');

    // Anything outside the built-in set goes to the model when a key is configured.
    if (!matchedTopicId) {
      void createAiConversation(rawTopicText, level, days);
      return;
    }

    // Never create a second chat for the same topic and level: reopen it.
    if (matchedTopicId) {
      const existing = conversations.find(
        (c) => c.topicId === matchedTopicId && c.level === level
      );
      if (existing) {
        setActiveConversationId(existing.id);
        scrollToBottom();
        return;
      }
    }
    const id = `conv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const studentMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'student',
      text: rawTopicText,
      level,
      days,
    };

    let newConv: Conversation;

    if (matchedTopicId) {
      const topic = MOCK_TOPICS[matchedTopicId];
      newConv = {
        id,
        title: topic.title,
        topicId: matchedTopicId,
        level,
        days,
        language: detectLanguage(rawTopicText),
        currentStageNumber: 1,
        totalStages: topic.stages.length,
        updatedAt: Date.now(),
        messages: [
          studentMsg,
          buildPlanMessage(matchedTopicId, level, days),
          buildStageMessage(matchedTopicId, 1, level),
        ],
      };
    } else {
      newConv = {
        id,
        title:
          rawTopicText.length > 36
            ? `${rawTopicText.slice(0, 36)}…`
            : rawTopicText,
        topicId: null,
        level,
        days,
        language: detectLanguage(rawTopicText),
        currentStageNumber: 0,
        totalStages: 0,
        updatedAt: Date.now(),
        messages: [studentMsg, buildDemoOnlyMessage(rawTopicText)],
      };
    }

    setConversations((prev) => [newConv, ...prev]);
    setActiveConversationId(newConv.id);
    setView('chat');
    scrollToBottom();
  };

  /** Open a topic at a given stage from the daily plan. */
  const openTopicStage = (topicId: TopicId, stageNumber: number) => {
    const conv = conversations.find((c) => c.topicId === topicId) ?? null;
    if (!conv) {
      void createConversationForTopic(MOCK_TOPICS[topicId].title, 'New to this', undefined, topicId);
      return;
    }
    setActiveConversationId(conv.id);
    setView('chat');
    if (window.innerWidth < 768) setSidebarOpen(false);
    // Never jump past an unanswered check question: open the furthest stage allowed.
    const openAt = stageUnlocked(conv, stageNumber) ? stageNumber : highestUnlockedStage(conv);
    const exists = conv.messages.some(
      (m) => m.role === 'tutor-stage' && m.stageNumber === openAt
    );
    if (!exists) {
      const msg = buildStageMessage(topicId, openAt, conv.level);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conv.id ? { ...c, updatedAt: Date.now(), messages: [...c.messages, msg] } : c
        )
      );
    }
    window.setTimeout(() => {
      document
        .getElementById(`stage-card-${openAt}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);
  };

  const handleSubmitTopic = (
    topicText: string,
    level: SkillLevel,
    days?: number
  ) => {
    void createConversationForTopic(topicText, level, days);
  };

  const handlePickSuggestedTopic = (topicId: TopicId, title: string) => {
    const level = activeConversation?.level ?? 'New to this';
    const days = activeConversation?.days;
    void createConversationForTopic(title, level, days, topicId);
  };

  const handleSelectPlanStage = (stageNumber: number) => {
    if (!activeConversation || !activeConversation.topicId) return;
    // Locked: the check question of the stage before it has not been answered yet.
    if (!stageUnlocked(activeConversation, stageNumber)) return;

    const existing = activeConversation.messages.find(
      (m) => m.role === 'tutor-stage' && m.stageNumber === stageNumber
    );

    if (existing) {
      const el = document.getElementById(`stage-card-${stageNumber}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    if (!isBuiltinTopic(activeConversation.topicId)) {
      void openAiStage(activeConversation, stageNumber);
      return;
    }

    const nextStageMsg = buildStageMessage(
      activeConversation.topicId as TopicId,
      stageNumber,
      activeConversation.level
    );

    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== activeConversation.id) return conv;
        return {
          ...conv,
          currentStageNumber: Math.max(conv.currentStageNumber, stageNumber),
          updatedAt: Date.now(),
          messages: [...conv.messages, nextStageMsg],
        };
      })
    );
    scrollToBottom();
  };

  const handleAnswerQuestion = (messageId: string, optionIndex: number) => {
    if (!activeConversation) return;

    const target = activeConversation.messages.find((m) => m.id === messageId);
    const firstCorrect =
      target?.role === 'tutor-stage' &&
      typeof target.selectedOptionIndex !== 'number' &&
      optionIndex === target.checkQuestion.correctIndex;

    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== activeConversation.id) return conv;
        return {
          ...conv,
          updatedAt: Date.now(),
          messages: conv.messages.map((msg) => {
            if (msg.id !== messageId || msg.role !== 'tutor-stage') return msg;
            if (typeof msg.selectedOptionIndex === 'number') return msg;
            const right = optionIndex === msg.checkQuestion.correctIndex;
            return {
              ...msg,
              selectedOptionIndex: optionIndex,
              isCorrect: right,
              wrongPicks: right ? msg.wrongPicks : [...(msg.wrongPicks ?? []), optionIndex],
            };
          }),
        };
      })
    );
    // The feedback and explanation sit below the options: bring them into view.
    scrollToBottom();
    if (firstCorrect) setDaily((d) => addStage(d));

    if (
      target &&
      target.role === 'tutor-stage' &&
      optionIndex !== target.checkQuestion.correctIndex &&
      !isBuiltinTopic(activeConversation.topicId)
    ) {
      const convId = activeConversation.id;
      const topicLabel = activeConversation.topicTitle ?? activeConversation.title;
      void generateFeedback({
        topic: topicLabel,
        stageTitle: target.stageTitle,
        prompt: target.checkQuestion.prompt,
        options: target.checkQuestion.options,
        chosen: optionIndex,
        correctIndex: target.checkQuestion.correctIndex,
        language: activeConversation.language,
      }).then((res) => {
        if (!res?.feedback) return;
        const note = res.feedback;
        setConversations((prev) =>
          prev.map((c) =>
            c.id !== convId
              ? c
              : {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === messageId && m.role === 'tutor-stage'
                      ? { ...m, feedback: note }
                      : m
                  ),
                }
          )
        );
      });
    }
  };

  const handleRetryQuestion = (messageId: string) => {
    if (!activeConversation) return;
    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== activeConversation.id) return conv;
        return {
          ...conv,
          messages: conv.messages.map((msg) => {
            if (msg.id !== messageId || msg.role !== 'tutor-stage') return msg;
            if (msg.isCorrect) return msg;
            return { ...msg, selectedOptionIndex: undefined, isCorrect: undefined };
          }),
        };
      })
    );
  };

  /** "I did not understand": teach this same stage again, more simply, in place. */
  const handleExplainAgain = async (messageId: string) => {
    if (!activeConversation) return;
    const conv = activeConversation;
    const target = conv.messages.find((m) => m.id === messageId);
    if (!target || target.role !== 'tutor-stage') return;

    const attempt = (target.reteachCount ?? 0) + 1;
    setConversations((prev) =>
      prev.map((c) =>
        c.id !== conv.id
          ? c
          : {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId && m.role === 'tutor-stage'
                  ? { ...m, simplerLoading: true, reteachCount: attempt }
                  : m
              ),
            }
      )
    );

    let simpler: { explanation: string; example?: string } | null = null;
    if (!isBuiltinTopic(conv.topicId)) {
      simpler = await generateReteach({
        topic: conv.topicTitle ?? conv.title,
        level: conv.level,
        stageTitle: target.stageTitle,
        explanation: target.simplerExplanation ?? target.explanation,
        question: target.checkQuestion.prompt,
        language: conv.language,
        attempt,
      });
    }

    const fallback = simplerFromText(target.explanation, target.codeExample);
    const text =
      simpler?.explanation ??
      (attempt > 1 ? `Slower again, only these lines matter:\n\n${fallback}` : fallback);

    setConversations((prev) =>
      prev.map((c) =>
        c.id !== conv.id
          ? c
          : {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId && m.role === 'tutor-stage'
                  ? {
                      ...m,
                      simplerExplanation: text,
                      simplerExample: simpler?.example,
                      simplerLoading: false,
                    }
                  : m
              ),
            }
      )
    );
  };

  const handleNextStage = (currentStageNumber: number) => {
    if (!activeConversation || !activeConversation.topicId) return;

    const nextNum = currentStageNumber + 1;
    const total = activeConversation.totalStages;

    if (!isBuiltinTopic(activeConversation.topicId)) {
      if (nextNum <= total) {
        const shown = activeConversation.messages.some(
          (m) => m.role === 'tutor-stage' && m.stageNumber === nextNum
        );
        if (shown) {
          document
            .getElementById(`stage-card-${nextNum}`)
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        void openAiStage(activeConversation, nextNum);
        return;
      }
      if (activeConversation.messages.some((m) => m.role === 'tutor-complete')) return;
      const right = activeConversation.messages.filter(
        (m) => m.role === 'tutor-stage' && m.isCorrect
      ).length;
      const topicLabel = activeConversation.topicTitle ?? activeConversation.title;
      appendMessage(activeConversation.id, {
        id: `complete-${Date.now()}`,
        role: 'tutor-complete',
        topicTitle: topicLabel,
        correctCount: right,
        totalCount: total,
        message: `Nice work finishing all ${total} stages of ${topicLabel}! You got ${right} out of ${total} check questions right on your first try.`,
      });
      scrollToBottom();
      return;
    }

    if (nextNum <= total) {
      const alreadyExists = activeConversation.messages.some(
        (m) => m.role === 'tutor-stage' && m.stageNumber === nextNum
      );
      if (alreadyExists) {
        const el = document.getElementById(`stage-card-${nextNum}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      const nextStageMsg = buildStageMessage(
        activeConversation.topicId as TopicId,
        nextNum,
        activeConversation.level
      );

      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== activeConversation.id) return conv;
          return {
            ...conv,
            currentStageNumber: Math.max(conv.currentStageNumber, nextNum),
            updatedAt: Date.now(),
            messages: [...conv.messages, nextStageMsg],
          };
        })
      );
      scrollToBottom();
    } else {
      // Topic complete summary
      const alreadyCompleted = activeConversation.messages.some(
        (m) => m.role === 'tutor-complete'
      );
      if (alreadyCompleted) return;

      const correctCount = activeConversation.messages.filter(
        (m) => m.role === 'tutor-stage' && m.isCorrect
      ).length;

      const completeMsg = buildCompletionMessage(
        activeConversation.topicId as TopicId,
        correctCount,
        total
      );

      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== activeConversation.id) return conv;
          return {
            ...conv,
            updatedAt: Date.now(),
            messages: [...conv.messages, completeMsg],
          };
        })
      );
      scrollToBottom();
    }
  };

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeConversationId === id) {
      setActiveConversationId(null);
    }
  };

  return (
    <div className="h-screen w-full flex bg-[#0a0a0d] text-[#e8eaf2] overflow-hidden">
      <Sidebar
        isOpen={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
        onToggleCollapse={() => setSidebarOpen(false)}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onNewChat={handleNewChat}
        onSelectConversation={(id) => {
          setActiveConversationId(id);
          setView('chat');
        }}
        onDeleteConversation={handleDeleteConversation}
        progress={progress}
        streak={streak}
        todayView={view === 'today'}
        onOpenToday={() => setView('today')}
      />

      {/* Main single-conversation area */}
      <div className="flex-1 min-w-0 flex flex-col h-full">
        {/* Top header */}
        <header className="h-14 shrink-0 border-b border-[#26262e] bg-[#0a0a0d] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
                title="Open sidebar"
                className="p-2 rounded-xl text-[#8a8fa3] hover:text-[#e8eaf2] hover:bg-[#121217] border border-transparent hover:border-[#26262e] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff]"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            )}

            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-base font-bold tracking-tight text-[#e8eaf2] whitespace-nowrap">
                StudyFlow
              </span>
              <span
                className={`hidden sm:inline-block px-2 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap shrink-0 ${
                  aiReady
                    ? 'bg-[#3fae6a]/12 border-[#3fae6a]/40 text-[#7fe0a3]'
                    : 'bg-[#121217] border-[#26262e] text-[#8a8fa3]'
                }`}
              >
                {aiReady ? 'AI tutor on' : 'Demo mode'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 min-w-0">
            {focusRunning && (
              <button
                type="button"
                onClick={() => setView('today')}
                title="Focus timer running"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[#6d7cff]/50 bg-[#6d7cff]/10 text-[11px] font-semibold text-[#c8ccff] tabular-nums shrink-0 cursor-pointer hover:bg-[#6d7cff]/20 transition-colors"
              >
                <Clock className="w-3.5 h-3.5" />
                {formatClock(focusLeft)}
              </button>
            )}
            <div className="text-xs text-[#8a8fa3] truncate">
              {activeConversation ? activeConversation.title : 'New chat'}
            </div>
          </div>
        </header>

        {/* Scrollable conversation stage */}
        {view === 'today' ? (
          <main className="flex-1 overflow-y-auto">
            <TodayView
              dateLabel={new Date().toLocaleDateString(undefined, {
                weekday: 'long',
                day: 'numeric',
                month: 'short',
              })}
              streak={streak}
              week={week}
              todayStages={today.stages}
              todaySeconds={today.seconds}
              goal={daily.goal}
              plan={plan}
              focusLeft={focusLeft}
              focusRunning={focusRunning}
              onStartFocus={() => setFocusRunning(true)}
              onPauseFocus={() => setFocusRunning(false)}
              onResetFocus={() => {
                setFocusRunning(false);
                setFocusLeft(FOCUS_MINUTES * 60);
              }}
              onStartPlanItem={(item: PlanItem) => openTopicStage(item.topicId, item.stageNumber)}
            />
          </main>
        ) : activeConversation ? (
          <>
            <main
              ref={scrollAreaRef}
              className="flex-1 overflow-y-auto scroll-smooth"
            >
              <MessageList
                messages={activeConversation.messages}
                totalStages={activeConversation.totalStages}
                onSelectPlanStage={handleSelectPlanStage}
                onAnswerQuestion={handleAnswerQuestion}
                onRetryQuestion={handleRetryQuestion}
                onExplainAgain={handleExplainAgain}
                onNextStage={handleNextStage}
                onPickSuggestedTopic={handlePickSuggestedTopic}
                onStartNewChat={handleNewChat}
                busy={busy}
              />
            </main>

            <ChatInputArea
              isNewChat={false}
              aiOn={aiReady}
              onSubmitTopic={handleSubmitTopic}
            />
          </>
        ) : (
          <main className="flex-1 overflow-y-auto flex flex-col">
            <ChatInputArea
              isNewChat={true}
              aiOn={aiReady}
              onSubmitTopic={handleSubmitTopic}
            />
          </main>
        )}
      </div>
    </div>
  );
}
