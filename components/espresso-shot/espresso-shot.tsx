"use client";

import { useState, type PointerEvent } from "react";

export type EspressoShotProps = {
  /** Seconds pulled so far. Bars light up as it grows. */
  elapsed?: number;
  /** Target shot time. Bars up to it show as the grey zone still to come. */
  target?: number;
  /** Pre-infusion seconds at the start, drawn dimmer. */
  preinfusion?: number;
  /** Where the scale ends, in seconds. */
  max?: number;
  /** Labels along the scale, in seconds. */
  marks?: number[];
  /** Drink name, bottom left. */
  label?: string;
  /** While running, the stop button glows and the leading bar warms up. Stopped, the button shows play. */
  running?: boolean;
  /** Called by the button while running. */
  onStop?: () => void;
  /** Called by the button while stopped. */
  onStart?: () => void;
};

const BARS = 24;

/** Changed characters roll in with a short blur, like a live activity updating. */
function Roll({ text }: { text: string }) {
  return (
    <span aria-label={text}>
      {Array.from(text).map((char, i) => (
        <span key={`${i}-${char}`} className="es-roll-c" aria-hidden>
          {char}
        </span>
      ))}
    </span>
  );
}

export function EspressoShot({
  elapsed = 18,
  target = 25,
  preinfusion = 3,
  max = 30,
  marks = [0, 10, 20],
  label = "Espresso",
  running = true,
  onStop,
  onStart,
}: EspressoShotProps) {
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const press = (event: PointerEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const id = performance.now();
    // Keyboard presses have no position; the ripple starts from the middle then.
    const x = event.clientX ? event.clientX - box.left : box.width / 2;
    const y = event.clientY ? event.clientY - box.top : box.height / 2;
    setRipples((list) => [...list.slice(-2), { id, x, y }]);
  };
  const step = max / BARS;
  const place = (seconds: number) => `${((seconds / step + 0.5) / BARS) * 100}%`;

  return (
    <article className="es" data-running={running}>
      <div className="es-scale" aria-hidden>
        {marks.map((mark) => (
          <span
            key={mark}
            style={{ left: place(mark) }}
            data-state={mark <= preinfusion ? "early" : mark <= elapsed ? "done" : "ahead"}
          >
            {mark}
          </span>
        ))}
      </div>
      <div className="es-bars" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(elapsed)}>
        {Array.from({ length: BARS }, (_, i) => {
          const start = i * step;
          const state =
            start >= elapsed
              ? start < target
                ? "ahead"
                : "beyond"
              : start < preinfusion
                ? "early"
                : start + step > elapsed
                  ? "lead"
                  : "done";
          // Bars fade out towards both ends of the scale, like the reference.
          const edge = Math.min(1, (BARS - 1 - i) / 3 + 0.25, i / 3 + 0.55);
          // The leading bar warms from white to orange as its second goes by. It starts at the colour of
          // the bars still to come and ends at the colour of the poured ones, so handing over to the
          // next bar never shows a jump.
          const fill = state === "lead" ? Math.min(1, Math.max(0, (elapsed - start) / step)) : 1;
          return (
            <span
              key={i}
              className="es-bar"
              data-state={state}
              style={{
                opacity: edge,
                ["--f" as string]: `${(fill * 100).toFixed(1)}%`,
                // A soft glow that swells mid-bar and is gone at both ends, like the colours either side.
                ["--g" as string]: Math.sin(fill * Math.PI).toFixed(3),
              }}
            />
          );
        })}
      </div>
      <div className="es-row">
        <span className="es-label">{label}</span>
        <button
          type="button"
          className="es-stop"
          onPointerDown={press}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") press(event as unknown as PointerEvent<HTMLButtonElement>);
          }}
          onClick={running ? onStop : onStart}
          aria-label={running ? `Stop ${label}` : `Start ${label}`}
          aria-pressed={!running}
        >
          {ripples.map((r) => (
            <span
              key={r.id}
              className="es-ripple"
              style={{ left: r.x, top: r.y }}
              onAnimationEnd={() => setRipples((list) => list.filter((item) => item.id !== r.id))}
            />
          ))}
          <span className="es-glyph" data-on={running}>
            <span className="es-square" />
          </span>
          <span className="es-glyph" data-on={!running}>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
              <path d="M5 3.4v9.2c0 .5.55.8.97.53l7.1-4.6a.63.63 0 0 0 0-1.06l-7.1-4.6A.63.63 0 0 0 5 3.4Z" fill="currentColor" />
            </svg>
          </span>
        </button>
        <span className="es-time">
          <Roll text={`${Math.floor(elapsed)}s`} />
        </span>
      </div>
      <style href="espresso-shot" precedence="default">{`
        .es {
          width: 320px;
          box-sizing: border-box;
          padding: 14px 20px 16px;
          border-radius: 34px;
          background: #000;
          color: #f6a35f;
          font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, system-ui, sans-serif;
          font-variant-numeric: tabular-nums;
          -webkit-font-smoothing: antialiased;
          box-shadow: 0 18px 40px -18px rgba(0, 0, 0, 0.7);
        }
        .es-scale { position: relative; height: 14px; font-size: 11px; font-weight: 500; }
        .es-scale span { position: absolute; top: 0; transform: translateX(-50%); transition: color 0.5s ease; }
        .es-scale [data-state="early"] { color: #5f5f63; }
        .es-scale [data-state="done"] { color: #ececef; }
        .es-scale [data-state="ahead"] { color: #a7a7ac; }
        .es-bars { display: flex; justify-content: space-between; height: 30px; margin-top: 4px; }
        .es-bar {
          width: 6.5px; border-radius: 3px;
          transition: background-color 0.25s linear, box-shadow 0.25s linear, opacity 0.35s ease;
        }
        .es-bar[data-state="early"] { background: #a8582a; }
        .es-bar[data-state="done"] { background: #ffa04a; }
        .es-bar[data-state="lead"] {
          background: color-mix(in oklab, #ffa04a var(--f), #e6e6ea);
          box-shadow: 0 0 calc(var(--g) * 9px) 0 color-mix(in oklab, #ffa04a calc(var(--g) * 55%), transparent);
        }
        .es-bar[data-state="ahead"] { background: #e6e6ea; }
        .es-bar[data-state="beyond"] { background: #3a3a3e; }
        .es-row { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; margin-top: 10px; }
        .es-label { font-size: 16px; font-weight: 600; letter-spacing: -0.01em; color: #f39a55; }
        .es-stop {
          display: grid; place-items: center; width: 38px; height: 38px; padding: 0; border: 0; border-radius: 999px; cursor: pointer;
          background: radial-gradient(circle, #f08a3c 0 58%, #c9601f 60% 100%);
          box-shadow: 0 0 14px rgba(255, 128, 40, 0.5);
          transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.4s ease;
        }
        .es-stop { position: relative; overflow: hidden; color: #ffb070; }
        .es-glyph {
          grid-area: 1 / 1; display: grid; place-items: center;
          transition: opacity 0.25s ease, transform 0.4s cubic-bezier(0.22, 1, 0.36, 1), filter 0.25s ease;
        }
        .es-glyph[data-on="false"] { opacity: 0; transform: scale(0.5) rotate(-30deg); filter: blur(2px); }
        .es-square { width: 13px; height: 13px; border-radius: 3.5px; background: #ffb070; }
        .es-glyph svg { margin-left: 2px; }
        /* A light ripple from where the button was pressed. */
        .es-ripple {
          position: absolute; width: 76px; height: 76px; margin: -38px 0 0 -38px; border-radius: 999px; pointer-events: none;
          background: radial-gradient(circle, rgba(255, 236, 214, 0.4) 0%, rgba(255, 236, 214, 0.16) 45%, transparent 70%);
          animation: es-ripple 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .es-stop:active { transform: scale(0.94); }
        .es[data-running="true"] .es-stop { animation: es-glow 1.8s ease-in-out infinite; }
        .es[data-running="false"] .es-stop { box-shadow: 0 0 0 rgba(255, 128, 40, 0); filter: saturate(0.75) brightness(0.9); }
        .es-time { justify-self: end; font-size: 31px; font-weight: 400; letter-spacing: -0.02em; line-height: 1; color: #f6a35f; }
        .es-roll-c { display: inline-block; white-space: pre; animation: es-roll 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; }
        @keyframes es-roll { from { opacity: 0; transform: translateY(35%); filter: blur(2.5px); } }
        @keyframes es-ripple { from { transform: scale(0.15); opacity: 1; } to { transform: scale(1); opacity: 0; } }
        @keyframes es-glow { 50% { box-shadow: 0 0 22px rgba(255, 128, 40, 0.75); } }
        @media (prefers-reduced-motion: reduce) {
          .es-bar, .es-stop, .es-roll-c { animation: none !important; transition: none; }
          .es-ripple { display: none; }
        }
      `}</style>
    </article>
  );
}
