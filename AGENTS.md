# Coding conventions

Follow @CONVENTIONS.md, the canonical coding style for this repo.

## Workflow

- Before writing code, check open PRs for the same change.
- After each change, run the checks from `.github/workflows/ci.yml` (lint, format, typecheck, knip, build, tests) and fix all failures.
- After each round of code changes, run the following to review against best practices:
  - `/simplify`
  - `/vercel-composition-patterns`
  - `/web-design-guidelines`
  - `/vercel-react-best-practices`
  - Check against @CONVENTIONS.md
- For anything interactive, trace it off the happy path: undo, cancel, reload, and an edit or upload while a generation runs.
- Look at every visual change in a real browser before calling it done, in light and dark mode and at a narrow width. Unattended agents (nightly jobs) use a headless browser, because a visible one needs permission and no one is there to give it. Attended agents use a visible one.
- For browser checks run `npm run local`, never `npm run dev`, which can point at a real Supabase project. Open the sign-in URL it prints and work in a new project. Generate only with the OpenSlop provider, with its keys unset so it returns mocks, and add funds first (see [CONTRIBUTING.md](CONTRIBUTING.md#develop-in-local-mode)). Stop it with SIGINT to its whole process group, or Supabase keeps running.
- Before pushing, have a fresh agent review the diff for bugs and against @CONVENTIONS.md, knowing only what the change is for. Fix what holds up, and repeat with a new agent until one comes back clean, three rounds at most. Still finding real problems means the design is wrong: simplify it.
- A change to `README.md` or `docs/local-mode.md` goes into its translations in `docs/readme/` too.

## Project structure

- Use the `@/*` path alias for imports that traverse 2+ directory levels (e.g. `@/lib/connectors/types`); keep single-level relative imports (`../`) as-is.
- For the `lib/` → `app/` dependency direction and other architecture rules, see @CONVENTIONS.md.

## Package manager

- This project uses **npm** (not pnpm/yarn). Always use `npm install`, `npm run`, etc.

## Next.js gotchas

- `next/dynamic` with `ssr: false` is a **Client Component API only**. Never use it in Server Components. If you need to lazy-load a client-only component from a Server Component, create a thin Client Component wrapper that does the dynamic import, then use that wrapper in the Server Component.
- `proxy.ts` is the correct file name (Next.js 16 migrated from `middleware.ts` to `proxy.ts`). Do NOT rename it.

## Design System

Always read `DESIGN.md` before making any visual or UI decisions. Font choices, colors, spacing, the accent rule, and the media tints are defined there. Do not deviate without explicit user approval. Flag any UI code that doesn't match `DESIGN.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
