---
title: "Observatory presentation boundaries"
summary: "Keep world semantics in SDK projections and render supplied metadata."
kind: guide
audience: [developer]
quality: unverified
tags: [observatory, development]
---

# Generic Observatory surface

The surface renders a source contract, not a particular world's mechanics.
`Observation` carries source-labelled subjects, collections, relationships,
coverage and received clock values. `Workspace.svelte` displays those values.
It has no rule for energy, food, a cell, combat, or any other authored concept.
English shell text describes navigation, source status and display controls;
authored descriptions and identifiers are not translated or rewritten.

## Live boundary

The default connection uses SDK subscriptions. The public reader mode uses
the world module's public HTTP projection. The SDK indexes public frames. Subscriptions require an explicit Connect. Public discovery starts on mount.

### Public reader setup

The pinned world-client 0.7.6 includes the `publicReaders` export.
The world module must serve the public reader route introduced in 4.4.0.

Set `VITE_OBSERVER_PUBLIC_READERS=1`, `VITE_OBSERVER_URL` (HTTPS origin or
a development HTTP loopback origin) and `VITE_OBSERVER_DB` (database name or
64-character lowercase hexadecimal database identity). Use the identity
when the viewer must keep pointing to the same database after a rename.
For an identity, set an optional public display name with `VITE_OBSERVER_LABEL`.
Expand World in the header to inspect the full identity. The name changes
only the heading. The SDK discovers the public views on page load. One opens automatically.
For several, select a view by name and ID. A successful empty catalogue
is a closed world. No error falls back to a game connection.

The viewer replaces the frame three seconds after each completed read.
A switch, disconnect, timeout or failed read clears previously displayed
records. Reconnect discovers the list again. Each scope may release
different places, bodies, scalar state and clock rows. Everyone can
request any listed scope. No token belongs in the site configuration.

The SDK's `projectPublicFrame` provides public records, coverage, regions,
positions and links. The app scales positions for display. Keep family names,
identifier fields and relationships in the SDK. Newly returned families must
be searchable as records with their full fields even before the SDK adds
specialized presentation. Empty families appear in coverage.
The adapter calls the SDK's `describeVisibleRows` on each frame and keeps
each original record and key. Relationships refer only to received rows.
The UI shows the delivered counts separately from the semantic grouping.
Disconnects and failures clear live data. Reconnect starts a new discovery.
No tick is invented when the received clock is empty.

## Documentation boundary

Guides and search come from `@spellkave/author-tools/docs`. Descriptions and API
shapes load from the exported bindings documentation/schema JSON. Markdown
renders through the shared `@spellkave/ui/markdown` component; HTML is not
injected. There is no app-owned guide body or copied table catalogue.
Only an exact API reference supplied by a source selects a table explanation.
Manifest kind names are not guessed into server table names.

The author-tools, world-manifest and world-client dependencies are pinned to
SDK release 0.7.6; its bindings package is 4.3.0. The reference panel derives
its declared package versions from the Observatory manifest rather than
embedding version text. Documentation is not evidence that a running world
supports a feature.
Publication status is read through the package's documentation metadata API.
Relative Markdown links are presented as text by the shared renderer; this
surface currently uses the package search to navigate between guides.

## Map boundary

In public reader mode the local coordinate diagram uses only the selected
frame. Select one region at a time. Places without coordinates stay in the
list. No map gateway receives these requests.

For the subscription source the following rules apply.

`MapPanel.svelte` consumes `MapCanvas` from the workspace package dependency
`@spellkave/map-canvas`, with its declared MapLibre peer. It does not implement
another renderer or derive spatial positions from the relationship display.
The map mounts only when selected, the source is live and a separate public map
gateway and matching world are configured. The map adapter uses actor and place
references from the current frame. The shared canvas resolves positions and
reports drawable nodes. A late position result is discarded after a newer
occupancy update. No credentials are created or persisted by the map adapter.
Without that context the view explicitly states that no map source is configured.

The relationship panel renders only supplied endpoints; its layout is not a map.
