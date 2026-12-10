import http from 'node:http';
import path from 'node:path';

import {
  readFile,
  realpath,
} from 'node:fs/promises';

import { fileURLToPath } from 'node:url';
import { createTutor } from './server/tutor.mjs';
import { createProviders } from './server/providers.mjs';

const root = path.dirname(
  fileURLToPath(import.meta.url)
);

const dist = path.join(root, 'dist');
const port = Number(process.env.PORT || 8080);
const MAX_BODY = 32 * 1024;

// A key file is read before the providers are built, so the local server
// behaves exactly like the Worker (which gets keys from its secrets).
if (
  !process.env.STUDYFLOW_API_KEY &&
  !process.env.GROQ_API_KEY &&
  process.env.STUDYFLOW_API_KEY_FILE
) {
  process.env.STUDYFLOW_API_KEY = (
    await readFile(
      process.env.STUDYFLOW_API_KEY_FILE,
      'utf8'
    )
  ).trim();
}

const providers = createProviders({
  ...process.env,
  GROQ_API_KEY:
    process.env.STUDYFLOW_API_KEY ||
    process.env.GROQ_API_KEY ||
    '',
  GROQ_BASE_URL: process.env.STUDYFLOW_API_URL || '',
  GROQ_MODEL: process.env.STUDYFLOW_MODEL || '',
});

function makeTutor(providerId = '') {
  return createTutor({
    providers,
    providerId:
      typeof providerId === 'string'
        ? providerId
        : '',
  });
}

const tutor = makeTutor();

function sendJson(res, status, data) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });

  res.end(JSON.stringify(data));
}

async function readBody(req) {
  const chunks = [];
  let size = 0;

  if (
    Number(req.headers['content-length'] || 0) >
    MAX_BODY
  ) {
    throw Object.assign(
      new Error('Body too large'),
      { status: 413 }
    );
  }

  for await (const chunk of req) {
    size += chunk.length;

    if (size > MAX_BODY) {
      throw Object.assign(
        new Error('Body too large'),
        { status: 413 }
      );
    }

    chunks.push(chunk);
  }

  try {
    return JSON.parse(
      Buffer.concat(chunks).toString('utf8')
    );
  } catch {
    throw Object.assign(
      new Error('Invalid JSON'),
      { status: 400 }
    );
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

function insideDirectory(directory, filename) {
  const relative = path.relative(
    directory,
    filename
  );

  return (
    relative !== '..' &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}

async function serveStatic(req, res, pathname) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405).end();
    return;
  }

  const rel = decodeURIComponent(pathname)
    .replace(/^\/+/, '');

  let filename = path.resolve(
    dist,
    rel || 'index.html'
  );

  if (!insideDirectory(dist, filename)) {
    res.writeHead(403).end();
    return;
  }

  let content;

  try {
    const resolved = await realpath(filename);
    const resolvedDist = await realpath(dist);

    if (!insideDirectory(resolvedDist, resolved)) {
      res.writeHead(403).end();
      return;
    }

    content = await readFile(resolved);
  } catch {
    if (path.extname(rel)) {
      res.writeHead(404).end('Not found');
      return;
    }

    filename = path.join(dist, 'index.html');

    try {
      content = await readFile(filename);
    } catch {
      res.writeHead(404).end('Build the app first');
      return;
    }
  }

  res.writeHead(200, {
    'content-type':
      MIME[path.extname(filename)] ||
      'application/octet-stream',
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'referrer-policy': 'no-referrer',
  });

  res.end(
    req.method === 'HEAD'
      ? undefined
      : content
  );
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(
      req.url,
      `http://localhost:${port}`
    );

    const routeKey =
      `${req.method} ${url.pathname}`;

    if (tutor.routes.includes(routeKey)) {
      let raw = '';

      if (req.method === 'POST') {
        if (
          !req.headers['content-type']
            ?.startsWith('application/json')
        ) {
          sendJson(res, 415, {
            error: 'unsupported_media_type',
          });
          return;
        }

        const chunks = [];
        let size = 0;

        for await (const chunk of req) {
          size += chunk.length;

          if (size > MAX_BODY) {
            sendJson(res, 413, {
              error: 'payload_too_large',
            });
            return;
          }

          chunks.push(chunk);
        }

        raw = Buffer.concat(chunks).toString('utf8');
      }

      // The tutor speaks the same Request/Response contract as the Worker.
      const request = new Request(
        `http://127.0.0.1:${port}${url.pathname}`,
        {
          method: req.method,
          headers:
            req.method === 'POST'
              ? { 'content-type': 'application/json' }
              : {},
          body: req.method === 'POST' ? raw : undefined,
        }
      );

      const response = await tutor.handle(request);
      const headers = {};

      response.headers.forEach((value, key) => {
        headers[key] = value;
      });

      res.writeHead(response.status, headers);
      res.end(
        Buffer.from(await response.arrayBuffer())
      );
      return;
    }

    if (url.pathname.startsWith('/api/')) {
      sendJson(res, 404, { error: 'not_found' });
      return;
    }

    await serveStatic(req, res, url.pathname);
  } catch (error) {
    if (res.headersSent || res.destroyed) {
      res.end();
      return;
    }

    sendJson(res, error.status || 400, {
      error: 'request_failed',
    });
  }
});

server.requestTimeout = 30000;
server.headersTimeout = 10000;

// Local development server, not a public deployment.
server.listen(port, '127.0.0.1', () => {
  console.log(
    `StudyFlow: http://127.0.0.1:${port}`
  );
});
