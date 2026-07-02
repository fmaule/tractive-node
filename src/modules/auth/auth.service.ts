import { TRACTIVE_BASE_URL_V4, TRACTIVE_CLIENT_ID } from '../../constants';
import { TractiveUpstreamError } from '../../errors';
import type { TractiveAuth } from '../../schemas/auth.schema';
import type { AuthStore } from './auth.store';

export interface AuthService {
  authenticate(): Promise<TractiveAuth>;
  ensureAuthenticated(): Promise<string>;
  isAuthenticated(): boolean;
  invalidate(): void;
}

export interface AuthServiceDeps {
  store: AuthStore;
  email: string;
  password: string;
}

export function createAuthService(deps: AuthServiceDeps): AuthService {
  // The singleflight lock: while a refresh is in flight, concurrent callers
  // join this promise instead of each firing their own POST /auth/token.
  // Safe without any extra locking primitive because JS never yields
  // between the "is inFlight set?" check and setting it below.
  let inFlight: Promise<TractiveAuth> | null = null;

  async function requestNewToken(): Promise<TractiveAuth> {
    const url =
      `${TRACTIVE_BASE_URL_V4}/auth/token` +
      `?platform_email=${encodeURIComponent(deps.email)}` +
      `&platform_token=${encodeURIComponent(deps.password)}` +
      `&grant_type=tractive`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'X-Tractive-Client': TRACTIVE_CLIENT_ID,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      throw new TractiveUpstreamError(
        res.status,
        `Tractive authentication failed: ${res.status} ${res.statusText}`,
      );
    }

    const auth = (await res.json()) as TractiveAuth;
    deps.store.setCache(auth);
    return auth;
  }

  async function authenticate(): Promise<TractiveAuth> {
    if (deps.store.hasValidAuthentication()) {
      return deps.store.getCache() as TractiveAuth;
    }

    if (inFlight) {
      return inFlight;
    }

    inFlight = requestNewToken().finally(() => {
      inFlight = null;
    });
    return inFlight;
  }

  async function ensureAuthenticated(): Promise<string> {
    const auth = await authenticate();
    return auth.access_token;
  }

  function isAuthenticated(): boolean {
    return deps.store.hasValidAuthentication();
  }

  function invalidate(): void {
    deps.store.clearCache();
  }

  return { authenticate, ensureAuthenticated, isAuthenticated, invalidate };
}
