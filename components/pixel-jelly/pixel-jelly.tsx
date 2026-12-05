"use client";
import { type FormEvent, useEffect, useRef, useState } from "react";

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

export type PixelJellyProps = {
  /** Heading, top left. A line break in the string breaks the heading. */
  title?: string;
  /** Line under the heading. */
  subtitle?: string;
  /** Small label, top right. */
  index?: string;
  /** Composer placeholder. */
  placeholder?: string;
  /** 3 to 8 hex colours the pixels take, picked by height with dithered blends. */
  palette?: string[];
  /** Grid pitch in CSS px. Each cell draws one square with a gap round it. */
  pixel?: number;
  /** Seconds the jellyfish "thinks" after a question: it pulses a little faster and breathes out rings. */
  think?: number;
  /** Called with the question when it is sent. */
  onAsk?: (question: string) => void;
  /** "auto" follows the page: a dark or light class on <html>, then the system setting. */
  theme?: "dark" | "light" | "auto";
  className?: string;
};

/** The same orchid palette as Pixel deploy: purples into pinks. */
export const ORCHID = ["#A47BFF", "#D366F2", "#FF78C6", "#8B6DF2", "#C79BFF", "#EE5FAE", "#B460E6"];

/* ------------------------------------------------------------- the grid */

/** 4 x 4 ordered dither threshold for a cell, 0..1. A cell lights up where density beats it. */
function order(c: number, r: number) {
  const a = (2 * (c & 1) + 3 * (r & 1)) % 4;
  const b = (2 * ((c >> 1) & 1) + 3 * ((r >> 1) & 1)) % 4;
  return (a * 4 + b + 0.5) / 16;
}

