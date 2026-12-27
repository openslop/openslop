# Architecture

OpenSlop aims to be an expert generative AI agent that combines any models, from video, image and voice to music, sound and 3D, into whatever the user imagines, from a single shot to a film, a podcast or an explainer.

<p align="center">
  <img src="./docs/architecture-light.svg#gh-light-mode-only" alt="OpenSlop system architecture" width="100%">
  <img src="./docs/architecture-dark.svg#gh-dark-mode-only" alt="OpenSlop system architecture" width="100%">
</p>

> The diagrams are Excalidraw files in [`docs/`](./docs). Edit one at [excalidraw.com](https://excalidraw.com), re-export it as `<name>-light.svg`, then run `npm run diagrams:dark` to regenerate the dark version.

The project lives in the browser as one document. The server stays thin: it proxies models, runs jobs, renders and saves.

## Flows

The numbers match the diagram.

1. **Write.** Sloppy, or the user, writes the script into the canvas.
2. **Generate.** The client queues the elements that need generating; the server runs each as a job and stores the result in Vercel Blob.
3. **Save.** The canvas, project store and outcomes save to one `projects` row, with autosaved history in `canvas_versions`.
4. **Render.** The canvas and its results lay out into one Remotion timeline. The Player previews it in the browser; Lambdas render it in parallel chunks to an MP4 in S3.

## Project structure

`lib/` is the domain layer and never imports from `app/`.

```
app/                 Next.js routes and the editor UI
  api/
    v1/              Hosted model routes: the agent, voices, and one route for every media type
    third-party/     The same routes on the user's own key (BYOK)
    queues/          Vercel Queue worker that runs jobs
    jobs/            Reports a job's status, for both route families
    render/          Starts an export and reports its progress
    billing/         Stripe Checkout for top-ups, and the webhook that adds the funds
    upload/          Uploads, one route for every kind (image, video, audio, font)
    providers/       Connects and removes provider keys
    validate-code/   Private beta access codes
    dev/             Dev-only sign-in as any user, used by local mode
    mcp/             Your own agent's MCP endpoint
  components/        Editor UI: canvas, player, Sloppy, composer, settings, projects
  projects/[id]/     The editor page
  login/ signup/ auth/ oauth/   Sign-in pages, the auth callback and the agent consent page
components/
  ui/                The design system, see DESIGN.md
  captions/          Caption drawing shared by the player and the render
lib/
  agent/             Sloppy: tools, registry, prompt, skills and messages, and the MCP server for your own agent
  api/               Route plumbing: auth, asset routes, job queue, agent turn
  auth/              Session and access codes
  billing/           Stripe Checkout sessions, top-up limits and the webhook that records funds
  canvas/            Slate document model: element types, guards, OSML parse/serialize, and the editor rules that keep it valid
  captions/          Word timings, caption style, layout and presets
  clients/           HTTP client and the poll loop
  color/             Color helpers
  components/        Shared React hooks and media components with no domain logic
  connectors/        Editor-facing client API per media type, models and plugins
  gateway/           HTTP clients to /api/v1 and /api/third-party
  generation/        Generation graph, staleness, element generations and queue
  onboarding/        Getting a new account set up: format types, media needs, model picks
  project/           Project store, autosave, version history, media
  providers/         Server-side vendor adapters (Anthropic, OpenAI, fal.ai, Runware, ElevenLabs, Cartesia)
  render/            Timeline layout, and the Lambda and local render backends
  script/            Script writing and refinement
  settings/          Settings dialog state in the URL
  store/             Store context and emitter shared by the stores
  supabase/          Browser, server and service-role Supabase clients
  templates/         Templates offered in the composer
  upload/            Client-side file upload
  user/              Account and balance
remotion/            Remotion entry point and the composition
supabase/            Local config and database migrations
scripts/             npm run local, Remotion deploys, dark diagram export
e2e/                 Playwright smoke tests
docs/                Diagrams, the local mode and agents guides, and translated READMEs
```

## Canvas and generation

<p align="center">
  <img src="./docs/canvas-model-light.svg#gh-light-mode-only" alt="The canvas model: what block, node, element, scene, content and asset mean, and how they nest" width="100%">
  <img src="./docs/canvas-model-dark.svg#gh-dark-mode-only" alt="The canvas model: what block, node, element, scene, content and asset mean, and how they nest" width="100%">
</p>

The canvas is the project. Each term means one thing everywhere in the code:

| Term                      | Where                                | Means                                                                                                                                                                                                                   |
| ------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Canvas**                | `lib/canvas/`                        | The Slate document, and the project itself. Sloppy and the user edit the same one.                                                                                                                                      |
| **OSML**                  | `osml-serializer.ts`                 | OpenSlop Markup Language: the tag format the canvas saves as and the LLM writes, so a model's output streams straight onto the canvas.                                                                                  |
| **Node**                  | Slate `Node`                         | Any Slate node: the editor, a block, a `{{Name}}` reference or a text leaf. Not a graph node.                                                                                                                           |
| **Block**                 | `CanvasBlock`                        | A scene or an element.                                                                                                                                                                                                  |
| **Scene**                 | `Scene`                              | An ordered group of content. A block, not an element.                                                                                                                                                                   |
| **Element**               | `CanvasElement`                      | Prompt text plus attributes. Its type is declared once in `ELEMENT_TYPES`.                                                                                                                                              |
| **Content**               | `ContentElement`                     | An element inside a scene that plays on the timeline: speech, image, video, sound, music. Its role and layer place it in the mix.                                                                                       |
| **Asset**                 | `AssetElement`                       | An element ahead of the scenes, named `asset_*`, known by type and name. Content uses it by reference, so a character looks and sounds the same everywhere.                                                             |
| **Named asset**           | `ASSET_KIND_SPECS`                   | A character, location or prop: what a `{{Name}}` in a prompt names. Its kind is which of the three; names are unique across kinds.                                                                                      |
| **Image asset**           | `asset_avatar`, `_location`, `_prop` | A named asset's appearance, as text, and the image generated from it. Every visual that names it is drawn from that image. A character's is their avatar.                                                               |
| **Character**             | `asset_avatar` + `asset_voice`       | An avatar and/or voice sharing a name. Speech names the character who says it.                                                                                                                                          |
| **Generatable**           | `GeneratableElement`                 | An element that can generate: every content type, the image assets, the voice and media drafts.                                                                                                                         |
| **Non-generatable**       | `asset_style`, `asset_references`    | An asset with no connector. Plugins read it; it never generates.                                                                                                                                                        |
| **Media draft**           | `asset_media_<type>`                 | A Media panel prompt. It generates like the content type it drafts, outside the script.                                                                                                                                 |
| **Generation attributes** | `generationAttributes`               | What a model makes: model, duration, voice. A change makes the element stale.                                                                                                                                           |
| **Layout attributes**     | `LAYOUT_ATTRIBUTE_KEYS`              | How a result plays: volume, loop, trim, motion. Shown as **Playback settings**. A change never makes the element stale, but moving a video's end stales a video that opens on or continues from it.                     |
| **Connector**             | `lib/connectors/`                    | Turns an element into a generation request. Its type is a content type, or captions; a voice generates on speech. Text, Sloppy's own, has models but no connector. `CONNECTOR_PRESENTATION` holds the names people see. |
| **Plugin**                | `lib/connectors/registry.ts`         | Per-type behaviour: extra dependencies (a shot uses its named assets' images), reads of non-generatable assets (art style, references), prompt hooks. No special cases in the graph.                                    |
| **Graph node**            | `GenerationNode`, `lib/generation/`  | What the queue runs, an element node or a landing node: its inputs, its request and edges to the elements it uses.                                                                                                      |
| **Element node**          | `ElementNode`                        | One per generatable element. Its result becomes a version of that element.                                                                                                                                              |
| **Landing node**          | `LandingNode`                        | Hands its result on and keeps none of its own, such as captions for an element's clip or a library file.                                                                                                                |
| **Generation request**    | `GenerationRequest`                  | What a node is sent with: its connector, model, config and project.                                                                                                                                                     |
| **Stale**                 | `staleness.ts`                       | A node with a result whose inputs changed, or with a dependency that was regenerated or needs generating. The stale reason names what changed.                                                                          |
| **Queue**                 | `GenerationQueue`                    | Runs the nodes asked for and any dependency that needs generating, dependencies first, a few per media type at a time. Each node is built from the live canvas when it is queued, and runs as built.                    |
| **Element generation**    | `element-generation.ts`              | An element's job, if one is under way, and its outcome. Separate from the canvas, so typing never churns results and results never rewrite the script.                                                                  |
| **Generate controls**     | `GenerateControls`                   | What an element's buttons and previews read: its job, queued reason, result, error and stale reason, with generate and cancel. One per element, from `useGenerateControls`.                                             |
| **Generation job**        | `GenerationJob`                      | Running a graph node: queued in the browser, then generating as a server job. None while idle. A video job outlives the tab, and the next editor to open resumes it.                                                    |
| **Job element**           | `JobElement`                         | The element a job is for, with the inputs it was made from. The worker records a finished video's version on it; a repeat from the same inputs joins it.                                                                |
| **Element job**           | `ElementJob`                         | An element's newest job not cancelled, as an opening editor finds it: running, recorded or failed. The queue resumes, commits or shows it.                                                                              |
| **Outcome**               | `Outcome`                            | What the last generation left: nothing, a version, or the error it failed with. Saved with the project.                                                                                                                 |
| **Result**                | `AssetResult`                        | The media a job makes or the user uploads: its URL, length, word timings and cost.                                                                                                                                      |
| **Version**               | `versions.ts`                        | A result with the inputs it came from. An element's history lists its versions and restores any. Not a canvas version.                                                                                                  |
| **Revision**              | `getResultRevision`                  | A number that rises whenever any element's result changes, so autosave, staleness and the layout know to rederive. Not a version.                                                                                       |
| **Pinned**                | `pinned` on a version                | A result the user supplied, such as an upload. It never goes stale, so it regenerates only when the user generates that element itself.                                                                                 |

## Project

| Term                | Where                  | Means                                                                                                                                                                               |
| ------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Project store**   | `lib/project/store.ts` | A Zustand store for what is not on the canvas: title, settings, pinned models, media. Saving and version history live beside it in `autosave.ts` and `canvas-history.ts`.           |
| **Script settings** | `ScriptSettings`       | Language, length, format and template, read by Sloppy.                                                                                                                              |
| **Format**          | `video-format.ts`      | Who speaks: cinematic (characters on screen), faceless (voices over pictures), explainer (a voice, nobody speaks on screen) or audiobook (voices, sound and music, no visuals).     |
| **Video settings**  | `VideoSettings`        | Aspect ratio, captions, caption style, transition, film grain, RGB split. Layout only, except the aspect ratio, which images and videos are generated at.                           |
| **YOLO mode**       | `yoloMode`             | Sloppy or your own agent may generate without being asked. On by default, saved with the project.                                                                                   |
| **Template**        | `lib/templates/`       | A starting brief with its characters, art style, references and length. Applied before a project has a script.                                                                      |
| **Media**           | `lib/project/media.ts` | The project's own files. Uploads land there through `useMediaUpload`; Media panel versions land via `useAddDraftVersionsToMedia`. Removing one never touches the elements using it. |

## Sloppy

| Term             | Where                    | Means                                                                                                                                                                                                                                                                              |
| ---------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Sloppy**       | `app/components/sloppy/` | The agent in the editor's left panel.                                                                                                                                                                                                                                              |
| **Turn**         | `lib/api/agent-turn.ts`  | Sloppy's whole answer to a message, in one or more steps. Queued messages can join it between steps. Each step is one model response: the server streams its text and tool calls; the tools themselves run in the browser.                                                         |
| **Tool**         | `lib/agent/tools/`       | A `defineTool` the browser runs against the canvas, queue and stores. Its result goes back as the next request until the model answers in text.                                                                                                                                    |
| **Agent bridge** | `lib/agent/mcp/`         | Your own agent's MCP connection. It signs in through Supabase OAuth, and each tool call runs in your newest open project tab over a private Realtime channel, except the server tools in `lib/agent/mcp/server-tools/`, which run on the server so they work with no project open. |

The harness is client-side, so Sloppy works through the same canvas, queue and stores as the user, sees edits as they happen, and the client stays the one writer of the project. A new action is a new tool and new know-how is a new skill in `lib/agent/skills/`, not a new pipeline.

## Layout and render

| Term            | Where                    | Means                                                                                                                                                                                 |
| --------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Layout**      | `lib/render/`            | Resolves the canvas and results into a timeline: each visual held for the longer of its clip and speech, and transitions. The one length model, shared by preview, render and Sloppy. |
| **Captions**    | `lib/captions/`          | Word timings from a speech clip's own job, or a captions job for clips and library files without them, styled by the video settings.                                                  |
| **Composition** | `remotion/`              | One Remotion composition that draws the timeline as React.                                                                                                                            |
| **Player**      | `app/components/player/` | Plays the composition in the editor, so the preview is the export.                                                                                                                    |
| **Render**      | `/api/render`            | Remotion Lambdas render the same composition in parallel chunks to an MP4 in S3, or this machine renders it in local mode.                                                            |

## Models and keys

| Term             | Where                  | Means                                                                                                                                                                   |
| ---------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Model**        | `MODELS`, `models.ts`  | A `{ provider, model }` pair. An element stores its own when its type `ownsModel` (speech uses its voice's); defaults resolve element, then project, then account.      |
| **Effort**       | `effort`, `effort.ts`  | How hard Sloppy's text model thinks, one of the `efforts` it takes. A project setting, sent beside the model on each agent turn. Medium when the model doesn't take it. |
| **Provider**     | `lib/providers/`       | A server-side vendor adapter (Anthropic, OpenAI, fal.ai, Runware, ElevenLabs, Cartesia), shared by both route families.                                                 |
| **Hosted**       | `/api/v1`              | Models OpenSlop serves on its own keys.                                                                                                                                 |
| **BYOK**         | `/api/third-party`     | Models a user serves on their own key.                                                                                                                                  |
| **Gateway**      | `lib/gateway/`         | The HTTP client from a connector to a route family.                                                                                                                     |
| **Job**          | `jobs`                 | An asset route records a row and hands it to a Vercel Queue worker, which calls the provider and uploads to Blob. The client polls it; a reopened editor picks it up.   |
| **Provider key** | `provider_keys`, Vault | A user's key for a vendor. Read by the service role only for the request that uses it, never sent to a client.                                                          |
| **Logo**         | `lib/logos.ts`         | A brand's logo, ours or a third party's, shared by the app and the READMEs. One that would vanish on a dark background has a dark copy, `-white` for third parties.     |

`proxy.ts` refreshes the Supabase session; `withSession` guards the routes, and `withHostedBalance` also checks the balance on the hosted agent and asset routes.

## Onboarding

| Term            | Where                            | Means                                                                                                                                                                                                                                                              |
| --------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Onboarding**  | `app/components/onboarding/`     | Getting a new account set up, shown on the home page until it is finished or skipped. Its answers and `completedAt` live in the account's `user_metadata.onboarding`.                                                                                              |
| **Format type** | `lib/onboarding/format-types.ts` | What someone says they will make (micro-dramas, audiobooks...): a tile, a short description, and the media it needs.                                                                                                                                               |
| **Media need**  | `lib/onboarding/media-needs.ts`  | How much a format type needs a media type (one of the connector types: text, image, video, speech, music, sound): required (on, warns if switched off), recommended (on, can be switched off) or optional (off, can be switched on). Picks merge at the strongest. |
| **Setup**       | `SetupStep`                      | The model each needed media runs on with BYOK keys, saved as account defaults when onboarding finishes.                                                                                                                                                            |

## Data

Supabase Postgres with row-level security. Generated files live in Vercel Blob.

| Table                          | Holds                                              |
| ------------------------------ | -------------------------------------------------- |
| `projects`                     | The canvas (as OSML), project store and outcomes   |
| `canvas_versions`              | Autosaved history of those columns                 |
| `jobs`                         | Jobs, their status and what they cost              |
| `funds`                        | Money added to a balance that hosted jobs spend    |
| `provider_keys`                | One row per user and provider: vault id, last four |
| `conversations` and `messages` | One Sloppy conversation per project, and its turns |
| `element_history`              | Every version of an element: its inputs and result |
| `access_codes`                 | Private beta access codes                          |

## Adding things

- **Hosted model:** a row in its type's `openslop/models.ts`. The vendor whose table it is picked from serves it.
- **BYOK provider:** a provider catalog entry, a models map in the type's folder under `lib/connectors/` (`tts` for speech, `sfx` for sound, `stt` for captions, `llm` for text), and a vendor class per type with `validate()`.
- **Media type:** a row in `CONTENT_TYPES`, which makes it a connector type, then the connector, attributes row, provider, models map, name and asset route the compiler asks for.
- **Per-type generation behaviour:** a plugin in `lib/connectors/registry.ts`.
- **Sloppy tool:** a `defineTool` in `lib/agent/tools/`, added to the registry.
