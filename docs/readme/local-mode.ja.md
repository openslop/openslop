<p align="center">
  <sub><a href="../local-mode.md">English</a> · <a href="local-mode.zh-CN.md">中文</a> · 日本語 · <a href="local-mode.ko.md">한국어</a> · <a href="local-mode.es.md">Español</a> · <a href="local-mode.fr.md">Français</a> · <a href="local-mode.pt.md">Português</a></sub>
</p>

# ローカルモード

<p>
  <img src="https://img.shields.io/badge/macOS-Apple%20silicon%20%7C%20Intel-000000?style=for-the-badge&logo=apple&logoColor=white" alt="macOS: Apple silicon, Intel">
  <img src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?style=for-the-badge&logo=data:image/svg%2bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTAgMy40IDkuOCAydjkuNkgwek0xMSAxLjkgMjQgMHYxMS42SDExek0wIDEyLjRoOS44VjIyTDAgMjAuNnpNMTEgMTIuNGgxM1YyNGwtMTMtMS45eiIvPjwvc3ZnPg==" alt="Windows 10, 11">
  <img src="https://img.shields.io/badge/Linux-x64%20%7C%20arm64-FCC624?style=for-the-badge&logo=linux&logoColor=black" alt="Linux: x64, arm64">
</p>

プロジェクトと動画はパソコンの中に残ります。インターネットに出るのは、AI サービスへのリクエストだけです。

<p align="center">
  <img src="../../assets/features/local-dark.svg" alt="ターミナルで npm create openslop -y を実行すると、OpenSlop が localhost:3000 で開き、このパソコンに保存されたプロジェクトが表示される" width="100%">
</p>

## セットアップ

<table>
<tr>
<td width="50%" valign="middle">

### 1. Node.js をインストール

