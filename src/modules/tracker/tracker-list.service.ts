import type { FastifyInstance } from 'fastify';
import { TRACTIVE_BASE_URL_V3 } from '../../constants';
import { hydrateStubs, type BulkStub } from '../../lib/bulk';
import { tractiveFetch } from '../../lib/tractive-fetch';
import type { TractiveTracker } from '../../schemas/tracker.schema';

export interface TrackerListService {
  getMyTrackers(): Promise<TractiveTracker[]>;
}

export function createTrackerListService(app: FastifyInstance): TrackerListService {
  return {
    getMyTrackers: async () => {
      const auth = await app.authService.authenticate();
      const stubs = await tractiveFetch<BulkStub[]>(
        app,
        TRACTIVE_BASE_URL_V3,
        `/user/${auth.user_id}/trackers`,
      );
      return hydrateStubs<TractiveTracker>(app, stubs);
    },
  };
}
