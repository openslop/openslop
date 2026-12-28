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
    v1/              Hosted model routes
    third-party/     The same routes on the user's own key (BYOK)
    queues/          Vercel Queue worker that runs jobs
    mcp/             Your own agent's MCP endpoint
  components/        Editor UI: canvas, player, Sloppy, composer, settings, projects
components/ui/       The design system, see DESIGN.md
lib/
  agent/             Sloppy: tools, prompt, skills, and the MCP server for your own agent
  api/               Route plumbing: auth, asset routes, job queue, agent turn
  canvas/            Slate document model and OSML
  connectors/        Editor-facing client API per media type, models and plugins
  gateway/           HTTP clients to /api/v1 and /api/third-party
  generation/        Generation graph, staleness and queue
  project/           Project store, autosave, version history, media
  providers/         Server-side vendor adapters
  render/            Timeline layout, and the Lambda and local render backends
remotion/            The composition the player and the render share
supabase/            Local config and database migrations
```

## Canvas and generation

<p align="center">
  <img src="./docs/canvas-model-light.svg#gh-light-mode-only" alt="The canvas model: what block, node, element, scene, content and asset mean, and how they nest" width="100%">
  <img src="./docs/canvas-model-dark.svg#gh-dark-mode-only" alt="The canvas model: what block, node, element, scene, content and asset mean, and how they nest" width="100%">
</p>

The canvas is the project. Each term means one thing everywhere in the code:

| Term                      | Where                        | Means                                                                                                                                                           |
| ------------------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Canvas**                | `lib/canvas/`                | The Slate document, and the project itself. Sloppy and the user edit the same one.                                                                              |
| **OSML**                  | `osml-serializer.ts`         | OpenSlop Markup Language: the tag format the canvas saves as and the LLM writes, so a model's output streams straight onto the canvas.                          |
| **Block**                 | `CanvasBlock`                | A scene or an element. A scene is an ordered group of content.                                                                                                  |
| **Element**               | `CanvasElement`              | Prompt text plus attributes. Its type is declared once in `ELEMENT_TYPES`.                                                                                      |
| **Content**               | `ContentElement`             | An element inside a scene that plays on the timeline: speech, image, video, sound, music.                                                                       |
| **Asset**                 | `AssetElement`               | An element ahead of the scenes, named `asset_*`. Content uses it by reference, so a character looks and sounds the same everywhere.                             |
| **Named asset**           | `ASSET_KIND_SPECS`           | A character, location or prop: what a `{{Name}}` in a prompt names.                                                                                             |
| **Media draft**           | `asset_media_<type>`         | A Media panel prompt. It generates like the content type it drafts, outside the script.                                                                         |
| **Generation attributes** | `generationAttributes`       | What a model makes: model, duration, voice. A change makes the element stale.                                                                                   |
| **Layout attributes**     | `LAYOUT_ATTRIBUTE_KEYS`      | How a result plays: volume, loop, trim, motion. Shown as **Playback settings**. A change never makes the element itself stale.                                  |
| **Connector**             | `lib/connectors/`            | Turns an element into a generation request. Its type is a content type, or captions.                                                                            |
| **Plugin**                | `lib/connectors/registry.ts` | Per-type behaviour, such as a shot using its named assets' images. No special cases in the graph.                                                               |
| **Graph node**            | `GenerationNode`             | What the queue runs. An **element node** makes a version of its element; a **landing node** hands its result on, such as captions for a clip. Not a Slate node. |
| **Generation job**        | `GenerationJob`              | A graph node queued in the browser or generating on the server. A video job outlives the tab, and the next editor to open resumes it.                           |
| **Job element**           | `JobElement`                 | The element a job is for, with the inputs it was made from. The worker records a finished video's version on it; a repeat from the same inputs joins it.        |
| **Element job**           | `ElementJob`                 | An element's newest job not cancelled, as an opening editor finds it: running, recorded or failed. The queue resumes, commits or shows it.                      |
| **Outcome**               | `Outcome`                    | What the last generation left: nothing, a version, or an error. Saved with the project.                                                                         |
| **Version**               | `versions.ts`                | A result with the inputs it came from. Not a canvas version.                                                                                                    |
| **Stale**                 | `staleness.ts`               | A node with a result whose inputs changed, or with a dependency that was regenerated or needs generating.                                                       |
| **Pinned**                | `pinned` on a version        | A result the user supplied, such as an upload. It never goes stale.                                                                                             |

## Project

| Term                | Where                  | Means                                                                                                                                    |
| ------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **Project store**   | `lib/project/store.ts` | What is not on the canvas: title, settings, pinned models, media.                                                                        |
| **Script settings** | `ScriptSettings`       | Language, length, format and template, read by Sloppy.                                                                                   |
| **Format**          | `video-format.ts`      | Who speaks: cinematic (characters on screen), faceless (voices over pictures and video, including explainers) or audiobook (no visuals). |
| **Video settings**  | `VideoSettings`        | How the video is laid out. Only the aspect ratio affects generation.                                                                     |
| **YOLO mode**       | `yoloMode`             | Sloppy or your own agent may generate without being asked.                                                                               |
| **Template**        | `lib/templates/`       | A starting brief with its characters, art style, references and length. Applied before a project has a script.                           |

## Sloppy

| Term             | Where                   | Means                                                                                                                                 |
| ---------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **Turn**         | `lib/api/agent-turn.ts` | Sloppy's whole answer to a message, in one or more steps. Each step is one model response.                                            |
| **Tool**         | `lib/agent/tools/`      | An action the browser runs against the canvas, queue and stores. Its result goes back to the model as the next request.               |
| **Agent bridge** | `lib/agent/mcp/`        | Your own agent's MCP connection. Tool calls run in your newest open project tab, except the server tools, which need no project open. |

The harness is client-side, so Sloppy works through the same canvas, queue and stores as the user, sees edits as they happen, and the client stays the one writer of the project. A new action is a new tool and new know-how is a new skill in `lib/agent/skills/`, not a new pipeline.

## Layout and render

`lib/render/` resolves the canvas and results into a timeline, the one length model shared by the preview, the render and Sloppy. One Remotion composition draws it, so the preview is the export.

## Models and keys

| Term             | Where                  | Means                                                                                                                                                             |
| ---------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Model**        | `models.ts`            | A `{ provider, model }` pair. Defaults resolve element, then project, then account.                                                                               |
| **Provider**     | `lib/providers/`       | A server-side vendor adapter, shared by both route families.                                                                                                      |
| **Hosted**       | `/api/v1`              | Models OpenSlop serves on its own keys.                                                                                                                           |
| **BYOK**         | `/api/third-party`     | Models a user serves on their own key.                                                                                                                            |
| **Gateway**      | `lib/gateway/`         | The HTTP client from a connector to a route family.                                                                                                               |
| **Job**          | `jobs`                 | A row an asset route hands to a Vercel Queue worker, which calls the provider and uploads the result to Blob. The client polls it; a reopened editor picks it up. |
| **Provider key** | `provider_keys`, Vault | A user's key for a vendor. Read by the service role only for the request that uses it, never sent to a client.                                                    |

`proxy.ts` refreshes the Supabase session; `withSession` guards the routes, and `withHostedBalance` also checks the balance on the hosted agent and asset routes.

## Onboarding

A **format type** is what someone says they will make, such as micro-dramas. Each has **media needs**: how much it needs each media type (required, recommended or optional). Answers live in the account's `user_metadata.onboarding`.

## Data

Supabase Postgres with row-level security. Generated files live in Vercel Blob.

| Table             | Holds                                              |
| ----------------- | -------------------------------------------------- |
| `projects`        | The canvas (as OSML), project store and outcomes   |
| `canvas_versions` | Autosaved history of those columns                 |
| `jobs`            | Jobs, their status and what they cost              |
| `funds`           | Money added to a balance that hosted jobs spend    |
| `element_history` | Every version of an element: its inputs and result |

## Adding things

- **Hosted model:** a row in its type's `openslop/models.ts`. The vendor whose table it is picked from serves it.
- **BYOK provider:** a provider catalog entry, a models map in the type's folder under `lib/connectors/` (`tts` for speech, `sfx` for sound, `stt` for captions, `llm` for text), and a vendor class per type with `validate()`.
- **Media type:** a row in `CONTENT_TYPES`, which makes it a connector type, then the connector, attributes row, provider, models map, name and asset route the compiler asks for.
- **Per-type generation behaviour:** a plugin in `lib/connectors/registry.ts`.
- **Sloppy tool:** a `defineTool` in `lib/agent/tools/`, added to the registry.
