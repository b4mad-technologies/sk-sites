---
title: "Observatory layout study"
summary: "The development-only layout prototype and its integration boundaries."
kind: guide
audience: [developer]
quality: unverified
tags: [observatory, development]
---

# Observatory layout study

Development-only, served at `/?mock`. The generic implementation is at `/`.
Production mounts the generic `App.svelte`; the mock is dynamically imported
inside Vite's development guard.

```text
Observatory                         World / source / observation scope
--------------------------------------------------------------------
Explore              Context                         Selection
  World              Map or semantic relationships   Meaning
  Places & spaces                                    State
  Things & bodies    Object -> behavior -> outcome    Relationships
Understand                                           Events
  Behavior                                           Records
  Definitions                                        Explanation
--------------------------------------------------------------------
World -> object -> meaning / rules -> records -> tables and fields
```

The study is deliberately specific to the bundled First Cell manifest. Counts,
relationship labels, behavior explanation and energy display are presentation
fixtures, not a generic projection contract. The record view uses unchanged
manifest fields. Search includes all manifest entries. No live SDK calls,
gameplay actions, clock or event history run here.

Guides are loaded on demand through `@spellkave/author-tools/docs` (0.7.6),
using `queryAuthoringDocs` and `getAuthoringDoc`. Table explanations load from
`@spellkave/bindings/world.docs.json` (4.3.0). Their original prose is shown
as plain text in this quick mock. The caption derives declared package versions
from the Observatory manifest. The generic implementation uses the same SDK
release (0.7.6) for author-tools, world-manifest and world-client, and renders
publication metadata and Markdown. Reference text never certifies live support.
There is no app-owned copy of guide bodies or table documentation.

The map is a labelled placeholder for `@spellkave/map-canvas`, the existing
MapLibre/OSM package. It needs a separately supplied gateway/world context.
The semantic diagram encodes relationships only, never map coordinates.
Do not substitute a new custom map renderer during integration.

The separate SDK work owns connection status, visible world, clock and source
coverage. This directory owns only the layout experiment and its interactions.

Validated with the Observatory build/typecheck and existing test suite, and
desktop/mobile browser checks of navigation, search, selection, raw records,
package documentation and the map placeholder. See the task report for the
actual final check results; this file is an implementation handoff, not proof
of a hosted or connected-world run.
