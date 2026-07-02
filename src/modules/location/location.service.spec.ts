import type { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TrackerNotFoundError } from '../../errors';
import type { TractiveLocation } from '../../schemas/location.schema';
import { createLocationService } from './location.service';

const jsonResponse = (data: unknown, ok = true, status = 200): Response =>
  ({
    ok,
    status,
    statusText: ok ? 'OK' : 'Error',
    json: async () => data,
  }) as Response;

const location = (id: string): TractiveLocation =>
  ({ _id: id, latlong: [1, 2] }) as unknown as TractiveLocation;

describe('createLocationService', () => {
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

  it('returns the fetched location for a tracker', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(location('a')));
    const service = createLocationService(app);

    await expect(service.getTrackerLocation('tracker-a')).resolves.toEqual(location('a'));
  });

  it("does not fall back to another tracker's cached location on error", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(location('a')));
    const service = createLocationService(app);
    await service.getTrackerLocation('tracker-a');

    fetchMock.mockResolvedValueOnce(jsonResponse(null, false, 500));
    await expect(service.getTrackerLocation('tracker-b')).rejects.toBeInstanceOf(
      TrackerNotFoundError,
    );
  });

  it("falls back to the tracker's own last known location on a later error", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(location('a')));
    const service = createLocationService(app);
    await service.getTrackerLocation('tracker-a');

    fetchMock.mockResolvedValueOnce(jsonResponse(null, false, 500));
    await expect(service.getTrackerLocation('tracker-a')).resolves.toEqual(location('a'));
  });

  it('fetches multiple tracker locations in parallel', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(location('a')))
      .mockResolvedValueOnce(jsonResponse(location('b')));
    const service = createLocationService(app);

    await expect(service.getTrackerLocations(['tracker-a', 'tracker-b'])).resolves.toEqual([
      location('a'),
      location('b'),
    ]);
  });
});
