"use client";

export type OrderPickupProps = {
  /** Status line, top left. */
  status?: string;
  /** Arrival time, top right. */
  eta?: string;
  /** Where the driver is between the store and your door, 0 to 1. The car glides on change. */
  progress?: number;
  /** Driver name. */
  driver?: string;
  /** Driver photo URL. Without one, a soft placeholder shows. */
  avatar?: string;
  /** Track colour. Text and the done part of the track are lighter tints of it. */
  accent?: string;
  onCall?: () => void;
  onMessage?: () => void;
};

/** Changed characters roll in with a short blur, like a live activity updating. */
function Roll({ text }: { text: string }) {
  return (
    <span aria-label={text}>
      {Array.from(text).map((char, i) => (
        <span key={`${i}-${char}`} className="op-roll-c" aria-hidden>
          {char}
        </span>
      ))}
    </span>
  );
}

const ICON = {
  store: "M8 2.5 13 5.2v5.6L8 13.5 3 10.8V5.2L8 2.5Zm0 1.6L5 5.7l3 1.6 3-1.6-3-1.6Zm-3.6 2.8v3.1L7.3 11.6V8.5L4.4 6.9Zm7.2 0L8.7 8.5v3.1l2.9-1.6V6.9Z",
  car: "M4.3 5.3A1.6 1.6 0 0 1 5.8 4.2h4.4a1.6 1.6 0 0 1 1.5 1.1l.9 2.4c.8.3 1.4 1 1.4 2v1.8c0 .4-.3.7-.7.7h-.6v.8a.9.9 0 0 1-1.8 0v-.8H5.1v.8a.9.9 0 0 1-1.8 0v-.8h-.6a.7.7 0 0 1-.7-.7V9.7c0-.9.6-1.7 1.4-2l.9-2.4Zm1.5.4-.6 1.8h5.6l-.6-1.8a.3.3 0 0 0-.3-.2H6.1a.3.3 0 0 0-.3.2ZM4.6 9a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6Zm6.8 0a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6Z",
  home: "M7.4 2.3a.9.9 0 0 1 1.2 0l5 4.4c.6.5.2 1.4-.6 1.4h-.6v4.4c0 .5-.4.9-.9.9h-2v-3.2H6.5v3.2h-2a.9.9 0 0 1-.9-.9V8.1H3c-.8 0-1.2-.9-.6-1.4l5-4.4Z",
  phone: "M4.4 1.8c.5-.2 1 0 1.3.4l1.1 1.9c.3.5.2 1.1-.2 1.5l-.8.7c.7 1.4 1.8 2.6 3.2 3.3l.7-.8c.4-.4 1-.5 1.5-.2l1.9 1.1c.4.3.6.8.4 1.3l-.4 1.1c-.3.8-1.1 1.3-2 1.1C6.7 13.4 2.6 9.3 1.8 5c-.2-.9.3-1.7 1.1-2l1.5-1.2Z",
  message: "M8 2.2c3.4 0 6 2.2 6 5s-2.6 5-6 5c-.6 0-1.2-.1-1.8-.2L3.4 13.3c-.4.2-.8-.2-.7-.6l.5-2C2.5 9.8 2 8.6 2 7.2c0-2.8 2.6-5 6-5Z",
};

