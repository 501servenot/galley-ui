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

const COLS = 64;
const ROWS = 30;
const RAMP = ".,-~:;=!*#$@";

function renderDonut(a: number, b: number): string {
  const out = new Array<string>(COLS * ROWS).fill(" ");
  const depth = new Float32Array(COLS * ROWS);
  const [sa, ca, sb, cb] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b)];

  for (let theta = 0; theta < 6.28; theta += 0.07) {
    const [st, ct] = [Math.sin(theta), Math.cos(theta)];
    for (let phi = 0; phi < 6.28; phi += 0.02) {
      const [sp, cp] = [Math.sin(phi), Math.cos(phi)];
      const h = ct + 2;
      const d = 1 / (sp * h * sa + st * ca + 5);
      const t = sp * h * ca - st * sa;
      const x = Math.floor(COLS / 2 + 30 * d * (cp * h * cb - t * sb));
      const y = Math.floor(ROWS / 2 + 15 * d * (cp * h * sb + t * cb));
      const i = x + COLS * y;
      const lum = Math.floor(8 * ((st * sa - sp * ct * ca) * cb - sp * ct * sa - st * ca - cp * ct * sb));
      if (y >= 0 && y < ROWS && x >= 0 && x < COLS && d > depth[i]) {
        depth[i] = d;
        out[i] = RAMP[Math.max(0, Math.min(RAMP.length - 1, lum))];
      }
    }
  }

  const lines: string[] = [];
  for (let row = 0; row < ROWS; row++) lines.push(out.slice(row * COLS, (row + 1) * COLS).join(""));
  return lines.join("\n");
}

export function AsciiDonut() {
  const ref = useRef<HTMLPreElement>(null);
  const { active } = useEffectActive(ref);

  useFrame((t) => {
    if (ref.current) ref.current.textContent = renderDonut(1 + t * 0.9, 0.6 + t * 0.45);
  }, active);

  return (
    <pre
      ref={ref}
      aria-hidden
      className="font-mono text-[7px] leading-[7px] text-ink sm:text-[8px] sm:leading-[8px]"
    />
  );
}
