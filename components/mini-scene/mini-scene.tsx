"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type MiniSceneName = "play" | "copy" | "send" | "upload" | "search" | "toggle" | "notify" | "like";

export const MINI_SCENES: { name: MiniSceneName; label: string }[] = [
  { name: "copy", label: "Copy" },
  { name: "send", label: "Send" },
  { name: "upload", label: "Upload" },
  { name: "like", label: "Like" },
  { name: "search", label: "Search" },
  { name: "toggle", label: "Toggle" },
  { name: "notify", label: "Notify" },
  { name: "play", label: "Play" },
];

type MiniSceneProps = {
  /** Which scene plays. */
  scene?: MiniSceneName;
  /** Seconds per loop. Every part of a scene runs on this one clock. */
  duration?: number;
  /** Sky colours, top to bottom: light, haze, mid, deep. */
  colors?: [string, string, string, string];
  /** "auto" follows a dark or light class on <html>, then prefers-color-scheme. */
  theme?: "auto" | "light" | "dark";
  paused?: boolean;
  className?: string;
};

/**
 * A tiny looping UI scene on a sky: a prompt copied, a message sent, a file dropped, a post liked,
 * and more. Pure CSS keyframes on one shared clock; it scales to its parent through container units,
 * pauses off screen, and holds its finished frame under reduced motion.
 */
export function MiniScene({ scene = "copy", duration = 4.8, colors, theme = "auto", paused = false, className }: MiniSceneProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const vars: Record<string, string> = { "--t": `${duration}s` };
  if (colors) colors.forEach((color, i) => (vars[`--ms-s${i + 1}`] = color));

  return (
    <div
      ref={ref}
      className={`ms ${className ?? ""}`}
      data-theme={theme}
      data-scene={scene}
      data-paused={paused || !visible ? "" : undefined}
      style={vars as CSSProperties}
      aria-hidden
    >
      <style href="galley-mini-scene" precedence="default">
        {CSS}
      </style>
      <div className="ms-stage">{SCENES[scene]}</div>
    </div>
  );
}

