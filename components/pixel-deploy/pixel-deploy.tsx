"use client";
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";

/* ---- kit: tokens ---- */
/** Shared design tokens for Agent and dashboard components. See docs/design-system.md. */

const KIT_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

type KitStatus = "ok" | "warn" | "bad" | "info" | "idle";

const KIT_STATUS_LABEL: Record<KitStatus, string> = {
  ok: "Operational",
  warn: "Degraded",
  bad: "Failed",
  info: "Running",
  idle: "No data",
};

const KIT_CSS = `
.kit {
  --k-bg: #161615; --k-raised: #201f1d; --k-hover: #292826; --k-line: rgba(255,255,255,0.08);
  --k-fg: #edebe7; --k-muted: #a29d95; --k-subtle: #78726a; --k-accent: #a47bff;
  --k-ok: #3e8f68; --k-warn: #f2bd5b; --k-bad: #ef6f8a; --k-info: #6f9bff; --k-idle: #6f6a63;
  --k-highlight: rgba(255,255,255,0.05);
  /* Chart series: for categories that are not statuses. Soft hues around the purple accent. */
  --k-s1: #a47bff; --k-s2: #6f9bff; --k-s3: #4fc3a1; --k-s4: #e58bd4; --k-s5: #f0a868; --k-s6: #8fd0ff;
  --k-shadow: 0 24px 60px -30px rgba(0,0,0,0.75);
  --k-r-card: 16px; --k-r: 8px; --k-r-sm: 6px;
  --k-ease: ${KIT_EASE}; --k-ease-io: cubic-bezier(0.65, 0, 0.35, 1);
  --k-fast: 160ms; --k-base: 280ms; --k-slow: 450ms;
  color: var(--k-fg);
  font: 13px/1.45 -apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, system-ui, sans-serif;
  font-variant-numeric: tabular-nums; -webkit-font-smoothing: antialiased;
}
.kit[data-theme="light"] {
  --k-bg: #ffffff; --k-raised: #f4f4f7; --k-hover: #ececf1; --k-line: rgba(15,20,30,0.08);
  --k-fg: #16161a; --k-muted: #66666f; --k-subtle: #9b9ba4; --k-accent: #7c4dff;
  --k-ok: #34a36c; --k-warn: #f0b341; --k-bad: #ec5b7c; --k-info: #3d7bff; --k-idle: #a0a0aa;
  --k-highlight: rgba(255,255,255,0.9);
  --k-s1: #7c4dff; --k-s2: #3d7bff; --k-s3: #1f9e7a; --k-s4: #d05bbd; --k-s5: #e0843a; --k-s6: #2aa7e8;
  --k-shadow: 0 1px 2px rgba(15,20,30,0.05), 0 24px 60px -30px rgba(15,20,30,0.28);
}
/* Base rules use :where() so they carry no specificity: any component style wins over them. */
:where(.kit) button { font: inherit; color: inherit; }
:where(.kit) :focus-visible { outline: 2px solid color-mix(in oklab, var(--k-accent) 70%, transparent); outline-offset: 2px; }

.k-card {
  position: relative; box-sizing: border-box; padding: 16px; border-radius: var(--k-r-card);
  background: var(--k-bg);
  box-shadow: inset 0 0 0 1px var(--k-line), inset 0 1px 0 var(--k-highlight), var(--k-shadow);
  transition: background-color var(--k-base) ease, box-shadow var(--k-base) ease;
}
.k-glow::before {
  content: ""; position: absolute; inset: 0 0 auto; height: 60%; border-radius: inherit; pointer-events: none;
  background: radial-gradient(70% 100% at 50% 0%, color-mix(in oklab, var(--k-accent) 10%, transparent), transparent 70%);
}
.k-glass {
  background: color-mix(in oklab, var(--k-bg) 78%, transparent);
  -webkit-backdrop-filter: blur(16px) saturate(1.4); backdrop-filter: blur(16px) saturate(1.4);
  box-shadow: inset 0 0 0 1px var(--k-line), 0 18px 40px -14px rgba(0,0,0,0.45);
  border-radius: var(--k-r);
}
.k-label { font-size: 11px; font-weight: 500; letter-spacing: 0.06em; color: var(--k-subtle); }
.k-meta { font-size: 12px; color: var(--k-subtle); }
.k-title { font-size: 14px; font-weight: 600; letter-spacing: -0.01em; }
.k-metric { font-size: 22px; font-weight: 500; letter-spacing: -0.02em; line-height: 1.1; }
.k-metric-lg { font-size: 30px; font-weight: 500; letter-spacing: -0.03em; line-height: 1.05; }

.k-roll, .k-roll-c { display: inline-block; white-space: pre; }
.k-roll-c { animation: k-roll 0.42s var(--k-ease) both; }
.k-swap { display: inline-grid; min-width: 0; }
.k-swap-in { grid-area: 1 / 1; animation: k-swap 0.32s var(--k-ease) both; }
.k-fold { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows 0.42s var(--k-ease), opacity 0.3s ease; }
.k-fold[data-open="true"] { grid-template-rows: 1fr; opacity: 1; }
.k-fold > div { min-height: 0; overflow: hidden; }
.k-tip {
  position: absolute; left: 0; top: 0; z-index: 20; pointer-events: none;
  transition: transform 0.22s var(--k-ease);
}
.k-tip > div {
  position: absolute; left: 0; bottom: 10px; padding: 10px 12px; transform-origin: bottom center;
  opacity: 0; transform: translate(-50%, 6px) scale(0.97); filter: blur(4px);
  transition: opacity 0.18s ease, transform 0.26s var(--k-ease), filter 0.2s ease;
}
.k-tip[data-show="true"] > div { opacity: 1; transform: translate(-50%, 0); filter: none; }
.k-dot { display: inline-block; width: 8px; height: 8px; border-radius: 3px; background: var(--k-idle); transition: background-color var(--k-base) ease; }
.k-dot[data-status="ok"] { background: var(--k-ok); }
.k-dot[data-status="warn"] { background: var(--k-warn); }
.k-dot[data-status="bad"] { background: var(--k-bad); }
.k-dot[data-status="info"] { background: var(--k-info); }

@keyframes k-roll { from { opacity: 0; transform: translateY(0.5em); filter: blur(4px); } }
@keyframes k-swap { from { opacity: 0; transform: translateY(40%); filter: blur(3px); } }
@media (prefers-reduced-motion: reduce) {
  .kit *, .kit *::before, .kit *::after { animation: none !important; transition: none !important; }
}
`;

