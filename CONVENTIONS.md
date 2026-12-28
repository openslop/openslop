# Coding Conventions

How we write code here, for humans and agents. The codebase is deliberately rigid and opinionated. These are strong defaults, not suggestions. Deviate only when you can clearly justify why. For the reasoning behind these rules, see [PHILOSOPHY.md](PHILOSOPHY.md).

## Principles

- One canonical way to build each feature, and it should be declarative, dumb, and simple. There's at most one obvious way to do a thing. If a feature needs special-case wiring, that's a signal to rearchitect so it composes from what's already there, never a license for a one-off. Solve the class of problem, not the instance.
- Almost no special-case, one-off wiring. Build a feature once, decoupled from any specific caller, and reuse it everywhere. Duplicating a few lines is fine; a premature shared abstraction is not.
- Every line earns its place. Working code is a first draft: go back over the diff and ask of each guard, helper, option, type and file when it would matter and what breaks without it. No realistic answer, delete it.
- A fix follows directly from its bug. First check it is one: behavior that matches common UX, like a closed prompt box dropping unsent text, is not a bug. Find the root cause and make the smallest change that removes it, deleting before adding. A fix with more machinery than the problem is the wrong fix.
- The best fix often deletes a feature. When a bug lives in something users would rarely miss, such as a remembered choice, a second copy of state or a convenience, remove it instead of patching it.
- Prefer deep modules: a simple interface over a powerful implementation (Ousterhout). Push complexity down behind the interface instead of leaking it to callers. Deep modules, shallow call paths.
- Separate policy from mechanism. Low-level helpers stay unopinionated and reusable. High-level code that wires them together is rigid and opinionated, and owns the policy.
- Grow out, not down. Extend the app by adding sister modules and plugins, not by nesting helpers and conditionals like a russian doll. Flat beats nested. Deep nesting hides cruft and bugs.
- Every unit stays as dumb and simple as possible. High cyclomatic complexity is a code smell, and it creeps in one cut corner at a time, so refuse each one and sweat the details (Ousterhout). The requirements almost never justify it, so design it away.
- Write declarative code that reads like config. Keep the unavoidable imperative bits in small, well-named, tested pure functions.
- Code reads at a glance. Name a condition that needs decoding, keep checks free of side effects, and don't nest ternaries. A condition asks the question it means, never an unrelated field that happens to line up with it.
- Define errors out of existence where you can. Design the API so the edge case can't arise in the first place, not so it gets swallowed (Ousterhout).
- Make state machines explicit. When something moves through modes (idle, running, done, failed), name each mode in one discriminated union and give each mode only the data that exists in it. Don't spread a mode across booleans and nullables whose valid combinations live only in your head, and don't work out which mode you're in with an ordered `if` chain. Two independent machines get one union each, not one flat object (Khourshid).
- Simplicity beats completeness (Gabriel). Build the common path and leave rare cases unsupported instead of adding code for them. If one ever has to be handled, reject it at the boundary with validation (e.g. audio shorter than a frame on upload), never with added complexity in the core app.
- No backwards compatibility during the private beta. Assume all saved data is in today's shape: no fallbacks, normalizers or defaults for older projects.

## Structure and reuse

