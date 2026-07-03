import type { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TractivePositionHistoryRange, TractivePositionSegment } from '../../schemas/location.schema';
import { createLocationHistoryService } from './location-history.service';

const jsonResponse = (data: unknown, ok = true, status = 200): Response =>
  ({
    ok,
    status,
    statusText: ok ? 'OK' : 'Error',
    json: async () => data,
  }) as Response;

describe('createLocationHistoryService', () => {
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

  it('fetches the valid position history range for a tracker', async () => {
    const range: TractivePositionHistoryRange = { first: 1758499200, last: 1783028512 };
    fetchMock.mockResolvedValueOnce(jsonResponse(range));
    const service = createLocationHistoryService(app);

    await expect(service.getPositionHistoryRange('MDQYACER')).resolves.toEqual(range);

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://graph.tractive.com/3/tracker/MDQYACER/positions/range',
    );
  });

  it('fetches segmented position history using unix time bounds', async () => {
    const segments: TractivePositionSegment[] = [
      [
        {
          time: 1782943252,
          latlong: [45.667541, 13.775606],
          alt: 74,
          speed: null,
          course: null,
          pos_uncertainty: 30,
          sensor_used: 'KNOWN_WIFI',
        },
      ],
    ];
    fetchMock.mockResolvedValueOnce(jsonResponse(segments));
    const service = createLocationHistoryService(app);

    await expect(
      service.getPositionHistory('MDQYACER', { timeFrom: 1782940000, timeTo: 1782950000 }),
    ).resolves.toEqual(segments);

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://graph.tractive.com/3/tracker/MDQYACER/positions.json_segments?time_from=1782940000&time_to=1782950000',
    );
  });
});
