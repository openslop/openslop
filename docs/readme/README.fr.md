<p align="center">
  <img src="../../assets/openslop-lockup-animated-light.svg#gh-light-mode-only" alt="OpenSlop" width="560">
  <img src="../../assets/openslop-lockup-animated-dark.svg#gh-dark-mode-only" alt="OpenSlop" width="560">
</p>

<p align="center"><b>Le studio de production IA open source.</b><br>Discutez et obtenez des films, séries, livres audio, clips musicaux, documentaires, drames et bien plus, prêts à publier.</p>

<p align="center">
  <a href="https://openslop.ai"><img src="https://img.shields.io/badge/status-private%20beta-6b6bcf?style=flat" alt="Statut : bêta privée"></a>
  <a href="local-mode.fr.md"><img src="https://img.shields.io/badge/runs%20on-macOS%20%7C%20Windows%20%7C%20Linux-555555?style=flat" alt="Fonctionne sur macOS, Windows et Linux"></a>
  <a href="https://github.com/openslop/openslop/actions/workflows/ci.yml?query=branch%3Amaster"><img src="https://github.com/openslop/openslop/actions/workflows/ci.yml/badge.svg?branch=master" alt="CI"></a>
  <a href="../../LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue?style=flat" alt="Licence : Apache-2.0"></a>
  <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-16-black?style=flat&logo=next.js" alt="Next.js 16"></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=white" alt="React 19"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript&logoColor=white" alt="TypeScript 5"></a>
  <a href="https://supabase.com"><img src="https://img.shields.io/badge/Supabase-3ECF8E?style=flat&logo=supabase&logoColor=white" alt="Supabase"></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"></a>
  <a href="https://discord.gg/zeP5482ced"><img src="https://img.shields.io/badge/Discord-Join-5865F2?style=flat&logo=discord&logoColor=white" alt="Discord"></a>
</p>

<p align="center">
  <sub><a href="../../README.md">English</a> · <a href="README.zh-CN.md">中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a> · <a href="README.es.md">Español</a> · Français · <a href="README.pt.md">Português</a></sub>
</p>

<p align="center">
  <a href="https://openslop.ai"><b>openslop.ai</b></a>
  &nbsp;·&nbsp;
  <a href="https://app.openslop.ai">app.openslop.ai</a>
</p>

<p align="center">
  <img src="../../assets/openslop-hero-light.svg#gh-light-mode-only" alt="OpenSlop - le studio de production IA open source" width="100%">
  <img src="../../assets/openslop-hero-dark.svg#gh-dark-mode-only" alt="OpenSlop - le studio de production IA open source" width="100%">
</p>

---