- DRY is about knowledge, not text. Each piece of knowledge gets one home, state included: derive a value instead of keeping a second copy in step. But duplication is cheaper than the wrong abstraction (Metz), so wait for the third use before extracting (rule of three), and don't abstract before you need it (YAGNI).
- Don't reinvent. Search this repo first (helpers, hooks, icons, variants, test fixtures) and use what's there, widening it when it's the same job, instead of writing a near-copy. Then reach for a popular, well-tested library before hand-rolling, and exhaust what our stack already does (Next.js, React, Remotion, Zustand, Supabase, Vercel, AWS) before adding a dependency. Hand-roll only when the logic is tiny and must be custom to this app.
- Nothing leaks. No tight coupling, no hidden dependencies, no concerns bleeding across modules. Shared code never singles out one media type, provider or caller, and a provider's quirk stays inside that provider. Give shared code one idiomatically named home. No barrel files.
- Colocate logic where it's used, preferably in the same file, especially when it has one caller and isn't meant to be reused.
- Call things directly. A hook, function or file that passes straight through to one other call and adds nothing is a layer to delete, however many callers it has and however short it is. One that fixes a value its callers would otherwise repeat earns its place.
- Finish the change. Move a module left with one caller into that caller, and delete everything the change orphaned: wiring, options, mocks, comments, doc lines. Removing a feature removes all that was built on it.
- Cut code, not seams. Options, slots and interfaces already on shared code that will grow stay, even when nothing uses them today, unless this change orphaned them. Don't add new ones on a guess.
- Dependencies point one way. `lib/` is the domain layer and never imports from `app/` (the UI); shared logic lives in `lib/`, and imports never cycle at runtime (type-only cycles are fine). ESLint-enforced.
- Files and directories are kebab-case (`media-with-skeleton.tsx`, `third-party/`); identifiers inside keep their own case (`MediaWithSkeleton`). Acronyms are words (`with-osml-clipboard.ts`). Tests mirror their module; test helpers start with `_`. Exempt: route params (`[jobId]`) and tool folders (`__tests__`). ESLint-enforced for files.
- Comments are a smell. Needing one usually means the code is hiding something a better name, type or structure should say, so fix that instead. Comment only to carry critical knowledge the code has no way to express, such as an external system's quirk, and then in one short line. A multi-line comment is almost always a design problem to fix, not text to keep. Never restate a name, a signature or the steps below, and never record history (what broke, what the code used to be); that belongs in the commit message.
- Names say what a thing is now, in words a newcomer knows, and cover no less than it does.
- One word per concept. Name things with the word the terms tables in [ARCHITECTURE.md](ARCHITECTURE.md) use, in code, comments, tests and UI copy alike, and never give one word two meanings. A new concept adds its row in the same change, and a rename changes the row and every use together.
- Name a sub-shape that is built and passed around on its own, and compose bigger types from it (`ResolvedElement = Trim & { … }`). Use `Pick` only to narrow what a function or seam needs, or for types we don't own (vendor, zod-inferred).
- Test behavior, not internals. Cover the seams (pure helpers and module boundaries) so refactors stay safe. A test earns its keep only if it fails when the behavior breaks, so don't test copy, styling or constants, and read a value the code defines from its source.

## Frontend

- Server Components by default. Keep `"use client"` at the leaves, fetch data on the server, and reach for a client component only for interactivity.
- Presentational components stay dumb: declarative, composable, and explicit about what they render. Conditional logic only when it serves one clear presentational concern.
- The design system is off the shelf and non-negotiable. Components ship it by default, with no one-off Tailwind in higher-level components. Honor the component and style hierarchy. See DESIGN.md.
- Make things faster by doing less work, not by caching it. No memoization layers, snapshot caches or reference-stability shims without a measured win that users feel in everyday use.
- Give each piece of state one owner. Don't seed state from a prop and then keep it in step with an effect: derive it in render, reset it with a `key`, or lift it to one owner that outlives the change.
- Composition over context. Don't thread props through layers that don't use them; prefer composition with children. Reach for context only for genuinely cross-cutting state, never just to skip a level.
- Accessible by default. Semantic HTML, labels, and keyboard support aren't optional. See [ACCESSIBILITY.md](ACCESSIBILITY.md).

## Backend

- Share cross-cutting concerns. Middleware, rate-limiting, caching, auth, validation, and queueing each get one implementation reused across routes, never a one-off.
- Make variants explicit through a contract. Prefer a registry, factory, or discriminated union over scattered type-switches. Composition over inheritance. Each variant stays self-contained.
- Parse, don't validate. Check external input once at the boundary (zod) into typed data, then trust the types inward.
- Keep secrets out of client bundles. A module that reads a secret or builds the service client starts with `import "server-only"`, so any client import chain that reaches it fails the build.
- Keep handlers thin. Routes and handlers stay simple. Push the complexity into small, deep modules.

## Copy and prompts

- UI copy is short, plain and conventional, written for someone nontechnical. Show rather than explain.
- Prompts, skills and tool descriptions say only what a capable model wouldn't already know, in plain and exact words. Loosen or delete a rule before adding one, and keep out details from any one project.

## Hard rules

- Fail loudly. Expected failures return a typed result (validation, not-found); the unexpected throws and never passes silently. Never swallow an error on a critical path to keep going. Propagate it or surface it.
- No non-null assertions (!). Use type guards, defaults, or validated helpers. Lint-enforced.
