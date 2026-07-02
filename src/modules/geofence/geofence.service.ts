import type { FastifyInstance } from 'fastify';
import { TRACTIVE_BASE_URL_V4 } from '../../constants';
import { TrackerNotFoundError } from '../../errors';
import { hydrateStubs } from '../../lib/bulk';
import { tractiveFetch } from '../../lib/tractive-fetch';
import type { GeofenceStub, TractiveGeofence } from '../../schemas/geofence.schema';

export interface GeofenceService {
  getTrackerGeofences(trackerId: string): Promise<TractiveGeofence[]>;
  getTrackerGeofencesForMany(trackerIds: string[]): Promise<TractiveGeofence[][]>;
}

/**
 * Unlike the old repo, this returns fully-hydrated geofence objects, not
 * {_id,_type,_version} stubs: the stub list is fetched from the proven /4
 * endpoint, then hydrated via POST /3/bulk (lib/bulk.ts). The per-tracker
 * cache stores the hydrated result, so error-fallback also returns full
 * objects.
 */
export function createGeofenceService(app: FastifyInstance): GeofenceService {
  const lastGeofencesCache = new Map<string, TractiveGeofence[]>();

  async function fetchTrackerGeofences(trackerId: string): Promise<TractiveGeofence[]> {
    try {
      const stubs = await tractiveFetch<GeofenceStub[]>(
        app,
        TRACTIVE_BASE_URL_V4,
        `/tracker/${trackerId}/geofences`,
      );
      const geofences = await hydrateStubs<TractiveGeofence>(app, stubs);
      lastGeofencesCache.set(trackerId, geofences);
      return geofences;
    } catch (err) {
      const cached = lastGeofencesCache.get(trackerId);
      if (cached) {
        app.log.error(
          { trackerId, err },
          `Error fetching geofences for '${trackerId}', returning last known geofences instead`,
        );
        return cached;
      }
      throw new TrackerNotFoundError();
    }
  }

  return {
    getTrackerGeofences: (trackerId) => fetchTrackerGeofences(trackerId),
    getTrackerGeofencesForMany: (trackerIds) =>
      Promise.all(trackerIds.map((id) => fetchTrackerGeofences(id))),
  };
}
