"use client";

export type SunTimelineProps = {
  /** Current time. */
  now?: Date;
  /** Today's sunset. */
  sunset?: Date;
  /** End of dusk, when the sky is dark. */
  dusk?: Date;
  /** Minutes of daylight the first pill covers. The sun walks across it as sunset gets closer. */
  window?: number;
  /** Column titles, left to right. */
  labels?: [string, string, string];
};

function at(hours: number, minutes: number) {
  const d = new Date(2025, 5, 9);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

function clock(d: Date, suffix: boolean) {
  const h = d.getHours() % 12 || 12;
  const m = String(d.getMinutes()).padStart(2, "0");
  return suffix ? `${h}:${m} ${d.getHours() < 12 ? "AM" : "PM"}` : `${h}:${m}`;
}

function until(from: Date, to: Date) {
  // Counted from the minute shown on the clock, so the clock and the countdown change together.
  const minutes = Math.round((to.getTime() - Math.floor(from.getTime() / 60000) * 60000) / 60000);
  if (minutes <= 0) return clock(to, false);
  const h = Math.floor(minutes / 60);
  return h > 0 ? `in ${h}h ${minutes % 60}m` : `in ${minutes}m`;
}

/** Changed characters roll in with a short blur, like a live activity updating. */
function Roll({ text }: { text: string }) {
  return (
    <span aria-label={text}>
      {Array.from(text).map((char, i) => (
        <span key={`${i}-${char}`} className="st-roll-c" aria-hidden>
          {char}
        </span>
      ))}
    </span>
  );
}

export function SunTimeline({
  now = at(17, 50),
  sunset = at(18, 47),
  dusk = at(20, 12),
  window = 75,
  labels = ["Now", "Sunset", "Dusk"],
}: SunTimelineProps) {
  const left = (sunset.getTime() - now.getTime()) / 60000;
  // 0 when sunset is a full window away, 1 at sunset.
  const sun = Math.min(1, Math.max(0, 1 - left / Math.max(1, window)));

  return (
    <article className="st" style={{ ["--st-sun" as string]: sun }}>
      <div className="st-grid st-top">
        <span className="st-now">{labels[0]}</span>
        <span>{labels[1]}</span>
        <span>{labels[2]}</span>
      </div>
      <div className="st-grid st-pills" aria-hidden>
        <span className="st-pill st-day">
          <span className="st-sun" />
        </span>
        <span className="st-pill st-gold" />
        <span className="st-pill st-dusk">
          <i style={{ left: "70%", top: "26%" }} />
          <i style={{ left: "84%", top: "38%" }} />
          <i style={{ left: "67%", top: "60%" }} />
          <i style={{ left: "79%", top: "75%" }} />
        </span>
      </div>
      <div className="st-grid st-bottom">
        <span className="st-now">
          <Roll text={clock(now, true)} />
        </span>
        <span>
          <Roll text={until(now, sunset)} />
        </span>
        <span>
          <Roll text={clock(dusk, false)} />
        </span>
      </div>
      <style href="sun-timeline" precedence="default">{`
        .st {
          width: 320px;
          box-sizing: border-box;
          padding: 18px 20px 17px;
          border-radius: 36px;
          background: #000;
          color: #8e8e93;
          font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, system-ui, sans-serif;
          font-variant-numeric: tabular-nums;
          -webkit-font-smoothing: antialiased;
          box-shadow: 0 18px 40px -18px rgba(0, 0, 0, 0.7);
        }
        .st-grid { display: grid; grid-template-columns: 95fr 45fr 75fr; gap: 5px; }
        .st-top, .st-bottom { font-size: 13px; line-height: 16px; }
        .st-top > span, .st-bottom > span { text-align: center; white-space: nowrap; }
        .st-top > .st-now, .st-bottom > .st-now { text-align: left; padding-left: 12px; color: #fff; font-weight: 600; }
        .st-pills { margin: 8px 0 9px; height: 36px; }
        .st-pill { position: relative; overflow: hidden; border-radius: 999px; }
        .st-day {
          background: linear-gradient(90deg, #4B9BF3 0%, #86B3F1 35%, #D9C6D6 70%, #F5CC98 100%);
          background-size: 140% 100%;
          animation: st-drift 9s ease-in-out infinite alternate;
        }
        .st-gold { background: linear-gradient(90deg, #F9C07D, #F59B6C); }
        .st-dusk {
          background: linear-gradient(90deg, #F2707C 0%, #C65B8E 30%, #6E4DB8 68%, #3A3AA6 100%);
        }
        .st-dusk i {
          position: absolute; width: 3px; height: 3px; border-radius: 999px; background: #fff;
          animation: st-twinkle 2.6s ease-in-out infinite;
        }
        .st-dusk i:nth-child(2) { animation-delay: -0.7s; }
        .st-dusk i:nth-child(3) { animation-delay: -1.4s; }
        .st-dusk i:nth-child(4) { animation-delay: -2s; }
        /* The sun walks from the left end towards sunset, kept inside the pill's rounded ends. */
        .st-sun {
          position: absolute; top: 50%; left: calc(18px + var(--st-sun) * (100% - 36px));
          width: 22px; height: 22px; margin: -11px 0 0 -11px; border-radius: 999px;
          background: radial-gradient(circle, #fff 55%, rgba(255, 255, 255, 0.85) 70%, rgba(255, 255, 255, 0) 100%);
          box-shadow: 0 0 10px 2px rgba(255, 255, 255, 0.75), 0 0 22px 6px rgba(255, 244, 220, 0.35);
          transition: left 1s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .st-roll-c { display: inline-block; white-space: pre; animation: st-roll 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; }
        @keyframes st-roll { from { opacity: 0; transform: translateY(35%); filter: blur(2.5px); } }
        @keyframes st-drift { from { background-position: 0% 0; } to { background-position: 100% 0; } }
        @keyframes st-twinkle { 50% { opacity: 0.35; transform: scale(0.7); } }
        @media (prefers-reduced-motion: reduce) {
          .st-sun { transition: none; }
          .st-day, .st-dusk i, .st-roll-c { animation: none; }
        }
      `}</style>
    </article>
  );
}
