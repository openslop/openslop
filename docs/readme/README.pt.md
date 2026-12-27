<p align="center">
  <img src="../../assets/openslop-lockup-animated-light.svg#gh-light-mode-only" alt="OpenSlop" width="560">
  <img src="../../assets/openslop-lockup-animated-dark.svg#gh-dark-mode-only" alt="OpenSlop" width="560">
</p>

<p align="center"><b>O estúdio de produção com IA de código aberto.</b><br>Converse e receba filmes, séries, audiolivros, videoclipes, documentários, dramas e muito mais, tudo pronto.</p>

<p align="center">
  <a href="https://openslop.ai"><img src="https://img.shields.io/badge/status-private%20beta-6b6bcf?style=flat" alt="Status: beta privado"></a>
  <a href="local-mode.pt.md"><img src="https://img.shields.io/badge/runs%20on-macOS%20%7C%20Windows%20%7C%20Linux-555555?style=flat" alt="Roda em macOS, Windows e Linux"></a>
  <a href="https://github.com/openslop/openslop/actions/workflows/ci.yml?query=branch%3Amaster"><img src="https://github.com/openslop/openslop/actions/workflows/ci.yml/badge.svg?branch=master" alt="CI"></a>
  <a href="../../LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue?style=flat" alt="Licença: Apache-2.0"></a>
  <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-16-black?style=flat&logo=next.js" alt="Next.js 16"></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=white" alt="React 19"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript&logoColor=white" alt="TypeScript 5"></a>
  <a href="https://supabase.com"><img src="https://img.shields.io/badge/Supabase-3ECF8E?style=flat&logo=supabase&logoColor=white" alt="Supabase"></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"></a>
  <a href="https://discord.gg/zeP5482ced"><img src="https://img.shields.io/badge/Discord-Join-5865F2?style=flat&logo=discord&logoColor=white" alt="Discord"></a>
</p>

<p align="center">
  <sub><a href="../../README.md">English</a> · <a href="README.zh-CN.md">中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a> · <a href="README.es.md">Español</a> · <a href="README.fr.md">Français</a> · Português</sub>
</p>

<p align="center">
  <a href="https://openslop.ai"><b>openslop.ai</b></a>
  &nbsp;·&nbsp;
  <a href="https://app.openslop.ai">app.openslop.ai</a>
</p>

<p align="center">
  <img src="../../assets/openslop-hero-light.svg#gh-light-mode-only" alt="OpenSlop - o estúdio de produção com IA de código aberto" width="100%">
  <img src="../../assets/openslop-hero-dark.svg#gh-dark-mode-only" alt="OpenSlop - o estúdio de produção com IA de código aberto" width="100%">
</p>

---

