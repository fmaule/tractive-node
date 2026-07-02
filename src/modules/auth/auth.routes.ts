import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { IsAuthenticatedResponseSchema, TractiveAuthSchema } from '../../schemas/auth.schema';
import { ErrorResponseSchema } from '../../schemas/common.schema';

export default fp(async function authRoutes(app: FastifyInstance) {
  app.get(
    '/auth',
    {
      schema: {
        description:
          'Authenticate against Tractive, reusing a cached token while it remains valid.',
        tags: ['auth'],
        response: {
          200: TractiveAuthSchema,
          401: ErrorResponseSchema,
          500: ErrorResponseSchema,
        },
      },
    },
    async () => {
      return app.authService.authenticate();
    },
  );

  app.get(
    '/auth/is-authenticated',
    {
      schema: {
        description: 'Check whether a currently valid (non-expired) token is cached.',
        tags: ['auth'],
        response: {
          200: IsAuthenticatedResponseSchema,
        },
      },
    },
    async () => {
      return { isAuthenticated: app.authService.isAuthenticated() };
    },
  );
});
