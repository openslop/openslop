<p align="center">
  <img src="../../assets/openslop-lockup-animated-light.svg#gh-light-mode-only" alt="OpenSlop" width="560">
  <img src="../../assets/openslop-lockup-animated-dark.svg#gh-dark-mode-only" alt="OpenSlop" width="560">
</p>

<p align="center"><b>オープンソースの AI 制作スタジオ。</b><br>チャットするだけで、映画、シリーズ、オーディオブック、ミュージックビデオ、ドキュメンタリー、ドラマなどが完成。</p>

<p align="center">
  <a href="https://openslop.ai"><img src="https://img.shields.io/badge/status-private%20beta-6b6bcf?style=flat" alt="ステータス: プライベートベータ"></a>
  <a href="local-mode.ja.md"><img src="https://img.shields.io/badge/runs%20on-macOS%20%7C%20Windows%20%7C%20Linux-555555?style=flat" alt="macOS、Windows、Linux で動作"></a>
  <a href="https://github.com/openslop/openslop/actions/workflows/ci.yml?query=branch%3Amaster"><img src="https://github.com/openslop/openslop/actions/workflows/ci.yml/badge.svg?branch=master" alt="CI"></a>
  <a href="../../LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue?style=flat" alt="ライセンス: Apache-2.0"></a>
  <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-16-black?style=flat&logo=next.js" alt="Next.js 16"></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=white" alt="React 19"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript&logoColor=white" alt="TypeScript 5"></a>
  <a href="https://supabase.com"><img src="https://img.shields.io/badge/Supabase-3ECF8E?style=flat&logo=supabase&logoColor=white" alt="Supabase"></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"></a>
  <a href="https://discord.gg/zeP5482ced"><img src="https://img.shields.io/badge/Discord-Join-5865F2?style=flat&logo=discord&logoColor=white" alt="Discord"></a>
</p>

<p align="center">
  <sub><a href="../../README.md">English</a> · <a href="README.zh-CN.md">中文</a> · 日本語 · <a href="README.ko.md">한국어</a> · <a href="README.es.md">Español</a> · <a href="README.fr.md">Français</a> · <a href="README.pt.md">Português</a></sub>
</p>

<p align="center">
  <a href="https://openslop.ai"><b>openslop.ai</b></a>
  &nbsp;·&nbsp;
  <a href="https://app.openslop.ai">app.openslop.ai</a>
</p>

<p align="center">
  <img src="../../assets/openslop-hero-light.svg#gh-light-mode-only" alt="OpenSlop - オープンソースの AI 制作スタジオ" width="100%">
  <img src="../../assets/openslop-hero-dark.svg#gh-dark-mode-only" alt="OpenSlop - オープンソースの AI 制作スタジオ" width="100%">
</p>

---

