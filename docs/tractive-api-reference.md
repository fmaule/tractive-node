# Tractive API — reverse-engineered reference notes

Captured from a mitmproxy dump of the official Tractive iOS app (`com.tractive.ios.gps`,
app version `26.25.0`, build `8`) talking to `graph.tractive.com` and a few sibling
hosts. This is **not official documentation** — Tractive has none — it's notes from
one capture session, so treat anything not exercised here as unconfirmed. Endpoints
already wrapped by this repo (`/location`, `/hardware`, `/geofences`) are included for
completeness but not re-explained in depth.

## Conventions common to all `graph.tractive.com` requests

Every authenticated request (all APIs below, all versions v1–v5) sends the same
header set:

```
Authorization: Bearer <access_token>
X-Tractive-Client: 53e3593cf1f179e3ef000008
X-Tractive-App: com.tractive.ios.gps
X-Tractive-AppVersion: 26.25.0
X-Tractive-AppBuild: 8
X-Tractive-Environment: production
X-Tractive-User: <user_id>
X-Tractive-MobileId: <device install UUID>
Accept: application/json; charset=utf-8
Content-Type: application/json; charset=utf-8
```

**Note:** the captured `X-Tractive-Client` (`53e3593cf1f179e3ef000008`) differs from
the one already hardcoded in this repo's `src/constants.ts`
(`6863b6545d3ac2bd948147db`). Both apparently work (the existing endpoints in this
repo were presumably validated against the current one), so the client id may not be
strictly checked server-side, or there are multiple valid client ids (e.g. per
platform/app). Worth keeping in mind if a request ever gets rejected — try swapping it.

The same bearer token is reused unmodified across **different subdomains**
(`graph.tractive.com`, `channel.tractive.com`,
`prod.eu-central-1.event-timeline-api.tractive.com`), so a single stored token is
enough for all of them.

**No login/auth request was captured** — the session was already authenticated when
the capture started, so the `/auth` flow this repo already implements
(`src/modules/auth/`) wasn't re-derived here.

### Caching (ETag / conditional GET)

Most GET responses return an `ETag` and the app sends it back as `If-None-Match` on
the next identical request, getting a `304 Not Modified` with an empty body when
nothing changed. Several endpoints below show `(empty)` bodies in this capture purely
because the app already had a fresh cached copy — that doesn't mean the endpoint
returns nothing, just that this capture didn't observe a fresh `200`.

## API versioning

The app calls **five different version prefixes concurrently** — there isn't one
"current" version, each resource area seems to have its own:

| Prefix | Used for |
|---|---|
| `/1/channel` (on `channel.tractive.com`) | real-time push channel |
| `/3/...` | most resources: user, pet, tracker, geofence, subscription, positions, analytics |
| `/4/...` | subscription upgrade info, BLE command dispatch (`ACTIVITY_REPORT`, `VEDBA_METRICS_REPORT`) |
| `/5/...` | newer BLE report/ack flow |

## Geofences (already implemented in this repo)

Confirms and extends what's already built:

- `GET /3/tracker/{trackerId}/geofences` → **returns stub objects only**:
  ```json
  [{"_id":"68d1a29ea1bfd17d7bbf4163","_type":"geofence","_version":"f4f3879f"}, ...]
  ```
  This matches the `TractiveGeofence` interface already added in this repo
  (`_id`/`_type`/`_version` + permissive `[key: string]: any`) — but note it means
  the currently-wrapped endpoint gives you **ids only, not shapes/names/coords**. To
  get full geofence details you need a follow-up **bulk hydration** call (see below).
  This is a real gap if the goal is to actually show/use geofence data, not just list
  ids — worth a follow-up feature if wanted.

- **Full geofence object shape** (from bulk hydration, see below):
  ```json
  {
    "_id": "6a46db74cb97cd2c196a65ef",
    "_type": "geofence",
    "_version": "56c2c1a0",
    "name": "Test",
    "shape": "POLYGON",            // or "CIRCLE", "RECTANGLE" (tracker's supported_geofence_types)
    "coords": [[lat, lng], ...],   // polygon: list of vertices; circle: single [lat,lng] center
    "radius": 27.885597,           // meters; relevant for CIRCLE
    "fence_type": "SAFE",          // or "DANGER" (seen), possibly others
    "icon": "BONE",                // or "POISON" (seen) — cosmetic icon selection
    "active": true,
    "home_flag": true,
    "trigger": ["IN_TO_OUT", "OUT_TO_IN"],
    "entered_at": null,
    "deleted_at": null
  }
  ```

