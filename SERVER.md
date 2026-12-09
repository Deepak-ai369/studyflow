# Running StudyFlow with the AI tutor

The tutor routes live in `server.mjs` (plain Node, no dependencies). The model key is read from the
environment, never from the browser and never from this repo.

```
npm run build
STUDYFLOW_API_KEY_FILE=/path/to/keyfile PORT=8080 node server.mjs
```

- `STUDYFLOW_API_KEY_FILE` or `STUDYFLOW_API_KEY`: the Groq key (either one).
- `STUDYFLOW_API_URL`: defaults to `https://api.groq.com/openai/v1`.
- `STUDYFLOW_MODEL`: defaults to `openai/gpt-oss-120b`.

Routes:

- `GET  /api/tutor/health` -> `{ai: true|false}`. The app shows "AI tutor on" or "Demo mode" from this.
- `POST /api/tutor/plan`   -> 4-stage plan for any topic.
- `POST /api/tutor/stage`  -> one stage: explanation, optional code, one check question.
- `POST /api/tutor/feedback` -> short note on why a wrong pick is wrong.

With no key the server still serves the app; every topic outside the four built-in ones falls back to
the original demo card. The four built-in topics always use the hand-written content in
`src/data/mockTutor.ts`, so their flowcharts stay exact.

## Deploy (Cloudflare Workers)

The same routes also run as a Worker (`worker.mjs`) that serves the built app from `./dist`.

```
npm run build
npx wrangler deploy                 # publishes https://<name>.<account>.workers.dev
npx wrangler secret put GROQ_API_KEY
```

- The key is a Worker secret, never in the bundle and never in the repo.
- `wrangler.jsonc` serves `./dist` through the `ASSETS` binding with single-page fallback.
- Live build: https://studyflow.deepak369ai.workers.dev
