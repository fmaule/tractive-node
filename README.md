# (Unofficial) Tractive REST API — tractive-ts

[Tractive](https://tractive.com/) is a company that specializes in GPS tracking devices for pets, primarily dogs and cats. These devices allow
owners to keep tabs on the location of their pets in real-time via a mobile app. The Tractive GPS tracker can be easily
attached to the pet's collar and uses a combination of GPS, Wi-Fi, and cellular technology to provide accurate location
data.

Since Tractive has no official, documented public API, this is a wrapper around their REST API.

> **Important:** This project is in no way affiliated with Tractive. If Tractive wants the project to be removed, please
> contact the maintainer by email.

## About this rewrite

This is a from-scratch [Fastify](https://fastify.dev/)/TypeScript rewrite of the original NestJS-based
[`unofficial-tractive-rest-api`](https://github.com/) wrapper, done for a simpler, decorator-free architecture and to fix
several real bugs in the original auth flow (always-200 responses on error, a stale-token getter, no protection against
concurrent token refreshes). See "Migrating from the old API" below if you're coming from that project.

## Requirements

Node.js ≥ 20.

## Installation

```bash
npm install
```

## Environment variables

Copy `.env.example` to `.env` and fill in your Tractive login credentials:

| Variable | Description | Default |
|---|---|---|
| `TRACTIVE_EMAIL` | Your Tractive account email | *(required)* |
| `TRACTIVE_PASSWORD` | Your Tractive account password | *(required)* |
| `PORT` | Port to listen on | `3002` |
| `NODE_ENV` | `development` or `production` — controls log formatting | `development` |

The server fails fast at startup (before binding a port) if `TRACTIVE_EMAIL`/`TRACTIVE_PASSWORD` are missing.

## Running

```bash
# development, with auto-reload
npm run dev

# production
npm run build
npm start
```

## Testing

```bash
npm test              # run once
npm run test:watch    # watch mode
npm run test:coverage # with coverage
```

## API reference

| Method | Path | Description |
|---|---|---|
| GET | `/auth` | Authenticate (or reuse a cached, still-valid token) against Tractive. |
| GET | `/auth/is-authenticated` | Check whether a currently valid token is cached. |
| GET | `/location/:trackerId` | Latest known location. Comma-separate multiple tracker ids. |
| GET | `/hardware/:trackerId` | Latest hardware report (battery, clip state). |
| GET | `/hardware/battery/:trackerId` | Battery level only. |
| GET | `/geofences/:trackerId` | Full geofence objects for a tracker (shape, coords, radius, name, active, etc). |
| GET | `/tracker/:trackerId` | Full tracker status (battery/firmware/capabilities/power-saving zone) — richer than `/hardware`. |

Every `:trackerId` param accepts a comma-separated list for multi-tracker requests.

### Swagger / OpenAPI

Interactive docs are served at [`http://localhost:3002/api`](http://localhost:3002/api), generated dynamically from
each route's schema — there's no separately-maintained spec file to go stale.

## Migrating from the old API

This is a **deliberate breaking change** from the old NestJS wrapper's response contract:

- **Old:** every response, success or failure, returned HTTP 200 with a body like
  `{ "status": 200, "data": {...}, "message": "..." }`.
- **New:** success responses (`200`) return the raw Tractive data directly as the JSON body. Errors return the *real*
  HTTP status code (401, 404, 400, 502, etc.) with a body like `{ "error": { "message": "..." } }`.

Example, fetching a location:

```javascript
// old
const res = await fetch('http://localhost:3002/location/mytrackerid');
const { status, data } = await res.json(); // data.latlong

// new
const res = await fetch('http://localhost:3002/location/mytrackerid');
const location = await res.json(); // location.latlong directly
if (!res.ok) {
  const { error } = await res.json(); // error.message
}
```

## Known limitations

- The auth token cache and per-tracker data cache are both in-memory only — they reset on process restart and are not
  shared across horizontally-scaled instances.
- This wraps an undocumented, reverse-engineered API (see [`docs/tractive-api-reference.md`](docs/tractive-api-reference.md))
  — field shapes may drift without notice.
