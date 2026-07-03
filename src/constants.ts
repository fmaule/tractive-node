/**
 * Global configuration for Tractive's API.
 *
 * Two base URLs are needed: the proven-working endpoints (auth, location,
 * hardware, geofence stub-list) all live under /4. The bulk-hydration
 * endpoint has only been confirmed under /3 — see docs/tractive-api-reference.md.
 */
export const TRACTIVE_BASE_URL_V4 = 'https://graph.tractive.com/4';
export const TRACTIVE_BASE_URL_V3 = 'https://graph.tractive.com/3';
export const TRACTIVE_CLIENT_ID = '6863b6545d3ac2bd948147db';
export const TRACTIVE_EVENT_TIMELINE_BASE_URL =
  'https://prod.eu-central-1.event-timeline-api.tractive.com';
