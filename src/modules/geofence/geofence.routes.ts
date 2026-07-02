import { Type } from '@sinclair/typebox';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { parseTrackerIds } from '../../lib/tracker-id';
import {
  ErrorResponseSchema,
  type TrackerIdParams,
  TrackerIdParamsSchema,
} from '../../schemas/common.schema';
import { TractiveGeofenceSchema } from '../../schemas/geofence.schema';
import { createGeofenceService } from './geofence.service';

export default fp(async function geofenceRoutes(app: FastifyInstance) {
  const geofenceService = createGeofenceService(app);

  app.get<{ Params: TrackerIdParams }>(
    '/geofences/:trackerId',
    {
      schema: {
        description:
          'Get the full (bulk-hydrated) geofences for a single tracker, or multiple comma-separated tracker ids.',
        tags: ['geofence'],
        params: TrackerIdParamsSchema,
        response: {
          200: Type.Union([
            Type.Array(TractiveGeofenceSchema),
            Type.Array(Type.Array(TractiveGeofenceSchema)),
          ]),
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
        return geofenceService.getTrackerGeofencesForMany(ids);
      }
      return geofenceService.getTrackerGeofences(ids[0]);
    },
  );
});
