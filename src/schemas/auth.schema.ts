import { type Static, Type } from '@sinclair/typebox';

export const TractiveAuthSchema = Type.Object(
  {
    user_id: Type.String(),
    client_id: Type.String(),
    expires_at: Type.Number(),
    access_token: Type.String(),
  },
  { additionalProperties: true },
);
export type TractiveAuth = Static<typeof TractiveAuthSchema>;

export const IsAuthenticatedResponseSchema = Type.Object({
  isAuthenticated: Type.Boolean(),
});
export type IsAuthenticatedResponse = Static<typeof IsAuthenticatedResponseSchema>;
