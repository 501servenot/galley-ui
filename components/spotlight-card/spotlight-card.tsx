"use client";
import { type PointerEvent, type ReactNode, type RefObject, useEffect, useRef, useState } from "react";

/* ---- kit: motion ---- */
/** Only the characters that change rise in out of a blur; the rest of the number stays still. */
function Roll({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={`k-roll ${className}`} aria-label={text}>
      {Array.from(text).map((char, i) => (
        <span key={`${i}-${char}`} className="k-roll-c" aria-hidden>
          {char}
        </span>
      ))}
    </span>
  );
}

/** A label that swaps with a short blur and rise, only when its text changes. */
function Swap({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={`k-swap ${className}`}>
      <span key={text} className="k-swap-in">
        {text}
      </span>
    </span>
  );
}

/** Opens and closes its children by height. Closed content is inert. */
function Fold({ open, id, children }: { open: boolean; id?: string; children: ReactNode }) {
  return (
    <div className="k-fold" data-open={open} id={id} inert={!open}>
      <div>{children}</div>
    </div>
  );
}

type Spring = { x: number; v: number };

const SPRINGS = {
  /** Panels and rows: settles without overshoot. */
  soft: { stiffness: 220, damping: 26 },
  /** Controls: quick, a hair of overshoot. */
  snappy: { stiffness: 420, damping: 34 },
  /** One moment of delight: overshoots and rings out. */
  bouncy: { stiffness: 300, damping: 12 },
} as const;

/** One step of a damped spring towards `target`. Call it every frame with the frame's dt in seconds. */
function stepSpring(s: Spring, target: number, dt: number, preset: { stiffness: number; damping: number } = SPRINGS.soft) {
  s.v += (-preset.stiffness * (s.x - target) - preset.damping * s.v) * dt;
  s.x += s.v * dt;
  return s.x;
}

/** Is the spring still moving noticeably? Use it to stop a loop once everything has settled. */
const springMoving = (s: Spring, target: number) => Math.abs(s.x - target) > 0.0005 || Math.abs(s.v) > 0.005;

/**
 * Runs `frame(dt, t)` every animation frame while the element is on screen and motion is allowed.
 * Return false from `frame` to stop until `wake()` is called again. dt is capped, so a background tab
 * never makes things lurch.
 */
function useFrameLoop<T extends Element>(
  ref: RefObject<T | null>,
  frame: (dt: number, t: number) => boolean | void,
) {
  const latest = useRef(frame);
  const wake = useRef<() => void>(() => {});
  useEffect(() => {
    latest.current = frame;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    let visible = true;
    const loop = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const keep = !visible || latest.current(dt, now / 1000) !== false;
      raf = keep && visible ? requestAnimationFrame(loop) : 0;
      if (!raf) last = 0;
    };
    wake.current = () => {
      if (!raf && visible && !reduced) raf = requestAnimationFrame(loop);
    };
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake.current();
    });
    seen.observe(el);
    if (reduced) latest.current(0, performance.now() / 1000);
    else wake.current();
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
    };
  }, [ref]);
  return () => wake.current();
}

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

export type SpotlightDay = {
  /** Short label under the bar, e.g. "M". */
  label: string;
  /** Full name, shown in the heading while the bar is hovered. */
  name?: string;
  value: number;
};

export type SpotlightCardProps = {
  /** Heading while nothing is hovered. */
  title?: string;
  /** One bar per day. */
  days?: SpotlightDay[];
  /** Bar colour at its deepest. Lower bars are lighter tints of it. Defaults to the kit accent. */
  accent?: string;
  /** Formats the big number. */
  format?: (value: number) => string;
  /** Muted line under the number while nothing is hovered. */
  note?: string;
  /** "auto" follows the page: a dark or light class on <html>, then the system setting. */
  theme?: "dark" | "light" | "auto";
  className?: string;
};

export const SAMPLE_WEEK: SpotlightDay[] = [
  { label: "M", name: "Monday", value: 286 },
  { label: "T", name: "Tuesday", value: 342 },
  { label: "W", name: "Wednesday", value: 298 },
  { label: "T", name: "Thursday", value: 415 },
  { label: "F", name: "Friday", value: 468 },
  { label: "S", name: "Saturday", value: 231 },
  { label: "S", name: "Sunday", value: 378 },
];

const money = (value: number) => `$${Math.round(value).toLocaleString("en-US")}`;

