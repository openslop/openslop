# Contributing

All PRs and issues are more than welcome, please feel free to contribute.

Please also refer to our [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Before you start

- Pick something from the [open issues](https://github.com/openslop/openslop/issues). Comment on it so we know you're on it
- `good first issue` and `size: XS` / `size: S` are ones you probably want to start with
- For bigger stuff (refactors, product engineering-heavy decisions) open an issue first - don't want you writing a bunch of code we can't merge

## Setup

- npm only. no pnpm, no yarn
- Node 22+. CI is on 22
- Two ways to run it: [local mode](#develop-in-local-mode), with no accounts, or [against your own Supabase project](#develop-against-a-supabase-project)
- Provider keys go in the app. Leave them out and the OpenSlop provider gives you mocks, so no need to pay for an API. Mocks spend a balance that starts at $0, so [grant yourself some](#develop-in-local-mode) first, adding `--remote` to the command on your own Supabase project
- On a Windows clone made before `.gitattributes` landed, run `git rm --cached -r . -q && git reset --hard` once to re-check files out with LF line endings

### Develop in local mode

Start here. No accounts, no `.env.local`. On Windows and Intel Macs, have Docker Desktop open first.

```bash
git clone https://github.com/openslop/openslop.git
cd openslop
npm install
npm run local
```

| `npm run local` does                                         | So you                               |
| ------------------------------------------------------------ | ------------------------------------ |
| Starts a local Supabase and applies `supabase/migrations`    | Rerun it to pick up a new migration  |
| Signs you in as one local user                               | Skip signing up                      |
| Runs `next dev`                                              | Get hot reload as usual              |
| Runs jobs in-process, stores files in local Supabase Storage | Need no Vercel account or OIDC token |
| Renders exports on your machine with Chrome Headless Shell   | Can test export without Lambda       |

The OpenSlop provider spends a balance, which starts at $0. To add $10 to the local user while it runs:

```bash
npx supabase db query "insert into funds (user_id, amount_usd, kind) select id, 10, 'grant' from auth.users"
```

<kbd>Ctrl</kbd>+<kbd>C</kbd> stops the app and Supabase. The user-facing walkthrough is [docs/local-mode.md](docs/local-mode.md).

### Develop against a Supabase project

1. Clone the repo and install:

```bash
git clone https://github.com/openslop/openslop.git
cd openslop
npm install
```

2. Copy the annotated env template and fill it in. The Supabase variables are required, everything else is optional (an unset provider key falls back to a mock):

```bash
cp .env.example .env.local
```

3. Link your Supabase project, push the database migrations to it, and start the dev server:

```bash
npx supabase link --project-ref <your-project-ref>
npm run db:push
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and you should see the app.

#### Running the generation queue

Supabase is the only hard requirement. Vercel Blob is needed for real generations (that's where providers store output) and for voices and speech, even mocked, since voice previews are stored there too. Other mocks skip it. Generations also need a Vercel OIDC token. If you're not on our Vercel team, link a project on your own free Hobby account (no deploy needed) and pull its token:

```bash
vercel link
vercel env pull .env.local   # overwrites .env.local; rerun when the token expires (~12h)
```

## Before you open a PR

Run these (this is what runs in CI):

```bash
npm run lint
npm run format:check
npm run typecheck
npm run knip
npm run build
npm run test:coverage
npm run test:e2e
```

e2e needs a browser: `npx playwright install --with-deps chromium`

## How we write code

Read [CONVENTIONS.md](CONVENTIONS.md). It's strict on purpose, and [PHILOSOPHY.md](PHILOSOPHY.md) explains why. Stuff that gets PRs bounced most:

- Costs more than it gives. Working isn't enough
- One way to do a thing. No one-off wiring
- No `!` non-null assertions (lint fails)
- Fail loudly, don't swallow errors
- `lib/` never imports from `app/` (eslint enforces)
- Server components by default, `"use client"` at the leaves
- No barrel files
- `@/*` alias for imports going 2+ dirs up, `../` is fine for one
- Comments are a last resort. No history in comments, that's what commit messages are for
- Use what's already in the stack (Next, React, Remotion, Zustand, Supabase) before adding a dep

Anything visual/all front-end changes should follow these closely: [DESIGN.md](DESIGN.md). Accessibility: [ACCESSIBILITY.md](ACCESSIBILITY.md).

10k foot view: [ARCHITECTURE.md](ARCHITECTURE.md)

## Tests

Test behavior not internals. Pure helpers and module boundaries. Vitest for unit, Playwright for smoke.

## PRs

- One change per PR
- Title says what, description says why
- Link the issue
- Read your own diff before pushing
- Adding or removing an adapter in `lib/providers/`? Update the **Supported providers** line in [README.md](README.md#supported-providers), [docs/local-mode.md](docs/local-mode.md#supported-providers) and their translations in [docs/readme/](docs/readme/) in the same PR

## AI

Agent written code is welcome, same bar as everything else. Run the checks, read the diff. [AI_POLICY.md](AI_POLICY.md) has the rules, [AGENTS.md](AGENTS.md) has the agent notes.

## Questions

[Discord](https://discord.gg/zeP5482ced) or open an issue.
