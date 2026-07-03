import { type Static, Type } from '@sinclair/typebox';

export const TractiveLocationSchema = Type.Object(
  {
    time: Type.Number(),
    time_rcvd: Type.Number(),
    sensor_used: Type.String(),
    pos_status: Type.Unknown(),
    latlong: Type.Array(Type.Number()),
    speed: Type.Union([Type.Number(), Type.Null()]),
    course: Type.Union([Type.Number(), Type.Null()]),
    pos_uncertainty: Type.Number(),
    _id: Type.String(),
    _type: Type.String(),
    _version: Type.String(),
    altitude: Type.Number(),
    report_id: Type.String(),
    nearby_user_id: Type.Unknown(),
    power_saving_zone_id: Type.Unknown(),
  },
  { additionalProperties: true },
);
export type TractiveLocation = Static<typeof TractiveLocationSchema>;

export const TractivePositionPointSchema = Type.Object(
  {
    time: Type.Number(),
    latlong: Type.Array(Type.Number()),
    alt: Type.Optional(Type.Union([Type.Number(), Type.Null()])),
    altitude: Type.Optional(Type.Union([Type.Number(), Type.Null()])),
    speed: Type.Union([Type.Number(), Type.Null()]),
    course: Type.Union([Type.Number(), Type.Null()]),
    pos_uncertainty: Type.Number(),
    sensor_used: Type.String(),
  },
  { additionalProperties: true },
);
export type TractivePositionPoint = Static<typeof TractivePositionPointSchema>;

export const TractivePositionSegmentSchema = Type.Array(TractivePositionPointSchema);
export type TractivePositionSegment = Static<typeof TractivePositionSegmentSchema>;

export const TractivePositionHistorySchema = Type.Array(TractivePositionSegmentSchema);
export type TractivePositionHistory = Static<typeof TractivePositionHistorySchema>;

export const TractivePositionHistoryRangeSchema = Type.Object(
  {
    first: Type.Number(),
    last: Type.Number(),
  },
  { additionalProperties: true },
);
export type TractivePositionHistoryRange = Static<typeof TractivePositionHistoryRangeSchema>;
