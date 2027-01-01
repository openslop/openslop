<p align="center">
  <img src="./assets/openslop-lockup-animated-light.svg#gh-light-mode-only" alt="OpenSlop" width="560">
  <img src="./assets/openslop-lockup-animated-dark.svg#gh-dark-mode-only" alt="OpenSlop" width="560">
</p>

<p align="center"><b>The open-source AI production studio.</b><br>Chat your way to finished films, shows, audiobooks, music videos, documentaries, dramas, and more.</p>

<p align="center">
  <a href="https://openslop.ai"><img src="https://img.shields.io/badge/status-private%20beta-6b6bcf?style=flat" alt="Status: private beta"></a>
  <a href="docs/local-mode.md"><img src="https://img.shields.io/badge/runs%20on-macOS%20%7C%20Windows%20%7C%20Linux-555555?style=flat" alt="Runs on macOS, Windows and Linux"></a>
  <a href="https://github.com/openslop/openslop/actions/workflows/ci.yml?query=branch%3Amaster"><img src="https://github.com/openslop/openslop/actions/workflows/ci.yml/badge.svg?branch=master" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue?style=flat" alt="License: Apache-2.0"></a>
  <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-16-black?style=flat&logo=next.js" alt="Next.js 16"></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=white" alt="React 19"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript&logoColor=white" alt="TypeScript 5"></a>
  <a href="https://supabase.com"><img src="https://img.shields.io/badge/Supabase-3ECF8E?style=flat&logo=supabase&logoColor=white" alt="Supabase"></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"></a>
  <a href="https://discord.gg/zeP5482ced"><img src="https://img.shields.io/badge/Discord-Join-5865F2?style=flat&logo=discord&logoColor=white" alt="Discord"></a>
</p>

<p align="center">
  <sub><a href="docs/readme/README.zh-CN.md">中文</a> · <a href="docs/readme/README.ja.md">日本語</a> · <a href="docs/readme/README.ko.md">한국어</a> · <a href="docs/readme/README.es.md">Español</a> · <a href="docs/readme/README.fr.md">Français</a> · <a href="docs/readme/README.pt.md">Português</a></sub>
</p>

<p align="center">
  <a href="https://openslop.ai"><b>openslop.ai</b></a>
  &nbsp;·&nbsp;
  <a href="https://app.openslop.ai">app.openslop.ai</a>
</p>

<p align="center">
  <img src="./assets/openslop-hero-light.svg#gh-light-mode-only" alt="OpenSlop - the open-source AI production studio" width="100%">
  <img src="./assets/openslop-hero-dark.svg#gh-dark-mode-only" alt="OpenSlop - the open-source AI production studio" width="100%">
</p>

---