- `POST /3/geofence/tracker/geofences/{trackerId}` — **create** a geofence. Body is
  the shape above minus `_id`/`_version`/`entered_at`/`deleted_at`/`home_flag`/`trigger`
  (server defaults those):
  ```json
  {
    "coords": [[45.66893, 13.77477], ...],
    "icon": "BONE",
    "_version": null,
    "fence_type": "SAFE",
    "name": "Test",
    "radius": 27.885597,
    "shape": "POLYGON",
    "_type": "geofence",
    "active": true
  }
  ```
  Response is just the new stub: `{"_id": "...", "_type": "geofence", "_version": "..."}`.

- `DELETE /3/geofence/{geofenceId}` — **delete** a geofence. The app sent the full
  last-known geofence object as the request body (looks like optimistic-concurrency /
  audit data more than a real requirement — worth testing with just `{}` or no body).
  Response: `200`, empty body.

- No `PUT`/`PATCH` to `/3/geofence/...` was observed in this capture, so "update" was
  not confirmed — might not exist, or might not have been exercised (the capture only
  showed create-then-delete of two test geofences).

## Generic bulk hydration — `POST /3/bulk`

A generic mechanism used throughout the app to turn `{_type, _id}` stub references
(as returned by list endpoints like `/geofences`, `/trackers`, etc.) into full
resource objects in one round trip. Query params `?schema=flat&partial=true` were
always present.

Request: array of `{_type, _id}` pairs (can mix resource types in one call):
```json
[{"_type":"geofence","_id":"6a46db74cb97cd2c196a65ef"},{"_type":"pet","_id":"68d1405611bd03927ceb0a83"}]
```
Response: array of full objects, one per input, order-matched. Confirmed working for
`geofence`, `pet`, and `tracker` types in this capture — likely works for any `_type`
the API knows about.

This is probably the single most useful endpoint to wrap next: instead of a
`geofences` endpoint that only returns ids, a real "get full geofence details"
feature would be `GET /geofences/:trackerId` (existing) → feed the returned ids into
`POST /3/bulk` → return the hydrated array.

## Tracker resource endpoints (`/3/tracker/{trackerId}/...`)

Already wrapped: `device_pos_report` (→ `/location`), `device_hw_report` (→
`/hardware`), `geofences` (→ `/geofences`).

New, not wrapped:

