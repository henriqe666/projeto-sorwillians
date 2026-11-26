import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const sitekey = 'b04a2f1e-5184-4fdc-87e4-d15e2a7c367c';
const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/admin.html', ['admin.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
]);

function sendStatus(res, status) {
  res.writeHead(status, { 'Cache-Control': 'no-store' }).end();
}

export function createApp({ secret, verify = fetch }) {
  return createServer(async (req, res) => {
    const path = req.url.split('?')[0];
    if (req.method === 'GET' && assets.has(path)) {
      const [file, contentType] = assets.get(path);
      try {
        const content = await readFile(new URL(file, import.meta.url));
        res.writeHead(200, { 'Content-Type': contentType }).end(content);
      } catch {
        sendStatus(res, 500);
      }
      return;
    }
    if (path !== '/api/verificar-hcaptcha') return sendStatus(res, 404);
    if (req.method !== 'POST') return sendStatus(res, 405);
    if (!secret) return sendStatus(res, 503);
    if (!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded')) {
      return sendStatus(res, 415);
    }
    try {
      let size = 0;
      const chunks = [];
      for await (const chunk of req.iterator({ destroyOnReturn: false })) {
        size += chunk.length;
        if (size > 16_384) {
          req.resume();
          return sendStatus(res, 413);
        }
        chunks.push(chunk);
      }
      const response = new URLSearchParams(Buffer.concat(chunks).toString()).get('response');
      if (!response?.trim()) return sendStatus(res, 400);
      const result = await verify('https://api.hcaptcha.com/siteverify', {
        method: 'POST',
        body: new URLSearchParams({ secret, response, sitekey }),
        signal: AbortSignal.timeout(8_000),
      });
      if (!result.ok) return sendStatus(res, 503);
      const verification = await result.json();
      return sendStatus(res, verification.success === true ? 204 : 422);
    } catch {
      return sendStatus(res, 503);
    }
  });
}
