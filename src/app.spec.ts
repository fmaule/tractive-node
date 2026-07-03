import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from './app';
import type { AppConfig } from './config';

const jsonResponse = (data: unknown, ok = true, status = 200): Response =>
  ({
    ok,
    status,
    statusText: ok ? 'OK' : 'Error',
    json: async () => data,
  }) as Response;

const testConfig: AppConfig = {
  port: 0,
  tractiveEmail: 'test@example.com',
  tractivePassword: 'password',
  nodeEnv: 'test',
};

describe('app integration', () => {
  let app: FastifyInstance;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    app = buildApp(testConfig);
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /auth returns the real HTTP status on a Tractive auth failure, not always 200', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(null, false, 400));

    const response = await app.inject({ method: 'GET', url: '/auth' });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: {
        message: expect.stringContaining('Tractive authentication failed'),
      },
    });
  });

  it('GET /auth returns 200 with the token payload on success', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        user_id: 'u',
        client_id: 'c',
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        access_token: 'token-1',
      }),
    );

    const response = await app.inject({ method: 'GET', url: '/auth' });

    expect(response.statusCode).toBe(200);
    expect(response.json().access_token).toBe('token-1');
  });

  it('GET /auth/is-authenticated returns 200 with isAuthenticated:false without calling fetch', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/auth/is-authenticated',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ isAuthenticated: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('GET /events/:petId proxies event timeline filters', async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          user_id: 'u',
          client_id: 'c',
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          access_token: 'token-1',
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          paging: {},
          events: [{ id: 'event-1', type: 'safezoneEnter', occurredAt: '2026-07-02T04:12:49+02:00' }],
        }),
      );

    const response = await app.inject({
      method: 'GET',
      url: '/events/pet-1?timezone=Europe/Rome&types=safezoneEnter,safezoneExit',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().events).toEqual([
      { id: 'event-1', type: 'safezoneEnter', occurredAt: '2026-07-02T04:12:49+02:00' },
    ]);
    expect(fetchMock.mock.calls[1][0]).toContain(
      '/api/1/events?petId=pet-1&timezone=Europe%2FRome&types=safezoneEnter&types=safezoneExit',
    );
  });

  it('GET /location/:trackerId returns 400 for a too-short single tracker id (Fastify schema validation)', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/location/short',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.message).toContain('8 characters');
  });

  it('GET /location/:trackerId returns 400 when one segment of a comma-separated id is too short (custom validation)', async () => {
    // The whole param string is long enough to pass Fastify's schema-level
    // minLength check, so this exercises parseTrackerIds's per-segment
    // validation specifically.
    const response = await app.inject({
      method: 'GET',
      url: '/location/MDQYACER,short',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.message).toContain('short');
  });

  it('GET on an unknown route returns 404 with the {error:{message}} shape', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/does-not-exist',
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({
      error: { message: expect.stringContaining('not found') },
    });
  });

  it('GET /api renders the Swagger UI', async () => {
    const response = await app.inject({ method: 'GET', url: '/api' });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
  });
});
