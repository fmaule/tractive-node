import type { FastifyInstance } from 'fastify';
import { TRACTIVE_BASE_URL_V4 } from '../../constants';
import { TrackerNotFoundError } from '../../errors';
import { tractiveFetch } from '../../lib/tractive-fetch';
import type { TractiveLocation } from '../../schemas/location.schema';

export interface LocationService {
  getTrackerLocation(trackerId: string): Promise<TractiveLocation>;
  getTrackerLocations(trackerIds: string[]): Promise<TractiveLocation[]>;
}

export function createLocationService(app: FastifyInstance): LocationService {
  // Per-tracker-id cache: a transient error for tracker B never falls back
  // to tracker A's last known location.
  const lastLocationCache = new Map<string, TractiveLocation>();

  async function fetchTrackerLocation(trackerId: string): Promise<TractiveLocation> {
    try {
      const location = await tractiveFetch<TractiveLocation>(
        app,
        TRACTIVE_BASE_URL_V4,
        `/device_pos_report/${trackerId}`,
      );
      lastLocationCache.set(trackerId, location);
      return location;
    } catch (err) {
      const cached = lastLocationCache.get(trackerId);
      if (cached) {
        app.log.error(
          { trackerId, err },
          `Error fetching location for '${trackerId}', returning last known location instead`,
        );
        return cached;
      }
      throw new TrackerNotFoundError();
    }
  }

  return {
    getTrackerLocation: (trackerId) => fetchTrackerLocation(trackerId),
    getTrackerLocations: (trackerIds) =>
      Promise.all(trackerIds.map((id) => fetchTrackerLocation(id))),
  };
}
