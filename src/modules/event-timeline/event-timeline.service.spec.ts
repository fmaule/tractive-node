import type { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createEventTimelineService } from './event-timeline.service';

const jsonResponse = (data: unknown, ok = true, status = 200): Response =>
  ({
    ok,
    status,
    statusText: ok ? 'OK' : 'Error',
    json: async () => data,
  }) as Response;

describe('createEventTimelineService', () => {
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
    } as unknown as FastifyInstance;
  });

  it('fetches paginated pet events with repeated type filters', async () => {
    const payload = {
      paging: { nextUrl: 'https://example.test/next' },
      events: [{ id: 'event-1', type: 'safezoneEnter', occurredAt: '2026-07-02T04:12:49+02:00' }],
    };
    fetchMock.mockResolvedValueOnce(jsonResponse(payload));
    const service = createEventTimelineService(app);

    await expect(
      service.getPetEvents('pet-1', {
        timezone: 'Europe/Rome',
        types: ['safezoneEnter', 'safezoneExit'],
        resumeFrom: '2026-07-02',
      }),
    ).resolves.toEqual(payload);

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://prod.eu-central-1.event-timeline-api.tractive.com/api/1/events?petId=pet-1&timezone=Europe%2FRome&resumeFrom=2026-07-02&types=safezoneEnter&types=safezoneExit',
    );
  });
});
