import { createApp } from './server.mjs';

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
const secret = process.env.HCAPTCHA_SECRET?.trim();
if (!secret) {
  console.error('Configure HCAPTCHA_SECRET com a nova chave secreta do hCaptcha.');
  process.exit(1);
}
createApp({ secret }).listen(port, host, () => {
  console.log(`Alerta Terra em http://${host}:${port}`);
});
