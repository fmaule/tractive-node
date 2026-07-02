import { type Static, Type } from '@sinclair/typebox';

export const ErrorResponseSchema = Type.Object({
  error: Type.Object({
    message: Type.String(),
  }),
});
export type ErrorResponse = Static<typeof ErrorResponseSchema>;

/**
 * Path param schema for every /:trackerId route. This only documents
 * presence/shape for OpenAPI — the real per-id length validation (and
 * comma-separated multi-id splitting) happens in lib/tracker-id.ts, since
 * TypeBox can't cleanly express "each comma-separated segment must be >= 8
 * chars" declaratively.
 */
export const TrackerIdParamsSchema = Type.Object({
  trackerId: Type.String({
    minLength: 8,
    description: 'A single tracker id, or multiple comma-separated tracker ids.',
  }),
});
export type TrackerIdParams = Static<typeof TrackerIdParamsSchema>;
