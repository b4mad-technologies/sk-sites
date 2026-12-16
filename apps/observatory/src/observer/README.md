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

## File boundary

`source.ts` parses the selected TOML and asks
`@spellkave/author-tools`'s `projectExplorationManifest` for its taxonomy,
labels, descriptions, fields and relationships. Browser initialization and row
identity maps come from `@spellkave/world-manifest/tooling-browser`.
Bundled-source credit is separate input metadata rendered by the generic
attribution footer. The application does not reproduce the SDK's semantic kind registry or join
rules. Raw records are matched by the SDK's natural/storage identity maps and
bundle identity. Unknown kinds and top-level manifest headers remain available
under Records; arbitrary data is not forced into a known semantic category.
Big integers remain exact in the raw record view. File size is bounded to 2 MB.
Includes and dependencies are not resolved. A file describes authored state,
not current runtime state, action eligibility or event history.

The bundled example is a replaceable input file, not application logic. Open a
different manifest to replace it. A failed import keeps the previous source.
A newer source change fences an older asynchronous import.

## Live boundary

The application consumes `createWorldConnection` from the independently
implemented `world/connection.ts` controller. Its connection, coverage,
projection and model files were taken unchanged from sk-sites main eb5dfed.
The controller alone owns SDK subscriptions and transport lifecycle.
The UI never calls reducers or gameplay tools. Construction does not connect.

Live records do not pass through the file projector. This controller supplies
received rows and explicit actor/place references, not an ExplorationSnapshot.
The adapter therefore exposes Records and those explicit references only. It
neither certifies completeness from row counts nor guesses additional semantic
collections or joins from raw fields. A future SDK-owned live exploration port
can populate the same presentation contract without changing the workspace.
Disconnects and failures clear live data; returning to the file is explicit.
No tick is invented when the received clock is empty.

## Documentation boundary

Guides and search come from `@spellkave/author-tools/docs`. Descriptions and API
shapes load from the exported bindings documentation/schema JSON. Markdown
renders through the shared `@spellkave/ui/markdown` component; HTML is not
injected. There is no app-owned guide body or copied table catalogue.
Only an exact API reference supplied by a source selects a table explanation.
Manifest kind names are not guessed into server table names.

The author-tools, world-manifest and world-client dependencies are pinned to
SDK release 0.7.3; its bindings package is 4.3.0. The reference panel derives
its declared package versions from the Observatory manifest rather than
embedding version text. Documentation is not evidence that a running world
supports a feature.
Publication status is read through the package's documentation metadata API.
Relative Markdown links are presented as text by the shared renderer; this
surface currently uses the package search to navigate between guides.

## Map boundary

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
