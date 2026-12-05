"use client";
import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from "react";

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

const GLYPHS = "0123456789ABCDEF<>/=+*";
const CELL = 12;
const TRAIL = 14;

type Column = { y: number; speed: number; glyphs: string[] };

function seedColumns(count: number, rows: number): Column[] {
  return Array.from({ length: count }, () => ({
    y: Math.random() * rows,
    speed: 4 + Math.random() * 9,
    glyphs: Array.from({ length: rows + TRAIL }, () => GLYPHS[(Math.random() * GLYPHS.length) | 0]),
  }));
}

export function AsciiRain() {
  const ref = useRef<HTMLCanvasElement>(null);
  const columns = useRef<Column[]>([]);
  const last = useRef(0);
  const { active } = useEffectActive(ref);

  useFrame((t) => {
    const canvas = ref.current;
    if (!canvas) return;
    const { ctx, width, height } = fitCanvas(canvas);
    if (!ctx) return;
    const cols = Math.ceil(width / CELL);
    const rows = Math.ceil(height / CELL);
    if (columns.current.length !== cols) columns.current = seedColumns(cols, rows);

    const dt = Math.max(0, Math.min(0.05, t - last.current));
    last.current = t;
    ctx.clearRect(0, 0, width, height);
    ctx.font = `500 ${CELL - 1}px ui-monospace, monospace`;
    ctx.textBaseline = "top";

    columns.current.forEach((col, x) => {
      col.y = (col.y + col.speed * dt) % (rows + TRAIL);
      if (Math.random() < 0.06) col.glyphs[(Math.random() * col.glyphs.length) | 0] = GLYPHS[(Math.random() * GLYPHS.length) | 0];
      const head = Math.floor(col.y);
      for (let k = 0; k < TRAIL; k++) {
        const row = head - k;
        if (row < 0 || row >= rows) continue;
        const alpha = k === 0 ? 1 : 0.75 * (1 - k / TRAIL) + 0.05;
        ctx.fillStyle = k === 0 ? "oklch(0.28 0.06 300)" : `oklch(0.42 0.08 300 / ${alpha})`;
        ctx.fillText(col.glyphs[row], x * CELL, row * CELL);
      }
    });
  }, active);

  return <canvas ref={ref} aria-hidden className="size-full" />;
}
