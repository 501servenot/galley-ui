Make a React terminal panel that plays a scripted session.

Script: an array of { command, output[] }.
Typing: [cps] characters per second with ±30% jitter per key.
After each command: pause [pause] ms, then print output lines instantly.
Caret: a block that blinks at 1 Hz and stops blinking while typing.
Loop: clear and restart after [hold] ms on the last line.
Prompt prefix: "$ " in a muted color.

Rules:
- One React client component in TypeScript, no extra dependencies.
- Respect prefers-reduced-motion: render one still frame instead of animating.
- Pause the animation loop while the element is off screen.
- Size from the parent; never assume a fixed viewport.
Return only the component file.
