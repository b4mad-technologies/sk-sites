---
title: "Spellkave Devlog"
summary: "Short notes on building Spellkave with AI agents, from the first experiment to the tests that keep us honest."
kind: overview
audience: [player, author, developer]
quality: unverified
tags: [devlog, development]
---

# Spellkave Devlog

We write about the experiments behind Spellkave, including where our AI agents get stuck. [Subscribe via RSS](https://sites.docs.spellkave.com/devlog.xml).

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
