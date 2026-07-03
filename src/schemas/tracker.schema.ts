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
    hw_id: Type.Optional(Type.String()),
    model_number: Type.Optional(Type.String()),
    geofence_sensitivity: Type.Optional(Type.Unknown()),
    hw_edition: Type.Optional(Type.Unknown()),
    bluetooth_mac: Type.Optional(Type.Unknown()),
    capabilities: Type.Optional(Type.Array(Type.String())),
    supported_geofence_types: Type.Optional(Type.Array(Type.String())),
    fw_version: Type.Optional(Type.String()),
    battery_save_mode: Type.Optional(Type.Boolean()),
    state: Type.Optional(Type.String()),
    state_reason: Type.Optional(Type.Unknown()),
    charging_state: Type.Optional(Type.String()),
    battery_state: Type.Optional(Type.String()),
    power_saving_zone_id: Type.Optional(Type.Unknown()),
    prioritized_zone_id: Type.Optional(Type.Unknown()),
    prioritized_zone_type: Type.Optional(Type.Unknown()),
    prioritized_zone_last_seen_at: Type.Optional(Type.Unknown()),
    prioritized_zone_entered_at: Type.Optional(Type.Unknown()),
  },
  { additionalProperties: true },
);
export type TractiveTracker = Static<typeof TractiveTrackerSchema>;
