import { describe, expect, it } from 'vitest';
import { NotAuthenticatedError } from '../../errors';
import type { TractiveAuth } from '../../schemas/auth.schema';
import { createAuthStore } from './auth.store';

const auth = (expiresInSeconds: number): TractiveAuth => ({
  user_id: 'u',
  client_id: 'c',
  expires_at: Math.floor(Date.now() / 1000) + expiresInSeconds,
  access_token: 'token',
});

describe('createAuthStore', () => {
  it('hasValidAuthentication is false with no cache', () => {
    const store = createAuthStore();
    expect(store.hasValidAuthentication()).toBe(false);
  });

  it('hasValidAuthentication is true for a token expiring well in the future', () => {
    const store = createAuthStore();
    store.setCache(auth(3600));
    expect(store.hasValidAuthentication()).toBe(true);
  });

  it('hasValidAuthentication is false for a token that already expired', () => {
    const store = createAuthStore();
    store.setCache(auth(-3600));
    expect(store.hasValidAuthentication()).toBe(false);
  });

  it('hasValidAuthentication is false when inside the 60s expiry buffer', () => {
    const store = createAuthStore();
    store.setCache(auth(30));
    expect(store.hasValidAuthentication()).toBe(false);
  });

  it('getAccessToken returns the token when authenticated', () => {
    const store = createAuthStore();
    store.setCache(auth(3600));
    expect(store.getAccessToken()).toBe('token');
  });

  it('getAccessToken throws NotAuthenticatedError when nothing is cached', () => {
    const store = createAuthStore();
    expect(() => store.getAccessToken()).toThrow(NotAuthenticatedError);
  });

  it('clearCache resets hasValidAuthentication to false', () => {
    const store = createAuthStore();
    store.setCache(auth(3600));
    store.clearCache();
    expect(store.hasValidAuthentication()).toBe(false);
  });
});
