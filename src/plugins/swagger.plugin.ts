import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

const DESCRIPTION = `
Tractive is a company that specializes in GPS tracking devices for pets, primarily dogs and cats. These devices allow
owners to keep tabs on the location of their pets in real-time via a mobile app. The Tractive GPS tracker can be easily
attached to the pet's collar and uses a combination of GPS, Wi-Fi, and cellular technology to provide accurate location
data. The service usually requires a subscription fee for access to the GPS tracking features.

In addition to tracking, some Tractive devices offer additional features such as activity monitoring, which gives you
insights into your pet's daily activities and behaviors. This can be useful for pet owners looking to monitor their
pet's health and well-being closely.

Since Tractive has no official, documented public API, this is an unofficial wrapper around their REST API.
`;

/**
 * OpenAPI docs are assembled dynamically from each route's TypeBox schema at
 * request time (GET /api/json) — there's no build-time swagger-spec.json to
 * keep in sync, unlike the old NestJS repo.
 */
export default fp(async function swaggerPlugin(app: FastifyInstance) {
  await app.register(swagger, {
    openapi: {
      info: {
        title: 'Tractive REST API',
        description: DESCRIPTION,
        version: '1.0.0',
      },
    },
  });

  await app.register(swaggerUi, {
    routePrefix: '/api',
  });
});
