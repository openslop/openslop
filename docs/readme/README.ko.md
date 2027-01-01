<p align="center">
  <img src="../../assets/openslop-lockup-animated-light.svg#gh-light-mode-only" alt="OpenSlop" width="560">
  <img src="../../assets/openslop-lockup-animated-dark.svg#gh-dark-mode-only" alt="OpenSlop" width="560">
</p>

<p align="center"><b>오픈 소스 AI 프로덕션 스튜디오.</b><br>채팅만으로 영화, 시리즈, 오디오북, 뮤직비디오, 다큐멘터리, 드라마 등을 완성하세요.</p>

<p align="center">
  <a href="https://openslop.ai"><img src="https://img.shields.io/badge/status-private%20beta-6b6bcf?style=flat" alt="상태: 비공개 베타"></a>
  <a href="local-mode.ko.md"><img src="https://img.shields.io/badge/runs%20on-macOS%20%7C%20Windows%20%7C%20Linux-555555?style=flat" alt="macOS, Windows, Linux에서 실행"></a>
  <a href="https://github.com/openslop/openslop/actions/workflows/ci.yml?query=branch%3Amaster"><img src="https://github.com/openslop/openslop/actions/workflows/ci.yml/badge.svg?branch=master" alt="CI"></a>
  <a href="../../LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue?style=flat" alt="라이선스: Apache-2.0"></a>
  <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-16-black?style=flat&logo=next.js" alt="Next.js 16"></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=white" alt="React 19"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript&logoColor=white" alt="TypeScript 5"></a>
  <a href="https://supabase.com"><img src="https://img.shields.io/badge/Supabase-3ECF8E?style=flat&logo=supabase&logoColor=white" alt="Supabase"></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"></a>
  <a href="https://discord.gg/zeP5482ced"><img src="https://img.shields.io/badge/Discord-Join-5865F2?style=flat&logo=discord&logoColor=white" alt="Discord"></a>
</p>

<p align="center">
  <sub><a href="../../README.md">English</a> · <a href="README.zh-CN.md">中文</a> · <a href="README.ja.md">日本語</a> · 한국어 · <a href="README.es.md">Español</a> · <a href="README.fr.md">Français</a> · <a href="README.pt.md">Português</a></sub>
</p>

<p align="center">
  <a href="https://openslop.ai"><b>openslop.ai</b></a>
  &nbsp;·&nbsp;
  <a href="https://app.openslop.ai">app.openslop.ai</a>
</p>

<p align="center">
  <img src="../../assets/openslop-hero-light.svg#gh-light-mode-only" alt="OpenSlop - 오픈 소스 AI 프로덕션 스튜디오" width="100%">
  <img src="../../assets/openslop-hero-dark.svg#gh-dark-mode-only" alt="OpenSlop - 오픈 소스 AI 프로덕션 스튜디오" width="100%">
</p>

---

