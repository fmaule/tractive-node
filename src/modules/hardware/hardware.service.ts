import type { FastifyInstance } from 'fastify';
import { TRACTIVE_BASE_URL_V4 } from '../../constants';
import { TrackerNotFoundError } from '../../errors';
import { tractiveFetch } from '../../lib/tractive-fetch';
import type { TractiveHardware } from '../../schemas/hardware.schema';

export interface HardwareService {
  getTrackerHardware(trackerId: string): Promise<TractiveHardware>;
  getTrackerHardwareForMany(trackerIds: string[]): Promise<TractiveHardware[]>;
  getBatteryLevel(trackerId: string): Promise<number>;
  getBatteryLevels(trackerIds: string[]): Promise<number[]>;
}

export function createHardwareService(app: FastifyInstance): HardwareService {
  const lastReportCache = new Map<string, TractiveHardware>();

  async function fetchTrackerHardware(trackerId: string): Promise<TractiveHardware> {
    try {
      const report = await tractiveFetch<TractiveHardware>(
        app,
        TRACTIVE_BASE_URL_V4,
        `/device_hw_report/${trackerId}`,
      );
      lastReportCache.set(trackerId, report);
      return report;
    } catch (err) {
      const cached = lastReportCache.get(trackerId);
      if (cached) {
        app.log.error(
          { trackerId, err },
          `Error fetching hardware report for '${trackerId}', returning last known report instead`,
        );
        return cached;
      }
      throw new TrackerNotFoundError();
    }
  }

  return {
    getTrackerHardware: (trackerId) => fetchTrackerHardware(trackerId),
    getTrackerHardwareForMany: (trackerIds) =>
      Promise.all(trackerIds.map((id) => fetchTrackerHardware(id))),
    getBatteryLevel: async (trackerId) => {
      const report = await fetchTrackerHardware(trackerId);
      return report.battery_level;
    },
    getBatteryLevels: async (trackerIds) => {
      const reports = await Promise.all(trackerIds.map((id) => fetchTrackerHardware(id)));
      return reports.map((report) => report.battery_level);
    },
  };
}
