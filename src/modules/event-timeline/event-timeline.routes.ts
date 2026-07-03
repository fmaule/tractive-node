import { Type } from '@sinclair/typebox';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { ErrorResponseSchema } from '../../schemas/common.schema';
import { TractiveTimelineResponseSchema } from '../../schemas/event-timeline.schema';
import { createEventTimelineService } from './event-timeline.service';

const EventTimelineParamsSchema = Type.Object({
  petId: Type.String({ minLength: 1 }),
});

const EventTimelineQuerySchema = Type.Object({
  timezone: Type.Optional(Type.String()),
  types: Type.Optional(Type.String({ description: 'Comma-separated event types.' })),
  resumeFrom: Type.Optional(Type.String()),
});

type EventTimelineParams = { petId: string };
type EventTimelineQuery = {
  timezone?: string;
  types?: string;
  resumeFrom?: string;
};

export default fp(async function eventTimelineRoutes(app: FastifyInstance) {
  const eventTimelineService = createEventTimelineService(app);

  app.get<{ Params: EventTimelineParams; Querystring: EventTimelineQuery }>(
    '/events/:petId',
    {
      schema: {
        description:
          'Get paginated Tractive event timeline entries for a pet. Types are comma-separated filters such as safezoneEnter,safezoneExit,walk.',
        tags: ['events'],
        params: EventTimelineParamsSchema,
        querystring: EventTimelineQuerySchema,
        response: {
          200: TractiveTimelineResponseSchema,
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
          500: ErrorResponseSchema,
        },
      },
    },
    async (request) =>
      eventTimelineService.getPetEvents(request.params.petId, {
        timezone: request.query.timezone,
        resumeFrom: request.query.resumeFrom,
        types: request.query.types
          ?.split(',')
          .map((type) => type.trim())
          .filter(Boolean),
      }),
  );
});
