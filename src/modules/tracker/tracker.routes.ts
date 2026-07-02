import { Type } from '@sinclair/typebox';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { parseTrackerIds } from '../../lib/tracker-id';
import {
  ErrorResponseSchema,
  type TrackerIdParams,
  TrackerIdParamsSchema,
} from '../../schemas/common.schema';
import { TractiveTrackerSchema } from '../../schemas/tracker.schema';
import { createTrackerService } from './tracker.service';

export default fp(async function trackerRoutes(app: FastifyInstance) {
  const trackerService = createTrackerService(app);

  app.get<{ Params: TrackerIdParams }>(
    '/tracker/:trackerId',
    {
      schema: {
        description:
          'Get the full bulk-hydrated tracker status (battery, firmware, capabilities, power-saving zone) for a single tracker, or multiple comma-separated tracker ids. Richer than /hardware.',
        tags: ['tracker'],
        params: TrackerIdParamsSchema,
        response: {
          200: Type.Union([TractiveTrackerSchema, Type.Array(TractiveTrackerSchema)]),
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
          404: ErrorResponseSchema,
          500: ErrorResponseSchema,
        },
      },
    },
    async (request) => {
      const ids = parseTrackerIds(request.params.trackerId);
      if (ids.length > 1) {
        return trackerService.getTrackers(ids);
      }
      return trackerService.getTracker(ids[0]);
    },
  );
});
