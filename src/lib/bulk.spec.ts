import type { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { hydrateStubs } from './bulk';

const jsonResponse = (data: unknown): Response =>
  ({
    ok: true,
    status: 200,
    statusText: 'OK',
    json: async () => data,
  }) as Response;

describe('hydrateStubs', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let app: FastifyInstance;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    app = {
      authService: {
        ensureAuthenticated: vi.fn().mockResolvedValue('token-1'),
        invalidate: vi.fn(),
      },
    } as unknown as FastifyInstance;
  });

  it('returns an empty array without calling fetch when given no stubs', async () => {
    const result = await hydrateStubs(app, []);

    expect(result).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('posts to /bulk with a {_type,_id}-only body and returns the hydrated array', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse([{ _id: 'a', _type: 'geofence', _version: 'v1', name: 'Home' }]),
    );

    const result = await hydrateStubs(app, [
      { _id: 'a', _type: 'geofence', _version: 'stale-version' },
    ]);

    expect(result).toEqual([{ _id: 'a', _type: 'geofence', _version: 'v1', name: 'Home' }]);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://graph.tractive.com/3/bulk?schema=flat&partial=true');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual([{ _type: 'geofence', _id: 'a' }]);
  });
});
