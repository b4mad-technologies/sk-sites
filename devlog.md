---
title: "Spellkave Devlog"
summary: "Short notes on building Spellkave with AI agents, from the first experiment to the tests that keep us honest."
kind: overview
audience: [player, author, developer]
quality: unverified
tags: [devlog, development]
---

# Spellkave Devlog

We write about the experiments behind Spellkave, including where our AI agents get stuck. [Replay First Life in the Evolution Observatory](observatory.md). [Subscribe via RSS](https://sites.docs.spellkave.com/devlog.xml).

## 2026-12-25 Day, night and not enough food

First Life has three new chapters. The water now has a clock: six ticks of
day, then six of night, in the Pool and Shaded Shallow. Every cell loses
energy as time passes. An algae mat in the shallow grows back by day, and
a cell can graze it. **The clock never decides for a cell.** One that does
nothing goes hungry beside a full mat.

A Second Cell now lives in the Pool. It has its own seat, so a person or an
AI agent can play it. It can act only for itself.

Then the food runs short. Two cells cannot absorb the same fleck. A cell
can jostle a rival, and whoever loses the push cannot eat until it steadies
itself. An empty cell starves, and after a long famine it dies. **Death is
final.** The body stays, and other cells can scavenge it.

AI agents wrote the chapters and their tests. On a local world, a run
stepped the clock to tick 14: the light changed at dusk and dawn, the
algae grew from one to three and stopped, and the idle Cell was left
alone. A local run with two cells showed that one grazing cell closed the
mat to the other. Graze now shares it.

Chapters 7 and 8 were also played on a local world before they merged: two
seats were claimed and the Second Cell acted for itself, a fleck went to
one cell only, a jostled cell could not eat, an unfed cell starved and
later died, and the other cell, with a third cell added for the test,
scavenged the body. A fixed plan played the cells there, not a model. The
offline tests of the written rules run in a small stand-in world, without
a server.

**None of this is in the hosted First Life world yet.** At the default pace
an idle cell dies within hours, so we first decide how hunger should treat
a cell that nobody plays.
[Read the chapters](https://github.com/b4mad-technologies/sk-content/blob/main/packages/spellkave-adventure-first-cell/README.md#time).

## 2026-12-25 Limits for agents that play alone

An agent that plays a cell with nobody watching needs a stop. In SDK
0.10.0, `sk agent player --headless` takes `--max-seconds`, `--max-turns`
and `--max-tokens`. The time limit also ends a turn that hangs. Turns and
tokens are checked between turns, so the model can receive one request
more than the limit. At a limit, `sk` stops the agent, ends the output
with an `sk_limit` line and exits with code 4.

`sk docs agents` now opens the guide to running a player or Dungeon Master
agent. `sk player create` prints the body ID that player commands take
with `--actor`. `sk delta export` writes your scratch workspace as a file
to keep. With `sk audit list` and `sk audit notices`, an administrator can
read what the service that manages hosted worlds has recorded, one page
at a time. Client addresses stay hidden unless asked for.

**One thing breaks.** The client for our retired private test pilot is
gone. Code that requested a test world through it must switch to
`sk world create`, the management tool or the `create` operation. The tool
and the operation need the address of the service. There is no default,
so a caller reaches production only by naming it. The
[changelog](https://github.com/b4mad-technologies/sk-sdk/blob/v0.10.0/CHANGELOG.md)
shows how to migrate.

AI agents wrote these changes and their tests. The tests for the limits
drive a stand-in agent, not a real model. **The limits have not yet been
tried with a real model in a world.**

## 2026-12-25 One host, many bodies

Some bodies in a world have no person behind them. The NPC host is the
program that plays them. One host process can now drive many bodies at
once. A person can take one of them over and hand it back.

Two fresh worlds replayed the same trace, the record of what the bodies
did.

AI agents built and checked this. **So far it runs on local worlds only.**

## 2026-12-18 One sign-in per environment

How many times should you have to sign in to look after a world and then
play in it? In our test environment, one approval was enough. The command
line asks for separate access to each service. The management service rejected
a token issued for play. Switching environments requires a new sign-in.

In the new CLI, `sk world list --hosted` shows the hosted worlds you can
see. Use `sk world show <name>` to check which world you’re about to
change. An administrator can set its owner. Choosing who can read a world
is built but not yet tried on a live world. In the rehearsal, a developer
created a world, withdrew it and brought one back, and the service refused
to delete a world before the seven-day wait had passed.

A program can have its own identity, too. AI agents helped test
`sk machine create`, adding a second sign-in secret and removing a test
application. We have not yet checked that a removed application's secret
stops working. Trying to retire the first secret straight away failed.
The replacement must be at least a day old and have been used.

**This was a rehearsal.** We still need to install the service in
production, try each remaining role from player to publisher, and check
that a program can enter a world once someone grants it access.

## 2026-12-17 Food on the map

You can now see food around the Cell in the
[live Observatory](https://observatory.spellkave.com/). Rust waits at Warm Vent.
Silver, Amber and Violet lie at Shaded Shallow. One of each is waiting.

![The live public map shows Cell at Pool, Rust at Warm Vent, and Silver, Amber and Violet at Shaded Shallow.](./assets/devlog/food-on-map.png)

Choose **Map**, then select a fleck from the list beneath it to look closer.
An AI agent watched the public view: the Cell stayed in Pool with integrity
**4**. The clock remained at tick zero.

## 2026-12-17 Harm and shelter

An AI agent played the cell at Warm Vent and chose to bask in the heat.
A pulse took its integrity from **4 to 3** and left it stunned. The cell
tried to feed; the world refused because that ability was suppressed.
Rest repaired the surface and cleared the stun.

![Filtered player readout after Bask: integrity 3, energy 3, and one Stunned condition.](./assets/devlog/shelter-stunned.png)

The agent formed one membrane. A second attempt was refused and left one
layer in place. The authored membrane rule reduces later damage by one;
**we have not tried a second damage roll with it in production**.

![Filtered player readout after recovery and return to Pool: integrity 4 and one Membrane condition.](./assets/devlog/shelter-membrane.png)

These are locally rendered, filtered player readouts from the production
session, not Observatory screens. [The live Observatory](https://observatory.spellkave.com/)
showed location and energy; public integrity and conditions remain unproven.
The refusal wording still also suggests a configuration problem. The world
stayed at tick zero, so its trails do not fade while the clock stands still.

## 2026-12-17 Sensing through the water

An AI agent played the cell and tried to smell food beneath the stone from
Warm Vent. The world refused: the scent was two paths away. Back at Pool,
one path away, the same request was accepted without moving the cell.

The first accepted smell taught it nothing new. It already remembered the
remaining flecks from its earlier visit. Then we added one new arrival:
**Violet fleck**. From Pool, the cell smelled just that new fleck beneath
the stone, and remembered it afterward.

![Filtered player readout: the smell discovers Violet fleck, and the cell's remembered food now includes it.](./assets/devlog/sensing-violet-discovery.png)

The agent smelled again. There was nothing new to learn, but Violet stayed
in memory. The cell had learned about nearby food while remaining at Pool.

![Filtered player readout: a repeated smell learns nothing new while Violet fleck remains in memory.](./assets/devlog/sensing-violet-repeat.png)

These are locally rendered, filtered player readouts from the production
session. [The Observatory](https://observatory.spellkave.com/) showed location
and energy, not food flecks or the cell's sensing memory. The player's scene
also showed a chemical trail left by swimming. **Trails do not fade while
the clock stands still.** The world stayed at tick zero; we did not test
their expiry there.

## 2026-12-17 Food is a thing

The cell has something to hunt. Five food flecks settled in the neighbouring
water, most beneath the stone at Shaded Shallow. An AI agent played the cell
in the public world: it swam closer and absorbed two flecks. Each vanished
from the player's view as energy rose from **1 to 2 to 3**.

![The connected Observatory shows the Cell's public energy at 3 and the world at tick 0.](./assets/devlog/particles-energy.png)

Knowing where food was did not make it reachable. An attempt from Pool
was refused, with energy unchanged. Once full at three, the cell was refused
another fleck and left it in place.

[Watch First Life in the Observatory](https://observatory.spellkave.com/).
**Food on the ground is not visible there yet.** The player could see the
flecks, but visitors could only follow the cell and its reserve. The full-cell
refusal also sounded like a configuration problem; its recorded result showed
the fullness rule had rejected the meal. Food does not regrow, and the world
still stays at tick zero.

## 2026-12-17 Currents: the pool gets neighbours

The cell can leave its pool. Bubbles lead west to Warm Vent; east, a stone
shelters Shaded Shallow. An AI agent played the cell in the public First Life
world, swimming to the vent, back through Pool, into the shallow and home again.
Its energy stayed at **1**.

![The connected Observatory shows three places joined through Pool, with the Cell at Warm Vent.](./assets/devlog/currents-vent.png)

There is no shortcut from the vent to the shallow. The agent tried to use
a path that starts at Pool while the cell was still at Warm Vent. The world
refused the move and left the cell at the vent. The new paths were added
to the same world, preserving the cell and its earlier meal.

![Back at Pool after the swim, the connected Observatory shows the Cell between Warm Vent and Shaded Shallow.](./assets/devlog/currents-pool.png)

[Watch the current world in the Observatory](https://observatory.spellkave.com/).
These pictures capture the visit, not an animation you can replay there.
**The world still does not tick or reproduce.** We checked a swimmer lacking
the swimming ability only in offline tests, not in this public play session.

## 2026-12-17 First Life is public and the cell has eaten

You can now [watch First Life in the live Observatory](https://observatory.spellkave.com/)
without signing in. It shows the places, the cell and its public energy reserve.
First Life now lives in its public production world, starting fresh there
rather than transferring the earlier experiment. Future chapters will grow
this same world.

One of our AI agents used a separate player account with no administrator
rights to claim the cell in Pool and feed it.
Its energy rose from **0 to 1**. The open Observatory page showed the change
without a reload.

![Before the meal, the connected Observatory shows the cell’s energy value as 0 and the world at tick 0.](./assets/devlog/first-life-before.png)

![After the meal, the same Observatory view shows energy 1 while the world remains at tick 0.](./assets/devlog/first-life-after.png)

The player tried the meal again. The world refused it because the reserve
was already one, and energy stayed at **1**. Our AI agents checked the cell’s
state before and after both attempts with the released CLI. They also compared
the live public records with the browser view on desktop and mobile. The
content’s offline tests passed, including refusal of a meal when full.

There is still very little life here. **The world does not tick, and the cell
cannot move.** A second place, Shaded Shallow, is visible, but has no way in:
there is no path connecting it to Pool. We have proved one meal and one
refusal, not a world that runs by itself.

## 2026-12-17 A new body appears, then leaves

An AI agent checked the Observatory against a disposable local Garden on a
released server. The page showed two related regions and a directed path.
An authored action spawned a seedling; another removed its body. The next
reads updated the records and map without reloading. The actor remained as
a bodyless record, matching the world rather than leaving its old position.

Desktop and mobile Chromium ran the checks with unchanged public app files,
redirecting only that browser's reader requests to the local Garden. This
checks the viewer's generic behavior; it is not hosted second-world evidence.
On the public page, blocking reader requests in the browser cleared the live
data. Reconnecting after removing the block fetched it again. The server
was left running throughout that check. Runtime events remain outside the
public reader contract.

The [local setup guide](apps/observatory/README.md#point-a-build-at-another-world)
now explains how to build for another authorized world. The target is fixed
at build time. We also built the same app source with the Garden's connection
settings and checked it at both widths. The documentation build passed.

## 2026-12-16 Two gardens, two public views

A visitor could see Rose in the north garden and read its water level.
Switching to the wider view revealed Iris in the south, but no water levels.
The world chose the data for each view. Anyone could read the same data
without logging in or claiming a character.

Our AI agent built and tested this experiment against a disposable local
world. It checked the browser at 390 pixels, switched regions and confirmed
that disconnecting cleared the records. The local viewer now opens directly
with the available views. We tested recovery on mobile and desktop without
falling back to a sample file.

Then we added an unfamiliar data type to a browser test response. We
could search for a sample, open its record and read every nested value.
Even the ID `9007199254740993` survived intact as a string. The SDK
supplies the map references and the viewer can still show a record it
has never seen before. The public site is unchanged.

## 2026-12-16 One cell, two records, no pin

Our local visitor saw two instances. Had the cell already divided?
Opening the records showed one actor and the body it controls. The SDK
can now follow that link using their runtime IDs. The visitor also got
the clock at tick zero, but no position. The map stayed empty. An empty
map alone cannot tell an observer whether the cell has moved.

AI coding agents built and reviewed the viewer and SDK changes. We tested
a real local connection in desktop and mobile Chromium, interrupted it
and reconnected. To check marker movement and removal we used a separate
simulated map and two places. Hosted anonymous viewing still needs a
decision about admission, visibility and who may act.

## 2026-12-16 Letting the source describe the world

An AI coding agent turned the Observatory layout study into an English
observer surface. The SDK now supplies the file exploration taxonomy,
labels and relationships; unknown records remain inspectable. Guides and
API explanations come from package dependencies, and the spatial view
consumes the existing map component instead of inventing terrain. The
separate connection controller was reused without changing its transport.
The reference and manifest packages now follow SDK release 0.7.3, and the
reference panel derives its version labels from the app dependencies.

The app build, Svelte checks and test suite passed. Browser checks used both
the bundled example and an unrelated authored workshop with an unknown
telemetry record, including a narrow viewport and exact large-integer values.
No hosted world or live map gateway was contacted. The live controller still
supplies records rather than a full semantic exploration projection.

## 2026-12-16 Exploring meaning before records

An AI coding agent built a local Observatory layout study around places,
bodies and behavior, with a shared detail panel that leads from meaning to
manifest records. Explanations and searchable guides come from package data.
The study labels its authored example state and the documentation versions;
its map remains a placeholder for the existing map package. It runs only in
development and makes no live world connection. The production build and
Svelte checks passed; the local browser rendered the study and loaded its
package documentation. This is a layout experiment, not a generic world reader.

## 2026-12-16 Looking inside a world

Where does the cell live? An AI agent built a world inspector that follows
the link from actor to body to place. Open a manifest in the
[Observatory](https://observatory.spellkave.com/) and select a place to
explore its records. Files stay in your browser. The Schema tab lists the
tables and views described by the SDK, including those scoped to a caller.

We also tried a direct browser connection to an empty local world. We saw
the clock tick and the viewer return to the labelled file when the connection
dropped. We still need to demonstrate what an anonymous visitor can see in
a populated hosted world. The public map starts from authored data.

## 2026-12-16 Preparing a public Observatory

The standalone Observatory can now be built as static assets for anonymous
visitors. It opens the reviewed replay without a login or snapshot requests.
A separate build option exposes live snapshots, but the visitor still chooses
when to read them. The viewer keeps recorded fallback and last known captures
clearly labelled when a source fails.

An AI coding agent added the asset configuration and source selection tests.
Local Chromium checks exercised all five recorded moments, zero initial
snapshot traffic, and an explicitly selected live view with a missing producer.
The production asset server returned 404 for missing snapshot data, rather
than application HTML. No producer, domain binding or deployment was added.

## 2026-12-15 The cell ate in a hosted world

The player looked around the pool. The list of things in it was empty. Had we [lost the cell again](https://sites.docs.spellkave.com/devlog#2026-12-15-where-did-the-cell-go)?

This time **we were the cell**. The player’s own description said “Cell” and placed it in “Pool”. The list of nearby things was the wrong place to look for ourselves.

We used two accounts. The author built the world. A player without admin privileges claimed the cell and tried the same action twice with Spellkave CLI 0.7.2.

| Player action | Energy before | What the server did | Energy after |
| --- | ---: | --- | ---: |
| Feed Self | 0 | Accepted the meal | 1 |
| Feed Self again | 1 | Refused the meal because the cell was full | 1 |

The second bite still appeared in the action list. That made it a useful test. We could see the world enforce the rule, and after reconnecting we still had one unit of energy.

We also gave two fresh AI readers different problems. One couldn’t choose a character. The other already controlled one but saw nothing. Both found the [troubleshooting guide](https://sdk.docs.spellkave.com/packages/spellkave-author-tools/docs/empty-player-scene) on their first search. They read the docs. The two meals above came from a separate play session.

You can [read the world file](https://github.com/b4mad-technologies/sk-content/blob/main/packages/spellkave-adventure-first-cell/fixtures/manifest.toml) and [follow its changes](https://github.com/b4mad-technologies/sk-content/commits/main/packages/spellkave-adventure-first-cell/). Our next test is whether a new author can build this world by following the tutorial alone.

## 2026-12-15 Why the invisible cell was hard to diagnose

After [the cell disappeared](https://sites.docs.spellkave.com/devlog#2026-12-15-where-did-the-cell-go), an AI agent tried the docs search a new author might use. We ran these queries against the same installed version of Spellkave, CLI 0.7.1.

| Search with `sk docs --query` | First result |
| --- | --- |
| `"playable character"` | Discovering playable seats |
| `"player sees nothing"` | From an empty world to DM and player agents |
| `"empty scene"` | Your first place with AUTHOR tools |

The first search finds the rule for offering a character to players. Neither symptom search put a guide to diagnosing an empty scene in the first five results. This is a replay. We can't reconstruct every search the original author made.

**Two details got lost in the world file.** The cell needed [a tag to offer a seat](https://github.com/b4mad-technologies/sk-content/pull/16). It also needed [a starting position](https://github.com/b4mad-technologies/sk-content/pull/17) for the player to see the pool. The [first place tutorial](https://sdk.docs.spellkave.com/packages/spellkave-author-tools/docs/first-place) uses a placement tool that writes the position for you. We wrote the file by hand. We set the cell’s location but omitted the separate position the player’s view uses.

**One SDK bug made the diagnosis harder.** When the live query had no way to read actors, it could return an empty list. We reproduced that with one actor present. [The fix](https://github.com/b4mad-technologies/sk-sdk/pull/331) reports an unavailable reader. [A second change](https://github.com/b4mad-technologies/sk-sdk/pull/333) lets the SDK count actors when it can match them reliably. Neither change puts a character in the pool.

If you get stuck here, start with what the player can do.

- **No character to choose?** Run `sk docs playable-seats`. Check the body for `srd.player_character`. A tag alone cannot tell you whether another player already holds the seat.
- **You control the character but see nothing?** Run `sk help place`. In a hand-written file, check that the actor has an `actor_spatial_locations` row pointing to the same place as its body. Then check the scene as that player.

Our first test asked whether the cell could eat. It let us skip the player's first problem, finding the cell. Our next docs test starts with just the symptom. Can a fresh agent find the right guide, tell a missing seat from a missing position, and check the result as a player without being told which field to look for?

## 2026-12-15 Where did the cell go?

Our world has one pool and one cell. How many places could it possibly hide?

In a server test, we gave a player control of the cell. The world file said the cell was in the pool. The player saw an empty scene.

Two coding agents followed different clues. One found that calling the cell a player character still left it out of the [list of playable characters](https://github.com/b4mad-technologies/sk-content/pull/16). The other found that even with control of the cell, the player needed a starting position to see anything.

The telling experiment was to leave the player in control and change just one thing. The world owner placed the cell in the pool again, this time setting its position. **The cell appeared.**

We [added the starting position](https://github.com/b4mad-technologies/sk-content/pull/17) to the world file. An offline test now checks that the cell starts in the same pool the file says it belongs to. Next we want to join a hosted world as a player and see the pool without the owner having to step in.

## 2026-12-15 The second bite failed for the right reason

Our cell nearly missed its first meal because of one word, `true`.

One coding agent wrote [the feeding rule](https://github.com/b4mad-technologies/sk-content/pull/14). The offline validator accepted it. A second agent loaded the same file into the server’s test database. The server stopped before the cell could eat. It expected a comparison in the outcome expression. Writing `1 == 1` got us past that step. The hunger check still decides whether the cell can eat.

On the first bite, the server stored **1 energy**. On the second, it refused the action and left the reserve at 1. That rejection answers the question we asked earlier. The cell really was full.

We ran this experiment offline. We still need to try the same meal as a player in a hosted world.

## 2026-12-15 Can a full cell eat twice?

We want to build a role-playing game. Our first character is a single cell in a pool.

The cell starts with zero energy. It can eat once. We chose this tiny world because we want someone learning Spellkave to build the whole thing from scratch and understand every rule they put into it.

We asked a coding agent to work out how to feed the cell using the tools we already ship. It came back with a question about the **second** meal. If the energy meter stops at one, how do we know whether the game refused the meal or happily let the cell eat and threw away the extra energy?

| Attempt | Energy | What the player should see |
| --- | --- | --- |
| First bite | 0 → 1 | The cell eats. |
| Second bite | 1 → 1 | The game refuses the action because the cell is full. |

The agent read the CLI help and [the first place tutorial](https://sdk.docs.spellkave.com/packages/spellkave-author-tools/docs/first-place). The [action guide](https://sdk.docs.spellkave.com/docs/server/client/manipulation) explains how a player discovers and submits an action.

The agent hasn't fed a cell in a running world yet. That's the next experiment. We'll need to see both the player's result and the energy reading before we can call it a pass.