> **Private beta.** Invite-only right now.
> [Join the waitlist at openslop.ai](https://openslop.ai), or [use local mode](docs/local-mode.md) to run it on your own computer today.

## Overview

OpenSlop brings all your favorite models into one workflow, from any provider, wherever they run, so you can make good-looking video in minutes, no more jumping between ten tabs. You bring your AI accounts, OpenSlop brings the workflow. That's it.

It runs in your browser, nothing to install. Open-source, free forever. Built by engineers from Meta, Google, Stripe, and Dropbox.

## Getting started

You can use OpenSlop two ways:

- **Online** at [app.openslop.ai](https://app.openslop.ai). Nothing to install. It's invite-only for now, so [join the waitlist](https://openslop.ai).
- **Local mode** on your own computer. [Follow the setup guide →](docs/local-mode.md)

Working on the code? Set up a dev environment with [CONTRIBUTING.md](CONTRIBUTING.md#setup).

## Features

<table>
<tr>
<td width="50%" valign="middle">

### Describe your video

Type one line. Pick 16:9 or 9:16, a language, a model, and a length, or paste a script you already have. Seven templates are there if you need a nudge.

[The composer →](app/components/copilot/composer-copilot.tsx)

</td>
<td width="50%">
  <img src="./assets/features/describe-dark.svg" alt="The prompt box cycles through example ideas, then a line is typed and sent" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Sloppy writes it with you

The copilot lives in the left panel. It reads the script, outlines the story, writes the scenes, and fits each video card to its dialogue. Everything it does lands on the canvas while you watch.

[How a turn works →](ARCHITECTURE.md#sloppy)

</td>
<td width="50%">
  <img src="./assets/features/sloppy-dark.svg" alt="Sloppy thinks, reads, outlines, writes a script, and scenes appear on the canvas" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### A storyboard, not a prompt box

Every scene is a stack of cards: speech, image, video, sound, music. Edit any prompt, pick a model per card, drag to reorder, and insert wherever you hover.

[The document model →](lib/canvas)

</td>
<td width="50%">
  <img src="./assets/features/canvas-dark.svg" alt="Hovering a row opens the insert menu with the five element types and a new Sound card appears" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### One click generates everything

Generate all queues every element and runs dependencies first: the video card a scene continues from before the scene itself, an avatar before the image it appears in. Change a prompt later and the card says **Stale** and why.

[The generation graph →](ARCHITECTURE.md#canvas-and-generation)

</td>
<td width="50%">
  <img src="./assets/features/generate-dark.svg" alt="Generate all runs the queue, previews fill in, and an edited prompt is marked stale with a reason" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Player and timeline

Watch the cut as it fills in, captions word by word. Five lanes underneath: captions, visuals, speech, effects, music. Scrub the ruler, jump by scene, or switch to the storyboard strip.

[The player →](app/components/player)

</td>
<td width="50%">
  <img src="./assets/features/timeline-dark.svg" alt="The player plays with word-by-word captions while the playhead sweeps a five-lane timeline" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Bring your own keys

Hosted models come with your account. Paste a key for Anthropic, OpenRouter, OpenAI, fal.ai, Runware, Cartesia, or ElevenLabs and their models show up in every picker. Keys live in Supabase Vault and never reach the browser.

[Models and provider keys →](ARCHITECTURE.md#models-and-keys)

</td>
<td width="50%">
  <img src="./assets/features/providers-dark.svg" alt="A Cartesia key is pasted and validated, going from Unverified to Connected" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Run it on your computer

Run OpenSlop on your own Mac, Windows or Linux computer. Your projects and videos stay with you.

[Local mode →](docs/local-mode.md)

</td>
<td width="50%">
  <img src="./assets/features/local-dark.svg" alt="A terminal runs npm run local, then OpenSlop opens at localhost:3000 with projects saved on this computer" width="100%">
</td>
</tr>
</table>

**Also in the box:**

- **[Captions](app/components/canvas/panel/captions-panel.tsx)** — Five presets, 240+ Google Fonts, an adjustable line length, and every color, border, and placement is yours to change.
- **[Export up to 4K](app/components/player/export-button.tsx)** — Renders on Remotion Lambda in parallel chunks and hands you an MP4.
- **[Version history](app/components/canvas/panel/canvas-history-panel.tsx)** — Autosaves as you work, folded into checkpoints. View any version and restore it.
- **[Characters and art style](app/components/canvas/elements/asset-strip.tsx)** — Name a character once and every image, voice line, and avatar stays consistent.
- **[Templates](lib/templates/templates.ts)** — POV Life, Sleep Story, True Crime, and more. Each seeds a style, its characters, and a length.
- **[Mocks for development](.env.example)** — Leave a provider key unset and its calls fall back to canned results, so you can build without paying.

## Supported providers

Bring your own accounts. Want a provider that isn't listed here? [Open an issue](https://github.com/openslop/openslop/issues/new/choose) and tell us which one.

<img height="16" valign="middle" alt="" src="public/logos/claude.svg" />&nbsp;[Anthropic](https://www.anthropic.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/cartesia.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/cartesia-white.svg#gh-dark-mode-only" />&nbsp;[Cartesia](https://cartesia.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/elevenlabs.svg" />&nbsp;[ElevenLabs](https://elevenlabs.io/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/fal.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/fal-white.svg#gh-dark-mode-only" />&nbsp;[fal.ai](https://fal.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/openai.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/openai-white.svg#gh-dark-mode-only" />&nbsp;[OpenAI](https://openai.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/openrouter.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/openrouter-white.svg#gh-dark-mode-only" />&nbsp;[OpenRouter](https://openrouter.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/runware.svg" />&nbsp;[Runware](https://runware.ai/)

## Supported agents

You don't need an agent to use OpenSlop. But if you'd like, you can connect your own over MCP and make videos with it for free, online at [app.openslop.ai](https://app.openslop.ai) or [on your own computer](docs/local-mode.md). [Here's how](docs/agents.md).

<img height="16" valign="middle" alt="" src="public/logos/amp.svg" />&nbsp;[Amp](https://ampcode.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/antigravity.svg" />&nbsp;[Antigravity CLI](https://antigravity.google/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/openai.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/openai-white.svg#gh-dark-mode-only" />&nbsp;[ChatGPT](https://chatgpt.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/claude.svg" />&nbsp;[Claude Code](https://claude.com/product/claude-code) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/claude.svg" />&nbsp;[Claude Desktop](https://claude.ai/download) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/codex.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/codex-white.svg#gh-dark-mode-only" />&nbsp;[Codex](https://openai.com/codex) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/cursor.svg" />&nbsp;[Cursor](https://cursor.com/cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/devin.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/devin-white.svg#gh-dark-mode-only" />&nbsp;[Devin](https://devin.ai/cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/droid.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/droid-white.svg#gh-dark-mode-only" />&nbsp;[Droid](https://www.factory.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/fx.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/fx-white.svg#gh-dark-mode-only" />&nbsp;[fx](https://fx.sh/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/gemini.svg" />&nbsp;[Gemini CLI](https://github.com/google-gemini/gemini-cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/copilot.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/copilot-white.svg#gh-dark-mode-only" />&nbsp;[GitHub Copilot](https://github.com/features/copilot) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/grok.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/grok-white.svg#gh-dark-mode-only" />&nbsp;[Grok](https://x.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/hermes.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/hermes-white.svg#gh-dark-mode-only" />&nbsp;[Hermes](https://github.com/NousResearch/hermes-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/kimi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/kimi-white.svg#gh-dark-mode-only" />&nbsp;[Kimi Code](https://www.kimi.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/kiro.svg" />&nbsp;[Kiro](https://kiro.dev/cli/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/mastracode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/mastracode-white.svg#gh-dark-mode-only" />&nbsp;[Mastra Code](https://mastra.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/vibe.svg" />&nbsp;[Mistral Vibe](https://mistral.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/muse.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/muse-white.svg#gh-dark-mode-only" />&nbsp;[Muse Code](https://developer.meta.com/ai/products/muse-code/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Oh My Pi](https://github.com/can1357/oh-my-pi) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/opencode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/opencode-white.svg#gh-dark-mode-only" />&nbsp;[OpenCode](https://opencode.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Pi](https://github.com/badlogic/pi-mono/tree/main/packages/coding-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/vscode.svg" />&nbsp;[VS Code](https://code.visualstudio.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/windsurf.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/windsurf-white.svg#gh-dark-mode-only" />&nbsp;[Windsurf](https://windsurf.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="public/logos/zed.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="public/logos/zed-white.svg#gh-dark-mode-only" />&nbsp;[Zed](https://zed.dev/)

## Tech stack

| Layer     | Tech                                                                                                         |
| --------- | ------------------------------------------------------------------------------------------------------------ |
| Framework | [Next.js 16](https://nextjs.org) (App Router)                                                                |
| Language  | [TypeScript 5](https://www.typescriptlang.org)                                                               |
| UI        | [React 19](https://react.dev), [Tailwind CSS 4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) |
| Auth + DB | [Supabase](https://supabase.com) (Auth, Postgres, RLS)                                                       |
| Video     | [Remotion 4](https://remotion.dev) (composition, rendering, player)                                          |
| Storage   | [Vercel Blob](https://vercel.com/docs/storage/vercel-blob) (generated asset storage)                         |

## Project structure

How the code is laid out and how its layers fit together: [`ARCHITECTURE.md`](ARCHITECTURE.md#project-structure).

## Scripts

| Command                   | What it does                                    |
| ------------------------- | ----------------------------------------------- |
| `npm run dev`             | Start the dev server                            |
| `npm run local`           | Run in local mode                               |
| `npm run build`           | Production build                                |
| `npm run lint`            | ESLint                                          |
| `npm run format:check`    | Prettier check                                  |
| `npm run typecheck`       | TypeScript check                                |
| `npm run knip`            | Dead-code check                                 |
| `npm run test:run`        | Run tests once (Vitest)                         |
| `npm run test:e2e`        | Smoke tests (Playwright)                        |
| `npm run db:push`         | Push migrations to your linked Supabase project |
| `npm run remotion:studio` | Open Remotion Studio                            |

<details>
<summary><strong>FAQ</strong></summary>
<br />

<details>
<summary>Is OpenSlop free?</summary>
<br />

Yes. It's open source under the [Apache 2.0 license](LICENSE). Online, hosted models come with your account. In local mode, you use your own AI keys.

</details>

<details>
<summary>Do I need an invite?</summary>
<br />

Only for the online app. [Local mode](docs/local-mode.md) runs on your own Mac, Windows or Linux computer today.

</details>

<details>
<summary>Which AI models can I use?</summary>
<br />

Images from Runware, video from Runware and fal.ai, voices from Cartesia, music and sound effects from ElevenLabs, and Claude from Anthropic, GPT from OpenAI, or Claude, GPT, Gemini and more through OpenRouter for writing. You pick the model for each card.

</details>

<details>
<summary>Can I use a script I already have?</summary>
<br />

Yes. Paste it into the prompt box instead of a one-line idea.

</details>

<details>
<summary>Where are my projects and videos stored?</summary>
<br />

Online, in the cloud with your account. In local mode, on your computer, and only your requests to AI services go online.

</details>

<details>
<summary>How do I get the finished video?</summary>
<br />

Click **Export** for an MP4 up to 4K. It renders in the cloud online, or on your computer in local mode.

</details>

<details>
<summary>What if I change a prompt after generating?</summary>
<br />

The card says **Stale** and why, so you know what to generate again.

</details>

<details>
<summary>Where can I get help?</summary>
<br />

Ask on [Discord](https://discord.gg/zeP5482ced) or email [hi@openslop.ai](mailto:hi@openslop.ai).

</details>

</details>

## Contributing

Contributions welcome. See [`CONTRIBUTING.md`](CONTRIBUTING.md) for setup, the check sequence, and what we look for in a PR.

## Community

<p align="center">
  <a href="https://discord.gg/zeP5482ced"><img src="https://img.shields.io/badge/Discord-Join%20the%20community-5865F2?style=flat&logo=discord&logoColor=white" alt="Join our Discord community"></a>
</p>

Questions, ideas, or just want to hang out? [Join our Discord](https://discord.gg/zeP5482ced) or [email us](mailto:hi@openslop.ai).

Everyone in the community is expected to follow our [Code of Conduct](CODE_OF_CONDUCT.md). To report a problem, email [hi@openslop.ai](mailto:hi@openslop.ai).

<a href="https://github.com/openslop/openslop/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=openslop/openslop" alt="OpenSlop contributors">
</a>

## Star history

<p align="center">
  <a href="https://api.star-history.com/svg?repos=openslop/openslop&type=Date#gh-light-mode-only"><img src="https://api.star-history.com/svg?repos=openslop/openslop&type=Date#gh-light-mode-only" alt="GitHub star history chart for openslop/openslop" width="880"></a>
  <a href="https://api.star-history.com/svg?repos=openslop/openslop&type=Date&theme=dark#gh-dark-mode-only"><img src="https://api.star-history.com/svg?repos=openslop/openslop&type=Date&theme=dark#gh-dark-mode-only" alt="GitHub star history chart for openslop/openslop" width="880"></a>
</p>

## License

Licensed under the [Apache License 2.0](LICENSE).
