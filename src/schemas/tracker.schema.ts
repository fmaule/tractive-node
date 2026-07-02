import { type Static, Type } from '@sinclair/typebox';

/**
 * Full bulk-hydrated tracker status object (POST /3/bulk, _type: "tracker") —
 * richer than the /hardware endpoint's device_hw_report passthrough.
 * Shape confirmed via live capture, documented in docs/tractive-api-reference.md.
 */
export const TractiveTrackerSchema = Type.Object(
  {
    _id: Type.String(),
    _type: Type.String(),
    _version: Type.String(),
    hw_id: Type.String(),
    model_number: Type.String(),
    geofence_sensitivity: Type.Unknown(),
    hw_edition: Type.Unknown(),
    bluetooth_mac: Type.Unknown(),
    capabilities: Type.Array(Type.String()),
    supported_geofence_types: Type.Array(Type.String()),
    fw_version: Type.String(),
    battery_save_mode: Type.Boolean(),
    state: Type.String(),
    state_reason: Type.Unknown(),
    charging_state: Type.String(),
    battery_state: Type.String(),
    power_saving_zone_id: Type.Unknown(),
    prioritized_zone_id: Type.Unknown(),
    prioritized_zone_type: Type.Unknown(),
    prioritized_zone_last_seen_at: Type.Unknown(),
    prioritized_zone_entered_at: Type.Unknown(),
  },
  { additionalProperties: true },
);
export type TractiveTracker = Static<typeof TractiveTrackerSchema>;