function Cursor() {
  return (
    <svg className="ms-cursor" viewBox="0 0 16 16">
      <path d="M3 1.5v11.2l3-2.7 2 4.5 2-.9-2-4.4h4.1z" fill="#fff" stroke="#0b0b0c" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
}

const SCENES: Record<MiniSceneName, ReactNode> = {
  play: (
    <div className="ms-play">
      <div className="ms-card">
        <b />
        <i />
        <i />
      </div>
      <div className="ms-bar ms-glass">
        <svg viewBox="0 0 10 10">
          <path d="M2.5 1.5v7l6-3.5z" fill="currentColor" />
        </svg>
        <span>
          <i />
        </span>
      </div>
    </div>
  ),
  copy: (
    <div className="ms-copy">
      <div className="ms-sheet ms-glass">
        <i style={{ width: "86%" }} />
        <i style={{ width: "64%" }} />
        <i style={{ width: "78%" }} />
        <i style={{ width: "42%" }} />
      </div>
      <span className="ms-pill">
        <span className="ms-pill-a">Copy</span>
        <span className="ms-pill-b">Copied</span>
        <Cursor />
      </span>
    </div>
  ),
  send: (
    <div className="ms-send">
      <span className="ms-bubble">
        <i />
        <i />
      </span>
      <div className="ms-input ms-glass">
        <span className="ms-typed">
          <i />
          <i />
        </span>
        <span className="ms-go">
          <svg viewBox="0 0 12 12">
            <path d="M6 9.5V2.5M2.8 5.6 6 2.4l3.2 3.2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
    </div>
  ),
  upload: (
    <div className="ms-drop">
      <span className="ms-file">
        <i />
        <i />
        <Cursor />
      </span>
      <span className="ms-prog">
        <i />
      </span>
      <span className="ms-check">
        <svg viewBox="0 0 12 12">
          <path d="M3 6.2 5.1 8.2 9 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </div>
  ),
  search: (
    <div className="ms-search">
      <div className="ms-field ms-glass">
        <svg viewBox="0 0 12 12">
          <circle cx="5.2" cy="5.2" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="m7.8 7.8 2.6 2.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <span className="ms-q">
          <i />
          <b />
        </span>
      </div>
      <div className="ms-results">
        {[0, 1, 2].map((n) => (
          <span key={n} className="ms-glass" style={{ ["--n" as string]: n }}>
            <i />
            <i />
          </span>
        ))}
      </div>
    </div>
  ),
  toggle: (
    <div className="ms-tog ms-glass">
      <div className="ms-row">
        <span className="ms-label" style={{ ["--w" as string]: "52%" }} />
        <span className="ms-sw" data-on="" />
      </div>
      <div className="ms-row" data-live="">
        <span className="ms-label" style={{ ["--w" as string]: "64%" }} />
        <span className="ms-sw">
          <Cursor />
        </span>
      </div>
      <div className="ms-row">
        <span className="ms-label" style={{ ["--w" as string]: "40%" }} />
        <span className="ms-sw" />
      </div>
    </div>
  ),
  notify: (
    <div className="ms-notify">
      <div className="ms-app ms-glass">
        <div className="ms-app-top">
          <span className="ms-label" style={{ ["--w" as string]: "44%" }} />
          <span className="ms-bell">
            <svg viewBox="0 0 12 12">
              <path d="M3 8.4V5.6a3 3 0 0 1 6 0v2.8l.9 1H2.1zM5 10.4a1 1 0 0 0 2 0" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
            </svg>
            <b>1</b>
          </span>
        </div>
        <i style={{ width: "88%" }} />
        <i style={{ width: "70%" }} />
        <i style={{ width: "80%" }} />
      </div>
      <div className="ms-toast">
        <span />
        <span>
          <i />
          <i />
        </span>
      </div>
    </div>
  ),
  like: (
    <div className="ms-like ms-glass">
      <div className="ms-media" />
      <div className="ms-foot">
        <span className="ms-heart">
          <svg viewBox="0 0 16 16">
            <path d="M8 13.6S1.8 10 1.8 5.8A3.2 3.2 0 0 1 8 4.4a3.2 3.2 0 0 1 6.2 1.4C14.2 10 8 13.6 8 13.6z" strokeWidth="1.4" strokeLinejoin="round" />
          </svg>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <i key={a} style={{ ["--a" as string]: `${a}deg` }} />
          ))}
          <Cursor />
        </span>
        <span className="ms-count">
          <span>
            <b>23</b>
            <b>24</b>
          </span>
        </span>
        <span className="ms-label" style={{ ["--w" as string]: "38%", marginLeft: "auto" }} />
      </div>
    </div>
  ),
};

/* Sizes are in em on a 24em x 18em stage whose font size follows the container, so a scene keeps
   its proportions at any size. Every animation loops on --t; the tap lands at 41% in every scene. */
