"use client";
/*
 * Thinking orbs: dotted status orbs for AI and agent interfaces.
 *
 * Ported from the classic engine of thinking-orbs by Jakub Antalik
 * (https://github.com/Jakubantalik/thinking-orbs), as adapted by Schoolees
 * (https://github.com/Schoolees/thinking-orbs). The modes, presets, painter,
 * and pointer distortion follow that source exactly.
 *
 * MIT License. Copyright (c) 2026 Jakub Antalik.
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this
 * software and associated documentation files (the "Software"), to deal in the Software
 * without restriction, including without limitation the rights to use, copy, modify, merge,
 * publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons
 * to whom the Software is furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all copies or
 * substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED,
 * INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR
 * PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE
 * FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
 * OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
 * DEALINGS IN THE SOFTWARE.
 */
import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";
export type OrbState =
  | "idle"
  | "working"
  | "connecting"
  | "searching"
  | "solving"
  | "listening"
  | "composing"
  | "responding"
  | "shaping";
export type OrbSize = 32 | 64 | 96 | 128;
const LABEL: Record<OrbState, string> = {
  idle: "Idle…",
  working: "Working…",
  connecting: "Connecting…",
  searching: "Searching…",
  solving: "Solving…",
  listening: "Listening…",
  composing: "Composing…",
  responding: "Responding…",
  shaping: "Shaping…",
};
// ---------------------------------------------------------------------------
// Core: projection, painter, helpers
// ---------------------------------------------------------------------------
type Opts = { [key: string]: number | undefined };
type Dot = { x: number; y: number; z: number; r: number; white: number; a?: number; shimmer?: boolean };
type Projector = (x: number, y: number, z: number) => [number, number, number];
type ModeDots = (size: number, t: number, o: Opts) => Dot[];
type Distort = (x: number, y: number) => readonly [number, number, number];
const ORB_MAX_ALPHA = 0.72;
const ORB_SHIMMER_MAX_ALPHA = 0.92;
function hashD(a: number, b: number) {
  const h = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return h - Math.floor(h);
}
/** Stable directions on a unit sphere (Fibonacci lattice). */
function fibDir(i: number, n: number): [number, number, number] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const y = 1 - (2 * (i + 0.5)) / n;
  const rad = Math.sqrt(1 - y * y);
  const a = i * golden;
  return [rad * Math.cos(a), y, rad * Math.sin(a)];
}
function angleDelta(a: number, b: number) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}
/** Spin around Y, tilt around X, orthographic projection. */
function makeProj(yaw: number, tilt: number, cx: number, cy: number, scale: number): Projector {
  const st = Math.sin(tilt);
  const ct = Math.cos(tilt);
  const sy = Math.sin(yaw);
  const cyw = Math.cos(yaw);
  return (x, y, z) => {
    const x1 = x * cyw + z * sy;
    const z1 = -x * sy + z * cyw;
    const y1 = y * ct - z1 * st;
    const z2 = y * st + z1 * ct;
    return [cx + x1 * scale, cy - y1 * scale, z2];
  };
}
/** Radii were tuned for a 300px frame. Sub-linear scaling keeps small orbs legible. */
function radiusScale(size: number, pow: number) {
  return (size / 300) ** pow;
}
/**
 * Z-sorts far to near and fills grey dots. `white` is ink on paper; on dark
 * backgrounds it is mirrored so near dots read bright. The optional distortion
 * moves and slightly grows dots near the pointer.
 */
