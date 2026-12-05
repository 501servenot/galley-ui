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

/* ---- component ---- */

export type ScrambleTextProps = {
  /** The line that decodes into place. */
  text?: string;
  /** Characters the scramble cycles through. */
  glyphs?: string;
  /** Seconds from the first letter appearing to the last one settling. */
  duration?: number;
  /** How many times a second each scrambling letter changes. */
  rate?: number;
  /** Seconds the finished line stays before it dissolves and plays again. */
  hold?: number;
  /** Replay forever. When false, the line decodes once and stays. */
  loop?: boolean;
  /** Classes for the text, e.g. size, font, and colour. */
  className?: string;
};

/** No very wide letters (M, W), so a scrambling glyph never spills far over its neighbours. */
const DEFAULT_GLYPHS = "ABCDEFGHJKLNPQRSTUVXYZabcdefghknopqrstuvxyz0123456789#*+=?";
/** Seconds the finished line takes to dissolve before a replay. */
const OUT = 0.5;

type Plan = {
  chars: string[];
  /** When each letter starts scrambling, and when it settles on its real character. */
  appear: number[];
  settle: number[];
  outAt: number[];
  revealEnd: number;
  holdEnd: number;
  total: number;
};

/** Deterministic 0..1 noise, so every pass and the server render agree. */
function noise(i: number) {
  const x = Math.sin(i * 91.7 + 47.3) * 43758.5453;
  return x - Math.floor(x);
}

function isStill(char: string) {
  return /[\s.,;:!?'"’-]/.test(char);
}

function plan(text: string, duration: number, hold: number): Plan {
  const chars = Array.from(text);
  const n = Math.max(1, chars.length);
  // Letters start in a left-to-right wave over the first ~55% of the duration, then each one
  // scrambles for its own short spell, so they settle slightly out of order and feel organic.
  const spread = duration * 0.55;
  const appear = chars.map((_, i) => (i / n) * spread + noise(i) * 0.06);
  const settle = appear.map((a, i) => Math.min(duration, a + duration * (0.22 + noise(i + 50) * 0.25)));
  const revealEnd = Math.max(duration, ...settle);
  const holdEnd = revealEnd + hold;
  const outAt = chars.map((_, i) => holdEnd + (i / n) * (OUT * 0.6));
  return { chars, appear, settle, outAt, revealEnd, holdEnd, total: holdEnd + OUT };
}

type State = "idle" | "scramble" | "done" | "out";

function stateAt(p: Plan, i: number, t: number): State {
  if (t >= p.outAt[i]) return "out";
  if (t >= p.settle[i] || isStill(p.chars[i])) return t >= p.appear[i] ? "done" : "idle";
  return t >= p.appear[i] ? "scramble" : "idle";
}

const CSS = `
.sx-c { position: relative; display: inline-block; white-space: pre; }
.sx-final { display: inline-block; opacity: 0; filter: blur(8px); transform: translateY(0.14em) scale(0.96); }
.sx-c[data-s="done"] .sx-final, .sx-c[data-s="out"] .sx-final { opacity: 1; filter: none; transform: none; }
.sx-c[data-s="done"] .sx-final { transition: opacity 0.35s ease, filter 0.45s ease, transform 0.6s cubic-bezier(0.16, 1, 0.3, 1); }
.sx-glyph { position: absolute; inset: 0; text-align: center; opacity: 0; pointer-events: none; }
.sx-c[data-s="scramble"] .sx-glyph { opacity: 0.45; filter: blur(0.4px); transition: opacity 0.18s ease; }
.sx-c[data-s="done"] .sx-glyph { opacity: 0; filter: blur(4px); transform: translateY(-0.12em); transition: opacity 0.25s ease, filter 0.3s ease, transform 0.35s ease; }
.sx-c[data-s="out"] { opacity: 0; filter: blur(6px); transform: translateY(-0.08em);
  transition: opacity 0.4s ease, filter 0.4s ease, transform 0.45s ease; }
`;

export function ScrambleText({
  text = "Ship the copy, not the draft.",
  glyphs = DEFAULT_GLYPHS,
  duration = 1.6,
  rate = 14,
  hold = 2.2,
  loop = true,
  className = "max-w-[14ch] px-6 text-center font-display text-[clamp(1.6rem,3.2vw,2.4rem)] leading-[1.05] tracking-[-0.04em] text-ink",
}: ScrambleTextProps) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { active } = useEffectActive(ref);
  const p = useMemo(() => plan(text, Math.max(0.2, duration), Math.max(0, hold)), [text, duration, hold]);
  const pool = Array.from(glyphs.length > 0 ? glyphs : DEFAULT_GLYPHS);

  // Words stay unbreakable and spaces stay plain text, so the line wraps exactly like the final text.
  const tokens: ({ char: string; index: number }[] | " ")[] = [];
  p.chars.forEach((char, index) => {
    if (/\s/.test(char)) return void tokens.push(" ");
    const last = tokens[tokens.length - 1];
    if (Array.isArray(last)) last.push({ char, index });
    else tokens.push([{ char, index }]);
  });

  useFrame((t) => {
    const root = ref.current;
    if (!root) return;
    const cells = root.querySelectorAll<HTMLElement>("[data-i]");
    // Paused, off screen, or reduced motion: the finished line.
    let at = p.revealEnd;
    if (active) {
      // Playback starts from the finished line on screen: dissolve it first, then decode.
      const played = t - OUT;
      at = played < 0 ? p.holdEnd + t : loop ? played % p.total : Math.min(played, p.revealEnd);
    }
    cells.forEach((cell) => {
      const i = Number(cell.dataset.i);
      const state = stateAt(p, i, at);
      if (cell.dataset.s !== state) cell.dataset.s = state;
      if (state !== "scramble") return;
      // Each letter flips at `rate` per second on its own offset, so the noise never pulses in sync.
      const tick = Math.floor(at * rate + noise(i + 9) * 7);
      const glyph = pool[Math.floor(noise(i * 31 + tick) * pool.length)];
      const node = cell.lastElementChild as HTMLElement;
      if (node.textContent !== glyph) node.textContent = glyph;
    });
  }, active);

  return (
    <p ref={ref} className={className}>
      <style href="scramble-text" precedence="default">
        {CSS}
      </style>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {tokens.map((word, w) =>
          word === " " ? (
            " "
          ) : (
            <span key={w} className="inline-block whitespace-nowrap">
              {word.map(({ char, index }) => (
                <span key={index} className="sx-c" data-i={index} data-s="done">
                  <span className="sx-final">{char}</span>
                  <span className="sx-glyph" />
                </span>
              ))}
            </span>
          ),
        )}
      </span>
    </p>
  );
}
