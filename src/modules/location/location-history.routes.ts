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
  TractivePositionHistoryRangeSchema,
  TractivePositionHistorySchema,
} from '../../schemas/location.schema';
import { createLocationHistoryService } from './location-history.service';

const HistoryQuerySchema = Type.Object({
  time_from: Type.Number({ description: 'Unix timestamp lower bound, inclusive.' }),
  time_to: Type.Number({ description: 'Unix timestamp upper bound, inclusive.' }),
});

type HistoryQuery = {
  time_from: number;
  time_to: number;
};

export default fp(async function locationHistoryRoutes(app: FastifyInstance) {
  const locationHistoryService = createLocationHistoryService(app);

  app.get<{ Params: TrackerIdParams }>(
    '/location/:trackerId/history/range',
    {
      schema: {
        description: 'Get the earliest/latest unix timestamps available for tracker position history.',
        tags: ['location'],
        params: TrackerIdParamsSchema,
        response: {
          200: TractivePositionHistoryRangeSchema,
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
          404: ErrorResponseSchema,
          500: ErrorResponseSchema,
        },
      },
    },
    async (request) => {
      const [trackerId] = parseTrackerIds(request.params.trackerId);
      return locationHistoryService.getPositionHistoryRange(trackerId);
    },
  );

  app.get<{ Params: TrackerIdParams; Querystring: HistoryQuery }>(
    '/location/:trackerId/history',
    {
      schema: {
        description:
          'Get segmented tracker position history between unix time_from and time_to bounds.',
        tags: ['location'],
        params: TrackerIdParamsSchema,
        querystring: HistoryQuerySchema,
        response: {
          200: TractivePositionHistorySchema,
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
          404: ErrorResponseSchema,
          500: ErrorResponseSchema,
        },
      },
    },
    async (request) => {
      const [trackerId] = parseTrackerIds(request.params.trackerId);
      return locationHistoryService.getPositionHistory(trackerId, {
        timeFrom: request.query.time_from,
        timeTo: request.query.time_to,
      });
    },
  );
});
