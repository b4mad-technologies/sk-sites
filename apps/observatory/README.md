---
title: "Local First Life Observatory"
summary: "Run the standalone field journal and its optional same-origin snapshot preview."
kind: guide
audience: [developer]
quality: unverified
tags: [observatory, first-life, local-preview]
---

# First Life Observatory

A standalone, local Svelte 5 / Vite field journal. The default view replays the
five reviewed moments in [first-life.json](../../observations/first-life.json).
It uses shared Spellkave tokens and buttons, with an original inline SVG pool.
Water marks, cell shape, position and scale are illustrative. No additional
creatures or activity are inferred from the counts.

## Run locally

From the repository root, with the workspace's Node and pnpm versions:

```sh
pnpm install --frozen-lockfile
pnpm --filter @spellkave/observatory dev
```

Open the loopback URL printed by Vite. Select any of the five moments with a
pointer or keyboard. Replay needs no observation endpoint and works offline
after the application has loaded. There is no service worker or offline
installation requirement.

To enable the optional local preview, start an authorized local capture bridge
separately, then explicitly opt in when starting Vite:

```sh
OBSERVATORY_LOCAL=1 pnpm --filter @spellkave/observatory dev
```

Select **View local snapshots** to begin reading. Merely enabling the development
option does not request observations. Selecting a timeline moment or **Recorded
replay** stops reads and returns to the reviewed record.

Only this exact same-origin development path is proxied:
`GET /observations/latest.json` → `http://127.0.0.1:4391/observations/latest.json`.
The setting must be the exact shell value `1`; it is read in Vite config, not
exposed as an environment variable in the browser. The server binds to loopback
and disables CORS. Other paths, suffixes and query strings do not match the
proxy. Build and static preview always disable local viewing and proxying,
even with the opt-in set. No tokens or direct world connections enter this app.

## Internal preview contract

The endpoint returns one JSON object with exactly these five fields:

```json
{"schema":1,"observedAt":"2026-12-15T21:59:03.123Z","actors":1,"places":1,"energy":1}
```

This is an internal preview agreement, not a public SDK operation. `observedAt`
is the capture time, a canonical UTC ISO timestamp with milliseconds, and never
the request time. Actors and places must be positive safe integers; energy is
`0` or `1`. Unknown fields, malformed JSON, unsuccessful responses, redirects,
noncanonical dates and captures more than five seconds in the future are refused.

The viewer checks every 15 seconds, skips a check while a request is pending,
and aborts requests after 10 seconds. Leaving local viewing aborts pending work
and ignores late responses. No observations are persisted in browser storage.

| State | Meaning |
| --- | --- |
| Recorded | One of the five reviewed moments, labelled with its recorded date. |
| Connecting | First local check is pending; the selected recording remains labelled. |
| Fresh | A valid local capture is at most 90 seconds old. |
| Stale | A valid capture is more than 90 seconds old, even if requests still succeed. |
| Unavailable | No valid local capture is available; a labelled recording is shown. |
| Last known | A check failed after a valid capture. That capture remains visible with its original time and age, including a stale label when applicable. |

Age updates independently of fetch success. A later valid capture recovers
automatically. The local payload has no event or identity information, so the
viewer does not invent a timeline event or imply continuous world activity.
The bridge returns HTTP 503 with `{"error":"stale"}` or
`{"error":"unavailable"}` when it cannot supply a valid current capture.
Neither error body replaces the viewer's last valid capture; its original age
continues to show, including the stale label after 90 seconds.

## Verify

```sh
pnpm --filter @spellkave/observatory typecheck
pnpm --filter @spellkave/observatory test
pnpm --filter @spellkave/observatory build
```

The test command also runs the separate local bridge's Node tests so the
workspace's existing recursive test gate discovers them. Viewer tests exercise
all five moments, opt-in and build/preview boundaries, exact
proxy matching, the contract, freshness thresholds, failures, recovery,
nonoverlapping requests, cancellation and late-response fencing. Browser review
should include a wide and narrow viewport, keyboard focus, reduced motion,
recorded replay, and local fresh/stale/unavailable/last-known transitions using
synthetic fixtures only. See [browser evidence](browser-evidence.md).

The package is private and is absent from the npm pack allowlist. It has no
publish, deploy or domain configuration. The public VitePress Observatory and
its deployment are separate and unchanged.