function noise(c: number, r: number) {
  const x = Math.sin(c * 127.1 + r * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* -------------------------------------------------------------- the card */

export function PixelJelly({
  title = "Calm\nIntelligence",
  subtitle = "Ask anything. Kurage drifts beside you while it thinks.",
  index = "001",
  placeholder = "Ask kurage anything…",
  palette = ORCHID,
  pixel = 4,
  think = 2.6,
  onAsk,
  theme = "auto",
  className = "",
}: PixelJellyProps) {
  const resolved = useKitTheme(theme);
  const stage = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [value, setValue] = useState("");
  const [thinking, setThinking] = useState(false);
  // Everything the frame loop reads, outside React so pointer moves never re-render.
  const live = useRef({ thinkAt: -100, pointer: { x: 0, y: 0, on: false }, theme: resolved });
  useEffect(() => {
    live.current.theme = resolved;
  }, [resolved]);
  const colorKey = palette.join(",");

  useEffect(() => {
    const box = stage.current;
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!box || !el || !ctx) return;
    const colors = colorKey.split(",").filter(Boolean);
    const list = colors.length >= 2 ? colors : ORCHID;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const P = Math.max(2.5, pixel);
    const DOT = Math.max(1.5, P - 1);
    const LEVELS = 3;
    let w = 0;
    let h = 0;
    let cols = 0;
    let rows = 0;
    let dpr = 1;
    let grid: HTMLCanvasElement | null = null;
    let raf = 0;
    let visible = true;
    const eased = { x: 0, y: 0, k: 0 };
    let last = 0;
    let phase = 0;
    let sway = 0;
    let halo = 0;
    // Dots batched by colour and strength, so a frame is a handful of fills, not thousands.
    const buckets = list.map(() => Array.from({ length: LEVELS }, () => [] as number[]));

    // The faint dot grid behind everything, drawn once per size and theme.
    const paintGrid = () => {
      grid = document.createElement("canvas");
      grid.width = el.width;
      grid.height = el.height;
      const g = grid.getContext("2d");
      if (!g) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = live.current.theme === "dark" ? "rgba(255,255,255,0.055)" : "rgba(60,40,110,0.07)";
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) g.fillRect(c * P + (P - DOT) / 2, r * P + (P - DOT) / 2, DOT, DOT);
    };
    let gridTheme = "";

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = box.clientWidth;
      h = box.clientHeight;
      el.width = Math.max(1, Math.round(w * dpr));
      el.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / P);
      rows = Math.ceil(h / P);
      paintGrid();
      gridTheme = live.current.theme;
    };

    const draw = (now: number) => {
      const t = now / 1000;
      const L = live.current;
      if (L.theme !== gridTheme) {
        paintGrid();
        gridTheme = L.theme;
      }
      const since = t - L.thinkAt;
      const busy = since >= 0 && since < think;
      const energy = busy ? smooth(0, 0.9, since) * (1 - smooth(think - 1.1, think, since)) : 0;

      // The pointer pulls the jellyfish a little towards it, eased.
      const follow = L.pointer.on ? 1 : 0;
      eased.k += (follow - eased.k) * 0.05;
      eased.x += ((L.pointer.on ? L.pointer.x - w / 2 : 0) - eased.x) * 0.04;
      eased.y += ((L.pointer.on ? L.pointer.y - h * 0.4 : 0) - eased.y) * 0.04;

      // Clocks are integrated, never t × speed: when thinking speeds the pulse up, the phase only
      // changes its rate, so nothing jumps or twitches.
      const dt = last ? Math.min(0.05, t - last) : 0;
      last = t;
      phase += dt * (1.35 + 0.75 * energy);
      sway += dt * (1 + 0.45 * energy);
      if (energy > 0) halo += dt;
      else halo = 0;

      // A long jellyfish leaning on a diagonal: the bell up and to the right, the tentacles trailing
      // down and to the left. Worked out in its own frame: `along` runs from the crown down the body,
      // `side` runs across it.
      const R = Math.min(w, h) * 0.31;
      const lean = 0.55 + Math.sin(t * 0.23) * 0.05 + (eased.k * eased.x) / Math.max(1, w) * 0.2;
      const ax = -Math.sin(lean);
      const ay = Math.cos(lean);
      const pulse = 0.5 + 0.5 * Math.sin(phase);
      const cx = w * 0.7 + Math.sin(t * 0.19) * w * 0.025 + eased.x * 0.05 * eased.k;
      // Each beat pushes the bell a little along its axis, so it glides rather than bobs.
      const push = Math.sin(phase - 0.9) * R * 0.05;
      const cy = h * 0.46 + Math.sin(t * 0.31) * 5 + eased.y * 0.05 * eased.k;
      const bx = cx - ax * push;
      const by = cy - ay * push;
      const rx = R * 0.5 * (1 + 0.09 * pulse);
      const ry = R * 0.92 * (1 - 0.06 * pulse);
      const hemAt = ry * 0.32;
      const strands = 9;

      for (const row of buckets) for (const b of row) b.length = 0;

      for (let r = 0; r < rows; r++) {
        const y = (r + 0.5) * P;
        for (let c = 0; c < cols; c++) {
          const x = (c + 0.5) * P;
          let d = 0;
          const dx = x - bx;
          const dy = y - by;
          const along = dx * ax + dy * ay;
          const side = dx * ay - dy * ax;

          // Bell: a tall dome with a bright shell, fine ribs running down it, and a scalloped hem.
          const u = side / rx;
          const v = along / ry;
          const hem = 0.32 + 0.045 * Math.sin(u * 9 + phase * 1.1);
          const dist = Math.hypot(u, v);
          if (v < hem + 0.1 && dist < 1.08) {
            const shell = 1 - smooth(0.9, 1.04, dist);
            const below = 1 - smooth(hem - 0.05, hem + 0.08, v);
            const rim = 0.4 + 0.52 * smooth(0.55, 0.97, dist);
            const ribs = Math.cos(Math.atan2(u, -v) * 9) > 0.72 && dist > 0.3 ? 0.22 : 0;
            const crown = 0.3 * Math.exp(-(((dist - 0.38) / 0.06) ** 2)) * (v < 0 ? 1 : 0);
            d = Math.max(d, shell * below * Math.min(1, rim + ribs + crown));
          }

          // Tentacles trail down the axis from the hem: fine strands and two frilly arms between them.
          const past = along - hemAt;
          if (past > -P) {
            for (let i = 0; i < strands; i++) {
              const k = i / (strands - 1) - 0.5;
              const frilly = i === 3 || i === 5;
              const len = R * (frilly ? 2.3 : 1.35 + 0.95 * noise(i, 5));
              const q = past / len;
              if (q > 1 || q < -0.05) continue;
              // The wave travels down each strand, and the strands drift a little behind the swim.
              const wave = Math.sin(past * 0.032 - sway * 1.3 + i * 0.9) * (3 + R * 0.16 * q);
              const trail = q * q * R * 0.25;
              const base = k * rx * 1.55 * (1 - 0.45 * q);
              const off = side - (base + wave - trail);
              const width = (frilly ? P * 2.2 + Math.sin(past * 0.25 + sway * 2) * P * 0.7 : P * 0.75) * (1 - 0.5 * q);
              const fade = (1 - Math.max(0, q)) ** 1.1;
              d = Math.max(d, Math.exp(-((off / Math.max(1, width)) ** 2)) * fade * (frilly ? 0.95 : 0.85));
            }
          }

          // Thinking: soft rings breathe out from the bell, evenly spaced, fading as they widen.
          if (energy > 0.001) {
            const rd = Math.hypot(side / 0.7, along + R * 0.1);
            const spacing = R * 0.55;
            const offset = ((halo * R * 0.35) % spacing) + R * 0.75;
            for (let j = 0; j < 3; j++) {
              const ringR = offset + j * spacing;
              const fadeOut = 1 - smooth(R * 0.75, R * 0.75 + spacing * 3, ringR);
              d = Math.max(d, 0.6 * energy * fadeOut * Math.exp(-(((rd - ringR) / (P * 1.1)) ** 2)));
            }
            // The bell itself glows a little brighter.
            if (dist < 1) d = Math.min(1, d + 0.12 * energy);
          }

          // A few motes drift up, very slowly.
          {
            const lane = Math.floor(c / 7);
            const seed = noise(lane, 7);
            if (seed > 0.78) {
              const speed = 8 + seed * 10;
              const ym = h - (((t * speed + seed * 900) % (h + 40)) - 20);
              const xm = (lane * 7 + 3) * P + Math.sin(t * 0.8 + seed * 9) * 5;
              const dm = Math.hypot(x - xm, y - ym);
              if (dm < P * 1.2) d = Math.max(d, 0.5 * (1 - dm / (P * 1.2)) + 0.15);
            }
          }

          // Near the pointer, the pixels glow a little.
          if (eased.k > 0.02 && d > 0.05) {
            const pd = Math.hypot(x - L.pointer.x, y - L.pointer.y);
            d = Math.min(1, d + 0.22 * eased.k * Math.exp(-((pd / 60) ** 2)));
          }

          if (d < 0.04 || order(c, r) >= d) continue;
          // Colour by height through the palette, with each cell dithered towards the next colour.
          const count = list.length;
          const at = (((y / h) * 0.85 + (x / w) * 0.25 + t * 0.03) % 1 + 1) % 1;
          const pos = at * count;
          let pick = Math.floor(pos) % count;
          if (pos - Math.floor(pos) > noise(c, r)) pick = (pick + 1) % count;
          const level = Math.min(LEVELS - 1, Math.floor(d * LEVELS));
          buckets[pick][level].push(c * P + (P - DOT) / 2, r * P + (P - DOT) / 2);
        }
      }

      ctx.clearRect(0, 0, w, h);
      if (grid) ctx.drawImage(grid, 0, 0, w, h);
      const alphas = L.theme === "dark" ? [0.55, 0.8, 1] : [0.7, 0.88, 1];
      buckets.forEach((row, i) => {
        ctx.fillStyle = list[i];
        row.forEach((b, level) => {
          if (!b.length) return;
          ctx.globalAlpha = alphas[level];
          ctx.beginPath();
          for (let j = 0; j < b.length; j += 2) ctx.rect(b[j], b[j + 1], DOT, DOT);
          ctx.fill();
        });
      });
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      if (visible) draw(now);
      raf = requestAnimationFrame(loop);
    };

    resize();
    const sizer = new ResizeObserver(() => {
      resize();
      draw(performance.now());
    });
    sizer.observe(box);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    seen.observe(box);
    if (reduced) draw(4000);
    else raf = requestAnimationFrame(loop);

    const onMove = (event: globalThis.PointerEvent) => {
      const rect = box.getBoundingClientRect();
      live.current.pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top, on: event.pointerType !== "touch" };
    };
    const onLeave = () => {
      live.current.pointer.on = false;
    };
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      sizer.disconnect();
      seen.disconnect();
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerleave", onLeave);
    };
  }, [colorKey, pixel, think]);

  const ask = (event: FormEvent) => {
    event.preventDefault();
    const q = value.trim();
    if (!q) return;
    onAsk?.(q);
    setValue("");
    live.current.thinkAt = performance.now() / 1000;
    setThinking(true);
    window.setTimeout(() => setThinking(false), think * 1000);
  };

  const lines = title.split("\n");

  return (
    <section ref={stage} className={`kit pj ${className}`} data-theme={resolved} aria-label={title.replace("\n", " ")}>
      {/* One field under the whole card, so the copy, the jellyfish, and the composer share one surface. */}
      <canvas ref={canvas} className="pj-canvas" aria-hidden />
      <header className="pj-head">
        <h3 className="pj-title">
          {lines.map((line, i) => (
            <span key={i} className="pj-line" style={{ ["--i" as string]: i }}>
              {line}
            </span>
          ))}
        </h3>
        <span className="pj-index">{index}</span>
      </header>
      <p className="pj-sub" aria-live="polite">
        <span key={thinking ? "thinking" : "idle"} className="pj-swap">
          {thinking ? "Thinking it over…" : subtitle}
        </span>
      </p>

      <div className="pj-spacer" />

      <form className="pj-composer" data-busy={thinking} onSubmit={ask}>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          aria-label="Question"
        />
        <span className="pj-auto">Auto</span>
        <button type="submit" className="pj-send" aria-label="Send" disabled={!value.trim()}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
            <path d="M8 2.5a.75.75 0 0 1 .53.22l4 4a.75.75 0 0 1-1.06 1.06L8.75 5.06V13a.75.75 0 0 1-1.5 0V5.06L4.53 7.78a.75.75 0 0 1-1.06-1.06l4-4A.75.75 0 0 1 8 2.5Z" fill="currentColor" />
          </svg>
        </button>
      </form>

      <KitStyle />
      <style href="pixel-jelly" precedence="default">{CSS}</style>
    </section>
  );
}

