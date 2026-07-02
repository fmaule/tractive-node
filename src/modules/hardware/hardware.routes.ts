import { Type } from '@sinclair/typebox';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { parseTrackerIds } from '../../lib/tracker-id';
import {
  ErrorResponseSchema,
  type TrackerIdParams,
  TrackerIdParamsSchema,
} from '../../schemas/common.schema';
import {
  BatteryLevelResponseSchema,
  TractiveHardwareSchema,
} from '../../schemas/hardware.schema';
import { createHardwareService } from './hardware.service';

export default fp(async function hardwareRoutes(app: FastifyInstance) {
  const hardwareService = createHardwareService(app);

  app.get<{ Params: TrackerIdParams }>(
    '/hardware/:trackerId',
    {
      schema: {
        description:
          'Get the latest hardware report for a single tracker, or multiple comma-separated tracker ids.',
        tags: ['hardware'],
        params: TrackerIdParamsSchema,
        response: {
          200: Type.Union([TractiveHardwareSchema, Type.Array(TractiveHardwareSchema)]),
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
        return hardwareService.getTrackerHardwareForMany(ids);
      }
      return hardwareService.getTrackerHardware(ids[0]);
    },
  );

  app.get<{ Params: TrackerIdParams }>(
    '/hardware/battery/:trackerId',
    {
      schema: {
        description:
          'Get the battery level for a single tracker, or multiple comma-separated tracker ids.',
        tags: ['hardware'],
        params: TrackerIdParamsSchema,
        response: {
          200: BatteryLevelResponseSchema,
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
        return hardwareService.getBatteryLevels(ids);
      }
      return hardwareService.getBatteryLevel(ids[0]);
    },
  );
});