export function SpotlightCard({
  title = "Usage · this week",
  days = SAMPLE_WEEK,
  accent,
  format = money,
  note = "Hover a day to see its spend.",
  theme = "auto",
  className = "w-[min(82%,19rem)]",
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const resolved = useKitTheme(theme);
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...days.map((d) => d.value), 1);
  const total = days.reduce((sum, d) => sum + d.value, 0);
  const day = active === null ? null : days[active];

  function onMove(event: PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el || event.pointerType === "touch") return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--x", `${event.clientX - rect.left}px`);
    el.style.setProperty("--y", `${event.clientY - rect.top}px`);
    el.style.setProperty("--glow", "1");
  }

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={() => {
        ref.current?.style.setProperty("--glow", "0");
        setActive(null);
      }}
      data-theme={resolved}
      className={`kit sc relative p-4 text-left ${className}`}
      style={accent ? { ["--sc-accent" as string]: accent } : undefined}
    >
      <p className="sc-title">
        <Swap text={day ? (day.name ?? day.label) : title} />
      </p>
      <p className="sc-value" aria-live="polite" aria-label={day ? `${day.name ?? day.label}: ${format(day.value)}` : `${title}: ${format(total)}`}>
        <Roll text={format(day ? day.value : total)} />
      </p>
      <p className="sc-note">
        <Swap text={day ? `${Math.round((day.value / total) * 100)}% of the week` : note} />
      </p>

      <div className="sc-chart" onPointerLeave={() => setActive(null)}>
        {days.map((d, i) => {
          const k = d.value / max;
          return (
            <button
              key={i}
              type="button"
              className="sc-col"
              data-active={active === i}
              data-dim={active !== null && active !== i}
              aria-label={`${d.name ?? d.label}: ${format(d.value)}`}
              onPointerEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              style={{ ["--sc-k" as string]: k.toFixed(3), ["--i" as string]: i }}
            >
              <span className="sc-bar" />
              <span className="sc-label">{d.label}</span>
            </button>
          );
        })}
      </div>

      <KitStyle />
      <style href="spotlight-card" precedence="default">{`
        .sc {
          --x: 50%; --y: 50%; --glow: 0;
          /* Mapped onto the shared kit tokens; the kit switches the theme. */
          --sc-accent: var(--k-accent);
          --sc-bg: var(--k-bg); --sc-fg: var(--k-fg); --sc-muted: var(--k-muted); --sc-faint: var(--k-subtle);
          --sc-label: var(--k-subtle); --sc-strong: var(--k-fg);
          --sc-deep: #24104f; --sc-pale: #ffffff; --sc-wash: 18%; --sc-rim: white;
          isolation: isolate; background: var(--sc-bg); border-radius: var(--k-r-card);
          box-shadow: inset 0 0 0 1px var(--k-line), inset 0 1px 0 var(--k-highlight), var(--k-shadow);
          transition: background-color var(--k-base) ease, box-shadow var(--k-base) ease;
        }
        .sc[data-theme="light"] {
          /* On white the scale runs from a soft lilac to a rich purple, still deepest where the bar is tallest. */
          --sc-deep: #3a1a8a; --sc-pale: #f3eeff; --sc-wash: 12%; --sc-rim: var(--k-accent);
        }
        /* The spotlight: a soft wash under the pointer and a brighter light on the border. */
        .sc::before, .sc::after {
          content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
          opacity: var(--glow); transition: opacity 300ms ease;
        }
        .sc::before { z-index: -1; background: radial-gradient(220px circle at var(--x) var(--y), color-mix(in oklab, var(--sc-accent) var(--sc-wash), transparent), transparent 70%); }
        .sc::after {
          padding: 1px;
          background: radial-gradient(180px circle at var(--x) var(--y), color-mix(in oklab, var(--sc-accent) 75%, var(--sc-rim)), transparent 70%);
          -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor;
          mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude;
        }
        .sc-title { margin: 0; font-size: 11px; font-weight: 500; letter-spacing: 0.06em; text-transform: uppercase; color: var(--sc-faint); }
        .sc-value { margin: 10px 0 0; font-size: 30px; line-height: 1.05; letter-spacing: -0.03em; font-weight: 500; }
        .sc-note { margin: 4px 0 0; font-size: 12px; color: var(--sc-muted); }

        .sc-chart { display: flex; gap: 6px; height: 74px; margin-top: 18px; }
        /* Each column is the whole hover target: the bar, the space above it, and its label. */
        .sc-col {
          flex: 1; display: flex; flex-direction: column; justify-content: flex-end; align-items: stretch; gap: 6px;
          padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer;
          transition: opacity 0.25s ease;
        }
        .sc-col:focus-visible { outline: none; }
        .sc-col:focus-visible .sc-bar { box-shadow: 0 0 0 2px color-mix(in oklab, var(--sc-accent) 70%, white); }
        .sc-col[data-dim="true"] { opacity: 0.45; }
        .sc[data-theme="light"] .sc-col[data-dim="true"] { opacity: 0.4; }
        /* In light, the hovered bar deepens rather than brightening towards white. */
        .sc[data-theme="light"] .sc-col[data-active="true"] .sc-bar { filter: saturate(1.2) brightness(0.95); }
        /* Taller bars are deeper: the colour runs from a pale tint to the full accent. */
        .sc-bar {
          display: block; height: calc(var(--sc-k) * 52px); min-height: 4px; border-radius: var(--k-r-sm);
          /* Low bars are a pale tint of the accent; the tallest is a deep shade of it. */
          background: color-mix(
            in oklab,
            color-mix(in oklab, var(--sc-accent) 72%, var(--sc-deep)) calc(var(--sc-k) * var(--sc-k) * 100%),
            color-mix(in oklab, var(--sc-accent) 30%, var(--sc-pale))
          );
          transform-origin: bottom;
          animation: sc-grow 0.7s var(--k-ease) both; animation-delay: calc(var(--i) * 45ms);
          transition: transform 0.35s var(--k-ease), filter 0.25s ease, box-shadow 0.25s ease;
        }
        .sc-col[data-active="true"] .sc-bar {
          transform: scaleY(1.06);
          filter: brightness(1.18) saturate(1.15);
          box-shadow: 0 0 14px -2px color-mix(in oklab, var(--sc-accent) 70%, transparent);
        }
        .sc-label { font-size: 11px; line-height: 1; text-align: center; color: var(--sc-label); transition: color 0.25s ease; }
        .sc-col[data-active="true"] .sc-label { color: var(--sc-strong); }


        @keyframes sc-grow { from { transform: scaleY(0); } }
        @media (prefers-reduced-motion: reduce) {
          .sc *, .sc::before, .sc::after { animation: none !important; transition: none !important; }
        }
      `}</style>
    </div>
  );
}
