"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

type Phase = "idle" | "pending" | "success" | "error";

export type LiquidButtonSize = "sm" | "md" | "lg" | "xl" | number;

export type LiquidButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "color"> & {
  /** Clear glass refracts what lies behind it; tinted glass takes `color` with translucent bevel optics. */
  material?: "clear" | "tinted";
  /** Clear glass only: how much tint covers the refracted backdrop, 0 to 1. */
  tint?: number;
  /** Tinted glass colour, or optional tint hue for clear glass. */
  color?: string;
  /** Preset ("sm" | "md" | "lg" | "xl") or height in px. */
  size?: LiquidButtonSize;
  /** Icon inside the pill, or the idle icon inside the floating droplet when `droplet` is active. */
  icon?: ReactNode;
  iconPosition?: "start" | "end";
  /** Hold and drag: the glass follows on a rubber band, stretches along the pull, and swings back like gel. */
  pull?: boolean;
  /** Float a separate glass droplet beside the body that melts in on press. Defaults to true when `onAction` is set. */
  droplet?: boolean;
  /** Async or sync action. Return a promise to keep the button pending until it settles. */
  onAction?: () => unknown;
  onActionError?: (error: unknown) => void;
  pendingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  /** Change to split the droplet off and return to idle from any state. */
  resetKey?: unknown;
  /** Milliseconds after success before returning to idle. 0 stays merged. */
  resetAfter?: number;
  children?: ReactNode;
};

const SIZES = { sm: 34, md: 40, lg: 46, xl: 58 } as const;
const PAD = 26;

const VERTEX = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

/**
 * WebGL2 optical liquid glass shader.
 * Models the button (and optional smooth-min droplet) as a circular-arc bezel height field:
 * - Clear glass refracts the captured backdrop inwards along a smooth bezel curve with subtle dome
 *   magnification, 3-channel chromatic dispersion, and a 9-tap golden-angle rim frost.
 * - Tinted glass fills the body with `uTint`, thinning towards `uSurface` along the outer bevel.
 * - Lighting layers: sub-rim refractive absorption contour, cursor-leaning upper-left bezel rim
 *   gleam with lower-right internal echo, grazing Fresnel sheen, warm lower caustic, press/success
 *   contact light pool, and a two-layer contact + ambient drop shadow.
 */
