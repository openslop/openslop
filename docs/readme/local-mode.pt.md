<p align="center">
  <sub><a href="../local-mode.md">English</a> · <a href="local-mode.zh-CN.md">中文</a> · <a href="local-mode.ja.md">日本語</a> · <a href="local-mode.ko.md">한국어</a> · <a href="local-mode.es.md">Español</a> · <a href="local-mode.fr.md">Français</a> · Português</sub>
</p>

# Modo local

<p>
  <img src="https://img.shields.io/badge/macOS-Apple%20silicon%20%7C%20Intel-000000?style=for-the-badge&logo=apple&logoColor=white" alt="macOS: Apple silicon, Intel">
  <img src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?style=for-the-badge&logo=data:image/svg%2bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTAgMy40IDkuOCAydjkuNkgwek0xMSAxLjkgMjQgMHYxMS42SDExek0wIDEyLjRoOS44VjIyTDAgMjAuNnpNMTEgMTIuNGgxM1YyNGwtMTMtMS45eiIvPjwvc3ZnPg==" alt="Windows 10, 11">
  <img src="https://img.shields.io/badge/Linux-x64%20%7C%20arm64-FCC624?style=for-the-badge&logo=linux&logoColor=black" alt="Linux: x64, arm64">
</p>

Seus projetos e vídeos ficam no seu computador. Só os seus pedidos aos serviços de IA vão para a internet.

<p align="center">
  <img src="../../assets/features/local-dark.svg" alt="Um terminal roda npm create openslop -y e o OpenSlop abre em localhost:3000 com projetos salvos neste computador" width="100%">
</p>

## Instalação

<table>
<tr>
<td width="50%" valign="middle">

### 1. Instale o Node.js

