<p align="center">
  <img src="../../assets/openslop-lockup-animated-light.svg#gh-light-mode-only" alt="OpenSlop" width="560">
  <img src="../../assets/openslop-lockup-animated-dark.svg#gh-dark-mode-only" alt="OpenSlop" width="560">
</p>

<p align="center"><b>El estudio de producción con IA de código abierto.</b><br>Chatea hasta tener terminados películas, series, audiolibros, videoclips, documentales, dramas y mucho más.</p>

<p align="center">
  <a href="https://openslop.ai"><img src="https://img.shields.io/badge/status-private%20beta-6b6bcf?style=flat" alt="Estado: beta privada"></a>
  <a href="local-mode.es.md"><img src="https://img.shields.io/badge/runs%20on-macOS%20%7C%20Windows%20%7C%20Linux-555555?style=flat" alt="Funciona en macOS, Windows y Linux"></a>
  <a href="https://github.com/openslop/openslop/actions/workflows/ci.yml?query=branch%3Amaster"><img src="https://github.com/openslop/openslop/actions/workflows/ci.yml/badge.svg?branch=master" alt="CI"></a>
  <a href="../../LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue?style=flat" alt="Licencia: Apache-2.0"></a>
  <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-16-black?style=flat&logo=next.js" alt="Next.js 16"></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=white" alt="React 19"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript&logoColor=white" alt="TypeScript 5"></a>
  <a href="https://supabase.com"><img src="https://img.shields.io/badge/Supabase-3ECF8E?style=flat&logo=supabase&logoColor=white" alt="Supabase"></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"></a>
  <a href="https://discord.gg/zeP5482ced"><img src="https://img.shields.io/badge/Discord-Join-5865F2?style=flat&logo=discord&logoColor=white" alt="Discord"></a>
</p>

<p align="center">
  <sub><a href="../../README.md">English</a> · <a href="README.zh-CN.md">中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a> · Español · <a href="README.fr.md">Français</a> · <a href="README.pt.md">Português</a></sub>
</p>

<p align="center">
  <a href="https://openslop.ai"><b>openslop.ai</b></a>
  &nbsp;·&nbsp;
  <a href="https://app.openslop.ai">app.openslop.ai</a>
</p>

<p align="center">
  <img src="../../assets/openslop-hero-light.svg#gh-light-mode-only" alt="OpenSlop - el estudio de producción con IA de código abierto" width="100%">
  <img src="../../assets/openslop-hero-dark.svg#gh-dark-mode-only" alt="OpenSlop - el estudio de producción con IA de código abierto" width="100%">
</p>

---

