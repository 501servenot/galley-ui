"use client";
import { type ReactNode, type RefObject, useEffect, useRef, useState, useSyncExternalStore } from "react";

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

export type EdgeGlowProps = {
  /** Turn the glow on or off. Turning it on sends a wave of light up from the bottom edge. */
  active?: boolean;
  /** 2 to 8 hex colours that flow around the edge. */
  colors?: string[];
  /** Flow speed. 1 is a slow drift; 0 holds the colours still. */
  speed?: number;
  /** Glow thickness multiplier. */
  thickness?: number;
  /** Play the activation wave. Off, the rim just fades in. */
  wave?: boolean;
  /** Seconds the wave takes to rise. Lower is snappier. */
  waveDuration?: number;
  /** How springy the wave is, 0 to 1: how far its front overshoots and bounces back before it settles. */
  bounce?: number;
  /**
   * How much the screen content wobbles like jelly when the glow turns on or off, 0 to 1. Only the
   * content deforms (squashed, then stretched up from the bottom edge, keeping its volume); the frame
   * and anything around it stay still.
   */
  jelly?: number;
  /** Classes for the frame. Its border radius is read from CSS, so the glow follows rounded corners. */
  className?: string;
  /** The screen content the glow sits on top of. */
  children?: ReactNode;
};

/** Close to the Apple Intelligence edge palette: lavender, pink, periwinkle, violet, coral, peach. */
export const DEFAULT_COLORS = ["#BC82F3", "#F5B9EA", "#8D9FFF", "#AA6EEE", "#FF6778", "#FFBA71", "#C686FF"];
const MAX_COLORS = 8;
/** Seconds the glow takes to fade out when it is turned off. */
const FADE_OUT = 0.5;

const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

/**
 * Rim: four glow layers (thin core, mid, wide, haze) on the exact distance to the rounded frame,
 * which is smooth all the way round each corner. Colour is taken from a perimeter coordinate rather
 * than the angle from the centre, so it flows evenly along straight edges and corners alike.
 *
 * Wave (learned from Pixel deploy): a front shaped like a wide ellipse grows from the bottom centre
 * on a fast-then-slow curve, its edge swaying. A band of colour rides the front with a bright thin
 * leading line, the rim lights up only where the front has passed, and the band fades as it settles.
 */
const FRAGMENT = `
precision highp float;
uniform vec2 resolution;
uniform float density;
uniform float radius;
uniform float time;
uniform float front;
uniform float band;
uniform float rim;
uniform float thickness;
uniform int count;
uniform vec3 colors[${MAX_COLORS + 1}];

float roundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec3 palette(float t) {
  float x = fract(t) * float(count);
  vec3 a = colors[0];
  vec3 b = colors[1];
  float f = 0.0;
  for (int i = 0; i < ${MAX_COLORS}; i++) {
    if (i >= count) break;
    if (x >= float(i)) {
      a = colors[i];
      b = colors[i + 1];
      f = x - float(i);
    }
  }
  return mix(a, b, smoothstep(0.0, 1.0, f));
}

float gauss(float x, float w) {
  float k = x / w;
  return exp(-k * k);
}

void main() {
  vec2 halfSize = resolution * 0.5;
  vec2 q = gl_FragCoord.xy - halfSize;
  float d = roundBox(q, halfSize, radius);
  float e = max(0.0, -d) / density;
  float inside = 1.0 - smoothstep(-density, 0.0, d);

  // Perimeter coordinate, 0..1 round the frame: the angle of the point in a box squashed to a
  // square, which has no seam at the corners and moves evenly along the sides.
  vec2 n = q / halfSize;
  float around = atan(n.y, n.x) / 6.2831853 + 0.5;

  float breath = 1.0 + 0.12 * sin(time * 1.1 + around * 12.566) + 0.07 * sin(time * 1.7 - around * 18.85);
  float w = thickness * breath;

  // The exact distance creases along the corner diagonals, which shows in the wide layers. Those use
  // a soft minimum of the four side distances, which rounds the creases away.
  vec2 sides = (halfSize - abs(q)) / density;
  // The softness scales with how deep the layer reaches, so the far haze rounds off too.
  float kw = 24.0;
  float kh = 80.0;
  float deepWide = max(e, -kw * log(exp(-sides.x / kw) + exp(-sides.y / kw)) + kw * log(2.0));
  float deepHaze = max(e, -kh * log(exp(-sides.x / kh) + exp(-sides.y / kh)) + kh * log(2.0));

  float core = gauss(e, 2.4 * w);
  float mid = gauss(e, 7.0 * w);
  float wide = gauss(deepWide, 15.0 * w);
  float haze = exp(-deepHaze / (26.0 * w));

  vec3 c1 = palette(around + time * 0.06);
  vec3 c2 = palette(around - time * 0.045 + 0.33);
  vec3 c3 = palette(around + time * 0.03 + 0.66);

  // The wave front: distance from the bottom centre in a frame squashed to make the front a wide arc.
  vec2 fromBottom = vec2(q.x / (resolution.x * 0.62), (q.y + halfSize.y) / resolution.y);
  float sway = 0.018 * sin(q.x / resolution.x * 9.0 + time * 1.4) + 0.012 * sin(q.x / resolution.x * 17.0 - time * 1.9);
  float r = length(fromBottom) + sway;
  float ahead = r - front;
  // The rim shows only behind the front, so the glow climbs the sides with the wave.
  float lit = rim * (1.0 - smoothstep(-0.2, 0.04, ahead));

  vec3 color = c1 * core * 1.05 + c2 * mid * 0.68 + c3 * wide * 0.38 + c2 * haze * 0.13;
  float alpha = core * 1.05 + mid * 0.68 + wide * 0.38 + haze * 0.13;
  color += vec3(core * core * 0.1);
  color *= lit;
  alpha *= lit;

  // The band riding the front: soft colour behind it, a bright thin line at its leading edge.
  if (band > 0.001) {
    // A broad, soft wash behind the front and a gentle glow at its edge, instead of a thin line.
    float trail = gauss(ahead + 0.16, 0.2) * 0.34;
    float line = gauss(ahead + 0.01, 0.05) * 0.55;
    vec3 tint = palette(fromBottom.x * 0.5 + 0.5 + time * 0.05);
    vec3 bandColor = tint * trail + mix(tint, vec3(1.0), 0.3) * line;
    float bandAlpha = (trail + line) * band;
    color += bandColor * band;
    alpha += bandAlpha;
  }

  // Soft saturation: layers add up towards full opacity without clipping, so the rim keeps its hues
  // instead of blowing out to a white line. Colour is scaled with alpha to stay premultiplied.
  float shown = 1.0 - exp(-alpha * 1.25);
  color *= shown / max(alpha, 1e-4);
  color *= inside;
  alpha = shown * inside;
  gl_FragColor = vec4(color, alpha);
}
`;

