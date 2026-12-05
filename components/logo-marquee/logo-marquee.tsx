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

export type LogoMarqueeProps = {
  /** Names in the row. Each gets a small mark. */
  items?: string[];
  /** Pixels per second at rest. */
  speed?: number;
  /** Pixels per second while hovered. */
  hoverSpeed?: number;
};

const ITEMS = ["Northwind", "Lumen", "Halcyon", "Parcel", "Ostrom", "Vela", "Quarry", "Tessel"];

function Row({ items, hidden }: { items: string[]; hidden?: boolean }) {
  return (
    <ul aria-hidden={hidden} className="flex shrink-0 items-center gap-10 pr-10">
      {items.map((name, i) => (
        <li key={name} className="flex items-center gap-2 whitespace-nowrap text-[15px] font-medium tracking-[-0.02em] text-ink/70">
          <span className={`size-4 ${i % 3 === 0 ? "rounded-full" : i % 3 === 1 ? "rounded-[4px] rotate-45" : "rounded-sm"} bg-ink/70`} />
          {name}
        </li>
      ))}
    </ul>
  );
}

/**
 * The row moves on a frame clock: its position is integrated from a velocity, and hover only eases
 * that velocity towards a slower target. Position never depends on the speed, so slowing down or
 * speeding up never makes the row jump.
 */
export function LogoMarquee({ items = ITEMS, speed = 48, hoverSpeed = 15 }: LogoMarqueeProps) {
  const box = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = track.current;
    const outer = box.current;
    if (!el || !outer || reduced) return;
    let raf = 0;
    let last = 0;
    let x = 0;
    let v = speed;
    let target = speed;
    let half = el.scrollWidth / 2;
    let visible = true;

    const sizer = new ResizeObserver(() => {
      half = el.scrollWidth / 2;
    });
    sizer.observe(el);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    seen.observe(outer);
    const slow = () => (target = hoverSpeed);
    const fast = () => (target = speed);
    outer.addEventListener("pointerenter", slow);
    outer.addEventListener("pointerleave", fast);

    const loop = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (visible) {
        // Ease the velocity, not the position: about 0.4 s to settle, the same in both directions.
        v += (target - v) * (1 - Math.exp(-dt * 7));
        x -= v * dt;
        if (half > 0 && x <= -half) x += half;
        el.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      sizer.disconnect();
      seen.disconnect();
      outer.removeEventListener("pointerenter", slow);
      outer.removeEventListener("pointerleave", fast);
    };
  }, [speed, hoverSpeed, reduced]);

  return (
    <div
      ref={box}
      className="w-full overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_18%,#000_82%,transparent)]"
    >
      <div ref={track} className="flex w-max will-change-transform">
        <Row items={items} />
        <Row items={items} hidden />
      </div>
    </div>
  );
}
