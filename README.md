# Galley UI

Free, open-source React components from [Galley](https://promptgalley.store), each with the prompt that builds it.

Every component is one dependency-free `.tsx` file: React and TypeScript, its CSS inside, a reduced-motion path, and no packages to install. Every one has a live preview on [promptgalley.store](https://promptgalley.store/prompts), and a prompt you can give to an AI coding tool to rebuild or adapt it.

This repository is generated from the site, so the files here are exactly what the site's Code tab shows and what the shadcn CLI installs.

## Install

With the [shadcn CLI](https://ui.shadcn.com/docs/cli), straight from a component's URL:

```bash
npx shadcn@latest add https://promptgalley.store/r/gradient-mesh.json
```

Or register the namespace once in `components.json` and add components by name:

```json
{
  "registries": {
    "@galley": "https://promptgalley.store/r/{name}.json"
  }
}
```

```bash
npx shadcn@latest add @galley/gradient-mesh @galley/flight-board
```

Files land in `components/galley/`. Or copy a file from `components/<name>/` by hand; there is nothing else to set up.

```tsx
import { GradientMesh } from "@/components/galley/gradient-mesh";
```

## Prompts

`prompts/<name>.md` is the prompt behind each component. Paste it into Claude, ChatGPT, Cursor or v0 to get the component, or change the bracketed values (`[accent]`, `[speed]`, …) to get your own variant.

## Components

### ASCII

| Component | What it does | Files |
| --- | --- | --- |
| [ASCII donut](https://promptgalley.store/prompts/ascii-donut) | A torus drawn in characters, lit by a moving light. | [source](components/ascii-donut/ascii-donut.tsx) · [prompt](prompts/ascii-donut.md) |
| [ASCII rain](https://promptgalley.store/prompts/ascii-rain) | Columns of glyphs that fall, fade, and never repeat in step. | [source](components/ascii-rain/ascii-rain.tsx) · [prompt](prompts/ascii-rain.md) |

### Text

| Component | What it does | Files |
| --- | --- | --- |
| [Scramble reveal](https://promptgalley.store/prompts/scramble-text) | A headline that decodes itself one character at a time. | [source](components/scramble-text/scramble-text.tsx) · [prompt](prompts/scramble-text.md) |
| [Terminal typewriter](https://promptgalley.store/prompts/terminal-typewriter) | Commands that type, pause, and answer like a real shell. | [source](components/terminal-typewriter/terminal-typewriter.tsx) · [prompt](prompts/terminal-typewriter.md) |

### Motion

| Component | What it does | Files |
| --- | --- | --- |
| [Gradient mesh](https://promptgalley.store/prompts/gradient-mesh) | Soft color fields that drift under a grain layer. | [source](components/gradient-mesh/gradient-mesh.tsx) · [prompt](prompts/gradient-mesh.md) |
| [Logo marquee](https://promptgalley.store/prompts/logo-marquee) | An endless row that slows down when you point at it. | [source](components/logo-marquee/logo-marquee.tsx) · [prompt](prompts/logo-marquee.md) |
| [Spotlight card](https://promptgalley.store/prompts/spotlight-card) | A week of bars that deepen as they rise, with a number that rolls to the hovered day. | [source](components/spotlight-card/spotlight-card.tsx) · [prompt](prompts/spotlight-card.md) |
| [Edge glow](https://promptgalley.store/prompts/edge-glow) | A flowing rim of light around the screen, like a device assistant listening. | [source](components/edge-glow/edge-glow.tsx) · [prompt](prompts/edge-glow.md) |
| [Pixel deploy](https://promptgalley.store/prompts/pixel-deploy) | A deploy card that breaks into a coloured pixel wave and settles into the live release. | [source](components/pixel-deploy/pixel-deploy.tsx) · [prompt](prompts/pixel-deploy.md) |
| [Pixel jelly](https://promptgalley.store/prompts/pixel-jelly) | An assistant card with a long, leaning jellyfish of dithered pixels that glides on one surface with the copy. | [source](components/pixel-jelly/pixel-jelly.tsx) · [prompt](prompts/pixel-jelly.md) |

### Canvas

| Component | What it does | Files |
| --- | --- | --- |
| [Dot globe](https://promptgalley.store/prompts/dot-globe) | A sphere of points that turns, with the far side dimmed. | [source](components/dot-globe/dot-globe.tsx) · [prompt](prompts/dot-globe.md) |
| [Flow field](https://promptgalley.store/prompts/flow-field) | Particles that trace a slowly changing current. | [source](components/flow-field/flow-field.tsx) · [prompt](prompts/flow-field.md) |

### Agent status

| Component | What it does | Files |
| --- | --- | --- |
| [Idle](https://promptgalley.store/prompts/agent-idle) | A quiet sphere of dots that turns slowly and breathes. | [source](components/agent-idle/agent-idle.tsx) · [prompt](prompts/agent-idle.md) |
| [Working](https://promptgalley.store/prompts/agent-working) | Two woven bands of dots cross a faint sphere, with bright markers running along them. | [source](components/agent-working/agent-working.tsx) · [prompt](prompts/agent-working.md) |
| [Connecting](https://promptgalley.store/prompts/agent-connecting) | A dotted cage with two small globes spinning on either side. | [source](components/agent-connecting/agent-connecting.tsx) · [prompt](prompts/agent-connecting.md) |
| [Searching](https://promptgalley.store/prompts/agent-searching) | A dotted globe with a bright meridian scanning around it. | [source](components/agent-searching/agent-searching.tsx) · [prompt](prompts/agent-searching.md) |
| [Solving](https://promptgalley.store/prompts/agent-solving) | A dotted sphere that scrambles like a puzzle, then solves itself. | [source](components/agent-solving/agent-solving.tsx) · [prompt](prompts/agent-solving.md) |
| [Listening](https://promptgalley.store/prompts/agent-listening) | Latitude rings of dots whose size ripples down the sphere. | [source](components/agent-listening/agent-listening.tsx) · [prompt](prompts/agent-listening.md) |
| [Composing](https://promptgalley.store/prompts/thinking-orbs) | Curved stripes of dots packed across a turning sphere. | [source](components/thinking-orbs/thinking-orbs.tsx) · [prompt](prompts/thinking-orbs.md) |
| [Responding](https://promptgalley.store/prompts/agent-responding) | Ribbons of dots that pulse around a sphere and shimmer. | [source](components/agent-responding/agent-responding.tsx) · [prompt](prompts/agent-responding.md) |
| [Shaping](https://promptgalley.store/prompts/agent-shaping) | Dots that ease from a circle to a triangle to a square. | [source](components/agent-shaping/agent-shaping.tsx) · [prompt](prompts/agent-shaping.md) |

### Widgets

| Component | What it does | Files |
| --- | --- | --- |
| [Flight](https://promptgalley.store/prompts/widgets/flight-board) | Two cities, a glowing track with the plane on it, and a live arrival countdown. | [source](components/flight-board/flight-board.tsx) · [prompt](prompts/flight-board.md) |
| [Line](https://promptgalley.store/prompts/widgets/city-line) | A lime-to-green track with the train between stops and the current stop lit. | [source](components/city-line/city-line.tsx) · [prompt](prompts/city-line.md) |
| [Sunset](https://promptgalley.store/prompts/widgets/sun-timeline) | Three sky pills from now to dusk, with the sun walking towards sunset. | [source](components/sun-timeline/sun-timeline.tsx) · [prompt](prompts/sun-timeline.md) |
| [Pickup](https://promptgalley.store/prompts/widgets/order-pickup) | A purple delivery track from store to door, the driver, and call and message buttons. | [source](components/order-pickup/order-pickup.tsx) · [prompt](prompts/order-pickup.md) |
| [Shot](https://promptgalley.store/prompts/widgets/espresso-shot) | An espresso timer whose bars light up orange second by second. | [source](components/espresso-shot/espresso-shot.tsx) · [prompt](prompts/espresso-shot.md) |

The Agent status items are one component, `thinking-orbs`, with a different default `state`.

## Galley Pro

The Agent components on the site (AI chat, Context panel, Agent team, LLM rank, Model picker, Uptime) are part of [Galley Pro](https://promptgalley.store/pricing) and are not in this repository.

## Layout

```
components/<name>/<name>.tsx   the component, one file
prompts/<name>.md              the prompt that builds it
registry.json                  shadcn registry index
public/r/<name>.json           prebuilt registry items, as https://promptgalley.store/r/<name>.json serves them
```

`node scripts/check.mjs` checks that the registry, the prebuilt items and the files agree.

## License

[MIT](LICENSE). Issues and suggestions are welcome; the components themselves are developed on the site and published here.

`thinking-orbs` and the Agent status items are ported from [thinking-orbs](https://github.com/Jakubantalik/thinking-orbs) by Jakub Antalik (MIT); its notice is kept at the top of each file.
