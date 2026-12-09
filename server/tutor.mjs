// StudyFlow tutor core: prompts, model calls and the API routes.
// Shared by server.mjs (plain Node) and worker.mjs (Cloudflare Workers).
// The model key lives in the process environment, never in the browser.

const DEFAULT_BASE_URL = 'https://api.groq.com/openai/v1';
const DEFAULT_MODEL = 'openai/gpt-oss-120b';

const SYSTEM = [
  'You are StudyFlow, a patient tutor for students in classes 9 to 12 in India learning coding and AI.',
  'Explain in short sentences with everyday examples.',
  'Language rule: write the whole reply in the language the student used. Hindi in Devanagari script stays Hindi. Hinglish in Roman letters stays Hinglish in Roman letters. English stays English.',
  'Never mix two languages in one reply. Never translate the student question first and answer in English.',
  'You always reply with a single JSON object and nothing else: no markdown, no code fences, no commentary.',
].join(' ');

export function isText(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

/** The language the student actually wrote in, named for the prompt. */
export function languageName(text) {
  const t = String(text || '');
  if (/[\u0900-\u097F]/.test(t)) return 'Hindi, written in Devanagari script';
  const hinglish =
    /\b(hai|hain|kya|kaise|kaisi|kyu|kyun|nhi|nahi|mujhe|samajh|samjha|batao|bata|karo|karna|seekhna|sikhna|sikhao|padhna|chahiye|matlab|kaise hota|ke bare|kaise kaam)\b/i;
  if (hinglish.test(t)) return 'Hinglish, Hindi written in Roman (English) letters';
  return 'English';
}

function jsonFrom(text) {
  if (typeof text !== 'string') return null;
  const cleaned = text.replace(/```json/gi, '```').split('```').filter(Boolean).join(' ').trim();
  const a = cleaned.indexOf('{');
  const b = cleaned.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try {
    return JSON.parse(cleaned.slice(a, b + 1));
  } catch {
    return null;
  }
}

function validPlan(p) {
  return (
    p && isText(p.intro) && Array.isArray(p.stages) && p.stages.length >= 3 && p.stages.length <= 6 &&
    p.stages.every((s) => isText(s.title) && isText(s.shortLabel))
  );
}

function validStage(s) {
  const q = s?.checkQuestion;
  return (
    s && isText(s.title) && isText(s.explanation) && q && isText(q.prompt) &&
    Array.isArray(q.options) && q.options.length === 4 && q.options.every(isText) &&
    Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4 &&
    isText(q.explanation)
  );
}

function validReteach(r) {
  return r && isText(r.explanation);
}

function mistakeLines(body) {
  const list = Array.isArray(body.priorMistakes) ? body.priorMistakes.slice(-4) : [];
  const lines = [];
  for (const m of list) {
    const stage = String(m?.stageTitle || '').slice(0, 120);
    const prompt = String(m?.prompt || '').slice(0, 200);
    const chosen = String(m?.chosen || '').slice(0, 120);
    const correct = String(m?.correct || '').slice(0, 120);
    if (!prompt) continue;
    lines.push(`- stage "${stage}": asked "${prompt}", the student picked "${chosen}", the right answer was "${correct}"`);
  }
  if (!lines.length) return [];
  return [
    'Earlier in this chat the student answered these check questions wrong:',
    ...lines,
    'Use the most recent one: open this stage with one short line that names that mistake and clears it up, then teach the stage itself.',
  ];
}

export function createTutor({ apiKey = '', baseUrl = DEFAULT_BASE_URL, model = DEFAULT_MODEL, reasoning = '' } = {}) {
  const key = String(apiKey || '').trim();
  const base = String(baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '');
  const modelName = model || DEFAULT_MODEL;
  const effort = reasoning || (modelName.includes('gpt-oss') ? 'low' : '');

  async function callModel(userPrompt, maxTokens = 1600) {
    const payload = {
      model: modelName,
      temperature: 0.4,
      max_tokens: maxTokens,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: userPrompt },
      ],
    };
    if (effort) payload.reasoning_effort = effort;
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify(payload),
    });
    const body = await res.text();
    if (!res.ok) {
      const err = new Error(`model request failed (${res.status})`);
      err.status = res.status;
      err.detail = body.slice(0, 300);
      throw err;
    }
    const data = JSON.parse(body);
    return data?.choices?.[0]?.message?.content ?? '';
  }

  /** Ask the model, then ask once more if the shape is wrong. */
  async function ask(prompt, validate, repairNote) {
    let last = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const content = await callModel(
        attempt === 0 ? prompt : `${prompt}\n\nYour previous reply could not be used: ${repairNote}. Reply again with JSON only, in the exact shape asked for.`
      );
      const parsed = jsonFrom(content);
      if (parsed && validate(parsed)) return parsed;
      last = parsed;
    }
    const err = new Error('model reply did not match the required shape');
    err.status = 502;
    err.detail = JSON.stringify(last ?? {}).slice(0, 200);
    throw err;
  }

  const routes = {
    'GET /api/tutor/health': async () => ({ ai: key.length > 0, model: key.length > 0 ? modelName : null }),

    'POST /api/tutor/plan': async (body) => {
      const topic = String(body.topic || '').slice(0, 200);
      const level = String(body.level || 'New to this');
      const days = Number(body.days) > 0 ? Number(body.days) : 4;
      const lang = languageName(topic);
      const plan = await ask(
        [
          `A student wants to learn: "${topic}".`,
          `Their level: ${level}. They want to get through it in about ${days} days.`,
          `Write every word of the reply in ${lang}.`,
          'Write a plan of exactly 4 stages that builds up one small step at a time, in the order they should be learnt.',
          'Reply with JSON only in this shape:',
          '{"intro":"<2 short sentences describing the plan>","stages":[{"stageNumber":1,"title":"<concrete stage title>","shortLabel":"<2-3 words>"},{"stageNumber":2,"title":"...","shortLabel":"..."},{"stageNumber":3,"title":"...","shortLabel":"..."},{"stageNumber":4,"title":"...","shortLabel":"..."}]}',
          'Every stage title must be different and specific to this topic. No markdown.',
        ].join('\n'),
        validPlan,
        'stages must be an array of 4 objects with title and shortLabel strings'
      );
      return {
        intro: plan.intro,
        stages: plan.stages.slice(0, 6).map((s, i) => ({ stageNumber: i + 1, title: s.title, shortLabel: s.shortLabel })),
      };
    },

    'POST /api/tutor/stage': async (body) => {
      const topic = String(body.topic || '').slice(0, 200);
      const level = String(body.level || 'New to this');
      const stageNumber = Math.max(1, Number(body.stageNumber) || 1);
      const totalStages = Math.max(1, Number(body.totalStages) || 4);
      const stageTitle = body.stageTitle ? String(body.stageTitle).slice(0, 160) : '';
      const lang = languageName(topic);
      const stage = await ask(
        [
          `Topic: "${topic}". Student level: ${level}. This is stage ${stageNumber} of ${totalStages}.`,
          stageTitle ? `The plan calls this stage "${stageTitle}". Teach that.` : 'Choose a fitting next step and teach that.',
          `Write every word of the reply in ${lang}.`,
          ...mistakeLines(body),
          'Teach only this one stage, in simple words for a class 9-12 student in India. Do not dump the whole topic.',
          'Reply with JSON only in this shape:',
          '{"title":"<stage title>","explanation":"<90 to 140 words, plain sentences>","codeExample":"<short code sample, or empty string if none fits>","checkQuestion":{"prompt":"<one question that tests this stage>","options":["<A>","<B>","<C>","<D>"],"correctIndex":0,"explanation":"<1 or 2 sentences on why the right answer is right>"}}',
          'Rules: exactly 4 options, exactly one correct, correctIndex is 0 to 3, no "all of the above", options must be short.',
        ].join('\n'),
        validStage,
        'checkQuestion needs prompt, 4 option strings, an integer correctIndex from 0 to 3, and an explanation'
      );
      return {
        title: stage.title,
        explanation: stage.explanation,
        codeExample: isText(stage.codeExample) ? stage.codeExample : undefined,
        checkQuestion: {
          id: `ai-q-${Date.now()}`,
          prompt: stage.checkQuestion.prompt,
          options: stage.checkQuestion.options.slice(0, 4),
          correctIndex: stage.checkQuestion.correctIndex,
          explanation: stage.checkQuestion.explanation,
        },
      };
    },

    // "I did not understand": teach the same stage again, more simply. No new chat.
    'POST /api/tutor/reteach': async (body) => {
      const topic = String(body.topic || '').slice(0, 200);
      const level = String(body.level || 'New to this');
      const stageTitle = String(body.stageTitle || '').slice(0, 160);
      const explanation = String(body.explanation || '').slice(0, 1500);
      const question = String(body.question || '').slice(0, 400);
      const attempt = Math.max(1, Number(body.attempt) || 1);
      const lang = languageName(`${topic} ${explanation}`);
      const out = await ask(
        [
          `Topic: "${topic}". Student level: ${level}. Stage: "${stageTitle}".`,
          `This is what the student already read: ${explanation}`,
          question ? `The check question on this stage is: ${question}` : '',
          `The student says they did not understand it. This is attempt ${attempt} at explaining it again.`,
          `Write every word of the reply in ${lang}.`,
          'Teach the same stage again in a different and simpler way: shorter sentences, one everyday analogy from Indian daily life, and one tiny example. Add no new concept and no new jargon.',
          'If attempt is 2 or more, go even simpler: a single concrete example walked step by step, no definitions.',
          'Reply with JSON only: {"explanation":"<60 to 110 words>","example":"<one very short concrete example, or empty string>"}',
        ]
          .filter(Boolean)
          .join('\n'),
        validReteach,
        'explanation must be a non-empty string'
      );
      return {
        explanation: out.explanation,
        example: isText(out.example) ? out.example : undefined,
      };
    },

    'POST /api/tutor/feedback': async (body) => {
      const topic = String(body.topic || '').slice(0, 200);
      const stageTitle = String(body.stageTitle || '').slice(0, 160);
      const prompt = String(body.prompt || '').slice(0, 400);
      const options = Array.isArray(body.options) ? body.options.slice(0, 4).map((o) => String(o).slice(0, 160)) : [];
      const chosen = Number(body.chosen);
      const correct = Number(body.correctIndex);
      const letters = ['A', 'B', 'C', 'D'];
      const lang = languageName(`${topic} ${prompt}`);
      const out = await ask(
        [
          `Topic: "${topic}". Stage: "${stageTitle}".`,
          `Check question: ${prompt}`,
          `Options: ${options.map((o, i) => `${letters[i]}) ${o}`).join(' | ')}`,
          `The student picked ${letters[chosen] ?? '?'}. The correct answer is ${letters[correct] ?? '?'}.`,
          `Write every word of the reply in ${lang}.`,
          'Reply with JSON only: {"feedback":"<1 or 2 sentences: why their pick is wrong and what to look at next. Do not just restate the right answer.>"}',
        ].join('\n'),
        (p) => p && isText(p.feedback),
        'feedback must be a non-empty string'
      );
      return { feedback: out.feedback };
    },
  };

  return {
    aiReady: () => key.length > 0,
    modelName,
    routes,
    /** Run one route, with the same error shape for every route. */
    async handle(routeKey, body) {
      const route = routes[routeKey];
      if (!route) return { status: 404, body: { error: 'not_found' } };
      if (!key) {
        return { status: 503, body: { error: 'ai_not_configured', message: 'No model key on the server.' } };
      }
      try {
        const out = await route(body || {});
        return { status: 200, body: out };
      } catch (err) {
        const status = err.status === 429 ? 429 : err.status || 500;
        console.error(`[studyflow] ${routeKey} failed:`, err.message, err.detail || '');
        return {
          status,
          body: {
            error: status === 429 ? 'rate_limited' : 'model_error',
            message:
              status === 429
                ? 'The free AI quota is busy. Wait a minute and try again.'
                : 'The tutor could not answer just now.',
          },
        };
      }
    },
  };
}
