import type { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TrackerNotFoundError } from '../../errors';
import type { TractiveHardware } from '../../schemas/hardware.schema';
import { createHardwareService } from './hardware.service';

const jsonResponse = (data: unknown, ok = true, status = 200): Response =>
  ({
    ok,
    status,
    statusText: ok ? 'OK' : 'Error',
    json: async () => data,
  }) as Response;

const report = (id: string, battery: number): TractiveHardware =>
  ({ _id: id, battery_level: battery }) as unknown as TractiveHardware;

describe('createHardwareService', () => {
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

  it('returns the fetched hardware report for a tracker', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(report('a', 80)));
    const service = createHardwareService(app);

    await expect(service.getTrackerHardware('tracker-a')).resolves.toEqual(report('a', 80));
  });

  it("does not fall back to another tracker's cached report on error", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(report('a', 80)));
    const service = createHardwareService(app);
    await service.getTrackerHardware('tracker-a');

    fetchMock.mockResolvedValueOnce(jsonResponse(null, false, 500));
    await expect(service.getTrackerHardware('tracker-b')).rejects.toBeInstanceOf(
      TrackerNotFoundError,
    );
  });

  it("falls back to the tracker's own last known report on a later error", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(report('a', 80)));
    const service = createHardwareService(app);
    await service.getTrackerHardware('tracker-a');

    fetchMock.mockResolvedValueOnce(jsonResponse(null, false, 500));
    await expect(service.getTrackerHardware('tracker-a')).resolves.toEqual(report('a', 80));
  });

  it('derives the battery level from the hardware report', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(report('a', 42)));
    const service = createHardwareService(app);

    await expect(service.getBatteryLevel('tracker-a')).resolves.toBe(42);
  });

  it('derives battery levels for multiple trackers', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(report('a', 42)))
      .mockResolvedValueOnce(jsonResponse(report('b', 77)));
    const service = createHardwareService(app);

    await expect(service.getBatteryLevels(['tracker-a', 'tracker-b'])).resolves.toEqual([
      42, 77,
    ]);
  });
});