> **비공개 베타.** 지금은 초대받은 분만 쓸 수 있습니다.
> [openslop.ai에서 대기자 명단에 올리거나](https://openslop.ai) [로컬 모드](local-mode.ko.md)로 오늘 바로 내 컴퓨터에서 써 보세요.

## 개요

OpenSlop은 어느 제공업체든, 어디서 실행되든 여러분이 즐겨 쓰는 모델을 하나의 워크플로로 엮어, 탭 열 개를 오가지 않고도 몇 분 만에 보기 좋은 비디오를 만들 수 있게 합니다. 여러분은 AI 계정을 가져오고, OpenSlop은 워크플로를 가져옵니다. 그게 전부입니다.

브라우저에서 돌아가니 설치할 게 없습니다. 오픈 소스이고, 영원히 무료입니다. Meta, Google, Stripe, Dropbox 출신 엔지니어들이 만들었습니다.

## 시작하기

OpenSlop은 두 가지 방법으로 쓸 수 있습니다.

- **온라인**: [app.openslop.ai](https://app.openslop.ai)에서 씁니다. 설치할 것이 없습니다. 지금은 초대받은 분만 쓸 수 있으니 [대기자 명단에 올리세요](https://openslop.ai).
- **로컬 모드**: 내 컴퓨터에서 실행합니다. [설치 가이드 보기 →](local-mode.ko.md)

코드를 고치려면 [CONTRIBUTING.md](../../CONTRIBUTING.md#setup)를 보고 개발 환경을 준비하세요.

## 기능

<table>
<tr>
<td width="50%" valign="middle">

### 비디오를 설명하세요

한 줄만 적으세요. 16:9 또는 9:16, 언어, 모델, 길이를 고르거나, 이미 있는 스크립트를 붙여 넣으세요. 힌트가 필요하면 템플릿 일곱 개가 있습니다.

[컴포저 →](../../app/components/copilot/composer-copilot.tsx)

</td>
<td width="50%">
  <img src="../../assets/features/describe-dark.svg" alt="프롬프트 상자에 예시 아이디어가 차례로 지나가고, 한 줄을 입력해 보냅니다" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Sloppy가 함께 씁니다

코파일럿은 왼쪽 패널에 있습니다. 스크립트를 읽고, 이야기의 뼈대를 잡고, 장면을 쓰고, 대사에 맞춰 동영상 카드를 배치합니다. 하는 일 전부가 여러분이 보는 동안 캔버스에 올라옵니다.

[한 턴이 돌아가는 방식 →](../../ARCHITECTURE.md#sloppy)

</td>
<td width="50%">
  <img src="../../assets/features/sloppy-dark.svg" alt="Sloppy가 생각하고, 읽고, 뼈대를 잡고, 스크립트를 쓰면 캔버스에 장면이 나타납니다" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 프롬프트 상자가 아니라 스토리보드

모든 장면은 카드 묶음입니다: 음성, 이미지, 동영상, 효과음, 음악. 어떤 프롬프트든 고치고, 카드마다 모델을 고르고, 끌어서 순서를 바꾸고, 마우스를 올린 곳 어디든 끼워 넣으세요.

[문서 모델 →](../../lib/canvas)

</td>
<td width="50%">
  <img src="../../assets/features/canvas-dark.svg" alt="줄에 마우스를 올리면 다섯 가지 요소 유형이 있는 삽입 메뉴가 열리고 새 Sound 카드가 나타납니다" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 한 번 눌러 전부 생성

Generate all(모두 생성)은 모든 요소를 큐에 넣고 의존하는 것부터 먼저 돌립니다: 장면이 이어받는 동영상 카드를 그 장면보다 먼저, 아바타가 들어갈 이미지보다 아바타를 먼저. 나중에 프롬프트를 바꾸면 카드에 **Stale**(오래됨)과 그 이유가 표시됩니다.

[생성 그래프 →](../../ARCHITECTURE.md#canvas-and-generation)

</td>
<td width="50%">
  <img src="../../assets/features/generate-dark.svg" alt="Generate all이 큐를 돌리고, 미리보기가 채워지고, 고친 프롬프트는 이유와 함께 Stale로 표시됩니다" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 플레이어와 타임라인

채워지는 대로 편집본을 보세요. 자막은 단어 단위로 나옵니다. 아래에는 다섯 개의 레인: 자막, 화면, 음성, 효과, 음악. 눈금자를 문지르거나, 장면 단위로 건너뛰거나, 스토리보드 스트립으로 바꾸세요.

[플레이어 →](../../app/components/player)

</td>
<td width="50%">
  <img src="../../assets/features/timeline-dark.svg" alt="플레이어가 단어 단위 자막과 함께 재생되고, 재생 헤드가 다섯 레인짜리 타임라인을 지나갑니다" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 자기 키 가져오기

호스팅 모델은 계정에 딸려 옵니다. Anthropic, OpenRouter, OpenAI, fal.ai, Runware, Cartesia, ElevenLabs 키를 붙여 넣으면 그 모델들이 모든 선택 메뉴에 나타납니다. 키는 Supabase Vault에 보관되고 브라우저에는 절대 닿지 않습니다.

[모델과 공급자 키 →](../../ARCHITECTURE.md#models-and-keys)

</td>
<td width="50%">
  <img src="../../assets/features/providers-dark.svg" alt="Cartesia 키를 붙여 넣고 검증하면 Unverified(미확인)에서 Connected(연결됨)로 바뀝니다" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 내 컴퓨터에서 실행

내 Mac, Windows, Linux 컴퓨터에서 OpenSlop을 실행하세요. 프로젝트와 비디오는 내 컴퓨터에 남습니다.

[로컬 모드 →](local-mode.ko.md)

</td>
<td width="50%">
  <img src="../../assets/features/local-dark.svg" alt="터미널에서 npm run local을 실행하면 OpenSlop이 localhost:3000에서 열리고, 이 컴퓨터에 저장된 프로젝트가 보입니다" width="100%">
</td>
</tr>
</table>

**함께 들어 있는 것:**

- **[자막](../../app/components/canvas/panel/captions-panel.tsx)** — 프리셋 다섯 개, Google Fonts 글꼴 240개 이상, 조절 가능한 줄 길이, 그리고 색, 테두리, 위치 전부를 마음대로 바꿀 수 있습니다.
- **[최대 4K로 내보내기](../../app/components/player/export-button.tsx)** — Remotion Lambda에서 여러 조각을 동시에 렌더링해 MP4를 건네줍니다.
- **[버전 기록](../../app/components/canvas/panel/canvas-history-panel.tsx)** — 작업하는 동안 자동 저장되고, 체크포인트로 묶입니다. 어떤 버전이든 보고 되돌릴 수 있습니다.
- **[캐릭터와 화풍](../../app/components/canvas/elements/asset-strip.tsx)** — 캐릭터 이름을 한 번만 정하면 모든 이미지, 음성 대사, 아바타가 일관되게 유지됩니다.
- **[템플릿](../../lib/templates/templates.ts)** — POV Life, Sleep Story, True Crime 등. 각각 스타일, 캐릭터, 길이를 미리 채워 줍니다.
- **[개발용 목(mock)](../../.env.example)** — 공급자 키를 비워 두면 그 호출은 미리 준비된 결과로 대체되어, 돈을 내지 않고도 개발할 수 있습니다.

## 지원 공급자

자기 계정을 쓰세요. 여기에 없는 공급자가 필요하다면 [이슈를 열고](https://github.com/openslop/openslop/issues/new/choose) 어떤 공급자인지 알려 주세요.

<img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Anthropic](https://www.anthropic.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cartesia.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/cartesia-white.svg#gh-dark-mode-only" />&nbsp;[Cartesia](https://cartesia.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/elevenlabs.svg" />&nbsp;[ElevenLabs](https://elevenlabs.io/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fal.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fal-white.svg#gh-dark-mode-only" />&nbsp;[fal.ai](https://fal.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openai.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openai-white.svg#gh-dark-mode-only" />&nbsp;[OpenAI](https://openai.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openrouter.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openrouter-white.svg#gh-dark-mode-only" />&nbsp;[OpenRouter](https://openrouter.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/runware.svg" />&nbsp;[Runware](https://runware.ai/)

## 지원 에이전트

OpenSlop은 에이전트 없이도 쓸 수 있습니다. 원한다면 내 에이전트를 MCP로 연결해 무료로 동영상을 만들 수도 있습니다. 온라인 [app.openslop.ai](https://app.openslop.ai)에서도, [내 컴퓨터](local-mode.ko.md)에서도 됩니다. [연결 방법](../agents.md)

<img height="16" valign="middle" alt="" src="../../public/logos/amp.svg" />&nbsp;[Amp](https://ampcode.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/antigravity.svg" />&nbsp;[Antigravity CLI](https://antigravity.google/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openai.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openai-white.svg#gh-dark-mode-only" />&nbsp;[ChatGPT](https://chatgpt.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Claude Code](https://claude.com/product/claude-code) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Claude Desktop](https://claude.ai/download) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/codex.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/codex-white.svg#gh-dark-mode-only" />&nbsp;[Codex](https://openai.com/codex) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cursor.svg" />&nbsp;[Cursor](https://cursor.com/cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/devin.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/devin-white.svg#gh-dark-mode-only" />&nbsp;[Devin](https://devin.ai/cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/droid.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/droid-white.svg#gh-dark-mode-only" />&nbsp;[Droid](https://www.factory.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fx.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fx-white.svg#gh-dark-mode-only" />&nbsp;[fx](https://fx.sh/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/gemini.svg" />&nbsp;[Gemini CLI](https://github.com/google-gemini/gemini-cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/copilot.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/copilot-white.svg#gh-dark-mode-only" />&nbsp;[GitHub Copilot](https://github.com/features/copilot) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/grok.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/grok-white.svg#gh-dark-mode-only" />&nbsp;[Grok](https://x.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/hermes.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/hermes-white.svg#gh-dark-mode-only" />&nbsp;[Hermes](https://github.com/NousResearch/hermes-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kimi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/kimi-white.svg#gh-dark-mode-only" />&nbsp;[Kimi Code](https://www.kimi.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kiro.svg" />&nbsp;[Kiro](https://kiro.dev/cli/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/mastracode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/mastracode-white.svg#gh-dark-mode-only" />&nbsp;[Mastra Code](https://mastra.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vibe.svg" />&nbsp;[Mistral Vibe](https://mistral.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/muse.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/muse-white.svg#gh-dark-mode-only" />&nbsp;[Muse Code](https://developer.meta.com/ai/products/muse-code/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Oh My Pi](https://github.com/can1357/oh-my-pi) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/opencode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/opencode-white.svg#gh-dark-mode-only" />&nbsp;[OpenCode](https://opencode.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Pi](https://github.com/badlogic/pi-mono/tree/main/packages/coding-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vscode.svg" />&nbsp;[VS Code](https://code.visualstudio.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/windsurf.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/windsurf-white.svg#gh-dark-mode-only" />&nbsp;[Windsurf](https://windsurf.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/zed.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/zed-white.svg#gh-dark-mode-only" />&nbsp;[Zed](https://zed.dev/)

## 기술 스택

| 계층       | 기술                                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------------------ |
| 프레임워크 | [Next.js 16](https://nextjs.org) (App Router)                                                                |
| 언어       | [TypeScript 5](https://www.typescriptlang.org)                                                               |
| UI         | [React 19](https://react.dev), [Tailwind CSS 4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) |
| 인증 + DB  | [Supabase](https://supabase.com) (Auth, Postgres, RLS)                                                       |
| 비디오     | [Remotion 4](https://remotion.dev) (합성, 렌더링, 플레이어)                                                  |
| 스토리지   | [Vercel Blob](https://vercel.com/docs/storage/vercel-blob) (생성된 에셋 저장)                                |

## 프로젝트 구조

코드 구성과 계층이 맞물리는 방식은 [`ARCHITECTURE.md`](../../ARCHITECTURE.md#project-structure)를 보세요.

## 스크립트

| 명령                      | 하는 일                                        |
| ------------------------- | ---------------------------------------------- |
| `npm run dev`             | 개발 서버 시작                                 |
| `npm run local`           | 로컬 모드로 실행                               |
| `npm run build`           | 프로덕션 빌드                                  |
| `npm run lint`            | ESLint                                         |
| `npm run format:check`    | Prettier 검사                                  |
| `npm run typecheck`       | TypeScript 검사                                |
| `npm run knip`            | 죽은 코드 검사                                 |
| `npm run test:run`        | 테스트 한 번 실행 (Vitest)                     |
| `npm run test:e2e`        | 스모크 테스트 (Playwright)                     |
| `npm run db:push`         | 마이그레이션을 연결된 Supabase 프로젝트에 푸시 |
| `npm run remotion:studio` | Remotion Studio 열기                           |

<details>
<summary><strong>자주 묻는 질문</strong></summary>
<br />

<details>
<summary>OpenSlop은 무료인가요?</summary>
<br />

네. [Apache 2.0 라이선스](../../LICENSE)의 오픈 소스입니다. 온라인에서는 호스팅 모델이 계정에 포함되고, 로컬 모드에서는 내 AI 키를 씁니다.

</details>

<details>
<summary>초대가 필요한가요?</summary>
<br />

온라인 앱만 필요합니다. [로컬 모드](local-mode.ko.md)는 지금 바로 내 Mac, Windows, Linux에서 실행됩니다.

</details>

<details>
<summary>어떤 AI 모델을 쓸 수 있나요?</summary>
<br />

이미지는 Runware, 동영상은 Runware와 fal.ai, 음성은 Cartesia, 음악과 효과음은 ElevenLabs, 글쓰기는 Anthropic의 Claude, OpenAI의 GPT, 또는 OpenRouter를 통한 Claude, GPT, Gemini 등입니다. 카드마다 모델을 고를 수 있습니다.

</details>

<details>
<summary>가지고 있는 대본을 쓸 수 있나요?</summary>
<br />

네. 한 줄 아이디어 대신 입력창에 붙여 넣으세요.

</details>

<details>
<summary>프로젝트와 동영상은 어디에 저장되나요?</summary>
<br />

온라인에서는 내 계정의 클라우드에, 로컬 모드에서는 이 컴퓨터에 저장됩니다. 인터넷으로 나가는 건 AI 서비스 요청뿐입니다.

</details>

<details>
<summary>완성된 동영상은 어떻게 받나요?</summary>
<br />

**Export**를 누르면 최대 4K MP4로 내보냅니다. 온라인에서는 클라우드에서, 로컬 모드에서는 이 컴퓨터에서 렌더링합니다.

</details>

<details>
<summary>생성한 뒤 프롬프트를 바꾸면요?</summary>
<br />

카드에 **Stale**과 이유가 표시되어 무엇을 다시 생성할지 알 수 있습니다.

</details>

<details>
<summary>도움은 어디서 받나요?</summary>
<br />

[Discord](https://discord.gg/zeP5482ced)에서 묻거나 [hi@openslop.ai](mailto:hi@openslop.ai)로 메일을 보내세요.

</details>

</details>

## 기여하기

기여를 환영합니다. 설정, 검사 순서, PR에서 우리가 보는 것은 [`CONTRIBUTING.md`](../../CONTRIBUTING.md)를 보세요.

## 커뮤니티

<p align="center">
  <a href="https://discord.gg/zeP5482ced"><img src="https://img.shields.io/badge/Discord-Join%20the%20community-5865F2?style=flat&logo=discord&logoColor=white" alt="Discord 커뮤니티에 참여하기"></a>
</p>

질문이나 아이디어가 있거나, 그냥 어울리고 싶나요? [Discord에 참여](https://discord.gg/zeP5482ced)하거나 [이메일을 보내세요](mailto:hi@openslop.ai).

커뮤니티의 모든 분은 [행동 강령](../../CODE_OF_CONDUCT.md)을 따라야 합니다. 문제를 알리려면 [hi@openslop.ai](mailto:hi@openslop.ai)로 이메일을 보내세요.

<a href="https://github.com/openslop/openslop/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=openslop/openslop" alt="OpenSlop 기여자">
</a>

## 스타 히스토리

<p align="center">
  <a href="https://api.star-history.com/svg?repos=openslop/openslop&type=Date#gh-light-mode-only"><img src="https://api.star-history.com/svg?repos=openslop/openslop&type=Date#gh-light-mode-only" alt="openslop/openslop의 GitHub 스타 히스토리 차트" width="880"></a>
  <a href="https://api.star-history.com/svg?repos=openslop/openslop&type=Date&theme=dark#gh-dark-mode-only"><img src="https://api.star-history.com/svg?repos=openslop/openslop&type=Date&theme=dark#gh-dark-mode-only" alt="openslop/openslop의 GitHub 스타 히스토리 차트" width="880"></a>
</p>

## 라이선스

[Apache License 2.0](../../LICENSE)에 따라 배포됩니다.
