import type { FastifyInstance } from 'fastify';
import { TRACTIVE_EVENT_TIMELINE_BASE_URL } from '../../constants';
import { tractiveFetch } from '../../lib/tractive-fetch';
import type { TractiveTimelineResponse } from '../../schemas/event-timeline.schema';

export interface EventTimelineQuery {
  timezone?: string;
  types?: string[];
  resumeFrom?: string;
}

export interface EventTimelineService {
  getPetEvents(petId: string, query?: EventTimelineQuery): Promise<TractiveTimelineResponse>;
}

export function createEventTimelineService(app: FastifyInstance): EventTimelineService {
  return {
    getPetEvents: (petId, query = {}) => {
      const params = new URLSearchParams({ petId });
      if (query.timezone) params.set('timezone', query.timezone);
      if (query.resumeFrom) params.set('resumeFrom', query.resumeFrom);
      for (const type of query.types ?? []) {
        params.append('types', type);
      }

      return tractiveFetch<TractiveTimelineResponse>(
        app,
        TRACTIVE_EVENT_TIMELINE_BASE_URL,
        `/api/1/events?${params.toString()}`,
      );
    },
  };
}
