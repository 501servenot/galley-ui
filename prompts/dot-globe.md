Draw a rotating dot globe on a <canvas>.

Points: [count] spread with a Fibonacci sphere.
Rotation: around Y at [speed] rad/s, fixed tilt of [tilt] degrees on X.
Projection: orthographic; radius fits the shorter canvas side minus padding.
Depth: alpha and size scale with z; back-facing points at 15% alpha.
Device pixel ratio: scale the backing store, keep CSS size.

Rules:
- One React client component in TypeScript, no extra dependencies.
- Respect prefers-reduced-motion: render one still frame instead of animating.
- Pause the animation loop while the element is off screen.
- Size from the parent; never assume a fixed viewport.
Return only the component file.