> **Beta privado.** Só por convite, por enquanto.
> [Entre na lista de espera em openslop.ai](https://openslop.ai), ou [use o modo local](local-mode.pt.md) para rodar no seu próprio computador hoje.

## Visão geral

O OpenSlop conecta todos os seus modelos favoritos em um só fluxo de trabalho, de qualquer provedor, onde quer que rodem, para você fazer vídeos bonitos em minutos, sem pular entre dez abas. Você traz suas contas de IA, o OpenSlop traz o fluxo de trabalho. Só isso.

Roda no seu navegador, sem nada para instalar. Código aberto, gratuito para sempre. Feito por engenheiros da Meta, Google, Stripe e Dropbox.

## Primeiros passos

Você pode usar o OpenSlop de duas formas:

- **Online** em [app.openslop.ai](https://app.openslop.ai). Nada para instalar. Por enquanto é só por convite, então [entre na lista de espera](https://openslop.ai).
- **Modo local** no seu próprio computador. [Siga o guia de instalação →](local-mode.pt.md)

Vai mexer no código? Prepare um ambiente de desenvolvimento com o [CONTRIBUTING.md](../../CONTRIBUTING.md#setup).

## Recursos

<table>
<tr>
<td width="50%" valign="middle">

### Descreva seu vídeo

Digite uma linha. Escolha 16:9 ou 9:16, um idioma, um modelo e uma duração, ou cole um roteiro que você já tem. Sete templates estão lá se você precisar de um empurrão.

[O composer →](../../app/components/copilot/composer-copilot.tsx)

</td>
<td width="50%">
  <img src="../../assets/features/describe-dark.svg" alt="A caixa de prompt passa por ideias de exemplo, depois uma linha é digitada e enviada" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Sloppy escreve com você

O copiloto mora no painel da esquerda. Ele lê o roteiro, esboça a história, escreve as cenas e encaixa os cartões de vídeo no diálogo. Tudo o que ele faz aparece no canvas enquanto você assiste.

[Como funciona um turno →](../../ARCHITECTURE.md#sloppy)

</td>
<td width="50%">
  <img src="../../assets/features/sloppy-dark.svg" alt="Sloppy pensa, lê, esboça, escreve um roteiro e as cenas aparecem no canvas" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Um storyboard, não uma caixa de prompt

Cada cena é uma pilha de cartões: fala, imagem, vídeo, som, música. Edite qualquer prompt, escolha um modelo por cartão, arraste para reordenar e insira onde você passar o mouse.

[O modelo de documento →](../../lib/canvas)

</td>
<td width="50%">
  <img src="../../assets/features/canvas-dark.svg" alt="Passar o mouse sobre uma linha abre o menu de inserção com os cinco tipos de elemento e um novo cartão Sound aparece" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Um clique gera tudo

**Generate all** (gerar tudo) coloca cada elemento na fila e roda as dependências primeiro: o cartão de vídeo do qual uma cena continua antes da própria cena, um avatar antes da imagem em que ele aparece. Mude um prompt depois e o cartão diz **Stale** (desatualizado) e o motivo.

[O grafo de geração →](../../ARCHITECTURE.md#canvas-and-generation)

</td>
<td width="50%">
  <img src="../../assets/features/generate-dark.svg" alt="Generate all roda a fila, as prévias vão aparecendo e um prompt editado é marcado como Stale com um motivo" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Player e linha do tempo

Assista ao corte enquanto ele vai sendo preenchido, com legendas palavra por palavra. Cinco faixas embaixo: legendas, visuais, voz, efeitos, música. Arraste pela régua, pule por cena ou troque para a tira do storyboard.

[O player →](../../app/components/player)

</td>
<td width="50%">
  <img src="../../assets/features/timeline-dark.svg" alt="O player toca com legendas palavra por palavra enquanto o cursor de reprodução percorre uma linha do tempo de cinco faixas" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Traga suas próprias chaves

Os modelos hospedados vêm com sua conta. Cole uma chave da Anthropic, OpenRouter, OpenAI, fal.ai, Runware, Cartesia ou ElevenLabs e os modelos deles aparecem em todos os seletores. As chaves ficam no Supabase Vault e nunca chegam ao navegador.

[Modelos e chaves de provedores →](../../ARCHITECTURE.md#models-and-keys)

</td>
<td width="50%">
  <img src="../../assets/features/providers-dark.svg" alt="Uma chave da Cartesia é colada e validada, passando de Unverified para Connected" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Rode no seu computador

Use o OpenSlop no seu próprio Mac, Windows ou Linux. Seus projetos e vídeos ficam com você.

[Modo local →](local-mode.pt.md)

</td>
<td width="50%">
  <img src="../../assets/features/local-dark.svg" alt="Um terminal roda npm run local e o OpenSlop abre em localhost:3000 com projetos salvos neste computador" width="100%">
</td>
</tr>
</table>

**Também vem na caixa:**

- **[Legendas](../../app/components/canvas/panel/captions-panel.tsx)** — Cinco predefinições, mais de 240 fontes do Google Fonts, um comprimento de linha ajustável, e cada cor, borda e posição é sua para mudar.
- **[Exportação em até 4K](../../app/components/player/export-button.tsx)** — Renderiza no Remotion Lambda em blocos paralelos e entrega um MP4.
- **[Histórico de versões](../../app/components/canvas/panel/canvas-history-panel.tsx)** — Salva automaticamente enquanto você trabalha, agrupado em checkpoints. Veja qualquer versão e restaure.
- **[Personagens e estilo de arte](../../app/components/canvas/elements/asset-strip.tsx)** — Dê nome a um personagem uma vez e cada imagem, fala e avatar fica consistente.
- **[Templates](../../lib/templates/templates.ts)** — POV Life, Sleep Story, True Crime e mais. Cada um define um estilo, seus personagens e uma duração.
- **[Mocks para desenvolvimento](../../.env.example)** — Deixe a chave de um provedor sem definir e as chamadas dele caem em resultados prontos, para você construir sem pagar.

## Provedores compatíveis

Use suas próprias contas. Quer um provedor que não está na lista? [Abra uma issue](https://github.com/openslop/openslop/issues/new/choose) e diga qual.

<img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Anthropic](https://www.anthropic.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cartesia.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/cartesia-white.svg#gh-dark-mode-only" />&nbsp;[Cartesia](https://cartesia.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/elevenlabs.svg" />&nbsp;[ElevenLabs](https://elevenlabs.io/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fal.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fal-white.svg#gh-dark-mode-only" />&nbsp;[fal.ai](https://fal.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openai.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openai-white.svg#gh-dark-mode-only" />&nbsp;[OpenAI](https://openai.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openrouter.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openrouter-white.svg#gh-dark-mode-only" />&nbsp;[OpenRouter](https://openrouter.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/runware.svg" />&nbsp;[Runware](https://runware.ai/)

## Agentes compatíveis

Você não precisa de um agente para usar o OpenSlop. Mas, se quiser, pode conectar o seu por MCP e criar vídeos com ele de graça, online em [app.openslop.ai](https://app.openslop.ai) ou [no seu computador](local-mode.pt.md). [Veja como](../agents.md).

<img height="16" valign="middle" alt="" src="../../public/logos/amp.svg" />&nbsp;[Amp](https://ampcode.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/antigravity.svg" />&nbsp;[Antigravity CLI](https://antigravity.google/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openai.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openai-white.svg#gh-dark-mode-only" />&nbsp;[ChatGPT](https://chatgpt.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Claude Code](https://claude.com/product/claude-code) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Claude Desktop](https://claude.ai/download) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/codex.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/codex-white.svg#gh-dark-mode-only" />&nbsp;[Codex](https://openai.com/codex) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cursor.svg" />&nbsp;[Cursor](https://cursor.com/cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/devin.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/devin-white.svg#gh-dark-mode-only" />&nbsp;[Devin](https://devin.ai/cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/droid.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/droid-white.svg#gh-dark-mode-only" />&nbsp;[Droid](https://www.factory.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fx.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fx-white.svg#gh-dark-mode-only" />&nbsp;[fx](https://fx.sh/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/gemini.svg" />&nbsp;[Gemini CLI](https://github.com/google-gemini/gemini-cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/copilot.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/copilot-white.svg#gh-dark-mode-only" />&nbsp;[GitHub Copilot](https://github.com/features/copilot) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/grok.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/grok-white.svg#gh-dark-mode-only" />&nbsp;[Grok](https://x.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/hermes.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/hermes-white.svg#gh-dark-mode-only" />&nbsp;[Hermes](https://github.com/NousResearch/hermes-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kimi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/kimi-white.svg#gh-dark-mode-only" />&nbsp;[Kimi Code](https://www.kimi.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kiro.svg" />&nbsp;[Kiro](https://kiro.dev/cli/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/mastracode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/mastracode-white.svg#gh-dark-mode-only" />&nbsp;[Mastra Code](https://mastra.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vibe.svg" />&nbsp;[Mistral Vibe](https://mistral.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/muse.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/muse-white.svg#gh-dark-mode-only" />&nbsp;[Muse Code](https://developer.meta.com/ai/products/muse-code/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Oh My Pi](https://github.com/can1357/oh-my-pi) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/opencode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/opencode-white.svg#gh-dark-mode-only" />&nbsp;[OpenCode](https://opencode.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Pi](https://github.com/badlogic/pi-mono/tree/main/packages/coding-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vscode.svg" />&nbsp;[VS Code](https://code.visualstudio.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/windsurf.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/windsurf-white.svg#gh-dark-mode-only" />&nbsp;[Windsurf](https://windsurf.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/zed.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/zed-white.svg#gh-dark-mode-only" />&nbsp;[Zed](https://zed.dev/)

## Stack

| Camada        | Tecnologia                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------------ |
| Framework     | [Next.js 16](https://nextjs.org) (App Router)                                                                |
| Linguagem     | [TypeScript 5](https://www.typescriptlang.org)                                                               |
| UI            | [React 19](https://react.dev), [Tailwind CSS 4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) |
| Auth + BD     | [Supabase](https://supabase.com) (Auth, Postgres, RLS)                                                       |
| Vídeo         | [Remotion 4](https://remotion.dev) (composição, renderização, player)                                        |
| Armazenamento | [Vercel Blob](https://vercel.com/docs/storage/vercel-blob) (armazenamento dos assets gerados)                |

## Estrutura do projeto

Como o código está organizado e como suas camadas se encaixam: [`ARCHITECTURE.md`](../../ARCHITECTURE.md#project-structure).

## Scripts

| Comando                   | O que faz                                                |
| ------------------------- | -------------------------------------------------------- |
| `npm run dev`             | Inicia o servidor de desenvolvimento                     |
| `npm run local`           | Roda no modo local                                       |
| `npm run build`           | Build de produção                                        |
| `npm run lint`            | ESLint                                                   |
| `npm run format:check`    | Verificação do Prettier                                  |
| `npm run typecheck`       | Verificação do TypeScript                                |
| `npm run knip`            | Verificação de código morto                              |
| `npm run test:run`        | Roda os testes uma vez (Vitest)                          |
| `npm run test:e2e`        | Testes de fumaça (Playwright)                            |
| `npm run db:push`         | Envia as migrações para o seu projeto Supabase vinculado |
| `npm run remotion:studio` | Abre o Remotion Studio                                   |

<details>
<summary><strong>Perguntas frequentes</strong></summary>
<br />

<details>
<summary>O OpenSlop é gratuito?</summary>
<br />

Sim. É open source sob a [licença Apache 2.0](../../LICENSE). Online, os modelos hospedados vêm com sua conta. No modo local, você usa suas próprias chaves de IA.

</details>

<details>
<summary>Preciso de convite?</summary>
<br />

Só para o app online. O [modo local](local-mode.pt.md) roda hoje no seu próprio Mac, Windows ou Linux.

</details>

<details>
<summary>Quais modelos de IA posso usar?</summary>
<br />

Imagens da Runware, vídeo da Runware e da fal.ai, vozes da Cartesia, música e efeitos sonoros da ElevenLabs, e Claude da Anthropic, GPT da OpenAI, ou Claude, GPT, Gemini e outros pelo OpenRouter para escrever. Você escolhe o modelo de cada card.

</details>

<details>
<summary>Posso usar um roteiro que já tenho?</summary>
<br />

Sim. Cole na caixa de texto em vez de uma ideia de uma linha.

</details>

<details>
<summary>Onde ficam meus projetos e vídeos?</summary>
<br />

Online, na nuvem com sua conta. No modo local, no seu computador, e só seus pedidos aos serviços de IA vão para a internet.

</details>

<details>
<summary>Como pego o vídeo pronto?</summary>
<br />

Clique em **Export** para um MP4 de até 4K. Ele é renderizado na nuvem online, ou no seu computador no modo local.

</details>

<details>
<summary>E se eu mudar um prompt depois de gerar?</summary>
<br />

O card mostra **Stale** e o motivo, para você saber o que gerar de novo.

</details>

<details>
<summary>Onde consigo ajuda?</summary>
<br />

Pergunte no [Discord](https://discord.gg/zeP5482ced) ou mande um e-mail para [hi@openslop.ai](mailto:hi@openslop.ai).

</details>

</details>

## Contribuindo

Contribuições são bem-vindas. Veja [`CONTRIBUTING.md`](../../CONTRIBUTING.md) para a configuração, a sequência de verificações e o que procuramos em um PR.

## Comunidade

<p align="center">
  <a href="https://discord.gg/zeP5482ced"><img src="https://img.shields.io/badge/Discord-Join%20the%20community-5865F2?style=flat&logo=discord&logoColor=white" alt="Entre na nossa comunidade no Discord"></a>
</p>

Dúvidas, ideias ou só quer bater papo? [Entre no nosso Discord](https://discord.gg/zeP5482ced) ou [mande um e-mail](mailto:hi@openslop.ai).

Todo mundo na comunidade deve seguir nosso [Código de Conduta](../../CODE_OF_CONDUCT.md). Para relatar um problema, escreva para [hi@openslop.ai](mailto:hi@openslop.ai).

<a href="https://github.com/openslop/openslop/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=openslop/openslop" alt="Contribuidores do OpenSlop">
</a>

## Histórico de estrelas

<p align="center">
  <a href="https://api.star-history.com/svg?repos=openslop/openslop&type=Date#gh-light-mode-only"><img src="https://api.star-history.com/svg?repos=openslop/openslop&type=Date#gh-light-mode-only" alt="Gráfico do histórico de estrelas do GitHub para openslop/openslop" width="880"></a>
  <a href="https://api.star-history.com/svg?repos=openslop/openslop&type=Date&theme=dark#gh-dark-mode-only"><img src="https://api.star-history.com/svg?repos=openslop/openslop&type=Date&theme=dark#gh-dark-mode-only" alt="Gráfico do histórico de estrelas do GitHub para openslop/openslop" width="880"></a>
</p>

## Licença

Licenciado sob a [Licença Apache 2.0](../../LICENSE).
