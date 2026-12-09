// StudyFlow server: serves the built front end and the AI tutor routes.
// The model key stays here, in the process environment. The browser never sees it.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
const port = Number(process.env.PORT || 8080);

const baseUrl = (process.env.STUDYFLOW_API_URL || 'https://api.groq.com/openai/v1').replace(/\/+$/, '');
const model = process.env.STUDYFLOW_MODEL || 'openai/gpt-oss-120b';
const reasoning = process.env.STUDYFLOW_REASONING || (model.includes('gpt-oss') ? 'low' : '');

let apiKey = (process.env.STUDYFLOW_API_KEY || process.env.GROQ_API_KEY || '').trim();
const keyFile = process.env.STUDYFLOW_API_KEY_FILE || '';
if (!apiKey && keyFile) {
  try {
    apiKey = (await readFile(keyFile, 'utf8')).trim();
  } catch {
    console.error(`[studyflow] could not read key file: ${keyFile}`);
  }
}
const aiReady = () => apiKey.length > 0;

const SYSTEM = [
  'You are StudyFlow, a patient tutor for students in classes 9 to 12 in India learning coding and AI.',
  'Explain in short sentences with everyday examples.',
  'You always reply with a single JSON object and nothing else: no markdown, no code fences, no commentary.',
].join(' ');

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

async function callModel(userPrompt, maxTokens = 1600) {
  const payload = {
    model,
    temperature: 0.4,
    max_tokens: maxTokens,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM },
      { role: 'user', content: userPrompt },
    ],
  };
  if (reasoning) payload.reasoning_effort = reasoning;
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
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

const isText = (v) => typeof v === 'string' && v.trim().length > 0;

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

const routes = {
  'GET /api/tutor/health': async () => ({ ai: aiReady(), model: aiReady() ? model : null }),

  'POST /api/tutor/plan': async (body) => {
    const topic = String(body.topic || '').slice(0, 120);
    const level = String(body.level || 'New to this');
    const days = Number(body.days) > 0 ? Number(body.days) : 4;
    const plan = await ask(
      [
        `A student wants to learn: "${topic}".`,
        `Their level: ${level}. They want to get through it in about ${days} days.`,
        'Write a plan of exactly 4 stages that builds up one small step at a time, in the order they should be learnt.',
        'Reply with JSON only in this shape:',
        '{"intro":"<2 short sentences describing the plan>","stages":[{"stageNumber":1,"title":"<concrete stage title>","shortLabel":"<2-3 words>"},{"stageNumber":2,"title":"...","shortLabel":"..."},{"stageNumber":3,"title":"...","shortLabel":"..."},{"stageNumber":4,"title":"...","shortLabel":"..."}]}',
        'Every stage title must be different and specific to this topic. No markdown.',
      ].join('\n'),
      validPlan,
      'stages must be an array of 4 objects with title and shortLabel strings'
    );
    return { intro: plan.intro, stages: plan.stages.slice(0, 6).map((s, i) => ({ stageNumber: i + 1, title: s.title, shortLabel: s.shortLabel })) };
  },

  'POST /api/tutor/stage': async (body) => {
    const topic = String(body.topic || '').slice(0, 120);
    const level = String(body.level || 'New to this');
    const stageNumber = Math.max(1, Number(body.stageNumber) || 1);
    const totalStages = Math.max(1, Number(body.totalStages) || 4);
    const stageTitle = body.stageTitle ? String(body.stageTitle).slice(0, 120) : '';
    const stage = await ask(
      [
        `Topic: "${topic}". Student level: ${level}. This is stage ${stageNumber} of ${totalStages}.`,
        stageTitle ? `The plan calls this stage "${stageTitle}". Teach that.` : 'Choose a fitting next step and teach that.',
        'Teach only this one stage, in simple English for a class 9-12 student in India. Do not dump the whole topic.',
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

  'POST /api/tutor/feedback': async (body) => {
    const topic = String(body.topic || '').slice(0, 120);
    const stageTitle = String(body.stageTitle || '').slice(0, 120);
    const prompt = String(body.prompt || '').slice(0, 400);
    const options = Array.isArray(body.options) ? body.options.slice(0, 4).map((o) => String(o).slice(0, 160)) : [];
    const chosen = Number(body.chosen);
    const correct = Number(body.correctIndex);
    const letters = ['A', 'B', 'C', 'D'];
    const out = await ask(
      [
        `Topic: "${topic}". Stage: "${stageTitle}".`,
        `Check question: ${prompt}`,
        `Options: ${options.map((o, i) => `${letters[i]}) ${o}`).join(' | ')}`,
        `The student picked ${letters[chosen] ?? '?'}. The correct answer is ${letters[correct] ?? '?'}.`,
        'Reply with JSON only: {"feedback":"<1 or 2 sentences: why their pick is wrong and what to look at next. Do not just restate the right answer.>"}',
      ].join('\n'),
      (p) => p && isText(p.feedback),
      'feedback must be a non-empty string'
    );
    return { feedback: out.feedback };
  },
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(body);
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 100_000) throw new Error('body too large');
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function serveStatic(req, res, urlPath) {
  const rel = urlPath === '/' ? 'index.html' : decodeURIComponent(urlPath).replace(/^\/+/, '');
  let file = path.join(dist, rel);
  if (!file.startsWith(dist)) {
    res.writeHead(403).end('forbidden');
    return;
  }
  let data;
  try {
    data = await readFile(file);
  } catch {
    try {
      data = await readFile(path.join(dist, 'index.html'));
      file = 'index.html';
    } catch {
      res.writeHead(404).end('not found');
      return;
    }
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
  res.end(data);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  const key = `${req.method} ${url.pathname}`;

  if (routes[key]) {
    if (!aiReady()) {
      sendJson(res, 503, { error: 'ai_not_configured', message: 'No model key on the server.' });
      return;
    }
    try {
      const body = req.method === 'POST' ? await readBody(req) : {};
      const out = await routes[key](body);
      sendJson(res, 200, out);
    } catch (err) {
      const code = err.status === 429 ? 429 : err.status || 500;
      console.error(`[studyflow] ${key} failed:`, err.message, err.detail || '');
      sendJson(res, code, {
        error: code === 429 ? 'rate_limited' : 'model_error',
        message: code === 429 ? 'The free AI quota is busy. Wait a minute and try again.' : 'The tutor could not answer just now.',
      });
    }
    return;
  }

  if (url.pathname.startsWith('/api/')) {
    sendJson(res, 404, { error: 'not_found' });
    return;
  }

  await serveStatic(req, res, url.pathname);
});

server.listen(port, () => {
  console.log(`[studyflow] http://localhost:${port}  ai=${aiReady() ? 'on (' + model + ')' : 'off (mock topics only)'}`);
});
