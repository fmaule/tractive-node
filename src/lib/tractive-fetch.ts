import type { FastifyInstance } from 'fastify';
import { TRACTIVE_CLIENT_ID } from '../constants';
import { TractiveUpstreamError } from '../errors';

const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Shared authenticated-fetch helper used by every data-fetching module
 * (location, hardware, tracker, geofence, and lib/bulk.ts) instead of each
 * hand-rolling axios calls with the same header block, as the old repo did.
 *
 * - Always calls ensureAuthenticated() first, so callers never need to
 *   manually hit /auth beforehand.
 * - On a 401 specifically (our cache said the token was valid but Tractive
 *   disagrees — clock skew, server-side revocation, etc.), invalidates the
 *   cache and retries exactly once with a freshly-obtained token.
 * - Any other non-2xx (or a second 401) throws TractiveUpstreamError with
 *   the real upstream status.
 */
export async function tractiveFetch<T>(
  app: FastifyInstance,
  baseUrl: string,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = await app.authService.ensureAuthenticated();

  const doRequest = (bearer: string): Promise<Response> =>
    fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        'X-Tractive-Client': TRACTIVE_CLIENT_ID,
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bearer}`,
        ...init.headers,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

  let response = await doRequest(token);

  if (response.status === 401) {
    app.authService.invalidate();
    const freshToken = await app.authService.ensureAuthenticated();
    response = await doRequest(freshToken);
  }

  if (!response.ok) {
    throw new TractiveUpstreamError(
      response.status,
      `Tractive request to ${path} failed: ${response.status} ${response.statusText}`,
    );
  }

  return (await response.json()) as T;
}
