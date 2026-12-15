---
title: "Local Spellkave Observatory"
summary: "Run the standalone scenario viewer and its optional same-origin snapshot preview."
kind: guide
audience: [developer]
quality: unverified
tags: [observatory, first-life, local-preview]
---

# Local Observatory

A standalone, local Svelte 5 / Vite observation viewer, using shared Spellkave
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
the view. Local captures are never stored in browser storage.

Only this exact same-origin development path is proxied:
`GET /observations/latest.json` → `http://127.0.0.1:4391/observations/latest.json`.
The setting must be the exact shell value `1`; Vite config reads it. Both dev
and preview bind to loopback with CORS disabled. Other paths, suffixes and query
strings do not match. Build and static preview disable local viewing and the
proxy even with opt-in set. No browser token, world connection, configurable
upstream or new public SDK operation is introduced.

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

The package is private and absent from the npm pack allowlist. It has no publish,
deploy or domain configuration. The public VitePress Observatory and deployment
are separate and unchanged.
