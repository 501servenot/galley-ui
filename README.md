<p align="center">
  <a href="https://www.promptgalley.store/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/banner-dark.png">
      <source media="(prefers-color-scheme: light)" srcset="./.github/assets/banner-light.png">
      <img alt="Galley UI: free React components with motion built in, each with the prompt that builds it." src="./.github/assets/banner-light.png" width="100%">
    </picture>
  </a>
</p>

<p align="center">
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-111111?style=flat-square"></a>
  <a href="#install"><img alt="shadcn registry: @galley" src="https://img.shields.io/badge/shadcn%20registry-%40galley-111111?style=flat-square"></a>
  <img alt="23 components" src="https://img.shields.io/badge/components-23-7747ff?style=flat-square">
  <img alt="23 prompts" src="https://img.shields.io/badge/prompts-23-7747ff?style=flat-square">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-111111?style=flat-square">
  <img alt="No dependencies" src="https://img.shields.io/badge/dependencies-none-111111?style=flat-square">
</p>

<p align="center">
  <a href="https://www.promptgalley.store/"><b>Website</b></a>
  &nbsp;·&nbsp;
  <a href="https://www.promptgalley.store/prompts"><b>Components</b></a>
  &nbsp;·&nbsp;
  <a href="https://www.promptgalley.store/guides"><b>Guides</b></a>
  &nbsp;·&nbsp;
  <a href="#install"><b>Install</b></a>
  &nbsp;·&nbsp;
  <a href="#prompts"><b>Prompts</b></a>
  &nbsp;·&nbsp;
  <a href="https://www.promptgalley.store/pricing"><b>Pro</b></a>
</p>

