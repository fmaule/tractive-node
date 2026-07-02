import type { FastifyInstance } from 'fastify';
import { TRACTIVE_BASE_URL_V3 } from '../constants';
import { tractiveFetch } from './tractive-fetch';

export interface BulkStub {
  _id: string;
  _type: string;
  _version?: string;
}

/**
 * Generic hydration helper: turns {_type,_id} stub references (as returned
 * by list endpoints like /tracker/:id/geofences) into full resource objects
 * in one round trip, via POST /3/bulk. Order-matched with the input array.
 * Shared by geofence.service.ts and tracker.service.ts.
 */
export async function hydrateStubs<T>(app: FastifyInstance, stubs: BulkStub[]): Promise<T[]> {
  if (stubs.length === 0) {
    return [];
  }

  const body = JSON.stringify(stubs.map(({ _type, _id }) => ({ _type, _id })));

  return tractiveFetch<T[]>(app, TRACTIVE_BASE_URL_V3, '/bulk?schema=flat&partial=true', {
    method: 'POST',
    body,
  });
}
