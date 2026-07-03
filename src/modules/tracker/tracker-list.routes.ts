import { Type } from '@sinclair/typebox';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { ErrorResponseSchema } from '../../schemas/common.schema';
import { TractiveTrackerSchema } from '../../schemas/tracker.schema';
import { createTrackerListService } from './tracker-list.service';

export default fp(async function trackerListRoutes(app: FastifyInstance) {
  const trackerListService = createTrackerListService(app);

  app.get(
    '/trackers',
    {
      schema: {
        description: 'List the current Tractive user trackers as full bulk-hydrated tracker objects.',
        tags: ['tracker'],
        response: {
          200: Type.Array(TractiveTrackerSchema),
          401: ErrorResponseSchema,
          500: ErrorResponseSchema,
        },
      },
    },
    async () => trackerListService.getMyTrackers(),
  );
});
