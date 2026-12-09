// StudyFlow server (plain Node): serves the built front end and the AI tutor routes.
// The model key stays here, in the process environment. The browser never sees it.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createTutor } from './server/tutor.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
const port = Number(process.env.PORT || 8080);

let apiKey = (process.env.STUDYFLOW_API_KEY || process.env.GROQ_API_KEY || '').trim();
const keyFile = process.env.STUDYFLOW_API_KEY_FILE || '';
if (!apiKey && keyFile) {
  try {
    apiKey = (await readFile(keyFile, 'utf8')).trim();
  } catch {
    console.error(`[studyflow] could not read key file: ${keyFile}`);
  }
}

const tutor = createTutor({
  apiKey,
  baseUrl: process.env.STUDYFLOW_API_URL || undefined,
  model: process.env.STUDYFLOW_MODEL || undefined,
  reasoning: process.env.STUDYFLOW_REASONING || '',
});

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

  if (tutor.routes[key]) {
    let body = {};
    if (req.method === 'POST') {
      try {
        body = await readBody(req);
      } catch {
        sendJson(res, 400, { error: 'bad_body' });
        return;
      }
    }
    const out = await tutor.handle(key, body);
    sendJson(res, out.status, out.body);
    return;
  }

  if (url.pathname.startsWith('/api/')) {
    sendJson(res, 404, { error: 'not_found' });
    return;
  }

  await serveStatic(req, res, url.pathname);
});

server.listen(port, () => {
  console.log(`[studyflow] http://localhost:${port}  ai=${tutor.aiReady() ? 'on (' + tutor.modelName + ')' : 'off (mock topics only)'}`);
});