Galley UI is the free, open-source part of [Prompt Galley](https://www.promptgalley.store/): **23 React components, each with the prompt that builds it.** Every component is one dependency-free `.tsx` file with its CSS inside, both themes, and a reduced-motion path. Install one with the shadcn CLI or copy the file. Every one has a live preview on [promptgalley.store](https://www.promptgalley.store/prompts).

This repository is generated from the site, so the files here are exactly what the site's Code tab shows and what the CLI installs.

## Showcase

Recorded live from [promptgalley.store](https://www.promptgalley.store/prompts). Items marked <sup>Pro</sup> are part of [Galley Pro](https://www.promptgalley.store/pricing) and are not in this repository; everything else is here, free.

<table>
<tr>
<td width="50%" valign="top">
<a href="https://www.promptgalley.store/prompts/pixel-jelly"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/pixel-jelly-dark.webp">
<img alt="Pixel jelly: An assistant card with a long, leaning jellyfish of dithered pixels that glides on one surface with the copy." src="./.github/assets/showcase/pixel-jelly-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/pixel-jelly"><b>Pixel jelly</b></a><br>
<sub>An assistant card with a long, leaning jellyfish of dithered pixels that glides on one surface with the copy.</sub><br><sub><a href="components/pixel-jelly/pixel-jelly.tsx">Source</a> · <a href="prompts/pixel-jelly.md">Prompt</a></sub>
</td>
<td width="50%" valign="top">
<a href="https://www.promptgalley.store/prompts/widgets/model-picker"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/model-picker-dark.webp">
<img alt="Model picker: A pill that grows into its own panel: providers on a rail, their models, a thinking dial with stops, and one sentence on what the choice costs." src="./.github/assets/showcase/model-picker-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/widgets/model-picker"><b>Model picker</b></a> <sup><a href="https://www.promptgalley.store/pricing">Pro</a></sup><br>
<sub>A pill that grows into its own panel: providers on a rail, their models, a thinking dial with stops, and one sentence on what the choice costs.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://www.promptgalley.store/prompts/widgets/agent-team"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/agent-team-dark.webp">
<img alt="Agent team: A multi-agent run as a live flow: who does what, what they hand each other, and how the work moves to a merged result." src="./.github/assets/showcase/agent-team-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/widgets/agent-team"><b>Agent team</b></a> <sup><a href="https://www.promptgalley.store/pricing">Pro</a></sup><br>
<sub>A multi-agent run as a live flow: who does what, what they hand each other, and how the work moves to a merged result.</sub>
</td>
<td width="50%" valign="top">
<a href="https://www.promptgalley.store/prompts/spotlight-card"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/spotlight-card-dark.webp">
<img alt="Spotlight card: A week of bars that deepen as they rise, with a number that rolls to the hovered day." src="./.github/assets/showcase/spotlight-card-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/spotlight-card"><b>Spotlight card</b></a><br>
<sub>A week of bars that deepen as they rise, with a number that rolls to the hovered day.</sub><br><sub><a href="components/spotlight-card/spotlight-card.tsx">Source</a> · <a href="prompts/spotlight-card.md">Prompt</a></sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://www.promptgalley.store/prompts/widgets/llm-rank"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/llm-rank-dark.webp">
<img alt="LLM rank: A model leaderboard: rank by one benchmark, plot two, or turn three in a 3D box, with every model gliding between the views." src="./.github/assets/showcase/llm-rank-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/widgets/llm-rank"><b>LLM rank</b></a> <sup><a href="https://www.promptgalley.store/pricing">Pro</a></sup><br>
<sub>A model leaderboard: rank by one benchmark, plot two, or turn three in a 3D box, with every model gliding between the views.</sub>
</td>
<td width="50%" valign="top">
<a href="https://www.promptgalley.store/prompts/dot-globe"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/dot-globe-dark.webp">
<img alt="Dot globe: A draggable 3D globe of land dots in one colour, with marker capsules and flight-path routes." src="./.github/assets/showcase/dot-globe-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/dot-globe"><b>Dot globe</b></a><br>
<sub>A draggable 3D globe of land dots in one colour, with marker capsules and flight-path routes.</sub><br><sub><a href="components/dot-globe/dot-globe.tsx">Source</a> · <a href="prompts/dot-globe.md">Prompt</a></sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://www.promptgalley.store/prompts/ascii-donut"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/ascii-donut-dark.webp">
<img alt="ASCII donut: A torus drawn in characters, lit by a moving light." src="./.github/assets/showcase/ascii-donut-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/ascii-donut"><b>ASCII donut</b></a><br>
<sub>A torus drawn in characters, lit by a moving light.</sub><br><sub><a href="components/ascii-donut/ascii-donut.tsx">Source</a> · <a href="prompts/ascii-donut.md">Prompt</a></sub>
</td>
<td width="50%" valign="top">
<a href="https://www.promptgalley.store/prompts/scramble-text"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/scramble-text-dark.webp">
<img alt="Scramble reveal: A headline that decodes itself one character at a time." src="./.github/assets/showcase/scramble-text-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/scramble-text"><b>Scramble reveal</b></a><br>
<sub>A headline that decodes itself one character at a time.</sub><br><sub><a href="components/scramble-text/scramble-text.tsx">Source</a> · <a href="prompts/scramble-text.md">Prompt</a></sub>
</td>
</tr>
</table>

## Install

Straight from a component's URL, with the [shadcn CLI](https://ui.shadcn.com/docs/cli). No token, no account:

```bash
npx shadcn@latest add https://www.promptgalley.store/r/gradient-mesh.json
```

Or register the namespace once in `components.json` and add components by name:

```json
{
  "registries": {
    "@galley": "https://www.promptgalley.store/r/{name}.json"
  }
}
```

```bash
npx shadcn@latest add @galley/gradient-mesh @galley/dot-globe
```

Files land in `components/galley/`. Or copy a file from `components/<name>/` by hand; there is nothing else to set up.

```tsx
import { GradientMesh } from "@/components/galley/gradient-mesh";

export default function Page() {
  return <GradientMesh />;
}
```

Requirements: React 19 and TypeScript. Next.js (App Router) or Vite. No Tailwind, no animation library.

## Prompts

`prompts/<name>.md` is the prompt behind each component. Paste it into Claude, ChatGPT, Cursor or v0 to get the component, or change the bracketed values (`[accent]`, `[speed]`, …) to get your own variant.

## Guides

Field notes and architecture guides on [promptgalley.store](https://www.promptgalley.store/):

- [**React AI Agent UI Components: Chat, Tool Calls & Multi-Agent Flows**](https://www.promptgalley.store/guides/react-ai-agent-ui-components) — Eight essential React AgentUI patterns (streaming chat, tool chips, git branch graphs, context panels, and model pickers).
- [**How to Use UI Component Prompts in Cursor, Claude Code & v0**](https://www.promptgalley.store/guides/cursor-claude-code-ui-prompts) — Why structured component specs help coding agents hit exact motion, layout, and accessibility targets on the first try.
- [**Galley vs. 21st.dev, Aceternity UI & Magic UI**](https://www.promptgalley.store/guides/galley-vs-21st-dev-aceternity-magic-ui) — Prompt-first, zero-dependency components compared with traditional copy-paste UI libraries.

Browse all guides at [promptgalley.store/guides](https://www.promptgalley.store/guides).

## Components

### ASCII

<table>
<tr>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/ascii-donut"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/ascii-donut-dark.webp">
<img alt="ASCII donut: A torus drawn in characters, lit by a moving light." src="./.github/assets/thumbs/ascii-donut-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/ascii-donut"><b>ASCII donut</b></a><br>
<sub>A torus drawn in characters, lit by a moving light.</sub><br><sub><a href="components/ascii-donut/ascii-donut.tsx">Source</a> · <a href="prompts/ascii-donut.md">Prompt</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/ascii-rain"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/ascii-rain-dark.webp">
<img alt="ASCII rain: Columns of glyphs that fall, fade, and never repeat in step." src="./.github/assets/thumbs/ascii-rain-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/ascii-rain"><b>ASCII rain</b></a><br>
<sub>Columns of glyphs that fall, fade, and never repeat in step.</sub><br><sub><a href="components/ascii-rain/ascii-rain.tsx">Source</a> · <a href="prompts/ascii-rain.md">Prompt</a></sub>
</td>
</tr>
</table>

### Text

<table>
<tr>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/scramble-text"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/scramble-text-dark.webp">
<img alt="Scramble reveal: A headline that decodes itself one character at a time." src="./.github/assets/thumbs/scramble-text-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/scramble-text"><b>Scramble reveal</b></a><br>
<sub>A headline that decodes itself one character at a time.</sub><br><sub><a href="components/scramble-text/scramble-text.tsx">Source</a> · <a href="prompts/scramble-text.md">Prompt</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/terminal-typewriter"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/terminal-typewriter-dark.webp">
<img alt="Terminal typewriter: Commands that type, pause, and answer like a real shell." src="./.github/assets/thumbs/terminal-typewriter-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/terminal-typewriter"><b>Terminal typewriter</b></a><br>
<sub>Commands that type, pause, and answer like a real shell.</sub><br><sub><a href="components/terminal-typewriter/terminal-typewriter.tsx">Source</a> · <a href="prompts/terminal-typewriter.md">Prompt</a></sub>
</td>
</tr>
</table>

### Motion

<table>
<tr>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/gradient-mesh"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/gradient-mesh-dark.webp">
<img alt="Gradient mesh: Soft color fields that drift under a grain layer." src="./.github/assets/thumbs/gradient-mesh-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/gradient-mesh"><b>Gradient mesh</b></a><br>
<sub>Soft color fields that drift under a grain layer.</sub><br><sub><a href="components/gradient-mesh/gradient-mesh.tsx">Source</a> · <a href="prompts/gradient-mesh.md">Prompt</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/logo-marquee"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/logo-marquee-dark.webp">
<img alt="Logo marquee: An endless row that slows down when you point at it." src="./.github/assets/thumbs/logo-marquee-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/logo-marquee"><b>Logo marquee</b></a><br>
<sub>An endless row that slows down when you point at it.</sub><br><sub><a href="components/logo-marquee/logo-marquee.tsx">Source</a> · <a href="prompts/logo-marquee.md">Prompt</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/spotlight-card"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/spotlight-card-dark.webp">
<img alt="Spotlight card: A week of bars that deepen as they rise, with a number that rolls to the hovered day." src="./.github/assets/thumbs/spotlight-card-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/spotlight-card"><b>Spotlight card</b></a><br>
<sub>A week of bars that deepen as they rise, with a number that rolls to the hovered day.</sub><br><sub><a href="components/spotlight-card/spotlight-card.tsx">Source</a> · <a href="prompts/spotlight-card.md">Prompt</a></sub>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/edge-glow"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/edge-glow-dark.webp">
<img alt="Edge glow: A flowing rim of light around the screen, like a device assistant listening." src="./.github/assets/thumbs/edge-glow-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/edge-glow"><b>Edge glow</b></a><br>
<sub>A flowing rim of light around the screen, like a device assistant listening.</sub><br><sub><a href="components/edge-glow/edge-glow.tsx">Source</a> · <a href="prompts/edge-glow.md">Prompt</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/pixel-deploy"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/pixel-deploy-dark.webp">
<img alt="Pixel deploy: A deploy card that breaks into a coloured pixel wave and settles into the live release." src="./.github/assets/thumbs/pixel-deploy-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/pixel-deploy"><b>Pixel deploy</b></a><br>
<sub>A deploy card that breaks into a coloured pixel wave and settles into the live release.</sub><br><sub><a href="components/pixel-deploy/pixel-deploy.tsx">Source</a> · <a href="prompts/pixel-deploy.md">Prompt</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/pixel-jelly"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/pixel-jelly-dark.webp">
<img alt="Pixel jelly: An assistant card with a long, leaning jellyfish of dithered pixels that glides on one surface with the copy." src="./.github/assets/thumbs/pixel-jelly-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/pixel-jelly"><b>Pixel jelly</b></a><br>
<sub>An assistant card with a long, leaning jellyfish of dithered pixels that glides on one surface with the copy.</sub><br><sub><a href="components/pixel-jelly/pixel-jelly.tsx">Source</a> · <a href="prompts/pixel-jelly.md">Prompt</a></sub>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<br><a href="https://www.promptgalley.store/prompts/mini-scene"><b>Mini scene</b></a><br>
<sub>Tiny looping UI scenes on a soft sky: copy, send, upload, like, search, toggle, notify, and play.</sub><br><sub><a href="components/mini-scene/mini-scene.tsx">Source</a> · <a href="prompts/mini-scene.md">Prompt</a></sub>
</td>
<td width="33%" valign="top">
<br><a href="https://www.promptgalley.store/prompts/liquid-button"><b>Liquid button</b></a><br>
<sub>A WebGL2 liquid glass button: clear glass refracts the backdrop at its bezel, tinted glass takes your colour, and an async action pulls a floating glass droplet into the body.</sub><br><sub><a href="components/liquid-button/liquid-button.tsx">Source</a> · <a href="prompts/liquid-button.md">Prompt</a></sub>
</td>
</tr>
</table>

### Canvas

<table>
<tr>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/dot-globe"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/dot-globe-dark.webp">
<img alt="Dot globe: A draggable 3D globe of land dots in one colour, with marker capsules and flight-path routes." src="./.github/assets/thumbs/dot-globe-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/dot-globe"><b>Dot globe</b></a><br>
<sub>A draggable 3D globe of land dots in one colour, with marker capsules and flight-path routes.</sub><br><sub><a href="components/dot-globe/dot-globe.tsx">Source</a> · <a href="prompts/dot-globe.md">Prompt</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/flow-field"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/flow-field-dark.webp">
<img alt="Flow field: Particles that trace a slowly changing current." src="./.github/assets/thumbs/flow-field-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/flow-field"><b>Flow field</b></a><br>
<sub>Particles that trace a slowly changing current.</sub><br><sub><a href="components/flow-field/flow-field.tsx">Source</a> · <a href="prompts/flow-field.md">Prompt</a></sub>
</td>
</tr>
</table>

### Agent status

One component, `thinking-orbs`, with a different default `state` for each.

<table>
<tr>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/agent-idle"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/agent-idle-dark.webp">
<img alt="Idle: A quiet sphere of dots that turns slowly and breathes." src="./.github/assets/thumbs/agent-idle-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/agent-idle"><b>Idle</b></a><br>
<sub>A quiet sphere of dots that turns slowly and breathes.</sub><br><sub><a href="components/agent-idle/agent-idle.tsx">Source</a> · <a href="prompts/agent-idle.md">Prompt</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/agent-working"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/agent-working-dark.webp">
<img alt="Working: Two woven bands of dots cross a faint sphere, with bright markers running along them." src="./.github/assets/thumbs/agent-working-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/agent-working"><b>Working</b></a><br>
<sub>Two woven bands of dots cross a faint sphere, with bright markers running along them.</sub><br><sub><a href="components/agent-working/agent-working.tsx">Source</a> · <a href="prompts/agent-working.md">Prompt</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/agent-connecting"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/agent-connecting-dark.webp">
<img alt="Connecting: A dotted cage with two small globes spinning on either side." src="./.github/assets/thumbs/agent-connecting-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/agent-connecting"><b>Connecting</b></a><br>
<sub>A dotted cage with two small globes spinning on either side.</sub><br><sub><a href="components/agent-connecting/agent-connecting.tsx">Source</a> · <a href="prompts/agent-connecting.md">Prompt</a></sub>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/agent-searching"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/agent-searching-dark.webp">
<img alt="Searching: A dotted globe with a bright meridian scanning around it." src="./.github/assets/thumbs/agent-searching-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/agent-searching"><b>Searching</b></a><br>
<sub>A dotted globe with a bright meridian scanning around it.</sub><br><sub><a href="components/agent-searching/agent-searching.tsx">Source</a> · <a href="prompts/agent-searching.md">Prompt</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/agent-solving"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/agent-solving-dark.webp">
<img alt="Solving: A dotted sphere that scrambles like a puzzle, then solves itself." src="./.github/assets/thumbs/agent-solving-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/agent-solving"><b>Solving</b></a><br>
<sub>A dotted sphere that scrambles like a puzzle, then solves itself.</sub><br><sub><a href="components/agent-solving/agent-solving.tsx">Source</a> · <a href="prompts/agent-solving.md">Prompt</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/agent-listening"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/agent-listening-dark.webp">
<img alt="Listening: Latitude rings of dots whose size ripples down the sphere." src="./.github/assets/thumbs/agent-listening-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/agent-listening"><b>Listening</b></a><br>
<sub>Latitude rings of dots whose size ripples down the sphere.</sub><br><sub><a href="components/agent-listening/agent-listening.tsx">Source</a> · <a href="prompts/agent-listening.md">Prompt</a></sub>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/thinking-orbs"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/thinking-orbs-dark.webp">
<img alt="Composing: Curved stripes of dots packed across a turning sphere." src="./.github/assets/thumbs/thinking-orbs-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/thinking-orbs"><b>Composing</b></a><br>
<sub>Curved stripes of dots packed across a turning sphere.</sub><br><sub><a href="components/thinking-orbs/thinking-orbs.tsx">Source</a> · <a href="prompts/thinking-orbs.md">Prompt</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/agent-responding"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/agent-responding-dark.webp">
<img alt="Responding: Ribbons of dots that pulse around a sphere and shimmer." src="./.github/assets/thumbs/agent-responding-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/agent-responding"><b>Responding</b></a><br>
<sub>Ribbons of dots that pulse around a sphere and shimmer.</sub><br><sub><a href="components/agent-responding/agent-responding.tsx">Source</a> · <a href="prompts/agent-responding.md">Prompt</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/agent-shaping"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/agent-shaping-dark.webp">
<img alt="Shaping: Dots that ease from a circle to a triangle to a square." src="./.github/assets/thumbs/agent-shaping-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/agent-shaping"><b>Shaping</b></a><br>
<sub>Dots that ease from a circle to a triangle to a square.</sub><br><sub><a href="components/agent-shaping/agent-shaping.tsx">Source</a> · <a href="prompts/agent-shaping.md">Prompt</a></sub>
</td>
</tr>
</table>

## Galley Pro

The interactive widgets and Agent interfaces are part of [Galley Pro](https://www.promptgalley.store/pricing): drop-in widgets and full components for assistants and the systems they run on, with the prompt and source of each, installed with the same CLI and a personal token.

<table>
<tr>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/widgets/flight-board"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/flight-board-dark.webp">
<img alt="Flight: Two cities, a glowing track with the plane on it, and a live arrival countdown." src="./.github/assets/thumbs/flight-board-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/widgets/flight-board"><b>Flight</b></a> <sup><a href="https://www.promptgalley.store/pricing">Pro</a></sup><br>
<sub>Two cities, a glowing track with the plane on it, and a live arrival countdown.</sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/widgets/city-line"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/city-line-dark.webp">
<img alt="Line: A lime-to-green track with the train between stops and the current stop lit." src="./.github/assets/thumbs/city-line-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/widgets/city-line"><b>Line</b></a> <sup><a href="https://www.promptgalley.store/pricing">Pro</a></sup><br>
<sub>A lime-to-green track with the train between stops and the current stop lit.</sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/widgets/sun-timeline"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/sun-timeline-dark.webp">
<img alt="Sunset: Three sky pills from now to dusk, with the sun walking towards sunset." src="./.github/assets/thumbs/sun-timeline-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/widgets/sun-timeline"><b>Sunset</b></a> <sup><a href="https://www.promptgalley.store/pricing">Pro</a></sup><br>
<sub>Three sky pills from now to dusk, with the sun walking towards sunset.</sub>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/widgets/order-pickup"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/order-pickup-dark.webp">
<img alt="Pickup: A purple delivery track from store to door, the driver, and call and message buttons." src="./.github/assets/thumbs/order-pickup-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/widgets/order-pickup"><b>Pickup</b></a> <sup><a href="https://www.promptgalley.store/pricing">Pro</a></sup><br>
<sub>A purple delivery track from store to door, the driver, and call and message buttons.</sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/widgets/espresso-shot"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/espresso-shot-dark.webp">
<img alt="Shot: An espresso timer whose bars light up orange second by second." src="./.github/assets/thumbs/espresso-shot-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/widgets/espresso-shot"><b>Shot</b></a> <sup><a href="https://www.promptgalley.store/pricing">Pro</a></sup><br>
<sub>An espresso timer whose bars light up orange second by second.</sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/widgets/uptime-panel"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/uptime-panel-dark.webp">
<img alt="Uptime: A 90-day status panel: a bar per day per service, a detail card on hover, and a response-time chart for the selected service." src="./.github/assets/thumbs/uptime-panel-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/widgets/uptime-panel"><b>Uptime</b></a> <sup><a href="https://www.promptgalley.store/pricing">Pro</a></sup><br>
<sub>A 90-day status panel: a bar per day per service, a detail card on hover, and a response-time chart for the selected service.</sub>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/widgets/model-picker"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/model-picker-dark.webp">
<img alt="Model picker: A pill that grows into its own panel: providers on a rail, their models, a thinking dial with stops, and one sentence on what the choice costs." src="./.github/assets/thumbs/model-picker-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/widgets/model-picker"><b>Model picker</b></a> <sup><a href="https://www.promptgalley.store/pricing">Pro</a></sup><br>
<sub>A pill that grows into its own panel: providers on a rail, their models, a thinking dial with stops, and one sentence on what the choice costs.</sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/widgets/llm-rank"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/llm-rank-dark.webp">
<img alt="LLM rank: A model leaderboard: rank by one benchmark, plot two, or turn three in a 3D box, with every model gliding between the views." src="./.github/assets/thumbs/llm-rank-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/widgets/llm-rank"><b>LLM rank</b></a> <sup><a href="https://www.promptgalley.store/pricing">Pro</a></sup><br>
<sub>A model leaderboard: rank by one benchmark, plot two, or turn three in a 3D box, with every model gliding between the views.</sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/widgets/agent-team"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/agent-team-dark.webp">
<img alt="Agent team: A multi-agent run as a live flow: who does what, what they hand each other, and how the work moves to a merged result." src="./.github/assets/thumbs/agent-team-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/widgets/agent-team"><b>Agent team</b></a> <sup><a href="https://www.promptgalley.store/pricing">Pro</a></sup><br>
<sub>A multi-agent run as a live flow: who does what, what they hand each other, and how the work moves to a merged result.</sub>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/widgets/context-panel"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/context-panel-dark.webp">
<img alt="Context window: A live monitor of an agent's context window: what fills it, how it grows turn by turn, and when it compacts." src="./.github/assets/thumbs/context-panel-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/widgets/context-panel"><b>Context window</b></a> <sup><a href="https://www.promptgalley.store/pricing">Pro</a></sup><br>
<sub>A live monitor of an agent's context window: what fills it, how it grows turn by turn, and when it compacts.</sub>
</td>
<td width="33%" valign="top">
<a href="https://www.promptgalley.store/prompts/widgets/ai-chat"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/thumbs/ai-chat-dark.webp">
<img alt="AI chat: A full assistant chat: streamed markdown, folding reasoning, tool calls, cited sources, versions, and model switching." src="./.github/assets/thumbs/ai-chat-light.webp" width="100%">
</picture></a>
<br><a href="https://www.promptgalley.store/prompts/widgets/ai-chat"><b>AI chat</b></a> <sup><a href="https://www.promptgalley.store/pricing">Pro</a></sup><br>
<sub>A full assistant chat: streamed markdown, folding reasoning, tool calls, cited sources, versions, and model switching.</sub>
</td>
</tr>
</table>

## Layout

```
components/<name>/<name>.tsx   the component, one file
prompts/<name>.md              the prompt that builds it
registry.json                  shadcn registry index
public/r/<name>.json           prebuilt registry items, as https://www.promptgalley.store/r/<name>.json serves them
.github/assets/                the images in this README
```

`node scripts/check.mjs` checks that the registry, the prebuilt items and the files agree.

## License

[MIT](LICENSE). Issues and suggestions are welcome; the components themselves are developed on the site and published here.

`thinking-orbs` and the Agent status items are ported from [thinking-orbs](https://github.com/Jakubantalik/thinking-orbs) by Jakub Antalik (MIT); its notice is kept at the top of each file.
