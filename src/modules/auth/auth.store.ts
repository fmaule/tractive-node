import { NotAuthenticatedError } from '../../errors';
import type { TractiveAuth } from '../../schemas/auth.schema';

const EXPIRY_BUFFER_SECONDS = 60;

export interface AuthStore {
  getCache(): TractiveAuth | null;
  setCache(auth: TractiveAuth): void;
  clearCache(): void;
  hasValidAuthentication(): boolean;
  /**
   * Returns the currently cached access token, or throws if nothing is
   * cached. Deliberately does NOT check expiry — that's the job of
   * auth.service.ts's ensureAuthenticated(), which is the only sanctioned
   * way for downstream services to obtain a token. This getter exists for
   * the store's own tests and for callers that specifically want "whatever
   * is cached right now" without triggering a refresh.
   */
  getAccessToken(): string;
}

export function createAuthStore(): AuthStore {
  let cache: TractiveAuth | null = null;

  function hasValidAuthentication(): boolean {
    if (!cache) return false;
    const nowInSeconds = Math.floor(Date.now() / 1000);
    return cache.expires_at - EXPIRY_BUFFER_SECONDS > nowInSeconds;
  }

  return {
    getCache: () => cache,
    setCache: (auth) => {
      cache = auth;
    },
    clearCache: () => {
      cache = null;
    },
    hasValidAuthentication,
    getAccessToken: () => {
      if (!cache) {
        throw new NotAuthenticatedError();
      }
      return cache.access_token;
    },
  };
}
