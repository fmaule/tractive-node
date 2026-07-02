import type { FastifyInstance } from 'fastify';
import { TrackerNotFoundError } from '../../errors';
import { hydrateStubs } from '../../lib/bulk';
import type { TractiveTracker } from '../../schemas/tracker.schema';

export interface TrackerService {
  getTracker(trackerId: string): Promise<TractiveTracker>;
  getTrackers(trackerIds: string[]): Promise<TractiveTracker[]>;
}

/**
 * NEW (not in the old NestJS repo): full bulk-hydrated tracker status
 * (battery/firmware/capabilities/power-saving-zone) — richer than
 * /hardware's device_hw_report passthrough. No preliminary list call is
 * needed since the tracker id itself is the bulk stub id.
 */
export function createTrackerService(app: FastifyInstance): TrackerService {
  const lastTrackerCache = new Map<string, TractiveTracker>();

  async function fetchTracker(trackerId: string): Promise<TractiveTracker> {
    try {
      const [tracker] = await hydrateStubs<TractiveTracker>(app, [
        { _type: 'tracker', _id: trackerId },
      ]);
      if (!tracker) {
        throw new TrackerNotFoundError();
      }
      lastTrackerCache.set(trackerId, tracker);
      return tracker;
    } catch (err) {
      const cached = lastTrackerCache.get(trackerId);
      if (cached) {
        app.log.error(
          { trackerId, err },
          `Error fetching tracker status for '${trackerId}', returning last known status instead`,
        );
        return cached;
      }
      throw new TrackerNotFoundError();
    }
  }

  return {
    getTracker: (trackerId) => fetchTracker(trackerId),
    getTrackers: (trackerIds) => Promise.all(trackerIds.map((id) => fetchTracker(id))),
  };
}