const CSS = `
.ms{--t:4.8s;--ms-s1:#8fd0fb;--ms-s2:#a7a6dc;--ms-s3:#5a86d8;--ms-s4:#1f55c6;position:relative;width:100%;height:100%;overflow:hidden;isolation:isolate;container-type:size;color:#fff;
background:radial-gradient(70% 60% at 14% 16%,color-mix(in oklab,var(--ms-s2) 70%,transparent),transparent 70%),linear-gradient(180deg,var(--ms-s1) 0%,var(--ms-s3) 58%,var(--ms-s4) 100%)}
.ms[data-theme=dark],:root.dark .ms[data-theme=auto]{--ms-s1:#34447f;--ms-s2:#6a5aa6;--ms-s3:#3553b4;--ms-s4:#1c3c9e}
@media (prefers-color-scheme:dark){:root:not(.light) .ms[data-theme=auto]{--ms-s1:#34447f;--ms-s2:#6a5aa6;--ms-s3:#3553b4;--ms-s4:#1c3c9e}}
.ms::before{content:"";position:absolute;inset:0;z-index:-1;opacity:.28;background-image:radial-gradient(circle,rgb(255 255 255/.9) 0,rgb(255 255 255/.9) .6px,transparent 1.1px);background-size:12px 12px;-webkit-mask-image:linear-gradient(transparent 10%,#000 90%);mask-image:linear-gradient(transparent 10%,#000 90%)}
.ms-stage{position:absolute;left:50%;top:50%;font-size:min(100cqw / 24,100cqh / 18,21px);width:24em;height:18em;margin:-9em 0 0 -12em;display:grid;place-items:center;animation:ms-in .5s cubic-bezier(.2,.8,.2,1) both}
@keyframes ms-in{from{opacity:0;filter:blur(.4em);transform:scale(.96)}}
.ms *{animation-duration:var(--t);animation-iteration-count:infinite;animation-fill-mode:both}
.ms-stage{animation-iteration-count:1;animation-duration:.5s}
.ms[data-paused] *{animation-play-state:paused!important}
.ms-glass{background:rgb(255 255 255/.14);box-shadow:inset 0 0 0 .1em rgb(255 255 255/.3),0 1.4em 3em -1.6em rgb(10 30 110/.5);-webkit-backdrop-filter:blur(.8em);backdrop-filter:blur(.8em);border-radius:1.2em}
.ms i,.ms b{display:block;font-style:normal}
.ms-label{display:block;flex:none;width:var(--w);height:.5em;border-radius:.3em;background:rgb(255 255 255/.6)}
.ms-cursor{position:absolute;right:-.9em;bottom:-1.1em;width:1.5em;height:1.5em;filter:drop-shadow(0 .2em .3em rgb(0 0 0/.25));animation-name:ms-tap;animation-timing-function:cubic-bezier(.5,0,.2,1);pointer-events:none}
@keyframes ms-tap{0%{transform:translate(3.4em,2.6em);opacity:0}12%{opacity:1}34%,38%{transform:none}41%{transform:scale(.82)}46%,68%{transform:none;opacity:1}88%,100%{transform:translate(3em,3em);opacity:0}}

/* play */
.ms-play{display:grid;justify-items:center;gap:1.2em}
.ms-card{display:grid;gap:.5em;width:9.2em;padding:.8em;border-radius:1.2em;background:radial-gradient(120% 90% at 50% 30%,#ffd2a1 0%,#ff9a6b 38%,#f37aa3 70%,#b99cf0 100%);box-shadow:0 1.4em 3em -1.2em rgb(10 30 110/.55);animation-name:ms-breathe;animation-timing-function:ease-in-out}
.ms-card b{height:4.6em;border-radius:.7em;background:rgb(255 255 255/.4)}
.ms-card i{height:.5em;border-radius:.3em;background:rgb(255 255 255/.55)}
.ms-card i:last-child{width:60%}
@keyframes ms-breathe{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(2deg) translateY(-.3em);filter:saturate(1.2)}}
.ms-bar{display:flex;align-items:center;gap:.7em;width:13.2em;height:2.4em;padding:0 .9em;border-radius:99em}
.ms-bar svg{width:.9em;height:.9em;flex:none}
.ms-bar span{flex:1;height:.3em;border-radius:.2em;overflow:hidden;background:rgb(255 255 255/.28)}
.ms-bar span i{height:100%;background:#fff;transform-origin:0 50%;animation-name:ms-progress;animation-timing-function:linear}
@keyframes ms-progress{from{transform:scaleX(0)}to{transform:scaleX(1)}}

/* copy */
.ms-copy{position:relative;width:17.6em}
.ms-sheet{display:grid;gap:.7em;padding:1.4em 1.4em 3.4em}
.ms-sheet i{height:.5em;border-radius:.3em;background:rgb(255 255 255/.6);animation-name:ms-select;animation-timing-function:ease}
@keyframes ms-select{0%,42%{background:rgb(255 255 255/.6);box-shadow:0 0 0 0 rgb(255 255 255/0)}46%,82%{background:#fff;box-shadow:0 0 0 .3em rgb(255 255 255/.22)}90%,100%{background:rgb(255 255 255/.6);box-shadow:0 0 0 0 rgb(255 255 255/0)}}
.ms-pill{position:absolute;right:1em;bottom:.9em;display:grid;height:2em;min-width:5.4em;padding:0 .9em;border-radius:99em;background:#fff;color:#0b0b0c;font-size:1em;font-weight:500;line-height:2em;text-align:center;animation-name:ms-press;animation-timing-function:ease}
.ms-pill>span{grid-area:1/1;font-size:.95em}
.ms-pill-a{animation-name:ms-out-in}
.ms-pill-b{animation-name:ms-in-out}
@keyframes ms-press{0%,38%,47%,100%{transform:none}41%{transform:scale(.9)}}
@keyframes ms-out-in{0%,42%{opacity:1}46%,84%{opacity:0}90%,100%{opacity:1}}
@keyframes ms-in-out{0%,42%{opacity:0}46%,84%{opacity:1}90%,100%{opacity:0}}

/* send */
.ms-send{position:relative;width:19.6em}
.ms-input{display:flex;align-items:flex-end;gap:1em;padding:1.2em 1em 1em 1.4em;border-radius:1.4em}
.ms-typed{flex:1;display:grid;gap:.7em;padding-bottom:.6em}
.ms-typed i{height:.5em;border-radius:.3em;background:#fff;transform-origin:0 50%;animation-name:ms-type1;animation-timing-function:cubic-bezier(.3,0,.2,1)}
.ms-typed i:first-child{width:92%}
.ms-typed i:last-child{width:70%;animation-name:ms-type2}
@keyframes ms-type1{0%,8%{transform:scaleX(0);opacity:1}28%,54%{transform:scaleX(1);opacity:1}60%,100%{transform:scaleX(1);opacity:0}}
@keyframes ms-type2{0%,24%{transform:scaleX(0);opacity:1}40%,54%{transform:scaleX(1);opacity:1}60%,100%{transform:scaleX(1);opacity:0}}
.ms-go{display:grid;place-items:center;flex:none;width:2.4em;height:2.4em;border-radius:99em;background:rgb(255 255 255/.25);color:rgb(255 255 255/.8);animation-name:ms-go;animation-timing-function:ease}
.ms-go svg{width:1.2em;height:1.2em}
@keyframes ms-go{0%,48%{background:rgb(255 255 255/.25);color:rgb(255 255 255/.8);transform:none}52%{transform:scale(.86)}56%,86%{background:#fff;color:var(--ms-s4);transform:none}96%,100%{background:rgb(255 255 255/.25);color:rgb(255 255 255/.8)}}
.ms-bubble{position:absolute;right:0;bottom:calc(100% + .8em);display:grid;gap:.5em;width:11em;padding:.9em 1.1em;border-radius:1.2em 1.2em .3em 1.2em;background:#fff;box-shadow:0 1em 2.4em -1.2em rgb(10 30 110/.6);transform-origin:100% 100%;animation-name:ms-bubble;animation-timing-function:cubic-bezier(.2,.9,.3,1.2)}
.ms-bubble i{height:.45em;border-radius:.3em;background:color-mix(in oklab,var(--ms-s4) 45%,#fff)}
.ms-bubble i:last-child{width:62%}
@keyframes ms-bubble{0%,54%{opacity:0;transform:translateY(2.2em) scale(.7)}64%,86%{opacity:1;transform:none}96%,100%{opacity:0;transform:translateY(-1em)}}

/* upload */
.ms-drop{position:relative;width:18em;height:10.6em;border-radius:1.4em;border:.13em dashed rgb(255 255 255/.55);background:rgb(255 255 255/.08);animation-name:ms-zone;animation-timing-function:ease}
@keyframes ms-zone{0%,16%{background:rgb(255 255 255/.08);border-color:rgb(255 255 255/.55)}26%,36%{background:rgb(255 255 255/.2);border-color:#fff}46%,100%{background:rgb(255 255 255/.08);border-color:rgb(255 255 255/.55)}}
.ms-file{position:absolute;left:50%;top:1.4em;width:3.8em;height:4.8em;margin-left:-1.9em;padding:1.6em .6em 0;display:grid;align-content:start;gap:.4em;border-radius:.5em;background:#fff;box-shadow:0 .8em 1.6em -.8em rgb(10 30 110/.6);animation-name:ms-file;animation-timing-function:cubic-bezier(.3,.7,.3,1)}
.ms-file::before{content:"";position:absolute;right:0;top:0;width:1.2em;height:1.2em;border-bottom-left-radius:.3em;background:color-mix(in oklab,var(--ms-s3) 30%,#fff)}
.ms-file i{height:.35em;border-radius:.2em;background:color-mix(in oklab,var(--ms-s3) 55%,#fff)}
.ms-file i:last-child{width:64%}
.ms-file .ms-cursor{animation-name:ms-drag}
@keyframes ms-file{0%{opacity:0;transform:translate(6em,-8em) rotate(14deg)}8%{opacity:1}30%{transform:translate(0,.3em) rotate(-3deg)}36%,88%{opacity:1;transform:none}96%,100%{opacity:0;transform:translateY(-.6em)}}
@keyframes ms-drag{0%,8%{opacity:0}12%,34%{opacity:1;transform:none}38%{transform:scale(.86)}50%,100%{opacity:0;transform:translate(3em,3em)}}
.ms-prog{position:absolute;left:3.4em;right:3.4em;bottom:1.5em;height:.4em;border-radius:.2em;overflow:hidden;background:rgb(255 255 255/.25);animation-name:ms-fade-late}
.ms-prog i{height:100%;background:#fff;transform-origin:0 50%;animation-name:ms-fill;animation-timing-function:cubic-bezier(.4,0,.3,1)}
@keyframes ms-fill{0%,38%{transform:scaleX(0)}78%,100%{transform:scaleX(1)}}
@keyframes ms-fade-late{0%,88%{opacity:1}96%,100%{opacity:0}}
.ms-check{position:absolute;left:calc(50% + 1.3em);top:.8em;display:grid;place-items:center;width:1.9em;height:1.9em;border-radius:99em;background:#fff;color:var(--ms-s4);box-shadow:0 .4em 1em -.4em rgb(10 30 110/.6);animation-name:ms-pop;animation-timing-function:ease}
.ms-check svg{width:1.2em;height:1.2em}
@keyframes ms-pop{0%,78%{transform:scale(0)}84%{transform:scale(1.18)}88%,90%{transform:scale(1)}97%,100%{transform:scale(0)}}

/* search */
.ms-search{width:19em}
.ms-field{display:flex;align-items:center;gap:.8em;height:3em;padding:0 1.1em;border-radius:99em}
.ms-field svg{width:1.2em;height:1.2em;flex:none;opacity:.9}
.ms-q{display:flex;align-items:center;gap:.25em;flex:1}
.ms-q i{height:.5em;border-radius:.3em;background:#fff;animation-name:ms-query;animation-timing-function:steps(8,end)}
.ms-q b{width:.12em;height:1.3em;background:#fff;animation-name:ms-caret;animation-timing-function:steps(1,end)}
@keyframes ms-query{0%,6%{width:0}28%,88%{width:7em}96%,100%{width:0}}
@keyframes ms-caret{0%,30%,60%,90%{opacity:1}15%,45%,75%{opacity:0}}
.ms-results{display:grid;gap:.5em;margin-top:.8em}
.ms-results span{display:flex;flex-direction:column;justify-content:center;gap:.45em;height:3.1em;padding:0 1em 0 3.6em;position:relative;border-radius:.9em;animation-name:ms-row;animation-delay:calc(var(--n) * .12s);animation-timing-function:cubic-bezier(.2,.8,.2,1)}
.ms-results span::before{content:"";position:absolute;left:1em;top:50%;width:1.7em;height:1.7em;margin-top:-.85em;border-radius:.45em;background:linear-gradient(135deg,#ffc5a6,#ef7fb6 60%,#9f8cf0)}
.ms-results span i{height:.42em;border-radius:.3em;background:rgb(255 255 255/.75);width:70%}
.ms-results span i:last-child{width:46%;background:rgb(255 255 255/.4)}
.ms-results span:first-child{animation-name:ms-row,ms-hit;animation-timing-function:cubic-bezier(.2,.8,.2,1),ease}
@keyframes ms-row{0%,30%{opacity:0;transform:translateY(.8em)}38%,86%{opacity:1;transform:none}94%,100%{opacity:0;transform:translateY(-.4em)}}
@keyframes ms-hit{0%,48%{background:rgb(255 255 255/.14)}54%,86%{background:rgb(255 255 255/.3)}}

/* toggle */
.ms-tog{display:grid;gap:1.3em;width:17em;padding:1.5em 1.5em}
.ms-row{display:flex;align-items:center;justify-content:space-between;gap:1em}
.ms-sw{position:relative;flex:none;width:3.4em;height:1.9em;border-radius:99em;background:rgb(255 255 255/.22)}
.ms-sw::before{content:"";position:absolute;left:.25em;top:.25em;width:1.4em;height:1.4em;border-radius:99em;background:#fff;box-shadow:0 .2em .5em rgb(10 30 110/.3)}
.ms-sw[data-on]{background:#fff}
.ms-sw[data-on]::before{transform:translateX(1.5em);background:var(--ms-s4)}
.ms-row[data-live] .ms-sw{animation-name:ms-track;animation-timing-function:ease}
.ms-row[data-live] .ms-sw::before{animation:ms-knob var(--t) cubic-bezier(.3,1.5,.5,1) infinite both}
.ms-row[data-live] .ms-label{animation-name:ms-lit}
@keyframes ms-track{0%,41%{background:rgb(255 255 255/.22)}47%,86%{background:#fff}92%,100%{background:rgb(255 255 255/.22)}}
@keyframes ms-knob{0%,41%{transform:none;background:#fff}49%,86%{transform:translateX(1.5em);background:var(--ms-s4)}94%,100%{transform:none;background:#fff}}
@keyframes ms-lit{0%,41%{background:rgb(255 255 255/.45)}47%,86%{background:#fff}92%,100%{background:rgb(255 255 255/.45)}}

/* notify */
.ms-notify{position:relative;width:17em;padding-top:4.4em;margin-top:-1.6em}
.ms-app{display:grid;gap:.75em;padding:1.3em 1.4em 1.6em}
.ms-app>i{height:.45em;border-radius:.3em;background:rgb(255 255 255/.45)}
.ms-app-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:.5em}
.ms-bell{position:relative;width:1.6em;height:1.6em;transform-origin:50% 10%;animation-name:ms-ring;animation-timing-function:ease}
.ms-bell svg{width:100%;height:100%}
.ms-bell b{position:absolute;right:-.45em;top:-.4em;display:grid;place-items:center;width:1.1em;height:1.1em;border-radius:99em;background:#ff8a7a;color:#fff;font-size:.72em;font-weight:600;line-height:1;animation-name:ms-pop-b;animation-timing-function:ease}
@keyframes ms-ring{0%,24%,44%,100%{transform:none}28%{transform:rotate(16deg)}32%{transform:rotate(-14deg)}36%{transform:rotate(9deg)}40%{transform:rotate(-5deg)}}
@keyframes ms-pop-b{0%,24%{transform:scale(0)}30%{transform:scale(1.25)}34%,88%{transform:scale(1)}94%,100%{transform:scale(0)}}
.ms-toast{position:absolute;left:50%;top:0;display:flex;align-items:center;gap:.8em;width:15em;margin-left:-7.5em;padding:.8em 1em;border-radius:1em;background:#fff;box-shadow:0 1.2em 2.6em -1.2em rgb(10 30 110/.65);animation-name:ms-toast;animation-timing-function:cubic-bezier(.2,.9,.3,1.15)}
.ms-toast>span:first-child{flex:none;width:2em;height:2em;border-radius:.6em;background:radial-gradient(120% 90% at 50% 30%,#ffd2a1,#ff9a6b 45%,#f37aa3)}
.ms-toast>span:last-child{flex:1;display:grid;gap:.45em}
.ms-toast i{height:.42em;border-radius:.3em;background:color-mix(in oklab,var(--ms-s4) 50%,#fff)}
.ms-toast i:last-child{width:64%;background:color-mix(in oklab,var(--ms-s4) 22%,#fff)}
@keyframes ms-toast{0%,14%{opacity:0;transform:translateY(-3em) scale(.92)}24%,82%{opacity:1;transform:none}92%,100%{opacity:0;transform:translateY(-2.4em) scale(.96)}}

/* like */
.ms-like{width:14.4em;padding:.9em}
.ms-media{height:7.2em;border-radius:.8em;background:radial-gradient(90% 80% at 30% 20%,#ffd2a1,transparent 60%),radial-gradient(120% 90% at 70% 90%,#9f8cf0,transparent 70%),linear-gradient(135deg,#ffb7cf,#ef7fb6 50%,#7d86ea)}
.ms-foot{display:flex;align-items:center;gap:.5em;margin-top:.8em;padding:0 .2em}
.ms-heart{position:relative;display:grid;place-items:center;width:1.9em;height:1.9em}
.ms-heart svg{width:1.7em;height:1.7em;fill:transparent;stroke:#fff;animation-name:ms-heart;animation-timing-function:cubic-bezier(.3,1.6,.5,1)}
@keyframes ms-heart{0%,40%{fill:rgb(255 255 255/0);stroke:#fff;transform:none}44%{transform:scale(.7)}50%{fill:#ff6f9e;stroke:#ff6f9e;transform:scale(1.3)}56%,88%{fill:#ff6f9e;stroke:#ff6f9e;transform:none}96%,100%{fill:rgb(255 255 255/0);stroke:#fff}}
.ms-heart>i{position:absolute;left:50%;top:50%;width:.34em;height:.34em;margin:-.17em;border-radius:99em;background:#ffd2a1;animation-name:ms-burst;animation-timing-function:cubic-bezier(.2,.8,.2,1)}
.ms-heart>i:nth-of-type(even){background:#ff8ab4}
@keyframes ms-burst{0%,44%{opacity:0;transform:rotate(var(--a)) translateX(.5em) scale(.4)}48%{opacity:1}64%,100%{opacity:0;transform:rotate(var(--a)) translateX(1.8em) scale(1)}}
.ms-count{height:1.3em;overflow:hidden;font-size:1em;font-weight:500;line-height:1.3em;font-variant-numeric:tabular-nums}
.ms-count>span{display:block;animation-name:ms-roll;animation-timing-function:cubic-bezier(.2,.8,.2,1)}
@keyframes ms-roll{0%,46%{transform:none}54%,88%{transform:translateY(-1.3em)}96%,100%{transform:none}}

@media (prefers-reduced-motion:reduce){.ms *{animation-play-state:paused!important;animation-delay:calc(var(--t) * -.66)!important}.ms-stage{animation:none!important}}
`;