- `GET /3/tracker/{trackerId}/positions.json_segments?time_from={unix}&time_to={unix}`
  — position **history** (as opposed to `/device_pos_report`'s single latest fix).
  Returns an array of arrays (segments) of position points:
  ```json
  [[{"time":1782943252,"latlong":[45.667541,13.775606],"alt":74,"speed":null,"course":null,"pos_uncertainty":30,"sensor_used":"KNOWN_WIFI"}, ...], ...]
  ```
  `sensor_used` seen values: `KNOWN_WIFI`, `GPS`. Segments appear to be broken up by
  gaps/sensor transitions. This is the data source for a "route/track" or "history"
  feature.

- `GET /3/tracker/{trackerId}/positions/range` — cheap way to know the valid
  `time_from`/`time_to` bounds before calling the history endpoint above:
  ```json
  {"first": 1758499200, "last": 1783028512}
  ```

- `GET /3/tracker/{trackerId}/power_saving_zones` — zones where the tracker reduces
  GPS polling to save battery (device was in one during capture: `state_reason:
  "POWER_SAVING"`, `power_saving_zone_id` visible on the tracker object — see bulk
  example below). Body was `(empty)`/304 in this capture, shape not confirmed.

- `GET /3/tracker/{trackerId}/public_shares` — presumably the tracker's public
  share links (Tractive lets you share live location via a public URL). Body was
  `(empty)`/304 in this capture, shape not confirmed.

- `GET /3/tracker/{trackerId}/event_notification/{eventType}` — e.g.
  `tracker_reachable_again` was observed (poll for a specific event-type
  notification?). `(empty)`/304, shape not confirmed. Likely other `{eventType}`
  values exist beyond the one observed.

- **Full tracker object shape** (via `/3/bulk` with `{"_type":"tracker","_id":"..."}`):
  ```json
  {
    "hw_id": "MDQYACER",
    "model_number": "TG5",
    "geofence_sensitivity": "HIGH",
    "hw_edition": "MINT-TEXTURE-WORLDWIDE",
    "bluetooth_mac": null,
    "capabilities": ["LT","BUZZER","LT_BLE","LED_BLE","BUZZER_BLE","HW_REPORTS_BLE","WIFI_SCAN_REPORTS_BLE","LED","ACTIVITY_TRACKING","BLE","WIFI_ZONE","SLEEP_TRACKING","LOW_POWER_MODE","VEDBA_METRICS"],
    "supported_geofence_types": ["CIRCLE","RECTANGLE","POLYGON"],
    "fw_version": "010.182-TRV5-006-fb8f24",
    "battery_save_mode": false,
    "state": "OPERATIONAL",
    "state_reason": "POWER_SAVING",
    "charging_state": "NOT_CHARGING",
    "battery_state": "REGULAR",
    "power_saving_zone_id": "698cc77d21ad4245deb77935",
    "prioritized_zone_id": "698cc77d21ad4245deb77935",
    "prioritized_zone_type": "POWER_SAVING",
    "prioritized_zone_last_seen_at": 1783026291,
    "prioritized_zone_entered_at": 1783025391,
    "_id": "MDQYACER",
    "_type": "tracker",
    "_version": "..."
  }
  ```
  This alone would be a good `/tracker/:trackerId` "full status" endpoint — richer
  than what `/hardware` currently exposes.

## Pet resource endpoints (`/3/pet/{petId}/...`, `/3/pet_detail/{petId}/...`)

Not wrapped at all currently. Observed but bodies were `(empty)`/304 in this capture
(shapes not confirmed): `pet/{petId}/details`, `pet/{petId}/weight_history`,
`pet_detail/{petId}/activity_settings`.

**Confirmed pet object shape** (via bulk):
```json
{
  "leaderboard_opt_out": false,
  "read_only": false,
  "created_at": 1758543958,
  "device_id": "MDQYACER",
  "home_location": [45.66750728513413, 13.775542877927224],
  "_id": "68d1405611bd03927ceb0a83",
  "_type": "pet",
  "_version": "..."
}
```

## User resource endpoints (`/3/user/...`)

- `GET /3/user/me` and `GET /3/user/me?schema=flat` — current user, already partially
  used by auth presumably. `(empty)`/304 in this capture.
- `GET /3/user/{userId}/trackers` — list of tracker stubs owned by the user:
  ```json
  [{"_id":"MDQYACER","_type":"tracker","_version":"..."}]
  ```
  This is how the app discovers `trackerId` values in the first place — useful if
  this repo ever wants a "list my trackers" endpoint instead of requiring the caller
  to already know the id.
- Other `/3/user/{userId}/...` sub-resources observed but not confirmed (all
  `(empty)`/304): `demographics`, `details`, `link_referrals`, `profile_pictures`,
  `resources`, `settings`, `shares`, `subscriptions`, `trackable_objects`,
  `user_friendships`.

## Subscription endpoints

- `GET /3/subscription/{subscriptionId}/upgrade/info`
- `GET /4/subscriptions/upgrade/info?types[]=care` (note: v4, plural `subscriptions`)

Both `(empty)`/304 in this capture — likely subscription-tier/paywall info for
upsell screens. Not obviously useful for this repo's purpose.

## BLE command dispatch (v4/v5) — talking to the physical tracker over Bluetooth

These aren't pure REST — they're the app relaying commands to/from the tracker over
BLE, with the backend as an intermediary/logger. Not practical to wrap in a
server-side REST API (this repo has no BLE access to a tracker), but documented for
completeness:

- `POST /4/tracker/{trackerId}/ble/ACTIVITY_REPORT` and
  `POST /4/tracker/{trackerId}/ble/VEDBA_METRICS_REPORT` — request body carries a
  `session_id` + `command`; response returns a `command_id` and a base64
  `message_frame_content` (the actual BLE payload to send to the device).
- `POST /5/tracker/{trackerId}/ble/report` — app reports back a BLE `message_frame`
  it received from the device, tied to the same `session_id`.
- `PUT /5/tracker/{trackerId}/ble/{commandId}/received` — acks that a command was
  delivered to the device, with a timestamp.

## Real-time channel — `channel.tractive.com`

- `POST /1/channel` — long-lived channel setup. Request declares which message types
  the client wants pushed:
  ```json
  {"supported_channel_messages":["handshake","tracker_status","keep-alive","graph_sync","start_failed","command_execution_failed","power_saving_zone_scan_result","activity_data_updated","pull_notifications_updated","health_overview"]}
  ```
  Multiple calls were seen in quick succession with `stream reset by client (CANCEL)`
  — this looks like an HTTP/2 long-poll or server-push channel the app tears down and
  re-establishes, not a simple request/response. Would need a dedicated capture
  focused on this channel (e.g. leave the app foregrounded longer) to understand the
  push message format. This is the mechanism behind "live" tracker status updates in
  the app without polling.

## Event timeline — `prod.eu-central-1.event-timeline-api.tractive.com`

A **separate service** (different host, same bearer token) from the main graph API.

`GET /api/1/events?petId={petId}&timezone={tz}&types={type}&types={type}&...`

Repeated `types` query params filter which event categories to fetch. Observed types:
`walk`, `dailyActivityGoalReached`, `safezoneEnter`, `safezoneExit`, `dangerzoneEnter`,
`dangerzoneExit`, `insidePowerSavingZone`, `territory`, `birthday`.

Response is a paginated feed:
```json
{
  "paging": { "nextUrl": "https://.../api/1/events?...&resumeFrom=2026-07-02" },
  "events": [
    {"id":"...","startedAt":"2026-07-02T21:49:51+02:00","endedAt":null,"zoneName":"Home","type":"insidePowerSavingZone"},
    {"id":"...","occurredAt":"2026-07-02T06:06:43+02:00","type":"dailyActivityGoalReached"},
    {"id":"...","occurredAt":"2026-07-02T05:50:34+02:00","zoneName":"Traffic","zoneCategory":"ROAD","type":"dangerzoneExit"},
    {"id":"...","occurredAt":"2026-07-02T04:12:49+02:00","zoneName":"Home","zoneCategory":"HOME","type":"safezoneEnter"}
  ]
}
```
Two event shapes: **span events** (`startedAt`/`endedAt`, e.g. `insidePowerSavingZone`)
and **point events** (`occurredAt`, e.g. zone enter/exit, goal reached). `zoneName`/
`zoneCategory` appear on zone-related events. This is a genuinely nice feature to
wrap — an "activity/event history" endpoint — and it's a clean, already-paginated
REST API, easier to wrap than most of the graph API.

## Analytics / misc (not worth wrapping)

`POST /3/analytics/event/{eventName}` (app_startup, app_foreground, app_background,
ble_connect, ble_disconnect, ble_sync, tracker_data_sync), `POST /3/analytics/log`,
`GET /3/analytics/log/config`, `POST /3/user/me/push_token` (FCM push token
registration), `GET /3/pull-notifications` — all internal app telemetry/push
plumbing, not tracker data. Skip these.

## Suggested next endpoints, roughly in order of value

1. **Bulk-hydrated geofences** — extend/pair with the existing `/geofences` endpoint
   using `POST /3/bulk` so callers get full shape/name/coords, not just ids.
2. **Full tracker status** — wrap the bulk-hydrated tracker object (richer than
   current `/hardware`): battery/charging state, firmware version, capabilities,
   power-saving zone info.
3. **Position history** — `positions.json_segments` + `positions/range`, for a
   track/route feature.
4. **Event timeline** — `prod.eu-central-1.event-timeline-api.tractive.com`, a clean
   paginated feed of zone enter/exit, activity goals, etc. Needs its own base URL
   (different host) and possibly its own client, but reuses the same bearer token.
5. **List my trackers** — `GET /3/user/{userId}/trackers`, so callers don't need to
   already know a `trackerId`.

## Gaps in this capture

- No login/token-refresh flow (session was pre-authenticated).
- No confirmed geofence **update** (`PUT`/`PATCH`) — only create/delete observed.
- Several endpoints returned empty `304`s because of client-side caching — their
  actual response shape (`power_saving_zones`, `public_shares`,
  `event_notification/{type}`, most of `/user/{id}/...`, pet detail sub-resources)
  is still unconfirmed. A capture with a cleared app cache (fresh install, or
  Settings → force-refresh if the app has one) would fill these in.
- The real-time `channel.tractive.com` push message format wasn't captured — only
  the channel-setup handshake.
