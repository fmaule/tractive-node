import { type Static, Type } from '@sinclair/typebox';

/**
 * Full bulk-hydrated geofence object (POST /3/bulk, _type: "geofence").
 * The stub-list endpoint (/tracker/:id/geofences) only returns
 * {_id,_type,_version} — this is the shape after hydration.
 * Confirmed via live capture, documented in docs/tractive-api-reference.md.
 */
export const TractiveGeofenceSchema = Type.Object(
  {
    _id: Type.String(),
    _type: Type.String(),
    _version: Type.String(),
    name: Type.String(),
    shape: Type.Union([
      Type.Literal('POLYGON'),
      Type.Literal('CIRCLE'),
      Type.Literal('RECTANGLE'),
    ]),
    coords: Type.Array(Type.Array(Type.Number())),
    radius: Type.Optional(Type.Number()),
    fence_type: Type.Union([Type.Literal('SAFE'), Type.Literal('DANGER')]),
    icon: Type.String(),
    active: Type.Boolean(),
    home_flag: Type.Boolean(),
    trigger: Type.Array(Type.String()),
    entered_at: Type.Unknown(),
    deleted_at: Type.Unknown(),
  },
  { additionalProperties: true },
);
export type TractiveGeofence = Static<typeof TractiveGeofenceSchema>;

export const GeofenceStubSchema = Type.Object(
  {
    _id: Type.String(),
    _type: Type.String(),
    _version: Type.String(),
  },
  { additionalProperties: true },
);
export type GeofenceStub = Static<typeof GeofenceStubSchema>;
