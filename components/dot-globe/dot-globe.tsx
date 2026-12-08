"use client";
import { type CSSProperties, type PointerEvent as ReactPointerEvent, type RefObject, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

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

export type GlobeMarker = {
  id: string;
  lat: number;
  lng: number;
  /** Shown in the capsule before the coordinates. Leave out for coordinates alone. */
  label?: string;
};

/** A route between two markers, by id. */
export type GlobeArc = { from: string; to: string };

export type DotGlobeProps = {
  markers?: GlobeMarker[];
  arcs?: GlobeArc[];
  /** The one colour of the dots, routes, markers and capsule text. Defaults to the page ink. */
  color?: string;
  /** "auto" follows a dark or light class on <html>, then the system setting. */
  theme?: KitTheme;
  /** Degrees per second the globe turns on its own while nobody is dragging it. 0 holds it still. */
  autoRotate?: number;
  /** Click (without dragging) the globe to drop a marker there; each new pick draws a route from the last one. */
  pickable?: boolean;
  /** How many picked markers stay; the oldest fades out when a new one lands. */
  maxPicks?: number;
  onPick?: (marker: GlobeMarker) => void;
  /** The point that faces you at first. */
  initialView?: { lat: number; lng: number };
  className?: string;
};

export const DEFAULT_MARKERS: GlobeMarker[] = [
  { id: "sha", lat: 31.23, lng: 121.47, label: "Shanghai" },
  { id: "sfo", lat: 37.77, lng: -122.42, label: "San Francisco" },
  { id: "lhr", lat: 51.51, lng: -0.13, label: "London" },
  { id: "sin", lat: 1.35, lng: 103.82, label: "Singapore" },
  { id: "nyc", lat: 40.71, lng: -74.01, label: "New York" },
];

export const DEFAULT_ARCS: GlobeArc[] = [
  { from: "sha", to: "sfo" },
  { from: "sin", to: "lhr" },
  { from: "lhr", to: "nyc" },
];

/**
 * Simplified coastlines as [lng, lat] rings. They are filled once, even-odd (so Hudson Bay, the
 * Black Sea and the Caspian come out as holes), into a small equirectangular mask the dots sample.
 */
const LAND: number[][][] = [
  // North America
  [[-168,66],[-162,70],[-156,71.3],[-140,69.6],[-128,70],[-115,68.5],[-95,69],[-85,70],[-80,73],[-70,67],[-62,60],[-56,53],[-60,47],[-66,44.5],[-70,41.5],[-74,40.5],[-76,35],[-81,31],[-80,25.5],[-82,27],[-84,30],[-89,30],[-94,29.5],[-97,27],[-97.5,22],[-95,18.7],[-91,18.5],[-87,21.5],[-88,16],[-83.5,15],[-83,10],[-79.5,9],[-77.5,8],[-80,7.5],[-83,8.5],[-86,11.5],[-88,13.5],[-92,14.5],[-96,15.7],[-101,17.5],[-105.5,20],[-105.5,23],[-109,25.5],[-112.5,29.5],[-114.5,31],[-112,26],[-110,23],[-114,28],[-117,32.5],[-120.5,34.5],[-122.5,37.5],[-124,40.5],[-124,46],[-124.5,48.5],[-127,50.5],[-131,54],[-135,57.5],[-140,59.8],[-146,61],[-152,59],[-158,57],[-163,55],[-158,58.5],[-162,60],[-165,62.5],[-164.5,64.5]],
  // Hudson Bay (hole)
  [[-95,58.5],[-92.5,57],[-87,55.5],[-82,53],[-79.5,55],[-77,60],[-78,62.5],[-83,64],[-88,64],[-93,61.5]],
  // Arctic islands
  [[-120,71.5],[-105,73],[-95,74.5],[-88,76],[-80,79],[-70,82.5],[-90,82],[-100,80],[-115,77],[-125,74]],
  [[-80,73.5],[-72,71],[-66,68],[-62,66.5],[-65,63.5],[-71,63],[-77,65],[-74,67.5],[-82,70],[-88,72.5]],
  // Greenland
  [[-73,78],[-60,82],[-35,83.5],[-20,82],[-18,77],[-20,72],[-24,69],[-32,68],[-40,65],[-43,60],[-48,61],[-52,64.5],[-54,68],[-55,71],[-58,75.5],[-66,77]],
  // Cuba, Hispaniola
  [[-85,21.8],[-82,23.1],[-79,22.6],[-74.2,20.2],[-77,19.9],[-80,21.6]],
  [[-74.4,18.4],[-72.8,19.9],[-69.9,19.6],[-68.4,18.6],[-71,18]],
  // South America
  [[-77.5,8],[-72,12],[-63,10.7],[-60,8.5],[-55,5.8],[-51,4.2],[-50,0],[-44,-2.5],[-35,-5],[-35,-9],[-39,-13],[-39,-18],[-41,-22],[-45,-23.5],[-48.5,-26],[-48.5,-28.5],[-53,-33.5],[-58,-34.5],[-57,-38],[-62,-39],[-65,-41],[-63.5,-42.5],[-65.5,-45],[-67.5,-46.5],[-66,-48],[-68.5,-50.5],[-69,-52.5],[-71.5,-53.5],[-74.5,-52],[-75.5,-47],[-73.5,-42],[-73.5,-37],[-71.5,-30],[-70.5,-23],[-70,-18],[-75,-15],[-77,-12],[-79.5,-7.5],[-81,-5],[-80,-2],[-80,1],[-78.5,2.5],[-77.5,4]],
  // Eurasia
  [[-9,43],[-9.5,39],[-9,37],[-6,36],[-2,36.7],[0,38.5],[3,41.8],[3,43.3],[7,43.6],[10,44],[11,42.5],[13,41],[15.5,40],[16,38],[17,39],[18.5,40],[16,41.5],[14,42.5],[12.3,44.3],[13.5,45.7],[15,45],[19.5,42],[20,39.5],[22.5,36.5],[23.5,38],[22.8,40.5],[26,40.8],[26.2,39.5],[27,37.5],[30,36.2],[36,36.5],[36,34.5],[35,33],[34.3,31.3],[35,29.5],[39,22],[42.5,15],[43.5,12.7],[45,13],[52,16],[55,17.5],[57.5,18.8],[59.8,22.5],[56.5,24.5],[56,26.2],[51.5,24],[50,26.5],[48,29.5],[50,30],[51.5,27.8],[54,26.5],[56.5,27],[58,25.6],[62,25.2],[66.5,25.4],[68,23.7],[69.5,22.5],[72.8,21],[73,18],[74,15],[75,12],[76.5,8.5],[77.5,8],[78.2,8.9],[79.8,10.3],[80.2,13],[80,15.5],[82.3,16.6],[85,19.5],[87,21.5],[89,21.8],[91,22.5],[92.3,21],[94,18],[94.5,16],[97.5,16.5],[98.5,13],[99.2,10],[100.5,7],[101.3,2.8],[103.5,1.3],[104.2,1.4],[103.5,4],[103,5.6],[101,6.8],[100,9],[99.5,10.6],[100,13.4],[101,12.7],[102.5,12],[105,8.6],[106.7,10.3],[109.2,11.6],[108.8,15.4],[106.5,18],[106,20],[108,21.5],[110.3,20.3],[111,21.5],[114,22.3],[117,23.5],[119.5,25.5],[121.5,28.5],[122,30.8],[121,32.5],[120.3,34.5],[119.2,35],[120.5,36.2],[122.5,37],[121,37.8],[118.8,37.4],[118,38.6],[121.5,40.8],[121.5,39],[124,39.8],[125,37.8],[126.5,34.5],[129.3,35.2],[129.5,37],[128.5,38.5],[129.8,41],[130.7,42.3],[133,42.8],[135.5,43.8],[138,46.5],[140.4,48.5],[141.4,52.4],[140.6,53.5],[137,54],[135.5,54.7],[137.5,56.5],[142,59],[145.5,59.4],[149,59.5],[152.5,59],[155,59.3],[155.5,57],[156.7,51],[158.5,52.9],[160.2,54.4],[162,56.2],[163.2,58],[164.5,59.8],[166.3,59.8],[170.3,60],[173.7,61.7],[178,62.5],[179.5,64.5],[180,65],[180,69],[176,69.8],[170,70],[163,69.6],[160,70.8],[150,71.6],[140,72.5],[130,71],[128,72.8],[122,73],[113,73.7],[110,76.7],[104,77.7],[98,76],[89,75.5],[80,73.5],[80.5,72.5],[73.5,68.5],[73,72],[68.5,73],[66,69.5],[61,69.8],[57,68.5],[53.5,68.8],[48.5,67.5],[44,68.5],[41,66.5],[38,64.3],[34.8,66],[33,68],[41,67.2],[38,69],[33,69.5],[29,70.8],[25,71.1],[20,70],[15,68.5],[12.5,65.5],[10.5,64],[8,63],[5,62],[5,59.5],[6.5,58],[8,58.1],[10.5,59.3],[11.5,58.5],[12.6,56.2],[14.5,56.2],[16,56.5],[16.6,57.8],[18.5,59.5],[17.2,61],[17.8,63],[21.5,65],[25.5,65.4],[22.5,63],[21.2,61],[22.8,60],[29,60.2],[24,59.3],[23.5,58],[21.5,57.2],[21,55.5],[19.5,54.4],[15,54],[13,54.5],[11,54],[10,55],[9,57.1],[8.2,55.5],[8.6,53.9],[7,53.5],[4.5,52.5],[3.5,51.4],[1.6,50.9],[1.4,50],[-1,49.4],[-1.6,48.6],[-4.6,48.4],[-4.3,47.8],[-2,47],[-1.2,46.2],[-1.5,43.5],[-4.5,43.4],[-8,43.7]],
  // Black Sea, Caspian (holes)
  [[28,41.5],[28.5,43.5],[30,45.5],[33,46],[35,45.3],[38,47],[39.5,47],[38,45.2],[41.5,41.8],[36,41.5],[33,42]],
  [[47,45],[49,46.5],[53,47],[53,44.5],[51,42],[53,40],[54,37.5],[50,37],[49,38],[49.5,40.2],[48,42.5]],
  // Britain, Ireland, Iceland
  [[-5.7,50],[1.5,51.2],[1.7,52.7],[0,53.4],[-0.5,54.5],[-2,55.9],[-3,58.6],[-5,58.6],[-6.2,56.7],[-5.5,55.3],[-3,54.9],[-3.2,53.4],[-4.6,52.8],[-5.2,51.7],[-3.5,51.4]],
  [[-6,52],[-6,54],[-7.5,55.3],[-10,54.2],[-10.2,51.6],[-8,51.5]],
  [[-24,65.5],[-22,66.4],[-16,66.5],[-13.6,65.1],[-15,64.3],[-18.7,63.4],[-22.7,63.8]],
  // Africa, Madagascar
  [[-17,21],[-16.5,24],[-14.5,26.5],[-13,27.8],[-10,29.5],[-9.7,31.5],[-6.8,34],[-5.9,35.8],[-2,35.1],[1,36.5],[4,36.9],[10,37.3],[11,35.5],[10,34],[11.2,33.2],[15.2,32.3],[19,30.3],[20,32],[23,32.7],[25,31.7],[29,30.9],[32.4,31.2],[34.2,31.3],[34.9,29.5],[33,28],[35,24],[37.3,21],[38.5,18],[39.7,15.5],[42.5,12.6],[43.3,11.8],[44.5,10.4],[48,11.2],[51.2,11.8],[51,10.4],[49,6],[46,2],[43,-1],[41,-2.5],[39.5,-5],[39,-8.5],[40.5,-10.5],[40.6,-15],[37.5,-17.5],[35,-19.8],[35.5,-24],[32.9,-26],[32.4,-28.6],[30,-31.3],[27.5,-33.3],[25,-34],[22,-34.2],[20,-34.8],[18.4,-34],[17.8,-31.5],[16.5,-28.6],[15,-26.5],[14.5,-22.8],[13.2,-20],[11.8,-17],[12.2,-14],[13.7,-10.8],[13,-8],[12.2,-5.8],[11,-3.8],[9.5,-1.5],[9.3,1],[9.8,3],[9,4],[8.5,4.6],[6,4.3],[4.5,6.3],[1.5,6.1],[-2,4.8],[-4.5,5.2],[-7.5,4.4],[-9.5,5.6],[-11.5,6.9],[-13.2,8.8],[-15,11],[-16.8,12.5],[-17.2,14.8],[-16.5,16.2],[-16.2,19]],
  [[44.2,-25],[47,-25],[48,-21],[49.5,-17],[50.5,-15.5],[49.3,-12],[47.5,-14],[44.5,-16.2],[43.3,-21.5]],
  // Japan, Taiwan, Philippines
  [[130,31.2],[131.5,31.5],[132,33.8],[135,33.6],[136.8,34.3],[139,34.8],[140.8,35.7],[141,38],[142,39.5],[141.5,41.4],[143.3,42],[145.6,43.3],[144.5,44],[141.8,45.4],[141.4,43.4],[140.2,42],[140,40.5],[139.8,38.5],[138.5,37.5],[137,37],[136,35.7],[132.6,35.5],[131,34.5],[129.6,33.3]],
  [[120.2,22.6],[121,22],[122,25],[121.5,25.3],[120.1,23.5]],
  [[120,16],[120.6,18.5],[122.3,18.5],[122,16.3],[124,13],[121.5,13.8],[120.6,14.3]],
  [[122,7],[125.5,5.6],[126.6,7.3],[125.5,9.8],[123.5,8.5]],
  // Indonesia, New Guinea
  [[109,1.8],[110,1],[111,1.5],[113.2,3.2],[115.5,5.2],[117,7],[119.2,5],[118,4.2],[118.5,1],[117.5,0.5],[116.3,-2],[116,-3.8],[114.5,-3.5],[111.8,-3],[110,-1.6],[109,0]],
  [[95.3,5.6],[97.5,5.2],[100.4,2.2],[104,-1],[106,-3],[105.8,-5.8],[104.5,-5.9],[101.5,-3],[98.7,1.5]],
  [[105.2,-6.8],[106,-6],[108.5,-6.4],[111,-6.4],[112.6,-6.9],[114.5,-7.8],[112,-8.3],[108,-7.8]],
  [[119.4,-5.5],[120.5,-5.5],[120.8,-2.6],[121.5,-1],[123.3,-1],[124.5,1.2],[125.2,1.6],[123,0.9],[120.5,0.6],[119.8,-0.2],[118.8,-2.8]],
  [[131,-1.5],[134,-0.9],[138,-1.6],[141,-2.6],[145,-4.3],[147.5,-6],[147.9,-8.2],[150,-10.4],[147,-10.2],[144,-7.8],[142.5,-9.2],[141,-9.1],[138,-8.3],[137.6,-5.2],[134,-3.8],[132,-2.8]],
  // Australia, Tasmania, New Zealand
  [[114,-22],[114.2,-26],[115,-30],[115,-33.6],[117.8,-35.1],[121,-33.8],[124,-33],[126,-32.2],[129,-31.6],[131.5,-31.5],[134,-32.8],[135.6,-34.8],[137.5,-33.5],[138,-35.5],[139.6,-36.8],[140.8,-38],[143.5,-38.8],[146.3,-39.1],[148,-37.8],[150,-37.4],[150.1,-35.7],[151.3,-33.8],[152.5,-32],[153.6,-28.5],[153,-25.3],[150.8,-22.6],[149.3,-21.2],[146.3,-19],[145.4,-16],[145.3,-14.8],[143.5,-12.8],[142.5,-10.7],[141.6,-12.8],[141.5,-15.5],[140.5,-17.6],[139,-17],[137,-15.8],[136,-14.5],[136.8,-12.2],[133,-11.3],[131,-12.2],[130,-13.3],[129.4,-14.8],[127.8,-14.1],[126,-14.2],[124.2,-16.3],[122.2,-17.8],[121,-19.5],[118.7,-20.3],[116.7,-20.6]],
  [[144.6,-40.7],[148.3,-40.9],[148,-43.2],[146,-43.6],[145.2,-42.2]],
  [[172.7,-34.5],[174.5,-36.5],[176,-37.6],[178.5,-37.7],[177.9,-39.2],[176.9,-39.6],[175.2,-41.6],[174.6,-41.2],[174.8,-39.8],[173.8,-39.2],[174.6,-38],[174.3,-36.9]],
  [[172.6,-40.5],[174.2,-41.2],[173.5,-42.8],[172.7,-43.7],[171.2,-44.5],[169,-46.6],[166.5,-46],[166.7,-45],[168.4,-44],[170.8,-42.8]],
  // Antarctica
  [[-180,-90],[180,-90],[180,-78],[170,-71],[160,-70],[140,-66.5],[120,-66.5],[100,-65.5],[80,-67.5],[70,-68],[60,-67],[40,-69],[20,-70],[0,-70.5],[-20,-72],[-30,-77],[-45,-78],[-60,-73],[-60,-64],[-58,-63.2],[-65,-67],[-70,-71],[-80,-73],[-100,-73],[-120,-73.5],[-140,-75.5],[-160,-78],[-180,-78]],
];

const SAMPLES = 15000;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const RAD = Math.PI / 180;
/** Seconds a route takes to fly from one end to the other, and the gap before the next flight. */
const FLIGHT = 1.6;
const CYCLE = 3.4;
const TRAIL = 0.3;

type V3 = [number, number, number];

let landCache: Float32Array | null = null;

/** Unit vectors of the Fibonacci-sphere points that fall on land, built once. */
function landDots(): Float32Array {
  if (landCache) return landCache;
  const W = 720;
  const H = 360;
  const mask = document.createElement("canvas");
  mask.width = W;
  mask.height = H;
  const ctx = mask.getContext("2d", { willReadFrequently: true });
  if (!ctx) return (landCache = new Float32Array());
  ctx.beginPath();
  for (const ring of LAND) {
    ring.forEach(([lng, lat], i) => {
      const x = ((lng + 180) / 360) * W;
      const y = ((90 - lat) / 180) * H;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
  }
  ctx.fill("evenodd");
  const data = ctx.getImageData(0, 0, W, H).data;
  const out: number[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const y = 1 - (2 * (i + 0.5)) / SAMPLES;
    const r = Math.sqrt(1 - y * y);
    const a = GOLDEN * i;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const lat = Math.asin(y) / RAD;
    const lng = Math.atan2(x, z) / RAD;
    const px = Math.min(W - 1, Math.floor(((lng + 180) / 360) * W));
    const py = Math.min(H - 1, Math.floor(((90 - lat) / 180) * H));
    if (data[(py * W + px) * 4 + 3] > 127) out.push(x, y, z);
  }
  return (landCache = new Float32Array(out));
}

/** Longitude 0 faces +z, north is +y. */
function toVec(lat: number, lng: number): V3 {
  const la = lat * RAD;
  const lo = lng * RAD;
  return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
}

/** A great circle from a to b, lifted off the surface most in the middle, longer routes higher. */
function arcPath(a: V3, b: V3, n = 72): Float32Array {
  const d = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const om = Math.acos(d);
  const so = Math.sin(om);
  const lift = 0.05 + 0.3 * (om / Math.PI);
  const out = new Float32Array((n + 1) * 3);
  for (let j = 0; j <= n; j++) {
    const t = j / n;
    const wa = so < 1e-4 ? 1 - t : Math.sin((1 - t) * om) / so;
    const wb = so < 1e-4 ? t : Math.sin(t * om) / so;
    let x = wa * a[0] + wb * b[0];
    let y = wa * a[1] + wb * b[1];
    let z = wa * a[2] + wb * b[2];
    const len = Math.hypot(x, y, z) || 1;
    const h = (1 + lift * Math.sin(Math.PI * t)) / len;
    x *= h;
    y *= h;
    z *= h;
    out.set([x, y, z], j * 3);
  }
  return out;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const approach = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));

function formatCoord(lat: number, lng: number) {
  return `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? "N" : "S"} ${Math.abs(lng).toFixed(1)}°${lng >= 0 ? "E" : "W"}`;
}

type MarkerSim = { v: V3; pres: number; target: number; vis: number; seed: number };
type ArcSim = { path: Float32Array; born: number; pres: number; target: number };

/**
 * A globe of dots in one colour. Drag to turn it; it turns on its own when left alone. Markers carry
 * a capsule with their coordinates that fades, blurs and shrinks as it rounds the far side; routes
 * draw themselves in and a comet flies along each, pinging the destination as it lands.
 */
export function DotGlobe({
  markers = DEFAULT_MARKERS,
  arcs = DEFAULT_ARCS,
  color,
  theme = "auto",
  autoRotate = 8,
  pickable = true,
  maxPicks = 4,
  onPick,
  initialView = { lat: 24, lng: 80 },
  className,
}: DotGlobeProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const inView = useInView(root);
  const reduced = useReducedMotion();
  const resolved = useKitTheme(theme);
  const ink = color ?? (resolved === "dark" ? "#e6e9f0" : "#1f2633");

  const [picks, setPicks] = useState<GlobeMarker[]>([]);
  const pickCount = useRef(0);

  const allMarkers = useMemo(() => [...markers, ...picks], [markers, picks]);
  const allArcs = useMemo(
    () => [...arcs, ...picks.slice(1).map((p, i) => ({ from: picks[i].id, to: p.id }))],
    [arcs, picks],
  );

  // Markers that were removed stay mounted while their capsule fades out; the frame loop drops them.
  const markerKey = allMarkers.map((m) => m.id).join("|");
  const [seen, setSeen] = useState({ key: markerKey, list: allMarkers });
  const [leaving, setLeaving] = useState<GlobeMarker[]>([]);
  if (seen.key !== markerKey) {
    const gone = seen.list.filter((m) => !allMarkers.some((n) => n.id === m.id));
    setLeaving((list) => [...list.filter((m) => !allMarkers.some((n) => n.id === m.id)), ...gone]);
    setSeen({ key: markerKey, list: allMarkers });
  }
  const cards = [...allMarkers, ...leaving.filter((m) => !allMarkers.some((n) => n.id === m.id))];

  const sim = useRef({
    yaw: initialView.lng * RAD,
    pitch: initialView.lat * RAD,
    vyaw: 0,
    vpitch: 0,
    auto: 1,
    dragging: false,
    lastTouch: -1e9,
    lastX: 0,
    lastY: 0,
    lastMove: 0,
    moved: 0,
    R: 1,
    cx: 0,
    cy: 0,
    markers: new Map<string, MarkerSim>(),
    arcs: new Map<string, ArcSim>(),
    cards: new Map<string, HTMLDivElement>(),
  });
  const cfg = useRef({ ink, autoRotate, reduced });
  useEffect(() => {
    cfg.current = { ink, autoRotate, reduced };
  });

  // Keep the simulation's markers and routes in step with the props and picks.
  useEffect(() => {
    const s = sim.current;
    const now = performance.now();
    allMarkers.forEach((m, i) => {
      const e = s.markers.get(m.id);
      if (e) {
        e.target = 1;
        e.v = toVec(m.lat, m.lng);
      } else s.markers.set(m.id, { v: toVec(m.lat, m.lng), pres: 0, target: 1, vis: -1, seed: (i * 0.37) % 1 });
    });
    for (const [id, e] of s.markers) if (!allMarkers.some((m) => m.id === id)) e.target = 0;

    const keys = new Set<string>();
    for (const arc of allArcs) {
      const a = s.markers.get(arc.from);
      const b = s.markers.get(arc.to);
      if (!a || !b) continue;
      const key = `${arc.from}>${arc.to}`;
      keys.add(key);
      const e = s.arcs.get(key);
      if (e) e.target = 1;
      else s.arcs.set(key, { path: arcPath(a.v, b.v), born: now, pres: 1, target: 1 });
    }
    for (const [key, e] of s.arcs) if (!keys.has(key)) e.target = 0;
  }, [allMarkers, allArcs]);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv || !inView) return;
    const s = sim.current;
    const land = landDots();
    const count = land.length / 3;
    const xs = new Float32Array(count);
    const ys = new Float32Array(count);
    const bucket = new Uint8Array(count);
    const BUCKETS = 7;
    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const { ink: col, autoRotate: speed, reduced: still } = cfg.current;
      const { ctx, width, height } = fitCanvas(cv);
      if (!ctx) return;
      const R = Math.min(width, height) * 0.4;
      const cx = width / 2;
      const cy = height / 2;
      s.R = R;
      s.cx = cx;
      s.cy = cy;

      // Turning: drag sets it directly; let go, the throw coasts out and the slow spin eases back in.
      if (!s.dragging) {
        s.yaw += s.vyaw * dt;
        s.pitch += s.vpitch * dt;
        s.vyaw *= Math.exp(-dt * 2.6);
        s.vpitch *= Math.exp(-dt * 2.6);
        const idle = now - s.lastTouch > 1400 && !still;
        s.auto = approach(s.auto, idle ? 1 : 0, 1.4, dt);
        s.yaw += s.auto * speed * RAD * dt;
      }
      s.pitch = Math.max(-1.1, Math.min(1.1, s.pitch));
      const cyw = Math.cos(s.yaw);
      const syw = Math.sin(s.yaw);
      const cp = Math.cos(s.pitch);
      const sp = Math.sin(s.pitch);

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = col;
      ctx.strokeStyle = col;

      // A faint disc and rim, so the globe reads as a body even over open ocean.
      ctx.globalAlpha = 0.035;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.12;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Land dots, batched by depth so the fill colour is set once and only the alpha changes.
      const dot = Math.max(1.1, R * 0.0085);
      for (let i = 0; i < count; i++) {
        const x = land[i * 3];
        const y = land[i * 3 + 1];
        const z = land[i * 3 + 2];
        const x1 = x * cyw - z * syw;
        const z1 = x * syw + z * cyw;
        const y2 = y * cp - z1 * sp;
        const z2 = y * sp + z1 * cp;
        xs[i] = cx + x1 * R;
        ys[i] = cy - y2 * R;
        bucket[i] = z2 < 0 ? 0 : 1 + Math.min(BUCKETS - 2, Math.floor(z2 * (BUCKETS - 1)));
      }
      for (let b = 0; b < BUCKETS; b++) {
        const depth = b === 0 ? 0 : (b - 0.5) / (BUCKETS - 1);
        ctx.globalAlpha = b === 0 ? 0.07 : 0.22 + 0.78 * Math.pow(depth, 0.7);
        const size = b === 0 ? dot * 0.75 : dot * (0.7 + 0.35 * depth);
        const half = size / 2;
        for (let i = 0; i < count; i++) if (bucket[i] === b) ctx.fillRect(xs[i] - half, ys[i] - half, size, size);
      }

      // Projects a point (off the surface allowed) and says how visible it is past the globe's edge.
      const proj = (x: number, y: number, z: number) => {
        const x1 = x * cyw - z * syw;
        const z1 = x * syw + z * cyw;
        const y2 = y * cp - z1 * sp;
        const z2 = y * sp + z1 * cp;
        const vis = z2 >= 0 ? 1 : smooth(0.99, 1.045, Math.hypot(x1, y2));
        return { x: cx + x1 * R, y: cy - y2 * R, z: z2, vis };
      };

      // Routes.
      const lw = Math.max(1, R * 0.006);
      ctx.lineCap = "round";
      for (const [key, a] of s.arcs) {
        a.pres = approach(a.pres, a.target, 5, dt);
        if (a.target === 0 && a.pres < 0.01) {
          s.arcs.delete(key);
          continue;
        }
        const n = a.path.length / 3 - 1;
        const pts = Array.from({ length: n + 1 }, (_, j) => proj(a.path[j * 3], a.path[j * 3 + 1], a.path[j * 3 + 2]));
        const tau = (now - a.born) / 1000;
        const drawn = still ? 1 : easeInOut(clamp01(tau / FLIGHT));
        // Leaving, the route retracts towards its destination as it fades.
        const from = a.target === 0 ? 1 - a.pres : 0;
        const segment = (t0: number, t1: number, alpha: (t: number) => number, width: number) => {
          ctx.lineWidth = width;
          const j0 = Math.max(0, Math.floor(t0 * n));
          const j1 = Math.min(n, Math.ceil(t1 * n));
          for (let j = j0; j < j1; j++) {
            const al = alpha((j + 0.5) / n) * Math.min(pts[j].vis, pts[j + 1].vis);
            if (al <= 0.003) continue;
            ctx.globalAlpha = al;
            ctx.beginPath();
            ctx.moveTo(pts[j].x, pts[j].y);
            ctx.lineTo(pts[j + 1].x, pts[j + 1].y);
            ctx.stroke();
          }
        };
        const at = (t: number) => {
          const f = clamp01(t) * n;
          const j = Math.min(n - 1, Math.floor(f));
          const k = f - j;
          const p = pts[j];
          const q = pts[j + 1];
          return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, vis: p.vis + (q.vis - p.vis) * k };
        };
        segment(from, drawn, () => 0.3 * a.pres, lw);

        if (!still) {
          // A comet flies the route on a loop, with a fading trail, and pings the far end as it lands.
          const phase = tau % CYCLE;
          if (phase < FLIGHT) {
            const head = easeInOut(phase / FLIGHT);
            const tail = head - TRAIL;
            segment(Math.max(from, tail), head, (t) => Math.pow(clamp01((t - tail) / TRAIL), 1.6) * a.pres, lw * 1.7);
            const h = at(head);
            ctx.globalAlpha = 0.18 * a.pres * h.vis;
            ctx.beginPath();
            ctx.arc(h.x, h.y, lw * 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = a.pres * h.vis;
            ctx.beginPath();
            ctx.arc(h.x, h.y, lw * 1.9, 0, Math.PI * 2);
            ctx.fill();
          } else if (phase < FLIGHT + 1.1) {
            const k = (phase - FLIGHT) / 1.1;
            const end = pts[n];
            ctx.globalAlpha = (1 - k) * 0.7 * a.pres * end.vis;
            ctx.lineWidth = lw;
            ctx.beginPath();
            ctx.arc(end.x, end.y, lw * 2 + easeOut(k) * R * 0.07, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      // Markers: a dot with a slow pulse on the canvas, and the capsule above it in the DOM.
      const core = Math.max(2.2, R * 0.013);
      for (const [id, m] of s.markers) {
        m.pres = approach(m.pres, m.target, 6, dt);
        if (m.target === 0 && m.pres < 0.01) {
          s.markers.delete(id);
          setLeaving((list) => list.filter((item) => item.id !== id));
          continue;
        }
        const p = proj(m.v[0], m.v[1], m.v[2]);
        const raw = smooth(-0.12, 0.18, p.z);
        // Eased in time as well as by depth, so even a fast throw fades the capsule instead of cutting it.
        m.vis = m.vis < 0 ? raw : approach(m.vis, raw, 9, dt);
        const shown = m.vis * easeOut(m.pres);

        if (shown > 0.003) {
          if (!still) {
            const k = ((now / 1000) / 2.4 + m.seed) % 1;
            ctx.globalAlpha = (1 - k) * 0.55 * shown;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(p.x, p.y, core * (1.4 + k * 3.4), 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.globalAlpha = 0.22 * shown;
          ctx.beginPath();
          ctx.arc(p.x, p.y, core * 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = shown;
          ctx.beginPath();
          ctx.arc(p.x, p.y, core, 0, Math.PI * 2);
          ctx.fill();
        }

        const el = s.cards.get(id);
        if (el) {
          const v = m.vis;
          const pr = easeOut(m.pres);
          el.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0)`;
          el.style.opacity = shown.toFixed(3);
          el.style.visibility = shown < 0.004 ? "hidden" : "visible";
          el.style.zIndex = String(Math.round((p.z + 1) * 100));
          el.style.setProperty("--dgl-s", (0.7 + 0.3 * Math.min(v, pr)).toFixed(3));
          el.style.setProperty("--dgl-lift", `${(core + 8 + 10 * v * pr).toFixed(1)}px`);
          el.style.setProperty("--dgl-blur", `${((1 - v) * 6 + (1 - pr) * 4).toFixed(2)}px`);
        }
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [inView]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const s = sim.current;
    event.currentTarget.setPointerCapture(event.pointerId);
    s.dragging = true;
    s.lastX = event.clientX;
    s.lastY = event.clientY;
    s.lastMove = performance.now();
    s.lastTouch = s.lastMove;
    s.moved = 0;
    s.vyaw = 0;
    s.vpitch = 0;
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const s = sim.current;
    if (!s.dragging) return;
    const now = performance.now();
    const dx = event.clientX - s.lastX;
    const dy = event.clientY - s.lastY;
    const step = Math.max(0.008, (now - s.lastMove) / 1000);
    s.yaw -= dx / s.R;
    s.pitch += dy / s.R;
    s.vyaw = approach(s.vyaw, -dx / s.R / step, 18, step);
    s.vpitch = approach(s.vpitch, dy / s.R / step, 18, step);
    s.moved += Math.abs(dx) + Math.abs(dy);
    s.lastX = event.clientX;
    s.lastY = event.clientY;
    s.lastMove = now;
    s.lastTouch = now;
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const s = sim.current;
    if (!s.dragging) return;
    s.dragging = false;
    const now = performance.now();
    s.lastTouch = now;
    if (now - s.lastMove > 90) {
      s.vyaw = 0;
      s.vpitch = 0;
    }
    if (s.moved > 5 || !pickable || !canvas.current) return;

    // A click: find the point of the globe under the pointer and drop a marker there.
    const rect = canvas.current.getBoundingClientRect();
    const x = (event.clientX - rect.left - s.cx) / s.R;
    const y = -(event.clientY - rect.top - s.cy) / s.R;
    const d2 = x * x + y * y;
    if (d2 > 1) return;
    const z = Math.sqrt(1 - d2);
    const cyw = Math.cos(s.yaw);
    const syw = Math.sin(s.yaw);
    const cp = Math.cos(s.pitch);
    const sp = Math.sin(s.pitch);
    const y1 = y * cp + z * sp;
    const z1 = -y * sp + z * cp;
    const wx = x * cyw + z1 * syw;
    const wz = -x * syw + z1 * cyw;
    pickCount.current += 1;
    const marker: GlobeMarker = {
      id: `pick-${pickCount.current}`,
      lat: Math.asin(Math.max(-1, Math.min(1, y1))) / RAD,
      lng: Math.atan2(wx, wz) / RAD,
    };
    setPicks((list) => {
      const next = [...list, marker];
      return next.length > maxPicks ? next.slice(next.length - maxPicks) : next;
    });
    onPick?.(marker);
  };

  return (
    <div
      ref={root}
      className={`dgl ${className ?? ""}`}
      data-theme={resolved}
      style={{ "--dgl-c": ink } as CSSProperties}
      role="group"
      aria-label="Dot globe. Drag to turn it; click to drop a marker."
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        sim.current.dragging = false;
      }}
      // The preview can sit inside a card's link: turning or picking must not open the page.
      onClick={(event) => event.preventDefault()}
    >
      <style href="galley-dot-globe" precedence="default">
        {CSS}
      </style>
      <canvas ref={canvas} className="dgl-canvas" aria-hidden />
      <div className="dgl-cards" aria-hidden>
        {cards.map((m) => (
          <div
            key={m.id}
            className="dgl-card"
            ref={(el) => {
              const map = sim.current.cards;
              if (el) map.set(m.id, el);
              else map.delete(m.id);
            }}
          >
            <span className="dgl-stem" />
            <span className="dgl-pill">
              <span className="dgl-dot" />
              {m.label && <span className="dgl-label">{m.label}</span>}
              <span className="dgl-coord">{formatCoord(m.lat, m.lng)}</span>
            </span>
          </div>
        ))}
      </div>
      <ul className="dgl-sr">
        {allMarkers.map((m) => (
          <li key={m.id}>{`${m.label ? `${m.label}, ` : ""}${formatCoord(m.lat, m.lng)}`}</li>
        ))}
      </ul>
    </div>
  );
}

const CSS = `
.dgl{position:relative;width:100%;height:100%;overflow:visible;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;color:var(--dgl-c)}
.dgl:active{cursor:grabbing}
.dgl-canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.dgl-cards{position:absolute;inset:0;pointer-events:none}
.dgl-card{--dgl-s:1;--dgl-lift:16px;--dgl-blur:0px;position:absolute;left:0;top:0;width:0;height:0;visibility:hidden;will-change:transform,opacity}
.dgl-stem{position:absolute;left:-.5px;bottom:0;width:1px;height:var(--dgl-lift);background:currentColor;opacity:.4;transform-origin:50% 100%;transform:scaleY(var(--dgl-s))}
.dgl-pill{position:absolute;left:0;bottom:var(--dgl-lift);display:inline-flex;align-items:center;gap:6px;padding:4px 9px 4px 7px;border-radius:999px;white-space:nowrap;
font:500 11px/1 -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,system-ui,sans-serif;letter-spacing:-.005em;
background:rgb(255 255 255 / .82);border:1px solid color-mix(in srgb,currentColor 16%,transparent);
box-shadow:0 6px 18px -8px rgb(0 0 0 / .28),0 1px 2px rgb(0 0 0 / .06);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);
transform-origin:50% 100%;transform:translateX(-50%) scale(var(--dgl-s));filter:blur(var(--dgl-blur))}
.dgl[data-theme=dark] .dgl-pill{background:rgb(22 24 30 / .78);box-shadow:0 6px 18px -8px rgb(0 0 0 / .6)}
.dgl-dot{width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 0 3px color-mix(in srgb,currentColor 18%,transparent)}
.dgl-label{font-weight:600}
.dgl-coord{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;opacity:.6}
.dgl-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;margin:0;padding:0}
`;
