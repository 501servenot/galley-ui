Render a particle flow field on a <canvas>.

Particles: [count], respawn at a random point after [life] frames.
Field: angle = noise(x * [scale], y * [scale], time) * 2π.
Speed: [speed] px per frame along the field.
Trails: fill the frame with the background at [fade] alpha each frame.
Stroke: 1px lines in [color].
Write a small 3D value noise inline; no packages.

Rules:
- One React client component in TypeScript, no extra dependencies.
- Respect prefers-reduced-motion: render one still frame instead of animating.
- Pause the animation loop while the element is off screen.
- Size from the parent; never assume a fixed viewport.
Return only the component file.