/* ---- kit: theme ---- */
type KitTheme = "dark" | "light" | "auto";

/** Resolves "auto" from a dark or light class on <html>, then the system setting, and follows changes. */
function useKitTheme(theme: KitTheme = "auto"): "dark" | "light" {
  const [auto, setAuto] = useState<"dark" | "light">("dark");
  useEffect(() => {
    if (theme !== "auto") return;
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const read = () =>
      setAuto(root.classList.contains("dark") ? "dark" : root.classList.contains("light") ? "light" : media.matches ? "dark" : "light");
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    media.addEventListener("change", read);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", read);
    };
  }, [theme]);
  return theme === "auto" ? auto : theme;
}

/** The shared tokens and classes. Render once inside a `.kit` root; React dedupes it by href. */
function KitStyle() {
  return (
    <style href="galley-kit" precedence="default">
      {KIT_CSS}
    </style>
  );
}

/* ---- component ---- */

export type DeployRow = [label: string, value: string];

export type DeployScreen = {
  /** Heading, top left. */
  title: string;
  /** Muted note, top right. */
  meta?: string;
  /** The big figure, drawn in a pixel font. Digits, ".", ":", "-", and "%" use the pixel font. */
  figure: string;
  /** Muted word after the figure. */
  note?: string;
  /** Label and value rows in the inset panel. One to three rows. */
  rows: DeployRow[];
  /** Button label. Pressing it plays the wave into the next screen. */
  action: string;
  /** Shows a green check before the title and a quiet button, for a finished state. */
  done?: boolean;
  /** Read out to screen readers when this screen arrives. */
  announce?: string;
};

export type PixelDeployProps = {
  /** Screens in order. The button moves to the next one and wraps around. */
  screens?: DeployScreen[];
  /** Controlled screen index. When it changes, the wave plays from the current screen to it. */
  index?: number;
  /** Called with the next index when the button is pressed. */
  onAction?: (next: number, from: DeployScreen) => void;
  /** 3 to 8 hex colours the wave's pixels take. */
  palette?: string[];
  /** Grid pitch of the wave in CSS px. */
  pixel?: number;
  /** "auto" follows the page: a dark or light class on <html>, then the system setting. */
  theme?: KitTheme;
};

export const DEFAULT_SCREENS: DeployScreen[] = [
  {
    title: "Deploy to production",
    meta: "acme-web",
    figure: "2.5.0",
    note: "new release",
    rows: [
      ["Changes", "12 commits from main"],
      ["Checks", "24 of 24 passed"],
    ],
    action: "Deploy 2.5.0",
    announce: "Deploy release 2.5.0 of acme-web to production. 12 commits, 24 of 24 checks passed.",
  },
  {
    title: "Live in production",
    meta: "Took 38 s",
    figure: "2.5.0",
    note: "is live",
    rows: [
      ["Users on it", "100%"],
      ["Rollback", "2.4.3, one click"],
    ],
    action: "Open site",
    done: true,
    announce: "Release 2.5.0 is live in production. It can roll back to 2.4.3 in one click.",
  },
];

/** Purples into pinks, close to the reference's orchid look. */
export const ORCHID = ["#A47BFF", "#D366F2", "#FF78C6", "#8B6DF2", "#C79BFF", "#EE5FAE", "#B460E6"];

const WIDTH = 344;
const ROW = 36;
const RADIUS = 16;
const BLUR = 4.5;
/**
 * When the wave's leftovers (pixels, colour, edge rim) clear, in seconds after launch. A short window
 * late in the wave, so the end is quick and clean but still a fade, never a cut.
 */
const TAIL: [number, number] = [0.95, 1.45];
/** Seconds of holding for the fill to sweep the whole button. */
const FILL = 1.2;

type Look = { card: string; panel: string; ink: string; line: string; go: string; goInk: string; quiet: string; quietInk: string };

