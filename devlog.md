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
