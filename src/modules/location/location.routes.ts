import { Type } from '@sinclair/typebox';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { parseTrackerIds } from '../../lib/tracker-id';
import {
  ErrorResponseSchema,
  type TrackerIdParams,
  TrackerIdParamsSchema,
} from '../../schemas/common.schema';
import { TractiveLocationSchema } from '../../schemas/location.schema';
import { createLocationService } from './location.service';

export default fp(async function locationRoutes(app: FastifyInstance) {
  const locationService = createLocationService(app);

  app.get<{ Params: TrackerIdParams }>(
    '/location/:trackerId',
    {
      schema: {
        description:
          'Get the latest known location for a single tracker, or multiple comma-separated tracker ids.',
        tags: ['location'],
        params: TrackerIdParamsSchema,
        response: {
          200: Type.Union([TractiveLocationSchema, Type.Array(TractiveLocationSchema)]),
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
        return locationService.getTrackerLocations(ids);
      }
      return locationService.getTrackerLocation(ids[0]);
    },
  );
});
