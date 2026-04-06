import { buildApp } from './server/app.js';

const port = Number(process.env.PORT ?? 8791);
const app = buildApp();
await app.listen({ port, host: '0.0.0.0' });