/** Fallbacks, used only if the kit variables cannot be read. */
const THEMES: Record<"light" | "dark", Look> = {
  light: { card: "#f4f4f4", panel: "#e8e8e8", ink: "17,17,17", line: "rgba(0,0,0,0.07)", go: "#111111", goInk: "#ffffff", quiet: "#d9d9d9", quietInk: "#111111" },
  dark: { card: "#161618", panel: "#232326", ink: "242,242,244", line: "rgba(255,255,255,0.07)", go: "#f2f2f4", goInk: "#111111", quiet: "#2d2d31", quietInk: "#f2f2f4" },
};

/** "#rrggbb" to "r,g,b", for drawing ink at several alphas. */
function triple(hex: string, fallback: string) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  return m ? `${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)}` : fallback;
}

/** The canvas needs real colours, so they are read from the kit variables on the card itself. */
function readLook(el: HTMLElement | null, theme: "light" | "dark"): Look {
  const base = THEMES[theme];
  if (!el) return base;
  const css = getComputedStyle(el);
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  return {
    card: v("--k-bg", base.card),
    panel: v("--k-raised", base.panel),
    ink: triple(v("--k-fg", ""), base.ink),
    line: v("--k-line", base.line),
    go: v("--k-fg", base.go),
    goInk: v("--k-bg", base.goInk),
    quiet: v("--k-hover", base.quiet),
    quietInk: v("--k-fg", base.quietInk),
  };
}

/** A 5 x 7 pixel font for the figure. */
const GLYPHS: Record<string, string[]> = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ".": ["0", "0", "0", "0", "0", "0", "1"],
  ":": ["0", "1", "0", "0", "0", "1", "0"],
  "-": ["000", "000", "000", "111", "000", "000", "000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
};
const CHECK = ["0000001", "0000011", "1000110", "1101100", "0111000", "0010000"];
const CELL = 3.4;
const DOT = 2.6;

const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, system-ui, sans-serif';

function heightOf(screen: DeployScreen) {
  return 158 + Math.max(1, Math.min(3, screen.rows.length)) * ROW;
}

/** Draws one screen into a 2D canvas, the way the card looks at rest. */
function paint(canvas: HTMLCanvasElement, screen: DeployScreen, t: Look, dpr: number, height: number) {
  canvas.width = Math.round(WIDTH * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = t.card;
  ctx.fillRect(0, 0, WIDTH, height);
  const ink = (alpha: number) => `rgba(${t.ink},${alpha})`;
  const text = (value: string, x: number, y: number, size: number, weight: number, color: string, align: CanvasTextAlign = "left") => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(value, x, y);
  };
  const dots = (rows: string[], x: number, y: number, cell: number, dot: number, color: string) => {
    ctx.fillStyle = color;
    rows.forEach((row, r) => [...row].forEach((on, c) => on === "1" && ctx.fillRect(x + c * cell, y + r * cell, dot, dot)));
  };

  let titleX = 18;
  if (screen.done) {
    dots(CHECK, 18, 19, 1.6, 1.6, "#34c759");
    titleX = 32;
  }
  text(screen.title, titleX, 24, 13, 500, ink(0.92));
  if (screen.meta) text(screen.meta, 326, 24, 12, 400, ink(0.45), "right");

  // Figure in the pixel font, then the note, centred as one group.
  const chars = [...screen.figure];
  const pixelFont = chars.every((char) => GLYPHS[char]);
  ctx.font = `400 12px ${FONT}`;
  const noteWidth = screen.note ? ctx.measureText(screen.note).width + 6 : 0;
  const top = 50;
  const glyphHeight = 7 * CELL;
  if (pixelFont) {
    const widths = chars.map((char) => GLYPHS[char][0].length * CELL + CELL);
    const figureWidth = widths.reduce((a, b) => a + b, 0) - CELL;
    let x = WIDTH / 2 - (figureWidth + noteWidth) / 2;
    chars.forEach((char, i) => {
      dots(GLYPHS[char], x, top, CELL, DOT, ink(0.92));
      x += widths[i];
    });
    if (screen.note) text(screen.note, x - CELL + 6, top + glyphHeight - 6, 12, 400, ink(0.45));
  } else {
    ctx.font = `600 24px ${FONT}`;
    const figureWidth = ctx.measureText(screen.figure).width;
    const x = WIDTH / 2 - (figureWidth + noteWidth) / 2;
    text(screen.figure, x, top + glyphHeight / 2, 24, 600, ink(0.92));
    if (screen.note) text(screen.note, x + figureWidth + 6, top + glyphHeight - 6, 12, 400, ink(0.45));
  }

  // Inset panel with the rows.
  const rows = screen.rows.slice(0, 3);
  const panelHeight = Math.max(1, rows.length) * ROW;
  ctx.fillStyle = t.panel;
  ctx.beginPath();
  ctx.roundRect(14, 88, 316, panelHeight, 8);
  ctx.fill();
  rows.forEach(([label, value], i) => {
    const y = 88 + ROW / 2 + i * ROW;
    text(label, 28, y, 13, 400, ink(0.45));
    text(value, 316, y, 13, 500, ink(0.92), "right");
    if (i > 0) {
      ctx.fillStyle = t.line;
      ctx.fillRect(28, 88 + i * ROW, 288, 1);
    }
  });

  // The button.
  const buttonY = height - 56;
  ctx.fillStyle = screen.done ? t.quiet : t.go;
  ctx.beginPath();
  ctx.roundRect(16, buttonY, 312, 40, 20);
  ctx.fill();
  text(screen.action, WIDTH / 2, buttonY + 20, 13, 500, screen.done ? t.quietInk : t.goInk, "center");
}

