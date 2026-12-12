---
title: "Building the documentation site"
summary: "Build and verify the repository documentation before handing it to hosting."
kind: guide
audience: [developer, maintainer]
quality: unverified
tags: [documentation, build]
---

# Building the documentation site

Use Node and pnpm at the versions in the root package manifest, then run:

```sh
pnpm install --frozen-lockfile
pnpm docs:build
```

The output is `.vitepress/dist`. The build reads every Markdown path in the
Git index, so stage new pages before building. It copies source pages into
`.vitepress/src`, maps README files to directory indexes, and keeps one
sidebar for the whole site. The shared npm theme supplies all site chrome.

`docs-groups.json` assigns each source to a group and declares metadata for
files consumed by other tools, including README files, agent instructions,
design configuration and frozen licence text. Other authored pages carry
flat front matter. The build rejects missing groups, invalid metadata,
broken links and an increase in the committed count of undeclared pages.
Generated behaviour pages get their metadata from the documentation command.

The generated Status page reports build and release facts, workspace package
versions, page counts and checks. Test counts say unavailable because this
build does not run the application suites; CI runs those separately.
`corpus.json` and `raw/` expose the same Markdown inventory to readers such as
`sk pages`. With theme 0.4.0, Status has HTML only and is outside that inventory.

## Hosting handoff

The documentation Worker is separate from the product website and account
Workers. The owner creates the Workers Builds connection with these settings:

| Setting | Value |
| --- | --- |
| Root directory | `/` (repository root) |
| Production branch | `main` |
| Build command | `pnpm install --frozen-lockfile && pnpm docs:build` |
| Output directory | `.vitepress/dist` |
| Wrangler config path | `wrangler.docs.jsonc` |
| Deploy command | `npx wrangler deploy --config wrangler.docs.jsonc` |

The assets-only configuration names `sk-sites-docs` and its custom domain
`sites.docs.spellkave.com`. Development and preview URLs are disabled.
CI builds and checks the site; it contains no deployment step. Connecting
Workers Builds and changing domain or access settings remain owner actions.