const FRAGMENT = `#version 300 es
precision highp float;

uniform sampler2D uBackdrop;
uniform vec2 uRes;
uniform vec2 uCanvas;
uniform float uDpr;
uniform vec4 uBody;      // center x, center y, half width, half height
uniform float uRadius;   // corner radius
uniform float uHasDrop;  // 1 when floating droplet is active
uniform vec3 uDrop;      // center x, center y, radius
uniform float uBlend;    // smooth-min bridge width in px
uniform float uClear;    // 1 = clear refractive glass, 0 = tinted glass
uniform float uTintAmt;  // clear glass tint cover (0..1)
uniform vec3 uTint;      // glass tint / fill colour
uniform vec3 uSurface;   // underlying page surface colour
uniform vec2 uLightDir;  // normalized key light direction (leans towards cursor)
uniform vec3 uGlow;      // pointer contact x, y, intensity
uniform float uSwell;    // success swell & inner radiance
uniform float uPress;    // pointer held state

out vec4 outColor;

float roundBox(vec2 p, vec2 c, vec2 b, float r) {
  vec2 q = abs(p - c) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float smin(float a, float b, float k) {
  if (k < 0.001) return min(a, b);
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float shapeAt(vec2 p, float rOverride) {
  float r = min(rOverride, min(uBody.z, uBody.w));
  float d = roundBox(p, uBody.xy, uBody.zw, r);
  if (uHasDrop > 0.5) {
    d = smin(d, length(p - uDrop.xy) - uDrop.z, uBlend);
  }
  return d;
}

float shape(vec2 p) {
  return shapeAt(p, uRadius);
}

vec3 readBackdrop(vec2 pos) {
  vec2 uv = clamp(pos / uCanvas, vec2(0.002), vec2(0.998));
  return texture(uBackdrop, uv).rgb;
}

vec3 frostedRead(vec2 center, vec2 spread, float sigma) {
  if (sigma < 0.25) {
    return vec3(
      readBackdrop(center + spread).r,
      readBackdrop(center).g,
      readBackdrop(center - spread).b
    );
  }
  vec3 acc = vec3(0.0);
  float sum = 0.0;
  for (int i = 0; i < 9; i++) {
    float fi = float(i) + 0.5;
    float rad = sqrt(fi / 9.0) * 2.1 * sigma;
    float ang = fi * 2.39996323;
    vec2 off = rad * vec2(cos(ang), sin(ang));
    float w = exp(-0.5 * (rad * rad) / max(sigma * sigma, 0.04));
    acc.r += readBackdrop(center + spread + off).r * w;
    acc.g += readBackdrop(center + off).g * w;
    acc.b += readBackdrop(center - spread + off).b * w;
    sum += w;
  }
  return acc / max(sum, 1e-4);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  float d = shape(p);

  // Two-layer drop shadow (tight contact + wider ambient), faded cleanly before the canvas edge.
  float border = min(min(p.x, p.y), min(uCanvas.x - p.x, uCanvas.y - p.y));
  float edgeFade = smoothstep(0.0, 11.0, border);
  float dNear = shape(p - vec2(0.0, 2.4));
  float dFar = shape(p - vec2(0.0, 6.2));
  float shNear = (1.0 - smoothstep(-2.0, 5.5, dNear)) * 0.16;
  float shFar = (1.0 - smoothstep(-4.0, 14.5, dFar)) * 0.15;
  float vWeight = clamp(0.55 + 0.45 * ((p.y - uBody.y) / max(uBody.w, 1.0)), 0.25, 1.15);
  float sh = clamp((shNear + shFar) * vWeight * edgeFade, 0.0, 0.55);
  vec4 outsideCol = vec4(0.0, 0.0, 0.0, sh);

  float aa = max(fwidth(d), 0.65 / uDpr);
  float mask = 1.0 - smoothstep(-aa, aa, d);
  if (mask <= 0.0005) {
    outColor = outsideCol;
    return;
  }

  float bevel = min(min(uBody.z, uBody.w) * 0.72, 16.5);
  float smoothR = max(uRadius, bevel);
  vec2 e = vec2(0.85, 0.0);
  vec2 dir = normalize(vec2(
    shape(p + e.xy) - shape(p - e.xy),
    shape(p + e.yx) - shape(p - e.yx)
  ) + 1e-6);
  vec2 bendDir = normalize(vec2(
    shapeAt(p + e.xy, smoothR) - shapeAt(p - e.xy, smoothR),
    shapeAt(p + e.yx, smoothR) - shapeAt(p - e.yx, smoothR)
  ) + 1e-6);

  // Circular-arc bezel profile: steep at the rim (x = 0), level across the inner plateau (x = 1).
  float x = clamp(-d / max(bevel, 1.0), 0.0, 1.0);
  float h = sqrt(max(0.0, 1.0 - (1.0 - x) * (1.0 - x)));
  float rimFactor = 1.0 - x;

  vec3 glass;
  if (uClear > 0.5) {
    // Bezel refraction: pull inwards along the curved edge + slight dome magnification + RGB dispersion.
    float pull = bevel * 0.88 * (1.0 - sqrt(max(0.0, (2.0 - x) * x)));
    vec2 focus = uHasDrop > 0.5 && length(p - uDrop.xy) < uDrop.z * 1.35 ? uDrop.xy : uBody.xy;
    vec2 magPos = focus + (p - focus) / (1.0 + 0.052 * h);
    vec2 sampleCenter = magPos - bendDir * pull;
    vec2 dispersion = bendDir * pull * 0.13;
    float frost = 0.18 + 1.05 * pow(rimFactor, 1.8);
    vec3 bent = frostedRead(sampleCenter, dispersion, frost);
    float luma = dot(bent, vec3(0.2126, 0.7152, 0.0722));
    bent = max(mix(vec3(luma), bent, 1.24), 0.0);
    glass = mix(bent, uTint, uTintAmt);
  } else {
    // Tinted glass: rich colour in the core, thinning subtly towards the page surface right at the bevel edge.
    float thin = pow(rimFactor, 2.3) * 0.24;
    glass = mix(uTint, mix(uTint, uSurface, 0.55), thin);
  }

  // 1. Top reflection toning & sub-rim refractive contour (gives thickness without plastic Phong blobs).
  float up = clamp(-dir.y, 0.0, 1.0);
  float down = clamp(dir.y, 0.0, 1.0);
  float left = clamp(-dir.x, 0.0, 1.0);
  float right = clamp(dir.x, 0.0, 1.0);
  float ny = clamp((p.y - uBody.y) / max(uBody.w, 1.0), -1.0, 1.0);
  glass *= 1.0 - (1.0 - smoothstep(-0.8, 0.65, ny)) * (uClear > 0.5 ? 0.04 : 0.06);

  float subRim = smoothstep(-bevel * 0.26, -bevel * 0.035, d) * smoothstep(-0.3, -1.7, d);
  float depthShade = subRim * (up * 0.85 + left * 0.55 + right * 0.3 + down * 0.2);
  float midRing = exp(-pow((d + bevel * 0.46) / max(bevel * 0.26, 1.0), 2.0));
  glass *= 1.0 - depthShade * (uClear > 0.5 ? 0.16 : 0.19) - midRing * left * 0.07;

  // 2. Bezel specular rim gleam (upper-left key + lower-right echo, leaning towards cursor).
  float facing = clamp(dot(dir, uLightDir), 0.0, 1.0);
  float echo = clamp(dot(dir, -uLightDir), 0.0, 1.0);
  float rimBand = exp(-pow((d + 0.85) / 0.68, 2.0));
  float rimLight = facing * facing * 0.94 + echo * echo * 0.54 + 0.08;
  float fresnel = pow(clamp(1.0 - h, 0.0, 1.0), 5.6) * (0.12 + 0.88 * facing);
  glass += vec3(1.0) * (rimBand * rimLight * (uClear > 0.5 ? 0.72 : 0.62) + fresnel * (uClear > 0.5 ? 0.14 : 0.2));

  // 3. Focused warm caustic pooling inside the lower bevel.
  float caustic = exp(-pow((d + bevel * 0.68) / max(bevel * 0.32, 1.0), 2.0)) * down;
  vec3 causticCol = uClear > 0.5 ? vec3(1.0, 0.96, 0.92) : mix(uTint, vec3(1.0, 0.95, 0.9), 0.55);
  glass += causticCol * caustic * (uClear > 0.5 ? 0.16 : 0.24);

  // 4. Interactive pointer contact light pool & success swell radiance.
  if (uGlow.z > 0.001) {
    float gd = length(p - uGlow.xy) / max(uBody.w * 2.4, 24.0);
    float pool = uGlow.z * exp(-gd * gd * 1.35);
    glass += mix(uTint, vec3(1.0), 0.72) * pool * (uClear > 0.5 ? 0.22 : 0.28);
  }
  if (uSwell > 0.001) {
    vec2 normP = (p - uBody.xy) / max(uBody.zw, vec2(1.0));
    float rad = exp(-dot(normP, normP) * 1.15);
    glass += mix(uTint, vec3(1.0), 0.62) * uSwell * rad * 0.46;
  }
  glass += vec3(1.0) * uPress * 0.04;

  outColor = mix(outsideCol, vec4(clamp(glass, 0.0, 1.0), 1.0), mask);
}
`;