> **プライベートベータ。** 今は招待制です。
> [openslop.ai でウェイトリストに登録](https://openslop.ai)するか、[ローカルモード](local-mode.ja.md)で今日から自分のパソコンで使えます。

## 概要

OpenSlop は、どのプロバイダーでも、どこで動いていても、お気に入りのモデルをすべてひとつのワークフローにつなぎます。10個のタブを行き来しなくても、数分で見栄えのいい動画が作れます。あなたは AI アカウントを持ち寄り、OpenSlop はワークフローを持ち寄る。それだけです。

ブラウザで動くので、インストールするものはありません。オープンソースで、ずっと無料。Meta、Google、Stripe、Dropbox 出身のエンジニアが作っています。

## はじめ方

OpenSlop の使い方は 2 つあります。

- **オンライン**：[app.openslop.ai](https://app.openslop.ai) で使えます。インストールは不要です。今は招待制なので、[ウェイトリストに登録](https://openslop.ai)してください。
- **ローカルモード**：自分のパソコンで動かします。[セットアップガイドを見る →](local-mode.ja.md)

コードに手を入れるなら、[CONTRIBUTING.md](../../CONTRIBUTING.md#setup) で開発環境を用意してください。

## 機能

<table>
<tr>
<td width="50%" valign="middle">

### 動画を説明する

一行だけ打ちます。16:9 か 9:16、言語、モデル、長さを選ぶか、すでにある台本を貼り付けます。ひと押しほしいときは、7つのテンプレートがあります。

[コンポーザー →](../../app/components/copilot/composer-copilot.tsx)

</td>
<td width="50%">
  <img src="../../assets/features/describe-dark.svg" alt="プロンプト欄がアイデアの例を順に見せ、そのあと一行が打ち込まれて送信される" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Sloppy が一緒に書く

コパイロットは左のパネルにいます。台本を読み、話の骨組みを作り、シーンを書き、動画カードをセリフに合わせます。やったことはすべて、見ている間にキャンバスに現れます。

[ターンの仕組み →](../../ARCHITECTURE.md#sloppy)

</td>
<td width="50%">
  <img src="../../assets/features/sloppy-dark.svg" alt="Sloppy が考え、読み、骨組みを作り、台本を書き、シーンがキャンバスに現れる" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### プロンプト欄ではなく、ストーリーボード

どのシーンもカードの束です: 音声、画像、動画、効果音、音楽。どのプロンプトも編集でき、カードごとにモデルを選び、ドラッグで並べ替え、ホバーした場所に挿入できます。

[ドキュメントモデル →](../../lib/canvas)

</td>
<td width="50%">
  <img src="../../assets/features/canvas-dark.svg" alt="行にホバーすると5種類の要素の挿入メニューが開き、新しい Sound カードが現れる" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### ワンクリックですべて生成

Generate all（すべて生成）は、すべての要素をキューに入れ、依存するものを先に走らせます: シーンが続きとして使う動画カードをそのシーンの前に、それが登場する画像の前にアバターを。あとでプロンプトを変えると、カードが **Stale**（古い）と、その理由を示します。

[生成グラフ →](../../ARCHITECTURE.md#canvas-and-generation)

</td>
<td width="50%">
  <img src="../../assets/features/generate-dark.svg" alt="Generate all がキューを走らせ、プレビューが埋まり、編集されたプロンプトが理由つきで stale と印される" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### プレイヤーとタイムライン

埋まっていくカットを、単語ごとの字幕つきで見られます。下には5つのレーン: 字幕、映像、声、効果音、音楽。ルーラーをスクラブし、シーン単位で飛び、ストーリーボードの帯に切り替えられます。

[プレイヤー →](../../app/components/player)

</td>
<td width="50%">
  <img src="../../assets/features/timeline-dark.svg" alt="プレイヤーが単語ごとの字幕つきで再生され、再生ヘッドが5レーンのタイムラインを掃いていく" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 自分のキーを持ち込む

ホストされたモデルはアカウントについてきます。Anthropic、OpenRouter、OpenAI、fal.ai、Runware、Cartesia、ElevenLabs のキーを貼り付けると、そのモデルがすべての選択肢に現れます。キーは Supabase Vault に置かれ、ブラウザには決して届きません。

[モデルとプロバイダーキー →](../../ARCHITECTURE.md#models-and-keys)

</td>
<td width="50%">
  <img src="../../assets/features/providers-dark.svg" alt="Cartesia のキーが貼り付けられて検証され、Unverified から Connected に変わる" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 自分のパソコンで動かす

自分の Mac、Windows、Linux のパソコンで OpenSlop を動かせます。プロジェクトと動画は手元に残ります。

[ローカルモード →](local-mode.ja.md)

</td>
<td width="50%">
  <img src="../../assets/features/local-dark.svg" alt="ターミナルで npm run local を実行すると、OpenSlop が localhost:3000 で開き、このパソコンに保存されたプロジェクトが表示される" width="100%">
</td>
</tr>
</table>

**ほかにも入っています:**

- **[字幕](../../app/components/canvas/panel/captions-panel.tsx)** — 5つのプリセット、240以上のGoogle Fontsのフォント、調整できる行の長さ。色、縁取り、位置はすべて自由に変えられます。
- **[最大 4K で書き出し](../../app/components/player/export-button.tsx)** — Remotion Lambda 上で並列のチャンクにしてレンダリングし、MP4 を渡します。
- **[バージョン履歴](../../app/components/canvas/panel/canvas-history-panel.tsx)** — 作業中に自動保存され、チェックポイントにまとめられます。どのバージョンでも見て、戻せます。
- **[キャラクターとアートスタイル](../../app/components/canvas/elements/asset-strip.tsx)** — キャラクターに一度名前をつければ、すべての画像、セリフ、アバターが一貫します。
- **[テンプレート](../../lib/templates/templates.ts)** — POV Life、Sleep Story、True Crime など。それぞれがスタイル、キャラクター、長さの種になります。
- **[開発用のモック](../../.env.example)** — プロバイダーのキーを未設定のままにすると、その呼び出しは用意された結果に切り替わるので、お金をかけずに開発できます。

## 対応プロバイダー

自分のアカウントを使えます。ここにないプロバイダーを使いたい場合は、[issue を作成](https://github.com/openslop/openslop/issues/new/choose)してどれか教えてください。

<img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Anthropic](https://www.anthropic.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cartesia.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/cartesia-white.svg#gh-dark-mode-only" />&nbsp;[Cartesia](https://cartesia.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/elevenlabs.svg" />&nbsp;[ElevenLabs](https://elevenlabs.io/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fal.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fal-white.svg#gh-dark-mode-only" />&nbsp;[fal.ai](https://fal.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openai.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openai-white.svg#gh-dark-mode-only" />&nbsp;[OpenAI](https://openai.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openrouter.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openrouter-white.svg#gh-dark-mode-only" />&nbsp;[OpenRouter](https://openrouter.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/runware.svg" />&nbsp;[Runware](https://runware.ai/)

## 対応エージェント

OpenSlop はエージェントがなくても使えます。使いたい場合は、自分のエージェントを MCP で接続して、無料で動画を作れます。オンラインの [app.openslop.ai](https://app.openslop.ai) でも、[自分のパソコン](local-mode.ja.md)でも使えます。[接続方法](../agents.md)

<img height="16" valign="middle" alt="" src="../../public/logos/amp.svg" />&nbsp;[Amp](https://ampcode.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/antigravity.svg" />&nbsp;[Antigravity CLI](https://antigravity.google/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openai.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openai-white.svg#gh-dark-mode-only" />&nbsp;[ChatGPT](https://chatgpt.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Claude Code](https://claude.com/product/claude-code) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Claude Desktop](https://claude.ai/download) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/codex.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/codex-white.svg#gh-dark-mode-only" />&nbsp;[Codex](https://openai.com/codex) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cursor.svg" />&nbsp;[Cursor](https://cursor.com/cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/devin.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/devin-white.svg#gh-dark-mode-only" />&nbsp;[Devin](https://devin.ai/cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/droid.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/droid-white.svg#gh-dark-mode-only" />&nbsp;[Droid](https://www.factory.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fx.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fx-white.svg#gh-dark-mode-only" />&nbsp;[fx](https://fx.sh/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/gemini.svg" />&nbsp;[Gemini CLI](https://github.com/google-gemini/gemini-cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/copilot.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/copilot-white.svg#gh-dark-mode-only" />&nbsp;[GitHub Copilot](https://github.com/features/copilot) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/grok.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/grok-white.svg#gh-dark-mode-only" />&nbsp;[Grok](https://x.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/hermes.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/hermes-white.svg#gh-dark-mode-only" />&nbsp;[Hermes](https://github.com/NousResearch/hermes-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kimi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/kimi-white.svg#gh-dark-mode-only" />&nbsp;[Kimi Code](https://www.kimi.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kiro.svg" />&nbsp;[Kiro](https://kiro.dev/cli/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/mastracode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/mastracode-white.svg#gh-dark-mode-only" />&nbsp;[Mastra Code](https://mastra.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vibe.svg" />&nbsp;[Mistral Vibe](https://mistral.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/muse.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/muse-white.svg#gh-dark-mode-only" />&nbsp;[Muse Code](https://developer.meta.com/ai/products/muse-code/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Oh My Pi](https://github.com/can1357/oh-my-pi) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/opencode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/opencode-white.svg#gh-dark-mode-only" />&nbsp;[OpenCode](https://opencode.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Pi](https://github.com/badlogic/pi-mono/tree/main/packages/coding-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vscode.svg" />&nbsp;[VS Code](https://code.visualstudio.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/windsurf.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/windsurf-white.svg#gh-dark-mode-only" />&nbsp;[Windsurf](https://windsurf.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/zed.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/zed-white.svg#gh-dark-mode-only" />&nbsp;[Zed](https://zed.dev/)

## 技術スタック

| レイヤー       | 技術                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------ |
| フレームワーク | [Next.js 16](https://nextjs.org)（App Router）                                                               |
| 言語           | [TypeScript 5](https://www.typescriptlang.org)                                                               |
| UI             | [React 19](https://react.dev)、[Tailwind CSS 4](https://tailwindcss.com)、[shadcn/ui](https://ui.shadcn.com) |
| 認証 + DB      | [Supabase](https://supabase.com)（Auth、Postgres、RLS）                                                      |
| 動画           | [Remotion 4](https://remotion.dev)（コンポジション、レンダリング、プレイヤー）                               |
| ストレージ     | [Vercel Blob](https://vercel.com/docs/storage/vercel-blob)（生成したアセットの保存先）                       |

## プロジェクト構成

コードの構成とレイヤーの関わり方は [`ARCHITECTURE.md`](../../ARCHITECTURE.md#project-structure) を見てください。

## スクリプト

| コマンド                  | すること                                                    |
| ------------------------- | ----------------------------------------------------------- |
| `npm run dev`             | 開発サーバーを起動                                          |
| `npm run local`           | ローカルモードで起動                                        |
| `npm run build`           | 本番ビルド                                                  |
| `npm run lint`            | ESLint                                                      |
| `npm run format:check`    | Prettier のチェック                                         |
| `npm run typecheck`       | TypeScript のチェック                                       |
| `npm run knip`            | デッドコードのチェック                                      |
| `npm run test:run`        | テストを一回実行（Vitest）                                  |
| `npm run test:e2e`        | スモークテスト（Playwright）                                |
| `npm run db:push`         | マイグレーションをリンク済みの Supabase プロジェクトに push |
| `npm run remotion:studio` | Remotion Studio を開く                                      |

<details>
<summary><strong>よくある質問</strong></summary>
<br />

<details>
<summary>OpenSlop は無料ですか？</summary>
<br />

はい。[Apache 2.0 ライセンス](../../LICENSE)のオープンソースです。オンラインではホスト型モデルがアカウントに付いてきます。ローカルモードでは自分の AI キーを使います。

</details>

<details>
<summary>招待は必要ですか？</summary>
<br />

オンライン版だけです。[ローカルモード](local-mode.ja.md)なら、今すぐ自分の Mac、Windows、Linux で使えます。

</details>

<details>
<summary>どの AI モデルを使えますか？</summary>
<br />

画像は Runware、動画は Runware と fal.ai、音声は Cartesia、音楽と効果音は ElevenLabs、執筆は Anthropic の Claude、OpenAI の GPT、または OpenRouter 経由の Claude、GPT、Gemini などです。モデルはカードごとに選べます。

</details>

<details>
<summary>手持ちの台本は使えますか？</summary>
<br />

はい。一行のアイデアの代わりに、入力欄に貼り付けてください。

</details>

<details>
<summary>プロジェクトと動画はどこに保存されますか？</summary>
<br />

オンラインではアカウントのクラウドに、ローカルモードではこのパソコンに保存されます。ネットに出るのは AI サービスへのリクエストだけです。

</details>

<details>
<summary>完成した動画はどう受け取りますか？</summary>
<br />

**Export** をクリックすると最大 4K の MP4 を書き出します。オンラインではクラウドで、ローカルモードではこのパソコンでレンダリングします。

</details>

<details>
<summary>生成後にプロンプトを変えたらどうなりますか？</summary>
<br />

カードに **Stale** とその理由が出るので、何を生成し直せばいいかわかります。

</details>

<details>
<summary>困ったときは？</summary>
<br />

[Discord](https://discord.gg/zeP5482ced) で聞くか、[hi@openslop.ai](mailto:hi@openslop.ai) にメールしてください。

</details>

</details>

## コントリビュート

コントリビューション歓迎です。セットアップ、チェックの順番、PR で見ているポイントは [`CONTRIBUTING.md`](../../CONTRIBUTING.md) を見てください。

## コミュニティ

<p align="center">
  <a href="https://discord.gg/zeP5482ced"><img src="https://img.shields.io/badge/Discord-Join%20the%20community-5865F2?style=flat&logo=discord&logoColor=white" alt="Discord コミュニティに参加"></a>
</p>

質問、アイデア、ただ遊びに来たいだけでも。[Discord に参加](https://discord.gg/zeP5482ced)するか、[メールをください](mailto:hi@openslop.ai)。

コミュニティの全員に、[行動規範](../../CODE_OF_CONDUCT.md)を守ることを求めます。問題を報告するには、[hi@openslop.ai](mailto:hi@openslop.ai) にメールしてください。

<a href="https://github.com/openslop/openslop/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=openslop/openslop" alt="OpenSlop のコントリビューター">
</a>

## スター履歴

<p align="center">
  <a href="https://api.star-history.com/svg?repos=openslop/openslop&type=Date#gh-light-mode-only"><img src="https://api.star-history.com/svg?repos=openslop/openslop&type=Date#gh-light-mode-only" alt="openslop/openslop の GitHub スター履歴グラフ" width="880"></a>
  <a href="https://api.star-history.com/svg?repos=openslop/openslop&type=Date&theme=dark#gh-dark-mode-only"><img src="https://api.star-history.com/svg?repos=openslop/openslop&type=Date&theme=dark#gh-dark-mode-only" alt="openslop/openslop の GitHub スター履歴グラフ" width="880"></a>
</p>

## ライセンス

[Apache License 2.0](../../LICENSE) のもとでライセンスされています。
