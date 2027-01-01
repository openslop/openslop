<p align="center">
  <sub><a href="../local-mode.md">English</a> · 中文 · <a href="local-mode.ja.md">日本語</a> · <a href="local-mode.ko.md">한국어</a> · <a href="local-mode.es.md">Español</a> · <a href="local-mode.fr.md">Français</a> · <a href="local-mode.pt.md">Português</a></sub>
</p>

# 本地模式

<p>
  <img src="https://img.shields.io/badge/macOS-Apple%20silicon%20%7C%20Intel-000000?style=for-the-badge&logo=apple&logoColor=white" alt="macOS: Apple silicon, Intel">
  <img src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?style=for-the-badge&logo=data:image/svg%2bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTAgMy40IDkuOCAydjkuNkgwek0xMSAxLjkgMjQgMHYxMS42SDExek0wIDEyLjRoOS44VjIyTDAgMjAuNnpNMTEgMTIuNGgxM1YyNGwtMTMtMS45eiIvPjwvc3ZnPg==" alt="Windows 10, 11">
  <img src="https://img.shields.io/badge/Linux-x64%20%7C%20arm64-FCC624?style=for-the-badge&logo=linux&logoColor=black" alt="Linux: x64, arm64">
</p>

你的项目和视频都留在你的电脑上。只有发给 AI 服务的请求会上网。

<p align="center">
  <img src="../../assets/features/local-dark.svg" alt="终端运行 npm create openslop -y，随后 OpenSlop 在 localhost:3000 打开，显示保存在这台电脑上的项目" width="100%">
</p>

## 设置

<table>
<tr>
<td width="50%" valign="middle">

### 1. 安装 Node.js