> **Beta privada.** Por ahora solo con invitación.
> [Apúntate a la lista de espera en openslop.ai](https://openslop.ai), o [usa el modo local](local-mode.es.md) para usarlo hoy en tu propio ordenador.

## Resumen

OpenSlop conecta todos tus modelos favoritos en un solo flujo de trabajo, sean del proveedor que sean y se ejecuten donde se ejecuten, para que hagas vídeos que se vean bien en minutos, sin saltar entre diez pestañas. Tú pones tus cuentas de IA, OpenSlop pone el flujo de trabajo. Eso es todo.

Corre en tu navegador, no hay nada que instalar. Código abierto, gratis para siempre. Hecho por ingenieros de Meta, Google, Stripe y Dropbox.

## Primeros pasos

Puedes usar OpenSlop de dos formas:

- **En línea** en [app.openslop.ai](https://app.openslop.ai). No hay nada que instalar. Por ahora es solo con invitación, así que [apúntate a la lista de espera](https://openslop.ai).
- **Modo local** en tu propio ordenador. [Sigue la guía de instalación →](local-mode.es.md)

¿Vas a tocar el código? Prepara un entorno de desarrollo con [CONTRIBUTING.md](../../CONTRIBUTING.md#setup).

## Funciones

<table>
<tr>
<td width="50%" valign="middle">

### Describe tu vídeo

Escribe una línea. Elige 16:9 o 9:16, un idioma, un modelo y una duración, o pega un guion que ya tengas. Hay siete plantillas por si necesitas un empujón.

[El compositor →](../../app/components/copilot/composer-copilot.tsx)

</td>
<td width="50%">
  <img src="../../assets/features/describe-dark.svg" alt="La caja de prompt recorre ideas de ejemplo, luego se escribe una línea y se envía" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Sloppy lo escribe contigo

El copiloto vive en el panel izquierdo. Lee el guion, esboza la historia, escribe las escenas y ajusta las tarjetas de vídeo al diálogo. Todo lo que hace aparece en el lienzo mientras miras.

[Cómo funciona un turno →](../../ARCHITECTURE.md#sloppy)

</td>
<td width="50%">
  <img src="../../assets/features/sloppy-dark.svg" alt="Sloppy piensa, lee, esboza, escribe un guion y las escenas aparecen en el lienzo" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Un storyboard, no una caja de prompt

Cada escena es una pila de tarjetas: voz, imagen, vídeo, sonido, música. Edita cualquier prompt, elige un modelo por tarjeta, arrastra para reordenar e inserta donde pases el ratón.

[El modelo de documento →](../../lib/canvas)

</td>
<td width="50%">
  <img src="../../assets/features/canvas-dark.svg" alt="Al pasar el ratón por una fila se abre el menú de inserción con los cinco tipos de elemento y aparece una tarjeta de Sound nueva" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Un clic lo genera todo

Generate all (generar todo) pone en cola cada elemento y corre primero las dependencias: la tarjeta de vídeo de la que una escena continúa antes de la escena misma, un avatar antes de la imagen en la que aparece. Cambia un prompt después y la tarjeta dice **Stale** (obsoleto) y por qué.

[El grafo de generación →](../../ARCHITECTURE.md#canvas-and-generation)

</td>
<td width="50%">
  <img src="../../assets/features/generate-dark.svg" alt="Generate all corre la cola, las vistas previas se rellenan y un prompt editado se marca como Stale con un motivo" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Reproductor y línea de tiempo

Mira el montaje mientras se rellena, con subtítulos palabra por palabra. Cinco pistas debajo: subtítulos, visuales, voz, efectos, música. Recorre la regla, salta por escena o cambia a la tira del storyboard.

[El reproductor →](../../app/components/player)

</td>
<td width="50%">
  <img src="../../assets/features/timeline-dark.svg" alt="El reproductor reproduce con subtítulos palabra por palabra mientras el cabezal recorre una línea de tiempo de cinco pistas" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Trae tus propias claves

Los modelos alojados vienen con tu cuenta. Pega una clave de Anthropic, OpenRouter, OpenAI, fal.ai, Runware, Cartesia o ElevenLabs y sus modelos aparecen en todos los selectores. Las claves viven en Supabase Vault y nunca llegan al navegador.

[Modelos y claves de proveedor →](../../ARCHITECTURE.md#models-and-keys)

</td>
<td width="50%">
  <img src="../../assets/features/providers-dark.svg" alt="Se pega y valida una clave de Cartesia, pasando de Unverified a Connected" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Úsalo en tu ordenador

Usa OpenSlop en tu propio Mac, Windows o Linux. Tus proyectos y vídeos se quedan contigo.

[Modo local →](local-mode.es.md)

</td>
<td width="50%">
  <img src="../../assets/features/local-dark.svg" alt="Un terminal ejecuta npm run local y OpenSlop se abre en localhost:3000 con proyectos guardados en este ordenador" width="100%">
</td>
</tr>
</table>

**También en la caja:**

- **[Subtítulos](../../app/components/canvas/panel/captions-panel.tsx)** — Cinco preajustes, más de 240 fuentes de Google Fonts, un largo de línea ajustable, y cada color, borde y posición es tuyo para cambiarlo.
- **[Exporta hasta 4K](../../app/components/player/export-button.tsx)** — Renderiza en Remotion Lambda en fragmentos paralelos y te entrega un MP4.
- **[Historial de versiones](../../app/components/canvas/panel/canvas-history-panel.tsx)** — Guarda automáticamente mientras trabajas, agrupado en puntos de control. Mira cualquier versión y restáurala.
- **[Personajes y estilo artístico](../../app/components/canvas/elements/asset-strip.tsx)** — Nombra un personaje una vez y cada imagen, línea de voz y avatar se mantiene coherente.
- **[Plantillas](../../lib/templates/templates.ts)** — POV Life, Sleep Story, True Crime y más. Cada una siembra un estilo, sus personajes y una duración.
- **[Mocks para desarrollo](../../.env.example)** — Deja sin definir la clave de un proveedor y sus llamadas devuelven resultados de prueba, así puedes construir sin pagar.

## Proveedores compatibles

Usa tus propias cuentas. ¿Quieres un proveedor que no está en la lista? [Abre un issue](https://github.com/openslop/openslop/issues/new/choose) y dinos cuál.

<img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Anthropic](https://www.anthropic.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cartesia.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/cartesia-white.svg#gh-dark-mode-only" />&nbsp;[Cartesia](https://cartesia.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/elevenlabs.svg" />&nbsp;[ElevenLabs](https://elevenlabs.io/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fal.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fal-white.svg#gh-dark-mode-only" />&nbsp;[fal.ai](https://fal.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openai.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openai-white.svg#gh-dark-mode-only" />&nbsp;[OpenAI](https://openai.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openrouter.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openrouter-white.svg#gh-dark-mode-only" />&nbsp;[OpenRouter](https://openrouter.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/runware.svg" />&nbsp;[Runware](https://runware.ai/)

## Agentes compatibles

No necesitas un agente para usar OpenSlop. Pero si quieres, puedes conectar el tuyo por MCP y crear vídeos con él gratis, en línea en [app.openslop.ai](https://app.openslop.ai) o [en tu propia computadora](local-mode.es.md). [Así se hace](../agents.md).

<img height="16" valign="middle" alt="" src="../../public/logos/amp.svg" />&nbsp;[Amp](https://ampcode.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/antigravity.svg" />&nbsp;[Antigravity CLI](https://antigravity.google/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openai.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openai-white.svg#gh-dark-mode-only" />&nbsp;[ChatGPT](https://chatgpt.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Claude Code](https://claude.com/product/claude-code) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Claude Desktop](https://claude.ai/download) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/codex.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/codex-white.svg#gh-dark-mode-only" />&nbsp;[Codex](https://openai.com/codex) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cursor.svg" />&nbsp;[Cursor](https://cursor.com/cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/devin.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/devin-white.svg#gh-dark-mode-only" />&nbsp;[Devin](https://devin.ai/cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/droid.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/droid-white.svg#gh-dark-mode-only" />&nbsp;[Droid](https://www.factory.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fx.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fx-white.svg#gh-dark-mode-only" />&nbsp;[fx](https://fx.sh/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/gemini.svg" />&nbsp;[Gemini CLI](https://github.com/google-gemini/gemini-cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/copilot.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/copilot-white.svg#gh-dark-mode-only" />&nbsp;[GitHub Copilot](https://github.com/features/copilot) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/grok.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/grok-white.svg#gh-dark-mode-only" />&nbsp;[Grok](https://x.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/hermes.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/hermes-white.svg#gh-dark-mode-only" />&nbsp;[Hermes](https://github.com/NousResearch/hermes-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kimi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/kimi-white.svg#gh-dark-mode-only" />&nbsp;[Kimi Code](https://www.kimi.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kiro.svg" />&nbsp;[Kiro](https://kiro.dev/cli/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/mastracode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/mastracode-white.svg#gh-dark-mode-only" />&nbsp;[Mastra Code](https://mastra.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vibe.svg" />&nbsp;[Mistral Vibe](https://mistral.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/muse.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/muse-white.svg#gh-dark-mode-only" />&nbsp;[Muse Code](https://developer.meta.com/ai/products/muse-code/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Oh My Pi](https://github.com/can1357/oh-my-pi) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/opencode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/opencode-white.svg#gh-dark-mode-only" />&nbsp;[OpenCode](https://opencode.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Pi](https://github.com/badlogic/pi-mono/tree/main/packages/coding-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vscode.svg" />&nbsp;[VS Code](https://code.visualstudio.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/windsurf.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/windsurf-white.svg#gh-dark-mode-only" />&nbsp;[Windsurf](https://windsurf.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/zed.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/zed-white.svg#gh-dark-mode-only" />&nbsp;[Zed](https://zed.dev/)

## Tecnologías

| Capa           | Tecnología                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------------ |
| Framework      | [Next.js 16](https://nextjs.org) (App Router)                                                                |
| Lenguaje       | [TypeScript 5](https://www.typescriptlang.org)                                                               |
| UI             | [React 19](https://react.dev), [Tailwind CSS 4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) |
| Auth + BD      | [Supabase](https://supabase.com) (Auth, Postgres, RLS)                                                       |
| Vídeo          | [Remotion 4](https://remotion.dev) (composición, renderizado, reproductor)                                   |
| Almacenamiento | [Vercel Blob](https://vercel.com/docs/storage/vercel-blob) (almacenamiento de los recursos generados)        |

## Estructura del proyecto

Cómo está organizado el código y cómo encajan sus capas: [`ARCHITECTURE.md`](../../ARCHITECTURE.md#project-structure).

## Scripts

| Comando                   | Qué hace                                                 |
| ------------------------- | -------------------------------------------------------- |
| `npm run dev`             | Arranca el servidor de desarrollo                        |
| `npm run local`           | Usa el modo local                                        |
| `npm run build`           | Build de producción                                      |
| `npm run lint`            | ESLint                                                   |
| `npm run format:check`    | Comprobación de Prettier                                 |
| `npm run typecheck`       | Comprobación de TypeScript                               |
| `npm run knip`            | Comprobación de código muerto                            |
| `npm run test:run`        | Corre los tests una vez (Vitest)                         |
| `npm run test:e2e`        | Pruebas de humo (Playwright)                             |
| `npm run db:push`         | Sube las migraciones a tu proyecto de Supabase vinculado |
| `npm run remotion:studio` | Abre Remotion Studio                                     |

<details>
<summary><strong>Preguntas frecuentes</strong></summary>
<br />

<details>
<summary>¿OpenSlop es gratis?</summary>
<br />

Sí. Es de código abierto con la [licencia Apache 2.0](../../LICENSE). En línea, los modelos alojados vienen con tu cuenta. En modo local, usas tus propias claves de IA.

</details>

<details>
<summary>¿Necesito una invitación?</summary>
<br />

Solo para la app en línea. El [modo local](local-mode.es.md) funciona hoy en tu propio Mac, Windows o Linux.

</details>

<details>
<summary>¿Qué modelos de IA puedo usar?</summary>
<br />

Imágenes de Runware, vídeo de Runware y fal.ai, voces de Cartesia, música y efectos de sonido de ElevenLabs, y Claude de Anthropic, GPT de OpenAI, o Claude, GPT, Gemini y más a través de OpenRouter para escribir. Eliges el modelo de cada tarjeta.

</details>

<details>
<summary>¿Puedo usar un guion que ya tengo?</summary>
<br />

Sí. Pégalo en el cuadro de texto en lugar de una idea de una línea.

</details>

<details>
<summary>¿Dónde se guardan mis proyectos y vídeos?</summary>
<br />

En línea, en la nube con tu cuenta. En modo local, en tu computadora, y solo tus peticiones a los servicios de IA salen a internet.

</details>

<details>
<summary>¿Cómo obtengo el vídeo terminado?</summary>
<br />

Haz clic en **Export** para un MP4 de hasta 4K. Se renderiza en la nube en línea, o en tu computadora en modo local.

</details>

<details>
<summary>¿Y si cambio un prompt después de generar?</summary>
<br />

La tarjeta dice **Stale** y por qué, así sabes qué volver a generar.

</details>

<details>
<summary>¿Dónde consigo ayuda?</summary>
<br />

Pregunta en [Discord](https://discord.gg/zeP5482ced) o escribe a [hi@openslop.ai](mailto:hi@openslop.ai).

</details>

</details>

## Contribuir

Las contribuciones son bienvenidas. Mira [`CONTRIBUTING.md`](../../CONTRIBUTING.md) para la instalación, la secuencia de comprobaciones y lo que buscamos en un PR.

## Comunidad

<p align="center">
  <a href="https://discord.gg/zeP5482ced"><img src="https://img.shields.io/badge/Discord-Join%20the%20community-5865F2?style=flat&logo=discord&logoColor=white" alt="Únete a nuestra comunidad de Discord"></a>
</p>

¿Preguntas, ideas o solo quieres pasar el rato? [Únete a nuestro Discord](https://discord.gg/zeP5482ced) o [escríbenos](mailto:hi@openslop.ai).

Se espera que todos en la comunidad sigan nuestro [Código de conducta](../../CODE_OF_CONDUCT.md). Para reportar un problema, escribe a [hi@openslop.ai](mailto:hi@openslop.ai).

<a href="https://github.com/openslop/openslop/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=openslop/openslop" alt="Colaboradores de OpenSlop">
</a>

## Historial de estrellas

<p align="center">
  <a href="https://api.star-history.com/svg?repos=openslop/openslop&type=Date#gh-light-mode-only"><img src="https://api.star-history.com/svg?repos=openslop/openslop&type=Date#gh-light-mode-only" alt="Gráfico del historial de estrellas de GitHub para openslop/openslop" width="880"></a>
  <a href="https://api.star-history.com/svg?repos=openslop/openslop&type=Date&theme=dark#gh-dark-mode-only"><img src="https://api.star-history.com/svg?repos=openslop/openslop&type=Date&theme=dark#gh-dark-mode-only" alt="Gráfico del historial de estrellas de GitHub para openslop/openslop" width="880"></a>
</p>

## Licencia

Licenciado bajo la [Licencia Apache 2.0](../../LICENSE).
