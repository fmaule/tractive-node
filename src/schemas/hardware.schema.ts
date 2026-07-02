import { type Static, Type } from '@sinclair/typebox';

export const TractiveHardwareSchema = Type.Object(
  {
    time: Type.Number(),
    battery_level: Type.Number(),
    clip_mounted_state: Type.Unknown(),
    _id: Type.String(),
    _type: Type.String(),
    _version: Type.String(),
    report_id: Type.String(),
    power_saving_zone_id: Type.Unknown(),
    hw_status: Type.Unknown(),
  },
  { additionalProperties: true },
);
export type TractiveHardware = Static<typeof TractiveHardwareSchema>;

export const BatteryLevelResponseSchema = Type.Union([
  Type.Number(),
  Type.Array(Type.Number()),
]);
