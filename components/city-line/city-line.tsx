"use client";

export type CityLineProps = {
  /** Stops in order. The first and last sit at the ends; the rest are spaced evenly between. */
  stops?: string[];
  /** Where the train is, as a stop index. Fractions sit between stops. */
  position?: number;
  /** Line colours: start, middle, end. */
  colors?: [string, string, string];
};

/** Inset of the first and last stop from the track ends, in px, so their dots sit inside the caps. */
const INSET = 7;

export function CityLine({
  stops = ["Harajuku", "Shibuya", "Ebisu"],
  position = 1,
  colors = ["#D7F171", "#5FCB7A", "#239A79"],
}: CityLineProps) {
  const last = Math.max(1, stops.length - 1);
  const pos = Math.min(last, Math.max(0, position));
  const p = pos / last;
  const [start, middle, end] = colors;
  const place = (k: number) => `calc(${INSET}px + ${k} * (100% - ${INSET * 2}px))`;
  // The colour of the line under the train, for its glow.
  const under = p < 0.5 ? `color-mix(in oklab, ${start} ${(1 - p * 2) * 100}%, ${middle})` : `color-mix(in oklab, ${middle} ${(2 - p * 2) * 100}%, ${end})`;

  return (
    <article
      className="cl"
      style={{
        ["--cl-p" as string]: p,
        ["--cl-a" as string]: start,
        ["--cl-b" as string]: middle,
        ["--cl-c" as string]: end,
        ["--cl-under" as string]: under,
      }}
    >
      <div
        className="cl-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={Math.round(pos * 10) / 10}
        aria-valuetext={stops[Math.round(pos)]}
      >
        {/* The whole line, dimmed; the ridden part, at full colour, is a clipped copy on top. */}
        <span className="cl-line cl-ahead" />
        <span className="cl-line cl-ridden" />
        {stops.map((stop, i) => (
          <span
            key={stop}
            className="cl-stop"
            data-passed={i <= pos + 0.001}
            style={{ left: place(i / last) }}
          />
        ))}
        <span className="cl-train">
          <span className="cl-ping" />
        </span>
      </div>
      <div className="cl-labels">
        {stops.map((stop, i) => {
          const near = Math.max(0, 1 - Math.abs(i - pos) * 1.6);
          const edge = i === 0 ? "start" : i === last ? "end" : "mid";
          return (
            <span
              key={stop}
              className="cl-label"
              data-passed={i < pos - 0.25}
              data-edge={edge}
              style={{ left: `${(i / last) * 100}%`, ["--near" as string]: near }}
            >
              {stop}
            </span>
          );
        })}
      </div>
      <style href="city-line" precedence="default">{`
        .cl {
          width: 320px;
          box-sizing: border-box;
          padding: 22px 26px 18px;
          border-radius: 40px;
          background: #000;
          font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, system-ui, sans-serif;
          -webkit-font-smoothing: antialiased;
          box-shadow: 0 18px 40px -18px rgba(0, 0, 0, 0.7);
        }
        /* Position is a registered number, so the train, the lit line, and the glow glide together. */
        @property --cl-p { syntax: "<number>"; inherits: true; initial-value: 0; }
        .cl { transition: --cl-p 0.9s cubic-bezier(0.22, 1, 0.36, 1); }
        .cl-track { position: relative; height: 14px; }
        .cl-line {
          position: absolute; left: 0; right: 0; top: 3px; height: 8px; border-radius: 999px;
          background: linear-gradient(90deg, var(--cl-a), var(--cl-b) 55%, var(--cl-c));
        }
        .cl-ahead { opacity: 0.28; }
        .cl-ridden {
          clip-path: inset(0 calc(100% - ${INSET}px - var(--cl-p) * (100% - ${INSET * 2}px)) 0 0 round 999px);
          box-shadow: 0 0 14px -2px color-mix(in oklab, var(--cl-under) 55%, transparent);
        }
        /* Stops: solid notches once passed, open rings ahead. */
        .cl-stop {
          position: absolute; top: 50%; width: 6px; height: 6px; margin: -3px 0 0 -3px; border-radius: 999px;
          box-sizing: border-box; border: 1.5px solid color-mix(in oklab, var(--cl-c) 55%, #000);
          background: #000;
          transition: background-color 0.4s ease, border-color 0.4s ease;
        }
        .cl-stop[data-passed="true"] { border-color: rgba(0, 0, 0, 0.55); background: rgba(0, 0, 0, 0.55); }
        /* The train: a small white capsule lit in the colour of the line under it, with a slow ping. */
        .cl-train {
          position: absolute; top: 50%; left: calc(${INSET}px + var(--cl-p) * (100% - ${INSET * 2}px)); width: 18px; height: 12px; margin: -6px 0 0 -9px; border-radius: 999px;
          background: #fff;
          box-shadow: 0 0 0 2.5px #000, 0 0 12px 1px color-mix(in oklab, var(--cl-under) 80%, transparent);
        }
        .cl-ping {
          position: absolute; inset: -2.5px; border-radius: inherit;
          border: 1.5px solid color-mix(in oklab, var(--cl-under) 85%, white);
          animation: cl-ping 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }
        .cl-labels { position: relative; height: 18px; margin-top: 10px; font-size: 14px; letter-spacing: -0.01em; }
        .cl-label {
          position: absolute; top: 0; white-space: nowrap; transform: translateX(-50%);
          font-weight: 600;
          /* Brightens and lifts as the train comes in; ahead stops wait in the line's end colour. */
          color: color-mix(in oklab, #fff calc(var(--near) * 100%), color-mix(in oklab, var(--cl-c) 70%, #fff));
          translate: 0 calc((1 - var(--near)) * 1px);
          opacity: calc(0.62 + var(--near) * 0.38);
        }
        .cl-label[data-passed="true"] { color: color-mix(in oklab, var(--cl-a) 75%, #fff); opacity: 0.7; }
        .cl-label[data-edge="start"] { transform: none; }
        .cl-label[data-edge="end"] { transform: translateX(-100%); }
        @keyframes cl-ping {
          0% { opacity: 0.9; transform: scale(1); }
          70%, 100% { opacity: 0; transform: scale(1.9, 2.3); }
        }
        @media (prefers-reduced-motion: reduce) {
          .cl { transition: none; }
          .cl-ping { animation: none; opacity: 0; }
        }
      `}</style>
    </article>
  );
}
