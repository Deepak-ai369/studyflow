# StudyFlow

An open-source AI tutor for students in classes 9-12 learning coding and AI. The student names a
topic, the tutor writes a short plan, then teaches one idea at a time: a diagram, an explanation of
what the idea is and why it works, then a question.

Live demo: https://studyflow-tutor.deepak369ai.workers.dev

![A finished StudyFlow lesson](docs/studyflow.png)

## What it does

- **Setup.** Topic, goal, how familiar the student is with it (New to this, Know the basics,
  Comfortable), and a teaching language (Automatic, English, हिन्दी, Hinglish).
- **A prompt layer before the lesson.** What the student types goes through a short intent call and a
  fixed template first: what they are actually asking for, their level, the one thing the first
  lesson teaches, the real artifact it must show (a file, a command, a formula, real values), and
  what they can do at the end. "I want to learn java" becomes a named lesson and a specific first
  scene instead of being handed to the model as a sentence. If the intent call fails, a template
  built from their words is used and the lesson still starts.
- **A three-step plan** for the topic, written by the model and shown at the top. The step in
  progress is marked as the lesson moves.
- **Diagrams before words.** Each scene is one idea drawn in the browser from a small JSON spec:
  focus, sequence, cycle or compare layouts, plots, and simple series circuits. No image model and
  no stock pictures.
- **Explanations that teach.** Every diagram comes with four short parts: the idea, why it works, a
  worked example with real numbers or one line of code, and the mistake students usually make. The
  caption stays one line; the explanation carries the detail.
- **Ask a doubt.** The student can question any step ("but why?", "I don't get it"). The tutor answers
  that question from the lesson so far, using the last few exchanges, and the lesson does not move
  on: a question is never marked wrong and never counts as an attempt.
- **Checkpoint questions** come after the teaching, in the model's own words. An answer is marked
  right, partly right or wrong with a one-line reason. A wrong answer gets the same idea taught a
  different way before the question comes back.
- **Draw it yourself.** The draw stage gives the student a blank notebook and asks them to draw the
  relationship and label it. The tutor checks the labels and the links between them.
- **Recap.** The lesson ends with an application question and a small visual recap of the whole idea.
- **Saved on the device.** Lessons live in the browser's localStorage and can be reopened later.
  Nothing is stored on a server and there are no accounts.
- **Safety stop.** If a student writes about serious danger, self-harm or abuse, the tutor stops the
  lesson and points them to a trusted person or emergency help instead of teaching.

## How it works

`src/` is the front end, React 19 and TypeScript built with Vite.

| File | What it does |
| --- | --- |
| `src/App.tsx` | Lesson setup and the app shell |
| `src/components/TutorChat.tsx` | The lesson view: scenes, questions, the answer box |
| `src/components/MessageList.tsx` | Renders the messages of a turn |
| `src/components/FlowchartSvg.tsx` | Draws a diagram spec as SVG |
| `src/components/DiagramEditor.tsx` | The draw-it-yourself notebook |
| `src/hooks/useTutorSession.ts` | Requests, local session storage, page turning |
| `src/lib/activeTutorApi.ts` | Client for the tutor routes |
| `src/studyflow.css` | All of the styling |

`server/` is the tutor itself. Both runtimes share it.

| File | What it does |
| --- | --- |
| `server/tutor.mjs` | The three routes, the validate-and-retry loop, one retry per turn |
| `server/learningState.mjs` | The lesson state machine and its validation |
| `server/systemPrompt.mjs` | The teaching prompt: scenes, diagram schema, marking rules, safety |
| `server/brief.mjs` | The prompt layer: the intent call, the brief template, and its fallback |
| `server/promptBuilder.mjs` | What to ask the model at each phase |
| `server/providers.mjs` | Model transport and fallback |

A lesson starts in two calls. The first is short (about 400 output tokens, one model, no lesson
content): it turns the typed request into a brief. The second teaches that brief. Every other turn is
one call. Each call is asked for one JSON object and its answer is checked against a schema before
anything reaches the student. A malformed reply is asked for once more, then the turn fails with a
readable message instead of breaking the lesson.

Models: Gemini first (`gemini-3.5-flash-lite`, `gemini-flash-lite-latest`, `gemini-4-hydrogen`), with
Groq (`openai/gpt-oss-120b`) as the fallback when a Gemini call fails or times out. The list is in
`server/providers.mjs`. Keys are read on the server and never reach the browser.

## Run it locally

You need Node 18 or newer.

```bash
npm install
npm run build
export GEMINI_API_KEY=...     # or GROQ_API_KEY
npm start                     # http://127.0.0.1:8080
```

| Variable | Default | What it does |
| --- | --- | --- |
| `GEMINI_API_KEY` or `GOOGLE_API_KEY` | none | Gemini key, tried first |
| `GROQ_API_KEY` | none | Groq key, used as the fallback |
| `STUDYFLOW_API_KEY` | none | Older name for the Groq key, still read by `server.mjs` |
| `STUDYFLOW_API_KEY_FILE` | none | Read the Groq key from a file instead of the environment |
| `PORT` | `8080` | Port the local server listens on |

Without a key the app still loads and the setup form works; a lesson turn comes back with an error
message instead of a lesson. `npm run dev` starts Vite alone for front-end work.

## Deploy it on Cloudflare Workers

`wrangler.jsonc` deploys `worker.mjs` with `dist/` as static assets and a rate limit of 10 requests
a minute per IP on `POST /api/tutor/turn`.

```bash
npm run build
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put GROQ_API_KEY     # optional fallback
npx wrangler deploy
```

## Routes

| Route | Returns |
| --- | --- |
| `GET /api/tutor/health` | `{"ok":true,"version":2}` |
| `GET /api/tutor/providers` | `{"default":"gemini","available":{"gemini":true,"groq":true}}` |
| `POST /api/tutor/turn` | `{"state":...,"message":...,"provider":...}` for one student turn |

`POST /api/tutor/turn` takes the setup (`topic`, `goal`, `level`, `language`) plus either
`{"input":{"kind":"start"}}` or the previous `state` and the student's input, plus an optional
`history` of the last few exchanges (bounded on both ends). Answers, doubts, help requests, drawings
and the final application question all go through the same route.

## Tests

```bash
npm test
```

Fifteen tests over the turn endpoint, the state machine and the doubt path, with a stubbed model, so
no network or key is needed.

## Limits

- Free model tiers are slow and small: a turn takes about 15 to 25 seconds and daily quotas run out.
  The app says so when a turn fails rather than hanging.
- The lesson is written by a model, so it can be wrong. Check anything that matters.
- A lesson is one topic at a time and one question per checkpoint. No file uploads, no accounts,
  no teacher dashboard.
- For classroom use, check the model provider's age rules and the local consent rules for minors.
  In India that is the DPDP Act.

## License

MIT, see [LICENSE](LICENSE).
