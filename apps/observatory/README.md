---
title: "Spellkave Observatory"
summary: "Inspect a world manifest, browse the SDK schema and test a local connection."
kind: guide
audience: [developer]
quality: unverified
tags: [observatory, first-life, local-preview]
---

# Spellkave Observatory

## Inspect a world

World opens the [First Cell manifest](https://github.com/b4mad-technologies/sk-content/blob/e7b498b70a54fe6d04ce0e02d93545f9f8bf8908/packages/spellkave-adventure-first-cell/fixtures/manifest.toml)
by Spellkave contributors, reproduced unchanged under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Choose **Open manifest** to inspect another TOML file containing a bundle
(up to 2 MB). The browser reads it locally and does not resolve includes or
dependencies. Switch graphs to see one coordinate system at a time. Places
without coordinates remain in the record list. Select a record to inspect
its fields. An authored file describes initial values, which may differ from
the state after play.

Schema searches 98 public tables and 125 views. A definition describes the
shape of data. The rows available to a particular caller depend on the world
and the view. To regenerate the catalogue, run `node scripts/observatory/catalogue.mjs`
from the repository root with the matching released CLI on PATH or set
SK_CLI to its absolute path. Generation uses the offline CLI reference.

## Connect a local development world

With a compatible local world already running, substitute its port and database.

```sh
VITE_OBSERVER_URL=http://127.0.0.1:46221 VITE_OBSERVER_DB=skyview-local pnpm --filter @spellkave/observatory dev
```

Choose **Connect to skyview-local** if the database is named skyview-local,
or use the button labelled with your own database. The browser connects
directly through the SDK with no supplied token or selected actor. A
disconnect clears the visible rows and restores the authored file.

### Connect to a world that supports anonymous viewing

For an explicitly public spectator endpoint, supply VITE_OBSERVER_URL as a
canonical HTTPS origin without a trailing slash and VITE_OBSERVER_DB as the
database name when building the app. Loopback HTTP works in development only.
The default build has no endpoint. A visitor chooses when to connect.
These build values are public. Keep credentials out of both values.

The app issues no gameplay commands. Admission, read scope and action
permissions are separate world contracts. Only use an endpoint approved
for anonymous viewers with the required server-side restrictions.
A hosted world that requires a trusted identity cannot use this connection.
See [observer admission and visibility](https://github.com/b4mad-technologies/sk-sdk/blob/main/packages/spellkave-author-tools/docs/reading-a-world.md).

**Connection coverage** counts the rows delivered for world time, actors,
entities, positions, graphs, places, edges and object state. A zero count
may indicate restricted visibility. A bodyless observer can see an actor
and still receive no position. The viewer keeps the actor in Records and
leaves it off the map. It never substitutes authored positions into live data.

## Browser connection controller

`src/world/connection.ts` exports `createWorldConnection`, `WorldConnection`,
`ConnectionState`, `WorldFrame`, `SourceCoverage`, `ActorReference`, and
`PlaceReference`. It uses the pinned world-client 0.7.3 and bindings 4.3.0.
Construction is idle; the host supplies an explicitly approved target and
calls `connect()` after visitor intent. `observerTarget` in `coverage.ts`
validates the existing build configuration. The controller does not discover
endpoints, load credentials, or persist the SDK-issued anonymous identity.

```ts
import { createWorldConnection } from './src/world/connection';

const connection = createWorldConnection({ url: approvedOrigin, db: approvedDatabase });
const unsubscribe = connection.subscribe((state) => {
  // Render state.status; only ready carries a frame.
  if (state.status === 'ready') render(state.frame);
  else clearLiveFrame();
});
connection.connect();
// A visitor's retry button can call connection.reconnect().
// On host teardown:
unsubscribe();
connection.stop();
```

`subscribe` immediately delivers `snapshot()` and returns an unsubscribe
function. The states are `disconnected` (also the initial state), `connecting`,
`ready`, and `unavailable`. Only `ready` carries a frame; every other state has
`frame: null`. Unavailable reasons are the safe codes `connection`, `timeout`,
and `projection`; raw SDK errors are not part of this interface. Initial
subscription readiness is required even for an empty world. A dropped ready
session becomes disconnected; an admission or subscription failure before
readiness becomes unavailable. No automatic retry runs. `connect()` is
idempotent while connecting or ready. `reconnect()` always replaces the
attempt, immediately removing its frame. `stop()` disconnects once and clears
the frame. It is safe to call repeatedly and permits a later manual connect.
Unsubscribe removes a listener; it does not stop the shared controller.

The controller owns the SDK session and its subscriptions. Stop, failure,
timeout (15 seconds by default), and replacement release it. Late sessions
are disconnected and stale callbacks cannot publish into another attempt.
SDK 0.7.3 exposes no abort handle while its initial schema fetch is pending;
stop invalidates that attempt immediately and disposes its session on arrival.
Queued row updates coalesce into one cache projection. These are visible
cache snapshots, not a transaction history or a claim of world completeness.
The existing `watch(target, receive, open?)` API in `local.ts` delegates to this
controller, retaining the current app's World/null callback behavior. That
app still chooses its authored-file fallback itself; the controller never
mixes authored rows into a live frame. Astra can consume controller states
directly without Svelte or a second transport adapter.

### Frame contract

`frame.world` retains the existing World inspector model. `frame.coverage`
has exactly these keys and table names:

| Key | SDK table |
| --- | --- |
| world_time | world_time |
| actors | actor |
| entities | entity |
| actor_spatial_locations | actor_spatial_location |
| place_graphs | place_graph_definition |
| place_nodes | place_node |
| place_edges | place_edge |
| object_state | object_state |

Each value is `{ table, rows }`. Counts describe delivered rows after initial
subscription apply. Zero is observed emptiness and may reflect access
filtering; it does not certify absence in the whole world. Other tables are
outside the frame contract. The SDK also subscribes to its required baseline
and optional supported satellites; these counts do not enumerate all SDK
subscriptions. No SDK reducers, gameplay commands, or writes are called.

`frame.clock` is an array of received world-time rows with
`{ id: string, tick: string, lastTickAtMicros: string }`. Integers are decimal
strings, including microseconds since the Unix epoch. An empty array means no
clock row was delivered. Tick zero is valid, and neither wall-clock progress
nor ticks between received rows are extrapolated.

`frame.actors` exposes `{ key, actorId, entityId, placeNodeId, placeKey }`;
`frame.places` exposes `{ key, nodeId, graphId }`. Record keys use kind and
stable server IDs, independent of row order, names, or reconnects to the same
world. Namespace selections by target when switching worlds. `entityId` is
null for a bodyless actor. `placeNodeId` comes only from admitted spatial
rows; `placeKey` is null unless that node also appears in admitted places.
These are stable identifiers, not stable JavaScript object identities. Resolve
a selection in each new frame, and drop it when its row disappears. Missing
locations remain missing; graph coordinates are never invented or borrowed
from the authored manifest.

### MapCanvas integration limits

The existing `packages/spellkave-map-canvas/src/types.ts` contract requires
`gatewayOrigin`, `slug`, `token`, and `mode`. It fetches gateway style, tiles,
and Overpass data; it has no WorldFrame or place-row input. This direct SDK
controller supplies none of those gateway services or credentials. Graph-local
`pos_x`/`pos_y` are not WGS84 and cannot be passed as longitude/latitude.

Admitted actor bodies and spatial rows can supply occupancy items
`{ entityId, placeNodeId, name }`, using actor labels from `frame.world`.
Include only actors with a non-null entity and place ID. MapCanvas still
needs an independently available gateway node with coordinates; use its
`onDrawableNodes` result to identify actors it cannot draw. Bodyless or
unlocated actors stay in records. Anonymous observation implies no owned
seat, so the controller supplies no `minePlaces` or `mineEntityIds`. Carried
things and ownership cannot be inferred from this subscription. Rendering the
admitted place graph directly in MapCanvas requires a separate component
contract change; no map transport, coordinate conversion, or access change is
part of this controller.

## Archive

A standalone, public Svelte 5 / Vite observation viewer, using shared Spellkave
tokens and buttons. A scenario supplies labelled values with optional units,
validation, and optional replay, offline fallback, narrative and illustration.
The shell handles source selection, capture freshness, failures and last known
values. It does not interpret scenario-specific fields.

The scenario picker includes:

- **First Life**: five reviewed moments from
  [first-life.json](../../observations/first-life.json), an original inline SVG
  pool, narrative, and a binary energy reserve. Water marks, shape, position and
  scale are illustrative. No additional creatures or activity are inferred.
- **Weather station**: a visibly synthetic fixture with temperature in °C and
  rainfall in mm, without a timeline, cell or energy. It demonstrates the same
  viewer with different fields. It is not a real weather service.

## Run locally

From the repository root, with the workspace's Node and pnpm versions:

```sh
pnpm install --frozen-lockfile
pnpm --filter @spellkave/observatory dev
```

Open the printed loopback URL. Replay and fixtures need no observation endpoint.
They work offline after the app loads; no service worker is installed. A scenario
with neither a recording nor an offline frame displays **Unavailable**, with no
invented values.

To enable the optional local preview, start an authorized local capture bridge
separately, then explicitly opt in when starting Vite:

```sh
OBSERVATORY_LOCAL=1 pnpm --filter @spellkave/observatory dev
```

Select **View local snapshots** to begin reading. The environment option alone
makes no requests. Selecting offline view or a timeline moment stops reads.
Changing scenarios aborts pending requests, ignores late responses and resets
the view. Captures are never stored in browser storage.

Only this exact same-origin development path is proxied:
`GET /observations/latest.json` → `http://127.0.0.1:4391/observations/latest.json`.
The setting must be the exact shell value `1`; Vite config reads it. Both dev
and preview bind to loopback with CORS disabled. Other paths, suffixes and query
strings do not match. Build and static preview disable the local proxy even with
local opt-in set. Production snapshot viewing uses the separate build option
below. No browser token, world connection, configurable upstream or new public
SDK operation is introduced.

## Production assets

Anonymous playback requires no login, cookies, credentials or producer. Build the
release with no live option until a public producer is ready:

```sh
pnpm --filter @spellkave/observatory build
WRANGLER_SEND_METRICS=false pnpm --filter @spellkave/observatory check:assets
WRANGLER_SEND_METRICS=false pnpm --filter @spellkave/observatory preview:assets
```

Open the printed loopback address. This serves the actual production `dist`
using the assets configuration. Both the assets configuration and Vite preview
return 404 for missing paths, including `/observations/latest.json`; they do
not substitute application HTML for data. There is no Worker entry point or
compute, route, alternate preview URL or domain binding in this configuration.

`wrangler.jsonc` names the assets service `spellkave-observatory`. The paired
`app.toml` is source inventory; active status is not evidence of deployment.
Its hostname is an inventory declaration, not a route. No service is deployed
by any build, test, preview or dry-run command above.

Once an approved public producer is available on the same origin, an operator
can prepare a separate candidate:

```sh
OBSERVATORY_PUBLIC_LIVE=1 pnpm --filter @spellkave/observatory build
```

The exact value `1` enables **View live snapshots** in production. Replay is
still the initial view and no snapshot requests occur until the visitor selects
live viewing. URL parameters cannot enable it or select another endpoint.
Live viewing reads only `GET /observations/latest.json`, with credentials
omitted, redirects refused, and the same strict scenario parser as local
preview. A missing, invalid or failed response shows Unavailable with a labelled
recorded fallback, or Last known after a valid capture. An enabled source checks
every 15 seconds; returning to replay stops requests. The default build has no
live button and makes no snapshot requests. There is no producer in this app.
The included weather fixture stays synthetic; First Life data is refused by
its parser.

Deployment is a separate authorized operation: build and review the exact
candidate, dry-run its assets configuration, and publish those assets only after
approval. Do not enable live mode to compensate for a missing producer. For
rollback, restore the previous reviewed static artifact through the same
approved publication process. To remove live mode, rebuild without
`OBSERVATORY_PUBLIC_LIVE`, verify replay and zero snapshot traffic, then have
the operator publish that artifact. Rebuilding alone does not affect a running
service. No deployment, access setup or registration is performed here.

## Scenario boundaries

[scenario.ts](src/scenario.ts) defines `Scenario`, `Frame`, `Capture` and
`LabelledValue`. [Viewer.svelte](src/Viewer.svelte) consumes this interface;
[App.svelte](src/App.svelte) selects from the fixed local adapter registry and
keys each viewer mount by adapter identity. A scenario parser validates raw
captures and projects only allowed values. The renderer never enumerates raw
payload fields.

[The First Life adapter](src/scenarios/first-life.ts) owns the legacy feed
parser, reviewed history and narrative. Its local components own the pool and
binary reserve display. [The weather adapter](src/scenarios/weather.ts) owns
its strict synthetic schema, projection, units and optional offline fixture.
Neither adapter chooses a URL or upstream.

The bridge accepts a trusted local `validateRecord` function when instantiated
as a module. It retains bounded framing, canonical capture times, monotonic
captures, age limits and the fixed HTTP route. Its CLI always uses the strict
[First Life validator](../../scripts/observatory/first-life.mjs). No HTTP,
environment or CLI option can inject a validator or select an upstream. Tests
inject the weather validator into an isolated loopback bridge; the ordinary CLI
is not a weather producer. Wrong-scenario data is refused, not reinterpreted.

## Internal preview contracts

The default First Life wire response remains exactly:

```json
{"schema":1,"observedAt":"2026-12-15T21:59:03.123Z","actors":1,"places":1,"energy":1}
```

Actors and places are positive safe integers; energy is `0` or `1`. The separate
synthetic weather contract, used only with its locally injected validator, is:

```json
{"schema":1,"observedAt":"2026-12-15T21:59:03.123Z","temperatureC":18.5,"rainfallMm":2.4}
```

Weather values must be finite numbers, temperature between −90 and 60 °C and
rainfall between 0 and 2000 mm. Both schemas refuse extra/missing fields.
`observedAt` is the canonical UTC ISO capture time with milliseconds, never the
request time. Captures over five seconds in the future are invalid.

The viewer checks every 15 seconds, skips pending requests and aborts a request
after 10 seconds. Leaving local viewing or switching scenarios cancels the
request and fences late results. The source states are:

| State | Meaning |
| --- | --- |
| Recorded | A scenario's reviewed replay moment, with its recorded date. |
| Offline | A scenario's explicitly labelled offline fixture. |
| Connecting | First local check is pending; any fallback remains labelled. |
| Fresh | A valid local capture is at most 90 seconds old. |
| Stale | A held valid capture is more than 90 seconds old. |
| Unavailable | No valid capture is available; show a labelled fallback if one exists. |
| Last known | A check failed after a valid capture. Retain its original time and age, including a stale label after 90 seconds. |

Age updates independently of fetch success. HTTP 503 with `{"error":"stale"}`
or `{"error":"unavailable"}` never replaces a held valid capture. A later valid
capture recovers automatically. Malformed JSON, redirects, unsuccessful
responses and invalid scenario payloads are refused without displaying raw data.

## Verify

```sh
pnpm --filter @spellkave/observatory typecheck
pnpm --filter @spellkave/observatory test
pnpm --filter @spellkave/observatory build
```

The app test command includes the bridge's Node tests in the existing recursive
workspace gate. Tests cover both strict schemas, real isolated bridge-to-viewer
weather integration, optional replay and empty offline state, scenario switches
and late-response fencing, freshness, failures, recovery, deadlines, request
nonoverlap, the opt-in boundary and exact proxy matching. See
[browser evidence](browser-evidence.md) for responsive and keyboard review.

The package is private and absent from the npm pack allowlist. The VitePress
Observatory remains a separate recorded page.
