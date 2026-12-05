"use client";

export type FlightEnd = {
  /** City name shown above the code. */
  city: string;
  /** Airport code, e.g. SFO. */
  code: string;
  /** Local time shown under the code, e.g. 9:59 PM. */
  time: string;
};

export type FlightBoardProps = {
  from?: FlightEnd;
  to?: FlightEnd;
  /** How far along the flight is, 0 to 1. The plane glides to the new spot when it changes. */
  progress?: number;
  /** Minutes until arrival. Builds the status line when `status` is not given. */
  minutesLeft?: number;
  /** Status text in the middle. Overrides the line built from `minutesLeft`. */
  status?: string;
  /** Track and status colour. */
  accent?: string;
};

function arrivesIn(minutes: number) {
  if (minutes <= 0) return "Landed";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return `Arrives in ${h > 0 ? `${h}h ${m}m` : `${m}m`}`;
}

/** Changed characters roll in with a short blur, like a live activity updating. */
function Roll({ text }: { text: string }) {
  return (
    <span className="fb-roll" aria-label={text}>
      {Array.from(text).map((char, i) => (
        <span key={`${i}-${char}`} className="fb-roll-c" aria-hidden>
          {char}
        </span>
      ))}
    </span>
  );
}

export function FlightBoard({
  from = { city: "San Francisco", code: "SFO", time: "9:59 PM" },
  to = { city: "Edmonton", code: "YEG", time: "12:59 AM" },
  progress = 0.92,
  minutesLeft = 20,
  status,
  accent = "#5FE3E8",
}: FlightBoardProps) {
  const p = Math.min(1, Math.max(0, progress));
  const line = status ?? arrivesIn(minutesLeft);

  return (
    <article className="fb" style={{ ["--fb-accent" as string]: accent, ["--fb-p" as string]: p }}>
      <div className="fb-row fb-cities">
        <span>{from.city}</span>
        <span>{to.city}</span>
      </div>
      <div className="fb-row fb-codes">
        <span>{from.code}</span>
        <span className="fb-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)}>
          <span className="fb-rest" />
          <span className="fb-fill" />
          <span className="fb-plane" aria-hidden>
            <svg viewBox="0 0 24 24">
              <path
                transform="rotate(90 12 12)"
                d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"
                fill="currentColor"
              />
            </svg>
          </span>
        </span>
        <span>{to.code}</span>
      </div>
      <div className="fb-row fb-times">
        <span>{from.time}</span>
        <span className="fb-status">
          <Roll text={line} />
        </span>
        <span>{to.time}</span>
      </div>
      <style href="flight-board" precedence="default">{`
        .fb {
          width: 320px;
          box-sizing: border-box;
          padding: 17px 22px 16px;
          border-radius: 34px;
          background: #000;
          color: #fff;
          font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, system-ui, sans-serif;
          font-variant-numeric: tabular-nums;
          -webkit-font-smoothing: antialiased;
          box-shadow: 0 18px 40px -18px rgba(0, 0, 0, 0.7);
        }
        .fb-row { display: flex; align-items: center; justify-content: space-between; }
        .fb-cities { font-size: 14px; font-weight: 600; letter-spacing: -0.01em; color: #f2f2f4; }
        .fb-codes { margin-top: 1px; gap: 10px; font-size: 29px; font-weight: 500; letter-spacing: -0.02em; line-height: 1.15; }
        .fb-track { position: relative; flex: 1; height: 11px; }
        .fb-rest {
          position: absolute; inset: 0; border-radius: 999px;
          background: linear-gradient(90deg, transparent, color-mix(in oklab, var(--fb-accent) 22%, transparent));
          opacity: 0.6;
        }
        .fb-fill {
          position: absolute; inset: 0 auto 0 0; border-radius: 999px;
          width: calc(var(--fb-p) * 100%);
          background:
            linear-gradient(100deg, transparent 30%, rgba(255, 255, 255, 0.55) 45%, transparent 60%) no-repeat,
            linear-gradient(90deg, color-mix(in oklab, var(--fb-accent) 80%, #0aa) 0%, var(--fb-accent) 70%, color-mix(in oklab, var(--fb-accent) 60%, #fff) 100%);
          background-size: 220% 100%, 100% 100%;
          box-shadow: 0 0 12px color-mix(in oklab, var(--fb-accent) 45%, transparent);
          transition: width 1.1s cubic-bezier(0.22, 1, 0.36, 1);
          animation: fb-sheen 2.8s ease-in-out infinite;
        }
        .fb-plane {
          position: absolute; top: 50%; left: calc(var(--fb-p) * 100%);
          width: 22px; height: 22px; margin: -11px 0 0 -14px;
          color: #fff; filter: drop-shadow(0 0 6px rgba(255, 255, 255, 0.55));
          transition: left 1.1s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .fb-plane svg { display: block; width: 100%; height: 100%; }
        .fb-times { margin-top: 3px; gap: 8px; font-size: 14px; font-weight: 600; color: #f2f2f4; }
        .fb-status { flex: 1; text-align: center; font-weight: 500; color: var(--fb-accent); overflow: hidden; white-space: nowrap; }
        .fb-roll-c { display: inline-block; white-space: pre; animation: fb-roll 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; }
        @keyframes fb-roll { from { opacity: 0; transform: translateY(35%); filter: blur(2.5px); } }
        @keyframes fb-sheen { 0% { background-position: 160% 0, 0 0; } 100% { background-position: -60% 0, 0 0; } }
        @media (prefers-reduced-motion: reduce) {
          .fb-fill, .fb-plane { transition: none; }
          .fb-fill, .fb-roll-c { animation: none; }
        }
      `}</style>
    </article>
  );
}