type DrawUniforms = {
  w: number;
  h: number;
  dpr: number;
  body: [number, number, number, number];
  radius: number;
  hasDrop: boolean;
  drop: [number, number, number];
  blend: number;
  clear: boolean;
  tintAmt: number;
  tint: [number, number, number];
  surface: [number, number, number];
  lightDir: [number, number];
  glow: [number, number, number];
  swell: number;
  press: number;
};

type GlassRenderer = {
  draw: (u: DrawUniforms) => void;
  uploadBackdrop: (source: HTMLCanvasElement) => void;
  dispose: () => void;
};

function createGlass(canvas: HTMLCanvasElement): GlassRenderer | null {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return null;

  const compile = (type: number, source: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (gl.getShaderParameter(s, gl.COMPILE_STATUS)) return s;
    gl.deleteShader(s);
    return null;
  };

  const vs = compile(gl.VERTEX_SHADER, VERTEX);
  const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const posLoc = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([240, 240, 240, 255]));

  const u = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform1i(u("uBackdrop"), 0);
  const loc = {
    res: u("uRes"),
    canvas: u("uCanvas"),
    dpr: u("uDpr"),
    body: u("uBody"),
    radius: u("uRadius"),
    hasDrop: u("uHasDrop"),
    drop: u("uDrop"),
    blend: u("uBlend"),
    clear: u("uClear"),
    tintAmt: u("uTintAmt"),
    tint: u("uTint"),
    surface: u("uSurface"),
    lightDir: u("uLightDir"),
    glow: u("uGlow"),
    swell: u("uSwell"),
    press: u("uPress"),
  };

  return {
    uploadBackdrop(source) {
      if (!source.width || !source.height) return;
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    },
    draw(s) {
      const pw = Math.max(1, Math.round(s.w * s.dpr));
      const ph = Math.max(1, Math.round(s.h * s.dpr));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.viewport(0, 0, pw, ph);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(loc.res, pw, ph);
      gl.uniform2f(loc.canvas, s.w, s.h);
      gl.uniform1f(loc.dpr, s.dpr);
      gl.uniform4f(loc.body, s.body[0], s.body[1], s.body[2], s.body[3]);
      gl.uniform1f(loc.radius, s.radius);
      gl.uniform1f(loc.hasDrop, s.hasDrop ? 1 : 0);
      gl.uniform3f(loc.drop, s.drop[0], s.drop[1], s.drop[2]);
      gl.uniform1f(loc.blend, s.blend);
      gl.uniform1f(loc.clear, s.clear ? 1 : 0);
      gl.uniform1f(loc.tintAmt, s.tintAmt);
      gl.uniform3f(loc.tint, s.tint[0], s.tint[1], s.tint[2]);
      gl.uniform3f(loc.surface, s.surface[0], s.surface[1], s.surface[2]);
      gl.uniform2f(loc.lightDir, s.lightDir[0], s.lightDir[1]);
      gl.uniform3f(loc.glow, s.glow[0], s.glow[1], s.glow[2]);
      gl.uniform1f(loc.swell, s.swell);
      gl.uniform1f(loc.press, s.press);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteTexture(tex);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}

function parseColor(input: string, fallback: [number, number, number]): [number, number, number] {
  const s = input.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) h = [...h].map((c) => c + c).join("");
    const n = parseInt(h, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  const rgbMatch = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  if (rgbMatch) {
    return [Number(rgbMatch[1]) / 255, Number(rgbMatch[2]) / 255, Number(rgbMatch[3]) / 255];
  }
  return fallback;
}

function colorAlpha(cssColor: string): number {
  if (!cssColor || cssColor === "transparent") return 0;
  const m = /rgba?\([^)]*[,/]\s*([\d.]+)\s*\)/i.exec(cssColor);
  if (m) return Number(m[1]);
  if (cssColor.startsWith("rgb(")) return 1;
  if (cssColor.includes("/")) {
    const slash = /\/\s*([\d.]+)(%)?\s*\)/.exec(cssColor);
    if (slash) return slash[2] ? Number(slash[1]) / 100 : Number(slash[1]);
  }
  return 1;
}

function isDarkTheme(): boolean {
  if (typeof document === "undefined") return false;
  const root = document.documentElement;
  if (root.classList.contains("dark") || root.dataset.theme === "dark") return true;
  if (root.classList.contains("light") || root.dataset.theme === "light") return false;
  return matchMedia("(prefers-color-scheme: dark)").matches;
}

/**
 * Paints the DOM backdrop lying behind `host` (within `[left, top, w, h]` in viewport CSS px)
 * into an offscreen 2D canvas so clear glass can refract grid rules, colour discs, imagery, and copy.
 */
