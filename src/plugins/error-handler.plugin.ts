import type { FastifyError, FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

/**
 * Centralized error → HTTP status mapping. Every error thrown anywhere in a
 * route handler or service lands here with its real status code, instead of
 * being caught locally and reported as a 200 with an embedded status field
 * (the old NestJS repo's behavior).
 */
export default fp(async function errorHandlerPlugin(app: FastifyInstance) {
  app.setErrorHandler((error: FastifyError, request, reply) => {
    const statusCode = error.statusCode ?? 500;

    request.log.error({ err: error }, error.message);

    reply.code(statusCode).send({
      error: { message: error.message || 'Internal Server Error' },
    });
  });

  app.setNotFoundHandler((request, reply) => {
    reply.code(404).send({
      error: { message: `Route ${request.method} ${request.url} not found` },
    });
  });
});
