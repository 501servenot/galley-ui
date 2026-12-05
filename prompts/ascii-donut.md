Build a React component that renders a spinning torus as ASCII.

Output: a <pre> sized to [columns] x [rows] characters.
Shading ramp, dark to light: .,-~:;=!*#$@
Rotation: two axes, [speed] radians per second.
Lighting: one directional light; brightness = dot(normal, light).
Depth: keep a z-buffer per cell so the near surface wins.

Rules:
- One React client component in TypeScript, no extra dependencies.
- Respect prefers-reduced-motion: render one still frame instead of animating.
- Pause the animation loop while the element is off screen.
- Size from the parent; never assume a fixed viewport.
Return only the component file.