function paintBackdrop(
  host: HTMLElement,
  target: HTMLCanvasElement,
  box: { left: number; top: number; w: number; h: number },
  dpr: number,
): [number, number, number] {
  const pw = Math.max(1, Math.round(box.w * dpr));
  const ph = Math.max(1, Math.round(box.h * dpr));
  if (target.width !== pw || target.height !== ph) {
    target.width = pw;
    target.height = ph;
  }
  const ctx = target.getContext("2d");
  const dark = isDarkTheme();
  const fallbackRgb: [number, number, number] = dark ? [0.098, 0.098, 0.09] : [0.968, 0.964, 0.953];
  if (!ctx) return fallbackRgb;

  // Detect if `host` sits inside a floating/sticky overlay (e.g. a sticky header with z-index > 0).
  // When it does, siblings that follow the overlay in DOM order (like <main>) actually lie BEHIND it visually.
  let overlayAncestor: HTMLElement | null = null;
  let overlayZ = 0;
  for (let cur = host.parentElement; cur && cur !== document.body; cur = cur.parentElement) {
    const cs = getComputedStyle(cur);
    if (cs.position === "fixed" || cs.position === "sticky") {
      const z = parseInt(cs.zIndex, 10);
      if (z > overlayZ) {
        overlayZ = z;
        overlayAncestor = cur;
      }
    }
  }

  // Walk up to the nearest opaque ancestor so we capture its background and every decorative layer inside it.
  let root: HTMLElement = document.body;
  let surfaceCss = "";
  for (let cur = host.parentElement; cur; cur = cur.parentElement) {
    const bg = getComputedStyle(cur).backgroundColor;
    if (colorAlpha(bg) > 0.01 && !surfaceCss) surfaceCss = bg;
    if (colorAlpha(bg) >= 0.98) {
      root = cur;
      surfaceCss = bg;
      break;
    }
  }
  if (!surfaceCss) surfaceCss = getComputedStyle(document.body).backgroundColor;
  const surfaceRgb = colorAlpha(surfaceCss) > 0.05 ? parseColor(surfaceCss, fallbackRgb) : fallbackRgb;

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = `rgb(${Math.round(surfaceRgb[0] * 255)} ${Math.round(surfaceRgb[1] * 255)} ${Math.round(surfaceRgb[2] * 255)})`;
  ctx.fillRect(0, 0, box.w, box.h);

  const right = box.left + box.w;
  const bottom = box.top + box.h;

  const paintNode = (el: HTMLElement, inheritedAlpha: number) => {
    if (el === host || host.contains(el) || el === overlayAncestor || el.hasAttribute("data-liquid-ignore")) return;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return;
    const op = inheritedAlpha * (parseFloat(cs.opacity) || 1);
    if (op <= 0.004) return;

    const blurMatch = /blur\(([\d.]+)px\)/.exec(cs.filter || "");
    const blurPx = blurMatch ? parseFloat(blurMatch[1]) : 0;
    const pad = blurPx * 2.2;
    const r = el.getBoundingClientRect();
    const intersects = r.right + pad > box.left && r.left - pad < right && r.bottom + pad > box.top && r.top - pad < bottom;

    const x = r.left - box.left;
    const y = r.top - box.top;
    const clipped = cs.overflow === "hidden" || cs.overflow === "clip" || cs.overflowX === "hidden";

    if (intersects && r.width > 0 && r.height > 0) {
      ctx.save();
      ctx.globalAlpha = op;
      if (blurPx > 0) ctx.filter = `blur(${(blurPx * dpr).toFixed(1)}px)`;

      const rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.width / 2, r.height / 2);
      const bg = cs.backgroundColor;
      if (colorAlpha(bg) > 0.004) {
        ctx.fillStyle = bg;
        ctx.beginPath();
        if (rad > 0.5) ctx.roundRect(x, y, r.width, r.height, rad);
        else ctx.rect(x, y, r.width, r.height);
        ctx.fill();
      }

      if (
        (el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0) ||
        (el instanceof HTMLCanvasElement && el.width > 0 && el.height > 0)
      ) {
        ctx.save();
        ctx.beginPath();
        if (rad > 0.5) ctx.roundRect(x, y, r.width, r.height, rad);
        else ctx.rect(x, y, r.width, r.height);
        ctx.clip();
        try {
          ctx.drawImage(el, x, y, r.width, r.height);
        } catch {
          // Cross-origin image or tainted/WebGL canvas: leave out rather than tainting the backdrop.
        }
        ctx.restore();
      }

      const bt = parseFloat(cs.borderTopWidth) || 0;
      const bl = parseFloat(cs.borderLeftWidth) || 0;
      if ((bt > 0 || bl > 0) && cs.borderStyle !== "none") {
        ctx.strokeStyle = cs.borderTopColor || cs.borderColor;
        ctx.lineWidth = Math.max(bt, bl);
        ctx.beginPath();
        if (rad > 0.5) ctx.roundRect(x + ctx.lineWidth * 0.5, y + ctx.lineWidth * 0.5, r.width - ctx.lineWidth, r.height - ctx.lineWidth, rad);
        else ctx.rect(x + ctx.lineWidth * 0.5, y + ctx.lineWidth * 0.5, r.width - ctx.lineWidth, r.height - ctx.lineWidth);
        ctx.stroke();
      }

      // Direct text nodes inside decorative backdrops.
      for (let n = el.firstChild; n; n = n.nextSibling) {
        if (n.nodeType !== Node.TEXT_NODE || !n.textContent?.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        const tr = range.getBoundingClientRect();
        if (tr.width > 0 && tr.right > box.left && tr.left < right && tr.bottom > box.top && tr.top < bottom) {
          ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          ctx.fillStyle = cs.color;
          ctx.textBaseline = "middle";
          ctx.fillText(n.textContent.trim(), tr.left - box.left, tr.top - box.top + tr.height * 0.5);
        }
      }
      ctx.restore();
    }

    if (clipped && !intersects) return;
    if (clipped) {
      ctx.save();
      const rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.width / 2, r.height / 2);
      ctx.beginPath();
      if (rad > 0.5) ctx.roundRect(x, y, r.width, r.height, rad);
      else ctx.rect(x, y, r.width, r.height);
      ctx.clip();
    }
    for (let c = el.firstElementChild; c; c = c.nextElementSibling) {
      if (c === host || c === overlayAncestor) continue;
      if (c instanceof HTMLElement) {
        const z = parseInt(getComputedStyle(c).zIndex, 10) || 0;
        const isAfter = Boolean(host.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING);
        // If host is inside a higher-z sticky/fixed overlay, following siblings with lower z-index sit behind it.
        const behindOverlay = overlayAncestor !== null && z < overlayZ;
        if (isAfter && !(z < 0) && !behindOverlay) continue;
        paintNode(c, op);
      }
    }
    if (clipped) ctx.restore();
  };

  paintNode(root, 1);
  ctx.restore();
  return surfaceRgb;
}

type Spring = { x: number; v: number };
const stepSpring = (s: Spring, target: number, k: number, c: number, dt: number) => {
  s.v += (-k * (s.x - target) - c * s.v) * dt;
  s.x += s.v * dt;
};