function paint(ctx: CanvasRenderingContext2D, dots: Dot[], dark: boolean, rMin = 0.3, distort?: Distort) {
  dots.sort((a, b) => a.z - b.z);
  for (const d of dots) {
    const alpha = Math.min(d.shimmer ? ORB_SHIMMER_MAX_ALPHA : ORB_MAX_ALPHA, Math.max(0, d.a ?? 1));
    if (alpha < 0.02) continue;
    const w = Math.min(1, Math.max(0, d.white));
    const g = Math.round((dark ? 1 - w : w) * 255);
    let x = d.x;
    let y = d.y;
    let r = Math.max(rMin, d.r);
    if (distort) {
      const [nx, ny, influence] = distort(x, y);
      x = nx;
      y = ny;
      r *= 1 + 0.16 * influence;
    }
    ctx.fillStyle = `rgba(${g},${g},${g},${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}
// ---------------------------------------------------------------------------
// Profiles and presets: nine states x four sizes
// ---------------------------------------------------------------------------
type ModeKey = "idle" | "orbits" | "connecting" | "globe" | "rubik" | "wave" | "ribbon" | "responding" | "morph";
const STATE_TO_MODE: Record<OrbState, ModeKey> = {
  idle: "idle",
  working: "orbits",
  connecting: "connecting",
  searching: "globe",
  solving: "rubik",
  listening: "wave",
  composing: "ribbon",
  responding: "responding",
  shaping: "morph",
};
const COUNT_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ["latRings", "lonDensity"],
  ["rings", "lonDensity"],
  ["lanes", "segs"],
];
const COUNT_KEYS = ["orbitN", "ghostN", "pulseN", "pointN"] as const;
const RADIUS_KEYS = ["rBase", "rDepth", "rActive", "rDot", "ghostR", "partR", "partRDepth"] as const;
function scaleCounts(opts: Opts, scale: number): Opts {
  const out: Opts = { ...opts };
  const done = new Set<string>();
  const rt = Math.sqrt(scale);
  for (const [a, b] of COUNT_PAIRS) {
    const va = out[a];
    const vb = out[b];
    if (va != null && vb != null && !done.has(a) && !done.has(b)) {
      out[a] = Math.max(2, Math.round(va * rt));
      out[b] = Math.max(2, Math.round(vb * rt));
      done.add(a);
      done.add(b);
    }
  }
  for (const k of COUNT_KEYS) {
    const v = out[k];
    if (v != null && !done.has(k)) out[k] = Math.max(1, Math.round(v * scale));
  }
  if (out.iconD != null) out.iconD = Math.max(0.02, out.iconD * scale);
  return out;
}
function scaleRadii(opts: Opts, scale: number): Opts {
  const out: Opts = { ...opts };
  for (const k of RADIUS_KEYS) {
    const v = out[k];
    if (v != null) out[k] = v * scale;
  }
  out.rSizeMul = (out.rSizeMul ?? 1) * scale;
  return out;
}
const BASE_PROFILES: Record<ModeKey, Opts> = {
  idle: { pointN: 132, rBase: 0.68, rDepth: 1.5, rsPow: 0.6, rMin: 0.3 },
  globe: { latRings: 17, lonDensity: 44, rBase: 0.6, rDepth: 1.7, rBoost: 1.0, inkFar: 0.62, inkSpan: 0.54, rsPow: 0.6, rMin: 0.3 },
  orbits: {
    orbitN: 12,
    ghostN: 30,
    bandCount: 2,
    bandSpread: 0.064,
    wobMul: 1,
    ghostR: 0.9,
    ghostA: 0.5,
    rBase: 1.1,
    rDepth: 1.7,
    particles: 5,
    partR: 1.55,
    partRDepth: 2.1,
    rsPow: 0.6,
    rMin: 0.3,
  },
  connecting: {
    pointN: 132,
    bodyRadius: 0.39,
    lobeRadius: 0.2,
    lobeGap: 0.17,
    gapPulse: 0.012,
    laneCount: 3,
    nodeMinSegments: 10,
    bridgeStrands: 3,
    signalSpeed: 0.28,
    rBase: 1.1,
    rDepth: 1.8,
    rsPow: 0.6,
    rMin: 0.3,
  },
  rubik: { latRings: 15, lonDensity: 40, moveCount: 14, rBase: 0.6, rDepth: 1.7, rActive: 0.3, inkFar: 0.62, inkSpan: 0.54, rsPow: 0.6, rMin: 0.3 },
  wave: { rings: 15, lonDensity: 40, rBase: 0.6, rDepth: 1.7, rsPow: 0.6, rMin: 0.3 },
  ribbon: { lanes: 5, segs: 88, ghostN: 150, rBase: 1.1, rDepth: 1.7, rsPow: 0.6, rMin: 0.3 },
  responding: {
    pulseN: 156,
    shellCount: 3,
    pulseSpeed: 0.17,
    ribbonLineCount: 25,
    bandSpread: 0.075,
    wobMul: 1,
    dotDensity: 2.8,
    dotScale: 1.75,
    shimmerSpeed: 0.55,
    rBase: 0.7,
    rDepth: 1.6,
    rsPow: 0.6,
    rMin: 0.3,
  },
  morph: { rDot: 0.021, iconD: 1, rMin: 0.25 },
};
type Preset = { speed: number; count: number; size: number; extra?: Opts };
const PRESETS: Record<ModeKey, Record<OrbSize, Preset>> = {
  idle: {
    128: { speed: 0.72, count: 1.55, size: 0.95 },
    96: { speed: 0.76, count: 1.15, size: 0.98 },
    64: { speed: 0.8, count: 0.78, size: 1 },
    32: { speed: 1, count: 0.2, size: 1.95 },
  },
  orbits: {
    128: { speed: 1.7, count: 1.9, size: 0.92 },
    96: { speed: 1.8, count: 1.45, size: 0.96 },
    64: { speed: 1.885, count: 1, size: 1 },
    32: { speed: 3.9, count: 0.238, size: 2.4 },
  },
  connecting: {
    128: { speed: 2.15, count: 1.4, size: 0.94 },
    96: { speed: 2.3, count: 1.05, size: 0.97 },
    64: { speed: 2.4, count: 0.72, size: 1 },
    32: { speed: 3, count: 0.24, size: 1.85 },
  },
  globe: {
    128: { speed: 1.85, count: 0.95, size: 1.02, extra: { scanMul: 4.08, dimBase: 0.45 } },
    96: { speed: 1.95, count: 0.68, size: 1.08, extra: { scanMul: 4.08, dimBase: 0.45 } },
    64: { speed: 2.015, count: 0.42, size: 1.15, extra: { scanMul: 4.08, dimBase: 0.45 } },
    32: { speed: 2.665, count: 0.105, size: 1.75, extra: { scanMul: 4.335, dimBase: 0.45 } },
  },
  rubik: {
    128: { speed: 1.65, count: 0.82, size: 0.95 },
    96: { speed: 1.72, count: 0.58, size: 1 },
    64: { speed: 1.82, count: 0.35, size: 1.05 },
    32: { speed: 1.95, count: 0.088, size: 1.9 },
  },
  wave: {
    128: { speed: 3.8, count: 0.8, size: 0.92 },
    96: { speed: 4.05, count: 0.56, size: 0.96 },
    64: { speed: 4.388, count: 0.341, size: 1 },
    32: { speed: 3.998, count: 0.105, size: 1.6 },
  },
  ribbon: {
    128: { speed: 2.1, count: 0.65, size: 0.78, extra: { spin: 0, bandMul: 3.9, wobMul: 1 } },
    96: { speed: 2.2, count: 0.44, size: 0.82, extra: { spin: 0, bandMul: 3.9, wobMul: 1 } },
    64: { speed: 2.34, count: 0.25, size: 0.85, extra: { spin: 0, bandMul: 3.9, wobMul: 1 } },
    32: { speed: 3.12, count: 0.051, size: 1.073, extra: { spin: 0, bandMul: 4.94, wobMul: 1 } },
  },
  responding: {
    128: { speed: 2.2, count: 1.75, size: 0.92 },
    96: { speed: 2.35, count: 1.3, size: 0.96 },
    64: { speed: 2.5, count: 0.9, size: 1 },
    32: { speed: 3.1, count: 0.22, size: 1.8 },
  },
  morph: {
    128: { speed: 2.1, count: 1, size: 0.3, extra: { spread: 1.45 } },
    96: { speed: 2.25, count: 0.75, size: 0.34, extra: { spread: 1.45 } },
    64: { speed: 2.405, count: 0.54, size: 0.395, extra: { spread: 1.45 } },
    32: { speed: 2.08, count: 0.53, size: 1.011, extra: { spread: 1.45 } },
  },
};
type Resolved = { mode: ModeKey; speed: number; opts: Opts };
const presetCache = new Map<string, Resolved>();
function resolvePreset(state: OrbState, size: OrbSize): Resolved {
  const key = `${state}-${size}`;
  const hit = presetCache.get(key);
  if (hit) return hit;
  const mode = STATE_TO_MODE[state];
  const preset = PRESETS[mode][size];
  let opts: Opts = { ...BASE_PROFILES[mode] };
  if (preset.count !== 1) opts = scaleCounts(opts, preset.count);
  if (preset.size !== 1) opts = scaleRadii(opts, preset.size);
  if (preset.extra) opts = { ...opts, ...preset.extra };
  const resolved = { mode, speed: preset.speed, opts };
  presetCache.set(key, resolved);
  return resolved;
}
// ---------------------------------------------------------------------------
// Modes. Each returns the frame's dots; the renderer paints them.
// ---------------------------------------------------------------------------
function lifecycleRadius(size: number, depth: number, o: Opts) {
  return ((o.rBase ?? 0.7) + (o.rDepth ?? 1.5) * depth) * radiusScale(size, o.rsPow ?? 0.6);
}
/** Idle: one breathing Fibonacci shell. */
const idleDots: ModeDots = (size, t, o) => {
  const center = size / 2;
  const count = Math.max(12, Math.round(o.pointN ?? 132));
  const breath = 0.94 + 0.055 * Math.sin(t * 0.85);
  const project = makeProj(t * 0.08, 0.34, center, center, size * 0.38 * breath);
  const dots: Dot[] = [];
  for (let index = 0; index < count; index++) {
    const [x, y, z] = project(...fibDir(index, count));
    const depth = (z + 1) / 2;
    dots.push({ x, y, z, r: lifecycleRadius(size, depth, o), white: 0.7 - 0.58 * depth, a: 0.5 + 0.5 * depth });
  }
  return dots;
};
/** Connecting: a lat/long cage between two counter-rotating mini globes with signal markers. */
const connectingDots: ModeDots = (size, t, o) => {
  const center = size / 2;
  const count = Math.max(12, Math.round(o.pointN ?? 108));
  const tau = Math.PI * 2;
  const gap = size * ((o.lobeGap ?? 0.17) + (o.gapPulse ?? 0.012) * Math.sin(t * 1.15));
  const lobeRadius = size * (o.lobeRadius ?? 0.2);
  const laneCount = size >= 64 ? Math.max(2, Math.round(o.laneCount ?? 3)) : 2;
  const minimumNodeSegments = size >= 64 ? Math.max(8, Math.round(o.nodeMinSegments ?? 10)) : 8;
  const nodeSegments = Math.max(minimumNodeSegments, Math.round((count * 0.38) / (laneCount * 2)));
  const markersPerNode = size >= 64 ? Math.max(2, Math.round(o.bridgeStrands ?? 3)) : 2;
  const dots: Dot[] = [];
  const bodyCount = Math.max(16, Math.round(count * 0.34));
  const bodyRadius = size * (o.bodyRadius ?? 0.39);
  const bodyProject = makeProj(t * 0.07, 0.34 + 0.055 * Math.sin(t * 0.3), center, center, bodyRadius);
  const bodyMeridians = Math.max(4, Math.round(Math.sqrt(count) * 0.55));
  const bodyLatitudes = Math.max(2, Math.round(Math.sqrt(count) * 0.3));
  const bodySegments = Math.max(8, Math.round(bodyCount / (bodyMeridians + bodyLatitudes)));
  const addBodyDot = (x: number, y: number, z: number) => {
    const depth = (z + 1) / 2;
    dots.push({ x, y, z, r: lifecycleRadius(size, depth, o) * 0.92, white: 0.58 - 0.4 * depth, a: 0.38 + 0.42 * depth });
  };
  for (let meridian = 0; meridian < bodyMeridians; meridian++) {
    const longitude = -Math.PI / 2 + (meridian / (bodyMeridians - 1)) * Math.PI;
    for (let segment = 0; segment < bodySegments; segment++) {
      const angle = (segment / bodySegments) * tau - Math.PI / 2;
      const sin = Math.sin(angle);
      addBodyDot(...bodyProject(sin * Math.cos(longitude), Math.cos(angle), sin * Math.sin(longitude)));
    }
  }
  for (let latitudeIndex = 0; latitudeIndex < bodyLatitudes; latitudeIndex++) {
    const latitude = -Math.PI / 2 + ((latitudeIndex + 1) / (bodyLatitudes + 1)) * Math.PI;
    const ringRadius = Math.cos(latitude);
    for (let segment = 0; segment < bodySegments; segment++) {
      const longitude = (segment / bodySegments) * tau;
      addBodyDot(...bodyProject(Math.cos(longitude) * ringRadius, Math.sin(latitude), Math.sin(longitude) * ringRadius));
    }
  }
  const signalPosition = (t * (o.signalSpeed ?? 0.28)) % 1;
  for (const side of [-1, 1]) {
    const project = makeProj(t * 0.48 * side, 0.46, center + gap * side, center, lobeRadius);
    const nodePoint = (lane: number, amount: number) => {
      const latitude = (lane - (laneCount - 1) / 2) * 0.38;
      const ringRadius = Math.sqrt(Math.max(0, 1 - latitude * latitude));
      const angle = amount * tau + lane * 0.18;
      return project(Math.cos(angle) * ringRadius, latitude, Math.sin(angle) * ringRadius);
    };
    for (let lane = 0; lane < laneCount; lane++) {
      const latitude = (lane - (laneCount - 1) / 2) * 0.38;
      const ringRadius = Math.sqrt(Math.max(0, 1 - latitude * latitude));
      for (let segment = 0; segment < nodeSegments; segment++) {
        const angle = (segment / nodeSegments) * Math.PI * 2 + lane * 0.18;
        const [x, y, z] = project(Math.cos(angle) * ringRadius, latitude, Math.sin(angle) * ringRadius);
        const depth = (z + 1) / 2;
        dots.push({ x, y, z, r: lifecycleRadius(size, depth, o), white: 0.58 - 0.46 * depth, a: 0.55 + 0.4 * depth });
      }
      const longitude = -Math.PI / 2 + (lane / (laneCount - 1)) * Math.PI;
      for (let segment = 0; segment < nodeSegments; segment++) {
        const angle = (segment / nodeSegments) * tau - Math.PI / 2;
        const sin = Math.sin(angle);
        const [x, y, z] = project(sin * Math.cos(longitude), Math.cos(angle), sin * Math.sin(longitude));
        const depth = (z + 1) / 2;
        dots.push({ x, y, z, r: lifecycleRadius(size, depth, o), white: 0.62 - 0.48 * depth, a: 0.5 + 0.4 * depth });
      }
    }
    for (let marker = 0; marker < markersPerNode; marker++) {
      const direction = side < 0 ? 1 : -1;
      const markerPosition = (1 + (marker / markersPerNode) * 0.68 + signalPosition * direction) % 1;
      const [x, y, z] = nodePoint(marker % laneCount, markerPosition);
      const depth = (z + 1) / 2;
      const nearRadius = Math.max(0.8, size / 54);
      dots.push({
        x,
        y,
        z: z + 0.04,
        r: Math.max(0.5, nearRadius * (0.35 + 0.65 * depth)),
        white: 0.14 - 0.1 * depth,
        a: 0.42 + 0.58 * depth,
      });
    }
  }
  return dots;
};
/** Point on a precessing band plane, pushed off the great circle by `offset`, back on the sphere. */
type Plane = { ux: number; uy: number; uz: number; vx: number; vy: number; vz: number; nx: number; ny: number; nz: number };
function bandPlane(yaw: number, tilt: number): Plane {
  const ux = Math.cos(yaw);
  const uy = 0;
  const uz = Math.sin(yaw);
  const vx = -uz * Math.sin(tilt);
  const vy = Math.cos(tilt);
  const vz = ux * Math.sin(tilt);
  return { ux, uy, uz, vx, vy, vz, nx: uy * vz - uz * vy, ny: uz * vx - ux * vz, nz: ux * vy - uy * vx };
}
function onBand(p: Plane, angle: number, offset: number): [number, number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const x = p.ux * c + p.vx * s + p.nx * offset;
  const y = p.uy * c + p.vy * s + p.ny * offset;
  const z = p.uz * c + p.vz * s + p.nz * offset;
  const length = Math.sqrt(x * x + y * y + z * z);
  return [x / length, y / length, z / length];
}
/** Working: two woven orbital ribbons over a faint body, with bright travelling markers. */
const orbitsDots: ModeDots = (size, t, o) => {
  const cx = size / 2;
  const cy = size / 2;
  const R = (size / 2) * 0.82;
  const pt = makeProj(t * 0.08, 0.3, cx, cy, 1);
  const rs = radiusScale(size, o.rsPow ?? 0.6);
  const dots: Dot[] = [];
  const totalLanes = Math.max(4, o.orbitN ?? 12);
  const bandCount = Math.max(1, Math.round(o.bandCount ?? 2));
  const lanesPerBand = Math.max(2, Math.round(totalLanes / bandCount));
  const segments = Math.max(16, o.ghostN ?? 40);
  const particles = o.particles ?? 5;
  const shellCount = Math.max(12, Math.round(segments * 1.2));
  for (let index = 0; index < shellCount; index++) {
    const d = fibDir(index, shellCount);
    const [px, py, z] = pt(d[0] * R, d[1] * R, d[2] * R);
    const depth = (z / R + 1) / 2;
    dots.push({ x: px, y: py, z, r: (o.ghostR ?? 0.9) * rs, white: 0.78, a: (o.ghostA ?? 0.5) * (0.18 + 0.34 * depth) });
  }
  for (let band = 0; band < bandCount; band++) {
    const direction = band % 2 === 0 ? 1 : -1;
    const phase = (band / bandCount) * Math.PI;
    const plane = bandPlane(phase + t * 0.19 * direction, 0.5 + band * 0.18 + 0.08 * Math.sin(t * 0.32 + phase));
    const wobbleAt = (angle: number, lane: number) =>
      (0.105 * Math.sin(angle * 3 - t * 1.35 * direction + lane * 0.2 + phase) +
        0.04 * Math.sin(angle * 5 + t * 0.78 - phase)) *
      (o.wobMul ?? 1);
    for (let lane = 0; lane < lanesPerBand; lane++) {
      const edge = Math.abs(lane - (lanesPerBand - 1) / 2) / Math.max(1, (lanesPerBand - 1) / 2);
      const laneOffset = (lane - (lanesPerBand - 1) / 2) * (o.bandSpread ?? 0.064);
      for (let segment = 0; segment < segments; segment++) {
        const angle = (segment / segments) * Math.PI * 2;
        const [x, y, z] = onBand(plane, angle, laneOffset + wobbleAt(angle, lane));
        const [px, py, zr] = pt(x * R, y * R, z * R);
        const depth = (zr / R + 1) / 2;
        dots.push({
          x: px,
          y: py,
          z: zr,
          r: ((o.rBase ?? 1.1) + (o.rDepth ?? 1.7) * depth) * (1 - 0.25 * edge) * rs,
          white: 0.52 - 0.44 * depth + 0.18 * edge,
          a: 0.4 + 0.6 * depth,
        });
      }
    }
    for (let particle = 0; particle < particles; particle++) {
      const lane = particle % lanesPerBand;
      const laneOffset = (lane - (lanesPerBand - 1) / 2) * (o.bandSpread ?? 0.064);
      const angle = t * (0.72 + band * 0.08) * direction + (particle / particles) * Math.PI * 2 + phase;
      const [x, y, z] = onBand(plane, angle, laneOffset + wobbleAt(angle, lane));
      const [px, py, zr] = pt(x * R, y * R, z * R);
      const depth = (zr / R + 1) / 2;
      dots.push({
        x: px,
        y: py,
        z: zr + 1,
        r: ((o.partR ?? 1.55) + (o.partRDepth ?? 2.1) * depth) * rs,
        white: 0.14 - 0.1 * depth,
      });
    }
  }
  return dots;
};
/** Searching: a lat/long globe; a scan meridian sweeps across as a size ripple. */
const globeDots: ModeDots = (size, t, o) => {
  const spin = 0.5;
  const radius = (size / 2) * 0.82;
  const pt = makeProj(t * spin, 0.4 + 0.06 * Math.sin(t * 0.35), size / 2, size / 2, radius);
  const scan = t * (spin + (1.7 - spin) * (o.scanMul ?? 1));
  const rs = radiusScale(size, o.rsPow ?? 0.6);
  const dimBase = o.dimBase ?? 1;
  const latRings = o.latRings ?? 17;
  const lonDensity = o.lonDensity ?? 44;
  const dots: Dot[] = [];
  for (let li = 0; li <= latRings; li++) {
    const lat = -Math.PI / 2 + (li / latRings) * Math.PI;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const lonCount = Math.max(1, Math.round(Math.abs(cosLat) * lonDensity));
    for (let lj = 0; lj < lonCount; lj++) {
      const lon = (lj / lonCount) * 2 * Math.PI;
      const [px, py, z] = pt(cosLat * Math.cos(lon), sinLat, cosLat * Math.sin(lon));
      const depth = (z + 1) / 2;
      const d = angleDelta(lon + t * spin, scan);
      const boost = Math.exp(-(d * d) / 0.18) * Math.max(0, z);
      dots.push({
        x: px,
        y: py,
        z,
        r: ((o.rBase ?? 0.6) + (o.rDepth ?? 1.7) * depth + (o.rBoost ?? 1) * boost) * rs,
        white: (o.inkFar ?? 0.62) - (o.inkSpan ?? 0.54) * depth,
        a: dimBase + (1 - dimBase) * Math.min(1, boost),
      });
    }
  }
  return dots;
};
type Move = { axis: 0 | 1 | 2; lo: number; hi: number; ang: number };
type Cycle = { amount: number[]; active: number };
/** Rapid eased moves scramble, then replay in reverse so the sphere clicks back to solved. */
function solveCycle(time: number, count: number, slotDur: number, rest: number): Cycle {
  const cyc = 2 * count * slotDur + rest;
  const tc = time % cyc;
  const amount = new Array<number>(count).fill(0);
  let active = -1;
  if (tc < 2 * count * slotDur) {
    const slot = Math.floor(tc / slotDur);
    const p = (tc - slot * slotDur) / slotDur;
    const ep = 1 - (1 - Math.min(1, p / 0.7)) ** 3;
    if (slot < count) {
      for (let i = 0; i < slot; i++) amount[i] = 1;
      amount[slot] = ep;
      active = slot;
    } else {
      const u = 2 * count - 1 - slot;
      for (let i = 0; i < u; i++) amount[i] = 1;
      amount[u] = 1 - ep;
      active = u;
    }
  }
  return { amount, active };
}
function applyMoves(p: [number, number, number], moves: Move[], sc: Cycle): [number, number, number, boolean] {
  let [x, y, z] = p;
  let inActive = false;
  for (let i = 0; i < moves.length; i++) {
    if (sc.amount[i] <= 0) continue;
    const mv = moves[i];
    const coord = mv.axis === 0 ? x : mv.axis === 1 ? y : z;
    if (coord < mv.lo || coord >= mv.hi) continue;
    if (i === sc.active) inActive = true;
    const a = mv.ang * sc.amount[i];
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    if (mv.axis === 0) {
      const y2 = y * ca - z * sa;
      z = y * sa + z * ca;
      y = y2;
    } else if (mv.axis === 1) {
      const x2 = x * ca + z * sa;
      z = -x * sa + z * ca;
      x = x2;
    } else {
      const x2 = x * ca - y * sa;
      y = x * sa + y * ca;
      x = x2;
    }
  }
  return [x, y, z, inActive];
}
function makeMoves(count: number): Move[] {
  const moves: Move[] = [];
  for (let i = 0; i < count; i++) {
    const axis = Math.min(2, Math.floor(hashD(i, 2.3) * 3)) as 0 | 1 | 2;
    const lo = -1.0 + 0.5 * Math.min(3, Math.floor(hashD(i, 5.9) * 4));
    const dir = hashD(i, 7.7) < 0.5 ? 1 : -1;
    moves.push({ axis, lo, hi: lo + 0.5, ang: (dir * Math.PI) / 2 });
  }
  return moves;
}
/** Solving: lattice bands twist in quarter turns, scramble then solve. */
const rubikDots: ModeDots = (size, t, o) => {
  const R = (size / 2) * 0.82;
  const pt = makeProj(t * 0.55, 0.35 + 0.1 * Math.sin(t * 0.9), size / 2, size / 2, R);
  const rs = radiusScale(size, o.rsPow ?? 0.6);
  const moveCount = o.moveCount ?? 14;
  const moves = makeMoves(moveCount);
  const sc = solveCycle(t, moveCount, 0.42, 1.2);
  const latRings = o.latRings ?? 15;
  const lonDensity = o.lonDensity ?? 40;
  const dots: Dot[] = [];
  for (let li = 0; li <= latRings; li++) {
    const lat = -Math.PI / 2 + (li / latRings) * Math.PI;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const lonCount = Math.max(1, Math.round(Math.abs(cosLat) * lonDensity));
    for (let lj = 0; lj < lonCount; lj++) {
      const lon = (lj / lonCount) * 2 * Math.PI;
      const [x, y, z, inActive] = applyMoves([cosLat * Math.cos(lon), sinLat, cosLat * Math.sin(lon)], moves, sc);
      const [px, py, zr] = pt(x, y, z);
      const depth = (zr + 1) / 2;
      dots.push({
        x: px,
        y: py,
        z: zr,
        r: ((o.rBase ?? 0.6) + (o.rDepth ?? 1.7) * depth + (inActive ? (o.rActive ?? 0.3) : 0)) * rs,
        white: (o.inkFar ?? 0.62) - (o.inkSpan ?? 0.54) * depth - (inActive ? 0.14 : 0),
      });
    }
  }
  return dots;
};
/** Listening: two waves at different tempi roll through the latitude rings. */
const waveDots: ModeDots = (size, t, o) => {
  const R = (size / 2) * 0.874;
  const pt = makeProj(t * 0.18, 0.38, size / 2, size / 2, 1);
  const rs = radiusScale(size, o.rsPow ?? 0.6);
  const rings = o.rings ?? 15;
  const lonDensity = o.lonDensity ?? 40;
  const dots: Dot[] = [];
  for (let ri = 0; ri <= rings; ri++) {
    const lat = -Math.PI / 2 + (ri / rings) * Math.PI;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const w = 0.62 * Math.sin(t * 2.1 - ri * 0.52) + 0.38 * Math.sin(t * 1.27 + ri * 0.83);
    const rr = R * (0.88 + 0.105 * w);
    const crest = Math.max(0, w);
    const lonCount = Math.max(1, Math.round(Math.abs(cosLat) * lonDensity));
    for (let lj = 0; lj < lonCount; lj++) {
      const lon = (lj / lonCount) * 2 * Math.PI;
      const [px, py, z] = pt(cosLat * Math.cos(lon) * rr, sinLat * rr, cosLat * Math.sin(lon) * rr);
      const depth = (z / R + 1) / 2;
      dots.push({
        x: px,
        y: py,
        z,
        r: ((o.rBase ?? 0.6) + (o.rDepth ?? 1.7) * depth) * (1 + 0.4 * crest) * rs,
        white: 0.66 - 0.56 * depth - 0.1 * crest,
      });
    }
  }
  return dots;
};
/** Composing: an undulating sash of parallel strands on a fixed great circle. */
const ribbonDots: ModeDots = (size, t, o) => {
  const R = (size / 2) * 0.78;
  const spin = o.spin ?? 1;
  const pt = makeProj(t * 0.1 * spin, 0.3, size / 2, size / 2, 1);
  const rs = radiusScale(size, o.rsPow ?? 0.6);
  const dots: Dot[] = [];
  const ghostN = o.ghostN ?? 150;
  for (let i = 0; i < ghostN; i++) {
    const d = fibDir(i, ghostN);
    const [px, py, z] = pt(d[0] * R, d[1] * R, d[2] * R);
    const depth = (z / R + 1) / 2;
    dots.push({ x: px, y: py, z, r: 0.8 * rs, white: 0.78, a: 0.1 + 0.22 * depth });
  }
  const plane = bandPlane(t * 0.24 * spin, 0.55 + 0.3 * Math.sin(t * 0.18) * spin);
  const segs = o.segs ?? 88;
  const lanes = Math.max(1, Math.round((o.lanes ?? 5) * (o.bandMul ?? 1)));
  for (let w = 0; w < lanes; w++) {
    const laneOff = (w - (lanes - 1) / 2) * 0.075;
    const edge = Math.abs(w - (lanes - 1) / 2) / Math.max(1, (lanes - 1) / 2);
    for (let k = 0; k < segs; k++) {
      const a = (k / segs) * 2 * Math.PI;
      const wob = (0.16 * Math.sin(a * 3 - t * 1.7 + w * 0.22) + 0.07 * Math.sin(a * 5 + t * 1.1)) * (o.wobMul ?? 1);
      const [x, y, z] = onBand(plane, a, laneOff + wob);
      const [px, py, zr] = pt(x * R, y * R, z * R);
      const depth = (zr / R + 1) / 2;
      dots.push({
        x: px,
        y: py,
        z: zr,
        r: ((o.rBase ?? 1.1) + (o.rDepth ?? 1.7) * depth) * (1 - 0.25 * edge) * rs,
        white: 0.52 - 0.44 * depth + 0.18 * edge,
        a: 0.4 + 0.6 * depth,
      });
    }
  }
  return dots;
};
/** Responding: a Fibonacci body with 25 wide ribbon paths whose front dots shimmer. */
const respondingDots: ModeDots = (size, t, o) => {
  const center = size / 2;
  const total = Math.max(24, Math.round(o.pulseN ?? 156));
  const shellCount = Math.max(2, Math.round(o.shellCount ?? 3));
  const ribbonLineCount = Math.max(shellCount, Math.round(o.ribbonLineCount ?? 25));
  const baseLinesPerShell = Math.floor(ribbonLineCount / shellCount);
  const extraLineShells = ribbonLineCount % shellCount;
  const segments = Math.max(size >= 64 ? 12 : 8, Math.floor((total * (o.dotDensity ?? 2.8)) / ribbonLineCount));
  const rs = radiusScale(size, o.rsPow ?? 0.6);
  const nearRadius = ((o.rBase ?? 0.7) + (o.rDepth ?? 1.6) * 0.25) * (o.dotScale ?? 1.65) * rs;
  const dots: Dot[] = [];
  const bodyCount = Math.max(24, Math.round(total * 0.85));
  const bodyProject = makeProj(t * 0.1, 0.34 + 0.055 * Math.sin(t * 0.3), center, center, size * 0.39);
  for (let index = 0; index < bodyCount; index++) {
    const [x, y, z] = bodyProject(...fibDir(index, bodyCount));
    const depth = (z + 1) / 2;
    dots.push({
      x,
      y,
      z,
      r: nearRadius * 0.65 * (0.42 + 0.58 * depth + 0.16 * depth * depth),
      white: 0.64 - 0.4 * depth,
      a: 0.18 + 0.48 * depth,
    });
  }
  const shimmerTime = t * ((o.shimmerSpeed ?? 0.55) / 0.55);
  for (let shell = 0; shell < shellCount; shell++) {
    const cycle = t * (o.pulseSpeed ?? 0.17) * Math.PI * 2 + (shell / shellCount) * Math.PI * 2;
    const pulse = (1 - Math.cos(cycle)) / 2;
    const envelope = 0.45 + 0.55 * ((1 + Math.sin(cycle)) / 2);
    const plane = bandPlane(t * 0.1 + shell * 0.82, 0.5 + 0.12 * Math.sin(t * 0.25 + shell));
    const project = makeProj(0, 0.18, center, center, size * (0.32 + 0.07 * pulse));
    const laneCount = baseLinesPerShell + (shell < extraLineShells ? 1 : 0);
    for (let lane = 0; lane < laneCount; lane++) {
      const laneOffset = (lane - (laneCount - 1) / 2) * (o.bandSpread ?? 0.075);
      for (let segment = 0; segment < segments; segment++) {
        const angle = (segment / segments) * Math.PI * 2;
        const wobble =
          (0.085 * Math.sin(angle * 3 - t * 1.15 + lane * 0.24 + shell) + 0.032 * Math.sin(angle * 5 + t * 0.72 - shell)) *
          (o.wobMul ?? 1);
        const [px, py, zr] = project(...onBand(plane, angle, laneOffset + wobble));
        const depth = (zr + 1) / 2;
        const frontDepth = Math.min(1, Math.max(0, (zr + 0.08) / 1.08));
        const chunk = Math.floor((segment / segments) * 16);
        const seed = shell * 11 + lane;
        const sparkle = Math.min(
          1,
          Math.max(
            0,
            0.62 +
              0.25 * Math.sin(shimmerTime * 9.2 + seed * 1.71 + chunk * 2.37) +
              0.13 * Math.sin(shimmerTime * 14.3 - seed * 0.83 + chunk * 4.11),
          ),
        );
        const shimmer = frontDepth * (0.48 + 0.52 * sparkle);
        dots.push({
          x: px,
          y: py,
          z: zr + Math.sin(cycle) * 0.04,
          r: nearRadius * (0.35 + 0.65 * depth + 0.2 * depth * depth),
          white: 0.62 - 0.38 * depth - 0.18 * shimmer,
          a: Math.min(1, 0.14 + envelope * (0.34 + 0.28 * depth + 0.24 * shimmer)),
          shimmer: true,
        });
      }
    }
  }
  return dots;
};
type Path = (f: number) => [number, number];
function polyPath(verts: ReadonlyArray<readonly [number, number]>): Path {
  const lengths: number[] = [];
  let total = 0;
  for (let i = 0; i < verts.length; i++) {
    const a = verts[i];
    const b = verts[(i + 1) % verts.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    lengths.push(l);
    total += l;
  }
  return (f) => {
    let target = f * total;
    let i = 0;
    while (target > lengths[i] && i < verts.length - 1) {
      target -= lengths[i];
      i++;
    }
    const a = verts[i];
    const b = verts[(i + 1) % verts.length];
    const ff = lengths[i] ? Math.min(1, target / lengths[i]) : 0;
    return [a[0] + (b[0] - a[0]) * ff, a[1] + (b[1] - a[1]) * ff];
  };
}
const CIRCLE: Path = (f) => {
  const a = -Math.PI / 2 + f * 2 * Math.PI;
  return [Math.cos(a) * 0.24, Math.sin(a) * 0.24];
};
const TRIANGLE = polyPath([
  [0.0, -0.26],
  [0.24, 0.16],
  [-0.24, 0.16],
]);
// Five vertices so the square starts at top centre like the other shapes.
const SQUARE = polyPath([
  [0, -0.2],
  [0.2, -0.2],
  [0.2, 0.2],
  [-0.2, 0.2],
  [-0.2, -0.2],
]);
const SHAPES: Path[] = [CIRCLE, TRIANGLE, SQUARE];
const HOLD = 1.4;
const MORPH = 0.9;
/** Shaping: a dotted outline holds, then eases circle to triangle to square, spaced evenly every frame. */
const morphDots: ModeDots = (size, t, o) => {
  const K = SHAPES.length;
  const segment = HOLD + MORPH;
  const tc = t % (segment * K);
  const k = Math.floor(tc / segment);
  const local = tc - k * segment;
  const m = local > HOLD ? smoothE((local - HOLD) / MORPH) : 0;
  const spread = o.spread ?? 1;
  const from = SHAPES[k];
  const to = SHAPES[(k + 1) % K];
  const M = 160;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < M; i++) {
    const a = from(i / M);
    const b = to(i / M);
    pts.push([(a[0] + (b[0] - a[0]) * m) * spread, (a[1] + (b[1] - a[1]) * m) * spread]);
  }
  const pulse = 1 + 0.02 * Math.sin(local * 3.1);
  const lengths: number[] = [];
  let total = 0;
  for (let i = 0; i < M; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % M];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    lengths.push(l);
    total += l;
  }
  const n = Math.max(6, Math.round(34 * (o.iconD ?? 1)));
  const re = (o.rDot ?? 0.021) * 1.35 * spread;
  const c2 = size / 2;
  const dots: Dot[] = [];
  let seg = 0;
  let acc = 0;
  for (let i = 0; i < n; i++) {
    const target = (i / n) * total;
    while (acc + lengths[seg] < target && seg < M - 1) {
      acc += lengths[seg];
      seg++;
    }
    const a = pts[seg];
    const b = pts[(seg + 1) % M];
    const f = lengths[seg] ? Math.min(1, (target - acc) / lengths[seg]) : 0;
    dots.push({
      x: c2 + (a[0] + (b[0] - a[0]) * f) * pulse * size,
      y: c2 + (a[1] + (b[1] - a[1]) * f) * pulse * size,
      z: 0,
      r: Math.max(0.35, re * size),
      white: 0.1,
    });
  }
  return dots;
};
function smoothE(x: number) {
  return x * x * (3 - 2 * x);
}
const MODES: Record<ModeKey, ModeDots> = {
  idle: idleDots,
  orbits: orbitsDots,
  connecting: connectingDots,
  globe: globeDots,
  rubik: rubikDots,
  wave: waveDots,
  ribbon: ribbonDots,
  responding: respondingDots,
  morph: morphDots,
};
// ---------------------------------------------------------------------------
// Theme: nearest `dark` / `light` class or data-theme, then the OS setting.
// ---------------------------------------------------------------------------
function ancestorTheme(element: Element | null): boolean | null {
  for (let node = element; node; node = node.parentElement) {
    const theme = node.getAttribute("data-theme");
    if (theme === "dark" || node.classList.contains("dark")) return true;
    if (theme === "light" || node.classList.contains("light")) return false;
  }
  return null;
}
function subscribeTheme(onChange: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"], subtree: true });
  media.addEventListener("change", onChange);
  return () => {
    observer.disconnect();
    media.removeEventListener("change", onChange);
  };
}
function useDark(ref: RefObject<HTMLElement | null>) {
  return useSyncExternalStore(
    subscribeTheme,
    () => ancestorTheme(ref.current ?? document.documentElement) ?? window.matchMedia("(prefers-color-scheme: dark)").matches,
    () => true,
  );
}
const SHIMMER_CSS = `
.thinking-orb-label{position:relative;display:inline-block;font-size:1.125rem;font-weight:700;line-height:1.5;color:rgb(7 7 7/45%)}
.thinking-orb-label[data-dark="true"]{color:rgb(251 251 251/50%)}
.thinking-orb-label::before{position:absolute;inset:0;color:transparent;background-image:linear-gradient(90deg,transparent 0%,transparent 40%,#0d0d0d 50%,transparent 60%,transparent 100%);background-size:400% 100%;background-repeat:no-repeat;-webkit-background-clip:text;background-clip:text;content:attr(data-text);pointer-events:none;-webkit-text-fill-color:transparent;animation:thinking-orb-shimmer 2s linear infinite}
.thinking-orb-label[data-dark="true"]::before{background-image:linear-gradient(90deg,transparent 0%,transparent 40%,#fff 50%,transparent 60%,transparent 100%)}
@keyframes thinking-orb-shimmer{from{background-position:100% 0}to{background-position:0 0}}
@media (prefers-reduced-motion: reduce){.thinking-orb-label::before{animation:none}}
`;
// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
/**
 * One dotted status orb with a shimmering label. Hover or drag across the orb to bend it.
 * The panel follows the page theme: white with dark ink, or zinc with light ink.
 */
export function ThinkingOrbs({
  state = "connecting",
  size = 128,
  speed = 1,
  label = true,
}: {
  state?: OrbState;
  size?: OrbSize;
  speed?: number;
  label?: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dark = useDark(rootRef);
  const live = useRef({ state, size, speed, dark });
  useEffect(() => {
    live.current = { state, size, speed, dark };
  });
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = motion.matches;
    let visible = true;
    let frame = 0;
    let running = false;
    // Pointer state eases per frame, exactly like the reference controller.
    const pointer = { x: 32, y: 32, strength: 0, tx: 32, ty: 32, ts: 0 };
    const distort: Distort = (x, y) => {
      const s = live.current.size;
      const dx = x - pointer.x;
      const dy = y - pointer.y;
      const distance = Math.hypot(dx, dy);
      const radius = s * 0.55;
      if (pointer.strength <= 0.001 || distance >= radius || distance <= 0.0001) return [x, y, 0];
      const n = 1 - distance / radius;
      const influence = n * n * (3 - 2 * n) * pointer.strength;
      const ux = dx / distance;
      const uy = dy / distance;
      const push = s * 0.105 * influence;
      const twist = s * 0.018 * influence;
      return [x + ux * push - uy * twist, y + uy * push + ux * twist, influence];
    };
    const render = () => {
      const { state: current, size: s, speed: multiplier, dark: isDark } = live.current;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const backing = Math.round(s * dpr);
      if (canvas.width !== backing) canvas.width = backing;
      if (canvas.height !== backing) canvas.height = backing;
      const { mode, speed: base, opts } = resolvePreset(current, s);
      const t = reduced ? 0.6 : (performance.now() / 1000) * base * multiplier;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, s, s);
      paint(ctx, MODES[mode](s, t, opts), isDark, opts.rMin, !reduced && pointer.strength > 0.001 ? distort : undefined);
    };
    const step = () => {
      const strengthEase = pointer.ts > pointer.strength ? 0.24 : 0.14;
      pointer.x += (pointer.tx - pointer.x) * 0.2;
      pointer.y += (pointer.ty - pointer.y) * 0.2;
      pointer.strength += (pointer.ts - pointer.strength) * strengthEase;
      if (Math.abs(pointer.strength) < 0.0005) pointer.strength = 0;
    };
    const pointerBusy = () =>
      !reduced &&
      (pointer.ts > 0.001 ||
        pointer.strength > 0.001 ||
        Math.abs(pointer.tx - pointer.x) > 0.05 ||
        Math.abs(pointer.ty - pointer.y) > 0.05);
    const shouldAnimate = () => visible && document.visibilityState !== "hidden" && (!reduced || pointerBusy());
    const loop = () => {
      if (!running) return;
      step();
      render();
      if (!shouldAnimate()) {
        running = false;
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    const sync = () => {
      if (shouldAnimate()) {
        if (running) return;
        running = true;
        frame = requestAnimationFrame(loop);
      } else {
        running = false;
        cancelAnimationFrame(frame);
      }
    };
    const onMove = (event: PointerEvent) => {
      if (reduced) return;
      const s = live.current.size;
      const bounds = canvas.getBoundingClientRect();
      pointer.tx = Math.min(s, Math.max(0, ((event.clientX - bounds.left) / (bounds.width || s)) * s));
      pointer.ty = Math.min(s, Math.max(0, ((event.clientY - bounds.top) / (bounds.height || s)) * s));
      pointer.ts = 1;
      step();
      render();
      sync();
    };
    const onLeave = () => {
      pointer.ts = 0;
      step();
      render();
      sync();
    };
    const onDown = (event: PointerEvent) => {
      if (reduced) return;
      if (event.pointerType !== "mouse") event.preventDefault();
      canvas.setPointerCapture?.(event.pointerId);
      onMove(event);
    };
    const onUp = (event: PointerEvent) => {
      canvas.releasePointerCapture?.(event.pointerId);
      if (event.pointerType !== "mouse") onLeave();
    };
    const onMotion = (event: MediaQueryListEvent) => {
      reduced = event.matches;
      if (reduced) pointer.strength = pointer.ts = 0;
      render();
      sync();
    };
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      sync();
    });
    seen.observe(canvas);
    motion.addEventListener("change", onMotion);
    document.addEventListener("visibilitychange", sync);
    canvas.addEventListener("pointerenter", onMove);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointercancel", onLeave);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("thinking-orb-refresh", render);
    render();
    sync();
    return () => {
      running = false;
      cancelAnimationFrame(frame);
      seen.disconnect();
      motion.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", sync);
      canvas.removeEventListener("pointerenter", onMove);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointercancel", onLeave);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("thinking-orb-refresh", render);
    };
  }, []);
  // Paused or reduced-motion orbs still repaint when the state, size, or theme changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    canvas?.dispatchEvent(new Event("thinking-orb-refresh"));
  }, [state, size, dark]);
  const text = LABEL[state];
  return (
    <div
      ref={rootRef}
      className="grid size-full place-content-center justify-items-center gap-[26px]"
      style={{ background: dark ? "#27272a" : "#ffffff" }}
    >
      <style href="thinking-orbs" precedence="default">
        {SHIMMER_CSS}
      </style>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={text}
        data-thinking-orb-state={state}
        style={{ width: size, height: size, display: "block", cursor: "crosshair", touchAction: "none" }}
      />
      {label ? (
        <strong className="thinking-orb-label" data-text={text} data-dark={dark}>
          {text}
        </strong>
      ) : null}
    </div>
  );
}