const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

/**
 * The wave is a capsule the shape of the button that grows out of it. Every grid cell measures how
 * far it is from the wave front: near the front the screen is read once per cell (so it turns into
 * pixels), pushed along the front, softened, and doubled; coloured pixels are scattered by an ordered
 * dither around the front and along the card's edge. Inside the wave is the new screen.
 */
const FRAGMENT = `
precision highp float;
uniform sampler2D uFrom;
uniform sampler2D uFromSoft;
uniform sampler2D uTo;
uniform sampler2D uToSoft;
uniform vec2 uRes;
uniform vec2 uSize;
uniform float uDpr;
uniform float uPitch;
uniform vec4 uKey;
uniform float uRadius;
uniform float uSwell;
uniform float uPush;
uniform float uColour;
uniform float uEdge;
uniform float uSettle;
uniform float uFill;
uniform float uFillFade;
uniform vec2 uSquash;
uniform vec2 uShake;
uniform float uTime;
uniform vec3 uCard;
uniform int uCount;
uniform vec3 uHues[8];

float order(vec2 c) {
  vec2 a = mod(c, 2.0);
  vec2 b = mod(floor(c * 0.5), 2.0);
  float lo = mod(2.0 * a.x + 3.0 * a.y, 4.0);
  float hi = mod(2.0 * b.x + 3.0 * b.y, 4.0);
  return (lo * 4.0 + hi + 0.5) / 16.0;
}

float noise(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }

vec3 hue(float at, vec2 cell) {
  float n = float(uCount);
  float u = fract(at) * n;
  float pick = floor(u);
  if (fract(u) > noise(cell + 3.7)) pick = mod(pick + 1.0, n);
  vec3 c = uHues[0];
  for (int i = 0; i < 8; i++) {
    if (float(i) == pick) c = uHues[i];
  }
  return c;
}

vec3 screen(bool arriving, vec2 at, float soft) {
  vec2 uv = clamp(at, vec2(0.5), uSize - 0.5) / uSize;
  vec3 sharp = arriving ? texture2D(uTo, uv).rgb : texture2D(uFrom, uv).rgb;
  vec3 blurred = arriving ? texture2D(uToSoft, uv).rgb : texture2D(uFromSoft, uv).rgb;
  return mix(sharp, blurred, soft);
}

// Signed distance to a capsule centred at c: half straight length w, end radius r.
float capsule(vec2 x, vec2 c, float w, float r) {
  vec2 k = x - c;
  return length(vec2(max(abs(k.x) - w, 0.0), k.y)) - r;
}

float insideEdge(vec2 p) {
  vec2 q = abs(p - uSize * 0.5) - uSize * 0.5 + ${RADIUS.toFixed(1)};
  return -(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - ${RADIUS.toFixed(1)});
}

// Distance from a point to the button's capsule (0 on its edge, negative inside).
float toButton(vec2 x) {
  vec2 k = x - uKey.xy;
  return length(vec2(max(abs(k.x) - uKey.w, 0.0), k.y)) - uKey.z;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 cell = floor(p / uPitch);
  vec2 centre = (cell + 0.5) * uPitch;
  float threshold = order(cell);

  // Distance to the wave front, measured round a capsule as wide as the button.
  vec2 q = centre - uKey.xy;
  float across = max(abs(q.x) - uKey.w, 0.0) / 1.4;
  float dist = length(vec2(across, q.y));
  vec2 normal = normalize(vec2(sign(q.x) * across, q.y) + vec2(0.0, 0.0001));
  float sway = 0.6 * sin(q.x * 0.046 + uTime * 1.15) + 0.4 * sin(q.x * 0.093 - uTime * 1.45 + 1.9);
  float front = dist - uRadius + uSwell * sway;
  bool ahead = front > 0.0;

  // How much of the pixel treatment a cell gets. Continuous everywhere, and scaled by uSettle so
  // the last of the pixels melts back into the sharp screen instead of snapping off.
  float grid = exp(-pow(front / (ahead ? 54.0 : 144.0), 2.0)) * uSettle;
  float k = front / (ahead ? 77.0 : 135.0);
  vec2 shift = normal * uPush * uSettle * 20.0 / ((1.0 + k * k) * (1.0 + k * k));
  // The pull towards the button fades across the front rather than stopping at it.

  bool arriving = front + (threshold - 0.5) * uPitch * 2.0 < 0.0;
  float soft = smoothstep(0.1, 0.85, grid);
  // Two reads blended by weight, not switched: the sharp screen at this point, and the cell's
  // single pixel. Blur rises with the weight, so the two never show as a double image.
  float blocky = smoothstep(0.0, 0.55, grid);
  vec3 sharp = screen(arriving, p - shift * blocky, soft);
  vec3 pixel = screen(arriving, centre - shift, soft);
  vec3 ghost = screen(arriving, centre - shift * 0.78 + normal * 3.0 * grid, soft);
  pixel = mix(pixel, ghost, 0.45 * grid);
  vec3 colour = mix(sharp, pixel, blocky);

  // Inside a cell the lit square; between cells the card shows through, so the grid reads.
  vec2 local = abs(fract(p / uPitch) - 0.5);
  float lit = step(max(local.x, local.y), 0.5 - 0.4 / uPitch);
  colour = mix(colour, floor(colour * 7.0 + threshold) / 7.0, blocky * grid);
  colour = mix(colour, uCard, grid * (1.0 - lit) * 0.85);

  // Coloured pixels scattered round the front.
  float angle = atan(q.y, q.x) / 6.2831853;
  float spray = exp(-pow(front / (ahead ? 30.0 : 120.0), 2.0)) * uColour * uSettle;
  spray *= 0.85 + 0.15 * sin(uTime * 9.0 + noise(cell) * 6.2831853);
  if (lit > 0.5 && threshold < spray * 1.15) {
    vec3 c = hue(angle + uTime * 0.15 + noise(cell) * 0.25, cell);
    colour = mix(colour, c, 0.6 + 0.4 * clamp(spray * 1.3, 0.0, 1.0));
  }

  // A rim of coloured pixels along the card's edge, thicker in a few drifting lumps.
  vec2 fromMiddle = centre - uSize * 0.5;
  float around = atan(fromMiddle.y, fromMiddle.x);
  float lumps = 0.7 + 0.5 * sin(around * 7.0 + uTime * 0.8) + 0.3 * sin(around * 3.0 - uTime * 0.6);
  float rim = uEdge * uSettle * exp(-max(insideEdge(centre), 0.0) / (5.0 + 5.0 * max(lumps, 0.0))) * smoothstep(40.0, -60.0, front);
  if (lit > 0.5 && threshold < rim) {
    colour = mix(colour, hue(around / 6.2831853 + uTime * 0.1, cell), 0.85);
  }

  // The pressed button. It is redrawn here as a squashed copy of itself (scaled about its centre,
  // flatter than it is narrower) with a faint tremble, so the card round it never stretches: the
  // strip the button gives up shows plain card. Edges are antialiased against the squashed shape.
  vec2 scale = uSquash;
  bool pressed = abs(scale.x - 1.0) + abs(scale.y - 1.0) + abs(uShake.x) + abs(uShake.y) > 0.0004;
  if (pressed || uFill > 0.001 || uFillFade > 0.001) {
    vec2 at = uKey.xy + uShake;
    float r = uKey.z * scale.y;
    float w = (uKey.w + uKey.z) * scale.x - r;
    float shape = capsule(p, at, w, r);
    // Where this point sits on the unsquashed button, for reading its pixels and its fill.
    vec2 src = uKey.xy + (p - at) / scale;
    float around = min(shape, toButton(p));
    if (around < 1.5) {
      float cover = 1.0 - smoothstep(-0.6, 0.6, shape);
      vec3 button = screen(arriving, src, soft);

      // Hold to fill: pixel cells sweep through the button from left to right as far as the hold
      // has charged, inset from the rim. The cells ride the squash with the button.
      vec2 fcell = floor(src / uPitch);
      float span = 2.0 * (uKey.w + uKey.z);
      float along = (src.x - (uKey.x - uKey.w - uKey.z)) / span;
      float th = order(fcell);
      float edge = uFill * 1.04 - along + (th - 0.5) * 0.05;
      float filled = (edge > 0.0 ? 1.0 : 0.0) * step(th, uFillFade);
      if (filled > 0.0) {
        float inset = 1.0 - smoothstep(-3.0, -1.6, shape);
        vec2 flocal = abs(fract(src / uPitch) - 0.5);
        float flit = step(max(flocal.x, flocal.y), 0.5 - 0.4 / uPitch);
        float fresh = 1.0 - smoothstep(0.0, 0.12, edge);
        float shimmer = 0.82 + 0.18 * sin(uTime * 7.0 + along * 18.0 + noise(fcell) * 6.2831853);
        vec3 c = hue(along * 0.9 + uTime * 0.08 + noise(fcell) * 0.12, fcell);
        c = mix(c * shimmer, vec3(1.0), 0.45 * fresh);
        // Gaps between cells take a deep shade of the cell, so the label under the fill never shows through.
        button = mix(button, flit > 0.5 ? c : c * 0.28, inset);
      }
      vec3 pressedColour = mix(uCard, button, cover);
      // During the wave the pixel treatment wins, so the two never fight near the button.
      colour = mix(pressedColour, colour, smoothstep(0.0, 0.4, grid));
    }
  }

  gl_FragColor = vec4(colour, 1.0);
}
`;

