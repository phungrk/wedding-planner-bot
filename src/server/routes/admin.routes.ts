import type { FastifyInstance } from 'fastify';

export async function registerAdminRoutes(app: FastifyInstance): Promise<void> {
  app.get('/admin/ping', async () => ({ ok: true, area: 'admin' }));
}