> **Bêta privée.** Sur invitation uniquement pour le moment.
> [Inscrivez-vous sur la liste d'attente sur openslop.ai](https://openslop.ai), ou [utilisez le mode local](local-mode.fr.md) pour le lancer dès aujourd'hui sur votre ordinateur.

## Aperçu

OpenSlop relie tous vos modèles préférés dans un seul flux de travail, quel que soit le fournisseur et où qu'ils tournent, pour que vous puissiez faire de belles vidéos en quelques minutes, sans plus jongler entre dix onglets. Vous apportez vos comptes IA, OpenSlop apporte le flux de travail. C'est tout.

Ça tourne dans votre navigateur, rien à installer. Open source, gratuit pour toujours. Construit par des ingénieurs venus de Meta, Google, Stripe et Dropbox.

## Démarrer

Vous pouvez utiliser OpenSlop de deux façons :

- **En ligne** sur [app.openslop.ai](https://app.openslop.ai). Rien à installer. C'est sur invitation pour l'instant, alors [inscrivez-vous sur la liste d'attente](https://openslop.ai).
- **Mode local** sur votre propre ordinateur. [Suivez le guide d'installation →](local-mode.fr.md)

Vous travaillez sur le code ? Préparez un environnement de développement avec [CONTRIBUTING.md](../../CONTRIBUTING.md#setup).

## Fonctionnalités

<table>
<tr>
<td width="50%" valign="middle">

### Décrivez votre vidéo

Tapez une ligne. Choisissez 16:9 ou 9:16, une langue, un modèle et une durée, ou collez un script que vous avez déjà. Sept modèles sont là si vous avez besoin d'un coup de pouce.

[Le composeur →](../../app/components/copilot/composer-copilot.tsx)

</td>
<td width="50%">
  <img src="../../assets/features/describe-dark.svg" alt="La zone de prompt fait défiler des exemples d'idées, puis une ligne est tapée et envoyée" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Sloppy l'écrit avec vous

Le copilote vit dans le panneau de gauche. Il lit le script, structure l'histoire, écrit les scènes et ajuste les cartes vidéo au dialogue. Tout ce qu'il fait atterrit sur le canevas sous vos yeux.

[Comment un tour fonctionne →](../../ARCHITECTURE.md#sloppy)

</td>
<td width="50%">
  <img src="../../assets/features/sloppy-dark.svg" alt="Sloppy réfléchit, lit, structure, écrit un script, et des scènes apparaissent sur le canevas" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Un storyboard, pas une zone de prompt

Chaque scène est une pile de cartes : voix, image, vidéo, son, musique. Modifiez n'importe quel prompt, choisissez un modèle par carte, glissez pour réordonner, et insérez là où vous survolez.

[Le modèle de document →](../../lib/canvas)

</td>
<td width="50%">
  <img src="../../assets/features/canvas-dark.svg" alt="Survoler une ligne ouvre le menu d'insertion avec les cinq types d'éléments et une nouvelle carte Sound apparaît" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Un clic génère tout

Generate all (tout générer) met chaque élément en file d'attente et lance d'abord les dépendances : la carte vidéo dont une scène continue avant la scène elle-même, un avatar avant l'image où il apparaît. Changez un prompt plus tard et la carte affiche **Stale** (obsolète) et pourquoi.

[Le graphe de génération →](../../ARCHITECTURE.md#canvas-and-generation)

</td>
<td width="50%">
  <img src="../../assets/features/generate-dark.svg" alt="Generate all lance la file, les aperçus se remplissent, et un prompt modifié est marqué Stale avec une raison" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Lecteur et timeline

Regardez le montage se remplir, sous-titres mot par mot. Cinq pistes en dessous : sous-titres, visuels, voix, effets, musique. Parcourez la règle, sautez de scène en scène, ou passez à la bande storyboard.

[Le lecteur →](../../app/components/player)

</td>
<td width="50%">
  <img src="../../assets/features/timeline-dark.svg" alt="Le lecteur joue avec des sous-titres mot par mot pendant que la tête de lecture balaie une timeline à cinq pistes" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Apportez vos propres clés

Les modèles hébergés viennent avec votre compte. Collez une clé Anthropic, OpenRouter, OpenAI, fal.ai, Runware, Cartesia ou ElevenLabs et leurs modèles apparaissent dans chaque sélecteur. Les clés vivent dans Supabase Vault et n'atteignent jamais le navigateur.

[Modèles et clés de fournisseurs →](../../ARCHITECTURE.md#models-and-keys)

</td>
<td width="50%">
  <img src="../../assets/features/providers-dark.svg" alt="Une clé Cartesia est collée et validée, passant de Unverified à Connected" width="100%">
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Lancez-le sur votre ordinateur

Utilisez OpenSlop sur votre propre Mac, PC Windows ou Linux. Vos projets et vos vidéos restent chez vous.

[Mode local →](local-mode.fr.md)

</td>
<td width="50%">
  <img src="../../assets/features/local-dark.svg" alt="Un terminal lance npm run local, puis OpenSlop s'ouvre sur localhost:3000 avec des projets enregistrés sur cet ordinateur" width="100%">
</td>
</tr>
</table>

**Aussi dans la boîte :**

- **[Sous-titres](../../app/components/canvas/panel/captions-panel.tsx)** — Cinq préréglages, plus de 240 polices Google Fonts, une longueur de ligne réglable, et chaque couleur, bordure et placement est à vous de changer.
- **[Export jusqu'en 4K](../../app/components/player/export-button.tsx)** — Rend sur Remotion Lambda en morceaux parallèles et vous livre un MP4.
- **[Historique des versions](../../app/components/canvas/panel/canvas-history-panel.tsx)** — Sauvegarde automatique pendant que vous travaillez, regroupée en points de contrôle. Consultez n'importe quelle version et restaurez-la.
- **[Personnages et style graphique](../../app/components/canvas/elements/asset-strip.tsx)** — Nommez un personnage une fois et chaque image, réplique et avatar reste cohérent.
- **[Modèles](../../lib/templates/templates.ts)** — POV Life, Sleep Story, True Crime, et plus. Chacun amorce un style, ses personnages et une durée.
- **[Mocks pour le développement](../../.env.example)** — Laissez une clé de fournisseur vide et ses appels retombent sur des résultats préenregistrés, pour que vous puissiez développer sans payer.

## Fournisseurs pris en charge

Utilisez vos propres comptes. Vous voulez un fournisseur qui n'est pas dans la liste ? [Ouvrez une issue](https://github.com/openslop/openslop/issues/new/choose) et dites-nous lequel.

<img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Anthropic](https://www.anthropic.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cartesia.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/cartesia-white.svg#gh-dark-mode-only" />&nbsp;[Cartesia](https://cartesia.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/elevenlabs.svg" />&nbsp;[ElevenLabs](https://elevenlabs.io/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fal.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fal-white.svg#gh-dark-mode-only" />&nbsp;[fal.ai](https://fal.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openai.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openai-white.svg#gh-dark-mode-only" />&nbsp;[OpenAI](https://openai.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openrouter.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openrouter-white.svg#gh-dark-mode-only" />&nbsp;[OpenRouter](https://openrouter.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/runware.svg" />&nbsp;[Runware](https://runware.ai/)

## Agents pris en charge

Vous n'avez pas besoin d'un agent pour utiliser OpenSlop. Mais si vous le souhaitez, vous pouvez connecter le vôtre via MCP et créer des vidéos avec lui gratuitement, en ligne sur [app.openslop.ai](https://app.openslop.ai) ou [sur votre ordinateur](local-mode.fr.md). [Voici comment](../agents.md).

<img height="16" valign="middle" alt="" src="../../public/logos/amp.svg" />&nbsp;[Amp](https://ampcode.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/antigravity.svg" />&nbsp;[Antigravity CLI](https://antigravity.google/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/openai.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/openai-white.svg#gh-dark-mode-only" />&nbsp;[ChatGPT](https://chatgpt.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Claude Code](https://claude.com/product/claude-code) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/claude.svg" />&nbsp;[Claude Desktop](https://claude.ai/download) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/codex.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/codex-white.svg#gh-dark-mode-only" />&nbsp;[Codex](https://openai.com/codex) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/cursor.svg" />&nbsp;[Cursor](https://cursor.com/cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/devin.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/devin-white.svg#gh-dark-mode-only" />&nbsp;[Devin](https://devin.ai/cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/droid.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/droid-white.svg#gh-dark-mode-only" />&nbsp;[Droid](https://www.factory.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/fx.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/fx-white.svg#gh-dark-mode-only" />&nbsp;[fx](https://fx.sh/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/gemini.svg" />&nbsp;[Gemini CLI](https://github.com/google-gemini/gemini-cli) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/copilot.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/copilot-white.svg#gh-dark-mode-only" />&nbsp;[GitHub Copilot](https://github.com/features/copilot) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/grok.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/grok-white.svg#gh-dark-mode-only" />&nbsp;[Grok](https://x.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/hermes.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/hermes-white.svg#gh-dark-mode-only" />&nbsp;[Hermes](https://github.com/NousResearch/hermes-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kimi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/kimi-white.svg#gh-dark-mode-only" />&nbsp;[Kimi Code](https://www.kimi.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/kiro.svg" />&nbsp;[Kiro](https://kiro.dev/cli/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/mastracode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/mastracode-white.svg#gh-dark-mode-only" />&nbsp;[Mastra Code](https://mastra.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vibe.svg" />&nbsp;[Mistral Vibe](https://mistral.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/muse.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/muse-white.svg#gh-dark-mode-only" />&nbsp;[Muse Code](https://developer.meta.com/ai/products/muse-code/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Oh My Pi](https://github.com/can1357/oh-my-pi) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/opencode.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/opencode-white.svg#gh-dark-mode-only" />&nbsp;[OpenCode](https://opencode.ai/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/pi.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/pi-white.svg#gh-dark-mode-only" />&nbsp;[Pi](https://github.com/badlogic/pi-mono/tree/main/packages/coding-agent) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/vscode.svg" />&nbsp;[VS Code](https://code.visualstudio.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/windsurf.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/windsurf-white.svg#gh-dark-mode-only" />&nbsp;[Windsurf](https://windsurf.com/) &nbsp;·&nbsp; <img height="16" valign="middle" alt="" src="../../public/logos/zed.svg#gh-light-mode-only" /><img height="16" valign="middle" alt="" src="../../public/logos/zed-white.svg#gh-dark-mode-only" />&nbsp;[Zed](https://zed.dev/)

## Stack technique

| Couche     | Techno                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------ |
| Framework  | [Next.js 16](https://nextjs.org) (App Router)                                                                |
| Langage    | [TypeScript 5](https://www.typescriptlang.org)                                                               |
| UI         | [React 19](https://react.dev), [Tailwind CSS 4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) |
| Auth + BDD | [Supabase](https://supabase.com) (Auth, Postgres, RLS)                                                       |
| Vidéo      | [Remotion 4](https://remotion.dev) (composition, rendu, lecteur)                                             |
| Stockage   | [Vercel Blob](https://vercel.com/docs/storage/vercel-blob) (stockage des ressources générées)                |

## Structure du projet

L'organisation du code et la façon dont ses couches s'articulent : [`ARCHITECTURE.md`](../../ARCHITECTURE.md#project-structure).

## Scripts

| Commande                  | Ce qu'elle fait                                      |
| ------------------------- | ---------------------------------------------------- |
| `npm run dev`             | Démarre le serveur de développement                  |
| `npm run local`           | Lance le mode local                                  |
| `npm run build`           | Build de production                                  |
| `npm run lint`            | ESLint                                               |
| `npm run format:check`    | Vérification Prettier                                |
| `npm run typecheck`       | Vérification TypeScript                              |
| `npm run knip`            | Vérification du code mort                            |
| `npm run test:run`        | Lance les tests une fois (Vitest)                    |
| `npm run test:e2e`        | Tests de fumée (Playwright)                          |
| `npm run db:push`         | Pousse les migrations vers votre projet Supabase lié |
| `npm run remotion:studio` | Ouvre Remotion Studio                                |

<details>
<summary><strong>FAQ</strong></summary>
<br />

<details>
<summary>OpenSlop est-il gratuit ?</summary>
<br />

Oui. Il est open source sous [licence Apache 2.0](../../LICENSE). En ligne, les modèles hébergés sont inclus avec votre compte. En mode local, vous utilisez vos propres clés d'IA.

</details>

<details>
<summary>Faut-il une invitation ?</summary>
<br />

Seulement pour l'application en ligne. Le [mode local](local-mode.fr.md) fonctionne dès aujourd'hui sur votre Mac, Windows ou Linux.

</details>

<details>
<summary>Quels modèles d'IA puis-je utiliser ?</summary>
<br />

Images de Runware, vidéo de Runware et fal.ai, voix de Cartesia, musique et effets sonores d'ElevenLabs, et Claude d'Anthropic, GPT d'OpenAI, ou Claude, GPT, Gemini et d'autres via OpenRouter pour l'écriture. Vous choisissez le modèle de chaque carte.

</details>

<details>
<summary>Puis-je utiliser un script que j'ai déjà ?</summary>
<br />

Oui. Collez-le dans la zone de saisie au lieu d'une idée en une ligne.

</details>

<details>
<summary>Où sont stockés mes projets et vidéos ?</summary>
<br />

En ligne, dans le cloud avec votre compte. En mode local, sur votre ordinateur, et seules vos requêtes aux services d'IA passent par internet.

</details>

<details>
<summary>Comment récupérer la vidéo finie ?</summary>
<br />

Cliquez sur **Export** pour un MP4 jusqu'en 4K. Le rendu se fait dans le cloud en ligne, ou sur votre ordinateur en mode local.

</details>

<details>
<summary>Et si je modifie un prompt après la génération ?</summary>
<br />

La carte affiche **Stale** et la raison, pour savoir quoi régénérer.

</details>

<details>
<summary>Où trouver de l'aide ?</summary>
<br />

Demandez sur [Discord](https://discord.gg/zeP5482ced) ou écrivez à [hi@openslop.ai](mailto:hi@openslop.ai).

</details>

</details>

## Contribuer

Les contributions sont les bienvenues. Voir [`CONTRIBUTING.md`](../../CONTRIBUTING.md) pour l'installation, la séquence de vérifications, et ce que nous attendons d'une PR.

## Communauté

<p align="center">
  <a href="https://discord.gg/zeP5482ced"><img src="https://img.shields.io/badge/Discord-Join%20the%20community-5865F2?style=flat&logo=discord&logoColor=white" alt="Rejoignez notre communauté Discord"></a>
</p>

Des questions, des idées, ou juste envie de passer ? [Rejoignez notre Discord](https://discord.gg/zeP5482ced) ou [écrivez-nous](mailto:hi@openslop.ai).

Tout le monde dans la communauté est tenu de suivre notre [Code de conduite](../../CODE_OF_CONDUCT.md). Pour signaler un problème, écrivez à [hi@openslop.ai](mailto:hi@openslop.ai).

<a href="https://github.com/openslop/openslop/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=openslop/openslop" alt="Contributeurs OpenSlop">
</a>

## Historique des étoiles

<p align="center">
  <a href="https://api.star-history.com/svg?repos=openslop/openslop&type=Date#gh-light-mode-only"><img src="https://api.star-history.com/svg?repos=openslop/openslop&type=Date#gh-light-mode-only" alt="Graphique de l'historique des étoiles GitHub pour openslop/openslop" width="880"></a>
  <a href="https://api.star-history.com/svg?repos=openslop/openslop&type=Date&theme=dark#gh-dark-mode-only"><img src="https://api.star-history.com/svg?repos=openslop/openslop&type=Date&theme=dark#gh-dark-mode-only" alt="Graphique de l'historique des étoiles GitHub pour openslop/openslop" width="880"></a>
</p>

## Licence

Sous [licence Apache 2.0](../../LICENSE).
