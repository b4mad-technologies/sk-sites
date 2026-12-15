---
title: "Observatory browser evidence"
summary: "Responsive and dynamic-state review of the local First Life viewer using synthetic snapshots."
kind: record
audience: [maintainer]
quality: unverified
tags: [observatory, testing, accessibility]
---

# Observatory browser evidence

Reviewed on 2026-12-15 in isolated headless Chrome 158.0.8127.36 through
agent-browser, against the local Vite application. All local snapshots used
synthetic fixtures; no world or capture bridge was contacted.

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
at zero seconds. Embedded axe-core 4.12.1 found zero violations (40 passing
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

Static production preview, started with `OBSERVATORY_LOCAL=1`, still shows only
recorded replay, with no local-view button and zero snapshot requests.

AI assistance authored the local viewer and tests and performed this browser
review. The images show the application only and contain no raw world output.
