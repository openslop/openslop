<p align="center">
  <sub><a href="../local-mode.md">English</a> · <a href="local-mode.zh-CN.md">中文</a> · <a href="local-mode.ja.md">日本語</a> · <a href="local-mode.ko.md">한국어</a> · Español · <a href="local-mode.fr.md">Français</a> · <a href="local-mode.pt.md">Português</a></sub>
</p>

# Modo local

<p>
  <img src="https://img.shields.io/badge/macOS-Apple%20silicon%20%7C%20Intel-000000?style=for-the-badge&logo=apple&logoColor=white" alt="macOS: Apple silicon, Intel">
  <img src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?style=for-the-badge&logo=data:image/svg%2bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTAgMy40IDkuOCAydjkuNkgwek0xMSAxLjkgMjQgMHYxMS42SDExek0wIDEyLjRoOS44VjIyTDAgMjAuNnpNMTEgMTIuNGgxM1YyNGwtMTMtMS45eiIvPjwvc3ZnPg==" alt="Windows 10, 11">
  <img src="https://img.shields.io/badge/Linux-x64%20%7C%20arm64-FCC624?style=for-the-badge&logo=linux&logoColor=black" alt="Linux: x64, arm64">
</p>

Tus proyectos y vídeos se quedan en tu ordenador. Solo tus peticiones a los servicios de IA salen a internet.

<p align="center">
  <img src="../../assets/features/local-dark.svg" alt="Un terminal ejecuta npm create openslop -y y OpenSlop se abre en localhost:3000 con proyectos guardados en este ordenador" width="100%">
</p>

## Instalación

<table>
<tr>
<td width="50%" valign="middle">

### 1. Instala Node.js

