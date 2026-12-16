---
title: "Observatory browser evidence"
summary: "Responsive and dynamic-state review of the reusable local viewer with First Life and synthetic weather adapters."
kind: record
audience: [maintainer]
quality: unverified
tags: [observatory, testing, accessibility]
---

# Observatory browser evidence

## 2026-12-16 Visible rows and recovery

Tested the development build with local SDK tarballs from
[the visible rows change](https://github.com/b4mad-technologies/sk-sdk/pull/349)
at `48f656af`, bindings 4.3.0 and a local world running module 4.3.0.
Chromium at 1440 × 900 and 390 × 900 showed two instances and time at
tick zero. The Cell actor linked to its body. The page fit both widths.
The local world delivered no position, so the map showed zero actor pins.

Returning to the file cleared the live tick. Blocking the local connection
in the browser produced the unavailable state without the previous tick
or body link. Removing the browser block and choosing Reconnect restored
both without a page reload.

A separate test supplied a synthetic map gateway and two-place frame.
The real map component handled place and actor selection, movement and
removal at both viewport sizes. These checks cover local browser behavior.
Hosted admission, a populated public gateway and world-wide visibility
remain unverified.

Repeated these checks with the published SDK 0.7.5 packages. The coverage
list opened at both widths and showed one actor, zero position rows and
zero state rows with their corresponding API table names. The expanded
list fit the viewport. The same browser recovery and marker checks passed.

## 2026-12-16 Generic observer surface

Reviewed locally in headed desktop Chromium through a named browser session.
At 1440 pixels the source navigation, context and selection form three columns.
At 390 × 844 they stack; document width equals viewport width (390 pixels).

The bundled manifest loads through the SDK file exploration projector. An
independent synthetic orbital workshop was then opened through the file input:
its authored title, body, place and SDK-declared relationship replaced the
example. The fixture has no cell-specific resource or behavior. An unfamiliar
telemetry kind remains under Records, and a 64-bit integer is preserved in the
raw record view. Collection counts describe entries, not people or bodies.

Search, source selection, Meaning/Record, relationship navigation, package
reference search and guide Markdown rendering were checked. No Archive
navigation remains in this surface. The map without gateway context shows an
explicit empty state. A live map and hosted SDK access were not exercised.
Connection lifecycle is covered by the reused controller tests.

The production build was checked again after aligning author-tools and
world-manifest with SDK 0.7.3. Its bundled WASM initialized, the independent
workshop imported, and the reference caption displayed dependency-derived
versions 0.7.3 / 0.7.3 / 4.3.0. Searching for “reading a world” returned
“Reading a running world” from the installed corpus. At 390 pixels the
document width remained 390 pixels. Website source and its lockfile importer
were unchanged by this dependency alignment.

The development-only earlier layout study remains available at `/?mock`.
The following sections document the older replay components, not the current
observer surface.

Reviewed on 2026-12-15 in isolated headless Chrome 158.0.8127.36 through
agent-browser, against the local Vite application. Browser snapshots used
synthetic fetch fixtures; no world or production capture source was contacted.
A separate component integration test uses a real isolated loopback bridge.

## Recorded replay

At 1440 × 1200, the pool and readout share a two-column plate, with all five
moments in a horizontal timeline. At 390 × 844 and 320 × 740, the plate stacks
and timeline becomes a vertical list. Document width matches viewport width;
all buttons have targets at least 44 pixels high.
Synthetic maximum safe-integer actor and place counts also fit the 320-pixel
readout without horizontal overflow; long values wrap within their columns.

![Desktop recorded replay](evidence/desktop.png)

![Mobile recorded replay](evidence/mobile.png)

The default view has no local-view button and makes zero requests to
`/observations/latest.json`. Selecting First cell changes the reserve to empty.
Tab then Enter selects First meal and changes the reserve to full. The focused
button has the shared 2-pixel gold outline. The empty-world moment removes the
pool and cell. SVG title and description expose the illustrated meaning to
assistive technology; the numerical readout remains ordinary text.

Reduced-motion emulation reports the preference active and button transitions
at zero seconds. Embedded axe-core 4.12.1 found zero violations (43 passing
checks), with one incomplete contrast rule for woven controls, SVG text and
decorative arrows. Manual flat-color checks give 7.63:1 for the primary control,
14.19:1 for secondary control text, 5.05:1 for the SVG label against the brightest
water layer, 9.36:1 for the scale label and 9.92:1 for timeline arrows. The woven
material still requires visual review; these ratios describe the base colors.

## Local states

With the exact development opt-in, the local-view button appears. It still
makes zero observation requests until clicked. In-browser fetch fixtures replace
only the exact snapshot request; assets continue through the ordinary server.

- A canonical current capture displays **Fresh** and its original UTC capture time.
- A failed next check displays **Last known**, preserving that exact capture time.
- A subsequent valid check automatically recovers to **Fresh**.
- A capture 120 seconds old displays **Stale**, despite a successful response.
- A capture six seconds in the future displays **Unavailable** and labels the recorded fallback.
- Returning to a timeline moment displays **Recorded** and stops local requests.

The 15-second check cadence is exercised in the browser. The state tests use
fake time for the exact 90-second and five-second boundaries, independent aging,
request deadlines, nonoverlap and cancellation. The browser review covers
visible state and interaction; it is not a screen-reader certification or an
end-to-end test of the separate capture bridge.

## Independent scenario

The scenario picker switches the same viewer to **Weather station**, which is
visibly labelled **Synthetic fixture**. At 320 pixels the document remains 320
pixels wide. The readout shows 18.5 °C and 2.4 mm, with no timeline, pool, cell
or energy content. The picker retains its accessible name at narrow widths.

![Synthetic weather at desktop width](evidence/weather-desktop.png)

![Synthetic weather at mobile width](evidence/weather-mobile.png)

Browser fixtures exercise weather **Fresh → Last known → Fresh**, preserving
the exact capture time during the failed check, and **Stale** for an old capture.
Switching from pending weather data to First Life aborts its signal, restores
focus to the scenario picker and shows **Recorded**. Resolving the old weather
response afterwards leaves First Life selected, with no weather units leaking
into its readout. Weather's axe audit has zero violations, 40 passing checks and
one incomplete contrast rule for the woven button.

The component integration test injects the strict weather validator into the
same bridge implementation, on an ephemeral loopback port and the same exact
HTTP path. A real HTTP response reaches the mounted generic viewer, displays
the configured labels and units and becomes **Fresh**. Extra fields and future
captures return 503. Default bridge tests still reject weather data and retain
the original strict First Life wire compatibility. Tests also mount a scenario
with neither replay nor an offline frame: disconnected viewing shows
**Unavailable** and no values. No fallback values are invented.

Static production preview, started with `OBSERVATORY_LOCAL=1`, still shows only
recorded replay, with no local-view button and zero snapshot requests.

AI assistance authored the local viewer and tests and performed this browser
review. The images show the application only and contain no raw world output.

## Public production assets, 2026-12-16

Chromium 158, isolated anonymous session, actual Vite production assets served
by Wrangler 4.168.0 with the checked-in assets-only configuration:

- Default production build: Recorded, no live button, zero snapshot resources.
- Opt-in production build: initial replay still makes zero snapshot requests.
  All five moments select their corresponding narrative and pressed state.
- Explicit live selection: one same-origin snapshot request receives 404;
  Unavailable retains the labelled fifth recorded observation. Returning to
  replay stops reads (also covered by timed component tests).
- Missing snapshot and unrelated route return HTTP 404 with no HTML fallback.

No world access or producer was used. Successful captures, freshness, stale
last known state, rejection, recovery and cancellation remain covered by
scenario/transport/component tests; this browser check proves the missing
producer path against production serving, not an operating public feed.

## 2026-12-16 World inspector

An agent opened the authored First Cell map in a desktop browser and checked
the layout at 390 CSS pixels. In a development build it connected directly
through the SDK to an empty local SpacetimeDB world and observed world time.
Stopping the database produced a connection warning and restored the
authored manifest. Populated hosted data remains unverified.

## 2026-12-16 Occupancy on the shared map

An agent ran the real MapLibre canvas in Chromium at 1440 and 390 CSS pixels.
A local test supplied GeoJSON for two places, simulated gateway responses
and a synthetic world frame. Selecting a place or actor opened its record.
Moving an actor moved the marker. Removing its location removed the marker.
Neither viewport overflowed. A second run connected to a local First Cell
database with the same simulated gateway. The actor had no visible location,
so the map reported that limitation and displayed no actor marker.

Hosted access and a production map gateway remain unverified.
