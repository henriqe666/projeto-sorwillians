import { createApp } from './server.mjs';

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
const secret = process.env.HCAPTCHA_SECRET?.trim();
if (!secret) {
  console.error('Configure HCAPTCHA_SECRET com a nova chave secreta do hCaptcha.');
  process.exit(1);
}
const app = createApp({ secret });
app.on('error', error => {
  if (error.code === 'EADDRINUSE') {
    console.error(`A porta ${port} ja esta em uso. Feche o servidor anterior ou configure outra porta em PORT.`);
  } else {
    console.error(`O servidor nao iniciou (${error.code || 'erro desconhecido'}).`);
  }
  process.exitCode = 1;
});
app.listen(port, host, () => {
  console.log(`Alerta Terra em http://${host}:${port}`);
  console.log('Abra esse endereco no navegador e mantenha esta janela aberta.');
});