**[Descargar Node.js](https://nodejs.org/en/download)**

Haz clic en el botón verde **Windows Installer** o **macOS Installer**. Abre el archivo. Pulsa **Next** o **Continuar** hasta que termine.

**Linux:** ejecuta los comandos que aparecen arriba en esa página.

</td>
<td width="50%">
  <img src="../../assets/features/local-step-node-light.svg#gh-light-mode-only" alt="En nodejs.org se pulsa Windows Installer, el instalador se ejecuta y Node.js queda instalado" width="100%">
  <img src="../../assets/features/local-step-node-dark.svg#gh-dark-mode-only" alt="En nodejs.org se pulsa Windows Installer, el instalador se ejecuta y Node.js queda instalado" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 2. ¿Windows o Mac con Intel? Instala Docker Desktop

**¿Linux, o un Mac con chip M1 o más nuevo? Salta al paso 3.**

**[Descargar Docker Desktop](https://www.docker.com/products/docker-desktop/)**

Instálalo. Ábrelo. Déjalo abierto.

<sub>¿No sabes qué Mac tienes? Menú Apple > **Acerca de este Mac**. Si pone **Intel**, necesitas Docker Desktop.</sub>

</td>
<td width="50%">
  <img src="../../assets/features/local-step-docker-light.svg#gh-light-mode-only" alt="En docker.com se elige la descarga para Windows y Docker Desktop se abre con el motor en marcha" width="100%">
  <img src="../../assets/features/local-step-docker-dark.svg#gh-dark-mode-only" alt="En docker.com se elige la descarga para Windows y Docker Desktop se abre con el motor en marcha" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 3. Abre un terminal

**Windows:** pulsa <kbd>⊞ Windows</kbd>, escribe `cmd` y pulsa <kbd>Enter</kbd>.

**Mac:** pulsa <kbd>⌘ Cmd</kbd>+<kbd>Espacio</kbd>, escribe `terminal` y pulsa <kbd>Enter</kbd>.

**Linux:** abre tu app de terminal.

</td>
<td width="50%">
  <img src="../../assets/features/local-step-terminal-light.svg#gh-light-mode-only" alt="En Windows, pulsa la tecla Windows, escribe cmd y pulsa Enter. En Mac, pulsa Comando y Espacio, escribe terminal y pulsa Enter" width="100%">
  <img src="../../assets/features/local-step-terminal-dark.svg#gh-dark-mode-only" alt="En Windows, pulsa la tecla Windows, escribe cmd y pulsa Enter. En Mac, pulsa Comando y Espacio, escribe terminal y pulsa Enter" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 4. Pega esto y pulsa Enter

```bash
npm create openslop -y
```

Espera unos minutos. OpenSlop se abre en tu navegador.

</td>
<td width="50%">
  <img src="../../assets/features/local-step-start-light.svg#gh-light-mode-only" alt="Se ejecuta npm create openslop -y en un terminal y OpenSlop se abre en el navegador con la sesión ya iniciada" width="100%">
  <img src="../../assets/features/local-step-start-dark.svg#gh-dark-mode-only" alt="Se ejecuta npm create openslop -y en un terminal y OpenSlop se abre en el navegador con la sesión ya iniciada" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 5. Añade tus claves de IA

Haz clic en tu icono de perfil, luego en **Settings** > **Add providers**, y conecta un proveedor con tu clave. Las claves que necesitas dependen de lo que hagas:

- **Todo:** los 7 tipos: Text, Speech, Images, Videos, Music, Sound y Captions.
- **Vídeos con voz en off sin cara:** Text, Speech e Images.
- **Vídeos cinematográficos:** Text, Videos y Music.

</td>
<td width="50%">
  <img src="../../assets/features/local-step-keys-light.svg#gh-light-mode-only" alt="El menú de perfil abre Settings, Add providers muestra los proveedores y se pega y conecta una clave de Anthropic" width="100%">
  <img src="../../assets/features/local-step-keys-dark.svg#gh-dark-mode-only" alt="El menú de perfil abre Settings, Add providers muestra los proveedores y se pega y conecta una clave de Anthropic" width="100%">
</td>
</tr>
</table>

## La próxima vez

**Repite los pasos 3 y 4.** Si necesitaste Docker Desktop, ábrelo primero. Tus proyectos y claves siguen ahí.

Para parar OpenSlop, pulsa <kbd>Ctrl</kbd>+<kbd>C</kbd> en el terminal.

<sub>¿Instalaste OpenSlop con el ZIP? Sigue usando `npm run local` en esa carpeta.</sub>

## Proveedores compatibles

Conecta cualquiera de ellos con tu propia clave en el paso 5.

<img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Anthropic](https://www.anthropic.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cartesia.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/cartesia-white.svg#gh-dark-mode-only" />&nbsp;[Cartesia](https://cartesia.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/elevenlabs.svg" />&nbsp;[ElevenLabs](https://elevenlabs.io/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fal.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fal-white.svg#gh-dark-mode-only" />&nbsp;[fal.ai](https://fal.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openai.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openai-white.svg#gh-dark-mode-only" />&nbsp;[OpenAI](https://openai.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/runware.svg" />&nbsp;[Runware](https://runware.ai/)

## Agentes compatibles

Usa tu propio agente de programación para crear vídeos en OpenSlop gratis, en tu propia computadora: agrega `http://localhost:3000/api/mcp` como servidor MCP. [Cómo conectarlo](../agents.md).

<img height="16" valign="middle" alt="" src="../../public/logos/amp.svg" />&nbsp;[Amp](https://ampcode.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/antigravity.svg" />&nbsp;[Antigravity CLI](https://antigravity.google/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Claude Code](https://claude.com/product/claude-code) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/codex.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/codex-white.svg#gh-dark-mode-only" />&nbsp;[Codex](https://openai.com/codex) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cursor.svg" />&nbsp;[Cursor](https://cursor.com/cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/droid.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/droid-white.svg#gh-dark-mode-only" />&nbsp;[Droid](https://www.factory.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fx.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fx-white.svg#gh-dark-mode-only" />&nbsp;[fx](https://fx.sh/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/gemini.svg" />&nbsp;[Gemini CLI](https://github.com/google-gemini/gemini-cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/copilot.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/copilot-white.svg#gh-dark-mode-only" />&nbsp;[GitHub Copilot](https://github.com/features/copilot) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/grok.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/grok-white.svg#gh-dark-mode-only" />&nbsp;[Grok](https://x.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/hermes.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/hermes-white.svg#gh-dark-mode-only" />&nbsp;[Hermes](https://github.com/NousResearch/hermes-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kimi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/kimi-white.svg#gh-dark-mode-only" />&nbsp;[Kimi Code](https://www.kimi.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kiro.svg" />&nbsp;[Kiro](https://kiro.dev/cli/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/mastracode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/mastracode-white.svg#gh-dark-mode-only" />&nbsp;[Mastra Code](https://mastra.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vibe.svg" />&nbsp;[Mistral Vibe](https://mistral.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/muse.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/muse-white.svg#gh-dark-mode-only" />&nbsp;[Muse Code](https://developer.meta.com/ai/products/muse-code/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Oh My Pi](https://github.com/can1357/oh-my-pi) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/opencode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/opencode-white.svg#gh-dark-mode-only" />&nbsp;[OpenCode](https://opencode.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Pi](https://github.com/badlogic/pi-mono/tree/main/packages/coding-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vscode.svg" />&nbsp;[VS Code](https://code.visualstudio.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/windsurf.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/windsurf-white.svg#gh-dark-mode-only" />&nbsp;[Windsurf](https://windsurf.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/zed.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/zed-white.svg#gh-dark-mode-only" />&nbsp;[Zed](https://zed.dev/)

## Modo local frente a en línea

|                    | Modo local                                       | En línea en [app.openslop.ai](https://app.openslop.ai)                    |
| ------------------ | ------------------------------------------------ | ------------------------------------------------------------------------- |
| Quién puede usarlo | Cualquiera, hoy                                  | Solo con invitación, [apúntate a la lista de espera](https://openslop.ai) |
| Instalación        | Node.js, y Docker Desktop en algunos ordenadores | Nada                                                                      |
| Inicio de sesión   | Automático, un solo usuario                      | Tu cuenta                                                                 |
| Proyectos y medios | En tu ordenador                                  | En la nube                                                                |
| Modelos de IA      | Tus propias claves                               | Modelos incluidos, más tus propias claves                                 |
| Exportar vídeo     | Se renderiza en tu ordenador                     | Se renderiza en la nube                                                   |

## Si algo falla

| El terminal dice                                              | Haz esto                                                                                       |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `OpenSlop needs Node.js 22 or newer`, o no encuentra `npm`    | Repite el paso 1. Luego abre un terminal nuevo y vuelve a ejecutar el mismo comando            |
| `` `npx supabase start …` failed `` (Windows o Mac con Intel) | Abre Docker Desktop, espera a que el motor esté en marcha y vuelve a ejecutar el mismo comando |
| Cualquier otra cosa                                           | Pregunta en [Discord](https://discord.gg/zeP5482ced) con lo que muestra el terminal            |

<details>
<summary>Qué se descarga</summary>

La primera vez, `npm create openslop -y` descarga:

- **OpenSlop**: la app, en una carpeta nueva `openslop` dentro de tu carpeta de usuario.
- **Supabase**: la base de datos y el almacenamiento de archivos, guardados en `~/.supabase/cache`. En Windows y en Mac con Intel, se guarda dentro de Docker Desktop.
- **Chrome Headless Shell**: convierte tu proyecto en un archivo de vídeo. Se guarda en `openslop/node_modules/.remotion`.

</details>

> ¿Vas a programar en OpenSlop? Para desarrollar con servicios alojados, mira [Desarrollar con un proyecto de Supabase](../../CONTRIBUTING.md#develop-against-a-supabase-project).
