import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TractiveUpstreamError } from '../../errors';
import type { TractiveAuth } from '../../schemas/auth.schema';
import { createAuthService } from './auth.service';
import { type AuthStore, createAuthStore } from './auth.store';

const jsonResponse = (data: unknown, ok = true, status = 200): Response =>
  ({
    ok,
    status,
    statusText: ok ? 'OK' : 'Error',
    json: async () => data,
  }) as Response;

const authPayload = (expiresInSeconds: number): TractiveAuth => ({
  user_id: 'u',
  client_id: 'c',
  expires_at: Math.floor(Date.now() / 1000) + expiresInSeconds,
  access_token: 'fresh-token',
});

describe('createAuthService', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let store: AuthStore;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    store = createAuthStore();
  });

  it('returns the cached auth without calling fetch when the cache is valid', async () => {
    store.setCache(authPayload(3600));
    const service = createAuthService({
      store,
      email: 'a@b.com',
      password: 'pw',
    });

    const result = await service.authenticate();

    expect(result.access_token).toBe('fresh-token');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fetches and caches a new token when the cache is empty', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(authPayload(3600)));
    const service = createAuthService({
      store,
      email: 'a@b.com',
      password: 'pw',
    });

    const result = await service.authenticate();

    expect(result.access_token).toBe('fresh-token');
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(store.hasValidAuthentication()).toBe(true);
  });

  it('ensureAuthenticated returns just the access token string', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(authPayload(3600)));
    const service = createAuthService({
      store,
      email: 'a@b.com',
      password: 'pw',
    });

    await expect(service.ensureAuthenticated()).resolves.toBe('fresh-token');
  });

  it('throws TractiveUpstreamError with the real status when Tractive rejects the login', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(null, false, 400));
    const service = createAuthService({
      store,
      email: 'a@b.com',
      password: 'wrong',
    });

    await expect(service.authenticate()).rejects.toSatisfy((err: unknown) => {
      expect(err).toBeInstanceOf(TractiveUpstreamError);
      expect((err as TractiveUpstreamError).statusCode).toBe(400);
      return true;
    });
  });

  it('deduplicates concurrent refreshes into a single outbound fetch call (singleflight)', async () => {
    let resolveFetch!: (value: Response) => void;
    const deferred = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
    fetchMock.mockReturnValueOnce(deferred);

    const service = createAuthService({
      store,
      email: 'a@b.com',
      password: 'pw',
    });

    // Fire two concurrent calls while the cache is empty and no request has
    // resolved yet — both should join the same in-flight request.
    const call1 = service.authenticate();
    const call2 = service.authenticate();

    resolveFetch(jsonResponse(authPayload(3600)));

    const [result1, result2] = await Promise.all([call1, call2]);

    expect(result1.access_token).toBe('fresh-token');
    expect(result2.access_token).toBe('fresh-token');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('allows a fresh refresh after a prior in-flight request has settled', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(authPayload(3600)))
      .mockResolvedValueOnce(jsonResponse(authPayload(3600)));
    const service = createAuthService({
      store,
      email: 'a@b.com',
      password: 'pw',
    });

    await service.authenticate();
    store.clearCache();
    await service.authenticate();

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('isAuthenticated delegates to the store', () => {
    const service = createAuthService({
      store,
      email: 'a@b.com',
      password: 'pw',
    });
    expect(service.isAuthenticated()).toBe(false);

    store.setCache(authPayload(3600));
    expect(service.isAuthenticated()).toBe(true);
  });

  it('invalidate clears the store cache', () => {
    store.setCache(authPayload(3600));
    const service = createAuthService({
      store,
      email: 'a@b.com',
      password: 'pw',
    });

    service.invalidate();

    expect(store.hasValidAuthentication()).toBe(false);
  });
});
