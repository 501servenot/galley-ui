Build a seamless React marquee.

Items: children, duplicated once so the loop has no gap.
Speed: [px per second]; on hover ease to about 30%. Move it on a requestAnimationFrame clock: integrate the position from a velocity (x -= v · dt) and ease only the velocity towards its target (v += (target − v) · (1 − e^(−7·dt))). Do not change a CSS animation-duration on hover; that recomputes progress and makes the row jump. Wrap x by half the track width.
Edges: mask-image linear-gradient fade of [fade]px on both sides.
Direction prop: left or right.
Gap between items: [gap]px, included in the loop width.

Rules:
- One React client component in TypeScript, no extra dependencies.
- Respect prefers-reduced-motion: render one still frame instead of animating.
- Pause the animation loop while the element is off screen.
- Size from the parent; never assume a fixed viewport.
Return only the component file.
