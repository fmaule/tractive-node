import type { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TractiveTracker } from '../../schemas/tracker.schema';
import { createTrackerListService } from './tracker-list.service';

const jsonResponse = (data: unknown, ok = true, status = 200): Response =>
  ({
    ok,
    status,
    statusText: ok ? 'OK' : 'Error',
    json: async () => data,
  }) as Response;

const auth = {
  user_id: 'user-1',
  client_id: 'client-1',
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  access_token: 'token-1',
};

const tracker = (id: string): TractiveTracker => ({ _id: id, _type: 'tracker' }) as TractiveTracker;

describe('createTrackerListService', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let authenticate: ReturnType<typeof vi.fn>;
  let app: FastifyInstance;

  beforeEach(() => {
    fetchMock = vi.fn();
    authenticate = vi.fn().mockResolvedValue(auth);
    vi.stubGlobal('fetch', fetchMock);
    app = {
      authService: {
        authenticate,
        ensureAuthenticated: vi.fn().mockResolvedValue('token-1'),
        invalidate: vi.fn(),
      },
      log: { error: vi.fn() },
    } as unknown as FastifyInstance;
  });

  it('lists the current user trackers as bulk-hydrated tracker objects', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse([{ _id: 'MDQYACER', _type: 'tracker', _version: 'v1' }]))
      .mockResolvedValueOnce(jsonResponse([tracker('MDQYACER')]));

    const service = createTrackerListService(app);

    await expect(service.getMyTrackers()).resolves.toEqual([tracker('MDQYACER')]);
    expect(authenticate).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][0]).toBe('https://graph.tractive.com/3/user/user-1/trackers');
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual([
      { _type: 'tracker', _id: 'MDQYACER' },
    ]);
  });
});