**[下载 Node.js](https://nodejs.org/en/download)**

点击绿色的 **Windows Installer** 或 **macOS Installer** 按钮。打开下载的文件。一直点 **Next** 或 **继续**，直到装好。

**Linux：** 运行该页面顶部的命令。

</td>
<td width="50%">
  <img src="../../assets/features/local-step-node-light.svg#gh-light-mode-only" alt="在 nodejs.org 点击 Windows Installer，运行安装程序，装好 Node.js" width="100%">
  <img src="../../assets/features/local-step-node-dark.svg#gh-dark-mode-only" alt="在 nodejs.org 点击 Windows Installer，运行安装程序，装好 Node.js" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 2. Windows 或 Intel Mac？安装 Docker Desktop

**Linux，或 M1 及更新芯片的 Mac？直接跳到第 3 步。**

**[下载 Docker Desktop](https://www.docker.com/products/docker-desktop/)**

安装。打开。一直开着。

<sub>不确定是哪种 Mac？苹果菜单 > **关于本机**。如果写着 **Intel**，就需要 Docker Desktop。</sub>

</td>
<td width="50%">
  <img src="../../assets/features/local-step-docker-light.svg#gh-light-mode-only" alt="在 docker.com 选择 Windows 版下载，Docker Desktop 打开并显示引擎正在运行" width="100%">
  <img src="../../assets/features/local-step-docker-dark.svg#gh-dark-mode-only" alt="在 docker.com 选择 Windows 版下载，Docker Desktop 打开并显示引擎正在运行" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 3. 打开终端

**Windows：** 按 <kbd>⊞ Windows</kbd>，输入 `cmd`，按 <kbd>Enter</kbd>。

**Mac：** 按 <kbd>⌘ Cmd</kbd>+<kbd>空格</kbd>，输入 `terminal`，按 <kbd>Enter</kbd>。

**Linux：** 打开你的终端应用。

</td>
<td width="50%">
  <img src="../../assets/features/local-step-terminal-light.svg#gh-light-mode-only" alt="Windows：按 Windows 键，输入 cmd，按 Enter。Mac：按 Command 和空格，输入 terminal，按 Enter" width="100%">
  <img src="../../assets/features/local-step-terminal-dark.svg#gh-dark-mode-only" alt="Windows：按 Windows 键，输入 cmd，按 Enter。Mac：按 Command 和空格，输入 terminal，按 Enter" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 4. 粘贴这一行，按 Enter

```bash
npm create openslop -y
```

等几分钟。OpenSlop 会在浏览器中打开。

</td>
<td width="50%">
  <img src="../../assets/features/local-step-start-light.svg#gh-light-mode-only" alt="在终端输入 npm create openslop -y，随后 OpenSlop 在浏览器中打开，并且已经登录" width="100%">
  <img src="../../assets/features/local-step-start-dark.svg#gh-dark-mode-only" alt="在终端输入 npm create openslop -y，随后 OpenSlop 在浏览器中打开，并且已经登录" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 5. 添加你的 AI 密钥

点击个人头像，然后点 **Settings** > **Add providers**，用你的密钥连接一个提供商。需要哪些密钥取决于你要做什么：

- **全部功能**：全部 7 类（Text、Speech、Images、Videos、Music、Sound 和 Captions）。
- **不露脸的配音视频**：Text、Speech 和 Images。
- **电影感视频**：Text、Videos 和 Music。

</td>
<td width="50%">
  <img src="../../assets/features/local-step-keys-light.svg#gh-light-mode-only" alt="从个人菜单打开 Settings，在 Add providers 中选择提供商，粘贴并连接 Anthropic 密钥" width="100%">
  <img src="../../assets/features/local-step-keys-dark.svg#gh-dark-mode-only" alt="从个人菜单打开 Settings，在 Add providers 中选择提供商，粘贴并连接 Anthropic 密钥" width="100%">
</td>
</tr>
</table>

## 下次使用

**再做一遍第 3、4 步。** 如果你装了 Docker Desktop，先打开它。你的项目和密钥都还在。

要停止 OpenSlop，在终端里按 <kbd>Ctrl</kbd>+<kbd>C</kbd>。

<sub>以前是用 ZIP 安装的？继续在那个文件夹里运行 `npm run local`。</sub>

## 支持的提供商

在第 5 步用你自己的密钥连接其中任意一个。

<img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Anthropic](https://www.anthropic.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cartesia.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/cartesia-white.svg#gh-dark-mode-only" />&nbsp;[Cartesia](https://cartesia.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/elevenlabs.svg" />&nbsp;[ElevenLabs](https://elevenlabs.io/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fal.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fal-white.svg#gh-dark-mode-only" />&nbsp;[fal.ai](https://fal.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openai.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openai-white.svg#gh-dark-mode-only" />&nbsp;[OpenAI](https://openai.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/runware.svg" />&nbsp;[Runware](https://runware.ai/)

## 支持的智能体

用你自己的编程智能体在你电脑上的 OpenSlop 里免费做视频：把 `http://localhost:3000/api/mcp` 添加为 MCP 服务器。[如何连接](../agents.md)

<img height="16" valign="middle" alt="" src="../../public/logos/amp.svg" />&nbsp;[Amp](https://ampcode.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/antigravity.svg" />&nbsp;[Antigravity CLI](https://antigravity.google/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Claude Code](https://claude.com/product/claude-code) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/codex.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/codex-white.svg#gh-dark-mode-only" />&nbsp;[Codex](https://openai.com/codex) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cursor.svg" />&nbsp;[Cursor](https://cursor.com/cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/droid.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/droid-white.svg#gh-dark-mode-only" />&nbsp;[Droid](https://www.factory.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fx.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fx-white.svg#gh-dark-mode-only" />&nbsp;[fx](https://fx.sh/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/gemini.svg" />&nbsp;[Gemini CLI](https://github.com/google-gemini/gemini-cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/copilot.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/copilot-white.svg#gh-dark-mode-only" />&nbsp;[GitHub Copilot](https://github.com/features/copilot) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/grok.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/grok-white.svg#gh-dark-mode-only" />&nbsp;[Grok](https://x.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/hermes.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/hermes-white.svg#gh-dark-mode-only" />&nbsp;[Hermes](https://github.com/NousResearch/hermes-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kimi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/kimi-white.svg#gh-dark-mode-only" />&nbsp;[Kimi Code](https://www.kimi.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kiro.svg" />&nbsp;[Kiro](https://kiro.dev/cli/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/mastracode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/mastracode-white.svg#gh-dark-mode-only" />&nbsp;[Mastra Code](https://mastra.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vibe.svg" />&nbsp;[Mistral Vibe](https://mistral.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/muse.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/muse-white.svg#gh-dark-mode-only" />&nbsp;[Muse Code](https://developer.meta.com/ai/products/muse-code/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Oh My Pi](https://github.com/can1357/oh-my-pi) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/opencode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/opencode-white.svg#gh-dark-mode-only" />&nbsp;[OpenCode](https://opencode.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Pi](https://github.com/badlogic/pi-mono/tree/main/packages/coding-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vscode.svg" />&nbsp;[VS Code](https://code.visualstudio.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/windsurf.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/windsurf-white.svg#gh-dark-mode-only" />&nbsp;[Windsurf](https://windsurf.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/zed.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/zed-white.svg#gh-dark-mode-only" />&nbsp;[Zed](https://zed.dev/)

## 本地模式与在线版

|            | 本地模式                             | 在线版 [app.openslop.ai](https://app.openslop.ai) |
| ---------- | ------------------------------------ | ------------------------------------------------- |
| 谁能用     | 任何人，今天就能用                   | 仅限邀请，[加入等候名单](https://openslop.ai)     |
| 安装       | Node.js，部分电脑还要 Docker Desktop | 无需安装                                          |
| 登录       | 自动登录，单个用户                   | 你的账号                                          |
| 项目和媒体 | 在你的电脑上                         | 在云端                                            |
| AI 模型    | 你自己的密钥                         | 自带的托管模型，加上你自己的密钥                  |
| 导出视频   | 在你的电脑上渲染                     | 在云端渲染                                        |

## 遇到问题

| 终端显示                                                   | 这样做                                                               |
| ---------------------------------------------------------- | -------------------------------------------------------------------- |
| `OpenSlop needs Node.js 22 or newer`，或找不到 `npm`       | 重做第 1 步，再打开新终端，运行同一条命令                            |
| `` `npx supabase start …` failed `` (Windows 或 Intel Mac) | 打开 Docker Desktop，等引擎运行起来，再运行同一条命令                |
| 其他情况                                                   | 到 [Discord](https://discord.gg/zeP5482ced) 提问，附上终端输出的内容 |

<details>
<summary>会下载什么</summary>

第一次运行 `npm create openslop -y` 会下载：

- **OpenSlop**：应用本身，放在用户文件夹里新建的 `openslop` 文件夹中。
- **Supabase**：数据库和文件存储，保存在 `~/.supabase/cache`。在 Windows 和 Intel Mac 上，则保存在 Docker Desktop 里。
- **Chrome Headless Shell**：把你的项目做成视频文件，保存在 `openslop/node_modules/.remotion`。

</details>

> 要为 OpenSlop 写代码？想改用托管服务开发，请看[用 Supabase 项目开发](../../CONTRIBUTING.md#develop-against-a-supabase-project)。
