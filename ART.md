---
title: "Art licence"
summary: "Licences and attribution for repository artwork."
kind: "reference"
audience: [developer]
quality: "unverified"
tags: [documentation]
---

# Art licence

Copyright (c) 2026 Marcel Hild, trading as B4mad Technologies.

| Scope | Licence |
| --- | --- |
| First-party code, scripts and configuration | [PolyForm Shield 1.0.0](LICENSE) |
| First-party images listed below, and their JSON sidecars | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode) |
| Third-party material | its own terms, see [NOTICE](NOTICE) |

Credit for reuse of the images: "Spellkave art by B4mad Technologies,
CC BY 4.0."

Some images were generated with PixelLab. PixelLab's terms restrict using its outputs to train other models; that restriction may apply to you.

Owner decisions 2026-11-26: all PixelLab images and the images without a
recorded generator may be public; first-party art uses CC BY 4.0 as in
sk-content, code uses PolyForm Shield 1.0.0.

## Images

Each image has a `<file>.json` sidecar with its prompt, date and, where
recorded, its generator. Every sidecar carries `"license": "CC-BY-4.0"`.

| Path | Images | Generator recorded |
| --- | --- | --- |
| `packages/spellkave-ui/src/assets/woven-ui/` | 12 icons | PixelLab (`/generate-image-pixflux`) |
| `packages/spellkave-ui/src/assets/woven-ui/` | 2 | none |
| `packages/spellkave-ui/src/assets/` | 4 | none |
| `packages/spellkave-ui/src/assets/chronicle/` | 2 | none |
| `packages/spellkave-ui/src/assets/board/` | 1 | none |
| `apps/website/public/assets/worlds/` | 10 | none |
| `apps/website/public/assets/impeccable/` | 3 textures | none |
| `assets/devlog/` | 6 public Observatory screenshots, 2 filtered player readouts | browser captures and locally rendered readouts |
| `apps/ui-lab/demos/living-grammar-reference/` | 2 screenshots | no sidecar; UI screenshots |

For the 22 images marked "none" the origin is not recorded: the sidecar
holds the prompt and the date, but not the tool that made the image.
