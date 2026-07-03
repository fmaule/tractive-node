# tractive-ts — Unofficial Tractive REST API

[Tractive](https://tractive.com/) builds GPS tracking devices for pets. Since there is no
official, documented public API, **tractive-ts** is a maintained wrapper around Tractive's
internal REST API. It is heavily inspired by the earlier [`unofficial-tractive-rest-api`](https://github.com/fmaule/unofficial-tractive-rest-api)
NestJS wrapper and was built as a smaller, decorator-free alternative addressing several real
issues in the original auth flow.

> **Important:** This project is in no way affiliated with Tractive. If Tractive wants the
> project to be removed, please contact the maintainer by email.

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

The server fails fast at startup (before binding a port) if `TRACTIVE_EMAIL` /
`TRACTIVE_PASSWORD` are missing.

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

Every `:trackerId` param accepts a comma-separated list for multi-tracker requests.

| Method | Path | Description |
|---|---|---|
| `GET` | `/auth` | Authenticate (or reuse a cached, still-valid token) against Tractive. |
| `GET` | `/auth/is-authenticated` | Check whether a currently valid token is cached. |
| `GET` | `/location/:trackerId` | Latest known location. |
| `GET` | `/hardware/:trackerId` | Latest hardware report (battery, clip state). |
| `GET` | `/hardware/battery/:trackerId` | Battery level only. |
| `GET` | `/geofences/:trackerId` | Full geofence objects for a tracker. |
| `GET` | `/tracker/:trackerId` | Full tracker status — richer than `/hardware`. |

### Swagger / OpenAPI

Interactive docs are served at [`http://localhost:3002/api`](http://localhost:3002/api),
generated dynamically from each route's schema.

## Response contract

This wrapper returns clean HTTP responses instead of an artificial 200 envelope:

- **Success:** the raw Tractive data is the JSON body, e.g. `{ "latlong": [...] }`.
- **Error:** the actual HTTP status code (`401`, `404`, `400`, `502`, ...) with a body
  like `{ "error": { "message": "..." } }`.

Before this, some wrappers always returned `200` and wrapped payloads under a `status` /
`data` / `message` envelope. This project intentionally deviates from that pattern.

```javascript
// Fetching a location
const res = await fetch('http://localhost:3002/location/mytrackerid');
const location = await res.json(); // location.latlong directly
if (!res.ok) {
  const { error } = await res.json(); // error.message
}
```

## Known limitations

- The auth token cache and per-tracker data cache are both in-memory only — they reset on
  process restart and are not shared across horizontally-scaled instances.
- This wraps an undocumented, reverse-engineered API — field shapes may drift without notice.
  See [`docs/tractive-api-reference.md`](docs/tractive-api-reference.md) for the current
  observed schema.
