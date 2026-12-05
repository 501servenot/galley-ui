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

export type GradientMeshProps = {
  /** 2 to 6 hex colours. The first one also tints the deepest parts of the mesh. */
  colors?: string[];
  /** Flow speed. 1 is a slow drift; 0 holds a still frame. */
  speed?: number;
  /** How soft the borders between colour patches are, 0 (crisp) to 1 (very soft). */
  softness?: number;
  /** Film grain strength, 0 to 1. Grain also hides banding on large screens. */
  grain?: number;
  /** Classes for the wrapper. It fills its parent by default. */
  className?: string;
  /** Content rendered above the mesh, centred. */
  children?: ReactNode;
};

export const DEFAULT_COLORS = ["#1b1f3b", "#7c5cff", "#ff6b5b", "#ffb347", "#2ec4b6"];
const MAX_COLORS = 6;

const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

/**
 * Each colour owns a point that wanders on its own slow orbit. Every pixel blends the colours by a
 * Gaussian of its distance to each point, after the coordinates are warped by layered sine waves,
 * so the patches stay distinct but their borders bend and flow like liquid.
 */
const FRAGMENT = `
precision highp float;
uniform vec2 resolution;
uniform float time;
uniform float sharpness;
uniform float grain;
uniform int count;
uniform vec3 colors[${MAX_COLORS}];

vec2 orbit(float i, float t) {
  float a = 0.37 + i * 0.13;
  float b = 0.29 + i * 0.11;
  return vec2(0.5 + 0.42 * sin(t * a + i * 2.1), 0.5 + 0.38 * cos(t * b + i * 1.7));
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 uv = gl_FragCoord.xy / resolution;
  float aspect = resolution.x / resolution.y;
  vec2 p = uv;
  // Two octaves of domain warp make the borders between patches swirl instead of sliding.
  p += 0.07 * vec2(sin(p.y * 3.1 + time * 0.55), cos(p.x * 2.7 - time * 0.45));
  p += 0.035 * vec2(sin(p.y * 7.3 - time * 0.4 + 1.3), cos(p.x * 6.1 + time * 0.35));

  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < ${MAX_COLORS}; i++) {
    if (i >= count) break;
    vec2 d = p - orbit(float(i), time);
    d.x *= aspect;
    float w = exp(-dot(d, d) * sharpness);
    sum += colors[i] * w;
    total += w;
  }
  vec3 color = sum / max(total, 1e-4);
  color += (hash(gl_FragCoord.xy + fract(time) * 91.0) - 0.5) * grain;
  gl_FragColor = vec4(color, 1.0);
}
`;

function toRgb(hex: string): [number, number, number] {
  let h = hex.trim().replace(/^#/, "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const n = /^[0-9a-f]{6}$/i.test(h) ? parseInt(h, 16) : 0x888888;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

export function GradientMesh({
  colors = DEFAULT_COLORS,
  speed = 1,
  softness = 0.5,
  grain = 0.35,
  className = "absolute inset-0",
  children,
}: GradientMeshProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // Flow time survives pauses and prop changes, so the mesh resumes where it stopped instead of jumping.
  // It starts at a fixed offset so the still frame is a good-looking one, not the t = 0 pile-up.
  const clock = useRef(8);
  const { active } = useEffectActive(wrap);
  const palette = colors.slice(0, MAX_COLORS);
  const colorKey = palette.join(",");
  // A CSS gradient of the same colours shows until WebGL draws, and stays if WebGL is unavailable.
  const fallback = `linear-gradient(135deg, ${palette.join(", ")})`;

  useEffect(() => {
    const el = canvas.current;
    const gl = el?.getContext("webgl", { antialias: false, premultipliedAlpha: false });
    if (!el || !gl) return;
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
    const list = colorKey.split(",");
    const flat = new Float32Array(MAX_COLORS * 3);
    list.forEach((hex, i) => flat.set(toRgb(hex), i * 3));
    gl.uniform3fv(at("colors"), flat);
    gl.uniform1i(at("count"), Math.max(1, list.length));
    // softness 0..1 maps to a Gaussian falloff: higher sharpness, harder borders.
    gl.uniform1f(at("sharpness"), 14 - Math.min(1, Math.max(0, softness)) * 11);
    gl.uniform1f(at("grain"), Math.min(1, Math.max(0, grain)) * 0.06);
    const resolution = at("resolution");
    const time = at("time");

    // The mesh is soft, so half resolution looks identical and costs a quarter of the pixels.
    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 2) * 0.5;
      const w = Math.max(1, Math.round(el.clientWidth * scale));
      const h = Math.max(1, Math.round(el.clientHeight * scale));
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(resolution, w, h);
    };
    const draw = (t: number) => {
      gl.uniform1f(time, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let frame = 0;
    resize();
    const observer = new ResizeObserver(() => {
      resize();
      draw(clock.current);
    });
    observer.observe(el);
    el.style.opacity = "1";

    if (active && speed > 0) {
      let prev = performance.now();
      const loop = (now: number) => {
        // Capped step: a background tab or a long frame never makes the mesh lurch forward.
        clock.current += Math.min(0.05, (now - prev) / 1000) * speed;
        prev = now;
        draw(clock.current);
        frame = requestAnimationFrame(loop);
      };
      frame = requestAnimationFrame(loop);
    } else {
      draw(clock.current);
    }

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [active, colorKey, speed, softness, grain]);

  return (
    <div ref={wrap} className={`${className} overflow-hidden`} style={{ background: fallback }}>
      <canvas
        ref={canvas}
        aria-hidden
        className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700"
      />
      {children ? <div className="relative grid h-full place-items-center">{children}</div> : null}
    </div>
  );
}
