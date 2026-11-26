const sitekey = 'b04a2f1e-5184-4fdc-87e4-d15e2a7c367c';

function reply(status, headers = {}) {
  return new Response(null, {
    status,
    headers: { 'Cache-Control': 'no-store', ...headers },
  });
}

export default {
  async fetch(request) {
    if (request.method !== 'POST') return reply(405, { Allow: 'POST' });
    const contentType = request.headers.get('content-type')?.split(';')[0];
    if (contentType !== 'application/x-www-form-urlencoded') return reply(415);

    let body;
    try {
      body = await request.text();
    } catch {
      return reply(400);
    }
    if (body.length > 16_384) return reply(413);
    const response = new URLSearchParams(body).get('response')?.trim();
    if (!response) return reply(400);

    const secret = process.env.HCAPTCHA_SECRET?.trim();
    if (!secret) return reply(503);

    try {
      const result = await globalThis.fetch('https://api.hcaptcha.com/siteverify', {
        method: 'POST',
        body: new URLSearchParams({ secret, response, sitekey }),
        signal: AbortSignal.timeout(8_000),
      });
      if (!result.ok) return reply(503);
      const verification = await result.json();
      if (verification.success === true) return reply(204);
      const errors = verification['error-codes'] || [];
      if (errors.some(code => ['invalid-input-secret', 'missing-input-secret', 'sitekey-secret-mismatch'].includes(code))) {
        return reply(503);
      }
      return reply(422);
    } catch {
      return reply(503);
    }
  },
};
