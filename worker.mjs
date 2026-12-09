// StudyFlow on Cloudflare Workers: the built front end from ./dist plus the tutor API.
// The Groq key is a Worker secret (GROQ_API_KEY), never in the bundle.
import { createTutor } from './server/tutor.mjs';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const routeKey = `${request.method} ${url.pathname}`;

    const tutor = createTutor({
      apiKey: env.GROQ_API_KEY || env.STUDYFLOW_API_KEY || '',
      baseUrl: env.STUDYFLOW_API_URL || undefined,
      model: env.STUDYFLOW_MODEL || undefined,
    });

    if (tutor.routes[routeKey]) {
      let body = {};
      if (request.method === 'POST') {
        try {
          body = await request.json();
        } catch {
          return json({ error: 'bad_body' }, 400);
        }
      }
      const out = await tutor.handle(routeKey, body);
      return json(out.body, out.status);
    }

    if (url.pathname.startsWith('/api/')) {
      return json({ error: 'not_found' }, 404);
    }

    return env.ASSETS.fetch(request);
  },
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}
