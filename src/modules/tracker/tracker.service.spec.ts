import type { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TrackerNotFoundError } from '../../errors';
import type { TractiveTracker } from '../../schemas/tracker.schema';
import { createTrackerService } from './tracker.service';

const jsonResponse = (data: unknown, ok = true, status = 200): Response =>
  ({
    ok,
    status,
    statusText: ok ? 'OK' : 'Error',
    json: async () => data,
  }) as Response;

const tracker = (id: string, battery: string): TractiveTracker =>
  ({ _id: id, battery_state: battery }) as unknown as TractiveTracker;

describe('createTrackerService', () => {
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

  it('returns the bulk-hydrated tracker status for a single tracker', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([tracker('a', 'REGULAR')]));
    const service = createTrackerService(app);

    await expect(service.getTracker('tracker-a')).resolves.toEqual(tracker('a', 'REGULAR'));

    const [, options] = fetchMock.mock.calls[0];
    expect(JSON.parse(options.body)).toEqual([{ _type: 'tracker', _id: 'tracker-a' }]);
  });

  it('throws TrackerNotFoundError when bulk returns an empty array and nothing is cached', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([]));
    const service = createTrackerService(app);

    await expect(service.getTracker('unknown-tracker')).rejects.toBeInstanceOf(
      TrackerNotFoundError,
    );
  });

  it("does not fall back to another tracker's cached status on error", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([tracker('a', 'REGULAR')]));
    const service = createTrackerService(app);
    await service.getTracker('tracker-a');

    fetchMock.mockResolvedValueOnce(jsonResponse(null, false, 500));
    await expect(service.getTracker('tracker-b')).rejects.toBeInstanceOf(TrackerNotFoundError);
  });

  it("falls back to the tracker's own last known status on a later error", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([tracker('a', 'REGULAR')]));
    const service = createTrackerService(app);
    await service.getTracker('tracker-a');

    fetchMock.mockResolvedValueOnce(jsonResponse(null, false, 500));
    await expect(service.getTracker('tracker-a')).resolves.toEqual(tracker('a', 'REGULAR'));
  });

  it('fetches multiple trackers in parallel', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse([tracker('a', 'REGULAR')]))
      .mockResolvedValueOnce(jsonResponse([tracker('b', 'LOW')]));
    const service = createTrackerService(app);

    await expect(service.getTrackers(['tracker-a', 'tracker-b'])).resolves.toEqual([
      tracker('a', 'REGULAR'),
      tracker('b', 'LOW'),
    ]);
  });
});