**[Baixar o Node.js](https://nodejs.org/en/download)**

Clique no botão verde **Windows Installer** ou **macOS Installer**. Abra o arquivo. Clique em **Next** ou **Continuar** até terminar.

**Linux:** rode os comandos no topo dessa página.

</td>
<td width="50%">
  <img src="../../assets/features/local-step-node-light.svg#gh-light-mode-only" alt="No nodejs.org, o botão Windows Installer é clicado, o instalador roda e o Node.js fica instalado" width="100%">
  <img src="../../assets/features/local-step-node-dark.svg#gh-dark-mode-only" alt="No nodejs.org, o botão Windows Installer é clicado, o instalador roda e o Node.js fica instalado" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 2. Windows ou Mac com Intel? Instale o Docker Desktop

**Linux, ou Mac com chip M1 ou mais novo? Pule para o passo 3.**

**[Baixar o Docker Desktop](https://www.docker.com/products/docker-desktop/)**

Instale. Abra. Deixe aberto.

<sub>Não sabe qual é o seu Mac? Menu Apple > **Sobre Este Mac**. Se aparecer **Intel**, você precisa do Docker Desktop.</sub>

</td>
<td width="50%">
  <img src="../../assets/features/local-step-docker-light.svg#gh-light-mode-only" alt="No docker.com, o download para Windows é escolhido e o Docker Desktop abre com o motor rodando" width="100%">
  <img src="../../assets/features/local-step-docker-dark.svg#gh-dark-mode-only" alt="No docker.com, o download para Windows é escolhido e o Docker Desktop abre com o motor rodando" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 3. Abra um terminal

**Windows:** aperte <kbd>⊞ Windows</kbd>, digite `cmd` e aperte <kbd>Enter</kbd>.

**Mac:** aperte <kbd>⌘ Cmd</kbd>+<kbd>Espaço</kbd>, digite `terminal` e aperte <kbd>Enter</kbd>.

**Linux:** abra seu aplicativo de terminal.

</td>
<td width="50%">
  <img src="../../assets/features/local-step-terminal-light.svg#gh-light-mode-only" alt="No Windows, aperte a tecla Windows, digite cmd e aperte Enter. No Mac, aperte Command e Espaço, digite terminal e aperte Enter" width="100%">
  <img src="../../assets/features/local-step-terminal-dark.svg#gh-dark-mode-only" alt="No Windows, aperte a tecla Windows, digite cmd e aperte Enter. No Mac, aperte Command e Espaço, digite terminal e aperte Enter" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 4. Cole isto e aperte Enter

```bash
npm create openslop -y
```

Espere alguns minutos. O OpenSlop abre no seu navegador.

</td>
<td width="50%">
  <img src="../../assets/features/local-step-start-light.svg#gh-light-mode-only" alt="npm create openslop -y é executado em um terminal e o OpenSlop abre no navegador, já com login feito" width="100%">
  <img src="../../assets/features/local-step-start-dark.svg#gh-dark-mode-only" alt="npm create openslop -y é executado em um terminal e o OpenSlop abre no navegador, já com login feito" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 5. Adicione suas chaves de IA

Clique no ícone do seu perfil, depois em **Settings** > **Add providers**, e conecte um provedor com a sua chave. As chaves de que você precisa dependem do que você faz:

- **Tudo:** os 7 tipos: Text, Speech, Images, Videos, Music, Sound e Captions.
- **Vídeos com narração sem rosto:** Text, Speech e Images.
- **Vídeos cinematográficos:** Text, Videos e Music.

</td>
<td width="50%">
  <img src="../../assets/features/local-step-keys-light.svg#gh-light-mode-only" alt="O menu do perfil abre Settings, Add providers lista os provedores e uma chave da Anthropic é colada e conectada" width="100%">
  <img src="../../assets/features/local-step-keys-dark.svg#gh-dark-mode-only" alt="O menu do perfil abre Settings, Add providers lista os provedores e uma chave da Anthropic é colada e conectada" width="100%">
</td>
</tr>
</table>

## Da próxima vez

**Repita os passos 3 e 4.** Se você precisou do Docker Desktop, abra-o primeiro. Seus projetos e chaves continuam lá.

Para parar o OpenSlop, aperte <kbd>Ctrl</kbd>+<kbd>C</kbd> no terminal.

<sub>Instalou o OpenSlop pelo ZIP? Continue usando `npm run local` naquela pasta.</sub>

## Provedores compatíveis

Conecte qualquer um deles com sua própria chave no passo 5.

<img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Anthropic](https://www.anthropic.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cartesia.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/cartesia-white.svg#gh-dark-mode-only" />&nbsp;[Cartesia](https://cartesia.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/elevenlabs.svg" />&nbsp;[ElevenLabs](https://elevenlabs.io/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fal.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fal-white.svg#gh-dark-mode-only" />&nbsp;[fal.ai](https://fal.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openai.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openai-white.svg#gh-dark-mode-only" />&nbsp;[OpenAI](https://openai.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/runware.svg" />&nbsp;[Runware](https://runware.ai/)

## Agentes compatíveis

Use seu próprio agente de programação para criar vídeos no OpenSlop de graça, no seu computador: adicione `http://localhost:3000/api/mcp` como servidor MCP. [Como conectar](../agents.md).

<img height="16" valign="middle" alt="" src="../../public/logos/amp.svg" />&nbsp;[Amp](https://ampcode.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/antigravity.svg" />&nbsp;[Antigravity CLI](https://antigravity.google/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Claude Code](https://claude.com/product/claude-code) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/codex.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/codex-white.svg#gh-dark-mode-only" />&nbsp;[Codex](https://openai.com/codex) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cursor.svg" />&nbsp;[Cursor](https://cursor.com/cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/droid.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/droid-white.svg#gh-dark-mode-only" />&nbsp;[Droid](https://www.factory.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fx.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fx-white.svg#gh-dark-mode-only" />&nbsp;[fx](https://fx.sh/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/gemini.svg" />&nbsp;[Gemini CLI](https://github.com/google-gemini/gemini-cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/copilot.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/copilot-white.svg#gh-dark-mode-only" />&nbsp;[GitHub Copilot](https://github.com/features/copilot) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/grok.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/grok-white.svg#gh-dark-mode-only" />&nbsp;[Grok](https://x.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/hermes.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/hermes-white.svg#gh-dark-mode-only" />&nbsp;[Hermes](https://github.com/NousResearch/hermes-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kimi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/kimi-white.svg#gh-dark-mode-only" />&nbsp;[Kimi Code](https://www.kimi.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kiro.svg" />&nbsp;[Kiro](https://kiro.dev/cli/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/mastracode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/mastracode-white.svg#gh-dark-mode-only" />&nbsp;[Mastra Code](https://mastra.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vibe.svg" />&nbsp;[Mistral Vibe](https://mistral.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/muse.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/muse-white.svg#gh-dark-mode-only" />&nbsp;[Muse Code](https://developer.meta.com/ai/products/muse-code/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Oh My Pi](https://github.com/can1357/oh-my-pi) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/opencode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/opencode-white.svg#gh-dark-mode-only" />&nbsp;[OpenCode](https://opencode.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Pi](https://github.com/badlogic/pi-mono/tree/main/packages/coding-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vscode.svg" />&nbsp;[VS Code](https://code.visualstudio.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/windsurf.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/windsurf-white.svg#gh-dark-mode-only" />&nbsp;[Windsurf](https://windsurf.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/zed.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/zed-white.svg#gh-dark-mode-only" />&nbsp;[Zed](https://zed.dev/)

## Modo local ou online

|                  | Modo local                                       | Online em [app.openslop.ai](https://app.openslop.ai)            |
| ---------------- | ------------------------------------------------ | --------------------------------------------------------------- |
| Quem pode usar   | Qualquer pessoa, hoje                            | Só com convite, [entre na lista de espera](https://openslop.ai) |
| Instalação       | Node.js, e Docker Desktop em alguns computadores | Nada                                                            |
| Login            | Automático, um usuário                           | Sua conta                                                       |
| Projetos e mídia | No seu computador                                | Na nuvem                                                        |
| Modelos de IA    | Suas próprias chaves                             | Modelos hospedados, mais suas próprias chaves                   |
| Exportar vídeo   | Renderizado no seu computador                    | Renderizado na nuvem                                            |

## Se algo der errado

| O terminal mostra                                              | Faça isto                                                                         |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `OpenSlop needs Node.js 22 or newer`, ou não encontra o `npm`  | Repita o passo 1. Depois abra um terminal novo e rode o mesmo comando de novo     |
| `` `npx supabase start …` failed `` (Windows ou Mac com Intel) | Abra o Docker Desktop, espere o motor rodar e rode o mesmo comando de novo        |
| Qualquer outra coisa                                           | Pergunte no [Discord](https://discord.gg/zeP5482ced) com o que o terminal mostrou |

<details>
<summary>O que é baixado</summary>

Na primeira vez, `npm create openslop -y` baixa:

- **OpenSlop**: o app, em uma pasta nova `openslop` dentro da sua pasta de usuário.
- **Supabase**: o banco de dados e o armazenamento de arquivos, em `~/.supabase/cache`. No Windows e em Mac com Intel, fica guardado dentro do Docker Desktop.
- **Chrome Headless Shell**: transforma seu projeto em um arquivo de vídeo. Fica em `openslop/node_modules/.remotion`.

</details>

> Vai programar no OpenSlop? Para desenvolver com serviços hospedados, veja [Desenvolver com um projeto Supabase](../../CONTRIBUTING.md#develop-against-a-supabase-project).
