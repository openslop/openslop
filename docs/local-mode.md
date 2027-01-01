<p align="center">
  <sub>English · <a href="readme/local-mode.zh-CN.md">中文</a> · <a href="readme/local-mode.ja.md">日本語</a> · <a href="readme/local-mode.ko.md">한국어</a> · <a href="readme/local-mode.es.md">Español</a> · <a href="readme/local-mode.fr.md">Français</a> · <a href="readme/local-mode.pt.md">Português</a></sub>
</p>

# Local mode

<p>
  <img src="https://img.shields.io/badge/macOS-Apple%20silicon%20%7C%20Intel-000000?style=for-the-badge&logo=apple&logoColor=white" alt="macOS: Apple silicon and Intel">
  <img src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?style=for-the-badge&logo=data:image/svg%2bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTAgMy40IDkuOCAydjkuNkgwek0xMSAxLjkgMjQgMHYxMS42SDExek0wIDEyLjRoOS44VjIyTDAgMjAuNnpNMTEgMTIuNGgxM1YyNGwtMTMtMS45eiIvPjwvc3ZnPg==" alt="Windows 10 and 11">
  <img src="https://img.shields.io/badge/Linux-x64%20%7C%20arm64-FCC624?style=for-the-badge&logo=linux&logoColor=black" alt="Linux: x64 and arm64">
</p>

Your projects and videos stay on your computer. Only your requests to AI services go online.

<p align="center">
  <img src="../assets/features/local-dark.svg" alt="A terminal runs npm create openslop -y, then OpenSlop opens at localhost:3000 with projects saved on this computer" width="100%">
</p>

## Set up

<table>
<tr>
<td width="50%" valign="middle">

### 1. Install Node.js

