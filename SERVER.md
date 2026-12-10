# Running the tutor yourself

The tutor lives in `server/` and is shared by both ways of running StudyFlow: the Cloudflare Worker
(`worker.mjs`) and the plain Node server (`server.mjs`). The model key is read from the environment
on the server. It is never sent to the browser and never lives in this repo.

## The local Node server

```bash
npm install
npm run build
GEMINI_API_KEY=... npm start        # http://127.0.0.1:8080
```

Or keep the key in a file:

```bash
STUDYFLOW_API_KEY_FILE=/run/secrets/groq_key npm start
```

It serves `dist/` and the three tutor routes:

- `GET  /api/tutor/health` returns `{"ok":true,"version":2}`.
- `GET  /api/tutor/providers` returns the default provider and which keys are configured.
- `POST /api/tutor/turn` runs one student turn and returns the new state, the message to show and
  which model answered.

The server has no dependencies outside Node itself.

## The Worker

```bash
npm run build
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put GROQ_API_KEY
npx wrangler deploy
```

`wrangler.jsonc` binds `dist/` as static assets and adds `TUTOR_LIMITER`, a limit of 10 requests a
minute per IP on `POST /api/tutor/turn`. The Worker fails closed if the binding is missing rather
than dropping the limit.

## Which model answers

`server/providers.mjs` holds the chain: Gemini (`gemini-3.5-flash-lite`, then
`gemini-flash-lite-latest`, then `gemini-4-hydrogen`), then Groq (`openai/gpt-oss-120b`). The client
may ask for `providerId: "groq"` to put Groq first. A provider that errors, times out or returns
something that is not a JSON object is skipped, and the next one is tried inside the same turn.

The turn deadline is 40 seconds: 22 seconds for the first model, 9 for each fallback, so a slow
free tier cannot hold the request open.

## What a turn returns

```json
{
  "state": { "version": 2, "phase": "CHECKPOINT", "...": "..." },
  "message": { "kind": "batch", "scenes": [ { "caption": "...", "diagram": { "layout": "sequence", "...": "..." } } ], "question": "..." },
  "provider": { "id": "gemini", "model": "gemini-3.5-flash-lite" }
}
```

The reply is validated against a schema before it is returned. If the shape is wrong the model is
asked once more, and if it is still wrong the turn returns an error the app can show. A wrong or
missing answer never advances the lesson state.
