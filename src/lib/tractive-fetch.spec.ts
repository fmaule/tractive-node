import type { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TractiveUpstreamError } from '../errors';
import { tractiveFetch } from './tractive-fetch';

const jsonResponse = (data: unknown, ok = true, status = 200): Response =>
  ({
    ok,
    status,
    statusText: ok ? 'OK' : 'Error',
    json: async () => data,
  }) as Response;

describe('tractiveFetch', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let ensureAuthenticated: ReturnType<typeof vi.fn>;
  let invalidate: ReturnType<typeof vi.fn>;
  let app: FastifyInstance;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    ensureAuthenticated = vi.fn().mockResolvedValue('token-1');
    invalidate = vi.fn();
    app = {
      authService: { ensureAuthenticated, invalidate },
    } as unknown as FastifyInstance;
  });

  it('resolves the auth token before making the request and attaches it as a bearer header', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ hello: 'world' }));

    const result = await tractiveFetch(app, 'https://example.com', '/path');

    expect(result).toEqual({ hello: 'world' });
    expect(ensureAuthenticated).toHaveBeenCalledOnce();
    const [, options] = fetchMock.mock.calls[0];
    expect(options.headers.Authorization).toBe('Bearer token-1');
  });

  it('invalidates and retries exactly once on a 401, succeeding with a fresh token', async () => {
    ensureAuthenticated
      .mockResolvedValueOnce('stale-token')
      .mockResolvedValueOnce('fresh-token');
    fetchMock
      .mockResolvedValueOnce(jsonResponse(null, false, 401))
      .mockResolvedValueOnce(jsonResponse({ ok: true }));

    const result = await tractiveFetch(app, 'https://example.com', '/path');

    expect(result).toEqual({ ok: true });
    expect(invalidate).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [, secondOptions] = fetchMock.mock.calls[1];
    expect(secondOptions.headers.Authorization).toBe('Bearer fresh-token');
  });

  it('throws TractiveUpstreamError with the real status on a second consecutive 401', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(null, false, 401))
      .mockResolvedValueOnce(jsonResponse(null, false, 401));

    await expect(tractiveFetch(app, 'https://example.com', '/path')).rejects.toMatchObject({
      statusCode: 401,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('throws TractiveUpstreamError for a non-401 non-ok response, without retrying', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(null, false, 500));

    await expect(tractiveFetch(app, 'https://example.com', '/path')).rejects.toBeInstanceOf(
      TractiveUpstreamError,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