const EASE = "var(--k-ease)";

const CSS = `
.pj {
  /* Mapped onto the shared kit tokens; the kit switches the theme. */
  --pj-bg: var(--k-bg); --pj-fg: var(--k-fg); --pj-muted: var(--k-muted); --pj-faint: var(--k-subtle);
  --pj-field: color-mix(in oklab, var(--k-bg) 72%, transparent); --pj-field-edge: var(--k-line);
  --pj-send: var(--k-fg); --pj-send-ink: var(--k-bg);
  position: relative; isolation: isolate; display: flex; flex-direction: column; width: 100%; height: 100%; box-sizing: border-box;
  overflow: hidden; padding: 18px 16px 16px; border-radius: var(--k-r-card); background: var(--pj-bg);
  box-shadow: inset 0 0 0 1px var(--k-line), inset 0 1px 0 var(--k-highlight), var(--k-shadow);
  transition: background-color var(--k-base) ease, box-shadow var(--k-base) ease;
}
.pj-canvas { position: absolute; inset: 0; z-index: -1; width: 100%; height: 100%; display: block; pointer-events: none; }
.pj-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.pj-title { margin: 0; font-size: 26px; line-height: 1.08; font-weight: 500; letter-spacing: -0.035em; }
.pj-line { display: block; animation: pj-rise 0.7s ${EASE} both; animation-delay: calc(var(--i) * 90ms); }
.pj-index { font: 11px/1 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--pj-faint); padding-top: 6px; }
.pj-sub { display: grid; margin: 10px 0 0; max-width: 13rem; font-size: 13px; color: var(--pj-muted); min-height: 2.9em; }
.pj-swap { grid-area: 1 / 1; animation: pj-rise 0.45s ${EASE} both; }
.pj-spacer { flex: 1; }

/* The composer is part of the same surface: a thin outline and a light frost, the grid still showing through. */
.pj-composer {
  display: flex; align-items: center; gap: 8px; height: 42px; padding: 0 5px 0 12px; border-radius: var(--k-r);
  background: var(--pj-field); box-shadow: inset 0 0 0 1px var(--pj-field-edge);
  -webkit-backdrop-filter: blur(3px); backdrop-filter: blur(3px);
  transition: box-shadow 0.3s ease, background-color 0.35s ease;
}
.pj-composer:focus-within { box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--k-accent) 55%, var(--pj-field-edge)), 0 0 0 4px color-mix(in oklab, var(--k-accent) 12%, transparent); }
.pj-composer input { flex: 1; min-width: 0; border: 0; background: none; color: inherit; font: inherit; font-size: 13.5px; outline: none; }
.pj-composer input::placeholder { color: var(--pj-faint); }
.pj-auto { font-size: 12px; color: var(--pj-muted); }
.pj-send {
  display: grid; place-items: center; width: 32px; height: 32px; border: 0; border-radius: var(--k-r-sm); cursor: pointer;
  background: var(--pj-send); color: var(--pj-send-ink);
  transition: opacity 0.2s ease, transform 0.25s ${EASE};
}
.pj-send:disabled { opacity: 0.35; cursor: default; }
.pj-send:active:not(:disabled) { transform: scale(0.9); }
.pj-composer[data-busy="true"] .pj-send { animation: pj-pulse 1.8s ease-in-out infinite; }

@keyframes pj-rise { from { opacity: 0; transform: translateY(8px); filter: blur(5px); } }
@keyframes pj-pulse { 50% { box-shadow: 0 0 0 5px color-mix(in oklab, var(--k-accent) 25%, transparent); } }
@media (prefers-reduced-motion: reduce) {
  .pj * { animation: none !important; transition: none !important; }
}
`;
