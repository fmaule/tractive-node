import type { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TrackerNotFoundError } from '../../errors';
import type { GeofenceStub, TractiveGeofence } from '../../schemas/geofence.schema';
import { createGeofenceService } from './geofence.service';

const jsonResponse = (data: unknown, ok = true, status = 200): Response =>
  ({
    ok,
    status,
    statusText: ok ? 'OK' : 'Error',
    json: async () => data,
  }) as Response;

const stub = (id: string): GeofenceStub =>
  ({ _id: id, _type: 'geofence', _version: 'stale' }) as GeofenceStub;

const hydrated = (id: string, name: string): TractiveGeofence =>
  ({
    _id: id,
    _type: 'geofence',
    _version: 'fresh',
    name,
  }) as unknown as TractiveGeofence;

describe('createGeofenceService', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let app: FastifyInstance;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    app = {
      authService: {
        ensureAuthenticated: vi.fn().mockResolvedValue('token'),
        invalidate: vi.fn(),
      },
      log: { error: vi.fn() },
    } as unknown as FastifyInstance;
  });

  it('fetches the stub list, hydrates it via bulk, and returns full geofence objects', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse([stub('a')]))
      .mockResolvedValueOnce(jsonResponse([hydrated('a', 'Home')]));
    const service = createGeofenceService(app);

    await expect(service.getTrackerGeofences('tracker-a')).resolves.toEqual([
      hydrated('a', 'Home'),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [stubListUrl] = fetchMock.mock.calls[0];
    expect(stubListUrl).toBe('https://graph.tractive.com/4/tracker/tracker-a/geofences');
    const [bulkUrl, bulkOptions] = fetchMock.mock.calls[1];
    expect(bulkUrl).toBe('https://graph.tractive.com/3/bulk?schema=flat&partial=true');
    expect(JSON.parse(bulkOptions.body)).toEqual([{ _type: 'geofence', _id: 'a' }]);
  });

  it('returns an empty array without a bulk call when the tracker has no geofences', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([]));
    const service = createGeofenceService(app);

    await expect(service.getTrackerGeofences('tracker-a')).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not fall back to another tracker's cached geofences on error", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse([stub('a')]))
      .mockResolvedValueOnce(jsonResponse([hydrated('a', 'Home')]));
    const service = createGeofenceService(app);
    await service.getTrackerGeofences('tracker-a');

    fetchMock.mockResolvedValueOnce(jsonResponse(null, false, 500));
    await expect(service.getTrackerGeofences('tracker-b')).rejects.toBeInstanceOf(
      TrackerNotFoundError,
    );
  });

  it("falls back to the tracker's own last known (hydrated) geofences on a later error", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse([stub('a')]))
      .mockResolvedValueOnce(jsonResponse([hydrated('a', 'Home')]));
    const service = createGeofenceService(app);
    await service.getTrackerGeofences('tracker-a');

    fetchMock.mockResolvedValueOnce(jsonResponse(null, false, 500));
    await expect(service.getTrackerGeofences('tracker-a')).resolves.toEqual([
      hydrated('a', 'Home'),
    ]);
  });

  it('fetches geofences for multiple trackers in parallel', async () => {
    // Two concurrent fetchTrackerGeofences calls interleave their stub-list
    // and bulk requests non-deterministically, so respond based on the
    // request itself rather than assuming a fixed call order.
    fetchMock.mockImplementation((url: string, options: RequestInit = {}) => {
      if (url.includes('/tracker/tracker-a/geofences')) return jsonResponse([stub('a')]);
      if (url.includes('/tracker/tracker-b/geofences')) return jsonResponse([stub('b')]);
      if (url.includes('/bulk')) {
        const body = JSON.parse(options.body as string) as Array<{
          _id: string;
        }>;
        const id = body[0]._id;
        return jsonResponse([hydrated(id, id === 'a' ? 'Home' : 'Work')]);
      }
      throw new Error(`Unexpected fetch call: ${url}`);
    });
    const service = createGeofenceService(app);

    await expect(
      service.getTrackerGeofencesForMany(['tracker-a', 'tracker-b']),
    ).resolves.toEqual([[hydrated('a', 'Home')], [hydrated('b', 'Work')]]);
  });
});