**[Node.js をダウンロード](https://nodejs.org/en/download)**

緑の **Windows Installer** か **macOS Installer** ボタンをクリック。ファイルを開く。終わるまで **Next** か **続ける** をクリック。

**Linux：** そのページの上のほうにあるコマンドを実行。

</td>
<td width="50%">
  <img src="../../assets/features/local-step-node-light.svg#gh-light-mode-only" alt="nodejs.org で Windows Installer をクリックし、インストーラーを進めて Node.js をインストールする" width="100%">
  <img src="../../assets/features/local-step-node-dark.svg#gh-dark-mode-only" alt="nodejs.org で Windows Installer をクリックし、インストーラーを進めて Node.js をインストールする" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 2. Windows か Intel の Mac？Docker Desktop をインストール

**Linux、または M1 以降の Mac なら、手順 3 へ進んでください。**

**[Docker Desktop をダウンロード](https://www.docker.com/products/docker-desktop/)**

インストールする。開く。開いたままにする。

<sub>Mac の種類がわからないときは、Apple メニュー > **この Mac について**。**Intel** と書いてあれば、Docker Desktop が必要です。</sub>

</td>
<td width="50%">
  <img src="../../assets/features/local-step-docker-light.svg#gh-light-mode-only" alt="docker.com で Windows 用のダウンロードを選び、Docker Desktop がエンジン起動済みで開く" width="100%">
  <img src="../../assets/features/local-step-docker-dark.svg#gh-dark-mode-only" alt="docker.com で Windows 用のダウンロードを選び、Docker Desktop がエンジン起動済みで開く" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 3. ターミナルを開く

**Windows：** <kbd>⊞ Windows</kbd> を押し、`cmd` と入力して <kbd>Enter</kbd>。

**Mac：** <kbd>⌘ Cmd</kbd>+<kbd>Space</kbd> を押し、`terminal` と入力して <kbd>Enter</kbd>。

**Linux：** ターミナルアプリを開く。

</td>
<td width="50%">
  <img src="../../assets/features/local-step-terminal-light.svg#gh-light-mode-only" alt="Windows では Windows キーを押し、cmd と入力して Enter。Mac では Command と Space を押し、terminal と入力して Enter" width="100%">
  <img src="../../assets/features/local-step-terminal-dark.svg#gh-dark-mode-only" alt="Windows では Windows キーを押し、cmd と入力して Enter。Mac では Command と Space を押し、terminal と入力して Enter" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 4. これを貼り付けて Enter

```bash
npm create openslop -y
```

数分待ちます。OpenSlop がブラウザで開きます。

</td>
<td width="50%">
  <img src="../../assets/features/local-step-start-light.svg#gh-light-mode-only" alt="ターミナルで npm create openslop -y を実行すると、OpenSlop がサインイン済みでブラウザに開く" width="100%">
  <img src="../../assets/features/local-step-start-dark.svg#gh-dark-mode-only" alt="ターミナルで npm create openslop -y を実行すると、OpenSlop がサインイン済みでブラウザに開く" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 5. AI のキーを追加

プロフィールアイコンをクリックし、**Settings** > **Add providers** を開いて、自分のキーでプロバイダーを接続します。必要なキーは作るものによって変わります。

- **すべて使う**：7 種類すべて（Text、Speech、Images、Videos、Music、Sound、Captions）
- **顔出しなしのナレーション動画**：Text、Speech、Images
- **シネマティックな動画**：Text、Videos、Music

</td>
<td width="50%">
  <img src="../../assets/features/local-step-keys-light.svg#gh-light-mode-only" alt="プロフィールメニューから Settings を開き、Add providers でプロバイダーを選んで Anthropic のキーを貼り付けて接続する" width="100%">
  <img src="../../assets/features/local-step-keys-dark.svg#gh-dark-mode-only" alt="プロフィールメニューから Settings を開き、Add providers でプロバイダーを選んで Anthropic のキーを貼り付けて接続する" width="100%">
</td>
</tr>
</table>

## 次に使うとき

**手順 3 と 4 をもう一度。** Docker Desktop を入れた人は、先に開いておきます。プロジェクトもキーもそのまま残っています。

OpenSlop を止めるには、ターミナルで <kbd>Ctrl</kbd>+<kbd>C</kbd> を押します。

<sub>以前 ZIP で入れた人は、そのフォルダでこれまでどおり `npm run local` を使ってください。</sub>

## 対応プロバイダー

ステップ 5 で、自分のキーを使ってどれでも接続できます。

<img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Anthropic](https://www.anthropic.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cartesia.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/cartesia-white.svg#gh-dark-mode-only" />&nbsp;[Cartesia](https://cartesia.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/elevenlabs.svg" />&nbsp;[ElevenLabs](https://elevenlabs.io/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fal.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fal-white.svg#gh-dark-mode-only" />&nbsp;[fal.ai](https://fal.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openai.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openai-white.svg#gh-dark-mode-only" />&nbsp;[OpenAI](https://openai.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/runware.svg" />&nbsp;[Runware](https://runware.ai/)

## 対応エージェント

自分のコーディングエージェントで、このパソコンの OpenSlop の動画を無料で作れます。`http://localhost:3000/api/mcp` を MCP サーバーとして追加してください。[接続方法](../agents.md)

<img height="16" valign="middle" alt="" src="../../public/logos/amp.svg" />&nbsp;[Amp](https://ampcode.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/antigravity.svg" />&nbsp;[Antigravity CLI](https://antigravity.google/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Claude Code](https://claude.com/product/claude-code) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/codex.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/codex-white.svg#gh-dark-mode-only" />&nbsp;[Codex](https://openai.com/codex) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cursor.svg" />&nbsp;[Cursor](https://cursor.com/cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/droid.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/droid-white.svg#gh-dark-mode-only" />&nbsp;[Droid](https://www.factory.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fx.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fx-white.svg#gh-dark-mode-only" />&nbsp;[fx](https://fx.sh/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/gemini.svg" />&nbsp;[Gemini CLI](https://github.com/google-gemini/gemini-cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/copilot.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/copilot-white.svg#gh-dark-mode-only" />&nbsp;[GitHub Copilot](https://github.com/features/copilot) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/grok.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/grok-white.svg#gh-dark-mode-only" />&nbsp;[Grok](https://x.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/hermes.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/hermes-white.svg#gh-dark-mode-only" />&nbsp;[Hermes](https://github.com/NousResearch/hermes-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kimi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/kimi-white.svg#gh-dark-mode-only" />&nbsp;[Kimi Code](https://www.kimi.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kiro.svg" />&nbsp;[Kiro](https://kiro.dev/cli/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/mastracode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/mastracode-white.svg#gh-dark-mode-only" />&nbsp;[Mastra Code](https://mastra.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vibe.svg" />&nbsp;[Mistral Vibe](https://mistral.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/muse.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/muse-white.svg#gh-dark-mode-only" />&nbsp;[Muse Code](https://developer.meta.com/ai/products/muse-code/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Oh My Pi](https://github.com/can1357/oh-my-pi) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/opencode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/opencode-white.svg#gh-dark-mode-only" />&nbsp;[OpenCode](https://opencode.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Pi](https://github.com/badlogic/pi-mono/tree/main/packages/coding-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vscode.svg" />&nbsp;[VS Code](https://code.visualstudio.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/windsurf.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/windsurf-white.svg#gh-dark-mode-only" />&nbsp;[Windsurf](https://windsurf.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/zed.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/zed-white.svg#gh-dark-mode-only" />&nbsp;[Zed](https://zed.dev/)

## ローカルモードとオンライン版

|                        | ローカルモード                                | オンライン版 [app.openslop.ai](https://app.openslop.ai) |
| ---------------------- | --------------------------------------------- | ------------------------------------------------------- |
| 使える人               | 誰でも、今日から                              | 招待制、[ウェイトリストに登録](https://openslop.ai)     |
| インストール           | Node.js、パソコンによっては Docker Desktop も | 不要                                                    |
| サインイン             | 自動、ユーザーは 1 人                         | あなたのアカウント                                      |
| プロジェクトとメディア | あなたのパソコン                              | クラウド                                                |
| AI モデル              | 自分のキー                                    | ホストされたモデルと自分のキー                          |
| 動画の書き出し         | あなたのパソコンでレンダリング                | クラウドでレンダリング                                  |

## うまくいかないとき

| ターミナルの表示                                                  | やること                                                                 |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `OpenSlop needs Node.js 22 or newer`、または `npm` が見つからない | 手順 1 をやり直し、新しいターミナルを開いて同じコマンドをもう一度実行    |
| `` `npx supabase start …` failed `` (Windows または Intel の Mac) | Docker Desktop を開き、エンジンが動き出したら同じコマンドをもう一度実行  |
| それ以外                                                          | ターミナルの表示を添えて [Discord](https://discord.gg/zeP5482ced) で質問 |

<details>
<summary>ダウンロードされるもの</summary>

初めて `npm create openslop -y` を実行すると、次のものをダウンロードします。

- **OpenSlop**：アプリ本体です。ユーザーフォルダの中の新しい `openslop` フォルダに入ります。
- **Supabase**：データベースとファイルの保存先です。`~/.supabase/cache` に置かれます。Windows と Intel の Mac では、代わりに Docker Desktop の中に保存されます。
- **Chrome Headless Shell**：プロジェクトを動画ファイルにします。`openslop/node_modules/.remotion` に置かれます。

</details>

> OpenSlop のコードを書くなら、ホストされたサービスで開発する方法は[Supabase プロジェクトで開発する](../../CONTRIBUTING.md#develop-against-a-supabase-project)を見てください。