function Icon({ d, size = 12 }: { d: string; size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden>
      <path d={d} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

export function OrderPickup({
  status = "Picking up order",
  eta = "5:50",
  progress = 0.47,
  driver = "Dave",
  avatar,
  accent = "#8B5CF0",
  onCall,
  onMessage,
}: OrderPickupProps) {
  const p = Math.min(1, Math.max(0, progress));

  return (
    <article className="op" style={{ ["--op-accent" as string]: accent, ["--op-p" as string]: p }}>
      <div className="op-head">
        <span>
          <Roll text={status} />
        </span>
        <span>
          ETA <Roll text={eta} />
        </span>
      </div>
      <div className="op-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)}>
        <span className="op-rail" />
        <span className="op-done" />
        <span className="op-node op-start" data-reached="true">
          <Icon d={ICON.store} size={11} />
        </span>
        <span className="op-node op-end" data-reached={p >= 0.999}>
          <Icon d={ICON.home} size={11} />
        </span>
        <span className="op-car">
          <Icon d={ICON.car} size={14} />
        </span>
      </div>
      <div className="op-foot">
        <span className="op-driver">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element -- a plain img keeps the widget framework-free
            <img className="op-avatar" src={avatar} alt="" />
          ) : (
            <span className="op-avatar op-avatar-blank" aria-hidden />
          )}
          {driver}
        </span>
        <span className="op-actions">
          <button type="button" className="op-button" onClick={onCall} aria-label={`Call ${driver}`}>
            <Icon d={ICON.phone} size={14} />
          </button>
          <button type="button" className="op-button" onClick={onMessage} aria-label={`Message ${driver}`}>
            <Icon d={ICON.message} size={15} />
          </button>
        </span>
      </div>
      <style href="order-pickup" precedence="default">{`
        .op {
          width: 320px;
          box-sizing: border-box;
          padding: 18px 18px 16px;
          border-radius: 34px;
          background: #000;
          color: #fff;
          font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, system-ui, sans-serif;
          font-variant-numeric: tabular-nums;
          -webkit-font-smoothing: antialiased;
          box-shadow: 0 18px 40px -18px rgba(0, 0, 0, 0.7);
        }
        .op-head {
          display: flex; justify-content: space-between; padding: 0 6px;
          font-size: 14px; font-weight: 600; letter-spacing: -0.01em;
          color: color-mix(in oklab, var(--op-accent) 55%, #fff);
        }
        /* A thin rail between two stop badges. The done part is the accent, lit towards the car. */
        /* Progress is a registered number, so the rail and car glide together when it changes. */
        @property --op-p { syntax: "<number>"; inherits: true; initial-value: 0; }
        .op { transition: --op-p 0.9s cubic-bezier(0.22, 1, 0.36, 1); }
        .op-track { position: relative; height: 28px; margin: 10px 0 12px; }
        .op-rail, .op-done {
          position: absolute; top: 50%; height: 6px; margin-top: -3px; border-radius: 999px; left: 14px;
        }
        .op-rail { right: 14px; background: color-mix(in oklab, var(--op-accent) 26%, #111); }
        .op-done {
          width: calc(var(--op-p) * (100% - 28px));
          background: linear-gradient(90deg, color-mix(in oklab, var(--op-accent) 70%, #000), var(--op-accent) 70%, color-mix(in oklab, var(--op-accent) 55%, #fff));
        }
        .op-node {
          position: absolute; top: 50%; display: grid; place-items: center;
          width: 22px; height: 22px; margin: -11px 0 0 -11px; border-radius: 999px;
          color: color-mix(in oklab, var(--op-accent) 55%, #fff);
          background: color-mix(in oklab, var(--op-accent) 22%, #0a0a0a);
          box-shadow: inset 0 0 0 1.5px color-mix(in oklab, var(--op-accent) 45%, #000);
          transition: background-color 0.4s ease, color 0.4s ease, box-shadow 0.4s ease;
        }
        .op-node[data-reached="true"] { color: #fff; background: var(--op-accent); box-shadow: none; }
        .op-start { left: 14px; }
        .op-end { left: calc(100% - 14px); }
        /* The car: a light badge riding the rail, with a soft accent glow under it rather than a halo. */
        .op-car {
          position: absolute; top: 50%; left: calc(14px + var(--op-p) * (100% - 28px)); z-index: 1;
          display: grid; place-items: center; width: 34px; height: 24px; margin: -12px 0 0 -17px; border-radius: 999px;
          color: color-mix(in oklab, var(--op-accent) 85%, #000);
          background: linear-gradient(#fff, color-mix(in oklab, var(--op-accent) 12%, #fff));
          box-shadow: 0 0 0 2.5px #000, 0 6px 14px -4px color-mix(in oklab, var(--op-accent) 85%, transparent);
        }
        .op-car svg { animation: op-bob 1.4s ease-in-out infinite; }
        .op-foot { display: flex; align-items: center; justify-content: space-between; padding-left: 4px; }
        .op-driver { display: flex; align-items: center; gap: 12px; font-size: 16px; font-weight: 600; letter-spacing: -0.01em; }
        .op-avatar { width: 30px; height: 30px; border-radius: 999px; object-fit: cover; }
        .op-avatar-blank {
          display: block;
          background: radial-gradient(circle at 50% 42%, #cbb8a4 0 32%, #b49c86 33% 48%, #e8d9c8 49%);
          box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.2);
        }
        .op-actions { display: flex; gap: 10px; }
        .op-button {
          display: grid; place-items: center; width: 56px; height: 32px; border: 0; border-radius: 999px;
          background: rgba(255, 255, 255, 0.2); color: #fff; cursor: pointer;
          transition: background-color 0.2s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .op-button:hover { background: rgba(255, 255, 255, 0.28); }
        .op-button:active { transform: scale(0.92); }
        .op-roll-c { display: inline-block; white-space: pre; animation: op-roll 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; }
        @keyframes op-roll { from { opacity: 0; transform: translateY(35%); filter: blur(2.5px); } }
        @keyframes op-bob { 50% { transform: translateY(-1px); } }
        @media (prefers-reduced-motion: reduce) {
          .op { transition: none; }
          .op-car svg, .op-roll-c { animation: none; }
        }
      `}</style>
    </article>
  );
}
