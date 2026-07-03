import type { FastifyInstance } from 'fastify';
import { TRACTIVE_BASE_URL_V3 } from '../../constants';
import { tractiveFetch } from '../../lib/tractive-fetch';
import type {
  TractivePositionHistory,
  TractivePositionHistoryRange,
} from '../../schemas/location.schema';

export interface PositionHistoryBounds {
  timeFrom: number;
  timeTo: number;
}

export interface LocationHistoryService {
  getPositionHistoryRange(trackerId: string): Promise<TractivePositionHistoryRange>;
  getPositionHistory(
    trackerId: string,
    bounds: PositionHistoryBounds,
  ): Promise<TractivePositionHistory>;
}

export function createLocationHistoryService(app: FastifyInstance): LocationHistoryService {
  return {
    getPositionHistoryRange: (trackerId) =>
      tractiveFetch<TractivePositionHistoryRange>(
        app,
        TRACTIVE_BASE_URL_V3,
        `/tracker/${trackerId}/positions/range`,
      ),

    getPositionHistory: (trackerId, bounds) => {
      const params = new URLSearchParams({
        time_from: String(bounds.timeFrom),
        time_to: String(bounds.timeTo),
      });

      return tractiveFetch<TractivePositionHistory>(
        app,
        TRACTIVE_BASE_URL_V3,
        `/tracker/${trackerId}/positions.json_segments?${params.toString()}`,
      );
    },
  };
}
