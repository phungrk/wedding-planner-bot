import Fastify from 'fastify';
import { registerHealthRoutes } from './routes/health.routes.js';
import { registerAdminRoutes } from './routes/admin.routes.js';
import { registerMvpRoutes } from './routes/mvp.routes.js';

export function buildApp() {
  const app = Fastify({ logger: true });
  registerHealthRoutes(app);
  registerAdminRoutes(app);
  registerMvpRoutes(app);
  return app;
}
