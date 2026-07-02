import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { createAuthService } from './auth.service';
import { createAuthStore } from './auth.store';

/**
 * Decorates the Fastify instance with a single authStore/authService pair,
 * shared by every route/module that follows. Must be registered before any
 * route module that reads app.authService.
 */
export default fp(async function authPlugin(app: FastifyInstance) {
  const authStore = createAuthStore();
  const authService = createAuthService({
    store: authStore,
    email: app.config.tractiveEmail,
    password: app.config.tractivePassword,
  });

  app.decorate('authStore', authStore);
  app.decorate('authService', authService);
});
