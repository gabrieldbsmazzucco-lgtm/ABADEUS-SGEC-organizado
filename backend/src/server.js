import 'dotenv/config';
import { criarApp } from './app.js';

const app = await criarApp();
const porta = Number(process.env.PORT || 3000);
try {
  await app.listen({ port: porta, host: '0.0.0.0' });
} catch (erro) {
  app.log.error(erro);
  process.exit(1);
}
