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

const COUNT = 900;
const TILT = 0.38;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

const points = Array.from({ length: COUNT }, (_, i) => {
  const y = 1 - (i / (COUNT - 1)) * 2;
  const r = Math.sqrt(1 - y * y);
  const a = GOLDEN * i;
  return [Math.cos(a) * r, y, Math.sin(a) * r] as const;
});

export function DotGlobe() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { active } = useEffectActive(ref);

  useFrame((t) => {
    const canvas = ref.current;
    if (!canvas) return;
    const { ctx, width, height } = fitCanvas(canvas);
    if (!ctx) return;
    const radius = Math.min(width, height) * 0.4;
    const [cx, cy] = [width / 2, height / 2];
    const spin = 0.6 + t * 0.35;
    const [sy, cyR] = [Math.sin(spin), Math.cos(spin)];
    const [sx, cxR] = [Math.sin(TILT), Math.cos(TILT)];

    ctx.clearRect(0, 0, width, height);
    for (const [x0, y0, z0] of points) {
      const x1 = x0 * cyR + z0 * sy;
      const z1 = -x0 * sy + z0 * cyR;
      const y2 = y0 * cxR - z1 * sx;
      const z2 = y0 * sx + z1 * cxR;
      const front = z2 > 0;
      const alpha = front ? 0.35 + 0.65 * z2 : 0.12;
      const size = front ? 1 + 0.9 * z2 : 0.8;
      ctx.fillStyle = `oklch(0.3 0.05 260 / ${alpha})`;
      ctx.beginPath();
      ctx.arc(cx + x1 * radius, cy + y2 * radius, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }, active);

  return <canvas ref={ref} aria-hidden className="size-full" />;
}
