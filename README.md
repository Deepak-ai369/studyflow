# StudyFlow

An open-source AI tutor for students in classes 9-12 learning coding and AI, built as a chat.

A chat list on the left, one lesson on the right. The tutor teaches a single step at a time: a short
explanation, a code example, and one "check yourself" question before it moves on. Ask about any
topic and it writes the plan and the lesson itself.

![StudyFlow AI tutor](docs/ai-tutor.png)

## What is in here

- **Chat-style tutor.** A plan of 4 stages, then one stage at a time with a check question. A wrong
  answer turns red, says why, and lets the student try again.
- **Any topic, written by the model.** Topics outside the built-in set go to the model for the plan,
  each stage, and the note on a wrong answer.
- **Four built-in topics** with hand-drawn flowcharts (Python loops, Recursion, Machine learning
  basics, How HTTP works), so the app is useful with no key at all.
- **Today view.** A daily plan built from the next unfinished stage of each topic, a streak, and a
  25 minute focus timer that keeps counting while the student reads.
- **Your progress.** Stages completed per topic, with a bar.
- **Demo mode.** With no model key the app still runs, on the built-in topics only.

![Today view](docs/today.png)

## Run it

You need Node 18 or newer, and one OpenAI-compatible model endpoint. Groq's free plan is the easiest.

```bash
npm install
npm run build

# the key goes in the environment, never in the browser
export STUDYFLOW_API_KEY=gsk_...
npm start          # http://localhost:8080
```

| Variable | Default | What it does |
| --- | --- | --- |
| `STUDYFLOW_API_KEY` | none | Key for the model endpoint. Without it the app runs in demo mode. |
| `STUDYFLOW_API_KEY_FILE` | none | Read the key from a file instead, for a mounted secret. |
| `STUDYFLOW_API_URL` | `https://api.groq.com/openai/v1` | Any OpenAI-compatible endpoint (Groq, Ollama, vLLM). |
| `STUDYFLOW_MODEL` | `openai/gpt-oss-120b` | Model name at that endpoint. |
| `PORT` | `8080` | Port the server listens on. |

`npm run dev` starts Vite alone; the API routes live in `server.mjs`, so either build and run
`npm start`, or point a dev proxy at a running server.

## How it works

- `server.mjs` is a dependency-free Node server. It serves the built front end and exposes four
  routes: `GET /api/tutor/health`, `POST /api/tutor/plan`, `POST /api/tutor/stage` and
  `POST /api/tutor/feedback`.
- Each route builds a prompt, calls the model, parses the JSON, and checks the shape (four options,
  one correct index, a stage title, and so on). If the shape is wrong it asks once more, then gives up
  with a clean error. A 429 from the provider becomes "the free quota is busy", not a crash.
- The key stays inside the server process. The browser calls the routes and never sees it.
- The front end is React with Vite and Tailwind. `src/lib/tutorApi.ts` is the client for those routes.
  Everything else is local: conversations, streaks and study time live in `localStorage`.
- Built-in topics keep their hand-written content in `src/data/mockTutor.ts`. Everything else is
  generated, so generated stages have no flowchart.

## Limits

- Generated topics do not appear in "Your progress" or in the daily plan yet, because both use a fixed
  stage count per built-in topic.
- One multiple-choice question per stage. No free-text answers, no file uploads.
- Free model tiers have daily limits; the app shows a retry message when they are hit.
- Lesson text is written by a model, so check anything important. Nothing is stored on a server and
  the app collects no personal data.

## License

MIT, see [LICENSE](LICENSE).