**[Download Node.js](https://nodejs.org/en/download)**

Click the green **Windows Installer** or **macOS Installer** button. Open the file. Click **Next** or **Continue** until it's done.

**Linux:** run the commands at the top of that page.

</td>
<td width="50%">
  <img src="../assets/features/local-step-node-light.svg#gh-light-mode-only" alt="On nodejs.org, the Windows Installer button is clicked, the installer runs, and Node.js is installed" width="100%">
  <img src="../assets/features/local-step-node-dark.svg#gh-dark-mode-only" alt="On nodejs.org, the Windows Installer button is clicked, the installer runs, and Node.js is installed" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 2. Windows or Intel Mac? Install Docker Desktop

**Linux, or a Mac with an M1 chip or newer? Skip to step 3.**

**[Download Docker Desktop](https://www.docker.com/products/docker-desktop/)**

Install it. Open it. Keep it open.

<sub>Not sure which Mac you have? Apple menu > **About This Mac**. If it says **Intel**, you need Docker Desktop.</sub>

</td>
<td width="50%">
  <img src="../assets/features/local-step-docker-light.svg#gh-light-mode-only" alt="On docker.com, the Windows download is picked from the menu, and Docker Desktop opens with its engine running" width="100%">
  <img src="../assets/features/local-step-docker-dark.svg#gh-dark-mode-only" alt="On docker.com, the Windows download is picked from the menu, and Docker Desktop opens with its engine running" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 3. Open a terminal

**Windows:** press <kbd>⊞ Windows</kbd>, type `cmd`, press <kbd>Enter</kbd>.

**Mac:** press <kbd>⌘ Cmd</kbd>+<kbd>Space</kbd>, type `terminal`, press <kbd>Enter</kbd>.

**Linux:** open your terminal app.

</td>
<td width="50%">
  <img src="../assets/features/local-step-terminal-light.svg#gh-light-mode-only" alt="On Windows, press the Windows key, type cmd and press Enter. On a Mac, press Command and Space, type terminal and press Enter" width="100%">
  <img src="../assets/features/local-step-terminal-dark.svg#gh-dark-mode-only" alt="On Windows, press the Windows key, type cmd and press Enter. On a Mac, press Command and Space, type terminal and press Enter" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 4. Paste this and press Enter

```bash
npm create openslop -y
```

Wait a few minutes. OpenSlop opens in your browser.

</td>
<td width="50%">
  <img src="../assets/features/local-step-start-light.svg#gh-light-mode-only" alt="npm create openslop -y is entered in a terminal, then OpenSlop opens in the browser, already signed in" width="100%">
  <img src="../assets/features/local-step-start-dark.svg#gh-dark-mode-only" alt="npm create openslop -y is entered in a terminal, then OpenSlop opens in the browser, already signed in" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 5. Add your AI keys

Click your profile icon, then **Settings** > **Add providers**, and connect a provider with your key. Which keys you need depends on what you make:

- **Everything:** all 7 types: Text, Speech, Images, Videos, Music, Sound and Captions.
- **Faceless voiceover videos:** Text, Speech and Images.
- **Cinematic videos:** Text, Videos and Music.

</td>
<td width="50%">
  <img src="../assets/features/local-step-keys-light.svg#gh-light-mode-only" alt="The profile menu opens Settings, Add providers lists the providers, and an Anthropic key is pasted and connected" width="100%">
  <img src="../assets/features/local-step-keys-dark.svg#gh-dark-mode-only" alt="The profile menu opens Settings, Add providers lists the providers, and an Anthropic key is pasted and connected" width="100%">
</td>
</tr>
</table>

## Next time

**Do steps 3 and 4 again.** If you needed Docker Desktop, open it first. Your projects and keys are still there.

To stop OpenSlop, press <kbd>Ctrl</kbd>+<kbd>C</kbd> in the terminal.

<sub>Set up OpenSlop from the ZIP before? Keep using `npm run local` in that folder.</sub>

## Supported providers

Connect any of these with your own key in step 5.

<img height="16" valign="middle" alt="" src="../public/logos/claude.svg" />&nbsp;[Anthropic](https://www.anthropic.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/cartesia.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../public/logos/cartesia-white.svg#gh-dark-mode-only" />&nbsp;[Cartesia](https://cartesia.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/elevenlabs.svg" />&nbsp;[ElevenLabs](https://elevenlabs.io/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/fal.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../public/logos/fal-white.svg#gh-dark-mode-only" />&nbsp;[fal.ai](https://fal.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/openai.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../public/logos/openai-white.svg#gh-dark-mode-only" />&nbsp;[OpenAI](https://openai.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/runware.svg" />&nbsp;[Runware](https://runware.ai/)

## Supported agents

Use your own coding agent to make videos in OpenSlop for free, right on your computer: add `http://localhost:3000/api/mcp` to it as an MCP server. [How to connect it](agents.md).

<img height="16" valign="middle" alt="" src="../public/logos/amp.svg" />&nbsp;[Amp](https://ampcode.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/antigravity.svg" />&nbsp;[Antigravity CLI](https://antigravity.google/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/claude.svg" />&nbsp;[Claude Code](https://claude.com/product/claude-code) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/codex.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../public/logos/codex-white.svg#gh-dark-mode-only" />&nbsp;[Codex](https://openai.com/codex) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/cursor.svg" />&nbsp;[Cursor](https://cursor.com/cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/droid.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../public/logos/droid-white.svg#gh-dark-mode-only" />&nbsp;[Droid](https://www.factory.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/fx.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../public/logos/fx-white.svg#gh-dark-mode-only" />&nbsp;[fx](https://fx.sh/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/gemini.svg" />&nbsp;[Gemini CLI](https://github.com/google-gemini/gemini-cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/copilot.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../public/logos/copilot-white.svg#gh-dark-mode-only" />&nbsp;[GitHub Copilot](https://github.com/features/copilot) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/grok.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../public/logos/grok-white.svg#gh-dark-mode-only" />&nbsp;[Grok](https://x.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/hermes.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../public/logos/hermes-white.svg#gh-dark-mode-only" />&nbsp;[Hermes](https://github.com/NousResearch/hermes-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/kimi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../public/logos/kimi-white.svg#gh-dark-mode-only" />&nbsp;[Kimi Code](https://www.kimi.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/kiro.svg" />&nbsp;[Kiro](https://kiro.dev/cli/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/mastracode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../public/logos/mastracode-white.svg#gh-dark-mode-only" />&nbsp;[Mastra Code](https://mastra.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/vibe.svg" />&nbsp;[Mistral Vibe](https://mistral.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/muse.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../public/logos/muse-white.svg#gh-dark-mode-only" />&nbsp;[Muse Code](https://developer.meta.com/ai/products/muse-code/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Oh My Pi](https://github.com/can1357/oh-my-pi) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/opencode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../public/logos/opencode-white.svg#gh-dark-mode-only" />&nbsp;[OpenCode](https://opencode.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Pi](https://github.com/badlogic/pi-mono/tree/main/packages/coding-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/vscode.svg" />&nbsp;[VS Code](https://code.visualstudio.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/windsurf.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../public/logos/windsurf-white.svg#gh-dark-mode-only" />&nbsp;[Windsurf](https://windsurf.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../public/logos/zed.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../public/logos/zed-white.svg#gh-dark-mode-only" />&nbsp;[Zed](https://zed.dev/)

## Local mode vs online

|                    | Local mode                                     | Online at [app.openslop.ai](https://app.openslop.ai)  |
| ------------------ | ---------------------------------------------- | ----------------------------------------------------- |
| Who can use it     | Anyone, today                                  | Invite-only, [join the waitlist](https://openslop.ai) |
| Install            | Node.js, plus Docker Desktop on some computers | Nothing                                               |
| Sign-in            | Automatic, one user                            | Your account                                          |
| Projects and media | On your computer                               | In the cloud                                          |
| AI models          | Your own keys                                  | Hosted models, plus your own keys                     |
| Exporting video    | Rendered on your computer                      | Rendered in the cloud                                 |

## If something goes wrong

| The terminal says                                            | Do this                                                                               |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `OpenSlop needs Node.js 22 or newer`, or it can't find `npm` | Do step 1 again. Then open a new terminal and run the same command again              |
| `` `npx supabase start …` failed `` (Windows or Intel Mac)   | Open Docker Desktop, wait until its engine is running, and run the same command again |
| Anything else                                                | Ask on [Discord](https://discord.gg/zeP5482ced) with what the terminal printed        |

<details>
<summary>What gets downloaded</summary>

The first time, `npm create openslop -y` downloads:

- **OpenSlop**: the app, in a new `openslop` folder inside your user folder.
- **Supabase**: the database and file storage, kept in `~/.supabase/cache`. On Windows and Intel Macs, it's stored inside Docker Desktop instead.
- **Chrome Headless Shell**: used for rendering your final videos. Kept in `openslop/node_modules/.remotion`.

</details>

> Writing code for OpenSlop? To develop against hosted services instead, see [Develop against a Supabase project](../CONTRIBUTING.md#develop-against-a-supabase-project).
