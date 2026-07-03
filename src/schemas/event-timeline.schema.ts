import { type Static, Type } from '@sinclair/typebox';

export const TractiveTimelineEventSchema = Type.Object(
  {
    id: Type.String(),
    type: Type.String(),
    occurredAt: Type.Optional(Type.String()),
    startedAt: Type.Optional(Type.String()),
    endedAt: Type.Optional(Type.Union([Type.String(), Type.Null()])),
    zoneName: Type.Optional(Type.String()),
    zoneCategory: Type.Optional(Type.String()),
  },
  { additionalProperties: true },
);
export type TractiveTimelineEvent = Static<typeof TractiveTimelineEventSchema>;

export const TractiveTimelinePagingSchema = Type.Object(
  {
    nextUrl: Type.Optional(Type.String()),
  },
  { additionalProperties: true },
);

export const TractiveTimelineResponseSchema = Type.Object(
  {
    paging: TractiveTimelinePagingSchema,
    events: Type.Array(TractiveTimelineEventSchema),
  },
  { additionalProperties: true },
);
export type TractiveTimelineResponse = Static<typeof TractiveTimelineResponseSchema>;