function rgb(hex: string): [number, number, number] {
  let h = hex.trim().replace(/^#/, "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const n = /^[0-9a-f]{6}$/i.test(h) ? parseInt(h, 16) : 0xa47bff;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Everything one frame needs. `wave` is seconds since release, or null when no wave is running. */
export type FrameState = {
  wave: number | null;
  /** How far the fill has swept through the button, 0 to 1. */
  fill: number;
  /** 1 while the fill shows; eases to 0 to dissolve it cell by cell. */
  fillFade: number;
  /** Button scale, x and y. Below 1 is squashed; above 1 is the rebound. */
  squash: [number, number];
  /** Button tremble in px. */
  shake: [number, number];
};

type Engine = {
  frame: (state: FrameState) => void;
  load: (from: HTMLCanvasElement[], to: HTMLCanvasElement[]) => void;
  setup: (height: number, dpr: number, palette: string[], pitch: number, card: string) => void;
  dispose: () => void;
};

/** An underdamped bounce for the wave's own wobble: overshoots and rings out. */
const ring = (t: number, rate: number, decay: number) => (t <= 0 ? 0 : Math.exp(-decay * t) * Math.sin(rate * t));

function createEngine(canvas: HTMLCanvasElement): Engine | null {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const u = (name: string) => gl.getUniformLocation(program, name);
  const textures = ["uFrom", "uFromSoft", "uTo", "uToSoft"].map((name, i) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(u(name), i);
    return texture;
  });

  let reach = 300;
  const key = { x: WIDTH / 2, y: 0, cap: 20, straight: 136 };

  return {
    setup(h, dpr, palette, pitch, card) {
      // Resizing clears the canvas, so only do it when the size really changes.
      const w = Math.round(WIDTH * dpr);
      const hh = Math.round(h * dpr);
      if (canvas.width !== w || canvas.height !== hh) {
        canvas.width = w;
        canvas.height = hh;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      key.y = h - 36;
      // How far the wave has to grow to clear the farthest corner.
      reach = Math.max(
        ...[0, WIDTH].flatMap((x) =>
          [0, h].map((y) => Math.hypot(Math.max(Math.abs(x - key.x) - key.straight, 0) / 1.4, y - key.y)),
        ),
      );
      gl.uniform2f(u("uRes"), canvas.width, canvas.height);
      gl.uniform2f(u("uSize"), WIDTH, h);
      gl.uniform1f(u("uDpr"), dpr);
      gl.uniform1f(u("uPitch"), pitch);
      gl.uniform4f(u("uKey"), key.x, key.y, key.cap, key.straight);
      const list = (palette.length >= 2 ? palette : ORCHID).slice(0, 8);
      const flat = new Float32Array(24);
      list.forEach((hex, i) => flat.set(rgb(hex), i * 3));
      gl.uniform3fv(u("uHues"), flat);
      gl.uniform1i(u("uCount"), list.length);
      gl.uniform3fv(u("uCard"), rgb(card));
    },
    load(from, to) {
      [...from, ...to].forEach((source, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, textures[i]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
      });
    },
    frame(f) {
      const t = f.wave;
      const on = t !== null;
      const w = t ?? 0;
      const span = 2.3 / 1.1;
      const grow = on ? 1 - (1 - Math.min(1, w / span)) ** 4.6 : 0;
      // At rest and while filling, the front hides just inside the button, so nothing pixelates.
      const start = key.cap * 0.6;
      const radius = on ? start + (reach + 260 - start) * grow : start;
      // Everything the wave adds eases out over its last second; at 0 the frame equals the card at rest.
      const settle = on ? smooth(0, 0.12, w) * (1 - smooth(TAIL[0], TAIL[1], w)) : 0;
      gl.uniform1f(u("uRadius"), radius);
      gl.uniform1f(u("uSettle"), settle);
      // The front's sway jumps up on launch and rings out like a struck spring.
      gl.uniform1f(u("uSwell"), on ? 13 * smooth(0, 0.5, w) * (1 + 0.9 * ring(w, 11, 2.6)) : 0);
      gl.uniform1f(u("uPush"), on ? smooth(0, 0.06, w) * (1 - smooth(0.45, 1.4, w)) * (1 + 0.5 * ring(w, 13, 3)) : 0);
      gl.uniform1f(u("uColour"), on ? smooth(0, 0.1, w) * (1 - smooth(TAIL[0] - 0.15, TAIL[1] - 0.15, w)) : 0);
      gl.uniform1f(u("uEdge"), on ? 0.85 * smooth(0.12, 0.45, w) * (1 - smooth(TAIL[0] - 0.2, TAIL[1] - 0.2, w)) : 0);
      gl.uniform1f(u("uFill"), f.fill);
      gl.uniform1f(u("uFillFade"), f.fillFade);
      gl.uniform2f(u("uSquash"), f.squash[0], f.squash[1]);
      gl.uniform2f(u("uShake"), f.shake[0], f.shake[1]);
      gl.uniform1f(u("uTime"), performance.now() / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      textures.forEach((texture) => gl.deleteTexture(texture));
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}

type Spring = { x: number; v: number };

/** One step of a damped spring towards `target`. Low damping overshoots and wobbles: the jelly feel. */
function spring(s: Spring, target: number, stiffness: number, damping: number, dt: number) {
  s.v += (-stiffness * (s.x - target) - damping * s.v) * dt;
  s.x += s.v * dt;
}

type Mode = "idle" | "charge" | "wave";

/** The hold, fill, spring, and wave clock for one card, and the frame loop that draws from them. */
function createDriver() {
  const d = {
    mode: "idle" as Mode,
    fill: 0,
    /** Set the first frame the fill reaches the end; the tremble and launch key off it. */
    fullAt: -1,
    releasedAt: -1,
    launchedAt: -1,
    waveAt: 0,
    card: { x: 0, v: 0 } as Spring,
    press: { x: 0, v: 0 } as Spring,
    shake: [0, 0] as [number, number],
    shakeAt: 0,
    raf: 0,
    last: 0,
    handledAt: -1,
    engine: null as Engine | null,
    el: null as HTMLDivElement | null,
    finish: () => {},
    /** Called once when a full hold is released: moves to the next screen. */
    fire: () => {},
  };

  const state = (now: number): FrameState => {
    let fillFade = 1;
    if (d.launchedAt > 0) fillFade = 1 - smooth(0, 0.45, (now - d.launchedAt) / 1000);
    const depth = d.press.x;
    return {
      wave: d.mode === "wave" ? (now - d.waveAt) / 1000 : null,
      fill: d.fill,
      fillFade: d.fill > 0 || d.launchedAt > 0 ? fillFade : 0,
      // Squashed much more in height than in width, like a soft key being pressed.
      squash: [1 - 0.022 * depth, 1 - 0.11 * depth],
      shake: d.shake,
    };
  };

  const tick = (now: number) => {
    const dt = Math.min(0.033, Math.max(0.001, (now - d.last) / 1000));
    d.last = now;
    if (d.mode === "charge") {
      // The fill follows the hold: it sweeps at a steady rate, so how long you press is how far it gets.
      d.fill = Math.min(1, d.fill + dt / FILL);
      if (d.fill >= 1 && d.fullAt < 0) d.fullAt = now;
    } else if (d.launchedAt < 0 && d.fill > 0) {
      // Let go early: the fill drains back to the left, faster than it filled. Nothing launches.
      d.fill = Math.max(0, d.fill - dt / (FILL * 0.35));
    }
    spring(d.card, 0, 300, 8.5, dt);
    // Held: the press settles in firmly, deepening as the fill grows. Released: a loose spring that
    // pops past rest and wobbles.
    if (d.mode === "charge") spring(d.press, 0.45 + 0.55 * d.fill, 420, 34, dt);
    else spring(d.press, 0, 620, 12, dt);
    // Full and still held: the button trembles by a few tenths of a pixel, re-picked 30 times a second.
    if (d.mode === "charge" && d.fullAt > 0) {
      if (now - d.shakeAt > 33) {
        const amount = 0.35 * smooth(0, 0.25, (now - d.fullAt) / 1000);
        d.shake = [(Math.random() * 2 - 1) * amount, (Math.random() * 2 - 1) * amount * 0.6];
        d.shakeAt = now;
      }
    } else d.shake = [0, 0];

    const f = state(now);
    if (d.launchedAt > 0 && (now - d.launchedAt) / 1000 > 0.45) {
      d.launchedAt = -1;
      d.fill = 0;
    }
    if (f.wave !== null && f.wave >= TAIL[1] + 0.03) {
      d.finish();
      f.wave = null;
    }
    d.engine?.frame(f);

    // After launch the card wobbles like jelly, width against height, so it keeps its volume.
    if (d.el) {
      const sx = 1 - 0.03 * d.card.x;
      const sy = 1 + 0.045 * d.card.x;
      d.el.style.transform = `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    }

    const moving =
      d.mode !== "idle" ||
      d.fill > 0 ||
      d.launchedAt > 0 ||
      Math.abs(d.card.x) > 0.0005 ||
      Math.abs(d.card.v) > 0.005 ||
      Math.abs(d.press.x) > 0.001 ||
      Math.abs(d.press.v) > 0.01;
    if (moving) {
      d.raf = requestAnimationFrame(tick);
      return;
    }
    d.raf = 0;
    d.card = { x: 0, v: 0 };
    d.press = { x: 0, v: 0 };
    d.fullAt = -1;
    d.engine?.frame(state(now));
    if (d.el) d.el.style.transform = "";
  };

  const wake = () => {
    if (d.raf) return;
    d.last = performance.now();
    d.raf = requestAnimationFrame(tick);
  };

  const press = () => {
    if (d.mode !== "idle" || d.launchedAt > 0) return;
    d.mode = "charge";
    d.fullAt = d.fill >= 1 ? performance.now() : -1;
    wake();
  };

  /** Ends a hold. Returns true when the fill was full, so the caller deploys. */
  const release = () => {
    if (d.mode !== "charge") return false;
    d.mode = "idle";
    d.releasedAt = performance.now();
    const full = d.fullAt > 0;
    d.fullAt = -1;
    if (full) {
      d.launchedAt = d.releasedAt;
      d.card.v += 6;
      d.fire();
    }
    wake();
    return full;
  };

  return { d, state, wake, press, release };
}

export function PixelDeploy({
  screens = DEFAULT_SCREENS,
  index,
  onAction,
  palette = ORCHID,
  pixel = 3.2,
  theme = "auto",
}: PixelDeployProps) {
  const [internal, setInternal] = useState(0);
  const count = Math.max(1, screens.length);
  const target = ((index ?? internal) % count + count) % count;
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = useRef(target);
  const [busy, setBusy] = useState(false);
  const [fontsReady, setFontsReady] = useState(0);
  const height = heightOf(screens[target] ?? DEFAULT_SCREENS[0]);
  const resolved = useKitTheme(theme);
  const key = JSON.stringify([screens, palette, pixel, resolved]);

  // The frame loop lives outside React in a ref, so holding the button never re-renders the component.
  const driverRef = useRef<ReturnType<typeof createDriver> | null>(null);
  const driver = () => (driverRef.current ??= createDriver());

  useEffect(() => {
    const el = canvas.current;
    const d = driver().d;
    if (!el) return;
    d.engine = createEngine(el);
    let alive = true;
    document.fonts?.ready.then(() => alive && setFontsReady((n) => n + 1));
    return () => {
      alive = false;
      cancelAnimationFrame(d.raf);
      d.raf = 0;
      d.engine?.dispose();
      d.engine = null;
    };
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const d = driver().d;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const list: DeployScreen[] = JSON.parse(key)[0];
    const look = readLook(d.el, resolved);
    // Sharp and softened copies of a screen, as the wave reads them.
    const pair = (i: number) => {
      const sharp = document.createElement("canvas");
      paint(sharp, list[i], look, dpr, height);
      const soft = document.createElement("canvas");
      soft.width = sharp.width;
      soft.height = sharp.height;
      const ctx = soft.getContext("2d");
      if (ctx) {
        ctx.filter = `blur(${BLUR * dpr}px)`;
        ctx.drawImage(sharp, 0, 0);
      }
      return [sharp, soft];
    };
    const from = shown.current < list.length ? shown.current : target;
    const gl = d.engine;

    if (!gl) {
      // No WebGL: paint the target screen straight onto the canvas.
      paint(el, list[target], look, dpr, height);
      shown.current = target;
      return;
    }

    gl.setup(height, dpr, palette, pixel, look.card);
    const rest = () => {
      const still = pair(target);
      gl.load(still, still);
    };
    d.finish = () => {
      rest();
      d.mode = "idle";
      shown.current = target;
      setBusy(false);
    };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (from === target || reduced || heightOf(list[from]) !== height) {
      rest();
      shown.current = target;
      if (d.mode === "wave") d.mode = "idle";
      gl.frame(driver().state(performance.now()));
      return;
    }

    gl.load(pair(from), pair(target));
    d.mode = "wave";
    d.waveAt = performance.now();
    // Draw the first frame now, so no blank frame shows before the loop picks it up.
    gl.frame(driver().state(d.waveAt));
    setBusy(true);
    driver().wake();
    return () => {
      if (d.mode === "wave") {
        d.mode = "idle";
        shown.current = target;
      }
    };
  }, [target, key, height, palette, pixel, resolved, fontsReady]);

  const current = screens[target] ?? DEFAULT_SCREENS[0];

  const advance = () => {
    const next = (target + 1) % count;
    onAction?.(next, current);
    if (index === undefined) setInternal(next);
  };

  // Releasing a full hold is what deploys. A short hold only fills part way and drains back.
  driver().d.fire = advance;

  const startCharge = () => {
    if (busy) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    driver().press();
  };

  const release = (cancel: boolean) => {
    const d = driver().d;
    // Only a real hold swallows the click that follows; otherwise the click itself deploys.
    if (d.mode === "charge") d.handledAt = performance.now();
    if (cancel) {
      // Pointer lost or focus left: never deploy, just drain the fill.
      if (d.mode === "charge") {
        d.mode = "idle";
        d.fullAt = -1;
        driver().wake();
      }
      return;
    }
    driver().release();
  };

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    startCharge();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
      event.preventDefault();
      startCharge();
    }
  };
  const onKeyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      release(false);
    }
  };
  // A plain click with no hold behind it (assistive tech, or reduced motion) deploys straight away.
  const onClick = () => {
    const d = driver().d;
    if (busy || performance.now() - d.handledAt < 500 || d.mode !== "idle") return;
    d.handledAt = performance.now();
    advance();
  };

  return (
    <div ref={(node) => { driver().d.el = node; }} className="kit pxd" style={{ height }} data-theme={resolved}>
      <canvas ref={canvas} className="pxd-canvas" aria-hidden />
      <div className="pxd-reader" aria-live="polite">
        {current.announce ?? `${current.title}. ${current.figure} ${current.note ?? ""}`}
      </div>
      <button
        type="button"
        className="pxd-go"
        onPointerDown={onPointerDown}
        onPointerUp={() => release(false)}
        onPointerCancel={() => release(true)}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onBlur={() => release(true)}
        onClick={onClick}
        aria-disabled={busy}
        data-done={current.done ?? false}
      >
        {current.action}
      </button>
      <KitStyle />
      <style href="pixel-deploy" precedence="default">{`
        .pxd {
          position: relative;
          width: ${WIDTH}px;
          overflow: hidden;
          border-radius: ${RADIUS}px;
          box-shadow: inset 0 0 0 1px var(--k-line), var(--k-shadow);
          transform-origin: 50% 100%;
          will-change: transform;
          -webkit-tap-highlight-color: transparent;
        }
        .pxd-canvas { display: block; width: 100%; height: 100%; }
        .pxd-reader {
          position: absolute; width: 1px; height: 1px; overflow: hidden;
          clip-path: inset(50%); white-space: nowrap;
        }
        /* The button is drawn in the canvas so the wave can pixelate it; this is its live, transparent hit area. */
        .pxd-go {
          position: absolute; left: 16px; right: 16px; bottom: 16px; height: 40px;
          border: 0; border-radius: 20px; padding: 0; cursor: pointer;
          background: transparent; color: transparent; font: 500 13px ${FONT};
          touch-action: none; user-select: none; -webkit-user-select: none;
        }
        .pxd-go:focus-visible { outline: 2px solid #8b6df2; outline-offset: 2px; }
        .pxd-go[aria-disabled="true"] { cursor: default; background: transparent; }
      `}</style>
    </div>
  );
}
