# Agent map

- [Devlog](devlog.md): prepend a short entry under the introduction as `## YYYY-MM-DD Plain title` followed by a blank line and the story. Keep the newest first. Describe the AI contribution and what was actually tested. Use public information only. The site build generates RSS.

- [README.md](README.md): what is here, how to build, test and release.
- [PROVENANCE.md](PROVENANCE.md): what came from the Spellkave monorepo, and what the website still needs from sk-content and sk-sdk.
- [ART.md](ART.md) and [NOTICE](NOTICE): image licence and third-party material. Every image sidecar carries `"license": "CC-BY-4.0"`.
- [DESIGN.md](DESIGN.md): design language, read by ui-lab through `vendor/impeccable/design-parser.mjs`.
- `apps/website/CLAUDE.md`, `apps/account/CLAUDE.md`: app rules.
- [scripts/lib/npm-packages.mjs](scripts/lib/npm-packages.mjs): the packages released to npm. Add a package there, not in the workflows.

Rules:

- Workspace manifests stay `private` with `./src` exports. Published fields are written by `scripts/pack-npm.mjs`; check with `pnpm test:pack`.
- A runtime import in a published package must be a declared dependency or peer; the pack step fails otherwise.
- Releases go through a `vX.Y.Z` tag and `npm-release.yml`. The only manual publish is the one-time `scripts/npm-setup bootstrap`, run by the owner.

## Evolution Observatory

The [Observatory](observatory.md) renders [reviewed observations](observations/first-life.json).
No live connection runs in the browser or during the build. Use a single authorized
world and the current CLI. Confirm owner, player and held body first. Check that
the player controls Cell in Pool. Keep raw output outside the checkout.

For a new count, set `OWNER_WORLD`, `PLAYER_WORLD` and `BODY_ID` in the shell.
Use fresh workspaces. This example only reads the world.

```sh
(
  set -e
  for kind in place_nodes actors; do
    sk --format json --live --profile "$OWNER_WORLD" --workspace "$(mktemp -d)" query --source live --kind "$kind"
  done
  sk --format json --profile "$PLAYER_WORLD" --actor "$BODY_ID" self_states
) | node scripts/observe-first-life.mjs --append
```

Omit `--append` for preview. The date defaults to UTC today. Supply an explicit
`YYYY-MM-DD` after the flag for an earlier capture. For a meal, pipe three
one-line CLI JSON results in order, `orient`, the existing `manipulate` result
and the subsequent `self_states`. A refusal can have a nonzero exit status.
Never repeat an action to obtain a log. The last observation must reflect
the pre-meal reserve. Keep the last known inventory until another count.

Review the JSON diff. Only date, event, actor count, place count and energy
belong in this file. Run `pnpm docs:build` and check the new moment before
merging. If the world gains new rules, update the validator, illustration
and tests together. Never paste raw game output into a commit or PR.