function toRgb(hex: string): [number, number, number] {
  let h = hex.trim().replace(/^#/, "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const n = /^[0-9a-f]{6}$/i.test(h) ? parseInt(h, 16) : 0xbc82f3;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

/** The frame's corner radius in CSS px, so the glow hugs whatever rounding the className sets. */
function cornerRadius(el: HTMLElement) {
  const value = getComputedStyle(el).borderTopLeftRadius;
  const size = parseFloat(value) || 0;
  return value.endsWith("%") ? (size / 100) * Math.min(el.clientWidth, el.clientHeight) : size;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function EdgeGlow({
  active = true,
  colors = DEFAULT_COLORS,
  speed = 1,
  thickness = 1,
  wave = true,
  waveDuration = 1.5,
  bounce = 0.6,
  jelly = 1,
  className = "absolute inset-0",
  children,
}: EdgeGlowProps) {
  const frame = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { active: onScreen } = useEffectActive(frame);
  const reduced = useReducedMotion();
  // Live values the frame loop reads without restarting the GL program.
  const live = useRef({ active, speed, thickness, wave, waveDuration, bounce, onScreen, reduced });
  useEffect(() => {
    live.current = { active, speed, thickness, wave, waveDuration, bounce, onScreen, reduced };
  });
  const timing = useRef({ clock: 3, onAt: active ? -10 : -1, offAt: active ? -1 : -10, level: active ? 1 : 0 });
  // The content's jelly spring (after Pixel deploy's card): x > 0 stretches it up and thins it, x < 0
  // squashes it down and widens it.
  const wobble = useRef({ x: 0, v: 0 });
  const prevActive = useRef(active);
  const wake = useRef<() => void>(() => {});
  const colorKey = colors.slice(0, MAX_COLORS).join(",");

  useEffect(() => {
    const now = performance.now() / 1000;
    if (active) timing.current.onAt = now;
    else timing.current.offAt = now;
    // A tap on a soft key: turning on presses the content down, then lets it spring up past rest and
    // wobble out as the wave rises; turning off gives a smaller, softer settle. Only a real change kicks it.
    const amount = Math.min(1, Math.max(0, jelly));
    const changed = prevActive.current !== active;
    prevActive.current = active;
    if (changed && amount > 0 && !reduced) {
      const w = wobble.current;
      if (active) {
        w.x = -0.38 * amount;
        w.v = 9 * amount;
      } else {
        w.v -= 3.5 * amount;
      }
    }
    wake.current();
    // Only a change of `active` kicks the spring.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => {
    wake.current();
  }, [onScreen, reduced, speed, thickness]);

  useEffect(() => {
    const el = canvas.current;
    const box = frame.current;
    const gl = el?.getContext("webgl", { antialias: false, premultipliedAlpha: true, alpha: true });
    if (!el || !box || !gl) return;
    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (!vs || !fs || !program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const at = (name: string) => gl.getUniformLocation(program, name);
    const list = colorKey.split(",").filter(Boolean);
    const palette = list.length >= 2 ? list : DEFAULT_COLORS;
    // The first colour repeats at the end, so the palette loops round the frame without a seam.
    const flat = new Float32Array((MAX_COLORS + 1) * 3);
    [...palette, palette[0]].forEach((hex, i) => flat.set(toRgb(hex), i * 3));
    gl.uniform3fv(at("colors"), flat);
    gl.uniform1i(at("count"), palette.length);
    const u = {
      resolution: at("resolution"),
      density: at("density"),
      radius: at("radius"),
      time: at("time"),
      front: at("front"),
      band: at("band"),
      rim: at("rim"),
      thickness: at("thickness"),
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(box.clientWidth * dpr));
      const h = Math.max(1, Math.round(box.clientHeight * dpr));
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(u.resolution, w, h);
      gl.uniform1f(u.density, dpr);
      gl.uniform1f(u.radius, cornerRadius(box) * dpr);
    };

    const t = timing.current;
    let raf = 0;
    let prev = 0;

    /** Draws one frame. Returns true while something is still moving. */
    const render = (nowMs: number) => {
      const { active: on, speed: rate, thickness: thick, wave: waving, waveDuration: span, bounce: spring, onScreen: visible, reduced: still } = live.current;
      const duration = Math.max(0.4, span);
      const now = nowMs / 1000;
      const dt = prev ? Math.min(0.05, now - prev) : 0;
      prev = now;
      if (!still) t.clock += dt * rate;

      let front = 3;
      let band = 0;
      let rim = 1;
      if (on) {
        const k = (now - t.onAt) / duration;
        if (still || !waving) {
          rim = smooth(0, 0.35, now - t.onAt);
        } else {
          // An underdamped spring's step response: it eases off the line, shoots up, runs a little past
          // its rest line, swings back, and settles. Bounce sets the damping; zero barely overshoots.
          const x = Math.min(1.6, Math.max(0, k));
          const damping = 3.2 + (1 - Math.min(1, Math.max(0, spring))) * 5;
          const omega = 6.5;
          const eased = 1 - Math.exp(-damping * x) * (Math.cos(omega * x) + (damping / omega) * Math.sin(omega * x));
          front = -0.08 + eased * 1.45;
          band = smooth(0, 0.12, k) * (1 - smooth(0.6, 1.3, k));
          rim = 1;
        }
        t.level = 1;
      } else {
        const k = Math.min(1, (now - t.offAt) / FADE_OUT);
        rim = (1 - k * k * (3 - 2 * k)) * t.level;
        if (k >= 1) t.level = 0;
      }

      // Jelly: one underdamped spring, k 300 and damping 8.5 as on Pixel deploy's card, scaled about
      // the bottom centre (where the wave starts) so width trades against height and the volume holds.
      const w = wobble.current;
      const box2 = content.current;
      let wobbling = false;
      if (box2) {
        if (dt > 0) {
          w.v += (-300 * w.x - 8.5 * w.v) * dt;
          w.x += w.v * dt;
        }
        wobbling = Math.abs(w.x) > 0.0006 || Math.abs(w.v) > 0.006;
        if (wobbling) {
          const sx = 1 - 0.035 * w.x;
          const sy = 1 + 0.055 * w.x;
          box2.style.transform = `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
        } else {
          w.x = 0;
          w.v = 0;
          box2.style.transform = "";
        }
      }

      gl.uniform1f(u.time, t.clock);
      gl.uniform1f(u.front, front);
      gl.uniform1f(u.band, band);
      gl.uniform1f(u.rim, rim);
      gl.uniform1f(u.thickness, Math.max(0.2, thick));
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      const fading = !on && rim > 0.001;
      const waveRunning = on && waving && !still && now - t.onAt < duration * 1.6;
      const appearing = on && (still || !waving) && now - t.onAt < 0.4;
      const flowing = on && visible && !still && rate > 0;
      return fading || waveRunning || appearing || flowing || wobbling;
    };

    const loop = (nowMs: number) => {
      raf = render(nowMs) ? requestAnimationFrame(loop) : 0;
      if (!raf) prev = 0;
    };
    wake.current = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };

    resize();
    const observer = new ResizeObserver(() => {
      resize();
      if (!raf) render(performance.now());
    });
    observer.observe(box);
    el.style.opacity = "1";
    wake.current();

    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      wake.current = () => {};
      observer.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [colorKey]);

  return (
    <div ref={frame} className={`${className} overflow-hidden`}>
      <div ref={content} className="absolute inset-0 origin-bottom will-change-transform">
        {children}
      </div>
      <canvas
        ref={canvas}
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0 transition-opacity duration-300"
      />
    </div>
  );
}