/** Animates plain text letter-by-letter out of a soft blur on label swaps, staying still on first mount. */
function Letters({ text, animate }: { text: string; animate: boolean }) {
  if (!animate) return <span aria-hidden>{text}</span>;
  return (
    <span className="lqb-letters" aria-hidden>
      {[...text].map((ch, i) => (
        <span key={i} style={{ animationDelay: `${i * 16}ms` }}>
          {ch === " " ? "\u00a0" : ch}
        </span>
      ))}
    </span>
  );
}

/**
 * LiquidButton — a WebGL2 optical liquid glass button.
 * Supports crystal-clear glass that refracts the backdrop along a curved bezel, rich tinted glass,
 * hold-and-drag rubber-band gel physics, cursor-reactive rim speculars, and an optional floating
 * liquid droplet that stretches on a smooth-min neck and melts into the body during async actions.
 */
export function LiquidButton({
  material = "clear",
  tint = 0.06,
  color,
  size = "lg",
  icon,
  iconPosition = "end",
  pull = true,
  droplet,
  onAction,
  onActionError,
  pendingLabel,
  successLabel,
  errorLabel,
  resetKey,
  resetAfter = 0,
  children,
  className,
  style,
  disabled,
  onClick,
  onPointerDown,
  onPointerMove,
  onPointerEnter,
  onPointerLeave,
  ...rest
}: LiquidButtonProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [failed, setFailed] = useState(false);
  const [fallback, setFallback] = useState(false);

  const host = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const measure = useRef<HTMLSpanElement>(null);
  const contentRef = useRef<HTMLSpanElement>(null);
  const dropRef = useRef<HTMLSpanElement>(null);
  const runId = useRef(0);

  const h = typeof size === "number" ? size : SIZES[size];
  const hasDrop = droplet ?? Boolean(onAction);
  const clear = material === "clear";
  const gap = Math.round(h * 0.2);
  const padX = Math.round(h * 0.46);

  const plainLabel = typeof children === "string" ? children : "";
  const idleText = failed && errorLabel ? errorLabel : plainLabel;
  const activeText =
    phase === "pending" ? (pendingLabel ?? plainLabel) : phase === "success" ? (successLabel ?? plainLabel) : idleText;

  // Reset from any state when `resetKey` changes without remounting, so the droplet springs back out smoothly.
  const [seenKey, setSeenKey] = useState(resetKey);
  if (seenKey !== resetKey) {
    setSeenKey(resetKey);
    setFailed(false);
    setPhase("idle");
  }

  const [seenText, setSeenText] = useState(activeText);
  const [swapCount, setSwapCount] = useState(0);
  if (seenText !== activeText) {
    setSeenText(activeText);
    setSwapCount((n) => n + 1);
  }

  useEffect(() => {
    runId.current += 1;
  }, [resetKey]);

  useEffect(() => {
    if (phase !== "success" || !resetAfter) return;
    const id = setTimeout(() => setPhase("idle"), resetAfter);
    return () => clearTimeout(id);
  }, [phase, resetAfter]);

  const sim = useRef({
    phase: "idle" as Phase,
    labelW: 0,
    plainW: 0,
    cornerR: 999,
    bodyW: { x: 0, v: 0 } as Spring,
    dropX: { x: 0, v: 0 } as Spring,
    dropR: { x: 1, v: 0 } as Spring,
    pullX: { x: 0, v: 0 } as Spring,
    pullY: { x: 0, v: 0 } as Spring,
    targetPullX: 0,
    targetPullY: 0,
    hover: { x: 0, v: 0 } as Spring,
    hovered: false,
    press: { x: 0, v: 0 } as Spring,
    held: false,
    blend: 1.5,
    swell: { x: 0, v: 0 } as Spring,
    swellAt: -1,
    pointerX: 0,
    pointerY: 0,
    lightAngle: -2.24,
    targetAngle: -2.24,
    raf: 0,
    last: 0,
    ready: false,
    reduced: false,
    refreshBackdrop: () => {},
    wake: () => {},
  });

  useLayoutEffect(() => {
    const s = sim.current;
    if (hasDrop) {
      s.labelW = measure.current?.offsetWidth ?? 0;
    } else if (host.current) {
      s.plainW = host.current.offsetWidth;
    }
    if (host.current) {
      s.cornerR = parseFloat(getComputedStyle(host.current).borderTopLeftRadius) || h / 2;
    }
    s.wake();
  }, [activeText, children, hasDrop, h, icon]);

  useEffect(() => {
    const s = sim.current;
    s.phase = phase;
    if (phase === "success") s.swellAt = performance.now();
    s.wake();
  }, [phase]);

  useEffect(() => {
    const el = host.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const s = sim.current;
    s.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const glass = createGlass(cv);
    if (!glass) {
      setFallback(true);
      return;
    }
    setFallback(false);

    const backdropCanvas = document.createElement("canvas");
    let surfaceRgb: [number, number, number] = isDarkTheme() ? [0.098, 0.098, 0.09] : [0.968, 0.964, 0.953];

    const resolveTint = (): [number, number, number] => {
      if (color) return parseColor(color, [0.04, 0.42, 1.0]);
      if (!clear) return [0.04, 0.42, 1.0];
      return isDarkTheme() ? [0.16, 0.17, 0.2] : [1.0, 1.0, 1.0];
    };

    const r = h / 2;
    const targets = () => {
      if (!hasDrop) {
        const w = Math.max(h, s.plainW || el.offsetWidth || h * 2);
        return { merged: false, bodyW: w, dropX: w - r, layoutW: w };
      }
      const merged = s.phase === "pending" || s.phase === "success";
      const bodyW = merged ? s.labelW + padX + h * 0.92 : s.labelW + padX * 2;
      const dropX = merged ? bodyW - r : bodyW + gap + r;
      const layoutW = Math.ceil(Math.max(bodyW, dropX + r));
      return { merged, bodyW, dropX, layoutW };
    };

    const capture = () => {
      const tg = targets();
      const cw = Math.ceil(tg.layoutW + PAD * 2);
      const ch = h + PAD * 2;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      surfaceRgb = paintBackdrop(
        el,
        backdropCanvas,
        { left: rect.left - PAD, top: rect.top - PAD, w: cw, h: ch },
        dpr,
      );
      if (clear) glass.uploadBackdrop(backdropCanvas);
    };

    s.refreshBackdrop = () => {
      capture();
      s.wake();
    };

    const frame = (now: number) => {
      s.raf = 0;
      const dt = s.last ? Math.min(0.033, (now - s.last) / 1000) : 0.016;
      s.last = now;
      const tg = targets();

      if (hasDrop) {
        el.style.width = `${tg.layoutW}px`;
      } else {
        el.style.width = style?.width ? String(style.width) : "";
      }

      if (!s.ready || s.reduced) {
        s.bodyW = { x: tg.bodyW, v: 0 };
        s.dropX = { x: tg.dropX, v: 0 };
        s.dropR = { x: tg.merged ? 0.86 : 1, v: 0 };
        s.pullX = { x: 0, v: 0 };
        s.pullY = { x: 0, v: 0 };
        s.blend = tg.merged ? 4 : 1.3;
        if (!s.ready) {
          s.ready = true;
          capture();
        }
      } else {
        stepSpring(s.bodyW, tg.bodyW, 220, 24, dt);
        if (tg.merged) stepSpring(s.dropX, tg.dropX, 155, 17, dt);
        else stepSpring(s.dropX, tg.dropX, 125, 13.5, dt);
        stepSpring(s.dropR, tg.merged ? 0.86 : 1, 165, 14, dt);

        const travel = Math.min(1, Math.abs(s.dropX.x - tg.dropX) / (h * 0.58));
        const wantBlend = tg.merged ? 4 + 17 * travel : 1.3 + 15 * travel * travel;
        s.blend += (wantBlend - s.blend) * (1 - Math.exp(-dt * 15));

        // Held: follows stiffly on the rubber band; released: swings back like gel.
        const pk = s.held ? 520 : 300;
        const pc = s.held ? 32 : 11;
        stepSpring(s.pullX, s.targetPullX, pk, pc, dt);
        stepSpring(s.pullY, s.targetPullY, pk, pc, dt);
      }

      stepSpring(s.hover, s.hovered ? 1 : 0, 260, 24, dt);
      stepSpring(s.press, s.held ? 1 : 0, 460, s.held ? 32 : 18, dt);

      const swellT = s.swellAt > 0 ? (now - s.swellAt) / 1000 : -1;
      const swellTarget = swellT >= 0 && swellT < 0.55 ? 1 : 0;
      if (s.reduced) s.swell = { x: 0, v: 0 };
      else stepSpring(s.swell, swellTarget, 185, 14, dt);

      // Smoothly rotate the rim light angle towards the cursor when hovered.
      const baseAngle = -2.24; // upper-left (-0.62, -0.78)
      const wantAngle = s.hovered ? s.targetAngle : baseAngle;
      let diff = wantAngle - s.lightAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      s.lightAngle += diff * (1 - Math.exp(-dt * 14));

      const px = s.reduced ? 0 : s.pullX.x;
      const py = s.reduced ? 0 : s.pullY.x;
      const reach = Math.hypot(px, py);
      const ux = reach > 0.001 ? Math.abs(px) / reach : 0;
      const uy = reach > 0.001 ? Math.abs(py) / reach : 0;
      const stretchAmt = Math.min(1, reach / 9.5);

      // Volume-preserving gel stretch along the drag + gentle swell on hover, press, and success.
      const swellScale = 1 + (s.reduced ? 0 : s.hover.x * 0.014 + s.press.x * 0.022 + Math.max(0, s.swell.x) * 0.045);
      const sx = (1 + stretchAmt * (0.055 * ux - 0.032 * uy)) * swellScale;
      const sy = (1 + stretchAmt * (0.055 * uy - 0.032 * ux)) * (1 + (s.reduced ? 0 : s.hover.x * 0.018 + s.press.x * 0.028 + Math.max(0, s.swell.x) * 0.055));

      const bodyW = s.bodyW.x;
      const spanRight = hasDrop ? Math.max(bodyW, s.dropX.x + r * s.dropR.x, tg.layoutW) : Math.max(bodyW, tg.layoutW);
      const cw = Math.ceil(spanRight + PAD * 2);
      const ch = h + PAD * 2;
      cv.style.width = `${cw}px`;
      cv.style.height = `${ch}px`;

      if (contentRef.current) {
        contentRef.current.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
      }
      if (dropRef.current) {
        dropRef.current.style.transform = `translate3d(${(s.dropX.x - r + px * 0.85).toFixed(2)}px, ${(py * 0.85).toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const studioX = -0.62;
      const studioY = -0.78;
      const aimX = Math.cos(s.lightAngle);
      const aimY = Math.sin(s.lightAngle);
      const lean = 0.42 * Math.max(0, Math.min(1, s.hover.x));
      const lx = studioX * (1 - lean) + aimX * lean;
      const ly = studioY * (1 - lean) + aimY * lean;
      const lLen = Math.hypot(lx, ly) || 1;

      const glowStrength = Math.max(0, s.press.x * 0.95 + s.hover.x * 0.22);
      glass.draw({
        w: cw,
        h: ch,
        dpr,
        body: [PAD + bodyW * 0.5 + px, PAD + r + py, (bodyW * 0.5) * sx, r * sy],
        radius: Math.min(s.cornerR * sy, r * sy),
        hasDrop,
        drop: [PAD + s.dropX.x + px * 0.85, PAD + r + py * 0.85, r * s.dropR.x * ((sx + sy) * 0.5)],
        blend: s.blend,
        clear,
        tintAmt: Math.max(0, Math.min(1, tint)),
        tint: resolveTint(),
        surface: surfaceRgb,
        lightDir: [lx / lLen, ly / lLen],
        glow: [PAD + s.pointerX + px, PAD + s.pointerY + py, glowStrength],
        swell: Math.max(0, s.swell.x),
        press: Math.max(0, s.press.x),
      });

      const moving =
        s.held ||
        Math.abs(s.bodyW.x - tg.bodyW) > 0.04 ||
        Math.abs(s.bodyW.v) > 0.04 ||
        (hasDrop && (Math.abs(s.dropX.x - tg.dropX) > 0.04 || Math.abs(s.dropX.v) > 0.04)) ||
        Math.abs(s.pullX.x - s.targetPullX) + Math.abs(s.pullY.x - s.targetPullY) > 0.02 ||
        Math.abs(s.pullX.v) + Math.abs(s.pullY.v) > 0.04 ||
        Math.abs(s.hover.x - (s.hovered ? 1 : 0)) > 0.004 ||
        Math.abs(s.press.x - (s.held ? 1 : 0)) > 0.004 ||
        Math.abs(s.swell.x - swellTarget) > 0.002 ||
        Math.abs(s.swell.v) > 0.01 ||
        Math.abs(diff) > 0.01 ||
        (swellT >= 0 && swellT < 1.35);

      if (moving) s.raf = requestAnimationFrame(frame);
      else s.last = 0;
    };

    s.wake = () => {
      if (!s.raf) s.raf = requestAnimationFrame(frame);
    };

    let captureRaf = 0;
    const scheduleCapture = () => {
      if (captureRaf) return;
      captureRaf = requestAnimationFrame(() => {
        captureRaf = 0;
        s.plainW = el.offsetWidth;
        s.cornerR = parseFloat(getComputedStyle(el).borderTopLeftRadius) || h / 2;
        capture();
        s.wake();
      });
    };

    const ro = new ResizeObserver(scheduleCapture);
    ro.observe(el);
    if (el.parentElement) ro.observe(el.parentElement);

    let isFloating = false;
    for (let cur = el.parentElement; cur && cur !== document.body; cur = cur.parentElement) {
      const pos = getComputedStyle(cur).position;
      if (pos === "fixed" || pos === "sticky") {
        isFloating = true;
        break;
      }
    }

    const mo = new MutationObserver(scheduleCapture);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
    window.addEventListener("resize", scheduleCapture);
    if (clear && isFloating) {
      window.addEventListener("scroll", scheduleCapture, { passive: true });
    }

    capture();
    s.wake();

    return () => {
      cancelAnimationFrame(s.raf);
      cancelAnimationFrame(captureRaf);
      s.raf = 0;
      s.ready = false;
      s.wake = () => {};
      s.refreshBackdrop = () => {};
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener("resize", scheduleCapture);
      if (clear && isFloating) {
        window.removeEventListener("scroll", scheduleCapture);
      }
      glass.dispose();
    };
  }, [clear, color, gap, h, hasDrop, padX, style?.width, tint]);

  const updatePointer = (clientX: number, clientY: number) => {
    const el = host.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = sim.current;
    s.pointerX = clientX - rect.left;
    s.pointerY = clientY - rect.top;
    const cx = rect.width * 0.5;
    const cy = rect.height * 0.5;
    s.targetAngle = Math.atan2(s.pointerY - cy, s.pointerX - cx);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(event);
    if (event.button !== 0 || disabled) return;
    const s = sim.current;
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    const ox = event.clientX;
    const oy = event.clientY;
    updatePointer(ox, oy);
    s.held = true;
    s.hovered = true;
    s.refreshBackdrop();

    const small = rect.width <= 76;
    const onMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
      if (!pull || s.reduced) {
        s.wake();
        return;
      }
      let dx = e.clientX - ox;
      let dy = e.clientY - oy;
      if (!small) {
        dx = e.clientX < rect.left ? e.clientX - rect.left : e.clientX > rect.right ? e.clientX - rect.right : dx * 0.22;
        dy = e.clientY < rect.top ? e.clientY - rect.top : e.clientY > rect.bottom ? e.clientY - rect.bottom : dy * 0.22;
      }
      const dist = Math.hypot(dx, dy);
      const band = dist > 0.001 ? (9.5 * (1 - Math.exp(-dist / 42))) / dist : 0;
      s.targetPullX = dx * band;
      s.targetPullY = dy * band;
      s.wake();
    };

    const onUp = () => {
      s.held = false;
      s.targetPullX = 0;
      s.targetPullY = 0;
      s.wake();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const handleClick = async (event: ReactMouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const locked = phase === "pending" || (hasDrop && phase === "success");
    if (locked) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
    if (!onAction) return;

    const id = runId.current;
    setFailed(false);
    setPhase("pending");
    try {
      await onAction();
      if (id === runId.current) setPhase("success");
    } catch (err) {
      if (id !== runId.current) return;
      setFailed(true);
      setPhase("error");
      onActionError?.(err);
    }
  };

  const merged = hasDrop && (phase === "pending" || phase === "success");
  const shownPhase = phase === "error" ? "idle" : phase;
  const locked = phase === "pending" || merged;

  const vars: Record<string, string | number> = {
    height: h,
    "--lqb-h": `${h}px`,
    "--lqb-pad": `${padX}px`,
  };
  if (color) vars["--lqb-tint-col"] = color;

  return (
    <button
      ref={host}
      type="button"
      disabled={disabled}
      {...rest}
      data-material={material}
      data-droplet={hasDrop ? "" : undefined}
      data-fallback={fallback ? "" : undefined}
      data-phase={shownPhase}
      aria-busy={phase === "pending" || undefined}
      aria-disabled={locked || disabled || undefined}
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        sim.current.hovered = true;
        updatePointer(e.clientX, e.clientY);
        sim.current.refreshBackdrop();
      }}
      onPointerMove={(e) => {
        onPointerMove?.(e);
        updatePointer(e.clientX, e.clientY);
        sim.current.wake();
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        sim.current.hovered = false;
        sim.current.wake();
      }}
      className={`lqb ${className ?? ""}`}
      style={{ ...vars, ...style } as CSSProperties}
    >
      <style href="galley-liquid-button" precedence="default">
        {CSS}
      </style>
      <canvas ref={canvas} className="lqb-glass" style={{ left: -PAD, top: -PAD }} aria-hidden />
      {hasDrop ? (
        <>
          <span ref={measure} className="lqb-measure" aria-hidden>
            {activeText}
          </span>
          <span ref={contentRef} className="lqb-label">
            <span className="sr-only">{activeText}</span>
            <Letters key={`${shownPhase}-${activeText}-${swapCount}`} text={activeText} animate={swapCount > 0} />
          </span>
          <span ref={dropRef} className="lqb-drop" aria-hidden>
            <span className="lqb-icon lqb-arrow" data-on={!merged}>
              {icon ?? (
                <svg viewBox="0 0 24 24">
                  <path
                    d="M5 12h13M13 6l6 6-6 6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </span>
            <svg viewBox="0 0 24 24" className="lqb-icon lqb-spin" data-on={phase === "pending"}>
              <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="2.2" />
              <path d="M12 4a8 8 0 0 1 8 8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            <svg viewBox="0 0 24 24" className="lqb-icon lqb-check" data-on={phase === "success"}>
              <path
                d="M5.5 12.5l4.2 4.2L18.5 8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength="1"
              />
            </svg>
          </span>
          <span role="status" className="sr-only">
            {phase === "pending" ? (pendingLabel ?? "") : phase === "success" ? (successLabel ?? "") : ""}
          </span>
        </>
      ) : (
        <span ref={contentRef} className="lqb-content">
          {icon && iconPosition === "start" && (
            <span className="lqb-inline-icon" aria-hidden>
              {icon}
            </span>
          )}
          {typeof children === "string" ? (
            <>
              <span className="sr-only">{children}</span>
              <Letters key={`${children}-${swapCount}`} text={children} animate={swapCount > 0} />
            </>
          ) : (
            children
          )}
          {icon && iconPosition === "end" && (
            <span className="lqb-inline-icon" aria-hidden>
              {icon}
            </span>
          )}
        </span>
      )}
    </button>
  );
}

const CSS = `
@layer components{
.lqb{--lqb-tint-col:#0a6cff;position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;
padding:0 var(--lqb-pad);border:0;border-radius:999px;background:none;color:inherit;
font:600 calc(var(--lqb-h) * .33)/1 inherit;letter-spacing:-.01em;cursor:pointer;user-select:none;
-webkit-tap-highlight-color:transparent;outline:none;isolation:isolate;scale:none!important;translate:none!important}
.lqb[data-droplet]{justify-content:flex-start;padding:0}
.lqb[data-material=tinted]{color:#fff}
.lqb[aria-disabled=true]{cursor:default}
.lqb:disabled{cursor:not-allowed;opacity:.45}
.lqb:focus-visible{outline:2px solid #3291ff;outline-offset:4px}
.lqb[data-fallback][data-material=clear]{background:rgb(255 255 255 / .5);backdrop-filter:blur(10px) saturate(1.5);box-shadow:inset 0 0 0 1px rgb(255 255 255 / .4),0 6px 18px -6px rgb(0 0 0 / .22)}
:root.dark .lqb[data-fallback][data-material=clear]{background:rgb(255 255 255 / .1)}
.lqb[data-fallback][data-material=tinted]{background:var(--lqb-tint-col);box-shadow:inset 0 1px 1px rgb(255 255 255 / .45),0 6px 18px -6px rgb(0 0 0 / .3)}
.lqb-glass{position:absolute;z-index:-1;pointer-events:none;max-width:none}
.lqb-measure{position:absolute;visibility:hidden;white-space:pre;pointer-events:none}
.lqb-content{position:relative;display:inline-flex;align-items:center;gap:calc(var(--lqb-h) * .2);white-space:nowrap;will-change:transform}
.lqb[data-material=tinted] .lqb-content,.lqb[data-material=tinted] .lqb-label{text-shadow:0 1px 1.5px rgb(0 0 0 / .16)}
.lqb-inline-icon{display:inline-grid;place-items:center;width:calc(var(--lqb-h) * .4);height:calc(var(--lqb-h) * .4);flex:none}
.lqb-inline-icon>svg{width:100%;height:100%}
.lqb-label{position:relative;padding-left:var(--lqb-pad);white-space:pre;will-change:transform}
.lqb-letters>span{display:inline-block;animation:lqb-letter .38s cubic-bezier(.2,.8,.2,1) both}
@keyframes lqb-letter{from{opacity:0;filter:blur(6px);transform:translateY(.24em)}}
.lqb-drop{position:absolute;left:0;top:0;width:var(--lqb-h);height:var(--lqb-h);display:grid;place-items:center;will-change:transform}
.lqb-icon{grid-area:1/1;display:grid;place-items:center;width:42%;height:42%;opacity:0;transform:scale(.6);filter:blur(3px);transition:opacity .25s,transform .35s cubic-bezier(.3,1.5,.5,1),filter .25s}
.lqb-icon>svg{width:100%;height:100%}
.lqb-icon[data-on=true]{opacity:1;transform:none;filter:none}
.lqb-spin[data-on=true]{animation:lqb-spin .8s linear infinite}
@keyframes lqb-spin{to{rotate:360deg}}
.lqb-check path{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .45s cubic-bezier(.3,.7,.2,1) .08s}
.lqb-check[data-on=true] path{stroke-dashoffset:0}
.lqb .sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (prefers-reduced-motion:reduce){.lqb-letters>span{animation:lqb-fade .15s ease both}.lqb-spin[data-on=true]{animation:lqb-breathe 1.4s ease-in-out infinite}.lqb-icon,.lqb-check path{transition:opacity .15s}}
@keyframes lqb-fade{from{opacity:0}}
@keyframes lqb-breathe{50%{opacity:.45}}
}
`;
