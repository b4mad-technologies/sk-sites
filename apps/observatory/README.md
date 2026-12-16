---
title: "Spellkave Observatory"
summary: "Explore source-labelled objects, relationships, records and package documentation."
kind: guide
audience: [developer]
quality: unverified
tags: [observatory, local-preview]
---

# Spellkave Observatory

The Observatory opens a bundled authored example. Choose **Open manifest** to
explore another TOML manifest, up to 2 MB. Files stay in the browser. SDK-owned
exploration metadata supplies Places, Instances and Definitions, along with
labels, descriptions and declared relationships. Unknown kinds and manifest
headers remain available as Records. Counts describe source entries, not a
population or a claim that a world has no other objects.

Choose an entry, follow its relationships, or switch from Meaning to Record
to inspect its unchanged source fields. Search includes names, descriptions,
tags and fields. Includes and dependencies are not loaded, and authored values
do not establish live state or action eligibility. No Archive destination is
part of this surface.

**Meaning & documentation** loads searchable guides and the documented world
API from package dependencies. The reference panel states the installed guide
and bindings versions. Documentation describes contracts independently of the
selected world. It is not a live state or capability check.

## Run locally

Use the Node and pnpm versions declared at the repository root:

```sh
pnpm install --frozen-lockfile
pnpm --filter @spellkave/observatory dev --host 127.0.0.1 --port 46141 --strictPort
```

The current layout study is retained at `/?mock` in development only. The
ordinary root and the production build mount the generic observer.

## Optional configured connection

With an authorized local development world already running:

```sh
VITE_OBSERVER_URL=http://127.0.0.1:46221 VITE_OBSERVER_DB=my-world pnpm --filter @spellkave/observatory dev
```

Choose **Connect to my-world**. Loopback HTTP is accepted in development.
The existing main-branch configuration also accepts a canonical HTTPS origin
for an explicitly approved anonymous spectator endpoint. The default build has
no endpoint; the visitor must choose to connect. No hosted endpoint was
contacted while preparing this layout. There is no automatic connect or browser
token storage. The existing controller
creates one anonymous SDK session and reports connecting, ready, unavailable
and disconnected states. Reconnect is explicit. Failure clears the live frame;
**Return to file** restores the labelled authored source.

The controller exposes clock, places, graphs, edges, actors, entities, spatial
locations and object state. Coverage shows received row counts, not a promise
of global completeness. Missing visible rows do not establish absence.

The SDK's `describeVisibleRows` groups received rows, labels them and links
unambiguous runtime references. Unknown families remain under Records. The
raw fields and delivered counts are still available. A missing link does
not establish absence from the world. The viewer sends no game actions,
and the server determines what each connection can see and do.

## Shared map

The spatial view consumes `@spellkave/map-canvas` as a package dependency. The
SDK connection does not itself supply map gateway assets. To use an already
running public map gateway, configure its origin and matching world slug
separately before starting Vite. Here is a loopback development example.

```sh
VITE_OBSERVER_MAP_ORIGIN=http://127.0.0.1:46222 VITE_OBSERVER_MAP_WORLD=my-map-world
```

These variables do not start a gateway. Add them to the same shell invocation
as the world variables above. Select a live source and **Map** to mount the
shared component in public mode without a supplied token. A deployed build
requires a canonical HTTPS origin for each configured service. Only pair
a world with its own map assets approved for anonymous viewing. The map
gateway controls the visibility of its own layers.

The map joins visible actors to received places using the SDK references.
Select a marker to inspect an actor. If a location disappears, the marker
is removed and the actor remains accessible through Records while visible.
The count covers visible actors whose places resolve to map coordinates.

Without a map context the page shows an explicit empty state. A place selection
resolves only an exact node identifier in the source. The relationship view
never invents geographic coordinates or terrain contours.

## Source credit

The bundled [First Cell manifest](https://github.com/b4mad-technologies/sk-content/blob/e7b498b70a54fe6d04ce0e02d93545f9f8bf8908/packages/spellkave-adventure-first-cell/fixtures/manifest.toml)
by Spellkave contributors is reproduced unchanged under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Its source metadata supplies the generic attribution footer. Other manifests
are user-selected local inputs; no game-specific interpretation is embedded
in the observer.

## Verify and hand off

```sh
pnpm --filter @spellkave/observatory typecheck
pnpm --filter @spellkave/observatory test
pnpm --filter @spellkave/observatory build
```

See [the presentation boundaries](src/observer/README.md) for SDK ownership,
documentation compatibility and partial live frames. Tests use an
unrelated workshop example and unknown record types, preserving exact integers
and ensuring that no world-specific mechanics or fake completeness are inferred.
The controller's lifecycle tests are included in the app gate.

Production builds retain the existing static assets configuration. Deployment,
access setup, gateway setup, SDK schema expansion and merging are separate work.
No hosted access or deployment was performed for this layout change. The app
is private and absent from the npm pack allowlist.

The previous Archive and replay components remain in the checkout for their
existing tests and separate recorded pages; the observer does not import them.

## Browser connection controller

`src/world/connection.ts` exports `createWorldConnection`, `WorldConnection`,
`ConnectionState`, `WorldFrame`, `SourceCoverage`, `ActorReference`, and
`PlaceReference`. It uses the pinned world-client 0.7.5 and bindings 4.3.0.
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
SDK 0.7.5 exposes no abort handle while its initial schema fetch is pending;
stop invalidates that attempt immediately and disposes its session on arrival.
Queued row updates coalesce into one cache projection. These are visible
cache snapshots, not a transaction history or a claim of world completeness.
The existing `watch(target, receive, open?)` API in `local.ts` delegates to this
controller, retaining the current app's World/null callback behavior. That
app still chooses its authored-file fallback itself; the controller never
mixes authored rows into a live frame. The generic workspace consumes controller states
directly through its presentation adapter.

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
