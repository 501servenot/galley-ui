"use client";
import { type RefObject, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

/* ---- kit: effects/hooks ---- */
const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribeMotion(onChange: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(motionQuery).matches,
    () => false,
  );
}

function useInView<T extends Element>(ref: RefObject<T | null>): boolean {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: "120px",
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  return inView;
}

/** Calls `frame(timeSeconds)` every animation frame while `active`; once otherwise. */
function useFrame(frame: (t: number) => void, active: boolean) {
  const frameRef = useRef(frame);
  useEffect(() => {
    frameRef.current = frame;
  });

  useEffect(() => {
    if (!active) {
      frameRef.current(0);
      return;
    }
    let id = 0;
    const start = performance.now();
    const loop = (now: number) => {
      frameRef.current((now - start) / 1000);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [active]);
}

/** Running state for an effect: visible on screen and motion allowed. */
function useEffectActive<T extends Element>(ref: RefObject<T | null>) {
  const reduced = useReducedMotion();
  const inView = useInView(ref);
  return { active: inView && !reduced, reduced };
}

function fitCanvas(canvas: HTMLCanvasElement) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const { width, height } = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(width * dpr));
  const h = Math.max(1, Math.round(height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext("2d");
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width, height };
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

export type TerminalStep = {
  /** What gets typed after the prompt. */
  command: string;
  /** Lines printed once the command has "run". Leave empty for a command with no answer. */
  output?: string[];
};

export type TerminalTypewriterProps = {
  /** The session to play, top to bottom. */
  script?: TerminalStep[];
  /** Prompt shown before each command. */
  prompt?: string;
  /** Average typing speed in characters per second. Each key gets a small, fixed jitter around it. */
  speed?: number;
  /** Seconds between pressing enter and the first output line. */
  runDelay?: number;
  /** Seconds between output lines rising in. */
  stagger?: number;
  /** Seconds the finished screen stays before the loop restarts. */
  hold?: number;
  /** Replay forever. When false, the session plays once and stays on the last screen. */
  loop?: boolean;
  /** Extra classes for the terminal panel, e.g. a width or a different background. */
  className?: string;
  /** "auto" follows the page: a dark or light class on <html>, then the system setting. */
  theme?: KitTheme;
};

export const DEFAULT_SCRIPT: TerminalStep[] = [
  { command: "galley copy ascii-donut", output: ["✓ prompt copied · 412 chars"] },
  { command: "paste --into cursor", output: ["→ AsciiDonut.tsx written", "→ 0 dependencies added"] },
];
/** Seconds before the next command starts after the last output line. */
const NEXT = 0.6;
/** Seconds the screen takes to fade out before a loop restarts. */
const CLEAR = 0.45;

type Row =
  | { kind: "command"; text: string; start: number; keys: number[] }
  | { kind: "output"; text: string; start: number }
  | { kind: "prompt"; start: number };

type Timeline = { rows: Row[]; total: number; end: number };

/** Deterministic 0..1 noise, so the rhythm is identical on every loop and on the server. */
function noise(i: number) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Every row is laid out up front, so the terminal height never changes while the script plays. */
function buildTimeline(script: TerminalStep[], speed: number, runDelay: number, stagger: number, hold: number): Timeline {
  const cps = Math.max(1, speed);
  const rows: Row[] = [];
  let at = 0.35;
  let seed = 0;
  for (const step of script) {
    const keys: number[] = [];
    let t = at;
    for (const char of step.command) {
      keys.push(t);
      // Humans slow down around spaces and flags.
      const pause = char === " " || char === "-" ? 1.7 : 1;
      t += ((0.65 + noise(seed++) * 0.7) / cps) * pause;
    }
    rows.push({ kind: "command", text: step.command, start: at, keys });
    const output = step.output ?? [];
    at = t + (output.length > 0 ? runDelay : 0);
    output.forEach((text, i) => rows.push({ kind: "output", text, start: at + i * stagger }));
    at += Math.max(0, output.length - 1) * stagger + NEXT;
  }
  rows.push({ kind: "prompt", start: at });
  const end = at + hold;
  return { rows, total: end + CLEAR, end };
}

type Frame = { shown: boolean[]; typed: number[]; caret: number; typing: boolean; clearing: boolean };

function frameAt({ rows, total }: Timeline, t: number): Frame {
  const shown = rows.map((row) => t >= row.start);
  const typed = rows.map((row) => (row.kind === "command" ? row.keys.filter((k) => t >= k).length : 0));
  // The caret sits on the newest visible command or prompt row.
  let caret = 0;
  rows.forEach((row, i) => {
    if (row.kind !== "output" && shown[i]) caret = i;
  });
  const row = rows[caret];
  const typing = row.kind === "command" && typed[caret] < row.keys.length;
  // Between enter and the first output line the command is running: hide the caret.
  const running = row.kind === "command" && !typing;
  return { shown, typed, caret: running ? -1 : caret, typing, clearing: t > total - CLEAR };
}

const CSS = `
/* The panel is a kit card; the terminal text sits on the kit tokens, so it follows the theme. */
.tt { font: 12px/22px ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--k-fg); }
.tt-light { width: 10px; height: 10px; border-radius: 999px; background: var(--k-line); }
.tt-prompt { color: var(--k-subtle); }
.tt-out { color: var(--k-ok); }
.kit[data-theme="dark"] .tt-out { color: color-mix(in oklab, var(--k-ok) 70%, white); }
.tt-caret { background: color-mix(in oklab, var(--k-fg) 80%, transparent); }
.tt-char { display: inline-block; white-space: pre; animation: tt-char 0.16s var(--k-ease) both; }
@keyframes tt-char { from { opacity: 0; transform: translateY(3px); filter: blur(3px); } }
.tt-row { opacity: 0; transform: translateY(10px); filter: blur(6px); }
/* Command rows only nudge in; the result lines get the full rise and unblur. */
.tt-row[data-kind="command"], .tt-row[data-kind="prompt"] { transform: translateY(4px); filter: blur(2px); }
.tt-row[data-shown="true"] { opacity: 1; transform: none; filter: none;
  transition: opacity 0.45s ease, transform 0.55s var(--k-ease), filter 0.5s ease; }
.tt-body { transition: opacity 0.4s ease, filter 0.4s ease, transform 0.4s ease; }
.tt-body[data-clearing="true"] { opacity: 0; filter: blur(4px); transform: translateY(-6px); }
.tt-caret { transition: transform 0.09s ease-out; }
.tt-caret[data-blink="true"] { animation: tt-blink 1.05s steps(1) infinite; }
@keyframes tt-blink { 50% { opacity: 0; } }
`;

export function TerminalTypewriter({
  script = DEFAULT_SCRIPT,
  prompt = "$",
  speed = 20,
  runDelay = 0.45,
  stagger = 0.12,
  hold = 2.4,
  loop = true,
  className = "w-[min(88%,26rem)]",
  theme = "auto",
}: TerminalTypewriterProps) {
  const ref = useRef<HTMLDivElement>(null);
  const resolved = useKitTheme(theme);
  const { active } = useEffectActive(ref);
  // A new array literal on every render should not rebuild the timeline, so key it by content.
  const scriptKey = JSON.stringify(script);
  const timeline = useMemo(
    () => buildTimeline(JSON.parse(scriptKey) as TerminalStep[], speed, runDelay, stagger, hold),
    [scriptKey, speed, runDelay, stagger, hold],
  );
  // Seconds into the session. Paused, off screen, or reduced motion: the finished screen.
  const [time, setTime] = useState<number | null>(null);
  const lastKey = useRef("");
  const finished = timeline.end - 0.01;
  const frame = frameAt(timeline, active && time !== null ? time : finished);

  useFrame((t) => {
    // Playback starts from the finished screen it was showing: fade that out first, then type.
    const played = t - CLEAR;
    const at = !active
      ? finished
      : played < 0
        ? timeline.end + t
        : loop
          ? played % timeline.total
          : Math.min(played, finished);
    const next = frameAt(timeline, at);
    const key = `${next.shown.join()}|${next.typed.join()}|${next.caret}|${next.typing}|${next.clearing}`;
    if (key !== lastKey.current) {
      lastKey.current = key;
      setTime(at);
    }
  }, active);

  // The caret starts after the prompt and the space that follows it.
  const indent = Array.from(prompt).length + 1;

  return (
    <div
      ref={ref}
      data-theme={resolved}
      className={`kit k-card tt ${className}`}
    >
      <KitStyle />
      <style href="terminal-typewriter" precedence="default">
        {CSS}
      </style>
      <div className="mb-3 flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="tt-light" />
        ))}
      </div>
      {/* Screen readers get the whole session once, as plain text; the animated copy is hidden from them. */}
      <div className="sr-only">
        {timeline.rows.map((row, i) =>
          row.kind === "prompt" ? null : (
            <p key={i}>{row.kind === "command" ? `${prompt} ${row.text}` : row.text}</p>
          ),
        )}
      </div>
      <div className="tt-body" data-clearing={frame.clearing} aria-hidden>
        {timeline.rows.map((row, i) => (
          <div key={i} className="tt-row relative h-[22px] overflow-hidden whitespace-nowrap" data-shown={frame.shown[i]} data-kind={row.kind}>
            {row.kind === "output" ? (
              <span className="tt-out">{row.text}</span>
            ) : (
              <>
                <span className="tt-prompt">{prompt} </span>
                {row.kind === "command"
                  ? Array.from(row.text).slice(0, frame.typed[i]).map((char, j) => (
                      <span key={j} className="tt-char">
                        {char}
                      </span>
                    ))
                  : null}
                {frame.caret === i ? (
                  <span
                    aria-hidden
                    className="tt-caret absolute top-[4px] left-0 h-[14px] w-[7px] rounded-[1px]"
                    data-blink={!frame.typing}
                    style={{ transform: `translateX(${indent + frame.typed[i]}ch)` }}
                  />
                ) : null}
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
